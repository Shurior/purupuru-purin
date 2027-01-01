import test from "node:test";
import assert from "node:assert/strict";
import { createWorld, advance, poke } from "../site/js/physics.js";

const run = (w, s) => { for (let t = 0; t < s; t += 1 / 60) advance(w, 1 / 60); };

test("さわらなければ動かず、数も増えない", () => {
  const w = createWorld(); run(w, 5);
  assert.equal(w.wobbles, 0); assert.equal(w.hits, 0);
  assert.equal(w.purins[0].bx, 0);
});

test("つつくと揺れて、やがて止まり、数も止まる", () => {
  const w = createWorld(); poke(w.purins[0], -1, 0); run(w, 0.5);
  assert.ok(w.wobbles > 0);
  run(w, 12);
  assert.ok(Math.abs(w.purins[0].bx) < 0.01);
  const n = w.wobbles; run(w, 5); assert.equal(w.wobbles, n);
});

test("内側へ引っぱって離すと、ぶつかる", () => {
  const w = createWorld(); w.purins[0].grab = { x: -0.9, lift: 0 }; run(w, 0.6);
  w.purins[0].grab = null; run(w, 1);
  assert.ok(w.hits >= 1);
});

test("めちゃくちゃに振っても壊れない", () => {
  const w = createWorld();
  for (let i = 0; i < 3000; i++) {
    w.force.x = Math.sin(i * 1.7) * 5000; w.force.y = Math.cos(i * 0.9) * 5000; w.force.z = Math.sin(i) * 5000;
    w.tray.tx = Math.sin(i / 3); advance(w, i % 50 ? 1 / 60 : 2);
    for (const p of w.purins) {
      for (const k of ["bx", "bz", "cx", "cz", "squash"]) assert.ok(Number.isFinite(p[k]));
      assert.ok(Math.hypot(p.bx, p.bz) < 1.6);
    }
  }
});

test("画面の更新速度が違っても、ほぼ同じ揺れになる", () => {
  const at = (fps) => { const w = createWorld(); poke(w.purins[0], -1, 0); for (let i = 0; i < fps; i++) advance(w, 1 / fps); return w.purins[0].bx; };
  assert.ok(Math.abs(at(60) - at(120)) < 0.05);
});
