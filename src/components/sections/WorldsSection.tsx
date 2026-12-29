import { useState, type MouseEvent, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { WORLD_ITEMS, type WorldItem } from '@/data/studioData';
import { WorldArtworkCanvas } from '@/components/worlds/WorldArtworkCanvas';
import { sfx } from '@/lib/sfx';

interface WorldsSectionProps {
  onSelectWorld: (world: WorldItem) => void;
}

function TiltWorldButton({
  children,
  className,
  onClick,
  aosDelay,
}: {
  children: ReactNode;
  className: string;
  onClick: () => void;
  aosDelay?: number;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 4.5, ry: nx * 5.2 });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      data-aos="fade-up"
      data-aos-delay={aosDelay}
      style={{
        transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
      className={className}
    >
      {children}
    </button>
  );
}

export function WorldsSection({ onSelectWorld }: WorldsSectionProps) {
  const [featured, ...secondary] = WORLD_ITEMS;

  const openWorld = (world: WorldItem) => {
    sfx.play('open');
    onSelectWorld(world);
  };

  return (
    <section
      id="worlds"
      className="relative px-5 py-28 sm:px-8 lg:py-36"
    >
      <div className="mx-auto max-w-7xl">
        <div
          className="max-w-2xl rounded-3xl bg-gradient-to-br from-[#0C1220]/70 via-[#0C1220]/45 to-transparent p-1"
          data-aos="fade-up"
        >
          <p className="text-sm font-medium text-[#E6A23C]">Flagship slate</p>
          <h2 className="mt-3 font-display text-[clamp(2.1rem,4vw,3.5rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F0F4F8]">
            Three worlds sharing one unified lighting core.
          </h2>
          <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-[#CBD5E1]">
            Every title is authored directly inside the Helios-9 viewport so lighting,
            destruction heat, and atmospheric scattering stay physically coherent from concept
            slice to shipping build.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-12" data-no-orbit>
          <TiltWorldButton
            onClick={() => openWorld(featured)}
            className="machined-plate group relative flex min-h-[430px] flex-col justify-end overflow-hidden rounded-3xl text-left transition-[border-color,transform] duration-200 hover:border-[#E6A23C]/55 lg:col-span-7"
          >
            <WorldArtworkCanvas
              worldKey={featured.imageKey}
              className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A101C] via-[#0A101C]/48 to-transparent" />

            <div className="relative z-10 p-7 sm:p-9">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="rounded-full border border-[#E6A23C]/45 bg-[#E6A23C]/16 px-3 py-1 font-medium text-[#F5C678]">
                  {featured.status}
                </span>
                <span className="text-[#CBD5E1]">
                  {featured.genre} · {featured.targetYear}
                </span>
              </div>
              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <h3 className="font-display text-3xl font-semibold tracking-tight text-[#F0F4F8] sm:text-4xl">
                    {featured.title}
                  </h3>
                  <p className="mt-2.5 max-w-[46ch] text-sm leading-relaxed text-[#CBD5E1]">
                    {featured.summary}
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F0F4F8]/20 bg-[#0D1321]/70 text-[#F0F4F8] transition-[background-color,color,border-color] duration-200 group-hover:border-[#E6A23C] group-hover:bg-[#E6A23C] group-hover:text-[#0D1321]">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </TiltWorldButton>

          <div className="grid gap-6 lg:col-span-5">
            {secondary.map((world, idx) => (
              <TiltWorldButton
                key={world.id}
                onClick={() => openWorld(world)}
                aosDelay={(idx + 1) * 90}
                className="machined-plate group relative flex min-h-[202px] flex-1 flex-col justify-end overflow-hidden rounded-3xl text-left transition-[border-color,transform] duration-200 hover:border-[#E6A23C]/55"
              >
                <WorldArtworkCanvas
                  worldKey={world.imageKey}
                  className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A101C] via-[#0A101C]/52 to-transparent" />

                <div className="relative z-10 p-6">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#CBD5E1]">
                    <span>{world.genre}</span>
                    <span className="font-mono text-[#E6A23C]">{world.targetYear}</span>
                  </div>
                  <div className="mt-2 flex items-end justify-between gap-3">
                    <div>
                      <h3 className="font-display text-2xl font-semibold tracking-tight text-[#F0F4F8]">
                        {world.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                        {world.summary}
                      </p>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F0F4F8]/20 bg-[#0D1321]/70 text-[#F0F4F8] transition-[background-color,color,border-color] duration-200 group-hover:border-[#E6A23C] group-hover:bg-[#E6A23C] group-hover:text-[#0D1321]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </TiltWorldButton>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
