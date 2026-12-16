// Shared view helpers: dictionary entry rendering, sentence mining dialog, note field editor.
import { esc, modal, toast, levelPill, readFileDataURL } from '../util.js';
import { rubyHtml, bindIME, toHira } from '../lang.js';
import { get, col, kv, setKv } from '../store.js';
import { addNote } from '../notes.js';
import { deckByName, getOrCreateDeck } from '../sched.js';

// KRDict part-of-speech names are already English; a few are shortened
const POS = { 'dependent noun': 'dependent noun', 'auxiliary verb': 'auxiliary verb', 'auxiliary adjective': 'auxiliary adjective', 'determiner': 'determiner (before a noun)', 'ending of a word': 'ending', 'affix': 'affix', 'note': '' };
export const posName = p => POS[p] ?? p;
const looksRoman = (g, r) => !!g && g.replace(/[\s'-]/g, '') === String(r || '').replace(/[\s'-]/g, '');

// Arabic phrases inside English text (Wiktionary usage examples) are isolated so their punctuation stays on the right side
export const arBdi = h => String(h).replace(/[\u0600-\u06ff][\u0600-\u06ff\u064b-\u0652\u0670\s.,!?؟،؛:]*[\u0600-\u06ff.!?؟]/g, m => `<bdi class="ar-run" lang="ar">${m}</bdi>`);
export function entryHtml(e, { compact = false, mine = false, link = true } = {}) {
  const head = e.k[0], rom = e.r[0] || '', rootKey = (e.origin || '').replace(/[\s-]/g, '');
  const hw = rubyHtml(head.replace(/^-/, ''), rom);
  const senses = (compact ? e.s.slice(0, 3) : e.s);
  let lastPos = '';
  const gloss = s => looksRoman(s.g, rom) ? (s.info || s.g) : s.g;
  const mineData = esc(JSON.stringify({ w: head, r: rom.replace(/ /g, ''), m: e.s.slice(0, 2).map(gloss).join('; ') }));
  return `<div class="entry">
    <div class="spread"><div><span class="hw">${link ? `<a href="#/dictionary?q=${encodeURIComponent(head)}" style="color:inherit;text-decoration:none">${hw}</a>` : hw}</span>
      <button class="audio-btn" data-tts="${esc(head.replace(/^-/, ''))}" title="Listen">🔊</button>${e.pron && e.pron !== head ? ` <span class="small muted jpf">[${esc(e.pron)}]</span>` : ''}</div>
      <div class="row">${e.common ? '<span class="pill common">common</span>' : ''}${levelPill(e.jlpt)}${mine ? `<button class="btn sm" data-mine="${mineData}" title="Create a flashcard">＋ Card</button>` : ''}</div></div>
    ${e.origin ? `<div class="alt">Root: <a href="#/kanji/${encodeURIComponent(rootKey)}" class="ar-run" dir="rtl" lang="ar">${esc(e.origin.replace(/ /g, '-'))}</a></div>` : ''}${e.plural ? `<div class="alt">Plural: <span class="ar-run" dir="rtl" lang="ar">${esc(e.plural)}</span></div>` : ''}${e.vform ? `<div class="alt">Verb form ${esc(e.vform)}</div>` : ''}${e.gender ? `<div class="alt">${esc(e.gender === 'f' ? 'feminine' : e.gender === 'm' ? 'masculine' : e.gender)}</div>` : ''}
    <ol>${senses.map(s => { const p = s.pos.map(posName).filter(Boolean).join(', '); const show = p && p !== lastPos; lastPos = p || lastPos; return `<li>${show ? `<div class="pos">${esc(p)}</div>` : ''}${arBdi(esc(gloss(s)))}${s.info && !compact && !looksRoman(s.g, rom) ? ` <span class="pos">${esc(s.info)}</span>` : ''}${s.ko && !compact ? `<div class="small muted jpf">${esc(s.ko)}</div>` : ''}</li>`; }).join('')}</ol>
  </div>`;
}

// Mining: create a card in the Mining deck from a word + sentence (+ optional image/audio)
export function mineDialog({ word = '', reading = '', meaning = '', sentence = '', sentenceMeaning = '', image = '', audio = '', source = '' }) {
  const decks = [...col.decks.values()].filter(d => !d.dyn).sort((a, b) => a.name.localeCompare(b.name));
  const lastDeck = kv('mineDeck', null);
  const target = (lastDeck && get('decks', lastDeck)) || deckByName('العربية::Mining') || getOrCreateDeck('العربية::Mining');
  const m = modal(`<h2>Create card</h2>
    <label class="field">Sentence<textarea class="jpf" data-f="Sentence">${esc(sentence)}</textarea></label>
    <div class="split"><label class="field">Word<input type="text" class="jpf" data-f="Word" value="${esc(word)}"></label><label class="field">Reading<input type="text" class="jpf" data-f="Reading" value="${esc(reading)}"></label></div>
    <label class="field">Meaning<input type="text" data-f="Meaning" value="${esc(meaning)}"></label>
    <label class="field">Sentence translation (optional)<input type="text" data-f="SentenceMeaning" value="${esc(sentenceMeaning)}"></label>
    ${image ? `<div class="small muted">Screenshot attached</div><img src="${image}" style="max-width:220px;border-radius:8px">` : ''}
    ${audio ? `<div class="small muted">Audio clip attached</div><audio controls src="${audio}"></audio>` : ''}
    <label class="field">Deck<select data-deck>${decks.map(d => `<option value="${d.id}" ${d.id === target.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>
    <div class="actions"><button class="btn" data-x>Cancel</button><button class="btn primary" data-ok>Add card</button></div>`);
  bindIME(m.el.querySelector('[data-f=Word]'));
  m.el.querySelector('[data-x]').onclick = () => m.close();
  m.el.querySelector('[data-ok]').onclick = () => {
    const f = {}; m.el.querySelectorAll('[data-f]').forEach(i => f[i.dataset.f] = i.value.trim());
    if (!f.Sentence && !f.Word) { toast('Add a sentence or word'); return; }
    f.Image = image ? `<img src="${image}">` : ''; f.Audio = audio ? `<audio controls src="${audio}"></audio>` : ''; f.Source = source;
    const did = +m.el.querySelector('[data-deck]').value; setKv('mineDeck', did);
    addNote('nt-mining', f, did, ['mined']);
    toast('Card added'); m.close();
  };
}

// Field editor for a note (used by Add & Browse)
export function fieldEditorHtml(nt, fields = {}) {
  return `<div class="editor-fields">${nt.fields.map(f => `<div class="fld"><div>${esc(f)}</div><div contenteditable="true" data-field="${esc(f)}">${fields[f] ?? ''}</div></div>`).join('')}</div>
  <div class="small muted">Tips: transliteration syntax <code>كِتَاب[kitāb]</code> · cloze <code>{{c1::answer}}</code> · paste images directly · Ctrl+Enter to save</div>`;
}
export function bindFieldEditor(root) {
  root.querySelectorAll('[contenteditable]').forEach(el => {
    el.addEventListener('paste', async e => {
      const file = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'));
      if (file) { e.preventDefault(); const url = await readFileDataURL(file); document.execCommand('insertHTML', false, `<img src="${url}">`); }
    });
  });
}
export function readFields(root) { const f = {}; root.querySelectorAll('[data-field]').forEach(el => f[el.dataset.field] = el.innerHTML.replace(/<br>$/, '').trim()); return f; }

// Multiple choice widget. items: { prompt(html), choices[], answer index, explain? }
export function mcq(el, item, onAnswer) {
  el.innerHTML = `${item.prompt}<div class="choices">${item.choices.map((c, i) => `<button class="choice" data-i="${i}">${c}</button>`).join('')}</div><div class="mcq-after"></div>`;
  el.querySelectorAll('.choice').forEach(b => b.onclick = () => {
    if (el.dataset.done) return; el.dataset.done = 1;
    const i = +b.dataset.i; const ok = i === item.answer;
    b.classList.add(ok ? 'right' : 'wrong'); el.querySelector(`.choice[data-i="${item.answer}"]`).classList.add('right');
    if (item.explain) el.querySelector('.mcq-after').innerHTML = `<div class="notice">${item.explain}</div>`;
    onAnswer?.(ok, i);
  });
}
