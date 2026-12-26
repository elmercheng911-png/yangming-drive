// Metres along the original 3-D centreline. The shared map pin projects to
// m 35310.65, 27.58 m off the track. The surface simulation stays on the road.
export const centre=35310.65,begin=centre-2000,end=centre+2000;
const {abs,sin,cos,min,max,floor}=Math;
const sat=x=>max(0,min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
const bell=x=>(x=max(0,1-x*x),x*x);
export function envelope(m){return smooth((2000-abs(m-centre))/35)}
// Hydrology is a game estimate. Use the road grade, estimated drainage and
// canopy openings to rank pockets. No surveyed puddle positions are implied.
export function liuField(g,hash){
 const S=g.stations,R=g.route,N=S.length-1;
 const bins=new Map(),pockets=[];
 function height(m){
  let i=0,j=N;while(i+1<j){const h=i+j>>1;if(S[h]<m)i=h;else j=h}
  return R[i][1]+(R[i+1][1]-R[i][1])*(m-S[i])/(S[i+1]-S[i]);
 }
 let seed=54130;const rand=()=>hash(seed++);
 for(let block=begin+38;block<end-70;){
  const run=34+rand()*61,post=block>centre;
  let best=-1,station;
  for(let j=0;j<13;j++){
   const m=block+run*(.10+.72*rand()),p=g.trailCondition(m);
   if(p.tunnel||p.hw<1.66||m>35240&&m<35320)continue;
   const score=.38*p.drain+.18*(1-p.gap)+.31*(1-smooth(p.grade*11))+.27*rand();
   if(score>best){best=score;station=m}
  }
  block+=run;
  if(!station)continue;
  const m=station,p=g.trailCondition(m),h=height(m);
  const grade=max(abs(height(m+1.6)-h),abs(height(m-1.6)-h))/1.6;
  const side=rand()<.5?-1:1;
  const offset=side*(.26+.68*rand()),rx=min(p.hw-abs(offset)-.34,.57+.68*rand());
  if(rx<.48)continue;
  const pool=grade<.056&&best>.55&&rand()<(post?.89:.67);
  const push=rand(),rz=pool?min(1.15+1.65*push,.052/max(.011,grade)):.95+2.77*push;
  const item={m,h,offset,rx,rz,grade,phase:rand()*6.28,skew:.41*(rand()-.5),
   muddy:pool||post||best>.63,pool,cut:.079+rand()*.046,wetness:.63+rand()*.34};
  pockets.push(item);
  for(let k=floor((m-10)/8);k<=floor((m+10)/8);k++){
   let l=bins.get(k);if(!l)bins.set(k,l=[]);l.push(item)
  }
 }
 const sample={basin:0,rim:0,mud:0,depth:0,water:0,bank:0};
 function patch(m,x,out=sample){
  out.basin=out.rim=out.mud=out.depth=out.water=out.bank=0;
  const cell=bins.get(floor(m/8));if(!cell)return out;
  for(const p of cell){
   const u=(m-p.m)/p.rz;
   if(abs(u)>2.22)continue;
   const drift=p.skew*u+.128*sin(3*u+p.phase)+.046*sin(7*u+4*x+p.phase);
   const v=(x-p.offset-drift)/p.rx;
   if(abs(v)>2)continue;
   const r=Math.sqrt(v*v*(1+.23*sin(4*u+.77*p.phase))+
       u*u*(1+.19*cos(v*5+p.phase)))+.049*sin(11*x+5*u+p.phase);
   const well=1-smooth((r-.21)/.86);
   const rim=bell((r-1.07)*3.38);
   const bank=1-smooth((r-.84)/.77);
   if(!bank&&!rim)continue;
   out.pocket=p;out.basin=well;out.rim=rim;out.bank=bank;
   out.mud=(p.muddy?.90:.47)*bank*p.wetness;
   out.depth=p.cut;out.water=p.pool?well:0;
   break;
  }
  return out;
 }
 const raw=g.trailCover,hazard=g.trailHazard;
 g.trailCover=(m,x)=>{
  const c=raw(m,x);
  if(m<=begin||m>=end)return c;
  const P=g.trailCondition(m),q=patch(m,x),blend=envelope(m);
  const w=abs(x)/P.hw;
  // Broken cut banks on the approach, shaded ruts in the descent.
  const field=.53+.31*sin(m*.16+x*.93)+.19*cos(.65*m-.73*x);
  const moisture=m>centre?smooth((m-centre)/53)*smooth((field-.34)/.65)*(.71-.46*P.gap):0;
  const soft=max(moisture*smooth((1-w)*3.7),q.mud+.10*q.basin);
  const breakUp=(.069+.24*P.gap+.15*P.rough)*smooth((field+.06)*1.24);
  const load=max(-.98,c-breakUp*(1-.9*soft));
  return c+blend*(max(load,load*(1-sat(1.75*soft))+soft)-c);
 };
 g.trailHazard=(m,x,wet=0)=>{
  const h=hazard(m,x,wet);
  if(m<=begin||m>=end)return h;
  const q=patch(m,x),w=sat(wet);
  h.mud=sat(max(h.mud,q.mud*(.65+.35*w)+q.water*.18));
  h.loose*=1-.71*q.bank;
  return h;
 };
 const pools=pockets.filter(p=>p.pool);
 // Capture the nearest basin with a horizontal mirror while the road is dry.
 // Keep the usual rain capture for the whole road during wet weather.
 const nearby=m=>{
  if(m<begin||m>end)return null;
  let hit=null,range=34;
  for(const p of pools){const d=abs(m-p.m);if(d<range){range=d;hit=p}}
  return hit;
 };
 g.liufen={begin,end,centre,pockets,pools,nearby,patch,height};
}
// One height field for both suspension and triangulation. Fall off across the
// shoulders. Blend back to the untouched surface at both scope boundaries.
export function wornRow(g,m,P){
 if(m<=begin||m>=end)return null;
 const {height,patch}=g.liufen,fade=envelope(m),quiet=1-.61*bell((m-35278)/94);
 const damp=smooth((m-centre+48)/200),drain=.46+.43*P.drain;
 const center=.27*sin(.19*m)+.15*sin(m*.58+3);
 const gauge=.73+.14*sin(.183*m);
 const wave=sin(m*.43)+.49*cos(m*.171)+.34*sin(m*.084);
 const weight=fade*quiet;
 const forecourt=smooth((m-35274)/7)*smooth((35321-m)/6);
 const y=height(m);
 return (x,h,out,patchCover)=>{
  const w=abs(x)/P.hw,shoulder=1-smooth((w-.58)/.36);
  if(!shoulder)return h;
  const pos=x-center,dir=pos<0?1:-1,dx=abs(pos)-gauge;
  const wash=.19+.81*smooth((.6+.38*sin(.146*m+dir*2)+.23*cos(.66*m+x)-.16)*1.32);
  const track=bell(dx/(.36+.083*sin(.42*m+dir)))*wash;
  const cross=sin(m*1.68+x*1.37+.48*sin(5*x));
  const cusp=bell((cross+.08)*2.7)*smooth((wave+.42)*.81);
  const pebble=sin(m*5.1+x*4.5+2.13*cos(m*.59))+sin(8.51*m-6.3*x-.58*sin(1.62*x));
  const chip=(.0046*pebble+.008*cos(m*3.14+x*3.52)+.011*cross)*(.48+.52*wash);
  const scarp=.018*bell((abs(dx)-.42)*5)*wash-.035*cusp*drain;
  const rut=(.018+.019*damp+.019*max(0,patchCover))*track;
  const q=patch(m,x),lip=.028*q.rim*(.65+.32*sin(4*m+6*x));
  const worn=h*(1.17-.25*q.bank)+chip*(1-.71*q.bank)+scarp-rut+lip;
  let target=worn-q.depth*q.basin;
  if(q.water){
   const p=q.pocket;
   // Level the floor locally. A bench can retain rain only if the bank
   // rises above the free surface on its downslope edge.
   const relative=p.h-y;
   target=worn+(relative-q.depth+.004*pebble-worn)*q.basin+q.rim*.012;
  }
  const k=shoulder*weight;
  if(out){
   out[0]=sat(out[0]+k*(q.basin*.84+.71*cusp+.22*track));
   out[1]=sat(out[1]+k*track*.84);out[2]+=k*(.27+.21*wash);
  }
  return (h+k*(max(-.149,min(.096,target))-h))*(1-.76*forecourt);
 };
}
