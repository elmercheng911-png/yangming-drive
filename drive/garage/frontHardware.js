// Fore wall hardware measured proportionally from Elmer's 01 and 04 previews.
// Local coordinates are in metres. Depth d is measured out from Z = -0.910.
// Compressed hinge/hasp depths keep all hardware inside the 40 mm sweep margin.
import * as T from '../vendor/three.module.min.js';
const F=-.910,B=1.375,T0=4.271,C=(T0+B)/2;
const {PI,cos,sin}=Math;
export function frontHardware(root,M,H,kind){
 const {group,mat,box,mesh,surface,pack}=H;
 const sea=kind==='ocean';
 if(!sea&&kind!=='space')return;
 const g=group(root);
 g.name=sea?'01 • Ocean Glass | twin champagne cam bars':'04 • Space Residence | four polished cam bars';
 const coating=(color,metal,rough,fill=.04)=>{
  const m=mat(color,metal,rough);
  m.emissive.copy(m.color).multiplyScalar(fill);
  m.envMapIntensity=1.17;
  return m;
 };
 const skin=sea?coating(0xe9e2d9,.225,.365,.126):coating(0xbfc5cd,.641,.292,.08);
 const rim=sea?coating(0xfaf6ed,.212,.285,.123):coating(0xcad1da,.723,.239,.084);
 const fold=sea?coating(0xbbae9d,.214,.415,.071):coating(0x67707c,.54,.397,.045);
 const plated=sea?coating(0xcaa270,.735,.219,.091):coating(0xccd4d9,.805,.184,.085);
 const shine=sea?coating(0xf0d3a2,.707,.2,.105):coating(0xe1e7eb,.784,.21,.071);
 const bronze=sea?coating(0x846445,.635,.329):coating(0x4c545e,.712,.31);
 const cast=sea?coating(0xd6b998,.521,.311,.098):coating(0x949ea9,.636,.32);
 const boot=coating(0x191c20,.21,.462),slot=coating(0x08090b,.052,.854);
 const blk=coating(0x2c3138,.4,.397);
 const block=(m,w,h,d,x,y,depth)=>box(g,m,w,h,d,x,y,F-depth);
 const pin=(m,r,h,x,y,dep,n=12,set='y')=>{
  const p=mesh(g,m,new T.CylinderGeometry(r,r,h,n),x,y,F-dep);
  if(set==='x')p.rotation.z=-PI/2;
  if(set==='z')p.rotation.x=PI/2;
  return p;
 };
 const bolt=(x,y,d,r=.006)=>pin(shine,r,.003,x,y,d,6,'z');
 // A bevelled rectangular stamp. Rings can have different radii, depths
 // and half-widths. Local P projects across the wall or around its return.
 function stamp(m,x,y,w,h,d,r=.005,bevel=.004,rise=.002){
  const point=(i,j)=>{
   const n=i%16,a=(Math.floor(n/4)+n%4/3)*PI/2;
   const ux=n<4||n>=12?1:-1,uy=n<8?1:-1;
   const dw=j===0?bevel:0,rad=r+dw;
   return [x+ux*(w/2-r)+rad*cos(a),y+uy*(h/2-r)+rad*sin(a),F-d+(j?0:rise)];
  };
  surface(g,m,16,1,(u,v,i,j)=>point(i,j));
  surface(g,m,16,1,(u,v,i,j)=>j?point(i,1):[x,y,F-d]);
 }
 // Recessed corner apertures on the nose, outer flank and roof. Raised
 // annular lips catch light without alpha maps or coplanar hole decals.
 function socket(P,w,h){
  const oval=(u,v)=>{
   const theta=2*PI*u,a=cos(theta),b=sin(theta);
   const soft=t=>Math.sign(t)*Math.pow(Math.abs(t),.738);
   return [w*soft(a)*v,h*soft(b)*v];
  };
  const bore=(m,layers)=>surface(g,m,24,layers.length-1,(u,v,i,j)=>{
   const [scale,rise]=layers[j];return P(...oval(u,scale),rise);
  });
  bore(slot,[[.001,.0006],[.86,.0006],[.951,.0021]]);
  bore(bronze,[[.948,.0021],[1,.0048],[1.077,.0058]]);
  bore(shine,[[1.074,.0058],[1.134,.0038],[1.198,.0002]]);
 }
 // Coaming, sill, gasket and two distinct door leaves.
 block(boot,2.372,T0-B-.024,.009,0,C,.002);
 for(const y of [B+.064,T0-.064]){
  block(rim,2.197,.124,.017,0,y,.005);
  block(cast,2.135,.008,.003,0,y+(y<C?.054:-.054),.0155);
 }
 for(const s of [-1,1]){
  block(rim,.084,2.68,.018,s*1.174,C,.004);
  block(boot,.043,2.626,.014,s*1.12,C,.011);
  const cx=s*.554;
  block(fold,1.089,2.575,.006,cx,C,.006);
  block(boot,.021,2.612,.017,s*.012,C,.012);
  block(blk,.005,2.601,.006,s*.017,C,.022);
  if(sea){
   // Three shallow pressed channels per door. A real return face joins
   // the recessed panel to the main sheet on all four edges of each rib.
   for(const y of [C-.595,C,C+.595]){
    const a=.409,h=.029,b=.452,k=.083;
    const inner=[[-a,-h],[a,-h],[a,h],[-a,h]],outer=[[-b,-k],[b,-k],[b,k],[-b,k]];
    block(skin,.818,.058,.002,cx,y,.0104);
    for(let i=0;i<4;i++)surface(g,[rim,skin,fold,skin][i],1,1,(u,v)=>{
     const [dx,dy]=(v?outer:inner)[(i+u)%4];return [cx+dx,y+dy,F-(v?.015:.0114)];
    });
    for(const j of [-1,1])block(skin,.086,.166,.006,cx+j*.495,y,.012);
   }
   for(const [a,b] of [[-1.279,-.678],[-.512,-.083],[.083,.512],[.678,1.279]])
    block(skin,1.076,b-a,.006,cx,C+(a+b)*.5,.012);
  }else{
   block(skin,1.076,2.555,.008,cx,C,.01);
   // Directional brushed finish by alternating shallow pressed bands.
   for(let i=-3;i<=3;i++)block(rim,.0016,2.513,.001,cx+i*.132,C,.0145);
  }
  for(const y of [B+.308,T0-.308]){
   block(fold,1.065,.007,.002,cx,y,.016);
   block(rim,1.065,.004,.002,cx,y+.005,.016);
  }
  for(const y of [B+.069,T0-.069]){
   const x=s*1.15;
   block(cast,.149,.138,.171,x,y,-.0615);
   stamp(cast,x,y,.139,.13,.026,.008,.004,.002);
   socket((u,v,d)=>[x+u,y+v,F-.026-d],.029,.043);
   socket((u,v,d)=>[s*(1.2245+d),y+v,F+.061+u],.034,.042);
   if(y>C)socket((u,v,d)=>[x+u,T0+d,F+.059+v],.032,.041);
  }
  // Four independently pinned hinge straps on each leaf.
  for(const y of [B+.268,B+1.04,B+1.825,T0-.269]){
   const x=s*1.14;
   stamp(sea?rim:blk,s*1.099,y,.171,.087,.021,.012,.006,.004);
   pin(bronze,.013,.115,x,y,.025,12);
   for(const j of [-1,0,1])pin(j?cast:shine,.014,.032,x,y+.036*j,.025,12);
   stamp(sea?skin:plated,s*1.065,y,.104,.062,.025,.009,.004,.004);
   for(const a of [1.034,1.097])bolt(s*a,y,.027);
  }
  // Bar centres differ by model. Both use separate keeper, latch pin,
  // safety catch, pivot saddle, guide collars and top/bottom rotary cams.
  for(const a of sea?[.269]:[.166,.531]){
   const x=a*s,cy=B+.508;
   pin(bronze,.013,2.696,x+.004*s,C,.021);
   pin(plated,.012,2.712,x,C,.026,16);
   for(const j of [-1,1]){
    const y=C+j*1.333;
    stamp(bronze,x,y,.087,.062,.02,.004,.005,.003);
    stamp(plated,x,y,.062,.047,.027,.005,.004,.004);
    pin(shine,.013,.021,x,y+.025*j,.025);
    for(const i of [-1,1])bolt(x+i*.033,y,.024,.0049);
   }
   for(const y of [B+.214,B+.969,B+1.831,T0-.245]){
    stamp(bronze,x,y,.072,.038,.02,.005,.004,.003);
    pin(shine,.014,.026,x,y,.025,16);
    for(const i of [-1,1])bolt(x+i*.027,y,.022,.0046);
   }
   const dir=sea||a<.3?s:-s,L=sea?.368:.135;
   stamp(bronze,x,cy,.07,.094,.021,.009,.002,.003);
   pin(shine,.013,.082,x,cy,.026);
   const px=x+dir*L*.641;
   stamp(cast,px,cy,.062,.104,.022,.007);
   for(const j of [-1,1])bolt(px,cy+.037*j,.026);
   block(plated,L,.019,.009,x+dir*L*.5,cy,.032).rotation.z=dir*.018;
   pin(shine,.011,.039,px,cy,.028);
   pin(bronze,.007,.023,px,cy,.029,10,'x');
   bolt(x,cy,.037);
  }
 }
 if(!sea){
  // Narrow red/white retroreflective strip on the outside of the front beam.
  const reflect=coating(0xecefe8,.222,.251,.138),red=coating(0xbc3025,.237,.237,.127);
  block(boot,2.343,.129,.03,0,B-.078,-.009);
  block(blk,2.257,.089,.007,0,B-.074,.009);
  for(let i=0;i<11;i++)block(i%2?reflect:red,.19,.061,.005,(i-5)*.195,B-.074,.015);
  for(const s of [-1,1])bolt(1.118*s,B-.074,.017);
 }
 pack(g);
 return g;
}
