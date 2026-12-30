/* R20: fit section titles to their real available width, including dynamic sections. */
(function(){
 'use strict';
 // Keep the intentional homepage hero, player names, card titles and form labels unchanged.
 const selector='main h2, main .r13-subheading, main .ja-page-hero h1, main .ja-hero-game-copy h1, main .ja-legal-page h1, main.ja-legal-page h1';
 const originals=new WeakMap(),widths=new Map();
 let pending=false,observer;
 const px=value=>Number.parseFloat(value)||0;
 function queue(){if(!pending){pending=true;requestAnimationFrame(fitAll);}}
 function fit(h){
   if(!originals.has(h))originals.set(h,{value:h.style.getPropertyValue('font-size'),priority:h.style.getPropertyPriority('font-size')});
   const original=originals.get(h);
   h.style.removeProperty('font-size');if(original.value)h.style.setProperty('font-size',original.value,original.priority);
   h.classList.remove('ja20-one-line');h.classList.add('ja20-fit-heading');
   if(!h.getClientRects().length||!h.textContent.trim()||h.querySelector('br'))return;
   const style=getComputedStyle(h),base=px(style.fontSize);
   // Respect the original font when it is already small, and a scalable reading floor.
   const floor=Math.min(base,px(getComputedStyle(document.documentElement).fontSize)*(base<24?1:1.125));
   if(!base||!h.clientWidth)return;
   const range=document.createRange();range.selectNodeContents(h);
   const fits=()=>{
     const cs=getComputedStyle(h),available=h.clientWidth-px(cs.paddingLeft)-px(cs.paddingRight);
     return available>0&&range.getBoundingClientRect().width<=available+.75;
   };
   h.classList.add('ja20-one-line');
   if(fits())return;
   // Test actual styled text rather than estimating from character count. Never clip.
   h.style.setProperty('font-size',floor+'px');
   if(!fits()){
     h.classList.remove('ja20-one-line');return;
   }
   let low=floor,high=base;
   for(let i=0;i<10;i++){
     const mid=(low+high)/2;h.style.setProperty('font-size',mid+'px');
     if(fits())low=mid;else high=mid;
   }
   h.style.setProperty('font-size',low+'px');
 }
 function fitAll(){
   pending=false;
   const headings=new Set(document.querySelectorAll(selector));
   for(const h of widths.keys())if(!headings.has(h)){observer?.unobserve(h);widths.delete(h);}
   for(const h of headings){
     fit(h);
     if(!widths.has(h))observer?.observe(h);
     widths.set(h,h.clientWidth);
   }
 }
 function start(){
   if('ResizeObserver' in window)observer=new ResizeObserver(entries=>{
     if(entries.some(({target})=>widths.get(target)!==target.clientWidth))queue();
   });
   const main=document.querySelector('main');
   if(main)new MutationObserver(queue).observe(main,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
   window.addEventListener('resize',queue,{passive:true});
   if(document.fonts){document.fonts.ready.then(queue);document.fonts.addEventListener?.('loadingdone',queue);}
   fitAll();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
