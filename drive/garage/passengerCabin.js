// Dynamic interiors for the five passenger models. Use actual steering,
// wiper and gauge transforms (including the right hand drive coupe).
import * as T from '../vendor/three.module.min.js';
import {nearCabinLight} from './tractorCabLight.js';

export function passengerCabin(id,body,rig){
 const crystal=body.getObjectByName('Instrument crystal');
 if(!crystal)return;
 let cabin=crystal;
 while(cabin.parent&&cabin.parent!==body)cabin=cabin.parent;
 const moving=new Set(),arms=[];
 const rhd=id==='ae86';
 body.traverse(o=>{
  if(o.isGroup&&Math.abs(o.rotation.x-(rhd?.902:.959))<.0001&&o.children[0]?.isGroup){
   arms.push(o);moving.add(o);
  }
 });
 arms.sort((a,b)=>a.position.x-b.position.x);
 for(const g of cabin.children)if(g.isGroup&&g.rotation.x<-.20)moving.add(g);
 const screen=body.worldToLocal(crystal.getWorldPosition(new T.Vector3()));
 const color=rhd?new T.Vector3(1,.46,.14):id==='tesla'?new T.Vector3(.84,.97,1.07):
              id==='porsche'?new T.Vector3(.53,.6,.64):new T.Vector3(.43,.52,.61);
 const profile={id,moving,color,screen};
 const cones=nearCabinLight(body,cabin,null,profile);
 const rot={value:new T.Matrix3()},day={value:0},materials=new Map();
 const orientation=new T.Quaternion(),frame=new T.Matrix4();
 // Isolate cabin-only materials; trim and chrome are also used on the
 // exterior, where an instrument shadow at world scale would be wrong.
 function instrumentFinish(m){
  if(materials.has(m))return materials.get(m);
  const base=m.onBeforeCompile,key=m.customProgramCacheKey(),v=m.clone();
  if(globalThis.palaceStudy)v.userData.studyCabin=true;
  v.customProgramCacheKey=()=>key+' / coast interior cones 1';
  v.onBeforeCompile=(shader,renderer)=>{
   base.call(v,shader,renderer);
   shader.uniforms.s20Cab=rot;shader.uniforms.roadDay=day;
   shader.fragmentShader='uniform mat3 s20Cab;uniform float roadDay;\n'+shader.fragmentShader.replace(
    '#include <opaque_fragment>',`
    vec3 nCab=(vec4(normal,0.)*viewMatrix).xyz*s20Cab;
    if(roadDay>.0001){
     vec3 eyeCab=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz*s20Cab);
     vec3 opening=reflect(-eyeCab,nCab);
     float shoulder=roughnessFactor*.31;
     float front=smoothstep(.54-shoulder,.92,-opening.z)
                *(1.-smoothstep(.147,.378+shoulder,abs(opening.y-.18)));
     float side=smoothstep(.59-shoulder,.97,abs(opening.x))
                *(1.-smoothstep(.163,.48+shoulder,abs(opening.y-.14)));
     float rim=pow(1.-clamp(dot(eyeCab,nCab),.0,1.),4.);
     float wrap=.033+.24*max(.0,dot(nCab,vec3(.0,.81,-.58)));
     float f=(front*.93+side*.81)*(.052+.061*rim)*(1.-roughnessFactor*.65);
     outgoingLight+=roadDay*(f*vec3(.87,.949,1.)+diffuseColor.rgb*wrap);
    }
    #include <opaque_fragment>`);
   cones.patch(shader,v);
  };
  materials.set(m,v);return v;
 }
 function install(o){
  if(arms.includes(o))return;
  if(o.isMesh&&o.material?.isMeshStandardMaterial&&!o.material.map)o.material=instrumentFinish(o.material);
  for(const child of o.children)install(child);
 }
 install(cabin);
 const update=rig.update;
 const optics=body.userData.coastalCabin={phase:0,spindles:arms.map(a=>a.position.toArray())};
 let lastAngle=rhd?1.504:1.413,retreat=false;
 rig.update=function(state){
  const out=update.call(this,state);
  if(state.view!==1)return out;
  const e=state.env;
  body.getWorldQuaternion(orientation);
  rot.value.setFromMatrix4(frame.makeRotationFromQuaternion(orientation));
  cones.update(e);
  day.value=globalThis.cineActive&&!e.studio?(1-.984*(e.night||0))*
    (1-.93*Math.max(e.sunCover||0,e.bore||0))*(1-.28*(e.rain||0)):0;
  if(arms.length===2){
   // Invert the actual rocker angle. Timing therefore follows each rig's
   // motor and its different parking/return behaviour on entering cover.
   const angle=Math.abs(arms[0].children[0].rotation.z);
   const cosPhase=1-((rhd?1.504:1.413)-angle)/(rhd?.704:.673);
   const f=Math.acos(T.MathUtils.clamp(cosPhase,-1,1))/(2*Math.PI);
   if(Math.abs(lastAngle-angle)>1e-7)retreat=angle>lastAngle;
   optics.phase=retreat?1-f:f;
   lastAngle=angle;
  }
  return out;
 };
}
