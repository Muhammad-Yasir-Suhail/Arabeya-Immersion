// Quick check of the word splitter on sample sentences: node tools/test-tok.mjs
import { readFileSync } from 'node:fs';
import { makeTokenizer } from '../js/ar-tok.js';
const { w, f } = JSON.parse(readFileSync(new URL('../data/lexicon.json', import.meta.url), 'utf8'));
const tk = makeTokenizer(w, f);
const S = process.argv.slice(2).length ? process.argv.slice(2) : ['أنا طالب في الجامعة.', 'ذهبت إلى المدرسة أمس.', 'هل تتكلم العربية؟', 'كتابي على الطاولة.', 'سأذهب إلى السوق غدا.', 'والكتاب جميل جدا.', 'أحب القهوة كثيرا.', 'أين المستشفى؟', 'شكرا لك يا صديقي.', 'يدرسون في المكتبة.', 'بالسيارة', 'للبيت', 'سيارتها جديدة', 'قالت إنها مريضة.'];
for (const s of S) console.log(tk.tokenize(s).filter(t => t.pos !== 'punct').map(t => `${t.surface_form}=${t.reading}${t.basic_form !== t.surface_form ? '(' + t.basic_form + ')' : ''}:${String(t.gloss).slice(0, 14)}`).join(' | '));
