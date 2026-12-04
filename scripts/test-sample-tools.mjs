import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {detect,guessKind,sampleCategory}=require('../www/sample-tools.js');
const sr=44100,duration=4,mono=new Float32Array(sr*duration);
for(let onset=0;onset<4;onset+=.5){let k=Math.round(onset*sr);for(let i=0;i<3500&&k+i<mono.length;i++)mono[k+i]+=.62*Math.exp(-i/770)*Math.sin(i*.19)}
const breakBuf={sampleRate:sr,numberOfChannels:1,length:mono.length,duration,getChannelData:()=>mono};
const cuts=detect(breakBuf,55,16);
assert(cuts.length>=6,'Expected hits on repeating break');
for(let i=1;i<8;i++)assert(cuts.some(t=>Math.abs(t-i*.5)<.025),`Missing transient at ${i*.5}s: ${cuts}`);
assert.equal(guessKind('MyKit/Loops/drum_180bpm.wav',breakBuf),'loop');
const shot=new Float32Array(sr*.6);for(let i=0;i<shot.length;i++)shot[i]=.6*Math.exp(-i/2200)*Math.sin(i*.18);
const one={sampleRate:sr,numberOfChannels:1,length:shot.length,duration:.6,getChannelData:()=>shot};
assert.equal(guessKind('Samples/Kicks/kick_01.wav',one),'oneshot');
assert.equal(sampleCategory('Samples/Kicks/kick_01.wav','oneshot'),'Kicks');
assert.equal(sampleCategory('Deep Jungle/Amen Break.wav','loop'),'Drum Loops');
assert(detect(one,55,16).length<=2);
console.log('Sample classification and transient slicer tests: OK');
