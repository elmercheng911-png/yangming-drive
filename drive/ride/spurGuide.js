import west from './westRoad.js';
import sp from './xiaoyouRoad.js';
// Reuse the same vertices in both directions. Only the turn at the Zhonghu
// fork needs a separate driving line through the painted intersection.
const named=(index,name,ref='2甲')=>({index,name,ref});
const arrow=(index,name,arrow='↑')=>({index,name,arrow});
function chain(g,route,widths,trail,sections,turns,stops){
 const stations=new Float64Array(route.length);stations[0]=g.stationBase;
 for(let k=1;k<route.length;k++){
  const [x,y,z]=route[k],p=route[k-1];
  stations[k]=stations[k-1]+Math.hypot(x-p[0],y-p[1],z-p[2]);
 }
 const spawns=stops.map(spec=>{
  if(!Array.isArray(spec))return spec;
  const [index,name,area=name]=spec,[x,y,z]=route[index],next=route[index+1],prev=route[index-1];
  const yaw=Math.atan2(next[0]-prev[0],prev[2]-next[2]);
  return {index,x:x+1.48*Math.cos(yaw),y,z:z+1.48*Math.sin(yaw),yaw,name,area};
 });
 return {...g,route,widths,spawns,stations,sections,turns,trail};
}
export function toBridge(g){
 const i=sp.join;
 const A=g.route[i-4],B=g.route[i-1],C=sp.route.at(-2),D=sp.route.at(-7);
 const smooth=Array.from({length:10},(_,j)=>{
  const t=(j+1)/11,v=1-t;
  return A.map((x,k)=>x*v*v*v+3*t*v*v*B[k]+3*t*t*v*C[k]+t*t*t*D[k]);
 });
 const join=(q,curve)=>g[q].slice(0,i-3).concat(curve,sp[q].slice(1,-6).reverse(),west[q].slice().reverse());
 const route=join('route',smooth),widths=join('widths',smooth.map(()=>7.5));
 const dx=k=>route.length-1-k,ix=k=>dx(west.route.length-1)-k;
 const [a,b]=sp.bridge;
 const stops=[...g.spawns.slice(0,4),[ix(b+34),'小油坑橋北側','小油坑橋'],[dx(2605),'竹子湖路口','竹子湖'],[dx(944),'中山樓路口','中山樓'],[dx(662),'福壽橋','格致路']];
 const sections=[...g.sections.filter(p=>p.index<i),named(i,'竹子湖路'),named(ix(b),'小油坑橋'),named(ix(a),'竹子湖路')];
 for(let j=west.sections.length-1;j>0;j--)sections.push(named(dx(west.sections[j][0]),west.sections[j-1][1]));
 const turns=[...g.turns.filter(p=>p.index<i-4),arrow(i,'台 2 甲・小油坑','↰'),arrow(ix(551),'竹子湖路'),
  arrow(ix(b),'小油坑橋'),arrow(dx(2569),'陽明山・文化大學','↖'),arrow(dx(1156),'湖山路一段','↑'),
  arrow(dx(925),'中山樓口・陽明路','↱'),arrow(dx(649),'福壽橋'),arrow(dx(65),'文化大學商圈')];
 return chain(g,route,widths,4,sections,turns,stops);
}
export function viaWest(g){
 const j=west.join,f=sp.join,ix=k=>j+k,bx=k=>ix(west.route.length-1)+k;
 const join=q=>g[q].slice(0,j).concat(west[q],sp[q].slice(1),g[q].slice(f+1));
 const delta=bx(sp.route.length-1)-f;
 const later=rows=>rows.filter(p=>p.index>f).map(p=>({...p,index:p.index+delta}));
 const [a,b]=sp.bridge;
 const stops=[...g.spawns.slice(0,2),[j-17,'文大商圈','文化大學'],[ix(901),'中山樓路口','中山樓'],[bx(a-36),'小油坑橋南側','小油坑橋'],
  ...later(g.spawns).filter((_,k)=>k!==2)];
 const sections=[...g.sections.filter(p=>p.index<j),...west.sections.slice(1).map(([k,s])=>named(ix(k),s)),
  named(bx(a),'小油坑橋'),named(bx(b),'竹子湖路'),...later(g.sections)];
 const turns=[...g.turns.filter(p=>p.index<j-6),arrow(j,'格致路・中山樓'),arrow(ix(622),'福壽橋'),
  arrow(ix(925),'中山樓口・湖山路','↰'),arrow(ix(1156),'竹子湖路','↑'),arrow(ix(2569),'小油坑・金山','↗'),
  arrow(bx(a),'小油坑橋'),arrow(bx(551),'小油坑'),arrow(f+delta,'馬槽・金山','↖'),...later(g.turns)];
 return chain(g,join('route'),join('widths'),5,sections,turns,stops);
}
