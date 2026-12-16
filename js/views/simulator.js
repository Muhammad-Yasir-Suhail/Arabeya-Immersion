// Voice-first roleplay simulators for high-stakes moments (job & caregiver interviews, immigration/visa
// screening, clinic visits, executive pitches, OPI-style speaking test). With AI turned on (any provider), the model plays the
// examiner: follows up, interrupts long or vague answers, and grades on a rubric. Without one, a scripted
// examiner runs with local measurements (fillers, speed, response time, pitch variation).
import { LEVELS, lvName } from '../levels.js';
import { kv, setKv } from '../store.js';
import { esc, toast, sample } from '../util.js';
import { speak, stopSpeaking, canRecognize, readingOf, furiganaHtml, loadTokenizer, bindIME } from '../lang.js';
import { aiAvailable, streamText, askJSON, aiName } from '../ai.js';
import { track } from '../main.js';
import { logResult, recordMiss } from '../mastery.js';
import { addNote } from '../notes.js';
import { getOrCreateDeck } from '../sched.js';

const RUBRIC_STD = ['Task completion', 'Accuracy (grammar & vocabulary)', 'Fluency', 'Pronunciation & intonation', 'Register (formal Fuṣḥā, polite forms)', 'Comprehension of questions'];
const SCENARIOS = [
  { id: 'job', icon: '💼', name: 'Job interview (مقابلة عمل)', en: 'The HR manager of a company in the Gulf interviews you for an office job.',
    role: 'أنت السيد خالد، مدير الموارد البشرية في شركة متوسطة الحجم في دبي. تجري مقابلة عمل مع متقدم أجنبي لوظيفة مكتبية. كن مهذبا لكن أسئلتك دقيقة. اسأل بالترتيب عن: التعريف بالنفس، سبب التقدم للوظيفة، الخبرة السابقة، نقاط القوة والضعف، سبب الرغبة في العمل في المنطقة العربية، والخطة بعد خمس سنوات. إذا كان الجواب غامضا فاطلب مثالا محددا. تكلم بالفصحى المهذبة.',
    rubric: RUBRIC_STD, questions: ['أهلا وسهلا. هل يمكنك أن تعرّفنا بنفسك باختصار؟', 'لماذا تقدمت لهذه الوظيفة في شركتنا؟', 'ما هي نقاط قوتك ونقاط ضعفك في رأيك؟', 'ما أصعب مشكلة واجهتها في عملك السابق، وكيف حللتها؟', 'لماذا تريد أن تعمل في بلد عربي؟', 'أين ترى نفسك بعد خمس سنوات؟', 'ما رأيك في العمل لساعات إضافية؟', 'أخيرا، هل لديك أي سؤال لنا؟'] },
  { id: 'visa', icon: '🛂', name: 'Immigration / residence interview (مقابلة الإقامة)', en: 'A residence-permit officer checks your purpose of stay, employer and plans.',
    role: 'أنت موظف في إدارة الإقامة وشؤون الأجانب. تراجع طلب إقامة لشخص أجنبي. تكلم بشكل رسمي ومختصر. اسأل بالترتيب عن: سبب القدوم، مدة الإقامة، العنوان، اسم جهة العمل وطبيعة العمل، الراتب، دراسة اللغة العربية، والأسرة. إذا كان الجواب غير واضح أو لا يتفق مع ما سبق فاطلب التوضيح.',
    rubric: ['Clear, consistent answers', 'Accuracy (grammar & vocabulary)', 'Fluency', 'Pronunciation & intonation', 'Comprehension of questions'], questions: ['ما سبب قدومك إلى هذا البلد؟', 'كم من الوقت ستبقى هنا؟', 'أين تسكن الآن؟', 'ما اسم الشركة التي تعمل فيها، وما طبيعة عملك؟', 'كم راتبك الشهري؟', 'أين تعلمت اللغة العربية، وكم من الوقت؟', 'هل جاءت أسرتك معك؟', 'ماذا ستفعل بعد انتهاء الإقامة؟'] },
  { id: 'study', icon: '🎓', name: 'University admission interview (مقابلة القبول)', en: 'A professor interviews you for a scholarship or degree programme at an Arab university.',
    role: 'أنت أستاذ في جامعة عربية. تجري مقابلة مع طالب أجنبي تقدم لمنحة دراسية. كن لطيفا وجادا. اسأل عن: الخلفية الدراسية، سبب اختيار هذا البلد وهذه الجامعة، خطة البحث، مستوى اللغة العربية، والخطة بعد التخرج، ثم تعمق في أجوبته بأسئلة إضافية.',
    rubric: ['Task completion', 'Accuracy (grammar & vocabulary)', 'Fluency', 'Pronunciation & intonation', 'Depth of answers'], questions: ['عرّفنا بنفسك وبدراستك حتى الآن من فضلك.', 'لماذا تريد أن تدرس في بلد عربي؟', 'لماذا اخترت جامعتنا؟', 'ماذا تريد أن تبحث إذا قُبلت عندنا؟', 'كيف تعلمت اللغة العربية؟', 'ما الصعوبات التي تتوقعها أثناء دراستك هنا؟', 'ماذا تخطط أن تفعل بعد التخرج؟'] },
  { id: 'clinic', icon: '🩺', name: 'At the clinic, as the patient (عند الطبيب)', en: 'A doctor asks about your symptoms. Describe them clearly.',
    role: 'أنت طبيب باطنية. تفحص مريضا (المتعلم). اسأل بالترتيب عن: الأعراض، منذ متى، شدة الألم من واحد إلى عشرة، الحرارة، الحساسية من الأدوية، الأدوية التي يأخذها، والأكل والنوم. اسأل أسئلة إضافية حسب الأجوبة ثم اشرح باختصار. إذا استخدمت كلمة طبية صعبة فأعد قولها بكلمات بسيطة.',
    rubric: ['Describing symptoms clearly', 'Accuracy (grammar & vocabulary)', 'Fluency', 'Pronunciation & intonation', 'Comprehension of questions'], questions: ['أهلا. مِمَّ تشكو؟', 'منذ متى وأنت تشعر بهذا؟', 'من واحد إلى عشرة، كم شدة الألم؟', 'هل عندك حرارة؟', 'هل عندك حساسية من أي دواء؟', 'هل تأخذ أي أدوية الآن؟', 'كيف أكلك ونومك هذه الأيام؟'] },
  { id: 'pitch', icon: '📈', name: 'Business pitch (عرض تجاري)', en: 'Pitch your product to skeptical executives.',
    role: 'أنت مدير تنفيذي في شركة كبيرة. المتعلم يعرض عليك منتج شركته أو خدمتها. أنت مهذب لكنك متشكك. اسأل بصرامة عن الأرقام المحددة، والفرق عن المنافسين، وأمثلة النجاح، والمخاطر، والسعر، ولماذا يجب استخدامه الآن. إذا كان الكلام طويلا جدا فقاطعه واطلب الخلاصة.',
    rubric: ['Persuasiveness & structure', 'Accuracy (grammar & vocabulary)', 'Fluency', 'Business register (formal Arabic)', 'Handling tough questions'], questions: ['هل يمكنك أن تعرّفنا بمنتجك باختصار؟', 'ما الفرق بينه وبين منتجات المنافسين؟', 'هل عندك أمثلة نجاح؟', 'كم السعر تقريبا؟', 'ما المخاطر إذا استخدمنا هذا المنتج؟', 'لماذا يجب أن نستخدمه الآن؟'] },
  { id: 'opi', icon: '🎙', name: 'Speaking test (OPI-style oral exam)', en: 'A standard oral proficiency interview: warm-up, level checks, probes, role-play, wind-down.',
    role: 'أنت ممتحن في اختبار المحادثة باللغة العربية الفصحى (يشبه اختبار ACTFL OPI). أجرِ المقابلة بهذا الترتيب: تمهيد ← تحديد المستوى ← مهام أصعب (وصف، مقارنة، رأي مع أسباب، افتراض) ← لعب أدوار ← ختام، وعدّل صعوبة المواضيع حسب مستوى الممتحَن.',
    rubric: ['Functions & tasks (narrate, describe, argue)', 'Accuracy (grammar & vocabulary)', 'Fluency & discourse (paragraph-length speech)', 'Pronunciation & intonation', 'Comprehension of questions'], opi: true,
    questions: ['ما اسمك، ومن أي بلد أنت؟', 'ماذا تفعل عادة في عطلة نهاية الأسبوع؟', 'صِف لنا المدينة التي تسكن فيها.', 'حدّثنا عن ذكرى لا تنساها من طفولتك.', 'ما الفرق بين طريقة العمل في بلدك وفي البلاد العربية؟', 'ما رأيك في مشكلات البيئة؟ ولماذا؟', 'لو كان عندك سنة كاملة من الوقت الحر، ماذا كنت ستفعل؟'] },
];
const FILLERS = /(^|\s)(اممم*|اه+|يعني|طيب|بصراحة|شو|إيه|يا ?ريت)(?=[\s,.،]|$)/g;
const INTERRUPT_LINES = ['عفوا، هل يمكنك أن تذكر الفكرة الرئيسية فقط؟', 'لحظة من فضلك، ما الخلاصة؟', 'عفوا، ماذا تقصد بالضبط؟'];
const SILENCE_LINES = ['لا بأس، خذ وقتك.', 'هل تريد أن أعيد السؤال؟'];

export async function render(view, params) {
  track('speaking');
  await loadTokenizer();
  const mat = params.material ? kv('materials', []).find(m => String(m.id) === params.material) : null;
  let scenarios = mat?.ai?.roleplay ? [{ id: 'mat', icon: '📄', name: `From your material: ${mat.title}`, en: mat.ai.roleplay.scenario, role: `Roleplay based on the learner's own material.\nScenario: ${mat.ai.roleplay.scenario}\nYou play: ${mat.ai.roleplay.ai_role}\nThe learner plays: ${mat.ai.roleplay.learner_role}\nThe learner's goal: ${mat.ai.roleplay.goal}\nUse the vocabulary and phrases of this material.`, rubric: RUBRIC_STD, questions: [] }, ...SCENARIOS] : SCENARIOS;
  // a real-life situation from Learn → Situations, played as a free conversation
  const scene = params.scene ? (await import('../content/scenes.js')).sceneById(params.scene) : null;
  if (scene) scenarios = [{ id: 'scene', icon: scene.emoji, name: `${scene.title} (${scene.jp})`, en: scene.intro,
    role: `${scene.role}\nعبارات يمكن أن يستخدمها المتعلم: ${scene.phrases.map(p => p[0]).join(' / ')}\nتكلم بجمل قصيرة وطبيعية، وأعطِ المتعلم فرصا كثيرة للكلام.`,
    rubric: ['Task completion', 'Accuracy (grammar & vocabulary)', 'Fluency', 'Politeness & register', 'Comprehension'], questions: scene.dialogue.filter(d => d[0] === 'A').map(d => d[1]) }, ...scenarios];
  // a course lesson ("Free talk with AI") or a topic the learner created themselves
  const lesson = params.lesson ? (await import('../content/course.js')).lessonById(params.lesson) : null;
  if (lesson) scenarios = [{ id: 'lesson', icon: '💬', name: lesson.title, en: lesson.intro,
    role: `أنت «${lesson.partner || 'صديق'}». تحدّث مع متعلم مبتدئ حديثا قصيرا بعربية فصحى سهلة جدا. الموضوع: ${lesson.title}\nعبارات يمكن أن يستخدمها المتعلم: ${lesson.phrases.map(p => p.j).join(' / ')}`,
    rubric: ['Task completion', 'Accuracy (grammar & vocabulary)', 'Fluency', 'Politeness & register', 'Comprehension'], questions: (lesson.dialogue || []).filter(d => d[0] === 'A').map(d => d[1]) }, ...scenarios];
  if (params.topic) scenarios = [{ id: 'topic', icon: '✏️', name: params.topic, en: params.role ? `You talk with: ${params.role}` : 'Your own roleplay topic',
    role: `الموقف: ${params.topic}\nدورك: ${params.role || 'شخص عربي طبيعي يتحدث مع المتعلم في هذا الموقف'}\nتحدّث بشكل طبيعي يناسب الموقف، وأعطِ المتعلم فرصا كثيرة للكلام.`,
    rubric: ['Task completion', 'Accuracy (grammar & vocabulary)', 'Fluency', 'Politeness & register', 'Comprehension'], questions: [] }, ...scenarios];
  const s = { level: 3, difficulty: 'realistic', furigana: true, english: false, ...kv('simSettings', {}) };
  if (scene) s.level = Math.min(s.level, scene.level || s.level);
  if (lesson) s.level = 1;
  view.innerHTML = `<h1>Career &amp; Exam Simulators</h1><p class="sub">Voice-first roleplays for the moments that matter. Speak your answers; the examiner follows up, interrupts long or vague answers, and grades you at the end.</p>
    ${aiAvailable() ? `<div class="notice small">AI examiner on (${esc(aiName())}): unscripted follow-ups and full rubric grading with corrections.</div>` : '<div class="notice small">Scripted examiner (AI is off). You still get local measurements: filler words, speaking speed, response time and pitch variation. Turn on AI in <a href="#/settings">Settings → AI</a> (any provider, or a free local model) for a real conversational examiner and rubric grading.</div>'}
    ${canRecognize() ? '' : '<div class="notice small bad">Speech recognition needs Chrome or Edge — you can still type your answers.</div>'}
    <div class="row" style="margin:12px 0">
      <label class="small">Your level <select data-k="level">${LEVELS.map(l => `<option value="${l}" ${s.level == l ? 'selected' : ''}>${lvName(l)}</option>`).join('')}</select></label>
      <label class="small">Examiner <select data-k="difficulty"><option value="friendly">Friendly</option><option value="realistic">Realistic</option><option value="tough">Tough (interrupts more)</option></select></label>
      <label class="small"><input type="checkbox" data-k="furigana" ${s.furigana ? 'checked' : ''}> Show examiner's text with transliteration</label>
      <label class="small"><input type="checkbox" data-k="english" ${s.english ? 'checked' : ''}> English hint</label></div>
    <div class="grid">${scenarios.map(sc => `<div class="card"><div class="tile-icon">${sc.icon}</div><b>${esc(sc.name)}</b><p class="small muted">${esc(sc.en)}</p><button class="btn primary" data-start="${sc.id}">Start</button></div>`).join('')}</div>
    <h2>Past sessions</h2>${(kv('simHistory', []).slice(0, 10).map(h => `<div class="small">${new Date(h.t).toLocaleString()} · ${esc(h.name)} · <b>${h.score}%</b></div>`).join('')) || '<p class="muted small">None yet.</p>'}`;
  view.querySelector('[data-k=difficulty]').value = s.difficulty;
  view.querySelectorAll('[data-k]').forEach(el => el.onchange = () => { s[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; setKv('simSettings', s); });
  view.querySelectorAll('[data-start]').forEach(b => b.onclick = () => run(view, scenarios.find(x => x.id === b.dataset.start), s));
  if (scene || lesson || params.topic) run(view, scenarios[0], s);
  return () => { stopSpeaking(); window.__simStop?.(); };
}

function systemPrompt(sc, s) {
  const lv = { 1: 'very simple Modern Standard Arabic (A1): short sentences, the most basic words', 2: 'simple Modern Standard Arabic (A2)', 3: 'simple everyday Modern Standard Arabic (B1)', 4: 'natural Modern Standard Arabic (B2)', 5: 'natural Modern Standard Arabic including formal expressions (C1)', 6: 'fluent Modern Standard Arabic including idioms, proverbs and a formal register (C2)', 7: 'fully natural, native-level Modern Standard Arabic (C2)' }[s.level] || 'simple everyday Arabic';
  const style = { friendly: 'Be warm and patient; rephrase if the learner seems lost.', realistic: 'Behave like a real person in this role.', tough: 'Be demanding: press on weak or vague answers, ask for numbers and specifics.' }[s.difficulty];
  return `${sc.role}

Rules:
- Speak ONLY in Arabic (Arabic script), using ${lv}. Use Modern Standard Arabic (Fuṣḥā), not a dialect, with the politeness that fits your role. Add vowel marks (ḥarakāt) only where a word could be misread. Never translate, never explain grammar, never break character.
- One turn = what you say out loud next: at most 2–3 short sentences, ending with one question (unless you are closing).
- React to what the learner actually said. If an answer is vague, off-topic or contradicts something earlier, ask a follow-up about it. ${style}
- If a message says [INTERRUPT], the learner has been talking too long: cut in politely and ask for the main point.
- If a message says [SILENCE], the learner has not answered: check if they are OK or rephrase the question more simply.
- If the learner's text looks garbled, it is a speech-recognition error: respond to the most likely meaning, or ask them to repeat.
- After about ${sc.opi ? 10 : 8} questions, close the conversation naturally in one or two sentences and end your turn with [END].`;
}

function run(view, sc, s) {
  let turns = [], qi = 0, ended = false, listening = false, rec = null, prosody = null, answerStart = 0, aiDoneAt = 0;
  const metrics = [];
  view.innerHTML = `<div class="spread"><a href="#/simulator">← Simulators</a><div class="row"><span class="small muted st"></span><button class="btn" data-finish>Finish &amp; grade</button></div></div>
    <h2 style="margin-top:8px">${sc.icon} ${esc(sc.name)}</h2>
    <div class="card chat" style="max-height:52vh;overflow-y:auto"></div>
    <div class="card" style="margin-top:10px;text-align:center"><div class="live jpf" dir="auto" lang="ar" style="min-height:2em;font-size:18px"></div>
      <div class="row" style="justify-content:center;margin-top:8px"><button class="btn primary lg" data-talk>🎤 Answer</button><button class="btn" data-repeat>↺ Repeat question</button></div>
      <div class="row" style="margin-top:10px"><input class="typed jpf" style="flex:1" dir="auto" lang="ar" placeholder="…or type your answer in Arabic (English keys turn into Arabic letters)"><button class="btn" data-send>Send</button></div></div>`;
  const chat = view.querySelector('.chat'), live = view.querySelector('.live'), st = view.querySelector('.st'), talk = view.querySelector('[data-talk]');
  bindIME(view.querySelector('.typed'));
  const add = (who, text, extra = '') => {
    const d = document.createElement('div'); d.style.margin = '10px 0'; d.style.textAlign = who === 'ai' ? 'left' : 'right';
    d.innerHTML = `<div class="small muted">${who === 'ai' ? sc.icon + ' Examiner' : 'You'}</div><div class="jpf" dir="auto" lang="ar" style="display:inline-block;max-width:85%;text-align:start;padding:8px 12px;border-radius:12px;background:${who === 'ai' ? 'var(--panel2)' : 'var(--accent-soft)'};font-size:17px;line-height:1.9">${who === 'ai' && s.furigana ? furiganaHtml(text) : esc(text)}</div>${extra}`;
    chat.append(d); chat.scrollTop = chat.scrollHeight; return d;
  };
  const say = text => new Promise(res => { aiDoneAt = 0; speak(text.replace('[END]', ''), { onend: () => { aiDoneAt = Date.now(); res(); } }); setTimeout(() => { if (!aiDoneAt) { aiDoneAt = Date.now(); res(); } }, 4000 + text.length * 260); });

  async function examinerTurn(note) {
    if (ended) return;
    talk.disabled = true; st.textContent = 'Examiner is speaking…';
    let text;
    if (aiAvailable()) {
      const bubble = add('ai', '…');
      // the conversation must start with a user turn, so a fixed kickoff message always comes first
      const msgs = [{ role: 'user', content: '(ابدأ المحادثة: سلّم أولا ثم اطرح السؤال الأول.)' }, ...turns.map(t => ({ role: t.who === 'ai' ? 'assistant' : 'user', content: t.text }))];
      if (note) msgs.push({ role: 'user', content: note });
      try {
        text = await streamText({ system: systemPrompt(sc, s), messages: msgs, effort: 'low', maxTokens: 1500, onText: (d, full) => { bubble.querySelector('.jpf').textContent = full; } });
      } catch (e) { bubble.remove(); toast(e.message); text = scripted(note); }
      bubble.remove();
    } else text = scripted(note);
    turns.push({ who: 'ai', text });
    const b = add('ai', text.replace('[END]', ''));
    if (s.english && aiAvailable()) streamText({ messages: [{ role: 'user', content: `Translate into simple English, nothing else:\n${text}` }], effort: 'low', maxTokens: 400 }).then(t => { const e = document.createElement('div'); e.className = 'small muted'; e.textContent = t; b.append(e); }).catch(() => {});
    await say(text);
    if (text.includes('[END]')) { ended = true; st.textContent = 'Interview finished — grading…'; return grade(); }
    talk.disabled = false; st.textContent = 'Your turn — press Answer and speak.';
    armSilence();
  }
  function scripted(note) {
    if (note?.startsWith('[INTERRUPT')) return sample(INTERRUPT_LINES);
    if (note?.startsWith('[SILENCE')) return sample(SILENCE_LINES);
    if (qi >= sc.questions.length) return 'شكرا جزيلا. نكتفي بهذا القدر اليوم. [END]';
    const q = sc.questions[qi++];
    return (qi === 1 ? 'أهلا وسهلا، تفضل بالجلوس. ' : sample(['شكرا. ', 'فهمت. ', 'حسنا. ', ''])) + q;
  }
  let silenceTimer = null;
  const armSilence = () => { clearTimeout(silenceTimer); silenceTimer = setTimeout(() => { if (!listening && !ended && !talk.disabled) examinerTurn('[SILENCE] لم يجب المتعلم منذ 15 ثانية.'); }, 15000); };

  // ----- listening with interruption + live prosody -----
  const limit = { friendly: 70, realistic: 45, tough: 30 }[s.difficulty] * 1000;
  async function listen() {
    if (listening) { finishAnswer(); return; }
    if (!canRecognize()) { toast('Use the text box to answer (speech recognition needs Chrome/Edge).'); return; }
    clearTimeout(silenceTimer); stopSpeaking();
    listening = true; talk.textContent = '■ Done'; live.innerHTML = '<span class="rec-dot"></span> Listening…';
    answerStart = Date.now(); let firstSpeech = 0, finalText = '', lastChange = Date.now(), interrupted = false;
    try { prosody = await startProsody(); } catch { prosody = null; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    rec = new SR(); rec.lang = 'ar-SA'; rec.interimResults = true; rec.continuous = true;
    rec.onresult = e => {
      let interim = ''; finalText = '';
      for (const r of e.results) { if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript; }
      if (!firstSpeech) firstSpeech = Date.now(); lastChange = Date.now();
      live.textContent = finalText + interim;
    };
    rec.onend = () => { if (listening) try { rec.start(); } catch { } };
    rec.start();
    const iv = setInterval(() => {
      if (!listening) { clearInterval(iv); return; }
      const talking = firstSpeech ? Date.now() - firstSpeech : 0;
      if (firstSpeech && Date.now() - lastChange > 2600) finishAnswer();             // natural end of answer
      else if (talking > limit) { interrupted = true; finishAnswer(); }              // talked too long → examiner cuts in
      else if (!firstSpeech && Date.now() - answerStart > 15000) finishAnswer();    // never started
    }, 200);
    run.finish = () => { clearInterval(iv); return { text: live.textContent.replace('Listening…', '').trim(), firstSpeech, interrupted }; };
  }
  async function finishAnswer() {
    if (!listening) return; listening = false; talk.textContent = '🎤 Answer';
    try { rec.onend = null; rec.stop(); } catch { }
    const { text, firstSpeech, interrupted } = run.finish();
    const pros = prosody?.stop(); prosody = null;
    live.textContent = '';
    if (!text) { return examinerTurn('[SILENCE] لم يجب المتعلم.'); }
    submit(text, { latency: firstSpeech && aiDoneAt ? firstSpeech - aiDoneAt : null, duration: Date.now() - (firstSpeech || answerStart), prosody: pros, interrupted });
  }
  function submit(text, m = {}) {
    clearTimeout(silenceTimer);
    const fillers = (text.match(FILLERS) || []).length;
    const morae = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const rate = m.duration ? morae / (m.duration / 60000) : null;
    metrics.push({ text, fillers, morae, rate, latency: m.latency, prosody: m.prosody, interrupted: !!m.interrupted });
    const tags = [fillers ? `${fillers} filler${fillers > 1 ? 's' : ''}` : '', rate ? `${Math.round(rate)} syllables/min` : '', m.latency != null ? `${(m.latency / 1000).toFixed(1)}s to start` : '', m.prosody ? (m.prosody.rangeSt < 3 ? 'monotone' : `pitch range ${m.prosody.rangeSt.toFixed(1)} st`) : '', m.interrupted ? 'interrupted' : ''].filter(Boolean);
    turns.push({ who: 'me', text });
    add('me', text, `<div class="small muted">${tags.join(' · ')}</div>`);
    examinerTurn(m.interrupted ? `[INTERRUPT] المتعلم يتكلم منذ أكثر من ${Math.round(limit / 1000)} ثانية. قاطعه بأدب واطلب منه الفكرة الرئيسية.` : null);
  }
  talk.onclick = listen;
  view.querySelector('[data-send]').onclick = () => { const i = view.querySelector('.typed'); if (i.value.trim()) { submit(i.value.trim()); i.value = ''; } };
  view.querySelector('.typed').onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { submit(e.target.value.trim()); e.target.value = ''; } };
  view.querySelector('[data-repeat]').onclick = () => { const last = [...turns].reverse().find(t => t.who === 'ai'); if (last) speak(last.text.replace('[END]', '')); };
  view.querySelector('[data-finish]').onclick = () => { ended = true; stopSpeaking(); if (listening) finishAnswer(); grade(); };
  window.__simStop = () => { ended = true; clearTimeout(silenceTimer); try { rec?.stop(); } catch { } prosody?.stop(); };

  async function grade() {
    clearTimeout(silenceTimer);
    const mine = metrics.filter(Boolean);
    if (!mine.length) { toast('Answer at least one question first'); ended = false; return; }
    const avg = k => { const v = mine.map(x => x[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const totalFillers = mine.reduce((a, x) => a + x.fillers, 0);
    const local = { answers: mine.length, fillersPerAnswer: +(totalFillers / mine.length).toFixed(1), avgRate: avg('rate'), avgLatency: avg('latency'), pitchRange: mine.map(x => x.prosody?.rangeSt).filter(Boolean).reduce((a, b, _, arr) => a + b / arr.length, 0) || null, interruptions: mine.filter(x => x.interrupted).length };
    const box = document.createElement('div'); box.className = 'card'; box.style.marginTop = '14px'; box.innerHTML = '<span class="rec-dot"></span> Grading…';
    view.querySelector('.chat').after(box);
    let res = null;
    if (aiAvailable()) {
      try {
        res = await askJSON({
          system: `You are a strict but encouraging Arabic speaking examiner. Grade the learner (target level ${lvName(s.level)}) in this roleplay: ${sc.name}. Their answers came from speech recognition, so ignore obvious recognition glitches (homophones, missing punctuation) and judge what they meant to say.`,
          content: `Rubric criteria (score each 1–5): ${sc.rubric.join('; ')}.\nMeasured locally: ${JSON.stringify(local)} (fillers per answer, speaking rate in syllables per minute — natural Arabic conversation is roughly 300–420, seconds before starting to speak, pitch range in semitones — below 3 sounds monotone, answers cut off for running too long).\n\nTranscript:\n${turns.map(t => `${t.who === 'ai' ? 'Examiner' : 'Learner'}: ${t.text}`).join('\n')}`,
          schema: { type: 'object', additionalProperties: false, required: ['criteria', 'overall', 'level_estimate', 'strengths', 'improvements', 'corrections', 'filler_feedback', 'tone_feedback'], properties: {
            criteria: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['name', 'score', 'comment'], properties: { name: { type: 'string' }, score: { type: 'integer' }, comment: { type: 'string' } } } },
            overall: { type: 'integer', description: '0-100' }, level_estimate: { type: 'string', description: 'e.g. "around B2" or OPI level like "Intermediate High"' },
            strengths: { type: 'array', items: { type: 'string' } }, improvements: { type: 'array', items: { type: 'string' } },
            corrections: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['said', 'better', 'why'], properties: { said: { type: 'string' }, better: { type: 'string' }, why: { type: 'string' } } } },
            filler_feedback: { type: 'string' }, tone_feedback: { type: 'string' } } },
          effort: 'medium',
        });
      } catch (e) { toast(`AI grading failed: ${e.message}`); }
    }
    const score = res ? res.overall : localScore(local);
    logResult('speaking', score);
    setKv('simHistory', [{ t: Date.now(), name: sc.name, score }, ...kv('simHistory', [])].slice(0, 50));
    box.innerHTML = `<h2 style="margin-top:0">Your result: ${score}%${res ? ` · ${esc(res.level_estimate)}` : ''}</h2>
      <div class="grid tight"><div><div class="stat-big">${local.fillersPerAnswer}</div><div class="small muted">filler words per answer</div></div><div><div class="stat-big">${local.avgRate ? Math.round(local.avgRate) : '—'}</div><div class="small muted">syllables per minute (natural ≈ 300–420)</div></div>
      <div><div class="stat-big">${local.avgLatency != null ? (local.avgLatency / 1000).toFixed(1) + 's' : '—'}</div><div class="small muted">average time before answering</div></div><div><div class="stat-big">${local.pitchRange ? local.pitchRange.toFixed(1) : '—'}</div><div class="small muted">pitch range in semitones (below 3 = monotone)</div></div></div>
      ${res ? `<table class="tbl" style="margin-top:12px">${res.criteria.map(c => `<tr><td>${esc(c.name)}</td><td><b>${c.score}/5</b></td><td class="small">${esc(c.comment)}</td></tr>`).join('')}</table>
        <h3>Strengths</h3><ul>${res.strengths.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h3>Improve next</h3><ul>${res.improvements.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <p class="small"><b>Fillers:</b> ${esc(res.filler_feedback)}</p><p class="small"><b>Tone &amp; register:</b> ${esc(res.tone_feedback)}</p>
        ${res.corrections.length ? `<h3>Corrections</h3>${res.corrections.map(c => `<div class="ex-block"><div class="jpf bad" dir="rtl" style="text-decoration:line-through">${esc(c.said)}</div><div class="jpf ok" dir="rtl">${esc(c.better)} <button class="audio-btn" style="width:26px;height:26px;font-size:11px" data-tts="${esc(c.better)}">🔊</button></div><div class="small muted">${esc(c.why)}</div></div>`).join('')}<button class="btn" data-corr>Make flashcards from corrections</button>` : ''}`
        : `<p class="small muted">${aiAvailable() ? 'AI grading was unavailable; this score uses local measurements only.' : 'Score from local measurements (fillers, speed, response time, pitch variation). Turn on AI in Settings for rubric grading with corrections.'}</p>`}`;
    box.querySelector('[data-corr]')?.addEventListener('click', () => {
      const did = getOrCreateDeck('العربية::Mining').id;
      for (const c of res.corrections) addNote('nt-mining', { Sentence: c.better, Word: '', Reading: '', Meaning: c.why, SentenceMeaning: `Instead of: ${c.said}`, Image: '', Audio: '', Source: `Simulator: ${sc.name}` }, did, ['simulator']);
      toast(`${res.corrections.length} cards added to Mining`);
    });
  }
  examinerTurn();
}

function localScore(l) {
  let s = 70;
  s -= Math.min(25, l.fillersPerAnswer * 6);
  if (l.avgRate) s += l.avgRate >= 250 ? 10 : l.avgRate >= 150 ? 0 : -10;
  if (l.avgLatency != null) s += l.avgLatency < 3000 ? 10 : l.avgLatency > 7000 ? -10 : 0;
  if (l.pitchRange) s += l.pitchRange >= 3 ? 5 : -5;
  s -= l.interruptions * 5;
  return Math.max(0, Math.min(100, Math.round(s)));
}

// Live pitch/volume measurement from the microphone while the learner talks
async function startProsody() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const src = ac.createMediaStreamSource(stream); const an = ac.createAnalyser(); an.fftSize = 2048; src.connect(an);
  const buf = new Float32Array(an.fftSize); const f0s = [];
  const iv = setInterval(() => {
    an.getFloatTimeDomainData(buf); let rms = 0; for (const v of buf) rms += v * v; rms = Math.sqrt(rms / buf.length);
    if (rms < 0.02) return;
    const sr = ac.sampleRate; let best = 0, bestC = 0;
    for (let lag = Math.floor(sr / 400); lag < Math.floor(sr / 75); lag++) { let c = 0; for (let i = 0; i < buf.length - lag; i += 2) c += buf[i] * buf[i + lag]; if (c > bestC) { bestC = c; best = lag; } }
    if (best) f0s.push(sr / best);
  }, 60);
  return {
    stop() {
      clearInterval(iv); stream.getTracks().forEach(t => t.stop()); ac.close();
      if (f0s.length < 8) return null;
      const st = f0s.map(f => 12 * Math.log2(f / 100)).sort((a, b) => a - b);
      return { rangeSt: st[Math.floor(st.length * 0.9)] - st[Math.floor(st.length * 0.1)] };
    },
  };
}
