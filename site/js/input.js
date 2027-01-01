// 入力：つまむ・皿ごと振る・つつく・スマホを振る・キーボード
import * as THREE from "../vendor/three/three.module.min.js";
import { poke } from "./physics.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function listenPointer(canvas, stage, views, world, onUse) {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const active = new Map();

  const unitsPerPixel = () => {
    const d = stage.camera.position.length();
    return (2 * d * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2))) / canvas.clientHeight;
  };
  const purinUnder = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    stage.camera.updateMatrixWorld();      // 最初の1コマが描かれる前でも正しく判定する
    stage.tray.updateMatrixWorld(true);
    ray.setFromCamera(ndc, stage.camera);
    const hit = ray.intersectObjects(views.map((v) => v.handle))[0];
    return hit ? { index: views.findIndex((v) => v.handle === hit.object), side: hit.point.x } : null;
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    const hit = purinUnder(e);
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    active.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp, hit, moved: 0 });
    canvas.classList.add("grabbing");
    onUse();
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = active.get(e.pointerId);
    if (!p) { if (e.pointerType === "mouse") canvas.classList.toggle("over", !!purinUnder(e)); return; }
    const u = unitsPerPixel(), dx = (e.clientX - p.x) * u, dy = (p.y - e.clientY) * u;
    p.moved = Math.max(p.moved, Math.hypot(e.clientX - p.x, e.clientY - p.y));
    if (p.hit) {
      if (p.moved > 4) world.purins[p.hit.index].grab = { x: clamp(dx, -0.95, 0.95), lift: clamp(dy * 0.35, -0.33, 0.33) };
    } else {
      world.tray.tx = clamp(dx, -0.55, 0.55);
      world.tray.ty = clamp(dy, 0, 0.5);
    }
  });
  const end = (e) => {
    const p = active.get(e.pointerId);
    if (!p) return;
    active.delete(e.pointerId);
    if (p.hit) {
      const s = world.purins[p.hit.index];
      s.grab = null;
      if (e.type === "pointerup" && p.moved <= 4) {
        const from = p.hit.side - s.x;
        poke(s, from > 0 ? -1 : 1, -0.5);
      }
    }
    if (![...active.values()].some((q) => !q.hit)) world.tray.tx = world.tray.ty = 0;
    if (!active.size) canvas.classList.remove("grabbing");
  };
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(t, end);
}

export function listenKeys(world, onUse) {
  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  addEventListener("keydown", (e) => {
    const k = keys[e.key];
    if (!k || e.repeat || document.querySelector("dialog[open]")) return;
    if (e.target.closest?.("[role=radiogroup]")) return;
    e.preventDefault();
    for (const p of world.purins) { p.vx += k[0] * 6; p.vs -= k[1] * 4; }
    onUse();
  });
}

/** スマホの動き。iPhone は先に許可が要るので、その場合だけ needsTap が true になる */
export function createMotion(world, onUse) {
  const supported = "DeviceMotionEvent" in window && navigator.maxTouchPoints > 0 && isSecureContext;
  const needsTap = supported && typeof DeviceMotionEvent.requestPermission === "function";
  const slow = { x: 0, y: 0, z: 0, ready: false };
  let started = false, last = 0;

  function onMotion(e) {
    let a = e.acceleration;
    if (!a || a.x === null) {             // 重力ぬきの値が無い端末では、ゆっくりした成分を引く
      const g = e.accelerationIncludingGravity;
      if (!g || g.x === null) return;
      if (!slow.ready) Object.assign(slow, { x: g.x, y: g.y, z: g.z, ready: true });
      for (const k of ["x", "y", "z"]) slow[k] += (g[k] - slow[k]) * 0.1;
      a = { x: g.x - slow.x, y: g.y - slow.y, z: g.z - slow.z };
    }
    const r = ((screen.orientation?.angle ?? 0) * Math.PI) / 180;
    const x = a.x * Math.cos(r) + a.y * Math.sin(r), y = a.y * Math.cos(r) - a.x * Math.sin(r);
    const dead = (v) => (Math.abs(v) < 0.4 ? 0 : v);   // 机に置いているときの細かいふるえは無視
    Object.assign(world.force, { x: -dead(x) * 9, y: dead(y) * 9, z: -dead(a.z) * 5 });
    last = performance.now();
    if (Math.hypot(x, y) > 6) onUse();
  }
  const start = () => { if (!started) { started = true; addEventListener("devicemotion", onMotion); } };
  if (supported && !needsTap) start();
  return {
    supported, needsTap,
    async ask() {
      try { if ((await DeviceMotionEvent.requestPermission()) === "granted") { start(); return true; } } catch {}
      return false;
    },
    // センサーが止まったら力も止める
    settle(now) { if (started && now - last > 200) Object.assign(world.force, { x: 0, y: 0, z: 0 }); },
  };
}
