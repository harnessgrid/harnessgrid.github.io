// HarnessGrid portfolio: code-drawn style worlds.
// Each .world section holds a <canvas data-art="..."> that paints the section's material and its top edge.
// The edge builds once when the section first enters view; ambient motion runs only while the section is visible.
// Motion setting (html[data-motion]): live (default) | once | still. prefers-reduced-motion forces still.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EDGE = 56; // px band at the top of each world where its edge is drawn
  const mode = () => reduce ? 'still' : (root.dataset.motion || 'live');
  const speed = () => parseFloat(root.dataset.speed || '1') || 1;

  // Small deterministic random so every visit draws the same edge.
  const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const ease = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
  const back = t => { t = Math.min(Math.max(t, 0), 1); const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  const ART = {
    // Pixel art: dusk sky, a stepped block skyline that builds column by column, blinking pixel stars.
    pixel: {
      setup(w, h) {
        const r = rng(46), B = 8, cols = Math.ceil(w / B) + 1, tops = [];
        let v = 3;
        for (let i = 0; i < cols; i++) { if (i % 3 === 0) v = Math.max(1, Math.min(6, v + Math.round((r() - .5) * 3))); tops.push(v); }
        const stars = Array.from({ length: Math.round(w * h / 9000) }, () => ({ x: Math.floor(r() * w / 4) * 4, y: EDGE + 30 + Math.floor(r() * (h - EDGE - 60) / 4) * 4, p: r() * 6.28, s: r() < .2 ? 4 : 2 }));
        return { B, tops, stars };
      },
      draw(c, w, h, s, t, e) {
        const g = c.createLinearGradient(0, EDGE, 0, h);
        g.addColorStop(0, '#3a2358'); g.addColorStop(.7, '#24173a'); g.addColorStop(1, '#1b1129');
        const { B, tops } = s, shown = Math.ceil(tops.length * ease(e));
        c.fillStyle = g;
        c.fillRect(0, EDGE, w, h - EDGE);
        for (let i = 0; i < shown; i++) { const k = tops[i] * B; c.fillRect(i * B, EDGE - k, B, k); }
        // a warm horizon line of pixels just under the edge, echoing the desert sunset
        c.fillStyle = 'rgba(255,150,90,.20)';
        for (let i = 0; i < shown; i++) if (i % 2 === 0) c.fillRect(i * B, EDGE + 6, B, 4);
        for (const st of s.stars) {
          const a = .25 + .55 * (0.5 + 0.5 * Math.sin(st.p + t * 1.6));
          c.fillStyle = `rgba(255,236,200,${(a * ease(e)).toFixed(3)})`; c.fillRect(st.x, st.y, st.s, st.s);
        }
      }
    },
    // Clay-look 3D: warm sand, a soft lumpy edge that squashes up with overshoot, shaded clay pebbles bobbing.
    clay: {
      setup(w, h) {
        const r = rng(31), bumps = [], n = Math.max(5, Math.round(w / 170));
        for (let i = 0; i <= n; i++) bumps.push(18 + r() * 26);
        const pebbles = [
          { x: .06, y: .9, rx: 46, ry: 30, col: '#c96a4f' }, { x: .13, y: .95, rx: 26, ry: 18, col: '#e7a35c' },
          { x: .93, y: .86, rx: 54, ry: 34, col: '#8f7bb8' }, { x: .86, y: .95, rx: 22, ry: 15, col: '#d98a74' }
        ].map(p => ({ ...p, ph: r() * 6.28 }));
        return { bumps, pebbles };
      },
      draw(c, w, h, s, t, e) {
        const k = back(e), n = s.bumps.length - 1, step = w / n;
        c.beginPath(); c.moveTo(0, EDGE + 4);
        for (let i = 0; i < n; i++) {
          const x0 = i * step, x1 = x0 + step, top = EDGE + 4 - s.bumps[i] * k;
          c.quadraticCurveTo(x0 + step / 2, top - s.bumps[i] * .35 * k, x1, EDGE + 4 - (s.bumps[i + 1] * .25) * k);
        }
        c.lineTo(w, h); c.lineTo(0, h); c.closePath();
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#f3dcc0'); g.addColorStop(1, '#e8c39a');
        c.fillStyle = g; c.fill();
        c.save(); c.clip();
        c.strokeStyle = 'rgba(160,96,50,.10)'; c.lineWidth = 2; c.stroke(); // rim shading under the lump edge
        c.restore();
        for (const p of s.pebbles) {
          const k = Math.min(1, w / 1100), rx = p.rx * k, ry0 = p.ry * k, floor = h - 18 - ry0 * (p.y > .9 ? .6 : 1.4), bob = Math.sin(t * 1.1 + p.ph) * 3, x = p.x * w, y = floor + bob, ry = ry0 * (1 - .04 * Math.sin(t * 1.1 + p.ph));
          c.fillStyle = 'rgba(120,70,40,.16)'; c.beginPath(); c.ellipse(x + 6, floor + ry * .8, rx * 1.05, ry * .35, 0, 0, 7); c.fill();
          const pg = c.createRadialGradient(x - rx * .35, y - ry * .45, 2, x, y, rx * 1.1);
          pg.addColorStop(0, '#fff3e0'); pg.addColorStop(.25, p.col); pg.addColorStop(1, shade(p.col));
          c.globalAlpha = ease(e); c.fillStyle = pg; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.globalAlpha = 1;
        }
      }
    },
    // Cut paper: navy sheet with a fibrous torn edge that tears left to right, three sound ribbons drifting behind.
    paper: {
      setup(w) {
        const r = rng(7), pts = [];
        for (let x = 0; x <= w + 20; x += 10 + r() * 22) pts.push([x, 22 + (r() - .5) * 20]);
        return { pts };
      },
      draw(c, w, h, s, t, e) {
        const reach = w * ease(e) + 2;
        const tear = (dy, col) => {
          c.beginPath(); c.moveTo(0, EDGE);
          for (const [x, y] of s.pts) { if (x > reach) break; c.lineTo(x, y + dy); }
          c.lineTo(reach, EDGE); c.lineTo(w, EDGE); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fillStyle = col; c.fill();
        };
        tear(-3, '#e9e2d0'); // the pale paper core shows along the tear
        tear(3, '#1e2a44');
        const cols = ['242,181,68', '232,68,58', '233,226,208'];
        c.lineCap = 'round';
        cols.forEach((rgb, i) => {
          c.beginPath();
          const base = h * (.38 + i * .2), amp = 26 + i * 8, ph = t * (.35 + i * .07) + i * 2;
          for (let x = -20; x <= w + 20; x += 16) {
            const y = base + Math.sin(x / (180 + i * 40) + ph) * amp + Math.sin(x / 67 - ph * 1.3) * 6;
            x < 0 ? c.moveTo(x, y) : c.lineTo(x, y);
          }
          c.strokeStyle = `rgba(${rgb},${(.10 * ease(e)).toFixed(3)})`; c.lineWidth = 10 - i * 2; c.stroke();
        });
      }
    },
    // Pencil: graph paper; a graphite line sketches itself across the edge, then construction marks appear.
    pencil: {
      setup(w) {
        const r = rng(15), line = [], ghost = [];
        for (let x = 0; x <= w; x += 6) { line.push([x, EDGE - 10 + Math.sin(x / 140) * 5 + (r() - .5) * 2.2]); ghost.push([x, EDGE - 16 + Math.sin(x / 120 + 1) * 7 + (r() - .5) * 3]); }
        return { line, ghost };
      },
      draw(c, w, h, s, t, e) {
        c.fillStyle = '#fbfbf8'; c.fillRect(0, EDGE - 10, w, h);
        c.strokeStyle = 'rgba(120,150,180,.16)'; c.lineWidth = 1; c.beginPath();
        for (let x = .5; x < w; x += 24) { c.moveTo(x, EDGE); c.lineTo(x, h); }
        for (let y = EDGE + .5; y < h; y += 24) { c.moveTo(0, y); c.lineTo(w, y); }
        c.stroke();
        const path = (pts, upto, col, lw) => {
          c.beginPath(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round';
          pts.forEach(([x, y], i) => { if (x > upto) return; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
        };
        path(s.ghost, w * ease(e * 1.15 - .15), 'rgba(60,62,68,.22)', 1);
        path(s.line, w * ease(e), 'rgba(45,46,52,.85)', 1.8);
        // construction marks, as left visible in a pencil test
        const k = ease((e - .6) / .4);
        if (k > 0) {
          const cx = w * .88, cy = EDGE + 120, rad = Math.min(110, w * .12);
          c.strokeStyle = `rgba(60,62,68,${(.28 * k).toFixed(3)})`; c.lineWidth = 1;
          c.beginPath(); c.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke();
          c.beginPath(); c.moveTo(cx - rad * 1.2, cy); c.lineTo(cx - rad * 1.2 + rad * 2.4 * k, cy); c.moveTo(cx, cy - rad * 1.2); c.lineTo(cx, cy - rad * 1.2 + rad * 2.4 * k); c.stroke();
        }
      }
    },
    // 2D anime sky: a cloud bank rises into the edge, soft sun bloom, cloud puffs drifting.
    sky: {
      setup(w, h) {
        const r = rng(102), bank = [];
        for (let x = -40; x < w + 60; x += 40 + r() * 50) bank.push({ x, r: 34 + r() * 40, d: r() * 14 });
        const puffs = Array.from({ length: 4 }, (_, i) => ({ x: r() * w, y: EDGE + 80 + r() * (h - 260), s: .6 + r() * .7, v: 6 + r() * 8 }));
        return { bank, puffs };
      },
      draw(c, w, h, s, t, e) {
        const g = c.createLinearGradient(0, EDGE, 0, h);
        g.addColorStop(0, '#5aa2e0'); g.addColorStop(.6, '#9cc9ef'); g.addColorStop(1, '#d9ebf8');
        c.fillStyle = g; c.fillRect(0, EDGE, w, h - EDGE);
        const sun = c.createRadialGradient(w * .78, EDGE + 150, 4, w * .78, EDGE + 150, 220);
        sun.addColorStop(0, 'rgba(255,255,255,.75)'); sun.addColorStop(.25, 'rgba(255,255,255,.18)'); sun.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = sun; c.fillRect(0, EDGE, w, h - EDGE);
        const lift = (1 - back(e)) * 50;
        c.fillStyle = '#5aa2e0'; c.fillRect(0, EDGE, w, 4);
        for (const b of s.bank) { c.fillStyle = '#c9def3'; c.beginPath(); c.arc(b.x + 6, EDGE + 18 + b.d + lift, b.r, 0, 7); c.fill(); }
        for (const b of s.bank) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, EDGE + 12 + b.d + lift, b.r, 0, 7); c.fill(); }
        c.globalAlpha = .85 * ease(e);
        for (const p of s.puffs) {
          const x = ((p.x + t * p.v) % (w + 300)) - 150;
          for (const [dx, dy, rr] of [[0, 0, 26], [24, -10, 30], [52, 0, 24], [28, 8, 26]]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + dx * p.s, p.y + dy * p.s, rr * p.s, 0, 7); c.fill(); }
        }
        c.globalAlpha = 1;
      }
    }
  };

  function shade(hex) { const n = parseInt(hex.slice(1), 16); const f = v => Math.round(v * .55); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }

  const worlds = [...document.querySelectorAll('canvas[data-art]')].map(cv => ({ cv, art: ART[cv.dataset.art], ctx: cv.getContext('2d'), e: 0, started: 0, visible: false, w: 0, h: 0, s: null }));
  if (!worlds.length) return;

  function size(W) {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W.w = W.cv.clientWidth; W.h = W.cv.clientHeight;
    W.cv.width = Math.round(W.w * dpr); W.cv.height = Math.round(W.h * dpr);
    W.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W.s = W.art.setup(W.w, W.h);
  }
  function paint(W, now) {
    const m = mode(), t = m === 'live' ? now / 1000 * speed() : 0;
    if (m === 'still') W.e = 1;
    else if (W.started) W.e = Math.min(1, (now - W.started) / (1300 / speed()));
    W.ctx.clearRect(0, 0, W.w, W.h);
    W.art.draw(W.ctx, W.w, W.h, W.s, t, W.e);
  }
  let raf = 0;
  function tick(now) {
    raf = 0; let again = false;
    for (const W of worlds) {
      if (!W.visible) continue;
      if (W.visible && !W.started) W.started = now;
      paint(W, now);
      if (mode() === 'live' || W.e < 1) again = true;
    }
    if (again) raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  worlds.forEach(W => { size(W); paint(W, performance.now()); });
  const io = new IntersectionObserver(es => es.forEach(en => {
    const W = worlds.find(x => x.cv === en.target); W.visible = en.isIntersecting; if (W.visible) kick();
  }), { rootMargin: '80px 0px' });
  worlds.forEach(W => io.observe(W.cv));
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { worlds.forEach(W => { size(W); paint(W, performance.now()); }); kick(); }, 120); });
  // The tweak bar announces setting changes; replay edges so the change is visible.
  addEventListener('hg:tweak', () => { worlds.forEach(W => { W.started = W.visible ? performance.now() : 0; W.e = 0; paint(W, performance.now()); }); kick(); });
})();
