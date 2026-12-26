// Transparent instrument covers. Local +Z faces the rider. Dimensions, the
// distance to the needle, and the crown of the crystal are all in metres.
import * as T from '../vendor/three.module.min.js';
import {riderLight,trialDetail} from './closeup.js';

function crystal(radius,width,height,car,mask){
 const round=radius>0;
 const geometry=round?new T.RingGeometry(0,radius,88,30):
  new T.PlaneGeometry(width,height,48,36);
 const {position:p,normal:n}=geometry.attributes;
 // An aspheric dial crystal sweeps into a steeper shoulder at the bezel.
 // The rectangular displays have a much flatter centre and a rolled edge.
 function profile(u){
  if(round){
   const t=T.MathUtils.clamp((u-.56)/.44,0,1);
   const integral=t*t*t*(1-.5*t);
   return [.06*(1-u*u)+.61*.44*(.5-integral),.12*u+.61*t*t*(3-2*t)];
  }
  const a=car?.003:.011,b=car?.011:.018;
  return [a*(1-u*u)+b*(1-u**24),2*a*u+24*b*u**23];
 }
 const N=new T.Vector3();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i);
  if(round){
   const len=Math.hypot(x,y),[rise,slope]=profile(len/radius);
   const bend=slope/Math.max(1e-9,len);
   p.setZ(i,rise*radius);
   N.set(x*bend,y*bend,1);
  }else if(mask){
   // Roll the edge along the actual capsule boundary of the scooter LCD.
   const h=height*.5,x0=T.MathUtils.clamp(x,-width*.5+h,width*.5-h);
   const r=Math.hypot(x-x0,y),u=Math.min(1,r/h);
   const [rise,slope]=profile(u),k=slope/Math.max(.00001,r);
   p.setZ(i,h*rise);
   N.set((x-x0)*k,y*k,1);
  }else{
   const [a,dx]=profile(2*Math.abs(x)/width),[b,dy]=profile(2*Math.abs(y)/height);
   p.setZ(i,.5*(width*a+height*b));
   N.set(Math.sign(x)*dx,Math.sign(y)*dy,1);
  }
  N.normalize();n.setXYZ(i,N.x,N.y,N.z);
 }
 geometry.computeBoundingSphere();
 return geometry;
}

const vertexShader=`
 uniform mat4 glassShadowMatrix;
 varying vec3 eyeToGlass,glassNormal,sunPoint;
 varying vec2 faceUV;
 void main(){
  // Keep the small offsets on the instrument separate from the kilometre-
  // scale origin of the bike until after the subtraction or projection.
  vec3 delta=mat3(modelMatrix)*position;
  eyeToGlass=(modelMatrix[3].xyz-cameraPosition)+delta;
  glassNormal=(vec4(normalMatrix*normal,0.)*viewMatrix).xyz;
  sunPoint=(glassShadowMatrix*modelMatrix[3]).xyz+mat3(glassShadowMatrix)*delta;
  faceUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`;
const fragmentShader=`
 #include <packing>
 uniform samplerCube rideCube;
 uniform float rideGloss,rideWet;
 uniform vec3 sunDir,sunEnergy;
 uniform sampler2D glassDepth;
 uniform vec4 helmet;
 #ifdef GAUGE_MASK
  uniform sampler2D faceMask;
 #endif
 varying vec3 eyeToGlass,glassNormal,sunPoint;
 varying vec2 faceUV;
 // The directional map uses Three's RGBA packed depth. Use the actual
 // moving leaf silhouettes and keep their penumbrae soft across the glass.
// Visibility of the directional source. Depth and receiver are both in
// the light's orthographic coordinates. Blockers near the bike have a
// sharp edge. Foliage projects a wider penumbra at the same angular radius.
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

 float visibility(){
  return rideSunVisibility(glassDepth,sunPoint,-.000047);
 }
 // The reflection probe intentionally excludes the motorcycle. Test the
 // reflected ray against the actual animated helmet before sampling the sky.
 float riderHit(vec3 ray){
  vec3 offset=helmet.xyz-eyeToGlass;
  float t=max(dot(offset,ray),0.);
  return helmet.w*(1.-smoothstep(.136,.163,length(offset-ray*t)));
 }
 void main(){
  if(rideGloss<.5)discard;
  float mask=1.;
  #ifdef GAUGE_MASK
   mask=texture2D(faceMask,faceUV).a;
  #endif
  vec3 V=normalize(-eyeToGlass),N=normalize(glassNormal);
  // Reflections use the view vector at each fragment, never screen UV.
  vec3 R=reflect(-V,N);
  float nv=clamp(dot(N,V),.001,1.);
  float F=.0415+.9585*pow(1.-nv,5.);
  float footprint=max(length(dFdx(R)),length(dFdy(R)));
  float lod=clamp(log2(1.+.35*footprint*float(textureSize(rideCube,0).x)),.15,5.);
  vec3 reflected=textureLod(rideCube,R,lod).rgb;
  // Solve the solar disk separately. Limit its duplicate in the coarser
  // sky probe so even a direct reflection vanishes under a moving branch.
  float energy=dot(reflected,vec3(.2126,.7152,.0722));
  reflected/=1.+.85*max(0.,energy-1.25);
  reflected*=1.-.967*riderHit(R);
  #ifdef DASH_CABIN
   // A cabin sees the headliner above the side and rear glass. Suppress
   // impossible sky images in the middle of an upright display.
   float windowRay=1.-smoothstep(.15,.53,R.y);
   reflected*=mix(.09,.69,windowRay)*mix(.34,1.,smoothstep(-.43,.06,R.y));
  #endif
  vec3 H=normalize(V+sunDir);
  float nl=max(dot(N,sunDir),0.);
  float nh=clamp(dot(N,H),0.,1.);
  float vh=clamp(dot(V,H),0.,1.);
  float f=.0415+.9585*pow(1.-vh,5.);
  // GGX lobe broadened by the angular extent of the visible pixel. A second
  // low-amplitude lobe describes scattering in the clear protective layer.
  float rough=mix(.045,.031,rideWet);
  #ifdef FLAT_COVER
   rough=mix(.022,.017,rideWet);
  #endif
  #ifdef DASH_CABIN
   rough=.072;
  #endif
  vec2 a2=vec2(rough*rough,.029)+min(.014,.102*footprint*footprint);
  vec2 q=nh*nh*(a2-1.)+1.;
  vec2 D=a2/(3.14159265*q*q);
  // The sky probe is exposed for diffuse landscape lighting. Preserve the
  // much higher radiance of the solar image in the HDR buffer so the helmet
  // lens can scatter it over neighbouring markings. Keep a softer lobe for
  // glare from the coated glass, even when the sharp core misses the bezel.
  float core=dot(D,vec2(18.,2.4))*f/max(.1,4.*nv);
  float halo=pow(max(dot(R,sunDir),0.),12.)*.31;
  float solar=core+halo;
  #if defined(FLAT_COVER) && !defined(DASH_CABIN)
   // The flat LCD has a tighter specular image and less veiling glare.
   solar=dot(D,vec2(2.65,.49))*f/max(.1,4.*nv)+halo*.47;
  #endif
  #ifdef DASH_CABIN
   // Broad scatter of the satin display cover under transmitted sunlight.
   // Both lobes require a clear path through the car's actual geometry.
   solar=.63*core+.52*halo+.075*nl*pow(max(0.,dot(sunDir,R)),3.);
  #endif
  float disk=visibility()*(1.-riderHit(sunDir));
  solar*=smoothstep(0.,.16,nl)*disk;
  // Premultiplied, linear HDR. Transmission through the cover preserves
  // needle and LCD contrast except directly in the reflected solar lobe.
  float reflection=F*1.88;
  #ifdef DASH_CABIN
   reflection*=.82;
  #endif
  gl_FragColor=vec4(reflected*reflection+sunEnergy*solar,
                    min(.98,.012+reflection))*mask;
 }`;

// Attach after positioning the dial. For consoles that merge child meshes,
// preserve the separate cover by keeping its transform on a sibling group.
export function gaugeGlass(face,{car=false,gap,mask=false,
 radius=face.geometry.parameters?.radius||0,
 width=face.geometry.parameters?.width,height=face.geometry.parameters?.height}={}){
 if(!trialDetail()||!face.parent||!(radius>0||width>0&&height>0))return;
 // Physical dial inks receive shade. The self-lit part of an LCD remains
 // visible under a roof. Keep the same dynamic canvas and mask texture.
 const orig=face.material;
 if(orig.isMeshBasicMaterial&&orig.map){
  const lit=radius>0?.31:car&&width>.4?.55:.72;
  face.material=new T.MeshStandardMaterial({
   map:orig.map,color:new T.Color().setScalar(1-lit*.83),
   emissiveMap:orig.map,emissive:0xffffff,emissiveIntensity:lit,
   roughness:.86,metalness:0,transparent:orig.transparent,
   side:orig.side,alphaTest:mask?.025:orig.alphaTest,depthWrite:orig.depthWrite
  });
  face.receiveShadow=true;
  orig.dispose();
 }
 const mount=car?new T.Group():face;
 if(car){
  mount.position.copy(face.position);mount.quaternion.copy(face.quaternion);
  mount.scale.copy(face.scale);face.parent.add(mount);
 }
 const geometry=crystal(radius,width,height,car,mask);
 const defines={};
 if(mask)defines.GAUGE_MASK=1;
 if(car)defines.DASH_CABIN=1;
 if(!radius)defines.FLAT_COVER=1;
 const uniforms={
  rideCube:riderLight.rideCube,rideGloss:riderLight.rideGloss,rideWet:riderLight.rideWet,
  glassShadowMatrix:{value:new T.Matrix4()},glassDepth:{value:null},
  sunDir:{value:new T.Vector3(0,1,0)},sunEnergy:{value:new T.Color(0,0,0)},
  helmet:{value:new T.Vector4(0,0,0,0)},faceMask:{value:mask?face.material.map:null}
 };
 const mat=new T.ShaderMaterial({uniforms,defines,vertexShader,fragmentShader,
  transparent:true,premultipliedAlpha:true,depthWrite:false,toneMapped:false});
 const glass=new T.Mesh(geometry,mat);
 glass.name='Instrument crystal';
 glass.position.z=gap??(radius?.00185:.00125);
 glass.renderOrder=2;
 mount.add(glass);
 let light=null,head=null;
 const offset=new T.Vector3();
 glass.onBeforeRender=(_r,scene,cam)=>{
  if(riderLight.rideGloss.value<.5)return;
  light??=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
  const shadow=light?.shadow;
  if(!shadow?.map){uniforms.sunEnergy.value.setScalar(0);return}
  uniforms.glassShadowMatrix.value.copy(shadow.matrix);
  uniforms.glassDepth.value=shadow.map.texture;
  const sun=uniforms.sunDir.value.subVectors(light.position,light.target.position).normalize();
  // Illumination already includes the moving clouds and fog. Suppress the
  // moon and grazing dawn light without treating any particular hour as noon.
  const direct=light.userData.directSun??0;
  const strength=direct*(3.68-.64*(1-T.MathUtils.smoothstep(sun.y,.02,.34)))*
    T.MathUtils.smoothstep(sun.y,.012,.103);
  uniforms.sunEnergy.value.copy(light.color).multiplyScalar(strength);
  if(!car){
   if(!head)for(let p=mount.parent;p&&!p.isScene;p=p.parent){
    head=p.children.find(o=>o.name.endsWith(' rider'))?.getObjectByName('Rider / helmet');
    if(head)break;
   }
   if(head){
    offset.setFromMatrixPosition(head.matrixWorld).sub(cam.position);
    uniforms.helmet.value.set(offset.x,offset.y,offset.z,1);
   }
  }
 };
 return glass;
}
