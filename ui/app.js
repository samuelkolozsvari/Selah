const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const FORMATS = { hd: ['HD 1920 × 1080', 1920, 1080], uhd: ['4K 3840 × 2160', 3840, 2160], wide: ['Ultrawide 3840 × 1280', 3840, 1280] };
const FONTS = ['Helvetica Neue', 'Arial Black', 'Avenir Next', 'Futura', 'Gill Sans', 'Impact', 'Georgia', 'Baskerville', 'Didot', 'Snell Roundhand'];
const LOOK = [['speed', 'Speed', .25, 3], ['zoom', 'Zoom', .5, 2.5], ['bright', 'Brightness', .1, 2], ['glow', 'Glow', 0, 2], ['vignette', 'Dark edges', 0, 1], ['grain', 'Film grain', 0, 1]];
const sceneOf = id => SCENES.find(s => s.id === id);

// Settings kept when you switch to another visual.
const SHARED = { dur: 20, format: 'hd', title: '', titleSize: .12, titleY: .5, titleFont: 'Avenir Next' };
const defaults = sc => ({
  scene: sc.id, v: sc.v ?? 1, colors: [...sc.colors], p: (sc.params || []).map(p => p[3]), amount: sc.amount ?? 1, seed: 1,
  speed: 1, zoom: 1, bright: 1, glow: sc.glow, vignette: sc.vignette ?? .35, grain: .12,
  text: sc.text || '', words: sc.words || '', font: sc.font || '', image: '', flow: 'auto', style: 'code', moves: [], mods: {}, ...SHARED,
});
// Speed plays the same loop faster or slower. (Fitting more movement into a fixed length needs whole cycles, which made the slider jump.)
const loopLength = d => d.dur / d.speed;
// Stored data may be old or damaged: keep only values that have the right type.
function restore(raw) {
  const sc = raw && sceneOf(raw.scene); if (!sc) return null;
  const d = defaults(sc);
  // A visual that was redrawn since then starts with its new colors and shape.
  if ((raw.v ?? 1) !== d.v) raw = { ...raw, v: d.v, colors: 0, p: 0, glow: d.glow, vignette: d.vignette };
  for (const k in d) if (typeof raw[k] === typeof d[k] && typeof d[k] !== 'object' && (typeof d[k] !== 'number' || isFinite(raw[k]))) d[k] = raw[k];
  if (Array.isArray(raw.p)) d.p = d.p.map((v, i) => isFinite(raw.p[i]) && raw.p[i] !== null ? +raw.p[i] : v);
  if (Array.isArray(raw.colors)) d.colors = d.colors.map((c, i) => /^#[0-9a-f]{6}$/i.test(raw.colors[i]) ? raw.colors[i] : c);
  if (Array.isArray(raw.moves)) d.moves = raw.moves.filter(m => Array.isArray(m) && m.length === 5 && m.every(Number.isFinite)).slice(0, 8);
  d.mods = cleanMods(raw.mods);
  if (!FORMATS[d.format]) d.format = 'hd';
  d.dur = Math.min(60, Math.max(5, d.dur)); d.speed = Math.min(3, Math.max(.25, d.speed));
  return d;
}
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { say('Could not save: browser storage is full or blocked.'); return false; }
}
const say = (t, ms = 6000) => { $('msg').textContent = t; clearTimeout(say.t); say.t = setTimeout(() => $('msg').textContent = '', ms); };

let R;
try { R = createRenderer(); } catch (e) { $('stage').textContent = e.message; throw e; }
R.canvas.addEventListener('webglcontextlost', () => { say('The graphics card was reset. Reloading…'); setTimeout(() => location.reload(), 1500); });

const drafts = {};
for (const raw of Object.values(load('selah.drafts', {}) || {})) { const d = restore(raw); if (d) drafts[d.scene] = d; }
let saved = load('selah.saved', []); if (!Array.isArray(saved)) saved = [];
saved = saved.filter(s => s && restore(s.design));
let design = drafts[load('selah.current')] || defaults(sceneOf('embers'));
drafts[design.scene] = design;

let phase = 0, playing = true, exporting = false, hover = null, filter = 'All', quality = 1, slow = 0;
const changed = () => { clearTimeout(changed.t); changed.t = setTimeout(persist, 400); };
const persist = () => { store('selah.drafts', drafts); store('selah.current', design.scene); };
addEventListener('pagehide', persist);

// ---- Gallery ----
const view = $('view').getContext('2d'), thumbs = [];
function thumb(sc) {
  const c = el('canvas', { width: 320, height: 180 });
  thumbs.push([c, defaults(sc)]);
  return c;
}
const cards = SCENES.map(sc => {
  const c = thumb(sc), b = el('button', { onclick: () => open({ ...(drafts[sc.id] || defaults(sc)), ...shared() }) }, c, sc.name);
  b.onpointerenter = () => hover = [c, sc.id === 'picture' && drafts.picture || defaults(sc)]; b.onpointerleave = () => hover = null;
  b.dataset.scene = sc.id;
  return { sc, node: el('div', { className: sc.id === 'picture' ? 'card big' : 'card' }, b) };
});
const shared = () => Object.fromEntries(Object.keys(SHARED).map(k => [k, design[k]]));
const tags = ['Picture', 'Light', 'Particles', 'Shapes', 'Color', 'Nature', 'Cross', 'Words'];
function drawGallery() {
  $('tags').replaceChildren(...['All', ...tags, 'Saved'].map(t => {
    const b = el('button', { onclick: () => { filter = t; drawGallery(); } }, t); b.ariaPressed = t === filter; return b;
  }));
  hover = null; $('gallery').parentNode.scrollTop = 0;
  if (filter === 'All') return $('gallery').replaceChildren(...tags.flatMap(t => [...(t === 'Picture' ? [] : [el('h2', {}, t)]), ...cards.filter(c => c.sc.tag === t).map(c => c.node)]));
  if (filter !== 'Saved') return $('gallery').replaceChildren(...cards.filter(c => c.sc.tag === filter).map(c => c.node));
  $('gallery').replaceChildren(...saved.map(s => {
    const del = el('button', { className: 'del', onclick: () => askDelete(s) }, '×');
    del.ariaLabel = `Delete ${s.name}`;
    return el('div', { className: 'card' }, el('button', { onclick: () => open(restore(s.design)) }, el('img', { src: s.thumb, alt: '' }), s.name), del);
  }), ...(saved.length ? [] : [el('p', {}, 'No saved designs yet. Press “Save design” to keep one here.')]));
}

function askDelete(s) {
  const box = $('deleteDialog'); $('deleteText').textContent = `“${s.name}” will be removed. This cannot be undone.`;
  box.returnValue = ''; box.showModal();
  box.onclose = () => { if (box.returnValue === 'ok') { saved = saved.filter(x => x !== s); store('selah.saved', saved); drawGallery(); } };
}

// ---- Controls ----
function open(d) {
  design = drafts[d.scene] = d;
  loadPicture(d.image);
  for (const c of cards) c.node.firstChild.ariaCurrent = c.sc.id === d.scene;
  drawPanel(); changed();
}
const fill = i => i.style.setProperty('--f', (i.value - i.min) / (i.max - i.min) * 100 + '%');
function slider(label, min, max, def, get, set, step = (max - min) / 200) {
  const show = v => step >= 1 ? String(v) : (+v).toFixed(2);
  const out = el('output', {}, show(get()));
  const input = el('input', { type: 'range', min, max, step, value: get(), title: 'Double-click to reset' });
  input.oninput = () => { set(+input.value); out.textContent = show(input.value); fill(input); changed(); };
  input.ondblclick = () => { input.value = def; input.oninput(); };
  fill(input);
  return el('label', {}, el('span', { className: 'row' }, label, out), input);
}
function field(label, key, rows, onset = () => {}) {
  const t = el('textarea', { rows, value: design[key], maxLength: 4000, spellcheck: false });
  t.oninput = () => { design[key] = t.value; onset(); changed(); };
  return el('label', {}, label, t);
}
function select(label, key, options, onset = () => {}) {
  const s = el('select', {}, ...options.map(([v, t]) => el('option', { value: v }, t)));
  s.value = design[key];
  s.onchange = () => { design[key] = typeof design[key] === 'number' ? +s.value : s.value; onset(); changed(); };
  return el('label', {}, label, s);
}
function segment(label, key, options, onset = () => {}, from = design) {
  const box = el('div', { className: 'segment', role: 'group', ariaLabel: label }, ...options.map(([v, t]) => {
    const b = el('button', { onclick: () => { from[key] = v; for (const x of box.children) x.ariaPressed = x === b; onset(); changed(); } }, t);
    b.ariaPressed = from[key] === v; return b;
  }));
  return el('div', {}, label, box);
}
const icon = (d, title, onclick) => {
  const b = el('button', { title, onclick }); b.ariaLabel = title;
  b.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`; return b;
};
const closed = new Set(['Title on top']);
function modifierSection() {
  const on = design.mods, put = (id, v) => { if (v) on[id] = v; else delete on[id]; drawPanel(); changed(); };
  return section('Modifiers',
    el('div', { className: 'chips' }, ...MODS.map(([id, name, params]) => {
      const b = el('button', { onclick: () => put(id, !on[id] && modStart(params)) }, name); b.ariaPressed = !!on[id]; return b;
    })),
    ...MODS.filter(([id]) => on[id]).map(([id, name, params]) => {
      const off = el('button', { title: 'Remove', onclick: () => put(id) }, '×'); off.ariaLabel = `Remove ${name}`;
      return el('div', { className: 'mod' }, el('h3', {}, name, off), ...params.map(([label, min, max, def, step], i) => Array.isArray(min)
        ? segment(label, i, min, undefined, on[id]) : slider(label, min, max, def, () => on[id][i], v => on[id][i] = v, step)));
    }));
}
function section(name, ...kids) {
  const d = el('details', { open: !closed.has(name) }, el('summary', {}, name), el('div', { className: 'body' }, ...kids));
  d.ontoggle = () => d.open ? closed.delete(name) : closed.add(name);
  return d;
}
const fontSelect = key => select('Font', key, FONTS.map(f => [f, f]));
function setFormat() {
  const [, w, h] = FORMATS[design.format];
  $('stage').style.setProperty('--ar', w / h);
}
function drawPanel() {
  const sc = sceneOf(design.scene), base = defaults(sc), top = $('panel').scrollTop;
  const isPicture = sc.id === 'picture', pic = isPicture && PICTURES[design.image], code = !!pic?.shapes && design.style === 'code';
  const looks = [isPicture ? pictureOf(design).colors : sc.colors, ...PALETTES].map((c, i) => {
    const b = el('button', { title: i ? `Color look ${i}` : 'Original colors', onclick: () => { design.colors = [...c]; if (isPicture) design.p[4] = i ? 1 : 0; drawPanel(); changed(); } });
    b.style.background = `linear-gradient(100deg,${c.join()})`;
    b.ariaLabel = b.title; b.ariaPressed = c.join() === design.colors.join(); return b;
  });
  const colors = ['Dark', 'Deep', 'Main', 'Light'].map((t, i) => {
    const c = el('input', { type: 'color', value: design.colors[i] });
    c.oninput = () => { design.colors[i] = c.value; looks.forEach(b => b.ariaPressed = false); changed(); };
    return el('label', {}, c, t);
  });
  const mover = el('button', { className: 'wide', onclick: () => { setMoving(!moving); mover.ariaPressed = moving; } }, 'Move parts by dragging'); mover.ariaPressed = moving;
  if (!code) setMoving(false);
  $('panel').replaceChildren(
    el('div', { className: 'title' }, el('h2', {}, sc.name),
      icon('<path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c2 0 3.3-1.6 4.3-3.5M20 7h-3c-2 0-3.3 1.6-4.3 3.5M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>', 'New variation', () => { design.seed = 1 + Math.floor(Math.random() * 9999); changed(); }),
      icon('<path d="M4 5v5h5"/><path d="M4.5 10a8 8 0 1 1-.4 4"/>', 'Reset', () => open({ ...defaults(sc), ...shared(), ...(isPicture && { image: design.image, colors: [...pictureOf(design).colors] }) }))),
    ...(isPicture ? [section('Picture',
      el('button', { className: 'wide', onclick: () => $('file').click() }, design.image ? 'Choose another picture' : 'Choose a picture'),
      ...(pic?.shapes ? [segment('Drawn as', 'style', [['code', 'Code shapes'], ['photo', 'Photo']], drawPanel)] : [el('p', { className: 'hint' }, 'Drop or paste a picture anywhere in this window.')]),
      ...(code ? [el('p', { className: 'hint' }, `Rebuilt from ${(pic.shapes.length / 9).toLocaleString('en')} shapes. Sharp at every size.`),
        ...sc.params.slice(5).map(([label, min, max, def], i) => slider(label, min, max, def, () => design.p[i + 5], v => design.p[i + 5] = v)),
        mover, slider('Drag area', .05, 1, .3, () => grabSize, v => { grabSize = v; }),
        el('button', { className: 'wide', onclick: () => { design.moves = []; changed(); } }, 'Put parts back')] : []))] : []),
    section('Colors', el('div', { className: 'looks' }, ...looks), el('div', { className: 'colors' }, ...colors)),
    ...(sc.text || sc.words ? [section('Words',
      ...(sc.text ? [field(sc.id === 'halo' ? 'Text around the circle' : 'Main word', 'text', sc.id === 'halo' ? 2 : 1)] : []),
      ...(sc.words ? [field(sc.wordsLabel ?? (sc.id === 'scripture' ? 'Scripture text' : 'Names (separate with commas)'), 'words', 5)] : []),
      fontSelect('font'))] : []),
    section(isPicture ? 'Movement' : 'Shape',
      ...(isPicture ? [select('Direction', 'flow', [['auto', 'Automatic (follows the picture)'], ['still', 'None'], ['down', 'Down'], ['up', 'Up'], ['left', 'Left'], ['right', 'Right'], ['outward', 'Outward from the middle']])] : []),
      ...(sc.params || []).slice(0, 5).map(([label, min, max, def], i) => slider(label, min, max, def, () => design.p[i], v => design.p[i] = v,
        sc.steps?.[i] || (/^(Flutes|Columns|Rows|Bars|Big lights|Angle|Tubes|Frames|Steps|Lines|Ribs|Shards|Dash count|Line count|Tilt|Direction)$/.test(label) ? 1 : undefined))),
      ...(sc.count ? [slider(isPicture ? 'Floating lights' : 'Amount', isPicture ? 0 : .1, 3, base.amount, () => design.amount, v => design.amount = v)] : [])),
    section('Look', ...LOOK.map(([k, label, min, max]) => slider(label, min, max, base[k], () => design[k], v => design[k] = v, k === 'speed' ? .05 : undefined))),
    modifierSection(),
    section('Title on top',
      field('Text (leave empty for none)', 'title', 2), fontSelect('titleFont'),
      slider('Size', .03, .5, .12, () => design.titleSize, v => design.titleSize = v),
      slider('Height', .05, .95, .5, () => design.titleY, v => design.titleY = v)),
    section('Output',
      segment('Screen format', 'format', [['hd', 'HD'], ['uhd', '4K'], ['wide', 'Ultrawide']], setFormat),
      segment('Loop length in seconds (at speed 1)', 'dur', [5, 10, 15, 20, 30, 60].map(n => [n, String(n)]))),
  );
  $('panel').scrollTop = top;
  setFormat();
}

// ---- Move parts of a rebuilt picture ----
let moving = false, grabSize = .3, grab = null;
function setMoving(on) { moving = on; document.body.classList.toggle('moving', on); if (!on) $('ring').hidden = true; }
// Screen position to picture units: middle is 0, top edge is 1.
function toStage(e) {
  const b = $('view').getBoundingClientRect(), z = design.zoom;
  return [((e.clientX - b.left) / b.width * 2 - 1) * b.width / b.height / z, (1 - (e.clientY - b.top) / b.height * 2) / z];
}
$('view').onpointerdown = e => {
  if (!moving) return;
  const [x, y] = toStage(e);
  // Grab a part that was moved before, or start a new one.
  let m = design.moves.findLast(m => Math.hypot(m[0] + m[2] - x, m[1] + m[3] - y) < m[4] * .55);
  if (!m) {
    if (design.moves.length >= 8) return say('You can move up to 8 parts. Press “Put parts back” to start again.');
    design.moves.push(m = [x, y, 0, 0, grabSize]);
  }
  grab = { m, x: x - m[2], y: y - m[3] }; $('view').setPointerCapture(e.pointerId);
};
$('view').onpointermove = e => {
  if (!moving) return;
  const ring = $('ring'), size = grabSize * design.zoom * $('view').getBoundingClientRect().height;
  ring.hidden = false; ring.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;width:${size}px;height:${size}px`;
  if (grab) { const [x, y] = toStage(e); grab.m[2] = x - grab.x; grab.m[3] = y - grab.y; }
};
$('view').onpointerup = $('view').onpointercancel = () => {
  if (grab) { design.moves = design.moves.filter(m => Math.hypot(m[2], m[3]) > .005); changed(); }
  grab = null;
};
$('view').onpointerleave = () => $('ring').hidden = true;

// ---- Live preview ----
const ambient = $('ambient').getContext('2d');
let last = performance.now(), frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (exporting) return;
  if (playing) { phase = (phase + dt / loopLength(design)) % 1; $('scrub').value = phase; fill($('scrub')); }
  $('time').textContent = `${(phase * loopLength(design)).toFixed(1)} / ${+loopLength(design).toFixed(1)} s`;
  // Lower the preview resolution on slow machines; export is always full size.
  // Browsers cap at 30 fps in low power mode, so only react below about 22 fps.
  if (!thumbs.length && !hover && dt < .1) { slow = slow * .97 + dt * .03; if (slow > .045 && quality > .4) { quality -= .2; slow = 0; } }
  const ar = FORMATS[design.format][1] / FORMATS[design.format][2], box = $('view').getBoundingClientRect();
  const w = Math.max(64, Math.round(Math.min(box.width * devicePixelRatio, ar > 2 ? 2400 : 1920) * quality)), h = Math.round(w / ar);
  if (view.canvas.width !== w || view.canvas.height !== h) { view.canvas.width = w; view.canvas.height = h; }
  R.drawTo(view, design, phase, w, h);
  if (++frames % 6 === 0) ambient.drawImage(view.canvas, 0, 0, 48, 27);
  const t = thumbs.shift();
  if (t) R.drawTo(t[0].getContext('2d'), t[1], .37, 320, 180);
  else if (hover) R.drawTo(hover[0].getContext('2d'), hover[1], now / 20000 % 1, 320, 180);
}
function showPlay() { $('play').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 3.5v17l14-8.5z'}"/></svg>`; $('play').ariaLabel = playing ? 'Pause' : 'Play'; }
$('play').onclick = () => { playing = !playing; showPlay(); };
showPlay();
$('scrub').oninput = () => { if (playing) $('play').onclick(); phase = +$('scrub').value; fill($('scrub')); };
// Set only inside the Rust app; in a browser the web versions are used.
const native = window.__TAURI__?.core;
document.documentElement.classList.toggle('mac-app', !!native && navigator.userAgent.includes('Mac'));
async function setFull(on) {
  if (native) { document.body.classList.toggle('full', on); await native.invoke('fullscreen', { on }); }
  else if (on) await $('stage').requestFullscreen(); else await document.exitFullscreen();
}
const isFull = () => native ? document.body.classList.contains('full') : !!document.fullscreenElement;
// The person can also leave full screen with the macOS window button; wait for the window animation, then follow it.
let settle;
if (native) addEventListener('resize', () => { clearTimeout(settle); settle = setTimeout(async () => {
  if (isFull() && !await window.__TAURI__.window.getCurrentWindow().isFullscreen()) document.body.classList.remove('full');
}, 1000); });
$('full').onclick = () => setFull(!isFull()).catch(() => say('Full screen is not available here.'));
addEventListener('keydown', e => {
  if (e.key === 'Escape' && isFull()) return $('full').onclick();
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('textarea,input,select,dialog')) return;
  if (e.key === 'f') $('full').onclick();
  if (e.key === ' ' && !e.target.closest('button,summary')) { e.preventDefault(); $('play').onclick(); }
});

// ---- Save ----
$('save').onclick = () => { $('saveName').value = sceneOf(design.scene).name; $('saveDialog').returnValue = ''; $('saveDialog').showModal(); $('saveName').select(); };
document.querySelector('[data-close]').onclick = () => $('saveDialog').close('');
$('saveDialog').onclose = () => {
  const name = $('saveName').value.trim();
  if ($('saveDialog').returnValue !== 'ok' || !name) return;
  const c = el('canvas', { width: 320, height: 180 });
  R.drawTo(c.getContext('2d'), design, phase, 320, 180);
  const next = [{ name, design: structuredClone(design), thumb: c.toDataURL('image/jpeg', .8) }, ...saved];
  if (store('selah.saved', next)) { saved = next; filter = 'Saved'; drawGallery(); say(`Saved “${name}”.`); }
};

// ---- Pictures ----
// Picture files are too big for localStorage, so they live in IndexedDB; designs keep only the key.
function pictureDb(mode, work) {
  return new Promise((done, fail) => {
    const o = indexedDB.open('selah', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('pictures');
    o.onerror = () => fail(o.error);
    o.onsuccess = () => {
      const t = o.result.transaction('pictures', mode), r = work(t.objectStore('pictures'));
      t.oncomplete = () => { o.result.close(); done(r?.result); };
      t.onerror = t.onabort = () => { o.result.close(); fail(t.error); };
    };
  });
}
async function decodePicture(blob) {
  const img = new Image(), url = URL.createObjectURL(blob);
  try { img.src = url; await img.decode(); } catch { throw new Error('This file is not a picture this app can read.'); } finally { URL.revokeObjectURL(url); }
  const k = Math.min(1, 3840 / Math.max(img.naturalWidth, img.naturalHeight));
  const [c, x] = newCanvas(Math.max(1, Math.round(img.naturalWidth * k)), Math.max(1, Math.round(img.naturalHeight * k)));
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
async function loadPicture(key) {
  if (!key || PICTURES[key]) return;
  try {
    const data = await pictureDb('readonly', s => s.get(key)), shapes = await pictureDb('readonly', s => s.get(key + '.shapes'));
    if (!data) throw new Error('missing');
    PICTURES[key] = analysePicture(await decodePicture(new Blob([data])));
    if (shapes) PICTURES[key].shapes = new Float32Array(shapes); else rebuildPicture(key);
    if (design.image === key) drawPanel();
    refreshPictureCard();
  } catch { say('The picture of this design could not be loaded. Please add it again.'); }
}
// Rust turns the picture into thousands of shapes (see fit.rs). In a plain browser the photo itself is used.
function rebuildPicture(key) {
  const pic = PICTURES[key];
  if (!native) return;
  return pic.ready = (async () => {
    try {
      say('Rebuilding your picture from code shapes…', 60000);
      const { width: iw, height: ih } = pic.image, k = Math.min(1, Math.sqrt(480000 / (iw * ih))), w = Math.max(16, Math.round(iw * k)), h = Math.max(16, Math.round(ih * k));
      const [c, x] = newCanvas(w, h); x.imageSmoothingQuality = 'high'; x.drawImage(pic.image, 0, 0, w, h);
      const body = new Uint8Array(8 + w * h * 4); new DataView(body.buffer).setUint32(0, w, true); new DataView(body.buffer).setUint32(4, h, true);
      body.set(x.getImageData(0, 0, w, h).data, 8);
      const shapes = await native.invoke('rebuild', body);
      pic.shapes = new Float32Array(shapes);
      say('Done. Your picture is now made of moving code shapes.');
      if (design.image === key) drawPanel();
      refreshPictureCard();
      await pictureDb('readwrite', s => s.put(shapes, key + '.shapes')).catch(() => {});
    } catch (e) { console.error(e); say('The picture could not be rebuilt, so the photo itself is shown.'); }
  })();
}
const refreshPictureCard = () => drafts.picture && thumbs.push([cards.find(c => c.sc.id === 'picture').node.querySelector('canvas'), drafts.picture]);
async function addPicture(file) {
  if (!file || exporting) return;
  try {
    say('Reading the picture…');
    const image = await decodePicture(file), key = 'p' + Date.now(), pic = PICTURES[key] = analysePicture(image);
    const old = drafts.picture || defaults(sceneOf('picture'));
    open({ ...old, ...shared(), image: key, colors: [...pic.colors], flow: 'auto', moves: [], p: defaults(sceneOf('picture')).p });
    refreshPictureCard();
    if (native) rebuildPicture(key); else say('Your picture is moving. Change the movement on the right.');
    const blob = await new Promise(r => image.toBlob(r, 'image/jpeg', .95));
    const bytes = await blob.arrayBuffer();
    await pictureDb('readwrite', s => s.put(bytes, key)).catch(() => say('The picture works now, but could not be stored for next time.'));
    persist();
  } catch (e) { say(e.message); }
}
// Remove stored pictures that no design uses any more.
function cleanPictures() {
  const used = new Set([...Object.values(drafts), ...saved.map(s => s.design)].map(d => d.image));
  pictureDb('readwrite', s => { const r = s.getAllKeys(); r.onsuccess = () => r.result.forEach(k => { if (!used.has(k.replace('.shapes', ''))) s.delete(k); }); }).catch(() => {});
}
$('addPicture').onclick = () => $('file').click();
$('file').onchange = () => { addPicture($('file').files[0]); $('file').value = ''; };
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('dropping'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('dropping'); addPicture(e.dataTransfer.files[0]); });
addEventListener('paste', e => { const f = [...e.clipboardData.files].find(f => f.type.startsWith('image/')); if (f) { e.preventDefault(); addPicture(f); } });

// ---- Export ----
async function download(blob, name) {
  if (native) {
    for (let at = 0; at < blob.size; at += 8e6) await native.invoke('save_chunk', new Uint8Array(await blob.slice(at, at + 8e6).arrayBuffer()));
    return native.invoke('save_end', { keep: true });
  }
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const fileName = (d, ext) => `${sceneOf(d.scene).name.toLowerCase().replace(/\W+/g, '-')}-${FORMATS[d.format][1]}x${FORMATS[d.format][2]}${ext}`;

// Lets the encoder and the page work between frames. Not setTimeout: that is slowed to about one per second when the window is covered.
const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
async function encodeVideo(d, fps, bpp, onProgress, isCancelled) {
  if (!self.VideoEncoder) throw new Error('This browser cannot create video. Please use a current Safari, Chrome or Edge.');
  const [, w, h] = FORMATS[d.format], frames = Math.round(loopLength(d) * fps);
  if (frames * w * h * bpp / 8 > 2e9) throw new Error('This video would be too large. Choose a shorter loop, more speed, HD or 30 fps.');
  const config = { codec: w > 1920 ? 'avc1.640034' : 'avc1.64002a', width: w, height: h, framerate: fps, bitrate: Math.round(w * h * fps * bpp), avc: { format: 'avc' } };
  if (!(await VideoEncoder.isConfigSupported(config)).supported) throw new Error('This computer cannot encode this size. Try HD or 30 fps.');
  const samples = []; let failure, avcC, color;
  const encoder = new VideoEncoder({
    error: e => failure = e,
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
      samples.push({ data, key: chunk.type === 'key', pts: Math.round(chunk.timestamp * fps / 1e6) });
      const c = meta?.decoderConfig; if (!c) return;
      if (c.description) avcC = ArrayBuffer.isView(c.description) ? new Uint8Array(c.description.buffer, c.description.byteOffset, c.description.byteLength).slice() : new Uint8Array(c.description).slice();
      const s = c.colorSpace, code = { bt709: 1, smpte170m: 6, bt470bg: 5, 'iec61966-2-1': 13 };
      if (s && code[s.primaries] && code[s.transfer] && code[s.matrix]) color = { p: code[s.primaries], t: code[s.transfer], m: code[s.matrix], full: s.fullRange };
    },
  });
  try {
    encoder.configure(config);
    for (let i = 0; i < frames; i++) {
      if (failure) throw failure;
      if (isCancelled()) return null;
      R.render(d, i / frames, w, h, true);
      const f = new VideoFrame(R.canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(f, { keyFrame: i % fps === 0 }); f.close();
      onProgress((i + 1) / frames);
      do await tick(); while (encoder.encodeQueueSize > 6 && !failure);
    }
    await encoder.flush();
    if (failure) throw failure;
  } finally { if (encoder.state !== 'closed') encoder.close(); }
  if (samples.length !== frames || !avcC) throw new Error('The video encoder did not return every frame. Please try again.');
  return muxMp4({ w, h, fps, avcC, samples, color });
}
async function encodeStill(d, at) {
  const [, w, h] = FORMATS[d.format];
  R.render(d, at, w, h, true);
  const c = el('canvas', { width: w, height: h }); c.getContext('2d').drawImage(R.canvas, 0, 0);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  if (!blob) throw new Error('Could not create the image.');
  return blob;
}

let cancelled = false;
$('export').onclick = () => {
  $('exportInfo').textContent = `${sceneOf(design.scene).name} · ${FORMATS[design.format][0]} · ${+loopLength(design).toFixed(1)} second seamless loop`;
  $('exportMsg').textContent = ''; $('exportDialog').showModal();
};
$('cancelExport').onclick = () => { if (exporting) cancelled = true; else $('exportDialog').close(); };
$('exportDialog').oncancel = e => { if (exporting) { e.preventDefault(); cancelled = true; } };
async function runExport(ext, job) {
  const busy = on => { exporting = on; for (const id of ['mp4', 'png', 'fps', 'quality']) $(id).disabled = on; $('progress').hidden = !on; $('cancelExport').textContent = on ? 'Cancel' : 'Close'; };
  const d = structuredClone(design), name = fileName(d, ext); let done = false;
  cancelled = false; busy(true); $('progress').value = 0; $('exportMsg').textContent = native ? 'Rendering…' : 'Rendering… keep this window visible.';
  try {
    await loadPicture(d.image); await PICTURES[d.image]?.ready;
    if (d.image && !PICTURES[d.image]) throw new Error('the picture is missing. Please add it again.');
    if (native && !await native.invoke('save_begin', { name })) { $('exportMsg').textContent = ''; return; }
    const blob = await job(d);
    if (blob) { await download(blob, name); done = true; }
    $('exportMsg').textContent = !blob ? 'Export cancelled.' : `Done. ${(blob.size / 1e6).toFixed(1)} MB${native ? ' saved.' : ', saved to your Downloads folder.'}`;
  } catch (e) { console.error(e); $('exportMsg').textContent = `Export failed: ${e.message || e}`; }
  finally {
    if (native && !done) await native.invoke('save_end', { keep: false }).catch(() => {});
    R.canvas.width = R.canvas.height = 1; busy(false);
  }
}
$('mp4').onclick = () => {
  const fps = +$('fps').value;
  return runExport(`-${fps}fps-loop.mp4`, d => encodeVideo(d, fps, +$('quality').value, p => $('progress').value = p, () => cancelled));
};
$('png').onclick = () => runExport('.png', d => encodeStill(d, phase));

drawGallery(); open(design); cleanPictures(); if (drafts.picture) loadPicture(drafts.picture.image); requestAnimationFrame(frame);
