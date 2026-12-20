/* Shared generator preferences: sorting, sharing, statistics and display behavior. */
(function () {
  'use strict';
  const page=(location.pathname.split('/').pop()||'').toLowerCase();
  const statKeys=new Set([
    'created_nicknames','nick_story','copied_nicknames','shared_nicknames',
    'created_descriptions','desc_story','copied_descriptions','shared_descriptions',
    'created_profiles','shared_avatars','created_lego','created_fonts','copied_fonts',
    'created_ascii_arts','copied_arts','created_qr_codes','created_qr','shared_qr_codes',
    'created_musics','created_music','shared_music','shared_fonts','created_mockups','shared_mockups',
    'copied_color_codes','shared_colors','usage_day','usage_week','usage_month',
    'last_day','last_week','last_month'
  ]);
  const pageStats={
    'nickname.html':['nicknameStatsEnabled',['created_nicknames','nick_story','copied_nicknames','shared_nicknames']],
    'nickname_en.html':['nicknameStatsEnabled',['created_nicknames','nick_story','copied_nicknames','shared_nicknames']],
    'description.html':['descriptionStatsEnabled',['created_descriptions','desc_story','copied_descriptions','shared_descriptions']],
    'description_en.html':['descriptionStatsEnabled',['created_descriptions','desc_story','copied_descriptions','shared_descriptions']],
    'avatar.html':['avatarStatsEnabled',['created_profiles','shared_avatars']],
    'avatar_en.html':['avatarStatsEnabled',['created_profiles','shared_avatars']],
    'lego.html':['legoStatsEnabled',['created_lego']],
    'lego_en.html':['legoStatsEnabled',['created_lego']],
    'font.html':['fontStatsEnabled',['created_fonts','copied_fonts']],
    'font_en.html':['fontStatsEnabled',['created_fonts','copied_fonts']],
    'ascii.html':['asciiStatsEnabled',['created_ascii_arts','copied_arts']],
    'ascii_en.html':['asciiStatsEnabled',['created_ascii_arts','copied_arts']],
    'qr.html':['qrStatsEnabled',['created_qr_codes','created_qr','shared_qr_codes']],
    'qr_en.html':['qrStatsEnabled',['created_qr_codes','created_qr','shared_qr_codes']],
    'music.html':['musicStatsEnabled',['created_musics','created_music','shared_music']],
    'music_en.html':['musicStatsEnabled',['created_musics','created_music','shared_music']],
    'colors.html':['colorsStatsEnabled',['copied_color_codes','shared_colors']],
    'colors_en.html':['colorsStatsEnabled',['copied_color_codes','shared_colors']],
    'mockup.html':['mockupStatsEnabled',['created_mockups','shared_mockups']],
    'mockup_en.html':['mockupStatsEnabled',['created_mockups','shared_mockups']]
  };
  if(!window.__generatorStatsGuardInstalled){
    window.__generatorStatsGuardInstalled=true;
    const nativeSetItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      const k=String(key);
      if(this===localStorage&&statKeys.has(k)){
        if(localStorage.getItem('statistic_turn')==='no')return;
        const setting=pageStats[page];
        if(setting&&localStorage.getItem(setting[0])==='no'&&setting[1].includes(k))return;
      }
      return nativeSetItem.call(this,key,value);
    };
  }
  const emojiPattern=/\p{Extended_Pictographic}/u;
  const isEmoji=value=>{try{return emojiPattern.test(String(value||''));}catch(_){return /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(String(value||''));}};
  let originalDecorationOptions=null;
  function applyDecorationSort(){
    if(!page.startsWith('nickname')&&!page.startsWith('description'))return;
    const mode=localStorage.getItem(page.startsWith('nickname')?'nicknameDecorationSort':'descriptionDecorationSort')||'all';
    document.querySelectorAll('.decorated-list button,#decorated-list button').forEach(button=>{
      const hasEmoji=isEmoji(button.textContent||button.getAttribute('data-decoration')||'');
      const visible=mode==='emoji'?hasEmoji:mode==='symbols'?!hasEmoji:true;
      // Use inline display as well as the hidden attribute because generator CSS
      // may assign display styles directly to decoration buttons.
      button.hidden=!visible;
      button.style.display=visible?'':'none';
      button.setAttribute('aria-hidden',visible?'false':'true');
    });
    const select=document.getElementById('emojiSelect');
    if(select){
      if(!originalDecorationOptions||originalDecorationOptions.select!==select){
        originalDecorationOptions={select,options:Array.from(select.options).map(option=>{const clone=option.cloneNode(true);clone.hidden=false;return clone;})};
      }
      const selectedValue=select.value;
      const filtered=originalDecorationOptions.options.filter((option,index)=>{
        if(index===0||!option.value)return true;
        const hasEmoji=isEmoji(option.value+' '+option.textContent);
        return mode==='emoji'?hasEmoji:mode==='symbols'?!hasEmoji:true;
      });
      const values=filtered.map(option=>option.value);
      if(select.options.length!==filtered.length||Array.from(select.options).some((o,i)=>o.value!==filtered[i]?.value||o.hidden!==false)){
        select.replaceChildren(...filtered.map(option=>option.cloneNode(true)));
      }
      if(!values.includes(selectedValue)){select.value='';select.dispatchEvent(new Event('change',{bubbles:true}));}
      else select.value=selectedValue;
    }
  }
  if(page.startsWith('nickname')||page.startsWith('description')){
    applyDecorationSort();
    new MutationObserver(applyDecorationSort).observe(document.body,{childList:true,subtree:true});
    window.addEventListener('pageshow',applyDecorationSort);
  }
  function recordShare(key){localStorage.setItem(key,String(Number(localStorage.getItem(key)||0)+1));}
  function telegramShare(text){
    const url='https://t.me/share/url?url=&text='+encodeURIComponent(text);
    if(window.Telegram?.WebApp?.openTelegramLink)window.Telegram.WebApp.openTelegramLink(url);
    else window.open(url,'_blank','noopener');
  }
  const ru=(document.documentElement.lang||localStorage.getItem('lang')||'ru').toLowerCase().startsWith('ru');
  function systemShare(text,title){
    if(navigator.share){return navigator.share({title,text}).catch(error=>{if(error?.name!=='AbortError')console.warn('Sharing failed:',error);});}
    alert(ru?'Системное меню отправки не поддерживается в этом браузере.':'System sharing is not supported in this browser.');
    return Promise.resolve();
  }
  function askShare(text,title,statKey){
    let modal=document.getElementById('generatorShareChoiceModal');
    if(!modal){
      modal=document.createElement('div');modal.id='generatorShareChoiceModal';
      modal.innerHTML='<div class="generator-share-choice-card" role="dialog" aria-modal="true" aria-labelledby="generatorShareChoiceTitle"><h3 id="generatorShareChoiceTitle"></h3><p class="generator-share-choice-description"></p><div class="generator-share-choice-actions"><button type="button" data-share-choice="telegram">Telegram</button><button type="button" data-share-choice="other"></button><button type="button" data-share-choice="cancel"></button></div></div>';
      const style=document.createElement('style');
      style.textContent='#generatorShareChoiceModal{position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.68);backdrop-filter:blur(7px)}#generatorShareChoiceModal.show{display:flex}#generatorShareChoiceModal .generator-share-choice-card{width:min(100%,360px);padding:22px;border:1px solid rgba(135,120,255,.55);border-radius:20px;background:linear-gradient(145deg,#17134c,#090d35);color:#fff;box-shadow:0 18px 55px rgba(0,0,0,.45);text-align:center}#generatorShareChoiceModal h3{margin:0 0 8px;font-size:19px}#generatorShareChoiceModal p{margin:0 0 18px;color:#c9c8e8;font-size:14px}#generatorShareChoiceModal .generator-share-choice-actions{display:grid;gap:9px}#generatorShareChoiceModal button{border:1px solid rgba(150,140,255,.35);border-radius:12px;padding:12px 14px;background:#282078;color:#fff;font-weight:600;font-size:15px}#generatorShareChoiceModal button[data-share-choice="telegram"]{background:#5142df}#generatorShareChoiceModal button[data-share-choice="cancel"]{background:rgba(255,255,255,.08)}';
      document.head.appendChild(style);document.body.appendChild(modal);
    }
    modal.querySelector('h3').textContent=ru?'Как поделиться?':'How would you like to share?';
    modal.querySelector('.generator-share-choice-description').textContent=ru?'Выберите способ отправки.':'Choose a sharing method.';
    modal.querySelector('[data-share-choice="other"]').textContent=ru?'Другое приложение':'Another app';
    modal.querySelector('[data-share-choice="cancel"]').textContent=ru?'Отмена':'Cancel';
    modal.classList.add('show');
    const close=()=>modal.classList.remove('show');
    modal.querySelectorAll('[data-share-choice]').forEach(button=>{
      button.onclick=()=>{
        const choice=button.dataset.shareChoice;
        if(choice==='telegram'){close();telegramShare(text);recordShare(statKey);}
        else if(choice==='other'){
          button.disabled=true;
          Promise.resolve(systemShare(text,title)).finally(()=>{button.disabled=false;close();});
          recordShare(statKey);
        } else close();
      };
    });
    modal.onclick=event=>{if(event.target===modal)close();};
  }
  function shareText(text,title,mode,statKey){
    if(!text)return;
    if(mode==='ask'){askShare(text,title,statKey);return;}
    if(mode==='telegram'){telegramShare(text);recordShare(statKey);return;}
    systemShare(text,title);recordShare(statKey);
  }
  function interceptShare(button,getText,title,modeKey,statKey){
    if(!button)return;
    button.addEventListener('click',event=>{
      const mode=localStorage.getItem(modeKey)||'telegram';
      if(mode!=='other'&&mode!=='ask')return;
      event.preventDefault();event.stopImmediatePropagation();
      shareText(getText(),title,mode,statKey);
    },true);
  }
  if(page.startsWith('font'))interceptShare(document.getElementById('telegramBtn'),()=>document.getElementById('userText')?.value||'','Font','fontShareMode','shared_fonts');
  if(page.startsWith('nickname'))interceptShare(document.getElementById('send-final'),()=>document.getElementById('final-nickname')?.textContent||'','Nickname','nicknameShareMode','shared_nicknames');
  if(page.startsWith('description'))interceptShare(document.getElementById('shareBtn'),()=>document.getElementById('result')?.textContent||'','Description','descriptionShareMode','shared_descriptions');
  if(page.startsWith('colors')){
    const input=document.querySelector('.hex');
    interceptShare(document.getElementById('shareColorBtn'),()=>{
      const format=document.querySelector('.format-buttons button.active')?.dataset.format||'HEX';
      return format+': '+(input?.value||'');
    },'Color','colorsShareMode','shared_colors');
  }
  if(page.startsWith('ascii')){
    const toggle=document.getElementById('resetPages');
    if(toggle){
      const on=localStorage.getItem('asciiResetPages')!=='no';
      toggle.dataset.checked=on?'true':'false';
      const icon=toggle.querySelector('i');if(icon)icon.className=on?'fa-solid fa-toggle-on':'fa-solid fa-toggle-off';
      toggle.addEventListener('click',()=>localStorage.setItem('asciiResetPages',toggle.dataset.checked==='true'?'yes':'no'));
    }
  }
})();