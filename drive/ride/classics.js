// Each motorcycle is assembled in metres. Only the frame hierarchy, shader
// and rider are shared; all paintwork, controls and engine castings use the
// selected model's own geometry.
import {motorcycleFrame} from '../garage/honda.js';
import {build as meteor} from '../garage/meteor350.js';
import {build as superMeteor} from '../garage/super650.js';
import {build as benelli} from '../garage/imperiale.js';
import {build as cb200x} from '../garage/cb200x.js';
import {build as mt800} from '../garage/mt800.js';
import {adventureDisplay} from '../garage/adventure-display.js';
import {instruments} from '../garage/instruments.js';
import {rider} from './rider.js';

import {build as r18,meter as r18Dial} from '../garage/r18.js';
import {build as x350} from '../garage/x350.js';
import {x350TFT} from '../garage/x350TFT.js';
const types={
 x350:{build:x350,name:'Xciting X350',pitch:-.22,meter:x350TFT,front:[0,1.12,-.89]},
 r18:{build:r18,name:'R 18',pitch:-.216,meter:r18Dial},
 cb200x:{build:cb200x,name:'CB200X',pitch:-.221,meter:adventureDisplay,front:[0,1.19,-.703]},
 mt800:{build:mt800,name:'800MT Touring',pitch:-.192,meter:adventureDisplay,front:[0,1.261,-.873]},
 meteor350:{build:meteor,name:'Royal Enfield Meteor 350',pitch:-.235},
 super650:{build:superMeteor,name:'Royal Enfield Super Meteor 650',pitch:-.218},
 benelli:{build:benelli,name:'Benelli Imperiale 400',pitch:-.221}
};
export const classic=id=>(body,materials,helpers,rearMaterial)=>{
 const spec=types[id];
 const bike=motorcycleFrame(body,rearMaterial,id,spec.name,spec.build,spec.meter||instruments);
 const pilot=rider(body,bike),d=bike.data;
 const eye=[0,d.seat[2]+.741,pilot.hip.z],eyePitch=spec.pitch;
 const front=spec.front||[0,d.head[2]+.265,-d.head[1]-.045];
 function update(state){
  bike.update(state);pilot.update(state);
  // Damp the helmet translation to stabilise the view through corners.
  eye[1]=pilot.head.y-.055;
  eye[2]=pilot.hip.z+.22*(pilot.head.z-pilot.hip.z)+(id==='x350'?.088:0);
 }
 function eyeRelief(aspect,fov){
  const [x,z,y,r]=d.mirror;
  const half=Math.max(r,...(d.mirrorOutline||[]).map(p=>Math.abs(p[0])));
  const required=(x+half+.016)/(Math.tan(fov*Math.PI/360)*aspect);
  const depth=(eye[2]+z)*Math.cos(eyePitch)+(y-eye[1])*Math.sin(eyePitch);
  return Math.max(0,Math.min(.88,(required-depth)/Math.cos(eyePitch)));
 }
 return {bike,pilot,eye,eyePitch,eyeRelief,front,frontPitch:-.094,update};
};
