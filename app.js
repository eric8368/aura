const IMAGE_DIR = "Cards-png/";
const REVEAL_MS = 2000;
const FLIP_DOWN_MS = 700;
const SHUFFLE_MS = 1500; // 需涵蓋 shuffleGather 動畫本身(1.4s) + 最大 stagger 延遲(0.1s)

// --- 多語系 ---

const I18N = {
  zh: {
    indicatorLabel: "指引牌",
    placeholder: "？",
    reshuffle: "重新洗牌",
    generatePrompt: "產生 Prompt",
    copied: "已複製 ✓",
    copyFailed: "複製失敗",
    downloadResult: "下載結果",
    mobilePreview: "📱 手機預覽",
    langToggle: "EN",
    introReveal: "牌組準備好了，看仔細...",
    shuffling: "洗牌中...",
    pickIndicator: "先抽一張牌，決定這次要用哪種角度解讀",
    indicatorPicked: "指引牌選好了！接著依序點選三張牌",
    pickingRemaining: (n) => `再點 ${n} 張牌`,
    allPicked: "四張牌都選好了，往下滑，依序翻開看看結果",
    revealFirst: "點擊下方任一張牌，依序翻開看看結果",
    revealRemaining: (n) => `還有 ${n} 張牌沒翻開，點開看看吧`,
    allRevealed: "解讀完成！可以點「產生 Prompt」複製給 AI，或重新洗牌再抽一次",
    elementWord: "元素｜",
    spreadWord: "牌陣",
    spreadV1Option: "牌陣 v1",
    spreadV2Option: "牌陣 v2",
    promptHeader: "我抽了塔羅牌，想請你幫我解讀，以下是這次的抽牌結果：",
    promptFooter: "請根據以上三張牌的牌意，並結合牌陣的提問角度，給我一段完整、具體的解讀與建議。",
  },
  en: {
    indicatorLabel: "Guide Card",
    placeholder: "?",
    reshuffle: "Reshuffle",
    generatePrompt: "Generate Prompt",
    copied: "Copied ✓",
    copyFailed: "Copy failed",
    downloadResult: "Download Result",
    mobilePreview: "📱 Mobile Preview",
    langToggle: "中文",
    introReveal: "The deck is ready — take a good look...",
    shuffling: "Shuffling...",
    pickIndicator: "Pick a card first to decide which angle to read from",
    indicatorPicked: "Guide card picked! Now pick three more cards in order",
    pickingRemaining: (n) => `Pick ${n} more card${n > 1 ? "s" : ""}`,
    allPicked: "All four cards picked. Scroll down to reveal them one by one",
    revealFirst: "Click any card below to reveal it",
    revealRemaining: (n) => `${n} card${n > 1 ? "s" : ""} left to reveal`,
    allRevealed: "Reading complete! Click “Generate Prompt” to copy for AI, or reshuffle to try again",
    elementWord: " Element | ",
    spreadWord: "Spread",
    spreadV1Option: "Spread v1",
    spreadV2Option: "Spread v2",
    promptHeader: "I drew some tarot cards and would like your help interpreting them. Here is the result of this reading:",
    promptFooter: "Based on the meanings of these three cards and the spread's guiding question, please give me a complete and specific interpretation with advice.",
  },
};

let currentLang = localStorage.getItem("auraLang") === "en" ? "en" : "zh";

function t(key, ...args) {
  const entry = I18N[currentLang][key];
  return typeof entry === "function" ? entry(...args) : entry;
}

// 元素定陣系統：由指引牌的花色（或大阿爾克那）決定接下來三個格子的意義
// 有兩套版本可切換，兩套的 key（Wands/Cups/Swords/Pentacles/Major）結構一樣，差別只在措辭
const SPREAD_SETS = {
  v1: {
    Wands: {
      icon: "🔥",
      element: { zh: "火", en: "Fire" },
      name: { zh: "解題行動流", en: "Action & Breakthrough Flow" },
      positions: {
        zh: ["目前的阻礙/現況", "你該採取的具體行動", "行動後的突破與結果"],
        en: ["Current obstacle / situation", "The concrete action you should take", "The breakthrough & result"],
      },
      mantra: { zh: "別想了，這件事需要動起來解決！", en: "Stop overthinking — this needs action now!" },
    },
    Cups: {
      icon: "💧",
      element: { zh: "水", en: "Water" },
      name: { zh: "關係與情緒流", en: "Relationship & Emotion Flow" },
      positions: {
        zh: ["你的真實感受/狀態", "對方的感受／情感盲點", "如何療癒或改善互動"],
        en: ["Your true feelings / state", "The other person's feelings / emotional blind spot", "How to heal or improve the connection"],
      },
      mantra: { zh: "先處理心情，再處理事情。", en: "Deal with the feelings first, the situation second." },
    },
    Swords: {
      icon: "🌪️",
      element: { zh: "風", en: "Air" },
      name: { zh: "抉擇與盲點流", en: "Clarity & Decision Flow" },
      positions: {
        zh: ["你以為的真相", "客觀的事實", "理性的建議"],
        en: ["What you assume is true", "The objective facts", "A rational recommendation"],
      },
      mantra: { zh: "你現在腦袋太亂了，我們用最理智的方式攤開來看。", en: "Your mind is too tangled right now — let's lay it out logically." },
    },
    Pentacles: {
      icon: "🪨",
      element: { zh: "土", en: "Earth" },
      name: { zh: "時間發展流", en: "Timeline Flow" },
      positions: {
        zh: ["過去的基礎/起因", "現在的具體狀況", "未來的現實走向"],
        en: ["The past foundation / cause", "The present concrete situation", "The likely future direction"],
      },
      mantra: { zh: "這件事有它的自然生長週期，我們來看看進度條走到哪了。", en: "This has its own natural timeline — let's see how far along it is." },
    },
    Major: {
      icon: "🌟",
      element: { zh: "大阿爾克那", en: "Major Arcana" },
      name: { zh: "深度自我探索流", en: "Deep Self-Discovery Flow" },
      positions: {
        zh: ["宇宙要給你的考驗是什麼？", "你必須澈底放下/改變的舊模式", "這堂課最終會帶給你的成長"],
        en: ["What test is the universe giving you?", "The old pattern you must fully release or change", "The growth this lesson will ultimately bring"],
      },
      mantra: { zh: "這是一個人生大關卡，請用更高的視角來看待它！", en: "This is a major life turning point — view it from a higher perspective!" },
    },
  },
  v2: {
    Wands: {
      icon: "🔥",
      element: { zh: "火", en: "Fire" },
      name: { zh: "專案/行動", en: "Project / Action" },
      positions: {
        zh: ["具體卡關的環節", "第一步該做的動作", "短期可見的成效"],
        en: ["The specific point where you're stuck", "The first action you should take", "The short-term visible result"],
      },
      mantra: { zh: "", en: "" },
    },
    Cups: {
      icon: "💧",
      element: { zh: "水", en: "Water" },
      name: { zh: "關係/人際", en: "Relationship / People" },
      positions: {
        zh: ["雙方實際的互動模式", "該說的話或該做的表達", "關係實質上的變化"],
        en: ["How you two actually interact", "What you should say or express", "The real change in the relationship"],
      },
      mantra: { zh: "", en: "" },
    },
    Swords: {
      icon: "🌪️",
      element: { zh: "風", en: "Air" },
      name: { zh: "抉擇/策略", en: "Decision / Strategy" },
      positions: {
        zh: ["必須立刻停止的行為", "需要收集的關鍵資訊", "執行決策後的影響"],
        en: ["The behavior you must stop right now", "The key information you need to gather", "The impact after acting on the decision"],
      },
      mantra: { zh: "", en: "" },
    },
    Pentacles: {
      icon: "🪨",
      element: { zh: "土", en: "Earth" },
      name: { zh: "金錢/工作", en: "Money / Work" },
      positions: {
        zh: ["目前手邊可動用的資源", "資源與時間該投入在哪", "實際的物質回報或損失"],
        en: ["The resources currently at your disposal", "Where to invest your resources and time", "The real material gain or loss"],
      },
      mantra: { zh: "", en: "" },
    },
    Major: {
      icon: "🌟",
      element: { zh: "大牌", en: "Major Arcana" },
      name: { zh: "重大轉折", en: "Major Turning Point" },
      positions: {
        zh: ["無法控制的外部環境", "你可以掌控的具體作為", "最終達到的實質定位"],
        en: ["The external circumstances beyond your control", "The concrete action within your control", "The actual position you'll ultimately reach"],
      },
      mantra: { zh: "", en: "" },
    },
  },
};

let spreadVersion = localStorage.getItem("auraSpreadVersion") === "v1" ? "v1" : "v2";

function getSpreadKey(cardData) {
  if (cardData.file.startsWith("Wands")) return "Wands";
  if (cardData.file.startsWith("Cups")) return "Cups";
  if (cardData.file.startsWith("Swords")) return "Swords";
  if (cardData.file.startsWith("Pentacles")) return "Pentacles";
  return "Major";
}

const deckEl = document.getElementById("deck");
const indicatorSlotEl = document.getElementById("indicator-slot");
const indicatorLabelEl = document.getElementById("indicator-label");
const indicatorTextEl = document.getElementById("indicator-text");
const readingRowEl = document.getElementById("reading-row");
const slots = document.querySelectorAll("#reading-row .card-slot");
const spreadLabelEls = [
  document.getElementById("spread-label-0"),
  document.getElementById("spread-label-1"),
  document.getElementById("spread-label-2"),
];
const readingTextEls = [
  document.getElementById("reading-0"),
  document.getElementById("reading-1"),
  document.getElementById("reading-2"),
];
const reshuffleBtn = document.getElementById("reshuffle-btn");
const promptBtn = document.getElementById("prompt-btn");
const downloadBtn = document.getElementById("download-btn");
const promptEl = document.getElementById("prompt");
const langToggleBtn = document.getElementById("lang-toggle");
const mobileToggleBtn = document.getElementById("mobile-toggle");
const versionSelectEl = document.getElementById("spread-version-select");

let deck = [];
let indicatorCard = null; // 指引牌，決定牌陣方向
let indicatorRevealed = false;
let currentSpread = null;
let slotCards = [null, null, null]; // 三個格子裡放的牌（尚未翻開時也已經是固定身分）
let slotRevealed = [false, false, false];
let interactionEnabled = false;
let roundId = 0; // 防止「重新洗牌」時，前一輪還沒跑完的 setTimeout 干擾新的一輪
let promptState = { key: "pickIndicator", n: null };
let promptBtnTempState = false; // 按鈕暫時顯示「已複製/複製失敗」時，語言切換先不要蓋掉它

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 洗牌的同時就決定每張牌的身分，之後的翻牌只是把既定結果掀開，不是重新抽籤
// 逆位先關閉，所有牌固定正位
function buildDeck() {
  const full = TAROT_DECK.map(card => ({
    ...card,
    isReversed: false,
    rot: (Math.random() * 10 - 5).toFixed(1),
  }));
  return shuffle(full);
}

function cardName(cardData) {
  return currentLang === "zh" ? cardData.nameZh : cardData.nameEn;
}

function cardMeaning(cardData) {
  return currentLang === "zh" ? cardData.uprightZh : cardData.uprightEn;
}

function renderDeck() {
  deckEl.innerHTML = "";
  deck.forEach((cardData, i) => {
    const cardEl = document.createElement("div");
    cardEl.className = "deck-card";
    cardEl.style.setProperty("--rot", `${cardData.rot}deg`);

    const inner = document.createElement("div");
    inner.className = "deck-card-inner";

    const backFace = document.createElement("div");
    backFace.className = "deck-card-face back";
    const backSymbol = document.createElement("div");
    backSymbol.className = "back-symbol small";
    backSymbol.textContent = "✦";
    backFace.appendChild(backSymbol);

    const frontFace = document.createElement("div");
    frontFace.className = "deck-card-face front";
    const img = document.createElement("img");
    img.src = IMAGE_DIR + cardData.file;
    img.alt = cardData.nameEn;
    frontFace.appendChild(img);

    inner.appendChild(backFace);
    inner.appendChild(frontFace);
    cardEl.appendChild(inner);

    attachClickHandler(cardEl, i);
    deckEl.appendChild(cardEl);
  });
}

function updatePromptText(text) {
  promptEl.textContent = text;
}

function setPromptState(key, n) {
  promptState = { key, n };
  renderPrompt();
}

function renderPrompt() {
  updatePromptText(t(promptState.key, promptState.n));
}

function filledCount() {
  return slotCards.filter(c => c !== null).length;
}

// --- 點選邏輯：依序點指引牌 -> 第一張 -> 第二張 -> 第三張，四張都選好才捲動到下方翻牌 ---

function attachClickHandler(cardEl, deckIndex) {
  cardEl.addEventListener("click", () => {
    if (!interactionEnabled) return;
    if (indicatorCard === null) {
      selectIndicatorCard(deckIndex, cardEl);
      return;
    }
    const next = slotCards.indexOf(null);
    if (next === -1) return; // 四張都選完了，牌堆此時應該已經鎖住
    selectReadingCard(next, deckIndex, cardEl);
  });
}

// 點選當下，原本的格子直接用 visibility:hidden 隱藏（保留版面空間，形成空洞，不讓其他牌自動遞補），
// 用一張分身卡片飛向目標格子，抵達後淡出消失，讓點選也有跟拖曳一樣「牌飛過去」的回饋
function flyCardToSlot(cardEl, targetRect, onArrive) {
  const startRect = cardEl.getBoundingClientRect();
  cardEl.style.visibility = "hidden";

  const ghost = cardEl.cloneNode(true);
  ghost.classList.add("deck-card-ghost");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${startRect.left}px`,
    top: `${startRect.top}px`,
    width: `${startRect.width}px`,
    height: `${startRect.height}px`,
    margin: "0",
    zIndex: 1000,
    pointerEvents: "none",
    transition: "none",
  });
  document.body.appendChild(ghost);

  requestAnimationFrame(() => {
    ghost.style.transition = "left 0.5s cubic-bezier(0.4,0,0.2,1), top 0.5s cubic-bezier(0.4,0,0.2,1), opacity 0.4s ease 0.25s, transform 0.5s cubic-bezier(0.4,0,0.2,1)";
    ghost.style.left = `${targetRect.left + targetRect.width / 2 - startRect.width / 2}px`;
    ghost.style.top = `${targetRect.top + targetRect.height / 2 - startRect.height / 2}px`;
    ghost.style.opacity = "0";
    ghost.style.transform = "scale(0.6)";
  });

  setTimeout(() => {
    ghost.remove();
    onArrive();
  }, 500);
}

function selectIndicatorCard(deckIndex, cardEl) {
  const cardData = deck[deckIndex];
  indicatorCard = cardData;

  flyCardToSlot(cardEl, indicatorSlotEl.getBoundingClientRect(), () => {
    fillSlotFaceDown(indicatorSlotEl.querySelector(".card"), cardData);
  });
  setPromptState("indicatorPicked");
}

function selectReadingCard(index, deckIndex, cardEl) {
  const cardData = deck[deckIndex];
  slotCards[index] = cardData;

  flyCardToSlot(cardEl, slots[index].getBoundingClientRect(), () => {
    fillSlotFaceDown(slots[index].querySelector(".card"), cardData);
  });

  if (slotCards.every(c => c !== null)) {
    deckEl.classList.add("deck-disabled");
    setPromptState("allPicked");
    setTimeout(() => {
      indicatorSlotEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 550);
  } else {
    setPromptState("pickingRemaining", 3 - filledCount());
  }
}

// --- 格子共用邏輯 ---

function fillSlotFaceDown(card, cardData) {
  const frontFace = card.querySelector(".front-face");
  frontFace.innerHTML = "";

  const img = document.createElement("img");
  img.src = IMAGE_DIR + cardData.file;
  img.alt = cardData.nameEn;
  frontFace.appendChild(img);

  if (cardData.isReversed) card.classList.add("reversed");

  card.classList.add("filled", "pop-in");
  setTimeout(() => card.classList.remove("pop-in"), 400);
}

indicatorSlotEl.querySelector(".card").addEventListener("click", () => {
  const card = indicatorSlotEl.querySelector(".card");
  if (!card.classList.contains("filled") || indicatorRevealed) return;
  indicatorRevealed = true;
  card.classList.remove("back");
  card.classList.add("flipped");
  applySpread(indicatorCard);
});

slots.forEach((slotEl, i) => {
  const card = slotEl.querySelector(".card");
  card.addEventListener("click", () => {
    if (!card.classList.contains("filled") || slotRevealed[i]) return;
    slotRevealed[i] = true;
    card.classList.remove("back");
    card.classList.add("flipped");
    showResultFor(i, slotCards[i]);

    if (slotRevealed.every(r => r)) {
      promptBtn.disabled = false;
      downloadBtn.disabled = false;
      setPromptState("allRevealed");
    } else {
      setPromptState("revealRemaining", slotRevealed.filter(r => !r).length);
    }
  });
});

// 依指引牌的花色（或大阿爾克那）+ 目前選的牌陣版本，計算並畫出牌陣內容
// 拆成獨立函式是因為切換牌陣版本時也要能重新套用，但不能動到翻牌進度或提示文字
function computeAndRenderSpread(cardData) {
  const key = getSpreadKey(cardData);
  currentSpread = SPREAD_SETS[spreadVersion][key];

  spreadLabelEls.forEach((el, i) => { el.textContent = currentSpread.positions[currentLang][i]; });
  renderIndicatorText();
}

// 指引牌翻開後才會呼叫：計算牌陣、解鎖下方三格、更新提示文字，這三張牌其實已經選好了，只是還沒翻開
function applySpread(cardData) {
  computeAndRenderSpread(cardData);
  readingRowEl.classList.remove("locked");
  setPromptState("revealFirst");
}

function renderIndicatorText() {
  if (!currentSpread) return;
  indicatorTextEl.innerHTML = "";
  const h3 = document.createElement("h3");
  h3.textContent = `${currentSpread.icon} ${currentSpread.element[currentLang]}${t("elementWord")}${currentSpread.name[currentLang]}`;
  indicatorTextEl.appendChild(h3);

  const mantra = currentSpread.mantra[currentLang];
  if (mantra) {
    const p = document.createElement("p");
    p.textContent = mantra;
    indicatorTextEl.appendChild(p);
  }
}

// --- 牌意（直接顯示在對應牌的正下方） ---

function showResultFor(position, cardData) {
  const container = readingTextEls[position];
  container.innerHTML = "";

  const h3 = document.createElement("h3");
  h3.textContent = cardName(cardData);

  const p = document.createElement("p");
  p.textContent = cardMeaning(cardData);

  container.appendChild(h3);
  container.appendChild(p);
}

// --- 產生給 AI 解讀用的 Prompt ---

function buildPrompt() {
  const bracket = currentLang === "zh" ? (s) => `【${s}】` : (s) => `[${s}] `;
  const colon = currentLang === "zh" ? "：" : ": ";

  const lines = [];
  lines.push(t("promptHeader"));
  lines.push("");
  lines.push(`${bracket(t("spreadWord"))}${currentSpread.icon} ${currentSpread.element[currentLang]}${t("elementWord")}${currentSpread.name[currentLang]}`);
  const mantra = currentSpread.mantra[currentLang];
  if (mantra) {
    lines.push(currentLang === "zh" ? `（${mantra}）` : `(${mantra})`);
  }
  lines.push("");
  lines.push(`${bracket(t("indicatorLabel"))}${cardName(indicatorCard)}`);
  lines.push("");
  slotCards.forEach((cardData, i) => {
    lines.push(`${bracket(currentSpread.positions[currentLang][i])}${cardName(cardData)}${colon}${cardMeaning(cardData)}`);
  });
  lines.push("");
  lines.push(t("promptFooter"));
  return lines.join("\n");
}

promptBtn.addEventListener("click", async () => {
  if (promptBtn.disabled) return;
  const text = buildPrompt();
  try {
    await navigator.clipboard.writeText(text);
    promptBtnTempState = true;
    promptBtn.textContent = t("copied");
    setTimeout(() => { promptBtnTempState = false; promptBtn.textContent = t("generatePrompt"); }, 1500);
  } catch (err) {
    promptBtnTempState = true;
    promptBtn.textContent = t("copyFailed");
    setTimeout(() => { promptBtnTempState = false; promptBtn.textContent = t("generatePrompt"); }, 1500);
  }
});

// --- 下載目前三張牌的結果圖 ---

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// 依可用寬度換行：優先照空白斷詞（英文），單一詞超寬時（常見於中文，因為沒有空白）再逐字斷行
function wrapText(ctx, text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let line = "";

  words.forEach(word => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
      return;
    }
    if (line) lines.push(line);
    if (ctx.measureText(word).width <= maxWidth) {
      line = word;
      return;
    }
    let sub = "";
    for (const ch of word) {
      const t2 = sub + ch;
      if (ctx.measureText(t2).width > maxWidth && sub) {
        lines.push(sub);
        sub = ch;
      } else {
        sub = t2;
      }
    }
    line = sub;
  });
  if (line) lines.push(line);
  return lines;
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function generateResultCanvas() {
  const scale = 2; // 提高輸出解析度
  const padding = 48;
  const colGap = 44;
  const cardW = 280;
  const cardH = Math.round((cardW * 78) / 46);
  const headerH = 84;
  const labelH = 52;
  const nameH = 34;
  const meaningH = 130;

  const width = padding * 2 + cardW * 3 + colGap * 2;
  const height = headerH + labelH + cardH + nameH + meaningH + padding;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#241a38");
  grad.addColorStop(0.45, "#14101f");
  grad.addColorStop(1, "#0a0812");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#f0d896";
  ctx.font = "bold 26px 'Noto Serif TC', serif";
  ctx.fillText("✦ Aura ✦", width / 2, 40);

  if (currentSpread) {
    ctx.fillStyle = "#b3a8c7";
    ctx.font = "15px 'Noto Serif TC', serif";
    const spreadLine = `${currentSpread.icon} ${currentSpread.element[currentLang]}${t("elementWord")}${currentSpread.name[currentLang]}`;
    ctx.fillText(spreadLine, width / 2, 64);
  }

  const images = await Promise.all(slotCards.map(c => loadImage(IMAGE_DIR + c.file)));

  slotCards.forEach((cardData, i) => {
    const colX = padding + i * (cardW + colGap);
    const centerX = colX + cardW / 2;
    let y = headerH;

    ctx.fillStyle = "#b3a8c7";
    ctx.font = "15px 'Noto Serif TC', serif";
    const labelLines = wrapText(ctx, currentSpread.positions[currentLang][i], cardW - 4);
    labelLines.slice(0, 2).forEach((line, li) => {
      ctx.fillText(line, centerX, y + 14 + li * 20);
    });
    y += labelH;

    ctx.save();
    roundRectPath(ctx, colX, y, cardW, cardH, 12);
    ctx.clip();
    ctx.drawImage(images[i], colX, y, cardW, cardH);
    ctx.restore();
    ctx.strokeStyle = "rgba(201, 162, 75, 0.6)";
    ctx.lineWidth = 2;
    roundRectPath(ctx, colX, y, cardW, cardH, 12);
    ctx.stroke();
    y += cardH + 30;

    ctx.fillStyle = "#f0d896";
    ctx.font = "bold 19px 'Noto Serif TC', serif";
    ctx.fillText(cardName(cardData), centerX, y);
    y += nameH;

    ctx.fillStyle = "#ede6f5";
    ctx.font = "15px 'Noto Serif TC', serif";
    const meaningLines = wrapText(ctx, cardMeaning(cardData), cardW - 10);
    meaningLines.forEach((line, li) => {
      ctx.fillText(line, centerX, y + li * 22);
    });
  });

  return canvas;
}

function triggerBlobDownload(blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "aura-reading.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

downloadBtn.addEventListener("click", async () => {
  if (downloadBtn.disabled) return;
  const originalText = downloadBtn.textContent;
  downloadBtn.disabled = true;
  downloadBtn.textContent = currentLang === "zh" ? "產生中..." : "Generating...";
  try {
    const canvas = await generateResultCanvas();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    const file = new File([blob], "aura-reading.png", { type: "image/png" });

    // 用「瀏覽器是否支援分享檔案」判斷，而不是猜測裝置種類：
    // 支援的話（多半是手機瀏覽器）跳出原生分享選單，可以直接存相簿或轉傳；不支援就照舊直接下載檔案
    const canUseShare = navigator.canShare && navigator.canShare({ files: [file] });
    if (canUseShare) {
      try {
        await navigator.share({
          files: [file],
          title: "Aura",
          text: currentLang === "zh" ? "我的塔羅牌閱讀結果" : "My Aura tarot reading",
        });
      } catch (shareErr) {
        if (shareErr.name !== "AbortError") triggerBlobDownload(blob); // 使用者自己取消分享就不用做任何事
      }
    } else {
      triggerBlobDownload(blob);
    }
  } finally {
    downloadBtn.disabled = false;
    downloadBtn.textContent = originalText;
  }
});

// --- 語言切換：套用目前語言到畫面上所有文字，狀態不變只是換一種語言顯示 ---

function applyLanguage() {
  document.documentElement.lang = currentLang === "zh" ? "zh-Hant" : "en";

  indicatorLabelEl.textContent = t("indicatorLabel");
  reshuffleBtn.textContent = t("reshuffle");
  langToggleBtn.textContent = t("langToggle");
  mobileToggleBtn.textContent = t("mobilePreview");
  versionSelectEl.options[0].textContent = t("spreadV1Option");
  versionSelectEl.options[1].textContent = t("spreadV2Option");

  if (!promptBtnTempState) {
    promptBtn.textContent = t("generatePrompt");
  }
  downloadBtn.textContent = t("downloadResult");

  spreadLabelEls.forEach((el, i) => {
    el.textContent = currentSpread ? currentSpread.positions[currentLang][i] : t("placeholder");
  });

  renderIndicatorText();

  slotRevealed.forEach((revealed, i) => {
    if (revealed) showResultFor(i, slotCards[i]);
  });

  renderPrompt();
}

function setLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("auraLang", lang);
  applyLanguage();
}

langToggleBtn.addEventListener("click", () => {
  setLanguage(currentLang === "zh" ? "en" : "zh");
});

// --- 牌陣版本切換：只換措辭用的資料表，不影響目前的翻牌進度 ---

versionSelectEl.value = spreadVersion;

versionSelectEl.addEventListener("change", () => {
  spreadVersion = versionSelectEl.value;
  localStorage.setItem("auraSpreadVersion", spreadVersion);
  if (indicatorRevealed) {
    computeAndRenderSpread(indicatorCard); // 指引牌已經翻開的話，直接用新版本重新畫出牌陣內容
  }
});

// --- 手機預覽：強制套用手機版樣式並用手機外框包住內容，方便在電腦上預覽 ---

mobileToggleBtn.addEventListener("click", () => {
  const isOn = document.body.classList.toggle("mobile-preview");
  mobileToggleBtn.classList.toggle("active", isOn);
});

// --- 一局的開場流程：正面秀牌 -> 蓋牌 -> 洗牌動畫(同時重新隨機) -> 開放點選指引牌 ---

// 幫每張牌算出「移動到牌堆中心」的位移量，讓 78 張牌聚成一疊再散開歸位，比單純抖動更像真的在洗牌
function playShuffleGather() {
  const cards = [...deckEl.querySelectorAll(".deck-card")];
  const deckRect = deckEl.getBoundingClientRect();
  const centerX = deckRect.left + deckRect.width / 2;
  const centerY = deckRect.top + deckRect.height / 2;

  cards.forEach(el => {
    const r = el.getBoundingClientRect();
    const gx = centerX - (r.left + r.width / 2);
    const gy = centerY - (r.top + r.height / 2);
    el.style.setProperty("--gx", `${gx.toFixed(1)}px`);
    el.style.setProperty("--gy", `${gy.toFixed(1)}px`);
    el.style.setProperty("--pile-rot-a", `${(Math.random() * 30 - 15).toFixed(1)}deg`);
    el.style.setProperty("--pile-rot-b", `${(Math.random() * 30 - 15).toFixed(1)}deg`);
    el.style.setProperty("--pile-z", `${Math.floor(Math.random() * cards.length)}`);
    el.style.setProperty("--shuffle-delay", `${(Math.random() * 0.1).toFixed(2)}s`);
    el.classList.add("shuffling");
  });
}

function resetCardVisual(card) {
  card.style.transition = "none";
  card.classList.remove("flipped", "reversed", "filled", "pop-in");
  card.classList.add("back");
  void card.offsetWidth;
  card.style.transition = "";
  card.querySelector(".front-face").innerHTML = "";
}

function resetSlotsInstant() {
  slots.forEach(slot => resetCardVisual(slot.querySelector(".card")));
  resetCardVisual(indicatorSlotEl.querySelector(".card"));

  readingTextEls.forEach(el => { el.innerHTML = ""; });
  indicatorTextEl.innerHTML = "";
  spreadLabelEls.forEach(el => { el.textContent = t("placeholder"); });
  readingRowEl.classList.add("locked");
  promptBtn.disabled = true;
  promptBtnTempState = false;
  promptBtn.textContent = t("generatePrompt");
  downloadBtn.disabled = true;
}

function startRound() {
  const myRound = ++roundId;

  interactionEnabled = false;
  indicatorCard = null;
  indicatorRevealed = false;
  currentSpread = null;
  slotCards = [null, null, null];
  slotRevealed = [false, false, false];
  resetSlotsInstant();
  deckEl.classList.remove("deck-disabled");

  deck = buildDeck();
  renderDeck();
  setPromptState("introReveal");

  requestAnimationFrame(() => {
    if (myRound !== roundId) return;
    deckEl.querySelectorAll(".deck-card").forEach(el => el.classList.add("flipped"));
  });

  setTimeout(() => {
    if (myRound !== roundId) return;
    deckEl.querySelectorAll(".deck-card").forEach(el => el.classList.remove("flipped"));
    setPromptState("shuffling");

    setTimeout(() => {
      if (myRound !== roundId) return;

      deck = buildDeck(); // 重新隨機每一張牌的身分
      renderDeck();

      requestAnimationFrame(() => {
        if (myRound !== roundId) return;
        playShuffleGather();
      });

      setTimeout(() => {
        if (myRound !== roundId) return;
        deckEl.querySelectorAll(".deck-card").forEach(el => el.classList.remove("shuffling"));
        interactionEnabled = true;
        setPromptState("pickIndicator");
      }, SHUFFLE_MS);
    }, FLIP_DOWN_MS);
  }, REVEAL_MS);
}

reshuffleBtn.addEventListener("click", startRound);

applyLanguage();
startRound();
