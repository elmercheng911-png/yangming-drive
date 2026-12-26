// Small, velocity-dependent tyre events. Dust stays where the wheel lifted
// it, moist gravel scatters in a shorter arc, snow suppresses the dry grit.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {hash} from './grade.js';

function gravelNoise(context,output){
 const rate=context.sampleRate;
 function loop(impact){
  const n=rate*4,track=context.createBuffer(1,n,rate),wave=track.getChannelData(0);
  let seed=impact?89211:314,low=0,middle=0;
  const rand=()=>hash(seed++);
  // Use a soft low-mid rolling bed, then separate short resonant strikes.
  if(!impact)for(let i=0;i<n;i++){
   const white=rand()-.5;
   low+=.023*(white-low);middle+=.26*(white-middle);
   wave[i]=(middle-low)*(.73+.19*Math.cos(i*167*6.283185/n));
  }
  for(let i=0;i<(impact?64:1820);i++){
   const start=Math.floor(rand()*n),len=Math.floor(rate*(impact?.019+rand()*.041:.003+rand()*.008));
   const a=(.06+rand()**3*.38)*(impact?.83:.53);
   const f=6.283*(impact?92+390*rand():935+2050*rand())/rate;
   for(let k=0;k<len;k++){
    const env=(1-k/len)**4*Math.min(1,k/11);
    wave[(start+k)%n]+=a*env*(.56*Math.sin(f*k)+.38*Math.sin(f*k*1.61)+.61*(rand()-.5));
   }
  }
  const src=context.createBufferSource(),gain=context.createGain();
  src.buffer=track;src.loop=true;gain.gain.value=0;
  src.connect(gain);gain.connect(output);src.start();
  return {src,gain};
 }
 const bed=loop(false),stone=loop(true);
 return (speed,jolt,moisture)=>{
  const t=context.currentTime,v=Math.min(1,speed/8.4),weight=v*(1-.47*moisture);
  bed.src.playbackRate.setTargetAtTime(.62+Math.min(1.14,speed*.041),t,.087);
  stone.src.playbackRate.setTargetAtTime(.56+Math.min(1.12,speed*.06),t,.065);
  bed.gain.gain.setTargetAtTime(weight*(.14+.092*jolt),t,.066);
  stone.gain.gain.setTargetAtTime(weight*(.087+.36*jolt),t,.037);
 };
}
export function trailFX(group,g){
 const count=mobile?52:142;
 const geom=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(3*count),3);
 const shape=new T.BufferAttribute(new Float32Array(4*count),4);
 geom.setAttribute('position',xyz);geom.setAttribute('shape',shape);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{sun:{value:1}},
  vertexShader:`
   attribute vec4 shape;varying vec4 f;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*eye;f=shape;
    gl_PointSize=clamp(shape.x*projectionMatrix[1][1]*860./max(.12,-eye.z),1.,236.);
   }`,
  fragmentShader:`
   varying vec4 f;uniform float sun;
   void main(){
    vec2 d=2.*gl_PointCoord-1.;float r=dot(d,d);
    float cloud=pow(max(0.,1.-r),2.)*(.79+.17*sin(d.x*11.+d.y*3.)*sin(d.y*8.));
    float a=f.y*mix(cloud,1.-smoothstep(.27,.98,r),f.z);
    if(a<.002)discard;
    vec3 c=mix(vec3(.34,.253,.164),vec3(.069,.052,.036),f.z)*sun*f.w;
    gl_FragColor=vec4(c,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const plume=new T.Points(geom,mat);plume.frustumCulled=false;plume.name='後輪・沙塵與泥點';group.add(plume);
 const field=Array.from({length:count},()=>({life:0}));
 let cursor=0,debt=0,seed=19,soundFX,pastX=0,pastZ=0;
 const rnd=()=>hash(seed++);
 g.trailUpdate=(dt,car,e,enabled,sound)=>{
  const mud=car.trailMud||0,spin=Math.max(0,car.trailSpin||0);
  const v=Math.abs(car.speed)+Math.min(spin,10),wet=Math.max(e.wet??0,mud),snow=e.snow??0,shock=car.trailShock||0;
  const basin=g.liufen,dist=car.trailStation;
  const local=basin&&dist>basin.begin&&dist<basin.end;
  const water=local?basin:g.wear;
  const pool=water&&(local||e.wet>.73)?water.patch(dist,car.trailOffset).water:0;
  const splash=pool>.39&&snow<.31&&v>.9;
  if(splash&&water.splash)water.splash.set(car.x,car.z,e.time,Math.min(.85,v*.085));
  const tread=(car.trail||0)*(1-(e.bore||0)*.93)*(1-snow*.92);
  if(enabled&&sound.context&&!soundFX)soundFX=gravelNoise(sound.context,sound.output);
  if(soundFX)soundFX(enabled?v*tread:0,shock,wet);
  if(Math.hypot(pastX-car.x,pastZ-car.z)>8){for(const p of field)p.life=0;debt=0}
  pastX=car.x;pastZ=car.z;
  const x=Math.sin(car.yaw),z=-Math.cos(car.yaw),a=car.bike?.73:1.32;
  debt+=Math.min(.08,dt)*tread*Math.min(22,Math.max(0,v-1.1))*(mobile?2:4.5)*(1+.56*shock)*(splash?2.43:1);
  while(debt>=1){
   debt--;
   const side=(car.bike?0:rnd()<.5?-.73:.73)+(rnd()-.5)*.21;
   const p=field[cursor++%count],solid=splash||rnd()<.16+.72*wet,spread=(rnd()-.5)*(splash?5.6:solid?2.9:1.11);
   const thrust=rnd()*Math.min(4,.4+v*.36);
   p.x=car.x-x*a-z*side;p.z=car.z-z*a+x*side;p.y=g.height(p.x,p.z)+.127;
   p.vx=-x*thrust-z*spread;p.vz=-z*thrust+x*spread;p.vy=solid?.58+rnd()*(1.55+shock):.24+rnd()*.55;
   p.solid=solid;p.life=p.max=solid?p.vy*.193:.34+rnd()*.81;
   p.r=splash?.012+rnd()*.024:solid?.012+rnd()*.048:.25+.58*rnd();p.tint=(splash?2.21:.68)+.53*rnd();
  }
  let n=0;
  for(const p of field){
   if(p.life<=0)continue;
   p.life=Math.max(0,p.life-dt);const t=1-p.life/p.max;
   p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;if(p.solid)p.vy-=9.81*dt;
   xyz.setXYZ(n,p.x,p.y,p.z);
   shape.setXYZW(n++,p.solid?p.r:p.r*(.46+t*2.09),p.solid?.81*(1-t*t):.31*(1-wet)*(1-t),+p.solid,p.tint);
  }
  plume.visible=n>0;
  if(n){geom.setDrawRange(0,n);xyz.needsUpdate=shape.needsUpdate=true;mat.uniforms.sun.value=.92-.81*(e.night||0)}
 };
}
