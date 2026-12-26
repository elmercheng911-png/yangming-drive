import * as T from '../vendor/three.module.min.js';
const {min,max,sqrt,floor,abs,sin,cos}=Math;
const unit=x=>min(1,max(0,x)), mix=(a,b,t)=>a+(b-a)*t;
export const ease=(a,b,x)=>{const t=unit((x-a)/(b-a));return t*t*(3-2*t)};
export const range=(a,b,x,f=5)=>ease(a-f,a,x)*ease(b+f,b,x);
export function corridor(data,buf){
 const {line,origin}=data,h=new Int16Array(buf),last=line.length-1;
 const dirs=line.map((p,i)=>{
  const a=line[max(0,i-1)],b=line[min(last,i+1)];
  const x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z);
  return [-z/l,x/l];
 });
 function at(s,offset=0,lift=0){
  const u=max(0,min(s+120,last)),i=min(last-1,floor(u)),f=u-i,a=line[i],b=line[i+1],n=dirs[i],m=dirs[i+1];
  return new T.Vector3(mix(a[0],b[0],f)+offset*mix(n[0],m[0],f),mix(a[1],b[1],f)+lift,mix(a[2],b[2],f)+offset*mix(n[1],m[1],f));
 }
 // Conservative cell lists based on the triangle inequality, with an exact
 // projection on each segment. Avoid scanning a kilometre for each tree.
 const cells=new Map();
 function nearest(x,z){
  const a=floor(x/12),b=floor(z/12),k=a*2048+b;
  let ids=cells.get(k);
  if(!ids){
   const X=a*12+6,Z=b*12+6;let bottom=Infinity;
   const tmp=[];
   for(let i=0;i<=last;i+=8){
    const p=line[i],d=(X-p[0])**2+(Z-p[2])**2;bottom=min(bottom,d);tmp.push(d);
   }
   ids=[];const lim=(sqrt(bottom)+26)**2;
   for(let j=0;j<tmp.length;j++)if(tmp[j]<lim)ids.push(j*8);
   cells.set(k,ids);
  }
  let best=Infinity,s=0,offset=0,y=0;
  for(let j=0;j<ids.length;j++){
   const end=min(last,ids[j]+8);
   for(let i=ids[j];i<end;i++){
    const p=line[i],q=line[i+1],dx=q[0]-p[0],dz=q[2]-p[2],X=x-p[0],Z=z-p[2],l=dx*dx+dz*dz;
    const f=unit((dx*X+dz*Z)/l),d=(X-f*dx)**2+(Z-f*dz)**2;
    if(d<best){best=d;offset=dz*X>dx*Z?-1:1;s=i-120+f;y=mix(p[1],q[1],f)}
   }
  }
  const d=sqrt(best);return {s,offset:d*offset,d,y};
 }
 function dtm(x,z){
  const X=max(0,min(599.999,x*.05+300)),Z=max(0,min(599.999,z*.05+300)),i=floor(X),j=floor(Z),u=X-i,v=Z-j;
  const p=i+j*601;return .1*mix(mix(h[p],h[p+1],u),mix(h[p+601],h[p+602],u),v);
 }
 function ground(x,z){
  const base=dtm(x,z);
  const detail=.51*sin(.19*x+.15*z)*cos(.223*z-.052*x)+.17*sin(.41*x-.46*z)*cos(.56*x+.31*z)+.1*sin(1.42*x+z);
  if(x < -380||x>565||z< -535||z>114)return base+detail;
  const {s,offset,d,y}=nearest(x,z);
  if(d>56)return base+detail;
  // Reconstruct the notch obscured by the deck in the 20 m elevation grid.
  const valley=max(0,(s-352)*(584-s)/13456);
  const depth=valley*(13.5+1.3*cos(.12*offset))*(1-ease(8,50,d));
  let natural=base+detail-depth;
  const span=range(359,578,s,7);
  if(span>0&&d<21)natural=mix(min(natural,y-valley*30-1.1),natural,ease(9,21,d));
  const right=offset>0;
  const opening=right?range(325,349,s,9):range(91,104,s,6);
  const pad=right?6.48:mix(5.45,6.58,range(324,646,s,10));
  const beyond=max(0,d-pad-opening*9);
  const rise=mix(.67,1.13,range(131,302,s,25));
  const grade=right?rise*min(beyond,9):-min(beyond,10)*(.33+.47*range(157,720,s,30));
  const flank=right?range(-112,1109,s,7):range(50,984,s,28);
  const near=y-.085+grade*flank+detail*ease(.06,5,beyond);
  const blend=max(ease(1,21,beyond),span);
  let result=mix(near,natural,blend);
  if(s>310&&s<382&&offset>4.4&&offset<46){
   const a=offset-4.57,k=abs(s-333.7-a*.54),w=3.25+6.3*Math.exp(-a*.43);
   const reach=(1-ease(26,40,a))*(1-ease(w+.8,w+5.7,k));
   const ramp=y-.15-.049*a-.0023*a*a;
   result=mix(result,ramp,reach);
  }
  return result;
 }
 const toGPS=s=>{const p=at(s),dir=at(s+1).sub(at(s-1));return {lat:25.16-(p.z+origin[2])/110773,lng:121.58+(p.x+origin[0])/100844,elev:p.y+origin[1],heading:(Math.atan2(dir.x,-dir.z)*180/Math.PI+360)%360}};
 return {at,nearest,ground,toGPS,dtm,pins:data.pins};
}
