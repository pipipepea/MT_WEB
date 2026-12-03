"use strict";

(() => {
  const tablist = document.querySelector("#site-tabs");
  const tabsWrap = tablist.parentElement;
  const header = document.querySelector(".site-header");
  const main = document.querySelector("#main");
  const tabs = [...tablist.querySelectorAll("a")];
  const panels = tabs.map(tab => document.querySelector(tab.hash));
  if (panels.some(panel => !panel)) return;

  let selected = -1;
  let entranceFrame;
  let entranceFallbackTimer;
  let pendingEntrance;
  let sectionObserver;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  tablist.setAttribute("role", "tablist");
  tablist.setAttribute("aria-label", "Các mục của lớp tiếng Trung");
  main.dataset.tabsEnabled = "true";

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
    // Give the browser one frame to commit the panel and clear previous animations.
    entranceFrame = window.requestAnimationFrame(() => {
      entranceFrame = window.requestAnimationFrame(() => {
        if (!pendingEntrance || document.hidden) return;
        const blocks = pendingEntrance;
        pendingEntrance = null;
        if (blocks.length) animateVisibleBlocks(blocks);
      });
    });
  }

  function playEntrance(panel) {
    window.cancelAnimationFrame(entranceFrame);
    window.clearTimeout(entranceFallbackTimer);
    sectionObserver?.disconnect();
    sectionObserver = null;
    const blocks = [...panel.querySelectorAll("[data-enter]")];
    blocks.forEach(block => { block.dataset.enterState = "waiting"; });
    pendingEntrance = blocks;
    scheduleEntrance();
  }

  function playPanelMotion(panel, direction) {
    panel.dataset.panelDirection = direction;
    panel.dataset.panelState = "";
    window.requestAnimationFrame(() => {
      if (!panel.hidden) panel.dataset.panelState = "enter";
    });
  }

  function showPanel(index) {
    if (index === selected) return;
    const direction = selected < 0 || index > selected ? "right" : "left";
    selected = index;
    tabs.forEach((tab, position) => {
      const active = position === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[position].hidden = !active;
    });
    playPanelMotion(panels[selected], direction);
    playEntrance(panels[selected]);
    updateIndicator();
    revealTab();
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
    const behavior = reduceMotion.matches ? "instant" : "smooth";
    focusTarget.focus({ preventScroll: true });
    if (target && target.id !== "top" && target !== panels[index]) {
      target.scrollIntoView({ block: "start", behavior });
    } else {
      window.scrollTo({ top: 0, behavior });
    }
  }

  function syncAddress(initial = false) {
    const route = destination(window.location.hash);
    if (!route) {
      if (selected < 0) showPanel(0);
      return;
    }
    showPanel(route.index);
    if (route.target && route.target !== panels[route.index] && route.target.id !== "top") {
      if (route.target.tagName === "DETAILS") route.target.open = true;
      if (initial) window.requestAnimationFrame(() => route.target.scrollIntoView({ block: "start", behavior: "instant" }));
    }
  }

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const route = destination(link.hash);
    if (!route) return;

    event.preventDefault();
    if (tablist.contains(link) && route.index === selected) {
      playPanelMotion(panels[selected], "right");
      playEntrance(panels[selected]);
    } else {
      showPanel(route.index);
    }
    updateAddress(link.hash);
    if (tablist.contains(link)) {
      link.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      moveToTarget(route.target, route.index);
    }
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
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    const index = positions[event.key];
    showPanel(index);
    tabs[index].focus({ preventScroll: true });
    updateAddress(tabs[index].hash, true);
    if (index !== current) window.scrollTo({ top: 0, behavior: "instant" });
  });

  tablist.addEventListener("scroll", updateTabOverflow, { passive: true });
  window.addEventListener("hashchange", () => syncAddress());
  window.addEventListener("popstate", () => syncAddress());
  window.addEventListener("resize", () => { updateHeaderOffset(); updateIndicator(); revealTab(); });
  document.addEventListener("visibilitychange", scheduleEntrance);
  if (document.fonts) document.fonts.ready.then(() => { updateIndicator(); updateTabOverflow(); });
  syncAddress(true);
  updateTabOverflow();
})();
