// Provincial 21 from Shuili, provincial 18 from Tataka to the ALS stop.
// Meta + World Resources Institute 2026 CHM v2, source imagery © 2016
// Vantor, CC BY 4.0. Numerical canopy heights only. See flora/植被驗證.md.
const roads=new Set(['is-n21_2570_2592','is-n21_2592_2862','is-n21_2862_3190','is-n21_3190_4765','is-n18_2995_3841']);
const terminal='is-n18_1820_2995';
const {min,max,hypot,abs,floor,imul,sin,cos}=Math;
const ramp=(a,b,v)=>{let s=max(0,min(1,(v-a)/(b-a)));return s*s*(3-2*s)};
function random(x,z){
 let n=imul(floor(x*8.1),37332117)^imul(floor(z*8.1),17839411);
 n=imul(n^(n>>>15),0x2c1b3c6d);n=imul(n^(n>>>12),0x297a2d39);
 return ((n^(n>>>15))>>>0)/4294967296
}
export function tatakaActive(g,x,z){
 const id=g.current?.id;
 if(roads.has(id))return true;
 if(id!==terminal)return false;
 const p=g.near(x,z,110);
 if(!p)return false;
 if(roads.has(p.road.id))return true;
 if(p.road.id!==terminal)return false;
 const m=p.road.dist;
 return m[p.i]+(m[p.i+1]-m[p.i])*p.t>=25100;
}
export function attachTataka(g,indexed){
 let pending;
 g.loadAlishanCHM=()=>pending??=(async()=>{
  const r=await fetch(new URL('./floraAlishan.bin',import.meta.url));
  if(!r.ok)throw Error('阿里山林冠 '+r.status);
  g.alishanCHM=indexed(await r.arrayBuffer());
 })().catch(e=>console.warn('阿里山林冠暫時無法取得，沿用一般植生',e));
 // Prewarm when driving in from neighbouring roads. This is purely a
 // data preload and never enables Tataka assets on another road.
 const approaches=[g.lookup.get('is-n21_2570_2592')?.points[0],g.lookup.get(terminal)?.points[4183]].filter(Boolean);
 g.preloadAlishan=(x,z)=>{
  if(!pending&&approaches.some(p=>abs(p[0]-x)<1350&&abs(p[2]-z)<1350))g.loadAlishanCHM()
 };
 if(roads.has(g.current?.id)||g.current?.id===terminal)return g.loadAlishanCHM()
}
export function tatakaLayout(g,base,site){
 const {chm,height}=base;
 const blocked=(x,z)=>g.townsBlocked?.(x,z)||g.upperCleared?.(x,z)||g.alishanClear?.(x,z);
 function tree(p){
  const {x,z,y,raw}=p;
  const a=chm(x+3.9,z),b=chm(x-3.9,z),c=chm(x,z+3.9),d=chm(x,z-3.9);
  if(max(a,b,c,d)===255)return false;
  const support=(a>=4)+(b>=4)+(c>=4)+(d>=4);
  if(!support&&raw>10||raw>max(a,b,c,d)+12)return false;
  const exposure=1-.25*support,neighbours=.25*(a+b+c+d);
  const tall=ramp(9,24,.68*raw+.32*neighbours);
  // Broadleaf valley, mid-elevation mixed forest, then the spruce and
  // hemlock belt. A site can fall in either neighbouring guild. The
  // 1,800 and 2,500 m transitions are not mapped species boundaries.
  const mixed=ramp(1650,2040,y),cool=ramp(2320,2620,y);
  const western=ramp(86700,92500,-x)*ramp(170800,174800,z);
  const q=random(x,z),f=random(z+21,x-8),stand=random(floor(x/46),floor(z/46));
  const skyline=ramp(2250,2530,y);
  const needle=mixed*(.19+.32*tall+.17*stand+.22*cool+.068*western+.18*skyline);
  if(y>2850&&q<ramp(2850,3150,y))p.k=6;
  else if(q>=needle)p.k=f<.32+.32*exposure+.23*stand+.07*cool?0:1;
  else if(f<.055+.21*exposure+.115*cool*(1-tall))p.k=3;
  else if(f>.77-.35*western+.17*cool&&y<2560)p.k=2;
  else p.k=random(x+591,z-627)<.32+.27*cool?5:4;
  // Less saturated foliage under a closed overstorey. Preserve the
  // stock game's lighting, transmitted light, snow accumulation and rain.
  const tint=[.19,.05,.62,.24,.95,.77,1][p.k];
  p.red*=1.04-.155*tint;p.green*=1-.075*tint;p.blue*=.93+.14*tint;
  p.H=min(p.H,raw+.25,neighbours+8);
  const span=p.k<2?.45:p.k===3?.347:p.k===5?.27:p.k===2?.218:.235;
  const spread=.82+.076*stand+.12*random(z-317,x+26);
  p.radius=min(p.room-1.32,(1.25+span*p.H)*spread,p.k<2?7.6:5.9);
  p.asym=.73+.27*random(x-90,z+415);
  if(p.k===3&&exposure>.36)p.asym*=.89;
  return true;
 }
 function sow(i,j,low){
  const list=base.sow(i,j,low);
  let n=0;
  for(const p of list){
   const {x,z,y,room,raw}=p;
   if(blocked(x,z))continue;
   if(!low&&!tree(p))continue;
   // Leave the kerb, bridge abutments, retaining wall and ditch clear.
   if(room<24){
    const r=g.near(x,z,33);
    const pad=r?.tunnel||r?.bridge?3.25:low?1.33:1.22;
    if(room<pad+(low?.42:1.13))continue;
    const sx=(height(x+.67,z)-height(x-.67,z))/1.34,sz=(height(x,z+.67)-height(x,z-.67))/1.34;
    const rise=hypot(sx,sz);
    if(rise>(low?2.09:2.24))continue;
    if(low){
     p.sx=sx*.94;p.sz=sz*.94;p.radius=min(p.radius,1.91/(.61+rise));
    }else if(rise>1.52){
     p.H*=.87;p.radius*=.93;
    }
    p.radius=min(p.radius,room-pad)
   }
   if(low){
    const surface=site.cover.sample(x,z);
    const f=random(z-92,x+16),pocket=.5+.24*sin(.78*x+.37*z)+.17*cos(.81*z-.39*x)+.09*sin(1.49*z-.79*x);
    if(raw<=2){
     const edge=chm(x+2,z)>0||chm(x-2,z)>0||chm(x,z+2)>0||chm(x,z-2)>0;
     if(!raw&&surface!==1&&surface!==2&&!edge)continue;
     if(!raw&&surface!==2&&f>.19+.68*pocket)continue;
     p.k=f>.68&&raw?9:13;
     p.H=(raw?.24+.16*raw:.145)*(.58+1.2*pocket);
     p.radius=min(p.radius,(.46+1.35*pocket)*(.78+.61*f));
     p.red*=.74+.19*pocket;p.green*=.79+.22*pocket;p.blue*=.8+.14*pocket;
    }else{
     if(y>2400&&raw<7&&f>.66)p.k=8;
     else if(y>2680&&f>.42)p.k=10;
     else if(y<1420&&f>.78)p.k=12;
     else p.k=f<.43?7:9;
     p.H*=.72+.59*pocket+.18*f;
     // Avoid large upright shoots on a sharp road cut.
     if(hypot(p.sx,p.sz)>1.14){
      p.H*=.77;p.radius*=.86;
      if(p.k===9&&f>.55)p.k=7
     }
     if(room>9)p.radius*=1.09+.17*pocket;
    }
   }
   list[n++]=p
  }
  list.length=n;
  return list
 }
 return {...base,sow,blocked}
}
