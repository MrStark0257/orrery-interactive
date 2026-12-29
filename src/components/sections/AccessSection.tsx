import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { BorderBeam } from '@/components/ui/border-beam';
import { Button } from '@/components/ui/button';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/utils';

const ROLES = ['Playtester', 'Graphics engineer', 'Technical artist', 'Press'];

export function AccessSection() {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid email address to reserve a technical test slot.');
      return;
    }
    setError('');
    setSubmitted(true);
    sfx.play('confirm');
  };

  return (
    <section id="access" className="relative px-5 pb-20 pt-24 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div
          data-no-orbit
          data-aos="fade-up"
          className="machined-surface relative overflow-hidden rounded-3xl p-8 sm:p-12"
        >
          {/* Single reserved Magic UI BorderBeam on the entire site */}
          <BorderBeam size={260} duration={16} colorFrom="#E6A23C" colorTo="#7CB5F2" />

          <div className="relative z-10 max-w-2xl">
            <p className="text-sm font-medium text-[#E6A23C]">Cinderfall technical test</p>
            <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#F0F4F8]">
              Join the Q1 2027 closed build briefing.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              We send one build invitation per wave alongside shader patch notes and hardware
              benchmark summaries—zero weekly newsletters.
            </p>

            {submitted ? (
              <div
                role="status"
                className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-[#E6A23C]/45 bg-[#E6A23C]/12 px-5 py-4 text-sm text-[#F0F4F8]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E6A23C] text-[#0D1321]">
                  <Check className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  Slot logged for <strong className="font-semibold">{email}</strong> as{' '}
                  {role.toLowerCase()}. Build keys dispatch before Q1 2027.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
                <div>
                  <span className="text-xs font-medium text-[#CBD5E1]">Focus track</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ROLES.map((r) => {
                      const active = role === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            sfx.play('switch');
                            setRole(r);
                          }}
                          className={cn(
                            'press-feedback rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[border-color,background-color,color] duration-150',
                            active
                              ? 'border-[#E6A23C] bg-[#E6A23C]/15 text-[#F0F4F8]'
                              : 'border-[#26334D] bg-[#0D1321]/70 text-[#94A3B8] hover:text-[#F0F4F8]'
                          )}
                        >
                          {r}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <label htmlFor="access-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="access-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@studio.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    className="h-12 flex-1 rounded-full border border-[#2D3E5E] bg-[#0B111E]/90 px-5 text-sm text-[#F0F4F8] placeholder:text-[#64748B] focus:border-[#E6A23C] focus:outline-none"
                  />
                  <Button type="submit" size="lg" variant="primary">
                    Request access
                  </Button>
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#F28C8C]">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>

        {/* Quiet minimal studio footer */}
        <footer className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-[#26334D]/80 pt-8 text-xs text-[#94A3B8] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-sm font-semibold text-[#F0F4F8]">
              Orrery Interactive
            </span>
            <span>Blender 5.3 · Three.js · GLSL</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#worlds" className="hover:text-[#F0F4F8]">
              Worlds
            </a>
            <a href="#engine" className="hover:text-[#F0F4F8]">
              Shader Lab
            </a>
            <a href="#specs" className="hover:text-[#F0F4F8]">
              Architecture
            </a>
            <a href="#roadmap" className="hover:text-[#F0F4F8]">
              Roadmap
            </a>
            <a
              href="https://github.com/MrStark0257/orrery-interactive"
              target="_blank"
              rel="noreferrer"
              className="text-[#E6A23C] hover:text-[#F4BE6A]"
            >
              GitHub
            </a>
            <span>© 2026</span>
          </div>
        </footer>
      </div>
    </section>
  );
}
