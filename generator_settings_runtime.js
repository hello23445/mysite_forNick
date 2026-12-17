/* Shared generator preferences: sorting, sharing and statistics. */
(function () {
  'use strict';
  const page = (location.pathname.split('/').pop() || '').toLowerCase();
  const statKeys = new Set([
    'created_nicknames','nick_story','copied_nicknames','shared_nicknames',
    'created_descriptions','desc_story','copied_descriptions','shared_descriptions',
    'created_profiles','shared_avatars','created_lego','created_fonts',
    'created_ascii_arts','created_qr_codes','created_musics','created_mockups',
    'copied_color_codes','shared_colors','shared_mockups','usage_day','usage_week',
    'usage_month','last_day','last_week','last_month','copied_arts','copied_fonts',
    'shared_music','shared_qr_codes'
  ]);
  const pageStats = {
    'nickname.html':'nicknameStatsEnabled','nickname_en.html':'nicknameStatsEnabled',
    'description.html':'descriptionStatsEnabled','description_en.html':'descriptionStatsEnabled',
    'avatar.html':'avatarStatsEnabled','avatar_en.html':'avatarStatsEnabled',
    'lego.html':'legoStatsEnabled','lego_en.html':'legoStatsEnabled'
  };
  if (!window.__generatorStatsGuardInstalled) {
    window.__generatorStatsGuardInstalled = true;
    const nativeSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      const k = String(key);
      if (this === localStorage && statKeys.has(k)) {
        if (localStorage.getItem('statistic_turn') === 'no') return;
        const setting = pageStats[page];
        if (setting && localStorage.getItem(setting) === 'no') return;
      }
      return nativeSetItem.call(this, key, value);
    };
  }

  const emojiPattern = new RegExp('\\p{Extended_Pictographic}', 'u');
  function applyDecorationSort() {
    const mode = localStorage.getItem(page.startsWith('nickname') ? 'nicknameDecorationSort' : 'descriptionDecorationSort') || 'all';
    document.querySelectorAll('.decorated-list button, #decorated-list button').forEach(button => {
      const hasEmoji = emojiPattern.test(button.textContent || '');
      button.hidden = mode === 'emoji' ? !hasEmoji : mode === 'symbols' ? hasEmoji : false;
    });
    const decorationSelect = document.getElementById('emojiSelect');
    if (decorationSelect) {
      Array.from(decorationSelect.options).forEach(option => {
        if (!option.value) { option.hidden = false; return; }
        const hasEmoji = emojiPattern.test(option.value);
        option.hidden = mode === 'emoji' ? !hasEmoji : mode === 'symbols' ? hasEmoji : false;
      });
      if (decorationSelect.selectedOptions[0]?.hidden) {
        decorationSelect.value = '';
        decorationSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  }
  if (page.startsWith('nickname') || page.startsWith('description')) {
    applyDecorationSort();
    const observer = new MutationObserver(applyDecorationSort);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function recordShare(key) { localStorage.setItem(key, String(Number(localStorage.getItem(key) || 0) + 1)); }
  function shareText(text, title) {
    if (!text) return;
    if (navigator.share) {
      navigator.share({ title, text }).catch(error => {
        if (error && error.name !== 'AbortError' && navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => {});
      });
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {
        window.open('https://t.me/share/url?url=' + encodeURIComponent(text), '_blank');
      });
    } else {
      window.open('https://t.me/share/url?url=' + encodeURIComponent(text), '_blank');
    }
  }
  const nicknameShare = document.getElementById('send-final');
  if (nicknameShare && page.startsWith('nickname')) {
    nicknameShare.addEventListener('click', event => {
      if ((localStorage.getItem('nicknameShareMode') || 'telegram') !== 'other') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      recordShare('shared_nicknames');
      shareText(document.getElementById('final-nickname')?.textContent || '', 'Nickname');
    }, true);
  }
  const descriptionShare = document.getElementById('shareBtn');
  if (descriptionShare && page.startsWith('description')) {
    descriptionShare.addEventListener('click', event => {
      if ((localStorage.getItem('descriptionShareMode') || 'telegram') !== 'other') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      recordShare('shared_descriptions');
      shareText(document.getElementById('result')?.textContent || '', 'Description');
    }, true);
  }
})();
