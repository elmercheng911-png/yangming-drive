import * as T from './vendor/three.module.min.js';
import {mobile,texturePath} from './mobile.js';
import {scree} from './botany.js';
import {drawScar,sulphur} from './ride/geothermal.js';
import {uplandGround} from './ride/forest-upland.js';
import {movingClouds,cloudLayer,skyMotion} from './ride/trialClouds.js';
import {updateGust} from './ride/gust.js';
const V=T.Vector3,C=T.Color;
export async function uniforms(){
 const textures=await Promise.all(['billow','grit'].map(name=>new T.TextureLoader().loadAsync(texturePath(name+'.png'))));
 for(let t of textures){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=mobile?1:4}
 const [tar,pavingMap,rockMap,skyMap]=await Promise.all(['asphalt','paving','rock','sky'].map(async name=>{
  const path='macao/'+name+'.jpg';
  const tex=await new T.TextureLoader().loadAsync(texturePath(path));
  if(name!=='paving')tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=T.RepeatWrapping;tex.wrapT=name==='sky'?T.ClampToEdgeWrapping:T.RepeatWrapping;
  tex.anisotropy=name==='sky'?1:mobile?2:8;return tex;
 }));
 let values={tar,pavingMap,rockMap,skyMap,snow:0,billow:textures[0],grit:textures[1],solar:new V(),moon:new V(),drift:new T.Vector2(),fogTint:new C(),sunTint:new C(),
  cloud:0,rain:0,mist:0,night:0,clockT:0,gold:0,lunar:0,wet:0,mirrorMap:null,mirrorVP:new T.Matrix4(),mirrorOn:0,roadPlane:new T.Vector4(0,1,0,0),roadPass:0,
  carPos:new V(),carDir:new V(),brakeOn:0,bike:0,lampsOn:0,beam:0,mountainAir:0,coastFilm:0,transmission:0,skyDisk:1};
 return Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]));
}
export function land(scene,g,U){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 let ctx=canvas.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,512,512);ctx.fillStyle='white';ctx.filter='blur(7px)';ctx.beginPath();
 if(g.jinshan){ctx.filter='blur(3px)';drawScar(ctx)}else if(!g.north)for(let [x,z] of scree)ctx.lineTo(x-190,420-z);ctx.fill();
 const mask=new T.CanvasTexture(canvas);
 const mat=new T.MeshStandardMaterial({map:g.ortho,roughness:.98,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U,{screeMask:{value:mask},span:{value:g.orthoSize}});
  s.vertexShader='varying vec3 WP,Wn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nWP=position;Wn=normal;');
  s.fragmentShader='varying vec3 WP,Wn;uniform sampler2D grit,billow,screeMask,rockMap;uniform float wet,span,snow,clockT;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 uv=WP.xz+.26*vec2(WP.y,-WP.y);
   vec3 noise=texture2D(billow,uv*.0016).rgb;
   vec3 detail=texture2D(grit,uv*.096).rgb;
   float chips=texture2D(grit,uv*.317).g;
   vec3 ortho=texture2D(map,vMapUv).rgb;
   float farAway=smoothstep(.42,.495,max(abs(WP.x),abs(WP.z))/span);
   float slope=smoothstep(.15,.44,1.-abs(normalize(Wn).y));
   vec3 grass=mix(vec3(.036,.052,.022),vec3(.147,.132,.052),noise.b);
   vec3 boulder=vec3(.124,.107,.079)*(.52+noise.g);
   vec3 turf=mix(grass,boulder,slope);
   float dist=length(cameraPosition-WP);
   vec3 surface;
   if(span>20000.){
    vec3 low=mix(vec3(.031,.059,.023),vec3(.092,.119,.042),noise.r);
    vec3 upland=mix(vec3(.083,.102,.034),vec3(.24,.19,.079),noise.b);
    surface=mix(low,upland,smoothstep(710.,910.,WP.y+noise.g*94.));
    surface=mix(surface,boulder,slope*.92);
    surface*=.48+.72*detail.g+.38*chips+.23*noise.r;
    // Low-frequency groves and the smaller crown shadows remain visible
    // beyond the draw radius of individual shrubs and trees.
    vec3 copses=texture2D(billow,uv*.0071+noise.gb*.058).rgb;
    vec3 crowns=texture2D(billow,uv*.036+copses.rg*.046).rgb;
    float woods=(1.-smoothstep(650.,782.,WP.y+noise.b*82.))*(1.-slope*.85);
    float pockets=smoothstep(.32,.69,copses.r*.49+copses.g*.26+noise.b*.25);
    float shade=.45+.72*crowns.r+.49*detail.b;
    vec3 forest=mix(vec3(.011,.03,.018),vec3(.047,.081,.028),pockets)*shade;
    vec3 meadow=surface*(.52+.62*copses.r+.38*crowns.b);
    surface=mix(surface,mix(meadow,forest,woods),smoothstep(38.,108.,dist));
    vec2 face=mat2(.73,-.68,.68,.73)*WP.xz+WP.y*vec2(.58,.38);
    vec3 stands=texture2D(billow,face*.013+noise.rg*.096).rgb;
    vec3 tree=texture2D(billow,face*.059+stands.gr*.144).rgb;
    float aspect=clamp(.5+.51*normalize(Wn).z-.37*normalize(Wn).x,.0,1.);
    float ravine=smoothstep(.3,.78,.24*noise.g+.53*stands.b+.23*crowns.r);
    vec3 ridge=mix(vec3(.012,.028,.021),vec3(.066,.119,.049),.32*aspect+.68*ravine);
    ridge*=.27+.97*tree.r+.42*stands.g;
    float hillside=smoothstep(25.,74.,WP.y)*(1.-smoothstep(560.,780.,WP.y))*smoothstep(210.,480.,dist);
    surface=mix(surface,ridge,hillside*.88);
    vec2 swell=WP.xz*vec2(.021,.129);
    float ripple=texture2D(grit,swell+vec2(.024,.061)*clockT).r;
    float sheen=pow(clamp(.7*ripple+.47*texture2D(grit,swell*.46-.028*clockT).g,0.,1.),7.);
    vec3 sea=mix(vec3(.033,.137,.168),vec3(.087,.216,.241),noise.g)+vec3(.44,.53,.53)*sheen;
    sea+=vec3(.24,.27,.26)*smoothstep(.06,.32,WP.y)*(1.-smoothstep(.32,.77,WP.y))*(.4+.6*detail.b);
    surface=mix(sea,surface,smoothstep(.39,1.3,WP.y));
   }else if(span>3000.){
    // North: keep the photographed shadows. Brightness is not a land-cover
    // measurement. Only fade to the procedural terrain at the atlas edge.
    float micro=texture2D(grit,uv*.79).r;
    float grain=mix(.35+detail.g*.85+chips*.36+micro*.2,1.,smoothstep(40.,155.,dist));
    surface=mix(ortho*1.39*grain,turf,farAway);
   }else{
    surface=mix(turf,mix(ortho,ortho*1.45+vec3(.013,.019,.004),.68),(1.-farAway)*(.24+.76*smoothstep(19.,135.,dist)));
    float bleached=texture2D(screeMask,(WP.xz-vec2(190.,-92.))/512.+(noise.bg-.5)*.033).r;
    surface=mix(surface,mix(vec3(.51,.408,.245),vec3(.18,.158,.128),noise.g),bleached);
    surface*=.29+.58*detail.g+.29*detail.r+.32*chips;
    float sparse=smoothstep(.19,.48,dot(surface,vec3(.2,.7,.1)))*(1.-bleached);
    surface=mix(surface,turf,sparse*.74);
   }
   ${g.jinshan?uplandGround+sulphur:''}
   vec3 rocks=texture2D(rockMap,uv*.169).rgb;
   surface=mix(surface,surface*(.58+2.7*rocks)+rocks*.089,(1.-smoothstep(55.,142.,dist))*(.46+.49*slope));
   float blanket=snow*smoothstep(.01,.7,abs(Wn.y)*.68+noise.g*.47+.32*detail.g-.27);
   diffuseColor.rgb=mix(surface*(1.-.31*wet),vec3(.64,.715,.79)*(.68+.21*chips+.19*detail.g),blanket);
  `);
 };
 const mesh=new T.Mesh(g.terrain,mat);mesh.receiveShadow=true;scene.add(mesh);
}
const skyFragment=`
varying vec3 vDir;
uniform sampler2D billow,skyMap;
uniform vec3 solar,moon,fogTint,sunTint;
uniform float cloud,mist,rain,night,gold,transmission,lunar,skyDisk,coastFilm,mountainAir;
uniform vec2 drift;
#ifdef MOUNTAIN_CLOUDS
${movingClouds}
#endif
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 vec3 dir=normalize(vDir);
 float alt=max(0.,dir.y),up=smoothstep(.0,.77,alt),sunD=length(dir-solar),mu=max(0.,dot(dir,solar));
 float a=exp(-4.8*alt),halo=exp(-sunD*3.4);
 vec3 blue=mix(vec3(.15,.386,.78),vec3(.032,.126,.357),up);
 vec3 dusk=mix(vec3(.39,.22,.27),vec3(.052,.089,.205),sqrt(alt));
 vec3 zenith=mix(mix(blue,dusk,gold),vec3(.0021,.006,.020),night);
 vec3 col=mix(zenith,fogTint,a);
 col+=(1.-night)*sunTint*(.27*halo+.2*mu*mu+.52*gold*exp(-3.*alt))*(1.-cloud);
 #ifdef MOUNTAIN_CLOUDS
 ${cloudLayer}
 #else
 // Perspective cloud sheets at two altitudes, drifting with the local wind.
 vec2 coord=dir.xz/(alt+.095)*.076-drift*.000083;
 vec3 n=texture2D(billow,coord).rgb;
 float bill=n.g*.53+n.r*.24+texture2D(billow,coord*2.71-drift*.00008).b*.15+texture2D(billow,coord*6.).r*.08;
 float cover=smoothstep(.65-cloud*.59,.87-cloud*.56,bill);
 cover=mix(cover,1.,cloud*cloud*.87);
 vec3 rim=sunTint*(.49+1.12*halo)*(1.-night);
 vec3 deck=mix(fogTint*(1.13-.79*bill),rim,(1.-cloud)*(.66+.22*mu));
 deck+=rim*pow(mu,9.)*(1.-cloud)*.54;
 vec3 high=texture2D(billow,dir.xz/(alt+.165)*vec2(.142,.47)-drift*.000057).rgb;
 col+=high.g*max(high.b-.37,0.)*.42*(1.-night);
 col=mix(col,deck,cover*smoothstep(.005,.105,alt));
 vec2 sphere=vec2(.5+(atan(dir.z,dir.x)-atan(solar.z,solar.x))*.15915494,.5+asin(clamp(dir.y,-1.,1.))*.31831);
 vec3 clearSky=texture2D(skyMap,sphere+vec2(drift.x*.000003,0.)).rgb;
 col=mix(col,clearSky*1.17,(1.-night)*(1.-gold)*(1.-cloud)*.86*smoothstep(.001,.12,alt));
 #endif
 #ifdef COAST_LENS
 if(coastFilm>.5){
 // A cool upper sky falls into a bank of salt haze at sea level. Cloud motion
 // is driven by the same wind integral and low field as the sun meter.
 vec3 vapor=texture2D(billow,dir.xz/(alt+.133)*vec2(.062,.288)-drift*.000073).rgb;
 vec3 gull=texture2D(billow,dir.xz/(alt+.11)*vec2(.127,.61)-drift*.000129).rgb;
 float shear=vapor.g*.63+vapor.r*.17+gull.r*.2;
 float low=smoothstep(.012,.091,alt)*(1.-smoothstep(.16,.43,alt));
 float front=smoothstep(.435,.734,shear)*low;
 float sunward=smoothstep(-.98,1.,dot(dir,solar));
 float goldAir=gold*(1.-night)*(1.-cloud*.76);
 vec3 lapis=vec3(.072,.159,.356);
 vec3 rose=mix(vec3(.735,.365,.286),vec3(1.24,.398,.113),sunward);
 vec3 blush=mix(vec3(1.,.624,.29),vec3(1.88,.795,.232),sunward);
 vec3 twilight=mix(mix(blush,rose,smoothstep(.0,.135,alt)),lapis,smoothstep(.068,.44,alt));
 vec3 rimPink=mix(vec3(.244,.162,.192),vec3(1.05,.515,.24),shear*shear+.14*sunward);
 twilight=mix(twilight,rimPink,.67*front);
 twilight+=vec3(.88,.38,.094)*pow(mu,6.);
 col=mix(col,twilight,.79*goldAir);
 float daySky=(1.-gold)*(1.-cloud)*(1.-night);
 col=mix(col,vec3(.069,.281,.647),daySky*smoothstep(.006,.27,alt)*(.46-.34*cover));
 col+=daySky*(.156*front-.058*low);
 col*=1.-rain*(.2+front*.39);
 col+=vec3(.0037,.0061,.0091)*night*front;
 // The warmer scattered layer sits below the summit. Cool the zenith at altitude.
 col=mix(col,col*vec3(.92,.976,1.024),mountainAir*daySky*smoothstep(.13,.64,alt));
 col+=mountainAir*low*vec3(.061,.078,.083)*(1.-night)*(.6+.4*shear);
 }
 #endif
 float openAir=(1.-night)*(1.-cloud)*(1.-gold);
 float zen=smoothstep(.01,.52,alt);
 col=mix(col,col*vec3(.66,.857,1.095),openAir*zen*.91);
 // More forward scattering in the direction of sunlit haze.
 col+=sunTint*transmission*pow(max(mu,.0),15.)*.073*(1.-zen*.43);
 float atten=transmission*max(.0,1.-cover*.69);
 col+=sunTint*(.22*halo+skyDisk*(.67*halo+4.5*exp(-21.*sunD)+16.*exp(-58.*sunD)+64.*(1.-smoothstep(.008,.012,sunD))))*atten;
 if(night>.001){
  vec2 uv=vec2(atan(dir.x,dir.z),asin(clamp(dir.y,-1.,1.)))*346.;
  float k=hash(floor(uv));
  float star=smoothstep(.996,.99998,k)*(1.-smoothstep(.06,.34,length(fract(uv)-.5)));
  float d=length(moon-dir);
  vec3 nl=(dir-moon)/.013;
  vec3 norm=nl-moon*sqrt(max(.0,1.-dot(nl,nl)));
  float phase=smoothstep(-.055,.067,dot(norm,solar));
  vec3 light=vec3(.73,.84,1.)*((1.-smoothstep(.0118,.013,d))*(.033+phase*2.7)+lunar*.35*exp(-23.*d)+.94*star);
  col+=light*night*(1.-cover)*smoothstep(.005,.09,alt);
 }
 col=mix(col,fogTint,mist*mist);
 gl_FragColor=vec4(col,1.);
}`;
export function illumination(r,scene,U,height){
 const clouds=globalThis.document?.documentElement?.hasAttribute('data-helmet-trial')?skyMotion(T,U):null;
 const skyMat=new T.ShaderMaterial({uniforms:U,defines:{...(clouds?{MOUNTAIN_CLOUDS:1}:{}),...(globalThis.cineKm?{COAST_LENS:1}:{})},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,fragmentShader:skyFragment});
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),skyMat);sky.frustumCulled=false;sky.renderOrder=3;scene.add(sky);
 const capture=new T.Scene();capture.add(sky.clone());
 const probe=mobile?null:new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const cube=probe?new T.CubeCamera(.01,8,probe):null;
 if(probe)scene.environment=probe.texture;
 const tubeCeiling=new C(.82,.79,.74),tubeFloor=new C(.29,.28,.256);
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();
 scene.add(sun,sun.target,hemi);
 sun.castShadow=!mobile;Object.assign(sun.shadow.camera,{top:56,bottom:-56,left:-56,right:56,near:1,far:315});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.normalBias=.029;sun.shadow.bias=-.00014;sun.shadow.radius=2.1;
 const sx=new V(),sy=new V(),axisUp=new V(0,1,0);
 if(clouds){
  // Match the shadow camera to the precision of the moving leaf silhouettes.
  Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.012;sun.shadow.bias=-.000046;
 }
 let last=-1e5,lastH=-1,lastCloud=-1,lastQ=-1;
 // The directional map sees nearby trees. The valley walls beyond its
 // reach can hide the sun entirely during the first and last hours of day.
 function ridgeLight(eye,dir){
  const flat=Math.hypot(dir.x,dir.z);
  if(!height||flat<.001||dir.y<=0.)return 1.;
  let slope=0.;
  for(let d=75;d<2750;d*=1.081){
   const ground=height(eye.x+dir.x*d/flat,eye.z+dir.z*d/flat);
   slope=Math.max(slope,(ground-eye.y-2.4)/d);
  }
  return T.MathUtils.smoothstep(dir.y-flat*slope,-.015,.018);
 }
 function update(dt,camera,e,q,car){
  let {night,gold,cloud,fog,rain}=e;
  U.coastFilm.value=globalThis.cineActive?1:0;
  U.mountainAir.value=globalThis.cineMountain?.52+.48*T.MathUtils.smoothstep(camera.position.y,100,850):0;
  U.solar.value.copy(e.sun);U.moon.value.copy(e.moon);
  U.drift.value.x+=dt*e.windX;U.drift.value.y+=dt*e.windZ;
  for(let k of ['snow','cloud','rain','night','gold','wet','lunar'])U[k].value=e[k];
  U.mist.value=fog;U.clockT.value=e.time;U.lampsOn.value=e.lamps;
  let transmit=(1-cloud*.89)*(1-fog*.94)*T.MathUtils.smoothstep(e.sun.y,-.014,.046);
  if(clouds){updateGust(dt,e,car);transmit*=clouds(dt,e,car)*Math.min(ridgeLight(camera.position,e.sun),e.coastDirect??1)}
  const enclosure=e.bore||0,roof=e.sunCover||0;
   // In solid rain clouds the remaining daylight is diffuse.
   transmit*=(1-roof)*(1-T.MathUtils.smoothstep(cloud,.79,.94)*T.MathUtils.smoothstep(rain,.12,.62));
   sun.userData.directSun=transmit;
   U.transmission.value=transmit;U.beam.value=e.lights?1:0;
  let tint=U.fogTint.value.setRGB(.84,1,1.16).lerp(new C(.68,.716,.764),cloud).lerp(new C(1.23,.55,.24),gold*(1-cloud*.76)).multiplyScalar(1-rain*.59).lerp(new C(.012,.024,.047),night);
  if(globalThis.cineActive){
    // Aerial perspective at the visible sea horizon.
    tint.multiply(new C(.84,.91,.982).lerp(new C(.82,.94,1.06),gold));
    if(night>.01)tint.lerp(new C(.008,.016,.029),night);
  }
  let ray=U.sunTint.value.setRGB(1,.93,.786).lerp(new C(1,.406,.113),gold);
  if(q!==lastQ){
   let n=clouds&&q===2&&!mobile?Math.min(8192,r.capabilities.maxTextureSize):[1024,2048,4096][q];sun.shadow.mapSize.set(n,n);
   if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
   lastQ=q;
  }
  const moon=Math.max(0,e.moon.y)*e.lunar*(1-cloud);
  scene.environmentIntensity=(.48+.34*night)*(1-enclosure);
  hemi.color.setRGB(.54,.692,.926).lerp(new C(.445,.482,.514),cloud).lerp(new C(.45,.33,.29),gold).lerp(new C(.048,.084,.17),night);
  hemi.groundColor.setRGB(.27,.247,.194).lerp(new C(.024,.033,.051),night);
  hemi.intensity=(1.41+cloud*.46)*(1-rain*.39)*(1-enclosure)+.47*enclosure;
  if(enclosure>0){
   hemi.color.lerp(tubeCeiling,enclosure);hemi.groundColor.lerp(tubeFloor,enclosure);
  }
  if(globalThis.cineActive){
    // Low sky, rather than direct sunlight, fills the shade at twilight.
    hemi.color.lerp(new C(.484,.433,.518),gold*.78*(1-cloud));
    hemi.groundColor.lerp(new C(.36,.249,.193),gold*.8);
    hemi.intensity*=1-.09*(1-gold)*(1-night)*(1-cloud);
  }
  if(globalThis.cineActive){
   const cover=1-(e.coastSky??1);
   hemi.intensity*=1-cover*(.64-.22*night);
   hemi.groundColor.lerp(new C(.13,.106,.091),cover*.29*(1-night));
  }
  const clear=(1-night)*(1-cloud);
  hemi.intensity*=1-.16*clear;
  hemi.color.lerp(new C(.423,.609,.925),.48*clear);
  hemi.groundColor.lerp(new C(.32,.241,.172),.35*clear);
  sun.color.copy(ray).lerp(new C(.44,.592,1),night);
  sun.intensity=transmit*(4.93-gold*1.26)+night*moon*.58*(1-roof);
  let center=sun.target.position;
  const source=night>.94?e.moon:e.sun;
  if(clouds){
   // Quantise in light space, not world XYZ. Camera motion no longer
   // introduces a three-metre jump in a tree's projected silhouette.
   const unit=96/sun.shadow.mapSize.x;
   center.set(car.x,car.y,car.z);
   sx.crossVectors(axisUp,source).normalize();sy.crossVectors(source,sx);
   for(const axis of [sx,sy]){
    const d=center.dot(axis);
    center.addScaledVector(axis,Math.round(d/unit)*unit-d);
   }
  }else center.set(Math.round(car.x/3)*3,Math.round(car.y/3)*3,Math.round(car.z/3)*3);
  sun.position.copy(center).addScaledVector(source,148);
  r.shadowMap.autoUpdate=false;
  if(!cube)return;
  r.shadowMap.needsUpdate=sun.intensity>.006||last<0;
  if(last<0||Math.abs(lastH-e.hour)>.12||Math.abs(lastCloud-cloud)>.09||e.time-last>(clouds?.65:4)){
   U.skyDisk.value=0;try{cube.update(r,capture)}finally{U.skyDisk.value=1}probe.texture.needsPMREMUpdate=true;last=e.time;lastCloud=cloud;lastH=e.hour;
   r.shadowMap.needsUpdate=true;
  }
 }
 return update;
}
