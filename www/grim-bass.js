'use strict';
/* GRIM BASS 2.3 — original synthesizer, 303-inspired ACID mode.
   Per-note accent and pitch slide, independent amplifier / filter ADSR,
   two tempo-synchronised LFOs, 3 VCOs + separate unprocessed sub.
   Web Audio implementation; this is not a TB-303 hardware emulation. */
(function(){
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,Number.isFinite(+x)?+x:a));
 const freq=m=>440*Math.pow(2,(m-69)/12);
 const curves=new Map(),lastPitch=new WeakMap();
 function shape(power){
  const amount=Math.round(clamp(power,0,100));if(curves.has(amount))return curves.get(amount);
  const k=.6+amount*.115,n=4096,c=new Float32Array(n),t=Math.tanh(k);
  for(let i=0;i<n;i++)c[i]=Math.tanh((2*i/(n-1)-1)*k)/t;
  curves.set(amount,c);return c;
 }
 function paramADSR(param,at,peak,A,D,S,noteOff,R){
  const len=Math.max(.003,noteOff-at),a=Math.min(Math.max(.002,A),len*.8);
  const d=Math.min(D,Math.max(0,len-a)),s=clamp(S,0,1),hold=at+a+d;
  param.setValueAtTime(.00001,at);param.linearRampToValueAtTime(Math.max(.00001,peak),at+a);
  if(d>.001)param.linearRampToValueAtTime(Math.max(.00001,peak*s),hold);
  else if(s<1)param.linearRampToValueAtTime(Math.max(.00001,peak*s),Math.min(noteOff,hold+.002));
  if(noteOff>hold+.001)param.setValueAtTime(Math.max(.00001,peak*s),noteOff);
  param.exponentialRampToValueAtTime(.00001,noteOff+Math.max(.008,R));
 }
 function filterADSR(param,at,base,depth,A,D,S,off,R,nyquist){
  const len=Math.max(.003,off-at),a=Math.min(Math.max(.002,A),len*.8);
  const d=Math.min(D,Math.max(0,len-a));
  const bound=x=>clamp(x,35,nyquist);
  const peak=bound(base+depth),hold=bound(base+depth*clamp(S,0,1));
  param.setValueAtTime(bound(base),at);param.exponentialRampToValueAtTime(peak,at+a);
  if(d>.001)param.exponentialRampToValueAtTime(hold,at+a+d);
  else if(S<1)param.exponentialRampToValueAtTime(hold,Math.min(off,at+a+.002));
  if(off>at+a+d+.001)param.setValueAtTime(hold,off);
  param.exponentialRampToValueAtTime(bound(base),off+Math.max(.01,R));
 }
 function oscillator(ctx,wave,pitch,when,stop,cents=0,glide=null){
  const o=ctx.createOscillator();o.type=['sawtooth','square','triangle','sine'].includes(wave)?wave:'sawtooth';
  const target=freq(pitch);
  if(glide){o.frequency.setValueAtTime(freq(glide.from),when);o.frequency.exponentialRampToValueAtTime(target,when+glide.duration)}
  else o.frequency.setValueAtTime(target,when);
  o.detune.setValueAtTime(cents,when);o.start(when);o.stop(stop);return o;
 }
 function lfoFrequency(p,bpm){
  const division=String(p.division||'free'),beat=60/clamp(bpm,20,400);
  const seconds={'1/16':beat/4,'1/8':beat/2,'1/4':beat,'1/2':beat*2,'1 BAR':beat*4,'2 BARS':beat*8,'1/8T':beat/3}[division];
  return clamp(seconds?1/seconds:p.rate,.05,40);
 }
 function addLfo(ctx,sources,patch,id,start,end,bpm,filter,oscs,outputGain,cutoff){
  const depth=clamp(patch['lfo'+id+'Depth']??(id===1?patch.wobbleDepth:0)??0,0,100)/100;
  if(depth<.001)return;
  const shapeName=patch['lfo'+id+'Wave']||'sine',target=patch['lfo'+id+'Target']||'filter';
  if(target==='off')return;
  const l=oscillator(ctx,shapeName,69,start,end); // oscillator frequency is overwritten with LFO frequency below
  l.frequency.setValueAtTime(lfoFrequency({division:patch['lfo'+id+'Division']??(id===1?({'.25':'1/16','.5':'1/8','1':'1/4','2':'1/2','4':'1 BAR'}[String(patch.wobbleRate)]):null),rate:patch['lfo'+id+'Rate']??2},bpm),start);
  const scale=ctx.createGain();sources.push(l);l.connect(scale);
  if(target==='filter'){
   scale.gain.value=Math.min(cutoff*.65,2500)*depth;
   scale.connect(filter.frequency);
  }else if(target==='pitch'){
   scale.gain.value=depth*120;
   for(const o of oscs)scale.connect(o.detune);
  }else if(target==='amp'){
   // Tremolo never crosses below zero; the modulation is truly per note.
   scale.gain.value=depth*.46;
   scale.connect(outputGain.gain);
  }
 }
 function play(ctx,out,note,when,duration,patch={},sample=null){
  const pitch=clamp(note.pitch,0,127),velocity=clamp((note.vel??100)/127,.01,1);
  const start=Math.max(ctx.currentTime||0,when),length=Math.max(.035,duration||.25),off=start+length;
  const isAcid=!!patch.acidMode,accent=(note.accent===true||note.accent===1||velocity>.94)?clamp(patch.accentAmount??55,0,100)/100:0;
  const ampA=clamp(patch.ampAttack??patch.attack??4,0,3000)/1000;
  const ampD=clamp(patch.ampDecay??170,0,3000)/1000;
  const ampS=clamp(patch.ampSustain??(isAcid?15:85),0,100)/100;
  const ampR=clamp(patch.ampRelease??patch.release??210,5,5000)/1000;
  const filterA=clamp(patch.filterAttack??0,0,3000)/1000;
  const filterD=clamp(patch.filterDecay??(isAcid?230:350),0,3000)/1000;
  const filterS=clamp(patch.filterSustain??(isAcid?0:25),0,100)/100;
  const filterR=clamp(patch.filterRelease??(isAcid?90:250),5,5000)/1000;
  const stop=off+Math.max(ampR,filterR)+.055;
  const sources=[],wet=sample?.buffer?clamp(patch.sampleMix??35,0,100)/100:0,synthMix=1-wet;
  const bright=clamp(patch.cutoff??1800,55,12000),q=clamp(patch.resonance??2,.3,18),nyquist=ctx.sampleRate*.44;
  const glideMs=clamp(patch.glideTime??90,5,650)/1000;
  const old=lastPitch.get(out),slide=(note.slide===true||note.slide===1||!!patch.glideAlways)&&old&&start>=old.time-.00001&&start-old.end<.5;
  const glide=slide?{from:old.pitch,duration:Math.min(glideMs,length*.8)}:null;
  if(!old||start>=old.time)lastPitch.set(out,{pitch,time:start,end:off});
  const accentedVolume=velocity*(1+accent*.38);
  if(wet>.001){
   const src=ctx.createBufferSource(),v=ctx.createGain();src.buffer=sample.buffer;
   src.loop=!!patch.sampleLoop&&src.buffer.duration>.07;
   const root=clamp(patch.sampleRoot??48,24,84),rate=Math.pow(2,(pitch-root)/12);
   src.playbackRate.setValueAtTime(clamp(rate,.125,8),start);
   paramADSR(v.gain,start,wet*.43*accentedVolume,ampA,ampD,ampS,off,ampR);
   src.connect(v);v.connect(out);src.start(start);src.stop(stop);sources.push(src);
  }
  if(synthMix<.001)return sources;
  // Midrange: oscillator bank -> HP -> resonant LP -> harmonic distortion -> formant -> amplitude.
  const input=ctx.createGain(),highpass=ctx.createBiquadFilter(),filter=ctx.createBiquadFilter();
  highpass.type='highpass';highpass.frequency.value=isAcid?38:clamp(freq(pitch)*.70,65,140);highpass.Q.value=.52;
  filter.type='lowpass';filter.Q.value=q;
  const envDepth=clamp(patch.filterEnvAmount??(isAcid?75:47),0,100)/100;
  const envSpan=(Math.min(8500,bright*6)-bright)*envDepth*(1+accent*.85);
  filterADSR(filter.frequency,start,bright*(1+accent*.22),envSpan,filterA,filterD,filterS,off,filterR,nyquist);
  input.connect(highpass);highpass.connect(filter);
  const gain=ctx.createGain(),outputGain=ctx.createGain();
  paramADSR(gain.gain,start,accentedVolume*synthMix*(isAcid?.20:.18),ampA,ampD,ampS,off,ampR);
  outputGain.gain.value=1-Math.min(1,([1,2].reduce((n,id)=>n+((patch['lfo'+id+'Target']||'filter')==='amp'?clamp(patch['lfo'+id+'Depth']??0,0,100)/100:0),0)))*.46;
  const dry=ctx.createGain();dry.gain.value=.20;
  filter.connect(dry);dry.connect(gain);
  const pre=ctx.createGain();pre.gain.value=1+clamp(patch.drive??35,0,100)*.055;
  const sat=ctx.createWaveShaper();sat.curve=shape(patch.drive??35);sat.oversample='4x';
  filter.connect(pre);pre.connect(sat);
  const tone=ctx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=Math.min(nyquist,6500+bright*.3);sat.connect(tone);
  const vowel=clamp(patch.formant??35,0,100)/100;
  const f1=ctx.createBiquadFilter(),f2=ctx.createBiquadFilter();
  f1.type=f2.type='peaking';f1.Q.value=1.1+vowel*1.2;f2.Q.value=.8+vowel*.95;
  f1.gain.value=vowel*8;f2.gain.value=vowel*7;
  f1.frequency.value=250+vowel*570;f2.frequency.value=1600-vowel*900;
  tone.connect(f1);f1.connect(f2);
  const bite=clamp(patch.bite??25,0,100);
  if(bite>.1){const sh=ctx.createWaveShaper(),comp=ctx.createGain();sh.curve=shape(bite);sh.oversample='2x';comp.gain.value=.52;f2.connect(sh);sh.connect(comp);comp.connect(gain)}
  else f2.connect(gain);
  gain.connect(outputGain);outputGain.connect(out);
  const detune=clamp(patch.detune??12,0,35),punch=clamp(patch.punch??0,0,100),waves=[
   [patch.wave1||'sawtooth',clamp(patch.level1??70,0,100),0,0],
   [patch.wave2||'sawtooth',clamp(patch.level2??52,0,100),detune,0],
   [patch.wave3||'triangle',clamp(patch.level3??25,0,100),-detune*.5,-12]
  ];
  const chosen=isAcid?[waves[0]]:waves,total=chosen.reduce((s,x)=>s+x[1],0)||100;
  const oscs=[];
  for(const [wave,level,cents,octave] of chosen){
   if(level<=0)continue;
   const osc=oscillator(ctx,wave,pitch+octave,start,stop,cents,glide&&{from:glide.from+octave,duration:glide.duration});
   const trim=ctx.createGain();trim.gain.value=level/total;osc.connect(trim);trim.connect(input);
   oscs.push(osc);sources.push(osc);
   if(punch>0&&!glide){const at=freq(pitch+octave);osc.frequency.setValueAtTime(at*(1+punch*.0018),start);osc.frequency.exponentialRampToValueAtTime(at,start+.025+punch*.0007)}
  }
  const carrier=oscs[0],fm=clamp(patch.fm??0,0,100);
  if(carrier&&fm>0&&!isAcid){
   const mod=oscillator(ctx,'sine',pitch,start,stop),depth=ctx.createGain(),rate=clamp(patch.fmRatio??1.997,.5,8);
   mod.frequency.value=freq(pitch)*rate;
   depth.gain.setValueAtTime(freq(pitch)*fm/110,start);
   depth.gain.exponentialRampToValueAtTime(Math.max(.01,freq(pitch)*fm/750),Math.min(off,start+.30));
   mod.connect(depth);depth.connect(carrier.frequency);sources.push(mod);
  }
  // Two independent tempo-synced LFOs: filter, pitch and amplitude destinations.
  const lfoPatch=patch;
  for(const id of [1,2])addLfo(ctx,sources,lfoPatch,id,start,stop,patch.bpm??174,filter,oscs,outputGain,bright);
  // The sub oscillator remains completely free of distortion, formants, filtering and LFOs.
  const sub=clamp(patch.subBoost??(isAcid?0:60),0,100)/100;
  if(sub>.001){const spitch=pitch>=52?pitch-12:pitch,subOsc=oscillator(ctx,'sine',spitch,start,stop,0,glide&&{from:glide.from+(pitch>=52?-12:0),duration:glide.duration});
   const subGain=ctx.createGain();paramADSR(subGain.gain,start,accentedVolume*synthMix*sub*.20,ampA,ampD,ampS,off,ampR);
   subOsc.connect(subGain);subGain.connect(out);sources.push(subOsc);
  }
  return sources;
 }
 window.GrimslyBass={play,version:'2.3',name:'GRIM BASS'};
})();
