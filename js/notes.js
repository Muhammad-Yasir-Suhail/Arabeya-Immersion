// Note types, note/card creation and editing.
import { col, put, get, del, putMany } from './store.js';
import { uid } from './util.js';
import { clozeNumbers } from './template.js';
import { invalidate, nextNewPos, NEW } from './sched.js';

const BACK_BASE = '{{FrontSide}}<hr id="answer">';
// Example sentence block for vocabulary cards: Arabic (transliteration) + audio, English, Urdu
const SENT = '{{#Sentence}}<div class="ex-sent"><div class="sent-jp" style="font-size:20px">{{jp:Sentence}} {{tts:Sentence}}</div><div class="muted">{{SentenceMeaning}}</div>{{#SentenceUrdu}}<div class="ur" lang="ur" dir="rtl">{{SentenceUrdu}}</div>{{/SentenceUrdu}}</div>{{/Sentence}}';
export const BUILTIN_NOTETYPES = [
  { id: 'nt-basic', name: 'Basic', fields: ['Front', 'Back'], tmpls: [{ name: 'Card 1', q: '<div class="mid-jp">{{Front}}</div>', a: BACK_BASE + '<div class="meaning">{{Back}}</div>' }] },
  { id: 'nt-basic-rev', name: 'Basic (and reversed card)', fields: ['Front', 'Back'], tmpls: [
    { name: 'Card 1', q: '<div class="mid-jp">{{Front}}</div>', a: BACK_BASE + '<div class="meaning">{{Back}}</div>' },
    { name: 'Card 2', q: '<div class="meaning">{{Back}}</div>', a: BACK_BASE + '<div class="mid-jp">{{Front}}</div>' }] },
  { id: 'nt-type', name: 'Basic (type in the answer)', fields: ['Front', 'Back'], tmpls: [{ name: 'Card 1', q: '<div class="mid-jp">{{Front}}</div>{{type:Back}}', a: '<div class="mid-jp">{{Front}}</div><hr id="answer">{{type:Back}}<div class="meaning">{{Back}}</div>' }] },
  { id: 'nt-cloze', name: 'Cloze', cloze: true, fields: ['Text', 'Extra'], tmpls: [{ name: 'Cloze', q: '<div class="sent-jp">{{cloze:Text}}</div>', a: '<div class="sent-jp">{{cloze:Text}}</div><hr id="answer"><div>{{Extra}}</div>' }] },
  { id: 'nt-kana', v: 5, name: 'Arabic letters', fields: ['Syllable', 'Roman', 'Group', 'Hint', 'Char'], tmpls: [
    { name: 'Reading', q: '<div class="hint-line">{{Group}} — read it out loud</div><div class="big-jp ar-big">{{Syllable}}</div>{{speak:Char}}', a: '<div class="big-jp ar-big">{{Syllable}}</div>{{tts:Char}}<hr id="answer"><div class="meaning"><b>{{Roman}}</b></div>{{#Hint}}<div class="hint-line">{{Hint}}</div>{{/Hint}}' },
    { name: 'Listening', q: '<div class="hint-line">Listen — type it in Arabic letters (English keys work: b → ب, sh → ش, 3 → ع)</div>{{tts:Char}}{{type:Char}}', a: '<div class="hint-line">Listening</div>{{tts:Char}}<hr id="answer">{{type:Char}}<div class="big-jp ar-big">{{Syllable}}</div><div class="meaning">{{Roman}}</div>{{#Hint}}<div class="hint-line">{{Hint}}</div>{{/Hint}}' }] },
  { id: 'nt-kanji', v: 3, name: 'Root', fields: ['Root', 'Meaning', 'Sound', 'Roman', 'Strokes', 'Level', 'Examples', 'Components'], tmpls: [
    { name: 'Recognition', q: '<div class="hint-line">Root (جذر) — what is its core meaning?</div><div class="big-jp ar-big" style="font-size:80px">{{Sound}}</div>', a: '<div class="big-jp ar-big" style="font-size:80px">{{Sound}}</div><hr id="answer"><div class="meaning"><b>{{Meaning}}</b></div><table class="field-tbl"><tr><td>Root letters</td><td>{{Roman}}</td></tr><tr><td>Letters</td><td>{{Strokes}}</td></tr></table>{{#Examples}}<div class="ar-run" dir="rtl" style="text-align:right;max-width:520px;margin:auto">{{furigana:Examples}}</div>{{/Examples}}<a class="small" href="#/kanji/{{Root}}">Open root page →</a>' },
    { name: 'Writing', q: '<div class="hint-line">Write the root letters for</div><div class="meaning"><b>{{Meaning}}</b></div><div class="muted">{{Roman}}</div>{{draw:Root}}', a: '<div class="meaning"><b>{{Meaning}}</b></div><div class="big-jp ar-big">{{Sound}}</div>{{strokes:Root}}' }] },
  { id: 'nt-vocab', v: 4, name: 'Vocabulary', fields: ['Word', 'Reading', 'Furigana', 'Meaning', 'POS', 'Root', 'Plural', 'Sentence', 'SentenceMeaning', 'SentenceUrdu', 'Level'], tmpls: [
    { name: 'Recognition', q: '<div class="big-jp ar-big">{{Word}}</div>', a: '<div class="big-jp ar-big">{{furigana:Furigana}}</div><hr id="answer"><div class="mid-jp" style="font-size:24px">{{Reading}} {{tts:Word}}</div><div class="meaning">{{Meaning}}</div><div class="hint-line">{{POS}}{{#Plural}} · plural <span class="ar-run" dir="rtl" lang="ar">{{Plural}}</span>{{/Plural}}{{#Root}} · root <span class="ar-run" dir="rtl" lang="ar">{{Root}}</span>{{/Root}}</div>' + SENT },
    { name: 'Listening', q: '<div class="hint-line">Listen — what word is this?</div>{{tts:Word}}', a: '<div class="hint-line">Listening</div>{{tts:Word}}<hr id="answer"><div class="big-jp ar-big">{{furigana:Furigana}}</div><div class="meaning">{{Meaning}}</div>' + SENT },
    { name: 'Production', q: '<div class="hint-line">How do you say this in Arabic? (type it in Arabic letters — English keys work: kitaab → كتاب, madrasa@ → مدرسة; short vowels are optional)</div><div class="meaning"><b>{{Meaning}}</b></div><div class="hint-line">{{POS}}</div>{{type:Word}}', a: '<div class="meaning"><b>{{Meaning}}</b></div><hr id="answer">{{type:Word}}<div class="big-jp ar-big">{{furigana:Furigana}}</div>{{tts:Word}}' + SENT }] },
  { id: 'nt-grammar', v: 2, name: 'Grammar', fields: ['Pattern', 'Meaning', 'Formation', 'Explanation', 'Question', 'Answer', 'Sentence', 'SentenceMeaning', 'SentenceUrdu', 'More', 'Level'], tmpls: [
    { name: 'Cloze', q: '<div class="hint-line">Fill in the grammar</div><div class="sent-jp">{{jp:Question}}</div><div class="muted">{{SentenceMeaning}}</div>{{#SentenceUrdu}}<div class="ur" lang="ur" dir="rtl">{{SentenceUrdu}}</div>{{/SentenceUrdu}}{{hint:Meaning}}', a: '<div class="sent-jp">{{Sentence}}</div>{{tts:Answer}}<div class="muted">{{SentenceMeaning}}</div>{{#SentenceUrdu}}<div class="ur" lang="ur" dir="rtl">{{SentenceUrdu}}</div>{{/SentenceUrdu}}<hr id="answer"><div class="mid-jp" style="font-size:26px">{{Pattern}}</div><div class="meaning">{{Meaning}}</div><table class="field-tbl"><tr><td>Form</td><td class="jpf">{{Formation}}</td></tr><tr><td>Notes</td><td>{{Explanation}}</td></tr></table>{{#More}}<div class="jpf">{{More}}</div>{{/More}}' }] },
  { id: 'nt-sentence', v: 2, name: 'Sentence', fields: ['Sentence', 'Meaning', 'MeaningUrdu', 'Keyword', 'Level'], tmpls: [
    { name: 'Listening', q: '<div class="hint-line">Listen and understand</div>{{tts:Sentence}}', a: '<div class="hint-line">Listening</div>{{tts:Sentence}}<hr id="answer"><div class="sent-jp">{{jp:Sentence}}</div><div class="meaning">{{Meaning}}</div>{{#MeaningUrdu}}<div class="ur" lang="ur" dir="rtl">{{MeaningUrdu}}</div>{{/MeaningUrdu}}' },
    { name: 'Shadowing', q: '<div class="hint-line">Listen, then say it out loud</div>{{tts:Sentence}}{{speak:Sentence}}', a: '<div class="sent-jp">{{jp:Sentence}}</div>{{tts:Sentence}}{{speak:Sentence}}<hr id="answer"><div class="meaning">{{Meaning}}</div>{{#MeaningUrdu}}<div class="ur" lang="ur" dir="rtl">{{MeaningUrdu}}</div>{{/MeaningUrdu}}' }] },
  { id: 'nt-mining', name: 'Mined Sentence', fields: ['Sentence', 'Word', 'Reading', 'Meaning', 'SentenceMeaning', 'Image', 'Audio', 'Source'], tmpls: [
    { name: 'Sentence', q: '<div class="sent-jp">{{jp:Sentence}}</div>{{#Word}}<div class="hint-line">Target: <span class="jpf">{{Word}}</span></div>{{/Word}}{{Image}}', a: '<div class="sent-jp">{{jp:Sentence}}</div>{{Image}}<hr id="answer"><div class="mid-jp" style="font-size:28px">{{Word}} <span class="muted" style="font-size:20px">{{Reading}}</span></div><div class="meaning">{{Meaning}}</div><div class="muted">{{SentenceMeaning}}</div>{{Audio}}{{tts:Sentence}}<div class="hint-line">{{Source}}</div>' }] },
];

export function ensureNotetypes() {
  for (const nt of BUILTIN_NOTETYPES) {
    const have = get('notetypes', nt.id);
    // install new types, and upgrade built-in ones when their definition version changes
    if (!have || (have.builtin && (have.v || 1) < (nt.v || 1))) put('notetypes', { ...nt, builtin: true });
  }
}

// Create a note and its cards. deckFor(ord) → deck id
export function addNote(ntId, fields, did, tags = [], { pos, deckFor, bulk } = {}) {
  const nt = get('notetypes', ntId);
  const note = { id: uid(), mid: ntId, fields: { ...fields }, tags: [...tags], mod: Date.now() };
  const cards = [];
  const ords = nt.cloze ? clozeNumbers(fields[nt.fields[0]]).map(n => n - 1) : nt.tmpls.map((_, i) => i);
  if (!ords.length && nt.cloze) throw new Error('Cloze note needs at least one {{c1::...}} deletion');
  const p = pos ?? nextNewPos();
  for (const ord of ords) {
    if (!nt.cloze && !templateHasContent(nt.tmpls[ord].q, fields)) continue;
    cards.push({ id: uid(), nid: note.id, did: deckFor ? deckFor(ord) : did, ord, type: NEW, queue: 0, due: p, ivl: 0, s: 0, d: 0, reps: 0, lapses: 0, step: 0, last: 0, flag: 0, mod: Date.now() });
  }
  if (bulk) { bulk.notes.push(note); bulk.cards.push(...cards); }
  else { put('notes', note); for (const c of cards) put('cards', c); invalidate(); }
  return { note, cards };
}
function templateHasContent(q, fields) {
  const names = [...q.matchAll(/\{\{(?:[^}#^/]*:)?([^}:#^/]+)\}\}/g)].map(m => m[1].trim()).filter(n => n !== 'FrontSide');
  return names.length === 0 || names.some(n => String(fields[n] ?? '').trim());
}

export function updateNote(note) {
  note.mod = Date.now(); put('notes', note);
  const nt = get('notetypes', note.mid);
  if (nt.cloze) {
    const want = clozeNumbers(note.fields[nt.fields[0]]).map(n => n - 1);
    const have = new Set(cardsOf(note.id).map(c => c.ord));
    const anyCard = cardsOf(note.id)[0];
    for (const ord of want) if (!have.has(ord)) put('cards', { id: uid(), nid: note.id, did: anyCard?.did, ord, type: NEW, queue: 0, due: nextNewPos(), ivl: 0, s: 0, d: 0, reps: 0, lapses: 0, step: 0, last: 0, flag: 0 });
  }
  invalidate();
}
export function cardsOf(nid) { const out = []; for (const c of col.cards.values()) if (c.nid === nid) out.push(c); return out; }
export function deleteNotes(nids) {
  const set = new Set(nids);
  for (const c of [...col.cards.values()]) if (set.has(c.nid)) del('cards', c.id);
  for (const id of set) del('notes', id);
  invalidate();
}
export function commitBulk(bulk) { putMany('notes', bulk.notes); putMany('cards', bulk.cards); invalidate(); }
// Sort field (first field) as plain text
export function sortField(note) { const nt = get('notetypes', note.mid); return String(note.fields[nt?.fields[0]] ?? '').replace(/<[^>]+>/g, ''); }
