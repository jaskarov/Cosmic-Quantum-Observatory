import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAutopilotPose,
  createInitialDroneState,
  detectNearestStation,
  projectToRadar,
  stepDroneFlight,
} from './flightMath';
import { PROJECT_STATIONS, WORLD_RADIUS, type Language } from '../data/stations';
import { TRANSLATIONS } from '../data/i18n';

test('all 5 stations have complete UZ, RU, and EN translations and valid links', () => {
  assert.equal(PROJECT_STATIONS.length, 5);
  const langs: Language[] = ['uz', 'ru', 'en'];
  for (const lang of langs) {
    assert.ok(TRANSLATIONS[lang].heroName.includes('Javohirbek Asqarov'));
    for (const station of PROJECT_STATIONS) {
      const c = station.copy[lang];
      assert.ok(c.title.length > 0);
      assert.ok(c.description.length > 10);
      assert.ok(c.highlights.length >= 2);
      assert.ok(station.link.startsWith('https://'));
      assert.ok(station.tech.length >= 3);
    }
  }
});

test('manual forward flight moves drone along -Z when yaw is 0 and respects world bounds', () => {
  let state = createInitialDroneState();
  const startZ = state.position.z;

  for (let i = 0; i < 30; i++) {
    const res = stepDroneFlight(
      state,
      { forward: 1, strafe: 0, vertical: 0, yawDelta: 0, pitchDelta: 0 },
      0.05,
    );
    state = res.state;
  }

  assert.ok(state.position.z < startZ - 5, 'drone should advance forward along -Z');

  // Stress boundary clamp
  for (let i = 0; i < 200; i++) {
    const res = stepDroneFlight(
      state,
      { forward: -1, strafe: 0, vertical: 0, yawDelta: 0, pitchDelta: 0 },
      0.08,
    );
    state = res.state;
  }
  const radial = Math.hypot(state.position.x, state.position.z);
  assert.ok(radial <= WORLD_RADIUS + 0.01, 'drone should stay within WORLD_RADIUS');
});

test('autopilot flies smoothly to a project station and arrives within range', () => {
  const targetStation = PROJECT_STATIONS[0];
  let state = createInitialDroneState();
  state.autopilot = computeAutopilotPose(targetStation.id, targetStation.position);

  let arrived: string | null = null;
  for (let i = 0; i < 180; i++) {
    const res = stepDroneFlight(
      state,
      { forward: 0, strafe: 0, vertical: 0, yawDelta: 0, pitchDelta: 0 },
      0.05,
    );
    state = res.state;
    if (res.arrivedAt) {
      arrived = res.arrivedAt;
      break;
    }
  }

  assert.equal(arrived, targetStation.id);
  assert.equal(state.autopilot, null);

  const near = detectNearestStation(state.position, 12.0);
  assert.ok(near !== null);
  assert.equal(near.stationId, targetStation.id);
});

test('manual input cancels active autopilot immediately', () => {
  const targetStation = PROJECT_STATIONS[2];
  let state = createInitialDroneState();
  state.autopilot = computeAutopilotPose(targetStation.id, targetStation.position);

  const res = stepDroneFlight(
    state,
    { forward: 1, strafe: 0, vertical: 0, yawDelta: 0, pitchDelta: 0 },
    0.05,
  );
  assert.equal(res.state.autopilot, null);
});

test('radar projection places object directly ahead at negative Y', () => {
  const projected = projectToRadar(
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 18 },
    0,
    48,
    36,
  );
  assert.ok(Math.abs(projected.x) < 0.01);
  assert.ok(projected.y < -20 && projected.y > -30);
  assert.equal(projected.clamped, false);
});
