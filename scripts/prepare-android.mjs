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
for(const dir of readdirSync(source)){
  const src=join(source,dir);
  if(dir.startsWith('mipmap-') || dir==='drawable-nodpi'){
    const dest=join(res,dir);
    mkdirSync(dest,{recursive:true});
    for(const name of readdirSync(src))copyFileSync(join(src,name),join(dest,name));
  }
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
