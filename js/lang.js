// Arabic text processing: word splitter (prefixes + stem + pronoun endings, js/ar-tok.js), vowel marks and
// transliteration over every word (js/arabic.js), typing Arabic on an English keyboard, Arabic text-to-speech and
// speech recognition. Exports keep the names the rest of the app uses (furiganaHtml = text with transliteration,
// toHira = normalise an answer…).
import { esc, fetchJSON } from './util.js';
import { kv } from './store.js';
import { hasArabic, isArLetter, strip, normKey, looseKey, translit, keysToArabic, PHONETIC, LAYOUT, DIGRAPH, LETTERS, EXTRA, HARAKAT, formsOf, letterInfo, soundNotes, hasMarks, SUN, KEY_HELP } from './arabic.js';
import { makeTokenizer, endingGloss } from './ar-tok.js';
export { hasArabic, isArLetter, strip, normKey, looseKey, translit, keysToArabic, LETTERS, EXTRA, HARAKAT, formsOf, letterInfo, soundNotes, hasMarks, SUN, KEY_HELP, endingGloss };
export const KEYBOARD = PHONETIC;

export const isArabic = s => hasArabic(s);
// names used by the shared code
export const hasKanji = s => hasArabic(s), isKanjiChar = isArLetter, isJapanese = isArabic, hasHan = hasKanji, hasHangul = hasArabic;
export const isKana = () => false;
/** Normalise an Arabic answer for comparison (vowel marks, hamza forms, ى/ي, ة/ه, spaces and punctuation ignored) */
export const toHira = s => looseKey(s).toLowerCase();
export const toKata = toHira;
export const toKana = s => String(s || '');
export const toRomaji = s => translit(String(s || ''));
export const romanize = toRomaji;
export const plain = s => String(s || '').toLowerCase();
export const tonesOf = () => [];
export const marksToNum = s => String(s || '');
export const numToMarks = s => String(s || '');
export const liveMarks = s => String(s || '');
export const toTrad = s => String(s);
export const script = () => 'arabic';

// ---------- typing Arabic with English keys ----------
const layout = () => kv('settings', {}).keyboard || 'phonetic';
/** Typing helper for Arabic answer boxes: English keys become Arabic letters as you type (Settings → Typing Arabic). */
export const bindIME = input => {
  if (!input || input.__ar) return input; input.__ar = true;
  input.setAttribute('dir', 'auto'); input.setAttribute('lang', 'ar');
  input.addEventListener('input', () => {
    const lay = layout(); if (lay === 'off') return;
    const v = input.value; if (!/[a-zA-Z0-9'~?;,`\[\].\/@]/.test(v)) return;
    const pos = input.selectionStart ?? v.length;
    const before = v.slice(0, pos), after = v.slice(pos);
    const keys = lay === 'layout' ? /([\u0600-\u06ff]?)([a-zA-Z;'`\[\],.\/~?]+)/g : /([\u0600-\u06ff]?)([a-zA-Z0-9'~?;,@]+)/g;
    // every run of English keys before the cursor (several at once when text is pasted or typed fast);
    // digits stay digits unless they follow a letter (3 → ع in "3arabi", but "2024" stays)
    const conv = before.replace(keys, (all, prev, k) => (lay !== 'layout' && /^[0-9]+$/.test(k) && !prev) ? all : keysToArabic(k, lay, prev));
    if (conv === before) return;
    const head = '', composed = conv;
    input.value = conv + after;
    const np = head.length + composed.length; try { input.setSelectionRange(np, np); } catch { }
  });
  return input;
};
export const unbindIME = () => { };

// ---------- word splitter ----------
let tk = null, lex = null, lexPromise = null;
export function loadTokenizer() {
  if (tk) return Promise.resolve(tk);
  if (!lexPromise) lexPromise = fetchJSON('data/lexicon.json').then(d => { lex = d.w; tk = makeTokenizer(d.w, d.f); return tk; });
  return lexPromise;
}
export const tokenizerReady = () => !!tk;
/** Words of a sentence: { surface_form, voc (with vowel marks), reading (transliteration), basic_form (dictionary form, vowelled), pos, gloss, level, parts } */
export function tokenize(text) {
  const s = String(text);
  if (!tk) return [{ surface_form: s, reading: translit(s), basic_form: s, voc: s, pos: '', parts: [] }];
  return tk.tokenize(s);
}
/** Transliteration of a sentence (vowels from the dictionary when the text has no vowel marks) */
export const readingOf = text => tk ? tk.tokenize(String(text)).map(t => t.reading || t.surface_form).join('').replace(/\s+/g, ' ').trim() : translit(String(text));
/** Text with the vowel marks filled in from the dictionary */
export const vowelize = text => tk ? tk.tokenize(String(text)).map(t => /^[\u0621-\u064a]/.test(t.surface_form) && !hasMarks(t.surface_form) ? t.voc : t.surface_form).join('') : String(text);
const entriesOf = k => { const v = lex?.[strip(k)]; return v ? (Array.isArray(v[0]) ? v : [v]) : []; };
const entryFor = w => { const es = entriesOf(w); return es.find(e => e[4] === w) || es.find(e => strip(e[4]) === strip(w)) || es[0]; };
/** Short English meaning of a word, for the word-by-word line */
export const glossOf = w => (entryFor(w)?.[3] || '').split(/[;(]/)[0].trim();
export const levelOfWord = w => entryFor(w)?.[2] || 0;

// ---------- transliteration over Arabic ----------
/** Arabic words carry their transliteration as one unit (letters join, so it can't be split per letter) */
export function alignFurigana(word, reading) { return hasArabic(word) ? [[word, reading || translit(word)]] : [[word, null]]; }
export function rubyHtml(word, reading) {
  if (!hasArabic(word)) return esc(word);
  return `<ruby>${esc(word)}<rt>${esc(reading || translit(word))}</rt></ruby>`;
}
// Anki-style bracket syntax: كِتَاب[kitāb] → ruby
export function bracketFurigana(s) { return String(s).replace(/ ?([^ >\[\]]+?)\[([^\]]+)\]/g, (m, base, rd) => rubyHtml(base, rd)); }
export const bracketKanji = s => String(s).replace(/ ?([^ >\[\]]+?)\[[^\]]+\]/g, '$1');
export const bracketKana = s => String(s).replace(/ ?([^ >\[\]]*?)\[([^\]]+)\]/g, (m, base, rd) => rd + ' ');

// "Hide transliteration for words I know": the set holds dictionary forms of known words (compared without vowel marks)
let knownWords = new Set();
export function setKnownKanji(s) { knownWords = new Set([...s].map(strip)); }
const furiMode = () => kv('settings', {}).furigana || 'always';
const vowelMode = () => kv('settings', {}).vowels || 'always';
const knows = (set, w) => set && (set.has(w) || set.has(strip(w)) || (set.__stripped ||= new Set([...set].map(strip))).has(strip(w)));

/** Arabic text → HTML: each word clickable, with vowel marks filled in and its transliteration above */
export function furiganaHtml(text, { clickable = true, mode = furiMode(), knownWords: kw = null } = {}) {
  if (!text) return '';
  const vm = vowelMode(); const out = [];
  for (const line of String(text).split(/(\n)/)) {
    if (line === '\n') { out.push('<br>'); continue; }
    if (!hasArabic(line)) { out.push(esc(line)); continue; }
    const parts = [];
    for (const t of tokenize(line)) {
      const s = t.surface_form;
      if (!/^[\u0621-\u065f\u0670\u0671\u0640]/.test(s)) { parts.push(esc(s)); continue; }
      const gram = t.k === 'j';
      const known = knows(knownWords, t.basic_form);
      const shown = vm === 'never' ? strip(s) : vm === 'known' && known ? s : (hasMarks(s) ? s : t.voc || s);
      const hide = mode === 'never' || (mode === 'known' && (known || gram));
      const inner = hide || !t.reading ? esc(shown) : `<ruby>${esc(shown)}<rt>${esc(t.reading)}</rt></ruby>`;
      if (clickable) {
        const unk = kw && /^(noun|verb|adj|adverb)$/.test(t.pos) && !knows(kw, t.basic_form) ? ' unknown' : '';
        parts.push(`<span class="tok${unk}${gram ? ' gram' : ''}" data-w="${esc(t.basic_form)}" data-s="${esc(s)}" data-r="${esc(t.reading)}"${t.gloss ? ` title="${esc(t.gloss)}"` : ''}>${inner}</span>`);
      } else parts.push(inner);
    }
    out.push(`<span class="ar-run" dir="rtl" lang="ar">${parts.join('')}</span>`);
  }
  return out.join('');
}
export function hideKnownRuby(root) {
  if (furiMode() !== 'known') return;
  for (const el of root.querySelectorAll('.tok')) if (knows(knownWords, el.dataset.w) || el.classList.contains('gram')) el.querySelectorAll('rt').forEach(r => r.remove());
}
/** Add transliteration to every .jp / .jph element in root (class names kept from the shared code) */
export async function furiganize(root) {
  const els = [...root.querySelectorAll('.jp:not([data-furi]), .jph:not([data-furi])')];
  if (!els.length) return;
  await loadTokenizer();
  for (const el of els) {
    el.dataset.furi = '1';
    if (el.classList.contains('jp')) { el.innerHTML = furiganaHtml(el.textContent, { clickable: !el.classList.contains('noclick') }); continue; }
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const nodes = [];
    while (walker.nextNode()) if (!walker.currentNode.parentElement.closest('ruby,rt')) nodes.push(walker.currentNode);
    for (const n of nodes) { if (!hasArabic(n.data)) continue; const span = document.createElement('span'); span.innerHTML = furiganaHtml(n.data); n.replaceWith(span); }
    // the highlighted part and the rest are separate runs: the element itself must be right-to-left so they stay in order
    if (hasArabic(el.textContent) && !el.hasAttribute('dir')) { el.setAttribute('dir', 'rtl'); el.setAttribute('lang', 'ar'); }
  }
}

// ---------- text-to-speech (Arabic) ----------
let voices = [];
function refreshVoices() { voices = speechSynthesis.getVoices().filter(v => /^ar/i.test(v.lang)); }
if ('speechSynthesis' in window) { refreshVoices(); speechSynthesis.onvoiceschanged = refreshVoices; }
export const jaVoices = () => voices;
export const arVoices = jaVoices;

// Online Arabic voice for devices without one installed
const online = { audio: null, run: 0, urls: new Map() };
export const usingOnlineVoice = () => !voices.length;
function chunks(text, max = 150) {
  const parts = text.match(/[^.!?\n؟،]+[.!?\n؟،]*/g) || [text]; const out = [];
  for (let p of parts) {
    p = p.trim(); if (!p) continue;
    while (p.length > max) { const cut = Math.max(p.lastIndexOf('،', max), p.lastIndexOf(' ', max)); const n = cut > 20 ? cut + 1 : max; out.push(p.slice(0, n)); p = p.slice(n); }
    const last = out[out.length - 1];
    if (last && last.length + p.length <= max) out[out.length - 1] = last + ' ' + p; else out.push(p);
  }
  return out;
}
async function onlineUrl(q) {
  if (online.urls.has(q)) return online.urls.get(q);
  let url;
  if (window.__nnFetch) {
    const r = await window.__nnFetch('https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&q=' + encodeURIComponent(q), { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error('voice ' + r.status);
    url = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'audio/mpeg' }));
  } else url = '/tts?q=' + encodeURIComponent(q);
  if (online.urls.size > 300) online.urls.delete(online.urls.keys().next().value);
  online.urls.set(q, url); return url;
}
function stopOnline() { online.run++; if (online.audio) { online.audio.pause(); online.audio = null; } }
async function speakOnline(text, rate, onend) {
  const run = ++online.run; const done = () => { if (run === online.run && onend) onend(); };
  const parts = chunks(text);
  for (let i = 0; i < parts.length; i++) {
    let url; try { url = await onlineUrl(parts[i]); if (i + 1 < parts.length) onlineUrl(parts[i + 1]).catch(() => { }); } catch { break; }
    if (run !== online.run) return;
    const a = online.audio = new Audio(url);
    a.playbackRate = Math.min(2, Math.max(0.5, rate || 1)); a.preservesPitch = true;
    const ok = await new Promise(res => { a.onended = () => res(true); a.onerror = () => res(false); a.play().catch(() => res(false)); });
    if (run !== online.run) return;
    if (!ok) { if (!speakOnline.warned) { speakOnline.warned = true; import('./util.js').then(m => m.toast('No Arabic voice: install one in Settings → Audio, or check the internet connection.')).catch(() => { }); } break; }
  }
  online.audio = null; done();
}
export function speak(text, { rate, onend, onboundary } = {}) {
  const clean = String(text).replace(/<[^>]+>/g, '').replace(/\[[^\]]*\]/g, '');
  const st = kv('settings', {});
  stopOnline();
  if ('speechSynthesis' in window) { speechSynthesis.cancel(); if (!voices.length) refreshVoices(); }
  if (!('speechSynthesis' in window) || !voices.length) { speakOnline(clean, rate ?? st.ttsRate ?? 0.9, onend); return null; }
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'ar-SA';
  const v = voices.find(v => v.name === st.voice) || voices.find(v => /Natural|Online/i.test(v.name)) || voices[0];
  if (v) { u.voice = v; u.lang = v.lang; }
  u.rate = rate ?? st.ttsRate ?? 0.9;
  if (onend) u.onend = onend;
  if (onboundary) u.onboundary = onboundary;
  speechSynthesis.speak(u);
  return u;
}
export const stopSpeaking = () => { stopOnline(); if ('speechSynthesis' in window) speechSynthesis.cancel(); };

// ---------- speech recognition ----------
export const canRecognize = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export function recognize({ onInterim } = {}) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return Promise.reject(new Error('Speech recognition is not supported in this browser. Use Chrome or Edge.'));
  return new Promise((res, rej) => {
    const r = new SR(); r.lang = 'ar-SA'; r.interimResults = true; r.maxAlternatives = 3;
    let final = '';
    r.onresult = e => { let interim = ''; for (const x of e.results) { if (x.isFinal) final = x[0].transcript; else interim += x[0].transcript; } onInterim?.(final || interim); };
    r.onerror = e => rej(new Error(e.error === 'not-allowed' ? 'Microphone permission denied' : e.error));
    r.onend = () => res(final);
    r.start();
    recognize.current = r;
  });
}
export const stopRecognize = () => recognize.current?.stop();

/** Compare two Arabic strings letter by letter (vowel marks, hamza forms and ى/ي, ة/ه ignored); 0..100 */
export function similarity(a, b) {
  const norm = s => looseKey(s);
  const x = norm(a), y = norm(b);
  if (!y) return 0;
  const d = lev(x, y);
  return Math.max(0, Math.round(100 * (1 - d / Math.max(x.length, y.length))));
}
function lev(a, b) {
  const m = a.length, n = b.length; const d = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= n; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } }
  return d[n];
}

// ---------- mic recording ----------
export async function recordAudio() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream); const parts = [];
  rec.ondataavailable = e => parts.push(e.data);
  rec.start();
  return { stop: () => new Promise(res => { rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); res(new Blob(parts, { type: rec.mimeType })); }; rec.stop(); }) };
}
