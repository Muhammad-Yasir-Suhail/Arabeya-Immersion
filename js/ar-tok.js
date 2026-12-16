// Arabic word splitter shared by the app and the data build (no browser APIs here).
// Each written word = optional prefixes (وَ "and", فَ "so", بِ "with", كَ "like", لِ "for", سَ "will", الْ "the")
// + a stem (any inflected form: كتبت → كَتَبَ) + an optional pronoun ending (ـه "his", ـها "her", ـي "my" …).
// The tokenizer returns one token per written word, with its dictionary form, its vowelled spelling and transliteration.
import { strip, normKey, translit, hasArabic, SUN, FATHA, KASRA, SUKUN, SHADDA, DAMMA, hasMarks } from './arabic.js';

export const POS_CLASS = { n: 'noun', a: 'adj', v: 'verb', b: 'adverb', j: 'particle', p: 'noun', u: 'noun', i: 'other', x: 'other', N: 'noun' };
// prefix chains, longest first: [letters, vowelled, transliteration, meaning, kind]  kind: c conj, p prep, a article, f future
const P = { و: ['وَ', 'wa', 'and', 'c'], ف: ['فَ', 'fa', 'so / then', 'c'], ب: ['بِ', 'bi', 'with / in / by', 'p'], ك: ['كَ', 'ka', 'like / as', 'p'], ل: ['لِ', 'li', 'for / to', 'p'], س: ['سَ', 'sa', 'will', 'f'], ال: ['الْ', 'al', 'the', 'a'] };
const CHAINS = [];
for (const c of ['', 'و', 'ف']) for (const p of ['', 'ب', 'ك', 'ل', 'س']) for (const a of ['', 'ال']) {
  if (p === 'س' && a) continue;
  CHAINS.push([c, p, a]);
}
// ل + ال is written لل (لِلْبَيْت "for the house")
const chainText = ([c, p, a]) => c + (p === 'ل' && a ? 'لل' : p + a);
CHAINS.sort((x, y) => chainText(y).length - chainText(x).length);
// pronoun endings: [letters, vowelled, transliteration, meaning]
export const SUFFIXES = [['هما', 'هُمَا', 'humā', 'their / them (two)'], ['كما', 'كُمَا', 'kumā', 'your / you (two)'], ['هم', 'هُمْ', 'hum', 'their / them'], ['هن', 'هُنَّ', 'hunna', 'their / them (women)'],
  ['كم', 'كُمْ', 'kum', 'your / you (pl.)'], ['كن', 'كُنَّ', 'kunna', 'your / you (women)'], ['ها', 'هَا', 'hā', 'her / it'], ['نا', 'نَا', 'nā', 'our / us'], ['ني', 'نِي', 'nī', 'me'], ['ه', 'هُ', 'hu', 'his / him / it'], ['ك', 'كَ', 'ka', 'your / you'], ['ي', 'ي', 'ī', 'my / me']];
export const ENDV = /[\u064c\u064d\u064f\u0650]+$/; // final case vowel / -un -in (fatha stays: kataba, shukran)
const isWordChar = c => /[ء-ٰٟٱـ]/.test(c);

/**
 * lex:   { key: entry | [entry, …] }  entry = [id, posCode, level, gloss, vowelled, translit]  (key = letters without vowel marks)
 * forms: { formKey: [lemmaId, vowelled form] | [[lemmaId, vowelled], …] }
 */
export function makeTokenizer(lex, forms = {}) {
  const byId = new Map(); const L = new Map();
  for (const [k, v] of Object.entries(lex)) { const list = Array.isArray(v[0]) ? v : [v]; L.set(k, list); for (const e of list) byId.set(e[0], [k, e]); }
  // alif-hamza variants (أ إ آ ا) are often written plainly: index the plain spelling too
  const alias = new Map(); // plain spelling → every key written with hamza forms (ان → أن, إن, آن)
  for (const k of L.keys()) { const n = normKey(k); if (n === k) continue; const a = alias.get(n) || []; a.push(k); alias.set(n, a); }
  const falias = new Map();
  for (const k of Object.keys(forms)) { const n = normKey(k); if (n !== k && !forms[n] && !falias.has(n)) falias.set(n, k); }
  const rank = e => (e[2] ? 7 - e[2] : 0) + (e[3] ? 0.3 : 0);
  /** dictionary candidates for a bare stem: [{ e: entry, voc }] best first */
  function stemHits(stem) {
    const out = [];
    if (L.has(stem)) for (const e of L.get(stem)) out.push({ e, voc: e[4] || stem, direct: 1 });
    if (!out.length) for (const k of alias.get(stem) || []) for (const e of L.get(k)) out.push({ e, voc: e[4] || k, direct: 0.5 });
    const fk = forms[stem] ? stem : falias.get(stem);
    if (fk) { let f = forms[fk]; if (!Array.isArray(f[0])) f = [f]; for (const [id, voc] of f) { const x = byId.get(id); if (x && !out.some(o => o.e === x[1])) out.push({ e: x[1], voc, direct: 0 }); } }
    return out.sort((a, b) => rank(b.e) + b.direct * 0.2 - rank(a.e) - a.direct * 0.2);
  }
  function analyse(word, all = null, noVerb = false) {
    const w = strip(word);
    let best = null;
    for (const ch of CHAINS) {
      const pre = chainText(ch); if (!w.startsWith(pre)) continue;
      for (const suf of [null, ...SUFFIXES]) {
        const s = suf ? suf[0] : '';
        if (!w.endsWith(s) || w.length - pre.length - s.length < 2) continue;
        if (ch[2] && suf) continue; // the article and a pronoun ending never go together
        const stem = w.slice(pre.length, w.length - s.length);
        const tries = [stem];
        if (suf) { if (stem.endsWith('ت')) tries.push(stem.slice(0, -1) + 'ة'); if (stem.endsWith('ي')) tries.push(stem.slice(0, -1) + 'ى'); if (stem.endsWith('ا')) tries.push(stem + 'ء'); }
        const nParts = (ch[0] ? 1 : 0) + (ch[1] ? 1 : 0) + (ch[2] ? 1 : 0) + (suf ? 1 : 0);
        for (const t of tries) for (const h of stemHits(t)) {
          const pos = h.e[1];
          if (ch[2] && !/[naNu]/.test(pos)) continue;          // ال only before nouns and adjectives
          if (ch[1] === 'س' && pos !== 'v') continue;           // سَ only before verbs
          if (noVerb && pos === 'v' && !ch[1]) continue;          // right after a preposition comes a noun (في عَمَل, not في عَمِلَ)
          if ((ch[1] === 'ب' || ch[1] === 'ك') && pos === 'v') continue; // بِ / كَ are not used before verbs
          if (suf && pos === 'j' && t.length < 2) continue;
          if (suf && pos === 'v' && suf[0] === 'ي') continue;      // verbs take -nī for "me", never -ī
          // how common the word is matters most; longer stems and fewer pieces break ties
          // a whole-word dictionary match beats "common word + ending" (شاي is tea, not شاء + ي); rebuilt stems (ا → اء) cost a little
          const lv = h.e[2], exact = !nParts && h.direct === 1 && lv && lv <= 3 ? 22 : 0, rebuilt = t !== stem ? 3 : 0;
          const score = rank(h.e) * 4 + t.length * 3 - nParts * 2 + h.direct * 6 + exact - rebuilt;
          const cand = { score, ch, suf, stem: t, hit: h };
          if (all) { const o = all.get(h.e[0]); if (!o || o.score < score) all.set(h.e[0], cand); }
          if (!best || score > best.score) best = cand;
        }
      }
    }
    return best;
  }
  function vowelled(a) {
    const [c, p, art] = a.ch; let v = '';
    if (c) v += P[c][0]; if (p) v += P[p][0];
    let stem = String(a.hit.voc).replace(ENDV, '');
    if (a.suf && stem.endsWith('ة')) stem = stem.slice(0, -1) + 'ت';
    if (a.suf && strip(stem).endsWith('ى') && !strip(a.stem).endsWith('ى')) stem = stem.replace(/ى$/, 'ي');
    if (art) {
      stem = stem.replace(/\u064b(?=[\u0651]?[اى]?$)/, FATHA);        // al-mustashfā, not al-mustashfan
      if (p === 'ل') v = v.replace(/لِ$/, '') + 'لِلْ'; else v += 'الْ';
      if (SUN.has(stem[0])) { v = v.replace(/ْ$/, ''); if (!stem.slice(1, 3).includes(SHADDA)) stem = stem[0] + SHADDA + stem.slice(1); }
    }
    let sv = a.suf ? a.suf[1] : '';
    if (a.suf && a.suf[0] === 'ي') { if (!/[اوىي]$/.test(strip(stem))) stem = stem.replace(/[\u064e\u064f\u0650\u0652]$/, ''); sv = (/[اوىي]$/.test(strip(stem)) ? '' : KASRA) + 'ي'; }  // عِنْدَ + ي → عِنْدِي
    if (a.suf && a.suf[0] === 'ه' && /[\u0650ي]$/.test(stem)) sv = 'هِ';
    return v + stem + sv;
  }
  // لِ / بِ with a pronoun ending: لَكَ "for you", بِهِ "with it", لِي "for me"
  const PP = { ل: ['لِ', 'li', 'for / to', { ي: 'لِي', ك: 'لَكَ', ه: 'لَهُ', ها: 'لَهَا', نا: 'لَنَا', كم: 'لَكُمْ', هم: 'لَهُمْ', هن: 'لَهُنَّ', هما: 'لَهُمَا', كما: 'لَكُمَا', كن: 'لَكُنَّ' }],
    ب: ['بِ', 'bi', 'with / in / by', { ي: 'بِي', ك: 'بِكَ', ه: 'بِهِ', ها: 'بِهَا', نا: 'بِنَا', كم: 'بِكُمْ', هم: 'بِهِمْ', هن: 'بِهِنَّ', هما: 'بِهِمَا', كما: 'بِكُمَا', كن: 'بِكُنَّ' }] };
  function prepPron(raw) {
    const m = /^([وف]?)([لب])(هما|كما|هم|هن|كم|كن|ها|نا|ه|ك|ي)$/.exec(strip(raw)); if (!m) return null;
    const [base, br, gl, table] = PP[m[2]]; const suf = SUFFIXES.find(x => x[0] === m[3]);
    const voc = (m[1] ? P[m[1]][0] : '') + table[m[3]];
    const parts = []; if (m[1]) parts.push([m[1], P[m[1]][1], P[m[1]][2]]);
    parts.push([base, br, gl, true], [suf[0], suf[2], suf[3]]);
    return { surface_form: raw, basic_form: base, reading: translit(voc), voc, pos: 'particle', gloss: `${gl} ${suf[3].split(' / ').pop()}`, level: 1, id: 0, k: 'j', parts, lemmaVoc: base };
  }
  // everyday words whose reading the analysis gets wrong (missing from the dictionary, or a rarer reading wins)
  const FIX = { 'فضلك': ['فَضْلِكَ', 'your kindness (min faḍlika = please)'], 'فضلكم': ['فَضْلِكُمْ', 'your kindness (pl.)'], 'سكر': ['سُكَّر', 'sugar'], 'بالسكر': ['بِالسُّكَّر', 'with sugar'],
    'شكرا': ['شُكْرًا', 'thank you'], 'عفوا': ['عَفْوًا', "you're welcome / excuse me"], 'أهلا': ['أَهْلًا', 'hello / welcome'], 'اهلا': ['أَهْلًا', 'hello / welcome'], 'سهلا': ['سَهْلًا', '(ahlan wa) sahlan: welcome'], 'وسهلا': ['وَسَهْلًا', 'and welcome'],
    'مرحبا': ['مَرْحَبًا', 'hello'], 'جدا': ['جِدًّا', 'very'], 'أيضا': ['أَيْضًا', 'also'], 'دائما': ['دَائِمًا', 'always'], 'أبدا': ['أَبَدًا', 'never'], 'غدا': ['غَدًا', 'tomorrow'], 'طبعا': ['طَبْعًا', 'of course'], 'حسنا': ['حَسَنًا', 'okay'], 'تقريبا': ['تَقْرِيبًا', 'about, nearly'], 'كثيرا': ['كَثِيرًا', 'a lot'], 'قليلا': ['قَلِيلًا', 'a little'], 'معا': ['مَعًا', 'together'], 'صباحا': ['صَبَاحًا', 'in the morning'], 'مساء': ['مَسَاءً', 'in the evening'], 'الآن': ['الْآنَ', 'now'], 'السلام': ['السَّلَامُ', 'peace'], 'عليكم': ['عَلَيْكُمْ', 'upon you'], 'شاء': ['شَاءَ', 'he willed (in shāʾa llāh)'], 'نعم': ['نَعَمْ', 'yes'], 'كن': ['كُنْ', 'be! (command)'], 'مشيا': ['مَشْيًا', 'on foot'], 'أبي': ['أَبِي', 'my father'], 'أمي': ['أُمِّي', 'my mother'], 'علي': ['عَلِيّ', 'Ali (name)'], 'أعد': ['أَعِدْ', 'repeat!'], 'آكل': ['آكُلُ', 'I eat'], 'نحن': ['نَحْنُ', 'we'], 'أم': ['أَمْ', 'or (in questions)'], 'أما': ['أَمَّا', 'as for'], 'التي': ['الَّتِي', 'who, which (f.)'], 'الذي': ['الَّذِي', 'who, which (m.)'], 'الذين': ['الَّذِينَ', 'who (pl.)'], 'حالك': ['حَالُكَ', 'your state (how are you?)'], 'لكي': ['لِكَيْ', 'so that'], 'كي': ['كَيْ', 'so that'], 'هو': ['هُوَ', 'he, it'], 'هي': ['هِيَ', 'she, it'], 'إني': ['إِنِّي', 'that I / indeed I'], 'أني': ['أَنِّي', 'that I'], 'لكن': ['لٰكِنْ', 'but'], 'وفي': ['وَفِي', 'and in'], 'وهو': ['وَهُوَ', 'and he'], 'وهي': ['وَهِيَ', 'and she'], 'وأنا': ['وَأَنَا', 'and I'], 'وأنت': ['وَأَنْتَ', 'and you'], 'ولكن': ['وَلٰكِنْ', 'but'], 'أقرأ': ['أَقْرَأُ', 'I read'], 'الواحدة': ['الْوَاحِدَة', 'one (o’clock)'], 'الحادية': ['الْحَادِيَةَ', 'eleventh (f.)'], 'قرب': ['قُرْبَ', 'near'], 'الله': ['اللّٰهُ', 'God'] };
  const PREPS = new Set(['في', 'من', 'الى', 'على', 'عن', 'مع', 'منذ', 'حتى', 'عند', 'لدى', 'بعد', 'قبل', 'تحت', 'فوق', 'امام', 'خلف', 'بين', 'حول', 'ثلاثة', 'أربعة', 'اربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'عدة', 'اي', 'نحو', 'دون', 'بدون', 'ضد', 'قرب', 'خلال', 'عبر', 'مثل', 'كل', 'بعض', 'غير', 'هذا', 'هذه', 'ذلك', 'تلك']);
  function tokenizeWord(raw, noVerb = false) {
    const fx = FIX[strip(raw)];
    if (!fx || hasMarks(raw)) { const pp = prepPron(raw); if (pp) return pp; }
    if (fx && !hasMarks(raw)) { const a0 = analyse(raw); return { surface_form: raw, basic_form: a0?.hit.e[4] || strip(raw), reading: translit(fx[0]), voc: fx[0], pos: a0 ? POS_CLASS[a0.hit.e[1]] || 'other' : 'other', gloss: fx[1], level: a0?.hit.e[2] || 1, id: a0?.hit.e[0] || 0, k: 'n', parts: [], lemmaVoc: a0?.hit.e[4] || fx[0] }; }
    const a = (noVerb && analyse(raw, null, true)) || analyse(raw);
    if (!a) return { surface_form: raw, basic_form: strip(raw), reading: translit(raw), voc: raw, pos: 'other', gloss: '', level: 0, id: 0, k: 'n', parts: [] };
    const e = a.hit.e; const voc = hasMarks(raw) ? raw : vowelled(a);
    const parts = []; const [c, p, art] = a.ch;
    if (c) parts.push([c, P[c][1], P[c][2]]); if (p) parts.push([p, P[p][1], P[p][2]]); if (art) parts.push(['ال', 'al', 'the']);
    parts.push([e[4], e[5] || translit(e[4]), e[3] || '', true]);
    if (a.suf) parts.push([a.suf[0], a.suf[2], a.suf[3]]);
    const fn = e[1] === 'j' && parts.length === 1;
    return { surface_form: raw, basic_form: e[4], reading: translit(voc), voc, pos: POS_CLASS[e[1]] || 'other', gloss: e[3] || '', level: e[2] || 0, id: e[0], k: fn ? 'j' : 'n', parts, lemmaVoc: e[4] };
  }
  function tokenize(text) {
    const out = []; const s = String(text); let prev = '';
    for (const m of s.matchAll(/[\u0621-\u065f\u0670\u0671\u0640]+|[A-Za-z0-9]+|\s+|[^\s\u0621-\u065f\u0670\u0671\u0640A-Za-z0-9]+/g)) {
      const t = m[0];
      if (isWordChar(t[0])) { out.push(tokenizeWord(t, PREPS.has(prev))); prev = normKey(t); continue; }
      if (!/^\s+$/.test(t)) prev = '';
      out.push({ surface_form: t, basic_form: t, reading: '', voc: t, pos: /^[A-Za-z0-9]/.test(t) ? 'latin' : 'punct', gloss: '', level: 0, id: 0, k: 'n', parts: [] });
    }
    return out;
  }
  const entry = id => byId.get(id)?.[1] || null;
  /** every reading of a written word, best first: [{ id, score }] (used to count word frequency fairly) */
  const candidates = word => { const m = new Map(); analyse(word, m); return [...m].map(([id, c]) => ({ id, score: c.score })).sort((x, y) => y.score - x.score); };
  last = { tokenize, analyse };
  return { tokenize, analyse, stemHits, entry, candidates };
}
let last = null;
/** Kept for the shared code: readings are made by tokenize() already */
export const tokenReadings = t => t;
/** "والكتاب" → "wa (and) + al (the) + kitāb (book)" */
export function endingGloss(word) {
  if (!last || !hasArabic(word)) return '';
  const t = last.tokenize(word).find(x => x.parts?.length);
  if (!t || t.parts.length < 2) return '';
  return t.parts.map(([w, r, g]) => `${r}${g ? ` (${g})` : ''}`).join(' + ');
}
