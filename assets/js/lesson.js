"use strict";

const goalMessages = {
  start: {
    text: "Bạn có thể bắt đầu bằng 你好 (nǐ hǎo), nghĩa là “xin chào”.",
    links: [
      { label: "Chơi thử ngay →", href: "#hoc-thu" },
      { label: "Xem lộ trình HSK 1 →", href: "#khoa-hoc" }
    ]
  },
  speak: {
    text: "Thử ghép một câu giới thiệu bản thân. Lớp giao tiếp còn luyện hỏi giá và trò chuyện khi đi du lịch.",
    links: [
      { label: "Vào mục Học thử →", href: "#hoc-thu" }
    ]
  },
  exam: {
    text: "Thử phần chọn từ để ôn cấu trúc câu, hoặc khám phá lộ trình theo từng cấp từ HSK 1 đến HSK 4.",
    links: [
      { label: "Luyện chọn từ →", href: "#hoc-thu" },
      { label: "Xem lộ trình HSK →", href: "#khoa-hoc" }
    ]
  }
};

const welcome = document.querySelector("#loi-chao");
const goalMessage = document.querySelector("#goal-message");
const goalButtons = [...welcome.querySelectorAll("[data-goal]")];

for (const button of goalButtons) {
  button.addEventListener("click", () => {
    for (const option of goalButtons) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    const choice = goalMessages[button.dataset.goal];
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

const quiz = document.querySelector("#quiz");
const modeButtons = [...quiz.querySelectorAll("[data-mode]")];
const step = document.querySelector("#quiz-step");
const progress = document.querySelector("#quiz-progress");
const prompt = document.querySelector("#quiz-prompt");
const stage = document.querySelector("#quiz-stage");
const question = document.querySelector("#quiz-question");
const sentence = document.querySelector("#quiz-sentence");
const sentencePinyin = document.querySelector("#quiz-pinyin");
const answer = document.querySelector("#quiz-answer");
const options = document.querySelector("#quiz-options");
const feedback = document.querySelector("#quiz-feedback");
const hint = document.querySelector("#quiz-hint");
const action = document.querySelector("#quiz-action");
const invite = document.querySelector("#quiz-invite");
const celebration = document.querySelector("#quiz-celebration");
const reduceLessonMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let mode = "build";
let round = 0;
let questions = [];
let selection = [];
let solved = false;
let finished = false;
let stageMotion;

function slideStage() {
  stageMotion?.cancel();
  if (!stage.animate) return;
  const entrance = reduceLessonMotion.matches ? "none" : "translateX(.45rem)";
  stageMotion = stage.animate([
    { opacity: 0.58, transform: entrance },
    { opacity: 1, transform: "none" }
  ], { duration: 480, easing: "cubic-bezier(.22,.72,.25,1)" });
}

function advanceQuestion() {
  const showNext = () => {
    round += 1;
    renderQuestion();
    prompt.focus();
  };

  if (!stage.animate) {
    showNext();
    return;
  }

  action.disabled = true;
  stageMotion?.cancel();
  const exit = reduceLessonMotion.matches ? "none" : "translateX(-.4rem)";
  stageMotion = stage.animate([
    { opacity: 1, transform: "none" },
    { opacity: 0.55, transform: exit }
  ], { duration: 170, easing: "ease-in", fill: "forwards" });
  stageMotion.finished.then(showNext, () => {});
}

function celebrate(count) {
  if (reduceLessonMotion.matches) return;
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

function shuffle(items) {
  const result = [...items];
  for (let last = result.length - 1; last > 0; last -= 1) {
    const pick = Math.floor(Math.random() * (last + 1));
    [result[last], result[pick]] = [result[pick], result[last]];
  }
  return result;
}

function buildQuestion(topic, phrase, type) {
  const full = phrase.cards.map(([han]) => han).join("") + (phrase.punctuation || "。");
  const question = { topic: topic.label, phrase, type, full };

  if (type === "meaning") {
    const otherPhrase = shuffle(topic.phrases.filter(other => other !== phrase))[0];
    return {
      ...question, cards: [[phrase.meaning], [otherPhrase.meaning]], answer: [0],
      prompt: "Câu này có nghĩa là gì?",
      sentence: full, sentencePinyin: phrase.pinyin
    };
  }

  if (type === "choose") {
    const blank = "___";
    return {
      ...question, cards: [phrase.cards[phrase.blank], phrase.distractor], answer: [0],
      prompt: `Điền từ để nói “${phrase.meaning}”`,
      sentence: phrase.cards.map(([han], index) => index === phrase.blank ? blank : han).join("") + (phrase.punctuation || "。"),
      sentencePinyin: phrase.cards.map(([, reading], index) => index === phrase.blank ? blank : reading).join(" ")
    };
  }

  return {
    ...question, cards: phrase.cards, prompt: `Ghép câu “${phrase.meaning}”`,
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
  const previous = new Set(questions.map(item => item.phrase));
  const types = shuffle(["choose", "build", "meaning"]);
  questions = shuffle(lessonTopics).map((topic, index) => {
    const pool = topic.phrases.filter(phrase => !previous.has(phrase));
    const phrase = shuffle(pool)[0];
    const item = buildQuestion(topic, phrase, mode === "mixed" ? types[index] : mode);
    return { ...item, optionOrder: shuffledOptions(item) };
  });
  round = 0;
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
  feedback.append(han, " ", pinyin, " ", item.phrase.explanation);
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
  if (item.type === "build") {
    selection.push(index);
    if (gradeBuildIfComplete(item)) return;
    const correctSoFar = selection.every((word, position) => word === item.answer[position]);
    showFeedback(correctSoFar
      ? "Đúng vị trí rồi. Đọc phiên âm và chọn thẻ tiếp theo nhé."
      : "Cứ ghép tiếp nhé. Bạn có thể bấm lại vào một thẻ để đổi chỗ.");
    renderWords();
    options.querySelector("button:not(:disabled)").focus();
    return;
  }

  selection = [index];
  showFeedback("Bạn có thể đổi lựa chọn rồi kiểm tra khi sẵn sàng.");
  renderWords();
  options.querySelector(`[data-word="${index}"]`).focus();
}

function gradeBuildIfComplete(item) {
  if (selection.length !== item.answer.length) return false;
  checkAnswer();
  if (!solved) {
    renderWords();
    const misplaced = selection.find((word, position) => word !== item.answer[position]);
    answer.querySelector(`[data-word="${misplaced}"]`).focus();
  } else if (!finished) {
    action.focus();
  }
  return true;
}

function removeWord(index) {
  selection = selection.filter(word => word !== index);
  showFeedback("Cứ thong thả nhé. Bạn có thể thử lại theo thứ tự khác.");
  renderWords();
  options.querySelector(`[data-word="${index}"]`).focus();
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
  quiz.removeAttribute("data-celebrate");
  celebration.replaceChildren();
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
    ? "Chọn các thẻ theo thứ tự. Mình sẽ xem giúp ngay khi bạn ghép đủ."
    : "Đọc thử phiên âm rồi chọn một đáp án. Bạn cứ thử theo cách của mình nhé.");
  renderWords();
  if (!quiz.hidden) slideStage();
}

function checkAnswer() {
  const item = currentQuestion();
  if (!sameOrder(item.answer, selection)) {
    showFeedback(item.type === "build"
      ? "Sắp được rồi! Bấm vào một thẻ đã ghép để bỏ ra, hoặc để mình gợi ý một bước nhé."
      : "Bạn đang luyện rất tốt. Thử đáp án còn lại hoặc bấm Giúp mình một bước nhé.", "retry");
    return;
  }

  solved = true;
  progress.value = round + 1;
  if (round + 1 === questions.length) {
    showResult(item);
    return;
  }

  const praise = ["Hay lắm, bạn làm được rồi!", "Bạn tiến thêm một bước rồi!"];
  showCorrectAnswer(praise[round], item);
  quiz.dataset.celebrate = "true";
  celebrate(9);
  lessonEffects.play("correct");
  hint.hidden = true;
  action.textContent = "Câu tiếp theo";
  renderWords();
}

function showResult(item) {
  finished = true;
  step.textContent = `Đã hoàn thành ${questions.length} câu`;
  prompt.textContent = "Bạn vừa hoàn thành cả ba câu!";
  question.hidden = true;
  showCorrectAnswer("Hay lắm! Cùng đọc lại câu cuối.", item);
  quiz.dataset.celebrate = "true";
  invite.hidden = false;
  hint.hidden = true;
  action.hidden = false;
  action.disabled = false;
  slideStage();
  celebrate(18);
  lessonEffects.play("finish");
  action.textContent = "Lấy đề mới";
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

hint.addEventListener("click", () => {
  const item = currentQuestion();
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
    showFeedback("Mình đã chọn giúp bạn. Bấm Kiểm tra để xem nghĩa và cách đọc cả câu nhé.");
  }
  // Chuyển tiêu điểm sang nút kiểm tra nếu nút trợ giúp vừa bị vô hiệu hóa.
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

startRound();
welcome.hidden = false;
quiz.hidden = false;
