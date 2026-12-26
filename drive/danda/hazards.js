// Traction estimates derived from the same continuous route field as the visual
// surface. Neither storm damage nor the location of individual stones was surveyed.
import {slopeData} from './slopeProfile.js';
const {min,max,abs}=Math;
const sat=x=>min(1,max(0,x)),ease=x=>(x=sat(x),x*x*(3-2*x)),mix=(a,b,t)=>a+(b-a)*t;
export function placeHazards(g){
 const a=g.stations,last=a.length-1,gate=a[g.stops.find(([,name])=>name==='二分所')[0]];
 const crags=a[g.stops.find(([,name])=>name==='天馬彎')[0]],upper=a[g.stops.find(([,name])=>name==='六分所')[0]];
 const end=a[last],start=a[g.trailStartIndex],tunnels=g.tunnels.map(t=>[a[t.start],a[t.end]]);
 if(slopeData.length!==4*a.length)throw Error('丹大斷面與路網版本不相符');
 let prev=-1,P;
 function profile(m){
  if(prev===m)return P;
  let i=0,j=last;
  while(j>i+1){const k=(i+j)>>1;if(a[k]>m)j=k;else i=k}
  const t=sat((m-a[i])/(a[j]-a[i])),f=k=>mix(slopeData[4*i+k],slopeData[4*j+k],t)/255;
  const cross=(f(0)-.5)/.36,drain=f(1),grade=f(2)/4,gap=f(3),hw=mix(g.widths[i],g.widths[j],t)/2;
  let tunnel=0;
  for(const [lo,hi] of tunnels)if(m>lo-6&&m<hi+6)tunnel=max(tunnel,1-ease(max(lo-m,m-hi)/6));
  // A broad rockfall belt, feathered around the documented 12–21 km area.
  const broken=ease((m-crags+5100)/1600)*ease((upper-m-900)/1500);
  const notch=ease((m-crags+400)/550)*ease((crags+2200-m)/560);
  const cliff=ease((abs(cross)-.29)/.87),dirt=ease((m-gate+4)/7);
  const rough=sat(.28+.31*cliff+.18*gap+.12*broken+.12*notch+.12*grade*4);
  const loose=(.07+.25*gap+.27*cliff+.12*broken+.18*notch+.13*grade*4)*(1-tunnel);
  const deposit=ease((cliff*.56+drain*.33+gap*.48-.69)/.39);
  const saturation=ease((drain-.48)/.47)*(1-.78*ease((grade-.025)/.155))*(1-.70*gap)*dirt*(1-tunnel);
  prev=m;return P={m,hw,cross,grade,gap,drain,tunnel,rough,loose,broken,deposit,saturation,dirt,notch};
 }
 g.trailCondition=profile;g.trailSeed=0;g.trailHazards=[];
 g.trailCover=(m,d)=>{
   if(!(m>start&&m<end))return 0;
   const p=profile(m),side=d/p.hw,edge=ease((abs(side)-.58)/.39);
   const toe=ease(.46+side*p.cross*.85);
   const tracks=1-ease((abs(abs(d)-.76)-.11)/.44);
   const slopeLoad=(.41+.59*toe)*(.56+.44*edge);
   const aggregate=mix(p.deposit*slopeLoad*.84,p.loose*(.38+.24*toe+.35*edge-.165*tracks),p.dirt);
   const damp=p.saturation*max(.54,tracks+.16*toe);
   const blend=ease((m-start)/7)*ease((end-m)/8);
   return blend*(1-p.tunnel)*max(-.95,min(.96,1.24*damp-aggregate));
 };
 g.trailHazard=(m,d,wet=0)=>{
   if(!(m>start&&m<end))return {mud:0,loose:0};
   const p=profile(m),cover=g.trailCover(m,d);
   const loose=sat(max(-cover,p.loose*p.dirt*.76))*(1-.9*p.tunnel);
   return {mud:max(0,cover)*(.14+.86*sat(wet)),loose}
 };
}
