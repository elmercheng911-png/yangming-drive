import * as T from '../vendor/three.module.min.js';
const {abs,min,max}=Math;
import {walker} from './walk.js';
export function houseTour(game){
 const feet=walker();
 const {car,state,cam,controls}=game;
 const button=document.createElement('button'),panel=document.createElement('section');
 button.id='residence';button.hidden=true;panel.id='houseTour';panel.hidden=true;
 panel.innerHTML='<header><small>40 FT HIGH CUBE</small><strong></strong><span>駐車中</span></header><aside hidden><span>W A S D　移動　·　拖曳環視</span><button data-k="KeyA">◀</button><button data-k="KeyW">▲</button><button data-k="KeyS">▼</button><button data-k="KeyD">▶</button></aside><nav></nav><div><button data-sofa>變換客廳</button><button data-return>關門離開　Esc</button></div>';
 document.body.append(button,panel);
 const hints=panel.querySelector('aside');
 const isWalking=()=>active&&!!home?.views[index].walk;
 const label=panel.querySelector('strong'),bar=panel.querySelector('nav'),sofa=panel.querySelector('[data-sofa]'),exit=panel.querySelector('[data-return]');
 let rig,home,index=0,amount=0,bed=0,morph=0,leaving=false,active=false,old,drag,yaw=0,tilt=0;
 const eye=new T.Vector3(),look=new T.Vector3();
 // Keep the three indoor luminaires out of the driving pass.
 const lights=[1.37,5.18,9.4].map(z=>{
   const spot=new T.PointLight(0xffefcd,0,3.42,2);
   spot.position.set(0,3.84,z);return spot
 });
 const name=t=>t.kind==='space'?'星際科技宅':'海濱玻璃宅';
 function select(i){
  if(!active||leaving)return;
  index=(i+home.views.length)%home.views.length;
  const view=home.views[index];
  yaw=0;tilt=view.walk?-.16:0;drag=null;
  home.cut?.(!!view.plan);feet.stop();hints.hidden=!view.walk;
  if(view.walk){bed=0;feet.reset(home.walk)}
  panel.classList.remove('minimal');
  for(const [j,b]of [...bar.children].entries())b.setAttribute('aria-pressed',j===index);
  label.textContent=name(rig)+'  /  '+home.views[index].name;
 }
 function blocked(){
  const t=car.trailer;
  if(!t?.home||!t.root.visible||state.choosing||state.loading||!document.getElementById('panels')?.hidden&&document.getElementById('panels'))return true;
  if(t.parked&&t.pin.distanceTo(car.group.position)>14)return true;
  return false
 }
 function enter(){
  if(active||blocked())return false;
  if(abs(car.speed)>.055||state.tour){controls.say('請先接手並完全停車');return false}
  if(!car.trailer.entryClear()){controls.say('坡度或側面淨空不合，請移至平坦寬闊處');return false}
  rig=car.trailer;home=rig.home;
  if(!home.views.some(v=>v.rig)){
   home.views.push({name:'全車',rig:true,eye:[12.51,4.38,-6.96],look:[0,2.08,2.18],fov:48});
   home.views.push({name:'外廓',facade:true,eye:[12.83,3.18,-6.65],look:[0,2.21,3.94],fov:25.0});
   if(home.cut)home.views.push({name:'剖視',plan:true,eye:[4.47,25.4,5.186],look:[0,2.52,5.186],fov:19.35});
   if(home.walk)home.views.push({name:'步行 F',walk:true,fov:76});
  }
  old={view:state.view,fov:cam.fov,q:cam.quaternion.clone(),p:cam.position.clone(),near:cam.near};
  state.tour=false;state.view=0;
  car.update(0,{gas:0,turn:0,brake:0,hand:true},game.climate.e,0,false);
  rig.pose();rig.root.updateMatrixWorld(true);
  for(const lamp of lights){lamp.color.setHex(rig.kind==='ocean'?0xffdfac:0xdcefff);lamp.visible=false;rig.root.add(lamp)}
  amount=0;leaving=false;active=true;bed=morph=0;home.setLounge?.(0);
  bar.replaceChildren(...home.views.map(({name},i)=>{
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>select(i);return b
  }));
  document.body.classList.add('visiting');sofa.hidden=!home.setLounge;sofa.textContent='變換客廳';
  panel.hidden=false;button.hidden=true;select(0);return true
 }
 function leave(){
  if(!active||leaving)return;
  select(0);leaving=true;bed=0;
 }
 function finish(){
  home.cut?.(false);feet.stop();hints.hidden=true;panel.classList.remove('minimal');
  for(const lamp of lights)lamp.removeFromParent();
  active=false;panel.hidden=true;document.body.classList.remove('visiting');
  cam.up.set(0,1,0);cam.position.copy(old.p);cam.quaternion.copy(old.q);cam.near=old.near;cam.fov=old.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  state.view=old.view;state.tour=false;home.setOpen(0);home.setLounge?.(0);home=rig=null;state.redraw=true;
 }
 function step(dt){
  if(!active)return false;
  if(car.trailer!==rig||abs(car.speed)>.075||state.choosing){finish();return false}
  game.climate.update(dt);
  const dusk=game.climate.e.night;
  for(const lamp of lights){lamp.visible=dusk>.015;lamp.intensity=dusk*2.2}
  amount=min(1,max(0,amount+dt*(leaving?-1.05:.86)));
  morph+=min(dt*1.18,max(-dt*1.18,bed-morph));
  home.setOpen(amount*amount*(3-2*amount),!!home.views[index].facade);home.setLounge?.(morph*morph*(3-2*morph));
  if(leaving&&amount<=0){finish();return true}
  const v=home.views[index];
  if(v.walk){
    if(amount>.97&&morph<.03)feet.advance(dt,yaw);
    feet.place(eye,look);
  }else{
    eye.fromArray(v.eye);look.fromArray(v.look);eye.x=-eye.x;look.x=-look.x;
    if(v.plan){
      eye.sub(look).multiplyScalar(Math.max(1,1.75/cam.aspect)).add(look);
    }
  }
  rig.root.localToWorld(eye);rig.root.localToWorld(look);
  cam.up.set(0,1,0).applyQuaternion(rig.root.quaternion);
  cam.near=.035;cam.fov=v.fov||73;cam.position.copy(eye);cam.lookAt(look);cam.rotateY(yaw);cam.rotateX(tilt);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  return true
 }
 function update(){
   const bad=blocked()||active||document.getElementById('hud').hidden||!document.getElementById('hitch')||document.getElementById('hitch').hidden;
   button.hidden=!!bad;if(bad)return;
   const busy=abs(car.speed)>.055||state.tour;
   button.disabled=busy;button.textContent=busy?'停穩後可參觀':'開門參觀 · '+name(car.trailer)+'  B';
 }
 button.onclick=enter;exit.onclick=leave;
 sofa.onclick=()=>{if(!home?.setLounge)return;bed=1-bed;sofa.textContent=bed?'收回客廳':'變換客廳';select(1)};
 window.addEventListener('keydown',e=>{
  if(!active){
   if(e.code==='KeyB'&&!e.repeat&&!button.hidden&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();enter()}
   return
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.code==='F11')return;
  e.preventDefault();e.stopImmediatePropagation();
  if(isWalking()&&/^Key[WASD]$/.test(e.code)){feet.key(e.code,true);return}
  if(e.repeat)return;
  if(e.code==='Digit0'&&home.walk)select(home.views.findIndex(v=>v.walk));
  if(e.code==='KeyH')panel.classList.toggle('minimal');
  if(e.code==='KeyF'&&home.walk)select(isWalking()?1:home.views.findIndex(v=>v.walk));
  if(['Escape','KeyB'].includes(e.code))leave();
  if(e.code==='ArrowRight')select(index+1);
  if(e.code==='ArrowLeft')select(index-1);
  if(/^Digit[1-9]$/.test(e.code))select(Number(e.key)-1)
 },true);
 window.addEventListener('keyup',e=>feet.key(e.code,false),true);
 window.addEventListener('blur',feet.stop);
 for(const b of hints.querySelectorAll('[data-k]')){
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);feet.key(b.dataset.k,true)};
   b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>feet.key(b.dataset.k,false)
 }
 panel.onpointerdown=e=>{if(e.target!==panel)return;drag=[e.clientX,e.clientY,yaw,tilt];panel.setPointerCapture(e.pointerId)};
 panel.onpointermove=e=>{if(!drag)return;yaw=drag[2]-(e.clientX-drag[0])*.005;tilt=min(1.12,max(-1.12,drag[3]-(e.clientY-drag[1])*.005))};
 panel.onlostpointercapture=panel.onpointerup=()=>{drag=null};
 return {enter,select,leave,step,update,get foot(){return isWalking()?feet.at:null},get index(){return index},get active(){return active},get fraction(){return amount},get mode(){return rig?.kind},get layout(){return morph}}
}