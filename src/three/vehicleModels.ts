import * as THREE from 'three';
import { Vehicle3DPalette, computeExplodedCoord } from './showroomConfig';

export interface ExplodableEntry {
  object: THREE.Object3D;
  base: THREE.Vector3;
  offset: THREE.Vector3;
  baseRot: THREE.Euler;
  rotOffset: THREE.Euler;
}

export interface BuiltVehicleRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  explodables: ExplodableEntry[];
  headlightMaterials: THREE.MeshStandardMaterial[];
  taillightMaterials: THREE.MeshStandardMaterial[];
  textures: THREE.Texture[];
}

export interface BuiltShowroomStage {
  stageGroup: THREE.Group;
  ringMaterial: THREE.MeshStandardMaterial;
  gantryRingMaterial: THREE.MeshStandardMaterial;
  dustPoints: THREE.Points;
  textures: THREE.Texture[];
}

function registerExplodable(
  explodables: ExplodableEntry[],
  object: THREE.Object3D,
  dx: number,
  dy: number,
  dz: number,
  rx = 0,
  ry = 0,
  rz = 0,
): void {
  explodables.push({
    object,
    base: object.position.clone(),
    offset: new THREE.Vector3(dx, dy, dz),
    baseRot: object.rotation.clone(),
    rotOffset: new THREE.Euler(rx, ry, rz),
  });
}

export function applyExplodedOffset(
  explodables: ExplodableEntry[],
  factor: number,
): void {
  for (let i = 0; i < explodables.length; i++) {
    const item = explodables[i];
    item.object.position.set(
      computeExplodedCoord(item.base.x, item.offset.x, factor),
      computeExplodedCoord(item.base.y, item.offset.y, factor),
      computeExplodedCoord(item.base.z, item.offset.z, factor),
    );
    item.object.rotation.set(
      computeExplodedCoord(item.baseRot.x, item.rotOffset.x, factor),
      computeExplodedCoord(item.baseRot.y, item.rotOffset.y, factor),
      computeExplodedCoord(item.baseRot.z, item.rotOffset.z, factor),
    );
  }
}

/** Procedural tread bump map for realistic rubber grip texture. */
function createTireTreadTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 4;
    for (let y = -16; y < h + 32; y += 20) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, y);
      ctx.lineTo(w * 0.14, y + 14);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(w * 0.5, y);
      ctx.lineTo(w * 0.86, y + 14);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4a4a4a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 8);
  return tex;
}

/** Crisp procedural TFT Digital Instrument Cluster texture for scooters & adventure dash. */
function createTftDashboardTexture(accentHex: string): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070c16';
    ctx.fillRect(0, 0, w, h);

    // Outer arc gauge
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 78, 52, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 78, 52, Math.PI * 0.9, Math.PI * 1.68);
    ctx.stroke();

    // Digital speed readout
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('00', 128, 84);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('KM/H · READY', 128, 106);

    // Battery / Fuel bars
    ctx.fillStyle = accentHex;
    ctx.fillRect(18, 20, 42, 8);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(196, 20, 42, 8);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Subtle brushed metallic micro-roughness map for chassis/aluminum details. */
function createBrushedMetalRoughnessTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      const shade = 75 + ((y * 37) % 55);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Helper to center extruded profile symmetrically on X/Z so symmetrical parts align on x = 0.
 */
function createCenteredExtrude(
  shape: THREE.Shape,
  depth: number,
  bevelSize = 0.025,
  bevelThickness = 0.025,
  bevelSegments = 3,
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 24,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural radial showroom turntable deck texture (SRGBColorSpace).
 */
function createTurntableTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.5);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.65, '#0f172a');
    grad.addColorStop(0.95, '#1e293b');
    grad.addColorStop(1, '#090d16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.5;
    for (let r = 44; r < size * 0.48; r += 26) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
    ctx.lineWidth = 2;
    const outerR = size * 0.455;
    const innerR = size * 0.43;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      10,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.78)');
    grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.38)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Sleek matte charcoal photography studio cyclorama gradient
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      18,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, '#131922');
    grad.addColorStop(0.42, '#0a0d13');
    grad.addColorStop(0.85, '#06080c');
    grad.addColorStop(1, '#05070b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.045)';
    ctx.lineWidth = 1;
    for (let r = 80; r <= 230; r += 75) {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createShowroomStage(
  maxAnisotropy: number,
  enableShadows: boolean,
): BuiltShowroomStage {
  const stageGroup = new THREE.Group();

  const floorTex = createFloorGridTexture(maxAnisotropy);
  const deckTex = createTurntableTexture(maxAnisotropy);
  const contactTex = createContactShadowTexture();

  // Architectural matte studio floor
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.16,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.18;
  floor.receiveShadow = enableShadows;
  stageGroup.add(floor);

  // Lower plinth step
  const lowerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.44, 0.09, 48),
    new THREE.MeshStandardMaterial({
      color: '#0a0d13',
      roughness: 0.45,
      metalness: 0.68,
    }),
  );
  lowerPlinth.position.y = -0.12;
  lowerPlinth.receiveShadow = enableShadows;
  stageGroup.add(lowerPlinth);

  // Main rotating turntable deck (top sits at y = 0)
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.52,
  });
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.06, 2.14, 0.08, 48),
    deckMat,
  );
  deck.position.y = -0.04;
  deck.receiveShadow = enableShadows;
  stageGroup.add(deck);

  // Recessed LED accent ring on pedestal
  const ringMaterial = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#38BDF8',
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.1,
  });
  const accentRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.022, 12, 64),
    ringMaterial,
  );
  accentRing.rotation.x = Math.PI / 2;
  accentRing.position.y = -0.055;
  stageGroup.add(accentRing);

  // Overhead Studio Softbox Ring
  const gantryRingMaterial = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    emissive: '#38bdf8',
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.8,
  });
  const overheadGantry = new THREE.Mesh(
    new THREE.TorusGeometry(2.65, 0.026, 10, 56),
    gantryRingMaterial,
  );
  overheadGantry.rotation.x = Math.PI / 2;
  overheadGantry.position.y = 3.05;
  stageGroup.add(overheadGantry);

  // Minimal Architectural Stanchions (InstancedMesh)
  const pillarGeo = new THREE.CylinderGeometry(0.045, 0.06, 3.6, 8);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#11161f',
    roughness: 0.42,
    metalness: 0.78,
  });
  const pillarCount = 8;
  const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2 + Math.PI / 8;
    const radius = 6.2;
    dummy.position.set(
      Math.cos(angle) * radius,
      1.62,
      Math.sin(angle) * radius,
    );
    dummy.rotation.set(0, -angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pillars.setMatrixAt(i, dummy.matrix);
  }
  pillars.instanceMatrix.needsUpdate = true;
  pillars.computeBoundingSphere();
  stageGroup.add(pillars);

  // Soft contact shadow plane directly at y = 0.005
  const contactPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.55, 3.55),
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.y = 0.005;
  stageGroup.add(contactPlane);

  // Subtle ambient showroom dust particles
  const particleCount = 65;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const r = 1.6 + ((i * 29) % 100) / 28;
    positions[i * 3] = Math.cos(theta) * r;
    positions[i * 3 + 1] = 0.25 + ((i * 17) % 100) / 38;
    positions[i * 3 + 2] = Math.sin(theta) * r;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: '#cbd5e1',
    size: 0.032,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  stageGroup.add(dustPoints);

  return {
    stageGroup,
    ringMaterial,
    gantryRingMaterial,
    dustPoints,
    textures: [floorTex, deckTex, contactTex],
  };
}

function enableMeshShadows(mesh: THREE.Object3D, castShadows: boolean): void {
  mesh.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = castShadows;
      obj.receiveShadow = castShadows;
    }
  });
}

function groundGroupOnZero(group: THREE.Group): void {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (Number.isFinite(box.min.y)) {
    group.position.y += -box.min.y;
  }
}

/**
 * Sculpted Automotive Wheel Assembly:
 * Lathe-contoured rubber tire with tread bump, deep-dish alloy rim, 5-split Y-spokes,
 * ventilated brake rotor, painted caliper, and optional EV hub motor casing.
 */
function createWheelAssembly(options: {
  tireRadius: number;
  width: number;
  rimHex: string;
  accentHex?: string;
  caliperHex?: string;
  treadBumpTex: THREE.CanvasTexture;
  withBrakeDisc?: boolean;
  withHubMotor?: boolean;
}): THREE.Group {
  const {
    tireRadius,
    width,
    rimHex,
    accentHex,
    caliperHex = '#D32F2F',
    treadBumpTex,
    withBrakeDisc = true,
    withHubMotor = false,
  } = options;

  const wheel = new THREE.Group();
  const halfW = width * 0.5;
  const rimRadius = tireRadius * 0.64;

  // Contoured radial cross-section profile revolved around Y, then rotated on Z=90deg
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(rimRadius, -halfW * 0.72),
    new THREE.Vector2(tireRadius * 0.84, -halfW * 0.96),
    new THREE.Vector2(tireRadius * 0.96, -halfW * 0.65),
    new THREE.Vector2(tireRadius, 0),
    new THREE.Vector2(tireRadius * 0.96, halfW * 0.65),
    new THREE.Vector2(tireRadius * 0.84, halfW * 0.96),
    new THREE.Vector2(rimRadius, halfW * 0.72),
  ];
  const tireGeo = new THREE.LatheGeometry(pts, 32);
  tireGeo.rotateZ(Math.PI / 2);

  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#17191f',
    roughness: 0.82,
    metalness: 0.08,
    bumpMap: treadBumpTex,
    bumpScale: 0.012,
  });
  const tire = new THREE.Mesh(tireGeo, rubberMat);
  wheel.add(tire);

  const rimMat = new THREE.MeshStandardMaterial({
    color: rimHex,
    roughness: 0.22,
    metalness: 0.88,
    side: THREE.DoubleSide,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.24,
    metalness: 0.92,
  });

  // Outer alloy barrel & bevel lip
  const rimBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.68, 28, 1, true),
    rimMat,
  );
  rimBarrel.rotation.z = Math.PI / 2;
  wheel.add(rimBarrel);

  for (const side of [-1, 1]) {
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(rimRadius * 0.98, 0.014, 10, 28),
      rimMat,
    );
    lip.rotation.y = Math.PI / 2;
    lip.position.x = side * width * 0.34;
    wheel.add(lip);
  }

  if (accentHex) {
    const pinstripe = new THREE.Mesh(
      new THREE.TorusGeometry(rimRadius * 0.95, 0.008, 8, 28),
      new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.25,
        metalness: 0.55,
      }),
    );
    pinstripe.rotation.y = Math.PI / 2;
    pinstripe.position.x = width * 0.36;
    wheel.add(pinstripe);
  }

  // Sculpted 5-Split Y-Spoke Alloy Pattern
  const spokeLen = rimRadius * 0.82;
  const spokeGeo = new THREE.BoxGeometry(0.018, spokeLen, 0.022);
  const spokePairs = 5;
  for (let i = 0; i < spokePairs; i++) {
    const baseAngle = (i / spokePairs) * Math.PI * 2;
    for (const split of [-0.14, 0.14]) {
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      const a = baseAngle + split;
      spoke.position.set(
        0,
        Math.cos(a) * (spokeLen * 0.52),
        Math.sin(a) * (spokeLen * 0.52),
      );
      spoke.rotation.x = a;
      wheel.add(spoke);
    }
  }

  // Center Axle Hub / EV Hub Motor Casing
  const hubR = withHubMotor ? rimRadius * 0.54 : rimRadius * 0.24;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(hubR, hubR, width * 0.72, 20),
    withHubMotor
      ? new THREE.MeshStandardMaterial({
          color: '#334155',
          roughness: 0.28,
          metalness: 0.85,
        })
      : steelMat,
  );
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);

  const axleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, width * 0.85, 12),
    steelMat,
  );
  axleCap.rotation.z = Math.PI / 2;
  wheel.add(axleCap);

  // Drilled Rotor & Painted Caliper
  if (withBrakeDisc) {
    const rotorR = rimRadius * 0.68;
    const rotor = new THREE.Mesh(
      new THREE.RingGeometry(rotorR * 0.45, rotorR, 24),
      steelMat,
    );
    rotor.rotation.y = Math.PI / 2;
    rotor.position.x = width * 0.39;
    wheel.add(rotor);

    const rotorBack = rotor.clone();
    rotorBack.rotation.y = -Math.PI / 2;
    rotorBack.position.x = width * 0.382;
    wheel.add(rotorBack);

    const caliper = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.085, 0.068),
      new THREE.MeshStandardMaterial({
        color: caliperHex,
        roughness: 0.28,
        metalness: 0.6,
      }),
    );
    caliper.position.set(width * 0.38, -rotorR * 0.68, -rotorR * 0.48);
    caliper.rotation.x = 0.65;
    wheel.add(caliper);
  }

  return wheel;
}

/**
 * Helper to create a curved extruded wheel-hugging fender arc around Z-axis (aligned to X).
 */
function createCurvedFender(
  innerR: number,
  outerR: number,
  width: number,
  startAngle: number,
  endAngle: number,
  mat: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, startAngle, endAngle, false);
  shape.absarc(0, 0, innerR, endAngle, startAngle, true);
  shape.closePath();

  const geo = createCenteredExtrude(shape, width, 0.008, 0.008, 2);
  // Extrude is in XY plane along Z. Rotate Y by +90deg so arc lies in YZ plane extruded along X!
  geo.rotateY(Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}

/**
 * 1. Sculpted New Asia CAREERA 250CC Adventure Touring Bike
 */
function buildAdventureBike(palette: Vehicle3DPalette): BuiltVehicleRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const explodables: ExplodableEntry[] = [];
  const headlightMaterials: THREE.MeshStandardMaterial[] = [];
  const taillightMaterials: THREE.MeshStandardMaterial[] = [];

  const treadTex = createTireTreadTexture();
  const metalRoughTex = createBrushedMetalRoughnessTexture();
  const tftTex = createTftDashboardTexture(palette.accentHex);

  const paintMat = new THREE.MeshStandardMaterial({
    color: palette.primaryHex,
    roughness: 0.16,
    metalness: 0.48,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: palette.secondaryHex,
    roughness: 0.44,
    metalness: 0.72,
    roughnessMap: metalRoughTex,
  });
  const forkMat = new THREE.MeshStandardMaterial({
    color: palette.forkHex,
    roughness: 0.18,
    metalness: 0.9,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.16,
    metalness: 0.94,
    roughnessMap: metalRoughTex,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accentHex,
    roughness: 0.28,
    metalness: 0.58,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: '#171b24',
    roughness: 0.82,
    metalness: 0.06,
  });

  // --- Front & Rear Sculpted Alloy Wheels ---
  const frontWheel = createWheelAssembly({
    tireRadius: 0.43,
    width: 0.15,
    rimHex: palette.rimHex,
    accentHex: palette.accentHex,
    caliperHex: '#D32F2F',
    treadBumpTex: treadTex,
  });
  frontWheel.position.set(0, 0.43, 0.98);
  root.add(frontWheel);
  wheels.push(frontWheel);
  registerExplodable(explodables, frontWheel, 0.14, 0.18, 0.58, 0.12, 0.26, -0.06);

  const rearWheel = createWheelAssembly({
    tireRadius: 0.4,
    width: 0.19,
    rimHex: palette.rimHex,
    accentHex: palette.accentHex,
    caliperHex: '#D32F2F',
    treadBumpTex: treadTex,
  });
  rearWheel.position.set(0, 0.4, -0.92);
  root.add(rearWheel);
  wheels.push(rearWheel);
  registerExplodable(explodables, rearWheel, -0.14, 0.18, -0.6, -0.1, -0.22, 0.06);

  // Rear Tire Hugger Fender
  const rearFender = createCurvedFender(0.42, 0.455, 0.18, 0.45, 2.05, seatMat);
  rearFender.position.set(0, 0.4, -0.92);
  root.add(rearFender);

  // --- Curved Tubular Trellis Chassis & Swingarm ---
  const chassisGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const x = side * 0.14;
    const trellisCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x * 0.6, 1.06, 0.54),
      new THREE.Vector3(x * 1.05, 0.94, 0.18),
      new THREE.Vector3(x * 0.9, 0.72, -0.22),
      new THREE.Vector3(x * 0.8, 0.48, -0.26),
      new THREE.Vector3(x * 0.95, 0.42, 0.18),
      new THREE.Vector3(x * 0.75, 0.76, 0.46),
    ]);
    const trellisTube = new THREE.Mesh(
      new THREE.TubeGeometry(trellisCurve, 26, 0.021, 8, false),
      frameMat,
    );
    chassisGroup.add(trellisTube);

    // Tapered Aluminum Rear Swingarm
    const swingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x * 0.92, 0.46, -0.25),
      new THREE.Vector3(x * 1.02, 0.42, -0.58),
      new THREE.Vector3(x * 1.0, 0.4, -0.92),
    ]);
    chassisGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(swingCurve, 12, 0.028, 8, false),
        chromeMat,
      ),
    );
  }

  // Helical Rear Monoshock Coil Spring
  const coilPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const angle = t * Math.PI * 10;
    coilPts.push(
      new THREE.Vector3(
        Math.cos(angle) * 0.048,
        0.52 + t * 0.24,
        -0.38 + t * 0.12 + Math.sin(angle) * 0.048,
      ),
    );
  }
  chassisGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 36, 0.011, 6, false),
      accentMat,
    ),
  );
  root.add(chassisGroup);

  // --- Sculpted Finned Engine & Skid Plate ---
  const engineGroup = new THREE.Group();
  const caseShape = new THREE.Shape();
  caseShape.moveTo(-0.22, 0);
  caseShape.lineTo(0.24, 0);
  caseShape.quadraticCurveTo(0.28, 0.16, 0.14, 0.25);
  caseShape.lineTo(-0.18, 0.24);
  caseShape.quadraticCurveTo(-0.28, 0.14, -0.22, 0);
  const crankcase = new THREE.Mesh(
    createCenteredExtrude(caseShape, 0.28, 0.025, 0.025, 3),
    frameMat,
  );
  crankcase.rotation.y = Math.PI / 2;
  crankcase.position.set(0, 0.34, 0.05);
  engineGroup.add(crankcase);

  // Lathe Clutch Side Cover
  const clutchGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.11, 0),
      new THREE.Vector2(0.12, 0.04),
      new THREE.Vector2(0.09, 0.065),
      new THREE.Vector2(0, 0.065),
    ],
    20,
  );
  clutchGeo.rotateZ(-Math.PI / 2);
  const clutchCover = new THREE.Mesh(clutchGeo, chromeMat);
  clutchCover.position.set(0.14, 0.44, 0.02);
  engineGroup.add(clutchCover);

  // Finned Cylinder Stack
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.24 + (i % 2) * 0.012, 0.018, 0.23),
      chromeMat,
    );
    fin.position.set(0, 0.58 + i * 0.032, 0.12 + i * 0.008);
    fin.rotation.x = 0.2;
    engineGroup.add(fin);
  }

  // Sculpted Aluminum Sump Bash Skid Plate
  const skidShape = new THREE.Shape();
  skidShape.moveTo(-0.2, 0.06);
  skidShape.lineTo(0.18, 0.01);
  skidShape.quadraticCurveTo(0.32, 0.02, 0.36, 0.22);
  skidShape.lineTo(0.31, 0.25);
  skidShape.quadraticCurveTo(0.27, 0.07, 0.16, 0.06);
  skidShape.lineTo(-0.2, 0.1);
  const skidPlate = new THREE.Mesh(
    createCenteredExtrude(skidShape, 0.26, 0.01, 0.01, 2),
    chromeMat,
  );
  skidPlate.rotation.y = Math.PI / 2;
  skidPlate.position.set(0, 0.25, 0.08);
  engineGroup.add(skidPlate);

  root.add(engineGroup);
  registerExplodable(explodables, engineGroup, 0, -0.2, 0, 0.04, 0.08, 0);

  // --- Swept S-Curve Exhaust Header & Tapered Muffler ---
  const exhaustGroup = new THREE.Group();
  const headerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.68, 0.26),
    new THREE.Vector3(0.14, 0.56, 0.42),
    new THREE.Vector3(0.17, 0.34, 0.28),
    new THREE.Vector3(0.18, 0.32, -0.18),
    new THREE.Vector3(0.21, 0.44, -0.52),
  ]);
  exhaustGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(headerCurve, 30, 0.026, 10, false),
      chromeMat,
    ),
  );
  const muffler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.044, 0.52, 16),
    chromeMat,
  );
  muffler.position.set(0.22, 0.58, -0.76);
  muffler.rotation.x = Math.PI / 2 - 0.34;
  exhaustGroup.add(muffler);

  const mufflerTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.052, 0.09, 16),
    frameMat,
  );
  mufflerTip.position.set(0.22, 0.66, -1.03);
  mufflerTip.rotation.x = Math.PI / 2 - 0.34;
  exhaustGroup.add(mufflerTip);
  root.add(exhaustGroup);
  registerExplodable(explodables, exhaustGroup, 0.46, -0.05, -0.2, 0, 0.14, 0);

  // --- Tubular Engine Crash Guards ---
  const guardsGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.12, 0.78, 0.38),
      new THREE.Vector3(side * 0.28, 0.68, 0.42),
      new THREE.Vector3(side * 0.29, 0.48, 0.22),
      new THREE.Vector3(side * 0.14, 0.42, 0.14),
    ]);
    guardsGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(barCurve, 16, 0.017, 8, false),
        accentMat,
      ),
    );
  }
  root.add(guardsGroup);
  registerExplodable(explodables, guardsGroup, 0, 0.14, 0.26, 0.06, 0, 0);

  // --- Sculpted Fuel Tank, Side Fairing Wings & Rally Beak ---
  const tankGroup = new THREE.Group();
  const tankShape = new THREE.Shape();
  tankShape.moveTo(-0.34, 0);
  tankShape.quadraticCurveTo(-0.18, 0.18, 0.06, 0.23);
  tankShape.bezierCurveTo(0.24, 0.25, 0.38, 0.14, 0.42, 0.02);
  tankShape.quadraticCurveTo(0.24, -0.04, 0.02, -0.02);
  tankShape.lineTo(-0.34, 0);
  const sculptedTank = new THREE.Mesh(
    createCenteredExtrude(tankShape, 0.3, 0.036, 0.036, 4),
    paintMat,
  );
  sculptedTank.rotation.y = Math.PI / 2;
  sculptedTank.position.set(0, 0.92, 0.22);
  tankGroup.add(sculptedTank);

  // Billet Aluminum Fuel Cap
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.052, 0.022, 16),
    chromeMat,
  );
  cap.position.set(0, 1.155, 0.26);
  tankGroup.add(cap);

  // Sleek Tucked Radiator Side Shrouds + Core
  const radiatorCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.21, 0.24, 0.045),
    frameMat,
  );
  radiatorCore.position.set(0, 0.77, 0.46);
  radiatorCore.rotation.x = -0.25;
  tankGroup.add(radiatorCore);

  for (const side of [-1, 1]) {
    const wingShape = new THREE.Shape();
    wingShape.moveTo(-0.14, 0.12);
    wingShape.lineTo(0.18, 0.08);
    wingShape.quadraticCurveTo(0.22, -0.03, 0.06, -0.12);
    wingShape.lineTo(-0.12, -0.04);
    wingShape.closePath();
    const wing = new THREE.Mesh(
      createCenteredExtrude(wingShape, 0.022, 0.012, 0.012, 3),
      paintMat,
    );
    wing.rotation.y = Math.PI / 2 + side * 0.08;
    wing.position.set(side * 0.145, 0.91, 0.41);
    tankGroup.add(wing);
  }

  // Aggressive Pointed Adventure Beak Fender
  const beakShape = new THREE.Shape();
  beakShape.moveTo(0, 0.03);
  beakShape.quadraticCurveTo(0.24, 0.05, 0.44, -0.06);
  beakShape.lineTo(0.38, -0.08);
  beakShape.quadraticCurveTo(0.18, 0.0, 0, -0.02);
  beakShape.closePath();
  const beak = new THREE.Mesh(
    createCenteredExtrude(beakShape, 0.16, 0.015, 0.015, 3),
    paintMat,
  );
  beak.rotation.y = Math.PI / 2;
  beak.position.set(0, 0.9, 0.66);
  tankGroup.add(beak);

  root.add(tankGroup);
  registerExplodable(explodables, tankGroup, -0.1, 0.62, 0.12, -0.08, 0.14, 0.05);

  // --- Contoured Dual Rally Saddle & Optional Top Box ---
  const seatGroup = new THREE.Group();
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.56, 0.1);
  seatShape.lineTo(-0.18, 0.08);
  seatShape.quadraticCurveTo(0.02, 0.0, 0.18, 0.02);
  seatShape.lineTo(0.36, 0.07);
  seatShape.lineTo(0.34, -0.04);
  seatShape.lineTo(-0.54, 0.0);
  seatShape.closePath();
  const sculptedSeat = new THREE.Mesh(
    createCenteredExtrude(seatShape, 0.24, 0.024, 0.024, 3),
    seatMat,
  );
  sculptedSeat.rotation.y = Math.PI / 2;
  sculptedSeat.position.set(0, 0.87, -0.36);
  seatGroup.add(sculptedSeat);

  // LED Tail Light Bar
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  taillightMaterials.push(tailMat);
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.04, 0.04),
    tailMat,
  );
  tailLight.position.set(0, 0.9, -0.94);
  seatGroup.add(tailLight);

  if (palette.hasTopBox) {
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.032, 0.34),
      chromeMat,
    );
    rack.position.set(0, 0.95, -0.98);
    seatGroup.add(rack);

    const boxShape = new THREE.Shape();
    boxShape.moveTo(-0.17, 0);
    boxShape.lineTo(0.17, 0);
    boxShape.lineTo(0.18, 0.25);
    boxShape.quadraticCurveTo(0, 0.29, -0.18, 0.25);
    boxShape.closePath();
    const topBox = new THREE.Mesh(
      createCenteredExtrude(boxShape, 0.34, 0.022, 0.022, 3),
      frameMat,
    );
    topBox.position.set(0, 0.97, -0.99);
    seatGroup.add(topBox);
  }
  root.add(seatGroup);
  registerExplodable(explodables, seatGroup, 0.1, 0.52, -0.24, 0.08, -0.12, 0);

  // --- Front USD Gold Forks, Milled Clamps, Cockpit, Projector Headlamp & Windscreen ---
  const frontAssembly = new THREE.Group();
  for (const side of [-0.13, 0.13]) {
    const upperTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.032, 0.62, 14),
      forkMat,
    );
    upperTube.position.set(side, 0.94, 0.72);
    upperTube.rotation.x = -0.44;
    frontAssembly.add(upperTube);

    const lowerStanchion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.024, 0.5, 14),
      chromeMat,
    );
    lowerStanchion.position.set(side, 0.58, 0.89);
    lowerStanchion.rotation.x = -0.44;
    frontAssembly.add(lowerStanchion);
  }

  // Front Wheel Hugging Fender
  const lowFender = createCurvedFender(0.45, 0.48, 0.15, 0.8, 2.2, frameMat);
  lowFender.position.set(0, 0.43, 0.98);
  frontAssembly.add(lowFender);

  // Triple Clamp Bridge
  const topClamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.035, 0.1),
    chromeMat,
  );
  topClamp.position.set(0, 1.18, 0.62);
  topClamp.rotation.x = -0.44;
  frontAssembly.add(topClamp);

  // Swept Tapered Handlebar & Grips
  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.38, 1.24, 0.53),
    new THREE.Vector3(-0.22, 1.27, 0.57),
    new THREE.Vector3(0, 1.24, 0.6),
    new THREE.Vector3(0.22, 1.27, 0.57),
    new THREE.Vector3(0.38, 1.24, 0.53),
  ]);
  frontAssembly.add(
    new THREE.Mesh(new THREE.TubeGeometry(barCurve, 20, 0.017, 8, false), chromeMat),
  );

  for (const side of [-0.36, 0.36]) {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.15, 10),
      seatMat,
    );
    grip.rotation.z = Math.PI / 2;
    grip.rotation.y = side > 0 ? 0.18 : -0.18;
    grip.position.set(side, 1.24, 0.53);
    frontAssembly.add(grip);

    // Sculpted Curved Handguard Shell
    const guardGeo = new THREE.CylinderGeometry(
      0.065,
      0.065,
      0.13,
      14,
      1,
      false,
      -0.8,
      1.6,
    );
    guardGeo.rotateZ(Math.PI / 2);
    const guard = new THREE.Mesh(guardGeo, paintMat);
    guard.position.set(side * 0.96, 1.24, 0.56);
    guard.rotation.y = side > 0 ? -0.25 : 0.25;
    frontAssembly.add(guard);

    const mirrorStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6),
      frameMat,
    );
    mirrorStem.position.set(side * 0.7, 1.34, 0.56);
    mirrorStem.rotation.z = side > 0 ? -0.3 : 0.3;
    frontAssembly.add(mirrorStem);

    const mirrorPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.048, 0.018),
      frameMat,
    );
    mirrorPad.position.set(side * 0.78, 1.43, 0.55);
    frontAssembly.add(mirrorPad);
  }

  // Digital TFT Dash Screen
  const tftScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.02, 0.095),
    new THREE.MeshStandardMaterial({
      map: tftTex,
      emissive: '#38bdf8',
      emissiveMap: tftTex,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    }),
  );
  tftScreen.position.set(0, 1.23, 0.67);
  tftScreen.rotation.x = -0.58;
  frontAssembly.add(tftScreen);

  // Sleek Tapered Rally Cowl & Projector LED Headlamp + DRL Ring
  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(-0.115, -0.09);
  cowlShape.lineTo(0.115, -0.09);
  cowlShape.quadraticCurveTo(0.135, 0.05, 0.09, 0.125);
  cowlShape.lineTo(-0.09, 0.125);
  cowlShape.quadraticCurveTo(-0.135, 0.05, -0.115, -0.09);
  const cowl = new THREE.Mesh(
    createCenteredExtrude(cowlShape, 0.09, 0.018, 0.022, 4),
    frameMat,
  );
  cowl.position.set(0, 1.07, 0.79);
  cowl.rotation.x = -0.14;
  frontAssembly.add(cowl);

  const headlampBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.082, 0.013, 10, 28),
    chromeMat,
  );
  headlampBezel.position.set(0, 1.07, 0.86);
  frontAssembly.add(headlampBezel);

  const drlMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#e0f2fe',
    emissiveIntensity: 1.5,
    roughness: 0.1,
  });
  headlightMaterials.push(drlMat);

  const drlHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.007, 8, 24),
    drlMat,
  );
  drlHalo.position.set(0, 1.07, 0.875);
  frontAssembly.add(drlHalo);

  const projectorMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde68a',
    emissiveIntensity: 1.2,
    roughness: 0.08,
    metalness: 0.15,
  });
  headlightMaterials.push(projectorMat);

  const projector = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    projectorMat,
  );
  projector.rotation.x = Math.PI / 2;
  projector.position.set(0, 1.07, 0.855);
  frontAssembly.add(projector);

  // Curved Touring Windscreen
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.12, 0);
  shieldShape.lineTo(0.12, 0);
  shieldShape.quadraticCurveTo(0.14, 0.22, 0.09, 0.34);
  shieldShape.quadraticCurveTo(0, 0.39, -0.09, 0.34);
  shieldShape.quadraticCurveTo(-0.14, 0.22, -0.12, 0);
  const windscreen = new THREE.Mesh(
    createCenteredExtrude(shieldShape, 0.012, 0.006, 0.006, 2),
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.15,
      depthWrite: false,
    }),
  );
  windscreen.position.set(0, 1.18, 0.78);
  windscreen.rotation.x = -0.38;
  frontAssembly.add(windscreen);

  root.add(frontAssembly);
  registerExplodable(explodables, frontAssembly, 0.12, 0.28, 0.46, -0.1, 0.16, 0);

  groundGroupOnZero(root);
  return {
    group: root,
    wheels,
    explodables,
    headlightMaterials,
    taillightMaterials,
    textures: [treadTex, metalRoughTex, tftTex],
  };
}

/**
 * 2. Sculpted Electric Scooter (Ramza EX3, Liberty, Liberty Ultra, Linbo, Yaari Plus)
 */
function buildElectricScooter(palette: Vehicle3DPalette): BuiltVehicleRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const explodables: ExplodableEntry[] = [];
  const headlightMaterials: THREE.MeshStandardMaterial[] = [];
  const taillightMaterials: THREE.MeshStandardMaterial[] = [];

  const treadTex = createTireTreadTexture();
  const metalRoughTex = createBrushedMetalRoughnessTexture();
  const tftTex = createTftDashboardTexture(palette.accentHex);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: palette.primaryHex,
    roughness: 0.15,
    metalness: 0.46,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: palette.secondaryHex,
    roughness: 0.48,
    metalness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accentHex,
    roughness: 0.28,
    metalness: 0.55,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.18,
    metalness: 0.9,
    roughnessMap: metalRoughTex,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: '#171b24',
    roughness: 0.84,
    metalness: 0.05,
  });

  // --- Front & Rear Alloy Hub-Motor Wheels ---
  const frontWheel = createWheelAssembly({
    tireRadius: 0.28,
    width: 0.13,
    rimHex: palette.rimHex,
    accentHex: palette.accentHex,
    treadBumpTex: treadTex,
  });
  frontWheel.position.set(0, 0.28, 0.72);
  root.add(frontWheel);
  wheels.push(frontWheel);
  registerExplodable(explodables, frontWheel, 0.12, 0.14, 0.46, 0.12, 0.22, -0.06);

  const rearWheel = createWheelAssembly({
    tireRadius: 0.28,
    width: 0.14,
    rimHex: palette.rimHex,
    accentHex: palette.accentHex,
    treadBumpTex: treadTex,
    withHubMotor: true,
  });
  rearWheel.position.set(0, 0.28, -0.68);
  root.add(rearWheel);
  wheels.push(rearWheel);
  registerExplodable(explodables, rearWheel, -0.12, 0.14, -0.46, -0.1, -0.18, 0.06);

  // --- Floorboard Lithium Battery Deck & Step-Through Chassis Spine ---
  const batteryDeckGroup = new THREE.Group();
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-0.36, 0);
  deckShape.lineTo(0.36, 0);
  deckShape.quadraticCurveTo(0.42, 0.08, 0.32, 0.13);
  deckShape.lineTo(-0.32, 0.13);
  deckShape.quadraticCurveTo(-0.42, 0.08, -0.36, 0);
  const floorboard = new THREE.Mesh(
    createCenteredExtrude(deckShape, 0.38, 0.02, 0.02, 3),
    trimMat,
  );
  floorboard.rotation.y = Math.PI / 2;
  floorboard.position.set(0, 0.24, 0.02);
  batteryDeckGroup.add(floorboard);

  const sideSill = new THREE.Mesh(
    new THREE.BoxGeometry(0.43, 0.036, 0.68),
    accentMat,
  );
  sideSill.position.set(0, 0.27, 0.02);
  batteryDeckGroup.add(sideSill);
  root.add(batteryDeckGroup);
  registerExplodable(explodables, batteryDeckGroup, 0, -0.12, 0, 0, 0.06, 0);

  // --- Curved Sculpted Front Aero Shield & Fender ---
  const frontShieldGroup = new THREE.Group();
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-0.08, 0);
  apronShape.quadraticCurveTo(-0.14, 0.3, -0.06, 0.56);
  apronShape.lineTo(0.08, 0.58);
  apronShape.bezierCurveTo(0.22, 0.38, 0.22, 0.14, 0.1, 0);
  apronShape.closePath();
  const apron = new THREE.Mesh(
    createCenteredExtrude(apronShape, 0.36, 0.03, 0.03, 4),
    bodyMat,
  );
  apron.rotation.y = Math.PI / 2;
  apron.position.set(0, 0.38, 0.5);
  frontShieldGroup.add(apron);

  const frontFender = createCurvedFender(0.3, 0.33, 0.14, 0.65, 2.25, bodyMat);
  frontFender.position.set(0, 0.28, 0.72);
  frontShieldGroup.add(frontFender);

  const ledMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#e0f2fe',
    emissiveIntensity: 1.5,
    roughness: 0.1,
  });
  headlightMaterials.push(ledMat);
  const drlBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.04), ledMat);
  drlBar.position.set(0, 0.72, 0.72);
  frontShieldGroup.add(drlBar);

  for (const side of [-0.1, 0.1]) {
    const fork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.45, 12),
      chromeMat,
    );
    fork.position.set(side, 0.48, 0.64);
    fork.rotation.x = -0.26;
    frontShieldGroup.add(fork);
  }
  root.add(frontShieldGroup);
  registerExplodable(explodables, frontShieldGroup, 0.06, 0.16, 0.3, -0.06, 0.1, 0);

  // --- Contoured Tapered Rear Tail Body ---
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.42, 0.04);
  tailShape.quadraticCurveTo(-0.46, 0.24, -0.22, 0.32);
  tailShape.lineTo(0.26, 0.32);
  tailShape.quadraticCurveTo(0.38, 0.18, 0.34, 0.0);
  tailShape.closePath();
  const rearBody = new THREE.Mesh(
    createCenteredExtrude(tailShape, 0.4, 0.035, 0.035, 4),
    bodyMat,
  );
  rearBody.rotation.y = Math.PI / 2;
  rearBody.position.set(0, 0.42, -0.45);
  root.add(rearBody);
  registerExplodable(explodables, rearBody, -0.06, 0.18, -0.18, 0.04, -0.08, 0);

  // Tail Light Strip
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  taillightMaterials.push(tailMat);
  const rearLamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.03), tailMat);
  rearLamp.position.set(0, 0.66, -0.9);
  root.add(rearLamp);
  registerExplodable(explodables, rearLamp, -0.06, 0.18, -0.22);

  // --- Ergonomic Saddle & Curved Grab Rail / Cargo Carrier ---
  const seatGroup = new THREE.Group();
  const saddleShape = new THREE.Shape();
  saddleShape.moveTo(-0.34, 0.08);
  saddleShape.quadraticCurveTo(-0.08, 0.1, 0.16, 0.06);
  saddleShape.lineTo(0.32, 0.05);
  saddleShape.lineTo(0.3, -0.04);
  saddleShape.lineTo(-0.32, -0.02);
  saddleShape.closePath();
  const seat = new THREE.Mesh(
    createCenteredExtrude(saddleShape, 0.32, 0.025, 0.025, 3),
    seatMat,
  );
  seat.rotation.y = Math.PI / 2;
  seat.position.set(0, 0.78, -0.42);
  seatGroup.add(seat);

  if (palette.hasCargoRack) {
    const rackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, 0.84, -0.72),
      new THREE.Vector3(-0.22, 0.88, -1.04),
      new THREE.Vector3(0.22, 0.88, -1.04),
      new THREE.Vector3(0.2, 0.84, -0.72),
    ]);
    seatGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(rackCurve, 18, 0.018, 8, false), accentMat),
    );
    const cargoPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.04, 0.34),
      trimMat,
    );
    cargoPlatform.position.set(0, 0.84, -0.88);
    seatGroup.add(cargoPlatform);
  } else {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 0.78, -0.68),
      new THREE.Vector3(-0.16, 0.87, -0.86),
      new THREE.Vector3(0, 0.9, -0.89),
      new THREE.Vector3(0.16, 0.87, -0.86),
      new THREE.Vector3(0.18, 0.78, -0.68),
    ]);
    seatGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(railCurve, 18, 0.018, 8, false), chromeMat),
    );
  }
  root.add(seatGroup);
  registerExplodable(explodables, seatGroup, 0.08, 0.48, -0.14, 0.06, -0.1, 0);

  // --- Sculpted Cockpit Head Unit, Swept Handlebar & TFT Dash ---
  const cockpitGroup = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.042, 0.34, 12),
    trimMat,
  );
  stem.position.set(0, 0.98, 0.45);
  stem.rotation.x = -0.22;
  cockpitGroup.add(stem);

  const headShape = new THREE.Shape();
  headShape.moveTo(-0.16, -0.05);
  headShape.lineTo(0.16, -0.05);
  headShape.quadraticCurveTo(0.18, 0.08, 0.09, 0.11);
  headShape.lineTo(-0.09, 0.11);
  headShape.quadraticCurveTo(-0.18, 0.08, -0.16, -0.05);
  const headUnit = new THREE.Mesh(
    createCenteredExtrude(headShape, 0.2, 0.02, 0.02, 3),
    bodyMat,
  );
  headUnit.position.set(0, 1.13, 0.44);
  cockpitGroup.add(headUnit);

  const lcdScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.018, 0.095),
    new THREE.MeshStandardMaterial({
      map: tftTex,
      emissive: '#38bdf8',
      emissiveMap: tftTex,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    }),
  );
  lcdScreen.position.set(0, 1.24, 0.42);
  lcdScreen.rotation.x = -0.38;
  cockpitGroup.add(lcdScreen);

  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 1.13, 0.38),
    new THREE.Vector3(-0.18, 1.15, 0.43),
    new THREE.Vector3(0, 1.14, 0.44),
    new THREE.Vector3(0.18, 1.15, 0.43),
    new THREE.Vector3(0.34, 1.13, 0.38),
  ]);
  cockpitGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(barCurve, 18, 0.016, 8, false), chromeMat),
  );

  for (const side of [-0.25, 0.25]) {
    const stemM = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6),
      trimMat,
    );
    stemM.position.set(side * 0.85, 1.2, 0.43);
    cockpitGroup.add(stemM);

    const mirror = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.018, 14),
      trimMat,
    );
    mirror.rotation.x = Math.PI / 2;
    mirror.position.set(side * 0.92, 1.27, 0.43);
    cockpitGroup.add(mirror);
  }
  root.add(cockpitGroup);
  registerExplodable(explodables, cockpitGroup, 0.08, 0.5, 0.22, -0.08, 0.12, 0);

  groundGroupOnZero(root);
  return {
    group: root,
    wheels,
    explodables,
    headlightMaterials,
    taillightMaterials,
    textures: [treadTex, metalRoughTex, tftTex],
  };
}

/**
 * 3. Sculpted 3-Wheeler Commercial / EV Passenger Vehicle (6-Seater Euro-2 & RAMZA ZS200ZK)
 */
function buildThreeWheeler(
  palette: Vehicle3DPalette,
  enclosedCabin: boolean,
): BuiltVehicleRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const explodables: ExplodableEntry[] = [];
  const headlightMaterials: THREE.MeshStandardMaterial[] = [];
  const taillightMaterials: THREE.MeshStandardMaterial[] = [];

  const treadTex = createTireTreadTexture();
  const metalRoughTex = createBrushedMetalRoughnessTexture();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: palette.primaryHex,
    roughness: 0.2,
    metalness: 0.38,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: palette.secondaryHex,
    roughness: 0.5,
    metalness: 0.65,
    roughnessMap: metalRoughTex,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accentHex,
    roughness: 0.32,
    metalness: 0.5,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.18,
    metalness: 0.92,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.4,
    roughness: 0.08,
    metalness: 0.15,
    depthWrite: false,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: '#171b24',
    roughness: 0.82,
  });

  // --- 3 Commercial Wheels ---
  const frontWheel = createWheelAssembly({
    tireRadius: 0.28,
    width: 0.14,
    rimHex: palette.rimHex,
    accentHex: palette.accentHex,
    treadBumpTex: treadTex,
  });
  frontWheel.position.set(0, 0.28, 1.05);
  root.add(frontWheel);
  wheels.push(frontWheel);
  registerExplodable(explodables, frontWheel, 0.1, 0.14, 0.45, 0.1, 0.18, 0);

  for (const side of [-0.58, 0.58]) {
    const rearWheel = createWheelAssembly({
      tireRadius: 0.3,
      width: 0.16,
      rimHex: palette.rimHex,
      accentHex: palette.accentHex,
      treadBumpTex: treadTex,
      withHubMotor: enclosedCabin,
    });
    rearWheel.position.set(side, 0.3, -0.78);
    root.add(rearWheel);
    wheels.push(rearWheel);
    registerExplodable(
      explodables,
      rearWheel,
      side > 0 ? 0.38 : -0.38,
      0.1,
      -0.2,
      0,
      side > 0 ? -0.15 : 0.15,
      0,
    );
  }

  // Chassis Deck & Powertrain Pod
  const floorDeck = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.11, 1.96),
    chassisMat,
  );
  floorDeck.position.set(0, 0.35, -0.05);
  root.add(floorDeck);

  const underPod = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.18, 0.62),
    enclosedCabin ? accentMat : chromeMat,
  );
  underPod.position.set(0, 0.27, -0.45);
  root.add(underPod);
  registerExplodable(explodables, underPod, 0, -0.2, 0);

  // --- Beveled Aerodynamic Front Cab, Twin Projectors & Wrap Windshield ---
  const frontCabGroup = new THREE.Group();
  const noseShape = new THREE.Shape();
  noseShape.moveTo(-0.22, 0);
  noseShape.lineTo(0.24, 0);
  noseShape.quadraticCurveTo(0.32, 0.24, 0.18, 0.52);
  noseShape.lineTo(-0.14, 0.54);
  noseShape.lineTo(-0.22, 0);
  const frontNose = new THREE.Mesh(
    createCenteredExtrude(noseShape, 0.62, 0.045, 0.045, 5),
    bodyMat,
  );
  frontNose.rotation.y = Math.PI / 2;
  frontNose.position.set(0, 0.42, 0.85);
  frontCabGroup.add(frontNose);

  // Dark Honeycomb Center Grille & Chrome Emblem Bar
  const frontGrille = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.16, 0.03),
    chassisMat,
  );
  frontGrille.position.set(0, 0.64, 1.13);
  frontGrille.rotation.x = -0.18;
  frontCabGroup.add(frontGrille);

  const emblemBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.025, 0.035),
    chromeMat,
  );
  emblemBar.position.set(0, 0.82, 1.09);
  frontCabGroup.add(emblemBar);

  const frontFender = createCurvedFender(0.3, 0.33, 0.16, 0.6, 2.3, bodyMat);
  frontFender.position.set(0, 0.28, 1.05);
  frontCabGroup.add(frontFender);

  const lampMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde68a',
    emissiveIntensity: 1.45,
    roughness: 0.1,
  });
  headlightMaterials.push(lampMat);

  for (const side of [-0.21, 0.21]) {
    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.015, 10, 20),
      chromeMat,
    );
    bezel.position.set(side, 0.63, 1.13);
    frontCabGroup.add(bezel);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.064, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      lampMat,
    );
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(side, 0.63, 1.11);
    frontCabGroup.add(bulb);
  }

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.58, 0.035),
    glassMat,
  );
  windshield.position.set(0, 1.24, 0.72);
  windshield.rotation.x = -0.26;
  frontCabGroup.add(windshield);
  root.add(frontCabGroup);
  registerExplodable(explodables, frontCabGroup, 0, 0.18, 0.34, -0.06, 0.08, 0);

  // Driver & Passenger Quilted Seats + Curved Side Body & Wheel Arches
  const driverSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.13, 0.34),
    seatMat,
  );
  driverSeat.position.set(0, 0.62, 0.42);
  root.add(driverSeat);

  for (const side of [-1, 1]) {
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 1.04),
      seatMat,
    );
    bench.position.set(side * 0.4, 0.6, -0.45);
    root.add(bench);

    const sideShape = new THREE.Shape();
    sideShape.moveTo(-0.68, 0);
    sideShape.lineTo(0.68, 0);
    sideShape.lineTo(0.64, 0.46);
    sideShape.quadraticCurveTo(0, 0.5, -0.66, 0.44);
    sideShape.closePath();
    const sidePanel = new THREE.Mesh(
      createCenteredExtrude(sideShape, 0.05, 0.015, 0.015, 3),
      bodyMat,
    );
    sidePanel.rotation.y = Math.PI / 2;
    sidePanel.position.set(side * 0.58, 0.42, -0.38);
    root.add(sidePanel);
    registerExplodable(
      explodables,
      sidePanel,
      side * 0.34,
      0.1,
      0,
      0,
      0,
      side > 0 ? -0.08 : 0.08,
    );
  }

  const rearPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.52, 0.08),
    bodyMat,
  );
  rearPanel.position.set(0, 0.66, -1.04);
  root.add(rearPanel);
  registerExplodable(explodables, rearPanel, 0, 0.12, -0.34);

  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  taillightMaterials.push(tailMat);
  for (const side of [-0.42, 0.42]) {
    const tLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.04), tailMat);
    tLamp.position.set(side, 0.66, -1.085);
    root.add(tLamp);
  }

  // --- Curved Tubular Canopy Roof Assembly ---
  const canopyGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.36, 0.74, 0.72),
      new THREE.Vector3(side * 0.42, 1.56, 0.64),
      new THREE.Vector3(side * 0.56, 1.66, 0.0),
      new THREE.Vector3(side * 0.56, 1.62, -1.02),
      new THREE.Vector3(side * 0.56, 0.74, -1.02),
    ]);
    canopyGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(railCurve, 26, 0.025, 8, false),
        enclosedCabin ? chassisMat : chromeMat,
      ),
    );

    // Center B-pillar connecting roof rail cleanly down into the side body
    const bPillarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.56, 1.65, -0.18),
      new THREE.Vector3(side * 0.57, 1.22, -0.18),
      new THREE.Vector3(side * 0.57, 0.78, -0.18),
    ]);
    canopyGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(bPillarCurve, 10, 0.022, 8, false),
        enclosedCabin ? chassisMat : chromeMat,
      ),
    );
  }

  if (enclosedCabin) {
    for (const side of [-0.57, 0.57]) {
      const sideGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.56, 1.2),
        glassMat,
      );
      sideGlass.position.set(side, 1.18, -0.35);
      canopyGroup.add(sideGlass);
    }
  }

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.98, 0);
  roofShape.lineTo(0.98, 0);
  roofShape.quadraticCurveTo(0.96, 0.09, 0.72, 0.11);
  roofShape.lineTo(-0.74, 0.11);
  roofShape.quadraticCurveTo(-0.96, 0.09, -0.98, 0);
  const roof = new THREE.Mesh(
    createCenteredExtrude(roofShape, 1.16, 0.02, 0.02, 3),
    enclosedCabin ? bodyMat : chassisMat,
  );
  roof.rotation.y = Math.PI / 2;
  roof.position.set(0, 1.63, -0.18);
  canopyGroup.add(roof);

  const roofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.035, 1.94),
    accentMat,
  );
  roofTrim.position.set(0, 1.62, -0.18);
  canopyGroup.add(roofTrim);

  root.add(canopyGroup);
  registerExplodable(explodables, canopyGroup, 0, 0.58, 0, -0.05, 0.08, 0);

  groundGroupOnZero(root);
  return {
    group: root,
    wheels,
    explodables,
    headlightMaterials,
    taillightMaterials,
    textures: [treadTex, metalRoughTex],
  };
}

export function buildVehicleModel(
  palette: Vehicle3DPalette,
  castShadows: boolean,
): BuiltVehicleRig {
  let built: BuiltVehicleRig;

  switch (palette.archetype) {
    case 'adventure-bike':
      built = buildAdventureBike(palette);
      break;
    case 'electric-scooter':
      built = buildElectricScooter(palette);
      break;
    case 'rickshaw-open':
      built = buildThreeWheeler(palette, false);
      break;
    case 'rickshaw-enclosed':
      built = buildThreeWheeler(palette, true);
      break;
  }

  enableMeshShadows(built.group, castShadows);
  return built;
}

export function disposeObjectTree(
  root: THREE.Object3D,
  textures?: THREE.Texture[],
): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m));
      } else {
        materials.add(mesh.material);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures?.forEach((t) => t.dispose());
}
