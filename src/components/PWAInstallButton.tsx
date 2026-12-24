import React, { useState } from 'react';
import { Download, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../lib/usePWAInstall';
import { Translations } from '../lib/i18n';

interface Props {
  t: Translations;
  compact?: boolean;
  showInstalledBadge?: boolean;
}

export const PWAInstallButton: React.FC<Props> = ({
  t,
  compact = false,
  showInstalledBadge = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (!showInstalledBadge) return null;
    return (
      <span className="inline-flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>{t.settings.installedLabel}</span>
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#065f46] text-white font-medium hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4af37] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[44px] px-4 text-sm' : 'min-h-[48px] px-5 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{t.home.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#065f46]/30 dark:border-[#d4af37]/40 bg-white dark:bg-[#0d241d] px-4 min-h-[44px] text-sm font-medium text-[#065f46] dark:text-[#d4af37] hover:bg-emerald-50 dark:hover:bg-[#133229] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>{t.home.installApp}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0d241d] p-6 border border-[#dce4e0] dark:border-[#1c3d32]">
              <h3 className="text-lg font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                {t.home.installIosTitle}
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-[#435a52] dark:text-[#b4c7bf] list-decimal list-inside">
                <li>{t.home.installIosBody1}</li>
                <li>{t.home.installIosBody2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#065f46] text-white text-sm font-medium hover:bg-[#047857] transition-colors cursor-pointer"
              >
                {t.home.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
