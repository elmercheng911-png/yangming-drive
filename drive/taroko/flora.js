import {attachTataka} from './floraTataka.js';
import {isCentral} from './floraCentral.js';
// Fallback is only used until a local canopy build exists.
export async function loadLiwu(g){
 try{
  const a=await fetch(new URL('./floraCHM.bin',import.meta.url));
  if(!a.ok)return;
  const [pack,{liwuForest,indexed}]=await Promise.all([a.arrayBuffer(),import('./floraModel.js')]);
  const base=indexed(pack);
  if(g.island){
   let pending;
   g.reliefCHM=base;
   await attachTataka(g,indexed);
   g.centralCanopy=()=>pending??=(async()=>{
    const r=await fetch(new URL('./floraCentral.bin',import.meta.url));
    if(!r.ok)throw Error('台8林冠 '+r.status);
    const fine=indexed(await r.arrayBuffer());
    g.reliefCHM=(x,z)=>{const h=fine(x,z);return h===255?base(x,z):h};
    g.centralRevision=1;
   })().catch(e=>console.warn('台8局部林冠不可用，保留既有高度圖',e));
   if(isCentral(g.current?.id))await g.centralCanopy()
  }
  g.liwuforest=liwuForest(pack,base);
 }catch(ex){console.warn('立霧溪林冠載入失敗，保留既有植被',ex)}
}
