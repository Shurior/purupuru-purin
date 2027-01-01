// プリン1個の見た目。形はコードで作るので、3Dモデルのファイルは無い。
import * as THREE from "../vendor/three/three.module.min.js";
import { HEIGHT, BASE_R, TOP_R, DEFORM_GLSL, deform } from "./shape.js";

function bodyGeometry() {
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0.95, 0)];
  const corner = 0.13, rows = 30;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, y = 0.03 + t * (HEIGHT - corner - 0.03);
    pts.push(new THREE.Vector2(BASE_R + (TOP_R - BASE_R) * (y / HEIGHT), y));
  }
  const edge = pts[pts.length - 1].x;
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * Math.PI / 2;
    pts.push(new THREE.Vector2(edge - corner + Math.cos(a) * corner, HEIGHT - corner + Math.sin(a) * corner));
  }
  for (const r of [0.5, 0.35, 0.18, 0]) pts.push(new THREE.Vector2(r, HEIGHT));
  return new THREE.LatheGeometry(pts, 88);
}

const FACE_GLSL = /* glsl */ `
uniform vec3 uTop; uniform float uCap, uGlow, uBlink, uOuch, uSeed;
varying vec3 vRest;
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float ink(float d) { float e = fwidth(d) + 1e-4; return 1.0 - smoothstep(-e, e, d); }
float faceInk(vec2 p) {
  vec2 e = vec2(abs(p.x) - 0.25, p.y - 0.66);
  float open = length(e / vec2(0.052, mix(0.075, 0.01, uBlink))) - 1.0;
  open *= mix(0.05, 0.012, uBlink);
  float ouch = min(seg(e, vec2(-0.055, 0.0), vec2(0.055, 0.055)), seg(e, vec2(-0.055, 0.0), vec2(0.055, -0.055))) - 0.015;
  vec2 m = p - vec2(0.0, 0.595);
  float smile = max(abs(length(m) - 0.06) - 0.012, m.y + 0.012);
  float oh = length((p - vec2(0.0, 0.55)) / vec2(0.8, 1.0)) - 0.045;
  return max(ink(mix(open, ouch, step(0.5, uOuch))), ink(mix(smile, oh, step(0.5, uOuch))));
}
`;

function bodyMaterial(uniforms) {
  const m = new THREE.MeshPhysicalMaterial({ clearcoatRoughness: 0.18 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${DEFORM_GLSL}`)
      // 変形後の面の向きは、すぐ隣の2点も変形させて求める
      .replace("#include <beginnormal_vertex>", /* glsl */ `
        vec3 objectNormal = normalize(normal);
        {
          vec3 t = normalize(cross(objectNormal, abs(objectNormal.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
          vec3 b = cross(objectNormal, t);
          vec3 o = purinDeform(position);
          objectNormal = normalize(cross(purinDeform(position + t * 0.01) - o, purinDeform(position + b * 0.01) - o));
        }`)
      .replace("#include <begin_vertex>", "vRest = position; vec3 transformed = purinDeform(position);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${FACE_GLSL}`)
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
        float ang = atan(vRest.z, vRest.x) + uSeed;
        float drip = 0.13 + 0.06 * sin(ang * 3.0) + 0.05 * sin(ang * 5.0 + 1.3) + 0.03 * sin(ang * 9.0 + 0.4);
        float line = ${HEIGHT.toFixed(3)} - (0.06 + drip) * uCap;
        float cap = uCap > 0.0 ? smoothstep(line - 0.008, line + 0.008, vRest.y) : 0.0;
        diffuseColor.rgb = mix(diffuseColor.rgb, uTop, cap);
        float front = step(0.0, vRest.z) * (1.0 - cap);
        float cheek = front * 0.55 * (1.0 - smoothstep(0.03, 0.1, length(vec2(abs(vRest.x) - 0.41, (vRest.y - 0.56) * 1.4))));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.2, 0.13), cheek);
        float face = front * faceInk(vRest.xy);
        diffuseColor.rgb = mix(diffuseColor.rgb, FACE_COLOR, face);
        diffuseColor.a = mix(diffuseColor.a, 1.0, max(face, cap));`)
      // 薄いふちほど光が抜けて明るく見える、やわらかい食べ物らしさ
      .replace("#include <emissivemap_fragment>", /* glsl */ `#include <emissivemap_fragment>
        float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2);
        totalEmissiveRadiance += diffuse * uGlow * (0.35 + 1.6 * rim) * (1.0 - face) * (1.0 - cap);`)
      .replace(/FACE_COLOR/g, "uFace")
      .replace("uniform vec3 uTop;", "uniform vec3 uTop; uniform vec3 uFace;");
  };
  return m;
}

function depthMaterial(uniforms) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${DEFORM_GLSL}`)
      .replace("#include <begin_vertex>", "vRest = position; vec3 transformed = purinDeform(position);");
  };
  return m;
}

// しぼったクリーム。ろくろ形をひねって筋をつける
function creamGeometry() {
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    pts.push(new THREE.Vector2(Math.max(0.001, 0.31 * Math.pow(1 - t, 0.75) * (1 + 0.1 * Math.sin(t * 15))), t * 0.34));
  }
  const g = new THREE.LatheGeometry(pts, 72), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.13 * Math.cos(Math.atan2(z, x) * 7 + y * 11);
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}

const solid = (color, roughness = 0.4, clearcoat = 0) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat });

function createToppings() {
  const cream = new THREE.Mesh(creamGeometry(), solid("#fff6e6", 0.55));

  const cherry = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), solid("#c1121f", 0.12, 1));
  const stemPath = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0.14, 0), new THREE.Vector3(0.02, 0.38, 0), new THREE.Vector3(0.17, 0.52, 0.02));
  cherry.add(ball, new THREE.Mesh(new THREE.TubeGeometry(stemPath, 16, 0.013, 8), solid("#5d6b23", 0.7)));
  cherry.position.y = 0.38;

  const bean = new THREE.Group();
  const half = new THREE.SphereGeometry(0.13, 28, 20);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(half, solid("#4a210e", 0.35, 0.5));
    m.scale.set(0.5, 0.62, 1.15); m.position.x = s * 0.055; bean.add(m);
  }
  bean.position.y = 0.37; bean.rotation.set(0.5, 0.5, 0.15);

  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.11 : 0.22;
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const star = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 5 }),
    solid("#ffd23f", 0.25, 0.8));
  star.position.set(0, 0.2, -0.03); star.rotation.z = 0.12;

  return { cream, cherry, bean, star };
}

export function createPurinView(x, seed) {
  const uniforms = {
    uBend: { value: new THREE.Vector2() }, uWave: { value: new THREE.Vector2() }, uSquash: { value: 0 },
    uTop: { value: new THREE.Color() }, uFace: { value: new THREE.Color() },
    uCap: { value: 1 }, uGlow: { value: 0 }, uBlink: { value: 0 }, uOuch: { value: 0 }, uSeed: { value: seed },
  };
  const group = new THREE.Group();
  group.position.x = x;
  const material = bodyMaterial(uniforms);
  const body = new THREE.Mesh(bodyGeometry(), material);
  body.customDepthMaterial = depthMaterial(uniforms);
  body.castShadow = body.receiveShadow = true;
  body.frustumCulled = false;
  // つまむ場所の判定用。揺れていても掴みやすいよう一回り大きい
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 1.9, 16), new THREE.MeshBasicMaterial({ visible: false }));
  handle.position.y = 0.95;

  const top = new THREE.Group(), parts = createToppings();
  top.add(...Object.values(parts));
  top.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  group.add(body, handle, top);

  let blinkAt = 1.5 + seed;
  return {
    group, handle,
    setLook(look) {
      material.color.set(look.body);
      material.roughness = look.roughness;
      material.clearcoat = look.clearcoat;
      material.opacity = look.opacity;
      if (material.transparent !== look.opacity < 1) { material.transparent = look.opacity < 1; material.needsUpdate = true; }
      uniforms.uTop.value.set(look.top);
      uniforms.uCap.value = look.cap;
      uniforms.uGlow.value = look.glow;
      uniforms.uFace.value.set(look.topping === "bean" ? "#fff3dc" : "#3a1606");
      parts.cream.visible = look.topping !== "star";
      parts.cherry.visible = look.topping === "cherry";
      parts.bean.visible = look.topping === "bean";
      parts.star.visible = look.topping === "star";
    },
    update(s, time, ouch) {
      uniforms.uBend.value.set(s.bx, s.bz);
      uniforms.uWave.value.set(s.cx, s.cz);
      uniforms.uSquash.value = s.squash;
      uniforms.uOuch.value = ouch ? 1 : 0;
      if (time > blinkAt + 0.13) blinkAt = time + 1.8 + Math.random() * 3.2;
      uniforms.uBlink.value = time > blinkAt ? 1 : 0;
      const [tx, ty, tz] = deform(0, HEIGHT, 0, s);
      top.position.set(tx, ty - 0.015, tz);
      top.rotation.set(Math.atan(s.bz * 0.55), 0, -Math.atan(s.bx * 0.55));
    },
  };
}
