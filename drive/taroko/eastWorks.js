// Selected eastbound approaches on existing HW8 chainage. No changes to track or DTM.
// Structure limits from mappedWorks (OSM, ODbL). Detail dimensions are estimates.
import {tween} from './passWorks.js';
const {ceil,sin,cos,PI,max,min}=Math;
export function sideRule(upper,m,d){
 if(upper){
  if(m<90)return d===1?'amber':'stone';
  if(m>=206&&m<252)return 'verge';
  if(m>=2308&&m<2400)return d===1?'amber':'stone';
  if(m>=4630&&m<4750&&d===1)return 'verge';
 }else{
  if(m>=4390&&m<4478)return d===1?'amber':'verge';
  if(m>=24646&&m<24718)return d===1?'amber':'stone';
  if(m>=30048&&m<30096)return d===1?'amber':'verge';
  if(m>=40860&&m<40920)return d===1?'steel':'verge';
  if(m>=46050&&m<46141)return d===-1?'steel':'diamond';
  if(m>=47436&&m<47532)return d===-1?'steel':'stone';
  if(m>=50725&&m<50862)return 'verge';
 }
 return null
}
export function plainDivider(upper,m){
 if(upper)return 1;
 for(const [lo,hi] of [[4395,4754],[14787,14901],[40866,40919]]){
  if(m>=lo&&m<=hi)return 0
 }
 return 1
}
export function streamBridge(G,a,b,d,span){
 const open=span.id===219675604,base=open?.24:.48;
 const L=x=>d*(a.w+x),R=x=>d*(b.w+x),{box,band}=G;
 box(0,a,b,L(.08),-.27,L(.64),base,0x949184,R(.08),R(.64),false);
 box(0,a,b,L(.05),base-.04,L(.66),base+.025,0xbab8ae,R(.05),R(.66),false);
 // Tubular rails at Hualu and Ci'en. Round sections carry the environment highlight.
 for(const h of open?[.39,.57,.75,.93,1.11]:[.72,1.08]){
  const radius=open?.039:.053;
  for(let j=0;j<10;j++){
   const a0=j*PI/5,a1=(j+1)*PI/5;
   const l=.314+radius*cos(a0),r=.314+radius*cos(a1);
   band(1,a,b,L(l),h+radius*sin(a0),L(r),h+radius*sin(a1),open?0xe8e6dc:0xc5cbcd,R(l),R(r))
  }
 }
 const pitch=open?2.14:2.5;
 for(let m=ceil((a.m-span.ms)/pitch)*pitch+span.ms;m<b.m-.0001;m+=pitch){
  const p=tween(a,b,m-.077),q=tween(a,b,m+.077),x=(.407+p.w)*d;
  box(1,p,q,x-.066,base,x+.066,1.152,open?0xb02b23:0xaeb3b2);
  if(!open)box(3,p,q,x-.05,1.14,x+.05,1.217,d>0?0xe88329:0x9b3323)
 }
 if(open&&a.m===span.ms){
  const p=tween(a,b,a.m+.62);
  box(0,a,p,L(.01),-.12,L(.75),1.16,0xaaa79e);
  box(0,a,p,L(-.028),1.16,L(.79),1.215,0xc7c2b8);
  box(1,tween(a,b,a.m-.03),a,L(.17),.22,L(.61),1.03,0x674833)
 }
}
export function catchDrain(G,a,b,d,H,K,stone,diamond){
 const {band,box}=G,L=x=>d*(a.w+x),R=x=>d*(b.w+x);
 const paint=stone?0x676a5c:diamond?0x90928b:0x858477;
 const w=.43,k=.21;
 const V=(p,y,h)=>p.pt(d*(p.w+w+k*y),h);
 // One shared, sloped coping profile per station. No coincident internal caps.
 G.quad(diamond?5:0,V(a,0,0),V(b,0,0),V(b,K,K),V(a,H,H),paint,a.m,0,b.m,(H+K)*.5);
 G.quad(0,V(a,H,H),V(b,K,K),b.pt(R(1.12),K-.03),a.pt(L(1.12),H-.03),stone?0x687052:0x99998b,a.m,0,b.m,.54);
 G.quad(0,a.pt(L(1.12),H-.03),b.pt(R(1.12),K-.03),b.pt(R(1.12),-.74),a.pt(L(1.12),-.74),paint,a.m,1,b.m,0);
 // Shallow longitudinal concrete drain recessed in the shoulder
 band(0,a,b,L(.01),.048,L(.09),.064,0x9a988c,R(.01),R(.09));
 band(0,a,b,L(.09),.064,L(.122),.021,0x453f34,R(.09),R(.122));
 band(0,a,b,L(.122),.021,L(.38),.024,0x514e40,R(.122),R(.38));
 band(0,a,b,L(.38),.024,L(.43),.082,0x706d61,R(.38),R(.43));
 for(let m=ceil(a.m/3.57)*3.57;m<b.m;m+=3.57){
  const p=tween(a,b,m-.055),q=tween(a,b,m+.055);
  box(1,p,q,d*(p.w+.477),.235,d*(p.w+.497),.303,0x30322f)
 }

}
export const frontages={
 219667530:{tint:0x908a79,cap:8.6,stone:false}, // 碧綠
 447050783:{tint:0x65645a,cap:7.9,stone:false,plain:true}, // 慈恩
 219667531:{tint:0xb0a085,cap:9.15,stone:true}, // 衡山
 219675607:{tint:0xc0a283,cap:8.90,stone:true}, // 谷園
 219675597:{tint:0xc78e50,cap:8.15,stone:false} // 泰山
};
export function edgePortal(G,a,b,span){
 const {tint,stone,cap}=frontages[span.id];
 const front=tween(a,b,a.m-.43),back=tween(a,b,a.m+1.55);
 const w=front.w+1.02,outer=w+1.24;
 const {box,quad}=G;
 const count=32;
 const arch=(p,j,u,z=0)=>{const t=PI*j/count;
   return p.pt((p.w+1.02+u)*cos(t),2.58+(4.05+u)*sin(t)+z)};
 for(let j=0;j<count;j++){
  const p=arch(front,j,0),q=arch(front,j+1,0),s=arch(a,j,0),t=arch(a,j+1,0);
  quad(0,p,q,t,s,0x766e5f,j,0,j+1,.43);
  const l=front.pt(w*cos(PI*j/count),cap),r=front.pt(w*cos(PI*(j+1)/count),cap);
  quad(0,p,l,r,q,tint,0,j,.5*(cap-p[1]+front.y),j+1);
  if(stone){
   const u=tween(a,b,a.m-.501),edge=j%2?0xc1bfb2:0x625c56;
   quad(0,arch(u,j,.017),arch(u,j+1,.017),arch(u,j+1,.53),arch(u,j,.53),edge,j,0,j+1,.53);
   quad(0,arch(u,j,.53),arch(u,j+1,.53),arch(front,j+1,.53),arch(front,j,.53),edge)
  }
 }
 for(const sign of [-1,1]){
  box(0,front,back,sign*w,-.71,sign*outer,cap,tint,sign*(back.w+1.02),sign*(back.w+2.26));
  if(stone)for(let j=0;j<6;j++)box(0,tween(a,b,a.m-.50),front,sign*w,.43*j,sign*(w+.53),.43*j+.425,j%2?0x625c56:0xc1bfb2);
  if(span.id===219675597){
   const f=tween(a,b,a.m-.487),l=d=>sign*(w+.14+d);
   quad(1,f.pt(l(0),.37),f.pt(l(.39),.37),f.pt(l(.39),1.98),f.pt(l(0),1.98),0x36352d);
   const k=tween(a,b,a.m-.508);
   for(let j=0;j<5;j++)quad(0,k.pt(l(0),.39+.3*j),k.pt(l(.39),.52+.3*j),k.pt(l(.39),.655+.3*j),k.pt(l(0),.525+.3*j),0xfbc447)
  }
 }
 box(0,front,back,-outer-.1,cap,outer+.1,cap+.16,0x877964);
 box(0,tween(a,b,a.m+.025),back,-w,7.39,w,cap-.008,tint);
}
