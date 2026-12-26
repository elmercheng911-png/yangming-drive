import {fleet} from '../garage/traffic26.js';
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {dxHost} from '../pack.js';

// All models face local +Z. Parts share a batch across the entire block.
const paint=[0x30373a,0x24272b,0xdeddd5,0xb4b9bd,0x747b81,0x3b505b,0x9d2927,0x385883,0xe2dfc9,0x597772];
const rubber=0x171819,black=0x262829,steel=0x969ea1,red=0xc72821,glass=0x344953,white=0xf4f3e8;
export function curbScene(group,g,kit){
 const {at,s,half,index,town,bore,span,holes,apron}=kit;
 const blocks=new Map(),lots=new Map(),cross=new Map(),size=120;
 const shapes=[new T.BoxGeometry(),new T.SphereGeometry(.5,mobile?7:10,mobile?5:7),
  new T.CylinderGeometry(.5,.5,1,mobile?10:16).rotateZ(Math.PI/2)];
 const mat=new T.MeshStandardMaterial({roughness:.395,metalness:.23});
 const bin=(map,i,v)=>{if(!map.has(i))map.set(i,[]);map.get(i).push(v)};
 for(const lot of g.lots||[]){
  const m=s[lot[5]],r=lot[2]+30;
  if(g.mileage[lot[5]]<41000||g.mileage[lot[5]]>66300)continue;
  for(let j=Math.floor((m-r)/size);j<=Math.floor((m+r)/size);j++)bin(lots,j,lot);
 }
 for(const b of g.branches)for(let j=b.index-14;j<=b.index+14;j++)bin(cross,j,b);
 function clearance(p,j,i,side,r){
  let near=false;
  const origin=at(s[i]),u=at(s[i],side).sub(origin);
  for(const [x,z,R,,,,f,,q] of lots.get(j)||[]){
   const dx=x-p.x,dz=z-p.z;
   if(dx*dx+dz*dz>(R+21)**2)continue;
   if(dx*u.x+dz*u.z>0)near=true;
   if(dx*dx+dz*dz>(R+r+4)**2)continue;
   let inside=false;
   for(let k=0;k<q.length;k+=2){
    const n=(k+2)%q.length,a=dx+.1*q[k],b=dz+.1*q[k+1],v=.1*(q[n]-q[k]),w=.1*(q[n+1]-q[k+1]);
    const t=T.MathUtils.clamp(-(a*v+b*w)/(v*v+w*w||1),0,1);
    if((a+t*v)**2+(b+t*w)**2<r*r)return false;
    if((b>0)!==(b+w>0)&&a-v*b/w>0)inside=!inside;
    if(k===2*f&&(a+.5*v)**2+(b+.5*w)**2<(r+1.07)**2)return false;
   }
   if(inside)return false;
  }
  if(!near)return false;
  for(const b of cross.get(i)||[])for(let k=1;k<b.points.length;k++){
   const [x,,z]=b.points[k-1],v=b.points[k][0]-x,w=b.points[k][2]-z;
   const t=T.MathUtils.clamp(((p.x-x)*v+(p.z-z)*w)/(v*v+w*w||1),0,1);
   if((x+t*v-p.x)**2+(z+t*w-p.z)**2<(b.width*.5+r+.62)**2)return false;
  }
  return true;
 }
 let seed=165503;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(const side of [-1,1]){
  const bit=side<0?1:2;
  for(let m=s[g.mileage.findIndex(x=>x>=41300)];m<kit.end&&g.mileage[index(m)]<66000;m+=5+rand()*9){
   const I=g.mileage[index(m)],dense=I>56500&&I<62500||I>64500||I>42600&&I<44100;
   const car=rand()<.18,number=car?1:1+Math.floor(rand()*(dense?5:3)),angle=.51+.23*rand();
   for(let k=0;k<number;k++,m+=car?5.4:1.72+rand()*.37){
    const i=index(m),j=Math.floor(m/size),margin=car?3:1.47;
    if(g.mileage[i]>=66000||!town[i]||Math.abs(half(m-margin)-half(m+margin))>.28)continue;
    let blocked=false;
    for(let n=index(m-margin);n<=index(m+margin);n++)
     if(bore[n]||span[n]||((holes[n]|apron[n])&bit)||!town[n])blocked=true;
    if(blocked)continue;
    const edge=side*(half(m)+(car?2.95:1.03)),p=at(m,edge,.137),probe=at(m,side*(half(m)+12));
    if(Math.abs(g.earth(probe.x,probe.z)-probe.y)>2.89||g.earth(p.x,p.z)>p.y+.032)continue;
    if(!clearance(p,j,i,side,car?2.72:1.04))continue;
    const d=at(m+margin,edge).sub(at(m-margin,edge)),len=Math.hypot(d.x,d.z);
    if(len<margin*1.81||Math.abs(d.y)>.042*len)continue;
    if(car&&[-2,0,2].some(t=>{
     const q=at(m+t,edge+side*.9);
     return Math.abs(g.earth(q.x,q.z)-q.y)>.28;
    }))continue;
    if(!blocks.has(j))blocks.set(j,{center:at((j+.5)*size),list:[]});
    const yaw=Math.atan2(d.x*side,d.z*side)-(car?0:angle+.126*rand());
    const type=car?(rand()<.44?1:rand()<.42?2:3):0;
    const c=type===1?0x285895:type===2?0xefad21:paint[Math.floor(rand()*paint.length)];
    blocks.get(j).list.push({p,yaw,pitch:-Math.atan2(d.y*side,len),type,c,extra:rand()});
   }
  }
 }
 if(dxHost)g.parkedRayBlocks=blocks;
 function build(block){
  const bins=[[],[],[]],node=new T.Group(),obj=new T.Object3D(),parent=new T.Object3D(),tone=new T.Color();
  const traffic=fleet(node);
  function add(kind,x,y,z,w,h,l,col,rx=0,rz=0){
   obj.position.set(x,y,z);obj.scale.set(w,h,l);obj.rotation.set(rx,0,rz);obj.updateMatrix();
   bins[kind].push([new T.Matrix4().multiplyMatrices(parent.matrix,obj.matrix),col]);
  }
  for(const {p,yaw,pitch,type,c,extra} of block.list){
   parent.position.copy(p);parent.rotation.set(pitch,yaw,0,'YXZ');parent.updateMatrix();
   if(type)add(0,0,-.112,0,2.43,.224,5.03,0x908e84);
   add(1,0,.005,0,type?1.78:.59,.014,type?4.19:1.7,0x474642);
   const family=type===0?(extra<.18?'sBox':extra<.43?'sHelmet':'cScooter'):['','truck','cTaxi','cSedan'][type];
   traffic.park(family,parent.matrix,c,true);
  }
  traffic.finish();
  bins.forEach((parts,i)=>{
   if(!parts.length)return;
   const mesh=new T.InstancedMesh(shapes[i],mat,parts.length);
   parts.forEach(([m,c],k)=>{mesh.setMatrixAt(k,m);mesh.setColorAt(k,tone.set(c))});
   mesh.castShadow=!mobile;mesh.receiveShadow=true;mesh.computeBoundingSphere();node.add(mesh);
  });
  group.add(node);block.node=node;
 }
 let lastX=Infinity,lastZ=Infinity;
 return cam=>{
  const {x,z}=cam.position;
  if((lastX-x)**2+(lastZ-z)**2<144)return;
  lastX=x;lastZ=z;
  for(const b of blocks.values()){
   const d=(x-b.center.x)**2+(z-b.center.z)**2;
   if(d<(mobile?134:245)**2){
    if(!b.node)build(b);
    b.node.visible=true;
   }else if(b.node){
    b.node.visible=false;
    if(d>435**2){for(const mesh of b.node.children)mesh.dispose();group.remove(b.node);b.node=null}
   }
  }
 };
}
