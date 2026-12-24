import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  Bell,
  BellOff,
  Loader2,
  Compass,
  Volume2,
  VolumeX,
  Upload,
  Trash2,
  Play,
  Square,
} from 'lucide-react';
import {
  AsrMadhabId,
  CalcMethodId,
  Language,
  PrayerSettings,
} from '../types';
import { Translations } from '../lib/i18n';
import { CITIES } from '../data/cities';
import {
  computePrayerSchedule,
  formatCountdown,
  formatTimeClock,
} from '../lib/prayers';
import {
  deleteCustomAzanFile,
  loadCustomAzanMeta,
  playAzanAlert,
  saveCustomAzanFile,
  stopAzanSound,
} from '../lib/azan';

interface PrayerTimesViewProps {
  t: Translations;
  lang: Language;
  settings: PrayerSettings;
  onUpdateSettings: (next: PrayerSettings) => void;
  onOpenQibla: () => void;
}

const METHODS: CalcMethodId[] = [
  'Karachi',
  'UmmAlQura',
  'MuslimWorldLeague',
  'NorthAmerica',
  'Egyptian',
  'Dubai',
  'Kuwait',
  'Qatar',
  'Singapore',
  'Turkey',
];

export const PrayerTimesView: React.FC<PrayerTimesViewProps> = ({
  t,
  lang,
  settings,
  onUpdateSettings,
  onOpenQibla,
}) => {
  const isUr = lang === 'ur';
  const [now, setNow] = useState(() => new Date());
  const [detecting, setDetecting] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [hasCustomAzan, setHasCustomAzan] = useState(false);
  const [customAzanName, setCustomAzanName] = useState<string | null>(null);
  const [testingSound, setTestingSound] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    loadCustomAzanMeta().then((m) => {
      setHasCustomAzan(m.hasCustom);
      setCustomAzanName(m.fileName);
    });
    return () => {
      window.clearInterval(id);
      stopAzanSound();
    };
  }, []);

  const schedule = computePrayerSchedule(settings, now);

  // Fire Notification + optional Azan audio when prayer minute starts (while app is open)
  useEffect(() => {
    if (!settings.remindersEnabled) return;
    const id = window.setInterval(() => {
      const cur = new Date();
      const prayers: [string, Date][] = [
        [t.prayers.fajr, schedule.fajr],
        [t.prayers.dhuhr, schedule.dhuhr],
        [t.prayers.asr, schedule.asr],
        [t.prayers.maghrib, schedule.maghrib],
        [t.prayers.isha, schedule.isha],
      ];
      for (const [label, time] of prayers) {
        if (
          cur.getHours() === time.getHours() &&
          cur.getMinutes() === time.getMinutes() &&
          cur.getSeconds() === 0
        ) {
          if (
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted'
          ) {
            new Notification(t.appName, {
              body: `${label} · ${formatTimeClock(time)}`,
              icon: '/pwa-192x192.png',
            });
          }
          if (settings.azanSoundEnabled) {
            playAzanAlert().catch(() => {});
          }
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [settings.remindersEnabled, settings.azanSoundEnabled, schedule, t]);

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setGpsError(t.prayers.gpsError);
      return;
    }
    setGpsError(null);
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetecting(false);
        onUpdateSettings({
          ...settings,
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          cityName: `${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`,
          cityNameUr: `${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`,
          usingGPS: true,
          locationConfirmed: true,
        });
      },
      () => {
        setDetecting(false);
        setGpsError(t.prayers.gpsError);
      },
      { timeout: 10000 }
    );
  };

  const handleSelectCity = (cityName: string) => {
    const city = CITIES.find((c) => c.name === cityName);
    if (!city) return;
    setGpsError(null);
    onUpdateSettings({
      ...settings,
      cityName: city.name,
      cityNameUr: city.nameUr,
      latitude: city.latitude,
      longitude: city.longitude,
      method: city.method,
      usingGPS: false,
      locationConfirmed: true,
    });
  };

  const handleToggleReminders = async () => {
    if (settings.remindersEnabled) {
      onUpdateSettings({ ...settings, remindersEnabled: false });
      setNotifStatus(null);
      return;
    }
    if (typeof Notification === 'undefined') {
      setNotifStatus(t.prayers.remindersUnsupported);
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      onUpdateSettings({ ...settings, remindersEnabled: true });
      setNotifStatus(t.prayers.remindersGranted);
    } else {
      setNotifStatus(t.prayers.remindersDenied);
    }
  };

  const handleUploadAzan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await saveCustomAzanFile(file);
    setHasCustomAzan(true);
    setCustomAzanName(file.name);
    onUpdateSettings({ ...settings, azanSoundEnabled: true });
    setNotifStatus(
      isUr
        ? `اذان آڈیو آف لائن محفوظ ہو گئی: ${file.name}`
        : `Custom Azan audio saved offline: ${file.name}`
    );
    e.target.value = '';
  };

  const handleDeleteAzan = async () => {
    stopAzanSound();
    await deleteCustomAzanFile();
    setHasCustomAzan(false);
    setCustomAzanName(null);
    setTestingSound(false);
  };

  const handleTestAzan = async () => {
    if (testingSound) {
      stopAzanSound();
      setTestingSound(false);
      return;
    }
    setTestingSound(true);
    if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      new Notification(t.appName, {
        body: isUr
          ? 'ٹیسٹ نماز یاددہانی اور اذان الرٹ'
          : 'Test Prayer Reminder & Azan Alert',
        icon: '/pwa-192x192.png',
      });
    }
    const kind = await playAzanAlert();
    if (kind === 'chime') {
      window.setTimeout(() => setTestingSound(false), 1600);
    }
  };

  const rows: {
    key: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
    label: string;
    time: Date;
    isNext: boolean;
  }[] = [
    { key: 'fajr', label: t.prayers.fajr, time: schedule.fajr, isNext: schedule.nextName === 'fajr' },
    { key: 'sunrise', label: t.prayers.sunrise, time: schedule.sunrise, isNext: false },
    { key: 'dhuhr', label: t.prayers.dhuhr, time: schedule.dhuhr, isNext: schedule.nextName === 'dhuhr' },
    { key: 'asr', label: t.prayers.asr, time: schedule.asr, isNext: schedule.nextName === 'asr' },
    { key: 'maghrib', label: t.prayers.maghrib, time: schedule.maghrib, isNext: schedule.nextName === 'maghrib' },
    { key: 'isha', label: t.prayers.isha, time: schedule.isha, isNext: schedule.nextName === 'isha' },
  ];

  const displayCity = isUr ? settings.cityNameUr : settings.cityName;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
              lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
            }`}
          >
            {t.prayers.title}
          </h1>
          <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
            {t.prayers.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenQibla}
          className="inline-flex items-center gap-2 rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] bg-white dark:bg-[#0d241d] px-4 min-h-[44px] text-sm font-medium text-[#065f46] dark:text-[#d4af37] hover:border-[#065f46] cursor-pointer"
        >
          <Compass className="h-4 w-4" />
          <span>{t.nav.qibla}</span>
        </button>
      </div>

      {/* Next Prayer Hero Strip */}
      <section className="rounded-3xl bg-[#043628] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <p className="text-xs sm:text-sm text-[#c7e0d6]">
            {t.prayers.nextPrayer} · {displayCity}
            {!settings.locationConfirmed && (
              <span> · {isUr ? 'پہلے لوکیشن منتخب کریں' : 'Confirm location'}</span>
            )}
          </p>
          <div className="mt-1 flex items-baseline gap-4 flex-wrap">
            <h2 className="text-3xl sm:text-4xl font-semibold text-white">
              {t.prayers[schedule.nextName]}
            </h2>
            <span className="text-2xl font-medium text-[#ecd07d] tabular-nums">
              {formatTimeClock(schedule.nextTime)}
            </span>
          </div>
        </div>

        <div className="sm:text-end">
          <p className="text-xs text-[#c7e0d6]">{t.prayers.timeRemaining}</p>
          <p className="mt-1 text-3xl sm:text-4xl font-semibold text-[#ecd07d] tabular-nums">
            {formatCountdown(schedule.msRemaining)}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Timetable */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] overflow-hidden">
          <div className="divide-y divide-[#ebf0ed] dark:divide-[#19362c]">
            {rows.map((row) => (
              <div
                key={row.key}
                className={`px-5 sm:px-6 py-4 flex items-center justify-between gap-4 ${
                  row.isNext
                    ? 'bg-[#e6f3ee] dark:bg-[#143a2e] text-[#065f46] dark:text-[#d4af37]'
                    : 'text-[#0c1f19] dark:text-[#edf3f0]'
                }`}
              >
                <span className="text-base sm:text-lg font-medium">
                  {row.label}
                </span>
                <span className="text-lg sm:text-xl font-semibold tabular-nums">
                  {formatTimeClock(row.time)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Location, Calculation & Azan Notification Controls */}
        <aside className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0]">
                {t.prayers.location}
              </label>
              <button
                type="button"
                onClick={handleUseGPS}
                disabled={detecting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef4f1] dark:bg-[#133329] px-3 min-h-[38px] text-xs font-medium text-[#065f46] dark:text-[#d4af37] cursor-pointer"
              >
                {detecting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MapPin className="h-3.5 w-3.5" />
                )}
                <span>{detecting ? t.prayers.detecting : t.prayers.useGPS}</span>
              </button>
            </div>

            {gpsError && (
              <p className="text-xs text-[#991b1b] dark:text-[#fca5a5]">
                {gpsError}
              </p>
            )}

            <select
              value={settings.usingGPS ? '' : settings.cityName}
              onChange={(e) => handleSelectCity(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#f4f6f5] dark:bg-[#071612] border border-[#dce4e0] dark:border-[#1c3d32] text-sm text-[#0c1f19] dark:text-[#edf3f0]"
            >
              {settings.usingGPS && <option value="">{displayCity}</option>}
              {CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {isUr
                    ? `${c.nameUr} — ${c.countryUr}`
                    : `${c.name}, ${c.country}`}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0]">
              {t.prayers.calculationMethod}
            </label>
            <select
              value={settings.method}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  method: e.target.value as CalcMethodId,
                })
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#f4f6f5] dark:bg-[#071612] border border-[#dce4e0] dark:border-[#1c3d32] text-sm text-[#0c1f19] dark:text-[#edf3f0]"
            >
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {t.prayers.methods[m]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0]">
              {t.prayers.asrMethod}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Hanafi', 'Shafi'] as AsrMadhabId[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, madhab: m })}
                  className={`px-3 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                    settings.madhab === m
                      ? 'bg-[#065f46] border-[#065f46] text-white'
                      : 'border-[#dce4e0] dark:border-[#1c3d32] text-[#3f574f] dark:text-[#b4c8c0]'
                  }`}
                >
                  {m === 'Hanafi' ? t.prayers.hanafi : t.prayers.shafi}
                </button>
              ))}
            </div>
          </div>

          {/* Notification + Azan Audio Controls */}
          <div className="pt-4 border-t border-[#ebf0ed] dark:border-[#19362c] space-y-3">
            <h3 className="text-sm font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
              {isUr ? 'نماز نوٹیفیکیشن اور اذان' : 'Prayer Notification & Azan'}
            </h3>

            <button
              type="button"
              onClick={handleToggleReminders}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 min-h-[44px] text-sm font-medium border transition-colors cursor-pointer ${
                settings.remindersEnabled
                  ? 'bg-[#e6f3ee] dark:bg-[#143a2e] border-[#065f46] dark:border-[#d4af37] text-[#065f46] dark:text-[#d4af37]'
                  : 'border-[#dce4e0] dark:border-[#1c3d32] text-[#3f574f] dark:text-[#b4c8c0]'
              }`}
            >
              {settings.remindersEnabled ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4" />
              )}
              <span>{t.prayers.enableReminders}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  azanSoundEnabled: !settings.azanSoundEnabled,
                })
              }
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 min-h-[44px] text-sm font-medium border transition-colors cursor-pointer ${
                settings.azanSoundEnabled
                  ? 'bg-[#f8f2e1] dark:bg-[#2a2311] border-[#d4af37]/60 text-[#7a5b14] dark:text-[#e5c56b]'
                  : 'border-[#dce4e0] dark:border-[#1c3d32] text-[#546d64] dark:text-[#9cb5ab]'
              }`}
            >
              {settings.azanSoundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              <span>
                {isUr
                  ? settings.azanSoundEnabled
                    ? 'اذان / آواز: چالو ہے'
                    : 'اذان / آواز: بند ہے (صرف نوٹیفیکیشن)'
                  : settings.azanSoundEnabled
                  ? 'Azan / Alert Sound: On'
                  : 'Azan / Alert Sound: Off (Silent)'}
              </span>
            </button>

            {/* Custom Offline Azan Upload */}
            <div className="rounded-xl bg-[#f4f7f5] dark:bg-[#091c16] border border-[#e3eae6] dark:border-[#1c3d32] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#455e55] dark:text-[#b4c8c0] truncate">
                  {hasCustomAzan
                    ? isUr
                      ? `محفوظ اذان: ${customAzanName}`
                      : `Saved Azan: ${customAzanName}`
                    : isUr
                    ? 'مختصر گھنٹی فعال (یا اپنی اذان MP3 شامل کریں)'
                    : 'Gentle chime active (or add your Azan MP3)'}
                </span>
                {hasCustomAzan && (
                  <button
                    type="button"
                    onClick={handleDeleteAzan}
                    className="text-[#991b1b] dark:text-[#fca5a5] shrink-0 cursor-pointer"
                    aria-label={t.common.delete}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/mpeg,audio/mp3,audio/*"
                onChange={handleUploadAzan}
                className="hidden"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] px-3 min-h-[38px] text-xs font-medium text-[#0c1f19] dark:text-[#edf3f0] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isUr ? 'اذان MP3 منتخب کریں' : 'Upload Azan MP3'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleTestAzan}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#065f46] text-white px-3 min-h-[38px] text-xs font-medium cursor-pointer"
                >
                  {testingSound ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                  <span>
                    {testingSound
                      ? isUr
                        ? 'روکیں'
                        : 'Stop'
                      : isUr
                      ? 'اذان ٹیسٹ کریں'
                      : 'Test Alert'}
                  </span>
                </button>
              </div>
            </div>

            {notifStatus && (
              <p className="text-xs text-[#065f46] dark:text-[#6ee7b7]">
                {notifStatus}
              </p>
            )}

            <p className="text-[11px] leading-relaxed text-[#546d64] dark:text-[#9cb5ab]">
              {isUr
                ? 'ویب براؤزر میں نوٹیفیکیشن اور اذان ایپ کھلی ہونے پر بجتی ہے۔ موبائل لاک ہونے پر مستقل اذان کے لیے اینڈرائیڈ APK ورژن میں مقامی نوٹیفیکیشن الارم شامل ہوتا ہے۔'
                : 'In web browsers, notifications and Azan play while the app tab is open. In the packaged Android APK, Capacitor LocalNotifications handles locked-screen background Azan alarms.'}
            </p>
          </div>

          <p className="text-xs text-[#546d64] dark:text-[#9cb5ab]">
            {t.prayers.offlineCalculationNote}
          </p>
        </aside>
      </div>
    </div>
  );
};
