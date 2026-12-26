// exterior-camera-v2
import * as T from '../vendor/three.module.min.js';

// The renderer traces rigid roadside geometry, including buildings outside
// the camera frustum. Only a neighbourhood is uploaded. All lengths are metres.
const LIMIT=384, REACH=68, BRIDGE_REACH=110, STEP=8;
const WIDTH=1024, STRIDE=7*4;
const HEIGHT=Math.ceil((2*LIMIT-1)*7/WIDTH);

// The bridge is a merged mesh rather than a set of instances. Recover its
// horizontal tubes from the two rings emitted by Batch.pipe in macao/bridge.js.
// Opposite vertices of each twelve-sided ring give its centre and diameter.
function bridgeRails(mesh){
 const {position:p,uv,color}=mesh.geometry.attributes,rails=[];
 if(!p||!uv||!color)return rails;
 const at=i=>new T.Vector3().fromBufferAttribute(p,i);
 for(let i=0;i+25<p.count;i++){
  if(uv.getX(i)!==0||uv.getY(i)!==0||uv.getY(i+1)!==0||uv.getX(i+1)<1)continue;
  if(Math.abs(uv.getY(i+2)-1/12)>.0001||uv.getY(i+24)!==1)continue;
  if(color.getX(i)<2*color.getY(i))continue;
  const a=at(i).lerp(at(i+12),.5),b=at(i+1).lerp(at(i+13),.5);
  const x=b.clone().sub(a),y=at(i).sub(at(i+12));
  const z=new T.Vector3().crossVectors(x,y).setLength(y.length());
  y.crossVectors(z,x).setLength(z.length());
  rails.push({matrix:new T.Matrix4().makeBasis(x,y,z).setPosition(a.lerp(b,.5)),
              color:new T.Color().fromBufferAttribute(color,i)});
  i+=25;
 }
 return rails;
}

function staticBoxes(scene){
 const batches=[];
 scene.traverse(mesh=>{
  const mat=mesh.material;if(mesh.parent?.parent?.userData?.coastRayGroup)return;
  if(!mat||mat.transparent||!mat.color)return;
  if(mesh.name==='朱紅欄杆與路燈'&&mesh.parent?.name==='馬槽橋 | E032'){
   batches.push({mesh,rails:bridgeRails(mesh)});
  }else if(mesh.isInstancedMesh&&mesh.geometry.type==='BoxGeometry'&&
           mesh.instanceMatrix.usage===T.StaticDrawUsage){
   const bounds=new T.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
   const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   const unit=size.x===1&&size.y===1&&size.z===1&&center.lengthSq()===0;
   const shape=unit?null:new T.Matrix4().makeScale(size.x,size.y,size.z).setPosition(center);
   batches.push({mesh,shape});
  }
 });
 return batches;
}

import {lotHits} from './chase.js';
export function createRayScene(scene){
 const emitLots=lotHits();
 let lastGeo=null;
 const data=new Float32Array(WIDTH*HEIGHT*4);
 const texture=new T.DataTexture(data,WIDTH,HEIGHT,T.RGBAFormat,T.FloatType);
 texture.name='Roadside OBB BVH';
 texture.magFilter=texture.minFilter=T.NearestFilter;
 texture.generateMipmaps=false;texture.needsUpdate=true;
 const batches=staticBoxes(scene);
 const local=new T.Matrix4(),matrix=new T.Matrix4(),tint=new T.Color();
 const sphere=new T.Sphere(),position=new T.Vector3(Infinity,Infinity,Infinity);
 // Fixed-size min heap by estimated angular area. Retain large walls even
 // when there are thousands of tiny trim pieces on a nearby shop front.
 const slots=Array.from({length:LIMIT},()=>({score:0,record:new Float32Array(STRIDE)}));
 let count=0,nodes=0;
 function reserve(score){
  if(count===LIMIT&&score<=slots[0].score)return null;
  const adding=count<LIMIT;
  let i=adding?count++:0;
  const slot=slots[i];slot.score=score;
  if(adding){
   while(i){
    const parent=(i-1)>>1;
    if(slots[parent].score<=score)break;
    slots[i]=slots[parent];i=parent;
   }
  }else{
   while(i*2+1<count){
    let child=i*2+1;
    if(child+1<count&&slots[child+1].score<slots[child].score)child++;
    if(slots[child].score>=score)break;
    slots[i]=slots[child];i=child;
   }
  }
  slots[i]=slot;
  return slot.record;
 }
 function candidate(mesh,i,m,rail){
  const x=m[12],y=m[13],z=m[14];
  const rx=.5*(Math.abs(m[0])+Math.abs(m[4])+Math.abs(m[8]));
  const ry=.5*(Math.abs(m[1])+Math.abs(m[5])+Math.abs(m[9]));
  const rz=.5*(Math.abs(m[2])+Math.abs(m[6])+Math.abs(m[10]));
  const dx=Math.max(0,Math.abs(x-position.x)-rx);
  const dy=Math.max(0,Math.abs(y-position.y)-ry);
  const dz=Math.max(0,Math.abs(z-position.z)-rz);
  const dist2=dx*dx+dy*dy+dz*dz;
  if(dist2>(rail?BRIDGE_REACH**2:REACH**2))return;
  const a=Math.sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]);
  const b=Math.sqrt(m[4]*m[4]+m[5]*m[5]+m[6]*m[6]);
  const c=Math.sqrt(m[8]*m[8]+m[9]*m[9]+m[10]*m[10]);
  if(!(Math.min(a,b,c)>.022))return;
  const area=Math.max(a*b,b*c,c*a);
  if(!rail){
   if(area<.22||ry<.055)return;
   // Avoid tracing lane paint, low road slabs, and gently sloping aprons
   // as opaque obstacles. Vertical thin panels and guard rails remain valid.
   const vertical=Math.abs(m[1])/a>.88?a:Math.abs(m[5])/b>.88?b:Math.abs(m[9])/c>.88?c:0;
   if(vertical>0&&vertical<.48&&a*b*c/vertical>vertical*Math.max(a,b,c)*2.0)return;
  }
  const dst=reserve(Math.min(area,96)/(16+dist2));
  if(!dst)return;
  // Guard against roundoff in absolute map coordinates a few km from origin.
  dst[0]=x-rx-.003;dst[1]=y-ry-.003;dst[2]=z-rz-.003;
  dst[4]=x+rx+.003;dst[5]=y+ry+.003;dst[6]=z+rz+.003;dst[7]=1;
  dst[8]=x;dst[9]=y;dst[10]=z;
  for(let j=0;j<3;j++){
   dst[12+j]=m[j]/a;dst[16+j]=m[4+j]/b;dst[20+j]=m[8+j]/c;
  }
  dst[15]=a*.5;dst[19]=b*.5;dst[23]=c*.5;
  if(rail)tint.copy(rail.color);
  else if(mesh.instanceColor)mesh.getColorAt(i,tint);
  else tint.setRGB(1,1,1);
  tint.multiply(mesh.material.color).toArray(dst,24);dst[27]=1;
 }
 function collect(batch,car){
  const {mesh,shape,rails}=batch;
  if(!mesh.material.visible)return;
  for(let p=mesh;p;p=p.parent)if(!p.visible||p===car.group)return;
  mesh.updateWorldMatrix(true,false);
  const world=mesh.matrixWorld;
  const bound=rails?mesh.geometry.boundingSphere:mesh.boundingSphere;
  if(bound){
   sphere.copy(bound).applyMatrix4(world);
   if(sphere.distanceToPoint(position)>(rails?BRIDGE_REACH:REACH))return;
  }
  if(rails){
   for(const rail of rails)candidate(mesh,0,matrix.multiplyMatrices(world,rail.matrix).elements,rail);
   return;
  }
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,local);
   if(shape)local.multiply(shape);
   candidate(mesh,i,matrix.multiplyMatrices(world,local).elements,null);
  }
 }
 // Test splits between the 25th and 75th percentiles on each axis. A bounded
 // surface-area heuristic keeps walls sharing a street together whilst avoiding
 // a skinny branch that would exhaust the shader traversal budget. Preorder
 // lets the GPU advance by one on a hit or skip the subtree with no stack.
 const order=new Uint16Array(LIMIT);
 const compare=[8,9,10].map(axis=>(a,b)=>slots[a].record[axis]-slots[b].record[axis]);
 const bestOrder=new Uint16Array(LIMIT);
 function area(lo,hi){
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
  for(let i=lo;i<hi;i++){
   const d=slots[order[i]].record;
   x=Math.min(x,d[0]);y=Math.min(y,d[1]);z=Math.min(z,d[2]);
   X=Math.max(X,d[4]);Y=Math.max(Y,d[5]);Z=Math.max(Z,d[6]);
  }
  const a=X-x,b=Y-y,c=Z-z;
  return a*b+b*c+c*a;
 }
 function emit(lo,hi){
  const offset=nodes++*STRIDE;
  if(hi-lo===1)data.set(slots[order[lo]].record,offset);
  else{
   let axis=0,spread=-1;
   for(let k=0;k<3;k++){
    let min=Infinity,max=-Infinity,first=Infinity,last=-Infinity;
    for(let i=lo;i<hi;i++){
     const d=slots[order[i]].record;
     min=Math.min(min,d[k]);max=Math.max(max,d[k+4]);
     first=Math.min(first,d[k+8]);last=Math.max(last,d[k+8]);
    }
    data[offset+k]=min;data[offset+k+4]=max;
    if(last-first>spread){spread=last-first;axis=k}
   }
   data[offset+7]=0;
   let mid=(lo+hi)>>1;
   const span=order.subarray(lo,hi);
   if(hi-lo>=6){
    let best=Infinity;
    for(let k=0;k<3;k++){
     span.sort(compare[k]);
     for(let i=2;i<=6;i++){
      const t=lo+Math.round((hi-lo)*i/8);
      const cost=area(lo,t)*(t-lo)+area(t,hi)*(hi-t);
      if(cost<best){best=cost;axis=k;mid=t;bestOrder.set(span)}
     }
    }
    span.set(bestOrder.subarray(0,span.length));
   }else span.sort(compare[axis]);
   // Visit the car side of a partition first for bounded shader traversals.
   if(position.getComponent(axis)<slots[order[mid]].record[axis+8]){
    emit(lo,mid);emit(mid,hi);
   }else{emit(mid,hi);emit(lo,mid)}
  }
  data[offset+3]=nodes;
 }
 function update(car,geo=null,extra=null){
  if(lastGeo!==geo){lastGeo=geo;position.x=Infinity}
  if((car.x-position.x)**2+(car.y-position.y)**2+(car.z-position.z)**2<STEP*STEP)return nodes;
  position.set(car.x,car.y,car.z);
  count=nodes=0;
  for(const batch of batches)collect(batch,car);
  if(geo?.coastRayGroup)for(const chunk of geo.coastRayGroup.children){
   if(!chunk.visible)continue;
   for(const mesh of chunk.children)if(mesh.isInstancedMesh&&mesh.geometry.type==='BoxGeometry')
    collect({mesh},car);
  }
  emitLots(geo,car,candidate);
  if(extra)extra(geo,car,candidate);
  for(let i=0;i<count;i++)order[i]=i;
  if(count)emit(0,count);
  texture.needsUpdate=true;
  return nodes;
 }
 return {texture,update,dispose(){batches.length=0;texture.dispose()}};
}
