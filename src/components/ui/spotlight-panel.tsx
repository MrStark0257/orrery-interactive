import { useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SpotlightPanelProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}

/**
 * Pointer-tracked radial spotlight panel inspired by Aceternity UI.
 * Avoids layout animations and respects hover-capable pointers.
 */
export function SpotlightPanel({
  children,
  className,
  spotlightColor = 'rgba(230, 162, 60, 0.11)',
}: SpotlightPanelProps) {
  const [pos, setPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((prev) => ({ ...prev, active: false }))}
      className={cn(
        'machined-plate group relative overflow-hidden rounded-2xl transition-[border-color,background-color] duration-200 hover:border-[#E6A23C]/35',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: pos.active
            ? `radial-gradient(460px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 42%)`
            : undefined,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
