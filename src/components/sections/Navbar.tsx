import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Volume2, VolumeX, X } from 'lucide-react';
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
  const [menuOpen, setMenuOpen] = useState(false);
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

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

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
        scrolled || menuOpen
          ? 'border-b border-[#26334D]/80 bg-[#0C1220]/88 backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent'
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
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
          <Button asChild size="sm" variant="primary" className="hidden sm:inline-flex">
            <a href="#access">Request access</a>
          </Button>
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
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

      {/* Responsive mobile drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-nav-menu"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="border-t border-[#26334D] bg-[#0C1220]/96 px-5 py-5 backdrop-blur-2xl md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-base font-medium text-[#CBD5E1] transition-colors hover:bg-[#151E30] hover:text-[#F0F4F8]"
                >
                  {link.label}
                </a>
              ))}
              <Button asChild size="lg" variant="primary" className="mt-3 w-full">
                <a href="#access" onClick={() => setMenuOpen(false)}>
                  Request access
                </a>
              </Button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
