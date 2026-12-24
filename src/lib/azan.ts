import { openDB } from 'idb';

const DB_NAME = 'noor-ul-quran-db';
const AZAN_KEY = 'custom-azan-blob';
const AZAN_NAME_KEY = 'custom-azan-name';

let activeAzanAudio: HTMLAudioElement | null = null;
let activeAzanUrl: string | null = null;

export async function saveCustomAzanFile(file: File): Promise<void> {
  const db = await openDB(DB_NAME, 1);
  await db.put('kv', file, AZAN_KEY);
  await db.put('kv', file.name, AZAN_NAME_KEY);
}

export async function loadCustomAzanMeta(): Promise<{
  hasCustom: boolean;
  fileName: string | null;
}> {
  try {
    const db = await openDB(DB_NAME, 1);
    const blob = await db.get('kv', AZAN_KEY);
    const name = (await db.get('kv', AZAN_NAME_KEY)) as string | undefined;
    return { hasCustom: Boolean(blob), fileName: name || null };
  } catch {
    return { hasCustom: false, fileName: null };
  }
}

export async function deleteCustomAzanFile(): Promise<void> {
  const db = await openDB(DB_NAME, 1);
  await db.delete('kv', AZAN_KEY);
  await db.delete('kv', AZAN_NAME_KEY);
}

export function stopAzanSound(): void {
  if (activeAzanAudio) {
    activeAzanAudio.pause();
    activeAzanAudio.src = '';
    activeAzanAudio = null;
  }
  if (activeAzanUrl) {
    URL.revokeObjectURL(activeAzanUrl);
    activeAzanUrl = null;
  }
}

function playGentleReminderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // soft C5-E5-G5 harmonic bell
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.22;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.9);
    });
  } catch {
    // Web Audio blocked
  }
}

/**
 * Plays custom offline Azan MP3 stored in IndexedDB if available,
 * otherwise falls back to a gentle reminder chime.
 */
export async function playAzanAlert(): Promise<'custom' | 'chime'> {
  stopAzanSound();
  try {
    const db = await openDB(DB_NAME, 1);
    const blob = (await db.get('kv', AZAN_KEY)) as Blob | undefined;
    if (blob) {
      const url = URL.createObjectURL(blob);
      activeAzanUrl = url;
      activeAzanAudio = new Audio(url);
      activeAzanAudio.onended = () => stopAzanSound();
      await activeAzanAudio.play();
      return 'custom';
    }
  } catch {
    // fall through to chime
  }
  playGentleReminderChime();
  return 'chime';
}
