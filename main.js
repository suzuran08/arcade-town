import * as THREE from 'three';

// ==========================================
// 1. 基本場景、相機、渲染器與燈光設定
// ==========================================
const container = document.getElementById('canvas-container');
const promptEl = document.getElementById('prompt');
const clearBannerEl = document.getElementById('clear-banner');
const fadeOverlayEl = document.getElementById('fade-overlay');
const gameFrameEl = document.getElementById('game-frame');
const mobileFlyControlsEl = document.getElementById('mobile-fly-controls');

// 建立 3D 場景與天空背景色
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 32, 95);

// 建立透視相機
const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  150
);

// 建立 WebGL 渲染器並開啟陰影
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// 環境光（讓暗部不會全黑）
const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
scene.add(ambientLight);

// 太陽光（產生立體陰影）
const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
dirLight.position.set(18, 30, 18);
dirLight.castShadow = true;
dirLight.shadow.camera.left = -25;
dirLight.shadow.camera.right = 25;
dirLight.shadow.camera.top = 25;
dirLight.shadow.camera.bottom = -25;
scene.add(dirLight);

// ==========================================
// 2. 碰撞箱清單（用來擋住主角與機車不穿牆）
// ==========================================
const colliders = [];

// 新增一個平面的方形碰撞箱
function addCollider(centerX, centerZ, width, depth) {
  colliders.push({
    minX: centerX - width / 2,
    maxX: centerX + width / 2,
    minZ: centerZ - depth / 2,
    maxZ: centerZ + depth / 2,
  });
}

// ==========================================
// 3. 建立 40x40 草地、十字道路與水泥鋪裝人行道
// ==========================================
const grass = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x5aa469 })
);
grass.rotation.x = -Math.PI / 2;
grass.receiveShadow = true;
scene.add(grass);

// 十字道路材質
const roadMat = new THREE.MeshStandardMaterial({ color: 0x4a4e5a });

// 東西向道路（寬 4、長 40）
const roadX = new THREE.Mesh(new THREE.PlaneGeometry(40, 4), roadMat);
roadX.rotation.x = -Math.PI / 2;
roadX.position.y = 0.01;
roadX.receiveShadow = true;
scene.add(roadX);

// 南北向道路（寬 4、長 40）
const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(4, 40), roadMat);
roadZ.rotation.x = -Math.PI / 2;
roadZ.position.y = 0.015;
roadZ.receiveShadow = true;
scene.add(roadZ);

// 用 CanvasTexture 畫出水泥鋪裝人行道的地磚紋理
function createSidewalkTexture(repeatX, repeatY) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c5cbd3';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#9aa3af';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

// 建立單段略微墊高的水泥人行道
function addSidewalkSegment(x, z, width, depth) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.12, depth),
    new THREE.MeshStandardMaterial({
      map: createSidewalkTexture(Math.max(1, width / 1.5), Math.max(1, depth / 1.5)),
    })
  );
  mesh.position.set(x, 0.06, z);
  mesh.receiveShadow = true;
  scene.add(mesh);
}

// 東西向道路兩旁的人行道
addSidewalkSegment(-11.8, -2.8, 16.4, 1.6);
addSidewalkSegment(11.8, -2.8, 16.4, 1.6);
addSidewalkSegment(-11.8, 2.8, 16.4, 1.6);
addSidewalkSegment(11.8, 2.8, 16.4, 1.6);

// 南北向道路兩旁的人行道
addSidewalkSegment(-2.8, -6.3, 1.6, 5.4);
addSidewalkSegment(2.8, -6.3, 1.6, 5.4);
addSidewalkSegment(-2.8, 11.8, 1.6, 16.4);
addSidewalkSegment(2.8, 11.8, 1.6, 16.4);

// 四個路口轉角連接塊
addSidewalkSegment(-2.8, -2.8, 1.6, 1.6);
addSidewalkSegment(2.8, -2.8, 1.6, 1.6);
addSidewalkSegment(-2.8, 2.8, 1.6, 1.6);
addSidewalkSegment(2.8, 2.8, 1.6, 1.6);

// ==========================================
// 4. 建立圖書館、3~10 層樓公寓、公共廁所與 8 棵樹
// ==========================================
function createLibrarySignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#e9c46a';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = '#fefae0';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('圖書館 LIBRARY', canvas.width / 2, canvas.height / 2 + 2);

  return new THREE.CanvasTexture(canvas);
}

// 建立圖書館（放在西北街角 -11, -11）
function createLibrary(x, z) {
  const lib = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 4.4, 5.6),
    new THREE.MeshStandardMaterial({ color: 0xe9dcc9 })
  );
  body.position.y = 2.2;
  body.castShadow = true;
  body.receiveShadow = true;
  lib.add(body);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.5, 6.0),
    new THREE.MeshStandardMaterial({ color: 0x8d6e63 })
  );
  roof.position.y = 4.65;
  roof.castShadow = true;
  lib.add(roof);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xfaf3e0 });
  [-2.2, -0.8, 0.8, 2.2].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.8, 12), pillarMat);
    pillar.position.set(px, 1.9, 2.95);
    pillar.castShadow = true;
    lib.add(pillar);
  });

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.1, 0.25),
    new THREE.MeshStandardMaterial({ map: createLibrarySignTexture() })
  );
  sign.position.set(0, 5.4, 2.8);
  lib.add(sign);

  lib.position.set(x, 0, z);
  scene.add(lib);
  addCollider(x, z, 7.2, 6.2);
}

// 用 CanvasTexture 畫出公寓外牆與多樓層窗戶
function createApartmentTexture(floors, wallColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = Math.max(256, floors * 64);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const floorH = canvas.height / floors;
  for (let f = 0; f < floors; f++) {
    const y = f * floorH;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.fillRect(0, y, canvas.width, 4);

    for (let col = 0; col < 3; col++) {
      const wx = 24 + col * 76;
      const wy = y + floorH * 0.22;
      const ww = 52;
      const wh = floorH * 0.56;

      ctx.fillStyle = '#334155';
      ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(wx, wy, ww, wh);
    }
  }
  return new THREE.CanvasTexture(canvas);
}

// 建立 3~10 層樓公寓（含面向道路的大門）
function createApartment(x, z, floors, wallColor, doorFaceZ) {
  const apt = new THREE.Group();
  const floorHeight = 1.45;
  const totalHeight = floors * floorHeight;

  const sideMat = new THREE.MeshStandardMaterial({
    map: createApartmentTexture(floors, wallColor),
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x64748b });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, totalHeight, 5.6),
    [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat]
  );
  body.position.y = totalHeight / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  apt.add(body);

  const doorZ = doorFaceZ * 2.82;
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.2, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  doorMesh.position.set(0, 1.1, doorZ);
  apt.add(doorMesh);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.16, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x475569 })
  );
  canopy.position.set(0, 2.3, doorFaceZ * 3.15);
  apt.add(canopy);

  const roofBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.1, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
  );
  roofBox.position.set(-1.1, totalHeight + 0.55, -1.0);
  apt.add(roofBox);

  const waterTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.0, 12),
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.4, roughness: 0.3 })
  );
  waterTank.position.set(1.3, totalHeight + 0.5, 1.1);
  apt.add(waterTank);

  apt.position.set(x, 0, z);
  scene.add(apt);
  addCollider(x, z, 5.8, 5.8);
}

// 1 棟圖書館 + 3 棟 3~10 層樓公寓
createLibrary(-11, -11);
createApartment(11, -11, 4, '#e2e8f0', 1);
createApartment(-11, 11, 7, '#fde68a', -1);
createApartment(11, 11, 9, '#fecaca', -1);

const apartmentDoors = [
  { door: new THREE.Vector3(11, 0, -7.8), sidewalk: new THREE.Vector3(11, 0.12, -2.8) },
  { door: new THREE.Vector3(-11, 0, 7.8), sidewalk: new THREE.Vector3(-11, 0.12, 2.8) },
  { door: new THREE.Vector3(11, 0, 7.8), sidewalk: new THREE.Vector3(11, 0.12, 2.8) },
];

// ==========================================
// 4.5 新增「公共廁所」（停在路邊 5.8, 6.5，面向道路）
// ==========================================
const toiletX = 5.8;
const toiletZ = 6.5;
const toiletGroup = new THREE.Group();
toiletGroup.position.set(toiletX, 0, toiletZ);

// 用 CanvasTexture 畫出「WC 公共廁所」招牌
function createToiletSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WC 公共廁所', canvas.width / 2, canvas.height / 2 + 2);

  return new THREE.CanvasTexture(canvas);
}

// 廁所主體（白藍磁磚風）
const toiletBody = new THREE.Mesh(
  new THREE.BoxGeometry(3.0, 3.0, 3.2),
  new THREE.MeshStandardMaterial({ color: 0xf1f5f9 })
);
toiletBody.position.y = 1.5;
toiletBody.castShadow = true;
toiletBody.receiveShadow = true;
toiletGroup.add(toiletBody);

// 藍色屋頂
const toiletRoof = new THREE.Mesh(
  new THREE.BoxGeometry(3.3, 0.35, 3.5),
  new THREE.MeshStandardMaterial({ color: 0x0369a1 })
);
toiletRoof.position.y = 3.15;
toiletGroup.add(toiletRoof);

// 屋頂招牌（朝向 -X 道路方向）
const toiletSign = new THREE.Mesh(
  new THREE.BoxGeometry(0.2, 0.9, 2.8),
  new THREE.MeshStandardMaterial({ map: createToiletSignTexture() })
);
toiletSign.position.set(-1.55, 3.75, 0);
toiletGroup.add(toiletSign);

// 廁所門（朝向 -X 道路方向）
const toiletDoor = new THREE.Mesh(
  new THREE.BoxGeometry(0.12, 2.2, 1.2),
  new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
);
toiletDoor.position.set(-1.51, 1.1, 0);
toiletGroup.add(toiletDoor);

// 門把
const toiletKnob = new THREE.Mesh(
  new THREE.SphereGeometry(0.08, 8, 8),
  new THREE.MeshStandardMaterial({ color: 0xfacc15 })
);
toiletKnob.position.set(-1.6, 1.05, 0.42);
toiletGroup.add(toiletKnob);

scene.add(toiletGroup);
addCollider(toiletX, toiletZ, 3.2, 3.4);

// 廁所門口互動座標（就在東側人行道旁）
const toiletTriggerPos = new THREE.Vector3(toiletX - 2.3, 0, toiletZ);

// 建立樹木函式
function createTree(x, z) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.35, 1.8, 8),
    new THREE.MeshStandardMaterial({ color: 0x6f4e37 })
  );
  trunk.position.y = 0.9;
  trunk.castShadow = true;
  tree.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x2b9348 })
  );
  leaves.position.y = 2.4;
  leaves.castShadow = true;
  tree.add(leaves);

  tree.position.set(x, 0, z);
  scene.add(tree);
  addCollider(x, z, 0.9, 0.9);
}

// 8 棵樹（原本 6,6 的樹移到 6,15 讓出位置給公共廁所）
const treePositions = [
  [-6, -5], [6, -5],
  [-6, 6],  [6, 15],
  [-16, -5], [16, -5],
  [-16, 6],  [16, 6],
];
treePositions.forEach(([tx, tz]) => createTree(tx, tz));

// ==========================================
// 5. 建立「電玩店」與 CanvasTexture 霓虹招牌、可轉動的門
// ==========================================
const arcadeX = 0;
const arcadeZ = -12;
const arcadeGroup = new THREE.Group();
arcadeGroup.position.set(arcadeX, 0, arcadeZ);

const arcadeBody = new THREE.Mesh(
  new THREE.BoxGeometry(8, 5, 6),
  new THREE.MeshStandardMaterial({ color: 0x3b185f })
);
arcadeBody.position.y = 2.5;
arcadeBody.castShadow = true;
arcadeBody.receiveShadow = true;
arcadeGroup.add(arcadeBody);

const arcadeRoofTrim = new THREE.Mesh(
  new THREE.BoxGeometry(8.4, 0.4, 6.4),
  new THREE.MeshStandardMaterial({ color: 0x240046 })
);
arcadeRoofTrim.position.y = 5.1;
arcadeGroup.add(arcadeRoofTrim);

function createNeonSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#140826';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#ff4fd8';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff2ec4';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ff7be5';
  ctx.fillText('GAME 電玩店', canvas.width / 2, canvas.height / 2 + 4);

  return new THREE.CanvasTexture(canvas);
}

const signMesh = new THREE.Mesh(
  new THREE.BoxGeometry(6.2, 1.8, 0.3),
  new THREE.MeshStandardMaterial({
    map: createNeonSignTexture(),
    emissive: 0x550044,
  })
);
signMesh.position.set(0, 6.2, 2.8);
arcadeGroup.add(signMesh);

const doorwayHole = new THREE.Mesh(
  new THREE.PlaneGeometry(1.7, 2.7),
  new THREE.MeshBasicMaterial({ color: 0x090512 })
);
doorwayHole.position.set(0, 1.35, 3.01);
arcadeGroup.add(doorwayHole);

const doorPivot = new THREE.Group();
doorPivot.position.set(-0.85, 0, 3.03);

const doorMesh = new THREE.Mesh(
  new THREE.BoxGeometry(1.7, 2.7, 0.12),
  new THREE.MeshStandardMaterial({ color: 0xff4fd8 })
);
doorMesh.position.set(0.85, 1.35, 0);
doorMesh.castShadow = true;
doorPivot.add(doorMesh);

const doorKnob = new THREE.Mesh(
  new THREE.SphereGeometry(0.1, 8, 8),
  new THREE.MeshStandardMaterial({ color: 0xffd166 })
);
doorKnob.position.set(1.45, 1.3, 0.1);
doorPivot.add(doorKnob);

arcadeGroup.add(doorPivot);
scene.add(arcadeGroup);

addCollider(arcadeX, arcadeZ, 8.2, 6.2);
const doorTriggerPos = new THREE.Vector3(arcadeX, 0, arcadeZ + 3.4);

// ==========================================
// 6. 共用角色、機車與掃把建造函式
// ==========================================
const sharedCharGeo = {
  torso: new THREE.BoxGeometry(0.7, 0.9, 0.45),
  head: new THREE.SphereGeometry(0.32, 10, 10),
  arm: new THREE.CylinderGeometry(0.11, 0.11, 0.75, 6),
  leg: new THREE.CylinderGeometry(0.13, 0.13, 0.8, 6),
};
const sharedSkinMat = new THREE.MeshStandardMaterial({ color: 0xffd6a5 });
const shirtPalette = [0xef4444, 0x10b981, 0x8b5cf6, 0xf97316, 0x06b6d4, 0xec4899, 0xeab308];
const pantsPalette = [0x1e293b, 0x334155, 0x3f6212, 0x4c1d95, 0x7c2d12];
const shirtMats = shirtPalette.map((c) => new THREE.MeshStandardMaterial({ color: c }));
const pantsMats = pantsPalette.map((c) => new THREE.MeshStandardMaterial({ color: c }));

function createCharacterModel(shirtMat, pantsMat, hasRedHat = false, castShadow = false) {
  const charGroup = new THREE.Group();

  const torso = new THREE.Mesh(sharedCharGeo.torso, shirtMat);
  torso.position.y = 1.25;
  torso.castShadow = castShadow;
  charGroup.add(torso);

  const head = new THREE.Mesh(sharedCharGeo.head, sharedSkinMat);
  head.position.y = 2.02;
  head.castShadow = castShadow;
  charGroup.add(head);

  if (hasRedHat) {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xe63946 });
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.25, 12), hatMat);
    hatTop.position.y = 2.28;
    charGroup.add(hatTop);

    const hatBrim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.65), hatMat);
    hatBrim.position.set(0, 2.18, -0.1);
    charGroup.add(hatBrim);
  }

  function makeLimb(geo, mat, length, x, y) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = -length / 2;
    mesh.castShadow = castShadow;
    pivot.add(mesh);
    charGroup.add(pivot);
    return pivot;
  }

  const leftArm = makeLimb(sharedCharGeo.arm, sharedSkinMat, 0.75, -0.48, 1.62);
  const rightArm = makeLimb(sharedCharGeo.arm, sharedSkinMat, 0.75, 0.48, 1.62);
  const leftLeg = makeLimb(sharedCharGeo.leg, pantsMat, 0.8, -0.18, 0.8);
  const rightLeg = makeLimb(sharedCharGeo.leg, pantsMat, 0.8, 0.18, 0.8);

  return { group: charGroup, leftArm, rightArm, leftLeg, rightLeg };
}

function createMotorcycleModel(bodyColor) {
  const bike = new THREE.Group();
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1f2937 });
  const bikeBodyMat = new THREE.MeshStandardMaterial({ color: bodyColor });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x374151 });

  const frontWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 14), wheelMat);
  frontWheel.rotation.z = Math.PI / 2;
  frontWheel.position.set(0, 0.36, -0.78);
  frontWheel.castShadow = true;
  bike.add(frontWheel);

  const rearWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 14), wheelMat);
  rearWheel.rotation.z = Math.PI / 2;
  rearWheel.position.set(0, 0.36, 0.78);
  rearWheel.castShadow = true;
  bike.add(rearWheel);

  const bikeFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.45, 1.55), bikeBodyMat);
  bikeFrame.position.set(0, 0.68, 0);
  bikeFrame.castShadow = true;
  bike.add(bikeFrame);

  const bikeSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.75), darkMetalMat);
  bikeSeat.position.set(0, 0.96, 0.2);
  bike.add(bikeSeat);

  const bikeFront = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.24), bikeBodyMat);
  bikeFront.position.set(0, 0.86, -0.68);
  bikeFront.rotation.x = 0.22;
  bike.add(bikeFront);

  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), darkMetalMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 1.18, -0.62);
  bike.add(handleBar);

  const headLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xca8a04 })
  );
  headLight.position.set(0, 1.0, -0.82);
  bike.add(headLight);

  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.1, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b })
  );
  tailLight.position.set(0, 0.85, 0.8);
  bike.add(tailLight);

  return { group: bike, frontWheel, rearWheel };
}

function createBroomstickModel(bandColor = 0xdc2626) {
  const broom = new THREE.Group();

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 2.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b })
  );
  handle.rotation.x = Math.PI / 2;
  broom.add(handle);

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: bandColor, emissive: bandColor === 0xfacc15 ? 0x664d00 : 0x000000 })
  );
  band.rotation.x = Math.PI / 2;
  band.position.z = 0.82;
  broom.add(band);

  const bristles = new THREE.Mesh(
    new THREE.ConeGeometry(0.3, 0.9, 10),
    new THREE.MeshStandardMaterial({ color: 0xd9a05b })
  );
  bristles.rotation.x = -Math.PI / 2;
  bristles.position.z = 1.28;
  broom.add(bristles);

  return broom;
}

const PLAYER_HEIGHT = 2.4;
const playerModel = createCharacterModel(
  new THREE.MeshStandardMaterial({ color: 0x3a86ff }),
  new THREE.MeshStandardMaterial({ color: 0x1d3557 }),
  true,
  true
);
const player = playerModel.group;
const { leftArm, rightArm, leftLeg, rightLeg } = playerModel;
player.position.set(0, 0, 4);
scene.add(player);

const playerBikeModel = createMotorcycleModel(0xf59e0b);
const motorcycle = playerBikeModel.group;
const { frontWheel, rearWheel } = playerBikeModel;
motorcycle.position.set(2.4, 0, 2.5);
scene.add(motorcycle);

const playerBroom = createBroomstickModel(0xfacc15);
playerBroom.position.set(-2.2, 0.75, 2.5);
scene.add(playerBroom);

// ==========================================
// 7. 生成 300 位縮小一半的行人（出發點與終點皆為公寓門口）
// ==========================================
function buildApartmentPath(fromIdx, toIdx, lateralOffset) {
  const start = apartmentDoors[fromIdx];
  const end = apartmentDoors[toIdx];
  const pts = [
    start.door.clone().add(new THREE.Vector3(lateralOffset * 0.6, 0, 0)),
    start.sidewalk.clone().add(new THREE.Vector3(0, 0, lateralOffset)),
  ];

  if (start.sidewalk.x !== end.sidewalk.x && start.sidewalk.z !== end.sidewalk.z) {
    pts.push(new THREE.Vector3(2.8, 0.12, start.sidewalk.z + lateralOffset));
    pts.push(new THREE.Vector3(2.8, 0.12, end.sidewalk.z + lateralOffset));
  }

  pts.push(end.sidewalk.clone().add(new THREE.Vector3(0, 0, lateralOffset)));
  pts.push(end.door.clone().add(new THREE.Vector3(lateralOffset * 0.6, 0, 0)));
  return pts;
}

const pedestrians = [];
for (let i = 0; i < 300; i++) {
  const npc = createCharacterModel(
    shirtMats[i % shirtMats.length],
    pantsMats[i % pantsMats.length],
    false,
    false
  );
  npc.group.scale.set(0.5, 0.5, 0.5);

  const fromIdx = i % apartmentDoors.length;
  const toIdx = (fromIdx + 1 + (i % 2)) % apartmentDoors.length;
  const lateralOffset = ((i % 7) - 3) * 0.18;
  const path = buildApartmentPath(fromIdx, toIdx, lateralOffset);

  const startSeg = Math.floor(Math.random() * (path.length - 1));
  const t = Math.random();
  npc.group.position.lerpVectors(path[startSeg], path[startSeg + 1], t);

  scene.add(npc.group);
  pedestrians.push({
    ...npc,
    fromIdx,
    toIdx,
    lateralOffset,
    path,
    targetIdx: startSeg + 1,
    speed: 1.2 + Math.random() * 1.1,
    phase: Math.random() * Math.PI * 2,
  });
}

// ==========================================
// 8. 生成 10 位騎掃把在空中飛行的民眾（飛行高度為玩家的 3 倍高）
// ==========================================
const BROOM_FLY_HEIGHT = PLAYER_HEIGHT * 3;
const broomRiders = [];

for (let i = 0; i < 10; i++) {
  const broom = createBroomstickModel(0xdc2626);
  const rider = createCharacterModel(
    shirtMats[(i + 2) % shirtMats.length],
    pantsMats[i % pantsMats.length],
    false,
    false
  );

  rider.group.scale.set(0.5, 0.5, 0.5);
  rider.group.position.set(0, -0.15, 0.1);
  rider.leftArm.rotation.x = -1.1;
  rider.rightArm.rotation.x = -1.1;
  rider.leftLeg.rotation.x = -0.5;
  rider.rightLeg.rotation.x = -0.5;
  broom.add(rider.group);

  const onXRoad = i < 6;
  const dir = i % 2 === 0 ? 1 : -1;
  const speed = 6.0 + (i % 4) * 1.2;

  if (onXRoad) {
    const laneZ = dir > 0 ? 1.2 : -1.2;
    const startX = -17 + (i / 6) * 34;
    broom.position.set(startX, BROOM_FLY_HEIGHT, laneZ);
    broom.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
  } else {
    const laneX = dir > 0 ? -1.2 : 1.2;
    const startZ = -15 + ((i - 6) / 4) * 30;
    broom.position.set(laneX, BROOM_FLY_HEIGHT, startZ);
    broom.rotation.y = dir > 0 ? Math.PI : 0;
  }

  scene.add(broom);
  broomRiders.push({
    group: broom,
    axis: onXRoad ? 'x' : 'z',
    dir,
    speed,
    phase: i * 0.9,
    minBound: -19.5,
    maxBound: 19.5,
  });
}

// ==========================================
// 9. 鍵盤與手機觸控輸入控制
// ==========================================
const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  ascend: false, // 飛行時為上升，在廁所裡為「施力」
  descend: false,
};

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'arrowup' || key === 'w') input.up = true;
  if (key === 'arrowdown' || key === 's') input.down = true;
  if (key === 'arrowleft' || key === 'a') input.left = true;
  if (key === 'arrowright' || key === 'd') input.right = true;
  if (e.code === 'Space') {
    e.preventDefault();
    input.ascend = true;
  }
  if (key === 'shift') input.descend = true;
  if (key === 'e') handleActionKey();
  if (key === 'f') toggleMotorcycle();
  if (key === 'g') toggleBroom();
});

window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'arrowup' || key === 'w') input.up = false;
  if (key === 'arrowdown' || key === 's') input.down = false;
  if (key === 'arrowleft' || key === 'a') input.left = false;
  if (key === 'arrowright' || key === 'd') input.right = false;
  if (e.code === 'Space') input.ascend = false;
  if (key === 'shift') input.descend = false;
});

function bindTouchButton(id, keyName) {
  const btn = document.getElementById(id);
  const start = (e) => { e.preventDefault(); input[keyName] = true; };
  const end = (e) => { e.preventDefault(); input[keyName] = false; };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', end);
  btn.addEventListener('pointerleave', end);
  btn.addEventListener('pointercancel', end);
}

bindTouchButton('btn-up', 'up');
bindTouchButton('btn-down', 'down');
bindTouchButton('btn-left', 'left');
bindTouchButton('btn-right', 'right');
bindTouchButton('btn-ascend', 'ascend');
bindTouchButton('btn-descend', 'descend');

document.getElementById('btn-action').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  handleActionKey();
});

document.getElementById('btn-vehicle').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  toggleMotorcycle();
});

document.getElementById('btn-broom').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  toggleBroom();
});

// ==========================================
// 10. 遊戲流程狀態機（走路 / 騎車 / 飛行 / 上廁所 / 開門 / 玩遊戲）
// ==========================================
let gameState = 'WALKING'; // WALKING | RIDING | FLYING | USING_TOILET | OPENING_DOOR | ENTERING | PLAYING_GAME | EXITING | CELEBRATING | CLOSING_DOOR
let walkTime = 0;
let celebrateTime = 0;
let broomHoverTime = 0;
let poopProgress = 0; // 拉屎施力進度 0 ~ 100
let nearDoor = false;
let nearBike = false;
let nearBroom = false;
let nearToilet = false;
let bannerTimer = null;

// 顯示上方橫幅訊息的共用函式
function showBanner(text, durationMs = 4000) {
  clearBannerEl.textContent = text;
  clearBannerEl.classList.remove('hidden');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    clearBannerEl.classList.add('hidden');
  }, durationMs);
}

// 按 E 鍵：開電玩店門、進入公共廁所或離開公共廁所
function handleActionKey() {
  if (gameState === 'WALKING' && nearDoor) {
    gameState = 'OPENING_DOOR';
    promptEl.classList.add('hidden');
  } else if (gameState === 'WALKING' && nearToilet) {
    // 進入公共廁所
    gameState = 'USING_TOILET';
    poopProgress = 0;
    player.visible = false; // 進到廁所隔間內關門
    mobileFlyControlsEl.classList.remove('hidden'); // 手機版可按住 ▲ 施力
  } else if (gameState === 'USING_TOILET') {
    exitToilet(false);
  }
}

// 離開公共廁所
function exitToilet(completed) {
  player.visible = true;
  player.position.set(toiletTriggerPos.x, 0, toiletTriggerPos.z);
  player.rotation.y = Math.PI / 2; // 面向馬路走出
  toiletGroup.position.set(toiletX, 0, toiletZ); // 還原廁所抖動位移
  mobileFlyControlsEl.classList.add('hidden');
  gameState = 'WALKING';

  if (completed) {
    showBanner('暢快解放！神清氣爽！', 3500);
  }
}

// 按 F 上下機車
function toggleMotorcycle() {
  if (gameState === 'WALKING' && nearBike) {
    gameState = 'RIDING';
    motorcycle.add(player);
    player.position.set(0, 0.35, 0.15);
    player.rotation.set(0, 0, 0);

    leftArm.rotation.x = -1.05;
    rightArm.rotation.x = -1.05;
    leftLeg.rotation.x = -0.6;
    rightLeg.rotation.x = -0.6;
  } else if (gameState === 'RIDING') {
    const leftOffset = new THREE.Vector3(-1.1, 0, 0).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      motorcycle.rotation.y
    );
    const rightOffset = new THREE.Vector3(1.1, 0, 0).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      motorcycle.rotation.y
    );

    let exitPos = motorcycle.position.clone().add(leftOffset);
    if (isBlocked(exitPos.x, exitPos.z, 0.45)) {
      exitPos = motorcycle.position.clone().add(rightOffset);
    }

    scene.add(player);
    player.position.set(exitPos.x, 0, exitPos.z);
    player.rotation.y = motorcycle.rotation.y;

    leftArm.rotation.x = 0;
    rightArm.rotation.x = 0;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;

    gameState = 'WALKING';
  }
}

// 按 G 騎上或離開魔法掃把
function toggleBroom() {
  if (gameState === 'WALKING' && nearBroom) {
    gameState = 'FLYING';
    playerBroom.add(player);
    player.position.set(0, -0.35, 0.15);
    player.rotation.set(0, 0, 0);

    leftArm.rotation.x = -1.15;
    rightArm.rotation.x = -1.15;
    leftLeg.rotation.x = -0.5;
    rightLeg.rotation.x = -0.5;

    playerBroom.position.y = Math.max(playerBroom.position.y, 1.5);
    mobileFlyControlsEl.classList.remove('hidden');
  } else if (gameState === 'FLYING') {
    if (isBlocked(playerBroom.position.x, playerBroom.position.z, 0.6)) {
      promptEl.textContent = '請飛到空曠處再按 G 降落';
      promptEl.classList.remove('hidden');
      return;
    }

    playerBroom.position.y = 0.75;
    scene.add(player);
    player.position.set(playerBroom.position.x + 1.0, 0, playerBroom.position.z);
    if (isBlocked(player.position.x, player.position.z, 0.45)) {
      player.position.set(playerBroom.position.x, 0, playerBroom.position.z);
    }
    player.rotation.y = playerBroom.rotation.y;

    leftArm.rotation.x = 0;
    rightArm.rotation.x = 0;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;

    mobileFlyControlsEl.classList.add('hidden');
    gameState = 'WALKING';
  }
}

function isBlocked(x, z, radius = 0.45) {
  if (x < -19 || x > 19 || z < -19 || z > 19) return true;
  for (const box of colliders) {
    if (x + radius > box.minX && x - radius < box.maxX && z + radius > box.minZ && z - radius < box.maxZ) {
      return true;
    }
  }
  return false;
}

function launchMiniGame() {
  gameState = 'PLAYING_GAME';
  gameFrameEl.classList.remove('hidden');
  gameFrameEl.src = 'game/index.html';
  gameFrameEl.onload = () => {
    gameFrameEl.focus();
    if (gameFrameEl.contentWindow) {
      gameFrameEl.contentWindow.focus();
    }
  };
}

window.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'game-cleared' && gameState === 'PLAYING_GAME') {
    const score = event.data.score ?? 0;

    gameFrameEl.classList.add('hidden');
    gameFrameEl.src = 'about:blank';
    fadeOverlayEl.classList.remove('active');

    showBanner(`闖關完成！得分 ${score} / 3`, 5000);

    player.position.set(arcadeX, 0, arcadeZ + 2.2);
    player.rotation.y = Math.PI;
    doorPivot.rotation.y = -Math.PI * 0.6;
    gameState = 'EXITING';
    window.focus();
  }
});

// ==========================================
// 11. 主動畫迴圈（更新主角、NPC、廁所施力發抖與相機）
// ==========================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // 更新 300 位縮小行人
  for (const p of pedestrians) {
    p.phase += dt * p.speed * 5.5;
    const swing = Math.sin(p.phase) * 0.6;
    p.leftArm.rotation.x = swing;
    p.rightArm.rotation.x = -swing;
    p.leftLeg.rotation.x = -swing;
    p.rightLeg.rotation.x = swing;

    const target = p.path[p.targetIdx];
    const dx = target.x - p.group.position.x;
    const dz = target.z - p.group.position.z;
    const dist = Math.hypot(dx, dz);
    const step = p.speed * dt;

    if (dist <= step) {
      p.group.position.copy(target);
      p.targetIdx++;

      if (p.targetIdx >= p.path.length) {
        p.fromIdx = p.toIdx;
        p.toIdx = (p.fromIdx + 1 + Math.floor(Math.random() * (apartmentDoors.length - 1))) % apartmentDoors.length;
        p.path = buildApartmentPath(p.fromIdx, p.toIdx, p.lateralOffset);
        p.targetIdx = 1;
      }
    } else {
      p.group.position.x += (dx / dist) * step;
      p.group.position.z += (dz / dist) * step;
      p.group.position.y = target.y;
      p.group.rotation.y = Math.atan2(-dx, -dz);
    }
  }

  // 更新 10 位騎掃把在空中飛行的民眾
  for (const r of broomRiders) {
    r.phase += dt * 3.2;
    r.group.position.y = BROOM_FLY_HEIGHT + Math.sin(r.phase) * 0.25;

    if (r.axis === 'x') {
      r.group.position.x += r.dir * r.speed * dt;
      if (r.group.position.x > r.maxBound) r.group.position.x = r.minBound;
      else if (r.group.position.x < r.minBound) r.group.position.x = r.maxBound;
    } else {
      r.group.position.z += r.dir * r.speed * dt;
      if (r.group.position.z > r.maxBound) r.group.position.z = r.minBound;
      else if (r.group.position.z < r.minBound) r.group.position.z = r.maxBound;
    }
  }

  // 主角未騎掃把時，讓掃把在路邊懸浮
  if (gameState !== 'FLYING') {
    broomHoverTime += dt * 3;
    playerBroom.position.y = 0.75 + Math.sin(broomHoverTime) * 0.1;
  }

  // 更新主角狀態
  if (gameState === 'WALKING') {
    const turnSpeed = 2.6;
    if (input.left) player.rotation.y += turnSpeed * dt;
    if (input.right) player.rotation.y -= turnSpeed * dt;

    const moveSpeed = 5.5;
    let moveDir = 0;
    if (input.up) moveDir += 1;
    if (input.down) moveDir -= 1;

    if (moveDir !== 0) {
      const dx = -Math.sin(player.rotation.y) * moveSpeed * moveDir * dt;
      const dz = -Math.cos(player.rotation.y) * moveSpeed * moveDir * dt;

      if (!isBlocked(player.position.x + dx, player.position.z, 0.45)) {
        player.position.x += dx;
      }
      if (!isBlocked(player.position.x, player.position.z + dz, 0.45)) {
        player.position.z += dz;
      }

      walkTime += dt * 10;
      const swing = Math.sin(walkTime) * 0.7;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x = -swing;
      rightLeg.rotation.x = swing;
    } else {
      leftArm.rotation.x = 0;
      rightArm.rotation.x = 0;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
    }

    // 判斷靠近電玩店、公共廁所、掃把或機車
    nearDoor = player.position.distanceTo(doorTriggerPos) <= 2.0;
    nearToilet = player.position.distanceTo(toiletTriggerPos) <= 2.2;
    nearBike = player.position.distanceTo(motorcycle.position) <= 2.2;
    const distToBroom = Math.hypot(
      player.position.x - playerBroom.position.x,
      player.position.z - playerBroom.position.z
    );
    nearBroom = distToBroom <= 2.2;

    if (nearDoor) {
      promptEl.textContent = '按 E 開門';
      promptEl.classList.remove('hidden');
    } else if (nearToilet) {
      promptEl.textContent = '按 E 進入公共廁所';
      promptEl.classList.remove('hidden');
    } else if (nearBroom) {
      promptEl.textContent = '按 G 騎上魔法掃把';
      promptEl.classList.remove('hidden');
    } else if (nearBike) {
      promptEl.textContent = '按 F 騎上機車';
      promptEl.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
    }
  } else if (gameState === 'USING_TOILET') {
    // 在廁所裡按住空白鍵（手機按住 ▲）施力，進度滿 100% 就完成離開
    if (input.ascend) {
      poopProgress = Math.min(100, poopProgress + 34 * dt);
      // 廁所建築本身也跟著微微發抖
      toiletGroup.position.x = toiletX + (Math.random() - 0.5) * 0.18;
      toiletGroup.position.z = toiletZ + (Math.random() - 0.5) * 0.18;
      promptEl.textContent = `用力施力中... ${Math.floor(poopProgress)}%（按 E 提早離開）`;

      if (poopProgress >= 100) {
        exitToilet(true);
      }
    } else {
      toiletGroup.position.set(toiletX, 0, toiletZ);
      promptEl.textContent = `按住 空白鍵 施力 (${Math.floor(poopProgress)}%) / 按 E 離開`;
    }
    promptEl.classList.remove('hidden');
  } else if (gameState === 'RIDING') {
    const bikeTurnSpeed = 2.4;
    const bikeSpeed = 11.5;
    let moveDir = 0;
    if (input.up) moveDir += 1;
    if (input.down) moveDir -= 0.6;

    if (input.left) motorcycle.rotation.y += bikeTurnSpeed * dt;
    if (input.right) motorcycle.rotation.y -= bikeTurnSpeed * dt;

    if (moveDir !== 0) {
      const dx = -Math.sin(motorcycle.rotation.y) * bikeSpeed * moveDir * dt;
      const dz = -Math.cos(motorcycle.rotation.y) * bikeSpeed * moveDir * dt;

      if (!isBlocked(motorcycle.position.x + dx, motorcycle.position.z, 0.75)) {
        motorcycle.position.x += dx;
      }
      if (!isBlocked(motorcycle.position.x, motorcycle.position.z + dz, 0.75)) {
        motorcycle.position.z += dz;
      }

      frontWheel.rotation.x -= moveDir * 12 * dt;
      rearWheel.rotation.x -= moveDir * 12 * dt;
    }

    promptEl.textContent = '按 F 下車';
    promptEl.classList.remove('hidden');
  } else if (gameState === 'FLYING') {
    const flyTurnSpeed = 2.4;
    const flySpeed = 13.0;
    const verticalSpeed = 7.5;

    if (input.left) playerBroom.rotation.y += flyTurnSpeed * dt;
    if (input.right) playerBroom.rotation.y -= flyTurnSpeed * dt;

    let moveDir = 0;
    if (input.up) moveDir += 1;
    if (input.down) moveDir -= 0.6;

    if (moveDir !== 0) {
      const nextX = playerBroom.position.x - Math.sin(playerBroom.rotation.y) * flySpeed * moveDir * dt;
      const nextZ = playerBroom.position.z - Math.cos(playerBroom.rotation.y) * flySpeed * moveDir * dt;
      playerBroom.position.x = THREE.MathUtils.clamp(nextX, -19.5, 19.5);
      playerBroom.position.z = THREE.MathUtils.clamp(nextZ, -19.5, 19.5);
    }

    if (input.ascend) playerBroom.position.y += verticalSpeed * dt;
    if (input.descend) playerBroom.position.y -= verticalSpeed * dt;
    playerBroom.position.y = THREE.MathUtils.clamp(playerBroom.position.y, 0.8, 24);

    promptEl.textContent = '空白鍵上升 / Shift 下降 / 按 G 降落';
    promptEl.classList.remove('hidden');
  } else if (gameState === 'OPENING_DOOR') {
    doorPivot.rotation.y -= 2.5 * dt;
    if (doorPivot.rotation.y <= -Math.PI * 0.6) {
      doorPivot.rotation.y = -Math.PI * 0.6;
      gameState = 'ENTERING';
      fadeOverlayEl.classList.add('active');
    }
  } else if (gameState === 'ENTERING') {
    player.rotation.y = 0;
    player.position.x += (arcadeX - player.position.x) * 5 * dt;
    player.position.z -= 3.5 * dt;

    walkTime += dt * 10;
    const swing = Math.sin(walkTime) * 0.7;
    leftArm.rotation.x = swing;
    rightArm.rotation.x = -swing;
    leftLeg.rotation.x = -swing;
    rightLeg.rotation.x = swing;

    if (player.position.z <= arcadeZ + 1.5) {
      launchMiniGame();
    }
  } else if (gameState === 'EXITING') {
    player.position.z += 5.0 * dt;
    walkTime += dt * 14;
    const swing = Math.sin(walkTime) * 0.85;
    leftArm.rotation.x = swing;
    rightArm.rotation.x = -swing;
    leftLeg.rotation.x = -swing;
    rightLeg.rotation.x = swing;

    if (player.position.z >= arcadeZ + 5.2) {
      celebrateTime = 0;
      gameState = 'CELEBRATING';
    }
  } else if (gameState === 'CELEBRATING') {
    celebrateTime += dt;
    const duration = 1.0;
    const progress = Math.min(celebrateTime / duration, 1);
    player.position.y = Math.sin(progress * Math.PI) * 1.2;
    leftArm.rotation.x = Math.PI;
    rightArm.rotation.x = Math.PI;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;

    if (progress >= 1) {
      player.position.y = 0;
      leftArm.rotation.x = 0;
      rightArm.rotation.x = 0;
      gameState = 'CLOSING_DOOR';
    }
  } else if (gameState === 'CLOSING_DOOR') {
    doorPivot.rotation.y += 2.5 * dt;
    if (doorPivot.rotation.y >= 0) {
      doorPivot.rotation.y = 0;
      gameState = 'WALKING';
    }
  }

  // 相機跟隨與施力畫面發抖特效
  if (gameState === 'USING_TOILET') {
    // 鏡頭對準公共廁所正面，施力時加入隨機震動讓整個畫面發抖
    const baseCamPos = new THREE.Vector3(toiletX - 6.0, 2.6, toiletZ);
    camera.position.lerp(baseCamPos, 0.12);

    const lookTarget = new THREE.Vector3(toiletX, 1.6, toiletZ);
    if (input.ascend) {
      const shake = 0.25 + (poopProgress / 100) * 0.25; // 越用力畫面抖越大
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
      camera.position.z += (Math.random() - 0.5) * shake;
      lookTarget.x += (Math.random() - 0.5) * shake * 0.6;
      lookTarget.y += (Math.random() - 0.5) * shake * 0.6;
    }
    camera.lookAt(lookTarget);
  } else {
    let followTarget = player;
    let camDist = 6.5;
    let camHeight = 4.2;

    if (gameState === 'RIDING') {
      followTarget = motorcycle;
      camDist = 7.8;
    } else if (gameState === 'FLYING') {
      followTarget = playerBroom;
      camDist = 9.5;
      camHeight = 5.0;
    }

    const camOffset = new THREE.Vector3(0, camHeight, camDist).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      followTarget.rotation.y
    );
    const targetCamPos = followTarget.position.clone().add(camOffset);
    camera.position.lerp(targetCamPos, 0.12);
    camera.lookAt(followTarget.position.x, followTarget.position.y + 1.2, followTarget.position.z);
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
