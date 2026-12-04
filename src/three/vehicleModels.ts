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

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.04)';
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

  // Recessed LED accent ring on pedestal (glows cool cyan in assembly stages, crimson when complete)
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

  // Architectural Overhead Studio Light Ring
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

  // Minimal Subtle Perimeter Architectural Stanchions (InstancedMesh)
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

  // Soft contact shadow plane directly at y = 0.004
  const contactPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.45, 3.45),
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.y = 0.004;
  stageGroup.add(contactPlane);

  // Subtle ambient showroom dust particles for volumetric depth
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
    size: 0.035,
    transparent: true,
    opacity: 0.45,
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

function groundGroupOnZero(
  group: THREE.Group,
  explodables: ExplodableEntry[],
): void {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (Number.isFinite(box.min.y)) {
    const shiftY = -box.min.y;
    group.position.y += shiftY;
    // Update stored explodable bases if group itself was shifted (children unchanged)
    void explodables;
  }
}

function createWheelAssembly(options: {
  tireRadius: number;
  tubeRadius: number;
  rimHex: string;
  accentHex?: string;
  spokeCount: number;
  withBrakeDisc?: boolean;
  withHubMotor?: boolean;
}): THREE.Group {
  const {
    tireRadius,
    tubeRadius,
    rimHex,
    accentHex,
    spokeCount,
    withBrakeDisc = true,
    withHubMotor = false,
  } = options;

  const wheel = new THREE.Group();

  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#17191f',
    roughness: 0.86,
    metalness: 0.06,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimHex,
    roughness: 0.25,
    metalness: 0.85,
    side: THREE.DoubleSide,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.28,
    metalness: 0.9,
  });

  const tire = new THREE.Mesh(
    new THREE.TorusGeometry(tireRadius - tubeRadius, tubeRadius, 14, 30),
    rubberMat,
  );
  tire.rotation.y = Math.PI / 2;
  wheel.add(tire);

  const innerR = tireRadius - tubeRadius * 1.9;
  const rimBand = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR, innerR, tubeRadius * 1.25, 22, 1, true),
    rimMat,
  );
  rimBand.rotation.z = Math.PI / 2;
  wheel.add(rimBand);

  if (accentHex) {
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(innerR * 0.96, 0.012, 8, 26),
      new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.3,
        metalness: 0.5,
      }),
    );
    stripe.rotation.y = Math.PI / 2;
    stripe.position.x = tubeRadius * 0.55;
    wheel.add(stripe);
  }

  const hubRadius = withHubMotor ? innerR * 0.52 : 0.07;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(hubRadius, hubRadius, tubeRadius * 1.5, 16),
    withHubMotor
      ? new THREE.MeshStandardMaterial({
          color: '#334155',
          roughness: 0.32,
          metalness: 0.82,
        })
      : steelMat,
  );
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);

  const spokeGeo = new THREE.CylinderGeometry(0.011, 0.011, innerR * 1.9, 6);
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI;
    const spoke = new THREE.Mesh(spokeGeo, steelMat);
    spoke.rotation.x = angle;
    wheel.add(spoke);
  }

  if (withBrakeDisc) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(innerR * 0.62, innerR * 0.62, 0.018, 18),
      steelMat,
    );
    disc.rotation.z = Math.PI / 2;
    disc.position.x = tubeRadius * 0.72;
    wheel.add(disc);
  }

  return wheel;
}

function buildAdventureBike(palette: Vehicle3DPalette): BuiltVehicleRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const explodables: ExplodableEntry[] = [];

  const paintMat = new THREE.MeshStandardMaterial({
    color: palette.primaryHex,
    roughness: 0.18,
    metalness: 0.42,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: palette.secondaryHex,
    roughness: 0.45,
    metalness: 0.72,
  });
  const forkMat = new THREE.MeshStandardMaterial({
    color: palette.forkHex,
    roughness: 0.22,
    metalness: 0.88,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.18,
    metalness: 0.92,
  });
  const guardMat = new THREE.MeshStandardMaterial({
    color: palette.accentHex,
    roughness: 0.32,
    metalness: 0.55,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.82,
    metalness: 0.08,
  });

  // Wheels
  const frontWheel = createWheelAssembly({
    tireRadius: 0.43,
    tubeRadius: 0.09,
    rimHex: palette.rimHex,
    accentHex: palette.accentHex,
    spokeCount: 8,
  });
  frontWheel.position.set(0, 0.43, 0.96);
  root.add(frontWheel);
  wheels.push(frontWheel);
  registerExplodable(explodables, frontWheel, 0.12, 0.16, 0.56, 0.14, 0.28, -0.08);

  const rearWheel = createWheelAssembly({
    tireRadius: 0.4,
    tubeRadius: 0.11,
    rimHex: palette.rimHex,
    accentHex: palette.accentHex,
    spokeCount: 8,
  });
  rearWheel.position.set(0, 0.4, -0.9);
  root.add(rearWheel);
  wheels.push(rearWheel);
  registerExplodable(explodables, rearWheel, -0.12, 0.18, -0.58, -0.1, -0.22, 0.06);

  // Rear swingarm & monoshock
  for (const side of [-0.14, 0.14]) {
    const swingarm = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.07, 0.84),
      chromeMat,
    );
    swingarm.position.set(side, 0.42, -0.48);
    swingarm.rotation.x = 0.06;
    root.add(swingarm);
  }
  const monoShock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.38, 12),
    guardMat,
  );
  monoShock.position.set(0, 0.62, -0.34);
  monoShock.rotation.x = -0.35;
  root.add(monoShock);

  // Engine unit group (drops slightly down/out on explode)
  const engineGroup = new THREE.Group();
  const crankcase = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.28, 0.42),
    frameMat,
  );
  crankcase.position.set(0, 0.46, 0.04);
  engineGroup.add(crankcase);

  const cylinder = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.22),
    chromeMat,
  );
  cylinder.position.set(0, 0.68, 0.1);
  cylinder.rotation.x = 0.18;
  engineGroup.add(cylinder);

  const skidPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.05, 0.48),
    chromeMat,
  );
  skidPlate.position.set(0, 0.29, 0.14);
  skidPlate.rotation.x = -0.22;
  engineGroup.add(skidPlate);
  root.add(engineGroup);
  registerExplodable(explodables, engineGroup, 0, -0.16, 0, 0.04, 0.08, 0);

  // Crash guards
  for (const side of [-0.24, 0.24]) {
    const guardBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.46, 10),
      guardMat,
    );
    guardBar.position.set(side, 0.62, 0.25);
    guardBar.rotation.x = 0.55;
    guardBar.rotation.z = side > 0 ? -0.25 : 0.25;
    root.add(guardBar);
    registerExplodable(explodables, guardBar, side > 0 ? 0.4 : -0.4, 0.08, 0.1, 0, 0, side > 0 ? -0.18 : 0.18);
  }

  // Upswept exhaust
  const exhaustPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.06, 0.85, 12),
    chromeMat,
  );
  exhaustPipe.position.set(0.21, 0.56, -0.58);
  exhaustPipe.rotation.x = Math.PI / 2 - 0.28;
  root.add(exhaustPipe);
  registerExplodable(explodables, exhaustPipe, 0.44, -0.04, -0.22, 0, 0.12, 0);

  // Frame spine
  const mainSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.92),
    frameMat,
  );
  mainSpine.position.set(0, 0.84, 0.08);
  mainSpine.rotation.x = -0.08;
  root.add(mainSpine);

  // Sculpted fuel tank & fairings (lift up on explode)
  const tankGroup = new THREE.Group();
  const tankBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.26, 0.64),
    paintMat,
  );
  tankBody.position.set(0, 1.0, 0.24);
  tankBody.rotation.x = -0.14;
  tankGroup.add(tankBody);

  for (const side of [-0.21, 0.21]) {
    const shroud = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.24, 0.36),
      paintMat,
    );
    shroud.position.set(side, 0.93, 0.4);
    shroud.rotation.x = 0.25;
    tankGroup.add(shroud);
  }

  const beak = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.05, 0.44),
    paintMat,
  );
  beak.position.set(0, 0.88, 0.84);
  beak.rotation.x = 0.14;
  tankGroup.add(beak);
  root.add(tankGroup);
  registerExplodable(explodables, tankGroup, -0.08, 0.58, 0.12, -0.08, 0.12, 0.06);

  // Dual seat (lifts up on explode)
  const seatGroup = new THREE.Group();
  const riderSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.29, 0.11, 0.48),
    seatMat,
  );
  riderSeat.position.set(0, 0.91, -0.26);
  seatGroup.add(riderSeat);

  const pillionSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.27, 0.1, 0.36),
    seatMat,
  );
  pillionSeat.position.set(0, 0.98, -0.66);
  pillionSeat.rotation.x = -0.06;
  seatGroup.add(pillionSeat);
  root.add(seatGroup);
  registerExplodable(explodables, seatGroup, 0.08, 0.48, -0.22, 0.08, -0.1, 0);

  // Optional Touring Top Box
  if (palette.hasTopBox) {
    const luggageGroup = new THREE.Group();
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.04, 0.36),
      frameMat,
    );
    rack.position.set(0, 0.96, -0.96);
    luggageGroup.add(rack);

    const topBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.28, 0.36),
      frameMat,
    );
    topBox.position.set(0, 1.12, -0.98);
    luggageGroup.add(topBox);

    const reflector = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.02),
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 0.9,
      }),
    );
    reflector.position.set(0, 1.12, -1.165);
    luggageGroup.add(reflector);
    root.add(luggageGroup);
    registerExplodable(explodables, luggageGroup, 0, 0.3, -0.34);
  }

  // Front Rally Forks, Handlebars & Windscreen Assembly
  const frontAssembly = new THREE.Group();
  for (const side of [-0.14, 0.14]) {
    const upperTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.62, 12),
      forkMat,
    );
    upperTube.position.set(side, 0.94, 0.72);
    upperTube.rotation.x = -0.44;
    frontAssembly.add(upperTube);

    const lowerStanchion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.48, 12),
      chromeMat,
    );
    lowerStanchion.position.set(side, 0.59, 0.89);
    lowerStanchion.rotation.x = -0.44;
    frontAssembly.add(lowerStanchion);
  }

  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.82, 10),
    chromeMat,
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.24, 0.56);
  frontAssembly.add(handlebar);

  for (const side of [-0.36, 0.36]) {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.16, 8),
      seatMat,
    );
    grip.rotation.z = Math.PI / 2;
    grip.position.set(side, 1.24, 0.55);
    frontAssembly.add(grip);

    const mirrorStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6),
      frameMat,
    );
    mirrorStem.position.set(side * 0.72, 1.33, 0.56);
    mirrorStem.rotation.z = side > 0 ? -0.3 : 0.3;
    frontAssembly.add(mirrorStem);
  }

  const cowl = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.24, 0.24),
    frameMat,
  );
  cowl.position.set(0, 1.08, 0.72);
  frontAssembly.add(cowl);

  const headlampBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.016, 10, 24),
    chromeMat,
  );
  headlampBezel.position.set(0, 1.07, 0.875);
  frontAssembly.add(headlampBezel);

  const headlamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.088, 0.05, 20),
    new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fde68a',
      emissiveIntensity: 1.05,
      roughness: 0.14,
      metalness: 0.1,
    }),
  );
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0, 1.07, 0.85);
  frontAssembly.add(headlamp);

  const windscreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.36, 0.025),
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.45,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  windscreen.position.set(0, 1.32, 0.74);
  windscreen.rotation.x = -0.35;
  frontAssembly.add(windscreen);
  root.add(frontAssembly);
  registerExplodable(explodables, frontAssembly, 0.12, 0.26, 0.42, -0.1, 0.16, 0);

  groundGroupOnZero(root, explodables);
  return { group: root, wheels, explodables };
}

function buildElectricScooter(palette: Vehicle3DPalette): BuiltVehicleRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const explodables: ExplodableEntry[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: palette.primaryHex,
    roughness: 0.18,
    metalness: 0.38,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: palette.secondaryHex,
    roughness: 0.48,
    metalness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accentHex,
    roughness: 0.3,
    metalness: 0.5,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.2,
    metalness: 0.88,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.85,
    metalness: 0.05,
  });

  const frontWheel = createWheelAssembly({
    tireRadius: 0.28,
    tubeRadius: 0.085,
    rimHex: palette.rimHex,
    spokeCount: 6,
  });
  frontWheel.position.set(0, 0.28, 0.72);
  root.add(frontWheel);
  wheels.push(frontWheel);
  registerExplodable(explodables, frontWheel, 0.12, 0.14, 0.44, 0.12, 0.22, -0.06);

  const rearWheel = createWheelAssembly({
    tireRadius: 0.28,
    tubeRadius: 0.095,
    rimHex: palette.rimHex,
    spokeCount: 6,
    withHubMotor: true,
  });
  rearWheel.position.set(0, 0.28, -0.68);
  root.add(rearWheel);
  wheels.push(rearWheel);
  registerExplodable(explodables, rearWheel, -0.12, 0.14, -0.44, -0.1, -0.18, 0.06);

  // Floorboard battery deck
  const batteryDeckGroup = new THREE.Group();
  const floorboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.12, 0.72),
    trimMat,
  );
  floorboard.position.set(0, 0.3, 0.02);
  batteryDeckGroup.add(floorboard);

  const sideTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.05, 0.68),
    accentMat,
  );
  sideTrim.position.set(0, 0.27, 0.02);
  batteryDeckGroup.add(sideTrim);
  root.add(batteryDeckGroup);
  registerExplodable(explodables, batteryDeckGroup, 0, -0.1, 0);

  // Front shield apron
  const frontShieldGroup = new THREE.Group();
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.56, 0.22),
    bodyMat,
  );
  apron.position.set(0, 0.63, 0.53);
  apron.rotation.x = -0.24;
  frontShieldGroup.add(apron);

  const frontFender = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.06, 0.34),
    bodyMat,
  );
  frontFender.position.set(0, 0.5, 0.73);
  frontFender.rotation.x = 0.22;
  frontShieldGroup.add(frontFender);

  const ledHeadlamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.08, 0.04),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#e0f2fe',
      emissiveIntensity: 1.7,
    }),
  );
  ledHeadlamp.position.set(0, 0.74, 0.65);
  frontShieldGroup.add(ledHeadlamp);

  for (const side of [-0.1, 0.1]) {
    const fork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.44, 10),
      chromeMat,
    );
    fork.position.set(side, 0.48, 0.64);
    fork.rotation.x = -0.26;
    frontShieldGroup.add(fork);
  }
  root.add(frontShieldGroup);
  registerExplodable(explodables, frontShieldGroup, 0, 0.12, 0.24);

  // Rear body fairing shell
  const rearBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.36, 0.74),
    bodyMat,
  );
  rearBody.position.set(0, 0.58, -0.45);
  root.add(rearBody);
  registerExplodable(explodables, rearBody, 0, 0.16, -0.12);

  // Saddle & Backrest / Cargo Rack (lifts cleanly on explode)
  const seatGroup = new THREE.Group();
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.12, 0.64),
    seatMat,
  );
  seat.position.set(0, 0.81, -0.42);
  seatGroup.add(seat);

  if (palette.hasCargoRack) {
    const cargoPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.05, 0.42),
      trimMat,
    );
    cargoPlatform.position.set(0, 0.86, -0.84);
    seatGroup.add(cargoPlatform);

    const cargoRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.14, 0.04),
      accentMat,
    );
    cargoRail.position.set(0, 0.94, -1.03);
    seatGroup.add(cargoRail);
  } else {
    const backrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.22, 0.08),
      seatMat,
    );
    backrest.position.set(0, 0.96, -0.78);
    backrest.rotation.x = -0.15;
    seatGroup.add(backrest);
  }
  root.add(seatGroup);
  registerExplodable(explodables, seatGroup, 0, 0.42, -0.08);

  // Handlebar head unit + Digital LCD
  const cockpitGroup = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.34, 10),
    trimMat,
  );
  stem.position.set(0, 0.96, 0.44);
  stem.rotation.x = -0.2;
  cockpitGroup.add(stem);

  const headUnit = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.14, 0.22),
    bodyMat,
  );
  headUnit.position.set(0, 1.12, 0.43);
  cockpitGroup.add(headUnit);

  const lcdScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.02, 0.1),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 1.3,
    }),
  );
  lcdScreen.position.set(0, 1.195, 0.41);
  lcdScreen.rotation.x = -0.35;
  cockpitGroup.add(lcdScreen);

  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8),
    chromeMat,
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.11, 0.41);
  cockpitGroup.add(bar);

  for (const side of [-0.25, 0.25]) {
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.06, 0.02),
      trimMat,
    );
    mirror.position.set(side, 1.24, 0.42);
    cockpitGroup.add(mirror);
  }
  root.add(cockpitGroup);
  registerExplodable(explodables, cockpitGroup, 0.08, 0.46, 0.2, -0.08, 0.12, 0);

  groundGroupOnZero(root, explodables);
  return { group: root, wheels, explodables };
}

function buildThreeWheeler(
  palette: Vehicle3DPalette,
  enclosedCabin: boolean,
): BuiltVehicleRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const explodables: ExplodableEntry[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: palette.primaryHex,
    roughness: 0.22,
    metalness: 0.32,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: palette.secondaryHex,
    roughness: 0.5,
    metalness: 0.65,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accentHex,
    roughness: 0.35,
    metalness: 0.45,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.2,
    metalness: 0.9,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.42,
    roughness: 0.1,
    metalness: 0.15,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.8,
  });

  // 3 Commercial Wheels
  const frontWheel = createWheelAssembly({
    tireRadius: 0.28,
    tubeRadius: 0.085,
    rimHex: palette.rimHex,
    spokeCount: 6,
  });
  frontWheel.position.set(0, 0.28, 1.05);
  root.add(frontWheel);
  wheels.push(frontWheel);
  registerExplodable(explodables, frontWheel, 0, 0, 0.34);

  for (const side of [-0.58, 0.58]) {
    const rearWheel = createWheelAssembly({
      tireRadius: 0.3,
      tubeRadius: 0.095,
      rimHex: palette.rimHex,
      spokeCount: 6,
    });
    rearWheel.position.set(side, 0.3, -0.78);
    root.add(rearWheel);
    wheels.push(rearWheel);
    registerExplodable(explodables, rearWheel, side > 0 ? 0.28 : -0.28, 0, -0.15);
  }

  // Chassis & Drivetrain pod
  const floorDeck = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.12, 1.95),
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
  registerExplodable(explodables, underPod, 0, -0.16, 0);

  // Front Nose + Double Headlights + Windshield
  const frontCabGroup = new THREE.Group();
  const frontNose = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.56, 0.42),
    bodyMat,
  );
  frontNose.position.set(0, 0.68, 0.86);
  frontNose.rotation.x = -0.18;
  frontCabGroup.add(frontNose);

  const frontFender = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.06, 0.36),
    bodyMat,
  );
  frontFender.position.set(0, 0.51, 1.06);
  frontCabGroup.add(frontFender);

  for (const side of [-0.19, 0.19]) {
    const lampBezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.05, 16),
      chromeMat,
    );
    lampBezel.rotation.x = Math.PI / 2;
    lampBezel.position.set(side, 0.64, 1.08);
    frontCabGroup.add(lampBezel);

    const bulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.06, 16),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#fef3c7',
        emissiveIntensity: 1.7,
      }),
    );
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(side, 0.64, 1.09);
    frontCabGroup.add(bulb);
  }

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.58, 0.04),
    glassMat,
  );
  windshield.position.set(0, 1.24, 0.72);
  windshield.rotation.x = -0.26;
  frontCabGroup.add(windshield);
  root.add(frontCabGroup);
  registerExplodable(explodables, frontCabGroup, 0, 0.14, 0.28);

  // Driver Seat & Passenger Benches
  const driverSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.14, 0.34),
    seatMat,
  );
  driverSeat.position.set(0, 0.62, 0.42);
  root.add(driverSeat);

  for (const side of [-0.4, 0.4]) {
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 1.05),
      seatMat,
    );
    bench.position.set(side, 0.6, -0.45);
    root.add(bench);

    const sidePanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.46, 1.38),
      bodyMat,
    );
    sidePanel.position.set(side > 0 ? 0.58 : -0.58, 0.64, -0.38);
    root.add(sidePanel);
    registerExplodable(explodables, sidePanel, side > 0 ? 0.26 : -0.26, 0.08, 0);
  }

  const rearPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.54, 0.08),
    bodyMat,
  );
  rearPanel.position.set(0, 0.66, -1.04);
  root.add(rearPanel);
  registerExplodable(explodables, rearPanel, 0, 0.08, -0.28);

  // Canopy roof & pillars assembly (lifts smoothly upward on explode!)
  const canopyGroup = new THREE.Group();
  const pillarCoords: [number, number][] = [
    [-0.4, 0.65],
    [0.4, 0.65],
    [-0.56, -0.15],
    [0.56, -0.15],
    [-0.56, -1.02],
    [0.56, -1.02],
  ];
  for (const [px, pz] of pillarCoords) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1.04, 8),
      enclosedCabin ? chassisMat : chromeMat,
    );
    pillar.position.set(px, 1.15, pz);
    canopyGroup.add(pillar);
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

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.1, 1.98),
    enclosedCabin ? bodyMat : chassisMat,
  );
  roof.position.set(0, 1.66, -0.18);
  canopyGroup.add(roof);

  const roofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.04, 1.96),
    accentMat,
  );
  roofTrim.position.set(0, 1.62, -0.18);
  canopyGroup.add(roofTrim);
  root.add(canopyGroup);
  registerExplodable(explodables, canopyGroup, 0, 0.52, 0);

  groundGroupOnZero(root, explodables);
  return { group: root, wheels, explodables };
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

export function disposeObjectTree(root: THREE.Object3D): void {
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
}
