import {parkingDistance,lotY} from './xiaoyou.js';
import * as T from '../vendor/three.module.min.js';
import {detail,volcanicHeight,picnic} from './ridgeRelief.js';
import {lot} from './north.js';
import slopes from './eastSlope.js';
import {branchDistance} from './branch-space.js';
const {abs,min,max,floor,hypot}=Math,lerp=(a,b,t)=>a+(b-a)*max(0,min(1,t));
export function fitBanks(g,local,nearest=g.network.nearest){
 const {main,east,xiaoyou,west}=g.network,original=g.height;
 // The Xiaoyoukeng relief grid crosses both arms of a Yangjin hairpin.
 // The source TIN already contains the graded bed, whereas the coarser
 // relief grid samples the hillside. Preserve the full bench and drain,
 // then ease back into the hillside over 9 m outside the shoulder.
 // Apply the same mask to the render mesh and runtime height queries.
 function roadRelief(x,z,bed){
  const ridge=volcanicHeight(x,z,bed);
  if(ridge===bed)return bed;
  const edge=main(x,z,22);
  if(!edge)return ridge;
  const t=max(0,min(1,(edge.distance-edge.half-2.5)/9));
  return bed+(ridge-bed)*t*t*(3-2*t);
 }
 const ground=(x,z)=>roadRelief(x,z,original(x,z));

 // Hold the road bench level until the drainage ditch. Surveyed sections
 // at 16, 27 and 55 m then blend out into the 120 m regional DTM.
 function bank(p,x,z,old,mesh){
  const y=embankment(p,x,z,old,mesh);
  if(p.path===5||p.path<3||p.path===3&&p.distance<p.half+2.92)return y;
  const dist=parkingDistance(x,z);
  if(dist>12)return y;
  const apron=lerp(lotY(x)-(mesh?.33:0),y,(dist-2.4)/9.6);
  return p.path===3?lerp(y,apron,(p.distance-p.half-2.92)/4.5):apron;
 }
 function embankment(p,x,z,old,mesh){
  const r=p.distance,u=r-p.half;
  // The two bends immediately north of Zhonghu run almost parallel,
  // 16–70 m apart and at different elevations. Keep the surveyed cut of
  // the lower road intact. An upper-road DTM sample must not bury it.
  let blend=1;
  if(p.path===3&&p.i>xiaoyou.route.length-430){
   const m=main(x,z,26);
   if(m&&mesh&&u<1.45&&m.distance<m.half+2.7)return min(old,p.y-.32,m.y-.29);
   if(m&&m.distance<r&&m.distance<=m.half+2.7)return old;
   if(m&&u>1.45)blend=max(0,min(1,(m.distance-m.half-2.7)/10));
  }
  if((p.path===5||p.path===4)&&z>2180){
   const m=main(x,z,26);
   if(m&&m.distance<m.half+2.6){
    if(mesh&&u<=1.45)return min(old,m.y-.31,p.y-.30);
    if(m.distance<r||u>1.45)return old;
   }
   if(m&&u>1.45)blend=max(0,min(1,(m.distance-m.half-2.6)/10));
  }
  if(p.path===5&&mesh){
   const [a,b]=west.bridges[0],t=max(0,min(1,(p.i-a)/6,(b-p.i)/6,(26-r)/14));
   if(t)return lerp(min(old,p.y-.28),min(old,p.y-9.8),t);
   // At the Xinyuan junction the upper and lower half-widths nearly
   // touch. A vertex nearest the uphill arm can raise a whole face over
   // the lower left edge. Cap only their shared subgrade, not the deck.
   if(p.i>=925&&p.i<=932&&p.d<0&&u<=1.45){
    const [X,Y,Z]=west.route[921],gap=hypot(x-X,z-Z)-west.widths[921]*.5;
    if(gap<1.25)return min(p.y-.28,Y-.13+max(0,gap-.45)*.5);
   }
  }
  if(p.path<3&&(p.i<290||p.i>east.short.length-60&&p.path===1)){
   const m=main(x,z,26);
   if(m&&(m.distance<m.half+.15&&p.distance>m.distance||u>0&&m.distance<r+2)){
    if(!mesh&&p.i>east.short.length-60&&u<0)return m.y;
    return old;
   }
   if(p.i<290&&u>2.5)return old;
  }
  const under=mesh?.28:0;
  if(p.path===4){
   const shoulder=max(0,u-.97);
   return lerp(p.y-under,old,shoulder/8.3);
  }
  if(p.path===3&&mesh){
   const [a,b]=xiaoyou.bridge;
   const valley=max(0,min(1,(p.i-a)/11,(b-p.i)/11));
   if(valley>0&&r<36){
    const h=min(old,p.y-2.5-13*valley);
    const depth=valley*min(1,(36-r)/18);
    return lerp(r<6?p.y-.24:min(old,p.y-.26+(r-6)*.43),h,depth);
   }
  }
  if(u<=1.45)return p.y-under;
  const rows=p.path===5?west.slopes:p.path===3?xiaoyou.slopes:p.path===1?slopes.short:slopes.long,j=min(rows.length-2,floor(p.i/8)),a=rows[j],b=rows[j+1];
  const t=(p.i+p.u-a[0])/max(1,b[0]-a[0]),h=n=>lerp(a[n],b[n],t);
  const k=p.d<0?1:4;
  const start=p.half+1.45;
  let y=r<=16?lerp(p.y-under,h(k),(r-start)/(16-start)):
        r<=27?lerp(h(k),h(k+1),(r-16)/11):
        r<=55?lerp(h(k+1),h(k+2),(r-27)/28):lerp(h(k+2),old,(r-55)/23);
  // Creases at very close switchbacks should never mask either lane.
  if(u<4.5)y=min(y,p.y-under+max(0,u-2.35)*.52);
  return lerp(old,y,blend);
 }
 g.height=(x,z)=>{
  const p=nearest(x,z);
  const y=ground(x,z);
  if(p&&p.distance<p.half+.8)return bank(p,x,z,y,false);
  return picnic(x,z,p?bank(p,x,z,y,false):y,false);
 };
 g.network.foliageHeight=(x,z)=>{const p=local(x,z);return p?bank(p,x,z,ground(x,z),true):null};
 if(!g.terrain)return;
 // Split by edge midpoint, using the same depth on both sides of each
 // boundary. Leave every original physics triangle and its indices intact.
 const geo=g.terrain,v=geo.getAttribute('position').array,idx=geo.index.array;
 const pos=Array.from(v),indices=[],half=new Map();
 // Limit the extra cuts to the steep section past the Macao study. The
 // original 20 m TIN can span the whole bank with one planar triangle.
 const inGorge=(x,z)=>x> -1550&&x<3070&&z< -1570&&z> -6330;
 function northCut(x,z){
  const edge=main(x,z,20);
  if(!edge||edge.i<0)return null;
  const s=g.stations[edge.i];
  return s>19269.2&&s<28540?edge:null;
 }
 // At the boundary of a cut two shorter edges can qualify while the
 // diagonal stays fixed. Limit new edge generations using the shared
 // endpoints, so adjacent faces agree and no float32 slivers develop.
 const generation=new Map();
 function midpoint(a,b){
  const k=min(a,b)*4194304+max(a,b);
  if(half.has(k))return half.get(k);
  const i=3*a,j=3*b,x=(pos[i]+pos[j])/2,z=(pos[i+2]+pos[j+2])/2;
  const L=hypot(pos[i]-pos[j],pos[i+2]-pos[j+2]);
  const fine=detail(x,z,L)||x> -3437&&x< -3320&&z> -2238&&z< -2171&&L>2.5;
  if(L<3.6&&!fine)return -1;
  const p=local(x,z);
  const nearEnd=L>=64&&(local(pos[i],pos[i+2],44)||local(pos[j],pos[j+2],44));
  if(!fine&&!nearEnd&&(!p||p.distance>p.half+max(0,L-3)*1.2+2.8)){
   if(L<4.5||abs(pos[i+1]-pos[j+1])<1.1||!inGorge(x,z))return -1;
   const level=max(generation.get(a)||0,generation.get(b)||0);
   if(level>=4)return -1;
   const edge=northCut(x,z);
   if(!edge||edge.distance<edge.half+.85||edge.distance>edge.half+11.5)return -1;
   generation.set(pos.length/3,level+1);
  }
  const n=pos.length/3;
  pos.push(x,(pos[i+1]+pos[j+1])/2,z);half.set(k,n);
  return n;
 }
 function refine(a,b,c,depth=0){
  if(depth>19){indices.push(a,b,c);return}
  const u=midpoint(a,b),v=midpoint(b,c),w=midpoint(c,a);
  if(u>=0&&v>=0&&w>=0){
   refine(a,u,w,depth+1);refine(u,b,v,depth+1);refine(w,v,c,depth+1);refine(u,v,w,depth+1);
  }else if(u>=0){refine(a,u,c,depth+1);refine(u,b,c,depth+1)}
  else if(v>=0){refine(b,v,a,depth+1);refine(v,c,a,depth+1)}
  else if(w>=0){refine(c,w,b,depth+1);refine(w,a,b,depth+1)}
  else indices.push(a,b,c);
 }
 for(let i=0;i<idx.length;i+=3)refine(idx[i],idx[i+1],idx[i+2]);
 const uv=new Float32Array(pos.length/3*2);
 for(let i=0,j=0;i<pos.length;i+=3,j+=2){
  const x=pos[i],z=pos[i+2],p=local(x,z);
  let y=roadRelief(x,z,pos[i+1]);
  if(p)y=bank(p,x,z,y,true);
  if(!p||p.distance>p.half+1.05)y=picnic(x,z,y,true);
  if(!p&&inGorge(x,z)){
   const edge=northCut(x,z);
   if(edge){
    const u=edge.distance-edge.half,rise=y-edge.y;
    // Ease the toe of an uphill cut into the flat drain. Hold surveyed
    // road levels, bridge landings, access ways and the crest unchanged.
    if(u>1.4&&u<10&&rise>.18&&branchDistance(x,z,true,true)>3.5&&
       !g.bridges.some(([a,b])=>edge.i>=a-5&&edge.i<=b+5)){
     const weight=min(1,(u-1.4)*1.25,(10-u)*.22);
     y-=min(.39,rise*.33)*weight*weight*(3-2*weight);
    }
   }
  }
  // At the Jinshan merge, lane and stair pavement already rests on
  // the graded TIN from branches(). Keep its sub-base when the Taihe
  // leg raises a bank. Its split edges still interpolate the same plane.
  if(p?.path===1&&x>5620&&x<6000&&z< -6590&&z> -7060&&y>pos[i+1]){
   const d=branchDistance(x,z,true,true);
   if(d<5){
    const t=max(0,(d-2.4)/2.6);
    y=pos[i+1]+(y-pos[i+1])*t*t*(3-2*t);
   }
  }
  pos[i+1]=lot(x,z,y);
  uv[j]=.5+x/g.orthoSize;uv[j+1]=.5-z/g.orthoSize;
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 geo.deleteAttribute('normal');geo.setIndex(indices);geo.computeVertexNormals();
 // Height queries outlive mesh refinement. Release its scratch arrays and edge map.
 half.clear();generation.clear();pos.length=indices.length=0;
 geo.computeBoundingSphere();
}
