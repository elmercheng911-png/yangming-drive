// World-space anchor matrices stay in their original district. Pack PBR factors
// by vertex to instance whole bodies without tinting rubber, lamps or trim.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {civicMaterials} from './cityLane.js';
import {makeAuto as simplerAuto} from './middleAuto.js';
import {makeBus as simplerBus} from './middleBus.js';
import {makeLocal as simplerLocal} from './middleLocal.js';
import {coat} from './nearFinish.js';
const bus=['citybus','coach2','coach3'],scooters=['woo','jet','gogo'];
const variants={
 sedan:['altis','camry','fit','altis','fit','camry','altis','camry','altis','fit'],
 estate:['rav4','wish','veryca','rav4','wish','rav4','veryca','wish'],
 scooter:['jet','woo','gogo','woo','jet','gogo','jet','woo']
};

// Axle-specific ground falloff in model coordinates. The vehicle matrix,
// including the grade supplied by the road, is never altered by the decal.
const prints={
 citybus:[2.50,12.06,-3.29,2.585],coach2:[2.50,12.2,-3.52,2.48],coach3:[2.5,12.2,-3.47,1.88,3.23],
 altis:[1.775,4.62,-1.372,1.328],camry:[1.84,4.885,-1.4675,1.3575],fit:[1.695,3.99,-1.192,1.338],
 rav4:[1.855,4.6,-1.39,1.3],wish:[1.72,4.635,-1.3515,1.3985],veryca:[1.57,4.155,-1.2115,1.3985],porter:[1.58,4.19,-1.229,1.381],
 woo:[.65,1.76,-.625,.625],jet:[.71,1.815,-.645,.645],gogo:[.67,1.88,-.653,.653]
};
const underlays=new Map();
function ground(group,entries,model){
 const id=model==='taxiAltis'?'altis':model==='taxiWish'?'wish':model;
 if(!underlays.has(id)){
  const [w,l,...ax]=prints[id],bike=scooters.includes(id),long=bus.includes(id);
  const W=w+(bike?.32:1.1),L=l+(long?1.4:.64),t=document.createElement('canvas');
  t.width=192;t.height=long?640:320;
  const ctx=t.getContext('2d');
  ctx.scale(t.width/W,t.height/L);ctx.translate(W*.5,L*.5);
  function falloff(x,z,a,b,d){
   ctx.save();ctx.translate(x,z);ctx.scale(a,b);
   const grad=ctx.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,'rgba(3,5,7,'+d+')');grad.addColorStop(.38,'rgba(3,5,7,'+d*.83+')');grad.addColorStop(1,'rgba(3,5,7,0)');
   ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(let j=-2;j<=2;j++)falloff(0,l*j*.143,w*(bike?.68:.72),l*.228,bike?.47:.66);
  for(const z of ax)for(const x of (bike?[0]:[-w*.423,w*.423])){
   falloff(x,z,bike?.16:long?.54:.375,bike?.28:.62,.69);falloff(x,z,bike?.089:.199,bike?.149:.26,.95);
  }
  const plane=new T.PlaneGeometry(W,L);plane.rotateX(-Math.PI/2);plane.translate(0,long?.034:.018,0);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(t),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  underlays.set(id,[plane,mat]);
 }
 const m=new T.InstancedMesh(...underlays.get(id),entries.length);
 entries.forEach(([mx],i)=>m.setMatrixAt(i,mx));m.name='交通 · 車底接觸遮蔽';m.computeBoundingSphere();group.add(m);
}

// A road district only owns anchor transforms and instance buffers. Expensive
// material batches are shared across district boundaries and retired when idle.
const districts=new Set(),stock=new Map(),activeFamilies=new Map();
const locals=new Set([...scooters,'veryca','porter']);
const types=new Set([...Object.keys(prints),'taxiAltis','taxiWish']);
const legacy=new Set(['tTaxi','cTaxi','hTaxi','qHatch','qSedan','cSedan','sBox','sHelmet','cScooter','truck',...Object.keys(variants)]);
const seriesOrder=[0,1,2,1,0,1,2,0,2,1,0];
export const supported=kind=>types.has(kind)||legacy.has(kind);
function shapeFor(kind,m,count){
 const [x,z]=[m.elements[12],m.elements[14]];
 const sample=(Math.imul(Math.round(x*10),1597334677)^Math.imul(Math.round(z*10),3812015801))>>>0;
 if(kind==='tTaxi')return x< -3049?'taxiAltis':'taxiWish';
 if(variants[kind]){
  // Preserve the original starting district's order, including its van slot.
  const n=count[kind]??0;count[kind]=n+1;
  if(kind==='estate'&&Math.abs(x+3931)<1)return 'veryca';
  return variants[kind][n%variants[kind].length];
 }
 if(kind==='truck')return 'porter';
 if(kind==='hTaxi'||kind==='cTaxi')return sample%3?'taxiAltis':'taxiWish';
 if(kind==='qHatch')return 'fit';
 if(kind==='qSedan'||kind==='cSedan')return sample%4?'altis':'camry';
 if(kind==='sBox')return 'jet';
 if(kind==='sHelmet')return 'woo';
 if(kind==='cScooter')return scooters[sample%3];
 return kind;
}
// Keep pre-existing scooter accessories in place across all three LODs.
function accessory(root,name,level){
 if(!name)return;
 const steps=level===0?18:10;
 const rubber=new T.MeshStandardMaterial({color:0x222930,roughness:.63});
 function add(geo,mat,x,y,z){
  const obj=new T.Mesh(geo,mat);
  obj.position.set(x,y,z);root.add(obj);return obj;
 }
 if(name==='sHelmet'){
  const shell=new T.MeshStandardMaterial({color:0xeae5d9,roughness:.31,metalness:.14});
  const visor=new T.MeshStandardMaterial({color:0x22333e,roughness:.115,metalness:.44});
  add(new T.SphereGeometry(.161,steps,steps>>1,0,Math.PI*2,0,2.39),shell,0,.867,.285).scale.z=1.094;
  add(new T.SphereGeometry(.162,steps,steps>>1,Math.PI*.14,Math.PI*.72,.969,.99),visor,0,.867,.285).rotation.y=Math.PI;
  add(new T.CylinderGeometry(.117,.116,.017,steps),rubber,0,.751,.285);
 }else{
  const lid=new T.MeshStandardMaterial({color:0x474f56,roughness:.38});
  const reflector=new T.MeshStandardMaterial({color:0xa61b22,roughness:.17});
  add(new T.BoxGeometry(.294,.029,.281),rubber,0,.886,.788);
  for(const k of [-1,1])add(new T.BoxGeometry(.021,.093,.17),rubber,k*.119,.857,.763);
  for(const [mat,a,b,h,y] of [[rubber,.197,.165,.161,.976],[lid,.195,.2,.068,1.091],[rubber,.165,.195,.048,1.149]]){
   const geo=new T.CylinderGeometry(a,b,h,steps);
   const p=geo.attributes.position;
   for(let i=0;i<p.count;i++){
    const r=p.getY(i)>0?a:b;
    const fn=t=>Math.sign(t)*Math.pow(Math.abs(t)/r,.57)*r;
    p.setX(i,fn(p.getX(i))*1.15);p.setZ(i,fn(p.getZ(i)));
   }
   geo.computeVertexNormals();add(geo,mat,0,y,.822);
  }
  add(new T.BoxGeometry(.281,.045,.028),reflector,0,1.07,1.015);
  if(!level)add(new T.BoxGeometry(.044,.039,.029),lid,0,1.024,1.009);
 }
}
function requestFamily(row){
 const k=row.family;
 if(!activeFamilies.has(k)){
  const state={build:null};activeFamilies.set(k,state);
  const p=k==='coach'?import('./civicBus.js'):k==='local'?import('./civicLocal.js'):import('./civicAuto.js');
  p.then(m=>{state.build=m.makeAuto||m.makeLocal||m.makeBus}).catch(err=>{
   // Keep a complete mid-distance body on screen if this optional asset fails.
   console.warn('近景車模載入失敗，保留中景',k,err);state.failed=true;
  });
 }
 return activeFamilies.get(k).build;
}
function bake(root,detail){
 const parts=new Map(),layers=new Map();
 root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material,g=o.geometry;
  if(m.map){
   layers.set('sign'+layers.size,{mat:m,geo:g.clone().applyMatrix4(o.matrixWorld)});
   return;
  }
  const key=detail?m:+m.transparent;
  if(!parts.has(key))parts.set(key,[]);
  parts.get(key).push({m,g,world:o.matrixWorld});
 });
 parts.forEach((list,i)=>{
  if(!list.length)return;
  const count=list.reduce((s,{g})=>s+g.attributes.position.count,0),geom=new T.BufferGeometry();
  const info=[['position',3],['normal',3]];
  if(!detail)info.push(['tint26',3],['surface26',3],['opacity26',1]);
  for(const [key,size] of info){
   geom.setAttribute(key,new T.BufferAttribute(new Float32Array(count*size),size));
  }
  const attr=geom.attributes,p=new T.Vector3(),nm=new T.Matrix3(),idx=[];let offset=0;
  for(const {g,m,world} of list){
   const {position,normal}=g.attributes,c=m.color,e=m.emissive,f=m.emissiveIntensity||0;
   nm.getNormalMatrix(world);
   for(let k=0;k<position.count;k++){
    let j=offset+k;
    p.fromBufferAttribute(position,k).applyMatrix4(world);attr.position.setXYZ(j,p.x,p.y,p.z);
    p.fromBufferAttribute(normal,k).applyNormalMatrix(nm);attr.normal.setXYZ(j,p.x,p.y,p.z);
    if(detail)continue;
    attr.tint26.setXYZ(j,c.r+e.r*f,c.g+e.g*f,c.b+e.b*f);
    attr.surface26.setXYZ(j,m.roughness,m.metalness,m.userData.paint?1:0);
    attr.opacity26.setX(j,m.opacity);
   }
   const a=g.index?.array,flip=world.determinant()<0;
   for(let j=0;j<(a?.length??position.count);j+=3){
    for(const k of [j,j+(flip?2:1),j+(flip?1:2)])idx.push(offset+(a?a[k]:k));
   }
   offset+=position.count;
  }
  geom.setIndex(idx);geom.computeBoundingBox();geom.computeBoundingSphere();
  if(detail)layers.set(i,{mat:i,geo:geom});
  else layers.set(i?'玻璃':'鈑金',{mat:civicMaterials[i],geo:geom});
 });
 return layers;
}

// All levels share one source in stock. Near buses are consolidated by actual
// material, preserving apertures, per-part roughness and illuminated UV signs.
function prepare(row,stage,time){
 const key=row.key+'/'+stage;
 const known=stock.get(key);
 if(known)return known;
 const fallback=row.family==='coach'?simplerBus:row.family==='local'?simplerLocal:simplerAuto;
 const maker=stage===0?requestFamily(row):fallback;
 if(!maker)return null;
 const raw=maker(row.id,stage===2,row.series);
 accessory(raw,row.extra,stage);
 const source={key,stage,layers:bake(raw,stage===0),refs:0,touched:time,coats:new Set()};
 stock.set(key,source);
 return source;
}
function retire(item,stage){
 const slot=item.slots[stage];
 if(!slot)return;
 if(stage===0){
  for(const a of item.entries){if(a.root.children.length)a.root.clear()}
 }else{
  for(const mesh of slot.objects){
   mesh.removeFromParent();mesh.dispose();
  }
 }
 slot.source.refs--;
 item.slots[stage]=null;
}
function sweep(time){
 const unused=[];
 for(const s of stock.values()){
  if(s.refs){s.touched=time;continue}
  unused.push(s);
 }
 if(!unused.length)return;
 unused.sort((a,b)=>b.touched-a.touched);
 for(let i=0;i<unused.length;i++){
  const s=unused[i];
  if(i<(mobile?3:7)&&time-s.touched<(mobile?2800:6400))continue;
  for(const {mat,geo} of s.layers.values()){
   geo.dispose();
   if(mat.map){mat.map.dispose();mat.dispose()}
   else if(s.stage===0)mat.dispose();
  }
  for(const mat of s.coats)mat.dispose();
  stock.delete(s.key);
 }
}
function claim(row,stage,time){
 if(row.slots[stage])return true;
 const s=prepare(row,stage,time);
 if(!s)return false;
 s.refs++;
 const slot={source:s,objects:[]};row.slots[stage]=slot;
 if(stage===0)return true;
 for(const [part,{mat,geo}] of s.layers){
  const mesh=new T.InstancedMesh(geo,mat,row.entries.length);
  mesh.name='交通 · '+row.key+' · '+part+' L'+stage;
  mesh.userData={batch:row.key,stage,body:part==='鈑金',inside:row.inside};
  mesh.receiveShadow=true;mesh.castShadow=!mobile&&!mat.transparent&&!mat.map;
  mesh.visible=false;mesh.count=0;
  slot.objects.push(mesh);row.holder.add(mesh);
 }
 return true;
}
function closeUp(a,row){
 const body=new T.Group(),{source}=row.slots[0];
 for(const {mat,geo} of source.layers.values()){
  const surface=coat(mat,a.c);
  source.coats.add(surface);
  const mesh=new T.Mesh(geo,surface);
  mesh.name='交通 · '+row.key+' · L0';mesh.receiveShadow=true;
  mesh.castShadow=!mobile&&!mat.transparent&&!mat.map;
  body.add(mesh);
 }
 a.root.add(body);
}
function sync(row){
 // Commit an entire row at once. A pending texture/model never creates a
 // frame with a vehicle missing, nor a doubled body in the same parking bay.
 let high=0,mid=0;
 for(const a of row.entries){
  if(a.stage===0){
   high++;if(!a.root.children.length)closeUp(a,row);
  }else{
   if(a.stage===1)mid++;
   if(a.root.children.length)a.root.clear();
  }
  a.root.visible=a.stage===0;
  a.root.userData.stage=a.stage;
 }
 if(!high)retire(row,0);
 if(!mid)retire(row,1);
 for(let stage=1;stage<=2;stage++){
  for(const mesh of row.slots[stage]?.objects||[]){
   let i=0;
   for(const a of row.entries)if(a.stage===stage){
    mesh.setMatrixAt(i,a.mx);
    if(!mesh.material.map)mesh.setColorAt(i,a.tone);
    i++;
   }
   mesh.count=i;mesh.visible=i>0;
   if(i){
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();mesh.computeBoundingBox();
   }
  }
 }
}
export function networkFleet(group){
 const holder=new T.Group(),rows=new Map(),count={};
 const district={rows,group,holder,active:false};
 holder.name='交通 · 分區車隊';
 function park(kind,m,c,inside){
  const id=shapeFor(kind,m,count),extra=kind==='sBox'||kind==='sHelmet'?kind:'';
  const series=id==='coach3'?seriesOrder[(count.coach3=(count.coach3??-1)+1)%seriesOrder.length]:0;
  const key=id+series+extra,slot=key+'/'+Number(inside);
  if(!rows.has(slot)){
   const family=bus.includes(id)?'coach':locals.has(id)?'local':'passenger';
   const bike=scooters.includes(id);
   const cut=(mobile?.45:1)*(family==='coach'?46:bike?22:32);
   const outer=(mobile?.56:1)*(family==='coach'?154:bike?68:95);
   rows.set(slot,{holder,key,id,series,extra,inside,family,cut,outer,entries:[],slots:[null,null,null]});
  }
  const row=rows.get(slot),tone=new T.Color(c);
  const root=new T.Group();root.matrix.copy(m);root.matrixAutoUpdate=false;
  root.name='交通 · '+key+' · 近景';
  root.userData={anchor:true,kind,civic:id,series,inside,stage:2,colour:tone.toArray().map(Math.fround)};
  holder.add(root);
  row.entries.push({root,mx:m,tone,c,p:new T.Vector3().setFromMatrixPosition(m),stage:2});
 }
 // The coast streamer calls dispose() on every direct child before removing
 // an unloaded kerb block. This releases references, not shared source assets.
 holder.dispose=()=>{
  districts.delete(district);
  for(const r of rows.values())for(let i=0;i<3;i++)retire(r,i);
  for(const o of holder.children)if(o.isInstancedMesh)o.dispose();
  holder.clear();rows.clear();
 };
 function finish(){
  if(!rows.size||districts.has(district))return;
  const time=performance.now();
  for(const r of rows.values()){
   claim(r,2,time);sync(r);
   if(r.inside)ground(holder,r.entries.map(a=>[a.mx,a.c]),r.id);
  }
  group.add(holder);districts.add(district);
 }
 return {park,finish,dispose:holder.dispose};
}

const inverse=new T.Matrix4(),eye=new T.Vector3();
let nextSweep=0;
function enabled(group,area){
 for(let node=group;node;node=node.parent){
  if(!node.visible)return false;
  if(node===area)return true;
 }
 return false;
}
// Call once after district visibility and streaming, before rendering. Use
// parent-local coordinates because a station forecourt can have an origin
// several kilometres from the regional world origin.
export function updateNetworkFleet(area,cam){
 const candidates=[],changed=new Set();
 const now=performance.now(),deadline=now+(mobile?1.4:3.2);
 for(const d of districts){
  const active=enabled(d.group,area);
  if(!active&&!d.active)continue;
  d.active=active;
  if(active){
   d.group.updateWorldMatrix(true,false);
   inverse.copy(d.group.matrixWorld).invert();
   eye.copy(cam.position).applyMatrix4(inverse);
  }
  for(const row of d.rows.values()){
   for(const a of row.entries){
    const dist=active?a.p.distanceToSquared(eye):Infinity;
    if(dist>(row.outer+(a.stage===1?7:0))**2){
     if(a.stage!==2){a.stage=2;changed.add(row)}
     continue;
    }
    const near=dist<(row.cut+(a.stage===0?4:0))**2;
    candidates.push({row,a,dist,near});
   }
  }
 }
 // Service the closest vehicles first. Cold generation is staggered, while
 // already constructed shared templates switch immediately on the same frame.
 candidates.sort((a,b)=>a.dist-b.dist);
 let close=0;
 function use(row,stage){
  if(!row.slots[stage]&&!stock.has(row.key+'/'+stage)&&performance.now()>deadline)return false;
  return claim(row,stage,now);
 }
 for(const {row,a,dist,near} of candidates){
  let stage=2;
  if(dist<(row.cut+18)**2)requestFamily(row);
  if(near&&close<(mobile?3:24)&&use(row,0)){stage=0;close++}
  else if(use(row,1))stage=1;
  else if(a.stage===0)stage=0;
  if(stage!==a.stage){a.stage=stage;changed.add(row)}
 }
 for(const r of changed)sync(r);
 if(now>nextSweep){sweep(now);nextSweep=now+650}
}
export function fleetReport(){
 const levels=[0,0,0],kinds={},models={},registry=[];
 for(const d of districts){
  for(const r of d.rows.values())for(const a of r.entries){
   const kind=a.root.userData.kind;
   kinds[kind]=(kinds[kind]||0)+1;
   models[r.key]=(models[r.key]||0)+1;
   levels[a.stage]++;
  }
 }
 for(const {key,refs} of stock.values())registry.push({key,refs});
 return {districts:districts.size,levels,kinds,models,registry};
}
