import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { LightingPreset, SceneSettings, TelemetryData } from '@/data/studioData';
import {
  createBrushedMetalTexture,
  createClayMaterial,
  createCorePlasmaMaterial,
  createCoronaShellMaterial,
  createFloorGridMaterial,
  createProceduralEnvironment,
  createThermalMaterial,
} from './shaders';

interface OrreryStageProps {
  settings: SceneSettings;
  onTelemetry: (data: TelemetryData) => void;
}

interface LightingConfig {
  bg: string;
  fog: string;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
  fillColor: string;
  fillIntensity: number;
  accentColor: string;
  particleColor: string;
  gridLine: string;
  gridAccent: string;
}

const LIGHTING_CONFIGS: Record<LightingPreset, LightingConfig> = {
  twilight: {
    bg: '#0C1220',
    fog: '#0C1220',
    keyColor: '#F6DFBC',
    keyIntensity: 2.85,
    rimColor: '#7CB5F2',
    rimIntensity: 2.45,
    fillColor: '#253554',
    fillIntensity: 1.05,
    accentColor: '#E6A23C',
    particleColor: '#D9E5F4',
    gridLine: '#2B3F63',
    gridAccent: '#E6A23C',
  },
  eclipse: {
    bg: '#080B12',
    fog: '#080B12',
    keyColor: '#E6A23C',
    keyIntensity: 3.35,
    rimColor: '#D64545',
    rimIntensity: 2.0,
    fillColor: '#1E2438',
    fillIntensity: 0.72,
    accentColor: '#FF7D4D',
    particleColor: '#F2B863',
    gridLine: '#3B2C22',
    gridAccent: '#D64545',
  },
  cryo: {
    bg: '#081320',
    fog: '#081320',
    keyColor: '#EDF4FA',
    keyIntensity: 3.0,
    rimColor: '#4EB1D6',
    rimIntensity: 2.7,
    fillColor: '#1C3047',
    fillIntensity: 1.15,
    accentColor: '#5CC6E8',
    particleColor: '#BFE4F5',
    gridLine: '#1F415E',
    gridAccent: '#5CC6E8',
  },
};

// Camera scroll choreography waypoints keeping the hero headline completely clear
const CAMERA_WAYPOINTS: {
  p: number;
  pos: THREE.Vector3;
  look: THREE.Vector3;
}[] = [
  { p: 0.0, pos: new THREE.Vector3(-1.42, 1.38, 7.15), look: new THREE.Vector3(-1.18, -0.04, 0) },
  { p: 0.25, pos: new THREE.Vector3(3.15, 2.35, 6.9), look: new THREE.Vector3(0.35, -0.25, 0) },
  { p: 0.52, pos: new THREE.Vector3(-1.75, 0.55, 4.95), look: new THREE.Vector3(-1.18, 0.02, 0) },
  { p: 0.76, pos: new THREE.Vector3(2.65, 3.65, 5.55), look: new THREE.Vector3(0.25, -0.15, 0) },
  { p: 1.0, pos: new THREE.Vector3(0.0, 1.15, 8.45), look: new THREE.Vector3(0.0, -0.22, 0) },
];

function sampleWaypoints(progress: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  const clamped = Math.max(0, Math.min(1, progress));
  for (let i = 0; i < CAMERA_WAYPOINTS.length - 1; i++) {
    const a = CAMERA_WAYPOINTS[i];
    const b = CAMERA_WAYPOINTS[i + 1];
    if (clamped >= a.p && clamped <= b.p) {
      const localT = (clamped - a.p) / (b.p - a.p);
      const s = localT * localT * (3 - 2 * localT);
      outPos.lerpVectors(a.pos, b.pos, s);
      outLook.lerpVectors(a.look, b.look, s);
      return;
    }
  }
  const last = CAMERA_WAYPOINTS[CAMERA_WAYPOINTS.length - 1];
  outPos.copy(last.pos);
  outLook.copy(last.look);
}

interface SwappableMesh {
  mesh: THREE.Mesh;
  pbr: THREE.Material;
  heatBias: number;
}

/**
 * Helper: builds a multi-layered CNC machined gimbal ring with gunmetal main chassis,
 * chamfered twin brass rails, recessed luminous filament track, and bolted flange studs.
 */
function buildMachinedRing(
  radius: number,
  tube: number,
  radialSegments: number,
  boltCount: number,
  matArmor: THREE.Material,
  matBrass: THREE.Material,
  matGlow: THREE.Material,
  register: (mesh: THREE.Mesh, pbr: THREE.Material, heatBias: number) => THREE.Mesh
): THREE.Group {
  const group = new THREE.Group();

  // Main beveled chassis ring
  const mainGeo = new THREE.TorusGeometry(radius, tube, 20, radialSegments);
  group.add(register(new THREE.Mesh(mainGeo, matArmor), matArmor, 0.08));

  // Flanking machined brass flange rails
  const railGeo = new THREE.TorusGeometry(radius, tube * 0.28, 12, radialSegments);
  const railF = register(new THREE.Mesh(railGeo, matBrass), matBrass, 0.24);
  railF.position.z = tube * 0.92;
  const railB = register(new THREE.Mesh(railGeo, matBrass), matBrass, 0.24);
  railB.position.z = -tube * 0.92;
  group.add(railF, railB);

  // Inner recessed emissive conduit channel
  const glowGeo = new THREE.TorusGeometry(radius - tube * 0.94, tube * 0.14, 10, radialSegments);
  group.add(register(new THREE.Mesh(glowGeo, matGlow), matGlow, 0.42));

  // Radial precision armor segments / bolted collars
  const collarGeo = new THREE.BoxGeometry(tube * 2.55, tube * 1.45, tube * 2.45);
  const boltGeo = new THREE.CylinderGeometry(tube * 0.22, tube * 0.22, tube * 2.95, 6);
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    const isMajor = i % (boltCount / 4) === 0;
    if (isMajor) {
      const collar = register(new THREE.Mesh(collarGeo, matBrass), matBrass, 0.26);
      collar.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      collar.rotation.z = a;
      group.add(collar);
    }
    const bolt = register(new THREE.Mesh(boltGeo, isMajor ? matGlow : matBrass), isMajor ? matGlow : matBrass, 0.2);
    bolt.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    bolt.rotation.x = Math.PI / 2;
    group.add(bolt);
  }

  return group;
}

export function OrreryStage({ settings, onTelemetry }: OrreryStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef<SceneSettings>(settings);
  const onTelemetryRef = useRef(onTelemetry);
  const [webglFailed, setWebglFailed] = useState(false);

  settingsRef.current = settings;
  onTelemetryRef.current = onTelemetry;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    const scene = new THREE.Scene();
    const initialLight = LIGHTING_CONFIGS[settingsRef.current.lightingPreset];
    scene.background = new THREE.Color(initialLight.bg);
    scene.fog = new THREE.FogExp2(initialLight.fog, 0.042);

    const envTexture = createProceduralEnvironment(renderer);
    scene.environment = envTexture;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.copy(CAMERA_WAYPOINTS[0].pos);

    // Subtle cinematic selective bloom composer (blooms only hot veins, conduits & beacons)
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.34, // restrained crisp strength
      0.42, // tight radius
      0.86  // high threshold so dark gunmetal stays razor sharp
    );
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    // Lighting rig
    const keyLight = new THREE.DirectionalLight(initialLight.keyColor, initialLight.keyIntensity);
    keyLight.position.set(6, 8, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initialLight.rimColor, initialLight.rimIntensity);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(initialLight.fillColor, '#080D18', initialLight.fillIntensity);
    scene.add(hemiLight);

    const corePointLight = new THREE.PointLight('#E6A23C', 8.0, 14, 1.45);
    scene.add(corePointLight);

    // Shared procedural brushed-metal PBR materials
    const brushedTex = createBrushedMetalTexture();

    const matBrass = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#D99F3E'),
      metalness: 0.94,
      roughness: 0.22,
      bumpMap: brushedTex,
      bumpScale: 0.012,
      roughnessMap: brushedTex,
    });

    const matGunmetal = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#233046'),
      metalness: 0.85,
      roughness: 0.34,
      bumpMap: brushedTex,
      bumpScale: 0.016,
      roughnessMap: brushedTex,
    });

    const matCarbonDark = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#141C2B'),
      metalness: 0.65,
      roughness: 0.42,
    });

    const matGlowEmissive = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFE09E'),
      emissive: new THREE.Color('#E6A23C'),
      emissiveIntensity: 1.9,
      roughness: 0.16,
      metalness: 0.2,
    });

    // Diagnostic shaders
    const matWirePrimary = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E6A23C'),
      wireframe: true,
      transparent: true,
      opacity: 0.88,
    });
    const matWireSecondary = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#6FA8E8'),
      wireframe: true,
      transparent: true,
      opacity: 0.46,
    });
    const matClay = createClayMaterial();
    const matThermalLow = createThermalMaterial(-0.2);
    const matThermalMid = createThermalMaterial(0.06);
    const matThermalHigh = createThermalMaterial(0.32);
    const matCorePlasma = createCorePlasmaMaterial();
    const matCorona = createCoronaShellMaterial();

    const swappables: SwappableMesh[] = [];
    const register = (mesh: THREE.Mesh, pbr: THREE.Material, heatBias: number) => {
      swappables.push({ mesh, pbr, heatBias });
      return mesh;
    };

    // Root articulated assembly
    const orreryGroup = new THREE.Group();
    scene.add(orreryGroup);

    // 1. Multi-layered Fusion Core + Atmospheric Corona Shell
    const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.84, 5), matCorePlasma);
    orreryGroup.add(coreMesh);

    const coronaMesh = new THREE.Mesh(new THREE.SphereGeometry(1.03, 36, 36), matCorona);
    orreryGroup.add(coronaMesh);

    // Crisp geodesic armor lattice hugging the plasma sphere
    const cageIcoGeo = new THREE.IcosahedronGeometry(0.915, 1);
    const cageEdgesGeo = new THREE.EdgesGeometry(cageIcoGeo);
    const cageEdgesMat = new THREE.LineBasicMaterial({
      color: '#D9A14A',
      transparent: true,
      opacity: 0.62,
    });
    const cageLattice = new THREE.LineSegments(cageEdgesGeo, cageEdgesMat);
    orreryGroup.add(cageLattice);
    cageIcoGeo.dispose();

    // Wireframe overlay shell for Wireframe mode
    const coreWireOverlay = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.87, 2),
      new THREE.MeshBasicMaterial({
        color: '#E6A23C',
        wireframe: true,
        transparent: true,
        opacity: 0.72,
      })
    );
    coreWireOverlay.visible = false;
    orreryGroup.add(coreWireOverlay);

    // 2. Precision Armored Turbine Shroud & Polar Trunnion Housings (replaces simple caps)
    const shroudGroup = new THREE.Group();
    orreryGroup.add(shroudGroup);

    // Multi-stepped CNC polar spindle profile
    const hubProfile = [
      new THREE.Vector2(0.02, 0.0),
      new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.26, 0.05),
      new THREE.Vector2(0.46, 0.05),
      new THREE.Vector2(0.48, 0.09),
      new THREE.Vector2(0.38, 0.14),
      new THREE.Vector2(0.34, 0.24),
      new THREE.Vector2(0.18, 0.29),
      new THREE.Vector2(0.14, 0.44),
      new THREE.Vector2(0.08, 0.49),
      new THREE.Vector2(0.02, 0.50),
    ];
    const hubGeo = new THREE.LatheGeometry(hubProfile, 36);
    const hubRingGeo = new THREE.TorusGeometry(0.42, 0.024, 12, 36);
    const hubGlowGeo = new THREE.TorusGeometry(0.35, 0.015, 10, 36);

    const buildPolarAssembly = (flip: boolean) => {
      const g = new THREE.Group();
      const body = register(new THREE.Mesh(hubGeo, matGunmetal), matGunmetal, 0.12);
      g.add(body);
      const collar = register(new THREE.Mesh(hubRingGeo, matBrass), matBrass, 0.25);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.07;
      g.add(collar);
      const glow = register(new THREE.Mesh(hubGlowGeo, matGlowEmissive), matGlowEmissive, 0.45);
      glow.rotation.x = Math.PI / 2;
      glow.position.y = 0.17;
      g.add(glow);
      g.position.y = flip ? -0.84 : 0.84;
      if (flip) g.rotation.x = Math.PI;
      return g;
    };

    shroudGroup.add(buildPolarAssembly(false), buildPolarAssembly(true));

    // 24 precision angled shutter/turbine armor fins orbiting the equator
    const bladeGeo = new THREE.BoxGeometry(0.026, 0.36, 0.16);
    const bladeEdgeGeo = new THREE.BoxGeometry(0.012, 0.26, 0.02);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const finWrap = new THREE.Group();
      const blade = register(new THREE.Mesh(bladeGeo, matCarbonDark), matCarbonDark, 0.18);
      blade.rotation.y = 0.48; // turbine pitch
      finWrap.add(blade);
      const accent = register(new THREE.Mesh(bladeEdgeGeo, matBrass), matBrass, 0.3);
      accent.position.set(0.02, 0, 0.08);
      accent.rotation.y = 0.48;
      finWrap.add(accent);

      finWrap.position.set(Math.cos(a) * 1.07, 0, Math.sin(a) * 1.07);
      finWrap.rotation.y = -a + Math.PI / 2;
      shroudGroup.add(finWrap);
    }

    // 3. Physically Nested Triple-Gimbal CNC Rings (with bolted axle pivot housings!)
    const outerGimbal = new THREE.Group();
    const midGimbal = new THREE.Group();
    const innerGimbal = new THREE.Group();

    orreryGroup.add(outerGimbal);
    outerGimbal.add(midGimbal);
    midGimbal.add(innerGimbal);

    const outerRing = buildMachinedRing(2.38, 0.056, 128, 12, matGunmetal, matBrass, matGlowEmissive, register);
    outerGimbal.add(outerRing);

    const midRing = buildMachinedRing(1.92, 0.064, 112, 12, matGunmetal, matBrass, matGlowEmissive, register);
    midGimbal.add(midRing);

    const innerRing = buildMachinedRing(1.48, 0.048, 96, 8, matCarbonDark, matBrass, matGlowEmissive, register);
    innerGimbal.add(innerRing);

    // Connecting gimbal axle shafts so every ring visibly hinges off its parent
    const axleOuterToMidGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.48, 16);
    for (const sign of [-1, 1]) {
      const pin = register(new THREE.Mesh(axleOuterToMidGeo, matBrass), matBrass, 0.25);
      pin.position.set(sign * 2.15, 0, 0);
      pin.rotation.z = Math.PI / 2;
      outerGimbal.add(pin);
    }

    const axleMidToInnerGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.46, 16);
    for (const sign of [-1, 1]) {
      const pin = register(new THREE.Mesh(axleMidToInnerGeo, matBrass), matBrass, 0.28);
      pin.position.set(0, sign * 1.7, 0);
      midGimbal.add(pin);
    }

    // 4. Sleek Orbital Relay Pylons & Precision Drone Shards (replacing bulky stumps!)
    const satelliteGroup = new THREE.Group();
    orreryGroup.add(satelliteGroup);

    const satData: { group: THREE.Group; radius: number; angle: number; baseY: number; phase: number; speed: number }[] = [];

    // Build sleek faceted diamond/blade satellites with thin brass solar/telemetry spines
    const hullGeo = new THREE.OctahedronGeometry(0.14, 0);
    hullGeo.scale(0.65, 1.85, 0.42);
    const wingGeo = new THREE.BoxGeometry(0.42, 0.022, 0.08);
    const needleGeo = new THREE.CylinderGeometry(0.006, 0.014, 0.56, 8);
    const nodeTipGeo = new THREE.SphereGeometry(0.026, 10, 10);

    let seed = 9012;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const satCount = 12;
    for (let i = 0; i < satCount; i++) {
      const angle = (i / satCount) * Math.PI * 2;
      const radius = 3.05 + (i % 3) * 0.34;
      const baseY = (rand() - 0.5) * 0.85;
      const sat = new THREE.Group();

      const body = register(new THREE.Mesh(hullGeo, matGunmetal), matGunmetal, 0.0);
      sat.add(body);

      const wing = register(new THREE.Mesh(wingGeo, matBrass), matBrass, 0.2);
      wing.rotation.y = Math.PI / 2;
      sat.add(wing);

      const spine = register(new THREE.Mesh(needleGeo, matBrass), matBrass, 0.22);
      spine.position.y = 0.26;
      sat.add(spine);

      const beacon = register(new THREE.Mesh(nodeTipGeo, matGlowEmissive), matGlowEmissive, 0.46);
      beacon.position.y = 0.54;
      sat.add(beacon);

      const sScale = 0.72 + rand() * 0.48;
      sat.scale.setScalar(sScale);
      sat.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius);
      sat.lookAt(0, 0, 0);
      satelliteGroup.add(sat);

      satData.push({
        group: sat,
        radius,
        angle,
        baseY,
        phase: rand() * Math.PI * 2,
        speed: 0.08 + rand() * 0.05,
      });
    }

    // 5. Sleek Precision Equatorial Astrolabe Arc (kept horizontal so no diagonal cuts hero text!)
    const arcGeo = new THREE.BufferGeometry();
    const arcPositions: number[] = [];
    const arcSegs = 96;
    for (let i = 0; i < arcSegs; i++) {
      if (i % 6 === 5 || i % 6 === 4) continue;
      const a0 = (i / arcSegs) * Math.PI * 2;
      const a1 = ((i + 0.9) / arcSegs) * Math.PI * 2;
      arcPositions.push(
        Math.cos(a0) * 3.12, 0, Math.sin(a0) * 3.12,
        Math.cos(a1) * 3.12, 0, Math.sin(a1) * 3.12
      );
    }
    arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcPositions, 3));
    const arcMat = new THREE.LineBasicMaterial({ color: '#E6A23C', transparent: true, opacity: 0.34 });
    const equatorialArc = new THREE.LineSegments(arcGeo, arcMat);
    orreryGroup.add(equatorialArc);

    // 6. Grounded Holographic Radar / Astrolabe Deck below
    const floorGeo = new THREE.PlaneGeometry(30, 30, 1, 1);
    const floorMat = createFloorGridMaterial();
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.95;
    scene.add(floorMesh);

    // 7. Subtle Atmospheric Depth Dust Field
    const particleCount = 680;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 4.2 + rand() * 12.0;
      const theta = rand() * Math.PI * 2;
      const y = (rand() - 0.5) * 10.5;
      pPositions[i * 3] = Math.cos(theta) * r;
      pPositions[i * 3 + 1] = y;
      pPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: initialLight.particleColor,
      size: 0.032,
      transparent: true,
      opacity: 0.45,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Interactive orbit & scroll camera state
    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let isDragging = false;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let dragYaw = 0;
    let dragPitch = 0;
    let targetDragYaw = 0;
    let targetDragPitch = 0;
    let scrollProgress = 0;
    let smoothScroll = 0;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateScrollTarget = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress = docHeight > 0 ? window.scrollY / docHeight : 0;
    };
    updateScrollTarget();

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, input, label, dialog, [data-no-orbit], h1, h2, h3, p')) return;
      isDragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      document.body.style.userSelect = 'none';
      window.getSelection()?.removeAllRanges();
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetParallaxX = nx;
      targetParallaxY = ny;

      if (isDragging) {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        targetDragYaw += dx * 0.0068;
        targetDragPitch = Math.max(-0.75, Math.min(0.75, targetDragPitch + dy * 0.0048));
      }
    };

    const onPointerUp = () => {
      if (isDragging) {
        isDragging = false;
        document.body.style.userSelect = '';
      }
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    };

    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    window.addEventListener('resize', onResize);

    let lastAppliedMode = '';
    let lastAppliedPreset = '';

    const applySettings = (s: SceneSettings) => {
      if (s.shaderMode !== lastAppliedMode) {
        lastAppliedMode = s.shaderMode;
        const modeNum = s.shaderMode === 'pbr' ? 0 : s.shaderMode === 'wireframe' ? 1 : s.shaderMode === 'clay' ? 2 : 3;
        matCorePlasma.uniforms.uMode.value = modeNum;
        coreWireOverlay.visible = s.shaderMode === 'wireframe';
        coronaMesh.visible = s.shaderMode === 'pbr' || s.shaderMode === 'thermal';
        cageLattice.visible = s.shaderMode === 'pbr' || s.shaderMode === 'wireframe';
        bloomPass.enabled = s.shaderMode !== 'clay';
        bloomPass.strength = s.shaderMode === 'thermal' ? 0.28 : s.shaderMode === 'wireframe' ? 0.22 : 0.34;

        for (const item of swappables) {
          if (s.shaderMode === 'pbr') {
            item.mesh.material = item.pbr;
          } else if (s.shaderMode === 'wireframe') {
            item.mesh.material = item.heatBias > 0.12 ? matWirePrimary : matWireSecondary;
          } else if (s.shaderMode === 'clay') {
            item.mesh.material = matClay;
          } else {
            item.mesh.material =
              item.heatBias > 0.2 ? matThermalHigh : item.heatBias >= 0 ? matThermalMid : matThermalLow;
          }
        }
      }

      if (s.lightingPreset !== lastAppliedPreset) {
        lastAppliedPreset = s.lightingPreset;
        const cfg = LIGHTING_CONFIGS[s.lightingPreset];
        scene.background = new THREE.Color(cfg.bg);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.set(cfg.fog);
        }
        keyLight.color.set(cfg.keyColor);
        keyLight.intensity = cfg.keyIntensity;
        rimLight.color.set(cfg.rimColor);
        rimLight.intensity = cfg.rimIntensity;
        hemiLight.color.set(cfg.fillColor);
        hemiLight.intensity = cfg.fillIntensity;
        pMat.color.set(cfg.particleColor);
        floorMat.uniforms.uLineColor.value.set(cfg.gridLine);
        floorMat.uniforms.uAccentColor.value.set(cfg.gridAccent);
        arcMat.color.set(cfg.gridAccent);
        matCorona.uniforms.uColor.value.set(cfg.accentColor);
      }

      matCorePlasma.uniforms.uEnergy.value = s.coreEnergy;
      matCorona.uniforms.uIntensity.value = 0.38 * s.coreEnergy + 0.15;
      matThermalLow.uniforms.uEnergy.value = s.coreEnergy;
      matThermalMid.uniforms.uEnergy.value = s.coreEnergy;
      matThermalHigh.uniforms.uEnergy.value = s.coreEnergy;
      matGlowEmissive.emissiveIntensity = 1.2 + s.coreEnergy * 0.72;
      corePointLight.intensity = 5.0 * s.coreEnergy + 2.4;
    };

    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    const rotAxisY = new THREE.Vector3(0, 1, 0);
    const clock = new THREE.Clock();

    let animId = 0;
    let simTime = 0;
    let frameCount = 0;
    let telemetryElapsed = 0;
    let currentSpread = settingsRef.current.ringSpread;

    const tick = () => {
      animId = window.requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const s = settingsRef.current;
      const reduced = prefersReducedMotion.matches;

      applySettings(s);

      if (s.autoRotate && !reduced) {
        simTime += dt;
      } else if (!reduced) {
        simTime += dt * 0.2;
      }

      matCorePlasma.uniforms.uTime.value = simTime;
      matThermalLow.uniforms.uTime.value = simTime;
      matThermalMid.uniforms.uTime.value = simTime;
      matThermalHigh.uniforms.uTime.value = simTime;
      floorMat.uniforms.uTime.value = simTime;

      // Smooth ring clearance scaling
      currentSpread += (s.ringSpread - currentSpread) * Math.min(1, dt * 6);
      outerGimbal.scale.setScalar(0.92 + (currentSpread - 0.8) * 0.28);

      // True nested gimbal mechanical rotation
      if (s.autoRotate && !reduced) {
        shroudGroup.rotation.y = simTime * 0.14;
        cageLattice.rotation.y = -simTime * 0.09;
        cageLattice.rotation.x = simTime * 0.05;
        outerGimbal.rotation.y = 0.28 + simTime * 0.14;
        outerGimbal.rotation.z = 0.18 + Math.sin(simTime * 0.24) * 0.08;
        midGimbal.rotation.x = 0.42 + simTime * 0.26;
        innerGimbal.rotation.y = simTime * 0.42;
        equatorialArc.rotation.y = -simTime * 0.055;
        particles.rotation.y = simTime * 0.018;
      }

      // Orbiting precision drone satellites facing inward
      for (let i = 0; i < satData.length; i++) {
        const sat = satData[i];
        const a = sat.angle + simTime * sat.speed;
        const r = sat.radius * (0.95 + (currentSpread - 0.8) * 0.25);
        const bob = reduced ? 0 : Math.sin(simTime * 1.15 + sat.phase) * 0.14;
        sat.group.position.set(Math.cos(a) * r, sat.baseY + bob, Math.sin(a) * r);
        sat.group.lookAt(0, 0, 0);
      }

      // Smooth scroll-linked camera choreography
      const isMobile = window.innerWidth < 1024;
      smoothScroll += (scrollProgress - smoothScroll) * (reduced ? 1 : Math.min(1, dt * 8.5));
      sampleWaypoints(smoothScroll, camPos, camLook);

      if (isMobile) {
        camPos.x *= 0.2;
        camLook.x = 0;
        camPos.z += 2.1;
      }

      dragYaw += (targetDragYaw - dragYaw) * Math.min(1, dt * 8);
      dragPitch += (targetDragPitch - dragPitch) * Math.min(1, dt * 8);
      if (!isDragging && !reduced) {
        targetDragYaw *= 1 - Math.min(0.4, dt * 0.16);
      }

      const px = reduced ? 0 : targetParallaxX * 0.34;
      const py = reduced ? 0 : -targetParallaxY * 0.22;

      camPos.applyAxisAngle(rotAxisY, dragYaw);
      camPos.x += px;
      camPos.y += py + dragPitch * 2.1;

      camera.position.copy(camPos);
      camera.lookAt(camLook);

      composer.render();

      frameCount += 1;
      telemetryElapsed += dt;
      if (telemetryElapsed >= 0.45) {
        const fps = Math.round(frameCount / telemetryElapsed);
        onTelemetryRef.current({
          fps: Math.max(1, fps),
          triangles: renderer.info.render.triangles,
          drawCalls: renderer.info.render.calls,
          geometries: renderer.info.memory.geometries,
        });
        frameCount = 0;
        telemetryElapsed = 0;
      }
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      document.body.style.userSelect = '';
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      brushedTex.dispose();
      envTexture.dispose();
      matBrass.dispose();
      matGunmetal.dispose();
      matCarbonDark.dispose();
      matGlowEmissive.dispose();
      matWirePrimary.dispose();
      matWireSecondary.dispose();
      matClay.dispose();
      matThermalLow.dispose();
      matThermalMid.dispose();
      matThermalHigh.dispose();
      matCorePlasma.dispose();
      matCorona.dispose();
      cageEdgesMat.dispose();
      floorMat.dispose();
      arcMat.dispose();
      pMat.dispose();
      (coreWireOverlay.material as THREE.Material).dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 flex items-center justify-center bg-[#0C1220]"
      >
        <div className="h-[460px] w-[460px] rounded-full border border-[#E6A23C]/25 bg-[radial-gradient(circle_at_center,rgba(230,162,60,0.2),rgba(12,18,32,0.0)_68%)]" />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-label="Interactive 3D Helios-9 core — drag background to orbit"
      className="fixed inset-0 z-0 cursor-grab active:cursor-grabbing"
    />
  );
}
