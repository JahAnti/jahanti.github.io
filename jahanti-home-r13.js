/* Refinement 13 — homepage only; never rerank or use stale all-time standings. */
(() => {
'use strict';
const games={fortnite:'Fortnite',cod:'Call of Duty',redsec:'Battlefield REDSEC',domino:'Trupial Domino',fc:'EA Sports FC',community:'Community',domino2v2:'Trupial Domino',fifaFriendlies:'EA Sports FC · Friendlies',fifaOfficial:'EA Sports FC · Official'};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;};
const arr=v=>Array.isArray(v)?v:[];
const num=v=>Number(v)||0;
function mondayKey(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const get=k=>Number(parts.find(p=>p.type===k).value);
 const d=new Date(Date.UTC(get('year'),get('month')-1,get('day'),12));d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);
}
function recordValue(a){const v=num(a.value);return a.metric==='reigning'?'Champion':a.metric==='difference'?(v>0?'+':'')+v+' +/-':v.toLocaleString('en-GB')+({maxKills:' kills',maxAssists:' assists',maxPP:' PP',winStreak:' wins',perfect:' perfect games',goals:' goals',maxGoals:' goals',cleanSheets:' clean sheets',titles:' titles'}[a.metric]||'');}
function leaders(data,key,now){const map={fc:'fifaFriendlies',domino:'domino2v2',fortnite:'fortnite',cod:'cod',redsec:'redsec'};return arr(data?.leaderboards?.weekly?.[mondayKey(now)]?.[map[key]]).filter(r=>r.rank===1&&(r.private===true||num(r.matches)>0));}
if(typeof module!=='undefined'){module.exports={mondayKey,leaders,recordValue};return;}
if(document.body.dataset.page!=='home')return;
const profile=p=>'/players/'+encodeURIComponent(p.slug)+'/';
function avatar(p,cls){return window.JAHANTI_AVATAR?.create(p,cls)||el('span',cls,p.name.slice(0,2));}
function playerLink(p,cls){if(p.private===true)return el('span',cls,'Private Player');const a=el('a',cls);a.href=profile(p);a.append(avatar(p,'r13-avatar'),el('span','',p.name));return a;}
function week(data,players){
 const now=new Date(),key=mondayKey(now);const end=new Date(key+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+6);const fmt=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 document.querySelector('#r13-week').textContent=fmt(new Date(key+'T12:00:00Z'))+' – '+fmt(end);
 document.querySelectorAll('[data-top-game]').forEach(card=>{
 const k=card.dataset.topGame,r=card.querySelector('.top-player-result');if(!r)return;r.replaceChildren();
 const rows=leaders(data,k,now).filter(x=>x.private===true||players.has(x.playerId));
 if(!rows.length){r.append(el('p','top-empty',data?'Who will take the lead?':'Weekly rankings unavailable'));if(data)r.append(el('small','','No results this week.'));return;}
 if(k==='fc')r.append(el('small','r13-muted','Friendlies'));
 if(rows.length>1)r.append(el('small','r13-muted','Shared first place'));
 rows.forEach(x=>{const group=el('div','r13-leader');if(x.private===true){group.append(el('span','top-name','Private Player'),el('span','top-stat','Statistics private'));r.append(group);return;}const p=players.get(x.playerId);const link=playerLink(p,'top-player-identity');link.lastChild.className='top-name';link.firstChild.className='top-player-avatar';group.append(link);
 const d=num(x.wins)-num(x.losses);const stat=k==='fc'?`${num(x.wins)} wins · ${num(x.goalDifference)} GD`:k==='domino'?`${d>0?'+':''}${d} +/- · ${num(x.wins)} wins · ${num(x.losses)} losses`:`${num(x.performancePoints)} PP · ${num(x.wins)} wins · ${num(x.kills)} kills · ${num(x.assists)} assists`;group.append(el('span','top-stat',stat));r.append(group);});
 });
}
function carousel(track,controls){
 const prev=controls.querySelector('[data-r13-prev]'),next=controls.querySelector('[data-r13-next]'),pause=controls.querySelector('[data-r13-pause]');let manual=false,hover=false,focus=false,interactUntil=0;const media=matchMedia('(prefers-reduced-motion: reduce)');
 const canScroll=()=>track.scrollWidth>track.clientWidth+2;
 const update=()=>{controls.hidden=!canScroll();};
 const step=dir=>{if(!canScroll())return;const first=track.firstElementChild,delta=first?first.getBoundingClientRect().width+12:track.clientWidth;const max=track.scrollWidth-track.clientWidth;let pos=track.scrollLeft+dir*delta;if(dir>0&&track.scrollLeft>=max-2)pos=0;else if(dir<0&&track.scrollLeft<=2)pos=max;track.scrollTo({left:pos,behavior:media.matches?'instant':'smooth'});};
 prev.onclick=()=>{interactUntil=Date.now()+10000;step(-1);};next.onclick=()=>{interactUntil=Date.now()+10000;step(1);};pause.onclick=()=>{manual=!manual;pause.setAttribute('aria-pressed',String(manual));pause.textContent=manual?'Resume':'Pause';};
 track.addEventListener('pointerenter',()=>hover=true);track.addEventListener('pointerleave',()=>hover=false);controls.addEventListener('pointerenter',()=>hover=true);controls.addEventListener('pointerleave',()=>hover=false);const panel=track.closest('.r13-records');panel.addEventListener('focusin',()=>focus=true);panel.addEventListener('focusout',e=>{focus=panel.contains(e.relatedTarget);});track.addEventListener('pointerdown',()=>interactUntil=Date.now()+10000);track.addEventListener('touchmove',()=>interactUntil=Date.now()+10000,{passive:true});
 new ResizeObserver(update).observe(track);update();setInterval(()=>{if(!manual&&!hover&&!focus&&!media.matches&&!document.hidden&&Date.now()>interactUntil)step(1);},6000);
}

function mobileTopCarousel(){
 const track=document.querySelector('#r13-top-player-track'),controls=document.querySelector('.r13-top-controls');
 if(!track||!controls)return;
 const prev=controls.querySelector('[data-r13-top-prev]'),next=controls.querySelector('[data-r13-top-next]');
 const media=matchMedia('(max-width: 760px)');
 const gap=()=>parseFloat(getComputedStyle(track).gap||getComputedStyle(track).columnGap||0)||0;
 const canScroll=()=>media.matches&&track.scrollWidth>track.clientWidth+2;
 const update=()=>{controls.hidden=!canScroll();};
 const step=dir=>{if(!canScroll())return;const first=track.firstElementChild;const delta=(first?first.getBoundingClientRect().width:track.clientWidth)+gap();const max=track.scrollWidth-track.clientWidth;let pos=track.scrollLeft+dir*delta;if(dir>0&&track.scrollLeft>=max-2)pos=0;else if(dir<0&&track.scrollLeft<=2)pos=max;track.scrollTo({left:pos,behavior:'smooth'});};
 prev.onclick=()=>step(-1); next.onclick=()=>step(1);
 track.addEventListener('keydown',e=>{if(!media.matches)return;if(e.key==='ArrowRight'){e.preventDefault();step(1);}if(e.key==='ArrowLeft'){e.preventDefault();step(-1);}});
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(update).observe(track);
 if(media.addEventListener)media.addEventListener('change',update);else if(media.addListener)media.addListener(update);
 update();
}
function records(data){const track=document.querySelector('#r13-record-track');track.replaceChildren();
 const groups=new Map();arr(data?.players).forEach(p=>arr(p.achievements).filter(a=>a.type==='dynamic'&&a.earned===true).forEach(a=>{if(!groups.has(a.id))groups.set(a.id,{a,holders:[]});groups.get(a.id).holders.push(p);}));
 for(const x of arr(data?.privateRecognition)){const a=arr(data?.achievementCatalogue).find(a=>a.id===x.achievementId&&a.type==='dynamic');if(!a)continue;if(!groups.has(a.id))groups.set(a.id,{a:{...a,earned:true},holders:[]});for(let i=0;i<x.count;i++)groups.get(a.id).holders.push({private:true,name:'Private Player'});}
 if(!groups.size){track.append(el('p','r13-empty',data?'Who will set the first record?':'Record data unavailable.'));return;}
 // One card per record, all tied holders included.
 for(const {a,holders} of groups.values()){const card=el('article','r13-record-card');card.append(el('p','r13-game',games[a.game]||a.category||'JahAnti'));const badge=el('div','r13-record-badge');if(window.JahAntiBadges)badge.innerHTML=window.JahAntiBadges.render(a);else badge.textContent='🏆';card.append(badge,el('h4','',a.name),el('p','r13-record-value',holders.some(p=>!p.private)?recordValue(a):'Record value private'));if(holders.length>1)card.append(el('small','','Shared record'));holders.forEach(p=>card.append(playerLink(p,'r13-record-player')));track.append(card);}
 carousel(track,document.querySelector('.r13-controls'));
}
function snapshot(data){const s=data?.crewSnapshot,keys=['members','matches','victories','achievements','records','titles'];const note=document.querySelector('#r13-stat-note');if(s?.version===1&&keys.every(k=>Number.isSafeInteger(s.stats?.[k])&&s.stats[k]>=0)){document.querySelectorAll('#r13-stats dd').forEach((n,i)=>n.textContent=s.stats[keys[i]].toLocaleString('en-GB'));note.textContent='Confirmed matches and individual wins · current awards and record categories.';}else{note.textContent='Crew statistics are not available yet.';}
 const list=document.querySelector('#r13-activity');list.replaceChildren();const events=s?.version===1?arr(s.activity).slice(0,3):[];const bySlug=new Map(arr(data?.players).map(p=>[p.slug,p]));if(!events.length){list.append(el('li','r13-empty',s?.version===1?'The next crew highlight is waiting to happen.':'Crew activity is not available yet.'));return;}
 const icons={match:'🔥',join:'✦',achievement:'🏅',record:'🏆',tournament:'🏆'};
 events.forEach(e=>{const people=arr(e.people).map(slug=>bySlug.get(slug)).filter(Boolean);if(!people.length)return;const li=el('li','r13-event'),icon=el('span','r13-event-icon',icons[e.type]||'✦');icon.setAttribute('aria-hidden','true');const body=el('div','r13-event-body');body.append(el('strong','',e.title));const links=el('div','r13-event-people');people.forEach(p=>links.append(playerLink(p,'r13-event-player')));body.append(links);if(e.detail)body.append(el('p','',e.detail));const t=el('time','r13-muted',String(e.date).slice(0,10));t.dateTime=e.date;body.append(t);li.append(icon,body);list.append(li);});if(!list.children.length)list.append(el('li','r13-empty','No crew highlights yet.'));
}
async function init(){const data=await window.JAHANTI_PUBLIC_READY;const players=new Map(arr(data?.players).map(p=>[p.id,p]));week(data,players);mobileTopCarousel();records(data);snapshot(data);}
// All defer scripts finish before DOMContentLoaded; badge renderer is available.
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
