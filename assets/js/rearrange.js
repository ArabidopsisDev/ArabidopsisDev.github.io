(() => {
  const key = "arabidopsis-rearrange-edition-v2";
  const allStops = [...document.querySelectorAll("[data-map-node]")];
  const slug = document.body.dataset.storySlug;
  const knownIds = new Set((document.body.dataset.storyIds || "").split(",").filter(Boolean));
  let visited = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(saved)) visited = [...new Set(saved.filter((item) => typeof item === "string"))];
  } catch { /* A damaged local record should not block reading. */ }
  if (slug && !visited.includes(slug)) {
    visited.push(slug);
    try { localStorage.setItem(key, JSON.stringify(visited)); } catch { /* Private mode can disable storage. */ }
  }
  for (const stop of allStops) stop.classList.toggle("is-visited", visited.includes(stop.dataset.mapNode));
  document.querySelectorAll("[data-story-progress]").forEach((element) => {
    const count = visited.filter((id) => knownIds.has(id)).length;
    element.textContent = count ? `在这里回看过 ${count} 段生活。足迹留在当前浏览器。` : "还没有留下足迹。从任何一处进入都可以。";
  });
  document.querySelectorAll("[data-story-reset]").forEach((button) => button.addEventListener("click", () => {
    visited = [];
    try { localStorage.removeItem(key); } catch { /* Continue without persistence. */ }
    for (const stop of allStops) stop.classList.remove("is-visited");
    document.querySelectorAll("[data-story-progress]").forEach((element) => { element.textContent = "还没有留下足迹。从任何一处进入都可以。"; });
  }));

  const ambientButton = document.querySelector("[data-ambient-toggle]");
  if (!ambientButton) return;

  // Slow, overlapping voicings in D major. Each phrase has a few piano notes
  // [seconds from the start, MIDI pitch] followed by space for the decay.
  const phrases = [
    [[43, 50, 59, 66], [[.7, 69], [2.1, 74], [5.4, 71], [8.6, 62]]],
    [[42, 50, 57, 64], [[1.6, 66], [3.2, 69], [7, 64]]],
    [[35, 47, 54, 62], [[2, 62], [6.3, 69], [7.2, 71]]],
    [[45, 52, 59, 62], [[1.4, 76], [3.5, 74], [6.2, 69]]],
    [[40, 47, 55, 62], [[1.1, 59], [2.2, 67], [4.8, 71], [5.9, 74]]],
    [[43, 50, 57, 59], [[1.5, 69], [5.4, 62]]],
    [[45, 52, 59, 64], [[.8, 64], [2.3, 69], [3.8, 71], [7.5, 76]]],
    [[38, 45, 54, 61], [[1.7, 74], [4.2, 69], [6.8, 66]]]
  ];

  function createAmbience(ctx) {
    const output = ctx.createGain();
    output.gain.value = 0;
    output.connect(ctx.destination);
    const music = ctx.createGain();
    music.connect(output);

    // Independent left and right reflections, with a short gap before the echo.
    const room = ctx.createConvolver();
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = impulse.getChannelData(channel);
      for (let i = 0; i < samples.length; i++) {
        const t = i / ctx.sampleRate;
        if (t > .045) samples[i] = (Math.random() * 2 - 1) * Math.exp(-1.36 * t);
      }
    }
    room.buffer = impulse;
    const reflections = ctx.createGain();
    reflections.gain.value = 1.15;
    music.connect(room).connect(reflections).connect(output);

    // A very soft stereo breeze. The filter drifts independently of the chords.
    const air = ctx.createBufferSource();
    air.buffer = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = air.buffer.getChannelData(channel);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const wind = ctx.createBiquadFilter();
    wind.type = "bandpass";
    wind.frequency.value = 550;
    wind.Q.value = .65;
    const drift = ctx.createOscillator();
    drift.frequency.value = .043;
    const depth = ctx.createGain();
    depth.gain.value = 210;
    drift.connect(depth).connect(wind.frequency);
    drift.start();
    const breeze = ctx.createGain();
    breeze.gain.value = .045;
    air.loop = true;
    air.connect(wind).connect(breeze).connect(output);
    air.start();

    const pad = ctx.createPeriodicWave(new Float32Array(4), new Float32Array([0, 1, .12, .035]));
    function note(pitch, start, level, pan, piano) {
      const position = ctx.createStereoPanner();
      position.pan.value = pan;
      position.connect(music);
      const hz = 440 * 2 ** ((pitch - 69) / 12);

      function partial(ratio, strength, length) {
        const voice = ctx.createOscillator();
        voice.frequency.value = hz * ratio;
        const envelope = ctx.createGain();
        const gain = envelope.gain;
        const peak = level * strength;
        gain.setValueAtTime(0, start);
        if (piano) {
          gain.linearRampToValueAtTime(peak, start + .012);
          gain.exponentialRampToValueAtTime(peak * .48, start + .14);
          gain.exponentialRampToValueAtTime(.0001, start + length);
        } else {
          voice.setPeriodicWave(pad);
          gain.linearRampToValueAtTime(peak, start + 4.8);
          gain.linearRampToValueAtTime(peak * .6, start + 10);
          gain.linearRampToValueAtTime(0, start + length);
        }
        voice.connect(envelope).connect(position);
        voice.start(start);
        voice.stop(start + length);
      }

      if (piano) {
        // The upper partials of the struck strings fade faster than the fundamental.
        partial(1, .72, 6);
        partial(1.0016, .28, 5);
        partial(2.002, .31, 2.8);
        partial(3.009, .19, 1.6);
        partial(4.026, .09, .75);
      } else {
        partial(1, .66, 16);
        partial(.997, .34, 15);
      }
    }

    const levels = [.16, .13, .095, .068];
    const pans = [0, -.38, .42, -.24];
    let phrase = 0;
    let next = ctx.currentTime + .05;
    function schedule() {
      if (next > ctx.currentTime + 3) return;
      next = Math.max(next, ctx.currentTime);
      const [chord, notes] = phrases[phrase];
      chord.forEach((pitch, i) => {
        note(pitch, next + i * .22, levels[i], pans[i], false);
      });
      for (const [time, pitch] of notes) {
        const pan = (Math.random() - .5) * .75;
        note(pitch, next + time, .41 + Math.random() * .09, pan, true);
      }
      phrase = (phrase + 1) % phrases.length;
      next += 11 + Math.random() * 2;
    }

    let timer, fade;
    return {
      play() {
        clearTimeout(fade);
        schedule();
        timer = window.setInterval(schedule, 1500);
        output.gain.setTargetAtTime(.145, ctx.currentTime, .55);
      },
      pause() {
        clearInterval(timer);
        output.gain.setTargetAtTime(0, ctx.currentTime, .12);
        fade = window.setTimeout(() => ctx.suspend().catch(() => {}), 950);
      }
    };
  }

  // Create one audio graph on the first user gesture and resume it in place.
  let context, ambience;
  let active = false;
  function setActive(value) {
    active = value;
    ambientButton.setAttribute("aria-pressed", String(active));
    ambientButton.textContent = active ? "♫ 氛围音：开" : "♫ 氛围音：关";
    ambientButton.setAttribute("aria-label", active ? "暂停山谷氛围音" : "播放山谷氛围音");
  }
  function pause() {
    if (!active) return;
    ambience.pause();
    setActive(false);
  }
  ambientButton.addEventListener("click", async () => {
    if (active) return pause();
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      ambientButton.textContent = "氛围音不可用";
      ambientButton.setAttribute("aria-label", "此浏览器不支持氛围音");
      ambientButton.disabled = true;
      return;
    }
    try {
      context ||= new AudioContextClass();
      ambience ||= createAmbience(context);
      ambience.play();
      setActive(true);
      await context.resume();
    } catch {
      pause();
      context?.close().catch(() => {});
      context = ambience = null;
      ambientButton.textContent = "重试氛围音";
      ambientButton.setAttribute("aria-label", "重试播放山谷氛围音");
    }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  window.addEventListener("pagehide", pause);
})();
