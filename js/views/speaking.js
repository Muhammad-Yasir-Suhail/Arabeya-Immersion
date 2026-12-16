// Speaking: shadowing with recording + speech recognition scoring, conversation prompts, pronunciation guide
import { LEVELS, lvName } from '../levels.js';
import { kv, setKv } from '../store.js';
import { esc, fetchJSON, sample, toast } from '../util.js';
import { speak, stopSpeaking, canRecognize, recognize, stopRecognize, similarity, furiganaHtml, loadTokenizer, recordAudio, readingOf } from '../lang.js';
import { CONVERSATIONS } from '../content/readings.js';
import { track } from '../main.js';
import { recordMiss, recordHit, logResult, missedWords } from '../mastery.js';

export async function render(view, params) {
  track('speaking');
  await loadTokenizer();
  const ex = await fetchJSON('data/examples.json');
  let tab = params.tab || 'shadow', level = kv('speakLevel', 1);
  const draw = () => {
    view.innerHTML = `<h1>Speaking</h1><p class="sub">Shadow native-speed sentences, record yourself, and get an automatic pronunciation score.${canRecognize() ? '' : ' <b>Speech recognition needs Chrome or Edge</b> — recording and playback still work.'}</p>
      <div class="tabs">${[['shadow', 'Shadowing'], ['conv', 'Conversation'], ['pron', 'Pronunciation guide']].map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${tab !== 'pron' ? `<div class="row" style="margin-bottom:14px">${LEVELS.map(l => `<button class="btn sm ${l === level ? 'on' : ''}" data-lv="${l}">${lvName(l)}</button>`).join('')}</div>` : ''}<div class="sbody"></div>`;
    const body = view.querySelector('.sbody');
    if (tab === 'shadow') shadow(body, ex.filter(e => e[4] === level && e[0].length <= (level <= 2 ? 12 : level <= 4 ? 20 : 30)));
    else if (tab === 'conv') conversation(body, CONVERSATIONS.filter(c => c.lv >= level));
    else body.innerHTML = pron;
  };
  draw();
  view.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; draw(); }
    const l = e.target.closest('[data-lv]'); if (l) { level = +l.dataset.lv; setKv('speakLevel', level); draw(); }
  });
  return () => { stopSpeaking(); stopRecognize(); };
}

function shadow(body, pool) {
  const next = () => {
    const e = sample(pool);
    body.innerHTML = `<div class="card" style="max-width:780px;margin:0 auto;text-align:center">
      <div class="sent-jp" data-sentence="${esc(e[0])}">${furiganaHtml(e[0])}</div><div class="muted">${esc(e[1])}</div>
      <div class="row" style="justify-content:center;margin:16px 0"><button class="btn" data-play>🔊 Native</button><button class="btn" data-slow>🐢 Slow</button><button class="btn primary" data-rec>🎤 Record &amp; check</button><button class="btn" data-mine-play disabled>▶ My voice</button><button class="btn" data-next>Next →</button></div>
      <div class="out"></div>
      <p class="small muted">Method: listen 2–3×, then speak <i>along with</i> the audio, then record yourself alone. Match rhythm and intonation, not just sounds.</p></div>`;
    speak(e[0]);
    let myAudio = null;
    body.querySelector('[data-play]').onclick = () => speak(e[0]);
    body.querySelector('[data-slow]').onclick = () => speak(e[0], { rate: 0.65 });
    body.querySelector('[data-next]').onclick = next;
    body.querySelector('[data-mine-play]').onclick = () => myAudio && new Audio(myAudio).play();
    body.querySelector('[data-rec]').onclick = async ev => {
      const b = ev.currentTarget; b.disabled = true; const out = body.querySelector('.out');
      out.innerHTML = '<span class="rec-dot"></span> Speak now…';
      let rec = null; try { rec = await recordAudio(); } catch { out.innerHTML = '<span class="bad">Microphone not available</span>'; }
      let text = '';
      if (canRecognize()) { try { text = await recognize({ onInterim: s => out.innerHTML = `<span class="rec-dot"></span> ${esc(s)}` }); } catch (err) { out.innerHTML = `<span class="bad">${esc(err.message)}</span>`; } }
      else await new Promise(r => setTimeout(r, Math.max(2500, e[0].length * 250)));
      if (rec) { const blob = await rec.stop(); myAudio = URL.createObjectURL(blob); body.querySelector('[data-mine-play]').disabled = false; }
      b.disabled = false;
      if (!canRecognize()) { out.innerHTML = 'Recorded. Compare your voice with the native audio.'; return; }
      const score = similarity(text, e[0]); logResult('speaking', score); missedWords(e[0], text).forEach(w => recordMiss('word', w, { source: 'shadowing', context: e[0] }));
      out.innerHTML = `<div class="score-ring ${score >= 85 ? 'ok' : score >= 60 ? '' : 'bad'}">${score}%</div><div>Recognized: <span class="jpf">${esc(text || '(nothing)')}</span></div><div class="small muted jpf">Target: ${esc(readingOf(e[0]))}</div>`;
    };
  };
  next();
}

function conversation(body, pool) {
  let i = 0; const list = [...pool].sort(() => Math.random() - .5);
  const next = () => {
    const c = list[i++ % list.length];
    body.innerHTML = `<div class="card" style="max-width:780px;margin:0 auto"><div class="hint-line">Answer out loud in Arabic</div>
      <div class="row"><button class="audio-btn big" data-q>🔊</button><div><div class="sent-jp" data-sentence="${esc(c.q)}">${furiganaHtml(c.q)}</div><details><summary class="small muted">English</summary>${esc(c.en)}</details></div></div>
      <div class="row" style="margin:14px 0"><button class="btn primary" data-ans>🎤 Answer</button><button class="btn" data-model>Show model answers</button><button class="btn" data-next>Next question →</button></div>
      <div class="out"></div><div class="model hidden"><h3>Model answers</h3>${c.a.map(a => `<div style="margin:6px 0" data-sentence="${esc(a)}"><span class="jpf" style="font-size:18px">${furiganaHtml(a)}</span> <button class="audio-btn" data-tts="${esc(a)}">🔊</button></div>`).join('')}</div></div>`;
    speak(c.q);
    body.querySelector('[data-q]').onclick = () => speak(c.q);
    body.querySelector('[data-next]').onclick = next;
    body.querySelector('[data-model]').onclick = () => body.querySelector('.model').classList.remove('hidden');
    body.querySelector('[data-ans]').onclick = async () => {
      const out = body.querySelector('.out');
      if (!canRecognize()) { toast('Speech recognition needs Chrome or Edge'); return; }
      out.innerHTML = '<span class="rec-dot"></span> Listening…';
      try {
        const t = await recognize({ onInterim: s => out.innerHTML = `<span class="rec-dot"></span> ${esc(s)}` });
        out.innerHTML = t ? `<div class="notice">You said: <span class="jpf" style="font-size:18px" data-sentence="${esc(t)}">${furiganaHtml(t)}</span> <button class="audio-btn" data-tts="${esc(t)}">🔊</button><div class="small muted">Compare with the model answers. If the transcript matches what you meant, your pronunciation was understood.</div></div>` : 'Nothing recognized — try again.';
      } catch (err) { out.innerHTML = `<span class="bad">${esc(err.message)}</span>`; }
    };
  };
  next();
}

const pron = `<div class="card"><h3>Arabic pronunciation essentials</h3>
  <h3>1. The heavy (emphatic) letters</h3><p>ص ض ط ظ are the "heavy" partners of س د ت ذ. Pull the back of your tongue down and back, as if saying "aw": the vowels next to them darken. <span class="ar-run" dir="rtl" lang="ar">سَيْف</span> (sword) vs <span class="ar-run" dir="rtl" lang="ar">صَيْف</span> (summer), <span class="ar-run" dir="rtl" lang="ar">تِين</span> (figs) vs <span class="ar-run" dir="rtl" lang="ar">طِين</span> (mud). Practise in <a href="#/kana?t=sounds">Alphabet → Sounds</a> and the <a href="#/accent?tab=emphatic">Pronunciation coach</a>.</p>
  <h3>2. The throat letters</h3><p>ح is a strong, whispered h from a tight throat (not ه, a plain h). خ is the ch of Scottish "loch", غ its voiced partner (like a French r). ع is a squeeze in the throat with voice: <span class="ar-run" dir="rtl" lang="ar">عَرَبِيّ</span> ʿarabiyy. ق is a k said far back, at the uvula: <span class="ar-run" dir="rtl" lang="ar">قَلْب</span> (heart) vs <span class="ar-run" dir="rtl" lang="ar">كَلْب</span> (dog).</p>
  <h3>3. Hamza</h3><p>ء is a glottal stop, the catch in "uh-oh". It is a real consonant: <span class="ar-run" dir="rtl" lang="ar">سَأَلَ</span> sa-ʾa-la (he asked).</p>
  <h3>4. Long and short vowels</h3><p>Arabic has three vowels (a, i, u), short or long. Length changes the meaning: <span class="ar-run" dir="rtl" lang="ar">جَمَل</span> jamal (camel) vs <span class="ar-run" dir="rtl" lang="ar">جَمَال</span> jamāl (beauty). Hold long vowels about twice as long.</p>
  <h3>5. Doubled consonants (shadda)</h3><p>ّ doubles a consonant: hold it a moment longer. <span class="ar-run" dir="rtl" lang="ar">دَرَسَ</span> darasa (he studied) vs <span class="ar-run" dir="rtl" lang="ar">دَرَّسَ</span> darrasa (he taught).</p>
  <h3>6. The article and the sun letters</h3><p>Before the 14 sun letters (ت ث د ذ ر ز س ش ص ض ط ظ ل ن) the l of ال is not said; the next letter doubles instead: <span class="ar-run" dir="rtl" lang="ar">الشَّمْس</span> ash-shams, but <span class="ar-run" dir="rtl" lang="ar">الْقَمَر</span> al-qamar.</p>
  <h3>7. Linking</h3><p>The a of ال (and other "helping" alifs) drops after a vowel: <span class="ar-run" dir="rtl" lang="ar">فِي الْبَيْت</span> fil-bayt, <span class="ar-run" dir="rtl" lang="ar">بِسْمِ اللّٰه</span> bismillāh.</p>
  <h3>8. Stress and melody</h3><p>Stress falls on a long vowel near the end (kiTAAB) or on the third syllable from the end (MAD-ra-sa). Statements fall at the end; a yes/no question rises: <span class="ar-run" dir="rtl" lang="ar">هَلْ أَنْتَ طَالِب؟</span> The Pronunciation coach checks this too.</p></div>`;
