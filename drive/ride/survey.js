// The full route and the detailed 1 km study have the same local metre frame.
// Use the driving line for the deck and resample the ravine independently.
import * as T from '../vendor/three.module.min.js';
import {corridor,range} from '../macao/route.js';
import {bridge} from '../macao/bridge.js';
import {roadside} from '../macao/roadside.js';
export function prepareSurvey(g,info,raw){
 const r=corridor(info,raw), [X,Y,Z]=info.origin;
 const s=g.stations=new Float64Array(g.route.length);
 const pts=g.route;s[0]=g.stationBase||0;
 for(let i=1;i<s.length;i++){
  const a=pts[i-1],b=pts[i];
  s[i]=s[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
 }
 const start=s[6706];
 function at(m,d=0,h=0){
  const target=m+start;
  let i=6706+Math.floor(m/2.7);
  while(s[i]>target)i--;
  while(s[i+1]<target)i++;
  const a=pts[i],b=pts[i+1],u=(target-s[i])/(s[i+1]-s[i]);
  const v=new T.Vector3().fromArray(a).lerp(new T.Vector3().fromArray(b),u);
  if(d){
   const L=pts[i-1],R=pts[i+2];
   const dx=(1-u)*(b[0]-L[0])+u*(R[0]-a[0]),dz=(1-u)*(b[2]-L[2])+u*(R[2]-a[2]);
   const k=d/Math.hypot(dx,dz);v.x-=dz*k;v.z+=dx*k;
  }
  v.y+=h;return v;
 }
 function ground(x,z,y=g.height(x,z)){
  if(Math.abs(x-X+24)>245||Math.abs(z-Z+30)>206)return y;
  const n=r.nearest(x-X,z-Z);
  const k=range(360,576,n.s,9)*range(0,36,n.d,19);
  if(!k)return y;
  return y+k*(Math.min(y,r.ground(x-X,z-Z)+Y)-y);
 }
 g.ground=ground;
 g.study={at,ground};
 if(g.terrain){
  const p=g.terrain.attributes.position.array;
  for(let i=0;i<p.length;i+=3)if(Math.abs(p[i]-X+24)<245&&Math.abs(p[i+2]-Z+30)<206)
    p[i+1]=ground(p[i],p[i+2],p[i+1]);
  g.terrain.attributes.position.needsUpdate=true;
  g.terrain.computeVertexNormals();
 }
 g.margin=(m,k,hw)=>{
  const u=m-start;
  if(u< -120||u>1120)return hw;
  return 4.65-1.084*(k>0?range(347,589,u,6):range(341,645,u,6));
 };
}
export function buildStudy(scene,g,world,U){
 if(!g.study)return ()=>{};
 const group=new T.Group();group.name='馬槽橋與陽金公路';scene.add(group);
 const r=g.study;
 bridge(group,r,U);roadside(group,r,U);
 const center=r.at(468);
 for(const k of [-1,1])for(let s=354;s<=582;s+=38)world.lamps?.push(r.at(s,3.4*k,7.2));
 return cam=>{group.visible=center.distanceToSquared(cam.position)<1350*1350};
}
