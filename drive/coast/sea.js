import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';

// A single nested-density grid. Its centre is locked to metre cells, while
// the phase and crest noise are evaluated in fixed east/south coordinates.
function swellGrid(study){
 const n=mobile?48:study?168:118;
 const grid=new T.PlaneGeometry(2,2,n*2,n*2);
 grid.rotateX(-Math.PI*.5);
 const P=grid.attributes.position;
 function expand(v){
  const f=Math.abs(v);
  return Math.sign(v)*(36*f+121*f**3+520*f**8+18400*f**29);
 }
 for(let i=0;i<P.count;i++) P.setXYZ(i,expand(P.getX(i)),0,expand(P.getZ(i)));
 grid.computeBoundingSphere();
 return grid;
}
export async function loadBreakers(){
 const loader=new T.TextureLoader();
 async function layer(name){
  const tex=await loader.loadAsync('coast/'+name+'.png');
  tex.flipY=false;tex.colorSpace=T.NoColorSpace;
  tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.LinearFilter;
  return tex;
 }
 const [tex,tide,port]=await Promise.all([layer('sea'),mobile?null:layer('tide').catch(()=>null),mobile?null:layer('tide-port').catch(()=>null)]);
 tex.port=port;
 tex.tide=tide;
 return tex;
}
export function sea(U,shore,breakers){
 const coast=shore;
 const study=!!(globalThis.cineKm&&!mobile&&coast.tide);
 breakers=coast.tide||breakers;
 const uniforms={...U,coast:{value:coast},shoreline:{value:breakers||coast},portMap:{value:coast.port||coast},shelter:{value:coast.shelter||null},
  skyProbe:{value:null},hasSky:{value:0},seaWind:{value:new T.Vector2(-2,-1)}};
 const material=new T.ShaderMaterial({
  uniforms,defines:breakers?{FINE_SHORE:1,...(coast.port?{PORT_WATER:1}:{}),...(study?{CINE_SWELL:1}:{})}:{},side:T.FrontSide,
  vertexShader:`
   varying vec3 shorePoint,gradient;
   uniform float clockT,rain;
   uniform sampler2D shelter;
   uniform vec2 seaWind;
   #ifdef CINE_SWELL
    uniform sampler2D shoreline;
   #endif
   // Amplitudes, wavelengths in metres. Each component travels with its own
   // deep-water dispersion speed. Carry the analytic slope to the fragment.
   void train(inout vec3 offset,inout vec3 slope,vec2 p,vec2 dir,float l,float a,float skew){
    float k=6.283185/l;
    float phase=k*dot(dir,p)-clockT*sqrt(9.81*k)+skew;
    float sn=sin(phase),cs=cos(phase);
    offset.y+=a*sn;
    offset.xz+=dir*(.58*a*cs);
    slope.xz+=a*k*cs*dir;
    slope.y+=a*k*sn;
   }
   void main(){
    vec3 p=(modelMatrix*vec4(position,1.)).xyz;
    vec3 d=vec3(0.);gradient=vec3(0.);
    float range=length(p.xz-cameraPosition.xz);
    float gust=.72+.026*min(14.,length(seaWind))+.36*rain;
    float waves=gust*(1.-smoothstep(185.,940.,range));
    waves*=1.-.84*smoothstep(.1,.82,texture2D(shelter,p.xz/65536.+vec2(.50024414)).r);
    #ifdef PORT_WATER
    float bay=1.-smoothstep(.77,1.17,length((p.xz-vec2(2400.,-5490.))/vec2(1300.,1720.)));
    float outer=smoothstep(-10600.,-7800.,p.x)*(1.-smoothstep(-7500.,-5200.,p.z));
    waves*=1.-.86*bay;
    train(d,gradient,p.xz,vec2(-.483,.876),22.7,.238*waves*outer,4.12);
    train(d,gradient,p.xz,vec2(-.14,.990),11.8,.099*waves*outer,1.4);
    #endif
    vec2 w=normalize(vec2(-.84,-.24)+.097*seaWind);
    train(d,gradient,p.xz,w,19.4,.195*waves,1.8);
    train(d,gradient,p.xz,mat2(.858,.514,-.514,.858)*w,9.6,.115*waves,.61);
    train(d,gradient,p.xz,mat2(.77,-.638,.638,.77)*w,6.33,.077*waves,4.32);
    train(d,gradient,p.xz,vec2(-.976,.218),4.16,.037*waves,2.48);
    #ifdef FINE_SHORE
     float north=smoothstep(6500.,12300.,-p.x)*smoothstep(6400.,12400.,-p.z);
     train(d,gradient,p.xz,vec2(.485,.874),31.4,.225*waves*north,3.2);
     train(d,gradient,p.xz,vec2(-.165,.986),14.6,.122*waves*north,.34);
    #endif
    #ifdef CINE_SWELL
     // At Tiaoshi the seaward edge is mostly north. Bend the wave train
     // in towards the shelf, then lift the front as the water shoals.
     vec2 coastUV=(p.xz+vec2(30000.,24500.))/22528.;
     float shelf=texture2D(shoreline,coastUV).r*127.5;
     float edge=1.-smoothstep(7.,42.,shelf);
     float shoreward=waves*(1.-smoothstep(135.,470.,range))*(1.+edge*.31);
     float shoalDir=sin(p.x*.034+p.z*.016)*.77;
     train(d,gradient,p.xz,vec2(-.367,.930),12.8,.187*shoreward,2.4+shoalDir);
     train(d,gradient,p.xz,vec2(-.581,.814),7.1,.076*shoreward,1.8-shoalDir*.45);
     train(d,gradient,p.xz,vec2(.133,.991),4.62,.047*shoreward,.34+shoalDir*.34);
     d*=.74+.26*smoothstep(.5,6.,shelf);
    #endif
    shorePoint=p+d;
    gl_Position=projectionMatrix*viewMatrix*vec4(shorePoint,1.);
   }`,
  fragmentShader:`
   varying vec3 shorePoint,gradient;
   uniform sampler2D coast,shoreline,billow,grit,skyMap,portMap,shelter;
   uniform samplerCube skyProbe;
   uniform vec2 seaWind;
   uniform vec3 solar,sunTint,fogTint,moon;
   uniform float transmission,hasSky,night,clockT,rain,cloud,mist,gold,lunar;
   vec2 facet(vec2 q,vec2 dir,float k,float omega,float t,float gain) {
    float x=k*dot(q,dir)-omega*t;
    return dir*cos(x)*gain*(1.-smoothstep(.65,3.14,fwidth(x)));
   }
   void main(){
    vec3 p=shorePoint;
    vec3 V=normalize(cameraPosition-p);
    float d=distance(cameraPosition,p);
    float t=clockT;
    float day=1.-night;
    float old=texture2D(coast,((p.xz+vec2(32768.,32768.))/32.+.5)/2048.).r;
    float coastM=old*183.;
    float calm=0.,inlet=0.;
    #ifdef FINE_SHORE
     vec2 uv=(p.xz+vec2(30000.,24500.))/22528.;
     float m=texture2D(shoreline,uv).r*127.5;
     float zone=1.-smoothstep(.483,.499,max(abs(uv.x-.5),abs(uv.y-.5)));
     coastM=mix(coastM,m,zone*(1.-smoothstep(108.,127.,m)));
     #ifdef PORT_WATER
      vec2 pq=(p.xz+vec2(10500.,17200.))/17408.;
      float localDist=texture2D(portMap,pq).r*127.5;
      inlet=1.-smoothstep(.475,.499,max(abs(pq.x-.5),abs(pq.y-.5)));
      coastM=mix(coastM,localDist,inlet*(1.-smoothstep(103.,127.,localDist)));
      calm=1.-smoothstep(.77,1.17,length((p.xz-vec2(2400.,-5490.))/vec2(1300.,1720.)));
     #endif
    #endif
    vec2 wind=vec2(-.35,-.13)+seaWind*.019;
    vec2 swell=texture2D(billow,p.xz*.014-t*.013*wind).rg-.5;
    vec2 q=p.xz+swell*1.47;
    vec2 oil=mat2(.788,.616,-.616,.788)*q;
    vec2 riff=texture2D(billow,(q-wind*t)*vec2(.09,.169)).gb-.5;
    vec2 ripples=texture2D(grit,oil*vec2(.184,.53)-t*vec2(.03,.08)+.052*riff).rg-.5;
    vec2 cap=texture2D(grit,q*vec2(.77,.382)+t*vec2(.112,.061)).br-.5;
    float rough=clamp(.91+.026*length(seaWind)+.21*rain,.9,1.6);
    calm=max(calm,smoothstep(.1,.82,texture2D(shelter,p.xz/65536.+vec2(.50024414)).r));
    rough*=1.-.61*calm;
    vec2 chops=facet(q,vec2(-.98,.199),2.92,5.35,t,.061)
              +facet(q,vec2(-.602,-.799),5.07,7.05,t,.044)
              +facet(q,vec2(.014,-1.),8.23,8.98,t,.037);
    vec2 gusts=texture2D(billow,oil*vec2(.041,.096)+t*vec2(.005,-.02)+.081*riff).rb-.5;
    vec2 slope=gradient.xz/(1.-.51*gradient.y)+swell*.092;
    slope+=rough*(chops+.192*riff+.23*ripples+.205*cap+.215*gusts)*(1.-.42*smoothstep(50.,350.,d));
    #ifdef FINE_SHORE
     float shoal=1.-smoothstep(2.,42.,coastM);
     float front=coastM+3.4*swell.x+1.16*riff.r;
     float trainPhase=.565*front+t*1.96+1.2*sin(front*.13+t*.38);
     float breaking=.5+.5*sin(trainPhase);
     slope*=1.+.56*shoal*breaking;
     slope+=rough*facet(oil,vec2(.41,.912),13.5,11.51,t,.032);
     vec2 nearSlope=vec2(dFdx(coastM),dFdy(coastM));
     float pulse=.37*front+t*1.48+.95*sin(.22*front+t*.53)+.64*gusts.y;
     float crest=pow(max(0.,cos(pulse)),4.);
     float breakZone=shoal*inlet*(1.-calm)*smoothstep(1.,6.,coastM)*(1.-smoothstep(5.,20.,length(nearSlope)));
     slope+=breakZone*(vec2(-.43,.82)*.16*sin(pulse)+.07*riff);
    #endif
    #ifdef CINE_SWELL
     // Resolved capillaries roughen the broad swells; spatial filtering
     // removes glint flicker where the crests become subpixel.
     vec2 lay=vec2(dot(q,vec2(-.48,.877)),dot(q,vec2(-.877,-.48)));
     vec2 eddy=texture2D(billow,lay*vec2(.036,.013)-vec2(.029,.002)*t).rg-.5;
     vec2 chop2=facet(q,vec2(-.367,.930),3.84,6.137,t,.049)
               +facet(q,vec2(.262,.965),5.7,7.48,t,.046)
               +facet(q,vec2(-.792,.610),9.3,9.55,t,.031);
     slope+=(chop2+.084*eddy)*(1.-calm)*rough;
    #endif
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 R=reflect(-V,N);
    float fres=.021+.939*pow(1.-clamp(dot(V,N),.0,1.),5.);
    vec3 sky=fogTint;
    if(hasSky>.5) {
     sky=textureCube(skyProbe,normalize(vec3(R.x,max(.016,R.y),R.z)),1.55).rgb;
     sky=min(sky,vec3(2.1));
    }else{
     vec2 sphere=vec2(.5+(atan(R.z,R.x)-atan(solar.z,solar.x))*.15915494,.5+asin(clamp(R.y,-1.,1.))*.31831);
     sky=mix(sky,texture2D(skyMap,sphere).rgb,day*(1.-cloud)*smoothstep(.015,.46,R.y));
    }
    // Darker water on the open Pacific side, green near the shallows.
    float depth=smoothstep(.5,68.,coastM+11.*swell.r);
    float light=.14+.86*sqrt(max(.0,solar.y));
    vec3 water=mix(vec3(.009,.21,.234),vec3(.003,.052,.124),depth);
    float jet=length((p.xz-vec2(14143.,-3800.)+swell*44.)/vec2(478.,258.));
    water=mix(water,vec3(.43,.344,.123),.8*(1.-smoothstep(.32,1.02,jet+riff.x*.22)));
    water*=mix(.019,.39+.72*light,day)*(1.-.51*rain)*(.88+.26*swell.g+.16*riff.y);
    water+=vec3(.021,.104,.091)*day*max(0.,gradient.y*3.+p.y*.88)*(.44+.56*transmission);
    water=mix(water,sky*mix(vec3(.132,.325,.46),vec3(.39,.60,.74),max(cloud,mist)),min(.79,fres*.71+.05));
    water=mix(water,water*vec3(.48,.72,.62)+day*vec3(.003,.016,.007),calm);
    #ifdef CINE_SWELL
     // Most of the apparent surface is viewed at grazing angles. Give
     // the open, lit faces a higher sky return and shadow the troughs.
     float exposed=smoothstep(.026,.38,dot(N,V));
     float crestLit=smoothstep(-.02,.36,gradient.y+.23*p.y+.04*eddy.y);
     float backlit=smoothstep(-.1,.8,-dot(V,solar))*day*transmission;
     float scatter=clamp(.27+.34*crestLit+.18*eddy.x+.11*swell.y+.12*shoal,.1,1.);
     vec3 ocean=water*mix(vec3(.415,.435,.51),vec3(.71,.78,.86),scatter);
     ocean*=.64+.36*exposed;
     ocean+=vec3(.006,.048,.044)*crestLit*(.51+backlit)*day*(1.-.71*rain);
     ocean+=sky*vec3(.32,.43,.52)*fres*(.042+.036*eddy.x)*day;
     ocean=mix(ocean,vec3(dot(ocean,vec3(.21,.72,.07))),.145+.17*rain);
     water=mix(water,ocean,1.-calm);
    #endif
    // Asymmetric solar glitter path: very narrow facet reflection with a broad
    // shoulder lobe that smoothly replaces unresolved highlights at distance.
    float along=clamp(dot(normalize(V.xz),-normalize(solar.xz)),0.,1.);
    float lightMask=smoothstep(-.01,.065,solar.y)*day*(1.-cloud*.95)*(1.-mist*.93);
    float sun=clamp(dot(R,solar),0.,1.);
    float spread=smoothstep(85.,450.,d);
    float sharp=pow(sun,mix(2870.,216.,spread));
    float sparkle=pow(sun,320.)*1.28+sharp*mix(35.,1.62,spread);
    float path=pow(along,19.)*pow(1.-max(0.,solar.y),3.);
    float glitter=pow(max(0.,.52+cap.g*.68+ripples.x*.71+.80*riff.x+.37*gusts.y),6.);
    #ifdef FINE_SHORE
     // Anisotropic microfacet glitter. Wider unresolved slopes at long range.
     vec3 H=normalize(V+solar);
     vec2 delta=H.xz-N.xz;
     vec2 axis=normalize(wind+vec2(.0001));
     vec2 error=vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x)));
     float variance=.00086*rough*rough+.0052*spread+.00032*inlet;
     float density=exp(-dot(error*error,vec2(.73,1.31))/variance)/variance;
     float fr=.021+.979*pow(1.-clamp(dot(H,V),0.,1.),5.);
     float gleam=.39*density*fr/(.13+max(0.,dot(N,V)));
     vec3 rim=vec3(.021,.173,.146)*max(0.,gradient.y*4.1)*(.4+.6*along);
     water+=lightMask*clamp(transmission,0.,1.)*(sunTint*(min(42.,gleam)+.14*sparkle+.09*pow(sun,14.))+rim);
     float sunStrip=pow(along,56.)*pow(1.-max(0.,solar.y),2.8);
     float chips=smoothstep(.66,.93,cap.x*.58+riff.y*.41+.55+.43*ripples.x);
     water+=inlet*lightMask*clamp(transmission,0.,1.)*sunTint*sunStrip*(.024+chips*.95)*(.15+.85*fres);
     #ifdef CINE_SWELL
      // Unresolved facets contribute a broader, much lower sun lobe. Aim
      // it at the real solar half-vector and quench it in overcast rain.
      float broad=exp(-dot(error,error)/(.012+.013*rough));
      float blink=smoothstep(.016,.21,dot(N,V))*smoothstep(-.12,.36,.42*riff.x+.61*cap.x+eddy.x+.23*gradient.y);
      float glints=broad*min(6.,(.25+1.8*blink)*fr/(.06+max(.0,dot(V,N))));
      water+=lightMask*transmission*(1.-calm)*sunTint*(.38*glints+.10*sunStrip*chips);
     #endif
    #else
     water+=sunTint*lightMask*(.31+.69*transmission)*(sparkle+path*(.086+4.61*glitter)+.073*pow(sun,12.));
    #endif
    water+=vec3(.53,.66,.91)*night*lunar*pow(max(.0,dot(R,moon)),398.)*.43;
    #ifdef FINE_SHORE
    float cells=cap.x+.84*ripples.y+.57*riff.r+.56*gusts.x;
    float wash=shoal*smoothstep(.52,.96,breaking+.5*cells+.17*shoal);
    wash+=.47*(1.-smoothstep(1.,10.,coastM))*smoothstep(-.28,.27,cells+.1);
    wash=(wash+breakZone*crest*smoothstep(-.32,.21,cells+.07))*(1.-.94*calm);
    #else
    float front=coastM+2.1*swell.x+.84*riff.r;
    float breaker=.5+.5*cos(1.21*front+t*1.83);
    float wash=(1.-smoothstep(.1,8.2,coastM))*smoothstep(.27,.82,breaker+.75*ripples.r+.48*cap.x);
    #endif
    float froth=smoothstep(.202,.365,gradient.y+.18*ripples.x+.095*riff.x+.034*rain)*smoothstep(.15,.85,.58+cap.y+ripples.g);
    float foam=clamp((.72*wash+froth*.91)*(1.-smoothstep(100.,395.,d)),0.,1.);
    #ifdef CINE_SWELL
     // Breaking crests trail an aerated, broken wake. Two lengths of
     // advected noise keep the ribbons from looking like repeated stripes.
     vec2 wakeUV=lay+vec2(-.89,.141)*t;
     vec2 lacuna=texture2D(billow,wakeUV*vec2(.24,.119)+.24*gusts).rg-.5;
     float chipFoam=smoothstep(-.25,.12,.75*lacuna.y+.41*ripples.x+.4*riff.r+.48*cap.y+.41*eddy.g);
     float wrack=gradient.y+.052*p.y+.047*rain+.071*shoal-.055*eddy.x;
     float white=smoothstep(.129,.236,wrack+.072*lacuna.x)*(.16+.84*chipFoam);
     float drying=smoothstep(.058,.21,wrack)*smoothstep(.051,.30,lacuna.x+.48*cap.g+.32*eddy.r);
     float lace=1.-smoothstep(.08,.29,abs(.61*lacuna.x+gusts.y*.43));
     float bore=shoal*smoothstep(.67,.97,breaking+.225*eddy.x+.13*lacuna.y);
     // The horizon grid cannot resolve individual spilling wavelets.
     // Recover the two shoreward phases analytically at their crests.
     float skew=sin(p.x*.034+p.z*.016)*.77;
     float period=dot(p.xz,vec2(-.367,.930))*.490874-t*2.19436+2.4+skew;
     float sub=dot(p.xz,vec2(-.581,.814))*.884956-t*2.94645+1.8-skew*.45;
     float high=sin(period)+.37*sin(sub)+.45*eddy.r+.16*riff.r;
     float edgeAA=min(.52,.42*fwidth(period));
     float spilling=smoothstep(.907-edgeAA,1.251+edgeAA,high+.085*rain+.068*shoal);
     float edgeRipple=smoothstep(.022,.236,lacuna.y*.72+eddy.x*.78+gusts.y*.52+.21*swell.x+.028);
     float fringe=spilling*(.05+.62*edgeRipple+.22*chipFoam+.16*lace);
     fringe*=1.-smoothstep(1.05,3.1,fwidth(period));
     float edges=bore*(.15+.69*chipFoam+.23*lace)+drying*.33+white+fringe;
     foam=clamp(.61*foam+edges*(1.-.96*calm)*(1.-smoothstep(116.,405.,d)),0.,1.);
    #endif
    water=mix(water,vec3(.77,.86,.83)*(.019+.84*day)*(.29+.71*light),foam);
    float haze=1.-exp(-d*(.00011+mist*mist*.009+.00045*rain));
    gl_FragColor=vec4(mix(water,fogTint*mix(vec3(.38,.60,.76),vec3(1.),max(cloud,mist)),clamp(haze,0.,.995)),1.);
   }`
 });
 const mesh=new T.Mesh(swellGrid(study),material);mesh.name='北部濱海・潮流與日光反射';
 mesh.onBeforeRender=(renderer,scene)=>{
  const env=scene.environment;
  uniforms.hasSky.value=env?.isCubeTexture?1:0;
  uniforms.skyProbe.value=env?.isCubeTexture?env:null;
 };
 mesh.userData.update=(p,e)=>{
  mesh.position.set(study?p.x:Math.round(p.x),0,study?p.z:Math.round(p.z));
  uniforms.seaWind.value.set(e.windX||0,e.windZ||0);
 };
 return mesh;
}
