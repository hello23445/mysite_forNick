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
      button.hidden=mode==='emoji'?!hasEmoji:mode==='symbols'?hasEmoji:false;
      button.setAttribute('aria-hidden',button.hidden?'true':'false');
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
  function shareText(text,title){
    if(!text)return;
    if((localStorage.getItem('fontShareMode')||'telegram')==='other'&&page.startsWith('font')){
      if(navigator.share){navigator.share({title,text}).then(()=>recordShare('shared_fonts')).catch(e=>{if(e?.name!=='AbortError'&&navigator.clipboard?.writeText)navigator.clipboard.writeText(text).catch(()=>{});});}
      else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).catch(()=>{});
      return;
    }
    if(navigator.share)navigator.share({title,text}).catch(e=>{if(e?.name!=='AbortError'&&navigator.clipboard?.writeText)navigator.clipboard.writeText(text).catch(()=>{});});
    else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).catch(()=>{});
  }
  const fontShare=document.getElementById('telegramBtn');
  if(fontShare&&page.startsWith('font')){
    fontShare.addEventListener('click',event=>{
      if((localStorage.getItem('fontShareMode')||'telegram')!=='other')return;
      event.preventDefault();event.stopImmediatePropagation();
      shareText(document.getElementById('userText')?.value||'','Font');
    },true);
  }
  const nicknameShare=document.getElementById('send-final');
  if(nicknameShare&&page.startsWith('nickname')){
    nicknameShare.addEventListener('click',event=>{
      if((localStorage.getItem('nicknameShareMode')||'telegram')!=='other')return;
      event.preventDefault();event.stopImmediatePropagation();recordShare('shared_nicknames');
      shareText(document.getElementById('final-nickname')?.textContent||'','Nickname');
    },true);
  }
  const descriptionShare=document.getElementById('shareBtn');
  if(descriptionShare&&page.startsWith('description')){
    descriptionShare.addEventListener('click',event=>{
      if((localStorage.getItem('descriptionShareMode')||'telegram')!=='other')return;
      event.preventDefault();event.stopImmediatePropagation();recordShare('shared_descriptions');
      shareText(document.getElementById('result')?.textContent||'','Description');
    },true);
  }
  if(page.startsWith('colors')){
    const input=document.querySelector('.hex');
    const share=document.getElementById('shareColorBtn');
    if(share&&input){
      share.addEventListener('click',event=>{
        if((localStorage.getItem('colorsShareMode')||'telegram')!=='other')return;
        event.preventDefault();event.stopImmediatePropagation();
        const format=document.querySelector('.format-buttons button.active')?.dataset.format||'HEX';
        shareText(format+': '+input.value,'Color');
        recordShare('shared_colors');
      },true);
    }
    const mode=localStorage.getItem('colorsBackgroundRefresh')||'0';
    if(mode==='off'){document.body.style.backgroundColor='#071b49';}
    else if(mode!=='0'){
      let timer=null,lastColor=document.body.style.backgroundColor||getComputedStyle(document.body).backgroundColor;
      const observer=new MutationObserver(()=>{
        const next=document.body.style.backgroundColor;
        if(!next||next===lastColor)return;
        observer.disconnect();document.body.style.backgroundColor=lastColor;
        clearTimeout(timer);
        timer=setTimeout(()=>{lastColor=next;document.body.style.backgroundColor=next;observer.observe(document.body,{attributes:true,attributeFilter:['style']});},Number(mode)*1000);
        observer.observe(document.body,{attributes:true,attributeFilter:['style']});
      });
      observer.observe(document.body,{attributes:true,attributeFilter:['style']});
    }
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