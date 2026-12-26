import * as T from '../vendor/three.module.min.js';
import {track,terrace,access} from './ridgeRelief.js';
import data from './xiaoyouRoad.js';
const V=T.Vector3,{sin,cos,PI,min,max,hypot}=Math;

// Lower rest stop on the original road. East is +X, south is +Z.
// Keep the motor spur separate from the decommissioned footbridge.
export function bridgePark({beam,piece,post,sign,metal,stone,cats,barriers,vertex,pos,tri}){
 const timber=0x594335,pale=0xc4c1ac,ash=0x84827a,ink=0x343638;
 const q=(x,z,h=0)=>new V(x,terrace(x)+h,z);
 const plumb=(a,h)=>a.clone().add(new V(0,h,0));
 function guard(a,b){barriers.push([a.x,a.z,b.x,b.z])}
 function fence(a,b,step=2.35){
  const n=Math.ceil(a.distanceTo(b)/step);
  for(let i=0;i<n;i++)post(a.clone().lerp(b,i/n),1.03,.152,timber,undefined);
  for(const h of [.42,.89])beam(plumb(a,h),plumb(b,h),.098,.098,timber,undefined,true);
 }
 function asphalt(a,b,c,d){
  const j=pos.length/3;
  for(const p of [a,b,c,d])vertex(p,0,3.3,4,83811);
  tri.push(j,j+1,j+2,j+1,j+3,j+2);
 }
 function seam(a,b,w=.095,c=0xe5e2ce){beam(a,b,w,.012,c)}
 for(let i=6;i<access.length;i++){
  const [x,y,z]=access[i],[u,v,t]=access[i-1];
  const A=(d,h)=>new V(u,v+h,t+d),B=(d,h)=>new V(x,y+h,z+d);
  // Red no-parking line and narrow drain on the hillside.
  if(i>8&&x< -3588.5){
   seam(A(2.8,.043),B(2.8,.043),.13,0xb15547);
   beam(A(3.08,-.13),B(3.08,-.13),.24,.63,0x9a9788);
   guard(A(3.04,0),B(3.04,0));
  }
  if(x> -3632&&x< -3592){
   beam(A(-3.4,-.13),B(-3.4,-.13),.87,.56,ash);
   fence(A(-3.35,.15),B(-3.35,.15));guard(A(-3.38,0),B(-3.38,0));
   seam(A(-2.79,.044),B(-2.79,.044),.11,0xc85541);
  }
 }
 // A short slashed island and two directional arrows at the split.
 const splitter=(i,d=0,h=0)=>{
  const [x,y,z]=data.route[i],b=data.route[i+1];
  const len=hypot(x-b[0],z-b[2]),offset=data.widths[i]*.5+d;
  return new V(x+(z-b[2])*offset/len,y+.06+h,z+(b[0]-x)*offset/len);
 };
 for(let i=123;i<127;i++){
  const c=splitter(i,-.02);
  post(c,.691,.097,0x9d855a,metal);
  post(plumb(c,.534),.076,.102,0xffefb9,cats);
  seam(splitter(i,-.47),splitter(i+1,-.47),.12);
  seam(splitter(i,-.46),splitter(i+1,.12),.18);
  beam(splitter(i,.04,-.151),splitter(i+1,.04,-.151),.95,.288,0x8b877f);
 }
 for(const k of [-1,1]){
  const arrow=(s,t)=>new V(-3623+k*s,723.70+.04*(k*s),-1730.68+k*1.38+t);
  seam(arrow(-1.68,0),arrow(.74,0),.185);
  for(const side of [-1,1])seam(arrow(.18,side*.43),arrow(1.43,0),.22);
 }
 // Accessible loop, graduated to meet the shoulder. Grass island remains
 // open in the centre, with a rail on the ravine side.
 const loop=[[-3594,-1731.56],[-3588,-1734.1],[-3582,-1740.3],[-3579.1,-1741.75],[-3575.3,-1741.96],[-3570.4,-1740.8],[-3568,-1738.55],[-3567,-1732.3]];
 const sideAt=(j,d,h)=>{
  const a=loop[max(0,j-1)],b=loop[min(j+1,loop.length-1)],dx=b[0]-a[0],dz=b[1]-a[1],k=d/hypot(dx,dz);
  return q(loop[j][0]-k*dz,loop[j][1]+k*dx,h);
 };
 for(let i=1;i<loop.length;i++){
  const f=(d,h)=>sideAt(i-1,d,h),b=(d,h)=>sideAt(i,d,h);
  asphalt(f(-2.42,.066),f(2.42,.066),b(-2.42,.066),b(2.42,.066));
  beam(f(-3.03,-.12),b(-3.03,-.12),1.47,.62,ash);
  seam(f(-2.14,.095),b(-2.14,.095),.128,0xbf4e3b);
  if(i<loop.length-1){fence(f(-3.42,.19),b(-3.42,.19));guard(f(-3.13,0),b(-3.13,0))}
  if(i>1&&i<loop.length-1)beam(f(2.36,-.06),b(2.36,-.06),.18,.46,0x686863);
 }
 // Nine perpendicular scooter bays and the signed access aisle.
 for(let i=0;i<=9;i++){
  const x=-3587.6+1.32*i;
  if(i<9)asphalt(q(x,-1729.05,.048),q(x,-1726.42,.048),q(x+1.32,-1729.05,.048),q(x+1.32,-1726.42,.048));
  seam(q(x,-1729.04,.083),q(x,-1726.44,.083));
 }
 seam(q(-3587.6,-1726.45,.087),q(-3575.72,-1726.45,.087));
 const bay=(x,z,h=0)=>q(-3556+x,-1733.23+z-.22*x,h);
 beam(bay(-2.85,0,.068),bay(2.85,0,.068),2.54,.05,0x264776);
 for(const k of [-1,1]){
  seam(bay(-2.85,k*1.28,.106),bay(2.85,k*1.28,.106));
  seam(bay(2.85*k,-1.28,.106),bay(2.85*k,1.28,.106));
 }
 for(let j=0;j<10;j++)seam(bay(-2.7+.51*j,-1.31,.103),bay(-2+.51*j,-2.44,.103));
 const east=new V(1,0,-.22).normalize();
 sign(bay(3.18,1,.09),east,'♿','','bus',.51,.62,1.49);
 sign(bay(-3.5,-2.96,.13),east,'♿　↗','','bus',.61,.67,1.45);
 guard(bay(3.19,-1.4),bay(3.19,1.55));
 // 1.70 metre clear walkway over the abandoned Datun bridge alignment.
 const walk=track.map(t=>new V(...t)),start=q(-3559,-1735.1,.198);
 beam(q(-3564.6,-1735.2,-.19),plumb(walk[0],-.22),2.27,.76,0x98978d);
 for(let i=1;i<walk.length;i++){
  const a=walk[i-1],b=walk[i],span=i===5;
  const t=b.clone().sub(a),right=new V(-t.z,0,t.x).normalize();
  beam(plumb(a,-.28),plumb(b,-.28),span?3.31:1.99,.82,0x949387);
  const count=Math.ceil(a.distanceTo(b)/1.9);
  for(let j=0;j<count;j++){
   const c=plumb(a.clone().lerp(b,j/count),.134);
   beam(c.clone().addScaledVector(right,-.93),c.clone().addScaledVector(right,.93),.023,.013,0x54564f);
  }
  if(i>2&&i<10)for(const k of [-1,1]){
   if(!span&&k>0)continue;
   const r=k*(span?1.49:.96);
   fence(plumb(a,.13).addScaledVector(right,r),plumb(b,.13).addScaledVector(right,r));
  }
  if(i===5||i===8||i===10){
   const c=a.clone().lerp(b,i===10?.78:.54);
   piece(plumb(c,-.28),[3.66,.85,3.21],i===8?-.6:0,0x827d71);
   if(i===8)for(let j=0;j<8;j++){
    const point=s=>plumb(c,.14).add(new V(-2.06*cos(s),0,2.06*sin(s)));
    const A=point(j*PI/8-.96),B=point((j+1)*PI/8-.96);
    beam(plumb(c,-.44),plumb(A,-.44),.91,.8,0x888475);fence(A,B);
   }
  }
 }
 for(let i=0;i<3;i++){
  const a=walk.at(-1).clone().add(new V(i*1.08-1.1,-.18,-.26));
  post(a,.98,.36,0x858177,undefined);post(plumb(a,.57),.081,.37,0xf8c65c,cats);
 }
 // Washed aggregate shelter, four concrete columns, paired knee braces,
 // low stone seats, crossbeams and a ribbed hip roof.
 const tilt=-.28,centre=new V(-3556.23,727.35,-1744.63);
 const P=(u,h,v)=>centre.clone().add(new V(cos(tilt)*u+sin(tilt)*v,h,cos(tilt)*v-sin(tilt)*u));
 piece(P(0,-.222,0),[5.25,.57,6.77],tilt,0x938f85);
 beam(start,P(0,-.16,3.32),2.48,.46,0x979488);
 for(const k of [-1,1]){
  beam(P(2.21*k,2.57,-3.28),P(2.21*k,2.57,3.28),.213,.236,0x4b4237);
  beam(P(-2.82,2.56,k*2.71),P(2.82,2.56,k*2.71),.234,.25,0x453b33);
  for(const j of [-1,1]){
   const a=2.21*k,b=2.71*j;
   post(P(a,.039,b),2.56,.382,0xb0ac9e,undefined);
   post(P(a,.039,b),.17,.463,0x797669,undefined);
   beam(P(a,1.83,b),P(a-.84*k,2.52,b),.161,.164,timber);
   beam(P(a,1.83,b),P(a,2.52,b-.84*j),.167,.17,timber);
  }
  if(k===1)piece(P(2.18,.28,0),[.47,.47,5.08],tilt,0x756e62);
  piece(P(0,.281,k*2.7),[4.15,.49,.54],tilt,0x847f74);
  piece(P(0,.567,k*2.7),[4.16,.093,.59],tilt,0x989486);
  piece(P(k*1.05,.296,-.3),[.416,.44,1.95],tilt,0x736c5c);
 }
 post(P(0,.07,-.32),.684,.41,0x635e57,undefined);
 piece(P(0,.778,-.32),[1.46,.14,1.46],tilt,0xb5ad97);
 piece(P(0,2.7,0),[6.11,.128,7.13],tilt,0xb7b09a);
 const roof=(u,v,t)=>P(3.18*u*(1-t),2.74+1.225*t,3.75*v*(1-t));
 for(let k of [-1,1]){
  for(let j=0;j<25;j++){
   const t=(j+.5)/25,r=1-t,c=j%6===0?0x625f58:0x99948a;
   beam(roof(k,-1,t),roof(k,1,t),.167,.086,c);
   beam(roof(-1,k,t),roof(1,k,t),.185,.086,c);
  }
  for(const j of [-1,1])beam(roof(k,j,-.032),roof(k,j,1),.135,.167,0x685e52);
 }
 post(P(0,3.94,0),.3,.221,0x554e46,undefined);
 for(const k of [-1,1])piece(P(0,.276,4.53*k),[2.78,.52,.41],tilt,0x7f7b70);
 // Low interpretation stand and separate directional plank.
 const stand=P(-3.75,.08,-.7);post(stand,1.33,.117,timber);
 piece(plumb(stand,1.26),[.12,.28,1.08],tilt,timber);
 sign(q(-3573,-1746.3,.21),new V(0,0,-1),'小油坑橋','XIAOYOUKENG','park',1.24,.54,.82);
}
