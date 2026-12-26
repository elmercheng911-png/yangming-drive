// Shared CPU frame data for the local D3D12 viewer. No browser/GPU readback
// here: the ray scene texture is backed by an up-to-date Float32Array.
import {Matrix4,Color,Vector3,Euler} from './vendor/three.module.min.js';
export const dxHost=globalThis.location?.origin==='https://ride.local'&&
 new URLSearchParams(globalThis.location.search).get('dx12')==='1';
const header=108, stride=28, limit=384;
const inv=new Matrix4(),axis=new Vector3(),sun=new Vector3();
let uniforms,environment,trace,textureVersion=-1,lastTexture=null,lastArray=null,serial=0,count=0;

export function prepareFrame(U,e,rt,geo,car,hardware){
 uniforms=U;environment=e;trace=hardware;
 // Update once, before handing the unjittered transforms to the native bridge.
 // Only the native DXR path adds the extra parked vehicles and tree trunks.
 U.nodeCount.value=rt.update(car,geo,hardware?extraGeometry:null);
}

function writeScene(a){
 const texture=trace?uniforms.sceneNodes.value:null;
 if(texture!==lastTexture||lastArray!==a.buffer||textureVersion!==(texture?.version??-1)){
  count=0;
  if(texture){
   const src=texture.image.data;
   const end=Math.min(uniforms.nodeCount.value*stride,src.length);
   for(let k=0;k+stride<=end&&count<limit;k+=stride){
    // Internal BVH nodes have no axes and may still contain stale payload.
    if(src[k+7]!==1)continue;
    a.set(src.subarray(k,k+stride),header+count++*stride);
   }
  }
  lastArray=a.buffer;lastTexture=texture;textureVersion=texture?.version??-1;
  serial=(serial+1)%16777216||1;
 }
 a[106]=count;a[107]=serial;
}

export function packFrame(a,cam,projection,oldClip,car,state,lens){
 // GameFrame in frame.h, in floats. Keep all transforms column-major and in
 // WebGL clip space. The vendor layer converts the depth range once.
 projection.toArray(a,0);
 inv.copy(projection).invert().toArray(a,16);
 oldClip.toArray(a,32);
 inv.copy(oldClip).invert().toArray(a,48);
 const m=cam.matrixWorld;
 inv.copy(m).setPosition(0,0,0).toArray(a,64);
 axis.setFromMatrixPosition(m).toArray(a,80);a[83]=cam.near;
 axis.setFromMatrixColumn(m,0).normalize().toArray(a,84);a[87]=cam.far;
 axis.setFromMatrixColumn(m,1).normalize().toArray(a,88);a[91]=cam.aspect;
 axis.setFromMatrixColumn(m,2).normalize().negate().toArray(a,92);
 a[95]=2*Math.atan(1/projection.elements[5]);
 sun.copy(uniforms.solar.value).normalize().toArray(a,96);
 // transmission already accounts for ridge, cloud, fog and tunnel cover.
 const direct=sun.y>0&&(environment.bore||0)<.99&&(environment.sunCover||0)<.99?
  uniforms.transmission.value:0;
 a[99]=Math.max(0,Math.min(1,direct))*(1-Math.min(1,(environment.rain||0)*2.5));
 uniforms.sunTint.value.toArray(a,100);
 a[103]=Math.max(0,Math.min(1,environment.wet||0));
 a[104]=lens?1:0;a[105]=state.view;
 writeScene(a);
}

// Additional opaque shapes share rtxScene's nearby-object budget. Keep the
// animated canopy alpha test in the raster shadow pass. A solid rectangular
// crown would cast spurious hard shadows across the road.
const base=new Matrix4(),model=new Matrix4(),angles=new Euler(),paint=new Color();
const solid={material:{color:new Color(1,1,1)}},surface={color:paint};
function extraGeometry(geo,car,add){
 if(!geo)return;
 function box(x,y,z,w,h,d){
  model.makeScale(w,h,d).setPosition(x,y,z).premultiply(base);
  add(solid,0,model.elements,surface);
 }
 if(geo.parkedRayBlocks)for(const block of geo.parkedRayBlocks.values()){
  if(!block.node?.visible)continue;
  for(const {p,pitch,yaw,type,c} of block.list){
   if((p.x-car.x)**2+(p.z-car.z)**2>36*36)continue;
   base.makeRotationFromEuler(angles.set(pitch,yaw,0,'YXZ')).setPosition(p);
   paint.setHex(c);
   if(!type){
    box(0,.52,-.403,.45,.49,.95);
    box(0,.63,.43,.4,.69,.21);
   }else{
    box(0,.57,0,1.6,.545,4.02);
    if(type===1)box(0,1.37,1.22,1.55,1.04,1.36);
    else{paint.setHex(0x344953);box(0,1.1,-.19,1.45,.55,2.04)}
   }
  }
 }
 if(geo.trunkRayMeshes){
  paint.setHex(0x685242);
  for(const mesh of geo.trunkRayMeshes){
   if(!mesh.visible)continue;
   const positions=mesh.instanceMatrix.array;
   for(let i=0;i<mesh.count;i++){
    const k=i*16,dx=positions[k+12]-car.x,dz=positions[k+14]-car.z;
    if(dx*dx+dz*dz>42*42)continue;
    base.fromArray(positions,k);
    box(0,1.59,0,.235,3.18,.235);
   }
  }
 }
}
