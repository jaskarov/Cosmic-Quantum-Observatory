import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  PROJECT_STATIONS,
  STATION_ORBIT_RADIUS,
  type StationId,
  type Vec3,
} from '../data/stations';
import {
  computeAutopilotPose,
  createInitialDroneState,
  detectNearestStation,
  stepDroneFlight,
  type DroneState,
  type FlightInput,
} from './flightMath';
import {
  buildExplorerDrone,
  buildProjectStation,
  buildQuantumCore,
  createBrushedMetalTexture,
  type AnimatedStationHandle,
} from './stationModels';
import {
  createCosmicNebulaDome,
  createStarfieldShaderMaterial,
} from './cosmicShaders';
import { observatoryAudio } from '../audio/ambientAudio';

export interface TelemetrySnapshot {
  position: Vec3;
  yaw: number;
  pitch: number;
  coreDistance: number;
  isAutopilot: boolean;
  nearbyStationId: StationId | null;
}

export interface JoystickVector {
  x: number;
  y: number;
}

interface ObservatorySceneProps {
  selectedStationId: StationId | null;
  autopilotRequest: { target: StationId | 'core'; seq: number } | null;
  joystickRef: React.MutableRefObject<JoystickVector>;
  suspended: boolean;
  onSelectStation: (stationId: StationId | null) => void;
  onTelemetry: (snapshot: TelemetrySnapshot) => void;
  webglUnavailableTitle: string;
  webglUnavailableBody: string;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function ObservatoryScene({
  selectedStationId,
  autopilotRequest,
  joystickRef,
  suspended,
  onSelectStation,
  onTelemetry,
  webglUnavailableTitle,
  webglUnavailableBody,
}: ObservatorySceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const selectedRef = useRef<StationId | null>(selectedStationId);
  const suspendedRef = useRef<boolean>(suspended);
  const onSelectRef = useRef(onSelectStation);
  const onTelemetryRef = useRef(onTelemetry);
  const pendingAutopilotRef = useRef<{ target: StationId | 'core'; seq: number } | null>(null);
  const handledSeqRef = useRef<number>(-1);

  selectedRef.current = selectedStationId;
  suspendedRef.current = suspended;
  onSelectRef.current = onSelectStation;
  onTelemetryRef.current = onTelemetry;
  pendingAutopilotRef.current = autopilotRequest;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.setClearColor(0x040508, 1);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('data-testid', 'observatory-canvas');
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040508);
    scene.fog = new THREE.FogExp2(0x040508, 0.0085);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 320);
    camera.rotation.order = 'YXZ';

    // 1. Deep-Space Procedural GLSL Nebula & Milky Way Skybox Dome
    const nebulaDome = createCosmicNebulaDome();
    scene.add(nebulaDome.mesh);

    // 2. Balanced Warm/Cool Cinematic Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x94d8f8, 0x090d16, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.25);
    keyLight.position.set(22, 30, 18);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.25);
    rimLight.position.set(-24, -10, -26);
    scene.add(rimLight);

    const coreGlowLight = new THREE.PointLight(0x38bdf8, 10, 48, 1.45);
    coreGlowLight.position.set(0, 0, 0);
    scene.add(coreGlowLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const brushedMap = createBrushedMetalTexture(maxAnisotropy);

    // 3. Custom GLSL Circular Twinkling Starfield (Zero Square Pixels!)
    const starCount = 2400;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    const starPhases = new Float32Array(starCount);

    const starPalette = [
      new THREE.Color(0xf8fafc),
      new THREE.Color(0xcbd5e1),
      new THREE.Color(0x67e8f9),
      new THREE.Color(0xfde68a),
      new THREE.Color(0x6ee7b7),
    ];

    for (let i = 0; i < starCount; i++) {
      // Keep stars cleanly outside the inner observatory orbit so no star pops right in front of the camera
      const r = 54 + Math.random() * 120;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) * 0.82;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = Math.random() < 0.72 ? starPalette[i % 2] : starPalette[2 + (i % 3)];
      const brightness = 0.55 + Math.random() * 0.45;
      starColors[i * 3] = pick.r * brightness;
      starColors[i * 3 + 1] = pick.g * brightness;
      starColors[i * 3 + 2] = pick.b * brightness;

      // Power-law stellar magnitude distribution (many fine stars, a few luminous beacon stars)
      starSizes[i] = Math.random() < 0.08 ? 2.65 + Math.random() * 1.15 : 0.9 + Math.random() * 1.45;
      starPhases[i] = Math.random();
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));

    const starMat = createStarfieldShaderMaterial(pixelRatio);
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // 4. Delicate Architectural Orbital Guides
    const orbitRingGroup = new THREE.Group();
    const mainOrbit = new THREE.Mesh(
      new THREE.TorusGeometry(STATION_ORBIT_RADIUS, 0.018, 8, 160),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
      }),
    );
    mainOrbit.rotation.x = Math.PI / 2;
    orbitRingGroup.add(mainOrbit);

    const outerGuide = new THREE.Mesh(
      new THREE.TorusGeometry(32.5, 0.014, 8, 160),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.1,
        blending: THREE.AdditiveBlending,
      }),
    );
    outerGuide.rotation.x = Math.PI / 2;
    orbitRingGroup.add(outerGuide);
    scene.add(orbitRingGroup);

    // 5. Central Hero Object: Black-Hole Singularity & Relativistic Accretion Core
    const quantumCore = buildQuantumCore(brushedMap, pixelRatio);
    scene.add(quantumCore.root);

    // 6. Five Bespoke Cosmic Project Stations
    const stationHandles: AnimatedStationHandle[] = PROJECT_STATIONS.map((station) => {
      const handle = buildProjectStation(station, brushedMap, maxAnisotropy, pixelRatio);
      scene.add(handle.root);
      return handle;
    });

    // 7. Sculpted Aerodynamic Explorer Starship Probe with Volumetric Ion Plumes
    const explorerDrone = buildExplorerDrone(brushedMap);
    explorerDrone.root.position.set(0, -0.84, -3.45);
    camera.add(explorerDrone.root);
    scene.add(camera);

    // 8. Real-time Cinema Post-Processing (UnrealBloomPass + Vignette + OutputPass) on GPU
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
      composer.addPass(new RenderPass(scene, camera));

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.68, // refined glow strength
        0.52, // soft optical bloom radius
        0.54, // luminance threshold
      );
      composer.addPass(bloomPass);

      const vignettePass = new ShaderPass(VignetteShader);
      vignettePass.uniforms['offset'].value = 1.05;
      vignettePass.uniforms['darkness'].value = 0.85;
      composer.addPass(vignettePass);

      composer.addPass(new OutputPass());
      renderer.compile(scene, camera);
    }

    // Raycasting against simplified station/core proxies
    const interactables: THREE.Object3D[] = [
      quantumCore.hitProxy,
      ...stationHandles.map((h) => h.hitProxy),
    ];
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(0, 0);

    const keys = new Set<string>();
    let isDragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let pendingYawDelta = 0;
    let pendingPitchDelta = 0;
    let hoveredStationId: StationId | null = null;
    let lastRaycastMs = 0;

    let droneState: DroneState = createInitialDroneState();
    let prevProximityStation: StationId | null = null;

    const isTextInputFocused = () => {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || (el as HTMLElement).isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (suspendedRef.current || isTextInputFocused()) return;
      keys.add(e.code);
      if (e.code === 'Escape' && selectedRef.current) {
        onSelectRef.current(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };
    const onWindowBlur = () => {
      keys.clear();
      isDragging = false;
    };

    const updateNdcFromClient = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (suspendedRef.current) return;
      isDragging = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (suspendedRef.current) return;
      updateNdcFromClient(e.clientX, e.clientY);

      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        pendingYawDelta -= dx * 0.0036;
        pendingPitchDelta -= dy * 0.0028;
        canvas.style.cursor = 'grabbing';
        return;
      }

      const now = performance.now();
      if (now - lastRaycastMs < 55) return;
      lastRaycastMs = now;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      const hitTarget = hits[0]?.object?.userData as
        | { targetType: 'station'; stationId: StationId }
        | { targetType: 'core' }
        | undefined;

      const nextHover = hitTarget?.targetType === 'station' ? hitTarget.stationId : null;
      if (nextHover !== hoveredStationId) {
        hoveredStationId = nextHover;
        if (nextHover) {
          observatoryAudio.playHover();
        }
      }
      canvas.style.cursor = hitTarget ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      canvas.style.cursor = hoveredStationId ? 'pointer' : 'grab';

      const travel = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (travel < 6 && !suspendedRef.current) {
        updateNdcFromClient(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(interactables, false);
        const hitTarget = hits[0]?.object?.userData as
          | { targetType: 'station'; stationId: StationId }
          | { targetType: 'core' }
          | undefined;

        if (hitTarget?.targetType === 'station') {
          const station = PROJECT_STATIONS.find((s) => s.id === hitTarget.stationId);
          if (station) {
            observatoryAudio.playWarp();
            droneState.autopilot = computeAutopilotPose(station.id, station.position);
            onSelectRef.current(station.id);
          }
        } else if (hitTarget?.targetType === 'core') {
          observatoryAudio.playClick();
          droneState.autopilot = computeAutopilotPose('core', { x: 0, y: 0, z: 0 });
          onSelectRef.current(null);
        }
      }
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) {
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('resize', onResize);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    let disposed = false;
    let frameId = 0;
    let lastTimeMs = performance.now();
    let elapsed = 0;
    let lastTelemetryMs = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const input: FlightInput = {
      forward: 0,
      strafe: 0,
      vertical: 0,
      yawDelta: 0,
      pitchDelta: 0,
    };

    const tick = () => {
      if (disposed) return;

      const nowMs = performance.now();
      const dt = Math.min((nowMs - lastTimeMs) / 1000, 0.1);
      lastTimeMs = nowMs;

      if (!suspendedRef.current) {
        elapsed += dt;

        const req = pendingAutopilotRef.current;
        if (req && req.seq !== handledSeqRef.current) {
          handledSeqRef.current = req.seq;
          if (req.target === 'core') {
            droneState.autopilot = computeAutopilotPose('core', { x: 0, y: 0, z: 0 });
          } else {
            const st = PROJECT_STATIONS.find((s) => s.id === req.target);
            if (st) {
              droneState.autopilot = computeAutopilotPose(st.id, st.position);
            }
          }
        }

        const keyFwd =
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const keyStrafe =
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
          (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
        const keyVert =
          (keys.has('KeyE') || keys.has('Space') ? 1 : 0) -
          (keys.has('KeyQ') || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0);

        const joy = joystickRef.current;
        input.forward = Math.max(-1, Math.min(1, keyFwd + joy.y));
        input.strafe = Math.max(-1, Math.min(1, keyStrafe + joy.x));
        input.vertical = keyVert;
        input.yawDelta = pendingYawDelta;
        input.pitchDelta = pendingPitchDelta;
        pendingYawDelta = 0;
        pendingPitchDelta = 0;

        const stepped = stepDroneFlight(droneState, input, dt);
        droneState = stepped.state;

        if (stepped.arrivedAt && stepped.arrivedAt !== 'core') {
          onSelectRef.current(stepped.arrivedAt);
        }

        const near = detectNearestStation(droneState.position, 8.8);
        const nearId = near ? near.stationId : null;
        if (
          nearId &&
          nearId !== prevProximityStation &&
          !droneState.autopilot &&
          selectedRef.current !== nearId
        ) {
          onSelectRef.current(nearId);
          observatoryAudio.playHover();
        }
        prevProximityStation = nearId;

        camera.position.set(droneState.position.x, droneState.position.y, droneState.position.z);
        camera.rotation.y = droneState.yaw;
        camera.rotation.x = droneState.pitch;

        // Keep skybox centered on camera for infinite cosmic parallax
        nebulaDome.mesh.position.copy(camera.position);
        nebulaDome.material.uniforms.uTime.value = elapsed;

        starMat.uniforms.uTime.value = elapsed;
        starField.rotation.y = elapsed * 0.005;

        const speedNorm = Math.min(
          1,
          Math.hypot(droneState.velocity.x, droneState.velocity.y, droneState.velocity.z) / 14.5,
        );
        explorerDrone.update(elapsed, speedNorm, input.strafe, droneState.pitch);
        quantumCore.update(elapsed, pointerNdc.x, pointerNdc.y);

        const activeSel = selectedRef.current;
        for (const handle of stationHandles) {
          handle.update(
            elapsed,
            dt,
            hoveredStationId === handle.id,
            activeSel === handle.id,
          );
        }

        if (nowMs - lastTelemetryMs >= 110) {
          lastTelemetryMs = nowMs;
          const coreDist = Math.hypot(
            droneState.position.x,
            droneState.position.y,
            droneState.position.z,
          );
          canvas.setAttribute(
            'data-drone-pos',
            `${droneState.position.x.toFixed(1)},${droneState.position.y.toFixed(1)},${droneState.position.z.toFixed(1)}`,
          );
          onTelemetryRef.current({
            position: { ...droneState.position },
            yaw: droneState.yaw,
            pitch: droneState.pitch,
            coreDistance: coreDist,
            isAutopilot: droneState.autopilot !== null,
            nearbyStationId: nearId,
          });
        }

        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else {
            mat?.dispose();
          }
        }
      });
      brushedMap.dispose();
      envTarget.dispose();
      composer?.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [joystickRef]);

  if (webglError) {
    return (
      <div className="fixed inset-0 z-0 flex items-center justify-center bg-[#050608] px-6 text-center">
        <div className="max-w-md rounded-2xl border border-white/10 bg-[#0b0e14] p-8">
          <h2 className="font-display text-xl font-semibold text-slate-100">
            {webglUnavailableTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {webglUnavailableBody}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 h-full w-full touch-none select-none bg-[#050608]"
      aria-label="Cosmic Quantum Observatory 3D viewport"
    />
  );
}
