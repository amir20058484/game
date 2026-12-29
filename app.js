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

function handStrength(hole, board, random) {
  const [a, b] = hole;
  const high = Math.max(a.value, b.value);
  const low = Math.min(a.value, b.value);
  let score = 18 + (high - 2) * 3.1 + (low - 2) * 1.15;

  if (a.value === b.value) score += 24 + a.value * 1.25;
  if (a.suit.symbol === b.suit.symbol) score += 5;
  if (Math.abs(a.value - b.value) === 1) score += 4;
  if (high === 14 && low >= 10) score += 8;

  const boardValues = board.map((card) => card.value);
  const matches = hole.filter((card) => boardValues.includes(card.value)).length;
  score += matches * 17;
  if (matches === 2) score += 12;
  if (board.length && new Set(boardValues).size < boardValues.length) score += 5;

  const flushDraw = board.length >= 3 && hole.some(
    (card) => board.filter((item) => item.suit.symbol === card.suit.symbol).length >= 2,
  );
  if (flushDraw) score += 8;

  const allValues = [...new Set([...hole, ...board].map((card) => card.value))].sort((x, y) => x - y);
  let connected = 1;
  let bestConnected = 1;
  for (let i = 1; i < allValues.length; i += 1) {
    connected = allValues[i] === allValues[i - 1] + 1 ? connected + 1 : 1;
    bestConnected = Math.max(bestConnected, connected);
  }
  if (bestConnected >= 4) score += 9;
  if (bestConnected >= 5) score += 18;

  score += (random() - 0.5) * 14;
  return clamp(score / 100, 0.05, 0.96);
}

function describeHand(hole, board) {
  const [a, b] = hole;
  const boardValues = board.map((card) => card.value);
  const matches = hole.filter((card) => boardValues.includes(card.value)).length;
  if (a.value === b.value && matches) return "ست یا بهتر";
  if (matches === 2) return "دو جفت یا بهتر";
  if (matches === 1) return "یک جفت";
  if (a.value === b.value) return "جفت در دست";
  if (a.suit.symbol === b.suit.symbol && board.filter((card) => card.suit.symbol === a.suit.symbol).length >= 2) {
    return "قرعه رنگ";
  }
  if (Math.max(a.value, b.value) === 14) return "آس بالا";
  return "دست ساخته‌نشده";
}

function buildScenario(level) {
  const random = seededRandom(987654321 + level * 7919);
  const deck = makeDeck(random);
  const categoryPool = level <= 200
    ? categories.slice(0, 2)
    : level <= 450
      ? categories.slice(0, 4)
      : level <= 750
        ? categories.slice(0, 5)
        : categories;
  const category = categoryPool[(level - 1) % categoryPool.length];
  const difficulty = Math.min(10, 1 + Math.floor((level - 1) / 100));

  let street = "پیش‌فلاپ";
  let boardCount = 0;
  if (category.id === "river") {
    street = "ریور";
    boardCount = 5;
  } else if (category.id !== "preflop") {
    const streetPick = random();
    if (streetPick > 0.72) {
      street = "ترن";
      boardCount = 4;
    } else {
      street = "فلاپ";
      boardCount = 3;
    }
  }

  const hole = [deck.pop(), deck.pop()];
  const board = Array.from({ length: boardCount }, () => deck.pop());
  const position = pick(random, positions);
  const opponentStyle = pick(random, opponentStyles);
  const stack = Math.round(35 + random() * 145);
  const pot = Math.round((8 + random() * (35 + difficulty * 8)) / 5) * 5;
  const betRatio = pick(random, [0.33, 0.5, 0.66, 0.75, 1, 1.25]);
  const call = Math.max(5, Math.round((pot * betRatio) / 5) * 5);
  const raiseTo = Math.min(stack * 2, call + Math.round((pot * (0.75 + random() * 0.8)) / 5) * 5);
  const allIn = stack * 2;
  const requiredEquity = call / (pot + call * 2);
  let equity = handStrength(hole, board, random);

  if (category.id === "value") equity = clamp(equity + 0.18, 0.05, 0.97);
  if (category.id === "bluff") equity = clamp(equity - 0.16, 0.04, 0.8);
  if (category.id === "potodds") equity = clamp(requiredEquity + (random() - 0.42) * 0.34, 0.05, 0.95);

  const foldEquity = opponentStyle === "محتاط" ? 0.58 : opponentStyle.includes("تلفن") ? 0.16 : 0.36;
  const evCall = equity * (pot + call) - (1 - equity) * call;
  const evRaise = foldEquity * pot + (1 - foldEquity) * (equity * (pot + raiseTo) - (1 - equity) * raiseTo);
  const evAllIn = foldEquity * 0.72 * pot + (1 - foldEquity * 0.72) * (equity * (pot + allIn) - (1 - equity) * allIn);

  const values = { fold: 0, call: evCall, raise: evRaise, allin: evAllIn };
  let correct = Object.entries(values).sort((a, b) => b[1] - a[1])[0][0];

  if (category.id === "value" && equity > 0.68) correct = stack <= 55 ? "allin" : "raise";
  if (category.id === "bluff" && foldEquity > 0.45 && equity < 0.42) correct = "raise";
  if (equity < requiredEquity - 0.13 && foldEquity < 0.45) correct = "fold";

  const sortedValues = Object.values(values).sort((a, b) => b - a);
  const closeThreshold = Math.max(6, pot * 0.14);
  const closeActions = Object.entries(values)
    .filter(([action, value]) => action !== correct && Math.abs(sortedValues[0] - value) <= closeThreshold)
    .map(([action]) => action);

  const opponentAction = boardCount === 0
    ? `قبل از شما تا ${faNumber(call)} ریز داده است`
    : `روی ${street} ${faNumber(call)} شرط بسته است`;

  const handName = describeHand(hole, board);
  const positionNote = ["دیلر", "کات‌آف"].includes(position)
    ? "جایگاه خوبی داری و بعد از حریف تصمیم می‌گیری."
    : "خارج از جایگاه هستی و تصمیم‌های بعدی سخت‌تر می‌شوند.";

  return {
    level,
    category,
    difficulty,
    street,
    hole,
    board,
    position,
    opponentStyle,
    opponentAction,
    stack,
    pot,
    call,
    raiseTo,
    allIn,
    requiredEquity,
    equity,
    evCall,
    values,
    correct,
    closeActions,
    handName,
    text: `${handName} داری و در جایگاه ${position} هستی. ${positionNote} حریف ${opponentStyle} است و حالا نوبت توست.`,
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
  return {
    fold: ["فولد", "دست را رها کن و چیپی از دست نده"],
    call: [`کال ${faNumber(scenario.call)}`, "قیمت حریف را بپرداز و ادامه بده"],
    raise: [`ریز تا ${faNumber(scenario.raiseTo)}`, "فشار بیاور و اندازه پات را کنترل کن"],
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
  document.querySelector("#potAfterCall").textContent = faNumber(scenario.pot + scenario.call * 2);
  document.querySelector("#requiredEquity").textContent = faPercent(scenario.requiredEquity);
  document.querySelector("#feedback").classList.add("hidden");

  renderCards();
  renderChoices();
  renderStats();
  startReplay();
}

function explanationFor(action) {
  const best = actionLabel(scenario.correct)[0];
  const equityText = faPercent(scenario.equity);
  const neededText = faPercent(scenario.requiredEquity);
  const common = `شانس تقریبی برد دست تو ${equityText} است، در حالی که برای کال‌کردن دست‌کم ${neededText} لازم داری.`;

  const reasons = {
    fold: `${common} قیمت پات برای ادامه مناسب نیست و ریز هم علیه این حریف آن‌قدر سودده نیست که ریسکش را توجیه کند؛ پس فولد از هدررفتن چیپ جلوگیری می‌کند.`,
    call: `${common} قیمت دریافتی مناسب است، اما دستت آن‌قدر قوی نیست که با ریز بزرگ پات را باد کنی. کال هم شانس برد را حفظ می‌کند و هم تصمیم بعدی را ارزان‌تر نگه می‌دارد.`,
    raise: scenario.equity > 0.58
      ? `${common} دستت جلوتر از محدوده احتمالی حریف است؛ ریز هم از دست‌های ضعیف‌تر ارزش می‌گیرد و هم اجازه نمی‌دهد حریف ارزان کارت بعدی را ببیند.`
      : `${common} با این حریف و این بافت میز، احتمال فولدگرفتن به‌اندازه‌ای هست که ریز به‌عنوان بلوف یا نیمه‌بلوف سودده شود؛ کال منفعلانه این فشار را ایجاد نمی‌کند.`,
    allin: `${common} موجودی نسبت به پات کم است و دستت به‌اندازه کافی قوی یا دارای شانس برد است؛ آل‌این حداکثر فشار و ارزش را می‌گیرد و تصمیم سخت بعدی را حذف می‌کند.`,
  };

  if (action === scenario.correct) return reasons[scenario.correct];
  return `انتخاب تو ${actionLabel(action)[0]} بود، اما بهترین تصمیم ${best} است. ${reasons[scenario.correct]}`;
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
  const random = seededRandom(13579 + scenario.level * 104729);
  const styles = ["محتاط", "تهاجمی", "متعادل", "بلوف‌زن", "زیاد کال می‌کند", "حرفه‌ای"];
  const names = ["سارا", "رضا", "مریم", "علی", "نیلوفر", "کیان"];
  replayPlayers = names.map((name, index) => ({
    name,
    style: index === 0 ? scenario.opponentStyle : styles[(index + scenario.level) % styles.length],
    folded: false,
    action: "منتظر",
  }));

  const events = [];
  const add = (player, action, text, folded = false) => events.push({ player, action, text, folded });
  const smallBlind = Math.max(5, Math.round(scenario.pot / 12 / 5) * 5);
  const bigBlind = smallBlind * 2;

  add(2, `اسمال‌بلایند ${faNumber(smallBlind)}`, `دست شروع شد؛ ${replayPlayers[2].name} اسمال‌بلایند ${faNumber(smallBlind)} را گذاشت.`);
  add(3, `بیگ‌بلایند ${faNumber(bigBlind)}`, `${replayPlayers[3].name} بیگ‌بلایند ${faNumber(bigBlind)} را گذاشت. کارت‌ها پخش شدند.`);

  if (scenario.level <= 100) {
    add(4, "فولد", `${replayPlayers[4].name} که بازیکنی ${replayPlayers[4].style} است، فولد کرد.`, true);
    add(5, "کال", `${replayPlayers[5].name} کال کرد تا فلاپ را ببیند.`);
    add(0, `ریز ${faNumber(scenario.call)}`, `${replayPlayers[0].name}، حریف ${scenario.opponentStyle}، ریز داد. حالا نوبت توست.`);
  } else {
    add(4, random() > 0.45 ? "فولد" : "کال", `${replayPlayers[4].name} با سبک ${replayPlayers[4].style} تصمیم گرفت.`, random() > 0.45);
    add(5, "ریز", `${replayPlayers[5].name} از جایگاه دیرتر ریز داد و فشار را زیاد کرد.`);
    add(1, "فولد", `${replayPlayers[1].name} دستش را رها کرد.`, true);
    add(2, "کال", `${replayPlayers[2].name} ریز را کال کرد.`);
    if (scenario.board.length >= 3) {
      add(-1, "فلاپ", `فلاپ باز شد: ${scenario.board.slice(0, 3).map((card) => `${card.rank}${card.suit.symbol}`).join(" ")}`);
      add(2, "چک", `${replayPlayers[2].name} روی فلاپ چک داد.`);
      add(0, `شرط ${faNumber(scenario.call)}`, `${replayPlayers[0].name} شرط بست و پات به ${faNumber(scenario.pot)} رسید.`);
    }
    if (scenario.board.length >= 4) {
      add(-1, "ترن", `کارت ترن آمد: ${scenario.board[3].rank}${scenario.board[3].suit.symbol}`);
      add(2, "چک", `${replayPlayers[2].name} دوباره چک داد.`);
      add(0, `شرط ${faNumber(scenario.call)}`, `${replayPlayers[0].name} روی ترن هم فشار آورد.`);
    }
    if (scenario.board.length >= 5) {
      add(-1, "ریور", `کارت ریور آمد: ${scenario.board[4].rank}${scenario.board[4].suit.symbol}`);
      add(0, `شرط ${faNumber(scenario.call)}`, `${replayPlayers[0].name} روی ریور شرط نهایی را گذاشت. حالا لحظه تصمیم توست.`);
    } else if (scenario.board.length === 0) {
      add(0, `ریز ${faNumber(scenario.call)}`, `${replayPlayers[0].name}، حریف ${scenario.opponentStyle}، دوباره ریز داد. حالا نوبت توست.`);
    }
  }
  return events;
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
