import { motion } from 'motion/react';
import { Move3d } from 'lucide-react';
import type { ShaderMode } from '@/data/studioData';
import { Button } from '@/components/ui/button';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/utils';

interface HeroSectionProps {
  shaderMode: ShaderMode;
  onShaderChange: (mode: ShaderMode) => void;
}

const SHADER_OPTIONS: { id: ShaderMode; label: string }[] = [
  { id: 'pbr', label: 'Lit PBR' },
  { id: 'wireframe', label: 'Wireframe' },
  { id: 'clay', label: 'Clay' },
  { id: 'thermal', label: 'Thermal' },
];

export function HeroSection({ shaderMode, onShaderChange }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative flex min-h-screen flex-col justify-between px-5 pb-10 pt-28 sm:px-8"
    >
      {/* Subtle left scrim solely to guarantee effortless text contrast over the 3D scene */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-full bg-gradient-to-r from-[#0D1321]/82 via-[#0D1321]/34 to-transparent lg:w-3/5"
      />

      <div className="mx-auto flex w-full max-w-7xl flex-1 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.19, 1, 0.22, 1] }}
          className="max-w-xl"
        >
          <p className="text-sm font-medium text-[#E6A23C]">
            Orrery Interactive · Helios-9 engine
          </p>

          <h1 className="mt-4 font-display text-[clamp(2.85rem,6vw,5.25rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-[#F0F4F8]">
            Real-time worlds built from the metal up.
          </h1>

          <p className="mt-6 max-w-[50ch] text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
            An independent game studio engineering tactile 3D worlds and deterministic
            rendering tools. Drag the background to orbit the live Helios-9 core or switch
            its diagnostic shader below.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3" data-no-orbit>
            <Button asChild size="lg" variant="primary">
              <a href="#worlds">Explore worlds</a>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <a href="#engine">Open Shader Lab</a>
            </Button>
          </div>
        </motion.div>
      </div>

      {/* Bottom stage bar: subtle orbit cue + live shader mode dock */}
      <div className="mx-auto mt-10 flex w-full max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
          <Move3d className="h-3.5 w-3.5 text-[#E6A23C]" aria-hidden="true" />
          <span>Drag stage to orbit · Scroll to inspect architecture</span>
        </div>

        <div
          data-no-orbit
          role="group"
          aria-label="Live shader inspection mode"
          className="machined-surface inline-flex flex-wrap items-center gap-1 rounded-full p-1"
        >
          {SHADER_OPTIONS.map((opt) => {
            const active = shaderMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  sfx.play('switch');
                  onShaderChange(opt.id);
                }}
                className={cn(
                  'press-feedback relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150',
                  active ? 'text-[#0D1321]' : 'text-[#CBD5E1] hover:text-[#F0F4F8]'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="hero-shader-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#E6A23C]"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
