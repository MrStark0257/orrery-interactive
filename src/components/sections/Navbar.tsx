import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '#worlds', label: 'Worlds' },
  { href: '#engine', label: 'Engine' },
  { href: '#specs', label: 'Specs' },
  { href: '#roadmap', label: 'Roadmap' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollRatio(max > 0 ? y / max : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    sfx.setEnabled(next);
  };

  return (
    <header
      data-no-orbit
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-200',
        scrolled
          ? 'border-b border-[#26334D]/80 bg-[#0D1321]/82 backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent'
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        {/* Custom minimalist astrolabe mark */}
        <a
          href="#top"
          className="group flex items-center gap-2.5 text-[#F0F4F8] focus-visible:rounded-md"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-[#E6A23C]"
          >
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.8" />
            <ellipse
              cx="12"
              cy="12"
              rx="9"
              ry="3.6"
              transform="rotate(-28 12 12)"
              stroke="#F0F4F8"
              strokeWidth="1.2"
              strokeOpacity="0.85"
            />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" />
          </svg>
          <span className="font-display text-lg font-semibold tracking-tight">Orrery</span>
        </a>

        {/* Primary nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-1.5 text-sm text-[#94A3B8] transition-colors duration-150 hover:text-[#F0F4F8]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Mute interface audio' : 'Enable subtle interface audio'}
            title={soundOn ? 'Mute UI clicks' : 'Enable UI clicks'}
          >
            {soundOn ? (
              <Volume2 className="h-4 w-4 text-[#E6A23C]" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </Button>
          <Button asChild size="sm" variant="primary">
            <a href="#access">Request access</a>
          </Button>
        </div>
      </div>

      {/* Scrubbed scroll progress hairline */}
      <div className="pointer-events-none h-[1.5px] w-full bg-transparent">
        <div
          className="scroll-rail-fill scroll-rail-fill-native h-full w-full bg-gradient-to-r from-[#E6A23C] via-[#F2C97D] to-[#7CB5F2]"
          style={{ ['--scroll-progress' as string]: scrollRatio }}
        />
      </div>
    </header>
  );
}
