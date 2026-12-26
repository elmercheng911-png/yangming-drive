import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';

// The two OSM polygons and their respective pool elevations are unchanged.
// Only the optical depth is inferred; no bathymetric survey is available.
function mapTexture(size,sample){
 const data=new Uint8Array(size*size*4);
 for(let z=0,i=0;z<size;z++)for(let x=0;x<size;x++,i+=4){
  const value=Math.max(0,Math.min(65535,Math.round(sample((x+.5)/size-.5,(z+.5)/size-.5))));
  data[i]=value>>8;data[i+1]=value&255;data[i+3]=255;
 }
 const tex=new T.DataTexture(data,size,size);
 tex.minFilter=tex.magFilter=T.LinearFilter;
 tex.needsUpdate=true;
 return tex;
}
function shoreDistance(ring,c,span,g){
 const edges=ring.map(([x,,z],i)=>{
  const [u,,v]=ring[(i+1)%ring.length],a=u-x,b=v-z;
  return {x,z,v,a,b,inv:1/Math.max(.00001,a*a+b*b)};
 });
 const n=mobile?120:span>75?512:144;
 const bed=new Uint8Array(n*n);
 let j=0;
 const tex=mapTexture(n,(s,t)=>{
  const x=c.x+s*span,z=c.z+t*span;
  let d=Infinity,inside=false;
  for(const e of edges){
   const u=x-e.x,v=z-e.z,q=Math.max(0,Math.min(1,(u*e.a+v*e.b)*e.inv));
   d=Math.min(d,(u-q*e.a)**2+(v-q*e.b)**2);
   if((e.z>z)!=(e.v>z)&&u<e.a*v/e.b)inside=!inside;
  }
  // Shallow submerged terrain in millimetres, plus the mapped bank distance.
  bed[j++]=inside?(d<36?Math.max(0,Math.min(255,Math.round((c.y-g.earth(x,z))*400))):255):0;
  return 32768+(inside?128:-128)*Math.sqrt(d);
 });
 for(let k=0;k<bed.length;k++)tex.image.data[k*4+2]=bed[k];
 return tex;
}

const vertexShader=`
 varying vec3 P,N;
 void main(){
  P=position;N=normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }
`;
const shared=`
 varying vec3 P,N;
 uniform sampler2D reflectedLake;uniform mat4 reflectedVP;uniform float lensOk;
 uniform vec3 solar,sunTint,fogTint,centre;
 uniform float clockT,night,cloud,rain,snow,wet,span,sister;
 uniform vec2 drift,breeze;
 uniform sampler2D billow,grit,skyMap,lakeDEM,shore;
 float unpackHeight(vec2 rg){return dot(rg,vec2(65280.,255.));}
 float edge(){
  vec2 uv=(P.xz-centre.xz)/span+.5;
  if(max(abs(uv.x-.5),abs(uv.y-.5))>.493)discard;
  return (unpackHeight(texture2D(shore,uv).rg)-32768.)/128.;
 }
 vec3 atmosphere(vec3 rgb){
  float f=smoothstep(440.,4800.,distance(P,cameraPosition));
  return mix(rgb,fogTint,f);
 }
`;
const water=shared+`
 // Trace on the local terrain height field. The reflected ridge moves with
 // the eye, including when the two lakes are viewed from different heights.
 float heightAt(vec2 xz){
  vec2 uv=(xz-vec2(10048.,635.))/4600.+.5;
  return 1200.+unpackHeight(texture2D(lakeDEM,uv).rg)/25.;
 }
 float obstruction(vec3 ray,out vec2 hit){
  hit=P.xz;
  if(ray.y>.68)return 0.;
  float stepM=6.;
  for(int i=0;i<TRACE_STEPS;i++){
   hit=P.xz+ray.xz*stepM;
   float above=heightAt(hit)-(P.y+ray.y*stepM);
   if(above>.24)return 1.;
   stepM*=TRACE_RATE;
  }
  return 0.;
 }
 vec3 mirror(vec3 ray){
  vec2 hit;
  float land=obstruction(ray,hit);
  vec2 skyUV=vec2(.5+(atan(ray.z,ray.x)-atan(solar.z,solar.x))*.15915494,.5+asin(clamp(ray.y,0.,1.))*.31831);
  vec3 sky=texture2D(skyMap,skyUV+vec2(drift.x*.000003,0.)).rgb;
  vec2 fc=ray.xz/(max(ray.y,.0)+.095)*.076-drift*.000083;
  float mass=smoothstep(.49,.71,texture2D(billow,fc).g+.38*cloud);
  sky=mix(sky,fogTint,.14+.68*max(mass,cloud));
  if(land<.5)return sky;
  vec2 a=vec2(7.,0.);
  vec3 n=normalize(vec3(heightAt(hit-a)-heightAt(hit+a),14.,heightAt(hit-a.yx)-heightAt(hit+a.yx)));
  float lit=max(0.,dot(n,solar))*(1.-.75*cloud);
  vec3 grass=mix(vec3(.046,.083,.032),vec3(.24,.196,.085),texture2D(billow,hit*.015).g);
  vec3 hillside=mix(grass,vec3(.76,.8,.85),snow)*(.44+sunTint*lit*.73);
  return mix(hillside,fogTint,.09*smoothstep(40.,600.,distance(hit,P.xz)));
 }
 void main(){
  float inset=max(0.,edge());
  vec2 dir=length(breeze)>.001?normalize(breeze):vec2(.8,.6);
  vec2 uv=vec2(dot(P.xz-centre.xz,dir),dot(P.xz-centre.xz,vec2(-dir.y,dir.x)));
  float speed=clamp(length(breeze)*.14,.14,1.);
  float time=clockT*(.38+.46*speed);
  // Counter-propagating capillary waves. Dampen wave amplitude at the bank.
  float xx=uv.x,zz=uv.y;
  // Broad moving wind lanes break up the small crossing ripples.
  vec2 gust=texture2D(billow,uv*vec2(.007,.016)-vec2(.017,.001)*time).rg-.5;
  uv+=gust*1.6;
  vec2 w1=texture2D(billow,uv*vec2(.136,.038)-vec2(.057,.006)*time).rg-.5;
  vec2 w2=texture2D(grit,uv*vec2(.22,.072)+vec2(-.05,.017)*time).gr-.5;
  vec2 slope=(w1*vec2(.138,.052)+w2*vec2(.092,.065))*(.32+.74*speed+rain*.65);
  slope=(slope*(1.+gust.y*1.35)+gust*.035*speed)*(.43+.57*smoothstep(0.,8.,inset));
  vec2 tilt=dir*slope.x+vec2(-dir.y,dir.x)*slope.y;
  float detail=1.-smoothstep(40.,240.,distance(P,cameraPosition));
  float crest=sin(11.23*xx-2.6*time+sin(.72*zz))+.6*sin(16.34*xx+3.1*zz-4.65*time);
  tilt=tilt*.59+dir*crest*.0049*detail+vec2(.0027*sin(6.1*zz+time*2.21),.0025*cos(9.*xx-1.7*time));
  if(rain>.03&&detail>.01){
   for(int j=0;j<2;j++){
    vec2 f=P.xz*(j==0?2.2:3.65)+float(j)*1.2;
    vec3 h=texture2D(grit,(floor(f)+.5)*.031).rgb;
    float phase=fract(time*3.+h.r*25.);
    vec2 v=fract(f)-.22-.56*h.gb;
    float d=length(v),r=d-.264*phase;
    tilt+=v/(.02+d)*cos(167.*r)*exp(-38.*abs(r))*(1.-phase)*rain*detail*.072;
   }
  }
  vec3 normal=normalize(vec3(tilt.x,1.,tilt.y));
  vec3 eye=normalize(cameraPosition-P);
  vec3 ray=reflect(-eye,normal);
  float fres=.0204+.9796*pow(1.-clamp(dot(normal,eye),0.,1.),5.);
  vec2 s;
  float direct=0.;
  if(solar.y>.02)direct=(1.-obstruction(solar,s))*(1.-.92*cloud);
  vec4 xy=reflectedVP*vec4(P,1.);
  vec2 screen=xy.xy/max(.0001,xy.w)*.5+.5+tilt*vec2(.31,.52);
  vec2 margin=min(screen,1.-screen);
  float valid=smoothstep(.003,.06,min(margin.x,margin.y))*lensOk;
  float sediment=texture2D(billow,P.xz*.037+tilt*.08).b;
  float shoreDepth=texture2D(shore,(P.xz-centre.xz)/span+.5).b;
  float depth=max(0.,(inset-.25)*(.83+.5*sediment));
  depth=mix(shoreDepth*2.6,depth,smoothstep(.32,2.6,inset));
  vec3 gravel=texture2D(grit,P.xz*.85+tilt*.11).rgb;
  float nearBed=1.-smoothstep(.0,2.1,depth);
  vec3 mineral=mix(vec3(.21,.178,.10),vec3(.142,.104,.076),sister)*(.71+.5*sediment);
  vec3 shelf=mix(vec3(.043,.148,.132),vec3(.118,.086,.052),sister);
  vec3 deep=mix(vec3(.012,.058,.094),vec3(.057,.044,.022),sister);
  vec3 bed=mix(deep,shelf,exp(-depth*.074));
  bed=mix(bed,mineral,exp(-depth*.45));
  float day=1.-.925*night;
  bed*=mix(1.,.28+1.37*gravel.g+.12*gravel.b,nearBed);
  bed*=1.-.17*nearBed*texture2D(billow,P.xz*.41).g;
  vec3 pool=bed*(.36+direct*max(0.,solar.y)*.81);
  vec3 reflection=mirror(ray)*(.43+.49*max(0.,solar.y));
  if(valid>.001){
   vec3 landscape=textureLod(reflectedLake,clamp(screen,.001,.999),.28+.82*rain+.7*(1.-detail)).rgb;
   reflection=mix(reflection*day,landscape*(.98-.17*cloud),valid);
  }else reflection*=day;
  float canopy=mix(.14,.27,sister);
  float blend=(fres+canopy*(1.-fres)*(1.-.94*nearBed))*mix(.18,1.,smoothstep(.0,.17,shoreDepth));
  vec3 rgb=mix(pool*day,reflection,blend);
  rgb=mix(mineral*(.32+.42*max(0.,solar.y))*(.7+.54*gravel.r)*day,rgb,smoothstep(.0,.075,shoreDepth));
  float glint=pow(clamp(dot(ray,solar),0.,1.),mix(1350.,340.,speed));
  rgb+=sunTint*direct*smoothstep(.02,.19,solar.y)*glint*(1.3+fres*3.);
  gl_FragColor=vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;


// Render a separate, obliquely clipped view of the real terrain and plants.
// Only one lake needs a full-resolution mirror at a time. Distant water uses
// the local elevation field and sky, preserving the second pool's own level.
export function lakes(group,g,U){
 const basin=new T.Group();basin.name='七彩湖與妹池';group.add(basin);
 const breeze={value:new T.Vector2(1.5,1)},surfaces=[];
 let target,dem;
 const reflectedLake={value:null},reflectedVP={value:new T.Matrix4()};
 const eye=new T.PerspectiveCamera(),v=new T.Vector3(),plane=new T.Plane(),clip=new T.Vector4(),c=new T.Vector4();
 const build=()=>{
  const n=mobile?184:460;
  dem={value:mapTexture(n,(s,t)=>(g.earth(10048+4600*s,635+4600*t)-1200)*25)};
  for(const [i,a] of g.lakePark.pools.entries()){
   const ring=a.ring,shape=ring.map(([x,y,z])=>new T.Vector2(x,z));
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(ring.flat(),3));
   geom.setIndex(T.ShapeUtils.triangulateShape(shape,[]).flat());
   geom.computeBoundingBox();geom.computeBoundingSphere();
   const centre=geom.boundingBox.getCenter(new T.Vector3()),size=geom.boundingBox.getSize(new T.Vector3());
   const span=maxSpan(size);
   const lensOk={value:0};
   const uniforms={...U,breeze,lakeDEM:dem,lensOk,reflectedLake,reflectedVP,centre:{value:centre},span:{value:span},sister:{value:i===0?0:1},shore:{value:shoreDistance(ring,centre,span,g)}};
   const defines={TRACE_STEPS:mobile?12:21,TRACE_RATE:mobile?'1.63':'1.342'};
   const pool=new T.Mesh(geom,new T.ShaderMaterial({uniforms,side:T.DoubleSide,defines,vertexShader,fragmentShader:water}));
   pool.name=i===0?'七彩湖':i===1?'七彩湖妹池':'山間水塘 '+i;
   surfaces.push({pool,centre,lensOk});basin.add(pool);
  }
 };
 function maxSpan(size){return Math.max(size.x,size.z)+11}
 const river=group.userData.update;
 group.userData.update=(pos,e)=>{
  river?.(pos,e);
  basin.visible=Math.hypot(pos.x-10048,pos.z-635)<3800;
  if(basin.visible&&!dem)build();
  if(e)breeze.value.set(e.windX??1.5,e.windZ??1);
 };
 const frustum=new T.Frustum(),vp=new T.Matrix4();
 g.reflectLakes=(renderer,scene,cam,level,frame)=>{
  if(!basin.visible||!surfaces.length)return;
  for(const a of surfaces)a.lensOk.value=0;
  if(mobile||level===0)return;
  const p=cam.position;
  let best=null,range=830;
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for(const a of surfaces){
   const d=p.distanceTo(a.centre);
   if(d<range&&p.y>a.centre.y+.18&&frustum.intersectsObject(a.pool)){range=d;best=a}
  }
  if(!best)return;
  const large=g.forestUltra&&level===2;
  if(!target){
   const w=large?1792:960;
   target=new T.WebGLRenderTarget(w,w*9/16,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
   target.texture.name='七彩湖・倒影';
  }
  const y=best.centre.y,old=renderer.getRenderTarget(),sun=U.skyDisk.value,road=U.mirrorOn.value;
  eye.copy(cam);eye.position.y=2*y-p.y;
  eye.up.set(0,1,0).applyQuaternion(cam.quaternion);eye.up.y*=-1;
  cam.getWorldDirection(v);v.y*=-1;eye.lookAt(v.add(eye.position));eye.updateMatrixWorld();
  reflectedVP.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
  plane.normal.set(0,1,0);plane.constant=-y+.028;plane.applyMatrix4(eye.matrixWorldInverse);
  const m=eye.projectionMatrix.elements;
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  c.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
  const len=clip.dot(c);if(Math.abs(len)<.0001)return;
  clip.multiplyScalar(2/len);m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w;
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  basin.visible=false;reflectedLake.value=null;U.skyDisk.value=0;U.mirrorOn.value=0;
  try{renderer.setRenderTarget(target);renderer.render(scene,eye)}
  finally{renderer.setRenderTarget(old);basin.visible=true;U.skyDisk.value=sun;U.mirrorOn.value=road;reflectedLake.value=target.texture}
  best.lensOk.value=1;g.lakeMirror={name:best.pool.name,y,frame,width:target.width};
 };
}
