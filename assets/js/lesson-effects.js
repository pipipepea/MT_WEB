"use strict";

const lessonEffects = (() => {
  const toggle = document.querySelector("#lesson-sound");
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (toggle) toggle.hidden = !AudioEngine;

  // Giai điệu tự soạn trên thang ngũ cung, mô phỏng tiếng dây gảy.
  const melodies = {
    welcome: { notes: [62, 66, 69, 71, 69, 66, 64, 62], step: 0.14 },
    tap: { notes: [74], step: 0.08 },
    correct: { notes: [64, 69, 71, 76], step: 0.095 },
    finish: { notes: [62, 64, 67, 69, 74, 76, 79, 81, 86], step: 0.09 }
  };
  let audio;
  let volume;
  let enabled = false;

  function play(name) {
    const pattern = melodies[name];
    if (!pattern || !enabled || audio?.state !== "running") return;
    const start = audio.currentTime + 0.02;
    pattern.notes.forEach((pitch, index) => {
      const time = start + index * pattern.step;
      const frequency = 440 * 2 ** ((pitch - 69) / 12);
      const envelope = audio.createGain();
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(0.95, time + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.48);
      envelope.connect(volume);

      const string = audio.createOscillator();
      string.type = "triangle";
      string.frequency.value = frequency;
      string.connect(envelope);
      string.onended = () => envelope.disconnect();
      string.start(time);
      string.stop(time + 0.5);
    });
  }

  function setSound(value) {
    enabled = value;
    if (!toggle) return;
    toggle.setAttribute("aria-pressed", String(value));
    toggle.title = value ? "Tắt âm thanh" : "Bật âm thanh";
    const label = toggle.querySelector("span:last-child");
    if (label && !label.classList.contains("sound-glyph")) {
      label.textContent = value ? "Đang bật" : "Âm thanh";
    }
    if (volume) volume.gain.setTargetAtTime(value ? 0.05 : 0, audio.currentTime, 0.018);
  }

  toggle?.addEventListener("click", async () => {
    if (enabled) {
      setSound(false);
      return;
    }

    try {
      if (!audio) {
        audio = new AudioEngine();
        volume = audio.createGain();
        volume.gain.value = 0;
        volume.connect(audio.destination);
      }
      setSound(true);
      await audio.resume();
      play("welcome");
    } catch {
      setSound(false);
    }
  });

  return { play };
})();
