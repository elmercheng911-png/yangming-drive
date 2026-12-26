// Index actual branch segments once for the forest, shops and street furniture.
// Distances are to the kerb, in metres. Beyond 22 m a query may return Infinity.
import junctions from './intersections.js';
import jingArms from './jingArms.js';
import zhonghuArms from './zhonghuArms.js';
import yangjinArms from './yangjinArms.js';
import cuts from './corners.js';
import secondary from './urbanWays.js';
const lots=new WeakMap();
export function cornerLots(buildings){
 if(!buildings)return [];
 if(!lots.has(buildings))lots.set(buildings,buildings.flatMap((b,i)=>{
  // The original file stays intact. A changed source order invalidates the
  // corresponding edits, so never apply them to an unrelated footprint.
  const cut=cuts[i];
  if(!cut||cut[0]!==b.seed)return [b];
  return cut[1].map(([front,points])=>({...b,front,points}));
 }));
 return lots.get(buildings);
}
const {min,max,abs,floor,sqrt}=Math;
const pitch=16,key=(i,j)=>i*16384+j,cells=new Map(),none=[];
function add(points,w,local){
 const r=w*.5,b=r+22;
 let dist=0;
 for(let k=1;k<points.length;k++){
  const [x,z]=points[k-1],[X,Z]=points[k],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz);
  if(L<.001)continue;
  const edge={x,z,dx,dz,L,r,dist,inv:1/(L*L),local};
  dist+=L;
  for(let a=floor((min(x,X)-b)/pitch);a<=floor((max(x,X)+b)/pitch);a++){
   for(let c=floor((min(z,Z)-b)/pitch);c<=floor((max(z,Z)+b)/pitch);c++){
    const id=key(a,c);
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(edge);
   }
  }
 }
}
for(const j of junctions)for(const arm of j.arms)add(arm.points,arm.w,false);
// Secondary Jingshan forks share the exclusion grid with mapped side roads.
// A parallel footpath must not cut a long hole into a mainline guardrail.
for(const j of [...jingArms,...zhonghuArms,...yangjinArms])for(const arm of j.arms)add(arm.points,arm.w,true);
// The short urban connectors also need a clear envelope, but do not
// themselves create new turning mouths in the main-road kerb mask.
for(const [w,points] of secondary){
 const [[x,z],[X,Z]]=points;
 if(w>=8&&x<-3350&&x>-4398&&z>6700&&z<7000&&abs(X-x)>.78*abs(Z-z))continue;
 add(points,w,true);
}
const candidates=(x,z)=>cells.get(key(floor(x/pitch),floor(z/pitch)))||none;
export function branchDistance(x,z,sightline=false,includeLocal=false){
 let best=Infinity;
 for(const p of candidates(x,z)){
  if(p.local&&!includeLocal)continue;
  const u=x-p.x,v=z-p.z,t=max(0,min(1,(p.dx*u+p.dz*v)*p.inv));
  let distance=sqrt((u-t*p.dx)**2+(v-t*p.dz)**2)-p.r;
  // Flared mouths and approaching vehicles need a broader view at the corner.
  if(sightline&&!p.local)distance-=min(3.8,p.r*.93)*min(1,max(0,(18-p.dist-t*p.L)/10));
  if(distance<best)best=distance;
 }
 return best;
}

// Reject even a diagonal alley passing through a long wall between its ends.
// Coordinates are relative to the same Y rotation as district.face(). The
// positive local Z axis points to the street on a shop facade.
export function branchClear(p,yaw,width,back,front,margin=.3,includeLocal=false){
 const c=Math.cos(yaw),s=Math.sin(yaw),offset=(front-back)*.5;
 const X=p.x+s*offset,Z=p.z+c*offset;
 // Keep the search radius inside the index padding even for long facades.
 if(width>32){
  const dx=c*width*.25,dz=-s*width*.25;
  return branchClear({x:p.x+dx,z:p.z+dz},yaw,width*.5,back,front,margin,includeLocal)&&
         branchClear({x:p.x-dx,z:p.z-dz},yaw,width*.5,back,front,margin,includeLocal);
 }
 if(front+back>24){
  const span=.25*(front+back),dx=s*span,dz=c*span;
  return branchClear({x:X-dx,z:Z-dz},yaw,width,span,span,margin,includeLocal)&&
         branchClear({x:X+dx,z:Z+dz},yaw,width,span,span,margin,includeLocal);
 }
 for(const e of candidates(X,Z)){
  if(e.local&&!includeLocal)continue;
  const x=e.x-X+.5*e.dx,z=e.z-Z+.5*e.dz;
  const u=c*x-s*z,v=s*x+c*z,du=.5*(c*e.dx-s*e.dz),dv=.5*(s*e.dx+c*e.dz);
  const a=width*.5+e.r+margin,b=(front+back)*.5+e.r+margin;
  if(abs(u)>a+abs(du)||abs(v)>b+abs(dv))continue;
  if(abs(u*dv-v*du)<=a*abs(dv)+b*abs(du))return false;
 }
 return true;
}
