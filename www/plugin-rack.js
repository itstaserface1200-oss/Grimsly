'use strict';
/* Grimsly built-in effects: self-contained Web Audio, usable offline and during WAV render. */
(function(){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));
const types={
 drive:{name:'DRIVE',amount:42,mix:45},
 delay:{name:'DELAY',amount:35,mix:30},
 chorus:{name:'CHORUS',amount:45,mix:35},
 reverb:{name:'REVERB',amount:40,mix:25},
 filter:{name:'FILTER',amount:50,mix:100}
};
function defaultSlot(type){const m=types[type]||types.drive;return {type,enabled:true,amount:m.amount,mix:m.mix,id:'fx'+Math.random().toString(36).slice(2,9)}}
function curve(amount){const a=1+clamp(amount,0,100)/6,n=2048,out=new Float32Array(n);for(let i=0;i<n;i++){const x=(i/(n-1))*2-1;out[i]=Math.tanh(x*a)/Math.tanh(a)}return out}
function impulse(ctx,amount){const seconds=.35+clamp(amount,0,100)*.023,n=Math.floor(ctx.sampleRate*seconds),b=ctx.createBuffer(2,n,ctx.sampleRate);let seed=49817;for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=((seed/4294967295)*2-1)*Math.pow(1-i/n,2.5)*.28}}return b}
function effect(ctx,slot){const input=ctx.createGain(),output=ctx.createGain(),nodes=[input,output],amount=clamp(slot.amount,0,100),mix=clamp(slot.mix,0,100)/100;
  if(slot.type==='filter'){const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=40+Math.pow(amount/100,2)*8000;f.Q.value=.75;input.connect(f);f.connect(output);nodes.push(f)}
  else {
    const dry=ctx.createGain(),wet=ctx.createGain();dry.gain.value=Math.cos(mix*Math.PI/2);wet.gain.value=Math.sin(mix*Math.PI/2);input.connect(dry);dry.connect(output);wet.connect(output);nodes.push(dry,wet);
    if(slot.type==='drive'){const sh=ctx.createWaveShaper();sh.curve=curve(amount);sh.oversample='2x';input.connect(sh);sh.connect(wet);nodes.push(sh)}
    if(slot.type==='delay'){const d=ctx.createDelay(2),fb=ctx.createGain();d.delayTime.value=.08+amount/100*.62;fb.gain.value=.16+amount/100*.56;input.connect(d);d.connect(wet);d.connect(fb);fb.connect(d);nodes.push(d,fb)}
    if(slot.type==='chorus'){const d=ctx.createDelay(.08),lfo=ctx.createOscillator(),depth=ctx.createGain();d.delayTime.value=.016;depth.gain.value=.001+amount/100*.007;lfo.frequency.value=.32+amount/100*1.5;lfo.connect(depth);depth.connect(d.delayTime);input.connect(d);d.connect(wet);lfo.start();nodes.push(d,lfo,depth)}
    if(slot.type==='reverb'){const reverb=ctx.createConvolver();reverb.buffer=impulse(ctx,amount);input.connect(reverb);reverb.connect(wet);nodes.push(reverb)}
  }
  return {input,output,stop(){for(const node of nodes){try{if(node instanceof OscillatorNode)node.stop()}catch{}try{node.disconnect()}catch{}}}};
}
window.GrimslyPluginRack={types,defaultSlot,effect};
})();
