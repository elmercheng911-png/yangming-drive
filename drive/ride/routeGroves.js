// Detailed shoulder plants for the full desktop ride. The original bridge
// interval is still populated by trialGroves so its positions remain intact.
import * as T from '../vendor/three.module.min.js';
import {addEasternSectors} from './forest-east.js';
import {fields,opening} from './forest-space.js';
import {random} from './forest-plants.js';

const {abs,cos,floor,hypot,min,max,sin}=Math;
const radii=[92,61,48,52],capacity=[18,18,29,48];
const strides=[11.8,3.46,2.03,2.09],allowance=[1.36,.78,.66,.92];
const tierOf=i=>i===0?0:i<=4?1:i<=8?2:3;

// Keep the instance buffers fixed even on tight hairpins, where multiple
// lengths of road can be inside the same viewing radius. Bark, twigs and
// leaves share one set of matrices and colours, as do all camera passes.
function pool(parent,parts,index,depthFor){
 const tier=tierOf(index),limit=capacity[tier],queue=[];
 const transforms=new T.InstancedBufferAttribute(new Float32Array(limit*16),16).setUsage(T.DynamicDrawUsage);
 const colours=new T.InstancedBufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage);
 let radius=0;
 const meshes=parts.map(([geo,mat])=>{
  const p=geo.getAttribute('position');
  for(let j=0;j<p.count;j++)radius=max(radius,hypot(p.getX(j),p.getZ(j)));
  const mesh=new T.InstancedMesh(geo,mat,0);
  mesh.name=['山路喬木','山路灌木','山路蕨類','山路芒草'][tier];
  mesh.instanceMatrix=transforms;mesh.instanceColor=colours;
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.customDepthMaterial=depthFor(mat);
  mesh.boundingSphere=new T.Sphere();
  mesh.visible=false;
  parent.add(mesh);
  return mesh;
 });
 function commit(eye,range){
  if(queue.length>limit)queue.sort((a,b)=>a.distance-b.distance);
  const n=min(limit,queue.length),A=transforms.array;
  // Shrink the farthest layer into the existing lower-resolution vegetation.
  const end=queue.length>limit?queue[limit].distance:range;
  for(let i=0;i<n;i++){
   const p=queue[i],k=16*i;
   const f=1-.99*T.MathUtils.smoothstep(p.distance,end*.77,end);
   const sx=p.w*f*cos(p.angle),sz=p.w*f*sin(p.angle);
   A[k]=sx;A[k+2]=-sz;A[k+5]=p.h*f;A[k+8]=sz;A[k+10]=sx;
   A[k+12]=p.x;A[k+13]=p.y;A[k+14]=p.z;A[k+15]=1;
   colours.setXYZ(i,p.red,p.green,p.blue);
  }
  for(const mesh of meshes){
   mesh.count=n;mesh.visible=n>0;
   mesh.boundingSphere.center.copy(eye);mesh.boundingSphere.radius=range+18;
  }
  if(n)for(const a of [transforms,colours]){
   a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*n);a.needsUpdate=true;
  }
  queue.length=0;
 }
 return {tier,radius,queue,commit};
}

// Each branch uses its own station numbers, blocked spans, tunnel mouths and
// turning bays. The urban foreground, museum gate and market are hand-built.
function habitat(road,i,s,side){
 const between=(a,b)=>s>=a&&s<=b;
 if(!road.path){
  if(s<2350||s>30910||fields(s)||between(4819,5047)||between(6481,6606)||
     between(8580,9407)||between(10536,10741)||between(13603,14123)||
     between(15566,15699)||between(17005,17154)||between(24746,24937)||
     between(26392,26490)||between(28011,28124))return null;
  if(opening(s,side>0)||between(14405,15371))return 'meadow';
  if(between(2390,3190)||between(6770,10100)||s>28591)return 'garden';
  return 'wood';
 }
 if(road.blocked[i]||(road.shoulder?.[i]&(side>0?1:2)))return null;
 if(road.path===5){
  if(s<345||between(740,1035)||between(1272,2290)||between(3114,3620)||between(5017,5214))return null;
  return s>4550?'meadow':'wood';
 }
 if(road.path===3)return i<215||side<0&&(i<340||i>755)?'meadow':'wood';
 if(i<road.approach||i>=road.town)return null;
 return i>road.foothill?'edge':'wood';
}

export function routeGroves(parent,g,{stations,locate,anchor},height,types,depthFor){
 const layer=new T.Group();layer.name='全程 · 路肩近景';parent.add(layer);
 const pools=types.map((parts,i)=>pool(layer,parts,i,depthFor));
 const primary={route:g.route,widths:g.widths,stations};
 const sectors=[];
 for(let i=0;i<g.route.length-1;i+=18){
  const end=min(i+18,g.route.length-1),[x,,z]=g.route[(i+end)>>1];
  sectors.push({i,end,x,z});
 }
 addEasternSectors(sectors,g.network?.east,g.network?.xiaoyou,g.network?.west);

 // The small spatial index persists. Only neighbouring sectors carry plants.
 const grid=new Map(),active=new Set(),key=(i,j)=>i*16384+j,step=80;
 let span=0;
 for(const block of sectors){
  const road=block.east||primary,mid=(block.i+block.end)>>1,s=road.stations;
  block.radius=max(s[mid]-s[block.i],s[block.end]-s[mid])+20;
  span=max(span,block.radius);
  const id=key(floor(block.x/step),floor(block.z/step));
  if(!grid.has(id))grid.set(id,[]);
  grid.get(id).push(block);
 }
 function plantBlock(block){
  const road=block.east||primary,{route,widths,stations:s}=road;
  const plants=[],end=s[block.end];
  for(const side of [-1,1])for(let tier=0;tier<4;tier++){
   const r=random(Math.imul(block.i+47,2654435761)^Math.imul(117+(road.path||0)*23+tier*3+side,1597334677));
   let i=block.i;
   const stride=strides[tier];
   for(let at=s[i]+stride*r();at<end;at+=stride*(.72+.56*r())){
    while(i+1<block.end&&s[i+1]<=at)i++;
    if(!road.path&&at>=anchor+17424&&at<anchor+18625)continue;
    const area=habitat(road,i,at,side);
    if(!area||area==='edge'&&r()>.21)continue;
    const meadow=area==='meadow',garden=area==='garden';
    if(garden&&(tier===0||tier===3||r()>.42))continue;
    if(meadow&&(tier===0||tier===2||tier===1&&r()<.76))continue;
    if(tier===3&&sin(.243*at+side*1.82)+.42*sin(.51*at)+.41*r()<(meadow?-.31:.82))continue;
    const a=route[i],b=route[i+1],dx=b[0]-a[0],dz=b[2]-a[2],len=hypot(dx,dz);
    if(len<.01)continue;
    const t=(at-s[i])/(s[i+1]-s[i]),roadY=a[1]+t*(b[1]-a[1]);
    const gap=garden?4.8+1.94*r():tier===0?4.7+2.65*r():tier===1?2.3+1.62*r():1.77+1.07*r();
    const offset=side*(max(widths[i],widths[i+1])*.5+gap)/len;
    const x=a[0]+t*dx-dz*offset,z=a[2]+t*dz+dx*offset;
    const site=locate(x,z);
    if(!site||site.span||!Number.isFinite(site.edge)||site.edge<(tier===0?site.tree:site.minPlant))continue;
    if(garden?site.gap<1.93:site.avenue||site.built)continue;
    if(site.station>=anchor+17424&&site.station<anchor+18625)continue;
    if(!road.path&&(site.sign!==side||abs(site.station-at)>12))continue;
    const y=height(x,z);
    if(!Number.isFinite(y)||y<.5||abs(y-roadY)>gap*1.32+.57)continue;
    const index=tier===0?0:tier===3?9:(tier===1?1:5)+floor(4*r());
    const batch=pools[index];
    // Enforce the full radial footprint and allowance for wind at junctions.
    const safe=(min(site.edge,site.gap)-allowance[tier])/batch.radius;
    const size=garden?.59+.38*r():tier===0?1.37+.91*r():tier===3?.77+.39*r():.78+.64*r();
    const w=min(size,safe);
    if(w<(tier===0?.74:.4))continue;
    const h=min(w*1.42,size*(.89+.29*r()));
    const tint=.74+.43*r();
    plants.push({x,y:y-(tier===0?.23:.075)*h,z,w,h,angle:2*Math.PI*r(),batch,
      red:tint*(.88+.24*r()),green:tint,blue:tint*(.86+.21*r())});
   }
  }
  return plants;
 }
 const previous=new T.Vector3(Infinity,0,0);
 let quality=-1;
 return (eye,q)=>{
  if(quality===q&&previous.distanceToSquared(eye)<2.25)return;
  previous.copy(eye);quality=q;layer.visible=q>0;
  if(!layer.visible)return;
  const ranges=q===2?radii:[62,43,32,34];
  const reach=ranges[0]+span;
  const dist=b=>(b.x-eye.x)**2+(b.z-eye.z)**2;
  for(const b of active)if(dist(b)>(b.radius+ranges[0]+24)**2){b.records=null;active.delete(b)}
  for(let i=floor((eye.x-reach)/step);i<=floor((eye.x+reach)/step);i++){
   for(let j=floor((eye.z-reach)/step);j<=floor((eye.z+reach)/step);j++){
    const blocks=grid.get(key(i,j));if(!blocks)continue;
    for(const b of blocks){
     if(dist(b)>(b.radius+ranges[0])**2)continue;
     if(!b.records){b.records=plantBlock(b);active.add(b)}
     for(const p of b.records){
      const d2=(p.x-eye.x)**2+(p.z-eye.z)**2+(p.y-eye.y)**2;
      if(d2>=ranges[p.batch.tier]**2)continue;
      p.distance=Math.sqrt(d2);p.batch.queue.push(p);
     }
    }
   }
  }
  for(const p of pools)p.commit(eye,ranges[p.tier]);
 };
}
