// Fallback is only used until a local canopy build exists.
export async function loadLiwu(g){
 try{
  const a=await fetch(new URL('./floraCHM.bin',import.meta.url));
  if(!a.ok)return;
  const [pack,{liwuForest}]=await Promise.all([a.arrayBuffer(),import('./floraModel.js')]);
  g.liwuforest=liwuForest(pack);
 }catch(ex){console.warn('立霧溪林冠載入失敗，保留既有植被',ex)}
}
