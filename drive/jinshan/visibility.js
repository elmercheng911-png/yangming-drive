import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';

// The original triangle index remains untouched for physics. Only copy nearby
// and forward-facing tiles to the GPU. Keep a full circle for the rear mirror.
function tileIndex(geometry,size){
 const v=geometry.getAttribute('position').array,src=geometry.index.array;
 const tiles=new Map();
 // Count first so there is no second, boxed copy of the mountain mesh
 // at the peak of startup. The order within each tile is preserved.
 for(let pass=0;pass<2;pass++){
  if(pass)for(const cell of tiles.values())cell.indices=new src.constructor(cell.size);
  for(let k=0;k<src.length;k+=3){
   const a=src[k]*3,b=src[k+1]*3,c=src[k+2]*3;
   const i=Math.floor((v[a]+v[b]+v[c])/(size*3));
   const j=Math.floor((v[a+2]+v[b+2]+v[c+2])/(size*3));
   const key=i*65536+j;
   let t=tiles.get(key);
   if(!t){
    t={x:(i+.5)*size,z:(j+.5)*size,size:0,offset:0,indices:null};
    tiles.set(key,t);
   }
   if(!pass){t.size+=3;continue}
   t.indices[t.offset++]=src[k];t.indices[t.offset++]=src[k+1];t.indices[t.offset++]=src[k+2];
  }
 }
 const cells=Array.from(tiles.values());
 const capacity=src.length;
 // The phone only uploads a neighbourhood. Grow the GPU buffer on demand
 // if a particularly dense junction ever exceeds the initial reservation.
 let batch=new T.BufferAttribute(new src.constructor(mobile?Math.min(750000,src.length):src.length),1);
 geometry.setIndex(batch.setUsage(T.DynamicDrawUsage));
 return (x,z,u,v,reach)=>{
  let n=0;
  for(const t of cells){
   const dx=t.x-x,dz=t.z-z,d2=dx*dx+dz*dz;
   if(d2>(reach+size)**2)continue;
   if(d2>((mobile?105:540)+size)**2&&dx*u+dz*v<-size*1.5)continue;
   if(n+t.indices.length>batch.count){
    const larger=new T.BufferAttribute(new batch.array.constructor(Math.min(capacity,Math.max(batch.count*2,n+t.indices.length))),1);
    larger.array.set(batch.array);geometry.dispose();
    batch=larger.setUsage(T.DynamicDrawUsage);geometry.setIndex(batch);
   }
   batch.array.set(t.indices,n);n+=t.indices.length;
  }
  batch.clearUpdateRanges();batch.addUpdateRange(0,n);
  batch.needsUpdate=true;
  geometry.setDrawRange(0,n);
 };
}
export function visibility(g,world){
 const terrain=tileIndex(g.terrain,mobile?128:380);
 const road=tileIndex(world.road.geometry,128);
 const dir=new T.Vector3();
 let a=Infinity,b=Infinity,U=0,V=0,range=0;
 return (camera,env)=>{
  const {x,z}=camera.position;
  camera.getWorldDirection(dir);dir.y=0;dir.normalize();
  const reach=Math.max(650,Math.min(mobile?920:8400,env.visibility*1.25));
  if((x-a)**2+(z-b)**2<(mobile?36:64)**2&&dir.x*U+dir.z*V>.98&&Math.abs(range-reach)<250)return;
  a=x;b=z;U=dir.x;V=dir.z;range=reach;
  terrain(x,z,U,V,reach);
  road(x,z,U,V,Math.min(mobile?620:1500,reach));
 };
}
