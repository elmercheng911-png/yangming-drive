import {reserve as ridgeReserved} from './ridgeRelief.js';
import {parkingDistance} from './xiaoyou.js';
// Spatial bins are built once for the actual 3-D centreline, auxiliary streets
// and cadastral outlines. Query every proposed planting against all nearby
// road segments, not just its parent station (important around switchbacks).
import {branchDistance,cornerLots} from './branch-space.js';
import {clearing} from './forest-plants.js';
import {lots as yangdeLots} from './yangdeLots.js';
import {lots as jingshanLots} from './jingshanLots.js';
import {lots as zhonghuLots} from './zhonghuLots.js';
import {lots as coastLots} from './coastLots.js';
import {eastLots} from './eastTown.js';
const {floor,min,max,sqrt,abs}=Math;
const bucket=(i,j)=>i*16384+j;
const bin=16;
const clamp=x=>max(0,min(1,x));
function segment(x,z,X,Z,hw,index){
 const dx=X-x,dz=Z-z,d2=dx*dx+dz*dz;
 return {x,z,dx,dz,hw,index,div:1/(d2||1)};
}
function reserve(table,x,z,X,Z,edge,part,value){
 const i0=floor((min(x,X)-edge)/bin),i1=floor((max(x,X)+edge)/bin);
 const j0=floor((min(z,Z)-edge)/bin),j1=floor((max(z,Z)+edge)/bin);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
  const id=bucket(i,j);
  let cell=table.get(id);
  if(!cell){cell={road:[],opposite:[],lots:[]};table.set(id,cell)}
  cell[part].push(value);
 }
}
// Approximate breaks in vegetation observed at successive Street View
// reference stations, in increasing order along the ride to Jinshan.
export const silver=(s,right)=>right?s>14712&&s<15034:s>12768&&s<13075;
export const opening=(s,right)=>silver(s,right)||right&&s>7787&&s<7918||
 s>13728&&s<13940||!right&&(
 s>11887&&s<12037||
 s>17403&&s<18003||s>23622&&s<23894||s>26495&&s<26730||s>27388&&s<27677);
export const fields=s=>s>28834&&s<29173||s>29952&&s<30390||s>31644&&s<31824;
export const caneGrove=s=>s>15772&&s<15967;
export const wooded=s=>s>19301&&s<23195;
const exclusions=[
 [2338.5,1,8,6.8],[3559.41,1,8,6.8],[3690.54,-1,8,6.8],[3652,-1,7,5.7],
 [4706.6,1,7,3.7],[4996.42,1,7,3.7],[5039.65,1,8.5,4.35],[5475.48,-1,7.6,5.1],
 [6540,1,11.3,8.5],[6999.9,-1,7.6,5.75],[8879,-1,7,5.3],
 [8933,1,5.7,14.3],[9182,1,6.2,5.3],[9400,-1,7.6,5.8],[9758,-1,6,5.6],
 [10049,1,5.3,7.3],[10385.72,-1,6.4,5.5],[10608.94,1,6.4,5.5],
 [10650,-1,8.7,8.34],[11287.35,-1,6.4,5.5],[13809,1,23,16.2],
 [11331.43,1,5.7,3.4],[11336,1,5.7,2.4],[12103,-1,6,4.4],[12706,-1,6,3.7],[13558,1,6,4.1],
 [13818,1,12,10],[13832,1,13,11],[13848,1,13,11],[13864,1,13,11],
 [13878,1,13,10],[13891,1,12,10],[14091,-1,9.2,8.8],[14443,-1,9.1,8.51],
 [15622,-1,11.7,8.2],[15607,1,7,5.3],[15626,-1,9.9,9.2],[17123,-1,7.5,6.2],[19401,1,6.1,3.51],
 [23142,1,7.12,5.56],[23158,1,6.8,4.46],[24339,1,8.4,5.19],
 [24785,-1,8.65,6.8],[26433,-1,9.36,6.9],[28048,-1,7.57,5.25],
 [22820,1,6.21,3.68],[25273,1,6.84,4.94],[29487,1,7.42,5.09],
 [118,1,8,15],[154,-1,8,15],[199,1,8,6],
 [14860,-1,5,4],[17430,1,6,4],[13721,1,6,4],[29010,-1,6,4],[6410,-1,7,5],[7200,1,7,5],
 [960,1,18,22],[6410,1,9,14],[9410,-1,8,8],[30150,1,26,32],[30150,-1,26,32],
 [31400,-1,12,33],[31693,1,6.6,4.29],[31781,1,26,34],[31781,-1,26,34],[32151,-1,19,26]
];
export function growingSpace(g){
 const {route,widths}=g,stations=new Float64Array(route.length),grid=new Map();
 const longSections=g.network?.east?.longSections||[];
 const coast=longSections.find(([name])=>name.startsWith('北部濱海公路'))?.[1]??Infinity;
 const town=longSections.find(([name])=>name.startsWith('加投路'))?.[1]??Infinity;
 stations[0]=g.stationBase||0;
 function opposite(i){
  const [x,,z]=route[i],[X,,Z]=route[i+1],[a,,b]=route[i-1];
  const k=(widths[i]*.5+8.3)/Math.hypot(X-a,Z-b);
  return [x+(Z-b)*k,z-(X-a)*k];
 }
 for(let i=1;i<route.length;i++){
  const [x,y,z]=route[i-1],[X,Y,Z]=route[i];
  stations[i]=stations[i-1]+Math.hypot(x-X,y-Y,z-Z);
  const s=stations[i];
  const radius=fields(s)||opening(s,false)||opening(s,true)?77:i>6790&&i<6845?50:27;
  reserve(grid,x,z,X,Z,radius,'road',segment(x,z,X,Z,max(widths[i],widths[i-1])*.5,i-1));
  if(s>=932&&s<=2017){
   // Across the planted divider on Zhishan Rd, protect the opposite
   // carriageway and adjoining left kerb, including the tree crown radius.
   const [a,b]=opposite(i-1),[c,d]=opposite(i);
   reserve(grid,a,b,c,d,30,'opposite',segment(a,b,c,d,8.1,-1));
  }
 }
 for(const {points} of cornerLots(g.town)){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  const x=min(...xs),z=min(...zs),X=max(...xs),Z=max(...zs);
  // Conservative setbacks also keep balcony, eave and awning overhangs free.
  reserve(grid,x,z,X,Z,21,'lots',{x,z,X,Z});
 }
 // Plans and frontage indices are shared with the street models.
 // A polygon test preserves the planted corners of angled plots. Allow a
 // deeper setback along the public entrance than along a blind side wall.
 const west=g.network?.west;
 const westPlans=(west?.lots||[]).map(([,,,,p])=>[0,0,0,0,0,-1,p]);
 for(const [,,,,,front,plan] of [...yangdeLots,...jingshanLots,...zhonghuLots,...coastLots,...westPlans]){
  const xs=plan.map(p=>p[0]),zs=plan.map(p=>p[1]);
  const x=min(...xs),z=min(...zs),X=max(...xs),Z=max(...zs);
  const edges=plan.map(([u,v],i)=>segment(u,v,...plan[(i+1)%plan.length],0,i));
  reserve(grid,x,z,X,Z,18,'lots',{x,z,X,Z,edges,front});
 }
 if(g.network?.east)for(const [,,,,plan] of eastLots){
  const xs=plan.map(p=>p[0]),zs=plan.map(p=>p[1]);
  const x=min(...xs)-.86,z=min(...zs)-.86,X=max(...xs)+.86,Z=max(...zs)+.86;
  reserve(grid,x,z,X,Z,16,'lots',{x,z,X,Z});
 }
 for(const [station,side,d,radius] of exclusions){
  let i=0;
  while(i<route.length-2&&stations[i+1]<station)i++;
  const [x,,z]=route[i],[X,,Z]=route[i+1];
  const t=clamp((station-stations[i])/(stations[i+1]-stations[i]));
  const m=side*d/Math.hypot(X-x,Z-z);
  const u=x+(X-x)*t+(z-Z)*m,v=z+(Z-z)*t+(X-x)*m;
  reserve(grid,u,v,u,v,radius+21,'lots',{x:u,z:v,X:u,Z:v,radius});
 }
 // The upper parking area and its ticket gates extend beyond the main road.
 reserve(grid,-1786,-1005,-1767,-996,18,'lots',{x:-1786,z:-1005,X:-1767,Z:-996});
 reserve(grid,-1810,-973,-1810,-973,38,'lots',{x:-1810,z:-973,radius:20});
 const [ox,,oz]=route[0],[ex,,ez]=route.at(-1);
 const hall=g.spawns[0].yaw,hx=ox-26.4*Math.cos(hall),hz=oz-26.4*Math.sin(hall);
 const bridge0=stations[6706];
 const bridges=(g.bridges||[]).filter(([i])=>i!==6834);
 // Mutable result to keep this hot loop allocation-free. Consume immediately.
 const site={};
 function locate(x,z){
  // Keep generic mountain forest off the surveyed stairs, courtyards and museum buildings.
  if(x< -2950&&x> -3380&&z>6240&&z<6680){
   const dx=x+3090.283705,dz=z-6574.792949;
   const lateral=Math.abs(.910328*dx-.413884*dz),front=.413884*dx+.910328*dz;
   if(front<55&&front> -241&&lateral<(front>22?23:front> -27?34:front> -95?19:front> -124?34:77))return null;
  }
  if(ridgeReserved(x,z)||x> -3425&&x< -3387&&z> -2204&&z< -2184||(x+3064.4)**2+(z+2257.2)**2<19)return null;
  if(parkingDistance(x,z)<1.52)return null;
  site.d=Infinity;site.edge=Infinity;site.station=-1;site.index=-1;site.hw=0;site.sign=1;site.gap=Infinity;
  site.avenue=false;site.built=false;site.span=false;site.deckY=0;site.ma=-Infinity;site.minPlant=1.28;site.tree=3.12;
  if((x-ox)**2+(z-oz)**2<119*119||(x-hx)**2+(z-hz)**2<72*72||(x-ex)**2+(z-ez)**2<129*129)return null;
  // Side lanes and footpaths also extend beyond the main route's bins.
  // Reserve room for a sight triangle on each corner before placing crowns.
  const away=branchDistance(x,z,true,true);
  if(away<1.28)return null;
  let gap=away-1.17;
  if(x< -2030&&x> -5150&&z<2700&&z> -3350){
   const arm=g.network?.branch?.(x,z);
   if(arm){
    const clearance=arm.distance-arm.half;
    if(clearance<1.39)return null;
    gap=min(gap,clearance-1.18);
   }
  }
  // Reserve the same space for the eastern routes, even where a crown
  // from the original route could overlap a new junction or a hairpin.
  const east=g.network?.nearest?.(x,z);
  if(east){
   const edge=east.distance-east.half;
   const spur=east.path===3,western=east.path===5;
   if(edge<(spur?2.47:western?1.87:1.27))return null;
   if(western){
    for(const [a,b] of west.bridges)if(east.i>=a-2&&east.i<=b+2)return null;
    const s=west.stations[east.i];
    if(s<345&&edge<7.71)return null;
    if(s>4333&&s<4365&&edge<4.3||s>5034&&s<5073&&east.d<0&&edge<16.65||
       s>5038&&s<5112&&east.d>=0&&edge<3.36)return null;
    if(east.d<0&&(s>4577&&s<5008||s>5344&&(s<5441||s>5750))||east.d>0&&s>2756&&s<2872)site.tree=39;
   }
   if(spur){
    const [first,last]=g.network.xiaoyou.bridge;
    if(east.i>=first-2&&east.i<=last+2)return null;
    if(east.d<0&&(east.i<340||east.i>755)||east.i>77&&east.i<227||east.i>620&&east.i<1180)site.tree=45;
    if(east.i>=818&&east.i<=895&&east.d>0&&edge<5.4)return null;
   }
   const tunnel=g.network.east?.longTunnel;
   if(east.path===2&&tunnel&&east.i>=tunnel[0]-10&&east.i<=tunnel[1]+10)return null;
   if(east.path===2&&east.i>=coast&&east.i<town&&east.d>0)site.tree=51;
   gap=min(gap,edge-(spur?1.43:western?.92:.21));
   site.edge=edge;
  }
  const cell=grid.get(bucket(floor(x/bin),floor(z/bin)));
  if(!cell){site.gap=gap;return site}
  for(const b of cell.lots){
   if(b.edges){
    const box=max(b.x-x,x-b.X,b.z-z,z-b.Z);
    if(box>13){gap=min(gap,box-7);continue}
    let inside=false;
    for(const e of b.edges){
     const u=x-e.x,v=z-e.z,t=clamp((u*e.dx+v*e.dz)*e.div);
     const d=sqrt((u-t*e.dx)**2+(v-t*e.dz)**2);
     if(d<(e.index===b.front?7:2))return null;
     if((e.z>z)!==(e.z+e.dz>z)&&u<v*e.dx/e.dz)inside=!inside;
     gap=min(gap,d-(e.index===b.front?5.8:1.61));
    }
    if(inside)return null;
    continue;
   }
   const d=b.radius?sqrt((b.x-x)**2+(b.z-z)**2)-b.radius:max(b.x-x,x-b.X,b.z-z,z-b.Z);
   if(d<.95)return null;
   gap=min(gap,d-.84);
  }
  for(const e of cell.opposite){
   const u=x-e.x,v=z-e.z,t=clamp((u*e.dx+v*e.dz)*e.div);
   const clear=sqrt((u-t*e.dx)**2+(v-t*e.dz)**2)-e.hw;
   if(clear<.18)return null;
   gap=min(gap,clear);
  }
  let best=Infinity,edge=site.edge,idx=-1,direction=1,T=0,w=0;
  for(const p of cell.road){
   const dx=x-p.x,dz=z-p.z,t=clamp((dx*p.dx+dz*p.dz)*p.div);
   const dist=(dx-t*p.dx)**2+(dz-t*p.dz)**2;
   if(dist<(p.hw+.42)**2)return null;
   if(dist<(edge+p.hw)**2)edge=sqrt(dist)-p.hw;
   if(dist<best){best=dist;idx=p.index;T=t;direction=dx*p.dz>dz*p.dx?-1:1;w=p.hw}
  }
  site.gap=gap;
  if(idx<0)return site;
  const d=sqrt(best),s=stations[idx]+T*(stations[idx+1]-stations[idx]),ma=s-bridge0;
  const right=direction===1;
  if(right&&s>13806&&s<13915&&d>=5&&d<62)return null;
  if(!right&&s>14065&&s<14105&&d>=5&&d<28)return null;
  if(!right&&s>14205&&s<14224&&d>=12&&d<33)return null;
  if(!right&&s>31634&&s<31676&&edge<25)return null;
  if(right&&s>31662&&s<31694&&edge<19)return null;
  if(s<934&&d<(s<610?82:26))return null;
  if(s>31830&&s<32485&&d<18.25)return null;
  site.d=d;site.edge=edge;site.hw=w;site.station=s;site.sign=direction;site.index=idx;site.ma=ma;
  site.deckY=route[idx][1]+T*(route[idx+1][1]-route[idx][1]);
  site.span=ma>=352&&ma<=584||bridges.some(([i,j])=>idx>=i&&idx<j);
  site.avenue=s<2350||s>7700&&s<9820||s>31050;
  site.built=site.avenue||s>29150||s>2390&&s<3190||s>6770&&s<10100;
  let minPlant=site.built?3.35:1.39,tree=site.built?3.65:3.12;
  if(site.avenue){minPlant=4.4;tree=4.12}
  if(right&&s>9147&&s<9240)minPlant=1.83;
  if(s>9365&&s<10097){
   minPlant=right?1.91:2.22;
   tree=3.63;
  }
  if(!right&&s>7690&&s<7980)minPlant=1.76;
  if(right&&s>11838&&s<12181)minPlant=2.87;
  if(s>17766&&s<17802||s>17960&&s<17985)minPlant=4.42;
  // Keep sightlines to major junctions, bus bays and the visitor area.
  if(abs(s-13604)<26||abs(s-14061)<38||abs(s-15611)<32||abs(s-10066)<22){
   minPlant=4.9;tree=6.2;
  }
  if(site.span){
   minPlant=9;tree=5.7;
  }else if(ma>0&&ma<1000){
   if(!right){
    minPlant=ma>85&&ma<110?12.3:ma>245&&ma<352?3.32:ma>=584&&ma<645?2.11:1.81;
    if(ma>242&&ma<352)tree=40;
    if(ma>82&&ma<113)tree=16.5;
   }else{
    minPlant=ma>=204&&ma<=296?4.16:ma>583&&ma<955?1.71:1.65;
    if(ma>205&&ma<352)tree=10.2;
    if(clearing(ma,d,1.39))return null;
    if(clearing(ma,d,8.4))tree=40;
   }
  }
  if(opening(s,right))tree=max(tree,47);
  if(fields(s)&&d>16)tree=max(tree,64);
  site.minPlant=minPlant;site.tree=max(site.tree,tree);
  return site;
 }
 return {locate,stations,bridge0};
}
