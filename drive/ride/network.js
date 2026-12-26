import west from './westRoad.js';
import {toBridge,viaWest} from './spurGuide.js';
// A single connected world. Itineraries change the navigator only. The tyre
// model sees the union of the roads, including the two physical forks.
import spur from './xiaoyouRoad.js';
import east from './eastRoads.js';
import {fitBanks} from './eastTerrain.js';
const {abs,hypot,min,max,floor}=Math;
const {short,long,baseStart,baseEnd,split,shortMerge,longMerge}=east;
export const legs=[['short',0,short.length-1,1],['long',split,longMerge,2]];
function segmentGrid(paths,radius){
 const size=32,grid=new Map(),key=(x,z)=>floor(x/size)*65536+floor(z/size);
 for(const [pts,widths,bank,path,start,end] of paths){
  for(let i=start;i<end;i++){
   const [x,y,z]=pts[i],[X,Y,Z]=pts[i+1],dx=X-x,dz=Z-z,L=hypot(dx,dz);
   if(!L)continue;
   const seg={x,y,z,dx,dz,dy:Y-y,L,bank,path,i,widths};
   for(let a=floor((min(x,X)-radius)/size);a<=floor((max(x,X)+radius)/size);a++)
    for(let b=floor((min(z,Z)-radius)/size);b<=floor((max(z,Z)+radius)/size);b++){
     const k=a*65536+b;
     if(!grid.has(k))grid.set(k,[]);
     grid.get(k).push(seg);
    }
  }
 }
 return (x,z,R=radius)=>{
  const list=grid.get(key(x,z));if(!list)return null;
  let best=R*R,m,u;
  for(let j=0;j<list.length;j++){
   const s=list[j],a=x-s.x,b=z-s.z;
   if(a*a+b*b>best+2*s.L*R+s.L*s.L)continue;
   const t=min(1,max(0,(a*s.dx+b*s.dz)/(s.L*s.L))),d2=(a-t*s.dx)**2+(b-t*s.dz)**2;
   if(d2<best){best=d2;m=s;u=t}
  }
  if(!m)return null;
  const {i,path,widths,bank}=m,d=((z-m.z)*m.dx-(x-m.x)*m.dz)/m.L;
  const mix=v=>v[i]+(v[i+1]-v[i])*u;
  const half=mix(widths)*.5,tilt=bank?mix(bank):0;
  const h=m.y+u*m.dy+max(-half,min(half,d))*tilt;
  return {distance:Math.sqrt(best),half,y:h,d,path,i,u,tilt};
 };
}
function itinerary(g,k,id){
 const pts=east[k],widths=east[k+'Widths'];
 const join=(a,b)=>a.slice(0,baseStart).concat(b,a.slice(baseEnd+1));
 const route=join(g.route,pts),delta=route.length-g.route.length;
 const stations=new Float64Array(route.length);stations[0]=g.stationBase;
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i];
  stations[i]=stations[i-1]+hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
 }
 const sections=[{index:0,name:'至善路二段',ref:''}];
 const turns=[{index:baseStart,arrow:'↶',name:'故宮路口迴轉'}];
 for(const [full,i] of east[k+'Sections']){
  if(!i)continue;
  const index=baseStart+i,[name,ref='']=full.split('／');
  sections.push({name,index,ref});
  const a=pts[i-12],b=pts[i],c=pts[min(i+12,pts.length-1)];
  const yaw=(a,b)=>Math.atan2(b[0]-a[0],a[2]-b[2]);
  const bend=Math.sin(yaw(b,c)-yaw(a,b));
  turns.push({index,name:i>split&&i<split+50?(id===1?'太和路・員潭':'萬里・濱海'):name,arrow:bend<-.48?'↰':bend>.48?'↱':'↑'});
 }
 for(const [to,src] of [[sections,g.sections],[turns,g.turns]])for(const v of src)
  if(v.index>baseEnd)to.push({...v,index:v.index+delta});
 const spawns=[g.spawns[0]];
 const stops=[[1204,'至善路三段','至善路'],[3182,'336 巷','外雙溪'],[4388,'萬溪右線','萬溪'],[7156,'萬崁路','萬崁'],[split-85,'萬里分岔前','中福'],
  id===1?[13920,'員潭路','員潭']:[13576,'北部濱海公路','萬里']];
 for(const [i,name,area] of stops){
  const [x,y,z]=pts[i],a=pts[i-1],b=pts[i+1],yaw=Math.atan2(b[0]-a[0],a[2]-b[2]);
  const d=max(.42,min(1.67,(widths[i]-5)*.47));
  spawns.push({index:baseStart+i,x:x+Math.cos(yaw)*d,y,z:z+Math.sin(yaw)*d,yaw,name,area});
 }
 spawns.push({...g.spawns.at(-1),index:g.spawns.at(-1).index+delta});
 return {...g,route,widths:join(g.widths,widths),stations,spawns,sections,turns,trail:id};
}
function mountainSpur(g){
 // Same road objects, camera, physics and destinations. Only the GPS line
 // starts on the west side of the bridge rather than at the museum.
 const {join,bridge:[a,b]}=spur,delta=spur.route.length-1-join;
 const route=spur.route.concat(g.route.slice(join+1)),widths=spur.widths.concat(g.widths.slice(join+1));
 const stations=new Float64Array(route.length);
 for(let i=1;i<route.length;i++){
  const [x,y,z]=route[i],p=route[i-1];
  stations[i]=stations[i-1]+hypot(x-p[0],y-p[1],z-p[2]);
 }
 function spawn(index,name,area){
  const [x,y,z]=route[index],p=route[index+1],yaw=Math.atan2(p[0]-x,z-p[2]);
  return {index,name,area,yaw,x:x+1.42*Math.cos(yaw),y,z:z+1.42*Math.sin(yaw)};
 }
 const later=rows=>rows.filter(r=>r.index>join).map(r=>({...r,index:r.index+delta}));
 const spawns=[spawn(8,'竹子湖路・橋前','竹子湖'),spawn(a+8,'小油坑橋','小油坑橋'),spawn(540,'巴拉卡公路口','竹子湖'),spawn(783,'小油坑入口','小油坑'),...later(g.spawns)];
 const sections=[{index:0,name:'竹子湖路',ref:'2甲'},{index:a,name:'小油坑橋',ref:'2甲'},
  {index:b,name:'竹子湖路',ref:'2甲'},...later(g.sections)];
 const turns=[{index:a,arrow:'↑',name:'小油坑橋'},{index:551,arrow:'↑',name:'往小油坑'},
  {index:join+delta,arrow:'↖',name:'馬槽・金山'},...later(g.turns)];
 return {...g,route,widths,spawns,sections,turns,stations,gateStation:stations[8],stationBase:0,trail:3};
}
export function linkEast(g,world){
 const paths=legs.map(([k,a,b,path])=>[east[k],east[k+'Widths'],east[k+'Bank'],path,a,b]);
 paths.push([spur.route,spur.widths,null,3,0,spur.route.length-1]);
 paths.push([west.route,west.widths,null,5,0,west.route.length-1]);
 const near=segmentGrid(paths,22),main=segmentGrid([[g.route,g.widths,null,0,0,g.route.length-1]],26);
 (g.parking??=[]).push(spur.lot);
 const sideArms=spur.arms.concat(west.arms);
 const sideRoads=sideArms.map(([i,k,w,id,name,line])=>[line,line.map(()=>w),null,4,0,line.length-1]);
 const branch=segmentGrid(sideRoads,13);
 const network=g.network={branch,east,west,xiaoyou:spur,nearest:near,main};
 for(const [pts,widths,,id,a,b] of paths){
  g.roads.push({points:pts.slice(a,b+1),widths:widths.slice(a,b+1),kind:'secondary',name:id===5?'格致路・陽明路・湖山路・竹子湖路':id===3?'小油坑橋・竹子湖路':id===1?'萬崁路・太和路':'北部濱海公路',width:8});
 }
 for(const [i,k,width,id,name,points] of sideArms)if(width>2.8)g.roads.push({points,width,name,kind:'service'});
 // Omit only existing barriers that would close a new through lane.
 const walls=world.barriers;
 for(let j=walls.length-1;j>=0;j--){
  const [x,z,X,Z]=walls[j],n=max(1,Math.ceil(hypot(X-x,Z-z)/2));
  for(let m=0;m<=n;m++){
   const p=near(x+(X-x)*m/n,z+(Z-z)*m/n,10);
   if(p&&p.distance<p.half-.08){walls.splice(j,1);break}
  }
 }
 // Detailed, compact hash for the wheels. A coarser index is used only
 // while draping the regional terrain on the new mountain cuts.
 const local=segmentGrid(paths,78);
 network.slopeLocal=local;
 const bed=(find,x,z,R)=>{
  const a=find(x,z,R);
  if(x< -2200&&z<2550){
   const p=branch(x,z,Math.min(13,R??13));
   if(p&&(!a||a.distance>a.half+.88&&p.distance-p.half<a.distance-a.half))return p;
  }
  return a;
 };
 fitBanks(g,(x,z,r)=>bed(local,x,z,r),(x,z,r)=>bed(near,x,z,r));
 g.trail=0;
 network.paths=[g,itinerary(g,'short',1),itinerary(g,'long',2),mountainSpur(g),toBridge(g),viaWest(g)];
 network.labels=['仰德大道','萬崁・太和','萬崁・濱海','橋頭往金山','小油坑下文大','經中山樓'];
 network.pick=(x,z,id,yaw=0)=>{
  const p=near(x,z,13),m=main(x,z,12);
  if(m&&m.distance<m.half+.9&&(!p||m.distance+2.7<p.distance))return 0;
  if(!p||p.distance>p.half+.65||m&&m.distance<p.distance+2.7)return id;
  if(p.path===3||p.path===5){
   const line=p.path===3?spur.route:west.route;
   const a=line[p.i],b=line[p.i+1];
   return (b[0]-a[0])*Math.sin(yaw)-(b[2]-a[2])*Math.cos(yaw)<0?4:p.path===5||id===5?5:3;
  }
  if(id>2)id=0;
  if(p.i<split+7||p.i>(p.path===1?shortMerge:longMerge)-6)return id||1;
  return p.path;
 };
}
