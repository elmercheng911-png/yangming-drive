import * as T from '../vendor/three.module.min.js';
import {scar} from './ridgeData.js';
import {mobile} from '../mobile.js';
// OSM 1157347502. The same projected mask applies to the main pass,
// mirrors and chase views without a second layer of coincident geometry.
export function drawScar(c){
 c.beginPath();
 for(const [x,z] of scar)c.lineTo((x+3420)*2,512-(z+1810)*2);
 c.closePath();c.fill();
}
export const sulphur=`
    vec2 xySite=WP.xz+vec2(3420.,1810.);
    if(all(greaterThan(xySite,vec2(-640.,-570.)))&&all(lessThan(xySite,vec2(800.,590.)))){
     vec2 bankCoord=vec2(WP.z+.29*WP.x,WP.y-.13*WP.x);
     vec3 tufts=texture2D(billow,WP.xz*.028+.11*detail.rg).rgb;
     vec3 wisps=texture2D(grit,(WP.xz+.46*WP.y)*vec2(.15,.39)+tufts.rg*.052).rgb;
     float bamboo=smoothstep(.27,.72,.52*tufts.g+.29*tufts.r+.19*noise.r);
     float openHill=1.-smoothstep(.64,1.,length((WP.xz+vec2(3378.,1791.))/vec2(530.,492.)));
     float spine=smoothstep(701.,765.,WP.y+11.*tufts.r);
     vec3 reed=mix(vec3(.082,.127,.048),vec3(.257,.216,.096),bamboo);
     reed*=.41+.43*tufts.r+.39*wisps.b+.65*chips+.42*detail.b;
     reed*=.71+.31*smoothstep(.42,.67,tufts.b);
     surface=mix(surface,reed,openHill*(.42+.46*spine)*(.96-.53*slope));
     if(all(greaterThan(xySite,vec2(0.)))&&all(lessThan(xySite,vec2(256.)))){
      vec3 grain=texture2D(rockMap,bankCoord*.042+.124*detail.rg).rgb;
      vec3 large=texture2D(billow,bankCoord*.018+tufts.rg*.035).rgb;
      float bare=texture2D(screeMask,xySite/256.+(large.gb-.5)*.036+(detail.rg-.5)*.015).r;
      float bench=WP.y+6.*large.r+2.*tufts.b;
      float pale=smoothstep(.22,.75,.52*large.g+.48*tufts.r+.19*(1.-slope));
      float cap=smoothstep(824.,853.,bench);
      float vein=smoothstep(.44,.7,.59*large.b+.41*detail.b);
      vec3 shale=mix(vec3(.092,.077,.062),vec3(.32,.245,.175),tufts.g);
      vec3 clay=mix(vec3(.41,.36,.287),vec3(.72,.694,.633),vein);
      vec3 ash=mix(shale*.4,clay*.73,pale*(1.-cap*.97));
      float rim=min(length((xySite-vec2(184.,162.))/vec2(15.,10.)),length((xySite-vec2(161.,121.))/vec2(17.,13.)));
      ash=mix(ash,vec3(.69,.56,.216),.52*vein*(1.-smoothstep(.4,1.27,rim)));
      float crack=1.-smoothstep(.016,.065+fwidth(bench)*.21,abs(fract(bench*.263+.32*large.g)-.5));
      ash*=max(vec3(.17),.36+grain*2.35+.53*detail.g+.36*tufts.b-.36*crack-.22*cap);
      surface=mix(surface,ash,bare);
     }
     float meadow=1.-smoothstep(.73,1.,length((WP.xz+vec2(3561.,1745.))/vec2(35.,15.)));
     surface=mix(surface,vec3(.081,.168,.039)*(.53+.66*wisps.b+.29*chips),meadow*.94);
    }
`;
// Distinct vents along the lower fractures and upper headwall, projected
// onto the final subdivided mesh. One transparent draw, no depth writes.
export function vapour(group,g,U){
 const sources=[[-3236.3,-1647.9,51,1.0],[-3209,-1659,33,.74],[-3244,-1687,29,.73],[-3260.5,-1689,39,.94],[-3266,-1705,24,.71],[-3309,-1717,15,.44],[-3281,-1698,19,.51],[-3230,-1672,24,.49]];
 const geo=new T.BufferGeometry(),positions=[],quad=[],params=[],idx=[];
 for(let i=0;i<sources.length;i++){
  const [x,z,scale,thick]=sources[i];
  const y=g.height(x,z);
  for(let j=0;j<(mobile?1:2);j++){
   const a=positions.length/3;
   for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
    positions.push(x+j*1.48,y-2.4,z-j*1.5);
    quad.push(u,v);
    params.push(scale*(j?.81:1),thick*(j?.67:1),i*2.157+j*6.08);
   }
   idx.push(a,a+1,a+2,a,a+2,a+3);
  }
 }
 geo.setIndex(idx);
 for(const [k,v,d] of [['position',positions,3],['uv',quad,2],['vent',params,3]])geo.setAttribute(k,new T.Float32BufferAttribute(v,d));
 geo.boundingSphere=new T.Sphere(new T.Vector3(-3260,823,-1680),168);
 const breeze=new T.Vector2();
 const mat=new T.ShaderMaterial({uniforms:{...U,breeze:{value:breeze}},depthWrite:false,transparent:true,
 vertexShader:`
  attribute vec3 vent;
  varying vec2 box;
  varying vec3 emission,eye;
  uniform vec2 breeze;
  uniform float clockT;
  void main(){
   float h=uv.y;
   vec3 v=position;
   v.y+=h*vent.x;
    v.xz+=breeze*(h*vent.x*.113);
   v.xz+=vec2(sin(h*6.7-clockT*.59+vent.z),cos(h*5.4-clockT*.51+vent.z))*(h*.063*vent.x);
   v+=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*uv.x*vent.x*.61;
   eye=cameraPosition-position;
   box=uv;emission=vent;
   gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
  }`,
 fragmentShader:`
  varying vec2 box;
  varying vec3 emission,eye;
  uniform sampler2D billow;
  uniform float clockT,night,cloud,mist,rain,snow,transmission;
  uniform vec3 solar,sunTint;
  void main(){
    float h=box.y,s=emission.z;
    float t=clockT*(.106+.011*sin(s));
    vec2 p=vec2(box.x*.61,h);
    vec3 n=texture2D(billow,p*.87+vec2(s+.041*t,s-t*.54)).rgb;
    vec3 f=texture2D(billow,vec2(p.x,h-t*.72)*1.99+.24*n.rg+vec2(-t*.07,s)).rgb;
    vec3 a=texture2D(billow,vec2(p.x,h-t*.59)*4.73+f.gb*.26+s).rgb;
    float r=.038+.394*pow(h,.85);
    float d=abs(p.x+(.069+.306*h)*(n.g-.5)+.063*(f.g-.5));
    float loft=.43*n.g+.42*f.r+.15*a.b;
    float field=1.08-d/r+1.66*(loft-.535);
    float alpha=smoothstep(.025,.9,field)*(1.-smoothstep(.14,1.,h+.24*(.55-loft)));
    alpha*=smoothstep(.003,.095,h)*emission.y*(.79+.147*sin(s+t*3.6)+.19*rain+.12*snow);
    alpha*=1.-smoothstep(740.,1330.,length(eye));
    if(alpha<.005)discard;
    float sunward=max(0.,dot(-normalize(eye),solar));
    vec3 light=mix(vec3(.82,.89,.97),vec3(.027,.047,.086),night)*(.55+.45*loft);
    light+=sunTint*transmission*(.46+.3*loft+.85*pow(sunward,6.));
    gl_FragColor=vec4(light,alpha*(1.-.42*mist));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
 const steam=new T.Mesh(geo,mat);steam.name='小油坑 · 硫氣孔白霧';steam.renderOrder=1;
 group.add(steam);
 return (dt,cam,env)=>{
  steam.visible=(cam.position.x+3260)**2+(cam.position.z+1680)**2<1390**2;
  if(steam.visible){
   const bx=env.windX||0,bz=env.windZ||0,k=Math.min(1,7/(Math.hypot(bx,bz)||1));
   const step=1-Math.exp(-Math.min(dt,.1)*1.47);
   breeze.x+=(k*bx-breeze.x)*step;breeze.y+=(k*bz-breeze.y)*step;
  }
 };
}
