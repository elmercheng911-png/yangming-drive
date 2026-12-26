import * as T from '../vendor/three.module.min.js';
import sites from './intersections.js';
import audit from './control-points.js';
import {branchDistance} from './branch-space.js';
const {abs,ceil,floor,min,max,hypot}=Math;
const byID=new Map(sites.map(n=>[n.id,n]));
const edgePoint=(g,i,k)=>{
 const a=g.route[max(0,i-1)],b=g.route[min(g.route.length-1,i+1)],p=g.route[i];
 const x=b[0]-a[0],z=b[2]-a[2],f=k*(g.widths[i]/2+.36)/hypot(x,z);
 return [p[0]-f*z,p[2]+f*x];
};
export function openEdge(prev,off,k,hw){
 const a=prev.off(k*(prev.hw+.38)),b=off(k*(hw+.38));
 return branchDistance(a.x,a.z,true)<.46||branchDistance(b.x,b.z,true)<.46||
        branchDistance((a.x+b.x)*.5,(a.z+b.z)*.5,true)<.82;
}
export function junctionMap(g){
 const m=g.stations,flags=new Uint8Array(2048*64*4);
 if(!m)return;
 g.junctions=new Map();g.controls=[];
 // The two edges are independent. A driveway on one side does not open
 // a hole in the opposite wall or erase its white line.
 for(let k of [-1,1]){
  let [x,z]=edgePoint(g,0,k);
  for(let i=1;i<m.length;i++){
   const [X,Z]=edgePoint(g,i,k);
   const inv=1/(m[i]-m[i-1]);
   for(let q=ceil(m[i-1]*4);q<m[i]*4;q++){
    const u=(q*.25-m[i-1])*inv,d=branchDistance(x+(X-x)*u,z+(Z-z)*u,true);
    if(d<.37)flags[4*q+(k>0?1:0)]=min(255,max(0,Math.round((.37-d)*340)));
   }
   x=X;z=Z;
  }
 }
 // Encode signed distances to the closest zebra crossing and yellow box
 // at quarter metre intervals. The shader restores continuous distances
 // inside each texel so markings also stay crisp up close.
 function paint(s,c){
  for(let q=max(0,floor(4*s)-31);q<=min(131071,4*s+31);q++){
   const i=q*4+c,val=128+Math.round((q*.25-s)*15);
   if(!flags[i]||abs(flags[i]-128)>abs(val-128))flags[i]=val;
  }
 }
 const stripes=[],grids=[];
 for(const item of audit){
  const nodes=item.ids.map(id=>byID.get(id));
  const arms=nodes.flatMap(n=>n.arms),driving=arms.filter(a=>!a.crossing&&!['path','footway','cycleway','steps'].includes(a.type));
  const major=driving.length>0;
  const hub=nodes.reduce((a,b)=>max(...a.arms.map(q=>q.crossing?0:q.w))>=max(...b.arms.map(q=>q.crossing?0:q.w))?a:b);
  const w=max(0,...driving.map(a=>a.w)),s=hub.m;
  const zebra=nodes.filter(n=>n.arms.some(a=>a.crossing)).map(n=>n.m);
  let span=max(w*.5+2.6,5);
  if(item.grid){grids.push(s);span=max(8.2,span)}
  // A single mapped stop can represent several physical crossings. The
  // pair at Huanjin spans both of the separated carriageways. The crossing
  // beside the checkpoint at the foot of the mountain is on the far side.
  if(item.id==='168')zebra.push(s+span);
  if(item.id==='184')zebra.push(min(...nodes.map(n=>n.m))-7.82,max(...nodes.map(n=>n.m))+7.82);
  if(item.id==='185'||item.id==='195')zebra.push(s-span,s+span);
  if(item.zebra&&!zebra.length)zebra.push(s-(major?span:0));
  if(['031','064'].includes(item.id))zebra.push(s+span);
  const flag={...item,hub,s,w,arms,major,span,zebra:zebra.length>0,side:driving[0]?.side||1};
  for(const n of nodes)g.junctions.set(n.id,flag);
  g.controls.push(flag);
  stripes.push(...zebra);
 }
 if(!grids.some(q=>abs(q-961)<10))grids.push(961);
 const used=[];
 for(const s of stripes.sort((a,b)=>a-b)){
  if(!used.some(x=>abs(x-s)<7)&&!grids.some(x=>abs(x-s)<7.43)){paint(s,2);used.push(s)}
 }
 for(const s of grids)paint(s,3);
 const tex=new T.DataTexture(flags,2048,64,T.RGBAFormat);
 tex.generateMipmaps=false;tex.magFilter=tex.minFilter=T.NearestFilter;tex.needsUpdate=true;
 g.crosswalks=used;g.boxes=grids;
 return tex;
}
