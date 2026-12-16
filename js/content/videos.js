// Arabic video library, played through YouTube's embedded player. Nothing is downloaded or re-hosted.
// Instead of a fixed list of video IDs, every genre is a set of YouTube searches that the library reads
// live (see genreFeed in yt.js), so it always shows current, available videos. Learners can add their
// own favourite videos and channels from the library ("Add a video").
// [genre id, English name, emoji]
export const GENRES = [['drama', 'Series & films', '🎭'], ['cartoon', 'Cartoons (in Fuṣḥā)', '🐪'], ['news', 'News & talk', '📺'], ['travel', 'Travel & documentaries', '🧳'], ['music', 'Songs & nasheeds', '🎵'], ['learner', 'For learners', '🌱']];
export const LEVELS = [['easy', 'Easy', 1], ['medium', 'Medium', 2], ['hard', 'Hard', 3]];

// Hand-picked videos: [youtube id, genre, level, minutes, channel, title, English description, captions]
// Empty by default — the library is built from the live searches below plus the videos you add.
const V = [];
export const VIDEOS = V.map(([id, genre, level, min, channel, title, en, cc]) => ({ id, genre, level, min, channel, title, en, cc }));

// Official channels you trust: [channel id, name, genre, level]. Added from the app ("Follow channel")
// are kept in your own data; this built-in list starts empty so no unverified IDs are shipped.
export const CHANNELS = [].map(([id, name, genre, level]) => ({ id, name, genre, level }));

// Live searches per genre and level (titles with Arabic script only).
export const GENRE_QUERIES = {
  drama: { easy: ['مسلسل أطفال بالفصحى', 'قصص أطفال بالعربية الفصحى'], medium: ['مسلسل تاريخي الحلقة الأولى', 'مسلسل عربي الحلقة 1', 'فيلم عربي كامل'], hard: ['مسلسل تاريخي بالفصحى كامل', 'مسلسل عمر الحلقة 1', 'فيلم وثائقي درامي عربي'] },
  cartoon: { easy: ['افتح يا سمسم', 'كرتون بالعربية الفصحى', 'أناشيد أطفال الحروف العربية'], medium: ['كرتون مدبلج بالفصحى الحلقة 1', 'رسوم متحركة عربية', 'قصص الأنبياء للأطفال'], hard: ['فيلم كرتون مدبلج بالعربية الفصحى', 'كرتون تاريخي عربي'] },
  news: { easy: ['نشرة أخبار مبسطة للأطفال'], medium: ['الجزيرة تقرير', 'العربية تقرير', 'بي بي سي عربي تقرير'], hard: ['برنامج حواري سياسي', 'مناظرة بالعربية', 'محاضرة بالعربية الفصحى'] },
  travel: { easy: ['جولة في السوق القديم'], medium: ['رحلة إلى عمان فلوق', 'جولة في القاهرة', 'سياحة في المغرب'], hard: ['فيلم وثائقي عربي', 'الجزيرة الوثائقية', 'وثائقي عن الصحراء'] },
  music: { easy: ['أناشيد أطفال', 'نشيد الحروف'], medium: ['أغنية عربية مع الكلمات', 'فيروز أغنية', 'نشيد إسلامي مع الكلمات'], hard: ['قصيدة عربية مغناة', 'أم كلثوم كاملة', 'شعر عربي إلقاء'] },
  learner: { easy: ['learn arabic comprehensible input beginner', 'تعلم العربية للمبتدئين', 'arabic story for beginners fusha'], medium: ['arabic listening practice intermediate fusha', 'قصة قصيرة بالعربية الفصحى', 'Arabic comprehensible input'], hard: ['محاضرة بالعربية الفصحى', 'بودكاست عربي', 'تيد بالعربي'] },
};
export const thumb = id => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
