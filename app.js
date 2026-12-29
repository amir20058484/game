const TOTAL_LEVELS = 1000;
const STORAGE_KEY = "poker-decision-trainer-v1";

const suits = [
  { symbol: "♠", name: "پیک", red: false },
  { symbol: "♥", name: "دل", red: true },
  { symbol: "♦", name: "خشت", red: true },
  { symbol: "♣", name: "گشنیز", red: false },
];
const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const positions = ["زیر تیغ", "وسط میز", "کات‌آف", "دیلر", "اسمال‌بلایند", "بیگ‌بلایند"];
const opponentStyles = ["تهاجمی", "محتاط", "متعادل", "بلوف‌زن", "تلفن‌چی؛ زیاد کال می‌کند"];
const categories = [
  { id: "preflop", name: "پیش‌فلاپ و انتخاب دست" },
  { id: "potodds", name: "قیمت پات و شانس برد" },
  { id: "value", name: "شرط ارزشی" },
  { id: "bluff", name: "بلوف و نیمه‌بلوف" },
  { id: "position", name: "جایگاه و کنترل پات" },
  { id: "river", name: "تصمیم ریور" },
];

const faNumber = (value) => Number(value).toLocaleString("fa-IR");
const faPercent = (value) => `${faNumber(Math.round(value * 100))}٪`;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

function makeDeck(random) {
  const deck = [];
  for (const suit of suits) {
    ranks.forEach((rank, index) => deck.push({ rank, value: index + 2, suit }));
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Curated poker lesson templates.
// Amounts are in big blinds. "pot" is the pot BEFORE villain's current bet,
// "call" is the additional amount hero must put in. Required equity is
// therefore call / (pot + villain bet + call). In these templates villain's
// bet equals hero's call amount except preflop blind-defense spots, where
// "bet" is stated explicitly.
const card = (rank, suit) => ({ rank, value: ranks.indexOf(rank) + 2, suit: suits[suit] });
const S = { spade: 0, heart: 1, diamond: 2, club: 3 };

const lessonTemplates = [
  // ---- Band 1: position and opening ranges (levels 1-200) ----
  { band: 1, category: 0, street: "پیش‌فلاپ", hero: [card("A",0),card("K",0)], board: [], position: "زیر تیغ (UTG)", villain: "بازیکن‌های پشت سر", style: "متعادل", pot: 1.5, call: 0, bet: 0, raiseTo: 2.5, stack: 100, equity: 0.67, correct: "raise", close: [], handName: "آس و شاه هم‌خال", lesson: "دست‌های پرمیوم از هر جایگاهی باز می‌شوند؛ لیمپ کردن با AKs پات را چندنفره و تصمیم‌های بعدی را سخت می‌کند.", history: [["بلایندها", "اسمال و بیگ‌بلایند گذاشته شدند و همه تا تو فولد کردند."]] },
  { band: 1, category: 0, street: "پیش‌فلاپ", hero: [card("K",1),card("J",2)], board: [], position: "زیر تیغ (UTG)", villain: "پنج بازیکن پشت سر", style: "متعادل", pot: 1.5, call: 0, bet: 0, raiseTo: 2.5, stack: 100, equity: 0.42, correct: "fold", close: [], handName: "شاه و سرباز غیرهم‌خال", lesson: "KJo از UTG خارج از محدوده‌ی باز کردن استاندارد است؛ اغلب وقتی کال می‌شوی یا دست قوی‌تری مثل KQ و AJ روبه‌رویت است یا خارج از جایگاه بازی می‌کنی.", history: [["بلایندها", "همه تا تو فولد کردند و اولین نفر تو هستی."]] },
  { band: 1, category: 0, street: "پیش‌فلاپ", hero: [card("8",0),card("7",0)], board: [], position: "دیلر (BTN)", villain: "اسمال و بیگ‌بلایند", style: "محتاط", pot: 1.5, call: 0, bet: 0, raiseTo: 2.5, stack: 100, equity: 0.48, correct: "raise", close: [], handName: "هشت و هفت هم‌خال", lesson: "روی دیلر محدوده‌ی باز کردن خیلی پهن است و 87s هم‌خال و متصل است؛ بعد از فلاپ هم آخرین نفر تصمیم می‌گیری.", history: [["فولد تا دیلر", "همه فولد کردند و فقط دو بلایند پشت سرت مانده‌اند."]] },
  { band: 1, category: 0, street: "پیش‌فلاپ", hero: [card("A",2),card("5",2)], board: [], position: "کات‌آف (CO)", villain: "دیلر و بلایندها", style: "متعادل", pot: 1.5, call: 0, bet: 0, raiseTo: 2.5, stack: 100, equity: 0.52, correct: "raise", close: [], handName: "آس و پنج هم‌خال", lesson: "آس‌های هم‌خال کوچک از جایگاه دیر باز می‌شوند؛ هم قرعه‌ی رنگ ناتس دارند، هم استریت چرخ و هم آس را برای حریف مسدود می‌کنند.", history: [["فولد تا کات‌آف", "بازیکن‌های اول فولد کردند."]] },
  { band: 1, category: 0, street: "پیش‌فلاپ", hero: [card("Q",3),card("9",1)], board: [], position: "وسط میز (MP)", villain: "چهار بازیکن پشت سر", style: "متعادل", pot: 1.5, call: 0, bet: 0, raiseTo: 2.5, stack: 100, equity: 0.4, correct: "fold", close: [], handName: "بی‌بی و نه غیرهم‌خال", lesson: "Q9o از وسط میز دست ضعیف و تحت سلطه‌ای است؛ بی‌بی‌های بهتر و دست‌های قوی‌تر پشت سرت زیادند.", history: [["UTG فولد", "بازیکن اول فولد کرد و نوبت توست."]] },
  { band: 1, category: 0, street: "پیش‌فلاپ", hero: [card("10",0),card("10",1)], board: [], position: "وسط میز (MP)", villain: "کات‌آف، دیلر و بلایندها", style: "متعادل", pot: 1.5, call: 0, bet: 0, raiseTo: 2.5, stack: 100, equity: 0.63, correct: "raise", close: [], handName: "جفت ده", lesson: "جفت ده از وسط میز دست قوی باز کردن است؛ لیمپ کردن ارزشش را کم می‌کند و به بلایندها کارت ارزان می‌دهد.", history: [["UTG فولد", "بازیکن اول فولد کرد."]] },

  // ---- Band 1: pot odds with draws (levels 1-200) ----
  { band: 1, category: 1, street: "فلاپ", hero: [card("A",0),card("5",0)], board: [card("K",0),card("9",0),card("3",2)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "متعادل", pot: 10, call: 3.3, bet: 3.3, raiseTo: 11, stack: 90, equity: 0.35, outs: 9, correct: "call", close: ["raise"], handName: "قرعه‌ی رنگ ناتس", lesson: "قرعه‌ی رنگ ۹ اوت دارد و تا ریور حدود ۳۵٪ کامل می‌شود. شرط یک‌سوم پات فقط ۲۰٪ شانس لازم دارد، پس کال سودده است؛ ریز به‌عنوان نیمه‌بلوف هم قابل قبول است.", history: [["پیش‌فلاپ", "تو از دیلر ریز دادی و بیگ‌بلایند کال کرد."],["فلاپ", "بیگ‌بلایند یک‌سوم پات شرط بست."]] },
  { band: 1, category: 1, street: "ترن", hero: [card("Q",1),card("J",1)], board: [card("K",1),card("8",1),card("4",3),card("2",2)], position: "کات‌آف (CO)", villain: "بیگ‌بلایند", style: "تهاجمی", pot: 20, call: 15, bet: 15, raiseTo: 45, stack: 75, equity: 0.196, outs: 9, correct: "fold", close: [], handName: "قرعه‌ی رنگ", lesson: "روی ترن فقط یک کارت مانده؛ ۹ اوت یعنی حدود ۱۹٫۶٪. شرط سه‌چهارم پات ۳۰٪ شانس لازم دارد و بدون شانس ضمنی کافی، کال ضرر می‌دهد.", history: [["پیش‌فلاپ", "تو ریز دادی و بیگ‌بلایند کال کرد."],["فلاپ", "هر دو چک دادید."],["ترن", "بیگ‌بلایند سه‌چهارم پات شرط بست."]] },
  { band: 1, category: 1, street: "فلاپ", hero: [card("J",3),card("10",2)], board: [card("9",0),card("8",1),card("3",3)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "محتاط", pot: 12, call: 4, bet: 4, raiseTo: 13, stack: 88, equity: 0.315, outs: 8, correct: "call", close: ["raise"], handName: "قرعه‌ی استریت دوطرفه", lesson: "استریت دوطرفه ۸ اوت دارد و تا ریور حدود ۳۱٫۵٪ کامل می‌شود. برای کال این شرط یک‌سوم پات فقط ۲۰٪ لازم است.", history: [["پیش‌فلاپ", "تو از دیلر باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "حریف یک‌سوم پات شرط بست."]] },
  { band: 1, category: 1, street: "ترن", hero: [card("10",1),card("9",3)], board: [card("J",0),card("8",2),card("2",1),card("K",3)], position: "وسط میز (MP)", villain: "دیلر", style: "تهاجمی", pot: 24, call: 18, bet: 18, raiseTo: 54, stack: 70, equity: 0.087, outs: 4, correct: "fold", close: [], handName: "قرعه‌ی استریت وسط‌خالی", lesson: "گات‌شات فقط ۴ اوت دارد؛ روی ترن حدود ۸٫۷٪. شرط سه‌چهارم پات ۳۰٪ لازم دارد، پس فولد درست است.", history: [["پیش‌فلاپ", "تو باز کردی و دیلر کال کرد."],["فلاپ", "تو چک دادی و دیلر چک داد."],["ترن", "تو چک دادی و دیلر سه‌چهارم پات شرط بست."]] },
  { band: 1, category: 1, street: "فلاپ", hero: [card("7",0),card("7",1)], board: [card("A",2),card("K",3),card("4",0)], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "تهاجمی", pot: 5.5, call: 1.8, bet: 1.8, raiseTo: 7, stack: 95, equity: 0.28, correct: "call", close: [], handName: "جفت هفت زیر دو کارت بالا", lesson: "شرط کوچک یک‌سوم پات قیمت ارزان می‌دهد و محدوده‌ی دیلر پهن است؛ یک بار کال کردن درست است، ولی روی شرط‌های بزرگ بعدی باید آماده‌ی فولد باشی.", history: [["پیش‌فلاپ", "دیلر باز کرد، اسمال فولد کرد و تو کال کردی."],["فلاپ", "تو چک دادی و دیلر یک‌سوم پات شرط بست."]] },
  { band: 1, category: 1, street: "ریور", hero: [card("A",3),card("Q",2)], board: [card("Q",0),card("9",1),card("5",3),card("2",2),card("K",1)], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "بلوف‌زن", pot: 30, call: 10, bet: 10, raiseTo: 35, stack: 65, equity: 0.42, correct: "call", close: [], handName: "جفت بی‌بی با کیکر آس", lesson: "شرط یک‌سوم پات روی ریور فقط ۲۰٪ شانس لازم دارد. دست تو فقط بلوف‌ها را نمی‌برد؛ بخشی از شرط‌های ارزشی ضعیف‌تر حریف را هم می‌برد، پس کال درست است.", history: [["پیش‌فلاپ", "دیلر باز کرد و تو از بیگ‌بلایند کال کردی."],["فلاپ و ترن", "حریف دو بار شرط کوچک بست و تو کال کردی."],["ریور", "حریف یک‌سوم پات شرط بست."]] },

  // ---- Band 2: facing opens, value, semi-bluff (levels 201-450) ----
  { band: 2, category: 0, street: "پیش‌فلاپ", hero: [card("A",0),card("Q",1)], board: [], position: "دیلر (BTN)", villain: "کات‌آف", style: "متعادل", pot: 4, call: 2.5, bet: 2.5, raiseTo: 8, stack: 100, equity: 0.58, correct: "raise", close: ["call"], handName: "آس و بی‌بی غیرهم‌خال", lesson: "AQo مقابل باز کردن کات‌آف دست قوی ۳بت ارزشی است؛ هم دست‌های ضعیف‌تر آس‌دار را تحت سلطه دارد و هم ابتکار عمل را می‌گیرد. کال هم قابل قبول است.", history: [["کات‌آف ریز", "کات‌آف تا ۲٫۵ بیگ‌بلایند باز کرد و نوبت توست."]] },
  { band: 2, category: 0, street: "پیش‌فلاپ", hero: [card("6",0),card("6",2)], board: [], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "تهاجمی", pot: 4, call: 1.5, bet: 2.5, raiseTo: 10, stack: 100, equity: 0.46, correct: "call", close: [], handName: "جفت شش", lesson: "از بیگ‌بلایند فقط ۱٫۵ بیگ‌بلایند دیگر می‌دهی و قیمت خوبی داری؛ جفت شش را کال کن و برای ست یا نمایش ارزان بازی کن. ۳بت کردن پات را خارج از جایگاه بزرگ می‌کند.", history: [["دیلر ریز", "دیلر تا ۲٫۵ باز کرد، اسمال فولد کرد."]] },
  { band: 2, category: 0, street: "پیش‌فلاپ", hero: [card("K",2),card("10",1)], board: [], position: "اسمال‌بلایند (SB)", villain: "زیر تیغ (UTG)", style: "محتاط", pot: 4, call: 2, bet: 2.5, raiseTo: 10, stack: 100, equity: 0.32, correct: "fold", close: [], handName: "شاه و ده غیرهم‌خال", lesson: "مقابل باز کردن UTG محتاط، KTo تحت سلطه است و بعد از فلاپ هم خارج از جایگاه و نفر اول هستی؛ کال از اسمال‌بلایند اشتباه رایج است.", history: [["UTG ریز", "بازیکن محتاط اول تا ۲٫۵ باز کرد و بقیه تا تو فولد کردند."]] },
  { band: 2, category: 2, street: "فلاپ", hero: [card("A",1),card("K",2)], board: [card("K",0),card("8",3),card("3",1)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "زیاد کال می‌کند", pot: 5.5, call: 0, bet: 0, raiseTo: 4, stack: 95, equity: 0.82, correct: "raise", close: [], handName: "جفت شاه با کیکر آس", lesson: "حریف چک داده و زیاد کال می‌کند؛ با تاپ‌پیر تاپ‌کیکر باید شرط ارزشی ببندی تا از شاه‌های ضعیف‌تر و جفت‌های پایین‌تر پول بگیری. چک دادن پول روی میز جا می‌گذارد.", history: [["پیش‌فلاپ", "تو از دیلر باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "بیگ‌بلایند چک داد."]] },
  { band: 2, category: 2, street: "ترن", hero: [card("9",0),card("9",3)], board: [card("9",1),card("7",2),card("2",3),card("K",0)], position: "کات‌آف (CO)", villain: "بیگ‌بلایند", style: "زیاد کال می‌کند", pot: 18, call: 9, bet: 9, raiseTo: 30, stack: 80, equity: 0.9, correct: "raise", close: ["call"], handName: "ست نه", lesson: "ست روی میز خشک دست بسیار قوی است و حریف زیاد کال می‌کند؛ ریز ارزشی پات را برای ریور بزرگ می‌کند. کال هم بد نیست ولی پول کمتری می‌گیرد.", history: [["پیش‌فلاپ", "تو باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "حریف چک داد، تو شرط بستی و او کال کرد."],["ترن", "حریف نصف پات شرط بست."]] },
  { band: 2, category: 3, street: "فلاپ", hero: [card("J",0),card("10",0)], board: [card("9",0),card("8",2),card("2",0)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "محتاط", pot: 5.5, call: 0, bet: 0, raiseTo: 4.5, stack: 95, equity: 0.54, outs: 15, correct: "raise", close: [], handName: "قرعه‌ی رنگ و استریت دوطرفه", lesson: "این قرعه‌ی ترکیبی ۱۵ اوت دارد و تا ریور حدود ۵۴٪ کامل می‌شود؛ حتی مقابل جفت بالا شانس بردت بالاست. شرط نیمه‌بلوف هم فولد می‌گیرد هم وقتی کال شوی شانس زیادی داری.", history: [["پیش‌فلاپ", "تو از دیلر باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "بیگ‌بلایند چک داد."]] },
  { band: 2, category: 3, street: "فلاپ", hero: [card("A",2),card("4",2)], board: [card("K",0),card("7",2),card("2",1)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "محتاط", pot: 5.5, call: 0, bet: 0, raiseTo: 1.8, stack: 95, equity: 0.36, outs: 9, correct: "raise", close: ["call"], handName: "قرعه‌ی رنگ ناتس با آس بالا", lesson: "با قرعه‌ی رنگ ناتس و آس بالا، شرط کوچک هم دست‌های ضعیف را فولد می‌دهد و هم وقتی کال شوی ۹ اوت داری. چک هم قابل قبول است.", history: [["پیش‌فلاپ", "تو باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "حریف چک داد."]] },
  { band: 2, category: 1, street: "ترن", hero: [card("8",1),card("7",1)], board: [card("6",1),card("5",0),card("K",2),card("2",1)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "تهاجمی", pot: 16, call: 8, bet: 8, raiseTo: 28, stack: 72, equity: 0.326, outs: 15, correct: "call", close: ["raise"], handName: "قرعه‌ی رنگ و استریت", lesson: "روی ترن ۱۵ اوت یعنی حدود ۳۲٫۶٪ شانس در یک کارت. شرط نصف پات ۲۵٪ لازم دارد، پس کال سودده است؛ ریز نیمه‌بلوف هم گزینه‌ی نزدیکی است.", history: [["پیش‌فلاپ", "تو باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "حریف چک داد، تو شرط بستی و او کال کرد."],["ترن", "حریف نصف پات شرط بست."]] },

  // ---- Band 3: position, control, short stack (levels 451-750) ----
  { band: 3, category: 4, street: "ترن", hero: [card("A",0),card("J",2)], board: [card("J",1),card("7",3),card("4",0),card("K",2)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "متعادل", pot: 14, call: 0, bet: 0, raiseTo: 7, stack: 82, equity: 0.58, correct: "call", close: ["raise"], handName: "جفت سرباز با کیکر آس", lesson: "کارت شاه ترن محدوده‌ی حریف را قوی‌تر کرده و دست تو حالا دست متوسط رو به قوی است؛ چک پشت سر پات را کنترل می‌کند و نمایش ارزان می‌گیری. شرط کوچک هم قابل قبول است.", history: [["پیش‌فلاپ", "تو باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "حریف چک داد، تو شرط بستی و او کال کرد."],["ترن", "حریف چک داد."]], checkLabel: "چک" },
  { band: 3, category: 4, street: "فلاپ", hero: [card("Q",0),card("Q",1)], board: [card("A",2),card("8",3),card("3",0)], position: "وسط میز (MP)", villain: "دیلر", style: "تهاجمی", pot: 7, call: 4.7, bet: 4.7, raiseTo: 14, stack: 90, equity: 0.34, correct: "fold", close: ["call"], handName: "جفت بی‌بی زیر آس", lesson: "روی میز آس‌دار، شرط بزرگ دیلر نماینده‌ی آس‌های زیادی است و دست تو فقط دو اوت تمیز دارد. یک کال مرزی است، ولی فولد مقابل بازیکن تهاجمی که ادامه هم می‌دهد انتخاب امن‌تر و سودده‌تر است.", history: [["پیش‌فلاپ", "تو باز کردی و دیلر کال کرد."],["فلاپ", "تو چک دادی و دیلر دو سوم پات شرط بست."]] },
  { band: 3, category: 4, street: "پیش‌فلاپ", hero: [card("A",1),card("9",0)], board: [], position: "اسمال‌بلایند (SB)", villain: "بیگ‌بلایند", style: "محتاط", pot: 1.5, call: 0.5, bet: 1, raiseTo: 3.5, stack: 100, equity: 0.57, correct: "raise", close: [], handName: "آس و نه غیرهم‌خال", lesson: "وقتی همه تا اسمال فولد می‌کنند، راهبرد استاندارد ریز یا فولد است؛ کال کردن و لیمپ، بیگ‌بلایند را ارزان وارد می‌کند و تو خارج از جایگاه می‌مانی.", history: [["فولد تا اسمال", "همه فولد کردند و فقط بیگ‌بلایند مانده است."]] },
  { band: 3, category: 4, street: "پیش‌فلاپ", hero: [card("K",0),card("Q",0)], board: [], position: "بیگ‌بلایند (BB)", villain: "اسمال‌بلایند", style: "تهاجمی", pot: 4.5, call: 2.5, bet: 3.5, raiseTo: 10.5, stack: 100, equity: 0.6, correct: "raise", close: ["call"], handName: "شاه و بی‌بی هم‌خال", lesson: "مقابل ریز اسمال‌بلایند، KQs دست قوی ۳بت است و بعد از فلاپ هم در جایگاه هستی. کال هم قابل قبول است.", history: [["اسمال ریز", "همه فولد کردند و اسمال تا ۳٫۵ باز کرد."]] },
  { band: 3, category: 2, street: "ریور", hero: [card("A",2),card("A",3)], board: [card("A",0),card("K",1),card("7",2),card("4",3),card("2",0)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "زیاد کال می‌کند", pot: 40, call: 0, bet: 0, raiseTo: 30, stack: 55, equity: 0.94, correct: "raise", close: ["allin"], handName: "ست آس", lesson: "ست آس روی ریور تقریباً ناتس است و حریف زیاد کال می‌کند؛ شرط بزرگ ارزشی درست است. آل‌این هم نزدیک است ولی ممکن است دست‌های متوسط بیشتری را فولد دهد.", history: [["پیش‌فلاپ تا ترن", "تو در هر مرحله شرط بستی و حریف کال کرد."],["ریور", "حریف چک داد."]], checkLabel: "چک" },
  { band: 3, category: 1, street: "فلاپ", hero: [card("5",0),card("5",1)], board: [card("K",2),card("9",3),card("3",0)], position: "بیگ‌بلایند (BB)", villain: "کات‌آف", style: "تهاجمی", pot: 5.5, call: 3.7, bet: 3.7, raiseTo: 11, stack: 95, equity: 0.18, outs: 2, correct: "fold", close: [], handName: "جفت پنج زیر دو کارت بالا", lesson: "جفت کوچک زیر دو کارت بالا فقط دو اوت برای ست دارد و شرط دو سوم پات ۲۸٫۶٪ شانس لازم دارد؛ ادامه دادن بدون قیمت خوب اشتباه است.", history: [["پیش‌فلاپ", "کات‌آف باز کرد، دیلر و اسمال فولد کردند و تو کال کردی."],["فلاپ", "تو چک دادی و کات‌آف دو سوم پات شرط بست."]] },

  // ---- Band 4: river bluff-catching, polarized spots (levels 751-1000) ----
  { band: 4, category: 5, street: "ریور", hero: [card("K",0),card("Q",2)], board: [card("K",1),card("9",0),card("6",2),card("3",3),card("A",1)], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "بلوف‌زن", pot: 36, call: 27, bet: 27, raiseTo: 80, stack: 60, equity: 0.34, correct: "call", close: [], handName: "جفت شاه با کیکر بی‌بی", lesson: "شرط سه‌چهارم پات روی ریور ۳۰٪ شانس لازم دارد. کارت آس ریور برای محدوده‌ی بلوف حریف کارت ترسناک خوبی است و بازیکن بلوف‌زن بیشتر از ۳۰٪ مواقع بلوف دارد؛ کال درست است.", history: [["پیش‌فلاپ", "دیلر باز کرد و تو کال کردی."],["فلاپ و ترن", "حریف دو بار شرط بست و تو با تاپ‌پیر کال کردی."],["ریور", "آس آمد و حریف سه‌چهارم پات شرط بست."]] },
  { band: 4, category: 5, street: "ریور", hero: [card("J",0),card("10",1)], board: [card("J",2),card("8",3),card("4",0),card("2",1),card("K",2)], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "محتاط", pot: 30, call: 30, bet: 30, raiseTo: 85, stack: 55, equity: 0.18, correct: "fold", close: [], handName: "جفت سرباز", lesson: "شرط به اندازه‌ی پات ۳۳٫۳٪ شانس لازم دارد. بازیکن محتاط روی ریور به‌ندرت بلوف می‌زند و کارت شاه هم دست‌های ارزشی او را بیشتر کرده؛ فولد درست است.", history: [["پیش‌فلاپ", "دیلر باز کرد و تو کال کردی."],["فلاپ و ترن", "حریف محتاط دو بار شرط بست."],["ریور", "شاه آمد و حریف به اندازه‌ی پات شرط بست."]] },
  { band: 4, category: 5, street: "ریور", hero: [card("A",0),card("5",1)], board: [card("K",2),card("Q",3),card("7",0),card("4",1),card("2",2)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "محتاط", pot: 28, call: 0, bet: 0, raiseTo: 21, stack: 70, equity: 0.12, correct: "raise", close: [], handName: "آس بالا، بدون جفت", lesson: "دستت ارزش نمایش کمی دارد و آس را مسدود می‌کنی؛ یعنی حریف آس‌های کمتری برای کال کردن دارد. شرط بلوف سه‌چهارم پات باید حدود ۴۳٪ مواقع فولد بگیرد و مقابل بازیکن محتاط این اتفاق می‌افتد.", history: [["پیش‌فلاپ", "تو باز کردی و بیگ‌بلایند کال کرد."],["فلاپ و ترن", "حریف چک داد، تو شرط بستی و او کال کرد."],["ریور", "حریف چک داد."]], checkLabel: "چک" },
  { band: 4, category: 5, street: "ریور", hero: [card("Q",1),card("J",1)], board: [card("Q",0),card("10",2),card("6",3),card("3",1),card("3",0)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "زیاد کال می‌کند", pot: 34, call: 0, bet: 0, raiseTo: 17, stack: 66, equity: 0.68, correct: "raise", close: [], handName: "دو جفت، بی‌بی و سه", lesson: "مقابل بازیکنی که زیاد کال می‌کند بلوف نزن؛ با دست ارزشی شرط نصف پات ببند تا از بی‌بی‌های ضعیف‌تر و جفت‌های پایین‌تر پول بگیری.", history: [["پیش‌فلاپ تا ترن", "تو شرط بستی و حریف هر بار کال کرد."],["ریور", "حریف چک داد."]], checkLabel: "چک" },
  { band: 4, category: 3, street: "ترن", hero: [card("A",3),card("3",3)], board: [card("K",0),card("8",3),card("5",2),card("2",1)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "محتاط", pot: 18, call: 0, bet: 0, raiseTo: 13.5, stack: 74, equity: 0.3, outs: 12, correct: "raise", close: ["call"], handName: "قرعه‌ی رنگ و استریت وسط‌خالی", lesson: "۱۲ اوت داری و آس را هم مسدود می‌کنی؛ شرط نیمه‌بلوف هم فولد می‌گیرد و هم وقتی کال شوی حدود ۲۶٪ شانس داری. چک هم قابل قبول است.", history: [["پیش‌فلاپ", "تو باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "حریف چک داد، تو شرط بستی و او کال کرد."],["ترن", "حریف چک داد."]], checkLabel: "چک" },
  { band: 4, category: 2, street: "ترن", hero: [card("K",1),card("K",2)], board: [card("K",0),card("Q",1),card("J",1),card("4",3)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "تهاجمی", pot: 22, call: 16.5, bet: 16.5, raiseTo: 55, stack: 78, equity: 0.78, correct: "raise", close: ["call"], handName: "ست شاه روی میز پرقرعه", lesson: "ست شاه قوی است ولی میز قرعه‌های استریت و رنگ زیادی دارد؛ ریز هم از قرعه‌ها پول می‌گیرد و هم قیمت دیدن ریور را گران می‌کند. فقط کال کردن کارت ارزان می‌دهد.", history: [["پیش‌فلاپ", "تو باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "حریف چک داد، تو شرط بستی و او کال کرد."],["ترن", "حریف سه‌چهارم پات شرط بست."]] },
  // ---- Additional lessons: short-stack all-ins and balanced answers ----
  { band: 2, category: 4, street: "پیش‌فلاپ", hero: [card("A",0),card("J",1)], board: [], position: "دیلر (BTN)", villain: "اسمال و بیگ‌بلایند", style: "متعادل", pot: 1.5, call: 0, bet: 0, raiseTo: 2.5, stack: 12, equity: 0.6, correct: "allin", close: ["raise"], handName: "آس و سرباز با استک ۱۲ بیگ‌بلایند", lesson: "با ۱۲ بیگ‌بلایند، ریز کوچک تو را به تصمیم سخت بعد از فلاپ می‌رساند؛ آل‌این هم بلایندها را می‌گیرد و هم وقتی کال شوی شانس خوبی داری.", history: [["فولد تا دیلر", "همه فولد کردند و فقط بلایندها مانده‌اند."]] },
  { band: 2, category: 4, street: "پیش‌فلاپ", hero: [card("9",0),card("9",1)], board: [], position: "کات‌آف (CO)", villain: "دیلر و بلایندها", style: "متعادل", pot: 1.5, call: 0, bet: 0, raiseTo: 2.5, stack: 15, equity: 0.58, correct: "allin", close: ["raise"], handName: "جفت نه با استک ۱۵ بیگ‌بلایند", lesson: "جفت متوسط با استک کوتاه دست آل‌این است؛ ریز کوچک به دست‌های بالای زیادی اجازه می‌دهد ارزان فلاپ ببینند و تو را در موقعیت سخت بگذارند.", history: [["فولد تا کات‌آف", "بازیکن‌های اول فولد کردند."]] },
  { band: 3, category: 4, street: "پیش‌فلاپ", hero: [card("K",0),card("Q",1)], board: [], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "تهاجمی", pot: 4, call: 1.5, bet: 2.5, raiseTo: 10, stack: 18, equity: 0.55, correct: "allin", close: ["raise"], handName: "شاه و بی‌بی با استک ۱۸ بیگ‌بلایند", lesson: "مقابل باز کردن پهن دیلر و با ۱۸ بیگ‌بلایند، آل‌این هم فولد می‌گیرد و هم مقابل محدوده‌ی کال او شانس خوبی دارد؛ ۳بت کوچک پات را با استک کم باقی‌مانده سخت می‌کند.", history: [["دیلر ریز", "دیلر تا ۲٫۵ باز کرد و اسمال فولد کرد."]] },
  { band: 3, category: 4, street: "پیش‌فلاپ", hero: [card("A",2),card("5",2)], board: [], position: "اسمال‌بلایند (SB)", villain: "بیگ‌بلایند", style: "محتاط", pot: 1.5, call: 0.5, bet: 1, raiseTo: 3.5, stack: 10, equity: 0.55, correct: "allin", close: [], handName: "آس و پنج هم‌خال با استک ۱۰ بیگ‌بلایند", lesson: "با ۱۰ بیگ‌بلایند مقابل فقط بیگ‌بلایند، آس هم‌خال دست آل‌این است؛ هم آس را مسدود می‌کنی و هم وقتی کال شوی قرعه‌ی رنگ و استریت داری.", history: [["فولد تا اسمال", "همه فولد کردند."]] },
  { band: 4, category: 4, street: "پیش‌فلاپ", hero: [card("A",0),card("K",1)], board: [], position: "بیگ‌بلایند (BB)", villain: "کات‌آف", style: "تهاجمی", pot: 12, call: 7.5, bet: 8, raiseTo: 24, stack: 32, equity: 0.58, correct: "allin", close: ["call"], handName: "آس و شاه مقابل ۳بت", lesson: "مقابل ۳بت بازیکن تهاجمی و با ۳۲ بیگ‌بلایند، آل‌این با AK هم دست‌های ضعیف‌تر را فولد می‌دهد و هم مقابل محدوده‌ی کال شانس خوبی دارد.", history: [["کات‌آف ریز، دیلر ۳بت", "کات‌آف باز کرد و دیلر تا ۸ بیگ‌بلایند ۳بت کرد؛ اسمال فولد کرد و نوبت توست."]] },
  { band: 4, category: 3, street: "فلاپ", hero: [card("Q",0),card("J",0)], board: [card("10",0),card("9",2),card("2",0)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "تهاجمی", pot: 18, call: 12, bet: 12, raiseTo: 36, stack: 40, equity: 0.52, outs: 15, correct: "allin", close: ["raise"], handName: "قرعه‌ی رنگ و استریت با استک متوسط", lesson: "قرعه‌ی ۱۵ اوتی روی فلاپ حتی مقابل ست هم شانس زیادی دارد؛ آل‌این هم فولد می‌گیرد و هم هر دو کارت بعدی را تضمین می‌کند.", history: [["پیش‌فلاپ", "تو باز کردی و بیگ‌بلایند کال کرد."],["فلاپ", "حریف دو سوم پات شرط بست."]] },
  { band: 1, category: 1, street: "ترن", hero: [card("K",3),card("Q",1)], board: [card("A",0),card("8",2),card("4",1),card("2",3)], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "تهاجمی", pot: 14, call: 10.5, bet: 10.5, raiseTo: 32, stack: 80, equity: 0.1, correct: "fold", close: [], handName: "شاه بالا زیر آس", lesson: "بدون جفت و بدون قرعه‌ی واقعی، مقابل شرط سه‌چهارم پات روی ترن ادامه دادن فقط پول دور ریختن است؛ اوت‌هایت هم تمیز نیستند.", history: [["پیش‌فلاپ", "دیلر باز کرد و تو کال کردی."],["فلاپ", "تو چک دادی، حریف شرط بست و تو کال کردی."],["ترن", "تو چک دادی و حریف سه‌چهارم پات شرط بست."]] },
  { band: 1, category: 0, street: "پیش‌فلاپ", hero: [card("A",1),card("8",2)], board: [], position: "زیر تیغ (UTG)", villain: "پنج بازیکن پشت سر", style: "متعادل", pot: 1.5, call: 0, bet: 0, raiseTo: 2.5, stack: 100, equity: 0.44, correct: "fold", close: [], handName: "آس و هشت غیرهم‌خال", lesson: "آس‌های غیرهم‌خال کوچک از UTG تحت سلطه‌ی آس‌های بهترند و بعد از فلاپ تصمیم‌های سختی می‌سازند؛ از جایگاه دیر بازی‌شان کن.", history: [["بلایندها", "همه تا تو فولد کردند."]] },
  { band: 2, category: 1, street: "ریور", hero: [card("10",0),card("10",2)], board: [card("K",1),card("Q",3),card("7",0),card("4",2),card("2",1)], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "محتاط", pot: 26, call: 19.5, bet: 19.5, raiseTo: 60, stack: 62, equity: 0.16, correct: "fold", close: [], handName: "جفت ده زیر شاه و بی‌بی", lesson: "شرط سه‌چهارم پات روی ریور ۳۰٪ شانس لازم دارد و بازیکن محتاط در این میز به‌ندرت بلوف می‌زند؛ جفت ده‌ات بیشتر دست‌های ارزشی او را می‌بازد.", history: [["پیش‌فلاپ تا ترن", "حریف در هر مرحله شرط بست و تو کال کردی."],["ریور", "حریف سه‌چهارم پات شرط بست."]] },
  { band: 2, category: 0, street: "پیش‌فلاپ", hero: [card("7",1),card("6",1)], board: [], position: "دیلر (BTN)", villain: "کات‌آف", style: "متعادل", pot: 4, call: 2.5, bet: 2.5, raiseTo: 8, stack: 100, equity: 0.44, correct: "call", close: [], handName: "هفت و شش هم‌خال در جایگاه", lesson: "دست متصل هم‌خال در جایگاه و با استک عمیق کال خوبی مقابل باز کردن کات‌آف است؛ می‌توانی استریت و رنگ بسازی و بعد از فلاپ آخرین نفر تصمیم بگیری.", history: [["کات‌آف ریز", "کات‌آف تا ۲٫۵ باز کرد."]] },
  { band: 3, category: 1, street: "فلاپ", hero: [card("A",0),card("Q",0)], board: [card("Q",2),card("9",1),card("5",3)], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "تهاجمی", pot: 5.5, call: 3.7, bet: 3.7, raiseTo: 11, stack: 92, equity: 0.72, correct: "call", close: ["raise"], handName: "تاپ‌پیر تاپ‌کیکر خارج از جایگاه", lesson: "دست قوی داری ولی ریز کردن دست‌های ضعیف‌تر حریف تهاجمی را فولد می‌دهد؛ کال کردن بلوف‌ها و شرط‌های بعدی او را نگه می‌دارد.", history: [["پیش‌فلاپ", "دیلر باز کرد و تو کال کردی."],["فلاپ", "تو چک دادی و دیلر دو سوم پات شرط بست."]] },
  { band: 3, category: 5, street: "ریور", hero: [card("A",1),card("10",2)], board: [card("10",0),card("8",3),card("5",1),card("3",2),card("K",0)], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "بلوف‌زن", pot: 32, call: 10.7, bet: 10.7, raiseTo: 34, stack: 58, equity: 0.4, correct: "call", close: [], handName: "جفت ده با کیکر آس", lesson: "شرط یک‌سوم پات فقط ۲۰٪ شانس لازم دارد و حریف بلوف‌زن قرعه‌های از دست‌رفته‌ی زیادی دارد؛ کال کردن درست است.", history: [["پیش‌فلاپ تا ترن", "حریف شرط بست و تو با تاپ‌پیر کال کردی."],["ریور", "حریف یک‌سوم پات شرط بست."]] },
  { band: 4, category: 5, street: "ریور", hero: [card("K",2),card("J",0)], board: [card("K",0),card("Q",1),card("8",2),card("4",3),card("A",2)], position: "بیگ‌بلایند (BB)", villain: "دیلر", style: "محتاط", pot: 38, call: 38, bet: 38, raiseTo: 95, stack: 52, equity: 0.14, correct: "fold", close: [], handName: "جفت شاه زیر آس ریور", lesson: "شرط به اندازه‌ی پات ۳۳٫۳٪ شانس لازم دارد؛ آس ریور محدوده‌ی ارزشی بازیکن محتاط را قوی کرده و او به‌ندرت این اندازه بلوف می‌زند.", history: [["پیش‌فلاپ تا ترن", "حریف محتاط در هر مرحله شرط بست."],["ریور", "آس آمد و حریف به اندازه‌ی پات شرط بست."]] },
  { band: 4, category: 2, street: "ریور", hero: [card("8",0),card("8",1)], board: [card("8",2),card("K",3),card("5",0),card("3",1),card("2",2)], position: "دیلر (BTN)", villain: "بیگ‌بلایند", style: "زیاد کال می‌کند", pot: 44, call: 22, bet: 22, raiseTo: 70, stack: 48, equity: 0.92, correct: "allin", close: ["raise"], handName: "ست هشت روی ریور", lesson: "ست روی میز خشک تقریباً ناتس است و حریف زیاد کال می‌کند؛ با استک باقی‌مانده‌ی کم، آل‌این بیشترین پول را از شاه‌ها و جفت‌های او می‌گیرد.", history: [["پیش‌فلاپ تا ترن", "تو شرط بستی و حریف کال کرد."],["ریور", "حریف نصف پات شرط بست."]] },
];

function bandForLevel(level) {
  if (level <= 200) return 1;
  if (level <= 450) return 2;
  if (level <= 750) return 3;
  return 4;
}

function buildScenario(level) {
  const band = bandForLevel(level);
  const pool = lessonTemplates.filter((item) => item.band === band);
  const template = pool[(level - 1) % pool.length];
  const variant = Math.floor((level - 1) / pool.length);
  const scale = [1, 2, 0.5, 3, 1.5][variant % 5];
  const pot = Math.round(template.pot * scale * 10) / 10;
  const bet = Math.round((template.bet ?? template.call) * scale * 10) / 10;
  const call = Math.round(template.call * scale * 10) / 10;
  const raiseTo = Math.round(template.raiseTo * scale * 10) / 10;
  const stack = template.stack;
  const requiredEquity = call > 0 ? call / (pot + bet + call) : 0;
  const evCall = template.equity * (pot + bet) - (1 - template.equity) * call;

  return {
    level,
    category: categories[template.category],
    difficulty: Math.min(10, 1 + Math.floor((level - 1) / 100)),
    street: template.street,
    hole: template.hero,
    board: template.board,
    position: template.position,
    opponentStyle: template.style,
    opponentAction: template.history[template.history.length - 1][1],
    stack,
    pot,
    bet,
    call,
    raiseTo,
    allIn: stack,
    requiredEquity,
    equity: template.equity,
    outs: template.outs || null,
    evCall,
    correct: template.correct,
    closeActions: template.close || [],
    handName: template.handName,
    lesson: template.lesson,
    history: template.history,
    checkLabel: template.checkLabel || null,
    text: `${template.handName} داری و در جایگاه ${template.position} هستی. حریف ${template.style} است. قبل از تصمیم، فلش‌بک دست را ببین.`,
  };
}

const defaultState = () => ({
  level: 1,
  rating: 1000,
  correct: 0,
  close: 0,
  wrong: 0,
  streak: 0,
  bestStreak: 0,
  categories: Object.fromEntries(categories.map((item) => [item.id, { played: 0, points: 0 }])),
  finished: false,
});

let state = loadState();
let scenario = buildScenario(Math.min(state.level, TOTAL_LEVELS));
let answered = false;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved.level !== "number") return defaultState();
    return { ...defaultState(), ...saved };
  } catch {
    return defaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function rankFor(rating) {
  if (rating >= 2400) return "استاد میز";
  if (rating >= 2100) return "حرفه‌ای";
  if (rating >= 1800) return "بازیکن پیشرفته";
  if (rating >= 1500) return "بازیکن ماهر";
  if (rating >= 1250) return "در حال پیشرفت";
  if (rating >= 1050) return "آشنا با میز";
  return "تازه‌کار";
}

function cardHtml(card) {
  return `<div class="card ${card.suit.red ? "red" : ""}" aria-label="${card.rank} ${card.suit.name}">
    <span class="rank">${card.rank}</span><span class="suit">${card.suit.symbol}</span>
    <span class="center-suit">${card.suit.symbol}</span>
  </div>`;
}

function renderCards() {
  document.querySelector("#holeCards").innerHTML = scenario.hole.map(cardHtml).join("");
  const boardSlots = [...scenario.board];
  while (boardSlots.length < 5) boardSlots.push(null);
  document.querySelector("#boardCards").innerHTML = boardSlots
    .map((card) => (card ? cardHtml(card) : '<div class="card empty"></div>'))
    .join("");
}

function actionLabel(action) {
  const facingBet = scenario.call > 0;
  return {
    fold: ["فولد", "دست را رها کن و چیپی از دست نده"],
    call: facingBet
      ? [`کال ${faNumber(scenario.call)} بیگ‌بلایند`, "قیمت حریف را بپرداز و ادامه بده"]
      : [scenario.checkLabel || "لیمپ", scenario.checkLabel ? "بدون شرط، نوبت را رد کن" : "فقط بیگ‌بلایند را کامل کن"],
    raise: [facingBet ? `ریز تا ${faNumber(scenario.raiseTo)}` : `شرط/ریز ${faNumber(scenario.raiseTo)}`, "فشار بیاور و اندازه پات را کنترل کن"],
    allin: [`آل‌این ${faNumber(scenario.allIn)}`, "همه موجودی را وسط بگذار"],
  }[action];
}

function renderChoices() {
  const actions = ["fold", "call", "raise", "allin"];
  document.querySelector("#choices").innerHTML = actions.map((action, index) => {
    const [title, description] = actionLabel(action);
    return `<button class="choice" type="button" data-action="${action}">
      <span class="choice-key">گزینه ${faNumber(index + 1)}</span>
      <strong>${title}</strong><small>${description}</small>
    </button>`;
  }).join("");

  document.querySelectorAll(".choice").forEach((button) => {
    button.addEventListener("click", () => answer(button.dataset.action));
  });
}

function renderStats() {
  const played = state.correct + state.close + state.wrong;
  const accuracy = played ? Math.round(((state.correct + state.close * 0.5) / played) * 100) : 0;
  const completed = Math.min(played, TOTAL_LEVELS);

  document.querySelector("#heroLevel").textContent = faNumber(Math.min(state.level, TOTAL_LEVELS));
  document.querySelector("#heroRating").textContent = faNumber(state.rating);
  document.querySelector("#heroAccuracy").textContent = `${faNumber(accuracy)}٪`;
  document.querySelector("#progressText").textContent = `${faNumber(completed)} از ${faNumber(TOTAL_LEVELS)}`;
  document.querySelector("#progressBar").style.width = `${(completed / TOTAL_LEVELS) * 100}%`;
  document.querySelector("#rankName").textContent = rankFor(state.rating);
  document.querySelector("#rankScore").textContent = faNumber(state.rating);
  document.querySelector("#correctCount").textContent = faNumber(state.correct);
  document.querySelector("#closeCount").textContent = faNumber(state.close);
  document.querySelector("#bestStreak").textContent = faNumber(state.bestStreak);
  document.querySelector("#currentStreak").textContent = faNumber(state.streak);

  document.querySelector("#categoryStats").innerHTML = categories.map((category) => {
    const item = state.categories[category.id] || { played: 0, points: 0 };
    const percent = item.played ? Math.round((item.points / (item.played * 100)) * 100) : 0;
    return `<div class="category-row">
      <div class="category-row-head"><span>${category.name}</span><b>${faNumber(percent)}٪</b></div>
      <div class="category-track"><div class="category-fill" style="width:${percent}%"></div></div>
    </div>`;
  }).join("");
}

function renderScenario() {
  answered = false;
  scenario = buildScenario(Math.min(state.level, TOTAL_LEVELS));

  document.querySelector("#scenarioCategory").textContent = scenario.category.name;
  document.querySelector("#scenarioDifficulty").textContent = `سطح دشواری ${faNumber(scenario.difficulty)}`;
  document.querySelector("#scenarioId").textContent = `مرحله ${faNumber(scenario.level)} از ${faNumber(TOTAL_LEVELS)}`;
  document.querySelector("#opponentAction").textContent = scenario.opponentAction;
  document.querySelector("#opponentStyle").textContent = `سبک حریف: ${scenario.opponentStyle}`;
  document.querySelector("#streetLabel").textContent = scenario.street;
  document.querySelector("#potSize").textContent = faNumber(scenario.pot);
  document.querySelector("#positionLabel").textContent = scenario.position;
  document.querySelector("#stackLabel").textContent = `موجودی: ${faNumber(scenario.stack)} بیگ‌بلایند`;
  document.querySelector("#scenarioText").textContent = scenario.text;
  document.querySelector("#callAmount").textContent = faNumber(scenario.call);
  document.querySelector("#potAfterCall").textContent = faNumber(scenario.pot + scenario.bet + scenario.call);
  document.querySelector("#requiredEquity").textContent = faPercent(scenario.requiredEquity);
  document.querySelector("#feedback").classList.add("hidden");

  renderCards();
  renderChoices();
  renderStats();
  startReplay();
}

function explanationFor(action) {
  const best = actionLabel(scenario.correct)[0];
  const outsText = scenario.outs ? ` این دست ${faNumber(scenario.outs)} اوت دارد.` : "";
  const priceText = scenario.call > 0
    ? ` پات قبل از شرط حریف ${faNumber(scenario.pot)} بیگ‌بلایند بود، حریف ${faNumber(scenario.bet)} شرط بست و کال تو ${faNumber(scenario.call)} است؛ پس شانس لازم ${faPercent(scenario.requiredEquity)} و شانس تقریبی دست تو مقابل محدوده‌ی حریف ${faPercent(scenario.equity)} است.`
    : ` شانس تقریبی دست تو مقابل محدوده‌ی ادامه‌ی حریف ${faPercent(scenario.equity)} برآورد می‌شود.`;
  if (action === scenario.correct) return `${scenario.lesson}${outsText}${priceText}`;
  return `انتخاب تو ${actionLabel(action)[0]} بود، اما بهترین تصمیم ${best} است. ${scenario.lesson}${outsText}${priceText}`;
}

function answer(action) {
  if (answered || state.finished) return;
  answered = true;

  const isCorrect = action === scenario.correct;
  const isClose = !isCorrect && scenario.closeActions.includes(action);
  const basePoints = isCorrect ? 100 : isClose ? 55 : 0;
  const difficultyBonus = isCorrect ? scenario.difficulty * 2 : 0;
  const points = basePoints + difficultyBonus;
  const ratingChange = isCorrect ? 8 + scenario.difficulty : isClose ? 2 : -7;

  if (isCorrect) {
    state.correct += 1;
    state.streak += 1;
  } else if (isClose) {
    state.close += 1;
    state.streak = 0;
  } else {
    state.wrong += 1;
    state.streak = 0;
  }
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.rating = Math.max(100, state.rating + ratingChange);

  const categoryState = state.categories[scenario.category.id] || { played: 0, points: 0 };
  categoryState.played += 1;
  categoryState.points += basePoints;
  state.categories[scenario.category.id] = categoryState;
  saveState();

  document.querySelectorAll(".choice").forEach((button) => {
    button.disabled = true;
    if (button.dataset.action === scenario.correct) button.classList.add("correct");
    else if (button.dataset.action === action && isClose) button.classList.add("close");
    else if (button.dataset.action === action) button.classList.add("wrong");
  });

  const badge = document.querySelector("#feedbackBadge");
  badge.textContent = isCorrect ? "تصمیم درست" : isClose ? "تصمیم نزدیک" : "تصمیم اشتباه";
  badge.className = `feedback-badge ${isCorrect ? "" : isClose ? "close" : "wrong"}`;
  document.querySelector("#feedbackTitle").textContent = isCorrect
    ? "بهترین تصمیم را گرفتی"
    : isClose
      ? "قابل قبول بود، اما بهترین نبود"
      : `بهترین تصمیم: ${actionLabel(scenario.correct)[0]}`;
  document.querySelector("#pointsEarned").textContent = `+${faNumber(points)}`;
  document.querySelector("#feedbackReason").textContent = explanationFor(action);
  document.querySelector("#equityValue").textContent = faPercent(scenario.equity);
  document.querySelector("#neededValue").textContent = faPercent(scenario.requiredEquity);
  document.querySelector("#evValue").textContent = `${scenario.evCall >= 0 ? "+" : "−"}${faNumber(Math.abs(Math.round(scenario.evCall)))} چیپ`;
  document.querySelector("#feedback").classList.remove("hidden");
  document.querySelector("#nextButton").textContent = state.level >= TOTAL_LEVELS ? "مشاهده امتیاز نهایی" : "مرحله بعدی ←";
  renderStats();
  document.querySelector("#feedback").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function showFinish() {
  state.finished = true;
  saveState();
  const played = state.correct + state.close + state.wrong;
  const accuracy = played ? Math.round(((state.correct + state.close * 0.5) / played) * 100) : 0;
  document.querySelector("#finalRating").textContent = faNumber(state.rating);
  document.querySelector("#finalRank").textContent = `رتبه نهایی: ${rankFor(state.rating)}`;
  document.querySelector("#finalSummary").textContent =
    `در ${faNumber(played)} مرحله، ${faNumber(state.correct)} تصمیم درست، ${faNumber(state.close)} تصمیم نزدیک و دقت کلی ${faNumber(accuracy)}٪ داشتی. بهترین زنجیره‌ات ${faNumber(state.bestStreak)} پاسخ درست پیاپی بود.`;
  document.querySelector("#finishModal").classList.remove("hidden");
}

document.querySelector("#nextButton").addEventListener("click", () => {
  if (state.level >= TOTAL_LEVELS) {
    showFinish();
    return;
  }
  state.level += 1;
  saveState();
  renderScenario();
  window.scrollTo({ top: document.querySelector(".game-shell").offsetTop - 90, behavior: "smooth" });
});

function resetGame() {
  state = defaultState();
  saveState();
  document.querySelector("#finishModal").classList.add("hidden");
  renderScenario();
}

document.querySelector("#resetProgress").addEventListener("click", () => {
  if (window.confirm("پیشرفت و امتیاز فعلی پاک شود و از مرحله اول شروع کنی؟")) resetGame();
});
document.querySelector("#playAgain").addEventListener("click", resetGame);

document.addEventListener("keydown", (event) => {
  if (answered) {
    if (event.key === "Enter") document.querySelector("#nextButton").click();
    return;
  }
  const actions = ["fold", "call", "raise", "allin"];
  const index = Number(event.key) - 1;
  if (actions[index]) answer(actions[index]);
});

renderScenario();
if (state.finished) showFinish();

// Online leaderboard (Supabase REST). Falls back to a local demo row until
// the public Supabase URL and anon key are added in config.js.
let leaderboardPeriod = "all";

function leaderboardConfig() {
  return window.POKER_LEADERBOARD_CONFIG || {};
}

function periodStart(period) {
  const now = new Date();
  if (period === "day") now.setHours(0, 0, 0, 0);
  else if (period === "week") now.setDate(now.getDate() - 7);
  else return null;
  return now.toISOString();
}

async function fetchLeaderboard() {
  const status = document.querySelector("#leaderboardStatus");
  const list = document.querySelector("#leaderboardList");
  const { supabaseUrl, supabaseAnonKey } = leaderboardConfig();

  if (!supabaseUrl || !supabaseAnonKey) {
    status.textContent = "لیدربورد آنلاین به‌زودی فعال می‌شود؛ فعلاً امتیاز شما روی همین دستگاه ذخیره می‌شود.";
    list.innerHTML = `<li class="top"><span class="leaderboard-rank">۱</span>
      <span class="leaderboard-player"><strong>شما</strong><small>${rankFor(state.rating)}</small></span>
      <span class="leaderboard-level">مرحله ${faNumber(Math.min(state.level, TOTAL_LEVELS))}</span>
      <span class="leaderboard-rating">${faNumber(state.rating)}</span></li>`;
    return;
  }

  status.textContent = "در حال بارگذاری رتبه‌ها…";
  const params = new URLSearchParams({
    select: "player_name,rating,level,correct,accuracy,created_at",
    order: "rating.desc,created_at.desc",
    limit: "50",
  });
  const start = periodStart(leaderboardPeriod);
  if (start) params.set("created_at", `gte.${start}`);

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/leaderboard_scores?${params}`, {
      headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}` },
    });
    if (!response.ok) throw new Error("leaderboard fetch failed");
    const rows = await response.json();
    status.textContent = rows.length ? "بهترین بازیکن‌ها بر اساس امتیاز مهارت" : "هنوز امتیازی ثبت نشده؛ اولین نفر باش.";
    list.innerHTML = rows.map((row, index) => `<li class="${index < 3 ? "top" : ""}">
      <span class="leaderboard-rank">${faNumber(index + 1)}</span>
      <span class="leaderboard-player"><strong></strong><small>دقت ${faNumber(row.accuracy)}٪ • ${faNumber(row.correct)} پاسخ درست</small></span>
      <span class="leaderboard-level">مرحله ${faNumber(row.level)}</span>
      <span class="leaderboard-rating">${faNumber(row.rating)}</span></li>`).join("");
    list.querySelectorAll(".leaderboard-player strong").forEach((element, index) => {
      element.textContent = rows[index].player_name;
    });
  } catch {
    status.textContent = "اتصال به لیدربورد برقرار نشد؛ کمی بعد دوباره تلاش کن.";
    list.innerHTML = "";
  }
}

async function submitLeaderboardScore() {
  const input = document.querySelector("#playerName");
  const status = document.querySelector("#leaderboardStatus");
  const playerName = input.value.trim();
  const { supabaseUrl, supabaseAnonKey } = leaderboardConfig();

  if (playerName.length < 2) {
    status.textContent = "اول اسمت را وارد کن.";
    input.focus();
    return;
  }
  localStorage.setItem("poker-player-name", playerName);

  if (!supabaseUrl || !supabaseAnonKey) {
    status.textContent = "اسم ذخیره شد؛ به محض فعال‌شدن لیدربورد آنلاین، امتیازت ثبت می‌شود.";
    fetchLeaderboard();
    return;
  }

  const played = state.correct + state.close + state.wrong;
  const accuracy = played ? Math.round(((state.correct + state.close * 0.5) / played) * 100) : 0;
  status.textContent = "در حال ثبت امتیاز…";
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/leaderboard_scores`, {
      method: "POST",
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        player_name: playerName,
        rating: state.rating,
        level: Math.min(state.level, TOTAL_LEVELS),
        correct: state.correct,
        accuracy,
      }),
    });
    if (!response.ok) throw new Error("score submit failed");
    status.textContent = "امتیازت ثبت شد.";
    fetchLeaderboard();
  } catch {
    status.textContent = "ثبت امتیاز انجام نشد؛ دوباره تلاش کن.";
  }
}

document.querySelector("#playerName").value = localStorage.getItem("poker-player-name") || "";
document.querySelector("#submitScore").addEventListener("click", submitLeaderboardScore);
document.querySelectorAll(".leaderboard-tabs button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".leaderboard-tabs button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    leaderboardPeriod = button.dataset.period;
    fetchLeaderboard();
  });
});
fetchLeaderboard();

// Flashback replay: shows how the hand reached the decision point.
let replayTimer = null;
let replayIndex = 0;
let replayEvents = [];
let replayPlayers = [];

function buildReplay() {
  const styles = ["محتاط", "تهاجمی", "متعادل", "بلوف‌زن", "زیاد کال می‌کند", "حرفه‌ای"];
  const names = ["سارا", "رضا", "مریم", "علی", "نیلوفر", "کیان"];
  replayPlayers = names.map((name, index) => ({
    name,
    style: index === 0 ? scenario.opponentStyle : styles[(index + scenario.level) % styles.length],
    folded: false,
    action: "منتظر",
  }));
  // Hero seat is shown separately at the bottom of the table.
  return scenario.history.map(([action, text], index) => ({
    player: index === scenario.history.length - 1 ? 0 : (index + 2) % replayPlayers.length,
    action,
    text,
    folded: action.includes("فولد"),
  }));
}

function renderSeats(activePlayer = -2) {
  document.querySelector("#seats").innerHTML = replayPlayers.map((player, index) => `
    <div class="seat seat-${index} ${index === activePlayer ? "active" : ""} ${player.folded ? "folded" : ""}">
      <strong>${player.name}</strong>
      <small>${player.style}</small>
      <span>${player.action}</span>
    </div>`).join("");
}

function setChoicesEnabled(enabled) {
  document.querySelectorAll(".choice").forEach((button) => {
    if (!answered) button.disabled = !enabled;
  });
}

function showReplayStep() {
  const event = replayEvents[replayIndex];
  if (!event) return finishReplay();
  if (event.player >= 0) {
    replayPlayers[event.player].action = event.action;
    replayPlayers[event.player].folded = event.folded;
  }
  renderSeats(event.player);
  document.querySelector("#replayText").textContent = event.text;
  document.querySelector("#replayProgress").style.width = `${((replayIndex + 1) / replayEvents.length) * 100}%`;
  document.querySelector("#replaySteps").innerHTML = replayEvents.map((item, index) =>
    `<span class="${index < replayIndex ? "done" : index === replayIndex ? "current" : ""}">${item.action}</span>`).join("");
}

function finishReplay() {
  clearInterval(replayTimer);
  replayTimer = null;
  renderSeats(-2);
  document.querySelector("#replayText").textContent = "فلش‌بک تمام شد؛ حالا با اطلاعاتی که از رفتار بازیکن‌ها گرفتی، تصمیم بگیر.";
  document.querySelector("#replayProgress").style.width = "100%";
  setChoicesEnabled(true);
}

function startReplay() {
  clearInterval(replayTimer);
  replayEvents = buildReplay();
  replayIndex = 0;
  setChoicesEnabled(false);
  showReplayStep();
  replayTimer = setInterval(() => {
    replayIndex += 1;
    if (replayIndex >= replayEvents.length) finishReplay();
    else showReplayStep();
  }, scenario.level <= 100 ? 1250 : 950);
}

document.querySelector("#replayButton").addEventListener("click", startReplay);
document.querySelector("#skipReplayButton").addEventListener("click", () => {
  replayEvents.forEach((event) => {
    if (event.player >= 0) {
      replayPlayers[event.player].action = event.action;
      replayPlayers[event.player].folded = event.folded;
    }
  });
  finishReplay();
});

// Monte Carlo equity versus an explicit villain range, by player style.
// This is raw showdown equity against that range; a villain who has bet
// several streets usually holds a narrower range than the starting one,
// so the lesson text still explains the decision in context.
const villainRanges = {
  "محتاط": ["AA","KK","QQ","JJ","TT","99","88","77","AKs","AQs","AJs","ATs","KQs","KJs","QJs","JTs","AKo","AQo","KQo"],
  "متعادل": ["AA","KK","QQ","JJ","TT","99","88","77","66","55","AKs","AQs","AJs","ATs","A9s","A5s","KQs","KJs","KTs","QJs","QTs","JTs","T9s","98s","87s","AKo","AQo","AJo","KQo","KJo","QJo"],
  "تهاجمی": ["AA","KK","QQ","JJ","TT","99","88","77","66","55","44","33","22","AKs","AQs","AJs","ATs","A9s","A8s","A7s","A6s","A5s","A4s","A3s","A2s","KQs","KJs","KTs","K9s","QJs","QTs","Q9s","JTs","J9s","T9s","98s","87s","76s","65s","54s","AKo","AQo","AJo","ATo","KQo","KJo","QJo","JTo"],
  "بلوف‌زن": ["AA","KK","QQ","JJ","TT","99","88","77","66","55","44","33","22","AKs","AQs","AJs","ATs","A9s","A8s","A7s","A6s","A5s","A4s","A3s","A2s","KQs","KJs","KTs","K9s","QJs","QTs","Q9s","JTs","J9s","T9s","98s","87s","76s","65s","54s","AKo","AQo","AJo","ATo","KQo","KJo","QJo","JTo"],
  "زیاد کال می‌کند": ["JJ","TT","99","88","77","66","55","44","33","22","AJs","ATs","A9s","A8s","A7s","A6s","A5s","A4s","A3s","A2s","KQs","KJs","KTs","K9s","QJs","QTs","Q9s","JTs","J9s","T9s","98s","87s","76s","65s","54s","AJo","ATo","KQo","KJo","KTo","QJo","QTo","JTo"],
  "حرفه‌ای": ["AA","KK","QQ","JJ","TT","99","88","77","66","55","AKs","AQs","AJs","ATs","A9s","A5s","KQs","KJs","KTs","QJs","QTs","JTs","T9s","98s","87s","AKo","AQo","AJo","KQo","KJo","QJo"],
};

function expandRange(classes) {
  const combos = [];
  const suitNames = ["spade", "heart", "diamond", "club"];
  const rankName = (ch) => ch === "T" ? "10" : ch;
  for (const cls of classes) {
    if (cls.length === 2 && cls[0] === cls[1]) {
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++)
        combos.push([card(rankName(cls[0]), i), card(rankName(cls[0]), j)]);
    } else if (cls.endsWith("s")) {
      for (let i = 0; i < 4; i++) combos.push([card(rankName(cls[0]), i), card(rankName(cls[1]), i)]);
    } else if (cls.endsWith("o")) {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++)
        if (i !== j) combos.push([card(rankName(cls[0]), i), card(rankName(cls[1]), j)]);
    }
  }
  return combos;
}

function evaluateSeven(cards) {
  const vals = cards.map((c) => c.value).sort((a, b) => b - a);
  const suitCounts = {};
  cards.forEach((c) => { suitCounts[c.suit.name] = (suitCounts[c.suit.name] || 0) + 1; });
  const flushSuit = Object.keys(suitCounts).find((name) => suitCounts[name] >= 5);
  const flushVals = flushSuit ? cards.filter((c) => c.suit.name === flushSuit).map((c) => c.value).sort((a, b) => b - a) : [];
  const straightHigh = (vs) => {
    const uniq = [...new Set(vs)].sort((a, b) => b - a);
    if (uniq.includes(14)) uniq.push(1);
    for (let i = 0; i + 4 < uniq.length; i++) if (uniq[i] - uniq[i + 4] === 4) return uniq[i];
    return 0;
  };
  const pack = (cat, rest) => [cat, ...rest];
  const sf = flushVals.length ? straightHigh(flushVals) : 0;
  if (sf) return pack(8, [sf]);
  const counts = {};
  vals.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
  const groups = Object.entries(counts).map(([v, c]) => [Number(v), c]).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  if (groups[0][1] === 4) return pack(7, [groups[0][0], Math.max(...vals.filter((v) => v !== groups[0][0]))]);
  if (groups[0][1] === 3 && groups[1][1] >= 2) return pack(6, [groups[0][0], groups[1][0]]);
  if (flushVals.length) return pack(5, flushVals.slice(0, 5));
  const st = straightHigh(vals);
  if (st) return pack(4, [st]);
  if (groups[0][1] === 3) return pack(3, [groups[0][0], ...vals.filter((v) => v !== groups[0][0]).slice(0, 2)]);
  const pairs = groups.filter((g) => g[1] === 2).map((g) => g[0]).sort((a, b) => b - a);
  if (pairs.length >= 2) return pack(2, [pairs[0], pairs[1], Math.max(...vals.filter((v) => v !== pairs[0] && v !== pairs[1]))]);
  if (pairs.length === 1) return pack(1, [pairs[0], ...vals.filter((v) => v !== pairs[0]).slice(0, 3)]);
  return pack(0, vals.slice(0, 5));
}

function compareScores(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0);
  }
  return 0;
}

function monteCarloEquity(trials = 4000) {
  const known = new Set([...scenario.hole, ...scenario.board].map((c) => c.rank + c.suit.name));
  const villain = expandRange(villainRanges[scenario.opponentStyle] || villainRanges["متعادل"])
    .filter((combo) => combo.every((c) => !known.has(c.rank + c.suit.name)));
  const deck = [];
  for (const rank of ranks) for (let s = 0; s < 4; s++) {
    const c = card(rank, s);
    if (!known.has(c.rank + c.suit.name)) deck.push(c);
  }
  let score = 0;
  for (let t = 0; t < trials; t++) {
    const v = villain[Math.floor(Math.random() * villain.length)];
    const rest = deck.filter((c) => !v.some((x) => x.rank === c.rank && x.suit.name === c.suit.name));
    const board = [...scenario.board];
    while (board.length < 5) board.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
    const cmp = compareScores(evaluateSeven([...scenario.hole, ...board]), evaluateSeven([...v, ...board]));
    score += cmp > 0 ? 1 : cmp === 0 ? 0.5 : 0;
  }
  return score / trials;
}

document.querySelector("#equityButton").addEventListener("click", () => {
  const result = monteCarloEquity();
  document.querySelector("#equityResult").textContent =
    `شبیه‌سازی ۴۰۰۰ دست مقابل محدوده‌ی بازیکن ${scenario.opponentStyle}: شانس برد تقریبی دست تو ${faPercent(result)} است. توجه: این شانس خام مقابل محدوده‌ی شروع حریف است؛ حریفی که چند مرحله شرط بسته معمولاً محدوده‌ی باریک‌تری دارد، برای همین توضیح درس تصمیم نهایی را با توجه به روند دست می‌گوید.`;
});
