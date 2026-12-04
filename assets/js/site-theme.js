"use strict";

(() => {
  const timeZone = "Asia/Ho_Chi_Minh";
  const dayLength = 86_400_000;
  const dateOptions = { timeZone, year: "numeric", month: "numeric", day: "numeric" };
  const gregorian = new Intl.DateTimeFormat("en-GB", dateOptions);
  const hourFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23"
  });
  let lunar = null;
  let hasLunarCalendar = false;
  try {
    lunar = new Intl.DateTimeFormat("en-u-ca-chinese-nu-latn", dateOptions);
    hasLunarCalendar = lunar.resolvedOptions().calendar === "chinese";
  } catch {
    lunar = null;
    hasLunarCalendar = false;
  }
  const currentSeason = document.querySelector("#season-label");
  const heroPhrase = document.querySelector("#season-phrase");
  const practicePhrase = document.querySelector("#practice-phrase");
  const homePanel = document.querySelector("#trang-chu");
  const seasons = {
    spring: ["Mùa xuân", "春天来了！", "Chūntiān lái le!", "Mùa xuân đến rồi!"],
    summer: ["Mùa hè", "夏天好热！", "Xiàtiān hǎo rè!", "Mùa hè nóng quá!"],
    autumn: ["Mùa thu", "秋天来了！", "Qiūtiān lái le!", "Mùa thu đến rồi!"],
    winter: ["Mùa đông", "天气冷了。", "Tiānqì lěng le.", "Trời lạnh rồi."]
  };
  const events = [
    { skin: "christmas", month: 12, day: 25, lead: 24, linger: 1, phrase: ["Giáng sinh", "圣诞快乐！", "Shèngdàn kuàilè!", "Giáng sinh vui vẻ!"] },
    { skin: "new-year", month: 1, day: 1, lead: 12, linger: 2, banner: "Chào năm mới", phrase: ["Tết Dương lịch", "新年快乐！", "Xīnnián kuàilè!", "Chúc mừng năm mới!"] },
    {
      skin: "tet", calendar: "lunar", month: 1, day: 1, lead: 18, linger: 4, banner: "Đón Tết Nguyên đán",
      // Mùng 1 Tết Đinh Mùi theo lịch Việt Nam. Một số bản ICU trả về 7/2.
      vietnamDates: { 2027: [2, 6] },
      phrase: ["Tết Nguyên đán", "恭喜发财！", "Gōngxǐ fācái!", "Chúc phát tài!"]
    },
    { skin: "mid-autumn", calendar: "lunar", month: 8, day: 15, lead: 12, linger: 1, phrase: ["Trung thu", "中秋快乐！", "Zhōngqiū kuàilè!", "Trung thu vui vẻ!"] },
    { skin: "teachers", month: 11, day: 20, lead: 8, linger: 0, phrase: ["Ngày Nhà giáo Việt Nam", "谢谢老师！", "Xièxie lǎoshī!", "Em cảm ơn cô/thầy!"] }
  ];

  function dateParts(formatter, date) {
    return Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]));
  }

  function matchesDate(event, regular, traditional) {
    const vietnamDate = event.vietnamDates?.[regular.year];
    if (vietnamDate) return Number(regular.month) === vietnamDate[0] && Number(regular.day) === vietnamDate[1];
    const parts = event.calendar === "lunar" ? traditional : regular;
    return parts && Number(parts.month) === event.month && Number(parts.day) === event.day;
  }

  function findScene(now) {
    const today = dateParts(gregorian, now);
    const month = Number(today.month);
    const noon = Date.UTC(Number(today.year), month - 1, Number(today.day), 12);
    let upcoming;
    let ongoing;

    // Xét ngày theo giờ Việt Nam. Lịch âm của trình duyệt dành cho chủ đề trang.
    for (let offset = -4; offset <= 24; offset += 1) {
      const date = new Date(noon + offset * dayLength);
      const regular = dateParts(gregorian, date);
      const traditional = hasLunarCalendar ? dateParts(lunar, date) : null;
      for (const event of events) {
        if (offset < -event.linger || offset > event.lead) continue;
        if (!matchesDate(event, regular, traditional)) continue;
        if (offset <= 0) ongoing = { ...event, offset };
        else if (!upcoming) upcoming = { ...event, offset };
      }
    }

    if (ongoing || upcoming) return ongoing || upcoming;
    const skin = month >= 3 && month <= 5 ? "spring"
      : month >= 6 && month <= 8 ? "summer"
      : month >= 9 && month <= 11 ? "autumn" : "winter";
    return { skin, phrase: seasons[skin] };
  }

  let currentTimePhrase = null;
  let currentEventPhrase = null;
  let heroMode = "time";
  let cycleTimer = null;
  let swapTimer = null;

  function getTimeGreeting(now) {
    const hour = Number(hourFormatter.format(now));
    if (hour >= 5 && hour < 11) {
      return { tag: "Chào buổi sáng", han: "早上好！", pinyin: "Zǎoshang hǎo!", meaning: "Chào buổi sáng!" };
    }
    if (hour >= 11 && hour < 14) {
      return { tag: "Chào buổi trưa", han: "中午好！", pinyin: "Zhōngwǔ hǎo!", meaning: "Chào buổi trưa!" };
    }
    if (hour >= 14 && hour < 18) {
      return { tag: "Chào buổi chiều", han: "下午好！", pinyin: "Xiàwǔ hǎo!", meaning: "Chào buổi chiều!" };
    }
    if (hour >= 18 && hour < 22) {
      return { tag: "Chào buổi tối", han: "晚上好！", pinyin: "Wǎnshang hǎo!", meaning: "Chào buổi tối!" };
    }
    return { tag: "Chúc buổi đêm", han: "晚安！", pinyin: "Wǎn’ān!", meaning: "Chúc ngủ ngon!" };
  }

  function applyPhrase(area, data, labelText) {
    if (!area || !data) return;
    const tagNode = area.querySelector('[data-part="tag"]');
    const hanNode = area.querySelector('[data-part="han"]');
    const pinyinNode = area.querySelector('[data-part="pinyin"]');
    const meaningNode = area.querySelector('[data-part="meaning"]');
    if (tagNode && data.tag) tagNode.textContent = data.tag;
    if (hanNode) hanNode.textContent = data.han;
    if (pinyinNode) pinyinNode.textContent = data.pinyin;
    if (meaningNode) meaningNode.textContent = data.meaning;
    const title = area.querySelector('[data-part="label"]');
    if (title && labelText) title.textContent = labelText;
  }

  function setHeroPhrase(mode, animate = true) {
    if (!heroPhrase) return;
    heroMode = mode;
    const nextData = mode === "event" ? currentEventPhrase : currentTimePhrase;
    if (!nextData) return;

    window.clearTimeout(swapTimer);
    if (!animate) {
      heroPhrase.classList.remove("is-swapping");
      heroPhrase.dataset.phraseMode = mode;
      applyPhrase(heroPhrase, nextData);
      return;
    }

    heroPhrase.classList.add("is-swapping");
    swapTimer = window.setTimeout(() => {
      heroPhrase.dataset.phraseMode = mode;
      applyPhrase(heroPhrase, nextData);
      heroPhrase.classList.remove("is-swapping");
    }, 260);
  }

  function stopHeroCycle() {
    window.clearTimeout(cycleTimer);
    window.clearTimeout(swapTimer);
    cycleTimer = null;
    swapTimer = null;
  }

  function scheduleNextSwap(delayMs) {
    window.clearTimeout(cycleTimer);
    if (document.hidden || (homePanel && homePanel.hidden)) return;
    cycleTimer = window.setTimeout(() => {
      if (document.hidden || (homePanel && homePanel.hidden)) return;
      const nextMode = heroMode === "time" ? "event" : "time";
      setHeroPhrase(nextMode, true);
      scheduleNextSwap(nextMode === "event" ? 5500 : 4200);
    }, delayMs);
  }

  function startHeroCycle(animateFirst = false) {
    stopHeroCycle();
    if (!heroPhrase) return;
    setHeroPhrase("time", animateFirst);
    if (!document.hidden && (!homePanel || !homePanel.hidden)) {
      scheduleNextSwap(3800);
    }
  }

  function renderScene() {
    const now = new Date();
    const scene = findScene(now);
    const [label, han, pinyin, meaning] = scene.phrase;
    const eventBadge = scene.banner ?? (scene.offset > 0 ? `Sắp tới · ${label}` : label);
    document.body.dataset.season = scene.skin;
    if (currentSeason) {
      currentSeason.textContent = eventBadge;
      currentSeason.hidden = false;
    }

    currentTimePhrase = getTimeGreeting(now);
    currentEventPhrase = { tag: eventBadge, han, pinyin, meaning };

    const practiceLabel = scene.offset === undefined ? "Câu tiếng Trung theo mùa" : `Một câu cho dịp ${label}`;
    applyPhrase(practicePhrase, currentEventPhrase, practiceLabel);

    if (heroPhrase && !cycleTimer && !swapTimer) {
      startHeroCycle(false);
    } else if (heroPhrase && !heroPhrase.classList.contains("is-swapping")) {
      setHeroPhrase(heroMode, false);
    }
  }

  renderScene();
  document.addEventListener("mt:panel-enter", event => {
    if (event.detail?.id === "trang-chu") {
      renderScene();
      startHeroCycle(false);
    } else {
      stopHeroCycle();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopHeroCycle();
    } else {
      renderScene();
      if (!homePanel || !homePanel.hidden) {
        startHeroCycle(false);
      }
    }
  });
  window.setInterval(renderScene, 60_000);
})();
