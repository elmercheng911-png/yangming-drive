import {navigation} from '../navigation.js';
import {guidance} from './chart.js';

// Road coordinates at the common approaches. Don't move the bike or reset
// its suspension when changing the active terrain around it.
const {cos,sin,hypot,abs,min,max}=Math;
const routes={island:'台灣環島山線',danda:'丹大林道',taroko:'花蓮・太魯閣',taiwan:'陽明山',coast:'北濱公路',tpe:'士林・關渡'};
import {seams,transform,approach,gate,findGate} from '../explore/seams.js';
export {transform};
const {turn,fork,guandu:zero}=seams;
function at(car,p,local){return hypot(car.x-(local?p.x:p.X),car.z-(local?p.z:p.Z))}
function facing(car,yaw){return cos(car.yaw-yaw)}
const names={east:'故宮 → 金山 → 頭城',loop:'故宮 → 關渡 → 金山 → 故宮',west:'故宮 → 金山 → 淡水',climb:'淡水 → 金山 → 故宮',direct:'故宮 → 關渡 → 頭城'};
const id=g=>g.island||g.taroko||g.danda?g.id:g.tpe?'tpe':g.coast?'coast':'taiwan';
export function connect(game,controls,prepare,activate,first,query){
 const {car,state}=game;
 let zone=id(first.geo),busy=false,hold=0,curve=null,back=null,backSource=null;
 let trip=names[query.get('trip')]?query.get('trip'):'';
 if(trip)state.tour=true;
 const byId=s=>document.getElementById(s);
 const buttons=[...document.querySelectorAll('[data-region] button[data-region]')];
 const actions=[...document.querySelectorAll('[data-trip]')];
 const ready=new Map([[zone,Promise.resolve(first)]]),built=new Map([[zone,first]]);
 function load(key){
  if(!ready.has(key))ready.set(key,prepare(key).then(a=>{built.set(key,a);return a}).catch(err=>{ready.delete(key);throw err}));
  return ready.get(key);
 }
 // Preload the native ground before the first visible frame at Shihpai.
 // An already-built island scene may still contain terrain from Yilan.
 let beforePass=null,cityGround=null;
 function stageChengde(){
  const q=state.q,p=seams['seam-chengde'];
  if(cityGround?.q===q)return cityGround.task;
  const item={q};
  item.task=load('island').then(async area=>{
   const prime=area.world.prime;
   if(prime&&!prime.readyAt?.(p.X,p.Z,q))await prime(p.X,p.Z,q);
   return area
  }).finally(()=>{if(cityGround===item)cityGround=null});
  cityGround=item;
  return item.task
 }
 function stagePass(key){
  const p=seams['seam-tianxiang'];
  if(key!=='island'||zone!=='taroko'||!p||
    (at(car,p,true)>1550&&game.roam?.target()!=='is-wuling'))return load(key);
  if(beforePass?.q===state.q)return beforePass.task;
  const q=state.q,task=load(key).then(async target=>{
   const prime=target.world.prime;
   if(prime&&!prime.readyAt?.(p.X,p.Z,q))await prime(p.X,p.Z,q,true);
   return target;
  }).catch(err=>{beforePass=null;throw err});
  beforePass={task,q};return task;
 }
 function warm(key){
  if(zone==='taroko'&&key==='island'){stagePass(key).catch(console.warn);return}
  if(zone==='tpe'&&key==='island'&&seams['seam-chengde']&&at(car,seams['seam-chengde'],true)<530){
   const p=seams['seam-chengde'];
   if(!cityGround&&!built.get(key)?.world.prime?.readyAt?.(p.X,p.Z,state.q))stageChengde().catch(console.warn);
   return
  }
  if(!ready.has(key))load(key).catch(()=>{})
 }
 function refresh(){
  document.documentElement.dataset.region=zone;
  document.documentElement.dataset.journey=trip;
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.region===zone));
  for(const b of actions)b.setAttribute('aria-pressed',String(b.dataset.trip===trip));
  byId('rideNetwork').textContent=trip?names[trip]:'台灣公路網　·　藍線可轉入，黃線為導引路段';
  byId('route').classList.add('taiwanMap');
  byId('route').querySelector('p').innerHTML='© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · <a href="./coast/sources.txt" target="_blank" rel="noopener">北濱與士林資料</a> · <a href="./jinshan/sources.txt" target="_blank" rel="noopener">陽明山資料</a>';
  if(trip){
   byId('routeTitle').textContent=names[trip];
   byId('itinerary').textContent='台灣公路網　／　目前路段　'+routes[zone];
  }
  byId('place').querySelector('.kicker').innerHTML='<i></i> TAIWAN <small>'+routes[zone]+'</small>';
 }
 function stop(){
  const active=!!trip;
  trip='';curve=null;back=null;state.reversed=false;
  if(active)controls.bindRoute();
  refresh();
 }
 function resume(g){
  const pts=g.route.slice(g.gateStation?g.spawns[0].index:0).reverse(),w=g.widths.slice(g.gateStation?g.spawns[0].index:0).reverse();
  backSource=g;back=navigation({route:pts,widths:w,jinshan:true,coast:g.coast,
   mileage:g.coast?g.mileage.slice().reverse():null,laneOffset:i=>g.laneOffset(g.route.length-1-i)},car);
 }
 async function change(key,portal=null,reverse=false,trail=0,then=null){
  if(busy)return;
  const moving=!!portal;
  busy=true;state.loading=true;
  const frozen=byId('loader');
  if(!built.has(key)){
   byId('stage').textContent='準備銜接路段';
   frozen.querySelector('strong').textContent=routes[key];
   frozen.hidden=false;
  }
  try{
   const target=built.get(key)||await load(key);
   const coordinate=moving?q=>transform(q,portal,key===portal.from):null;
   if(target.geo.island&&coordinate){
    const pos=coordinate(car),at=target.geo.near(pos.x,pos.z,35,car.y);
    if(at)target.geo.pick(at.road);target.geo.deck=car.y;
    if(target.world.prime){
     if(portal.id==='seam-chengde'){
      if(!target.world.prime.readyAt?.(pos.x,pos.z,state.q))await stageChengde()
     }else if(portal.id==='seam-tianxiang'||portal.name==='seam-tianxiang'){
      const prime=target.world.prime;
      if(!prime.readyAt?.(pos.x,pos.z,state.q)){
       if(beforePass)await beforePass.task;
       if(!prime.readyAt?.(pos.x,pos.z,state.q))await prime(pos.x,pos.z,state.q,true)
      }
      beforePass=null
     }else target.world.prime(pos.x,pos.z,state.q).catch(console.warn);
    }
   }
   const inspecting=state.choosing;
   state.reversed=reverse;back=null;
   zone=key;state.trail=trail;state.arrived=false;
   activate(target,key);
   if(coordinate){
    car.transferRoads(coordinate);
    game.U?.carPos?.value.set(car.x,car.y,car.z);
    game.U?.carDir?.value.set(sin(car.yaw),0,-cos(car.yaw));
   }else{
    state.tour=false;game.reset(key==='tpe'?1:0);
   }
   if(reverse&&!state.roamGuided)resume(game.geo);
   hold=moving?.72:0;
   controls.bindRoute();refresh();
   const url=new URL(location.href);
   for(const k of ['at','s','m','trial','look','tour','trail','trip','garage'])url.searchParams.delete(k);
   url.searchParams.set('area',key);
   url.searchParams.set('vehicle',inspecting?state.inspect:car.vehicle);
   if(inspecting)url.searchParams.set('garage','1');
   if(trail)url.searchParams.set('trail',trail);
   history.replaceState(null,'',url.href);
   if(!inspecting)controls.show(moving||then?null:'route');
   state.redraw=true;
   if(moving)controls.say('接上'+routes[key]+'　·　'+(trip?names[trip]:reverse?'往故宮方向':'自由騎乘'));
   then?.();
  }catch(err){
   state.tour=false;stop();controls.say('連接道路載入失敗，請再試一次');console.error(err);
  }finally{
   state.loading=false;busy=false;frozen.hidden=true;
  }
 }
 function preload(key){
  return routes[key]&&typeof routes[key]==='string'?stagePass(key):Promise.reject(Error('未知路區 '+key));
 }
 function crossing(name,key,reverse,trail){
  if(busy||state.loading||state.choosing||hold)return false;
  const p=seams[name];
  if(!p||typeof p!=='object')return false;
  const hit=gate(zone,car,p,true);
  if(!hit||hit.to!==key)return false;
  change(key,p,reverse??hit.reverse,trail??hit.trail);
  return true;
 }
 function visit(key){if(busy||zone===key)return;stop();change(key)}
 function go(mode){
  if(busy)return;
  stop();trip=mode;
  const start=mode==='climb'?'coast':'taiwan';
  change(start,null,false,0,()=>{state.tour=true;controls.say(names[mode]+'　·　自動駕駛')});
 }
 for(const b of actions)b.onclick=()=>go(b.dataset.trip);
 function bridge(s){
  const path=guidance[s],out=s.startsWith('mountain');
  const proxy={get x(){return zone==='taiwan'?transform(car,turn,false).x:car.x},
   get z(){return zone==='taiwan'?transform(car,turn,false).z:car.z},
   get yaw(){return car.yaw+(zone==='taiwan'?turn.angle:0)},
   get speed(){return car.speed},get wheelbase(){return car.wheelbase},get steerLimit(){return car.steerLimit}};
  const nav=navigation({route:path,widths:path.map(()=>11),jinshan:true,coast:true,
   mileage:path.map(()=>0),laneOffset:()=>0},proxy);
  curve={nav,switched:false,exit:out?'coast':'taiwan',rev:s!=='mountainHead',cut:out?30:s==='westMountain'?85:89};
 }
 function drive(e){
  if(curve)return curve.nav.drive(e);
  if(state.reversed){
   if(!back||game.geo!==backSource)resume(game.geo);
   return back.drive(e);
  }
 }
 function step(dt,nav,menu){
  if(busy||menu||state.loading||state.choosing)return;
  hold=max(0,hold-dt);
  if(zone==='taroko'&&seams['seam-tianxiang']&&at(car,seams['seam-tianxiang'],true)<1480&&beforePass?.q!==state.q)warm('island');
  const g=game.geo,local=zone==='taiwan',city=zone==='tpe';
  const {progress:m,index:i,remaining:left,offset}=nav.project();
  if(!state.tour&&trip){trip='';curve=null;back=null;controls.bindRoute();refresh()}
  const viaCity=trip==='direct'||trip==='loop';
  if(!state.tour||state.roamGuided)approach(zone,car,warm);
  else if(local){
   if((trip==='east'||trip==='west')&&at(car,turn,true)<810)warm('coast');
   if(viaCity&&at(car,fork,true)<480)warm('tpe');
  }else if(city){
   if(left<750)warm('coast');
  }else if((trip==='loop'||trip==='climb')&&abs(m-41349)<610)warm('taiwan');
  if(curve){
   const p=curve.nav.project();
   if(!curve.switched&&p.index>=curve.cut){
    curve.switched=true;change(curve.exit,turn,curve.rev);return;
   }
   if(p.remaining<23)curve=null;
   return;
  }
  if(hold)return;
  if(state.tour&&!state.roamGuided&&city&&i>=g.joint+12&&offset<10.3&&facing(car,-.397)>.52){
   change('coast',zero);return;
  }
  if(state.tour&&!state.roamGuided){
   if(local&&!state.reversed&&viaCity&&i>=730&&i<=740&&g.trail===0){
    change('tpe',fork);return;
   }
   if(local&&!state.reversed&&(trip==='east'||trip==='west')&&at(car,turn,true)<114){
    bridge(trip==='east'?'mountainHead':'mountainWest');
   }else if(zone==='coast'&&(trip==='loop'||trip==='climb')&&abs(m-41348.6)<114&&!state.reversed){
    bridge('westMountain');
   }
   return;
  }
  const hit=state.roamGuided&&state.tour?null:findGate(zone,car);
  if(hit){change(hit.to,hit.p,hit.reverse,hit.trail);return}
  if(car.speed<.24)return;
  if(state.reversed&&offset<6){
   const p=g.route[i],q=g.route[i+1];
   if(facing(car,Math.atan2(q[0]-p[0],p[2]-q[2]))>.64)state.reversed=false;
  }
 }
 refresh();
 function distance(fix){
  const coastKm=135515.91,junction=41348.60,summit=31517.2,link=11017.28;
  const m=fix.progress;
  if(curve){
   const p=curve.nav.project();
   return p.remaining-120+(curve.exit==='taiwan'?summit:curve.rev?junction:coastKm-junction);
  }
  if(!trip||state.reversed)return state.reversed?max(0,m):fix.remaining;
  if(trip==='east'||trip==='west'){
   if(zone==='taiwan')return max(0,summit-m)+(trip==='east'?coastKm-junction:junction);
   return fix.remaining;
  }
  const later=trip==='direct'?coastKm:junction+summit;
  if(zone==='taiwan')return max(0,link-m-109.97)+later;
  if(zone==='tpe')return max(0,link-m)+later;
  return max(0,later-m);
 }
 return {step,visit,drive,stop,distance,seams,preload,crossing,get zone(){return zone},get active(){return trip},get bridging(){return !!curve}};
}