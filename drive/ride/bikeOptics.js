// Convex motorcycle glass. The rider camera, steering, and bodies all use
// metres. Optical tuning is estimated, not a factory curvature measurement.
import * as T from '../vendor/three.module.min.js';
import {riderLight} from './closeup.js';

const V=T.Vector3;
const front=new V(0,0,1);
// Nominal chin camera at riding speed (standard landscape view). Set once
// on the parked bike. The glass remains fixed to its own fork from then on.
const eyeYZ={
 x350:[1.53,.285],
 cb350:[1.505,.317],cb200x:[1.504,.216],mt800:[1.532,.225],
 gogoro:[1.471,.353],meteor350:[1.485,.329],
 r18:[1.440,.335],super650:[1.461,.343],benelli:[1.499,.287]
};

function aperture(d,s){
 const r=d.mirror[3];
 return d.mirrorOutline?.map(([x,y])=>[s*x,y]) ||
   Array.from({length:60},(_,i)=>[r*Math.cos(i*Math.PI/30),r*Math.sin(i*Math.PI/30)]);
}

// A single shell with true spherical normals. Interpolate the non-circular
// ADV outlines radially so the rim follows the model's moulded bezel.
function cap(outline,R,s){
 const segments=outline.length,rings=10,verts=[0,0,0],normals=[0,0,1],edge=[0],idx=[];
 for(let k=1;k<=rings;k++){
  const f=k/rings;
  for(let i=0;i<segments;i++){
   const x=outline[i][0]*f,y=outline[i][1]*f,z=Math.sqrt(R*R-x*x-y*y);
   verts.push(x,y,z-R);normals.push(x/R,y/R,z/R);edge.push(f);
   const a=1+segments*(k-1)+i,b=1+segments*(k-1)+(i+1)%segments;
   if(k===1)idx.push(0,a,b);
   else idx.push(a-segments,a,b,b,b-segments,a-segments);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 // Fallback in case the browser rejects the high-resolution framebuffer.
 const uv=[],w=Math.max(...outline.map(p=>Math.abs(p[0]))),h=Math.max(...outline.map(p=>Math.abs(p[1])));
 for(let i=0;i<verts.length;i+=3)uv.push(.5-s*.245-.138*verts[i]/w,.5+.455*verts[i+1]/h);
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 g.setAttribute('aperture',new T.Float32BufferAttribute(edge,1));
 g.setIndex(idx);g.computeBoundingSphere();
 return g;
}

// Tilt the moulded bezels and the end of each stem as one rigid assembly.
// Blend back to zero on the support arm so there is no floating glass.
export function aimMirrors(fork,d,id){
 const [x,along,y,rad]=d.mirror,[eyeY,eyeZ]=eyeYZ[id];
 const p=fork.p,n=fork.n,v=new V();
 const R=d.mirrorOutline?1.032:.968;
 const pair=[];
 for(const s of [-1,1]){
  const outline=aperture(d,s);
  if(d.mirrorOutline&&s<0)outline.reverse();
  const outer=Math.max(rad,...outline.map(([u,v])=>Math.hypot(u,v)));
  const sag=R-Math.sqrt(R*R-outer*outer)+.0009;
  const pivot=new V(s*x,y,-along);
  // Bisector of the rider direction and the intended rearward field axis.
  const view=new V(0,eyeY,eyeZ).sub(pivot).normalize();
  const aim=new V(.080*s,-.042,1).normalize();
  const axis=view.add(aim).normalize();
  const q=new T.Quaternion().setFromUnitVectors(front,axis);
  const turn=new T.Quaternion();
  for(let j=0;j<p.length;j+=3){
   const dx=p[j]-pivot.x,dy=p[j+1]-y,dz=p[j+2]+along;
   if(Math.abs(dx)>outer+.054||Math.abs(dy)>outer+.054||Math.abs(dz)>.072)continue;
   const f=1-T.MathUtils.smoothstep(Math.hypot(dx,dy),outer+.013,outer+.054);
   if(f<=0)continue;
   turn.identity().slerp(q,f);
   v.set(dx,dy,dz).applyQuaternion(turn).add(pivot).toArray(p,j);
   v.fromArray(n,j).applyQuaternion(turn).toArray(n,j);
  }
  pair.push({s,R,outer,q,pivot:pivot.addScaledVector(axis,sag),outline,sag});
 }
 return pair;
}

const vertexShader=`
 attribute float aperture;
 uniform mat4 sunMatrix;
 varying vec3 viewRay,viewNormal,sunPoint,glassCoord;
 varying float nearEdge;
 void main(){
  // Subtract the eye before converting tiny surface offsets to float.
  vec4 P=modelViewMatrix*vec4(position,1.);
  viewRay=P.xyz;
  viewNormal=normalMatrix*normal;
  glassCoord=position;
  nearEdge=aperture;
  sunPoint=(sunMatrix*modelMatrix[3]).xyz+mat3(sunMatrix)*mat3(modelMatrix)*position;
  gl_Position=projectionMatrix*P;
 }`;

const fragmentShader=`
 #include <packing>
 uniform sampler2D rearLight,rearDepth,sunDepth;
 uniform mat3 toRear,fromGlass;
 uniform vec3 rearOffset,solar,sunTint,fogTint;
 uniform vec4 optics;
 uniform float transmission,visibility,hasShadow,shieldRain,mist;
 varying vec3 viewRay,viewNormal,sunPoint,glassCoord;
 varying float nearEdge;
 float rideSunVisibility(sampler2D shadowTex,vec3 p,float bias){
 if(any(greaterThan(abs(p-.5),vec3(.4999))))return 0.;
 vec2 texel=1./vec2(textureSize(shadowTex,0));
 vec2 centre=(floor(p.xy/texel)+.5)*texel;
 vec2 shift=(p.xy-centre)/texel;
 float blocked=0.,total=0.,dist=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 tap=vec2(float(x),float(y)),uv=centre+tap*texel;
  float depth=unpackRGBAToDepth(textureLod(shadowTex,uv,0.));
  float delta=(p.z+bias-depth)*314.;
  // Quadratic B-spline PCF, continuous across texels even when the sun
  // image magnifies a tiny break between the hand and the switchgear.
  vec2 d=abs(tap-shift),q=1.5-d;
  vec2 weight=mix(.75-d*d,.5*q*q,step(vec2(.5),d));
  float hit=weight.x*weight.y*smoothstep(-.001,.0025,delta);
  blocked+=hit;
  total+=hit*step(.45,delta);
  dist+=hit*max(0.,delta-.45);
 }
 if(total<.001)return clamp(1.-blocked,0.,1.);
 // Stable screen-independent disk. Keep opaque shade at full coverage.
 float radius=clamp(.00465*dist/total,.012,.093),soft=0.;
 vec2 axis=vec2(.528,.849);
 for(int i=0;i<16;i++){
  float r=radius*sqrt((float(i)+.5)/16.);
  float depth=unpackRGBAToDepth(textureLod(shadowTex,p.xy+axis*(r/96.),0.));
  soft+=step(depth,p.z+bias-(.043+1.3*r)/314.);
  axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
 }
 float exposed=1.-mix(blocked,soft/16.,.8*smoothstep(.012,.047,radius));
 // Remove isolated depth leaks before feeding a high radiance specular lobe.
 return exposed*smoothstep(.025,.175,exposed);
}



 vec2 projected(vec3 v){
  return vec2(.5)+optics.xy*v.xy/max(.01,-v.z);
 }
 float depthAt(vec2 st){
  float z=textureLod(rearDepth,st,0.).r;
  return optics.z/((1.-z)+optics.w*z);
 }
 // Intersect the actual reflected ray with the rear depth image. The
 // virtual pupil centres all rays; two re-projections correct astigmatism
 // and close-range parallax at the rider, helmet, rails and tunnel walls.
 vec2 traceRear(vec3 origin,vec3 dir,out float travel){
  vec2 at=projected(dir);
  for(int i=0;i<2;i++){
   float depth=depthAt(at);
   travel=max(.0,(depth+origin.z)/max(.02,-dir.z));
   at=projected(origin+dir*travel);
  }
  return at;
 }
 vec3 drops(vec2 p){
  vec2 grid=p*157.,cell=floor(grid);
  vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.1099,.1171));
  seed+=dot(seed,seed.zxy+41.17);
  seed=fract((seed.xxy+seed.yzz)*seed.zyx);
  vec2 v=fract(grid)-.5-(seed.xy-.5)*.53;
  float radius=.058+.151*seed.z;
  float blur=clamp(.5*length(fwidth(grid)),.015,.23);
  float wet=smoothstep(.06,.5,shieldRain)*step(seed.x,.12+.61*shieldRain);
  float h=wet*(1.-smoothstep(radius-blur,radius+blur,length(v)));
  return vec3(v*(h/radius),h);
 }
 void main(){
  vec3 I=normalize(viewRay),N=normalize(viewNormal);
  vec3 bead=drops(glassCoord.xy);
  // Keep the water perturbation tied to the glass, not the display.
  vec3 worldI=I*mat3(viewMatrix);
  vec3 water=(fromGlass*vec3(bead.xy,0.))*toRear;
  vec3 worldN=normalize(N*mat3(viewMatrix)+water*.023);
  vec3 ray=reflect(worldI,worldN);
  float distanceAlong;
  vec2 at=traceRear(rearOffset+fromGlass*glassCoord,toRear*ray,distanceAlong);
  vec2 footprint=vec2(textureSize(rearLight,0))*fwidth(at);
  float mip=clamp(log2(max(1.,.68*length(footprint)))+.13+1.16*bead.z,.22,3.6);
  vec3 L=textureLod(rearLight,clamp(at,.001,.999),mip).rgb;
  // Integrate the atmosphere on the secondary path only. Sky has already
  // been shaded as sky and must retain cloud/sky colours through the glass.
  float depth=depthAt(at);
  float haze=(1.-exp(-max(0.,distanceAlong-2.)*
   (.00049+min(.026,2.63/max(1.,visibility))+.007*mist*mist)))*step(depth,5400.);
  L=mix(L,fogTint,haze);
  float sunGap=length(ray-solar);
  float footprintRad=clamp(.5*length(fwidth(ray)),.00035,.006);
  if(hasShadow>.5&&transmission>.001&&sunGap<.13&&dot(worldN,solar)>.0){
   // Match the same moving canopy map, sun and tunnel visibility used
   // by the dials. The rear capture omits the disk to avoid double glare.
   float clear=rideSunVisibility(sunDepth,sunPoint,-.000047);
   float disk=1.-smoothstep(.00465-footprintRad,.00465+footprintRad,sunGap);
   float scatter=2.16*exp(-46.*sunGap)+5.4*exp(-128.*sunGap);
   L+=sunTint*transmission*clear*(disk*57.*step(5400.,depth)+scatter)*(1.-smoothstep(.075,.13,sunGap));
  }
  float angle=clamp(-dot(worldI,worldN),.0,1.);
  // Back-silvered glass: a dielectric first surface and two transmissions
  // through slightly green glass with repeated internal returns.
  float F=.042+.958*pow(1.-angle,5.);
  vec3 coating=vec3(.804,.852,.862);
  vec3 gain=F+(1.-F)*(1.-F)*coating/(1.-F*coating);
  gain*=1.-.27*smoothstep(.972,1.,nearEdge)-.16*bead.z;
  // Reserved alpha tag: this reflected light has already passed its own
  // visibility test. Never lay the forward road SSR over the returned ray.
  gl_FragColor=vec4(L*gain,.25);
 }`;

const fitted=new WeakMap();
export function mountMirrors(group,pair,rearMaterial){
 const lenses=[];
 fitted.set(group,lenses);
 for(const {s,R,outer,q,pivot,outline} of pair){
  const uniforms={
   rearLight:{value:null},rearDepth:{value:null},
   sunDepth:{value:null},sunMatrix:{value:new T.Matrix4()},hasShadow:{value:0},
   optics:{value:new T.Vector4()},toRear:{value:new T.Matrix3()},
   fromGlass:{value:new T.Matrix3()},rearOffset:{value:new V()},
   solar:{value:new V(0,1,0)},sunTint:{value:new T.Color()},
   transmission:{value:0},mist:{value:0},visibility:{value:8000},
   fogTint:{value:new T.Color()},shieldRain:riderLight.shieldRain
  };
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.FrontSide,toneMapped:false});
  const glass=new T.Mesh(cap(outline,R,s),rearMaterial);
  lenses.push([glass,material]);
  glass.position.copy(pivot);glass.quaternion.copy(q);
  glass.name=s<0?'Left convex glass':'Right convex glass';
  glass.userData.opticalRadius=R;
  glass.userData.apertureRadius=outer;
  glass.onBeforeRender=(_r,scene)=>{
   const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
   const shadow=sun?.shadow;
   uniforms.hasShadow.value=+(!!shadow?.map);
   if(shadow?.map){
    uniforms.sunDepth.value=shadow.map.texture;
    uniforms.sunMatrix.value.copy(shadow.matrix);
   }
  };
  group.add(glass);
 }
}

// Set the virtual entrance pupil behind this mirror, along its principal
// reflected ray. A spherical mirror's paraxial conjugate gives a small
// initial depth error for near objects; the shader corrects this per pixel.
const center=new V(),normal=new V(),chief=new V(),point=new V();
export function orient(camera,viewer,glass,uniforms){
 const {opticalRadius:R,apertureRadius:a}=glass.userData;
 center.setFromMatrixPosition(glass.matrixWorld);
 normal.copy(front).transformDirection(glass.matrixWorld);
 chief.subVectors(center,viewer.position);
 const distance=Math.max(.1,chief.length());
 chief.normalize().reflect(normal);
 const q=1/(1/distance+2/R);
 camera.position.copy(center).addScaledVector(chief,-q);
 camera.up.set(0,1,0).transformDirection(glass.matrixWorld);
 camera.lookAt(point.copy(center).add(chief));
 camera.near=q+.012;
 camera.fov=2*180/Math.PI*Math.min(1.31,.034+2*Math.asin(a/R)+Math.asin(Math.min(.86,a/distance)));
 camera.updateProjectionMatrix();
 camera.updateMatrixWorld();
 const m=uniforms.toRear.value.setFromMatrix4(camera.matrixWorldInverse);
 uniforms.fromGlass.value.setFromMatrix4(glass.matrixWorld).premultiply(m);
 uniforms.rearOffset.value.set(0,0,-q);
 const pr=camera.projectionMatrix.elements;
 uniforms.optics.value.set(.5*pr[0],.5*pr[5],camera.near,camera.near/camera.far);
}

export function createBikeCapture(renderer,scene,car,U){
 const clip=new T.Frustum(),vp=new T.Matrix4();
 const camera=new T.PerspectiveCamera(36,1,.1,8500);
 const targets=[];
 let mirrors=null,lenses=null,vehicle='';
 function target(index){
  const n=512;
  return targets[index]??=new T.WebGLRenderTarget(n,n,{
   type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
   depthTexture:new T.DepthTexture(n,n,T.UnsignedIntType)
  });
 }
 return (viewer,ultra)=>{
  if(vehicle!==car.vehicle){
   vehicle=car.vehicle;
   mirrors=car.group.getObjectByName('Mirrors');
   lenses=fitted.get(mirrors);
  }
  if(!lenses)return false;
  if(!ultra){
   for(const [glass] of lenses)glass.material=car.rearMaterial;
   for(const t of targets)t?.dispose();
   targets.length=0;
   return false;
  }
  const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace();
  const on=U.mirrorOn.value,disk=U.skyDisk.value,visible=mirrors.visible;
  clip.setFromProjectionMatrix(vp.multiplyMatrices(viewer.projectionMatrix,viewer.matrixWorldInverse));
  mirrors.updateWorldMatrix(true,true);
  // Draw the rider and gloves, including the side otherwise hidden from
  // the helmet. Hide only the two reflecting surfaces to prevent feedback.
  mirrors.visible=false;U.mirrorOn.value=0;U.skyDisk.value=0;
  try{
   for(let i=0;i<lenses.length;i++){
    const [glass,material]=lenses[i];
    if(!clip.intersectsObject(glass))continue;
    const rt=target(i),u=material.uniforms;
    glass.material=material;
    for(const k of ['solar','sunTint','transmission','mist','visibility','fogTint'])u[k]=U[k];
    u.rearLight.value=rt.texture;
    u.rearDepth.value=rt.depthTexture;
    orient(camera,viewer,glass,u);
    renderer.setRenderTarget(rt);
    renderer.render(scene,camera);
   }
  }finally{
   mirrors.visible=visible;U.mirrorOn.value=on;U.skyDisk.value=disk;
   renderer.setRenderTarget(previous,face);
  }
  return true;
 };
}
