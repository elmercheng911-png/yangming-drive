// Camera rays hit the laminated windscreen, in the cab's metre space. Glass is
// invisible to the main depth pass so this compositing step can sample what
// actually lies behind a bead. Body roll, head turns and K/I are all supported.
import * as T from '../vendor/three.module.min.js';
import {wetInstruments} from './wetInstruments.js';
export const glassUniforms={
 ngActive:{value:0},ngEye:{value:new T.Vector3()},ngOrient:{value:new T.Matrix3()},
 ngSweep:{value:0},ngRun:{value:new T.Vector4()},ngFlow:{value:new T.Vector2()},
 ngScreen:{value:new T.Matrix3()},ngAperture:{value:new T.Vector4()},
 ngPivot:{value:new T.Vector4()},ngSlope:{value:new T.Vector2()}
};
// Top of glass, half-width at belt line and roof, rear of front door.
const apertures={
 v960:[1.362,.821,.681,.382],
 ae86:[1.292,.738,.622,.655],gt:[1.383,.876,.71,.51],
 gtr:[1.338,.851,.681,.54],porsche:[1.293,.834,.666,.426],
 tesla:[1.527,.856,.70,.47]
};
const worldToCab=new T.Matrix4(),matrix=new T.Matrix4(),wind=new T.Vector3();
let last=-1,water=0,lastVehicle;
export function updateGlass(car,cam,e,dt,state){
 const u=glassUniforms;
 u.ngActive.value=0;
 if(!globalThis.cineActive||state.view!==1)return;
 const body=car.preview(car.vehicle).body;
 if(car.bike){
  u.ngActive.value=3;
  wetInstruments(body,u.ngActive);
  return;
 }
 const passenger=apertures[car.vehicle],optics=body.userData.coastalCabin;
 if(passenger){
  if(optics?.spindles.length!==2)return;
  const [a,b]=optics.spindles,tilt=car.vehicle==='ae86'?.902:.959;
  u.ngPivot.value.set(a[0],b[0],a[1],b[2]);
  u.ngSlope.value.set(Math.sin(tilt),Math.cos(tilt));
  u.ngAperture.value.fromArray(passenger);
 }else if(!['scania','fh16','actros'].includes(car.vehicle))return;
 body.updateWorldMatrix(true,false);
 worldToCab.copy(body.matrixWorld).invert();
 u.ngEye.value.copy(cam.position).applyMatrix4(worldToCab);
 u.ngOrient.value.setFromMatrix4(worldToCab);
 // Directions in cabin coordinates project to screen via [X, Y, -Z].
 matrix.multiplyMatrices(cam.matrixWorldInverse,body.matrixWorld);
 u.ngScreen.value.setFromMatrix4(matrix);
 u.ngScreen.value.scale(cam.projectionMatrix.elements[0],cam.projectionMatrix.elements[5]);
 const rate=e.rain*(1-(e.sunCover||0));
 if(last<0||e.time-last>1.5||e.time<last||lastVehicle!==car.vehicle)water=rate;
 else water+=(rate-water)*(1-Math.exp(-Math.max(0,dt)*(rate>water?2.9:.24+Math.abs(car.speed)*.02)));
 last=e.time;lastVehicle=car.vehicle;
 u.ngActive.value=passenger?2:1;
 u.ngSweep.value=passenger?optics.phase:body.userData.s20Sweep||0;
 wind.set(e.windX||0,0,e.windZ||0).applyMatrix3(u.ngOrient.value);
 const run=u.ngRun.value,flow=u.ngFlow.value;
 // Integrate flow to avoid an instantaneous jump when the lorry accelerates.
 flow.x=(flow.x+dt*(.82+Math.min(26,Math.abs(car.speed))*.054))%10000;
 flow.y=(flow.y+dt*(.65+.048*Math.abs(wind.x)))%10000;
 const settle=1-Math.exp(-dt*.92);
 run.set(water,e.time,run.z+(T.MathUtils.clamp(car.speed/28,-.26,1)-run.z)*settle,
   run.w+(T.MathUtils.clamp(wind.x*.025,-.26,.26)-run.w)*settle);
}
export const glassGLSL=`
uniform float ngActive,ngSweep;
uniform vec4 ngAperture,ngPivot;
uniform vec2 ngSlope;
uniform vec4 ngRun;
uniform vec2 ngFlow;
uniform vec3 ngEye;
uniform mat3 ngOrient,ngScreen;
vec3 ngRand(vec2 id){
 vec3 s=fract(vec3(id.xyx)*vec3(.1031,.11369,.13787));
 s+=dot(s,s.yzx+19.19);
 return fract((s.xxy+s.yzz)*s.zyx);
}
float ngBow(float x){
 float a=x*x;
 return a*(.068+.022*a*a*a);
}
// Position along the actual rubber, then invert its cosine drive to get the
// last upstroke or return stroke. The contact edge is 25 mm above the spindle.
void ngBlade(vec2 pos,inout vec3 trail){
 float r=length(pos);
 if(r<.071||r>.91||pos.y<.013)return;
 float a=atan(pos.y,-pos.x)-asin(.025/r);
 float wiping=smoothstep(-.009,.002,a)*(1.-smoothstep(1.478,1.494,a))
      *smoothstep(.077,.087,r)*(1.-smoothstep(.887,.897,r));
 float at=acos(clamp(1.-1.34680135*a,-1.,1.))*.15915494;
 float age=min(fract(ngSweep-at),fract(ngSweep+at));
 // Raised water gathered against the blade and a narrow damp lip at the tip.
 float rad=r-.895;
 float wake=exp(-abs(rad)*355.)*step(.005,a)*step(a,1.492);
 float contact=exp(-abs((a-1.485*(.5-.5*cos(6.2831853*ngSweep)))*r)*285.);
 float residue=(.46+.29*sin(2100.*r)+.25*sin(374.*r+sin(762.*r)*3.7))*exp(-4.1*age);
 trail=min(trail,vec3(mix(1.,smoothstep(.002,.98,age),wiping),1.-residue*wiping,1.-max(wake,contact)*wiping));
}
// The short passenger blades rotate out from the right or left. Recover
// the rubber centreline, including the offset of each tip from its arm.
void ngCarBlade(vec2 p,inout vec3 trail){
 float r=length(p);
 if(r<.084||r>.666)return;
 bool reverseDrive=ngPivot.x>-.1;
 float reach=reverseDrive?.633:.652;
 float offset=reverseDrive?.055:mix(.068,.044,clamp((r-.103)/.55,0.,1.));
 float angle=atan(p.y,reverseDrive?-p.x:p.x)
     +asin(offset/r)*(reverseDrive?-1.:1.)-(reverseDrive?.0667963:.1577963);
 float arc=reverseDrive?1.408:1.346;
 float sweep=smoothstep(.09,.103,r)*(1.-smoothstep(reach-.004,reach+.004,r))
    *smoothstep(-.008,.006,angle)*(1.-smoothstep(arc-.008,arc+.006,angle));
 if(sweep<=0.)return;
 float crossed=acos(clamp(1.-2.*angle/arc,-1.,1.))*.15915494;
 float elapsed=min(fract(ngSweep-crossed),fract(ngSweep+crossed));
 float damp=(.49+.32*sin(1660.*r)+.18*sin(321.*r))*exp(-4.8*elapsed);
 float where=arc*(.5-.5*cos(6.2831853*ngSweep));
 float lip=max(exp(-abs((angle-where)*r)*380.),exp(-abs(r-reach)*540.));
 trail=min(trail,vec3(mix(1.,smoothstep(.003,.89,elapsed),sweep),1.-damp*sweep,1.-lip*sweep));
}
// Quiescent nuclei and beads gently rolling down the glass. The XY components
// describe the tangent of their refracting surface. Z is projected coverage.
vec4 ngBeads(vec2 p,float freq,float volume,float cleared,float stretch,float t){
 vec2 st=p*freq;
 st.y+=floor(st.x)*.39265;
 st.y/=stretch;
 vec2 id=floor(st);
 vec3 rnd=ngRand(id+freq);
 float spawn=t*(.75+rnd.x*.64)+rnd.z*14.3;
 float age=fract(spawn);
 vec3 shape=ngRand(id.yx+floor(spawn)*.1353-49.);
 float size=(.056+.121*shape.x*shape.x)*smoothstep(.005,.16,age)*(1.-smoothstep(.75,1.,age));
 size*=smoothstep(shape.y-.04,shape.y+.035,volume*cleared);
 if(size<.009)return vec4(0.);
 vec2 dp=fract(st)-vec2(.205+.59*rnd.y,.27+.49*rnd.z-.117*age*age);
 dp.x+=.018*sin(age*5.+17.*rnd.z);
 dp.y+=.11*dp.x*dp.x;
 vec2 v=dp/max(.006,size);
 // Vary the meniscus and contact angle with bead size. At this distance
 // the smallest nuclei are near round, heavier drops stretch and lean.
 v.y*=1.+.37*(1.-shape.x)-.12*shape.z;
 v.x+=v.y*(shape.z-.5)*.42;
 v.x*=1.+v.y*(.036+.247*shape.x*shape.z);
 v+=.046*vec2(sin(v.y*7.+rnd.x*32.),cos(v.x*6.+rnd.y*19.));
 float d=dot(v,v);
 float w=(1.-smoothstep(.61,1.17,d))*smoothstep(.009,.054,size);
 return vec4(v*w,w,0.);
}
// Larger merging drops produce vertical channels and a chain of pinheads.
// Each stream has its own start and contact-angle depinning speed.
vec4 ngStreaks(vec2 p,float t,float amount){
 vec2 s=p*vec2(21.,6.7);
 vec3 rnd=ngRand(vec2(floor(s.x),197.5));
 float slide=t*(.24+.58*rnd.x)+rnd.y*8.76;
 s.y+=slide+.108*sin(slide*5.2);
 vec3 r=ngRand(floor(s)-7.6);
 float x=fract(s.x)-(.21+.58*rnd.y+.073*sin(p.y*35.+rnd.z*17.)+.029*sin(p.y*97.+rnd.x*13.)+.009*sin(p.y*291.+rnd.z*7.));
 float y=fract(s.y)-.166;
 float present=smoothstep(r.z-.076,r.z+.035,amount)*smoothstep(-.162,-.102,y)*(1.-smoothstep(.49,.83,y));
 vec2 g=vec2(x*11.,y*20.);
 g.x*=1.+smoothstep(-.013,.076,y);
 float body=(1.-smoothstep(.69,1.08,dot(g,g)))*present;
 float drip=sin(y*77.+r.x*28.+1.45*sin(23.*y));
 float lane=exp(-abs(x)*(45.+drip*19.))*smoothstep(.002,.032,y)*present;
 float pearl=lane*smoothstep(.3,.97,drip);
 return vec4(g*body+vec2(sign(x),.3)*pearl*1.8,body+pearl,lane);
}
vec3 ngGlass(vec2 uv,float z,vec3 incoming){
 if(z<.31||ngActive>2.5)return incoming;
 vec3 rd=ngOrient*getRay(uv);
 bool carGlass=ngActive>1.5;
 float den=.202*rd.y-rd.z;
 float s=0.;
 vec3 pos=vec3(0.);
 bool side=true;
 vec3 carNormal=vec3(0.);
 // Intersect a raked windscreen in the real wiper spindle frame. Side
 // glass narrows towards the roof, leaving opaque pillars and trim in front.
 if(carGlass){
  vec3 pivot=vec3(0.,ngPivot.z,ngPivot.w);
  carNormal=vec3(0.,-ngSlope.x,ngSlope.y);
  float gap=dot(pivot-ngEye,carNormal);
  float d=dot(rd,carNormal);
  if(d<-.055){
   s=gap/d;
   pos=ngEye+s*rd;
   float t=clamp((pos.y-ngPivot.z)/(ngAperture.x-ngPivot.z),0.,1.);
   side=s<=.04||abs(pos.x)>mix(ngAperture.y,ngAperture.z,t)
         ||pos.y<ngPivot.z-.022||pos.y>ngAperture.x;
  }
  if(side){
   float k=(ngAperture.y-ngAperture.z)/(ngAperture.x-ngPivot.z);
   vec3 pane=vec3(sign(rd.x),k,0.);
   if(dot(rd,pane)<.08)return incoming;
   s=(ngAperture.y+k*ngPivot.z-dot(ngEye,pane))/dot(rd,pane);
   pos=ngEye+s*rd;
   if(pos.z>ngAperture.w||pos.y<ngPivot.z||pos.y>ngAperture.x||
      pos.z<ngPivot.w+(pos.y-ngPivot.z)*ngSlope.x/ngSlope.y-.01)return incoming;
   carNormal=-normalize(pane);
  }
 }else{
 if(den>.13){
  float a=ngEye.z+3.222-(ngEye.y-2.165)*.202;
  s=a/den;
  float x=ngEye.x+rd.x*s;
  if(abs(x)<1.44){
   // Newton iterations use the derivative of the swept A-pillar return.
   for(int i=0;i<3;i++){
    float x2=x*x;
    s-=(s*den-a+ngBow(x))/max(.13,den+rd.x*x*(.136+.176*x2*x2*x2));
    x=ngEye.x+rd.x*s;
   }
   pos=ngEye+s*rd;
   side=abs(pos.x)>1.045||pos.y<2.162||pos.y>3.231;
  }
 }
 if(side){
  if(abs(rd.x)<.075)return incoming;
  s=(sign(rd.x)*1.212-ngEye.x)/rd.x;
  float x=1.227-.027*smoothstep(2.10,3.20,ngEye.y+s*rd.y);
  s=(sign(rd.x)*x-ngEye.x)/rd.x;
  pos=ngEye+rd*s;
  // The rear corner light is not rectangular. Intersect the exact sill and
  // each straight run of the weatherstrip from tractorCab.windowEdge.
  float y=pos.y;
  float rearZ=-2.921+.238*sat((y-2.047)/.007)+.727*sat((y-2.054)/.083)
       +.179*sat((y-2.137)/.061)+.113*sat((y-2.198)/.074)
       +.159*sat((y-2.272)/.343)+.019*sat((y-2.615)/.096)
       -.020*sat((y-2.711)/.154)-.092*sat((y-2.865)/.359);
  float frontZ=-2.921+.157*sat((y-2.047)/1.177);
  if(pos.z<frontZ+.014||pos.z>rearZ-.015||abs(pos.z+1.851)<.018||
     y<2.057||y>3.211)return incoming;
 }
 }
 if(s<.07||s>z-.006)return incoming;
 float h2=pos.x*pos.x;
 vec3 N=side?vec3(-sign(rd.x),-.021,0.):normalize(vec3(-pos.x*(.136+.176*h2*h2*h2),-.202,1.));
 if(carGlass)N=carNormal;
 vec3 dir=normalize(rd);
 float graz=1.-clamp(-dot(N,dir),0.,1.);
 float lightDay=1.-night*.965;
 float sun=pow(max(0.,dot(dir,ngOrient*solar)),10.)*transmission;
 vec2 p=vec2(side?pos.z*sign(rd.x):pos.x,pos.y-2.193);
 if(carGlass)p.y=(pos.y-ngPivot.z)/(side?1.:ngSlope.y);
 vec3 color=incoming*(side?vec3(.918,.967,.968):vec3(.956,.985,.982));
 // Frit and shallow gradient across the top of the laminated front glass.
 if(!side){
  float band=carGlass?smoothstep(ngAperture.x-.079,ngAperture.x,pos.y):smoothstep(2.996,3.188,pos.y);
  color*=mix(vec3(1.),vec3(.66,.77,.84),band);
 }
 // Dash reflected by the inside of the laminate. Trace to the dash/cowl in
 // cabin space and fetch its actual colour only when it lies on screen.
 vec3 reflected=reflect(dir,N);
 if(reflected.y<-.035){
  float rayT=((carGlass?ngPivot.z+.012:2.306)-pos.y)/reflected.y;
  vec3 ray=pos+reflected*rayT-ngEye;
  vec3 project=ngScreen*ray;
  vec2 sampleUv=.5+.5*project.xy/max(.012,-project.z);
  vec2 edge=min(sampleUv,1.-sampleUv);
  float mask=smoothstep(.0,.094,min(edge.x,edge.y))*smoothstep(.08,.2,-project.z);
  if(mask>.001&&rayT>0.){
   mask*=1.-smoothstep(1.32,1.72,depth(sampleUv));
   // Passenger-car tablets sit further back and face the rider, so
   // only a low, defocused component reaches the raked windscreen.
   vec3 reflectedLight=min(vec3(.73),textureLod(colorT,sampleUv,carGlass?3.65:1.73).rgb);
   float f=carGlass?(.035+.09*graz*graz)*(1.-.45*night):(.079+.31*graz*graz);
   color+=reflectedLight*mask*f;
  }
 }
 // Impossibly clean glass gives away the missing interface. Keep grit on
 // the glass and light it at grazing angles, without tinting the dash.
 float speckle=ngRand(floor(p*816.)).x;
 float haze=textureLod(billow,p*.739,1.).g;
 color+=(.0026+.011*sun)*lightDay*haze*vec3(.93,.98,1.);
 color+=smoothstep(.991,.99995,speckle)*(.012+.154*sun)*lightDay;
 float water=ngRun.x;
 if(water<.008)return color;
 vec3 wipe=vec3(1.);
 if(!side&&carGlass){
  ngCarBlade(p-vec2(ngPivot.x,0.),wipe);
  ngCarBlade(p-vec2(ngPivot.y,0.),wipe);
 }else if(!side){
  ngBlade(p+vec2(.11,0.),wipe);
  ngBlade(p-vec2(.884,0.),wipe);
 }
 float time=side?ngFlow.y:ngFlow.x;
 float supply=water*(side?1.09:1.26);
 float clear=wipe.x;
 float drift=side?sign(rd.x)*ngRun.z*.369:ngRun.w*.49;
 vec2 pos2=vec2(p.x+p.y*drift,p.y);
 vec4 drops=ngBeads(p,70.,supply,mix(.028,1.,clear),1.23,time*.58)
           +ngBeads(p,147.,supply*.86,mix(.047,1.,clear),1.09,time*.78)*.68
           +ngBeads(p,33.,supply,mix(.005,1.,clear),1.52,time*.33);
 drops+=ngStreaks(pos2,time,water*clear)*min(1.,clear*5.);
 vec2 tangent=drops.xy;
 float cover=clamp(drops.z,0.,1.);
 float margin=1.-wipe.z;
 float blur=(1.-wipe.y)*water;
 color*=1.-.033*blur;
 color+=lightDay*vec3(.82,.91,1.)*(water*.046*margin+blur*.025+.035*drops.w);
 if(cover>.001){
  // Finite-curvature water lenses. Sample only radiance outside the cab,
  // avoiding unrelated instrument markings bleeding over the window seal.
  vec2 off=-tangent*vec2(pixel.x/pixel.y,1.)*vec2(.031,.046);
  vec2 pick=uv+off;
  if(depth(pick)<s-.045)pick=uv-off*.28;
  if(depth(pick)<s-.045)pick=uv;
  vec3 refracted=textureLod(colorT,pick,1.54).rgb;
  float sparkle=exp(-dot(tangent-vec2(-.27,.48),tangent-vec2(-.27,.48))*18.);
  float rim=smoothstep(.35,.75,length(tangent));
  vec3 catchlight=vec3(.68,.83,1.)*(.41*sparkle+.083*max(.0,-tangent.y))*(.111+.88*lightDay+sun*2.);
  color=mix(color,min(refracted,vec3(3.))*(.767-.38*rim)+catchlight,cover*.87);
 }
 return color;
}
`;
