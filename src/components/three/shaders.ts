import * as THREE from 'three';

/**
 * Generates a fine procedural brushed-metal canvas texture for bump and roughness variation.
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#7f7f7f';
  ctx.fillRect(0, 0, size, size);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1600; i++) {
    const y = Math.floor(rand() * size);
    const x = Math.floor(rand() * size);
    const w = 36 + Math.floor(rand() * 200);
    const v = 90 + Math.floor(rand() * 88);
    const alpha = 0.05 + rand() * 0.16;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    ctx.fillRect(x, y, w, 1);
    if (x + w > size) {
      ctx.fillRect(0, y, x + w - size, 1);
    }
  }

  // Subtle machined seam lines
  ctx.strokeStyle = 'rgba(40,40,40,0.28)';
  ctx.lineWidth = 1;
  for (let y = 0; y < size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(size, y + 0.5);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 2);
  return texture;
}

/**
 * Generates a soft feathered radial light panel texture so metallic reflections
 * stay silky and photographic — eliminating hard square light-box artifacts.
 */
function createSoftboxTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.5
  );
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.42, midHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Smooth studio PMREM environment using feathered circular softboxes for silky CNC brass highlights.
 */
export function createProceduralEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#090f1d');

  const warmTex = createSoftboxTexture('rgba(255,222,162,1)', 'rgba(230,162,60,0.48)');
  const coolTex = createSoftboxTexture('rgba(210,234,255,1)', 'rgba(110,165,228,0.42)');
  const accentTex = createSoftboxTexture('rgba(255,198,118,0.95)', 'rgba(214,120,60,0.22)');

  const makePanel = (
    w: number,
    h: number,
    tex: THREE.CanvasTexture,
    pos: [number, number, number],
    intensity: number
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      color: new THREE.Color(intensity, intensity, intensity),
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    return mesh;
  };

  const panels = [
    makePanel(26, 16, warmTex, [11, 10, 9], 2.2),
    makePanel(30, 12, coolTex, [-13, 6, -8], 2.1),
    makePanel(24, 18, coolTex, [0, 14, -6], 1.15),
    makePanel(22, 10, accentTex, [-8, -3, 12], 1.8),
    makePanel(28, 10, coolTex, [10, -7, -10], 0.9),
  ];

  const envRT = pmrem.fromScene(envScene, 0.055);
  pmrem.dispose();

  for (const p of panels) {
    p.geometry.dispose();
    (p.material as THREE.Material).dispose();
  }
  warmTex.dispose();
  coolTex.dispose();
  accentTex.dispose();

  const tex = envRT.texture;
  return tex;
}

/**
 * High-detail 3D FBM noise plasma core shader — organic volcanic/fusion turbulence
 * with dark obsidian fissures and radiant molten brass energy veins (no horizontal stripes).
 */
export function createCorePlasmaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 1.0 },
      uMode: { value: 0 }, // 0=pbr, 1=wireframe, 2=clay, 3=thermal
      uColorHot: { value: new THREE.Color('#FFE3A8') },
      uColorMid: { value: new THREE.Color('#E69B2E') },
      uColorDeep: { value: new THREE.Color('#0E1626') },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uEnergy;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vObjPos;

      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
              mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
              mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z
        );
      }

      void main() {
        vObjPos = position;
        float n = noise3(position * 2.8 + vec3(uTime * 0.25, -uTime * 0.2, uTime * 0.18));
        float disp = (n - 0.5) * 0.055 * clamp(uEnergy, 0.3, 1.8);
        vec3 displaced = position + normal * disp;
        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uEnergy;
      uniform float uMode;
      uniform vec3 uColorHot;
      uniform vec3 uColorMid;
      uniform vec3 uColorDeep;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vObjPos;

      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
              mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
              mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.07 + vec3(1.7, 9.2, 3.4);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.1);

        // Domain-warped organic fusion filaments
        vec3 q = vObjPos * 2.35 + vec3(uTime * 0.14, -uTime * 0.11, uTime * 0.09);
        float warp = fbm(q);
        float field = fbm(q * 1.35 + vec3(warp * 2.1, -warp * 1.6, warp * 1.2));
        // Sharp ridged glowing veins
        float vein = 1.0 - abs(field * 2.0 - 1.0);
        vein = pow(clamp(vein, 0.0, 1.0), 4.2);

        if (uMode > 2.5) {
          float heat = clamp(0.32 + vein * 0.68 + fresnel * 0.45, 0.0, 1.0);
          vec3 col = mix(vec3(0.55, 0.16, 0.25), vec3(0.95, 0.55, 0.2), smoothstep(0.25, 0.68, heat));
          col = mix(col, vec3(1.0, 0.94, 0.8), smoothstep(0.68, 0.98, heat));
          gl_FragColor = vec4(col * (0.9 + uEnergy * 0.35), 1.0);
          return;
        }

        if (uMode > 1.5) {
          float ndl = max(dot(N, normalize(vec3(0.6, 0.82, 0.48))), 0.0);
          float cavity = mix(0.84, 1.0, field);
          vec3 clay = mix(vec3(0.24, 0.27, 0.33), vec3(0.76, 0.79, 0.84), ndl * 0.84 + 0.16) * cavity;
          clay -= fresnel * 0.12;
          gl_FragColor = vec4(clay, 1.0);
          return;
        }

        if (uMode > 0.5) {
          vec3 col = mix(vec3(0.03, 0.06, 0.12), vec3(0.18, 0.48, 0.82), fresnel * 0.75 + vein * 0.25);
          gl_FragColor = vec4(col, 0.85);
          return;
        }

        // Lit PBR fusion core: dark cooled obsidian crust cracked with molten gold energy veins
        vec3 base = mix(uColorDeep, vec3(0.18, 0.14, 0.11), smoothstep(0.2, 0.8, field));
        base += uColorMid * vein * (1.55 * uEnergy);
        base += uColorHot * pow(vein, 2.2) * (1.35 * uEnergy);
        // Atmospheric ionized corona rim
        base += mix(uColorMid, uColorHot, 0.45) * fresnel * (0.95 * clamp(uEnergy, 0.4, 1.6));
        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });
}

/**
 * Translucent atmospheric corona shell wrapping the plasma core for depth & soft rim bloom.
 */
export function createCoronaShellMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color('#E6A23C') },
      uIntensity: { value: 0.55 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        float rim = pow(clamp(0.65 - dot(N, V), 0.0, 1.0), 3.2);
        gl_FragColor = vec4(uColor * rim * uIntensity, rim * uIntensity);
      }
    `,
  });
}

/**
 * Custom GLSL thermal infrared inspection shader.
 */
export function createThermalMaterial(heatBias = 0.0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 1.0 },
      uHeatBias: { value: heatBias },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        vViewPos = -mvPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uEnergy;
      uniform float uHeatBias;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        float rim = pow(1.0 - max(dot(N, V), 0.0), 1.9);
        float dist = length(vWorldPos);
        float pulse = 0.05 * sin(dist * 3.4 - uTime * 2.0);
        float proximity = clamp(1.0 - dist * 0.22, 0.0, 1.0);
        float h = clamp(proximity * 0.62 + rim * 0.4 + uHeatBias + pulse + (uEnergy - 1.0) * 0.16, 0.0, 1.0);

        vec3 c0 = vec3(0.05, 0.09, 0.21);
        vec3 c1 = vec3(0.11, 0.36, 0.56);
        vec3 c2 = vec3(0.90, 0.64, 0.24);
        vec3 c3 = vec3(0.84, 0.27, 0.27);
        vec3 c4 = vec3(1.00, 0.94, 0.84);

        vec3 col = mix(c0, c1, smoothstep(0.0, 0.32, h));
        col = mix(col, c2, smoothstep(0.32, 0.62, h));
        col = mix(col, c3, smoothstep(0.62, 0.86, h));
        col = mix(col, c4, smoothstep(0.86, 1.0, h));

        float scan = 0.95 + 0.05 * sin(vWorldPos.y * 50.0 + uTime * 2.0);
        gl_FragColor = vec4(col * scan, 1.0);
      }
    `,
  });
}

/**
 * Custom GLSL clay sculpt cavity shader for matte topology review.
 */
export function createClayMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uLightDir: { value: new THREE.Vector3(0.55, 0.85, 0.6).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        vec3 L = normalize(uLightDir);
        vec3 H = normalize(L + V);

        float diff = max(dot(N, L), 0.0);
        float back = max(dot(N, normalize(vec3(-0.7, 0.3, -0.5))), 0.0);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
        float spec = pow(max(dot(N, H), 0.0), 32.0) * 0.16;

        vec3 shadowCol = vec3(0.19, 0.23, 0.30);
        vec3 midCol = vec3(0.60, 0.64, 0.71);
        vec3 hiCol = vec3(0.87, 0.89, 0.92);

        vec3 col = mix(shadowCol, midCol, diff * 0.75 + back * 0.3);
        col = mix(col, hiCol, smoothstep(0.55, 1.0, diff) * 0.45);
        col += vec3(0.95, 0.96, 0.98) * spec;
        col -= vec3(0.08, 0.09, 0.12) * fresnel;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Architectural radar/astrolabe projection deck anchored cleanly below the 3D Orrery.
 */
export function createFloorGridMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uLineColor: { value: new THREE.Color('#2A3E63') },
      uAccentColor: { value: new THREE.Color('#E6A23C') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uLineColor;
      uniform vec3 uAccentColor;
      varying vec3 vLocal;
      void main() {
        float r = length(vLocal.xy);
        float fade = smoothstep(14.5, 2.0, r);
        if (fade <= 0.002) discard;

        // Concentric measurement rings
        float rings = abs(fract(r * 0.62) - 0.5);
        float ringLine = 1.0 - smoothstep(0.006, 0.022, rings);

        // Degree radial spokes
        float angle = atan(vLocal.y, vLocal.x);
        float spoke = abs(fract((angle + 3.14159265) / 0.5235987) - 0.5);
        float spokeLine = 1.0 - smoothstep(0.003, 0.012, spoke);

        // Precision degree tick band at r ~ 3.6
        float tickMask = smoothstep(0.04, 0.0, abs(r - 3.65));
        float ticks = step(0.82, fract((angle + 3.14159265) / 0.1308996));

        // Subtle sweeping scan pulse
        float pulseR = mod(uTime * 0.72, 12.0);
        float pulse = smoothstep(0.38, 0.0, abs(r - pulseR));

        vec3 col = uLineColor * (ringLine * 0.68 + spokeLine * 0.34);
        col += uAccentColor * (pulse * 0.45 + tickMask * ticks * 0.55);
        float alpha = clamp((ringLine * 0.44 + spokeLine * 0.2 + pulse * 0.32 + tickMask * ticks * 0.45) * fade, 0.0, 0.56);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
