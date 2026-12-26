// Details on the approach to a junction. Distances use the same survey
// stations as the main pavement, including the elevation of the centreline.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {branchDistance} from './branch-space.js';
import {trafficHead,trafficGlass} from './convexMirrors.js';

const {abs,min,max,PI,sin,cos,hypot}=Math;
const steel=0x90968f,charcoal=0x343936,orange=0xec5c1b,paint=0xd2d2ca;
const near=(s,m)=>abs(s-m)<3;

// Use the actual side seen in the approach view when the mirror is across
// the road from its branch, or the corner has entrances on both sides.
function mirrorSide(t){
 if([3376,4430,4660,4711,5484,6456,8521,10715,11801,13891,24620,24833].some(m=>near(t.s,m)))return -1;
 if([5220,7848,8065,10264,13266,17116,17781,22820,24794,28563,31157].some(m=>near(t.s,m)))return 1;
 return t.side;
}

function anchor(d,at,t,k,sign){
 // Keep the stem out of the flared mouth and the head out of the line
 // of sight. Place mirrors on the far corner, name plates before the turn.
 const pad=sign?1.18:.74;
 for(const dir of sign||near(t.s,17781)?[-1,1]:[1,-1]){
  for(let n=t.span+(sign?3:.15);n<t.span+15;n+=.66){
   const u=t.s+dir*n;
   if(!sign&&t.signal&&k===1&&dir>0&&n<t.span+6)continue;
   const q=at(u),p=q.side(k*(q.edge+pad));
   if(branchDistance(p.x,p.z,true,true)<(sign?1.42:.83))continue;
   d.face(p,q.yaw-k*(sign?.105:.51));
   d.wall(0,0,.19);
   return {p,u};
  }
 }
 return false;
}

function mirror(d,at,site,side,group,id){
 const {piece,rod,tile}=d;
 // Keep the surveyed post clear of the branch. Aim the housing and cap
 // together using the approach and departure lanes at this actual post.
 const h=2.46;
 let head;
 if(group){
  const route={at(s,x,y){const p=at(s).side(x);p.y+=y;return p}};
  const pivot=site.p.clone();pivot.y+=h;
  head=trafficHead(route,site.u,side,h,pivot);
  d.face(site.p,Math.atan2(head.normal.x,head.normal.z));
 }
 piece(steel,0,1.03,0,.081,2.99,.081,'round');
 piece(0x77766b,0,.017,0,.215,.38,.226,'round');
 piece(charcoal,0,.774,0,.093,1.27,.093,'round');
 for(let n=0;n<5;n++)piece(0xeda930,0,.237+.252*n,0,.101,.128,.101,'round',.27);
 for(const h of [1.88,2.28])piece(steel,0,h,.048,.135,.078,.169);
 rod(charcoal,new V(0,2.26,.068),new V(0,2.48,.178),.097);
 const tilt=head?-head.normal.y:0,flat=Math.sqrt(1-tilt*tilt);
 const pt=(a,r,z)=>head?new V(r*cos(a),h+flat*r*sin(a)-tilt*z,tilt*r*sin(a)+flat*z):
  new V(r*cos(a),h+r*sin(a),z+.092*r*sin(a));
 // Rolled orange rim, lip over the upper half and shallow convex glass.
 // Facet colours suggest the sky, trees and road without a second camera.
 const N=head?64:24;
 for(let j=0;j<N;j++){
  const a=j*2*PI/N,b=(j+1)*2*PI/N;
  const band=(r,R,z,Z,c)=>tile(pt(a,r,z),pt(a,R,Z),pt(b,R,Z),pt(b,r,z),c);
  band(0,.458,.118,.193,0xb44217);
  band(.458,.458,.193,.262,orange);
  band(.458,.409,.262,.262,0xff7724);
  if(head)band(.409,.385,.262,.249,charcoal);
  else band(.409,.398,.262,.25,charcoal);
  if(j<N/2)tile(pt(a,.458,.26),pt(b,.458,.26),
   pt(b,.462,.26+.142*sin(b)),pt(a,.462,.26+.142*sin(a)),orange);
  if(head)continue;
  for(let i=0;i<4;i++){
   const l=i*.25,h=l+.25,y=(h+l)*.5*sin((a+b)*.5);
   const c=y>.4?0x92bbd1:y>.135?0xc5d5d3:y>-.175?0x526967:y>-.4?0x819492:0x76828b;
   band(.398*l,.398*h,.333-.083*l*l,.333-.083*h*h,c);
  }
 }
 if(head)trafficGlass(group,head,Math.round(site.u),'路口 '+id);
}

function blade(d,name,k){
 const w=min(2.8,max(1.42,name.length*.254+.46));
 d.piece(steel,0,1.32,0,.092,3.62,.092,'round');
 d.piece(0x696d66,0,.159,0,.168,.714,.168,'round');
 d.piece(0xbfc3bf,0,3.149,0,.122,.058,.122,'round');
 for(const h of [2.635,2.972])d.piece(steel,0,h,.045,.161,.057,.178);
 d.plaque(-k*.116,2.806,.15,w,.502,name,'#116649','#f4f5ed');
}

// Pavement vertices are 22 mm above the road survey. Interpolate points on
// the same ruled surface to keep thin stripes flush even on a sharp grade.
export function surface(g,s,x){
 const S=g.stations,P=g.route;
 let lo=0,hi=S.length-1;
 while(hi-lo>1){
  const i=(lo+hi)>>1;
  if(S[i]<s)lo=i;else hi=i;
 }
 function sample(i){
  const a=P[i-1],b=P[i+1],dx=b[0]-a[0],dz=b[2]-a[2],f=x/hypot(dx,dz);
  return new V(P[i][0]-dz*f,P[i][1]+.035,P[i][2]+dx*f);
 }
 return sample(lo).lerp(sample(hi),(s-S[lo])/(S[hi]-S[lo]));
}
export function arrow(d,g,s,x,turn=0,direction=1){
 const point=(u,v)=>surface(g,s+v*direction,x+u*direction);
 const quad=(a,b,c,e)=>d.tile(point(...a),point(...b),point(...c),point(...e),paint);
 // 4.8 m longitudinal arrow, used with a lateral spur at split lanes.
 for(let i=0;i<4;i++){
  const y=-2.4+i*.84;
  quad([-.113,y],[.113,y],[.113,y+.84],[-.113,y+.84]);
 }
 quad([0,.96],[.565,.67],[0,2.4],[-.565,.67]);
 if(turn){
  const k=turn;
  quad([.113*k,-1.067],[.686*k,-.45],[.686*k,-.093],[.113*k,-.71]);
  quad([.686*k,-.27],[.63*k,-.856],[1.157*k,-.269],[.63*k,.331]);
 }
}
function approach(d,at,g,t){
 const m=t.s;
 if(near(m,2013))return; // Shared with the separately painted splitter.
 d.face(new V(),0);
 let s=near(m,2040)?m+13:near(m,15615)?m-21:m-15;
 for(let i=0;i<8;i++){
  if(!g.boxes.some(p=>abs(p-s)<8.5)&&!g.crosswalks.some(p=>abs(p-s)<5.75))break;
  s-=2;
 }
 if(m<1990){
  for(const lane of [-1,0,1])arrow(d,g,s,lane*3.69,lane<0&&m>1820?-1:0);
 }else if(m<2240){
  arrow(d,g,s,1.68);arrow(d,g,s,4.51);
 }else{
  const edge=at(s).edge,x=min(2.04,edge*.49);
  const right=[4894,26420,31486].some(p=>near(m,p));
  arrow(d,g,s,x,right?1:0);
  if(near(m,14443))arrow(d,g,s,-x,0,-1);
 }
}

export function fittings(d,at,g,a,b,mirrors){
 if(!g.controls)return;
 const named=new Set(g.sections.map(section=>section.name));
 for(const t of g.controls){
  if(t.s<=940||t.s>=b)continue;
  // Skip incoming-only roads and places with their own large guide board.
  const arm=t.arms.find(q=>q.w>=4.7&&q.name&&!q.crossing&&q.oneway!==-1&&!named.has(q.name));
  if(arm)named.add(arm.name);
  if(t.s<a)continue;
  if(t.mirror){
   const side=mirrorSide(t),site=anchor(d,at,t,side,false);
   if(site)mirror(d,at,site,side,mirrors,t.id);
  }
  if(t.arrows)approach(d,at,g,t);
  if(arm&&anchor(d,at,t,arm.side,true))blade(d,arm.name,arm.side);
 }
 // Transverse speed-reduction bars at the approaches on Yangde and Jingshan.
 // 0 indicates both directions, -1 only the oncoming lane.
 d.face(new V(),0);
 for(const [s,k] of [[7350,1],[8390,1],[8414,0],[10605,1],[11391,-1]]){
  if(s<a||s>=b)continue;
  for(let j=-3;j<=3;j++){
   const u=s+j*.59,w=at(u).edge-.54;
   for(const side of k?[k]:[-1,1]){
    const p=(x,y)=>surface(g,u+y,x*side);
    d.tile(p(.34,-.067),p(w,-.067),p(w,.067),p(.34,.067),paint);
   }
  }
 }
}
