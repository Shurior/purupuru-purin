import { createWorld, advance, SPACING } from "./physics.js";
import { createStage } from "./stage.js";
import { createPurinView } from "./purin.js";
import { LOOKS } from "./looks.js";
import { listenPointer, listenKeys, createMotion } from "./input.js";
import { setupShare } from "./share.js";
import * as sound from "./sound.js";
import { t, lang } from "./words.js";

const $ = (id) => document.getElementById(id);
document.documentElement.lang = lang;
document.title = t.title;
for (const el of document.querySelectorAll("[data-t]")) el.textContent = t[el.dataset.t];

function start() {
  const canvas = $("stage"), stage = createStage(canvas), world = createWorld();
  const views = [createPurinView(-SPACING, 0), createPurinView(SPACING, 2.1)];
  stage.tray.add(...views.map((v) => v.group));

  let look;
  function setLook(name) {
    look = LOOKS[name];
    stage.scene.background.set(look.background);
    document.documentElement.style.setProperty("--table", look.background);
    document.querySelector("meta[name=theme-color]").content = look.background;
    for (const v of views) v.setLook(look);
    world.purins.forEach((p, i) => { p.vs += 3.5; p.vx += i ? 1.2 : -1.2; });
  }
  for (const r of document.querySelectorAll("input[name=look]")) {
    r.addEventListener("change", () => setLook(r.value));
    if (r.checked) setLook(r.value);
  }

  const hint = $("hint"), touch = matchMedia("(pointer: coarse)").matches;
  hint.textContent = touch ? t.hintTouch : t.hintMouse;
  const used = () => hint.classList.add("gone");
  listenPointer(canvas, stage, views, world, used);
  listenKeys(world, used);

  const motion = createMotion(world, used), ask = $("motion");
  ask.hidden = !motion.needsTap;
  ask.addEventListener("click", async () => {
    const ok = await motion.ask();
    ask.hidden = true;
    hint.textContent = ok ? t.hintTouch : t.motionNo;
    hint.classList.remove("gone");
  });

  const speaker = $("sound");
  const label = () => {
    speaker.setAttribute("aria-pressed", sound.isOn());
    speaker.title = sound.isOn() ? t.soundOn : t.soundOff;
  };
  label();
  speaker.addEventListener("click", async () => { await sound.toggle(); label(); });
  setupShare(stage, world);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let popIndex = 0, ouchUntil = 0;
  function pop(power) {
    if (calm.matches) return;
    const el = document.createElement("span");
    el.className = "pop";
    el.textContent = t.pops[popIndex++ % t.pops.length];
    el.style.fontSize = `${1.5 + power * 1.7}rem`;
    el.style.left = `${46 + Math.random() * 8}%`;
    el.style.rotate = `${Math.random() * 24 - 12}deg`;
    el.addEventListener("animationend", () => el.remove());
    $("pops").append(el);
    while ($("pops").childElementCount > 4) $("pops").firstChild.remove();
  }

  let before = performance.now();
  function tick(now) {
    const time = now / 1000;
    motion.settle(now);
    advance(world, Math.min(0.1, Math.max(0, (now - before) / 1000)));
    before = now;
    for (const e of world.events.splice(0)) {
      if (e.type === "hit") {
        ouchUntil = time + 0.32;
        sound.hit(e.power, look.pitch);
        pop(e.power);
      } else sound.wobble(e.size, look.pitch);
    }
    $("wobbles").textContent = world.wobbles;
    $("hits").textContent = world.hits;
    stage.tray.position.set(world.tray.x, world.tray.y, 0);
    views.forEach((v, i) => v.update(world.purins[i], time, time < ouchUntil));
    stage.render();
  }
  stage.renderer.setAnimationLoop(tick);
  if (new URLSearchParams(location.search).has("debug")) window.purin = { world, stage };
}

try { start(); } catch (err) {
  console.error(err);
  document.body.classList.add("broken");
  $("hint").textContent = t.noGl;
}
