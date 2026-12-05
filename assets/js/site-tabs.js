"use strict";

(() => {
  const tablist = document.querySelector("#site-tabs");
  const header = document.querySelector(".site-header");
  const main = document.querySelector("#main");
  if (!tablist || !header || !main) return;
  const tabsWrap = tablist.parentElement;
  const tabs = [...tablist.querySelectorAll("a:not([hidden])")];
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

  function revealTab(smooth = false) {
    const tab = tabs[selected];
    if (!tab) return;
    const maxScroll = Math.max(0, tablist.scrollWidth - tablist.clientWidth);
    if (maxScroll > 2) {
      const targetScroll = Math.max(
        0,
        Math.min(maxScroll, tab.offsetLeft - (tablist.clientWidth - tab.offsetWidth) / 2)
      );
      if (smooth && typeof tablist.scrollTo === "function") {
        tablist.scrollTo({ left: targetScroll, behavior: "smooth" });
      } else {
        tablist.scrollLeft = targetScroll;
      }
      window.setTimeout(updateTabOverflow, smooth ? 360 : 0);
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
    revealTab(prevPanel !== null);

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
    if (event.target instanceof Element && event.target.closest("#site-tabs, #feedback-viewport")) return;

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
  window.addEventListener("resize", () => { updateHeaderOffset(); updateIndicator(); revealTab(false); });
  document.addEventListener("visibilitychange", scheduleEntrance);
  if (document.fonts) document.fonts.ready.then(() => { updateIndicator(); updateTabOverflow(); });
  syncAddress(true);
  updateTabOverflow();

  let suppressFeedbackClick = false;
  let onLightboxStateChange = null;
  let refreshFeedbackTriggers = null;
  const lightbox = document.querySelector("#feedback-lightbox");
  if (lightbox instanceof HTMLElement) {
    const FEEDBACK_SRC_RE = /^assets\/images\/feedback\/[a-z0-9_-]+\.(?:jpe?g|png|webp)$/i;
    let feedbackTriggers = [...document.querySelectorAll("[data-feedback-open]:not([data-clone])")];
    refreshFeedbackTriggers = () => {
      feedbackTriggers = [...document.querySelectorAll("[data-feedback-open]:not([data-clone])")];
    };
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
      if (typeof onLightboxStateChange === "function") onLightboxStateChange(false);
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
      if (typeof onLightboxStateChange === "function") onLightboxStateChange(true);
    }

    document.addEventListener("click", event => {
      if (suppressFeedbackClick) return;
      const trigger = event.target instanceof Element
        ? event.target.closest("[data-feedback-open]")
        : null;
      if (!trigger) return;
      const attrIdx = Number(trigger.getAttribute("data-feedback-index"));
      const idx = Number.isInteger(attrIdx) && attrIdx >= 0 ? attrIdx : feedbackTriggers.indexOf(trigger);
      openFeedbackAt(idx >= 0 ? idx : 0);
    });

    prevBtn?.addEventListener("click", () => openFeedbackAt(activeFeedbackIndex - 1));
    nextBtn?.addEventListener("click", () => openFeedbackAt(activeFeedbackIndex + 1));
    closeBtn?.addEventListener("click", closeLightbox);
    lightbox.addEventListener("close", clearLightboxImage);
    lightbox.addEventListener("click", event => {
      if (event.target === lightbox) closeLightbox();
    });

    const lightboxStage = lightbox.querySelector(".feedback-lightbox-stage");
    if (lightboxStage && lightboxImg) {
      let lbPointerId = null;
      let lbStartX = 0;
      let lbStartY = 0;
      let lbDeltaX = 0;
      let lbAxis = null;

      lightboxStage.addEventListener("dragstart", event => event.preventDefault());

      lightboxStage.addEventListener("pointerdown", event => {
        if (event.button !== 0 && event.pointerType !== "touch") return;
        if (event.target instanceof Element && event.target.closest(".feedback-lightbox-nav")) return;
        lbPointerId = event.pointerId;
        lbStartX = event.clientX;
        lbStartY = event.clientY;
        lbDeltaX = 0;
        lbAxis = null;
      });

      window.addEventListener("pointermove", event => {
        if (lbPointerId === null || event.pointerId !== lbPointerId) return;
        const dx = event.clientX - lbStartX;
        const dy = event.clientY - lbStartY;
        if (!lbAxis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
          lbAxis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
          if (lbAxis === "x") lightboxStage.classList.add("is-dragging");
        }
        if (lbAxis === "x") {
          lbDeltaX = dx;
          lightboxImg.style.transition = "none";
          lightboxImg.style.transform = `translateX(${Math.max(-90, Math.min(90, dx * 0.45))}px)`;
        }
      });

      const finishLightboxSwipe = event => {
        if (lbPointerId === null || event.pointerId !== lbPointerId) return;
        lbPointerId = null;
        lightboxStage.classList.remove("is-dragging");
        lightboxImg.style.transition = "";
        lightboxImg.style.transform = "";
        if (lbAxis === "x") {
          if (lbDeltaX <= -45) openFeedbackAt(activeFeedbackIndex + 1);
          else if (lbDeltaX >= 45) openFeedbackAt(activeFeedbackIndex - 1);
        }
        lbDeltaX = 0;
        lbAxis = null;
      };
      window.addEventListener("pointerup", finishLightboxSwipe);
      window.addEventListener("pointercancel", finishLightboxSwipe);
    }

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
  const track = carousel?.querySelector(".feedback-track");
  const teacherPanel = document.querySelector("#gioi-thieu");
  if (carousel && viewport && track) {
    const baseCards = [...track.querySelectorAll(".feedback-card")];
    if (baseCards.length) {
      let firstClone = null;
      let rafId = null;
      let lastTime = 0;
      let scrollPos = 0;
      let pausedByHover = false;
      let pausedByFocus = false;
      let pausedByTouchOrWheel = false;
      let pausedByLightbox = false;
      let resumeTimer = null;
      let dragging = false;
      let moved = false;
      let dragStartX = 0;
      let dragStartScroll = 0;
      let suppressTimer = null;

      function getLoopWidth() {
        const firstOriginal = track.querySelector(".feedback-card:not([data-clone])");
        if (firstClone && firstOriginal) {
          const w = firstClone.offsetLeft - firstOriginal.offsetLeft;
          if (w > 0) return w;
        }
        return track.scrollWidth / 2;
      }

      function wrapPos(pos, loopWidth) {
        if (!loopWidth || loopWidth <= 0) return Math.max(0, pos);
        return ((pos % loopWidth) + loopWidth) % loopWidth;
      }

      function rebuildShuffledTrack() {
        const shuffled = [...baseCards];
        for (let i = shuffled.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }

        const fragment = document.createDocumentFragment();
        shuffled.forEach((card, idx) => {
          delete card.dataset.clone;
          card.removeAttribute("aria-hidden");
          const btn = card.querySelector("[data-feedback-open]");
          if (btn) {
            delete btn.dataset.clone;
            btn.dataset.feedbackIndex = String(idx);
            btn.removeAttribute("tabindex");
          }
          fragment.append(card);
        });

        firstClone = null;
        shuffled.forEach((card, idx) => {
          const clone = card.cloneNode(true);
          clone.dataset.clone = "true";
          clone.setAttribute("aria-hidden", "true");
          const cloneBtn = clone.querySelector("[data-feedback-open]");
          if (cloneBtn) {
            cloneBtn.dataset.clone = "true";
            cloneBtn.dataset.feedbackIndex = String(idx);
            cloneBtn.tabIndex = -1;
          }
          if (!firstClone) firstClone = clone;
          fragment.append(clone);
        });

        track.replaceChildren(fragment);
        if (typeof refreshFeedbackTriggers === "function") refreshFeedbackTriggers();
        scrollPos = 0;
        viewport.scrollLeft = 0;
      }

      function canGlide() {
        return !pausedByHover
          && !pausedByFocus
          && !pausedByTouchOrWheel
          && !pausedByLightbox
          && !dragging
          && !document.hidden
          && (!teacherPanel || !teacherPanel.hidden);
      }

      function stopGlide() {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        lastTime = 0;
      }

      function stepGlide(now) {
        if (!canGlide()) {
          rafId = null;
          lastTime = 0;
          return;
        }
        if (!lastTime) lastTime = now;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const loopWidth = getLoopWidth();
        if (loopWidth > 0) {
          scrollPos = wrapPos(scrollPos + 30 * dt, loopWidth);
          viewport.scrollLeft = scrollPos;
        }
        rafId = window.requestAnimationFrame(stepGlide);
      }

      function startGlide(syncFromDom = false) {
        if (syncFromDom) {
          const loopWidth = getLoopWidth();
          scrollPos = wrapPos(viewport.scrollLeft, loopWidth);
          viewport.scrollLeft = scrollPos;
        }
        if (!canGlide()) return;
        if (rafId === null) {
          lastTime = 0;
          rafId = window.requestAnimationFrame(stepGlide);
        }
      }

      function scheduleResume(delayMs = 550) {
        window.clearTimeout(resumeTimer);
        resumeTimer = window.setTimeout(() => {
          pausedByTouchOrWheel = false;
          startGlide(true);
        }, delayMs);
      }

      onLightboxStateChange = open => {
        pausedByLightbox = open;
        if (open) {
          window.clearTimeout(resumeTimer);
          stopGlide();
          return;
        }
        pausedByHover = false;
        pausedByFocus = false;
        pausedByTouchOrWheel = false;
        window.clearTimeout(resumeTimer);
        if (document.activeElement instanceof HTMLElement && carousel.contains(document.activeElement)) {
          document.activeElement.blur();
        }
        startGlide(true);
        window.requestAnimationFrame(() => {
          if (document.activeElement instanceof HTMLElement && carousel.contains(document.activeElement)) {
            document.activeElement.blur();
          }
          pausedByFocus = false;
          startGlide(true);
        });
      };

      carousel.addEventListener("mouseenter", () => { pausedByHover = true; stopGlide(); });
      carousel.addEventListener("mouseleave", () => { pausedByHover = false; startGlide(true); });
      carousel.addEventListener("focusin", () => { pausedByFocus = true; stopGlide(); });
      carousel.addEventListener("focusout", event => {
        if (!carousel.contains(event.relatedTarget)) {
          pausedByFocus = false;
          startGlide(true);
        }
      });

      viewport.addEventListener("dragstart", event => event.preventDefault());

      let touchStartX = 0;
      let touchStartY = 0;
      let lastTouchX = 0;
      let lastTouchTime = 0;
      let touchAxis = null;
      let touchVelocity = 0;
      let inertiaRafId = null;
      let inertiaVel = 0;
      let inertiaLastTime = 0;

      function stopInertia() {
        if (inertiaRafId !== null) {
          window.cancelAnimationFrame(inertiaRafId);
          inertiaRafId = null;
        }
        inertiaVel = 0;
        inertiaLastTime = 0;
      }

      function stepInertia(now) {
        if (Math.abs(inertiaVel) < 35 || !teacherPanel || teacherPanel.hidden || pausedByLightbox) {
          stopInertia();
          pausedByTouchOrWheel = false;
          startGlide(false);
          return;
        }
        if (!inertiaLastTime) inertiaLastTime = now;
        const dt = Math.min(0.05, (now - inertiaLastTime) / 1000);
        inertiaLastTime = now;

        const loopWidth = getLoopWidth();
        if (loopWidth > 0) {
          scrollPos = wrapPos(scrollPos + inertiaVel * dt, loopWidth);
          viewport.scrollLeft = scrollPos;
        }
        inertiaVel *= Math.pow(0.92, dt * 60);
        inertiaRafId = window.requestAnimationFrame(stepInertia);
      }

      viewport.addEventListener("touchstart", event => {
        if (!event.touches || event.touches.length !== 1) return;
        const touch = event.touches[0];
        stopInertia();
        stopGlide();
        window.clearTimeout(resumeTimer);
        pausedByTouchOrWheel = true;
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        lastTouchX = touch.clientX;
        lastTouchTime = performance.now();
        touchAxis = null;
        touchVelocity = 0;
      }, { passive: true });

      viewport.addEventListener("touchmove", event => {
        if (!event.touches || event.touches.length !== 1) return;
        const touch = event.touches[0];
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;
        if (!touchAxis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
          touchAxis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        }
        if (touchAxis === "x") {
          event.preventDefault();
          const now = performance.now();
          const dtMs = Math.max(1, now - lastTouchTime);
          const stepX = lastTouchX - touch.clientX;
          const instantVel = stepX / dtMs;
          touchVelocity = touchVelocity * 0.45 + instantVel * 0.55;
          lastTouchX = touch.clientX;
          lastTouchTime = now;

          const loopWidth = getLoopWidth();
          scrollPos = wrapPos(scrollPos + stepX, loopWidth);
          viewport.scrollLeft = scrollPos;
        }
      }, { passive: false });

      const finishViewportTouch = () => {
        if (touchAxis === "x") {
          suppressFeedbackClick = true;
          window.clearTimeout(suppressTimer);
          suppressTimer = window.setTimeout(() => { suppressFeedbackClick = false; }, 120);
          if (Math.abs(touchVelocity) > 0.06) {
            inertiaVel = Math.max(-2.4, Math.min(2.4, touchVelocity)) * 1000;
            inertiaLastTime = 0;
            inertiaRafId = window.requestAnimationFrame(stepInertia);
            return;
          }
          pausedByTouchOrWheel = false;
          startGlide(false);
          return;
        }
        scheduleResume(450);
      };
      viewport.addEventListener("touchend", finishViewportTouch, { passive: true });
      viewport.addEventListener("touchcancel", finishViewportTouch, { passive: true });

      viewport.addEventListener("wheel", event => {
        const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        if (!delta) return;
        event.preventDefault();
        event.stopPropagation();
        stopInertia();
        const loopWidth = getLoopWidth();
        pausedByTouchOrWheel = true;
        stopGlide();
        scrollPos = wrapPos(viewport.scrollLeft + delta * 1.45, loopWidth);
        viewport.scrollLeft = scrollPos;
        scheduleResume(450);
      }, { passive: false });

      viewport.addEventListener("pointerdown", event => {
        if (event.pointerType === "touch" || event.button !== 0) return;
        stopInertia();
        dragging = true;
        moved = false;
        dragStartX = event.clientX;
        dragStartScroll = viewport.scrollLeft;
        stopGlide();
      });

      window.addEventListener("pointermove", event => {
        if (!dragging) return;
        const dx = event.clientX - dragStartX;
        if (!moved && Math.abs(dx) > 6) {
          moved = true;
          viewport.classList.add("is-dragging");
        }
        if (moved) {
          const loopWidth = getLoopWidth();
          scrollPos = wrapPos(dragStartScroll - dx * 1.25, loopWidth);
          viewport.scrollLeft = scrollPos;
        }
      });

      window.addEventListener("pointerup", () => {
        if (!dragging) return;
        dragging = false;
        viewport.classList.remove("is-dragging");
        if (moved) {
          suppressFeedbackClick = true;
          window.clearTimeout(suppressTimer);
          suppressTimer = window.setTimeout(() => { suppressFeedbackClick = false; }, 120);
          if (document.activeElement instanceof HTMLElement && carousel.contains(document.activeElement)) {
            document.activeElement.blur();
          }
          pausedByFocus = false;
          window.requestAnimationFrame(() => {
            if (document.activeElement instanceof HTMLElement && carousel.contains(document.activeElement)) {
              document.activeElement.blur();
            }
            pausedByFocus = false;
            startGlide(true);
          });
        }
        startGlide(true);
      });

      window.addEventListener("pointercancel", () => {
        if (!dragging) return;
        dragging = false;
        viewport.classList.remove("is-dragging");
        startGlide(true);
      });

      document.addEventListener("mt:panel-enter", event => {
        if (event.detail?.id === "gioi-thieu") {
          rebuildShuffledTrack();
          startGlide(false);
        } else {
          stopGlide();
        }
      });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopGlide();
        else startGlide(true);
      });

      rebuildShuffledTrack();
      startGlide(false);
    }
  }
})();
