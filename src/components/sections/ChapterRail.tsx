import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

const CHAPTERS = [
  { id: 'top', label: 'Stage' },
  { id: 'worlds', label: 'Worlds' },
  { id: 'engine', label: 'Engine' },
  { id: 'specs', label: 'Specs' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'access', label: 'Access' },
];

export function ChapterRail() {
  const [activeId, setActiveId] = useState('top');

  useEffect(() => {
    const sections = CHAPTERS.map((c) => document.getElementById(c.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (!sections.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-28% 0px -45% 0px', threshold: [0.1, 0.35, 0.65] }
    );

    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <nav
      aria-label="Page chapters"
      data-no-orbit
      className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 xl:flex xl:flex-col xl:gap-3"
    >
      {CHAPTERS.map((c) => {
        const active = activeId === c.id;
        return (
          <a
            key={c.id}
            href={`#${c.id}`}
            aria-current={active ? 'true' : undefined}
            className="group flex items-center justify-end gap-2.5 text-right"
          >
            <span
              className={cn(
                'text-[11px] font-medium transition-opacity duration-150',
                active
                  ? 'text-[#F0F4F8] opacity-100'
                  : 'text-[#94A3B8] opacity-0 group-hover:opacity-100'
              )}
            >
              {c.label}
            </span>
            <span className="relative flex h-3 w-3 items-center justify-center">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-colors duration-150',
                  active ? 'bg-[#E6A23C]' : 'bg-[#334669] group-hover:bg-[#94A3B8]'
                )}
              />
              {active && (
                <motion.span
                  layoutId="chapter-rail-ring"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute inset-0 rounded-full border border-[#E6A23C]/70"
                />
              )}
            </span>
          </a>
        );
      })}
    </nav>
  );
}
