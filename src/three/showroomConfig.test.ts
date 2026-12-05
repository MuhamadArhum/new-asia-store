import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ORBIT_BOUNDS,
  clampExplodedFactor,
  clampOrbitDistance,
  computeAssemblyState,
  computeExplodedCoord,
  dampScalar,
  getCameraPreset,
  getVehicle3DProfile,
} from './showroomConfig';

test('getVehicle3DProfile maps Careera 250CC color variants accurately', () => {
  const red = getVehicle3DProfile('careera-250', 'red');
  assert.equal(red.archetype, 'adventure-bike');
  assert.equal(red.primaryHex, '#D32F2F');
  assert.equal(red.forkHex, '#D97706');

  const green = getVehicle3DProfile('careera-250', 'green');
  assert.equal(green.archetype, 'adventure-bike');
  assert.equal(green.primaryHex, '#1E293B');
  assert.equal(green.accentHex, '#A3E635');

  const yellow = getVehicle3DProfile('careera-250', 'yellow');
  assert.equal(yellow.archetype, 'adventure-bike');
  assert.equal(yellow.primaryHex, '#FACC15');
});

test('getVehicle3DProfile maps 3-wheelers and all 5 Ramza e-scooters cleanly', () => {
  assert.equal(getVehicle3DProfile('six-seater-euro2').archetype, 'rickshaw-open');
  assert.equal(getVehicle3DProfile('ramza-zs200zk').archetype, 'rickshaw-enclosed');
  assert.equal(getVehicle3DProfile('ramza-ex3').archetype, 'electric-scooter');
  assert.equal(getVehicle3DProfile('ramza-linbo').primaryHex, '#DC2626');
  assert.equal(getVehicle3DProfile('ramza-yaari-plus').hasCargoRack, true);
  assert.equal(getVehicle3DProfile('ramza-liberty-ultra').accentHex, '#10B981');
});

test('getCameraPreset and clampOrbitDistance enforce safe bounds and wide hero offset', () => {
  const hero = getCameraPreset('hero');
  assert.equal(hero.position.length, 3);
  assert.ok(hero.position[1] > 0.5);
  assert.equal(hero.target[0], 0);

  const wideHero = getCameraPreset('hero', true);
  assert.ok(wideHero.target[0] < 0);
  // Perpendicular screen-left shift must preserve the camera look vector
  const baseDx = hero.target[0] - hero.position[0];
  const baseDz = hero.target[2] - hero.position[2];
  const wideDx = wideHero.target[0] - wideHero.position[0];
  const wideDz = wideHero.target[2] - wideHero.position[2];
  assert.ok(Math.abs(baseDx - wideDx) < 0.01);
  assert.ok(Math.abs(baseDz - wideDz) < 0.01);

  const enginePreset = getCameraPreset('engine');
  assert.equal(enginePreset.label, 'Drivetrain');
  assert.ok(enginePreset.position[0] > 1.5);

  const cockpitPreset = getCameraPreset('cockpit');
  assert.equal(cockpitPreset.label, 'Cockpit');
  assert.ok(cockpitPreset.position[1] > 1.4);

  assert.equal(clampOrbitDistance(0.4), ORBIT_BOUNDS.minDistance);
  assert.equal(clampOrbitDistance(15), ORBIT_BOUNDS.maxDistance);
  assert.equal(clampOrbitDistance(4), 4);
});

test('exploded factor clamping and coordinate calculation remain bounded', () => {
  assert.equal(clampExplodedFactor(-1), 0);
  assert.equal(clampExplodedFactor(2), 1);
  assert.equal(clampExplodedFactor(0.5), 0.5);
  assert.equal(computeExplodedCoord(1.0, 0.4, 0), 1.0);
  assert.equal(computeExplodedCoord(1.0, 0.4, 1), 1.4);
});

test('dampScalar moves monotonically toward target regardless of small delta spikes', () => {
  const next = dampScalar(0, 10, 6, 0.016);
  assert.ok(next > 0 && next < 10);

  const clampedSpike = dampScalar(0, 10, 6, 2);
  assert.ok(clampedSpike < 10);
});

test('computeAssemblyState transitions across all 4 DRIVE FORGE stages cleanly', () => {
  const s0 = computeAssemblyState(0);
  assert.equal(s0.stageIndex, 0);
  assert.equal(s0.explodedFactor, 1);

  const s1 = computeAssemblyState(0.36);
  assert.equal(s1.stageIndex, 1);
  assert.equal(s1.isCyanPhase, true);

  const s2 = computeAssemblyState(0.72);
  assert.equal(s2.stageIndex, 2);
  assert.equal(s2.stage.calloutBadge, 'BUILT PART BY PART');

  const s3 = computeAssemblyState(1);
  assert.equal(s3.stageIndex, 3);
  assert.equal(s3.explodedFactor, 0);
});
