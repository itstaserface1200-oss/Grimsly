/* Grimsly v0.3: offline, prompt-guided groove engine (not a trained AI model).
   Pure functions so patterns can be tested without a browser or audio hardware. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.GrooveGenerator=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const choose=(list,rng)=>list[Math.floor(rng()*list.length)];
 function seeded(seed){let v=(Number(seed)>>>0)||0x1234abcd;return function(){v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296;};}
 function analyze(text){
   const p=String(text||'').toLowerCase().replace(/\s+/g,' ').trim();
   const jungle=/\bjungle|amen|ragga|old.?skool breaks?/.test(p);
   const dnb=/\bd\s*&\s*b\b|drum\s*(and|&)\s*bass|drum.?n.?bass|\bdnb\b|liquid|neurofunk/.test(p);
   const trap=/\btrap\b|triplet trap|808 trap/.test(p);
   const half=/half.?time|half.?step/.test(p);
   const boom=/boom.?bap|old.?school hip.?hop|golden.?era|dusty|lo.?fi|jazzy hip.?hop/.test(p);
   const drill=/\bdrill\b/.test(p);
   const hip=/hip.?hop|rap beat|\b90s\b|boom.?bap/.test(p);
   const style=jungle?'jungle':drill?'drill':trap?'trap':half?'halftime':boom?'boom-bap':dnb?'dnb':hip?'hip-hop':'dnb';
   const tempoMatch=p.match(/\b(\d{2,3})\s*(?:bpm|beats\s*per\s*minute)\b/);
   const defaultBpm={dnb:174,jungle:170,'boom-bap':92,'hip-hop':94,trap:140,drill:142,halftime:85};
   const bpm=tempoMatch?clamp(+tempoMatch[1],60,200):defaultBpm[style];
   const minimal=/minimal|simple|sparse|spacey|stripped|laid.?back|less busy/.test(p);
   const busy=/busy|complex|frenetic|fast.?paced|frantic|intricate|chaotic|lots of|dense|rolling/.test(p);
   const density=minimal?.44:busy?.88:.65;
   const swing=/\bswing|shuffle|wonky|laid.?back|off.?beat|\bgroove\b/.test(p)?30:/straight|tight|quantized/.test(p)?0:style==='boom-bap'?24:8;
   const humanize=/human|organic|loose|sloppy|dusty|live|wonky/.test(p)?.75:/tight|robotic|precise|quantized/.test(p)?.02:.23;
   const ghost=/ghost|funky|busy|jungle|breakbeat|syncopat/.test(p);
   const fill=/\bno (?:fill|fills)\b|without (?:a )?fill/.test(p)?false:/fill|build.?up|end of|turnaround|drum roll/.test(p);
   const roll=/roll|stutter|rapid|fast hats|double.?time|triplet/.test(p);
   const triplet=/triplet|three.?note/.test(p);
   const hard=/hard|punchy|aggressive|heavy|dirty|crunchy|slamming/.test(p);
   const soft=/soft|smooth|mellow|chill|jazzy|liquid|gentle/.test(p);
   const hats=!/no (?:hi.?hats?|hats?|cymbals?)|without (?:hi.?hats?|hats?)/.test(p);
   const kick=!/no (?:kick|bass drum)|without (?:a )?kick/.test(p);
   const snare=!/no (?:snare|backbeat)|without (?:a )?snare/.test(p);
   return {style,bpm,density,swing,humanize,ghost,fill,roll,triplet,hard,soft,hats,kick,snare,description:p};
 }
 function generateDrums(m,seed,options={}){
  const rng=seeded(seed),hits=[],density=m.density;
  const locks=new Set(options.lockedTracks||[]);
  const add=(track,time,vel=95,prob=1,loose=1)=>{
    if(locks.has(track)||rng()>prob)return;
    const jitter=(rng()-.5)*.066*m.humanize*loose;
    let t=clamp(time+jitter,0,7.985);
    if(hits.some(h=>h.track===track&&Math.abs(h.time-t)<.024))return;
    vel=clamp(Math.round(vel+(rng()-.5)*(m.humanize*22+8)+(m.hard?7:0)-(m.soft?9:0)),15,127);
    hits.push({track,time:Number(t.toFixed(4)),vel});
  };
  const addKick=(...a)=>{if(m.kick)add('kick',...a)};
  const addSnare=(...a)=>{if(m.snare)add('snare',...a)};
  const hatProb=m.roll?.93:m.density>.8?.9:m.density<.5?.57:.78;
  const perBar=(bar)=>{
    if(m.style==='trap'||m.style==='drill'){
      addKick(bar+0,115);addKick(bar+.75,95,.35+density*.24);addKick(bar+1.5,110,.54);
      addKick(bar+2.5,95,.35+density*.35);addKick(bar+3.75,86,.2+density*.32);
      addSnare(bar+2,116);addSnare(bar+3,80,.25);
      if(m.ghost)addSnare(bar+1.75,37,.35);
    } else if(m.style==='halftime'){
      addKick(bar+0,116);addKick(bar+1.5,101,.58);addKick(bar+2.75,108,.55);addSnare(bar+2,115);
      addKick(bar+3.5,89,.3);
    } else if(m.style==='boom-bap'||m.style==='hip-hop'){
      addKick(bar,116);addKick(bar+1.5,100,.35+density*.33);addKick(bar+2.5,102,.42);addKick(bar+3.5,87,.23+density*.27);
      addSnare(bar+1,115);addSnare(bar+3,114);
      if(m.ghost){addSnare(bar+.75,43,.36);addSnare(bar+2.75,40,.48)}
    }else if(m.style==='jungle'){
      addKick(bar,117);addKick(bar+.75,96,.58);addKick(bar+2.5,112,.75);addKick(bar+3.5,85,.42);
      addSnare(bar+1,120);addSnare(bar+3,116);addSnare(bar+1.75,52,.6);addSnare(bar+2.75,55,.6);addSnare(bar+3.75,48,.4);
      add('clap',bar+3,65,.34);
    }else{
      addKick(bar,117);addKick(bar+2.5,105,.67);addKick(bar+3.5,94,.36+density*.23);
      addKick(bar+.75,91,.32);addSnare(bar+1,118);addSnare(bar+3,116);
      if(m.ghost){addSnare(bar+.75,41,.48);addSnare(bar+2.75,44,.55);addSnare(bar+3.75,39,.3)}
    }
    if(m.hats){
      let step=m.roll?.25:.5;
      if(m.triplet)step=1/3;
      for(let t=0;t<4-.01;t+=step){const accent=Math.abs(t-Math.round(t))<.04;add('hat',bar+t,accent?76:51,hatProb,1);
        if(m.roll&&!m.triplet&&rng()<.20*density){add('hat',bar+t+step/2,38,.9,.6)}
      }
      if(m.style==='jungle'||m.style==='dnb'||m.style==='trap'){
        add('ohat',bar+3.5,66,.43);
        add('clap',bar+1,50,.18);
      }
    }
  };
  perBar(0);perBar(4);
  if(m.fill){
    addSnare(7,75);addSnare(7.25,75);addSnare(7.5,85);addSnare(7.75,103);
    if(m.hats){for(let t=7;t<8;t+=.125)add('hat',t,45+(t>=7.5?20:0),.8,.3)}
  }
  if(/four.?on.?the.?floor|four to the floor/.test(m.description)){
    for(let b=0;b<8;b++)addKick(b,118);
  }
  return hits.sort((a,b)=>a.time-b.time||a.track.localeCompare(b.track));
 }
 function generateSlices(m,count,seed){
   count=clamp(Math.floor(count),0,24);if(!count)return [];
   const rng=seeded(seed);let notes=[],step=m.roll?.25:.5;
   for(let time=0,idx=0;time<7.999;time+=step,idx++){
     if(rng()<(m.density<.5?.23:.09))continue;
     let source=(idx%count);
     if(rng()<.30)source=(source+choose([1,2,3,-1,-2],rng)+count*4)%count;
     if(m.fill&&time>=7)source=(count-1-Math.floor((8-time)/step))%count;
     source=(source+count)%count;
     let jitter=(rng()-.5)*.055*m.humanize;
     notes.push({time:Number(clamp(time+jitter,0,7.98).toFixed(4)),pitch:48+source,length:step*.91,vel:Math.round(68+rng()*48)});
   }
   return notes;
 }
 function matchSampleBanks(samples,seed){
   const rng=seeded(seed);const used={};
   const rules={kick:/\b(kick|bass ?drum|bassdrum|bd|808kick|kik)\b/,snare:/\b(snare|snr|sn|rimshot|rim)\b/,hat:/\b(closed ?hat|closed ?hihat|hihat|hi ?hat|hh|chh|closedhh)\b/,ohat:/\b(open ?hat|open ?hihat|openhh|ohh|ohat)\b/,clap:/\b(clap|handclap)\b/};
   for(const [track,rx] of Object.entries(rules)){
     let pool=samples.filter(s=>{
       const name=s.name.replace(/\.[^.]+$/,'').toLowerCase().replace(/[_\-.]/g,' ').replace(/([a-z])([0-9])/g,'$1 $2');
       if(track==='hat'&&/\b(open|ohh|ohat)\b/.test(name))return false;
       return rx.test(name);
     });
     if(pool.length)used[track]=choose(pool,rng).id;
   }
   return used;
 }
 return {analyze,generateDrums,generateSlices,matchSampleBanks,seeded};
});
