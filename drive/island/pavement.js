import {yushanRange,yushanGate,yushanSpan} from './yushan.js';
import {fork16,openEdge,yushanSector} from './yushanRoad.js';
import {joinChengde} from './chengdeJoin.js';
import {isCircuit,circuitKit,loopSector,loopBore} from './loopPaving.js';
import {isRidge,ridgeSector,ridgeKit,ridgeSpan,ridgeAccess} from './ridgeWorks.js';
import {summitSection} from '../taroko/passJunction.js';
import {isPass,upperSpan,freeWorks} from '../taroko/passWorks.js';
import {passKit,passSector} from '../taroko/passRoad.js';
import * as T from '../vendor/three.module.min.js';
const {sin,cos,min,max,hypot,floor}=Math;
function profile(r,i){
 const p=r.points,w=r.widths[i]*.5,[x,y,z]=p[i],a=p[max(0,i-1)],b=p[min(p.length-1,i+1)],l=hypot(b[0]-a[0],b[2]-a[2])||1;
 const c=(a[2]-b[2])/l,s=(b[0]-a[0])/l;
 return {x,y,z,w,c,s,m:r.dist[i],pt:(offset,h)=>[x+offset*c,y+h,z+offset*s]}
}
function kit(){
 const load=s=>{
  const t=new T.TextureLoader().load('./jinshan/roadkit/asphalt_03_'+s+'_2k.jpg');
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t
 };
 const asphalt=load('diff');asphalt.colorSpace=T.SRGBColorSpace;
 const paint=(color,o={})=>new T.MeshStandardMaterial({color,side:T.DoubleSide,...o});
 const main=paint(0xbfc2c4,{map:asphalt,normalMap:load('nor_gl'),roughnessMap:load('rough'),normalScale:new T.Vector2(.52,.52),roughness:.96});
 const line=(color)=>paint(color,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,roughness:.64});
 const m=[main,line(0xf1b246),line(0xeeeae1),paint(0x898984,{map:asphalt}),paint(0xa0a19a),paint(0x777b7e,{metalness:.28,roughness:.34}),paint(0x3b4447),paint(0xffe6b2,{emissive:0xffb065,emissiveIntensity:1.35}),paint(0x888473,{roughness:.93})];
 return m
}
function batch(parent,materials){
 const slots=materials.map(()=>({v:[],u:[],idx:[]}));
 const quad=(k,a,b,c,d,u,v,w,h)=>{
  const r=slots[k],n=r.v.length/3;
  r.v.push(...a,...b,...c,...d);r.u.push(u,v,u,h,w,h,w,v);r.idx.push(n,n+1,n+2,n,n+2,n+3)
 };
 function next(a,b,k,l,r,L=l,R=r,y=0,Y=y){
  const f=(p,d)=>typeof d==='function'?d(p):d;
  quad(k,a.pt(f(a,l),y),b.pt(f(b,L),y),b.pt(f(b,R),Y),a.pt(f(a,r),Y),f(a,l)/5,a.m/5,f(a,r)/5,b.m/5)
 }
 const group=new T.Group();parent.add(group);
 function finish(){
  slots.forEach(({v,u,idx},k)=>{
   if(!idx.length)return;
   const geo=new T.BufferGeometry();
   geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.computeVertexNormals();
   const mesh=new T.Mesh(geo,materials[k]);mesh.receiveShadow=true;mesh.castShadow=[4,5,6,8].includes(k);group.add(mesh)
  });
  return group
 }
 return {quad,next,finish}
}
function geometry(parent,sec,mat){
 const {road:r,first,last}=sec,{next,finish,quad}=batch(parent,mat);
 let a=profile(r,first);
 for(let i=first;i<last;i++){
  const b=profile(r,i+1),f=r.flags[i],bridge=f==='1',tube=f==='2',broad=a.w>=6.3;
  const open=a.m<9||r.dist.at(-1)-a.m<9;
  next(a,b,0,-a.w,a.w,-b.w,b.w);
  for(const d of [-1,1]){
   const edge=p=>d*(p.w-.29),edge2=p=>d*(p.w-.42),outer=p=>d*p.w;
   if(!open){
    next(a,b,1,d*.055,d*.172,undefined,undefined,.014);
    next(a,b,2,edge,edge2,undefined,undefined,.014);
    if(broad&&i%2===0)next(a,b,2,d*3.42,d*3.54,undefined,undefined,.015);
   }
   next(a,b,8,outer,p=>d*(p.w+.76),undefined,undefined,-.015,-.041);
   next(a,b,8,p=>d*(p.w+.76),p=>d*(p.w+1.35),undefined,undefined,-.041,-1.48);
   const rail=!open&&(bridge||tube||a.y>290&&a.w<6);
   if(rail){
    const o=p=>d*(p.w+.39),edge=p=>d*(p.w+.13);
    if(bridge||tube){
     next(a,b,4,edge,edge,undefined,undefined,-.06,.84);
     next(a,b,4,edge,o,undefined,undefined,.84);
     next(a,b,4,o,o,undefined,undefined,.84,-.7)
    }else{
     for(const [lo,hi,off] of [[.51,.58,0],[.58,.66,-.04],[.66,.76,0]])next(a,b,5,p=>d*(p.w+.21+off),p=>d*(p.w+.20-off),undefined,undefined,lo,hi);
     const q=d*(a.w+.29);
     quad(5,a.pt(q-.07,0),a.pt(q+.07,0),a.pt(q+.07,.72),a.pt(q-.07,.72),0,0,1,1);
     const v=a.pt(q,0),z=a.pt(q,.68);v[0]+=.13*a.s;v[2]-=.13*a.c;z[0]+=.13*a.s;z[2]-=.13*a.c;
     quad(5,a.pt(q,0),v,z,a.pt(q,.68),0,0,1,1);
     if(i%3===0)quad(7,a.pt(q-.052,.71),a.pt(q+.052,.71),a.pt(q+.052,.81),a.pt(q-.052,.81),0,0,1,1)
    }
   }
   if(tube){
    const wall=p=>d*(p.w+.53);
    next(a,b,6,wall,wall,undefined,undefined,-.1,3.7);
    for(let k=0;k<6;k++){const l=k*Math.PI/12,u=(k+1)*Math.PI/12;next(a,b,6,p=>wall(p)*cos(l),p=>wall(p)*cos(u),undefined,undefined,3.7+sin(l)*3.15,3.7+sin(u)*3.15)}
    if(i%3===0)next(a,b,7,p=>wall(p)-d*.16,p=>wall(p)-d*.29,undefined,undefined,3.56,3.61)
   }
  }
  a=b
 }
 return finish()
}
export function pavement(group,g,U){
 const works=g.passKit=passKit(U),ridge=ridgeKit(works),circuit=circuitKit(works);
 g.crossingCoat=circuit.deck;
 const mat=kit(),road=new T.Group(),active=new Map();group.add(road);road.name='台灣省道 · 近距離鋪面';
 let oldX=Infinity,oldZ=Infinity;
 const update=(cam,e)=>{
  const {x,z}=cam.position;
  const wet=e.wet||0;
  mat[0].color.set(0x8999ae).multiplyScalar(1-.42*wet);mat[0].roughness=.98-.62*wet;
  mat[0].normalScale.setScalar(.42-wet*.22);
  if(hypot(x-oldX,z-oldZ)<45)return;
  oldX=x;oldZ=z;
  const visible=g.sectors(x,z,1050);
  for(const s of visible)if(!active.has(s))active.set(s,s.first===0&&s.road.id==="is-s16_344_637"?fork16(road,s,circuit,g,(o,t)=>geometry(o,t,mat)):yushanRange(s.road,s.last-1)?yushanSector(road,s,circuit,g,(o,t)=>geometry(o,t,mat)):isCircuit(s.road)?loopSector(road,s,circuit):isRidge(s.road)?ridgeSector(road,s,ridge,g):(isPass(s.road)||summitSection(s))?passSector(road,s,works,g):geometry(road,s,mat));
  for(const [s,o] of active)if(!visible.has(s)){
   if(isRidge(s.road)||isPass(s.road)||summitSection(s))freeWorks(o);
   else{o.removeFromParent();for(const c of o.children)c.geometry.dispose()}
   active.delete(s)
  }
 };
 const barriers=(x,z)=>{
  const h=g.near(x,z,18,g.deck);if(!h)return [];
  const {road:r,i}=h;
  if(h.d<h.w/2-4||(!h.bridge&&!h.tunnel&&!(h.y>290&&h.w<12))||r.dist[i]<9||r.dist.at(-1)-r.dist[i]<9)return [];
  const u=profile(r,i),v=profile(r,i+1),a=[];
  for(const d of [-1,1]){
   if(r.id==="is-s16_344_637"&&d===1&&i<6||yushanGate(r,i,d)||openEdge(r,i,d)||ridgeAccess(r,i,d)||r.id==='is-cross8_4237_4591'&&i>=778&&i<787&&d===-1)continue;
   const [x,,z]=u.pt(d*(u.w+.15),0),[b,,c]=v.pt(d*(v.w+.15),0),dx=b-x,dz=c-z;
   if(dx*dx+dz*dz>.01)a.push({x,z,dx,dz,lenSq:dx*dx+dz*dz,w:.15})
  }
  return a
 };
 g.walls=barriers;
 function enclosure(car,e){
  const h=g.near(car.x,car.z,18,car.y);
  e.bore=h?.tunnel?1:0;e.sunCover=e.bore;
  if(h?.tunnel&&(isPass(h.road)||isRidge(h.road)||isCircuit(h.road)||yushanRange(h.road,h.i))){
   const span=yushanSpan(h.road,h.i)||loopBore(h.road,h.i)||ridgeSpan(h.road,h.i)||upperSpan(h.road,h.i);
   if(span){
    const d=h.road.dist,m=d[h.i]+(d[h.i+1]-d[h.i])*h.t;
    const depth=min(m-d[span.start],d[span.end]-m);
    e.bore=T.MathUtils.smoothstep(depth,0,min(7,(d[span.end]-d[span.start])*.45))*(span.kind==='gallery'?.48:1);
    e.sunCover=T.MathUtils.smoothstep(depth,0,1.08)
   }
  }
 }
 return {road,barriers:[],update,enclosure,active}
}
// Render the actual adjoining approach on both sides of a scene boundary.
export function approachSurface(group,geo,graph,zone){
 let mat;
 for(const [key,p] of Object.entries(graph.links||{})){
  if(zone!==p.fromZone&&zone!=='island')continue;
  const inbound=zone==='island',portal=graph.portals.find(o=>o.id===p.id),id=inbound?portal.from:portal.to;
  const dx=inbound?p.X-p.x:p.x-p.X,dz=inbound?p.Z-p.z:p.z-p.Z;
  for(const e of graph.edges){
   if(e.from!==id&&e.to!==id)continue;
   const east=p.id==='seam-tianxiang',count=east?128:33;
   const pts=e.from===id?e.points.slice(0,count):e.points.slice(-count).reverse();
   const points=[],dist=[0],widths=[];
   for(const [x,z,y,w] of pts){
    const a=points.at(-1);
    if(a)dist.push(dist.at(-1)+hypot(x+dx-a[0],z+dz-a[2]));
    points.push([x+dx,east?y:y-.024,z+dz]);widths.push(w);
    if(dist.at(-1)>(east?155:90))break;
   }
   if(points.length<2)continue;
   const r={points,dist,widths,flags:''};
   if(east){
    r.lead=inbound?-1:1;
    const lead=passSector(group,{road:r,first:0,last:points.length-1},geo.passKit,geo);
    lead.name='天祥跨區・'+(inbound?'太魯閣':'關原')+'方向';
    geo.lateralJoin={dist:dist.at(-1),points,widths}
   }else{
    const extension=geometry(group,{road:r,first:0,last:points.length-1},mat??=kit());
    if(inbound&&p.id==='seam-chengde'){
     const host=geo.lookup?.get('is-taipei_1_203')??geo.roads?.find(e=>e.id==='is-taipei_1_203');
     joinChengde(extension,host,geo.crossingCoat)
    }
   }
  }
 }
}
