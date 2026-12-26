import * as T from '../../vendor/three.module.min.js';
import {riderLight,rideRig} from '../../ride/closeup.js';
import {canopyShadow} from '../../ride/canopyShadow.js';

// Sample the measured outline continuously. Interpolation is limited at
// changes of slope so the narrow waist and the rolled top keep their sizes.
export function formShield(rows){
 const last=rows.length-1,out=[];
 const slope=(i,k)=>(rows[i+1][k]-rows[i][k])/(rows[i+1][0]-rows[i][0]);
 function derivative(i,k){
  if(i===0||i===last)return slope(i?last-1:0,k);
  const a=slope(i-1,k),b=slope(i,k);
  return a*b<=0?0:2*a*b/(a+b);
 }
 for(let i=0;i<last;i++){
  const a=rows[i],b=rows[i+1],dh=b[0]-a[0],steps=Math.ceil(dh/.009);
  for(let j=0;j<steps;j++){
   const t=j/steps,z=t*t*(3-2*t);
   out.push(a.map((v,k)=>!k?v+t*dh:v+(b[k]-v)*z+dh*t*(1-t)*
    ((1-t)*derivative(i,k)-t*derivative(i+1,k))));
  }
 }
 out.push(rows[last]);
 return out;
}

const header=`
uniform samplerCube rideCube;
uniform sampler2D instrumentFace;
uniform sampler2D behindPanel;
uniform vec4 shieldRect;
uniform vec2 focalPixels;
uniform float rideGloss,shieldClock,shieldRain;
uniform vec3 faceCentre,faceUp,faceNormal,rigPoint[10];
uniform vec2 faceSize;
varying mat3 shieldFrame;
varying vec3 sheet;
vec3 beadHash(vec2 v){
 vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1237,.1099));
 p+=dot(p,p.zxy+19.19);
 return fract((p.xxy+p.yxx)*p.zyx);
}
// A fixed lattice on the physical shield, independent of the helmet lens.
vec3 beads(vec2 point,float frequency,float slide){
 vec2 p=frequency*point;
 float column=floor(p.x);
 vec3 speed=beadHash(vec2(column,7.3));
 p.y+=shieldClock*slide*(.45+speed.y)*step(.81,speed.x);
 vec3 seed=beadHash(floor(p));
 vec2 d=fract(p)-.5-(seed.xy-.5)*.48;
 d.y*=1.-.41*step(.81,speed.x);
 float rad=.05+.163*seed.b;
 float width=clamp(length(fwidth(p))*.39,.017,.25);
 float h=(1.-smoothstep(rad-width,rad+width,length(d)))*
  smoothstep(.012,.34,shieldRain)*step(seed.r,.16+.74*shieldRain);
 return vec3(h*d/max(.035,rad),h);
}
float partHit(vec3 p,vec3 r,vec3 a,vec3 b,float radius,float stopAt){
 vec3 v=b-a,o=a-p,u=v-r*dot(v,r);
 float k=clamp(-dot(o,u)/max(.0000001,dot(u,u)),0.,1.);
 vec3 d=o+k*v;
 float t=clamp(dot(d,r),0.,stopAt);
 return 1.-smoothstep(radius-.001,radius+.001+.012*t,length(d-t*r));
}
float housing(vec3 o,vec3 r,vec3 extent){
 vec3 inv=1./(r+mix(vec3(-.00001),vec3(.00001),step(vec3(0.),r)));
 vec3 a=(-extent-o)*inv,b=(extent-o)*inv;
 vec3 start=min(a,b),end=max(a,b);
 return step(max(0.,max(start.x,max(start.y,start.z))),min(end.x,min(end.y,end.z)));
}
`;
const surface=`
 vec2 planeCoords=vec2(sheet.x,(sheet.y-1.2)*1.104);
 vec3 bead=vec3(0.);
 if(shieldRain>.005){
  bead=beads(planeCoords,67.,1.13)+.58*beads(planeCoords+vec2(.03,.024),119.,.27);
 }
 // Small die variations are tied to the panel, not to screen coordinates.
 vec2 slope=vec2(sin(sheet.x*103.+sheet.y*39.),cos(sheet.y*118.-sheet.x*34.))*.00145;
 vec3 moldedNormal=normalize(normal+shieldFrame*vec3(slope,0.));
 normal=normalize(moldedNormal+shieldFrame*vec3(.59*bead.xy,0.));
 roughnessFactor=.077+.058*bead.z;
`;
const shade=`
 // Unpolarized dielectric Fresnel at the air/polycarbonate interface.
 vec3 Vsheet=normalize(vViewPosition);
 float ci=clamp(dot(Vsheet,normal),.0001,1.);
 float eta=1.586;
 float ct=sqrt(1.-(1.-ci*ci)/(eta*eta));
 float rs=(ci-eta*ct)/(ci+eta*ct),rp=(eta*ci-ct)/(eta*ci+ct);
 float F=.5*(rs*rs+rp*rp);
 // Sum internal returns between the two surfaces. The colour buffer behind
 // the shield already holds the transmitted scene, including the road BRDF.
 float Fsheet=2.*F/(1.+F);
 float through=(1.-Fsheet)*exp(-(.056+.084*bead.z)/ct);
 vec3 front=reflectedLight.directSpecular*(1.52-.52*F);
 vec3 reflection=reflectedLight.indirectSpecular*1.54;
 if(rideGloss>.5){
  vec3 rayView=reflect(-Vsheet,normal);
  vec3 ray=inverseTransformDirection(rayView,viewMatrix);
  vec3 localRay=normalize(rayView*shieldFrame);
  float spread=length(fwidth(ray));
  float mip=clamp(log2(1.+spread*98.)+.37+.44*bead.z,.45,5.);
  vec3 sky=textureLod(rideCube,ray,mip).rgb;
  // This secondary ray is in bike coordinates. Only the front of the TFT
  // emits. Its surround, mounting tower and rails occlude the reflection.
  vec3 Q=sheet-faceCentre;
  mat3 axes=mat3(vec3(1.,0.,0.),faceUp,faceNormal);
  vec3 o=Q*axes,d=localRay*axes;
  float t=-o.z/(d.z+(d.z<0.?-.00001:.00001));
  vec2 coord=.5+(o.xy+t*d.xy)/faceSize;
  vec2 border=(.5-abs(coord-.5))*faceSize;
  float show=step(.001,t)*smoothstep(.035,.15,-d.z)*smoothstep(-.0008,.001,min(border.x,border.y));
  vec3 lcd=textureLod(instrumentFace,clamp(coord,.0,1.),1.24).rgb;
  float stopAt=show>.01?t:2.;
  float box=housing(o+vec3(0.,0.,.025),d,vec3(.096,.0645,.0235));
  box=max(box,housing(sheet-vec3(0.,1.145,-.571),localRay,vec3(.095,.0835,.047)));
  float block=partHit(sheet,localRay,rigPoint[0],rigPoint[0]+vec3(0.,.01,-.04),.155,stopAt);
  for(int i=0;i<2;i++){
   float s=2.*float(i)-1.;
   block=max(block,partHit(sheet,localRay,rigPoint[3+i],rigPoint[5+i],.058,stopAt));
   block=max(block,partHit(sheet,localRay,rigPoint[5+i],rigPoint[7+i],.05,stopAt));
   block=max(block,partHit(sheet,localRay,vec3(s*.1,1.396,-.494),vec3(s*.113,1.31,-.537),.009,stopAt));
   block=max(block,partHit(sheet,localRay,vec3(s*.113,1.31,-.537),vec3(s*.11,1.143,-.615),.009,stopAt));
  }
  vec3 surround=textureLod(rideCube,vec3(.04,.95,-.22),5.5).rgb*vec3(.043,.046,.052);
  sky=mix(sky,surround,max(box,block));
  sky=mix(sky,.88*lcd+.34*surround,show*(1.-block));
  reflection=sky*Fsheet;
 }
 vec3 correction=vec3(0.);
 if(shieldRect.z>0.){
  // Snell displacement through a 3.8 mm sheet. Parallel faces restore the
  // incident direction at the second boundary, with a lateral offset.
  vec3 insidePC=refract(-Vsheet,moldedNormal,1./eta);
  vec3 offset=.0038*(insidePC/max(.25,-dot(moldedNormal,insidePC))+
                    Vsheet/max(.14,dot(Vsheet,moldedNormal)));
  vec2 bend=(offset.xy-offset.z*Vsheet.xy/max(.17,Vsheet.z))/
            max(.15,vViewPosition.z);
  // A curved water-air boundary on the outer face redirects the exit ray.
  vec3 liquid=refract(-Vsheet,normal,1./1.333);
  vec3 flatFilm=refract(-Vsheet,moldedNormal,1./1.333);
  bend+=.26*(liquid.xy-flatFilm.xy);
  vec2 stepPx=clamp(focalPixels*bend,vec2(-21.),vec2(21.));
  vec2 uv0=(gl_FragCoord.xy-shieldRect.xy)/shieldRect.zw;
  vec4 src=texture2D(behindPanel,uv0);
  vec4 bent=texture2D(behindPanel,uv0+stepPx/shieldRect.zw);
  // The support posts and TFT are on the rider's side of the panel.
  // Reject offsets which pull them into the refracted image of the road.
  float sameLayer=1.-smoothstep(.25,.65,abs(src.a-bent.a));
  vec3 throughGlass=mix(src.rgb,bent.rgb,sameLayer);
  correction=(throughGlass*exp(vec3(-.060,-.012,.016)/ct)-src.rgb)*through;
  // Forward scattering through a sunlit panel is distinct from reflected
  // sunlight. Evaluate at the shield with the same moving tree depth map.
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   vec3 lightDir=directionalLights[0].direction;
   float mu=clamp(dot(-Vsheet,lightDir),0.,1.);
   if(mu>.695&&dot(moldedNormal,lightDir)<0.){
    vec4 sunSample=vDirectionalShadowCoord[0];
    float exposure=rideSunVisibility(directionalShadowMap[0],sunSample.xyz/sunSample.w,
                          directionalLightShadows[0].shadowBias);
    vec3 small=beadHash(floor(planeCoords*1130.));
    float veil=(.017*pow(mu,12.)+.071*pow(mu,45.))*(.81+.37*small.y+1.8*bead.z);
    correction+=exposure*directionalLights[0].color*veil;
   }
  #endif
 }
 float attenuation=1.-through;
 diffuseColor.a=attenuation;
 // Straight-alpha output preserves the energy of a glint on a clear panel.
 outgoingLight=(front+reflection+correction+vec3(.001,.002,.0026)*ci)/max(.001,attenuation);
`;
export function touringOptics(glass,rim,display){
 const mat=new T.MeshPhysicalMaterial({color:0x060709,transparent:true,side:T.DoubleSide,
  depthWrite:false,roughness:.077,metalness:0,ior:1.586});
 const q=display.quaternion;
 const uniforms={instrumentFace:{value:display.material.map},
  behindPanel:{value:null},shieldRect:{value:new T.Vector4()},focalPixels:{value:new T.Vector2()},
  faceCentre:{value:display.position.clone()},faceNormal:{value:new T.Vector3(0,0,1).applyQuaternion(q)},
  faceUp:{value:new T.Vector3(0,1,0).applyQuaternion(q)},
  faceSize:{value:new T.Vector2(display.geometry.parameters.width,display.geometry.parameters.height)},
  rigPoint:{value:rideRig}};
 mat.forceSinglePass=true;
 mat.customProgramCacheKey=()=>'mt800-tour-pc-1';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,riderLight,uniforms);
  s.vertexShader='varying mat3 shieldFrame; varying vec3 sheet;\n'+s.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nsheet=position;shieldFrame=mat3(modelViewMatrix);');
  s.fragmentShader=header+s.fragmentShader
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+surface)
   .replace('#include <opaque_fragment>',shade+'\n#include <opaque_fragment>');
  canopyShadow(s);
 };
 glass.material.dispose();glass.material=mat;
 // Snapshot just the rectangle occupied by the lens in the linear HDR pass.
 // A distinct texture prevents feedback while reading the background.
 const pv=new T.Matrix4(),corner=new T.Vector3(),origin=new T.Vector2();
 glass.geometry.computeBoundingBox();
 const bounds=glass.geometry.boundingBox;
 mat.addEventListener('dispose',()=>uniforms.behindPanel.value?.dispose());
 glass.onBeforeRender=(renderer,_scene,camera)=>{
  const rect=uniforms.shieldRect.value,rt=renderer.getRenderTarget();
  rect.set(0,0,0,0);
  // The garage MSAA image isn't resolved during onBeforeRender. Use the
  // optical fallback there and keep refraction on the single-sample road pass.
  if(riderLight.rideGloss.value<.5||!rt||rt.samples>0||rt.isWebGLCubeRenderTarget)return;
  pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(glass.matrixWorld);
  let l=rt.width,r=0,b=rt.height,t=0;
  for(let j=0;j<8;j++){
   corner.set((j&1?bounds.max:bounds.min).x,(j&2?bounds.max:bounds.min).y,
              (j&4?bounds.max:bounds.min).z).applyMatrix4(pv);
   const x=(.5+.5*corner.x)*rt.width,y=(.5+.5*corner.y)*rt.height;
   l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);
  }
  if(l>=rt.width||r<=0||b>=rt.height||t<=0)return;
  l=Math.max(0,Math.floor(l)-24);b=Math.max(0,Math.floor(b)-24);
  r=Math.min(rt.width,Math.ceil(r)+24);t=Math.min(rt.height,Math.ceil(t)+24);
  let texture=uniforms.behindPanel.value;
  if(!texture||texture.type!==rt.texture.type||texture.image.width>rt.width||texture.image.height>rt.height||r-l>texture.image.width||t-b>texture.image.height){
   const w=Math.min(rt.width,Math.max(texture?.image.width||0,Math.ceil((r-l)/256)*256));
   const h=Math.min(rt.height,Math.max(texture?.image.height||0,Math.ceil((t-b)/256)*256));
   texture?.dispose();texture=new T.FramebufferTexture(w,h);
   texture.type=rt.texture.type;texture.minFilter=texture.magFilter=T.LinearFilter;
   uniforms.behindPanel.value=texture;
  }
  const {width,height}=texture.image,pr=camera.projectionMatrix.elements;
  origin.set(Math.min(rt.width-width,l),Math.min(rt.height-height,b));
  uniforms.focalPixels.value.set(.5*pr[0]*rt.width,.5*pr[5]*rt.height);
  rect.set(origin.x,origin.y,width,height);
  renderer.copyFramebufferToTexture(texture,origin);
 };
 glass.receiveShadow=true;glass.castShadow=false;
 rim.material.dispose();
 rim.material=new T.MeshPhysicalMaterial({color:0x77919e,roughness:.123,metalness:0,
  ior:1.586,clearcoat:.71,clearcoatRoughness:.105,transparent:true,opacity:.67,depthWrite:false});
 rim.receiveShadow=true;
 rim.renderOrder=1;
}
