export type Language = 'ur' | 'en';
export type ThemeMode = 'light' | 'dark' | 'auto';
export type AppView =
  | 'home'
  | 'read'
  | 'audio'
  | 'duas'
  | 'tasbeeh'
  | 'prayers'
  | 'qibla'
  | 'bookmarks'
  | 'search'
  | 'settings'
  | 'about';

export type AudioPlaybackMode =
  | 'ar-ur'
  | 'ar-en'
  | 'ar-only'
  | 'ur-only'
  | 'en-only';

export type QariId =
  | 'ar.hudhaify'
  | 'ar.alafasy'
  | 'ar.husary'
  | 'ar.minshawi'
  | 'ar.mahermuaiqly';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: 'Meccan' | 'Medinan' | string;
  numberOfAyahs: number;
  juzStart: number;
  pageStart: number;
  rukuStart: number;
}

export interface JuzRef {
  surah: number;
  ayah: number;
}

export interface QuranMeta {
  datasetVersion: string;
  source: string;
  totalSurahs: number;
  totalAyahs: number;
  totalJuz: number;
  totalRukus: number;
  surahs: SurahMeta[];
  juzs: JuzRef[];
  rukus: JuzRef[];
}

export interface AyahData {
  n: number; // global ayah number 1..6236
  i: number; // ayah number inside surah
  j: number; // juz / para 1..30
  p: number; // page 1..604
  r: number; // ruku 1..556
  h?: number; // hizb quarter
  sj?: boolean; // sajda
  ar: string;
  ur: string;
  en: string;
}

export interface SurahFull {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: string;
  numberOfAyahs: number;
  ayahs: AyahData[];
}

// [arabicWord, urduMeaning, englishMeaning]
export type WbwEntry = [string, string, string];
export type SurahWbwMap = Record<string, WbwEntry[]>;

export interface BookmarkItem {
  id: string; // `${surah}:${ayah}`
  surah: number;
  ayah: number;
  globalAyah: number;
  surahName: string;
  surahEnglishName: string;
  arabicSnippet: string;
  createdAt: number;
}

export interface NoteItem {
  id: string; // `${surah}:${ayah}`
  surah: number;
  ayah: number;
  surahName: string;
  surahEnglishName: string;
  text: string;
  updatedAt: number;
}

export interface LastReadPosition {
  surah: number;
  ayah: number;
  globalAyah: number;
  juz: number;
  page: number;
  surahName: string;
  surahEnglishName: string;
  timestamp: number;
}

export interface HistoryItem {
  surah: number;
  ayah: number;
  surahName: string;
  surahEnglishName: string;
  timestamp: number;
}

export interface SavedAudioPosition {
  surah: number;
  ayahIndex: number;
  phase: 'ar' | 'tr';
  mode: AudioPlaybackMode;
  qari: QariId;
  speed: number;
  updatedAt: number;
}

export interface ReaderSettings {
  arabicFontSize: number; // 24..46 px
  translationFontSize: number; // 14..24 px
  showUrduTranslation: boolean;
  showEnglishTranslation: boolean;
  showWordByWord: boolean;
  wbwLang: 'ur' | 'en';
  autoAdvanceReaderAudio: boolean;
  selectedQari: QariId;
}

export interface TasbeehState {
  selectedZikrId: string;
  count: number;
  target: number;
  totalLifetime: number;
  vibrationEnabled: boolean;
  history: Record<string, number>;
}

export type CalcMethodId =
  | 'Karachi'
  | 'MuslimWorldLeague'
  | 'UmmAlQura'
  | 'NorthAmerica'
  | 'Egyptian'
  | 'Dubai'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Turkey';

export type AsrMadhabId = 'Hanafi' | 'Shafi';

export interface PrayerSettings {
  cityName: string;
  cityNameUr: string;
  latitude: number;
  longitude: number;
  method: CalcMethodId;
  madhab: AsrMadhabId;
  remindersEnabled: boolean;
  azanSoundEnabled: boolean;
  usingGPS: boolean;
  locationConfirmed: boolean;
}

export interface DownloadedAudioRecord {
  id: string; // `${surah}:${edition}`
  surah: number;
  edition: string;
  count: number;
  bytes: number;
  downloadedAt: number;
}

export interface SearchResult {
  surah: number;
  ayah: number;
  globalAyah: number;
  juz: number;
  ar: string;
  ur: string;
  en: string;
  matchType: 'surah' | 'ayah' | 'ar' | 'ur' | 'en';
}

export interface AppSettings {
  language: Language;
  theme: ThemeMode;
  reader: ReaderSettings;
  prayer: PrayerSettings;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  language: 'ur',
  theme: 'light',
  reader: {
    arabicFontSize: 32,
    translationFontSize: 18,
    showUrduTranslation: true,
    showEnglishTranslation: false,
    showWordByWord: false,
    wbwLang: 'ur',
    autoAdvanceReaderAudio: false,
    selectedQari: 'ar.alafasy',
  },
  prayer: {
    cityName: 'Karachi',
    cityNameUr: 'کراچی',
    latitude: 24.8607,
    longitude: 67.0011,
    method: 'Karachi',
    madhab: 'Hanafi',
    remindersEnabled: false,
    azanSoundEnabled: true,
    usingGPS: false,
    locationConfirmed: false,
  },
};

export interface DuaItem {
  id: string;
  category:
    | 'morning'
    | 'evening'
    | 'sleep'
    | 'wake'
    | 'eating'
    | 'travel'
    | 'masjid'
    | 'daily';
  titleUr: string;
  titleEn: string;
  arabic: string;
  urdu: string;
  english: string;
  referenceUr: string;
  referenceEn: string;
  repeat?: string;
}

export interface CityOption {
  name: string;
  nameUr: string;
  country: string;
  countryUr: string;
  latitude: number;
  longitude: number;
  method: CalcMethodId;
}
