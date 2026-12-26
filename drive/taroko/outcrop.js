// Roadside marble cuts. Sample both ends at each station so neighbouring
// sectors share an edge. The broad folds contain two finer joint families.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {marble} from './marble.js';
const sat=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t;
const {sin,cos,abs}=Math;
export function joint(m,h){
 const a=m*.17+h*.052+.29*sin(h*.38+m*.21),b=.29*h-.098*m;
 const cut=abs(sin(2*a+.5*cos(b))),split=abs(cos(1.27*b+.4*sin(a)));
 return .35*sin(a)+.25*sin(b)-.53*Math.max(0,1-4*cut)
       -.37*Math.max(0,1-6*split)+.125*cos(a*6.3-1.4*b)+.078*sin(m*4.38-h*1.57);
}
export function mesh(parent,pos,idx,mat,name){
 if(!idx.length)return;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
 const part=new T.Mesh(geo,mat);part.name=name;part.castShadow=!mobile;part.receiveShadow=true;
 parent.add(part);return part;
}
export function outcrops(root,g,U,kit,gallery){
 const {r,s,w,bore,span,holes,at,index}=kit,mat=marble(U),cells=[];
 const first=index(21820),last=index(38740),stride=48;
 const rows=mobile?13:34,steps=mobile?2:7;
 function profile(i,d){
  const m=s[i],p=r[i],half=w[i]*.5;
  const sample=off=>{const q=at(m,d*(half+off));return g.earth(q.x,q.z)-p[1]};
  const e=sample(7.2),f=sample(11.4),h=sample(16.8);
  // A summit never floats free of its backing slope. If the 16 m sample
  // is lower (a switchback or side ravine), return to terrain sooner.
  const back=h>f+3&&h<95?16.8:f>e+2?11.4:7.2;
  const cap=Math.min(back===16.8?h:back===11.4?f:e,63);
  const turn=at(m,d);
  const ok=e>2.7&&cap>4.1&&(!gallery[i]||gallery[i].openSide!==d);
  return {x:p[0],z:p[2],y:p[1],half,dx:turn.x-p[0],dz:turn.z-p[2],
          m,back,cap,ok,gal:!!gallery[i]};
 }
 function build(cell){
  const pos=[],idx=[];
  for(const d of [-1,1]){
   const bit=d===1?2:1;
   let a=profile(cell.i,d),link=false;
   for(let i=cell.i;i<Math.min(last,cell.i+stride);i++){
    const p=a,b=a=profile(i+1,d);
    if(!p.ok||!b.ok||span[i]||bore[i]||(holes[i]|holes[i+1])&bit){link=false;continue}
    for(let j=link?1:0;j<=steps;j++){
     const t=j/steps,m=mix(p.m,b.m,t),half=mix(p.half,b.half,t);
     const x=mix(p.x,b.x,t),z=mix(p.z,b.z,t),y=mix(p.y,b.y,t);
     const dx=mix(p.dx,b.dx,t),dz=mix(p.dz,b.dz,t),norm=Math.hypot(dx,dz)||1;
     const back=mix(p.back,b.back,t),cap=mix(p.cap,b.cap,t);
     const toe=p.gal||b.gal?1.46:1.22;
     const face=1.56+.18*sin(m*.073)+.19*cos(m*.093);
     for(let k=0;k<=rows;k++){
      const v=k/rows,h=(cap+.15)*(.46*v+.54*v*v)-.88;
      const cuts=joint(m,h),rise=sat((h+1)/5.2);
      // Preserve a clear strip beyond the mesh shoulder, then split the
      // cut into planar shelves and sloping joints. Use the same folded
      // orientation as liwuStone, sampled in world metres at the face.
      const seam=.135*x+.246*(h+y)-.058*z;
      const slant=.12*m-.06*h+.53*sin(.52*seam);
      const fissure=Math.max(0,1-abs(sin(slant+.04*cuts))*6.4);
      const ledge=.38*sin(.88*seam+.33*cuts)+.71*fissure;
      const pad=Math.max(toe,face+rise*(.7+cuts*1.09+ledge+.43*sin(.105*h-m*.08))+.054*h);
      const shoulder=mix(pad,back,sat((v-.71)/.29)**2);
      const off=half+shoulder,n=pos.length/3;
      pos.push(x+off*dx/norm,y+h+rise*.32*cuts,z+off*dz/norm);
      if(k&&j){
       const l=n-rows-1;
       if(d>0)idx.push(l-1,l,n-1,n-1,l,n);
       else idx.push(l-1,n-1,l,n-1,n,l);
      }
     }
    }
    link=true;
   }
  }
  cell.part=mesh(root,pos,idx,mat,'中橫・大理岩與片麻岩路塹');cell.done=true;
 }
 for(let i=first;i<last;i+=stride)cells.push({i,p:r[Math.min(i+stride/2,last)]});
 return cam=>{
  const {x,z}=cam.position;
  for(const c of cells){
   const dist=(x-c.p[0])**2+(z-c.p[2])**2;
   if(dist<(mobile?405:930)**2){
    if(!c.done)build(c);
    if(c.part)c.part.visible=true;
   }else if(c.part){
    c.part.visible=false;
    if(dist>(mobile?755:1420)**2){
     c.part.geometry.dispose();root.remove(c.part);c.part=null;c.done=false;
    }
   }
  }
 };
}

