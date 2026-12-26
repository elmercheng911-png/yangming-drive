// The game and the garage build the same 1:1 CB350 and use the same meter.
import {honda} from './garage/honda.js';
import {rider} from './ride/rider.js';

export function makeCB350(body,materials,helpers,rearMaterial){
  const bike=honda(body,rearMaterial);
  const pilot=rider(body,bike);
  const eye=[0,1.538,.342];
  function update(state){
    bike.update(state);
    pilot.update(state);
    // Retain an upright sightline and steady the camera as the rider subtly
    // leans forward at speed. A small rearward offset accommodates the lens.
    const v=Math.min(1,Math.abs(state.speed||0)/28);
    eye[1]=1.538-.011*v;
    eye[2]=.342-.014*v;
  }
  const eyePitch=-.202;
  function eyeRelief(aspect,fov){
    const [x,z,y,r]=bike.data.mirror;
    // Keep both mirrors inside a narrow frame with the handlebars centered.
    const required=(x+r+.015)/(Math.tan(fov*Math.PI/360)*aspect);
    const depth=(eye[2]+z)*Math.cos(eyePitch)+(y-eye[1])*Math.sin(eyePitch);
    return Math.min(.55,Math.max(0,(required-depth)/Math.cos(eyePitch)));
  }
  return {bike,pilot,eye,eyePitch,eyeRelief,front:[0,1.168,-.614],frontPitch:-.096,update};
}
