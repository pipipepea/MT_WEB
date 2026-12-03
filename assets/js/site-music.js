"use strict";

(() => {
  const toggle = document.querySelector("#bg-music-toggle");
  if (!toggle) return;

  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  const customSrc = toggle.dataset.audioSrc?.trim() || "";
  if (!customSrc && !AudioEngine) return;

  toggle.hidden = false;

  const STORAGE_KEY = "mt-bgm-muted";
  const labelNode = toggle.querySelector(".music-label");

  let isPlaying = false;
  let audioEl = null;
  let fadeTimer = null;

  // Web Audio synthesis state for "Nǐ Hǎo" pentatonic guzheng + music box loop
  let ctx = null;
  let masterGain = null;
  let dryGain = null;
  let wetInput = null;
  let schedulerTimer = null;
  let nextStepTime = 0;
  let stepIndex = 0;

  const STEP_SEC = 60 / 82 / 2; // ~82 BPM, eighth-note grid (~0.365s per step)

  // Pentatonic melody & soft accompaniment (MIDI notes, null = rest)
  // 32 eighth-note steps (4 bars of 4/4), warm welcoming "Nǐ Hǎo" motif
  const melody = [
    72, 76, 79, null, 76, 74, 72, null, // C5 E5 G5 - E5 D5 C5 -
    74, 76, 79, 81, 79, null, null, null, // D5 E5 G5 A5 G5 - - -
    81, 79, 76, null, 74, 76, 72, null, // A5 G5 E5 - D5 E5 C5 -
    74, 76, 74, 72, 72, null, null, null  // D5 E5 D5 C5 C5 - - -
  ];

  // Sparkle music-box accents on key "Nǐ hǎo" cadence beats
  const bellAccents = [
    84, null, null, null, null, null, null, null,
    null, null, 86, null, 84, null, null, null,
    88, null, null, null, null, null, 84, null,
    null, null, 79, null, 84, null, null, null
  ];

  // Warm arpeggiated bass/pad notes (C, Am, F, G)
  const bassLine = [
    48, null, 55, null, 60, null, 55, null, // C3 G3 C4 G3
    45, null, 52, null, 57, null, 52, null, // A2 E3 A3 E3
    41, null, 48, null, 53, null, 48, null, // F2 C3 F3 C3
    43, null, 50, null, 55, null, 50, null  // G2 D3 G3 D3
  ];

  function midiToFreq(midi) {
    return 440 * 2 ** ((midi - 69) / 12);
  }

  function updateUI(playing) {
    isPlaying = playing;
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.dataset.state = playing ? "playing" : "paused";
    toggle.title = playing ? "Tạm dừng nhạc nền Ni Hao" : "Phát nhạc nền Ni Hao";
    if (labelNode) {
      labelNode.textContent = playing ? "Đang phát · Ni Hao" : "Nhạc · Ni Hao";
    }
  }

  function ensureSynth() {
    if (ctx) return;
    ctx = new AudioEngine();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    dryGain = ctx.createGain();
    dryGain.gain.value = 0.85;
    dryGain.connect(masterGain);

    // Gentle delay echo for wedding-card warmth
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.29;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.22;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = "lowpass";
    echoFilter.frequency.value = 1500;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.34;

    wetInput = ctx.createGain();
    wetInput.gain.value = 1;
    wetInput.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(feedback);
    feedback.connect(delay);
    echoFilter.connect(wetGain);
    wetGain.connect(masterGain);
  }

  function playGuzheng(midi, time) {
    const freq = midiToFreq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(900, time + 1.1);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(0.42, time + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 1.35);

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
    osc1.stop(time + 1.4);
    osc2.stop(time + 1.4);
    osc1.onended = () => {
      env.disconnect();
      filter.disconnect();
    };
  }

  function playMusicBox(midi, time) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(0.14, time + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 1.1);

    osc.connect(env);
    env.connect(dryGain);
    env.connect(wetInput);

    osc.start(time);
    osc.stop(time + 1.15);
    osc.onended = () => env.disconnect();
  }

  function playWarmPad(midi, time) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(0.24, time + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 1.5);

    osc.connect(env);
    env.connect(dryGain);

    osc.start(time);
    osc.stop(time + 1.55);
    osc.onended = () => env.disconnect();
  }

  function scheduleLoop() {
    if (!ctx || !isPlaying || document.hidden) return;
    const lookahead = ctx.currentTime + 0.25;
    while (nextStepTime < lookahead) {
      const idx = stepIndex % melody.length;
      if (melody[idx] !== null) playGuzheng(melody[idx], nextStepTime);
      if (bellAccents[idx] !== null) playMusicBox(bellAccents[idx], nextStepTime);
      if (bassLine[idx] !== null) playWarmPad(bassLine[idx], nextStepTime);
      nextStepTime += STEP_SEC;
      stepIndex = (stepIndex + 1) % melody.length;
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

  async function startMusic() {
    if (isPlaying) return true;

    if (customSrc) {
      if (!audioEl) {
        audioEl = new Audio(customSrc);
        audioEl.loop = true;
        audioEl.volume = 0;
      }
      try {
        await audioEl.play();
        updateUI(true);
        fadeAudioElement(0.32);
        return true;
      } catch {
        updateUI(false);
        return false;
      }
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

  function stopMusic() {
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
    if (sessionStorage.getItem(STORAGE_KEY) === "1") return;
    await startMusic();
  }

  toggle.addEventListener("click", async () => {
    detachUnlockListeners();
    if (isPlaying) {
      sessionStorage.setItem(STORAGE_KEY, "1");
      stopMusic();
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
      await startMusic();
    }
  });

  document.addEventListener("visibilitychange", async () => {
    if (document.hidden) {
      if (isPlaying && ctx && masterGain) {
        window.clearInterval(schedulerTimer);
        schedulerTimer = null;
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      } else if (isPlaying && audioEl) {
        audioEl.pause();
      }
      return;
    }
    if (isPlaying) {
      if (audioEl) {
        audioEl.play().catch(() => {});
      } else if (ctx && masterGain) {
        if (ctx.state === "suspended") await ctx.resume();
        masterGain.gain.setTargetAtTime(0.13, ctx.currentTime, 0.2);
        nextStepTime = ctx.currentTime + 0.06;
        window.clearInterval(schedulerTimer);
        schedulerTimer = window.setInterval(scheduleLoop, 120);
        scheduleLoop();
      }
    }
  });

  updateUI(false);
  if (sessionStorage.getItem(STORAGE_KEY) !== "1") {
    startMusic().then(ok => {
      if (!ok) {
        document.addEventListener("pointerdown", unlockOnFirstGesture, { passive: true });
        document.addEventListener("keydown", unlockOnFirstGesture, { passive: true });
      }
    });
  }
})();
