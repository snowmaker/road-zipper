import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const stage=process.argv.includes('--stage');
registerHooks({
 resolve(specifier, context, resolve) {
   if(stage) {
      if(specifier==='./vehicles.js'||specifier==='./bridge/pavement.js')
         return {shortCircuit:true,url:new URL('../../web/js/'+specifier.slice(2),import.meta.url).href};
      const path=specifier.split('/').at(-1);
      if(path.endsWith('.js') && (path.startsWith('truck')||path==='road.js'||path==='drive.js')) {
         const file=new URL('stage/'+path,import.meta.url);
         const href=existsSync(file)?file.href:new URL('../../web/js/'+path,import.meta.url).href;
         return {shortCircuit:true,url:href};
      }
   }
   if(specifier==='three') return {shortCircuit:true,url:new URL('../../web/vendor/three.module.min.js',import.meta.url).href};
   if(specifier.startsWith('three/addons/')) return {shortCircuit:true,url:new URL('../../web/vendor/'+specifier.slice(6),import.meta.url).href};
   return resolve(specifier,context);
 }
});
const context = new Proxy({measureText:t=>({width:t.length*40}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}})}, {get(o,k){return o[k] || (()=>{});}});
globalThis.document = {createElement(){return {getContext(){return context;}}}};
