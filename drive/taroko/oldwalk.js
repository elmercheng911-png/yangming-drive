// The former road follows a different alignment from the two modern bores.
// Distances and axes use local metres. Grades are interpolated from road levels.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {sections} from './walkPoints.js';
import {marble} from './marble.js';
import {mesh,joint} from './outcrop.js';
const clamp=t=>Math.min(1,Math.max(0,t));
const specs=[
 {name:'燕子口步道',m:29574,h:244.8,end:264.1,aim:-2676,target:[-2721,218,5619]},
 {name:'九曲洞步道',m:34025,h:339.4,end:321.8,aim:-5945,target:[-5903,302,6090]},
];
function centerLine(list,k){
 const a=[];let m=0;
 for(const [way,c] of list){
  for(let i=1;i<c.length;i++){
   const [x,z]=c[i-1],dx=c[i][0]-x,dz=c[i][1]-z,L=Math.hypot(dx,dz),n=Math.ceil(L);
   for(let j=0;j<n;j++)a.push({x:x+dx*j/n,z:z+dz*j/n,way,m:m+L*j/n});
   m+=L;
  }
 }
 const end=list.at(-1),[x,z]=end[1].at(-1);
 a.push({x,z,way:end[0],m});
 const spec=specs[k];
 a.forEach((p,i)=>{
  const l=a[Math.max(0,i-5)],r=a[Math.min(i+5,a.length-1)],d=Math.hypot(r.x-l.x,r.z-l.z);
  p.nx=(l.z-r.z)/d;p.nz=(r.x-l.x)/d;
  p.y=spec.h+(spec.end-spec.h)*p.m/m;
  p.bridge=p.way===443879706;
  p.roof=[1122241142,1194831813,1194831814,1194831818,1194831816].includes(p.way);
  p.carved=[600507876,443879705,600505016,1194831812,1194831815,1194831817,508942699].includes(p.way);
 });
 // Avoid the running lanes and the modern tunnel portal at the junctions.
 return k?a:a.filter(p=>p.m>=17&&p.m<m-35);
}
export function notchTrail(g){
 const paths=g.trails=sections.map(centerLine);
 g.trailViews=paths.map((a,i)=>{
  const {name,m,aim,target}=specs[i],p=a.reduce((l,r)=>Math.abs(l.x-aim)<Math.abs(r.x-aim)?l:r);
  const edge=i?2.95:2.92;
  return {name,m,eye:[p.x+p.nx*edge,p.y+1.68,p.z+p.nz*edge],target};
 });
 // Cut the DEM rather than laying a pavement through an intact hillside.
 // A spatial index limits this to nearby terrain samples.
 const buckets=new Map(),key=(x,z)=>Math.floor(x/32)*65536+Math.floor(z/32);
 for(const a of paths)for(let i=0;i<a.length;i+=3){
  const p=a[i],id=key(p.x,p.z);
  let best=Infinity;
  for(const [x,y,z] of g.river.river){
   const d=(x-p.x)**2+(z-p.z)**2;
   if(d<best){p.water=y;best=d}
  }
  p.bank=Math.min(31,Math.sqrt(best)-.7);
  if(!buckets.has(id))buckets.set(id,[]);
  buckets.get(id).push(p);
 }
 const pos=g.terrain.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);
  if(z<5550||z>6230||x> -2390||x< -6230||x< -3540&&x> -5660)continue;
  let best=32*32,p;
  const id=key(x,z);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const bin=buckets.get(id+65536*a+b);if(!bin)continue;
   for(const q of bin){
    const d=(q.x-x)**2+(q.z-z)**2;
    if(d<best){p=q;best=d}
   }
  }
  if(!p)continue;
  const off=(x-p.x)*p.nx+(z-p.z)*p.nz;
  const limit=off<0?(p.m<100?6.8:15):p.bank;
  if(best>limit*limit)continue;
  const cut=Math.max(p.water+.15,p.y-.53-Math.max(0,off-2.8)*3.05);
  if(pos.getY(i)>cut)pos.setY(i,cut);
 }
 pos.needsUpdate=true;g.terrain.computeVertexNormals();
 // The tree inventory predates the cuts. Cull trunks over the excavated
 // trail and its parapet, including trees that lost support in the cut.
 g.trailClearing=(x,y,z)=>{
  if(z<5500||z>6300||x> -2350||x< -6270||x< -3580&&x> -5620)return false;
  if(y>g.earth(x,z)+.25)return true;
  const id=key(x,z);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const bin=buckets.get(id+65536*a+b);if(!bin)continue;
   for(const p of bin)if((p.x-x)**2+(p.z-z)**2<49&&y>p.y-12&&y<p.y+8)return true;
  }
  return false;
 };
}

// Continuous sections share a transported cross-section. Hand-rail walkways
// are scenery only; none of these footpaths are added to the drivable road.
export function walks(root,g,U){
 if(!g.trails)notchTrail(g);
 const rock=marble(U),stone=new T.MeshStandardMaterial({color:0x99978b,roughness:.86,side:T.DoubleSide});
 const road=new T.MeshStandardMaterial({color:0x5a5b57,roughness:.96,side:T.DoubleSide});
 const iron=new T.MeshStandardMaterial({color:0x605d56,metalness:.45,roughness:.5,side:T.DoubleSide});
 // Rain streaks on the concrete are vertical. Fine aggregate follows the deck.
 for(const mat of [stone,road,iron]){
  mat.customProgramCacheKey=()=>'liwu-old-'+(mat===road?'asphalt':'stain');
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,U);
   const varying='varying vec3 walkAt;\n';
   shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    walkAt=position;`);
   shader.fragmentShader=varying+'uniform sampler2D grit,billow;uniform float wet;\n'+
    shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 walkUV=walkAt.xz+walkAt.y*vec2(.67,-.43);
    float grain=texture2D(grit,walkUV*.71).r;
    vec2 coat=${mat===road?'walkUV*.094':'walkAt.xz*.36+walkAt.y*vec2(.003,-.028)'};
    float stain=texture2D(billow,coat).g;
    diffuseColor.rgb*=clamp(.37+.61*grain+.62*stain,.44,1.38)*(1.-.28*wet);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.31*(grain-.49)-.27*wet,.22,1.);`);
  };
 }
 const {sin,cos}=Math,cells=[];
 for(const [k,path] of g.trails.entries())for(let i=0;i<path.length-1;i+=96)
   cells.push({k,i,path,p:path[Math.min(i+48,path.length-1)]});
 function build(cell){
  const {k,path,i}=cell,node=cell.node=new T.Group(),sets=new Map();
  node.name=specs[k].name;root.add(node);
  const point=(p,d,h)=>[p.x+p.nx*d,p.y+h,p.z+p.nz*d];
  // Extrude either closed beams or an open discontinuous marble surface.
  function strip(mat,a,b,sa,sb=sa,closed=false){
   let batch=sets.get(mat);
   if(!batch)sets.set(mat,batch={pos:[],idx:[]});
   const {pos,idx}=batch,n=pos.length/3;
   for(let j=0;j<sa.length;j++){
    pos.push(...point(a,...sa[j]),...point(b,...sb[j]));
    const t=n+j*2;
    if(j>0)idx.push(t-2,t,t-1,t-1,t,t+1);
   }
   if(closed){
    const l=pos.length/3-2;
    idx.push(l,n,l+1,l+1,n,n+1);
    for(let j=n+2;j<l;j+=2)idx.push(n,j,j+2,n+1,j+3,j+1);
   }
  }
  function beam(mat,a,b,d,h,w,l){
   const x=d-w/2,z=d+w/2,u=h-l/2,v=h+l/2;
   strip(mat,a,b,[[x,u],[x,v],[z,v],[z,u]],undefined,true);
  }
  const between=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t,nx:p.nx,nz:p.nz});
  const edge=3.05,rail=2.82;
  function ledge(p){
   const shape=[],m=p.m;
   for(let l=0;l<=10;l++){
    const h=-.22-l*(3.55+.28*sin(m*.05));
    shape.push([edge-.23+.65*joint(m,h)+.074*l,h]);
   }
   return shape;
  }
  function vault(p,carved){
   const m=p.m,shape=[];
   for(let j=0;j<=8;j++){
    const h=-.77+.49*j;
    shape.push([-2.94+.58*joint(m,h),h]);
   }
   if(carved){
    const lip=3.25+.63*sin(m*.31)+.25*cos(m*.9);
    for(let j=0;j<=14;j++){
     const t=j/14,d=-2.88+t*(lip+2.88);
     const h=3.19+2.48*Math.sqrt(Math.sin(t*Math.PI))+.52*joint(m,6+d)+.36*sin(m*.11);
     shape.push([d,h]);
    }
    shape.push([lip+.39,4.35+.55*joint(m,10)]);
   }
   const cutoff=carved?3.42:-3.78;
   for(let j=0;j<=10;j++){
    const h=5.7+1.53*j;
    shape.push([cutoff-1.1*j+joint(m,h),h]);
   }
   const limit=6+15*clamp(Math.min(m-98,path.at(-1).m-m-82)/37);
   const x=p.x-p.nx*limit,z=p.z-p.nz*limit;
   for(const v of shape)v[0]=Math.max(-limit,v[0]);
   shape.push([-limit,Math.max(6,Math.min(51,g.earth(x,z)-p.y-2))]);
   return shape;
  }
  for(let j=i;j<Math.min(i+96,path.length-1);j++){
   const a=path[j],b=path[j+1];
   strip(road,a,b,[[-3.28,0],[edge,0]]);
   beam(stone,a,b,-.09,-.27,6.46,.52);
   if(!a.bridge){
    strip(rock,a,b,ledge(a),ledge(b));
    strip(rock,a,b,vault(a,a.carved),vault(b,a.carved));
   }else beam(stone,a,b,0,-.95,5.64,1.05);
   // The older parapet at Swallow Grotto and the raised rail on Nine Turns.
   beam(stone,a,b,rail,.155,.46,.32);
   beam(iron,a,b,rail,1.12,.095,.093);
   beam(iron,a,b,rail,.723,.067,.067);
   if(j%2===0){
    const post=k?.105:.28;
    beam(k?iron:stone,a,between(a,b,post),rail,.725,post,.89);
   }
   if(k&&!mobile)for(let l=0;l<6;l++)
    beam(iron,between(a,b,l/6),between(a,b,l/6+.023),rail,.697,.025,.78);
   if(a.roof){
    beam(stone,a,b,.21,5.26,7.91,.49);
    beam(stone,a,b,3.62,4.83,.64,.57);
    if(j%7===0&&Math.abs(a.x-specs[k].aim)>2.95){
     const end=between(a,b,.59);
     beam(stone,a,end,3.22,2.16,.52,5.37);
     beam(stone,a,end,.15,4.73,6.63,.53);
     strip(stone,a,end,[[2.99,3.39],[1.81,4.54],[3.17,4.54]],undefined,true);
    }
   }
   if(a.carved){
    // Solid rock spurs divide the daylit windows of the old bores.
    const away=Math.abs(a.x-specs[k].aim);
    if(away>14&&sin(a.m*.126)+.61*sin(a.m*.271)<-.61){
     const rib=p=>Array.from({length:12},(_,l)=>[3.38+.29*joint(p.m,l),l*.53-.51]);
     strip(rock,a,b,rib(a),rib(b));
    }
   }
  }
  for(const [mat,{pos,idx}] of sets)mesh(node,pos,idx,mat,specs[k].name);
 }
 return cam=>{
  const {x,z}=cam.position;
  for(const c of cells){
   const d=(c.p.x-x)**2+(c.p.z-z)**2;
   if(d<(mobile?310:585)**2){
    if(!c.node)build(c);c.node.visible=true;
   }else if(c.node){
    c.node.visible=false;
    if(d>(mobile?670:1030)**2){
     for(const p of c.node.children)p.geometry.dispose();
     root.remove(c.node);c.node=null;
    }
   }
  }
 };
}
