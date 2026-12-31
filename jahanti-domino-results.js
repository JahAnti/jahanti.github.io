/* JahAnti Refinement 9: recent Trupial Domino matches, privacy-safe public feed. */
(() => {
  'use strict';
  const $ = (tag, cls, value) => {
    const n=document.createElement(tag);if(cls)n.className=cls;
    if(value!==undefined)n.textContent=String(value);return n;
  };
  const member = (p) => {
    const text=String(p?.name||'Guest');
    const slug=String(p?.slug||'');
    if(slug && /^[a-z0-9-]{1,64}$/.test(slug)){
      const a=$('a','ja9-person',text);a.href='/players/'+encodeURIComponent(slug)+'/';return a;
    }
    return $('span','ja9-person',text);
  };
  function formatDate(v){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(v||'')))return '';
    return new Date(v+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  }
  function card(match){
    const art=$('article','ja9-result-card');
    const top=$('div','ja9-result-meta');top.append($('span','','TRUPIAL DOMINO'),$('time','',formatDate(match.date)));
    art.append(top);
    const teams=$('div','ja9-result-teams');
    (match.teams||[]).slice(0,2).forEach((team,i)=>{
      const won=match.winner===(i===0?'A':'B');
      const box=$('div','ja9-result-team'+(won?' ja9-winner':''));
      const names=$('div','ja9-result-names');
      (Array.isArray(team)?team:[]).slice(0,2).forEach((p,j)=>{
        if(j)names.append($('span','ja9-amp','&'));
        names.append(member(p));
      });
      box.append(names,$('strong','ja9-result-score',match.scoreHidden?'—':Number(match.scores?.[i])||0));
      box.append($('span','ja9-result-outcome',won?'★ WIN':'LOSS'));
      teams.append(box);
    });
    art.append(teams);return art;
  }
  async function init(){
    const path=location.pathname;
    if(!(document.body.dataset.game==='domino'||/\/games\/domino\/?$/i.test(path)||new URLSearchParams(location.search).get('game')==='domino'))return;
    const container=document.querySelector('.rank-detail-section > .container');if(!container)return;
    const section=$('section','ja9-domino-recent');section.setAttribute('aria-label','Latest Trupial Domino match results');
    const h=$('div','ja9-section-heading');h.append($('h2','','LATEST TRUPIAL DOMINO RESULTS'),$('span','ja9-kicker','LAST FIVE'));
    const nav=$('div','ja9-nav');const back=$('button','ja9-prev','←'),next=$('button','ja9-next','→');
    back.type=next.type='button';back.setAttribute('aria-label','Previous Domino result');next.setAttribute('aria-label','Next Domino result');nav.append(back,next);h.append(nav);section.append(h);
    const track=$('div','ja9-results-track');track.tabIndex=0;track.setAttribute('aria-label','Swipe or scroll to browse recent Domino results');section.append(track);
    container.insertBefore(section,container.firstChild);
    let data;
    try{data=window.JAHANTI_PUBLIC_READY?await window.JAHANTI_PUBLIC_READY:await Promise.resolve(window.JAHANTI_PUBLIC_DATA);}catch(_){data=null;}
    const items=Array.isArray(data?.latestDominoResults)?data.latestDominoResults:[];
    if(!items.length){section.append($('p','ja9-empty','Latest completed Domino matches will appear here.'));track.hidden=true;nav.hidden=true;return;}
    items.slice(0,5).forEach(x=>track.append(card(x)));
    let active=0,stopped=false;
    const go=i=>{
      active=(i+track.children.length)%track.children.length;
      const target=track.children[active];if(target)track.scrollTo({left:target.offsetLeft-track.children[0].offsetLeft,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    };
    back.addEventListener('click',()=>go(active-1));next.addEventListener('click',()=>go(active+1));
    track.addEventListener('scroll',()=>{
      const cards=[...track.children];
      const i=cards.reduce((best,c,j)=>Math.abs(c.offsetLeft-track.children[0].offsetLeft-track.scrollLeft)<Math.abs(cards[best].offsetLeft-track.children[0].offsetLeft-track.scrollLeft)?j:best,0);
      active=i;
    },{passive:true});
    section.addEventListener('pointerenter',()=>stopped=true);
    section.addEventListener('pointerleave',()=>stopped=false);
    section.addEventListener('focusin',()=>stopped=true);
    section.addEventListener('focusout',()=>stopped=false);
    if(items.length<=1)nav.hidden=true;
    if(items.length>1&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      window.setInterval(()=>{if(!stopped&&!document.hidden)go(active+1);},5200);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
