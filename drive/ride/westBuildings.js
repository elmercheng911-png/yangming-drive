// West link. Surveyed OSM outlines are kept in westRoad.js. Unrecorded
// storey counts, openings and materials here are architectural estimates.
import * as T from '../vendor/three.module.min.js';
import {lots as yangde} from './yangdeLots.js';
import {lots as jingshan} from './jingshanLots.js';
import {branchDistance} from './branch-space.js';
import {edge,local,plane,pitched,windowBay,shade,railing,reservoir,doorway} from './zhonghuBuildings.js';
const V=T.Vector3,{sin,cos,PI,hypot,min,max,abs,ceil,round}=Math;
const dark=0x383a36,stone=0x665e54,cream=0xd6d1bd,metal=0x828880,wood=0x543d32;
const brick=0x995242,teal=0x53716c,slate=0x424945;
// Matching existing town.json plans (seeds 24131,45424,49386 and 14958)
// plus the plans already drawn at the two approaches to the fork.
const built=new Set([660414241,660414246,660414249,660422377,
 ...yangde.map(a=>a[0]),...jingshan.map(a=>a[0])]);
const paints=[0xc1b8aa,0xbdafa1,0xc9c6b5,0xbcbab1,0xb5937f,0xb7b4a0];
const roofs=[0x545959,0x69797b,0x845249,0x6c665d,0x594d44];
const windows=[0x364747,0x455551,0x364346,0x2b3533];
function gap(net,x,z){
 let r=branchDistance(x,z,false,true);
 for(const f of [net.nearest,net.branch,net.main]){
  const n=f(x,z,12);
  if(n)r=min(r,n.distance-n.half);
 }
 return r;
}
// Correct only exterior vertices intersecting a lane in the surveyed road
// mesh. The rest of each block and its neighbouring party walls stay fixed.
function plan(net,outline){
 const cx=outline.reduce((a,p)=>a+p[0],0)/outline.length;
 const cz=outline.reduce((a,p)=>a+p[1],0)/outline.length;
 const q=outline.map(([x,z])=>{
  const dx=cx-x,dz=cz-z,l=hypot(dx,dz);
  if(l>.5&&gap(net,x,z)<.81){
   for(let r=.14;r<l;r+=.14){
    const X=x+dx*r/l,Z=z+dz*r/l;
    if(gap(net,X,Z)>.997)return [X,Z];
   }
  }
  return [x,z];
 });
 const area=q.reduce((a,[x,z],i)=>a+x*q[(i+1)%q.length][1]-z*q[(i+1)%q.length][0],0)/2;
 if(area<0)q.reverse();
 return {q,cx,cz,area:abs(area)};
}
function front(net,site,s){
 const {q}=site,{stations,route}=net.west;
 const index=stations.findIndex(t=>t>=s);
 let score=-Infinity,entrance=0,setback=Infinity;
 const sides=q.map((_,i)=>{
  const e=edge(q,i,0),{p,w,yaw}=e;
  let d=Infinity,dot=0;
  for(let j=max(0,index-74);j<=min(index+74,route.length-1);j+=2){
   const a=route[j],x=a[0]-p.x,z=a[2]-p.z,len=hypot(x,z);
   if(len<d){d=len;dot=(sin(yaw)*x+cos(yaw)*z)/max(.01,d)}
  }
  const val=dot*10+.54*min(10,w)-.35*d-(w<3?15:0);
  if(val>score){score=val;entrance=i}
  setback=min(setback,d);
  // Reserve continuous clearance for canopies, steps and balconies.
  let depth=3.5;
  for(let k=0,n=ceil(w/1.32);k<=n;k++){
   const v=local(e,w*(k/n-.5),0,0);
   depth=min(depth,gap(net,v.x,v.z)-.28);
  }
  return {...e,d,dot,depth};
 });
 return {entrance,sides,setback};
}
function notice(d,g){
 const {route,widths}=g.network.west,i=649,[x,y,z]=route[i];
 const a=route[i-1],b=route[i+1],yaw=Math.atan2(b[0]-a[0],a[2]-b[2]);
 const r=widths[i]*.5+1.22,X=x+r*cos(yaw)-.78*sin(yaw),Z=z+r*sin(yaw)+.78*cos(yaw);
 d.face(new V(X,max(g.height(X,Z),y)+.04,Z),-yaw-PI/2);
 const {piece,rod}=d;
 d.wall(0,0,1.79);
 piece(0x4c4037,0,.094,0,1.82,1.39,.48,'masonry');
 piece(0x675d4c,0,.793,0,1.86,.085,.521);
 piece(0xd7ceaf,0,1.39,0,1.732,1.14,.29);
 for(const k of [-1,1]){
  piece(wood,k*.812,1.402,.147,.06,1.13,.036);
  piece(wood,0,1.399+k*.48,.149,1.54,.058,.035);
  piece(slate,0,2.023,k*.201,1.977,.095,.455,'box',k*.367);
  for(let r=-7;r<=7;r++)rod(0x474c46,new V(r*.132,2.159,0),new V(r*.132,1.994,k*.43),.061);
 }
 piece(0x343d39,0,2.162,0,2.04,.11,.13);
 // Light paper notices behind a wood reveal; no invented public message.
 for(let j=-1;j<=1;j++){
  piece(j===0?0xece5d1:0xe4dcbf,j*.437,1.389,.161,.373,.627,.021);
  for(let r=0;r<6;r++)piece(r===0?0x90604b:0x9e9989,j*.437,1.586-r*.077,.175,r===0?.199:.292,r===0?.038:.014,.009);
 }
}
function civic(d,w,name,depth,visitor,police){
 const {piece,plaque}=d;
 const side=min(w-.2,visitor?8.92:5.3),proj=min(depth,visitor?2.92:1.82);
 const trim=visitor?wood:police?0x795037:0x515e55;
 const title=police?'竹子湖派出所':name;
 const bg=visitor?'#603a2a':police?'#173d62':'#465049';
 const sub=visitor?'Yangmingshan Visitor Center':police?'Zhuzihu Police Station':'';
 doorway(d,0,min(2.51,w*.55),visitor?wood:metal);
 if(proj>.59){
  piece(trim,0,2.662,proj*.47,side,.217,proj);
  piece(cream,0,2.551,proj*.45,side-.18,.052,proj*.836);
  for(const k of [-1,1]){
   const x=k*(side*.5-.27);
   piece(visitor?brick:police?0x82533b:cream,x,1.304,proj-.252,.328,2.72,.362,visitor?'ceramic':'box');
   piece(stone,x,.31,proj-.252,.42,.62,.437,'masonry');
   piece(trim,x,2.41,proj-.252,.545,.255,.55);
   piece(0xe5d3aa,k*side*.204,2.515,proj*.45,.773,.047,.106,'light');
  }
  for(let j=0;j<3;j++)piece(0x8d897b,0,-.462+j*.146,proj*.498,side-.025,.48,proj-j*.32);
 }
 const sign=min(side-.4,visitor?5.125:3.633);
 plaque(0,3.052,.174,sign,.733,title,bg,'#f0e8cd',sub);
 if(police&&w>=5){
  piece(0x724431,0,3.604,.055,w,.169,.167);
  for(const k of [-1,1])piece(0x754d38,k*(w*.5-.231),3.87,.058,.344,7.697,.313,'ceramic');
  for(const k of [-1,1])piece(k===1?0x3453a0:0xc13221,k*1.484,2.842,max(.22,proj-.118),.362,.172,.25,'light');
 }
}
function shutter(d,x,w){
 const {piece}=d;
 piece(dark,x,1.241,.054,w,2.501,.128);
 for(let j=0;j<18;j++)piece(j%3===0?0x727d79:0x8d9590,x,.082+.134*j,.127,w-.13,.128,.06);
 piece(0x514d48,x,2.425,.16,w+.069,.166,.213);
}
function compressor(d,x,y){
 const {piece}=d;
 piece(0xc1bcae,x,y,.283,.85,.547,.422);
 piece(dark,x-.119,y,.502,.434,.067,.434,'round',PI/2);
 for(let r=-2;r<=2;r++)piece(metal,x-.119,y+.074*r,.54,.371,.026,.036);
 for(const k of [-1,1])piece(metal,x+k*.328,y-.293,.255,.056,.055,.538);
}
function contains(q,x,z){
 let yes=false;
 for(let i=0;i<q.length;i++){
  const [a,b]=q[i],[c,d]=q[(i+1)%q.length];
  if((b>z)!=(d>z)&&x<a+(c-a)*(z-b)/(d-b))yes=!yes;
 }
 return yes;
}
function build(d,g,row){
 const [id,s,levels,use,outline,name]=row;
 const site=plan(g.network,outline),{q,cx,cz,area}=site;
 const {entrance,sides,setback}=front(g.network,site,s),a=sides[entrance];
 const visitor=id===338950291,police=id===374912754,weather=id===381708703;
 const civicName=visitor||police||weather||id===330361997;
 const detail=setback<25||civicName;
 const green=s>1290&&s<1860,shops=s<1210||s>=1850&&s<2290;
 const open=use==='roof',inn=use==='hotel'||use==='apartments'||id===330361997;
 const n=levels||(visitor||police||green?2:weather||area<43?1:inn?4:shops&&area>155?3:shops||area>138||id%4===1?2:1);
 const storey=civicName?3.91:shops?3.555:3.327,H=open?2.81:n*storey;
 const floor=q.map(([x,z])=>g.height(x,z)),lo=min(...floor),high=max(...floor);
 const y=max(lo+.142,g.height(a.p.x,a.p.z)+.12,min(high+.08,lo+2.55,high-H+.43));
 const tint=visitor?brick:police?0xe0c897:green?(id%3===2?0xb0c8b7:0xd5d4bf):paints[id%6];
 const trim=green?0x7faca1:police?0x75513c:visitor?0x6b3e2d:paints[(id+2)%6];
 const roof=visitor||open?slate:police?0xa64934:roofs[id%5];
 const highRoof=visitor||police||open||!weather&&n===1;
 const {piece,wall}=d;
 if(highRoof){
  pitched(d,q,y+H,roof,visitor?.235:open?.372:.213,detail?.233:3.78,detail?.294:.148);
 }else{
  plane(d,q,y+H,0x89857b);
  if(detail&&contains(q,cx,cz)&&area>68&&id%3){
   d.face(new V(cx,y+H,cz),a.yaw);
   reservoir(d,0,0,0);
  }
 }
 if(open){
  plane(d,q,y,0x878174);
  for(const [x,z] of q){
   d.face(new V(x,y,z),a.yaw);
   piece(wood,0,(H-.44)/2,0,.21,H+.54,.21);
   piece(stone,0,(lo-y)*.5,0,.36,y-lo+1,.36,'masonry');
  }
 }
 for(let i=0;i<sides.length;i++){
  const e=sides[i],{p,w,yaw,dot,depth}=e;
  if(w<.099)continue;
  p.y=y;
  d.face(p,yaw);
  const main=i===entrance;
  if(open){
   piece(wood,0,H-.102,0,w+.119,.221,.225);
   if(!main&&detail&&w>1.21){
    piece(wood,0,.462,-.257,w-.217,.16,.422);
    railing(d,0,0,0,w-.22);
   }
   continue;
  }
  wall(0,0,w);
  const start=min(lo,g.height(p.x,p.z))-.84;
  piece(stone,0,(start-y)*.5,-.096,w+.012,y-start+.02,.205,detail?'masonry':'box');
  piece(tint,0,H*.5,-.088,w+.011,H,.188,detail?'ceramic':'box');
  if(!highRoof)piece(trim,0,H+.191,-.079,w+.046,.425,.271);
  if(detail){
   piece(visitor?wood:trim,0,H-.147,.012,w+.09,.207,.31);
   piece(dark,0,H-.283,.061,w+.045,.075,.173);
   if(green||police)piece(trim,0,.316,.015,w,.56,.119,'ceramic');
  }
  if(w<1.8||(!main&&dot<-.49))continue;
  const projected=local(e,0,0,.38);
  if(!main&&g.network.west.lots.some(o=>o!==row&&abs(o[1]-s)<82&&contains(o[4],projected.x,projected.z)))continue;
  const close=detail&&(main||dot>-.205&&e.d<24);
  const span=w-.386,cols=max(1,round(span/(close?3.226:4.6)));
  const door=main&&close&&w>2.2;
  const garage=door&&!civicName&&w>4.26&&id%4<=1;
  if(door){
   if(civicName)civic(d,w,name,depth,visitor,police);
   else{
    if(garage)shutter(d,0,min(w-.78,3.74));
    else doorway(d,0,min(1.949,w*.65),green?teal:metal);
    if(depth>.661){
     const width=min(w-.362,7.46);
     shade(d,0,2.845,width,min(depth,1.41),green?teal:roof);
     if(shops&&w>4.22&&(use==='commercial'||use==='retail'||use==='yes'&&id%4===2)){
      const sign=use==='retail'?'商 店':id%3===0?'茶 品':id%3===1?'山 產':'小 吃';
      d.plaque(0,3.098,.168,min(3.526,w-.75),.533,sign,id%2?'#4d5340':'#7e4834','#ffeac2');
     }
    }
   }
  }
  for(let level=0;level<n;level++){
   const base=level*storey;
   if(close&&level)piece(green?trim:cream,0,base,.023,w+.01,.234,.252);
   if(main&&level===1&&close&&!civicName&&depth>1.09&&w>4.046){
    const width=min(w-.233,8.19);
    piece(trim,0,base-.064,.501,width,.166,1.058);
    railing(d,0,base,.984,width-.12,metal);
    for(const k of [-1,1])piece(tint,k*(width*.5-.078),base+.449,.494,.158,.997,.982,'ceramic');
   }
   for(let j=0;j<cols;j++){
    const x=span*((j+.5)/cols-.5),width=min(3.22,span/cols*(visitor?.75:.626));
    if(door&&!level&&abs(x)<width/2+(garage?1.983:civicName?2.079:1.038))continue;
    const code=id+j+level;
    if(close){
     windowBay(d,x,base+1.675,width,visitor?1.984:1.543,code%5,!civicName&&level===0&&code%3===0,visitor?wood:green?teal:dark);
     if(level&&depth>.79&&!civicName&&code%5===2)compressor(d,x,base+.49);
     if(visitor)piece(0xa2614c,x+width*.5+.165,base+1.96,.119,.222,3.872,.336,'ceramic');
    }else piece(windows[code%4],x,base+1.626,.023,width,1.527,.083);
   }
  }
  if(close&&w>4.05){
   piece(metal,.5*w-.198,H*.473,.119,.106,H*.942,.116,'round');
   for(let t=.3;t<H;t+=2.28)piece(dark,.5*w-.198,t,.12,.132,.072,.147,'round');
  }
 }
}
export function westBuildings(district,g){
 const road=g.network?.west;
 if(!road?.lots)return;
 const chunks=new Map();
 for(const lot of road.lots){
  if(built.has(lot[0]))continue;
  const k=Math.floor(lot[1]/195);
  if(!chunks.has(k))chunks.set(k,[]);
  chunks.get(k).push(lot);
 }
 for(const [k,group] of chunks){
  const s=k*195,area=s<1200?'格致路':s<1800?'陽明路':s<2260?'湖山路':'竹子湖路';
  district(area+' · 西線街屋 '+(k+1),d=>{for(const lot of group)build(d,g,lot)});
 }
 district('福壽橋北端 · 陽明路一段二巷',d=>notice(d,g));
}
