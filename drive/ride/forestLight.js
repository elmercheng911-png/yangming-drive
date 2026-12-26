// Sunlit air in the 96 m directional shadow volume around the rider.
// Integrate along each eye ray in metres, before the helmet projection.
import * as T from '../vendor/three.module.min.js';

const screen=`
varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;

const march=`
#include <packing>
varying vec2 v;
uniform sampler2D depthT, crown;
uniform mat4 rayToWorld, lightSpace;
uniform vec3 eye;
uniform float nearZ, farZ;
float visibilityAt(vec3 p){
 float z=unpackRGBAToDepth(textureLod(crown,p.xy,0.));
 return step(p.z-.0001,z);
}
void main(){
 float z=textureLod(depthT,v,0.).x;
 vec3 ray=(rayToWorld*vec4(2.*v-1.,1.,1.)).xyz;
 float limit=min(41.,length(ray)*nearZ/((1.-z)+z*nearZ/farZ));
 ray=normalize(ray);
 if(limit<=1.25){gl_FragColor=vec4(0.,0.,0.,limit);return;}
 vec3 origin=(lightSpace*vec4(eye,1.)).xyz;
 vec3 axis=mat3(lightSpace)*ray;
 // The shadow projection is orthographic. The transverse axis crosses
 // columns of sunlight even when the sun lies outside the image.
 vec2 crossRay=vec2(-axis.y,axis.x)/max(.00001,length(axis.xy));
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float stepM=(limit-1.25)/128.;
 float t=1.25+jitter*stepM;
 vec3 column=vec3(0.);
 for(int i=0;i<128;i++){
  vec3 p=origin+axis*t;
  float y=ray.y*t;
  // Aerosol concentration falls off above the canopy and in the distance.
  float w=exp2(-.059*t)*(1.-smoothstep(6.,14.,y))*smoothstep(1.25,4.,t);
  float open=visibilityAt(p);
  // Measure the nearby penumbra too. This keeps clear stretches of road
  // clear, and distinguishes gaps in a crown from a fully sunlit clearing.
  float side=fract(jitter+float(i)*.618034);
  vec2 d=crossRay*((side-.5)*7.4/96.);
  float field=visibilityAt(p+vec3(d,0.));
  column+=vec3(open,field,1.)*w;
  t+=stepM;
 }
 gl_FragColor=vec4(column*stepM,limit);
}`;

const resolve=`
varying vec2 v;
uniform sampler2D columns;
uniform vec2 texel;
void main(){
 vec4 centre=textureLod(columns,v,0.);
 vec3 flux=vec3(0.);
 float total=0.;
 // Denoise the stratified shadow samples without dragging sky illumination
 // onto a nearby branch or a foreground motorcycle.
 for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
  vec2 d=vec2(float(i),float(j));
  vec4 sampleAir=textureLod(columns,v+d*texel,0.);
  float w=exp2(-.53*dot(d,d)-abs(sampleAir.a-centre.a)*1.5/max(1.,centre.a*.125));
  flux+=w*sampleAir.rgb;
  total+=w;
 }
 flux/=total;
 float gap=max(0.,flux.x-flux.y);
 float shade=clamp(1.-flux.y/max(.001,flux.z),0.,1.);
 float light=.0011*flux.x+.0085*shade*flux.x+.037*gap;
 gl_FragColor=vec4(light,centre.a,0.,1.);
}`;

export const forestComposite=`
uniform sampler2D forestAir;
uniform float airGain;
vec3 sunThroughLeaves(vec3 color,vec2 uv,float range,float cosine){
 if(airGain<=0.||range<=1.25)return color;
 vec2 size=vec2(textureSize(forestAir,0));
 vec2 pos=uv*size-.5;
 ivec2 p=ivec2(floor(pos));
 vec2 f=fract(pos);
 float metres=min(41.,range),sum=0.,w=0.;
 for(int i=0;i<4;i++){
  ivec2 d=ivec2(i&1,i>>1);
  vec2 a=texelFetch(forestAir,clamp(p+d,ivec2(0),ivec2(size)-1),0).rg;
  vec2 k=mix(1.-f,f,vec2(d));
  float diff=abs(a.g-metres)/max(.38,.101*metres);
  float kDepth=k.x*k.y/(1.+diff*diff);
  sum+=a.r*kDepth;w+=kDepth;
 }
 float phase=.13+.66*pow(cosine,2.)+.78*pow(cosine,9.);
 float beam=airGain*phase*sum/max(.15,w);
 vec3 tint=sunTint*mix(vec3(1.19,.924,.59),vec3(1.),smoothstep(.17,.75,solar.y));
 // Limit the broad forward lobe near the disk. This preserves branch
 // silhouettes and the centre line seen through the illuminated air.
 return color+tint*(beam/(1.+1.67*beam));
}`;

export function forestLight(scene,U){
 const sun=scene.children.find(l=>l.isDirectionalLight&&l.castShadow);
 const width=960,height=540;
 const makeTarget=()=>new T.WebGLRenderTarget(width,height,{
   type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,
   magFilter:T.NearestFilter,minFilter:T.NearestFilter});
 const raw=makeTarget(),air=makeTarget();
 const uniforms={depthT:U.depthT,nearZ:U.nearZ,farZ:U.farZ,eye:U.eye,
  rayToWorld:U.rayToWorld,lightSpace:{value:sun?.shadow.matrix},crown:{value:null},
  columns:{value:raw.texture},texel:{value:new T.Vector2(1/width,1/height)}};
 const make=fragmentShader=>new T.ShaderMaterial({
   uniforms,vertexShader:screen,fragmentShader,depthWrite:false,depthTest:false});
 const gather=make(march),filter=make(resolve);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),gather);
 quad.frustumCulled=false;
 U.forestAir={value:air.texture};
 U.airGain={value:0};
 const smooth=T.MathUtils.smoothstep;
 function render(renderer,ortho,enabled){
  U.airGain.value=0;
  if(!enabled)return;
  const elevation=U.solar.value.y;
  const gain=U.transmission.value*smooth(elevation,.018,.128)*
    (1-smooth(U.cloud.value,.16,.86))*(1-U.night.value)*
    (1-.92*U.rain.value)*(1-U.snow.value)*(1-.81*U.mist.value)*
    (1.62-.93*smooth(elevation,.28,.92));
  if(!sun?.shadow.map||gain<.004)return;
  uniforms.crown.value=sun.shadow.map.texture;
  U.airGain.value=gain;
  quad.material=gather;renderer.setRenderTarget(raw);renderer.render(quad,ortho);
  quad.material=filter;renderer.setRenderTarget(air);renderer.render(quad,ortho);
 }
 return {render,dispose(){
  quad.geometry.dispose();filter.dispose();gather.dispose();air.dispose();raw.dispose();
  U.forestAir.value=null;U.airGain.value=0;
 }};
}
