/* JahAnti Refinement 9: public player match history across all recorded games. */
(() => {
  'use strict';
  const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x;};
  const games=[['all','All games'],['domino2v2','Trupial Domino'],['fifaOfficial','EA FC Official'],['fifaFriendlies','EA FC Friendlies'],['fortnite','Fortnite'],['cod','Call of Duty'],['redsec','Battlefield REDSEC']];
  function publicPerson(p){
    const slug=String(p?.slug||'');
    if(/^[a-z0-9-]{1,64}$/.test(slug)){const a=el('a','ja9-history-person',p.name||'JahAnti player');a.href='/players/'+encodeURIComponent(slug)+'/';return a;}
    return el('span','ja9-history-person',p?.name||'Guest');
  }
  function showPeople(title,people){
    if(!Array.isArray(people)||!people.length)return null;
    const line=el('div','ja9-history-people');line.append(el('span','ja9-people-label',title+' '));
    people.forEach((p,i)=>{if(i)line.append(document.createTextNode(' · '));line.append(publicPerson(p));});return line;
  }
  function row(m){
    const box=el('article','ja9-history-card');
    const head=el('div','ja9-history-head');head.append(el('strong','',m.gameLabel||m.game||'Match'));
    const outcome=el('span','ja9-history-outcome ja9-outcome-'+(m.result==='W'?'win':m.result==='L'?'loss':'draw'),m.result==='W'?'WIN':m.result==='L'?'LOSS':'DRAW');
    head.append(outcome);box.append(head);
    const summary=el('div','ja9-history-summary');
    if(m.score)summary.append(el('strong','ja9-history-score',m.score));
    if(['fortnite','cod','redsec'].includes(m.game)&&Number.isFinite(m.performancePoints))summary.append(el('strong','ja19-pp',m.performancePoints+' PP'));
    if(m.kills!==undefined||m.assists!==undefined)summary.append(el('span','',''+(Number(m.kills)||0)+' Kills · '+(Number(m.assists)||0)+' Assists'));
    if(m.mode)summary.append(el('span','',m.mode));
    box.append(summary);
    const teammates=showPeople('With:',m.teammates);if(teammates)box.append(teammates);
    const opponents=showPeople('Against:',m.opponents);if(opponents)box.append(opponents);
    if(/^\d{4}-\d{2}-\d{2}$/.test(m.date||'')){
      const time=el('time','ja9-history-date',new Date(m.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}));time.dateTime=m.date;box.append(time);
    }
    return box;
  }
  async function init(){
    if(document.body.dataset.page!=='player')return;
    let data;
    try{data=window.JAHANTI_PUBLIC_READY?await window.JAHANTI_PUBLIC_READY:await Promise.resolve(window.JAHANTI_PUBLIC_DATA);}catch(_){return;}
    const players=Array.isArray(data?.players)?data.players:[];
    const old=new URLSearchParams(location.search).get('p');
    const fromPath=location.pathname.match(/^\/players\/([^/]+)\/?$/i);
    const key=fromPath?decodeURIComponent(fromPath[1]):old;
    const p=players.find(x=>x.slug===key||String(x.id||'').toLowerCase()===String(key||'').toLowerCase());
    if(!p)return;
    const target=document.getElementById('player-profile');if(!target)return;
    const history=Array.isArray(data?.matchHistory?.[p.slug])?data.matchHistory[p.slug]:[];
    const section=el('section','ja9-history-section');section.append(el('h2','','MATCH HISTORY'));
    const label=el('label','ja9-filter-label','Filter by game');const sel=el('select','ja9-history-filter');
    for(const [key,name] of games){const o=el('option','',name);o.value=key;sel.append(o)}
    label.append(sel);section.append(label);
    const list=el('div','ja9-history-list'),load=el('button','ja9-history-more','Load more matches');load.type='button';section.append(list,load);
    let filter='all',visible=5;
    const render=()=>{
      const records=filter==='all'?history:history.filter(x=>x.game===filter);
      list.replaceChildren();records.slice(0,visible).forEach(x=>list.append(row(x)));
      if(!records.length)list.append(el('p','ja9-empty','No recorded matches for this selection yet.'));
      load.hidden=records.length<=visible;
    };
    sel.addEventListener('change',()=>{filter=sel.value;visible=5;render()});
    load.addEventListener('click',()=>{visible+=5;render()});render();
    // Profile statistics are inserted asynchronously by players.js.
    // R15 v1.3: history belongs before the return link at the end of the card.
    const insertHistory=()=>target.insertBefore(section,target.querySelector(':scope > .profile-back'));
    if(target.querySelector('.profile-statistics')){insertHistory();return;}
    const observer=new MutationObserver(()=>{if(target.querySelector('.profile-statistics')){observer.disconnect();insertHistory()}});
    observer.observe(target,{childList:true,subtree:false});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
