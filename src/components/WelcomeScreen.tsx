import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Code2, KeyRound, Terminal } from 'lucide-react';

interface WelcomeScreenProps {
  onSelectSpecialCode: () => void;
  onContinueNormally: () => void;
}

export function WelcomeScreen({
  onSelectSpecialCode,
  onContinueNormally,
}: WelcomeScreenProps) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#070B14] text-slate-100 flex flex-col justify-between selection:bg-blue-500/30">
      {/* Subtle Blue & Purple Atmospheric Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 48% at 22% 18%, rgba(59, 130, 246, 0.16), transparent 70%), radial-gradient(ellipse 55% 45% at 78% 22%, rgba(139, 92, 246, 0.14), transparent 72%), radial-gradient(ellipse 50% 40% at 50% 95%, rgba(37, 99, 235, 0.1), transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Top Minimal Brand Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 pt-8 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-950/50">
            <Code2 className="w-4 h-4 text-white" />
          </span>
          <span className="font-display text-sm font-bold tracking-[0.22em] text-slate-100 uppercase">
            CODENOVA
          </span>
        </div>
        <p className="hidden sm:block text-xs text-slate-400">
          Multi-Language Cloud Compiler · Nova AI Studio
        </p>
      </header>

      {/* Center Hero & Two Entry Choices */}
      <main className="relative z-10 w-full max-w-5xl mx-auto px-6 py-12 flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-2xl space-y-5"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-blue-400">
            CODENOVA
          </p>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-[1.08]">
            Welcome to CodeNova
          </h1>

          <p className="text-lg sm:text-xl font-medium bg-gradient-to-r from-blue-300 via-indigo-200 to-purple-300 bg-clip-text text-transparent">
            Your ideas. Your code. Your creation.
          </p>

          <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-xl mx-auto">
            A powerful online coding environment designed for everyone, from beginners to experienced
            developers.
          </p>
        </motion.div>

        {/* Two Independent Entry Choices */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 mt-12 max-w-4xl"
        >
          {/* Option A: Special Code */}
          <div className="group relative rounded-2xl border border-slate-800/90 bg-[#0D1322]/90 backdrop-blur-md p-7 sm:p-8 flex flex-col justify-between gap-7 hover:border-purple-500/50 transition-all duration-300 shadow-xl shadow-black/30">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-purple-400/50 to-transparent opacity-70 group-hover:opacity-100 transition-opacity"
            />
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-xl border border-purple-500/30 bg-purple-500/10 flex items-center justify-center text-purple-300">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-white">
                  Have a Special Code?
                </h2>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Unlock an exclusive experience created especially for someone special.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSelectSpecialCode}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-purple-400/40 bg-gradient-to-r from-purple-600/20 to-blue-600/20 hover:from-purple-600/35 hover:to-blue-600/35 text-xs sm:text-sm font-semibold tracking-wider text-white uppercase transition-all whitespace-nowrap"
            >
              <span>ENTER SPECIAL CODE</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Option B: Continue Normally */}
          <div className="group relative rounded-2xl border border-slate-800/90 bg-[#0D1322]/90 backdrop-blur-md p-7 sm:p-8 flex flex-col justify-between gap-7 hover:border-blue-500/60 transition-all duration-300 shadow-xl shadow-black/30">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/60 to-transparent opacity-80 group-hover:opacity-100 transition-opacity"
            />
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-xl border border-blue-500/30 bg-blue-500/10 flex items-center justify-center text-blue-300">
                <Terminal className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-white">
                  Continue Normally
                </h2>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Explore the complete CodeNova coding platform without entering a special code.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onContinueNormally}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-semibold tracking-wider text-white uppercase shadow-lg shadow-blue-950/60 transition-all whitespace-nowrap"
            >
              <span>CONTINUE TO CODENOVA</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </motion.div>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 pb-7 text-center text-xs text-slate-500">
        45+ Programming Languages · Sandboxed Execution · Multi-File Projects · Nova AI Assistant
      </footer>
    </div>
  );
}
