// The course path. Three kinds of lessons:
//  • talk  — short phrase lessons ("Start talking"): learn → say it → use it in a conversation
//  • scene — the 14 real-life situations (content in scenes.js), same lesson flow
//  • pics  — picture vocabulary from photos of the Arab world: picture choice → say it → swipe review
// Photos are English-Wikipedia article titles; js/photos.js fetches each article's free-licence lead photo.
// Phrase fields: j = Arabic, r = transliteration (optional, made automatically when missing), e = English, u = Urdu,
// s = part the learner already knows (shown dark on the "Say it" screen; the rest is what they say), p = photo.
import { SCENES } from './scenes.js';
import { translit } from '../arabic.js';

const TALK = [
  { id: 'hello', title: 'Say hello and thank you', jp: 'السَّلَامُ عَلَيْكُمْ', photo: 'Sheikh Zayed Grand Mosque',
    intro: 'The words you will use every single day.',
    phrases: [
      { j: 'السَّلَامُ عَلَيْكُمْ!', e: 'Peace be upon you! (hello)', u: 'السلام علیکم!' },
      { j: 'وَعَلَيْكُمُ السَّلَامُ!', e: 'And upon you peace! (the reply)', u: 'وعلیکم السلام!' },
      { j: 'مَرْحَبًا!', e: 'Hi! / Hello!', u: 'ہیلو!' },
      { j: 'شُكْرًا جَزِيلًا!', e: 'Thank you very much!', u: 'بہت بہت شکریہ!', s: 'شُكْرًا' },
      { j: 'عَفْوًا.', e: "You're welcome. / Excuse me.", u: 'کوئی بات نہیں۔ / معاف کیجیے۔' },
      { j: 'مَعَ السَّلَامَةِ!', e: 'Goodbye! (go with safety)', u: 'خدا حافظ!' },
      { j: 'إِلَى اللِّقَاءِ!', e: 'See you!', u: 'پھر ملیں گے!' },
    ],
    tip: { text: 'Greetings come in pairs: every greeting has its own answer. To صباح الخير (morning of goodness) you answer صباح النور (morning of light):', ex: 'صَبَاحُ النُّورِ!', en: 'Good morning! (reply)' },
    tasks: [['Greet them', 'السَّلَامُ عَلَيْكُمْ'], ['Thank them', 'شُكْرًا']],
    dialogue: [
      ['A', 'السَّلَامُ عَلَيْكُمْ!', 'Peace be upon you!'],
      ['B', 'وَعَلَيْكُمُ السَّلَامُ!', 'And upon you peace!', 'Reply to the greeting'],
      ['A', 'هٰذِهِ هَدِيَّةٌ لَكَ.', 'This is a present for you.'],
      ['B', 'شُكْرًا جَزِيلًا!', 'Thank you very much!', 'Thank them'],
      ['A', 'عَفْوًا. مَعَ السَّلَامَةِ!', "You're welcome. Goodbye!"],
    ], partner: 'Neighbour' },
  { id: 'introduce', title: 'Introduce yourself', jp: 'التَّعَارُف', photo: 'Petra',
    intro: 'Your name, where you are from and what you do.',
    phrases: [
      { j: 'اسْمِي عَلِيّ.', e: 'My name is Ali.', u: 'میرا نام علی ہے۔', s: 'اسْمِي' },
      { j: 'أَنَا مِنْ بَاكِسْتَان.', e: "I'm from Pakistan.", u: 'میں پاکستان سے ہوں۔', s: 'أَنَا مِنْ' },
      { j: 'أَنَا طَالِب.', e: "I'm a student. (a woman says طالبة)", u: 'میں طالب علم ہوں۔', s: 'أَنَا' },
      { j: 'أَنَا مُهَنْدِس.', e: "I'm an engineer.", u: 'میں انجینیئر ہوں۔', s: 'أَنَا' },
      { j: 'مَا اسْمُكَ؟', e: 'What is your name?', u: 'آپ کا نام کیا ہے؟' },
      { j: 'مِنْ أَيْنَ أَنْتَ؟', e: 'Where are you from?', u: 'آپ کہاں سے ہیں؟' },
      { j: 'تَشَرَّفْنَا!', e: 'Pleased to meet you!', u: 'آپ سے مل کر خوشی ہوئی!' },
    ],
    tip: { text: 'Arabic has no word for "am / is / are" in the present. "I (am) from Pakistan" is just:', ex: 'أَنَا مِنْ بَاكِسْتَان.', en: "I'm from Pakistan." },
    tasks: [['Say your name', 'اسْمِي'], ['Say where you are from', 'أَنَا مِنْ']],
    dialogue: [
      ['A', 'مَرْحَبًا! مَا اسْمُكَ؟', 'Hello! What is your name?'],
      ['B', 'اسْمِي عَلِيّ. وَأَنْتَ؟', 'My name is Ali. And you?', 'Say your name'],
      ['A', 'أَنَا خَالِد. مِنْ أَيْنَ أَنْتَ؟', "I'm Khalid. Where are you from?"],
      ['B', 'أَنَا مِنْ بَاكِسْتَان.', "I'm from Pakistan.", 'Say where you are from'],
      ['A', 'أَهْلًا وَسَهْلًا! تَشَرَّفْنَا.', 'Welcome! Pleased to meet you.'],
      ['B', 'تَشَرَّفْنَا!', 'Pleased to meet you!', 'Say you are pleased to meet them'],
    ], partner: 'New classmate', mine: { pattern: 'أَنَا مِنْ', en: 'Use أنا من … to say where you are from.' } },
  { id: 'understand', title: "When you don't understand", jp: 'لَا أَفْهَمُ', photo: 'Al-Azhar Mosque',
    intro: 'Ask people to slow down, repeat, or explain a word.',
    phrases: [
      { j: 'فَهِمْتُ.', e: 'I understand. / Got it.', u: 'میں سمجھ گیا۔' },
      { j: 'لَا أَفْهَمُ.', e: "I don't understand.", u: 'مجھے سمجھ نہیں آیا۔' },
      { j: 'أَعِدْ مِنْ فَضْلِكَ.', e: 'Repeat, please.', u: 'براہ کرم دوبارہ کہیں۔', s: 'أَعِدْ' },
      { j: 'تَكَلَّمْ بِبُطْءٍ مِنْ فَضْلِكَ.', e: 'Speak slowly, please.', u: 'براہ کرم آہستہ بولیں۔', s: 'تَكَلَّمْ بِبُطْءٍ' },
      { j: 'مَا مَعْنَى هٰذِهِ الْكَلِمَةِ؟', e: 'What does this word mean?', u: 'اس لفظ کا کیا مطلب ہے؟', s: 'مَا مَعْنَى' },
      { j: 'هَلْ تَتَكَلَّمُ الْإِنْجْلِيزِيَّةَ؟', e: 'Do you speak English?', u: 'کیا آپ انگریزی بولتے ہیں؟' },
      { j: 'كَيْفَ نَقُولُ … بِالْعَرَبِيَّةِ؟', e: 'How do we say … in Arabic?', u: '… کو عربی میں کیسے کہتے ہیں؟' },
    ],
    tip: { text: 'To ask what any word means, put it after ما معنى:', ex: 'مَا مَعْنَى "رَخِيص"؟', en: 'What does "rakhīṣ" mean?' },
    tasks: [['Ask them to repeat', 'أَعِدْ'], ['Say that you understood', 'فَهِمْتُ']],
    dialogue: [
      ['A', 'اكْتُبِ اسْمَكَ هُنَا مِنْ فَضْلِكَ.', 'Write your name here, please.'],
      ['B', 'عَفْوًا، أَعِدْ مِنْ فَضْلِكَ.', 'Sorry, repeat please.', 'Ask them to repeat'],
      ['A', 'اكْتُبِ اسْمَكَ هُنَا.', 'Write your name here.'],
      ['B', 'آه، فَهِمْتُ.', 'Ah, I understand.', 'Say you understand'],
    ], partner: 'Receptionist', mine: { pattern: 'مَا مَعْنَى', en: 'Use ما معنى …؟ to ask what a word means.' } },
  { id: 'numbers', title: 'Numbers and money', jp: 'بِكَمْ هٰذَا؟', photo: 'Khan el-Khalili',
    intro: 'Count to ten, ask prices and pay.',
    phrases: [
      { j: 'وَاحِد، اثْنَان، ثَلَاثَة', e: 'one, two, three', u: 'ایک، دو، تین' },
      { j: 'أَرْبَعَة، خَمْسَة، سِتَّة', e: 'four, five, six', u: 'چار، پانچ، چھ' },
      { j: 'سَبْعَة، ثَمَانِيَة، تِسْعَة، عَشَرَة', e: 'seven, eight, nine, ten', u: 'سات، آٹھ، نو، دس' },
      { j: 'بِكَمْ هٰذَا؟', e: 'How much is this?', u: 'یہ کتنے کا ہے؟' },
      { j: 'هذا غالٍ!', e: "That's expensive!", u: 'یہ مہنگا ہے!' },
      { j: 'عِشْرُونَ رِيَالًا.', e: 'Twenty riyals.', u: 'بیس ریال۔' },
      { j: 'هَلْ عِنْدَكَ فَكَّة؟', e: 'Do you have change?', u: 'کیا آپ کے پاس کھلے پیسے ہیں؟' },
    ],
    tip: { text: 'Arabic has its own digits: ٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩. You will see them on prices and signs, written left to right like ours:', ex: '٢٥ رِيَالًا', en: '25 riyals' },
    tasks: [['Ask the price', 'بِكَمْ'], ['Say it is expensive', 'غَالٍ']],
    dialogue: [
      ['B', 'بِكَمْ هٰذَا؟', 'How much is this?', 'Ask the price'],
      ['A', 'خَمْسُونَ دِرْهَمًا.', 'Fifty dirhams.'],
      ['B', 'هٰذَا غَالٍ! أَرْبَعُونَ؟', "That's expensive! Forty?", 'Say it is expensive and offer forty'],
      ['A', 'طَيِّب، أَرْبَعُونَ.', 'OK, forty.'],
    ], partner: 'Shopkeeper' },
  { id: 'family', title: 'Talking about family', jp: 'عَائِلَتِي', photo: 'Bedouin',
    intro: 'Mother, father, brothers and sisters — and how many.',
    phrases: [
      { j: 'هٰذَا أَبِي.', e: 'This is my father.', u: 'یہ میرے والد ہیں۔', s: 'هٰذَا' },
      { j: 'هٰذِهِ أُمِّي.', e: 'This is my mother.', u: 'یہ میری والدہ ہیں۔', s: 'هٰذِهِ' },
      { j: 'عِنْدِي أَخٌ وَأُخْتَانِ.', e: 'I have a brother and two sisters.', u: 'میرا ایک بھائی اور دو بہنیں ہیں۔', s: 'عِنْدِي' },
      { j: 'أَنَا مُتَزَوِّج.', e: "I'm married.", u: 'میں شادی شدہ ہوں۔' },
      { j: 'عِنْدِي وَلَدَانِ.', e: 'I have two children.', u: 'میرے دو بچے ہیں۔', s: 'عِنْدِي' },
      { j: 'كَمْ أَخًا عِنْدَكَ؟', e: 'How many brothers do you have?', u: 'آپ کے کتنے بھائی ہیں؟' },
      { j: 'اللّٰهُ يَحْفَظُهُمْ!', e: 'May God protect them!', u: 'اللہ ان کی حفاظت کرے!' },
    ],
    tip: { text: 'Arabic has a special form for "two": add ان. أخت (sister) → أختان (two sisters), ولد (child) → ولدان:', ex: 'عِنْدِي أُخْتَانِ.', en: 'I have two sisters.' },
    tasks: [['Say how many brothers you have', 'عِنْدِي'], ['Introduce your mother', 'هٰذِهِ أُمِّي']],
    dialogue: [
      ['A', 'هَلْ عِنْدَكَ إِخْوَة؟', 'Do you have brothers and sisters?'],
      ['B', 'نَعَمْ، عِنْدِي أَخٌ وَأُخْت.', 'Yes, I have a brother and a sister.', 'Say your brothers and sisters'],
      ['A', 'مَا شَاءَ اللّٰهُ! وَأَيْنَ يَسْكُنُونَ؟', 'Lovely! And where do they live?'],
      ['B', 'يَسْكُنُونَ فِي لَاهُور مَعَ أُمِّي وَأَبِي.', 'They live in Lahore with my mother and father.', 'Say where they live'],
    ], partner: 'Friend', mine: { pattern: 'عِنْدِي', en: 'Use عندي … for "I have …".' } },
  { id: 'table', title: 'At the table', jp: 'بِالْهَنَاءِ وَالشِّفَاء', photo: 'Mansaf',
    intro: 'What to say before, during and after a meal as a guest.',
    phrases: [
      { j: 'بِسْمِ اللّٰهِ.', e: 'In the name of God. (before eating)', u: 'بسم اللہ۔' },
      { j: 'الطَّعَامُ لَذِيذٌ جِدًّا!', e: 'The food is very tasty!', u: 'کھانا بہت مزیدار ہے!', s: 'الطَّعَامُ' },
      { j: 'تفضل، كُل.', e: 'Please, eat. (to a man)', u: 'تشریف رکھیں، کھائیں۔' },
      { j: 'شَبِعْتُ، الْحَمْدُ لِلّٰهِ.', e: "I'm full, thank God.", u: 'میرا پیٹ بھر گیا، الحمد للہ۔' },
      { j: 'سَلِمَتْ يَدَاكَ!', e: 'Bless your hands! (to the cook)', u: 'آپ کے ہاتھ سلامت رہیں!' },
      { j: 'بِالْهَنَاءِ وَالشِّفَاء!', e: 'Enjoy your meal! (with health)', u: 'نوش جان!' },
      { j: 'لَا، شُكْرًا.', e: 'No, thank you.', u: 'نہیں، شکریہ۔' },
    ],
    tip: { text: 'After a good meal, thank the person who cooked with سلمت يداك ("may your hands be safe"). To a woman say سلمت يداكِ:', ex: 'سَلِمَتْ يَدَاكَ يَا خَالَتِي!', en: 'Bless your hands, auntie!' },
    tasks: [['Say it is delicious', 'لَذِيذٌ'], ["Say you're full", 'شَبِعْتُ'], ['Thank the cook', 'سَلِمَتْ يَدَاكَ']],
    dialogue: [
      ['A', 'تفضل، كُل!', 'Please, eat!'],
      ['B', 'بِسْمِ اللّٰهِ. الطَّعَامُ لَذِيذٌ جِدًّا!', 'In the name of God. The food is very tasty!', 'Say it is delicious'],
      ['A', 'خُذْ أَكْثَرَ!', 'Have some more!'],
      ['B', 'شَبِعْتُ، الْحَمْدُ لِلّٰهِ. سَلِمَتْ يَدَاكَ!', "I'm full, thank God. Bless your hands!", "Say you're full and thank the cook"],
    ], partner: "Friend's mother" },
];

// Picture vocabulary: [Arabic, transliteration, transliteration, English, Urdu, photo]
const P = (w, e, u, ph) => { const r = translit(w); return [w, r, r, e, u, ph]; };
const PICS = [
  { id: 'food', title: "Food you'll want to order", jp: 'الطَّعَامُ', photo: 'Hummus', words: [
    P('حُمُّص', 'hummus', 'حمص (چنے کی چٹنی)', 'Hummus'),
    P('فَلَافِل', 'falafel', 'فلافل (چنے کے پکوڑے)', 'Falafel'),
    P('شَاوَرْمَا', 'shawarma', 'شوارما', 'Shawarma'),
    P('كَبْسَة', 'kabsa (spiced rice)', 'کبسہ (مصالحے دار چاول)', 'Kabsa'),
    P('مَنْسَف', 'mansaf (lamb and rice)', 'منسف (گوشت اور چاول)', 'Mansaf'),
    P('كُسْكُس', 'couscous', 'کُسکُس', 'Couscous'),
    P('تَمْر', 'dates', 'کھجور', 'Date palm'),
    P('خُبْز', 'bread', 'روٹی', 'Khubz'),
    P('كُنَافَة', 'kunafa (sweet)', 'کنافہ (میٹھا)', 'Knafeh'),
    P('قَهْوَة', 'coffee', 'قہوہ', 'Arabic coffee') ] },
  { id: 'town', title: 'Around town', jp: 'الْمَدِينَة', photo: 'Medina of Fez', words: [
    P('سُوق', 'market', 'بازار', 'Khan el-Khalili'),
    P('مَسْجِد', 'mosque', 'مسجد', 'Sheikh Zayed Grand Mosque'),
    P('مِئْذَنَة', 'minaret', 'مینار', 'Minaret'),
    P('قَلْعَة', 'castle, fortress', 'قلعہ', 'Citadel of Aleppo'),
    P('مَقْهًى', 'café', 'قہوہ خانہ', 'Coffeehouse'),
    P('بُرْج', 'tower', 'برج', 'Burj Khalifa'),
    P('مُسْتَشْفًى', 'hospital', 'ہسپتال', 'Hospital'),
    P('بَنْك', 'bank', 'بینک', 'Bank'),
    P('مَتْحَف', 'museum', 'عجائب گھر', 'Egyptian Museum'),
    P('حَمَّام', 'bathhouse; bathroom', 'حمام', 'Hammam') ] },
  { id: 'transport', title: 'Getting around', jp: 'الْمُوَاصَلَات', photo: 'Dubai Metro', words: [
    P('مِتْرُو', 'metro', 'میٹرو', 'Dubai Metro'),
    P('قِطَار', 'train', 'ٹرین', 'Haramain High-Speed Railway'),
    P('حَافِلَة', 'bus', 'بس', 'Bus'),
    P('سَيَّارَة أُجْرَة', 'taxi', 'ٹیکسی', 'Taxi'),
    P('دَرَّاجَة', 'bicycle', 'سائیکل', 'Bicycle'),
    P('مَطَار', 'airport', 'ہوائی اڈہ', 'Hamad International Airport'),
    P('سَفِينَة', 'ship', 'جہاز (بحری)', 'Felucca'),
    P('جِسْر', 'bridge', 'پل', 'Bridge') ] },
  { id: 'house', title: 'In an Arab home', jp: 'الْبَيْت', photo: 'Riad (architecture)', words: [
    P('بَيْت', 'house', 'گھر', 'Riad (architecture)'),
    P('فِنْجَان', 'small coffee cup', 'پیالی', 'Arabic coffee'),
    P('دَلَّة', 'coffee pot', 'قہوہ دانی', 'Dallah (coffee pot)'),
    P('سَجَّادَة', 'carpet, rug', 'قالین', 'Carpet'),
    P('فَانُوس', 'lantern', 'لالٹین', 'Fanous'),
    P('مَجْلِس', 'sitting room for guests', 'بیٹھک', 'Majlis'),
    P('إِبْرِيق', 'jug, kettle', 'جگ، کیتلی', 'Teapot'),
    P('نَافِذَة', 'window', 'کھڑکی', 'Mashrabiya') ] },
  { id: 'nature', title: 'Nature and animals', jp: 'الطَّبِيعَة', photo: 'Wadi Rum', words: [
    P('صَحْرَاء', 'desert', 'صحرا', 'Rub\' al Khali'),
    P('جَمَل', 'camel', 'اونٹ', 'Dromedary'),
    P('نَخْلَة', 'palm tree', 'کھجور کا درخت', 'Date palm'),
    P('وَاحَة', 'oasis', 'نخلستان', 'Oasis'),
    P('بَحْر', 'sea', 'سمندر', 'Red Sea'),
    P('نَهْر', 'river', 'دریا', 'Nile'),
    P('جَبَل', 'mountain', 'پہاڑ', 'Mount Sinai'),
    P('صَقْر', 'falcon', 'باز', 'Saker falcon'),
    P('حِصَان', 'horse', 'گھوڑا', 'Arabian horse'),
    P('قِطّ', 'cat', 'بلی', 'Cat') ] },
  { id: 'culture', title: 'Festivals and culture', jp: 'الثَّقَافَة', photo: 'Ramadan', words: [
    P('رَمَضَان', 'Ramadan', 'رمضان', 'Ramadan'),
    P('عِيد', 'festival, Eid', 'عید', 'Eid al-Fitr'),
    P('خَطّ', 'calligraphy', 'خطاطی', 'Arabic calligraphy'),
    P('عُود', 'oud (lute)', 'عود (ساز)', 'Oud'),
    P('حِنَّاء', 'henna', 'مہندی', 'Henna'),
    P('خَيْمَة', 'tent', 'خیمہ', 'Bedouin'),
    P('شِعْر', 'poetry', 'شاعری', 'Arabic poetry'),
    P('دَبْكَة', 'dabke (line dance)', 'دبکہ (رقص)', 'Dabke'),
    P('بَخُور', 'incense', 'بخور', 'Bakhoor'),
    P('قُرْآن', 'the Qurʾān', 'قرآن', 'Quran') ] },
];

// scene photos (shown on the situation tiles and lesson headers)
export const SCENE_PHOTO = { greetings: 'Sheikh Zayed Grand Mosque', intro: 'Petra', cafe: 'Arabic coffee', restaurant: 'Mansaf', market: 'Khan el-Khalili', shopping: 'Dubai Mall',
  directions: 'Medina of Fez', train: 'Ramses Station', hotel: 'Burj Al Arab', doctor: 'Hospital', plans: 'Corniche (Abu Dhabi)', work: 'Kingdom Centre',
  phone: 'Mobile phone', smalltalk: 'Muscat, Oman' };
export const SCENE_TAGS = { greetings: 'daily', intro: 'daily', cafe: 'food', restaurant: 'food', market: 'shopping', shopping: 'shopping', directions: 'travel',
  train: 'travel', hotel: 'travel', doctor: 'daily', plans: 'daily', work: 'work', phone: 'work', smalltalk: 'daily' };

const sceneLesson = s => ({ id: s.id, kind: 'scene', title: s.title, jp: s.jp, photo: SCENE_PHOTO[s.id], intro: s.intro, level: s.level, emoji: s.emoji,
  phrases: s.phrases.map(([j, e, u]) => ({ j, e, u })),
  dialogue: s.dialogue.map(([w, j, e]) => [w, j, e, w === 'B' ? e : '']),
  tasks: [], partner: s.partner, role: s.role });
const picLesson = p => ({ id: 'pic-' + p.id, kind: 'pics', title: p.title, jp: p.jp, photo: p.photo, intro: `${p.words.length} words with photos from the Arab world.`,
  phrases: p.words.map(([j, k, r, e, u, ph]) => ({ j, k, r, e, u, p: ph })) });

export const SECTIONS = [
  { id: 's1', title: 'Start talking', sub: 'Your first conversations', lessons: TALK.map(l => ({ ...l, kind: 'talk' })) },
  { id: 's2', title: 'Words around you', sub: 'Picture vocabulary from the Arab world', lessons: PICS.map(picLesson) },
  { id: 's3', title: 'Out and about', sub: 'Real-life situations', lessons: SCENES.map(sceneLesson) },
];
export const ALL_LESSONS = SECTIONS.flatMap(s => s.lessons.map(l => ({ ...l, section: s.id })));
export const lessonById = id => ALL_LESSONS.find(l => l.id === id);
export const PICTURE_WORDS = PICS.flatMap(p => p.words.map(([j, k, r, e, u, ph]) => ({ j, k, r, e, u, p: ph, set: p.id })));
