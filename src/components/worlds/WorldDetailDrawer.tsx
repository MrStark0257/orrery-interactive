import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Layers, X } from 'lucide-react';
import type { LightingPreset, ShaderMode, WorldItem } from '@/data/studioData';
import { WorldArtworkCanvas } from './WorldArtworkCanvas';
import { Button } from '@/components/ui/button';
import { sfx } from '@/lib/sfx';

interface WorldDetailDrawerProps {
  world: WorldItem | null;
  onClose: () => void;
  onApplyPreset: (mode: ShaderMode, lighting: LightingPreset) => void;
}

export function WorldDetailDrawer({
  world,
  onClose,
  onApplyPreset,
}: WorldDetailDrawerProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!world) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [world, onClose]);

  return (
    <AnimatePresence>
      {world && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="world-drawer-title"
          data-no-orbit
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 bg-[#050811]/72 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Slide-over drawer panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 310, damping: 32, mass: 0.9 }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-[#26334D] bg-[#0F1728]/96 shadow-2xl backdrop-blur-2xl"
          >
            <div className="relative h-64 w-full shrink-0 overflow-hidden border-b border-[#26334D]">
              <WorldArtworkCanvas worldKey={world.imageKey} className="h-full w-full" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F1728] via-[#0F1728]/25 to-transparent" />
              <Button
                ref={closeRef}
                variant="secondary"
                size="icon"
                aria-label="Close world briefing"
                onClick={onClose}
                className="absolute right-4 top-4 bg-[#0D1321]/80"
              >
                <X className="h-4 w-4" />
              </Button>
              <div className="absolute bottom-5 left-6 right-6">
                <p className="text-xs font-medium text-[#E6A23C]">
                  {world.genre} · {world.targetYear}
                </p>
                <h3
                  id="world-drawer-title"
                  className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#F0F4F8]"
                >
                  {world.title}
                </h3>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-7 p-6 sm:p-8">
              <div>
                <p className="text-sm leading-relaxed text-[#CBD5E1]">{world.narrative}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full border border-[#E6A23C]/40 bg-[#E6A23C]/12 px-3 py-1 text-xs font-medium text-[#F5C678]">
                    {world.status}
                  </span>
                  {world.platforms.map((platform) => (
                    <span
                      key={platform}
                      className="rounded-full border border-[#26334D] bg-[#151E30] px-3 py-1 text-xs text-[#94A3B8]"
                    >
                      {platform}
                    </span>
                  ))}
                </div>
              </div>

              {/* Technical metrics */}
              <div className="grid grid-cols-3 gap-3 border-y border-[#26334D] py-5">
                {world.metrics.map((metric) => (
                  <div key={metric.label}>
                    <div className="font-mono text-base font-medium text-[#F0F4F8]">
                      {metric.value}
                    </div>
                    <div className="mt-1 text-xs text-[#94A3B8]">{metric.label}</div>
                  </div>
                ))}
              </div>

              {/* Engineering highlights */}
              <div>
                <h4 className="text-sm font-semibold text-[#F0F4F8]">
                  Engine implementation
                </h4>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#94A3B8]">
                  {world.technicalHighlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E6A23C]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Live stage preview sync */}
              <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-[#26334D] pt-6">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    sfx.play('switch');
                    onApplyPreset(world.recommendedShader, world.recommendedLighting);
                    onClose();
                    document.getElementById('engine')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <Layers className="h-4 w-4" />
                  Load {world.recommendedShader.toUpperCase()} look in Engine Lab
                </Button>
                <Button variant="ghost" size="md" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
