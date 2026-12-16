// The Arabic alphabet: letters with their four shapes, vowel marks, the letter × vowel chart, letter families,
// reading rules, similar-sound pairs and memory hooks (original text). Letter data lives in ../arabic.js.
import { LETTERS, EXTRA, HARAKAT, FATHA, KASRA, DAMMA, SUKUN, SHADDA, SUN, translit } from '../arabic.js';

// [letter, name, transliteration, how to say it, group]  group: sun / moon (decides how al- is said)
export const CONSONANTS = LETTERS.map(([c, name, tr, how, , sun]) => [c, name, tr, how, sun ? 'sun' : 'moon']);
export const EXTRAS = EXTRA.map(([c, name, tr, how]) => [c, name, tr, how, 'extra']);
// [mark shown on ب, name, transliteration, how to say it, group]
export const VOWELS = HARAKAT.map(([m, name, tr, how], i) => ['ب' + m, name, tr, how, i < 3 ? 'short' : i < 5 ? 'sign' : 'tanwin']);
// long vowels written with letters
export const LONG = [['بَا', 'ā', 'a + alif = long "aa"'], ['بِي', 'ī', 'i + yāʾ = long "ee"'], ['بُو', 'ū', 'u + wāw = long "oo"']];

// Chart columns: what is added to each letter
export const CHART_VOWELS = [[FATHA, 'a'], [KASRA, 'i'], [DAMMA, 'u'], [FATHA + 'ا', 'ā'], [KASRA + 'ي', 'ī'], [DAMMA + 'و', 'ū'], [SUKUN, '–']];
/** The chart: every letter with the short and long vowels: [letter, [syllables]] */
export const TABLE = LETTERS.filter(l => l[0] !== 'ا').map(([c]) => [c, CHART_VOWELS.map(([v]) => c + v)]);
export const SYLLABLES = TABLE.flatMap(([, list]) => list);
export const syllableRoman = s => translit(s);

// Letters that share one shape and differ only in dots: [shape name, letters, tip]
export const FAMILIES = [
  ['The boat', 'ب ت ث ن ي', 'One dot below = b, two above = t, three above = th. In the middle of a word ن and ي look like ب with other dots.'],
  ['The hook', 'ج ح خ', 'Dot inside = j, no dot = ḥ, dot above = kh.'],
  ['The small step', 'د ذ', 'No dot = d, dot = dh. They never join to the next letter.'],
  ['The slide', 'ر ز', 'No dot = r, dot = z. They drop below the line and never join to the left.'],
  ['The teeth', 'س ش', 'Three teeth = s; add three dots = sh.'],
  ['The loop', 'ص ض', 'A flat loop = ṣ; with a dot = ḍ.'],
  ['The tall loop', 'ط ظ', 'A loop with a tall stick = ṭ; with a dot = ẓ.'],
  ['The open mouth', 'ع غ', 'No dot = ʿ, dot = gh. Its shape changes most between start, middle and end.'],
  ['The round head', 'ف ق', 'One dot = f, two dots = q. At the end ف sits on the line, ق dips below it.'],
  ['The tall ones', 'ا ل ك', 'ا is a plain stroke that never joins left; ل is a hook; ك has a small hamza-like mark inside.'],
];

// Reading rules: [title, explanation, example, meaning]
export const RULES = [
  ['Right to left', 'Arabic is written and read from right to left. Numbers are the exception: ١٢٣ (123) is read left to right.', 'كِتَاب', 'book'],
  ['Letters join', 'Most letters join to the next one, so a letter has up to four shapes. Six letters (ا د ذ ر ز و) never join to the letter after them.', 'وَرْدَة', 'rose'],
  ['Short vowels are usually not written', 'Books for children, the Qurʾān and dictionaries show the marks; newspapers do not. You learn to read كتب as kataba / kutub / kutiba from context.', 'كَتَبَ', 'he wrote'],
  ['Sun letters', 'Before ت ث د ذ ر ز س ش ص ض ط ظ ل ن the l of al- (the) is not said and the letter is doubled.', 'الشَّمْس', 'the sun'],
  ['Moon letters', 'Before all other letters the l of al- is said.', 'الْقَمَر', 'the moon'],
  ['Shadda doubles a letter', 'A letter with shadda is held twice as long: darasa (studied) vs darrasa (taught).', 'دَرَّسَ', 'he taught'],
  ['Hamza', 'Hamza (ء) is a glottal stop. It sits alone or on a carrier: أ إ (alif), ؤ (wāw), ئ (yāʾ without dots).', 'سُؤَال', 'question'],
  ['Tāʾ marbūṭa', 'ة at the end of a word is said "a"; when another word follows in an iḍāfa it is said "at".', 'مَدْرَسَة', 'school'],
  ['Alif maqṣūra', 'ى at the end of a word is a long ā, not ī.', 'عَلَى', 'on'],
  ['Silent alif after wāw', 'The plural verb ending ـوا has an alif that is not pronounced.', 'كَتَبُوا', 'they wrote'],
  ['Hamzat al-waṣl', 'The alif at the start of ال and many verbs is skipped when a word comes before it: wa-l-bayt, not wa al-bayt.', 'وَالْبَيْت', 'and the house'],
  ['Tanwīn', 'The doubled marks add -n: -un, -an, -in. They show an indefinite noun in formal Arabic.', 'شُكْرًا', 'thank you'],
];

// Similar sounds: [plain, emphatic/throat] word pairs that differ only in that sound
export const TRIPLETS = [
  [['سَيْف', 'sword'], ['صَيْف', 'summer'], null],
  [['تِين', 'figs'], ['طِين', 'mud'], null],
  [['دَلَّ', 'he guided'], ['ضَلَّ', 'he went astray'], null],
  [['ذَلّ', 'humiliation'], ['ظَلّ', 'he stayed'], null],
  [['كَلْب', 'dog'], ['قَلْب', 'heart'], null],
  [['هَرَم', 'pyramid'], ['حَرَم', 'sanctuary'], null],
  [['أَلَم', 'pain'], ['عَلَم', 'flag'], null],
  [['حَال', 'state'], ['خَال', 'maternal uncle'], null],
  [['عَالٍ', 'high'], ['غَالٍ', 'expensive'], null],
  [['سِرّ', 'secret'], ['ثَرّ', 'abundant'], null],
];
// Short vs long vowels and single vs doubled letters: [a, b]
export const VOWEL_PAIRS = [
  [['جَمَل', 'camel'], ['جَمَال', 'beauty']],
  [['كَتَبَ', 'he wrote'], ['كَاتَبَ', 'he wrote to']],
  [['عَلِمَ', 'he knew'], ['عَالِم', 'scholar']],
  [['دَرَسَ', 'he studied'], ['دَرَّسَ', 'he taught']],
  [['كَسَرَ', 'he broke'], ['كَسَّرَ', 'he smashed']],
  [['حَمَام', 'pigeons'], ['حَمَّام', 'bathroom']],
  [['سَلِم', 'safe'], ['سُلَّم', 'ladder']],
];

// Memory hooks (original)
export const HINTS = {
  'ا': 'A plain stroke like the number 1 — it is also the first letter.', 'ب': 'A boat with one passenger below it.', 'ت': 'The boat with two passengers on top.',
  'ث': 'Three on top: th, three letters in "the".', 'ج': 'A hook holding a jewel inside: j.', 'ح': 'The hook with nothing inside: just breath, ḥ.', 'خ': 'The hook with a dot on its head: the rough kh.',
  'د': 'A small step, like a door ajar: d.', 'ذ': 'The door with a dot: dh.', 'ر': 'A slide going down: r rolls downward.', 'ز': 'The slide with a dot: z buzzes.',
  'س': 'Three teeth: s hisses through the teeth.', 'ش': 'Teeth with three dots of spray: sh.', 'ص': 'A heavy loop — heavy s.', 'ض': 'The heavy loop with a dot — heavy d.',
  'ط': 'A loop with a tall stick — heavy t.', 'ظ': 'The tall loop with a dot — heavy dh.', 'ع': 'An open mouth: squeeze the throat.', 'غ': 'The open mouth with a dot: gargle.',
  'ف': 'A round head with one dot: f.', 'ق': 'A round head with two dots, deeper: q.', 'ك': 'A tall k with a little flag inside.', 'ل': 'A hook like a capital J backwards: l.',
  'م': 'A small round head with a tail: m.', 'ن': 'A bowl with one dot on top: n.', 'ه': 'Its shapes change a lot: ه هـ ـهـ ـه — always a light h.', 'و': 'A comma-like loop: w or long ū.', 'ي': 'Two dots below: y or long ī.',
  'ء': 'A small "c" with a tail: the catch in "uh-oh".', 'ة': 'ه with two dots: the feminine ending -a.',
};
export { SUN, SHADDA };
