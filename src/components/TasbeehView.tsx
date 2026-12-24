import React, { useEffect, useState } from 'react';
import { RotateCcw, Vibrate, CheckCircle2 } from 'lucide-react';
import { Language, TasbeehState } from '../types';
import { Translations } from '../lib/i18n';
import { DEFAULT_TASBEEH, loadTasbeeh, saveTasbeeh } from '../lib/storage';
import { ZIKR_OPTIONS } from '../data/duas';

interface TasbeehViewProps {
  t: Translations;
  lang: Language;
}

export const TasbeehView: React.FC<TasbeehViewProps> = ({ t, lang }) => {
  const [state, setState] = useState<TasbeehState>(DEFAULT_TASBEEH);
  const [customTargetInput, setCustomTargetInput] = useState('33');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    loadTasbeeh().then((saved) => {
      setState(saved);
      setCustomTargetInput(String(saved.target));
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveTasbeeh(state).catch(() => {});
  }, [state, hydrated]);

  const activeZikr =
    ZIKR_OPTIONS.find((z) => z.id === state.selectedZikrId) || ZIKR_OPTIONS[0];

  const handleIncrement = () => {
    const nextCount = state.count + 1;
    if (state.vibrationEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
      if (state.target > 0 && nextCount === state.target) {
        navigator.vibrate([80, 50, 120]);
      } else {
        navigator.vibrate(25);
      }
    }
    setState((prev) => ({
      ...prev,
      count: prev.count + 1,
      totalLifetime: prev.totalLifetime + 1,
      history: {
        ...prev.history,
        [prev.selectedZikrId]: (prev.history[prev.selectedZikrId] || 0) + 1,
      },
    }));
  };

  const handleSelectZikr = (id: string) => {
    const found = ZIKR_OPTIONS.find((z) => z.id === id);
    const nextTarget = found?.defaultTarget || 33;
    setCustomTargetInput(String(nextTarget));
    setState((prev) => ({
      ...prev,
      selectedZikrId: id,
      count: 0,
      target: nextTarget,
    }));
  };

  const handleTargetChange = (val: string) => {
    setCustomTargetInput(val);
    const n = parseInt(val, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 10000) {
      setState((prev) => ({ ...prev, target: n }));
    }
  };

  const handleConfirmReset = () => {
    setState((prev) => ({ ...prev, count: 0 }));
    setConfirmOpen(false);
  };

  const pct =
    state.target > 0 ? Math.min(100, (state.count / state.target) * 100) : 0;
  const reached = state.target > 0 && state.count >= state.target;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="space-y-6">
      <div>
        <h1
          className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
            lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
          }`}
        >
          {t.tasbeeh.title}
        </h1>
        <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {t.tasbeeh.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Counter Stage */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-6 sm:p-10 flex flex-col items-center text-center gap-6">
          <div className="space-y-1">
            <p className="font-quran text-3xl sm:text-4xl text-[#064e3b] dark:text-[#f2f7f4]">
              {activeZikr.arabic}
            </p>
            <p className="text-sm text-[#546d64] dark:text-[#9cb5ab]">
              {lang === 'ur' ? activeZikr.urdu : activeZikr.english}
            </p>
          </div>

          {/* Interactive Ring Counter Button */}
          <button
            type="button"
            onClick={handleIncrement}
            aria-label={t.tasbeeh.tapToCount}
            className="relative flex items-center justify-center h-64 w-64 sm:h-72 sm:w-72 rounded-full bg-[#f4f8f6] dark:bg-[#091b15] active:scale-[0.97] transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#065f46] cursor-pointer select-none"
          >
            <svg
              className="absolute inset-0 h-full w-full -rotate-90"
              viewBox="0 0 240 240"
            >
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-[#dce7e2] dark:text-[#17352b]"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className={`transition-all duration-150 ${
                  reached
                    ? 'text-[#d4af37]'
                    : 'text-[#065f46] dark:text-[#34d399]'
                }`}
              />
            </svg>

            <div className="relative flex flex-col items-center">
              <span className="text-6xl sm:text-7xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] tabular-nums">
                {state.count}
              </span>
              <span className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                / {state.target}
              </span>
              <span className="mt-2 text-xs font-medium text-[#065f46] dark:text-[#d4af37]">
                {t.tasbeeh.tapToCount}
              </span>
            </div>
          </button>

          {reached && (
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#8c6b1f] dark:text-[#e5c56b]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{t.tasbeeh.targetReached}</span>
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full pt-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] px-5 min-h-[44px] text-sm font-medium text-[#546d64] dark:text-[#b4c8c0] hover:bg-[#edf2f0] dark:hover:bg-[#173a2f] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.tasbeeh.reset}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  vibrationEnabled: !prev.vibrationEnabled,
                }))
              }
              className={`inline-flex items-center gap-2 rounded-xl px-5 min-h-[44px] text-sm font-medium border transition-colors cursor-pointer ${
                state.vibrationEnabled
                  ? 'bg-[#e6f3ee] dark:bg-[#143a2e] border-[#065f46]/40 dark:border-[#d4af37]/40 text-[#065f46] dark:text-[#d4af37]'
                  : 'border-[#dce4e0] dark:border-[#1c3d32] text-[#546d64] dark:text-[#9cb5ab]'
              }`}
            >
              <Vibrate className="h-4 w-4" />
              <span>
                {t.tasbeeh.vibration}:{' '}
                {state.vibrationEnabled ? t.tasbeeh.on : t.tasbeeh.off}
              </span>
            </button>
          </div>

          <div className="w-full pt-4 border-t border-[#edf2ef] dark:border-[#19362c] flex items-center justify-between text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab]">
            <span>{t.tasbeeh.savedLocally}</span>
            <span className="tabular-nums font-medium text-[#0c1f19] dark:text-[#edf3f0]">
              {t.tasbeeh.lifetimeTotal}: {state.totalLifetime}
            </span>
          </div>
        </section>

        {/* Zikr Picker & Target */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
              {t.tasbeeh.customTarget}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {[33, 34, 99, 100].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleTargetChange(String(val))}
                  className={`px-4 min-h-[40px] rounded-xl text-sm font-medium tabular-nums border cursor-pointer ${
                    state.target === val
                      ? 'bg-[#065f46] border-[#065f46] text-white'
                      : 'border-[#dce4e0] dark:border-[#1c3d32] text-[#3f574f] dark:text-[#b4c8c0]'
                  }`}
                >
                  {val}
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={10000}
                value={customTargetInput}
                onChange={(e) => handleTargetChange(e.target.value)}
                className="w-24 min-h-[40px] px-3 rounded-xl bg-[#f4f6f5] dark:bg-[#071612] border border-[#dce4e0] dark:border-[#1c3d32] text-sm tabular-nums text-[#0c1f19] dark:text-[#edf3f0]"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
              {t.tasbeeh.selectZikr}
            </h2>
            <div className="space-y-2">
              {ZIKR_OPTIONS.map((z) => {
                const active = z.id === state.selectedZikrId;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => handleSelectZikr(z.id)}
                    className={`w-full text-start flex items-center justify-between gap-3 rounded-xl px-4 py-3 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#e6f3ee] dark:bg-[#143a2e] border-[#065f46] dark:border-[#d4af37]'
                        : 'border-[#e6eeea] dark:border-[#1c3d32] hover:bg-[#f4f7f5] dark:hover:bg-[#112c23]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0] truncate">
                        {lang === 'ur' ? z.urdu : z.english}
                      </p>
                      <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                        {t.tasbeeh.target}: {z.defaultTarget}
                        {state.history[z.id]
                          ? ` · ${state.history[z.id]}`
                          : ''}
                      </p>
                    </div>
                    <span className="font-quran text-xl text-[#064e3b] dark:text-[#e5c56b] shrink-0">
                      {z.arabic}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Reset Confirmation Modal (never window.confirm) */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-6 space-y-4">
            <h3 className="text-lg font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
              {t.tasbeeh.resetConfirmTitle}
            </h3>
            <p className="text-sm text-[#546d64] dark:text-[#b4c8c0]">
              {t.tasbeeh.resetConfirmText}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 min-h-[42px] rounded-xl text-sm text-[#546d64] dark:text-[#b4c8c0] hover:bg-[#edf2f0] dark:hover:bg-[#173a2f] cursor-pointer"
              >
                {t.tasbeeh.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 min-h-[42px] rounded-xl bg-[#991b1b] text-white text-sm font-medium hover:bg-[#7f1d1d] cursor-pointer"
              >
                {t.tasbeeh.confirmReset}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
