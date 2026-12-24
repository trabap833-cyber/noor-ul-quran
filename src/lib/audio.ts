import { QariId, SurahFull } from '../types';
import {
  deleteAudioDownloadRecord,
  saveAudioDownloadRecord,
} from './storage';

export const AUDIO_CACHE_NAME = 'noor-quran-audio-v1';

// Surahs whose Arabic (Alafasy), Urdu (Shamshad Ali Khan), and English (Ibrahim Walk)
// MP3 files are physically bundled inside public/audio/ for immediate cold offline playback.
export const BUNDLED_SURAH_NUMBERS = new Set([1, 112, 113, 114]);

export interface AudioEdition {
  id: string;
  label: string;
  labelUr: string;
  cdnBase: string;
}

export const QARI_EDITIONS: Record<QariId, AudioEdition> = {
  'ar.alafasy': {
    id: 'ar.alafasy',
    label: 'Mishary Rashid Alafasy',
    labelUr: 'مشاري راشد العفاسي',
    cdnBase: 'https://cdn.islamic.network/quran/audio/64/ar.alafasy/',
  },
  'ar.husary': {
    id: 'ar.husary',
    label: 'Mahmoud Khalil Al-Husary',
    labelUr: 'محمود خليل الحصري',
    cdnBase: 'https://cdn.islamic.network/quran/audio/64/ar.husary/',
  },
  'ar.minshawi': {
    id: 'ar.minshawi',
    label: 'Muhammad Siddiq Al-Minshawi',
    labelUr: 'محمد صديق المنشاوي',
    cdnBase: 'https://cdn.islamic.network/quran/audio/128/ar.minshawi/',
  },
  'ar.mahermuaiqly': {
    id: 'ar.mahermuaiqly',
    label: 'Maher Al Muaiqly',
    labelUr: 'ماهر المعيقلي',
    cdnBase: 'https://cdn.islamic.network/quran/audio/64/ar.mahermuaiqly/',
  },
};

export const URDU_AUDIO_EDITION: AudioEdition = {
  id: 'ur.khan',
  label: 'Shamshad Ali Khan (Urdu)',
  labelUr: 'شمشاد علی خان (اردو ترجمہ)',
  cdnBase: 'https://cdn.islamic.network/quran/audio/64/ur.khan/',
};

export const ENGLISH_AUDIO_EDITION: AudioEdition = {
  id: 'en.walk',
  label: 'Ibrahim Walk (English)',
  labelUr: 'ابراہیم واک (انگریزی ترجمہ)',
  cdnBase: 'https://cdn.islamic.network/quran/audio/192/en.walk/',
};

export function getEditionInfo(editionId: string): AudioEdition {
  if (editionId === URDU_AUDIO_EDITION.id) return URDU_AUDIO_EDITION;
  if (editionId === ENGLISH_AUDIO_EDITION.id) return ENGLISH_AUDIO_EDITION;
  return QARI_EDITIONS[editionId as QariId] || QARI_EDITIONS['ar.alafasy'];
}

export function isBundledLocalAudio(surahNumber: number, editionId: string): boolean {
  return (
    BUNDLED_SURAH_NUMBERS.has(surahNumber) &&
    (editionId === 'ar.alafasy' || editionId === 'ur.khan' || editionId === 'en.walk')
  );
}

export function getLocalBundledUrl(editionId: string, globalAyah: number): string {
  return `/audio/${editionId}/${globalAyah}.mp3`;
}

export function getRemoteAudioUrl(editionId: string, globalAyah: number): string {
  const ed = getEditionInfo(editionId);
  return `${ed.cdnBase}${globalAyah}.mp3`;
}

/**
 * Resolves the best audio source for an Ayah:
 * 1) Pre-bundled local MP3 in public/audio/ (Surahs 1, 112, 113, 114)
 * 2) User-downloaded offline MP3 in Cache API (`noor-quran-audio-v1`)
 * 3) Verified CDN URL if online
 */
export async function resolveAyahAudioUrl(
  surahNumber: number,
  globalAyah: number,
  editionId: string
): Promise<{ url: string; source: 'local' | 'network'; revoke?: () => void }> {
  if (isBundledLocalAudio(surahNumber, editionId)) {
    return { url: getLocalBundledUrl(editionId, globalAyah), source: 'local' };
  }

  const remoteUrl = getRemoteAudioUrl(editionId, globalAyah);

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
export function cacheAudioInBackground(editionId: string, globalAyah: number): void {
  if (typeof caches === 'undefined' || !navigator.onLine) return;
  const remoteUrl = getRemoteAudioUrl(editionId, globalAyah);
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

export async function downloadSurahAudioOffline(
  surah: SurahFull,
  editionId: string,
  onProgress: (completed: number, total: number, bytes: number) => void,
  signal?: AbortSignal
): Promise<{ bytes: number; count: number }> {
  if (isBundledLocalAudio(surah.number, editionId)) {
    onProgress(surah.ayahs.length, surah.ayahs.length, 0);
    return { bytes: 0, count: surah.ayahs.length };
  }
  const cache = await caches.open(AUDIO_CACHE_NAME);
  let completed = 0;
  let totalBytes = 0;
  const total = surah.ayahs.length;
  const BATCH_SIZE = 8;

  for (let i = 0; i < surah.ayahs.length; i += BATCH_SIZE) {
    if (signal?.aborted) {
      throw new DOMException('Download cancelled', 'AbortError');
    }
    const batch = surah.ayahs.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (ayah) => {
        const url = getRemoteAudioUrl(editionId, ayah.n);
        const existing = await cache.match(url);
        if (existing) {
          const blob = await existing.blob();
          totalBytes += blob.size;
        } else {
          const res = await fetch(url, { signal });
          if (!res.ok) throw new Error(`Audio fetch failed (${res.status})`);
          const clone = res.clone();
          const buf = await res.arrayBuffer();
          totalBytes += buf.byteLength;
          await cache.put(url, clone);
        }
        completed++;
        onProgress(completed, total, totalBytes);
      })
    );
  }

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
      await cache.delete(getRemoteAudioUrl(editionId, ayah.n));
    }
  }
  await deleteAudioDownloadRecord(`${surah.number}:${editionId}`);
}

export async function clearAllDownloadedAudio(): Promise<void> {
  if (typeof caches !== 'undefined') {
    await caches.delete(AUDIO_CACHE_NAME);
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
