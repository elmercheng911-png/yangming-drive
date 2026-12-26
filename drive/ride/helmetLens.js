// Helmet camera. Shade the pinhole scene first so ray depths, shadows and
// reflections stay in one space. Refraction and optics act on the lit image.
import * as T from '../vendor/three.module.min.js';
import {helmetWater} from './helmetWater.js';

const vertexShader=`varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const meter=`
uniform sampler2D source,lastExposure;
uniform float interval,night;
void main(){
 // Spot-weighted log luminance. Discard the sky at the top and gauges
 // at the bottom. Read the scene's existing mip chain, no CPU readback.
 float sum=0.,weight=0.;
 for(int i=0;i<35;i++){
  vec2 p=vec2(float(i%7)-3.,float(i/7)-2.);
  vec3 c=textureLod(source,vec2(.5,.54)+p*vec2(.115,.104),7.5).rgb;
  float w=1./(1.+.24*dot(p,p));
  sum+=w*log2(clamp(dot(c,vec3(.2126,.7152,.0722)),.008,1.12));
  weight+=w;
 }
 float goal=clamp((mix(-2.90,-5.15,night)-sum/weight)*.69,-.83,1.12);
 float old=texture2D(lastExposure,vec2(.5)).r;
 float k=interval<=0.?1.:1.-exp(-interval*(goal<old?6.8:2.75));
 gl_FragColor=vec4(mix(old,goal,k),0.,0.,1.);
}`;

const optical=`
varying vec2 v;
uniform sampler2D lit,exposure,depthT,source;
uniform mat4 previousClip;
uniform vec3 eyeDelta;
uniform mat4 rayToWorld;
uniform vec2 pixel;
uniform float clockT,nearZ,farZ,night,gold,rain,snow,speed,aspect,shutter;
${helmetWater}
float helmetLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
float distanceZ(vec2 p){
 float d=textureLod(depthT,p,0.).r;
 return nearZ/((1.-d)+nearZ*d/farZ);
}
vec3 sampleShutter(vec2 uv,float radial){
 vec3 c=textureLod(lit,uv,0.).rgb;
 float z=distanceZ(uv);
 // Bodywork, mirrors and gauges move with the camera. Keep their edges
 // clean even when the road is passing quickly underneath the bike.
 if(shutter<=.0||z<1.23)return c;
 vec3 point=(rayToWorld*vec4(uv*2.-1.,1.,1.)).xyz*z;
 vec4 was=previousClip*vec4(point+eyeDelta,1.);
 if(was.w<=nearZ)return c;
 vec2 motion=(was.xy*(.5/was.w)+.5-uv)*shutter;
 motion*=smoothstep(1.23,2.07,z)*(.74+.63*radial);
 float pixels=length(motion/pixel);
 if(pixels<.48)return c;
 motion*=min(1.,36./pixels);
 // Short shutter with a small readout delay from the top to the bottom row.
 // Reject foreground disocclusions, e.g. a mirror against passing trees.
 float weight=1.;
 for(int i=0;i<8;i++){
  float t=(float(i)-3.5)*.126;
  vec2 p=uv+motion*(t+.16*(.5-v.y));
  float w=(1.-1.9*t*t)*(1.-smoothstep(.065,.32,abs(distanceZ(p)-z)/z));
  c+=w*textureLod(lit,p,0.).rgb;
  weight+=w;
 }
 return c/weight;
}
void main(){
 vec3 rainGlass=vec3(0.);
 if(rain>.025)rainGlass=lensWater(v,aspect,rain*(1.-snow),clockT,abs(speed)*3.6);
 vec2 p=(v+rainGlass.xy)*2.-1.;
 // Inverse radial projection uses the displayed aspect, not the 4K buffer's.
 // Normalise at the image diagonal so every corner stays on the sensor.
 vec2 physical=p*vec2(aspect,1.);
 float r2=clamp(dot(physical,physical)/(1.+aspect*aspect),0.,1.);
 vec2 uv=.5+.5*p*(.665+.235*r2+.092*r2*r2);
 uv=clamp(uv,pixel,1.-pixel);
 vec3 c=sampleShutter(uv,r2);
 // Small lens MTF and wavelength differences at the very outside.
 vec2 lateral=p*pixel*(.63+1.09*r2)*r2;
 vec3 fringing=vec3(textureLod(lit,uv+lateral,0.).r,textureLod(lit,uv,0.).g,textureLod(lit,uv-lateral,0.).b);
 c=mix(c,fringing,.55*r2);
 c=max(vec3(0.),c+vec3(.94,.98,1.)*rainGlass.z*(1.-.80*night));
 float ev=texture2D(exposure,vec2(.5)).r;
 c*=exp2(ev)*(1.08+.57*night+.13*gold);
 // Slightly cooler shadow balance, warm highlights. Preserve bright sky and
 // texture in grey asphalt without crushing the blacks of leather sleeves.
 float y=helmetLuma(c);
 float hi=smoothstep(.14,.83,y);
 // Soften extremely high chroma, particularly retroreflective pigments.
 float green=max(.0,c.g-max(c.r,c.b));
 c.g-=green*.16;
 c=mix(vec3(y),c,.826+.066*hi);
 c*=mix(vec3(.94,.988,1.033),vec3(1.026,1.016,.99),hi);
 c*=mix(vec3(1.),vec3(.92,1.02,1.095),night);
 c*=1.-.30*r2-.17*r2*r2;
 // Lens veil at the edge of a bright opening. The HDR mip levels represent
 // off-axis light scattering on the sensor cover rather than a painted flare.
 vec3 veiling=textureLod(source,uv,6.3).rgb;
 c+=min(vec3(.05),max(vec3(0.),veiling-.33))*.098;
 c=clamp(c*(2.48*c+.041)/(c*(2.36*c+.59)+.145),0.,1.);
 c=pow(c,vec3(1.06-.055*night));
 gl_FragColor=vec4(c+vec3(.0012,.00165,.0022),1.);
 #include <colorspace_fragment>
 float noise=grain(gl_FragCoord.xy+fract(clockT*vec2(.36,.87))*173.);
 gl_FragColor.rgb+=noise*(.012+.017*night)*(1.-.65*hi);
}`;

export function createHelmetLens(U,w=3840,h=2160){
 const target=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});
 const lit=target(w,h),meters=[target(1,1),target(1,1)];
 const prevEye=new T.Vector3(),prevOrient=new T.Quaternion();
 const previousClip=new T.Matrix4(),eyeDelta=new T.Vector3();
 let lastTime=-1,lastAspect=0,next=0;
 const values={...U,lit:{value:lit.texture},source:U.colorT,
  exposure:{value:null},lastExposure:{value:null},interval:{value:0},
  previousClip:{value:previousClip},eyeDelta:{value:eyeDelta},
  aspect:{value:1},shutter:{value:0}};
 const material=fragmentShader=>new T.ShaderMaterial({uniforms:values,vertexShader,fragmentShader,depthTest:false,depthWrite:false});
 const optics=material(optical),metering=material(meter);
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),metering);
 plane.frustumCulled=false;
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 function finish(r,cam,time){
  const dt=time-lastTime;
  eyeDelta.subVectors(cam.position,prevEye);
  const continuous=lastTime>=0&&dt>.0001&&dt<.12&&lastAspect===cam.aspect&&
    eyeDelta.lengthSq()<16&&Math.abs(cam.quaternion.dot(prevOrient))>.992;
  values.aspect.value=cam.aspect;
  values.interval.value=continuous?dt:0;
  values.shutter.value=continuous?Math.min(1.5,(.0088+.004*U.night.value)/dt):0;
  values.lastExposure.value=meters[1-next].texture;
  values.exposure.value=meters[next].texture;
  plane.material=metering;
  r.setRenderTarget(meters[next]);r.render(plane,ortho);
  next=1-next;
  plane.material=optics;
  r.setRenderTarget(null);r.render(plane,ortho);
  prevEye.copy(cam.position);prevOrient.copy(cam.quaternion);
  previousClip.copy(U.relVP.value);
  lastAspect=cam.aspect;lastTime=time;
 }
 return {lit,finish,reset(){lastTime=-1},dispose(){
  plane.geometry.dispose();metering.dispose();optics.dispose();lit.dispose();
  for(const m of meters)m.dispose();
 }};
}
