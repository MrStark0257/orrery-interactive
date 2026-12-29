import { ArrowUpRight } from 'lucide-react';
import { WORLD_ITEMS, type WorldItem } from '@/data/studioData';
import { WorldArtworkCanvas } from '@/components/worlds/WorldArtworkCanvas';
import { sfx } from '@/lib/sfx';

interface WorldsSectionProps {
  onSelectWorld: (world: WorldItem) => void;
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
        <div className="max-w-2xl" data-aos="fade-up">
          <p className="text-sm font-medium text-[#E6A23C]">Flagship slate</p>
          <h2 className="mt-3 font-display text-[clamp(2.1rem,4vw,3.5rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F0F4F8]">
            Three worlds sharing one unified lighting core.
          </h2>
          <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-[#94A3B8]">
            Every title is authored directly inside the Helios-9 viewport so lighting,
            destruction heat, and atmospheric scattering stay physically coherent from concept
            slice to shipping build.
          </p>
        </div>

        {/* Asymmetric editorial grid */}
        <div className="mt-14 grid gap-6 lg:grid-cols-12" data-no-orbit>
          {/* Featured flagship world */}
          <button
            type="button"
            onClick={() => openWorld(featured)}
            data-aos="fade-up"
            className="machined-plate group relative flex min-h-[420px] flex-col justify-end overflow-hidden rounded-3xl text-left transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-[#E6A23C]/50 lg:col-span-7"
          >
            <WorldArtworkCanvas
              worldKey={featured.imageKey}
              className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B111E] via-[#0B111E]/50 to-transparent" />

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
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F0F4F8]/20 bg-[#0D1321]/65 text-[#F0F4F8] transition-[background-color,color,border-color] duration-200 group-hover:border-[#E6A23C] group-hover:bg-[#E6A23C] group-hover:text-[#0D1321]">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>

          {/* Secondary worlds stacked */}
          <div className="grid gap-6 lg:col-span-5">
            {secondary.map((world, idx) => (
              <button
                key={world.id}
                type="button"
                onClick={() => openWorld(world)}
                data-aos="fade-up"
                data-aos-delay={(idx + 1) * 90}
                className="machined-plate group relative flex min-h-[200px] flex-1 flex-col justify-end overflow-hidden rounded-3xl text-left transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-[#E6A23C]/50"
              >
                <WorldArtworkCanvas
                  worldKey={world.imageKey}
                  className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B111E] via-[#0B111E]/55 to-transparent" />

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
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F0F4F8]/20 bg-[#0D1321]/65 text-[#F0F4F8] transition-[background-color,color,border-color] duration-200 group-hover:border-[#E6A23C] group-hover:bg-[#E6A23C] group-hover:text-[#0D1321]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
