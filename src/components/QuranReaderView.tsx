import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  BookmarkCheck,
  StickyNote,
  Volume2,
  Square,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  Headphones,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  BookmarkItem,
  Language,
  LastReadPosition,
  NoteItem,
  QariId,
  QuranMeta,
  ReaderSettings,
  SurahFull,
  SurahWbwMap,
} from '../types';
import { Translations, formatAyahArabic } from '../lib/i18n';
import {
  deleteNote,
  loadSurah,
  loadSurahWbw,
  saveLastRead,
  saveNote,
  toggleBookmark,
} from '../lib/storage';
import {
  BUNDLED_SURAH_NUMBERS,
  ENGLISH_AUDIO_EDITION,
  QARI_EDITIONS,
  URDU_AUDIO_EDITION,
  cacheAudioInBackground,
  resolveAyahAudioUrl,
} from '../lib/audio';

interface QuranReaderViewProps {
  t: Translations;
  lang: Language;
  meta: QuranMeta;
  initialSurah: number | null;
  initialAyah: number | null;
  settings: ReaderSettings;
  bookmarks: BookmarkItem[];
  notes: NoteItem[];
  onUpdateSettings: (next: ReaderSettings) => void;
  onBookmarksChanged: (list: BookmarkItem[]) => void;
  onNotesChanged: (list: NoteItem[]) => void;
  onLastReadChanged: (pos: LastReadPosition) => void;
  onOpenInAudioPlayer: (surah: number, ayahIndex: number) => void;
  onClearInitialTarget: () => void;
}

export const QuranReaderView: React.FC<QuranReaderViewProps> = ({
  t,
  lang,
  meta,
  initialSurah,
  initialAyah,
  settings,
  bookmarks,
  notes,
  onUpdateSettings,
  onBookmarksChanged,
  onNotesChanged,
  onLastReadChanged,
  onOpenInAudioPlayer,
  onClearInitialTarget,
}) => {
  const isRtl = lang === 'ur';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const [browseTab, setBrowseTab] = useState<'surahs' | 'paras' | 'rukus'>(
    'surahs'
  );
  const [filterText, setFilterText] = useState('');
  const [activeSurahNum, setActiveSurahNum] = useState<number | null>(
    initialSurah
  );
  const [surahData, setSurahData] = useState<SurahFull | null>(null);
  const [wbwData, setWbwData] = useState<SurahWbwMap>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [jumpAyah, setJumpAyah] = useState('');

  // Manual single-clip audio state (NEVER auto-starts!)
  const [playingKey, setPlayingKey] = useState<string | null>(null); // `${globalAyah}:${edition}`
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const revokeRef = useRef<(() => void) | null>(null);

  // Notes inline editor
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [highlightAyah, setHighlightAyah] = useState<number | null>(initialAyah);

  const bookmarkSet = useMemo(
    () => new Set(bookmarks.map((b) => b.id)),
    [bookmarks]
  );
  const noteMap = useMemo(() => {
    const map = new Map<string, NoteItem>();
    notes.forEach((n) => map.set(n.id, n));
    return map;
  }, [notes]);

  const stopManualAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (revokeRef.current) {
      revokeRef.current();
      revokeRef.current = null;
    }
    setPlayingKey(null);
  };

  useEffect(() => {
    return () => {
      stopManualAudio();
    };
  }, []);

  // Respond when Home/Bookmarks/Search navigates directly to a Surah/Ayah
  useEffect(() => {
    if (initialSurah && initialSurah !== activeSurahNum) {
      setActiveSurahNum(initialSurah);
      setHighlightAyah(initialAyah || 1);
    } else if (initialAyah) {
      setHighlightAyah(initialAyah);
    }
  }, [initialSurah, initialAyah]);

  // Load Surah JSON offline from IndexedDB/local cache
  useEffect(() => {
    if (!activeSurahNum) return;
    let cancelled = false;
    stopManualAudio();
    setAudioError(null);
    setLoading(true);
    setError(null);

    Promise.all([loadSurah(activeSurahNum), loadSurahWbw(activeSurahNum)])
      .then(async ([surah, wbw]) => {
        if (cancelled) return;
        setSurahData(surah);
        setWbwData(wbw);
        setLoading(false);

        const targetAyahNum =
          highlightAyah && highlightAyah <= surah.ayahs.length
            ? highlightAyah
            : 1;
        const targetAyah =
          surah.ayahs.find((a) => a.i === targetAyahNum) || surah.ayahs[0];

        if (targetAyah) {
          const pos: LastReadPosition = {
            surah: surah.number,
            ayah: targetAyah.i,
            globalAyah: targetAyah.n,
            juz: targetAyah.j,
            page: targetAyah.p,
            surahName: surah.name,
            surahEnglishName: surah.englishName,
            timestamp: Date.now(),
          };
          await saveLastRead(pos);
          onLastReadChanged(pos);
        }

        if (highlightAyah) {
          window.setTimeout(() => {
            const el = document.getElementById(`ayah-card-${highlightAyah}`);
            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 120);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        onClearInitialTarget();
      })
      .catch(() => {
        if (cancelled) return;
        setError(t.read.loadError);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeSurahNum]);

  const handleOpenSurah = (surahNum: number, ayahNum = 1) => {
    setHighlightAyah(ayahNum);
    setActiveSurahNum(surahNum);
  };

  const handlePlaySingleTrack = async (
    surahNum: number,
    globalAyah: number,
    editionId: string,
    ayahInSurah: number
  ) => {
    const key = `${globalAyah}:${editionId}`;
    if (playingKey === key) {
      stopManualAudio();
      return;
    }

    stopManualAudio();
    setAudioError(null);
    setPlayingKey(key);

    try {
      const resolved = await resolveAyahAudioUrl(
        surahNum,
        globalAyah,
        editionId,
        ayahInSurah
      );
      if (resolved.source === 'network') {
        cacheAudioInBackground(editionId, globalAyah, surahNum, ayahInSurah);
      }
      if (resolved.revoke) revokeRef.current = resolved.revoke;

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const el = audioRef.current;
      el.src = resolved.url;
      el.onended = () => {
        setPlayingKey(null);
      };
      el.onerror = () => {
        setPlayingKey(null);
        setAudioError(t.read.audioOfflineError);
      };
      await el.play();
    } catch {
      setPlayingKey(null);
      setAudioError(t.read.audioOfflineError);
    }
  };

  const handleToggleBookmark = async (ayahIdx: number) => {
    if (!surahData) return;
    const ayah = surahData.ayahs[ayahIdx];
    const id = `${surahData.number}:${ayah.i}`;
    const item: BookmarkItem = {
      id,
      surah: surahData.number,
      ayah: ayah.i,
      globalAyah: ayah.n,
      surahName: surahData.name,
      surahEnglishName: surahData.englishName,
      arabicSnippet: ayah.ar.slice(0, 90),
      createdAt: Date.now(),
    };
    const added = await toggleBookmark(item);
    if (added) {
      onBookmarksChanged([item, ...bookmarks.filter((b) => b.id !== id)]);
    } else {
      onBookmarksChanged(bookmarks.filter((b) => b.id !== id));
    }
  };

  const handleMarkLastRead = async (ayahIdx: number) => {
    if (!surahData) return;
    const ayah = surahData.ayahs[ayahIdx];
    const pos: LastReadPosition = {
      surah: surahData.number,
      ayah: ayah.i,
      globalAyah: ayah.n,
      juz: ayah.j,
      page: ayah.p,
      surahName: surahData.name,
      surahEnglishName: surahData.englishName,
      timestamp: Date.now(),
    };
    await saveLastRead(pos);
    onLastReadChanged(pos);
    setHighlightAyah(ayah.i);
  };

  const handleSaveNote = async (ayahNum: number) => {
    if (!surahData) return;
    const id = `${surahData.number}:${ayahNum}`;
    const trimmed = noteDraft.trim();
    if (!trimmed) {
      await deleteNote(id);
      onNotesChanged(notes.filter((n) => n.id !== id));
    } else {
      const note: NoteItem = {
        id,
        surah: surahData.number,
        ayah: ayahNum,
        surahName: surahData.name,
        surahEnglishName: surahData.englishName,
        text: trimmed,
        updatedAt: Date.now(),
      };
      await saveNote(note);
      onNotesChanged([note, ...notes.filter((n) => n.id !== id)]);
    }
    setEditingNoteId(null);
    setNoteDraft('');
  };

  const filteredSurahs = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return meta.surahs;
    return meta.surahs.filter(
      (s) =>
        String(s.number).includes(q) ||
        s.name.includes(filterText.trim()) ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q)
    );
  }, [meta.surahs, filterText]);

  const handleJumpAyah = (e: React.FormEvent) => {
    e.preventDefault();
    if (!surahData) return;
    const n = Number(jumpAyah);
    if (n >= 1 && n <= surahData.ayahs.length) {
      setHighlightAyah(n);
      const el = document.getElementById(`ayah-card-${n}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setJumpAyah('');
    }
  };

  // ---------- INDEX VIEW (Surah / Para / Ruku Browser) ----------
  if (!activeSurahNum) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1
              className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
                lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
              }`}
            >
              {t.read.title}
            </h1>
            <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
              {t.read.subtitle}
            </p>
          </div>
          <p className="text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
            {t.home.surahsCount} · {t.home.parasCount} · {t.home.ayahsCount}
          </p>
        </div>

        {/* Segmented Tabs + Filter Input */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#e7eeeb] dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] self-start">
            {(
              [
                ['surahs', t.read.browseSurahs],
                ['paras', t.read.browseParas],
                ['rukus', t.read.browseRukus],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setBrowseTab(key)}
                className={`px-4 min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  browseTab === key
                    ? 'bg-white dark:bg-[#173a2f] text-[#065f46] dark:text-[#d4af37]'
                    : 'text-[#4e675e] dark:text-[#9cb5ab] hover:text-[#0c1f19] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {browseTab === 'surahs' && (
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={t.read.filterSurah}
              className="w-full md:w-72 min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] text-sm text-[#0c1f19] dark:text-[#edf3f0] placeholder:text-[#789088] focus:outline-none focus:border-[#065f46] dark:focus:border-[#d4af37]"
            />
          )}
        </div>

        {/* Surahs Grid */}
        {browseTab === 'surahs' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredSurahs.map((s) => (
              <button
                key={s.number}
                type="button"
                onClick={() => handleOpenSurah(s.number, 1)}
                className="group text-start flex items-center justify-between gap-4 rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-4 min-h-[76px] hover:border-[#065f46]/60 dark:hover:border-[#d4af37]/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-[#eef4f1] dark:bg-[#133329] text-[#065f46] dark:text-[#d4af37] font-semibold text-sm flex items-center justify-center shrink-0 tabular-nums">
                    {s.number}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0] truncate">
                      {s.englishName}
                    </h2>
                    <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] truncate tabular-nums">
                      {s.revelationType === 'Meccan'
                        ? t.read.meccan
                        : t.read.medinan}{' '}
                      · {s.numberOfAyahs} {t.read.ayahs} · {t.read.para}{' '}
                      {s.juzStart}
                      {BUNDLED_SURAH_NUMBERS.has(s.number)
                        ? ` · ${t.read.bundledOffline}`
                        : ''}
                    </p>
                  </div>
                </div>
                <span className="font-quran text-2xl text-[#064e3b] dark:text-[#e5c56b] shrink-0">
                  {s.name.replace('سُورَةُ ', '')}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Paras (Juz) Grid */}
        {browseTab === 'paras' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {meta.juzs.map((ref, idx) => {
              const sMeta = meta.surahs[ref.surah - 1];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleOpenSurah(ref.surah, ref.ayah)}
                  className="text-start flex items-center justify-between gap-4 rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-4 min-h-[72px] hover:border-[#065f46]/60 dark:hover:border-[#d4af37]/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="h-11 w-11 rounded-xl bg-[#f8f2e1] dark:bg-[#2c2512] text-[#8c6b1f] dark:text-[#e5c56b] font-semibold text-sm flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                        {t.read.para} {idx + 1}
                      </h2>
                      <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                        {sMeta?.englishName} · {t.home.ayah} {ref.ayah}
                      </p>
                    </div>
                  </div>
                  <span className="font-quran text-xl text-[#064e3b] dark:text-[#e5c56b]">
                    {sMeta?.name.replace('سُورَةُ ', '')}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Rukus List (first 60 + paginated easily by showing grouped scroll) */}
        {browseTab === 'rukus' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {meta.rukus.map((ref, idx) => {
              const sMeta = meta.surahs[ref.surah - 1];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleOpenSurah(ref.surah, ref.ayah)}
                  className="text-start rounded-xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-3 hover:border-[#065f46]/60 dark:hover:border-[#d4af37]/60 transition-colors cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[#065f46] dark:text-[#d4af37] tabular-nums">
                    {t.read.ruku} {idx + 1}
                  </p>
                  <p className="mt-0.5 text-xs text-[#546d64] dark:text-[#9cb5ab] truncate tabular-nums">
                    {sMeta?.englishName} {ref.surah}:{ref.ayah}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ---------- ACTIVE SURAH READING VIEW ----------
  const showBismillahHeader = activeSurahNum !== 1 && activeSurahNum !== 9;
  const surahMeta = meta.surahs[activeSurahNum - 1];

  return (
    <div className="space-y-6">
      {/* Reader Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopManualAudio();
              setActiveSurahNum(null);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] px-3.5 min-h-[44px] text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0] hover:bg-[#edf2f0] dark:hover:bg-[#173a2f] transition-colors shrink-0 cursor-pointer"
          >
            <BackIcon className="h-4 w-4 shrink-0" />
            <span>{t.read.backToIndex}</span>
          </button>

          <div className="min-w-0 px-1">
            <p className="text-sm sm:text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0] truncate">
              {surahMeta?.number}. {surahMeta?.englishName}
            </p>
            <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] truncate tabular-nums">
              {surahMeta?.numberOfAyahs} {t.read.ayahs} · {t.read.para}{' '}
              {surahMeta?.juzStart}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleJumpAyah} className="flex items-center gap-1.5">
            <input
              type="number"
              min={1}
              max={surahMeta?.numberOfAyahs || 286}
              value={jumpAyah}
              onChange={(e) => setJumpAyah(e.target.value)}
              placeholder={t.read.goToAyah}
              className="w-24 min-h-[40px] px-3 rounded-xl bg-[#f4f6f5] dark:bg-[#071612] border border-[#dce4e0] dark:border-[#1c3d32] text-xs sm:text-sm tabular-nums text-[#0c1f19] dark:text-[#edf3f0] focus:outline-none focus:border-[#065f46]"
            />
          </form>

          <button
            type="button"
            onClick={() => onOpenInAudioPlayer(activeSurahNum, 0)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] px-3 min-h-[40px] text-xs sm:text-sm font-medium text-[#065f46] dark:text-[#d4af37] hover:bg-[#e6f3ee] dark:hover:bg-[#14372c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Headphones className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">{t.read.openInAudioPlayer}</span>
          </button>

          <button
            type="button"
            onClick={() => setOptionsOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 min-h-[40px] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              optionsOpen
                ? 'bg-[#065f46] text-white'
                : 'bg-[#eef4f1] dark:bg-[#133329] text-[#065f46] dark:text-[#d4af37] hover:bg-[#dfece6]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span>{t.read.displayOptions}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Display Settings */}
      {optionsOpen && (
        <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="space-y-3">
            <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
              <span>{t.read.urduTranslation}</span>
              <input
                type="checkbox"
                checked={settings.showUrduTranslation}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    showUrduTranslation: e.target.checked,
                  })
                }
                className="h-5 w-5 accent-[#065f46]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
              <span>{t.read.englishTranslation}</span>
              <input
                type="checkbox"
                checked={settings.showEnglishTranslation}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    showEnglishTranslation: e.target.checked,
                  })
                }
                className="h-5 w-5 accent-[#065f46]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
              <span>{t.read.wordByWord}</span>
              <input
                type="checkbox"
                checked={settings.showWordByWord}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    showWordByWord: e.target.checked,
                  })
                }
                className="h-5 w-5 accent-[#065f46]"
              />
            </label>
            {settings.showWordByWord && (
              <div className="flex items-center justify-between gap-3 text-sm pt-1">
                <span className="text-[#546d64] dark:text-[#9cb5ab]">
                  {t.read.wbwLanguage}
                </span>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eef3f1] dark:bg-[#071612]">
                  {(['ur', 'en'] as const).map((wl) => (
                    <button
                      key={wl}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, wbwLang: wl })
                      }
                      className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                        settings.wbwLang === wl
                          ? 'bg-white dark:bg-[#173a2f] text-[#065f46] dark:text-[#d4af37]'
                          : 'text-[#546d64] dark:text-[#9cb5ab]'
                      }`}
                    >
                      {wl === 'ur' ? t.read.urdu : t.read.english}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span>{t.read.arabicSize}</span>
                <span className="tabular-nums text-[#065f46] dark:text-[#d4af37]">
                  {settings.arabicFontSize}px
                </span>
              </div>
              <input
                type="range"
                min={24}
                max={46}
                step={2}
                value={settings.arabicFontSize}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    arabicFontSize: Number(e.target.value),
                  })
                }
                className="w-full accent-[#065f46]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span>{t.read.translationSize}</span>
                <span className="tabular-nums text-[#065f46] dark:text-[#d4af37]">
                  {settings.translationFontSize}px
                </span>
              </div>
              <input
                type="range"
                min={14}
                max={24}
                step={1}
                value={settings.translationFontSize}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    translationFontSize: Number(e.target.value),
                  })
                }
                className="w-full accent-[#065f46]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0]">
              {t.read.qariSelect}
            </label>
            <select
              value={settings.selectedQari}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  selectedQari: e.target.value as QariId,
                })
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#f4f6f5] dark:bg-[#071612] border border-[#dce4e0] dark:border-[#1c3d32] text-sm text-[#0c1f19] dark:text-[#edf3f0]"
            >
              {Object.values(QARI_EDITIONS).map((q) => (
                <option key={q.id} value={q.id}>
                  {lang === 'ur' ? q.labelUr : q.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] pt-1">
              {t.read.autoAudioOffHint}
            </p>
          </div>
        </div>
      )}

      {/* Audio Error Notice */}
      {audioError && (
        <div className="rounded-xl bg-[#f9eed6] dark:bg-[#2d2410] border border-[#e3c782] dark:border-[#5f4a19] px-4 py-3 text-sm text-[#6b4d0e] dark:text-[#f2d68a] flex items-center justify-between gap-3">
          <span>{audioError}</span>
          <button
            type="button"
            onClick={() => setAudioError(null)}
            className="text-xs underline shrink-0 cursor-pointer"
          >
            {t.home.close}
          </button>
        </div>
      )}

      {/* Loading / Error */}
      {loading && (
        <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-12 flex flex-col items-center justify-center gap-3 text-[#546d64] dark:text-[#9cb5ab]">
          <Loader2 className="h-7 w-7 animate-spin text-[#065f46] dark:text-[#d4af37]" />
          <p className="text-sm">{t.read.loadingSurah}</p>
        </div>
      )}

      {error && !loading && (
        <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-10 text-center space-y-4">
          <p className="text-sm text-[#7f1d1d] dark:text-[#fca5a5]">{error}</p>
          <button
            type="button"
            onClick={() => setActiveSurahNum(activeSurahNum)}
            className="px-5 min-h-[44px] rounded-xl bg-[#065f46] text-white text-sm font-medium cursor-pointer"
          >
            {t.common.retry}
          </button>
        </div>
      )}

      {/* Surah Header + Ayahs */}
      {!loading && !error && surahData && (
        <div className="space-y-4">
          {/* Surah Banner */}
          <div className="rounded-3xl bg-[#064e3b] text-white px-6 py-8 text-center">
            <p className="font-quran text-3xl sm:text-4xl text-[#ecd07d]">
              {surahData.name}
            </p>
            <p className="mt-1 text-base font-medium text-white">
              {surahData.englishName} · {surahData.englishNameTranslation}
            </p>
            <p className="mt-1 text-xs text-[#c7e0d6] tabular-nums">
              {surahData.revelationType === 'Meccan'
                ? t.read.meccan
                : t.read.medinan}{' '}
              · {surahData.numberOfAyahs} {t.read.ayahs} · {t.read.para}{' '}
              {surahData.ayahs[0]?.j}
            </p>
            {showBismillahHeader && (
              <p className="mt-6 font-quran text-2xl sm:text-3xl text-white">
                {t.bismillah}
              </p>
            )}
          </div>

          {/* Ayah Cards */}
          <div className="space-y-3.5">
            {surahData.ayahs.map((ayah, idx) => {
              const id = `${surahData.number}:${ayah.i}`;
              const isBookmarked = bookmarkSet.has(id);
              const existingNote = noteMap.get(id);
              const isHighlighted = highlightAyah === ayah.i;
              const arKey = `${ayah.n}:${settings.selectedQari}`;
              const urKey = `${ayah.n}:${URDU_AUDIO_EDITION.id}`;
              const enKey = `${ayah.n}:${ENGLISH_AUDIO_EDITION.id}`;
              const isAnyPlayingHere =
                playingKey === arKey ||
                playingKey === urKey ||
                playingKey === enKey;
              const wbwWords = wbwData[String(ayah.i)] || [];

              return (
                <article
                  key={ayah.n}
                  id={`ayah-card-${ayah.i}`}
                  className={`rounded-2xl bg-white dark:bg-[#0d241d] border p-5 sm:p-6 transition-colors ${
                    isAnyPlayingHere || isHighlighted
                      ? 'border-[#065f46] dark:border-[#d4af37] bg-[#f8fcfa] dark:bg-[#112c23]'
                      : 'border-[#dce4e0] dark:border-[#1c3d32]'
                  }`}
                >
                  {/* Top Metadata + Actions Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#edf2ef] dark:border-[#19362c]">
                    <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                      <button
                        type="button"
                        onClick={() => handleMarkLastRead(idx)}
                        className="font-semibold text-[#065f46] dark:text-[#d4af37] hover:underline cursor-pointer"
                        title={t.bookmarks.lastPosition}
                      >
                        {surahData.number}:{ayah.i}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.read.para} {ayah.j}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.read.ruku} {ayah.r}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.read.page} {ayah.p}
                      </span>
                      {ayah.sj && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#8c6b1f] dark:text-[#e5c56b]">
                            {t.read.sajda}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(idx)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[38px] text-xs font-medium transition-colors cursor-pointer ${
                          isBookmarked
                            ? 'bg-[#e6f3ee] dark:bg-[#163f32] text-[#065f46] dark:text-[#6ee7b7]'
                            : 'text-[#546d64] dark:text-[#9cb5ab] hover:bg-[#eff4f1] dark:hover:bg-[#15342a]'
                        }`}
                        aria-label={
                          isBookmarked ? t.read.bookmarked : t.read.bookmark
                        }
                      >
                        {isBookmarked ? (
                          <BookmarkCheck className="h-4 w-4 shrink-0" />
                        ) : (
                          <Bookmark className="h-4 w-4 shrink-0" />
                        )}
                        <span className="hidden sm:inline">
                          {isBookmarked ? t.read.bookmarked : t.read.bookmark}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (editingNoteId === id) {
                            setEditingNoteId(null);
                          } else {
                            setEditingNoteId(id);
                            setNoteDraft(existingNote?.text || '');
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[38px] text-xs font-medium transition-colors cursor-pointer ${
                          existingNote
                            ? 'bg-[#f8f2e1] dark:bg-[#2c2512] text-[#8c6b1f] dark:text-[#e5c56b]'
                            : 'text-[#546d64] dark:text-[#9cb5ab] hover:bg-[#eff4f1] dark:hover:bg-[#15342a]'
                        }`}
                      >
                        <StickyNote className="h-4 w-4 shrink-0" />
                        <span className="hidden sm:inline">{t.read.addNote}</span>
                      </button>
                    </div>
                  </div>

                  {/* Verified Arabic Uthmani Text */}
                  <p
                    dir="rtl"
                    className="font-quran text-right text-[#0c1f19] dark:text-[#f2f7f4] pt-6 pb-4"
                    style={{ fontSize: `${settings.arabicFontSize}px` }}
                  >
                    {formatAyahArabic(ayah.ar, surahData.number, ayah.i)}
                    <span className="inline-block mx-2 text-[#8c6b1f] dark:text-[#d4af37] text-[0.75em] tabular-nums">
                      ﴿{ayah.i}﴾
                    </span>
                  </p>

                  {/* Word-by-Word Grid (when toggled on) */}
                  {settings.showWordByWord && (
                    <div className="my-4 pt-4 border-t border-dashed border-[#dce4e0] dark:border-[#1f4236]">
                      {wbwWords.length > 0 ? (
                        <div
                          dir="rtl"
                          className="flex flex-wrap gap-2.5 justify-start"
                        >
                          {wbwWords.map(([arW, urM, enM], wIdx) => (
                            <div
                              key={wIdx}
                              className="rounded-xl bg-[#f4f7f5] dark:bg-[#091c16] border border-[#e3eae6] dark:border-[#1c3d32] px-3 py-2 text-center min-w-[72px]"
                            >
                              <p className="font-quran text-xl text-[#064e3b] dark:text-[#edf3f0] leading-normal">
                                {arW}
                              </p>
                              <p
                                dir={settings.wbwLang === 'ur' ? 'rtl' : 'ltr'}
                                className={`mt-1 text-xs text-[#4b635b] dark:text-[#a8c2b8] ${
                                  settings.wbwLang === 'ur'
                                    ? 'font-urdu-ui leading-relaxed'
                                    : ''
                                }`}
                              >
                                {settings.wbwLang === 'ur' ? urM : enM}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#546d64] dark:text-[#9cb5ab]">
                          {t.read.wbwUnavailable}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Urdu Translation */}
                  {settings.showUrduTranslation && (
                    <p
                      dir="rtl"
                      className="font-urdu-prose text-right text-[#213830] dark:text-[#d5e5de] pt-2"
                      style={{ fontSize: `${settings.translationFontSize}px` }}
                    >
                      {ayah.ur}
                    </p>
                  )}

                  {/* English Translation */}
                  {settings.showEnglishTranslation && (
                    <p
                      dir="ltr"
                      className="text-left text-[#3a5249] dark:text-[#b9cfc6] pt-3 leading-relaxed"
                      style={{
                        fontSize: `${Math.max(14, settings.translationFontSize - 2)}px`,
                      }}
                    >
                      {ayah.en}
                    </p>
                  )}

                  {/* Saved Personal Note Display */}
                  {existingNote && editingNoteId !== id && (
                    <div className="mt-4 rounded-xl bg-[#f8f5ec] dark:bg-[#1e1b10] border border-[#e7dcbb] dark:border-[#493c1b] px-4 py-3 text-sm text-[#4a3d1a] dark:text-[#ead8a1]">
                      {existingNote.text}
                    </div>
                  )}

                  {/* Inline Note Editor */}
                  {editingNoteId === id && (
                    <div className="mt-4 rounded-xl bg-[#f4f7f5] dark:bg-[#091c16] border border-[#dce4e0] dark:border-[#1c3d32] p-4 space-y-3">
                      <textarea
                        rows={3}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder={t.read.notePlaceholder}
                        className="w-full rounded-lg bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-3 text-sm text-[#0c1f19] dark:text-[#edf3f0] focus:outline-none focus:border-[#065f46]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveNote(ayah.i)}
                            className="px-4 min-h-[40px] rounded-xl bg-[#065f46] text-white text-xs sm:text-sm font-medium hover:bg-[#047857] cursor-pointer"
                          >
                            {t.read.saveNote}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(null);
                              setNoteDraft('');
                            }}
                            className="px-3 min-h-[40px] rounded-xl text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab] hover:bg-[#e5ede9] dark:hover:bg-[#16362b] cursor-pointer"
                          >
                            {t.read.cancel}
                          </button>
                        </div>
                        {existingNote && (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteNote(id);
                              onNotesChanged(notes.filter((n) => n.id !== id));
                              setEditingNoteId(null);
                              setNoteDraft('');
                            }}
                            className="inline-flex items-center gap-1 px-3 min-h-[40px] rounded-xl text-xs text-[#991b1b] dark:text-[#fca5a5] hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{t.read.deleteNote}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Per-Ayah Manual Audio Controls (Arabic / Urdu / English) */}
                  <div className="mt-5 pt-4 border-t border-[#edf2ef] dark:border-[#19362c] flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handlePlaySingleTrack(
                          surahData.number,
                          ayah.n,
                          settings.selectedQari,
                          ayah.i
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 min-h-[40px] text-xs font-medium transition-colors cursor-pointer ${
                        playingKey === arKey
                          ? 'bg-[#065f46] text-white'
                          : 'bg-[#eef4f1] dark:bg-[#123027] text-[#065f46] dark:text-[#6ee7b7] hover:bg-[#dfece6]'
                      }`}
                    >
                      {playingKey === arKey ? (
                        <Square className="h-3.5 w-3.5 shrink-0 fill-current" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>
                        {playingKey === arKey
                          ? t.read.stopAudio
                          : t.read.playArabic}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handlePlaySingleTrack(
                          surahData.number,
                          ayah.n,
                          URDU_AUDIO_EDITION.id,
                          ayah.i
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 min-h-[40px] text-xs font-medium transition-colors cursor-pointer ${
                        playingKey === urKey
                          ? 'bg-[#8c6b1f] text-white'
                          : 'bg-[#f8f2e1] dark:bg-[#2a2311] text-[#7a5b14] dark:text-[#e5c56b] hover:bg-[#efe6cc]'
                      }`}
                    >
                      {playingKey === urKey ? (
                        <Square className="h-3.5 w-3.5 shrink-0 fill-current" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>
                        {playingKey === urKey
                          ? t.read.stopAudio
                          : t.read.playUrdu}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handlePlaySingleTrack(
                          surahData.number,
                          ayah.n,
                          ENGLISH_AUDIO_EDITION.id,
                          ayah.i
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 min-h-[40px] text-xs font-medium transition-colors cursor-pointer ${
                        playingKey === enKey
                          ? 'bg-[#1f4e5f] text-white'
                          : 'bg-[#edf3f5] dark:bg-[#132930] text-[#285666] dark:text-[#98cedf] hover:bg-[#e0ebef]'
                      }`}
                    >
                      {playingKey === enKey ? (
                        <Square className="h-3.5 w-3.5 shrink-0 fill-current" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>
                        {playingKey === enKey
                          ? t.read.stopAudio
                          : t.read.playEnglish}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Prev / Next Surah Footer */}
          <div className="flex items-center justify-between gap-4 pt-4">
            <button
              type="button"
              disabled={activeSurahNum <= 1}
              onClick={() => handleOpenSurah(activeSurahNum - 1, 1)}
              className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] px-5 min-h-[48px] text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0] disabled:opacity-40 hover:border-[#065f46] cursor-pointer disabled:cursor-not-allowed"
            >
              <PrevIcon className="h-4 w-4" />
              <span>{t.read.prevSurah}</span>
            </button>

            <span className="hidden sm:inline text-xs text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
              {activeSurahNum} / 114
            </span>

            <button
              type="button"
              disabled={activeSurahNum >= 114}
              onClick={() => handleOpenSurah(activeSurahNum + 1, 1)}
              className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] px-5 min-h-[48px] text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0] disabled:opacity-40 hover:border-[#065f46] cursor-pointer disabled:cursor-not-allowed"
            >
              <span>{t.read.nextSurah}</span>
              <NextIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
