import { openDB, IDBPDatabase } from 'idb';
import {
  AppSettings,
  BookmarkItem,
  DEFAULT_APP_SETTINGS,
  DownloadedAudioRecord,
  HistoryItem,
  LastReadPosition,
  NoteItem,
  QuranMeta,
  SavedAudioPosition,
  SearchResult,
  SurahFull,
  SurahWbwMap,
  TasbeehState,
} from '../types';

const DB_NAME = 'noor-ul-quran-db';
const DB_VERSION = 1;

interface CompactSurah {
  s: number;
  // [globalNum, numInSurah, juz, page, ruku, sajdaFlag, ar, ur, en]
  a: [number, number, number, number, number, number, string, string, string][];
}

let dbPromise: Promise<IDBPDatabase> | null = null;
let completeQuranCache: CompactSurah[] | null = null;

function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv');
        }
        if (!db.objectStoreNames.contains('surahs')) {
          db.createObjectStore('surahs', { keyPath: 'number' });
        }
        if (!db.objectStoreNames.contains('wbw')) {
          db.createObjectStore('wbw');
        }
        if (!db.objectStoreNames.contains('bookmarks')) {
          db.createObjectStore('bookmarks', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('notes')) {
          db.createObjectStore('notes', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('audioDownloads')) {
          db.createObjectStore('audioDownloads', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

// ---------- Settings ----------
export async function loadSettings(): Promise<AppSettings> {
  try {
    const db = await getDB();
    const saved = (await db.get('kv', 'settings')) as Partial<AppSettings> | undefined;
    if (!saved) {
      // Check quick localStorage fallback for zero-flash initial language/theme
      const lsLang = localStorage.getItem('noor_lang');
      const lsTheme = localStorage.getItem('noor_theme');
      return {
        ...DEFAULT_APP_SETTINGS,
        language: lsLang === 'en' ? 'en' : 'ur',
        theme:
          lsTheme === 'dark' || lsTheme === 'auto' || lsTheme === 'light'
            ? lsTheme
            : 'light',
      };
    }
    return {
      ...DEFAULT_APP_SETTINGS,
      ...saved,
      reader: { ...DEFAULT_APP_SETTINGS.reader, ...(saved.reader || {}) },
      prayer: { ...DEFAULT_APP_SETTINGS.prayer, ...(saved.prayer || {}) },
    };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    localStorage.setItem('noor_lang', settings.language);
    localStorage.setItem('noor_theme', settings.theme);
    const db = await getDB();
    await db.put('kv', settings, 'settings');
  } catch {
    // ignore storage quota errors gracefully
  }
}

// ---------- Quran Meta ----------
export async function loadQuranMeta(): Promise<QuranMeta> {
  try {
    const db = await getDB();
    const cached = (await db.get('kv', 'quran-meta')) as QuranMeta | undefined;
    if (cached && cached.totalSurahs === 114 && cached.totalAyahs === 6236) {
      return cached;
    }
  } catch {
    // Fall through to bundled local JSON fetch
  }
  const res = await fetch('/data/meta.json');
  if (!res.ok) throw new Error('Failed to load Quran metadata');
  const meta = (await res.json()) as QuranMeta;
  getDB()
    .then((db) => db.put('kv', meta, 'quran-meta'))
    .catch(() => {});
  return meta;
}

// ---------- Per-Surah Loader (RAM-friendly for Android) ----------
export async function loadSurah(surahNumber: number): Promise<SurahFull> {
  try {
    const db = await getDB();
    const cached = (await db.get('surahs', surahNumber)) as SurahFull | undefined;
    if (cached && cached.ayahs && cached.ayahs.length > 0) {
      return cached;
    }
  } catch {
    // Fall through to bundled local JSON fetch
  }
  const res = await fetch(`/data/surahs/${surahNumber}.json`);
  if (!res.ok) throw new Error(`Failed to load Surah ${surahNumber}`);
  const data = (await res.json()) as SurahFull;
  getDB()
    .then((db) => db.put('surahs', data))
    .catch(() => {});
  return data;
}

export async function loadSurahWbw(surahNumber: number): Promise<SurahWbwMap> {
  try {
    const db = await getDB();
    const cached = (await db.get('wbw', surahNumber)) as SurahWbwMap | undefined;
    if (cached) return cached;
  } catch {
    // Fall through to bundled local JSON fetch
  }
  const res = await fetch(`/data/wbw/${surahNumber}.json`);
  if (!res.ok) return {};
  const data = (await res.json()) as SurahWbwMap;
  getDB()
    .then((db) => db.put('wbw', data, surahNumber))
    .catch(() => {});
  return data;
}

// ---------- Complete Quran Index for Offline Search ----------
export async function ensureCompleteQuranCached(): Promise<CompactSurah[]> {
  if (completeQuranCache) return completeQuranCache;
  const db = await getDB();
  const stored = (await db.get('kv', 'quran-complete')) as CompactSurah[] | undefined;
  if (stored && stored.length === 114) {
    completeQuranCache = stored;
    return stored;
  }
  const res = await fetch('/data/quran-complete.json');
  if (!res.ok) throw new Error('Failed to load offline Quran search dataset');
  const data = (await res.json()) as CompactSurah[];
  completeQuranCache = data;
  try {
    await db.put('kv', data, 'quran-complete');
  } catch {
    // On very low storage phones, keep in memory for the session
  }
  return data;
}

function stripArabicDiacritics(text: string): string {
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

export async function searchQuranOffline(
  rawQuery: string,
  meta: QuranMeta,
  scope: 'all' | 'surah' | 'ar' | 'ur' | 'en' = 'all',
  limit = 60
): Promise<SearchResult[]> {
  const query = rawQuery.trim();
  if (!query) return [];

  const lower = query.toLowerCase();
  const normalizedAr = stripArabicDiacritics(query);
  const results: SearchResult[] = [];

  // Direct Surah:Ayah jump (e.g., 2:255)
  const verseKeyMatch = query.match(/^(\d{1,3})\s*[:\-]\s*(\d{1,3})$/);
  if (verseKeyMatch) {
    const sNum = Number(verseKeyMatch[1]);
    const aNum = Number(verseKeyMatch[2]);
    if (sNum >= 1 && sNum <= 114) {
      const surah = await loadSurah(sNum);
      const ayah = surah.ayahs.find((a) => a.i === aNum);
      if (ayah) {
        results.push({
          surah: sNum,
          ayah: aNum,
          globalAyah: ayah.n,
          juz: ayah.j,
          ar: ayah.ar,
          ur: ayah.ur,
          en: ayah.en,
          matchType: 'ayah',
        });
        return results;
      }
    }
  }

  // Match Surah names
  if (scope === 'all' || scope === 'surah') {
    for (const s of meta.surahs) {
      const hit =
        String(s.number) === query ||
        s.name.includes(query) ||
        stripArabicDiacritics(s.name).includes(normalizedAr) ||
        s.englishName.toLowerCase().includes(lower) ||
        s.englishNameTranslation.toLowerCase().includes(lower);
      if (hit) {
        const firstAyah = await loadSurah(s.number);
        const a0 = firstAyah.ayahs[0];
        results.push({
          surah: s.number,
          ayah: 1,
          globalAyah: a0.n,
          juz: a0.j,
          ar: a0.ar,
          ur: a0.ur,
          en: a0.en,
          matchType: 'surah',
        });
      }
    }
    if (scope === 'surah') return results.slice(0, limit);
  }

  const all = await ensureCompleteQuranCached();

  for (const sObj of all) {
    for (const row of sObj.a) {
      const [globalAyah, ayahNum, juz, , , , ar, ur, en] = row;
      let matchType: SearchResult['matchType'] | null = null;

      if ((scope === 'all' || scope === 'ar') && normalizedAr.length >= 2) {
        if (ar.includes(query) || stripArabicDiacritics(ar).includes(normalizedAr)) {
          matchType = 'ar';
        }
      }
      if (!matchType && (scope === 'all' || scope === 'ur') && query.length >= 2) {
        if (ur.includes(query)) {
          matchType = 'ur';
        }
      }
      if (!matchType && (scope === 'all' || scope === 'en') && lower.length >= 2) {
        if (en.toLowerCase().includes(lower)) {
          matchType = 'en';
        }
      }

      if (matchType) {
        results.push({
          surah: sObj.s,
          ayah: ayahNum,
          globalAyah,
          juz,
          ar,
          ur,
          en,
          matchType,
        });
        if (results.length >= limit) return results;
      }
    }
  }

  return results;
}

// ---------- Bookmarks ----------
export async function loadBookmarks(): Promise<BookmarkItem[]> {
  const db = await getDB();
  const list = (await db.getAll('bookmarks')) as BookmarkItem[];
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

export async function toggleBookmark(item: BookmarkItem): Promise<boolean> {
  const db = await getDB();
  const existing = await db.get('bookmarks', item.id);
  if (existing) {
    await db.delete('bookmarks', item.id);
    return false;
  }
  await db.put('bookmarks', item);
  return true;
}

export async function removeBookmark(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('bookmarks', id);
}

// ---------- Personal Notes ----------
export async function loadNotes(): Promise<NoteItem[]> {
  const db = await getDB();
  const list = (await db.getAll('notes')) as NoteItem[];
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveNote(note: NoteItem): Promise<void> {
  const db = await getDB();
  await db.put('notes', note);
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('notes', id);
}

// ---------- Last Read & History ----------
export async function loadLastRead(): Promise<LastReadPosition | null> {
  const db = await getDB();
  return ((await db.get('kv', 'last-read')) as LastReadPosition | undefined) || null;
}

export async function saveLastRead(pos: LastReadPosition): Promise<void> {
  const db = await getDB();
  await db.put('kv', pos, 'last-read');
  const hist = ((await db.get('kv', 'history')) as HistoryItem[] | undefined) || [];
  const filtered = hist.filter((h) => !(h.surah === pos.surah && h.ayah === pos.ayah));
  filtered.unshift({
    surah: pos.surah,
    ayah: pos.ayah,
    surahName: pos.surahName,
    surahEnglishName: pos.surahEnglishName,
    timestamp: pos.timestamp,
  });
  await db.put('kv', filtered.slice(0, 40), 'history');
}

export async function loadHistory(): Promise<HistoryItem[]> {
  const db = await getDB();
  return ((await db.get('kv', 'history')) as HistoryItem[] | undefined) || [];
}

export async function clearHistory(): Promise<void> {
  const db = await getDB();
  await db.put('kv', [], 'history');
}

// ---------- Continuous Audio Saved Position ----------
export async function loadAudioPosition(): Promise<SavedAudioPosition | null> {
  const db = await getDB();
  return ((await db.get('kv', 'audio-pos')) as SavedAudioPosition | undefined) || null;
}

export async function saveAudioPosition(pos: SavedAudioPosition): Promise<void> {
  const db = await getDB();
  await db.put('kv', pos, 'audio-pos');
}

// ---------- Tasbeeh ----------
export const DEFAULT_TASBEEH: TasbeehState = {
  selectedZikrId: 'subhanallah',
  count: 0,
  target: 33,
  totalLifetime: 0,
  vibrationEnabled: true,
  history: {},
};

export async function loadTasbeeh(): Promise<TasbeehState> {
  const db = await getDB();
  const saved = (await db.get('kv', 'tasbeeh')) as TasbeehState | undefined;
  return saved ? { ...DEFAULT_TASBEEH, ...saved } : DEFAULT_TASBEEH;
}

export async function saveTasbeeh(state: TasbeehState): Promise<void> {
  const db = await getDB();
  await db.put('kv', state, 'tasbeeh');
}

// ---------- Offline Audio Download Records ----------
export async function loadAudioDownloadRecords(): Promise<DownloadedAudioRecord[]> {
  const db = await getDB();
  return (await db.getAll('audioDownloads')) as DownloadedAudioRecord[];
}

export async function saveAudioDownloadRecord(rec: DownloadedAudioRecord): Promise<void> {
  const db = await getDB();
  await db.put('audioDownloads', rec);
}

export async function deleteAudioDownloadRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('audioDownloads', id);
}
