import { Cpu, Gauge, Layers, Radio } from 'lucide-react';
import { SPEC_ITEMS } from '@/data/studioData';
import { SpotlightPanel } from '@/components/ui/spotlight-panel';

const ICONS = {
  'render-pipeline': Layers,
  'shader-lab': Gauge,
  physics: Cpu,
  audio: Radio,
} as const;

export function SpecsSection() {
  return (
    <section id="specs" className="relative px-5 py-28 sm:px-8 lg:py-32">
      <div className="mx-auto max-w-7xl">
        <div
          className="max-w-2xl rounded-3xl bg-gradient-to-br from-[#0C1220]/72 via-[#0C1220]/45 to-transparent p-1"
          data-aos="fade-up"
        >
          <p className="text-sm font-medium text-[#E6A23C]">Architecture &amp; budgets</p>
          <h2 className="mt-3 font-display text-[clamp(2.1rem,4vw,3.4rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F0F4F8]">
            Engineered to hold frame pacing under heavy fire.
          </h2>
        </div>

        {/* Quiet structural pipeline strip */}
        <div
          data-aos="fade-up"
          className="machined-surface mt-10 grid grid-cols-2 divide-y divide-[#26334D] overflow-hidden rounded-2xl sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          {[
            { k: 'Source authoring', v: 'Blender 5.3' },
            { k: 'Runtime mesh format', v: 'glTF 2.0 (GLB)' },
            { k: 'Tone mapping & glow', v: 'ACES + Bloom' },
            { k: 'Viewport inspection', v: '4 GLSL modes' },
          ].map((item) => (
            <div key={item.k} className="px-5 py-4">
              <div className="text-[11px] text-[#94A3B8]">{item.k}</div>
              <div className="mt-1 font-mono text-sm font-medium text-[#F0F4F8]">{item.v}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-12" data-no-orbit>
          {SPEC_ITEMS.map((item, idx) => {
            const Icon = ICONS[item.id as keyof typeof ICONS] ?? Layers;
            return (
              <SpotlightPanel
                key={item.id}
                className={`${item.span} p-7 sm:p-8`}
              >
                <div
                  data-aos="fade-up"
                  data-aos-delay={idx * 70}
                  className="flex h-full flex-col justify-between gap-8"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#2D3E5E] bg-[#0D1321]/80 text-[#E6A23C]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-2xl font-medium text-[#F0F4F8]">
                          {item.statValue}
                        </div>
                        <div className="text-xs text-[#94A3B8]">{item.statLabel}</div>
                      </div>
                    </div>

                    <p className="mt-6 text-xs font-medium text-[#E6A23C]">{item.title}</p>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[#F0F4F8]">
                      {item.headline}
                    </h3>
                    <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-[#94A3B8]">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-[#26334D] pt-5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#26334D] bg-[#0D1321]/70 px-3 py-1 font-mono text-[11px] text-[#CBD5E1]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </SpotlightPanel>
            );
          })}
        </div>
      </div>
    </section>
  );
}
