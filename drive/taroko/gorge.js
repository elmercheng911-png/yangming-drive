// River-facing scarps opposite the two old trails. Geometry follows the cut
// valley mesh, including its tributary openings and sharp inside bends.
// Potholes are synthetic fluvial forms, not a survey of individual cavities.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {marble} from './marble.js';
import {mesh,joint} from './outcrop.js';
import {creviceLeaves} from './crevices.js';
const {sin,cos,abs,min,max,sqrt,hypot}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
function step(a,b,v){
 const u=min(1,max(0,(v-a)/(b-a)));
 return u*u*(3-2*u);
}
function hash(i){
 const t=sin(47.131*i+1.32)*8326.03;
 return t-Math.floor(t);
}
// Former flow levels leave clustered, rounded hollows of unequal size.
// Generate once per section in along-channel metres, then sweep across it.
function pockets(length){
 const holes=[];
 for(let i=0,s=0;s<length;i++,s+=4+hash(i)*10){
  const seed=i*27,level=6+hash(seed+1)*39;
  for(let k=0;k<1+hash(seed+2)*4;k++){
   const j=seed+3+4*k;
   const r=.89+1.24*hash(j);
   holes.push({s:s+hash(j+1)*9,h:level+11*(hash(j+2)-.5),r,
    tall:r*(.86+hash(j+3)*.94),tilt:hash(j+4)*.59-.295});
  }
 }
 return holes.sort((a,b)=>a.s-b.s);
}
function concavity(holes,s,h){
 let pit=0;
 for(const p of holes){
  const u=(s-p.s)/p.r;
  const v=(h-p.h)/p.tall;
  const x=u+p.tilt*v+.071*sin(v*5.3+s*.76);
  const r2=x*x+v*v;
  if(r2<1)pit=max(pit,step(1,.46,r2)*sqrt(1-.71*r2));
 }
 return pit;
}
// Avoid both the drivable alignment and the separate pedestrian deck.
function clearance(g,west,east){
 const points=[];
 for(let i=0;i<g.route.length;i++){
  const [x,,z]=g.route[i];
  if(x>west-60&&x<east+60)points.push({x,z,r:(g.widths[i]||10)*.5+3.2});
 }
 for(const way of g.branches||[])for(const [x,,z] of way.points)
  if(x>west-60&&x<east+60)points.push({x,z,r:way.width*.5+3.2});
 for(const a of g.trails||[])for(let i=0;i<a.length;i+=2){
  const {x,z}=a[i];if(x>west-60&&x<east+60)points.push({x,z,r:5.7});
 }
 return points;
}
function section(root,g,material,bank,first,last,side,focus,visible,leaves){
 const river=g.river.river;
 const limit=clearance(g,river[last][0],river[first][0]);
 const frames=[];
 let s=0;
 for(let i=first;i<=last;i++){
  const [x,y,z,w]=river[i],a=river[i-2],b=river[i+2];
  const nx=a[2]-b[2],nz=b[0]-a[0],normal=side/hypot(nx,nz);
  if(i>first)s+=hypot(x-river[i-1][0],z-river[i-1][2]);
  frames.push({x,y,z,w,nx:nx*normal,nz:nz*normal,s,d:44});
 }
 // Do not let the rear edge wrap through itself at a hairpin.
 for(let i=1;i<frames.length;i++){
  const a=frames[i-1],b=frames[i],dx=b.x-a.x,dz=b.z-a.z;
  const turn=(b.nx-a.nx)*dx+(b.nz-a.nz)*dz;
  if(turn<0){
   const d=-.8*(dx*dx+dz*dz)/turn;
   a.d=min(d,a.d);b.d=min(d,b.d);
  }
 }
 const cavern=side>0&&focus>0;
 const holes=cavern?pockets(s):[];
 const rows=focus>0?(mobile?26:cavern?67:53):(mobile?13:29);
 const stride=rows+1,perCell=18;
 for(let start=0;start<frames.length-1;start+=perCell){
  const end=min(start+perCell,frames.length-1),pos=[],uv=[],idx=[],active=[],rosettes=[];
  const near=limit.filter(q=>abs(q.x-frames[start].x)<175&&abs(q.z-frames[start].z)<175);
  function column(i,t){
   const a=frames[i],b=frames[i+1];
   const x=mix(a.x,b.x,t),y=mix(a.y,b.y,t),z=mix(a.z,b.z,t),w=mix(a.w,b.w,t);
   const nx=mix(a.nx,b.nx,t),nz=mix(a.nz,b.nz,t),m=mix(a.s,b.s,t);
   let back=mix(a.d,b.d,t);
   for(const q of near){
    const dx=q.x-x,dz=q.z-z,k=dx*nx+dz*nz;
    if(k<0||k>back+q.r)continue;
    const l=dz*nx-dx*nz;
    if(abs(l)<q.r)back=min(back,k-sqrt(q.r*q.r-l*l));
   }
   const length=max(.36,min(36,back-w));
   const ground=d=>g.earth(x+nx*(w+d),z+nz*(w+d))-y;
   const rise=ground(min(14,length));
   const full=ground(length);
   const steep=max(step(.67,1.65,rise/min(14,length)),step(.84,1.76,full/length));
   // At the inside bend by the east Jiuqudong lookout, keep the
   // existing river-to-road sightline. Extra projection toward the bend
   // would hide the channel. Blend back to the real valley mesh.
   const opening=side>0?step(61,104,hypot(x+5025,z-6012)):1;
   const gain=opening*steep*step(4.5,10,length)*step(0,11,min(m,s-m));
   const local=holes.filter(p=>abs(p.s-m)<p.r*1.52);
   const base=pos.length/3;
   for(let j=0;j<=rows;j++){
    const v=j/rows,d=.36+(length-.36)*v*(.21+.79*v);
    const h=ground(d),fade=gain*step(0,.16,v)*step(1,.79,v)*step(1,4,h)*step(94,67,h);
    const pit=fade&&local.length?concavity(local,m,h):0;
    // Broader bedding on high dry vertical walls; smoother scallops in
    // the flood zone. These are inferred details, not geolocated holes.
    const r=.135*x+.246*(h+y)-.058*z+1.2*sin(.12*m+.04*h);
    const cleft=max(0,1-abs(sin(m*.112-.041*h+.23*sin(.07*m)))*7);
    const rib=fade?((.76*joint(m,h)+.45*sin(r*.76)+.17*sin(r*2.6)-.87*cleft)
              *(.52+.64*step(1,9,h))+ .36*cos(.28*m-.11*h)+.17*sin(h*.52+m*.34)):0;
    // Offset towards the stream. Recessed centres stay in front of the
    // sampled rock. All four outer edges return into the original bank.
    const projection=min(d-.34,.66*d+rib,5.7+rib+.092*d);
    const dist=w+d-fade*max(0,projection)*(1-pit*.92);
    const height=h-.63*(1-fade);
    pos.push(x+nx*dist,y+height,z+nz*dist);uv.push(height,pit*fade);
    if(leaves&&fade>.87&&h>4.4&&pit<.2&&i<end&&base>0){
     const key=m*407.17+h*23.131;
     // Mapped bank only. Clusters of plants follow recessed joints, and
     // skip the lower polished wall and overhanging, unlit pits.
     const band=.47*sin(.224*m+.083*h)+.27*cos(.146*m-.61*h)+.26*sin(.43*h+.48*m);
     if(band>.24&&hash(key)<(.064+.09*cleft+.031*step(12,31,h))*(focus>0?1:2)){
      const f=pos.length-3;
      rosettes.push([pos[f],pos[f+1],pos[f+2],-nx,-nz,key,.44+.55*hash(key+2)]);
     }
    }
    active.push(fade>0);
    if(base&&j){
     const f=base+j-1,e=f-stride;
     // Suppress entire quads buried in the DEM. Keep the one-vertex
     // transition where the displaced face rejoins undisturbed ground.
     if(!(active[e]||active[e+1]||active[f]||active[f+1]))continue;
     if(side>0)idx.push(e,e+1,f,f,e+1,f+1);
     else idx.push(e,f,e+1,f,f+1,e+1);
    }
   }
  }
  for(let i=start;i<end;i++){
   const detail=focus>0&&abs(first+i-focus)<45;
   const steps=detail?(mobile?6:13):focus>0?(mobile?2:5):(mobile?1:3);
   for(let k=0;k<steps;k++)column(i,k/steps);
  }
  column(end-1,1);
  const part=mesh(root,pos,idx,material,bank);
  if(part){
   part.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   visible.push(part);
   if(rosettes.length)leaves(part,rosettes);
  }
 }
}
export function gorge(group,g,U){
 if(!g.taroko||g.danda||!g.river?.river?.length)return ()=>{};
 const material=marble(U,true),visible=[],leaves=mobile?null:creviceLeaves();
 const river=g.river.river;
 // Use the surveyed river line rather than road distance. The old road,
 // tunnels and river have different chainages.
 for(const [bank,east,west,side,look] of [
  ['燕子口・北岸壺穴',-2416,-3340,1,-2680],
  ['九曲洞・南岸蝕壁',-5600,-6200,-1,-5930],
  // Extend both banks only inside the park's thick-marble belt.
  // No hole field is generated outside the north Yanzikou section.
  ['燕子口・南岸',-2416,-3340,-1,null],
  ['靳珩至九曲洞・北岸',-3340,-5600,1,null],
  ['靳珩至九曲洞・南岸',-3340,-5600,-1,null],
  ['九曲洞・北岸',-5600,-6200,1,null],
  ['九曲洞至慈母橋・北岸',-6200,-7310,1,null],
  ['九曲洞至慈母橋・南岸',-6200,-7310,-1,null]
 ]){
  const at=x=>river.findIndex(q=>q[0]<=x);
  const first=at(east),last=at(west);
  if(first>=2&&last>first&&last+2<river.length)
   section(group,g,material,bank,first,last,side,look===null?-1:at(look),visible,leaves);
 }
 return cam=>{
  for(const obj of visible){
   const {center,radius}=obj.geometry.boundingSphere;
   const distance=center.distanceToSquared(cam.position);
   obj.visible=distance<((mobile?370:1070)+radius)**2;
   for(const child of obj.children)child.visible=distance<(295+radius)**2;
  }
 };
}

