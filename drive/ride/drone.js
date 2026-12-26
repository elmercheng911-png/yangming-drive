import {Vector4} from '../vendor/three.module.min.js';
const {cos,sin,abs,hypot,exp,min,max}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);

// Cache a sparse 3-D centreline of covered road sections, including open
// galleries. The lead-in works at either portal, even when riding in reverse.
const routes=new WeakMap();
function airspace(g,car){
 let points=routes.get(g);
 if(!points){
  points=[];
  for(const {start,end} of [...(g.tunnels||[]),...(g.galleries||[])]){
   let last=-Infinity;
   for(let i=start;i<=end;i++)if(i===end||g.stations[i]-last>=5){
    points.push(g.route[i]);last=g.stations[i];
   }
  }
  routes.set(g,points);
 }
 let d2=54*54;
 for(let i=0;i<points.length;i++){
  const p=points[i],dx=p[0]-car.x;
  if(dx*dx>=d2)continue;
  d2=min(d2,dx*dx+(p[1]-car.y)**2+(p[2]-car.z)**2);
 }
 return smooth(clamp((Math.sqrt(d2)-15)/39));
}

export function dronePilot(cam){
 let last=null,x,z,base,heading,grade,cruise,clear;
 function reset(){last=null}
 function update(g,car,dt,tilt){
  // Smooth the gimbal and lift independently from suspension and banking.
  // Teleports, spawns and vehicle switches start a new shot immediately.
  const cut=last!==g||hypot(car.x-x,car.z-z)>12;
  const speed=clamp(abs(car.speed)/35);
  const h=cut?1:1-exp(-dt*6),a=cut?1:1-exp(-dt*3.6);
  heading=cut?car.yaw:heading+Math.atan2(sin(car.yaw-heading),cos(car.yaw-heading))*a;
  base=cut?car.y:clamp(mix(base,car.y,h),car.y-.65,car.y+.65);
  grade=cut?tilt:mix(grade,tilt,a);
  cruise=cut?speed:mix(cruise,speed,a);
  clear=airspace(g,car);
  last=g;x=car.x;z=car.z;
  orbit(car,0,0);
 }
 function orbit(car,yaw,pitch){
  if(!last)return;
  const truck=!!car.trailer,towing=car.trailer?.attached;
  const bike=car.bike,ty=car.y+(truck?1.9:bike?.97:.82);
  const angle=mix(car.yaw,heading+Math.round((car.yaw-heading)/(2*Math.PI))*2*Math.PI,clear)+yaw*clear;
  const s=-sin(angle),c=cos(angle);
  // Keep the rider in frame, reserve some room for the next turn, and
  // follow along the road at a safe low angle under a tunnel lining.
  const elevation=clamp(.93+pitch,.39,1.525);
  const radius=(towing?28:truck?21:bike?14.9:18.4)+cruise*3.6;
  let distance=mix(towing?19:truck?10:bike?4.38:6.2,radius*cos(elevation),clear);
  const high=base+1+radius*sin(elevation)-grade*distance*cos(yaw)*.55;
  const low=car.y+(truck?4.52:bike?2.29:2.47)-grade*distance;
  let lift=mix(low,high,clear)-ty;
  if(clear>0){
   // If an orbit crosses a steep cut, shorten the horizontal boom.
   // A high cliff alongside the road must not send the drone skyward.
   const n=12;
   for(let i=1;i<=n;i++){
    const f=i/n,k=distance*f;
    const floor=last.height(x+s*k,z+c*k)+.63;
    if(floor<=ty+f*lift)continue;
    distance*=max(.035,(i-1)/n);
    break;
   }
  }
  cam.position.set(x+s*distance,ty+lift,z+c*distance);
  cam.up.set(0,1,0);
  cam.lookAt(x,ty,z);
  cam.rotateX((towing?-.115:mix(.045,.112+.032*cruise,clear))*(1-smooth(clamp((elevation-1.23)/.29))));
 }
 return {update,orbit,reset};
}

// Apply only to foliage in the main colour pass. Shadow maps and the
// environment probe still see the original tree. Work in view space to
// avoid precision loss in distant parts of the map.
export const droneAim={value:new Vector4(0,0,0,0)};
export function droneCanopy(shader){
 shader.uniforms.droneAim=droneAim;
 shader.vertexShader='varying vec3 dronePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
  '#include <project_vertex>\n dronePoint=mvPosition.xyz;');
 shader.fragmentShader='uniform vec4 droneAim; varying vec3 dronePoint;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
  #include <clipping_planes_fragment>
  if(droneAim.w>0.){
   float along=dot(dronePoint,droneAim.xyz)*droneAim.w;
   if(along>0.&&along<.96){
    float radial=length(dronePoint-droneAim.xyz*along);
    float feather=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    if(radial<1.52+.78*feather)discard;
   }
  }
 `);
}
