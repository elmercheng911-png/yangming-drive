// Clip only the overlapping bits of the Taipei approach in the island scene.
// Use the same Float32 XZ triangle boundaries as the ring's strip builder.
// Positions are metres in the island frame. No vertical bias or depth trick.
import * as T from '../vendor/three.module.min.js';
import {atRoad} from '../taroko/passWorks.js';

const side=(a,b,v)=>(b[0]-a[0])*(v[2]-a[2])-(b[2]-a[2])*(v[0]-a[0]);
const xzBounds=poly=>[Math.min(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[0])),
                       Math.min(...poly.map(p=>p[2])),Math.max(...poly.map(p=>p[2]))];
const apart=([l,r,b,t],[L,R,B,A])=>r<L||l>R||t<B||b>A;
function makeClipper(road){
 const cutters=[];
 function tri(a,b,c){
  const area=side(a,b,c);
  if(Math.abs(area)<1e-7)return;
  const p=area<0?[a,c,b]:[a,b,c];
  cutters.push({p,bounds:xzBounds(p)})
 }
 const row=i=>{
  const f=atRoad(road,i);
  return [-1,0,1].map(s=>f.pt(s*f.w,0).map(Math.fround));
 };
 let a=row(0);
 // Include the inside of the first bend where the two corridors meet again.
 for(let i=1;i<road.points.length&&road.dist[i-1]<155;i++){
  const b=row(i);
  for(let d=0;d<2;d++){tri(a[d],a[d+1],b[d]);tri(b[d],a[d+1],b[d+1])}
  a=b;
 }
 return cutters
}
// Difference of a convex polygon and a triangular pavement facet. Retain
// position, height and longitudinal/lateral UVs by linear interpolation.
function subtract(poly,tri,out){
 for(let i=0;i<3;i++){
  const a=tri[i],b=tri[(i+1)%3],inside=[],outside=[];
  let u=poly.at(-1),s=side(a,b,u);
  for(const v of poly){
   const t=side(a,b,v);
   if((s<0)!==(t<0)){
    const ratio=s/(s-t);
    const q=u.map((x,j)=>x+ratio*(v[j]-x));
    inside.push(q);outside.push(q)
   }
   (t<0?outside:inside).push(v);
   s=t;u=v
  }
  if(outside.length>=3)out.push(outside);
  if(inside.length<3)return;
  poly=inside
 }
}
function seamHeight(v,cuts){
 const x=v[0],z=v[2];
 for(const {p:[a,b,c],bounds:[l,r,bottom,top]} of cuts){
  if(x<l-.002||x>r+.002||z<bottom-.002||z>top+.002)continue;
  const area=side(a,b,c),u=side(b,c,v)/area,w=side(c,a,v)/area,k=1-u-w;
  if(Math.min(u,w,k)<-.0005)continue;
  const y=a[1]*u+b[1]*w+c[1]*k;
  if(Math.abs(y-v[1])<.16)return y
 }
 return v[1]
}
export function trimChengdeShoulder(node,host){
 // On the inside of the tight bend, two neighbouring sections fold back
 // over the through lane. Preserve every part outside the actual pavement.
 cutGroup(node,host,null,true)
}
export function joinChengde(group,host,coat){cutGroup(group,host,coat,false)}
function cutGroup(group,host,coat,shoulder){
 if(!host)return;
 const cuts=makeClipper(host);
 if(!shoulder)group.name='承德路・石牌路口 · 台北端延伸';
 for(const mesh of group.children){
  const g=mesh.geometry,{position:P,uv:U}=g.attributes;
  if(shoulder&&!mesh.geometry.attributes.color)continue;
  const C=g.attributes.color;
  const isRoad=!shoulder&&mesh===group.children[0];
  const xyz=[],colors=[],uv=[],index=[],strip=[],lane=[],wear=[];
  const point=i=>[P.getX(i),P.getY(i),P.getZ(i),U.getX(i),U.getY(i),...(C?[C.getX(i),C.getY(i),C.getZ(i)]:[])];
  for(let i=0;i<g.index.count;i+=3){
   const v=[0,1,2].map(j=>point(g.index.getX(i+j))),bounds=xzBounds(v);
   let bits=[v];
   for(const cut of cuts){
    if(apart(bounds,cut.bounds))continue;
    const next=[];
    for(const bit of bits){
     if(apart(xzBounds(bit),cut.bounds))next.push(bit);
     else subtract(bit,cut.p,next)
    }
    bits=next;
    if(!bits.length)break
   }
   // Float32 global coordinates have ~2 mm spacing here. Cut edges can end
   // on the middle of another triangle. A 4 mm recessed lip on each side
   // catches subpixel T-junctions without moving, widening or raising the deck.
   const lip=[];
   if(isRoad && (bits.length>1||bits[0]!==v))for(const bit of bits){
    for(let e=0;e<bit.length;e++){
     const a=bit[e],b=bit[(e+1)%bit.length];
     const dx=b[0]-a[0],dz=b[2]-a[2],L=Math.hypot(dx,dz);
     if(L<.002)continue;
     const edge=(q,sgn)=>[q[0]+sgn*.004*dz/L,q[1]-.082,q[2]-sgn*.004*dx/L,q[3],q[4]];
     lip.push([edge(a,1),edge(b,1),edge(b,-1),edge(a,-1)])
    }
   }
   const surfaceCount=bits.length;let piece=0;
   for(const bit of bits.concat(lip)){
    const start=xyz.length/3,onSurface=piece++<surfaceCount;
    for(const p of bit){
     const [x,y,z,u,v]=p;
     if(C)colors.push(p[5],p[6],p[7]);
     xyz.push(x,isRoad&&onSurface?seamHeight(p,cuts):y,z);uv.push(u,v);
     if(isRoad&&coat){
      // Use the ring shader for the remaining approach asphalt only.
      // Keep the existing separately modelled local lane paint.
      strip.push(u*5,v*5,Math.max(1,Math.abs(U.getX(g.index.getX(i))*5)),0);
      lane.push(3.4,0,0,-100);wear.push(100,0,1,0)
     }
    }
    for(let j=1;j+1<bit.length;j++)index.push(start,start+j,start+j+1)
   }
  }
  g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(isRoad&&coat){
   for(const [k,data] of [['stripUV',strip],['laneInfo',lane],['wearInfo',wear]])g.setAttribute(k,new T.Float32BufferAttribute(data,4));
   mesh.material=coat
  }
  if(C)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(!shoulder)mesh.name=isRoad?'承德路 · 接合瀝青':'承德路 · 延伸標線與收邊';
  g.deleteAttribute('normal');g.computeVertexNormals();g.computeBoundingSphere()
 }
}
