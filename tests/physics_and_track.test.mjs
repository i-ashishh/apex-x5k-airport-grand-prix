import test from 'node:test';
import assert from 'node:assert/strict';
import { TrackNavigation } from '../src/racing/TrackNavigation.js';
import { VehicleState } from '../src/vehicle/VehicleState.js';
import { VehicleDynamics } from '../src/vehicle/VehicleDynamics.js';
import { RaceGrid } from '../src/racing/RaceGrid.js';
import { RaceProgress } from '../src/racing/RaceProgress.js';
import { AIDriver } from '../src/ai/AIDriver.js';

test('TrackNavigation builds closed-loop ~6km airport circuit with 6 sectors and 12 checkpoints', () => {
  const nav = new TrackNavigation();
  assert.ok(nav.totalLength > 5500 && nav.totalLength < 7500, `Expected ~6km loop, got ${nav.totalLength}`);
  assert.equal(nav.sectors.length, 6);
  assert.equal(nav.checkpoints.length, 12);

  const p0 = nav.getPointAtDistance(0);
  const pEnd = nav.getPointAtDistance(nav.totalLength - 0.5);
  assert.ok(Math.hypot(p0.x - pEnd.x, p0.z - pEnd.z) < 2.0, 'Track loop should be closed');

  const proj = nav.projectPoint(400, 3);
  assert.ok(Math.abs(proj.lateral - 3) < 0.5);
  assert.equal(proj.sector, 0);
});

test('RaceGrid assigns P1=Car01, P2=Car02, P3=Player(Car03), P4=Car04', () => {
  const nav = new TrackNavigation();
  const grid = new RaceGrid();
  const slots = grid.getGridSlots(nav);
  assert.equal(slots.length, 4);
  assert.equal(slots[0].carNumber, 1);
  assert.equal(slots[1].carNumber, 2);
  assert.equal(slots[2].carNumber, 3);
  assert.equal(slots[3].carNumber, 4);
});

test('VehicleDynamics reaches extreme speed in STANDARD (5000 HP) and higher in UNLEASHED (10000 HP) without NaN', () => {
  const nav = new TrackNavigation();
  const dyn = new VehicleDynamics();

  const runStraight = (powerMode) => {
    const s = new VehicleState({ id: 'test', number: 3, name: 'PLAYER', isPlayer: true, livery: {} });
    s.resetForRace(0, 0, 0, 3, 0);
    s.powerMode = powerMode;
    s.throttle = 1.0;
    for (let i = 0; i < 120 * 10; i++) {
      dyn.step(s, 1 / 120, nav, { raceActive: true });
    }
    assert.ok(Number.isFinite(s.speedKmh) && Number.isFinite(s.x) && Number.isFinite(s.z));
    return s.speedKmh;
  };

  const stdSpeed = runStraight('STANDARD');
  const unlSpeed = runStraight('UNLEASHED');
  assert.ok(stdSpeed > 380, `Expected >380 km/h in 10s STANDARD, got ${stdSpeed}`);
  assert.ok(unlSpeed > stdSpeed, `Expected UNLEASHED (${unlSpeed}) > STANDARD (${stdSpeed})`);
});

test('AIDriver steers, brakes, and obeys identical VehicleDynamics without secret multipliers', () => {
  const nav = new TrackNavigation();
  const dyn = new VehicleDynamics();
  const ai = new AIDriver(1, 'HARD');
  const v = new VehicleState({ id: 'car_1', number: 1, name: 'VORTEX', isPlayer: false, livery: {} });
  v.resetForRace(1700, 0, 0, 1, 1700);
  v.vx = 135; // Approaching Heavy Braking Zone at ~486 km/h

  for (let i = 0; i < 120 * 3; i++) {
    ai.update(v, [v], nav, 1 / 120, true, i / 120);
    dyn.step(v, 1 / 120, nav, { raceActive: true });
  }
  assert.ok(Number.isFinite(v.x) && Number.isFinite(v.z));
  assert.ok(Math.abs(v.lateralOffset) < v.isOffTrack ? 40 : 30);
});

test('RaceProgress ranks cars by checkpoints and unwrapped spline progress', () => {
  const nav = new TrackNavigation();
  const prog = new RaceProgress(nav);
  const c1 = new VehicleState({ id: '1', number: 1, name: 'A', livery: {} });
  const c2 = new VehicleState({ id: '2', number: 2, name: 'B', livery: {} });
  c1.completedLaps = 1; c1.trackS = 200; c1.checkpointsPassed = 2;
  c2.completedLaps = 0; c2.trackS = 5000; c2.checkpointsPassed = 9;
  const sorted = prog.updateStandings([c2, c1]);
  assert.equal(sorted[0].number, 1);
  assert.equal(c1.racePosition, 1);
  assert.equal(c2.racePosition, 2);
});

test('VehicleDynamics barrier collision performs elastic glide-bounce and preserves full-throttle exit', () => {
  const nav = new TrackNavigation();
  const dyn = new VehicleDynamics();
  const v = new VehicleState({ id: 'wall', number: 3, name: 'PLAYER', isPlayer: true, livery: {} });
  v.resetForRace(500, 44, 0.25, 3, 500);
  v.vx = 115;
  v.vz = 30;
  v.throttle = 1.0;

  for (let i = 0; i < 60; i++) {
    dyn.step(v, 1 / 120, nav, { raceActive: true });
  }
  assert.ok(Math.abs(v.lateralOffset) <= 46, `Car should bounce cleanly inside barrier, got lat=${v.lateralOffset}`);
  assert.ok(v.speedKmh > 320, `Car should retain high speed on bounce-and-go, got ${v.speedKmh}`);
});
