import {fleet} from '../garage/traffic26.js';
// Final shopfronts on Qingyun Rd, based on blocks between the mapped roads.
// Lots are grouped into arcaded bays. Heights and details are approximations.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';

export function qingyun(g){
 const n=g.route.length-1,end=g.stations[n],a=g.route[n],b=g.route[n-1];
 const d=Math.hypot(a[0]-b[0],a[2]-b[2]),fx=(a[0]-b[0])/d,fz=(a[2]-b[2])/d;
 function axis(s){
  let i=n-1;
  while(i>0&&g.stations[i]>s+end)i--;
  const p=g.route[i],q=g.route[i+1],t=(s+end-g.stations[i])/(g.stations[i+1]-g.stations[i]);
  const dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz);
  return [p[0]+dx*t,p[2]+dz*t,dx/len,dz/len,i,s>0?a[1]:p[1]+(q[1]-p[1])*t];
 }
 g.lots=g.lots.filter(([x,z,r,h,t,i])=>{
  if(i<n-114)return true;
  const f=(x-a[0])*fx+(z-a[2])*fz;
  if(f>0)return f>235||Math.abs((z-a[2])*fx-(x-a[0])*fz)>31+r*.35;
  const q=g.route[i];return g.stations[i]<end-366||Math.hypot(x-q[0],z-q[2])>32+r*.25;
 });
 const gaps=[[-355,-298],[-280,-197],[-177,-85],[-68,-7],[-6,69],[86,177],[187,215]];
 const tones=[0xe2dac9,0xbcb3a4,0xe3d0bb,0xbb8569,0xb7ae98,0xa9b4be,0xc8baa5,0xc9c6bf,0x9a8775];
 let seed=18834403;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const rows=[];
 for(const side of [-1,1])for(const [low,high] of gaps){
  let l=low+(low===86&&side===1?14:0);
  const bays=Math.round((high-l)/(6.1+rand()*1.5)),step=(high-l)/bays;
  for(let j=0;j<bays;j++,l+=step){
   const centre=l+step*.5,[x,z,u,v,i,y]=axis(centre);
   const width=step-.12,depth=11.5+rand()*6,setback=10.1+rand()*.6;
   const X=x-v*side*(setback+depth*.5),Z=z+u*side*(setback+depth*.5);
   const shape=[];
   for(const [k,h] of [[1,-1],[-1,-1],[-1,1],[1,1]]){
    shape.push(Math.round(5*side*(k*width*u-h*v*depth)),Math.round(5*side*(k*width*v+h*u*depth)));
   }
   const blue=side>0&&centre>-12&&centre<11,store=side<0&&centre>-12&&centre<9;
   let tone=tones[Math.floor(rand()*tones.length)],levels=3+(rand()>.5?1:0)+(rand()>.87?1:0);
   if(blue){tone=0x8cadd5;levels=4}
   if(store){tone=0xe7dddd;levels=3}
   if(centre>-69&&centre<-34&&side>0){tone=0xaf7255;levels=4}
   if(centre>47&&centre<70){tone=0xc0c0bb;levels=4}
   const sign=blue?23:store?23:[2,6,10,13,17,18,19,20,21,22,23][Math.floor(rand()*11)];
   g.lots.push([X,Z,Math.hypot(width,depth)/2,levels,1,i,0,17,shape,sign,tone,y]);
   rows.push({side,centre,store,blue,tone,width,y,setback});
  }
 }
 // Small props share a single instanced draw. No marque graphics.
 return group=>{
  const boxes=[],mx=new T.Object3D(),traffic=fleet(group);
  function parked(s,k,color){
   const [x,z,u,v,i,y]=axis(s);
   const frame=new T.Matrix4().makeRotationY(Math.atan2(-k*u,-k*v));
   frame.setPosition(x-7.11*k*v,y,z+7.11*k*u);
   traffic.park(rand()>.48?'qHatch':'qSedan',frame,color);
  }
  function box(s,r,h,length,width,height,tint){
   const [x,z,u,v,i,y]=axis(s);mx.position.set(x-v*r,y+h,z+u*r);mx.rotation.set(0,Math.atan2(u,v),0,'YXZ');
   mx.scale.set(width,height,length);mx.updateMatrix();boxes.push([mx.matrix.clone(),tint]);
  }
  for(const {side:k,centre:s,store,blue,tone,width:w,setback:r} of rows){
   box(s,k*9.75,.074,w+.1,2.62,.15,0x86837c);
   box(s,k*(r-.82),3.65,w,1.93,.54,blue?tone:[tone,0x4c7276,0xcdc3b8,0x9b4730,0xb2ada6][Math.floor(rand()*5)]);
   box(s-w*.47,k*(r-1.47),1.87,.32,.37,3.72,tone);
   if(store)for(const [j,c] of [0x287251,0xad4028,0xe5af6c].entries())box(s,k*(r-1.81),3.45+j*.18,w,.12,.17,c);
   if((rand()<.29||blue)&&s<166&&s> -310){
    const color=[0xc1c4c1,0x303335,0xccc5b5,0x5b6669,0x32343e][Math.floor(rand()*5)];
    parked(s,k,color);
   }
  }
  for(const side of [-1,1]){
   box(77,side*21,.026,6.2,38,.07,0x464647);
   box(72.6,side*9.25,2.96,.13,.13,5.98,0x494948);
   box(72.6,side*5.94,5.85,.107,6.59,.107,0x565957);
   box(72.6,side*3.02,5.59,.42,1.23,.47,0x282925);
   box(72.38,side*3.02,5.59,.048,.24,.24,0x49ed86);
  }
  const block=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.72}),boxes.length),swatch=new T.Color();
  boxes.forEach(([m,c],i)=>{block.setMatrixAt(i,m);block.setColorAt(i,swatch.set(c))});
  block.computeBoundingSphere();block.castShadow=!mobile;block.receiveShadow=true;group.add(block);
  traffic.finish();
 };
}
