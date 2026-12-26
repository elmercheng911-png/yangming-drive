import * as T from '../vendor/three.module.min.js';
import {lakeX,lakeZ} from './qicaiPark.js';
const {sin,cos,hypot,min,max,atan2}=Math;
const clamp=(a,b,c)=>max(b,min(c,a));
const select=(map,k)=>Object.hasOwn(map,k)?k:'shore';
export function welcome(game,query){
 const {state,cam,car,climate,U}=game,world=document.getElementById('world'),hud=document.getElementById('hud');
 const container=document.createElement('div');
 container.id='qicaiWalk';container.hidden=true;
 container.innerHTML=`<style>
 #qicaiWalk{position:fixed;inset:0;z-index:160;font:500 15px/1.45 system-ui,"Microsoft JhengHei",sans-serif;pointer-events:none;color:#fff8df;--bay:rgba(10,23,26,.87)}
 #qicaiWalk [hidden],#lakeVisit[hidden],body.lakePath #hud,body.lakePath #touch,body.lakePath #pad{display:none!important}
 #qicaiWalk button,#qicaiWalk select,#lakeVisit{cursor:pointer;appearance:auto;border-radius:24px;padding:9px 15px;color:#fff8df;background:var(--bay,#102323ed);border:1px solid #becbb344;letter-spacing:.03em;pointer-events:auto;min-height:42px;white-space:nowrap;font:inherit;touch-action:manipulation}
 #qicaiWalk button:hover,#lakeVisit:hover{background:#1e423d}
 #qicaiWalk button.return,#lakeVisit{color:#ffe1a7;border-color:#f4d9a975}#lakeVisit{position:fixed;right:3vw;top:15%;z-index:80;font:600 15px system-ui}
 #qicaiWalk nav{display:flex;align-items:center;gap:.45em;flex-wrap:wrap}
 #qicaiWalk .lakeRow{position:absolute;left:3%;right:3%;top:max(18px,env(safe-area-inset-top));display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
 #qicaiWalk .locator{padding:10px 17px;border:1px solid #f5f1c82f;border-radius:14px;background:var(--bay)}
 #qicaiWalk .locator strong{font-size:19px;letter-spacing:.08em}
 #qicaiWalk small{display:block;color:#d4dace;font-size:13px;margin-top:3px;font-variant-numeric:tabular-nums}
 .lakeBottom{position:absolute;bottom:max(22px,env(safe-area-inset-bottom));left:3%;right:3%;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
 .lakeBottom span{background:var(--bay);padding:9px 16px;border-radius:20px;color:#f3f3df}
 #lakeThumb{position:absolute;bottom:max(82px,env(safe-area-inset-bottom));left:6%;width:102px;height:102px;touch-action:none;background:#10262683;border:1px solid #ffffff75;pointer-events:auto;border-radius:50%}
 #lakeThumb i{display:block;position:absolute;left:32px;top:32px;width:38px;height:38px;border-radius:50%;background:#fff4cecc}
 @media(hover:hover) and (pointer:fine){#lakeThumb{display:none}}
 @media(max-width:960px){#qicaiWalk{font-size:13px}#qicaiWalk .locator strong{font-size:16px}#qicaiWalk button,#qicaiWalk select{padding:6px 10px;min-height:36px}.lakeBottom span{display:none}#qicaiWalk nav{gap:4px}}
 body.lakePath #world{touch-action:none;cursor:grab}
 </style><div class="lakeRow"><div class="locator"><strong id="lakeLabel"></strong><small id="lakeMeasure"></small></div>
 <nav><select id="lakeSpot" aria-label="觀景點"></select><button id="lakeTime">晴天</button><button id="lakeBack" class="return">回車上</button></nav></div>
 <div id="lakeThumb"><i></i></div>
 <div class="lakeBottom"><span id="lakeHint">WASD 步行　拖曳轉頭　Shift 快走　H 隱藏介面</span><nav>
 <button id="lakeTurn">換個角度</button><button id="lakeFull">全螢幕</button><button id="lakeHide">隱藏介面</button></nav></div>`;
 document.body.append(container);
 const by=s=>container.querySelector('#'+s);
 const visit=document.createElement('button');visit.id='lakeVisit';visit.hidden=true;visit.textContent='停車賞湖　·　步行';document.body.append(visit);
 const label=by('lakeLabel'),info=by('lakeMeasure'),spots=by('lakeSpot'),thumb=by('lakeThumb'),time=by('lakeTime'),hint=by('lakeHint');
 const names={shore:'七彩湖・湖畔',north:'七彩湖・北岸',ridge:'七彩湖・高地',pond:'妹池・水岸',trail:'登山步道',stone:'光華復旦',aerial:'空拍・半徑 2 km'};
 for(const k of Object.keys(names))spots.add(new Option(names[k],k));
 let x=0,z=0,y=0,yaw=0,pitch=0,altitude=0,fov=60,step=0,prev,active=false,spot='shore',variant=0,weather=0,prevPad=false,delay=0;
 let drag=null,stick=null,jx=0,jy=0,lastCar=null;
 const keys=new Set(),positions={
  shore:[[10033,727.8,10008,2883,591,68],[10081,716.9,10022,2881,588,63],[10004,697.6,10106,2882,624,63]],
  north:[[9966.1,499.7,10068,2883,660,62],[9971,578,10092,2883,643,64],[10099,580,10009,2881,659,65]],
  ridge:[[10002,457,10056,2880,650,49],[9973,435,10043,2880,660,47],[9912,542,10055,2882,639,47]],
  pond:[[10309,895,10337,2868.75,829,57],[10262,821,10347,2869,867,63],[10385,846,10306,2869,850,54]],
  trail:[[9823,491,9871,0,487,64],[9950,501,9972,2883,510,62],[10168,747,10222,0,792,60],[9997.2,539,10001.66,0,541.2,53],[10332.1,805.7,10328.3,0,807.72,57]],
  stone:[[2.35,8.25,2.60,51],[0,-7.65,2.55,52],[7.65,0,2.55,52],[-7.65,0,2.55,52],[0,3.78,2.3,57]],
  aerial:[[10048,636,10048,2880,635,56,4060],[10042,1100,10048,2840,633,53,456],[9815,387,10060,2880,633,46,164]]
 };
 const geo=()=>game.getArea().geo;
 function locate(px,pz){
  const park=geo().lakePark;
  for(let j=0;j<=28;j++)for(let i=0;i<(j?24:1);i++){
   const X=px+j*.37*sin(i*2.4),Z=pz+j*.37*cos(i*2.4);
   if(park.allowed(X,Z)){x=X;z=Z;y=park.bed(x,z);return true}
  }
  return false;
 }
 function place(k,n=0){
  const g=geo(),park=g.lakePark;if(!park)return false;
  const id=select(positions,k),list=positions[id],index=(n%list.length+list.length)%list.length;
  let [X,Z,A,H,B,F,up]=list[index];
  if(id==='stone'){
   const t=g.qicaiStone||park.site,co=cos(t.angle),si=sin(t.angle);
   [X,Z,A,H,B,F]=[t.x+co*X+si*Z,t.z-si*X+co*Z,t.x,t.y+A,t.z,H];
  }
  if(!up&&!locate(X,Z))return false;
  if(up){x=X;z=Z;y=2880;}
  spot=id;variant=index;step=0;altitude=up||0;
  if(H===0)H=park.bed(A,B)+.8;
  yaw=atan2(A-x,z-B);
  pitch=atan2(H-y-(altitude||1.62),hypot(A-x,B-z));fov=F;
  state.surveyLake=altitude>1200;
  label.textContent=names[spot];spots.value=spot;thumb.hidden=!!up;
  hint.textContent=up?'拖曳旋轉　滾輪縮放　換個角度切換高度':'WASD 步行　拖曳轉頭　Shift 快走　H 隱藏介面';
  aim();return true;
 }
 function aim(){
  const top=!!altitude;
  cam.position.set(x,y+(altitude||1.62+.015*sin(step)),z);
  cam.rotation.set(pitch,-yaw,0,'YXZ');
  cam.near=top?Math.max(.28,altitude*.045):.09;
  cam.far=top?20500:prev?.far||19500;
  U.nearZ.value=cam.near;U.farZ.value=cam.far;
  cam.fov=top?Math.max(fov,2*Math.atan(Math.tan(fov*Math.PI/360)/cam.aspect)*180/Math.PI):fov;
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const msg=state.surveyLake?'湖心半徑 2 km　·　約 12.57 km²':(top?'俯瞰':'步行')+'　·　模擬海拔 '+Math.round(y+altitude)+' m';
  if(info.textContent!==msg)info.textContent=msg;
 }
 function clear(){keys.clear();drag=stick=null;jx=jy=0;thumb.firstChild.style.transform=''}
 function enter(k='shore',v=0){
  const g=geo();if(!g.lakePark||state.choosing||state.loading||Math.abs(car.speed)>.2||car.trailIncident)return false;
  if(active)return place(k,v);
  prev={near:cam.near,far:cam.far,fov:cam.fov,view:state.view,vis:car.group.visible,hidden:hud.hidden};
  active=true;state.walking=true;state.tour=false;state.view=2;state.lake=false;
  g.hideRuins?.();car.speed=0;car.group.visible=false;
  state.surveyLake=false;container.hidden=query.has('clean');visit.hidden=true;
  document.body.classList.add('lakePath');hud.hidden=true;
  clear();time.textContent=climate.e.mode===3?'雨天':climate.e.hour<7?'日出':'晴天';
  if(!place(k,v)&&!place('north')){leave();return false}
  return true;
 }
 function leave(){
  if(!active)return;
  clear();active=false;container.hidden=true;document.body.classList.remove('lakePath');hud.hidden=prev.hidden;
  cam.near=prev.near;cam.far=prev.far;U.nearZ.value=cam.near;U.farZ.value=cam.far;cam.fov=prev.fov;cam.updateProjectionMatrix();
  car.group.visible=prev.vis;state.view=prev.view;state.surveyLake=state.walking=state.lake=false;
  game.input=null;lastCar=null;delay=.22;
 }
 const change=n=>place(spot,variant+n);
 spots.onchange=()=>place(spots.value,0);by('lakeTurn').onclick=()=>change(1);
 visit.onclick=()=>enter(Math.hypot(car.x-9751,car.z-150)<100?'stone':'trail');
 by('lakeBack').onclick=leave;
 by('lakeFull').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});
 by('lakeHide').onclick=()=>container.hidden=true;
 function sun(w){
  weather=w;
  const [m,h,txt]=[[1,10,'晴天'],[1,7.24,'日出'],[3,11,'雨天'],[2,15.8,'薄雲'],[1,16.85,'夕陽']][w];
  climate.mode(m,true);
  // Find the low morning sun for the in-game date, including summer.
  if(w===1){
   let a=4,b=8;
   for(let i=0;i<10;i++){const t=(a+b)/2;climate.hour(t);climate.update(0);if(climate.e.sun.y<.119)a=t;else b=t}
   climate.hour((a+b)/2)
  }else climate.hour(h);
  time.textContent=txt;
 }
 time.onclick=()=>sun((weather+1)%5);
 function look(dx,dy){
  yaw+=dx;pitch=clamp(pitch-dy,-1.57078,1.35);
 }
 world.addEventListener('pointerdown',e=>{
  if(!active||drag)return;
  world.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};
  e.stopImmediatePropagation();
 },true);
 thumb.onpointerdown=e=>{
  stick=e.pointerId;thumb.setPointerCapture(stick);e.preventDefault();
 };
 addEventListener('pointermove',e=>{
  if(!active)return;
  if(drag?.id===e.pointerId){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.travel+=Math.abs(dx)+Math.abs(dy);
   look(dx*.0031,dy*.0031);e.stopImmediatePropagation();
  }else if(stick===e.pointerId){
   const rect=thumb.getBoundingClientRect();
   const a=e.clientX-rect.x-rect.width/2,b=e.clientY-rect.y-rect.height/2,h=max(35,hypot(a,b));
   jx=a/h;jy=b/h;thumb.firstChild.style.transform='translate('+jx*31+'px,'+jy*31+'px)';
  }
 },true);
 for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>{
  if(stick===e.pointerId){jx=jy=0;stick=null;thumb.firstChild.style.transform=''}
  if(drag?.id===e.pointerId){if(drag.travel<5&&container.hidden)container.hidden=false;drag=null}
 },true);
 addEventListener('wheel',e=>{
  if(!active||container.contains(e.target))return;
  fov=clamp(fov+e.deltaY*.025,19,92);e.preventDefault();e.stopImmediatePropagation()
 },{capture:true,passive:false});
 addEventListener('keydown',e=>{
  if(!active){
   if(!visit.hidden&&e.code==='KeyF'&&!e.repeat){visit.click();e.preventDefault();e.stopImmediatePropagation()}
   return;
  }
  if(e.ctrlKey||e.altKey||e.metaKey||e.code==='F11'||e.code==='Tab')return;
  if((e.target===spots&&e.code.startsWith('Arrow'))||e.code==='Enter')return;
  e.preventDefault();e.stopImmediatePropagation();
  keys.add(e.code);
  if(!e.repeat){
   if(e.code==='Escape'||e.code==='KeyF')leave();
   else if(e.code==='KeyH')container.hidden=!container.hidden;
   else if(e.code==='KeyC')change(1);
   else if(e.code==='KeyT')time.click();
   else if(/^Digit[1-7]$/.test(e.code))place(Object.keys(names)[Number(e.code.slice(-1))-1])
  }
 },true);
 addEventListener('keyup',e=>keys.delete(e.code),true);addEventListener('blur',clear);
 function axis(i){return Number(keys.has(i))}
 function move(a,b){
  const park=geo().lakePark,X=x+a,Z=z+b;
  if(!park.allowed(X,Z))return false;
  const h=park.bed(X,Z),d=hypot(a,b);
  if(Math.abs(h-y)>Math.max(.148,d*1.18)||Math.abs(park.bed(X+a*1.1,Z+b*1.1)-y)>max(.24,2.38*d))return false;
  x=X;z=Z;y=h;step+=d*4.12;return true;
 }
 function walk(dt){
  const raw=[...navigator.getGamepads?.()||[]].find(p=>p&&p.connected);
  const k=i=>Math.abs(raw?.axes[i]||0)>.14?raw.axes[i]:0;
  if(raw?.buttons?.[1]?.pressed&&!prevPad){prevPad=true;leave();return}
  prevPad=!!raw?.buttons?.[1]?.pressed;
  look(dt*(axis('KeyE')-axis('KeyQ')+axis('ArrowRight')-axis('ArrowLeft')+k(2))*1.94,dt*(k(3)+axis('ArrowDown')-axis('ArrowUp'))*1.43);
  let side=jx+axis('KeyD')-axis('KeyA')+k(0),forward=-jy+axis('KeyW')-axis('KeyS')-k(1);
  if(!altitude&&hypot(side,forward)>.035){
   const r=dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')?3.36:1.56)/max(1,hypot(side,forward));
   const n=max(1,Math.ceil(r/.096)),dx=(side*cos(yaw)+forward*sin(yaw))*r/n,dz=(side*sin(yaw)-forward*cos(yaw))*r/n;
   for(let j=0;j<n;j++)if(!move(dx,dz)){
    if(absGreater(dx,dz)){if(!move(dx,0))move(0,dz)}else if(!move(0,dz))move(dx,0);
   }
  }
  aim();U.carPos.value.copy(cam.position);U.carDir.value.set(sin(yaw),0,-cos(yaw));
  U.bike.value=0;U.brakeOn.value=0;climate.e.lights=false;climate.e.bore=climate.e.sunCover=0;
 }
 function absGreater(a,b){return Math.abs(a)>Math.abs(b)}
 function tick(dt){
  if(active){
   if(state.choosing||state.loading||!geo().lakePark)leave();
   else{walk(dt);return true}
  }
  delay=max(0,delay-dt);
  return false;
 }
 function drive(){
  const g=geo();
  if(!g.lakePark||state.choosing||state.tour||state.loading){
    visit.hidden=true;lastCar=null;return
  }
  const p=g.lakePark;
  if(hypot(car.x-lakeX,car.z-lakeZ)>2000){visit.hidden=true;lastCar=null;return}
  const edge=p.nearest(car.x,car.z,true);
  const water=p.shore(car.x,car.z,3.5),limit=!edge||edge.d>edge.seg.width/2+1.1;
  if(lastCar&&(water||limit)&&hypot(car.x-lastCar.x,car.z-lastCar.z)<16){
   car.x=lastCar.x;car.y=lastCar.y;car.z=lastCar.z;car.speed=0;
  }else if(!water&&!limit)lastCar={x:car.x,y:car.y,z:car.z};
  visit.hidden=delay>0||!!car.trailIncident||Math.abs(car.speed)>.2||hud.hidden||
   (hypot(car.x-9798,car.z-488)>152&&hypot(car.x-9751,car.z-150)>100);
 }
 const api={enter,leave,place,walk,tick,drive,sun,look,get active(){return active},get pose(){return {spot,variant,x,y,z,yaw,pitch,fov,altitude}}};
 const initial=query.get('walk');
 if(initial&&geo().lakePark){state.loading=false;enter(initial,Number(query.get('side'))|0);if(query.has('sky'))sun(clamp(Number(query.get('sky'))|0,0,4))}
 return api;
}
