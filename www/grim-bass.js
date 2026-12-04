'use strict';
// GRIM BASS: Grimsly's original, self-contained low-frequency instrument.
// No remote plugin or desktop VST required. Web Audio now, native DSP port later.
(function(){
 const TAU=Math.PI*2;
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(x))?Number(x):min));
 const hz=m=>440*Math.pow(2,(m-69)/12);
 const softCurve=(depth,size=2048)=>{
  const curve=new Float32Array(size),k=1+depth/9,denom=Math.tanh(k);
  for(let i=0;i<size;i++){const x=i/(size-1)*2-1;curve[i]=Math.tanh(k*x)/denom}
  return curve;
 };
 function play(ctx,out,note,when,duration,patch={},sample=null){
  const pitch=clamp(note.pitch,0,127),vel=clamp((note.vel||100)/127,.01,1);
  const start=Math.max(ctx.currentTime||0,when),len=Math.max(.035,duration||.2);
  const off=start+len,release=clamp(patch.release??220,20,2500)/1000;
  const attack=Math.min(clamp(patch.attack??3,0,1000)/1000,len/3);
  const sources=[],wet=sample?.buffer?clamp(patch.sampleMix??100,0,100)/100:0;
  const synthMix=1-wet;
  // Any imported WAV becomes a playable instrument across piano-roll pitches.
  if(wet>0){
   const src=ctx.createBufferSource(),gain=ctx.createGain();
   src.buffer=sample.buffer;src.loop=!!patch.sampleLoop&&src.buffer.duration>.025;
   src.playbackRate.value=clamp(Math.pow(2,(pitch-clamp(patch.sampleRoot??48,24,84))/12),.125,8);
   const peak=.82*wet*vel;
   gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(peak,start+.004);
   gain.gain.setValueAtTime(peak,Math.max(start+.004,off-.012));
   gain.gain.linearRampToValueAtTime(.0001,off);
   src.connect(gain);gain.connect(out);src.start(start);src.stop(off+.008);sources.push(src);
  }
  if(synthMix<.001)return sources;
  const filter=ctx.createBiquadFilter(),envelope=ctx.createGain();
  filter.type='lowpass';
  const cutoff=clamp(patch.cutoff??1800,60,12000);
  filter.frequency.setValueAtTime(cutoff,start);
  filter.Q.value=clamp(patch.resonance??2,0.1,18);
  const amp=vel*.20*synthMix;
  envelope.gain.setValueAtTime(.0001,start);
  envelope.gain.linearRampToValueAtTime(amp,start+Math.max(.002,attack));
  envelope.gain.setValueAtTime(amp,off);
  envelope.gain.exponentialRampToValueAtTime(.0001,off+release);
  let current=filter;
  const drive=clamp(patch.drive??25,0,100);
  if(drive>0){const sat=ctx.createWaveShaper();sat.curve=softCurve(drive);sat.oversample='2x';current.connect(sat);current=sat}
  const bite=clamp(patch.bite??0,0,100),formant=clamp(patch.formant??40,0,100);
  if(bite>0){
   const shaper=ctx.createWaveShaper(),tone=ctx.createBiquadFilter();
   shaper.curve=softCurve(bite);shaper.oversample='2x';
   tone.type='peaking';tone.frequency.value=180+19*formant;
   tone.Q.value=2+formant/25;tone.gain.value=bite*.18;
   current.connect(shaper);shaper.connect(tone);current=tone;
  }
  current.connect(envelope);envelope.connect(out);
  // Stereo width stays in upper oscillators; a separate clean sub avoids muddy distorted lows.
  const oscillators=[
   [patch.wave1||'sawtooth',clamp(patch.level1??65,0,100),0,0],
   [patch.wave2||'sawtooth',clamp(patch.level2??55,0,100),clamp(patch.detune??12,0,35),0],
   [patch.wave3||'sine',clamp(patch.level3??70,0,100),0,-12],
  ];
  const end=off+release+.02;
  let main=null;
  for(const [wave,level,cents,octave] of oscillators){
   if(level<.5)continue;
   const osc=ctx.createOscillator(),trim=ctx.createGain();osc.type=wave;
   osc.frequency.setValueAtTime(hz(pitch+octave),start);osc.detune.value=cents;
   trim.gain.value=level/125;
   osc.connect(trim);trim.connect(filter);osc.start(start);osc.stop(end);
   sources.push(osc);if(!main)main=osc;
  }
  const fm=clamp(patch.fm??0,0,100);
  if(main&&fm>0){
   const mod=ctx.createOscillator(),amount=ctx.createGain();mod.type='sine';
   mod.frequency.value=hz(pitch)*1.91;amount.gain.value=hz(pitch)*fm/85;
   mod.connect(amount);amount.connect(main.frequency);mod.start(start);mod.stop(end);sources.push(mod);
  }
  const sub=clamp(patch.subBoost??0,0,100);
  if(sub>0){
   const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';
   osc.frequency.value=hz(pitch-12);const vol=sub/100*vel*.15*synthMix;
   gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(Math.max(.0001,vol),start+.008);
   gain.gain.setValueAtTime(Math.max(.0001,vol),off);
   gain.gain.exponentialRampToValueAtTime(.0001,off+release);
   osc.connect(gain);gain.connect(out);osc.start(start);osc.stop(end);sources.push(osc);
  }
  const wobbleRate=clamp(patch.wobbleRate??0,0,8),wobbleDepth=clamp(patch.wobbleDepth??0,0,100);
  if(wobbleRate>0&&wobbleDepth>0){
   const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.type='sine';
   lfo.frequency.value=clamp((patch.bpm??174)/60/wobbleRate,.1,30);
   depth.gain.value=cutoff*wobbleDepth/100*.8;
   lfo.connect(depth);depth.connect(filter.frequency);lfo.start(start);lfo.stop(end);sources.push(lfo);
  }
  return sources;
 }
 window.GrimslyBass={play,version:'1.0',name:'GRIM BASS'};
})();
