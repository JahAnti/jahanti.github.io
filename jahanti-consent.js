/* JahAnti R16 v1.0 — locally stored, versioned opt-in choices. */
(() => {
  'use strict';
  const cfg=window.JahAntiAnalyticsConfig, analytics=window.JahAntiAnalytics;
  if(!cfg || !analytics || document.getElementById('ja-privacy-banner')) return;
  // Compatibility redirects have no measurement and need no intermediate banner.
  if(['/community.html','/community/','/community/index.html'].includes(location.pathname)) return;
  const key='jahanti.privacy.v1', ttl=cfg.consentDays*86400000;
  const empty=()=>({ga:false,cf:false});
  function read(){
    try{
      const x=JSON.parse(localStorage.getItem(key));
      if(!x || x.version!==cfg.version || typeof x.ga!=='boolean'||typeof x.cf!=='boolean'||!Number.isFinite(x.at)|| x.at>Date.now() || Date.now()-x.at>=ttl) return null;
      return {ga:x.ga,cf:x.cf,at:x.at,version:x.version};
    }catch{return null;}
  }
  let choice=cfg.enabled?read():null, dismissed=false, expiryTimer, opener=null;
  let banner,dialog, gaBox,cfBox,notice, bannerNotice;
  const same=(a,b)=>a===b || (!!a&&!!b&&a.ga===b.ga&&a.cf===b.cf&&a.at===b.at);
  function updateBanner(){if(banner)banner.hidden=!cfg.enabled||!!choice||dismissed;}
  function setTimer(){
    clearTimeout(expiryTimer);
    if(choice) expiryTimer=setTimeout(sync, Math.max(100,Math.min(2147483647,choice.at+ttl-Date.now()+10)));
  }
  function sync(){
    const next=cfg.enabled?read():null;
    if(!same(choice,next)){
      const previous=choice;
      choice=next; dismissed=false;
      if(!next?.ga) analytics.clearCookies();
      if(analytics.hasStarted() && (!next || (previous?.ga&&!next.ga)||(previous?.cf&&!next.cf))){analytics.halt();return;}
      analytics.apply(next);
      if(dialog?.open) fill();
      updateBanner();
    }
    setTimer();
  }
  function fill(){
    gaBox.checked=!!choice?.ga;cfBox.checked=!!choice?.cf;
    gaBox.disabled=!cfg.enabled;cfBox.disabled=!cfg.enabled;
    notice.textContent=cfg.enabled?'':'Analytics has not been activated. No optional analytics scripts are loaded.';
    dialog.querySelector('[data-ja-save]').disabled=!cfg.enabled;
  }
  function close(){
    if(dialog.open)dialog.close();
  }
  function save(ga,cf){
    if(!cfg.enabled){close();return;}
    const previous=choice;
    let next={version:cfg.version,at:Date.now(),ga:!!ga,cf:!!cf};
    try{localStorage.setItem(key,JSON.stringify(next));if(!same(next,read()))throw Error('Storage unavailable');}
    catch{
      // Do not load providers without a reliably stored choice.
      try{localStorage.removeItem(key);}catch{}
      choice=null; analytics.clearCookies();
      if(analytics.hasStarted()){analytics.halt();return;}
      dismissed=true;updateBanner();close();
      bannerNotice.textContent='Privacy preferences could not be saved. Optional analytics remain disabled.';
      banner.hidden=false;
      return;
    }
    choice=next;dismissed=false;
    if(!next.ga)analytics.clearCookies();
    if(analytics.hasStarted() && ((previous?.ga&&!next.ga)||(previous?.cf&&!next.cf))){analytics.halt();return;}
    close(); updateBanner(); analytics.apply(next);setTimer();
  }
  function open(el){
    opener=el;fill();
    if(typeof dialog.showModal==='function') {if(!dialog.open)dialog.showModal();}
    else {location.href='/cookies/';return;}
    dialog.querySelector('[data-ja-close]').focus();
  }
  function init(){
    banner=document.createElement('section');banner.id='ja-privacy-banner';banner.className='ja-privacy-banner';banner.setAttribute('aria-labelledby','ja-privacy-title');banner.hidden=true;
    banner.innerHTML=`<div class="ja-privacy-brand">JAHANTI <span>ONE CREW ALL JAHANTI</span></div>
      <h2 id="ja-privacy-title">Your Privacy Matters</h2>
      <p>We use essential technologies to keep JahAnti working securely. With your permission, Cloudflare and Google Analytics help us understand site traffic, performance and engagement. Google uses analytics cookies. Cloudflare Web Analytics does not use cookies for measurement. Both are optional.</p>
      <p>Your choices do not affect access to JahAnti. Change them anytime in Cookie Preferences.</p>
      <div class="ja-privacy-actions"><button type="button" data-ja-accept>Accept all</button><button type="button" data-ja-reject>Reject optional</button></div>
      <button class="ja-privacy-secondary" type="button" data-ja-custom>Customize preferences</button>
      <div class="ja-privacy-links"><a href="/privacy/">Privacy Policy</a> · <a href="/cookies/">Cookie Policy</a></div><p data-ja-banner-notice role="status" class="ja-privacy-status"></p>`;
    dialog=document.createElement('dialog');dialog.id='ja-privacy-dialog';dialog.className='ja-privacy-dialog';dialog.setAttribute('aria-labelledby','ja-preferences-title');
    dialog.innerHTML=`<div class="ja-privacy-brand">JAHANTI <span>ONE CREW ALL JAHANTI</span></div><div class="ja-privacy-dialog-head"><h2 id="ja-preferences-title">Privacy Preferences</h2><button type="button" data-ja-close aria-label="Close privacy preferences">×</button></div>
      <p>Choose each optional provider separately. No analytics is required to use JahAnti.</p>
      <div class="ja-privacy-choice"><div><strong>Essential technologies</strong><p>Website operation, saved privacy choices and registration security.</p></div><span class="ja-privacy-essential">Always active</span></div>
      <label class="ja-privacy-choice"><span><strong>Cloudflare Web Analytics</strong><span>General traffic and performance; no analytics cookies.</span></span><input type="checkbox" data-ja-cf></label>
      <label class="ja-privacy-choice"><span><strong>Google Analytics</strong><span>Traffic, engagement and selected interactions; uses first-party cookies.</span></span><input type="checkbox" data-ja-ga></label>
      <p class="ja-privacy-status" data-ja-notice role="status"></p>
      <div class="ja-privacy-actions"><button type="button" data-ja-save>Save preferences</button><button type="button" data-ja-reject>Reject optional</button></div>
      <div class="ja-privacy-links"><a href="/privacy/">Privacy Policy</a> · <a href="/cookies/">Cookie Policy</a></div>`;
    document.body.append(banner,dialog);
    gaBox=dialog.querySelector('[data-ja-ga]');cfBox=dialog.querySelector('[data-ja-cf]');notice=dialog.querySelector('[data-ja-notice]');bannerNotice=banner.querySelector('[data-ja-banner-notice]');
    banner.querySelector('[data-ja-accept]').addEventListener('click',()=>save(true,true));
    banner.querySelector('[data-ja-reject]').addEventListener('click',()=>save(false,false));
    banner.querySelector('[data-ja-custom]').addEventListener('click',e=>open(e.currentTarget));
    dialog.querySelector('[data-ja-save]').addEventListener('click',()=>save(gaBox.checked,cfBox.checked));
    dialog.querySelector('[data-ja-reject]').addEventListener('click',()=>save(false,false));
    dialog.querySelector('[data-ja-close]').addEventListener('click',close);
    dialog.addEventListener('close',()=>{if(opener?.isConnected && !opener.closest('[hidden]'))opener.focus();});
    document.querySelectorAll('[data-ja-cookie-preferences]').forEach(a=>a.addEventListener('click',e=>{if(typeof dialog.showModal==='function'){e.preventDefault();open(a);}}));
    if(!choice?.ga)analytics.clearCookies();
    updateBanner();analytics.apply(choice);setTimer();
    window.addEventListener('storage',e=>{if(e.key===key||e.key===null)sync();});
    window.addEventListener('pageshow',sync);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
