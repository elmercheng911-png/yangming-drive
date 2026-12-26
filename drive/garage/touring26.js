// Local units are metres in the builders' [right, forward, up] frame.
// All moving details live in the existing wheel / fork / body batches.
// Only the clear outer optical shell is blended, one draw per motorcycle.
import * as T from '../vendor/three.module.min.js';
import {rod,grid,bright,enamel,gasket,graphite,silver,torus,tau,PI,sin,cos} from './forms.js';
export const compact=()=>typeof location!=='undefined'&&(new URLSearchParams(location.search).get('mobile')==='1'||(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches)||/iPhone|iPod|iPad|Android/i.test(globalThis.navigator?.userAgent));
const dense=()=>!compact();
export function bead(y,z,r,w,angle,radial=true){
 const direction=[0,cos(angle),sin(angle)];
 const p=(x,h)=>[x,y+h*direction[1],z+h*direction[2]];
 const stem=radial?0:w*.7;
 rod(p(stem,r-.012),p(stem,r-.032),.0035,gasket,8);
 rod(p(stem,r-.019),p(stem,r-.025),.0046,silver,6);
 rod(p(stem,r-.032),p(stem,r-.041),.004,enamel,8);
 for(const side of [-1,1]){
  torus([side*w,y,z],r-.004,.00135,graphite,'x',dense()?60:32,5);
  if(dense())torus([side*w,y,z],r-.002,.00068,bright,'x',64,5);
 }
}
// Encoder slots lie on a rotating ring. The reading head stays on the fork.
export function encoder(x,y,z,r,count){
 const p=(a,b,h)=>[x+h,y+b*cos(a),z+b*sin(a)];
 const s=Math.sign(x);
 grid(count*2,1,(u,v)=>p(u*tau,r+.009*v,-.0007*s),graphite,x<0);
 for(let k=0;k<count;k++){
  const a=tau*k/count,b=a+tau*.49/count;
  grid(1,1,(u,v)=>p(a+u*(b-a),r+.0006+.0078*v,.0002*s),gasket,x<0,false);
 }
}
const glassProfile={
 r18(u,v){
  const a=tau*u,r=.088*v;
  return [r*cos(a),.701+.018+.023*(1-v*v),.877+r*sin(a)];
 },
 cb200x(u,v){
  const a=2*u-1,b=Math.abs(a),z=.797+v*(.125+.032*b)+b*(1-v)*.017;
  const w=v<.56?.053+v*.05:.081+.049*(v-.56);
  const x=a*w;
  return [x,.673-(z-.864)*.463-1.8*x*x+.021+.004*(1-b*b),z];
 },
 mt800(u,v){
  const a=2*u-1,b=Math.abs(a),x=a*(.151-.009*v);
  const z=.957+.028*b*b+v*(.053+.038*Math.max(0,(b-.32)/.68));
  return [x,.748-.045*b*b-.013*v+.003*sin(v*PI),z];
 },
 gogoro(u,v){
  const a=tau*u,h=v*.048;
  return [v*(.099*Math.sign(cos(a))*Math.min(1,Math.abs(cos(a))*6)+.048*cos(a)),.61+.023*(1-v*v),.829+h*sin(a)];
 }
};
export function touring26(id,shell,rig,M,helpers){
 const bike=rig?.bike,profile=glassProfile[id];
 if(!bike||!profile)return;
 // Groove geometry in the original meshes was laid on top of the nominal
 // tyre, leaving raised tips below the contact patch. Bring these back to
 // the rolling radius at every angular position, before the first render.
 for(const front of [true,false]){
  const wheel=bike.root.getObjectByName(front?'front':'rear');
  const r=bike.data.radii[front?0:1];
  const z=(front?-.5:.5)*bike.data.wheelbase;
  const pos=wheel.geometry.attributes.position.array;
  for(let i=0;i<pos.length;i+=3){
   const dy=pos[i+1]-r,dz=pos[i+2]-z,r2=dy*dy+dz*dz;
   if(r2<=r*r)continue;
   const k=r/Math.sqrt(r2);
   pos[i+1]=r+k*dy;pos[i+2]=z+k*dz;
  }
 }
 // The paint, housings and projector internals also work in the light version.
 // Skip a second transparent layer on mobile.
 if(compact())return;
 const positions=[],triangles=[];
 const polar=id==='r18'||id==='gogoro';
 const nu=polar?52:24,nv=polar?7:9;
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const [x,y,z]=profile(i/nu,j/nv);
  const b=positions.length/3;positions.push(x,z,-y);
  if(!i||!j)continue;
  const a=b-nu-2;
  if(polar){
   if(j>1)triangles.push(a,a+1,b);
   triangles.push(a,b,b-1);
  }else triangles.push(a,b,a+1,a,b-1,b);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setIndex(triangles);geo.computeVertexNormals();
 const lens=new T.MeshPhysicalMaterial({
  color:0x899eab,roughness:.097,metalness:.045,transparent:true,opacity:.115,
  depthWrite:false,clearcoat:1,clearcoatRoughness:.075,ior:1.48,side:T.FrontSide
 });
 const cover=new T.Mesh(geo,lens);
 cover.name='Optics · '+id;cover.receiveShadow=true;
 (id==='r18'?bike.fork:bike.root).add(cover);
}
