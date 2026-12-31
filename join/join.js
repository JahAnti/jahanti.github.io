(function(){
  'use strict';
  const form=document.getElementById('join-form');
  const submit=document.getElementById('join-submit');
  const message=document.getElementById('form-message');
  const frame=document.getElementById('ja10-response-frame');
  const cfg=window.JAHANTI_JOIN_CONFIG||{};
  let busy=false,widgetId=null,widgetReady=false,timeoutId=null;
  const pin=document.getElementById('join-pin'),confirm=document.getElementById('join-pin-confirm');
  const minimal=()=>window.JahAntiMember?.enabled()===true;
  const pinMode=()=>minimal()||window.JahAntiR17Config?.joinPinRequired===true;
  document.addEventListener('DOMContentLoaded',()=>{if(minimal()){document.querySelectorAll('[data-r21-legacy-join]').forEach(x=>{x.hidden=true;x.querySelectorAll('input,textarea').forEach(el=>{el.disabled=true;});});document.querySelectorAll('[data-r21-minimal-join]').forEach(x=>{x.hidden=false;if(x.tagName==='FIELDSET')x.disabled=false;});document.getElementById('ja21-join-heading').textContent='01 — YOUR JAHANTI IDENTITY';document.getElementById('ja21-join-pin-hint').textContent='Choose a private four-digit PIN for signing in to My JahAnti and confirming submissions. An administrator can reset it after verifying your identity.';document.getElementById('ja21-join-agreements').textContent='03 — AGREEMENTS';}if(pinMode()){document.getElementById('r17-join-pin').hidden=false;for(const x of [pin,confirm]){x.disabled=false;x.required=true;}}});
  function clearPins(){if(pin)pin.value='';if(confirm)confirm.value='';}
  function allowedPin(v){return /^[0-9]{4}$/.test(v)&&!(/^(\d)\1{3}$/.test(v))&&!['1234','4321','0123','3210','2345','5432','3456','6543','4567','7654','5678','8765','6789','9876','7890','0987','1212','1122','2580'].includes(v);}
  function sourceWithin(source,root){try{for(let i=0;source&&i<8;i++){if(source===root)return true;const next=source.parent;if(next===source)break;source=next;}}catch(_){}return false;}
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
    if(pinMode()&&(!allowedPin(pin.value)||pin.value!==confirm.value)){inform('Choose matching, non-obvious four-digit PINs.','error');pin.focus();return;}
    busy=true;available();inform('Submitting your application securely…','info');
    if(!window.crypto?.randomUUID){busy=false;available();inform('Use a secure browser connection.','error');return;}
    requestNonce=crypto.randomUUID();
    document.getElementById('ja10-nonce').value=requestNonce;
    form.action=cfg.endpoint;
    // Native HTML form POST to iframe works across origins without a browser CORS workaround.
    try{HTMLFormElement.prototype.submit.call(form);}catch(_){busy=false;widgetReady=false;inform('Registration could not be sent. Please retry.','error');if(widgetId!==null)turnstile.reset(widgetId);available();return;}finally{clearPins();}
    timeoutId=setTimeout(()=>{busy=false;widgetReady=false;requestNonce='';frame.src='about:blank';inform('No confirmation received. Contact an administrator to check whether your application was received before retrying.','error');if(widgetId!==null)turnstile.reset(widgetId);available();},120000);
  });
  window.addEventListener('message',e=>{
    if(!(/^https:\/\/([a-z0-9-]+[.-])?script\.googleusercontent\.com$/i.test(e.origin)||e.origin==='https://script.google.com'))return;
    const d=e.data;
    if(!sourceWithin(e.source,frame.contentWindow)||!d||d.type!=='JA10_REGISTRATION_RESPONSE'||typeof d.ok!=='boolean'||!busy||d.nonce!==requestNonce)return;
    clearTimeout(timeoutId);requestNonce='';busy=false;widgetReady=false;
    if(window.turnstile&&widgetId!==null)turnstile.reset(widgetId);
    if(d.ok){
      inform(minimal()?'Application received. Wait for administrator approval before signing in.':'Registration received! Your JahAnti name has been reserved.','success');
      form.reset();
      social.disabled=true;submit.textContent='APPLICATION SENT';submit.disabled=true;
    }else{
      inform(String(d.message||'Registration was not completed.').slice(0,200),'error');
      available();
    }
  });
})();
