/* v0.15: general access. Server authorizes eligible members. No private IDs or names. */
window.JahAntiR17Config = Object.freeze({enabled:true,pilot:false,joinPinRequired:true});
document.addEventListener('DOMContentLoaded',()=>{
 if(window.JahAntiR17Config.enabled===true && window.JahAntiR17Config.pilot!==true)document.querySelectorAll('[data-r17-link]').forEach(x=>x.hidden=false);
});
