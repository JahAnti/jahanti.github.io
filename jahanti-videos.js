/* JahAnti Refinement 8 — auto carousel. Does not touch rankings, players or tournaments. */
(() => {
  'use strict';
  const hero = document.querySelector('#home .hero-grid');
  if (!hero) return;

  const mk = (tag, cls, label) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (label !== undefined) el.textContent = label;
    return el;
  };
  const makeButton = (label, text, cls, handler) => {
    const button = mk('button', cls, text);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.addEventListener('click', handler);
    return button;
  };
  const sameSite = path => {
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return '';
    try {
      const target = new URL(path, location.origin);
      return target.origin === location.origin ? target.href : '';
    } catch { return ''; }
  };

  fetch('/data/videos.json', { cache: 'no-cache' })
    .then(res => { if (!res.ok) throw new Error('Highlights not published'); return res.json(); })
    .then(json => {
      const videoEntries = Array.isArray(json.videos) ? json.videos : [];
      const videos = videoEntries.slice(0, 3).map(v => ({
        title: typeof v.title === 'string' ? v.title.slice(0, 110) : 'JahAnti highlight',
        url: sameSite(v.url),
        poster: sameSite(v.poster)
      })).filter(v => v.url && /\.mp4(?:$|[?#])/i.test(v.url));
      if (!videos.length) return; // Stay exactly as the existing homepage if empty.

      const region = mk('aside', 'ja-video-carousel');
      region.setAttribute('aria-label', 'JahAnti video highlights');
      region.setAttribute('aria-roledescription', 'carousel');

      const header = mk('div', 'ja-video-header');
      const k = mk('span', 'ja-video-kicker', 'JAHANTI HIGHLIGHTS');
      const count = mk('span', 'ja-video-count');
      header.append(k, count);
      region.append(header);

      const stage = mk('div', 'ja-video-stage');
      const slides = [];
      const playerStates = [];
      let active = 0;
      let hasPlayed = false;
      let intervalId;
      let startX = null;

      videos.forEach((v, idx) => {
        const slide = mk('div', 'ja-video-slide');
        slide.setAttribute('aria-roledescription', 'slide');
        slide.setAttribute('aria-label', `${idx + 1} of ${videos.length}: ${v.title}`);
        slide.hidden = idx !== 0;

        const screen = mk('div', 'ja-video-screen');
        const vid = document.createElement('video');
        vid.className = 'ja-video-element';
        vid.src = v.url;
        vid.preload = 'none';
        vid.playsInline = true;
        vid.setAttribute('playsinline', '');
        vid.setAttribute('aria-label', v.title);
        if (v.poster) vid.poster = v.poster;

        const play = makeButton(`Play ${v.title}`, '▶', 'ja-video-play', () => {
          hasPlayed = true;
          clearInterval(intervalId);
          intervalId = undefined;
          play.hidden = true;
          vid.controls = true;
          vid.play().catch(() => { /* Keep native controls available if playback fails. */ });
        });
        vid.addEventListener('play', () => { hasPlayed = true; play.hidden = true; clearInterval(intervalId); intervalId = undefined; });
        vid.addEventListener('ended', () => { vid.controls = true; });

        screen.append(vid, play);
        const caption = mk('div', 'ja-video-caption');
        const title = mk('p', 'ja-video-title', v.title); // Keep the original video title; avoid inherited heading styles.
        caption.append(title);
        slide.append(screen, caption);
        stage.append(slide);
        slides.push(slide);
        playerStates.push({ vid, play });
      });
      region.append(stage);

      const controls = mk('div', 'ja-video-controls');
      const dots = mk('div', 'ja-video-dots');
      const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const show = next => {
        const nextIndex = (next + slides.length) % slides.length;
        if (nextIndex === active) return;
        const old = playerStates[active];
        old.vid.pause();
        old.vid.removeAttribute('controls');
        try { old.vid.currentTime = 0; } catch (_) { /* no metadata yet */ }
        old.play.hidden = false;
        slides[active].hidden = true;
        active = nextIndex;
        slides[active].hidden = false;
        count.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
        Array.from(dots.children).forEach((dot, i) => {
          dot.setAttribute('aria-current', i === active ? 'true' : 'false');
          dot.classList.toggle('is-current', i === active);
        });
      };
      const select = next => { show(next); }; // User playback is never interrupted by a timer.
      if (slides.length > 1) {
        const prev = makeButton('Previous highlight', '‹', 'ja-video-arrow', () => select(active - 1));
        dots.setAttribute('aria-label', 'Select a highlight');
        videos.forEach((_, i) => {
          const dot = makeButton(`Show highlight ${i + 1}`, '', 'ja-video-dot', () => select(i));
          dots.append(dot);
        });
        const next = makeButton('Next highlight', '›', 'ja-video-arrow', () => select(active + 1));
        controls.append(prev, dots, next);
      }
      region.append(controls);
      hero.append(region);
      hero.classList.add('ja-has-video');
      show(0);
      count.textContent = '01 / ' + String(slides.length).padStart(2, '0');
      if (dots.children.length) dots.firstElementChild.setAttribute('aria-current', 'true');
      if (dots.children.length) dots.firstElementChild.classList.add('is-current');
      if (slides.length === 1) controls.hidden = true;

      // Native vertical scrolling stays enabled; horizontal swipes change videos.
      stage.addEventListener('touchstart', event => {
        if (event.touches.length === 1) startX = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }, { passive: true });
      stage.addEventListener('touchend', event => {
        if (!startX || event.changedTouches.length !== 1) return;
        const dx = event.changedTouches[0].clientX - startX.x;
        const dy = event.changedTouches[0].clientY - startX.y;
        startX = null;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && slides.length > 1) {
          select(active + (dx < 0 ? 1 : -1));
        }
      }, { passive: true });

      // Move only while nobody has started watching; respect reduced motion.
      if (slides.length > 1 && !reducedMotion) {
        intervalId = window.setInterval(() => {
          if (!hasPlayed && !document.hidden && !playerStates.some(p => !p.vid.paused)) show(active + 1);
        }, 8000);
      }
    })
    .catch(err => { console.info('JahAnti highlights: not yet available', err.message); });
})();
