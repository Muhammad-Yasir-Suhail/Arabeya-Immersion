// Pronunciation coach: record yourself and see
//  • words: how the word is said (sun letters, shadda, long vowels, the heavy and throat letters explained),
//    what the recogniser heard letter by letter, and mouth-placement tips for the sounds that were off
//  • heavy & light: minimal pairs such as سيف / صيف and كلب / قلب; the recogniser tells you which one it heard
//  • intonation: statement (falling) vs question (rising) endings, with your pitch curve
//  • native clips: melody comparison against real audio you mined
import { LEVELS, lvName } from '../levels.js';
import { col, get, kv, setKv } from '../store.js';
import { esc, fetchJSON, sample, toast } from '../util.js';
import { speak, recordAudio, canRecognize, recognize, stopRecognize, rubyHtml, loadTokenizer, similarity, bindIME, strip, translit, soundNotes, hasArabic, readingOf, furiganaHtml } from '../lang.js';
import { decode, pitchTrack, speechSpan, semitones } from '../audio.js';
import { TRIPLETS } from '../content/kana.js';
import { track } from '../main.js';
import { recordMiss, recordHit, logResult } from '../mastery.js';
import { lookup } from '../dict.js';

// Mouth-placement tips per letter
const TIPS = {
  'ص': 'ص (ṣ): a heavy s. Say س, then pull the back of your tongue down and back and round the lips a little, as if saying "saw". The vowel after it darkens.',
  'ض': 'ض (ḍ): a heavy d. Tongue tip behind the upper teeth like د, back of the tongue pulled low.',
  'ط': 'ط (ṭ): a heavy t with no puff of air. Like ت, but with the back of the tongue pulled down; the vowels sound deeper.',
  'ظ': 'ظ (ẓ): a heavy th as in "this". Tongue between the teeth like ذ, back of the tongue pulled low.',
  'ق': 'ق (q): a k made far back, where your throat starts (the uvula). Not ك, which is made with the middle of the tongue.',
  'ح': 'ح (ḥ): squeeze your throat and breathe out hard, like fogging up a mirror, with no scraping. Not a plain ه.',
  'خ': 'خ (kh): a scraping sound at the back of the mouth, like Scottish "loch" or German "Bach".',
  'غ': 'غ (gh): the voiced partner of خ, like a gargled French r.',
  'ع': 'ع (ʿ): tighten the muscles of your throat while voicing, as if about to gag. Practise with "aaa" and squeeze in the middle.',
  'ء': 'ء (hamza): a short catch in the throat, the break in "uh-oh". Do not skip it.',
  'ه': 'ه (h): a light h, also at the end of a word: say it even when English would not.',
  'ر': 'ر (r): a tapped or trilled r with the tongue tip, as in Spanish or Italian. Never the English r.',
  'ث': 'ث (th): as in "think", tongue between the teeth.', 'ذ': 'ذ (dh): as in "this", tongue between the teeth.',
  'س': 'س (s): a light, clear s. Keep the tongue high and the vowel bright, unlike ص.',
  'ت': 'ت (t): a light t with the tongue on the back of the teeth, unlike the heavy ط.',
  'د': 'د (d): a light d on the back of the teeth, unlike ض.', 'ك': 'ك (k): an ordinary k, further forward than ق.',
  'ج': 'ج (j): as in "jam" (in Egypt said as g).', 'ش': 'ش (sh): as in "she".',
  long: 'Long vowels (ا و ي after a vowel) last about twice as long as short ones. Hold them.',
  shadda: 'Shadda ّ: a doubled consonant. Hold it a moment longer, as in Italian "mamma".',
};

// Statements and questions that look the same in writing apart from the punctuation
const INTONATION = [['أَنْتَ طَالِبٌ.', 'أَنْتَ طَالِبٌ؟', "You're a student. / You're a student?"], ['هٰذَا كِتَابُكَ.', 'هٰذَا كِتَابُكَ؟', 'This is your book. / Is this your book?'],
  ['الْجَوُّ حَارٌّ.', 'الْجَوُّ حَارٌّ؟', "The weather is hot. / Is the weather hot?"], ['أَنْتِ مِنْ مِصْرَ.', 'أَنْتِ مِنْ مِصْرَ؟', "You're from Egypt. / You're from Egypt?"],
  ['هُوَ فِي الْبَيْتِ.', 'هُوَ فِي الْبَيْتِ؟', "He's at home. / Is he at home?"], ['الْمَطْعَمُ مَفْتُوحٌ.', 'الْمَطْعَمُ مَفْتُوحٌ؟', 'The restaurant is open. / Is the restaurant open?'],
  ['تَتَكَلَّمُ الْعَرَبِيَّةَ.', 'تَتَكَلَّمُ الْعَرَبِيَّةَ؟', 'You speak Arabic. / Do you speak Arabic?'], ['كُلُّ شَيْءٍ بِخَيْرٍ.', 'كُلُّ شَيْءٍ بِخَيْرٍ؟', 'Everything is fine. / Is everything fine?']];

const AR = s => `<span class="ar-run" dir="rtl" lang="ar">${s}</span>`;
const bare = s => strip(String(s || '')).replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي\s]/g, '').trim();

export async function render(view, params) {
  track('accent');
  const [vocab] = await Promise.all([fetchJSON('data/vocab.json'), loadTokenizer()]);
  let tab = params.tab || 'words', level = kv('accentLevel', 1);
  if (tab === 'triplets') tab = 'emphatic';
  const draw = () => {
    view.innerHTML = `<h1>Pronunciation Coach</h1><p class="sub">Record yourself and get feedback on what Arabic listeners pay attention to: the heavy letters (ص ض ط ظ ق), the throat letters (ح خ ع غ ء), long vowels and doubled consonants, and the melody of statements and questions.</p>
      <div class="tabs">${[['words', 'Words'], ['emphatic', 'Heavy & throat letters'], ['tune', 'Statement or question'], ['native', 'Compare with native clips'], ['guide', 'How it works']].map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="abody"></div>`;
    const body = view.querySelector('.abody');
    if (tab === 'words') words(body); else if (tab === 'emphatic') triplets(body); else if (tab === 'tune') tune(body); else if (tab === 'native') native(body); else body.innerHTML = guide;
  };
  view.addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; draw(); } });

  function words(body) {
    const pool = vocab.filter(v => v[4] === level && /^[ء-يً-ْ]{2,12}$/.test(v[1]));
    // words with a hard sound come up more often: that is where learners need help
    const hard = pool.filter(v => /[صضطظقحخعغء]|ّ/.test(v[1]));
    body.innerHTML = `<div class="row" style="margin-bottom:12px">${LEVELS.map(l => `<button class="btn sm ${l === level ? 'on' : ''}" data-lv="${l}">${lvName(l)}</button>`).join('')}
      <input type="search" class="aw" placeholder="Or type any word (e.g. شكرا, مدرسة, study)…" style="flex:1;min-width:200px" lang="ar" dir="auto"><button class="btn sm" data-rand>Random word</button></div><div class="drill"></div>`;
    body.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { level = +b.dataset.lv; setKv('accentLevel', level); words(body); });
    const pick = () => { const v = sample(Math.random() < 0.7 && hard.length ? hard : pool); return v && drill(body.querySelector('.drill'), v[1], v[3]); };
    body.querySelector('[data-rand]').onclick = pick;
    body.querySelector('.aw').onchange = async e => {
      const q = e.target.value.trim(); if (!q) return;
      if (hasArabic(q) && /\s/.test(q)) { drill(body.querySelector('.drill'), q, ''); return; }
      const ent = (await lookup(q, 3))[0]; if (!ent) { toast('Word not found'); return; }
      drill(body.querySelector('.drill'), ent.k[0], ent.s[0]?.g || '');
    };
    pick();
  }

  function drill(el, word, meaning) {
    const notes = soundNotes(word), spoken = readingOf(word) || translit(word);
    const letters = [...bare(word)];
    el.innerHTML = `<div class="card" style="margin-top:12px"><div class="spread"><div><span class="big-jp ar-big" style="font-size:48px">${AR(rubyHtml(word))}</span> <button class="audio-btn" data-say>🔊</button> <button class="btn sm" data-slow>🐢 slow</button></div>
      <div class="small muted" style="text-align:right">${esc(String(meaning).split(';')[0] || '')}</div></div>
      <div style="font-size:22px;margin:6px 0">Said as <b>${esc(spoken)}</b></div>
      ${notes.length ? `<ul class="small">${notes.map(([c, name, how]) => `<li><b class="ar-run" lang="ar">${esc(c)}</b> ${esc(name)}: ${esc(how)}</li>`).join('')}</ul>` : '<p class="small muted">No tricky sounds: read it letter by letter.</p>'}
      <div class="row" style="justify-content:center;margin:10px 0"><button class="btn primary" data-rec>🎤 Record</button><span class="small muted st">Say the word clearly, at a natural pace.</span></div>
      <div class="res"></div></div>`;
    el.querySelector('[data-say]').onclick = () => speak(word);
    el.querySelector('[data-slow]').onclick = () => speak(word, { rate: 0.55 });
    if (!canRecognize()) el.querySelector('.st').textContent = 'Speech recognition needs Chrome or Edge; you can still record and listen back.';
    el.querySelector('[data-rec]').onclick = ev => recordAndAnalyse(el, ev.currentTarget, async (frames, heard) => {
      if (heard == null) { el.querySelector('.res').innerHTML = '<p class="small muted">Listen to your recording and compare it with the 🔊 model.</p>'; return; }
      const target = bare(word), got = bare(heard);
      const score = similarity(heard, word);
      // the recogniser writes without vowel marks; ال and short words around the target are ignored
      const ws = got.split(/\s+/).filter(Boolean);
      const exact = ws.some(w => w === target || (w.endsWith(target) && w.length - target.length <= 3)) || ws.join('') === target;
      // compare letter by letter with the heard word closest to the target
      const best = ws.reduce((b, w) => similarity(w, target) > similarity(b, target) ? w : b, ws[0] || '');
      const hs = [...best];
      const off = new Set();
      const cells = letters.map((c, i) => { const ok = hs[i] === c; if (!ok) off.add(c); return `<span class="pill ${ok ? '' : 'bad'} ar-run" lang="ar" style="font-size:22px" title="${ok ? 'OK' : 'heard ' + (hs[i] || 'nothing')}">${esc(c)}${ok ? '' : ` ← ${esc(hs[i] || '?')}`}</span>`; });
      const tips = [...off].map(x => TIPS[x]).filter(Boolean);
      if (/ّ/.test(word) && !exact) tips.push(TIPS.shadda);
      if (!exact && hs.length < letters.length) tips.push(TIPS.long);
      el.querySelector('.res').innerHTML = `<div class="split"><div><div class="score-ring ${exact || score >= 85 ? 'ok' : score >= 60 ? '' : 'bad'}">${exact ? 100 : score}%</div><div class="small muted">sound match</div></div>
        <div><div class="small"><b>Heard as:</b> ${AR(esc(heard || '(nothing)'))} ${heard ? `<span class="small muted">${esc(translit(heard))}</span>` : ''}</div>
        ${exact ? '<div class="ok small">✓ Recognised as the right word.</div>' : `<div class="row" dir="rtl" style="flex-wrap:wrap;gap:4px;margin-top:6px;justify-content:flex-start">${cells.join('')}</div>`}</div></div>
        ${tips.length && !exact ? `<div class="notice small"><b>Mouth placement</b><ul>${tips.slice(0, 3).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}`;
      const sc = exact ? 100 : score; logResult('speaking', sc);
      sc < 60 ? recordMiss('word', word, { source: 'pronunciation coach' }) : recordHit('word', word, 'pronunciation coach');
    });
  }

  // Minimal pairs: record both words; the recogniser shows which one it understood
  function triplets(body) {
    const sets = TRIPLETS.map(t => t.filter(Boolean)).filter(t => t.length >= 2);
    let set = kv('accentTriplet', 0) % sets.length;
    const paint = () => {
      const t = sets[set];
      body.innerHTML = `<p class="small muted">Each pair differs in one sound only: a light letter against its heavy (emphatic) partner, or a front sound against a throat sound. Say each word and see which one an Arabic speech recogniser understood. Heavy letters darken the vowels around them: سيف sounds like "sayf", صيف closer to "soyf".</p>
        <div class="row" style="flex-wrap:wrap;margin-bottom:10px">${sets.map((s, i) => `<button class="btn sm ${i === set ? 'on' : ''} ar-run" lang="ar" data-set="${i}">${s.map(x => x[0]).join(' · ')}</button>`).join('')}</div>
        <div class="grid">${t.map(([w, m], i) => `<div class="card flat tri" data-i="${i}" style="text-align:center"><div class="small muted">${i ? 'heavy / throat' : 'light'}</div><div class="big-jp ar-big" style="font-size:48px">${AR(rubyHtml(w))}</div><div class="small">${esc(m)}</div>
          <div class="row" style="justify-content:center"><button class="audio-btn" data-tts="${w}">🔊</button><button class="btn sm primary" data-rec>🎤</button></div><div class="st small muted"></div><div class="res"></div></div>`).join('')}</div>
        <div class="notice small" style="margin-top:12px">${[...new Set(t.flatMap(([w]) => [...bare(w)]))].map(c => TIPS[c]).filter(Boolean).map(esc).join('<br>')}</div>`;
      body.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { set = +b.dataset.set; setKv('accentTriplet', set); paint(); });
      body.querySelectorAll('.tri').forEach(card => {
        const i = +card.dataset.i, [w] = t[i];
        card.querySelector('[data-rec]').onclick = ev => recordAndAnalyse(card, ev.currentTarget, (frames, heard) => {
          if (heard == null) { card.querySelector('.res').innerHTML = '<p class="small muted">Recognition needs Chrome or Edge. Compare your recording with 🔊.</p>'; return; }
          const got = bare(heard), mine = bare(w), other = t.filter((_, k) => k !== i).map(([x]) => bare(x));
          const ok = got.includes(mine), wrong = !ok && other.find(o => got.includes(o));
          card.querySelector('.res').innerHTML = `<div class="small ${ok ? 'ok' : 'bad'}">${ok ? '✓ Understood as ' : wrong ? '✗ Understood as the other word: ' : 'Heard: '}${AR(esc(heard || '—'))}</div>`;
          logResult('speaking', ok ? 90 : 40);
          ok ? recordHit('word', w, 'pronunciation coach') : recordMiss('word', w, { source: 'pronunciation coach', weight: .5 });
        }, { max: 3000 });
      });
    };
    paint();
  }

  // Statement vs question: the same words, a different ending
  function tune(body) {
    let k = 0;
    const paint = () => {
      const [st, q, en] = INTONATION[k];
      const mode = Math.random() < 0.5 ? 0 : 1; const target = mode ? q : st;
      body.innerHTML = `<p class="small muted">In Arabic a yes/no question can use exactly the same words as a statement (هل is often dropped in speech). Only the melody of the end tells them apart: statements fall, questions rise.</p>
        <div class="card" style="text-align:center"><div class="small muted">${esc(en)}</div><div class="big-jp ar-big" style="font-size:40px">${AR(furiganaHtml(target, { clickable: false }))}</div>
          <div class="small"><b>${mode ? 'Question: make the end rise ↗' : 'Statement: let the end fall ↘'}</b></div>
          <div class="row" style="justify-content:center;margin:8px 0"><button class="audio-btn" data-tts="${esc(target)}">🔊</button><button class="btn primary" data-rec>🎤 Record</button><button class="btn sm" data-next>Next →</button></div><div class="st small muted"></div><div class="plot"></div><div class="res"></div></div>`;
      body.querySelector('[data-next]').onclick = () => { k = (k + 1) % INTONATION.length; paint(); };
      const card = body.querySelector('.card');
      card.querySelector('[data-rec]').onclick = ev => recordAndAnalyse(card, ev.currentTarget, frames => {
        const c = curve(frames); if (!c) { card.querySelector('.res').innerHTML = '<p class="bad small">No clear voice.</p>'; return; }
        const tail = c.slice(-14).filter(x => x != null), body2 = c.slice(20, 45);
        const endRise = tail.slice(-4).reduce((s, x) => s + x, 0) / 4 - tail.slice(0, 4).reduce((s, x) => s + x, 0) / 4;
        const ok = mode ? endRise > 1.5 : endRise < 1;
        card.querySelector('.plot').innerHTML = tunePlot(c, mode);
        card.querySelector('.res').innerHTML = `<p class="${ok ? 'ok' : 'bad'}">${ok ? '✓ ' : ''}The end of your sentence ${endRise > 1.5 ? 'rose' : endRise < -1.5 ? 'fell' : 'stayed level'} (${endRise > 0 ? '+' : ''}${endRise.toFixed(1)} semitones). ${ok ? 'That sounds like a ' + (mode ? 'question.' : 'statement.') : mode ? 'Lift your voice on the last syllable to make it a question.' : 'Let your voice drop on the last syllable, or Arabic speakers will hear a question.'}</p>`;
        logResult('speaking', ok ? 90 : 40);
        void body2;
      }, { max: 4000 });
    };
    paint();
  }

  function native(body) {
    const clips = [...col.notes.values()].filter(n => n.mid === 'nt-mining' && /<audio[^>]+src="data:/.test(n.fields.Audio || ''));
    body.innerHTML = clips.length ? `<p class="small muted">These are real audio clips you mined from series or videos. Record yourself saying the same line and compare the melody.</p>
      <div class="card flat" style="padding:0"><table class="tbl"><tbody>${clips.slice(0, 100).map(n => `<tr data-n="${n.id}"><td class="jpf ar-run" dir="rtl" lang="ar">${esc(n.fields.Sentence)}</td><td class="small muted">${esc(n.fields.Source || '')}</td></tr>`).join('')}</tbody></table></div><div class="drill"></div>`
      : `<div class="empty">No native clips yet. In the <a href="#/immersion">Subtitle player</a>, press <b>M</b> on a subtitle line to mine it — the audio clip is saved with the card and appears here for shadowing practice.</div>`;
    body.querySelectorAll('[data-n]').forEach(tr => tr.onclick = async () => {
      const n = get('notes', +tr.dataset.n); const src = n.fields.Audio.match(/src="([^"]+)"/)[1];
      const el = body.querySelector('.drill');
      el.innerHTML = `<div class="card" style="margin-top:12px"><div class="sent-jp ar-run" dir="rtl" lang="ar">${esc(n.fields.Sentence)}</div><audio controls src="${src}"></audio><div class="plot small muted">Analysing native clip…</div>
        <div class="row" style="justify-content:center;margin:10px 0"><button class="btn primary" data-rec>🎤 Record my version</button><span class="small muted st"></span></div><div class="res"></div></div>`;
      const nat = pitchTrack(await decode(src));
      el.querySelector('.plot').innerHTML = contourPlot(nat, null);
      el.querySelector('[data-rec]').onclick = ev => recordAndAnalyse(el, ev.currentTarget, (frames, heard) => {
        const sim = contourSimilarity(nat, frames);
        el.querySelector('.plot').innerHTML = contourPlot(nat, frames);
        el.querySelector('.res').innerHTML = `<div class="score-ring ${sim >= 75 ? 'ok' : sim >= 50 ? '' : 'bad'}">${sim}%</div><div class="small muted">melody similarity (shape of the pitch curve, independent of how high your voice is)</div>
          ${heard ? `<div class="small" style="margin-top:6px"><b>Heard as:</b> ${AR(esc(heard))} · sound match ${similarity(heard, n.fields.Sentence)}%</div>` : ''}`;
        logResult('speaking', sim);
      });
    });
  }

  draw();
  return () => { stopRecognize(); };
}

// Record (stop by clicking again or after max ms), optionally run speech recognition in parallel, then analyse
async function recordAndAnalyse(el, btn, onDone, { max = 6000 } = {}) {
  if (btn.dataset.recording) { btn.dataset.stop = '1'; return; }
  let rec; try { rec = await recordAudio(); } catch { toast('Microphone not available'); return; }
  const label = btn.textContent;
  btn.dataset.recording = '1'; btn.textContent = '■ Stop'; const st = el.querySelector('.st'); if (st) st.innerHTML = '<span class="rec-dot"></span> Recording…';
  let heard = null; const srP = canRecognize() ? recognize().then(t => heard = t).catch(() => {}) : Promise.resolve();
  const t0 = Date.now();
  await new Promise(r => { const iv = setInterval(() => { if (btn.dataset.stop || Date.now() - t0 > max) { clearInterval(iv); r(); } }, 100); });
  stopRecognize();
  const blob = await rec.stop(); await Promise.race([srP, new Promise(r => setTimeout(r, 1500))]);
  delete btn.dataset.recording; delete btn.dataset.stop; btn.textContent = label === '■ Stop' ? '🎤 Record again' : label;
  if (st) st.innerHTML = `<audio controls src="${URL.createObjectURL(blob)}" style="height:32px;vertical-align:middle"></audio>`;
  try { const frames = pitchTrack(await decode(blob)); await onDone(frames, heard); }
  catch (e) { console.error(e); el.querySelector('.res').innerHTML = `<p class="bad">Could not analyse the recording (${esc(e.message)}).</p>`; }
}

// Time-normalised semitone curve sampled at 60 points
function curve(frames) {
  const span = speechSpan(frames); if (!span) return null;
  const fr = frames.slice(span.a, span.b + 1); const v = fr.map(f => f.f0).filter(Boolean).sort((a, b) => a - b); if (v.length < 5) return null;
  const ref = v[v.length >> 1]; const out = [];
  for (let i = 0; i < 60; i++) { const f = fr[Math.floor(i * (fr.length - 1) / 59)]; out.push(f.f0 ? semitones(f.f0, ref) : null); }
  for (let i = 0; i < out.length; i++) if (out[i] == null) { const prev = out.slice(0, i).reverse().find(x => x != null); out[i] = prev ?? 0; }
  return out;
}
function tunePlot(c, question) {
  const W = 560, H = 150, pad = 20, y = v => Math.max(10, Math.min(H - 10, H / 2 - v * 6));
  const target = question ? `M ${W - 130} ${H / 2} Q ${W - 70} ${H / 2} ${W - pad} ${H / 2 - 45}` : `M ${W - 130} ${H / 2 - 10} Q ${W - 70} ${H / 2} ${W - pad} ${H / 2 + 40}`;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;display:block;margin:auto"><path d="${target}" fill="none" stroke="var(--blue)" stroke-width="6" stroke-linecap="round" opacity=".35"/>
    <polyline points="${c.map((v, i) => `${pad + (W - pad * 2) * i / 59},${y(v)}`).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="3"/></svg>
    <div class="legend" style="justify-content:center"><span><i style="background:var(--blue);opacity:.4"></i>target ending</span><span><i style="background:var(--accent)"></i>your pitch</span></div>`;
}
function contourSimilarity(a, b) {
  const x = curve(a), y = curve(b); if (!x || !y) return 0;
  const mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length;
  let num = 0, dx = 0, dy = 0; for (let i = 0; i < x.length; i++) { num += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2; }
  const r = dx && dy ? num / Math.sqrt(dx * dy) : 0;
  return Math.max(0, Math.round(r * 100));
}
function contourPlot(nat, mine) {
  const W = 560, H = 160, pad = 20; const path = (c, color) => c ? `<polyline points="${c.map((v, i) => `${pad + (W - pad * 2) * i / 59},${Math.max(10, Math.min(H - 10, H / 2 - v * 6))}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2.5"/>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;display:block;margin:auto">${path(curve(nat), 'var(--blue)')}${mine ? path(curve(mine), 'var(--accent)') : ''}</svg>
    <div class="legend" style="justify-content:center"><span><i style="background:var(--blue)"></i>native speaker</span>${mine ? '<span><i style="background:var(--accent)"></i>you</span>' : ''}</div>`;
}

const guide = `<div class="card"><h3>Arabic pronunciation in 2 minutes</h3>
  <p>Arabic has no tones, but four things decide whether you are understood:</p>
  <ul><li><b>Heavy (emphatic) letters.</b> ${AR('ص ض ط ظ')} are the heavy partners of ${AR('س د ت ذ')}: the back of the tongue is pulled down and the vowels next to them sound darker. ${AR('سَيْف')} (sword) vs ${AR('صَيْف')} (summer).</li>
  <li><b>Throat letters.</b> ${AR('ح')} (a strong whispered h), ${AR('خ')} (kh, like "loch"), ${AR('ع')} (a voiced squeeze in the throat), ${AR('غ')} (a gargled r) and ${AR('ق')} (a k at the very back). ${AR('كَلْب')} (dog) vs ${AR('قَلْب')} (heart).</li>
  <li><b>Length.</b> Long vowels and doubled consonants change the meaning: ${AR('جَمَل')} jamal (camel) vs ${AR('جَمَال')} jamāl (beauty), ${AR('دَرَسَ')} darasa (he studied) vs ${AR('دَرَّسَ')} darrasa (he taught).</li>
  <li><b>Linking and the sun letters.</b> The l of ${AR('ال')} disappears before the 14 sun letters (${AR('الشَّمْس')} ash-shams), and the a of ${AR('ال')} drops after a vowel (${AR('فِي الْبَيْت')} fil-bayt). The coach shows the spoken form of every word.</li></ul>
  <h3>Melody</h3><p>Statements fall at the end. A rising end turns a statement into a yes/no question: ${AR('أَنْتَ طَالِب.')} (You're a student.) vs ${AR('أَنْتَ طَالِب؟')} (Are you a student?). Questions with a question word (${AR('مَا، أَيْنَ، مَتَى، كَيْفَ')}) usually fall.</p>
  <h3>How the coach measures you</h3><p class="small">Everything runs in your browser. The recording is checked by speech recognition (Chrome / Edge, Arabic ar-SA): the coach compares what it heard with the target letter by letter, ignoring vowel marks, and gives tips for the letters that were off. For intonation it tracks your voice pitch every 10 ms and looks at the shape of the curve, not how high your voice is.</p>
  <p class="small muted">Automatic recognition is strict and sometimes wrong, and it is trained mostly on fluent speakers; use it as a guide, and trust real native clips most.</p></div>`;
