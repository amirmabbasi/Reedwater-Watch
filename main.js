let THREE;
try {
  THREE = await import('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js');
} catch (primaryError) {
  try {
    THREE = await import('https://unpkg.com/three@0.169.0/build/three.module.js');
  } catch (fallbackError) {
    const screen = document.querySelector('#loading');
    if (screen) {
      screen.innerHTML = '<div class="loading-mark">✦</div><div style="font-family:monospace;letter-spacing:.08em;text-align:center;line-height:2;color:#d7b98d">3D ENGINE COULD NOT LOAD<br><span style="font-size:10px;color:#92958c">Check your connection to jsDelivr or unpkg, then reload.</span></div>';
    }
    throw fallbackError;
  }
}

// Reedwater Watch — a standalone browser prototype with a real 3D scene
// rendered through a custom character-cell ASCII pass.

const canvas = document.querySelector('#game-canvas');
const loading = document.querySelector('#loading');
const startScreen = document.querySelector('#start-screen');
const pauseScreen = document.querySelector('#pause-screen');
const atlasScreen = document.querySelector('#atlas-screen');
const completeScreen = document.querySelector('#complete-screen');
const promptEl = document.querySelector('#prompt');
const toastEl = document.querySelector('#toast');
const fireCountEl = document.querySelector('#fire-count');
const objectiveNoteEl = document.querySelector('#objective-note');
const healthValueEl = document.querySelector('#health-value');
const healthFillEl = document.querySelector('#health-fill');
const dashStatusEl = document.querySelector('#dash-status');
const fireGemEls = [...document.querySelectorAll('.fire-gem')];

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080e15);
scene.fog = new THREE.FogExp2(0x101923, 0.0145);

const camera = new THREE.PerspectiveCamera(57, 16 / 9, 0.1, 150);
camera.position.set(0, 4.8, 9.5);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  powerPreference: 'low-power',
  stencil: false,
  depth: true,
});
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.setClearColor(0x080e15, 1);

const ambient = new THREE.HemisphereLight(0x9eabc0, 0x1a241f, 1.28);
scene.add(ambient);
const moon = new THREE.DirectionalLight(0x9aa9c4, 1.45);
moon.position.set(-14, 24, 15);
scene.add(moon);
const rimLight = new THREE.DirectionalLight(0x536d78, 0.72);
rimLight.position.set(14, 11, -22);
scene.add(rimLight);

const mats = {
  bark: new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 1, flatShading: true }),
  barkLight: new THREE.MeshStandardMaterial({ color: 0x554435, roughness: 1, flatShading: true }),
  leafA: new THREE.MeshStandardMaterial({ color: 0x263e35, roughness: 1, flatShading: true }),
  leafB: new THREE.MeshStandardMaterial({ color: 0x31483b, roughness: 1, flatShading: true }),
  leafC: new THREE.MeshStandardMaterial({ color: 0x1b302c, roughness: 1, flatShading: true }),
  stone: new THREE.MeshStandardMaterial({ color: 0x51534d, roughness: 1, flatShading: true }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x303a38, roughness: 1, flatShading: true }),
  plank: new THREE.MeshStandardMaterial({ color: 0x574636, roughness: 1, flatShading: true }),
  plankAlt: new THREE.MeshStandardMaterial({ color: 0x453b31, roughness: 1, flatShading: true }),
  roof: new THREE.MeshStandardMaterial({ color: 0x282d2c, roughness: 1, flatShading: true }),
  wall: new THREE.MeshStandardMaterial({ color: 0x635140, roughness: 1, flatShading: true }),
  darkCloth: new THREE.MeshStandardMaterial({ color: 0x22272b, roughness: 0.95, flatShading: true }),
  robe: new THREE.MeshStandardMaterial({ color: 0x343b3c, roughness: 0.92, flatShading: true }),
  armor: new THREE.MeshStandardMaterial({ color: 0x59605d, roughness: 0.75, metalness: 0.28, flatShading: true }),
  leather: new THREE.MeshStandardMaterial({ color: 0x4c3025, roughness: 1, flatShading: true }),
  metal: new THREE.MeshStandardMaterial({ color: 0x9b9e91, roughness: 0.48, metalness: 0.62, flatShading: true }),
  water: new THREE.MeshStandardMaterial({ color: 0x18333b, roughness: 0.28, metalness: 0.12, flatShading: true }),
  fire: new THREE.MeshStandardMaterial({ color: 0xff8a36, emissive: 0xff4a14, emissiveIntensity: 2.8, roughness: 0.35 }),
  fireCore: new THREE.MeshStandardMaterial({ color: 0xffd18a, emissive: 0xff9a35, emissiveIntensity: 4.0, roughness: 0.3 }),
  shade: new THREE.MeshStandardMaterial({ color: 0x171d24, emissive: 0x14202a, emissiveIntensity: 0.45, roughness: 1, flatShading: true }),
  eye: new THREE.MeshStandardMaterial({ color: 0xff8953, emissive: 0xff3d18, emissiveIntensity: 3.2 }),
};

const world = new THREE.Group();
scene.add(world);

function terrainHeight(x, z) {
  return 0.12 * Math.sin(x * 0.22 + z * 0.09) * Math.cos(z * 0.18)
    + 0.075 * Math.sin(z * 0.42 + x * 0.1)
    + 0.045 * Math.cos(x * 0.5 - z * 0.12);
}

function surfaceHeight(x, z) {
  if (Math.abs(x) < 2.7 && z < -6.2 && z > -23.2) return 0.82;
  return terrainHeight(x, z);
}

function addMesh(parent, geometry, material, position, scale = null, rotation = null, cast = true, receive = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

// Uneven, vertex-coloured ground gives the renderer real depth and light variation.
function buildTerrain() {
  const width = 100;
  const depth = 112;
  const segX = 120;
  const segZ = 132;
  const positions = [];
  const colors = [];
  const indices = [];
  const cLow = new THREE.Color(0x1d2b27);
  const cMid = new THREE.Color(0x344337);
  const cHigh = new THREE.Color(0x45513f);
  for (let iz = 0; iz <= segZ; iz++) {
    const z = 29 - (iz / segZ) * depth;
    for (let ix = 0; ix <= segX; ix++) {
      const x = -width / 2 + (ix / segX) * width;
      const y = terrainHeight(x, z);
      positions.push(x, y - 0.06, z);
      const n = Math.sin(x * 0.37 + z * 0.22) * 0.5 + Math.cos(z * 0.4 - x * 0.18) * 0.3;
      const t = THREE.MathUtils.clamp((n + 0.9) / 1.8, 0, 1);
      const color = cLow.clone().lerp(cMid, t).lerp(cHigh, Math.max(0, y + 0.04) * 0.22);
      colors.push(color.r, color.g, color.b);
      if (ix < segX && iz < segZ) {
        const a = iz * (segX + 1) + ix;
        const b = a + 1;
        const c = a + segX + 1;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  const ground = new THREE.Mesh(geo, mat);
  ground.receiveShadow = true;
  world.add(ground);
}
buildTerrain();

// A wide river plane with animated vertex ripples. The ASCII pass samples it like any other 3D surface.
const riverGeo = new THREE.PlaneGeometry(104, 14, 104, 24);
riverGeo.rotateX(-Math.PI / 2);
const river = new THREE.Mesh(riverGeo, mats.water);
river.position.set(0, 0.055, -15);
river.receiveShadow = true;
world.add(river);
const riverBase = riverGeo.attributes.position.array.slice();

// Small pebbles and bank stones.
for (let i = 0; i < 145; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const x = (Math.random() * 48 - 24);
  const z = -15 + side * (7.4 + Math.random() * 2.3);
  const s = 0.18 + Math.random() * 0.48;
  const stone = addMesh(world, new THREE.DodecahedronGeometry(1, 0), i % 3 ? mats.stoneDark : mats.stone,
    [x, terrainHeight(x, z) + s * 0.14, z], [s * 1.3, s * 0.55, s], [Math.random(), Math.random() * 3, Math.random()], false, true);
}

// Ferry bridge, plank by plank, with rails and hand-cut posts.
const bridge = new THREE.Group();
world.add(bridge);
for (let i = 0; i < 39; i++) {
  const z = -23 + i * 0.43;
  const plank = addMesh(bridge, new THREE.BoxGeometry(5.5, 0.18, 0.38), i % 4 === 0 ? mats.plankAlt : mats.plank,
    [0, 0.73 + Math.sin(i * 0.65) * 0.025, z], null, [0, (Math.random() - 0.5) * 0.015, 0], true, true);
  plank.castShadow = true;
}
for (const x of [-2.95, 2.95]) {
  addMesh(bridge, new THREE.BoxGeometry(0.22, 0.22, 17.2), mats.bark, [x, 0.82, -14.6], null, null, true, true);
  for (let i = 0; i < 9; i++) {
    const z = -22.6 + i * 2;
    addMesh(bridge, new THREE.CylinderGeometry(0.12, 0.16, 1.1, 6), mats.barkLight, [x, 1.34, z], null, null, true, true);
  }
}
for (const z of [-21.8, -16.5, -11.2, -6.8]) {
  addMesh(bridge, new THREE.BoxGeometry(6.1, 0.2, 0.23), mats.bark, [0, 0.78, z], null, null, true, true);
}

// A deterministic pseudo-random field keeps the forest layout repeatable.
let seed = 49173;
function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

function buildForest() {
  const trunkGeo = new THREE.CylinderGeometry(0.17, 0.38, 1, 6);
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  const crownSmallGeo = new THREE.IcosahedronGeometry(0.72, 1);
  const maxTrees = 115;
  const trunks = new THREE.InstancedMesh(trunkGeo, mats.bark, maxTrees);
  const crownsA = new THREE.InstancedMesh(crownGeo, mats.leafA, maxTrees);
  const crownsB = new THREE.InstancedMesh(crownSmallGeo, mats.leafB, maxTrees * 2);
  const crownsC = new THREE.InstancedMesh(crownSmallGeo, mats.leafC, maxTrees * 2);
  const dummy = new THREE.Object3D();
  let t = 0, a = 0, b = 0, c = 0;
  for (let i = 0; i < maxTrees; i++) {
    let x = (rand() * 2 - 1) * 42;
    let z = 22 - rand() * 63;
    if (Math.abs(x) < 7.5 && z > -26 && z < 22) x += x < 0 ? -8 : 8;
    if (Math.abs(x) < 5.2 && z < -7 && z > -23) x += x < 0 ? -7 : 7;
    const h = 4.2 + rand() * 4.7;
    const r = 1.6 + rand() * 1.8;
    const y = terrainHeight(x, z);
    dummy.position.set(x, y + h * 0.47, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(0.8 + rand() * 0.5, h, 0.8 + rand() * 0.5);
    dummy.updateMatrix(); trunks.setMatrixAt(t++, dummy.matrix);
    dummy.position.set(x, y + h * 0.92, z);
    dummy.rotation.set(rand() * 0.15, rand() * Math.PI * 2, rand() * 0.12);
    dummy.scale.set(r * 1.25, r * 1.3, r * 1.15);
    dummy.updateMatrix(); crownsA.setMatrixAt(a++, dummy.matrix);
    for (let k = 0; k < 2; k++) {
      const angle = rand() * Math.PI * 2;
      const spread = r * (0.45 + rand() * 0.36);
      dummy.position.set(x + Math.cos(angle) * spread, y + h * (0.77 + rand() * 0.12), z + Math.sin(angle) * spread);
      dummy.rotation.set(rand() * 0.3, rand() * Math.PI * 2, rand() * 0.3);
      dummy.scale.set(r * (0.55 + rand() * 0.22), r * (0.62 + rand() * 0.2), r * (0.56 + rand() * 0.22));
      dummy.updateMatrix();
      if (k === 0) crownsB.setMatrixAt(b++, dummy.matrix); else crownsC.setMatrixAt(c++, dummy.matrix);
    }
  }
  trunks.count = t; crownsA.count = a; crownsB.count = b; crownsC.count = c;
  trunks.instanceMatrix.needsUpdate = true; crownsA.instanceMatrix.needsUpdate = true;
  crownsB.instanceMatrix.needsUpdate = true; crownsC.instanceMatrix.needsUpdate = true;
  trunks.castShadow = true; crownsA.castShadow = true;
  world.add(trunks, crownsA, crownsB, crownsC);

  // Fern-like clusters along the forest floor.
  const grassGeo = new THREE.ConeGeometry(0.13, 0.62, 4);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x43513d, roughness: 1, flatShading: true });
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, 620);
  let gi = 0;
  for (let i = 0; i < 620; i++) {
    const x = (rand() * 2 - 1) * 38;
    const z = 23 - rand() * 60;
    if (Math.abs(x) < 5.5 && z > -25 && z < 21) continue;
    const h = 0.55 + rand() * 1.1;
    dummy.position.set(x, terrainHeight(x, z) + h * 0.35, z);
    dummy.rotation.set((rand() - 0.5) * 0.5, rand() * Math.PI * 2, (rand() - 0.5) * 0.5);
    dummy.scale.set(0.5 + rand() * 0.7, h, 0.5 + rand() * 0.7);
    dummy.updateMatrix(); grass.setMatrixAt(gi++, dummy.matrix);
  }
  grass.count = gi; grass.instanceMatrix.needsUpdate = true; world.add(grass);
}
buildForest();

function addCabin(x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, terrainHeight(x, z), z);
  g.scale.setScalar(scale);
  world.add(g);
  addMesh(g, new THREE.BoxGeometry(5.2, 3.3, 4.6), mats.wall, [0, 1.65, 0], null, null, true, true);
  addMesh(g, new THREE.BoxGeometry(5.5, 0.25, 4.9), mats.bark, [0, 3.23, 0], null, null, true, true);
  const roofGeo = new THREE.ConeGeometry(4.0, 2.6, 4);
  addMesh(g, roofGeo, mats.roof, [0, 4.45, 0], [1, 0.78, 0.8], [0, Math.PI / 4, 0], true, true);
  addMesh(g, new THREE.BoxGeometry(1.15, 2.35, 0.18), mats.darkCloth, [0, 1.15, 2.37], null, null, false, false);
  addMesh(g, new THREE.BoxGeometry(0.14, 2.5, 0.14), mats.barkLight, [-2.1, 1.25, 2.28], null, null, true, true);
  addMesh(g, new THREE.BoxGeometry(0.14, 2.5, 0.14), mats.barkLight, [2.1, 1.25, 2.28], null, null, true, true);
  const windowGlow = new THREE.MeshStandardMaterial({ color: 0xb86a38, emissive: 0x8c3f1e, emissiveIntensity: 1.1 });
  addMesh(g, new THREE.BoxGeometry(0.75, 0.8, 0.08), windowGlow, [-1.6, 1.9, 2.34], null, null, false, false);
  addMesh(g, new THREE.BoxGeometry(0.75, 0.8, 0.08), windowGlow, [1.6, 1.9, 2.34], null, null, false, false);
  return g;
}
addCabin(15.5, -2.5, 0.9);
addCabin(-15.8, -29, 0.78);

// Broken fence and signposts make the ferry approach feel inhabited.
for (let i = 0; i < 8; i++) {
  const z = 11 - i * 1.75;
  const x = i % 2 === 0 ? -6.5 : 6.8;
  addMesh(world, new THREE.CylinderGeometry(0.09, 0.13, 1.45, 5), mats.bark, [x, terrainHeight(x, z) + 0.72, z], null, [0, 0, (rand() - 0.5) * 0.12], true, true);
}
const sign = new THREE.Group();
sign.position.set(-5.3, terrainHeight(-5.3, 4), 4);
world.add(sign);
addMesh(sign, new THREE.CylinderGeometry(0.12, 0.16, 2.8, 6), mats.bark, [0, 1.3, 0]);
addMesh(sign, new THREE.BoxGeometry(2.2, 0.78, 0.16), mats.plank, [0, 2.05, 0]);
addMesh(sign, new THREE.BoxGeometry(0.08, 0.46, 0.04), mats.roof, [-0.65, 2.05, 0.1]);

// Lanterns along the bridge. They add small, warm pools of light.
const lanternLights = [];
function addLantern(x, z, y = 2.3) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  world.add(g);
  addMesh(g, new THREE.CylinderGeometry(0.055, 0.07, 1.45, 5), mats.bark, [0, -0.75, 0]);
  addMesh(g, new THREE.BoxGeometry(0.48, 0.65, 0.42), mats.barkLight, [0, 0.2, 0]);
  const pane = new THREE.MeshStandardMaterial({ color: 0xf3bd73, emissive: 0xff8a39, emissiveIntensity: 2.4, transparent: true, opacity: 0.8 });
  addMesh(g, new THREE.BoxGeometry(0.3, 0.44, 0.29), pane, [0, 0.2, 0]);
  const light = new THREE.PointLight(0xff9a4f, 1.65, 9, 2);
  light.position.set(0, 0.2, 0); g.add(light); lanternLights.push(light);
}
addLantern(-2.2, -22.1, 2.35); addLantern(2.2, -7.0, 2.4); addLantern(2.2, -19.0, 2.2);

function createFire(x, z, index) {
  const g = new THREE.Group();
  g.position.set(x, surfaceHeight(x, z), z);
  world.add(g);
  // Rough ring of stones.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = 0.82 + (i % 3) * 0.05;
    const s = 0.32 + (i % 2) * 0.12;
    addMesh(g, new THREE.DodecahedronGeometry(1, 0), mats.stone, [Math.cos(a) * r, 0.18, Math.sin(a) * r], [s * 1.15, s * 0.72, s], [rand(), rand() * 3, rand()], true, true);
  }
  addMesh(g, new THREE.CylinderGeometry(0.12, 0.16, 1.55, 5), mats.bark, [-0.18, 0.35, 0], null, [0, 0, Math.PI / 2], true, true);
  addMesh(g, new THREE.CylinderGeometry(0.12, 0.16, 1.5, 5), mats.barkLight, [0.18, 0.39, 0], null, [Math.PI / 2, 0, Math.PI / 2], true, true);
  const flameGroup = new THREE.Group();
  flameGroup.position.y = 0.55;
  g.add(flameGroup);
  const flame1 = addMesh(flameGroup, new THREE.ConeGeometry(0.38, 1.2, 6), mats.fire, [0, 0.62, 0], null, [0, 0, 0], false, false);
  const flame2 = addMesh(flameGroup, new THREE.ConeGeometry(0.22, 0.82, 5), mats.fireCore, [0.03, 0.48, 0.02], null, [0, 0.7, 0], false, false);
  flameGroup.visible = false;
  const light = new THREE.PointLight(0xff722e, 0, 13, 2);
  light.position.set(0, 1.2, 0); g.add(light);
  const marker = addMesh(g, new THREE.TorusGeometry(1.25, 0.025, 5, 48), new THREE.MeshBasicMaterial({ color: 0xd59a5b, transparent: true, opacity: 0.43 }), [0, 0.05, 0], [1, 1, 1], [Math.PI / 2, 0, 0], false, false);
  return { group: g, flameGroup, flame1, flame2, light, marker, x, z, index, lit: false, phase: rand() * 10 };
}
const fires = [
  createFire(-8.8, -3.2, 0),
  createFire(9.4, -26.0, 1),
  createFire(-9.0, -40.0, 2),
];

// Gatehouse bell is the final return point after the fires are lit.
const gate = new THREE.Group();
gate.position.set(0, terrainHeight(0, 18), 18);
world.add(gate);
addMesh(gate, new THREE.CylinderGeometry(0.16, 0.22, 3.2, 7), mats.bark, [0, 1.55, 0]);
addMesh(gate, new THREE.BoxGeometry(2.8, 0.18, 0.2), mats.barkLight, [0, 3.05, 0]);
addMesh(gate, new THREE.TorusGeometry(0.65, 0.12, 7, 16), mats.metal, [0, 2.55, 0.18], null, [Math.PI / 2, 0, 0]);
addMesh(gate, new THREE.CylinderGeometry(0.12, 0.1, 0.7, 7), mats.metal, [0, 2.15, 0.18]);

// Main swordsman, built from 3D parts rather than a flat sprite.
const player = new THREE.Group();
scene.add(player);
const avatar = new THREE.Group();
player.add(avatar);
const torso = addMesh(avatar, new THREE.BoxGeometry(0.7, 0.75, 0.42), mats.armor, [0, 1.55, 0]);
const robe = addMesh(avatar, new THREE.CylinderGeometry(0.36, 0.62, 1.3, 7, 1, false), mats.robe, [0, 0.79, 0]);
const chestWrap = addMesh(avatar, new THREE.BoxGeometry(0.74, 0.15, 0.45), mats.leather, [0, 1.62, -0.01], null, [0, 0, -0.12]);
const collar = addMesh(avatar, new THREE.BoxGeometry(0.46, 0.18, 0.44), mats.darkCloth, [0, 1.99, 0]);
const head = addMesh(avatar, new THREE.SphereGeometry(0.24, 9, 7), mats.leather, [0, 2.12, 0]);
const helmet = addMesh(avatar, new THREE.ConeGeometry(0.39, 0.42, 6), mats.armor, [0, 2.4, -0.015], [1.18, 0.68, 1], [0, Math.PI / 6, 0]);
addMesh(avatar, new THREE.BoxGeometry(0.68, 0.12, 0.48), mats.armor, [0, 2.22, 0]);
const faceGuard = addMesh(avatar, new THREE.BoxGeometry(0.38, 0.18, 0.12), mats.darkCloth, [0, 2.05, -0.21]);
const shoulderL = addMesh(avatar, new THREE.IcosahedronGeometry(0.28, 0), mats.armor, [-0.48, 1.78, 0], [1.25, 0.7, 1]);
const shoulderR = addMesh(avatar, new THREE.IcosahedronGeometry(0.28, 0), mats.armor, [0.48, 1.78, 0], [1.25, 0.7, 1]);
const armL = addMesh(avatar, new THREE.CylinderGeometry(0.095, 0.13, 0.73, 6), mats.darkCloth, [-0.52, 1.32, 0.02], null, [0, 0, -0.25]);
const armR = addMesh(avatar, new THREE.CylinderGeometry(0.095, 0.13, 0.73, 6), mats.darkCloth, [0.52, 1.32, -0.03], null, [0, 0, 0.22]);
const legL = addMesh(avatar, new THREE.CylinderGeometry(0.13, 0.16, 0.65, 6), mats.darkCloth, [-0.22, 0.27, 0]);
const legR = addMesh(avatar, new THREE.CylinderGeometry(0.13, 0.16, 0.65, 6), mats.darkCloth, [0.22, 0.27, 0]);
addMesh(avatar, new THREE.BoxGeometry(0.3, 0.15, 0.48), mats.leather, [-0.22, -0.03, -0.02]);
addMesh(avatar, new THREE.BoxGeometry(0.3, 0.15, 0.48), mats.leather, [0.22, -0.03, -0.02]);
const swordPivot = new THREE.Group();
swordPivot.position.set(0.59, 1.4, -0.02);
avatar.add(swordPivot);
addMesh(swordPivot, new THREE.BoxGeometry(0.11, 0.22, 0.14), mats.leather, [0, -0.05, 0]);
addMesh(swordPivot, new THREE.BoxGeometry(0.36, 0.075, 0.13), mats.metal, [0, 0.08, 0], null, [0, 0, 0.08]);
const blade = addMesh(swordPivot, new THREE.BoxGeometry(0.095, 1.22, 0.055), mats.metal, [0.02, 0.72, 0], null, [0, 0, -0.07]);
const bladeTip = addMesh(swordPivot, new THREE.ConeGeometry(0.07, 0.23, 4), mats.metal, [0.02, 1.43, 0], [1, 1, 0.5], [0, 0, 0]);
addMesh(swordPivot, new THREE.CylinderGeometry(0.05, 0.055, 0.38, 6), mats.leather, [0, -0.25, 0], null, [0, 0, 0]);
const swordGlow = new THREE.PointLight(0x9eb7c6, 0.12, 2.4, 2);
swordGlow.position.set(0.02, 0.7, 0); swordPivot.add(swordGlow);
const shadowDisc = addMesh(player, new THREE.CircleGeometry(0.63, 18), new THREE.MeshBasicMaterial({ color: 0x05080a, transparent: true, opacity: 0.45, depthWrite: false }), [0, 0.035, 0], [1, 0.48, 1], [-Math.PI / 2, 0, 0], false, false);

const playerState = {
  health: 3,
  maxHealth: 3,
  velocityY: 0,
  grounded: true,
  jumpTime: 0,
  dashTime: 0,
  dashCooldown: 0,
  attackTime: 0,
  attackCooldown: 0,
  invulnerable: 0,
  moving: false,
  walkClock: 0,
  hitFlash: 0,
};
player.position.set(0, surfaceHeight(0, 13), 13);

// Floating shades are intentionally simple, readable silhouettes in the same 3D space.
const enemies = [];
function spawnShade(x, z) {
  const g = new THREE.Group();
  g.position.set(x, surfaceHeight(x, z) + 0.35, z);
  world.add(g);
  addMesh(g, new THREE.ConeGeometry(0.55, 1.55, 7), mats.shade, [0, 0.58, 0], [1, 1.1, 1], [0, 0.2, 0], false, false);
  addMesh(g, new THREE.SphereGeometry(0.34, 8, 6), mats.shade, [0, 1.25, -0.02], null, null, false, false);
  addMesh(g, new THREE.BoxGeometry(0.49, 0.14, 0.08), mats.darkCloth, [0, 1.18, -0.3], null, [0, 0, 0], false, false);
  addMesh(g, new THREE.SphereGeometry(0.045, 6, 5), mats.eye, [-0.11, 1.26, -0.31], null, null, false, false);
  addMesh(g, new THREE.SphereGeometry(0.045, 6, 5), mats.eye, [0.11, 1.26, -0.31], null, null, false, false);
  const aura = new THREE.PointLight(0x3c6170, 0.7, 4, 2);
  aura.position.y = 0.9; g.add(aura);
  enemies.push({ group: g, hp: 2, alive: true, phase: rand() * 9, attackWait: 0.8 + rand() * 0.8, aura });
}

// A compact particle field: drifting motes and warm embers near the fires.
const particleCount = 180;
const particlePositions = new Float32Array(particleCount * 3);
const particleColors = new Float32Array(particleCount * 3);
const particles = [];
for (let i = 0; i < particleCount; i++) {
  const fire = fires[i % fires.length];
  const nearFire = i < 105;
  const x = nearFire ? fire.x + (rand() - 0.5) * 3.2 : (rand() - 0.5) * 52;
  const z = nearFire ? fire.z + (rand() - 0.5) * 3.2 : 25 - rand() * 60;
  const y = 0.25 + rand() * (nearFire ? 3.2 : 2.8);
  particlePositions[i * 3] = x; particlePositions[i * 3 + 1] = y; particlePositions[i * 3 + 2] = z;
  const warm = nearFire ? [1, 0.42 + rand() * 0.25, 0.18] : [0.38, 0.52, 0.52];
  particleColors.set(warm, i * 3);
  particles.push({ x, y, z, baseX: x, baseY: y, baseZ: z, speed: 0.25 + rand() * 0.75, phase: rand() * 8, nearFire });
}
const particleGeo = new THREE.BufferGeometry();
particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
particleGeo.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
const particlePoints = new THREE.Points(particleGeo, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, sizeAttenuation: true }));
world.add(particlePoints);

// ASCII glyph atlas. A single tiny cell texture is sampled over each 3D-rendered pixel.
const glyphs = ' .,:;!+*?%S#@';
const glyphCanvas = document.createElement('canvas');
const glyphW = 20, glyphH = 28;
glyphCanvas.width = glyphW * glyphs.length;
glyphCanvas.height = glyphH;
const glyphCtx = glyphCanvas.getContext('2d');
glyphCtx.fillStyle = '#000'; glyphCtx.fillRect(0, 0, glyphCanvas.width, glyphCanvas.height);
glyphCtx.font = 'bold 22px "Courier New", monospace';
glyphCtx.textAlign = 'center'; glyphCtx.textBaseline = 'middle'; glyphCtx.fillStyle = '#fff';
for (let i = 0; i < glyphs.length; i++) glyphCtx.fillText(glyphs[i], i * glyphW + glyphW / 2, glyphH / 2 + 1);
const glyphTexture = new THREE.CanvasTexture(glyphCanvas);
glyphTexture.magFilter = THREE.LinearFilter;
glyphTexture.minFilter = THREE.LinearFilter;
glyphTexture.generateMipmaps = false;

const renderTarget = new THREE.WebGLRenderTarget(160, 90, {
  minFilter: THREE.NearestFilter,
  magFilter: THREE.NearestFilter,
  format: THREE.RGBAFormat,
  depthBuffer: true,
  stencilBuffer: false,
});
renderTarget.texture.generateMipmaps = false;

const postScene = new THREE.Scene();
const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMaterial = new THREE.ShaderMaterial({
  uniforms: {
    tScene: { value: renderTarget.texture },
    tGlyphs: { value: glyphTexture },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uGrid: { value: new THREE.Vector2(160, 90) },
    uGlyphCount: { value: glyphs.length },
    uTime: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tScene;
    uniform sampler2D tGlyphs;
    uniform vec2 uResolution;
    uniform vec2 uGrid;
    uniform float uGlyphCount;
    uniform float uTime;
    void main() {
      vec2 cellSize = uResolution / uGrid;
      vec2 cell = floor(gl_FragCoord.xy / cellSize);
      cell = clamp(cell, vec2(0.0), uGrid - vec2(1.0));
      vec2 local = fract(gl_FragCoord.xy / cellSize);
      vec2 sampleUV = (cell + vec2(0.5)) / uGrid;
      vec3 src = texture2D(tScene, sampleUV).rgb;
      float lum = dot(src, vec3(0.2126, 0.7152, 0.0722));
      float mapped = clamp((lum - 0.012) / 0.82, 0.0, 1.0);
      mapped = pow(mapped, 0.86);
      float glyphIndex = floor(mapped * (uGlyphCount - 1.0) + 0.5);
      vec2 glyphUV = vec2((glyphIndex + local.x) / uGlyphCount, local.y);
      float ink = texture2D(tGlyphs, glyphUV).r;
      ink = smoothstep(0.12, 0.57, ink);
      vec3 col = src * 1.55;
      col = floor(col * 8.0 + 0.5) / 8.0;
      col = clamp(col, 0.0, 1.0);
      vec3 bg = vec3(0.006, 0.011, 0.016);
      float vignette = smoothstep(1.32, 0.24, length((vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0)));
      vec3 finalColor = mix(bg, col, ink) * (0.73 + 0.27 * vignette);
      finalColor = pow(max(finalColor, vec3(0.0)), vec3(1.0 / 2.2));
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `,
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
});
const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMaterial);
postScene.add(postQuad);

let gridW = 160, gridH = 90;
function resize() {
  const w = Math.max(320, window.innerWidth);
  const h = Math.max(240, window.innerHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // A deliberately modest grid keeps older laptops responsive.
  const cellW = 8.5, cellH = 12.5;
  gridW = Math.max(92, Math.min(205, Math.floor(w / cellW)));
  gridH = Math.max(48, Math.min(118, Math.floor(h / cellH)));
  renderTarget.setSize(gridW, gridH);
  postMaterial.uniforms.uResolution.value.set(w, h);
  postMaterial.uniforms.uGrid.value.set(gridW, gridH);
}
window.addEventListener('resize', resize);
resize();

const keys = new Set();
let started = false;
let paused = false;
let atlasOpen = false;
let camYaw = 0;
let camPitch = 0.16;
let cameraDistance = 7.4;
let mouseDownRight = false;
let previousPointer = null;
let lastClick = 0;
let doubleTapAttack = false;
let toastTimer = 0;
let gameClock = 0;
let lastFrame = performance.now();
let fpsClock = 0, fpsFrames = 0, currentFps = 60;
let soundEnabled = false;

function showToast(message, duration = 1800) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  toastTimer = duration;
}

function updateHUD() {
  const lit = fires.filter(f => f.lit).length;
  fireCountEl.textContent = `${lit} / 3 lit`;
  fireGemEls.forEach((el, i) => el.classList.toggle('lit', fires[i].lit));
  healthValueEl.textContent = '◆ '.repeat(playerState.health).trim() + (playerState.health < 3 ? ' ' + '◇ '.repeat(3 - playerState.health).trim() : '');
  healthFillEl.style.width = `${(playerState.health / playerState.maxHealth) * 100}%`;
  dashStatusEl.textContent = playerState.dashCooldown <= 0 ? 'READY' : 'RECOVERING';
  dashStatusEl.style.color = playerState.dashCooldown <= 0 ? '#b8c5a5' : '#9d8b72';
  if (lit < 3) objectiveNoteEl.textContent = lit === 0 ? 'The river swallowed the last of the light.' : `${3 - lit} watchfire${lit === 2 ? '' : 's'} still wait in the dark.`;
  else objectiveNoteEl.textContent = 'All flames are awake. Return to the gatehouse.';
}

function nearestInteractable() {
  let best = null;
  let bestD = Infinity;
  for (const fire of fires) {
    if (fire.lit) continue;
    const d = Math.hypot(player.position.x - fire.x, player.position.z - fire.z);
    if (d < bestD) { bestD = d; best = { type: 'fire', ref: fire, d }; }
  }
  const gateD = Math.hypot(player.position.x, player.position.z - 18);
  if (fires.every(f => f.lit) && gateD < bestD) { best = { type: 'gate', ref: gate, d: gateD }; bestD = gateD; }
  return bestD < 3.6 ? best : null;
}

function interact() {
  const target = nearestInteractable();
  if (!target) { showToast('Nothing close enough to use.'); return; }
  if (target.type === 'fire') {
    const fire = target.ref;
    fire.lit = true;
    fire.flameGroup.visible = true;
    fire.light.intensity = 3.0;
    fire.marker.material.color.setHex(0xffa45f);
    fire.marker.material.opacity = 0.78;
    spawnShade(fire.x + (fire.index % 2 ? -1.7 : 1.7), fire.z + 1.1);
    showToast(['THE FIRST FLAME REMEMBERS', 'A SECOND LIGHT RETURNS', 'THE LAST WATCHFIRE WAKES'][fire.index], 2200);
    updateHUD();
    if (fires.every(f => f.lit)) {
      objectiveNoteEl.textContent = 'The gatehouse bell waits on the north path.';
      showToast('THE ROAD IS LIT. RETURN TO THE GATEHOUSE.', 2600);
    }
  } else {
    completeScreen.classList.add('visible');
    paused = true;
  }
}

function doJump() {
  if (!started || paused || !playerState.grounded) return;
  playerState.velocityY = 6.8;
  playerState.grounded = false;
  playerState.jumpTime = 0.42;
  showToast('');
}
function doDash() {
  if (!started || paused || playerState.dashCooldown > 0) return;
  playerState.dashTime = 0.24;
  playerState.dashCooldown = 1.45;
  playerState.invulnerable = Math.max(playerState.invulnerable, 0.3);
  dashStatusEl.textContent = 'RECOVERING';
}
function doAttack(isLunge = false) {
  if (!started || paused || playerState.attackCooldown > 0) return;
  playerState.attackTime = isLunge ? 0.38 : 0.28;
  playerState.attackCooldown = 0.34;
  if (isLunge) playerState.dashTime = Math.max(playerState.dashTime, 0.12);
  let hit = false;
  const forward = new THREE.Vector3(-Math.sin(player.rotation.y), 0, -Math.cos(player.rotation.y));
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const to = new THREE.Vector3().subVectors(enemy.group.position, player.position);
    const dist = to.length();
    to.y = 0; to.normalize();
    const inFront = forward.dot(to) > (isLunge ? -0.1 : 0.18);
    if (dist < (isLunge ? 4.2 : 3.25) && inFront) {
      enemy.hp -= 1;
      hit = true;
      enemy.group.position.add(forward.clone().multiplyScalar(0.7));
      enemy.group.scale.multiplyScalar(0.96);
      if (enemy.hp <= 0) {
        enemy.alive = false;
        world.remove(enemy.group);
        showToast('THE SHADE DISSOLVES', 1000);
      } else {
        showToast('A CLEAN CUT', 650);
      }
    }
  }
  if (!hit) { /* A quiet swing is still responsive; no message needed. */ }
}

function damagePlayer() {
  if (playerState.invulnerable > 0 || playerState.health <= 0) return;
  playerState.health -= 1;
  playerState.invulnerable = 1.25;
  playerState.hitFlash = 0.25;
  updateHUD();
  showToast('THE DARKNESS STRIKES BACK', 1100);
  if (playerState.health <= 0) {
    playerState.health = 3;
    player.position.set(0, surfaceHeight(0, 13), 13);
    playerState.velocityY = 0;
    updateHUD();
    showToast('THE FERRY KEEPS ITS WATCH. RISE AGAIN.', 2200);
  }
}

function togglePause(force = null) {
  if (!started || atlasOpen || completeScreen.classList.contains('visible')) return;
  paused = force === null ? !paused : force;
  pauseScreen.classList.toggle('visible', paused);
  if (paused) keys.clear();
}
function openAtlas() {
  if (!started || paused || completeScreen.classList.contains('visible')) return;
  atlasOpen = true;
  paused = true;
  atlasScreen.classList.add('visible');
  drawAtlas();
}
function closeAtlas() {
  atlasOpen = false;
  atlasScreen.classList.remove('visible');
  paused = false;
}

function drawAtlas() {
  const c = document.querySelector('#atlas-map');
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0c1419'; ctx.fillRect(0, 0, w, h);
  // faint survey grid
  ctx.strokeStyle = 'rgba(170,174,153,.08)'; ctx.lineWidth = 1;
  for (let x = 24; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 20; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  // river ribbon
  ctx.fillStyle = 'rgba(48,94,105,.42)';
  ctx.beginPath(); ctx.moveTo(0, 205); ctx.bezierCurveTo(150, 178, 230, 238, 340, 203); ctx.bezierCurveTo(440, 175, 530, 210, 640, 182); ctx.lineTo(640, 255); ctx.bezierCurveTo(520, 282, 450, 246, 340, 267); ctx.bezierCurveTo(220, 290, 145, 231, 0, 265); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(112,164,171,.42)'; ctx.lineWidth = 2; ctx.stroke();
  // banks and footbridge
  ctx.strokeStyle = 'rgba(184,151,108,.8)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(300, 180); ctx.lineTo(330, 278); ctx.stroke();
  ctx.strokeStyle = 'rgba(225,183,124,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(294, 180); ctx.lineTo(324, 278); ctx.stroke();
  ctx.fillStyle = 'rgba(70,91,67,.4)';
  for (let i = 0; i < 34; i++) { const x = (i * 97) % w; const y = (i * 61) % h; if (Math.abs(y - 220) > 60) { ctx.beginPath(); ctx.arc(x, y, 4 + (i % 4), 0, Math.PI * 2); ctx.fill(); } }
  const fireMap = [{x:165,y:130},{x:480,y:300},{x:130,y:350}];
  fireMap.forEach((p, i) => {
    ctx.strokeStyle = fires[i].lit ? '#ffb56a' : 'rgba(208,159,102,.72)';
    ctx.fillStyle = fires[i].lit ? 'rgba(255,128,55,.95)' : 'rgba(183,139,84,.75)';
    ctx.beginPath(); ctx.arc(p.x, p.y, fires[i].lit ? 9 : 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9c5b3'; ctx.font = '12px monospace'; ctx.fillText(`F${i + 1}`, p.x + 14, p.y + 4);
  });
  // player position in a stylized survey map
  const px = THREE.MathUtils.mapLinear(player.position.x, -22, 22, 34, 604);
  const py = THREE.MathUtils.mapLinear(player.position.z, 22, -48, 40, 390);
  ctx.fillStyle = '#f2d18f'; ctx.shadowColor = '#e69d57'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(px, py - 10); ctx.lineTo(px + 7, py); ctx.lineTo(px, py + 10); ctx.lineTo(px - 7, py); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#b7b7a9'; ctx.font = '11px monospace'; ctx.fillText('YOU', px + 13, py + 3);
  ctx.fillStyle = 'rgba(204,183,145,.7)'; ctx.font = '10px monospace'; ctx.fillText('NORTH BANK', 24, 24); ctx.fillText('SOUTH BANK', 24, 410);
}

function updatePlayer(dt) {
  const forwardInput = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const sideInput = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const inputLen = Math.hypot(forwardInput, sideInput);
  const moving = inputLen > 0.01;
  const forward = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
  const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
  const move = new THREE.Vector3();
  if (moving) move.addScaledVector(forward, forwardInput).addScaledVector(right, sideInput).normalize();
  const normalSpeed = 4.65;
  const dashSpeed = 12.5;
  const speed = playerState.dashTime > 0 ? dashSpeed : normalSpeed;
  if (moving) {
    player.position.addScaledVector(move, speed * dt);
    const targetYaw = Math.atan2(-move.x, -move.z);
    let delta = THREE.MathUtils.euclideanModulo(targetYaw - player.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
    player.rotation.y += delta * Math.min(1, dt * 13);
  }
  player.position.x = THREE.MathUtils.clamp(player.position.x, -41, 41);
  player.position.z = THREE.MathUtils.clamp(player.position.z, -49, 24);
  // The river is only crossable on the old ferry bridge.
  if (player.position.z < -6.2 && player.position.z > -23.2 && Math.abs(player.position.x) > 2.75) {
    player.position.z = player.position.z > -14.7 ? -6.18 : -23.22;
  }
  const groundY = surfaceHeight(player.position.x, player.position.z);
  playerState.velocityY -= 16.8 * dt;
  player.position.y += playerState.velocityY * dt;
  if (player.position.y <= groundY) {
    player.position.y = groundY;
    playerState.velocityY = 0;
    playerState.grounded = true;
  } else playerState.grounded = false;

  playerState.moving = moving;
  if (moving) playerState.walkClock += dt * (playerState.dashTime > 0 ? 17 : 10);
  playerState.dashTime = Math.max(0, playerState.dashTime - dt);
  playerState.dashCooldown = Math.max(0, playerState.dashCooldown - dt);
  playerState.attackTime = Math.max(0, playerState.attackTime - dt);
  playerState.attackCooldown = Math.max(0, playerState.attackCooldown - dt);
  playerState.invulnerable = Math.max(0, playerState.invulnerable - dt);
  playerState.hitFlash = Math.max(0, playerState.hitFlash - dt);

  const walk = moving ? Math.sin(playerState.walkClock) : 0;
  avatar.position.y = (moving ? Math.abs(Math.sin(playerState.walkClock * 0.5)) * 0.06 : 0) + (!playerState.grounded ? 0.035 : 0);
  legL.rotation.x = moving ? walk * 0.36 : 0;
  legR.rotation.x = moving ? -walk * 0.36 : 0;
  armL.rotation.x = moving ? -walk * 0.24 : 0;
  armR.rotation.x = moving ? walk * 0.24 : 0;
  robe.rotation.z = moving ? Math.sin(playerState.walkClock * 0.5) * 0.035 : 0;
  swordPivot.rotation.z = playerState.attackTime > 0 ? -Math.sin((playerState.attackTime / 0.3) * Math.PI) * 1.55 : (moving ? Math.sin(playerState.walkClock) * 0.06 : 0.08);
  swordPivot.rotation.x = playerState.attackTime > 0 ? -0.2 : 0;
  if (playerState.invulnerable > 0 && Math.floor(gameClock * 18) % 2 === 0) avatar.visible = false;
  else avatar.visible = true;
  shadowDisc.position.y = 0.025;
  shadowDisc.scale.set(1 + (!playerState.grounded ? 0.18 : 0), 0.48 + (!playerState.grounded ? 0.1 : 0), 1 + (!playerState.grounded ? 0.18 : 0));
}

function updateEnemies(dt) {
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    enemy.phase += dt;
    enemy.group.position.y = surfaceHeight(enemy.group.position.x, enemy.group.position.z) + 0.38 + Math.sin(enemy.phase * 2.4) * 0.16;
    enemy.group.rotation.y = Math.atan2(player.position.x - enemy.group.position.x, player.position.z - enemy.group.position.z);
    const dx = player.position.x - enemy.group.position.x;
    const dz = player.position.z - enemy.group.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 1.65 && d < 17) {
      const speed = 1.05;
      enemy.group.position.x += (dx / d) * speed * dt;
      enemy.group.position.z += (dz / d) * speed * dt;
    }
    enemy.attackWait -= dt;
    if (d < 1.75 && enemy.attackWait <= 0) {
      enemy.attackWait = 1.45;
      damagePlayer();
    }
    enemy.aura.intensity = 0.55 + Math.sin(enemy.phase * 4) * 0.18;
  }
}

function updateCamera(dt) {
  const target = new THREE.Vector3(player.position.x, player.position.y + 1.55, player.position.z);
  const horizontal = cameraDistance * Math.cos(camPitch);
  const desired = new THREE.Vector3(
    player.position.x + Math.sin(camYaw) * horizontal,
    player.position.y + 1.55 + 2.15 + Math.sin(camPitch) * cameraDistance,
    player.position.z + Math.cos(camYaw) * horizontal,
  );
  camera.position.lerp(desired, 1 - Math.pow(0.001, dt));
  camera.lookAt(target);
}

function updateEnvironment(dt) {
  // Ripples travel across the river surface.
  const pos = river.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = riverBase[i * 3];
    const z = riverBase[i * 3 + 2];
    pos.array[i * 3 + 1] = riverBase[i * 3 + 1] + Math.sin(x * 0.22 + gameClock * 1.3 + z * 0.65) * 0.075 + Math.cos(x * 0.12 - gameClock * 0.8) * 0.035;
  }
  pos.needsUpdate = true;
  river.geometry.computeVertexNormals();
  fires.forEach((fire, i) => {
    fire.phase += dt;
    fire.flameGroup.rotation.y += dt * (0.35 + i * 0.1);
    fire.flameGroup.scale.set(1 + Math.sin(fire.phase * 6) * 0.06, 0.88 + Math.sin(fire.phase * 7.5) * 0.16, 1 + Math.cos(fire.phase * 5) * 0.05);
    fire.light.intensity = fire.lit ? 2.6 + Math.sin(fire.phase * 9) * 0.5 : 0;
    fire.marker.rotation.z = Math.sin(fire.phase * 1.2) * 0.04;
  });
  lanternLights.forEach((light, i) => { light.intensity = 1.45 + Math.sin(gameClock * 4 + i * 3) * 0.18; });
  for (let i = 0; i < particleCount; i++) {
    const p = particles[i];
    const y = p.baseY + Math.sin(gameClock * p.speed + p.phase) * (p.nearFire ? 0.55 : 0.28) + gameClock * (p.nearFire ? 0.12 : 0.035);
    particlePositions[i * 3] = p.baseX + Math.sin(gameClock * 0.35 + p.phase) * 0.14;
    particlePositions[i * 3 + 1] = y > (p.nearFire ? 4.2 : 3.7) ? p.baseY : y;
    particlePositions[i * 3 + 2] = p.baseZ + Math.cos(gameClock * 0.27 + p.phase) * 0.12;
  }
  particleGeo.attributes.position.needsUpdate = true;
}

function updatePrompt() {
  const target = nearestInteractable();
  if (target) {
    promptEl.classList.remove('hidden');
    promptEl.textContent = target.type === 'fire' ? '[ E ]  Kindle watchfire' : '[ E ]  Ring the ferry bell';
  } else promptEl.classList.add('hidden');
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.035, (now - lastFrame) / 1000 || 0.016);
  lastFrame = now;
  if (!paused && started) {
    gameClock += dt;
    updatePlayer(dt);
    updateEnemies(dt);
    updateEnvironment(dt);
    updateCamera(dt);
    updatePrompt();
    if (toastTimer > 0) { toastTimer -= dt * 1000; if (toastTimer <= 0) toastEl.classList.remove('show'); }
  } else {
    updateEnvironment(dt * 0.5);
    updateCamera(dt);
  }
  postMaterial.uniforms.uTime.value = gameClock;
  renderer.setRenderTarget(renderTarget);
  renderer.clear(true, true, true);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.clear(true, true, true);
  renderer.render(postScene, postCamera);
  fpsClock += dt; fpsFrames++;
  if (fpsClock > 1) { currentFps = fpsFrames / fpsClock; fpsClock = 0; fpsFrames = 0; }
}
requestAnimationFrame(frame);

// Input: RMB drag orbits, wheel changes distance, left click attacks.
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'Escape') {
    if (atlasOpen) closeAtlas(); else togglePause();
    return;
  }
  if (e.code === 'KeyG') { if (atlasOpen) closeAtlas(); else openAtlas(); return; }
  if (e.code === 'KeyE' && !e.repeat) { interact(); return; }
  if ((e.code === 'Space' || e.code === 'KeyJ') && !e.repeat) { doJump(); return; }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { doDash(); }
  if (e.code === 'KeyC' && !e.repeat) cameraDistance = cameraDistance > 8 ? 5.3 : 9.6;
  if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); mouseDownRight = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (!started || paused) return;
  if (e.button === 2) { mouseDownRight = true; previousPointer = { x: e.clientX, y: e.clientY }; }
  if (e.button === 0) {
    const now = performance.now();
    const isDouble = now - lastClick < 310;
    lastClick = now;
    doAttack(isDouble);
  }
});
window.addEventListener('pointerup', (e) => { if (e.button === 2) { mouseDownRight = false; previousPointer = null; } });
window.addEventListener('pointermove', (e) => {
  if (!mouseDownRight || !previousPointer || paused) return;
  const dx = e.clientX - previousPointer.x;
  const dy = e.clientY - previousPointer.y;
  camYaw -= dx * 0.0045;
  camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0025, -0.05, 0.45);
  previousPointer = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('wheel', (e) => {
  cameraDistance = THREE.MathUtils.clamp(cameraDistance + Math.sign(e.deltaY) * 0.65, 4.8, 12.2);
}, { passive: true });

// UI buttons.
document.querySelector('#start-button').addEventListener('click', () => {
  started = true;
  paused = false;
  startScreen.classList.remove('visible');
  showToast('THE NIGHT WATCH BEGINS', 1500);
});
document.querySelector('#resume-button').addEventListener('click', () => togglePause(false));
document.querySelector('#pause-button').addEventListener('click', () => togglePause());
document.querySelector('#atlas-button').addEventListener('click', openAtlas);
document.querySelector('#atlas-close').addEventListener('click', closeAtlas);
document.querySelector('#again-button').addEventListener('click', () => location.reload());

updateHUD();
// A short fade once the first scene has rendered.
setTimeout(() => loading.classList.add('done'), 900);
setTimeout(() => loading.remove(), 1700);
