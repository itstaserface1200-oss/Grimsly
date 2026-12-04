import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const root='www';
const required=['index.html','app.js','style.css','audio.js','grim-bass.js','sample-tools.js','plugin-rack.js','soundfont.js','wam-host.js','groove-generator.js','banks/Grimsly-Demo-Bass.sf2'];
required.forEach(p=>{if(!existsSync(join(root,p)))throw Error(`Missing asset: ${p}`)});
const html=readFileSync(join(root,'index.html'),'utf8');
for(const file of ['app.js','audio.js','grim-bass.js','sample-tools.js','plugin-rack.js','soundfont.js','wam-host.js','groove-generator.js','style.css']){
  if(!html.includes(`"${file}"`))throw Error(`Missing HTML reference: ${file}`);
}
for(const file of readdirSync(root).filter(x=>x.endsWith('.js'))){execFileSync(process.execPath,['--check',join(root,file)]);}
if(!html.includes('GRIMSLY'))throw Error('App branding missing');
execFileSync(process.execPath,['scripts/test-sample-tools.mjs'],{stdio:'inherit'});
console.log('Grimsly static assets and JS syntax: OK');
