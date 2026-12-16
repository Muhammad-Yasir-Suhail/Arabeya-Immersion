// Arabic handwriting: letters and words are drawn from the font (no stroke-order data exists for Arabic script),
// shown being written right to left, built up letter by letter, and checked by comparing your ink with the shape.
const FONT = '"Noto Naskh Arabic", "Amiri", "Scheherazade New", "Traditional Arabic", "Segoe UI", "Arial", sans-serif';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const isMark = c => /[ً-ٰٟ]/.test(c);
/** Letters of a word with their vowel marks attached: كِتَاب → ['كِ', 'تَ', 'ا', 'ب'] */
const letters = w => { const out = []; for (const c of String(w)) { if (isMark(c) && out.length) out[out.length - 1] += c; else if (c.trim()) out.push(c); } return out; };
export async function loadStrokes() { return null; }

/** The word built up one letter at a time, so you see how the letters join: ك → كت → كتا → كتاب */
export async function strokeSteps(el, text) {
  const ls = letters(String(text).slice(0, 16));
  if (!ls.length) { el.innerHTML = ''; return; }
  const steps = ls.map((_, i) => ls.slice(0, i + 1).join('') + (i < ls.length - 1 && !/[اأإآدذرزوؤةى]$/.test(ls[i].replace(/[ً-ٰٟ]/g, '')) ? '‍' : ''));
  el.innerHTML = `<div class="stroke-steps ar-steps" dir="rtl">${steps.map((s, i) => `<span class="ar-step${i === steps.length - 1 ? ' cur' : ''}" lang="ar">${esc(s)}</span>`).join('<span class="muted">›</span>')}</div>
    <div class="small muted" style="text-align:center">Written right to left. Letters join to the next one, except ا د ذ ر ز و.</div>`;
}

/** The word "written" right to left (a reveal from the right edge), with replay */
export async function animateStrokes(el, ch, { speed = 1, loop = false } = {}) {
  el.innerHTML = `<div class="stroke-box ar-anim" dir="rtl"><div class="ar-ghost" lang="ar">${esc(ch)}</div><div class="ar-ink" lang="ar">${esc(ch)}</div></div>`;
  const ink = el.querySelector('.ar-ink');
  const run = async () => {
    ink.style.transition = 'none'; ink.style.clipPath = 'inset(0 0 0 100%)'; ink.getBoundingClientRect();
    const ms = Math.max(900, letters(ch).length * 420) / speed;
    ink.style.transition = `clip-path ${ms}ms linear`; ink.style.clipPath = 'inset(0 0 0 0)';
    await new Promise(r => setTimeout(r, ms + 200));
    if (loop && el.isConnected) { await new Promise(r => setTimeout(r, 1200)); run(); }
  };
  run();
  return { replay: run };
}

// ---------- the drawing check ----------
const N = 64; // comparison grid
function glyphMask(text, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  let size = h * 0.62; x.font = `${size}px ${FONT}`; x.direction = 'rtl';
  while (x.measureText(text).width > w * 0.86 && size > 12) { size *= 0.9; x.font = `${size}px ${FONT}`; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillText(text, w / 2, h / 2);
  return { canvas: c, size };
}
/** Pixels of a canvas as a normalised N×N grid of the drawn shape, scaled to its own bounding box (so size and position don't matter) */
function grid(canvas, thicken = 0) {
  const x = canvas.getContext('2d'); const { width: w, height: h } = canvas; const d = x.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const g = new Uint8Array(N * N); if (x1 <= x0 || y1 <= y0) return { g, empty: true };
  const s = Math.max(x1 - x0, y1 - y0) || 1; const ox = x0 - (s - (x1 - x0)) / 2, oy = y0 - (s - (y1 - y0)) / 2;
  for (let y = y0; y <= y1; y++) for (let i = x0; i <= x1; i++) if (d[(y * w + i) * 4 + 3] > 40) { const gx = Math.min(N - 1, Math.floor((i - ox) / s * N)), gy = Math.min(N - 1, Math.floor((y - oy) / s * N)); g[gy * N + gx] = 1; }
  if (!thicken) return { g };
  const t = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) if (g[y * N + i]) for (let dy = -thicken; dy <= thicken; dy++) for (let dx = -thicken; dx <= thicken; dx++) { const yy = y + dy, xx = i + dx; if (yy >= 0 && yy < N && xx >= 0 && xx < N) t[yy * N + xx] = 1; }
  return { g: t };
}
/** Distance (in grid cells) from every cell to the nearest filled cell of g (two-pass chamfer transform) */
function distField(g) {
  const INF = 1e9, d = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) d[i] = g[i] ? 0 : INF;
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? INF : d[y * N + x];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; d[k] = Math.min(d[k], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4); }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const k = y * N + x; d[k] = Math.min(d[k], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4); }
  return d;
}
const pct = (arr, p) => { if (!arr.length) return 99; const a = [...arr].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
/**
 * How well the ink matches the shape, both normalised to their own bounding box:
 *  miss  = how far the letter's parts are from your ink (90th percentile, so a missing dot or tooth counts)
 *  extra = how far your ink strays from the letter (90th percentile)
 * cover / prec are kept as 0–1 scores for the messages.
 */
function compare(ink, shape) {
  const a = grid(ink, 0), b = grid(shape, 0);
  if (a.empty) return { cover: 0, prec: 0, miss: 99, extra: 99 };
  const da = distField(a.g), db = distField(b.g);
  const m = [], e = [];
  for (let i = 0; i < N * N; i++) { if (b.g[i]) m.push(da[i]); if (a.g[i]) e.push(db[i]); }
  const miss = pct(m, 0.9), extra = pct(e, 0.9), miss2 = pct(m, 0.99), extra2 = pct(e, 0.99);
  return { miss, extra, miss2, extra2, cover: Math.max(0, 1 - miss / 8), prec: Math.max(0, 1 - extra / 8) };
}

/**
 * Handwriting quiz: write the letter or word (tracing over a faint guide, or from memory with guide: false),
 * then Check. Calls onDone({ mistakes, total }) — mistakes = failed checks + hints.
 */
export async function drawQuiz(el, text, { onDone, guide = true } = {}) {
  text = String(text).trim(); if (!text) { onDone?.({ mistakes: 0, total: 0, skipped: true }); return; }
  let mistakes = 0, showGuide = guide;
  el.innerHTML = `<div class="stroke-box ar-draw" dir="rtl"><div class="ar-ghost${showGuide ? '' : ' hidden'}" lang="ar">${esc(text)}</div><canvas></canvas></div>
    <div class="row" style="justify-content:center;margin-top:8px;flex-wrap:wrap"><span class="small muted dq-status">${showGuide ? 'Trace the shape, right to left' : 'Write it from memory'}</span>
    <button class="btn sm dq-clear" type="button">Clear</button><button class="btn sm dq-hint" type="button">${showGuide ? 'Hide guide' : 'Show guide'}</button><button class="btn sm primary dq-check" type="button">Check</button><button class="btn sm dq-skip" type="button">Show answer</button></div>`;
  const box = el.querySelector('.stroke-box'), cv = el.querySelector('canvas'), status = el.querySelector('.dq-status'), ghost = el.querySelector('.ar-ghost');
  const ctx = cv.getContext('2d');
  const fit = () => { const r = cv.getBoundingClientRect(); cv.width = Math.max(1, r.width * devicePixelRatio); cv.height = Math.max(1, r.height * devicePixelRatio); };
  fit();
  let pts = null, any = false;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * devicePixelRatio, (e.clientY - r.top) * devicePixelRatio]; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts = pos(e); any = true; };
  cv.onpointermove = e => {
    if (!pts) return; const p = pos(e);
    ctx.lineWidth = Math.max(4, cv.width / 42); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--accent') || '#c0392b';
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); pts = p;
  };
  cv.onpointerup = cv.onpointercancel = () => { pts = null; };
  const done = ok => {
    ghost.classList.remove('hidden'); ghost.classList.add('shown');
    el.querySelectorAll('.dq-hint,.dq-check,.dq-skip').forEach(b => b.remove());
    status.textContent = ok ? `${mistakes ? `Good · ${mistakes} tr${mistakes > 1 ? 'ies' : 'y'}.` : 'Well written!'} Check the dots against the green letters.` : 'Compare your writing with the shape';
    onDone?.({ mistakes, total: letters(text).length });
  };
  el.querySelector('.dq-clear').onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); any = false; };
  el.querySelector('.dq-hint').onclick = e => { showGuide = !showGuide; ghost.classList.toggle('hidden', !showGuide); e.target.textContent = showGuide ? 'Hide guide' : 'Show guide'; if (showGuide && !guide) mistakes++; };
  el.querySelector('.dq-skip').onclick = () => { mistakes += letters(text).length; done(false); };
  el.querySelector('.dq-check').onclick = () => {
    if (!any) { status.textContent = 'Write it first'; return; }
    const shape = glyphMask(text, cv.width, cv.height).canvas;
    const { miss, extra, miss2, extra2 } = compare(cv, shape);
    // grid cells (of 64) that most of the writing / every part (dots included) may be off
    const lim = showGuide ? 4.2 : 5, lim2 = showGuide ? 7.5 : 8.5;
    const ok = miss <= lim && extra <= lim && miss2 <= lim2 && extra2 <= lim2;
    if (ok) return done(true);
    mistakes++;
    status.textContent = Math.max(miss, miss2 - 3) > Math.max(extra, extra2 - 3) + 1 ? 'Some of it is missing (a dot or a stroke?) — look at the guide and add it' : extra > miss + 1 ? 'Some ink is not part of the letters — try again more carefully' : 'Close — try once more';
    box.classList.add('shake'); setTimeout(() => box.classList.remove('shake'), 400);
    if (mistakes >= 2 && !showGuide) { showGuide = true; ghost.classList.remove('hidden'); el.querySelector('.dq-hint').textContent = 'Hide guide'; }
  };
  window.addEventListener('resize', fit, { once: true });
}
/** Scores ink on a canvas against a word (used by the drawing check; exported for testing) */
export const scoreInk = (canvas, text) => compare(canvas, glyphMask(text, canvas.width, canvas.height).canvas);
