import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type {
  CameraPreset,
  LightingPreset,
  SceneSettings,
  TelemetryData,
} from '@/data/studioData';
import {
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
  onLoadProgress?: (progress: number, ready: boolean) => void;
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
    keyIntensity: 2.9,
    rimColor: '#7CB5F2',
    rimIntensity: 2.5,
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
    keyIntensity: 3.4,
    rimColor: '#D64545',
    rimIntensity: 2.05,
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
    keyIntensity: 3.05,
    rimColor: '#4EB1D6',
    rimIntensity: 2.75,
    fillColor: '#1C3047',
    fillIntensity: 1.15,
    accentColor: '#5CC6E8',
    particleColor: '#BFE4F5',
    gridLine: '#1F415E',
    gridAccent: '#5CC6E8',
  },
};

const CAMERA_WAYPOINTS: {
  p: number;
  pos: THREE.Vector3;
  look: THREE.Vector3;
}[] = [
  { p: 0.0, pos: new THREE.Vector3(-1.42, 1.4, 7.2), look: new THREE.Vector3(-1.18, -0.02, 0) },
  { p: 0.25, pos: new THREE.Vector3(3.15, 2.35, 6.95), look: new THREE.Vector3(0.35, -0.22, 0) },
  { p: 0.52, pos: new THREE.Vector3(-1.75, 0.55, 4.95), look: new THREE.Vector3(-1.18, 0.02, 0) },
  { p: 0.76, pos: new THREE.Vector3(2.65, 3.65, 5.6), look: new THREE.Vector3(0.25, -0.12, 0) },
  { p: 1.0, pos: new THREE.Vector3(0.0, 1.15, 8.5), look: new THREE.Vector3(0.0, -0.2, 0) },
];

const MANUAL_CAMERAS: Record<Exclude<CameraPreset, 'auto'>, { pos: THREE.Vector3; look: THREE.Vector3 }> = {
  hero: { pos: new THREE.Vector3(-1.42, 1.4, 7.2), look: new THREE.Vector3(-1.18, -0.02, 0) },
  core: { pos: new THREE.Vector3(-0.7, 0.35, 3.15), look: new THREE.Vector3(-0.55, 0.0, 0) },
  gimbal: { pos: new THREE.Vector3(4.35, 1.15, 4.15), look: new THREE.Vector3(0.0, 0.0, 0) },
  top: { pos: new THREE.Vector3(-0.6, 6.8, 2.35), look: new THREE.Vector3(-0.4, 0.0, 0) },
};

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
  isEmissive: boolean;
}

interface ExplodePart {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  offsetDir: THREE.Vector3;
}

export function OrreryStage({ settings, onTelemetry, onLoadProgress }: OrreryStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef<SceneSettings>(settings);
  const onTelemetryRef = useRef(onTelemetry);
  const onLoadProgressRef = useRef(onLoadProgress);
  const [webglFailed, setWebglFailed] = useState(false);

  settingsRef.current = settings;
  onTelemetryRef.current = onTelemetry;
  onLoadProgressRef.current = onLoadProgress;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      onLoadProgressRef.current?.(100, true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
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
    scene.fog = new THREE.FogExp2(initialLight.fog, 0.04);

    const envTexture = createProceduralEnvironment(renderer);
    scene.environment = envTexture;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.copy(CAMERA_WAYPOINTS[0].pos);

    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.34,
      0.42,
      0.86
    );
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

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
      opacity: 0.44,
    });
    const matClay = createClayMaterial();
    const matThermalLow = createThermalMaterial(-0.2);
    const matThermalMid = createThermalMaterial(0.06);
    const matThermalHigh = createThermalMaterial(0.34);
    const matCorePlasma = createCorePlasmaMaterial();
    const matCorona = createCoronaShellMaterial();

    const coronaMesh = new THREE.Mesh(new THREE.SphereGeometry(0.92, 36, 36), matCorona);
    scene.add(coronaMesh);

    const modelPivot = new THREE.Group();
    scene.add(modelPivot);

    let outerGimbal: THREE.Object3D | null = null;
    const outerBaseQuat = new THREE.Quaternion();
    const spinYQuat = new THREE.Quaternion();
    let midGimbal: THREE.Object3D | null = null;
    let innerGimbal: THREE.Object3D | null = null;
    let turbineShroud: THREE.Object3D | null = null;
    let armorLattice: THREE.Object3D | null = null;
    let energyLattice: THREE.Object3D | null = null;
    let droneGroup: THREE.Object3D | null = null;

    const explodeParts: ExplodePart[] = [];
    const droneScaleParts: { obj: THREE.Object3D; basePos: THREE.Vector3 }[] = [];
    const swappables: SwappableMesh[] = [];
    const emissiveMats: THREE.MeshStandardMaterial[] = [];

    const registerExplode = (obj: THREE.Object3D | null, dir: THREE.Vector3) => {
      if (!obj) return;
      explodeParts.push({
        obj,
        basePos: obj.position.clone(),
        offsetDir: dir.clone(),
      });
    };

    const loader = new GLTFLoader();
    loader.load(
      './models/helios_core.glb',
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        modelPivot.add(root);

        outerGimbal = root.getObjectByName('Gimbal_Outer_Group') ?? null;
        if (outerGimbal) outerBaseQuat.copy(outerGimbal.quaternion);
        midGimbal = root.getObjectByName('Gimbal_Mid_Group') ?? null;
        innerGimbal = root.getObjectByName('Gimbal_Inner_Group') ?? null;
        turbineShroud = root.getObjectByName('Core_TurbineShroud') ?? null;
        armorLattice = root.getObjectByName('Core_ArmorLattice') ?? null;
        energyLattice = root.getObjectByName('Core_EnergyLattice') ?? null;
        droneGroup = root.getObjectByName('Orbital_Drones') ?? null;

        // Register teardown disassembly offsets along true mechanical axes
        registerExplode(root.getObjectByName('PolarHub_Top') ?? null, new THREE.Vector3(0, 1.35, 0));
        registerExplode(root.getObjectByName('PolarHub_Bottom') ?? null, new THREE.Vector3(0, -1.35, 0));
        registerExplode(turbineShroud, new THREE.Vector3(0, 0.72, 0));
        registerExplode(armorLattice, new THREE.Vector3(0, -0.58, 0));
        registerExplode(innerGimbal, new THREE.Vector3(0, 0.0, 0.72));
        registerExplode(midGimbal, new THREE.Vector3(0.75, 0.0, 0));

        if (droneGroup) {
          droneGroup.children.forEach((child) => {
            droneScaleParts.push({ obj: child, basePos: child.position.clone() });
          });
        }

        root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;

          if (obj.name === 'Core_ReactorOrb') {
            obj.material = matCorePlasma;
            return;
          }

          let heatBias = 0.08;
          let isEmissive = false;
          if (origMat instanceof THREE.MeshStandardMaterial) {
            if (
              origMat.name.includes('AmberConduit') ||
              obj.name.includes('Conduit') ||
              obj.name.includes('Glow') ||
              obj.name.includes('Beacon') ||
              obj.name.includes('EnergyLattice') ||
              obj.name.includes('Thruster') ||
              obj.name.includes('Visor') ||
              obj.name.includes('CorePearl')
            ) {
              origMat.emissive.set('#E6A23C');
              origMat.emissiveIntensity = 1.9;
              if (!emissiveMats.includes(origMat)) emissiveMats.push(origMat);
              heatBias = 0.36;
              isEmissive = true;
            } else if (origMat.name.includes('MachinedBrass')) {
              origMat.metalness = 0.94;
              origMat.roughness = 0.22;
              heatBias = 0.22;
            } else if (origMat.name.includes('CarbonArmor') || obj.name.includes('Drone_Body')) {
              heatBias = -0.18;
            }
          }

          swappables.push({ mesh: obj, pbr: origMat, heatBias, isEmissive });
        });

        lastAppliedMode = '';
        onLoadProgressRef.current?.(100, true);
      },
      (evt) => {
        if (disposed) return;
        if (evt.total > 0) {
          onLoadProgressRef.current?.(Math.min(99, Math.round((evt.loaded / evt.total) * 100)), false);
        }
      },
      () => {
        if (!disposed) {
          setWebglFailed(true);
          onLoadProgressRef.current?.(100, true);
        }
      }
    );

    // Fine horizontal equatorial astrolabe reticle arc
    const arcGeo = new THREE.BufferGeometry();
    const arcPositions: number[] = [];
    const arcSegs = 96;
    let seed = 9012;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < arcSegs; i++) {
      if (i % 6 === 5 || i % 6 === 4) continue;
      const a0 = (i / arcSegs) * Math.PI * 2;
      const a1 = ((i + 0.9) / arcSegs) * Math.PI * 2;
      arcPositions.push(
        Math.cos(a0) * 3.16, 0, Math.sin(a0) * 3.16,
        Math.cos(a1) * 3.16, 0, Math.sin(a1) * 3.16
      );
    }
    arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcPositions, 3));
    const arcMat = new THREE.LineBasicMaterial({ color: '#E6A23C', transparent: true, opacity: 0.34 });
    const equatorialArc = new THREE.LineSegments(arcGeo, arcMat);
    scene.add(equatorialArc);

    const floorGeo = new THREE.PlaneGeometry(30, 30, 1, 1);
    const floorMat = createFloorGridMaterial();
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.95;
    scene.add(floorMesh);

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
    let smoothExplode = 0;

    const currentCamPos = CAMERA_WAYPOINTS[0].pos.clone();
    const currentCamLook = CAMERA_WAYPOINTS[0].look.clone();
    const desiredCamPos = new THREE.Vector3();
    const desiredCamLook = new THREE.Vector3();
    const rotAxisY = new THREE.Vector3(0, 1, 0);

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
        coronaMesh.visible = s.shaderMode === 'pbr' || s.shaderMode === 'thermal';
        bloomPass.enabled = s.shaderMode !== 'clay';
        bloomPass.strength = s.shaderMode === 'thermal' ? 0.28 : s.shaderMode === 'wireframe' ? 0.22 : 0.34;

        for (const item of swappables) {
          if (s.shaderMode === 'pbr') {
            item.mesh.material = item.pbr;
          } else if (s.shaderMode === 'wireframe') {
            item.mesh.material = item.isEmissive || item.heatBias > 0.15 ? matWirePrimary : matWireSecondary;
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
      matCorona.uniforms.uIntensity.value = 0.36 * s.coreEnergy + 0.14;
      matThermalLow.uniforms.uEnergy.value = s.coreEnergy;
      matThermalMid.uniforms.uEnergy.value = s.coreEnergy;
      matThermalHigh.uniforms.uEnergy.value = s.coreEnergy;
      for (const em of emissiveMats) {
        em.emissiveIntensity = 1.15 + s.coreEnergy * 0.72;
      }
      corePointLight.intensity = 5.0 * s.coreEnergy + 2.4;
    };

    const clock = new THREE.Clock();
    let animId = 0;
    let simTime = 0;
    let frameCount = 0;
    let telemetryElapsed = 0;
    let currentSpread = settingsRef.current.ringSpread;
    const tmpVec = new THREE.Vector3();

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

      currentSpread += (s.ringSpread - currentSpread) * Math.min(1, dt * 6);
      modelPivot.scale.setScalar(0.92 + (currentSpread - 0.8) * 0.16);

      // Smooth exploded teardown assembly separation
      smoothExplode += (s.explodeFactor - smoothExplode) * Math.min(1, dt * 7);
      for (let i = 0; i < explodeParts.length; i++) {
        const part = explodeParts[i];
        tmpVec.copy(part.basePos).addScaledVector(part.offsetDir, smoothExplode);
        part.obj.position.copy(tmpVec);
      }
      for (let i = 0; i < droneScaleParts.length; i++) {
        const d = droneScaleParts[i];
        d.obj.position.copy(d.basePos).multiplyScalar(1 + smoothExplode * 0.42);
      }
      armorLattice?.scale.setScalar(1 + smoothExplode * 0.34);

      if (s.autoRotate && !reduced) {
        if (outerGimbal) {
          spinYQuat.setFromAxisAngle(rotAxisY, simTime * 0.16);
          outerGimbal.quaternion.multiplyQuaternions(spinYQuat, outerBaseQuat);
        }
        if (midGimbal) midGimbal.rotation.x = 0.9 + simTime * 0.34;
        if (innerGimbal) innerGimbal.rotation.z = -0.84 + simTime * 0.52;
        if (turbineShroud) turbineShroud.rotation.y = -simTime * 0.22;
        if (armorLattice) armorLattice.rotation.y = simTime * 0.1;
        if (energyLattice) energyLattice.rotation.y = -simTime * 0.15;
        if (droneGroup) droneGroup.rotation.y = simTime * 0.09;
        equatorialArc.rotation.y = -simTime * 0.05;
        particles.rotation.y = simTime * 0.018;
      }

      // Choose scroll choreography OR user-selected manual camera preset
      const isMobile = window.innerWidth < 1024;
      if (s.cameraPreset === 'auto') {
        smoothScroll += (scrollProgress - smoothScroll) * (reduced ? 1 : Math.min(1, dt * 8.5));
        sampleWaypoints(smoothScroll, desiredCamPos, desiredCamLook);
      } else {
        const preset = MANUAL_CAMERAS[s.cameraPreset];
        desiredCamPos.copy(preset.pos);
        desiredCamLook.copy(preset.look);
      }

      if (isMobile) {
        desiredCamPos.x *= 0.2;
        desiredCamLook.x = 0;
        desiredCamPos.z += 2.2;
      }

      dragYaw += (targetDragYaw - dragYaw) * Math.min(1, dt * 8);
      dragPitch += (targetDragPitch - dragPitch) * Math.min(1, dt * 8);
      if (!isDragging && !reduced) {
        targetDragYaw *= 1 - Math.min(0.4, dt * 0.16);
      }

      desiredCamPos.applyAxisAngle(rotAxisY, dragYaw);
      desiredCamPos.x += reduced ? 0 : targetParallaxX * 0.32;
      desiredCamPos.y += (reduced ? 0 : -targetParallaxY * 0.2) + dragPitch * 2.1;

      const camBlend = s.cameraPreset === 'auto' ? Math.min(1, dt * 10) : Math.min(1, dt * 5.2);
      currentCamPos.lerp(desiredCamPos, reduced ? 1 : camBlend);
      currentCamLook.lerp(desiredCamLook, reduced ? 1 : camBlend);

      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);

      composer.render();

      frameCount += 1;
      telemetryElapsed += dt;
      if (telemetryElapsed >= 0.45) {
        const fps = Math.max(1, Math.round(frameCount / telemetryElapsed));
        onTelemetryRef.current({
          fps,
          frameMs: Number((1000 / fps).toFixed(1)),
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
      disposed = true;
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
      envTexture.dispose();
      matWirePrimary.dispose();
      matWireSecondary.dispose();
      matClay.dispose();
      matThermalLow.dispose();
      matThermalMid.dispose();
      matThermalHigh.dispose();
      matCorePlasma.dispose();
      matCorona.dispose();
      floorMat.dispose();
      arcMat.dispose();
      pMat.dispose();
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
      aria-label="Interactive Blender 3D Helios-9 core — drag background to orbit"
      className="fixed inset-0 z-0 cursor-grab active:cursor-grabbing"
    />
  );
}
