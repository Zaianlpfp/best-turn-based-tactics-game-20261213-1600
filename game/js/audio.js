/* audio.js — synthesized WebAudio feedback. No audio files, no network.
   Short blips for select/move/hit/miss, a crackle for bloomshock, a low
   swell for the spore creep. Everything respects the mute toggle. */
window.TB = window.TB || {};

TB.audioCtx = null;
TB.ensureAudio = function ensureAudio(state) {
  if (state.muted) return null;
  try {
    if (!TB.audioCtx) TB.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (TB.audioCtx.state === "suspended") TB.audioCtx.resume();
    return TB.audioCtx;
  } catch (e) { return null; }
};

TB.playTone = function playTone(state, freq, dur, type, vol, slideTo) {
  var ctx = TB.ensureAudio(state);
  if (!ctx) return;
  var osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur);
};

TB.playSound = function playSound(state, name) {
  if (state.muted) return;
  if (name === "select") TB.playTone(state, 660, 0.07, "triangle", 0.05);
  else if (name === "move") TB.playTone(state, 330, 0.12, "triangle", 0.05, 440);
  else if (name === "hit") { TB.playTone(state, 160, 0.16, "square", 0.07, 70); }
  else if (name === "miss") TB.playTone(state, 520, 0.14, "sine", 0.05, 260);
  else if (name === "lightning") {
    TB.playTone(state, 1800, 0.2, "sawtooth", 0.06, 220);
    TB.playTone(state, 2400, 0.12, "square", 0.04, 400);
  }
  else if (name === "heal") { TB.playTone(state, 523, 0.14, "sine", 0.06); setTimeout(function () { TB.playTone(state, 784, 0.18, "sine", 0.06); }, 90); }
  else if (name === "tide") TB.playTone(state, 98, 0.7, "sine", 0.12, 65);
  else if (name === "victory") [523, 659, 784, 1046].forEach(function (f, i) {
    setTimeout(function () { TB.playTone(state, f, 0.3, "triangle", 0.08); }, i * 140);
  });
  else if (name === "defeat") [392, 330, 262, 196].forEach(function (f, i) {
    setTimeout(function () { TB.playTone(state, f, 0.34, "triangle", 0.08); }, i * 170);
  });
  else if (name === "click") TB.playTone(state, 440, 0.05, "triangle", 0.04);
};
