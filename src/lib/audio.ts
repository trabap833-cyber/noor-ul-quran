import { QariId, SurahFull } from '../types';
import { isNativeCapacitor } from './platform';
import {
  deleteAudioDownloadRecord,
  saveAudioDownloadRecord,
} from './storage';

export const AUDIO_CACHE_NAME = 'noor-quran-audio-v2';

// Surahs whose Arabic (Alafasy), Urdu (Shamshad Ali Khan), and English (Ibrahim Walk)
// MP3 files are physically bundled inside public/audio/ for immediate cold offline playback.
export const BUNDLED_SURAH_NUMBERS = new Set([1, 112, 113, 114]);

// Frequently recited Surahs offered as a fast one-tap offline pack on Web/PWA
export const POPULAR_SURAH_NUMBERS = [36, 67, 55, 56, 18];

// Flag set dynamically at startup when the full 114-Surah 32kbps offline pack
// (dist/audio/ar.hudhaify/manifest.json) is physically bundled inside the Android APK.
let fullOfflineHudhaifyReady = false;
let fullOfflineManifestChecked = false;
let fullOfflineBytes = 0;

export async function initFullOfflineAudioManifest(): Promise<boolean> {
  if (fullOfflineManifestChecked) return fullOfflineHudhaifyReady;
  fullOfflineManifestChecked = true;
  // Only check inside native Capacitor APK so Web/PWA never logs a 404 request
  if (!isNativeCapacitor()) return false;

  try {
    const res = await fetch('/audio/ar.hudhaify/manifest.json');
    if (!res.ok) return false;
    const data = (await res.json()) as {
      edition?: string;
      complete?: boolean;
      files?: number;
      bytes?: number;
    };
    if (data.edition === 'ar.hudhaify' && data.complete === true && (data.files || 0) >= 6236) {
      fullOfflineHudhaifyReady = true;
      fullOfflineBytes = data.bytes || 0;
    }
  } catch {
    fullOfflineHudhaifyReady = false;
  }
  return fullOfflineHudhaifyReady;
}

export function isFullOfflinePackReady(): boolean {
  return fullOfflineHudhaifyReady;
}

export function getFullOfflinePackBytes(): number {
  return fullOfflineBytes;
}

export function getDefaultQariId(): QariId {
  return fullOfflineHudhaifyReady ? 'ar.hudhaify' : 'ar.alafasy';
}

export interface AudioEdition {
  id: string;
  label: string;
  labelUr: string;
  /** Verified CORS-enabled EveryAyah HTTP/2 CDN folder (SSSAAA.mp3 format) */
  everyAyahBase: string;
  /** Fallback global-ayah CDN base (used only if ayahInSurah is omitted) */
  legacyGlobalBase: string;
  bitrateLabel: string;
}

export const QARI_EDITIONS: Record<QariId, AudioEdition> = {
  'ar.hudhaify': {
    id: 'ar.hudhaify',
    label: 'Ali Al-Hudhaify (Compact 32 kbps)',
    labelUr: 'علی الحذیفی (مکمل آف لائن · 32 kbps)',
    everyAyahBase: 'https://everyayah.com/data/Hudhaify_32kbps/',
    legacyGlobalBase: 'https://everyayah.com/data/Hudhaify_32kbps/',
    bitrateLabel: '32 kbps',
  },
  'ar.alafasy': {
    id: 'ar.alafasy',
    label: 'Mishary Rashid Alafasy',
    labelUr: 'مشاري راشد العفاسي',
    everyAyahBase: 'https://everyayah.com/data/Alafasy_64kbps/',
    legacyGlobalBase: 'https://cdn.islamic.network/quran/audio/64/ar.alafasy/',
    bitrateLabel: '64 kbps',
  },
  'ar.husary': {
    id: 'ar.husary',
    label: 'Mahmoud Khalil Al-Husary',
    labelUr: 'محمود خليل الحصري',
    everyAyahBase: 'https://everyayah.com/data/Husary_64kbps/',
    legacyGlobalBase: 'https://cdn.islamic.network/quran/audio/64/ar.husary/',
    bitrateLabel: '64 kbps',
  },
  'ar.minshawi': {
    id: 'ar.minshawi',
    label: 'Muhammad Siddiq Al-Minshawi',
    labelUr: 'محمد صديق المنشاوي',
    everyAyahBase: 'https://everyayah.com/data/Minshawy_Murattal_128kbps/',
    legacyGlobalBase: 'https://cdn.islamic.network/quran/audio/128/ar.minshawi/',
    bitrateLabel: '128 kbps',
  },
  'ar.mahermuaiqly': {
    id: 'ar.mahermuaiqly',
    label: 'Maher Al Muaiqly',
    labelUr: 'ماهر المعيقلي',
    everyAyahBase: 'https://everyayah.com/data/Maher_AlMuaiqly_64kbps/',
    legacyGlobalBase: 'https://cdn.islamic.network/quran/audio/64/ar.mahermuaiqly/',
    bitrateLabel: '64 kbps',
  },
};

export const URDU_AUDIO_EDITION: AudioEdition = {
  id: 'ur.khan',
  label: 'Shamshad Ali Khan (Urdu)',
  labelUr: 'شمشاد علی خان (اردو ترجمہ)',
  // 46 kbps HTTP/2 BunnyCDN with CORS `*` — ~30% smaller than 64 kbps
  everyAyahBase:
    'https://everyayah.com/data/translations/urdu_shamshad_ali_khan_46kbps/',
  legacyGlobalBase: 'https://cdn.islamic.network/quran/audio/64/ur.khan/',
  bitrateLabel: '46 kbps',
};

export const ENGLISH_AUDIO_EDITION: AudioEdition = {
  id: 'en.walk',
  label: 'Ibrahim Walk (English)',
  labelUr: 'ابراہیم واک (انگریزی ترجمہ)',
  everyAyahBase:
    'https://everyayah.com/data/English/Sahih_Intnl_Ibrahim_Walk_192kbps/',
  legacyGlobalBase: 'https://cdn.islamic.network/quran/audio/192/en.walk/',
  bitrateLabel: '192 kbps',
};

export function getEditionInfo(editionId: string): AudioEdition {
  if (editionId === URDU_AUDIO_EDITION.id) return URDU_AUDIO_EDITION;
  if (editionId === ENGLISH_AUDIO_EDITION.id) return ENGLISH_AUDIO_EDITION;
  return QARI_EDITIONS[editionId as QariId] || QARI_EDITIONS['ar.alafasy'];
}

export function isBundledLocalAudio(
  surahNumber: number,
  editionId: string
): boolean {
  if (editionId === 'ar.hudhaify' && fullOfflineHudhaifyReady) {
    return true;
  }
  return (
    BUNDLED_SURAH_NUMBERS.has(surahNumber) &&
    (editionId === 'ar.alafasy' ||
      editionId === 'ur.khan' ||
      editionId === 'en.walk')
  );
}

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

export function getLocalBundledUrl(
  editionId: string,
  globalAyah: number,
  surahNumber?: number,
  ayahInSurah?: number
): string {
  if (editionId === 'ar.hudhaify' && surahNumber && ayahInSurah) {
    return `/audio/ar.hudhaify/${pad3(surahNumber)}${pad3(ayahInSurah)}.mp3`;
  }
  return `/audio/${editionId}/${globalAyah}.mp3`;
}

/**
 * Returns the fastest verified CORS-enabled URL for an Ayah MP3.
 * Uses EveryAyah BunnyCDN HTTP/2 (`access-control-allow-origin: *`) when
 * `surahNumber` and `ayahInSurah` are provided so Cache API & Android WebView
 * downloads never fail CORS checks.
 */
export function getRemoteAudioUrl(
  editionId: string,
  globalAyah: number,
  surahNumber?: number,
  ayahInSurah?: number
): string {
  const ed = getEditionInfo(editionId);
  if (surahNumber && ayahInSurah) {
    return `${ed.everyAyahBase}${pad3(surahNumber)}${pad3(ayahInSurah)}.mp3`;
  }
  return `${ed.legacyGlobalBase}${globalAyah}.mp3`;
}

/**
 * Resolves the best audio source for an Ayah:
 * 1) Full 114-Surah offline pack inside Android APK (`ar.hudhaify` 32 kbps)
 * 2) Pre-bundled local MP3 in public/audio/ (Surahs 1, 112, 113, 114)
 * 3) User-downloaded offline MP3 in Cache API (`noor-quran-audio-v2`)
 * 4) Fast HTTP/2 CORS-enabled CDN URL if online
 */
export async function resolveAyahAudioUrl(
  surahNumber: number,
  globalAyah: number,
  editionId: string,
  ayahInSurah?: number
): Promise<{ url: string; source: 'local' | 'network'; revoke?: () => void }> {
  if (isBundledLocalAudio(surahNumber, editionId)) {
    return {
      url: getLocalBundledUrl(editionId, globalAyah, surahNumber, ayahInSurah),
      source: 'local',
    };
  }

  const remoteUrl = getRemoteAudioUrl(
    editionId,
    globalAyah,
    surahNumber,
    ayahInSurah
  );

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      const match = await cache.match(remoteUrl);
      if (match) {
        const blob = await match.blob();
        const objectUrl = URL.createObjectURL(blob);
        return {
          url: objectUrl,
          source: 'local',
          revoke: () => URL.revokeObjectURL(objectUrl),
        };
      }
    } catch {
      // Cache unavailable
    }
  }

  return { url: remoteUrl, source: 'network' };
}

/** Silently saves a streamed audio file into Cache API so future plays work offline */
export function cacheAudioInBackground(
  editionId: string,
  globalAyah: number,
  surahNumber?: number,
  ayahInSurah?: number
): void {
  if (typeof caches === 'undefined' || !navigator.onLine) return;
  const remoteUrl = getRemoteAudioUrl(
    editionId,
    globalAyah,
    surahNumber,
    ayahInSurah
  );
  caches
    .open(AUDIO_CACHE_NAME)
    .then(async (cache) => {
      const exists = await cache.match(remoteUrl);
      if (!exists) {
        const res = await fetch(remoteUrl);
        if (res.ok) await cache.put(remoteUrl, res);
      }
    })
    .catch(() => {
      // Non-blocking best-effort cache
    });
}

async function fetchWithRetry(
  url: string,
  signal?: AbortSignal,
  retries = 1
): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) {
      throw new DOMException('Download cancelled', 'AbortError');
    }
    try {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
      lastErr = err;
    }
  }
  throw lastErr;
}

export async function downloadSurahAudioOffline(
  surah: SurahFull,
  editionId: string,
  onProgress: (
    completed: number,
    total: number,
    bytes: number,
    speedBps: number
  ) => void,
  signal?: AbortSignal
): Promise<{ bytes: number; count: number }> {
  if (isBundledLocalAudio(surah.number, editionId)) {
    onProgress(surah.ayahs.length, surah.ayahs.length, 0, 0);
    return { bytes: 0, count: surah.ayahs.length };
  }

  const cache = await caches.open(AUDIO_CACHE_NAME);
  let completed = 0;
  let totalBytes = 0;
  let downloadedBytes = 0;
  const total = surah.ayahs.length;
  const startedAt = Date.now();
  const CONCURRENCY = 6;

  let cursor = 0;

  const worker = async () => {
    while (cursor < surah.ayahs.length) {
      if (signal?.aborted) {
        throw new DOMException('Download cancelled', 'AbortError');
      }
      const ayah = surah.ayahs[cursor++];
      const url = getRemoteAudioUrl(editionId, ayah.n, surah.number, ayah.i);
      const existing = await cache.match(url);
      if (existing) {
        const blob = await existing.blob();
        totalBytes += blob.size;
      } else {
        const res = await fetchWithRetry(url, signal, 1);
        const clone = res.clone();
        const buf = await res.arrayBuffer();
        downloadedBytes += buf.byteLength;
        totalBytes += buf.byteLength;
        await cache.put(url, clone);
      }
      completed++;
      const elapsedSec = Math.max(0.25, (Date.now() - startedAt) / 1000);
      const speedBps = downloadedBytes / elapsedSec;
      onProgress(completed, total, totalBytes, speedBps);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, surah.ayahs.length) }, worker)
  );

  await saveAudioDownloadRecord({
    id: `${surah.number}:${editionId}`,
    surah: surah.number,
    edition: editionId,
    count: total,
    bytes: totalBytes,
    downloadedAt: Date.now(),
  });

  return { bytes: totalBytes, count: total };
}

export async function removeSurahAudioOffline(
  surah: SurahFull,
  editionId: string
): Promise<void> {
  if (typeof caches !== 'undefined') {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    for (const ayah of surah.ayahs) {
      await cache.delete(
        getRemoteAudioUrl(editionId, ayah.n, surah.number, ayah.i)
      );
      await cache.delete(getRemoteAudioUrl(editionId, ayah.n));
    }
  }
  await deleteAudioDownloadRecord(`${surah.number}:${editionId}`);
}

export async function clearAllDownloadedAudio(): Promise<void> {
  if (typeof caches !== 'undefined') {
    await caches.delete(AUDIO_CACHE_NAME);
    await caches.delete('noor-quran-audio-v1');
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${Math.max(0, Math.round(bytes))} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatSpeed(bps: number): string {
  if (bps <= 0) return '';
  if (bps < 1024 * 1024) return `${(bps / 1024).toFixed(0)} KB/s`;
  return `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
}
