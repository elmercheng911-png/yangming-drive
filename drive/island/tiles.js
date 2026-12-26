// MOI 2026 20m Taiwan DTM, EPSG:3826. See README.md and tiles/index.json.
// Inputs: local X east / Z south in metres relative to E323000 N2776000.
// Read all tiles intersecting a radius before building a terrain section.
export async function loadDEM(base=new URL('./tiles/',import.meta.url),capacity=80){
 const dir=new URL(base,import.meta.url);
 if(!(capacity>=1))throw RangeError('DEM capacity');
 const fetchFile=async name=>{
  const res=await fetch(new URL(name,dir));
  if(!res.ok)throw Error('DEM '+name+' '+res.status);
  return res;
 };
 const meta=await (await fetchFile('index.json')).json();
 const {step,tile,samples,missing,scale,bins}=meta;
 if(meta.epsg!==3826||meta.type!=='int16le'||tile!==(samples-1)*step)throw Error('Unsupported DEM');
 const cache=new Map(),loading=new Map();
 const key=(x,z)=>Math.floor(x/tile)+'_'+Math.floor(z/tile);
 const little=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
 async function read(k){
  if(!(k in bins))return;
  if(cache.has(k)){
   const a=cache.get(k);cache.delete(k);cache.set(k,a);return a;
  }
  if(loading.has(k))return loading.get(k);
  const pending=(async ()=>{
   const buf=await (await fetchFile(k+'.bin')).arrayBuffer();
   if(buf.byteLength!==samples*samples*2)throw Error('DEM tile length '+k);
   const values=new Int16Array(buf);
   if(!little){
    const view=new DataView(buf);
    for(let i=0;i<values.length;i++)values[i]=view.getInt16(i*2,true);
   }
   cache.set(k,values);
   while(cache.size>capacity)cache.delete(cache.keys().next().value);
   return values;
  })();
  loading.set(k,pending);
  try{return await pending}finally{loading.delete(k)}
 }
 async function prefetch(x,z,r=1500){
  if(![x,z,r].every(Number.isFinite)||r<0)throw RangeError('DEM coordinates');
  const keys=[];
  for(let j=Math.floor((z-r)/tile);j<=Math.floor((z+r)/tile);j++)
   for(let i=Math.floor((x-r)/tile);i<=Math.floor((x+r)/tile);i++){
    const k=i+'_'+j;if(k in bins)keys.push(k);
   }
  if(keys.length>capacity)throw RangeError('DEM tile count exceeds cache capacity');
  await Promise.all(keys.map(read));
 }
 function height(x,z,fallback=0){
  const h=cache.get(key(x,z));if(!h)return fallback;
  const u=(x-tile*Math.floor(x/tile))/step,v=(z-tile*Math.floor(z/tile))/step;
  const i=Math.min(samples-2,Math.floor(u)),j=Math.min(samples-2,Math.floor(v));
  const ix=i+j*samples,a=u-i,b=v-j;
  const nw=h[ix],ne=h[ix+1],sw=h[ix+samples],se=h[ix+samples+1];
  const A=nw===missing?0:(1-a)*(1-b),B=ne===missing?0:a*(1-b),
        C=sw===missing?0:(1-a)*b,D=se===missing?0:a*b,total=A+B+C+D;
  return total>1e-10?scale*(nw*A+ne*B+sw*C+se*D)/total:fallback;
 }
 return {meta,prefetch,height,ready(x,z){const k=key(x,z);return !(k in bins)||cache.has(k)}};
}
