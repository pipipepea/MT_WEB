"use strict";

(() => {
  const tablist = document.querySelector("#site-tabs");
  const header = document.querySelector(".site-header");
  const main = document.querySelector("#main");
  if (!tablist || !header || !main) return;
  const tabsWrap = tablist.parentElement;
  const tabs = [...tablist.querySelectorAll("a")];
  const panels = tabs.map(tab => document.querySelector(tab.hash));
  if (!tabs.length || panels.some(panel => !panel)) return;

  let selected = -1;
  let transitionToken = 0;
  let leaveTimer;
  let entranceFrame;
  let entranceFallbackTimer;
  let pendingEntrance;
  let sectionObserver;
  let typewriterTimers = [];
  let wheelAccum = 0;
  let wheelResetTimer;
  let wheelCooldownUntil = 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  tablist.setAttribute("role", "tablist");
  tablist.setAttribute("aria-label", "Các mục của lớp tiếng Trung");
  main.dataset.tabsEnabled = "true";

  // Initialize typewriter blocks once with a hidden ghost copy to prevent layout shift.
  const typewriterElements = [...main.querySelectorAll("[data-typewriter]")];
  for (const el of typewriterElements) {
    const fullText = el.textContent.trim();
    el.dataset.fullText = fullText;

    const wrap = document.createElement("span");
    wrap.className = "typewriter-wrap";
    wrap.setAttribute("aria-hidden", "true");

    const ghost = document.createElement("span");
    ghost.className = "typewriter-ghost";
    ghost.textContent = fullText;

    const live = document.createElement("span");
    live.className = "typewriter-live";

    const sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = fullText;

    wrap.append(ghost, live);
    el.replaceChildren(wrap, sr);
  }

  function stopTypewriters() {
    for (const id of typewriterTimers) {
      window.clearTimeout(id);
    }
    typewriterTimers = [];
  }

  function resetTypewriters(panel) {
    stopTypewriters();
    for (const el of panel.querySelectorAll("[data-typewriter]")) {
      const live = el.querySelector(".typewriter-live");
      if (live) live.replaceChildren();
    }
  }

  function typeElement(panel, el, startDelay, onFinish) {
    const fullText = el.dataset.fullText || "";
    const live = el.querySelector(".typewriter-live");
    if (!live) {
      if (onFinish) onFinish();
      return;
    }

    const chars = Array.from(fullText);
    const textNode = document.createTextNode("");
    const cursor = document.createElement("span");
    cursor.className = "typewriter-cursor";
    live.replaceChildren(textNode, cursor);

    const charDelay = chars.length > 160 ? 9 : 11;
    let index = 0;

    const step = () => {
      if (panel.hidden) return;
      if (index >= chars.length) {
        if (onFinish) {
          cursor.classList.add("is-done");
          const gapTimer = window.setTimeout(onFinish, 75);
          typewriterTimers.push(gapTimer);
        } else {
          const doneTimer = window.setTimeout(() => cursor.classList.add("is-done"), 550);
          typewriterTimers.push(doneTimer);
        }
        return;
      }
      const ch = chars[index];
      textNode.textContent += ch;
      index += 1;
      const pause = /[.,!?;:…”—]/.test(ch) ? 65 : ch === " " ? 6 : charDelay;
      const nextTimer = window.setTimeout(step, pause);
      typewriterTimers.push(nextTimer);
    };

    const startTimer = window.setTimeout(step, startDelay);
    typewriterTimers.push(startTimer);
  }

  function playTypewriters(panel) {
    stopTypewriters();
    const targets = [...panel.querySelectorAll("[data-typewriter]")];
    const groups = new Map();

    targets.forEach((el, idx) => {
      const key = el.dataset.typeGroup || el.id || `tw-${idx}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(el);
    });

    for (const items of groups.values()) {
      items.sort((a, b) => Number(a.dataset.typeOrder || 0) - Number(b.dataset.typeOrder || 0));
      const runIndex = (pos, initialDelay) => {
        if (pos >= items.length || panel.hidden) return;
        const isLast = pos === items.length - 1;
        typeElement(panel, items[pos], initialDelay, isLast ? null : () => runIndex(pos + 1, 30));
      };
      runIndex(0, 140);
    }
  }

  function updateHeaderOffset() {
    root.style.setProperty("--site-header-height", `${header.offsetHeight}px`);
  }

  updateHeaderOffset();
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(updateHeaderOffset).observe(header);
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
  });

  function updateIndicator() {
    const tab = tabs[selected];
    if (!tab) return;
    tablist.style.setProperty("--tab-x", `${tab.offsetLeft}px`);
    tablist.style.setProperty("--tab-width", `${tab.offsetWidth}px`);
  }

  function updateTabOverflow() {
    if (!tabsWrap) return;
    const maxScroll = tablist.scrollWidth - tablist.clientWidth;
    tabsWrap.dataset.overflowLeft = String(tablist.scrollLeft > 4);
    tabsWrap.dataset.overflowRight = String(maxScroll - tablist.scrollLeft > 4);
  }

  function revealTab() {
    const tab = tabs[selected];
    if (!tab) return;
    if (tab.offsetLeft < tablist.scrollLeft) {
      tablist.scrollLeft = tab.offsetLeft;
    } else if (tab.offsetLeft + tab.offsetWidth > tablist.scrollLeft + tablist.clientWidth) {
      tablist.scrollLeft = tab.offsetLeft + tab.offsetWidth - tablist.clientWidth;
    }
    updateTabOverflow();
  }

  function animateVisibleBlocks(blocks) {
    if (!("IntersectionObserver" in window)) {
      blocks.forEach(block => { block.dataset.enterState = "visible"; });
      return;
    }

    const viewportH = window.innerHeight || document.documentElement.clientHeight;
    const remaining = [];
    for (const block of blocks) {
      const rect = block.getBoundingClientRect();
      if (rect.top < viewportH + 80) {
        block.dataset.enterState = "visible";
      } else {
        remaining.push(block);
      }
    }
    if (!remaining.length) return;

    const observer = new IntersectionObserver(entries => {
      if (observer !== sectionObserver) return;
      for (const entry of entries) {
        if (!entry.isIntersecting && entry.boundingClientRect.top > window.innerHeight) continue;
        entry.target.dataset.enterState = "visible";
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "80px 0px 80px 0px", threshold: 0.01 });
    sectionObserver = observer;
    remaining.forEach(block => observer.observe(block));

    window.clearTimeout(entranceFallbackTimer);
    entranceFallbackTimer = window.setTimeout(() => {
      for (const block of remaining) {
        if (block.dataset.enterState === "waiting") {
          const rect = block.getBoundingClientRect();
          if (rect.top < (window.innerHeight || 900) + 120) {
            block.dataset.enterState = "visible";
            observer.unobserve(block);
          }
        }
      }
    }, 420);
  }

  function scheduleEntrance() {
    if (!pendingEntrance || document.hidden) return;
    window.cancelAnimationFrame(entranceFrame);
    entranceFrame = window.requestAnimationFrame(() => {
      if (!pendingEntrance || document.hidden) return;
      const { panel, blocks } = pendingEntrance;
      pendingEntrance = null;
      if (!panel.hidden) {
        panel.dataset.panelState = "enter";
        if (blocks.length) animateVisibleBlocks(blocks);
        playTypewriters(panel);
        document.dispatchEvent(new CustomEvent("mt:panel-enter", { detail: { id: panel.id } }));
      }
    });
  }

  function revealNextPanel(nextPanel, direction, token, afterUnhide) {
    if (token !== transitionToken) return;
    window.cancelAnimationFrame(entranceFrame);
    window.clearTimeout(entranceFallbackTimer);
    sectionObserver?.disconnect();
    sectionObserver = null;

    const blocks = [...nextPanel.querySelectorAll("[data-enter]")];
    blocks.forEach(block => { block.dataset.enterState = "waiting"; });
    resetTypewriters(nextPanel);

    nextPanel.dataset.panelDirection = direction;
    nextPanel.dataset.panelState = "preparing";
    nextPanel.hidden = false;

    if (afterUnhide) afterUnhide();
    void nextPanel.offsetHeight;

    pendingEntrance = { panel: nextPanel, blocks };
    scheduleEntrance();
  }

  function showPanel(index, afterUnhide) {
    if (index === selected) {
      if (afterUnhide) afterUnhide();
      return;
    }

    const prevIndex = selected;
    const prevPanel = prevIndex >= 0 ? panels[prevIndex] : null;
    const nextPanel = panels[index];
    const direction = prevIndex < 0 || index > prevIndex ? "right" : "left";

    transitionToken += 1;
    const token = transitionToken;
    window.clearTimeout(leaveTimer);
    window.cancelAnimationFrame(entranceFrame);
    stopTypewriters();

    selected = index;
    tabs.forEach((tab, position) => {
      const active = position === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (position !== prevIndex && position !== selected) {
        panels[position].hidden = true;
        panels[position].dataset.panelState = "";
      }
    });

    updateIndicator();
    revealTab();

    if (!prevPanel) {
      revealNextPanel(nextPanel, direction, token, afterUnhide);
      return;
    }

    prevPanel.dataset.panelDirection = direction;
    prevPanel.dataset.panelState = "leave";
    leaveTimer = window.setTimeout(() => {
      if (token !== transitionToken) return;
      prevPanel.hidden = true;
      prevPanel.dataset.panelState = "";
      revealNextPanel(nextPanel, direction, token, afterUnhide);
    }, 135);
  }

  function scrollToTop(smooth = false) {
    if (smooth) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo(0, 0);
    }
  }

  function switchByWheel(nextIndex) {
    if (nextIndex < 0 || nextIndex >= panels.length || nextIndex === selected) return;
    showPanel(nextIndex, () => scrollToTop(false));
    updateAddress(tabs[nextIndex].hash, true);
  }

  function destination(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!hash || hash === "#top") return { index: 0, target };
    const index = target ? panels.findIndex(panel => panel.contains(target)) : -1;
    return index < 0 ? null : { index, target };
  }

  function updateAddress(hash, replace = false) {
    if (window.location.hash === hash) return;
    try {
      if (replace) window.history.replaceState(null, "", hash);
      else window.history.pushState(null, "", hash);
    } catch {
      window.location.hash = hash;
    }
  }

  function moveToTarget(target, index) {
    if (target?.tagName === "DETAILS") target.open = true;
    const focusTarget = target?.tagName === "DETAILS" ? target.querySelector("summary") : panels[index];
    const smooth = !reduceMotion.matches;
    const behavior = smooth ? "smooth" : "auto";
    focusTarget?.focus({ preventScroll: true });
    if (target && target.id !== "top" && target !== panels[index]) {
      target.scrollIntoView({ block: "start", behavior });
    } else {
      scrollToTop(smooth);
    }
  }

  function syncAddress(initial = false) {
    const route = destination(window.location.hash);
    if (!route) {
      if (selected < 0) showPanel(0);
      return;
    }
    showPanel(route.index, () => {
      if (route.target && route.target !== panels[route.index] && route.target.id !== "top") {
        if (route.target.tagName === "DETAILS") route.target.open = true;
        if (initial) window.requestAnimationFrame(() => route.target.scrollIntoView({ block: "start", behavior: "auto" }));
      }
    });
  }

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const route = destination(link.hash);
    if (!route) return;

    event.preventDefault();
    const isTabClick = tablist.contains(link);
    const afterUnhide = isTabClick
      ? () => {
          link.focus({ preventScroll: true });
          scrollToTop(false);
        }
      : () => moveToTarget(route.target, route.index);

    if (isTabClick && route.index === selected) {
      transitionToken += 1;
      revealNextPanel(panels[selected], "right", transitionToken, afterUnhide);
    } else {
      showPanel(route.index, afterUnhide);
    }
    updateAddress(link.hash);
  });

  tablist.addEventListener("keydown", event => {
    const current = tabs.indexOf(event.target);
    if (current < 0) return;
    const positions = {
      ArrowLeft: (current - 1 + tabs.length) % tabs.length,
      ArrowRight: (current + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    if (event.key === " ") {
      event.preventDefault();
      event.target.click();
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(positions, event.key)) return;
    event.preventDefault();
    const index = positions[event.key];
    showPanel(index, () => {
      tabs[index].focus({ preventScroll: true });
      if (index !== current) scrollToTop(false);
    });
    updateAddress(tabs[index].hash, true);
  });

  tablist.addEventListener("scroll", updateTabOverflow, { passive: true });
  window.addEventListener("wheel", event => {
    if (Date.now() < wheelCooldownUntil) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (event.target instanceof Element && event.target.closest("#site-tabs")) return;

    const doc = document.documentElement;
    const atBottom = window.scrollY + window.innerHeight >= doc.scrollHeight - 8;
    const atTop = window.scrollY <= 8;

    window.clearTimeout(wheelResetTimer);
    wheelResetTimer = window.setTimeout(() => { wheelAccum = 0; }, 240);

    if (event.deltaY > 0 && atBottom && selected < panels.length - 1) {
      if (wheelAccum < 0) wheelAccum = 0;
      wheelAccum += event.deltaY;
      if (wheelAccum >= 95) {
        wheelAccum = 0;
        wheelCooldownUntil = Date.now() + 850;
        switchByWheel(selected + 1);
      }
    } else if (event.deltaY < 0 && atTop && selected > 0) {
      if (wheelAccum > 0) wheelAccum = 0;
      wheelAccum += event.deltaY;
      if (wheelAccum <= -95) {
        wheelAccum = 0;
        wheelCooldownUntil = Date.now() + 850;
        switchByWheel(selected - 1);
      }
    } else {
      wheelAccum = 0;
    }
  }, { passive: true });
  window.addEventListener("hashchange", () => syncAddress());
  window.addEventListener("popstate", () => syncAddress());
  window.addEventListener("resize", () => { updateHeaderOffset(); updateIndicator(); revealTab(); });
  document.addEventListener("visibilitychange", scheduleEntrance);
  if (document.fonts) document.fonts.ready.then(() => { updateIndicator(); updateTabOverflow(); });
  syncAddress(true);
  updateTabOverflow();

  const lightbox = document.querySelector("#feedback-lightbox");
  if (lightbox instanceof HTMLElement) {
    const FEEDBACK_SRC_RE = /^assets\/images\/feedback\/[a-z0-9_-]+\.(?:jpe?g|png|webp)$/i;
    const feedbackTriggers = [...document.querySelectorAll("[data-feedback-open]")];
    const lightboxImg = lightbox.querySelector("#feedback-lightbox-img");
    const lightboxCaption = lightbox.querySelector("#feedback-lightbox-caption");
    const lightboxCount = lightbox.querySelector("#feedback-lightbox-count");
    const closeBtn = lightbox.querySelector(".feedback-lightbox-close");
    const prevBtn = lightbox.querySelector(".feedback-lightbox-nav.is-prev");
    const nextBtn = lightbox.querySelector(".feedback-lightbox-nav.is-next");
    const supportsModal = typeof lightbox.showModal === "function";
    let activeFeedbackIndex = 0;

    function isLightboxOpen() {
      return Boolean(lightbox.open || lightbox.hasAttribute("open"));
    }

    function clearLightboxImage() {
      if (lightboxImg) {
        lightboxImg.removeAttribute("src");
        lightboxImg.alt = "";
      }
    }

    function closeLightbox() {
      if (supportsModal && lightbox.open) {
        lightbox.close();
      } else {
        lightbox.removeAttribute("open");
      }
      clearLightboxImage();
    }

    function openFeedbackAt(index) {
      if (!feedbackTriggers.length) return;
      const total = feedbackTriggers.length;
      activeFeedbackIndex = ((index % total) + total) % total;
      const trigger = feedbackTriggers[activeFeedbackIndex];
      const src = trigger.getAttribute("data-src") || "";
      const thumbImg = trigger.querySelector("img");
      const caption = trigger.getAttribute("data-caption") || "";
      if (!FEEDBACK_SRC_RE.test(src)) return;
      if (lightboxImg) {
        lightboxImg.src = src;
        lightboxImg.alt = thumbImg?.alt || caption || "Phản hồi của học viên";
      }
      if (lightboxCaption) {
        lightboxCaption.textContent = caption;
      }
      if (lightboxCount) {
        lightboxCount.textContent = `${activeFeedbackIndex + 1} / ${total}`;
      }
      if (!isLightboxOpen()) {
        if (supportsModal) lightbox.showModal();
        else lightbox.setAttribute("open", "");
      }
    }

    document.addEventListener("click", event => {
      const trigger = event.target instanceof Element
        ? event.target.closest("[data-feedback-open]")
        : null;
      if (!trigger) return;
      const idx = feedbackTriggers.indexOf(trigger);
      openFeedbackAt(idx >= 0 ? idx : 0);
    });

    prevBtn?.addEventListener("click", () => openFeedbackAt(activeFeedbackIndex - 1));
    nextBtn?.addEventListener("click", () => openFeedbackAt(activeFeedbackIndex + 1));
    closeBtn?.addEventListener("click", closeLightbox);
    lightbox.addEventListener("close", clearLightboxImage);
    lightbox.addEventListener("click", event => {
      if (event.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", event => {
      if (!isLightboxOpen()) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        openFeedbackAt(activeFeedbackIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        openFeedbackAt(activeFeedbackIndex + 1);
      } else if (event.key === "Escape" && !supportsModal) {
        event.preventDefault();
        closeLightbox();
      }
    });
  }

  const carousel = document.querySelector("#feedback-carousel");
  const viewport = document.querySelector("#feedback-viewport");
  const teacherPanel = document.querySelector("#gioi-thieu");
  if (carousel && viewport) {
    const cards = [...carousel.querySelectorAll(".feedback-card")];
    const prevSlideBtn = document.querySelector("#feedback-prev");
    const nextSlideBtn = document.querySelector("#feedback-next");
    const dotsWrap = document.querySelector("#feedback-dots");
    const slideStatus = document.querySelector("#feedback-slide-status");

    if (cards.length) {
      let currentSlide = 0;
      let dotButtons = [];
      let scrollRaf = null;
      let autoSlideTimer = null;
      let pointerPaused = false;

      if (dotsWrap) {
        dotButtons = cards.map((_, idx) => {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = "feedback-dot";
          dot.setAttribute("role", "tab");
          dot.setAttribute("aria-selected", String(idx === 0));
          dot.setAttribute("aria-label", `Xem phản hồi ${idx + 1}`);
          dot.addEventListener("click", () => {
            scrollToCard(idx);
            restartAutoSlide();
          });
          dotsWrap.append(dot);
          return dot;
        });
      }

      function getStepWidth() {
        if (cards.length >= 2) {
          const diff = cards[1].offsetLeft - cards[0].offsetLeft;
          if (diff > 0) return diff;
        }
        return cards[0].offsetWidth + 16;
      }

      function setActiveDot(index) {
        currentSlide = Math.max(0, Math.min(cards.length - 1, index));
        dotButtons.forEach((dot, pos) => {
          dot.setAttribute("aria-selected", String(pos === currentSlide));
        });
        if (slideStatus) {
          slideStatus.textContent = `${currentSlide + 1} / ${cards.length}`;
        }
      }

      function scrollToCard(index) {
        const clamped = ((index % cards.length) + cards.length) % cards.length;
        const step = getStepWidth();
        const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        const targetLeft = clamped === 0 ? 0 : Math.min(maxScroll, clamped * step);
        setActiveDot(clamped);
        viewport.scrollTo({ left: targetLeft, behavior: "smooth" });
      }

      function stepCarousel(delta) {
        const step = getStepWidth();
        const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        if (maxScroll <= 4) return;
        if (delta > 0) {
          if (viewport.scrollLeft >= maxScroll - 8) {
            setActiveDot(0);
            viewport.scrollTo({ left: 0, behavior: "smooth" });
          } else {
            const nextLeft = Math.min(maxScroll, viewport.scrollLeft + step);
            setActiveDot(Math.round(nextLeft / step));
            viewport.scrollTo({ left: nextLeft, behavior: "smooth" });
          }
        } else {
          if (viewport.scrollLeft <= 8) {
            const lastIdx = Math.min(cards.length - 1, Math.round(maxScroll / step));
            setActiveDot(lastIdx);
            viewport.scrollTo({ left: maxScroll, behavior: "smooth" });
          } else {
            const prevLeft = Math.max(0, viewport.scrollLeft - step);
            setActiveDot(Math.round(prevLeft / step));
            viewport.scrollTo({ left: prevLeft, behavior: "smooth" });
          }
        }
      }

      function stopAutoSlide() {
        window.clearInterval(autoSlideTimer);
        autoSlideTimer = null;
      }

      function canAutoSlide() {
        return !pointerPaused
          && !document.hidden
          && (!teacherPanel || !teacherPanel.hidden)
          && !(lightbox && (lightbox.open || lightbox.hasAttribute("open")));
      }

      function restartAutoSlide() {
        stopAutoSlide();
        if (!canAutoSlide()) return;
        autoSlideTimer = window.setInterval(() => {
          if (canAutoSlide()) stepCarousel(1);
        }, 4800);
      }

      prevSlideBtn?.addEventListener("click", () => {
        stepCarousel(-1);
        restartAutoSlide();
      });
      nextSlideBtn?.addEventListener("click", () => {
        stepCarousel(1);
        restartAutoSlide();
      });

      viewport.addEventListener("scroll", () => {
        window.cancelAnimationFrame(scrollRaf);
        scrollRaf = window.requestAnimationFrame(() => {
          const step = getStepWidth();
          if (step > 0) {
            setActiveDot(Math.round(viewport.scrollLeft / step));
          }
        });
      }, { passive: true });

      carousel.addEventListener("mouseenter", () => { pointerPaused = true; stopAutoSlide(); });
      carousel.addEventListener("mouseleave", () => { pointerPaused = false; restartAutoSlide(); });
      carousel.addEventListener("focusin", () => { pointerPaused = true; stopAutoSlide(); });
      carousel.addEventListener("focusout", event => {
        if (!carousel.contains(event.relatedTarget)) {
          pointerPaused = false;
          restartAutoSlide();
        }
      });
      carousel.addEventListener("touchstart", () => { pointerPaused = true; stopAutoSlide(); }, { passive: true });
      carousel.addEventListener("touchend", () => { pointerPaused = false; restartAutoSlide(); }, { passive: true });

      document.addEventListener("mt:panel-enter", event => {
        if (event.detail?.id === "gioi-thieu") restartAutoSlide();
        else stopAutoSlide();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopAutoSlide();
        else restartAutoSlide();
      });

      setActiveDot(0);
      restartAutoSlide();
    }
  }
})();
