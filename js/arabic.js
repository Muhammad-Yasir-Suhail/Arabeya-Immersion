// Arabic script helpers shared by the app and the data build (no browser APIs here).
// Letters and their four shapes, vowel marks (harakat), transliteration of vocalized text,
// matching without vowel marks, and typing Arabic on an English keyboard.

// ---------- the alphabet ----------
// [letter, name, transliteration, sound, joins to the next letter?, sun letter?]
export const LETTERS = [
  ['ا', 'alif', 'ā / ʾ', 'Long "aa" as in "father"; at the start of a word it carries a hamza or a short vowel.', false, false],
  ['ب', 'bāʾ', 'b', 'b as in "bed".', true, false],
  ['ت', 'tāʾ', 't', 't as in "tea", tongue touching the back of the teeth.', true, true],
  ['ث', 'thāʾ', 'th', 'th as in "think".', true, true],
  ['ج', 'jīm', 'j', 'j as in "jam" (g as in "go" in Egypt).', true, false],
  ['ح', 'ḥāʾ', 'ḥ', 'A strong breathy h from deep in the throat, like breathing on glasses but tighter.', true, false],
  ['خ', 'khāʾ', 'kh', 'Rough sound at the back of the mouth, like "ch" in Scottish "loch".', true, false],
  ['د', 'dāl', 'd', 'd as in "door", tongue on the back of the teeth.', false, true],
  ['ذ', 'dhāl', 'dh', 'th as in "this".', false, true],
  ['ر', 'rāʾ', 'r', 'A rolled or tapped r, as in Spanish "pero".', false, true],
  ['ز', 'zāy', 'z', 'z as in "zoo".', false, true],
  ['س', 'sīn', 's', 's as in "sun".', true, true],
  ['ش', 'shīn', 'sh', 'sh as in "shop".', true, true],
  ['ص', 'ṣād', 'ṣ', 'A heavy (emphatic) s: tongue low and back, lips slightly rounded. Makes the next vowel sound darker.', true, true],
  ['ض', 'ḍād', 'ḍ', 'A heavy (emphatic) d. Arabic is called "the language of ḍād" because this sound is so special.', true, true],
  ['ط', 'ṭāʾ', 'ṭ', 'A heavy (emphatic) t.', true, true],
  ['ظ', 'ẓāʾ', 'ẓ', 'A heavy (emphatic) "th" as in "this".', true, true],
  ['ع', 'ʿayn', 'ʿ', 'A voiced squeeze in the middle of the throat. No English equivalent: say "aah" while tightening the throat.', true, false],
  ['غ', 'ghayn', 'gh', 'A gargled sound, like the French r in "Paris".', true, false],
  ['ف', 'fāʾ', 'f', 'f as in "fun".', true, false],
  ['ق', 'qāf', 'q', 'A k made further back, where the throat starts (uvula). Not the same as ك.', true, false],
  ['ك', 'kāf', 'k', 'k as in "kite".', true, false],
  ['ل', 'lām', 'l', 'l as in "lemon" (heavy only in the word Allah).', true, true],
  ['م', 'mīm', 'm', 'm as in "moon".', true, false],
  ['ن', 'nūn', 'n', 'n as in "noon".', true, true],
  ['ه', 'hāʾ', 'h', 'A light h as in "hat", also at the end of a word.', true, false],
  ['و', 'wāw', 'w / ū', 'w as in "wet", or long "oo" after a u-vowel.', false, false],
  ['ي', 'yāʾ', 'y / ī', 'y as in "yes", or long "ee" after an i-vowel.', true, false],
];
// extra letter shapes learners meet early
export const EXTRA = [
  ['ء', 'hamza', 'ʾ', 'A glottal stop: the catch in the middle of "uh-oh". Sits alone or on a carrier: أ إ ؤ ئ.', false],
  ['ة', 'tāʾ marbūṭa', 'a / at', 'The "tied t" at the end of most feminine words. Said "a" at a pause, "at" when the word is joined to the next one.', false],
  ['ى', 'alif maqṣūra', 'ā', 'A long "aa" written like ي without dots, only at the end of a word (على ʿalā).', false],
  ['لا', 'lām-alif', 'lā', 'ل followed by ا always joins into this special shape.', false],
  ['آ', 'alif madda', 'ʾā', 'Hamza + long ā written as one sign (آخر ʾākhir).', false],
];
export const SUN = new Set(LETTERS.filter(l => l[5]).map(l => l[0]));
export const NONJOIN = new Set([...LETTERS.filter(l => !l[4]).map(l => l[0]), 'ء', 'ة', 'ى', 'آ', 'أ', 'إ', 'ؤ', 'ٱ']);
const ZWJ = '‍';
/** The four shapes of a letter: [alone, start, middle, end] (letters that don't join to the left have only two) */
export const formsOf = c => NONJOIN.has(c) ? [c, c, ZWJ + c, ZWJ + c] : [c, c + ZWJ, ZWJ + c + ZWJ, ZWJ + c];
export const letterInfo = c => LETTERS.find(l => l[0] === c) || EXTRA.find(l => l[0] === c) || null;

// ---------- vowel marks ----------
export const FATHA = 'َ', DAMMA = 'ُ', KASRA = 'ِ', SUKUN = 'ْ', SHADDA = 'ّ';
export const FATHATAN = 'ً', DAMMATAN = 'ٌ', KASRATAN = 'ٍ', DAGGER = 'ٰ', TATWEEL = 'ـ';
export const HARAKAT = [
  [FATHA, 'fatḥa', 'a', 'A short "a" (a small stroke above): بَ ba'],
  [KASRA, 'kasra', 'i', 'A short "i" (a stroke below): بِ bi'],
  [DAMMA, 'ḍamma', 'u', 'A short "u" (a small wāw above): بُ bu'],
  [SUKUN, 'sukūn', '–', 'No vowel (a small circle): بْ b'],
  [SHADDA, 'shadda', 'double', 'The letter is doubled (a small w-shape): بّ bb'],
  [FATHATAN, 'tanwīn fatḥ', 'an', 'Ending "-an" (two strokes above), usually with an extra alif: كِتَابًا kitāban'],
  [KASRATAN, 'tanwīn kasr', 'in', 'Ending "-in" (two strokes below): كِتَابٍ kitābin'],
  [DAMMATAN, 'tanwīn ḍamm', 'un', 'Ending "-un": كِتَابٌ kitābun'],
];
export const MARKS_RE = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
export const AR_RE = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
export const hasArabic = s => AR_RE.test(String(s));
export const isArLetter = c => /[ء-يٱ]/.test(c);
/** Remove vowel marks and tatweel: كِتَابٌ → كتاب */
export const strip = s => String(s || '').normalize('NFC').replace(MARKS_RE, '');
/** Key for matching words written with or without hamza forms: أ إ آ ٱ → ا (vowel marks removed) */
export const normKey = s => strip(s).replace(/[أإآٱ]/g, 'ا');
/** Loose key for checking answers: also ى = ي and ة = ه, no spaces or punctuation */
export const looseKey = s => normKey(s).replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\s.,!?؟،؛:'"«»()\-–—…]/g, '');
export const hasMarks = s => /[ً-ْٰ]/.test(String(s));

// ---------- transliteration ----------
const CONS = { ء: 'ʾ', أ: 'ʾ', إ: 'ʾ', ؤ: 'ʾ', ئ: 'ʾ', ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'ḥ', خ: 'kh', د: 'd', ذ: 'dh', ر: 'r', ز: 'z', س: 's', ش: 'sh', ص: 'ṣ', ض: 'ḍ', ط: 'ṭ', ظ: 'ẓ',
  ع: 'ʿ', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w', ي: 'y', ة: 't', ى: 'y', ا: '', ٱ: '', آ: 'ʾ', پ: 'p', چ: 'ch', ڤ: 'v', گ: 'g' };
const VOW = { [FATHA]: 'a', [KASRA]: 'i', [DAMMA]: 'u', [FATHATAN]: 'an', [KASRATAN]: 'in', [DAMMATAN]: 'un', [DAGGER]: 'ā' };
/** Wiktionary transliteration → this app's learner spelling (ḏ → dh, š → sh, ʕ → ʿ …) */
export const fromWiktionary = r => String(r || '').replace(/ṯ/g, 'th').replace(/ḏ/g, 'dh').replace(/š/g, 'sh').replace(/ḡ/g, 'gh').replace(/[ḵx]/g, 'kh').replace(/ʔ/g, 'ʾ').replace(/ʕ/g, 'ʿ').replace(/ẗ/g, 't');

/**
 * Vocalized Arabic → transliteration, word by word: كِتَاب → kitāb, الشَّمْس → ash-shams, وَالْكِتَاب → wa-l-kitāb,
 * مَدْرَسَة → madrasa. Unvocalized letters get no short vowels (only ā ī ū from ا ي و), so give it vocalized text.
 */
export function translit(text) {
  return String(text).split(/(\s+)/).map(w => /\s/.test(w) || !hasArabic(w) ? w : translitWord(w)).join('')
    .replace(/[،؛؟]/g, m => ({ '،': ',', '؛': ';', '؟': '?' })[m]);
}
const isMark = c => c in VOW || c === SUKUN || c === SHADDA;
function translitWord(w) {
  w = w.normalize('NFC').replace(/\u0640/g, '');
  const bare = normKey(w);
  if (bare === 'الله') return 'allāh';
  if (bare === 'لله') return 'lillāh';
  const ch = [...w].filter(c => !/[\u060c\u061b\u061f.,!?]/.test(c)), tail = [...w].filter(c => /[\u060c\u061b\u061f.,!?]/.test(c)).join('');
  const vocal = hasMarks(w); let out = '', i = 0, last = '', lastPos = 0, skipShadda = false;
  const len = ch.filter(isArLetter).length;
  // و / ف "and", then بِ / كَ / لِ before the article
  // (only when an alif follows — وَالْكِتَاب, وَأَنَا, فَإِنَّ; in وَلَد, فَضْل the و / ف belongs to the word)
  const afterWF = ch.slice(ch[1] === FATHA ? 2 : 1).filter(c => !isMark(c)).join('');
  if ((ch[0] === 'و' || ch[0] === 'ف') && len >= 3 && /^[اأإآٱ]/.test(afterWF) && (ch[1] === FATHA || (!vocal && /^[وف](?:[بكل])?ال./.test(bare) && len > 4) || (!vocal && /^[وف][أإ]/.test(bare)))) { out = CONS[ch[0]] + 'a'; i = ch[1] === FATHA ? 2 : 1; }
  if ((ch[i] === 'ب' || ch[i] === 'ك') && (ch[i + 1] === KASRA || ch[i + 1] === FATHA || !vocal) && /^[اٱ]ل./.test(ch.slice(i + (ch[i + 1] === KASRA || ch[i + 1] === FATHA ? 2 : 1)).filter(c => !isMark(c)).join(''))) {
    out += (out ? '-' : '') + CONS[ch[i]] + (ch[i] === 'ب' ? 'i' : 'a'); i += ch[i + 1] === KASRA || ch[i + 1] === FATHA ? 2 : 1;
  }
  const art = j => { // j = index of the letter after ل
    if (ch[j] === SUKUN) j++;
    const c = ch[j]; const sun = SUN.has(c) && (ch.slice(j + 1, j + 3).includes(SHADDA) || !vocal);
    if (!sun) { out += 'l-'; return j; }
    out += CONS[c] + '-' + CONS[c]; last = CONS[c]; lastPos = out.length; skipShadda = true;
    return j + 1;
  };
  if ((ch[i] === 'ا' || ch[i] === 'ٱ') && ch[i + 1] === 'ل' && ch.length - i > 3) { out += out ? '-' : 'a'; i = art(i + 2); }
  else if (ch[i] === 'ل' && (ch[i + 1] === KASRA || !vocal) && ch[i + (ch[i + 1] === KASRA ? 2 : 1)] === 'ل' && ch.length - i > 4) { out += (out ? '-' : '') + 'li-'; i = art(i + (ch[i + 1] === KASRA ? 3 : 2)); }
  else if (out) out += '-';
  const start = i;
  for (; i < ch.length; i++) {
    const c = ch[i], n = ch[i + 1], end = !ch.slice(i + 1).some(isArLetter);
    if (c === SHADDA) { if (skipShadda) { skipShadda = false; continue; } if (last) out = out.slice(0, lastPos) + last + out.slice(lastPos); continue; } // NFC puts the vowel before the shadda
    if (c === DAGGER) { out = out.endsWith('a') ? out.slice(0, -1) + 'ā' : out + 'ā'; continue; }
    if (c === FATHATAN && out.endsWith('ā') && ch[i - 1] === 'ا') { out = out.slice(0, -1) + 'an'; continue; }
    if (c in VOW) { out += VOW[c]; continue; }
    if (c === SUKUN) continue;
    if (c === 'ا' || c === 'ٱ') {
      if (i === start) { if (!vocal || !isMark(n)) out += 'a'; continue; } // a bare alif at the start: its vowel mark gives the sound
      if (out.endsWith('an') && end && (ch[i - 1] === FATHATAN || ch[i - 2] === FATHATAN)) continue; // tanwīn carrier
      if (out.endsWith('a')) out = out.slice(0, -1) + 'ā'; else if (!out.endsWith('ā')) out += 'ā';
      continue;
    }
    if (c === 'ى') { if (out.endsWith('a')) out = out.slice(0, -1) + 'ā'; else if (!out.endsWith('ā') && !out.endsWith('an')) out += 'ā'; continue; }
    if (c === 'آ') { out += i === start ? 'ā' : 'ʾā'; last = ''; continue; }
    if ((c === 'أ' || c === 'إ') && i === start) { if (!vocal || !isMark(n)) out += c === 'إ' ? 'i' : 'a'; last = ''; continue; }
    if (c === 'ة') { if (isMark(n) && n !== SUKUN) { out += 't'; last = 't'; } else if (!out.endsWith('a') && !out.endsWith('ā')) out += 'a'; continue; }
    if (c === 'و' || c === 'ي') {
      const longV = c === 'و' ? 'u' : 'i';
      if (!isMark(n) && out.endsWith(longV) && vocal) { out = out.slice(0, -1) + (longV === 'u' ? 'ū' : 'ī'); continue; }
      if (!vocal && i > start && !/[aiuāīū-]$/.test(out) && !(n && /[اوي]/.test(n))) { out += longV === 'u' ? 'ū' : 'ī'; continue; }
    }
    if (c in CONS) { skipShadda = false; out += CONS[c]; last = CONS[c]; lastPos = out.length; continue; }
    out += c;
  }
  return out + tail;
}

// ---------- typing Arabic with English keys ----------
// Phonetic layout (default): letters by sound, Arabizi digits for throat letters, capitals for the heavy letters.
export const PHONETIC = { '@': 'ة', a: 'ا', b: 'ب', t: 'ت', j: 'ج', H: 'ح', '7': 'ح', '5': 'خ', d: 'د', r: 'ر', z: 'ز', s: 'س', S: 'ص', D: 'ض', T: 'ط', Z: 'ظ', '3': 'ع', '2': 'ء', "'": 'ء',
  g: 'غ', f: 'ف', q: 'ق', '8': 'ق', k: 'ك', l: 'ل', m: 'م', n: 'ن', h: 'ه', w: 'و', o: 'و', u: 'و', y: 'ي', i: 'ي', e: 'ي', p: 'ة', Y: 'ى', A: 'أ', I: 'إ', U: 'ؤ', E: 'ئ', '~': 'آ', '?': '؟', ',': '،', ';': '؛',
  c: 'ك', v: 'ف', x: 'كس', '6': 'ط', '9': 'ص' };
// two-key sounds: the first key's letter + h → one letter (sh → ش)
export const DIGRAPH = { سh: 'ش', تh: 'ث', دh: 'ذ', كh: 'خ', غh: 'غ', ظh: 'ظ', صh: 'ص' };
// Standard Arabic (101) keyboard, by key position
export const LAYOUT = { q: 'ض', w: 'ص', e: 'ث', r: 'ق', t: 'ف', y: 'غ', u: 'ع', i: 'ه', o: 'خ', p: 'ح', '[': 'ج', ']': 'د', a: 'ش', s: 'س', d: 'ي', f: 'ب', g: 'ل', h: 'ا', j: 'ت', k: 'ن', l: 'م',
  ';': 'ك', "'": 'ط', z: 'ئ', x: 'ء', c: 'ؤ', v: 'ر', b: 'لا', n: 'ى', m: 'ة', ',': 'و', '.': 'ز', '/': 'ظ', '`': 'ذ', H: 'أ', Y: 'إ', N: 'آ', Q: FATHA, W: FATHATAN, E: DAMMA, R: DAMMATAN, A: KASRA, S: KASRATAN, X: SUKUN, '~': SHADDA, '?': '؟' };
/** Convert typed English keys to Arabic, one key per letter as Arabic is written: 'mrHba' → 'مرحبا', 'shkra' → 'شكرا'.
 *  Short vowels are not written in Arabic, so they are not typed either (a i u give the long letters ا ي و).
 *  prev: the Arabic letter before the cursor, so 's' then 'h' still becomes ش. Returns prev + the new letters. */
export function keysToArabic(s, layout = 'phonetic', prev = '') {
  const map = layout === 'layout' ? LAYOUT : PHONETIC; let out = prev;
  const SHORT = { a: FATHA, i: KASRA, e: KASRA, u: DAMMA, o: DAMMA }, LONGV = { [FATHA]: 'ا', [KASRA]: 'ي', [DAMMA]: 'و' };
  for (const k of String(s)) {
    if (layout === 'layout') { out += map[k] ?? k; continue; }
    const last = out.slice(-1);
    if (k === 'h' && out && DIGRAPH[last + 'h']) { out = out.slice(0, -1) + DIGRAPH[last + 'h']; continue; }
    // short vowels become vowel marks; the same vowel twice becomes a long vowel letter (a → َ, aa → ا)
    if (SHORT[k]) {
      if (!last || !/[\u0621-\u064a\u064b-\u0652]/.test(last)) { out += 'ا'; continue; }
      if (last === SHORT[k]) { out = out.slice(0, -1) + LONGV[last]; continue; }
      if (/[\u064b-\u0650\u0652]/.test(last)) { out = out.slice(0, -1) + SHORT[k]; continue; }
      out += SHORT[k]; continue;
    }
    const ch = map[k] ?? k;
    if ((k === '2' || k === "'") && (!last || !/[\u0621-\u064a\u064b-\u0652]/.test(last))) { out += 'ا'; continue; } // hamza at the start of a word sits on alif
    if (ch === last && /[\u0621-\u064a]/.test(ch)) { out += SHADDA; continue; } // a doubled consonant gets shadda (rr → رّ)
    out += ch;
  }
  return out;
}
export const KEY_HELP = [['a  i  u', 'َ  ِ  ُ  (short vowels, optional)'], ['aa  ii  uu', 'ا  ي  و  (long vowels)'], ['b', 'ب'], ['t', 'ت'], ['th', 'ث'], ['j', 'ج'], ['H / 7', 'ح'], ['kh / 5', 'خ'], ['d', 'د'], ['dh', 'ذ'], ['r', 'ر'], ['z', 'ز'], ['s', 'س'], ['sh', 'ش'], ['S / 9', 'ص'], ['D', 'ض'], ['T / 6', 'ط'], ['Z', 'ظ'], ['3', 'ع'], ['gh', 'غ'], ['f', 'ف'], ['q', 'ق'], ['k', 'ك'], ['l', 'ل'], ['m', 'م'], ['n', 'ن'], ['h', 'ه'], ['w', 'و'], ['y', 'ي'], ['2 or \'', 'ء (أ at the start)'], ['@ or p', 'ة'], ['A  I  ~  Y', 'أ  إ  آ  ى'], ['double letter', 'shadda: rr → رّ']];

// ---------- pronunciation helpers ----------
export const EMPHATIC = new Set(['ص', 'ض', 'ط', 'ظ', 'ق']);
export const THROAT = new Set(['ح', 'خ', 'ع', 'غ', 'ه', 'ء', 'ق']);
/** Short notes on the sounds in a word that English speakers find hard (used by the Pronunciation Coach) */
export function soundNotes(word) {
  const w = strip(word); const notes = []; const seen = new Set();
  for (const c of w) {
    if (seen.has(c)) continue; seen.add(c);
    const L = letterInfo(c); if (!L) continue;
    if (EMPHATIC.has(c) || THROAT.has(c) || c === 'ر' || c === 'ث' || c === 'ذ') notes.push([c, L[1], L[3]]);
  }
  if (/[ّ]/.test(word)) notes.push(['ّ', 'shadda', 'A doubled letter: hold it a moment longer (مُدَرِّس mudarris).']);
  if (/[اوي]/.test(w) && hasMarks(word)) notes.push(['ā ī ū', 'long vowels', 'Long vowels last about twice as long as short ones: kataba (he wrote) vs kātaba (he wrote to someone).']);
  const art = w.match(/^(?:[وفبكل])?ال(.)/);
  if (art && SUN.has(art[1])) notes.push(['ال', 'sun letter', `The l of "al-" is not said before ${art[1]}: the ${art[1]} is doubled instead.`]);
  return notes;
}
