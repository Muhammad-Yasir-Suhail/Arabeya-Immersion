# Arabiya Immersion

A self-contained Modern Standard Arabic (فصحى) learning system that takes you from your first letter to C2. It combines an Anki-style spaced-repetition engine, premade decks, a series/YouTube immersion player, a learner's dictionary that understands prefixes and endings (وَبِالْكِتَاب → wa + bi + al + kitāb), a pronunciation coach, and practice for reading, listening, speaking and writing. Vowel marks and transliteration can appear over every word while you need them. Your guide is Jamal (جمل) the camel.

<!-- top -->
<p align="center"><img src="docs/screenshots/01-welcome.jpg" alt="Arabiya Immersion home page" width="860"></p>

<p align="center"><b><a href="https://arabiya-immersion.vercel.app">🌐 Open the website</a></b> &nbsp;·&nbsp; <b><a href="dist/ArabiyaImmersion.apk">⬇ Download the Android app (APK)</a></b> &nbsp;·&nbsp; <a href="#running-it">Run the website</a> &nbsp;·&nbsp; <a href="#whats-inside">All features</a></p>

## Highlights

- **Modern Standard Arabic from A1 to C2:** about 33,000 premade flashcards (the alphabet, 9,000 words, 1,099 roots, 151 grammar points, listening and shadowing) on an FSRS spaced-repetition engine that replaces Anki.
- **Arabic series, cartoons and all of YouTube** with tappable subtitles: transliteration over every word, an English line under it, and a dictionary that understands prefixes and endings.
- **14 real-life situations** (café, market, train, doctor…) fully vowelled, with phrases, a model conversation, a speaking step and a roleplay.
- **Speaking:** shadowing with a score and a Pronunciation Coach with tips for the throat and emphatic letters.
- **Right-to-left Arabic everywhere**, typing Arabic without an Arabic keyboard, games, streaks, XP and a weekly league, with Jamal the camel as your guide.
- **A word widget for Android** that shows a new Arabic word every time you unlock your phone.
- **Every video has subtitles.** The app uses the channel's Arabic subtitles, YouTube's automatic ones, or YouTube's auto-translation into Arabic, and hides videos that have no subtitles at all.
- **No account and no sign-in.** YouTube plays through youtube-nocookie.com and the app sends no cookies. Your progress stays on your own device.
- **Free, and works offline** (except YouTube and the optional AI features).

## Screenshots

| | |
|---|---|
| <img src="docs/screenshots/02-home.jpg" alt="Home: your daily goal, quests and league"><br>**Home: your daily goal, quests and league** | <img src="docs/screenshots/04-course.jpg" alt="The course: short lessons in order"><br>**The course: short lessons in order** |
| <img src="docs/screenshots/06-situation.jpg" alt="Real-life situations with audio"><br>**Real-life situations with audio** | <img src="docs/screenshots/14-video-subtitles.jpg" alt="Arabic YouTube with tappable subtitles (vowel marks and transliteration)"><br>**Arabic YouTube with tappable subtitles (vowel marks and transliteration)** |
| <img src="docs/screenshots/07-script.jpg" alt="Alphabet"><br>**Alphabet** | <img src="docs/screenshots/08-characters.jpg" alt="Roots by level"><br>**Roots by level** |
| <img src="docs/screenshots/09-grammar.jpg" alt="Grammar with examples"><br>**Grammar with examples** | <img src="docs/screenshots/10-flashcards.jpg" alt="Flashcard decks (FSRS spaced repetition)"><br>**Flashcard decks (FSRS spaced repetition)** |
| <img src="docs/screenshots/11-games.jpg" alt="Games"><br>**Games** | <img src="docs/screenshots/12-speaking.jpg" alt="Speaking and shadowing"><br>**Speaking and shadowing** |

**On a phone** (the same app, also as the Android APK):

<p align="center"><img src="docs/screenshots/20-phone-home.jpg" alt="Home on a phone" width="200"> <img src="docs/screenshots/21-phone-situation.jpg" alt="A situation on a phone" width="200"> <img src="docs/screenshots/22-phone-video.jpg" alt="A video with subtitles on a phone" width="200"> <img src="docs/screenshots/23-phone-flashcards.jpg" alt="Flashcards on a phone" width="200"></p>

<sub>Video thumbnails and frames are blurred in these screenshots; they belong to their channels.</sub>
<!-- /top -->

## Running it

**Hosted version:** https://arabiya-immersion.vercel.app works in any browser with nothing to install. On the hosted site YouTube doesn't let the app read subtitles, so videos show YouTube's own captions in the player; tappable subtitles need the Android app or the version below that runs on your computer.

Requires [Node.js](https://nodejs.org) (any recent version). No install step and no internet needed after setup (except for YouTube and AI).

- **Windows:** double-click `start.bat`
- **Any OS:** `node tools/serve.mjs 8655` then open http://localhost:8655

The first visit shows a short introduction and a two-minute setup (your goal, level and daily goal). After that the app builds your decks (about 33,000 cards), which takes 10–30 seconds.

Use **Chrome or Edge**. They give the best Arabic text-to-speech, and their speech recognition (ar-SA) is used for the speaking exercises and the Pronunciation Coach.

**Typing Arabic:** no Arabic keyboard needed. Answer boxes turn English keys into Arabic as you type:

- one vowel is a short vowel mark, two are a long vowel: `kitaab` → كِتاب, `salaam` → سَلام
- a doubled consonant is a shadda: `mudarris` → مُدَرِّس
- `th kh sh dh gh` are ث خ ش ذ غ; `3` is ع, `2` or `'` is the hamza or alif, `@` (or `p`) is ة: `madrasa@` → مَدرَسَة
- capitals give the emphatic letters (`S D T Z H` → ص ض ط ظ ح)

Settings also offer the standard Arabic keyboard layout, or turn the conversion off if you use an Arabic keyboard. Answers are checked without the vowel marks, so كتاب and كِتَاب both count.

## Android app

`dist/ArabiyaImmersion.apk` is the whole app for Android 8 or newer, working offline. It installs next to the Japanese, Chinese and Korean apps (its own package, `com.arabiya.immersion`) and adds an **Arabic word widget**.

**Installing:** copy the APK to your phone and open it. Android will ask you to allow installing apps from that source (for example from Files or Chrome). The first launch builds the decks, which takes about a minute.

**If the phone blocks the APK** (Samsung *Auto Blocker*, or Google Play Protect saying it is from an unknown developer): those protections only allow apps from Google Play or the Galaxy Store, so a downloaded APK can't get past them. Install the website as an app instead. Open https://arabiya-immersion.vercel.app in Chrome on the phone and tap **📲 Install app** (or Chrome menu ⋮ → *Add to Home screen* → *Install*). It gets its own icon, opens full-screen and works offline. On iPhone, use Safari: Share → *Add to Home Screen*. If you still want the APK, the phone's owner can turn Auto Blocker off for a moment in *Settings → Security and privacy → Auto Blocker*, install it, then turn it back on.

**Word widget:** long-press the home screen → Widgets → Arabiya Immersion → **Arabic word card**. You can also open the app's Settings → *Word widget & lock screen*.

- Choose the level: A1 to C2. Words come in order of frequency, and the widget remembers where you are.
- It shows the word with its vowel marks, its transliteration, its root, its meaning and a short example sentence with its translation.
- 🔊 speaks the word and the sentence. ▶| moves to the next one. Tapping the word opens it in the app's dictionary.
- **Next word every time you unlock** (on by default), a lock-screen card with 🔊 Listen and Next, and optionally the word drawn as your lock-screen wallpaper.
- For the voice, the phone needs an Arabic text-to-speech voice: Settings → System → Languages → Text-to-speech → Speech Services by Google → install Arabic.

**Differences from the desktop version:** voice uses Android's text-to-speech; speech recognition uses the phone's recogniser; backups are saved through Android's "Save as" screen; YouTube's own Arabic captions are read when the video plays and turned into tappable subtitles; AI requests go straight from the phone (a model on your PC works through its network address, e.g. `http://192.168.1.20:11434/v1`).

**Building the APK** (Windows):

```
powershell -ExecutionPolicy Bypass -File android\build-apk.ps1
```

- **Requirements:** JDK 17 (in `%USERPROFILE%\.jdks`), the Android SDK (platform 34 and build-tools 34) and Gradle 8.7 (in `%USERPROFILE%\.gradle-dist`).
- **What the script does:** it regenerates the widget data (`tools/build-widget-data.mjs`), copies the web app into the APK, and signs it with the key in `android/keystore/`.
- **The signing key:** created the first time the script runs. Back it up and keep it private: updates installed over the app must be signed with the same key.

## What's inside

| Area | Features |
|---|---|
| **SRS (Anki replacement)** | FSRS-5 scheduler, decks and subdecks, deck option presets, custom study, filtered decks, card browser with Anki search syntax, editable note types (cloze, type-in, transliteration and TTS filters), images, flags, suspend, bury, undo, CSV import/export, backup/restore, statistics |
| **Premade decks** | The alphabet (28 letters in their four shapes, vowel marks, reading + listen-and-type); 9,000 words graded A1 to C2 (recognition, listening, production); 1,098 roots (meaning + handwriting); 151 grammar points; listening and shadowing sentences. New cards arrive in curriculum order. |
| **Alphabet** | Letter chart (every letter with the three short vowels, the long vowels and sukūn) with sound, letters and their shapes, a "join letters" builder, vowel marks, dots and letter families, reading rules (sun and moon letters, tā' marbūṭa, hamza), letter quiz, ك/ق and other look-alike drills, listen-and-type, keyboard guide |
| **Roots** | Explorer by level, the root's core meaning, its patterns filled in (فَعَلَ, فَاعِل, مَفْعُول, مَفْعَل, forms II, V and X), every word in the app built from it, example sentences, handwriting practice |
| **Vocabulary / Grammar** | A1–C2 lists with status, root, plural and quizzes; grammar reference A1–C2 with explanations and fully vowelled audio examples |
| **Reading** | Graded passages A1–C2 with questions (A1–A2 fully vowelled), a reader for any pasted text or .txt/.srt file, read-aloud, unknown-word highlighting |
| **Listening** | Dictation, comprehension, minimal pairs (س/ص, ت/ط, ك/ق, ه/ح, ع/أ, short and long vowels, shadda), speed control |
| **Speaking** | Shadowing with recording and a score, conversation prompts with model answers, an Arabic pronunciation guide |
| **Pronunciation Coach** | Shows how every word is said, checks your recording letter by letter with tips for the throat and emphatic letters, drills the emphatic/plain pairs, checks the rising or falling end of statements and questions, and compares your melody with native clips you mined |
| **Writing** | Spelling (listen → write the word; vowel marks optional, tricky words come up more), translation drills, journal with vowel and transliteration preview, handwriting of words and roots with a check of your strokes |
| **Series & Video** | Live feeds of Arabic series, cartoons, documentaries, vlogs, food, music, travel and learner videos (easy / medium / hard), Shorts, and a full **Arabic YouTube** section. YouTube's Arabic captions become lyric-style subtitles: transliteration above each word, the word with its prefixes and endings, a short meaning below, and the English line. Click any word to look it up. |
| **Subtitle player** | Local video/audio or YouTube with your own Arabic subtitles (.srt/.ass/.vtt), blur/hide modes, auto-pause, line loop, sentence mining with screenshot and audio |
| **Dictionary** | Wiktionary (27,577 entries) with English meanings: search in Arabic (with or without vowel marks, with prefixes and endings: وسيارتها finds سيارة), English or transliteration; root, plural, verb form, sentence breakdown and example sentences |
| **Level tests** | Mock tests for A1 to C2 with listening (الاستماع), reading (القراءة) and language use (اللغة) sections, scored out of 300 with a pass mark of 180, and practice per section (vocabulary, fill the gap, little words, grammar, reading, listening) |
| **Real-life situations** | 14 everyday scenes (greetings, introductions, café, restaurant, market, shopping, directions, train, hotel, doctor, plans, work, phone, small talk) with fully vowelled key phrases, a model conversation, a quiz, a speaking step and a roleplay |
| **Games** | Match pairs, Ear training, Preposition pop (real sentences with a missing في, من, إلى, على, عن, مع…) and Word rush (meanings, or root meanings from B1), for every level. Mistakes feed Weak Spots. |
| **Streaks, XP & league** | XP, levels, daily goal ring, streak with freezes, daily quests, badges and a weekly league against your own past weeks |
| **Progress & Weak Spots** | Every missed word, grammar point and root is tracked, pulled back into reviews and collected in the `⚠ Weak Spots` deck. Readiness score per level. |
| **My Material** | Paste text or upload .txt, .pdf, .eml, .srt, .vtt, .html or .md. Extracts vocabulary and grammar by level, breaks down sentences and builds drills; with AI also summaries, translations and a roleplay. |
| **Simulators** | Voice roleplays in Arabic: job interview, residence permit interview, university admission interview, clinic visit, business pitch, an OPI-style speaking test, or one built from your own material. The examiner interrupts, reacts to silence, and grades fillers and pace. |
| **Look & feel** | Card-based design with Jamal the camel as a guide, right-to-left Arabic everywhere, light and dark mode, a bottom tab bar on phones. Settings for vowel marks (always, hide on known words, never), transliteration (always, hide over known words, on hover, never) and the English-keys-to-Arabic typing. |

**AI features (optional):** choose any AI under **Settings → AI**: Anthropic (Claude), OpenAI, Google Gemini, OpenRouter, Groq, DeepSeek, Mistral, or a local model (Ollama, LM Studio, any OpenAI-compatible server). Everything else works without it. Keys are stored only in your browser and sent only to the provider you choose.

## Your data

Everything is stored in your browser (IndexedDB) on this computer. Use **Settings → Export backup** regularly, since clearing browser data erases your progress.

## Rebuilding the data (optional)

The `data/` folder is already built. To refresh it from the upstream sources (the Wiktionary extract is about 870 MB):

```
python tools/fetch-data.py
node tools/parse-kaikki.mjs
node --max-old-space-size=6000 tools/build-data.mjs
```

`tools/test-tok.mjs` prints how the word splitter reads a set of sample sentences (prefixes, stem and endings, dictionary form, vowels, meaning).

## Limitations

- **Levels:** there is no official CEFR word list for Arabic. Words are graded A1 to C2 by how often they appear in film subtitles and Tatoeba sentences, so the levels are estimates. Mock tests are a practice approximation, not an official exam.
- **Vowel marks:** written Arabic usually leaves out the short vowels. The situations, course lessons, grammar examples and the A1–A2 reading passages are vowelled by hand. Everywhere else (dictionary sentences, B1+ passages, YouTube captions, your own texts) the app fills the vowels in from the dictionary, so a word with two readings (عَلِمَ "he knew" / عِلْم "knowledge") can get the wrong one, and case endings are mostly left out.
- **Word splitter:** separates و ف ب ك ل س ال and the pronoun endings with rules and the dictionary. It can mis-split rare forms, names and dialect words.
- **Dialects:** the course teaches Modern Standard Arabic. Series and YouTube videos are often in a dialect (Egyptian, Levantine, Gulf, Maghrebi), which the dictionary only partly covers.
- **Handwriting check:** compares your strokes with the shape of the word. It catches wrong or missing letters well, but a missing or extra dot (ع/غ, ر/ز, ة/ه) is not always noticed, so check the dots yourself against the green letters.
- **Speech recognition:** uses the browser's online service (Chrome/Edge only). The Pronunciation Coach measures pitch from your recording; it cannot see your mouth or throat, so placement is given as tips.
- **YouTube:** live feeds need the local server (`start.bat`) or the Android app. When a video has no Arabic subtitles, YouTube's auto-translation is used; videos with no subtitles in any language are hidden. Auto-translation can be refused for a while when YouTube or Google are busy, and the app then tries again by itself.
- **Text-to-speech:** quality depends on the Arabic voices installed in your system or browser.

## Licences of bundled data

- Dictionary, word list, roots and some example sentences: Wiktionary, extracted by [kaikki.org](https://kaikki.org), CC BY-SA 4.0 and GFDL
- Example sentences: Tatoeba, CC BY 2.0 FR
- Word frequencies: FrequencyWords (hermitdave), from OpenSubtitles, CC BY-SA 4.0
- pdf.js: Apache 2.0
- Anthropic TypeScript SDK: MIT

The alphabet lessons, typing scheme, transliteration, word splitter, grammar explanations, reading passages, scenes and prompts are original to this project.
