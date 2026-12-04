'use strict';
/* GRIMSLY sample classification + transient slicer. Works without network or libraries. */
(function(scope){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const loopWords=/(?:^|[\s_\-/])(?:loops?|breaks?|breakbeats?|riffs?|grooves?|patterns?|phrases?|beats?|drumloops?|drum[-_ ]?loops?)(?:$|[\s_\-/\.])|(?:\b\d{2,3}\s*[-_ ]?bpm\b)/i;
 const hitWords=/(?:one[-_ ]?shots?|single[-_ ]?hits?|kicks?|snares?|hi[-_ ]?hats?|claps?|toms?|cymbals?|percussion|rims?|stabs?|impacts?)/i;
 function sampleCategory(name,kind){
  const n=String(name||'').toLowerCase();
  if(kind==='loop'){
   if(/break|jungle|amen|tramen|drum|kick|snare|hat|perc|rhythm|boom.?bap/.test(n))return'Drum Loops';
   if(/bass|reese|sub|808|acid/.test(n))return'Bass Loops';
   if(/voice|vocal|sing|choir/.test(n))return'Vocal Loops';
   if(/synth|riff|guitar|keys|melody|piano|chord|pad|string/.test(n))return'Melodic Loops';
   return'Other Loops';
  }
  if(/kick|bass.?drum|(?:^|[\\/_ -])bd[\\/_ -]/.test(n))return'Kicks';
  if(/snare|snr|rimshot/.test(n))return'Snares';
  if(/hi.?hat|hihat|hat|(?:^|[\\/_ -])hh[\\/_ -]/.test(n))return'Hats';
  if(/clap|snap/.test(n))return'Claps';
  if(/cymbal|ride|crash|splash|shaker/.test(n))return'Cymbals';
  if(/tom[ _-]|tom\d/.test(n))return'Toms';
  if(/conga|bongo|perc|cowbell|tambour|woodblock|clave/.test(n))return'Percussion';
  if(/bass|reese|sub|808/.test(n))return'Bass';
  if(/fx|sweep|noise|rise|impact|downlift/.test(n))return'FX';
  return'Other';
 }
 // Multi-band energy novelty: catches kicks and quieter hats without assuming the grid.
 function onsetCandidates(buffer){
  if(!buffer||!buffer.numberOfChannels||!buffer.sampleRate)return [];
  const rate=buffer.sampleRate, length=buffer.length,channels=[];
  for(let c=0;c<Math.min(2,buffer.numberOfChannels);c++)channels.push(buffer.getChannelData(c));
  const hop=Math.max(64,Math.round(rate*.0025)), count=Math.floor(length/hop);
  if(count<4)return [];
  const rms=new Float32Array(count),hi=new Float32Array(count),low=new Float32Array(count);
  let hp=0, lp=0,prev=0;
  for(let i=0;i<count;i++){
   let power=0,highPower=0,lowPower=0;
   const end=Math.min(length,(i+1)*hop);
   for(let j=i*hop;j<end;j++){
    let v=0;for(const ch of channels)v+=ch[j];v/=channels.length;
    // First differences emphasize high-frequency hit attacks; smooth bass energy separately.
    const delta=v-prev;prev=v;
    lp+=.036*(v-lp);hp=delta;
    power+=v*v;highPower+=hp*hp;lowPower+=lp*lp;
   }
   const norm=1/Math.max(1,end-i*hop);
   rms[i]=Math.sqrt(power*norm);hi[i]=Math.sqrt(highPower*norm);low[i]=Math.sqrt(lowPower*norm);
  }
  const raw=[];
  for(let i=4;i<count-2;i++){
   const last=Math.max(.00012,(rms[i-4]+rms[i-3]+rms[i-2]) /3);
   const rise=Math.max(0,rms[i]-last);
   const h=Math.max(0,hi[i]-(hi[i-4]+hi[i-3]+hi[i-2])/3);
   const l=Math.max(0,low[i]-(low[i-4]+low[i-3]+low[i-2])/3);
   // Relative novelty plus a loudness floor: reject pure silence/compression hiss.
   let score=(rise+.65*h+.6*l) / (last+.006);
   if(rms[i]<.004 && rise<.004)score=0;
   raw.push({frame:i,score,energy:rms[i],rise});
  }
  // Local-maximum suppression eliminates transient double triggers.
  const peak=[];
  const radius=4;
  for(let i=radius;i<raw.length-radius;i++){
   const p=raw[i];if(p.score<.13)continue;
   let strong=true;
   for(let k=i-radius;k<=i+radius;k++)if(k!==i&&raw[k].score>p.score){strong=false;break}
   if(strong)peak.push({time:p.frame*hop/rate,score:p.score,energy:p.energy});
  }
  return peak;
 }
 function guessKind(name,buffer){
  const n=String(name||'');
  if(loopWords.test(n))return'loop';
  if(hitWords.test(n)&&!/(?:groove|sequence|pattern)/i.test(n)&&buffer?.duration<=3.5)return'oneshot';
  const duration=buffer?.duration||0;
  if(duration<1.15)return'oneshot';
  const starts=onsetCandidates(buffer).filter(x=>x.score>.42&&x.time>.055);
  let separated=0,prior=-1;
  for(const x of starts){if(x.time-prior>.12){prior=x.time;separated++}}
  if(separated>=3 && duration>=1.3)return'loop';
  if(duration>=3.2&&separated>=2&&!hitWords.test(n))return'loop';
  if(duration>=6.5&&separated>=2)return'loop';
  return'oneshot';
 }
 function snapZero(buffer,time,rangeMs=2){
  const rate=buffer.sampleRate,center=clamp(Math.round(time*rate),0,buffer.length-1),radius=Math.round(rate*rangeMs/1000);
  const arr=buffer.getChannelData(0);let best=center,value=Infinity;
  // Look slightly behind the attack, avoiding a late cut that chops off its punch.
  for(let i=Math.max(0,center-radius);i<=Math.min(buffer.length-2,center+Math.round(radius*.35));i++){
   const crossing=arr[i]===0 || arr[i]*arr[i+1]<=0;
   if(!crossing)continue;
   const score=Math.abs(i-center)+(Math.abs(arr[i])+Math.abs(arr[i+1]))*rate*.001;
   if(score<value){value=score;best=i}
  }
  return best/rate;
 }
 function detect(buffer,sensitivity=55,maxSlices=16){
  if(!buffer?.duration)return[];
  const max=Math.max(2,Math.min(24,Math.floor(maxSlices)));
  const sensitivityValue=clamp(Number(sensitivity)||55,10,95);
  const minGap=.042, threshold=5.4-(sensitivityValue/100)*5.4;
  const ranked=onsetCandidates(buffer).filter(p=>p.time>.036&&p.time<buffer.duration-.018&&p.score>=threshold).sort((a,b)=>b.score-a.score);
  const chosen=[];
  for(const p of ranked){if(chosen.some(t=>Math.abs(t.time-p.time)<minGap))continue;chosen.push(p);if(chosen.length>=max-1)break}
  return chosen.map(p=>snapZero(buffer,p.time-.0015,1.3)).filter(t=>t>.015&&t<buffer.duration-.018).sort((a,b)=>a-b);
 }
 const api={sampleCategory,guessKind,onsetCandidates,detect,snapZero};
 if(typeof module==='object'&&module.exports)module.exports=api;
 scope.GrimslySampleTools=api;
})(typeof window!=='undefined'?window:globalThis);
