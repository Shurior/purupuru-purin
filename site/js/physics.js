// 揺れの計算。描画にも画面にも依存しないので、Node だけでテストできる。
// プリン1個 = 横揺れ(b) + 遅れてくる波(c) + 上下のつぶれ(squash) の3つのばね。
import { radiusAt, bendWeight, bulgeAt } from "./shape.js";

const TAU = Math.PI * 2;
export const STEP = 1 / 240;
export const SPACING = 1.02;      // 皿の中心からプリンの中心まで
const MAX_BEND = 1.05;
const MAX_FORCE = 300;
const WOBBLE_MIN = 0.1;           // これより小さい揺れは数えない
const HIT_SPEED = 0.9;            // これより弱い接触は数えない
const HIT_COOLDOWN = 0.14;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function createPurin(x, tune) {
  return {
    x, tune,
    bx: 0, bz: 0, vx: 0, vz: 0,
    cx: 0, cz: 0, wx: 0, wz: 0,
    squash: 0, vs: 0,
    grab: null,                   // つまんでいる間だけ { x, lift }
    dir: 0,                       // 直前に振れていた向き（揺れを数えるため）
  };
}

export function createWorld() {
  // 左右の固さを少し変えて、だんだんずれて揺れるようにする
  return {
    purins: [createPurin(-SPACING, 1), createPurin(SPACING, 1.06)],
    tray: { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 },
    force: { x: 0, y: 0, z: 0 },  // スマホの加速度から来る力
    wobbles: 0, hits: 0,
    sinceHit: 1, carry: 0,
    events: [],
  };
}

/** 指でつつく。dx,dz は向き、power は強さ */
export function poke(p, dx, dz, power = 1) {
  p.vx += dx * 7 * power;
  p.vz += dz * 7 * power;
  p.vs += 3.2 * power;
}

export function advance(world, seconds) {
  world.carry = Math.min(world.carry + seconds, 0.1); // 重い端末で計算が溜まらないように
  while (world.carry >= STEP) { step(world, STEP); world.carry -= STEP; }
}

function step(world, dt) {
  const { tray, force } = world;
  // 皿は指に追いつこうと動き、その加速度の逆向きにプリンが取り残される
  const k = (TAU * 3.6) ** 2, d = 2 * 0.8 * TAU * 3.6;
  const ax = k * (tray.tx - tray.x) - d * tray.vx;
  const ay = k * (tray.ty - tray.y) - d * tray.vy;
  tray.vx += ax * dt; tray.x += tray.vx * dt;
  tray.vy += ay * dt; tray.y += tray.vy * dt;

  const fx = clamp(-ax + force.x, -MAX_FORCE, MAX_FORCE);
  const fy = clamp(ay + force.y, -MAX_FORCE, MAX_FORCE);
  const fz = clamp(force.z, -MAX_FORCE, MAX_FORCE);
  for (const p of world.purins) stepPurin(world, p, fx, fy, fz, dt);
  world.sinceHit += dt;
  collide(world);
}

function stepPurin(world, p, fx, fy, fz, dt) {
  const w1 = TAU * 2.35 * p.tune, w2 = TAU * 5.1 * p.tune, w3 = TAU * 3.3 * p.tune;
  const stiff = w1 * w1 * (1 + 0.9 * (p.bx * p.bx + p.bz * p.bz)); // 大きく曲がるほど固い
  let ax = fx - stiff * p.bx - 2 * 0.05 * w1 * p.vx;
  let az = fz - stiff * p.bz - 2 * 0.05 * w1 * p.vz;
  let as = fy * 0.35 - w3 * w3 * p.squash - 2 * 0.08 * w3 * p.vs;
  if (p.grab) {
    ax += 900 * (p.grab.x - p.bx) - 34 * p.vx;
    az += -34 * p.vz;
    as += 900 * (-p.grab.lift - p.squash) - 34 * p.vs;
  }
  p.vx += ax * dt; p.vz += az * dt;
  p.bx += p.vx * dt; p.bz += p.vz * dt;

  const len = Math.hypot(p.bx, p.bz);
  if (len > MAX_BEND) {
    const s = MAX_BEND / len;
    p.bx *= s; p.bz *= s; p.vx *= 0.5; p.vz *= 0.5;
  }

  // 波は横揺れに少し遅れてついてくる
  p.wx += (-0.22 * ax - w2 * w2 * p.cx - 2 * 0.07 * w2 * p.wx) * dt;
  p.wz += (-0.22 * az - w2 * w2 * p.cz - 2 * 0.07 * w2 * p.wz) * dt;
  p.cx = clamp(p.cx + p.wx * dt, -0.22, 0.22);
  p.cz = clamp(p.cz + p.wz * dt, -0.22, 0.22);

  p.vs += as * dt;
  p.squash += p.vs * dt;
  if (p.squash > 0.38 || p.squash < -0.38) { p.squash = clamp(p.squash, -0.38, 0.38); p.vs *= -0.2; }

  countWobble(world, p);
}

// 左右（または前後）の反対側まで振れたら1回
function countWobble(world, p) {
  const main = Math.abs(p.bx) >= Math.abs(p.bz) ? p.bx : p.bz;
  if (Math.abs(main) < WOBBLE_MIN) return;
  const dir = Math.sign(main);
  if (p.dir && dir !== p.dir) {
    world.wobbles++;
    world.events.push({ type: "wobble", size: Math.abs(main) });
  }
  p.dir = dir;
}

function collide(world) {
  const [a, b] = world.purins;
  let worst = null;
  for (let h = 0.3; h <= 1.0001; h += 0.1) {
    const w = bendWeight(h);
    const dx = b.x - a.x + (b.bx - a.bx) * w;
    const dz = (b.bz - a.bz) * w;
    const dist = Math.hypot(dx, dz) || 1e-6;
    const gap = dist - radiusAt(h) * (bulgeAt(h, a.squash) + bulgeAt(h, b.squash));
    if (gap < 0 && (!worst || gap < worst.gap)) worst = { gap, w, h, nx: dx / dist, nz: dz / dist };
  }
  if (!worst) return;
  const { gap, w, h, nx, nz } = worst;
  const push = (-gap * 0.5 * 0.5) / w;       // めり込みは半分ずつ、ゆっくり戻す
  a.bx -= nx * push; a.bz -= nz * push;
  b.bx += nx * push; b.bz += nz * push;
  const closing = -((b.vx - a.vx) * nx + (b.vz - a.vz) * nz);
  if (closing <= 0) return;
  const j = closing * 0.5 * (1 + 0.65);
  a.vx -= nx * j; a.vz -= nz * j;
  b.vx += nx * j; b.vz += nz * j;
  if (closing * w > HIT_SPEED && world.sinceHit > HIT_COOLDOWN) {
    world.sinceHit = 0;
    world.hits++;
    world.events.push({ type: "hit", power: clamp(closing * w / 12, 0.1, 1), h });
  }
}
