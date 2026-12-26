// lib/languages/word-library.js — the Languages word library
// (Merlin, Dec 26 2026): real words living in each language, plus a
// library-based translator. HONEST COVERAGE: a curated core
// vocabulary (30 everyday concepts) in 24 languages, plus the
// recorded greeting for 102 languages from the catalog. That is a
// word library, not a full dictionary and not sentence translation —
// full-sentence translation needs an external translation service,
// which Olympus does not call; the page says so plainly instead of
// faking it. Unknown words are reported as unknown, never guessed.

import CATALOG from './catalog.js';

// Columns: en es fr de it pt nl ru uk pl el tr ar fa ur hi bn zh ja ko th vi id sw
export const WORD_LIBRARY_CODES = [
  'en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'ru', 'uk', 'pl', 'el', 'tr',
  'ar', 'fa', 'ur', 'hi', 'bn', 'zh', 'ja', 'ko', 'th', 'vi', 'id', 'sw',
];

// One row per concept; every cell is the everyday word in that
// language (standard dictionary form). Curated Dec 26 2026.
const ROWS = [
  ['hello', 'hola', 'bonjour', 'hallo', 'ciao', 'olá', 'hallo', 'привет', 'привіт', 'cześć', 'γεια', 'merhaba', 'مرحبا', 'سلام', 'سلام', 'नमस्ते', 'হ্যালো', '你好', 'こんにちは', '안녕', 'สวัสดี', 'xin chào', 'halo', 'jambo'],
  ['goodbye', 'adiós', 'au revoir', 'auf Wiedersehen', 'arrivederci', 'adeus', 'tot ziens', 'до свидания', 'до побачення', 'do widzenia', 'αντίο', 'güle güle', 'وداعا', 'خداحافظ', 'خدا حافظ', 'अलविदा', 'বিদায়', '再见', 'さようなら', '안녕히 가세요', 'ลาก่อน', 'tạm biệt', 'selamat tinggal', 'kwaheri'],
  ['thank you', 'gracias', 'merci', 'danke', 'grazie', 'obrigado', 'dank je', 'спасибо', 'дякую', 'dziękuję', 'ευχαριστώ', 'teşekkürler', 'شكرا', 'ممنون', 'شکریہ', 'धन्यवाद', 'ধন্যবাদ', '谢谢', 'ありがとう', '감사합니다', 'ขอบคุณ', 'cảm ơn', 'terima kasih', 'asante'],
  ['please', 'por favor', "s'il vous plaît", 'bitte', 'per favore', 'por favor', 'alsjeblieft', 'пожалуйста', 'будь ласка', 'proszę', 'παρακαλώ', 'lütfen', 'من فضلك', 'لطفا', 'براہ کرم', 'कृपया', 'দয়া করে', '请', 'お願いします', '제발', 'กรุณา', 'làm ơn', 'tolong', 'tafadhali'],
  ['yes', 'sí', 'oui', 'ja', 'sì', 'sim', 'ja', 'да', 'так', 'tak', 'ναι', 'evet', 'نعم', 'بله', 'جی ہاں', 'हाँ', 'হ্যাঁ', '是', 'はい', '예', 'ใช่', 'vâng', 'ya', 'ndiyo'],
  ['no', 'no', 'non', 'nein', 'no', 'não', 'nee', 'нет', 'ні', 'nie', 'όχι', 'hayır', 'لا', 'نه', 'نہیں', 'नहीं', 'না', '不', 'いいえ', '아니요', 'ไม่', 'không', 'tidak', 'hapana'],
  ['friend', 'amigo', 'ami', 'Freund', 'amico', 'amigo', 'vriend', 'друг', 'друг', 'przyjaciel', 'φίλος', 'arkadaş', 'صديق', 'دوست', 'دوست', 'दोस्त', 'বন্ধু', '朋友', '友達', '친구', 'เพื่อน', 'bạn', 'teman', 'rafiki'],
  ['love', 'amor', 'amour', 'Liebe', 'amore', 'amor', 'liefde', 'любовь', 'любов', 'miłość', 'αγάπη', 'sevgi', 'حب', 'عشق', 'محبت', 'प्यार', 'ভালোবাসা', '爱', '愛', '사랑', 'ความรัก', 'tình yêu', 'cinta', 'upendo'],
  ['peace', 'paz', 'paix', 'Frieden', 'pace', 'paz', 'vrede', 'мир', 'мир', 'pokój', 'ειρήνη', 'barış', 'سلام', 'صلح', 'امن', 'शांति', 'শান্তি', '和平', '平和', '평화', 'สันติภาพ', 'hòa bình', 'damai', 'amani'],
  ['water', 'agua', 'eau', 'Wasser', 'acqua', 'água', 'water', 'вода', 'вода', 'woda', 'νερό', 'su', 'ماء', 'آب', 'پانی', 'पानी', 'পানি', '水', '水', '물', 'น้ำ', 'nước', 'air', 'maji'],
  ['fire', 'fuego', 'feu', 'Feuer', 'fuoco', 'fogo', 'vuur', 'огонь', 'вогонь', 'ogień', 'φωτιά', 'ateş', 'نار', 'آتش', 'آگ', 'आग', 'আগুন', '火', '火', '불', 'ไฟ', 'lửa', 'api', 'moto'],
  ['earth', 'tierra', 'terre', 'Erde', 'terra', 'terra', 'aarde', 'земля', 'земля', 'ziemia', 'γη', 'toprak', 'أرض', 'زمین', 'زمین', 'धरती', 'পৃথিবী', '地球', '地球', '지구', 'โลก', 'trái đất', 'bumi', 'dunia'],
  ['sky', 'cielo', 'ciel', 'Himmel', 'cielo', 'céu', 'hemel', 'небо', 'небо', 'niebo', 'ουρανός', 'gökyüzü', 'سماء', 'آسمان', 'آسمان', 'आसमान', 'আকাশ', '天空', '空', '하늘', 'ท้องฟ้า', 'bầu trời', 'langit', 'anga'],
  ['sun', 'sol', 'soleil', 'Sonne', 'sole', 'sol', 'zon', 'солнце', 'сонце', 'słońce', 'ήλιος', 'güneş', 'شمس', 'خورشید', 'سورج', 'सूरज', 'সূর্য', '太阳', '太陽', '태양', 'พระอาทิตย์', 'mặt trời', 'matahari', 'jua'],
  ['moon', 'luna', 'lune', 'Mond', 'luna', 'lua', 'maan', 'луна', 'місяць', 'księżyc', 'φεγγάρι', 'ay', 'قمر', 'ماه', 'چاند', 'चाँद', 'চাঁদ', '月亮', '月', '달', 'พระจันทร์', 'mặt trăng', 'bulan', 'mwezi'],
  ['star', 'estrella', 'étoile', 'Stern', 'stella', 'estrela', 'ster', 'звезда', 'зірка', 'gwiazda', 'αστέρι', 'yıldız', 'نجمة', 'ستاره', 'ستارہ', 'तारा', 'তারা', '星星', '星', '별', 'ดาว', 'ngôi sao', 'bintang', 'nyota'],
  ['day', 'día', 'jour', 'Tag', 'giorno', 'dia', 'dag', 'день', 'день', 'dzień', 'μέρα', 'gün', 'يوم', 'روز', 'دن', 'दिन', 'দিন', '天', '日', '날', 'วัน', 'ngày', 'hari', 'siku'],
  ['night', 'noche', 'nuit', 'Nacht', 'notte', 'noite', 'nacht', 'ночь', 'ніч', 'noc', 'νύχτα', 'gece', 'ليل', 'شب', 'رات', 'रात', 'রাত', '夜晚', '夜', '밤', 'กลางคืน', 'đêm', 'malam', 'usiku'],
  ['home', 'casa', 'maison', 'Zuhause', 'casa', 'casa', 'thuis', 'дом', 'дім', 'dom', 'σπίτι', 'ev', 'بيت', 'خانه', 'گھر', 'घर', 'বাড়ি', '家', '家', '집', 'บ้าน', 'nhà', 'rumah', 'nyumbani'],
  ['food', 'comida', 'nourriture', 'Essen', 'cibo', 'comida', 'eten', 'еда', 'їжа', 'jedzenie', 'φαγητό', 'yemek', 'طعام', 'غذا', 'کھانا', 'खाना', 'খাবার', '食物', '食べ物', '음식', 'อาหาร', 'thức ăn', 'makanan', 'chakula'],
  ['one', 'uno', 'un', 'eins', 'uno', 'um', 'een', 'один', 'один', 'jeden', 'ένα', 'bir', 'واحد', 'یک', 'ایک', 'एक', 'এক', '一', '一', '하나', 'หนึ่ง', 'một', 'satu', 'moja'],
  ['two', 'dos', 'deux', 'zwei', 'due', 'dois', 'twee', 'два', 'два', 'dwa', 'δύο', 'iki', 'اثنان', 'دو', 'دو', 'दो', 'দুই', '二', '二', '둘', 'สอง', 'hai', 'dua', 'mbili'],
  ['three', 'tres', 'trois', 'drei', 'tre', 'três', 'drie', 'три', 'три', 'trzy', 'τρία', 'üç', 'ثلاثة', 'سه', 'تین', 'तीन', 'তিন', '三', '三', '셋', 'สาม', 'ba', 'tiga', 'tatu'],
  ['four', 'cuatro', 'quatre', 'vier', 'quattro', 'quatro', 'vier', 'четыре', 'чотири', 'cztery', 'τέσσερα', 'dört', 'أربعة', 'چهار', 'چار', 'चार', 'চার', '四', '四', '넷', 'สี่', 'bốn', 'empat', 'nne'],
  ['five', 'cinco', 'cinq', 'fünf', 'cinque', 'cinco', 'vijf', 'пять', "п'ять", 'pięć', 'πέντε', 'beş', 'خمسة', 'پنج', 'پانچ', 'पाँच', 'পাঁচ', '五', '五', '다섯', 'ห้า', 'năm', 'lima', 'tano'],
  ['good', 'bueno', 'bon', 'gut', 'buono', 'bom', 'goed', 'хороший', 'добрий', 'dobry', 'καλός', 'iyi', 'جيد', 'خوب', 'اچھا', 'अच्छा', 'ভালো', '好', '良い', '좋은', 'ดี', 'tốt', 'baik', 'mzuri'],
  ['big', 'grande', 'grand', 'groß', 'grande', 'grande', 'groot', 'большой', 'великий', 'duży', 'μεγάλος', 'büyük', 'كبير', 'بزرگ', 'بڑا', 'बड़ा', 'বড়', '大', '大きい', '큰', 'ใหญ่', 'lớn', 'besar', 'kubwa'],
  ['small', 'pequeño', 'petit', 'klein', 'piccolo', 'pequeno', 'klein', 'маленький', 'малий', 'mały', 'μικρός', 'küçük', 'صغير', 'کوچک', 'چھوٹا', 'छोटा', 'ছোট', '小', '小さい', '작은', 'เล็ก', 'nhỏ', 'kecil', 'ndogo'],
  ['new', 'nuevo', 'nouveau', 'neu', 'nuovo', 'novo', 'nieuw', 'новый', 'новий', 'nowy', 'νέος', 'yeni', 'جديد', 'جدید', 'نیا', 'नया', 'নতুন', '新', '新しい', '새로운', 'ใหม่', 'mới', 'baru', 'mpya'],
  ['world', 'mundo', 'monde', 'Welt', 'mondo', 'mundo', 'wereld', 'мир', 'світ', 'świat', 'κόσμος', 'dünya', 'عالم', 'جهان', 'دنیا', 'दुनिया', 'বিশ্ব', '世界', '世界', '세계', 'โลก', 'thế giới', 'dunia', 'dunia'],
];

export const CONCEPTS = ROWS.map((r) => r[0]);

const byCode = new Map(CATALOG.map((l) => [l.code, l]));

/** Words that live in one language: core library + recorded greeting. */
export function wordsFor(code) {
  const idx = WORD_LIBRARY_CODES.indexOf(code);
  const words = [];
  if (idx >= 0) {
    for (const row of ROWS) {
      words.push({ concept: row[0], word: row[idx], source: 'core library' });
    }
  }
  const lang = byCode.get(code);
  if (lang && lang.greeting && !words.some((w) => w.word === lang.greeting)) {
    words.unshift({ concept: 'hello (greeting)', word: lang.greeting, source: 'recorded greeting' });
  }
  return words;
}

export function libraryCoverage() {
  const greetingLangs = CATALOG.filter((l) => l.greeting).length;
  return {
    concepts: ROWS.length,
    coreLanguages: WORD_LIBRARY_CODES.length,
    coreEntries: ROWS.length * WORD_LIBRARY_CODES.length,
    greetingLanguages: greetingLangs,
    catalogLanguages: CATALOG.length,
    languagesWithAnyWord: new Set([
      ...WORD_LIBRARY_CODES,
      ...CATALOG.filter((l) => l.greeting).map((l) => l.code),
    ]).size,
  };
}

const fold = (s) => String(s || '').trim().toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * Library translation: exact phrase first, then word-by-word.
 * Returns { text, parts:[{from,to,known}], known, total }.
 * Unknown words pass through marked, never invented.
 */
export function translateFromLibrary(text, fromCode, toCode) {
  const fromIdx = WORD_LIBRARY_CODES.indexOf(fromCode);
  const toIdx = WORD_LIBRARY_CODES.indexOf(toCode);
  const input = String(text || '').trim();
  if (!input) return { text: '', parts: [], known: 0, total: 0 };
  if (fromIdx < 0 || toIdx < 0) {
    return {
      text: input,
      parts: [{ from: input, to: null, known: false }],
      known: 0, total: 1,
      note: 'One of these languages has no core word library yet — only its recorded greeting, if any.',
    };
  }
  // Exact whole-phrase match (covers "thank you").
  const whole = ROWS.find((r) => fold(r[fromIdx]) === fold(input));
  if (whole) {
    return {
      text: whole[toIdx],
      parts: [{ from: input, to: whole[toIdx], known: true, concept: whole[0] }],
      known: 1, total: 1,
    };
  }
  // Greedy longest match over tokens (two-word concepts first).
  const tokens = input.split(/\s+/);
  const parts = [];
  let known = 0;
  for (let i = 0; i < tokens.length;) {
    let hit = null;
    let span = 0;
    for (const n of [2, 1]) {
      if (i + n > tokens.length) continue;
      const phrase = tokens.slice(i, i + n).join(' ');
      const row = ROWS.find((r) => fold(r[fromIdx]) === fold(phrase));
      if (row) { hit = row; span = n; break; }
    }
    if (hit) {
      parts.push({ from: tokens.slice(i, i + span).join(' '), to: hit[toIdx], known: true, concept: hit[0] });
      known += span;
      i += span;
    } else {
      parts.push({ from: tokens[i], to: null, known: false });
      i += 1;
    }
  }
  return {
    text: parts.map((p) => (p.known ? p.to : `[${p.from}?]`)).join(' '),
    parts,
    known,
    total: tokens.length,
  };
}

/** Search the whole library for a word in any core language. */
export function searchWords(query) {
  const q = fold(query);
  if (!q) return [];
  const out = [];
  for (const row of ROWS) {
    WORD_LIBRARY_CODES.forEach((code, idx) => {
      if (fold(row[idx]).includes(q)) {
        out.push({ concept: row[0], code, word: row[idx] });
      }
    });
  }
  return out.slice(0, 80);
}
