import * as THREE from 'three';

const GLSL_NOISE_3D = /* glsl */ `
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float vnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  float fbm3(vec3 p) {
    float v = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 3; i++) {
      v += amp * vnoise(p);
      p = p * 2.04 + vec3(17.1, 31.7, 11.3);
      amp *= 0.5;
    }
    return v;
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * vnoise(p);
      p = p * 2.04 + vec3(17.1, 31.7, 11.3);
      amp *= 0.5;
    }
    return v;
  }
`;

export function createCosmicNebulaDome(): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
} {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vDir;
      ${GLSL_NOISE_3D}

      void main() {
        vec3 d = normalize(vDir);

        // Tilted galactic plane band (Milky Way quiet luxury dust corridor)
        float bandPlane = abs(d.y * 0.88 - d.x * 0.36 + d.z * 0.22);
        float galacticBand = exp(-bandPlane * 4.4);

        vec3 p1 = d * 3.1 + vec3(uTime * 0.004, 0.0, -uTime * 0.003);
        vec3 p2 = d * 6.0 + vec3(-2.3, uTime * 0.003, 4.1);
        float n1 = fbm3(p1);
        float n2 = fbm3(p2 + vec3(n1 * 1.35));

        // Base deep obsidian space (#040508)
        vec3 col = vec3(0.015, 0.020, 0.032);

        // Subtle cyan/teal nebula clouds along galactic band
        vec3 cyanNebula = vec3(0.035, 0.16, 0.21);
        vec3 emeraldNebula = vec3(0.025, 0.13, 0.10);
        vec3 goldDust = vec3(0.22, 0.13, 0.035);

        float cloudA = smoothstep(0.38, 0.82, n1) * (0.24 + 0.76 * galacticBand);
        float cloudB = smoothstep(0.45, 0.86, n2) * galacticBand;
        float warmWisp = smoothstep(0.56, 0.88, fbm3(d * 4.4 + vec3(5.2, -1.7, 2.9))) * galacticBand;

        col += cyanNebula * cloudA * 0.74;
        col += emeraldNebula * cloudB * 0.56;
        col += goldDust * warmWisp * 0.62;

        // Dark dust lanes cutting through the bright band for authentic astronomical depth
        float dustLane = smoothstep(0.48, 0.74, n2) * exp(-bandPlane * 8.2);
        col *= (1.0 - dustLane * 0.55);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(195, 48, 32), material);
  mesh.renderOrder = -10;
  return { mesh, material };
}

export function createStarfieldShaderMaterial(pixelRatio: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vBright;
      uniform float uTime;
      uniform float uPixelRatio;

      void main() {
        vColor = color;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(8.0, -mvPos.z);

        float twinkle = 0.72 + 0.28 * sin(uTime * (1.2 + mod(aPhase, 2.2)) + aPhase * 6.2831);
        vTwinkle = twinkle;
        vBright = step(2.6, aSize);

        float ptSize = (aSize * 28.0 * uPixelRatio) / dist;
        gl_PointSize = clamp(ptSize, 1.6, 13.0 * uPixelRatio);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vBright;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;

        // Crisp radiant star core + soft Gaussian outer corona (ZERO square edges)
        float core = exp(-d * d * 42.0);
        float halo = exp(-d * d * 9.5) * 0.52;

        // Subtle 4-point astronomical diffraction spikes for the brightest stars only
        float spikeX = exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 6.5);
        float spikeY = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 6.5);
        float spikes = (spikeX + spikeY) * 0.38 * vBright;

        float alpha = clamp((core + halo + spikes) * vTwinkle, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.96), core * 0.78);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    fog: false,
  });
}

export function createQuantumSingularityMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      ${GLSL_NOISE_3D}

      void main() {
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.7);
        float photonEdge = pow(1.0 - ndv, 6.0);

        vec3 p = normalize(vLocalPos) * 2.8 + vec3(uTime * 0.18, -uTime * 0.14, uTime * 0.12);
        float flow = fbm(p + vec3(fbm(p * 1.7)));

        // Dark event horizon center with swirling deep quantum filaments
        vec3 horizon = vec3(0.012, 0.016, 0.026);
        vec3 cyanEnergy = vec3(0.13, 0.85, 0.95);
        vec3 goldEdge = vec3(1.0, 0.74, 0.24);

        vec3 col = horizon;
        col += cyanEnergy * smoothstep(0.46, 0.82, flow) * (0.28 + 0.95 * fresnel);
        col += goldEdge * photonEdge * 1.45;
        col += vec3(0.95, 0.98, 1.0) * pow(1.0 - ndv, 9.5) * 0.9;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createAccretionDiskMaterial(
  innerHex: number,
  outerHex: number,
  opacity = 0.92,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uInnerColor: { value: new THREE.Color(innerHex) },
      uOuterColor: { value: new THREE.Color(outerHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uInnerColor;
      uniform vec3 uOuterColor;
      uniform float uOpacity;
      varying vec2 vUv;
      ${GLSL_NOISE_3D}

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float r = length(centered);
        if (r < 0.28 || r > 1.0) discard;

        float angle = atan(centered.y, centered.x);

        // Differential Keplerian swirl (inner gas orbits faster)
        float swirl = angle + (1.7 / (r + 0.18)) - uTime * (0.85 + 0.45 / (r + 0.25));
        vec3 samplePt = vec3(cos(swirl) * r * 3.4, sin(swirl) * r * 3.4, uTime * 0.22);
        float n1 = fbm(samplePt);
        float n2 = fbm(samplePt * 2.3 + vec3(4.2, -1.8, uTime * 0.3));

        // Radial fade in at photon ring, feathery fade out at outer rim
        float innerEdge = smoothstep(0.28, 0.37, r);
        float outerEdge = 1.0 - smoothstep(0.62, 1.0, r);
        float photonRing = exp(-pow((r - 0.35) * 24.0, 2.0));

        float streaks = smoothstep(0.26, 0.85, n1 * 0.65 + n2 * 0.55);
        float radialMix = clamp((r - 0.30) / 0.65, 0.0, 1.0);

        vec3 col = mix(uInnerColor, uOuterColor, radialMix);
        col = mix(col, vec3(1.0, 0.96, 0.88), photonRing * 0.82);

        float alpha = (innerEdge * outerEdge * (0.34 + 0.78 * streaks) + photonRing * 0.65) * uOpacity;
        gl_FragColor = vec4(col * (1.05 + photonRing * 0.7), clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export function createFresnelAtmosphereMaterial(
  colorHex: number,
  power = 3.2,
  intensity = 1.15,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uPower: { value: power },
      uIntensity: { value: intensity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float glow = pow(1.0 - ndv, uPower) * uIntensity;
        gl_FragColor = vec4(uColor * glow, clamp(glow, 0.0, 0.92));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

export function createPulsarStarMaterial(
  coreHex: number,
  flareHex: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreHex) },
      uFlareColor: { value: new THREE.Color(flareHex) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uFlareColor;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      ${GLSL_NOISE_3D}

      void main() {
        vec3 p = normalize(vLocalPos) * 3.6 + vec3(uTime * 0.28, uTime * 0.16, -uTime * 0.22);
        float turb = fbm(p + vec3(fbm(p * 1.9)));
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float limb = pow(1.0 - ndv, 2.2);

        vec3 col = mix(uCoreColor * 0.65, uFlareColor, smoothstep(0.28, 0.78, turb));
        col += vec3(1.0, 0.95, 0.80) * (pow(turb, 3.0) * 0.65 + limb * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createBioPlanetMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      ${GLSL_NOISE_3D}

      void main() {
        vec3 d = normalize(vLocalPos);
        float continents = fbm(d * 3.1 + vec3(1.4, -0.8, 2.2));
        float clouds = fbm(d * 5.0 + vec3(uTime * 0.07, 0.0, -uTime * 0.04));

        // Subtle day/night hemisphere shading
        vec3 sunDir = normalize(vec3(0.65, 0.55, 0.52));
        float diffuse = clamp(dot(normalize(vNormal), sunDir) * 0.65 + 0.45, 0.12, 1.0);

        vec3 deepOcean = vec3(0.025, 0.085, 0.095);
        vec3 bioLand = vec3(0.055, 0.48, 0.36);
        vec3 coastalGlow = vec3(0.18, 0.92, 0.68);

        float landMask = smoothstep(0.47, 0.56, continents);
        float coastLine = smoothstep(0.45, 0.50, continents) - smoothstep(0.50, 0.55, continents);

        vec3 col = mix(deepOcean, bioLand, landMask) * diffuse;
        col += coastalGlow * coastLine * 1.1;

        // Soft holographic atmospheric cloud wisps
        col += vec3(0.35, 0.95, 0.85) * smoothstep(0.58, 0.82, clouds) * 0.25;

        // Subtle orbital scanline meridian
        float scan = smoothstep(0.96, 1.0, abs(sin(d.y * 28.0 - uTime * 1.4)));
        col += vec3(0.16, 0.88, 0.72) * scan * 0.22;

        // Emerald Fresnel rim
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        col += vec3(0.14, 0.90, 0.65) * pow(1.0 - ndv, 3.0) * 0.95;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createEnergyBeamMaterial(
  colorAHex: number,
  colorBHex: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorAHex) },
      uColorB: { value: new THREE.Color(colorBHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      void main() {
        float pulse1 = pow(0.5 + 0.5 * sin(vUv.x * 18.0 - uTime * 6.5), 4.0);
        float pulse2 = pow(0.5 + 0.5 * sin(vUv.x * 9.0 - uTime * 3.8 + 1.5), 3.0);
        vec3 col = mix(uColorA, uColorB, vUv.x) * (0.55 + 1.15 * pulse1 + 0.5 * pulse2);
        float alpha = 0.42 + 0.55 * pulse1;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export function createThrusterPlumeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uThrust: { value: 0.25 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uThrust;
      varying vec2 vUv;

      void main() {
        // vUv.y = 1 near nozzle, 0 at exhaust tail
        float tail = smoothstep(0.0, 0.92, vUv.y);
        float flicker = 0.85 + 0.15 * sin(uTime * 36.0 + vUv.y * 14.0);
        vec3 outer = vec3(0.08, 0.84, 0.94);
        vec3 core = vec3(0.85, 0.98, 1.0);
        vec3 col = mix(outer, core, pow(tail, 2.2));
        float alpha = pow(tail, 1.7) * flicker * (0.55 + uThrust * 0.45);
        gl_FragColor = vec4(col * (1.1 + uThrust * 0.7), clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
