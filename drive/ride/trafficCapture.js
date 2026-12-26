// Each roadside mirror owns its own world-aligned probe. Its reflection
// includes the rider even though the cockpit camera hides the helmet.
import * as T from '../vendor/three.module.min.js';
import {trafficMirrors,routeMirrorsEnabled} from './convexMirrors.js';
import {riderLight} from './closeup.js';
export function createTrafficCapture(r,scene,car,U,half){
 const cache=new Map(),v=new T.Vector3(),screen=new T.Vector3();
 const updateFaces=new Set();
 const full=routeMirrorsEnabled(),nearby=[];
 // A 512 px HDR cube plus mip levels and depth costs about 22 MiB. Only
 // retain the closest visible heads and any still in the rear view.
 const limit=3;
 function release(m){
  const info=cache.get(m);
  if(!info)return;
  cache.delete(m);
  m.material.removeEventListener('dispose',info.dispose);
  m.material.uniforms.trafficReady.value=0;
  m.material.uniforms.trafficCube.value=null;
  info.target.dispose();
 }
 function mirrorCamera(m){
  const target=new T.WebGLCubeRenderTarget(half?512:256,{
   type:half?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,
   minFilter:T.LinearMipmapLinearFilter});
  const camera=new T.CubeCamera(.085,1800,target);
  camera.position.copy(m.center).addScaledVector(m.normal,.09);
  camera.updateMatrixWorld();
  m.material.uniforms.trafficCube.value=target.texture;
  const data={camera,target,last:-100,turn:0,was:-1,when:-1,dispose:()=>release(m)};
  m.material.addEventListener('dispose',data.dispose);
  cache.set(m,data);
  return data;
 }
 const completeRider=[];
 let current=null;
 function capture(m,distance,time){
  const info=cache.get(m)||mirrorCamera(m);
  const {camera,target}=info;
  const gap=info.vehicle===car.vehicle&&time>=info.last?time-info.last:Infinity;
  if(gap<(distance<10?1/44:distance<25?1/22:1/9))return;
  const previous=r.getRenderTarget(),planar=U.mirrorOn.value,gloss=riderLight.rideGloss.value;
  if(current!==car.vehicle){
   current=car.vehicle;completeRider.length=0;
   car.group.traverse(part=>{
    if(part.name==='Seated posture'||part.name==='Rider / helmet'||
       part.name==='Rider / arm0'||part.name==='Rider / arm1'||
       part.name===current+' rider'||part.name===current+' gloves')completeRider.push([part,false]);
   });
  }
  // Avoid feedback from the glass surface and accidental recursion through
  // wet asphalt. Render the full external model for these views only.
  for(const entry of completeRider){entry[1]=entry[0].visible;entry[0].visible=true}
  const visible=m.mesh.visible;
  m.mesh.visible=false;
  U.mirrorOn.value=0;riderLight.rideGloss.value=0;
  try{
   v.copy(U.carPos.value);v.y+=.94;v.sub(camera.position);
   const ax=Math.abs(v.x),ay=Math.abs(v.y),az=Math.abs(v.z);
   const face=ax>=ay&&ax>=az?(v.x>0?0:1):ay>=az?(v.y>0?2:3):(v.z>0?4:5);
   if(gap>.65){
    // This initial call also configures Three's per-face GL coordinate frames.
    camera.update(r,scene);
   }else{
    // Refresh the occupied face, any seam crossed by the vehicle, plus one
    // rotating face for swaying branches and clouds elsewhere in the world.
    updateFaces.clear();updateFaces.add(face);
    if(info.was>=0)updateFaces.add(info.was);
    if(Math.abs(ax-az)<1.32)updateFaces.add(face<2?(v.z>0?4:5):(v.x>0?0:1));
    if(time-info.when>.032){updateFaces.add(info.turn++%6);info.when=time}
    let index=0;
    for(const indexFace of updateFaces){
     target.texture.generateMipmaps=++index===updateFaces.size;
     r.setRenderTarget(target,indexFace);
     r.render(scene,camera.children[indexFace]);
    }
   }
   info.last=time;info.was=face;info.vehicle=car.vehicle;
  }finally{
   target.texture.generateMipmaps=true;r.setRenderTarget(previous);
   for(const [obj,visible] of completeRider)obj.visible=visible;
   m.mesh.visible=visible;U.mirrorOn.value=planar;riderLight.rideGloss.value=gloss;
  }
 }
 return (camera,time)=>{
  nearby.length=0;
  for(const m of trafficMirrors){
   const ready=m.material.uniforms.trafficReady;
   const distance=v.subVectors(camera.position,m.center).length();
   if(distance>85||v.dot(m.normal)<-.14){ready.value=0;continue}
   screen.copy(m.center).project(camera);
   // Keep already rendered cubes available in the rider's rear-view mirrors.
   const visible=screen.z<1&&Math.abs(screen.x)<1.18&&Math.abs(screen.y)<1.16;
   const previous=cache.get(m);
   if(visible||previous&&(!full||previous.vehicle===car.vehicle&&time-previous.last<.65)){
    nearby.push({m,distance,visible});
   }
  }
  if(full){
   nearby.sort((a,b)=>b.visible-a.visible||a.distance-b.distance);
   if(nearby.length>limit)nearby.length=limit;
   for(const m of cache.keys())if(!nearby.some(entry=>entry.m===m))release(m);
  }
  for(const {m,distance,visible} of nearby){
   if(visible)capture(m,distance,time);
   m.material.uniforms.trafficReady.value=1-T.MathUtils.smoothstep(distance,57,84);
  }
 };
}
