// Classes are PHOTO2 cover patches, not a census of individual plants.
// Both the rendered cards and their wind displacement stay outside the road.
import * as T from 'three';
import {random,foliageTexture,leavesMaterial,clump,tuft,patch,canopyShade} from '../flora.js';

function decode(buffer){
 const tiles=new Map(),data=new DataView(buffer);
 for(let p=0;p<data.byteLength;){
  const x=data.getInt16(p,true),z=data.getInt16(p+2,true);
  p+=4;
  const cells=new Uint8Array(1024);
  for(let i=0;i<1024;){
   const length=data.getUint8(p++)+1;
   cells.fill(data.getUint8(p++),i,i+length);
   i+=length;
  }
  tiles.set(x+z*4096,cells);
 }
 return (x,z)=>{
  const tile=tiles.get((x>>5)+(z>>5)*4096);
  return tile?tile[(x&31)+(z&31)*32]:0;
 };
}

// Limit the horizontal spread of each clump near a traced object or clearing.
function exclude(polys){
 const bounds=polys.map(ring=>{
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  return {x:Math.min(...xs)-7,X:Math.max(...xs)+7,z:Math.min(...zs)-7,Z:Math.max(...zs)+7,ring};
 });
 return (x,z,radius)=>{
  for(const b of bounds){
   if(x<b.x||x>b.X||z<b.z||z>b.Z)continue;
   let inside=false,prev=b.ring.at(-1);
   for(const next of b.ring){
    const [u,v]=prev,dx=next[0]-u,dz=next[1]-v;
    if((v>z)!=(next[1]>z)&&x<u+dx*(z-v)/dz)inside=!inside;
    const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
    radius=Math.min(radius,Math.hypot(x-u-t*dx,z-v-t*dz)-.14);
    prev=next;
   }
   if(inside)return 0;
  }
  return radius;
 };
}

export function makeCover(scene,geo,polys){
 const get=decode(geo.cover),limit=exclude(polys);
 const u={breeze:{value:new T.Vector2()},seconds:{value:0},floraCenter:{value:new T.Vector2()},ranges:{value:new T.Vector4()}};
 const atlas=foliageTexture(),leaf=leavesMaterial(u,atlas),shadow=leavesMaterial(u,atlas,true),grass=leavesMaterial(u,null);
 const layers=[];
 function layer(name,shape,capacity,ranges,interval,spacing,plant){
  const slot=layers.length,solid=slot===3;
  const pool=patch(scene,shape,solid?grass:leaf,solid?null:shadow,capacity,'PHOTO2 · '+name);
  const bands=new Float32Array(shape.attributes.position.count*4);
  for(let i=slot;i<bands.length;i+=4)bands[i]=1;
  shape.setAttribute('band',new T.BufferAttribute(bands,4));
  let prevX=Infinity,prevZ=Infinity,lastQ;
  layers.push((cx,cz,q)=>{
   if(q===lastQ&&(cx-prevX)**2+(cz-prevZ)**2<interval**2)return;
   lastQ=q;prevX=cx;prevZ=cz;
   const range=ranges[q];
   u.ranges.value.setComponent(slot,range-interval);
   const m=pool.mesh;
   m.count=0;m.castShadow=!solid&&(slot===0||q>0);
   const a=Math.floor((cx-range)/spacing),b=Math.floor((cz-range)/spacing);
   const endX=Math.ceil((cx+range)/spacing),endZ=Math.ceil((cz+range)/spacing);
   for(let i=b;i<endZ;i++)for(let j=a;j<endX;j++){
    const hash=Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(slot+1,83492791);
    const r=random(Math.imul(hash^(hash>>>16),0x27d4eb2d));
    const x=(j+r())*spacing,z=(i+r())*spacing;
    if((cx-x)**2+(cz-z)**2>range**2)continue;
    const c=get(Math.floor(x),Math.floor(z));
    if(!c)continue;
    const gap=limit(x,z,(c>>3)*.25);
    if(gap<.32)continue;
    plant(pool.add,x,z,c&7,gap,r);
   }
   pool.commit();
  });
  return pool;
 }
 const ground=(x,z)=>geo.height(x,z)-.06,spin=2*Math.PI;
 const trees=layer('樹冠',clump(3),5200,[110,144,168],11,3.5,(add,x,z,k,gap,r)=>{
  if(k!==5||gap<2.45)return;
  const w=Math.min(gap*1.47,5.2+4.8*r()),h=w*(.94+.52*r());
  const type=[4,5,9,10,13][Math.floor(r()*5)];
  add(x,ground(x,z)-h*.16,z,w,h,r()*spin,0xe8f2ed,.68+r()*.65,type);
 });
 const shrubs=layer('灌叢',clump(2),12400,[67,105,120],6,1.8,(add,x,z,k,gap,r)=>{
  if(gap<1.18)return;
  const w=Math.min(gap*1.42,3.2+r()*2.75);
  const h=w*(.49+.31*r());
  if(k>=4)add(x,ground(x,z)-h*.22,z,w,h,r()*spin,0xe8eee1,.51+.61*r(),r()<.5?3:14);
  else add(x,ground(x,z)-h*.21,z,w,h*.78,r()*spin,k===2?0xf8edcc:0xd0d9b5,.56+.44*r(),k===2?15:k===3?2:12);
 });
 layer('低草與高草',clump(2),22800,[29,49,63],2.7,.77,(add,x,z,k,gap,r)=>{
  if(gap<.59||k===5&&gap>4&&r()<.65)return;
  const w=Math.min(gap*1.4,1.48+1.13*r());
  const h=w*(.37+.45*r())*(k===5?.56:1);
  const type=k===2?(r()<.22?1:15):k>=3?(r()<.74?2:7):r()<.7?12:7;
  add(x,ground(x,z)-h*.16,z,w,h,r()*spin,k===2?0xf9eac7:k===1?0xd6d9bb:0xd2e8c5,.54+.55*r(),type);
 });
 layer('路肩',tuft(),2250,[10,14,17],1.6,.68,(add,x,z,k,gap,r)=>{
  if(gap>3.8)return;
  const w=Math.min(gap*.84,.68+.45*r());
  add(x,ground(x,z)-.01,z,w,.12+.26*r(),r()*spin,k===2?0xead1aa:0xc3cfaa,.54+.37*r());
 });
 const shade=canopyShade(scene,geo,trees,shrubs);
 return (dt,camera,env,q)=>{
  const {x,z}=camera.position;
  u.floraCenter.value.set(x,z);
  for(const refresh of layers)refresh(x,z,q);
  shade(x,z,q,u.ranges.value);
  u.seconds.value=env.time;
  u.breeze.value.set(env.windX,env.windZ).clampLength(0,13).multiplyScalar(.014);
  leaf.color.setScalar(1-env.wet*.29);
  grass.color.setScalar(1-env.wet*.29);
 };
}
