import * as THREE from 'three';
import type { ProjectStation, StationId } from '../data/stations';
import {
  createAccretionDiskMaterial,
  createBioPlanetMaterial,
  createEnergyBeamMaterial,
  createFresnelAtmosphereMaterial,
  createPulsarStarMaterial,
  createQuantumSingularityMaterial,
  createStarfieldShaderMaterial,
  createThrusterPlumeMaterial,
} from './cosmicShaders';

export interface AnimatedStationHandle {
  id: StationId;
  root: THREE.Group;
  hitProxy: THREE.Mesh;
  update: (elapsed: number, dt: number, isHovered: boolean, isSelected: boolean) => void;
}

export interface QuantumCoreHandle {
  root: THREE.Group;
  hitProxy: THREE.Mesh;
  update: (elapsed: number, pointerX: number, pointerY: number) => void;
}

export interface ExplorerDroneHandle {
  root: THREE.Group;
  update: (elapsed: number, speedNorm: number, strafeNorm: number, pitchOffset: number) => void;
}

export function createBrushedMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const lum = 115 + Math.floor(Math.sin(y * 0.7) * 14 + (Math.random() - 0.5) * 24);
    ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createScheduleGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(4, 18, 15, 0.52)';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.42)';
  ctx.lineWidth = 1.5;
  for (let x = 24; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 20);
    ctx.lineTo(x, 236);
    ctx.stroke();
  }
  for (let y = 20; y <= 236; y += 36) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(488, y);
    ctx.stroke();
  }

  const blocks = [
    { x: 34, y: 28, w: 112, h: 22, c: 'rgba(52, 211, 153, 0.85)' },
    { x: 162, y: 64, w: 116, h: 22, c: 'rgba(34, 211, 238, 0.78)' },
    { x: 290, y: 28, w: 168, h: 22, c: 'rgba(16, 185, 129, 0.65)' },
    { x: 96, y: 136, w: 172, h: 22, c: 'rgba(52, 211, 153, 0.82)' },
    { x: 354, y: 172, w: 116, h: 22, c: 'rgba(245, 158, 11, 0.75)' },
  ];
  for (const b of blocks) {
    ctx.fillStyle = b.c;
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }

  ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(4, 4, 504, 248);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStationRingSignTexture(
  indexLabel: string,
  title: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(6, 9, 14, 0.80)';
  ctx.beginPath();
  ctx.roundRect(16, 20, 480, 88, 14);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(16, 20, 480, 88, 14);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = accentHex;
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(indexLabel, 38, 64);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(92, 38);
  ctx.lineTo(92, 90);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 30px "Outfit", system-ui, sans-serif';
  ctx.fillText(title, 114, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createOrbitDustPoints(
  count: number,
  minR: number,
  maxR: number,
  ySpread: number,
  colors: number[],
  pixelRatio: number,
): { points: THREE.Points; material: THREE.ShaderMaterial } {
  const positions = new Float32Array(count * 3);
  const colArr = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const palette = colors.map((hex) => new THREE.Color(hex));

  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = minR + Math.random() * (maxR - minR);
    const y = (Math.random() - 0.5) * ySpread * (1 - (r - minR) / Math.max(0.1, maxR - minR) * 0.4);
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(a) * r;

    const c = palette[i % palette.length];
    colArr[i * 3] = c.r;
    colArr[i * 3 + 1] = c.g;
    colArr[i * 3 + 2] = c.b;
    sizes[i] = 0.8 + Math.random() * 1.4;
    phases[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const material = createStarfieldShaderMaterial(pixelRatio);
  const points = new THREE.Points(geo, material);
  return { points, material };
}

export function buildQuantumCore(
  brushedMap: THREE.CanvasTexture,
  pixelRatio: number,
): QuantumCoreHandle {
  const root = new THREE.Group();
  root.name = 'quantum-core';

  // 1. Living Black-Hole / Quantum Singularity Sphere + Corona Shell
  const singularityMat = createQuantumSingularityMaterial();
  const singularity = new THREE.Mesh(new THREE.SphereGeometry(1.75, 48, 48), singularityMat);

  const coronaMat = createFresnelAtmosphereMaterial(0x22d3ee, 2.8, 1.35);
  const coronaShell = new THREE.Mesh(new THREE.SphereGeometry(2.18, 40, 40), coronaMat);

  const goldCoronaMat = createFresnelAtmosphereMaterial(0xf59e0b, 4.2, 1.05);
  const goldCorona = new THREE.Mesh(new THREE.SphereGeometry(2.45, 36, 36), goldCoronaMat);
  root.add(singularity, coronaShell, goldCorona);

  // 2. Interstellar-style Volumetric Accretion Disks (Main Equatorial + Tilted Gravitational Lensing Arc)
  const mainDiskMat = createAccretionDiskMaterial(0xfbbf24, 0x22d3ee, 0.95);
  const mainDisk = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 11.6), mainDiskMat);
  mainDisk.rotation.x = -Math.PI / 2 + 0.24;
  mainDisk.rotation.z = 0.12;
  root.add(mainDisk);

  const lensingDiskMat = createAccretionDiskMaterial(0x67e8f9, 0xf59e0b, 0.45);
  const lensingDisk = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), lensingDiskMat);
  lensingDisk.rotation.x = 0.25;
  lensingDisk.rotation.y = 0.35;
  root.add(lensingDisk);

  // 3. Precision Architectural Brushed-Gold & Titanium Astrolabe Rings
  const brushedGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0x78350f,
    emissiveIntensity: 0.4,
    roughness: 0.2,
    metalness: 0.94,
    clearcoat: 0.7,
    roughnessMap: brushedMap,
  });

  const titaniumCyanMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0e7490,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.88,
    roughnessMap: brushedMap,
  });

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.042, 16, 96), brushedGoldMat);
  ring1.rotation.x = Math.PI / 2.4;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.15, 0.032, 16, 108), titaniumCyanMat);
  ring2.rotation.y = Math.PI / 3;
  ring2.rotation.x = -Math.PI / 5;
  root.add(ring1, ring2);

  // 4. Orbiting Luminous Gravitational Dust Stream (360 soft circular motes)
  const dust = createOrbitDustPoints(
    360,
    2.4,
    6.4,
    1.15,
    [0xfbbf24, 0x22d3ee, 0x10b981, 0xf8fafc],
    pixelRatio,
  );
  root.add(dust.points);

  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(4.8, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.userData = { targetType: 'core' };
  root.add(hitProxy);

  return {
    root,
    hitProxy,
    update: (elapsed: number, pointerX: number, pointerY: number) => {
      root.rotation.y += (pointerX * 0.34 - root.rotation.y) * 0.04;
      root.rotation.x += (-pointerY * 0.2 - root.rotation.x) * 0.04;

      singularityMat.uniforms.uTime.value = elapsed;
      mainDiskMat.uniforms.uTime.value = elapsed;
      lensingDiskMat.uniforms.uTime.value = elapsed * 0.85;
      dust.material.uniforms.uTime.value = elapsed;

      singularity.rotation.y = elapsed * 0.16;
      ring1.rotation.z = elapsed * 0.28;
      ring2.rotation.y = -elapsed * 0.21;
      ring2.rotation.z = elapsed * 0.12;
      dust.points.rotation.y = elapsed * 0.14;
    },
  };
}

export function buildExplorerDrone(brushedMap: THREE.CanvasTexture): ExplorerDroneHandle {
  const root = new THREE.Group();
  root.name = 'explorer-drone';

  const hullMat = new THREE.MeshPhysicalMaterial({
    color: 0x141b26,
    roughness: 0.32,
    metalness: 0.84,
    clearcoat: 0.55,
    roughnessMap: brushedMap,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x090c12,
    roughness: 0.55,
    metalness: 0.72,
  });

  const goldTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.94,
    clearcoat: 0.7,
  });

  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x082f49,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.65,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  });

  // 1. Primary silhouette: Smooth Aerodynamic LatheGeometry Starship Fuselage
  const lathePts = [
    new THREE.Vector2(0.0, 0.72),
    new THREE.Vector2(0.08, 0.56),
    new THREE.Vector2(0.18, 0.28),
    new THREE.Vector2(0.24, -0.05),
    new THREE.Vector2(0.22, -0.42),
    new THREE.Vector2(0.15, -0.58),
    new THREE.Vector2(0.0, -0.62),
  ];
  const hullGeo = new THREE.LatheGeometry(lathePts, 28);
  hullGeo.rotateX(-Math.PI / 2); // Nose points along -Z
  hullGeo.scale(1.18, 0.58, 1.05);
  const fuselage = new THREE.Mesh(hullGeo, hullMat);
  root.add(fuselage);

  // 2. Secondary read: Smooth Swept Delta Wings via ExtrudeGeometry with bevels
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.16, 0.14);
  wingShape.quadraticCurveTo(0.42, 0.02, 0.88, -0.34);
  wingShape.lineTo(0.84, -0.44);
  wingShape.quadraticCurveTo(0.46, -0.36, 0.16, -0.38);
  wingShape.closePath();

  const wingExtrude = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  wingExtrude.rotateX(-Math.PI / 2);

  const rightWing = new THREE.Mesh(wingExtrude, hullMat);
  rightWing.position.set(0, -0.01, 0);
  rightWing.rotation.z = -0.06;

  const leftWing = new THREE.Mesh(wingExtrude, hullMat);
  leftWing.scale.x = -1;
  leftWing.position.set(0, -0.01, 0);
  leftWing.rotation.z = 0.06;
  root.add(leftWing, rightWing);

  // 3. Glass Cockpit Canopy & Brushed Gold Dorsal Spine
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), canopyMat);
  canopy.scale.set(0.92, 0.52, 2.05);
  canopy.position.set(0, 0.095, -0.08);
  root.add(canopy);

  const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.045, 0.62), goldTrimMat);
  dorsalSpine.position.set(0, 0.11, 0.24);
  root.add(dorsalSpine);

  // Wingtip accent navigation strips
  const tipMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const tipGeo = new THREE.BoxGeometry(0.05, 0.018, 0.12);
  const leftTip = new THREE.Mesh(tipGeo, tipMat);
  leftTip.position.set(-0.84, -0.05, 0.38);
  const rightTip = new THREE.Mesh(tipGeo, tipMat);
  rightTip.position.set(0.84, -0.05, 0.38);
  root.add(leftTip, rightTip);

  // 4. Twin Recessed Engine Nacelles + Animated Volumetric GLSL Ion Exhaust Plumes
  const nacelleGeo = new THREE.CylinderGeometry(0.062, 0.075, 0.34, 16);
  nacelleGeo.rotateX(Math.PI / 2);
  const leftNacelle = new THREE.Mesh(nacelleGeo, darkTrimMat);
  leftNacelle.position.set(-0.22, -0.02, 0.42);
  const rightNacelle = new THREE.Mesh(nacelleGeo, darkTrimMat);
  rightNacelle.position.set(0.22, -0.02, 0.42);

  const nozzleRingGeo = new THREE.TorusGeometry(0.065, 0.012, 8, 20);
  const leftNozzle = new THREE.Mesh(nozzleRingGeo, goldTrimMat);
  leftNozzle.position.set(-0.22, -0.02, 0.59);
  const rightNozzle = new THREE.Mesh(nozzleRingGeo, goldTrimMat);
  rightNozzle.position.set(0.22, -0.02, 0.59);
  root.add(leftNacelle, rightNacelle, leftNozzle, rightNozzle);

  const plumeMat = createThrusterPlumeMaterial();
  const plumeGeo = new THREE.ConeGeometry(0.062, 0.62, 16, 1, true);
  plumeGeo.rotateX(Math.PI / 2); // Tip points toward +Z (exhaust tail behind ship)
  plumeGeo.translate(0, 0, 0.31);

  const leftPlume = new THREE.Mesh(plumeGeo, plumeMat);
  leftPlume.position.set(-0.22, -0.02, 0.58);
  const rightPlume = new THREE.Mesh(plumeGeo, plumeMat);
  rightPlume.position.set(0.22, -0.02, 0.58);
  root.add(leftPlume, rightPlume);

  root.scale.setScalar(0.84);

  return {
    root,
    update: (elapsed: number, speedNorm: number, strafeNorm: number, pitchOffset: number) => {
      root.position.y = -0.84 + Math.sin(elapsed * 2.5) * 0.032;
      root.rotation.z = -strafeNorm * 0.32 + Math.sin(elapsed * 1.3) * 0.022;
      root.rotation.x = pitchOffset * 0.22 - speedNorm * 0.1;

      plumeMat.uniforms.uTime.value = elapsed;
      plumeMat.uniforms.uThrust.value = 0.28 + speedNorm * 0.92;
      const plumeLen = 0.85 + speedNorm * 1.15;
      leftPlume.scale.set(1, 1, plumeLen);
      rightPlume.scale.set(1, 1, plumeLen);
    },
  };
}

export function buildProjectStation(
  station: ProjectStation,
  brushedMap: THREE.CanvasTexture,
  maxAnisotropy: number,
  pixelRatio: number,
): AnimatedStationHandle {
  const root = new THREE.Group();
  root.name = `station-${station.id}`;
  root.position.set(station.position.x, station.position.y, station.position.z);

  const sculptureGroup = new THREE.Group();
  root.add(sculptureGroup);

  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e131b,
    roughness: 0.36,
    metalness: 0.84,
    clearcoat: 0.45,
    roughnessMap: brushedMap,
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: station.accentNumber,
    emissive: station.accentNumber,
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.72,
    clearcoat: 0.85,
  });

  const secondaryColor = new THREE.Color(station.secondaryHex);
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    emissive: secondaryColor,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.78,
  });

  // Subtle floating architectural callout plate above station
  const labelTex = createStationRingSignTexture(
    station.indexLabel,
    station.shortLabel,
    station.accentHex,
    maxAnisotropy,
  );
  const labelSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: labelTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  labelSprite.position.set(0, 3.25, 0);
  labelSprite.scale.set(3.2, 0.8, 1);
  root.add(labelSprite);

  let customAnimate: (elapsed: number, hoverBoost: number) => void = () => {};

  if (station.id === 'ovozli-savdo') {
    // 1. GOLDEN ACOUSTIC PULSAR STAR & VOLUMETRIC HARMONIC WAVE RING
    const pulsarMat = createPulsarStarMaterial(0xd97706, 0xfef08a);
    const pulsarStar = new THREE.Mesh(new THREE.SphereGeometry(1.18, 40, 40), pulsarMat);

    const corona = new THREE.Mesh(
      new THREE.SphereGeometry(1.62, 32, 32),
      createFresnelAtmosphereMaterial(0xf59e0b, 2.6, 1.35),
    );

    const waveDiskMat = createAccretionDiskMaterial(0xfef08a, 0xd97706, 0.82);
    const waveDisk = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), waveDiskMat);
    waveDisk.rotation.x = -Math.PI / 2 + 0.18;

    // 24 slender golden harmonic equalizer filaments around the pulsar
    const barCount = 24;
    const barGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 8);
    const bars = new THREE.InstancedMesh(barGeo, secondaryMat, barCount);
    bars.frustumCulled = false;

    const sparkDust = createOrbitDustPoints(
      90,
      1.6,
      3.1,
      1.1,
      [0xfef08a, 0xf59e0b, 0xfbbf24],
      pixelRatio,
    );

    sculptureGroup.add(pulsarStar, corona, waveDisk, bars, sparkDust.points);

    const dummy = new THREE.Object3D();
    customAnimate = (elapsed, hoverBoost) => {
      pulsarMat.uniforms.uTime.value = elapsed;
      waveDiskMat.uniforms.uTime.value = elapsed * 1.15;
      sparkDust.material.uniforms.uTime.value = elapsed;

      pulsarStar.rotation.y = elapsed * 0.35;
      const pulse = 1 + Math.sin(elapsed * 3.0) * 0.04 + hoverBoost * 0.07;
      pulsarStar.scale.setScalar(pulse);
      sparkDust.points.rotation.y = -elapsed * 0.24;

      for (let i = 0; i < barCount; i++) {
        const a = (i / barCount) * Math.PI * 2 + elapsed * 0.32;
        const r = 2.05;
        const amp =
          0.35 + Math.abs(Math.sin(elapsed * 4.0 + i * 0.62)) * (1.2 + hoverBoost * 0.45);
        dummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        dummy.rotation.set(0, -a, 0);
        dummy.scale.set(1, amp, 1);
        dummy.updateMatrix();
        bars.setMatrixAt(i, dummy.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;
    };
  } else if (station.id === 'dentamed-crm') {
    // 2. EMERALD HOLOGRAPHIC BIOSPHERIC EXOPLANET & ORBITAL MEDICAL STATION
    const planetMat = createBioPlanetMaterial();
    const bioPlanet = new THREE.Mesh(new THREE.SphereGeometry(1.38, 44, 44), planetMat);

    const atmoShell = new THREE.Mesh(
      new THREE.SphereGeometry(1.66, 36, 36),
      createFresnelAtmosphereMaterial(0x10b981, 2.8, 1.35),
    );

    // Curved holographic schedule arc wrapping around the planet
    const schedTex = createScheduleGridTexture(maxAnisotropy);
    const schedArcGeo = new THREE.CylinderGeometry(
      2.18,
      2.18,
      1.18,
      36,
      1,
      true,
      -Math.PI * 0.34,
      Math.PI * 0.68,
    );
    const schedMat = new THREE.MeshBasicMaterial({
      map: schedTex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const schedArc = new THREE.Mesh(schedArcGeo, schedMat);

    // Orbital ring + beveled platinum-emerald medical crest hovering at north pole
    const orbitalRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.028, 12, 80), obsidianMat);
    orbitalRing.rotation.x = Math.PI / 2 + 0.16;

    const crossShape = new THREE.Shape();
    const w = 0.15;
    const l = 0.44;
    crossShape.moveTo(-w, l);
    crossShape.lineTo(w, l);
    crossShape.lineTo(w, w);
    crossShape.lineTo(l, w);
    crossShape.lineTo(l, -w);
    crossShape.lineTo(w, -w);
    crossShape.lineTo(w, -l);
    crossShape.lineTo(-w, -l);
    crossShape.lineTo(-w, -w);
    crossShape.lineTo(-l, -w);
    crossShape.lineTo(-l, w);
    crossShape.lineTo(-w, w);
    crossShape.closePath();

    const crossGeo = new THREE.ExtrudeGeometry(crossShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    crossGeo.center();
    const medicalCrest = new THREE.Mesh(crossGeo, accentMat);
    medicalCrest.position.set(0, 2.08, 0);

    const holoGroup = new THREE.Group();
    holoGroup.add(schedArc, orbitalRing);
    sculptureGroup.add(bioPlanet, atmoShell, holoGroup, medicalCrest);

    customAnimate = (elapsed, hoverBoost) => {
      planetMat.uniforms.uTime.value = elapsed;
      bioPlanet.rotation.y = elapsed * 0.22;
      holoGroup.rotation.y = -elapsed * 0.26;
      medicalCrest.rotation.y = elapsed * 0.65;
      medicalCrest.position.y = 2.08 + Math.sin(elapsed * 2.2) * 0.09;
      atmoShell.scale.setScalar(1 + hoverBoost * 0.06);
    };
  } else if (station.id === 'edutrack-crm') {
    // 3. CYAN DYSON-SPHERE CELESTIAL VAULT & MULTI-TENANT SATELLITE RING
    const starCoreMat = createPulsarStarMaterial(0x0284c7, 0x67e8f9);
    const starCore = new THREE.Mesh(new THREE.SphereGeometry(0.95, 36, 36), starCoreMat);

    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(1.38, 32, 32),
      createFresnelAtmosphereMaterial(0x22d3ee, 2.6, 1.35),
    );

    // Precision Dyson architectural ring bands (3 orthogonal sculpted metal bands)
    const dysonCage = new THREE.Group();
    const bandA = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.055, 14, 72), obsidianMat);
    const bandB = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.042, 14, 72), accentMat);
    bandB.rotation.x = Math.PI / 2;
    const bandC = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.035, 14, 72), obsidianMat);
    bandC.rotation.y = Math.PI / 2;
    dysonCage.add(bandA, bandB, bandC);

    // 8 orbiting multi-tenant micro-satellites connected by luminous filaments
    const satGroup = new THREE.Group();
    const satGeo = new THREE.OctahedronGeometry(0.16, 1);
    const beamPts: THREE.Vector3[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = 2.48;
      const y = (i % 2 === 0 ? 1 : -1) * 0.58;
      const pos = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const sat = new THREE.Mesh(satGeo, i % 2 === 0 ? secondaryMat : obsidianMat);
      sat.position.copy(pos);
      satGroup.add(sat);
      beamPts.push(new THREE.Vector3(0, 0, 0), pos);
    }
    const filaments = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(beamPts),
      new THREE.LineBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
      }),
    );
    satGroup.add(filaments);

    const plasmaRingMat = createAccretionDiskMaterial(0x67e8f9, 0x0e7490, 0.58);
    const plasmaRing = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.8), plasmaRingMat);
    plasmaRing.rotation.x = -Math.PI / 2 + 0.25;

    sculptureGroup.add(starCore, aura, dysonCage, satGroup, plasmaRing);

    customAnimate = (elapsed, hoverBoost) => {
      starCoreMat.uniforms.uTime.value = elapsed;
      plasmaRingMat.uniforms.uTime.value = elapsed;
      dysonCage.rotation.y = elapsed * 0.32;
      dysonCage.rotation.x = elapsed * 0.19;
      satGroup.rotation.y = -elapsed * 0.24;
      satGroup.scale.setScalar(1 + hoverBoost * 0.08);
    };
  } else if (station.id === 'green-api-chat') {
    // 4. LUMINOUS COSMIC RELAY CONSTELLATION WITH FLOWING PLASMA CONDUITS
    const nodePositions = [
      new THREE.Vector3(-1.55, 0.72, 0.48),
      new THREE.Vector3(1.58, 0.22, -0.58),
      new THREE.Vector3(-0.18, -1.05, -1.15),
      new THREE.Vector3(0.38, 1.18, 0.92),
    ];

    const relayNodes: THREE.Group[] = [];
    const dishGeo = new THREE.SphereGeometry(0.42, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48);
    const coreGeo = new THREE.SphereGeometry(0.24, 20, 20);
    const auraGeo = new THREE.SphereGeometry(0.46, 18, 18);

    nodePositions.forEach((pos, idx) => {
      const g = new THREE.Group();
      g.position.copy(pos);

      const core = new THREE.Mesh(coreGeo, idx % 2 === 0 ? accentMat : secondaryMat);
      const aura = new THREE.Mesh(
        auraGeo,
        createFresnelAtmosphereMaterial(idx % 2 === 0 ? 0x10b981 : 0x22d3ee, 2.5, 1.25),
      );
      const dish = new THREE.Mesh(dishGeo, obsidianMat);
      dish.rotation.x = Math.PI / 2;
      dish.position.z = -0.18;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.024, 10, 32), obsidianMat);

      g.add(core, aura, dish, ring);
      g.lookAt(0, 0, 0);
      sculptureGroup.add(g);
      relayNodes.push(g);
    });

    const beamMat = createEnergyBeamMaterial(0x10b981, 0x22d3ee);
    const curves: THREE.QuadraticBezierCurve3[] = [];
    const pairs: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 0],
      [0, 3],
      [3, 1],
      [2, 3],
    ];
    const packets: THREE.Mesh[] = [];
    const packetGeo = new THREE.SphereGeometry(0.095, 12, 12);

    pairs.forEach(([a, b], idx) => {
      const mid = nodePositions[a].clone().add(nodePositions[b]).multiplyScalar(0.5);
      mid.y += idx % 2 === 0 ? 0.58 : -0.45;
      const curve = new THREE.QuadraticBezierCurve3(nodePositions[a], mid, nodePositions[b]);
      curves.push(curve);

      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.036, 8, false), beamMat);
      sculptureGroup.add(tube);

      const pkt = new THREE.Mesh(packetGeo, idx % 2 === 0 ? accentMat : secondaryMat);
      sculptureGroup.add(pkt);
      packets.push(pkt);
    });

    const scratchPt = new THREE.Vector3();
    customAnimate = (elapsed, hoverBoost) => {
      beamMat.uniforms.uTime.value = elapsed;
      sculptureGroup.rotation.y = elapsed * 0.22;
      relayNodes.forEach((m, i) => {
        m.position.y = nodePositions[i].y + Math.sin(elapsed * 2.0 + i * 1.3) * 0.12;
      });
      packets.forEach((pkt, i) => {
        const speed = 0.42 + hoverBoost * 0.35;
        const t = (elapsed * speed + i * 0.19) % 1;
        curves[i].getPoint(t, scratchPt);
        pkt.position.copy(scratchPt);
      });
    };
  } else {
    // 5. OBSIDIAN COSMIC MONOLITHS & ORBITING ASTEROID CONSTELLATION BELT
    const specs = [
      { x: 0, y: 0.15, z: 0, rTop: 0.26, rBot: 0.42, h: 2.95 },
      { x: -1.38, y: -0.22, z: 0.72, rTop: 0.2, rBot: 0.32, h: 2.15 },
      { x: 1.44, y: 0.26, z: 0.52, rTop: 0.22, rBot: 0.34, h: 2.4 },
      { x: -0.98, y: 0.38, z: -1.16, rTop: 0.19, rBot: 0.3, h: 1.95 },
      { x: 1.08, y: -0.28, z: -1.1, rTop: 0.21, rBot: 0.32, h: 2.08 },
    ];

    const monoliths: THREE.Group[] = [];
    const peakPts: THREE.Vector3[] = [];

    specs.forEach((sp, idx) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(sp.x, sp.y, sp.z);
      const obeliskGeo = new THREE.CylinderGeometry(sp.rTop, sp.rBot, sp.h, 6);
      const slab = new THREE.Mesh(obeliskGeo, obsidianMat);

      const band1 = new THREE.Mesh(
        new THREE.TorusGeometry(sp.rTop * 1.15, 0.026, 8, 6),
        idx % 2 === 0 ? secondaryMat : accentMat,
      );
      band1.rotation.x = Math.PI / 2;
      band1.position.y = sp.h * 0.25;

      const band2 = new THREE.Mesh(
        new THREE.TorusGeometry(sp.rBot * 0.98, 0.022, 8, 6),
        accentMat,
      );
      band2.rotation.x = Math.PI / 2;
      band2.position.y = -sp.h * 0.18;

      mGroup.add(slab, band1, band2);
      sculptureGroup.add(mGroup);
      monoliths.push(mGroup);
      peakPts.push(new THREE.Vector3(sp.x, sp.y + sp.h * 0.5, sp.z));
    });

    // Radiant golden apex star + flowing starlight constellation bridges
    const apexStar = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 24, 24),
      createPulsarStarMaterial(0xf59e0b, 0xfef08a),
    );
    apexStar.position.set(0, 2.25, 0);
    const apexAura = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 20, 20),
      createFresnelAtmosphereMaterial(0xf59e0b, 2.4, 1.35),
    );
    apexAura.position.copy(apexStar.position);
    sculptureGroup.add(apexStar, apexAura);

    const bridgeMat = createEnergyBeamMaterial(0xf59e0b, 0x22d3ee);
    peakPts.forEach((pt) => {
      const curve = new THREE.QuadraticBezierCurve3(
        pt,
        pt.clone().lerp(apexStar.position, 0.5).add(new THREE.Vector3(0, 0.25, 0)),
        apexStar.position,
      );
      const bridge = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.022, 6, false),
        bridgeMat,
      );
      sculptureGroup.add(bridge);
    });

    // 64 Instanced Asteroid Belt Fragments orbiting the obsidian monoliths
    const rockCount = 64;
    const rockGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.82,
      metalness: 0.35,
    });
    const asteroidBelt = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < rockCount; i++) {
      const a = (i / rockCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const r = 2.05 + Math.random() * 1.15;
      const y = (Math.random() - 0.5) * 0.85;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      const s = 0.55 + Math.random() * 1.15;
      dummy.scale.set(s, s * 0.72, s * 1.15);
      dummy.updateMatrix();
      asteroidBelt.setMatrixAt(i, dummy.matrix);
    }
    asteroidBelt.instanceMatrix.needsUpdate = true;
    asteroidBelt.computeBoundingSphere();

    const starDust = createOrbitDustPoints(
      80,
      1.8,
      3.3,
      1.2,
      [0xf59e0b, 0x22d3ee, 0xe2e8f0],
      pixelRatio,
    );
    sculptureGroup.add(asteroidBelt, starDust.points);

    customAnimate = (elapsed, hoverBoost) => {
      bridgeMat.uniforms.uTime.value = elapsed;
      starDust.material.uniforms.uTime.value = elapsed;
      sculptureGroup.rotation.y = elapsed * 0.2;
      asteroidBelt.rotation.y = -elapsed * 0.16;
      starDust.points.rotation.y = elapsed * 0.12;
      monoliths.forEach((m, i) => {
        m.position.y = specs[i].y + Math.sin(elapsed * 1.7 + i * 1.1) * (0.09 + hoverBoost * 0.06);
      });
      apexStar.position.y = 2.25 + Math.sin(elapsed * 2.4) * 0.12;
      apexAura.position.y = apexStar.position.y;
    };
  }

  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(3.3, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.userData = { targetType: 'station', stationId: station.id };
  root.add(hitProxy);

  let hoverLerp = 0;

  return {
    id: station.id,
    root,
    hitProxy,
    update: (elapsed: number, dt: number, isHovered: boolean, isSelected: boolean) => {
      const targetHover = isHovered || isSelected ? 1 : 0;
      hoverLerp += (targetHover - hoverLerp) * Math.min(1, dt * 8);

      sculptureGroup.position.y = Math.sin(elapsed * 1.2 + station.orbitAngleRad) * 0.2;
      const labelScale = 1 + hoverLerp * 0.07;
      labelSprite.scale.set(3.2 * labelScale, 0.8 * labelScale, 1);

      customAnimate(elapsed, hoverLerp);
    },
  };
}
