import {
  BUNDLED_SURAH_NUMBERS,
  POPULAR_SURAH_NUMBERS,
  URDU_AUDIO_EDITION,
  downloadSurahAudioOffline,
  getFullOfflinePackBytes,
  isFullOfflinePackReady,
} from './audio';
import { isNativeCapacitor } from './platform';
import { loadAudioDownloadRecords, loadSurah } from './storage';

const DATA_CACHE_NAME = 'noor-quran-data-v1';

export type AutoSyncStatus =
  | 'idle'
  | 'syncing'
  | 'paused-offline'
  | 'complete'
  | 'storage-full';

export interface AutoSyncProgress {
  status: AutoSyncStatus;
  phase: 'data' | 'audio' | 'done';
  completedItems: number;
  totalItems: number;
  audioCompletedSurahs: number;
  currentSurah: number;
  bytesCached: number;
  speedBps: number;
  updatedAt: number;
}

type Listener = (progress: AutoSyncProgress) => void;

const listeners = new Set<Listener>();
let currentProgress: AutoSyncProgress = {
  status: 'idle',
  phase: 'done',
  completedItems: 0,
  totalItems: 0,
  audioCompletedSurahs: BUNDLED_SURAH_NUMBERS.size,
  currentSurah: 0,
  bytesCached: 0,
  speedBps: 0,
  updatedAt: Date.now(),
};

let initialized = false;
let packRunning = false;
let activeAbort: AbortController | null = null;

function emit(next: AutoSyncProgress) {
  currentProgress = next;
  listeners.forEach((cb) => cb(next));
}

export function subscribeAutoSync(cb: Listener): () => void {
  listeners.add(cb);
  cb(currentProgress);
  return () => listeners.delete(cb);
}

export function getAutoSyncProgress(): AutoSyncProgress {
  return currentProgress;
}

export function cancelActiveOfflineDownload(): void {
  activeAbort?.abort();
}

async function refreshSavedAudioCount(): Promise<void> {
  try {
    const fullReady = isFullOfflinePackReady();
    const recs = await loadAudioDownloadRecords();
    const surahSet = new Set<number>(BUNDLED_SURAH_NUMBERS);
    let totalBytes = fullReady ? getFullOfflinePackBytes() : 0;
    for (const r of recs) {
      surahSet.add(r.surah);
      totalBytes += r.bytes || 0;
    }
    emit({
      ...currentProgress,
      status: fullReady ? 'complete' : currentProgress.status,
      audioCompletedSurahs: fullReady ? 114 : surahSet.size,
      bytesCached: totalBytes,
      updatedAt: Date.now(),
    });
  } catch {
    // ignore storage errors
  }
}

/**
 * Lightweight Web/PWA-only offline text cache.
 * IMPORTANT:
 * - On native Capacitor APK, all Quran text/translations/WBW files are ALREADY
 *   packaged inside the APK on disk — zero startup network requests needed!
 * - We do NOT auto-download ~830 MB of MP3s on startup, because hammering
 *   12,472 requests slows down Android WebView and drains mobile data.
 *   Instead, any Surah the user plays streams instantly and caches itself
 *   automatically, and users can download favorite Surahs or the Popular
 *   Surahs Pack on demand with live speed tracking.
 */
async function cacheWebCoreDataIfNeeded(): Promise<void> {
  if (isNativeCapacitor()) return;
  if (typeof caches === 'undefined' || !navigator.onLine) return;

  try {
    const cache = await caches.open(DATA_CACHE_NAME);
    const urls = [
      '/data/meta.json',
      '/data/quran-complete.json',
      '/data/asset-manifest.json',
    ];
    for (const u of urls) {
      const exists = await cache.match(u);
      if (!exists) {
        const res = await fetch(u);
        if (res.ok) await cache.put(u, res);
      }
    }
  } catch {
    // Silent background enhancement only
  }
}

export async function startAutoOfflineSync(): Promise<void> {
  if (initialized) return;
  initialized = true;

  await refreshSavedAudioCount();

  // Only warm tiny core JSON files on Web/PWA — never stall APK boot
  if (!isNativeCapacitor()) {
    window.setTimeout(() => {
      cacheWebCoreDataIfNeeded().catch(() => {});
    }, 3000);
  }
}

/**
 * Fast, user-triggered download for a pack of Surahs (default: Yaseen, Mulk,
 * Ar-Rahman, Al-Waqiah, Al-Kahf) using HTTP/2 CORS-enabled EveryAyah CDN
 * (64 kbps Arabic + 46 kbps Urdu).
 */
export async function downloadSurahPack(
  surahNumbers: number[] = POPULAR_SURAH_NUMBERS,
  editions: string[] = ['ar.alafasy', URDU_AUDIO_EDITION.id]
): Promise<void> {
  if (packRunning) return;
  if (!navigator.onLine) {
    emit({
      ...currentProgress,
      status: 'paused-offline',
      phase: 'audio',
      updatedAt: Date.now(),
    });
    return;
  }

  packRunning = true;
  const controller = new AbortController();
  activeAbort = controller;

  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }

    const targets = surahNumbers.filter((n) => !BUNDLED_SURAH_NUMBERS.has(n));
    const surahs = await Promise.all(targets.map((n) => loadSurah(n)));
    const grandTotal = surahs.reduce(
      (sum, s) => sum + s.ayahs.length * editions.length,
      0
    );

    let completedBase = 0;
    let bytesBase = 0;

    emit({
      ...currentProgress,
      status: 'syncing',
      phase: 'audio',
      completedItems: 0,
      totalItems: grandTotal,
      currentSurah: surahs[0]?.number || 0,
      bytesCached: 0,
      speedBps: 0,
      updatedAt: Date.now(),
    });

    for (const surah of surahs) {
      for (const ed of editions) {
        if (controller.signal.aborted) return;
        const res = await downloadSurahAudioOffline(
          surah,
          ed,
          (done, _subTotal, bytes, speedBps) => {
            emit({
              ...currentProgress,
              status: 'syncing',
              phase: 'audio',
              completedItems: completedBase + done,
              totalItems: grandTotal,
              currentSurah: surah.number,
              bytesCached: bytesBase + bytes,
              speedBps,
              updatedAt: Date.now(),
            });
          },
          controller.signal
        );
        completedBase += surah.ayahs.length;
        bytesBase += res.bytes;
      }
      await refreshSavedAudioCount();
    }

    emit({
      ...currentProgress,
      status: 'complete',
      phase: 'done',
      completedItems: grandTotal,
      totalItems: grandTotal,
      speedBps: 0,
      updatedAt: Date.now(),
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      emit({
        ...currentProgress,
        status: 'idle',
        speedBps: 0,
        updatedAt: Date.now(),
      });
    } else {
      const isQuota =
        err &&
        typeof err === 'object' &&
        (err as { name?: string }).name === 'QuotaExceededError';
      emit({
        ...currentProgress,
        status: isQuota ? 'storage-full' : 'paused-offline',
        speedBps: 0,
        updatedAt: Date.now(),
      });
    }
  } finally {
    packRunning = false;
    activeAbort = null;
    await refreshSavedAudioCount();
  }
}

export { refreshSavedAudioCount };
