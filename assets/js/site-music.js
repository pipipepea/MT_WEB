"use strict";

(() => {
  const toggle = document.querySelector("#bg-music-toggle");
  if (!toggle) return;

  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  const AUDIO_SRC_RE = /^assets\/audio\/[a-z0-9/_-]+\.(?:mp3|ogg|wav|m4a)$/i;
  let customSrc = toggle.dataset.audioSrc?.trim() || "";
  if (customSrc && !AUDIO_SRC_RE.test(customSrc)) customSrc = "";
  if (!customSrc && !AudioEngine) return;

  toggle.hidden = false;

  const STORAGE_KEY = "mt-bgm-muted";
  const labelNode = toggle.querySelector(".music-label");
  const musicName = toggle.dataset.musicName?.trim() || "Sứ Thanh Hoa";

  function readMuted() {
    try {
      return window.sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  }

  function writeMuted(muted) {
    try {
      if (muted) window.sessionStorage.setItem(STORAGE_KEY, "1");
      else window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Bỏ qua nếu trình duyệt chặn sessionStorage trong chế độ riêng tư.
    }
  }

  const IDLE_PAUSE_MS = 45_000;
  let isPlaying = false;
  let audioEl = null;
  let fadeTimer = null;
  let idleTimer = null;
  let pausedByIdle = false;
  let lastActivityMark = 0;

  // Web Audio synthesis state: 8-bar pentatonic Jiangnan-style guzheng + bamboo flute loop
  let ctx = null;
  let masterGain = null;
  let dryGain = null;
  let wetInput = null;
  let schedulerTimer = null;
  let nextStepTime = 0;
  let stepIndex = 0;

  const STEP_SEC = 60 / 74 / 2; // ~74 BPM, eighth-note grid (~0.405s)

  // 64 eighth-note steps (8 bars of 4/4) in A minor / C major pentatonic
  const guzhengMelody = [
    76, 79, 81, null, 79, 76, 74, null, // Bar 1 (Am)
    72, 74, 76, null, 74, 72, 69, null, // Bar 2 (F)
    67, 69, 72, 74, 76, null, 79, null, // Bar 3 (C)
    76, 74, 72, 74, 76, null, null, null, // Bar 4 (G)
    81, null, 79, 76, 74, 76, 72, null, // Bar 5 (Am)
    74, 76, 74, 72, 69, null, 67, null, // Bar 6 (Dm)
    64, 67, 69, 72, 74, 76, 79, null, // Bar 7 (Em)
    76, 74, 72, 69, 69, null, null, null // Bar 8 (Am)
  ];

  // Subtle guzheng grace notes on phrase openings
  const graceNotes = {
    0: 74,
    16: 64,
    32: 79,
    56: 79
  };

  // Bamboo flute (Dizi / Xiao) sustained phrases over bars 3-4 & 7-8
  const fluteNotes = {
    16: { midi: 79, dur: 1.45 },
    20: { midi: 76, dur: 1.5 },
    24: { midi: 74, dur: 1.3 },
    28: { midi: 76, dur: 1.85 },
    48: { midi: 76, dur: 1.5 },
    52: { midi: 79, dur: 1.45 },
    56: { midi: 76, dur: 1.3 },
    60: { midi: 69, dur: 2.1 }
  };

  // Warm arpeggiated pentatonic bass/accompaniment (Am -> F -> C -> G -> Am -> Dm -> Em -> Am)
  const bassLine = [
    45, null, 52, null, 57, null, 52, null, // Am
    41, null, 48, null, 53, null, 48, null, // F
    48, null, 55, null, 60, null, 55, null, // C
    43, null, 50, null, 55, null, 50, null, // G
    45, null, 52, null, 57, null, 52, null, // Am
    50, null, 57, null, 62, null, 57, null, // Dm
    40, null, 47, null, 52, null, 47, null, // Em
    45, null, 52, null, 57, null, 52, null  // Am
  ];

  function midiToFreq(midi) {
    return 440 * 2 ** ((midi - 69) / 12);
  }

  function updateUI(playing) {
    isPlaying = playing;
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.dataset.state = playing ? "playing" : "paused";
    const statusText = playing
      ? `Đang phát nhạc nền ${musicName} — nhấn để tắt`
      : `Phát nhạc nền ${musicName}`;
    toggle.title = statusText;
    toggle.setAttribute("aria-label", statusText);
    if (labelNode) {
      labelNode.textContent = playing ? `Đang phát · ${musicName}` : musicName;
    }
  }

  function ensureSynth() {
    if (ctx) return;
    ctx = new AudioEngine();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    dryGain = ctx.createGain();
    dryGain.gain.value = 0.82;
    dryGain.connect(masterGain);

    // Gentle Jiangnan courtyard delay echo
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.34;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.24;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = "lowpass";
    echoFilter.frequency.value = 1400;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.36;

    wetInput = ctx.createGain();
    wetInput.gain.value = 1;
    wetInput.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(feedback);
    feedback.connect(delay);
    echoFilter.connect(wetGain);
    wetGain.connect(masterGain);
  }

  function playGuzheng(midi, time, peak = 0.4, decay = 1.5) {
    const freq = midiToFreq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2600, time);
    filter.frequency.exponentialRampToValueAtTime(850, time + decay * 0.85);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(peak, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    const osc1 = ctx.createOscillator();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, time);

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, time);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.value = 0.16;

    osc1.connect(filter);
    osc2.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(env);
    env.connect(dryGain);
    env.connect(wetInput);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + decay + 0.05);
    osc2.stop(time + decay + 0.05);
    osc1.onended = () => {
      env.disconnect();
      filter.disconnect();
    };
  }

  function playBambooFlute(midi, time, duration) {
    const freq = midiToFreq(midi);
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    // Subtle breath vibrato
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(5.2, time);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.setValueAtTime(0.0, time);
    lfoDepth.gain.linearRampToValueAtTime(2.2, time + 0.32);
    lfo.connect(lfoDepth);
    lfoDepth.connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2200, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(0.16, time + 0.18);
    env.gain.setValueAtTime(0.15, time + Math.max(0.2, duration - 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(dryGain);
    env.connect(wetInput);

    osc.start(time);
    lfo.start(time);
    osc.stop(time + duration + 0.04);
    lfo.stop(time + duration + 0.04);
    osc.onended = () => {
      lfo.disconnect();
      lfoDepth.disconnect();
      filter.disconnect();
      env.disconnect();
    };
  }

  function playWarmPad(midi, time) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(0.22, time + 0.055);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 1.65);

    osc.connect(env);
    env.connect(dryGain);

    osc.start(time);
    osc.stop(time + 1.7);
    osc.onended = () => env.disconnect();
  }

  function scheduleLoop() {
    if (!ctx || !isPlaying || document.hidden) return;
    const lookahead = ctx.currentTime + 0.25;
    while (nextStepTime < lookahead) {
      const idx = stepIndex % guzhengMelody.length;
      if (graceNotes[idx] !== undefined) {
        playGuzheng(graceNotes[idx], Math.max(ctx.currentTime, nextStepTime - 0.065), 0.16, 0.35);
      }
      if (guzhengMelody[idx] !== null) {
        playGuzheng(guzhengMelody[idx], nextStepTime, 0.38, 1.5);
      }
      if (fluteNotes[idx] !== undefined) {
        playBambooFlute(fluteNotes[idx].midi, nextStepTime, fluteNotes[idx].dur);
      }
      if (bassLine[idx] !== null) {
        playWarmPad(bassLine[idx], nextStepTime);
      }
      nextStepTime += STEP_SEC;
      stepIndex = (stepIndex + 1) % guzhengMelody.length;
    }
  }

  function fadeAudioElement(targetVol, onDone) {
    window.clearInterval(fadeTimer);
    if (!audioEl) return;
    fadeTimer = window.setInterval(() => {
      const diff = targetVol - audioEl.volume;
      if (Math.abs(diff) <= 0.03) {
        audioEl.volume = targetVol;
        window.clearInterval(fadeTimer);
        if (onDone) onDone();
      } else {
        audioEl.volume = Math.max(0, Math.min(1, audioEl.volume + Math.sign(diff) * 0.03));
      }
    }, 35);
  }

  async function startSynthMusic() {
    if (!AudioEngine) {
      updateUI(false);
      return false;
    }
    try {
      ensureSynth();
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      if (ctx.state !== "running") {
        updateUI(false);
        return false;
      }
      updateUI(true);
      pausedByIdle = false;
      resetIdleTimer();
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.13, ctx.currentTime, 0.24);
      nextStepTime = ctx.currentTime + 0.05;
      window.clearInterval(schedulerTimer);
      schedulerTimer = window.setInterval(scheduleLoop, 120);
      scheduleLoop();
      return true;
    } catch {
      updateUI(false);
      return false;
    }
  }

  async function startMusic() {
    if (isPlaying) return true;

    if (customSrc) {
      if (!audioEl) {
        audioEl = new Audio(customSrc);
        audioEl.preload = "auto";
        audioEl.loop = true;
        audioEl.volume = 0;
        audioEl.addEventListener("error", () => {
          customSrc = "";
          audioEl = null;
          if (!readMuted()) {
            startSynthMusic();
          }
        }, { once: true });
      }
      try {
        await audioEl.play();
        updateUI(true);
        pausedByIdle = false;
        resetIdleTimer();
        fadeAudioElement(0.38);
        return true;
      } catch {
        // If custom audio failed because of missing file, fall back to synth if possible.
        if (audioEl?.error) {
          customSrc = "";
          audioEl = null;
          return startSynthMusic();
        }
        updateUI(false);
        return false;
      }
    }

    return startSynthMusic();
  }

  function clearIdleTimer() {
    window.clearTimeout(idleTimer);
    idleTimer = null;
  }

  function resetIdleTimer() {
    clearIdleTimer();
    if (!isPlaying || document.hidden) return;
    idleTimer = window.setTimeout(() => {
      if (!isPlaying) return;
      pausedByIdle = true;
      stopMusic();
    }, IDLE_PAUSE_MS);
  }

  function stopMusic() {
    clearIdleTimer();
    updateUI(false);
    if (customSrc && audioEl) {
      fadeAudioElement(0, () => {
        if (!isPlaying) audioEl.pause();
      });
      return;
    }
    window.clearInterval(schedulerTimer);
    schedulerTimer = null;
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    }
  }

  function pauseImmediatelyForBackground() {
    clearIdleTimer();
    if (!isPlaying) return;
    pausedByIdle = true;
    updateUI(false);
    window.clearInterval(fadeTimer);
    if (audioEl) {
      audioEl.volume = 0;
      audioEl.pause();
    }
    window.clearInterval(schedulerTimer);
    schedulerTimer = null;
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
    }
  }

  function handleUserInteraction(event) {
    if (event.target instanceof Element && event.target.closest("#bg-music-toggle")) return;
    if (isPlaying) {
      resetIdleTimer();
      return;
    }
    if (pausedByIdle && !readMuted() && !document.hidden) {
      pausedByIdle = false;
      startMusic();
    }
  }

  function handlePassiveActivity() {
    const now = Date.now();
    if (now - lastActivityMark < 1000) return;
    lastActivityMark = now;
    if (isPlaying) resetIdleTimer();
  }

  function detachUnlockListeners() {
    document.removeEventListener("pointerdown", unlockOnFirstGesture);
    document.removeEventListener("keydown", unlockOnFirstGesture);
  }

  async function unlockOnFirstGesture(event) {
    if (event.target instanceof Element && event.target.closest("#bg-music-toggle")) {
      detachUnlockListeners();
      return;
    }
    detachUnlockListeners();
    if (readMuted()) return;
    await startMusic();
  }

  toggle.addEventListener("click", async () => {
    detachUnlockListeners();
    pausedByIdle = false;
    if (isPlaying) {
      writeMuted(true);
      stopMusic();
    } else {
      writeMuted(false);
      await startMusic();
    }
  });

  document.addEventListener("pointerdown", handleUserInteraction, { passive: true });
  document.addEventListener("touchstart", handleUserInteraction, { passive: true });
  document.addEventListener("wheel", handleUserInteraction, { passive: true });
  document.addEventListener("keydown", handleUserInteraction, { passive: true });
  document.addEventListener("pointermove", handlePassiveActivity, { passive: true });
  document.addEventListener("scroll", handlePassiveActivity, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pauseImmediatelyForBackground();
    }
  });
  window.addEventListener("blur", pauseImmediatelyForBackground);
  window.addEventListener("pagehide", pauseImmediatelyForBackground);

  updateUI(false);
  if (!readMuted()) {
    startMusic().then(ok => {
      if (!ok) {
        document.addEventListener("pointerdown", unlockOnFirstGesture, { passive: true });
        document.addEventListener("keydown", unlockOnFirstGesture, { passive: true });
      }
    });
  }
})();
