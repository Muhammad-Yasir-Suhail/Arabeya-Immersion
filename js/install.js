// Builds the premade curriculum decks (Alphabet → A1 → C2) from the bundled data.
import { LEVELS, lvName } from './levels.js';
import { put, kv, setKv, flush } from './store.js';
import { fetchJSON } from './util.js';
import { getOrCreateDeck, invalidate } from './sched.js';
import { addNote, commitBulk, ensureNotetypes } from './notes.js';
import { CONSONANTS, EXTRAS, VOWELS, LONG, HINTS, TABLE } from './content/kana.js';
import { GRAMMAR, plain, blanked, highlighted } from './content/grammar.js';
import { translit, formsOf } from './arabic.js';

export const ROOT = 'العربية';
export const INSTALL_VERSION = 1;
const levelBase = L => 10000 + (L - 1) * 1000000;
export const deckName = (L, part) => `${ROOT}::${lvName(L)}::${part}`;
export const ROOTS_FROM = 1; // Root decks start at A1

// whole-word ruby in the bracket syntax used by {{furigana:}}: كِتَاب[kitāb]
const bracket = (word, reading) => reading ? `${word}[${reading}]` : word;

export function isInstalled() { return kv('installed', 0) >= INSTALL_VERSION; }

// Alphabet deck: every letter (with its shapes), the vowel marks, letter + vowel syllables, then short words
function alphabetItems() {
  const out = [];
  for (const [c, name, tr, how, grp] of CONSONANTS) {
    const f = formsOf(c);
    out.push({ Syllable: c, Roman: `${tr} (${name})`, Group: grp === 'sun' ? 'Letter · sun letter' : 'Letter · moon letter', Hint: `Shapes: ${f[3]} ${f[2]} ${f[1]} ${f[0]} · ${how}${HINTS[c] ? ' · ' + HINTS[c] : ''}`, Char: c === 'ا' ? 'آ' : c + 'َ', tag: 'letter' });
  }
  for (const [c, name, tr, how] of EXTRAS) out.push({ Syllable: c, Roman: `${tr} (${name})`, Group: 'Extra letter shape', Hint: `${how}${HINTS[c] ? ' · ' + HINTS[c] : ''}`, Char: c === 'ة' ? 'مَدْرَسَة' : c === 'ى' ? 'عَلَى' : c === 'ء' ? 'سَمَاء' : c, tag: 'letter' });
  for (const [s, name, tr, how] of VOWELS) out.push({ Syllable: s, Roman: `${tr} (${name})`, Group: 'Vowel mark', Hint: how, Char: s, tag: 'vowel' });
  for (const [s, tr, how] of LONG) out.push({ Syllable: s, Roman: tr, Group: 'Long vowel', Hint: how, Char: s, tag: 'vowel' });
  // letter + vowel syllables: short vowels first, then long ones
  for (const vi of [0, 1, 2, 3, 4, 5]) for (const [, list] of TABLE) { const s = list[vi]; out.push({ Syllable: s, Roman: translit(s), Group: vi < 3 ? 'Letter + short vowel' : 'Letter + long vowel', Hint: '', Char: s, tag: 'syllable' }); }
  // short words that practise joining
  for (const w of 'بَاب بَيْت كِتَاب قَلَم شَمْس قَمَر وَلَد بِنْت مَاء خُبْز سَلَام عَرَبِيّ مَدْرَسَة سَيَّارَة وَرْدَة دَرْس رَجُل يَوْم لَيْل نُور'.split(' ')) out.push({ Syllable: w, Roman: translit(w), Group: 'Short word (joined letters)', Hint: 'Read it letter by letter, right to left', Char: w, tag: 'word' });
  return out;
}

export async function installPremade(progress = () => {}) {
  ensureNotetypes();
  put('dconf', { id: 1, name: 'Default', newPerDay: 9999, revPerDay: 9999, learnSteps: [1, 10], relearnSteps: [10], retention: 0.9, maxIvl: 36500, leechThreshold: 8, leechAction: 'tag', burySiblings: true, newOrder: 'due', newMix: 'mix', autoplay: true });
  put('dconf', { id: 2, name: 'Core path (daily limits)', newPerDay: 25, revPerDay: 500, learnSteps: [1, 10], relearnSteps: [10], retention: 0.9, maxIvl: 36500, leechThreshold: 8, leechAction: 'tag', burySiblings: true, newOrder: 'due', newMix: 'mix', autoplay: true });
  put('dconf', { id: 3, name: 'Mining', newPerDay: 15, revPerDay: 500, learnSteps: [1, 10], relearnSteps: [10], retention: 0.9, maxIvl: 36500, leechThreshold: 8, leechAction: 'tag', burySiblings: true, newOrder: 'due', newMix: 'mix', autoplay: true });
  const root = getOrCreateDeck(ROOT, 1); root.conf = 2; root.desc = 'The complete path from zero to C2 in Modern Standard Arabic. Study this deck daily — new cards arrive in curriculum order: the alphabet first, then roots → vocabulary → grammar → listening/speaking for each level.'; put('decks', root);
  const mining = getOrCreateDeck(`${ROOT}::Mining`, 3); mining.desc = 'Sentences you mine from videos, series and reading.'; put('decks', mining);

  progress('Loading data…', 2);
  const [vocab, roots, examples, vex, ur] = await Promise.all([fetchJSON('data/vocab.json'), fetchJSON('data/kanji.json'), fetchJSON('data/examples.json'), fetchJSON('data/vocab-examples.json'), fetchJSON('data/urdu.json')]);
  const bulk = { notes: [], cards: [] };

  // ---- Alphabet ----
  progress('Alphabet…', 10);
  let pos = 1;
  const dh = getOrCreateDeck(`${ROOT}::0 Alphabet`, 1).id;
  for (const { tag, ...f } of alphabetItems()) addNote('nt-kana', f, dh, ['alphabet', tag], { pos: pos++, bulk });

  // ---- Per level ----
  const rootsByLevel = new Map(LEVELS.map(L => [L, roots.filter(k => k.j === L).sort((a, b) => (a.f || 9999) - (b.f || 9999))]));
  const byId = new Map(vocab.map(v => [v[0], v]));
  const vocabSeen = new Set();
  const vocabByLevel = new Map(LEVELS.map(L => [L, []]));
  for (const v of vocab) { const key = v[1] + '|' + v[3]; if (vocabSeen.has(key)) continue; vocabSeen.add(key); vocabByLevel.get(v[4])?.push(v); }

  let step = 0;
  for (const L of LEVELS) {
    progress(`${lvName(L)} decks…`, 15 + step++ * 12);
    const base = levelBase(L), span = 900000;
    const dk = L >= ROOTS_FROM ? getOrCreateDeck(deckName(L, '1 Roots')).id : 0;
    const dv = getOrCreateDeck(deckName(L, '2 Vocabulary')).id, dg = getOrCreateDeck(deckName(L, '3 Grammar')).id;
    const dl = getOrCreateDeck(deckName(L, '4 Listening')).id, ds = getOrCreateDeck(deckName(L, '5 Speaking')).id, dw = dk ? getOrCreateDeck(deckName(L, '6 Writing')).id : 0;
    // Roots, with words from the vocabulary list built on them
    if (dk) {
      const ks = rootsByLevel.get(L);
      ks.forEach((k, i) => {
        const ex = (k.v || []).map(id => byId.get(id)).filter(Boolean).slice(0, 5).map(v => `${bracket(v[1], v[2])} — ${v[3].split('; ').slice(0, 2).join('; ')}`).join('<br>');
        addNote('nt-kanji', { Root: k.c, Meaning: k.m.slice(0, 3).join(' · '), Sound: k.on.join(' '), Roman: (k.r || []).join(', '), Strokes: String(k.s), Level: lvName(L), Examples: ex, Components: (k.cp || []).join(' ') },
          dk, ['root', `lv${L}`], { pos: base + Math.floor(i / ks.length * span), deckFor: ord => ord === 1 ? dw : dk, bulk });
      });
    }
    // Vocabulary, in frequency order
    const vs = vocabByLevel.get(L);
    vs.forEach((v, i) => {
      const [seq, word, rom, gloss, , pos2, root, plural] = v;
      const showRoot = root && !/particle|pronoun|preposition|conjunction|interjection|name/.test(pos2 || '');
      addNote('nt-vocab', { Word: word, Reading: rom, Furigana: bracket(word, rom), Meaning: gloss, POS: pos2 || '', Root: showRoot ? root.replace(/ /g, '-') : '', Plural: plural || '', ...vocabSentence(seq, vex, ur), Level: lvName(L) },
        dv, ['vocab', `lv${L}`], { pos: base + Math.floor(i / vs.length * span) + 1, deckFor: ord => ord === 1 ? dl : dv, bulk });
    });
    // Grammar
    const gs = GRAMMAR.filter(g => g.lv === L);
    gs.forEach((g, i) => {
      addNote('nt-grammar', { ...grammarFields(g), Level: lvName(L) },
        dg, ['grammar', `lv${L}`, g.id], { pos: base + Math.floor((i + 0.5) / gs.length * span), bulk });
    });
    // Sentences for listening + shadowing (prefer ones with an Urdu translation; one per keyword)
    const max = L <= 2 ? 24 : L <= 4 ? 40 : 60;
    const sents = examples.filter(e => e[4] === L && e[0].length >= 6 && e[0].length <= max && e[1]).sort((a, b) => !!ur[b[0]] - !!ur[a[0]] || a[0].length - b[0].length);
    const chosen = []; const seenKey = new Set(), seenText = new Set();
    for (const e of sents) { if (chosen.length >= 300) break; const t = e[0].replace(/[\s.!?؟،]/g, ''); if (seenKey.has(e[3]) || seenText.has(t)) continue; if (e[3]) seenKey.add(e[3]); seenText.add(t); chosen.push(e); }
    chosen.sort((a, b) => a[0].length - b[0].length);
    chosen.forEach((e, i) => {
      addNote('nt-sentence', { Sentence: e[0], Meaning: e[1], MeaningUrdu: ur[e[0]] || '', Keyword: e[3], Level: lvName(L) }, dl, ['sentence', `lv${L}`],
        { pos: base + Math.floor((0.15 + 0.85 * i / chosen.length) * span) + 2, deckFor: ord => ord === 1 ? ds : dl, bulk });
    });
  }
  progress('Saving cards…', 92);
  commitBulk(bulk);
  setKv('installed', INSTALL_VERSION);
  setKv('dataVersion', DATA_VERSION);
  await flush();
  invalidate();
  progress('Done', 100);
  return bulk.cards.length;
}

// ---------- content helpers shared by install and upgrade ----------
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function vocabSentence(seq, vex, ur) {
  const s = vex[seq];
  return { Sentence: s?.[0] || '', SentenceMeaning: s?.[1] || '', SentenceUrdu: (s && ur[s[0]]) || '' };
}
export function grammarFields(g) {
  const [a, en, urdu] = g.ex[0];
  const more = g.ex.slice(1).map(([j, e, u]) => `<span class="jph ar-run" dir="rtl" lang="ar">${highlighted(j)}</span><br><span class="muted">${esc(e)}</span>${u ? `<div class="ur" lang="ur" dir="rtl">${esc(u)}</div>` : ''}`).join('<br>');
  return { Pattern: g.p, Meaning: g.m, Formation: g.f, Explanation: g.e, Question: blanked(a), Answer: plain(a), Sentence: `<span class="jph ar-run" dir="rtl" lang="ar">${highlighted(a)}</span>`, SentenceMeaning: en, SentenceUrdu: urdu || '', More: more };
}

// ---------- upgrades for collections installed by an older version ----------
export const DATA_VERSION = 1;
export async function upgradeContent() { setKv('dataVersion', DATA_VERSION); await flush(); return 0; }
