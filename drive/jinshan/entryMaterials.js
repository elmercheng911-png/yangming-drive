import {courtFinish,footwayCover} from './courtFinish.js';
// Palace study. The mask is rasterised from the first two kilometres of
// the driven alignment and existing district batches; no placed geometry.
import * as T from '../vendor/three.module.min.js';
const {floor,min,max,hypot,round}=Math;
const x0=-4660,z0=6020,W=1920,H=1200;
function bakeField(g,group){
 const pixels=new Uint8Array(W*H*4),span=g.stations,origin=span[g.spawns[0].index];
 const sat=v=>min(1,max(0,v));
 // Road elevations are stored locally with 12.5 cm
 // quantisation. Red stores the top of the solid mass, green the grade,
 // blue canopy shade, alpha the study mask. One pixel is one metre.
 let carry=0;
 for(let i=g.spawns[0].index;i<span.length&&span[i]-origin<=2002;i++){
  const m=span[i]-origin;
  if(m<carry)continue;
  carry=m+3.75;
  const a=g.route[i],x=round(a[0]-x0),z=round(a[2]-z0);
  for(let y=z-204;y<=z+204;y+=3)for(let j=x-204;j<=x+204;j+=3){
   const dx=j-x,dz=y-z,d2=dx*dx+dz*dz;if(d2>204**2)continue;
   const mask=255-min(255,floor(Math.sqrt(d2)*1.245));
   let k=(y*W+j)*4;
   for(let t=0;t<3;t++,k+=W*4)for(let h=k;h<k+12;h+=4){
    if(pixels[h+2]>=mask)continue;
    pixels[h+2]=mask;pixels[h+1]=round(8*a[1]);
    pixels[h+3]=round(255*sat((mask-9)/83));
   }
  }
 }
 // Reuse the temporary nearest-station channel for low-frequency crown
 // occlusion, complementing the high-frequency direct-light shadow map.
 for(let i=2;i<pixels.length;i+=4)pixels[i]=0;
 let trees=0;
 group.traverse(o=>{
  const crowns=o.userData.crownSources;
  if(!crowns)return;
  delete o.userData.crownSources;
  for(const item of crowns){
   const p=item.m.elements;
   const x=item.x-x0,z=item.z-z0;
   if(x<8||x>=W-8||z<8||z>=H-8||!pixels[(floor(z)*W+floor(x))*4+3])continue;
   const r=min(6.4,max(1.1,hypot(p[0],p[2])*o.userData.crownWidth));
   for(let v=floor(z-r);v<z+r;v++)for(let u=floor(x-r);u<x+r;u++){
    const d=((v+.5-z)**2+(u+.5-x)**2)/(r*r);
    if(d>1)continue;
    const k=(v*W+u)*4+2;
    pixels[k]=max(pixels[k],round(255*(1-d)**2));
   }
   trees++;
  }
 });
 let count=0;
 group.traverse(o=>{
  if(!o.isInstancedMesh||o.geometry.type!=='BoxGeometry'||!o.material?.isMeshStandardMaterial||o.material.transparent)return;
  const p=o.instanceMatrix.array;
  for(let i=0;i<o.count*16;i+=16){
   const x=p[i+12]-x0,y=p[i+13],z=p[i+14]-z0;
   if(x<=0||x>=W||z<=0||z>=H||!pixels[4*(floor(z)*W+floor(x))+3])continue;
   const high=Math.abs(p[i+5]),w=hypot(p[i],p[i+2]),d=hypot(p[i+8],p[i+10]);
   if(high<1.25||min(w,d)<.055||max(w,d)>102||w*d<.22)continue;
   const roof=min(255,max(0,round((y+high*.5)*3)));
   const a=p[i]/w,b=p[i+2]/w;
   const dx=.54+.5*(Math.abs(p[i])+Math.abs(p[i+8]));
   const dz=.54+.5*(Math.abs(p[i+2])+Math.abs(p[i+10]));
   for(let v=max(0,floor(z-dz));v<=min(H-1,z+dz);v++)for(let u=max(0,floor(x-dx));u<=min(W-1,x+dx);u++){
    const X=u+.5-x,Z=v+.5-z;
    if(Math.abs(X*a+Z*b)>.5*w+.21||Math.abs(X*b-Z*a)>.5*d+.21)continue;
    const k=(v*W+u)*4;pixels[k]=max(roof,pixels[k]);
   }
   count++;
  }
 });
 const map=new T.DataTexture(pixels,W,H);
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.magFilter=map.minFilter=T.LinearFilter;
 map.needsUpdate=true;map.name='至善路｜街廓遮擋與道路高程';
 return {map,count,trees};
}

const header=`
uniform sampler2D estBlocks;
uniform float estWet,estNight,estSnow,estGate;
varying vec3 estP;
const vec2 estPitch=vec2(1./1920.,1./1200.);
float estOcclusion(vec2 p,float h,vec2 d){
 float dy=max(0.,texture2D(estBlocks,p+estPitch*d).r*85.-h);
 return dy/(dy+length(d)+.1);
}
`;
const setup=`
 vec2 esUv=(estP.xz-vec2(-4660.,6020.))*estPitch;
 vec4 esSite=texture2D(estBlocks,esUv);
 float esMask=estGate*esSite.w*(1.-smoothstep(115.,210.,length(vViewPosition)));
 float esBase=estP.y-esSite.y*31.875;
 float esHumid=estWet*(1.-estSnow);
`;
const facade=`
 float esAO=0.,esPorosity=0.,esDamp=0.;
 vec3 esGrain=vec3(.5);
 vec2 esWear=vec2(0.);
 vec3 esWorldNormal=normalize(cross(dFdx(estP),dFdy(estP))+vec3(1e-13));
 vec3 esAbs=abs(esWorldNormal);
 vec2 esFace=esAbs.y>.74?estP.xz:vec2(esAbs.x>esAbs.z?estP.z:estP.x,estP.y);
 vec2 esDx=dFdx(esFace),esDy=dFdy(esFace);
 float esClose=1.-smoothstep(.026,.124,max(length(esDx),length(esDy)));
 if(esMask>.001){
  vec2 eCtr=esUv+esWorldNormal.xz*estPitch*1.24;
  float h=estP.y+.35;
  vec2 side=esAbs.y>.74?vec2(.86,.51):normalize(esWorldNormal.xz+vec2(1.e-6));
  vec2 across=vec2(side.y,-side.x);
  esAO=.25*(estOcclusion(eCtr,h,side*3.2)+estOcclusion(eCtr,h,across*2.85)
        +estOcclusion(eCtr,h,-across*2.85)+estOcclusion(eCtr,h,esAbs.y>.74?-side*3.2:side*9.8));
  esAO=min(.92,esAO+.36*esSite.b*(1.-smoothstep(1.,6.,esBase)))*esMask;
  vec2 v=esFace*vec2(.69,.085);
  vec3 run=textureGrad(grit,v,esDx*vec2(.69,.085),esDy*vec2(.69,.085)).rgb;
  esGrain=textureGrad(grit,esFace*2.71,esDx*2.71,esDy*2.71).rgb;
  vec3 bloom=textureGrad(grit,esFace*.103,esDx*.103,esDy*.103).rgb;
  float drip=smoothstep(.56,.91,run.r*.54+run.g*.15+bloom.b*.31);
  float splash=(1.-smoothstep(-.25,.75+.33*run.r,esBase))*(1.-esAbs.y);
  float stain=clamp(.67*splash+.36*drip+.12*bloom.b,0.,1.);
  esPorosity=(1.-smoothstep(.205,.352,esGrain.r*.6+esGrain.b*.4))*esClose;
  esDamp=esHumid*clamp(.24+.38*esAbs.y+.35*drip+.28*splash+.21*run.g,0.,1.);
  #if EST_KIND==3
   diffuseColor.rgb*=mix(vec3(1.),vec3(.90,.948,.936),stain*esMask);
  #elif EST_KIND==2
   float corrosion=drip*drip*smoothstep(.46,.78,run.g);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.73,.49,.36),corrosion*esMask);
   diffuseColor.rgb*=1.+esMask*(.13*(esGrain.g-.5)-.09*stain);
  #else
   vec3 tarnish=mix(vec3(.74,.677,.53),vec3(.50,.61,.368),smoothstep(.37,.66,bloom.r));
   diffuseColor.rgb*=mix(vec3(1.),tarnish,stain*esMask*.72);
   float textureGain=.19*(bloom.g-.49)+.125*(run.r-.55)+.24*(esGrain.b-.51)-.25*esPorosity;
   diffuseColor.rgb*=1.+esMask*(textureGain-.09*esDamp);
  #endif
  esWear=esMask*esClose*(esGrain.rg-.5);
 }
`;
const finish=`
 #if EST_KIND==2
 roughnessFactor=mix(roughnessFactor,clamp(.365+.19*(esGrain.g-.5)+.17*esPorosity-.184*esDamp,.12,.62),esMask);
 #elif EST_KIND==3
 roughnessFactor=mix(roughnessFactor,.172+.093*esGrain.r-.09*esDamp,esMask);
 #else
 roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor+.125*(esGrain.g-.54)-.33*esDamp,.26,.98),esMask);
 #endif
`;
const occlusion=`
 reflectedLight.indirectDiffuse*=1.-.68*esAO;
 reflectedLight.indirectSpecular*=1.-.47*esAO;
`;

const finishNormal=`
 #if EST_KIND!=3
  vec3 estViewN=vec3(esWear.x,esWear.y,esWear.x*.37+esWear.y*.61);
  normal=normalize(normal+mat3(viewMatrix)*estViewN*(EST_KIND==2?.071:.168)*(1.-esDamp*.66));
 #endif
`;
const windows=`
  if(esMask>.01){
   vec3 viewRay=reflect(normalize(estP-cameraPosition),esWorldNormal);
   float blocked=0.;
   for(int k=0;k<8;k++){
    float slope=3.+float(k)*float(k)*1.18;
    float wall=texture2D(estBlocks,esUv+estPitch*viewRay.xz*slope).r*85.;
    blocked=max(blocked,smoothstep(.0,2.15,wall-estP.y-viewRay.y*slope)*step(.07,wall));
   }
   float glare=pow(1.-clamp(abs(dot(esWorldNormal,normalize(estP-cameraPosition))),0.,1.),4.);
   // Vary transmittance by the existing bay, with a recessed edge and shielded head.
   vec2 frameDist=min(zGlaze.xy,1.-zGlaze.xy);
   float edgeFade=1.-smoothstep(0.,.046,min(frameDist.x,frameDist.y));
   float cover=1.-smoothstep(.05,.54,frameDist.y+.23*(1.-zGlaze.y));
   float drape=step(.61,zGlaze.z)*smoothstep(.44-zGlaze.z*.36,.48-zGlaze.z*.36,zGlaze.y);
   float blind=.76+.15*sin(zGlaze.x*43.+7.*zGlaze.z)+.09*sin(zGlaze.x*85.);
   float daub=texture2D(grit,esFace*vec2(2.15,.33)).r;
   vec3 indoor=vec3(.057,.074,.066)*(1.-estNight*.91)*(1.-.36*cover);
   indoor+=vec3(.188,.172,.129)*drape*blind*(1.-estNight*.93);
   float ref=.21+.59*glare;
   vec3 face=mix(outgoingLight,indoor,(.05+.73*drape+.24*zGlaze.z)*(1.-ref));
   face*=1.-.47*edgeFade-.19*cover+.094*(daub-.5);
   outgoingLight=mix(outgoingLight,face*mix(vec3(1.),vec3(.45,.54,.56),blocked*(.56+.27*glare)),esMask);
  }
`;
const foliage=`
 float esStem=1.-smoothstep(.15,2.45,esBase);
 float esFresh=.5+.28*sin(dot(estP,vec3(1.78,.87,1.14)))+.22*sin(dot(estP,vec3(-4.13,2.95,1.44)));
 vec3 esTuber=mix(vec3(.918,1.04,.965),vec3(1.18,1.057,.791),esFresh);
 diffuseColor.rgb*=mix(vec3(1.),esTuber*(1.-.185*esStem-.13*esSite.b*(1.-smoothstep(1.,4.,esBase))),esMask*(1.-estSnow));
`;
function wrap(m,mode,uniforms){
 const compile=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-entry-v4-'+mode;
 m.onBeforeCompile=function(s,r){
  compile.call(this,s,r);
  const f=s.fragmentShader;
  if(!f.includes('#include <roughnessmap_fragment>')&&mode!==4)return;
  let kind=mode;
  if(mode===0){
   if(!/varying vec3 (site|wallP|vSurface|worldPt|atGlass)|varying vec2 (paver|tileXY)/.test(f))return;
   if(f.includes('atGlass'))kind=3;
   else kind=m.metalness>.25?2:1;
  }
  Object.assign(s.uniforms,uniforms);
  s.vertexShader='varying vec3 estP;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #ifdef USE_INSTANCING
      estP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #else
      estP=(modelMatrix*vec4(transformed,1.)).xyz;
    #endif
    #include <project_vertex>`);
  let frag='#define EST_KIND '+kind+'\n'+header+f;
  if(kind===4){
   frag=frag.replace('#include <alphatest_fragment>','#include <alphatest_fragment>'+setup+foliage);
  }else{
   frag=frag.replace('#include <roughnessmap_fragment>',setup+facade+'\n#include <roughnessmap_fragment>')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>'+finish)
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>'+finishNormal)
    .replace('#include <aomap_fragment>','#include <aomap_fragment>'+occlusion);
   if(kind===3){
    s.vertexShader='varying vec3 zGlaze;\n'+s.vertexShader.replace('#include <project_vertex>',`
     #ifdef USE_INSTANCING
      zGlaze=vec3(position.xy+.5,fract(dot(instanceMatrix[3].xyz,vec3(.311,1.729,.937))));
     #else
      zGlaze=vec3(.5);
     #endif
     #include <project_vertex>`);
    frag='varying vec3 zGlaze;\n'+frag.replace('#include <opaque_fragment>',windows+'\n#include <opaque_fragment>');
   }
  }
  s.fragmentShader=courtFinish(s,frag,kind);
 };
 m.needsUpdate=true;
}
export function entryMaterials(group,geo,world,U){
 if(!globalThis.palaceStudy||geo.id!=='jinshan')return;
 const field=bakeField(geo,group),covered=footwayCover(group,geo);
 const uniforms={estBlocks:{value:field.map},estWet:U.wet,estNight:U.night,estSnow:U.snow,estGate:{value:1}};
 const used=new Set();
 group.traverse(o=>{
  const m=o.material;
  if(!o.isMesh||!m||m.userData.civic||used.has(m)||m.transparent||o===world.road)return;
  const leaves=m.isMeshLambertMaterial&&o.isInstancedMesh&&o.geometry.attributes.flex;
  if(!leaves&&(!m.isMeshStandardMaterial||!o.isInstancedMesh&&!o.geometry.attributes.asphalt))return;
  if(m.isMeshPhysicalMaterial||m.map&&!leaves)return;
  used.add(m);wrap(m,leaves?4:0,uniforms);
 });
 geo.entryMaterials={sources:field.count,trees:field.trees,channels:used.size,covered};
 return ()=>{uniforms.estGate.value=globalThis.palaceStudy?1:0};
}
