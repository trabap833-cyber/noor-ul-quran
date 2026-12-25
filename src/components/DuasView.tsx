import React, { useMemo, useRef, useState } from 'react';
import { Copy, Check, Volume2, Square } from 'lucide-react';
import { DuaItem, Language } from '../types';
import { Translations } from '../lib/i18n';
import { DAILY_DUAS } from '../data/duas';
import {
  cacheAudioInBackground,
  getDefaultQariId,
  resolveAyahAudioUrl,
} from '../lib/audio';

interface DuasViewProps {
  t: Translations;
  lang: Language;
}

// Map Quranic Duas to their verified Surah, Ayah, and global Ayah number
const VERIFIED_QURAN_DUA_AUDIO: Record<
  string,
  { surah: number; ayah: number; globalAyah: number }
> = {
  'daily-1': { surah: 2, ayah: 201, globalAyah: 208 }, // 2:201 Rabbana atina
  'daily-2': { surah: 20, ayah: 114, globalAyah: 2462 }, // 20:114 Rabbi zidni ilma
  'daily-3': { surah: 17, ayah: 24, globalAyah: 2053 }, // 17:24 Rabbirhamhuma
};

type CategoryFilter = 'all' | DuaItem['category'];

export const DuasView: React.FC<DuasViewProps> = ({ t, lang }) => {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioMsg, setAudioMsg] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const revokeRef = useRef<(() => void) | null>(null);

  const categories: [CategoryFilter, string][] = [
    ['all', t.duas.categories.all],
    ['morning', t.duas.categories.morning],
    ['evening', t.duas.categories.evening],
    ['sleep', t.duas.categories.sleep],
    ['wake', t.duas.categories.wake],
    ['eating', t.duas.categories.eating],
    ['travel', t.duas.categories.travel],
    ['masjid', t.duas.categories.masjid],
    ['daily', t.duas.categories.daily],
  ];

  const filtered = useMemo(
    () =>
      category === 'all'
        ? DAILY_DUAS
        : DAILY_DUAS.filter((d) => d.category === category),
    [category]
  );

  const handleCopy = async (dua: DuaItem) => {
    const text = `${dua.arabic}\n\n${dua.urdu}\n\n${dua.english}\n(${dua.referenceEn})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(dua.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (revokeRef.current) {
      revokeRef.current();
      revokeRef.current = null;
    }
    setPlayingId(null);
  };

  const handlePlayQuranDua = async (duaId: string) => {
    if (playingId === duaId) {
      stopAudio();
      return;
    }
    const mapping = VERIFIED_QURAN_DUA_AUDIO[duaId];
    if (!mapping) return;

    stopAudio();
    setAudioMsg(null);
    setPlayingId(duaId);
    try {
      const duaQari = getDefaultQariId();
      const resolved = await resolveAyahAudioUrl(
        mapping.surah,
        mapping.globalAyah,
        duaQari,
        mapping.ayah
      );
      if (resolved.source === 'network') {
        cacheAudioInBackground(
          duaQari,
          mapping.globalAyah,
          mapping.surah,
          mapping.ayah
        );
      }
      if (resolved.revoke) revokeRef.current = resolved.revoke;
      if (!audioRef.current) audioRef.current = new Audio();
      audioRef.current.src = resolved.url;
      audioRef.current.onended = () => setPlayingId(null);
      audioRef.current.onerror = () => {
        setPlayingId(null);
        setAudioMsg(t.read.audioOfflineError);
      };
      await audioRef.current.play();
    } catch {
      setPlayingId(null);
      setAudioMsg(t.read.audioOfflineError);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1
          className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
            lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
          }`}
        >
          {t.duas.title}
        </h1>
        <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {t.duas.subtitle}
        </p>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap gap-2">
        {categories.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setCategory(key)}
            className={`px-4 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === key
                ? 'bg-[#065f46] border-[#065f46] text-white'
                : 'bg-white dark:bg-[#0d241d] border-[#dce4e0] dark:border-[#1c3d32] text-[#3f574f] dark:text-[#b4c8c0] hover:border-[#065f46]/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {audioMsg && (
        <div className="rounded-xl bg-[#f9eed6] dark:bg-[#2d2410] border border-[#e3c782] dark:border-[#5f4a19] px-4 py-3 text-xs sm:text-sm text-[#6b4d0e] dark:text-[#f2d68a]">
          {audioMsg}
        </div>
      )}

      {/* Duas List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((dua) => {
          const hasVerifiedAudio = Boolean(VERIFIED_QURAN_DUA_AUDIO[dua.id]);
          const isPlaying = playingId === dua.id;
          return (
            <article
              key={dua.id}
              className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                      {lang === 'ur' ? dua.titleUr : dua.titleEn}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#546d64] dark:text-[#9cb5ab]">
                      {t.duas.categories[dua.category]}
                      {dua.repeat ? ` · ${t.duas.repeat}: ${dua.repeat}` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(dua)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[38px] text-xs font-medium text-[#546d64] dark:text-[#9cb5ab] hover:bg-[#eff4f1] dark:hover:bg-[#15342a] transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedId === dua.id ? (
                      <Check className="h-4 w-4 text-[#065f46] dark:text-[#6ee7b7]" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    <span>
                      {copiedId === dua.id ? t.duas.copied : t.duas.copy}
                    </span>
                  </button>
                </div>

                <p
                  dir="rtl"
                  className="font-quran text-right text-2xl sm:text-[26px] leading-[2.25] text-[#064e3b] dark:text-[#f2f7f4] py-2"
                >
                  {dua.arabic}
                </p>

                <p
                  dir="rtl"
                  className="font-urdu-prose text-right text-base sm:text-lg text-[#213830] dark:text-[#d5e5de]"
                >
                  {dua.urdu}
                </p>

                <p
                  dir="ltr"
                  className="text-left text-sm text-[#435a52] dark:text-[#adc2ba] leading-relaxed"
                >
                  {dua.english}
                </p>
              </div>

              <div className="pt-3 border-t border-[#edf2ef] dark:border-[#19362c] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#546d64] dark:text-[#9cb5ab]">
                  {t.duas.reference}:{' '}
                  {lang === 'ur' ? dua.referenceUr : dua.referenceEn}
                </p>

                {hasVerifiedAudio && (
                  <button
                    type="button"
                    onClick={() => handlePlayQuranDua(dua.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 min-h-[38px] text-xs font-medium transition-colors cursor-pointer ${
                      isPlaying
                        ? 'bg-[#065f46] text-white'
                        : 'bg-[#eef4f1] dark:bg-[#133329] text-[#065f46] dark:text-[#d4af37]'
                    }`}
                  >
                    {isPlaying ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isPlaying ? t.duas.stop : t.duas.listenRecitation}
                    </span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <p className="text-xs text-[#546d64] dark:text-[#9cb5ab]">
        {t.duas.audioNote}
      </p>
    </div>
  );
};
