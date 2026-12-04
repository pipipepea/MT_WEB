"use strict";

(() => {
  const practice = document.querySelector("#hoc-thu");
  const note = document.querySelector("#weather-note");
  const summary = document.querySelector("#weather-summary");
  if (!practice || !note || !summary) return;
  const localClock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  });
  const weatherUrls = [
    "https://wttr.is/Saigon?format=j1",
    "https://wttr.in/Saigon?format=j1"
  ];
  const updateEvery = 30 * 60_000;
  const retryAfter = 15 * 60_000;
  let nextRequest = 0;
  let loading = false;
  let reading = null;
  let requestFailed = false;

  function toMinutes(clock) {
    const match = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec(clock ?? "");
    if (!match) return null;
    return ((Number(match[1]) % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(match[2]);
  }

  function readWeather(payload) {
    if (!payload || typeof payload !== "object") throw new Error("Invalid payload");
    const current = payload.current_condition?.[0];
    const temperature = Number.parseFloat(current?.temp_C);
    if (!Number.isFinite(temperature)) throw new Error("Missing current temperature");
    return {
      temperature,
      cloud: Number.parseFloat(current.cloudcover),
      date: payload.weather?.[0]?.date,
      sunrise: toMinutes(payload.weather?.[0]?.astronomy?.[0]?.sunrise),
      sunset: toMinutes(payload.weather?.[0]?.astronomy?.[0]?.sunset),
      fetchedAt: Date.now()
    };
  }

  function render() {
    const parts = Object.fromEntries(localClock.formatToParts(new Date()).map(({ type, value }) => [type, value]));
    const date = `${parts.year}-${parts.month}-${parts.day}`;
    const minutes = Number(parts.hour) * 60 + Number(parts.minute);
    const current = reading && Date.now() - reading.fetchedAt <= 2 * 60 * 60_000 ? reading : null;
    const hasSunTimes = current?.date === date && current.sunrise !== null && current.sunset !== null;
    const sunrise = hasSunTimes ? current.sunrise : 6 * 60;
    const sunset = hasSunTimes ? current.sunset : 18 * 60;
    const isDay = minutes >= sunrise && minutes < sunset;
    const temp = current?.temperature;
    const message = current
      ? `TP.HCM · ${Math.round(temp)} °C · ${isDay ? "Ban ngày" : "Ban tối"}`
      : requestFailed ? "Chưa lấy được thời tiết · Ánh sáng theo giờ TP.HCM" : "Đang lấy thời tiết TP.HCM…";

    practice.dataset.light = isDay ? "day" : "night";
    practice.dataset.temperature = temp < 22 ? "cool" : temp >= 30 ? "warm" : "mild";
    practice.dataset.sky = current?.cloud >= 75 ? "overcast" : "clear";
    if (summary.textContent !== message) summary.textContent = message;
  }

  async function fetchWithTimeout(url, ms) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), ms) : null;
    try {
      return await fetch(url, {
        credentials: "omit",
        ...(controller ? { signal: controller.signal } : {})
      });
    } finally {
      if (timer !== null) window.clearTimeout(timer);
    }
  }

  async function update() {
    render();
    if (document.hidden || loading || Date.now() < nextRequest) return;
    loading = true;

    for (const url of weatherUrls) {
      try {
        const response = await fetchWithTimeout(url, 7_000);
        if (!response.ok) continue;
        reading = readWeather(await response.json());
        nextRequest = Date.now() + updateEvery;
        requestFailed = false;
        break;
      } catch {
        // Thử tên miền dự phòng của cùng nhà cung cấp.
      }
    }

    if (!nextRequest || nextRequest <= Date.now()) {
      requestFailed = true;
      nextRequest = Date.now() + retryAfter;
    }
    loading = false;
    render();
  }

  note.hidden = false;
  document.addEventListener("visibilitychange", update);
  window.setInterval(update, 60_000);
  update();
})();
