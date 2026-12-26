import * as T from '../vendor/three.module.min.js';
import {navigation} from '../navigation.js';

// Use the same 3D stationing as navigation. Mountain itineraries have
// independent origins, including the approach behind the museum gate.
export function coastalCinema(game,section){
 const {car,cam,climate,state}=game;
 let geo=game.geo,nav=navigation(geo,car);
 const guides=new WeakMap([[geo,nav]]);
 const byId=id=>document.getElementById(id);
 const presets=[['晴天',9.5,1],['黃昏',16.85,1],['雨天',14,3],['夜間',20,1]];
 // Pick the same low solar altitude all year, keeping the physical date and latitude.
 if(globalThis.palaceStudy)presets.push(['雨後',16.35,7]);
 const [lon,lat]=geo.origin;
 let lo=15,hi=19.5;
 const day=Math.floor((+climate.e.date+28800000)/86400000)*86400000-28800000;
 for(let i=0;i<14;i++){
  const h=(lo+hi)*.5;
  if(SunCalc.getPosition(new Date(day+3600000*h),lat,lon).altitude>.0543)lo=h;else hi=h;
 }
 presets[1][1]=Math.round(60*lo)/60;
 function apply(i){
  const p=presets[i];if(!p)return;
  climate.hour(p[1]);climate.mode(p[2],true);
  climate.e.manualLight=null;climate.update(0);
  sync();
 }
 const hud=byId('hud'),rack=document.createElement('div');
 rack.id='cinePresets';rack.setAttribute('aria-label','試駕光線與天氣');
 const buttons=presets.map(([name,h,w],i)=>{
  const b=document.createElement('button');b.innerHTML='<kbd>'+(i+1)+'</kbd>'+name;
  b.title=name+'　'+String(Math.floor(h)).padStart(2,'0')+':'+String(Math.round(h*60)%60).padStart(2,'0');
  b.onclick=()=>apply(i);rack.append(b);return b;
 });
 hud.append(rack);
 const css=document.createElement('style');css.textContent=`
 #hud #cinePresets{display:flex;align-items:center;gap:3px;padding:4px;position:absolute;pointer-events:auto;
  left:50%;transform:translateX(-50%);top:clamp(14px,2.4vw,38px);border-radius:14px;backdrop-filter:blur(15px);
  background:#09151dd6;border:1px solid #ffffff32;transition:opacity .24s}
 #hud #cinePresets button{display:flex;align-items:center;gap:7px;margin:0;background:none;
   border:none;box-shadow:none;font-size:13px;font-weight:550;color:#ededec;padding:9px 13px;height:35px;border-radius:10px}
 #hud #cinePresets button:hover{background:#ffffff24}
 #hud #cinePresets [aria-pressed=true]{background:#ffd3842b;color:#ffcf86}
 #hud #cinePresets kbd{font:12px Consolas,monospace;color:inherit;background:#ffffff15;padding:2px 5px;border-radius:4px}
 #hud #cinePresets[hidden],#hud.showroom #cinePresets,#hud:has(#panels:not([hidden])) #cinePresets{display:none}
 #hud.underWay #cinePresets:not(:hover):not(:focus-within){opacity:.34}
 @media(max-width:1180px){#hud #cinePresets{top:calc(clamp(14px,2.4vw,38px) + 69px)}
 #hud #cinePresets button{padding:7px 10px;height:30px}}
 @media(max-width:600px){#hud #cinePresets kbd{display:none}#hud #cinePresets button{white-space:nowrap}}
 `;document.head.append(css);
 const e=climate.e;
 function sync(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',e.mode===presets[i][2]&&Math.abs(e.hour-presets[i][1])<.023));
 }
 let distance=0,show=false,oldTime=-1,lastModel='',lastDistance=-1;
 const valid=()=>!!globalThis.cineActive&&(game.geo===section.geo||game.geo.studySource===section.geo||!!section.geo.network?.paths.includes(game.geo));
 function bind(target){
  section=target;oldTime=-1;lastDistance=-1;clearPose();
 }
 addEventListener('keydown',ev=>{
  if(ev.repeat||ev.altKey||ev.metaKey||ev.ctrlKey||state.choosing||state.loading||!valid()||!byId('panels').hidden)return;
  const m=/^(?:Digit|Numpad)([1-5])$/.exec(ev.code);
  if(m){apply(Number(m[1])-1);ev.preventDefault()}
 });
 function reset(){
  game.links?.stop();state.arrived=false;state.tour=false;state.view=1;
  car.dashFocus=false;game.trial?.centerHead();
  game.reset(0);
  oldTime=-1;distance=0;clearPose();
 }
 function syncRoad(){
  const here=valid();
  if(here&&geo!==game.geo){
   geo=game.geo;
   if(!guides.has(geo))guides.set(geo,navigation(geo,car));
   nav=guides.get(geo);oldTime=-1;clearPose();
  }
  if(show!==here||oldTime<0){
   show=here;rack.hidden=!here;
   if(here)document.title=globalThis.palaceStudy?'全路網 · 自由探索':globalThis.cineMountain?'陽明山 · '+(geo.trail===3?'小油坑橋 → 金山老街':geo.trail===4?'故宮 → 文大商圈':'故宮 → 金山老街')+'｜全程電影版':'北部濱海公路 · 淡水 → 頭城｜全程電影版';
  }
  if(!show)return;
  const fix=nav.project();
  distance=fix.progress;
  section.skyField(fix,e,car,geo.studySource||geo,nav);
  if(lastModel!==car.vehicle||Math.abs(distance-lastDistance)>12)clearPose();
  lastModel=car.vehicle;lastDistance=distance;
  if(e.time-oldTime>.14||oldTime<0){oldTime=e.time;sync()}
 }
 // The head is the second sprung mass, above the existing truck suspension.
 // Filter acceleration and yaw rate. Surface harmonics depend on distance
 // travelled, so stopping produces an exactly still camera.
 let v0=0,a0=0,yaw0=0,run=0,pitch=0,sway=0,bounce=0,roll=0,settled=false;
 function clearPose(){v0=a0=run=pitch=sway=bounce=roll=0;settled=false}
 function step(dt){
  syncRoad();
  if(!show||car.dashFocus||state.view!==1||dt<=0||!valid()){clearPose();return}
  // The motorcycle camera already follows the fork and rider.
  // Add only the small residual head movement above that suspension.
  const v=car.speed,amount=car.bike?(car.helmetActive?.19:.32):car.trailer?1:.60;
  if(!settled){v0=v;yaw0=car.yaw;settled=true}
  if(Math.abs(v)<.001&&Math.abs(v0)>3){clearPose();return}
  const accel=T.MathUtils.clamp((v-v0)/dt,-6,4);
  const diff=car.yaw-yaw0;
  const side=T.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff))*v/dt,-6,6);
  yaw0=car.yaw;v0=v;run+=dt*v;
  const ease=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k));
  const energy=Math.min(1,Math.abs(v)/12);
  const undulation=energy*(.005*Math.sin(run*.94)+.0028*Math.sin(run*2.14)+.0015*Math.sin(run*3.91));
  a0=ease(a0,accel,6.3);pitch=ease(pitch,a0*.0038+undulation*.31,7);
  sway=ease(sway,-side*.007,5.4);bounce=ease(bounce,undulation,18);
  roll=ease(roll,-side*.0028,6.5);
  cam.translateX(sway*amount);cam.translateY(bounce*amount);cam.translateZ(a0*.0058*amount);
  cam.rotateY(sway*1.27*amount);cam.rotateX(pitch*amount);cam.rotateZ(roll*amount);
 }
 const api={step,reset,bind,apply,get length(){return nav.length},presets,valid,get metres(){return distance},get complete(){return !!state.arrived}};
 const requested=Number(new URLSearchParams(location.search).get('preset'));
 if(Number.isInteger(requested)&&requested>=1&&requested<=presets.length)apply(requested-1);
 sync();syncRoad();
 return api;
}
