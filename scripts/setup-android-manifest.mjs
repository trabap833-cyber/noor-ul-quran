import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
const stringsPath = path.resolve('android/app/src/main/res/values/strings.xml');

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
  manifest = manifest.replace(
    '</manifest>',
    `${lines}\n</manifest>`
  );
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
