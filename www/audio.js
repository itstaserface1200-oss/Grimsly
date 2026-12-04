'use strict';
(function(){
const T=2*Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const midiHz=m=>440*Math.pow(2,(m-69)/12);
const mixNames=['drums','bass','lead','pad','slices'];
class StudioAudio{
 constructor(ctx){
  this.ctx=ctx;this.master=ctx.createGain();this.master.gain.value=.72;
  this.masterDrive=ctx.createWaveShaper();this.masterDrive.curve=new Float32Array([-1,1]);this.masterDrive.oversample='2x';
  this.limiter=ctx.createDynamicsCompressor();this.limiter.threshold.value=-3;this.limiter.knee.value=2;this.limiter.ratio.value=15;this.limiter.attack.value=.003;this.limiter.release.value=.12;
  this.masterAnalyser=ctx.createAnalyser();this.masterAnalyser.fftSize=256;this.master.connect(this.masterDrive);this.masterDrive.connect(this.limiter);this.limiter.connect(this.masterAnalyser);this.masterAnalyser.connect(ctx.destination);
  this.buses={};this.wamInstruments={};this.wamEffects={};this.soundfontPlayers={};mixNames.forEach(name=>this.ensureBus(name));this.noiseBuffer=null
 }
 ensureBus(name){if(this.buses[name])return this.buses[name];const ctx=this.ctx,input=ctx.createGain(),filter=ctx.createBiquadFilter(),low=ctx.createBiquadFilter(),mid=ctx.createBiquadFilter(),high=ctx.createBiquadFilter(),comp=ctx.createDynamicsCompressor(),volume=ctx.createGain(),analyser=ctx.createAnalyser();analyser.fftSize=256;filter.type='lowpass';filter.frequency.value=20000;filter.Q.value=.7;low.type='lowshelf';low.frequency.value=180;mid.type='peaking';mid.frequency.value=1500;mid.Q.value=1;high.type='highshelf';high.frequency.value=6500;comp.threshold.value=-15;comp.ratio.value=2;comp.attack.value=.005;comp.release.value=.2;const rackInput=ctx.createGain(),rackOutput=ctx.createGain();input.connect(filter);filter.connect(low);low.connect(mid);mid.connect(high);high.connect(comp);comp.connect(rackInput);rackInput.connect(rackOutput);rackOutput.connect(volume);volume.connect(analyser);analyser.connect(this.master);return this.buses[name]={input,filter,low,mid,high,comp,rackInput,rackOutput,volume,analyser,rackUnits:[],fxSignature:''}}
 setMasterDrive(amt){const n=Math.max(0,Math.min(50,amt||0)),k=1+n/15,curve=new Float32Array(1024);for(let i=0;i<curve.length;i++){const x=2*i/(curve.length-1)-1;curve[i]=Math.tanh(x*k)/Math.tanh(k)}this.masterDrive.curve=curve}

 setTrack(name,p){let b=this.ensureBus(name);b.volume.gain.value=clamp((p.vol??80)/100,0,1);b.filter.type=p.filter||'lowpass';b.filter.frequency.value=clamp(p.cutoff??20000,50,20000);b.filter.Q.value=clamp(p.q??.7,.01,20);b.low.gain.value=p.low??0;b.mid.gain.value=p.mid??0;b.high.gain.value=p.high??0;b.comp.threshold.value=p.threshold??-15;b.comp.ratio.value=p.ratio??2}
 setFX(name,slots=[],external=null){
  external=external||this.wamEffects[name]||{};
  const bus=this.ensureBus(name),validated=Array.isArray(slots)?slots.slice(0,8):[];
  try{bus.rackInput.disconnect()}catch{}
  // Remove previous output connections from third-party effect nodes before rebuilding the chain.
  for(const node of Object.values(this.wamEffects[name]||{}))try{node.disconnect()}catch{}
  for(const u of bus.rackUnits||[])try{u.stop()}catch{}
  bus.rackUnits=[];let output=bus.rackInput;
  for(const slot of validated){if(!slot||slot.enabled===false)continue;
   if(slot.type==='wam'){
    const node=external[slot.id];if(node?.connect){output.connect(node);output=node;}continue;
   }
   if(!window.GrimslyPluginRack?.types[slot.type])continue;
   const u=window.GrimslyPluginRack.effect(this.ctx,slot);output.connect(u.input);output=u.output;bus.rackUnits.push(u);
  }
  output.connect(bus.rackOutput);
 }
 setWamFX(name,id,node){if(!this.wamEffects[name])this.wamEffects[name]={};if(node)this.wamEffects[name][id]=node;else delete this.wamEffects[name][id]}
 setWamInstrument(name,instance){if(instance){this.wamInstruments[name]=instance;instance.audioNode.connect(this.ensureBus(name).input)}else delete this.wamInstruments[name]}
 setSoundfont(name,player,program=0){if(player)this.soundfontPlayers[name]={player,program};else delete this.soundfontPlayers[name]}
 applyMix(mix){for(const name of Object.keys(mix).filter(k=>k!=='master')){this.setTrack(name,mix[name]||{});this.setFX(name,mix[name]?.fx||[])}this.master.gain.value=clamp((mix.master??72)/100,0,1)}
 noise(){if(this.noiseBuffer)return this.noiseBuffer;const b=this.ctx.createBuffer(1,this.ctx.sampleRate*2,this.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noiseBuffer=b;return b}
 chirp(when,freq=150,level=1,route='drums',variant='breaks'){const ctx=this.ctx,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(variant==='808drums'?110:variant==='909drums'?185:variant==='boom'?94:freq,when);o.frequency.exponentialRampToValueAtTime(variant==='boom'?55:variant==='909drums'?49:43,when+(variant==='808drums'?.23:.16));g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(level,when+.003);g.gain.exponentialRampToValueAtTime(.001,when+(variant==='808drums'?.65:variant==='boom'?.30:.5));o.connect(g);g.connect(this.ensureBus(route).input);o.start(when);o.stop(when+(variant==='808drums'?.67:variant==='boom'?.34:.52))}
 noiseHit(when,type,vel,route='drums',variant='breaks'){const ctx=this.ctx,src=ctx.createBufferSource(),flt=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=this.noise();src.loop=true;flt.type=type==='snare'?'highpass':type==='clap'?'bandpass':'highpass';flt.frequency.value=type==='snare'?(variant==='boom'?850:variant==='909drums'?1800:1100):type==='clap'?1800:(variant==='boom'?4300:7000);flt.Q.value=type==='clap'?.7:1;let length=type==='ohat'?.37:type==='hat'?.075:type==='snare'?(variant==='boom'?.22:variant==='909drums'?.11:.18):.14;g.gain.setValueAtTime(.0001,when);g.gain.linearRampToValueAtTime(vel*.35,when+.002);g.gain.exponentialRampToValueAtTime(.0001,when+length);src.connect(flt);flt.connect(g);g.connect(this.ensureBus(route).input);src.start(when);src.stop(when+length+.015);if(type==='snare'){let o=ctx.createOscillator(),v=ctx.createGain();o.type='triangle';o.frequency.value=175;v.gain.setValueAtTime(vel*.23,when);v.gain.exponentialRampToValueAtTime(.001,when+.095);o.connect(v);v.connect(this.ensureBus(route).input);o.start(when);o.stop(when+.1)}}
 drum(hit,when,samples,route='drums',variant='breaks',noteDuration){const s=samples?.[hit.track];const v=clamp((hit.vel||100)/127,.05,1);if(s?.buffer){return this.playDrumSample(s,when,this.ensureBus(route).input,v,noteDuration)}if(hit.track==='kick')this.chirp(when,150,v,route,variant);else if(['snare','hat','ohat','clap'].includes(hit.track))this.noiseHit(when,hit.track,v,route,variant)}
 playDrumSample(sample,when,out,velocity=1,noteDuration=.25){
  const ctx=this.ctx,buf=sample.buffer;if(!buf)return null;
  const p=sample.padShape||{};
  const start=Math.max(ctx.currentTime||0,when),rate=Math.pow(2,clamp(Number(p.pitch)||0,-24,24)/12),natural=buf.duration/rate;
  const gate=p.gate===true;
  const release=Math.max(.005,clamp(Number(p.release??10),0,1600)/1000);
  const attack=Math.max(.001,clamp(Number(p.attack)||0,0,500)/1000);
  const decay=clamp(Number(p.decay)||0,0,1200)/1000;
  const sustain=clamp(Number(p.sustain??100),0,100)/100;
  const level=clamp(velocity,0,1)*clamp(Number(p.gain??100),0,200)/100;
  // A one-shot uses the full WAV; NOTE GATE instead starts release at MIDI note-off.
  const noteOff=gate?Math.max(.015,noteDuration||.25):natural;
  const audibleEnd=Math.max(.008,Math.min(natural,gate?noteOff+release:natural));
  const end=start+audibleEnd;
  const releaseStart=start+Math.max(0,Math.min(audibleEnd-.004,gate?noteOff:audibleEnd-release));
  const a=Math.min(attack,Math.max(.001,(releaseStart-start)*.65));
  const decayEnd=Math.min(releaseStart,start+a+decay);
  const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buf;src.playbackRate.value=rate;
  // Zero or near-zero release still has a safety fade to avoid edge clicks.
  const amp=gain.gain;amp.setValueAtTime(0,start);amp.linearRampToValueAtTime(level,start+a);
  if(decayEnd>start+a+.0001)amp.linearRampToValueAtTime(level*sustain,decayEnd);
  if(releaseStart>decayEnd+.0001)amp.setValueAtTime(level*sustain,releaseStart);
  if(releaseStart<=start+a)amp.setValueAtTime(level,releaseStart);
  amp.linearRampToValueAtTime(0,end);
  const cutoff=clamp(Number(p.cutoff??20000),80,20000);
  if(cutoff<19980){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cutoff;f.Q.value=.7;src.connect(f);f.connect(gain)}else src.connect(gain);
  gain.connect(out);src.start(start);src.stop(end+.006);
  return src;
 }
 playBuffer(buf,when,dest,offset=0,duration=buf.duration,level=1,fadeIn=.006,fadeOut=.006){const ctx=this.ctx,src=ctx.createBufferSource(),g=ctx.createGain(),dur=clamp(duration,.001,buf.duration-offset);src.buffer=buf;const safeWhen=Math.max(0,when),fade=Math.min(fadeIn,dur/4),tail=Math.min(fadeOut,dur/4);g.gain.setValueAtTime(.0001,safeWhen);g.gain.linearRampToValueAtTime(level,safeWhen+fade);g.gain.setValueAtTime(level,safeWhen+Math.max(fade,dur-tail));g.gain.linearRampToValueAtTime(.0001,safeWhen+dur);src.connect(g);g.connect(dest);src.start(safeWhen,Math.max(0,offset),dur);src.stop(safeWhen+dur+.005);return src}
 synth(note,when,duration,track,bass,sound=null){const ctx=this.ctx,out=this.ensureBus(track)?.input;if(!out)return;
 const wam=this.wamInstruments[track];if(wam?.audioNode?.scheduleEvents){const pitch=Math.max(0,Math.min(127,Math.round(note.pitch))),vel=Math.max(1,Math.min(127,Math.round(note.vel||100)));wam.audioNode.scheduleEvents({type:'wam-midi',time:when,data:{bytes:new Uint8Array([0x90,pitch,vel])}},{type:'wam-midi',time:when+Math.max(.04,duration),data:{bytes:new Uint8Array([0x80,pitch,0])}});return []}
 const sf=this.soundfontPlayers[track];if(sf?.player){sf.player.play(ctx,out,note,when,duration,sf.program);return []}
if((sound?.family==='bass'||track==='bass'||!!sound?.customSound)&&window.GrimslyBass?.play)return window.GrimslyBass.play(ctx,out,note,when,duration,bass,sound?.bassSample);
const m=note.pitch,vel=clamp((note.vel||100)/127,.05,1);const instrument=sound?.family||track,patch=sound?.preset||'',isBass=instrument==='bass'||track==='bass'||!!sound?.customSound,isPad=patch==='atmos'||patch==='choir'||track==='pad';
 // GRIM BASS: pitch imported one-shots/multisamples straight from the piano roll.
 // Sample playback, oscillator layers and effects all route through the same channel bus.
 let synthBlend=1;
 const bassSample=isBass?sound?.bassSample:null;
 if(bassSample?.buffer){
  const wet=clamp((bass.sampleMix??100)/100,0,1),buf=bassSample.buffer;
  if(wet>0){
   const src=ctx.createBufferSource(),sg=ctx.createGain(),d=Math.max(.035,duration);
   src.buffer=buf;src.playbackRate.value=clamp(Math.pow(2,(m-(bass.sampleRoot??48))/12),.125,8);
   src.loop=!!bass.sampleLoop && buf.duration>.025;
   const end=when+d;
   sg.gain.setValueAtTime(.0001,when);
   sg.gain.linearRampToValueAtTime(vel*wet*.85,when+.004);
   sg.gain.setValueAtTime(vel*wet*.85,Math.max(when+.004,end-.015));
   sg.gain.linearRampToValueAtTime(.0001,end);
   src.connect(sg);sg.connect(out);src.start(when);src.stop(end+.008);
   if(wet>=.999)return [src];
  }
  synthBlend=1-wet;
 }
 let g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(isBass?clamp(bass.cutoff||2300,80,16000):isPad?2400:patch==='acidlead'?1000:4400,when);f.Q.value=isBass?bass.resonance||1:patch==='acidlead'?7:1;let att=isBass?(bass.attack||6)/1000:isPad?.08:.012,rel=isBass?(bass.release||200)/1000:isPad?.4:.14;att=Math.min(att,duration*.5);g.gain.setValueAtTime(.0001,when);g.gain.linearRampToValueAtTime(vel*(isBass?.18:instrument==='orchestra'?.16:.19),when+Math.max(att,.002));g.gain.setValueAtTime(vel*(isBass?.18:instrument==='orchestra'?.16:.19),when+Math.max(att,duration));g.gain.exponentialRampToValueAtTime(.0001,when+duration+rel);let output=g;
 if(isBass&&(bass.drive||0)>0){const shape=ctx.createWaveShaper(),amount=clamp(bass.drive,0,100),curve=new Float32Array(2048),k=1+amount/9;for(let j=0;j<curve.length;j++){const x=2*j/(curve.length-1)-1;curve[j]=Math.tanh(k*x)/Math.tanh(k)}shape.curve=curve;shape.oversample='2x';f.connect(shape);shape.connect(g)}else f.connect(g);
 if(isBass&&(bass.bite||0)>0){
  const bite=ctx.createWaveShaper(),tone=ctx.createBiquadFilter(),curve=new Float32Array(2048),k=1+clamp(bass.bite,0,100)/7;
  for(let i=0;i<curve.length;i++){const x=i*2/(curve.length-1)-1;curve[i]=Math.tanh(k*x)/Math.tanh(k)}
  bite.curve=curve;bite.oversample='2x';tone.type='peaking';tone.frequency.value=180+clamp(bass.formant??40,0,100)*19;
  tone.Q.value=clamp(2+(bass.formant??40)/25,2,8);tone.gain.value=clamp(bass.bite*.18,0,18);
  output.connect(bite);bite.connect(tone);output=tone;
 }
 if(synthBlend!==1){const trim=ctx.createGain();trim.gain.value=synthBlend;output.connect(trim);trim.connect(out)}else output.connect(out);
 if(isBass&&(bass.subBoost||0)>0){
  const sub=ctx.createOscillator(),subGain=ctx.createGain();sub.type='sine';sub.frequency.value=midiHz(m-12);
  const amount=clamp(bass.subBoost,0,100)/100*vel*.14*synthBlend;
  subGain.gain.setValueAtTime(.0001,when);subGain.gain.linearRampToValueAtTime(Math.max(.0001,amount),when+.008);
  subGain.gain.setValueAtTime(Math.max(.0001,amount),when+Math.max(.01,duration));
  subGain.gain.exponentialRampToValueAtTime(.0001,when+duration+Math.max(.04,(bass.release||160)/1000));
  sub.connect(subGain);subGain.connect(out);sub.start(when);sub.stop(when+duration+Math.max(.04,(bass.release||160)/1000)+.02);
 }
 if(isBass&&bass.wobbleRate>0&&bass.wobbleDepth>0){const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.type='sine';lfo.frequency.value=1/(bass.wobbleRate*60/(bass.bpm||174));depth.gain.value=(bass.cutoff||2300)*clamp(bass.wobbleDepth/100,0,.9);lfo.connect(depth);depth.connect(f.frequency);lfo.start(when);lfo.stop(when+duration+rel+.015)}let oscs=[];let specs=isBass?[[bass.wave1||'sawtooth',bass.level1??60,0,0],[bass.wave2||'sawtooth',bass.level2??48,bass.detune||12,0],[bass.wave3||'sine',bass.level3??80,0,-12]]:
 patch==='supersaw'?[['sawtooth',60,-10,0],['sawtooth',60,11,0],['sawtooth',38,0,0]]:
 patch==='pluck'?[['square',65,0,0],['triangle',30,5,0]]:
 patch==='fmkeys'||patch==='glass'?[['sine',85,0,0],['triangle',30,0,12]]:
 patch==='acidlead'?[['sawtooth',80,0,0],['square',18,0,0]]:
 patch==='chords'?[['sawtooth',55,-6,0],['square',35,7,0]]:
 patch==='atmos'||patch==='choir'?[['triangle',65,-5,0],['sawtooth',33,6,0],['sine',32,0,-12]]:
 patch==='strings'?[['sawtooth',62,-7,0],['sawtooth',58,7,0],['triangle',36,0,12]]:
 patch==='brass'?[['sawtooth',65,0,0],['square',26,0,0]]:
 patch==='flute'?[['sine',82,0,0],['triangle',22,0,12]]:
 patch==='pizz'?[['triangle',75,0,0],['sine',35,0,12]]:
 patch==='timpani'?[['sine',90,0,-12],['triangle',26,0,0]]:
 patch==='arp'?[['square',68,0,0],['sawtooth',33,8,0]]:[['triangle',75,0,0],['sine',40,4,12]];
 if(patch==='pluck'||patch==='pizz'||patch==='timpani') {g.gain.setTargetAtTime(.0001,when+.04,.11);rel=.08}
specs.forEach(([wave,amp,detune,oct])=>{if(amp<=0)return;const o=ctx.createOscillator(),v=ctx.createGain();o.type=wave;o.frequency.value=midiHz(m+oct);o.detune.value=detune;v.gain.value=amp/125;if(isBass&&bass.fm>0&&oscs.length===0){const mod=ctx.createOscillator(),depth=ctx.createGain();mod.frequency.value=midiHz(m)*1.91;depth.gain.value=midiHz(m)*clamp(bass.fm/100,0,1.3);mod.connect(depth);depth.connect(o.frequency);mod.start(when);mod.stop(when+duration+rel+.015)}o.connect(v);v.connect(f);o.start(when);o.stop(when+duration+rel+.015);oscs.push(o)});return oscs}
 slice(note,when,sample,slices,route='slices'){if(!sample?.buffer||!slices||slices.length<2)return;const i=Math.round(note.pitch-48);if(i<0||i>=slices.length-1)return;const start=slices[i],dur=slices[i+1]-start;if(dur>.003)this.playBuffer(sample.buffer,when,this.ensureBus(route).input,start,dur,clamp((note.vel||100)/127,.1,1),.001,.004)}
 schedule(data,when,fromBeat,toBeat,beatOrigin){const bp=60/data.bpm,loop=8,kit=data.padSamples||{},tracks=data.arrangement?.tracks||[];
  const work=tracks.length?tracks:mixNames.map(id=>({id,family:id==='drums'?'drums':id==='bass'?'bass':id==='slices'?'sampler':'synth',pattern:id==='drums'?data.drums:data.notes[id]||[],sound:data.bass,preset:id}));
  const minCycle=Math.floor(fromBeat/loop),maxCycle=Math.floor((toBeat-.000001)/loop);
  for(let cycle=minCycle;cycle<=maxCycle;cycle++){const offset=cycle*loop;
   for(const tr of work)for(const ev of tr.pattern||[]){let t=offset+ev.time;if(tr.family==='drums')t+=(data.swing/100)*((Math.round(ev.time*4)%2)?.13:0);if(t<fromBeat||t>=toBeat)continue;
    const at=when+(t-beatOrigin)*bp;
    if(tr.family==='drums')this.drum(ev,at,data.padSamplesByTrack?.[tr.id]||kit,tr.id,tr.preset,(ev.length||.25)*bp);
    else if(tr.family==='sampler')this.slice(ev,at,data.sliceSample,data.slices,tr.id);
    else this.synth(ev,at,ev.length*bp,tr.id,{...(tr.sound||data.bass),bpm:data.bpm},{family:tr.family,preset:tr.preset,customSound:!!tr.customSound,bassSample:data.bassSamplesByTrack?.[tr.id]});
   }
  }
 }
 scheduleSong(data,when,fromBeat,toBeat,beatOrigin){
  const a=data.arrangement;if(!a?.clips)return;
  const tracks=a.tracks||[],hasEvents=tr=>Array.isArray(tr.events)&&tr.events.length>0;
  const audibleEnd=Math.max(1,...tracks.flatMap(tr=>(a.clips[tr.id]||[]).filter(hasEvents).map(c=>Math.min(a.bars,c.start+c.length))));
  const startBar=a.loop?.enabled?Math.max(0,Math.min(a.bars-1,a.loop.start)):0;
  const endBar=a.loop?.enabled?Math.max(startBar+1,Math.min(a.bars,a.loop.end)):audibleEnd;
  const loopBeats=Math.max(4,(endBar-startBar)*4),bp=60/data.bpm;
  const firstCycle=Math.floor(fromBeat/loopBeats),lastCycle=Math.floor((toBeat-.000001)/loopBeats);
  for(let cycle=firstCycle;cycle<=lastCycle;cycle++){
   const cycleStart=cycle*loopBeats;
   for(const tr of tracks){const id=tr.id;this.ensureBus(id);
    for(const clip of a.clips[id]||[]){if(!hasEvents(clip))continue;
     const relativeStart=(clip.start-startBar)*4,relativeEnd=(clip.start+clip.length-startBar)*4;
     if(relativeEnd<=0||relativeStart>=loopBeats)continue;
     const repeats=Math.ceil(clip.length/2);
     for(let k=0;k<repeats;k++)for(const ev of clip.events){
      const local=k*8+ev.time;if(local<0||local>=clip.length*4)continue;
      let beat=relativeStart+local;
      if(tr.family==='drums')beat+=(data.swing/100)*((Math.round(ev.time*4)%2)?.13:0);
      if(beat<0||beat>=loopBeats)continue;
      const time=cycleStart+beat;
      if(time<fromBeat||time>=toBeat)continue;
      const at=when+(time-beatOrigin)*bp;
      if(tr.family==='drums')this.drum(ev,at,data.padSamplesByTrack?.[id]||data.padSamples||{},id,tr.preset,(ev.length||.25)*bp);
      else if(tr.family==='sampler')this.slice(ev,at,data.sliceSample,data.slices,id);
      else this.synth(ev,at,Math.max(.035,Math.min(ev.length||.25,relativeEnd-beat,loopBeats-beat))*bp,id,{...(tr.sound||data.bass),bpm:data.bpm},{family:tr.family,preset:tr.preset,customSound:!!tr.customSound,bassSample:data.bassSamplesByTrack?.[tr.id]});
     }
    }
   }
  }
 }

 click(when){let o=this.ctx.createOscillator(),g=this.ctx.createGain();o.frequency.value=960;g.gain.setValueAtTime(.1,when);g.gain.exponentialRampToValueAtTime(.001,when+.035);o.connect(g);g.connect(this.master);o.start(when);o.stop(when+.04)}
}
function encodeWav(buffer){const nch=buffer.numberOfChannels,len=buffer.length,bytes=44+len*nch*2,ab=new ArrayBuffer(bytes),v=new DataView(ab);let p=0;function str(s){for(let c of s)v.setUint8(p++,c.charCodeAt(0))}function n16(a){v.setUint16(p,a,true);p+=2}function n32(a){v.setUint32(p,a,true);p+=4}str('RIFF');n32(bytes-8);str('WAVEfmt ');n32(16);n16(1);n16(nch);n32(buffer.sampleRate);n32(buffer.sampleRate*nch*2);n16(nch*2);n16(16);str('data');n32(len*nch*2);for(let i=0;i<len;i++)for(let c=0;c<nch;c++){let s=clamp(buffer.getChannelData(c)[i],-1,1);v.setInt16(p,s<0?s*32768:s*32767,true);p+=2}return new Blob([ab],{type:'audio/wav'})}
window.StudioAudio={StudioAudio,encodeWav,midiHz,mixNames,clamp};
})();
