// Converts tools/raw/* into compact JSON under data/. Run after fetch-data.py and parse-kaikki.mjs:
//   node --max-old-space-size=6000 tools/build-data.mjs
// Sources: Wiktionary (via kaikki.org, CC BY-SA 4.0), Tatoeba (CC BY 2.0 FR), FrequencyWords ar_50k (CC BY-SA 4.0).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { strip, normKey, translit, fromWiktionary } from '../js/arabic.js';
import { makeTokenizer, ENDV } from '../js/ar-tok.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const raw = p => path.join(root, 'tools', 'raw', p);
const out = path.join(root, 'data');
mkdirSync(out, { recursive: true });
const write = (f, o) => { const s = JSON.stringify(o); writeFileSync(path.join(out, f), s); console.log(f, (s.length / 1e6).toFixed(2) + 'MB'); };
const nfc = s => String(s || '').normalize('NFC');
const clean = v => nfc(v).replace(ENDV, '');
const POSNAME = { n: 'noun', v: 'verb', a: 'adjective', b: 'adverb', j: 'particle', p: 'pronoun', u: 'numeral', i: 'interjection', x: 'phrase', N: 'name' };
const PRI = { j: 6, p: 5, v: 4, n: 3, a: 3, b: 3, u: 3, i: 2, x: 1, N: 0 };

const W = JSON.parse(readFileSync(raw('wikt.json'), 'utf8'));
// a few headwords carry page text ("قَبْلَ Audio:", "IV"): keep only the Arabic
const arOnly = x => nfc(x).match(/[\u0600-\u06ff]+/)?.[0] || ''; // first Arabic word
for (const e of W) { e.v = arOnly(e.v) || e.w; for (const f of e.f) f[0] = arOnly(f[0]); e.pl = (e.pl || []).map(arOnly).filter(Boolean); }
// ---------- lemmas ----------
const isLemma = e => e.s.length && !/^(alternative|obsolete|misspelling|archaic|nonstandard|abbreviation)/i.test(e.s[0][0]) && !/^[ء-ي]$/.test(e.w);
const goodGloss = g => !/^(verbal noun|plural of|feminine of|alternative form|active participle|passive participle|elative|form-[ivx]+|dual of|singulative|collective)/i.test(g);
const byKey = new Map();
W.forEach((e, i) => { e.id = i + 1; if (!isLemma(e) || /\s/.test(e.w)) return; const l = byKey.get(e.w) || []; l.push(e); byKey.set(e.w, l); });
const score = e => (PRI[e.p] || 0) * 2 + Math.min(8, e.s.length) + (goodGloss(e.s[0][0]) ? 6 : 0) + (e.root ? 1 : 0) + (e.f.length ? 1 : 0);
for (const l of byKey.values()) l.sort((a, b) => score(b) - score(a));
// rare readings that would hide the everyday word with the same letters (دِرْس "threshing" next to دَرْس "lesson")
const DROP = new Set(['دِرْس', 'أَمِيَ', 'عَلِيَ', 'أَمَّى', 'مَكُنَ', 'لَهَا', 'أَيْدَى', 'لَكَمَ', 'عَنِيَ', 'قَوَّلَ', 'أَنَى', 'هَوِيَ', 'تُرَى', 'كَبِيرَة', 'صَغِيرَة', 'لَنَا', 'بِمَا', 'تَفَهَّمَ', 'حَيَّا', 'هِيَهْ', 'أَيَّضَ', 'مَاهَ', 'عَنْدَم']);
const DROPN = new Set([...DROP].map(nfc));
for (const [k, l] of [...byKey]) { const f = l.filter(e => !DROPN.has(nfc(e.v).replace(ENDV, ''))); if (!f.length) byKey.delete(k); else if (f.length !== l.length) byKey.set(k, f); }

// usual meanings of the most common words (Wiktionary lists the oldest sense first: دَرَسَ "to efface" before "to study")
const GLOSS = { واحد: 'one', عشرة: 'ten', أكثر: 'more, most', أقل: 'less, fewer', لحم: 'meat', سكر: 'sugar', ملح: 'salt', قلب: 'heart', قطة: 'cat', عربية: 'Arabic (language); Arab (f.)', إنجليزية: 'English (language)', فرنسية: 'French (language)', فتاة: 'girl, young woman', لغة: 'language', صباح: 'morning', عالم: 'world', علاقة: 'relationship',
  يد: 'hand', جد: 'grandfather; serious', نفس: 'self; same', كم: 'how many, how much', كن: 'be! (command)', أوه: 'oh', عشاء: 'dinner', زوج: 'husband; pair', قانون: 'law', مدرس: 'teacher', نساء: 'women', تعال: 'come! (command)',
  صلى: 'to pray', بنى: 'to build', خسر: 'to lose', ملك: 'king; to own', رفاق: 'friends, companions', شعر: 'to feel; hair', حب: 'love', حق: 'right; truth', وجه: 'face', عام: 'year; general, public', حياة: 'life', قط: 'cat; never',
  كلب: 'dog', صوت: 'voice, sound', نوع: 'kind, type', عيد: 'holiday, festival', أمل: 'hope', ألم: 'pain', خطأ: 'mistake', سبب: 'reason, cause', مر: 'to pass, to go by', أجل: 'yes, indeed; for (the sake of)', قدم: 'foot; to present', أهلا: 'welcome, hi', من: 'from, of', أن: 'that, to (+ verb)', هل: '(question word: yes or no?)', إن: 'indeed; that', لقد: '(has) already, indeed', ليس: 'is not', يا: 'O, hey (calling someone)', ما: 'what; not',
  قد: 'already; may', لم: 'did not', لن: 'will not', كيف: 'how', لا: 'no; not', في: 'in, at', على: 'on, at', إلى: 'to, towards', عن: 'about, from', مع: 'with', هذا: 'this (m.)', هذه: 'this (f.)', ذلك: 'that (m.)', تلك: 'that (f.)',
  كان: 'was, to be', أراد: 'to want', قال: 'to say', ذهب: 'to go', درس: 'to study', طالب: 'student', عمل: 'to work; work', علم: 'to know; science', بيت: 'house, home', يوم: 'day', غدا: 'tomorrow', أمس: 'yesterday', الآن: 'now',
  أيضا: 'also, too', جدا: 'very', كثيرا: 'a lot, much', قليلا: 'a little', شكرا: 'thank you', نعم: 'yes', عفوا: "you're welcome; excuse me", مرحبا: 'hello, welcome', سلام: 'peace; hello', حسنا: 'okay, fine', لكن: 'but', أو: 'or', ثم: 'then',
  حتى: 'until; even', إذا: 'if, when', عند: 'at, with (someone has)', عندما: 'when', لأن: 'because', أين: 'where', متى: 'when?', لماذا: 'why', ماذا: 'what', من_: 'who', كل: 'every, all', بعض: 'some', شيء: 'thing, something', أحد: 'someone, one',
  رجل: 'man', امرأة: 'woman', ولد: 'boy, child', بنت: 'girl, daughter', أب: 'father', أم: 'mother', أخ: 'brother', أخت: 'sister', صديق: 'friend', ماء: 'water', طعام: 'food', أكل: 'to eat', شرب: 'to drink', نام: 'to sleep', رأى: 'to see',
  عرف: 'to know', فهم: 'to understand', كتب: 'to write', قرأ: 'to read', سمع: 'to hear, to listen', تكلم: 'to speak, to talk', جاء: 'to come', خرج: 'to go out', دخل: 'to enter', أحب: 'to love, to like', استطاع: 'to be able to, can', وجد: 'to find',
  أعطى: 'to give', أخذ: 'to take', فعل: 'to do', جلس: 'to sit', وقف: 'to stand, to stop', سأل: 'to ask', أجاب: 'to answer', انتظر: 'to wait', بدأ: 'to begin', ساعد: 'to help', لعب: 'to play', عاد: 'to return', حاول: 'to try', يجب: 'must, it is necessary',
  اسم: 'name', سنة: 'year', وقت: 'time', ساعة: 'hour; clock, watch', مدينة: 'city', بلد: 'country', طريق: 'road, way', سيارة: 'car', باب: 'door', غرفة: 'room', كتاب: 'book', مدرسة: 'school', جامعة: 'university', عمل_: 'work, job', مال: 'money',
  كبير: 'big; old (person)', صغير: 'small, young', جديد: 'new', قديم: 'old', جميل: 'beautiful', جيد: 'good', سيء: 'bad', طويل: 'long, tall', قصير: 'short', سعيد: 'happy', مريض: 'ill, sick; patient', أول: 'first', آخر: 'other; last', حسن: 'good, fine',
  هنا: 'here', هناك: 'there', الذي: 'who, which (m.)', التي: 'who, which (f.)', أنا: 'I', أنت: 'you (m.)', أنتِ: 'you (f.)', هو: 'he, it', هي: 'she, it', نحن: 'we', هم: 'they', أنتم: 'you (pl.)', لدى: 'at, with (someone has)', بين: 'between',
  قبل: 'before', بعد: 'after', تحت: 'under', فوق: 'above, over', أمام: 'in front of', خلف: 'behind', داخل: 'inside', خارج: 'outside', مثل: 'like, such as', غير: 'other than, not', فقط: 'only', دائما: 'always', أبدا: 'never', ربما: 'maybe' };
const senseOf = new Map(); // entry id → chosen sense index
const gloss = e => {
  if (GLOSS[e.w] && byKey.get(e.w)?.[0] === e) return GLOSS[e.w];
  const s = e.s[senseOf.get(e.id) ?? e.s.findIndex(x => goodGloss(x[0]))] || e.s[0];
  return s[0].replace(/\s*\([^)]*\)/g, '').replace(/^to be /, 'be ').split(/[;,]\s*/).slice(0, 3).join(', ').replace(/\.$/, '').slice(0, 70);
};
const romOf = e => fromWiktionary(e.r) || translit(e.v);
// words whose everyday sense is not Wiktionary's first entry for that spelling
const PREFER = { أكثر: 'أَكْثَر', أكبر: 'أَكْبَر', أفضل: 'أَفْضَل', أسرع: 'أَسْرَع', أصغر: 'أَصْغَر', أحسن: 'أَحْسَن', أجمل: 'أَجْمَل', أهم: 'أَهَمّ', أقرب: 'أَقْرَب', أبعد: 'أَبْعَد', لحم: 'لَحْم', سكر: 'سُكَّر', ملح: 'مِلْح', قلب: 'قَلْب', أقل: 'أَقَلّ', عشرة: 'عَشَرَة', واحد: 'وَاحِد', قطة: 'قِطَّة', نفس: 'نَفْس', كم: 'كَمْ', تعال: 'تَعَالَ', قط: 'قِطّ', أحد: 'أَحَد', أب: 'أَب', أم: 'أُمّ', وقت: 'وَقْت', مال: 'مَال', أول: 'أَوَّل', خلف: 'خَلْفَ', داخل: 'دَاخِلَ', فقط: 'فَقَطْ', يوم: 'يَوْم',
  كلب: 'كَلْب', صوت: 'صَوْت', نوع: 'نَوْع', عيد: 'عِيد', حب: 'حُبّ', أمل: 'أَمَل', حق: 'حَقّ', ألم: 'أَلَم', خطأ: 'خَطَأ', سبب: 'سَبَب', وجه: 'وَجْه', مدرس: 'مُدَرِّس', عام: 'عَام', مر: 'مَرَّ', صلى: 'صَلَّى', بنى: 'بَنَى', رجل: 'رَجُل', ملك: 'مَلِك', يد: 'يَد', كيف: 'كَيْفَ', غدا: 'غَدًا', عمل: 'عَمِلَ', علم: 'عَلِمَ', حسن: 'حَسَن', درس: 'دَرَسَ', كتب: 'كَتَبَ', ولد: 'وَلَد', بعد: 'بَعْدَ', قبل: 'قَبْلَ', عند: 'عِنْدَ', مثل: 'مِثْل', بين: 'بَيْنَ', سنة: 'سَنَة', من: 'مِنْ', أن: 'أَنْ', إن: 'إِنَّ' };
for (const [k, v] of Object.entries(PREFER)) { const l = byKey.get(k); const e = l?.find(x => nfc(x.v).replace(ENDV, '') === nfc(v).replace(ENDV, '')); if (e) { l.splice(l.indexOf(e), 1); l.unshift(e); } }
const FIX = { في: 'j', من: 'j', على: 'j', إلى: 'j', عن: 'j', مع: 'j', أن: 'j', إن: 'j', لا: 'j', ما: 'p', هذا: 'p', هذه: 'p', هو: 'p', هي: 'p', أنا: 'p', أنت: 'p', نحن: 'p', هم: 'p', كان: 'v', قال: 'v', لم: 'j', لن: 'j', قد: 'j', هل: 'j', كل: 'n', ثم: 'j', أو: 'j', لكن: 'j', إذا: 'j', الذي: 'p', التي: 'p', ذلك: 'p', تلك: 'p', هنا: 'b', هناك: 'b', الآن: 'b', جدا: 'b', أيضا: 'b', نعم: 'i', شكرا: 'i' };
for (const [k, p] of Object.entries(FIX)) { const l = byKey.get(k); const e = l?.find(x => x.p === p); if (e && l[0] !== e && !PREFER[k]) { l.splice(l.indexOf(e), 1); l.unshift(e); } }

const levelById = new Map();
const entryRow = e => [e.id, e.p, levelById.get(e.id) || 0, gloss(e), clean(e.v), romOf(e)];
const buildLex = (keep = () => true) => {
  const lex = {};
  for (const [k, l] of byKey) { const rows = l.filter(e => e.p !== 'N').slice(0, 4).filter(keep).map(entryRow); if (rows.length) lex[k] = rows.length === 1 ? rows[0] : rows; }
  return lex;
};
let lex = buildLex();
const idByVoc = new Map(); for (const l of byKey.values()) for (const e of l) { const v = nfc(e.v).replace(ENDV, ''); if (!idByVoc.has(v)) idByVoc.set(v, e.id); }
const eById0 = new Map(W.map(e => [e.id, e]));

// ---------- inflected forms: formKey → [[lemma id, vowelled]] ----------
const allForms = new Map();
const addForm = (fk, id, voc, desc = '') => {
  const e = eById0.get(id); if (!e || !fk || fk === e.w || /\s/.test(fk) || fk.startsWith('ال') || /passive/.test(desc)) return;
  const a = allForms.get(fk) || []; if (a.some(x => x[0] === id) || a.length >= 3) return; a.push([id, clean(voc)]); allForms.set(fk, a);
};
for (const [fk, voc, , lemmaVoc, desc] of JSON.parse(readFileSync(raw('wikt-forms.json'), 'utf8'))) { const id = idByVoc.get(nfc(lemmaVoc).replace(ENDV, '')); if (id) addForm(fk, id, voc, desc); }
for (const l of byKey.values()) for (const e of l) for (const [f, tags] of e.f) if (!/definite|construct/.test(tags) || /indefinite/.test(tags)) addForm(strip(f), e.id, f, tags);
for (const e of W) for (const [lemma, tags] of e.fo || []) { const id = idByVoc.get(nfc(lemma).replace(ENDV, '')); if (id) addForm(e.w, id, e.v, tags); }
const formsObj = keep => { const o = {}; for (const [k, a] of allForms) { const b = a.filter(([id]) => keep(id)); if (b.length) o[k] = b.length === 1 ? b[0] : b; } return o; };
console.log('lemma keys', byKey.size, 'forms', allForms.size);

// ---------- frequency (subtitles word list + Tatoeba), counted twice: the second count uses the first levels ----------
const tsv = f => readFileSync(raw('tatoeba/' + f), 'utf8').split('\n').filter(Boolean).map(l => l.split('\t'));
const ar = new Map(tsv('ara_sentences.tsv').map(([id, , t]) => [id, t?.trim()]));
const subs = readFileSync(raw('ar_50k.txt'), 'utf8').split('\n').map(l => l.trim().split(' ')).filter(([w]) => w && /[ء-ي]/.test(w));
const CUT = [600, 1500, 3000, 5000, 7500, 10000];
// Tatoeba's favourite names, written like ordinary words (سامي Sami = سَامِيّ "Semitic", ليلى Layla, توم Tom …)
const NAMES = new Set(['سامي', 'ليلى', 'علي', 'جون', 'ماري', 'توم', 'زير', 'مريم', 'أحمد', 'محمد', 'فاضل', 'دان', 'ياني', 'سكورا', 'بيه', 'زيري', 'لاط',
  // verbs that only look common because a frequent form of another word is spelled the same (أذهب "I go" ≠ أَذْهَبَ "to make go")
  'سام', 'وفى', 'باه', 'ودى', 'سما', 'ماع', 'راءى', 'أذهب', 'أعرف', 'أوجد', 'ودع', 'أسمع', 'أفهم', 'أعمل', 'تفعل', 'تعمل', 'تقول', 'تكون', 'أود', 'هوى', 'وهن', 'شكال', 'آلة', 'لبب', 'لهى', 'شيأ']);
const noise = new Set(); // words whose meaning never shows up in the English of their sentences (names written like words: سامي Sami)
let tk, freq = new Map();
const badGloss = e => NAMES.has(e.w) || (e.w.length <= 2 && !/[jpi]/.test(e.p) && !GLOSS[e.w] && !['أب', 'أخ', 'أم', 'يد', 'دم', 'جو', 'ابن', 'فم'].includes(e.w)) || /^(letter|the letter|name of the letter|abbreviation|initialism)/i.test(e.s[0][0]) || /\b(fuck|shit|cunt|dick|whore|bitch|penis|vagina|copulat|carnal|sexual intercourse|testicle)/i.test(e.s.map(x => x[0]).join(' '));
// A written word can be several words (أعرف: "I know" from عَرَفَ, or the adjective أَعْرَف). Its count is shared among its
// readings in proportion to how common each word already is, repeated a few times (the first time: shared equally).
const sentToks = [...ar.values()];
// before anything is counted: the usual entry for a spelling first (the order of byKey), its homographs much less
const posIn = new Map(); for (const l of byKey.values()) l.forEach((e, i) => posIn.set(e.id, i));
const prior = id => 1 / (1 + 6 * (posIn.get(id) ?? 3));
// one entry per spelling in the levels, unless a homograph is really common too (عَلِمَ "to know" and عِلْم "science")
const rankIds = () => {
  const ok = [...freq.keys()].filter(id => { const e = eById0.get(id); return e && e.p !== 'N' && !badGloss(e) && !noise.has(id); }).sort((a, b) => freq.get(b) - freq.get(a));
  const topOf = new Map(); const out = [];
  for (const id of ok) { const k = eById0.get(id).w; const t = topOf.get(k); if (t === undefined) { topOf.set(k, freq.get(id)); out.push(id); } else if (freq.get(id) >= 0.35 * t) out.push(id); }
  return out;
};
for (let pass = 0; pass < 4; pass++) {
  tk = makeTokenizer(lex, formsObj(() => true));
  const prev = freq; freq = new Map();
  const share = (w, n) => {
    const c = tk.candidates(w); if (!c.length) return;
    const top = c[0].score; const live = c.filter(x => x.score >= top - (pass ? 8 : 5)).slice(0, 4);
    const wt = live.map(x => (pass ? (prev.get(x.id) || 0) + 1 : prior(x.id)) * (x.score === top ? 2 : 1)); const sum = wt.reduce((a, b) => a + b, 0);
    live.forEach((x, i) => freq.set(x.id, (freq.get(x.id) || 0) + n * wt[i] / sum));
  };
  for (const [w, n] of subs) share(w, Number(n));
  for (const s of sentToks) for (const m of s.matchAll(/[ء-ي]+/g)) share(m[0], 200);
  // spellings whose everyday word is known (GLOSS, PREFER, FIX): all their counts go to that word
  const BOTH = new Set(['عمل', 'علم', 'درس', 'شعر', 'أكل', 'شرب', 'حب', 'ملك', 'قدم']); // the noun and the verb are both everyday words: keep their own counts
  for (const k of new Set([...Object.keys(GLOSS), ...Object.keys(PREFER), ...Object.keys(FIX)])) {
    if (BOTH.has(k)) continue;
    const l = byKey.get(k); if (!l) continue; let sum = 0;
    for (const e of l) { sum += freq.get(e.id) || 0; freq.delete(e.id); }
    if (sum) freq.set(l[0].id, sum);
  }
  const ranked = rankIds();
  levelById.clear(); ranked.slice(0, CUT[5]).forEach((id, i) => levelById.set(id, CUT.findIndex(c => i < c) + 1));
  lex = buildLex();
  console.log('pass', pass + 1, 'levelled', levelById.size);
}

// ---------- the everyday sense of each word: the sense whose words appear in English translations of sentences with it ----------
const STOP = new Set('to the a an of be or in on at for with as by is it that this one someone something'.split(' '));
const words = s => String(s).toLowerCase().match(/[a-z]+/g) || [];
{
  const enIds = new Set(); const pairs = [];
  for (const [a, b] of tsv('ara-eng_links.tsv')) if (ar.has(a)) { pairs.push([a, b]); enIds.add(b); }
  const en = new Map(); for (const line of readFileSync(raw('tatoeba/eng_sentences.tsv'), 'utf8').split('\n')) { const i = line.indexOf('\t'); const id = line.slice(0, i); if (enIds.has(id)) en.set(id, line.slice(line.indexOf('\t', i + 1) + 1).trim()); }
  const bag = new Map();
  for (const [a, b] of pairs) { const e = en.get(b); if (!e) continue; const ew = new Set(words(e)); for (const t of tk.tokenize(ar.get(a))) if (t.id && levelById.has(t.id)) { const m = bag.get(t.id) || new Map(); bag.set(t.id, m); for (const x of ew) m.set(x, (m.get(x) || 0) + 1); } }
  const nSent = new Map(); for (const [a] of pairs) for (const t of tk.tokenize(ar.get(a))) if (t.id) nSent.set(t.id, (nSent.get(t.id) || 0) + 1);
  for (const [id, m] of bag) {
    const e = eById0.get(id); if (!e) continue;
    if ((nSent.get(id) || 0) >= 5 && !/[jp]/.test(e.p) && !(GLOSS[e.w] && byKey.get(e.w)[0] === e)) {
      const any = e.s.slice(0, 8).some(([g]) => words(g.replace(/\([^)]*\)/g, '')).filter(x => !STOP.has(x)).some(x => (m.get(x) || m.get(x + 's') || m.get(x.replace(/e?s$/, '')) || m.get(x + 'ed') || m.get(x + 'ing') || 0) >= 1));
      if (!any) { noise.add(id); continue; }
    }
    if (e.s.length < 2) continue;
    let best = -1, bi = 0;
    e.s.slice(0, 8).forEach(([g], i) => { if (!goodGloss(g)) return; const ws = words(g.replace(/\([^)]*\)/g, '')).filter(x => !STOP.has(x)); const sc = ws.reduce((n, x) => n + Math.min(5, m.get(x) || m.get(x + 's') || m.get(x.replace(/e?s$/, '')) || 0), 0) - i * 0.4; if (sc > best) { best = sc; bi = i; } });
    if (best > 0) senseOf.set(id, bi);
  }
  // drop the noise words from the levels and let the next words move up
  const ranked = rankIds();
  levelById.clear(); ranked.slice(0, CUT[5]).forEach((id, i) => levelById.set(id, CUT.findIndex(c => i < c) + 1));
  lex = buildLex();
  console.log('noise words', noise.size, [...noise].slice(0, 30).map(id => eById0.get(id).w).join(' '));
}
const appLex = buildLex(e => levelById.has(e.id) || /[jp]/.test(e.p) || (freq.get(e.id) || 0) > 100);
const appIds = new Set(); for (const v of Object.values(appLex)) for (const r of Array.isArray(v[0]) ? v : [v]) appIds.add(r[0]);
const appForms = formsObj(id => levelById.has(id));
tk = makeTokenizer(appLex, appForms);
write('lexicon.json', { w: appLex, f: appForms });
const levelOf = levelById;

// ---------- dictionary ----------
// entry: [id, "vowelled|letters", transliteration, senses [[pos, english, tags, '', example]], common, level, ipa, root, plural, verb form, gender]
const entries = [];
for (const [k, l] of byKey) for (const e of l) {
  const si = senseOf.get(e.id);
  const ss = si ? [e.s[si], ...e.s.filter((_, i) => i !== si)] : e.s;
  const senses = ss.slice(0, 8).map((s, i) => [i === 0 ? POSNAME[e.p] || '' : '', i === 0 && GLOSS[k] && l[0] === e ? `${GLOSS[k]}; ${s[0]}` : s[0], s[1] || '', '', s[2][0] ? `${s[2][0][0]} — ${s[2][0][2]}` : '']);
  const lv = levelOf.get(e.id) || 0;
  entries.push([e.id, `${clean(e.v)}|${k}`, romOf(e), senses, lv ? 1 : 0, lv, e.ipa || '', e.root || '', (e.pl || []).map(clean).join('، '), e.h || '', e.g || '', freq.get(e.id) || 0]);
}
entries.sort((a, b) => (a[5] || 9) - (b[5] || 9) || b[11] - a[11]);
write('dict.json', { tags: {}, e: entries.map(e => e.slice(0, 11)) });

// ---------- vocabulary: [id, vowelled word, transliteration, gloss, level, part of speech, root, plural, letters] ----------
const vocab = [];
for (const [id, L] of [...levelOf].sort((a, b) => a[1] - b[1] || freq.get(b[0]) - freq.get(a[0]))) {
  const e = eById0.get(id); const g = gloss(e); if (!g) continue;
  vocab.push([id, clean(e.v), romOf(e), g, L, POSNAME[e.p] || '', e.root || '', (e.pl || []).map(clean)[0] || '', e.w]);
}
write('vocab.json', vocab);
const vocabById = new Map(vocab.map(v => [v[0], v]));

// ---------- Wiktionary example sentences per word: { id: [[arabic…], [], [english…]] } ----------
const wex = {};
for (const v of vocab) {
  const e = eById0.get(v[0]); const sents = [];
  for (const s of e.s) for (const x of s[2]) if (sents.length < 3) sents.push([nfc(x[0]), x[2]]);
  if (sents.length) wex[v[0]] = [sents.map(s => s[0]), [], sents.map(s => s[1])];
}
write('word-examples.json', wex);

// ---------- roots: { c: letters, m: meanings, on: [ك-ت-ب], r: [k-t-b], v: word ids, j: level, f: rank } ----------
const roots = new Map();
for (const v of vocab) {
  const r = v[6].replace(/[^ء-ي ]/g, '').trim(); const n = r.split(' ').length; if (!r || n < 3 || n > 4) continue;
  const x = roots.get(r) || { words: [], lv: 9, f: 0 }; roots.set(r, x);
  x.words.push(v); x.lv = Math.min(x.lv, v[4]); x.f += Math.log1p(freq.get(v[0]) || 0) + 1;
}
const rootList = [...roots].filter(([, x]) => x.words.length >= 2).sort((a, b) => b[1].f - a[1].f);
const RL = { ء: 'ʾ', ا: 'ʾ', أ: 'ʾ' };
const kOut = rootList.map(([r, x], i) => {
  const letters = r.split(' ');
  const verb = x.words.find(w => w[5] === 'verb' && w[2] && !/^(ʾ?[aiu]?st|in|ta)/.test(w[2])) || x.words.find(w => w[5] === 'verb') || x.words[0];
  const meanings = [...new Set([verb[3].split(', ').slice(0, 2).join(', '), ...x.words.filter(w => w !== verb).slice(0, 3).map(w => w[3].split(', ')[0])])];
  return { c: letters.join(''), t: '', m: meanings.slice(0, 4), on: [letters.join('-')], r: [letters.map(l => RL[l] || translit(l + 'ْ') || l).join('-')], kun: [], na: [], s: letters.length, g: 0, f: i + 1,
    j: Math.max(1, x.lv), rad: '', cp: letters, et: null, v: x.words.sort((a, b) => a[4] - b[4]).slice(0, 12).map(w => w[0]) };
});
write('kanji.json', kOut);

// ---------- example sentences (Tatoeba): [arabic, english, keyword id, keyword, level] ----------
const enIds = new Set(); const links = [];
for (const [a, b] of tsv('ara-eng_links.tsv')) if (ar.has(a)) { links.push([a, b]); enIds.add(b); }
const en = new Map(); for (const line of readFileSync(raw('tatoeba/eng_sentences.tsv'), 'utf8').split('\n')) { const i = line.indexOf('\t'); const id = line.slice(0, i); if (enIds.has(id)) en.set(id, line.slice(line.indexOf('\t', i + 1) + 1).trim()); }
const seen = new Set(); const examples = [];
const CONTENT = new Set(['noun', 'verb', 'adj', 'adverb']);
for (const [a, b] of links) {
  const s = ar.get(a), e = en.get(b); if (!s || !e || seen.has(s) || s.length > 70 || !/[ء-ي]/.test(s)) continue;
  seen.add(s);
  const toks = tk.tokenize(s); const ws = toks.filter(t => CONTENT.has(t.pos) && t.id);
  const unknown = toks.filter(t => /[ء-ي]/.test(t.surface_form) && !t.id && t.pos !== 'particle').length;
  const lv = Math.min(6, Math.max(1, ...ws.map(t => levelOf.get(t.id) || 6)) + (unknown > 1 ? 1 : 0));
  const key = ws.filter(t => levelOf.get(t.id)).sort((x, y) => levelOf.get(y.id) - levelOf.get(x.id) || y.basic_form.length - x.basic_form.length)[0] || ws[0];
  examples.push([s, e, key?.id || 0, key?.basic_form || '', lv]);
}
examples.sort((x, y) => x[4] - y[4] || x[0].length - y[0].length);
write('examples.json', examples);

// one example sentence per word: { id: [arabic, english] } (Tatoeba first, then Wiktionary)
const vex = {}; const byLemma = new Map();
for (const ex of examples) for (const t of tk.tokenize(ex[0])) { if (!vocabById.has(t.id)) continue; const a = byLemma.get(t.id) || []; if (a.length < 4 && !a.includes(ex)) { a.push(ex); byLemma.set(t.id, a); } }
let fromW = 0;
for (const v of vocab) {
  const list = byLemma.get(v[0]) || []; const c = list.filter(x => x[4] <= Math.max(v[4] + 1, 2)).sort((x, y) => x[0].length - y[0].length)[0] || list[0];
  if (c) vex[v[0]] = [c[0], c[1]];
  else if (wex[v[0]]) { vex[v[0]] = [wex[v[0]][0][0], wex[v[0]][2][0]]; fromW++; }
}
write('vocab-examples.json', vex);
if (!existsSync(path.join(out, 'urdu.json'))) write('urdu.json', {});
console.log('entries', entries.length, 'vocab', vocab.length, 'levels', [1, 2, 3, 4, 5, 6].map(L => vocab.filter(v => v[4] === L).length).join('/'), 'roots', kOut.length, 'examples', examples.length, 'word examples', Object.keys(vex).length, '(Wiktionary', fromW + ')');
