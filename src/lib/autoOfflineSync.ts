import { openDB } from 'idb';
import {
  AUDIO_CACHE_NAME,
  BUNDLED_SURAH_NUMBERS,
  URDU_AUDIO_EDITION,
  getRemoteAudioUrl,
} from './audio';
import { loadQuranMeta, loadSurah, saveAudioDownloadRecord } from './storage';

const DATA_CACHE_NAME = 'noor-quran-data-v1';
const DB_NAME = 'noor-ul-quran-db';
const SYNC_STATE_KEY = 'auto-offline-sync-state';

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
  updatedAt: number;
}

type Listener = (progress: AutoSyncProgress) => void;

const listeners = new Set<Listener>();
let currentProgress: AutoSyncProgress = {
  status: 'idle',
  phase: 'data',
  completedItems: 0,
  totalItems: 0,
  audioCompletedSurahs: BUNDLED_SURAH_NUMBERS.size,
  currentSurah: 0,
  bytesCached: 0,
  updatedAt: Date.now(),
};

let running = false;
let initialized = false;
let abortController: AbortController | null = null;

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

async function saveProgressDB(p: AutoSyncProgress) {
  try {
    const db = await openDB(DB_NAME, 1);
    await db.put('kv', p, SYNC_STATE_KEY);
  } catch {
    // ignore
  }
}

async function loadProgressDB(): Promise<AutoSyncProgress | null> {
  try {
    const db = await openDB(DB_NAME, 1);
    return ((await db.get('kv', SYNC_STATE_KEY)) as AutoSyncProgress) || null;
  } catch {
    return null;
  }
}

/** Priority order: beloved & Para 30 Surahs first, then remaining Surahs sequentially */
function buildSurahPriorityOrder(): number[] {
  const priority = [
    36, // Yaseen
    67, // Al-Mulk
    55, // Ar-Rahman
    56, // Al-Waqiah
    18, // Al-Kahf
    ...Array.from({ length: 34 }, (_, i) => 78 + i), // 78..111 (Para 30)
  ];
  const seen = new Set<number>([...BUNDLED_SURAH_NUMBERS, ...priority]);
  for (let s = 2; s <= 114; s++) {
    if (!seen.has(s)) {
      priority.push(s);
      seen.add(s);
    }
  }
  return priority;
}

async function cacheUrlIfMissing(
  cache: Cache,
  url: string,
  signal: AbortSignal
): Promise<{ added: boolean; bytes: number }> {
  const match = await cache.match(url);
  if (match) {
    return { added: false, bytes: 0 };
  }
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const clone = res.clone();
  const buf = await res.arrayBuffer();
  await cache.put(url, clone);
  return { added: true, bytes: buf.byteLength };
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: string }).name || '';
  return name === 'QuotaExceededError';
}

async function runSyncLoop() {
  if (running) return;
  if (typeof caches === 'undefined' || typeof fetch === 'undefined') return;

  if (!navigator.onLine) {
    emit({
      ...currentProgress,
      status: 'paused-offline',
      updatedAt: Date.now(),
    });
    return;
  }

  running = true;
  abortController = new AbortController();
  const { signal } = abortController;

  try {
    // Ask browser to keep offline Quran & audio cache persistent
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }

    const meta = await loadQuranMeta();
    const dataCache = await caches.open(DATA_CACHE_NAME);
    const audioCache = await caches.open(AUDIO_CACHE_NAME);

    // Core data URLs: meta + complete search + 114 surahs + 114 wbw = 230 files
    const dataUrls: string[] = [
      '/data/meta.json',
      '/data/quran-complete.json',
      '/data/asset-manifest.json',
    ];
    for (let s = 1; s <= 114; s++) {
      dataUrls.push(`/data/surahs/${s}.json`);
      dataUrls.push(`/data/wbw/${s}.json`);
    }

    const surahOrder = buildSurahPriorityOrder();
    const qariId = 'ar.alafasy';
    const editions = [qariId, URDU_AUDIO_EDITION.id];

    // Total audio files across non-bundled Surahs (Arabic + Urdu)
    const audioTotalFiles = surahOrder.reduce(
      (sum, sNum) => sum + (meta.surahs[sNum - 1]?.numberOfAyahs || 0) * editions.length,
      0
    );
    const grandTotal = dataUrls.length + audioTotalFiles;

    let completed = 0;
    let bytesCached = currentProgress.bytesCached || 0;

    emit({
      status: 'syncing',
      phase: 'data',
      completedItems: 0,
      totalItems: grandTotal,
      audioCompletedSurahs: currentProgress.audioCompletedSurahs,
      currentSurah: 0,
      bytesCached,
      updatedAt: Date.now(),
    });

    // Phase 1: Cache all Quran text, translations, WBW & search index in parallel batches
    const BATCH_SIZE = 8;
    for (let i = 0; i < dataUrls.length; i += BATCH_SIZE) {
      if (signal.aborted) return;
      if (!navigator.onLine) {
        emit({
          ...currentProgress,
          status: 'paused-offline',
          totalItems: grandTotal,
          completedItems: completed,
          bytesCached,
          updatedAt: Date.now(),
        });
        return;
      }
      const batch = dataUrls.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(
        batch.map((url) => cacheUrlIfMissing(dataCache, url, signal))
      );
      for (const r of results) bytesCached += r.bytes;
      completed += batch.length;
      emit({
        status: 'syncing',
        phase: 'data',
        completedItems: completed,
        totalItems: grandTotal,
        audioCompletedSurahs: currentProgress.audioCompletedSurahs,
        currentSurah: 0,
        bytesCached,
        updatedAt: Date.now(),
      });
    }

    // Phase 2: Download & cache Surah Audio (64kbps Arabic + 64kbps Urdu) in parallel batches of 8
    // Resumes cleanly from exact missing files!
    let audioSurahsDone = BUNDLED_SURAH_NUMBERS.size;

    for (const sNum of surahOrder) {
      if (signal.aborted) return;
      if (!navigator.onLine) {
        const paused: AutoSyncProgress = {
          status: 'paused-offline',
          phase: 'audio',
          completedItems: completed,
          totalItems: grandTotal,
          audioCompletedSurahs: audioSurahsDone,
          currentSurah: sNum,
          bytesCached,
          updatedAt: Date.now(),
        };
        emit(paused);
        await saveProgressDB(paused);
        return;
      }

      const surah = await loadSurah(sNum);
      let surahHadMissing = false;

      for (const ed of editions) {
        let edBytes = 0;
        for (let i = 0; i < surah.ayahs.length; i += BATCH_SIZE) {
          if (signal.aborted) return;
          if (!navigator.onLine) {
            const p: AutoSyncProgress = {
              status: 'paused-offline',
              phase: 'audio',
              completedItems: completed,
              totalItems: grandTotal,
              audioCompletedSurahs: audioSurahsDone,
              currentSurah: sNum,
              bytesCached,
              updatedAt: Date.now(),
            };
            emit(p);
            await saveProgressDB(p);
            return;
          }

          const batch = surah.ayahs.slice(i, i + BATCH_SIZE);
          try {
            const results = await Promise.all(
              batch.map(async (ayah) => {
                const url = getRemoteAudioUrl(ed, ayah.n);
                const match = await audioCache.match(url);
                if (match) return { added: false, bytes: 0 };
                return cacheUrlIfMissing(audioCache, url, signal);
              })
            );
            for (const r of results) {
              if (r.added) surahHadMissing = true;
              edBytes += r.bytes;
              bytesCached += r.bytes;
            }
          } catch (err) {
            if (signal.aborted) return;
            if (isQuotaError(err)) {
              const fullState: AutoSyncProgress = {
                status: 'storage-full',
                phase: 'audio',
                completedItems: completed,
                totalItems: grandTotal,
                audioCompletedSurahs: audioSurahsDone,
                currentSurah: sNum,
                bytesCached,
                updatedAt: Date.now(),
              };
              emit(fullState);
              await saveProgressDB(fullState);
              return;
            }
            const paused: AutoSyncProgress = {
              status: 'paused-offline',
              phase: 'audio',
              completedItems: completed,
              totalItems: grandTotal,
              audioCompletedSurahs: audioSurahsDone,
              currentSurah: sNum,
              bytesCached,
              updatedAt: Date.now(),
            };
            emit(paused);
            await saveProgressDB(paused);
            return;
          }

          completed += batch.length;
          emit({
            status: 'syncing',
            phase: 'audio',
            completedItems: completed,
            totalItems: grandTotal,
            audioCompletedSurahs: audioSurahsDone,
            currentSurah: sNum,
            bytesCached,
            updatedAt: Date.now(),
          });
        }

        if (surahHadMissing && edBytes > 0) {
          await saveAudioDownloadRecord({
            id: `${sNum}:${ed}`,
            surah: sNum,
            edition: ed,
            count: surah.ayahs.length,
            bytes: edBytes,
            downloadedAt: Date.now(),
          });
        }
      }

      audioSurahsDone++;
      const progressSnap: AutoSyncProgress = {
        status: 'syncing',
        phase: 'audio',
        completedItems: completed,
        totalItems: grandTotal,
        audioCompletedSurahs: audioSurahsDone,
        currentSurah: sNum,
        bytesCached,
        updatedAt: Date.now(),
      };
      emit(progressSnap);
      await saveProgressDB(progressSnap);
    }

    const doneState: AutoSyncProgress = {
      status: 'complete',
      phase: 'done',
      completedItems: grandTotal,
      totalItems: grandTotal,
      audioCompletedSurahs: 114,
      currentSurah: 0,
      bytesCached,
      updatedAt: Date.now(),
    };
    emit(doneState);
    await saveProgressDB(doneState);
  } catch {
    if (!signal.aborted) {
      emit({
        ...currentProgress,
        status: 'paused-offline',
        updatedAt: Date.now(),
      });
    }
  } finally {
    running = false;
    abortController = null;
  }
}

/**
 * Starts automatic background offline syncing once per app session.
 * Automatically pauses when offline and resumes from the exact file when online again.
 */
export async function startAutoOfflineSync(): Promise<void> {
  if (initialized) return;
  initialized = true;

  const saved = await loadProgressDB();
  if (saved) {
    emit(saved);
    if (saved.status === 'complete') {
      return;
    }
  }

  window.addEventListener('offline', () => {
    abortController?.abort();
    running = false;
    emit({
      ...currentProgress,
      status: currentProgress.status === 'complete' ? 'complete' : 'paused-offline',
      updatedAt: Date.now(),
    });
  });

  window.addEventListener('online', () => {
    if (currentProgress.status !== 'complete' && currentProgress.status !== 'storage-full') {
      // Slight delay lets mobile network stabilize before resuming
      window.setTimeout(() => {
        runSyncLoop().catch(() => {});
      }, 1500);
    }
  });

  // Gentle startup delay so initial UI render stays instant
  window.setTimeout(() => {
    runSyncLoop().catch(() => {});
  }, 1800);
}
