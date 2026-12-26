// Exterior optics for the trailing camera. Shares a linear HDR cubemap with
// helmet paint. Lights still use the game's shadow map and per-frame weather.
import * as T from '../vendor/three.module.min.js';
import {trialDetail,riderLight} from './closeup.js';
import {canopyShadow} from './canopyShadow.js';
export const chaseLight={value:0};
const header=`
 uniform samplerCube chaseSky;
 uniform float chaseActive,chaseWet;
 varying vec3 chaseLocal;
`;
function decorate(m,kind){
 const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-trailing4-'+kind;
 m.onBeforeCompile=function(s,renderer){
  prev.call(this,s,renderer);
  canopyShadow(s);
  s.uniforms.chaseActive=chaseLight;
  s.uniforms.chaseSky=riderLight.rideCube;
  s.uniforms.chaseWet=riderLight.rideWet;
  s.vertexShader='varying vec3 chaseLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nchaseLocal=position;');
  s.fragmentShader=header+s.fragmentShader.replace('#include <normal_fragment_begin>',`
   if(chaseActive>.5){
    vec3 place=fract(floor(chaseLocal*930.)*vec3(.109,.111,.123));
    float facets=fract(dot(place,place.zxy+3.1)*42.)-.5;
    float filterM=1.-smoothstep(.0007,.003,length(fwidth(chaseLocal)));
    roughnessFactor=clamp(roughnessFactor*(1.-.29*chaseWet)+facets*.042*filterM,.073,.98);
    ${kind==='lens'?`
     vec2 dots=fract(chaseLocal.xy*143.);
     float cell=length(dots-.5);
     totalEmissiveRadiance*=.8+.68*(1.-smoothstep(.13,.46,cell));
    `:''}
   }
   #include <normal_fragment_begin>`).replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   if(chaseActive>.5){
    vec3 E=normalize(vViewPosition),R=inverseTransformDirection(reflect(-E,normal),viewMatrix);
    float rim=pow(1.-clamp(dot(normal,E),0.,1.),5.);
    float gloss=clamp(material.roughness,.084,.75);
    float mip=log2(1.+82.*gloss*gloss);
    vec3 sampleRGB=textureLod(chaseSky,R,mip).rgb;
    sampleRGB/=1.+.046*dot(sampleRGB,vec3(.21,.72,.07));
    vec3 fresnel=mix(material.specularColor,vec3(1.),rim);
    reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,
       sampleRGB*fresnel*${kind==='glass'?'1.32':'1.'},.81*(1.-smoothstep(.21,.58,gloss)));
    #ifdef USE_CLEARCOAT
     vec3 polish=textureLod(chaseSky,R,1.12-.44*chaseWet).rgb;
     clearcoatSpecularIndirect=mix(clearcoatSpecularIndirect,polish*(.044+.82*rim),.84);
    #endif
   }
  `);
 };
}
export function exterior(M,id,root){
 if(!trialDetail())return;
 // Each variant keeps its own silhouette. Apply the same illumination
 // model to the glass, reflector lenses and polished edges of each body.
 const glass=new Set([M.window,M.mirror]),lenses=new Set([M.ruby,M.led,M.brake,M.reverse,M.head]);
 const stages=new Set();
 root.traverse(o=>{
  const m=o.material;
  if(!o.isMesh||!m?.isMeshStandardMaterial||m.userData.helmetDetail||m.map||m.transparent||stages.has(m))return;
  stages.add(m);
  if(m!==M.paint&&!glass.has(m)&&!lenses.has(m)&&m.metalness<.48)return;
  decorate(m,glass.has(m)?'glass':lenses.has(m)?'lens':m===M.paint?'enamel':'metal');
 });
}

// Two-sided facade slabs trace the real polygon segment, including a
// concave block. The distant image is sampled from the live HDR probe.
export function lotHits(){
 const cells=new WeakMap(),mat=new T.Matrix4(),proxy={material:{color:new T.Color(1,1,1)}};
 const key=(x,z)=>x*8192+z;
 const paint=[0xbab1a4,0xb49a84,0x9ca7ab,0x7e888d,0xd0c9b4,0xb85833,0xabb8b3,0xbdb69e,0x808080,0x898481];
 const colors=paint.map(hex=>({color:new T.Color(hex)}));
 return (g,car,add)=>{
  if(!g?.coast||!g.lots)return;
  let grid=cells.get(g);
  if(!grid){
   cells.set(g,grid=new Map());
   for(const lot of g.lots){
    const [x,z,r]=lot;
    for(let i=Math.floor((x-r)/80);i<=Math.floor((x+r)/80);i++)
    for(let j=Math.floor((z-r)/80);j<=Math.floor((z+r)/80);j++){
     const k=key(i,j);
     if(!grid.has(k))grid.set(k,[]);
     grid.get(k).push(lot);
    }
   }
  }
  const gx=Math.floor(car.x/80),gz=Math.floor(car.z/80),seen=new Set();
  for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){
   for(const lot of grid.get(key(i,j))||[]){
    const [x,z,r,n,t,station,front,,q]=lot;
    if(seen.has(lot)||Math.hypot(car.x-x,car.z-z)>64+r||!q||t===8)continue;
    seen.add(lot);
    const h=lot[10]?.h||Math.max(3.25,n*(t===3?4.8:t===4?3.75:3.17)+(t===1?.83:.32));
    const a=front*2,b=(a+2)%q.length;
    const y=lot[11]??g.height(x+.05*(q[a]+q[b]),z+.05*(q[a+1]+q[b+1]));
    if(!Number.isFinite(y))continue;
    for(let k=0;k<q.length;k+=2){
     const f=(k+2)%q.length,u=.1*(q[f]-q[k]),v=.1*(q[f+1]-q[k+1]),w=Math.hypot(u,v);
     if(w<.5)continue;
     const X=x+.05*(q[f]+q[k]),Z=z+.05*(q[f+1]+q[k+1]);
     if(Math.hypot(X-car.x,Z-car.z)>45+.5*w)continue;
     mat.set(u,0,-.18*v/w,X,0,h,0,y+h*.5,v,0,.18*u/w,Z,0,0,0,1);
     add(proxy,0,mat.elements,colors[t]||colors[0]);
    }
   }
  }
 };
}
