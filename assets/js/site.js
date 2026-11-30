// HarnessGrid portfolio: live grid behind the hero and muted preview loops on the film cards.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hoverable = matchMedia('(hover: hover)').matches;

  // Tweak bar (review only): loads with ?tweak, or while tweak mode is left on in this browser.
  let tweakOn = false; try { tweakOn = new URLSearchParams(location.search).has('tweak') || !!localStorage.getItem('hg-tweak-on'); } catch { }
  if (tweakOn && document.currentScript) { const t = document.createElement('script'); t.src = document.currentScript.src.replace('site.js', 'tweak.js'); document.body.append(t); }

  // Preview loops load on demand. Default: hover or focus on desktop, in view on touch screens.
  // html[data-preview] (tweak bar) can force "inview" or "off".
  const pref = () => document.documentElement.dataset.preview || 'hover';
  const load = v => { if (!v.src && v.dataset.src) v.src = v.dataset.src; };
  const play = v => { if (reduce || pref() === 'off') return; load(v); v.play().then(() => v.classList.add('on')).catch(() => {}); };
  const stop = v => { v.pause(); v.classList.remove('on'); };
  const cards = [...document.querySelectorAll('.frame video')];
  const byHover = () => hoverable && pref() === 'hover';
  for (const v of cards) {
    const a = v.parentElement;
    a.addEventListener('mouseenter', () => byHover() && play(v)); a.addEventListener('mouseleave', () => byHover() && stop(v));
    a.addEventListener('focus', () => byHover() && play(v)); a.addEventListener('blur', () => byHover() && stop(v));
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (byHover()) return;
      en.isIntersecting && en.intersectionRatio > .5 ? play(en.target) : stop(en.target);
    }), { threshold: [0, .5, 1] });
    cards.forEach(v => io.observe(v));
  }
  addEventListener('hg:tweak', () => { if (pref() === 'off' || byHover()) cards.forEach(stop); });

  // Hero grid: a quiet lattice with a few signals travelling along its lines.
  const cv = document.querySelector('.hero .grid');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const S = 40;
  let w = 0, h = 0, dpr = 1, runners = [], visible = true, raf = 0;
  const seed = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = Math.ceil(w / S), rows = Math.ceil(h / S);
    runners = Array.from({ length: Math.max(4, Math.round(cols * rows / 90)) }, (_, i) => ({
      x: Math.floor(seed(i + 1) * cols) * S, y: Math.floor(seed(i + 9) * rows) * S,
      dx: seed(i + 3) > .5 ? 1 : 0, sign: seed(i + 5) > .5 ? 1 : -1, speed: 0.35 + seed(i + 7) * 0.5, trail: []
    }));
    draw(0);
  }
  function lattice() {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--line').trim() || 'rgba(23,22,28,.07)'; ctx.globalAlpha = .7; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0.5; x < w; x += S) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 0.5; y < h; y += S) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  function draw(dt) {
    lattice();
    for (const r of runners) {
      if (dt) {
        r.p = (r.p || 0) + r.speed * dt * 0.06;
        if (r.p >= S) { // reached the next node: snap to it, sometimes turn
          r.p -= S; r.x = Math.round(r.x / S) * S; r.y = Math.round(r.y / S) * S;
          if (Math.random() < .3) { r.dx = 1 - r.dx; r.sign = Math.random() < .5 ? 1 : -1; }
        }
        const nx = Math.round((r.dx ? r.x - r.sign * (r.p) : r.x) / S) * S, ny = Math.round((r.dx ? r.y : r.y - r.sign * r.p) / S) * S;
        if (r.dx) { r.x = nx + r.sign * r.p; r.y = ny; } else { r.y = ny + r.sign * r.p; r.x = nx; }
        if (r.x < -S) r.x = w; if (r.x > w + S) r.x = 0; if (r.y < -S) r.y = h; if (r.y > h + S) r.y = 0;
        r.trail.push([r.x, r.y]); if (r.trail.length > 46) r.trail.shift();
      }
      for (let i = 1; i < r.trail.length; i++) {
        const [ax, ay] = r.trail[i - 1], [bx, by] = r.trail[i];
        if (Math.abs(ax - bx) > S || Math.abs(ay - by) > S) continue;
        ctx.strokeStyle = `rgba(232,68,58,${(i / r.trail.length) * .55})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ax + .5, ay + .5); ctx.lineTo(bx + .5, by + .5); ctx.stroke();
      }
      ctx.fillStyle = '#e8443a'; ctx.fillRect(r.x - 2, r.y - 2, 5, 5);
    }
  }
  let last = 0;
  function tick(t) { const dt = last ? Math.min(t - last, 50) : 16; last = t; draw(dt); raf = visible ? requestAnimationFrame(tick) : 0; }
  addEventListener('resize', () => { cancelAnimationFrame(raf); size(); if (!reduce && visible) raf = requestAnimationFrame(tick); });
  size();
  if (reduce) return;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); } }).observe(cv);
})();
