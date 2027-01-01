// 音は録音ファイルを使わず、その場で合成する
let ctx = null, out = null, on = false, lastWobble = 0;

export const isOn = () => on;

export async function toggle() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const limiter = ctx.createDynamicsCompressor();
    out = ctx.createGain(); out.gain.value = 0.55;
    out.connect(limiter).connect(ctx.destination);
  }
  on = !on;
  if (on) { await ctx.resume(); hit(0.5, 1); }
  return on;
}

// ぷるんっ：低い音が跳ね上がって、震えながら落ちる
export function hit(power, pitch) {
  if (!on) return;
  const t = ctx.currentTime, osc = ctx.createOscillator(), amp = ctx.createGain();
  const lfo = ctx.createOscillator(), depth = ctx.createGain();
  const f = 190 * pitch * (0.94 + Math.random() * 0.12);
  osc.type = "sine";
  osc.frequency.setValueAtTime(f * 0.7, t);
  osc.frequency.exponentialRampToValueAtTime(f * 2, t + 0.07);
  osc.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.42);
  lfo.frequency.setValueAtTime(21, t); lfo.frequency.linearRampToValueAtTime(11, t + 0.45);
  depth.gain.setValueAtTime(f * 0.3, t); depth.gain.linearRampToValueAtTime(f * 0.05, t + 0.45);
  lfo.connect(depth).connect(osc.frequency);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(0.25 + power * 0.6, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  osc.connect(amp).connect(out);
  osc.start(t); lfo.start(t); osc.stop(t + 0.52); lfo.stop(t + 0.52);
}

// ぷる：揺れ返しの小さな音
export function wobble(size, pitch) {
  if (!on || ctx.currentTime - lastWobble < 0.07) return;
  const t = lastWobble = ctx.currentTime;
  const osc = ctx.createOscillator(), amp = ctx.createGain(), f = 300 * pitch * (0.9 + Math.random() * 0.2);
  osc.frequency.setValueAtTime(f, t);
  osc.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.05);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(Math.min(0.18, size * 0.22), t + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(amp).connect(out);
  osc.start(t); osc.stop(t + 0.14);
}
