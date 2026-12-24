import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Headphones,
  HeartHandshake,
  Compass,
  Clock,
  Bookmark,
  Search,
  CircleDot,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  AppView,
  Language,
  LastReadPosition,
  PrayerSettings,
  QuranMeta,
} from '../types';
import { Translations } from '../lib/i18n';
import {
  computePrayerSchedule,
  formatCountdown,
  formatTimeClock,
} from '../lib/prayers';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  t: Translations;
  lang: Language;
  meta: QuranMeta | null;
  lastRead: LastReadPosition | null;
  prayerSettings: PrayerSettings;
  bookmarksCount: number;
  onNavigate: (view: AppView) => void;
  onContinueReading: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  t,
  lang,
  lastRead,
  prayerSettings,
  bookmarksCount,
  onNavigate,
  onContinueReading,
}) => {
  const [now, setNow] = useState(() => new Date());
  const isRtl = lang === 'ur';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const schedule = computePrayerSchedule(prayerSettings, now);
  const nextPrayerLabel = t.prayers[schedule.nextName];
  const cityLabel =
    lang === 'ur' ? prayerSettings.cityNameUr : prayerSettings.cityName;

  const quickItems: {
    id: AppView;
    title: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
    accent: string;
  }[] = [
    {
      id: 'read',
      title: t.nav.read,
      desc: t.home.readQuranDesc,
      icon: BookOpen,
      accent: 'text-[#065f46] dark:text-[#6ee7b7] bg-[#e6f3ee] dark:bg-[#11352a]',
    },
    {
      id: 'audio',
      title: t.nav.audio,
      desc: t.home.audioQuranDesc,
      icon: Headphones,
      accent: 'text-[#8c6b1f] dark:text-[#e5c56b] bg-[#f8f2e1] dark:bg-[#2c2512]',
    },
    {
      id: 'duas',
      title: t.nav.duas,
      desc: t.home.duasDesc,
      icon: HeartHandshake,
      accent: 'text-[#065f46] dark:text-[#6ee7b7] bg-[#e6f3ee] dark:bg-[#11352a]',
    },
    {
      id: 'tasbeeh',
      title: t.nav.tasbeeh,
      desc: t.home.tasbeehDesc,
      icon: CircleDot,
      accent: 'text-[#8c6b1f] dark:text-[#e5c56b] bg-[#f8f2e1] dark:bg-[#2c2512]',
    },
    {
      id: 'prayers',
      title: t.nav.prayers,
      desc: t.home.prayersDesc,
      icon: Clock,
      accent: 'text-[#065f46] dark:text-[#6ee7b7] bg-[#e6f3ee] dark:bg-[#11352a]',
    },
    {
      id: 'qibla',
      title: t.nav.qibla,
      desc: t.home.qiblaDesc,
      icon: Compass,
      accent: 'text-[#8c6b1f] dark:text-[#e5c56b] bg-[#f8f2e1] dark:bg-[#2c2512]',
    },
    {
      id: 'bookmarks',
      title: t.nav.bookmarks,
      desc:
        bookmarksCount > 0
          ? `${t.home.bookmarksDesc} · ${bookmarksCount}`
          : t.home.bookmarksDesc,
      icon: Bookmark,
      accent: 'text-[#065f46] dark:text-[#6ee7b7] bg-[#e6f3ee] dark:bg-[#11352a]',
    },
    {
      id: 'search',
      title: t.nav.search,
      desc: t.home.searchDesc,
      icon: Search,
      accent: 'text-[#8c6b1f] dark:text-[#e5c56b] bg-[#f8f2e1] dark:bg-[#2c2512]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Sanctuary Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#043628] text-white">
        <img
          src="/src/assets/images/noor_hero_pattern_1798104927573.jpg"
          alt="Emerald and gold Islamic geometric lattice"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#02261c]/95 via-[#043628]/82 to-[#043628]/70" />

        <div className="relative px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16 max-w-4xl">
          <p className="font-quran text-2xl sm:text-4xl text-[#ecd07d] leading-[1.9]">
            {t.bismillah}
          </p>

          <h1
            className={`mt-4 font-semibold tracking-tight text-white text-balance ${
              isRtl
                ? 'font-urdu-prose text-2xl sm:text-4xl leading-[2.05]'
                : 'font-display-en text-3xl sm:text-5xl leading-[1.15]'
            }`}
          >
            {t.home.welcomeTitle}
          </h1>

          <p
            className={`mt-4 text-sm sm:text-base text-[#d9ebe4] max-w-2xl ${
              isRtl ? 'leading-[2.1]' : 'leading-relaxed'
            }`}
          >
            {t.home.welcomeSubtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onContinueReading}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#d4af37] text-[#05241b] font-semibold px-6 min-h-[48px] text-sm sm:text-base hover:bg-[#e1bf54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                {lastRead ? t.home.continueReading : t.home.startReading}
              </span>
              <ArrowIcon className="h-4 w-4 shrink-0" />
            </button>

            <PWAInstallButton t={t} />
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#c2ddd3] tabular-nums">
            <span>{t.home.surahsCount}</span>
            <span aria-hidden="true">·</span>
            <span>{t.home.parasCount}</span>
            <span aria-hidden="true">·</span>
            <span>{t.home.ayahsCount}</span>
            <span aria-hidden="true">·</span>
            <span>{t.home.offlineReady}</span>
          </div>
        </div>
      </section>

      {/* Two-Column Contextual Row: Last Read + Next Prayer */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch">
        <button
          type="button"
          onClick={onContinueReading}
          className="group text-start flex flex-col justify-between rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-6 hover:border-[#065f46]/50 dark:hover:border-[#d4af37]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-start justify-between gap-4 w-full">
            <div>
              <p className="text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab]">
                {t.home.lastReadSurah}
              </p>
              <h2 className="mt-1.5 text-xl sm:text-2xl font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                {lastRead
                  ? lang === 'ur'
                    ? lastRead.surahName
                    : lastRead.surahEnglishName
                  : lang === 'ur'
                  ? 'سُورَةُ ٱلْفَاتِحَةِ'
                  : 'Al-Faatiha'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                {lastRead
                  ? `${t.home.surah} ${lastRead.surah} · ${t.home.ayah} ${lastRead.ayah} · ${t.home.para} ${lastRead.juz}`
                  : `${t.home.surah} 1 · ${t.home.ayah} 1 · ${t.home.para} 1`}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-[#e6f3ee] dark:bg-[#11352a] text-[#065f46] dark:text-[#6ee7b7] flex items-center justify-center shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#ebf0ed] dark:border-[#18352b] flex items-center justify-between text-sm font-medium text-[#065f46] dark:text-[#d4af37]">
            <span>
              {lastRead ? t.home.continueReading : t.home.startReading}
            </span>
            <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('prayers')}
          className="group text-start flex flex-col justify-between rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-6 hover:border-[#065f46]/50 dark:hover:border-[#d4af37]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-start justify-between gap-4 w-full">
            <div>
              <p className="text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab]">
                {t.home.nextPrayer} · {cityLabel}
              </p>
              <div className="mt-1.5 flex items-baseline gap-3 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                  {nextPrayerLabel}
                </h2>
                <span className="text-lg font-medium text-[#065f46] dark:text-[#d4af37] tabular-nums">
                  {formatTimeClock(schedule.nextTime)}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                {t.prayers.timeRemaining}: {formatCountdown(schedule.msRemaining)}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-[#f8f2e1] dark:bg-[#2c2512] text-[#8c6b1f] dark:text-[#e5c56b] flex items-center justify-center shrink-0">
              <Clock className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#ebf0ed] dark:border-[#18352b] flex items-center justify-between text-sm font-medium text-[#065f46] dark:text-[#d4af37]">
            <span>{t.nav.prayers}</span>
            <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
          </div>
        </button>
      </section>

      {/* Quick Access Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
            {t.home.quickAccess}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group text-start rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 hover:border-[#065f46]/50 dark:hover:border-[#d4af37]/50 transition-colors flex flex-col gap-3 min-h-[132px] cursor-pointer"
              >
                <div
                  className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${item.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                    {item.title}
                  </h3>
                  <p
                    className={`mt-1 text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] ${
                      isRtl ? 'leading-[1.9]' : 'leading-snug'
                    }`}
                  >
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
