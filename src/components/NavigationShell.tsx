import React, { useEffect, useState } from 'react';
import {
  Home,
  BookOpen,
  Headphones,
  Clock,
  Menu,
  X,
  HeartHandshake,
  CircleDot,
  Compass,
  Bookmark,
  Search,
  Settings,
  Sun,
  Moon,
  Monitor,
  WifiOff,
  Info,
  MessageCircle,
} from 'lucide-react';
import { AppView, Language, ThemeMode } from '../types';
import { Translations } from '../lib/i18n';
import { useOnlineStatus } from '../lib/usePWAInstall';
import { DEVELOPER_INFO } from '../config/developer';
import { AutoSyncProgress, subscribeAutoSync } from '../lib/autoOfflineSync';

interface ShellProps {
  t: Translations;
  lang: Language;
  theme: ThemeMode;
  view: AppView;
  onNavigate: (view: AppView) => void;
  onToggleLanguage: () => void;
  onChangeTheme: (mode: ThemeMode) => void;
  children: React.ReactNode;
}

export const NavigationShell: React.FC<ShellProps> = ({
  t,
  lang,
  theme,
  view,
  onNavigate,
  onToggleLanguage,
  onChangeTheme,
  children,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const [syncProgress, setSyncProgress] = useState<AutoSyncProgress | null>(null);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    return subscribeAutoSync((p) => setSyncProgress(p));
  }, []);

  const syncPct =
    syncProgress && syncProgress.totalItems > 0
      ? Math.min(
          100,
          Math.round((syncProgress.completedItems / syncProgress.totalItems) * 100)
        )
      : 0;
  const waHref = `https://wa.me/${DEVELOPER_INFO.whatsappNumber.replace(
    /[^\d]/g,
    ''
  )}?text=${encodeURIComponent(
    lang === 'ur'
      ? DEVELOPER_INFO.whatsappMessageUr
      : DEVELOPER_INFO.whatsappMessageEn
  )}`;

  const desktopNav: { id: AppView; label: string }[] = [
    { id: 'home', label: t.nav.home },
    { id: 'read', label: t.nav.read },
    { id: 'audio', label: t.nav.audio },
    { id: 'duas', label: t.nav.duas },
    { id: 'prayers', label: t.nav.prayers },
  ];

  const moreItems: {
    id: AppView;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'duas', label: t.nav.duas, icon: HeartHandshake },
    { id: 'tasbeeh', label: t.nav.tasbeeh, icon: CircleDot },
    { id: 'qibla', label: t.nav.qibla, icon: Compass },
    { id: 'bookmarks', label: t.nav.bookmarks, icon: Bookmark },
    { id: 'search', label: t.nav.search, icon: Search },
    { id: 'settings', label: t.nav.settings, icon: Settings },
    {
      id: 'about',
      label: lang === 'ur' ? 'ہمارے بارے میں' : 'About',
      icon: Info,
    },
  ];

  const mobileTabs: {
    id: AppView | 'more';
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'read', label: t.nav.read, icon: BookOpen },
    { id: 'audio', label: t.nav.audio, icon: Headphones },
    { id: 'prayers', label: t.nav.prayers, icon: Clock },
    { id: 'more', label: t.nav.more, icon: Menu },
  ];

  const handleCycleTheme = () => {
    const next: ThemeMode =
      theme === 'light' ? 'dark' : theme === 'dark' ? 'auto' : 'light';
    onChangeTheme(next);
  };

  const ThemeIcon =
    theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;

  const isMoreActive = [
    'duas',
    'tasbeeh',
    'qibla',
    'bookmarks',
    'search',
    'settings',
    'about',
  ].includes(view);

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f5] text-[#0c1f19] dark:bg-[#071612] dark:text-[#edf3f0] islamic-geo-bg">
      {/* Top Bar — clean single row, 3 balanced zones */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/92 dark:bg-[#0a1d17]/92 backdrop-blur-md border-b border-[#dce4e0] dark:border-[#1c3d32]">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              onNavigate('home');
            }}
            className={`text-lg sm:text-xl font-semibold tracking-tight text-[#064e3b] dark:text-[#edf3f0] whitespace-nowrap shrink-0 cursor-pointer ${
              lang === 'en' ? 'font-display-en' : 'font-urdu-ui'
            }`}
          >
            {t.appName}
          </button>

          {/* Zone 2: Desktop concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-6">
            {desktopNav.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#065f46] dark:text-[#d4af37]'
                      : 'text-[#496159] dark:text-[#adc2ba] hover:text-[#0c1f19] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#065f46] dark:bg-[#d4af37]" />
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isMoreActive && view !== 'duas'
                  ? 'text-[#065f46] dark:text-[#d4af37]'
                  : 'text-[#496159] dark:text-[#adc2ba] hover:text-[#0c1f19] dark:hover:text-white'
              }`}
            >
              {t.nav.settings}
              {view === 'settings' && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#065f46] dark:bg-[#d4af37]" />
              )}
            </button>
          </nav>

          {/* Zone 3: Language Switch + Theme Switch */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCycleTheme}
              title={t.settings.themeLabel}
              aria-label={t.settings.themeLabel}
              className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] text-[#354c44] dark:text-[#c7d9d1] hover:bg-[#ebf1ee] dark:hover:bg-[#133229] transition-colors cursor-pointer"
            >
              <ThemeIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleLanguage}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#065f46] text-white text-xs sm:text-sm font-medium hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4af37] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'ur' ? 'English' : 'اردو'}
            </button>
          </div>
        </div>
      </header>

      {/* Compact visible automatic offline sync bar (shows only while syncing or paused offline) */}
      {syncProgress &&
        (syncProgress.status === 'syncing' ||
          syncProgress.status === 'paused-offline') && (
          <div className="bg-[#eaf4ef] dark:bg-[#0f2b22] border-b border-[#cde0d7] dark:border-[#1e4639]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between gap-3 text-[11px] sm:text-xs text-[#0b4a38] dark:text-[#d8ede4]">
              <span className="truncate">
                {syncProgress.status === 'paused-offline'
                  ? lang === 'ur'
                    ? `آف لائن ڈاؤن لوڈ رکا ہوا ہے (${syncProgress.audioCompletedSurahs}/114 سورتیں محفوظ) — انٹرنیٹ آنے پر خودبخود جاری ہوگا`
                    : `Offline sync paused (${syncProgress.audioCompletedSurahs}/114 Surahs saved) — resumes automatically`
                  : syncProgress.phase === 'data'
                  ? lang === 'ur'
                    ? `قرآن متن اور ترجمے آف لائن محفوظ ہو رہے ہیں... ${syncPct}%`
                    : `Saving Quran text & translations offline... ${syncPct}%`
                  : lang === 'ur'
                  ? `آف لائن آڈیو ڈاؤن لوڈ جاری ہے (سورہ ${syncProgress.currentSurah} · ${syncProgress.audioCompletedSurahs}/114 مکمل)`
                  : `Downloading offline audio (Surah ${syncProgress.currentSurah} · ${syncProgress.audioCompletedSurahs}/114 done)`}
              </span>
              <span className="tabular-nums font-semibold shrink-0">
                {syncPct}%
              </span>
            </div>
            <div
              className="h-[3px] w-full bg-[#cfe0d7] dark:bg-[#193b30] overflow-hidden"
              role="progressbar"
              aria-valuenow={syncPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-[#065f46] dark:bg-[#d4af37] transition-all duration-300"
                style={{ width: `${syncPct}%` }}
              />
            </div>
          </div>
        )}

      {/* Non-intrusive offline indicator banner */}
      {!isOnline && (
        <div className="bg-[#f5eed8] dark:bg-[#2d2511] border-b border-[#e4d29b] dark:border-[#534319] px-4 py-2 text-center text-xs sm:text-sm text-[#6b5012] dark:text-[#eed58d]">
          <span className="inline-flex items-center justify-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>{t.common.offlineBanner}</span>
          </span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12">
        {children}
      </main>

      {/* Desktop Quiet Footer */}
      <footer className="hidden lg:block border-t border-[#dce4e0] dark:border-[#1c3d32] bg-white/60 dark:bg-[#0a1d17]/60">
        <div className="mx-auto max-w-7xl px-8 py-6 flex items-center justify-between gap-6 text-xs text-[#546d64] dark:text-[#9cb5ab]">
          <div className="flex items-center gap-3">
            <span className="font-medium text-[#064e3b] dark:text-[#d4af37]">
              {t.appName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t.tagline}</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('search')}
              className="hover:text-[#065f46] dark:hover:text-[#d4af37] transition-colors cursor-pointer"
            >
              {t.nav.search}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('bookmarks')}
              className="hover:text-[#065f46] dark:hover:text-[#d4af37] transition-colors cursor-pointer"
            >
              {t.nav.bookmarks}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tasbeeh')}
              className="hover:text-[#065f46] dark:hover:text-[#d4af37] transition-colors cursor-pointer"
            >
              {t.nav.tasbeeh}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('qibla')}
              className="hover:text-[#065f46] dark:hover:text-[#d4af37] transition-colors cursor-pointer"
            >
              {t.nav.qibla}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hover:text-[#065f46] dark:hover:text-[#d4af37] transition-colors cursor-pointer"
            >
              {t.nav.settings}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-[#065f46] dark:hover:text-[#d4af37] transition-colors cursor-pointer"
            >
              {lang === 'ur' ? 'ہمارے بارے میں' : 'About'}
            </button>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Contact Button */}
      <div className="fixed bottom-20 lg:bottom-6 end-4 lg:end-6 z-40">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          title={`${DEVELOPER_INFO.whatsappDisplay} · ${
            lang === 'ur' ? 'واٹس ایپ رابطہ' : 'WhatsApp Contact'
          }`}
          className="h-12 w-12 lg:h-13 lg:w-13 rounded-full bg-[#25D366] text-white shadow-lg hover:bg-[#1fb858] active:scale-95 transition-all flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#065f46]"
        >
          <MessageCircle className="h-6 w-6 fill-white/15" />
        </a>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (under 15% cap with top bar) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#0a1d17]/95 backdrop-blur-md border-t border-[#dce4e0] dark:border-[#1c3d32] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.id === 'more' ? moreOpen || isMoreActive : view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === 'more') {
                    setMoreOpen((v) => !v);
                  } else {
                    setMoreOpen(false);
                    onNavigate(tab.id);
                  }
                }}
                className={`flex flex-col items-center justify-center min-h-[48px] gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#065f46] dark:text-[#d4af37]'
                    : 'text-[#5a736a] dark:text-[#9cb5ab]'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="text-[11px] font-medium truncate max-w-[68px]">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-[#0d241d] border-t border-[#dce4e0] dark:border-[#1c3d32] p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-[#ccd8d2] dark:bg-[#2a4f42] mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                {t.nav.more}
              </h3>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#546d64] dark:text-[#9cb5ab] hover:bg-[#edf2f0] dark:hover:bg-[#17392e]"
                aria-label={t.home.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onNavigate(item.id);
                    }}
                    className={`flex items-center gap-3 rounded-2xl p-4 min-h-[56px] border text-start transition-colors cursor-pointer ${
                      active
                        ? 'border-[#065f46] dark:border-[#d4af37] bg-[#e6f3ee] dark:bg-[#13382c] text-[#065f46] dark:text-[#d4af37]'
                        : 'border-[#dce4e0] dark:border-[#1c3d32] bg-[#f8faf9] dark:bg-[#0a1d17] text-[#0c1f19] dark:text-[#edf3f0]'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-[#ebf0ed] dark:border-[#1c3d32] flex items-center justify-between">
              <span className="text-sm text-[#546d64] dark:text-[#9cb5ab]">
                {t.settings.themeLabel}
              </span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#eef3f1] dark:bg-[#0a1d17]">
                {(['light', 'dark', 'auto'] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeTheme(mode)}
                    className={`px-3 min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      theme === mode
                        ? 'bg-white dark:bg-[#173a2f] text-[#065f46] dark:text-[#d4af37]'
                        : 'text-[#546d64] dark:text-[#9cb5ab]'
                    }`}
                  >
                    {mode === 'light'
                      ? t.settings.themeLight.split(' ')[0]
                      : mode === 'dark'
                      ? t.settings.themeDark.split(' ')[0]
                      : t.settings.themeAuto.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
