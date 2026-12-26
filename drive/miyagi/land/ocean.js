import * as T from '../../vendor/three.module.min.js';
import {mobile} from '../../mobile.js';

// A single nested-density grid. Its centre is locked to metre cells, while
// the phase and crest noise are evaluated in fixed east/south coordinates.
function swellGrid(){
 const n=mobile?48:118;
 const grid=new T.PlaneGeometry(2,2,n*2,n*2);
 grid.rotateX(-Math.PI*.5);
 const P=grid.attributes.position;
 function expand(v){
  const f=Math.abs(v);
  return Math.sign(v)*(36*f+121*f**3+520*f**8+11800*f**29);
 }
 for(let i=0;i<P.count;i++) P.setXYZ(i,expand(P.getX(i)),0,expand(P.getZ(i)));
 grid.computeBoundingSphere();
 return grid;
}
export async function loadBreakers(){
 if(mobile)return null;
 const tex=await new T.TextureLoader().loadAsync('miyagi/game/shore.png');
 tex.flipY=false;tex.colorSpace=T.NoColorSpace;
 tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.LinearFilter;
 return tex;
}
export function sea(U,shore,breakers){
 const coast=new T.DataTexture(shore,1024,1024,T.RedFormat);
 coast.minFilter=coast.magFilter=T.LinearFilter;coast.needsUpdate=true;
 const uniforms={...U,coast:{value:coast},shoreline:{value:breakers||coast},
  skyProbe:{value:null},hasSky:{value:0},seaWind:{value:new T.Vector2(-2,-1)}};
 const material=new T.ShaderMaterial({
  uniforms,defines:breakers?{FINE_SHORE:1}:{},side:T.FrontSide,
  vertexShader:`
   varying vec3 shorePoint,gradient;
   uniform float clockT,rain;
   uniform vec2 seaWind;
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
    vec2 w=normalize(vec2(-.84,-.24)+.097*seaWind);
    train(d,gradient,p.xz,w,19.4,.195*waves,1.8);
    train(d,gradient,p.xz,mat2(.858,.514,-.514,.858)*w,9.6,.115*waves,.61);
    train(d,gradient,p.xz,mat2(.77,-.638,.638,.77)*w,6.33,.077*waves,4.32);
    train(d,gradient,p.xz,vec2(-.976,.218),4.16,.037*waves,2.48);
    shorePoint=p+d;
    gl_Position=projectionMatrix*viewMatrix*vec4(shorePoint,1.);
   }`,
  fragmentShader:`
   varying vec3 shorePoint,gradient;
   uniform sampler2D coast,shoreline,billow,grit,skyMap;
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
    float old=texture2D(coast,((p.xz+vec2(9000.,12800.))/25.+.5)/1024.).r;
    float coastM=old*183.;
    #ifdef FINE_SHORE
     vec2 uv=(p.xz+vec2(3584.,7168.))/14336.;
     float m=texture2D(shoreline,uv).r*127.5-12.;
     if(max(abs(uv.x-.5),abs(uv.y-.5))<.499)coastM=m;
    #endif
    vec2 wind=vec2(-.35,-.13)+seaWind*.019;
    vec2 swell=texture2D(billow,p.xz*.014-t*.013*wind).rg-.5;
    vec2 q=p.xz+swell*1.47;
    vec2 oil=mat2(.788,.616,-.616,.788)*q;
    vec2 riff=texture2D(billow,(q-wind*t)*vec2(.09,.169)).gb-.5;
    vec2 ripples=texture2D(grit,oil*vec2(.184,.53)-t*vec2(.03,.08)+.052*riff).rg-.5;
    vec2 cap=texture2D(grit,q*vec2(.77,.382)+t*vec2(.112,.061)).br-.5;
    float rough=clamp(.91+.026*length(seaWind)+.21*rain,.9,1.6);
    vec2 chops=facet(q,vec2(-.98,.199),2.92,5.35,t,.061)
              +facet(q,vec2(-.602,-.799),5.07,7.05,t,.044)
              +facet(q,vec2(.014,-1.),8.23,8.98,t,.037);
    vec2 gusts=texture2D(billow,oil*vec2(.041,.096)+t*vec2(.005,-.02)+.081*riff).rb-.5;
    vec2 slope=gradient.xz/(1.-.51*gradient.y)+swell*.092;
    slope+=rough*(chops+.192*riff+.23*ripples+.205*cap+.215*gusts)*(1.-.42*smoothstep(50.,350.,d));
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
    vec3 water=mix(vec3(.017,.175,.177),vec3(.004,.049,.092),depth);
    water*=mix(.019,.39+.72*light,day)*(1.-.51*rain)*(.88+.26*swell.g+.16*riff.y);
    water+=vec3(.021,.104,.091)*day*max(0.,gradient.y*3.+p.y*.88)*(.44+.56*transmission);
    water=mix(water,sky*vec3(.39,.60,.74),min(.81,fres*.75+.052));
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
    water+=sunTint*lightMask*(.31+.69*transmission)*(sparkle+path*(.086+4.61*glitter)+.073*pow(sun,12.));
    water+=vec3(.53,.66,.91)*night*lunar*pow(max(.0,dot(R,moon)),398.)*.43;
    float front=coastM+2.1*swell.x+.84*riff.r;
    float breaker=.5+.5*cos(1.21*front+t*1.83);
    float wash=(1.-smoothstep(.1,8.2,coastM))*smoothstep(.27,.82,breaker+.75*ripples.r+.48*cap.x);
    float froth=smoothstep(.202,.365,gradient.y+.18*ripples.x+.095*riff.x+.034*rain)*smoothstep(.15,.85,.58+cap.y+ripples.g);
    float foam=clamp((.72*wash+froth*.91)*(1.-smoothstep(100.,395.,d)),0.,1.);
    water=mix(water,vec3(.77,.86,.83)*(.019+.84*day)*(.29+.71*light),foam);
    float haze=1.-exp(-d*(.00032+mist*mist*.009+.00045*rain));
    gl_FragColor=vec4(mix(water,fogTint,clamp(haze,0.,.995)),1.);
   }`
 });
 const mesh=new T.Mesh(swellGrid(),material);mesh.name='三陸海岸・潮流與日光反射';
 mesh.onBeforeRender=(renderer,scene)=>{
  const env=scene.environment;
  uniforms.hasSky.value=env?.isCubeTexture?1:0;
  uniforms.skyProbe.value=env?.isCubeTexture?env:null;
 };
 mesh.userData.update=(p,e)=>{
  mesh.position.set(Math.round(p.x),0,Math.round(p.z));
  uniforms.seaWind.value.set(e.windX||0,e.windZ||0);
 };
 return mesh;
}
