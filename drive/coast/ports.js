// Water polygons and plant IDs are tied to the exact coast terrain version.
// Keep the original buffers intact so the other regions are unaffected.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
export function dredge(coast,terrain,trees,bay){
 const n=new Uint32Array(terrain,0,1)[0];
 if(n!==coast.vertices)throw Error('台2線港區與地形版本不符');
 const a=new Int16Array(terrain,16,n*6);
 const xy=new Int32Array(terrain,16,n*3),area=2048,mask=new Uint8Array(area*area);
 for(const k of coast.wet){
  a[6*k+4]=-33;
  const i=Math.round(xy[3*k]/320)+1024,j=Math.round(xy[3*k+1]/320)+1024;
  for(let x=-1;x<2;x++)for(let z=-1;z<2;z++){
   const at=i+x+area*(j+z);
   mask[at]=Math.max(mask[at],255-51*(x*x+z*z));
  }
 }
 const tex=bay.shelter=new T.DataTexture(mask,area,area,T.RedFormat);
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 const remove=new Set(coast.clear);
 const clean=new Int16Array(trees.length-4*remove.size);
 let j=0;
 for(let i=0;i<trees.length;i+=4)if(!remove.has(i/4)){
  for(let k=0;k<4;k++)clean[j++]=trees[i+k];
 }
 return clean;
}

// Shared, low-draught hull, swept prow, rubbing strakes, pilothouse, mast,
// work lights and deck rail. Berths are illustrative and tide-dependent.
const stations=[[-5.45,1.27,.79],[-3.08,1.62,.85],[1.26,1.71,.91],[3.45,1.34,1.07],[4.73,.71,1.33],[5.36,.094,1.5]];
function clearHull(g,x,z,dx,dz,size){
 // Sample the swept hull, leaving room for the maximum combined heave, roll and pitch.
 for(const [length,width] of stations)for(const sign of [-1,0,1]){
  const long=length*size,wide=sign*width*size;
  const bottom=(a,b)=>g.earth(x+long*dx*a+wide*dz*b,z+long*dz*a-wide*dx*b);
  if(bottom(.82,.66)>-.61*size-.16||bottom(.97,.9)>-.07||bottom(1,1)>-.06)return false;
 }
 return true;
}
function fishingBoat(){
 const p=[],rgb=[],index=[],color=new T.Color();
 function quad(a,b,c,d,tint){
  const i=p.length/3;color.set(tint);
  for(const v of [a,b,c,d]){p.push(...v);rgb.push(color.r,color.g,color.b)}
  index.push(i,i+1,i+2,i,i+2,i+3);
 }
 function beam(a,b,w,tint,r=w){
  const A=new T.Vector3(...a),B=new T.Vector3(...b);
  const d=B.clone().sub(A).normalize(),u=new T.Vector3(0,1,0);
  if(Math.abs(d.y)>.9)u.set(1,0,0);
  u.cross(d).normalize();
  const v=d.clone().cross(u);
  function section(C){return [[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,y])=>C.clone().addScaledVector(u,w*x*.5).addScaledVector(v,r*y*.5).toArray())}
  const x=section(A),y=section(B);
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(x[i],x[j],y[j],y[i],tint)}
  quad(...x,tint);quad(...y,tint);
 }
 const white=0xf2ede0,iron=0x8a8e88,glass=0x293e49;
 const rim=([z,x,h],side)=>[[x*.66*side,-.61,z*.82],[x*.9*side,.24,z*.97],[x*side,h-.15,z],[x*side,h,z]];
 for(let i=1;i<stations.length;i++){
  let a=stations[i-1],b=stations[i];
  for(const side of [1,-1]){
   const x=rim(a,side),y=rim(b,side);
   for(let j=0;j<3;j++)quad(x[j],y[j],y[j+1],x[j+1],[0x752d2a,0xeeede5,0x17486a][j]);
   if(i>2){
    const u=[side*a[1],a[2]+.49,a[0]],v=[side*b[1],b[2]+.49,b[0]];
    beam(x[3],u,.038,iron);beam(u,v,.048,iron);
   }
  }
  quad(rim(a,1)[3],rim(a,-1)[3],rim(b,-1)[3],rim(b,1)[3],0x417e80);
 }
 const tail=stations[0];
 quad(rim(tail,1)[0],rim(tail,-1)[0],rim(tail,-1)[3],rim(tail,1)[3],white);
 beam([0,1.38,-2.34],[0,1.38,.62],2.49,white,1.2);
 beam([0,2.31,-2.38],[0,2.31,.49],2.37,glass,.72);
 beam([0,2.74,-2.68],[0,2.74,.96],2.88,white,.19);
 for(const s of [-1,1]){
  for(const z of [-2.26,-.97,.39])beam([s*1.18,1.95,z],[s*1.18,2.67,z],.113,white);
  beam([s*1.12,2.8,-1.48],[s*.71,4.1,-1.48],.057,iron);
  beam([s*1.4,.56,-4.7],[s*1.21,2.32,-4.7],.077,iron);
  beam([s*1.21,2.32,-4.7],[s*1.19,2.72,-2.58],.068,iron);
 }
 beam([0,2.65,-1.48],[0,5.88,-1.48],.118,white);
 beam([-1.08,4.05,-1.48],[1.08,4.05,-1.48],.093,iron);
 beam([-.37,4.91,-1.48],[.37,4.91,-1.48],.28,white,.28);
 beam([0,5.82,-1.48],[0,6.8,-1.48],.034,0x524b49);
 beam([0,1.02,1.56],[0,1.02,2.62],1.53,white,.38);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index);
 geo.computeVertexNormals();return geo;
}
export function moorings(group,g,U,harbors){
 const buckets=new Map(),model=fishingBoat();
 const mat=new T.MeshStandardMaterial({roughness:.58,metalness:.08,vertexColors:true,side:T.DoubleSide});
 for(const [x,z,angle,id] of harbors.boats){
  if(g.earth(x,z)>-.32||Math.abs(g.height(x,z)-g.earth(x,z))>.1)continue;
  const dx=Math.sin(angle),dz=Math.cos(angle);
  if([-4,4].some(t=>g.earth(x+t*dx,z+t*dz)>-.15))continue;
  if(g.lots.some(([a,b,r])=>Math.abs(a-x)<40&&Math.hypot(x-a,z-b)<r+5))continue;
  const size=.73+.24*Math.abs(Math.sin(4.17*x));
  if(!clearHull(g,x,z,dx,dz,size))continue;
  if(!buckets.has(id))buckets.set(id,[]);
  buckets.get(id).push({x,z,angle,size});
 }
 const groups=[],temp=new T.Object3D();
 for(const [id,boats] of buckets){
  const mesh=new T.InstancedMesh(model,mat,boats.length);
  mesh.name=harbors.sites.find(v=>v[0]===id)[1]+'・漁船';
  mesh.frustumCulled=false;mesh.receiveShadow=true;
  const tint=new T.Color();
  boats.forEach((v,i)=>mesh.setColorAt(i,tint.set([0xf0ebde,0xc7dce4,0xece3db,0xffffff][i%4])));
  group.add(mesh);groups.push([mesh,boats]);
 }
 return cam=>{
  for(const [mesh,boats] of groups){
   const {x,z}=cam.position;
   mesh.visible=boats.some(p=>(p.x-x)**2+(p.z-z)**2<(mobile?347:782)**2);
   if(!mesh.visible)continue;
   boats.forEach(({x,z,angle,size},i)=>{
    const t=U.clockT.value;
    temp.position.set(x,.043*Math.sin(t*1.33+.17*x),z);
    temp.rotation.set(.014*Math.cos(t*.94+z),angle,.03*Math.sin(t*.86+x),'YXZ');
    temp.scale.setScalar(size);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);
   });
   mesh.instanceMatrix.needsUpdate=true;
  }
 };
}
