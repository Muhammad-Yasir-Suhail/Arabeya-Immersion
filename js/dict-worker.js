// Dictionary web worker (module): loads the Wiktionary Arabic dictionary (compact) once and answers lookups by Arabic
// (with or without vowel marks, any form: كتبت → كَتَبَ, والكتاب → كِتَاب), transliteration and English.
import { makeTokenizer } from './ar-tok.js';
import { strip, normKey, translit } from './arabic.js';
let E = null, forms = null, sortedForms = null, tags = {}, tk = null;
const lkey = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s'’ʾʿ·-]+/g, '');
const ready = Promise.all([fetch('../data/dict.json').then(r => r.json()), fetch('../data/lexicon.json').then(r => r.json())]).then(([d, lx]) => {
  E = d.e; tags = d.tags; forms = new Map();
  tk = makeTokenizer(lx.w, lx.f);
  const add = (f, i) => { if (!f) return; let a = forms.get(f); if (!a) forms.set(f, a = []); if (!a.includes(i)) a.push(i); };
  E.forEach((e, i) => {
    const [voc, k] = e[1].split('|');
    add(k, i); add(normKey(k), i); add(voc.normalize('NFC'), i);
    add(lkey(e[2]), i);
  });
  sortedForms = [...forms.keys()].sort();
});
// entry: [id, "vowelled|letters", transliteration, senses [[pos, english, tags, '', example]], common, level, ipa, root, plural, verb form, gender]
const obj = i => { const e = E[i]; const [w, k] = e[1].split('|');
  return { id: e[0], k: [w, k], r: [e[2]], pron: e[6] || '', origin: e[7] || '', plural: e[8] || '', vform: e[9] || '', gender: e[10] || '',
    s: e[3].map(([pos, g, misc, info, ex]) => ({ pos: pos ? [pos] : [], g, misc: misc ? misc.split(' ') : [], info, ko: ex })), common: !!e[4], jlpt: e[5] }; };
const rank = i => { const e = E[i]; return (e[5] ? 20 - e[5] : 0) + e[4] * 10; };
function exact(w, limit = 20, prefer = '') {
  const a = forms.get(w.normalize('NFC')) || forms.get(strip(w)) || forms.get(normKey(w)) || forms.get(lkey(w)) || [];
  const p = prefer && prefer.normalize('NFC');
  return [...a].sort((x, y) => (p ? (E[y][1].split('|')[0] === p) - (E[x][1].split('|')[0] === p) : 0) || rank(y) - rank(x)).slice(0, limit);
}
function prefix(p, limit) {
  let lo = 0, hi = sortedForms.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (sortedForms[m] < p) lo = m + 1; else hi = m; }
  const out = new Set();
  for (let i = lo; i < sortedForms.length && sortedForms[i].startsWith(p) && out.size < limit * 4; i++) for (const x of forms.get(sortedForms[i])) out.add(x);
  return [...out].sort((x, y) => rank(y) - rank(x) || E[x][1].length - E[y][1].length).slice(0, limit);
}
function english(q, limit) {
  const ql = q.toLowerCase().trim(); if (!ql) return [];
  const re = new RegExp(`(^|[;,( ])(to )?${ql.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[;,) ])`, 'i');
  const hits = [];
  for (let i = 0; i < E.length; i++) {
    const ss = E[i][3]; let score = -1;
    for (let j = 0; j < ss.length; j++) {
      const g = String(ss[j][1] || '').toLowerCase();
      if (g === ql || g === 'to ' + ql) { score = Math.max(score, 100 - j * 5); break; }
      if (g.split(/[;,]\s*/).some(x => x === ql || x === 'to ' + ql)) score = Math.max(score, 80 - j * 5);
      else if (re.test(g)) score = Math.max(score, 40 - j * 5);
    }
    if (score >= 0) hits.push([i, score + rank(i)]);
  }
  return hits.sort((a, b) => b[1] - a[1]).slice(0, limit).map(h => h[0]);
}
/** The first word of an Arabic text, split into prefixes + dictionary form */
function deinflect(text) {
  const t = tk.tokenize(text).filter(x => x.pos !== 'punct');
  return t.length ? t[0] : null;
}
function scan(text, limit = 8) {
  const t = deinflect(text);
  if (t && t.id) return { len: t.surface_form.length, ids: exact(t.basic_form, limit, t.basic_form) };
  const w = (text.match(/^[ء-ٰٟٱ]+/) || [''])[0];
  if (w && forms.get(strip(w))?.length) return { len: w.length, ids: exact(w, limit) };
  return { len: 0, ids: [] };
}
const looksLatin = q => /^[a-zA-Zāīūḥṣḍṭẓʿʾ'\s-]+$/.test(q);
onmessage = async ({ data: { id, op, q, limit = 30 } }) => {
  await ready;
  let res;
  try {
    if (op === 'lookup') { let ids = exact(q, limit, q); if (!ids.length && /[ء-ي]/.test(q)) { const t = deinflect(q); if (t?.id) ids = exact(t.basic_form, limit, t.basic_form); } res = ids.map(obj); }
    else if (op === 'scan') { const s = scan(q, limit); res = { len: s.len, entries: s.ids.map(obj) }; }
    else if (op === 'byId') { const set = new Set(q); res = []; for (let i = 0; i < E.length && res.length < set.size; i++) if (set.has(E[i][0])) res.push(obj(i)); }
    else if (op === 'tags') res = tags;
    else if (op === 'deinflect') res = tk.tokenize(q);
    else if (op === 'search') {
      const ids = new Set();
      if (!looksLatin(q)) {
        const t = deinflect(q);
        if (t?.id && strip(t.basic_form) !== strip(q)) for (const x of exact(t.basic_form, 8, t.basic_form)) ids.add(x);
        for (const x of exact(q, limit)) ids.add(x);
        for (const x of prefix(strip(q), limit)) ids.add(x);
      } else {
        const k = lkey(q);
        for (const x of exact(k, 12)) ids.add(x);
        for (const x of english(q, limit)) ids.add(x);
        if (ids.size < limit) for (const x of prefix(k, 10)) ids.add(x);
      }
      res = [...ids].slice(0, limit).map(obj);
    }
  } catch (e) { res = { error: String(e) }; }
  postMessage({ id, res });
};
