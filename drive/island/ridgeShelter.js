// One and only one mapped shelter (OSM way 1572370731). The original right
// support frames, brackets, deck clearance and end stations remain the datum.
// Negative offsets are on the valley side (right when travelling to Lishan).
import {tween} from '../taroko/passWorks.js';
const {PI,sin,cos,ceil,min,max}=Math;

// Round metal plate and projecting hex cap on the uphill face. Fixed in metres,
// independent of world origin. No texture atlas or photographic material.
function anchor(G,a,b,m,h){
 const ring=(u,y,r,t)=>{const p=tween(a,b,m+r*cos(t));return p.pt(p.w+u,h+y+r*sin(t))};
 const metal=(u,v,r,n,c)=>{
  for(let j=0;j<n;j++){
   const t=2*PI*j/n,z=2*PI*(j+1)/n;
   G.quad(1,ring(u,0,r,t),ring(v,0,r,t),ring(v,0,r,z),ring(u,0,r,z),0x51534c);
   G.quad(1,ring(u,0,0,t),ring(u,0,r,t),ring(u,0,r,z),ring(u,0,0,z),c)
  }
 };
 const v=tween(a,b,m-.172),w=tween(a,b,m+.172);
 G.box(6,v,w,v.w+.223,h-.169,v.w+.317,h+.169,0x84877c,w.w+.223,w.w+.317);
 metal(.198,.227,.102,12,0x666459);
 metal(.135,.205,.055,6,0x6e7069)
}
// Capillary streaks and moss sit on the existing face and terminate under the
// cornice. Shape and distribution are estimates, not surveyed anchor locations.
function runoff(G,a,b){
 const n=24,step=(b.m-a.m)/n;
 for(let j=0;j<n;j++){
  const mid=a.m+(j+.5)*step,seed=sin(mid*.84)+.39*sin(mid*25.1);
  if(seed<-.22)continue;
  const width=step*(.29+.14*sin(mid*4.72));
  const point=(x,y)=>{const p=tween(a,b,mid+x);return p.pt(p.w+.293,y)};
  const h=.4+1.12*seed+.24*cos(mid*12.2),col=seed>.86?0x687057:0x797b69;
  G.quad(6,point(-width,.195),point(width,.195),point(width*.57,h*.74),point(-width*.79,h),col,mid,.2,mid+2*width,h);
  if(seed>.13){
   const y=5.3-2.63*seed+.38*sin(mid*3);
   G.quad(6,point(-width*.7,5.65),point(width,5.65),point(width*.28,y+.19),point(-width*.21,y),0x73796b,mid,5.65,mid+2*width,y)
  }
 }
}
function valleyPost(G,a,b,m){
 const c=tween(a,b,m-.46),d=tween(a,b,m+.46),u=-c.w-.60;
 G.box(5,c,d,u+.40,-.81,u-.52,5.97,0x99998f);
 G.box(6,c,d,u+.49,-.25,u-.60,.83,0x66685b);
 // Use exactly the original three-piece bracket on the right, including
 // its crown. It determines the narrowest overhead clearance.
 const Y=t=>3.34+2.7*sin(t*PI*.5),D=t=>u+.38+2.29*(1-cos(t*PI*.5));
 for(let j=0;j<3;j++){
  const p=j/3,q=(j+1)/3;
  G.band(5,c,d,D(p),Y(p),D(q),Y(q),0x99998c);
  G.band(5,c,d,D(q),Y(q)+.51,D(p),Y(p)+.51,0x99998c);
  for(const h of [c,d])G.quad(5,h.pt(D(p),Y(p)),h.pt(D(q),Y(q)),h.pt(D(q),Y(q)+.51),h.pt(D(p),Y(p)+.51),0x99998c)
 }
 // A pilaster against the mountain wall, entirely outside the traffic strip.
 G.box(6,c,d,c.w+.091,-.33,c.w+.45,6.58,0x8e8b7e,d.w+.091,d.w+.45);
 G.box(5,c,d,c.w+.067,5.37,c.w+.34,6.23,0x838279,d.w+.067,d.w+.34);
 G.box(6,c,d,c.w+.064,.12,c.w+.42,.59,0x656858,d.w+.064,d.w+.42)
}
function crossBeam(G,a,b,m){
 // The lower flange follows the old 6.11 m ceiling. The web and upper
 // flange occupy a recess in the roof, never projecting into the old gauge.
 const p=x=>tween(a,b,m+x),lo=-a.w-.27,hi=a.w+.47;
 G.box(1,p(-.18),p(.18),lo,6.11,hi,6.161,0x6c6c61);
 G.box(1,p(-.034),p(.034),lo,6.157,hi,6.503,0x53554f);
 G.box(1,p(-.17),p(.17),lo,6.497,hi,6.554,0x666862);
 for(const x of [lo+.69,hi-.85])G.box(1,p(-.158),p(.158),x,6.16,x+.031,6.504,0x696b63)
}
export function shelter97(G,a,b,start,end){
 const L=a.w+.30,V=-a.w-.60;
 // Solid uphill wall and low continuous spandrel under the open bays.
 G.box(6,a,b,L,-.52,L+.86,6.57,0x96948a,b.w+.30,b.w+1.16,false);
 G.box(6,a,b,L-.026,.19,L+.07,.435,0x636954,b.w+.274,b.w+.37,false);
 G.box(5,a,b,L-.061,5.58,L+.21,6.58,0x8a897f,b.w+.239,b.w+.51,false);
 G.box(5,a,b,V+.393,-.42,V-.14,1.576,0x97968b,-b.w-.207,-b.w-.74,false);
 G.box(5,a,b,V+.435,1.567,V-.176,1.685,0xaba898,-b.w-.165,-b.w-.776,false);
 G.band(6,a,b,V+.404,.182,V+.404,.523,0x666a5d,-b.w-.196,-b.w-.196);
 G.box(5,a,b,L+1.27,6.55,V-1.24,6.94,0x85867d,b.w+1.57,-b.w-1.84,false);
 G.box(5,a,b,V+.57,5.62,V-.70,6.57,0x808176,-b.w-.03,-b.w-1.30,false);
 for(const d of [-1,1]){
  G.box(6,a,b,d*a.w,-.4,d*(a.w+.94),.186,0x808174,d*b.w,d*(b.w+.94),false);
  G.band(6,a,b,d*(a.w+.023),.191,d*(a.w+.164),.191,0x525849,d*(b.w+.023),d*(b.w+.164))
 }
 // Close exposed end grain without adding any face inside the road width.
 for(const p of [a,b]){
  if(p.m!==start&&p.m!==end)continue;
  const rect=(u,y,v,Y)=>G.quad(5,p.pt(u,y),p.pt(u,Y),p.pt(v,Y),p.pt(v,y),0x88887b,u,y,v,Y);
  rect(p.w+.3,-.49,p.w+1.16,6.56);
  rect(-p.w-.74,-.41,-p.w-.20,1.57);
  rect(-p.w-1.3,5.62,-p.w-.03,6.55);
  rect(-p.w-1.84,6.55,p.w+1.57,6.94)
 }
 runoff(G,a,b);
 const spacing=6.12;
 for(let k=ceil(a.m/spacing);k*spacing<b.m;k++)valleyPost(G,a,b,k*spacing);
 for(let m=start+.43;m<end-.2;m+=2.04)if(m>=a.m&&m<b.m)crossBeam(G,a,b,m);
 for(let k=ceil((a.m-1.53)/3.06);;k++){
  const m=k*3.06+1.53;
  if(m>=b.m)break;
  if(m-start<.22||end-m<.22)continue;
  for(const y of [1.21,2.88,4.56])anchor(G,a,b,m,y)
 }
}
