import {readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, readdirSync} from 'node:fs';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
// Run after `npx cap add android` and `npx cap sync android`.
// Request the mic permission only when a user opens the built-in recorder.
const manifest='android/app/src/main/AndroidManifest.xml';
if(!existsSync(manifest)) throw Error('Android platform missing; run npx cap add android');
let xml=readFileSync(manifest,'utf8');
for (const perm of ['android.permission.RECORD_AUDIO','android.permission.MODIFY_AUDIO_SETTINGS']){
  if (!xml.includes(perm)){
    const match=xml.match(/<application\b/);
    if(!match) throw Error('Could not locate <application> in manifest');
    xml=xml.replace(match[0],`<uses-permission android:name="${perm}" />\n    ${match[0]}`);
  }
}
writeFileSync(manifest,xml);
console.log('Android manifest: audio permissions declared.');

// Replace the default Capacitor launcher icon with Grimsly's own G icon.
const res='android/app/src/main/res';
const source=resolve(dirname(fileURLToPath(import.meta.url)), '../assets/android');
if(existsSync(source)){
  for(const dir of readdirSync(source)){
    const src=join(source,dir);
    if(dir.startsWith('mipmap-') || dir==='drawable-nodpi'){
      const dest=join(res,dir);
      mkdirSync(dest,{recursive:true});
      for(const name of readdirSync(src))copyFileSync(join(src,name),join(dest,name));
    }
  }
} else {
  // Self-contained Grimsly G icon; works even when the optional PNG pack is absent.
  const drawable=join(res,'drawable');
  mkdirSync(drawable,{recursive:true});
  writeFileSync(join(drawable,'grimsly_foreground.xml'),`<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="432dp" android:height="432dp"
    android:viewportWidth="512" android:viewportHeight="512">
  <path android:fillColor="#D9A257" android:pathData="M65,65 L447,65 L447,447 L65,447 Z"/>
  <path android:fillColor="#1B2930" android:pathData="M356 199c-23-27-53-38-94-38-64 0-109 43-109 101 0 59 44 104 107 104 51 0 94-29 107-76v-35H255v48h53c-11 13-28 19-47 19-37 0-61-25-61-61 0-37 25-62 62-62 25 0 44 9 58 25z"/>
  <path android:fillColor="#8FFFF0" android:pathData="M405,97 A14,14 0 1,1 404.99,97 Z"/>
</vector>`);
}
const adaptive=`<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/grimsly_background" />
    <foreground android:drawable="@drawable/grimsly_foreground" />
</adaptive-icon>
`;
const adaptiveDir=join(res,'mipmap-anydpi-v26');
mkdirSync(adaptiveDir,{recursive:true});
for (const name of ['ic_launcher.xml','ic_launcher_round.xml']){
  writeFileSync(join(adaptiveDir,name),adaptive);
}
const colorsDir=join(res,'values');mkdirSync(colorsDir,{recursive:true});
writeFileSync(join(colorsDir,'grimsly_colors.xml'),`<?xml version="1.0" encoding="utf-8"?>
<resources><color name="grimsly_background">#0A1117</color></resources>
`);
console.log('Installed Grimsly launcher icons.');
