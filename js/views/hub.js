// Section hubs for the phone tab bar: Learn, Practice and Watch. Each lists its features as tiles.
import { fox } from '../mascot.js';
import { deckByName, deckCounts } from '../sched.js';
import { ROOT } from '../install.js';
import { scenesCompleted } from './situations.js';
import { SCENES } from '../content/scenes.js';
import { ALL_LESSONS } from '../content/course.js';
import { lessonDone } from './lesson.js';
import { VIDEOS } from '../content/videos.js';

const HUBS = {
  learn: { title: 'Learn', eyebrow: ['Words', 'Grammar', 'Situations'], lead: 'Everything you need to understand Arabic, from your first letter to C2.', fox: 'study',
    featured: () => ({ href: '#/course', icon: '📚', title: 'Your course', text: `${ALL_LESSONS.filter(lessonDone).length}/${ALL_LESSONS.length} lessons · words with photos, speaking, conversation` }),
    tiles: [['#/situations', '🏙️', 'Real-life situations', () => `${scenesCompleted()}/${SCENES.length} done · roleplay`],['#/decks', '▤', 'Flashcards', () => { const r = deckByName(ROOT); if (!r) return 'Spaced repetition'; const c = deckCounts(r.id); return `${c.review + c.learn} due · ${c.new} new`; }],
      ['#/kana', 'أ', 'Alphabet', 'Letters, shapes, vowel marks, reading rules'], ['#/kanji', 'جذر', 'Roots', 'The 3-letter roots words are built from'], ['#/vocab', 'ك', 'Vocabulary', '9,000 words, A1–C2'],
      ['#/grammar', 'ن', 'Grammar', 'Build sentences that get understood'], ['#/dictionary', 'ق', 'Dictionary', 'Search anything'], ['#/browse', '☰', 'Browse cards', 'Search & edit']] },
  practice: { title: 'Practice', eyebrow: ['Speak', 'Listen', 'Play'], lead: 'Use what you learn: speak, listen, read, write — and play.', fox: 'cheer',
    featured: () => ({ href: '#/games', icon: '🎮', title: 'Games', text: 'Match pairs · Ear training · Particle pop · Word rush' }),
    tiles: [['#/speaking', 'ت', 'Speaking', 'Shadowing with scores'], ['#/accent', 'ص', 'Pronunciation coach', 'Throat & heavy letters, س/ص, intonation'], ['#/listening', 'س', 'Listening', 'Dictation & comprehension'],
      ['#/reader', 'ق', 'Reading', 'Graded passages & your texts'], ['#/writing', 'خ', 'Writing', 'Handwriting & translation'], ['#/simulator', 'ح', 'Simulators', 'Interviews & speaking tests'],
      ['#/jlpt', 'م', 'Level tests', 'Mock exams A1–C2'], ['#/progress', '◎', 'Weak spots', 'What to review next']] },
  watch: { title: 'Watch & read', eyebrow: ['Series', 'YouTube', 'Your own material'], lead: 'Real Arabic with transliterated subtitles and a click-dictionary on every word.', fox: 'happy',
    featured: () => ({ href: '#/videos', icon: '🎬', title: 'Series, cartoons & vlogs', text: `${VIDEOS.length} free videos from official channels · captions, dictionary, shadowing` }),
    tiles: [['#/youtube', '▶', 'Arabic YouTube', 'Browse & search all of Arabic YouTube'], ['#/immersion', '⏯', 'Subtitle player', 'Your files or YouTube + .srt · transliteration, mining'],['#/material', 'ملف', 'My Material', 'Emails, PDFs, transcripts'], ['#/reader', 'اقرأ', 'Reader', 'Paste any text'], ['#/dictionary', 'ق', 'Dictionary', 'Look up words']] },
};

export async function render(view, params, route) {
  const h = HUBS[route] || HUBS.learn; const f = h.featured();
  const sub = t => typeof t === 'function' ? t() : t;
  view.innerHTML = `
    <div class="page-hero"><div><div class="eyebrow">${h.eyebrow.map(e => `<span>${e}</span>`).join('')}</div><h1>${h.title}</h1><p class="sub">${h.lead}</p></div><div class="page-hero-art">${fox(h.fox, 130)}</div></div>
    <a class="card hero featured" href="${f.href}"><span class="feat-icon">${f.icon}</span><div><b>${f.title}</b><div class="small">${f.text}</div></div><span class="btn white sm">Open</span></a>
    <div class="hub-grid">${h.tiles.map(([href, icon, title, text]) => `<a class="hub-tile" href="${href}"><span class="hub-icon jpf">${icon}</span><b>${title}</b><small>${sub(text)}</small></a>`).join('')}</div>`;
}
