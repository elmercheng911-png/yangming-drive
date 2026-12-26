// Surveyed cut lines between existing road meshes. East/south in metres,
// yaw clockwise from north. Only Taiwan uses the smaller local frame.
const {cos,sin,hypot,abs,atan2,min,max}=Math;
const turn={x:5221.35576,z:-6800.70753,X:-9342.39717,Z:-14449.3945,angle:-.004698};
const fork={x:-4351.364,z:6750.961,X:-18853.325,Z:-856.853,angle:-.0043524};
const guandu={x:-26583.193359375,z:-4022.837890625,X:-26583.193359375,Z:-4022.837890625,angle:0};
const wanli={x:10913.344,z:-2433.396,X:-3632.76,Z:-10110.41,angle:-.003};
const second={x:10912.703,z:-2435.121,X:-3643.19,Z:-10107.81,angle:-.0176};
const taihe={x:6718.07,z:-5761.706,X:-7841.3,Z:-13417.78,angle:.0183};
export function transform(car,p,toLocal){
 const a=toLocal?-p.angle:p.angle,dx=car.x-(toLocal?p.X:p.x),dz=car.z-(toLocal?p.Z:p.z);
 return {x:(toLocal?p.x:p.X)+cos(a)*dx-sin(a)*dz,z:(toLocal?p.z:p.Z)+sin(a)*dx+cos(a)*dz,yaw:(car.yaw??0)+a};
}

export const seams={fork,guandu,turn,taihe,wanli,second};
for(const [name,p] of Object.entries(seams)){
 const from=name==='guandu'?'tpe':'taiwan',to=name==='fork'?'tpe':'coast';
 Object.assign(p,{name,from,to});
 Object.freeze(p);
}
export function registerLinks(graph){
 for(const p of Object.values(graph.links||{})){
  const entry=graph.portals.find(o=>o.id===p.id);
  const dirs=id=>graph.edges.filter(e=>id===e.from||id===e.to).map(e=>{
   const rev=e.to===id,a=rev?e.points.at(-1):e.points[0],b=rev?e.points.at(-Math.min(e.points.length,4)):e.points[Math.min(e.points.length-1,3)];
   return {id:e.id,yaw:atan2(b[0]-a[0],a[1]-b[1]),rev};
  });
  seams[p.id]={...p,name:p.id,angle:0,from:p.fromZone,to:'island',inbound:dirs(entry.from),outbound:dirs(entry.to),extended:true}
 }
}
const near=(car,p,local)=>hypot(car.x-(local?p.x:p.X),car.z-(local?p.z:p.Z));
export function approach(zone,car,warm){
 for(const p of Object.values(seams)){
  if(zone!==p.from&&zone!==p.to)continue;
  if(near(car,p,zone===p.from)<(p===turn?850:p===guandu?730:530))warm(zone===p.from?p.to:p.from);
 }
}
function axes(car,p,local,heading){
 const a=heading+(local?0:p.angle);
 const dx=car.x-(local?p.x:p.X),dz=car.z-(local?p.z:p.Z);
 return {s:dx*sin(a)-dz*cos(a),d:dx*cos(a)+dz*sin(a),
  fore:cos(car.yaw-a),side:sin(car.yaw-a)};
}
// Distances here are lateral/longitudinal distances on an existing approach,
// not a proximity trigger. The forward component is also tested against yaw.
// This function has no scene dependency so every crossing is regression-tested
// with the exact same guards used by manual and custom-guided driving.
export function gate(zone,car,p,requested=false){
 if(!p||zone!==p.from&&zone!==p.to||car.speed<.24)return null;
 const local=zone===p.from;
 const cross=(reverse=false,trail=0)=>({p,to:local?p.to:p.from,reverse,trail});
  if(p.extended){
   const choices=local?p.outbound:p.inbound,keep=local?p.inbound:p.outbound;
   const dir=choices.reduce((a,b)=>cos(car.yaw-b.yaw)>cos(car.yaw-a.yaw)?b:a);
   const a=axes(car,p,local,dir.yaw),r=near(car,p,local);
   if(requested&&r<7.5&&a.s> -1.1)return cross(dir.rev);
   const alt=Math.max(...keep.map(v=>cos(car.yaw-v.yaw)));
   if(r<16&&a.s>1.4&&abs(a.d)<7.8&&a.fore>.49&&a.fore>alt+.04)return cross(dir.rev);
   return null;
  }
  if(p===guandu){
  const {s,d,fore}=axes(car,p,local,-.405);
  // Both datasets have identical pavement between stations 0 and 119.
  // Keep a short hysteresis band on the shared lane.
  if(abs(d)>10.08||s< -53||s>69)return null;
  if(local&&fore>.68&&s>=(requested?-5:-.07))return cross();
  if(!local&&fore<-.68&&s<=(requested?6:-9))return cross(true);
  return null;
 }
 if(p===fork){
  const {s,d,fore,side}=axes(car,p,local,-.825607118);
  // Both entries start on the same 1.58 km of Zhishan Rd. The arms
  // turn in opposite directions just after the Fulin Rd overlap.
  if(s< -36||s>57||abs(d)>15)return null;
  if(requested&&abs(d)<6&&s<36&&abs(fore)>.6)return cross(fore<0);
  if(!local&&s<=17&&abs(d)<6.15&&fore<-.68)return cross(true);
  if(s>=31&&s<55){
   if(local&&side<-.37&&d<2.53&&d> -12&&fore>-.36)return cross();
   if(!local&&side>.37&&d> -2.52&&d<12&&fore>-.36)return cross();
  }
  return null;
 }
 if(p===turn){
  // Crossing of Zhongzheng Rd and Huanjin Rd. Project onto each
  // centreline; an offset or radius alone cannot identify a turn.
  const a=local?transform(car,p,false):car;
  const m=axes(a,p,false,1.338),c=axes(a,p,false,a.z<p.Z?2.925:2.783);
  if(abs(m.s)>19||abs(c.s)>21)return null;
  const [next,old]=local?[c,m]:[m,c];
  if(abs(next.d)>(local?10.25:6.76))return null;
  if(abs(next.fore)<.68||abs(next.fore)<abs(old.fore)+.055)return null;
  if(next.s*next.fore<(requested?-4:local?4.5:7.5))return null;
  return cross(next.fore<0);
 }
 const isTaihe=p===taihe;
 const {s,d,fore}=axes(car,p,local,isTaihe?.919:-.356);
 if(abs(d)>(isTaihe?3.41:4.18)||abs(s)>15)return null;
 // On the Taihe spur the joined pavement is closest in height towards
 // the highway end. The two Wanli carriageways have separate source ties.
 if(local){
  if(p===second||fore<.72||s<(isTaihe?(requested?8.6:11.25):requested?-2:0))return null;
  return cross(true);
 }
 if(p===wanli||fore>-.72||s>(isTaihe?(requested?11:10.5):requested?4:0))return null;
 return cross(true,isTaihe?1:2);
}
export function findGate(zone,car){
 for(const p of Object.values(seams)){
  if(zone!==p.from&&zone!==p.to||near(car,p,zone===p.from)>95)continue;
  const hit=gate(zone,car,p);
  if(hit)return hit;
 }
 return null;
}
