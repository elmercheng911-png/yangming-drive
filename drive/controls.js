import {colourStudio} from './garage/tractorPaint.js';
import {setupGamepads} from './ride/gamepad.js';
import {padLook} from './ride/padLook.js';
import {riderMenu} from './ride/riderMenu.js';
import {switchEdition} from './edition.js';
import {modes} from './climate.js';
import {mobile} from './mobile.js';
import {setupDisplay} from './display.js';
import {navigation} from './navigation.js';
import {audio} from './exhaust.js';
import {map as islandMap} from './island/region.js';
import {mapping} from './map.js';
const $=id=>document.getElementById(id);
const glyphs={
 snow:'M12 2V22M2.9 6.7L21.1 17.3M2.9 17.3L21.1 6.7M9 4L12 7L15 4M9 20L12 17L15 20M3 10L7.5 9.4L6 5M21 14L16.5 14.6L18 19M6 19L7.5 14.6L3 14M18 5L16.5 9.4L21 10',
 car:'M3 12L5 7Q5 6 7 6H17Q19 6 19 7L21 12M2 12H22V18H2ZM5 18V20M19 18V20M5 15H7M17 15H19M2 10H4M20 10H22',
 bike:'M8 16A3.5 3.5 0 1 1 1 16A3.5 3.5 0 1 1 8 16M23 16A3.5 3.5 0 1 1 16 16A3.5 3.5 0 1 1 23 16M4.5 16L10 9H16L19.5 16M17 11L11 16H5M11 16L7 9H4M16 9L14 5H11',
 check:'M4 13L9 18L20 6',sound:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18',
 expand:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 shrink:'M9 3V9H3M21 9H15V3M15 21V15H21M3 15H9V21',
 live:'M12 9a3 3 0 1 0 .01 0M6.5 6.5Q2 12 6.5 17.5M17.5 6.5Q22 12 17.5 17.5M3.5 3.5Q-3 12 3.5 20.5M20.5 3.5Q27 12 20.5 20.5',
 camera:'M3 6.8H7L9 4H15L17 6.8H21Q22 6.8 22 8V19Q22 20 21 20H3Q2 20 2 19V8Q2 6.8 3 6.8 M16 13A4 4 0 1 0 8 13A4 4 0 1 0 16 13',
 settings:'M3 6H13M18 6H21M3 12H6M11 12H21M3 18H14M19 18H21M13 6a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0 M6 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M14 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0',
 light:'M12 5Q7 12 12 19Q22 19 22 12Q22 5 12 5M2 7L7 6M2 11L6 10M2 15L6 14M2 19L7 18',
 flag:'M5 22V3C11 0 14 7 20 3V14C14 18 11 11 5 14',
 now:'M5 8a8.4 8.4 0 1 1 -.8 6M5 3V8H.7M12 8V12L15 14',clock:'M21 12a9 9 0 1 1 -18 0a9 9 0 1 1 18 0M12 7V12L15 14',
 up:'M5 15L12 8L19 15',down:'M5 9L12 16L19 9',x:'M5 5L19 19M5 19L19 5',
 play:'M7 4L20 12L7 20Z',pause:'M8 5V19M16 5V19',reset:'M3 10A9 9 0 1 1 5 18M3 4V10H9',
 sun:'M17 12a5 5 0 1 1 -10 0a5 5 0 1 1 10 0M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
 moon:'M21 15A9 9 0 0 1 9 3A9 9 0 1 0 21 15Z',
 cloud:'M6 16A4 4 0 0 1 6 8A6.4 6.4 0 0 1 18 9A3.5 3.5 0 0 1 18 16Z',
 fog:'M4 6H21M2 10H16M6 14H22M3 18H18'
};
glyphs.rain=glyphs.cloud+'M7 19L6 22M12 19L11 22M17 19L16 22';
glyphs.afterRain='M4 18H15A4 4 0 0 0 15 10H14A5 5 0 0 0 5 11Q0 12 4 18M14 5A4 4 0 0 1 20 10M11 2L12 3M20 2L19 4M22 7H23M7 20L6 22M13 20L12 22';
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[k]+'"/></svg>';
const clamp=(x,low=0,high=1)=>Math.min(high,Math.max(low,x)),pad=n=>String(n).padStart(2,'0');
const carViews=['追車','駕駛座','引擎蓋','空拍機'],bikeViews=['追車','騎士座','前方','空拍機'];

// On iOS cancel the native touch sequence on the driving surfaces themselves.
// Pointer capture alone does not suppress Safari's double-tap or pinch actions.
// Keep clicks, range input and scrolling in the other HUD panels native.
function drivingSurfaces(enabled){
 const nativeTouch='ontouchstart' in window,owners=new Map();
 const cancel=e=>{if(e.cancelable)e.preventDefault()};
 const nonPassive={passive:false};
 for(const el of [$('touch'),$('world')]){
  for(const name of ['dblclick','contextmenu','gesturestart','gesturechange','gestureend'])
   el.addEventListener(name,cancel,nonPassive);
 }
 function down(control,id,p){
  if(!enabled()||owners.has(id))return;
  owners.set(id,control);
  control.held.set(id,p);
  if(control.held.size===1)control.start(p);
 }
 function move(id,p){
  const control=owners.get(id);
  if(!control)return;
  control.held.set(id,p);
  if(control.held.keys().next().value===id)control.move(p);
 }
 function up(id){
  const control=owners.get(id);
  if(!control)return;
  owners.delete(id);
  const first=control.held.keys().next().value===id;
  control.held.delete(id);
  // If two fingers held the same pedal it stays engaged until both lift.
  if(!control.held.size)control.end();
  else if(first)control.start(control.held.values().next().value);
 }
 // Release outside the element even if a browser rejected pointer capture.
 addEventListener('pointermove',e=>move(e.pointerId,e),true);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])
  addEventListener(name,e=>up(e.pointerId),true);
 function bind(el,start,movePoint,end){
  const control={start,move:movePoint,end,held:new Map()};
  el.addEventListener('pointerdown',e=>{
   // Safari emits both event families for the same finger.
   if((nativeTouch&&e.pointerType==='touch')||e.button!==0||!enabled())return;
   cancel(e);
   down(control,e.pointerId,e);
   try{el.setPointerCapture(e.pointerId)}catch{}
  });
  function touch(e){
   cancel(e);
   // Some WebKit versions expose an array-like TouchList without an iterator.
   const changed=e.changedTouches;
   if(e.type==='touchcancel'&&!changed.length){
    for(const id of control.held.keys())if(typeof id==='string')up(id);
   }
   for(let i=0;i<changed.length;i++){
    const point=changed[i];
    const id='t'+point.identifier;
    if(e.type==='touchstart'){
     if(el.contains(point.target))down(control,id,point);
    }else if(e.type==='touchmove')move(id,point);
    else up(id);
   }
  }
  for(const name of ['touchstart','touchmove','touchend','touchcancel'])
   el.addEventListener(name,touch,nonPassive);
 }
 function clear(){
  for(const control of new Set(owners.values())){
   control.held.clear();
   control.end();
  }
  owners.clear();
 }
 return {bind,clear};
}

import {rescuePosition,trailHUD} from './danda/fall.js';
export function setup(game,resize){
 const {car,climate,state,cam,stats}=game,e=climate.e;
 const sound=game.sound=audio();
 let views=carViews;
 let geo,draw,nav,goal;
 let hud=$('hud'),panel='',lastUpdate=-10,elapsed=0,lastMap=-10,showFPS=false,touch=mobile,noise=false,toastTimer,menu=false;
 let wheel=0,buttons={},keys={},drag=null,orbit=0,elevation=0;
 const surfaces=drivingSurfaces(()=>!menu&&!state.loading&&!document.hidden);
 const look=padLook(game,$('padLookMode'));
 const truckStudio=colourStudio(car,state);
 function centerCamera(){car.dashFocus=false;drag=null;orbit=elevation=0;look.reset()}
 function clearInput(){keys={};surfaces.clear();centerCamera()}
 $('world').addEventListener('pointerdown',look.reset);
 let tractionPrompt=null,guard=false;
 function setTouchMode(on){
  surfaces.clear();
  touch=on;
  car.fixedFov=on;
  document.body.classList.toggle('touch',on);
 }
 setTouchMode(touch);
 document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
 const dist=p=>Math.hypot(p[0]-car.x,p[2]-car.z);
 const metres=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m';
 function closest(pts){
  let j=0,m=Infinity;
  for(let i=0;i<pts.length;i++){let d=dist(pts[i]);if(d<m){m=d;j=i}}
  return [j,m];
 }
 function nearest(){
  let p,dis=Infinity;
  for(let r of geo.roads){
   let [j,d]=closest(r.points);if(d<dis){p={r,j,d};dis=d}
  }
  return p;
 }
 function say(text){$('toast').hidden=false;$('toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2400)}
 function recover(){
  centerCamera();
  if(game.trial?.fullRoute)game.trial.release();
  if(car.trailIncident){
   // Preserve the held key/pedal until release, including keyboard repeat.
   state.arrived=state.tour=false;
   car.reset(rescuePosition(geo,nav.project().index,e.wet,car));
   tractionPrompt?.(menu);guard=true;
   say('已返回穩定路面，鬆開油門再起步');return;
  }
  if(geo.jinshan){
   const i=nav.project().index,[x,y,z]=geo.route[i],b=geo.route[i+1];
   const yaw=Math.atan2(b[0]-x,z-b[2]),off=geo.coast?geo.laneOffset(i):geo.miyagi?geo.lane(geo.widths[i]):clamp((geo.widths[i]-5)*.47,.42,1.67);
   state.tour=false;car.reset({x:x+Math.cos(yaw)*off,y,z:z+Math.sin(yaw)*off,yaw});say('已返回道路');return;
  }
  const {r,j}=nearest(),[x,y,z]=r.points[j],a=r.points[Math.max(j-1,0)],b=r.points[Math.min(j+1,r.points.length-1)];
  let yaw=Math.atan2(b[0]-a[0],a[2]-b[2]);
  if(!r.oneway&&Math.cos(yaw-car.yaw)<0)yaw+=Math.PI;
  let off=r.kind==='primary'?1.55:0;
  state.tour=false;car.reset({x:x+Math.cos(yaw)*off,y,z:z+Math.sin(yaw)*off,yaw});say('已返回道路')
 }
 const point=(k,r)=>[100-Math.sin((k-.5)*4.2)*-r,104-Math.cos((k-.5)*4.2)*r];
 function arc(t){return 'M'+point(0,91)+'A91 91 0 '+(t*4.2>Math.PI?1:0)+' 1 '+point(t,91)}
 $('ticks').innerHTML='<path opacity=".5" d="'+arc(1)+'"/>'+Array.from({length:49},(_,i)=>'<path opacity="'+(i%4?.56:1)+'" d="M'+point(i/48,85)+'L'+point(i/48,i%4?81:75)+'"/>').join('');
 const clockParent=$('ctrl'),bar=clockParent.querySelector('.bar');
 function open(id){
  riders.close();
  if(game.trial&&!game.trial.fullRoute&&id==='route')return;
  if(id&&game.trial?.fullRoute)hud.hidden=false;
  if(state.choosing&&id!=='garage')truckStudio.close();
  panel=id||'';menu=!!id;state.choosing=id==='garage';
  tractionPrompt?.(menu);
  hud.classList.toggle('showroom',state.choosing);
  if(state.choosing){hud.hidden=false;syncVehicle();state.container=car.trailer?.kind||state.container||'cargo';state.freight=car.trailer?.attached??(new URLSearchParams(location.search).get('trailer')!=='0');showMachine(car.vehicle);state.redraw=true}
  else state.redraw=false;
  if(menu)clearInput();
  $('panels').hidden=!menu;
  document.querySelectorAll('aside').forEach(a=>a.hidden=a.id!==panel);
  if(id==='route'){
   if(game.trial?.fullRoute)game.trial.release();
   draw(true,nav.project().index);
  }
  if(menu)$(id).scrollTop=0;
  if(state.choosing)$('vehicles').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  if(id==='weather')$('mobileTime').append(bar);
  else clockParent.insertBefore(bar,$('readout'));
  lastUpdate=-10
 }
 document.querySelectorAll('[data-panel]').forEach(el=>el.onclick=()=>open(el.dataset.panel));
 document.querySelectorAll('.close').forEach(el=>{el.onclick=()=>open();if(el.dataset.icon)el.setAttribute('aria-label','關閉')});
 const restoreDisplay=setupDisplay({resize,icon,say,clearInput});
 $('panels').onclick=ev=>{if(ev.target===$('panels'))open()};
 function choices(group,labels,fn){
  for(let [i,name] of labels.entries()){
   let b=document.createElement('button');b.textContent=name;b.onclick=()=>{fn(i);lastUpdate=-10};$(group).append(b);
  }
 }
 const active=(id,v)=>$(id).classList.toggle('active',!!v);
 const select=(id,i)=>Array.from($(id).children).forEach((b,j)=>{
  b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',i===j);
 });
 let mountainAgainst=0;
 function chooseTrail(i,manual=false){
  if(!geo.network||i===geo.trail)return;if(manual){game.roam?.clear();game.links?.stop()}
  const before=geo.trail;
  state.arrived=false;state.trail=i;game.geo=geo.network.paths[i];bindRoute();
  const p=nav.project();
  state.spawn=Math.max(0,geo.spawns.findLastIndex(a=>a.index<=p.index));
  if(manual&&p.offset<=7&&car.speed<.2&&car.speed>-.2&&before>=3&&i>=3){
   const a=geo.route[p.index],b=geo.route[p.index+1],yaw=Math.atan2(b[0]-a[0],a[2]-b[2]);
   if(Math.cos(yaw-car.yaw)<-.5)car.reset({x:a[0]+1.45*Math.cos(yaw),y:a[1],z:a[2]+1.45*Math.sin(yaw),yaw});
  }
  if(manual&&p.offset>7){
   state.tour=false;
   game.reset(before>0&&before<3&&i>0&&i<3?5:i===4?4:0);
  }
  if(panel==='route')draw(true,nav.project().index);
  else say('導航 · '+geo.network.labels[i]);
 }
 game.chooseTrail=i=>chooseTrail(i,true);
 function bindRoute(rolling=false){
  if(!rolling)centerCamera();
  mountainAgainst=0;
  geo=game.geo;draw=geo.island?islandMap(geo,car):mapping(geo,car);nav=navigation(geo,car);
  if(geo.danda)tractionPrompt??=trailHUD(game,recover);
  else tractionPrompt?.(true);
  game.trial?.bindRoute?.(geo,nav);
  goal=geo.coast?'頭城市區':geo.miyagi?'釣石神社':geo.trail===4?'文大商圈・格致路':'金山老街';
  hud.classList.add('journey');
  $('area').textContent=geo.spawns[0].area;
  document.querySelector('.mountain').textContent='';
  document.title=game.trial?.fullRoute?'陽明山騎行 ｜ 故宮到金山老街 · 4K 全程版':'陽明山騎行 · 陽金全線版 ｜ 故宮正門 → 金山老街';
  $('routeTitle').textContent=geo.trail===4?'故宮 → 文大商圈':geo.trail===3?'小油坑橋 → 金山老街':'故宮 → 金山老街';
  $('itinerary').textContent=(geo.trail===3?'小油坑橋・竹子湖路':'故宮正門・至善路二段')+' → '+goal+'　'+metres(nav.length);
  $('marketNote').hidden=false;
  if(geo.studySource){
   goal='試駕終點';$('routeTitle').textContent='故宮出發 · 2 公里';
   $('itinerary').textContent='至善路二段出發，沿原路往金山';
   $('marketNote').textContent='選擇出發位置，或按 T 回到故宮。數字鍵 1 至 5 可切換日照與天氣。';
  }
  if(geo.coast){
   document.title='北部濱海公路 ｜ 淡水 → 頭城'+(game.trial?' · 4K':'');
   $('routeTitle').textContent='淡水 → 頭城';
   $('itinerary').textContent='台 2 線　/　'+(nav.length/1000).toFixed(1)+' km　/　靠右行駛';
   $('marketNote').textContent='從關渡大橋北端出發，經金山、基隆和福隆，繞過三貂角前往頭城。可捲動選擇 16 個出發點。';
  }
  if(geo.danda){
   goal='七彩湖支線終點';
   document.title='陽明山騎行 ｜ 丹大林道'+(game.trial?' · 4K':'');
   $('routeTitle').textContent='地利村 → 七彩湖支線終點';
   $('itinerary').textContent='台 16 線・丹大林道　／　'+(nav.length/1000).toFixed(2)+' km';
   $('marketNote').textContent='孫海橋林道端起騎。橋址越溪為遊戲接線。二分所前以水泥路為主，其後為土石路。泥濘與碎石依坡地及天候模擬。按 R 或手把 □ 救援。';
  }
  if(geo.taroko){
   goal='天祥';
   document.title='陽明山騎行 ｜ 花蓮 → 太魯閣 → 天祥'+(new URLSearchParams(location.search).get('plan')==='wuling'?' → 武嶺':'')+(game.trial?' · 4K':'');
   $('routeTitle').textContent='花蓮 → 太魯閣 → 天祥';
   $('itinerary').textContent='台 9 線・台 8 線　／　'+(nav.length/1000).toFixed(2)+' km';
   $('marketNote').textContent='從花蓮車站經新城，穿過中橫牌樓，沿立霧溪到天祥。可選 20 個出發點。遊戲未反映現場交通管制。';
  }
  if(geo.tpe){
   goal='關渡・台 2 線';
   document.title='台灣騎行 ｜ 故宮經士林至關渡';
   $('routeTitle').textContent='故宮 → 士林 → 關渡';
   $('itinerary').textContent='至善路・福林路・承德路・大度路　/　約 11 km';
   $('marketNote').textContent='至善路轉入福林路，經士林、北投到關渡後接台 2 線。遊戲採汽車主線，未區分機車限制，請勿用於實際導航。';
  }else if(!geo.miyagi&&!geo.coast){
   $('marketNote').textContent='金山中正路可轉入台 2 線。福林路接士林與關渡。選擇出發地會將車輛移至該地。';
  }
  if(geo.miyagi){
   document.title='宮城海岸騎行 ｜ 志津川 → 釣石神社'+(game.trial?' · 4K':'');
   $('routeTitle').textContent='志津川 → 釣石神社';
   $('itinerary').textContent='國道 45・398 號　/　'+(nav.length/1000).toFixed(1)+' km　/　靠左行駛';
   $('marketNote').textContent='從志津川向西，在戶倉左轉沿國道 398 號，過白濱後右轉，從北側進入神社停車場。';
  }
  if(geo.island){
   goal=geo.current.labels[1];document.title='台灣環島山線 · '+geo.current.ref;
   $('routeTitle').textContent=geo.current.ref+' · '+geo.current.name;
   $('itinerary').textContent=geo.current.labels.join(' → ')+'　'+metres(nav.length);
   $('marketNote').textContent='M 開地圖可選全台目的地。實際道路有管制、封閉與單向限制，這是遊戲用簡化車道。';
  }
  const tabs=$('trails');tabs.replaceChildren();tabs.hidden=!geo.network;
  if(geo.network){
   choices('trails',geo.network.labels,i=>chooseTrail(i,true));
   geo.network.paths.forEach((p,i)=>{
    const km=(p.stations.at(-1)-p.stations[p.spawns[0].index])/1000;
    tabs.children[i].insertAdjacentHTML('beforeend','<small>'+(i===3?'支線 ':i===4?'環線 ':i===5?'全程 ':'')+km.toFixed(1)+' km</small>');
   });
   select('trails',geo.trail);
  }
  $('starts').replaceChildren();
  $('starts').classList.toggle('even',geo.spawns.length%2===0);
  choices('starts',geo.spawns.map(p=>p.name),i=>{game.roam?.clear();game.links?.stop();state.tour=false;state.arrived=false;game.reset(i);open();say(geo.spawns[i].name)});
  Array.from($('starts').children).forEach((b,i)=>b.insertAdjacentHTML('afterbegin','<span>'+String(i+1).padStart(2,'0')+'</span>'));
  if(geo.jinshan)Array.from($('starts').children).forEach((b,i)=>b.dataset.km=(geo.danda?'約 '+Math.round(geo.spawns[i].y)+' m · ':'')+'剩 '+metres(nav.length-nav.s[geo.spawns[i].index]));
  lastMap=lastUpdate=-10;
 }
 bindRoute();
 function tour(){
  if(car.trailIncident)recover();
  if(state.tour){state.tour=false;say('已接手駕駛')}
  else if(state.roamGuided&&!game.roam?.finished()){state.tour=true;state.arrived=false;say('沿選定路線自駕')}
  else{
   const pos=nav.project();
   if(!geo.jinshan||state.arrived){game.links?.stop();game.reset(0)}
   else if(!state.reversed&&(pos.offset>(geo.coast?geo.widths[pos.index]*.5:3.5)||Math.cos(car.yaw-Math.atan2(geo.route[pos.index+1][0]-geo.route[pos.index][0],geo.route[pos.index][2]-geo.route[pos.index+1][2]))<.45||car.speed<-.1))recover();
   state.tour=true;state.arrived=false;say('自動駕駛中 · 任一駕駛操作即可接手')
  }
  open()
 }
 $('tour').onclick=$('cruise').onclick=tour;game.tour=tour;
 choices('views',views,i=>{centerCamera();state.view=i});
 const vehicleButton=$('vehiclebtn');
 const hitchButton=$('hitch'),hitchName=hitchButton.querySelector('span');
 function syncHitch(){
  hitchButton.hidden=!car.trailer||!!menu;
  if(hitchButton.hidden)return;
  const label=car.trailer.status(car);
  if(hitchName.textContent!==label)hitchName.textContent=label;
  const moving=Math.abs(car.speed)>.08?'yes':'no';
  if(hitchButton.dataset.moving!==moving)hitchButton.dataset.moving=moving;
 }
 function couple(){
  if(!car.trailer||menu||game.house?.active)return;
  if(Math.abs(car.speed)<=.08)state.tour=false;
  say(car.trailer.toggle(car));syncHitch();hitchButton.blur();
 }
 hitchButton.onclick=couple;
 const compact=matchMedia('(max-width:1020px), (max-height:640px), (pointer:coarse)');
 function moveButton(){
  if(compact.matches)$('quick').prepend(vehicleButton);
  else $('actions').insertBefore(vehicleButton,$('viewname'));
 }
 moveButton();compact.addEventListener('change',moveButton);
 const riders=riderMenu({game,say,pose});
 function syncVehicle(){
  riders.sync();
  const bike=car.bike;
  views=bike?bikeViews:carViews;
  Array.from($('views').children).forEach((b,i)=>b.textContent=views[i]);
  vehicleButton.querySelector('span').textContent=({e250:'E 250',m5:'M5 G90',phantom:'Phantom',revuelto:'Revuelto',v960:'960 Sedan',scania:'770 S V8',fh16:'FH16 Aero 780',actros:'Actros L Giga',mt800:'800MT',gogoro:'2 Plus',tesla:'Model Y',porsche:'911 Carrera',gtr:'GT-R R35',meteor350:'Meteor 350',r18:'R 18',super650:'SM 650',benelli:'Imperiale 400'})[car.vehicle]||car.vehicle.toUpperCase();
  vehicleButton.querySelector('b').innerHTML=icon(bike?'bike':'car');
  for(const b of $('vehicles').children)b.setAttribute('aria-pressed',b.dataset.id===car.vehicle);
  $('hand').textContent=bike?'急煞':'手煞';
  $('stopKey').textContent=bike?'急煞車':'手煞車';
  $('viewname').lastElementChild.textContent=views[state.view];
 }
 syncVehicle();
 const models={
  fh16:['Volvo · FH16 Aero','780 6×4','780 匹　·　雙驅動軸　·　攝影機後視系統　·　U 拆掛貨櫃'],
  actros:['Mercedes-Benz · Actros L','ProCabin Giga','4×2 高頂牽引車　·　電子後視鏡　·　U 拆掛貨櫃'],
  e250:['Mercedes-Benz · 2017 W213','E 250','211 匹\u3000·\u30002.0T 後驅\u3000·\u3000Avantgarde 參考'],
  m5:['BMW · M xDrive','M5 G90','727 匹\u3000·\u3000V8 油電四驅\u3000·\u3000軸距 3,006 mm'],
  phantom:['Rolls-Royce · Series II','Phantom','V12\u3000·\u3000標準軸距 3,552 mm\u3000·\u3000雙色車身'],
  revuelto:['Lamborghini · HPEV','Revuelto','1,015 CV\u3000·\u3000V12 油電四驅\u3000·\u3000剪刀門'],
  scania:['Scania · S20 高頂牽引車','770 S V8','770 匹　·　4×2　·　軸距 3,750 mm　·　U 拆掛 40 呎貨櫃'],
  x350:['2025 跨界速克達 · 霧棕金','Xciting X350','320.6 cc　·　座高 805 mm　·　軸距 1,563 mm'],
  cb200x:['都會多功能車 · 金屬藍','CB200X','184.4 cc　·　座高 810 mm　·　軸距 1,355 mm'],
  mt800:['旅行多功能車 · 軍綠','800MT Touring','799 cc　·　座高 825 mm　·　軸距 1,530 mm'],
  gogoro:['電動速克達','2 Plus','電動速克達　·　座高 770 mm　·　軸距 1,306 mm'],
  tesla:['純電休旅','Model Y','純電休旅　·　軸距 2,890 mm'],
  porsche:['雙門跑車','911 Carrera','992　·　水平對臥六缸　·　軸距 2,450 mm'],
  gtr:['四驅跑車','GT-R R35','3.8 L V6 雙渦輪　·　軸距 2,780 mm'],
  meteor350:['巡航重機','Meteor 350','349 cc　·　座高 765 mm　·　軸距 1,400 mm'],
  r18:['重型巡航車 · 黑色白拉線','R 18','1,802 cc　·　座高 690 mm　·　軸距 1,731 mm'],
  super650:['巡航重機','Super Meteor 650','648 cc　·　座高 740 mm　·　軸距 1,500 mm'],
  benelli:['經典街車','Imperiale 400','374 cc　·　座高 780 mm　·　軸距 1,440 mm'],
  cb350:['復古街車','CB350','348 cc　·　座高 800 mm　·　軸距 1,441 mm'],
  gt:['GT','Grand Tourer','六缸　·　六速'],
  v960:['經典後驅房車','960 Sedan','3.0 L 直列六缸　·　四速自排　·　軸距 2,770 mm'],
  ae86:['後驅雙門','AE86','四缸　·　五速']
 };
 const startPose=new URLSearchParams(location.search).get('pose');
 Object.assign(state,{pose:startPose==='bike'?2:startPose==='park'?1:0,angle:1.20,tilt:.116});
 const loads=['solo','cargo','ocean','space'];
 function freightChoice(on,kind=state.container||'cargo'){
  state.container=kind==='solo'?'cargo':kind;
  state.freight=on;state.redraw=true;
  for(const [i,b] of Array.from($('freightChoice').children).entries())b.setAttribute('aria-pressed',i===(on?loads.indexOf(state.container):0));
 }
 Array.from($('freightChoice').children).forEach((b,i)=>b.onclick=()=>freightChoice(i>0,loads[i]));
 function showMachine(id){
  if(['e250','m5','phantom','revuelto','scania','fh16','actros'].includes(id)&&(!state.choosing||state.inspect!==id)){state.angle=-.864;state.tilt=.142}
  state.inspect=id;truckStudio.show(id);
  if(noise)sound.preview(id);
  const [brand,model,spec]=models[id],auto=['v960','e250','m5','phantom','revuelto','scania','fh16','actros','gt','ae86','tesla','porsche','gtr'].includes(id);
  for(const b of $('vehicles').children)b.setAttribute('aria-pressed',b.dataset.id===id);
  $('vehicles').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  $('maker').textContent=brand;$('machine').textContent=model;$('measure').textContent=spec;
  $('freightChoice').hidden=!['scania','fh16','actros'].includes(id);
  if(['scania','fh16','actros'].includes(id))freightChoice(state.freight);
  $('poses').hidden=auto;$('riderChoice').hidden=auto;
  $('takeRide').textContent=auto?'開這台出發':'騎這台出發';
  pose(state.pose);
 }
 function pose(index){
  state.pose=index;
  for(const [i,b] of Array.from($('poses').children).entries())b.setAttribute('aria-pressed',i===index);
 }
 function choose(){
  if(!state.choosing)return;
  const id=state.inspect;
  const truck=['scania','actros','fh16'].includes(id);
  if(car.trailer?.parked&&(id!==car.vehicle||state.freight)){
   $('measure').textContent='已停放拖車，請先退出車庫，按 U 接回原車後再換掛';return
  }
  if((truck||car.trailer)&&Math.abs(car.speed)>.08){
   $('measure').textContent='請先回到道路煞停，再更換車頭或拖車';return
  }
  truckStudio.close(['e250','m5','phantom','revuelto','scania','fh16','actros'].includes(id));
  car.selectVehicle(id);
  if(car.trailer){
   state.tour=false;
   if(state.freight)car.trailer.replace(state.container||'cargo',car);
   if(car.trailer.attached!==state.freight&&!car.trailer.parked){
    if(state.freight){const message=car.trailer.toggle(car);if(!car.trailer.attached){$('measure').textContent=message;return}}
    else {car.trailer.configure(false);car.reset(car)}
   }
  }
  syncVehicle();centerCamera();open();
  say(models[id][1]);
 }
 for(const b of $('vehicles').children)b.onclick=()=>showMachine(b.dataset.id);
 Array.from($('poses').children).forEach((b,i)=>b.onclick=()=>pose(i));
 $('takeRide').onclick=choose;
 $('profileView').onclick=()=>{state.angle=Math.abs(state.angle-Math.PI/2)<.01?-Math.PI/2:Math.PI/2;state.tilt=.043};
 const spin=$('spin');let grip=null;
 spin.onpointerdown=e=>{
  if(!e.isPrimary)return;
  grip={x:e.clientX,y:e.clientY,a:state.angle,t:state.tilt};
  spin.setPointerCapture?.(e.pointerId);
 };
 spin.onpointermove=e=>{
  if(!grip||!e.isPrimary)return;
  state.angle=grip.a+(e.clientX-grip.x)*5/Math.max(spin.clientWidth,200);
  state.tilt=clamp(grip.t+(e.clientY-grip.y)*1.6/Math.max(220,spin.clientHeight),.016,.99);
 };
 spin.onlostpointercapture=spin.onpointerup=spin.onpointercancel=()=>grip=null;
 game.openGarage=()=>open('garage');
 choices('quality',['省電','標準','高畫質'],i=>{state.q=i;resize()});
 choices('tracing',['關閉','標準','精細'],i=>{state.trace=i});
 const hours=[6,12,17,22];
 choices('times',['清晨','正午','傍晚','夜間'],i=>climate.hour(hours[i]));
 choices('weathers',modes,i=>climate.mode(i));
 Array.from($('weathers').children).forEach((b,i)=>{
  b.insertAdjacentHTML('afterbegin',icon(['live','sun','cloud','rain','fog','rain','snow','afterRain'][i]));
 });
 $('weathers').firstElementChild.insertAdjacentHTML('beforeend','<small>Open-Meteo</small>');
 if(e.privateTrial){
  $('weathers').firstElementChild.hidden=true;
  $('weather').querySelector('p').textContent=game.trial?'本機試玩可手動切換天氣與時間。':'同網路試玩期間請手動選擇氣候。';
 }
 const modeButtons=[$('garageRTX'),$('rideRTX')];
 function viewName(){
  return state.helmet&&state.rtx&&car.bike&&state.view===1?'安全帽':views[state.view];
 }
 function helmet(){
  centerCamera();
  if(!car.bike){camera();return}
  if(!game.trial||!state.rtx){if(game.trial)say('安全帽鏡頭需要開啟 RTX 40 或 50 系列 4K 光追');return}
  state.helmet=state.view!==1||!state.helmet;state.view=1;orbit=0;lastUpdate=-10;
  say(state.helmet?'安全帽廣角':'原始騎士座');
 }
 if(game.trial)game.trial.bind({helmet,open,say,clearInput,riders});
 function syncRTX(notify=false){
  const on=!!state.rtx,gpu=game.capability;
  $('fps').hidden=!showFPS&&!on;
  $('fps').classList.toggle('rtOn',on);
  if(mobile)return;
  for(const button of modeButtons){
   button.hidden=false;button.disabled=!gpu.allowed;
   button.setAttribute('aria-pressed',String(on));
   button.querySelector('small').textContent=gpu.allowed?
    (on?gpu.model+'  ·  3840 × 2160':gpu.model+'  ·  可啟用'):'限 GeForce RTX 40 或 50 系列';
   button.title=gpu.allowed?(on?'切換回一般畫質':'開啟 4K 場景光追'):gpu.reason;
  }
  $('rtDetail').hidden=false;
  $('rtDetail').textContent=gpu.allowed?'GPU 著色器追蹤近景光線，搭配螢幕空間反射。未使用 DXR 或 RT 核心。':gpu.reason;
  for(const group of ['quality','tracing']){
   for(const btn of $(group).children)btn.disabled=on;
  }
  select('quality',state.q);select('tracing',state.trace);
  if(notify)say(!gpu.allowed?gpu.reason:on?'4K 場景光追 · '+gpu.model:'已恢復原先畫質');
 }
 if(!mobile)for(const button of modeButtons){
  button.innerHTML='<svg viewBox="0 0 28 28" aria-hidden="true"><path d="m14 2 11 6v12l-11 6-11-6V8L14 2Zm0 24V14L3 8m11 6 11-6M8 5l11 6v6"/></svg><span>4K 光追<small></small></span><i aria-hidden="true"></i>';
  button.onclick=()=>{switchEdition(game,nav.project())};
 }
 syncRTX();
 $('perf').onclick=()=>{showFPS=!showFPS;$('fps').hidden=!showFPS&&!state.rtx};
 $('garageSound').onclick=$('sound').onclick=()=>{
  noise=!noise;
  if(state.choosing&&noise)sound.preview(state.inspect);
  else sound(noise,car.vehicle,car.speed,0,e.rain,1/60,e.bore);
  for(const id of ['sound','garageSound'])$(id).setAttribute('aria-pressed',noise);
  active('sound',noise);
 };
 $('touchmode').onclick=()=>setTouchMode(!touch);
 $('hour').oninput=ev=>{climate.hour(+ev.target.value/60);lastUpdate=-10};
 $('now').onclick=()=>{climate.now();lastUpdate=-10};
 $('rate').onclick=()=>{let rates=[1,60,600,1800];climate.play(rates[(rates.indexOf(e.rate)+1)%rates.length]);lastUpdate=-10};
 $('play').onclick=()=>{if(e.playing)e.playing=e.sync=false;else climate.play();lastUpdate=-10};
 function camera(){centerCamera();state.view=(state.view+1)%views.length;lastUpdate=-10;say(viewName())}
 function lights(){e.manualLight=e.manualLight===null? !e.lights:null;say('車燈 · '+(e.manualLight===null?'自動':e.manualLight?'開啟':'關閉'))}
 $('viewname').onclick=camera;$('lamp').onclick=lights;$('return').onclick=recover;
 const shortcuts={KeyU:couple,KeyJ:riders.toggle,KeyE:()=>{$('sound').click();say(noise?'音效已開啟':'音效已關閉')},KeyN:()=>open('route'),KeyV:()=>open('garage'),KeyR:recover,KeyC:camera,KeyL:lights,KeyP:tour,KeyH:()=>{hud.hidden=!hud.hidden;if(hud.hidden)surfaces.clear()},Escape:()=>{open();hud.hidden=false}};
 if(game.trial){
  if(game.trial.fullRoute)shortcuts.KeyN=()=>open('route');
  shortcuts.KeyG=helmet;shortcuts.KeyT=()=>game.trial.restart();
  shortcuts.KeyI=()=>{look.reset();game.trial.inspect(.99)};shortcuts.KeyK=()=>{look.reset();game.trial.inspect(-.49)};
  shortcuts.KeyM=()=>{look.reset();game.trial.viewMirror()};
  shortcuts.KeyB=()=>{
   if(!state.rtx){say('林間斜射光需開啟 4K RT');return}
   state.sunBeams=!state.sunBeams;
   say(state.sunBeams?'林間斜射光已開啟':'林間斜射光已關閉');
  };
 }
 for(const [key,mode,label] of [['K',true,'儀表特寫'],['I','cab','駕駛艙全景']]){
  const previousInspect=shortcuts['Key'+key];
  shortcuts['Key'+key]=()=>{
   if(!car.trailer){previousInspect?.();return}
   const next=car.dashFocus===mode?false:mode;
   centerCamera();game.trial?.centerHead();state.view=1;car.dashFocus=next;
   say(next?label+' · 再按 '+key+' 看前方':'駕駛座');
  };
 }
 // Some Windows input methods supply a virtual key without a physical code.
 const keyCodeOf=ev=>{
  if(ev.code&&ev.code!=='Unidentified')return ev.code;
  if(ev.keyCode>=65&&ev.keyCode<=90)return 'Key'+String.fromCharCode(ev.keyCode);
  if(/^[a-z]$/i.test(ev.key))return 'Key'+ev.key.toUpperCase();
  return ev.key===' '?'Space':ev.key;
 };
 const driveKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space'];
 addEventListener('keydown',ev=>{
  if(state.loading||ev.altKey||ev.metaKey||ev.ctrlKey)return;
  if(game.trial?.finished){
   if(!ev.repeat&&keyCodeOf(ev)==='KeyT')game.trial.restart();
   return;
  }
  if(riders.handleKey(ev,keyCodeOf(ev)))return;
  if(keyCodeOf(ev)==='Escape'){if(!menu)restoreDisplay();shortcuts.Escape();return}
  if(menu){
   if(panel==='garage'&&!ev.repeat){
    if(keyCodeOf(ev)==='KeyV')open();
    else if(keyCodeOf(ev)==='Enter'&&ev.target.tagName!=='BUTTON')choose();
    else if(keyCodeOf(ev)==='ArrowLeft'||keyCodeOf(ev)==='ArrowRight'){
     ev.preventDefault();state.angle+=keyCodeOf(ev)==='ArrowLeft'?-.23:.23;
    }
   }
   return;
  }
  if(driveKeys.includes(keyCodeOf(ev))){ev.preventDefault();keys[keyCodeOf(ev)]=true}
  if(!ev.repeat)shortcuts[keyCodeOf(ev)]?.();
 });
 addEventListener('keyup',ev=>keys[keyCodeOf(ev)]=false);
 for(const name of ['blur','pagehide','orientationchange'])addEventListener(name,clearInput);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
 for(const k of ['gas','brake','hand']){
  const el=$(k);
  function press(on){el.classList.toggle('pressed',on);buttons[k]=on}
  surfaces.bind(el,()=>press(true),()=>{},()=>press(false));
 }
 function turn(ev){let b=$('wheel').getBoundingClientRect();wheel=clamp((ev.clientX-b.left-b.width*.5)/(b.width*.4),-1,1)}
 surfaces.bind($('wheel'),turn,turn,()=>wheel=0);
 surfaces.bind($('world'),ev=>{
  if(state.view!==0&&state.view!==3)return;
  look.reset();
  drag={x:ev.clientX,y:ev.clientY,a:orbit,b:elevation};
 },ev=>{
  if(!drag)return;
  orbit=drag.a+(ev.clientX-drag.x)/innerWidth*2*Math.PI;
  elevation=clamp(drag.b+(ev.clientY-drag.y)/innerHeight*1.84,
   state.view===3?-.54:-.46,state.view===3?.595:1.03);
 },()=>drag=null);
 let padDrive={gas:0,brake:0,hand:false,turn:0};
 const samplePad=setupGamepads({get:$,say,mode:()=>panel,look(id,input,center){
  if(center&&!panel||!drag&&(input.lookX||input.lookY)){drag=null;orbit=elevation=0}
  look.sample(panel||menu||drag||hud.classList.contains('pickingRider')?'':id,input,center);
 },action(name){
  if(name==='options'){open(menu?'':'options');return}
  if(name==='close'){open();return}
  if(name==='choose'){choose();return}
  if(name==='prev'||name==='next'){
   const ids=Array.from($('vehicles').children,b=>b.dataset.id);
   showMachine(ids[(ids.indexOf(state.inspect)+(name==='prev'?-1:1)+ids.length)%ids.length]);return;
  }
  if(name==='garage'){open('garage');return}
  if(name==='camera')camera();
  if(name==='lights')lights();
  if(name==='couple')couple();
  if(name==='recover')recover();
 }});
 function pollPad(){padDrive=samplePad()}
 function drive(){
  if(menu&&panel!=='weather')return {gas:0,brake:0,hand:true,turn:0,paused:true};
  let turn=wheel+Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),
  gas=Number(!!(buttons.gas||keys.KeyW||keys.ArrowUp)),brake=Number(!!(buttons.brake||keys.KeyS||keys.ArrowDown)),hand=!!(buttons.hand||keys.Space);
  turn+=padDrive.turn;
  gas=Math.max(gas,padDrive.gas);brake=Math.max(brake,padDrive.brake);hand||=padDrive.hand;
  if(guard){
   if(gas||brake||hand)return {gas:0,brake:0,turn:0,hand:true,paused:true};
   guard=false;
  }
  if(car.trailIncident==='fallen')return {gas:0,brake:0,turn:0,hand:false};
  if(gas||brake||hand||turn){state.tour=false;$('keys').style.opacity=0}
  if(state.tour){
   const input=game.roam?.drive(e)||game.links?.drive(e)||nav.drive(e);
   if(input.hand&&Math.abs(car.speed)<.08)state.tour=false;
   $('keys').style.opacity=0;
   return input;
  }
  return {gas,brake,hand,turn:clamp(turn,-1,1)};
 }
 let surfaceLabel;
 function update(dt,input){
  if(surfaceLabel)surfaceLabel.hidden=!!(menu||!geo.danda||state.loading||state.choosing||state.lake||car.trailIncident||innerWidth<980);
  if(geo.danda)tractionPrompt?.(menu||(hud.hidden&&!car.trailIncident));
  elapsed+=dt;
  game.links?.step(dt,nav,menu);
  if(game.trial){const p=nav.project();if(game.links)p.remaining=game.links.distance(p);game.trial.advance(p,menu)}
  if((!game.trial||game.trial.fullRoute)&&geo.network&&(!state.tour||state.roamGuided)&&!state.loading&&!state.choosing){
   const hit=nav.project();
   if(hit.offset>5.4){
    mountainAgainst=0;
    chooseTrail(geo.network.pick(car.x,car.z,geo.trail,car.yaw));
   }else if(geo.network.west&&geo.network.xiaoyou&&[3,4,5].includes(geo.trail)&&car.speed>1.5){
    // The same strip of asphalt carries the two opposite itineraries.
    // Require a sustained forward run against the current guide. A short
    // wobble, standing start or backing up should not switch the destination.
    const a=geo.route[hit.index],b=geo.route[hit.index+1],dx=b[0]-a[0],dz=b[2]-a[2];
    const heading=dx*Math.sin(car.yaw)-dz*Math.cos(car.yaw);
    mountainAgainst=heading<-.68*Math.hypot(dx,dz)?mountainAgainst+Math.min(dt,.12):0;
    if(mountainAgainst>=.55){
     mountainAgainst=0;
     const next=geo.network.pick(car.x,car.z,geo.trail,car.yaw);
     if(geo.trail===4?(next===3||next===5):next===4)chooseTrail(next);
    }
   }else mountainAgainst=0;
  }else mountainAgainst=0;
  if(!drag){
   const decay=Math.exp(-dt*6.8);
   orbit=Math.atan2(Math.sin(orbit),Math.cos(orbit))*decay;elevation*=decay;
  }
  if(Math.abs(orbit)+Math.abs(elevation)>.0001)look.orbit(geo,orbit,elevation);
  if(!menu&&!drag)look.apply(dt,geo);
  sound(noise,car.vehicle,car.speed,input.gas,e.rain,dt,e.bore,input.brake);
  geo.trailUpdate?.(dt,car,e,noise,sound);
  car.rpm=sound.rpm;car.gear=sound.gear;
  // The Tripper instrument stays functional with the HUD hidden.
  if(geo.jinshan&&(car.vehicle==='meteor350'||car.vehicle==='super650')){
   const {progress,remaining}=nav.project();
   const next=geo.turns.find(t=>nav.s[t.index]>progress+1);
   e.routeCue=game.trial&&!game.trial.fullRoute?{symbol:'↑',metres:game.trial.left}:{symbol:next?.arrow||'↑',metres:next?nav.s[next.index]-progress:remaining};
  }else e.routeCue=null;
  if(hud.hidden)return;
  syncHitch();
  hud.classList.toggle('riding',car.bike);
  if(elapsed>12)$('keys').style.opacity=0;
  const v=Math.abs(car.speed)*3.6;
  $('number').textContent=Math.round(v);
  const gear=car.bike?String(sound.gear):'D'+sound.gear;
  $('gear').textContent=car.dimensions.cvt?(car.speed<-.1?'R':'D'):car.dimensions.electric?(car.speed<-.1?'R':v<1?'P':'D'):car.bike?(v<1?'N':car.speed<0?'R':gear):input.hand?'P':car.speed<-.1?'R':v<1?'D':gear;
  $('arc').setAttribute('d',arc(Math.max(.004,clamp(v/((car.dimensions.maxSpeed||36)*3.6)))));
  if(touch)$('wheel').firstElementChild.style.transform='rotate('+input.turn*104+'deg)';
  if(elapsed-lastMap>.08){draw(false,geo.jinshan?nav.project().index:0);lastMap=elapsed}
  if(elapsed-lastUpdate<.16)return;
  lastUpdate=elapsed;
  const fix=nav.project(),{index,progress,offset}=fix;
  if(geo.danda&&geo.trailCondition&&!menu&&!state.loading&&!state.choosing&&!state.lake&&!car.trailIncident&&innerWidth>=980){
   if(!surfaceLabel){
    surfaceLabel=document.createElement('div');surfaceLabel.id='dandaSurface';
    surfaceLabel.style.cssText='position:absolute;top:7.6%;left:50%;transform:translate(-50%,-50%);border-radius:18px;padding:7px 16px;color:#fff6de;white-space:nowrap;background:#101b1ded;border:1px solid #fff3;letter-spacing:.06em;font:500 13px system-ui;font-variant-numeric:tabular-nums;pointer-events:none';
    hud.append(surfaceLabel);
   }
   const delta=progress-geo.gravel, p=geo.trailCondition(progress), r=geo.trailHazard(progress,car.trailOffset||0,e.wet);
   const label=delta<-.35?(delta<-209?'林道前聯絡道':'孫海橋遺址 · 遊戲模擬接線'):
     p.tunnel>.55?'隧道':p.dirt<.5?(p.deposit>.45?'水泥覆砂':'水泥路'):r.mud>.21?'濕軟土路':r.loose>.41?'鬆碎岩屑':p.grade>.13?'土石陡坡':'土石路';
   surfaceLabel.textContent=(delta>=-.35?'遊戲里程 '+(Math.max(0,delta)/1000).toFixed(2)+' km　·　':'')+Math.round(car.y)+' m　·　'+label;
  }
  const remaining=game.links?.distance(fix)??fix.remaining;
  const link=$('streetView');link.hidden=!geo.jinshan;
  if(geo.jinshan&&panel==='route'){
   const [x,,z]=geo.route[index],b=geo.route[Math.min(geo.route.length-1,index+3)],a=geo.route[Math.max(0,index-1)];
   link.href=geo.danda&&Math.abs(progress-geo.pano)<115?'https://maps.app.goo.gl/c3WuFY3gxM1qvsw26':'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+(geo.coast?geo.locate(index,1):geo.miyagi?38.623-z/111010:25.16-z/110773).toFixed(7)+','+(geo.coast?geo.locate(index,0):geo.miyagi?141.44+x/87070:121.58+x/100844).toFixed(7)+'&heading='+Math.round((Math.atan2(b[0]-a[0],a[2]-b[2])*180/Math.PI+(state.reversed?540:360))%360);
   link.textContent='對照 Google 街景　'+(Math.max(0,progress)/1000).toFixed(2)+' km ↗';
  }
  const r=geo.jinshan?geo.sections.findLast(a=>a.index<=index):nearest().r;
  const cruise=$('cruise');
  if(cruise.getAttribute('aria-pressed')!==String(state.tour)){
   cruise.setAttribute('aria-pressed',String(state.tour));
   cruise.firstElementChild.innerHTML=icon(state.tour?'pause':'play');
   cruise.lastElementChild.textContent=state.tour?'接手駕駛':'自動駕駛';
  }
  // The descent terminates at the same fork the rider passed on the ascent.
  // Only the last visit qualifies as arrival.
  const radial=dist(geo.route.at(-1));
  const destination=game.links?.active?remaining:(state.reversed||geo.coast)&&offset<14?remaining:geo.trail===4&&remaining>28&&offset<14?remaining:radial;
  if(!state.roamGuided&&(state.tour||game.links?.active)&&destination<5&&!state.arrived&&!game.links?.bridging){say('抵達終點 · '+(state.reversed?geo.coast&&!geo.tpe?'淡水關渡':'故宮正門':goal));state.arrived=true}
  if(destination>26&&!state.roamGuided)state.arrived=false;
  const turn=$('nextTurn');
  if(geo.jinshan){
   const next=geo.turns.find(t=>nav.s[t.index]>=progress-3);
   const d=next?nav.s[next.index]-progress:remaining;
   if(!state.roamGuided){
   turn.hidden=destination<5;
   turn.textContent=game.links?.bridging?'金山・中正路口':state.reversed?'⚑ '+(geo.coast&&!geo.tpe?'淡水關渡':'故宮正門'):offset>12?'偏離路線 · R 返回道路':next&&d<280?next.arrow+' '+(d>12?metres(d)+' ':'')+next.name:'⚑ '+goal;
   if(game.links?.active&&!state.reversed&&!game.links.bridging){
    const trip=game.links.active;
    if(offset<=12&&(!next||d>=280))turn.textContent='⚑ '+({loop:'故宮環線・經關渡',direct:'頭城・經關渡',east:'頭城・經金山',west:'淡水・經金山',climb:'故宮・經金山'})[trip];
    if(geo.coast&&!geo.tpe&&(trip==='climb'||trip==='loop')&&Math.abs(progress-41348.6)<320)turn.textContent='↱ 金山・中正路往陽明山';
    else if(geo.coast&&!geo.tpe&&offset<=12&&(!next||d>=280))turn.textContent='⚑ '+(trip==='climb'||trip==='loop'?'故宮・經金山':'頭城');
    else if(!geo.coast&&(trip==='loop'||trip==='direct')&&progress>1210)turn.textContent='↰ 福林路・往關渡';
    else if(!geo.coast&&progress>31170)turn.textContent=trip==='west'?'↰ 台 2 線往淡水':'↱ 台 2 線往頭城';
   }
   }
   const region=(geo.spawns.findLast(a=>a.index<=index+1)||geo.spawns[0]).area;
   const westArea=(geo.trail===4&&index>=geo.spawns[4].index||geo.trail===5&&index>=geo.spawns[2].index&&index<geo.spawns[4].index)
    ? ({'格致路':'文大商圈','福壽橋':'福壽橋','湖山路一段':'陽明山','陽明路一段':'陽明山','竹子湖路':'竹子湖','小油坑橋':'小油坑橋'})[r.name] : '';
   const nearHall=geo.trail===4&&Math.abs(index-geo.spawns[6].index)<67||geo.trail===5&&Math.abs(index-geo.spawns[3].index)<68;
   $('area').textContent=geo.coast?geo.district(index):geo.miyagi?(destination<5?'釣石神社':progress>25425?'北上町十三浜':progress>23400?'北上川口':progress>22780?'白浜':progress>21620?'十三浜':progress>18855?'小泊':progress>16500?'相川':progress>14100?'神割崎':progress>11940?'志津川灣':progress>7350?'波傳谷':progress>4210?'戶倉':'志津川'):nearHall?'中山樓口':westArea?westArea:r.name==='金包里街'?'金山老街':r.name==='中正路'?'金山':(geo.trail===3&&index>=geo.network.xiaoyou.route.length-1||geo.trail===5&&r.name==='陽金公路')?'陽金公路':r.name==='中湖戰備道路'?'中湖':region;
  }
  $('distance').lastElementChild.textContent=destination<5?'已抵達':(state.tour?'巡航 ':offset<14?'終點 ':'直線 ')+metres(game.links?.active||offset<14?remaining:destination);
  $('fps').textContent=(state.rtx?(stats.dlss||'4K RT'):'')+(showFPS&&stats.fps?(state.rtx?'  ·  ':'')+stats.fps+' FPS':'');
  if(state.rtx&&panel==='options')$('rtDetail').textContent=stats.nativeInfo||'GPU 著色器光追 · 近景物件 '+(stats.solids||0)+' 個 · '+(stats.fps||'—')+' FPS。未使用 DXR 或 RT 核心。'+(stats.srNote||'');
  $('altitude').textContent=Math.round(car.y)+' m';
  $('street').textContent=r.name||(r.access==='no'?'管制道路':r.service==='parking_aisle'?'停車場':'支線道路');
  $('road').firstElementChild.style.display=r.ref==='2甲'?'':'none';
  $('viewname').lastElementChild.textContent=viewName();
  active('lamp',e.lights);active('now',e.sync);active('perf',showFPS);active('touchmode',touch);active('sound',noise);
  const minute=Math.floor(e.hour*60+1e-6)%1440;
  const time=pad(Math.floor(minute/60))+':'+pad(minute%60);
  $('clock').lastElementChild.textContent=$('clockbtn').lastElementChild.textContent=time;
  $('play').innerHTML=icon(e.playing?'pause':'play');$('rate').textContent=e.rate+'×';
  $('hour').value=minute;
  const l=e.live,offline=e.status==='天氣離線';
  const type=e.mode||(e.snow>.03?6:e.rain>.76?5:e.rain>.02?3:e.fog>.54?4:e.cloud>.44?2:1);
  const label=e.mode?modes[e.mode]:l?'即時 · '+e.liveLabel:offline?'離線 · 多雲':'連線中';
  const symbol=icon(['',e.night>.6?'moon':'sun','cloud','rain','fog','rain','snow','afterRain'][type]);
  $('condition').textContent=$('quickLabel').textContent=label;
  $('quickLive').textContent=!e.mode&&l?l.temperature_2m.toFixed(1)+'°C · '+l.time.slice(-5):'';
  $('weathericon').innerHTML=$('climatebtn').firstElementChild.innerHTML=symbol;
  $('date').textContent=new Date(+e.date+(geo.miyagi?9:8)*36e5).toISOString().slice(0,10)+'　'+(e.sync?(geo.miyagi?'日本同步':'台北同步'):'自訂時間')+'　月面亮度 '+Math.round(e.lunar*100)+'%';
  const wind=l?['北','東北','東','東南','南','西南','西','西北'][Math.round(l.wind_direction_10m/45)%8]:'';
  const data=l?[l.temperature_2m.toFixed(1)+'°C','濕度 '+l.relative_humidity_2m+'%', '降水 '+l.precipitation.toFixed(2)+' mm','能見度 '+(l.visibility>=1000?(l.visibility/1000).toFixed(1)+' km':l.visibility+' m'),wind+'風 '+l.wind_speed_10m+' km/h','雲量 '+l.cloud_cover+'%']:[];
  const status=e.mode?(e.snow>.15?'降雪中 · 注意積雪及濕滑路面':(geo.coast?'台２線　·　':geo.miyagi?'宮城縣　·　':'陽明山　·　')+modes[e.mode]+'　·　'+(e.playing?'時間流動中':'時間已暫停')):l?'即時估算 '+l.time.slice(-5)+'　'+e.liveLabel+'　'+data[0]:e.status;
  $('readout').textContent=l?status+'　·　'+data.slice(1,5).join('　·　'):status;
  $('offline').textContent=offline?'即時天氣離線 · 將自動重試':'';
  if(menu){
   $('status').textContent=l?'即時估算 · '+e.liveLabel+'　'+l.time.replace('T',' ')+(geo.miyagi?' 日本':geo.danda?' 南投':geo.taroko?' 花蓮':' 台北'):offline?'天氣離線 · '+(e.mode?'保留手動氣候':'暫用多雲')+'，將自動重試':e.status;
   $('details').innerHTML=data.map((d,i)=>'<span>'+d+(i===2?' / '+l.interval/60+' 分':'')+'</span>').join('');
   select('views',state.view);select('starts',state.spawn);select('quality',state.q);select('tracing',state.trace);select('weathers',e.mode);
   select('times',e.playing?-1:hours.indexOf(e.hour));
   $('tour').textContent=state.tour?'接手駕駛':geo.jinshan&&!state.arrived?'從這裡自動駕駛 · '+metres(state.roamGuided?game.roam.distance():remaining):'從起點自動駕駛 · '+metres(nav.length);
  }
 }
 return {pollPad,drive,update,bindRoute,syncRTX,say,show:open}
}
