'use strict';
/* Small, offline SF2 (PCM) instrument reader/player. Not SF3 or full SoundFont modulator support. */
(function(){
function parse(arrayBuffer){
 if(!(arrayBuffer instanceof ArrayBuffer)||arrayBuffer.byteLength<100)throw Error('Invalid SF2 file');
 const dv=new DataView(arrayBuffer),len=dv.byteLength,ascii=(p,n)=>{let s='';for(let i=0;i<n&&p+i<len;i++){const c=dv.getUint8(p+i);if(c===0)break;s+=String.fromCharCode(c)}return s.trim()},u16=p=>dv.getUint16(p,true),s16=p=>dv.getInt16(p,true),u32=p=>dv.getUint32(p,true);
 if(ascii(0,4)!=='RIFF'||ascii(8,4)!=='sfbk')throw Error('Expected an uncompressed .sf2 SoundFont');
 const chunks={};
 function walk(from,to,kind){for(let p=from;p+8<=to;){const tag=ascii(p,4),n=u32(p+4),start=p+8,end=start+n;if(end>len||end>to)throw Error('Damaged SF2 chunk');if(tag==='LIST'&&n>=4){const subtype=ascii(start,4);walk(start+4,end,subtype)}else if(kind==='pdta'||kind==='sdta'){chunks[tag]={offset:start,len:n}}p=end+(n%2)}}
 walk(12,len,'');
 for(const tag of ['phdr','pbag','pgen','inst','ibag','igen','shdr','smpl'])if(!chunks[tag])throw Error('SoundFont missing '+tag);
 function table(tag,width,make){const {offset,len:n}=chunks[tag];if(n%width)throw Error('Invalid '+tag);return Array.from({length:n/width},(_,i)=>make(offset+i*width))}
 const presets=table('phdr',38,p=>({name:ascii(p,20),program:u16(p+20),bank:u16(p+22),bag:u16(p+24)}));
 const pbag=table('pbag',4,p=>({gen:u16(p)}));
 const pgen=table('pgen',4,p=>({op:u16(p),raw:u16(p+2),signed:s16(p+2)}));
 const inst=table('inst',22,p=>({name:ascii(p,20),bag:u16(p+20)}));
 const ibag=table('ibag',4,p=>({gen:u16(p)}));
 const igen=table('igen',4,p=>({op:u16(p),raw:u16(p+2),signed:s16(p+2)}));
 const shdr=table('shdr',46,p=>({name:ascii(p,20),start:u32(p+20),end:u32(p+24),loopStart:u32(p+28),loopEnd:u32(p+32),rate:u32(p+36),root:dv.getUint8(p+40),correction:dv.getInt8(p+41),link:u16(p+42),type:u16(p+44)}));
 const sampleData=chunks.smpl;
 function zoneData(begin,end,bags,gens){const out=[];for(let i=begin;i<end;i++){const obj={};for(let j=bags[i]?.gen??0;j<(bags[i+1]?.gen??gens.length);j++){const g=gens[j];if(!g)continue;if(g.op===43||g.op===44)obj[g.op]=[g.raw&255,(g.raw>>8)&255];else obj[g.op]=g.signed;if([41,53,54,58].includes(g.op))obj[g.op]=g.raw}out.push(obj)}return out}
 function intersect(ranges){return [Math.max(0,...ranges.map(r=>r?.[0]??0)),Math.min(127,...ranges.map(r=>r?.[1]??127))]}
 function regionSet(index){const p=presets[index],next=presets[index+1];if(!p||!next)return[];const pzones=zoneData(p.bag,next.bag,pbag,pgen),globalPreset=pzones.find(z=>z[41]==null)||{},out=[];
 for(const pz of pzones){if(pz[41]==null)continue;const ins=inst[pz[41]],ni=inst[pz[41]+1];if(!ins||!ni)continue;const izones=zoneData(ins.bag,ni.bag,ibag,igen),globalInstrument=izones.find(z=>z[53]==null)||{};
 for(const iz of izones){if(iz[53]==null||!shdr[iz[53]])continue;const s=shdr[iz[53]],key=intersect([globalPreset[43],pz[43],globalInstrument[43],iz[43]]),vel=intersect([globalPreset[44],pz[44],globalInstrument[44],iz[44]]);if(key[0]>key[1]||vel[0]>vel[1])continue;
 const sum=k=>[globalPreset,pz,globalInstrument,iz].reduce((v,z)=>v+(z[k]||0),0);
 const root=[iz,globalInstrument,pz,globalPreset].find(z=>z[58]!=null)?.[58]??s.root;
 out.push({sample:iz[53],key,vel,root,coarse:sum(51),fine:sum(52)+s.correction,attenuation:Math.max(0,sum(48)),loop:(iz[54]??globalInstrument[54]??0)&1,attack:sum(34),release:sum(38)});
 if(out.length>2048)throw Error('Excessive SF2 zones');}
 }
 return out}
 const regions=presets.slice(0,-1).map((p,i)=>regionSet(i));
 return {name:presets[0]?.name||'SF2',presets:presets.slice(0,-1).map((p,i)=>({name:p.name,bank:p.bank,program:p.program,index:i})),regions,shdr,arrayBuffer,pcmOffset:sampleData.offset,pcmLength:sampleData.len/2,cache:new Map(),version:1};
}
function playable(bank,id,ctx){const header=bank.shdr[id];if(!header||header.rate<4000||header.end<=header.start||header.end>bank.pcmLength)return null;const key=id+':'+ctx.sampleRate;if(bank.cache.has(key))return bank.cache.get(key);
 const n=header.end-header.start;if(n>ctx.sampleRate*90)return null;
 const src=new Int16Array(bank.arrayBuffer,bank.pcmOffset+header.start*2,n),b=ctx.createBuffer(1,n,header.rate),f=b.getChannelData(0);
 for(let i=0;i<n;i++)f[i]=src[i]/32768;bank.cache.set(key,b);return b}
function play(bank,ctx,dest,note,when,duration,program=0){const regions=bank.regions[program]||[],pitch=Math.max(0,Math.min(127,Math.round(note.pitch))),vel=Math.max(1,Math.min(127,Math.round(note.vel||100)));let used=0;
 for(const z of regions){if(pitch<z.key[0]||pitch>z.key[1]||vel<z.vel[0]||vel>z.vel[1])continue;const b=playable(bank,z.sample,ctx);if(!b)continue;const sh=bank.shdr[z.sample],source=ctx.createBufferSource(),volume=ctx.createGain();source.buffer=b;source.playbackRate.value=Math.pow(2,(pitch-z.root+z.coarse+(z.fine/100))/12);const max=Math.min(8,Math.max(.1,duration)),release=.12;
 const a=when,peak=.4*(vel/127)*Math.pow(10,-z.attenuation/200);volume.gain.setValueAtTime(.0001,a);volume.gain.linearRampToValueAtTime(peak,a+.008);volume.gain.setValueAtTime(peak,a+max);volume.gain.exponentialRampToValueAtTime(.0001,a+max+release);
 if(z.loop&&sh.loopEnd>sh.loopStart&&sh.loopEnd<=sh.end){source.loop=true;source.loopStart=(sh.loopStart-sh.start)/sh.rate;source.loopEnd=(sh.loopEnd-sh.start)/sh.rate}
 source.connect(volume);volume.connect(dest);source.start(when);source.stop(when+max+release+.01);used++;if(used===4)break
 }return used}
window.GrimslySoundfont={parse,play,player(bank){return{play:(ctx,dest,note,when,duration,program)=>play(bank,ctx,dest,note,when,duration,program)}}};
})();
