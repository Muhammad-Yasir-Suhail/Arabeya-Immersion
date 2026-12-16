// The Arabic alphabet: letter × vowel chart with sound, letters with their four shapes, a joining builder,
// vowel marks, letter families, reading rules, letter quiz, emphatic / throat sound drill and listen & type
import { col, get } from '../store.js';
import { esc, modal, shuffle, sample, fetchJSON } from '../util.js';
import { TABLE, CHART_VOWELS, CONSONANTS, EXTRAS, VOWELS, LONG, FAMILIES, RULES, TRIPLETS, VOWEL_PAIRS, HINTS } from '../content/kana.js';
import { speak, bindIME, toHira } from '../lang.js';
import { translit, formsOf, letterInfo, strip, KEY_HELP, NONJOIN } from '../arabic.js';
import { track } from '../main.js';
import { deckByName } from '../sched.js';
import { recordMiss, recordHit } from '../mastery.js';
import { ROOT } from '../install.js';

// A1–A2 words of 2–5 letters, for listen & type
let words = null;
async function loadWords() {
  if (words) return words;
  const vocab = await fetchJSON('data/vocab.json');
  words = vocab.filter(v => v[4] <= 2 && /^[ء-ي]{2,5}$/.test(v[8] || strip(v[1]))).map(v => ({ w: v[1], k: v[8] || strip(v[1]), r: v[2], m: v[3].split(';')[0] }));
  return words;
}
const ar = (s, size) => `<span class="ar-run" dir="rtl" lang="ar"${size ? ` style="font-size:${size}px"` : ''}>${esc(s)}</span>`;
const sound = c => c.length > 1 ? c : c === 'ا' ? 'آ' : c + 'َ';

export async function render(view, params) {
  track('kana');
  let tab = params.t || 'chart';
  const known = new Map();
  for (const c of col.cards.values()) { if (c.ord !== 0) continue; const n = get('notes', c.nid); if (n?.mid === 'nt-kana') known.set(n.fields.Syllable, c.type === 0 ? '' : c.ivl >= 21 ? 'var(--green)' : 'var(--blue)'); }
  const draw = () => {
    const deck = deckByName(`${ROOT}::0 Alphabet`);
    view.innerHTML = `<div class="spread"><div><h1>The Arabic alphabet <span class="ar-run" dir="rtl" lang="ar">الحروف العربية</span></h1><p class="sub">28 letters, written right to left. Most letters join to the next one, so each has up to four shapes. Short vowels are small marks above and below. Most people can read slowly after one or two weeks.</p></div>
      ${deck ? `<a class="btn primary" href="#/review?deck=${deck.id}">Study alphabet flashcards</a>` : ''}</div>
      <div class="tabs">${[['chart', 'Letter chart'], ['letters', 'Letters & shapes'], ['build', 'Join letters'], ['vowels', 'Vowel marks'], ['families', 'Dots & families'], ['rules', 'Reading rules'], ['quiz', 'Letter quiz'], ['sounds', 'س ص · ك ق drill'], ['spell', 'Listen & type'], ['guide', 'How it works']].map(([k, l]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="kana-body"></div>`;
    const body = view.querySelector('.kana-body');
    if (tab === 'chart') {
      body.innerHTML = `<p class="small muted">Every letter with the three short vowels, the three long vowels and sukūn (no vowel). Click a cell to see and hear it. Dots: <span style="color:var(--blue)">●</span> learning <span style="color:var(--green)">●</span> known.</p>
        <div style="overflow-x:auto"><table class="hg-table ar-table" dir="rtl"><thead><tr><th></th>${CHART_VOWELS.map(([v, r]) => `<th><div class="ar-run" lang="ar" style="font-size:24px">◌${v}</div><div class="small muted">${r}</div></th>`).join('')}</tr></thead><tbody>
        ${TABLE.map(([c, list]) => `<tr><th><button class="linkish" data-say="${sound(c)}">${ar(c, 30)}</button><div class="small muted">${esc(letterInfo(c)?.[2] || '')}</div>${known.get(c) ? `<span class="dot" style="background:${known.get(c)}"></span>` : ''}</th>${list.map(s => `<td class="kcell" data-syl="${s}"><div class="k ar-run" lang="ar">${s}</div><div class="small muted">${esc(translit(s))}</div>${known.get(s) ? `<span class="dot" style="background:${known.get(s)}"></span>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    } else if (tab === 'letters') {
      const card = x => { const f = formsOf(x[0]); return `<div class="card flat ar-letter"><div class="spread"><b style="font-size:44px" class="ar-run" lang="ar">${x[0]}</b><button class="audio-btn" data-tts="${sound(x[0])}">🔊</button></div>
        <div><b>${esc(x[2])}</b> <span class="small muted">${esc(x[1])}</span>${x[4] === 'sun' ? ' <span class="pill small">☀ sun</span>' : x[4] === 'moon' ? ' <span class="pill small">☾ moon</span>' : ''}</div>
        ${x[4] !== 'extra' ? `<div class="ar-forms" dir="rtl">${['alone', 'start', 'middle', 'end'].map((n, i) => `<div><div class="ar-run" lang="ar">${f[i]}</div><div class="small muted">${n}</div></div>`).join('')}</div>` : ''}
        <div class="small">${esc(x[3])}</div>${HINTS[x[0]] ? `<div class="small muted">💡 ${esc(HINTS[x[0]])}</div>` : ''}${known.get(x[0]) ? `<span class="dot" style="background:${known.get(x[0])}"></span>` : ''}</div>`; };
      body.innerHTML = `<div class="card"><h3>The 28 letters <span class="small muted">in alphabetical order (right to left: ا ب ت …)</span></h3><div class="grid">${CONSONANTS.map(card).join('')}</div>
        <p class="small muted">Letters marked "start / middle" with a joining line show how they connect. ${[...NONJOIN].filter(c => CONSONANTS.some(x => x[0] === c)).join(' ')} never join to the letter after them, so the next letter starts a new group.</p></div>
        <div class="card"><h3>Extra shapes you meet early</h3><div class="grid">${EXTRAS.map(card).join('')}</div></div>`;
    } else if (tab === 'build') builder(body);
    else if (tab === 'vowels') body.innerHTML = `<div class="card"><h3>Short vowels and signs (الحركات)</h3><p class="small">Arabic writes only consonants and long vowels as letters. Short vowels are small marks. Beginners' books show them; most adult texts leave them out. In this app you can choose in Settings whether marks are shown always, only on words you don't know yet, or never.</p>
      <div class="grid">${VOWELS.map(([s, name, r, how]) => `<div class="card flat"><div class="spread"><b class="ar-run" lang="ar" style="font-size:44px">${s}</b><button class="audio-btn" data-tts="${s}">🔊</button></div><div><b>${esc(name)}</b> · ${esc(r)}</div><div class="small">${esc(how)}</div></div>`).join('')}</div>
      <h3>Long vowels</h3><div class="grid">${LONG.map(([s, r, how]) => `<div class="card flat"><div class="spread"><b class="ar-run" lang="ar" style="font-size:44px">${s}</b><button class="audio-btn" data-tts="${s}">🔊</button></div><div><b>${r}</b></div><div class="small">${esc(how)}</div></div>`).join('')}</div>
      <h3>Hear the difference</h3><div class="grid">${VOWEL_PAIRS.map(p => `<div class="card flat">${p.map(([w, m]) => `<div class="spread"><span>${ar(w, 28)} <span class="small muted">${esc(translit(w))} · ${esc(m)}</span></span><button class="audio-btn" data-tts="${w}">🔊</button></div>`).join('')}</div>`).join('')}</div></div>`;
    else if (tab === 'families') body.innerHTML = `<div class="card"><h3>Same shape, different dots</h3><p class="small">Many letters share one basic shape and are told apart only by their dots. Learn them in families — it halves the work.</p>
      ${FAMILIES.map(([t, ls, tip]) => `<div style="margin-bottom:16px"><b>${esc(t)}</b><div class="row" dir="rtl" style="justify-content:flex-start;gap:14px;margin:6px 0">${ls.split(' ').map(c => `<button class="card flat" data-say="${sound(c)}" style="text-align:center;min-width:70px">${ar(c, 40)}<div class="small muted">${esc(letterInfo(c)?.[2] || '')}</div></button>`).join('')}</div><div class="small muted">${esc(tip)}</div></div>`).join('')}</div>`;
    else if (tab === 'rules') body.innerHTML = `<div class="card"><h3>Reading rules</h3><p class="small">Transliteration in this app follows how a word is <b>said</b>: al- before sun letters becomes ash-, as-, at- …, ة is "a", and hamzat al-waṣl is skipped after a prefix.</p>
      ${RULES.map(([t, d, w, m]) => `<div style="margin-bottom:14px"><b>${esc(t)}</b> <button class="audio-btn" data-tts="${w}">🔊</button><div class="small">${esc(d)}</div><div style="font-size:22px">${ar(w, 30)} → <b>${esc(translit(w))}</b> <span class="small muted">${esc(m)}</span></div></div>`).join('')}
      <div class="card flat"><b>Try any word</b><div class="row"><input class="rule-in" placeholder="e.g. الشَّمْس، مَدْرَسَة" style="flex:1" lang="ar" dir="auto"><button class="btn sm rule-go">Show</button></div><div class="rule-out" style="font-size:22px;margin-top:8px"></div></div></div>`;
    else if (tab === 'quiz') letterQuiz(body);
    else if (tab === 'sounds') soundDrill(body);
    else if (tab === 'spell') spellQuiz(body);
    else body.innerHTML = guide();
    const ri = body.querySelector('.rule-in');
    if (ri) { bindIME(ri); const go = () => { const w = ri.value.trim(); if (!w) return; body.querySelector('.rule-out').innerHTML = `${ar(w, 30)} → <b>${esc(translit(w))}</b> <button class="audio-btn" data-tts="${esc(w)}">🔊</button>`; speak(w); }; body.querySelector('.rule-go').onclick = go; ri.onkeydown = e => { if (e.key === 'Enter') go(); }; }
  };
  draw();
  view.addEventListener('click', e => {
    const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; draw(); return; }
    const s = e.target.closest('[data-say]'); if (s && !s.closest('.modal')) { speak(s.dataset.say); return; }
    const k = e.target.closest('.kcell[data-syl]'); if (k) sylModal(k.dataset.syl);
  });
}

function sylModal(syl) {
  const l = syl[0], info = letterInfo(l);
  const row = CHART_VOWELS.map(([v]) => l + v);
  const f = formsOf(l);
  const m = modal(`<h2 style="margin-top:0">${ar(syl, 60)} <span class="muted">${esc(translit(syl))}</span></h2>
    <p class="small"><b class="ar-run" lang="ar">${l}</b> ${esc(info?.[1] || '')} (${esc(info?.[2] || '')}) — ${esc(info?.[3] || '')}</p>
    <div class="ar-forms" dir="rtl">${['alone', 'start', 'middle', 'end'].map((n, i) => `<div><div class="ar-run" lang="ar">${f[i]}</div><div class="small muted">${n}</div></div>`).join('')}</div>
    <p class="small muted">With every vowel:</p><div class="grid" dir="rtl" style="grid-template-columns:repeat(7,1fr)">${row.map(s => `<button class="card flat" data-say="${s}" style="text-align:center">${ar(s, 30)}<div class="small muted">${esc(translit(s))}</div></button>`).join('')}</div>
    <div class="row" style="justify-content:center;margin-top:10px"><button class="btn sm" data-all>▶ Play all</button></div>`, { wide: true });
  m.el.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) speak(b.dataset.say); });
  const playAll = () => { let i = 0; const nx = () => { if (i < row.length && m.el.isConnected) speak(row[i++], { onend: () => setTimeout(nx, 200) }); }; nx(); };
  m.el.querySelector('[data-all]').onclick = playAll; speak(syl);
}

// Tap letters (and vowels) to build a word and watch the letters change shape as they join
function builder(body) {
  let word = 'كِتَاب';
  const LET = CONSONANTS.map(c => c[0]).concat(['ء', 'ة', 'ى', 'أ', 'إ', 'ؤ', 'ئ']);
  const MARKS = [['َ', 'a'], ['ِ', 'i'], ['ُ', 'u'], ['ْ', '–'], ['ّ', 'double'], ['ً', 'an']];
  const paint = () => {
    const letters = [...strip(word)];
    body.innerHTML = `<div class="card" style="max-width:760px;margin:auto"><div style="text-align:center"><div class="ar-run" lang="ar" dir="rtl" style="font-size:88px;line-height:1.5">${esc(word) || '&nbsp;'}</div>
      <div style="font-size:22px">${esc(translit(word))} <button class="audio-btn" data-tts="${esc(word)}">🔊</button></div>
      <div class="ar-split" dir="rtl">${letters.map(c => `<span class="ar-run" lang="ar">${c}</span>`).join('<span class="muted"> + </span>')}</div>
      <p class="small muted">Letters on their own (below) join into one word (above). ا د ذ ر ز و break the joining: the next letter starts a new group.</p></div>
      <b>Letters</b><div class="row" dir="rtl" style="flex-wrap:wrap;gap:4px;margin:6px 0">${LET.map(x => `<button class="btn sm" data-add="${x}"><span class="ar-run" lang="ar" style="font-size:20px">${x}</span></button>`).join('')}</div>
      <b>Vowel marks</b> <span class="small muted">(added to the last letter)</span><div class="row" style="flex-wrap:wrap;gap:4px;margin:6px 0">${MARKS.map(([x, r]) => `<button class="btn sm" data-add="${x}"><span class="ar-run" lang="ar" style="font-size:20px">◌${x}</span> ${r}</button>`).join('')}</div>
      <div class="row" style="gap:6px"><button class="btn sm" data-back>⌫ Delete</button><button class="btn sm" data-clear>Clear</button>${['بَيْت', 'شَمْس', 'وَرْدَة', 'مُعَلِّم', 'سَلَام'].map(w => `<button class="btn sm" data-set="${w}">${ar(w, 18)}</button>`).join('')}</div></div>`;
  };
  paint();
  body.onclick = e => {
    const a = e.target.closest('[data-add]'), s = e.target.closest('[data-set]');
    if (a) word += a.dataset.add; else if (s) word = s.dataset.set; else if (e.target.closest('[data-back]')) word = [...word].slice(0, -1).join(''); else if (e.target.closest('[data-clear]')) word = ''; else return;
    paint(); if (word && !a?.dataset.add.match(/[ً-ْ]/)) speak(word);
  };
}

// See a letter or syllable → choose its sound
function letterQuiz(body) {
  let score = 0, n = 0;
  const pool = [...CONSONANTS.map(c => [c[0], c[0], c[2]]), ...TABLE.flatMap(([c, l]) => l.map(s => [s, c, translit(s)]))];
  const next = () => {
    const [syl, shown, right] = sample(pool);
    const opts = new Set([right]); while (opts.size < 4) opts.add(sample(pool.filter(p => (p[0].length > 1) === (syl.length > 1)))[2]);
    const list = shuffle([...opts]);
    body.querySelector('.qz').innerHTML = `<div style="text-align:center">${ar(syl, 84)}<p class="small muted">How is it read? (keys 1–4)</p></div><div class="choices">${list.map((o, i) => `<button class="choice" data-x="${esc(o)}" style="text-align:center;font-size:22px">${i + 1}. ${esc(o)}</button>`).join('')}</div><div class="res small muted" style="text-align:center"></div>`;
    const answer = x => {
      n++; const ok = x === right; if (ok) score++; ok ? recordHit('kana', shown, 'letter quiz') : recordMiss('kana', shown, { source: 'letter quiz' });
      body.querySelectorAll('.choice').forEach(b => { if (b.dataset.x === right) b.classList.add('right'); else if (b.dataset.x === x) b.classList.add('wrong'); });
      body.querySelector('.res').innerHTML = `${ar(syl, 28)} = ${esc(right)}${syl.length === 1 ? ` · ${esc(letterInfo(syl)?.[1] || '')}` : ''}`;
      body.querySelector('.sc').textContent = `${score} / ${n}`; document.onkeydown = null; speak(sound(syl));
      setTimeout(() => body.isConnected && next(), ok ? 900 : 1900);
    };
    body.querySelectorAll('.choice').forEach(b => b.onclick = () => answer(b.dataset.x));
    document.onkeydown = e => { if (/^[1-4]$/.test(e.key) && body.isConnected) answer(list[+e.key - 1]); };
  };
  body.innerHTML = `<div class="spread"><b>Read the letter</b><b class="sc">0 / 0</b></div><div class="card" style="max-width:560px;margin:16px auto"><div class="qz"></div></div>`;
  next();
}

// Hear a word → which one was it? (plain vs emphatic / throat letters, short vs long vowels)
function soundDrill(body) {
  let score = 0, n = 0;
  const sets = [...TRIPLETS.map(t => t.filter(Boolean)), ...VOWEL_PAIRS];
  const next = () => {
    const set = sample(sets); const it = sample(set);
    body.querySelector('.qz').innerHTML = `<div style="text-align:center"><button class="audio-btn big" data-tts="${it[0]}">🔊</button><p class="small muted">Which word did you hear? Emphatic letters (ص ض ط ظ ق) are said with the tongue pulled back and make the vowel sound darker, like "o" or "u". Throat letters (ح ع خ غ) come from deep in the throat. Long vowels are held twice as long; shadda doubles a letter.</p></div>
      <div class="choices">${set.map(([w, m]) => `<button class="choice" data-x="${w}" style="text-align:center">${ar(w, 30)}<div class="small muted">${esc(translit(w))} · ${esc(m)}</div></button>`).join('')}</div><div class="res small muted" style="text-align:center"></div>`;
    speak(it[0], { rate: 0.8 });
    body.querySelectorAll('.choice').forEach(b => b.onclick = () => {
      n++; const ok = b.dataset.x === it[0]; if (ok) score++; ok ? recordHit('kana', it[0], 'sound drill') : recordMiss('kana', it[0], { source: 'sound drill', weight: 0.5 });
      body.querySelectorAll('.choice').forEach(x => { if (x.dataset.x === it[0]) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      body.querySelector('.sc').textContent = `${score} / ${n}`; setTimeout(() => body.isConnected && next(), ok ? 1000 : 2200);
    });
  };
  body.innerHTML = `<div class="spread"><b>Similar sounds</b><b class="sc">0 / 0</b></div><div class="card" style="max-width:600px;margin:16px auto"><div class="qz"></div></div>`;
  next();
}

// Hear a word → type it in Arabic letters (English keys are turned into Arabic phonetically)
async function spellQuiz(body) {
  const list = await loadWords(); let score = 0, n = 0;
  const next = () => {
    const it = sample(list);
    body.querySelector('.qz').innerHTML = `<div style="text-align:center"><button class="audio-btn big" data-tts="${it.w}">🔊</button><p class="small muted">Type the word in Arabic letters (short vowel marks are optional). No Arabic keyboard? Type phonetically: <code>kitaab</code> → <bdi lang="ar">كتاب</bdi>, <code>3arabii</code> → <bdi lang="ar">عربي</bdi>, <code>S</code> → ص, <code>@</code> → ة.</p><input type="text" class="typeq" style="width:240px;font-size:24px;text-align:center" autocomplete="off" lang="ar" dir="rtl"></div><div class="res" style="text-align:center;margin-top:10px"></div>`;
    speak(it.w);
    const inp = body.querySelector('.typeq'); bindIME(inp); inp.focus();
    inp.onkeydown = e => {
      if (e.key !== 'Enter') return;
      n++; const ok = toHira(inp.value) === toHira(it.k); if (ok) score++;
      ok ? recordHit('word', it.w, 'listen & type') : recordMiss('word', it.w, { source: 'listen & type', weight: 0.5 });
      body.querySelector('.res').innerHTML = `${ok ? '✓' : '✗'} ${ar(it.w, 28)} <b>${esc(it.r)}</b> — ${esc(it.m)}`;
      body.querySelector('.sc').textContent = `${score} / ${n}`; inp.onkeydown = null; setTimeout(() => body.isConnected && next(), ok ? 1100 : 2600);
    };
  };
  body.innerHTML = `<div class="spread"><b>Listen &amp; type</b><b class="sc">0 / 0</b></div><div class="card" style="max-width:560px;margin:16px auto"><div class="qz"></div></div>`;
  next();
}

const guide = () => `<div class="card"><h3>How Arabic writing works</h3><ul>
  <li>Arabic is written <b>right to left</b> in a joined script. There are no capital letters, but most letters change shape depending on whether they are alone, at the start, in the middle or at the end of a word.</li>
  <li>Six letters (ا د ذ ر ز و) never join to the letter after them. That is why words like وَرْدَة look broken into pieces.</li>
  <li>The alphabet writes <b>consonants and long vowels</b>. Short vowels (a, i, u) are small marks that are usually left out: كتب can be kataba (he wrote) or kutub (books). Context — and lots of reading — tells you which.</li>
  <li>Many words are built from a <b>root</b> of three consonants: ك ت ب (writing) gives كِتَاب book, كَاتِب writer, مَكْتَب office, مَكْتَبَة library. The Roots section of this app teaches the most common roots.</li>
  <li>A few sounds have no English equivalent: the throat letters ح ع خ غ, the deep ق, and the heavy (emphatic) letters ص ض ط ظ, which make nearby vowels sound darker.</li>
  <li><b>Transliteration</b> in this app (kitāb, ash-shams, ʿarabī) shows the spoken form over each word: ā ī ū are long vowels, ḥ ṣ ḍ ṭ ẓ are the heavy letters, ʿ is ع and ʾ is hamza. Use it as a crutch at first, then set it to "words I don't know" or off in Settings.</li>
  <li>This app teaches <b>Modern Standard Arabic</b> (الفصحى), the language of books, news and formal speech understood across the Arab world. Everyday dialects differ, especially in pronunciation and common words.</li></ul>
  <h3>Typing Arabic</h3><p>Answer boxes in this app turn English keys into Arabic letters. The default is <b>phonetic</b>: type the sounds and leave out the short vowels. Capitals give the heavy letters; the numbers 2 3 5 7 are the "Arabizi" letters used in chat. You can switch to the standard Arabic keyboard layout, or turn it off, in Settings.</p>
  <table class="field-tbl">${KEY_HELP.map(([k, a]) => `<tr><td><code>${esc(k)}</code></td><td class="ar-run" lang="ar" style="font-size:22px">${a}</td></tr>`).join('')}</table></div>`;
