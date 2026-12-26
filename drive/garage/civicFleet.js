// World-space anchor matrices stay in their original district. Pack PBR factors
// by vertex to instance whole bodies without tinting rubber, lamps or trim.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {civicMaterials} from './cityLane.js';
import {makeAuto} from './civicAuto.js';
import {makeBus} from './civicBus.js';
import {makeLocal} from './civicLocal.js';
import {makeAuto as simplerAuto} from './middleAuto.js';
import {makeBus as simplerBus} from './middleBus.js';
import {makeLocal as simplerLocal} from './middleLocal.js';
import {coat} from './nearFinish.js';
const catalogue=new Map(),bus=['citybus','coach2','coach3'],scooters=['woo','jet','gogo'];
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
 rav4:[1.855,4.6,-1.39,1.3],wish:[1.72,4.635,-1.3515,1.3985],veryca:[1.57,4.155,-1.32,1.29],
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
function pack(id,far,series){
 const create=bus.includes(id)?makeBus:scooters.includes(id)||id==='veryca'?makeLocal:makeAuto;
 const mid=create===makeAuto?simplerAuto:create===makeBus?simplerBus:simplerLocal;
 const root=(far?create:mid)(id,far,series),parts=[[],[]],layers=new Map();
 root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material,g=o.geometry;
  if(m.map){
   layers.set('sign'+layers.size,{mat:m,geo:g.clone().applyMatrix4(o.matrixWorld)});
   return;
  }
  parts[+m.transparent].push({m,g,world:o.matrixWorld});
 });
 parts.forEach((list,i)=>{
  if(!list.length)return;
  const count=list.reduce((s,{g})=>s+g.attributes.position.count,0),geom=new T.BufferGeometry();
  for(const [key,size] of [['position',3],['normal',3],['tint26',3],['surface26',3],['opacity26',1]]){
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
  layers.set(i?'玻璃':'鈑金',{mat:civicMaterials[i],geo:geom});
 });
 return layers;
}
function build(id,series){
 const name=id+series;
 if(!catalogue.has(name))catalogue.set(name,[pack(id,false,series),pack(id,true,series)]);
 return catalogue.get(name);
}
export function civicFleet(group){
 const rows=new Map(),lod=[],count={};
 function park(kind,m,color,inside){
  let id=kind;
  if(kind==='tTaxi')id=m.elements[12]<-3049?'taxiAltis':'taxiWish';
  if(variants[kind]){
   const v=variants[kind],n=count[kind]??0;
   id=v[n%v.length];count[kind]=n+1;
   if(kind==='estate'&&Math.abs(m.elements[12]+3931)<1)id='veryca';
  }
  const series=id==='coach3'?[0,1,2,1,0,1,2,0,2,1,0][(count.coach3=(count.coach3??-1)+1)%11]:0;
  const k=id+'_'+Number(inside)+'_'+series;
  if(!rows.has(k))rows.set(k,{kind,id,inside,series,entries:[]});
  rows.get(k).entries.push([m,color]);
 }
 // Visible nearby vehicles retain separate window, lamp, cabin and paint
 // materials. More distant vehicles occupy exactly one of two compact batches.
 function finish(){
  for(const {id,kind,inside,series,entries} of rows.values()){
   const [mid,lo]=build(id,series),long=bus.includes(id),bike=scooters.includes(id);
   const key=id+series,create=long?makeBus:bike||id==='veryca'?makeLocal:makeAuto;
   const cut=(mobile?.52:1)*(long?46:bike?22:32),outer=long?154:bike?68:95;
   const groups=[null,mid,lo].map((level,j)=>{
    if(!level)return [];
    const meshes=[];
    for(const [part,{geo,mat}] of level){
     const o=new T.InstancedMesh(geo,mat,entries.length);
     o.name='交通 · '+key+' · '+part+' L'+j;
     o.userData={batch:key,stage:j,body:part==='鈑金',inside};
     o.castShadow=!mobile&&!mat.transparent&&!mat.map;o.receiveShadow=true;
     o.count=0;o.visible=false;group.add(o);meshes.push(o);
    }
    return meshes;
   });
   const parts=entries.map(([mx,c])=>{
    const root=new T.Group(),tone=new T.Color(c);
    root.matrix.copy(mx);root.matrixAutoUpdate=false;root.name='交通 · '+key+' · 近景';
    root.userData={anchor:true,kind,civic:id,series,inside,stage:-1,colour:tone.toArray().map(Math.fround)};
    group.add(root);
    return {root,mx,c,tone,p:new T.Vector3().setFromMatrixPosition(mx)};
   });
   function detailed(item){
    if(item.root.children.length)return;
    if(!bodies.has(key))bodies.set(key,create(id,false,series));
    const body=bodies.get(key).clone(true);
    body.traverse(o=>{
     if(!o.isMesh)return;
     const source=o.material;
     o.material=coat(source,item.c);
     o.receiveShadow=true;o.castShadow=!source.transparent&&!source.map&&!mobile;
    });
    item.root.add(body);
   }
   function update(cam){
    let changed=false;
    for(const item of parts){
     const {root,p}=item,meta=root.userData,old=meta.stage;
     const d=cam?p.distanceTo(cam.position):Infinity;
     const stage=!inside?2:d<(cut+(old===0?4:0))?0:d<(outer+(old===1?7:0))?1:2;
     if(stage===old)continue;
     meta.stage=stage;root.visible=stage===0;
     if(!stage)detailed(item);
     changed=true;
    }
    if(!changed)return;
    for(let j=1;j<=2;j++){
     for(const m of groups[j]){
      let i=0;
      for(const {root,mx,tone} of parts)if(root.userData.stage===j){
       m.setMatrixAt(i,mx);
       if(!m.material.map)m.setColorAt(i,tone);
       i++;
      }
      m.count=i;m.visible=i>0;
      if(i){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere()}
     }
    }
   }
   update(null);lod.push(update);
   if(inside)ground(group,entries,id);
  }
  rows.clear();
 }
 function update(cam){for(const refresh of lod)refresh(cam)}
 return {park,finish,update};
}
const bodies=new Map();
