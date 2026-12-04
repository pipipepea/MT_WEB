"use strict";

(() => {
const goalMessages = {
  start: {
    text: "Bạn có thể bắt đầu từ Pinyin, 4 thanh điệu và câu chào 你好 (nǐ hǎo).",
    links: [
      { label: "Xem lộ trình HSK 1 →", href: "#khoa-hoc" },
      { label: "Nhắn hỏi lịch học →", href: "#lien-he" }
    ]
  },
  speak: {
    text: "Lớp giao tiếp rèn phản xạ từ gọi món, hỏi giá đến trò chuyện du lịch và công việc hằng ngày.",
    links: [
      { label: "Xem học phí & hình thức →", href: "#hoc-phi" },
      { label: "Nhắn hỏi lịch học →", href: "#lien-he" }
    ]
  },
  exam: {
    text: "Bạn có thể xem lộ trình chi tiết từng cấp từ HSK 1 đến HSK 4 hoặc hỏi lịch ôn thi cùng mình.",
    links: [
      { label: "Xem lộ trình HSK 1–4 →", href: "#khoa-hoc" },
      { label: "Đăng ký tư vấn →", href: "#lien-he" }
    ]
  }
};

const welcome = document.querySelector("#loi-chao");
const quiz = document.querySelector("#quiz");
if (!welcome || !quiz || typeof lessonTopics === "undefined") return;
const goalMessage = document.querySelector("#goal-message");
const goalButtons = [...welcome.querySelectorAll("[data-goal]")];

for (const button of goalButtons) {
  button.addEventListener("click", () => {
    for (const option of goalButtons) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    const choice = goalMessages[button.dataset.goal];
    if (!choice || !goalMessage) return;
    const linksWrap = document.createElement("span");
    linksWrap.className = "goal-links";
    for (const item of choice.links) {
      const link = document.createElement("a");
      link.className = "goal-link";
      link.href = item.href;
      link.textContent = item.label;
      linksWrap.append(link);
    }
    goalMessage.replaceChildren(choice.text, " ", linksWrap);
  });
}

const ROUND_SIZE = 5;
const modeButtons = [...quiz.querySelectorAll("[data-mode]")];
const step = document.querySelector("#quiz-step");
const progress = document.querySelector("#quiz-progress");
const streakPill = document.querySelector("#quiz-streak");
const scorePill = document.querySelector("#quiz-score");
const floatPraise = document.querySelector("#quiz-float-praise");
const prompt = document.querySelector("#quiz-prompt");
const stage = document.querySelector("#quiz-stage");
const question = document.querySelector("#quiz-question");
const sentence = document.querySelector("#quiz-sentence");
const sentencePinyin = document.querySelector("#quiz-pinyin");
const speakBtn = document.querySelector("#quiz-speak");
const answer = document.querySelector("#quiz-answer");
const options = document.querySelector("#quiz-options");
const feedback = document.querySelector("#quiz-feedback");
const hint = document.querySelector("#quiz-hint");
const action = document.querySelector("#quiz-action");
const invite = document.querySelector("#quiz-invite");
const quizBadge = document.querySelector("#quiz-badge");
const quizSummary = document.querySelector("#quiz-summary");
const quizRecap = document.querySelector("#quiz-recap");
const copyMsgBtn = document.querySelector("#quiz-copy-msg");
const celebration = document.querySelector("#quiz-celebration");

const hasSpeech = "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";
if (speakBtn) speakBtn.hidden = !hasSpeech;

let blossomStage = document.querySelector("#blossom-stage");
if (!blossomStage) {
  blossomStage = document.createElement("div");
  blossomStage.id = "blossom-stage";
  blossomStage.className = "blossom-stage";
  blossomStage.setAttribute("aria-hidden", "true");
  document.body.append(blossomStage);
}

let mode = "build";
let round = 0;
let questions = [];
let recentPhrases = [];
let selection = [];
let solved = false;
let finished = false;
let score = 0;
let streak = 0;
let cleanCount = 0;
let usedHint = false;
let scoreAwarded = false;
let stageMotion;
let praiseTimer;
let copyResetTimer;

const praiseLines = [
  "Tuyệt vời! Phát âm chuẩn lắm!",
  "Chính xác! Bạn nhớ rất nhanh!",
  "Quá đỉnh! Thêm một câu giao tiếp nữa!",
  "Chuẩn luôn! Tiếp tục giữ phong độ nhé!",
  "Hay lắm! Nói câu này rất tự nhiên!"
];

function popElement(el) {
  if (!el) return;
  el.classList.remove("is-pop");
  void el.offsetWidth;
  el.classList.add("is-pop");
}

function updateStats(animate = false) {
  if (streakPill) {
    streakPill.textContent = `🔥 Chuỗi ${streak}`;
    if (animate && streak > 0) popElement(streakPill);
  }
  if (scorePill) {
    scorePill.textContent = `⭐ ${score} điểm`;
    if (animate && score > 0) popElement(scorePill);
  }
}

function showFloatingPraise(text) {
  if (!floatPraise) return;
  window.clearTimeout(praiseTimer);
  const chip = document.createElement("span");
  chip.textContent = text;
  floatPraise.replaceChildren(chip);
  praiseTimer = window.setTimeout(() => {
    floatPraise.replaceChildren();
  }, 1500);
}

function spawnBlossomBurst(originX, originY, count, spreadScale = 1) {
  if (!blossomStage) return;
  const variants = ["is-peach", "is-apricot", "is-spark", "is-ribbon"];
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement("span");
    const kind = variants[i % variants.length];
    piece.className = `blossom-petal ${kind}`;

    const ratio = count > 1 ? i / (count - 1) : 0.5;
    const angle = (ratio - 0.5) * 2.5 + (Math.random() - 0.5) * 0.36;
    const reach = (110 + Math.random() * 190) * spreadScale;
    const lift = (120 + Math.random() * 170) * spreadScale;
    const dxPeak = Math.sin(angle) * reach;
    const dyPeak = -Math.cos(angle * 0.65) * lift;
    const dxEnd = dxPeak * (1.28 + Math.random() * 0.35);
    const dyEnd = dyPeak + 220 + Math.random() * 220;
    const rot = (Math.random() > 0.5 ? 1 : -1) * (240 + Math.round(Math.random() * 340));
    const scale = (0.78 + Math.random() * 0.55).toFixed(2);
    const duration = (1.45 + Math.random() * 0.75).toFixed(2);
    const delay = (Math.random() * 0.18).toFixed(2);

    piece.style.left = `${Math.round(originX)}px`;
    piece.style.top = `${Math.round(originY)}px`;
    piece.style.setProperty("--dx-peak", `${dxPeak.toFixed(1)}px`);
    piece.style.setProperty("--dy-peak", `${dyPeak.toFixed(1)}px`);
    piece.style.setProperty("--dx-end", `${dxEnd.toFixed(1)}px`);
    piece.style.setProperty("--dy-end", `${dyEnd.toFixed(1)}px`);
    piece.style.setProperty("--rot", `${rot}deg`);
    piece.style.setProperty("--petal-scale", scale);
    piece.style.setProperty("--petal-dur", `${duration}s`);
    piece.style.setProperty("--petal-delay", `${delay}s`);

    const cleanup = () => piece.remove();
    piece.addEventListener("animationend", cleanup, { once: true });
    window.setTimeout(cleanup, 2600);
    fragment.append(piece);
  }

  blossomStage.append(fragment);
}

function launchBlossoms(intensity) {
  const vw = window.innerWidth || 1000;
  const vh = window.innerHeight || 700;
  const rect = quiz.getBoundingClientRect();
  const inView = rect.width > 0 && rect.bottom > 0 && rect.top < vh;
  const centerX = inView ? rect.left + rect.width * 0.5 : vw * 0.5;
  const centerY = inView ? Math.max(120, Math.min(vh - 140, rect.top + rect.height * 0.45)) : vh * 0.48;

  if (intensity === "finish") {
    spawnBlossomBurst(centerX, centerY, 24, 1.15);
    spawnBlossomBurst(Math.max(40, vw * 0.16), vh * 0.72, 18, 1.15);
    spawnBlossomBurst(Math.min(vw - 40, vw * 0.84), vh * 0.72, 18, 1.15);
    return;
  }

  spawnBlossomBurst(centerX, centerY, 28, 1);
}

function celebrate(count) {
  if (!celebration) return;
  const pieces = document.createDocumentFragment();
  for (let index = 0; index < count; index += 1) {
    const piece = document.createElement("span");
    const angle = (index / (count - 1) - 0.5) * 2.5;
    const reach = 65 + (index % 4) * 25;
    piece.style.setProperty("--spark-x", `${Math.sin(angle) * reach}px`);
    piece.style.setProperty("--spark-y", `${48 - Math.cos(angle) * reach}px`);
    piece.style.setProperty("--spark-turn", `${index % 2 ? -165 : 165}deg`);
    piece.addEventListener("animationend", () => piece.remove(), { once: true });
    pieces.append(piece);
  }
  celebration.replaceChildren(pieces);
}

function speakChinese(text) {
  if (!hasSpeech || !text) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "zh-CN";
    utter.rate = 0.86;
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find(v => /^zh([-_](CN|Hans))?/i.test(v.lang));
    if (zhVoice) utter.voice = zhVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // Bỏ qua nếu trình duyệt không cho phép phát giọng nói.
  }
}

function slideStage() {
  stageMotion?.cancel();
  if (typeof stage?.animate !== "function") return;
  stageMotion = stage.animate([
    { opacity: 0.58, transform: "translateX(.45rem)" },
    { opacity: 1, transform: "none" }
  ], { duration: 420, easing: "cubic-bezier(.22,.72,.25,1)" });
}

function advanceQuestion() {
  let advanced = false;
  const showNext = () => {
    if (advanced) return;
    advanced = true;
    round += 1;
    renderQuestion();
    prompt.focus();
  };

  if (typeof stage?.animate !== "function") {
    showNext();
    return;
  }

  action.disabled = true;
  stageMotion?.cancel();
  stageMotion = stage.animate([
    { opacity: 1, transform: "none" },
    { opacity: 0.55, transform: "translateX(-.4rem)" }
  ], { duration: 170, easing: "ease-in", fill: "forwards" });
  if (stageMotion?.finished) {
    stageMotion.finished.then(showNext, showNext);
  } else {
    window.setTimeout(showNext, 175);
  }
}

function shuffle(items) {
  const result = [...items];
  for (let last = result.length - 1; last > 0; last -= 1) {
    const pick = Math.floor(Math.random() * (last + 1));
    [result[last], result[pick]] = [result[pick], result[last]];
  }
  return result;
}

function pickRoundEntries() {
  const allEntries = lessonTopics.flatMap(topic =>
    topic.phrases.map(phrase => ({ topic, phrase }))
  );
  const recentSet = new Set(recentPhrases);
  const fresh = shuffle(allEntries.filter(entry => !recentSet.has(entry.phrase)));

  const chosen = [];
  const usedTopics = new Set();

  // Ưu tiên chọn tối đa 1 câu mỗi chủ đề để 5 câu đa dạng nhất.
  for (const entry of fresh) {
    if (chosen.length >= ROUND_SIZE) break;
    if (!usedTopics.has(entry.topic.label)) {
      chosen.push(entry);
      usedTopics.add(entry.topic.label);
    }
  }
  for (const entry of fresh) {
    if (chosen.length >= ROUND_SIZE) break;
    if (!chosen.includes(entry)) chosen.push(entry);
  }

  if (chosen.length < ROUND_SIZE) {
    const chosenPhrases = new Set(chosen.map(item => item.phrase));
    const fallback = shuffle(allEntries.filter(entry => !chosenPhrases.has(entry.phrase)));
    for (const entry of fallback) {
      if (chosen.length >= ROUND_SIZE) break;
      chosen.push(entry);
    }
    recentPhrases = chosen.map(item => item.phrase);
  } else {
    recentPhrases = [...recentPhrases, ...chosen.map(item => item.phrase)].slice(-19);
  }

  return shuffle(chosen);
}

function buildQuestion(topic, phrase, type) {
  const full = phrase.cards.map(([han]) => han).join("") + (phrase.punctuation || "。");
  const base = { topic: topic.label, phrase, type, full };

  if (type === "meaning") {
    const sameTopic = shuffle(topic.phrases.filter(other => other !== phrase));
    const otherTopics = shuffle(
      lessonTopics.filter(t => t !== topic).flatMap(t => t.phrases)
    );
    const distractors = [];
    if (sameTopic[0]) distractors.push(sameTopic[0]);
    for (const candidate of [...otherTopics, ...sameTopic.slice(1)]) {
      if (distractors.length >= 2) break;
      if (candidate !== phrase && !distractors.includes(candidate)) {
        distractors.push(candidate);
      }
    }
    return {
      ...base,
      cards: [[phrase.meaning], ...distractors.map(d => [d.meaning])],
      answer: [0],
      prompt: "Câu này có nghĩa là gì?",
      sentence: full,
      sentencePinyin: phrase.pinyin
    };
  }

  if (type === "choose") {
    const blank = "___";
    return {
      ...base,
      cards: [phrase.cards[phrase.blank], ...phrase.distractors.slice(0, 2)],
      answer: [0],
      prompt: `Điền từ để nói “${phrase.meaning}”`,
      sentence: phrase.cards.map(([han], index) => index === phrase.blank ? blank : han).join("") + (phrase.punctuation || "。"),
      sentencePinyin: phrase.cards.map(([, reading], index) => index === phrase.blank ? blank : reading).join(" ")
    };
  }

  return {
    ...base,
    cards: phrase.cards,
    prompt: `Ghép câu “${phrase.meaning}”`,
    answer: phrase.cards.map((_, index) => index)
  };
}

function sameOrder(expected, actual) {
  return expected.length === actual.length && expected.every((word, index) => word === actual[index]);
}

function shuffledOptions(item) {
  const order = shuffle(item.cards.map((_, index) => index));
  // Không bày sẵn câu đúng trong hàng từ để ghép.
  if (item.type === "build" && sameOrder(item.answer, order)) {
    return order.reverse();
  }
  return order;
}

function startRound() {
  const entries = pickRoundEntries();
  const mixedTypes = shuffle(["build", "choose", "meaning", "build", "choose"]);
  questions = entries.map(({ topic, phrase }, index) => {
    const type = mode === "mixed" ? mixedTypes[index] : mode;
    const item = buildQuestion(topic, phrase, type);
    return { ...item, optionOrder: shuffledOptions(item) };
  });
  round = 0;
  score = 0;
  streak = 0;
  cleanCount = 0;
  updateStats(false);
  renderQuestion();
}

function currentQuestion() {
  return questions[round];
}

function showFeedback(message = "", kind = "") {
  feedback.textContent = message;
  feedback.dataset.kind = kind;
}

function showCorrectAnswer(intro, item) {
  showFeedback(intro + " ", "success");
  const han = document.createElement("strong");
  han.lang = "zh-Hans";
  han.textContent = item.full;
  const pinyin = document.createElement("span");
  pinyin.lang = "zh-Latn";
  pinyin.textContent = item.phrase.pinyin;
  feedback.append(han, " ", pinyin, " — ", item.phrase.explanation);
}

function createToken([word, reading], index, language) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "quiz-token";
  button.dataset.word = String(index);
  if (reading) button.classList.add("quiz-token-reading");
  const label = document.createElement("span");
  label.lang = language;
  label.textContent = word;
  button.append(label);
  if (reading) {
    const pinyin = document.createElement("span");
    pinyin.lang = "zh-Latn";
    pinyin.textContent = reading;
    button.append(pinyin);
  }
  return button;
}

function selectWord(index) {
  const item = currentQuestion();
  lessonEffects.play("tap");

  if (item.type === "build") {
    selection.push(index);
    if (gradeBuildIfComplete(item)) return;
    const correctSoFar = selection.every((word, position) => word === item.answer[position]);
    showFeedback(correctSoFar
      ? "Đúng vị trí rồi! Chọn thẻ tiếp theo nhé."
      : "Cứ ghép tiếp nhé. Bạn có thể bấm vào thẻ đã ghép để bỏ ra.");
    renderWords();
    options.querySelector("button:not(:disabled)")?.focus();
    return;
  }

  selection = [index];
  showFeedback("Bạn có thể đổi lựa chọn hoặc bấm Kiểm tra ngay.");
  renderWords();
  options.querySelector(`[data-word="${index}"]`)?.focus();
}

function gradeBuildIfComplete(item) {
  if (selection.length !== item.answer.length) return false;
  checkAnswer();
  if (!solved) {
    renderWords();
    const misplaced = selection.find((word, position) => word !== item.answer[position]);
    answer.querySelector(`[data-word="${misplaced}"]`)?.focus();
  } else if (!finished) {
    action.focus();
  }
  return true;
}

function removeWord(index) {
  selection = selection.filter(word => word !== index);
  showFeedback("Cứ thong thả nhé. Bạn có thể thử lại theo thứ tự khác.");
  renderWords();
  options.querySelector(`[data-word="${index}"]`)?.focus();
}

function renderWords() {
  const { cards, type, optionOrder } = currentQuestion();
  const building = type === "build";
  const language = type === "meaning" ? "vi" : "zh-Hans";
  options.replaceChildren();
  answer.replaceChildren();
  answer.hidden = !building;

  for (const index of optionOrder) {
    const button = createToken(cards[index], index, language);
    button.disabled = solved || (building && selection.includes(index));
    if (!building) button.setAttribute("aria-pressed", String(selection.includes(index)));
    button.addEventListener("click", () => selectWord(index));
    options.append(button);
  }

  if (building && !selection.length) {
    const placeholder = document.createElement("span");
    placeholder.className = "quiz-placeholder";
    placeholder.textContent = "Bấm một thẻ bên dưới để bắt đầu";
    answer.append(placeholder);
  }

  if (building) {
    selection.forEach(index => {
      const button = createToken(cards[index], index, language);
      button.title = "Bỏ từ này";
      button.disabled = solved;
      button.addEventListener("click", () => removeWord(index));
      answer.append(button);
    });
  }

  action.hidden = building && !solved;
  action.disabled = !solved && (building || selection.length !== 1);
  hint.disabled = !building && selection[0] === 0;
}

function renderQuestion() {
  const item = currentQuestion();
  const count = questions.length;
  selection = [];
  solved = false;
  finished = false;
  usedHint = false;
  scoreAwarded = false;
  quiz.removeAttribute("data-celebrate");
  celebration?.replaceChildren();
  step.textContent = `Câu ${round + 1} / ${count} · ${item.topic}`;
  progress.max = count;
  progress.value = round;
  prompt.textContent = item.prompt;
  question.hidden = false;
  sentence.textContent = item.sentence || "";
  sentence.hidden = !item.sentence;
  sentencePinyin.textContent = item.sentencePinyin || "";
  sentencePinyin.hidden = !item.sentencePinyin;
  invite.hidden = true;
  hint.hidden = false;
  action.textContent = "Kiểm tra";
  showFeedback(item.type === "build"
    ? "Chọn các thẻ theo thứ tự. Mình sẽ chấm ngay khi bạn ghép đủ."
    : "Đọc thử phiên âm hoặc nghe mẫu rồi chọn một đáp án nhé.");
  renderWords();
  if (!quiz.hidden) slideStage();
}

function checkAnswer() {
  const item = currentQuestion();
  if (!sameOrder(item.answer, selection)) {
    streak = 0;
    updateStats(false);
    showFeedback(item.type === "build"
      ? "Sắp được rồi! Bấm vào một thẻ đã ghép để bỏ ra, hoặc để mình gợi ý một bước nhé."
      : "Chưa đúng rồi, bạn thử đáp án khác hoặc bấm Giúp mình một bước nhé.", "retry");
    return;
  }

  solved = true;
  if (!scoreAwarded) {
    scoreAwarded = true;
    const earned = usedHint ? 5 : 10;
    score += earned;
    streak += 1;
    if (!usedHint) cleanCount += 1;
    updateStats(true);
    const bonusText = streak >= 2
      ? `+${earned} điểm · 🔥 Chuỗi ${streak}!`
      : `+${earned} điểm · Tuyệt vời!`;
    showFloatingPraise(bonusText);
  }

  progress.value = round + 1;
  const isLast = round + 1 === questions.length;
  if (isLast) {
    showResult(item);
    return;
  }

  const praise = praiseLines[round % praiseLines.length];
  showCorrectAnswer(praise, item);
  quiz.dataset.celebrate = "true";
  celebrate(12);
  launchBlossoms("correct");
  lessonEffects.play("correct");
  hint.hidden = true;
  action.textContent = "Câu tiếp theo";
  renderWords();
}

function showResult(item) {
  finished = true;
  step.textContent = `Hoàn thành ${questions.length} / ${questions.length} câu`;
  prompt.textContent = "Bạn vừa chinh phục trọn vẹn 5 câu giao tiếp!";
  question.hidden = true;
  showCorrectAnswer("Hay lắm! Câu cuối cùng là:", item);
  quiz.dataset.celebrate = "true";

  if (quizBadge) {
    quizBadge.textContent = cleanCount === questions.length
      ? "🏆 Xuất sắc · Bạn có năng khiếu tiếng Trung rất rõ!"
      : cleanCount >= 3
        ? "🌸 Ấn tượng · Bạn bắt nhịp tiếng Trung rất nhanh!"
        : "🌟 Khởi đầu tuyệt vời · Bạn đã vượt qua 5 câu đầu tiên!";
  }

  if (quizSummary) {
    quizSummary.textContent = `Bạn đạt ${score} điểm (${cleanCount}/${questions.length} câu tự giải chuẩn). Chỉ vài phút mà bạn đã đọc và hiểu được 5 câu tiếng Trung thực tế — nhắn cô Minh Thư để nhận lộ trình riêng và 1 buổi học thử miễn phí nhé!`;
  }

  if (quizRecap) {
    const listItems = questions.map(q => {
      const li = document.createElement("li");
      const han = document.createElement("strong");
      han.lang = "zh-Hans";
      han.textContent = q.full;
      const py = document.createElement("span");
      py.lang = "zh-Latn";
      py.textContent = q.phrase.pinyin;
      const vi = document.createElement("span");
      vi.textContent = q.phrase.meaning;
      li.append(han, " ", py, " — ", vi);
      return li;
    });
    quizRecap.replaceChildren(...listItems);
  }

  if (copyMsgBtn) {
    copyMsgBtn.textContent = "Chép tin nhắn gửi cô";
  }

  invite.hidden = false;
  hint.hidden = true;
  action.hidden = false;
  action.disabled = false;
  slideStage();
  celebrate(20);
  launchBlossoms("finish");
  lessonEffects.play("finish");
  action.textContent = "Chơi thêm 5 câu mới";
  prompt.focus();
}

for (const button of modeButtons) {
  button.addEventListener("click", () => {
    if (mode === button.dataset.mode) return;
    mode = button.dataset.mode;
    for (const option of modeButtons) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    startRound();
    prompt.focus();
  });
}

speakBtn?.addEventListener("click", () => {
  const item = currentQuestion();
  if (item) speakChinese(item.full);
});

hint.addEventListener("click", () => {
  const item = currentQuestion();
  usedHint = true;
  const { answer: correct, cards, type } = item;
  if (type === "build") {
    let matching = 0;
    while (matching < selection.length && selection[matching] === correct[matching]) matching += 1;
    const next = correct[matching];
    selection = [...correct.slice(0, matching), next];
    if (gradeBuildIfComplete(item)) return;
    showFeedback(`Mình đặt giúp thẻ đọc là “${cards[next][1]}”. Bạn thử chọn thẻ tiếp theo nhé.`);
  } else {
    selection = [correct[0]];
    showFeedback("Mình đã chọn giúp bạn. Bấm Kiểm tra để xem nghĩa và mẹo dùng câu này nhé.");
  }
  renderWords();
  if (hint.disabled) action.focus();
});

action.addEventListener("click", () => {
  if (!solved) {
    checkAnswer();
  } else if (finished) {
    startRound();
    prompt.focus();
  } else {
    advanceQuestion();
  }
});

copyMsgBtn?.addEventListener("click", async () => {
  const message = `Chào cô Minh Thư, mình vừa chơi thử đạt ${score} điểm (${cleanCount}/${questions.length} câu tự giải) trên web và muốn đăng ký buổi học thử cho người mới ạ!`;
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(message);
      copied = true;
    }
  } catch {
    copied = false;
  }

  if (!copied) {
    const area = document.createElement("textarea");
    area.value = message;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
  }

  if (copied) {
    copyMsgBtn.textContent = "Đã chép tin nhắn ✓";
    window.clearTimeout(copyResetTimer);
    copyResetTimer = window.setTimeout(() => {
      copyMsgBtn.textContent = "Chép tin nhắn gửi cô";
    }, 2500);
  }
});

startRound();
welcome.hidden = false;
quiz.hidden = false;
})();
