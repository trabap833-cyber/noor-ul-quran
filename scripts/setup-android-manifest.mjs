import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
const stringsPath = path.resolve('android/app/src/main/res/values/strings.xml');
const gradlePath = path.resolve('android/app/build.gradle');
const resDest = path.resolve('android/app/src/main/res');
const resSrc = path.resolve('android-assets/res');

if (!fs.existsSync(manifestPath)) {
  console.error('AndroidManifest.xml not found at:', manifestPath);
  process.exit(1);
}

const permissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.VIBRATE',
  'android.permission.WAKE_LOCK',
];

let manifest = fs.readFileSync(manifestPath, 'utf8');
const missing = permissions.filter((p) => !manifest.includes(`"${p}"`));

if (missing.length > 0) {
  const lines = missing
    .map((p) => `    <uses-permission android:name="${p}" />`)
    .join('\n');
  manifest = manifest.replace('</manifest>', `${lines}\n</manifest>`);
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log(`Added ${missing.length} Android permissions.`);
} else {
  console.log('All required Android permissions already present.');
}

// Keep app name clean in Android launcher
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');
  stringsXml = stringsXml
    .replace(
      /<string name="app_name">.*?<\/string>/,
      '<string name="app_name">Noor-ul-Quran</string>'
    )
    .replace(
      /<string name="title_activity_main">.*?<\/string>/,
      '<string name="title_activity_main">Noor-ul-Quran</string>'
    );
  fs.writeFileSync(stringsPath, stringsXml, 'utf8');
  console.log('Updated Android launcher app name to Noor-ul-Quran.');
}

// Copy pre-generated Noor-ul-Quran launcher icons (guarantees icon on ALL Android versions)
if (fs.existsSync(resSrc)) {
  fs.cpSync(resSrc, resDest, { recursive: true, force: true });
  // Remove Capacitor's default vector foreground/background XMLs if present so PNGs always win
  for (const stale of [
    path.join(resDest, 'drawable/ic_launcher_foreground.xml'),
    path.join(resDest, 'drawable-v24/ic_launcher_foreground.xml'),
    path.join(resDest, 'drawable/ic_launcher_background.xml'),
  ]) {
    if (fs.existsSync(stale)) {
      fs.rmSync(stale, { force: true });
    }
  }
  console.log('Installed Noor-ul-Quran launcher icons into Android res/.');
}

// Ensure .mp3 audio files are stored uncompressed inside the APK for instant WebView reads & fast Gradle builds
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  if (!gradle.includes("noCompress 'mp3'") && !gradle.includes('noCompress "mp3"')) {
    if (gradle.includes('aaptOptions {')) {
      gradle = gradle.replace(
        /aaptOptions\s*\{/,
        "aaptOptions {\n        noCompress 'mp3'"
      );
    } else if (gradle.includes('androidResources {')) {
      gradle = gradle.replace(
        /androidResources\s*\{/,
        "androidResources {\n        noCompress += ['mp3']"
      );
    } else {
      gradle = gradle.replace(
        /android\s*\{/,
        "android {\n    androidResources {\n        noCompress += ['mp3']\n    }"
      );
    }
    fs.writeFileSync(gradlePath, gradle, 'utf8');
    console.log('Configured Gradle noCompress for .mp3 offline audio files.');
  }
}
