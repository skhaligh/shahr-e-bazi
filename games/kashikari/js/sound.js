// Soft sounds, made here with Web Audio: a plucked string like a santur, and the clack of a tile.
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const freq = (n) => 293.66 * Math.pow(2, STEPS[((n % STEPS.length) + STEPS.length) % STEPS.length] / 12);

export function makeSound(isMuted) {
  let ctx = null; let out = null; let noise = null;

  function wake() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || isMuted() || document.hidden) return;
    try {
      if (!ctx) {
        ctx = new Ctx(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      }
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { ctx = null; }
  }
  // A browser only lets sound start from a touch; which event counts differs, so listen to them all.
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((t) => window.addEventListener(t, wake, { passive: true, capture: true }));
  const rest = () => { if (ctx && ctx.state === 'running') { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } };
  document.addEventListener('visibilitychange', () => (document.hidden ? rest() : ctx && wake()));
  window.addEventListener('pagehide', rest);

  const ready = () => ctx && !isMuted() && !document.hidden;
  function tone(f, at, len, vol, type = 'triangle', bend = 0) {
    const t = ctx.currentTime + at; const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  const pluck = (n, at = 0, vol = 0.22, low = 1) => { if (!ready()) return; const f = freq(n) * low; tone(f, at, 0.9, vol); tone(f * 1.004, at, 0.7, vol * 0.6); tone(f * 2, at, 0.3, vol * 0.35, 'sine'); };
  function clack(at = 0, vol = 0.35) {
    if (!ready()) return;
    const t = ctx.currentTime + at; const s = ctx.createBufferSource(); const b = ctx.createBiquadFilter(); const g = ctx.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = 1900; b.Q.value = 1.2; g.gain.value = vol; s.connect(b); b.connect(g); g.connect(out); s.start(t);
    tone(210, at, 0.09, vol * 0.7, 'sine', 0.5);
  }
  return {
    pluck, clack, wake, rest,
    lift: () => { if (ready()) tone(520, 0, 0.09, 0.08, 'sine', 1.3); },
    back: () => { if (ready()) { tone(330, 0, 0.16, 0.12, 'sine', 0.75); tone(290, 0.13, 0.2, 0.1, 'sine', 0.8); } },
    chirp: () => { if (ready()) { tone(1500, 0, 0.07, 0.05, 'sine', 1.35); tone(1750, 0.1, 0.09, 0.05, 'sine', 1.25); } },
    done: () => [0, 2, 4, 5, 7, 9].forEach((n, i) => pluck(n, i * 0.09, 0.18)),
  };
}
