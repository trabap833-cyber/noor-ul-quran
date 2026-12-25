import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  AppSettings,
  AppView,
  BookmarkItem,
  DEFAULT_APP_SETTINGS,
  HistoryItem,
  LastReadPosition,
  NoteItem,
  QuranMeta,
  ThemeMode,
} from './types';
import { TRANSLATIONS } from './lib/i18n';
import {
  loadBookmarks,
  loadHistory,
  loadLastRead,
  loadNotes,
  loadQuranMeta,
  loadSettings,
  saveSettings,
} from './lib/storage';
import { initFullOfflineAudioManifest } from './lib/audio';
import { startAutoOfflineSync } from './lib/autoOfflineSync';
import { NavigationShell } from './components/NavigationShell';
import { HomeView } from './components/HomeView';
import { QuranReaderView } from './components/QuranReaderView';
import { AudioPlayerView } from './components/AudioPlayerView';
import { DuasView } from './components/DuasView';
import { TasbeehView } from './components/TasbeehView';
import { PrayerTimesView } from './components/PrayerTimesView';
import { QiblaView } from './components/QiblaView';
import { BookmarksView } from './components/BookmarksView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { AboutView } from './components/AboutView';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [meta, setMeta] = useState<QuranMeta | null>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [lastRead, setLastRead] = useState<LastReadPosition | null>(null);
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);

  const [view, setView] = useState<AppView>('home');
  const [readerTarget, setReaderTarget] = useState<{
    surah: number | null;
    ayah: number | null;
  }>({ surah: null, ayah: null });
  const [audioTarget, setAudioTarget] = useState<{
    surah: number | null;
    ayahIndex: number | null;
  }>({ surah: null, ayahIndex: null });

  // Apply RTL/LTR language direction immediately
  useEffect(() => {
    const dir = settings.language === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.dir = dir;
    document.documentElement.lang = settings.language;
  }, [settings.language]);

  // Apply Light / Dark / Auto theme accurately with Tailwind v4 @custom-variant dark
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: ThemeMode) => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = mode === 'dark' || (mode === 'auto' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', shouldBeDark ? '#071612' : '#064e3b');
      }
    };
    apply(settings.theme);

    if (settings.theme === 'auto' && typeof window !== 'undefined') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => apply('auto');
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [settings.theme]);

  // Hydrate all local offline data with strict timeouts so APK startup is always instant
  useEffect(() => {
    let cancelled = false;

    const withFallback = <T,>(promise: Promise<T>, fallback: T, ms = 2500): Promise<T> =>
      Promise.race([
        promise.catch(() => fallback),
        new Promise<T>((resolve) => window.setTimeout(() => resolve(fallback), ms)),
      ]);

    const loadMetaFast = async (): Promise<QuranMeta> => {
      try {
        return await Promise.race([
          loadQuranMeta(),
          new Promise<QuranMeta>((_, reject) =>
            window.setTimeout(() => reject(new Error('timeout')), 1800)
          ),
        ]);
      } catch {
        const res = await fetch('/data/meta.json');
        if (!res.ok) throw new Error('Failed to load meta.json');
        return (await res.json()) as QuranMeta;
      }
    };

    Promise.all([
      loadMetaFast(),
      initFullOfflineAudioManifest().catch(() => false),
    ])
      .then(([qMeta]) => {
        if (cancelled) return;
        setMeta(qMeta);
        setLoading(false);

        // Hydrate user records in parallel without blocking the first paint
        Promise.all([
          withFallback(loadSettings(), DEFAULT_APP_SETTINGS),
          withFallback(loadBookmarks(), []),
          withFallback(loadNotes(), []),
          withFallback(loadHistory(), []),
          withFallback(loadLastRead(), null),
        ]).then(([savedSettings, bm, nt, hist, lr]) => {
          if (cancelled) return;
          setSettings(savedSettings);
          setBookmarks(bm);
          setNotes(nt);
          setHistory(hist);
          setLastRead(lr);
        });

        startAutoOfflineSync().catch(() => {});
      })
      .catch(() => {
        if (cancelled) return;
        setBootError(
          settings.language === 'en'
            ? 'Unable to load local Quran dataset.'
            : 'مقامی قرآن ڈیٹا لوڈ نہ ہو سکا۔'
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const updateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next).catch(() => {});
  };

  const handleToggleLanguage = () => {
    updateSettings({
      ...settings,
      language: settings.language === 'ur' ? 'en' : 'ur',
    });
  };

  const handleChangeTheme = (theme: ThemeMode) => {
    updateSettings({ ...settings, theme });
  };

  const handleNavigate = (nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAyahInReader = (surah: number, ayah: number) => {
    setReaderTarget({ surah, ayah });
    setView('read');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueReading = () => {
    if (lastRead) {
      handleOpenAyahInReader(lastRead.surah, lastRead.ayah);
    } else {
      handleOpenAyahInReader(1, 1);
    }
  };

  const handleOpenInAudioPlayer = (surah: number, ayahIndex: number) => {
    setAudioTarget({ surah, ayahIndex });
    setView('audio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const t = TRANSLATIONS[settings.language];

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#f4f6f5] dark:bg-[#071612] text-[#064e3b] dark:text-[#edf3f0]">
        <p className="font-quran text-3xl text-[#064e3b] dark:text-[#ecd07d]">
          {t.bismillah}
        </p>
        <div className="flex items-center gap-2 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{t.common.loading}</span>
        </div>
      </div>
    );
  }

  if (bootError || !meta) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 bg-[#f4f6f5] dark:bg-[#071612] text-center">
        <p className="text-base text-[#7f1d1d] dark:text-[#fca5a5]">
          {bootError || t.common.error}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-5 min-h-[44px] rounded-xl bg-[#065f46] text-white text-sm font-medium cursor-pointer"
        >
          {t.common.retry}
        </button>
      </div>
    );
  }

  return (
    <NavigationShell
      t={t}
      lang={settings.language}
      theme={settings.theme}
      view={view}
      onNavigate={handleNavigate}
      onToggleLanguage={handleToggleLanguage}
      onChangeTheme={handleChangeTheme}
    >
      {view === 'home' && (
        <HomeView
          t={t}
          lang={settings.language}
          meta={meta}
          lastRead={lastRead}
          prayerSettings={settings.prayer}
          bookmarksCount={bookmarks.length}
          onNavigate={handleNavigate}
          onContinueReading={handleContinueReading}
        />
      )}

      {view === 'read' && (
        <QuranReaderView
          t={t}
          lang={settings.language}
          meta={meta}
          initialSurah={readerTarget.surah}
          initialAyah={readerTarget.ayah}
          settings={settings.reader}
          bookmarks={bookmarks}
          notes={notes}
          onUpdateSettings={(nextReader) =>
            updateSettings({ ...settings, reader: nextReader })
          }
          onBookmarksChanged={setBookmarks}
          onNotesChanged={setNotes}
          onLastReadChanged={setLastRead}
          onOpenInAudioPlayer={handleOpenInAudioPlayer}
          onClearInitialTarget={() => setReaderTarget({ surah: null, ayah: null })}
        />
      )}

      {view === 'audio' && (
        <AudioPlayerView
          t={t}
          lang={settings.language}
          meta={meta}
          initialSurah={audioTarget.surah}
          initialAyahIndex={audioTarget.ayahIndex}
          onClearInitialTarget={() =>
            setAudioTarget({ surah: null, ayahIndex: null })
          }
        />
      )}

      {view === 'duas' && <DuasView t={t} lang={settings.language} />}

      {view === 'tasbeeh' && <TasbeehView t={t} lang={settings.language} />}

      {view === 'prayers' && (
        <PrayerTimesView
          t={t}
          lang={settings.language}
          settings={settings.prayer}
          onUpdateSettings={(nextPrayer) =>
            updateSettings({ ...settings, prayer: nextPrayer })
          }
          onOpenQibla={() => handleNavigate('qibla')}
        />
      )}

      {view === 'qibla' && (
        <QiblaView
          t={t}
          lang={settings.language}
          prayerSettings={settings.prayer}
          onUpdateLocation={(nextPrayer) =>
            updateSettings({ ...settings, prayer: nextPrayer })
          }
        />
      )}

      {view === 'bookmarks' && (
        <BookmarksView
          t={t}
          lang={settings.language}
          bookmarks={bookmarks}
          notes={notes}
          history={history}
          lastRead={lastRead}
          onBookmarksChanged={setBookmarks}
          onNotesChanged={setNotes}
          onHistoryChanged={setHistory}
          onOpenAyah={handleOpenAyahInReader}
        />
      )}

      {view === 'search' && (
        <SearchView
          t={t}
          lang={settings.language}
          meta={meta}
          onOpenAyah={handleOpenAyahInReader}
        />
      )}

      {view === 'settings' && (
        <SettingsView
          t={t}
          lang={settings.language}
          meta={meta}
          settings={settings}
          onUpdateSettings={updateSettings}
        />
      )}

      {view === 'about' && <AboutView t={t} lang={settings.language} />}
    </NavigationShell>
  );
}
