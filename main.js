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
scene.fog = new THREE.FogExp2(0x101923, 0.0105);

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
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.setClearColor(0x080e15, 1);

const ambient = new THREE.HemisphereLight(0x9eabc0, 0x1a241f, 1.28);
scene.add(ambient);
const moon = new THREE.DirectionalLight(0x9aa9c4, 1.45);
moon.position.set(-14, 24, 15);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.camera.left = -58; moon.shadow.camera.right = 58;
moon.shadow.camera.top = 42; moon.shadow.camera.bottom = -72;
moon.shadow.camera.near = 1; moon.shadow.camera.far = 110;
moon.shadow.bias = -0.00025;
moon.shadow.radius = 3;
moon.shadow.camera.updateProjectionMatrix();
scene.add(moon);
const rimLight = new THREE.DirectionalLight(0x536d78, 0.72);
rimLight.position.set(14, 11, -22);
scene.add(rimLight);

const mats = {
  bark: new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 1 }),
  barkLight: new THREE.MeshStandardMaterial({ color: 0x554435, roughness: 1 }),
  leafA: new THREE.MeshStandardMaterial({ color: 0x263e35, roughness: 1 }),
  leafB: new THREE.MeshStandardMaterial({ color: 0x31483b, roughness: 1 }),
  leafC: new THREE.MeshStandardMaterial({ color: 0x1b302c, roughness: 1 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x51534d, roughness: 1 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x303a38, roughness: 1 }),
  plank: new THREE.MeshStandardMaterial({ color: 0x574636, roughness: 1 }),
  plankAlt: new THREE.MeshStandardMaterial({ color: 0x453b31, roughness: 1 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x282d2c, roughness: 1 }),
  wall: new THREE.MeshStandardMaterial({ color: 0x635140, roughness: 1 }),
  darkCloth: new THREE.MeshStandardMaterial({ color: 0x22272b, roughness: 0.95 }),
  robe: new THREE.MeshStandardMaterial({ color: 0x343b3c, roughness: 0.92 }),
  armor: new THREE.MeshStandardMaterial({ color: 0x59605d, roughness: 0.75, metalness: 0.28 }),
  leather: new THREE.MeshStandardMaterial({ color: 0x4c3025, roughness: 1 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x9b9e91, roughness: 0.48, metalness: 0.62 }),
  water: new THREE.MeshStandardMaterial({ color: 0x18333b, roughness: 0.28, metalness: 0.12 }),
  fire: new THREE.MeshStandardMaterial({ color: 0xff8a36, emissive: 0xff4a14, emissiveIntensity: 1.35, roughness: 0.35 }),
  fireCore: new THREE.MeshStandardMaterial({ color: 0xffd18a, emissive: 0xff9a35, emissiveIntensity: 1.9, roughness: 0.3 }),
  shade: new THREE.MeshStandardMaterial({ color: 0x171d24, emissive: 0x14202a, emissiveIntensity: 0.45, roughness: 1 }),
  eye: new THREE.MeshStandardMaterial({ color: 0xff8953, emissive: 0xff3d18, emissiveIntensity: 0.75 }),
};

const world = new THREE.Group();
scene.add(world);

function riverCenterZ(x) {
  return -15 + Math.sin(x * 0.055) * 1.75 + Math.sin(x * 0.13 + 0.6) * 0.48;
}

function terrainHeight(x, z) {
  const rolling = 0.22 * Math.sin(x * 0.16 + z * 0.07) * Math.cos(z * 0.12)
    + 0.16 * Math.sin(z * 0.27 + x * 0.075)
    + 0.09 * Math.cos(x * 0.38 - z * 0.11);
  const hill = (cx, cz, sx, sz, h) => h * Math.exp(-(((x - cx) ** 2) / sx + ((z - cz) ** 2) / sz));
  const highlands = hill(-29, -47, 190, 310, 7.8) + hill(28, -58, 230, 370, 9.2)
    + hill(-7, -72, 430, 250, 5.6) + hill(38, 4, 250, 180, 3.2);
  const ridgeTexture = 0.34 * Math.sin(x * 0.31 + z * 0.08) * Math.sin(z * 0.19 - x * 0.12);
  const bankDistance = Math.abs(z - riverCenterZ(x));
  const channel = 0.46 * Math.exp(-((bankDistance - 7.0) ** 2) / 5.8);
  return rolling + highlands + ridgeTexture - channel;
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

function taperedTubeGeometry(points, radiusStart, radiusEnd, radialSegments = 10, tubularSegments = 20) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments, center = curve.getPointAt(u);
    const radius = THREE.MathUtils.lerp(radiusStart, radiusEnd, u);
    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments, angle = v * Math.PI * 2;
      const normal = frames.normals[i].clone().multiplyScalar(Math.cos(angle))
        .addScaledVector(frames.binormals[i], Math.sin(angle)).normalize();
      const point = center.clone().addScaledVector(normal, radius);
      positions.push(point.x, point.y, point.z); normals.push(normal.x, normal.y, normal.z); uvs.push(u, v);
      if (i < tubularSegments && j < radialSegments) {
        const a = i * (radialSegments + 1) + j, b = a + radialSegments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices); return geo;
}

function makeNaturalRockGeometry(seedValue = 1, detail = 2) {
  const geo = new THREE.IcosahedronGeometry(1, detail), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const wobble = 1 + 0.085 * Math.sin(x * 7.1 + seedValue)
      + 0.055 * Math.cos(y * 8.3 - seedValue * 0.7) + 0.035 * Math.sin(z * 11.7 + x * 2.4);
    pos.setXYZ(i, x * wobble, y * wobble, z * wobble);
  }
  geo.computeVertexNormals(); return geo;
}

function roundedArchPath(width, height, radius = 0.22) {
  const shape = new THREE.Shape(), w = width / 2, r = Math.min(radius, width / 2, height / 2);
  shape.moveTo(-w + r, 0); shape.lineTo(w - r, 0); shape.quadraticCurveTo(w, 0, w, r);
  shape.lineTo(w, height - r); shape.quadraticCurveTo(w, height, w - r, height);
  shape.lineTo(-w + r, height); shape.quadraticCurveTo(-w, height, -w, height - r);
  shape.lineTo(-w, r); shape.quadraticCurveTo(-w, 0, -w + r, 0); return shape;
}

// A broad, continuous terrain surface with long natural slopes and distant ridgelines.
function buildTerrain() {
  const width = 112, depth = 124, segX = 196, segZ = 210;
  const positions = [], colors = [], indices = [];
  const low = new THREE.Color(0x26352c), mid = new THREE.Color(0x3c4a38), high = new THREE.Color(0x59604a);
  for (let iz = 0; iz <= segZ; iz++) {
    const z = 34 - (iz / segZ) * depth;
    for (let ix = 0; ix <= segX; ix++) {
      const x = -width / 2 + (ix / segX) * width;
      const y = terrainHeight(x, z);
      positions.push(x, y - 0.08, z);
      const n = Math.sin(x * 0.23 + z * 0.16) * 0.42 + Math.cos(z * 0.29 - x * 0.12) * 0.32;
      const t = THREE.MathUtils.clamp((n + 0.9) / 1.8, 0, 1);
      const color = low.clone().lerp(mid, t).lerp(high, THREE.MathUtils.clamp(y * 0.045, 0, 0.5));
      colors.push(color.r, color.g, color.b);
      if (ix < segX && iz < segZ) {
        const a = iz * (segX + 1) + ix, b = a + 1, c = a + segX + 1, d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const ground = new THREE.Mesh(geo, mat); ground.receiveShadow = true; world.add(ground);
}
buildTerrain();

// Curved watercourse: irregular banks and changing width are part of the actual 3D mesh.
const riverSegments = 180, riverAcross = 32;
const riverPositions = [], riverIndices = [];
for (let ix = 0; ix <= riverSegments; ix++) {
  const x = -54 + (ix / riverSegments) * 108;
  const center = riverCenterZ(x);
  const halfWidth = 6.65 + Math.sin(x * 0.09 + 1.2) * 0.62 + Math.cos(x * 0.045) * 0.28;
  for (let iz = 0; iz <= riverAcross; iz++) {
    const side = iz / riverAcross * 2 - 1;
    const z = center + side * halfWidth;
    const bank = Math.pow(Math.abs(side), 3);
    riverPositions.push(x, 0.035 + 0.012 * Math.sin(x * 0.42 + iz * 0.7) * (1 - bank), z);
    if (ix < riverSegments && iz < riverAcross) {
      const a = ix * (riverAcross + 1) + iz, b = a + riverAcross + 1;
      riverIndices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
}
const riverGeo = new THREE.BufferGeometry();
riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(riverPositions, 3));
riverGeo.setIndex(riverIndices); riverGeo.computeVertexNormals();
const river = new THREE.Mesh(riverGeo, mats.water);
river.position.y = 0.055; river.receiveShadow = true; world.add(river);
const riverBase = riverGeo.attributes.position.array.slice();

// Rounded, irregular stones soften the riverbanks.
for (let i = 0; i < 180; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const x = Math.random() * 48 - 24;
  const z = riverCenterZ(x) + side * (7.5 + Math.random() * 2.5);
  const size = 0.16 + Math.random() * 0.5;
  const rock = addMesh(world, makeNaturalRockGeometry(i * 0.37, 2), i % 3 ? mats.stoneDark : mats.stone,
    [x, terrainHeight(x, z) + size * 0.28, z], [size * 1.15, size * 0.7, size], [Math.random(), Math.random() * 3, Math.random()], false, true);
}

// The ferry crossing is made from rounded, worn logs rather than squared planks.
const bridge = new THREE.Group(); world.add(bridge);
const deckLogGeo = new THREE.CapsuleGeometry(0.145, 5.0, 4, 12);
deckLogGeo.rotateZ(Math.PI / 2);
for (let i = 0; i < 39; i++) {
  const z = -23 + i * 0.43;
  addMesh(bridge, deckLogGeo, i % 5 === 0 ? mats.plankAlt : mats.plank,
    [0, 0.76 + Math.sin(i * 0.65) * 0.025, z], [1, 1, 1], [0, (Math.random() - 0.5) * 0.012, 0], true, true);
}
for (const x of [-2.9, 2.9]) {
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, 1.08, -23.2), new THREE.Vector3(x * 1.01, 1.18, -18.5),
    new THREE.Vector3(x * 0.99, 1.11, -13.1), new THREE.Vector3(x, 1.08, -6.0),
  ]);
  addMesh(bridge, new THREE.TubeGeometry(railCurve, 36, 0.105, 12, false), mats.bark, [0, 0, 0]);
  for (let i = 0; i < 9; i++) {
    const z = -22.7 + i * 2.0;
    const h = 0.75 + 0.08 * Math.sin(i * 1.7);
    addMesh(bridge, new THREE.CylinderGeometry(0.085, 0.14, h, 14, 3), mats.barkLight,
      [x, 0.83 + h * 0.5, z], null, [0, 0, (Math.random() - 0.5) * 0.055], true, true);
  }
}

// A deterministic pseudo-random field keeps the forest layout repeatable.
let seed = 49173;
function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

function mergeGeometryList(geometries) {
  const positions = [], normals = [], uvs = [], indices = [];
  let offset = 0;
  for (const geo of geometries) {
    const p = geo.attributes.position.array;
    const n = geo.attributes.normal.array;
    const uv = geo.attributes.uv.array;
    for (let i = 0; i < p.length; i++) positions.push(p[i]);
    for (let i = 0; i < n.length; i++) normals.push(n[i]);
    for (let i = 0; i < uv.length; i++) uvs.push(uv[i]);
    const sourceIndex = geo.index ? geo.index.array : null;
    if (sourceIndex) for (let i = 0; i < sourceIndex.length; i++) indices.push(sourceIndex[i] + offset);
    else for (let i = 0; i < p.length / 3; i++) indices.push(i + offset);
    offset += p.length / 3;
    geo.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices); merged.computeBoundingSphere(); return merged;
}

function buildForest() {
  const treeCount = 92;
  const crownGeo = new THREE.SphereGeometry(1, 16, 12);
  const leafGeo = new THREE.SphereGeometry(1, 8, 6);
  const crownCounts = [treeCount * 10, treeCount * 8, treeCount * 7];
  const crownMeshes = [
    new THREE.InstancedMesh(crownGeo, mats.leafA, crownCounts[0]),
    new THREE.InstancedMesh(crownGeo, mats.leafB, crownCounts[1]),
    new THREE.InstancedMesh(crownGeo, mats.leafC, crownCounts[2]),
  ];
  const leafMeshes = [
    new THREE.InstancedMesh(leafGeo, mats.leafA, treeCount * 42),
    new THREE.InstancedMesh(leafGeo, mats.leafB, treeCount * 34),
    new THREE.InstancedMesh(leafGeo, mats.leafC, treeCount * 28),
  ];
  const dummy = new THREE.Object3D();
  const crownIndex = [0, 0, 0], leafIndex = [0, 0, 0];
  const trunkGeometries = [], lightTrunkGeometries = [], branchGeometries = [];

  for (let i = 0; i < treeCount; i++) {
    let x = (rand() * 2 - 1) * 43;
    let z = 27 - rand() * 72;
    if (Math.abs(x) < 7.4 && z > -26 && z < 22) x += x < 0 ? -8.5 : 8.5;
    if (Math.abs(x) < 5.1 && z < -7 && z > -23) x += x < 0 ? -7 : 7;
    const h = 5.0 + rand() * 5.5;
    const crownRadius = 1.65 + rand() * 1.85;
    const baseY = terrainHeight(x, z);
    const lean = (rand() - 0.5) * 0.85;
    const trunkPoints = [
      [x, baseY, z], [x + lean * 0.12, baseY + h * 0.26, z + lean * 0.08],
      [x + lean * 0.34, baseY + h * 0.54, z + lean * 0.14],
      [x + lean * 0.72, baseY + h * 0.82, z + lean * 0.22],
      [x + lean, baseY + h, z + lean * 0.3],
    ];
    const trunkGeo = taperedTubeGeometry(trunkPoints, 0.30 + rand() * 0.11, 0.055, 11, 22);
    if (rand() > 0.72) lightTrunkGeometries.push(trunkGeo); else trunkGeometries.push(trunkGeo);

    // Flared surface roots follow the forest floor rather than ending as a straight post.
    for (let root = 0; root < 3; root++) {
      const a = root / 3 * Math.PI * 2 + rand() * 0.4;
      const reachRoot = 0.72 + rand() * 0.42;
      branchGeometries.push(taperedTubeGeometry([
        [x, baseY + 0.11, z],
        [x + Math.cos(a) * reachRoot * 0.42, baseY + 0.08, z + Math.sin(a) * reachRoot * 0.42],
        [x + Math.cos(a) * reachRoot, terrainHeight(x + Math.cos(a) * reachRoot, z + Math.sin(a) * reachRoot) + 0.025,
          z + Math.sin(a) * reachRoot],
      ], 0.14 + rand() * 0.035, 0.014, 8, 12));
    }

    const branchCount = 4 + Math.floor(rand() * 3);
    for (let b = 0; b < branchCount; b++) {
      const angle = (b / branchCount) * Math.PI * 2 + rand() * 0.55;
      const startT = 0.48 + rand() * 0.25;
      const start = [x + lean * startT, baseY + h * startT, z + lean * startT * 0.25];
      const reach = crownRadius * (0.72 + rand() * 0.4);
      const end = [start[0] + Math.cos(angle) * reach, baseY + h * (0.83 + rand() * 0.12), start[2] + Math.sin(angle) * reach];
      const mid = [(start[0] + end[0]) * 0.52, (start[1] + end[1]) * 0.56 + 0.18, (start[2] + end[2]) * 0.52];
      const branchGeo = taperedTubeGeometry([start, mid, end], 0.105 + rand() * 0.035, 0.018, 8, 14);
      branchGeometries.push(branchGeo);
    }

    // Clustered ellipsoidal crowns keep a natural canopy silhouette without cubes.
    const clusterCount = 7 + Math.floor(rand() * 4);
    for (let k = 0; k < clusterCount; k++) {
      const angle = rand() * Math.PI * 2;
      const radial = rand() * crownRadius * 0.72;
      const heightT = 0.78 + rand() * 0.33;
      const materialIndex = Math.floor(rand() * 3);
      const mesh = crownMeshes[materialIndex];
      dummy.position.set(x + Math.cos(angle) * radial + lean * heightT,
        baseY + h * heightT, z + Math.sin(angle) * radial + lean * heightT * 0.25);
      dummy.rotation.set((rand() - 0.5) * 0.28, rand() * Math.PI * 2, (rand() - 0.5) * 0.28);
      const size = crownRadius * (0.48 + rand() * 0.42);
      dummy.scale.set(size * (0.86 + rand() * 0.38), size * (0.75 + rand() * 0.38), size * (0.82 + rand() * 0.38));
      dummy.updateMatrix(); mesh.setMatrixAt(crownIndex[materialIndex]++, dummy.matrix);
    }

    // Individual elongated leaf forms sit on the canopy surface and preserve its organic contour.
    for (let k = 0; k < 82; k++) {
      const angle = rand() * Math.PI * 2;
      const radial = Math.sqrt(rand()) * crownRadius * 0.94;
      const yOffset = (rand() * 2 - 1) * crownRadius * 0.74;
      const materialIndex = k % 3;
      const leaf = leafMeshes[materialIndex];
      const lx = x + lean * 0.85 + Math.cos(angle) * radial;
      const ly = baseY + h * 0.91 + yOffset;
      const lz = z + lean * 0.22 + Math.sin(angle) * radial;
      dummy.position.set(lx, ly, lz);
      dummy.rotation.set((rand() - 0.5) * 1.2, angle + rand() * 0.5, (rand() - 0.5) * 1.2);
      const leafLength = 0.12 + rand() * 0.14;
      dummy.scale.set(leafLength * 0.48, leafLength * 1.35, leafLength * 0.34);
      dummy.updateMatrix(); leaf.setMatrixAt(leafIndex[materialIndex]++, dummy.matrix);
    }
  }
  if (trunkGeometries.length) {
    const mesh = new THREE.Mesh(mergeGeometryList(trunkGeometries), mats.bark);
    mesh.castShadow = true; mesh.receiveShadow = true; world.add(mesh);
  }
  if (lightTrunkGeometries.length) {
    const mesh = new THREE.Mesh(mergeGeometryList(lightTrunkGeometries), mats.barkLight);
    mesh.castShadow = true; mesh.receiveShadow = true; world.add(mesh);
  }
  if (branchGeometries.length) {
    const mesh = new THREE.Mesh(mergeGeometryList(branchGeometries), mats.barkLight);
    mesh.castShadow = true; mesh.receiveShadow = true; world.add(mesh);
  }
  crownMeshes.forEach((mesh, i) => { mesh.count = crownIndex[i]; mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = true; mesh.receiveShadow = true; world.add(mesh); });
  leafMeshes.forEach((mesh, i) => { mesh.count = leafIndex[i]; mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = false; mesh.receiveShadow = true; world.add(mesh); });

  // Fine, curved groundcover is made from tapered organic blades, not repeated cones.
  const grassGeo = new THREE.SphereGeometry(1, 7, 6);
  const grassMesh = new THREE.InstancedMesh(grassGeo, new THREE.MeshStandardMaterial({ color: 0x4b5c42, roughness: 1 }), 1050);
  let gi = 0;
  for (let i = 0; i < 1050; i++) {
    const x = (rand() * 2 - 1) * 42, z = 28 - rand() * 70;
    if (Math.abs(x) < 5.5 && z > -25 && z < 21) continue;
    const h = 0.34 + rand() * 0.88;
    dummy.position.set(x, terrainHeight(x, z) + h * 0.35, z);
    dummy.rotation.set((rand() - 0.5) * 0.7, rand() * Math.PI * 2, (rand() - 0.5) * 0.7);
    dummy.scale.set(0.055 + rand() * 0.035, h, 0.045 + rand() * 0.03);
    dummy.updateMatrix(); grassMesh.setMatrixAt(gi++, dummy.matrix);
  }
  grassMesh.count = gi; grassMesh.instanceMatrix.needsUpdate = true; world.add(grassMesh);
}
buildForest();

function addCabin(x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, terrainHeight(x, z), z); g.scale.setScalar(scale); world.add(g);
  const shell = new THREE.Shape();
  shell.moveTo(-2.65, 0); shell.lineTo(2.65, 0); shell.lineTo(2.65, 3.05);
  shell.quadraticCurveTo(1.42, 3.82, 0, 4.52);
  shell.quadraticCurveTo(-1.42, 3.82, -2.65, 3.05); shell.closePath();
  const door = new THREE.Path();
  door.moveTo(-0.54, 0); door.lineTo(0.54, 0); door.lineTo(0.54, 2.18);
  door.quadraticCurveTo(0, 2.72, -0.54, 2.18); door.closePath(); shell.holes.push(door);
  for (const wx of [-1.62, 1.62]) {
    const win = new THREE.Path();
    win.moveTo(wx - 0.34, 1.52); win.lineTo(wx + 0.34, 1.52); win.lineTo(wx + 0.34, 2.27);
    win.quadraticCurveTo(wx, 2.68, wx - 0.34, 2.27); win.closePath(); shell.holes.push(win);
  }
  const wallGeo = new THREE.ExtrudeGeometry(shell, { depth: 4.65, bevelEnabled: true, bevelThickness: 0.065, bevelSize: 0.055, bevelSegments: 3, curveSegments: 14, steps: 1 });
  wallGeo.translate(0, 0, -2.325);
  addMesh(g, wallGeo, mats.wall, [0, 0, 0], null, null, true, true);

  for (const sign of [-1, 1]) {
    const roofShape = new THREE.Shape();
    if (sign > 0) {
      roofShape.moveTo(0, 4.48); roofShape.quadraticCurveTo(1.5, 3.78, 3.08, 3.05);
      roofShape.lineTo(3.28, 3.23); roofShape.quadraticCurveTo(1.48, 4.1, 0.02, 4.72); roofShape.closePath();
    } else {
      roofShape.moveTo(0, 4.48); roofShape.quadraticCurveTo(-1.5, 3.78, -3.08, 3.05);
      roofShape.lineTo(-3.28, 3.23); roofShape.quadraticCurveTo(-1.48, 4.1, -0.02, 4.72); roofShape.closePath();
    }
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 5.05, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.035, bevelSegments: 2, curveSegments: 18 });
    roofGeo.translate(0, 0, -2.525);
    addMesh(g, roofGeo, mats.roof, [0, 0, 0]);
  }
  // Arched wooden door and window reveals.
  const doorCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.05, 2.37), new THREE.Vector3(-0.56, 2.15, 2.37),
    new THREE.Vector3(0, 2.68, 2.37), new THREE.Vector3(0.56, 2.15, 2.37), new THREE.Vector3(0.56, 0.05, 2.37),
  ]);
  addMesh(g, new THREE.TubeGeometry(doorCurve, 28, 0.065, 10, false), mats.barkLight, [0, 0, 0]);
  for (const wx of [-1.62, 1.62]) {
    const arch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(wx - 0.36, 1.52, 2.36), new THREE.Vector3(wx - 0.36, 2.24, 2.36),
      new THREE.Vector3(wx, 2.63, 2.36), new THREE.Vector3(wx + 0.36, 2.24, 2.36), new THREE.Vector3(wx + 0.36, 1.52, 2.36),
    ]);
    addMesh(g, new THREE.TubeGeometry(arch, 24, 0.045, 8, false), mats.barkLight, [0, 0, 0]);
    const warmGlass = new THREE.MeshStandardMaterial({ color: 0x95623c, emissive: 0x6a351c, emissiveIntensity: 0.48, roughness: 0.55 });
    addMesh(g, new THREE.SphereGeometry(0.25, 16, 12), warmGlass, [wx, 1.98, 2.22], [1, 1.2, 0.14], null, false, false);
  }
  // Round chimney and subtle eave beams.
  const chimney = addMesh(g, new THREE.CylinderGeometry(0.24, 0.3, 1.5, 18, 3), mats.stoneDark, [1.78, 4.25, -1.05], null, [0.06, 0, -0.12]);
  chimney.castShadow = true;
  const eaveCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-3.0, 3.17, 2.47), new THREE.Vector3(0, 3.04, 2.52), new THREE.Vector3(3.0, 3.17, 2.47)]);
  addMesh(g, new THREE.TubeGeometry(eaveCurve, 32, 0.08, 10, false), mats.bark, [0, 0, 0]);
  return g;
}
addCabin(15.5, -2.5, 0.9);
addCabin(-15.8, -29, 0.78);

// Broken fence and signposts make the ferry approach feel inhabited.
for (let i = 0; i < 8; i++) {
  const z = 11 - i * 1.75;
  const x = i % 2 === 0 ? -6.5 : 6.8;
  addMesh(world, new THREE.CylinderGeometry(0.09, 0.13, 1.45, 18, 3), mats.bark, [x, terrainHeight(x, z) + 0.72, z], null, [0, 0, (rand() - 0.5) * 0.12], true, true);
}
const sign = new THREE.Group();
sign.position.set(-5.3, terrainHeight(-5.3, 4), 4);
world.add(sign);
addMesh(sign, new THREE.CylinderGeometry(0.12, 0.16, 2.8, 18, 3), mats.bark, [0, 1.3, 0]);
const signShape = roundedArchPath(2.05, 0.72, 0.18);
const signGeo = new THREE.ExtrudeGeometry(signShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 3 });
signGeo.translate(0, 0, -0.08);
addMesh(sign, signGeo, mats.plank, [0, 1.66, 0]);

// Lanterns along the bridge. They add small, warm pools of light.
const lanternLights = [];
function addLantern(x, z, y = 2.3) {
  const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  addMesh(g, new THREE.CylinderGeometry(0.045, 0.075, 1.45, 14, 3), mats.bark, [0, -0.75, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.23, 0.27, 0.62, 18, 2, true), mats.barkLight, [0, 0.2, 0]);
  const pane = new THREE.MeshStandardMaterial({ color: 0xf0bc77, emissive: 0x9b5729, emissiveIntensity: 1.25, transparent: true, opacity: 0.72, roughness: 0.35, side: THREE.DoubleSide });
  addMesh(g, new THREE.CylinderGeometry(0.17, 0.17, 0.48, 18, 2, true), pane, [0, 0.2, 0], null, null, false, false);
  addMesh(g, new THREE.TorusGeometry(0.245, 0.045, 8, 20), mats.metal, [0, 0.52, 0]);
  addMesh(g, new THREE.TorusGeometry(0.245, 0.045, 8, 20), mats.metal, [0, -0.12, 0]);
  addMesh(g, new THREE.SphereGeometry(0.07, 12, 10), mats.fireCore, [0, 0.2, 0], [1, 1.45, 1], null, false, false);
  const light = new THREE.PointLight(0xff9a4f, 1.45, 9, 2); light.position.set(0, 0.2, 0); g.add(light); lanternLights.push(light);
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
    addMesh(g, makeNaturalRockGeometry(i * 0.51, 2), mats.stone, [Math.cos(a) * r, 0.18, Math.sin(a) * r], [s * 1.15, s * 0.72, s], [rand(), rand() * 3, rand()], true, true);
  }
  addMesh(g, new THREE.CylinderGeometry(0.12, 0.16, 1.55, 16, 3), mats.bark, [-0.18, 0.35, 0], null, [0, 0, Math.PI / 2], true, true);
  addMesh(g, new THREE.CylinderGeometry(0.12, 0.16, 1.5, 16, 3), mats.barkLight, [0.18, 0.39, 0], null, [Math.PI / 2, 0, Math.PI / 2], true, true);
  const flameGroup = new THREE.Group();
  flameGroup.position.y = 0.55;
  g.add(flameGroup);
  const flame1 = addMesh(flameGroup, new THREE.ConeGeometry(0.38, 1.2, 18, 4), mats.fire, [0, 0.62, 0], null, [0, 0, 0], false, false);
  const flame2 = addMesh(flameGroup, new THREE.ConeGeometry(0.22, 0.82, 16, 3), mats.fireCore, [0.03, 0.48, 0.02], null, [0, 0.7, 0], false, false);
  flameGroup.visible = false;
  const light = new THREE.PointLight(0xff722e, 0, 13, 2);
  light.position.set(0, 1.2, 0); g.add(light);
  const marker = addMesh(g, new THREE.TorusGeometry(1.25, 0.018, 8, 48), new THREE.MeshBasicMaterial({ color: 0x8e8267, transparent: true, opacity: 0.16 }), [0, 0.05, 0], [1, 1, 1], [Math.PI / 2, 0, 0], false, false);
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
addMesh(gate, new THREE.CylinderGeometry(0.16, 0.22, 3.2, 18, 4), mats.bark, [0, 1.55, 0]);
const gateBeamGeo = new THREE.CapsuleGeometry(0.09, 2.55, 4, 12); gateBeamGeo.rotateZ(Math.PI / 2);
addMesh(gate, gateBeamGeo, mats.barkLight, [0, 3.05, 0]);
addMesh(gate, new THREE.TorusGeometry(0.65, 0.12, 7, 16), mats.metal, [0, 2.55, 0.18], null, [Math.PI / 2, 0, 0]);
addMesh(gate, new THREE.CylinderGeometry(0.12, 0.1, 0.7, 18, 3), mats.metal, [0, 2.15, 0.18]);

// Main swordsman: rounded anatomical forms, layered curved armor and a curved katana.
const player = new THREE.Group(); scene.add(player);
const avatar = new THREE.Group(); player.add(avatar);
const torso = addMesh(avatar, new THREE.SphereGeometry(0.5, 20, 16), mats.armor, [0, 1.56, 0], [0.88, 1.08, 0.61]);
const robe = addMesh(avatar, new THREE.CylinderGeometry(0.34, 0.63, 1.28, 22, 5, false), mats.robe, [0, 0.79, 0]);
const chestWrap = addMesh(avatar, new THREE.SphereGeometry(0.47, 18, 12), mats.leather, [0, 1.64, -0.025], [0.96, 0.17, 0.66]);
const collar = addMesh(avatar, new THREE.CylinderGeometry(0.22, 0.29, 0.19, 18, 2), mats.darkCloth, [0, 1.99, 0]);
const head = addMesh(avatar, new THREE.SphereGeometry(0.245, 20, 16), mats.leather, [0, 2.13, 0]);
const helmetGeo = new THREE.SphereGeometry(0.405, 20, 15, 0, Math.PI * 2, 0, Math.PI * 0.59);
addMesh(avatar, helmetGeo, mats.armor, [0, 2.42, -0.015], [1.12, 0.78, 1.02], [0, Math.PI / 8, 0]);
addMesh(avatar, new THREE.TorusGeometry(0.37, 0.055, 9, 24), mats.metal, [0, 2.25, 0], [1.16, 0.82, 1], [Math.PI / 2, 0, 0]);
const faceGuardGeo = new THREE.CapsuleGeometry(0.065, 0.25, 4, 10); faceGuardGeo.rotateZ(Math.PI / 2);
addMesh(avatar, faceGuardGeo, mats.darkCloth, [0, 2.05, -0.205]);
const shoulderL = addMesh(avatar, new THREE.SphereGeometry(0.28, 16, 12), mats.armor, [-0.48, 1.78, 0], [1.24, 0.78, 1.05]);
const shoulderR = addMesh(avatar, new THREE.SphereGeometry(0.28, 16, 12), mats.armor, [0.48, 1.78, 0], [1.24, 0.78, 1.05]);
const armGeo = new THREE.CapsuleGeometry(0.105, 0.53, 5, 12);
const armL = addMesh(avatar, armGeo, mats.darkCloth, [-0.52, 1.32, 0.02], null, [0, 0, -0.25]);
const armR = addMesh(avatar, armGeo, mats.darkCloth, [0.52, 1.32, -0.03], null, [0, 0, 0.22]);
const legGeo = new THREE.CylinderGeometry(0.13, 0.16, 0.65, 16, 4);
const legL = addMesh(avatar, legGeo, mats.darkCloth, [-0.22, 0.27, 0]);
const legR = addMesh(avatar, legGeo, mats.darkCloth, [0.22, 0.27, 0]);
const bootGeo = new THREE.CapsuleGeometry(0.12, 0.22, 4, 10); bootGeo.rotateX(Math.PI / 2);
addMesh(avatar, bootGeo, mats.leather, [-0.22, -0.03, -0.02], [1, 1, 1.3]);
addMesh(avatar, bootGeo, mats.leather, [0.22, -0.03, -0.02], [1, 1, 1.3]);
const swordPivot = new THREE.Group(); swordPivot.position.set(0.59, 1.4, -0.02); avatar.add(swordPivot);
addMesh(swordPivot, new THREE.CylinderGeometry(0.055, 0.06, 0.36, 14, 3), mats.leather, [0, -0.13, 0]);
const guardGeo = new THREE.CapsuleGeometry(0.055, 0.29, 4, 10); guardGeo.rotateZ(Math.PI / 2);
addMesh(swordPivot, guardGeo, mats.metal, [0, 0.075, 0]);
const bladeShape = new THREE.Shape();
bladeShape.moveTo(-0.067, 0.13); bladeShape.bezierCurveTo(-0.095, 0.52, -0.055, 1.03, 0.018, 1.48);
bladeShape.lineTo(0.035, 1.63); bladeShape.quadraticCurveTo(0.12, 1.48, 0.103, 1.34);
bladeShape.bezierCurveTo(0.06, 0.92, 0.055, 0.48, 0.067, 0.13); bladeShape.closePath();
const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 3, curveSegments: 12 });
bladeGeo.translate(0, 0, -0.0225);
const blade = addMesh(swordPivot, bladeGeo, mats.metal, [0, 0, 0]);
// Static world shadows are baked once; the moving hero keeps a soft contact shadow for low-end GPUs.
avatar.traverse(object => { if (object.isMesh) object.castShadow = false; });
const swordGlow = new THREE.PointLight(0x9eb7c6, 0.08, 2.0, 2); swordGlow.position.set(0.02, 0.7, 0); swordPivot.add(swordGlow);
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

// Floating shades have soft, tapered silhouettes and trailing curved tendrils.
const enemies = [];
function spawnShade(x, z) {
  const g = new THREE.Group(); g.position.set(x, surfaceHeight(x, z) + 0.35, z); world.add(g);
  addMesh(g, new THREE.SphereGeometry(0.47, 18, 14), mats.shade, [0, 0.82, 0], [0.95, 1.35, 0.8], null, false, false);
  addMesh(g, new THREE.SphereGeometry(0.31, 18, 14), mats.shade, [0, 1.48, -0.025], [1, 1.05, 0.9], null, false, false);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const x2 = Math.cos(a) * (0.52 + (i % 2) * 0.12);
    const z2 = Math.sin(a) * (0.48 + (i % 2) * 0.1);
    const tailGeo = taperedTubeGeometry([[0, 0.72, 0], [x2 * 0.55, 0.28, z2 * 0.55], [x2, -0.24 - (i % 2) * 0.15, z2]], 0.16, 0.012, 8, 13);
    addMesh(g, tailGeo, mats.shade, [0, 0, 0], null, null, false, false);
  }
  const eyeMaterial = mats.eye;
  addMesh(g, new THREE.SphereGeometry(0.045, 10, 8), eyeMaterial, [-0.11, 1.49, -0.285], null, null, false, false);
  addMesh(g, new THREE.SphereGeometry(0.045, 10, 8), eyeMaterial, [0.11, 1.49, -0.285], null, null, false, false);
  const aura = new THREE.PointLight(0x3c6170, 0.18, 3.5, 2); aura.position.y = 0.9; g.add(aura);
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

// Dense alphanumeric glyph atlas. Every environment cell is one actual letter or digit.
const glyphCandidates = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const glyphW = 24, glyphH = 32;
const glyphSamples = [];
const measureCanvas = document.createElement('canvas');
measureCanvas.width = glyphW; measureCanvas.height = glyphH;
const measureCtx = measureCanvas.getContext('2d', { willReadFrequently: true });
measureCtx.font = 'bold 25px "Courier New", monospace';
measureCtx.textAlign = 'center'; measureCtx.textBaseline = 'middle';
for (const ch of glyphCandidates) {
  measureCtx.fillStyle = '#000'; measureCtx.fillRect(0, 0, glyphW, glyphH);
  measureCtx.fillStyle = '#fff'; measureCtx.fillText(ch, glyphW / 2, glyphH / 2 + 1);
  const data = measureCtx.getImageData(0, 0, glyphW, glyphH).data;
  let ink = 0;
  for (let i = 0; i < data.length; i += 4) ink += data[i] / 255;
  glyphSamples.push({ ch, density: ink / (glyphW * glyphH) });
}
glyphSamples.sort((a, b) => a.density - b.density);
const glyphs = glyphSamples.map(item => item.ch).join('');
const glyphCanvas = document.createElement('canvas');
glyphCanvas.width = glyphW * glyphs.length; glyphCanvas.height = glyphH;
const glyphCtx = glyphCanvas.getContext('2d');
glyphCtx.fillStyle = '#000'; glyphCtx.fillRect(0, 0, glyphCanvas.width, glyphCanvas.height);
glyphCtx.font = 'bold 25px "Courier New", monospace';
glyphCtx.textAlign = 'center'; glyphCtx.textBaseline = 'middle'; glyphCtx.fillStyle = '#fff';
for (let i = 0; i < glyphs.length; i++) glyphCtx.fillText(glyphs[i], i * glyphW + glyphW / 2, glyphH / 2 + 1);
const glyphTexture = new THREE.CanvasTexture(glyphCanvas);
glyphTexture.magFilter = THREE.LinearFilter; glyphTexture.minFilter = THREE.LinearFilter; glyphTexture.generateMipmaps = false;

const renderTarget = new THREE.WebGLRenderTarget(220, 100, {
  minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat,
  depthBuffer: true, stencilBuffer: false,
});
renderTarget.texture.generateMipmaps = false;

const postScene = new THREE.Scene();
const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMaterial = new THREE.ShaderMaterial({
  uniforms: {
    tScene: { value: renderTarget.texture }, tGlyphs: { value: glyphTexture },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uGrid: { value: new THREE.Vector2(220, 100) }, uGlyphCount: { value: glyphs.length }, uTime: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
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
      float density = pow(clamp((lum - 0.006) / 0.68, 0.0, 1.0), 0.74);
      float glyphIndex = floor(density * (uGlyphCount - 1.0) + 0.5);
      // Small hue-aware offsets create distinct natural material rhythms while keeping alphanumeric glyphs.
      float greenMaterial = step(src.r * 1.07, src.g) * step(src.b * 0.92, src.g);
      float warmMaterial = step(src.g * 1.12, src.r) * (1.0 - greenMaterial);
      float waterMaterial = step(src.r * 1.13, src.b) * (1.0 - greenMaterial);
      float materialOffset = greenMaterial * 1.8 + warmMaterial * 0.9 + waterMaterial * 2.6;
      glyphIndex = clamp(glyphIndex + materialOffset, 0.0, uGlyphCount - 1.0);
      vec2 glyphUV = vec2((glyphIndex + local.x) / uGlyphCount, local.y);
      float ink = texture2D(tGlyphs, glyphUV).r;
      ink = smoothstep(0.18, 0.62, ink);
      float surfaceVisibility = smoothstep(0.006, 0.035, lum);
      vec3 naturalColor = clamp(src * 1.28, 0.0, 1.0);
      vec3 background = vec3(0.004, 0.007, 0.009);
      vec3 finalColor = mix(background, naturalColor, ink * surfaceVisibility);
      finalColor = pow(max(finalColor, vec3(0.0)), vec3(1.0 / 2.2));
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `,
  depthTest: false, depthWrite: false, toneMapped: false,
});
const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMaterial);
postScene.add(postQuad);

let gridW = 220, gridH = 100;
function resize() {
  const w = Math.max(320, window.innerWidth);
  const h = Math.max(240, window.innerHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // Dense glyph coverage; cap total cells on low-end devices to protect frame time.
  const cellW = 7.1, cellH = 10.1;
  const budget = matchMedia('(max-width: 900px)').matches ? 17500 : 28500;
  let nextW = Math.max(125, Math.min(300, Math.floor(w / cellW)));
  let nextH = Math.max(65, Math.min(170, Math.floor(h / cellH)));
  const cells = nextW * nextH;
  if (cells > budget) { const scale = Math.sqrt(budget / cells); nextW = Math.floor(nextW * scale); nextH = Math.floor(nextH * scale); }
  gridW = nextW; gridH = nextH;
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
  const target = new THREE.Vector3(player.position.x, player.position.y + 1.58, player.position.z);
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
    const bankFactor = 1 - Math.min(1, Math.abs(z - riverCenterZ(x)) / 7.5);
    pos.array[i * 3 + 1] = riverBase[i * 3 + 1] + (Math.sin(x * 0.22 + gameClock * 1.3 + z * 0.65) * 0.075 + Math.cos(x * 0.12 - gameClock * 0.8) * 0.035) * bankFactor;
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
