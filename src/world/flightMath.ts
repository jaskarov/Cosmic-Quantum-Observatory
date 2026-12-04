import { PROJECT_STATIONS, WORLD_RADIUS, type StationId, type Vec3 } from '../data/stations';

export interface FlightInput {
  forward: number; // -1..1 (W/Up = +1, S/Down = -1)
  strafe: number; // -1..1 (D/Right = +1, A/Left = -1)
  vertical: number; // -1..1 (E/Space = +1, Q/Shift = -1)
  yawDelta: number; // radians delta from mouse/touch drag
  pitchDelta: number; // radians delta from mouse/touch drag
}

export interface AutopilotTarget {
  stationId: StationId | 'core';
  position: Vec3;
  yaw: number;
  pitch: number;
}

export interface DroneState {
  position: Vec3;
  velocity: Vec3;
  yaw: number; // radians, 0 looks along -Z
  pitch: number; // radians, clamped
  autopilot: AutopilotTarget | null;
}

export const INITIAL_DRONE_POSE: { position: Vec3; yaw: number; pitch: number } = {
  position: { x: 0, y: 6.2, z: 31 },
  yaw: 0,
  pitch: -0.17,
};

export function createInitialDroneState(): DroneState {
  return {
    position: { ...INITIAL_DRONE_POSE.position },
    velocity: { x: 0, y: 0, z: 0 },
    yaw: INITIAL_DRONE_POSE.yaw,
    pitch: INITIAL_DRONE_POSE.pitch,
    autopilot: null,
  };
}

export function clampPitch(pitch: number): number {
  const limit = Math.PI * 0.36;
  return Math.max(-limit, Math.min(limit, pitch));
}

export function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function computeLookAngles(from: Vec3, target: Vec3): { yaw: number; pitch: number } {
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const dz = target.z - from.z;
  const horiz = Math.hypot(dx, dz) || 1e-6;
  // At yaw = 0, forward is (0, 0, -1). Forward vector is (-sin(yaw), 0, -cos(yaw)).
  const yaw = Math.atan2(-dx, -dz);
  const pitch = clampPitch(Math.atan2(dy, horiz));
  return { yaw, pitch };
}

export function computeAutopilotPose(
  stationId: StationId | 'core',
  stationPosition: Vec3,
): AutopilotTarget {
  if (stationId === 'core') {
    return {
      stationId: 'core',
      position: { ...INITIAL_DRONE_POSE.position },
      yaw: INITIAL_DRONE_POSE.yaw,
      pitch: INITIAL_DRONE_POSE.pitch,
    };
  }

  // Approach from outside the orbit looking inward so the full station sculpture sits cleanly left of the inspection card
  const radialLen = Math.hypot(stationPosition.x, stationPosition.z) || 1;
  const nx = stationPosition.x / radialLen;
  const nz = stationPosition.z / radialLen;
  const tx = -nz;
  const tz = nx;

  const standoff = 10.6;
  const sideOffset = 2.0;
  const camPos: Vec3 = {
    x: stationPosition.x + nx * standoff + tx * sideOffset,
    y: stationPosition.y + 1.5,
    z: stationPosition.z + nz * standoff + tz * sideOffset,
  };

  const lookTarget: Vec3 = {
    x: stationPosition.x + tx * 1.45,
    y: stationPosition.y + 0.15,
    z: stationPosition.z + tz * 1.45,
  };

  const { yaw, pitch } = computeLookAngles(camPos, lookTarget);
  return {
    stationId,
    position: camPos,
    yaw,
    pitch,
  };
}

export function stepDroneFlight(
  state: DroneState,
  input: FlightInput,
  dtRaw: number,
): { state: DroneState; arrivedAt: StationId | 'core' | null } {
  const dt = Math.min(Math.max(dtRaw, 0), 0.1);
  const next: DroneState = {
    position: { ...state.position },
    velocity: { ...state.velocity },
    yaw: state.yaw,
    pitch: state.pitch,
    autopilot: state.autopilot ? { ...state.autopilot } : null,
  };

  const hasManualMove =
    Math.abs(input.forward) > 0.01 ||
    Math.abs(input.strafe) > 0.01 ||
    Math.abs(input.vertical) > 0.01;
  const hasManualLook =
    Math.abs(input.yawDelta) > 0.0005 || Math.abs(input.pitchDelta) > 0.0005;

  // Manual input cleanly cancels active autopilot so camera never fights the user
  if ((hasManualMove || hasManualLook) && next.autopilot) {
    next.autopilot = null;
  }

  let arrivedAt: StationId | 'core' | null = null;

  if (next.autopilot) {
    const target = next.autopilot;
    const posBlend = 1 - Math.exp(-4.8 * dt);
    const rotBlend = 1 - Math.exp(-5.4 * dt);

    next.position.x += (target.position.x - next.position.x) * posBlend;
    next.position.y += (target.position.y - next.position.y) * posBlend;
    next.position.z += (target.position.z - next.position.z) * posBlend;

    next.yaw += shortestAngleDelta(next.yaw, target.yaw) * rotBlend;
    next.pitch = clampPitch(next.pitch + (target.pitch - next.pitch) * rotBlend);

    next.velocity.x = 0;
    next.velocity.y = 0;
    next.velocity.z = 0;

    const dist = Math.hypot(
      target.position.x - next.position.x,
      target.position.y - next.position.y,
      target.position.z - next.position.z,
    );
    const angErr =
      Math.abs(shortestAngleDelta(next.yaw, target.yaw)) +
      Math.abs(target.pitch - next.pitch);

    if (dist < 0.25 && angErr < 0.04) {
      next.position = { ...target.position };
      next.yaw = target.yaw;
      next.pitch = target.pitch;
      arrivedAt = target.stationId;
      next.autopilot = null;
    }
    return { state: next, arrivedAt };
  }

  // Free flight look
  next.yaw += input.yawDelta;
  next.pitch = clampPitch(next.pitch + input.pitchDelta);

  // Basis vectors on horizontal plane + vertical
  const forwardX = -Math.sin(next.yaw);
  const forwardZ = -Math.cos(next.yaw);
  const rightX = Math.cos(next.yaw);
  const rightZ = -Math.sin(next.yaw);

  const maxSpeed = 14.5;
  const accel = 42;
  const targetVx = (forwardX * input.forward + rightX * input.strafe) * maxSpeed;
  const targetVz = (forwardZ * input.forward + rightZ * input.strafe) * maxSpeed;
  const targetVy = input.vertical * (maxSpeed * 0.7);

  const velBlend = 1 - Math.exp(-Math.min(12, accel * 0.16) * dt);
  next.velocity.x += (targetVx - next.velocity.x) * velBlend;
  next.velocity.y += (targetVy - next.velocity.y) * velBlend;
  next.velocity.z += (targetVz - next.velocity.z) * velBlend;

  next.position.x += next.velocity.x * dt;
  next.position.y += next.velocity.y * dt;
  next.position.z += next.velocity.z * dt;

  // Keep drone inside the observatory sphere smoothly
  const radial = Math.hypot(next.position.x, next.position.z);
  if (radial > WORLD_RADIUS) {
    const scale = WORLD_RADIUS / radial;
    next.position.x *= scale;
    next.position.z *= scale;
    next.velocity.x *= 0.4;
    next.velocity.z *= 0.4;
  }
  next.position.y = Math.max(-10, Math.min(18, next.position.y));

  // Soft collision guard around the central Quantum Core (radius 5.2)
  const coreDist = Math.hypot(next.position.x, next.position.y, next.position.z);
  const minCoreDist = 5.4;
  if (coreDist < minCoreDist && coreDist > 0.001) {
    const push = minCoreDist / coreDist;
    next.position.x *= push;
    next.position.y *= push;
    next.position.z *= push;
  }

  return { state: next, arrivedAt };
}

export function detectNearestStation(
  dronePos: Vec3,
  triggerRadius = 9.2,
): { stationId: StationId; distance: number } | null {
  let closestId: StationId | null = null;
  let closestDist = Infinity;

  for (const station of PROJECT_STATIONS) {
    const d = Math.hypot(
      dronePos.x - station.position.x,
      dronePos.y - station.position.y,
      dronePos.z - station.position.z,
    );
    if (d < closestDist) {
      closestDist = d;
      closestId = station.id;
    }
  }

  if (closestId && closestDist <= triggerRadius) {
    return { stationId: closestId, distance: closestDist };
  }
  return null;
}

export function projectToRadar(
  worldPos: Vec3,
  dronePos: Vec3,
  droneYaw: number,
  radarRadiusPx: number,
  worldRange = 36,
): { x: number; y: number; clamped: boolean } {
  const dx = worldPos.x - dronePos.x;
  const dz = worldPos.z - dronePos.z;

  // Rotate world offset into drone heading frame (up on radar = forward along -Z at yaw=0)
  const cos = Math.cos(droneYaw);
  const sin = Math.sin(droneYaw);
  const rx = dx * cos - dz * sin;
  const rz = dx * sin + dz * cos;

  const scale = radarRadiusPx / worldRange;
  let px = rx * scale;
  let py = rz * scale;
  const dist = Math.hypot(px, py);
  const maxR = radarRadiusPx - 6;
  let clamped = false;
  if (dist > maxR && dist > 0) {
    px = (px / dist) * maxR;
    py = (py / dist) * maxR;
    clamped = true;
  }
  return { x: px, y: py, clamped };
}
