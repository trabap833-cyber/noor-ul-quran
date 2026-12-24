import React, { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { Language, QuranMeta, SearchResult } from '../types';
import { Translations } from '../lib/i18n';
import { searchQuranOffline } from '../lib/storage';

interface SearchViewProps {
  t: Translations;
  lang: Language;
  meta: QuranMeta;
  onOpenAyah: (surah: number, ayah: number) => void;
}

type Scope = 'all' | 'surah' | 'ar' | 'ur' | 'en';

export const SearchView: React.FC<SearchViewProps> = ({
  t,
  lang,
  meta,
  onOpenAyah,
}) => {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const runSearch = async (q: string, sc: Scope) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const hits = await searchQuranOffline(trimmed, meta, sc, 60);
      setResults(hits);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query, scope);
  };

  const scopes: [Scope, string][] = [
    ['all', t.search.all],
    ['surah', t.search.surahTab],
    ['ar', t.search.arabic],
    ['ur', t.search.urdu],
    ['en', t.search.english],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1
          className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
            lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
          }`}
        >
          {t.search.title}
        </h1>
        <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {t.search.subtitle}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search.placeholder}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#f4f6f5] dark:bg-[#071612] border border-[#dce4e0] dark:border-[#1c3d32] text-sm sm:text-base text-[#0c1f19] dark:text-[#edf3f0] placeholder:text-[#7a9289] focus:outline-none focus:border-[#065f46]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#065f46] text-white px-6 min-h-[48px] text-sm font-medium hover:bg-[#047857] shrink-0 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            <span>{t.nav.search}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {scopes.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setScope(key);
                  if (query.trim()) runSearch(query, key);
                }}
                className={`px-3.5 min-h-[36px] rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  scope === key
                    ? 'bg-[#e6f3ee] dark:bg-[#143a2e] border-[#065f46] dark:border-[#d4af37] text-[#065f46] dark:text-[#d4af37]'
                    : 'border-[#dce4e0] dark:border-[#1c3d32] text-[#546d64] dark:text-[#9cb5ab]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#546d64] dark:text-[#9cb5ab]">
            {t.search.offlineReadyNote}
          </span>
        </div>
      </form>

      {!searched && (
        <p className="text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {t.search.searchHint}
        </p>
      )}

      {loading && (
        <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-10 flex items-center justify-center gap-3 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          <Loader2 className="h-5 w-5 animate-spin text-[#065f46] dark:text-[#d4af37]" />
          <span>{t.search.loadingIndex}</span>
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-10 text-center text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {t.search.noResults}
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
            {results.length} {t.search.resultsCount}
          </p>
          {results.map((r) => {
            const sMeta = meta.surahs[r.surah - 1];
            return (
              <button
                key={`${r.surah}-${r.ayah}`}
                type="button"
                onClick={() => onOpenAyah(r.surah, r.ayah)}
                className="w-full text-start rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-2.5 hover:border-[#065f46]/60 dark:hover:border-[#d4af37]/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs text-[#065f46] dark:text-[#d4af37] font-medium tabular-nums">
                  <span>
                    {sMeta?.englishName} · {r.surah}:{r.ayah}
                  </span>
                  <span>
                    {t.read.para} {r.juz}
                  </span>
                </div>
                <p
                  dir="rtl"
                  className="font-quran text-right text-2xl leading-[2.1] text-[#0c1f19] dark:text-[#f2f7f4]"
                >
                  {r.ar}
                </p>
                <p
                  dir="rtl"
                  className="font-urdu-prose text-right text-sm sm:text-base text-[#2d463d] dark:text-[#cfe1d9]"
                >
                  {r.ur}
                </p>
                <p
                  dir="ltr"
                  className="text-left text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab]"
                >
                  {r.en}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
