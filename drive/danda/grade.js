// Both wheel suspension and tessellation use metres along the surveyed road.
// Keep a continuous profile across chunk boundaries and front/rear contacts.
import {liuField,wornRow} from './liufenTrack.js';
import {placeHazards} from './hazards.js';
const {abs,sin,imul,min,max,floor}=Math;
export function hash(i){
 let n=imul(i^0x123891d,0x9e3779b1);n=imul(n^(n>>>16),0x27d4eb2d);
 return ((n^(n>>>15))>>>0)*2.3283064365386963e-10;
}
const saturate=x=>min(1,max(0,x)),ease=x=>x*x*(3-2*x);
const bell=x=>{const t=max(0,1-x*x);return t*t};
function noise(x){const i=floor(x),a=hash(i);return a+(hash(i+1)-a)*ease(x-i)}
export function makeup(g){
 const start=g.gravel,end=g.stations.at(-1);
 g.trailStartIndex=g.bridges[0].end;
 placeHazards(g,hash);
 liuField(g,hash);
 const throats=g.tunnels.map(b=>[g.stations[b.start],g.stations[b.end]]);
 // A gouge and a small downhill berm. Each event has distinct depth, skew
 // and width; taper away well before the seed cell changes.
 function row(m){
  const pocket=floor(m/13),wash=floor(m/37);
  const local=m-13*pocket-3.4-6.2*hash(pocket+613);
  const cut=m-37*wash-7-22*hash(wash+717);
  const P=g.trailCondition(m),scar=P.broken,localRow=wornRow(g,m,P);
  let mask=ease(saturate((m-start)/4))*ease(saturate((end-m)/5));
  for(const [a,b] of throats)if(m>a-6&&m<b+6)mask*=.24+.76*ease(saturate(max(a-m,m-b)/6));
  const weather=.46+.54*P.rough+.24*noise(m*.062)+.18*scar+.13*P.notch;
  // Isolated scuffs and eroded channels; no permanent raised centre strip.
  const rut=.022*ease(saturate((noise(.069*m)-.42)*2.1));
  const shift=.59*(noise(.098*m+63)-.5)+.38*sin(.068*m)+.22*(noise(m*.325)-.5);
  const gauge=.65+.48*(noise(m*.13)-.5);
  const potholeX=hash(pocket+712)<.5?-gauge:gauge;
  const cross=potholeX+(.5-hash(pocket+87))*.58;
  const deep=(hash(pocket+173)>.28?.029+.042*hash(pocket+103):0);
  const rx=1/(.25+.45*hash(pocket+105)),rz=1/(.42+.833*hash(pocket+34));
  const diagonal=(hash(wash+310)>.5?1:-1)*(.30+hash(wash+135)*.65);
  const eroded=hash(wash+441)>.19?.028+.037*hash(wash+844):0;
  const broad=(noise(m*.51)-.5)*.032;
  const ripple=(noise(m*1.57)-.5)*.018+(noise(m*.047)-.5)*.009;
  const left=noise(m*.89+401)-.5,right=noise(m*.98-451)-.5;
  const heave=(noise(m*.76+600)-.5)*.036;
  // out = surface depression, eroded bed, channel coverage, local roughness.
  return (d,out)=>{
   const x=d+shift,u=abs(x),width=.55+.31*(x<0?left:right);
   const lane=bell((u-gauge)/width)*ease(saturate((noise(m*.21+(x<0?398:632))-.33)*2.3));
   const crown=bell(u/1.85),patch=g.trailCover(m,d);
   const mud=max(0,patch),loose=max(0,-patch);
   const pit=deep*bell((x-cross)*rx)*bell((local+d*.23)*rz);
   const j=cut+d*diagonal+.116*sin(4*d+.8*m);
   const scour=eroded*(bell(j*2.17)-.51*bell((j-.57)*2.94))*(.88+.12*sin(2*d));
   const stone=noise(m*1.89+.55*d)*.016+noise(m*2.2-d*2.15)*.013-.0145;
   const undulation=broad+ripple+heave*crown+.018*(left+right+d*.49*(right-left));
   const edge=ease(saturate((abs(d)/P.hw-.66)*3.1));
   const bed=saturate(P.dirt+(1.-P.dirt)*(.24*edge+1.28*loose));
   const angular=stone*(1+P.rough*.77+loose*.76);
   const shoulder=.017*edge*P.rough;
   const runoff=.19+.59*P.drain+.31*P.grade*4;
   const relief=weather*(undulation+angular)+.007*crown+shoulder-rut*lane-pit*(.32+.53*P.rough)-scour*runoff;
   const cement=undulation*.20+stone*.14+.003*crown;
   const h=mask*((1-bed)*cement+bed*(relief*(1-.59*mud)-.047*mud+.017*loose));
   if(out){out[0]=mask*bed*min(1,pit*11+max(0,scour*runoff)*15);out[1]=mask*lane*bed;out[2]=weather;out[3]=patch;out[4]=bed}
   const base=min(.086,max(-.122,h));
   return localRow?localRow(d,base,out,patch):base;
  };
 }
 g.trailRow=row;
 g.trailField=(m,d)=>m<=start||m>=end?0:row(m)(d);
}
