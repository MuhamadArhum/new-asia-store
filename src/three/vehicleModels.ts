import * as THREE from 'three';
import { Vehicle3DPalette } from './showroomConfig';

export interface BuiltVehicleRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
}

export interface BuiltShowroomStage {
  stageGroup: THREE.Group;
  ringMaterial: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
}

/**
 * Creates a crisp procedural radial showroom deck texture on an offscreen 2D canvas.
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

    // Subtle concentric brushed metallic rings
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1.5;
    for (let r = 44; r < size * 0.48; r += 26) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Precision tick marks around perimeter
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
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

/**
 * Creates a soft contact shadow radial disc texture so vehicles feel anchored even without PCF shadow maps.
 */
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
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
    grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.36)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a procedural showroom floor grid texture.
 */
function createFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090f1d';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 2;
    const step = 64;
    for (let x = 0; x <= size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    for (let y = 0; y <= size; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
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

  // Studio floor plane
  const floorGeo = new THREE.CircleGeometry(14, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.72,
    metalness: 0.2,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.16;
  floor.receiveShadow = enableShadows;
  stageGroup.add(floor);

  // Lower plinth step
  const lowerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.26, 2.38, 0.09, 56),
    new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.45,
      metalness: 0.65,
    }),
  );
  lowerPlinth.position.y = -0.11;
  lowerPlinth.receiveShadow = enableShadows;
  stageGroup.add(lowerPlinth);

  // Main rotating turntable deck (top sits at y = 0)
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    roughness: 0.34,
    metalness: 0.55,
  });
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.05, 2.12, 0.08, 64),
    deckMat,
  );
  deck.position.y = -0.04;
  deck.receiveShadow = enableShadows;
  stageGroup.add(deck);

  // Recessed LED accent ring
  const ringMaterial = new THREE.MeshStandardMaterial({
    color: '#D32F2F',
    emissive: '#D32F2F',
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });
  const accentRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.09, 0.022, 12, 72),
    ringMaterial,
  );
  accentRing.rotation.x = Math.PI / 2;
  accentRing.position.y = -0.055;
  stageGroup.add(accentRing);

  // Contact shadow disc right on y = 0.004
  const contactPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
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

  return {
    stageGroup,
    ringMaterial,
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
    group.position.y -= box.min.y;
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
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.28,
    metalness: 0.9,
  });

  // Tire oriented so wheel axis is X (rolls forward along +Z)
  const tire = new THREE.Mesh(
    new THREE.TorusGeometry(tireRadius - tubeRadius, tubeRadius, 14, 32),
    rubberMat,
  );
  tire.rotation.y = Math.PI / 2;
  wheel.add(tire);

  // Inner alloy / spoked rim ring
  const innerR = tireRadius - tubeRadius * 1.9;
  const rimBand = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR, innerR, tubeRadius * 1.25, 24, 1, true),
    rimMat,
  );
  rimBand.rotation.z = Math.PI / 2;
  rimMat.side = THREE.DoubleSide;
  wheel.add(rimBand);

  // Optional rim stripe highlight
  if (accentHex) {
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(innerR * 0.96, 0.012, 8, 28),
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

  // Center hub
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

  // Spokes
  const spokeGeo = new THREE.CylinderGeometry(0.011, 0.011, innerR * 1.9, 6);
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI;
    const spoke = new THREE.Mesh(spokeGeo, steelMat);
    spoke.rotation.x = angle;
    wheel.add(spoke);
  }

  // Brake disc rotor
  if (withBrakeDisc) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(innerR * 0.62, innerR * 0.62, 0.018, 20),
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

  // Wheels (Front +Z, Rear -Z)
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

  // Engine crankcase, finned cylinder & aluminum skid plate
  const crankcase = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.28, 0.42),
    frameMat,
  );
  crankcase.position.set(0, 0.46, 0.04);
  root.add(crankcase);

  const cylinder = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.22),
    chromeMat,
  );
  cylinder.position.set(0, 0.68, 0.1);
  cylinder.rotation.x = 0.18;
  root.add(cylinder);

  const skidPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.05, 0.48),
    chromeMat,
  );
  skidPlate.position.set(0, 0.29, 0.14);
  skidPlate.rotation.x = -0.22;
  root.add(skidPlate);

  // Tubular crash guards flanking tank/engine
  for (const side of [-0.24, 0.24]) {
    const guardBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.46, 10),
      guardMat,
    );
    guardBar.position.set(side, 0.62, 0.25);
    guardBar.rotation.x = 0.55;
    guardBar.rotation.z = side > 0 ? -0.25 : 0.25;
    root.add(guardBar);
  }

  // Upswept adventure exhaust
  const exhaustPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.06, 0.85, 12),
    chromeMat,
  );
  exhaustPipe.position.set(0.21, 0.56, -0.58);
  exhaustPipe.rotation.x = Math.PI / 2 - 0.28;
  root.add(exhaustPipe);

  // Trellis frame & sculpted fuel tank
  const mainSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.92),
    frameMat,
  );
  mainSpine.position.set(0, 0.84, 0.08);
  mainSpine.rotation.x = -0.08;
  root.add(mainSpine);

  const tankBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.26, 0.64),
    paintMat,
  );
  tankBody.position.set(0, 1.0, 0.24);
  tankBody.rotation.x = -0.14;
  root.add(tankBody);

  // Tank beak shrouds
  for (const side of [-0.21, 0.21]) {
    const shroud = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.24, 0.36),
      paintMat,
    );
    shroud.position.set(side, 0.93, 0.4);
    shroud.rotation.x = 0.25;
    root.add(shroud);
  }

  // Adventure front beak fender
  const beak = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.05, 0.44),
    paintMat,
  );
  beak.position.set(0, 0.88, 0.84);
  beak.rotation.x = 0.14;
  root.add(beak);

  // Stepped dual seat
  const riderSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.29, 0.11, 0.48),
    seatMat,
  );
  riderSeat.position.set(0, 0.91, -0.26);
  root.add(riderSeat);

  const pillionSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.27, 0.1, 0.36),
    seatMat,
  );
  pillionSeat.position.set(0, 0.98, -0.66);
  pillionSeat.rotation.x = -0.06;
  root.add(pillionSeat);

  // Optional Adventure Touring Top Box & Rack
  if (palette.hasTopBox) {
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.04, 0.36),
      frameMat,
    );
    rack.position.set(0, 0.96, -0.96);
    root.add(rack);

    const topBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.28, 0.36),
      frameMat,
    );
    topBox.position.set(0, 1.12, -0.98);
    root.add(topBox);

    const reflector = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.02),
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 0.9,
      }),
    );
    reflector.position.set(0, 1.12, -1.165);
    root.add(reflector);
  }

  // Inverted USD Front Forks (raked forward toward front wheel)
  for (const side of [-0.14, 0.14]) {
    const upperTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.62, 12),
      forkMat,
    );
    upperTube.position.set(side, 0.94, 0.72);
    upperTube.rotation.x = -0.44;
    root.add(upperTube);

    const lowerStanchion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.48, 12),
      chromeMat,
    );
    lowerStanchion.position.set(side, 0.59, 0.89);
    lowerStanchion.rotation.x = -0.44;
    root.add(lowerStanchion);
  }

  // Wide Adventure Handlebars, handguards & mirrors
  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.82, 10),
    chromeMat,
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.24, 0.56);
  root.add(handlebar);

  for (const side of [-0.36, 0.36]) {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.16, 8),
      seatMat,
    );
    grip.rotation.z = Math.PI / 2;
    grip.position.set(side, 1.24, 0.55);
    root.add(grip);

    const mirrorStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6),
      frameMat,
    );
    mirrorStem.position.set(side * 0.72, 1.33, 0.56);
    mirrorStem.rotation.z = side > 0 ? -0.3 : 0.3;
    root.add(mirrorStem);
  }

  // Front Rally Tower, LED Projector Headlamp & Tall Clear Windscreen
  const cowl = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.24, 0.24),
    frameMat,
  );
  cowl.position.set(0, 1.08, 0.72);
  root.add(cowl);

  const headlamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.06, 20),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fef3c7',
      emissiveIntensity: 1.8,
      roughness: 0.1,
    }),
  );
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0, 1.07, 0.85);
  root.add(headlamp);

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
  root.add(windscreen);

  groundGroupOnZero(root);
  return { group: root, wheels };
}

function buildElectricScooter(palette: Vehicle3DPalette): BuiltVehicleRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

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

  // 12" Scooter Wheels (rear with hub motor)
  const frontWheel = createWheelAssembly({
    tireRadius: 0.28,
    tubeRadius: 0.085,
    rimHex: palette.rimHex,
    spokeCount: 6,
  });
  frontWheel.position.set(0, 0.28, 0.72);
  root.add(frontWheel);
  wheels.push(frontWheel);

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

  // Flat commuter floorboard deck & lithium battery tray
  const floorboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.12, 0.72),
    trimMat,
  );
  floorboard.position.set(0, 0.3, 0.02);
  root.add(floorboard);

  const sideTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.05, 0.68),
    accentMat,
  );
  sideTrim.position.set(0, 0.27, 0.02);
  root.add(sideTrim);

  // Curved front shield / leg apron
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.56, 0.22),
    bodyMat,
  );
  apron.position.set(0, 0.63, 0.53);
  apron.rotation.x = -0.24;
  root.add(apron);

  const frontFender = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.06, 0.34),
    bodyMat,
  );
  frontFender.position.set(0, 0.5, 0.73);
  frontFender.rotation.x = 0.22;
  root.add(frontFender);

  // Front fork tubes
  for (const side of [-0.1, 0.1]) {
    const fork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.44, 10),
      chromeMat,
    );
    fork.position.set(side, 0.48, 0.64);
    fork.rotation.x = -0.26;
    root.add(fork);
  }

  // Rear body fairing shell covering under-seat 8L storage
  const rearBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.36, 0.74),
    bodyMat,
  );
  rearBody.position.set(0, 0.58, -0.45);
  root.add(rearBody);

  // Contoured E-Scooter Saddle + Backrest (or Cargo Rack on Yaari Plus)
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.12, 0.64),
    seatMat,
  );
  seat.position.set(0, 0.81, -0.42);
  root.add(seat);

  if (palette.hasCargoRack) {
    const cargoPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.05, 0.42),
      trimMat,
    );
    cargoPlatform.position.set(0, 0.86, -0.84);
    root.add(cargoPlatform);

    const cargoRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.14, 0.04),
      accentMat,
    );
    cargoRail.position.set(0, 0.94, -1.03);
    root.add(cargoRail);
  } else {
    const backrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.22, 0.08),
      seatMat,
    );
    backrest.position.set(0, 0.96, -0.78);
    backrest.rotation.x = -0.15;
    root.add(backrest);
  }

  // Handlebar head unit + Glowing Digital LCD screen + LED headlamp bar
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.34, 10),
    trimMat,
  );
  stem.position.set(0, 0.96, 0.44);
  stem.rotation.x = -0.2;
  root.add(stem);

  const headUnit = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.14, 0.22),
    bodyMat,
  );
  headUnit.position.set(0, 1.12, 0.43);
  root.add(headUnit);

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
  root.add(lcdScreen);

  const ledHeadlamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.08, 0.04),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#e0f2fe',
      emissiveIntensity: 1.7,
    }),
  );
  ledHeadlamp.position.set(0, 0.74, 0.65);
  root.add(ledHeadlamp);

  // Wide handlebars & side mirrors
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8),
    chromeMat,
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.11, 0.41);
  root.add(bar);

  for (const side of [-0.25, 0.25]) {
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.06, 0.02),
      trimMat,
    );
    mirror.position.set(side, 1.24, 0.42);
    root.add(mirror);
  }

  groundGroupOnZero(root);
  return { group: root, wheels };
}

function buildThreeWheeler(
  palette: Vehicle3DPalette,
  enclosedCabin: boolean,
): BuiltVehicleRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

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

  // 3 Commercial Wheels: 1 front (+Z), 2 rear left/right (-Z)
  const frontWheel = createWheelAssembly({
    tireRadius: 0.28,
    tubeRadius: 0.085,
    rimHex: palette.rimHex,
    spokeCount: 6,
  });
  frontWheel.position.set(0, 0.28, 1.05);
  root.add(frontWheel);
  wheels.push(frontWheel);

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
  }

  // Heavy-duty main floor deck & rear axle housing
  const floorDeck = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.12, 1.95),
    chassisMat,
  );
  floorDeck.position.set(0, 0.35, -0.05);
  root.add(floorDeck);

  // Rear axle + EV battery bay or Euro-2 water-cooled housing
  const underPod = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.18, 0.62),
    enclosedCabin ? accentMat : chromeMat,
  );
  underPod.position.set(0, 0.27, -0.45);
  root.add(underPod);

  // Front Nose Cowl + Fender + Sloped Windshield
  const frontNose = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.56, 0.42),
    bodyMat,
  );
  frontNose.position.set(0, 0.68, 0.86);
  frontNose.rotation.x = -0.18;
  root.add(frontNose);

  const frontFender = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.06, 0.36),
    bodyMat,
  );
  frontFender.position.set(0, 0.51, 1.06);
  root.add(frontFender);

  // Double Headlight Signature Design
  for (const side of [-0.19, 0.19]) {
    const lampBezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.05, 16),
      chromeMat,
    );
    lampBezel.rotation.x = Math.PI / 2;
    lampBezel.position.set(side, 0.64, 1.08);
    root.add(lampBezel);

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
    root.add(bulb);
  }

  // Windshield Frame + Panoramic Glass
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.58, 0.04),
    glassMat,
  );
  windshield.position.set(0, 1.24, 0.72);
  windshield.rotation.x = -0.26;
  root.add(windshield);

  // Driver Bench + Rear Facing Passenger Benches (6-Seater configuration)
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

    // Side body panel waist
    const sidePanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.46, 1.38),
      bodyMat,
    );
    sidePanel.position.set(side > 0 ? 0.58 : -0.58, 0.64, -0.38);
    root.add(sidePanel);
  }

  // Rear Tailgate + Bumper + Accent Strip
  const rearPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.54, 0.08),
    bodyMat,
  );
  rearPanel.position.set(0, 0.66, -1.04);
  root.add(rearPanel);

  // Canopy Pillars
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
    root.add(pillar);
  }

  // Enclosed cabin clear side windows vs Open canopy
  if (enclosedCabin) {
    for (const side of [-0.57, 0.57]) {
      const sideGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.56, 1.2),
        glassMat,
      );
      sideGlass.position.set(side, 1.18, -0.35);
      root.add(sideGlass);
    }
  }

  // Roof Canopy + Brand Accent Stripe
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.1, 1.98),
    enclosedCabin ? bodyMat : chassisMat,
  );
  roof.position.set(0, 1.66, -0.18);
  root.add(roof);

  const roofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.04, 1.96),
    accentMat,
  );
  roofTrim.position.set(0, 1.62, -0.18);
  root.add(roofTrim);

  groundGroupOnZero(root);
  return { group: root, wheels };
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
