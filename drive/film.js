import {roadMeter,daylightContact} from './jinshan/palaceOptics.js';
// exterior-camera-v2
import {glassGLSL,glassUniforms,updateGlass} from './garage/windscreen.js';
import {cinemaGLSL} from './coast/cineGrade.js';
import {sr} from './dlss.js';
import {dxHost,prepareFrame} from './pack.js';
import {createBikeCapture} from './ride/bikeOptics.js';
import {rays} from './ride/rays.js';
import {rtxRays} from './ride/rtxRays.js';
import {createRayScene} from './ride/rtxScene.js';
import {createHelmetLens} from './ride/helmetLens.js';
import {riderLight} from './ride/closeup.js';
import {chaseLight} from './ride/chase.js';
import {droneAim} from './ride/drone.js';
import {movingClouds} from './ride/trialClouds.js';
import {forestLight,forestComposite} from './ride/forestLight.js';
import {createTrafficCapture} from './ride/trafficCapture.js';
import {flurry} from './ride/snow.js';
import {mobile} from './mobile.js';
// Linear scene buffer, local plane reflection, depth-based atmosphere and lens response.
import * as T from './vendor/three.module.min.js';
const V=T.Vector3;
const post=`
varying vec2 v;
uniform sampler2D colorT,depthT,billow,roadEV;
uniform mat4 rayToWorld;
uniform vec3 eye,solar,sunTint,fogTint,carPos,carDir;
uniform vec2 pixel,drift,sunUV;
uniform float lakeSurvey,nearZ,farZ,mist,rain,night,gold,wet,clockT,visibility,q,transmission,inside,beam,glass,snow,coastFilm;
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float depth(vec2 uv){
 float d=textureLod(depthT,uv,0.).x;
 return nearZ/((1.-d)+nearZ*d/farZ);
}
vec3 getRay(vec2 uv){return (rayToWorld*vec4(uv*2.-1.,1.,1.)).xyz;}
vec3 glow(vec2 uv,float scale){
 vec3 t=textureLod(colorT,uv,scale).rgb;
 return min(t,vec3(6.))*smoothstep(.3,1.8,max(t.r,max(t.g,t.b)));
}
// Depth is a nearest-sampled buffer. Evaluate positions and normals at
// actual texel centres, including when the render and display scales differ.
vec2 centre(vec2 uv){return (floor(uv/pixel)+.5)*pixel;}
vec3 samplePoint(vec2 uv){return getRay(uv)*depth(uv);}
#ifdef RTX50_RIDE
uniform float helmetPass;
#ifdef MOUNTAIN_SHADE
uniform float cloud,localShade;
${movingClouds}
${forestComposite}
#endif
${rtxRays}
#endif
${rays}
${daylightContact}
vec3 aces(vec3 x){
 x=max(vec3(0.),x);
 return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
}
float luma(vec3 c){return dot(c,vec3(.24,.67,.09));}
vec3 resample(vec2 uv){
 vec3 M=texture2D(colorT,uv).rgb;
 if(q<.5)return M;
 float a=luma(texture2D(colorT,uv+pixel*vec2(-.8,.8)).rgb);
 float b=luma(texture2D(colorT,uv+pixel*.8).rgb);
 float c=luma(texture2D(colorT,uv-pixel*.8).rgb);
 float d=luma(texture2D(colorT,uv+pixel*vec2(.8,-.8)).rgb);
 vec2 diff=vec2(a+b-c-d,c+a-b-d);
 float contrast=length(diff);
 vec2 tang=vec2(-diff.x,diff.y)/(contrast+.0001);
 vec2 o=pixel*tang*.66;
 return mix(M,.5*(texture2D(colorT,uv+o).rgb+texture2D(colorT,uv-o).rgb),.54*smoothstep(.016,.18,contrast));
}
vec3 beads(vec2 uv,float size){
 vec2 st=vec2(uv.x*pixel.y/pixel.x,uv.y)*size;
 vec2 id=floor(st);float r=hash(id);
 float age=fract(clockT*(.25+r*.52)+r*6.);
 vec2 center=vec2(.21+.58*hash(id+4.),.32+.46*hash(id-6.));
 vec2 df=fract(st)-center+vec2(0.,age*age*.24);
 df.y*=.78;
 float d=length(df)/(.051+.091*r);
 float mask=(1.-smoothstep(.74,1.,d))*step(1.-rain*.54,r)*smoothstep(.0,.09,age)*(1.-smoothstep(.71,1.,age));
 return vec3(df*mask,mask);
}
${glassGLSL}
${cinemaGLSL}
void main(){
 vec2 uv=v;vec3 bead=vec3(0.);
 if((ngActive<.5||ngActive>2.5)&&rain>.05
#ifdef RTX50_RIDE
    &&helmetPass<.5
#endif
 ){
  bead=beads(uv,25.)+beads(uv*.93+.16,56.)*.7;
  float clearZone=inside>.5?smoothstep(.27,.54,length((uv-vec2(.46,.55))*vec2(1.13,1.8))):smoothstep(.18,.59,length(uv-.5))*.78;
  bead*=clearZone*glass;
  uv+=bead.xy*.12;
 }
 // Contact and ray normals use centre(uv). Fetch the same texel at fractional render scales.
 float z=depth(centre(uv));
 vec3 P=getRay(uv)*z,dir=normalize(P),world=eye+P;
 float dist=length(P),mu=max(0.,dot(dir,solar));

 vec3 color=resample(uv);
#ifndef MOBILE_RIDE
 color*=contact(uv,z);
#endif
 // A dry dashboard must not receive the road's planar rain reflection.
 if(ngActive<.5||dist>2.2)color=traceLight(color,uv,z);
 // Integrate the extinction of a moving, ground-hugging fog bank.
 if(texture2D(depthT,uv).x<1.){
 #ifdef MOUNTAIN_SHADE
  if(transmission>.02&&dist>7.){
   // Only apply the difference. The moving sun already lights the near scene.
   float change=localShade-cloudShade(world);
   color*=1.+.38*change*transmission*smoothstep(7.,52.,dist);
  }
 #endif
  vec2 adv=drift*.48;
  float n=texture2D(billow,(eye.xz+dir.xz*min(68.,dist*.66)-adv)*.003).g;
  float n2=texture2D(billow,(world.xz-adv*.7)*.0027).r;
  float heightFactor=exp(clamp((eye.y-world.y)*.004,-1.1,.6));
  float beta=(.00033+min(.026,2.63/visibility)+mist*mist*.007)*(1.-.944*lakeSurvey);
  // In the clear valley use separate molecular and aerosol falloffs.
  // Foreground stays clear. Slant paths toward the backlit sky retain haze.
  float leg= smoothstep(115.,680.,dist)*(1.-smoothstep(.12,.46,mist));
  float ahead=pow(max(0.,mu),5.);
  beta*=mix(1.,.38+.31*ahead,leg);
  float vapor=mix(1.,.36+.84*n+.42*n2,sqrt(mist));
  float att=1.-exp(-max(0.,dist-2.15)*beta*heightFactor*vapor*smoothstep(0.,11.,dist));
  vec3 haze=mix(fogTint*vec3(.68,.73,.84),fogTint,mist);
  haze+=sunTint*(.14*mu+.59*pow(mu,8.))*transmission;
  haze*=mix(vec3(1.),vec3(.65,.726,.823),leg*(1.-gold)*(1.-night));
  if(mist>.12 && beam>.5){
   float spot=pow(max(.0,dot(dir,carDir)),12.);
   haze+=vec3(.23,.21,.18)*spot*exp(-dist*.022)*mist;
  }
  color=mix(color,haze,att);
 }
#ifndef MOBILE_RIDE
 #ifdef MOUNTAIN_SHADE
 color=sunThroughLeaves(color,uv,dist,mu);
 #else
 if(q>.5&&transmission>.03&&sunUV.x>-.45&&sunUV.x<1.45&&mu>.25){
  vec2 stepUv=(sunUV-uv)*.078;
  vec2 p=uv+stepUv*hash(gl_FragCoord.xy);
  float shaft=0.;
  for(int i=0;i<11;i++){
   p+=stepUv;
   shaft+=smoothstep(320.,3100.,depth(p))*(1.-float(i)/11.);
  }
  color+=sunTint*transmission*pow(mu,6.)*(.007+.037*gold)*shaft;
 }
 #endif
 vec3 bloom=glow(uv,2.)*.15+glow(uv,3.)*.26+glow(uv,4.)*.37+glow(uv,5.)*.36+glow(uv,6.)*.28;
 color+=bloom*(.095+night*.26+mist*.14);
#endif
 color+=vec3(.25,.29,.36)*(max(0.,bead.y)*1.75+bead.z*.028)*(.94-night*.65);
#ifdef RTX50_RIDE
 if(helmetPass>.5){
  // The visor handles its own optical response and exposure exactly once.
  if(coastFilm>.5)color=cineLinear(color,uv,z,dir);
  gl_FragColor=vec4(color,1.);return;
 }
#endif
 if(coastFilm>.5){
    if(ngActive>.5)color=ngGlass(uv,z,color);
    gl_FragColor=vec4(cineProcess(color,uv,z,dir),1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=.006*(hash(gl_FragCoord.xy+fract(clockT)*100.)-.5);
    return;
 }
 color*=1.07+.52*night+.16*gold;
 float lum=luma(color);
 color=mix(vec3(lum),color,.91);
 color*=mix(vec3(1.033,1.007,.948),vec3(.95,1.03,1.095),night);
 color=aces(color);
 vec2 lens=2.*abs(v-.5);
 float frame=pow(lens.x,12.)+pow(lens.y,12.);
 float vignette=(1.-.166*dot(lens,lens))*(1.-.35*smoothstep(.16,1.4,frame));
 color=color*vignette+vec3(.002,.003,.004);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=.014*(hash(gl_FragCoord.xy+fract(clockT)*100.)-.5);
}`;

function rainField(scene,U){
 let p=[],id=[],seeds=[];
 for(let i=0;i<8500;i++){
  const a=[Math.random()*36-18,Math.random()*18-9,Math.random()*36-18];
  p.push(...a,...a);id.push(0,1);let s=Math.random();seeds.push(s,s)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('endPt',new T.Float32BufferAttribute(id,1));g.setAttribute('seed',new T.Float32BufferAttribute(seeds,1));
 const m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute float seed,endPt;uniform vec2 drift,wind;uniform float clockT;varying float fade;
 void main(){
  vec3 a=position+vec3(drift.x*.59,-clockT*(11.+4.*seed),drift.y*.59)-cameraPosition;
  a=mod(a+vec3(18.,9.,18.),vec3(36.,18.,36.))-vec3(18.,9.,18.);
  fade=(.14+.86*endPt)*smoothstep(${globalThis.cineKm?'1.85,4.7':'.7,3.'},length(a))*(1.-smoothstep(7.,19.,length(a)))*(.32+.68*seed);
  a+=vec3(wind.x*.52,-14.,wind.y*.52)*endPt*(.008+.019*seed);
  gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+a,1.);
 }`,fragmentShader:`uniform float night,rain;varying float fade;void main(){gl_FragColor=vec4(.69,.79,.9,fade*rain*(.34-night*.215));}`});
 const drops=new T.LineSegments(g,m);drops.frustumCulled=false;scene.add(drops);
 const sg=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1350},()=>Math.random()),3));
 const spray=new T.Points(sg,new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms:U,
  vertexShader:`uniform float clockT,speed,bike;uniform vec3 carDir,carPos;varying float fade;
  void main(){
   float t=fract(position.x+clockT*1.9),d=(.74+t*(position.y-.39)*1.5)*sign(position.y-.5);
   vec3 pt=carPos-carDir*(1.42-.65*bike+t*abs(speed)*.47)+vec3(-carDir.z,0.,carDir.x)*d*mix(1.,.14,bike);
   pt.y+=.11+position.z*sin(3.14159*t)*min(abs(speed)*.074,1.1);
   gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
   gl_PointSize=min(118.,(45.+t*160.)/max(1.,gl_Position.w));
   fade=(1.-t)*min(1.,abs(speed)*.067);
  }`,fragmentShader:`uniform float wet,night; varying float fade;
  void main(){gl_FragColor=vec4(vec3(.38,.43,.46)*(1.-night*.76),wet*.19*fade*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}`}));
 spray.frustumCulled=false;scene.add(spray);
 return {drops,spray};
}
export function film(r,scene,cam,world,car,U,geo,capability){
 const half=r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float');
 const fullRoute=!!globalThis.document?.documentElement?.hasAttribute('data-rtx-route');
 Object.assign(U,glassUniforms);
 const opts={type:half&&!mobile?T.HalfFloatType:T.UnsignedByteType};
 const target=new T.WebGLRenderTarget(1,1,{...opts,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),generateMipmaps:!mobile,minFilter:mobile?T.LinearFilter:T.LinearMipmapLinearFilter});
 U.roadEV={value:null};
 const meter=globalThis.palaceStudy&&half&&!mobile?roadMeter(U,target):null;
 const planarMips=fullRoute||!!globalThis.cineKm;
 const mirror=new T.WebGLRenderTarget(1,1,{...opts,generateMipmaps:planarMips,
    minFilter:planarMips?T.LinearMipmapLinearFilter:T.LinearFilter}),rear=new T.WebGLRenderTarget(mobile?240:480,mobile?73:146,opts);
 const reflectCam=new T.PerspectiveCamera(),plane=new T.Plane(),clip=new T.Vector4(),cc=new T.Vector4();
 if(car.rearMaterial){car.rearMaterial.map=rear.texture;car.rearMaterial.needsUpdate=true}
 U.mirrorMap.value=mirror.texture;
 let values={lakeSurvey:0,colorT:target.texture,depthT:target.depthTexture,nearZ:cam.near,farZ:cam.far,rayToWorld:new T.Matrix4(),relVP:new T.Matrix4(),traceLevel:1,eye:cam.position,
   pixel:new T.Vector2(),visibility:0,sunUV:new T.Vector2(),q:1,inside:0,wind:new T.Vector2(),speed:0,glass:1};
 for(let [k,value] of Object.entries(values))U[k]={value};
 const {drops,spray}=rainField(scene,U),flakes=flurry(scene,U);
 const output=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const makePost=defines=>new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
   defines,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:geo.coast?post.replace('beta=.00049','beta=.000154').replace('vec3(.68,.73,.84)','vec3(.48,.636,.84)').replace('color,.91);','color,1.025);'):post});
 const normal=makePost(mobile?{MOBILE_RIDE:1}:{}),quad=new T.Mesh(new T.PlaneGeometry(2,2),normal);
 output.add(quad);
 let rt=null,ultra=false,rtMaterial=null,lens=null,air=null;
 U.helmetPass={value:0};
 const orientation=new T.Matrix4(),lean=new T.Matrix4();
 const sideViews=fullRoute&&!mobile?createBikeCapture(r,scene,car,U):null;
 const roadside=U.localShade&&!mobile?createTrafficCapture(r,scene,car,U,half):null;

 let localSky=null,probe=null,face=0,probeTime=-1,lastRoof=false;
 const probePoint=new V(),probeWeather=new V();
 // Partial cube updates keep the rider out of their own environment map.
 // The chrome sees the actual treeline, road, pylons and bridge as we pass.
 function reflections(e){
  const fresh=!localSky;
  if(fresh){
   localSky=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
   probe=new T.CubeCamera(.12,6100,localSky);
  }
  const place=U.carPos.value,roof=(e.sunCover||0)>=1,crossed=roof!==lastRoof;
  lastRoof=roof;
  if(!fresh&&!crossed&&!face&&e.time-probeTime<.07&&probePoint.distanceToSquared(place)<1.21&&
    Math.abs(e.rain-probeWeather.x)+Math.abs(e.night-probeWeather.y)+Math.abs(e.sun.y-probeWeather.z)<.085)return;
  const planars=U.mirrorOn.value;
  // Trailer rims share the cab's reflection shader. Exclude both from
  // the local cubemap to prevent sampling its current framebuffer.
  const trailer=car.trailer?.root,show=trailer?.visible;
  if(trailer)trailer.visible=false;
  car.group.visible=false;U.mirrorOn.value=0;
  const jump=crossed||(!fresh&&probePoint.distanceToSquared(place)>64);
  if(face===0||fresh||jump){
   probe.position.copy(place);probe.position.y+=1.11;
   probePoint.copy(place);probeWeather.set(e.rain,e.night,e.sun.y);probeTime=e.time;
   probe.updateMatrixWorld();
  }
  if(fresh||jump){
   face=0;localSky.texture.generateMipmaps=true;
   probe.update(r,scene);
  }else{
   localSky.texture.generateMipmaps=face===5;
   r.setRenderTarget(localSky,face);
   r.render(scene,probe.children[face]);
   if(face===5)localSky.texture.needsPMREMUpdate=true;
   face=(face+1)%6;
  }
  if(trailer)trailer.visible=show;
  car.group.visible=true;U.mirrorOn.value=planars;
 }
 function configure(enabled){
  if(enabled===ultra)return;
  ultra=enabled;
  if(enabled){
   if(U.localShade)air=forestLight(scene,U);
   rt=createRayScene(scene);
   Object.assign(U,{sceneNodes:{value:rt.texture},nodeCount:{value:0},toChassis:{value:new T.Matrix3()},rig:{value:new V()},boxOrigin:{value:new T.Vector4()},toBox:{value:new T.Matrix3()}});
   rtMaterial=makePost(U.localShade?{RTX50_RIDE:1,MOUNTAIN_SHADE:1}:{RTX50_RIDE:1});
   if(dxHost&&sr.width&&sr.dxr)rtMaterial.defines.NATIVE_DXR=1;
   quad.material=rtMaterial;
   rear.setSize(960,292);
  }else{
   lens?.dispose();lens=null;
   air?.dispose();air=null;
   localSky?.dispose();localSky=probe=null;face=0;
   riderLight.rideCube.value=null;
   quad.material=normal;rtMaterial?.dispose();rtMaterial=null;
   rt?.dispose();rt=null;U.sceneNodes.value=null;
   rear.setSize(480,146);
  }
 }
 let shieldTime=-1,shieldWater=0;
 const lastPosition=new V();
 let frame=0;
 function resize(q,frameWidth=window.innerWidth,frameHeight=window.innerHeight,wantRTX=false){
  const innerWidth=frameWidth,innerHeight=frameHeight;
  if(wantRTX&&capability?.allowed&&!mobile&&half){
   // The postprocessed drawing buffer is UHD as well. The camera uses the
   // CSS viewport aspect, so the road retains its proportions in any window.
   const W=sr.width||3840,H=W*9/16;
   if(r.domElement.width!==W||r.domElement.height!==H)r.setSize(W,H,false);
   r.domElement.style.width=innerWidth+'px';r.domElement.style.height=innerHeight+'px';
   const gl=r.getContext();
   if(gl.drawingBufferWidth===W&&gl.drawingBufferHeight===H){
    configure(true);
    target.setSize(W,H);mirror.setSize(W/2,H/2);
    U.pixel.value.set(1/W,1/H);U.q.value=2;return true;
   }
   capability.allowed=false;capability.reason='瀏覽器無法顯示 3840 × 2160，已恢復一般模式。';
  }
  configure(false);
  const narrow=Math.min(innerWidth,innerHeight)<520;
  const scale=mobile?Math.min([.83,1,1.16][q],[800,960,1152][q]/Math.max(innerWidth,innerHeight)):
   [.64,.86,1][q]*Math.min(1.45,Math.max(narrow?1.4:q===2?1.33:1,devicePixelRatio),2304/Math.max(innerWidth,innerHeight));
  let w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
  r.setSize(innerWidth,innerHeight);target.setSize(w,h);
  mirror.setSize(Math.floor(w*.48),Math.floor(h*.48));
  U.pixel.value.set(1/w,1/h);U.q.value=q;
  return false;
 }
 function surface(pool){
  // Reflect camera, up vector and look direction about a tangent at the axles.
  const f=U.carDir.value,grade=(geo.height(car.x+f.x*2,car.z+f.z*2)-geo.height(car.x-f.x*2,car.z-f.z*2))*.25;
  const normal=new V(-grade*f.x,1,-grade*f.z).normalize(),pt=pool?new V():U.carPos.value;
  if(pool){normal.set(0,1,0);pt.copy(U.carPos.value);pt.y=pool.h+.045-pool.cut*.44+U.wet.value*.022;}
  reflectCam.copy(cam);reflectCam.position.sub(pt).reflect(normal).add(pt);
  reflectCam.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(normal);
  reflectCam.lookAt(cam.getWorldDirection(new V()).reflect(normal).add(reflectCam.position));reflectCam.updateMatrixWorld();
  U.mirrorVP.value.multiplyMatrices(reflectCam.projectionMatrix,reflectCam.matrixWorldInverse);
  U.roadPlane.value.set(normal.x,normal.y,normal.z,-normal.dot(pt));
  plane.setFromNormalAndCoplanarPoint(normal,pt).applyMatrix4(reflectCam.matrixWorldInverse);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const p=reflectCam.projectionMatrix.elements;
  cc.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
  clip.multiplyScalar(2/clip.dot(cc));p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w;
  // The mirror includes independently attached side roads. They must
  // never read the framebuffer being drawn. Keep the disk out of the
  // secondary capture so only direct light creates the specular sun.
  const visible=world.road.visible,on=U.mirrorOn.value;
  world.road.visible=false;U.mirrorMap.value=null;U.mirrorOn.value=0;
  U.skyDisk.value=ultra?0:1;
  try{r.setRenderTarget(mirror);r.render(scene,reflectCam)}
  finally{
   world.road.visible=visible;U.mirrorMap.value=mirror.texture;
   U.mirrorOn.value=on;U.skyDisk.value=1;
  }
 }
 function render(e,state,stats){
  frame++;let q=state.q;cam.updateMatrixWorld();
  U.wind.value.set(e.windX,e.windZ);U.speed.value=car.speed;
  U.visibility.value=mobile?Math.min(830,e.visibility):e.visibility;U.inside.value=state.view===1&&!U.bike.value?1:0;
  const basin=geo.liufen&&e.wet<=.18&&q===2&&geo.forestUltra?geo.liufen.nearby(car.trailStation):null;
  U.mirrorOn.value=!state.walking&&!mobile&&q>0&&(e.wet>.18||basin)&&e.snow<.28?1:0;
  U.lakeSurvey.value=state.surveyLake?1:0;
  const shadow=r.shadowMap.needsUpdate;r.shadowMap.needsUpdate=false;
  drops.visible=spray.visible=flakes.visible=false;
  riderLight.rideGloss.value=0;
  const useLens=!state.walking&&ultra&&car.helmetActive;
  const chase=ultra&&(state.view===0||state.view===3);
  const cockpit=!state.walking&&(useLens||ultra&&fullRoute&&state.view===1||chase);
  roadside?.(cam,e.time);
  if(cockpit){
   U.skyDisk.value=0;
   try{reflections(e)}finally{U.skyDisk.value=1}
  }
  if(U.mirrorOn.value&&(q===2||frame%2===1))surface(basin);
  geo.reflectLakes?.(r,scene,cam,q,frame);
  const optical=!state.walking&&state.view===1&&(car.mirrors?
    car.mirrors(r,scene,car.preview(car.vehicle).body,cam,ultra):car.bike&&sideViews?.(cam,ultra));
  if(!optical&&state.view===1&&car.rearCamera&&(!mobile||!car.bike)&&(ultra||frame%(mobile?6:3)===1)){
   car.group.visible=false;r.setRenderTarget(rear);r.render(scene,car.rearCamera);car.group.visible=true;
  }
  r.shadowMap.needsUpdate=shadow;
  flakes.visible=!e.sunCover&&e.snow>.01;flakes.geometry.setDrawRange(0,Math.floor((q?15500:8300)*e.snow));
  drops.visible=!e.sunCover&&e.rain>.01;spray.visible=!e.sunCover&&e.wet>.18&&Math.abs(car.speed)>1.5;
  drops.geometry.setDrawRange(0,Math.floor((q?8450:3460)*e.rain)*2);
  const environment=scene.environment;
  riderLight.rideCube.value=cockpit?localSky.texture:null;
  riderLight.rideGloss.value=+cockpit;
  riderLight.rideWet.value=e.wet;
  // Stop replenishing droplets once under a roof. Leave a drying interval
  // for the water already on the clear panel as the rider travels through.
  const rainNow=e.rain*(1-(e.sunCover||0));
  const dt=Math.max(0,e.time-shieldTime);
  if(shieldTime<0||lastPosition.distanceToSquared(U.carPos.value)>625)shieldWater=rainNow;
  else shieldWater+=(rainNow-shieldWater)*(1-Math.exp(-dt*(rainNow>shieldWater?3:.14+.018*Math.abs(car.speed))));
  lastPosition.copy(U.carPos.value);shieldTime=e.time;
  updateGlass(car,cam,e,dt,state);
  riderLight.shieldRain.value=shieldWater;
  riderLight.shieldClock.value=e.time;
  const outdoor=scene.environmentIntensity;
  if(cockpit){
   scene.environment=localSky.texture;
   // The local probe contains the actual lamps and concrete inside a tunnel.
   scene.environmentIntensity=(.48+.34*e.night*(1-(e.bore||0)))*(.64+.36*(e.coastSky??1));
  }
  chaseLight.value=+chase;
  U.roadPass.value=+ultra;
  if(ultra&&sr.width){
   if(dxHost)prepareFrame(U,e,rt,geo,car,sr.dxr);
   sr.begin(cam,car,state,useLens);
  }
  if(state.view===3&&!state.gorge&&!state.lake){
   const a=droneAim.value;
   a.set(car.x,car.y+(car.bike?.97:.82),car.z,1).applyMatrix4(cam.matrixWorldInverse);
   a.w=1/Math.max(1,a.x*a.x+a.y*a.y+a.z*a.z);
  }
  try{r.setRenderTarget(target);r.render(scene,cam)}
  finally{U.roadPass.value=0;chaseLight.value=0;droneAim.value.w=0}
  scene.environment=environment;scene.environmentIntensity=outdoor;
  stats.draws=r.info.render.calls;stats.tris=r.info.render.triangles;
  if(ultra){
   if(!dxHost||!sr.width)U.nodeCount.value=rt.update(car,geo);
   orientation.makeRotationFromQuaternion(car.group.quaternion);
   orientation.multiply(lean.makeRotationZ(car.lean||0));
   U.toChassis.value.setFromMatrix4(orientation).transpose();
   U.rig.value.set(car.dimensions.wheelbase,car.dimensions.track,car.trailer?-1:car.bike?1:0);
   const box=car.trailer?.root;
   U.boxOrigin.value.w=0;
   if(box?.visible){
    U.boxOrigin.value.set(box.position.x,box.position.y,box.position.z,1);
    U.toBox.value.setFromMatrix4(box.matrixWorld).transpose();
   }
   stats.solids=(U.nodeCount.value+1)>>1;
  }
  if(meter&&ultra)meter(r,flat,e,cam,state,car);
  const sun=e.sun.clone().multiplyScalar(526).add(cam.position).project(cam);
  U.sunUV.value.set(sun.x*.5+.5,sun.y*.5+.5);
  U.rayToWorld.value.copy(cam.matrixWorld).setPosition(0,0,0).multiply(cam.projectionMatrixInverse);
  U.relVP.value.copy(U.rayToWorld.value).invert();
  U.traceLevel.value=ultra?3:(state.trace??1);
  U.helmetPass.value=useLens?1:0;
  air?.render(r,flat,state.sunBeams!==false);
  if(air&&geo.jinshan){
   // The narrow arcades and blinds screen the forward scattering that is
   // tuned for open forest. Fade only on the old-street approach.
   const east=car.x-5802,south=car.z+6929;
   if(east> -55&&east<115&&south> -42&&south<120){
    const side=-.724*east+.689*south;
    U.airGain.value*=1-.81*T.MathUtils.smoothstep(east,-29,8)*(1-T.MathUtils.smoothstep(east,96,115))*(1-T.MathUtils.smoothstep(Math.abs(side),14,38));
   }
  }
  if(useLens)lens??=createHelmetLens(U,target.width,target.height);
  r.setRenderTarget(useLens?lens.lit:null);r.render(output,flat);
  if(useLens)lens.finish(r,cam,e.time);
  else lens?.reset();
  if(ultra&&sr.width)sr.end(r,cam,target.depthTexture,stats);
 }
 return {render,resize,setWorld(next,g){world=next;geo=g}};
}
