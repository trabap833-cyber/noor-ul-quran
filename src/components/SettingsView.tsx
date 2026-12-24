import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  FileJson,
  HardDrive,
} from 'lucide-react';
import {
  AppSettings,
  Language,
  QuranMeta,
  ThemeMode,
} from '../types';
import { Translations } from '../lib/i18n';
import { formatBytes } from '../lib/audio';
import {
  AutoSyncProgress,
  subscribeAutoSync,
} from '../lib/autoOfflineSync';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  t: Translations;
  lang: Language;
  meta: QuranMeta;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  t,
  lang,
  settings,
  onUpdateSettings,
}) => {
  const isUr = lang === 'ur';
  const [syncProgress, setSyncProgress] = useState<AutoSyncProgress | null>(
    null
  );
  const [manifestJson, setManifestJson] = useState<string | null>(null);

  useEffect(() => {
    return subscribeAutoSync((p) => setSyncProgress(p));
  }, []);

  const handleViewManifest = async () => {
    if (manifestJson) {
      setManifestJson(null);
      return;
    }
    try {
      const res = await fetch('/data/asset-manifest.json');
      const data = await res.json();
      setManifestJson(JSON.stringify(data, null, 2));
    } catch {
      setManifestJson('Manifest unavailable offline.');
    }
  };

  const pct =
    syncProgress && syncProgress.totalItems > 0
      ? Math.min(
          100,
          Math.round((syncProgress.completedItems / syncProgress.totalItems) * 100)
        )
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1
          className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
            lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
          }`}
        >
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {t.settings.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Language & Theme */}
        <section className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
            {t.settings.appearance}
          </h2>

          <div className="space-y-2">
            <label className="block text-sm text-[#546d64] dark:text-[#9cb5ab]">
              {t.settings.languageLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['ur', 'en'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, language: code })
                  }
                  className={`min-h-[46px] rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    settings.language === code
                      ? 'bg-[#065f46] border-[#065f46] text-white'
                      : 'border-[#dce4e0] dark:border-[#1c3d32] text-[#354c44] dark:text-[#b4c8c0]'
                  }`}
                >
                  {code === 'ur' ? 'اردو (RTL)' : 'English (LTR)'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm text-[#546d64] dark:text-[#9cb5ab]">
              {t.settings.themeLabel}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['light', t.settings.themeLight],
                  ['dark', t.settings.themeDark],
                  ['auto', t.settings.themeAuto],
                ] as [ThemeMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, theme: mode })}
                  className={`min-h-[44px] px-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    settings.theme === mode
                      ? 'bg-[#065f46] border-[#065f46] text-white'
                      : 'border-[#dce4e0] dark:border-[#1c3d32] text-[#354c44] dark:text-[#b4c8c0]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#edf2ef] dark:border-[#19362c] flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0]">
              {t.settings.installSection}
            </span>
            <PWAInstallButton t={t} compact showInstalledBadge />
          </div>
        </section>

        {/* Verified Offline Datasets & Automatic Background Sync Status */}
        <section className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <HardDrive className="h-5 w-5 text-[#065f46] dark:text-[#d4af37]" />
            <h2 className="text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
              {isUr
                ? 'خودکار آف لائن محفوظ نظام'
                : 'Automatic Offline Sync'}
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] leading-relaxed">
            {isUr
              ? 'قرآن پاک کا متن، ترجمے، لفظ بہ لفظ معانی اور آڈیو خودبخود پس منظر میں محفوظ ہوتے رہتے ہیں۔ انٹرنیٹ بند ہونے پر ڈاؤن لوڈ رک جاتا ہے اور انٹرنیٹ آنے پر وہیں سے دوبارہ شروع ہو جاتا ہے۔'
              : 'Quran text, translations, word-by-word meanings, and Surah audio automatically sync in the background. Downloads pause if you go offline and resume automatically once reconnected.'}
          </p>

          {syncProgress && syncProgress.totalItems > 0 && (
            <div className="rounded-xl bg-[#f4f7f5] dark:bg-[#091c16] border border-[#e3eae6] dark:border-[#1c3d32] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0]">
                <span>
                  {syncProgress.status === 'complete'
                    ? isUr
                      ? 'مکمل قرآن اور آڈیو آف لائن محفوظ ہیں'
                      : 'Complete offline library ready'
                    : syncProgress.status === 'paused-offline'
                    ? isUr
                      ? 'انٹرنیٹ کا انتظار — واپس آنے پر جاری ہوگا'
                      : 'Paused offline — will resume automatically'
                    : syncProgress.status === 'storage-full'
                    ? isUr
                      ? 'آلے کی اسٹوریج بھر گئی ہے'
                      : 'Device storage full'
                    : isUr
                    ? `آف لائن تیاری جاری ہے (${syncProgress.audioCompletedSurahs}/114 سورتیں)`
                    : `Syncing automatically (${syncProgress.audioCompletedSurahs}/114 Surahs)`}
                </span>
                <span className="tabular-nums text-[#065f46] dark:text-[#d4af37]">
                  {pct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#dce7e2] dark:bg-[#17362c] overflow-hidden">
                <div
                  className="h-full bg-[#065f46] dark:bg-[#d4af37] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              {syncProgress.bytesCached > 0 && (
                <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                  {t.settings.storageUsed}: {formatBytes(syncProgress.bytesCached)}
                </p>
              )}
            </div>
          )}

          <div className="space-y-3 text-sm pt-2">
            {[
              [t.settings.quranTextStatus, t.settings.verified],
              [t.settings.wbwStatus, t.settings.bundled],
              [t.settings.bundledAudioStatus, t.settings.bundled],
            ].map(([label, status]) => (
              <div
                key={label}
                className="flex items-start justify-between gap-3 pb-3 border-b border-[#edf2ef] dark:border-[#19362c] last:border-b-0 last:pb-0"
              >
                <span className="text-[#213830] dark:text-[#d5e5de]">
                  {label}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#065f46] dark:text-[#6ee7b7] shrink-0">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{status}</span>
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleViewManifest}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] px-4 min-h-[42px] text-xs sm:text-sm font-medium text-[#065f46] dark:text-[#d4af37] hover:bg-[#eef4f1] dark:hover:bg-[#133329] cursor-pointer"
          >
            <FileJson className="h-4 w-4" />
            <span>{t.settings.manifestTitle}</span>
          </button>

          {manifestJson && (
            <pre
              dir="ltr"
              className="max-h-60 overflow-auto rounded-xl bg-[#071612] text-[#cfe1d9] p-4 text-xs font-mono"
            >
              {manifestJson}
            </pre>
          )}
        </section>
      </div>

      {/* Privacy & Android Packaging */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
            <ShieldCheck className="h-4 w-4 text-[#065f46] dark:text-[#d4af37]" />
            <span>{t.settings.privacyTitle}</span>
          </div>
          <p className="text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] leading-relaxed">
            {t.settings.privacyDesc}
          </p>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
            <Smartphone className="h-4 w-4 text-[#065f46] dark:text-[#d4af37]" />
            <span>{t.settings.androidTitle}</span>
          </div>
          <p className="text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] leading-relaxed">
            {t.settings.androidDesc}
          </p>
        </section>
      </div>
    </div>
  );
};
