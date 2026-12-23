/* CyberQuest: small sound effects made in code with the Web Audio API (no sound files).
   Sound is off until the player turns it on in Settings. */
CQ.audio = (() => {
  let ctx = null;
  const last = {};

  function tone(freq, dur, type, vol, delay) {
    const t = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol || 0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const sounds = {
    click: () => tone(720, 0.04, 'square', 0.018),
    key: () => tone(1200 + Math.random() * 400, 0.015, 'square', 0.008),
    ok: () => { tone(660, 0.08, 'square'); tone(990, 0.14, 'square', 0.03, 0.08); },
    bad: () => { tone(180, 0.2, 'sawtooth', 0.03); tone(120, 0.2, 'sawtooth', 0.02, 0.08); },
    hint: () => tone(440, 0.12, 'triangle', 0.05),
    alert: () => { tone(880, 0.07, 'square', 0.02); tone(880, 0.07, 'square', 0.02, 0.12); },
    connect: () => [300, 450, 600, 900].forEach((f, i) => tone(f, 0.08, 'sine', 0.04, i * 0.09)),
    granted: () => [392, 523, 784].forEach((f, i) => tone(f, 0.18, 'square', 0.03, i * 0.12)),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.03, i * 0.1))
  };

  /* Short sounds are throttled so overlapping triggers do not stack up. */
  const GAP = { click: 50, key: 30, alert: 400 };

  function play(name) {
    if (!CQ.state.get().settings.sound || !sounds[name]) return;
    const now = performance.now();
    if (GAP[name] && now - (last[name] || 0) < GAP[name]) return;
    last[name] = now;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      sounds[name]();
    } catch (e) { /* sound is optional: ignore errors */ }
  }

  return { play };
})();
