// Common motorcycle profiles. Local X right, Y forward, Z up in metres.
import {part,box,rod,ell,torus,tube,mesh,text} from './kit.js';

const {PI,sin,cos,abs,sqrt,atan2,hypot,sign}=Math,tau=2*PI;
const side=[-1,1],X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
const ruby=[0x9e1120,.53,.188],rubyEdge=[0x5a0c16,.43,.22],graphite=[0x414347,.67,.21],
 enamel=[0x16181a,.47,.23],iron=[0x343435,.58,.37],cast=[0x292b2e,.49,.34],
 silver=[0xb5babd,.76,.27],satin=[0xa5a5a0,.69,.33],bright=[0xe5e6e7,.89,.135],
 ink=[0x070809,.01,.75],seatCover=[0x242327,.012,.562],piping=[0x373438,.03,.53],
 edgeLight=[0x343436,.02,.7],glass=[0x5c686e,.6,.116],gasket=[0x101112,.02,.75];
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const plus=(p,v,t=1)=>p.map((x,j)=>x+t*v[j]);
const mix=(p,q,t)=>p.map((x,j)=>x*(1-t)+q[j]*t);
const signed=(a,n)=>sign(a)*abs(a)**n;
const axis=(p,v,r,len,m,n=16)=>rod(plus(p,v,-len/2),plus(p,v,len/2),r,m,n);
const bolt=(p,v,r=.006)=>{axis(p,v,r*1.18,.002,satin,12);axis(plus(p,v,.002),v,r,.005,silver,6)};
function spline(points,u){
 const k=Math.min(Math.floor(u),points.length-2),t=u-k;
 const b=points[k],c=points[k+1],a=points[k-1]||b,d=points[k+2]||c;
 return b.map((v,j)=>v+.5*t*(c[j]-a[j]+t*(2*a[j]-5*v+4*c[j]-d[j]+t*(3*(v-c[j])+d[j]-a[j]))));
}
const curve=(p,n=4)=>seq((p.length-1)*n+1,i=>spline(p,i/n));
const pipe=(p,r,m,n=8,res=4)=>tube(curve(p,res),r,m,n);
function grid(n,k,point,m,reverse=false,closed=true){
 const verts=[],faces=[],len=closed?n:n+1;
 for(let j=0;j<=k;j++)for(let i=0;i<len;i++){
  verts.push(point(i/n,j/k,i,j));
  if(j&&i<n){
   const a=(j-1)*len+i,b=(j-1)*len+(i+1)%len;
   faces.push(reverse?[a,a+len,b+len,b]:[a,b,b+len,a+len]);
  }
 }
 mesh(verts,faces,m,true);
}
// Y-sorted cross-sections: station, half-width, half-height, centre height, optional offset.
function shell(profile,m,power=.82,n=36,steps=4){
 const list=curve(profile,steps);
 const point=([y,w,h,z,x=0],a,d=0)=>[x+(w+d)*signed(cos(a),power),y,z+(h+d)*signed(sin(a),power)];
 grid(n,list.length-1,(u,v,i,j)=>point(list[j],tau*u),m,true);
 for(const j of [0,list.length-1]){
  const pts=seq(n,i=>point(list[j],tau*i/n));
  mesh(pts,[seq(n,i=>j?n-1-i:i)],m);
 }
 return (t,a,d)=>point(spline(profile,t),a,d);
}
// Revolved rim profiles include the rolled lips, bead seats and centre well.
function revolve(y,z,section,m,n=64){
 grid(n,section.length-1,(u,v,i,j)=>{
  const [x,r]=section[j];
  return [x,y+r*cos(u*tau),z+r*sin(u*tau)];
 },m);
}
function band(x,y,z,inside,outside,thick,m,n=64){
 const a=x-thick/2,b=x+thick/2;
 const cross=[[a,inside],[a,outside],[b,outside],[b,inside],[a,inside]];
 for(let i=1;i<cross.length;i++)revolve(y,z,cross.slice(i-1,i+1),m,n);
}
export * from './kit.js';
export {PI,sin,cos,abs,sqrt,atan2,hypot,sign,tau,side,X,Y,Z,ruby,rubyEdge,graphite,enamel,iron,cast,silver,satin,bright,ink,seatCover,piping,edgeLight,glass,gasket,seq,plus,mix,signed,axis,bolt,spline,curve,pipe,grid,shell,revolve,band};

// Keep the lever centre line alongside the render batch so gloved fingers
// can find it even on a swept or dropped bar. The pivot remains on the fork.
export function handLever(s,points,r,m,n=10){
 const path=curve(points),batch=part(s<0?'lever0':'lever1');
 batch.path=path;batch.radius=r;
 tube(path,r,m,n);
}
