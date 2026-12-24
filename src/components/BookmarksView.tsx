import React, { useState } from 'react';
import {
  Bookmark,
  StickyNote,
  History,
  Trash2,
  BookOpen,
} from 'lucide-react';
import {
  BookmarkItem,
  HistoryItem,
  Language,
  LastReadPosition,
  NoteItem,
} from '../types';
import { Translations } from '../lib/i18n';
import { clearHistory, deleteNote, removeBookmark } from '../lib/storage';

interface BookmarksViewProps {
  t: Translations;
  lang: Language;
  bookmarks: BookmarkItem[];
  notes: NoteItem[];
  history: HistoryItem[];
  lastRead: LastReadPosition | null;
  onBookmarksChanged: (list: BookmarkItem[]) => void;
  onNotesChanged: (list: NoteItem[]) => void;
  onHistoryChanged: (list: HistoryItem[]) => void;
  onOpenAyah: (surah: number, ayah: number) => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  t,
  lang,
  bookmarks,
  notes,
  history,
  lastRead,
  onBookmarksChanged,
  onNotesChanged,
  onHistoryChanged,
  onOpenAyah,
}) => {
  const [tab, setTab] = useState<'bookmarks' | 'notes' | 'history'>('bookmarks');

  const progressPct = lastRead
    ? Math.min(100, Math.round((lastRead.globalAyah / 6236) * 100))
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1
          className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
            lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
          }`}
        >
          {t.bookmarks.title}
        </h1>
        <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {t.bookmarks.subtitle}
        </p>
      </div>

      {/* Reading Progress Summary */}
      {lastRead && (
        <section className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#546d64] dark:text-[#9cb5ab]">
                {t.bookmarks.readingProgress}
              </p>
              <h2 className="mt-0.5 text-lg font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                {lang === 'ur'
                  ? lastRead.surahName
                  : lastRead.surahEnglishName}{' '}
                · {lastRead.surah}:{lastRead.ayah}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenAyah(lastRead.surah, lastRead.ayah)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#065f46] text-white px-4 min-h-[42px] text-sm font-medium hover:bg-[#047857] cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
              <span>{t.bookmarks.openAyah}</span>
            </button>
          </div>
          <div className="h-2 rounded-full bg-[#e6eeea] dark:bg-[#14342a] overflow-hidden">
            <div
              className="h-full bg-[#065f46] dark:bg-[#d4af37] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
            {lastRead.globalAyah} / 6236 {t.read.ayahs} ({progressPct}%) ·{' '}
            {t.read.para} {lastRead.juz} · {t.read.page} {lastRead.page}
          </p>
        </section>
      )}

      {/* Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#e7eeeb] dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32]">
          {(
            [
              ['bookmarks', `${t.bookmarks.tabBookmarks} (${bookmarks.length})`, Bookmark],
              ['notes', `${t.bookmarks.tabNotes} (${notes.length})`, StickyNote],
              ['history', `${t.bookmarks.tabHistory} (${history.length})`, History],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === key
                  ? 'bg-white dark:bg-[#173a2f] text-[#065f46] dark:text-[#d4af37]'
                  : 'text-[#4e675e] dark:text-[#9cb5ab]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {tab === 'history' && history.length > 0 && (
          <button
            type="button"
            onClick={async () => {
              await clearHistory();
              onHistoryChanged([]);
            }}
            className="text-xs font-medium text-[#991b1b] dark:text-[#fca5a5] hover:underline cursor-pointer"
          >
            {t.bookmarks.clearHistory}
          </button>
        )}
      </div>

      {/* Bookmarks Tab */}
      {tab === 'bookmarks' &&
        (bookmarks.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-10 text-center text-sm text-[#546d64] dark:text-[#9cb5ab]">
            {t.bookmarks.emptyBookmarks}
          </div>
        ) : (
          <div className="space-y-3">
            {bookmarks.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <p className="text-xs font-semibold text-[#065f46] dark:text-[#d4af37] tabular-nums">
                    {lang === 'ur' ? b.surahName : b.surahEnglishName} · {b.surah}:
                    {b.ayah}
                  </p>
                  <p
                    dir="rtl"
                    className="font-quran text-xl text-[#0c1f19] dark:text-[#edf3f0] truncate"
                  >
                    {b.arabicSnippet}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenAyah(b.surah, b.ayah)}
                    className="px-4 min-h-[40px] rounded-xl bg-[#065f46] text-white text-xs sm:text-sm font-medium cursor-pointer"
                  >
                    {t.bookmarks.openAyah}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await removeBookmark(b.id);
                      onBookmarksChanged(bookmarks.filter((x) => x.id !== b.id));
                    }}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#991b1b] dark:text-[#fca5a5] hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    aria-label={t.bookmarks.remove}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* Notes Tab */}
      {tab === 'notes' &&
        (notes.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-10 text-center text-sm text-[#546d64] dark:text-[#9cb5ab]">
            {t.bookmarks.emptyNotes}
          </div>
        ) : (
          <div className="space-y-3">
            {notes.map((n) => (
              <div
                key={n.id}
                className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#8c6b1f] dark:text-[#e5c56b] tabular-nums">
                    {lang === 'ur' ? n.surahName : n.surahEnglishName} · {n.surah}:
                    {n.ayah}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenAyah(n.surah, n.ayah)}
                      className="text-xs font-medium text-[#065f46] dark:text-[#d4af37] hover:underline cursor-pointer"
                    >
                      {t.bookmarks.openAyah}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteNote(n.id);
                        onNotesChanged(notes.filter((x) => x.id !== n.id));
                      }}
                      className="text-[#991b1b] dark:text-[#fca5a5] cursor-pointer"
                      aria-label={t.bookmarks.remove}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[#213830] dark:text-[#dceae3] leading-relaxed">
                  {n.text}
                </p>
              </div>
            ))}
          </div>
        ))}

      {/* History Tab */}
      {tab === 'history' &&
        (history.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-10 text-center text-sm text-[#546d64] dark:text-[#9cb5ab]">
            {t.bookmarks.emptyHistory}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] divide-y divide-[#edf2ef] dark:divide-[#19362c]">
            {history.map((h, idx) => (
              <button
                key={`${h.surah}-${h.ayah}-${idx}`}
                type="button"
                onClick={() => onOpenAyah(h.surah, h.ayah)}
                className="w-full text-start px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#f6f9f7] dark:hover:bg-[#112c23] cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                    {lang === 'ur' ? h.surahName : h.surahEnglishName}
                  </p>
                  <p className="text-xs text-[#546d64] dark:text-[#9cb5ab] tabular-nums">
                    {h.surah}:{h.ayah} ·{' '}
                    {new Date(h.timestamp).toLocaleDateString()}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#065f46] dark:text-[#d4af37]">
                  {t.bookmarks.openAyah}
                </span>
              </button>
            ))}
          </div>
        ))}

      <p className="text-xs text-[#546d64] dark:text-[#9cb5ab]">
        {t.bookmarks.savedOnDevice}
      </p>
    </div>
  );
};
