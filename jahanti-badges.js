/* Standalone SVG renderer: no network, no external assets, no user HTML. */
(function(root){
const tiers=['Locked','Bronze','Silver','Gold','Platinum','Diamond','Legendary'];
const colors=['#647080','#b87b4c','#b9c5d3','#e5b844','#66c5b9','#65aaf1','#b58aef'];
const codes={community:'JAH',fortnite:'FN',cod:'COD',redsec:'REDSEC',domino:'DOM',fc:'FC'};
const games={community:'Community',fortnite:'Fortnite',cod:'Call of Duty',redsec:'Battlefield REDSEC',domino:'Trupial Domino',fc:'EA Sports FC'};
const icons={
 crosshair:'<circle cx="60" cy="51" r="23"/><circle cx="60" cy="51" r="9"/><path d="M60 22V38 M60 64V80 M31 51H47 M73 51H89"/>',
 target:'<circle cx="60" cy="51" r="24"/><circle cx="60" cy="51" r="15"/><circle cx="60" cy="51" r="5"/><path d="M60 51L85 26 M76 26H85V35"/>',
 hands:'<path d="M30 46L43 32 59 40 68 35 90 49 78 68 66 72 52 64 42 65 30 55Z M43 32L32 29 23 43 30 46 M90 49L96 42 85 29 76 34 M59 40L49 50Q47 56 54 57L63 48 78 62 M52 64L58 58 M66 72L72 66"/>',
 support:'<path d="M60 25L83 34V51Q80 66 60 77 40 66 37 51V34Z M60 38V62 M48 50H72"/>',
 shield:'<path d="M60 24L86 35V53Q82 68 60 79 38 68 34 53V35Z M46 51L56 61 74 42"/>',
 trophy:'<path d="M43 28H77V45Q77 63 60 64 43 63 43 45Z M43 33H32V42Q32 51 44 51 M77 33H88V42Q88 51 76 51 M60 64V74 M45 76H75"/>',
 cup:'<path d="M38 31H82V48Q82 65 60 65 38 65 38 48Z M38 35H29V45Q29 55 39 55 M82 35H91V45Q91 55 81 55 M60 65V76 M43 78H77 M60 36L64 45 74 45 66 51 69 60 60 54 51 60 54 51 46 45 56 45Z"/>',
 bolt:'<path d="M65 23L37 54H57L51 80 85 43H63Z"/>',
 flame:'<path d="M60 24Q78 43 78 55Q78 76 60 78Q42 76 42 59Q42 48 53 39Q50 53 57 57Q65 49 60 24Z M60 58Q70 68 60 73Q50 69 60 58Z"/>',
 calendar:'<rect x="33" y="32" width="54" height="43" rx="5"/><path d="M33 44H87 M45 26V38 M75 26V38 M45 54H50 M58 54H63 M71 54H76 M45 64H50 M58 64H63 M71 64H76"/>',
 calendarStar:'<rect x="33" y="32" width="54" height="43" rx="5"/><path d="M33 44H87 M45 26V38 M75 26V38 M60 47L64 56H74L66 62 69 71 60 65 51 71 54 62 46 56H56Z"/>',
 medal:'<path d="M43 25L55 45 M77 25L65 45 M43 25H55L60 35 65 25H77L65 45H55Z"/><circle cx="60" cy="60" r="17"/><path d="M60 49L64 56 72 57 66 63 68 71 60 67 52 71 54 63 48 57 56 56Z"/>',
 domino:'<rect x="42" y="24" width="36" height="54" rx="4"/><path d="M42 51H78"/><g fill="currentColor" stroke="none"><circle cx="51" cy="34" r="3"/><circle cx="69" cy="42" r="3"/><circle cx="51" cy="59" r="3"/><circle cx="60" cy="65" r="3"/><circle cx="69" cy="72" r="3"/></g>',
 trend:'<path d="M32 73V29 M32 73H89 M40 62L55 47 66 56 87 32 M72 32H87V47"/>',
 gem:'<path d="M38 32H82L91 47 60 77 29 47Z M29 47H91 M38 32L50 47 60 77 70 47 82 32 M50 47L60 32 70 47"/>',
 goal:'<path d="M29 70V33H91V70 M29 45H91 M41 33V70 M54 33V70 M67 33V70 M80 33V70 M29 57H91 M29 70H91"/><circle cx="65" cy="64" r="12" fill="#19212c"/><path d="M65 57L71 61 69 68H61L59 61Z"/>',
 wall:'<rect x="29" y="30" width="62" height="43" rx="3"/><path d="M29 44H91 M29 58H91 M48 30V44 M72 30V44 M60 44V58 M48 58V73 M72 58V73"/>',
 triple:'<circle cx="43" cy="41" r="14"/><circle cx="77" cy="41" r="14"/><circle cx="60" cy="67" r="14"/><path d="M39 37L47 45 M47 37L39 45 M73 37L81 45 M81 37L73 45 M56 63L64 71 M64 63L56 71"/>',
 boot:'<path d="M43 26H60V48L82 57Q92 64 86 73H32V58L43 48Z M32 66H88 M50 35H60 M50 43H60"/>',
 glove:'<path d="M44 76L36 54Q31 43 37 41Q42 39 48 51V29Q48 23 53 26L56 43V23Q61 19 64 25V43L69 27Q74 24 76 30L75 46L81 36Q88 36 85 44L81 62 74 76Z M44 67H77"/>',
 crown:'<path d="M31 38L46 49 60 28 74 49 89 38 80 72H40Z M40 65H80"/>',
 star:'<path d="M60 24L68 42 89 45 74 59 78 79 60 69 42 79 46 59 31 45 52 42Z"/>',
 flag:'<path d="M36 78V25 M36 28Q49 19 61 29T86 29V55Q73 64 61 55T36 55"/>',
 people:'<circle cx="60" cy="37" r="11"/><circle cx="34" cy="44" r="8"/><circle cx="86" cy="44" r="8"/><path d="M42 76V66Q42 53 60 53T78 66V76Z M24 70V64Q24 55 34 55L40 57 M96 70V64Q96 55 86 55L80 57"/>'
};
function escape(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function render(a,tier=0){
 const progress=a.type==='progression',dynamic=a.type==='dynamic',n=Math.max(0,Math.min(6,Math.trunc(Number(tier)||0))),c=progress?colors[n]:dynamic?'#e5b844':'#b58aef';
 const shape=progress?'M60 5L110 28L102 80Q91 110 60 128Q29 110 18 80L10 28Z':dynamic?'M60 5L104 29L112 75L85 116H35L8 75L16 29Z':'M60 7L75 18L93 16L100 34L115 45L108 65L115 83L97 94L91 110L73 108L60 126L47 108L29 110L23 94L5 83L12 65L5 45L20 34L27 16L45 18Z';
 const dots=progress?Array.from({length:n},(_,i)=>{const x=(i-(n-1)/2)*8.5;return `<circle cx="${60+x}" cy="${105-x*x*.027}" r="2.8" fill="${c}"/>`;}).join(''):'';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 135" role="img" aria-label="${escape(a.name+' — '+(games[a.game]||a.game)+' — '+(progress?tiers[n]:a.type))}"><title>${escape(a.name)}</title>${progress&&n===6?`<path d="${shape}" fill="none" stroke="${c}" stroke-width="8" opacity=".15"/>`:''}<path d="${shape}" fill="#19212c" stroke="${c}" stroke-width="3.5"/><path d="${shape}" transform="translate(6 7) scale(.9)" fill="${c}" fill-opacity=".10" stroke="${c}" stroke-width="1"/><g color="${c}" stroke="${c}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round">${icons[a.icon]||icons.star}</g><text x="60" y="91" text-anchor="middle" fill="${c}" font-size="11" font-family="Arial,sans-serif" font-weight="bold" letter-spacing="1">${escape(codes[a.game]||'JAH')}</text>${dots}${dynamic?`<path d="M44 100L51 106L60 96L69 106L76 100L73 115H47Z" fill="${c}"/>`:''}${!progress&&!dynamic?`<path d="M53 100L60 96L67 100L67 109L60 114L53 109Z" fill="${c}"/>`:''}</svg>`;
}
const api={render,tiers,colors,games,icons};if(typeof module!=='undefined')module.exports=api;else root.JahAntiBadges=api;
})(typeof globalThis!=='undefined'?globalThis:this);
