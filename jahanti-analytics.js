/* JahAnti R16 v1.0 — consent-gated, allowlisted public-page analytics. */
(() => {
  'use strict';
  const cfg = window.JahAntiAnalyticsConfig;
  if (!cfg || window.JahAntiAnalytics) return;
  const games = Object.freeze({fc:'EA Sports FC',fortnite:'Fortnite',cod:'Call of Duty',redsec:'Battlefield REDSEC',domino:'Trupial Domino',shooters:'Combined Shooters'});
  const pages = Object.freeze({
    '/':['home','Home','/'], '/index.html':['home','Home','/'], '/home/':['home','Home','/'], '/home/index.html':['home','Home','/'],
    '/games/':['games','Games','/games/'], '/games/index.html':['games','Games','/games/'], '/games.html':['games','Games','/games/'],
    '/leaderboards/':['leaderboards','Leaderboards','/leaderboards/'], '/leaderboards/index.html':['leaderboards','Leaderboards','/leaderboards/'], '/leaderboards.html':['leaderboards','Leaderboards','/leaderboards/'],
    '/players/':['community','Community','/players/'], '/players/index.html':['community','Community','/players/'],
    '/hall-of-fame/':['achievements','Hall of Fame','/hall-of-fame/'], '/hall-of-fame/index.html':['achievements','Hall of Fame','/hall-of-fame/'],
    '/rules/':['rules','Community Rules','/rules/'], '/rules/index.html':['rules','Community Rules','/rules/'], '/rules.html':['rules','Community Rules','/rules/'],
    '/privacy/':['privacy','Privacy Policy','/privacy/'], '/privacy/index.html':['privacy','Privacy Policy','/privacy/'], '/privacy.html':['privacy','Privacy Policy','/privacy/'],
    '/terms/':['terms','Terms','/terms/'], '/terms/index.html':['terms','Terms','/terms/'], '/terms.html':['terms','Terms','/terms/'],
    '/cookies/':['cookies','Cookie Policy','/cookies/'], '/cookies/index.html':['cookies','Cookie Policy','/cookies/']
  });
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const validPeriod = x => ['weekly','monthly','allTime'].includes(x);
  function describe(url) {
    if (url.origin !== cfg.origin || url.username || url.password || url.hash) return null;
    const path = url.pathname;
    const match = path.match(/^\/games\/(fc|fortnite|cod|redsec|domino|shooters)\/(?:index\.html)?$/);
    let game = match ? match[1] : null;
    if (path === '/game.html') {
      game = url.searchParams.get('game');
      if (!own(games,game)) return null;
    }
    const entry = game ? ['game',games[game],`/games/${game}/`] : own(pages,path) ? pages[path] : null;
    if (!entry) return null; // No player profiles, join/contact, redirects or unknown pages.
    const seen = new Set();
    for (const [k,v] of url.searchParams) {
      if (seen.has(k)) return null;
      seen.add(k);
      if (k === 'period' && (game || entry[0] === 'leaderboards') && validPeriod(v)) continue;
      if (k === 'anchor' && (game || entry[0] === 'leaderboards') && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) continue;
      if (k === 'mode' && game === 'fc' && ['friendlies','official'].includes(v)) continue;
      if (k === 'game' && path === '/game.html' && v === game) continue;
      return null; // Never send arbitrary campaign, search, form or identity parameters.
    }
    // Reject malformed/empty/encoded query representations (even if URLSearchParams drops them).
    if (url.search && url.search.slice(1) !== url.searchParams.toString()) return null;
    return {category:entry[0],title:entry[1],path:entry[2],game,period:url.searchParams.get('period') || ((game || entry[0] === 'leaderboards') ? 'monthly' : 'allTime')};
  }
  function safeReferrer() {
    if (!document.referrer) return '';
    try {
      const u = new URL(document.referrer);
      if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash) return null;
      if (u.origin === cfg.origin) return describe(u) ? u.origin + '/' : null;
      // Only exact, path-free origins of common referring services. Unknown metadata => no tag.
      const allowed = ['https://www.google.com','https://www.google.nl','https://www.google.co.uk','https://www.bing.com','https://duckduckgo.com','https://www.instagram.com','https://instagram.com','https://l.instagram.com','https://www.tiktok.com','https://tiktok.com','https://www.youtube.com','https://youtube.com','https://t.co','https://www.reddit.com','https://discord.com'];
      return allowed.includes(u.origin) && u.pathname === '/' ? u.origin + '/' : null;
    } catch { return null; }
  }
  const current = () => { try {return describe(new URL(location.href));} catch {return null;} };
  let started = {ga:false,cf:false}, stopped = false, initial = null, meta = null;
  const gaDisable = 'ga-disable-' + cfg.ga4;
  function script(src,attrs) {
    const el = document.createElement('script');
    el.async = true;
    el.referrerPolicy = 'strict-origin';
    for (const [k,v] of Object.entries(attrs || {})) el.setAttribute(k,v);
    el.src = src;
    document.head.appendChild(el);
  }
  function send(name,params={}) {
    if (stopped || !started.ga || !current() || !meta || typeof window.gtag !== 'function') return;
    window.gtag('event',name,{...meta,...params,send_to:cfg.ga4});
  }
  function startGA(info,ref) {
    if (started.ga || !/^G-[A-Z0-9]+$/.test(cfg.ga4)) return;
    started.ga = true;
    window[gaDisable] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('js',new Date());
    meta = {page_location:cfg.origin+info.path,page_title:info.title+' — JahAnti',page_referrer:ref};
    window.gtag('set',meta);
    window.gtag('config',cfg.ga4,{...meta,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,allow_ad_personalization:false,cookie_domain:'jahanti.com',cookie_path:'/',cookie_expires:60*86400,cookie_update:false});
    send('page_view');
    if(info.game) send('game_view',{game:info.game});
    if(info.game || info.category==='leaderboards') send('leaderboard_view',{game:info.game||'all',period:info.period});
    if(info.category==='achievements') send('achievement_view',{section:'hall_of_fame'});
    script('https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(cfg.ga4),{'data-ja-analytics':'ga'});
  }
  function startCF() {
    if (started.cf || !/^[a-f0-9]{32}$/i.test(cfg.cloudflare)) return;
    started.cf = true;
    // Cloudflare documents the token in the URL for module/managed loading.
    script('https://static.cloudflareinsights.com/beacon.min.js?token='+encodeURIComponent(cfg.cloudflare),{type:'module','data-ja-analytics':'cf'});
  }
  function apply(choice) {
    if (!cfg.enabled || stopped || !choice) return;
    try { if (sessionStorage.getItem("jahanti.r21.session.v1")) return; } catch { return; }
    const info = current(), ref = safeReferrer();
    if (!info || ref === null) return;
    initial = info;
    if(choice.ga) startGA(info,ref);
    if(choice.cf) startCF();
  }
  function clearCookies() {
    // GA first-party cookie names only; leave site/security/other provider cookies alone.
    try {
      const names = document.cookie.split(';').map(x=>x.split('=')[0].trim()).filter(x=>/^_ga(?:_[A-Z0-9]+)?$/i.test(x));
      for(const name of names) for(const domain of ['', '; Domain=jahanti.com', '; Domain=.jahanti.com']) {
        document.cookie = name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'+domain;
      }
    } catch {}
  }
  function halt(reload=true) {
    stopped = true;
    window[gaDisable] = true;
    if (started.ga || started.cf) {
      // Immediately constrain future network operations in this outgoing document,
      // including same-origin RUM beacons. A request already in flight cannot be recalled.
      const csp = document.createElement('meta');
      csp.httpEquiv = 'Content-Security-Policy';
      csp.content = "connect-src 'none'; img-src 'none'; script-src 'none'; frame-src 'none'; worker-src 'none'";
      document.head.appendChild(csp);
      document.querySelectorAll('script[data-ja-analytics]').forEach(x=>x.remove());
      if(reload) location.reload();
    }
  }
  function periodEvent(period) {
    if(initial && (initial.game || initial.category==='leaderboards') && validPeriod(period)) send('leaderboard_view',{game:initial.game||'all',period});
  }
  document.addEventListener('change',e=>{
    if(e.target.id==='overview-period') periodEvent(e.target.value);
  });
  document.addEventListener('click',e=>{
    if(!started.ga || stopped || !initial || !current()) return;
    const target=e.target instanceof Element?e.target:null;
    if(!target) return;
    const period=target.closest('button[data-period]');
    if(period && period.getAttribute('aria-pressed')!=='true') periodEvent(period.dataset.period);
    // Capture only known public actions; never send clicked text, raw URLs or element IDs.
    const tournament=target.closest('#ja-t-show-archive,#ja-t-archive-link');
    if(tournament && initial.game==='fc') send('tournament_view',{game:'fc',section:'archive'});
    const a=target.closest('a[href]');
    if(!a) return;
    let u; try{u=new URL(a.href);}catch{return;}
    if(u.origin===cfg.origin && ['/join/','/join/index.html'].includes(u.pathname)) send('join_click',{source_page:initial.category});
    if(u.origin===cfg.origin && /^\/players\/[^/]+\/(?:index\.html)?$/.test(u.pathname) && u.pathname!='/players/index.html') send('profile_click',{source_page:initial.category});
    const platforms={'https://www.instagram.com':'instagram','https://www.tiktok.com':'tiktok'};
    if(a.closest('.nav-socials,.footer-socials') && own(platforms,u.origin)) send('social_click',{platform:platforms[u.origin],source_page:initial.category});
  },true);
  const played = new WeakSet();
  document.addEventListener('play',e=>{
    if(started.ga && !stopped && initial?.category==='home' && e.target instanceof HTMLVideoElement && e.target.matches('.ja-video-element') && !played.has(e.target)) {
      played.add(e.target);send('video_play',{section:'highlights'});
    }
  },true);
  // An old document restored from browser history must not resume analytics in a signed-in tab.
  window.addEventListener("pagehide",()=>{if(window.JahAntiR21Config?.enabled&&(started.ga||started.cf))halt(false);});
  window.addEventListener("pageshow",e=>{if(window.JahAntiR21Config?.enabled&&e.persisted&&(started.ga||started.cf))location.reload();});
  window.JahAntiAnalytics=Object.freeze({apply,halt,clearCookies,hasStarted:()=>started.ga||started.cf});
})();
