// 舞台（カメラ・明かり・お皿）
import * as THREE from "../vendor/three/three.module.min.js";

function studioEnvironment(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#8d8378");
  const panel = (w, h, x, y, z, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.97, 0.92).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(5, 3, -4, 5, 4, 7);
  panel(2, 5, 6, 2.5, 2, 4);
  panel(6, 1.5, 0, 4, -6, 5);
  const gen = new THREE.PMREMGenerator(renderer);
  const tex = gen.fromScene(room, 0.03).texture;
  gen.dispose();
  return tex;
}

function plateGeometry() {
  const p = [[0, 0.02], [1.7, 0.02], [1.95, 0.05], [2.25, 0.17], [2.42, 0.25], [2.47, 0.24], [2.46, 0.2], [2.25, 0.08], [1.9, -0.06], [1.5, -0.1], [0, -0.1]];
  const curve = new THREE.SplineCurve(p.map(([x, y]) => new THREE.Vector2(x, y)));
  const pts = curve.getPoints(60);
  for (const v of pts) v.x = Math.max(0, v.x);
  return new THREE.LatheGeometry(pts.reverse(), 120);
}

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = 0.65;

  const key = new THREE.DirectionalLight("#fff1dc", 2.5);
  key.position.set(-3.2, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  scene.add(key);

  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.3 }));
  table.rotation.x = -Math.PI / 2; table.position.y = -0.1; table.receiveShadow = true;
  scene.add(table);

  const tray = new THREE.Group();
  const plate = new THREE.Mesh(plateGeometry(), new THREE.MeshPhysicalMaterial({
    color: "#fbf3e4", roughness: 0.22, clearcoat: 0.6, side: THREE.DoubleSide }));
  plate.scale.z = 0.66; plate.castShadow = plate.receiveShadow = true;
  tray.add(plate);
  scene.add(tray);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  function frame(aspect, fitWidth = 5.5, fitHeight = 4.4) {
    camera.aspect = aspect;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(fitHeight / (2 * t), fitWidth / (2 * t * aspect));
    camera.position.set(0, 0.7 + dist * 0.27, dist * 0.963);
    camera.lookAt(0, 0.7, 0);
    camera.updateProjectionMatrix();
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    frame(innerWidth / innerHeight);
  }
  resize();
  addEventListener("resize", resize);

  return {
    renderer, scene, camera, tray, resize,
    render: () => renderer.render(scene, camera),
    /** 画面とは別の大きさで1枚だけ描き、キャンバスに写す */
    snapshot(w, h) {
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      frame(w / h, 5.3, 4.9);
      renderer.render(scene, camera);
      const out = document.createElement("canvas");
      out.width = w; out.height = h;
      out.getContext("2d").drawImage(renderer.domElement, 0, 0);
      resize();
      renderer.render(scene, camera);
      return out;
    },
  };
}
