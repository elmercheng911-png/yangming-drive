// Shared by the main, shadow, road-reflection and convex-mirror cameras.
// Integrate displacement on the CPU once per frame so changing the weather
// doesn't rewind the gust travelling down the valley.
import {Vector2,MathUtils} from '../vendor/three.module.min.js';
export const gustUniforms={
 valleyWind:{value:new Vector2(-.85,-.53)},valleyFlow:{value:new Vector2()},valleyEye:{value:new Vector2()},
 valleyForce:{value:0},valleyPhase:{value:0},valleyClock:{value:0}
};
export function updateGust(dt,e,car){
 gustUniforms.valleyEye.value.set(car.x,car.z);
 const {valleyWind, valleyFlow,valleyPhase,valleyForce,valleyClock}=gustUniforms;
 const k=Math.min(.12,Math.max(dt,0)),x=e.windX||0,z=e.windZ||0;
 const speed=Math.hypot(x,z),energy=1-Math.exp(-.267*speed);
 if(speed>.02)valleyWind.value.set(x/speed,z/speed);
 valleyFlow.value.x+=x*k*1.21;valleyFlow.value.y+=z*k*1.21;
 valleyPhase.value+=k*(.76+.106*Math.min(10,speed));
 valleyClock.value+=k;
 valleyForce.value=MathUtils.lerp(valleyForce.value,energy*(1-.37*e.snow),1-Math.exp(-k*4.6));
}
export const gustSource=`
 uniform vec2 valleyWind,valleyFlow,valleyEye;
 uniform float valleyPhase,valleyForce,valleyClock;
 vec3 windMotion(vec3 root,vec3 point,float weight,float blade){
  // The fronts are coherent across neighbouring plants. Twigs follow the
  // parent bend but have shorter independent periods and transverse motion.
  vec2 radial=root.xz-valleyEye;
  float d2=dot(radial,radial);
  float local=clamp(weight,0.,1.24);
  if(local<=0.||d2>42436.)return vec3(0.);
  float t=valleyPhase;
  vec2 base=root.xz-valleyFlow;
  float clump=sin(dot(root.xz,vec2(1.359,-.577)));
  float wave=.54*sin(dot(base,vec2(.294,.142)))+.31*sin(dot(base,vec2(-.091,.376))-.54*t)+.15*cos(dot(base,vec2(.621,-.134)));
  float burst=(.84+.48*wave+.14*sin(1.76*t+.79*clump))*valleyForce;
  vec3 rel=point-root;
  float H=max(.04,rel.y);
  float light=smoothstep(0.,.65,blade);
  float sway=sin(t*2.43+.8*wave+clump+.11*H);
  float branch=sin(dot(rel,vec3(1.54,.81,-.83))-3.28*t+clump);
  float stalk=sin(dot(rel,vec3(-1.16,.74,2.61))+t*5.27+clump);
  float flutter=sin(9.5*t+dot(rel,vec3(4.89,3.7,4.57))+clump*3.04);
  float breeze=.86+.58*sway+.29*branch+.08*flutter;
  breeze=mix(breeze,.89+.43*sway+.39*stalk+.13*flutter,light);
  vec2 crosswind=vec2(-valleyWind.y,valleyWind.x);
  float side=.32*sin(1.74*t+clump+wave)+.17*branch+.087*stalk;
  float reach=mix(min(.64,.052*H+.092),min(.405,.232*H+.075),light);
  float energy=burst*local*reach*(1.-smoothstep(10816.,42436.,d2));
  vec2 move=energy*(valleyWind*breeze+crosswind*side);
  float drop=dot(move,move)/max(.09,2.03*H);
  return vec3(move.x,-drop+energy*(.08*branch+.046*flutter),move.y);
 }
 vec3 windNormal(vec3 n,vec3 movement,float blade){
  vec2 bend=movement.xz*mix(.53,1.84,blade);
  return normalize(n+vec3(n.y*bend.x,-dot(n.xz,bend),n.y*bend.y));
 }
`;
