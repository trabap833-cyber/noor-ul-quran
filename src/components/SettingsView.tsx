import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  FileJson,
  HardDrive,
  Download,
  X,
} from 'lucide-react';
import {
  AppSettings,
  Language,
  QariId,
  QuranMeta,
  ThemeMode,
} from '../types';
import { Translations } from '../lib/i18n';
import {
  QARI_EDITIONS,
  URDU_AUDIO_EDITION,
  formatBytes,
  formatSpeed,
  isFullOfflinePackReady,
} from '../lib/audio';
import {
  AutoSyncProgress,
  cancelActiveOfflineDownload,
  downloadSurahPack,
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
  const [packQari, setPackQari] = useState<QariId>('ar.alafasy');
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

        {/* Offline Audio & Verified Datasets */}
        <section className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <HardDrive className="h-5 w-5 text-[#065f46] dark:text-[#d4af37]" />
            <h2 className="text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
              {isUr ? 'تیز رفتار آف لائن آڈیو نظام' : 'Fast Offline Audio'}
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] leading-relaxed">
            {isFullOfflinePackReady()
              ? isUr
                ? 'مکمل 114 سورتیں (علی الحذیفی 32 kbps عربی تلاوت) اس APK کے اندر پہلے سے محفوظ ہیں — بغیر انٹرنیٹ فوراً چلیں گی۔ اردو ترجمہ آڈیو اور دوسرے قاری آن لائن چلتے ہی خودبخود محفوظ ہوتے رہیں گے۔'
                : 'All 114 Surahs (Ali Al-Hudhaify 32 kbps Arabic recitation) are pre-bundled inside this APK for instant offline playback. Urdu translation audio and other reciters stream and cache automatically when online.'
              : isUr
              ? 'ایپ کو تیز اور ہلکا رکھنے کے لیے 830 MB آڈیو شروعات میں خودکار ڈاؤن لوڈ نہیں ہوتا۔ جو بھی سورت آپ آن لائن سنیں گے وہ فوراً چلے گی اور خودبخود آف لائن محفوظ ہوتی جائے گی۔ چاہیں تو نیچے سے 5 مشہور سورتیں ایک کلک میں تیز رفتاری سے محفوظ کریں۔'
              : 'To keep the app fast on startup, we do not auto-download 830 MB at launch. Any Surah you play online streams instantly and saves automatically for offline replay. You can also download 5 popular Surahs below with one tap.'}
          </p>

          <div className="rounded-xl bg-[#f4f7f5] dark:bg-[#091c16] border border-[#e3eae6] dark:border-[#1c3d32] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <span className="font-medium text-[#0c1f19] dark:text-[#edf3f0]">
                {isUr
                  ? `آف لائن محفوظ سورتیں: ${syncProgress?.audioCompletedSurahs || 4} / 114`
                  : `Saved offline Surahs: ${syncProgress?.audioCompletedSurahs || 4} / 114`}
              </span>
              {syncProgress && syncProgress.bytesCached > 0 && (
                <span className="tabular-nums text-[#546d64] dark:text-[#9cb5ab]">
                  {formatBytes(syncProgress.bytesCached)}
                </span>
              )}
            </div>

            {isFullOfflinePackReady() && (
              <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#065f46] dark:text-[#6ee7b7]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {isUr
                    ? 'تمام 114 سورتیں (علی الحذیفی) پہلے سے آف لائن محفوظ ہیں — کسی اور قاری کے لیے نیچے سے منتخب کریں۔'
                    : 'All 114 Surahs (Ali Al-Hudhaify) are built in offline — pick any other Qari below to download.'}
                </span>
              </div>
            )}

            {syncProgress?.status === 'syncing' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#065f46] dark:text-[#6ee7b7] tabular-nums">
                  <span>
                    {isUr
                      ? `ڈاؤن لوڈ جاری ہے (سورہ ${syncProgress.currentSurah})`
                      : `Downloading Surah ${syncProgress.currentSurah}`}
                    {syncProgress.speedBps > 0
                      ? ` · ${formatSpeed(syncProgress.speedBps)}`
                      : ''}
                  </span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#dce7e2] dark:bg-[#17362c] overflow-hidden">
                  <div
                    className="h-full bg-[#065f46] dark:bg-[#d4af37] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={cancelActiveOfflineDownload}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] px-3.5 min-h-[38px] text-xs font-medium text-[#546d64] dark:text-[#9cb5ab] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{t.common.cancel}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#546d64] dark:text-[#9cb5ab]">
                    {isUr
                      ? 'کسی اور قاری کی آواز آف لائن ڈاؤن لوڈ کرنے کے لیے منتخب کریں'
                      : 'Choose another Qari to download offline'}
                  </label>
                  <select
                    value={packQari}
                    onChange={(e) => setPackQari(e.target.value as QariId)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] text-sm text-[#0c1f19] dark:text-[#edf3f0]"
                  >
                    {Object.values(QARI_EDITIONS)
                      .filter(
                        (q) =>
                          !(isFullOfflinePackReady() && q.id === 'ar.hudhaify')
                      )
                      .map((q) => (
                        <option key={q.id} value={q.id}>
                          {isUr ? q.labelUr : q.label}
                        </option>
                      ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadSurahPack(undefined, [
                      packQari,
                      URDU_AUDIO_EDITION.id,
                    ])
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#065f46] text-white px-4 min-h-[42px] text-xs sm:text-sm font-medium hover:bg-[#047857] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {isUr
                      ? '5 مشہور سورتیں ڈاؤن لوڈ کریں (اردو ترجمے سمیت)'
                      : 'Download 5 Popular Surahs (with Urdu)'}
                  </span>
                </button>
                <p className="text-[11px] text-[#546d64] dark:text-[#9cb5ab]">
                  {isUr
                    ? 'کسی ایک سورت کو کسی بھی قاری کی آواز میں آف لائن کرنے کے لیے آڈیو پلیئر کھول کر وہ قاری منتخب کریں اور ڈاؤن لوڈ بٹن دبائیں۔'
                    : 'To save any specific Surah in another Qari’s voice, open Audio Player, select that Qari, and tap Download.'}
                </p>
                {syncProgress?.status === 'complete' &&
                  !isFullOfflinePackReady() && (
                    <p className="text-xs text-[#065f46] dark:text-[#6ee7b7]">
                      {isUr
                        ? 'منتخب سورتیں کامیابی سے آف لائن محفوظ ہو گئیں۔'
                        : 'Selected Surahs saved offline successfully.'}
                    </p>
                  )}
                {syncProgress?.status === 'paused-offline' && (
                  <p className="text-xs text-[#991b1b] dark:text-[#fca5a5]">
                    {isUr
                      ? 'انٹرنیٹ کنکشن دستیاب نہیں۔ کنکشن آنے پر دوبارہ دبائیں۔'
                      : 'No internet connection. Please reconnect and try again.'}
                  </p>
                )}
                {syncProgress?.status === 'storage-full' && (
                  <p className="text-xs text-[#991b1b] dark:text-[#fca5a5]">
                    {isUr
                      ? 'آلے کی اسٹوریج بھر گئی ہے۔'
                      : 'Device storage is full.'}
                  </p>
                )}
              </div>
            )}
          </div>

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
