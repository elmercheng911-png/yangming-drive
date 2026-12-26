// Crown height estimates from Meta + WRI CHM v2, CC BY 4.0.
// 2016 Vantor imagery. Numerical height field only. Local 5 m grid in TWD97.
const {floor,min,max}=Math;
const root=new URL('./island/loopCanopy/',document.baseURI);
const cached=new Map(),waiting=new Map();
let index;
const key=(i,j)=>i*65536+j;
async function readPack(k,count){
 const resp=await fetch(new URL(k+'.bin',root));
 if(!resp.ok)throw Error('環島林冠 '+k+' '+resp.status);
 const buf=await resp.arrayBuffer();
 if(buf.byteLength!==count*1032)throw Error('環島林冠尺寸 '+k);
 const view=new DataView(buf),cells=new Map();
 for(let p=0;p<buf.byteLength;p+=1032){
  const i=view.getInt32(p,true),j=view.getInt32(p+4,true);
  cells.set(key(i,j),new Uint8Array(buf,p+8,1024));
 }
 return cells;
}
async function pack(k,n){
 let r=cached.get(k);
 if(!r){
  if(!waiting.has(k))waiting.set(k,readPack(k,n));
  try{r=await waiting.get(k)}finally{waiting.delete(k)}
 }
 cached.delete(k);cached.set(k,r);
 while(cached.size>18)cached.delete(cached.keys().next().value);
 return r
}
export const isLoop=id=>/^is-(?:east|suao|suhua|cliff|valley|old9|nanhui|south|west|taipei)_/.test(id);
export async function loadLoop(g,x,z){
 // Prime neighbouring packs before crossing a 2.56 km terrain boundary.
 index??=fetch(new URL('index.json',root)).then(r=>r.json());
 const manifest=await index,requests=[];
 for(let i=floor((x-3584)/10240);i<=floor((x+3584)/10240);i++)
 for(let j=floor((z-3584)/10240);j<=floor((z+3584)/10240);j++){
  const k=i+'_'+j;
  if(manifest[k])requests.push(pack(k,manifest[k]));
 }
 const fields=new Map();
 for(const m of await Promise.all(requests))for(const [id,data]of m)fields.set(id,data);
 // Never sample the route card outside the field or on a different road.
 const stats=g.loopStats={packs:requests.length,blocks:fields.size};
 function sample(x,z){
  const i=floor(x/160),j=floor(z/160),block=fields.get(key(i,j));
  if(!block)return -1;
  const v=block[floor((z-j*160)/5)*32+floor((x-i*160)/5)];
  return v>55?-1:v
 }
 return {sample,stats};
}

