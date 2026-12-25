import fs from 'node:fs';
import path from 'node:path';

/**
 * Downloads all 114 Surahs (6,236 Ayahs) of Ali Al-Hudhaify 32 kbps Arabic
 * recitation from EveryAyah BunnyCDN into dist/audio/ar.hudhaify/ during the
 * GitHub Actions Android APK build so the final APK works 100% offline with
 * zero in-app downloading required.
 */
const EDITION_ID = 'ar.hudhaify';
const BASE_URL = 'https://everyayah.com/data/Hudhaify_32kbps/';
const META_PATH = path.resolve('dist/data/meta.json');
const OUT_DIR = path.resolve('dist/audio', EDITION_ID);
const CONCURRENCY = 24;
const MAX_RETRIES = 3;

function pad3(n) {
  return String(n).padStart(3, '0');
}

async function fetchWithRetry(url) {
  let lastErr;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      const arr = await res.arrayBuffer();
      if (arr.byteLength < 500) {
        throw new Error(`Suspiciously small MP3 (${arr.byteLength}B) for ${url}`);
      }
      return Buffer.from(arr);
    } catch (err) {
      lastErr = err;
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastErr;
}

async function main() {
  if (!fs.existsSync(META_PATH)) {
    throw new Error(`Missing ${META_PATH}. Run npm run build first.`);
  }

  const meta = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
  const tasks = [];
  for (const s of meta.surahs) {
    for (let a = 1; a <= s.numberOfAyahs; a++) {
      const file = `${pad3(s.number)}${pad3(a)}.mp3`;
      tasks.push({
        file,
        url: `${BASE_URL}${file}`,
        dest: path.join(OUT_DIR, file),
      });
    }
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log(
    `Downloading ${tasks.length} ayahs (${EDITION_ID}, 32 kbps) into ${OUT_DIR}...`
  );

  const startedAt = Date.now();
  let cursor = 0;
  let done = 0;
  let totalBytes = 0;

  async function worker() {
    while (cursor < tasks.length) {
      const task = tasks[cursor++];
      if (fs.existsSync(task.dest) && fs.statSync(task.dest).size > 500) {
        totalBytes += fs.statSync(task.dest).size;
      } else {
        const buf = await fetchWithRetry(task.url);
        fs.writeFileSync(task.dest, buf);
        totalBytes += buf.byteLength;
      }
      done++;
      if (done % 500 === 0 || done === tasks.length) {
        const mb = (totalBytes / (1024 * 1024)).toFixed(1);
        const sec = ((Date.now() - startedAt) / 1000).toFixed(0);
        console.log(
          `Progress: ${done}/${tasks.length} files · ${mb} MB · ${sec}s`
        );
      }
    }
  }

  await Promise.all(
    Array.from({ length: CONCURRENCY }, () => worker())
  );

  const manifest = {
    edition: EDITION_ID,
    source: BASE_URL,
    bitrate: '32 kbps',
    complete: true,
    surahs: meta.surahs.length,
    files: tasks.length,
    bytes: totalBytes,
    generatedAt: new Date().toISOString(),
  };

  fs.writeFileSync(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8'
  );

  console.log(
    `Complete! ${tasks.length} files (${(totalBytes / (1024 * 1024)).toFixed(
      2
    )} MB) bundled in dist/audio/${EDITION_ID}/`
  );
}

main().catch((err) => {
  console.error('Failed to download full offline audio:', err);
  process.exit(1);
});
