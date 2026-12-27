// Upper Liwu, only on the two eastbound sections of provincial highway 8.
// See 製作資料/大禹嶺關原天祥_峽谷實景精修版/flora for references.
// Crown heights CHMv2 © Meta/WRI, source imagery © 2016 Vantor, CC BY 4.0.
// None of these measurements labels a species or resolves a stem position.
const {min,max,hypot,floor,imul}=Math;
const smooth=(a,b,v)=>{let s=max(0,min(1,(v-a)/(b-a)));return s*s*(3-2*s)};
const random=(x,z)=>((imul(floor(x*8),37931729)^imul(floor(z*8),174533827))>>>0)/4294967296;
export const isCentral=id=>id==='is-cross8_4237_4591'||id==='is-cross8_4591_7879';

export function centralLayout(g,base,site){
 const {chm,height}=base;
 const blocked=(x,z)=>g.upperCleared?.(x,z)||g.centralClear?.(x,z)||g.townsBlocked?.(x,z)||g.ridgeClear?.(x,z);
 // Resolve a neighbourhood rather than applying one nominal canopy height
 // to an entire patch. In the sheltered mixed forest the taller returns
 // favour spruce/hemlock, shorter returns the broadleaf midstorey. Above
 // Guanyuan open crowns give pines more weight. Deterministic, not a census.
 function forms(p){
  const {x,z,y,raw,room}=p;
  const a=chm(x+3.9,z),b=chm(x-3.9,z),c=chm(x,z+3.9),d=chm(x,z-3.9);
  if(max(a,b,c,d)===255)return false;
  const support=(a>=4)+(b>=4)+(c>=4)+(d>=4);
  if(!support&&raw>10||raw>max(a,b,c,d)+12)return false;
  const exposure=1-.25*support,neighbours=.25*(a+b+c+d);
  const canopy=smooth(8,21,.71*raw+.29*neighbours);
  const low=smooth(1430,2110,y),high=smooth(2075,2480,y);
  const q=random(x,z),f=random(z+21,x-8),shade=random(floor(x/39),floor(z/39));
  const edge=1-smooth(8,32,room);
  const cone=low*(.082+.43*canopy+.205*high+.11*shade)*(1-.47*edge);
  if(q>=cone){
   p.k=f<.32+.34*exposure+.24*shade+.08*high?0:1;
  }else if(y>2680&&p.k===6){
   // Existing fir-shaped leaders retained only high on the upper ridges.
  }else if(f<(.07+.14*high+.39*exposure)*(.47+.53*shade)){
   p.k=3;
  }else if(f>.86+.13*high&&y<2410){
   p.k=2;
  }else p.k=random(x+591,z-627)<.33+.21*high?5:4;
  // Stable colour by ecological group and occupied neighbours. Keep
  // existing moisture and ambient lighting in the shared material.
  const cool=[.2,0,.42,.14,.91,.74,1][p.k];
  p.red*=1.04-.14*cool;p.green*=1-.053*cool;p.blue*=.93+.15*cool;
  p.H=min(p.H,raw+.25,neighbours+8);
  const span=p.k<2?.448:p.k===3?.338:p.k===5?.273:.231;
  p.radius=min(p.room-1.21,1.25+span*p.H,p.k<2?7.6:5.65);
  p.radius*=.92+.077*shade;
  return true;
 }
 function sow(i,j,low){
  const list=base.sow(i,j,low);
  let n=0;
  for(const p of list){
   const {x,z,y,room,raw}=p;
   if(blocked(x,z))continue;
   if(!low&&!forms(p))continue;
   const isolate=room<22;
   if(isolate){
    const r=g.near(x,z,32);
    if((r?.tunnel||r?.bridge)&&room<p.radius+3.1)continue;
    const sx=(height(x+.67,z)-height(x-.67,z))/1.34,sz=(height(x,z+.67)-height(x,z-.67))/1.34;
    const rise=hypot(sx,sz);
    if(rise>(low?2.24:2.53))continue;
    if(!low&&rise>1.65){
     // Only keep short, well supported individuals on steep cuts.
     if(raw<5||chm(x+2,z)<4&&chm(x-2,z)<4&&chm(x,z+2)<4&&chm(x,z-2)<4)continue;
     p.H*=.86;p.radius*=.93;
    }
    if(low){
     // Ground blades follow the graded verge, not uncut 20 m topography.
     p.sx=sx*.93;p.sz=sz*.93;p.radius=min(p.radius,1.9/(.57+rise));
    }
   }
   if(low){
    // Group understory on occupied margins: broadleaf shrubs, arching
    // ferns and grass clumps rather than a row of identical rosettes.
    if(raw>2&&y<2550){
     const a=random(x+38,z-21);
     if(p.k===7&&a<.46||p.k===8&&a<.39)p.k=9;
     if(y<1340&&a>.81&&p.k===9)p.k=12;
     p.H*=1.07+.24*a;p.radius=min(room-.65,p.radius*(1.1+.31*a));
    }
    if(raw<=2){
     // A zero crown return does not imply turf. Use a patch of low
     // foliage only on grassland, woodland or the measured canopy edge.
     const surface=site.cover.sample(x,z);
     const edge=chm(x+2,z)>0||chm(x-2,z)>0||chm(x,z+2)>0||chm(x,z-2)>0;
     if(!raw&&!surface&&!edge)continue;
     const pocket=.5+.23*Math.sin(.96*x+.36*z)+.17*Math.cos(.8*z-.39*x)+.1*Math.sin(1.67*z-.79*x);
     const q=random(z+14,x+6);
     if(!raw&&surface!==2&&q>.16+.77*pocket)continue;
     p.k=q>.75&&raw?9:13;
     p.H=(raw?.26+.17*raw:.18)*(.58+1.22*pocket);
     p.radius=min(room-.65,(.46+1.46*pocket)*(.78+.61*q));
     const tint=.63+.28*pocket+.16*q;
     p.red*=tint*.87;p.green*=tint;p.blue*=tint*.94;
    }
    if(y>1940&&raw>10&&p.k===8)p.k=7;
   }
   list[n++]=p
  }
  list.length=n;
  return list
 }
 return {...base,sow,blocked}
}

// The island terrain quadtree changes triangle size under moving observers.
// Match the rendered triangle at every LOD, including the 5/10/20 m cells
// beyond the road. Do not plant in gaps cut out for tunnel bores.
export function liveSoil(holder){
 let grid=new Map(),last=new Map(),levels=[],holes=new WeakMap();
 function refresh(X,Z,range){
  const scales=new Set();
  grid.clear();
  for(const o of holder?.children??[]){
   const g=o.geometry;
   if(!o.visible||!g?.attributes?.flooded||!g.attributes.position||!g.index)continue;
   const pos=g.attributes.position.array;
   const step=pos[3],w=step*32;
   if(w<80||w>2560||pos[3*32]!==w)continue;
   const x=o.position.x,z=o.position.z;
   if(x>X+range||x+w<X-range||z>Z+range||z+w<Z-range)continue;
   const id=x/80*65536+z/80+w*1e8;
   scales.add(w);grid.set(id,g);
  }
  levels=[...scales].sort((a,b)=>a-b);
  let changed=last.size!==grid.size;
  if(!changed)for(const [k,v] of grid)if(last.get(k)!==v){changed=true;break}
  const prev=last;last=grid;grid=prev;
  return changed
 }
 function place(p,low){
  for(const w of levels){
   const X=floor(p.x/w)*w,Z=floor(p.z/w)*w;
   const geo=last.get(X/80*65536+Z/80+w*1e8);
   if(!geo)continue;
   const u=(p.x-X)*32/w,v=(p.z-Z)*32/w,i=floor(u),j=floor(v);
   const a=u-i,b=v-j,k=i+j*33,P=geo.attributes.position.array;
   if(geo.index.count!==6*(32*32+4*32)){
    let mask=holes.get(geo);
    if(!mask){
     const idx=geo.index.array;mask=new Uint8Array(33*33);
     for(let o=0;o<idx.length;o+=3){
      const A=idx[o],B=idx[o+1],C=idx[o+2];
      if(B===A+33&&C===A+34)mask[A]|=1;
      if(B===A+34&&C===A+1)mask[A]|=2;
     }
     holes.set(geo,mask)
    }
    if(!(mask[k]&(a>b?2:1)))return false;
   }
   const h=(1-max(a,b))*P[k*3+1]+min(a,b)*P[(k+34)*3+1]+Math.abs(a-b)*P[(k+(a>b?1:33))*3+1];
   if(!Number.isFinite(h))return false;
   p.y=h-(low?.042:.14);
   return true;
  }
  return !levels.length;
 }
 return {refresh,place}
}
