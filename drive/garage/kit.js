// Metric vehicle geometry. Draw on the XY ground plane (+Y forward, +Z up),
// convert once to Three.js, and keep a single indexed batch per moving part.
import * as T from '../vendor/three.module.min.js';
const {PI,sin,cos,abs,min,max}=Math,TAU=PI*2;
const V=T.Vector3,vec=p=>new V(...p),Z=new V(0,0,1);
const finishes={
 black:[0x15181a,.09,.54],rubber:[0x1e2022,0,.83],tire:[0x151617,0,.86],
 chrome:[0xd7dadb,.87,.175],steel:[0x92969a,.73,.32],brake:[0xb31312,.21,.18,1],
 tail:[0x9f0d10,.28,.2,2],head:[0xd3e2ea,.32,.16,3],reverse:[0x979ba0,.1,.22,4],
 window:[0x16242f,.51,.09],amber:[0xf3780f,.29,.21],leather:[0x241f1c,.02,.59]
};
let current,parts,labels,colors;
export const coords=([x,y,z])=>[x,z,-y];
export function part(name){
 if(!parts[name])parts[name]={p:[],n:[],rgb:[],f:[],idx:[]};
 current=parts[name];return current;
}
function finish(m){
 let f=colors.get(m);
 if(!f){
  const [color,met=.08,rough=.50,light=0]=typeof m==='string'&&finishes[m]?finishes[m]:Array.isArray(m)?m:[m];
  const c=new T.Color(color);
  f=[c.r,c.g,c.b,Math.round(255*met),Math.round(255*rough),light];
  colors.set(m,f);
 }
 return f;
}
function vertex(b,p,n,f){
 const i=b.p.length/3;
 b.p.push(p.x,p.z,-p.y);b.n.push(n.x,n.z,-n.y);
 b.rgb.push(f[0],f[1],f[2]);b.f.push(f[3],f[4],f[5]);
 return i;
}
const tri=(a,b,c)=>current.idx.push(a,b,c);
function join(a,b,n,closed=true){
 for(let i=0;i<(closed?n:n-1);i++){
  const j=(i+1)%n;
  tri(a+i,a+j,b+j);tri(a+i,b+j,b+i);
 }
}
function poly(v,normal,m){
 const f=finish(m),base=current.p.length/3;
 for(const p of v)vertex(current,p,normal,f);
 for(let i=2;i<v.length;i++)tri(base,base+i-1,base+i);
}
function orient(rot){
 if(!rot)return null;
 return new T.Quaternion().setFromEuler(new T.Euler(...(typeof rot==='number'?[0,0,rot]:rot),'XYZ'));
}
export function mesh(verts,faces,m,smooth=false){
 const pts=verts.map(vec),norm=[],idx=[],f=finish(m),a=new V(),b=new V();
 const indices=faces.length&&typeof faces[0]==='number'?Array.from({length:faces.length/3},(_,i)=>faces.slice(i*3,i*3+3)):faces;
 indices.forEach((face,j)=>{
  if(face.length<3)return;
  const n=new V(),o=pts[face[0]];
  for(let i=2;i<face.length;i++)n.add(a.subVectors(pts[face[i-1]],o).cross(b.subVectors(pts[face[i]],o)));
  if(n.lengthSq()<1e-23)return;
  n.normalize();
  if(!(Array.isArray(smooth)?smooth[j]:smooth)){poly(face.map(i=>pts[i]),n,m);return}
  const list=face.map(i=>{
   (norm[i]??=new V()).add(n);
   return idx[i]??=vertex(current,pts[i],norm[i],f);
  });
  for(let i=2;i<list.length;i++)tri(list[0],list[i-1],list[i]);
 });
 norm.forEach((v,i)=>{
  const j=idx[i]*3;
  v.normalize();current.n[j]=v.x;current.n[j+1]=v.z;current.n[j+2]=-v.y;
 });
}
export function box(p,size,m,rot=null,bevel=0){
 const center=vec(p),half=size.map(t=>abs(t)*.5),q=orient(rot),r=min(...half,abs(bevel||0));
 const at=(i,k)=>{
  const v=vec(half.map((h,j)=>(h-(j===k?0:r))*(i>>j&1?1:-1)));
  if(q)v.applyQuaternion(q);return v.add(center);
 };
 const panel=pts=>{
  const n=new V().subVectors(pts[1],pts[0]).cross(new V().subVectors(pts[2],pts[0]));
  if(n.lengthSq()<1e-24)return;
  if(n.dot(pts[0].clone().sub(center))<0){pts.reverse();n.negate()}
  poly(pts,n.normalize(),m);
 };
 for(let k=0;k<3;k++){
  const a=1<<k,b=1<<((k+1)%3),c=1<<((k+2)%3);
  for(const i of [0,a])panel([i,i+b,i+b+c,i+c].map(j=>at(j,k)));
  if(r)for(const i of [0,b,c,b+c])panel([at(i,(k+1)%3),at(i+a,(k+1)%3),at(i+a,(k+2)%3),at(i,(k+2)%3)]);
 }
 if(r)for(let j=0;j<8;j++)panel([at(j,0),at(j,1),at(j,2)]);
}
function transverse(axis){
 return (abs(axis.z)>.91?new V(0,1,0):new V(0,0,1)).cross(axis).normalize();
}
export function rod(a,b,r,m,n=12,t=r){
 const p=vec(a),q=vec(b),axis=q.clone().sub(p),length=axis.length();
 if(length<1e-7)return;
 if(t==null)t=r;
 axis.normalize();
 const x=transverse(axis),y=axis.clone().cross(x),f=finish(m),start=current.p.length/3;
 for(const [center,size] of [[p,r],[q,t]])for(let i=0;i<n;i++){
  const u=i*TAU/n,d=x.clone().multiplyScalar(cos(u)).addScaledVector(y,sin(u));
  vertex(current,center.clone().addScaledVector(d,size),d.addScaledVector(axis,(r-t)/length).normalize(),f);
 }
 join(start,start+n,n);
 for(const [center,size,s] of [[p,r,-1],[q,t,1]]){
  if(!size)continue;
  const rim=Array.from({length:n},(_,i)=>center.clone().addScaledVector(x,size*cos(i*TAU/n)).addScaledVector(y,s*size*sin(i*TAU/n)));
  poly(rim,axis.clone().multiplyScalar(s),m);
 }
}
export function ell(p,radii,m,n=20,l=10,rot=null){
 const center=vec(p),q=orient(rot),r=vec(radii),f=finish(m);
 let start=current.p.length/3;
 for(let j=0;j<=l;j++){
  const a=PI*(j/l-.5);
  for(let i=0;i<n;i++){
   const t=i*TAU/n,v=new V(cos(a)*cos(t),cos(a)*sin(t),sin(a));
   const pos=v.clone().multiply(r),normal=v.divide(r).normalize();
   if(q){pos.applyQuaternion(q);normal.applyQuaternion(q)}
   vertex(current,pos.add(center),normal,f);
  }
  if(j)join(start-n,start,n);start+=n;
 }
}
export function tube(points,r,m,n=8,closed=false){
 const pts=points.map(vec).filter((p,i,v)=>!i||p.distanceToSquared(v[i-1])>1e-14);
 if(closed&&pts.length&&pts[0].distanceToSquared(pts.at(-1))<1e-14)pts.pop();
 const k=pts.length;if(k<2)return;
 let x;const start=current.p.length/3,f=finish(m);
 for(let j=0;j<k;j++){
  const p=pts[j],dir=new V().subVectors(pts[j+1]??(closed?pts[0]:p),pts[j-1]??(closed?pts[k-1]:p)).normalize();
  if(!x||abs(dir.dot(x))>.999)x=transverse(dir);else x.addScaledVector(dir,-dir.dot(x)).normalize();
  const y=dir.clone().cross(x);
  for(let i=0;i<n;i++){
   const a=i*TAU/n,v=x.clone().multiplyScalar(cos(a)).addScaledVector(y,sin(a));
   vertex(current,p.clone().addScaledVector(v,r),v,f);
  }
  if(j)join(start+(j-1)*n,start+j*n,n);
 }
 if(closed)join(start+(k-1)*n,start,n);
}
export function torus(p,R,r,m,axis='x',n=36,k=8){
 const d=vec(({x:[1,0,0],y:[0,1,0],z:[0,0,1]})[axis]||axis).normalize(),x=transverse(d),y=d.clone().cross(x),c=vec(p);
 // Fixed frames close exactly even on a low-poly ring.
 const f=finish(m),base=current.p.length/3;
 for(let j=0;j<n;j++){
  const a=j*TAU/n,u=x.clone().multiplyScalar(cos(a)).addScaledVector(y,sin(a));
  for(let i=0;i<k;i++){
   const t=i*TAU/k,v=u.clone().multiplyScalar(cos(t)).addScaledVector(d,-sin(t));
   vertex(current,c.clone().addScaledVector(u,R).addScaledVector(v,r),v,f);
  }
  join(base+j*k,base+(j+1)%n*k,k);
 }
}
export function text(s,p,size,m,normal=[0,-1,0],up=[0,0,1],depth=.0005){
 labels.push({s:String(s),p,size,color:finish(m).slice(0,3),normal,up,depth,batch:current});
}
export function collect(build,id){
 parts=Object.create(null);colors=new Map();labels=[];part('body');
 const data=build(id);
 for(const l of labels)l.part=Object.keys(parts).find(k=>parts[k]===l.batch);
 const result={data,parts,labels};
 parts=current=labels=colors=null;
 return result;
}
