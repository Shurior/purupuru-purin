// プリンの形と変形。同じ式を JS（当たり判定・トッピング）と GLSL（見た目）の両方で使う。
export const HEIGHT = 1.25;
export const BASE_R = 1.0;
export const TOP_R = 0.76;

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** 高さ h (0..1) での半径 */
export const radiusAt = (h) => BASE_R + (TOP_R - BASE_R) * clamp01(h);
/** 高さ h がどれだけ横に流れるか */
export const bendWeight = (h) => Math.pow(clamp01(h), 1.5);
/** つぶれたときの横のふくらみ */
export const bulgeAt = (h, squash) => 1 + 0.55 * squash * Math.sin(Math.PI * clamp01(h) * 0.85);

/** 点 (x,y,z) を変形後の位置にする。s は physics.js のプリン1個ぶんの状態 */
export function deform(x, y, z, s) {
  const h = clamp01(y / HEIGHT), w = bendWeight(h), w2 = Math.sin(h * Math.PI);
  const g = bulgeAt(h, s.squash);
  return [
    x * g + s.bx * w + s.cx * w2,
    y * (1 - s.squash) - (x * s.bx + z * s.bz) * 0.55 * w - (s.bx * s.bx + s.bz * s.bz) * 0.16 * w,
    z * g + s.bz * w + s.cz * w2,
  ];
}

export const DEFORM_GLSL = /* glsl */ `
uniform vec2 uBend; uniform vec2 uWave; uniform float uSquash;
varying vec3 vRest;
vec3 purinDeform(vec3 p) {
  float h = clamp(p.y / ${HEIGHT.toFixed(3)}, 0.0, 1.0);
  float w = pow(h, 1.5), w2 = sin(h * 3.14159265);
  float g = 1.0 + 0.55 * uSquash * sin(3.14159265 * h * 0.85);
  return vec3(
    p.x * g + uBend.x * w + uWave.x * w2,
    p.y * (1.0 - uSquash) - dot(p.xz, uBend) * 0.55 * w - dot(uBend, uBend) * 0.16 * w,
    p.z * g + uBend.y * w + uWave.y * w2);
}
`;
