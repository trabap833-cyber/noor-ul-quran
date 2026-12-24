import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Download,
  CheckCircle2,
  Trash2,
  Loader2,
  RotateCcw,
  HardDrive,
} from 'lucide-react';
import {
  AudioPlaybackMode,
  DownloadedAudioRecord,
  Language,
  QariId,
  QuranMeta,
  SavedAudioPosition,
  SurahFull,
} from '../types';
import { Translations, formatAyahArabic } from '../lib/i18n';
import {
  loadAudioDownloadRecords,
  loadAudioPosition,
  loadSurah,
  saveAudioPosition,
} from '../lib/storage';
import {
  BUNDLED_SURAH_NUMBERS,
  ENGLISH_AUDIO_EDITION,
  QARI_EDITIONS,
  URDU_AUDIO_EDITION,
  cacheAudioInBackground,
  downloadSurahAudioOffline,
  formatBytes,
  isBundledLocalAudio,
  removeSurahAudioOffline,
  resolveAyahAudioUrl,
} from '../lib/audio';
import { AutoSyncProgress, subscribeAutoSync } from '../lib/autoOfflineSync';

interface AudioPlayerViewProps {
  t: Translations;
  lang: Language;
  meta: QuranMeta;
  initialSurah: number | null;
  initialAyahIndex: number | null;
  onClearInitialTarget: () => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5];

export const AudioPlayerView: React.FC<AudioPlayerViewProps> = ({
  t,
  lang,
  meta,
  initialSurah,
  initialAyahIndex,
  onClearInitialTarget,
}) => {
  const [selectedSurahNum, setSelectedSurahNum] = useState<number>(
    initialSurah || 1
  );
  const [qari, setQari] = useState<QariId>('ar.alafasy');
  const [mode, setMode] = useState<AudioPlaybackMode>('ar-ur');
  const [speed, setSpeed] = useState<number>(1);
  const [surahData, setSurahData] = useState<SurahFull | null>(null);
  const [loadingSurah, setLoadingSurah] = useState(true);

  const [ayahIndex, setAyahIndex] = useState<number>(initialAyahIndex || 0);
  const [phase, setPhase] = useState<'ar' | 'tr'>('ar');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [audioSource, setAudioSource] = useState<'local' | 'network' | null>(
    null
  );
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0); // 0..100 for current clip

  // Offline download manager for selected Surah
  const [downloads, setDownloads] = useState<DownloadedAudioRecord[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [dlProgress, setDlProgress] = useState({ done: 0, total: 0, bytes: 0 });
  const [dlError, setDlError] = useState<string | null>(null);
  const [autoSync, setAutoSync] = useState<AutoSyncProgress | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return subscribeAutoSync((p) => setAutoSync(p));
  }, []);

  // Refs for gapless race-free sequential playback
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const revokeRef = useRef<(() => void) | null>(null);
  const sessionIdRef = useRef(0);
  const hydratedRef = useRef(false);

  const stateRef = useRef({
    surahData,
    ayahIndex,
    phase,
    mode,
    qari,
    speed,
  });
  stateRef.current = { surahData, ayahIndex, phase, mode, qari, speed };

  // Load saved position & download records once on mount
  useEffect(() => {
    Promise.all([loadAudioPosition(), loadAudioDownloadRecords()]).then(
      ([saved, dlRecs]) => {
        setDownloads(dlRecs);
        if (!hydratedRef.current) {
          hydratedRef.current = true;
          if (!initialSurah && saved) {
            setSelectedSurahNum(saved.surah);
            setAyahIndex(saved.ayahIndex);
            setPhase(saved.phase);
            setMode(saved.mode);
            setQari(saved.qari);
            setSpeed(saved.speed);
          }
        }
      }
    );
    return () => {
      stopPlayback(false);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (initialSurah) {
      stopPlayback(false);
      setSelectedSurahNum(initialSurah);
      setAyahIndex(initialAyahIndex || 0);
      setPhase(mode === 'ur-only' || mode === 'en-only' ? 'tr' : 'ar');
      setIsFinished(false);
      onClearInitialTarget();
    }
  }, [initialSurah, initialAyahIndex]);

  // Load selected Surah text
  useEffect(() => {
    let cancelled = false;
    setLoadingSurah(true);
    setPlaybackError(null);
    loadSurah(selectedSurahNum)
      .then((s) => {
        if (cancelled) return;
        setSurahData(s);
        setAyahIndex((prev) => (prev >= s.ayahs.length ? 0 : prev));
        setLoadingSurah(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadingSurah(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSurahNum]);

  // Persist position whenever it changes
  useEffect(() => {
    if (!hydratedRef.current || !surahData) return;
    const pos: SavedAudioPosition = {
      surah: surahData.number,
      ayahIndex,
      phase,
      mode,
      qari,
      speed,
      updatedAt: Date.now(),
    };
    saveAudioPosition(pos).catch(() => {});
  }, [surahData, ayahIndex, phase, mode, qari, speed]);

  // Update playbackRate dynamically
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const cleanupAudioElement = () => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.pause();
    }
    if (revokeRef.current) {
      revokeRef.current();
      revokeRef.current = null;
    }
  };

  const stopPlayback = (resetToStart = false) => {
    sessionIdRef.current++;
    cleanupAudioElement();
    setIsPlaying(false);
    setIsPaused(false);
    setProgress(0);
    if (resetToStart) {
      setAyahIndex(0);
      setPhase(
        stateRef.current.mode === 'ur-only' ||
          stateRef.current.mode === 'en-only'
          ? 'tr'
          : 'ar'
      );
      setIsFinished(false);
    }
  };

  const getEditionForPhase = (
    targetMode: AudioPlaybackMode,
    targetPhase: 'ar' | 'tr',
    targetQari: QariId
  ): string => {
    if (targetPhase === 'ar') return targetQari;
    if (targetMode === 'ar-en' || targetMode === 'en-only') {
      return ENGLISH_AUDIO_EDITION.id;
    }
    return URDU_AUDIO_EDITION.id;
  };

  const updateMediaSession = (
    sData: SurahFull,
    idx: number,
    curPhase: 'ar' | 'tr',
    curMode: AudioPlaybackMode
  ) => {
    if (!('mediaSession' in navigator)) return;
    const phaseLabel =
      curPhase === 'ar'
        ? t.audio.phaseArabic
        : curMode === 'ar-en' || curMode === 'en-only'
        ? t.audio.phaseEnglish
        : t.audio.phaseUrdu;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${sData.englishName} — ${t.audio.ayahOf} ${idx + 1}`,
        artist: `${t.appName} · ${phaseLabel}`,
        album: sData.name,
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      navigator.mediaSession.setActionHandler('play', () => handlePlayOrResume());
      navigator.mediaSession.setActionHandler('pause', () => handlePause());
      navigator.mediaSession.setActionHandler('previoustrack', () =>
        handleStepAyah(-1)
      );
      navigator.mediaSession.setActionHandler('nexttrack', () =>
        handleStepAyah(1)
      );
      navigator.mediaSession.setActionHandler('stop', () => stopPlayback(false));
    } catch {
      // Ignore MediaSession errors on older browsers
    }
  };

  const playClip = async (
    targetIdx: number,
    targetPhase: 'ar' | 'tr',
    overrideMode?: AudioPlaybackMode,
    overrideQari?: QariId
  ) => {
    const sData = stateRef.current.surahData;
    if (!sData || targetIdx < 0 || targetIdx >= sData.ayahs.length) return;

    const curMode = overrideMode || stateRef.current.mode;
    const curQari = overrideQari || stateRef.current.qari;

    // Normalize phase against mode
    let effectivePhase: 'ar' | 'tr' = targetPhase;
    if (curMode === 'ar-only') effectivePhase = 'ar';
    if (curMode === 'ur-only' || curMode === 'en-only') effectivePhase = 'tr';

    const mySession = ++sessionIdRef.current;
    cleanupAudioElement();
    setPlaybackError(null);
    setIsFinished(false);
    setAyahIndex(targetIdx);
    setPhase(effectivePhase);
    setProgress(0);

    const ayah = sData.ayahs[targetIdx];
    const editionId = getEditionForPhase(curMode, effectivePhase, curQari);

    try {
      const resolved = await resolveAyahAudioUrl(
        sData.number,
        ayah.n,
        editionId
      );
      if (mySession !== sessionIdRef.current) {
        resolved.revoke?.();
        return;
      }
      if (resolved.revoke) revokeRef.current = resolved.revoke;
      setAudioSource(resolved.source);
      if (resolved.source === 'network') {
        cacheAudioInBackground(editionId, ayah.n);
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const el = audioRef.current;
      el.src = resolved.url;
      el.playbackRate = stateRef.current.speed;

      el.ontimeupdate = () => {
        if (el.duration > 0) {
          setProgress(Math.min(100, (el.currentTime / el.duration) * 100));
        }
      };

      el.onerror = () => {
        if (mySession !== sessionIdRef.current) return;
        setIsPlaying(false);
        setIsPaused(false);
        setPlaybackError(t.audio.errorLoadingAudio);
      };

      el.onended = () => {
        if (mySession !== sessionIdRef.current) return;
        const latest = stateRef.current;
        const activeSurah = latest.surahData;
        if (!activeSurah) return;

        // If mode has both Arabic and Translation, advance ar -> tr -> next ayah
        if (
          (latest.mode === 'ar-ur' || latest.mode === 'ar-en') &&
          effectivePhase === 'ar'
        ) {
          playClip(targetIdx, 'tr', latest.mode, latest.qari);
          return;
        }

        // Advance to next Ayah
        if (targetIdx + 1 < activeSurah.ayahs.length) {
          const nextPhase =
            latest.mode === 'ur-only' || latest.mode === 'en-only' ? 'tr' : 'ar';
          playClip(targetIdx + 1, nextPhase, latest.mode, latest.qari);
        } else {
          setIsPlaying(false);
          setIsPaused(false);
          setIsFinished(true);
          setProgress(100);
        }
      };

      updateMediaSession(sData, targetIdx, effectivePhase, curMode);
      setIsPlaying(true);
      setIsPaused(false);
      await el.play();
    } catch {
      if (mySession !== sessionIdRef.current) return;
      setIsPlaying(false);
      setIsPaused(false);
      setPlaybackError(t.audio.errorLoadingAudio);
    }
  };

  const handlePlayOrResume = () => {
    if (isPaused && audioRef.current && audioRef.current.src) {
      audioRef.current.playbackRate = speed;
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsPaused(false);
        })
        .catch(() => setPlaybackError(t.audio.errorLoadingAudio));
      return;
    }
    const startIdx = isFinished ? 0 : ayahIndex;
    const startPhase =
      mode === 'ur-only' || mode === 'en-only' ? 'tr' : isFinished ? 'ar' : phase;
    playClip(startIdx, startPhase);
  };

  const handlePause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setIsPaused(true);
  };

  const handleStepAyah = (delta: number) => {
    if (!surahData) return;
    const nextIdx = Math.max(
      0,
      Math.min(surahData.ayahs.length - 1, ayahIndex + delta)
    );
    const nextPhase = mode === 'ur-only' || mode === 'en-only' ? 'tr' : 'ar';
    if (isPlaying || isPaused) {
      playClip(nextIdx, nextPhase);
    } else {
      setAyahIndex(nextIdx);
      setPhase(nextPhase);
      setIsFinished(false);
    }
  };

  const handleChangeSurah = (num: number) => {
    stopPlayback(false);
    setSelectedSurahNum(num);
    setAyahIndex(0);
    setPhase(mode === 'ur-only' || mode === 'en-only' ? 'tr' : 'ar');
    setIsFinished(false);
  };

  const handleChangeMode = (nextMode: AudioPlaybackMode) => {
    setMode(nextMode);
    const nextPhase =
      nextMode === 'ur-only' || nextMode === 'en-only' ? 'tr' : 'ar';
    setPhase(nextPhase);
    if (isPlaying) {
      playClip(ayahIndex, nextPhase, nextMode, qari);
    }
  };

  const handleChangeQari = (nextQari: QariId) => {
    setQari(nextQari);
    if (isPlaying && phase === 'ar') {
      playClip(ayahIndex, 'ar', mode, nextQari);
    }
  };

  // Offline Download Status for current Surah + active tracks
  const activeEditionsForSurah = useMemo(() => {
    if (mode === 'ar-ur') return [qari, URDU_AUDIO_EDITION.id];
    if (mode === 'ar-en') return [qari, ENGLISH_AUDIO_EDITION.id];
    if (mode === 'ar-only') return [qari];
    if (mode === 'ur-only') return [URDU_AUDIO_EDITION.id];
    return [ENGLISH_AUDIO_EDITION.id];
  }, [mode, qari]);

  const isCurrentFullyBundled = activeEditionsForSurah.every((ed) =>
    isBundledLocalAudio(selectedSurahNum, ed)
  );

  const isCurrentFullyDownloaded =
    isCurrentFullyBundled ||
    activeEditionsForSurah.every(
      (ed) =>
        isBundledLocalAudio(selectedSurahNum, ed) ||
        downloads.some((d) => d.id === `${selectedSurahNum}:${ed}`)
    );

  const currentDownloadBytes = useMemo(
    () =>
      downloads
        .filter(
          (d) =>
            d.surah === selectedSurahNum &&
            activeEditionsForSurah.includes(d.edition)
        )
        .reduce((sum, d) => sum + d.bytes, 0),
    [downloads, selectedSurahNum, activeEditionsForSurah]
  );

  const handleDownloadOffline = async () => {
    if (!surahData) return;
    setDlError(null);
    setDownloading(true);
    const controller = new AbortController();
    abortRef.current = controller;

    const toDownload = activeEditionsForSurah.filter(
      (ed) => !isBundledLocalAudio(surahData.number, ed)
    );
    const totalFiles = toDownload.length * surahData.ayahs.length;
    let baseDone = 0;
    let totalBytes = 0;

    setDlProgress({ done: 0, total: totalFiles, bytes: 0 });

    try {
      for (const ed of toDownload) {
        const res = await downloadSurahAudioOffline(
          surahData,
          ed,
          (done, _subTotal, bytes) => {
            setDlProgress({
              done: baseDone + done,
              total: totalFiles,
              bytes: totalBytes + bytes,
            });
          },
          controller.signal
        );
        baseDone += surahData.ayahs.length;
        totalBytes += res.bytes;
      }
      const updated = await loadAudioDownloadRecords();
      setDownloads(updated);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setDlError(t.audio.errorLoadingAudio);
      }
    } finally {
      setDownloading(false);
      abortRef.current = null;
    }
  };

  const handleDeleteOffline = async () => {
    if (!surahData) return;
    for (const ed of activeEditionsForSurah) {
      if (!isBundledLocalAudio(surahData.number, ed)) {
        await removeSurahAudioOffline(surahData, ed);
      }
    }
    setDownloads(await loadAudioDownloadRecords());
  };

  const currentAyah = surahData?.ayahs[ayahIndex] || null;
  const surahMeta = meta.surahs[selectedSurahNum - 1];
  const currentPhaseLabel =
    phase === 'ar'
      ? t.audio.phaseArabic
      : mode === 'ar-en' || mode === 'en-only'
      ? t.audio.phaseEnglish
      : t.audio.phaseUrdu;

  const modeOptions: [AudioPlaybackMode, string][] = [
    ['ar-ur', t.audio.modeArUr],
    ['ar-en', t.audio.modeArEn],
    ['ar-only', t.audio.modeArOnly],
    ['ur-only', t.audio.modeUrOnly],
    ['en-only', t.audio.modeEnOnly],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1
          className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
            lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
          }`}
        >
          {t.audio.title}
        </h1>
        <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {t.audio.subtitle}
        </p>
      </div>

      {/* Main Split Sanctuary Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Primary Player Stage */}
        <section className="lg:col-span-8 space-y-5">
          <div className="rounded-3xl bg-[#043628] text-white p-6 sm:p-8 space-y-6">
            {/* Top Info Line */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#c7e0d6]">
              <span className="tabular-nums">
                {surahMeta?.number}. {surahMeta?.englishName} ·{' '}
                {t.audio.ayahOf} {ayahIndex + 1} / {surahMeta?.numberOfAyahs}
              </span>
              <span>
                {currentPhaseLabel}
                {audioSource
                  ? ` · ${
                      audioSource === 'local'
                        ? t.audio.playingFromLocal
                        : t.audio.playingFromNetwork
                    }`
                  : ''}
              </span>
            </div>

            {/* Active Verse Sanctuary Display */}
            <div className="min-h-[190px] flex flex-col justify-center gap-4 text-center py-4 border-y border-white/12">
              {loadingSurah ? (
                <div className="flex items-center justify-center gap-2 text-[#c7e0d6]">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm">{t.common.loading}</span>
                </div>
              ) : isFinished ? (
                <div className="space-y-3">
                  <p className="text-xl font-semibold text-[#ecd07d]">
                    {t.audio.surahComplete}
                  </p>
                  <button
                    type="button"
                    onClick={() => playClip(0, mode === 'ur-only' || mode === 'en-only' ? 'tr' : 'ar')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#d4af37] text-[#05241b] px-5 min-h-[44px] text-sm font-semibold cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{t.audio.replaySurah}</span>
                  </button>
                </div>
              ) : (
                currentAyah && (
                  <>
                    <p
                      dir="rtl"
                      className="font-quran text-2xl sm:text-3xl lg:text-4xl text-white leading-[2.2]"
                    >
                      {formatAyahArabic(
                        currentAyah.ar,
                        surahData?.number || selectedSurahNum,
                        currentAyah.i
                      )}
                    </p>
                    {(mode === 'ar-ur' || mode === 'ur-only') && (
                      <p
                        dir="rtl"
                        className={`font-urdu-prose text-base sm:text-lg leading-[2.1] ${
                          phase === 'tr' ? 'text-[#ecd07d]' : 'text-[#d7ebe3]'
                        }`}
                      >
                        {currentAyah.ur}
                      </p>
                    )}
                    {(mode === 'ar-en' || mode === 'en-only') && (
                      <p
                        dir="ltr"
                        className={`text-sm sm:text-base leading-relaxed ${
                          phase === 'tr' ? 'text-[#ecd07d]' : 'text-[#d7ebe3]'
                        }`}
                      >
                        {currentAyah.en}
                      </p>
                    )}
                  </>
                )
              )}
            </div>

            {/* Progress Bar */}
            <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#d4af37] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Error message if offline without cache */}
            {playbackError && (
              <div className="rounded-xl bg-[#5c3e08]/60 border border-[#d4af37]/40 px-4 py-3 text-xs sm:text-sm text-[#f7e2a0] flex items-center justify-between gap-3">
                <span>{playbackError}</span>
                <button
                  type="button"
                  onClick={handlePlayOrResume}
                  className="underline shrink-0 cursor-pointer"
                >
                  {t.audio.retry}
                </button>
              </div>
            )}

            {/* Primary Transport Controls */}
            <div
              dir="ltr"
              className="flex flex-wrap items-center justify-center gap-3 sm:gap-5"
            >
              <button
                type="button"
                onClick={() => handleStepAyah(-1)}
                disabled={ayahIndex <= 0}
                aria-label={t.audio.previous}
                className="h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
              >
                <SkipBack className="h-5 w-5" />
              </button>

              {isPlaying ? (
                <button
                  type="button"
                  onClick={handlePause}
                  aria-label={t.audio.pause}
                  className="h-16 w-16 rounded-full bg-[#d4af37] text-[#05241b] hover:bg-[#e1bf54] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Pause className="h-7 w-7 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePlayOrResume}
                  aria-label={isPaused ? t.audio.resume : t.audio.play}
                  className="h-16 w-16 rounded-full bg-[#d4af37] text-[#05241b] hover:bg-[#e1bf54] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Play className="h-7 w-7 fill-current ms-0.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => handleStepAyah(1)}
                disabled={
                  !surahData || ayahIndex >= surahData.ayahs.length - 1
                }
                aria-label={t.audio.next}
                className="h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
              >
                <SkipForward className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => stopPlayback(true)}
                aria-label={t.audio.stop}
                className="h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            </div>

            {/* Playback Speed */}
            <div className="flex items-center justify-center gap-2 text-xs">
              <span className="text-[#c7e0d6]">{t.audio.speed}:</span>
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/10">
                {SPEEDS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`px-3 min-h-[34px] rounded-lg tabular-nums font-medium transition-colors cursor-pointer ${
                      speed === sp
                        ? 'bg-[#d4af37] text-[#05241b]'
                        : 'text-[#e1efe9] hover:bg-white/10'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Offline Audio Package Card */}
          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-xl bg-[#eef4f1] dark:bg-[#133329] text-[#065f46] dark:text-[#d4af37] flex items-center justify-center shrink-0">
                  <HardDrive className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                    {surahMeta?.englishName} ·{' '}
                    {isCurrentFullyBundled
                      ? t.audio.bundledOfflineLabel
                      : isCurrentFullyDownloaded
                      ? `${t.audio.downloadedOffline} (${formatBytes(
                          currentDownloadBytes
                        )})`
                      : t.audio.downloadSurahOffline}
                  </h2>
                  <p className="text-xs text-[#546d64] dark:text-[#9cb5ab]">
                    {t.audio.offlineAudioHint}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isCurrentFullyBundled ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#065f46] dark:text-[#6ee7b7]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{t.audio.bundledOfflineLabel}</span>
                  </span>
                ) : isCurrentFullyDownloaded ? (
                  <button
                    type="button"
                    onClick={handleDeleteOffline}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] px-3.5 min-h-[40px] text-xs font-medium text-[#991b1b] dark:text-[#fca5a5] hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{t.audio.deleteDownload}</span>
                  </button>
                ) : downloading ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] px-3.5 min-h-[40px] text-xs font-medium text-[#546d64] dark:text-[#9cb5ab] cursor-pointer"
                  >
                    <span>{t.common.cancel}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDownloadOffline}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#065f46] text-white px-4 min-h-[42px] text-xs sm:text-sm font-medium hover:bg-[#047857] cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>{t.audio.downloadSurahOffline}</span>
                  </button>
                )}
              </div>
            </div>

            {downloading && (
              <div className="space-y-1.5 pt-2">
                <div className="h-2 rounded-full bg-[#e6eeea] dark:bg-[#133329] overflow-hidden">
                  <div
                    className="h-full bg-[#065f46] dark:bg-[#d4af37] transition-all"
                    style={{
                      width: `${
                        dlProgress.total > 0
                          ? (dlProgress.done / dlProgress.total) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                  {t.audio.downloading} {dlProgress.done} / {dlProgress.total} ·{' '}
                  {formatBytes(dlProgress.bytes)}
                </p>
              </div>
            )}

            {dlError && (
              <p className="text-xs text-[#991b1b] dark:text-[#fca5a5]">
                {dlError}
              </p>
            )}

            {autoSync && autoSync.status === 'syncing' && (
              <div className="pt-2 border-t border-[#ebf0ed] dark:border-[#19362c] flex items-center justify-between gap-3 text-xs text-[#065f46] dark:text-[#6ee7b7]">
                <span>
                  {lang === 'ur'
                    ? `خودکار آف لائن آڈیو ڈاؤن لوڈ جاری ہے (سورہ ${autoSync.currentSurah || 1} · ${autoSync.audioCompletedSurahs}/114 سورتیں محفوظ)`
                    : `Auto-downloading offline audio in background (Surah ${autoSync.currentSurah || 1} · ${autoSync.audioCompletedSurahs}/114 saved)`}
                </span>
                <span className="tabular-nums font-medium shrink-0">
                  {formatBytes(autoSync.bytesCached)}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right Controls & Verse Queue */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#546d64] dark:text-[#9cb5ab] mb-1.5">
                {t.audio.selectSurah}
              </label>
              <select
                value={selectedSurahNum}
                onChange={(e) => handleChangeSurah(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#f4f6f5] dark:bg-[#071612] border border-[#dce4e0] dark:border-[#1c3d32] text-sm text-[#0c1f19] dark:text-[#edf3f0]"
              >
                {meta.surahs.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {s.englishName} — {s.name.replace('سُورَةُ ', '')}{' '}
                    ({s.numberOfAyahs})
                    {BUNDLED_SURAH_NUMBERS.has(s.number) ? ' ★' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#546d64] dark:text-[#9cb5ab] mb-1.5">
                {t.audio.selectQari}
              </label>
              <select
                value={qari}
                onChange={(e) => handleChangeQari(e.target.value as QariId)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#f4f6f5] dark:bg-[#071612] border border-[#dce4e0] dark:border-[#1c3d32] text-sm text-[#0c1f19] dark:text-[#edf3f0]"
              >
                {Object.values(QARI_EDITIONS).map((q) => (
                  <option key={q.id} value={q.id}>
                    {lang === 'ur' ? q.labelUr : q.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#546d64] dark:text-[#9cb5ab] mb-1.5">
                {t.audio.playbackMode}
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {modeOptions.map(([mId, mLabel]) => (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => handleChangeMode(mId)}
                    className={`w-full text-start px-3.5 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                      mode === mId
                        ? 'bg-[#e6f3ee] dark:bg-[#143a2e] border-[#065f46] dark:border-[#d4af37] text-[#065f46] dark:text-[#d4af37]'
                        : 'bg-transparent border-[#e4ebe7] dark:border-[#1c3d32] text-[#3f574f] dark:text-[#b4c8c0] hover:bg-[#f4f7f5] dark:hover:bg-[#112c23]'
                    }`}
                  >
                    {mLabel}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-[#546d64] dark:text-[#9cb5ab]">
              {t.audio.positionSaved}
            </p>
          </div>

          {/* Clickable Surah Verse Queue */}
          {surahData && (
            <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#edf2ef] dark:border-[#19362c] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                  {t.audio.playlist}
                </h3>
                <span className="text-xs text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                  {surahData.ayahs.length} {t.read.ayahs}
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#edf2ef] dark:divide-[#19362c]">
                {surahData.ayahs.map((a, idx) => {
                  const active = idx === ayahIndex;
                  return (
                    <button
                      key={a.n}
                      type="button"
                      onClick={() =>
                        playClip(
                          idx,
                          mode === 'ur-only' || mode === 'en-only' ? 'tr' : 'ar'
                        )
                      }
                      className={`w-full text-start px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#e6f3ee] dark:bg-[#143a2e] text-[#065f46] dark:text-[#d4af37]'
                          : 'hover:bg-[#f6f9f7] dark:hover:bg-[#112c23]'
                      }`}
                    >
                      <span className="text-xs font-semibold tabular-nums shrink-0">
                        {surahData.number}:{a.i}
                      </span>
                      <span
                        dir="rtl"
                        className="font-quran text-base truncate text-[#0c1f19] dark:text-[#edf3f0]"
                      >
                        {formatAyahArabic(a.ar, surahData.number, a.i)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
