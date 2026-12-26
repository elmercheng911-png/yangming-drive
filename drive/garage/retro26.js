// Revised classic motorcycle kit. Only visual batches and their PBR finishes
// are changed here. Rider anchors, physics, animation and cameras remain stock.
import * as T from '../vendor/three.module.min.js';
import {riderLight,trialDetail} from '../ride/closeup.js';
const lamps={
 // Head radius, bezel offset from head datum, dome rise. Tail radius,
 // offset relative to tail datum, rise and rake. Metres and radians.
 cb350:[.089,-.0005,.012,.049,-.001,.011,0],
 meteor350:[.09,.013,.015,.046,-.007,.011,0],
 super650:[.087,.023,.012,.044,-.009,.025,0],
 benelli:[.084,.009,.022,.04,-.017,.016,.281]
};
const compact=()=>typeof navigator!=='undefined'&&/Android|iPhone|iPad/.test(navigator.userAgent)||
 typeof location!=='undefined'&&new URLSearchParams(location.search).get('mobile')==='1';
function lens(parent,anchor,R,dy,depth,tail,tilt=0){
 const p=[0,0,depth],normal=[0,0,1],indices=[];
 const n=44,nr=7;
 for(let k=1;k<=nr;k++)for(let j=0;j<n;j++){
  const u=j*Math.PI*2/n,t=k/n,x=t*Math.cos(u),y=t*Math.sin(u);
  p.push(R*x,R*y,depth*(1-t*t));
  const nx=2*depth*x/R,ny=2*depth*y/R,q=1/Math.hypot(nx,ny,1);
  normal.push(nx*q,ny*q,q);
  const a=1+(k-1)*n+j,b=1+(k-1)*n+(j+1)%n;
  if(k===1)indices.push(0,a,b);
  else indices.push(a-n,a,b,a-n,b,b-n);
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geom.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 geom.setIndex(indices);
 const mat=new T.MeshPhysicalMaterial({color:tail?0x991c18:0xc1d6dd,roughness:tail?.18:.106,metalness:0,
  ior:1.51,transparent:true,opacity:tail?.145:.097,depthWrite:false,clearcoat:1,clearcoatRoughness:.086});
 const detailed=trialDetail();
 mat.customProgramCacheKey=()=>'classic26.lens.'+Number(detailed);
 mat.onBeforeCompile=shader=>{
  if(detailed)Object.assign(shader.uniforms,{retroCube:riderLight.rideCube,retroProbe:riderLight.rideGloss});
  shader.fragmentShader=(detailed?'uniform samplerCube retroCube;uniform float retroProbe;\n':'')+
   shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 rayV=normalize(vViewPosition);
   float edge26=pow(1.-clamp(dot(rayV,normal),0.,1.),5.);
   diffuseColor.a=clamp(diffuseColor.a+.47*edge26,.06,.59);
   ${detailed?`
    if(retroProbe>.5){
     vec3 lensR=inverseTransformDirection(reflect(-rayV,normal),viewMatrix);
     vec3 env26=textureLod(retroCube,lensR,1.54).rgb;
     outgoingLight+=env26*(.19+.47*edge26);
    }
   `:''}
   #include <opaque_fragment>`);
 };
 const dome=new T.Mesh(geom,mat);
 dome.name=tail?'Tail lamp diffuser':'Headlamp lens';
 dome.position.set(anchor[0],anchor[2]-dy*Math.sin(tilt),-anchor[1]-dy*Math.cos(tilt));
 dome.rotation.set(-tilt,tail?0:Math.PI,0);
 dome.receiveShadow=true;dome.renderOrder=1;parent.add(dome);
}
function surface(mat){
 const prev=mat.onBeforeCompile,detail=mat.isMeshPhysicalMaterial;
 mat.customProgramCacheKey=()=>'classic26.surface.'+Number(!!detail);
 mat.onBeforeCompile=function(shader,renderer){
  prev.call(this,shader,renderer);
  // Finish IDs are baked per vertex, separated at the material boundaries.
  // Lighting and clearcoat continue to use the existing weather reflection probe.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
   float aa26=1.-smoothstep(.00057,.0031,length(fwidth(localP)));
   if(code==6.){
    float pore26=grain*aa26;
    diffuseColor.rgb*=1.24+.28*pore26;
    roughnessFactor=clamp(roughnessFactor+.12*pore26,.39,.86);
   }else if(code==7.){
    diffuseColor.rgb*=1.+grain*.069*aa26;
    roughnessFactor=clamp(roughnessFactor-.013+.022*grain*aa26,.115,.37);
    ${detail?'enamel=max(enamel,.94*helmetDetail);polish=0.;':''}
   }else if(code==8.){
    diffuseColor.rgb*=1.17+grain*.14*aa26;
    roughnessFactor=clamp(roughnessFactor-.042+.051*grain*aa26,.63,.94);
   }
   #include <normal_fragment_begin>`);
 };
}
function crown(object,r,z){
 const a=object.geometry.attributes,xyz=a.position,coat=a.finish;
 for(let i=0;i<xyz.count;i++){
  const y=xyz.getY(i)-r,f=xyz.getZ(i)-z,h=Math.hypot(y,f);
  if(h<r*.73||coat.getX(i)>.1||coat.getY(i)<.63)continue;
  // Keep tread ribs within the tyre's nominal rolling circle, also at speed.
  if(h>r)xyz.setXYZ(i,xyz.getX(i),r+y*r/h,z+f*r/h);
  coat.setZ(i,8/255);
 }
 xyz.needsUpdate=coat.needsUpdate=true;
 object.geometry.computeBoundingBox();object.geometry.computeBoundingSphere();
}
export function retro26(id,shell,rig,M,helpers){
 const d=rig.bike?.data,t=lamps[id];
 if(!d||!t)return;
 const {root,fork}=rig.bike;
 const body=root.getObjectByName('body');
 if(!body?.material?.userData?.helmetDetail)return;
 surface(body.material);
 for(const [j,name] of ['front','rear'].entries()){
  const o=root.getObjectByName(name);
  if(o)crown(o,d.radii[j],(j?.5:-.5)*d.wheelbase);
 }
 if(!compact()){
  lens(fork,d.head,t[0],t[1],t[2],false);
  lens(root,d.tail,t[3],t[4],t[5],true,t[6]);
 }
}
