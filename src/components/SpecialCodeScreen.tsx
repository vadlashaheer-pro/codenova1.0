import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, ArrowLeft, Eye, EyeOff, KeyRound, Loader2, Lock } from 'lucide-react';
import { FounderDedication } from '../types/ide';

interface SpecialCodeScreenProps {
  onBack: () => void;
  onContinueNormally: () => void;
  onVerified: (token: string, dedication: FounderDedication) => void;
}

export function SpecialCodeScreen({
  onBack,
  onContinueNormally,
  onVerified,
}: SpecialCodeScreenProps) {
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/founder/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 401 || response.status === 429) {
          setErrorMessage(data?.error || "That isn't the right code. Please try again.");
        } else {
          setErrorMessage(
            data?.error ||
              'Access verification API is currently unavailable. Please verify your server deployment.'
          );
        }
        setShakeKey((k) => k + 1);
        return;
      }

      if (!data?.verified || !data?.token || !data?.dedication) {
        setErrorMessage("That isn't the right code. Please try again.");
        setShakeKey((k) => k + 1);
        return;
      }

      onVerified(data.token, data.dedication as FounderDedication);
    } catch {
      setErrorMessage('Unable to verify access code right now. Please try again.');
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#070B14] text-slate-100 flex flex-col justify-between">
      {/* Subtle Blue & Purple Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 50% at 50% 25%, rgba(124, 58, 237, 0.16), transparent 72%), radial-gradient(ellipse 50% 45% at 50% 85%, rgba(37, 99, 235, 0.12), transparent 70%)',
        }}
      />

      <header className="relative z-10 w-full max-w-5xl mx-auto px-6 pt-8 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Welcome
        </button>

        <button
          type="button"
          onClick={onContinueNormally}
          className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors"
        >
          Continue Normally Instead
        </button>
      </header>

      <main className="relative z-10 w-full max-w-md mx-auto px-6 py-12">
        <motion.div
          key={shakeKey}
          initial={shakeKey === 0 ? { opacity: 0, y: 18 } : { x: 0 }}
          animate={
            shakeKey === 0
              ? { opacity: 1, y: 0 }
              : { x: [-8, 8, -6, 6, -3, 3, 0] }
          }
          transition={{ duration: shakeKey === 0 ? 0.45 : 0.4 }}
          className="rounded-2xl border border-slate-800/90 bg-[#0D1322]/95 backdrop-blur-md p-8 shadow-2xl shadow-black/50 space-y-6"
        >
          <div className="text-center space-y-3">
            <div className="w-12 h-12 rounded-xl border border-purple-500/30 bg-purple-500/10 flex items-center justify-center mx-auto text-purple-300">
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              Enter Special Code
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Enter your private access code below to unlock the dedicated experience.
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="special-access-code" className="block text-xs font-medium text-slate-300">
                Access Code
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="special-access-code"
                  type={showCode ? 'text' : 'password'}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Enter your special code"
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-700/90 bg-[#080C17] text-sm font-mono-code tracking-[0.22em] text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-500 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-500/25 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowCode((v) => !v)}
                  aria-label={showCode ? 'Hide access code' : 'Show access code'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/30 px-3.5 py-3 text-xs text-rose-200"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !code.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-45 text-sm font-semibold text-white shadow-lg shadow-purple-950/40 transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying Code...
                </>
              ) : (
                'Unlock Experience'
              )}
            </button>
          </form>

          <p className="text-[11px] text-center text-slate-500">
            Access codes are verified securely on the server.
          </p>
        </motion.div>
      </main>

      <footer className="relative z-10 w-full max-w-5xl mx-auto px-6 pb-7 text-center text-xs text-slate-500">
        CodeNova · Secure Access Verification
      </footer>
    </div>
  );
}
