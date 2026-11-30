// HarnessGrid portfolio: review-only tweak bar (stage 4, "Dial").
// Loaded by site.js only when the URL has ?tweak (or tweak mode was left on in this browser).
// Every control sets one data-* attribute on <html>; CSS and worlds.js read those. Nothing in the page is rewritten,
// so Reset All restores the shipped design exactly. Changes are logged and can be copied as JSON for the iteration log.
(() => {
  const root = document.documentElement;
  const KEY = 'hg-tweaks', LOG = 'hg-tweak-log', ON = 'hg-tweak-on';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
    del(k) { try { localStorage.removeItem(k); } catch { } }
  };

  // group -> controls. The first option of each control is the shipped default.
  const GROUPS = [
    ['Colour', [
      ['frame', 'Frame tone', [['white', 'Paper white'], ['warm', 'Warm cream'], ['ink', 'Ink']]],
      ['accent', 'Accent', [['world', 'Per world'], ['signal', 'Signal red'], ['cobalt', 'Cobalt']]]]],
    ['Type', [
      ['display', 'Display face', [['mono', 'Mono'], ['grotesk', 'Grotesque'], ['serif', 'Serif (old draft)']]],
      ['scale', 'Type scale', [['s', 'S'], ['m', 'M'], ['l', 'L']]]]],
    ['Layout', [
      ['head', 'World heading', [['auto', 'Beside single films'], ['top', 'Always above']]],
      ['width', 'Page width', [['contained', 'Contained'], ['wide', 'Wide']]]]],
    ['Imagery', [
      ['frames', 'Film frame', [['lift', 'Lifted'], ['corners', 'Viewfinder'], ['plain', 'Plain']]],
      ['preview', 'Loop preview', [['hover', 'On hover'], ['inview', 'In view'], ['off', 'Off']]]]],
    ['Components', [
      ['cta', 'Buttons', [['square', 'Square'], ['pill', 'Pill'], ['text', 'Text link']]],
      ['meta', 'Card details', [['short', 'Title only'], ['on', 'Style, year, line']]]]],
    ['Motion', [
      ['motion', 'World art', [['live', 'Live'], ['once', 'Edges only'], ['still', 'Still']]],
      ['speed', 'Speed', [['1', '1×'], ['0.5', '0.5×'], ['1.6', '1.6×']]]]],
    ['Density', [
      ['space', 'Spacing', [['regular', 'Regular'], ['tight', 'Tight'], ['airy', 'Airy']]]]]
  ];
  const DEFAULTS = Object.fromEntries(GROUPS.flatMap(([, cs]) => cs.map(([k, , o]) => [k, o[0][0]])));
  const PRESETS = {
    'Shipped (owner pick)': {},
    'Studio (first build)': { accent: 'signal', display: 'grotesk', scale: 'm', frames: 'corners', cta: 'pill', meta: 'on', space: 'regular' },
    'Gallery': { space: 'airy', frames: 'plain', motion: 'once', cta: 'text', head: 'top', scale: 'm', meta: 'on' },
    'Showreel': { frame: 'ink', accent: 'world', width: 'wide', scale: 'l', preview: 'inview', cta: 'pill', space: 'tight' },
    'Old draft look': { frame: 'warm', accent: 'signal', display: 'serif', scale: 'm', frames: 'corners', motion: 'once', cta: 'square', meta: 'on', space: 'regular' }
  };
  // Surprise Me only draws from combinations that stay coherent: a preset base plus up to three low-risk changes.
  const SAFE = { scale: ['s', 'm', 'l'], space: ['tight', 'regular', 'airy'], cta: ['pill', 'square', 'text'], frames: ['corners', 'plain', 'lift'], accent: ['signal', 'cobalt', 'world'], head: ['auto', 'top'] };

  // Attributes the pages ship with on <html> (owner-selected 2026-11-12); Exit restores exactly these.
  const SHIPPED = { ...root.dataset };
  let state = { ...DEFAULTS, ...store.get(KEY, {}) };
  let log = store.get(LOG, []);
  store.set(ON, true);

  const apply = () => {
    for (const [k, v] of Object.entries(state)) root.dataset[k] = v;
    dispatchEvent(new CustomEvent('hg:tweak', { detail: { ...state } }));
  };
  const record = (what, from, to) => {
    log.push({ at: new Date().toISOString().slice(0, 19), page: location.pathname.split('/').pop() || 'index.html', what, from, to });
    log = log.slice(-200); store.set(LOG, log); renderLog();
  };
  const set = (patch, why) => {
    const before = { ...state };
    state = { ...state, ...patch };
    const changed = Object.keys(patch).filter(k => before[k] !== state[k]);
    if (!changed.length) return;
    store.set(KEY, diff());
    apply(); sync();
    if (why) record(why, changed.map(k => `${k}=${before[k]}`).join(' '), changed.map(k => `${k}=${state[k]}`).join(' '));
    else changed.forEach(k => record(k, before[k], state[k]));
    announce(why ? `${why} applied` : `${labelOf(changed[0])} set to ${optLabel(changed[0], state[changed[0]])}`);
  };
  const diff = () => Object.fromEntries(Object.entries(state).filter(([k, v]) => DEFAULTS[k] !== v));
  const labelOf = k => GROUPS.flatMap(g => g[1]).find(c => c[0] === k)[1];
  const optLabel = (k, v) => GROUPS.flatMap(g => g[1]).find(c => c[0] === k)[2].find(o => o[0] === v)[1];

  // ---- UI ----
  const css = `
  .twk-btn{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:50;font:700 14px/1 var(--sans);
    background:#14141a;color:#fff;border:0;padding:12px 16px;border-radius:999px;box-shadow:0 6px 24px #0004;cursor:pointer}
  .twk{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(68px + env(safe-area-inset-bottom,0px));z-index:50;width:min(360px,calc(100vw - 32px));
    max-height:min(78vh,720px);overflow:auto;background:#fff;color:#14141a;border:1px solid #d5d7de;border-radius:14px;box-shadow:0 18px 48px #0003;font:14px/1.4 var(--sans)}
  .twk[hidden]{display:none}
  .twk-h{position:sticky;top:0;background:#fff;padding:14px 16px 10px;border-bottom:1px solid #e6e8ee;display:grid;gap:10px;z-index:1}
  .twk-h b{font-size:15px}
  .twk-row{display:flex;flex-wrap:wrap;gap:6px}
  .twk button.t{font:600 12.5px/1 var(--sans);padding:8px 10px;border:1px solid #c9ccd6;background:#f5f6f8;color:#14141a;border-radius:8px;cursor:pointer}
  .twk button.t:hover{background:#eceef3}
  .twk fieldset{border:0;border-bottom:1px solid #eef0f4;margin:0;padding:12px 16px;display:grid;gap:10px}
  .twk legend{font:700 11px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:#6b7080;padding:0;margin-bottom:8px}
  .twk .ctl{display:grid;gap:5px}
  .twk .ctl > span{font-size:12.5px;color:#454a57}
  .twk .seg{display:flex;flex-wrap:wrap;gap:4px}
  .twk .seg label{position:relative}
  .twk .seg input{position:absolute;opacity:0;inset:0;margin:0}
  .twk .seg label span{display:inline-block;padding:6px 9px;border:1px solid #d5d7de;border-radius:7px;font-size:12.5px;cursor:pointer;background:#fff}
  .twk .seg input:checked + span{background:#14141a;color:#fff;border-color:#14141a}
  .twk .seg input:focus-visible + span,.twk button:focus-visible,.twk-btn:focus-visible{outline:2px solid #2f55d4;outline-offset:2px}
  .twk .seg input:not(:checked) + span.changed{border-color:#14141a}
  .twk-log{padding:12px 16px 16px;display:grid;gap:8px}
  .twk-log ol{margin:0;padding-left:18px;font:12px/1.45 ui-monospace,Consolas,monospace;color:#454a57;max-height:140px;overflow:auto}
  .twk textarea{width:100%;height:96px;font:11.5px/1.4 ui-monospace,Consolas,monospace;border:1px solid #d5d7de;border-radius:8px;padding:8px;resize:vertical}
  .twk-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);

  const btn = document.createElement('button');
  btn.className = 'twk-btn'; btn.type = 'button'; btn.textContent = 'Tweak'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'twk');
  const panel = document.createElement('section');
  panel.className = 'twk'; panel.id = 'twk'; panel.hidden = true; panel.setAttribute('aria-label', 'Design tweaks');
  panel.innerHTML = `<div class="twk-h"><b>Design tweaks</b>
      <div class="twk-row" id="twk-presets">${Object.keys(PRESETS).map(p => `<button type="button" class="t" data-preset="${p}">${p}</button>`).join('')}</div>
      <div class="twk-row"><button type="button" class="t" id="twk-surprise">Surprise me</button><button type="button" class="t" id="twk-reset">Reset all</button><button type="button" class="t" id="twk-exit">Exit tweak mode</button></div></div>
    ${GROUPS.map(([g, cs]) => `<fieldset><legend>${g}</legend>${cs.map(([k, label, opts]) => `<div class="ctl" role="radiogroup" aria-label="${label}"><span>${label}</span><div class="seg">${opts.map(([v, l]) => `<label><input type="radio" name="twk-${k}" id="twk-${k}-${v.replace('.', '_')}" value="${v}"><span>${l}</span></label>`).join('')}</div></div>`).join('')}</fieldset>`).join('')}
    <div class="twk-log"><legend>Change log</legend><ol id="twk-log"></ol>
      <label for="twk-json" style="font-size:12.5px;color:#454a57">Settings and log to keep (copy into the iteration log)</label>
      <textarea id="twk-json" readonly></textarea>
      <div class="twk-row"><button type="button" class="t" id="twk-copy">Copy</button><button type="button" class="t" id="twk-clear">Clear log</button></div></div>
    <p class="twk-sr" aria-live="polite" id="twk-live"></p>`;
  document.body.append(btn, panel);

  const $ = s => panel.querySelector(s);
  const announce = m => { $('#twk-live').textContent = m; };
  function sync() {
    for (const [k, v] of Object.entries(state)) {
      panel.querySelectorAll(`input[name="twk-${k}"]`).forEach(i => { i.checked = i.value === v; });
    }
    $('#twk-json').value = JSON.stringify({ settings: diff(), log }, null, 1);
  }
  function renderLog() {
    $('#twk-log').innerHTML = log.slice(-12).map(l => `<li>${l.at.slice(11)} ${l.what}: ${l.from} → ${l.to}</li>`).join('') || '<li>No changes yet</li>';
    $('#twk-json').value = JSON.stringify({ settings: diff(), log }, null, 1);
  }
  panel.addEventListener('change', ev => { const i = ev.target; if (i.name?.startsWith('twk-')) set({ [i.name.slice(4)]: i.value }); });
  $('#twk-presets').addEventListener('click', ev => { const p = ev.target.dataset.preset; if (p) set({ ...DEFAULTS, ...PRESETS[p] }, `preset ${p}`); });
  $('#twk-reset').addEventListener('click', () => set({ ...DEFAULTS }, 'reset all'));
  $('#twk-surprise').addEventListener('click', () => {
    const names = Object.keys(PRESETS), base = PRESETS[names[Math.floor(Math.random() * names.length)]];
    const keys = Object.keys(SAFE).sort(() => Math.random() - .5).slice(0, 1 + Math.floor(Math.random() * 3));
    const patch = { ...DEFAULTS, ...base };
    keys.forEach(k => { patch[k] = SAFE[k][Math.floor(Math.random() * SAFE[k].length)]; });
    set(patch, 'surprise me');
  });
  $('#twk-copy').addEventListener('click', async () => { const t = $('#twk-json'); t.select(); try { await navigator.clipboard.writeText(t.value); announce('Copied'); } catch { announce('Select the text and copy it'); } });
  $('#twk-clear').addEventListener('click', () => { log = []; store.set(LOG, log); renderLog(); announce('Log cleared'); });
  $('#twk-exit').addEventListener('click', () => {
    store.del(ON); for (const k of Object.keys(DEFAULTS)) { if (k in SHIPPED) root.dataset[k] = SHIPPED[k]; else delete root.dataset[k]; }
    dispatchEvent(new CustomEvent('hg:tweak')); panel.remove(); btn.remove();
    const u = new URL(location.href); u.searchParams.delete('tweak'); history.replaceState(null, '', u);
  });
  const open = v => { panel.hidden = !v; btn.setAttribute('aria-expanded', String(v)); btn.textContent = v ? 'Close' : 'Tweak'; if (v) panel.querySelector('input:checked')?.focus(); };
  btn.addEventListener('click', () => open(panel.hidden));
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });

  apply(); sync(); renderLog();
})();
