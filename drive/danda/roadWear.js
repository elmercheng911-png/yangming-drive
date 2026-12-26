// Site records are regional and historical. Individual tyre marks and pockets
// are synthetic responses to the stored terrain, canopy gaps and road grade.
// Keep the bridge, tunnel thresholds, and the Liufen study mesh untouched.
import {begin,end} from './liufenTrack.js';
const {abs,min,max,floor,sin,cos,sqrt}=Math;
const sat=t=>min(1,max(0,t)),S=t=>(t=sat(t),t*t*(3-2*t)),bell=t=>(t=max(0,1-t*t),t*t);
const crossfade=(a,b,t)=>a+(b-a)*t;

export function applyWear(g){
 if(g.wear)return;
 const route=g.route,A=g.stations,V=g.widths,last=A.length-1;
 const m0=A[g.trailStartIndex],m1=A[last];
 const stop=name=>A[g.stops.find(t=>t[1]===name)[0]];
 const cement=stop('二分所'),third=stop('三分所'),six=stop('六分所');
 const temple=stop('海天寺'),tunnel=A[g.tunnels.at(-1).end],fork=stop('台電招待所岔路');
 const old=g.trailRow,oldCover=g.trailCover,oldHazard=g.trailHazard;
 const sample=g.trailCondition;
 const turn=new Float32Array(last+1);
 // Heading change over about one truck length, to model corner abrasion.
 for(let i=g.trailStartIndex+2;i<=last-2;i++){
   const a=route[i-2],b=route[i],c=route[i+2];
   const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-b[0],ez=c[2]-b[2];
   turn[i]=max(-1,min(1,(dx*ez-dz*ex)*2.6/(Math.hypot(dx,dz)*Math.hypot(ex,ez)+.001)));
 }
 const at=m=>{let i=0,j=last;while(j-i>1){let k=(i+j)>>1;if(A[k]>m)j=k;else i=k}return i};
 let cached=null;
 function context(m){
  if(cached?.m===m)return cached;
  const i=at(m),t=sat((m-A[i])/(A[i+1]-A[i]));
  const p=sample(m),height=crossfade(route[i][1],route[i+1][1],t);
  const k=crossfade(turn[i],turn[i+1],t),corner=abs(k);
  const focus=S((m-m0)/14)*S((m1-m)/15)*S(max(begin-m,m-end)/62)*(1-p.tunnel);
  const loose=S((m-cement+54)/108);
  const shaded=S((m-six)/420)*(1-S((m-temple+135)/340));
  const ascent=S((m-temple+120)/320)*(1-S((m-tunnel+135)/280));
  const smooth=S((m-tunnel+135)/280)*(1-S((m-fork+180)/360));
  const upper=S((m-fork+180)/360);
  const cliff=S((abs(p.cross)-.46)*1.67);
  const runoff=sat(.18+.41*cliff+.25*corner+.82*p.grade);
  const gravel=loose*sat((.46+.31*p.gap+.19*cliff+.24*p.broken+.11*corner)*(1-.66*shaded-.18*ascent-.40*smooth)+.23*upper);
  const damp=sat((.29+.62*p.drain+.36*shaded+.16*ascent)*(1-.67*p.gap)*(1-.66*S((p.grade-.02)/.16)))*loose;
  const rubble=(1-loose)*sat(.72*p.deposit+.67*corner*(.49+.42*cliff)+.38*p.gap*cliff);
  const formation=.51+.23*sin(.14*m+.71*sin(.41*m))+.16*sin(.61*m)+.09*cos(.047*m);
  const axis=.24*sin(.109*m)+.08*sin(.338*m)-.17*k;
  const gauge=.769+.087*sin(.126*m)+.045*cos(.301*m);
  return cached={m,p,focus,height,k,corner,runoff,loose,shaded,ascent,smooth,upper,gravel,damp,rubble,formation,axis,gauge};
 }
 // Only let rain collect in broad low-grade benches. Rank by real slope,
 // local drainage, gap and sag. No arbitrary spray of always-full water.
 const pools=[],cells=new Map(),candidates=[];
 for(let i=g.trailStartIndex+2;i<last-2;i++){
  const m=A[i],u=context(m),p=u.p;
  if(u.focus<.99||u.loose<.99||p.hw<1.63||p.gap>.69||m<third&&m<cement+120)continue;
  const grade=max(abs(route[i+1][1]-u.height)/(A[i+1]-m),abs(u.height-route[i-1][1])/(m-A[i-1]));
  if(grade>.047)continue;
  const sag=sat(.32+(route[i-2][1]+route[i+2][1]-2*u.height)*2.25);
  const rank=.29*sag+.28*p.drain+.41*u.damp+.18*u.shaded+.08*u.ascent+.09*(1-p.gap)-.14*u.upper;
  if(rank<.471)continue;
  candidates.push({rank,u,grade});
 }
 candidates.sort((a,b)=>b.rank-a.rank);
 const clear=new Set();
 for(const {u,rank,grade} of candidates){
  const m=u.m,k=floor(m/23),p=u.p;
  if(clear.has(k))continue;
  const side=p.cross<0?-1:1;
  const offset=u.axis+side*u.gauge*.85;
  const rx=min(p.hw-abs(offset)-.39,.48+.31*rank);
  if(rx<.43)continue;
  const rz=min(1.12+1.26*rank,.038/max(.013,grade));
  if(rz<1.)continue;
  const pocket={m,offset,rx,rz,grade,rank,h:u.height,cut:.064+.026*min(1,rank),phase:m*.83};
  pools.push(pocket);cells.set(floor(m/12),pocket);
  const sep=u.shaded?3:5;
  for(let q=k-sep;q<=k+sep;q++)clear.add(q);
 }
 pools.sort((a,b)=>a.m-b.m);
 function near(m){
  const k=floor(m/12);return cells.get(k)||cells.get(k+1)||cells.get(k-1);
 }
 const water={water:0,rim:0,edge:0};
 function patch(m,x,out=water){
  out.water=out.rim=out.edge=0;
  const p=near(m);if(!p)return out;
  const u=(m-p.m)/p.rz;
  if(abs(u)>1.49)return out;
  const v=(x-p.offset+.085*sin(u*3.28+p.phase)+.03*cos(10*u+6*x+p.phase))/p.rx;
  const radius=sqrt(u*u*(1+.14*cos(v*3+p.phase))+v*v*(1+.12*sin(u*4)))+.04*sin(7*u+.6*p.phase+3*x);
  out.p=p;out.water=1-S((radius-.23)/.80);out.rim=bell((radius-1.05)/.32);out.edge=1-S((radius-.67)/.79);
  return out;
 }
 function wearAt(u,x){
  const p=u.p,dx=x-u.axis,ax=abs(dx),side=dx<0?-1:1;
  const dip=ax-u.gauge;
  const contact=bell(dip/(.285+.062*sin(.32*u.m+side)));
  const force=.47+.26*sin(.235*u.m+side*1.93)+.19*cos(.42*u.m+side)+.08*sin(1.2*u.m);
  return contact*sat(force+.18*u.corner+.10*u.damp);
 }
 function cover(u,x,c,w,z){
  const p=u.p,d=x/p.hw;
  const uphill=S(.45+.74*p.cross*d);
  const carry=(.37+.43*uphill+.17*abs(d))*(.31+.69*u.formation)*(1-.71*w);
  const shards=carry*(u.rubble*.97+.35*u.gravel);
  const fines=u.damp*(.29+u.shaded*.49+.13*u.ascent)*(.16+.86*w+.14*uphill);
  const mixed=c*(1-.57*u.shaded-.39*u.smooth)+fines-shards;
  return crossfade(c,max(-.96,min(.94,crossfade(mixed,.89,z.edge))),u.focus);
 }
 g.trailCover=(m,x)=>{
  const c=oldCover(m,x);
  if(!(m>m0&&m<m1))return c;
  const u=context(m);
  return u.focus?cover(u,x,c,wearAt(u,x),patch(m,x)):c;
 };
 g.trailHazard=(m,x,wet=0)=>{
  const r=oldHazard(m,x,wet);
  if(!(m>m0&&m<m1))return r;
  const u=context(m);
  if(!u.focus)return r;
  const z=patch(m,x);
  r.loose*=1-u.focus*(.31*u.shaded+.21*u.smooth+.35*z.edge);
  r.mud=max(r.mud,u.focus*z.water*(.08+.83*sat(wet)));
  return r;
 };
 g.trailRow=m=>{
  const base=old(m);
  if(!(m>m0&&m<m1))return base;
  const u=context(m),p=u.p;
  if(!u.focus)return base;
  const humidity=.36+.64*u.damp;
  const brush=.18+.82*sat(u.formation*1.27-.08);
  const breadth=.46+.21*cos(.33*m);
  const crack=sin(m*.68+.45*cos(m*.92))*sin(m*.19);
  const mobile=u.loose*(.38+u.gravel*.59+.27*u.corner)*(1-.48*u.smooth);
  const activity=sat(max(u.rubble,u.gravel*(.81+.19*brush)));
  return (x,out)=>{
   const oldY=base(x,out),weight=u.focus*(1-S((abs(x)/p.hw-.61)/.34));
   if(!weight)return oldY;
   const z=patch(m,x),w=wearAt(u,x);
   const rim=bell((abs(abs(x-u.axis)-u.gauge)-.37)/.20);
   const groove=(.014+.021*u.shaded+.011*u.ascent+.008*u.corner)*w;
   const bead=.011*rim*(.35+.65*brush);
   const along=m+x*(p.cross<0?-.45:.45)+.16*sin(m*.31+x*.95);
   const run=bell(sin(along*1.13+.37*cos(along*.32))/.55)*S((crack-.27)*3);
   const grain=sin(m*5.41+2.88*x+.35*sin(4*x))+cos(8.21*m-3.52*x+.81*cos(m*.65));
   const short=.0068*grain+.006*cos(3.84*along+2.9*x)+.008*sin(2.09*m-1.78*x+.74*cos(m*1.39));
   const clast=short*(.45+.55*brush)*(1-.62*w)*(.42*u.rubble+mobile);
   const cut=run*(.013+.017*u.runoff)*mobile;
   const silt=(.009*sin(m*.92+.5*x)+.008*cos(1.54*m-3.27*x))*humidity;
   const smooth=oldY*(1-.38*u.smooth-.26*u.shaded-.12*u.ascent);
   const drain=bell(sin(along*1.9+.67*crack)/.59)*.007*u.rubble;
   let y=smooth+clast-cut+u.loose*(silt-groove+bead)-drain;
   if(z.edge||z.rim){
    if(z.water)y=crossfade(y,z.p.h-u.height-z.p.cut+.003*grain,z.water);
    y+=z.rim*.018;
   }
   if(out){
    out[0]=sat(out[0]+weight*(.42*run*mobile+.74*z.water+.21*w*u.loose));
    out[1]=sat(out[1]+weight*w*(1-out[1])*(.88*u.loose+.34*u.rubble));
    out[2]+=weight*.17*activity;
    out[4]=sat(max(out[4],weight*u.rubble*brush));
   }
   const maxDrop=z.water?.105:.055;
   return crossfade(oldY,min(.093,max(-.125,oldY-maxDrop,y)),weight);
  }
 };
 g.trailField=(m,x)=>m<=m0||m>=m1?0:g.trailRow(m)(x);
 g.wear={context,patch,pools,near,m0,m1,cement,third,six,temple,tunnel,fork};
}
