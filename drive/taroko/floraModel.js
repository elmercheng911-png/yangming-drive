// Liwu gorge and Hehuan. TWD97 CHMv2 sample, 128 metre blocks.
// Raster data: Meta and WRI (2026), CHMv2, © 2016 Vantor. CC BY 4.0.
// The height data do not identify species or stem locations.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {tatakaActive,tatakaLayout} from './floraTataka.js';
import {centralLayout,isCentral,liveSoil} from './floraCentral.js';
import {createPlants} from './floraShapes.js';
import {islandClear,gorgeClear} from './floraSeam.js';
const {abs,min,max,hypot,imul,floor,sin,cos,PI}=Math;
const key=(i,j)=>i*65536+j;
const rand=s=>()=>((s=(imul(s,1664525)+1013904223)>>>0)/4294967296);
const unit=t=>min(1,max(0,t));
const smooth=(t,l,h)=>(t=unit((t-l)/(h-l)),t*t*(3-2*t));
const newZone=id=>id==='is-hehuan_0_14'||id==='is-cross8_4237_4591'||id==='is-cross8_4591_7879';
export function indexed(pack){
 const n=new Uint32Array(pack,0,1)[0],ids=new Int32Array(pack,4,n*3),field=new Uint8Array(pack,4+12*n),tiles=new Map();
 let p=0;
 for(let i=0;i<ids.length;i+=3){
  const x=ids[i]+34624,z=ids[i+1]+1600,w=ids[i+2],d=128/w;
  tiles.set(key(x>>7,z>>7),{x,z,w,d,p});p+=d*d
 }
 if(p!==field.length)throw Error('林冠格網長度錯誤');
 return (x,z)=>{
  x+=34624;z+=1600;
  const b=tiles.get(key(floor(x/128),floor(z/128)));
  return b?field[b.p+floor((z-b.z)/b.w)*b.d+floor((x-b.x)/b.w)]:255
 }
}
const overlooks=[
 ['長春橋',23516,[2036.59,78.47,7148.01],[2073.01,50.36,7131.64]],
 ['寧安橋',25529,[848.46,103.57,5777],[873.47,81.21,5799.16]],
 // Distinguish the approach and the old trail in metre-based links.
 ['燕子口東',29573,[-2403.39,245.84,5723.38],[-2351,198,5662]],
 ['靳珩隧道西',30958,[-3608.05,268.8,5843.17],[-3604.11,231.61,5791.58]],
 ['流芳橋',32084,[-4586.45,290.7,5696.56],[-4596.76,254.83,5752.27]],
 ['九曲洞東',32723,[-5077.32,306.46,6030.91],[-4994.65,265,5983.67]],
 ['九曲洞西',34074,[-6247.83,342.29,5894.89],[-6171.4,296.98,5903.63]],
 ['慈母橋',35621,[-7293.96,372.88,5194.44],[-7252.59,333.8,5230.4]],
 ['稚暉橋',38687,[-9662.82,445.35,4749.82],[-9582,420.04,4797]]
];
function openVista(x,y,z,H,r){
 // Preserve the narrow observer-to-waterline window from the existing nine vistas.
 for(const [,,[X,Y,Z],[a,b,c]]of overlooks){
  if(abs(x-X)>110||abs(z-Z)>110)continue;
  const dx=a-X,dz=c-Z,k=((x-X)*dx+(z-Z)*dz)/(dx*dx+dz*dz);
  if(k<-.05||k>1.12)continue;
  if(hypot(x-X-dx*k,z-Z-dz*k)<3.8+k*19+r&&y+H>Y+(b-Y)*k-7&&y<Y+7)return true
 }
 return false
}
function roadBuffer(g){
 // The Taroko and island coordinate systems differ by (-13000,+96000).
 // Include the other bank's approach geometry in both clearance tests.
 const index=new Map(),width=26;
 function raster(p,r,k){
  const x=p[0],z=p[1];
  for(let i=floor((x-r)/width);i<=floor((x+r)/width);i++)for(let j=floor((z-r)/width);j<=floor((z+r)/width);j++){
   const id=key(i,j);
   if(!index.has(id))index.set(id,[]);
   index.get(id).push(k)
  }
 }
 function marks(line,typ){
  for(let j=1;j<line.length;j++){
   const [x,z,w,y]=line[j-1],[X,Z,W,Y]=line[j],dx=X-x,dz=Z-z,l=dx*dx+dz*dz;
   if(l===0)continue;
   const r=max(w,W)+11;
   raster([(x+X)*.5,(z+Z)*.5],r+Math.sqrt(l)*.5,{x,z,w,dx,dz,l,dw:W-w,typ,y,dy:Y-y})
  }
 }
 const seam=g.island?islandClear:gorgeClear;
 marks(seam.map(([x,z,w])=>[x,z,.5*w+2.1,0]),1);
 if(!g.island){
  const margin=new Float32Array(g.route.length);
  for(const seg of [...g.bridges,...g.tunnels,...g.galleries])margin.fill(3,max(0,seg.start-3),seg.end+4);
  marks(g.route.map(([x,y,z],i)=>[x,z,g.widths[i]*.5+margin[i],y]),1);
  for(const b of g.branches)marks(b.points.map(([x,y,z])=>[x,z,b.width*.5+.6,y]),1);
  for(const [x,z,r]of g.lots)raster([x,z],r+9,{x,z,w:r+1.3,l:0,dx:0,dz:0,dw:0,typ:2});
  for(const stream of [g.river.river,...g.river.tributaries])marks(stream.map(([x,y,z,w,b])=>[x,z,w+.35*(b-w)+1.8,y]),3);
 }
 return (x,z,y)=>{
  const bin=index.get(key(floor(x/width),floor(z/width)));
  let edge=1e4;
  if(bin)for(const e of bin){
   const dx=x-e.x,dz=z-e.z,t=e.l?unit((dx*e.dx+dz*e.dz)/e.l):0;
   if(e.typ===3&&y>e.y+t*e.dy+6.25)continue;
   const d=hypot(dx-e.dx*t,dz-e.dz*t)-e.w-t*e.dw;
   if(e.typ===2&&d<1.45)return -1;
   edge=min(edge,d)
  }
  return edge
 }
}
// Quadtree near patches have 32 triangles per row in each direction on
// an 80 metre tile. Follow the actual diagonal rather than bilinear DEM
// interpolation where roots meet the standing ground.
function soil(site,earth){
 if(!site)return earth;
 return (x,z)=>{
  const X=2.5*floor(x*.4),Z=2.5*floor(z*.4),u=(x-X)*.4,v=(z-Z)*.4;
  return (1-max(u,v))*earth(X,Z)+min(u,v)*earth(X+2.5,Z+2.5)
   +abs(u-v)*(u>v?earth(X+2.5,Z):earth(X,Z+2.5))
 }
}
function species(y,x,z,crest,cover,r){
 const dry=unit(.23+.57*crest+.31*sin(.023*x+.013*z)-.29*cover);
 const high=smooth(y,1560,2520);
 if(y<1400||r()>high){
  return r()<(.29+.38*dry+.13*smooth(y,790,1730))?0:1
 }
 if(y>2450&&r()<smooth(y,2500,3010))return 6;
 if(r()<dry*.42)return 3;
 if(y>2030&&r()<smooth(y,1980,2710)*.63)return 5;
 return r()<smooth(y,1470,2150)*.77?4:2
}
const tones=[
 [.96,1,.96],[.93,1.045,.89],[.94,.96,.91],[1,.975,.91],
 [1.01,1,.95],[.88,.94,.87],[.83,.96,.87],
 [.86,.93,.78],[.98,.97,.86],[.94,.93,.85],[1.32,1.03,.84],[.83,.76,.76],[.74,.87,.78],[1.11,1.03,.82],[1.41,1.12,.89]
];
export function plan(g,field,earth,site,central=false){
 const gorge=!g.island,mapY=soil(site,earth),edge=roadBuffer(g);
 const chm=gorge?field:(x,z)=>field(x+13000,z-96000);
 
 // Absence of a crown does not imply bare ground. Keep grass only in the
 // upland meadow band or the non-built edges supported by surrounding CHM.
 function sow(X,Z,low){
  const r=rand((imul(X,73356187)^imul(Z,19349663))+(low?101:73));
  const cloud=[],n=low?43:(central&&!mobile?9:8),step=64/n;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const xx=X*64+(i+.05+.9*r())*step,zz=Z*64+(j+.05+.9*r())*step;
   const delta=low?.76:central?2.45:3.8;
   const x=xx+delta*sin(.075*xx+.133*zz),z=zz+delta*cos(.117*xx-.055*zz);
   if(g.upperCleared?.(x,z))continue;
   const raw=chm(x,z);
   if(raw===255||(!low&&(raw<5||raw>46)))continue;
   const surf=site?.cover.sample(x,z)??0;
   if(surf>=3)continue;
   const h0=site?site.raw(x,z):earth(x,z);
   if(!Number.isFinite(h0)||h0<1||h0>3480||g.trailClearing?.(x,h0,z))continue;
   if(low&&h0<94&&raw<1)continue;
   const d=low?1.7:3.85;
   const outer=site?site.raw:earth;
   const dx=outer(x+d,z)-h0,dz=outer(x,z+d)-h0;
   let rise=hypot(dx,dz)/d;
   if(rise>(central?(low?2.36:2.47):low?2.15:1.36))continue;
   const light=unit(.5+.32*sin(.137*x-.164*z)+.18*cos(.036*x+.021*z));
   if(low&&r()>(h0>2700?.87:.74)-.34*smooth(rise,.81,1.62)+.19*light)continue;
   if(!low&&r()>(central?.998-.49*smooth(rise,1.33,2.48):.99-.63*smooth(rise,.86,1.28)))continue;
   let room=edge(x,z,h0);
   const pt=site?.point(x,z);
   if(pt)room=min(room,pt.edge);
   if(room<(central?(low?1.58:3.55):low?1.68:4.43))continue;
   if(site&&room<12){
    const road=g.near(x,z,27);
    if((road?.bridge||road?.tunnel)&&room<6.3)continue
   }
   if(!site&&low&&room>11&&h0<480&&raw<3)continue;
   if(g.townsBlocked?.(x,z))continue;
   const y=mapY(x,z);
   if(!Number.isFinite(y)||y<.66||g.trailClearing?.(x,y,z))continue;
   let sx=low?dx/d:0,sz=low?dz/d:0;
   if(low&&site&&room<30){
    sx=mapY(x+1,z)-y;sz=mapY(x,z+1)-y;
    rise=hypot(sx,sz);
    if(rise>(central?2.25:1.69))continue;
   }
   const density=smooth(raw,1,17);
   let k,H,radius;
   if(!low){
    k=species(h0,x,z,rise,density,r);
    if(h0>3030&&raw<6&&r()<.55)continue;
    H=min(h0<120?19:30,h0>3000?19:33,raw)*(.92+.114*r());
    const base=k<2?.36:k===3?.27:k===6?.208:.227;
    radius=min(room-1.2,(1.25+base*H)*(.85+.26*r()),k<2?6.9:5.2);
    if(radius<.15*H)H=radius/.15
   }else{
    const sunny=light-.43*density+.16*rise;
    if(h0>2560&&r()<smooth(h0,2560,2980)*(1-.68*density))k=r()<.73?14:r()<.84?10:11;
    else if(!raw&&h0>254&&r()<.68)k=13;
    else if(h0<870&&density>.39&&r()<.16)k=12;
    else if(sunny>.45&&raw<6&&h0<2370)k=8;
    else k=(h0<2520&&r()<.29+.45*density)?7:9;
    if(raw===0&&h0<2550&&surf!==2&&room>16&&r()<.43)continue;
    if(raw===0&&h0<240&&surf!==2)continue;
    if(h0>3010&&raw===0&&rise>1.16)continue;
    if(rise>.37&&light>.54&&h0>540&&k!==14&&k!==10&&k!==11&&r()>.49)k=13;
    H=[1.09,1.21,1.37,.95,.67,1.47,.47,.76][k-7]*(.66+.61*r())*(.81+.44*light);
    const mat=k===10||k===13||k===14;
    const patch=1+.14*sin(.43*x+.57*z)+.09*cos(.68*x+.92*z);
    radius=min(room-.65,(.86+.63*r())*(k===14?1.58:k===10?1.34:k===13?1.55:1.15)*patch);
    H*=.93+.13*sin(.26*x+.37*z)+.089*cos(.31*x+.19*z);
    const follow=min(1,1.17/max(.01,rise))*(mat?.87:.56);
    sx*=follow;sz*=follow
   }
   if(gorge&&openVista(x,y,z,H,radius))continue;
   const tint=.87+.092*sin(.11*x+.156*z)+.081*cos(.096*z-.27*x);
   const level=(.76+.27*r()+.126*light)*(low?.93+.22*light:.93)*tint;
   const [R,G,B]=tones[k];
   cloud.push({x,z,sx,sz,y:y-(low?.042:.14),H,radius,k,a:r()*PI*2,asym:.8+.20*r(),var:r()<.5?0:1,red:R*level,green:G*level,blue:B*level,room,raw})
  }
  return cloud
 }
 return {sow,chm,height:mapY,edge}
}


export function liwuForest(pack,field=indexed(pack)){
 return function prepare(group,g,earth,U,shade,site){
  const root=new T.Group();root.name='立霧溪・合歡山原生林相';group.add(root);
  let tiles=new Map(),pastX=1e9,pastZ=1e9,oldQ=-1,town=-1,templates,layout;
  let central=false,revision=-1,ordinary=null,improved=null,tataka=false,western=null;
  const soilMesh=site&&g.island?liveSoil(group.parent):null;
  const stats=g.liwuGreen={name:root.name,active:false,visits:0};
  
  const add=(slot,p)=>{
   p.h=p.H/slot.H;p.w=p.radius/slot.R;
   slot.add(p)
  };
  function update(eye,e,q=2){
   const {x,z}=eye;
   const useTataka=!!(site&&g.island&&tatakaActive(g,x,z));
   if(!g.alishanCHM){if(useTataka)g.loadAlishanCHM?.();else g.preloadAlishan?.(x,z)}
   const ready=useTataka&&g.alishanCHM&&g.alishanCHM(x,z)!==255;
   if(g.island&&!ready&&(!newZone(g.current?.id)||field(x+13000,z-96000)===255)){
    root.visible=stats.active=false;return false
   }
   const useCentral=!!(site&&g.island&&isCentral(g.current?.id));
   if(useCentral)g.centralCanopy?.();
   if(!templates||central!==useCentral||tataka!==useTataka||revision!==g.centralRevision){
    central=useCentral;tataka=useTataka;
    if(templates)for(const pair of templates.all)pair.flush();
    revision=g.centralRevision;tiles.clear();oldQ=-1;
    if(tataka){
     // The common layout takes Liwu-local coordinates; the Taiwan
     // 21/18 canopy itself is stored and sampled in island coordinates.
     const ada=(x,z)=>g.alishanCHM(x-13000,z+96000);
     layout=tatakaLayout(g,plan(g,ada,earth,site,true),site);
     templates=western??=createPlants(root,true,true);
    }else if(central){
     layout=centralLayout(g,plan(g,g.reliefCHM||field,earth,site,true),site);
     templates=improved??=createPlants(root,true);
    }else{
     layout=plan(g,field,earth,site);
     templates=ordinary??=createPlants(root)
    }
    root.name=tataka?'水里・塔塔加・阿里山林相':'立霧溪・合歡山原生林相';
    stats.name=root.name;stats.eastPass=central;stats.tataka=tataka;stats.fine=tataka||!!g.centralRevision
   }
   const {tree,lower,mid,far,all,viewer,mat,band}=templates;
   root.visible=stats.active=true;
   q=mobile?0:min(2,max(0,q|0));
   viewer.value.set(x,z);
   mat.wet.value=unit(e.wet||0);mat.snow.value=unit(e.snow||0);
   const trackSoil=central||tataka;
   const changed=trackSoil&&soilMesh.refresh(x,z,(tataka?[356,706,1100]:[325,642,973])[q]);
   if(!changed&&q===oldQ&&town===g.townRevision&&(x-pastX)**2+(z-pastZ)**2<9**2)return true;
   pastX=x;pastZ=z;oldQ=q;town=g.townRevision;
   const [near,middle,distant]=(tataka?[[54,121,304],[86,197,566],[113,267,971]]:[[57,119,274],[88,198,542],[123,283,853]])[q];
   band.value.set(near,middle,distant);shade?.begin(eye,q);
   let count=0,herbs=0,retained=0;
   const active=new Set(),bound=distant+96;
   for(let i=floor((x-bound)/64);i<=floor((x+bound)/64);i++)for(let j=floor((z-bound)/64);j<=floor((z+bound)/64);j++){
    const r=hypot(64*i+32-x,64*j+32-z);
    if(r>bound)continue;
    const id=key(i,j);
    let b=tiles.get(id);
    if(!b){b={tops:layout.sow(i,j,false)};tiles.set(id,b)}
    active.add(id);
    for(const p of b.tops){
     const d=(x-p.x)**2+(z-p.z)**2;
     if(d>(distant+15)**2){retained++;continue}
     if(!trackSoil&&(g.townsBlocked?.(p.x,p.z)||g.upperCleared?.(p.x,p.z)))continue;
     if(trackSoil&&(layout.blocked(p.x,p.z)||!soilMesh.place(p,false)))continue;
     if(d<(near+14)**2){
      add(tree[p.k][p.var],p);shade?.root(p.x,p.z,p.radius*1.17,153);shade?.root(p.x,p.z,1.72,204)
     }
     if(d>(near*.54-12)**2&&d<(middle+14)**2)add(mid[p.k],p);
     if(d>(middle*.61-13)**2)add(far[p.k],p);
     count++
    }
    if(r<near+76){
     b.lower??=layout.sow(i,j,true);
     for(const p of b.lower){
      if((x-p.x)**2+(z-p.z)**2>(.91*near+14)**2||!trackSoil&&(g.townsBlocked?.(p.x,p.z)||g.upperCleared?.(p.x,p.z)))continue;
      if(trackSoil&&(layout.blocked(p.x,p.z)||!soilMesh.place(p,true)))continue;
      add(lower[p.k-7],p);shade?.root(p.x,p.z,p.radius*.67,105);herbs++
     }
    }
   }
   for(const pair of all)pair.flush();
   for(const id of tiles.keys())if(!active.has(id))tiles.delete(id);
   Object.assign(stats,{trees:count,herbs,tiles:tiles.size,buffered:retained,bands:[near,middle,distant],eye:[x,z],visits:stats.visits+1});
   return true
  }
  return update
 }
}

