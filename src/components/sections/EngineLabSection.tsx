import { motion } from 'motion/react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type {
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
  { id: 'pbr', name: 'Lit PBR', detail: 'Brushed brass + PMREM studio reflections' },
  { id: 'wireframe', name: 'Wireframe', detail: 'Live edge density & topology mesh' },
  { id: 'clay', name: 'Clay sculpt', detail: 'Cavity & normal readability pass' },
  { id: 'thermal', name: 'Thermal', detail: 'Infrared Fresnel heat signature shader' },
];

const PRESETS: { id: LightingPreset; label: string; swatch: string }[] = [
  { id: 'twilight', label: 'Twilight', swatch: '#7CB5F2' },
  { id: 'eclipse', label: 'Eclipse', swatch: '#D64545' },
  { id: 'cryo', label: 'Cryo', swatch: '#5CC6E8' },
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
        {/* Left console leaves right viewport clear for close-up 3D core inspection */}
        <div
          data-no-orbit
          data-aos="fade-up"
          className="machined-surface rounded-3xl p-6 sm:p-8 lg:col-span-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#E6A23C]">Helios-9 viewport lab</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F0F4F8] sm:text-4xl">
                Inspect the live render pipeline.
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
            Adjust diagnostic shaders, studio lighting rigs, core energy, and gimbal ring
            clearance directly on the active WebGL scene beside this console.
          </p>

          {/* Shader mode selector */}
          <div className="mt-7">
            <label className="text-xs font-medium text-[#CBD5E1]">Diagnostic shader</label>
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

          {/* Lighting preset & motion toggle */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#26334D] pt-6">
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
              className="mt-5 sm:mt-0"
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

          {/* Sliders */}
          <div className="mt-6 grid gap-5 border-t border-[#26334D] pt-6 sm:grid-cols-2">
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
                  Gimbal clearance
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
          </div>

          {/* Authentic live WebGL telemetry readout */}
          <div className="mt-7 grid grid-cols-2 gap-4 rounded-2xl border border-[#26334D] bg-[#0B111E]/80 p-4 sm:grid-cols-4">
            <div>
              <div className="text-[11px] text-[#94A3B8]">Frame rate</div>
              <div className="mt-0.5 font-mono text-base font-medium text-[#F0F4F8]">
                {telemetry.fps} fps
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
        </div>

        {/* Deliberately empty column so the close-up 3D core shines unblocked */}
        <div className="hidden lg:col-span-6 lg:block" aria-hidden="true" />
      </div>
    </section>
  );
}
