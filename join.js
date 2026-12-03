(function(){
  'use strict';
  const form=document.getElementById('join-form');
  const submit=document.getElementById('join-submit');
  const message=document.getElementById('form-message');
  const frame=document.getElementById('ja10-response-frame');
  const cfg=window.JAHANTI_JOIN_CONFIG||{};
  let busy=false,widgetId=null,widgetReady=false;
  function readyConfig(){
    return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(cfg.endpoint||'')&&
      typeof cfg.turnstileSiteKey==='string'&&cfg.turnstileSiteKey.length>12&& !cfg.turnstileSiteKey.includes('PASTE_');
  }
  function inform(text,kind){message.textContent=text;message.hidden=false;message.className='form-message '+(kind||'info');}
  function available(){submit.disabled=!readyConfig()||!widgetReady||busy;}
  const pub=document.getElementById('publicConsent'),social=document.getElementById('socialsConsent');
  pub.addEventListener('change',()=>{social.disabled=!pub.checked;if(!pub.checked)social.checked=false;});
  social.disabled=true;
  window.ja10TurnstileReady=function(){
    if(!readyConfig()){inform('Registration is being configured. Please check back soon.','error');return;}
    try{
      widgetId=turnstile.render('#ja10-turnstile',{
        sitekey:cfg.turnstileSiteKey,theme:'light',
        callback:()=>{widgetReady=true;available();},
        'expired-callback':()=>{widgetReady=false;available();},
        'error-callback':()=>{widgetReady=false;available();}
      });
    }catch(err){inform('Anti-spam verification could not load. Please refresh the page.','error');}
  };
  if(!readyConfig())inform('Registration is being configured. Please check back soon.','error');
  else {const t=document.createElement('script');t.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=ja10TurnstileReady';t.async=true;t.defer=true;document.head.appendChild(t);}
  let requestNonce='';
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(busy||!readyConfig()||!widgetReady)return;
    if(!form.checkValidity()){form.reportValidity();return;}
    if(!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{2,23}$/u.test(document.getElementById('displayName').value.trim())){
      inform('Choose a JahAnti name of 3–24 letters or numbers.','error');document.getElementById('displayName').focus();return;
    }
    busy=true;available();inform('Submitting your application securely…','info');
    requestNonce=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2);
    document.getElementById('ja10-nonce').value=requestNonce;
    form.action=cfg.endpoint;
    // Native HTML form POST to iframe works across origins without a browser CORS workaround.
    HTMLFormElement.prototype.submit.call(form);
  });
  window.addEventListener('message',e=>{
    if(!(/^https:\/\/([a-z0-9-]+[.-])?script\.googleusercontent\.com$/i.test(e.origin)||e.origin==='https://script.google.com'))return;
    const d=e.data;
    if(!d||d.type!=='JA10_REGISTRATION_RESPONSE'||typeof d.ok!=='boolean'||!busy||d.nonce!==requestNonce)return;
    busy=false;widgetReady=false;
    if(window.turnstile&&widgetId!==null)turnstile.reset(widgetId);
    if(d.ok){
      inform('Application received! An administrator will review it. Your name is reserved while the application is pending.','success');
      form.reset();
      social.disabled=true;submit.textContent='APPLICATION SENT';submit.disabled=true;
    }else{
      inform(String(d.message||'Registration was not completed.').slice(0,200),'error');
      available();
    }
  });
})();
