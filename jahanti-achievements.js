/* JahAnti R12: public-only achievement presentation. No private spreadsheet access. */
(function(){
'use strict';
const B=window.JahAntiBadges;
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;};
const names={community:'Community',fortnite:'Fortnite',cod:'Call of Duty',redsec:'Battlefield REDSEC',domino:'Trupial Domino',fc:'EA Sports FC'};
const tierName=n=>B?.tiers?.[n]||'Locked';
const num=x=>Number(x||0).toLocaleString('en-US');
const recordValue=(a,v)=>a.metric==='reigning'?'Champion':a.metric==='difference'?((Number(v)>0?'+':'')+num(v)+' +/-'):num(v)+({maxKills:' kills',maxAssists:' assists',maxPP:' PP',winStreak:' wins',perfect:' perfect games',goals:' goals',maxGoals:' goals',cleanSheets:' clean sheets',titles:' titles'}[a.metric]||'');
function badge(a,cls='r12-badge'){
 const n=el('span',cls+' r12-art');n.title=a.name+' · '+(names[a.game]||a.category||'JahAnti')+(a.type==='progression'?' · '+tierName(a.tier):a.type==='dynamic'&&a.earned?' · Record holder':'');
 const safe=/^assets\/achievements\/[a-z0-9_.-]+\.(png|webp|jpe?g)$/i;
 const fallback=()=>{if(B)n.innerHTML=B.render(a,a.tier||0);else n.textContent='🏅';};
 if(safe.test(a.iconUrl||'')&&(a.type==='manual'||a.earned)){const img=el('img');img.src='/'+a.iconUrl;img.alt=n.title;img.addEventListener('error',fallback,{once:true});n.append(img);}else fallback();
 n.setAttribute('aria-label',n.title);return n;
}
function linkPlayer(p){if(p.private===true)return el('span','r12-player','Private Player');const a=el('a','r12-player',p.name);a.href='/players/'+encodeURIComponent(p.slug||p.id.toLowerCase())+'/';return a;}
function description(a){return a.description||'JahAnti achievement';}
function statusText(a){if(a.type==='progression')return a.earned?tierName(a.tier):'In progress';if(a.type==='dynamic')return a.earned?'Current record holder':'In progress';return a.earned?'Exclusive honour':'Manual award';}
function detail(a,mode){
 const card=el('article','r12-card'+(mode==='profile'&&!a.earned?' r12-locked r12-in-progress':'')),row=el('div','r12-card-top'),text=el('div','r12-card-text');
 row.append(badge(a),text);text.append(el('div','r12-eyebrow',names[a.game]||a.category),el('h3','',a.name),el('p','r12-status',mode==='catalogue'?a.type==='progression'?'Six progression tiers':a.type==='dynamic'?'Dynamic record holder':'Exclusive honour':statusText(a)));card.append(row,el('p','r12-description',description(a)));
 if(a.type==='progression'){
   if(mode==='profile'){
     const next=a.next;const label=next!=null?`Next: ${tierName((Number(a.tier)||0)+1)} · ${num(a.value)} / ${num(next)}`:`Maximum tier achieved · ${num(a.value)}`;
     const meter=el('progress','r12-progress');meter.max=next||Math.max(Number(a.value),1);meter.value=Math.max(0,Math.min(meter.max,Number(a.value)||0));meter.setAttribute('aria-label',label);
     card.append(el('p','r12-progress-label',label),meter);
   }
   const d=el('details','r12-tier-details'),summary=el('summary','',mode==='catalogue'?'View tier requirements':'Tier journey');d.append(summary);const list=el('div','r12-tier-list');
   (a.thresholds||[]).forEach((threshold,i)=>{const line=el('div','r12-tier-line'),reached=mode==='profile'&&Number(a.tier)>=i+1;const date=(a.tierHistory||[]).find(x=>x.tier===i+1)?.date;line.append(badge({...a,tier:i+1},'r12-tier-art'),el('span','',tierName(i+1)),el('strong','',num(threshold)));if(mode==='profile')line.append(el('span','r12-tier-state',reached?(date?'Recorded '+date.slice(0,10):'Reached'):'Locked'));list.append(line);});d.append(list);card.append(d);
 }else if(a.type==='dynamic'){
   card.append(el('p','r12-progress-label',mode==='catalogue'?`Minimum qualifying value: ${num(a.minimum)}`:`Personal value: ${num(a.value)} · Minimum: ${num(a.minimum)}`));
 }
 return card;
}
function filterSelect(items,label,change){const wrap=el('label','r12-filter'),s=el('select');wrap.append(el('span','',label),s);items.forEach(([value,text])=>{const o=el('option','',text);o.value=value;s.append(o);});s.addEventListener('change',()=>change(s.value));return wrap;}
function profile(container,p){
 const a=p.achievementProgress||[],earned=a.filter(x=>x.earned),manual=earned.filter(x=>x.type==='manual');
 const metrics=el('div','r12-summary');for(const [title,count] of [['Progression',earned.filter(x=>x.type==='progression').length],['Records held',earned.filter(x=>x.type==='dynamic').length],['Exclusive honours',manual.length]]){const m=el('div','r12-metric');m.append(el('strong','',count),el('span','',title));metrics.append(m);}container.append(metrics);
 const controls=el('div','r12-controls'),grid=el('div','r12-grid r12-profile-grid');
 const active=a.filter(x=>x.earned||((x.type==='progression'||x.type==='dynamic')&&Number(x.value)>0));
 let game='all',state='all',sort='earned';
 const compareName=(x,y)=>String(x.name||'').localeCompare(String(y.name||''),'en',{sensitivity:'base'})||String(x.game||'').localeCompare(String(y.game||''));
 const progress=x=>{if(x.type==='manual')return x.earned?1:0;const target=Number(x.type==='progression'?x.next:x.minimum);return target>0?Math.max(0,Math.min(1,(Number(x.value)||0)/target)):(x.earned?1:0);};
 const render=()=>{grid.replaceChildren();let filtered=active.filter(x=>(game==='all'||x.game===game)&&(state==='all'||(state==='earned'?x.earned:!x.earned)));
   if(sort==='name')filtered.sort(compareName);
   else if(sort==='progress')filtered.sort((x,y)=>progress(y)-progress(x)||Number(Boolean(y.earned))-Number(Boolean(x.earned))||compareName(x,y));
   else if(sort==='game')filtered.sort((x,y)=>Object.keys(names).indexOf(x.game)-Object.keys(names).indexOf(y.game)||compareName(x,y));
   else filtered.sort((x,y)=>Number(Boolean(y.earned))-Number(Boolean(x.earned))||Number(y.tier||0)-Number(x.tier||0)||progress(y)-progress(x)||compareName(x,y));
   if(!filtered.length){const message=active.length?'No achievements match these filters.':'No achievements earned or in progress yet. Registered results and exclusive honours will appear here.';const empty=el('p','r12-empty',message);empty.setAttribute('role','status');grid.append(empty);}else filtered.forEach(x=>grid.append(detail(x,'profile')));
 };
 controls.append(filterSelect([['all','All games'],...Object.entries(names)],'Game',v=>{game=v;render();}),filterSelect([['all','Earned & in progress'],['earned','Earned'],['progress','In progress']],'Status',v=>{state=v;render();}),filterSelect([['earned','Earned first'],['progress','Progress (highest first)'],['name','Name A–Z'],['game','Game / community']],'Sort by',v=>{sort=v;render();}));container.append(controls,grid);render();
 const link=el('a','r12-link','Explore the Hall of Fame');link.href='/hall-of-fame/';container.append(link);
}
function section(parent,n,title,desc){const s=el('section','r12-section');s.append(el('span','r12-eyebrow',n),el('h2','',title),el('p','r12-section-desc',desc));parent.append(s);return s;}
function dynamicRecords(parent,defs,players,history,game,privateRecognition=[],privateHistory=[]){
 const relevant=defs.filter(a=>a.type==='dynamic'&&(!game||a.game===game)&&(privateRecognition.some(x=>x.achievementId===a.id&&x.count>0)||players.some(p=>(p.achievements||[]).some(x=>x.id===a.id))||(!game&&((history||[]).some(h=>h.achievementId===a.id)||privateHistory.some(h=>h.achievementId===a.id&&h.count>0))))),grid=el('div','r12-grid');
 for(const a of relevant){const holders=players.flatMap(p=>(p.achievements||[]).filter(x=>x.id===a.id).map(x=>({p,x})));for(const x of privateRecognition.filter(x=>x.achievementId===a.id))for(let i=0;i<x.count;i++)holders.push({p:{private:true},x:{}});const card=el('article','r12-card'),row=el('div','r12-card-top'),title=el('div','r12-card-text');row.append(badge({...a,earned:holders.length>0}),title);title.append(el('div','r12-eyebrow',names[a.game]),el('h3','',a.name),el('p','r12-description',description(a)));card.append(row);if(!holders.length)card.append(el('p','r12-empty','No record holder yet.'));else for(const {p,x} of holders){const l=el('div','r12-holder');l.append(linkPlayer(p),el('strong','',p.private?'—':recordValue(a,x.value)));card.append(l);}
 const events=(history||[]).filter(h=>h.achievementId===a.id),privateCount=privateHistory.find(h=>h.achievementId===a.id)?.count||0;if((events.length||privateCount)&&!game){const d=el('details','r12-record-history');d.append(el('summary','','Record history'));const seen=new Set();for(const h of events.slice().reverse()){const p=players.find(p=>p.id===h.playerId);if(!p)continue;const key=h.playerId+'|'+h.value+'|'+h.date;if(seen.has(key))continue;seen.add(key);const r=el('div','r12-holder');r.append(linkPlayer(p),el('span','',`${recordValue(a,h.value)} · ${String(h.date).slice(0,10)}${h.scoringBasis==='pre-R19'?' · pre-R19 scoring':''}`));d.append(r);}if(privateCount){const r=el('div','r12-holder');r.append(el('span','r12-player','Private Player'+(privateCount===1?'':'s')),el('span','',privateCount+' recorded '+(privateCount===1?'holder':'holders')+' · details withheld'));d.append(r);}card.append(d);}grid.append(card);}
 if(!relevant.length)grid.append(el('p','r12-empty','Record holders will appear as results are registered.'));parent.append(grid);
}
function hall(root,data){
 root.replaceChildren();const defs=Array.isArray(data?.achievementCatalogue)?data.achievementCatalogue:[],players=Array.isArray(data?.players)?data.players:[];const ready=!!data&&Array.isArray(data.achievementCatalogue)&&defs.length>0;
 if(!ready){const message=data?'The achievement catalogue is not available in the published data yet.':'Achievement data is temporarily unavailable.';const notice=el('p','r12-empty',message);notice.setAttribute('role','status');root.append(notice);}
 const unavailable='Achievement data is not available yet.';
 const records=section(root,'01','Current Record Holders','The current holders of each community record, including shared records.');if(ready)dynamicRecords(records,defs,players,data.achievementRecordHistory,undefined,data.privateRecognition||[],data.privateRecordHistory||[]);else records.append(el('p','r12-empty',unavailable));
 const renderHonours=(parent,filter,empty)=>{const grid=el('div','r12-grid');let count=0;for(const p of (ready?players:[])){const awards=(p.achievements||[]).filter(filter);for(const a of awards){const c=el('article','r12-card r12-honour'),row=el('div','r12-card-top'),t=el('div','r12-card-text');row.append(badge(a),t);t.append(el('div','r12-eyebrow',names[a.game]),el('h3','',a.name),linkPlayer(p));c.append(row,el('p','r12-description',description(a)));grid.append(c);count++;}}for(const x of (ready?data.privateRecognition||[]:[])){const a=defs.find(d=>d.id===x.achievementId);if(!a||!filter({...a,tier:a.type==='progression'?6:0}))continue;for(let i=0;i<x.count;i++){const c=el('article','r12-card r12-honour'),row=el('div','r12-card-top'),t=el('div','r12-card-text');row.append(badge({...a,earned:true,tier:a.type==='progression'?6:0}),t);t.append(el('div','r12-eyebrow',names[a.game]),el('h3','',a.name),linkPlayer({private:true}));c.append(row,el('p','r12-description',description(a)));grid.append(c);count++;}}if(!count)grid.append(el('p','r12-empty',empty));parent.append(grid);};
 renderHonours(section(root,'02','Legendary Achievers','Celebrate the highest verified progression tier.'),a=>a.type==='progression'&&Number(a.tier)===6,ready?'No Legendary achievements yet.':unavailable);
 renderHonours(section(root,'03','Exclusive Honours','Recognising the crew’s special contributions and awards.'),a=>a.type==='manual',ready?'No exclusive honours awarded yet.':unavailable);
 const catalogue=section(root,'04','Achievement Catalogue','Explore all achievement families and their requirements.');
 if(!ready){catalogue.append(el('p','r12-empty',unavailable));return;}
 const filters=el('div','r12-controls'),grid=el('div','r12-grid'),count=el('p','r12-page-count'),nav=el('nav','r12-pagination');
 const heading=catalogue.querySelector('h2');heading.tabIndex=-1;
 count.setAttribute('role','status');count.setAttribute('aria-live','polite');count.setAttribute('aria-atomic','true');
 nav.setAttribute('aria-label','Achievement catalogue pages');
 const size=12;let game='all',type='all',page=1;
 const go=next=>{page=next;render();heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'instant'});};
 const button=(label,next,disabled=false,current=false,ariaLabel='')=>{
   const b=el('button','r12-page-button',label);b.type='button';b.disabled=disabled;
   if(ariaLabel)b.setAttribute('aria-label',ariaLabel);
   if(current){b.setAttribute('aria-current','page');b.disabled=true;}
   b.addEventListener('click',()=>go(next));nav.append(b);
 };
 const render=()=>{
   const entries=defs.filter(a=>(game==='all'||a.game===game)&&(type==='all'||a.type===type));
   const pages=Math.max(1,Math.ceil(entries.length/size));page=Math.max(1,Math.min(page,pages));
   const offset=(page-1)*size;
   grid.replaceChildren();nav.replaceChildren();nav.hidden=pages<=1;
   count.textContent=entries.length?`Showing ${offset+1}–${Math.min(offset+size,entries.length)} of ${entries.length} achievements`:'0 achievements';
   if(!entries.length)grid.append(el('p','r12-empty','No achievement families match.'));
   else entries.slice(offset,offset+size).forEach(a=>grid.append(detail({...a,tier:a.type==='progression'?1:0},'catalogue')));
   if(pages<=1)return;
   button('Previous',page-1,page===1,false,'Previous catalogue page');
   // Keep the control compact for large or custom catalogues. First, last and nearby pages remain available.
   const numbers=[...new Set([1,pages,...Array.from({length:5},(_,i)=>page+i-2).filter(n=>n>=1&&n<=pages)])].sort((a,b)=>a-b);
   let last=0;
   for(const n of numbers){if(last&&n>last+1){const gap=el('span','r12-page-gap','…');gap.setAttribute('aria-hidden','true');nav.append(gap);}button(String(n),n,false,n===page,`Catalogue page ${n}`);last=n;}
   button('Next',page+1,page===pages,false,'Next catalogue page');
 };
 filters.append(filterSelect([['all','All games'],...Object.entries(names)],'Game',v=>{game=v;page=1;render();}),filterSelect([['all','All types'],['progression','Progression'],['dynamic','Dynamic'],['manual','Exclusive']],'Type',v=>{type=v;page=1;render();}));
 catalogue.append(filters,grid,count,nav);render();
}
window.JAHANTI_R12_UI={badge,profile,hall,dynamicRecords};
async function start(){if(window.JAHANTI_PUBLIC_READY)await window.JAHANTI_PUBLIC_READY;const data=window.JAHANTI_PUBLIC_DATA;const root=document.getElementById('r12-hall-content');if(root){document.querySelector('[data-nav="hall-of-fame"]')?.classList.add('active');hall(root,data);return;}if(!data||document.body.dataset.page!=='ranking-game')return;const game=location.pathname.match(/^\/games\/([a-z0-9-]+)\/?$/i)?.[1]||new URLSearchParams(location.search).get('game');if(!['fortnite','cod','redsec','domino','fc'].includes(game))return;const main=document.querySelector('main');if(!main)return;const wrapper=el('div','container r12-game-records');const s=section(wrapper,'','Record Holders','All-Time community records for '+names[game]+'.');dynamicRecords(s,data.achievementCatalogue||[],data.players||[],[],game,data.privateRecognition||[]);const a=el('a','r12-link','Explore the Hall of Fame');a.href='/hall-of-fame/';s.append(a);main.append(wrapper);}
// Defer scripts execute while readyState is interactive, BEFORE DOMContentLoaded.
// Always wait until all deferred scripts (including public-data.js) have run.
if(document.readyState==='complete')start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
