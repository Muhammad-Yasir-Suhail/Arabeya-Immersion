// Level tests (A1 – C2): vocabulary, grammar, reading and listening sections, generated from the course data.
import { LEVELS, lvName } from '../levels.js';
import { put, all } from '../store.js';
import { esc, fetchJSON, shuffle, pick, sample, toast, uid } from '../util.js';
import { furiganaHtml, loadTokenizer, speak, stopSpeaking, tokenize, strip } from '../lang.js';
import { GRAMMAR } from '../content/grammar.js';
import { READINGS, CONVERSATIONS } from '../content/readings.js';
import { grammarQuestion } from './grammar.js';
import { track } from '../main.js';
import { recordMiss, recordHit, logResult } from '../mastery.js';

// Every level has three parts of 100 points: listening, reading, and language use (vocabulary + grammar).
// 60% overall (180/300) is a pass, the usual bar for CEFR-aligned Arabic exams. There is no single official Arabic exam,
// so these mocks follow the shared CEFR "can-do" levels rather than one test's format.
const MAX = () => 300;
const PASS = () => 180;
// find the word in a sentence that is a form of the lemma (with و/ف/ب/ل/ك and ال in front, or a suffix behind)
const AR_WORD = /[\u0621-\u064a\u064b-\u0652\u0670]+/g;
function surfaceOf(sent, lemma) {
  const L = strip(lemma).replace(/[أإآ]/g, 'ا'); if (L.length < 2) return null;
  for (const w of String(sent).match(AR_WORD) || []) {
    const b = strip(w).replace(/[أإآ]/g, 'ا');
    if (b === L || new RegExp(`^(و|ف)?(ب|ل|ك)?(ال)?${L}(ه|ها|هم|ي|ك|نا|ة|ات|ون|ين|ان)?$`).test(b)) return w;
  }
  return null;
}

export async function render(view, params) {
  track('jlpt');
  await loadTokenizer();
  const draw = () => {
    const hist = all('tests').sort((a, b) => b.id - a.id);
    view.innerHTML = `<h1>Level tests</h1><p class="sub">Mock exams for every level, A1 to C2, generated from the course material: listening, reading and language use (vocabulary and grammar). Each attempt is different.</p>
      <div class="grid">${LEVELS.map(L => { const best = Math.max(0, ...hist.filter(h => h.lv === L).map(h => h.score)); return `<div class="card"><div class="spread"><h2 style="margin:0">${lvName(L)}</h2>${best ? `<span class="pill">best ${best}/${MAX(L)}</span>` : ''}</div>
        <p class="small muted">${['', 'A1 · Beginner: greetings, introducing yourself, numbers, simple questions about familiar things. About 600 words.', 'A2 · Elementary: shopping, directions, family, work and daily routines, simple past and future. About 1,500 words.', 'B1 · Intermediate: travel, experiences, plans and opinions; the main points of clear standard speech. About 3,000 words.', 'B2 · Upper intermediate: news reports, articles and discussions on familiar and some abstract topics. About 5,000 words.', 'C1 · Advanced: long, demanding texts, formal and academic Arabic, implicit meaning. About 7,500 words.', 'C2 · Proficient: almost everything heard or read, literature, rhetoric and fine shades of meaning.'][L]}</p>
        <div class="row"><button class="btn primary" data-full="${L}">Full mock test</button><button class="btn sm" data-sec="${L}:vocab">Vocab</button><button class="btn sm" data-sec="${L}:grammar">Grammar</button><button class="btn sm" data-sec="${L}:reading">Reading</button><button class="btn sm" data-sec="${L}:listening">Listening</button></div></div>`; }).join('')}</div>
      <h2>History</h2>${hist.length ? `<table class="tbl"><tr><th>Date</th><th>Level</th><th>Type</th><th>Score</th><th>Result</th></tr>${hist.slice(0, 30).map(h => `<tr><td>${new Date(h.id).toLocaleString()}</td><td>${lvName(h.lv)}</td><td>${h.kind}</td><td>${h.kind === 'full' ? `${h.score}/${MAX(h.lv)}` : `${h.correct}/${h.total}`}</td><td>${h.kind === 'full' ? (h.pass ? '<b class="ok">Pass</b>' : '<b class="bad">Not yet</b>') : ''}</td></tr>`).join('')}</table>` : '<p class="muted">No tests taken yet.</p>'}
      <h2>About these tests</h2><div class="card small"><p>The CEFR (Common European Framework of Reference) describes six levels, A1 to C2, by what you can do with a language. Arabic exams aligned to it, such as university placement tests and Arabic proficiency certificates, check listening, reading, writing and speaking in Modern Standard Arabic. There is no single worldwide official Arabic test, so these mocks use the CEFR levels with three equal parts: <b>listening</b>, <b>reading</b> and <b>language use</b>, 100 points each. 180 out of 300 (60%) counts as a pass.</p><p class="muted">These mocks use your course words, grammar, readings and dialogues. Real exams also have open writing and speaking tasks; practise those in <a href="#/writing">Writing</a> and <a href="#/speaking">Speaking</a>, with AI feedback if you turn it on.</p></div>`;
  };
  draw();
  view.addEventListener('click', e => {
    const f = e.target.closest('[data-full]'); if (f) return runTest(view, +f.dataset.full, ['vocab', 'grammar', 'reading', 'listening'], 'full', draw);
    const s = e.target.closest('[data-sec]'); if (s) { const [L, sec] = s.dataset.sec.split(':'); runTest(view, +L, [sec], sec, draw); }
  });
  return () => stopSpeaking();
}

async function buildQuestions(L, sec) {
  const [vocab, ex] = await Promise.all([fetchJSON('data/vocab.json'), fetchJSON('data/examples.json')]);
  const lv = vocab.filter(v => v[4] === L);
  const qs = [];
  if (sec === 'vocab') {
    const maxLen = L <= 2 ? 40 : 80;
    const A = t => `<div class="sent-jp ar-run" dir="rtl" lang="ar" style="font-size:24px">${t}</div>`;
    const ctx = ex.filter(e => e[4] === L && e[1] && e[2] && e[0].length < maxLen).map(e => [...e, surfaceOf(e[0], e[3])]).filter(e => e[5]);
    // 1) meaning of the underlined word
    for (const e of pick(ctx, 4)) {
      const v = vocab.find(x => x[0] === e[2]); if (!v) continue;
      const g = m => m.split(/;/)[0].trim(); const correct = g(v[3]);
      const wrong = [...new Set(pick(lv.filter(x => x[0] !== v[0] && x[5] === v[5]), 8).map(x => g(x[3])))].filter(x => x && x !== correct).slice(0, 3);
      if (wrong.length < 3) continue;
      const choices = shuffle([correct, ...wrong]);
      qs.push({ sec: 'vocab', item: ['word', v[1]], type: 'Vocabulary', prompt: `<p class="small muted">What does the underlined word mean?</p>${A(esc(e[0]).replace(esc(e[5]), `<u><b>${esc(e[5])}</b></u>`))}`, choices: choices.map(esc), answer: choices.indexOf(correct) });
    }
    // 2) choose the word for the blank (only when the sentence uses the bare word, so every option fits the grammar)
    for (const e of pick(ctx, 10)) {
      if (qs.filter(q => q.type === 'Fill the gap').length >= 5) break;
      const v = vocab.find(x => x[0] === e[2]); if (!v || strip(e[5]) !== strip(v[1])) continue;
      const samePos = lv.filter(x => x[0] !== v[0] && x[5] === v[5] && strip(x[1]) !== strip(v[1]) && !/^ال/.test(strip(x[1])));
      const opts = shuffle([e[5], ...pick(samePos, 3).map(x => strip(x[1]))]);
      qs.push({ sec: 'vocab', item: ['word', v[1]], type: 'Fill the gap', prompt: `<p class="small muted">Choose the best word for the gap (……).</p>${A(esc(e[0].replace(e[5], '……')))}<div class="small muted">${esc(e[1])}</div>`, choices: opts.map(o => `<span class="ar-run" lang="ar">${esc(o)}</span>`), answer: opts.indexOf(e[5]) });
    }
    // 3) prepositions and other little words that learners mix up
    const fam = [['في', 'على', 'إلى', 'من'], ['من', 'عن', 'إلى', 'مع'], ['هذا', 'هذه', 'ذلك', 'تلك'], ['لا', 'لم', 'لن', 'ما'], ['الذي', 'التي', 'الذين', 'ما'], ['أن', 'إن', 'لأن', 'لكن']];
    const core = new Set(fam.flat());
    for (const e of shuffle(ex.filter(x => x[4] <= L && x[1] && x[0].length < maxLen)).slice(0, 120)) {
      if (qs.filter(q => q.type === 'Little words').length >= (L <= 2 ? 4 : 2)) break;
      let pos = 0; const spots = [];
      for (const w of e[0].split(/(\s+)/)) { const bare = strip(w.replace(/[.,!?؟،؛:"«»]/g, '')); if (core.has(bare) && w.startsWith(bare)) spots.push([pos, bare]); pos += w.length; }
      if (!spots.length) continue;
      const [at, ans] = sample(spots); const f = fam.find(x => x.includes(ans));
      const opts = shuffle([ans, ...shuffle(f.filter(x => x !== ans)).slice(0, 3)]);
      qs.push({ sec: 'vocab', item: ['grammar', ans], type: 'Little words', prompt: `<p class="small muted">Choose the word for the gap (……).</p>${A(`${esc(e[0].slice(0, at))}……${esc(e[0].slice(at + ans.length))}`)}<div class="small muted">${esc(e[1])}</div>`, choices: opts.map(o => `<span class="ar-run" lang="ar">${esc(o)}</span>`), answer: opts.indexOf(ans) });
    }
  }
  if (sec === 'grammar') {
    const pool = GRAMMAR.filter(g => g.lv === L);
    const pool2 = GRAMMAR.filter(g => g.lv >= L);
    for (let i = 0; i < 10; i++) { const q = grammarQuestion(i < 7 ? pool : pool2); qs.push({ sec: 'grammar', item: ['grammar', q.g.id], type: 'Grammar', prompt: `<p class="small muted">Choose the grammar that fits the blank.</p>${q.prompt.replace('class="sent-jp jp"', 'class="sent-jp jp noclick"')}`, choices: q.choices, answer: q.answer, explain: q.explain }); }
  }
  if (sec === 'reading') {
    for (const r of READINGS.filter(x => x.lv === L)) {
      const passage = `<div class="passage ar-run" dir="rtl" lang="ar" style="font-size:20px;line-height:2.3">${r.text.split('\n').map(p => `<p>${furiganaHtml(p, { clickable: false })}</p>`).join('')}</div>`;
      r.q.forEach(([q, ch, a], i) => qs.push({ sec: 'reading', type: 'Reading', passage: i === 0 ? passage : null, passageId: r.id, prompt: `<b class="jpf ar-run" dir="rtl" lang="ar">${furiganaHtml(q, { clickable: false })}</b>`, choices: ch.map(c => '<span class="ar-run" dir="rtl" lang="ar">' + furiganaHtml(c, { clickable: false }) + '</span>'), answer: a }));
    }
  }
  if (sec === 'listening') {
    const pool = ex.filter(e => e[4] === L && e[0].length <= (L <= 2 ? 30 : 70));
    for (const e of pick(pool, 6)) {
      const others = pick(pool.filter(x => x !== e), 3); const opts = shuffle([e, ...others]);
      qs.push({ sec: 'listening', type: 'Listening', audio: e[0], prompt: `<p class="small muted">Listen and choose what the speaker means.</p>`, choices: opts.map(o => esc(o[1])), answer: opts.indexOf(e), after: e[0] });
    }
    const conv = CONVERSATIONS.filter(c => Math.abs(c.lv - L) <= 1);
    for (const c of pick(conv, 4)) {
      const wrong = pick(CONVERSATIONS.filter(x => x !== c), 2).map(x => x.a[0]);
      const opts = shuffle([c.a[0], ...wrong]);
      qs.push({ sec: 'listening', type: 'Dialogue', audio: c.q, prompt: `<p class="small muted">Listen to the question and choose the best response.</p>`, choices: opts.map(o => `<span class="ar-run" dir="rtl" lang="ar">${esc(o)}</span>`), answer: opts.indexOf(c.a[0]), after: c.q });
    }
  }
  return qs;
}
async function runTest(view, L, sections, kind, back) {
  view.innerHTML = '<div class="empty">Preparing test…</div>';
  const qs = []; for (const s of sections) qs.push(...await buildQuestions(L, s));
  if (!qs.length) { toast('Not enough material for this section'); back(); return; }
  const answers = new Array(qs.length).fill(null);
  const minutes = Math.round(qs.length * (L <= 2 ? 1.4 : 1.2) + (sections.includes('reading') ? 10 : 0));
  const endAt = Date.now() + minutes * 60000;
  let i = 0;
  view.innerHTML = `<div class="spread"><h1>${lvName(L)} ${kind === 'full' ? 'Mock test' : kind}</h1><div class="row"><span class="timer"></span><button class="btn" data-submit>Finish &amp; score</button></div></div>
    <div class="row qnav" style="gap:4px;margin:10px 0"></div><div class="card qbox"></div><div class="row" style="justify-content:space-between;margin-top:12px"><button class="btn" data-prev>← Previous</button><button class="btn primary" data-next>Next →</button></div>`;
  const timer = view.querySelector('.timer');
  const iv = setInterval(() => { const left = Math.max(0, endAt - Date.now()); timer.textContent = `⏱ ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`; if (!left) finish(); if (!view.isConnected) clearInterval(iv); }, 500);
  const nav = () => { view.querySelector('.qnav').innerHTML = qs.map((q, k) => `<button class="btn sm ${k === i ? 'on' : ''}" data-go="${k}" style="min-width:34px;${answers[k] != null ? 'background:var(--panel2)' : ''}">${k + 1}</button>`).join(''); };
  const showQ = () => {
    const q = qs[i];
    const passage = q.passageId ? qs.find(x => x.passageId === q.passageId && x.passage)?.passage : '';
    view.querySelector('.qbox').innerHTML = `<div class="small muted">${q.sec.toUpperCase()} · ${q.type} · Question ${i + 1}/${qs.length}</div>${passage || ''}${q.audio ? `<div style="text-align:center;margin:10px"><button class="audio-btn big" data-play>🔊</button></div>` : ''}${q.prompt}
      <div class="choices">${q.choices.map((c, k) => `<button class="choice ${answers[i] === k ? 'on' : ''}" data-ch="${k}" style="${answers[i] === k ? 'border-color:var(--accent);background:var(--accent-soft)' : ''}">${k + 1}. ${c}</button>`).join('')}</div>`;
    if (q.audio) { speak(q.audio); view.querySelector('[data-play]').onclick = () => speak(q.audio); }
    nav();
  };
  view.onclick = e => {
    const ch = e.target.closest('[data-ch]'); if (ch) { answers[i] = +ch.dataset.ch; showQ(); return; }
    const g = e.target.closest('[data-go]'); if (g) { i = +g.dataset.go; showQ(); return; }
    if (e.target.closest('[data-next]')) { if (i < qs.length - 1) { i++; showQ(); } return; }
    if (e.target.closest('[data-prev]')) { if (i > 0) { i--; showQ(); } return; }
    if (e.target.closest('[data-submit]')) finish();
  };
  showQ();
  let finished = false;
  function finish() {
    if (finished) return; finished = true; clearInterval(iv); stopSpeaking(); view.onclick = null;
    const bySec = {}; qs.forEach((q, k) => { const s = bySec[q.sec] || (bySec[q.sec] = { c: 0, t: 0 }); s.t++; if (answers[k] === q.answer) s.c++; });
    const correct = Object.values(bySec).reduce((a, s) => a + s.c, 0);
    let score = 0, pass = false, secScores = {};
    if (kind === 'full') {
      const pct = s => s ? s.c / s.t : 0;
      const lang = (pct(bySec.vocab) + pct(bySec.grammar)) / 2, read = pct(bySec.reading), lis = pct(bySec.listening);
      secScores = { 'الاستماع Listening': Math.round(100 * lis), 'القراءة Reading': Math.round(100 * read), 'اللغة Language use (vocabulary & grammar)': Math.round(100 * lang) };
      score = Object.values(secScores).reduce((a, b) => a + b, 0);
      pass = score >= PASS(L);
    }
    qs.forEach((q, k) => { if (q.item) answers[k] === q.answer ? recordHit(q.item[0], q.item[1], 'level test') : recordMiss(q.item[0], q.item[1], { source: `${lvName(L)} test` }); });
    for (const [s, r] of Object.entries(bySec)) if (s === 'listening' || s === 'reading') logResult(s, 100 * r.c / r.t);
    put('tests', { id: Date.now(), lv: L, kind, correct, total: qs.length, score, pass, bySec });
    view.innerHTML = `<h1>Results — ${lvName(L)}</h1>
      ${kind === 'full' ? `<div class="card"><div class="stat-big ${pass ? 'ok' : 'bad'}">${score} / ${MAX(L)} — ${pass ? 'PASS' : 'Not yet'}</div><p class="muted small">A pass at ${lvName(L)} needs ${PASS(L)}/${MAX(L)} (60%). This is an estimate from a mock test, not an official certificate.</p>
        <table class="tbl">${Object.entries(secScores).map(([k, v]) => `<tr><td>${k}</td><td><b>${v}</b> / 100</td></tr>`).join('')}</table></div>` : `<div class="card"><div class="stat-big">${correct} / ${qs.length}</div></div>`}
      <h2>By section</h2><div class="grid">${Object.entries(bySec).map(([k, s]) => `<div class="card"><b>${k}</b><div class="stat-big">${Math.round(100 * s.c / s.t)}%</div><div class="small muted">${s.c}/${s.t} correct</div></div>`).join('')}</div>
      <h2>Review answers</h2>${qs.map((q, k) => `<div class="card flat" style="margin-bottom:8px"><div class="small muted">${k + 1}. ${q.type} — ${answers[k] === q.answer ? '<b class="ok">correct</b>' : '<b class="bad">wrong</b>'}</div>${q.prompt}${q.after ? `<div class="jpf" style="font-size:18px">${furiganaHtml(q.after)} <button class="audio-btn" data-tts="${esc(q.after)}">🔊</button></div>` : ''}
        <div class="small">Your answer: ${answers[k] == null ? '—' : q.choices[answers[k]]}<br>Correct: <b>${q.choices[q.answer]}</b></div>${q.explain ? `<div class="notice small">${q.explain}</div>` : ''}</div>`).join('')}
      <button class="btn primary" data-back>Back to tests</button>`;
    view.querySelector('[data-back]').onclick = back;
    window.scrollTo(0, 0);
  }
}
