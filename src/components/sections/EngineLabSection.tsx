import { motion } from 'motion/react';
import { Download, Pause, Play, RotateCcw } from 'lucide-react';
import type {
  CameraPreset,
  LightingPreset,
  SceneSettings,
  ShaderMode,
  TelemetryData,
} from '@/data/studioData';
import { Button } from '@/components/ui/button';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/utils';

interface EngineLabSectionProps {
  settings: SceneSettings;
  telemetry: TelemetryData;
  onChange: (patch: Partial<SceneSettings>) => void;
  onReset: () => void;
}

const SHADERS: { id: ShaderMode; name: string; detail: string }[] = [
  { id: 'pbr', name: 'Lit PBR', detail: 'Blender Principled BSDF + bloom' },
  { id: 'wireframe', name: 'Wireframe', detail: 'Exported mesh edge topology' },
  { id: 'clay', name: 'Clay sculpt', detail: 'Cavity & chamfer inspection' },
  { id: 'thermal', name: 'Thermal', detail: 'Infrared Fresnel heat map' },
];

const PRESETS: { id: LightingPreset; label: string; swatch: string }[] = [
  { id: 'twilight', label: 'Twilight', swatch: '#7CB5F2' },
  { id: 'eclipse', label: 'Eclipse', swatch: '#D64545' },
  { id: 'cryo', label: 'Cryo', swatch: '#5CC6E8' },
];

const CAMERAS: { id: CameraPreset; label: string }[] = [
  { id: 'auto', label: 'Scroll path' },
  { id: 'core', label: 'Core close-up' },
  { id: 'gimbal', label: 'Gimbal profile' },
  { id: 'top', label: 'Top view' },
];

export function EngineLabSection({
  settings,
  telemetry,
  onChange,
  onReset,
}: EngineLabSectionProps) {
  return (
    <section
      id="engine"
      className="relative flex min-h-[88vh] items-center px-5 py-28 sm:px-8"
    >
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-12">
        <div
          data-no-orbit
          data-aos="fade-up"
          className="machined-surface rounded-3xl p-6 sm:p-8 lg:col-span-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#E6A23C]">Helios-9 viewport lab</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F0F4F8] sm:text-4xl">
                Inspect the Blender rig live.
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                sfx.play('switch');
                onReset();
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
            Switch shaders, focus camera angles, or pull the exploded teardown slider to inspect
            every hinged gimbal collar, turbine rail, and inner lattice inside the Blender 5.3
            assembly.
          </p>

          {/* Shader mode selector */}
          <div className="mt-6">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#CBD5E1]">Diagnostic shader</label>
              <span className="font-mono text-[10px] text-[#64748B]">Keys 1–4</span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {SHADERS.map((s) => {
                const active = settings.shaderMode === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      sfx.play('switch');
                      onChange({ shaderMode: s.id });
                    }}
                    className={cn(
                      'press-feedback relative rounded-xl border px-3.5 py-3 text-left transition-[border-color,background-color] duration-150',
                      active
                        ? 'border-[#E6A23C] bg-[#E6A23C]/12 text-[#F0F4F8]'
                        : 'border-[#26334D] bg-[#0F1728]/70 text-[#CBD5E1] hover:border-[#3A4F75]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="lab-shader-outline"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        className="pointer-events-none absolute inset-0 rounded-xl border border-[#E6A23C]"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{s.name}</span>
                      {s.id === 'thermal' && active && (
                        <span className="h-2 w-2 rounded-full bg-[#D64545]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-snug text-[#94A3B8]">{s.detail}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Camera focus shortcuts */}
          <div className="mt-5 border-t border-[#26334D] pt-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#CBD5E1]">Camera angle</span>
              <span className="font-mono text-[10px] text-[#64748B]">Key R resets</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {CAMERAS.map((c) => {
                const active = settings.cameraPreset === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      sfx.play('switch');
                      onChange({ cameraPreset: c.id });
                    }}
                    className={cn(
                      'press-feedback rounded-full border px-3 py-1.5 text-xs font-medium transition-[border-color,background-color,color] duration-150',
                      active
                        ? 'border-[#E6A23C]/75 bg-[#E6A23C]/14 text-[#F0F4F8]'
                        : 'border-[#26334D] bg-[#0F1728]/70 text-[#94A3B8] hover:text-[#F0F4F8]'
                    )}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lighting preset & motion toggle */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#26334D] pt-5">
            <div>
              <span className="block text-xs font-medium text-[#CBD5E1]">Lighting rig</span>
              <div className="mt-2 flex items-center gap-2">
                {PRESETS.map((p) => {
                  const active = settings.lightingPreset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        sfx.play('switch');
                        onChange({ lightingPreset: p.id });
                      }}
                      className={cn(
                        'press-feedback inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-[border-color,background-color,color] duration-150',
                        active
                          ? 'border-[#E6A23C]/70 bg-[#E6A23C]/14 text-[#F0F4F8]'
                          : 'border-[#26334D] bg-[#0F1728]/70 text-[#94A3B8] hover:text-[#F0F4F8]'
                      )}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: p.swatch }}
                        aria-hidden="true"
                      />
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              aria-pressed={!settings.autoRotate}
              onClick={() => {
                sfx.play('switch');
                onChange({ autoRotate: !settings.autoRotate });
              }}
              className="mt-2 sm:mt-0"
            >
              {settings.autoRotate ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause orbit
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Resume orbit
                </>
              )}
            </Button>
          </div>

          {/* Sliders including exploded CAD teardown */}
          <div className="mt-5 grid gap-5 border-t border-[#26334D] pt-5 sm:grid-cols-3">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="core-energy-slider" className="font-medium text-[#CBD5E1]">
                  Core energy
                </label>
                <span className="font-mono text-[#E6A23C]">
                  {settings.coreEnergy.toFixed(2)}×
                </span>
              </div>
              <input
                id="core-energy-slider"
                type="range"
                min="0.3"
                max="1.8"
                step="0.05"
                value={settings.coreEnergy}
                onChange={(e) => onChange({ coreEnergy: parseFloat(e.target.value) })}
                className="brass-slider mt-3"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="ring-spread-slider" className="font-medium text-[#CBD5E1]">
                  Rig scale
                </label>
                <span className="font-mono text-[#E6A23C]">
                  {settings.ringSpread.toFixed(2)}×
                </span>
              </div>
              <input
                id="ring-spread-slider"
                type="range"
                min="0.8"
                max="1.45"
                step="0.02"
                value={settings.ringSpread}
                onChange={(e) => onChange({ ringSpread: parseFloat(e.target.value) })}
                className="brass-slider mt-3"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="explode-slider" className="font-medium text-[#CBD5E1]">
                  Teardown
                </label>
                <span className="font-mono text-[#E6A23C]">
                  {Math.round(settings.explodeFactor * 100)}%
                </span>
              </div>
              <input
                id="explode-slider"
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={settings.explodeFactor}
                onChange={(e) => onChange({ explodeFactor: parseFloat(e.target.value) })}
                className="brass-slider mt-3"
              />
            </div>
          </div>

          {/* Authentic live WebGL telemetry readout */}
          <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-[#26334D] bg-[#0B111E]/85 p-4 sm:grid-cols-4">
            <div>
              <div className="text-[11px] text-[#94A3B8]">Frame rate</div>
              <div className="mt-0.5 font-mono text-base font-medium text-[#F0F4F8]">
                {telemetry.fps} fps
              </div>
              <div className="font-mono text-[10px] text-[#64748B]">
                {telemetry.frameMs.toFixed(1)} ms
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#94A3B8]">Triangles</div>
              <div className="mt-0.5 font-mono text-base font-medium text-[#F0F4F8]">
                {telemetry.triangles.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#94A3B8]">Draw calls</div>
              <div className="mt-0.5 font-mono text-base font-medium text-[#F0F4F8]">
                {telemetry.drawCalls}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#94A3B8]">Geometries</div>
              <div className="mt-0.5 font-mono text-base font-medium text-[#F0F4F8]">
                {telemetry.geometries}
              </div>
            </div>
          </div>

          {/* Blender asset source bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#26334D]/80 bg-[#0D1424]/70 px-4 py-2.5 text-xs">
            <span className="text-[#94A3B8]">
              Asset: <strong className="font-medium text-[#F0F4F8]">helios_core.glb</strong> · Blender 5.3 Mk II · 947 KB
            </span>
            <a
              href="./models/helios_core.glb"
              download="helios_core.glb"
              className="inline-flex items-center gap-1.5 font-medium text-[#E6A23C] transition-colors hover:text-[#F4BE6A]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download GLB
            </a>
          </div>
        </div>

        <div className="hidden lg:col-span-6 lg:block" aria-hidden="true" />
      </div>
    </section>
  );
}
