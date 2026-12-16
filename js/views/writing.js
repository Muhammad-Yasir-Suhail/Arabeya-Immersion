// Writing: word spelling (listen → type in Arabic letters), handwriting (trace words and roots), sentence translation, journal with prompts
import { LEVELS, lvName } from '../levels.js';
import { kv, setKv, put, all, del } from '../store.js';
import { esc, fetchJSON, sample, uid, toast, confirmDialog, debounce, diffHtml } from '../util.js';
import { bindIME, unbindIME, furiganaHtml, loadTokenizer, similarity, readingOf, speak, toHira, strip, translit } from '../lang.js';
import { drawQuiz, animateStrokes } from '../stroke.js';
import { GRAMMAR, plain } from '../content/grammar.js';
import { WRITING_PROMPTS } from '../content/readings.js';
import { track } from '../main.js';
import { recordMiss, recordHit, logResult } from '../mastery.js';

export async function render(view, params) {
  track('writing');
  await loadTokenizer();
  let tab = params.tab || 'spell', level = kv('writeLevel', 1);
  const draw = () => {
    view.innerHTML = `<h1>Writing</h1><p class="sub">Spelling, translation drills, a journal, and handwriting practice. Type with an Arabic keyboard, or on English keys: they turn into Arabic letters as you type (<code>salaam</code> → <bdi lang="ar">سلام</bdi>, <code>3arabii</code> → <bdi lang="ar">عربي</bdi>).</p>
      <div class="tabs">${[['spell', 'Spelling'], ['translate', 'Translation drill'], ['journal', 'Journal'], ['kanji', 'Handwriting'], ['tips', 'Tips']].map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${tab === 'kanji' || tab === 'translate' || tab === 'spell' ? `<div class="row" style="margin-bottom:14px">${LEVELS.map(l => `<button class="btn sm ${l === level ? 'on' : ''}" data-lv="${l}">${lvName(l)}</button>`).join('')}</div>` : ''}<div class="wbody"></div>`;
    const body = view.querySelector('.wbody');
    if (tab === 'spell') spelling(body, level);
    else if (tab === 'kanji') kanjiDrill(body, level);
    else if (tab === 'translate') translate(body, GRAMMAR.filter(g => g.lv === level));
    else if (tab === 'journal') journal(body);
    else body.innerHTML = tips;
  };
  draw();
  view.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; draw(); }
    const l = e.target.closest('[data-lv]'); if (l) { level = +l.dataset.lv; setKv('writeLevel', level); draw(); }
  });
}

// Listen to a word (its spelling is not shown) and type it: long vowels, ة/ه, hamza seats and the heavy letters are where it gets hard.
// Short vowel marks are optional: answers are compared without them.
const tricky = w => /[صضطظقعحءأإؤئة]|(.)\1/.test(strip(w));
async function spelling(body, level) {
  const vocab = (await fetchJSON('data/vocab.json')).filter(v => v[4] === level && /^[ء-يً-ْ]{2,9}$/.test(v[1]));
  let score = 0, n = 0;
  const next = () => {
    const hard = vocab.filter(v => tricky(v[1]));
    const v = sample(Math.random() < 0.6 && hard.length ? hard : vocab);
    body.innerHTML = `<div class="card" style="max-width:640px;margin:0 auto;text-align:center"><div class="hint-line">Listen and write the word in Arabic letters (short vowel marks are optional)</div>
      <button class="audio-btn big" data-play>🔊</button><button class="btn sm" data-slow>🐢 slow</button><div class="small muted" style="margin-top:6px">${esc(v[3].split(';')[0])}</div>
      <input type="text" class="typein jpf" style="width:100%;font-size:26px;margin-top:12px;text-align:center" autocomplete="off" lang="ar" dir="rtl">
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" data-check>Check (Enter)</button><button class="btn" data-skip>Show</button></div><div class="res" style="margin-top:12px"></div><div class="small muted">${score}/${n}</div></div>`;
    const inp = body.querySelector('.typein'); bindIME(inp); inp.focus();
    speak(v[1]); body.querySelector('[data-play]').onclick = () => speak(v[1]); body.querySelector('[data-slow]').onclick = () => speak(v[1], { rate: 0.55 });
    const check = skip => {
      const g = inp.value.replace(/\s/g, ''); const ok = !skip && toHira(g) === toHira(v[1]);
      n++; if (ok) score++; logResult('writing', ok ? 100 : skip ? 0 : similarity(g, v[1]));
      ok ? recordHit('word', v[1], 'spelling') : recordMiss('word', v[1], { source: 'spelling' });
      body.querySelector('.res').innerHTML = `${ok ? '<div class="ok">✓ Correct</div>' : skip ? '' : `<div class="jpf ar-run" dir="rtl" style="font-size:24px">${diffHtml(strip(g), strip(v[1]))}</div>`}
        <div class="big-jp ar-big ar-run" dir="rtl" lang="ar" style="font-size:44px">${esc(v[1])}</div><div class="small muted">${esc(v[2] || translit(v[1]))}${v[6] ? ` · root <a class="ar-run" lang="ar" href="#/kanji/${encodeURIComponent(v[6].replace(/ /g, ''))}">${esc(v[6].replace(/ /g, '-'))}</a>` : ''}</div>
        <button class="btn primary" data-n style="margin-top:8px">Next →</button>`;
      body.querySelector('[data-n]').onclick = next; body.querySelector('[data-n]').focus();
    };
    body.querySelector('[data-check]').onclick = () => check(false); body.querySelector('[data-skip]').onclick = () => check(true);
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); check(false); } };
  };
  if (!vocab.length) { body.innerHTML = '<div class="empty">No words for this level.</div>'; return; }
  next();
}

// Handwriting: trace (then write without the guide) a word from this level; roots are written as their joined letters
async function kanjiDrill(body, level) {
  const [vocab, roots] = await Promise.all([fetchJSON('data/vocab.json'), fetchJSON('data/kanji.json')]);
  const words = vocab.filter(v => v[4] === level && /^[ء-ي]{2,6}$/.test(strip(v[1])));
  const rs = roots.filter(k => k.j === level);
  if (!words.length && !rs.length) { body.innerHTML = '<div class="empty">Nothing to write for this level.</div>'; return; }
  let guide = true;
  const next = () => {
    const useRoot = rs.length && (!words.length || Math.random() < 0.25);
    const item = useRoot ? (k => ({ text: k.c, label: k.m.slice(0, 2).join('; '), sub: `root ${k.on[0]}`, link: `#/kanji/${encodeURIComponent(k.c)}`, key: k.c, kind: 'kanji' }))(sample(rs))
      : (v => ({ text: strip(v[1]), label: v[3].split(';')[0], sub: v[2] || translit(v[1]), link: `#/dictionary?q=${encodeURIComponent(strip(v[1]))}`, key: v[1], kind: 'word' }))(sample(words));
    body.innerHTML = `<div class="split"><div class="card" style="text-align:center"><div class="hint-line">Write ${item.kind === 'kanji' ? 'the root letters' : 'the word'} for</div><div class="meaning"><b>${esc(item.label)}</b></div><div class="muted">${esc(item.sub)}</div>
      <label class="small row" style="justify-content:center"><input type="checkbox" class="gd" ${guide ? 'checked' : ''}> Show the letters to trace</label><div class="dq"></div></div>
      <div class="card res" style="text-align:center"><p class="muted">Write right to left, joining the letters. With the guide on, trace over the faint letters; turn it off to write from memory. Check compares your ink with the letter shapes.</p></div></div>`;
    body.querySelector('.gd').onchange = e => { guide = e.target.checked; next(); };
    drawQuiz(body.querySelector('.dq'), item.text, { guide, onDone: r => { r.mistakes > 1 ? recordMiss(item.kind, item.key, { source: 'handwriting' }) : recordHit(item.kind, item.key, 'handwriting');
      const res = body.querySelector('.res');
      res.innerHTML = `<div class="score-ring ${r.mistakes ? '' : 'ok'}">${r.mistakes ? r.mistakes + ' tr' + (r.mistakes > 1 ? 'ies' : 'y') : 'First try!'}</div><a class="big-jp ar-big ar-run" dir="rtl" lang="ar" href="${item.link}" style="text-decoration:none;color:inherit">${esc(item.text)}</a><div class="anim"></div><button class="audio-btn" data-tts="${esc(item.key)}">🔊</button> <button class="btn primary" data-n>Next →</button>`;
      animateStrokes(res.querySelector('.anim'), item.text);
      res.querySelector('[data-n]').onclick = next;
    } });
  };
  next();
}

function translate(body, pool) {
  const items = pool.flatMap(g => g.ex.map(([j, e]) => ({ jp: plain(j), en: e, g })));
  const next = () => {
    const it = sample(items);
    body.innerHTML = `<div class="card" style="max-width:780px;margin:0 auto"><div class="hint-line">Translate into Arabic (uses: <b class="jpf">${esc(it.g.p)}</b>)</div><div class="meaning" style="margin:10px 0"><b>${esc(it.en)}</b></div>
      <textarea class="ans jpf" style="min-height:70px;font-size:20px" placeholder="Type in Arabic (English keys turn into Arabic letters: ana → \u2068انا\u2069)" lang="ar" dir="auto"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn primary" data-check>Check (Ctrl+Enter)</button><button class="btn" data-show>Show answer</button><button class="btn" data-next>Skip →</button></div><div class="out" style="margin-top:12px"></div></div>`;
    const ta = body.querySelector('.ans'); bindIME(ta); ta.focus();
    const check = show => {
      const score = show ? null : similarity(ta.value, it.jp);
      body.querySelector('.out').innerHTML = `${score != null ? `<div class="score-ring ${score >= 85 ? 'ok' : score >= 60 ? '' : 'bad'}">${score}%</div><div class="small muted">Similarity of sounds (different but correct phrasings can score lower)</div><div class="jpf" style="font-size:18px">${diffHtml(readingOf(ta.value), readingOf(it.jp))}</div>` : ''}
        <div class="sent-jp" style="margin-top:10px" data-sentence="${esc(it.jp)}">${furiganaHtml(it.jp)} <button class="audio-btn" data-tts="${esc(it.jp)}">🔊</button></div><div class="small muted">${esc(it.g.p)} — ${esc(it.g.m)}</div><button class="btn primary" data-next2 style="margin-top:10px">Next →</button>`;
      body.querySelector('[data-next2]').onclick = next;
    };
    body.querySelector('[data-check]').onclick = () => check(false);
    body.querySelector('[data-show]').onclick = () => check(true);
    body.querySelector('[data-next]').onclick = next;
    ta.onkeydown = e => { if (e.key === 'Enter' && e.ctrlKey) check(false); };
  };
  next();
}

function journal(body) {
  const entries = all('journal').sort((a, b) => b.id - a.id);
  const prompt = sample(WRITING_PROMPTS);
  body.innerHTML = `<div class="split"><div class="card"><div class="spread"><b>New entry</b><button class="btn sm" data-np>New prompt</button></div>
    <div class="notice small"><b>Prompt (${lvName(prompt.lv)}):</b> <span class="pp">${esc(prompt.p)}</span><br><span class="jpf ph">${esc(prompt.hint)}</span></div>
    <label class="row small"><input type="checkbox" class="ime" checked> English keys → Arabic letters (turn off when using your own Arabic keyboard)</label>
    <textarea class="jt jpf" style="min-height:200px;font-size:18px" placeholder="اليوم…" dir="rtl" lang="ar"></textarea>
    <div class="spread small muted"><span class="wc">0 characters</span><button class="btn primary" data-save>Save entry</button></div></div>
    <div class="card"><b>Preview with transliteration</b> <span class="small muted">(click words to check them)</span><div class="pv reader-text" style="margin-top:10px"></div><button class="btn sm" data-read>🔊 Read it to me</button></div></div>
    <h3>Past entries</h3>${entries.length ? entries.map(e => `<details class="card flat" style="margin-bottom:8px"><summary>${new Date(e.id).toLocaleDateString()} — <span class="jpf">${esc(e.text.slice(0, 40))}…</span> <span class="small muted">(${e.text.length} letters)</span></summary><div class="reader-text" style="margin-top:8px">${furiganaHtml(e.text)}</div><button class="btn sm" data-del="${e.id}">Delete</button></details>`).join('') : '<p class="muted">No entries yet. Writing a few sentences a day builds output fluency.</p>'}`;
  const ta = body.querySelector('.jt'); bindIME(ta);
  body.querySelector('.ime').onchange = e => { if (e.target.checked) bindIME(ta); else unbindIME(ta); };
  const upd = debounce(() => { body.querySelector('.pv').innerHTML = furiganaHtml(ta.value); body.querySelector('.wc').textContent = `${ta.value.replace(/\s/g, '').length} characters`; setKv('journalDraft', ta.value); }, 250);
  ta.value = kv('journalDraft', ''); upd();
  ta.oninput = upd;
  body.querySelector('[data-read]').onclick = () => speak(ta.value);
  body.querySelector('[data-np]').onclick = () => { const p = sample(WRITING_PROMPTS); body.querySelector('.pp').textContent = p.p; body.querySelector('.ph').textContent = p.hint; };
  body.querySelector('[data-save]').onclick = () => { if (!ta.value.trim()) return; put('journal', { id: Date.now(), text: ta.value.trim() }); setKv('journalDraft', ''); toast('Saved'); journal(body); };
  body.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (await confirmDialog('Delete this entry?', 'Delete')) { del('journal', +b.dataset.del); journal(body); } });
}

const tips = `<div class="card"><h3>Writing Arabic</h3><ul>
  <li><b>Right to left, joined:</b> Arabic is written right to left and most letters join to the next one. Six letters (ا د ذ ر ز و) never join to the letter after them, so a word can break into pieces: دُرُوس. Practise in <a href="#/kana?t=build">Alphabet → Join letters</a>.</li>
  <li><b>Short vowels are usually left out:</b> كتب can be kataba, kutub or kutiba. Adults read from context; write the vowel marks only when a word could be misread, in children's books, poetry and the Qurʾān.</li>
  <li><b>Long vowels are letters:</b> ā = ا, ī = ي, ū = و. If you hear a long vowel, write the letter: كِتَاب, not كتب.</li>
  <li><b>ة or ه?</b> The feminine ending -a is ة (tāʾ marbūṭa): مدرسة. It turns into t before a possessive: مدرستي. Plain ه is the sound h.</li>
  <li><b>Hamza seats:</b> at the start of a word hamza sits on alif (أ with a, إ with i). In the middle it sits on the letter that matches the strongest vowel next to it: ئ (i), ؤ (u), أ (a). At the end after a long vowel it sits alone: سماء.</li>
  <li><b>ال and the sun letters:</b> always write ال, even when you say ash-shams (الشمس). The l is written but not said before the 14 sun letters.</li>
  <li><b>Typing:</b> add the Arabic keyboard on Windows (Settings → Time &amp; language → Language) or Gboard on a phone. In this app English keys work too: <code>kitaab</code> = كتاب, <code>3</code> = ع, capitals for the heavy letters (<code>S</code> = ص).</li>
  <li><b>Handwriting:</b> letters sit on a line; some drop below it (ر ز و ي ن ج ح خ ع غ م). Dots are added after the whole word is written.</li>
  <li><b>Journal daily</b> — 3 sentences is enough. Check unknown words with the click dictionary in the preview.</li></ul></div>`;
