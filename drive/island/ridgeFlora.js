// West side of the pass. Source imagery for CHM © 2016 Vantor.
// Canopy height v2, Meta + WRI 2026 (CC BY 4.0). We use the height and
// gaps, not a map of individual species. Locations are stable estimates.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {indexed,plan} from '../taroko/floraModel.js';
import {createPlants} from '../taroko/floraShapes.js';
const {abs,min,max,floor,hypot}=Math;
const roadIDs=new Set(['is-hehuan_0_14','is-dayuling_0_1','is-cross8_2632_4237']);
const smooth=(x,a,b)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const nearZone=(x,z)=>x<-39300&&x>-50500&&z>89900&&z<107900;
let source;
export function ridgeLoad(x,z){
 if(!nearZone(x,z))return null;
 return source??=fetch(new URL('./ridgeFlora.bin',import.meta.url)).then(async r=>{
  if(!r.ok)throw Error('林冠高度 '+r.status);
  const f=indexed(await r.arrayBuffer());
  return f
 }).catch(e=>{console.warn('合歡山高程林帶資料讀取失敗，保留舊版。',e);source=null;return null})
}
// The 2 m samples near the road also affect relief at the far end of
// the tree fade. Keep terrain colour modulation off built and water masks.
export function crownContact(field,x,z,type){
 if(!field||type>=3)return 0;
 x+=13000;z-=96000;
 const h=field(x,z);if(h===255)return 0;
 const a=field(x+5,z),b=field(x-5,z),c=field(x,z+5),d=field(x,z-5);
 if(max(a,b,c,d)===255)return 0;
 return .55*smooth(h,2,19)+.45*smooth(.25*(a+b+c+d),2,19)
}
export function ridgeLayout(g,field,site){
 const base=plan(g,field,site.ground,site);
 const blocked=(x,z)=>g.townsBlocked?.(x,z)||g.upperCleared?.(x,z)||g.ridgePlacesCovered?.(x,z)||g.ridgeClear?.(x,z);
 function sow(X,Z,low){
  const list=base.sow(X,Z,low);
  let n=0;
  for(const p of list){
   const {x,z,y,raw}=p;
   if(g.ridgePlacesCovered?.(x,z)||g.ridgeClear?.(x,z))continue;
   // Do not fill an unknown opening with a uniform understorey. At
   // Hehuan keep a short grass/bamboo profile, unlike the lower valley.
   if(low){
    if(!raw&&y<2660&&site.cover.sample(x,z)!==2){
     if(p.k!==13||p.room>7.5)continue;
     p.H*=.62;p.radius*=.86
    }
    if(y>2860&&raw<4){
     const open=smooth(y,2860,3170);
     if(p.k===7||p.k===8||p.k===9)p.k=p.var?10:11;
     p.H*=1-.28*open;
     p.red*=.91+.09*open;p.green*=.98;p.blue*=.94
    }
   }else{
    // Reject narrow height spikes on cliffs and tall free-standing
    // returns against open ground. Small gaps are retained, not smoothed shut.
    const a=base.chm(x+3.3,z),b=base.chm(x-3.3,z),c=base.chm(x,z+3.3),d=base.chm(x,z-3.3);
    if(max(a,b,c,d)===255)continue;
    const support=(a>=4)+(b>=4)+(c>=4)+(d>=4);
    if(!support&&raw>10)continue;
    const band=smooth(y,2640,3130);
    // In the transition retain both drooping hemlock and whorled fir
    // silhouettes. A fir-shaped canopy above the treeline is never
    // introduced when the field has no crown.
    if(y>2810&&p.k<4&&p.k!==3)p.k=5;
    if(p.k===6&&y<3070&&p.var===1&&support===4)p.k=5;
    if(y>3000&&p.k===4)p.k=6;
    const shelter=.25*support;
    p.radius*=1-(.14+.12*(1-shelter))*band;
    p.H*=1-.08*band*(1-shelter);
    p.asym*=1-.09*band*(1-shelter);
    p.red*=1-.06*shelter;p.green*=1-.035*shelter;p.blue*=1+.06*band;
   }
   list[n++]=p
  }
  list.length=n;
  return list
 }
 return {...base,sow,blocked}
}
export function ridgeForest(group,g,site){
 const root=new T.Group();root.name='合歡山至梨山・林冠高度與林緣';group.add(root);
 let tiles=new Map(),pastX=Infinity,pastZ=Infinity,quality=-1,revision=-1,templates,layout;
 const stats=g.ridgeGreen={name:root.name,active:false,visits:0};
 function add(slot,p){
  p.h=p.H/slot.H;p.w=p.radius/slot.R;slot.add(p)
 }
 return function update(eye,e,q=2){
  const {x,z}=eye;
  if(!roadIDs.has(g.current?.id)||!site.ridge||site.ridge(x+13000,z-96000)===255){
   if(stats.active){tiles.clear();quality=-1}
   root.visible=stats.active=false;return false
  }
  if(!templates){layout=ridgeLayout(g,site.ridge,site);templates=createPlants(root)}
  const {tree,lower,mid,far,all,viewer,mat,band}=templates;
  root.visible=stats.active=true;
  q=mobile?0:min(2,max(0,q|0));
  viewer.value.set(x,z);
  mat.wet.value=max(0,min(1,e.wet||0));mat.snow.value=max(0,min(1,e.snow||0));
  if(q===quality&&revision===g.townRevision&&(x-pastX)**2+(z-pastZ)**2<81)return true;
  pastX=x;pastZ=z;quality=q;revision=g.townRevision;
  const [near,middle,distant]=[[52,122,302],[86,193,564],[111,274,899]][q];
  band.value.set(near,middle,distant);
  const active=new Set(),bound=distant+104;
  let count=0,herbs=0,retained=0;
  for(let i=floor((x-bound)/64);i<=floor((x+bound)/64);i++)for(let j=floor((z-bound)/64);j<=floor((z+bound)/64);j++){
   const r=hypot(64*i+32-x,64*j+32-z);
   if(r>bound)continue;
   const id=i*65536+j;
   let b=tiles.get(id);
   if(!b){b={tops:layout.sow(i,j,false)};tiles.set(id,b)}
   active.add(id);
   for(const p of b.tops){
    const d=(x-p.x)**2+(z-p.z)**2;
    if(d>(distant+15)**2){retained++;continue}
    if(layout.blocked(p.x,p.z))continue;
    if(d<(near+14)**2)add(tree[p.k][p.var],p);
    if(d>(near*.54-12)**2&&d<(middle+14)**2)add(mid[p.k],p);
    if(d>(middle*.61-13)**2)add(far[p.k],p);
    count++
   }
   if(r<near+72){
    b.lower??=layout.sow(i,j,true);
    for(const p of b.lower){
     if((x-p.x)**2+(z-p.z)**2>(.91*near+14)**2||layout.blocked(p.x,p.z))continue;
     add(lower[p.k-7],p);herbs++
    }
   }
  }
  for(const pair of all)pair.flush();
  for(const id of tiles.keys())if(!active.has(id))tiles.delete(id);
  Object.assign(stats,{trees:count,herbs,tiles:tiles.size,buffered:retained,bands:[near,middle,distant],eye:[x,z],visits:stats.visits+1});
  return true
 }
}
