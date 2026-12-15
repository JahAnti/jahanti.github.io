/* v0.15: controlled pre-launch access. Server authorizes one member only. No private IDs or names. */
window.JahAntiR17Config = Object.freeze({enabled:true,pilot:true,joinPinRequired:false});
document.addEventListener('DOMContentLoaded',()=>{
 if(window.JahAntiR17Config.enabled===true && window.JahAntiR17Config.pilot!==true)document.querySelectorAll('[data-r17-link]').forEach(x=>x.hidden=false);
});
