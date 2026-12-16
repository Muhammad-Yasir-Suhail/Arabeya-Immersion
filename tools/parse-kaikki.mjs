// Reads the Wiktionary Arabic extract (tools/raw/kaikki-arabic.jsonl, ~870 MB, from kaikki.org) line by line and keeps
// what the app needs in tools/raw/wikt.json: lemmas with vocalized form, romanization, part of speech, root, plural,
// English senses with examples, and the inflected forms (for the word splitter).
// Run after fetch-data.py: node tools/parse-kaikki.mjs
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raw = path.join(path.dirname(fileURLToPath(import.meta.url)), 'raw');
const POS = { noun: 'n', verb: 'v', adj: 'a', adv: 'b', prep: 'j', pron: 'p', num: 'u', conj: 'j', particle: 'j', intj: 'i', det: 'p', postp: 'j', contraction: 'j', phrase: 'x', prep_phrase: 'x', name: 'N' };
const MARKS = /[ً-ٰٟـ]/g;
const key = s => String(s || '').normalize('NFC').replace(MARKS, '');
const SKIP_FORM = new Set(['table-tags', 'inflection-template', 'romanization', 'canonical']);
const out = [], formLines = []; let lines = 0;
const rl = createInterface({ input: createReadStream(path.join(raw, 'kaikki-arabic.jsonl'), { encoding: 'utf8' }), crlfDelay: Infinity });
for await (const line of rl) {
  lines++; if (lines % 20000 === 0) process.stdout.write(`\r${lines} lines, ${out.length} kept`);
  let j; try { j = JSON.parse(line); } catch { continue; }
  if (j.lang_code !== 'ar' || !POS[j.pos]) continue;
  // inflected-form pages: "# يَتَذَاكَى (yataḏākā) /…/: third-person masculine singular non-past … of تَذَاكَى (taḏākā)"
  const ht = j.head_templates?.[0];
  if (ht && / form$/.test(ht.name || '')) {
    for (const m of String(ht.expansion || '').matchAll(/#\s*(\S+)\s*\(([^)]*)\)[^:\n]*:\s*([^\n]*?)\s+of\s+(\S+)\s*\(/g)) formLines.push([key(j.word), m[1], m[2], m[4], m[3].slice(0, 80)]);
    continue;
  }
  const forms = j.forms || [];
  const canon = forms.find(f => f.tags?.includes('canonical'))?.form || j.word;
  const roman = forms.find(f => f.tags?.includes('romanization'))?.form || '';
  const senses = []; const formOf = [];
  for (const s of j.senses || []) {
    const g = (s.glosses || [])[0]; if (!g) continue;
    const tags = s.tags || [];
    if (tags.includes('form-of') || s.form_of) { formOf.push([s.form_of?.[0]?.word || '', tags.filter(t => t !== 'form-of').join(' ')]); if (!tags.includes('noun-from-verb')) continue; }
    if (/^(obsolete|archaic|rare|Classical|dialectal)/i.test(tags.join(' ')) && senses.length) continue;
    const ex = (s.examples || []).filter(e => e.type !== 'quotation' && e.text && (e.english || e.translation) && e.text.length < 90).slice(0, 2).map(e => [e.text, e.roman || '', e.english || e.translation]);
    senses.push([g, tags.filter(t => !/^(form-of|noun-from-verb)$/.test(t)).slice(0, 3).join(' '), ex]);
    if (senses.length >= 8) break;
  }
  if (!senses.length && !formOf.length) continue;
  let root = '';
  for (const t of j.etymology_templates || []) {
    const a = t.args || {};
    if (t.name === 'ar-root') root = Object.keys(a).filter(k => /^\d+$/.test(k)).map(k => a[k]).join(' ');
    else if ((t.name === 'ety' || t.name === 'etymon') && a['2'] === ':root' && a['3']) root = a['3'].replace(/<[^>]*>/g, '').trim();
    if (root) break;
  }
  if (!root) for (const s of j.senses || []) for (const c of s.categories || []) { const m = /^Arabic terms belonging to the root (.+)$/.exec(c.name || ''); if (m) { root = m[1]; break; } }
  const fl = [];
  for (const f of forms) {
    if (!f.form || f.tags?.some(t => SKIP_FORM.has(t)) || !/[ء-ي]/.test(f.form) || f.form.includes(' ')) continue;
    fl.push([f.form, (f.tags || []).filter(t => !/^(table-tags|informal|triptote|diptote)$/.test(t)).join(' ')]);
  }
  const pl = forms.filter(f => f.tags?.includes('plural') && !f.source).map(f => f.form).slice(0, 2);
  const ipa = (j.sounds || []).find(s => s.ipa && !s.tags && !s.note)?.ipa || '';
  out.push({ w: key(j.word), v: canon, r: roman, p: POS[j.pos], s: senses, fo: formOf, root: root.replace(/\s+/g, ' '), pl, f: fl, ipa, h: j.head_templates?.[0]?.expansion?.match(/\b(I|II|III|IV|V|VI|VII|VIII|IX|X)\b(?= \()/)?.[1] || '', g: forms.find(f => f.tags?.includes('canonical'))?.tags?.find(t => t === 'masculine' || t === 'feminine') || '' });
}
writeFileSync(path.join(raw, 'wikt.json'), JSON.stringify(out));
writeFileSync(path.join(raw, 'wikt-forms.json'), JSON.stringify(formLines));
console.log('\nform lines', formLines.length);
console.log(`\n${lines} lines → ${out.length} entries; with root ${out.filter(e => e.root).length}; with forms ${out.filter(e => e.f.length).length}`);
