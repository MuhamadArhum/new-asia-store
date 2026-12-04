import { CareeraColorId } from '../utils/dealership';

export type CameraPresetId = 'hero' | 'side' | 'front' | 'top';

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
  minDistance: 2.55,
  maxDistance: 7.2,
  minPolarAngle: 0.2,
  maxPolarAngle: Math.PI / 2 - 0.08,
} as const;

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  hero: {
    id: 'hero',
    label: '3/4 Hero',
    position: [3.35, 1.85, 3.75],
    target: [0, 0.65, 0],
  },
  side: {
    id: 'side',
    label: 'Side',
    position: [4.25, 1.15, 0.08],
    target: [0, 0.68, 0],
  },
  front: {
    id: 'front',
    label: 'Front',
    position: [0.08, 1.25, 4.2],
    target: [0, 0.72, 0],
  },
  top: {
    id: 'top',
    label: 'Aerial',
    position: [1.35, 4.35, 2.3],
    target: [0, 0.45, 0],
  },
};

export const CAMERA_PRESET_ORDER: CameraPresetId[] = [
  'hero',
  'side',
  'front',
  'top',
];

export function getCameraPreset(
  id: CameraPresetId,
  wideHeroOffset = false,
): CameraPresetConfig {
  const base = CAMERA_PRESETS[id] ?? CAMERA_PRESETS.hero;
  if (!wideHeroOffset) {
    return base;
  }
  // Shift look target slightly toward -X so the 3D vehicle sits prominently on the right-center stage
  return {
    ...base,
    position: [base.position[0] - 0.85, base.position[1], base.position[2] + 0.35],
    target: [base.target[0] - 0.95, base.target[1], base.target[2]],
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

/** Frame-rate independent exponential damping helper. */
export function dampScalar(
  current: number,
  target: number,
  lambda: number,
  deltaSeconds: number,
): number {
  const safeDt = Math.min(0.1, Math.max(0, deltaSeconds));
  return current + (target - current) * (1 - Math.exp(-lambda * safeDt));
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
