import {trialSpawn} from '../ride/helmetTrial.js';

// Stations use the 3D route distance from Hualien. An observer stands just
// inside the rail. Targets are waterline samples, not points on the road.
const overlooks=[
 ['長春橋',23516,[2036.59,78.47,7148.01],[2073.01,50.36,7131.64]],
 ['寧安橋',25529,[848.46,103.57,5777],[873.47,81.21,5799.16]],
 // Distinguish the approach and the old trail in metre-based links.
 ['燕子口東',29573,[-2403.39,245.84,5723.38],[-2351,198,5662]],
 ['靳珩隧道西',30958,[-3608.05,268.8,5843.17],[-3604.11,231.61,5791.58]],
 ['流芳橋',32084,[-4586.45,290.7,5696.56],[-4596.76,254.83,5752.27]],
 ['九曲洞東',32723,[-5077.32,306.46,6030.91],[-4994.65,265,5983.67]],
 ['九曲洞西',34074,[-6247.83,342.29,5894.89],[-6171.4,296.98,5903.63]],
 ['慈母橋',35621,[-7293.96,372.88,5194.44],[-7252.59,333.8,5230.4]],
 ['稚暉橋',38687,[-9662.82,445.35,4749.82],[-9582,420.04,4797]]
].map(([name,m,eye,target])=>({name,m,eye,target}));

export function setupVistas(game,controls){
 const {geo:g,car,cam,state}=game;
 const points=overlooks.concat(g.trailViews||[]).sort((a,b)=>a.m-b.m).map(p=>{
  const [x,y,z]=p.target,d=Math.hypot(x-p.eye[0],z-p.eye[2]);
  const lift=p.name.includes('步道') ? .09 : .19;
  return {...p,look:[x,y+d*lift,z],spawn:trialSpawn(g,g.stations,p.m)};
 });
 const $=id=>document.getElementById(id),panels=$('panels');
 const style=document.createElement('style');
 style.textContent=`
  #route .vistaLabel{display:flex;align-items:center;justify-content:space-between;gap:6px}
  #vistaPicker{flex:1;min-width:0;max-width:78%;border:1px solid #ffce8766;background:#292c27;color:var(--gold);font-weight:500;font-size:14px;line-height:1.3;font-family:inherit;border-radius:10px;min-height:40px;padding:0 8px;cursor:pointer}
  #vistaBar{z-index:2;top:calc(var(--top) + 56px);left:50%;transform:translateX(-50%);height:48px;gap:0;padding:0 4px;font-size:14px;pointer-events:auto}
  #vistaBar button{padding:0 12px;min-width:44px;line-height:1.2}
  #vistaBar .stepView{color:var(--gold);font-size:24px}
  #vistaBar span{color:var(--gold);font-weight:600;margin-right:10px}
  #vistaBar small{font-size:11px;opacity:.8;margin-left:6px}
  body.touch #vistaBar small{display:none}
  @media(max-width:760px),(max-height:580px){
   #vistaBar{top:26%;font-size:13px;height:44px;padding:0}
   #vistaBar button{padding:0 6px}
   #vistaPicker{font-size:16px}
  }`;
 document.head.append(style);
 const picker=document.createElement('select'),label=$('starts').previousElementSibling;
 picker.id='vistaPicker';picker.setAttribute('aria-label','太魯閣峽谷觀景點');
 picker.add(new Option('停車看峽谷 · 選擇觀景點',''));
 for(const p of points)picker.add(new Option(p.name+' · '+(p.m/1000).toFixed(2)+' km',String(p.m)));
 label.classList.add('vistaLabel');label.append(picker);
 picker.onchange=()=>{
  const m=picker.value;
  if(!m)return;
  picker.value='';picker.blur();controls.show();show(+m);
 };
 const bar=document.createElement('div');
 bar.id='vistaBar';bar.className='bar';bar.hidden=true;
 bar.setAttribute('role','group');bar.setAttribute('aria-label','太魯閣觀景');
 bar.innerHTML='<button class="stepView" aria-label="上一個觀景點" title="上一站 [">‹</button><button><span aria-live="polite"></span><b></b><small>F</small></button><button class="stepView" aria-label="下一個觀景點" title="下一站 ]">›</button>';
 const [prev,toggle,next]=bar.children,caption=toggle.querySelector('span'),action=toggle.querySelector('b');
 $('hud').append(bar);
 let current=null,nearby=null,displayed=null,parked=false,anchorX=0,anchorZ=0;
 const screen=$('world');
 let grip=null,yaw=0,pitch=0,zoom=0,rideFov=cam.fov;
 const limit=(v,r)=>Math.max(-r,Math.min(v,r));
 screen.addEventListener('pointerdown',e=>{
  if(!current||!panels.hidden||grip||e.button!==0)return;
  grip={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
  screen.setPointerCapture(e.pointerId);
  e.stopImmediatePropagation();
 },true);
 screen.addEventListener('pointermove',e=>{
  if(!current||e.pointerId!==grip?.id)return;
  const k=cam.fov*Math.PI/180/Math.max(1,screen.clientHeight);
  yaw=limit(grip.yaw+(e.clientX-grip.x)*k,1.14);
  pitch=limit(grip.pitch+(e.clientY-grip.y)*k,.76);
  e.stopImmediatePropagation();
 },true);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])
  screen.addEventListener(name,e=>{if(e.pointerId===grip?.id)grip=null},true);
 screen.addEventListener('wheel',e=>{
  if(!current||!panels.hidden||e.ctrlKey)return;
  e.preventDefault();zoom=Math.max(-25,Math.min(14,zoom+e.deltaY*.044));
 },{passive:false});
 function refresh(){
  const p=current||nearby;
  if(p!==displayed||parked!==!!current){
   displayed=p;parked=!!current;
   if(p)caption.textContent=p.name;
   action.textContent=current?'返回騎乘':'停車觀景';
   prev.hidden=next.hidden=!current;
  }
  const hidden=!p||!panels.hidden||state.loading||state.choosing;
  if(bar.hidden!==!!hidden)bar.hidden=!!hidden;
 }
 function show(m,move=true){
  const p=points.reduce((a,b)=>Math.abs(a.m-m)<=Math.abs(b.m-m)?a:b);
  if(move){
   car.reset(p.spawn);
   state.spawn=Math.max(0,g.spawns.findLastIndex(s=>g.stations[s.index]<=p.m));
  }
  game.trial?.release();
  if(!current)rideFov=cam.fov;
  yaw=pitch=zoom=0;grip=null;
  state.tour=state.arrived=false;
  current=p;state.gorge=true;car.speed=0;
  anchorX=car.x;anchorZ=car.z;
  refresh();after();
  return p;
 }
 function hide(){
  if(!current)return;
  current=null;state.gorge=false;car.group.visible=true;nearby=null;
  cam.up.set(0,1,0);grip=null;
  cam.fov=rideFov;cam.updateProjectionMatrix();
  refresh();
 }
 function cycle(dir){
  if(current)show(points[(points.indexOf(current)+dir+points.length)%points.length].m);
 }
 function switchView(){
  if(current)hide();
  else if(nearby)show(nearby.m);
  else controls.show('route');
 }
 prev.onclick=()=>cycle(-1);next.onclick=()=>cycle(1);toggle.onclick=switchView;
 window.addEventListener('keydown',event=>{
  if(game.geo!==g||!panels.hidden||state.loading||event.repeat||event.altKey||event.ctrlKey||event.metaKey||event.isComposing)return;
  if(event.code==='KeyF')switchView();
  else if(current&&event.code==='BracketLeft')cycle(-1);
  else if(current&&event.code==='BracketRight')cycle(1);
  else if(current&&['KeyR','KeyT','KeyC','KeyG','Escape'].includes(event.code))hide();
 });
 function before(input){
  if(!current)return;
  if(input.gas>.15||state.tour||Math.hypot(car.x-anchorX,car.z-anchorZ)>3){hide();return}
  car.speed=0;
 }
 function after(){
  if(current){
   const p=current;
   car.group.visible=false;
   cam.position.fromArray(p.eye);cam.up.set(0,1,0);cam.lookAt(...p.look);
   if(yaw)cam.rotateOnWorldAxis(cam.up,yaw);
   if(pitch)cam.rotateX(pitch);
   cam.fov=(cam.aspect<1?65:56)+zoom;
   cam.updateProjectionMatrix();cam.updateMatrixWorld();
  }else{
   nearby=null;
   let best=105*105;
   for(const p of points){
    const d=(p.spawn.x-car.x)**2+(p.spawn.z-car.z)**2;
    if(d<best&&Math.abs(p.spawn.y-car.y)<18){best=d;nearby=p}
   }
  }
  refresh();
 }
 // Changing the vehicle or selecting a normal departure ends the stop.
 $('starts').addEventListener('click',hide,true);
 for(const id of ['vehiclebtn','viewname','views','trialReset'])$(id)?.addEventListener('click',hide,true);
 const query=new URLSearchParams(location.search);
 if(query.get('gorge')==='1')show(Number(query.get('at'))||29574);
 return {before,after,show,hide,points,get current(){return current}};
}
