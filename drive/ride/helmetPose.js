import {Euler,MathUtils,Quaternion,Vector3} from '../vendor/three.module.min.js';

const {clamp,smoothstep}=MathUtils;
const {abs,atan2,cos,hypot,PI,sin,tan}=Math;

// Exact critically damped response to this frame's target. Frequencies are
// in rad/s, displacements in metres or radians, time in seconds.
function spring(w){
 let x=0,velocity=0;
 return {
  set(value){x=value;velocity=0},
  step(target,dt,travel=0){
   const error=x+travel-target,k=velocity+w*error,decay=Math.exp(-w*dt);
   x=target+(error+k*dt)*decay;
   velocity=(velocity-w*k*dt)*decay;
   return x;
  }
 };
}

// Called after the bike has placed the eye for this particular motorcycle.
// No previous camera transform is fed back into the next frame.
export function createHelmetPose(){
 const load=spring(19),look=spring(23),roll=spring(28),grade=spring(24),height=spring(36);
 const offset=new Vector3(),rotation=new Euler(),temp=new Quaternion();
 let id,lastX,lastZ,lastY,lastSpeed,lastYaw,phase=0;
 function reset(){id=null;phase=0}
 function update(camera,car,dt){
  const {vehicle,x,y,z,speed,yaw,lean,group}=car;
  const pitch=group.rotation.x;
  const dyaw=atan2(sin(yaw-lastYaw),cos(yaw-lastYaw));
  const distance=hypot(x-lastX,z-lastZ);
  // Don't interpret a vehicle change, respawn or resumed tab as an impact.
  if(vehicle!==id||!(dt>0&&dt<=.12)||abs(dyaw)>.6||
     distance>1.2+Math.max(abs(lastSpeed),abs(speed))*dt||abs(y-lastY)>1+.7*distance){
   reset();id=vehicle;
   grade.set(pitch);height.set(camera.position.y);roll.set(lean);
   look.set(0);load.set(0);
   lastSpeed=speed;
   dt=0;
  }
  // Read actual speed and changes of heading, including engine braking,
  // low grip and coasting on grades. Positive yaw is right; forward is -Z.
  const g=load.step(dt?clamp((speed-lastSpeed)/(9.81*dt),-1.15,.8):0,dt);
  const rate=dt?dyaw/dt:0;
  const steer=speed*tan(car.steer)/car.wheelbase;
  const lead=look.step(clamp(.19*rate+.042*steer,-.13,.13)*smoothstep(speed,.6,5),dt);
  const bank=roll.step(lean,dt);
  // Follow sustained climbs immediately. Only the residual movement of the
  // suspended eye goes through the neck spring, never the full climb/descent.
  const rise=dt?distance*Math.sign(speed)*tan(pitch):0;
  const bounce=clamp(height.step(camera.position.y,dt,rise)-camera.position.y,-.046,.046);
  const tilt=clamp(grade.step(pitch,dt)-pitch,-.076,.076);

  // Four-stroke cycle. Attenuate high frequencies before they alias into
  // low-frequency judder at lower frame rates. No combustion pulse on an EV.
  const cycles=car.dimensions.electric?0:(car.rpm||0)*dt/120;
  phase=(phase+cycles)%1;
  const pulse=sin(phase*2*PI)*(1-smoothstep(cycles,.22,.49));
  const buzz=pulse*(vehicle==='mt800'||vehicle==='super650'?.00010:.00016);
  // Small chin mount offset, neck compression and forward shift on braking.
  offset.set(.15*lead+clamp((lean-bank)*.16,-.035,.035),
             -.023-.014*abs(g)+.8*bounce+.65*buzz,-.019+.042*g);
  camera.position.add(offset.applyQuaternion(group.quaternion));

  // Preserve per-model sightline and fork dive from frame(). Replace the
  // stock 37% bank with a damped partial horizon lock; lead around world up.
  camera.quaternion.premultiply(temp.copy(group.quaternion).invert());
  rotation.set(pitch+.83*tilt+.023*g+buzz,-yaw-lead,.30*bank-.37*lean,'YXZ');
  camera.quaternion.premultiply(temp.setFromEuler(rotation)).normalize();
  lastSpeed=speed;lastYaw=yaw;lastX=x;lastY=y;lastZ=z;
 }
 return {update,reset};
}
