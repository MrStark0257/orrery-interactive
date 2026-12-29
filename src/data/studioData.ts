export type ShaderMode = 'pbr' | 'wireframe' | 'clay' | 'thermal';

export type LightingPreset = 'twilight' | 'eclipse' | 'cryo';

export type CameraPreset = 'auto' | 'hero' | 'core' | 'gimbal' | 'top';

export interface SceneSettings {
  shaderMode: ShaderMode;
  lightingPreset: LightingPreset;
  cameraPreset: CameraPreset;
  autoRotate: boolean;
  coreEnergy: number; // 0.3 to 1.8
  ringSpread: number; // 0.8 to 1.5
  explodeFactor: number; // 0 to 1 (teardown inspection)
}

export interface TelemetryData {
  fps: number;
  frameMs: number;
  triangles: number;
  drawCalls: number;
  geometries: number;
}

export interface WorldItem {
  id: string;
  title: string;
  genre: string;
  status: 'In production' | 'Vertical slice' | 'Concept build';
  targetYear: string;
  summary: string;
  narrative: string;
  platforms: string[];
  imageKey: 'cinderfall' | 'meridian-reach' | 'ironwake';
  metrics: { label: string; value: string }[];
  technicalHighlights: string[];
  recommendedShader: ShaderMode;
  recommendedLighting: LightingPreset;
}

export const WORLD_ITEMS: WorldItem[] = [
  {
    id: 'cinderfall',
    title: 'Cinderfall',
    genre: 'Tactical action RPG',
    status: 'In production',
    targetYear: '2027',
    summary:
      'Industrial siegecraft carved into basalt cliffs where shifting foundry heat reshapes every arena mid-match.',
    narrative:
      'Players command salvage rigs across six vertical smelter bastions suspended above cooled obsidian. Every vent breach re-routes visibility, alters ballistic heat signatures, and exposes lower maintenance corridors in real time.',
    platforms: ['PC', 'PlayStation 5', 'Xbox Series X'],
    imageKey: 'cinderfall',
    metrics: [
      { label: 'Target frame rate', value: '60 fps / 4K' },
      { label: 'Active destructible rigs', value: '128' },
      { label: 'Lighting pass', value: 'Clustered PBR' },
    ],
    technicalHighlights: [
      'Volumetric ash advection tied directly to foundry vent pressure states',
      'Continuous GPU mesh-LOD streaming across 1.8 km vertical cliffside vistas',
      'Material response transitions between quenched slate, wet soot, and heated brass',
    ],
    recommendedShader: 'thermal',
    recommendedLighting: 'eclipse',
  },
  {
    id: 'meridian-reach',
    title: 'Meridian Reach',
    genre: 'Open-sky exploration',
    status: 'Vertical slice',
    targetYear: '2027',
    summary:
      'Charting derelict orbital observatories above alpine cloud decks with tactile brass clockwork traversal.',
    narrative:
      'Set across high-altitude transit rings abandoned mid-calibration, Meridian Reach trades combat clutter for atmospheric engineering puzzles. Align gigantic gimbal mirrors to thaw frozen locks and unlock silent upper vaults.',
    platforms: ['PC', 'PlayStation 5'],
    imageKey: 'meridian-reach',
    metrics: [
      { label: 'Cloud deck draw distance', value: '24 km' },
      { label: 'Ray-marched strata layers', value: '64' },
      { label: 'Load transition', value: 'Seamless' },
    ],
    technicalHighlights: [
      'Custom atmospheric scattering tuned specifically for blue-hour twilight contrast',
      'Physical gear-train solver driving every rotating ring and counterweight on screen',
      'Spatial wind occlusion computed from real-time silhouette depth maps',
    ],
    recommendedShader: 'pbr',
    recommendedLighting: 'twilight',
  },
  {
    id: 'ironwake',
    title: 'Ironwake',
    genre: 'Co-op deep-sea survival',
    status: 'Concept build',
    targetYear: '2028',
    summary:
      'Keep a pressurized basalt research rig afloat while storm swells and abyssal pressure buckle the hull.',
    narrative:
      'Four engineers share one cramped hull above a trench floor. Power allocation decides whether hull integrity sensors, exterior floodlights, or ballast pumps survive the next storm surge.',
    platforms: ['PC', 'Xbox Series X'],
    imageKey: 'ironwake',
    metrics: [
      { label: 'Ocean FFT grid', value: '512 × 512' },
      { label: 'Interior acoustic nodes', value: '360' },
      { label: 'Dynamic wetness mask', value: 'Per-pixel' },
    ],
    technicalHighlights: [
      'Dual-spectrum FFT ocean surface synced identically across client physics hulls',
      'Subsurface foam scattering and floodlight beam refraction through sea spray',
      'Real-time bulkhead condensation and pressure-driven metal creak synthesis',
    ],
    recommendedShader: 'wireframe',
    recommendedLighting: 'cryo',
  },
];

export interface SpecItem {
  id: string;
  title: string;
  headline: string;
  description: string;
  span: string;
  tags: string[];
  statValue: string;
  statLabel: string;
}

export const SPEC_ITEMS: SpecItem[] = [
  {
    id: 'render-pipeline',
    title: 'Helios-9 render graph',
    headline: 'Transient frame-memory scheduling with zero stall spikes',
    description:
      'Every pass—shadow cascades, volumetric fog, brass anisotropy, and post-exposure—shares a compiled dependency graph that aliases GPU memory across passes automatically.',
    span: 'lg:col-span-7',
    tags: ['Vulkan 1.3', 'DirectX 12', 'Metal 3'],
    statValue: '1.4 ms',
    statLabel: 'Average shadow + GI budget',
  },
  {
    id: 'shader-lab',
    title: 'Live material authoring',
    headline: 'One source graph, four diagnostic views',
    description:
      'Technical artists switch instantly between PBR output, wireframe topology, cavity clay, and thermal heat maps without recompiling level geometry.',
    span: 'lg:col-span-5',
    tags: ['WGSL', 'GLSL', 'HLSL'],
    statValue: '0.8 s',
    statLabel: 'Hot-reload turnaround',
  },
  {
    id: 'physics',
    title: 'Deterministic rigid & gear solver',
    headline: 'Clockwork precision across networked clients',
    description:
      'Fixed-timestep constraint solving ensures articulated astrolabe rings, destructible bridge struts, and crane cables stay synchronized under packet jitter.',
    span: 'lg:col-span-5',
    tags: ['120 Hz step', 'SIMD math', 'Rollback ready'],
    statValue: '0.2 ms',
    statLabel: 'Per-tick simulation ceiling',
  },
  {
    id: 'audio',
    title: 'Acoustic ray propagation',
    headline: 'Sound shapes follow the geometry you see',
    description:
      'Concave steel shafts ring with realistic tail decay, while closed bulkhead doors muffle storm swells cleanly without manually hand-placed reverb zones.',
    span: 'lg:col-span-7',
    tags: ['Binaural HRTF', 'Occlusion grid', 'Procedural metal'],
    statValue: '360°',
    statLabel: 'Real-time impulse updates',
  },
];

export interface RoadmapMilestone {
  step: string;
  quarter: string;
  title: string;
  detail: string;
  state: 'Complete' | 'Active' | 'Scheduled';
}

export const ROADMAP_MILESTONES: RoadmapMilestone[] = [
  {
    step: '01',
    quarter: 'Q4 2026',
    title: 'Helios-9 core shader lock',
    detail:
      'Diagnostic viewport shaders, procedural studio reflections, and deterministic rigid-ring solver reached internal milestone approval.',
    state: 'Complete',
  },
  {
    step: '02',
    quarter: 'Q1 2027',
    title: 'Cinderfall closed technical test',
    detail:
      'Invite-only playtest across 1,200 PC testers focused on thermal visibility mechanics, frame pacing, and Vulkan driver stability.',
    state: 'Active',
  },
  {
    step: '03',
    quarter: 'Q3 2027',
    title: 'Meridian Reach public vertical slice',
    detail:
      'Downloadable observatory showcase chapter highlighting atmospheric twilight scattering and full physical gear traversal.',
    state: 'Scheduled',
  },
  {
    step: '04',
    quarter: 'Q2 2028',
    title: 'Ironwake prototype & SDK preview',
    detail:
      'Early co-op ocean rig stress test alongside external technical documentation for partner studios adopting Helios-9.',
    state: 'Scheduled',
  },
];
