import { useEffect, useRef } from 'react';

interface WorldArtworkCanvasProps {
  worldKey: 'cinderfall' | 'meridian-reach' | 'ironwake';
  className?: string;
}

/**
 * Procedural atmospheric Canvas 2D concept-art scenes tailored to Orrery Interactive's palette:
 * twilight cobalt (#0D1321), machined gunmetal (#1B2436), ceramic haze (#F0F4F8), brass glow (#E6A23C).
 * Zero external image dependencies, crisp retina DPR rendering, pauses off-screen and respects reduced motion.
 */
export function WorldArtworkCanvas({ worldKey, className = '' }: WorldArtworkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = true;
    let animId = 0;
    let startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const drawCinderfall = (w: number, h: number, t: number) => {
      // Volcanic twilight sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#090D18');
      sky.addColorStop(0.55, '#192234');
      sky.addColorStop(1, '#3B261C');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Distant volcanic horizon glow
      const glow = ctx.createRadialGradient(w * 0.62, h * 0.72, 10, w * 0.62, h * 0.72, w * 0.56);
      glow.addColorStop(0, 'rgba(230, 162, 60, 0.42)');
      glow.addColorStop(0.45, 'rgba(214, 69, 69, 0.16)');
      glow.addColorStop(1, 'rgba(13, 19, 33, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Far basalt ridge silhouette
      ctx.fillStyle = '#121928';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.62);
      ctx.lineTo(w * 0.16, h * 0.48);
      ctx.lineTo(w * 0.34, h * 0.56);
      ctx.lineTo(w * 0.52, h * 0.36);
      ctx.lineTo(w * 0.74, h * 0.44);
      ctx.lineTo(w * 0.88, h * 0.32);
      ctx.lineTo(w, h * 0.46);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Brutalist smelter bastion monolith
      ctx.fillStyle = '#1B2436';
      ctx.beginPath();
      ctx.moveTo(w * 0.44, h);
      ctx.lineTo(w * 0.47, h * 0.38);
      ctx.lineTo(w * 0.54, h * 0.24);
      ctx.lineTo(w * 0.68, h * 0.24);
      ctx.lineTo(w * 0.75, h * 0.4);
      ctx.lineTo(w * 0.79, h);
      ctx.closePath();
      ctx.fill();

      // Highlighted machined edge on bastion
      ctx.strokeStyle = 'rgba(240, 244, 248, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(w * 0.54, h * 0.24);
      ctx.lineTo(w * 0.68, h * 0.24);
      ctx.lineTo(w * 0.75, h * 0.4);
      ctx.stroke();

      // Foundry vent slits with pulsing amber heat
      const pulse = 0.78 + 0.22 * Math.sin(t * 2.1);
      for (let i = 0; i < 4; i++) {
        const vx = w * (0.51 + i * 0.052);
        const vy = h * (0.42 + (i % 2) * 0.05);
        const vg = ctx.createRadialGradient(vx + 6, vy + 18, 2, vx + 6, vy + 18, 42);
        vg.addColorStop(0, `rgba(230, 162, 60, ${0.58 * pulse})`);
        vg.addColorStop(1, 'rgba(230, 162, 60, 0)');
        ctx.fillStyle = vg;
        ctx.fillRect(vx - 38, vy - 22, 92, 92);

        ctx.fillStyle = `rgba(255, 210, 125, ${0.85 * pulse})`;
        ctx.fillRect(vx, vy, 10, h * 0.11);
      }

      // Gantry bridge & foreground cliff
      ctx.fillStyle = '#0D1321';
      ctx.fillRect(w * 0.14, h * 0.61, w * 0.42, 4);
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(w * (0.18 + i * 0.065), h * 0.61, 2.5, h * 0.39);
      }

      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.74);
      ctx.lineTo(w * 0.24, h * 0.66);
      ctx.lineTo(w * 0.36, h * 0.85);
      ctx.lineTo(w * 0.56, h * 0.79);
      ctx.lineTo(w, h * 0.86);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Molten obsidian slag crack line
      ctx.strokeStyle = `rgba(230, 162, 60, ${0.65 * pulse})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.36, h * 0.9);
      ctx.lineTo(w * 0.52, h * 0.86);
      ctx.lineTo(w * 0.68, h * 0.92);
      ctx.stroke();

      // Drifting ember particles
      for (let i = 0; i < 24; i++) {
        const px = ((i * 73.1 + t * (14 + (i % 5) * 3)) % (w + 40)) - 20;
        const py = h - ((i * 41.7 + t * (22 + (i % 4) * 5)) % h);
        const alpha = 0.25 + 0.55 * Math.sin(t * 2 + i);
        ctx.fillStyle = `rgba(255, 200, 108, ${Math.max(0.05, alpha)})`;
        ctx.beginPath();
        ctx.arc(px, py, i % 4 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawMeridianReach = (w: number, h: number, t: number) => {
      // Blue-hour alpine twilight gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0A1324');
      sky.addColorStop(0.58, '#1B2D4B');
      sky.addColorStop(1, '#304769');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Subtle atmospheric stars
      for (let i = 0; i < 36; i++) {
        const sx = (i * 97.3) % w;
        const sy = (i * 37.9) % (h * 0.55);
        ctx.fillStyle = `rgba(240, 244, 248, ${0.18 + ((i % 4) * 0.14)})`;
        ctx.fillRect(sx, sy, 1.3, 1.3);
      }

      // Rotating monumental brass astrolabe rings behind alpine peaks
      ctx.save();
      ctx.translate(w * 0.56, h * 0.44);
      const rBase = Math.min(w, h) * 0.34;
      const glow = ctx.createRadialGradient(0, 0, rBase * 0.15, 0, 0, rBase * 1.4);
      glow.addColorStop(0, 'rgba(230, 162, 60, 0.25)');
      glow.addColorStop(1, 'rgba(13, 19, 33, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, rBase * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(230, 162, 60, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rBase, rBase * 0.92, t * 0.08, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(240, 244, 248, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rBase * 1.18, rBase * 0.32, -0.35 + Math.sin(t * 0.25) * 0.05, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(230, 162, 60, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, rBase * 0.76, rBase * 0.22, 0.48 + t * 0.05, 0, Math.PI * 2);
      ctx.stroke();

      // Core beacon lamp
      ctx.fillStyle = '#FFD27D';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Layered alpine cloud deck
      for (let layer = 0; layer < 3; layer++) {
        const yBase = h * (0.64 + layer * 0.11);
        ctx.fillStyle = layer === 0 ? 'rgba(240, 244, 248, 0.11)' : layer === 1 ? 'rgba(18, 28, 46, 0.65)' : '#0D1321';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 28) {
          const wave = Math.sin(x * 0.012 + t * (0.18 + layer * 0.08) + layer * 2.1) * (10 + layer * 5);
          ctx.lineTo(x, yBase + wave);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }

      // Observatory stone terrace silhouette
      ctx.fillStyle = '#131B2D';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.78);
      ctx.lineTo(w * 0.28, h * 0.72);
      ctx.lineTo(w * 0.34, h * 0.78);
      ctx.lineTo(w * 0.48, h * 0.88);
      ctx.lineTo(w * 0.76, h * 0.82);
      ctx.lineTo(w, h * 0.74);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Ceramic terrace beacon strip
      ctx.fillStyle = '#E6A23C';
      ctx.fillRect(w * 0.22, h * 0.71, 22, 2.5);
    };

    const drawIronwake = (w: number, h: number, t: number) => {
      // Storm twilight sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#070E1A');
      sky.addColorStop(0.55, '#122238');
      sky.addColorStop(1, '#091421');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Abyssal basalt sea stack
      ctx.fillStyle = '#0B1524';
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.72);
      ctx.lineTo(w * 0.14, h * 0.28);
      ctx.lineTo(w * 0.24, h * 0.34);
      ctx.lineTo(w * 0.29, h * 0.72);
      ctx.closePath();
      ctx.fill();

      // Research oil rig superstructure
      ctx.fillStyle = '#19263B';
      // Legs
      ctx.fillRect(w * 0.46, h * 0.42, 12, h * 0.34);
      ctx.fillRect(w * 0.68, h * 0.42, 12, h * 0.34);
      // Deck blocks
      ctx.fillRect(w * 0.38, h * 0.36, w * 0.42, 22);
      ctx.fillRect(w * 0.44, h * 0.26, w * 0.16, 18);
      // Mast
      ctx.fillRect(w * 0.51, h * 0.12, 3, h * 0.15);

      // Sweeping amber floodlight cones
      const sweep = Math.sin(t * 0.9) * 0.16;
      const drawBeam = (ox: number, oy: number, angle: number) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(angle);
        const bg = ctx.createLinearGradient(0, 0, 220, 0);
        bg.addColorStop(0, 'rgba(230, 162, 60, 0.42)');
        bg.addColorStop(1, 'rgba(230, 162, 60, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(240, -48);
        ctx.lineTo(240, 48);
        ctx.lineTo(0, 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawBeam(w * 0.42, h * 0.4, 2.35 + sweep);
      drawBeam(w * 0.74, h * 0.4, 0.72 - sweep * 0.8);

      // Warm window slits on deck
      ctx.fillStyle = '#E6A23C';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(w * (0.41 + i * 0.055), h * 0.385, 8, 3);
      }

      // Storm ocean FFT-style layered swells
      for (let l = 0; l < 4; l++) {
        const yBase = h * (0.66 + l * 0.085);
        ctx.fillStyle = l % 2 === 0 ? '#0E1C30' : '#091321';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 18) {
          const swell =
            Math.sin(x * 0.025 + t * (1.2 + l * 0.28) + l * 1.6) * (6 + l * 2.5) +
            Math.cos(x * 0.048 - t * 0.9) * 3.5;
          ctx.lineTo(x, yBase + swell);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Crisp specular rim strictly along the top wave crest
        ctx.beginPath();
        for (let x = 0; x <= w; x += 18) {
          const swell =
            Math.sin(x * 0.025 + t * (1.2 + l * 0.28) + l * 1.6) * (6 + l * 2.5) +
            Math.cos(x * 0.048 - t * 0.9) * 3.5;
          if (x === 0) ctx.moveTo(x, yBase + swell);
          else ctx.lineTo(x, yBase + swell);
        }
        ctx.strokeStyle = `rgba(148, 194, 232, ${0.14 + l * 0.05})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Fine slanted sea rain
      ctx.strokeStyle = 'rgba(240, 244, 248, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 28; i++) {
        const rx = ((i * 59.3 + t * 140) % (w + 60)) - 30;
        const ry = ((i * 43.1 + t * 240) % (h + 40)) - 20;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 18);
        ctx.stroke();
      }
    };

    const renderFrame = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const t = prefersReduced ? 1.2 : (now - startTime) * 0.001;
      ctx.clearRect(0, 0, w, h);

      if (worldKey === 'cinderfall') drawCinderfall(w, h, t);
      else if (worldKey === 'meridian-reach') drawMeridianReach(w, h, t);
      else drawIronwake(w, h, t);
    };

    const loop = (now: number) => {
      if (!visible) return;
      renderFrame(now);
      if (!prefersReduced) {
        animId = requestAnimationFrame(loop);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible && !prefersReduced) {
          cancelAnimationFrame(animId);
          animId = requestAnimationFrame(loop);
        }
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    window.addEventListener('resize', resize);
    renderFrame(performance.now());
    if (!prefersReduced) {
      animId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(animId);
      io.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [worldKey]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
