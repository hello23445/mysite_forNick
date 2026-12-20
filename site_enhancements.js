/* Shared improvements for the Nickname site. Loaded only on pages that use these features. */
(function () {
  'use strict';

  const lang = (document.documentElement.lang || localStorage.getItem('lang') || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
  const ru = lang === 'ru';
  const premiumExpiry = Number(localStorage.getItem('premiumUntil') || 0);
  if (localStorage.getItem('premium') === 'yes' && premiumExpiry && Date.now() >= premiumExpiry) {
    localStorage.removeItem('premium');
    localStorage.removeItem('premiumUntil');
  }
  const premium = localStorage.getItem('premium') === 'yes';
  const DAY = 24 * 60 * 60 * 1000;
  const labels = {
    sort: ru ? 'Сортировка файлов' : 'Sort files',
    manual: ru ? 'Мой порядок' : 'Custom order',
    newest: ru ? 'Сначала новые' : 'Newest first',
    oldest: ru ? 'Сначала старые' : 'Oldest first',
    nameAsc: ru ? 'По имени: А–Я' : 'Name: A–Z',
    nameDesc: ru ? 'По имени: Я–А' : 'Name: Z–A',
    sizeAsc: ru ? 'По размеру: меньше' : 'Size: smallest',
    sizeDesc: ru ? 'По размеру: больше' : 'Size: largest',
    all: ru ? 'ВСЕ ФАЙЛЫ' : 'ALL FILES',
    clearAll: ru ? 'Удалить все файлы' : 'Delete all files',
    resetSettings: ru ? 'Очистить все параметры' : 'Clear all settings',
    confirmFiles: ru ? 'Удалить все загруженные файлы? Это действие нельзя отменить.' : 'Delete all uploaded files? This cannot be undone.',
    confirmAction: ru ? 'Подтвердить' : 'Confirm',
    cancelAction: ru ? 'Отмена' : 'Cancel',
    confirmTitle: ru ? 'Подтверждение действия' : 'Confirm action',
    confirmSettings: ru ? 'Сбросить параметры всех загруженных материалов?' : 'Reset settings for all uploaded media?',
    up: ru ? 'Вверх' : 'Move up',
    down: ru ? 'Вниз' : 'Move down',
    search: ru ? 'Поиск модели устройства' : 'Search device model',
    maker: ru ? 'Все производители' : 'All manufacturers',
    type: ru ? 'Все категории' : 'All categories',
    smartphones: ru ? 'Смартфоны' : 'Smartphones',
    foldables: ru ? 'Складные устройства' : 'Foldables',
    videoSize: ru ? 'Размер видео превышает лимит для вашего тарифа.' : 'The video exceeds your plan size limit.',
    more: ru ? 'Ещё' : 'More',
    share: ru ? 'Поделиться цветом' : 'Share color',
    swap: ru ? 'Поменять расположение панелей' : 'Swap panel positions',
    code: ru ? 'HEX-код' : 'HEX code',
    sortFavorites: ru ? 'Сортировка избранного' : 'Sort favorites',
    lengthLong: ru ? 'По длине (от большего к меньшему)' : 'Length (longest to shortest)',
    lengthShort: ru ? 'По длине (от меньшего к большему)' : 'Length (shortest to longest)',
    ruAsc: 'А – Я',
    ruDesc: 'Я – А',
    enAsc: 'A – Z',
    enDesc: 'Z – A',
    dateNew: ru ? 'По дате (от нового к старому)' : 'Date (newest first)',
    dateOld: ru ? 'По дате (от старого к новому)' : 'Date (oldest first)'
  };

  function confirmWithModal(message) {
    if (typeof window.createModal !== 'function') return Promise.resolve(false);
    return window.createModal(labels.confirmTitle, message, [
      { label: labels.cancelAction, value: false },
      { label: labels.confirmAction, value: true, primary: true }
    ]).then(function (value) { return value === true; });
  }

  function addStyle(css) {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
  }

  function openMockupDb() {
    return new Promise(function (resolve, reject) {
      const request = indexedDB.open('mockup-studio-media-v1', 1);
      request.onupgradeneeded = function () {
        if (!request.result.objectStoreNames.contains('items')) request.result.createObjectStore('items', { keyPath: 'id' });
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error('IndexedDB unavailable')); };
    });
  }

  function mockupDbAction(action, value) {
    return openMockupDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        const tx = db.transaction('items', 'readwrite');
        const store = tx.objectStore('items');
        const request = action === 'all' ? store.getAll() : action === 'clear' ? store.clear() : action === 'put' ? store.put(value) : store.delete(value);
        request.onsuccess = function () { resolve(request.result); };
        request.onerror = function () { reject(request.error || new Error('IndexedDB request failed')); };
        tx.oncomplete = function () { db.close(); };
        tx.onerror = function () { db.close(); reject(tx.error || new Error('IndexedDB transaction failed')); };
      });
    });
  }

  /* Mockup: device discovery, library sorting, bulk actions and persistent order. */
  function enhanceMockup() {
    // mockup.html/mockup_en.html уже содержат собственные фильтры устройств,
    // сортировку и действия библиотеки. Не добавляем второй комплект элементов.
    if (document.getElementById('mockupDeviceSearch') && document.getElementById('mockupMediaSort')) return;
    const deviceList = document.getElementById('deviceList');
    const mediaStrip = document.getElementById('mockupMediaStrip');
    const libraryHead = document.querySelector('.mockup-library-head');
    if (!deviceList || !mediaStrip || !libraryHead) return;

    addStyle(
      '.site-mockup-tools{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:9px}' +
      '.site-mockup-tools input,.site-mockup-tools select,.site-media-sort{min-width:0;width:100%;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:7px;font-size:10px}' +
      '.site-media-sort{max-width:150px}' +
      '.site-media-actions{display:none!important}' +
      '.site-media-actions button{width:20px;height:20px;background:#172337;color:#dbeafe;border:1px solid #334155;border-radius:5px;padding:0;font-size:11px;line-height:18px}' +
      '.site-media-actions button:disabled{opacity:.35}' +
      '.site-library-extra{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}' +
      '.site-library-extra button,.site-reset-params{background:#172337;border:1px solid #334155;color:#dbeafe;border-radius:9px;padding:8px 10px;font-size:10px;font-weight:700}' +
      '.site-library-extra button.danger{background:#4c1d1d;border-color:#7f1d1d;color:#fee2e2}' +
      '.site-library-extra button.site-all-active{background:#1d4ed8;border-color:#60a5fa;color:#fff;box-shadow:0 0 0 2px rgba(96,165,250,.2)}' +
      '.site-all-banner{display:none;margin-top:8px;padding:10px 12px;border:1px solid rgba(96,165,250,.55);border-radius:10px;background:rgba(30,58,138,.25);color:#bfdbfe;font-size:11px;line-height:1.45}' +
      '.site-device-heading-hidden{display:none!important}');

    ['colorPalette', 'mockupBackgroundPalette'].forEach(function (paletteId) {
      const palette = document.getElementById(paletteId);
      if (!palette || palette.dataset.siteGridAdded) return;
      palette.dataset.siteGridAdded = '1';
      palette.style.display = 'grid';
      palette.style.gridTemplateColumns = 'repeat(5, minmax(0, 1fr))';
      palette.style.gap = '8px';
      const swatches = Array.from(palette.querySelectorAll(':scope > button'));
      if (swatches.length <= 10) return;
      swatches.forEach(function (button, index) {
        button.style.width = '100%';
        button.style.height = '30px';
        button.style.display = index < 10 ? '' : 'none';
      });
      const customControls = Array.from(palette.children).find(function (child) { return child.tagName !== 'BUTTON'; });
      if (customControls) customControls.style.gridColumn = '1 / -1';
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'site-library-extra';
      more.textContent = labels.more;
      more.style.cssText = 'grid-column:1/-1;width:100%;padding:8px;border:1px solid #334155;border-radius:8px;background:#172337;color:#dbeafe;font-size:10px;font-weight:700;';
      palette.insertAdjacentElement('afterend', more);
      let visible = 10;
      more.addEventListener('click', function () {
        visible = Math.min(swatches.length, visible + 10);
        swatches.forEach(function (button, index) { button.style.display = index < visible ? '' : 'none'; });
        if (visible >= swatches.length) more.style.display = 'none';
      });
    });

    const deviceTools = document.createElement('div');
    deviceTools.className = 'site-mockup-tools';
    deviceTools.innerHTML =
      '<input type="search" id="siteDeviceSearch" placeholder="' + labels.search + '">' +
      '<select id="siteDeviceMaker"><option value="">' + labels.maker + '</option></select>' +
      '<select id="siteDeviceType"><option value="">' + labels.type + '</option>' +
      '<option value="smartphone">' + labels.smartphones + '</option>' +
      '<option value="foldable">' + labels.foldables + '</option></select>';
    deviceList.parentNode.insertBefore(deviceTools, deviceList);

    const makerSelect = deviceTools.querySelector('#siteDeviceMaker');
    const searchInput = deviceTools.querySelector('#siteDeviceSearch');
    const typeSelect = deviceTools.querySelector('#siteDeviceType');
    const makerNames = new Set();
    let currentMaker = '';
    Array.from(deviceList.children).forEach(function (node) {
      if (node.tagName !== 'BUTTON') {
        const text = node.textContent || '';
        const match = text.match(/━━\s*(.*?)\s*━━/);
        if (match) currentMaker = match[1].trim();
        node.dataset.siteDeviceHeading = '1';
        node.dataset.siteMaker = currentMaker;
        return;
      }
      const name = node.textContent.replace(/PREMIUM/g, '').trim();
      const maker = currentMaker || (name.split(' ')[0] || '');
      const foldable = /\b(fold|flip|duo|razr|mix fold|mate x)\b/i.test(name);
      node.dataset.siteDeviceName = name;
      node.dataset.siteMaker = maker;
      node.dataset.siteType = foldable ? 'foldable' : 'smartphone';
      makerNames.add(maker);
    });
    Array.from(makerNames).sort().forEach(function (maker) {
      const option = document.createElement('option');
      option.value = maker;
      option.textContent = maker;
      makerSelect.appendChild(option);
    });

    function filterDevices() {
      const query = searchInput.value.trim().toLowerCase();
      const maker = makerSelect.value;
      const type = typeSelect.value;
      let activeMaker = '';
      let headingHasVisibleItems = false;
      let currentHeading = null;
      Array.from(deviceList.children).forEach(function (node) {
        if (node.dataset.siteDeviceHeading) {
          if (currentHeading) currentHeading.hidden = !headingHasVisibleItems;
          activeMaker = node.dataset.siteMaker || '';
          currentHeading = node;
          headingHasVisibleItems = false;
          node.hidden = false;
          return;
        }
        const match = (!query || (node.dataset.siteDeviceName || node.textContent).toLowerCase().includes(query)) &&
          (!maker || (node.dataset.siteMaker || activeMaker) === maker) &&
          (!type || node.dataset.siteType === type);
        node.hidden = !match;
        headingHasVisibleItems = headingHasVisibleItems || match;
      });
      if (currentHeading) currentHeading.hidden = !headingHasVisibleItems;
    }
    searchInput.addEventListener('input', filterDevices);
    makerSelect.addEventListener('change', filterDevices);
    typeSelect.addEventListener('change', filterDevices);

    const sortSelect = document.createElement('select');
    sortSelect.className = 'site-media-sort';
    sortSelect.id = 'siteMediaSort';
    sortSelect.setAttribute('aria-label', labels.sort);
    sortSelect.innerHTML =
      '<option value="manual">' + labels.manual + '</option>' +
      '<option value="newest">' + labels.newest + '</option>' +
      '<option value="oldest">' + labels.oldest + '</option>' +
      '<option value="nameAsc">' + labels.nameAsc + '</option>' +
      '<option value="nameDesc">' + labels.nameDesc + '</option>' +
      '<option value="sizeAsc">' + labels.sizeAsc + '</option>' +
      '<option value="sizeDesc">' + labels.sizeDesc + '</option>';
    const nav = libraryHead.querySelector('.mockup-library-nav');
    if (nav) libraryHead.insertBefore(sortSelect, nav);
    else libraryHead.appendChild(sortSelect);
    sortSelect.value = localStorage.getItem('mockup_media_sort') || 'manual';

    const extra = document.createElement('div');
    extra.className = 'site-library-extra';
    extra.innerHTML =
      '<button type="button" id="siteApplyAll">' + labels.all + '</button>' +
      '<button type="button" id="siteClearMockupSettings">' + labels.resetSettings + '</button>' +
      '<button type="button" class="danger" id="siteDeleteAllMedia"><i class="fa-solid fa-trash" aria-hidden="true"></i> ' + labels.clearAll + '</button>';
    const libraryCard = mediaStrip.closest('.mockup-library-card');
    libraryCard.appendChild(extra);
    const allModeBanner = document.createElement('div');
    allModeBanner.className = 'site-all-banner';
    allModeBanner.id = 'siteAllModeBanner';
    allModeBanner.setAttribute('role','status');
    allModeBanner.textContent = ru ? "Пока стоит «ВСЕ», выбранные параметры будут применяться ко всем загруженным материалам." : "While “ALL FILES” is selected, any settings you choose will be applied to all uploaded materials.";
    extra.insertAdjacentElement('afterend', allModeBanner);
    window.__mockupApplyToAll = false;
    let allModeBannerTimer = null;
    function showAllModeBanner(message) {
      allModeBanner.textContent = message;
      allModeBanner.style.display = 'block';
      if (allModeBannerTimer) window.clearTimeout(allModeBannerTimer);
      allModeBannerTimer = window.setTimeout(function(){ allModeBanner.style.display='none'; }, 6000);
    }
    function syncAllModeButton() {
      applyAllButton.classList.toggle('site-all-active', !!window.__mockupApplyToAll);
      applyAllButton.setAttribute('aria-pressed', window.__mockupApplyToAll ? 'true' : 'false');
    }

    let sorting = false;
    let moveButtonsBound = new WeakSet();
    function wrappers() {
      return Array.from(mediaStrip.children).filter(function (node) { return node.classList.contains('mockup-library-item'); });
    }
    function persistOrder() {
      const ids = wrappers().map(function (node) {
        const button = node.querySelector('.mockup-library-select');
        return button ? button.dataset.mediaId : '';
      }).filter(Boolean);
      localStorage.setItem('mockup_media_order', JSON.stringify(ids));
    }
    function applySort() {
      if (sorting) return;
      sorting = true;
      const list = wrappers();
      const mode = sortSelect.value;
      observer.disconnect();
      const saved = JSON.parse(localStorage.getItem('mockup_media_order') || '[]');
      list.sort(function (a, b) {
        if (mode === 'manual') {
          const ai = saved.indexOf((a.querySelector('.mockup-library-select') || {}).dataset.mediaId || '');
          const bi = saved.indexOf((b.querySelector('.mockup-library-select') || {}).dataset.mediaId || '');
          return (ai < 0 ? 999999 : ai) - (bi < 0 ? 999999 : bi);
        }
        if (mode === 'newest' || mode === 'oldest') {
          const diff = Number(a.dataset.createdAt || 0) - Number(b.dataset.createdAt || 0);
          return mode === 'newest' ? -diff : diff;
        }
        if (mode === 'sizeAsc' || mode === 'sizeDesc') {
          const diff = Number(a.dataset.size || 0) - Number(b.dataset.size || 0);
          return mode === 'sizeAsc' ? diff : -diff;
        }
        const aa = (a.dataset.name || '').toLocaleLowerCase();
        const bb = (b.dataset.name || '').toLocaleLowerCase();
        return mode === 'nameDesc' ? bb.localeCompare(aa) : aa.localeCompare(bb);
      });
      list.forEach(function (node) { mediaStrip.appendChild(node); });
      sorting = false;
      if (mode === 'manual') persistOrder();
      observer.observe(mediaStrip, { childList: true });
    }
    function bindMoveButtons() {
      wrappers().forEach(function (wrapper) {
        const select = wrapper.querySelector('.mockup-library-select');
        if (!select) return;
        if (!wrapper.dataset.siteActionsAdded) {
          wrapper.dataset.siteActionsAdded = '1';
          const item = document.createElement('div');
          item.className = 'site-media-actions';
          const up = document.createElement('button');
          up.type = 'button'; up.textContent = '↑'; up.title = labels.up;
          const down = document.createElement('button');
          down.type = 'button'; down.textContent = '↓'; down.title = labels.down;
          up.addEventListener('click', function (event) {
            event.preventDefault(); event.stopPropagation();
            const all = wrappers(); const index = all.indexOf(wrapper);
            if (index > 0) mediaStrip.insertBefore(wrapper, all[index - 1]);
            sortSelect.value = 'manual'; localStorage.setItem('mockup_media_sort', 'manual'); persistOrder(); bindMoveButtons();
          });
          down.addEventListener('click', function (event) {
            event.preventDefault(); event.stopPropagation();
            const all = wrappers(); const index = all.indexOf(wrapper);
            if (index >= 0 && index < all.length - 1) mediaStrip.insertBefore(all[index + 1], wrapper);
            sortSelect.value = 'manual'; localStorage.setItem('mockup_media_sort', 'manual'); persistOrder(); bindMoveButtons();
          });
          item.appendChild(up); item.appendChild(down);
          wrapper.appendChild(item);
        }
      });
      const all = wrappers();
      all.forEach(function (wrapper, index) {
        const buttons = wrapper.querySelectorAll('.site-media-actions button');
        if (buttons[0]) buttons[0].disabled = index === 0;
        if (buttons[1]) buttons[1].disabled = index === all.length - 1;
      });
    }
    let observedOrder = '';
    const observer = new MutationObserver(function () {
      bindMoveButtons();
      updateApplyAllVisibility();
      const currentOrder = wrappers().map(function (node) {
        return (node.querySelector('.mockup-library-select') || {}).dataset.mediaId || '';
      }).join('|');
      if (currentOrder !== observedOrder) {
        observedOrder = currentOrder;
        if (!sorting) applySort();
      }
    });
    observer.observe(mediaStrip, { childList: true });
    const applyAllButton = document.getElementById('siteApplyAll');
    function updateApplyAllVisibility() {
      if (applyAllButton) applyAllButton.style.display = wrappers().length > 1 ? '' : 'none';
    }
    updateApplyAllVisibility();
    sortSelect.addEventListener('change', function () {
      localStorage.setItem('mockup_media_sort', sortSelect.value);
      applySort();
      bindMoveButtons();
    });

    document.getElementById('siteApplyAll').addEventListener('click', async function () {
      const activeId = localStorage.getItem('mockup_active_media_id');
      if (!activeId) {
        if (typeof window.showMessage === 'function') window.showMessage(ru ? 'Сначала выберите загруженный файл.' : 'Select an uploaded file first.');
        return;
      }
      const enabling = !window.__mockupApplyToAll;
      if (!enabling) {
        window.__mockupApplyToAll = false;
        syncAllModeButton();
        showAllModeBanner(ru ? 'Режим «ВСЕ ФАЙЛЫ» выключен.' : 'ALL FILES mode is off.');
        return;
      }
      window.__mockupApplyToAll = true;
      syncAllModeButton();
      try {
        const saved = await new Promise(function (resolve) {
          window.dispatchEvent(new CustomEvent('mockup:apply-current-settings-to-all', { detail: { resolve: resolve } }));
        });
        if (saved !== true) throw new Error('Could not persist current settings to all media');
        showAllModeBanner(ru
          ? 'Пока стоит «ВСЕ», выбранные параметры будут применяться ко всем загруженным материалам.'
          : 'While “ALL FILES” is selected, any settings you choose will be applied to all uploaded materials.');
      } catch (error) {
        window.__mockupApplyToAll = false;
        syncAllModeButton();
        console.error('Could not enable ALL FILES mode:', error);
        if (typeof window.showMessage === 'function') window.showMessage(ru ? 'Не удалось сохранить параметры для всех файлов. Попробуйте ещё раз.' : 'Could not save settings for all files. Please try again.');
      }
    });
    syncAllModeButton();

    document.getElementById('siteClearMockupSettings').addEventListener('click', async function () {
      if (!await confirmWithModal(labels.confirmSettings)) return;
      try {
        const records = await mockupDbAction('all');
        for (const record of records || []) { record.settings = null; await mockupDbAction('put', record); }
        location.reload();
      } catch (error) { console.error(error); if (typeof window.showMessage === 'function') window.showMessage(ru ? 'Не удалось очистить параметры.' : 'Could not reset settings.'); }
    });

    document.getElementById('siteDeleteAllMedia').addEventListener('click', async function () {
      if (!await confirmWithModal(labels.confirmFiles)) return;
      try {
        await mockupDbAction('clear');
        localStorage.removeItem('mockup_active_media_id');
        localStorage.removeItem('mockup_media_order');
        location.reload();
      } catch (error) { console.error(error); if (typeof window.showMessage === 'function') window.showMessage(ru ? 'Не удалось удалить файлы.' : 'Could not delete files.'); }
    });

    bindMoveButtons();
    applySort();

    if (!window.__siteMockupExpiryTimer) {
      window.__siteMockupExpiryTimer = window.setInterval(async function () {
        try {
          const records = await mockupDbAction('all');
          const cutoff = Date.now() - 10 * 60 * 1000;
          const expired = (records || []).filter(function (record) {
            const createdAt = Number(record.createdAt || 0);
            return createdAt > 0 && createdAt < cutoff;
          });
          for (const record of expired) await mockupDbAction('delete', record.id);
          const activeId = localStorage.getItem('mockup_active_media_id');
          if (activeId && expired.some(function (record) { return record.id === activeId; })) {
            localStorage.removeItem('mockup_active_media_id');
          }
        } catch (error) {
          console.warn('Mockup expiry cleanup failed:', error);
        }
      }, 30000);
    }
  }

  /* Favorite list sorting. Date order follows the stored insertion order. */
  function enhanceFavorites() {
    const list = document.getElementById('favoritesList');
    if (!list) return;
    const wrapper = list.parentElement;
    if (document.getElementById('siteFavoriteSort')) return;
    const favoriteKey = (window.location.pathname || '').toLowerCase().includes('desc') ? 'loved_descs' : 'loved';
    let favoriteEntries = [];
    try { favoriteEntries = JSON.parse(localStorage.getItem(favoriteKey + '_dated_entries') || '[]'); } catch (e) {}
    const select = document.createElement('select');
    select.id = 'siteFavoriteSort';
    select.style.cssText = 'width:100%;margin:0 0 12px;padding:10px;border-radius:10px;border:1px solid #555;background:#1e293b;color:#fff;';
    select.innerHTML =
      '<option value="default">' + labels.sortFavorites + '</option>' +
      '<option value="lengthDesc">' + labels.lengthLong + '</option>' +
      '<option value="lengthAsc">' + labels.lengthShort + '</option>' +
      '<option value="ruAsc">' + labels.ruAsc + '</option>' +
      '<option value="ruDesc">' + labels.ruDesc + '</option>' +
      '<option value="enAsc">' + labels.enAsc + '</option>' +
      '<option value="enDesc">' + labels.enDesc + '</option>' +
      '<option value="dateNew">' + labels.dateNew + '</option>' +
      '<option value="dateOld">' + labels.dateOld + '</option>';
    wrapper.insertBefore(select, list);

    let pending = false;
    let observer = null;
    function sortList() {
      if (pending) return;
      pending = true;
      if (observer) observer.disconnect();
      const nodes = Array.from(list.querySelectorAll('.favorite-item'));
      const mode = select.value;
      nodes.sort(function (a, b) {
        const at = (a.querySelector('.item-text') || a).textContent.trim();
        const bt = (b.querySelector('.item-text') || b).textContent.trim();
        if (mode === 'lengthDesc') return bt.length - at.length;
        if (mode === 'lengthAsc') return at.length - bt.length;
        if (mode === 'ruAsc') return at.localeCompare(bt, 'ru');
        if (mode === 'ruDesc') return bt.localeCompare(at, 'ru');
        if (mode === 'enAsc') return at.localeCompare(bt, 'en');
        if (mode === 'enDesc') return bt.localeCompare(at, 'en');
        if (mode === 'dateNew' || mode === 'dateOld') {
          const ai = favoriteEntries.find(function (entry) { return entry.text === at; });
          const bi = favoriteEntries.find(function (entry) { return entry.text === bt; });
          const diff = Number((ai && ai.at) || 0) - Number((bi && bi.at) || 0);
          return mode === 'dateNew' ? -diff : diff;
        }
        return 0;
      });
      nodes.forEach(function (node, index) {
        if (list.children[index] !== node) list.insertBefore(node, list.children[index] || null);
      });
      pending = false;
      if (observer) observer.observe(list, { childList: true });
    }
    select.addEventListener('change', sortList);
    observer = new MutationObserver(sortList);
    observer.observe(list, { childList: true });
    sortList();
  }

  /* Keep nickname and description history entries for 60 days. */
  function enhanceHistory() {
    const historyKeys = ['nick_story', 'desc_story'];
    const favoriteKeys = ['loved', 'loved_descs'];
    const keys = historyKeys.concat(favoriteKeys);
    const originalSet = Storage.prototype.setItem;
    const originalGet = Storage.prototype.getItem;

    function parseEntries(value, timestamp) {
      return String(value || '').split(/,\s*/).map(function (text) { return text.trim(); }).filter(Boolean)
        .map(function (text) { return { text: text, at: timestamp }; });
    }

    keys.forEach(function (key) {
      const metaKey = key + '_dated_entries';
      const stored = originalGet.call(localStorage, key);
      if (!stored) return;
      let entries;
      try { entries = JSON.parse(originalGet.call(localStorage, metaKey) || 'null'); } catch (e) { entries = null; }
      const cutoff = historyKeys.indexOf(key) !== -1 ? Date.now() - 60 * DAY : 0;
      if (!Array.isArray(entries)) entries = parseEntries(stored, Date.now());
      entries = entries.filter(function (entry) {
        return entry && entry.text && Number(entry.at) >= cutoff;
      });
      originalSet.call(localStorage, metaKey, JSON.stringify(entries));
      originalSet.call(localStorage, key, entries.map(function (entry) { return entry.text; }).join(', '));
    });

    Storage.prototype.setItem = function (key, value) {
      if (keys.indexOf(String(key)) === -1 || this !== localStorage) return originalSet.call(this, key, value);
      const name = String(key);
      const metaKey = name + '_dated_entries';
      const cutoff = historyKeys.indexOf(name) !== -1 ? Date.now() - 60 * DAY : 0;
      const previousValue = originalGet.call(localStorage, name) || '';
      const nextValue = String(value || '');
      let oldEntries;
      try { oldEntries = JSON.parse(originalGet.call(localStorage, metaKey) || 'null'); } catch (e) { oldEntries = null; }
      if (!Array.isArray(oldEntries)) oldEntries = parseEntries(previousValue, Date.now());

      let nextEntries;
      if (nextValue === previousValue) {
        nextEntries = oldEntries;
      } else if (previousValue && nextValue.startsWith(previousValue)) {
        nextEntries = oldEntries.slice();
        const appended = nextValue.slice(previousValue.length).replace(/^,\s*/, '').trim();
        if (appended) nextEntries.push({ text: appended, at: Date.now() });
      } else {
        nextEntries = parseEntries(nextValue, Date.now()).map(function (entry) {
          const prior = oldEntries.find(function (saved) { return saved.text === entry.text; });
          return prior || entry;
        });
      }

      nextEntries = nextEntries.filter(function (entry) {
        return entry && entry.text && Number(entry.at) >= cutoff;
      });
      originalSet.call(localStorage, metaKey, JSON.stringify(nextEntries));
      return originalSet.call(this, name, nextEntries.map(function (entry) { return entry.text; }).join(', '));
    };

    historyKeys.forEach(function (key) {
      const metaKey = key + '_dated_entries';
      let entries;
      try { entries = JSON.parse(originalGet.call(localStorage, metaKey) || '[]'); } catch (e) { entries = []; }
      const cutoff = Date.now() - 60 * DAY;
      entries = (Array.isArray(entries) ? entries : []).filter(function (entry) {
        return entry && Number(entry.at) >= cutoff;
      });
      originalSet.call(localStorage, metaKey, JSON.stringify(entries));
      originalSet.call(localStorage, key, entries.map(function (entry) { return entry.text; }).join(', '));
      const targetId = key === 'nick_story' ? 'nickHistories' : 'descHistories';
      const target = document.getElementById(targetId);
      if (target) target.textContent = entries.length ? entries.map(function (entry) { return entry.text; }).join(', ') : (ru ? 'Нет' : 'None');
    });
  }

  /* Avatar: plan-based text length and additional typefaces. */
  function enhanceAvatar() {
    if (!document.getElementById('avatarCanvas') && !document.getElementById('toolsPanel')) return;
    const text = document.getElementById('text');
    const fontSelect = document.getElementById('fontSelect');
    if (text) {
      const limit = premium ? 100 : 50;
      text.maxLength = limit;
      if (text.value.length > limit) text.value = text.value.slice(0, limit);
      const counter = document.getElementById('charCount');
      function updateCounter() {
        if (counter) counter.textContent = text.value.length + '/' + limit;
      }
      text.addEventListener('input', updateCounter);
      updateCounter();
      const label = document.querySelector('label[for="text"]') || text.closest('label');
      if (label) label.innerHTML = label.innerHTML.replace(/\(максимум[^)]*\)/i, '(максимум ' + limit + ' символов)')
        .replace(/\(maximum[^)]*\)/i, '(maximum ' + limit + ' characters)');
      text.placeholder = ru ? 'Ваш текст...' : 'Your text...';
    }
    if (fontSelect) {
      const options = [
        ['Nunito', 'Nunito'], ['Rubik', 'Rubik'],
        ['Montserrat Alternates', 'Montserrat Alternates'], ['Bebas Neue', 'Bebas Neue'],
        ['DM Sans', 'DM Sans']
      ];
      const addedFontNames = new Set(options.map(function (entry) { return entry[0]; }));
      options.forEach(function (entry) {
        if (!Array.from(fontSelect.options).some(function (option) { return option.value === entry[0]; })) {
          const option = document.createElement('option');
          option.value = entry[0]; option.textContent = entry[1]; fontSelect.appendChild(option);
        }
      });
      let avatarFontsLoaded = false;
      fontSelect.addEventListener('change', function () {
        if (avatarFontsLoaded || !addedFontNames.has(fontSelect.value)) return;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;700&family=Montserrat+Alternates:wght@400;600;700&family=Nunito:wght@400;600;700&family=Rubik:wght@400;600;700&display=swap';
        document.head.appendChild(link);
        avatarFontsLoaded = true;
      });
    }
    const tools = document.querySelector('.tools');
    const preview = document.querySelector('.preview');
    if (tools && preview) {
      addStyle(
        'body:not(.site-avatar-swapped) .preview{order:1!important}body:not(.site-avatar-swapped) .tools{order:2!important}' +
        'body.site-avatar-swapped .preview{order:1!important}body.site-avatar-swapped .tools{order:2!important}' +
        '@media(max-width:600px){body:not(.site-avatar-swapped) .container{flex-direction:column!important;width:100%;height:auto;min-height:100%;overflow:visible;}' +
        'body:not(.site-avatar-swapped) .container{height:calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;max-height:calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;overflow:hidden!important;}' +
        'body:not(.site-avatar-swapped){height:100dvh!important;min-height:0!important;overflow:hidden!important;align-items:stretch!important;}' +
        'body:not(.site-avatar-swapped) .preview{flex:0 0 40vh;width:100%;min-height:180px;max-height:40vh;}' +
        'body:not(.site-avatar-swapped) .tools{flex:1 1 auto;width:100%;height:auto!important;min-height:0!important;max-height:none!important;overflow-y:auto!important;overflow-x:hidden!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}' +
        'body.site-avatar-swapped .container{flex-direction:column-reverse!important;width:100%;height:auto!important;min-height:100vh;max-height:none!important;overflow:visible!important;}' +
        'body.site-avatar-swapped .preview{order:1!important;flex:0 0 40vh;width:100%;height:40vh;min-height:180px;max-height:40vh;min-width:0;}' +
        'body.site-avatar-swapped .tools{order:2!important;flex:0 0 auto;width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;padding:8px 12px;box-sizing:border-box;}}'
      );
      addStyle('body.site-avatar-tools-hidden .container{display:block!important;width:100vw!important;height:100dvh!important;min-height:100dvh!important;max-height:100dvh!important;overflow:hidden!important}body.site-avatar-tools-hidden #toolsPanel{display:none!important}body.site-avatar-tools-hidden #previewArea{position:fixed!important;inset:0!important;z-index:5!important;display:flex!important;align-items:center!important;justify-content:center!important;width:100vw!important;height:100dvh!important;min-height:100dvh!important;max-height:100dvh!important;margin:0!important;padding:16px!important;box-sizing:border-box!important;flex:none!important;order:0!important}body.site-avatar-tools-hidden #previewArea #avatarCanvas{display:block!important;max-width:min(88vw,78vh)!important;max-height:78dvh!important;width:auto!important;height:auto!important;object-fit:contain!important}body.site-avatar-tools-hidden #openToolsButton{position:fixed!important;top:calc(12px + env(safe-area-inset-top))!important;left:12px!important;right:auto!important;z-index:10000!important;display:block!important;width:auto!important;max-width:calc(100vw - 24px)!important}');
      const parent = tools.parentElement;
      const swap = document.createElement('button');
      swap.type = 'button'; swap.className = 'site-layout-swap'; swap.textContent = labels.swap;
      swap.style.cssText = 'width:100%;padding:10px;margin:8px 0;border-radius:9px;background:#334155;color:#fff;border:1px solid #64748b;';
      tools.insertBefore(swap, tools.firstChild);
      const key = 'avatar_layout_swapped';
      function apply() { document.body.classList.toggle('site-avatar-swapped', localStorage.getItem(key) === 'yes'); }
      swap.addEventListener('click', function () {
        localStorage.setItem(key, localStorage.getItem(key) === 'yes' ? 'no' : 'yes');
        apply();
      });
      apply();
      if (parent) parent.classList.add('site-avatar-layout-ready');
    }
  }

  /* LEGO: persisted panel swap plus Premium HEX inputs. */
  function enhanceLego() {
    const range = document.querySelector('.expression-range');
    const expressionSelect = document.getElementById('expression-select');
    const faces = document.querySelector('.faces');
    if (range && expressionSelect && faces && !faces.dataset.siteExpressionsAdded) {
      faces.dataset.siteExpressionsAdded = '1';
      range.style.width = '100%';
      range.style.minWidth = '100%';
      range.style.height = '30px';
      range.style.minHeight = '30px';
      const definitions = [
        ['site-laughing', 'Широкий смех', 'Wide laugh'],
        ['site-wink', 'Подмигивание', 'Wink'],
        ['site-gasp', 'Изумление', 'Gasp'],
        ['site-sleepy', 'Сонное', 'Sleepy'],
        ['site-cool', 'Крутое', 'Cool'],
        ['site-grumpy', 'Недовольное', 'Grumpy'],
        ['site-tongue', 'Дразнящее', 'Playful tongue'],
        ['site-awkward', 'Неловкая улыбка', 'Awkward smile'],
        ['site-excited', 'Восторг', 'Excited'],
        ['site-relaxed', 'Расслабленное', 'Relaxed'],
        ['site-evil', 'Хитрая улыбка', 'Mischievous grin'],
        ['site-sad-smile', 'Грустная улыбка', 'Sad smile']
      ];
      const template = faces.querySelector('.face.smile') || faces.querySelector('.face');
      let value = Number(range.max) + Number(range.step || 100);
      definitions.forEach(function (definition) {
        if (!template) return;
        const clone = template.cloneNode(true);
        clone.className = 'face ' + definition[0];
        faces.appendChild(clone);
        const option = document.createElement('option');
        option.value = String(value);
        option.textContent = ru ? definition[1] : definition[2];
        expressionSelect.appendChild(option);
        value += Number(range.step || 100);
      });
      range.max = String(value - Number(range.step || 100));
      const randomizeButton = document.querySelector('.randomize');
      if (randomizeButton && !randomizeButton.dataset.siteExpressionRandomizer) {
        randomizeButton.dataset.siteExpressionRandomizer = '1';
        randomizeButton.addEventListener('click', function () {
          const options = Array.from(expressionSelect.options);
          if (!options.length) return;
          const chosen = options[Math.floor(Math.random() * options.length)];
          expressionSelect.value = chosen.value;
          range.value = chosen.value;
          range.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }
      addStyle(
        '.site-laughing .mouth{width:2.5em!important;height:1.25em!important;border-radius:0 0 1.4em 1.4em!important;background:var(--mouth-color)!important}' +
        '.site-wink .eye.right{height:.2em!important;top:2.55em!important;border-radius:1em!important}.site-wink .mouth{height:.5em!important;border-bottom:2px solid var(--mouth-color)!important;border-radius:0 0 50% 50%!important}' +
        '.site-gasp .mouth{width:1.2em!important;height:1.5em!important;border-radius:50%!important;background:var(--mouth-color)!important}' +
        '.site-sleepy .eye{height:.18em!important;top:2.65em!important;border-radius:1em!important}.site-sleepy .mouth{height:.35em!important;border-radius:50%!important}' +
        '.site-cool .eye{height:.45em!important;top:2.55em!important;border-radius:2px!important;box-shadow:inset 0 -0.1em 0 .2em var(--eye-pupil)!important}.site-cool .mouth{height:.5em!important;border-radius:0 0 1em 1em!important}' +
        '.site-grumpy .eye{top:2.5em!important}.site-grumpy .eye .brow{transform:rotate(18deg)!important}.site-grumpy .mouth{height:.25em!important;border-top:2px solid var(--mouth-color)!important}' +
        '.site-tongue .mouth{height:.8em!important;border-radius:0 0 1em 1em!important;background:var(--mouth-color)!important}.site-tongue .mouth:after{content:"";display:block;position:relative;top:.45em;left:35%;width:.45em;height:.65em;border-radius:0 0 .4em .4em;background:#ed6a8c}' +
        '.site-awkward .eye{top:2.3em!important}.site-awkward .mouth{width:1.4em!important;height:.3em!important;border-top:2px solid var(--mouth-color)!important;border-radius:50%!important}' +
        '.site-excited .eye{transform:scale(1.2)!important}.site-excited .mouth{width:2.2em!important;height:1.1em!important;border-radius:0 0 1.2em 1.2em!important;background:var(--mouth-color)!important}' +
        '.site-relaxed .eye{height:.16em!important;top:2.6em!important;border-radius:1em!important}.site-relaxed .mouth{width:1.6em!important;height:.4em!important;border-bottom:2px solid var(--mouth-color)!important;border-radius:50%!important}' +
        '.site-evil .eye .brow{transform:rotate(-15deg)!important}.site-evil .mouth{width:1.8em!important;height:.5em!important;border-radius:0 0 .7em .7em!important;background:var(--mouth-color)!important}' +
        '.site-sad-smile .eye:after{content:"";position:absolute;right:-.2em;top:.5em;width:.25em;height:.4em;background:#60a5fa;border-radius:50%}.site-sad-smile .mouth{width:1.5em!important;height:.5em!important;border-top:2px solid var(--mouth-color)!important;border-radius:50%!important}'
      );
    }
    const controls = document.querySelector('.controls');
    const figure = document.querySelector('.figure-container');
    if (!controls || !figure) return;
    document.querySelectorAll('.site-layout-swap').forEach(function (button) {
      if (button.closest('.controls')) button.remove();
    });
    addStyle(
      'body:not(.site-lego-swapped) .figure-container{order:1!important}body:not(.site-lego-swapped) .controls{order:2!important}' +
      'body.site-lego-swapped .figure-container{order:1!important}body.site-lego-swapped .controls{order:2!important}' +
      '@media(max-width:600px){body{display:flex!important;flex-direction:column!important;min-height:100dvh!important;}' +
      '.figure-container{order:1!important;position:relative!important;top:auto!important;width:100%!important;min-height:0!important;flex:0 0 auto!important;}' +
      '.controls{order:2!important;width:100%!important;max-height:none!important;height:auto!important;overflow:visible!important;}}' +
      '.site-hex-input{width:100%;margin-top:4px;padding:6px;background:#111827;color:#fff;border:1px solid #64748b;border-radius:7px;font-size:12px}'
    );
    document.body.classList.remove('site-lego-swapped');
    localStorage.removeItem('lego_layout_swapped');

    Array.from(controls.querySelectorAll('input[type="color"]')).forEach(function (colorInput) {
      if (colorInput.dataset.siteHexAdded) return;
      colorInput.dataset.siteHexAdded = '1';
      const hex = document.createElement('input');
      hex.type = 'text'; hex.className = 'site-hex-input'; hex.maxLength = 7; hex.placeholder = labels.code;
      hex.value = colorInput.value;
      hex.disabled = !premium;
      hex.hidden = !premium;
      hex.style.display = premium ? '' : 'none';
      hex.title = premium ? labels.code : (ru ? 'Доступно только с Premium' : 'Premium only');
      if (!premium) hex.placeholder = ru ? 'Только Premium' : 'Premium only';
      hex.addEventListener('input', function () {
        let value = hex.value.trim();
        if (value && value[0] !== '#') value = '#' + value;
        if (/^#[0-9a-f]{6}$/i.test(value)) {
          colorInput.value = value;
          colorInput.dispatchEvent(new Event('input', { bubbles: true }));
          colorInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
      colorInput.insertAdjacentElement('afterend', hex);
      colorInput.addEventListener('input', function () { hex.value = colorInput.value; });
    });
  }

  /* ASCII art: 250 characters, or 500 with Premium. */
  function enhanceAscii() {
    const input = document.getElementById('description');
    if (!input || !document.getElementById('asciiArt')) return;
    const limit = premium ? 500 : 250;
    input.maxLength = limit;
    if (input.value.length > limit) input.value = input.value.slice(0, limit);
    const counter = document.createElement('small');
    counter.id = 'siteAsciiCounter';
    counter.style.cssText = 'display:block;margin-top:5px;color:#94a3b8;text-align:right;font-size:12px;';
    input.insertAdjacentElement('afterend', counter);
    function update() { counter.textContent = input.value.length + '/' + limit; }
    input.addEventListener('input', update);
    update();
  }

  /* QR: add MAX and VK destination types and display color choices in batches of ten. */
  function enhanceQr() {
    const typeSelect = document.getElementById('qrType');
    const palette = document.getElementById('colorPalette');
    const backgroundPalette = document.getElementById('backgroundColorPalette');
    if (typeSelect) {
      [['max', 'MAX'], ['vk', ru ? 'ВКонтакте' : 'VK']].forEach(function (entry) {
        let option = Array.from(typeSelect.options).find(function (item) { return item.value === entry[0]; });
        if (!option) {
          option = document.createElement('option');
          option.value = entry[0];
          option.textContent = entry[1];
        }
        // Всегда переносим MAX и ВКонтакте в конец списка, сохраняя порядок.
        typeSelect.appendChild(option);
      });
      if (typeof window.updateForm === 'function' && !window.updateForm.__siteWrapped) {
        const originalUpdate = window.updateForm;
        const wrappedUpdate = function () {
          const type = typeSelect.value;
          if (type !== 'max' && type !== 'vk') return originalUpdate.apply(this, arguments);
          typeSelect.value = 'url';
          originalUpdate.apply(this, arguments);
          typeSelect.value = type;
          const urlForm = document.getElementById('urlForm');
          if (urlForm) urlForm.style.display = 'block';
          const input = document.getElementById('urlInput');
          if (input) input.placeholder = type === 'max'
            ? (ru ? 'Ссылка или имя пользователя MAX' : 'MAX profile link or username')
            : (ru ? 'Ссылка или имя пользователя ВКонтакте' : 'VK profile link or username');
        };
        wrappedUpdate.__siteWrapped = true;
        window.updateForm = wrappedUpdate;
      }
      if (typeof window.generateQRCode === 'function' && !window.generateQRCode.__siteWrapped) {
        const originalGenerate = window.generateQRCode;
        const wrappedGenerate = function () {
          const type = typeSelect.value;
          if (type !== 'max' && type !== 'vk') return originalGenerate.apply(this, arguments);
          const input = document.getElementById('urlInput');
          if (!input || !input.value.trim()) {
            alert(ru ? 'Введите ссылку или имя пользователя.' : 'Enter a link or username.');
            return;
          }
          const entered = input.value.trim().replace(/^@/, '');
          const prefix = type === 'max' ? 'https://max.ru/' : 'https://vk.com/';
          const url = /^https?:\/\//i.test(entered) ? entered : prefix + entered;
          const previous = input.value;
          input.value = url;
          typeSelect.value = 'url';
          const result = originalGenerate.apply(this, arguments);
          typeSelect.value = type;
          input.value = previous;
          return result;
        };
        wrappedGenerate.__siteWrapped = true;
        window.generateQRCode = wrappedGenerate;
      }
    }
    [palette, backgroundPalette].forEach(function (colorPalette, paletteIndex) {
      if (!colorPalette || colorPalette.dataset.siteMoreReady) return;
      // qr.html уже содержит штатную кнопку «Еще» для этой палитры.
      // Не создаём вторую кнопку поверх существующей.
      if (colorPalette.id && document.querySelector('.qr-more-colors[data-palette-target="' + colorPalette.id + '"]')) return;
      colorPalette.dataset.siteMoreReady = '1';
      addStyle(
        '#colorPalette,#backgroundColorPalette{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:100%;max-height:none;overflow:visible}' +
        '#colorPalette .color-option,#backgroundColorPalette .color-option{width:100%;min-width:0;aspect-ratio:1;border-radius:9px;cursor:pointer}' +
        '.site-more-qr-colors{width:100%;grid-column:1/-1;margin-top:2px;padding:9px;border:1px solid #64748b;border-radius:9px;background:#334155;color:#fff;font-weight:700}'
      );
      const options = Array.from(colorPalette.querySelectorAll('.color-option'));
      if (options.length <= 10) return;
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'site-more-qr-colors';
      more.id = paletteIndex === 0 ? 'siteMoreQrColors' : 'siteMoreQrBackgroundColors';
      more.textContent = labels.more;
      colorPalette.insertAdjacentElement('afterend', more);
      let shown = 10;
      function update() {
        options.forEach(function (option, index) { option.style.display = index < shown ? '' : 'none'; });
        more.style.display = shown >= options.length ? 'none' : 'block';
      }
      more.addEventListener('click', function () { shown = Math.min(options.length, shown + 10); update(); });
      update();
    });
  }

  /* Color picker: share the current HEX value through Telegram's share flow. */
  function enhanceColorPicker() {
    const hex = document.querySelector('input.hex');
    if (!hex) return;
    const buttons = Array.from(document.querySelectorAll('button'));
    const copy = buttons.find(function (button) {
      return /copy|копир/i.test((button.textContent || '') + ' ' + (button.title || '')) || button.querySelector('.fa-copy');
    });
    if (!copy || document.getElementById('siteShareColor')) return;
    const share = document.createElement('button');
    share.type = 'button'; share.id = 'siteShareColor'; share.title = labels.share; share.setAttribute('aria-label', labels.share);
    share.innerHTML = '<i class="fa-solid fa-share-from-square"></i>';
    share.style.cssText = 'margin-right:7px;padding:8px 10px;border:0!important;border-radius:6px;background:transparent!important;box-shadow:none!important;color:var(--picker-action-color,#fff);font-size:1.5em;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;';
    copy.parentNode.insertBefore(share, copy);
    share.addEventListener('click', function () {
      const color = (hex.value || '').trim();
      if (!color) return;
      const code = Array.from(document.querySelectorAll('input.hex')).map(function (input) { return input.value.trim(); }).filter(Boolean).join(' / ');
      const text = (ru ? 'Выбранный цвет: ' : 'Selected color: ') + color + (code ? '\n' + (ru ? 'Коды: ' : 'Codes: ') + code : '');
      const url = 'https://t.me/share/url?url=&text=' + encodeURIComponent(text);
      if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.openTelegramLink) {
        window.Telegram.WebApp.openTelegramLink(url);
      } else {
        window.location.href = url;
      }
    });
  }

  /* Font generator: add five modern fonts without loading a large font bundle up front. */
  function enhanceFont() {
    const select = document.getElementById('fontSelect');
    if (!select || !document.getElementById('userText')) return;
    const extraFonts = new Set(['DM Sans', 'Manrope', 'Space Grotesk', 'Playfair Display', 'Bebas Neue']);
    let loaded = false;
    select.addEventListener('change', function () {
      let name = '';
      try {
        const index = Number(select.value);
        if (typeof fonts !== 'undefined' && fonts[index]) name = fonts[index].name;
      } catch (e) {}
      if (!extraFonts.has(name) || loaded) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;700&family=Manrope:wght@400;500;700&family=Playfair+Display:wght@400;700&family=Space+Grotesk:wght@400;500;700&display=swap';
      document.head.appendChild(link);
      loaded = true;
    });
  }

  /* December-only reward boost: two times, with no persistent mutation of base values. */
  function enhanceDecemberTasks() {
    if (!document.getElementById('dailyTasksList')) return;
    const now = new Date();
    if (now.getFullYear() !== 2026 || now.getMonth() !== 11) return;
    if (typeof DAILY_REWARDS !== 'undefined' && Array.isArray(DAILY_REWARDS)) {
      DAILY_REWARDS = DAILY_REWARDS.map(function (value) { return Number(value) * 2; });
    }
    function boostTasks(tasks) {
      if (!Array.isArray(tasks)) return;
      tasks.forEach(function (task) {
        const amount = Number(String(task.rewardText || '').replace(/[^\d]/g, ''));
        if (amount > 0) {
          task.rewardText = (amount * 2).toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
          task.rewardCode = 'return ' + (amount * 2) + ';';
          if (task.successText) task.successText = task.successText.replace(/[0-9][0-9\s]*/, String(amount * 2));
        }
      });
    }
    try { if (typeof TASKS !== 'undefined') boostTasks(TASKS); } catch (e) {}
    try { if (typeof DAILY_TASKS_POOL !== 'undefined') boostTasks(DAILY_TASKS_POOL); } catch (e) {}
    if (typeof window.renderAll === 'function') window.renderAll();
  }

  function startMockupEnhancement() {
    const deviceList = document.getElementById('deviceList');
    if (!deviceList) return;
    if (document.getElementById('mockupMediaStrip')) {
      enhanceMockup();
      return;
    }
    if (window.__siteMockupEnhancementObserver) return;
    window.__siteMockupEnhancementObserver = new MutationObserver(function () {
      if (document.getElementById('mockupMediaStrip')) {
        window.__siteMockupEnhancementObserver.disconnect();
        window.__siteMockupEnhancementObserver = null;
        enhanceMockup();
      }
    });
    window.__siteMockupEnhancementObserver.observe(document.body, { childList: true, subtree: true });
  }


  function installUnifiedForbiddenWordsModal(){
    let modal;
    function currentLanguageIsRussian(){return localStorage.getItem('lang')==='ru'||document.documentElement.lang==='ru';}
    function localizedMessage(){return currentLanguageIsRussian()?'Поле содержит недопустимые слова. Измените текст и попробуйте снова.':'This field contains inappropriate words. Please edit the text and try again.';}
    function show(message){if(!modal){addStyle('.site-forbidden-modal{position:fixed;inset:0;z-index:30000;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(3,5,20,.72);backdrop-filter:blur(8px)}.site-forbidden-modal.show{display:flex}.site-forbidden-card{display:flex;align-items:center;gap:14px;width:100%;max-width:460px;padding:22px;border-radius:20px;background:linear-gradient(145deg,#171735,#0d0d25);border:1px solid rgba(111,96,255,.6);box-shadow:0 20px 60px #0009;color:#fff}.site-forbidden-icon{width:54px;height:54px;flex:0 0 54px;display:grid;place-items:center;border-radius:15px;background:linear-gradient(145deg,#ff7777,#f43f5e);font-size:25px}.site-forbidden-text{flex:1;font-size:15px;line-height:1.4}.site-forbidden-card button{border:0;border-radius:12px;padding:12px 18px;background:linear-gradient(145deg,#655cff,#3828d8);color:white;font-weight:700}');modal=document.createElement('div');modal.className='site-forbidden-modal';modal.innerHTML='<div class="site-forbidden-card" role="alertdialog" aria-modal="true"><div class="site-forbidden-icon">!</div><div class="site-forbidden-text"></div><button type="button">'+(currentLanguageIsRussian()?'Понятно':'OK')+'</button></div>';document.body.appendChild(modal);modal.querySelector('button').addEventListener('click',()=>modal.classList.remove('show'));modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.remove('show');});}modal.querySelector('.site-forbidden-text').textContent=localizedMessage();modal.querySelector('button').textContent=currentLanguageIsRussian()?'Понятно':'OK';modal.classList.add('show');}
    function toast(message){let el=document.getElementById('site-action-toast');if(!el){addStyle('#site-action-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:31000;max-width:calc(100vw - 32px);padding:11px 16px;border-radius:12px;background:rgba(20,20,42,.96);border:1px solid rgba(111,96,255,.45);box-shadow:0 8px 28px #0008;color:#fff;font-size:14px;text-align:center;pointer-events:none;opacity:0;transition:opacity .18s}#site-action-toast.show{opacity:1}');el=document.createElement('div');el.id='site-action-toast';document.body.appendChild(el);}el.textContent=message;el.classList.add('show');clearTimeout(el._hideTimer);el._hideTimer=setTimeout(()=>el.classList.remove('show'),2200);}
    window.showUnifiedForbiddenWordsModal=show;
    const originalAlert=window.showAlertModal;
    window.showAlertModal=function(message){const value=String(message||'');if(/недопустим|запрещ[её]нн|inappropriate words|forbidden words/i.test(value)){show(value);return;}if(/токен скопирован|token copied/i.test(value)&&typeof originalAlert==='function'){originalAlert(value);return;}toast(value);};
    const nativeAlert=window.alert.bind(window);window.alert=function(t){if(/недопустим|запрещ[её]нн|inappropriate words|forbidden words/i.test(String(t||''))){show();return;}nativeAlert(t);};
  }


  function installStatisticsPrivacyGuard() {
    if (window.__generatorStatisticsPrivacyGuard) return;
    window.__generatorStatisticsPrivacyGuard = true;
    const keys = new Set(['created_nicknames','created_descriptions','created_profiles','created_lego','created_fonts','created_ascii_arts','created_qr_codes','created_musics','created_mockups','copied_color_codes','copied_nicknames','copied_descriptions','shared_nicknames','shared_descriptions','shared_qr_codes','shared_mockups','usage_day','usage_week','usage_month','last_day','last_week','last_month','copied_arts','shared_avatars','copied_fonts','shared_music','nick_story','desc_story']);
    const groups = { nickname:new Set(['created_nicknames','nick_story','copied_nicknames','shared_nicknames']), description:new Set(['created_descriptions','desc_story','copied_descriptions','shared_descriptions']), avatar:new Set(['created_profiles','shared_avatars']), lego:new Set(['created_lego']) };
    const nativeSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key,value) {
      const k=String(key);
      if (this===localStorage) {
        if (localStorage.getItem('statistic_turn')==='no' && keys.has(k)) return;
        if (localStorage.getItem('nicknameStatsEnabled')==='no' && groups.nickname.has(k)) return;
        if (localStorage.getItem('descriptionStatsEnabled')==='no' && groups.description.has(k)) return;
        if (localStorage.getItem('avatarStatsEnabled')==='no' && groups.avatar.has(k)) return;
        if (localStorage.getItem('legoStatsEnabled')==='no' && groups.lego.has(k)) return;
      }
      return nativeSet.call(this,key,value);
    };
  }

  function run() {
    installStatisticsPrivacyGuard();
    installUnifiedForbiddenWordsModal();
    startMockupEnhancement();
    enhanceHistory();
    enhanceFavorites();
    enhanceAvatar();
    enhanceLego();
    enhanceAscii();
    enhanceQr();
    // Color share button intentionally removed; keep only the copy button.
    enhanceFont();
    enhanceDecemberTasks();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();