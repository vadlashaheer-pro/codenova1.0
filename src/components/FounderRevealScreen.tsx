import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Crown } from 'lucide-react';
import { FounderDedication } from '../types/ide';

interface FounderRevealScreenProps {
  dedication: FounderDedication;
  onEnterFounderEdition: () => void;
}

export function FounderRevealScreen({
  dedication,
  onEnterFounderEdition,
}: FounderRevealScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Subtle ambient golden dust particle canvas (respects prefers-reduced-motion)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particleCount = Math.min(54, Math.max(26, Math.floor(width / 28)));
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.5,
      vy: -(Math.random() * 0.28 + 0.08),
      vx: (Math.random() - 0.5) * 0.14,
      alpha: Math.random() * 0.55 + 0.15,
      phase: Math.random() * Math.PI * 2,
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.y += p.vy;
        p.x += p.vx;
        p.phase += 0.015;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const shimmer = p.alpha * (0.65 + 0.35 * Math.sin(p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(218, 178, 76, ${shimmer.toFixed(3)})`;
        ctx.fill();
      }
      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#050507] text-[#F5EFE0] flex flex-col items-center justify-center px-6 py-12 selection:bg-[#D4AF37]/30">
      {/* Subtle Metallic Gold Radial Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 62% 48% at 50% 34%, rgba(212, 175, 55, 0.15), transparent 72%), radial-gradient(ellipse 46% 36% at 50% 82%, rgba(168, 130, 38, 0.08), transparent 72%)',
        }}
      />

      {/* Golden Particle Field */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-90"
      />

      {/* Cinematic Dedication Card */}
      <div className="relative z-10 w-full max-w-3xl text-center space-y-8">
        {/* Top Exclusive Label */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.32em] text-[#E5C158]"
        >
          <Crown className="w-4 h-4 text-[#D4AF37]" />
          <span>{dedication.badge}</span>
        </motion.div>

        {/* Gold Hairline Accent */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="h-px w-48 mx-auto bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent"
        />

        {/* Main Reveal: MR. SHAREEF — FOUNDER OF APPLOGIC */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3"
        >
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-bold tracking-[0.09em] bg-gradient-to-b from-[#FFF3C4] via-[#E5C158] to-[#B08722] bg-clip-text text-transparent">
            {dedication.name}
          </h1>
          <p className="font-display text-sm sm:text-lg md:text-xl font-medium tracking-[0.34em] text-[#D8C38A] uppercase">
            {dedication.title}
          </p>
        </motion.div>

        {/* Dedication Message */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl mx-auto rounded-2xl border border-[#D4AF37]/25 bg-[#0B0B0F]/85 backdrop-blur-md px-7 py-6 sm:px-10 sm:py-8 shadow-2xl shadow-black/70 space-y-4"
        >
          <p className="text-sm sm:text-base text-[#E6DEC8] leading-relaxed">
            {dedication.message}
          </p>
          <div className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-[#D4AF37]/50 to-transparent" />
          <p className="text-xs sm:text-sm font-medium tracking-wide text-[#E5C158]">
            {dedication.welcomeLine}
          </p>
        </motion.div>

        {/* Enter Founder Edition CTA */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.82, ease: [0.22, 1, 0.36, 1] }}
          className="pt-2 flex flex-col items-center gap-3"
        >
          <button
            type="button"
            onClick={onEnterFounderEdition}
            className="group inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-gradient-to-r from-[#C89F2E] via-[#E5C158] to-[#B88D1E] hover:brightness-110 text-[#090806] text-xs sm:text-sm font-bold tracking-[0.18em] uppercase shadow-xl shadow-[#D4AF37]/20 transition-all whitespace-nowrap"
          >
            <span>ENTER EXCLUSIVE EDITION</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#8A7A52]">
            CODENOVA · EXCLUSIVE EDITION
          </p>
        </motion.div>
      </div>
    </div>
  );
}
