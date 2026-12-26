import * as T from '../vendor/three.module.min.js';
import {tractorChassis} from './tractorChassis.js';
import {tractorCab} from './tractorCab.js';
import {tractorInterior} from './tractorInterior.js';
import {freight,AXLE,PIN,SEAT} from './fortyFoot.js';
import {finishMaterial} from './tractorPaint.js';
import {mobile} from '../mobile.js';

const {sin,cos,atan2,hypot,abs,min,max}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)),wrap=a=>atan2(sin(a),cos(a));
// The fifth wheel passes through the tractor's sprung frame at this point.
// A trailer has its own world transform, even when its legs are down.
import {homeChassis} from './homeChassis.js';
import {ocean} from './ocean.js';
import {frontHardware} from './frontHardware.js';
import {space} from './space.js';
function hitch(body,M,H,variant){
 const rigs=new Map();
 function asset(kind){
  if(!rigs.has(kind)){
   const unit=kind==='cargo'?freight(M,H):homeChassis(M,H);
   if(kind!=='cargo'){
    const layer=new T.Group();layer.name=kind==='ocean'?'Ocean Glass':'Space Residence';
    layer.scale.x=-1;unit.root.add(layer);unit.home=(kind==='ocean'?ocean:space)(layer,M,H);unit.home.setOpen(0);
    frontHardware(unit.root,M,H,kind);
   }
   rigs.set(kind,unit);
  }
  return rigs.get(kind)
 }
 const requested=new URLSearchParams(location.search).get('home');
 let kind=['ocean','space'].includes(requested)?requested:'cargo',freightRig=asset(kind);
 let {root,wheelsets}=freightRig;
 function replace(next,car){
  if(parked||abs(car.speed)>.075||!['ocean','space','cargo'].includes(next)||kind===next)return false;
  const parent=root.parent;
  freightRig.home?.setOpen(0);root.removeFromParent();
  kind=next;freightRig=asset(kind);root=freightRig.root;wheelsets=freightRig.wheelsets;feet=freightRig.legs;
  root.visible=coupled;parent?.add(root);
  if(coupled){pose();freightRig.lighting(true)}
  return true
 }
 let coupled=new URLSearchParams(location.search).get('trailer')!=='0';
 let parked=false,px,pz,yaw,road,wall,obstruction=0;
 const pin=new T.Vector3(),cross=new T.Vector3(),support=new T.Vector3();
 const legs=new T.Vector3();let feet=freightRig.legs;
 const pinLocal=new T.Vector3(0,SEAT,PIN);
 function clearance(x,z,a){
   // A row of overlapping circles follows the container, including the tail
   // sweep beyond the last axle. Use the same indexed barriers as the cab.
   const s=sin(a),c=cos(a);
   let depth=0;
   for(let i=0;i<=13;i++){
     const d=.31+i*.75,xx=x-d*s,zz=z+d*c;
     for(const b of wall(xx,zz)){
       const t=clamp(((xx-b.x)*b.dx+(zz-b.z)*b.dz)/b.lenSq,0,1);
       const dx=xx-b.x-b.dx*t,dz=zz-b.z-b.dz*t;
       depth=max(depth,1.223-Math.sqrt(dx*dx+dz*dz));
     }
   }
   return depth;
 }
 function safety(X,Z,a,tractorYaw,car){
   // Estimate the proposed trailer plane from the road under the pin and bogie.
   // A worsening clash stops the step. Backing out must still be possible.
   const s=sin(a),c=cos(a),x=X-AXLE*s,z=Z+AXLE*c;
   const deck=road.height(X,Z),rear=road.height(x,z);
   const grade=(rear-deck)/AXLE,phi=abs(wrap(a-tractorYaw));
   const threshold=variant==='actros'?.268:variant==='fh16'?.607:.443;
   const fore=road.height(X+sin(tractorYaw)*3,Z-cos(tractorYaw)*3);
   const breakover=max(0,grade+(fore-deck)/3);
   const corner=freightRig.home ? .949*cos(phi)+1.231*sin(phi) : .91*cos(phi)+1.219*sin(phi);
   let deficit=max(0,corner+breakover*3.04+.07-PIN-threshold);
   for(const off of [-1.14,1.14])for(const [d,h] of [[2.44,.368],[5.44,.402],[11.2,.373]]){
     const y=road.height(X-d*s+off*c,Z+d*c+off*s);
     deficit=max(deficit,y+.03-deck-grade*d-h);
   }
   return deficit
 }
 let overlap=0;
 function separation(car){
   const x=car.x-PIN*sin(car.yaw)-px,z=car.z+PIN*cos(car.yaw)-pz;
   return {forward:x*sin(yaw)-z*cos(yaw),right:x*cos(yaw)+z*sin(yaw),
           gap:hypot(x,z),angle:wrap(car.yaw-yaw)};
 }
 function reset(car,geo,walls){
   if(parked&&road===geo){wall=walls;return}
   road=geo;wall=walls;
   if(parked){parked=false;coupled=false}
   root.visible=coupled;
   yaw=car.yaw;px=car.x-PIN*sin(yaw);pz=car.z+PIN*cos(yaw);
   if(!coupled)return;
   obstruction=clearance(px,pz,yaw);
   // When spawning on a bend align the trailer along a clear chord.
   if(obstruction>0){
     for(let i=1;i<11&&obstruction>0;i++)for(const k of [-1,1]){
       const angle=car.yaw+k*i*.052;
       const p=clearance(px,pz,angle);
       if(p<obstruction){yaw=angle;obstruction=p}
     }
   }
   overlap=safety(px,pz,yaw,car.yaw,car);
   pose();
 }
 function pose(){
   if(!coupled)return;
   body.localToWorld(pin.copy(pinLocal));
   // Fit the bogie to the road under both sides, while retaining a rigid box.
   const s=sin(yaw),c=cos(yaw);
   let ground=0,camber=0;
   for(const w of wheelsets){
     const x=w.trackX??=w.hub.position.x;
     w.height=road.height(pin.x+c*x-s*w.z,pin.z+s*x+c*w.z);
     ground+=w.height;camber+=w.height*w.side;
   }
   const pitch=clamp(atan2(pin.y-SEAT-ground/6,AXLE),-.38,.38);
   const roll=clamp(atan2(camber,6.15),-.19,.19);
   root.rotation.set(pitch,-yaw,roll,'YXZ');
   root.position.copy(pin).sub(cross.set(0,SEAT,0).applyQuaternion(root.quaternion));
   root.updateMatrixWorld();
   for(const w of wheelsets){
     // A vertical wheel trace stays on one pavement triangle at grade breaks.
     // Convert the contact back into the pitched box frame before adding radius.
     const p=root.localToWorld(support.set(w.trackX,0,w.z));
     p.y+=clamp(road.height(p.x,p.z)-p.y,-.242,.210);
     root.worldToLocal(p);
     w.hub.position.set(p.x,p.y+w.radius,p.z);
   }
 }
 function toggle(car){
   if(abs(car.speed)>.08)return '請先停穩，再操作拖車';
   if(coupled){
     if(abs(wrap(car.yaw-yaw))>.32)return '請先將車頭與貨櫃拉直再拆卸';
     pose();
     const pads=[-.85,.85].map(x=>{root.localToWorld(legs.set(x,0,2.44));return road.height(legs.x,legs.z)-legs.y});
     if(abs(pads[0]-pads[1])>.11||pads.some(h=>abs(h)>.19))return '請在平坦路面停放，支腿高度不足';
     coupled=false;parked=true;
     freightRig.lighting(false);
     root.localToWorld(legs.set(0,0,2.44));
     feet.position.y=max(...pads);
     return '支撐腳已放下 · 可向前駛離';
   }
   if(parked){
     const d=separation(car);
     if(abs(body.localToWorld(cross.copy(pinLocal)).y-pin.y)>.155&&d.gap<.5)return '鞍座高度差過大';
     if(d.gap>.46||abs(d.right)>.2||abs(d.angle)>.245)
       return d.gap>25?'拖車已停放 · 請駛回牽引銷旁':'請倒車對準牽引銷 · 距離 '+d.gap.toFixed(1)+' m';
   }else{
     coupled=true;reset(car,road,wall);
     if(obstruction>.04){root.visible=coupled=false;return '後方空間不足，請移至寬闊直路'}
   }
   coupled=true;parked=false;
   px=car.x-PIN*sin(car.yaw);pz=car.z+PIN*cos(car.yaw);
   obstruction=clearance(px,pz,yaw);
   freightRig.lighting(true);pose();
   return '40 呎貨櫃已接合 · 支撐腳收起';
 }
 // Rigidly carry the same articulated rig across a change of metre frame.
 // Detached freight stays at its parked position; it does not respawn.
 function transfer(map,dy,geo,walls){
   road=geo;wall=walls;
   if(!coupled&&!parked)return;
   const next=map({x:px,z:pz,yaw});
   px=next.x;pz=next.z;
   if(parked){
     const move=v=>{const q=map(v);v.set(q.x,v.y+dy,q.z)};
     move(root.position);move(pin);
     root.rotation.y-=next.yaw-yaw;root.updateMatrixWorld();
   }
   yaw=next.yaw;
   if(coupled){obstruction=clearance(px,pz,yaw);pose()}
 }
 function advance(car,x,z,a){
   if(!coupled){
     if(!parked)return true;
     // Leave room below the overhang for the tractor frame to back under it.
     const s=sin(yaw),c=cos(yaw);
     for(const d of [-2.3,-1.06,1.63]){
       const dx=x-sin(a)*d-px,dz=z+cos(a)*d-pz;
       const along=dz*c-dx*s,lateral=dx*c+dz*s;
       if(abs(lateral)<2.453&&along>(d>0?.867:-.036)&&along<12.12)return false;
     }
     return true;
   }
   const X=x-PIN*sin(a),Z=z+PIN*cos(a),dx=X-px,dz=Z-pz;
   if(dx*dx+dz*dz<1e-14)return true;
   // Project the old axle centre onto a circle of radius AXLE around the new
   // kingpin. This constraint works for both signed directions of travel.
   const S=sin(yaw),C=cos(yaw);
   const next=yaw+atan2(dx*C+dz*S,AXLE+dx*S-dz*C);
   if(abs(wrap(a-next))>1.19)return false;
   const collision=safety(X,Z,next,a,car);
   if(collision>.004&&collision>overlap+.00001)return false;
   const intrusion=clearance(X,Z,next);
   if(intrusion>.012&&intrusion>obstruction+.00001)return false;
   obstruction=intrusion;overlap=collision;
   const displacement=dx*S-dz*C,delta=next-yaw;
   for(const w of wheelsets)w.rim.rotation.x-=(displacement-w.hub.position.x*delta)/w.radius;
   px=X;pz=Z;yaw=next;
   return true;
 }
 function entryClear(){
   if(!freightRig.home||!road||!wall)return false;
   // Keep the deployed staircase and walking floor within the stabiliser range.
   if(abs(root.rotation.x)>.085||abs(root.rotation.z)>.065)return false;
   const v=new T.Vector3(),wide=kind==='space';
   const [inside,outside,front,back]=freightRig.home.walk?.stairs??(wide?[1.20,2.65,4.71,5.69]:[1.205,2.425,5.14,6.02]);
   root.updateMatrixWorld(true);
   for(let j=0;j<=5;j++)for(let i=0;i<=10;i++){
     const x=-(inside+(outside-inside)*j/5),z=front+(back-front)*i/10;
     root.localToWorld(v.set(x,0,z));
     for(const b of wall(v.x,v.z)){
       const t=clamp(((v.x-b.x)*b.dx+(v.z-b.z)*b.dz)/b.lenSq,0,1);
       if(hypot(v.x-b.x-b.dx*t,v.z-b.z-b.dz*t)<.17)return false;
     }
     if(j===5&&abs(road.height(v.x,v.z)-v.y)>.13)return false;
     if(road.island){
       const h=road.near(v.x,v.z,16,v.y);
       if(!h||h.tunnel||h.bridge||h.d>h.w*.5+.52)return false
     }
   }
   return true
 }
 function status(car){
   if(coupled)return '拆卸拖車';
   if(!parked)return '掛上貨櫃';
   const d=separation(car);
   if(d.gap<=.46&&abs(d.right)<=.2&&abs(d.angle)<=.245)return '接回拖車';
   if(d.gap>25)return '拖車相距 '+Math.round(d.gap)+' m';
   return (abs(d.right)>.26?(d.right>0?'向左':'向右'):abs(d.angle)>.32?'回正':d.forward>0?'倒車':'前進')+' '+d.gap.toFixed(1)+' m';
 }
 return {get attached(){return coupled},get parked(){return parked},get yaw(){return yaw},get pin(){return pin},
         get root(){return root},get kind(){return kind},get home(){return freightRig.home},
         get feet(){return feet},get wheelsets(){return wheelsets},preview(k){return asset(k).root},replace,
         entryClear,configure(on){if(!parked)coupled=!!on},advance,reset,toggle,status,pose,transfer,lighting(){freightRig.lighting(coupled)}};
}

// Each main mirror shows a magnified crop of its own wider auxiliary view.
// Keep the tractor and trailer in both images, excluding only mirror glass.
function optics(mirrors){
 let frame=0;
 const eye=new T.Vector3(),axis=new T.Vector3(),quat=new T.Quaternion(),face=new T.Vector3();
 const views=mirrors.map(({side,mesh,wide,source})=>{
   const target=new T.WebGLRenderTarget(mobile?156:384,mobile?240:592);
   const camera=new T.PerspectiveCamera(68,384/592,.055,3600);
   const surfaces=[];
   function equip(panel,sx,sy,cy){
     if(!panel)return;
     const paint=new T.MeshBasicMaterial({map:target.texture,side:T.DoubleSide,color:0xdce6e8});
     const uv=panel.geometry.attributes.uv;
     for(let i=0;i<uv.count;i++)uv.setXY(i,.5-(uv.getX(i)-.5)*sx,cy+(uv.getY(i)-.5)*sy);
     uv.needsUpdate=true;
     panel.material=paint;panel.castShadow=false;panel.receiveShadow=false;surfaces.push(panel);
   }
   equip(mesh,.46,.54,.58);equip(wide,.98,.56,.425);
   return {side,mesh,source,camera,target,surfaces};
 });
 const project=new T.Vector3();
 function render(r,scene,body,cam,full){
   const first=!frame++;
   for(const v of views)for(const panel of v.surfaces)panel.visible=false;
   const saved=r.getRenderTarget();
   try{
     body.getWorldQuaternion(quat);
     for(const {side,mesh,source,camera,target} of views){
       if(!first&&!full&&((frame&1)===(side>0?1:0)))continue;
       (source||mesh).getWorldPosition(eye);
       // Keep the off-screen mirror warm at a lower cadence.
       if(!first&&frame%6&&abs(project.copy(eye).project(cam).x)>1.21)continue;
       camera.position.copy(eye).add(face.set(.03*side,0,.089).applyQuaternion(quat));
       // Offset toward the shoulder, retaining the flank as a reference.
       axis.set(.111*side,-.196,1).applyQuaternion(quat);
       camera.up.set(0,1,0).applyQuaternion(quat);
       camera.lookAt(face.copy(eye).addScaledVector(axis,6));
       r.setRenderTarget(target);r.render(scene,camera);
     }
   }finally{
     r.setRenderTarget(saved);
     for(const v of views)for(const panel of v.surfaces)panel.visible=true;
   }
   return true;
 }
 render.dispose=()=>views.forEach(v=>v.target.dispose());
 return render;
}
import {tractorCab as fhCab} from './fh16Cab.js';
import {tractorInterior as fhCockpit} from './fh16Interior.js';
import {tractorCab as mbCab} from './actrosCab.js';
import {tractorInterior as mbCockpit} from './actrosInterior.js';
export function make770(body,M,H,variant='scania'){
 if(typeof variant!=='string')variant='scania';
 const fh=variant==='fh16',mb=variant==='actros';
 M.paint.color.setHex(0x86152b);M.paint.metalness=.49;M.paint.roughness=.246;M.paint.clearcoat=.94;
 M.paint.color.setHex(fh?0x10345f:mb?0x98a3ae:0x86152b);
 const gear=tractorChassis(body,M,H,variant),shell=(fh?fhCab:mb?mbCab:tractorCab)(body,M,H),cab=(fh?fhCockpit:mb?mbCockpit:tractorInterior)(body,M,H);
 const trailer=hitch(body,M,H,variant);
 const renderMirrors=optics(shell.mirrors);
 return {finish:finishMaterial(M.paint,variant),wheels:gear.wheels,eye:cab.eye,eyePitch:cab.eyePitch,front:[0,2.23,fh?-3.65:-3.49],frontPitch:-.14,
   wheelbase:3.75,track:2.05,trailer,renderMirrors,update(state){
     const attached=trailer.attached;
     shell.update?.(state);
     cab.update({...state,attached});
     if(!state.env.studio)trailer.pose();
     gear.update?.({attached:state.env.studio?state.env.haul:attached,trailer:trailer.root});
   }};
}
