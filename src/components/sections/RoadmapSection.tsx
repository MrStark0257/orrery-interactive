import { ROADMAP_MILESTONES } from '@/data/studioData';
import { cn } from '@/lib/utils';

export function RoadmapSection() {
  return (
    <section id="roadmap" className="relative px-5 py-28 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="max-w-2xl" data-aos="fade-up">
          <p className="text-sm font-medium text-[#E6A23C]">Production timeline</p>
          <h2 className="mt-3 font-display text-[clamp(2.1rem,4vw,3.3rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F0F4F8]">
            Ship milestones from core lock to SDK preview.
          </h2>
        </div>

        <ol className="relative mt-14 space-y-6 border-l border-[#26334D] pl-7 sm:pl-10">
          {ROADMAP_MILESTONES.map((m, idx) => (
            <li
              key={m.step}
              data-aos="fade-up"
              data-aos-delay={idx * 75}
              className="machined-surface relative rounded-2xl p-6 sm:p-7"
            >
              {/* Rail node marker */}
              <span
                aria-hidden="true"
                className={cn(
                  'absolute -left-[35px] top-7 h-3.5 w-3.5 rounded-full border-2 border-[#0D1321] sm:-left-[47px]',
                  m.state === 'Complete'
                    ? 'bg-[#E6A23C]'
                    : m.state === 'Active'
                      ? 'bg-[#D64545] shadow-[0_0_0_5px_rgba(214,69,69,0.22)]'
                      : 'bg-[#334669]'
                )}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-[#E6A23C]">{m.step}</span>
                  <span className="font-mono text-xs text-[#94A3B8]">{m.quarter}</span>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-medium',
                    m.state === 'Complete'
                      ? 'bg-[#E6A23C]/14 text-[#F5C678]'
                      : m.state === 'Active'
                        ? 'bg-[#D64545]/16 text-[#F28C8C]'
                        : 'bg-[#1B2436] text-[#94A3B8]'
                  )}
                >
                  {m.state}
                </span>
              </div>

              <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-[#F0F4F8] sm:text-2xl">
                {m.title}
              </h3>
              <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[#94A3B8]">
                {m.detail}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
