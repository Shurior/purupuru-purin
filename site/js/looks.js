// 味の一覧。色や固さを変えたいときは、ここだけ直せばよい。
// topping: "cherry" | "bean" | "star"
export const LOOKS = {
  purin: {
    background: "#b93a2f",
    body: "#ffd04f", top: "#6b2a0c", cap: 1,
    roughness: 0.34, clearcoat: 0.55, opacity: 1, glow: 0.3, pitch: 1,
    topping: "cherry",
  },
  coffee: {
    background: "#c8996a",
    body: "#341509", top: "#fff3dc", cap: 0.55,
    roughness: 0.1, clearcoat: 1, opacity: 0.93, glow: 0.3, pitch: 0.8,
    topping: "bean",
  },
  slime: {
    background: "#3a2f63",
    body: "#58d06c", top: "#58d06c", cap: 0,
    roughness: 0.06, clearcoat: 1, opacity: 0.84, glow: 0.45, pitch: 1.35,
    topping: "star",
  },
};
