// Angles are relative to the fresh vehicle camera, never fed into the
// steering or navigation inputs. Right and down are positive on a DS4.
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const up={x:0,y:1,z:0};
const response=v=>v*(.56+.44*Math.abs(v));
const modeKey='yangming.rightStick';
export function padLook(game,menu){
 const {state,car,cam}=game;
 let device='',view=state.view,x=0,y=0,yaw=0,pitch=0,wait=false;
 const q=cam.quaternion.clone();
 try{if(localStorage.getItem(modeKey)==='free')menu.value='free'}catch{}
 function reset(){
  wait=!!(x||y);x=y=yaw=pitch=0;
 }
 menu.onchange=()=>{
  reset();menu.blur();
  try{localStorage.setItem(modeKey,menu.value)}catch{}
 };
 function sample(id,input,recenter){
  if(device!==id||view!==state.view){
   reset();device=id;view=state.view;
  }
  if(!id||state.choosing||state.loading||state.gorge||state.lake){
   reset();return;
  }
  const {lookX,lookY}=input;
  if(recenter||input.buttons[11]){
   if(recenter)game.trial?.centerHead();
   reset();wait=true;return;
  }
  if(!lookX&&!lookY)wait=false;
  if(wait)return;
  if((lookX||lookY)&&!x&&!y)game.trial?.centerHead();
  x=lookX;y=lookY;
 }
 function apply(dt,geo){
  if(!device||view!==state.view||(!x&&!y&&!yaw&&!pitch))return;
  const lower=view===3?-.54:view===0?-.46:-1.18,upper=view===3?.595:view===0?1.03:.94;
  if(menu.value==='free'){
   // Integrate in radians/second for frame-rate independent panning.
   yaw+=response(x)*dt*3.28;
   if(Math.abs(yaw)>Math.PI)yaw-=Math.sign(yaw)*Math.PI*2;
   pitch=clamp(pitch+response(y)*dt*1.94,lower,upper);
  }else{
   const k=1-Math.exp(-dt*(x||y?15:11));
   yaw+=(response(x)*Math.PI-yaw)*k;
   pitch+=(response(y)*(y>0?upper:-lower)-pitch)*k;
   if(!x&&!y&&Math.abs(yaw)+Math.abs(pitch)<.0001){yaw=pitch=0;return}
  }
  if(view===1||view===2){
   // Use the helmet's neck pivot in the cockpit. Yaw about the horizon
   // so a banked bike can still look sideways without looking at the sky.
   if(view===1){cam.translateY(-.115);cam.translateZ(.078)}
   cam.rotateOnWorldAxis(up,-yaw);
   cam.rotateX(-pitch);
   if(view===1){cam.translateY(.115);cam.translateZ(-.078)}
   return;
  }
  orbit(geo,yaw,pitch);
 }
 function orbit(geo,yaw,pitch){
  if(state.view===3){car.drone.orbit(car,yaw,pitch);return}
  if(state.view!==0)return;
  // Keep the default centered framing until the player moves the camera.
  const pos=cam.position,dx=pos.x-car.x,dz=pos.z-car.z;
  const pivot=car.y+(car.trailer?1.95:car.bike?1.02:.89),dy=pos.y-pivot;
  const radius=Math.hypot(dx,dz,dy),bearing=Math.atan2(dx,dz)-yaw;
  const elevation=clamp(Math.atan2(dy,Math.hypot(dx,dz))+pitch,-.39,1.39);
  const r=radius*Math.cos(elevation);
  const ox=r*Math.sin(bearing),oz=r*Math.cos(bearing);
  let lift=radius*Math.sin(elevation);
  // Check the line to the target too, especially on a mountain hairpin.
  for(let i=1;i<=6;i++){
   const f=i/6;
   lift=Math.max(lift,(geo.height(car.x+f*ox,car.z+f*oz)+(i===6?.51:.32)-pivot)/f);
  }
  pos.set(car.x+ox,pivot+lift,car.z+oz);
  q.copy(cam.quaternion);
  cam.lookAt(car.x,pivot,car.z);
  const f=Math.min(1,Math.hypot(yaw,pitch*2)/.65);
  cam.quaternion.slerp(q,1-f*f*(3-2*f));
 }
 return {sample,apply,reset,orbit};
}
