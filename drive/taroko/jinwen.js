// 錦文橋 across the Liwu River, immediately past the stone arch.
// TWD97 centreline from OSM 375412703; details from the highway view.
// The river runs below the structure. No branch grade is sampled from its bed.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';

export function jinwen(group,g,U){
 const points=g.jinwen;
 if(!points||points.length<3)return;
 const deck=new T.Group();deck.name='錦文橋・立霧溪';group.add(deck);
 const origin=new T.Vector3(...points[0]);deck.position.copy(origin);
 const curve=points.map(p=>new T.Vector3(...p).sub(origin)),last=curve.length-1;
 const len=curve.map((p,i)=>i?p.distanceTo(curve[i-1]):0);
 for(let i=1;i<=last;i++)len[i]+=len[i-1];
 const end=len[last],a=9.2,b=end-12.9;
 const normals=curve.map((p,i)=>{
  const v=curve[Math.min(last,i+1)].clone().sub(curve[Math.max(0,i-1)]);
  return new T.Vector3(-v.z,0,v.x).normalize();
 });
 function at(m,d=0,h=0){
  let i=1;while(i<last&&len[i]<m)i++;
  const t=(m-len[i-1])/(len[i]-len[i-1]);
  const p=curve[i-1].clone().lerp(curve[i],t);
  p.addScaledVector(normals[i-1].clone().lerp(normals[i],t),d);
  p.y+=h;return p;
 }
 const iron=[],masonry=[],round=[],obj=new T.Object3D(),swatches=new Map();
 const slab=(col,p,q,w,h,rack=masonry)=>{
  const l=p.distanceTo(q);
  obj.position.addVectors(p,q).multiplyScalar(.5);obj.lookAt(q);
  obj.scale.set(w,h,l+.017);obj.updateMatrix();
  rack.push([obj.matrix.clone(),col]);
 };
 const run=(col,m,n,d,z,w,h,rack)=>slab(col,at(m,d,z),at(n,d,z),w,h,rack);
 const across=(col,m,d,f,z,w,h,rack)=>slab(col,at(m,d,z),at(m,f,z),w,h,rack);
 function cylinder(col,m,d,y,z,r){
  const p=at(m,d,(y+z)*.5);
  obj.position.copy(p);obj.rotation.set(0,0,0);obj.scale.set(r,z-y,r);obj.updateMatrix();
  round.push([obj.matrix.clone(),col]);
 }
 // Continuous concrete deck with a narrow service strip on the west side,
 // timber-coloured pedestrian deck on the downstream (east) cantilever.
 const cuts=48;
 for(let i=0;i<cuts;i++){
  const m=4.9+(end-4.9)*i/cuts,n=4.9+(end-4.9)*(i+1)/cuts;
  run(0x77736a,m,n,.48,-.272,10.31,.43);
  run(0x525453,m,n,0,-.015,8.3,.126);
  if(m<a-1||n>b+1)continue;
  for(const d of [-.09,.09])run(0xe7b542,m,n,d,.056,.091,.011);
  for(const side of [-1,1]){
   run(0xd9d6c3,m,n,side*3.72,.058,.122,.011);
   run(0xabaea8,m,n,side*4.09,.137,.39,.292);
   run(0x928c7e,m,n,side*4.56,-.61,.29,.28);
  }
  for(const d of [-3.45,-1.55,.35,2.25,4.15])run(0x79776f,m,n,d,-.97,.58,1.21);
  run(0x464641,m,n,5.04,.128,1.65,.206);
  run(0x55544f,m,n,5.83,-.075,.161,.48,iron);
 }
 // Rolling barriers and reflecting studs. The reverse face has steel posts
 // so its silhouette is visible from both approaches to the arch.
 const bays=Math.ceil((b-a)/2.15),gap=(b-a)/bays;
 for(let i=0;i<=bays;i++){
  const m=a+gap*i,n=m+gap;
  for(const side of [-1,1]){
   const d=side*4.12;
   run(0x8e948e,m-.072,m+.072,d,.636,.155,.83,iron);
   run(0xe4e4d9,m-.072,m+.072,d,1.045,.182,.052,iron);
   if(i%4===0)run(0xdb9724,m-.022,m+.022,d-side*.105,.834,.083,.121,iron);
   if(i===bays)continue;
   run(0xc0c2b9,m,n,d-side*.096,.714,.133,.225,iron);
   run(0xe2e3d8,m,n,d-side*.15,.82,.092,.048,iron);
   run(0xd9ddd6,m,n,d,1.009,.117,.117,iron);
  }
  run(0x333b3a,m-.05,m+.05,5.795,.81,.083,1.157,iron);
  if(i===bays)break;
  run(0x353d3d,m,n,5.795,1.379,.097,.079,iron);
  run(0x535d59,m,n,5.795,.455,.049,.073,iron);
  if(!mobile){
   for(let j=1;j<=8;j++){
    const t=m+gap*j/9;
    run(0x373d39,t-.014,t+.014,5.795,.893,.037,.91,iron);
    across(0x272827,t,4.29,5.78,.231,.012,.012);
   }
  }
 }
 // Multi-span concrete beams, bearing caps, striped pier heads, footings.
 for(let j=0;j<=5;j++){
  const m=a+(b-a)*j/5;
  across(0x5e5d55,m,-4.52,5.28,-1.84,2.51,.683);
  across(0x484844,m,-4.55,5.30,-1.54,2.6,.136);
  across(0x353636,m,-3.86,3.86,.054,.092,.017);
  if(j===0||j===5){
   across(0x878174,m,-4.55,5.6,-7.51,2.6,12.57);continue;
  }
  const d=.28;
  cylinder(0x868478,m,d,-31,-2.08,1.825);
  cylinder(0x625f57,m,d,-23.9,-20.35,2.12);
  cylinder(0x777871,m,d,-4.04,-2.03,2.08);
  for(let face of [-1,1]){
   for(let x=0;x<14;x++)for(let y=0;y<2;y++){
    const left=-4.51+x*.699;
    const p=at(m+face*1.266,left,-1.75-y*.344),q=at(m+face*1.266,left+.699,-1.75-y*.344);
    slab((x+y)%2?0xc14535:0xe0dbca,p,q,.056,.344);
   }
   for(let x=0;x<4;x++)for(let y=0;y<2;y++){
    const near=m-1.25+x*.625;
    run((x+y)%2?0xbf4131:0xe2ded0,near,near+.625,face<0?-4.54:5.31,-1.75-y*.344,.055,.344);
   }
  }
 }
 function batches(data,shape,roughness,metalness){
  const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial({roughness,metalness}),data.length);
  for(let i=0;i<data.length;i++){
   const [m,c]=data[i];
   if(!swatches.has(c))swatches.set(c,new T.Color(c));
   mesh.setMatrixAt(i,m);mesh.setColorAt(i,swatches.get(c));
  }
  mesh.receiveShadow=true;mesh.castShadow=true;mesh.computeBoundingSphere();deck.add(mesh);
 }
 batches(masonry,new T.BoxGeometry(),.91,0);
 batches(iron,new T.BoxGeometry(),.43,.36);
 batches(round,new T.CylinderGeometry(1,1,1,mobile?12:24),.87,.03);
}
