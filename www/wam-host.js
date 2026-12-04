'use strict';
/* Optional WAM 2 host. Requires HTTPS access to its SDK and to a user-approved plugin URL. */
(function(){
const SDK='https://www.webaudiomodules.com/sdk/2.0.0-alpha.6/src/initializeWamHost.js';
class Host {
 constructor(ctx){this.ctx=ctx;this.hostId='grimsly-'+Math.random().toString(36).slice(2);this.initialized=null}
 async init(){if(!this.initialized)this.initialized=(async()=>{if(!this.ctx.audioWorklet)throw Error('AudioWorklet unavailable');const {default:init}=await import(SDK);const result=await init(this.ctx,this.hostId);this.groupId=result[0]||this.hostId;return this.groupId})().catch(e=>{this.initialized=null;throw e});return this.initialized}
 async load(url){await this.init();const parsed=new URL(url,location.href);if(!['https:','http:'].includes(parsed.protocol))throw Error('WAM URL must be HTTP(S)');if(parsed.protocol==='http:'&&!['localhost','127.0.0.1'].includes(parsed.hostname))throw Error('Use HTTPS for external WAM plugins');const mod=await import(/* webpackIgnore: true */ parsed.href);const C=mod.default;
  if(typeof C!=='function'||!C.isWebAudioModuleConstructor)throw Error('URL is not a compatible WAM 2 module');
  const w=(typeof C.createInstance==='function')?await C.createInstance(this.groupId,this.ctx):new C(this.groupId,this.ctx);
  if(!w.audioNode&&typeof w.initialize==='function')await w.initialize({});if(!w.audioNode||typeof w.audioNode.connect!=='function')throw Error('WAM plugin did not expose audio node');return w
 }
}
window.GrimslyWAMHost=Host;
})();
