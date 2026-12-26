import {navigation} from '../navigation.js';
import {trafficMirrors} from './convexMirrors.js';

// Arc length along the same 3D centreline used by the route controller,
// measured from the gate, rather than the odometer or a straight-line radius.
export const startMetre=17520,trialLength=1000;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function trialSpawn(geo,s,station=startMetre){
 const i=s.findIndex(n=>n>station)-1;
 if(i<0||i+1>=s.length)throw Error('試騎起點超出路線');
 const t=(station-s[i])/(s[i+1]-s[i]);
 const [x,y,z]=geo.route[i],[X,Y,Z]=geo.route[i+1];
 const yaw=Math.atan2(X-x,z-Z),right=geo.coast?geo.laneOffset(i):geo.miyagi?geo.lane(geo.widths[i]):clamp((geo.widths[i]-5)*.47,.42,1.67);
 return {x:x+(X-x)*t+right*Math.cos(yaw),y:y+(Y-y)*t,z:z+(Z-z)*t+right*Math.sin(yaw),yaw};
}
export function createHelmetTrial(game,fullRoute=false){
 const {car,state}=game;
 let geo=game.geo,station=fullRoute?null:navigation(geo,car).s;
 const origin=fullRoute?null:trialSpawn(geo,station);
 let stops=null,routeLength=0,showingKeys=null;
 let left=trialLength,finished=false,ui,last=-1;
 let grab=null,lookX=0,lookY=0,fixed=0;
 let vista=geo.coast||geo.miyagi||geo.jinshan?clamp(Number(new URLSearchParams(location.search).get('look'))||0,geo.danda?-145:-86,geo.danda?145:86)*Math.PI/180:0;
 let anchor=null;
 let glass=null;
 function release(){grab=null;fixed=0;glass=null}
 function centerHead(){release();vista=lookX=lookY=0}
 function bindRoute(route,nav){
  if(!fullRoute)return;
  geo=route;station=nav.s;routeLength=nav.length;
  stops=null;last=-1;release();lookX=lookY=0;
 }
 // Register each mirror in riding-line metres when first requested. The
 // roadside builder uses a different station origin from the odometer.
 function mirrorStops(){
  const begin=fullRoute?0:startMetre,end=fullRoute?routeLength:startMetre+trialLength;
  return trafficMirrors.map(m=>{
   let s=0,d=Infinity;
   for(let i=0;i<station.length-1;i++){
    if(station[i]<begin-10||station[i]>end)continue;
    const [x,,z]=geo.route[i],[u,,v]=geo.route[i+1];
    if(fullRoute&&(Math.abs(x-m.center.x)>38||Math.abs(z-m.center.z)>38))continue;
    const dx=u-x,dz=v-z,X=m.center.x-x,Z=m.center.z-z;
    const t=clamp((dx*X+dz*Z)/Math.max(.001,dx*dx+dz*dz),0,1);
    const d2=(X-t*dx)**2+(Z-t*dz)**2;
    if(d2<d){s=station[i]+(station[i+1]-station[i])*t;d=d2}
   }
   return {m,s,d};
  }).filter(p=>p.s>begin+5&&p.s<end&&(!fullRoute||p.d<16*16)).sort((a,b)=>a.s-b.s);
 }
 function moveTo(metres){
  car.reset(trialSpawn(geo,station,metres));
  if(fullRoute){
   state.arrived=false;
   state.spawn=Math.max(0,geo.spawns.findLastIndex(s=>station[s.index]<=metres));
  }
 }
 function viewMirror(index){
  if(glass){release();return}
  if(!state.rtx||!car.bike||state.choosing||finished)return;
  stops??=mirrorStops();
  const here=fullRoute?routeLength-left:startMetre+trialLength-left;
  const next=stops[index]||stops.find(p=>p.s>here+4.5)||(!fullRoute&&stops[0]);
  if(!next){ui.say('這條路線前方沒有可停靠的反光鏡');return}
  release();lookX=lookY=0;state.helmet=true;state.view=1;state.tour=false;
  ui.clearInput();moveTo(next.s-3.25);
  glass=next.m;
 }
 const canLook=()=>car.helmetActive||(fullRoute&&state.rtx&&state.view===1);
 function turnHead(dt){
  if(!canLook()||finished||state.choosing){
   release();lookX=lookY=0;return;
  }
  if(glass&&(state.tour||Math.abs(car.speed)>.05))release();
  if(glass){
   const cam=game.cam,range=cam.position.distanceTo(glass.center);
   cam.lookAt(glass.center);
   cam.fov=2*Math.atan(glass.radius/(.353*range))*180/Math.PI;
   cam.updateProjectionMatrix();
   return;
  }
  const ease=1-Math.exp(-dt*(grab?18:8));
  const parked=geo.miyagi&&state.arrived&&Math.abs(car.speed)<.2&&!fixed;
  if(vista){
   if(!anchor){anchor=[car.x,car.z];lookX=vista}
   if(grab||fixed||state.tour||Math.abs(car.speed)>.15||Math.hypot(car.x-anchor[0],car.z-anchor[1])>1)vista=0;
  }
  const delta=car.yaw-Math.atan2(-422-car.x,car.z-5898);
  const shrine=parked?Math.max(-.85,Math.min(.85,Math.atan2(Math.sin(delta),Math.cos(delta)))):vista;
  lookX+=((grab?.yaw??shrine)-lookX)*(parked&&!grab?1-Math.exp(-dt*2.8):ease);
  lookY+=((grab?.pitch??(geo.danda&&Math.abs(vista)>1.7?-.175:fixed))-lookY)*ease;
  // Rotate around the neck so looking down or to the side moves the eye
  // relative to the instrument glass. The base pose is rebuilt every frame.
  const cam=game.cam;
  if(fullRoute){cam.translateY(-.115);cam.translateZ(.078)}
  if(geo.coast||geo.miyagi||geo.jinshan)cam.rotateOnWorldAxis({x:0,y:1,z:0},lookX);
  else cam.rotateY(lookX);
  cam.rotateX(lookY);
  if(fullRoute){cam.translateY(.115);cam.translateZ(-.078)}
 }
 function inspect(angle){
  if(!canLook()||finished||state.choosing||grab)return;
  glass=null;
  const tilt=!car.bike&&angle<0?-.23:angle;
  fixed=fixed===tilt?0:tilt;
 }
 if(!fullRoute)car.reset(origin);
 function restart(){
  release();lookX=lookY=0;
  state.tour=false;state.arrived=false;finished=false;last=-1;
  ui.clearInput();ui.open();
  if(!fullRoute)$('finishRide').hidden=true;
  $('hud').hidden=false;
  if(game.cine?.valid())game.cine.reset();else if(fullRoute){game.links?.stop();game.reset(0)}else car.reset(origin);
  if(state.rtx){state.view=1;state.helmet=true}
 }
 function mount(){
  const hud=$('hud');
  const screen=game.r.domElement;
  screen.addEventListener('pointerdown',e=>{
   if(e.button!==0||!canLook()||finished||state.choosing||grab)return;
   release();grab={x:e.clientX,y:e.clientY,yaw:lookX,pitch:lookY,id:e.pointerId};
   screen.setPointerCapture(e.pointerId);
  });
  screen.addEventListener('pointermove',e=>{
   if(!grab||grab.id!==e.pointerId)return;
   const scale=1.68/Math.max(300,screen.clientHeight);
   const range=(geo.coast||geo.miyagi)&&Math.abs(car.speed)<.2?1.51:1.02;
   grab.yaw=clamp(grab.yaw+(grab.x-e.clientX)*scale,-range,range);
   grab.pitch=clamp(grab.pitch+(grab.y-e.clientY)*scale,-.72,1.21);
   grab.x=e.clientX;grab.y=e.clientY;
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])screen.addEventListener(ev,e=>{if(e.pointerId===grab?.id)release()});
  addEventListener('blur',release);
  if(!fullRoute)document.title='馬槽橋 1 km ｜ 林間斜射光';
  hud.classList.add('helmetTrial');
  hud.insertAdjacentHTML('beforeend',`
   <div id="rideInfo">
    <div class="journeyTag"><div><strong>馬槽橋</strong><span id="trialMetres">0 / 1,000 m</span></div>
     <div class="metreLine"><i id="metreFill"></i></div></div>
    <div class="camState"><span id="camName"></span></div>
   </div>
   <div id="trialDrive"><div class="roadSpeed"><strong id="trialSpeed">0</strong> km/h</div>
    <div id="trialKeys">W A S D　騎乘　·　P　自動　·　M　停靠反光鏡　·　H　隱藏介面</div>
    <div id="trialDock">
     <button id="trialHelmet" title="G　比較原始騎士座與安全帽廣角"><span>安全帽</span><kbd>G</kbd></button>
     <button id="trialBike" title="V　選擇車種"><span></span><kbd>V</kbd></button>
     <button id="trialWeather" title="時間與氣候"></button>
     <button id="trialReset" title="T　重新試騎">重騎</button>
    </div>
   </div>`);
  if(fullRoute){
   const badge=hud.querySelector('.journeyTag');
   badge.outerHTML=`<button class="journeyTag" id="routeBadge" title="N　路線與出發地">
    <div><strong id="stageName">故宮</strong><span id="trialMetres"></span></div>
    <div class="metreLine"><i id="metreFill"></i></div></button>`;
   $('routeBadge').onclick=()=>ui.open('route');
   $('routeBadge').after($('nextTurn'));
   $('trialReset').title='T　回到這條路線的起點';
  }else document.body.insertAdjacentHTML('beforeend',`
   <div id="finishRide" hidden role="dialog" aria-labelledby="rideComplete">
    <div><span>陽金公路　/　馬槽橋</span><h2 id="rideComplete">完成 1 公里試騎</h2>
    <button class="major" id="trialAgain">再騎一次　T</button></div>
   </div>`);
  $('rideInfo').append($('fps'),$('fullscreen'),$('settings'));
  $('trialDock').prepend($('cruise'));
  $('cruise').setAttribute('title','P　自動駕駛或接手');
  $('trialHelmet').onclick=ui.helmet;
  ui.riders.attach($('trialBike'));
  $('trialBike').onclick=game.openGarage;
  $('trialWeather').onclick=()=>ui.open('weather');
  $('trialReset').onclick=restart;
  if(!fullRoute){
   $('trialAgain').onclick=restart;
   for(const b of $('vehicles').children)if(['v960','e250','m5','phantom','revuelto','scania','fh16','actros','gt','gtr','ae86','porsche','tesla'].includes(b.dataset.id))b.hidden=true;
  }
  $('options').querySelector('.help').innerHTML='W A S D　騎乘　　Space　急煞<br>G　安全帽／原始騎士座　　C　換視角<br>H　隱藏或顯示介面　　P　自動駕駛<br>T　重新試騎　　R　回到道路　　V　換車<br>J　選擇男騎士或女騎士';
  $('options').querySelector('.help').insertAdjacentHTML('beforeend','<br>滑鼠拖曳　環顧四周　　I　看天空　　K　看油箱<br>再按一次回到前方');
  $('options').querySelector('.help').insertAdjacentHTML('beforeend','<br>M　停靠下一面反光鏡，再按一次回正<br>B　開關林間斜射光（4K RT）');
  $('options').querySelector('.help').insertAdjacentHTML('beforeend','<br>PS4　左桿轉向　右桿環視　R3 回正<br>R2 油門　L2 煞車　△ 換視角　□ 回到道路');
  if(fullRoute)$('options').querySelector('.help').insertAdjacentHTML('afterbegin','N　選擇路線與出發地　　P　自動駕駛<br>');
  const query=new URLSearchParams(location.search),at=Number(query.get('at')),mirror=Number(query.get('mirror'));
  state.sunBeams=query.get('beams')!=='0';
  if(fullRoute){
   if(at>0&&at<routeLength)moveTo(at);
  }else if(at>0&&at<trialLength)car.reset(trialSpawn(geo,station,startMetre+at));
  if(Number.isInteger(mirror)&&mirror>0&&mirror<=(stops??=mirrorStops()).length)viewMirror(mirror-1);
  if(!state.rtx)ui.say(game.capability.reason||'目前使用一般畫質');
 }
 function advance({progress,offset,remaining},menu){
  const metres=progress-startMetre;
  if(!fullRoute&&!menu&&(metres< -3||offset>14)){
   const m=clamp(metres,0,trialLength-3);
   car.reset(trialSpawn(geo,station,startMetre+m));
   state.tour=false;ui.say('已返回試騎路段');return;
  }
  left=fullRoute?clamp(remaining,0,game.links?.active?200000:routeLength):clamp(trialLength-metres,0,trialLength);
  if(!fullRoute&&!menu&&left<=.001){
   finished=true;state.tour=false;car.speed=0;
   ui.clearInput();
   if($('sound').getAttribute('aria-pressed')==='true')$('sound').click();
   $('hud').hidden=true;$('finishRide').hidden=false;$('trialAgain').focus({preventScroll:true});return;
  }
  const t=game.climate.e.time;
  if(t-last<.083||$('hud').hidden)return;
  last=t;
  const moving=Math.abs(car.speed)>1.7;
  $('hud').classList.toggle('underWay',moving);
  $('trialSpeed').textContent=Math.round(Math.abs(car.speed)*3.6);
  if(fullRoute){
   if(showingKeys!==canLook()){
    showingKeys=canLook();
    $('trialKeys').textContent='W A S D　駕駛　·　M　路網　·　N　路線　·　'+(showingKeys?'K　看儀表':'C　切換視角')+'　·　E　音效　·　H　隱藏介面';
   }
   $('stageName').textContent=geo.danda&&state.lake?(state.lake>=11?'孫海橋遺址':state.lake===2?'七彩湖・俯瞰':'七彩湖・遠眺'):$('area').textContent;
   if(geo.island&&geo.current.restricted)$('stageName').textContent+=' · 管制模擬';
   const explore=game.roam&&!state.tour&&!game.links?.active;
   $('trialMetres').textContent=state.roamGuided?(game.roam.finished()?'已抵達':(game.roam.distance()<1000?Math.round(game.roam.distance())+' m':(game.roam.distance()/1000).toFixed(2)+' km')):explore?'自由探索':state.arrived?'已抵達':('剩 '+(left<1000?Math.round(left)+' m':(left/1000).toFixed(2)+' km'));
   if(geo.danda&&innerWidth>760)$('trialMetres').textContent+='　海拔約 '+Math.round(car.y)+' m';
   $('trialHelmet').firstElementChild.textContent=car.bike?'安全帽':'視角';
   $('trialHelmet').title=car.bike?'G　安全帽／騎士座':'G　切換視角';
   $('trialReset').textContent=car.bike?'重騎':'重來';
  }else $('trialMetres').textContent=Math.floor(trialLength-left)+' / 1,000 m';
  $('metreFill').style.transform='scaleX('+(state.roamGuided?game.roam.progress():!state.tour&&!game.links?.active?0:(1-left/(fullRoute?routeLength:trialLength)))+')';
  $('trialHelmet').disabled=car.bike&&!state.rtx;
  $('trialHelmet').setAttribute('aria-pressed',String(car.helmetActive));
  $('trialBike').firstElementChild.textContent=$('vehiclebtn').querySelector('span').textContent;
  $('camName').textContent=glass?'反光鏡特寫 · M 回正':car.helmetActive?'安全帽廣角':['追車',car.bike?'騎士座':'駕駛座','車頭','空拍機'][state.view];
  $('trialWeather').textContent=($('quickLabel').textContent||'氣候')+' '+$('clockbtn').lastElementChild.textContent;
 }
 return {mount,fullRoute,bindRoute,release,centerHead,bind(callbacks){ui=callbacks},restart,inspect,viewMirror,turnHead,advance,get left(){return left},get finished(){return finished}};
}
