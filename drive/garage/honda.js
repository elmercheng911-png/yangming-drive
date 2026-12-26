// exterior-camera-v2
import {aimMirrors,mountMirrors} from '../ride/bikeOptics.js';
// Metric, articulation-ready H'ness CB350. No pre-rendered vehicle images.
import * as T from '../vendor/three.module.min.js';
import {collect,coords} from './kit.js';
import {treadDress} from './tyreFinish.js';
import {build} from './singles.js';
import {speedometer} from './meter.js';
import {closeup,trialDetail} from '../ride/closeup.js';
const vector=p=>new T.Vector3(...coords(p));
const {floor,abs,max,min,ceil,hypot}=Math;

// Voxelise just once. Three different sample sizes let the paint reflect the
// room while darkening fin gaps, the chain, rim channels and other recesses.
function occlusion(parts){
 const unit=90,w=104,h=136,d=232,offset=[52,4,116],grid=new Uint8Array(w*h*d);
 for(const {p,idx} of Object.values(parts)){
  for(let j=0;j<idx.length;j+=3){
   const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3;
   const x=p[a]*unit+offset[0],y=p[a+1]*unit+4,z=p[a+2]*unit+offset[2];
   const ux=(p[b]-p[a])*unit,uy=(p[b+1]-p[a+1])*unit,uz=(p[b+2]-p[a+2])*unit;
   const vx=(p[c]-p[a])*unit,vy=(p[c+1]-p[a+1])*unit,vz=(p[c+2]-p[a+2])*unit;
   const N=max(1,ceil(max(abs(ux),abs(uy),abs(uz),abs(vx),abs(vy),abs(vz))*1.23));
   for(let r=0;r<=N;r++)for(let t=0;t<=N-r;t++){
    const u=r/N,v=t/N;
    const i=floor(x+ux*u+vx*v),k=floor(y+uy*u+vy*v),l=floor(z+uz*u+vz*v);
    if(i>=0&&i<w&&k>=0&&k<h&&l>=0&&l<d)grid[i+w*(k+l*h)]=255;
   }
  }
 }
 const levels=[];
 let A=grid,W=w,H=h,D=d;
 for(let n=1;n<=3;n++){
  const out=new Uint8Array((W>>1)*(H>>1)*(D>>1));
  let q=0;
  for(let z=0;z+1<D;z+=2)for(let y=0;y+1<H;y+=2)for(let x=0;x<W;x+=2){
   const i=x+W*(y+H*z),k=i+W*H;
   out[q++]=min(255,(A[i]+A[i+1]+A[i+W]+A[i+W+1]+A[k]+A[k+1]+A[k+W]+A[k+W+1])*.202);
  }
  A=out;W>>=1;H>>=1;D>>=1;
  const nx=W,ny=H,nz=D,step=1/(1<<n);
  levels.push((x,y,z)=>{
   x=x*step-.5;y=y*step-.5;z=z*step-.5;
   let i=floor(x),j=floor(y),k=floor(z);
   if(i<0||j<0||k<0||i>=nx-1||j>=ny-1||k>=nz-1)return 0;
   x-=i;y-=j;z-=k;
   const a=i+nx*(j+k*ny),b=a+nx*ny;
   return ((1-z)*((1-y)*(out[a]*(1-x)+out[a+1]*x)+y*(out[a+nx]*(1-x)+out[a+nx+1]*x))+
            z*((1-y)*(out[b]*(1-x)+out[b+1]*x)+y*(out[b+nx]*(1-x)+out[b+nx+1]*x)))/255;
  });
 }
 return (p,n)=>{
  const a=new Uint8Array(p.length/3);
  for(let i=0;i<p.length;i+=3){
   const x=p[i]*unit+offset[0],y=p[i+1]*unit+offset[1],z=p[i+2]*unit+offset[2];
   let t=0;
   for(let j=0;j<3;j++){
    const h=1.27*(2<<j);
    t+=levels[j](x+h*n[i],y+h*n[i+1],z+h*n[i+2]);
   }
   a[i/3]=255*max(.29,1-t*.29);
  }
  return new T.BufferAttribute(a,1,true);
 };
}
function material(lights){
 const detail=trialDetail();
 const mat=detail?new T.MeshPhysicalMaterial({side:T.DoubleSide,vertexColors:true,clearcoat:1,clearcoatRoughness:.09}):
  new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true});
 mat.userData.helmetDetail={value:0};
 mat.onBeforeCompile=s=>{
  s.uniforms.bulbs=lights;
  s.vertexShader='attribute vec3 finish;attribute float cavity;varying vec4 fcoat;varying vec3 localP;\n'+s.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n fcoat=vec4(finish,cavity);localP=position;');
  s.fragmentShader='uniform vec4 bulbs;varying vec4 fcoat;varying vec3 localP;\n'+s.fragmentShader
   .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=fcoat.x;')
   .replace('#include <roughnessmap_fragment>', `
    vec3 g=fract(floor(localP*1240.)*vec3(.105,.113,.121));
    g+=dot(g,g.zxy+33.33);
    float grain=fract((g.x+g.y)*g.z)-.5;
    ${detail?'grain*=.48*(1.-smoothstep(.00028,.00092,length(fwidth(localP))));':''}
    float roughnessFactor=clamp(fcoat.y+.034*grain,.045,1.);
    diffuseColor.rgb*=1.+grain*.12*fcoat.y;
    float code=floor(.5+fcoat.z*255.);
    if(code==1.)totalEmissiveRadiance=bulbs.x*vec3(1.,.011,.003);
    if(code==2.)totalEmissiveRadiance=bulbs.y*vec3(1.,.012,.003);
    if(code==3.)totalEmissiveRadiance=bulbs.z*vec3(.83,.91,1.);
    if(code==4.)totalEmissiveRadiance=bulbs.w*vec3(1.,.92,.81);
    if(code==1.||code==2.){
     vec2 inset=fract(localP.xy*vec2(210.,194.))-.5;
     float cell=1.-smoothstep(.17,.43,length(inset));
     float prism=mix(.38,1.6,cell);
     float detailFade=1.-smoothstep(.002,.008,length(fwidth(localP)));
     diffuseColor.rgb*=mix(1.,.67+.59*cell,detailFade);
     totalEmissiveRadiance*=mix(1.,prism,detailFade);
    }
   `)
   .replace('#include <aomap_fragment>',`
     reflectedLight.indirectDiffuse*=fcoat.w;
     reflectedLight.indirectSpecular*=mix(.10,1.,fcoat.w);
   `);
  if(detail)closeup(s,mat.userData.helmetDetail);
 };
 return mat;
}
function controlLabel(l){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 const face='bold 102px Arial,sans-serif';
 ctx.font=face;const px=ctx.measureText(l.s).width+15;
 c.width=ceil(px);c.height=136;
 ctx.font=face;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.strokeStyle='rgba(20,18,16,.66)';ctx.lineWidth=4;
 ctx.strokeText(l.s,c.width/2,69);ctx.fillStyle='#fff';ctx.fillText(l.s,c.width/2,69);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const m=new T.MeshStandardMaterial({map,color:new T.Color(...l.color),roughness:.26,metalness:.38,
   transparent:true,alphaTest:.09,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const plane=new T.Mesh(new T.PlaneGeometry(l.size*px/107,l.size*136/107),m);
 const n=vector(l.normal).normalize(),x=vector(l.up).cross(n).normalize(),y=n.clone().cross(x);
 plane.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,n));
 plane.position.copy(vector(l.p)).addScaledVector(n,l.depth);
 return plane;
}
function group(parent,name,p=[0,0,0]){
 const g=new T.Group();g.name=name;parent.add(g);g.position.copy(vector(p));return g;
}
export function honda(parent,rearMaterial=null){
 return motorcycleFrame(parent,rearMaterial,'cb350','Classic motorcycle',build,(fork,d)=>{
  const meter=speedometer(fork,d.dials[0]);
  return ({speed=0,travel=0,env={}})=>meter(speed*3.6,travel,env);
 });
}

// Shared wheel pivots, steering axis, surface occlusion and two rear views.
// The mesh builder and cockpit instruments are specific to the motorcycle.
export function motorcycleFrame(parent,rearMaterial,id,name,geometry,instruments){
 const {data:d,parts,labels}=collect(geometry,id);
 if(trialDetail())treadDress(parts,d,id);
 const opticalPair=rearMaterial&&trialDetail()?aimMirrors(parts.fork,d,id):null;
 const ao=occlusion(parts);
 const root=group(parent,name),lights={value:new T.Vector4(.012,.093,.17,0)};
 const finish=material(lights);
 const axis=group(root,'Headstock',d.axis);
 const pivot=group(axis,'Fork pivot'),aligned=group(pivot,'Fork frame');
 axis.rotation.x=d.rake;aligned.rotation.x=-d.rake;
 const fork=group(aligned,'Steering');fork.position.copy(axis.position).negate();
 const wheels=[];
 function wheel(parent,j){
  const center=[0,(j?-.5:.5)*d.wheelbase,d.radii[j]];
  const hub=group(parent,'Wheel hub',center),rim=group(hub,j?'Rear wheel':'Front wheel');
  hub.userData.axle=hub.position.clone();
  rim.position.copy(hub.position).negate();wheels.push(hub);return rim;
 }
 const mount={body:root,fork,front:wheel(fork,0),rear:wheel(root,1)};
 // Lever pivots and twist tube are children of the steering assembly.
 // Batched vertices remain in rest coordinates for paint and occlusion.
 const attachPivot=(key,at,title)=>{
  const hinge=group(fork,title,at),carrier=group(hinge,title+' rest frame');
  carrier.position.copy(hinge.position).negate();mount[key]=carrier;
  return hinge;
 };
 const twist=attachPivot('twist',d.grip,'Throttle tube');
 const levers=[0,1].map(i=>{
  const key='lever'+i,{path,radius}=parts[key];
  const pivot=attachPivot(key,path[0],i?'Front brake':(id==='gogoro'||id==='x350')?'Rear brake':'Clutch');
  return {pivot,radius,path:path.map(p=>vector(p).sub(pivot.position))};
 });
 for(const [name,{p,n,idx,rgb,f}] of Object.entries(parts)){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('finish',new T.Uint8BufferAttribute(f,3,true));
  geo.setAttribute('cavity',ao(p,n));geo.setIndex(idx);
  const batch=new T.Mesh(geo,finish);
  batch.name=name;batch.castShadow=batch.receiveShadow=true;
  mount[name].add(batch);
 }
 for(const l of labels)mount[l.part].add(controlLabel(l));
 const mirrors=group(fork,'Mirrors');
 if(opticalPair)mountMirrors(mirrors,opticalPair,rearMaterial);
 else
 for(const s of [-1,1]){
  const [x,y,z,r]=d.mirror;
  const glass=new T.Mesh(new T.CircleGeometry(r,60),rearMaterial||new T.MeshStandardMaterial({color:0xc7d2da,metalness:.92,roughness:.076}));
  glass.position.set(s*x,z,-y+.0008);
  const {uv,position}=glass.geometry.attributes;
  if(d.mirrorOutline){
   const path=d.mirrorOutline;
   for(let i=1;i<position.count;i++){
    const [u,v]=path[(i-1)%path.length];
    position.setXY(i,s*u,v);
    uv.setXY(i,.5+s*u/(2*r),.5+v/(2*r));
   }
   // Preserve the outward normal for the left mirror's reflected perimeter.
   if(s<0){
    const index=glass.geometry.index.array;
    for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]];
   }
   glass.geometry.computeBoundingSphere();
  }
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5-s*.245+(.5-uv.getX(i))*.276,.045+.91*uv.getY(i));
  mirrors.add(glass);
 }
 // The ADV cockpit is fixed to the fairing, unlike a bar-mounted cluster.
 const updateMeter=instruments(fork,d,id,root);
 function update(state={}){
  const {steer=0,travel=0,view=0,env={},input={}}=state;
  pivot.rotation.y=-steer;
  wheels.forEach((hub,j)=>{
   hub.rotation.x-=(travel+(j===1?(state.rearSpin||0):0))/d.radii[j];
   const dy=state.struts?.[j].deflection||0;
   hub.position.copy(hub.userData.axle);
   hub.position.y+=dy;
   if(!j)hub.position.z+=dy*Math.tan(d.rake);
  });
  mirrors.visible=!rearMaterial||view===1;
  finish.userData.helmetDetail.value=+(view===1||view===0&&!!state.env);
  const on=env.lights?1:0;
  lights.value.set(input.brake||input.hand?3.5:.014+on*.1,.082+on*.64,.13+on*2.1,0);
  updateMeter(state);
 }
 update();
 return {root,update,data:d,levers,twist,fork,pivot,id};
}
