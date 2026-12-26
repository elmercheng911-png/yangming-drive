import * as T from '../vendor/three.module.min.js';
import {trails} from './qicaiPaths.js';
import {ponds} from './lakePonds.js';
export const lakeX=10047.77989,lakeZ=635.28816;
const {sin,cos,hypot,floor,min,max,abs}=Math;
export function lakePolygon(ring){
 const edges=ring.map(([x,,z],i)=>{
  const [a,,b]=ring[(i+1)%ring.length],u=a-x,v=b-z;
  return {x,z,u,v,k:1/max(.0001,u*u+v*v)}
 });
 const xs=ring.map(v=>v[0]),zs=ring.map(v=>v[2]);
 const left=min(...xs),right=max(...xs),top=min(...zs),bottom=max(...zs);
 return {ring,level:ring[0][1],near(x,z,r=6){return x>=left-r&&x<=right+r&&z>=top-r&&z<=bottom+r},
 distance(x,z){
  let d=Infinity,inside=false;
  for(const e of edges){
   const a=x-e.x,b=z-e.z,t=min(1,max(0,(a*e.u+b*e.v)*e.k));
   if((e.z>z)!=(e.z+e.v>z)&&a<b*e.u/e.v)inside=!inside;
   d=min(d,(a-t*e.u)**2+(b-t*e.v)**2);
  }
  return Math.sqrt(d)*(inside?-1:1)
 }};
}
export function inStone(stone,x,z,r){
 const s=sin(stone.angle),c=cos(stone.angle),dx=x-stone.x,dz=z-stone.z;
 return abs(dx*c-dz*s)<stone.halfW+r&&abs(dx*s+dz*c)<stone.halfD+r;
}
export function setupPark(g){
 const pools=[...g.river.lakes,...ponds.filter(p=>!p.seasonal).map(p=>p.ring)].map(lakePolygon);
 const dry=ponds.filter(p=>p.seasonal).map(p=>lakePolygon(p.ring));
 const shore=(x,z,r=.4)=>pools.some(p=>p.near(x,z,r)&&p.distance(x,z)<r);
 const segments=[],grid=new Map(),key=(i,j)=>i*65536+j;
 function index(a,b,road=0,branch=null){
   const u=b[0]-a[0],v=b[1]-a[1],k=1/max(.0001,u*u+v*v);
   const seg={x:a[0],z:a[1],u,v,k,road,branch,width:branch?.width??g.widths[road]};
   if(!road)segments.push(seg);
   const s=road?6:3;
   for(let i=floor((min(a[0],b[0])-s)/12);i<=floor((max(a[0],b[0])+s)/12);i++)
   for(let j=floor((min(a[1],b[1])-s)/12);j<=floor((max(a[1],b[1])+s)/12);j++){
    const id=key(i,j);if(!grid.has(id))grid.set(id,[]);
    grid.get(id).push(seg);
   }
 }
 for(const way of trails)for(const line of way.points)for(let i=1;i<line.length;i++)index(line[i-1],line[i]);
 for(let i=1;i<g.route.length;i++){
  const [x,,z]=g.route[i],[a,,b]=g.route[i-1];
  if(hypot(x-lakeX,z-lakeZ)<2020)index([a,b],[x,z],i)
 }
 // Keep the two existing short access branches in the drivable footprint.
 for(const branch of g.branches)for(let i=1;i<branch.points.length;i++){
  const [x,,z]=branch.points[i],[a,,b]=branch.points[i-1];
  if(hypot(x-lakeX,z-lakeZ)<2020)index([a,b],[x,z],i,branch)
 }
 function nearest(x,z,road){
  let best=1e4,seg,t;
  const row=grid.get(key(floor(x/12),floor(z/12)));if(!row)return null;
  for(const e of row){
   if(!!e.road!==road)continue;
   const a=x-e.x,b=z-e.z,h=min(1,max(0,(a*e.u+b*e.v)*e.k));
   const d=(a-h*e.u)**2+(b-h*e.v)**2;
   if(d<best){best=d;seg=e;t=h}
  }
  if(!seg)return null;
  return {d:Math.sqrt(best),seg,t};
 }
 const bed=(x,z)=>{
  let h=g.earth(x,z);
  if(g.qicaiStone&&inStone(g.qicaiStone,x,z,(g.qicaiStone.padHalf||2.43)-g.qicaiStone.halfW))h=max(h,g.qicaiStone.y+(g.qicaiStone.padRise||.115));
  const a=nearest(x,z,true);
  if(a){const i=a.seg.road;
   if(a.d<=.5*a.seg.width+.24){
    if(a.seg.branch){
     const b=a.seg.branch.points;
     return max(h,b[i-1][1]*(1-a.t)+b[i][1]*a.t+.03)
    }
    const m=g.stations[i-1]+a.t*(g.stations[i]-g.stations[i-1]);
    const side=((z-a.seg.z)*a.seg.u-(x-a.seg.x)*a.seg.v)*Math.sqrt(a.seg.k);
    h=max(h,g.route[i-1][1]*(1-a.t)+g.route[i][1]*a.t+.045+g.trailField(m,side));
   }
  }
  return h
 };
 const allowed=(x,z,r=.33)=>{
  if(!Number.isFinite(x+z)||hypot(x-lakeX,z-lakeZ)>1999.45)return false;
  if(shore(x,z,r+.29)||g.qicaiStone&&inStone(g.qicaiStone,x,z,r+.045))return false;
  const h=bed(x,z);
  if(!Number.isFinite(h)||h<1500)return false;
  if(pools.some(p=>p.near(x,z,2)&&p.distance(x,z)<2&&h<p.level-.02))return false;
  return !g.lakeTreeBlocked?.(x,z,r);
 };
 const site={x:9750.803,z:150.317,angle:-.704,halfW:1.535,halfD:1.535};
 g.lakePlantClear=(x,z,r=0)=>inStone(g.qicaiStone||site,x,z,1.18+r)||shore(x,z,.04+r)||
    (nearest(x,z,false)?.d??50)<.42+r;
 g.lakePark={segments,pools,dry,nearest,shore,allowed,bed,site};
}
// Drape only mapped hiking segments. Subdivide both axes on steep terrain.
// Clip the trail at the water and road edges rather than extending either.
export function layTrails(group,g,U){
 const {segments,nearest,shore,bed}=g.lakePark;
 const bins=new Map(),color=new T.Color();
 const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.97,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 mat.customProgramCacheKey=()=>'qicai-earthpath-v1';
 mat.onBeforeCompile=s=>{
  s.uniforms.grit=U.grit;s.uniforms.wet=U.wet;s.uniforms.snow=U.snow;
  s.vertexShader='varying vec3 footP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfootP=position;');
  s.fragmentShader='uniform sampler2D grit;uniform float wet,snow;varying vec3 footP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 flakes=texture2D(grit,footP.xz*.41).rgb;
   diffuseColor.rgb*=.61+.91*flakes.r+.28*(flakes.b-.5);
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.37*wet),vec3(.64,.66,.63),snow*.91);
  `);
 };
 for(const seg of segments){
  const len=1/Math.sqrt(seg.k),steps=Math.ceil(len/.52),sideX=-seg.v/len,sideZ=seg.u/len;
  const key=floor(seg.x/100)*400+floor(seg.z/100);
  if(!bins.has(key))bins.set(key,{p:[],rgb:[],idx:[]});
  const {p,rgb,idx}=bins.get(key);let prev=-1;
  for(let i=0;i<=steps;i++){
   const x=seg.x+seg.u*i/steps,z=seg.z+seg.v*i/steps;
   const near=nearest(x,z,true);
   if(near&&near.d<near.seg.width*.5+.15||shore(x,z,.54)||inStone(g.qicaiStone||g.lakePark.site,x,z,.45)){
    prev=-1;continue
   }
   const first=p.length/3;
   for(let j=-1;j<=1;j++){
    const f=.31+.056*sin(x*.89+z*1.42+j)+.06*sin(z*3.24+x*2.67);
    const X=x+j*sideX*f,Z=z+j*sideZ*f;
    p.push(X,g.earth(X,Z)+.019,Z);color.set(j?0x716043:0x997d52).multiplyScalar(.72+.12*sin(x*3+z)*sin(z*7)+.13*cos(x*1.46+z));
    rgb.push(color.r,color.g,color.b);
   }
   if(prev>=0)for(let j=0;j<2;j++)idx.push(prev+j,prev+j+1,first+j,first+j,prev+j+1,first+j+1);
   prev=first;
  }
 }
 for(const b of bins.values()){
  if(!b.idx.length)continue;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3));geo.setIndex(b.idx);geo.computeVertexNormals();geo.computeBoundingSphere();
  const o=new T.Mesh(geo,mat);o.receiveShadow=true;o.name='七彩湖・步徑';group.add(o)
 }
}
