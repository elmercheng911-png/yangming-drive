// Original island edges. The last 2.263 km to the transfer stop are part of
// the preceding stored edge and are travelled against its order.
import {southWorks} from './yushanData.js';
import * as T from '../vendor/three.module.min.js';
export const lastYushan='is-n18_1820_2995';
export const yushanRange=(r,i=0)=>!!southWorks[r?.id]&&(r.id!==lastYushan||i>=4183);
export const yushanGate=(r,i,d)=>r.id==='is-n21_3190_4765'&&d===-1&&i>=6877&&i<6880||r.id===lastYushan&&d===-1&&(i>=4189&&i<4193||i>=4197&&i<4201);
export function yushanSpan(r,i){
 if(!yushanRange(r,i))return null;
 const A=southWorks[r.id].ways;
 let a=0,b=A.length;
 while(a<b){const m=(a+b)>>1;if(A[m].end<=i)a=m+1;else b=m}
 return A[a]?.start<=i?A[a]:null
}
export function activeYushan(g,x,z){
 const r=g.current;
 if(r?.id!==lastYushan)return yushanRange(r);
 const h=g.near(x,z,90);
 return !!h&&yushanRange(h.road,h.i)
}
let field;
export function yushanExposure(){
 return field??=(async()=>{
  const req=await fetch(new URL('./yushanSky.bin',import.meta.url));
  if(!req.ok)throw Error('塔塔加地形光照 '+req.status);
  const bytes=new Uint8Array(await req.arrayBuffer());
  if(bytes.length!==600*1100*4)throw Error('塔塔加地形光照長度');
  const t=new T.DataTexture(bytes,600,1100);
  t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
 })()
}
