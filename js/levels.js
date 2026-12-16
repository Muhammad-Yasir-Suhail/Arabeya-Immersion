// Levels used across the app: 1 (easiest) … 6, named like the CEFR scale A1 … C2.
// Words are levelled by how often they are used (film subtitles + Tatoeba sentences): A1 = the 600 most common words.
export const LEVELS = [1, 2, 3, 4, 5, 6];
const NAMES = ['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const lvName = L => NAMES[L] || '';
export const lvShort = L => NAMES[L] || '';
// rough size of each level in this app: new roots / new words
export const LV_INFO = { 1: [120, 600], 2: [160, 900], 3: [220, 1500], 4: [220, 2000], 5: [200, 2500], 6: [170, 1403] };
