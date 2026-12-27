import {roadGraph} from '../island/region.js';
import {routing} from './routing.js';
import {navigation} from '../navigation.js';
import {seams,transform} from './seams.js';
import {mountAtlas} from './atlas.js';
import * as T from '../vendor/three.module.min.js';

const min=Math.min,max=Math.max,abs=Math.abs,hypot=Math.hypot;
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const limit=(x,a,b)=>min(max(x,a),b);
const label=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m';
const north=new Set(['coast','tpe','taiwan']);
function guideMarks(scene){
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(36*18*3),3);
 geo.setAttribute('position',pos);
 const mat=new T.MeshBasicMaterial({color:0x6bf6dc,transparent:true,opacity:.76,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4});
 const mesh=new T.Mesh(geo,mat);mesh.visible=false;mesh.frustumCulled=false;mesh.name='自選目的地 · 導航箭頭';scene.add(mesh);
 return (route,fix,enabled)=>{
  mesh.visible=false;
  if(!enabled||!route||!fix)return;
  let n=0,i=fix.index;
  for(let m=Math.ceil((fix.progress+4)/8)*8;m<min(fix.progress+108,route.nav.length-.1);m+=8){
   while(i<route.s.length-2&&route.s[i+1]<m)i++;
   const a=route.points[i],b=route.points[i+1],u=(m-route.s[i])/(route.s[i+1]-route.s[i]);
   const dx=b[0]-a[0],dz=b[1]-a[1],dy=b[2]-a[2],l=hypot(dx,dz);
   if(l<.04)continue;
   const c=dx/l,s=dz/l,w=route.side[i],x=a[0]+dx*u-s*w,z=a[1]+dz*u+c*w,y=a[2]+dy*u+.123;
   for(const k of [-1,1])for(const [off,f] of [[0,.57],[.49,-.18],[0,.2],[0,.2],[.49,-.18],[.49,-.55]]){
    pos.setXYZ(n++,x+c*f-s*k*off,y+f*dy/l,z+s*f+c*k*off);
   }
  }
  geo.setDrawRange(0,n);pos.needsUpdate=true;mesh.visible=n>0;
 };
}
function pathDriver(plan,zone,car,game){
 const points=[],side=[],marks=[],s=[0];let crossing=null,join=null,exit=null;
 function append(p,w){
  const a=points.at(-1);
  if(a){
   if(dist(a,p)<.08)return;
   s.push(s.at(-1)+hypot(dist(a,p),p[2]-a[2]));
  }
  side.push(w);points.push(p);
 }
 const g=game.getArea().geo;
 for(const leg of plan.legs){
  const e=leg.edge;
  if(leg.portal){
   if(crossing)break;
   const seam=seams[e.id];
   if(!seam)break;
   crossing={seam,id:e.id,m:s.at(-1),to:zone===seam.from?seam.to:seam.from};
   continue;
  }
  const start=s.at(-1);
  if(!crossing)marks.push({start,leg});
  else if(!exit)exit=leg;
  for(let j=0;j<leg.points.length;j++){
   const p=leg.points[j];let q=p;
   if(crossing){
    if(s.at(-1)>crossing.m+125)break;
    const tr=transform({x:p[0],z:p[1]},crossing.seam,zone===crossing.seam.from);
    q=[tr.x,tr.z,p[2],p[3]];
   }
   const w=p[3]||7,highway=e.route==='coast'||e.route==='tpe'||e.zone==='taroko'||e.zone==='danda';
   let offset=e.zone==='miyagi'?min(1.44,w*.22)*-1:e.zone==='coast'&&!highway?.14:limit((w-5)*.47,.42,1.67);
   if(e.zone==='island')offset=min(1.74,w*.23);
   else if(highway){
    const k=leg.reverse?e.start+leg.points.length-1-j:e.end-leg.points.length+1+j;
    offset=!crossing&&g.laneOffset?g.laneOffset(Math.round(limit(k,0,g.route.length-1))):w>15?min(6.99,w*.38-.43):max(0,w*.25-.4);
   }
   append(q,Number.isFinite(offset)?offset:1.43);
  }
  if(crossing&&s.at(-1)>crossing.m+125)break;
 }
 if(points.length<2)return null;
 for(let j=1;j<side.length;j++)side[j]=min(side[j],side[j-1]+.11*(s[j]-s[j-1]));
 for(let j=side.length-2;j>=0;j--)side[j]=min(side[j],side[j+1]+.11*(s[j+1]-s[j]));
 // On the inside of a hairpin the ordinary 1.7 m lane offset
 // collapses to a radius smaller than the wheelbase. Ease towards the
 // centreline before that turn. Road vertices and vehicle limits stay fixed.
 if(plan.ringPilot&&zone==='island'){
  for(let j=1;j+2<points.length;j++){
   const p=points[j-1],a=points[j],b=points[j+1],q=points[j+2];
   const h=Math.atan2(q[0]-b[0],b[1]-q[1])-Math.atan2(a[0]-p[0],p[1]-a[1]);
   if(Math.cos(h)>-.19||Math.sin(h)<0)continue;
   for(let k=j;k>=0&&s[j]-s[k]<24;k--)side[k]=Math.min(side[k],.08*(s[j]-s[k])+.025);
   for(let k=j+1;k<side.length&&s[k]-s[j+1]<24;k++)side[k]=Math.min(side[k],.08*(s[k]-s[j+1])+.025);
  }
 }
 const route=points.map(p=>[p[0],p[2],p[1]]),widths=points.map(p=>p[3]),model={ringPilot:plan.ringPilot,route,widths,coast:true,jinshan:true,taroko:g.taroko,danda:g.danda,miyagi:g.miyagi,gravel:0,stations:s,mileage:s,laneOffset:i=>side[i]};
 const nav=navigation(model,car);
 return {points,side,nav,marks,s,crossing,exit,plan,zone};
}
export async function freeRoam(game){
 const {car,state,controls}=game,graph=await roadGraph(),router=routing(graph);
 const zone=()=>game.links?.zone||document.documentElement.dataset.region;
 const paint=guideMarks(game.scene);
 let dest=null,show=true,guide=null,remaining=0,fix=null,last=0,finished=false,tick=0,initialLength=0,at=null,angle=1;
 const next=document.getElementById('nextTurn');
// The saved tours contain specific edge IDs in traversal order. Routing to
// their first station still starts at the actual vehicle, without a reset.
let selection=null;
const edges=new Map([...graph.edges,...graph.portals].map(e=>[e.id,e]));
function itinerary(key){
 const reversed=key==='back',data=key==='yushan'?{name:'水里 → 塔塔加 → 阿里山入口',edges:[...graph.plans.newCentral.edges,['is-n18_2995_3841',true],['is-n18_1820_2995',true]]}:graph.plans[reversed?'ring':key];
 if(!data||zone()==='miyagi')return false;
 const steps=(reversed?data.edges.slice().reverse():data.edges).map(([id,inverted])=>{
  const edge=edges.get(id),reverse=reversed?!inverted:inverted;
  return {edge,from:reverse?edge.to:edge.from,to:reverse?edge.from:edge.to,reverse,portal:!edge.points,length:edge.length||0}
 });
 const hit=router.locate(zone(),car);
 const index=steps.findIndex(s=>s.edge===hit?.edge);
 if(index>0&&(key==='ring'||reversed))steps.push(...steps.splice(0,index));
 game.links?.stop();clear();state.tour=false;state.arrived=false;state.roamGuided=true;
 selection={steps,key,idx:0,join:router.toward(steps[0].from),label:key==='ring'?'順時針環島':reversed?'逆時針環島':data.name};
 dest=router.toward(steps.at(-1).to);show=true;
 // Virtual finishes do not add a junction or a road to the routing graph.
 if(key==='yushan'){
  const e=steps.at(-1).edge,k=4199;
  selection.stop={edge:e,point:e.points[k],i:k,m:e.s[k],label:'阿里山遊樂區入口'};
 }else if((key==='ring'||reversed)&&index>=0&&new URLSearchParams(location.search).has('pin')){
  const first=steps[0],edge=first.edge;
  // The lap includes the part of the starting link behind the driver.
  if((first.reverse?edge.s.at(-1)-hit.m:hit.m)>1.2){
   steps.push({...first});
   selection.stop={...hit,label:'環島出發點'};
  }
 }
 if(selection.stop){
  const {point:[x,z,y],edge,label}=selection.stop;
  selection.goal={x,z,y,label,zone:edge.zone,id:'finish-'+key};
 }
 if(!compute(true)){clear();return false}update(0,true);return true;
}
function scheduled(hit){
 const {steps,idx,join}=selection;
 const at=steps.findIndex((s,i)=>i>=idx&&s.edge===hit.edge);
 if(at<0&&selection.began){
  const node=steps[idx].to;
  const back=router.from(hit,router.toward(node));if(!back)return null;
  return finish(back.legs,idx+1);
 }
 function finish(legs,start){
  for(let i=start;i<steps.length;i++){
   const a=steps[i],p=a.edge.points;
   legs.push({...a,points:!p?[]:a.reverse?p.slice().reverse():p})
  }
  const stop=selection.stop,last=legs.at(-1);
  if(stop&&last?.edge===stop.edge){
   const {i,point,m,edge}=stop;
   const full=last.reverse?edge.s.at(-1)-m:m;
   if(start===steps.length&&at===steps.length-1){
    last.points=last.reverse?[hit.point,...edge.points.slice(i+1,hit.i+1).reverse(),point]:[hit.point,...edge.points.slice(hit.i+1,i+1),point];
    last.length=max(0,last.reverse?hit.m-m:m-hit.m);
   }else{
    last.points=last.reverse?[...edge.points.slice(i+1).reverse(),point]:[...edge.points.slice(0,i+1),point];
    last.length=full;
   }
  }
  return {legs,length:legs.reduce((v,s)=>v+s.length,0)};
 }
 if(at<0){
  const base=router.from(hit,join);if(!base)return null;
  return finish(base.legs,0)
 }
 selection.idx=at;selection.began=true;
 const a=steps[at],p=hit.edge.points;
 const points=a.reverse?p.slice(0,hit.i+1).reverse():p.slice(hit.i+1);
 return finish([{...a,points:[hit.point,...points],length:a.reverse?hit.m:hit.edge.s.at(-1)-hit.m}],at+1);
}

 function clear(){
  selection=null;
  if(dest){state.tour=false;state.arrived=false}
  dest=null;state.roamGuided=false;finished=false;guide=fix=null;remaining=0;
  paint(null);next.hidden=true;
 }
 function compute(newDest=false){
  if(!dest)return false;
  const z=zone();
  let hit=router.locate(z,car);
  // At Guandu the two survey extents overlap. A transfer can land a few
  // metres before the intended outgoing edge. Project onto the ordered
  // leg only while we are at that seam, never steer back via the previous
  // city. Neither the vehicle position nor the road graph is modified.
  if((selection?.key==='ring'||selection?.key==='back')&&guide?.zone!==z&&guide?.crossing?.to===z){
   const leg=guide.exit;
   if(leg&&leg.edge.zone===z&&hit?.edge!==leg.edge){
    const e=leg.edge,point=leg.reverse?e.points.at(-1):e.points[0];
    if(hypot(point[0]-car.x,point[1]-car.z)<15)
     hit={edge:e,i:leg.reverse?e.points.length-2:0,m:leg.reverse?e.s.at(-1):0,point};
   }
  }
  const plan=hit&&(selection?scheduled(hit):router.from(hit,dest));
  if(!plan)return false;
  plan.ringPilot=selection?.key==='ring'||selection?.key==='back';
  guide=pathDriver(plan,z,car,game);
  if(newDest)initialLength=plan.length;
  remaining=plan.length;
  fix=guide?.nav.project();last=0;at=[car.x,car.z];
  if(guide?.crossing&&guide.crossing.m<1000)game.links?.preload(guide.crossing.to).catch(console.warn);
  return true;
 }
 function setTarget(id){
  const n=router.names.get(id);
  if(!n||graph.zones[n.zone].component!==graph.zones[zone()].component){
   controls.say('此區尚無連接道路，請從地圖切換地區');return false
  }
  game.links?.stop();clear();state.tour=false;state.arrived=false;state.roamGuided=true;
  dest=router.toward(id);show=true;
  if(!compute(true)){clear();return false}
  update(0,true);return true;
 }
 function path(){
  if(!guide||!dest||finished)return [];
  const legs=guide.plan.legs,idx=guide.marks.findLastIndex(r=>r.start<=fix.progress+.01);
  const a=guide.marks[max(0,idx)],out=legs.slice(legs.indexOf(a.leg));
  if(out.length){
   const end=guide.marks[idx+1]?.start??guide.crossing?.m??guide.nav.length;
   let k=fix.index+1;while(k<guide.s.length&&guide.s[k]<=end+.05)k++;
   out[0]={...a.leg,points:guide.points.slice(fix.index,k)};
  }
  return out;
 }
 function drive(e){
  if(!dest)return null;
  if(!guide||finished)return {gas:0,brake:0,turn:0,hand:true};
  // In a tight switchback a lane-offset rider can project onto the
  // outgoing segment while the bike still faces along the incoming one.
  // Only waive the reverse-heading stop when a neighbouring tangent
  // within one bike length plus lane width agrees with actual travel.
  const nearTurn=guide.plan.ringPilot&&fix.offset<4.1&&angle<-.36&&[-1,1].some(increment=>{
   const j=fix.index+increment,a=guide.points[j],b=guide.points[j+1];
   if(!a||!b||Math.min(Math.abs(guide.s[j]-fix.progress),Math.abs(guide.s[j+1]-fix.progress))>4.2)return false;
   return Math.cos(car.yaw-Math.atan2(b[0]-a[0],a[1]-b[1]))>.36
  });
  if(angle<-.36&&fix.offset<10&&!nearTurn){
   state.tour=false;controls.say('導航在後方，請在安全處迴轉再開啟自駕');
   return {gas:0,brake:1,turn:0,hand:false};
  }
  const u=guide.nav.drive(e);
  if(guide.crossing&&abs(guide.crossing.m-fix.progress)<16&&car.speed>6.7){
   u.gas=0;u.brake=max(u.brake,limit((car.speed-6.7)*.25,0,1));
  }
  return u;
 }
 function switchArea(z){
  if(!graph.zones[z]||zone()===z)return;
  clear();
  const button=document.querySelector('button[data-region="'+z+'"]');
  if(button)button.click();
 }
 function update(dt,force=false){
  if(state.choosing||state.loading)return;
  if(dest&&game.links?.active)clear();
  const free=!game.links?.active&&!state.tour;
  tick+=dt;
  if(!dest){
   if(free){next.hidden=true;state.arrived=false}
   return;
  }
  if(finished){paint(null);next.hidden=true;return}
  if((selection?.key==='ring'||selection?.key==='back')&&guide?.zone!==zone()&&guide?.crossing?.to===zone()&&!guide.exit){
   const goal=selection?.goal||router.names.get(dest.id);
   if(goal?.zone===zone()&&hypot(goal.x-car.x,goal.z-car.z)<12){
    finished=true;remaining=0;state.arrived=true;paint(null);next.hidden=true;
    controls.say('環島完成　·　'+goal.label);return;
   }
  }
  if(!guide||guide.zone!==zone()||hypot(car.x-at[0],car.z-at[1])>75){
   if(!compute()){clear();return}force=true;
  }
  at=[car.x,car.z];
  if(guide){
   fix=guide.nav.project();remaining=Math.max(0,guide.plan.length-fix.progress);
   const p=guide.points[fix.index],q=guide.points[fix.index+1];
   angle=Math.cos(car.yaw-Math.atan2(q[0]-p[0],p[1]-q[1]));
   last+=dt;
   if(guide.crossing){
    const j=guide.crossing,delta=j.m-fix.progress;
    if(delta<810&&!j.warmed){j.warmed=true;game.links?.preload(j.to).catch(console.warn)}
    if(delta<4&&angle>.20&&game.links?.crossing(j.id,j.to,guide.exit?.reverse,guide.exit?.edge.trail??0))return;
   }
   if(last>.75&&(fix.offset>max(6,p[3]*.56)||angle<-.72&&car.speed>2)){
    compute();force=true;
   }
  }
  if(!guide||remaining<1.1&&fix.offset<max(10,guide.points[fix.index][3]*.6)){
   const n=selection?.goal||router.names.get(dest.id);
   if(zone()===n.zone&&hypot(n.x-car.x,n.z-car.z)<12){
    finished=true;remaining=0;state.arrived=true;
    if(state.tour&&Math.abs(car.speed)<1)state.tour=false;
    controls.say('已抵達 '+n.label);paint(null);next.hidden=true;
   }
   return;
  }
  if(!force&&tick<.075)return;
  tick=0;
  paint(guide,fix,show);
  next.hidden=!show;
  if(show){
   const n=selection?.goal||router.names.get(dest.id);
   let text='⚑ '+n.label+(game.trial?.fullRoute?'':'　'+label(remaining));
   const upcoming=guide.marks.find(a=>a.start>fix.progress+2&&a.start<fix.progress+155);
   if(upcoming){
    const v=router.names.get(upcoming.leg.from);
    if(v)text=label(upcoming.start-fix.progress)+'　'+v.label;
   }
   if(guide.crossing&&guide.crossing.m-fix.progress<185){
    const a=guide.plan.legs.find(p=>p.portal);
    text=a.edge.name+'　→ '+graph.zones[guide.crossing.to].name;
   }
   if(angle<-.46)text='安全處迴轉　·　'+n.label;
   next.textContent=text;
  }
 }
 const api={graph,zone,path,itinerary,itineraryName:()=>selection?.label,clear,drive,update,switchArea,setTarget,goal:()=>selection?.goal,target:()=>selection?.goal?.id??dest?.id??null,
  guide:()=>show,setGuide:v=>{show=!!v;update(0,true)},distance:()=>remaining,
  progress:()=>initialLength?limit(1-remaining/initialLength,0,1):0,finished:()=>finished,
  inspect:()=>({zone:zone(),target:selection?.goal?.id??dest?.id,fix,angle,remaining,crossing:guide?.crossing?.id,active:guide?.plan.legs[0].edge.id})
 };
 game.roam=api;
 game.atlas=mountAtlas(game,api);
 const q=new URLSearchParams(location.search);if(q.has('plan')&&itinerary(q.get('plan'))&&q.has('tour'))state.tour=true;
 if(q.get('dest')&&setTarget(q.get('dest'))&&q.has('tour'))state.tour=true;
 document.title='自由探索 · '+graph.zones[zone()].name;
 return api;
}