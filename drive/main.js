import {pinStart} from './explore/pickRoad.js';
import {houseTour} from './garage/home.js';
import {updateNetworkFleet} from './garage/districtFleet.js';
import {entryMaterials} from './jinshan/entryMaterials.js';
import {palaceGuide,limitDrive} from './jinshan/palaceDrive.js';
import {cineSurvey,cineForest} from './jinshan/cineForest.js';
import {skyField} from './coast/skyField.js';
import {coastalCinema} from './coast/cineTrial.js';
import {cineLamps} from './coast/cineLamps.js';
import {cineVerges} from './coast/cineVerges.js';
import {graphics} from './edition.js';
import {navigation} from './navigation.js';
import {trialSpawn} from './ride/helmetTrial.js';
import {showroom} from './garage/showroom.js';
import {mobile} from './mobile.js';
import {detectRTX50} from './rtx50.js';
import {createHelmetTrial} from './ride/helmetTrial.js';
import {loadGroves} from './ride/trialGroves.js';
import {setup} from './controls.js';
import {film} from './film.js';
import * as T from './vendor/three.module.min.js';
import {loadGeo} from './geo.js';
import {makeCar} from './car.js';
import {makeWorld} from './roads.js';
import {makeClimate} from './climate.js';
import {uniforms,land,illumination} from './sky.js';

import {sr} from './dlss.js';
const query=new URLSearchParams(location.search);
// Both standalone desktop editions preload the cockpit and near-field assets.
// Only the original one-kilometre course locks the route and vehicle type.
const trial=document.documentElement.hasAttribute('data-helmet-trial');
const fullRoute=trial&&document.documentElement.hasAttribute('data-rtx-route');
if(trial){
 if(!fullRoute)query.set('trail','0');
 for(const [k,v] of Object.entries({vehicle:'super650',rtx:'1',v:'1',h:'8.5',w:'1'}))
  if(!query.has(k))query.set(k,v);
 const machines=['r18','x350','meteor350','super650','cb350','mt800','cb200x','benelli','gogoro'];
 if(fullRoute)machines.push('v960','e250','m5','phantom','revuelto','scania','fh16','actros','gt','ae86','gtr','porsche','tesla');
 if(!machines.includes(query.get('vehicle')))query.set('vehicle','super650');
}
import {load as loadIsland,roadGraph} from './island/region.js';
import {approachSurface} from './island/pavement.js';
import {registerLinks} from './explore/seams.js';
const island=document.documentElement.dataset.region==='island';
const graph=await roadGraph();
registerLinks(graph);
const danda=document.documentElement.dataset.region==='danda';
const taroko=document.documentElement.dataset.region==='taroko';
const taipei=document.documentElement.dataset.region==='tpe';
const coast=island||danda||taroko||taipei||document.documentElement.dataset.region==='coast';
const japan=document.documentElement.dataset.region==='miyagi',initial=island?'island':danda?'danda':taroko?'taroko':taipei?'tpe':coast?'coast':japan?'miyagi':'jinshan';
const loader=document.getElementById('loader');
const canvas=document.getElementById('world');
const r=new T.WebGLRenderer({canvas,powerPreference:mobile?'default':'high-performance',antialias:false});
const capability=graphics||detectRTX50(r,mobile);
r.shadowMap.enabled=!mobile;r.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.048,mobile?970:japan?9450:19500);
loader.hidden=false;
function stage(label){
 document.getElementById('stage').textContent=label;
 return new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
}
async function build(geo,background=false){
 if(geo.danda||geo.taroko||geo.island)geo.forestUltra=!mobile&&/RTX\s*5090/i.test(capability.model||'');
 const group=new T.Group();
 if(mobile&&!background)await stage('手機省電模式 · 建立道路');
 if(!geo.miyagi&&!geo.coast)land(group,geo,U);
 const world=geo.miyagi||geo.coast?geo.scenery.highway(group,geo,U):makeWorld(group,geo,U);
 if(mobile&&!background)await stage('手機省電模式 · 建立街區和沿線植被');
 const mountain=globalThis.cineKm&&geo.id==='jinshan';
 if(mountain)cineSurvey(geo);
 if(mountain&&globalThis.palaceStudy){
  const kit=(await import('./jinshan/streetAggregate.js')).prepareKit();
  (await import('./jinshan/valley.js')).valleyCrowns(group,geo,U);
  await kit;
 }
 const flora=geo.scenery.populate(group,geo,world,U);
 if(mobile&&!background)await stage('手機省電模式 · 準備車輛');
 const area={group,world,flora,geo};
 if(geo.island)await geo.warm(group,world,U);
 approachSurface(group,geo,graph,geo.id);
 if(mountain||globalThis.cineKm&&geo.id==='coast'){
  const verge=mountain?cineForest(group,geo,world,U):cineVerges(group,geo,world,U);
  const details=mountain?entryMaterials(group,geo,world,U):null;
  const street=mountain?null:cineLamps(group,geo);
  area.skyField=await skyField(geo);
  area.flora=(dt,cam,e,q)=>{flora(dt,cam,e,q);verge(dt,cam,e,q);details?.(dt,cam,e,q);street?.(dt,cam,e)};
 }
 return area;
}
const [first,U,groves]=await Promise.all([island?loadIsland():danda?import('./danda/region.js').then(m=>m.load()):taroko?import('./taroko/region.js').then(m=>m.load()):taipei?import('./coast/tpe.js').then(m=>m.load()):coast?import('./coast/region.js').then(m=>m.load()):japan?import('./miyagi/game/region.js').then(m=>m.load()):loadGeo(initial),uniforms(),trial&&!mobile?loadGroves():null]);
if(groves)first.groves=groves;
let area=await build(first);
const section=area.skyField?area:null;
globalThis.cineActive=!!section;
globalThis.cineMountain=!!section&&area.geo.id==='jinshan';
scene.add(area.group);
const climate=makeClimate(first.origin),e=climate.e;
const light=illumination(r,scene,U,trial?((x,z)=>area.geo.height(x,z)):null);
const car=makeCar(scene,cam,first,area.world.barriers);
car.selectVehicle(query.get('vehicle')||(coast?'cb200x':japan?'super650':'meteor350'));
if(fullRoute&&capability.allowed)await sr.connect();
const pass=film(r,scene,cam,area.world,car,U,first,capability);
const option=(key,max,def=0)=>query.has(key)&&Number.isInteger(+query.get(key))&&+query.get(key)>=0&&+query.get(key)<=max?+query.get(key):def;
const state={view:option('v',3),q:option('q',2,mobile?0:2),trace:option('trace',2,mobile?0:2),spawn:0,trail:option('trail',5,query.get('r')==='xiaoyoukeng'?3:0),route:initial,tour:query.has('tour'),arrived:false};
const study=null;
if(study){state.trail=0;query.delete('trip');query.delete('mirror');query.delete('m');if(+query.get('at')>=2000)query.delete('at')}
const guide=()=>study||area.geo.network?.paths[state.trail]||area.geo;
state.helmet=trial&&query.get('helmet')!=='0';
let previousQuality,notifyMode,shaderFailed=false;
function setRTX(enabled){
 const on=!!enabled&&capability.allowed;
 if(on&&!state.rtx){
  previousQuality=[state.q,state.trace];
  state.q=2;state.trace=2;
 }else if(!on&&state.rtx){
  [state.q,state.trace]=previousQuality;
 }
 state.rtx=on;
}
setRTX(query.get('rtx')==='1');
// If a driver refuses the extended shader, fall back on the next tick,
// outside the WebGL draw call, without resetting the route or selected vehicle.
r.debug.onShaderError=(gl,program,vs,fs)=>{
 console.error('Shader error',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));
 if(state.rtx)shaderFailed=true;
};
function reset(i=0){
 state.spawn=i;state.arrived=false;car.reset(guide().spawns[i]);
 if(danda)state.lake=!!guide().spawns[i].lake;
}
reset(option('s',guide().spawns.length-1,taipei?1:0));
function locateMetres(m){
 const g=guide();
 if(!g.stations||!Number.isFinite(m))return;
 if(m<=(g.gateStation||0)+.02){reset(0);return}
 let i=g.stations.findIndex(s=>s>=m);
 if(i<0)i=g.route.length-1;
 const [x,y,z]=g.route[i],a=g.route[Math.max(i-1,0)],b=g.route[Math.min(i+1,g.route.length-1)];
 const yaw=Math.atan2(b[0]-a[0],a[2]-b[2]),d=i>g.route.length-48?0:Math.min(1.8,g.widths[i]*.20);
 car.reset({x:x+d*Math.cos(yaw),z:z+d*Math.sin(yaw),y,yaw});
 state.spawn=g.spawns.findLastIndex(a=>a.index<=i);state.arrived=false;
}
if(query.has('m'))locateMetres(+query.get('m'));
if(!trial&&query.has('at')){
 const m=Number(query.get('at')),nav=navigation(guide(),car);
 if(m>0&&m<nav.length){
  car.reset(trialSpawn(guide(),nav.s,m));
  state.spawn=Math.max(0,guide().spawns.findLastIndex(s=>nav.s[s.index]<=m));
 }
}
if(!query.has('h')){climate.hour(10);climate.play(1)}
else climate.hour(Math.max(0,Math.min(24,+query.get('h')||0)));
if([1,60,600,1800].includes(Number(query.get('play'))))climate.play(Number(query.get('play')));
if(query.has('w'))climate.mode(option('w',7),true);
function resize(){
 const viewport=mobile?window.visualViewport:null;
 const w=Math.round(viewport?.width||innerWidth),h=Math.round(viewport?.height||innerHeight);
 if(!w||!h)return;
 if(mobile){
  document.documentElement.style.setProperty('--game-w',w+'px');
  document.documentElement.style.setProperty('--game-h',h+'px');
 }
 state.redraw=true;
 cam.aspect=w/h;cam.updateProjectionMatrix();
 if(!pass.resize(state.q,w,h,state.rtx)&&state.rtx){
  setRTX(false);pass.resize(state.q,w,h);
  notifyMode?.();
 }
}
addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
if(mobile){
 addEventListener('pageshow',resize);
 addEventListener('orientationchange',()=>{requestAnimationFrame(resize);setTimeout(resize,320)});
}
resize();
const stats={fps:0},game={geo:guide(),climate,car,cam,state,stats,reset,r,scene,U,step,
 get capability(){return {...capability}},
 toggleRTX(){setRTX(!state.rtx);resize();}};
if((coast||japan)&&query.has('m')&&!query.has('at'))car.reset(trialSpawn(first,first.stations,Math.max(0,Math.min(+query.get('m')||0,first.stations.at(-1)-.1))));
if((!trial||fullRoute)&&!query.has('at')&&query.has('pin'))pinStart(graph,query,guide(),car,state);
if(area.world.prime)await area.world.prime(car.x,car.z,state.q);
if(trial)game.trial=createHelmetTrial(game,fullRoute);
const controls=setup(game,resize);game.controls=controls;game.getArea=()=>area;
sr.mount(game);
if(!study&&!japan){
 const {connect}=await import('./coast/connect.js');
 const stands=new Map([[coast?'coast':'taiwan',groves]]);
 async function prepare(key){
  const g=key==='island'?await loadIsland():key==='taroko'||key==='danda'?await (await import('./'+key+'/region.js')).load():key==='taiwan'?await loadGeo('jinshan'):await (await (key==='tpe'?import('./coast/tpe.js'):import('./coast/region.js'))).load();
  if(trial&&!mobile&&key!=='island'){
   const kind=key==='taiwan'?'taiwan':'coast';
   if(!stands.has(kind))stands.set(kind,await loadGroves(kind));
   g.groves=stands.get(kind);
  }
  if(key==='danda'&&!game.lakeWalk)game.lakeWalk=(await import('./danda/qicaiWalk.js')).welcome(game,new URLSearchParams());
  return build(g,true);
 }
 function activate(target,key){
  if(area!==target){
   scene.remove(area.group);area=target;scene.add(area.group);
   car.setRoads(area.geo,area.world.barriers);pass.setWorld(area.world,area.geo);
   climate.locate(area.geo.origin);e.bore=0;e.sunCover=0;
  }
  state.route=area.geo.id;state.spawn=0;
  globalThis.cineActive=!!area.skyField;
  globalThis.cineMountain=globalThis.cineActive&&area.geo.id==='jinshan';
  if(globalThis.cineActive){if(game.cine)game.cine.bind(area);else game.cine=coastalCinema(game,area)}
  if(!globalThis.cineActive){e.coastSky=e.coastDirect=1}
  game.geo.hideRuins?.();game.geo=guide(); state.lake=false;state.gorge=false;
  if(key==='taroko')game.vistas=area.vistas??=game.geo.setupVistas(game,controls);else game.vistas=null;
 }
 game.links=connect(game,controls,prepare,activate,area,query);
}
for (const b of document.querySelectorAll('[data-region] button[data-region]')){
 b.setAttribute('aria-pressed',String(b.dataset.region===document.documentElement.dataset.region));
 b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true')return;
  game.roam?.clear();
  if(game.links&&b.dataset.region!=='miyagi'){game.links.visit(b.dataset.region);return}
  const url=new URL(location.href),p=url.searchParams;
  p.delete('trip');
  for(const k of ['s','m','at','pin','pos','pick','flip','plan','dir','look','dest','soil','lake','walk','side','gorge','trail','r','mirror','clean','tour','garage'])p.delete(k);
  p.set('area',b.dataset.region);
  p.set('vehicle',state.choosing?state.inspect:car.vehicle);
  p.set('v',state.view);
  if(state.choosing)p.set('garage','1');
  loader.querySelector('strong').textContent=({island:'台灣環島山線',danda:'丹大林道',taroko:'花蓮 → 天祥',tpe:'故宮 → 關渡',coast:'淡水 → 頭城',miyagi:'志津川 → 釣石神社',taiwan:'故宮 → 金山老街'})[b.dataset.region];
  document.getElementById('stage').textContent='切換路線中';
  loader.hidden=false;location.assign(url.href);
 };
}
game.trial?.mount();
if(island&&!query.has('pin')&&query.get('dir')==='west'&&(first.current?.id?.startsWith('is-n18_')||query.get('plan')==='ring'||['is-cross8_4591_7879','is-cross8_4237_4591','is-hehuan_0_14','is-cross8_2632_4237','is-dayuling_0_1'].includes(first.current?.id))){
 const i=Math.max(0,first.stations.findIndex(n=>n>+query.get('at'))-1),d=first.laneOffset(i);
 car.reset({x:car.x-2*d*Math.cos(car.yaw),y:car.y,z:car.z-2*d*Math.sin(car.yaw),yaw:car.yaw+Math.PI});state.reversed=true;
}
game.house=houseTour(game);
if(section)game.cine=coastalCinema(game,section);
const finishStudy=null;
await (await import('./explore/roam.js')).freeRoam(game);
if(danda&&query.has('lake')&&!state.tour)state.lake=option('lake',2);
if(taroko)game.vistas=area.vistas=game.geo.setupVistas(game,controls);
if(danda)game.lakeWalk=(await import('./danda/qicaiWalk.js')).welcome(game,query);
notifyMode=controls.syncRTX;
game.passView=(await import('./island/summit.js')).viewpoint(game);
let studio,firstRide=mobile;
if(!['trip','vehicle','v','q','trace','trail','r','tour','s','m','at','h','w','clean'].some(key=>query.has(key))||query.has('garage')||(query.size===1&&query.has('rtx')))game.openGarage();
if(query.has('clean'))document.getElementById('hud').hidden=true;
let last=performance.now(),start=last,frames=0;
function step(dt){
 climate.update(dt);
 if(game.lakeWalk?.tick(dt))return;
 let input=game.input||controls.drive();

 game.vistas?.before(input);
 if(area.geo.danda&&state.lake&&(state.tour||input.gas>.18))state.lake=false;
 car.update(state.choosing||state.lake||state.gorge?0:dt,input,e,state.view,state.helmet&&state.rtx);
 game.trial?.turnHead(dt);
 U.bike.value=+car.bike;
 U.carPos.value.set(car.x,car.y,car.z);U.carDir.value.set(Math.sin(car.yaw),0,-Math.cos(car.yaw));U.brakeOn.value=+!!(input.brake||input.hand);
 area.world.enclosure?.(car,e);
 area.geo.follow?.(game);
 // At a bridge or a grade break, sample tyre contact against the new deck.
 if(area.geo.island&&car.trailer?.home&&car.trailer.attached)car.trailer.pose();
 controls.update(dt,input);
 game.roam?.update(dt);
 if(globalThis.cineActive)game.cine?.step(dt);finishStudy?.();
 if(area.geo.danda)area.geo.observeLake(game,input);
 game.lakeWalk?.drive();
 game.vistas?.after();game.passView?.step();
}
function frame(t){
 if(window.driveStopped)return;
 if(shaderFailed){
  shaderFailed=false;capability.allowed=false;capability.reason='4K 著色器無法啟動，已恢復一般模式。';
  sr.suspend();setRTX(false);resize();notifyMode?.(true);
 }
 const dt=Math.min(.1,Math.max(.001,(t-last)*.001));last=t;
 if(firstRide&&!state.choosing){
  firstRide=false;loader.hidden=false;state.loading=true;
  stage('手機省電模式 · 準備道路畫面').then(()=>{
   state.loading=false;last=performance.now();requestAnimationFrame(frame);
  });
  return;
 }
 if(!state.loading){
  if(!game.house.active)controls.pollPad();
  if(state.choosing){
   game.house.update();
   sr.suspend();
   studio??=showroom(r,car);
   studio(state,document.getElementById('bikeStage').getBoundingClientRect());
  }else if(!state.atEnd&&!game.trial?.finished){
  if(!game.house.step(dt))step(dt);
  game.house.update();
  area.world.update(cam,e);area.flora(dt,cam,e,state.q);updateNetworkFleet(area.group,cam);light(dt,cam,e,state.q,state.walking?cam.position:car);
  if(!sr.pending)pass.render(e,state,stats);
  }
  if(!sr.width&&++frames&&t-start>750){stats.fps=Math.round(frames*1000/(t-start));start=t;frames=0}
  if(!window.game)window.game=game;
  if(!loader.hidden&&!window.driveStopped)loader.hidden=true;
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
