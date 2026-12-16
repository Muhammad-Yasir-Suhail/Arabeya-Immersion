// Roots explorer + detail page: the 3- and 4-letter roots behind Arabic words, with the words built on them,
// the patterns that make those words, a handwriting check and example sentences
import { LEVELS, lvName } from '../levels.js';
import { col, get } from '../store.js';
import { esc, fetchJSON, toast, levelPill } from '../util.js';
import { animateStrokes, drawQuiz, strokeSteps } from '../stroke.js';
import { byIds } from '../dict.js';
import { entryHtml } from './common.js';
import { track } from '../main.js';
import { deckByName } from '../sched.js';
import { ROOTS_FROM, ROOT } from '../install.js';
import { strip, toHira } from '../lang.js';

// Common word patterns, shown with the root's letters filled in (ف ع ل stand for the 1st, 2nd and 3rd root letter)
const PATTERNS = [
  ['فَعَلَ', 'he did (basic verb)'], ['فَاعِل', 'the doer (active participle)'], ['مَفْعُول', 'the thing done (passive participle)'], ['مَفْعَل', 'the place of doing'],
  ['فِعَال / فُعُول', 'a common noun / plural'], ['فَعَّلَ', 'form II: make someone do'], ['تَفَعَّلَ', 'form V: do to oneself'], ['اِسْتَفْعَلَ', 'form X: ask for, consider'],
];
const fill = (pat, [a, b, c]) => pat.replace(/[فعل]/g, x => ({ ف: a, ع: b, ل: c })[x]); // one pass: the root may itself contain ع or ل

export async function render(view, params) {
  track('kanji');
  const roots = await fetchJSON('data/kanji.json');
  if (params.path[0]) return detail(view, decodeURIComponent(params.path[0]), roots);
  let level = Math.max(ROOTS_FROM, +params.lv || ROOTS_FROM);
  const status = new Map();
  for (const c of col.cards.values()) { if (c.ord !== 0) continue; const n = get('notes', c.nid); if (n?.mid === 'nt-kanji') status.set(n.fields.Root, c.type === 0 ? 'st-new' : c.type !== 2 ? 'st-learn' : c.ivl >= 21 ? 'st-mature' : 'st-young'); }
  const cell = k => `<a href="#/kanji/${encodeURIComponent(k.c)}" class="${status.get(k.c) || ''} root-cell"><span class="ar-run" dir="rtl" lang="ar">${esc(k.on[0] || k.c)}</span><small>${esc((k.r || [])[0] || '')} · ${esc((k.m[0] || '').split(/[,;]/)[0])}</small></a>`;
  const draw = () => {
    const list = roots.filter(k => k.j === level).sort((a, b) => (a.f || 9999) - (b.f || 9999));
    const learned = list.filter(k => status.get(k.c) === 'st-mature').length;
    const deck = deckByName(`${ROOT}::${lvName(level)}::1 Roots`);
    view.innerHTML = `<div class="spread"><div><h1>Roots <span class="ar-run" dir="rtl" lang="ar">الجذور</span></h1><p class="sub">Most Arabic words are built from a <b>root</b> of three consonants that carries a core meaning, poured into a <b>pattern</b> of vowels and extra letters. ك-ت-ب "writing" gives كِتَاب book, كَاتِب writer, مَكْتَب office, مَكْتَبَة library and مَكْتُوب written. Knowing a few hundred roots lets you guess thousands of words.</p></div>
      <div class="row"><input type="search" class="ks" placeholder="Find a root, a word or a meaning…" dir="auto">${deck ? `<a class="btn primary" href="#/review?deck=${deck.id}">Study ${lvName(level)} roots</a>` : ''}</div></div>
      <div class="tabs">${LEVELS.filter(l => l >= ROOTS_FROM).map(l => `<button data-lv="${l}" class="${l === level ? 'on' : ''}">${lvName(l)}</button>`).join('')}</div>
      <p class="small muted">${list.length} roots · ${learned} known. Ordered by how many common words use them. Bar: <span style="color:var(--amber)">learning</span> · <span style="color:var(--blue)">young</span> · <span style="color:var(--green)">known</span></p>
      <div class="kanji-grid root-grid">${list.map(cell).join('')}</div>`;
    view.querySelector('.ks').oninput = e => {
      const raw = e.target.value.trim(); const q = raw.toLowerCase(); if (!q) return draw();
      const qa = toHira(raw).replace(/[\s-]/g, '');
      const hits = roots.filter(k => (qa && (k.c === qa || toHira(k.c) === qa)) || k.m.some(m => m.toLowerCase().includes(q)) || (k.r || []).some(r => r.replace(/-/g, '') === q.replace(/-/g, ''))).slice(0, 200);
      view.querySelector('.kanji-grid').innerHTML = hits.map(cell).join('') || '<div class="muted">No roots found — try the dictionary for whole words.</div>';
    };
  };
  draw();
  view.addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (b) { level = +b.dataset.lv; draw(); } });
}

async function detail(view, ch, roots) {
  const k = roots.find(x => x.c === ch || x.c === strip(ch).replace(/[\s-]/g, ''));
  if (!k) { view.innerHTML = `<div class="empty">No data for ${esc(ch)}. <a href="#/kanji">Back</a></div>`; return; }
  ch = k.c;
  const letters = k.cp?.length ? k.cp : [...ch];
  const card = [...col.cards.values()].find(c => { const n = get('notes', c.nid); return n?.mid === 'nt-kanji' && n.fields.Root === ch && c.ord === 0; });
  view.innerHTML = `<a href="#/kanji?lv=${k.j || ROOTS_FROM}">← Roots</a>
    <div class="split" style="margin-top:10px"><div class="card" style="text-align:center"><div class="anim"></div><div class="row" style="justify-content:center"><button class="btn sm" data-replay>Replay writing</button><button class="btn sm" data-tts="${esc(letters.join(' '))}">🔊 letters</button></div><div class="steps"></div></div>
    <div class="card"><div class="spread"><span class="big-jp ar-big ar-run" dir="rtl" lang="ar" style="font-size:72px">${esc(k.on[0] || letters.join('-'))}</span><div class="row">${levelPill(k.j)}${k.f ? `<span class="pill">#${k.f}</span>` : ''}</div></div>
      <div class="meaning"><b>${esc(k.m.join('; '))}</b></div>
      <table class="field-tbl" style="margin:10px 0"><tr><td>Root letters</td><td>${esc((k.r || []).join(', '))}</td></tr><tr><td>Letters</td><td>${k.s}</td></tr><tr><td>Words in the app</td><td>${(k.v || []).length}</td></tr></table>
      ${letters.length === 3 ? `<h3 style="margin-bottom:4px">Patterns with this root</h3><p class="small muted">Not every pattern exists for every root — the words list shows the real ones.</p><table class="field-tbl">${PATTERNS.map(([p, m]) => `<tr><td class="ar-run" dir="rtl" lang="ar" style="font-size:20px">${esc(fill(p, letters))}</td><td class="small">${esc(m)} <span class="muted ar-run" dir="rtl" lang="ar">(${esc(p)})</span></td></tr>`).join('')}</table>` : ''}
      <div class="small muted">${card ? `Flashcard: ${card.type === 0 ? 'not started yet' : `interval ${card.ivl}d, ${card.reps} reviews`}` : ''}</div></div></div>
    <div class="split"><div><h2>Write it</h2><div class="card" style="text-align:center"><div class="dq"></div><button class="btn sm" data-again>Try again</button></div></div>
    <div><h2>Words from this root</h2><div class="card words"><div class="muted">Loading…</div></div></div></div>
    <h2>Example sentences</h2><div class="card exs"><div class="muted">Loading…</div></div>`;
  let ctl; animateStrokes(view.querySelector('.anim'), letters.join('')).then(c => ctl = c);
  strokeSteps(view.querySelector('.steps'), letters.join(''));
  view.querySelector('[data-replay]').onclick = () => ctl?.replay();
  const dq = () => drawQuiz(view.querySelector('.dq'), letters.join(''), { onDone: r => toast(r.mistakes ? `${r.mistakes} tries` : 'Well written!') });
  dq(); view.querySelector('[data-again]').onclick = dq;
  const entries = k.v?.length ? await byIds(k.v) : [];
  entries.sort((a, b) => (a.jlpt || 9) - (b.jlpt || 9) || b.common - a.common);
  view.querySelector('.words').innerHTML = entries.length ? entries.map(e => entryHtml(e, { compact: true, mine: true })).join('') : '<div class="muted">No common words</div>';
  const ur = await fetchJSON('data/urdu.json');
  const ids = new Set(entries.map(e => e.id));
  const ex = (await fetchJSON('data/examples.json')).filter(e => ids.has(e[2])).sort((a, b) => a[4] - b[4] || a[0].length - b[0].length).slice(0, 6);
  view.querySelector('.exs').innerHTML = ex.length ? ex.map(e => `<div style="margin-bottom:10px" data-sentence="${esc(e[0])}"><span class="jp sent-jp" style="font-size:19px">${esc(e[0])}</span> <button class="audio-btn" data-tts="${esc(e[0])}">🔊</button><div class="muted small">${esc(e[1])}</div>${ur[e[0]] ? `<div class="ur" lang="ur" dir="rtl">${esc(ur[e[0]])}</div>` : ''}</div>`).join('') : '<div class="muted">No examples</div>';
  const { furiganize } = await import('../lang.js'); furiganize(view);
}
