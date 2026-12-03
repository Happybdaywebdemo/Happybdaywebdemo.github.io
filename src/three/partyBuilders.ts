import * as THREE from 'three';

export interface ParticleBurst {
  points: THREE.Points;
  velocities: Float32Array;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface Balloon3D {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
  speed: number;
  popped: boolean;
  wish: string;
}

export interface Cake3DAssembly {
  root: THREE.Group;
  cakeSliceGroup: THREE.Group;
  flames: THREE.Mesh[];
  flameLights: THREE.PointLight[];
  cutGuideRing: THREE.Mesh;
  cutLine: THREE.Mesh;
  candleTopPositions: THREE.Vector3[];
}

export interface Envelope3DAssembly {
  root: THREE.Group;
  flapPivot: THREE.Group;
  hitMesh: THREE.Mesh;
}

function createTextCanvasTexture(
  text: string,
  width: number,
  height: number,
  bgColor: string,
  textColor: string,
  font: string,
  borderColor?: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, width - 8, height - 8);
  }

  ctx.fillStyle = textColor;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoomAndTable(scene: THREE.Scene) {
  // Floor & Party Table surface
  const floorGeo = new THREE.CircleGeometry(18, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x160b06,
    roughness: 0.72,
    metalness: 0.15,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle glowing bronze floor ring around table
  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(2.35, 2.44, 64),
    new THREE.MeshBasicMaterial({
      color: 0xe09f5a,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    })
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.005;
  scene.add(floorRing);

  // Curved warm mahogany backdrop wall
  const wallGeo = new THREE.CylinderGeometry(11, 11, 10, 48, 1, true, Math.PI * 0.65, Math.PI * 0.7);
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x1f0f08,
    roughness: 0.85,
    metalness: 0.1,
    side: THREE.BackSide,
  });
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.set(0, 3.6, 0);
  scene.add(wall);

  // 3D Draped Fairy Light Garlands in background (shared geometry & 3 grouped materials for 60fps)
  const fairyGroup = new THREE.Group();
  const bulbMatList: THREE.MeshStandardMaterial[] = [
    new THREE.MeshStandardMaterial({
      color: 0xffcf87,
      emissive: new THREE.Color(0xffbe66),
      emissiveIntensity: 0,
      roughness: 0.25,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xf29f54,
      emissive: new THREE.Color(0xe07b32),
      emissiveIntensity: 0,
      roughness: 0.25,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xffe2b0,
      emissive: new THREE.Color(0xffca7a),
      emissiveIntensity: 0,
      roughness: 0.25,
    }),
  ];
  const sharedBulbGeo = new THREE.SphereGeometry(0.075, 10, 10);
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x4d2a16, roughness: 0.75 });

  for (let row = 0; row < 2; row++) {
    const pts: THREE.Vector3[] = [];
    const yBase = row === 0 ? 4.3 : 3.55;
    const zBase = row === 0 ? -4.2 : -4.8;
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = -5.5 + t * 11;
      const sag = Math.sin(t * Math.PI * 2) * 0.45;
      pts.push(new THREE.Vector3(x, yBase - Math.abs(sag), zBase));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const wireGeo = new THREE.TubeGeometry(curve, 32, 0.014, 5, false);
    fairyGroup.add(new THREE.Mesh(wireGeo, wireMat));

    const bulbCount = 13;
    for (let b = 0; b < bulbCount; b++) {
      const p = curve.getPoint(b / (bulbCount - 1));
      const bulb = new THREE.Mesh(sharedBulbGeo, bulbMatList[(b + row) % bulbMatList.length]);
      bulb.position.copy(p).add(new THREE.Vector3(0, -0.08, 0));
      fairyGroup.add(bulb);
    }
  }

  scene.add(fairyGroup);

  return { fairyGroup, bulbMatList, floorRing };
}

export function createHangingLamp() {
  const pivot = new THREE.Group();
  pivot.position.set(0, 4.7, 0.6);

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x3b2113, roughness: 0.8 })
  );
  cord.position.y = -1.1;
  pivot.add(cord);

  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.24, 20),
    new THREE.MeshStandardMaterial({ color: 0xc27b3c, metalness: 0.85, roughness: 0.25 })
  );
  socket.position.y = -2.22;
  pivot.add(socket);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffdfaa,
    emissive: new THREE.Color(0xffb454),
    emissiveIntensity: 0.55,
    roughness: 0.15,
    transparent: true,
    opacity: 0.94,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), bulbMat);
  bulb.scale.set(1, 1.22, 1);
  bulb.position.y = -2.52;
  pivot.add(bulb);

  // Invisible larger hit sphere around bulb & socket for instant first-tap detection
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 16, 16),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitMesh.position.y = -2.35;
  pivot.add(hitMesh);

  const bulbLight = new THREE.PointLight(0xffb454, 1.8, 7, 1.8);
  bulbLight.position.y = -2.52;
  pivot.add(bulbLight);

  return { pivot, bulbMat, bulbLight, hitMesh };
}

export function create3DBalloons(): Balloon3D[] {
  const configs = [
    { pos: [-1.35, 2.55, -0.35], color: 0xd99348, wish: '18 & Shining ✨' },
    { pos: [1.35, 2.6, -0.45], color: 0xb8682f, wish: 'Pure Joy ✨' },
    { pos: [-0.95, 3.45, -1.0], color: 0xf4c98c, wish: 'Endless Smiles' },
    { pos: [0.95, 3.4, -0.95], color: 0x994a20, wish: 'Peace & Warmth' },
    { pos: [-1.45, 1.45, 0.25], color: 0xe2a668, wish: 'Bright Days Ahead' },
    { pos: [1.45, 1.5, 0.2], color: 0x733213, wish: 'Stay Kind & Bold' },
    { pos: [-0.38, 2.25, -1.15], color: 0xffd79c, wish: 'Big Dreams' },
    { pos: [0.45, 1.75, -0.95], color: 0xc4773b, wish: 'Make a Wish!' },
  ];

  // Shared geometries across all 8 balloons for minimal GPU memory & fast startup
  const sharedBodyGeo = new THREE.SphereGeometry(0.42, 20, 20);
  const sharedKnotGeo = new THREE.ConeGeometry(0.07, 0.1, 10);
  const sharedStringCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.52, 0),
    new THREE.Vector3(0.05, -0.85, 0.03),
    new THREE.Vector3(-0.04, -1.2, -0.02),
    new THREE.Vector3(0.02, -1.5, 0),
  ]);
  const sharedStringGeo = new THREE.TubeGeometry(sharedStringCurve, 10, 0.008, 5, false);
  const sharedStringMat = new THREE.MeshBasicMaterial({
    color: 0xf5d6a7,
    transparent: true,
    opacity: 0.65,
  });
  const sharedHitGeo = new THREE.SphereGeometry(0.64, 10, 10);
  const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });

  return configs.map((cfg, idx) => {
    const group = new THREE.Group();
    group.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);

    const mat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      roughness: 0.18,
      metalness: 0.48,
      emissive: new THREE.Color(cfg.color),
      emissiveIntensity: 0.12,
    });

    const body = new THREE.Mesh(sharedBodyGeo, mat);
    body.scale.set(0.92, 1.16, 0.92);
    group.add(body);

    const knot = new THREE.Mesh(sharedKnotGeo, mat);
    knot.position.y = -0.5;
    group.add(knot);

    const stringMesh = new THREE.Mesh(sharedStringGeo, sharedStringMat);
    group.add(stringMesh);

    const hitMesh = new THREE.Mesh(sharedHitGeo, sharedHitMat);
    hitMesh.userData = { balloonIndex: idx };
    group.add(hitMesh);

    return {
      group,
      hitMesh,
      basePos: new THREE.Vector3(cfg.pos[0], cfg.pos[1], cfg.pos[2]),
      phase: idx * 0.9,
      speed: 1.35 + (idx % 3) * 0.25,
      popped: false,
      wish: cfg.wish,
    };
  });
}

function createNumberCandleMesh(digit: '1' | '8', goldMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  if (digit === '1') {
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.09), goldMat);
    stem.position.y = 0.28;
    const serif = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.09), goldMat);
    serif.position.set(-0.05, 0.49, 0);
    serif.rotation.z = 0.4;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.1), goldMat);
    base.position.y = 0.04;
    g.add(stem, serif, base);
  } else {
    const topLoop = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.045, 14, 28), goldMat);
    topLoop.position.y = 0.42;
    const botLoop = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.048, 14, 28), goldMat);
    botLoop.position.y = 0.17;
    g.add(topLoop, botLoop);
  }
  return g;
}

export function create3DCakeAssembly(): Cake3DAssembly {
  const root = new THREE.Group();

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd48e4d,
    metalness: 0.85,
    roughness: 0.24,
  });

  const spongeMat = new THREE.MeshStandardMaterial({
    color: 0x3b1a0c,
    roughness: 0.68,
    metalness: 0.08,
  });

  const insideSpongeMat = new THREE.MeshStandardMaterial({
    color: 0x4f2411,
    roughness: 0.78,
  });

  const caramelCreamMat = new THREE.MeshStandardMaterial({
    color: 0xe6a35c,
    roughness: 0.28,
    metalness: 0.14,
  });

  const toastedCreamMat = new THREE.MeshStandardMaterial({
    color: 0xfff0da,
    roughness: 0.35,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf80,
    metalness: 0.9,
    roughness: 0.18,
    emissive: new THREE.Color(0x66380a),
    emissiveIntensity: 0.25,
  });

  // 1. Pedestal Stand
  const standFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 0.12, 48), bronzeMat);
  standFoot.position.y = 0.06;
  standFoot.receiveShadow = true;
  root.add(standFoot);

  const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.36, 32), bronzeMat);
  standStem.position.y = 0.28;
  root.add(standStem);

  const standPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.68, 0.1, 64), bronzeMat);
  standPlate.position.y = 0.48;
  standPlate.castShadow = true;
  standPlate.receiveShadow = true;
  root.add(standPlate);

  // 2. Main Cake Body (missing a 45-degree front-right wedge so the slice separates cleanly!)
  const SLICE_START = Math.PI * 0.12;
  const SLICE_ARC = Math.PI * 0.24; // ~43 degrees
  const MAIN_START = SLICE_START + SLICE_ARC;
  const MAIN_ARC = Math.PI * 2 - SLICE_ARC;

  // Bottom tier main (y: 0.53 -> 1.28)
  const botGeo = new THREE.CylinderGeometry(1.32, 1.35, 0.75, 56, 1, false, MAIN_START, MAIN_ARC);
  const botMain = new THREE.Mesh(botGeo, spongeMat);
  botMain.position.y = 0.905;
  botMain.castShadow = true;
  botMain.receiveShadow = true;
  root.add(botMain);

  // Inner cut-wall planes on main cake so the gap shows rich caramel-layered sponge!
  const addCutWall = (angle: number, radius: number, height: number, yCenter: number) => {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(radius, height), insideSpongeMat);
    wall.position.set(
      (Math.sin(angle) * radius) / 2,
      yCenter,
      (Math.cos(angle) * radius) / 2
    );
    wall.rotation.y = angle + Math.PI / 2;
    root.add(wall);

    // Cream stripe inside sponge
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(radius * 0.98, 0.08), caramelCreamMat);
    stripe.position.copy(wall.position);
    stripe.rotation.copy(wall.rotation);
    stripe.translateZ(0.005);
    root.add(stripe);
  };

  addCutWall(SLICE_START, 1.33, 0.75, 0.905);
  addCutWall(MAIN_START, 1.33, 0.75, 0.905);

  // Top tier main (y: 1.28 -> 1.93)
  const topGeo = new THREE.CylinderGeometry(0.92, 0.95, 0.65, 56, 1, false, MAIN_START, MAIN_ARC);
  const topMain = new THREE.Mesh(topGeo, spongeMat);
  topMain.position.y = 1.605;
  topMain.castShadow = true;
  topMain.receiveShadow = true;
  root.add(topMain);

  addCutWall(SLICE_START, 0.93, 0.65, 1.605);
  addCutWall(MAIN_START, 0.93, 0.65, 1.605);

  // Top caramel frosting disc (main)
  const topFrosting = new THREE.Mesh(
    new THREE.CylinderGeometry(0.94, 0.94, 0.07, 56, 1, false, MAIN_START, MAIN_ARC),
    caramelCreamMat
  );
  topFrosting.position.y = 1.945;
  root.add(topFrosting);

  // Bottom tier caramel glaze rim (main)
  const botRim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.34, 1.34, 0.08, 56, 1, false, MAIN_START, MAIN_ARC),
    caramelCreamMat
  );
  botRim.position.y = 1.28;
  root.add(botRim);

  // Instanced pearls & caramel drips (2 draw calls total instead of 48!)
  const pearlPositions: THREE.Vector3[] = [];
  const dripMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    if (a > SLICE_START && a < MAIN_START) continue;
    pearlPositions.push(new THREE.Vector3(Math.sin(a) * 1.35, 0.57, Math.cos(a) * 1.35));

    if (i % 2 === 0) {
      dummy.position.set(Math.sin(a) * 1.33, 1.2 - (i % 3) * 0.04, Math.cos(a) * 1.33);
      dummy.scale.set(1, 1.8 + (i % 3) * 0.5, 1);
      dummy.updateMatrix();
      dripMatrices.push(dummy.matrix.clone());
    }
  }

  const pearlInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    toastedCreamMat,
    pearlPositions.length
  );
  pearlPositions.forEach((p, idx) => {
    dummy.position.copy(p);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pearlInst.setMatrixAt(idx, dummy.matrix);
  });
  pearlInst.instanceMatrix.needsUpdate = true;
  root.add(pearlInst);

  const dripInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.065, 8, 8),
    caramelCreamMat,
    dripMatrices.length
  );
  dripMatrices.forEach((m, idx) => dripInst.setMatrixAt(idx, m));
  dripInst.instanceMatrix.needsUpdate = true;
  root.add(dripInst);

  // KAASHVI Front Name Plaque (angled slightly toward camera left-front)
  const plaqueTex = createTextCanvasTexture(
    'KAASHVI • 18',
    512,
    140,
    '#d99348',
    '#240e04',
    'bold 56px Georgia, serif',
    '#fff2d6'
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.26, 0.06),
    new THREE.MeshStandardMaterial({ map: plaqueTex, metalness: 0.45, roughness: 0.3 })
  );
  plaque.position.set(-0.42, 0.92, 1.29);
  plaque.rotation.y = -0.32;
  root.add(plaque);

  // 3. Separable 3D Cake Slice Wedge Group!
  const cakeSliceGroup = new THREE.Group();

  const botSlice = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.35, 0.75, 24, 1, false, SLICE_START, SLICE_ARC),
    spongeMat
  );
  botSlice.position.y = 0.905;
  botSlice.castShadow = true;
  cakeSliceGroup.add(botSlice);

  const topSlice = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.95, 0.65, 24, 1, false, SLICE_START, SLICE_ARC),
    spongeMat
  );
  topSlice.position.y = 1.605;
  topSlice.castShadow = true;
  cakeSliceGroup.add(topSlice);

  const sliceTopFrost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.94, 0.94, 0.07, 24, 1, false, SLICE_START, SLICE_ARC),
    caramelCreamMat
  );
  sliceTopFrost.position.y = 1.945;
  cakeSliceGroup.add(sliceTopFrost);

  const sliceBotFrost = new THREE.Mesh(
    new THREE.CylinderGeometry(1.34, 1.34, 0.08, 24, 1, false, SLICE_START, SLICE_ARC),
    caramelCreamMat
  );
  sliceBotFrost.position.y = 1.28;
  cakeSliceGroup.add(sliceBotFrost);

  // Inner face walls on the separable slice itself
  const addSliceInnerWall = (angle: number, radius: number, height: number, yCenter: number) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(radius, height), insideSpongeMat);
    w.position.set((Math.sin(angle) * radius) / 2, yCenter, (Math.cos(angle) * radius) / 2);
    w.rotation.y = angle + (angle === SLICE_START ? -Math.PI / 2 : Math.PI / 2);
    cakeSliceGroup.add(w);

    const st = new THREE.Mesh(new THREE.PlaneGeometry(radius * 0.96, 0.08), caramelCreamMat);
    st.position.copy(w.position);
    st.rotation.copy(w.rotation);
    st.translateZ(0.006);
    cakeSliceGroup.add(st);
  };
  addSliceInnerWall(SLICE_START, 1.33, 0.75, 0.905);
  addSliceInnerWall(MAIN_START, 1.33, 0.75, 0.905);
  addSliceInnerWall(SLICE_START, 0.93, 0.65, 1.605);
  addSliceInnerWall(MAIN_START, 0.93, 0.65, 1.605);

  root.add(cakeSliceGroup);

  // 4. Sculpted "1" and "8" 3D Candles on Top Tier
  const candleOne = createNumberCandleMesh('1', goldMat);
  candleOne.position.set(-0.24, 1.97, -0.08);
  root.add(candleOne);

  const candleEight = createNumberCandleMesh('8', goldMat);
  candleEight.position.set(0.18, 1.97, -0.08);
  root.add(candleEight);

  // Wicks, 3D Flames & Flickering PointLights
  const flames: THREE.Mesh[] = [];
  const flameLights: THREE.PointLight[] = [];
  const candleTopPositions = [
    new THREE.Vector3(-0.24, 2.57, -0.08),
    new THREE.Vector3(0.18, 2.57, -0.08),
  ];

  candleTopPositions.forEach((pos) => {
    const wick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.1, 8),
      new THREE.MeshBasicMaterial({ color: 0x221008 })
    );
    wick.position.set(pos.x, pos.y - 0.02, pos.z);
    root.add(wick);

    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.95,
    });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 16), flameMat);
    flame.position.set(pos.x, pos.y + 0.11, pos.z);
    root.add(flame);
    flames.push(flame);

    const light = new THREE.PointLight(0xffa947, 2.2, 6, 1.6);
    light.position.set(pos.x, pos.y + 0.18, pos.z);
    root.add(light);
    flameLights.push(light);
  });

  // 5. Glowing Cut Target Line (visible during Cake Cutting Game)
  const cutAngleMid = SLICE_START + SLICE_ARC / 2;
  const cutLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.02, 1.65),
    new THREE.MeshBasicMaterial({ color: 0xffe09e, transparent: true, opacity: 0.9 })
  );
  cutLine.position.set(Math.sin(cutAngleMid) * 0.55, 2.01, Math.cos(cutAngleMid) * 0.55);
  cutLine.rotation.y = cutAngleMid;
  cutLine.visible = false;
  root.add(cutLine);

  const cutGuideRing = new THREE.Mesh(
    new THREE.RingGeometry(1.78, 1.87, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffcf87,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  cutGuideRing.rotation.x = -Math.PI / 2;
  cutGuideRing.position.y = 0.54;
  cutGuideRing.visible = false;
  root.add(cutGuideRing);

  return {
    root,
    cakeSliceGroup,
    flames,
    flameLights,
    cutGuideRing,
    cutLine,
    candleTopPositions,
  };
}

export function create3DKnife(): THREE.Group {
  const knife = new THREE.Group();

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xf2f0ed,
    metalness: 0.96,
    roughness: 0.12,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x3b1708,
    roughness: 0.42,
    metalness: 0.18,
  });
  const bolsterMat = new THREE.MeshStandardMaterial({
    color: 0xe09f5a,
    metalness: 0.9,
    roughness: 0.18,
  });

  // Sculpt realistic curved chef/cake knife blade silhouette in XY, then orient along +Z
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0.11); // heel top spine
  bladeShape.lineTo(1.22, 0.11); // straight spine toward tip
  bladeShape.quadraticCurveTo(1.42, 0.105, 1.54, 0.04); // gentle drop to sharp tip
  bladeShape.quadraticCurveTo(1.36, -0.09, 0.82, -0.12); // curved cutting belly
  bladeShape.lineTo(0.04, -0.13); // heel bottom
  bladeShape.lineTo(0, -0.05); // choil
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.006,
    bevelThickness: 0.006,
  });
  // Center blade thickness on X and point blade forward along +Z
  bladeGeo.translate(0, 0, -0.009);
  bladeGeo.rotateY(-Math.PI / 2);

  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.castShadow = true;
  knife.add(bladeMesh);

  // Brass/Gold Bolster Collar
  const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.16, 0.09), bolsterMat);
  bolster.position.set(0, 0.035, -0.03);
  knife.add(bolster);

  // Sculpted Contoured Handle along -Z
  const handleShape = new THREE.Shape();
  handleShape.moveTo(0, 0.11);
  handleShape.lineTo(-0.68, 0.1);
  handleShape.quadraticCurveTo(-0.78, 0.09, -0.78, 0.02);
  handleShape.quadraticCurveTo(-0.76, -0.06, -0.64, -0.05);
  handleShape.quadraticCurveTo(-0.34, -0.02, 0, -0.04);
  handleShape.closePath();

  const handleGeo = new THREE.ExtrudeGeometry(handleShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  });
  handleGeo.translate(0, 0, -0.03);
  handleGeo.rotateY(-Math.PI / 2);

  const handleMesh = new THREE.Mesh(handleGeo, handleMat);
  handleMesh.castShadow = true;
  knife.add(handleMesh);

  // Three Brass Rivets along Handle
  [-0.2, -0.4, -0.6].forEach((zPos) => {
    const rivet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.09, 12),
      bolsterMat
    );
    rivet.rotation.z = Math.PI / 2;
    rivet.position.set(0, 0.035, zPos);
    knife.add(rivet);
  });

  // Center pivot slightly forward so rotation feels natural from the hand
  knife.visible = false;
  return knife;
}

export function create3DEnvelope(): Envelope3DAssembly {
  const root = new THREE.Group();
  root.position.set(0, 1.42, 0.35);
  root.visible = false;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x4b210e,
    roughness: 0.45,
    metalness: 0.25,
  });

  const flapMat = new THREE.MeshStandardMaterial({
    color: 0x5c2912,
    roughness: 0.4,
    metalness: 0.28,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe5a55d,
    metalness: 0.88,
    roughness: 0.2,
  });

  // Main Envelope Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.36, 0.14), bodyMat);
  body.castShadow = true;
  root.add(body);

  // Gold Border Frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.16, 1.42, 0.1), trimMat);
  frame.position.z = -0.01;
  root.add(frame);

  // Subtle diagonal bottom fold accent lines
  const bottomFoldShape = new THREE.Shape();
  bottomFoldShape.moveTo(-1.02, -0.66);
  bottomFoldShape.lineTo(1.02, -0.66);
  bottomFoldShape.lineTo(0, -0.04);
  bottomFoldShape.closePath();
  const bottomFold = new THREE.Mesh(
    new THREE.ShapeGeometry(bottomFoldShape),
    new THREE.MeshStandardMaterial({
      color: 0x3d190a,
      roughness: 0.52,
      metalness: 0.2,
    })
  );
  bottomFold.position.z = 0.072;
  root.add(bottomFold);

  // Clean Centered Triangular Flap via ExtrudeGeometry (hinged along top edge y = +0.68)
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.68, 0.078);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-1.04, 0);
  flapShape.lineTo(1.04, 0);
  flapShape.lineTo(0, -0.74);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.008,
    bevelThickness: 0.008,
  });
  const flapMesh = new THREE.Mesh(flapGeo, flapMat);
  flapMesh.castShadow = true;
  flapPivot.add(flapMesh);

  // Gold edge accent along the triangular flap
  const flapTrimPts = [
    new THREE.Vector3(-1.04, 0, 0.032),
    new THREE.Vector3(0, -0.74, 0.032),
    new THREE.Vector3(1.04, 0, 0.032),
  ];
  const flapTrimCurve = new THREE.CatmullRomCurve3(flapTrimPts);
  const flapTrim = new THREE.Mesh(
    new THREE.TubeGeometry(flapTrimCurve, 24, 0.014, 8, false),
    trimMat
  );
  flapPivot.add(flapTrim);

  root.add(flapPivot);

  // 3D Gold Wax Seal Disc + Upright "18" Face (CircleGeometry faces +Z with upright UVs)
  const waxRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.25, 0.045, 32),
    trimMat
  );
  waxRim.rotation.x = Math.PI / 2;
  waxRim.position.set(0, -0.04, 0.125);
  root.add(waxRim);

  const sealTex = createTextCanvasTexture(
    '18',
    256,
    256,
    '#e3a357',
    '#2c1205',
    'bold 116px Georgia, serif',
    '#fff2d6'
  );
  const waxFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.23, 32),
    new THREE.MeshStandardMaterial({
      map: sealTex,
      metalness: 0.45,
      roughness: 0.28,
      emissive: new THREE.Color(0x5a300c),
      emissiveIntensity: 0.35,
    })
  );
  waxFace.position.set(0, -0.04, 0.15);
  root.add(waxFace);

  // Soft warm front light so the mahogany & gold seal gleam clearly
  const envLight = new THREE.PointLight(0xffcf87, 1.8, 4.5, 1.5);
  envLight.position.set(0, 0.35, 1.6);
  root.add(envLight);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 1.8, 0.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  root.add(hitMesh);

  return { root, flapPivot, hitMesh };
}

export function spawn3DParticleBurst(
  scene: THREE.Scene,
  origin: THREE.Vector3,
  count: number,
  colorsHex: number[],
  speed: number,
  gravity: number,
  maxLife: number,
  size = 0.09
): ParticleBurst {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);

  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    positions[i * 3] = origin.x;
    positions[i * 3 + 1] = origin.y;
    positions[i * 3 + 2] = origin.z;

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const v = speed * (0.4 + Math.random() * 0.85);
    velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * v;
    velocities[i * 3 + 1] = Math.abs(Math.cos(phi)) * v + speed * 0.25;
    velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * v;

    c.setHex(colorsHex[i % colorsHex.length]);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  return {
    points,
    velocities,
    life: maxLife,
    maxLife,
    gravity,
  };
}
