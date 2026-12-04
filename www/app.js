'use strict';
(()=>{
const {StudioAudio,encodeWav,midiHz,mixNames,clamp}=window.StudioAudio;
const $=id=>document.getElementById(id),q=(s,p=document)=>p.querySelector(s),qa=(s,p=document)=>[...p.querySelectorAll(s)];
const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const pitchName=n=>names[((n%12)+12)%12]+(Math.floor(n/12)-1);
const defaultMix=()=>Object.fromEntries(mixNames.map(t=>[t,{vol:t==='slices'?75:80,filter:'lowpass',cutoff:20000,q:.7,low:0,mid:0,high:0,threshold:-15,ratio:2}]));
const presets={reese:{wave1:'sawtooth',wave2:'sawtooth',wave3:'sine',level1:67,level2:61,level3:62,detune:21,fm:22,drive:35,cutoff:1600,resonance:2.8,wobbleRate:0,wobbleDepth:0,attack:8,release:210},'808':{wave1:'sine',wave2:'triangle',wave3:'sine',level1:65,level2:15,level3:92,detune:0,fm:0,drive:18,cutoff:600,resonance:.7,wobbleRate:0,wobbleDepth:0,attack:3,release:530},neuro:{wave1:'sawtooth',wave2:'square',wave3:'sine',level1:78,level2:54,level3:57,detune:15,fm:80,drive:75,cutoff:1250,resonance:8,wobbleRate:.5,wobbleDepth:75,attack:5,release:240},wobble:{wave1:'square',wave2:'sawtooth',wave3:'sine',level1:63,level2:54,level3:69,detune:8,fm:10,drive:45,cutoff:650,resonance:6,wobbleRate:1,wobbleDepth:85,attack:4,release:190},liquid:{wave1:'sine',wave2:'triangle',wave3:'sine',level1:60,level2:35,level3:78,detune:7,fm:5,drive:10,cutoff:2700,resonance:2,wobbleRate:0,wobbleDepth:0,attack:12,release:420},growl:{wave1:'sawtooth',wave2:'square',wave3:'square',level1:85,level2:68,level3:49,detune:32,fm:63,drive:88,cutoff:760,resonance:10,wobbleRate:.25,wobbleDepth:65,attack:4,release:170}};
presets.acid={wave1:'sawtooth',wave2:'square',wave3:'sine',level1:79,level2:24,level3:22,detune:1,fm:0,drive:48,cutoff:480,resonance:12,wobbleRate:0,wobbleDepth:0,attack:5,release:120};
presets.fm={wave1:'sine',wave2:'triangle',wave3:'sine',level1:72,level2:38,level3:45,detune:0,fm:82,drive:15,cutoff:5800,resonance:1.5,wobbleRate:0,wobbleDepth:0,attack:3,release:410};
// GRIM BASS: expressive presets for our own mobile instrument (no VST dependency).
presets.grimNeuro={...presets.neuro,detune:20,fm:68,drive:56,bite:52,formant:61,subBoost:70,cutoff:2400,resonance:3.5,motion:65,punch:15,wobbleRate:.5,wobbleDepth:49,attack:3,release:190};
presets.grimRumble={...presets.reese,detune:33,fm:18,drive:52,bite:21,formant:25,subBoost:95,cutoff:1450,resonance:2.4,motion:38,punch:10,attack:5,release:450};
presets.grimTear={...presets.growl,detune:12,fm:90,drive:68,bite:78,formant:83,subBoost:69,cutoff:3700,resonance:5.5,motion:67,punch:32,wobbleRate:.25,wobbleDepth:57,attack:2,release:180};
presets.grimVowel={...presets.neuro,detune:8,fm:58,drive:47,bite:63,formant:96,subBoost:60,cutoff:4300,resonance:4.8,motion:90,punch:18,wobbleRate:1,wobbleDepth:68,attack:5,release:260};
presets.grimAcid={...presets.acid,acidMode:true,wave1:'sawtooth',level1:100,level2:0,level3:0,subBoost:12,cutoff:350,resonance:11.5,drive:33,bite:18,formant:10,ampAttack:3,ampDecay:180,ampSustain:12,ampRelease:95,filterAttack:3,filterDecay:210,filterSustain:0,filterRelease:90,filterEnvAmount:86,accentAmount:70,glideTime:85,lfo1Depth:0,lfo2Depth:0};
presets.grimImpact={...presets['808'],wave1:'sine',wave2:'triangle',wave3:'sine',level1:90,level2:15,level3:20,fm:3,drive:21,bite:0,formant:8,subBoost:96,cutoff:1600,resonance:.7,motion:24,punch:85,attack:2,release:550};
const groove=()=>{let hits=[];for(let i=0;i<32;i++){const t=i/4;if([0,6,8,14,16,22,24,30].includes(i))hits.push({track:'kick',time:t,vel:110});if(i===4||i===12||i===20||i===28)hits.push({track:'snare',time:t,vel:110});if(i%2===0)hits.push({track:'hat',time:t,vel:i%4===0?75:48});if(i===15||i===31)hits.push({track:'ohat',time:t,vel:58})}return hits};
const blankSong=()=>({bars:32,mode:'loop',loop:{enabled:false,start:0,end:8},clips:{drums:[],bass:[],lead:[],pad:[],slices:[]},tracks:[],sections:[{bar:0,name:'INTRO'},{bar:8,name:'VERSE'},{bar:16,name:'DROP'},{bar:24,name:'OUTRO'}]});
const fresh=()=>({arrangement:blankSong(),bpm:174,swing:12,drums:groove(),notes:{bass:[{time:0,pitch:48,length:.65,vel:108},{time:1.5,pitch:48,length:.7,vel:108},{time:2.5,pitch:51,length:.5,vel:103},{time:4,pitch:48,length:1,vel:108},{time:6,pitch:46,length:1,vel:94}],lead:[],pad:[],slices:[]},bass:{...presets.reese},mix:defaultMix(),padIds:{},sliceSourceId:null,markers:[],master:72,masterDrive:0});
let drumTool='draw',pianoTool='draw',drumSelection=new Set(),pianoSelection=new Set(),drumClipboard=null,pianoClipboard=null,lastPianoTap=null;
let songTool='draw',selectedClipId=null,songClipboard=null,editingTrackId=null,lastNoteTrackId='bass';
let project=fresh(),ctx=null,engine=null,playing=false,transportTimer=null,clockStart=0,lastBeat=0,clickOn=false,selectedDrum=null,selectedNote=null,samples=[],selectedSample=null,nextSampleId=1,recordStream=null,recorder=null,editingMarker=null,editingPointer=false;
try{const saved=JSON.parse(localStorage.getItem('riftbeat-project-v2'));if(saved&&saved.notes&&saved.drums){project={...fresh(),...saved,notes:{...fresh().notes,...saved.notes},mix:{...defaultMix(),...saved.mix}}}}catch{}
const cloneEvents=events=>JSON.parse(JSON.stringify(events||[]));
const drumSlots=['kick','snare','hat','ohat','clap',...Array.from({length:19},(_,i)=>'pad'+String(i+6).padStart(2,'0'))];
const mainPadNames={kick:'Kick',snare:'Snare',hat:'Closed Hat',ohat:'Open Hat',clap:'Clap'};
const drumCategoryNames=['Kicks','Snares','Hats','Claps','Cymbals','Toms','Percussion','Bass','Breaks & Loops','FX','Other'];
const classifySample=name=>window.GrimslySampleTools.sampleCategory(name,'oneshot');
const sampleKind=s=>s?.kind==='loop'?'loop':'oneshot';
const sampleCategory=s=>window.GrimslySampleTools.sampleCategory(s.name,sampleKind(s));
let sampleGroup='oneshot';
const shortSampleName=name=>name.split('/').pop().replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').replace(/^(?:[A-Z0-9]+\s*)?(?=kick|snare|hat|clap)/i,'').trim()||'Sample';
const defaultPadShape=()=>({attack:0,decay:0,sustain:100,release:10,pitch:0,gain:100,cutoff:20000,gate:false});
const padShapeFields=['attack','decay','sustain','release','pitch','gain','cutoff'];
const emptyKit=()=>drumSlots.map((id,i)=>({id,name:mainPadNames[id]||'Pad '+String(i+1).padStart(2,'0'),sampleId:null,shape:defaultPadShape(),category:mainPadNames[id]||'Other'}));
function ensureKit(tr){if(tr.family!=='drums')return [];if(!Array.isArray(tr.kit)||tr.kit.length!==24){const old=Array.isArray(tr.kit)?tr.kit:[];tr.kit=emptyKit().map((pad,i)=>({...pad,...(old.find(x=>x.id===pad.id)||old[i]||{})}));if(tr.id==='drums')for(const pad of tr.kit)if(project.padIds?.[pad.id]&&pad.sampleId==null)pad.sampleId=project.padIds[pad.id]}for(const pad of tr.kit)if(!pad.shape||typeof pad.shape!=='object')pad.shape=defaultPadShape();return tr.kit}
function drumPitch(id){const n=drumSlots.indexOf(id);return n<0?48:48+n}
function drumSlot(pitch){return drumSlots[clamp(Math.round(pitch)-48,0,23)]}
function normalizeDrumEvents(events){for(const hit of events||[]){if(!drumSlots.includes(hit.track))hit.track=drumSlots[0];hit.pitch=drumPitch(hit.track);hit.length=hit.length||.25;hit.vel=hit.vel??105}return events||[]}
function pianoEventsForTrack(){const t=activeTrack();return t?.family==='drums'?normalizeDrumEvents(project.drums):project.notes[t?.editor||'bass']||[]}
function updatePianoPitch(n,pitch){n.pitch=pitch;if(activeTrack()?.family==='drums')n.track=drumSlot(pitch)}
function mappedSamples(tr){const map={};if(tr?.family==='drums')for(const pad of ensureKit(tr)){const sample=samples.find(s=>String(s.id)===String(pad.sampleId));if(sample)map[pad.id]={...sample,padShape:{...defaultPadShape(),...pad.shape}}}return map}
function songContentEnd(){const a=project.arrangement;return Math.max(1,...songTracks().flatMap(t=>(a.clips[t.id]||[]).filter(c=>Array.isArray(c.events)&&c.events.length).map(c=>Math.min(a.bars,c.start+c.length))))}
function playbackRange(){const a=project.arrangement,contentEnd=songContentEnd();if(a.loop?.enabled){return{start:clamp(a.loop.start,0,a.bars-1),end:clamp(a.loop.end,a.loop.start+1,a.bars)}}return{start:0,end:contentEnd}}

const soundFamilies={
 drums:[['breaks','Breakbeat / Jungle Kit'],['808drums','808 / Hip-hop Kit'],['boom','Boom Bap / Dusty Kit'],['909drums','909-style Electronic Kit']],
 bass:[['grimAcid','GRIM ACID 303'],['grimNeuro','GRIM NEURO'],['grimRumble','GRIM RUMBLE'],['grimTear','GRIM TEAR'],['reese','Reese / Detuned Saw'],['808','808 Sub & Glide'],['neuro','Neuro / FM Growl'],['wobble','Wobble / Half-Time'],['liquid','Liquid / Clean Sub'],['growl','Distorted Growl'],['acid','Acid / Resonant Bass'],['fm','FM Electric Bass']],
 synth:[['supersaw','Supersaw Lead'],['pluck','Analog Pluck'],['fmkeys','FM / Electric Keys'],['acidlead','Acid Lead'],['chords','House / Stab Chords'],['atmos','Atmospheric Pad'],['arp','Arpeggio Synth'],['glass','Glass Bell']],
 orchestra:[['strings','String Ensemble'],['brass','Brass Section'],['flute','Woodwind / Flute'],['pizz','Pizzicato Strings'],['choir','Choir-like Synth Pad'],['timpani','Timpani-style Synth']],
 sampler:[['slices','Sliced Break / Sample Keys']]
};
const familyLabel={drums:'DRUMS',bass:'BASS',synth:'SYNTH',orchestra:'ORCHESTRA',sampler:'SAMPLER'};
const editorFor=family=>family==='drums'?'drums':family==='bass'?'bass':family==='sampler'?'slices':'lead';
const defaultTrack=(id,family,preset,name,pattern)=>({id,family,preset,name,editor:editorFor(family),pattern:cloneEvents(pattern||[]),sound:family==='bass'?{...(presets[preset]||presets.reese)}:null,...(family==='drums'?{kit:emptyKit()}:{})});
const defaultTrackDefinitions=()=>[
 defaultTrack('drums','drums','breaks','Break Drums',project.drums),
 defaultTrack('bass','bass','reese','Sub Bass',project.notes.bass),
 defaultTrack('lead','synth','supersaw','Synth Lead',project.notes.lead),
 defaultTrack('pad','synth','atmos','Synth Pad',project.notes.pad),
 defaultTrack('slices','sampler','slices','Sample Slices',project.notes.slices)
];
function ensureSong(){
 const a=project.arrangement;
 if(!a||!a.clips||!Number.isFinite(+a.bars)){project.arrangement=blankSong()}
 const song=project.arrangement;
 if(!Array.isArray(song.tracks)||!song.tracks.length) song.tracks=defaultTrackDefinitions();
 for(const tr of song.tracks){
  if(!tr.family)tr.family=tr.id==='drums'?'drums':tr.id==='bass'?'bass':tr.id==='slices'?'sampler':'synth';
  if(!tr.editor)tr.editor=editorFor(tr.family);
  if(!tr.preset)tr.preset=soundFamilies[tr.family]?.[0]?.[0]||'supersaw';
  if(!tr.name)tr.name=tr.id;
  if(!Array.isArray(tr.pattern))tr.pattern=cloneEvents(tr.family==='drums'?project.drums:project.notes[tr.editor]||[]);
  if(!Array.isArray(song.clips[tr.id]))song.clips[tr.id]=[];
  if(tr.family==='drums'){ensureKit(tr);normalizeDrumEvents(tr.pattern)}
  if(!project.mix[tr.id])project.mix[tr.id]={...defaultMix().bass};
  if(tr.family==='bass'&&!tr.sound)tr.sound={...(presets[tr.preset]||presets.reese)};
 }
 if(!Array.isArray(song.sections))song.sections=[];
 if(!song.loop||!Number.isFinite(song.loop.start)||!Number.isFinite(song.loop.end))song.loop={enabled:false,start:0,end:Math.min(8,song.bars)};
 song.loop.start=clamp(Math.floor(song.loop.start),0,song.bars-1);song.loop.end=clamp(Math.ceil(song.loop.end),song.loop.start+1,song.bars);
 if(!song.tracks.some(tr=>tr.id===project.activeTrackId))project.activeTrackId=song.tracks.find(tr=>tr.family==='bass')?.id||song.tracks[0].id;
}
function songTracks(){return project.arrangement.tracks}
function findTrack(id){return songTracks().find(t=>t.id===id)}
function activeTrack(){return findTrack(project.activeTrackId)}
function syncActiveTrack(){const tr=activeTrack();if(!tr)return;tr.pattern=cloneEvents(tr.family==='drums'?project.drums:project.notes[tr.editor]||[]);if(tr.family==='bass')tr.sound={...project.bass}}
function selectTrack(id,navigate=true){
 const tr=findTrack(id);if(!tr)return;
 if(project.activeTrackId!==id)syncActiveTrack();
 project.activeTrackId=id;
 if(tr.family==='drums'){project.drums=normalizeDrumEvents(cloneEvents(tr.pattern));drumSelection.clear();selectedDrum=null;refreshPianoTrackOptions();if(navigate)page('piano');drawDrums();drawRoll();drawKitBuilder()}
 else{project.notes[tr.editor]=cloneEvents(tr.pattern);pianoSelection.clear();selectedNote=null;
  if(tr.family==='bass'){project.bass={...(tr.sound||presets[tr.preset]||presets.reese)};setBassUI()}
  else lastNoteTrackId=id;
  refreshPianoTrackOptions();if(navigate)page(tr.family==='bass'?'bass':'piano');drawRoll()}
 if(navigate)status('Editing '+tr.name+' · '+(soundFamilies[tr.family]?.find(o=>o[0]===tr.preset)?.[1]||tr.preset));
}
function refreshPianoTrackOptions(){const control=$('pianoTrack');if(!control)return;const val=project.activeTrackId;
 control.replaceChildren();for(const tr of songTracks()){const op=document.createElement('option');op.value=tr.id;op.textContent=tr.name+' · '+tr.preset;control.append(op)}
 if(findTrack(val))control.value=val;
}
ensureSong();
function status(t){$('status').textContent=t}
// Crash-resistant on-device snapshots. Audio files remain in the existing IndexedDB sample bank.
let lastSavedJSON='',autosaveBusy=false,autosavePending=false,autosaveTimer=null,autosaveErrorShown=false;
async function persistSnapshot(force=false){
 syncActiveTrack();
 let json;
 try{json=JSON.stringify(project)}catch(e){if(force)status('Save failed: '+e.message);return false}
 if(!force&&json===lastSavedJSON)return true;
 if(autosaveBusy){autosavePending=true;if(force){for(let i=0;i<40&&autosaveBusy;i++)await new Promise(resolve=>setTimeout(resolve,50));if(autosaveBusy)return false;return persistSnapshot(true)}return false}
 autosaveBusy=true;
 try{
  const d=await db();
  // Keep last-known-good snapshot separately from current, in one atomic transaction.
  const previous=await new Promise((resolve,reject)=>{
   const tx=d.transaction('snapshots','readonly'),rq=tx.objectStore('snapshots').get('current');
   rq.onsuccess=()=>resolve(rq.result||null);rq.onerror=()=>reject(rq.error);
  });
  await new Promise((resolve,reject)=>{
   const tx=d.transaction('snapshots','readwrite'),s=tx.objectStore('snapshots');
   if(previous?.json&&previous.json!==json)s.put({...previous,id:'previous'});
   s.put({id:'current',json,savedAt:Date.now()});
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error('Database write failed'));tx.onabort=()=>reject(tx.error||Error('Database write aborted'));
  });
  lastSavedJSON=json;autosaveErrorShown=false;return true;
 }catch(e){
  if(!autosaveErrorShown){status('Autosave unavailable: device storage is full or blocked');autosaveErrorShown=true}
  return false;
 }finally{autosaveBusy=false;if(autosavePending){autosavePending=false;setTimeout(()=>persistSnapshot(),0)}}
}
function requestAutosave(delay=550){clearTimeout(autosaveTimer);autosaveTimer=setTimeout(()=>{persistSnapshot()},delay)}
async function restoreSnapshot(){
 // A synchronous pagehide fallback may be newer than the last completed database write.
 let recovery=null;
 try{const r=JSON.parse(localStorage.getItem('grimsly-recovery-v18')||'null');if(r?.json&&Number.isFinite(r.savedAt))recovery=r}catch{}
 try{
  const d=await db(),rows=await new Promise((resolve,reject)=>{
   const tx=d.transaction('snapshots','readonly'),s=tx.objectStore('snapshots'),out={};
   for(const id of ['current','previous']){const rq=s.get(id);rq.onsuccess=()=>{out[id]=rq.result||null;if(Object.keys(out).length===2)resolve([out.current,out.previous])};rq.onerror=()=>reject(rq.error)}
  });
  const candidates=recovery?[...rows,recovery].filter(Boolean).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0)):rows;
  for(const r of candidates){if(!r?.json)continue;try{
   const value=JSON.parse(r.json);
   if(!value?.notes||!Array.isArray(value.drums)||!Array.isArray(value.arrangement?.tracks)||value.arrangement.tracks.length>128)continue;
   const base=fresh();project={...base,...value,notes:{...base.notes,...value.notes},mix:{...defaultMix(),...value.mix}};
   ensureSong();lastSavedJSON=r.json;
   return;
  }catch{}}
 }catch{} // Prior localStorage project remains the fallback.
 if(recovery){try{const value=JSON.parse(recovery.json);if(value?.notes&&Array.isArray(value?.drums)&&Array.isArray(value?.arrangement?.tracks)&&value.arrangement.tracks.length<=128){const base=fresh();project={...base,...value,notes:{...base.notes,...value.notes},mix:{...defaultMix(),...value.mix}};ensureSong();lastSavedJSON=recovery.json}}catch{}}
}
async function save(){
 syncActiveTrack();
 let legacyOK=true;
 try{localStorage.setItem('riftbeat-project-v2',JSON.stringify(project))}catch{legacyOK=false}
 const stored=await persistSnapshot(true);
 if(stored)status('SAVED');
 else if(legacyOK)status('SAVED · device backup unavailable');
 else status('SAVE FAILED · check free device storage');
}
function startAutosave(){
 setInterval(()=>{if(!document.hidden)persistSnapshot()},2000);
 document.addEventListener('pointerup',()=>requestAutosave(),{passive:true});
 document.addEventListener('change',()=>requestAutosave(),{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(autosaveTimer);persistSnapshot()}else requestAutosave(150)});
 window.addEventListener('pagehide',()=>{
  // LocalStorage is a synchronous fallback when Android kills a tab before IndexedDB commits.
  try{syncActiveTrack();const json=JSON.stringify(project);localStorage.setItem('riftbeat-project-v2',json);localStorage.setItem('grimsly-recovery-v18',JSON.stringify({json,savedAt:Date.now()}))}catch{}
  persistSnapshot();
 });
 requestAutosave(1000);
}
function audio(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();engine=new StudioAudio(ctx);engine.applyMix({...project.mix,master:project.master});engine.setMasterDrive(project.masterDrive||0);hydrateFontTracks()}if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx}
const beatSeconds=()=>60/project.bpm;
function dataForAudio(){syncActiveTrack();let padSamples={};for(const [track,id] of Object.entries(project.padIds)){let s=samples.find(x=>x.id===id);if(s)padSamples[track]=s}const padSamplesByTrack={},bassSamplesByTrack={};for(const tr of songTracks()){if(tr.family==='drums')padSamplesByTrack[tr.id]=mappedSamples(tr);if(tr.family==='bass'&&tr.bassSampleId!=null){const sample=nameSample(tr.bassSampleId);if(sample?.buffer)bassSamplesByTrack[tr.id]=sample}}return {...project,padSamples,padSamplesByTrack,bassSamplesByTrack,sliceSample:samples.find(s=>s.id===project.sliceSourceId)||null,slices:project.markers}}
let playStartToken=0;
async function play(){
 if(playing){stop();return}
 const token=++playStartToken;
 try{audio();await ctx.resume();if(ctx.state!=='running')throw Error('Audio engine not running')}
 catch(e){status('Could not start audio: '+e.message);return}
 if(token!==playStartToken)return;
 playing=true;requestAnimationFrame(animatePlayheads);
 if(project.arrangement.mode==='song')q('.song-playhead')?.classList.add('visible');
 $('playBtn').textContent='■';$('playBtn').classList.add('is-playing');
 clockStart=ctx.currentTime+.10;lastBeat=0;clearInterval(transportTimer);transportTimer=setInterval(tick,25);tick();
 status('Playing '+(project.arrangement.mode==='song'?'song':'2-bar loop')+' · '+project.bpm+' BPM');
}
function animatePlayheads(){
 if(!playing||!ctx)return;
 const elapsed=Math.max(0,(ctx.currentTime-clockStart)/beatSeconds());
 const beat=elapsed%8;
 for(const id of ['pianoRoll','drumTimeline']){
  const root=$(id);if(!root)continue;
  const cursor=q('.grimsly-playhead',root);if(!cursor)continue;
  root.style.setProperty('--play-progress',String(beat/8));cursor.classList.add('active');
 }
 requestAnimationFrame(animatePlayheads);
}
function addEditorPlayhead(root){
 const cursor=document.createElement('div');cursor.className='grimsly-playhead'+(playing?' active':'');cursor.setAttribute('aria-hidden','true');root.append(cursor);
 if(playing&&ctx)root.style.setProperty('--play-progress',String((Math.max(0,(ctx.currentTime-clockStart)/beatSeconds())%8)/8));
}
function stop(){++playStartToken;qa('.grimsly-playhead').forEach(e=>e.classList.remove('active'));q('.song-playhead')?.classList.remove('visible');playing=false;$('playBtn').textContent='▶';$('playBtn').classList.remove('is-playing');clearInterval(transportTimer);$('positionDisplay').textContent='01 : 01';status('Stopped')}
function tick(){if(!playing||!ctx||ctx.state!=='running')return;
 let current=Math.max(0,(ctx.currentTime-clockStart)/beatSeconds()),end=Math.max(0,(ctx.currentTime+.14-clockStart)/beatSeconds());
 // On a throttled/locked Android tab, don't dump seconds of missed notes into the audio context.
 const maxBehind=.09/beatSeconds();if(lastBeat<current-maxBehind)lastBeat=Math.max(0,current-maxBehind);
 if(end>lastBeat){const data=dataForAudio();if(project.arrangement.mode==='song')engine.scheduleSong(data,clockStart,lastBeat,end,0);else engine.schedule(data,clockStart,lastBeat,end,0);if(clickOn){for(let i=Math.ceil(lastBeat);i<end;i++)engine.click(clockStart+i*beatSeconds())}lastBeat=end}const songMode=project.arrangement.mode==='song',r=playbackRange(),span=Math.max(1,r.end-r.start),pos=current%(songMode?span*4:8),displayBeat=songMode?r.start*4+pos:pos;$('positionDisplay').textContent=String(1+Math.floor(displayBeat/4)).padStart(2,'0')+' : '+String(1+Math.floor(displayBeat%4)).padStart(2,'0');if(songMode&&q('.song-playhead'))q('.song-playhead').style.left=((r.start*4+pos)/(project.arrangement.bars*4)*100)+'%'}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),20000)}
// ----- Portable track & project files, with named local libraries -----
const TRACK_LIBRARY_KEY='riftbeat-track-library-v1', SONG_LIBRARY_KEY='riftbeat-song-library-v1';
const jsonCopy=value=>JSON.parse(JSON.stringify(value));
function libraryRead(key){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v:[]}catch{return[]}}
function libraryWrite(key,items){localStorage.setItem(key,JSON.stringify(items));}
function fileSafe(name){return String(name||'Grimsly').trim().replace(/[^a-z0-9 _.-]/gi,'_').replace(/\s+/g,'-').slice(0,65)||'Grimsly'}
function songName(){return ($('songFileName')?.value||project.projectName||'My Beat').trim().slice(0,64)||'My Beat'}
function nameSample(id){return samples.find(s=>String(s.id)===String(id))}
function captureTrack(id){const tr=findTrack(id);if(!tr)throw Error('Choose a track first');syncActiveTrack();const data={track:jsonCopy(tr),clips:jsonCopy(project.arrangement.clips[id]||[]),mix:jsonCopy(project.mix[id]||{...defaultMix().bass})};if(tr.family==='sampler')data.slicer={sourceId:project.sliceSourceId,markers:[...project.markers]};return data}
function trackAssetIds(data){const ids=new Set();if(data.track.bassSampleId!=null)ids.add(String(data.track.bassSampleId));for(const pad of data.track.kit||[])if(pad.sampleId!=null)ids.add(String(pad.sampleId));if(data.slicer?.sourceId!=null)ids.add(String(data.slicer.sourceId));return [...ids]}
function projectAssetIds(data){const ids=new Set();for(const t of data.arrangement?.tracks||[])if(t.bassSampleId!=null)ids.add(String(t.bassSampleId));for(const t of data.arrangement?.tracks||[])for(const pad of t.kit||[])if(pad.sampleId!=null)ids.add(String(pad.sampleId));if(data.sliceSourceId!=null)ids.add(String(data.sliceSourceId));return [...ids]}
function bytesB64(bytes){let result='';for(let i=0;i<bytes.length;i+=32768)result+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(result)}
function b64Bytes(text){const raw=atob(text);const out=new Uint8Array(raw.length);for(let i=0;i<out.length;i++)out[i]=raw.charCodeAt(i);return out}
async function embedAssets(ids){const out=[];for(const id of ids){const s=nameSample(id);if(!s)continue;const raw=new Uint8Array(await s.raw.arrayBuffer());out.push({id:String(s.id),name:s.name,mime:s.raw.type||'audio/wav',base64:bytesB64(raw)})}return out}
async function restoreAssets(assets){const idMap={};for(const a of Array.isArray(assets)?assets:[]){if(!a||typeof a.base64!=='string'||a.base64.length>120000000||a.base64.length<8)continue;try{const bytes=b64Bytes(a.base64);const restored=await decodeAndAdd(new Blob([bytes],{type:a.mime||'audio/wav'}),String(a.name||'Imported sample').slice(0,256));idMap[String(a.id)]=restored.id}catch(err){status('Skipped a sample that could not be decoded: '+String(a.name||''))}}return idMap}
function remapTrackAssets(data,idMap){if(data.track.bassSampleId!=null)data.track.bassSampleId=idMap[String(data.track.bassSampleId)]??(nameSample(data.track.bassSampleId)?.id??null);for(const p of data.track.kit||[])if(p.sampleId!=null)p.sampleId=idMap[String(p.sampleId)]??(nameSample(p.sampleId)?.id??null);if(data.slicer?.sourceId!=null)data.slicer.sourceId=idMap[String(data.slicer.sourceId)]??(nameSample(data.slicer.sourceId)?.id??null)}
function importTrackSnapshot(data){if(!data||!data.track||!Object.hasOwn(soundFamilies,data.track.family))throw Error('Not a compatible Grimsly track');const raw=data.track;if(!Array.isArray(raw.pattern)||raw.pattern.length>15000||!Array.isArray(data.clips)||data.clips.length>1000)throw Error('Track content is invalid or too large');const oldId=raw.id,newId=newTrackId(),name=String(raw.name||'Imported Track').slice(0,44),preset=soundFamilies[raw.family].some(s=>s[0]===raw.preset)?raw.preset:soundFamilies[raw.family][0][0];const tr={...defaultTrack(newId,raw.family,preset,name,raw.pattern),...jsonCopy(raw),id:newId,name,preset,editor:editorFor(raw.family)};
 if(tr.family==='drums'){ensureKit(tr);normalizeDrumEvents(tr.pattern)}if(tr.family==='bass'&&!tr.sound)tr.sound={...(presets[preset]||presets.reese)};
 project.arrangement.tracks.push(tr);project.arrangement.clips[newId]=data.clips.map(c=>({...jsonCopy(c),id:newClipId(),length:clamp(Math.round(+c.length||2),1,project.arrangement.bars),start:clamp(Math.round(+c.start||0),0,project.arrangement.bars-1),events:cloneEvents(c.events).slice(0,15000)})).filter(c=>c.start+c.length<=project.arrangement.bars);project.mix[newId]={...defaultMix().bass,...jsonCopy(data.mix||{})};
 if(tr.family==='sampler'&&data.slicer?.sourceId!=null){project.sliceSourceId=data.slicer.sourceId;project.markers=Array.isArray(data.slicer.markers)?data.slicer.markers.slice(0,1025):[]}
 selectTrack(newId,false);drawSong();mixer();drawKitBuilder();drawDrums();drawRoll();if(engine)engine.applyMix({...project.mix,master:project.master});save();return tr}
function librarySaveTrack(id){try{const snap=captureTrack(id),lib=libraryRead(TRACK_LIBRARY_KEY),entry={id:crypto.randomUUID?.()||'track-'+Date.now(),name:snap.track.name,created:new Date().toISOString(),snapshot:snap};lib.unshift(entry);libraryWrite(TRACK_LIBRARY_KEY,lib.slice(0,100));status('Saved '+snap.track.name+' to Track Library (on this device)');if($('trackLibraryDialog').open)renderTrackLibrary()}catch(e){status('Track library save failed: '+e.message)}}
async function exportTrack(id){try{const snap=captureTrack(id);status('Packing track and assigned samples…');const assets=await embedAssets(trackAssetIds(snap));download(new Blob([JSON.stringify({format:'grimsly.track',version:1,snapshot:snap,assets})],{type:'application/json'}),fileSafe(snap.track.name)+'.grimslytrack');status('Saved '+snap.track.name+' as a portable track file'+(assets.length?' with '+assets.length+' sample(s)':''))}catch(e){status('Track file save failed: '+e.message)}}
async function importTrackFile(file){if(!file)return;try{if(file.size>95000000)throw Error('File exceeds 95 MB');const data=JSON.parse(await file.text());if(!['grimsly.track','riftbeat.track'].includes(data.format)||data.version!==1)throw Error('Choose a .grimslytrack or legacy .rifttrack file');const snap=data.snapshot;const idMap=await restoreAssets(data.assets);remapTrackAssets(snap,idMap);const tr=importTrackSnapshot(snap);status('Loaded '+tr.name+' as a NEW channel, including its phrases and mixer settings');page('song')}catch(e){status('Could not import track: '+e.message)}}
function renderTrackLibrary(){const root=$('trackLibraryList');root.replaceChildren();const all=libraryRead(TRACK_LIBRARY_KEY);if(!all.length){const p=document.createElement('p');p.className='muted';p.textContent='NO SAVED TRACKS';root.append(p);return}for(const entry of all){const row=document.createElement('div');row.className='vault-row';const title=document.createElement('div');title.className='vault-title';title.textContent=entry.name+' · '+(familyLabel[entry.snapshot?.track?.family]||'TRACK');const load=document.createElement('button');load.textContent='＋ ADD';load.className='primary';load.onclick=()=>{try{const tr=importTrackSnapshot(jsonCopy(entry.snapshot));$('trackLibraryDialog').close();page('song');status('Added saved track '+tr.name+' to the song')}catch(e){status(e.message)}};const file=document.createElement('button');file.textContent='⤓ FILE';file.onclick=()=>{const tr=entry.snapshot?.track;if(!tr)return;const sampleIds=trackAssetIds(entry.snapshot);(async()=>{const assets=await embedAssets(sampleIds);download(new Blob([JSON.stringify({format:'grimsly.track',version:1,snapshot:entry.snapshot,assets})],{type:'application/json'}),fileSafe(tr.name)+'.grimslytrack');status('Exported saved track file')})().catch(e=>status(e.message))};const del=document.createElement('button');del.textContent='DELETE';del.className='ghost';del.onclick=()=>{if(!confirm('Delete saved track "'+entry.name+'" from this device?'))return;libraryWrite(TRACK_LIBRARY_KEY,libraryRead(TRACK_LIBRARY_KEY).filter(x=>x.id!==entry.id));renderTrackLibrary()};row.append(title,load,file,del);root.append(row)}}
function librarySaveSong(){try{syncActiveTrack();project.projectName=songName();const entries=libraryRead(SONG_LIBRARY_KEY);entries.unshift({id:crypto.randomUUID?.()||'song-'+Date.now(),name:project.projectName,created:new Date().toISOString(),project:jsonCopy(project)});libraryWrite(SONG_LIBRARY_KEY,entries.slice(0,30));save();status('Saved song "'+project.projectName+'" to this device (samples remain in Sample Vault)');return true}catch(e){status('Song library save failed: '+e.message);return false}}
function applyProject(loaded){if(!loaded||!loaded.notes||!loaded.arrangement||!Array.isArray(loaded.arrangement.tracks)||loaded.arrangement.tracks.length>128||!loaded.drums)throw Error('Not a valid Grimsly song project');if(playing)stop();clearWamRuntime();const clean=fresh();project={...clean,...loaded,notes:{...clean.notes,...loaded.notes},mix:{...defaultMix(),...loaded.mix},arrangement:{...blankSong(),...loaded.arrangement}};if(![8,16,32,64,128].includes(project.arrangement.bars))project.arrangement.bars=32;ensureSong();selectedClipId=null;songClipboard=null;pianoSelection.clear();drumSelection.clear();const track=activeTrack();if(track)selectTrack(track.id,false);$('bpm').value=project.bpm;$('masterVol').value=project.master;$('masterVolOut').textContent=project.master+'%';$('masterDrive').value=project.masterDrive||0;$('masterDriveOut').textContent=(project.masterDrive||0)+'%';$('songFileName').value=project.projectName||'My Beat';refreshPianoTrackOptions();drawSong();drawDrums();drawRoll();drawKitBuilder();mixer();if(engine){engine.applyMix({...project.mix,master:project.master});engine.setMasterDrive(project.masterDrive||0)}save()}
// A fresh working song never modifies the stored Song Library, Track Library or Sample Vault.
function blankNewTrackProject(){
 const blank=fresh();
 blank.drums=[];
 blank.notes={bass:[],lead:[],pad:[],slices:[]};
 blank.padIds={};
 blank.sliceSourceId=null;
 blank.markers=[];
 blank.projectName='Untitled';
 blank.arrangement=blankSong();
 blank.arrangement.sections=[];
 blank.arrangement.tracks=[defaultTrack('drums','drums','breaks','Drum Kit',[])];
 blank.arrangement.clips={drums:[]};
 blank.mix={drums:{...defaultMix().drums}};
 blank.activeTrackId='drums';
 return blank;
}
function createNewTrackProject(){
 if(playing)stop();
 selectedClipId=null;songClipboard=null;selectedDrum=null;selectedNote=null;
 drumSelection.clear();pianoSelection.clear();drumClipboard=null;pianoClipboard=null;
 lastNoteTrackId='drums';editingTrackId=null;editingMarker=null;editingPointer=false;
 selectedSample=null;
 drumTool='draw';pianoTool='draw';songTool='draw';
 for(const id of ['padPicker','trackDialog','songLibraryDialog','trackLibraryDialog']){const modal=$(id);if(modal?.open)modal.close()}
 applyProject(blankNewTrackProject());
 $('songFileName').value='Untitled';
 $('grooveResult').textContent='';
 $('groovePrompt').value='';
 $('grooveSource').value='synth';
 $('generationType').value='auto';
 $('beatGenerator').open=false;
 $('swing').value=project.swing;
 $('swingVal').textContent=project.swing+'%';
 songToolUI();
 drawSong();drawDrums();drawRoll();drawKitBuilder();renderSamples();drawWave();drawSlices();
 page('song');
 status('NEW');
}
function newTrackEvents(){
 const dialog=$('newProjectDialog');
 $('newTrackBtn').onclick=()=>dialog.showModal();
 $('newProjectCancel').onclick=()=>dialog.close();
 $('newDiscardAndCreate').onclick=()=>{dialog.close();createNewTrackProject()};
 $('newSaveAndCreate').onclick=()=>{if(!librarySaveSong())return;dialog.close();createNewTrackProject()};
}
function renderSongLibrary(){const root=$('songLibraryList');root.replaceChildren();const all=libraryRead(SONG_LIBRARY_KEY);if(!all.length){const p=document.createElement('p');p.className='muted';p.textContent='NO SAVED SONGS';root.append(p);return}for(const entry of all){const row=document.createElement('div');row.className='vault-row';const title=document.createElement('div');title.className='vault-title';title.textContent=entry.name+' · '+(entry.project?.arrangement?.tracks?.length||0)+' tracks';const load=document.createElement('button');load.textContent='OPEN';load.className='primary';load.onclick=()=>{if(!confirm('Open "'+entry.name+'"? Save current song first to keep it.'))return;try{applyProject(jsonCopy(entry.project));$('songLibraryDialog').close();page('song');status('Opened song '+entry.name)}catch(e){status(e.message)}};const del=document.createElement('button');del.textContent='DELETE';del.className='ghost';del.onclick=()=>{if(!confirm('Delete saved song "'+entry.name+'"?'))return;libraryWrite(SONG_LIBRARY_KEY,libraryRead(SONG_LIBRARY_KEY).filter(x=>x.id!==entry.id));renderSongLibrary()};row.append(title,load,del);root.append(row)}}
async function exportProject(){try{syncActiveTrack();project.projectName=songName();const content=jsonCopy(project);status('Packing song, tracks and assigned samples…');const assets=await embedAssets(projectAssetIds(content));download(new Blob([JSON.stringify({format:'grimsly.project',version:1,project:content,assets})],{type:'application/json'}),fileSafe(project.projectName)+'.grimslyproject');status('Saved portable song file'+(assets.length?' with '+assets.length+' assigned sample(s)':''))}catch(e){status('Song file export failed: '+e.message)}}
async function importProjectFile(file){if(!file)return;try{if(file.size>195000000)throw Error('Song file exceeds 195 MB');const data=JSON.parse(await file.text());if(!['grimsly.project','riftbeat.project'].includes(data.format)||data.version!==1)throw Error('Choose a .grimslyproject or legacy .riftproject file');if(!confirm('Replace your current song with the imported song? Save it first if needed.'))return;const loaded=data.project;if(!loaded||!loaded.arrangement||!Array.isArray(loaded.arrangement.tracks))throw Error('Invalid song structure');const ids=await restoreAssets(data.assets);for(const t of loaded.arrangement.tracks)if(t.bassSampleId!=null)t.bassSampleId=ids[String(t.bassSampleId)]??(nameSample(t.bassSampleId)?.id??null);for(const t of loaded.arrangement.tracks)for(const pad of t.kit||[])if(pad.sampleId!=null)pad.sampleId=ids[String(pad.sampleId)]??(nameSample(pad.sampleId)?.id??null);if(loaded.sliceSourceId!=null)loaded.sliceSourceId=ids[String(loaded.sliceSourceId)]??(nameSample(loaded.sliceSourceId)?.id??null);if(loaded.padIds)for(const k of Object.keys(loaded.padIds))loaded.padIds[k]=ids[String(loaded.padIds[k])]??(nameSample(loaded.padIds[k])?.id??null);applyProject(loaded);page('song');status('Opened '+(loaded.projectName||file.name)+' with '+Object.keys(ids).length+' audio assets')}catch(e){status('Could not open song file: '+e.message)}}
function fileVaultEvents(){
 $('songFileName').value=project.projectName||'My Beat';
 $('trackSaveLibrary').onclick=()=>librarySaveTrack(activeTrack()?.id);$('trackLibraryOpen').onclick=()=>{renderTrackLibrary();$('trackLibraryDialog').showModal()};$('trackSaveFile').onclick=()=>exportTrack(activeTrack()?.id);
 $('trackFileOpen').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';await importTrackFile(file)};
 $('songSaveLibrary').onclick=librarySaveSong;$('songLibraryOpen').onclick=()=>{renderSongLibrary();$('songLibraryDialog').showModal()};$('songSaveFile').onclick=exportProject;
 $('songFileOpen').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';await importProjectFile(file)};
}
function basicEvents(){qa('.tab').forEach(b=>b.addEventListener('click',()=>page(b.dataset.page)));$('playBtn').onclick=play;$('metronomeBtn').onclick=()=>{clickOn=!clickOn;$('metronomeBtn').textContent=clickOn?'CLICK ON':'CLICK OFF'};$('bpm').onchange=e=>{project.bpm=clamp(+e.target.value||174,60,200);if(playing){stop();play()}save()};$('saveBtn').onclick=save;$('exportBtn').onclick=exportLoop;$('masterVol').oninput=e=>{project.master=+e.target.value;$('masterVolOut').textContent=project.master+'%';if(engine)engine.applyMix({...project.mix,master:project.master})};$('masterVol').onchange=save;if($('masterDrive'))$('masterDrive').oninput=e=>{const v=+e.target.value;$('masterDriveOut').textContent=v+'%';project.masterDrive=v;if(engine)engine.setMasterDrive(v)};if($('masterDrive'))$('masterDrive').onchange=save;requestAnimationFrame(updateMeters)}
function page(id){if(id==='bass'&&!songTracks().some(t=>t.family==='bass'))bassTargetTrack();if(id==='drums'&&activeTrack()?.family!=='drums'){const t=songTracks().find(t=>t.family==='drums');if(t)selectTrack(t.id,false)}else if(id==='bass'&&activeTrack()?.family!=='bass'){const t=songTracks().find(t=>t.family==='bass');if(t)selectTrack(t.id,false)}qa('.tab').forEach(b=>b.classList.toggle('active',b.dataset.page===id));qa('.page').forEach(s=>s.classList.toggle('active',s.id==='page-'+id));if(id==='samples'){drawWave();drawSlices()}if(id==='piano')drawRoll();if(id==='bass'){setBassUI();drawScope()};if(id==='song')drawSong();if(id==='drums')drawKitBuilder()}
// ----- Full multitrack arranger: independent per-track patterns and sound engines -----
function newClipId(){return 'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function newTrackId(){return 'tr'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function clipEvents(id){const tr=findTrack(id);if(!tr)return[];if(project.activeTrackId===id)syncActiveTrack();return cloneEvents(tr.pattern)}
function clipById(id){if(!id)return null;for(const tr of songTracks()){const c=project.arrangement.clips[tr.id]?.find(c=>c.id===id);if(c)return {clip:c,track:tr.id}}return null}
function selectedClip(){return clipById(selectedClipId)}
function clipFits(id,start,length,except=null){const a=project.arrangement;return start>=0&&length>=1&&start+length<=a.bars&&!(a.clips[id]||[]).some(c=>c.id!==except&&start<c.start+c.length&&c.start<start+length)}
function songModeUI(){const mode=project.arrangement.mode;qa('[data-song-mode]').forEach(b=>{const on=b.dataset.songMode===mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});$('songBarCount').textContent=project.arrangement.bars+' BARS';const r=playbackRange();$('songPlayRange').textContent=project.arrangement.loop?.enabled?`LOOP: bars ${r.start+1}–${r.end}`:`AUTO: bars 1–${r.end} (last audible clip)`;$('songLoopToggle').classList.toggle('active',!!project.arrangement.loop?.enabled);$('songLoopToggle').setAttribute('aria-pressed',String(!!project.arrangement.loop?.enabled));$('exportBtn').textContent=mode==='song'?'EXPORT SONG WAV':'EXPORT LOOP WAV'}
function songToolUI(){qa('[data-song-tool]').forEach(b=>{const on=b.dataset.songTool===songTool;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});$('songPaste').classList.toggle('active',songTool==='paste');$('songPaste').setAttribute('aria-pressed',String(songTool==='paste'));const s=selectedClip(),tr=s&&findTrack(s.track);$('songSelectionInfo').textContent=s?`${tr?.name||s.track} · bars ${s.clip.start+1}–${s.clip.start+s.clip.length} · ${s.clip.events.length} events${songClipboard?' · clipboard ready':''}`:`No clip selected${songClipboard?' · clipboard ready':''}`}
function setSongTool(mode){songTool=mode;songToolUI();status('Song tool: '+mode.toUpperCase())}
function barAtPointer(ev,lane){const r=lane.getBoundingClientRect();return clamp(Math.floor((ev.clientX-r.left)/r.width*project.arrangement.bars),0,project.arrangement.bars-1)}
function createSongClip(id,bar,length){const a=project.arrangement;length=Math.min(length,a.bars-bar);if(!clipFits(id,bar,length))return status('Cannot place clip: lane occupied or outside song');const c={id:newClipId(),start:bar,length,events:clipEvents(id)};a.clips[id].push(c);selectedClipId=c.id;drawSong();save();status('Added '+length+'-bar clip to '+findTrack(id)?.name+' at bar '+(bar+1));return c}
function pasteSongClip(id,bar){if(!songClipboard)return status('Copy a clip first');if(findTrack(songClipboard.track)?.family!==findTrack(id)?.family)return status('Paste into a track of the same family');const n=songClipboard.data,len=n.length;if(!clipFits(id,bar,len))return status('Not enough free bars to paste here');const c={id:newClipId(),start:bar,length:len,events:cloneEvents(n.events)};project.arrangement.clips[id].push(c);selectedClipId=c.id;songTool='select';drawSong();save();status('Pasted phrase to '+findTrack(id).name+' at bar '+(bar+1))}
function deleteSongClip(){const s=selectedClip();if(!s)return status('Select a clip first');project.arrangement.clips[s.track]=project.arrangement.clips[s.track].filter(c=>c.id!==s.clip.id);selectedClipId=null;drawSong();save();status('Deleted selected clip')}
function copySongClip(){const s=selectedClip();if(!s)return status('Select a clip first');songClipboard={track:s.track,data:{length:s.clip.length,events:cloneEvents(s.clip.events)}};songToolUI();status('Copied '+findTrack(s.track).name+' clip; tap PASTE then free space in compatible lane')}
function openSongClip(){const s=selectedClip();if(!s)return status('Select a clip to edit');selectTrack(s.track,false);const tr=findTrack(s.track);if(tr.family==='drums'){project.drums=normalizeDrumEvents(cloneEvents(s.clip.events))}else{project.notes[tr.editor]=cloneEvents(s.clip.events)}refreshPianoTrackOptions();page('piano');drawRoll();save();status('Editing '+tr.name+' clip. Return to SONG and UPDATE SELECTED CLIP to apply changes.')}
function updateSongClip(){const s=selectedClip();if(!s)return status('Select a clip to update');if(project.activeTrackId!==s.track)return status('Open this clip in editor first');s.clip.events=clipEvents(s.track);drawSong();save();status('Updated '+findTrack(s.track)?.name+' clip with edited notes')}
function soundName(tr){return soundFamilies[tr.family]?.find(p=>p[0]===tr.preset)?.[1]||tr.preset}
function addLoopHighlight(lane){const a=project.arrangement;if(!a.loop?.enabled)return;const region=document.createElement('div');region.className='song-loop-highlight';region.style.left=(a.loop.start/a.bars*100)+'%';region.style.width=((a.loop.end-a.loop.start)/a.bars*100)+'%';lane.prepend(region)}
function installLoopDrag(lane,existingEvent=null){const startDrag=e=>{if(e.button!==undefined&&e.button!==0)return;if(lane.classList.contains('song-lane-track')&&songTool!=='loop')return;if(e.target.closest('.song-clip'))return;e.preventDefault();const a=project.arrangement,begin=barAtPointer(e,lane);let finish=begin;a.loop={enabled:true,start:begin,end:begin+1};a.mode='song';const live=()=>{let el=q('.song-loop-highlight',lane);if(!el){el=document.createElement('div');el.className='song-loop-highlight';lane.prepend(el)}el.style.left=a.loop.start/a.bars*100+'%';el.style.width=(a.loop.end-a.loop.start)/a.bars*100+'%'};live();lane.setPointerCapture(e.pointerId);const move=ev=>{if(ev.pointerId!==e.pointerId)return;finish=barAtPointer(ev,lane);a.loop.start=Math.min(begin,finish);a.loop.end=Math.max(begin,finish)+1;live()};const done=ev=>{if(ev.pointerId!==e.pointerId)return;lane.removeEventListener('pointermove',move);lane.removeEventListener('pointerup',done);lane.removeEventListener('pointercancel',done);if(playing){stop();play()}drawSong();save();status(`Looping bars ${a.loop.start+1}–${a.loop.end}; only this highlighted section plays`)};lane.addEventListener('pointermove',move);lane.addEventListener('pointerup',done);lane.addEventListener('pointercancel',done)};if(existingEvent)startDrag(existingEvent);else lane.addEventListener('pointerdown',startDrag)}

function drawSong(){const a=project.arrangement,root=$('songGrid');if(!root)return;const scroller=$('songScroll'),oldScroll=scroller.scrollLeft;root.replaceChildren();root.style.width=Math.max(900,140+a.bars*52)+'px';root.style.setProperty('--barpct',(100/a.bars)+'%');$('songBars').value=String(a.bars);$('sectionBar').max=a.bars;
 const ruler=document.createElement('div');ruler.className='song-ruler';ruler.innerHTML='<div class="song-ruler-label">BAR / SECTION</div>';const ticks=document.createElement('div');ticks.className='song-ruler-track';for(let bar=0;bar<a.bars;bar++){const el=document.createElement('span');el.className='song-ruler-cell'+(bar%4===0?' big':'');el.style.left=(bar/a.bars*100)+'%';el.textContent=bar+1;ticks.append(el)}for(const m of a.sections){if(m.bar>=a.bars)continue;let el=document.createElement('span');el.className='song-section-marker';el.style.left=(m.bar/a.bars*100)+'%';el.textContent=m.name;ticks.append(el)}ruler.append(ticks);root.append(ruler);installLoopDrag(ticks);addLoopHighlight(ticks);
 for(const tr of songTracks()){const id=tr.id,lane=document.createElement('div');lane.className='song-lane';const heading=document.createElement('div');heading.className='song-label track-heading song-lane-label-'+tr.family;const pick=document.createElement('button');pick.type='button';pick.className='song-track-pick';pick.title='Assign instrument and sound';pick.textContent='▾ '+tr.name;pick.onclick=()=>openTrackDialog(id);const description=document.createElement('small');description.textContent=familyLabel[tr.family]+' · '+soundName(tr);const roll=document.createElement('button');roll.type='button';roll.className='song-track-roll';roll.textContent='♬ PIANO';roll.title='Open this channel in piano roll';roll.onclick=()=>{selectTrack(id,false);page('piano');status('Editing '+tr.name+' on piano roll')};const saveTrackButton=document.createElement('button');saveTrackButton.type='button';saveTrackButton.className='song-track-save';saveTrackButton.textContent='▣ SAVE';saveTrackButton.title='Save this instrument channel to your Track Library';saveTrackButton.onclick=()=>librarySaveTrack(id);heading.append(pick,description,roll,saveTrackButton);lane.append(heading);const body=document.createElement('div');body.className='song-lane-track';body.dataset.track=id;lane.append(body);root.append(lane);addLoopHighlight(body);
  body.onpointerdown=e=>{if(e.target!==body)return;const bar=barAtPointer(e,body);if(songTool==='loop'){installLoopDrag(body,e);return}if(songTool==='paste'){pasteSongClip(id,bar);return}if(songTool==='erase')return;if(songTool==='select'){selectedClipId=null;drawSong();return}createSongClip(id,bar,+$('clipBars').value)};
  for(const c of a.clips[id]||[]){if(c.start>=a.bars)continue;const el=document.createElement('div');el.className='song-clip song-clip-'+tr.family+(selectedClipId===c.id?' selected':'');el.dataset.clipId=c.id;el.style.left=(c.start/a.bars*100)+'%';el.style.width=`calc(${c.length/a.bars*100}% - 2px)`;el.title=`${tr.name}: bars ${c.start+1}–${c.start+c.length}; ${c.events.length} events`;
   const title=document.createElement('div');title.className='song-clip-title';title.textContent=tr.name;el.append(title);const subtitle=document.createElement('div');subtitle.className='song-clip-sub';subtitle.textContent=`${c.length} BAR${c.length!==1?'S':''} · ${c.events.length} EVENTS`;el.append(subtitle);
   for(let k=0;k<Math.ceil(c.length/2);k++)for(const ev of c.events.slice(0,80)){const at=8*k+ev.time;if(at>=c.length*4)continue;let tick=document.createElement('i');tick.className='song-clip-tick';tick.style.left=(at/(c.length*4)*100)+'%';el.append(tick)}
   const handle=document.createElement('div');handle.className='song-clip-resize';handle.setAttribute('aria-label','Resize clip');el.append(handle);body.append(el);
   el.onpointerdown=e=>{e.stopPropagation();if(songTool==='erase'){selectedClipId=c.id;deleteSongClip();return}if(songTool==='paste'){pasteSongClip(id,barAtPointer(e,body));return}selectedClipId=c.id;const resizing=e.target===handle,startX=e.clientX,startBar=c.start,startLength=c.length,rect=body.getBoundingClientRect();let didMove=false;
    el.setPointerCapture(e.pointerId);const move=ev=>{if(ev.pointerId!==e.pointerId)return;const diff=ev.clientX-startX;if(Math.abs(diff)>5)didMove=true;const bars=Math.round(diff/rect.width*a.bars);if(resizing){const len=clamp(startLength+bars,1,a.bars-startBar);if(clipFits(id,startBar,len,c.id)){c.length=len;el.style.width=`calc(${len/a.bars*100}% - 2px)`}}else if(songTool==='draw'||songTool==='select'){const start=clamp(startBar+bars,0,a.bars-c.length);if(clipFits(id,start,c.length,c.id)){c.start=start;el.style.left=(start/a.bars*100)+'%'}}};
    const done=ev=>{if(ev.pointerId!==e.pointerId)return;el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',done);el.removeEventListener('pointercancel',cancel);if(ev.type!=='pointercancel'&&didMove)save();drawSong()};const cancel=ev=>{c.start=startBar;c.length=startLength;done(ev)};el.addEventListener('pointermove',move);el.addEventListener('pointerup',done);el.addEventListener('pointercancel',cancel);songToolUI()};
  }
 }
 const head=q('.song-ruler-track',root),playhead=document.createElement('div');playhead.className='song-playhead'+(playing&&a.mode==='song'?' visible':'');playhead.style.left=(playing&&ctx?((playbackRange().start*4+Math.max(0,(ctx.currentTime-clockStart)/beatSeconds())%((playbackRange().end-playbackRange().start)*4))/(a.bars*4))*100:0)+'%';head.append(playhead);
 scroller.scrollLeft=oldScroll;songToolUI();songModeUI();$('trackCount').textContent=songTracks().length+(songTracks().length===1?' TRACK':' TRACKS');
}
function trackFamilyOptions(){const sel=$('trackFamily');sel.replaceChildren();for(const family of Object.keys(soundFamilies)){const op=document.createElement('option');op.value=family;op.textContent=familyLabel[family];sel.append(op)}}
function trackSoundOptions(preset){const sel=$('trackSound'),choices=soundFamilies[$('trackFamily').value]||[];sel.replaceChildren();for(const [value,label] of choices){const op=document.createElement('option');op.value=value;op.textContent=label;sel.append(op)}if(preset&&choices.some(x=>x[0]===preset))sel.value=preset}
function openTrackDialog(id=null){editingTrackId=id;const tr=id?findTrack(id):null;$('trackDialogTitle').textContent=tr?'TRACK SETTINGS':'ADD INSTRUMENT TRACK';$('trackFamily').value=tr?.family||'synth';trackSoundOptions(tr?.preset);$('trackName').value=tr?.name||'';$('trackDelete').hidden=!tr;$('trackDialog').showModal()}
function commitTrackDialog(){const family=$('trackFamily').value,preset=$('trackSound').value,name=$('trackName').value.trim()||soundName({family,preset}),a=project.arrangement;
 if(editingTrackId){const tr=findTrack(editingTrackId);if(!tr)return;if(project.activeTrackId===tr.id)syncActiveTrack();const oldFamily=tr.family;const oldPreset=tr.preset;if(oldFamily!==family&&(a.clips[tr.id]||[]).length&&!confirm('Changing instrument families will clear this track’s incompatible clips. Continue?'))return;Object.assign(tr,{family,editor:editorFor(family),preset,name});if(oldFamily!==family){if(tr.soundfont){delete tr.soundfont;engine?.setSoundfont(tr.id,null)}if(tr.wamInstrument){delete tr.wamInstrument;detachWAM(tr.id)}tr.pattern=[];if(family==='drums')tr.kit=emptyKit();else delete tr.kit;if(family==='bass')tr.sound={...(presets[preset]||presets.reese)}}else if(family==='bass'&&oldPreset!==preset)tr.sound={...(presets[preset]||presets.reese)};if(oldFamily!==family)a.clips[tr.id]=[];if(project.activeTrackId===tr.id){if(family==='drums')project.drums=[];else project.notes[tr.editor]=[];selectTrack(tr.id,false)}status('Updated '+name)}
 else{const id=newTrackId(),tr=defaultTrack(id,family,preset,name,[]);a.tracks.push(tr);a.clips[id]=[];project.mix[id]={...defaultMix().bass};selectTrack(id,false);status('Created independent track '+name)}
 $('trackDialog').close();refreshPianoTrackOptions();drawSong();mixer();if(engine)engine.applyMix({...project.mix,master:project.master});save()}
function removeTrack(){const id=editingTrackId;if(!id)return;if(songTracks().length===1)return status('Keep at least one track');const tr=findTrack(id);if(!confirm('Delete '+tr.name+' and all its clips?'))return;
 if(tr.wamInstrument)detachWAM(tr.id);for(const fx of project.mix[id]?.fx||[])if(fx.type==='wam')detachWAM(tr.id,fx.id);engine?.setSoundfont(id,null);
 project.arrangement.tracks=songTracks().filter(t=>t.id!==id);delete project.arrangement.clips[id];delete project.mix[id];if(activeTrack()?.id===id){project.activeTrackId=project.arrangement.tracks[0].id;const next=activeTrack();if(next.family==='drums')project.drums=cloneEvents(next.pattern);else{project.notes[next.editor]=cloneEvents(next.pattern);if(next.family==='bass')project.bass={...(next.sound||presets.reese)}}}
 if(selectedClipId&&!clipById(selectedClipId))selectedClipId=null;$('trackDialog').close();refreshPianoTrackOptions();drawSong();mixer();save();status('Removed '+tr.name)}
function starterSong(){const a=project.arrangement;if(songTracks().some(t=>a.clips[t.id].length)&&!confirm('Replace existing clips with a starter arrangement?'))return;for(const tr of songTracks())a.clips[tr.id]=[];
 const put=(id,start,len)=>{if(start+len<=a.bars)a.clips[id].push({id:newClipId(),start,length:len,events:clipEvents(id)})};
 for(const tr of songTracks()){if(tr.family==='drums'){put(tr.id,0,4);put(tr.id,4,4);put(tr.id,8,8);put(tr.id,16,8)}else if(tr.family==='bass'){put(tr.id,4,4);put(tr.id,8,8);put(tr.id,16,8)}else if(tr.family==='synth'){put(tr.id,tr.preset==='atmos'?0:8,8);put(tr.id,16,8)}else put(tr.id,8,8)}
 a.sections=[{bar:0,name:'INTRO'},{bar:8,name:'DROP'},{bar:16,name:'BREAKDOWN'},{bar:24,name:'OUTRO'}].filter(s=>s.bar<a.bars);selectedClipId=null;drawSong();save();status('Built starter arrangement across '+songTracks().length+' tracks')}
function songEvents(){const a=new Proxy({}, {get(_t,k){return project.arrangement[k]},set(_t,k,v){project.arrangement[k]=v;return true}});
 qa('[data-song-mode]').forEach(b=>b.onclick=()=>{a.mode=b.dataset.songMode;if(playing){stop();play()}drawSong();save();status(a.mode==='song'?'Full song playback enabled':'2-bar loop playback enabled')});
 $('songBars').onchange=e=>{const next=+e.target.value;if(songTracks().some(t=>a.clips[t.id].some(c=>c.start+c.length>next))){e.target.value=a.bars;return status('Move or shorten clips beyond bar '+next)}a.bars=next;a.loop.end=Math.min(a.loop.end,next);a.loop.start=Math.min(a.loop.start,a.loop.end-1);a.sections=a.sections.filter(s=>s.bar<next);drawSong();save()};
 qa('[data-song-tool]').forEach(b=>b.onclick=()=>setSongTool(b.dataset.songTool));
 $('songLoopToggle').onclick=()=>{const a=project.arrangement;a.loop.enabled=!a.loop.enabled;if(a.loop.enabled){const end=songContentEnd();if(a.loop.end>a.bars||a.loop.start>=end){a.loop.start=0;a.loop.end=end}a.mode='song'}if(playing){stop();play()}drawSong();save()};
 $('songLoopClear').onclick=()=>{project.arrangement.loop.enabled=false;if(playing){stop();play()}drawSong();save();status('Loop region cleared; playback follows the last clip containing notes')};
 $('songCopy').onclick=copySongClip;$('songPaste').onclick=()=>{if(!songClipboard)return status('Copy a clip first');setSongTool('paste');status('Tap free space in a compatible instrument lane to paste')};
 $('songDuplicate').onclick=()=>{const s=selectedClip();if(!s)return status('Select a clip first');songClipboard={track:s.track,data:{length:s.clip.length,events:cloneEvents(s.clip.events)}};pasteSongClip(s.track,s.clip.start+s.clip.length)};
 $('songDelete').onclick=deleteSongClip;$('songLoadClip').onclick=openSongClip;$('songUpdateClip').onclick=updateSongClip;
 $('songStarter').onclick=starterSong;$('songClear').onclick=()=>{if(songTracks().some(t=>a.clips[t.id].length)&&!confirm('Clear all song clips? Instrument patterns are kept.'))return;for(const tr of songTracks())a.clips[tr.id]=[];selectedClipId=null;drawSong();save();status('Cleared song clips')};
 $('songAddSection').onclick=()=>{const bar=clamp((+$('sectionBar').value||1)-1,0,a.bars-1),name=$('sectionName').value;a.sections=a.sections.filter(s=>s.bar!==bar);a.sections.push({bar,name});a.sections.sort((x,y)=>x.bar-y.bar);drawSong();save()};
 $('songRemoveSection').onclick=()=>{const bar=clamp((+$('sectionBar').value||1)-1,0,a.bars-1);a.sections=a.sections.filter(s=>s.bar!==bar);drawSong();save()};
 trackFamilyOptions();$('trackFamily').onchange=()=>trackSoundOptions();$('trackSound').onchange=()=>{if(!$('trackName').value.trim())$('trackName').placeholder=soundFamilies[$('trackFamily').value]?.find(s=>s[0]===$('trackSound').value)?.[1]||''};
 $('addTrack').onclick=()=>openTrackDialog();$('trackSave').onclick=commitTrackDialog;$('trackDelete').onclick=removeTrack;$('trackPreview').onclick=()=>{audio();const family=$('trackFamily').value,preset=$('trackSound').value,id=activeTrack()?.id||'bass',when=ctx.currentTime+.04;if(family==='drums'){engine.drum({track:'kick',vel:105},when,{},'drums',preset);engine.drum({track:'snare',vel:96},when+.35,{},'drums',preset)}else if(family==='sampler'){status('Import a break or sample in Sampler to audition slice keys');return}else{engine.synth({pitch:family==='bass'?42:60,vel:115},when,.65,id,{...(presets[preset]||presets.reese),bpm:project.bpm},{family,preset})}status('Audition: '+(soundFamilies[family]?.find(s=>s[0]===preset)?.[1]||preset))};$('trackEdit').onclick=()=>{if(selectedClip())openTrackDialog(selectedClip().track);else if(activeTrack())openTrackDialog(activeTrack().id)};
 refreshPianoTrackOptions();drawSong();
}
// ----- Prompt-to-instrument: local keyword interpretation, NOT hosted AI or pretrained audio generation -----
function generateInstrumentFromPrompt(prompt,requested='auto'){
 const p=prompt.toLowerCase();
 const orchestra=/(orchestra|orchestral|violin|viola|cello|string section|pizzicato|trumpet|trombone|horn|brass|flute|woodwind|choir|timpani)/.test(p);
 const bass=/(bass|reese|sub|808|wobble|neuro|growl|low end|low-end)/.test(p);
 const family=requested==='auto'?(orchestra?'orchestra':bass?'bass':'synth'):requested;
 const has=(r)=>r.test(p);
 let preset='supersaw';
 if(family==='bass')preset=has(/808|sub|sine|clean low/)?'808':has(/acid|303|squelch/)?'acid':has(/fm|metal|robot|neuro|tear/)?'neuro':has(/wobble|dubstep|modulat/)?'wobble':has(/growl|fuzz|filthy|distort|nasty|aggress|crunch/)?'growl':has(/smooth|liquid|warm/)?'liquid':has(/electric|bell/)?'fm':'reese';
 else if(family==='orchestra')preset=has(/pizz|plucked string/)?'pizz':has(/brass|horn|trumpet|trombone/)?'brass':has(/flute|woodwind/)?'flute':has(/choir|vocal/)?'choir':has(/timpani|drum/)?'timpani':'strings';
 else preset=has(/pluck|short stab/)?'pluck':has(/glass|bell|chime|icy/)?'glass':has(/acid|squelch|303/)?'acidlead':has(/arp|sequence/)?'arp':has(/pad|ambient|atmos|wide|cinematic|lush/)?'atmos':has(/chord|stab/)?'chords':has(/fm|electric|keys|rhodes/)?'fmkeys':'supersaw';
 const trackLabel=family==='bass'?'Bass':family==='orchestra'?'Orchestra':'Synth';
 const adjectives=p.match(/(nasty|dark|deep|metallic|dirty|screaming|warm|liquid|airy|cinematic|glassy|acid|heavy|crunchy|wide|icy|distorted)/g)||[];
 const name=((adjectives.slice(0,2).map(s=>s[0].toUpperCase()+s.slice(1)).join(' ')||soundName({family,preset}))+' '+(adjectives.length?'':trackLabel)).trim().slice(0,36);
 const patch={...(presets[preset]||presets.reese)};
 if(family==='bass'||family==='synth'){
  // The synth engine supports these real oscillator, filter, envelope and distortion parameters.
  patch.wave1=has(/smooth|sine|clean sub|pure/)?'sine':has(/square|hollow|8.?bit/)?'square':has(/bell|icy|soft|mellow/)?'triangle':'sawtooth';
  patch.wave2=has(/metal|robot|neuro|harsh/)?'square':has(/soft|sine|clean/)?'sine':'sawtooth';
  patch.wave3=has(/rumbl|deep|sub|808/)?'sine':has(/metal|harsh|growl/)?'square':'triangle';
  patch.detune=has(/wide|reese|chorus|detune|massive|huge/)?32:has(/tight|clean|mono/)?1:has(/growl|filthy|nasty/)?22:9;
  patch.drive=has(/destroy|extreme|filthy|nasty|screaming/)?90:has(/dirty|distort|crunch|grit|hard|aggress/)?68:has(/warm|saturat/)?27:8;
  patch.fm=has(/metal|robot|neuro|ring|fm|growl/)?85:has(/digital|edge|harsh/)?42:0;
  patch.cutoff=has(/dark|muffled|underwater|deep/)?520:has(/bright|scream|razor|sharp/)?5600:has(/warm|rounded/)?1450:2400;
  patch.resonance=has(/squelch|acid|resonan/)?13:has(/growl|neuro|metal/)?9:3;
  patch.wobbleRate=has(/fast wobble|rapid wobble/)?0.25:has(/wobble|pulsat|movement|lfo/)?1:0;
  patch.wobbleDepth=patch.wobbleRate?75:0;
  patch.attack=has(/slow|swelling|soft attack/)?160:has(/pluck|punch|snappy|sharp attack/)?2:8;
  patch.release=has(/long|sustain|evolving|tail/)?650:has(/short|tight|staccato/)?95:250;
  patch.level1=has(/sub|808|sine/)?55:80;patch.level2=has(/wide|massive|huge/)?70:48;patch.level3=has(/deep|sub|808/)?95:45;
 }
 return {family,preset,name,sound:(family==='bass'||family==='synth')?patch:null};
}
function createGeneratedInstrument(prompt,requested){
 const spec=generateInstrumentFromPrompt(prompt,requested);
 syncActiveTrack();
 const id=newTrackId(),tr=defaultTrack(id,spec.family,spec.preset,spec.name,[]);
 if(spec.sound){tr.sound={...spec.sound};tr.customSound=true;}
 project.arrangement.tracks.push(tr);project.arrangement.clips[id]=[];project.mix[id]={...defaultMix().bass};
 if(engine)engine.applyMix({...project.mix,master:project.master});
 selectTrack(id,false);refreshPianoTrackOptions();drawSong();mixer();save();page('piano');
 $('grooveResult').textContent=`${tr.name.toUpperCase()} · ${spec.preset.toUpperCase()} · ${spec.sound?'3 OSC + FILTER + DRIVE':'INSTRUMENT'}`;
 $('beatGenerator').open=false;
 status('Created '+tr.name+' · tap piano keys or write notes');
}
function ensureGeneratorDrumTrack(){
 let tr=activeTrack()?.family==='drums'?activeTrack():songTracks().find(t=>t.family==='drums');
 if(!tr){syncActiveTrack();tr=defaultTrack(newTrackId(),'drums','breaks','Generated Drum Kit',[]);project.arrangement.tracks.push(tr);project.arrangement.clips[tr.id]=[];project.mix[tr.id]={...defaultMix().bass};if(engine)engine.applyMix({...project.mix,master:project.master})}
 selectTrack(tr.id,false);return tr;
}

// ----- Drum hits: slide freely, tap-to-erase, multi-select and clipboard -----
const drumNames=drumSlots;
function snap(v,id){const step=+$(id).value;return step?Math.round(v/step)*step:v}
function beatFromPointer(e,trackEl,snapId){const r=trackEl.getBoundingClientRect();return clamp(snap((e.clientX-r.left)/r.width*8,snapId),0,7.99)}
function updateEditTools(kind){
 const mode=kind==='drum'?drumTool:pianoTool,selection=kind==='drum'?drumSelection:pianoSelection;
 qa(`[data-${kind}-tool]`).forEach(b=>{const active=b.dataset[kind+'Tool']===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 const paste=$(kind==='drum'?'drumPaste':'pianoPaste');paste.classList.toggle('active',mode==='paste');paste.setAttribute('aria-pressed',String(mode==='paste'));
 const clip=kind==='drum'?drumClipboard:pianoClipboard;
 $(kind==='drum'?'drumSelectionInfo':'pianoSelectionInfo').textContent=`${selection.size} ${kind==='drum'?'hits':'notes'} selected${clip?' · '+clip.items.length+' copied':''}`;
}
function changeTool(kind,mode){if(kind==='drum')drumTool=mode;else pianoTool=mode;updateEditTools(kind);status(`${kind==='drum'?'Drums':'Piano roll'}: ${mode.toUpperCase()} tool`)}
function setSelectBox(container,startX,startY,endX,endY){
 let el=q('.selection-rect',container);if(!el){el=document.createElement('div');el.className='selection-rect';container.append(el)}
 const r=container.getBoundingClientRect(),left=clamp(Math.min(startX,endX)-r.left,0,r.width),right=clamp(Math.max(startX,endX)-r.left,0,r.width),top=clamp(Math.min(startY,endY)-r.top,0,r.height),bottom=clamp(Math.max(startY,endY)-r.top,0,r.height);
 Object.assign(el.style,{left:left+'px',top:top+'px',width:Math.max(1,right-left)+'px',height:Math.max(1,bottom-top)+'px'});
}
function boxIntersects(a,b){return a.left<=b.right&&a.right>=b.left&&a.top<=b.bottom&&a.bottom>=b.top}
function startBoxGesture(e,cell,root,kind,commit){
 const x=e.clientX,y=e.clientY,prior=e.shiftKey?new Set(kind==='drum'?drumSelection:pianoSelection):new Set();let moved=false;
 cell.setPointerCapture(e.pointerId);
 const move=ev=>{if(ev.pointerId!==e.pointerId)return;if(Math.hypot(ev.clientX-x,ev.clientY-y)<7&&!moved)return;moved=true;setSelectBox(root,x,y,ev.clientX,ev.clientY)};
 const finish=ev=>{if(ev.pointerId!==e.pointerId)return;cell.removeEventListener('pointermove',move);cell.removeEventListener('pointerup',finish);cell.removeEventListener('pointercancel',cancel);
   q('.selection-rect',root)?.remove();if(ev.type==='pointercancel')return;
   if(!moved){commit(null,prior);return}
   commit({left:Math.min(x,ev.clientX),right:Math.max(x,ev.clientX),top:Math.min(y,ev.clientY),bottom:Math.max(y,ev.clientY)},prior)
 };
 const cancel=ev=>finish(ev);
 cell.addEventListener('pointermove',move);cell.addEventListener('pointerup',finish);cell.addEventListener('pointercancel',cancel);
}
function drawDrums(){
 const root=$('drumTimeline');root.oncontextmenu=e=>{if(e.target.closest('.timeline-track, .hit'))e.preventDefault()};root.replaceChildren();
 drumSelection=new Set([...drumSelection].filter(hit=>project.drums.includes(hit)));
 for(const track of drumNames){
  const row=document.createElement('div');row.className='timeline-row';const label=document.createElement('button');label.className='timeline-label pad-lane-label';const pad=ensureKit(activeTrack()).find(p=>p.id===track);label.textContent=(drumSlots.indexOf(track)+1)+'. '+(pad?.name||track)+' ▾';label.title='Choose a sample for '+(pad?.name||track);label.onclick=()=>openPadPicker(activeTrack()?.id,track);const timing=document.createElement('div');timing.className='timeline-track';timing.dataset.track=track;row.append(label,timing);root.append(row);
  const bar=q('.timeline-track',row);
  bar.onpointerdown=e=>{if(e.target!==bar)return;
   if(e.button!==0){if(e.button===2){e.preventDefault();const t=beatFromPointer(e,bar,'drumSnap');const hit=project.drums.find(h=>h.track===track&&Math.abs(h.time-t)<=.14);if(hit){project.drums.splice(project.drums.indexOf(hit),1);drumSelection.delete(hit);if(selectedDrum===hit)selectedDrum=null;drawDrums();save();status('Drum hit erased')}}return;}
   if(drumTool==='select'){
    startBoxGesture(e,bar,root,'drum',(rect,prior)=>{drumSelection=new Set(prior);if(rect)qa('.hit',root).forEach(el=>{if(boxIntersects(rect,el.getBoundingClientRect()))drumSelection.add(el._hit)});selectedDrum=[...drumSelection].at(-1)||null;drawDrums();drawSelectedDrum()});return;
   }
   if(drumTool==='paste'){pasteDrums(beatFromPointer(e,bar,'drumSnap'));return}
   if(drumTool==='erase')return;
   const hit={track,pitch:drumPitch(track),length:.25,time:beatFromPointer(e,bar,'drumSnap'),vel:105};project.drums.push(hit);selectedDrum=hit;drumSelection=new Set([hit]);drawDrums();drawSelectedDrum();save();
  };
  for(const hit of project.drums.filter(h=>h.track===track)){
   const b=document.createElement('div');b.className='hit'+(drumSelection.has(hit)||hit===selectedDrum?' selected':'');b.style.left=(hit.time/8*100)+'%';b.title=`${track} @ ${hit.time.toFixed(2)} beats`;b._hit=hit;bar.append(b);
   b.onpointerdown=e=>{
    e.stopPropagation();
    if(e.button!==0&&e.button!==2)return;
    if(e.button===2)e.preventDefault();
    if(e.button===2||drumTool==='erase'){project.drums.splice(project.drums.indexOf(hit),1);drumSelection.delete(hit);if(selectedDrum===hit)selectedDrum=null;drawDrums();save();return}
    if(drumTool==='select'){if(drumSelection.has(hit))drumSelection.delete(hit);else drumSelection.add(hit);selectedDrum=[...drumSelection].at(-1)||null;drawDrums();drawSelectedDrum();return}
    if(drumTool==='paste'){pasteDrums(beatFromPointer(e,bar,'drumSnap'));return}
    selectedDrum=hit;drumSelection=new Set([hit]);b.setPointerCapture(e.pointerId);b._startX=e.clientX;b._startTime=hit.time;drawSelectedDrum();updateEditTools('drum');
   };
   b.onpointermove=e=>{if(!b.hasPointerCapture(e.pointerId))return;const r=bar.getBoundingClientRect();hit.time=clamp(snap(b._startTime+(e.clientX-b._startX)/r.width*8,'drumSnap'),0,7.99);b.style.left=(hit.time/8*100)+'%'};
   b.onpointerup=e=>{if(!b.hasPointerCapture(e.pointerId))return;drawDrums();save()};
   b.ondblclick=e=>{e.stopPropagation();/* Right-click or ERASER tool removes hits. */};
  }
 }
 addEditorPlayhead(root);
 updateEditTools('drum');
}
function drawSelectedDrum(){if(!selectedDrum)return;$('drumVel').value=selectedDrum.vel;$('drumVelOut').textContent=selectedDrum.vel}
function copyDrums(){const chosen=[...drumSelection].filter(h=>project.drums.includes(h));if(!chosen.length){status('SELECT one or more drum hits to copy');return}const start=Math.min(...chosen.map(h=>h.time));drumClipboard={items:chosen.map(h=>({track:h.track,time:h.time-start,vel:h.vel}))};updateEditTools('drum');status(`Copied ${chosen.length} drum hits · tap PASTE, then a beat position`)}
function pasteDrums(time){if(!drumClipboard?.items.length)return status('Copy drum hits first');const items=drumClipboard.items,span=Math.max(...items.map(h=>h.time));if(span>7.99)return status('Selection too wide for current 2-bar loop');const start=clamp(time,0,7.99-span),clones=items.map(h=>({...h,time:+(start+h.time).toFixed(5)}));project.drums.push(...clones);drumSelection=new Set(clones);selectedDrum=clones.at(-1);changeTool('drum','select');drawDrums();drawSelectedDrum();save();status(`Pasted ${clones.length} drum hits`)}
function deleteSelectedDrums(){const chosen=new Set(drumSelection);if(!chosen.size)return status('Select drum hits first');project.drums=project.drums.filter(h=>!chosen.has(h));drumSelection.clear();selectedDrum=null;drawDrums();save();status(`Deleted ${chosen.size} selected drum hits`)}
// ----- Beat Architect: prompt-to-groove (offline rules, no external AI service) -----
function newGrooveSeed(){if(window.crypto?.getRandomValues){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]}return(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0}
function generatePromptGroove(){
 const prompt=$('groovePrompt').value.trim();if(!prompt)return status('Enter a beat or sound description');
 const mode=$('generationType')?.value||'auto';
 project.generatorType=mode;
 const looksDrums=/(beat|drum|jungle|breakbeat|breaks|snare|kick|hihat|hi-hat|hip.?hop|boom.?bap|dnb|drum.?n.?bass|percussion|trap|rhythm)/i.test(prompt);
 if(mode!=='drums'&&!(mode==='auto'&&looksDrums)){createGeneratedInstrument(prompt,mode);return}
 const drumTrack=ensureGeneratorDrumTrack();
 const G=window.GrooveGenerator;if(!G)return status('Beat generator is not loaded');
 const source=$('grooveSource').value,model=G.analyze(prompt),seed=newGrooveSeed();
 let mapping={};let sliced=null;
 // Validate sample sources BEFORE replacing any notes or pad assignments.
 if(source==='bank'){
  if(!samples.length)return status('Import one-shot drum samples or a ZIP bank in Sampler first');
  mapping=G.matchSampleBanks(samples,seed);
  if(!Object.keys(mapping).length)return status('No named drum one-shots found. Use files named kick, snare, hat, clap etc, or choose Built-in kit');
 }
 if(source==='slices'){
  sliced=sample()||activeSliceSample();
  if(!sliced)return status('Select an imported drum break in Sampler first');
  selectedSample=sliced.id;
  if(project.sliceSourceId!==sliced.id||getMarkers().length<=2){
   const cuts=detectTransients(sliced,65,16);
   setMarkers(sliced,cuts.length>=3?cuts:Array.from({length:15},(_,i)=>(i+1)*sliced.duration/16));
  }
 }
 const locked=[];
 if($('lockKick').checked)locked.push('kick');
 if($('lockSnare').checked)locked.push('snare');
 if($('lockHats').checked)locked.push('hat','ohat','clap');
 const keep=project.drums.filter(d=>locked.includes(d.track));
 if(source==='slices'){
  project.drums=keep;
  const sliceEvents=G.generateSlices(model,Math.min(24,getMarkers().length-1),seed);
  project.notes.slices=cloneEvents(sliceEvents);
  const sliceTrack=songTracks().find(t=>t.family==='sampler');if(sliceTrack)sliceTrack.pattern=cloneEvents(sliceEvents);
  // Don't wipe uploaded kit mappings; they remain available when returning to drum sequencing.
 }else{
  project.drums=[...keep,...G.generateDrums(model,seed,{lockedTracks:locked})];
  project.notes.slices=[];
  if(source==='bank'){
    // Store mapping in the ACTUAL drum track used by the piano roll and audio engine.
    const kit=ensureKit(drumTrack);
    for(const [slot,id] of Object.entries(mapping)){
      const pad=kit.find(p=>p.id===slot),s=samples.find(s=>String(s.id)===String(id));
      if(pad&&s){pad.sampleId=s.id;pad.name=shortSampleName(s.name);pad.category=classifySample(s.name)}
    }
    if(drumTrack.id==='drums')project.padIds={...project.padIds,...mapping};
   }
 }
 selectedDrum=null;selectedNote=null;drumSelection.clear();pianoSelection.clear();
 project.generatorPrompt=prompt;
 project.generatorSource=source;
 if($('grooveTempo').checked){
  const changed=project.bpm!==model.bpm;project.bpm=model.bpm;$('bpm').value=project.bpm;
  if(changed&&playing){stop();play()}
 }
 project.swing=model.swing;$('swing').value=model.swing;$('swingVal').textContent=model.swing+'%';
 drawDrums();drawKitBuilder();save();
 const count=source==='slices'?project.notes.slices.length:project.drums.length;
 const srcDetail=source==='bank'?`${Object.keys(mapping).length} pad types auto-matched from imported samples`:source==='slices'?`${getMarkers().length-1} slices mapped from ${sliced.name}`:'synth kit';
 const summary=`${model.style.toUpperCase()} · ${project.bpm} BPM · ${model.swing}% swing · ${count} ${source==='slices'?'slice notes':'drum hits'} · ${srcDetail}${model.fill?' · turnaround fill':''}`;
 $('grooveResult').textContent=summary;
 status('Generated '+summary);
 if(source==='slices'){
  let tr=songTracks().find(t=>t.family==='sampler');if(!tr){tr=defaultTrack(newTrackId(),'sampler','slices','Break Slices',[]);songTracks().push(tr);project.arrangement.clips[tr.id]=[];project.mix[tr.id]={...defaultMix().bass}}
  tr.pattern=cloneEvents(project.notes.slices);selectTrack(tr.id,false);
 }else{drumTrack.pattern=cloneEvents(project.drums);selectTrack(drumTrack.id,false)}
 page('piano');drawRoll();drawSong();save();$('beatGenerator').open=false;
}
function beatGeneratorEvents(){
 if(!window.GrooveGenerator)return;
 $('groovePrompt').value=project.generatorPrompt||$('groovePrompt').value;
 if(project.generatorType)$('generationType').value=project.generatorType;
 if(project.generatorSource)$('grooveSource').value=project.generatorSource;
 qa('[data-groove]').forEach(b=>b.onclick=()=>{$('groovePrompt').value=b.dataset.groove;$('groovePrompt').focus()});
 $('generateGroove').onclick=generatePromptGroove;
 $('remixGroove').onclick=generatePromptGroove;
 $('previewGroove').onclick=()=>{if(!playing)play();else{stop();play()}};
}
function drumsEvents(){
 $('swing').value=project.swing;$('swingVal').textContent=project.swing+'%';
 $('swing').oninput=e=>{project.swing=+e.target.value;$('swingVal').textContent=project.swing+'%'};$('swing').onchange=save;
 $('randomDrums').onclick=()=>{project.drums=groove();for(let i=0;i<5;i++){const time=Math.round(Math.random()*31)/4;project.drums.push({track:Math.random()>.5?'kick':'hat',time,vel:45+Math.round(Math.random()*45)})}drumSelection.clear();selectedDrum=null;drawDrums();save()};
 $('clearDrums').onclick=()=>{project.drums=[];drumSelection.clear();selectedDrum=null;drawDrums();save()};
 $('drumVel').oninput=e=>{if(selectedDrum){selectedDrum.vel=+e.target.value;$('drumVelOut').textContent=e.target.value}};$('drumVel').onchange=save;
 $('drumMicro').oninput=e=>{$('drumMicroOut').textContent=e.target.value+' ms'};
 $('drumMicro').onchange=e=>{if(selectedDrum){selectedDrum.time=clamp(selectedDrum.time+(+e.target.value)/1000/beatSeconds(),0,7.99);drawDrums();save()}e.target.value=0};
 $('classicKit').onclick=()=>{const tr=activeTrack()?.family==='drums'?activeTrack():songTracks().find(t=>t.family==='drums');if(tr){tr.kit=emptyKit();project.padIds={};drawDrums();drawKitBuilder();drawRoll();save();status('Restored original 24-pad drum kit layout')}};
 qa('[data-drum-tool]').forEach(b=>b.onclick=()=>changeTool('drum',b.dataset.drumTool));
 $('drumCopy').onclick=copyDrums;$('drumPaste').onclick=()=>{if(!drumClipboard?.items.length)return status('Copy drum hits first');changeTool('drum','paste');status('Tap a destination beat in the drum sequencer to paste')};
 $('drumDeleteSelection').onclick=deleteSelectedDrums;drawDrums();
}
// ----- Piano: drag, resize, tap-to-erase and group copy/paste -----
let pianoTrack='bass';const minPitch=48,maxPitch=71;
// Preview the actual sound mapped to this piano-roll row, routed to the selected track.
// A sampler key previews its slice; synth/orchestra/bass keys play that pitch with the track preset.
// Audio is unlocked on the FIRST physical press, never in a delayed click callback.
// Resume the browser audio context before scheduling notes: Android can take longer
// than the old 25 ms lookahead to move an AudioContext out of suspended state.
async function previewRollKey(pitch,button){
 const tr=activeTrack();if(!tr)return status('Choose a piano-roll track first');
 if(tr.family==='drums')focusDrumPitch(pitch)
 const label=pitchName(pitch);
 // Snapshot the pressed key so a track switch cannot reroute a pending preview.
 const family=tr.family,trackId=tr.id,preset=tr.preset;
 let source=null,slot=null,markers=null,sliceSource=null;
 if(family==='drums'){
  slot=drumSlot(pitch);
  source=mappedSamples(tr)[slot];
  const pad=ensureKit(tr).find(p=>p.id===slot);
  if(!source && !mainPadNames[slot]){
   status(pad?.sampleId!=null?'Sample missing from this device — re-import '+(pad?.name||slot):'Pad '+(pad?.name||slot)+' is empty — assign a sample in Drums → Kit Builder');
   return;
  }
 } else if(family==='sampler'){
  sliceSource=activeSliceSample();markers=getMarkers();
  if(!sliceSource?.buffer||pitch<48||pitch>=48+markers.length-1){
   status('No audio mapped to '+label+' — import a break, slice it, then SEND TO PIANO ROLL');return;
  }
 }
 try{
  audio(); // Must be called inside the user press for browser autoplay permission.
  if(ctx.state!=='running')await ctx.resume();
  if(ctx.state!=='running')throw Error('Audio is '+ctx.state);
  const when=ctx.currentTime+.015;
  if(family==='drums'){
   if(source?.buffer){
    // Directly trigger the assigned AudioBuffer, not a generic synth drum sound.
    engine.drum({track:slot,vel:110,length:.5},when,{[slot]:source},trackId,preset,.5*beatSeconds());
    status('▶ '+tr.name+' · '+source.name);
   }else{
    engine.drum({track:slot,vel:110},when,{},trackId,preset);
    status('▶ '+tr.name+' · built-in '+(mainPadNames[slot]||slot));
   }
  }else if(family==='sampler'){
   engine.slice({pitch,vel:110},when,sliceSource,markers,trackId);
   status('▶ '+tr.name+' · slice '+(pitch-47)+' · '+sliceSource.name);
  }else{
   if(tr.soundfont&&!soundfontBanks.has(tr.soundfont.id)){const bank=await loadFont(tr.soundfont.id);engine.setSoundfont(tr.id,window.GrimslySoundfont.player(bank),tr.soundfont.preset||0)}
   const patch=tr.sound||project.bass;
   engine.synth({pitch,vel:110},when,.55,trackId,{...patch,bpm:project.bpm},{family,preset,customSound:!!tr.customSound,bassSample:family==='bass'?nameSample(tr.bassSampleId):null});
   status('▶ '+tr.name+' · '+label+' · '+(tr.soundfont?.name||tr.wamInstrument?.name||soundName(tr)));
  }
  if(button){button.classList.remove('key-playing');void button.offsetWidth;button.classList.add('key-playing');setTimeout(()=>{if(button.isConnected)button.classList.remove('key-playing')},230)}
 }catch(err){status('Sound preview failed: '+(err?.message||err)+'. Tap PLAY to unlock audio and check your volume.');console.error('Grimsly preview',err)}
}

// Piano roll zoom: only change screen geometry, never stored note timings/pitches.
const ROLL_LABEL_PX=130, ROLL_BASE_PX=760;
let rollZoom=1,rollPinch=null,rollPinchActive=false,rollGestureSerial=0;
const rollWidth=()=>Math.round(ROLL_BASE_PX*rollZoom);
function positionRollWidth(){const root=$('pianoRoll');if(root)root.style.width=(ROLL_LABEL_PX+rollWidth())+'px'}
function setRollZoom(value, clientX){
 const scroll=$('rollScroller'),root=$('pianoRoll');if(!scroll||!root)return;
 const bounds=scroll.getBoundingClientRect(),localX=clamp((clientX??(bounds.left+bounds.width/2))-bounds.left,0,bounds.width);
 const anchor=clamp((scroll.scrollLeft+localX-ROLL_LABEL_PX)/rollWidth(),0,1);
 rollZoom=clamp(value,.5,5);positionRollWidth();
 scroll.scrollLeft=Math.max(0,ROLL_LABEL_PX+anchor*rollWidth()-localX);
 const out=$('rollZoomLevel');if(out)out.textContent=Math.round(rollZoom*100)+'%';
}
function setupRollPinch(){
 const scroll=$('rollScroller');if(!scroll)return;
 const points=e=>[e.touches[0],e.touches[1]];
 const dist=pair=>Math.hypot(pair[0].clientX-pair[1].clientX,pair[0].clientY-pair[1].clientY);
 const mid=pair=>(pair[0].clientX+pair[1].clientX)/2;
 scroll.addEventListener('touchstart',e=>{
  if(e.touches.length>=2){
   rollPinchActive=true;rollGestureSerial++;
   const pair=points(e);rollPinch={distance:Math.max(10,dist(pair)),zoom:rollZoom};
   if(e.cancelable)e.preventDefault();
  }else if(e.touches.length===1){rollPinch=null;rollPinchActive=false}
 },{passive:false,capture:true});
 scroll.addEventListener('touchmove',e=>{
  if(e.touches.length<2||!rollPinch)return;
  if(e.cancelable)e.preventDefault();
  const pair=points(e);
  setRollZoom(rollPinch.zoom*dist(pair)/rollPinch.distance,mid(pair));
 },{passive:false,capture:true});
 scroll.addEventListener('touchend',e=>{if(e.touches.length===0){rollPinch=null;rollPinchActive=false}}, {passive:true});
 scroll.addEventListener('touchcancel',e=>{rollPinch=null;rollPinchActive=false}, {passive:true});
 $('rollZoomIn').onclick=()=>setRollZoom(rollZoom*1.3);
 $('rollZoomOut').onclick=()=>setRollZoom(rollZoom/1.3);
 $('rollZoomFit').onclick=()=>setRollZoom(1);
 // Ctrl+wheel zoom around mouse pointer (desktop trackpads), without zooming the page.
 scroll.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();setRollZoom(rollZoom*Math.exp(-e.deltaY*.012),e.clientX)},{passive:false});
 positionRollWidth();
}
let padFocusPitch=48;
function focusedDrumPad(){const tr=activeTrack();return tr?.family==='drums'?ensureKit(tr).find(p=>p.id===drumSlot(padFocusPitch)):null}
function updateDrumShapePanel(){
 const panel=$('pianoDrumShape');if(!panel)return;
 const pad=focusedDrumPad();panel.hidden=!pad;
 if(!pad)return;
 if(!pad.shape)pad.shape=defaultPadShape();
 const index=drumSlots.indexOf(pad.id)+1;
 const original=nameSample(pad.sampleId);
 $('drumShapeName').textContent=String(index).padStart(2,'0')+' · '+(original?.name||pad.name||pad.id).slice(0,56);
 for(const key of padShapeFields){
  const control=$('drumShape'+key[0].toUpperCase()+key.slice(1));if(!control)continue;
  const value=pad.shape[key]??defaultPadShape()[key];control.value=String(value);
  const out=$('drumShape'+key[0].toUpperCase()+key.slice(1)+'Out');
  if(out)out.textContent=key==='cutoff'?(+value>=19980?'OFF':Math.round(+value)+' Hz'):key==='pitch'?(+value>0?'+':'')+value+' st':['attack','decay','release'].includes(key)?value+' ms':value+'%';
 }
 $('drumShapeGate').checked=!!pad.shape.gate;
 paintRanges(panel);
}
function focusDrumPitch(pitch){
 if(activeTrack()?.family!=='drums')return;
 padFocusPitch=clamp(Math.round(pitch),48,71);
 qa('.roll-preview-key').forEach(k=>k.classList.toggle('key-focused',+k.dataset.pitch===padFocusPitch));
 updateDrumShapePanel();
}
function padShaperEvents(){
 for(const key of padShapeFields){
  const ctrl=$('drumShape'+key[0].toUpperCase()+key.slice(1));if(!ctrl)continue;
  ctrl.addEventListener('input',()=>{const pad=focusedDrumPad();if(!pad)return;pad.shape={...defaultPadShape(),...pad.shape,[key]:+ctrl.value};updateDrumShapePanel();requestAutosave()});
  ctrl.addEventListener('change',save);
 }
 $('drumShapeGate').addEventListener('change',e=>{const pad=focusedDrumPad();if(!pad)return;pad.shape={...defaultPadShape(),...pad.shape,gate:e.target.checked};save()});
 $('drumShapePreview').onclick=()=>{const tr=activeTrack();if(tr?.family==='drums')previewRollKey(padFocusPitch)};
 $('drumShapeReset').onclick=()=>{const pad=focusedDrumPad();if(!pad)return;pad.shape=defaultPadShape();updateDrumShapePanel();save()};
}
function drawRoll(){
 if($('pianoPadAssign'))$('pianoPadAssign').hidden=activeTrack()?.family!=='drums';
 pianoTrack=activeTrack()?.editor||'bass';const root=$('pianoRoll');positionRollWidth();root.oncontextmenu=e=>{if(e.target.closest('.roll-track, .note'))e.preventDefault()};root.replaceChildren();const noteArray=pianoEventsForTrack();const isDrum=activeTrack()?.family==='drums';
 pianoSelection=new Set([...pianoSelection].filter(n=>noteArray.includes(n)));
 for(let pitch=maxPitch;pitch>=minPitch;pitch--){
  const row=document.createElement('div');row.className='roll-row'+([1,3,6,8,10].includes(pitch%12)?' sharp':'');
  const label=document.createElement('button');label.type='button';label.className='pitchlabel roll-preview-key'+(isDrum&&pitch===padFocusPitch?' key-focused':'');
  const pad=isDrum?ensureKit(activeTrack())[pitch-48]:null;label.textContent=isDrum?(pad?.name||'Pad '+(pitch-47)):pianoTrack==='slices'?'S'+(pitch-47):pitchName(pitch);
  label.title=isDrum?`${pitchName(pitch)} / Pad ${pitch-47}: ${pad?.name||'Empty'} — tap to preview`:pianoTrack==='slices'?`${pitchName(pitch)}: preview mapped slice ${pitch-47}`:`Preview ${pitchName(pitch)} on ${activeTrack()?.name||'this track'}`;
  label.setAttribute('aria-label',label.title);label.dataset.pitch=String(pitch);
  // Preview on pointerdown: mouse, pen and touchscreen. Keyboard activation uses click.
  label.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();previewRollKey(pitch,label)};
  label.onclick=e=>{if(e.detail===0)previewRollKey(pitch,label)};
  const tr=document.createElement('div');tr.className='roll-track';row.append(label,tr);root.append(row);
  tr.onpointerdown=e=>{if(e.target!==tr)return;
   if(e.button!==0){if(e.button===2){e.preventDefault();e.stopPropagation();const t=beatFromPointer(e,tr,'pianoSnap');const hit=noteArray.filter(n=>n.pitch===pitch).find(n=>t>=n.time-.015&&t<=n.time+n.length+.015);if(hit){noteArray.splice(noteArray.indexOf(hit),1);pianoSelection.delete(hit);if(selectedNote===hit)selectedNote=null;drawRoll();save();status('Erased '+pitchName(pitch)+' note')}}return;}
   if(pianoTool==='select'){
    startBoxGesture(e,tr,root,'piano',(rect,prior)=>{pianoSelection=new Set(prior);if(rect)qa('.note',root).forEach(el=>{if(boxIntersects(rect,el.getBoundingClientRect()))pianoSelection.add(el._note)});selectedNote=[...pianoSelection].at(-1)||null;drawRoll();refreshNoteVelocity()});return;
   }
   const t=beatFromPointer(e,tr,'pianoSnap');
   if(pianoTool==='paste'){pasteNotes(t,pitch);return}
   if(pianoTool==='erase')return;
   // Defer touch creation to release so the first finger of a pinch never writes a stray note.
   if(e.pointerType==='touch'){
    tr._pendingTouchNote={pointerId:e.pointerId,time:t,pitch,gesture:rollGestureSerial,x:e.clientX,y:e.clientY};
    tr.setPointerCapture(e.pointerId);return;
   }
   const note={time:t,pitch,length:isDrum?.25:+$('noteLength').value,vel:+$('noteVelocity').value,...(isDrum?{track:drumSlot(pitch)}:{})};noteArray.push(note);selectedNote=note;pianoSelection=new Set([note]);if(isDrum)padFocusPitch=pitch;drawRoll();save();
  };
  tr.onpointerup=e=>{
   const pending=tr._pendingTouchNote;
   if(!pending||pending.pointerId!==e.pointerId)return;
   tr._pendingTouchNote=null;
   if(rollPinchActive||pending.gesture!==rollGestureSerial||Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>10)return;
   const note={time:pending.time,pitch:pending.pitch,length:isDrum?.25:+$('noteLength').value,vel:+$('noteVelocity').value,...(isDrum?{track:drumSlot(pitch)}:{})};
   noteArray.push(note);selectedNote=note;pianoSelection=new Set([note]);if(isDrum)padFocusPitch=pitch;drawRoll();save();
  };
  tr.onpointercancel=()=>{tr._pendingTouchNote=null};
  for(const n of noteArray.filter(n=>n.pitch===pitch)){
   const el=document.createElement('div');el.className='note'+(pianoSelection.has(n)||selectedNote===n?' selected':'')+(n.accent?' bass-accent':'')+(n.slide?' bass-slide':'');el.style.left=n.time/8*100+'%';el.style.width=Math.min(n.length,8-n.time)/8*100+'%';el._note=n;
   const handle=document.createElement('span');handle.className='resize';el.append(handle);tr.append(el);
   el.onpointerdown=e=>{
    e.stopPropagation();
    if(e.pointerType==='touch' && e.button===0 && lastPianoTap?.note===n && lastPianoTap.track===activeTrack()?.id && performance.now()-lastPianoTap.at<370 && Math.hypot(e.clientX-lastPianoTap.x,e.clientY-lastPianoTap.y)<28){
     e.preventDefault();lastPianoTap=null;const index=noteArray.indexOf(n);if(index>=0)noteArray.splice(index,1);
     pianoSelection.delete(n);if(selectedNote===n)selectedNote=null;drawRoll();save();return;
    }
    if(e.button!==0&&e.button!==2)return;
    if(e.button===2)e.preventDefault();
    if(e.button===2||pianoTool==='erase'){noteArray.splice(noteArray.indexOf(n),1);pianoSelection.delete(n);if(selectedNote===n)selectedNote=null;drawRoll();save();status('Note deleted');return}
    if(pianoTool==='select'){if(pianoSelection.has(n))pianoSelection.delete(n);else pianoSelection.add(n);selectedNote=[...pianoSelection].at(-1)||null;drawRoll();refreshNoteVelocity();return}
    if(pianoTool==='paste'){pasteNotes(beatFromPointer(e,tr,'pianoSnap'),pitch);return}
    selectedNote=n;pianoSelection=new Set([n]);if(isDrum)focusDrumPitch(n.pitch);el.setPointerCapture(e.pointerId);el._x=e.clientX;el._y=e.clientY;el._startTime=n.time;el._startLen=n.length;el._startPitch=n.pitch;el._resize=e.target===handle;refreshNoteVelocity();updateEditTools('piano');
   };
   el.onpointermove=e=>{if(!el.hasPointerCapture(e.pointerId)||rollPinchActive)return;const r=tr.getBoundingClientRect(),diff=(e.clientX-el._x)/r.width*8;
    if(el._resize){n.length=clamp(el._startLen+diff,.035,Math.max(.035,16-n.time));el.style.width=Math.min(n.length,8-n.time)/8*100+'%'}
    else{n.time=clamp(snap(el._startTime+diff,'pianoSnap'),0,7.99);updatePianoPitch(n,clamp(el._startPitch-Math.round((e.clientY-el._y)/row.getBoundingClientRect().height),minPitch,maxPitch));el.style.left=n.time/8*100+'%'}
   };
   el.onpointerup=e=>{if(!el.hasPointerCapture(e.pointerId))return;const wasTap=e.pointerType==='touch'&&!el._resize&&!rollPinchActive&&Math.hypot(e.clientX-el._x,e.clientY-el._y)<10;if(wasTap)lastPianoTap={note:n,track:activeTrack()?.id,at:performance.now(),x:e.clientX,y:e.clientY};if(rollPinchActive){n.time=el._startTime;n.length=el._startLen;updatePianoPitch(n,el._startPitch)}drawRoll();save()};
   el.ondblclick=e=>{e.preventDefault();e.stopPropagation();const index=noteArray.indexOf(n);if(index<0)return;noteArray.splice(index,1);pianoSelection.delete(n);if(selectedNote===n)selectedNote=null;lastPianoTap=null;drawRoll();save()};
  }
 }
 addEditorPlayhead(root);
 updateEditTools('piano');
 updateDrumShapePanel();
 updateBassNoteOptions();
}
function refreshNoteVelocity(){if(selectedNote){$('noteVelocity').value=selectedNote.vel;$('noteVelOut').textContent=selectedNote.vel}updateBassNoteOptions()}
function updateBassNoteOptions(){
 const el=$('bassNoteOptions');if(!el)return;
 const active=activeTrack()?.family==='bass';el.hidden=!active;
 const note=active&&pianoEventsForTrack().includes(selectedNote)?selectedNote:null;
 for(const [key,id] of [['accent','bassNoteAccent'],['slide','bassNoteSlide']]){
  const b=$(id);b.disabled=!note;b.setAttribute('aria-pressed',String(!!note?.[key]));b.classList.toggle('active',!!note?.[key]);
 }
 $('bassNoteLabel').textContent=note?pitchName(note.pitch)+' · '+(note.time/4+1).toFixed(2)+' BAR':'SELECT A BASS NOTE';
}
function copyNotes(){const notes=pianoEventsForTrack(),chosen=[...pianoSelection].filter(n=>notes.includes(n));if(!chosen.length)return status('SELECT one or more notes to copy');const start=Math.min(...chosen.map(n=>n.time)),lowest=Math.min(...chosen.map(n=>n.pitch));pianoClipboard={family:activeTrack()?.family==='drums'?'drums':'melodic',items:chosen.map(n=>({time:n.time-start,pitch:n.pitch-lowest,length:n.length,vel:n.vel,accent:!!n.accent,slide:!!n.slide})),span:Math.max(...chosen.map(n=>n.pitch-lowest))};updateEditTools('piano');status(`Copied ${chosen.length} notes · tap PASTE, then choose a destination pitch/time`)}
function pasteNotes(time,pitch){if(!pianoClipboard?.items.length)return status('Copy notes first');if(pianoClipboard.family!==(activeTrack()?.family==='drums'?'drums':'melodic'))return status('Paste drum patterns into drums and melodic patterns into instrument tracks');const items=pianoClipboard.items,span=Math.max(...items.map(n=>n.time));if(span>7.99)return status('Selection too wide for current 2-bar loop');const start=clamp(time,0,7.99-span),bottom=clamp(pitch,minPitch,maxPitch-pianoClipboard.span);const clones=items.map(n=>({...n,time:+(start+n.time).toFixed(5),pitch:bottom+n.pitch,...(activeTrack()?.family==='drums'?{track:drumSlot(bottom+n.pitch),length:.25}:{})}));pianoEventsForTrack().push(...clones);pianoSelection=new Set(clones);selectedNote=clones.at(-1);changeTool('piano','select');drawRoll();refreshNoteVelocity();save();status(`Pasted ${clones.length} notes to ${pianoTrack}`)}
function deleteSelectedNotes(){const chosen=new Set(pianoSelection);if(!chosen.size)return status('Select notes first');if(activeTrack()?.family==='drums')project.drums=project.drums.filter(n=>!chosen.has(n));else project.notes[pianoTrack]=project.notes[pianoTrack].filter(n=>!chosen.has(n));pianoSelection.clear();selectedNote=null;drawRoll();save();status(`Deleted ${chosen.size} selected notes`)}
function pianoEvents(){
 setupRollPinch();padShaperEvents();
 for(const [id,key] of [['bassNoteAccent','accent'],['bassNoteSlide','slide']]){
  $(id).onclick=()=>{if(activeTrack()?.family!=='bass'||!selectedNote||!pianoEventsForTrack().includes(selectedNote))return;
   selectedNote[key]=!selectedNote[key];drawRoll();save()};
 }

 for(let i=0;i<12;i++){const o=document.createElement('option');o.value=i;o.textContent=names[i];$('chordRoot').append(o)}
 $('pianoTrack').onchange=e=>selectTrack(e.target.value,false);
 $('pianoPadAssign').onclick=()=>{const tr=activeTrack();if(tr?.family==='drums')openPadPicker(tr.id,drumSlot(padFocusPitch))};
 $('clearPiano').onclick=()=>{if(activeTrack()?.family==='drums')project.drums=[];else project.notes[pianoTrack]=[];pianoSelection.clear();selectedNote=null;drawRoll();save()};
 $('stampChord').onclick=()=>{if(activeTrack()?.family==='drums')return status('Drum kit mode: use individual sample lanes, not chords');const intervals={minor:[0,3,7],major:[0,4,7],min7:[0,3,7,10],maj7:[0,4,7,11],dom7:[0,4,7,10],sus2:[0,2,7],sus4:[0,5,7]}[$('chordType').value],r=+$('chordRoot').value,notes=project.notes[pianoTrack],len=+$('noteLength').value;const now=playing?Math.max(0,((ctx.currentTime-clockStart)/beatSeconds())%8):0;const t=clamp(snap(now,'pianoSnap'),0,7.9),created=[];for(const interval of intervals){let pitch=48+r+interval;if(pitch>71)pitch-=12;const note={time:t,pitch,length:len,vel:+$('noteVelocity').value};notes.push(note);created.push(note)}pianoSelection=new Set(created);selectedNote=created.at(-1);drawRoll();save()};
 $('transposeUp').onclick=()=>transpose(12);$('transposeDown').onclick=()=>transpose(-12);
 $('noteVelocity').oninput=e=>{$('noteVelOut').textContent=e.target.value;if(selectedNote)selectedNote.vel=+e.target.value};$('noteVelocity').onchange=save;
 qa('[data-piano-tool]').forEach(b=>b.onclick=()=>changeTool('piano',b.dataset.pianoTool));
 $('pianoCopy').onclick=copyNotes;
 $('pianoPaste').onclick=()=>{if(!pianoClipboard?.items.length)return status('Copy notes first');changeTool('piano','paste');status('Tap a destination pitch and beat on the piano roll to paste')};
 $('pianoDeleteSelection').onclick=deleteSelectedNotes;
 drawRoll();
}
function transpose(n){if(activeTrack()?.family==='drums')return status('Drum kit mode: transpose is disabled to protect sample assignments');pianoEventsForTrack().forEach(v=>v.pitch=clamp(v.pitch+n,minPitch,maxPitch));drawRoll();save()}
// ----- Bass synthesis control panel -----
function bassTargetTrack(){
 let tr=activeTrack();if(tr?.family==='bass')return tr;
 tr=songTracks().find(t=>t.family==='bass');
 if(!tr){syncActiveTrack();const id=newTrackId();tr=defaultTrack(id,'bass','grimNeuro','GRIM BASS',[]);songTracks().push(tr);project.arrangement.clips[id]=[];project.mix[id]={...defaultMix().bass};drawSong();mixer()}
 selectTrack(tr.id,false);refreshPianoTrackOptions();return tr;
}
function bassSampleList(){
 const select=$('bassSampleSelect');if(!select)return;const id=activeTrack()?.family==='bass'?activeTrack().bassSampleId:null;
 select.replaceChildren();let blank=document.createElement('option');blank.value='';blank.textContent='OSCILLATORS ONLY';select.append(blank);
 for(const sample of [...samples].sort((a,b)=>a.name.localeCompare(b.name))){const option=document.createElement('option');option.value=sample.id;option.textContent=sample.name.slice(0,55);select.append(option)}
 select.value=id==null?'':String(id);
 if(id!=null&&!nameSample(id)){blank.textContent='MISSING SAMPLE — RE-IMPORT';select.value=''}
 const trackSelect=$('bassTrackSelect');trackSelect.replaceChildren();for(const tr of songTracks().filter(t=>t.family==='bass')){const option=document.createElement('option');option.value=tr.id;option.textContent=tr.name;trackSelect.append(option)}
 if(activeTrack()?.family==='bass')trackSelect.value=activeTrack().id;
}
function bassEvents(){
 for(const n of ['wave1','wave2','wave3','level1','level2','level3']){$(n).oninput=e=>{if(activeTrack()?.family!=='bass')bassTargetTrack();project.bass[n]=e.target.tagName==='SELECT'?e.target.value:+e.target.value};$(n).onchange=save}
 qa('#bassParams [data-param], #bassAdvanced [data-param]').forEach(el=>{
  const k=el.dataset.param;
  el.oninput=()=>{if(activeTrack()?.family!=='bass')bassTargetTrack();
   project.bass[k]=el.type==='checkbox'?el.checked:el.tagName==='SELECT'?el.value:+el.value;
   const o=q('output',el.parentElement);if(o)o.textContent=el.type==='checkbox'?(el.checked?'ON':'OFF'):el.value;
   requestAutosave();
  };el.onchange=()=>{el.oninput();save()};
 });
 $('bassPreset').onchange=e=>{const tr=bassTargetTrack(),old=project.bass;project.bass={...presets[e.target.value],sampleMix:old.sampleMix??35,sampleRoot:old.sampleRoot??48,sampleLoop:old.sampleLoop??false};tr.preset=e.target.value;tr.sound={...project.bass};setBassUI();save()};
 $('randomBass').onclick=()=>{bassTargetTrack();for(const k of ['detune','fm','drive','bite','formant','subBoost','cutoff','resonance','motion','punch'])project.bass[k]=clamp((project.bass[k]??(k==='cutoff'?2000:40))*(.7+Math.random()*.6),k==='cutoff'?60:0,k==='cutoff'?10000:k==='resonance'?18:100);setBassUI();save()};
 $('bassTrackSelect').onchange=e=>{selectTrack(e.target.value,false);setBassUI()};
 $('bassSampleSelect').onchange=e=>{const tr=bassTargetTrack();tr.bassSampleId=e.target.value===''?null:+e.target.value;project.bass.sampleMix=tr.bassSampleId==null?0:35;setBassUI();save()};
 $('bassSampleImport').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{const result=await decodeAndAdd(file,file.name);const tr=bassTargetTrack();tr.bassSampleId=result.id;project.bass.sampleMix=35;project.bass.sampleRoot=48;project.bass.sampleLoop=false;setBassUI();save();status('Loaded bass sample: '+result.name)}catch(err){status('Bass sample: '+err.message)}};
 $('bassSampleRemove').onclick=()=>{const tr=bassTargetTrack();tr.bassSampleId=null;project.bass.sampleMix=0;setBassUI();save()};
 $('bassSampleRoot').onchange=e=>{project.bass.sampleRoot=+e.target.value;save()};
 $('bassSampleMix').oninput=e=>{project.bass.sampleMix=+e.target.value;$('bassSampleMixOut').textContent=e.target.value+'%'};$('bassSampleMix').onchange=save;
 $('bassSampleLoop').onchange=e=>{project.bass.sampleLoop=e.target.checked;save()};
 $('bassToRoll').onclick=()=>{const tr=bassTargetTrack();selectTrack(tr.id,false);page('piano')};
 $('bassFX').onclick=()=>{bassTargetTrack();page('mixer')};
 setBassUI();const board=$('bassKeyboard');board.replaceChildren();for(let n=36;n<=59;n++){const key=document.createElement('button');key.textContent=pitchName(n);key.className=[1,3,6,8,10].includes(n%12)?'sharp':'';key.onpointerdown=()=>{const tr=bassTargetTrack();previewRollKey(n,key)};board.append(key)}drawScope();
}
function setBassUI(){
 if(activeTrack()?.family==='bass')$('bassPreset').value=activeTrack().preset||'reese';
 for(const k of ['wave1','wave2','wave3','level1','level2','level3'])$(k).value=project.bass[k]??presets.reese[k];
 qa('#bassParams [data-param], #bassAdvanced [data-param]').forEach(el=>{
  const fallback=el.dataset.param==='cutoff'?1200:el.dataset.param==='ampSustain'?85:el.dataset.param==='filterEnvAmount'?55:0;
  const v=project.bass[el.dataset.param]??fallback;
  if(el.type==='checkbox')el.checked=!!v;else el.value=v;
  const out=q('output',el.parentElement);if(out)out.textContent=el.type==='checkbox'?(v?'ON':'OFF'):v;
 });
 if($('bassSampleRoot'))$('bassSampleRoot').value=String(project.bass.sampleRoot??48);
 if($('bassSampleMix')){$('bassSampleMix').value=String(project.bass.sampleMix??35);$('bassSampleMixOut').textContent=(project.bass.sampleMix??35)+'%'}
 if($('bassSampleLoop'))$('bassSampleLoop').checked=!!project.bass.sampleLoop;
 bassSampleList();paintRanges($('page-bass'));
}
function drawScope(){const c=$('scope'),dpr=window.devicePixelRatio||1;c.width=c.clientWidth*dpr;c.height=120*dpr;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.strokeStyle='#2c354e';for(let i=1;i<5;i++){x.beginPath();x.moveTo(0,i*c.height/5);x.lineTo(c.width,i*c.height/5);x.stroke()}x.strokeStyle='#b9fc70';x.lineWidth=2*dpr;x.beginPath();for(let i=0;i<c.width;i++){const t=i/c.width*Math.PI*20;const v=.6*Math.sin(t)+.23*Math.sin(t*1.035)+.17*Math.sin(t/2);const y=c.height*.5-v*c.height*.3;if(i===0)x.moveTo(i,y);else x.lineTo(i,y)}x.stroke()}
// ----- Kit Builder: one independent 24-pad sample map for each drum track -----
let padPickerTrack=null,padPickerSlot=null;
function assignPadSample(trackId,slotId,sampleId){const tr=findTrack(trackId);if(!tr||tr.family!=='drums')return status('Select a drum track first');const pad=ensureKit(tr).find(p=>p.id===slotId);if(!pad)return;const s=samples.find(s=>String(s.id)===String(sampleId));pad.sampleId=s?s.id:null;pad.name=s?shortSampleName(s.name):mainPadNames[pad.id]||'Pad '+String(drumSlots.indexOf(pad.id)+1).padStart(2,'0');pad.category=s?classifySample(s.name):'Other';if(tr.id==='drums'){if(s)project.padIds[slotId]=s.id;else delete project.padIds[slotId]}drawKitBuilder();drawDrums();drawRoll();save();status(`${tr.name} · Pad ${drumSlots.indexOf(slotId)+1}: ${pad.name}`)}
function drawKitBuilder(){const root=$('drumKitLanes');if(!root)return;root.replaceChildren();const tr=activeTrack()?.family==='drums'?activeTrack():songTracks().find(t=>t.family==='drums');if(!tr)return;const title=$('kitCurrentTrack');if(title)title.textContent=tr.name+' · 24 PADS';for(const [i,pad]of ensureKit(tr).entries()){const row=document.createElement('div');row.className='kit-pad-row';const num=document.createElement('b');num.textContent=String(i+1).padStart(2,'0');const label=document.createElement('button');label.className='kit-pad-assign';label.type='button';label.textContent=pad.name+' ▾';label.title='Open sample picker for '+pad.name;label.onclick=()=>openPadPicker(tr.id,pad.id);const type=document.createElement('span');type.className='kit-pad-category';type.textContent=pad.sampleId!=null?(pad.category||'Sample'):'SYNTH / EMPTY';const audition=document.createElement('button');audition.type='button';audition.className='kit-pad-preview';audition.textContent='▶';audition.title='Preview '+pad.name;audition.onclick=()=>previewPad(tr,pad.id);row.append(num,label,type,audition);root.append(row)}}
function previewPad(tr,id){const sample=mappedSamples(tr)[id];if(!sample&&!mainPadNames[id])return status('This pad is empty — assign an imported sample');audio();engine.drum({track:id,vel:110,length:.5},ctx.currentTime+.02,mappedSamples(tr),tr.id,tr.preset,.5*beatSeconds());status('Preview · '+ensureKit(tr).find(x=>x.id===id)?.name)}
function openPadPicker(trackId,slotId){const tr=findTrack(trackId);if(!tr)return;padPickerTrack=trackId;padPickerSlot=slotId;$('padPickerTitle').textContent=tr.name+' · PAD '+String(drumSlots.indexOf(slotId)+1).padStart(2,'0');$('padSearch').value='';$('padCategory').value='All';renderPadChoices();$('padPicker').showModal()}
function renderPadChoices(){const list=$('padSampleChoices');if(!list)return;list.replaceChildren();const category=$('padCategory').value,search=$('padSearch').value.trim().toLowerCase();const filtered=[...samples].filter(s=>category==='Breaks & Loops'?sampleKind(s)==='loop':sampleKind(s)==='oneshot'&&(category==='All'||sampleCategory(s)===category)).sort((a,b)=>sampleCategory(a).localeCompare(sampleCategory(b))||a.name.localeCompare(b.name)).filter(s=>!search||s.name.toLowerCase().includes(search));if(!filtered.length){const p=document.createElement('p');p.className='muted';p.textContent=samples.length?'No samples match this filter.':'NO SAMPLES';list.append(p);return}let last='';for(const s of filtered){const cat=sampleCategory(s);if(cat!==last){const h=document.createElement('h4');h.className='pad-category-heading';h.textContent=cat;list.append(h);last=cat}const row=document.createElement('div');row.className='pad-sample-choice';const assign=document.createElement('button');assign.type='button';assign.className='pad-choice-assign';assign.textContent=shortSampleName(s.name)+' · '+s.duration.toFixed(2)+'s';assign.title=s.name;assign.onclick=()=>{assignPadSample(padPickerTrack,padPickerSlot,s.id);$('padPicker').close()};const preview=document.createElement('button');preview.type='button';preview.textContent='▶';preview.title='Listen before assigning';preview.onclick=()=>{audio();engine.playBuffer(s.buffer,ctx.currentTime+.02,engine.master,0,Math.min(s.duration,2),.8)};row.append(assign,preview);list.append(row)}}
function autoFillKitFromSamples(){
 const tr=activeTrack()?.family==='drums'?activeTrack():songTracks().find(t=>t.family==='drums');
 if(!tr)return status('Add a drum track first');if(!samples.length)return status('Import WAV files or a ZIP drum bank first');
 // Prefer one-shots, and sort main pad types ahead of auxiliary percussion.
 const lib=samples.filter(s=>sampleKind(s)==='oneshot'&&sampleCategory(s)!=='Bass');
 const sorted=lib.length?lib:samples.filter(s=>sampleKind(s)==='oneshot');
 const names={kick:'Kicks',snare:'Snares',hat:'Hats',ohat:'Hats',clap:'Claps'};
 const used=new Set();let mapped=0;
 const kit=ensureKit(tr);
 for(const pad of kit){
  let options=sorted.filter(s=>!used.has(s.id));
  if(names[pad.id]){
   const preferred=options.filter(s=>sampleCategory(s)===names[pad.id]);
   if(pad.id==='ohat')options=preferred.filter(s=>/open/i.test(s.name));
   else if(pad.id==='hat')options=preferred.filter(s=>!/open/i.test(s.name));
   else options=preferred;
  }
  const s=options[0];if(!s)continue;
  pad.sampleId=s.id;pad.name=shortSampleName(s.name);pad.category=sampleCategory(s);used.add(s.id);mapped++;
 }
 if(tr.id==='drums'){project.padIds={};for(const pad of kit)if(pad.sampleId!=null)project.padIds[pad.id]=pad.sampleId}
 drawKitBuilder();drawDrums();drawRoll();save();status('Mapped '+mapped+' samples to '+tr.name+' · open the piano roll');
}
function kitBuilderEvents(){$('autoFillKit').onclick=autoFillKitFromSamples;$('kitToPiano').onclick=()=>{const tr=activeTrack()?.family==='drums'?activeTrack():songTracks().find(t=>t.family==='drums');if(tr){selectTrack(tr.id,false);page('piano')}};$('padCategory').innerHTML='<option value="All">ALL SAMPLES</option>';for(const c of drumCategoryNames){const op=document.createElement('option');op.value=c;op.textContent=c.toUpperCase();$('padCategory').append(op)}$('padCategory').onchange=renderPadChoices;$('padSearch').oninput=renderPadChoices;$('padUnassign').onclick=()=>{assignPadSample(padPickerTrack,padPickerSlot,null);$('padPicker').close()};$('padImport').onchange=async e=>{await importAudio([...e.target.files]);e.target.value='';renderPadChoices()};$('padZipImport').onchange=async e=>{try{if(e.target.files?.[0])await importZip(e.target.files[0]);renderPadChoices()}catch(err){status('ZIP import: '+err.message)}e.target.value=''};drawKitBuilder()}
// ----- samples, audio files, ZIP banks, mic -----
let dbPromise=null;function db(){
 if(!('indexedDB'in window))return Promise.reject(Error('IndexedDB unavailable'));
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open('riftbeat-v2',2);
  req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains('samples'))d.createObjectStore('samples',{keyPath:'id'});if(!d.objectStoreNames.contains('snapshots'))d.createObjectStore('snapshots',{keyPath:'id'})};
  req.onsuccess=()=>{const d=req.result;d.onversionchange=()=>{d.close();dbPromise=null};resolve(d)};
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>reject(Error('Database upgrade blocked by another Grimsly tab'));
 }).catch(e=>{dbPromise=null;throw e});return dbPromise;
}
async function storeSample(s){
 const d=await db();return new Promise((resolve,reject)=>{
  const tr=d.transaction('samples','readwrite');tr.objectStore('samples').put({id:s.id,name:s.name,raw:s.raw,kind:sampleKind(s),manualKind:!!s.manualKind,sliceMarkers:Array.isArray(s.sliceMarkers)?s.sliceMarkers.slice(0,1024):[]});
  tr.oncomplete=resolve;tr.onerror=()=>reject(tr.error||Error('Sample write failed'));
  tr.onabort=()=>reject(tr.error||Error('Sample write aborted'));
 });
}
async function loadStored(){try{const d=await db();let items=await new Promise((res,rej)=>{const tx=d.transaction('samples'),rq=tx.objectStore('samples').getAll();rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error)});for(const s of items){try{await decodeAndAdd(s.raw,s.name,s.id,false,{...s,quiet:true})}catch{}}}catch{}renderSamples();bassSampleList()}
function refreshSampleBrowser(){renderSamples();bassSampleList();if($('padPicker')?.open)renderPadChoices();drawKitBuilder();drawWave();drawSlices()}
async function decodeAndAdd(raw,name,id=null,persist=true,meta={}){
 audio();const bytes=raw instanceof Blob?await raw.arrayBuffer():raw;
 const buffer=await ctx.decodeAudioData(bytes.slice(0));
 const assigned=id??nextSampleId++;nextSampleId=Math.max(nextSampleId,Number(assigned)+1);
 const kind=['oneshot','loop'].includes(meta.kind)?meta.kind:window.GrimslySampleTools.guessKind(name,buffer);
 const s={id:assigned,name,buffer,raw:raw instanceof Blob?raw:new Blob([raw]),duration:buffer.duration,kind,manualKind:!!meta.manualKind,
  sliceMarkers:Array.isArray(meta.sliceMarkers)?meta.sliceMarkers.filter(n=>Number.isFinite(n)&&n>0&&n<buffer.duration).slice(0,1024):[]};
 samples=samples.filter(v=>String(v.id)!==String(assigned));samples.push(s);
 if(!meta.quiet){selectedSample=s.id;sampleGroup=kind}
 s.persisted=true;
 if(persist){try{await storeSample(s)}catch{ s.persisted=false }}
 if(!meta.quiet)refreshSampleBrowser();
 if(!meta.quiet)status(s.persisted?`Imported ${name} · ${kind==='loop'?'LOOP':'ONE SHOT'} · ${buffer.duration.toFixed(2)}s`:`Sample NOT SAVED (storage unavailable): ${name}`);
 return s;
}
async function importAudio(files){
 let imported=0,unsaved=0;
 for(const f of files){try{const s=await decodeAndAdd(f,f.name,null,true,{quiet:true});imported++;if(!s.persisted)unsaved++}catch(err){status('Could not decode '+f.name+': '+err.message)}}
 if(imported){sampleGroup=files.length===1?sampleKind(samples.at(-1)):'oneshot';selectedSample=samples.at(-1).id;refreshSampleBrowser();status(`${imported} samples imported · ${samples.filter(s=>sampleKind(s)==='oneshot').length} one-shots · ${samples.filter(s=>sampleKind(s)==='loop').length} loops${unsaved?' · '+unsaved+' NOT SAVED':''}`)}
}

async function importZip(file){
 const buffer=await file.arrayBuffer(),dv=new DataView(buffer);let end=-1;
 for(let p=buffer.byteLength-22;p>=Math.max(0,buffer.byteLength-65557);p--)if(dv.getUint32(p,true)===0x06054b50){end=p;break}
 if(end<0)throw Error('Cannot locate ZIP directory');
 const count=dv.getUint16(end+10,true),base=dv.getUint32(end+16,true);
 let p=base,done=0,unsaved=0;const decoder=new TextDecoder();
 for(let i=0;i<count;i++){
  if(dv.getUint32(p,true)!==0x02014b50)break;
  const method=dv.getUint16(p+10,true),compressed=dv.getUint32(p+20,true),uncompressed=dv.getUint32(p+24,true),nameLen=dv.getUint16(p+28,true),extra=dv.getUint16(p+30,true),comment=dv.getUint16(p+32,true),offset=dv.getUint32(p+42,true);
  const name=decoder.decode(new Uint8Array(buffer,p+46,nameLen));p+=46+nameLen+extra+comment;
  if(!/\.(wav|mp3|ogg|m4a|flac)$/i.test(name)||name.includes('__MACOSX')||name.endsWith('/'))continue;
  if(done>=256){status('Imported first 256 sounds; split larger banks');break}
  if(compressed>55_000_000||uncompressed>100_000_000)continue;
  if(dv.getUint32(offset,true)!==0x04034b50)continue;
  const pos=offset+30+dv.getUint16(offset+26,true)+dv.getUint16(offset+28,true);
  if(pos+compressed>buffer.byteLength)continue;
  let bytes=new Uint8Array(buffer.slice(pos,pos+compressed));
  if(method===8){if(!('DecompressionStream'in window))throw Error('ZIP decompression unavailable');const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));bytes=new Uint8Array(await new Response(stream).arrayBuffer())}
  else if(method!==0)continue;
  try{const item=await decodeAndAdd(new Blob([bytes]),name,null,true,{quiet:true});if(!item.persisted)unsaved++;done++}catch(err){status('Skipped '+name+': '+err.message)}
 }
 if(!done)throw Error('No compatible audio files decoded from ZIP');
 sampleGroup='oneshot';selectedSample=samples.at(-1)?.id??null;refreshSampleBrowser();
 status(`Bank imported: ${done} · ${samples.filter(s=>sampleKind(s)==='oneshot').length} one-shots · ${samples.filter(s=>sampleKind(s)==='loop').length} loops${unsaved?' · '+unsaved+' NOT SAVED':''}`);
}
function chooseSample(s){selectedSample=s.id;refreshSampleBrowser()}
function openSampleSlicer(s){
 selectedSample=s.id;sampleGroup='loop';
 if(project.sliceSourceId!==s.id){project.sliceSourceId=s.id;project.markers=Array.isArray(s.sliceMarkers)?[0,...s.sliceMarkers,s.duration]:[0,s.duration]}
 if(getMarkers().length<=2){const cuts=window.GrimslySampleTools.detect(s.buffer,+$('sliceSensitivity').value,+$('sliceCount').value);setMarkers(s,cuts)}
 page('samples');refreshSampleBrowser();$('slicerPanel').scrollIntoView({behavior:'smooth',block:'start'});
 status('SLICER · '+s.name);
}
function renderSamples(){
 const list=$('sampleList');list.replaceChildren();
 const shot=samples.filter(s=>sampleKind(s)==='oneshot').length,loop=samples.length-shot;
 $('sampleShots').textContent='ONE-SHOTS · '+shot;$('sampleLoops').textContent='LOOPS · '+loop;
 for(const [id,kind]of [['sampleShots','oneshot'],['sampleLoops','loop']])$(''+id).classList.toggle('active',sampleGroup===kind);
 const categorySelect=$('sampleCategory');const previous=categorySelect.value||'All';
 const cats=[...new Set(samples.filter(s=>sampleKind(s)===sampleGroup).map(sampleCategory))].sort();
 categorySelect.replaceChildren();for(const c of ['All',...cats]){const o=document.createElement('option');o.value=c;o.textContent=c==='All'?'ALL TYPES':c.toUpperCase();categorySelect.append(o)}
 categorySelect.value=cats.includes(previous)?previous:'All';
 const search=$('sampleSearch').value.trim().toLowerCase();const cat=categorySelect.value;
 const visible=samples.filter(s=>sampleKind(s)===sampleGroup&&(cat==='All'||sampleCategory(s)===cat)&&(!search||s.name.toLowerCase().includes(search))).sort((a,b)=>sampleCategory(a).localeCompare(sampleCategory(b))||a.name.localeCompare(b.name));
 if(!visible.length){const p=document.createElement('p');p.className='sample-empty';p.textContent=samples.length?'NO MATCHES':'NO SAMPLES';list.append(p);return}
 let last='';for(const s of visible){const category=sampleCategory(s);
  if(category!==last){const h=document.createElement('strong');h.className='sample-category-heading';h.textContent=category.toUpperCase();list.append(h);last=category}
  const row=document.createElement('div');row.className='sample-browser-row'+(s.id===selectedSample?' selected':'');
  const pick=document.createElement('button');pick.type='button';pick.className='sample-browser-name';pick.textContent=shortSampleName(s.name);pick.title=s.name;pick.onclick=()=>chooseSample(s);
  const dur=document.createElement('span');dur.className='sample-browser-length';dur.textContent=s.duration.toFixed(2)+'s';
  const preview=document.createElement('button');preview.type='button';preview.className='sample-browser-small';preview.textContent='▶';preview.title='Audition';preview.onclick=()=>{audio();engine.playBuffer(s.buffer,ctx.currentTime+.02,engine.master,0,Math.min(3,s.duration),.75)};
  const move=document.createElement('select');move.className='sample-browser-type';move.title='Change one-shot / loop classification';for(const [value,label] of [['oneshot','HIT'],['loop','LOOP']]){const op=document.createElement('option');op.value=value;op.textContent=label;move.append(op)}move.value=sampleKind(s);
  move.onchange=async()=>{s.kind=move.value;s.manualKind=true;try{await storeSample(s)}catch{status('Sample type change NOT SAVED')}renderSamples();if($('padPicker')?.open)renderPadChoices()};
  row.append(pick,dur,preview);
  if(sampleKind(s)==='loop'){const slice=document.createElement('button');slice.type='button';slice.className='sample-browser-slice';slice.textContent='SLICE';slice.onclick=()=>openSampleSlicer(s);row.append(slice)}
  row.append(move);list.append(row);
 }
}

const sample=()=>samples.find(s=>s.id===selectedSample)||null;
function sampleEvents(){$('sampleShots').onclick=()=>{sampleGroup='oneshot';$('sampleCategory').value='All';renderSamples()};$('sampleLoops').onclick=()=>{sampleGroup='loop';$('sampleCategory').value='All';renderSamples()};$('sampleSearch').oninput=renderSamples;$('sampleCategory').onchange=renderSamples;$('sampleFiles').onchange=e=>{importAudio([...e.target.files]);e.target.value=''};$('sampleZip').onchange=async e=>{try{if(e.target.files[0])await importZip(e.target.files[0])}catch(err){status('ZIP import: '+err.message)}e.target.value=''};$('assignPad').onclick=()=>{if(!sample())return status('Select a sample first');assignPadSample((activeTrack()?.family==='drums'?activeTrack():songTracks().find(t=>t.family==='drums'))?.id,$('samplePad').value,selectedSample)};$('restorePad').onclick=()=>{assignPadSample((activeTrack()?.family==='drums'?activeTrack():songTracks().find(t=>t.family==='drums'))?.id,$('samplePad').value,null)};$('recordBtn').onclick=async()=>{try{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Microphone requires HTTPS or localhost');recordStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false}});const type=MediaRecorder.isTypeSupported('audio/webm')?'audio/webm':'';recorder=new MediaRecorder(recordStream,type?{mimeType:type}:{});let parts=[];recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};recorder.onstop=async()=>{recordStream.getTracks().forEach(t=>t.stop());recordStream=null;$('recordBtn').disabled=false;$('stopRecordBtn').disabled=true;try{await decodeAndAdd(new Blob(parts),`Mic recording ${new Date().toLocaleTimeString()}.webm`)}catch(e){status('Could not decode recording: '+e.message)}};recorder.start();$('recordBtn').disabled=true;$('stopRecordBtn').disabled=false;status('Recording microphone…')}catch(err){status('Mic: '+err.message)}};$('stopRecordBtn').onclick=()=>{if(recorder?.state==='recording')recorder.stop()};$('previewSample').onclick=()=>{const s=sample();if(!s)return;audio();let a=+ $('trimStart').value/100,b=+$('trimEnd').value/100;engine.playBuffer(s.buffer,ctx.currentTime+.02,engine.master,a*s.duration,Math.max(.01,b-a)*s.duration,.8)};$('applyTrim').onclick=()=>editBuffer('trim');$('reverseSample').onclick=()=>editBuffer('reverse');$('normalizeSample').onclick=()=>editBuffer('normalize');$('saveSampleWav').onclick=()=>{if(sample())download(encodeWav(sample().buffer),sample().name.replace(/\.[^.]+$/,'')+'-edit.wav')};for(const id of ['trimStart','trimEnd'])$(id).oninput=drawWave;loadStored()}
async function makeEdited(buffer,name){const raw=encodeWav(buffer);return decodeAndAdd(raw,name)}
async function editBuffer(mode){const s=sample();if(!s)return status('Import a sound first');audio();let start=0,end=s.buffer.length;if(mode==='trim'){start=Math.round(s.buffer.length*(+ $('trimStart').value/100));end=Math.round(s.buffer.length*(+ $('trimEnd').value/100));if(end-start<128)return status('Trim end must be after trim start')}let b=ctx.createBuffer(s.buffer.numberOfChannels,end-start,s.buffer.sampleRate),peak=0;for(let ch=0;ch<b.numberOfChannels;ch++){const input=s.buffer.getChannelData(ch),arr=b.getChannelData(ch);for(let i=0;i<arr.length;i++){let v=mode==='reverse'?input[end-1-i]:input[start+i];arr[i]=v;peak=Math.max(peak,Math.abs(v))}}if(mode==='normalize'&&peak>0){let gain=.95/peak;for(let ch=0;ch<b.numberOfChannels;ch++){let arr=b.getChannelData(ch);for(let i=0;i<arr.length;i++)arr[i]*=gain}}await makeEdited(b,s.name.replace(/\.[^.]+$/,'')+'-'+mode+'.wav')}
function canvasWave(id,buffer,markers=null){const c=$(id);if(!c)return;let rect=c.getBoundingClientRect();if(rect.width<10)return;const dpr=Math.min(2,window.devicePixelRatio||1),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#101322';x.fillRect(0,0,w,h);for(let i=1;i<8;i++){x.fillStyle='#282a46';x.fillRect(i*w/8,0,1,h)}if(!buffer){x.fillStyle='#878ba7';x.font=`${13*dpr}px sans-serif`;x.fillText('Load a sample to see its waveform',12*dpr,h/2);return}const chs=buffer.numberOfChannels,step=Math.max(1,Math.floor(buffer.length/w));x.fillStyle='#6edfea';for(let px=0;px<w;px++){let min=1,max=-1;const start=Math.floor(px/w*buffer.length),end=Math.min(buffer.length,start+step);for(let z=start;z<end;z+=Math.max(1,Math.floor(step/12)))for(let ch=0;ch<chs;ch++){const v=buffer.getChannelData(ch)[z];if(v<min)min=v;if(v>max)max=v}x.fillRect(px,(1-max)*h/2,1,Math.max(1,(max-min)*h/2))}if(markers){markers.forEach((time,i)=>{let px=time/buffer.duration*w;x.fillStyle=i===0?'#b9fc70':'#ff5da9';x.fillRect(px,0,Math.max(2,dpr),h);if(i<markers.length-1){x.fillStyle='#111';x.fillRect(px+2,4,21*dpr,16*dpr);x.fillStyle='#fff';x.font=`${10*dpr}px sans-serif`;x.fillText(''+(i+1),px+5*dpr,15*dpr)}})}}
function drawWave(){canvasWave('waveEditor',sample()?.buffer)}
// ----- Break slicer -----
function activeSliceSample(){return samples.find(s=>s.id===project.sliceSourceId)}
function getMarkers(){let s=activeSliceSample();if(!s)return [];const duration=s.buffer.duration;return [...new Set([0,...project.markers.filter(v=>v>0&&v<duration),duration].map(n=>+n.toFixed(5)))].sort((a,b)=>a-b)}
function setMarkers(s,cutPoints){project.sliceSourceId=s.id;project.markers=[0,...cutPoints.filter(n=>n>.015&&n<s.duration-.015)].sort((a,b)=>a-b);project.markers.push(s.duration);project.markers=[...new Set(project.markers.map(n=>+n.toFixed(5)))];s.sliceMarkers=project.markers.slice(1,-1);storeSample(s).catch(()=>status('Slice markers not saved'));drawSlices();save()}
function detectTransients(s,sensitivity,maxSlices){return window.GrimslySampleTools.detect(s.buffer,sensitivity,maxSlices)}
function drawSlices(){const s=sample();if(s&&s.id!==project.sliceSourceId){project.sliceSourceId=s.id;project.markers=[0,...(s.sliceMarkers||[]),s.duration]}const bound=s&&s.id===project.sliceSourceId?getMarkers():[];canvasWave('sliceWave',s?.buffer,bound);const count=Math.max(0,bound.length-1);$('sliceInfo').textContent=s?`${count} slices · ${s.name} · ${s.duration.toFixed(2)} seconds · C3–${pitchName(47+count)}`:'NO SAMPLE SELECTED';const keys=$('sliceKeys');keys.replaceChildren();if(!s)return;bound.slice(0,-1).forEach((start,i)=>{let b=document.createElement('button');b.innerHTML=`${pitchName(48+i)}<span>Slice ${i+1}</span>`;b.onclick=()=>{audio();engine.playBuffer(s.buffer,ctx.currentTime+.02,engine.buses.slices.input,start,bound[i+1]-start,.85)};keys.append(b)})}
function slicerEvents(){$('sliceSensitivity').oninput=e=>$('sliceSensitivityVal').textContent=e.target.value+'%';$('detectSlices').onclick=()=>{let s=sample();if(!s)return status('Load an audio sample first');let cuts=detectTransients(s,+ $('sliceSensitivity').value,+ $('sliceCount').value);if(!cuts.length){status('No strong transients found; try EVEN CUTS or increase sensitivity');return}setMarkers(s,cuts);status(`Detected ${cuts.length+1} slices. Adjust markers before exporting.`)};$('sliceEqual').onclick=()=>{let s=sample();if(!s)return;const n=+$('sliceCount').value;setMarkers(s,Array.from({length:n-1},(_,i)=>s.duration*(i+1)/n));status(`Made ${n} evenly spaced slices`)};$('sliceClear').onclick=()=>{let s=sample();if(s)setMarkers(s,[])};$('previewSlices').onclick=()=>{let s=activeSliceSample();if(!s)return;audio();let m=getMarkers(),t=ctx.currentTime+.03;for(let i=0;i<m.length-1;i++){engine.playBuffer(s.buffer,t,engine.buses.slices.input,m[i],m[i+1]-m[i],.7);t+=m[i+1]-m[i]}};$('sendSlices').onclick=()=>{const s=sample();if(!s)return status('Load a sample first');if(s.id!==project.sliceSourceId)drawSlices();const m=getMarkers(),count=Math.min(24,m.length-1);if(!count)return status('Set slice markers first');project.notes.slices=Array.from({length:count},(_,i)=>({time:(i%32)*.25,pitch:48+i,length:.25,vel:100}));const sliceTr=songTracks().find(t=>t.family==='sampler');if(sliceTr){sliceTr.pattern=cloneEvents(project.notes.slices);selectTrack(sliceTr.id,false)}page('piano');drawRoll();save();status(`Mapped ${count} slices to the piano roll from C3`)};$('downloadSlices').onclick=()=>exportSlices();$('sliceWave').addEventListener('pointerdown',e=>{const s=sample();if(!s)return;const r=e.currentTarget.getBoundingClientRect(),time=clamp((e.clientX-r.left)/r.width*s.duration,0,s.duration);const m=getMarkers();let nearest=-1,dist=.025*s.duration;for(let i=1;i<m.length-1;i++)if(Math.abs(m[i]-time)<dist){dist=Math.abs(m[i]-time);nearest=i}if(e.detail===2&&nearest>=1){setMarkers(s,m.slice(1,-1).filter((_,i)=>i!==nearest-1));return}e.currentTarget.setPointerCapture(e.pointerId);editingMarker={at:nearest,time,startX:e.clientX};editingPointer=false});$('sliceWave').addEventListener('pointermove',e=>{if(!editingMarker||!e.currentTarget.hasPointerCapture(e.pointerId))return;let s=sample(),r=e.currentTarget.getBoundingClientRect(),time=clamp((e.clientX-r.left)/r.width*s.duration,.01,s.duration-.01);if(Math.abs(e.clientX-editingMarker.startX)>3)editingPointer=true;editingMarker.time=time;if(editingMarker.at>=1){const m=getMarkers();m[editingMarker.at]=window.GrimslySampleTools.snapZero(s.buffer,time,1.3);project.markers=m.sort((a,b)=>a-b);drawSlices()}});$('sliceWave').addEventListener('pointerup',e=>{if(!editingMarker)return;const s=sample();if(s){let m=getMarkers();if(editingMarker.at<1&&!editingPointer&&m.length<=24){m.push(window.GrimslySampleTools.snapZero(s.buffer,editingMarker.time,1.3));setMarkers(s,m.slice(1,-1))}else{setMarkers(s,m.slice(1,-1))}}editingMarker=null});for(const id of ['gateThreshold','voiceHpf'])$(id).oninput=e=>$(id+'Val').textContent=e.target.value+(id==='gateThreshold'?' dB':' Hz');$('extractCenter').onclick=()=>stereoProcess('center');$('extractSides').onclick=()=>stereoProcess('side');$('cleanVoice').onclick=voiceClean}
function stereoProcess(mode){const s=sample();if(!s)return status('Select a stereo sample');if(s.buffer.numberOfChannels<2)return status('Center/side requires a stereo sample');audio();const b=ctx.createBuffer(1,s.buffer.length,s.buffer.sampleRate),l=s.buffer.getChannelData(0),r=s.buffer.getChannelData(1),o=b.getChannelData(0);for(let i=0;i<o.length;i++)o[i]=mode==='center'?(l[i]+r[i])*.5:(l[i]-r[i])*.5;makeEdited(b,s.name.replace(/\.[^.]+$/,'')+'-'+mode+'.wav');status(mode==='side'?'Side signal extracted (L−R). Center-panned material removed.':'Center signal extracted (L+R). All center-panned material retained.')}
function voiceClean(){const s=sample();if(!s)return status('Import a voice recording first');audio();let b=ctx.createBuffer(s.buffer.numberOfChannels,s.buffer.length,s.buffer.sampleRate),cut=+$('voiceHpf').value,threshold=Math.pow(10,(+$('gateThreshold').value)/20),alpha=Math.exp(-2*Math.PI*cut/s.buffer.sampleRate);for(let c=0;c<b.numberOfChannels;c++){let input=s.buffer.getChannelData(c),out=b.getChannelData(c),low=0,env=0,gain=1;for(let i=0;i<input.length;i++){low=(1-alpha)*input[i]+alpha*low;let high=input[i]-low;env=.994*env+.006*Math.abs(high);let target=env>threshold?1:.025;gain+=(target-gain)*(target>gain?.035:.004);out[i]=high*gain}}makeEdited(b,s.name.replace(/\.[^.]+$/,'')+'-cleaned.wav');status('Made cleaned copy: high-pass + noise gate (not AI voice separation)')}
function crc32(bytes){let crc=-1;for(let b of bytes){crc^=b;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return(crc^-1)>>>0}
function zipWavs(entries){const enc=new TextEncoder(),locals=[],centrals=[];let off=0;for(const {name,bytes} of entries){let n=enc.encode(name),crc=crc32(bytes),local=new Uint8Array(30+n.length+bytes.length),a=new DataView(local.buffer);a.setUint32(0,0x04034b50,true);a.setUint16(4,20,true);a.setUint32(14,crc,true);a.setUint32(18,bytes.length,true);a.setUint32(22,bytes.length,true);a.setUint16(26,n.length,true);local.set(n,30);local.set(bytes,30+n.length);locals.push(local);let c=new Uint8Array(46+n.length),v=new DataView(c.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint32(16,crc,true);v.setUint32(20,bytes.length,true);v.setUint32(24,bytes.length,true);v.setUint16(28,n.length,true);v.setUint32(42,off,true);c.set(n,46);centrals.push(c);off+=local.length}const centralLen=centrals.reduce((s,a)=>s+a.length,0),end=new Uint8Array(22),dv=new DataView(end.buffer);dv.setUint32(0,0x06054b50,true);dv.setUint16(8,entries.length,true);dv.setUint16(10,entries.length,true);dv.setUint32(12,centralLen,true);dv.setUint32(16,off,true);return new Blob([...locals,...centrals,end],{type:'application/zip'})}
async function exportSlices(){const s=activeSliceSample();if(!s)return status('Load and slice a sample first');audio();let markers=getMarkers(),out=[];for(let j=0;j<markers.length-1;j++){const a=Math.floor(markers[j]*s.buffer.sampleRate),b=Math.ceil(markers[j+1]*s.buffer.sampleRate);if(b-a<2)continue;let buf=ctx.createBuffer(s.buffer.numberOfChannels,b-a,s.buffer.sampleRate);for(let c=0;c<buf.numberOfChannels;c++)buf.getChannelData(c).set(s.buffer.getChannelData(c).subarray(a,b));let bytes=new Uint8Array(await encodeWav(buf).arrayBuffer());out.push({name:`slice-${String(j+1).padStart(2,'0')}-${pitchName(48+j).replace('♯','#')}.wav`,bytes})}download(zipWavs(out),'grimsly-slices.zip');status(`Exported ${out.length} slice WAVs as ZIP`)}
// ----- Grimsly plugin rack + local SoundFont instrument library -----
const soundfontBanks=new Map();
const fontLoadTasks=new Map();
const FONT_REGISTRY='grimsly-sf2-registry-v1';
const wamRuntime=new Map(); // keyed by track ID / FX slot ID; never saved as executable code
let pendingWamSlotId=null;
let wamHost=null,wamLastGui=null;
function fontRegistry(){try{return JSON.parse(localStorage.getItem(FONT_REGISTRY)||'[]')}catch{return[]}}
function fontDatabase(){return new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(Error('IndexedDB unavailable'));const req=indexedDB.open('grimsly-fonts-v1',1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('fonts'))db.createObjectStore('fonts',{keyPath:'id'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function fontStore(id,name,bytes){const db=await fontDatabase();await new Promise((resolve,reject)=>{const tx=db.transaction('fonts','readwrite');tx.objectStore('fonts').put({id,name,bytes});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close()}
async function fontFetch(id){const db=await fontDatabase();const saved=await new Promise((resolve,reject)=>{const r=db.transaction('fonts','readonly').objectStore('fonts').get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});db.close();return saved}
async function loadFont(id){if(soundfontBanks.has(id))return soundfontBanks.get(id);if(fontLoadTasks.has(id))return fontLoadTasks.get(id);const task=(async()=>{const entry=await fontFetch(id);if(!entry)throw Error('SoundFont unavailable. Import the .sf2 again.');const bank=window.GrimslySoundfont.parse(entry.bytes);soundfontBanks.set(id,bank);return bank})();fontLoadTasks.set(id,task);try{return await task}finally{fontLoadTasks.delete(id)}}
function attachFontToEngine(tr){if(!engine||!tr?.soundfont)return;const bank=soundfontBanks.get(tr.soundfont.id);if(bank)engine.setSoundfont(tr.id,window.GrimslySoundfont.player(bank),tr.soundfont.preset||0);else loadFont(tr.soundfont.id).then(b=>{if(engine&&findTrack(tr.id)?.soundfont?.id===tr.soundfont.id)engine.setSoundfont(tr.id,window.GrimslySoundfont.player(b),tr.soundfont.preset||0)}).catch(e=>status('SF2: '+e.message))}
function hydrateFontTracks(){for(const t of songTracks())attachFontToEngine(t)}
function pluginTargetId(){return $('pluginTrack')?.value||activeTrack()?.id}
function renderPluginTrackPicker(){const select=$('pluginTrack');if(!select)return;const prev=select.value||project.activeTrackId;select.replaceChildren();for(const t of songTracks()){const op=document.createElement('option');op.value=t.id;op.textContent=t.name;select.append(op)}select.value=findTrack(prev)?prev:(activeTrack()?.id||'')}
function renderSoundfontPicker(){const select=$('sf2Bank');if(!select)return;const old=select.value;select.replaceChildren();const none=document.createElement('option');none.value='';none.textContent='SF2 BANK';select.append(none);for(const f of fontRegistry()){const op=document.createElement('option');op.value=f.id;op.textContent=f.name;select.append(op)}if(fontRegistry().some(x=>x.id===old))select.value=old;renderFontPresetList()}
async function renderFontPresetList(){const select=$('sf2Preset'),id=$('sf2Bank')?.value;if(!select)return;select.replaceChildren();const op=document.createElement('option');op.value='';op.textContent='PRESET';select.append(op);if(!id)return;try{const bank=await loadFont(id);if($('sf2Bank').value!==id)return;for(const pr of bank.presets){const opt=document.createElement('option');opt.value=pr.index;opt.textContent=pr.name+' · '+pr.bank+':'+pr.program;select.append(opt)}if(bank.presets.length)select.value='0'}catch(e){status('SF2: '+e.message)}}
function existingSoundfont(id){return fontRegistry().find(s=>s.id===id)}
async function importSoundfont(file){if(!file)return;try{if(!file.name.toLowerCase().endsWith('.sf2'))throw Error('Choose an uncompressed .sf2 file');if(file.size>95000000)throw Error('SF2 max 95 MB for this build');const bytes=await file.arrayBuffer(),bank=window.GrimslySoundfont.parse(bytes);if(!bank.presets.length)throw Error('No presets found in SoundFont');const id='sf2-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);await fontStore(id,file.name,bytes);soundfontBanks.set(id,bank);const list=fontRegistry();list.unshift({id,name:file.name,presets:bank.presets.length});localStorage.setItem(FONT_REGISTRY,JSON.stringify(list));renderSoundfontPicker();$('sf2Bank').value=id;await renderFontPresetList();status('Loaded '+file.name+' · '+bank.presets.length+' presets')}catch(e){status('SF2 import: '+e.message)}}
function getInstrumentTarget(){let tr=findTrack(pluginTargetId());if(!tr||tr.family==='drums'||tr.family==='sampler'){syncActiveTrack();const id=newTrackId();tr=defaultTrack(id,'synth','fmkeys','Instrument '+(songTracks().length+1),[]);project.arrangement.tracks.push(tr);project.arrangement.clips[id]=[];project.mix[id]={...defaultMix().bass,fx:[]};}return tr}
async function assignSoundfont(){const id=$('sf2Bank').value,preset=Number($('sf2Preset').value);if(!id||!Number.isInteger(preset))return status('Select a SoundFont bank and preset');try{const bank=await loadFont(id);if(!bank.presets[preset])throw Error('Preset unavailable');const tr=getInstrumentTarget();tr.soundfont={id,preset,name:bank.presets[preset].name};tr.name=bank.presets[preset].name.slice(0,44);if(tr.wamInstrument){detachWAM(tr.id);delete tr.wamInstrument}audio();engine.setSoundfont(tr.id,window.GrimslySoundfont.player(bank),preset);selectTrack(tr.id,false);renderPluginTrackPicker();mixer();drawSong();save();page('piano');status('SF2 assigned: '+bank.presets[preset].name)}catch(e){status('SF2: '+e.message)}}
function useBuiltinInstrument(){const tr=findTrack(pluginTargetId());if(!tr)return;if(tr.soundfont){delete tr.soundfont;engine?.setSoundfont(tr.id,null)}if(tr.wamInstrument){delete tr.wamInstrument;detachWAM(tr.id)}save();mixer();status('Built-in instrument: '+tr.name)}
function clearWamRuntime(){for(const w of wamRuntime.values()){try{w.audioNode?.disconnect()}catch{}try{w.destroy?.()}catch{}}wamRuntime.clear();if(engine){engine.wamInstruments={};engine.wamEffects={};for(const name of Object.keys(engine.buses))engine.setFX(name,[])}}
function detachWAM(trackId,slotId){const key=slotId||'inst:'+trackId,old=wamRuntime.get(key);if(!old)return;wamRuntime.delete(key);if(engine){if(slotId){engine.setWamFX(trackId,slotId,null);engine.setFX(trackId,project.mix[trackId]?.fx||[])}else engine.setWamInstrument(trackId,null)}try{old.audioNode.disconnect()}catch{}try{old.destroy?.()}catch{}}
async function installWAM(){const url=$('wamURL').value.trim(),role=$('wamRole').value;if(!url)return status('Paste a WAM module URL');const parsed=new URL(url,location.href);if(parsed.protocol!=='https:'&&!(parsed.protocol==='http:'&&['localhost','127.0.0.1'].includes(parsed.hostname)))return status('WAM requires HTTPS (or localhost)');if(parsed.origin!==location.origin&&!confirm('A third-party WAM executes plugin code in this app and may access project data. Only install code you trust. Load '+parsed.hostname+'?'))return;const tr=role==='instrument'?getInstrumentTarget():findTrack(pluginTargetId());if(!tr)return status('Choose a track');if(role==='effect'&&(project.mix[tr.id]?.fx?.length||0)>=8)return status('Max 8 FX slots');try{audio();if(!wamHost||wamHost.ctx!==ctx)wamHost=new GrimslyWAMHost(ctx);status('Loading WAM…');const instance=await wamHost.load(parsed.href);const name=String(instance.name||instance.descriptor?.name||'WAM Plugin').slice(0,44);if(role==='instrument'){pendingWamSlotId=null;detachWAM(tr.id);delete tr.soundfont;engine.setSoundfont(tr.id,null);tr.wamInstrument={name,url:parsed.href};engine.setWamInstrument(tr.id,instance);wamRuntime.set('inst:'+tr.id,instance);selectTrack(tr.id,false);page('piano')}else{const p=project.mix[tr.id]||(project.mix[tr.id]={...defaultMix().bass});p.fx=p.fx||[];if(p.fx.length>=8)throw Error('Max 8 FX slots');let slot=p.fx.find(s=>s.id===pendingWamSlotId&&s.type==='wam'&&s.url===parsed.href);if(slot){detachWAM(tr.id,slot.id);slot.name=name;slot.enabled=true}else{slot={type:'wam',id:'wam'+Date.now().toString(36),name,url:parsed.href,enabled:true};p.fx.push(slot)}pendingWamSlotId=null;wamRuntime.set(slot.id,instance);engine.setWamFX(tr.id,slot.id,instance.audioNode);engine.setFX(tr.id,p.fx)}renderPluginTrackPicker();mixer();save();status('WAM loaded: '+name)}catch(e){status('WAM load failed: '+e.message)}}
async function openWamGUI(){const tr=findTrack(pluginTargetId());if(!tr)return;const item=wamRuntime.get('inst:'+tr.id)||((project.mix[tr.id]?.fx||[]).map(s=>wamRuntime.get(s.id)).find(Boolean));if(!item)return status('Load or reconnect a WAM first');try{const root=$('wamGuiRoot');root.replaceChildren();if(wamLastGui?.instance&&wamLastGui.gui)try{wamLastGui.instance.destroyGui?.(wamLastGui.gui)}catch{}const gui=await item.createGui();if(!gui)throw Error('Plugin has no GUI');root.append(gui);wamLastGui={instance:item,gui};$('wamDialog').showModal()}catch(e){status('WAM UI: '+e.message)}}
function fxFor(tr){const p=project.mix[tr.id]||(project.mix[tr.id]={...defaultMix().bass});if(!Array.isArray(p.fx))p.fx=[];return p.fx}
function syncFX(id){if(engine){engine.setFX(id,project.mix[id]?.fx||[])}save()}
function renderTrackFX(panel,tr){const fx=fxFor(tr),root=document.createElement('div');root.className='fx-rack';const head=document.createElement('div');head.className='fx-header';head.textContent='PLUGIN FX · '+fx.length+' / 8';root.append(head);
 fx.forEach((slot,i)=>{const row=document.createElement('div');row.className='fx-slot';const title=document.createElement('strong');title.className='slot-title';title.textContent=slot.type==='wam'?('WAM · '+(slot.name||'PLUGIN')):window.GrimslyPluginRack.types[slot.type]?.name||slot.type;row.append(title);
 const button=(label,click,cl='')=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(cl)b.className=cl;b.onclick=click;row.append(b);return b};
 const on=button(slot.enabled===false?'OFF':'ON',()=>{slot.enabled=slot.enabled===false;syncFX(tr.id);mixer()},'fx-bypass'+(slot.enabled!==false?' is-on':''));on.title='Bypass plugin';
 if(slot.type==='wam'){button('RECONNECT',()=>{pendingWamSlotId=slot.id;$('pluginTrack').value=tr.id;$('wamURL').value=slot.url||'';$('wamRole').value='effect';status('Press LOAD WAM to reconnect (creates a new effect slot)')})}
 else{for(const [label,k] of [['AMT','amount'],['MIX','mix']]){const lab=document.createElement('label');lab.textContent=label;const range=document.createElement('input');range.type='range';range.min='0';range.max='100';range.value=slot[k]??40;range.oninput=()=>{slot[k]=+range.value;engine?.setFX(tr.id,fx)};range.onchange=()=>save();lab.append(range);row.append(lab)}}
 button('↑',()=>{if(i>0){[fx[i-1],fx[i]]=[fx[i],fx[i-1]];syncFX(tr.id);mixer()}},'fx-move');button('↓',()=>{if(i<fx.length-1){[fx[i+1],fx[i]]=[fx[i],fx[i+1]];syncFX(tr.id);mixer()}},'fx-move');button('×',()=>{if(slot.type==='wam')detachWAM(tr.id,slot.id);fx.splice(i,1);syncFX(tr.id);mixer()},'ghost');root.append(row)});
 const actions=document.createElement('div');actions.className='fx-add';const options=document.createElement('select');for(const [key,type] of Object.entries(window.GrimslyPluginRack.types)){const option=document.createElement('option');option.value=key;option.textContent=type.name;options.append(option)}const add=document.createElement('button');add.textContent='＋ FX';add.type='button';add.onclick=()=>{if(fx.length>=8)return status('Maximum eight FX per track');fx.push(window.GrimslyPluginRack.defaultSlot(options.value));syncFX(tr.id);mixer()};actions.append(options,add);root.append(actions);panel.append(root)}
function pluginEvents(){$('sf2Import').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';await importSoundfont(file)};$('sf2Bank').onchange=renderFontPresetList;$('sf2Assign').onclick=assignSoundfont;$('pluginBuiltin').onclick=useBuiltinInstrument;$('wamLoad').onclick=()=>installWAM().catch(e=>status('WAM: '+e.message));$('wamOpenUI').onclick=openWamGUI;$('wamCloseUI').onclick=()=>{$('wamDialog').close()};$('wamDialog').addEventListener('close',()=>{if(wamLastGui?.gui){try{wamLastGui.instance.destroyGui?.(wamLastGui.gui)}catch{}wamLastGui=null;$('wamGuiRoot').replaceChildren()}});renderSoundfontPicker();renderPluginTrackPicker();hydrateFontTracks()}

// ----- Mixer + export -----
function mixer(){const root=$('mixerChannels');root.replaceChildren();
 for(const tr of songTracks()){
 const name=tr.id,p=project.mix[name]||(project.mix[name]={...defaultMix().bass}),panel=document.createElement('div');panel.className='panel mixer-track';
 const opts=['lowpass','highpass','bandpass','notch','allpass'].map(t=>`<option value="${t}">${t.toUpperCase()}</option>`).join('');
 const slider=(title,key,min,max,step='1',unit='')=>`<label><span>${title}<output class="param-readout" data-readout="${key}">${(+p[key]).toFixed(step==='0.1'?1:0)}${unit}</output></span><input type="range" data-p="${key}" aria-label="${name} ${title}" min="${min}" max="${max}" step="${step}" value="${p[key]}"></label>`;
 panel.innerHTML=`<div class="fader-module"><h3 class="channel-name">${tr.name.toUpperCase()}</h3><i class="channel-led" aria-hidden="true"></i><div class="level-meter" data-meter="${name}" aria-label="Audio level meter"><i></i></div><div class="fader-well"><input class="console-fader" type="range" data-p="vol" aria-label="${name} channel volume" min="0" max="100" value="${p.vol}"></div><output class="fader-readout" data-readout="vol">${p.vol}%</output><span class="muted" style="font-size:9px;letter-spacing:.15em">CHANNEL FADER</span></div>
 <div class="mixer-params"><label><span>Filter type</span><select data-p="filter" aria-label="${name} filter type">${opts}</select></label>
 ${slider('Cutoff','cutoff',50,20000)}${slider('Resonance','q',0.1,16,'0.1')}
 <div class="fx-title">THREE-BAND EQUALIZER</div>${slider('Low EQ','low',-18,18,'1',' dB')}${slider('Mid EQ','mid',-18,18,'1',' dB')}${slider('High EQ','high',-18,18,'1',' dB')}
 <div class="fx-title">DYNAMICS / COMPRESSION</div>${slider('Threshold','threshold',-50,0,'1',' dB')}${slider('Ratio','ratio',1,15,'0.1',':1')}</div>`;
 root.append(panel);renderTrackFX(panel,tr);q('[data-p="filter"]',panel).value=p.filter;
 qa('[data-p]',panel).forEach(c=>{c.oninput=()=>{const k=c.dataset.p;p[k]=k==='filter'?c.value:+c.value;const display=q(`[data-readout="${k}"]`,panel);if(display)display.textContent= k==='vol'?p[k]+'%':(+p[k]).toFixed(['ratio','q'].includes(k)?1:0)+(k==='threshold'||['low','mid','high'].includes(k)?' dB':k==='ratio'?':1':'');if(engine)engine.setTrack(name,p)};c.onchange=save});
 }
 paintRanges(root);renderPluginTrackPicker();
}
function paintRanges(root=document){for(const el of qa('input[type="range"]',root)){
 const draw=()=>{const min=Number(el.min||0),max=Number(el.max||100),val=Number(el.value);el.style.setProperty('--fill',((val-min)/(max-min)*100).toFixed(2)+'%')};
 if(!el.dataset.faderPaint){el.addEventListener('input',draw);el.addEventListener('change',draw);el.dataset.faderPaint='1'}draw();
 }}
function setupRotaryControls(){for(const input of qa('#bassParams input[type="range"], #masterDrive')){const label=input.closest('label');if(!label||label.classList.contains('rotary-control'))continue;label.classList.add('rotary-control');const dial=document.createElement('span');dial.className='rotary-dial';dial.setAttribute('role','img');dial.setAttribute('aria-label','Drag up or down to change '+label.textContent.trim());input.before(dial);const paint=()=>{const pct=(+input.value-(+input.min))/(+input.max-(+input.min));dial.style.setProperty('--rotation',(-135+pct*270)+'deg')};let startY=0,startValue=0;dial.onpointerdown=e=>{dial.setPointerCapture(e.pointerId);startY=e.clientY;startValue=+input.value;e.preventDefault()};dial.onpointermove=e=>{if(!dial.hasPointerCapture(e.pointerId))return;const min=+input.min,max=+input.max,step=+input.step||1;const value=clamp(startValue+(startY-e.clientY)/130*(max-min),min,max);input.value=String(Math.round(value/step)*step);input.dispatchEvent(new Event('input',{bubbles:true}));paint()};dial.onpointerup=e=>{if(dial.hasPointerCapture(e.pointerId))dial.releasePointerCapture(e.pointerId);input.dispatchEvent(new Event('change',{bubbles:true}))};input.addEventListener('input',paint);paint()}}
function updateMeters(){if(engine){for(const el of qa('[data-meter]')){const bus=engine.buses[el.dataset.meter];if(bus?.analyser){const arr=new Uint8Array(bus.analyser.fftSize);bus.analyser.getByteTimeDomainData(arr);let peak=0;for(const n of arr)peak=Math.max(peak,Math.abs(n-128)/128);q('i',el).style.height=Math.max(2,Math.min(100,peak*115))+'%'}}const m=$('masterMeter');if(m&&engine.masterAnalyser){const arr=new Uint8Array(engine.masterAnalyser.fftSize);engine.masterAnalyser.getByteTimeDomainData(arr);let peak=0;for(const n of arr)peak=Math.max(peak,Math.abs(n-128)/128);q('i',m).style.height=Math.max(2,Math.min(100,peak*110))+'%'}}requestAnimationFrame(updateMeters)}
async function exportLoop(){try{const song=project.arrangement.mode==='song',range=playbackRange(),beats=song?(range.end-range.start)*4:8;status(song?'Rendering audible song region WAV…':'Rendering two-bar WAV…');const len=beats*beatSeconds()+.9,c=new OfflineAudioContext(2,Math.ceil(len*44100),44100),e=new StudioAudio(c);e.applyMix({...project.mix,master:project.master});e.setMasterDrive(project.masterDrive||0);const data=dataForAudio();const external= songTracks().some(t=>t.wamInstrument)||Object.values(project.mix).some(m=>Array.isArray(m?.fx)&&m.fx.some(f=>f.type==='wam'&&f.enabled!==false));if(external)throw Error('WAM plugins cannot render offline; bypass/remove them to export.');for(const t of songTracks())if(t.soundfont){const bank=soundfontBanks.get(t.soundfont.id);if(!bank)throw Error('Load missing SF2 '+t.soundfont.name+' before export');e.setSoundfont(t.id,window.GrimslySoundfont.player(bank),t.soundfont.preset||0)}if(song)e.scheduleSong(data,.05,0,beats,0);else e.schedule(data,.05,0,beats,0);const b=await c.startRendering();download(encodeWav(b),song?'grimsly-song-region.wav':'grimsly-loop.wav');status(song?'Exported full song WAV':'Exported 2-bar WAV')}catch(err){status('Export failed: '+err.message)}}
function init(){basicEvents();pluginEvents();newTrackEvents();songEvents();fileVaultEvents();kitBuilderEvents();drumsEvents();beatGeneratorEvents();pianoEvents();bassEvents();sampleEvents();slicerEvents();mixer();paintRanges();setupRotaryControls();$('bpm').value=project.bpm;$('masterVol').value=project.master;$('masterVolOut').textContent=project.master+'%';$('positionDisplay').textContent='01 : 01';if($('masterDrive')){$('masterDrive').value=project.masterDrive||0;$('masterDriveOut').textContent=(project.masterDrive||0)+'%'}if(!window.Capacitor?.isNativePlatform?.()&&'serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});window.addEventListener('resize',()=>{drawWave();drawSlices();drawScope()});status('READY')}
async function bootstrap(){await restoreSnapshot();init();startAutosave()}
bootstrap().catch(e=>{console.error('Grimsly startup',e);init();startAutosave()});
})();
