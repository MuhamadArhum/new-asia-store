import { CareeraColorId } from '../utils/dealership';

export type CameraPresetId = 'hero' | 'side' | 'front' | 'top' | 'engine' | 'cockpit';

export type Vehicle3DArchetype =
  | 'adventure-bike'
  | 'electric-scooter'
  | 'rickshaw-open'
  | 'rickshaw-enclosed';

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface Vehicle3DPalette {
  archetype: Vehicle3DArchetype;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  forkHex: string;
  rimHex: string;
  ringGlowHex: string;
  hasCargoRack?: boolean;
  hasTopBox?: boolean;
}

export const ORBIT_BOUNDS = {
  minDistance: 1.9,
  maxDistance: 7.4,
  minPolarAngle: 0.2,
  maxPolarAngle: Math.PI / 2 - 0.08,
} as const;

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  hero: {
    id: 'hero',
    label: '3/4 Hero',
    position: [4.25, 1.42, 1.55],
    target: [0, 0.68, 0],
  },
  side: {
    id: 'side',
    label: 'Side',
    position: [4.25, 1.05, 0.12],
    target: [0, 0.68, 0],
  },
  front: {
    id: 'front',
    label: 'Front',
    position: [0.32, 1.18, 3.95],
    target: [0, 0.72, 0],
  },
  top: {
    id: 'top',
    label: 'Aerial',
    position: [1.55, 4.15, 2.15],
    target: [0, 0.45, 0],
  },
  engine: {
    id: 'engine',
    label: 'Drivetrain',
    position: [2.45, 0.84, 0.08],
    target: [0, 0.56, 0],
  },
  cockpit: {
    id: 'cockpit',
    label: 'Cockpit',
    position: [1.45, 1.75, -0.55],
    target: [0, 1.12, 0.45],
  },
};

export const CAMERA_PRESET_ORDER: CameraPresetId[] = [
  'hero',
  'side',
  'front',
  'top',
  'engine',
  'cockpit',
];

export function getCameraPreset(
  id: CameraPresetId,
  wideHeroOffset = false,
): CameraPresetConfig {
  const base = CAMERA_PRESETS[id] ?? CAMERA_PRESETS.hero;
  if (!wideHeroOffset) {
    return base;
  }
  // Shift camera+target perpendicular to forward look ray toward screen-left
  // so the sculpted 3D vehicle sits prominently right-of-center while keeping full side profile.
  const dx = base.target[0] - base.position[0];
  const dz = base.target[2] - base.position[2];
  const len = Math.hypot(dx, dz) || 1;
  // Screen-left horizontal vector = up(0,1,0) x forward = (dz/len, 0, -dx/len)
  const leftX = dz / len;
  const leftZ = -dx / len;
  const shift = id === 'engine' || id === 'cockpit' ? 0.38 : 0.62;

  return {
    ...base,
    position: [
      Number((base.position[0] + leftX * shift).toFixed(3)),
      base.position[1],
      Number((base.position[2] + leftZ * shift).toFixed(3)),
    ],
    target: [
      Number((base.target[0] + leftX * shift).toFixed(3)),
      base.target[1],
      Number((base.target[2] + leftZ * shift).toFixed(3)),
    ],
  };
}

export function clampOrbitDistance(distance: number): number {
  return Math.min(
    ORBIT_BOUNDS.maxDistance,
    Math.max(ORBIT_BOUNDS.minDistance, distance),
  );
}

export function clampExplodedFactor(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function computeExplodedCoord(
  base: number,
  offset: number,
  factor: number,
): number {
  return base + offset * clampExplodedFactor(factor);
}

export function dampScalar(
  current: number,
  target: number,
  lambda: number,
  deltaSeconds: number,
): number {
  const safeDt = Math.min(0.1, Math.max(0, deltaSeconds));
  return current + (target - current) * (1 - Math.exp(-lambda * safeDt));
}

export interface AssemblyStageMeta {
  index: number;
  label: string;
  kicker: string;
  headline: string;
  subline: string;
  calloutBadge: string | null;
  targetProgress: number;
  explodedFactor: number;
  glowHex: string;
  glowIntensity: number;
}

export const ASSEMBLY_STAGES: readonly AssemblyStageMeta[] = [
  {
    index: 0,
    label: 'Exploded Parts',
    kicker: '01 / COMPONENT ARCHITECTURE',
    headline: 'SCROLL.\nWATCH YOUR DREAM\nRIDE BUILD ITSELF.',
    subline:
      'Every frame weld, suspension fork, drivetrain hub, and aero fairing suspended in studio precision before final lock.',
    calloutBadge: null,
    targetProgress: 0,
    explodedFactor: 1,
    glowHex: '#94A3B8',
    glowIntensity: 0.75,
  },
  {
    index: 1,
    label: 'Chassis & Core',
    kicker: '02 / CHASSIS & POWERTRAIN',
    headline: 'ENGINEERED\nAROUND A\nREINFORCED CORE.',
    subline:
      'Tubular steel spine, water-cooled or electric hub powertrain, and heavy-duty Pakistani road suspension converge into alignment.',
    calloutBadge: 'CHASSIS ALIGNMENT',
    targetProgress: 0.36,
    explodedFactor: 0.48,
    glowHex: '#38BDF8',
    glowIntensity: 1.35,
  },
  {
    index: 2,
    label: 'Built Part By Part',
    kicker: '03 / PRECISION LOCK',
    headline: 'SCROLL.\nWATCH YOUR DREAM\nRIDE BUILD ITSELF.',
    subline:
      'Aero tank shrouds, digital cockpit, lighting arrays, and forged wheels seat into factory tolerance.',
    calloutBadge: 'BUILT PART BY PART',
    targetProgress: 0.72,
    explodedFactor: 0.14,
    glowHex: '#38BDF8',
    glowIntensity: 1.85,
  },
  {
    index: 3,
    label: 'Fully Assembled',
    kicker: '04 / READY FOR PAKISTAN ROADS',
    headline: 'YOUR RIDE.\nFULLY ASSEMBLED.',
    subline:
      'Street-calibrated, torque-checked, and backed by nationwide New Asia spare parts & PKR installment plans.',
    calloutBadge: null,
    targetProgress: 1,
    explodedFactor: 0,
    glowHex: '#D32F2F',
    glowIntensity: 1.25,
  },
] as const;

export interface ComputedAssemblyState {
  progress: number;
  stageIndex: number;
  stage: AssemblyStageMeta;
  explodedFactor: number;
  glowIntensity: number;
  isCyanPhase: boolean;
}

export function clampAssemblyProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/**
 * Maps continuous scroll or stepper progress [0..1] to the 4-stage automotive
 * studio assembly curve matching the DRIVE FORGE reference flow.
 */
export function computeAssemblyState(rawProgress: number): ComputedAssemblyState {
  const progress = clampAssemblyProgress(rawProgress);

  let stageIndex = 0;
  if (progress >= 0.85) {
    stageIndex = 3;
  } else if (progress >= 0.54) {
    stageIndex = 2;
  } else if (progress >= 0.22) {
    stageIndex = 1;
  }

  // Piecewise linear curve so Stage 0 lingers briefly exploded,
  // Stages 1-2 converge briskly, and Stage 3 locks cleanly to 0.
  let explodedFactor = 0;
  if (progress <= 0.15) {
    explodedFactor = 1 - (progress / 0.15) * 0.12;
  } else if (progress <= 0.55) {
    const t = (progress - 0.15) / 0.4;
    explodedFactor = 0.88 - t * 0.58;
  } else if (progress <= 0.88) {
    const t = (progress - 0.55) / 0.33;
    explodedFactor = 0.3 - t * 0.3;
  } else {
    explodedFactor = 0;
  }

  const stage = ASSEMBLY_STAGES[stageIndex];
  const cyanPeak =
    progress > 0.2 && progress < 0.88
      ? Math.sin(((progress - 0.2) / 0.68) * Math.PI)
      : 0;

  return {
    progress,
    stageIndex,
    stage,
    explodedFactor: clampExplodedFactor(explodedFactor),
    glowIntensity: Number((0.75 + cyanPeak * 1.15).toFixed(3)),
    isCyanPhase: stageIndex === 1 || stageIndex === 2,
  };
}

export function getVehicle3DProfile(
  vehicleId: string,
  careeraColor: CareeraColorId = 'red',
): Vehicle3DPalette {
  if (vehicleId === 'careera-250') {
    if (careeraColor === 'green') {
      return {
        archetype: 'adventure-bike',
        primaryHex: '#1E293B',
        secondaryHex: '#0F172A',
        accentHex: '#A3E635',
        forkHex: '#334155',
        rimHex: '#A3E635',
        ringGlowHex: '#84CC16',
        hasTopBox: true,
      };
    }
    if (careeraColor === 'yellow') {
      return {
        archetype: 'adventure-bike',
        primaryHex: '#FACC15',
        secondaryHex: '#334155',
        accentHex: '#E2E8F0',
        forkHex: '#94A3B8',
        rimHex: '#CBD5E1',
        ringGlowHex: '#F59E0B',
        hasTopBox: true,
      };
    }
    return {
      archetype: 'adventure-bike',
      primaryHex: '#D32F2F',
      secondaryHex: '#334155',
      accentHex: '#F59E0B',
      forkHex: '#D97706',
      rimHex: '#CBD5E1',
      ringGlowHex: '#D32F2F',
      hasTopBox: true,
    };
  }

  if (vehicleId === 'six-seater-euro2') {
    return {
      archetype: 'rickshaw-open',
      primaryHex: '#F59E0B',
      secondaryHex: '#0F172A',
      accentHex: '#D32F2F',
      forkHex: '#94A3B8',
      rimHex: '#CBD5E1',
      ringGlowHex: '#F59E0B',
    };
  }

  if (vehicleId === 'ramza-zs200zk') {
    return {
      archetype: 'rickshaw-enclosed',
      primaryHex: '#F8FAFC',
      secondaryHex: '#0F172A',
      accentHex: '#10B981',
      forkHex: '#64748B',
      rimHex: '#CBD5E1',
      ringGlowHex: '#10B981',
    };
  }

  if (vehicleId === 'ramza-linbo') {
    return {
      archetype: 'electric-scooter',
      primaryHex: '#DC2626',
      secondaryHex: '#1E293B',
      accentHex: '#F8FAFC',
      forkHex: '#94A3B8',
      rimHex: '#94A3B8',
      ringGlowHex: '#EF4444',
    };
  }

  if (vehicleId === 'ramza-yaari-plus') {
    return {
      archetype: 'electric-scooter',
      primaryHex: '#334155',
      secondaryHex: '#0F172A',
      accentHex: '#F59E0B',
      forkHex: '#64748B',
      rimHex: '#CBD5E1',
      ringGlowHex: '#F59E0B',
      hasCargoRack: true,
    };
  }

  if (vehicleId === 'ramza-liberty-ultra') {
    return {
      archetype: 'electric-scooter',
      primaryHex: '#1E293B',
      secondaryHex: '#475569',
      accentHex: '#10B981',
      forkHex: '#94A3B8',
      rimHex: '#E2E8F0',
      ringGlowHex: '#10B981',
    };
  }

  if (vehicleId === 'ramza-liberty') {
    return {
      archetype: 'electric-scooter',
      primaryHex: '#0F172A',
      secondaryHex: '#334155',
      accentHex: '#38BDF8',
      forkHex: '#94A3B8',
      rimHex: '#CBD5E1',
      ringGlowHex: '#38BDF8',
    };
  }

  // Default / Ramza EX3
  return {
    archetype: 'electric-scooter',
    primaryHex: '#111827',
    secondaryHex: '#334155',
    accentHex: '#D32F2F',
    forkHex: '#CBD5E1',
    rimHex: '#CBD5E1',
    ringGlowHex: '#D32F2F',
  };
}
