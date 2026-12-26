// Short palace drive. Work in object metres and linear radiance. All of the
// detail stays attached to the panel even on tilted or rotating assemblies.
import {riderLight} from '../ride/closeup.js';
const micro=`
 uniform float studyWet,studyProbe;
 uniform samplerCube studyCube;
 varying vec3 surfaceMetric;
 vec4 palSeed(vec4 p){
  p=fract(p*.1031);
  p*=p+33.33;
  return fract((p+p)*p);
 }
 float palNoise(vec3 p){
  vec3 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 q=dot(b,vec3(1.,57.,117.))+vec4(0.,1.,57.,58.);
  vec4 a=mix(palSeed(q),palSeed(q+117.),f.z);
  return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y)-.5;
 }
 vec3 palBump(vec3 n,vec3 eye,float h){
  vec3 u=dFdx(eye),v=dFdy(eye);
  vec3 s=cross(v,n),t=cross(n,u);
  float det=dot(u,s);
  return normalize(n-sign(det)*(s*dFdx(h)+t*dFdy(h))/max(abs(det),1.e-11));
 }
`;
// Model years and colours use the existing game meshes and swatches. The
// older lacquer has a wider clear layer than the modern metallic coupe.
const paint=`
 float palWet=studyWet*(.63+.37*smoothstep(-.5,.5,(vec4(normal,0.)*viewMatrix).y));
 float palFlake=palNoise(surfaceMetric*793.)*palFocus;
 float palPeel=palNoise(surfaceMetric*214.)*palMid;
 float palMask=smoothstep(.085,.405,surfaceMetric.y);
 float palSkin=palNoise(surfaceMetric*9.2);
 roughnessFactor=clamp(roughnessFactor+.045+.056*palPeel+.091*palFlake+.028*palSkin-.048*palWet,.072,.41);
 diffuseColor.rgb*=mix(.74,1.024,palMask)*(1.+.41*palFlake+.076*palPeel-.096*palWet);
 normal=palBump(normal,-vViewPosition,(.000058*palPeel+.000019*palFlake+.00022*palSkin)*(1.-.56*palWet));
`;
const lacquer=`
 #ifdef USE_CLEARCOAT
  material.clearcoatRoughness=clamp(palFinish+.029*palPeel+.009*palSkin-.034*palWet+geometryRoughness,.048,.37);
  clearcoatNormal=normalize(mix(clearcoatNormal,normal,.56-.29*palWet));
  material.specularColor=mix(material.specularColor,vec3(.042)+.18*diffuseColor.rgb,.43);
  material.clearcoatF0=vec3(mix(.04,.0204,palWet));
 #endif
`;
const reflection=`
 if(studyProbe>.5){
  vec3 palV=normalize(vViewPosition);
  float palEdge=pow(1.-clamp(dot(palV,normal),0.,1.),5.);
  vec3 palR=inverseTransformDirection(reflect(-palV,normal),viewMatrix);
  vec3 palRadiance=textureLod(studyCube,palR,clamp(.915+6.5*material.roughness+geometryRoughness*12.-.58*palWet,.72,5.)).rgb;
  palRadiance/=1.+.09*max(0.,dot(palRadiance,vec3(.21,.72,.07))-1.);
  #ifdef USE_CLEARCOAT
   clearcoatSpecularIndirect=mix(clearcoatSpecularIndirect,palRadiance*(mix(.04,.0204,palWet)+(1.-mix(.04,.0204,palWet))*palEdge),.60);
  #endif
 }
`;
const metal=`
 float palBrush=palNoise(surfaceMetric*vec3(73.,873.,432.))*palFocus;
 float palSmear=palNoise(surfaceMetric*47.);
 roughnessFactor=clamp(roughnessFactor-.039+.17*palBrush+.067*palSmear-.036*studyWet,.075,.61);
 normal=palBump(normal,-vViewPosition,.000017*palBrush+.000063*palSmear);
`;
const rubber=`
 float palCrumb=palNoise(surfaceMetric*506.)*palFocus;
 float palWear=palNoise(surfaceMetric*31.);
 float palRadius=length(surfaceMetric.yz);
 float palLiner=(.5+.5*cos(palRadius*1740.))*palMid;
 float palSide=smoothstep(.048,.09,abs(surfaceMetric.x));
 float palDamp=studyWet*(.67+.26*palSide+.4*palWear);
 diffuseColor.rgb*=max(.3,1.36+.18*palCrumb+.19*palWear+.079*palLiner-.42*palDamp);
 roughnessFactor=clamp(.74-.29*palDamp-.061*palSide+.15*palCrumb+.064*palWear,.26,.89);
 normal=palBump(normal,-vViewPosition,(.000203*palCrumb+.00039*palWear+.000055*palLiner*palSide)*(1.-.36*palDamp));
`;
const windowPane=`
 float palAngle=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
 float palFresnel=.043+.945*pow(palAngle,5.);
 float palHaze=palNoise(surfaceMetric*17.)+.52*palNoise(surfaceMetric*61.);
 float palBead=smoothstep(.135,.4,palNoise(surfaceMetric*288.))*studyWet*palMid;
 normal=palBump(normal,-vViewPosition,.000078*palHaze+.00091*palBead);
 diffuseColor.rgb*=vec3(.58,.74,.76)*(1.-.3*palFresnel);
 diffuseColor.a=clamp(diffuseColor.a+.51*palFresnel+.14*palBead+.026*palHaze,.28,.98);
 roughnessFactor=clamp(.073+.043*palHaze+.032*palBead,.045,.139);
`;
const glassReturn=`
 if(studyProbe>.5){
  vec3 palR=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  vec3 radianceP=textureLod(studyCube,palR,clamp(.62+15.*geometryRoughness,0.,4.)).rgb;
  reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,radianceP*
    min(1.,palFresnel/max(.36,diffuseColor.a)),.84);
 }
`;
// Padded vinyl is grained, dull in the pores and polished along the ridges.
// Broader, filtered reflections of the side windows move with the driver's eye.
const dash=`
 float palPores=palNoise(surfaceMetric*588.)*palFocus;
 float palCrease=(abs(palNoise(surfaceMetric*178.))-.158)*palMid;
 float palPatina=palNoise(surfaceMetric*34.);
 float palSoft=(1.-smoothstep(.22,.52,metalnessFactor))*smoothstep(.22,.52,roughnessFactor);
 diffuseColor.rgb*=1.+palSoft*(.13+.18*palPores+.30*palCrease+.094*palPatina);
 roughnessFactor=clamp(roughnessFactor+palSoft*(-.069+.182*palPores-.14*palCrease+.064*palPatina),.105,.94);
 normal=palBump(normal,-vViewPosition,palSoft*(.000155*palPores+.00028*palCrease+.000135*palPatina));
`;
const trimReturn=`
 if(studyProbe>.5&&roadDay>.003){
  vec3 palV=normalize(vViewPosition);
  vec3 palW=inverseTransformDirection(reflect(-palV,normal),viewMatrix);
  vec3 palOpening=palW*s20Cab;
  float palAperture=max(smoothstep(.27,.84,-palOpening.z),.77*smoothstep(.55,.94,abs(palOpening.x)));
  palAperture*=smoothstep(-.15,.16,palOpening.y)*(1.-smoothstep(.43,.88,palOpening.y));
  float palEdge=pow(1.-clamp(dot(normal,palV),0.,1.),4.);
  vec3 returnLight=textureLod(studyCube,palW,2.46+3.*material.roughness).rgb;
  reflectedLight.indirectSpecular+=min(returnLight,vec3(1.8))*roadDay*palAperture*
    (.013+.078*palEdge)*(1.27-.63*material.roughness);
 }
`;
function coat(m,kind,code,after='',physical=''){
 const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-palace2km-'+kind;
 m.onBeforeCompile=function(s,renderer){
  prev.call(this,s,renderer);
  Object.assign(s.uniforms,{studyWet:riderLight.rideWet,studyProbe:riderLight.rideGloss,studyCube:riderLight.rideCube});
  s.vertexShader='varying vec3 surfaceMetric;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurfaceMetric=position;');
  s.fragmentShader=micro+s.fragmentShader
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     float palStep=length(fwidth(surfaceMetric));
     float palFocus=1.-smoothstep(.00062,.00248,palStep);
     float palMid=1.-smoothstep(.0016,.0061,palStep);
     ${code}`)
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n'+physical)
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+after);
 };
}
// Model the diffuser behind the clear outer PMMA. The original dynamic
// emissive uniform still controls braking, reverse and night running lights.
const lensPath=`
 vec2 prismP=vec2(abs(surfaceMetric.x),surfaceMetric.y);
 vec2 fluteGrid=prismP*vec2(207.,301.);
 vec2 lensAA=1.-smoothstep(vec2(.19),vec2(.49),fwidth(fluteGrid));
 vec2 prismFace=sin(6.283185*fluteGrid)*lensAA;
 vec2 compartment=vec2(.505,.693);
 float well=min(abs(prismP.x-.507),abs(prismP.x-.729));
 float strip=(prismP.y-.587)/.07433;
 float valley=abs(fract(strip)-.5);
 float bulb=exp(-pow(well*17.,2.)-pow(valley*2.72,2.));
 float flange=smoothstep(.36,.51,valley);
 float divider=smoothstep(.065,.086,well);
 float transmissionP=.63+.46*bulb-.37*flange-.14*divider;
 transmissionP+=.27*prismFace.y+.124*prismFace.x;
 float obscuration=smoothstep(.24,.4,prismP.x)*smoothstep(.54,.59,prismP.y)*(1.-smoothstep(.812,.85,prismP.y));
 diffuseColor.rgb*=mix(1.,transmissionP,obscuration);
 totalEmissiveRadiance*=mix(1.,(.23+.63*bulb)*transmissionP,obscuration);
 roughnessFactor=clamp(.186+.058*flange+.014*prismFace.x,.141,.253);
 normal=palBump(normal,-vViewPosition,.000044*(prismFace.y+.8*prismFace.x)+.0006*bulb);
`;
const lensGloss=`
 if(studyProbe>.5){
  vec3 dirLP=normalize(vViewPosition);
  vec3 rayLP=inverseTransformDirection(reflect(-dirLP,normal),viewMatrix);
  float outerLP=.037+.76*pow(1.-clamp(dot(dirLP,normal),0.,1.),5.);
  vec3 glintLP=textureLod(studyCube,rayLP,1.92).rgb;
  reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,glintLP*outerLP,.72);
 }
`;
export function palaceFinish(M,id,base){
 const sedan=id==='v960',gt=id==='gtr';
 const vehicles=['v960','gtr','tesla','porsche','ae86','gt'];
 if(!vehicles.includes(id))return;
 const clear=sedan?.161:gt?.123:.137;
 M.paint.clearcoat=sedan?.9:.975;
 M.paint.clearcoatRoughness=clear;
 M.paint.metalness=sedan?.48:gt?.285:M.paint.metalness;
 M.chrome.envMapIntensity=1.15;
 M.rubber.metalness=.004;
 // Each of these cars has a physical interior and cushions behind glazing.
 M.window.transparent=true;
 M.window.depthWrite=false;
 M.window.metalness=.12;
 M.window.opacity=sedan?.51:gt?.58:.54;
 M.window.forceSinglePass=true;
 coat(M.paint,'base'+id,paint,reflection,lacquer.replace('palFinish',clear.toFixed(3)));
 coat(M.chrome,'chrome',metal);
 coat(M.rubber,'tyre',rubber);
 coat(M.window,'glass',windowPane,glassReturn);
 if(sedan)for(const m of [M.led,M.brake,M.reverse])coat(m,'prism960',lensPath,lensGloss);
 if(gt)for(const m of [M.led,M.brake,M.ruby,M.reverse])coat(m,'ringR35',`
    vec2 lampP=vec2(abs(surfaceMetric.x),surfaceMetric.y);
    vec2 coreP=lampP-vec2(lampP.x<.575?.462:.708,.824);
    float around=atan(coreP.y,coreP.x);
    float rib=clamp(.5+.5*sin(around*36.),0.,1.);
    totalEmissiveRadiance*=.63+.29*rib;
    diffuseColor.rgb*=.67+.29*rib;
    roughnessFactor=.204+.05*rib;
 `,lensGloss);
 const patched=new Set();
 base.traverse(o=>{
  const m=o.material;
  if(!m?.userData?.studyCabin||patched.has(m))return;
  patched.add(m);coat(m,'dash',dash,trimReturn);
 });
}
