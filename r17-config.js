/* Public release switches only. Enable only with matching server flags after verification. */
window.JahAntiR17Config = Object.freeze({enabled:false,joinPinRequired:false});
document.addEventListener('DOMContentLoaded',()=>{
 if(window.JahAntiR17Config.enabled===true)document.querySelectorAll('[data-r17-link]').forEach(x=>x.hidden=false);
});
