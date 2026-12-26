import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {mineralFinish} from './mineral.js';
import {trafficMirrors,trafficHead,trafficGlass,routeMirrorsEnabled} from '../ride/convexMirrors.js';

// All geometry is in road metres. Station s increases towards Jinshan.
const { PI, sin, cos, min, max, floor, ceil, abs }=Math;
const V=T.Vector3, UP=new V(0,1,0), TAU=2*PI;
const mix=(a,b,t)=>a+(b-a)*t;
function seed(n){
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}

// Periodic, multi-scale aggregate. Lichen and mineral runoff share the
// large-scale pore field. The same fine relief drives the surface normals.
function aggregate(){
 const r=seed(7208), N=512, data=new Uint8Array(N*N*4);
 const field=new Float32Array(N*N);
 for(let i=0;i<field.length;i++)field[i]=r()-.5;
 function noise(x,y,w,h=w){
  const a=x*w/N,b=y*h/N,i=floor(a),j=floor(b),u=a-i,v=b-j;
  const at=(p,q)=>field[(q%h)*N+p%w];
  return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v);
 }
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k+=4){
  const patch=noise(x,y,8), vein=noise(x,y,24,5), pores=noise(x,y,88);
  const grit=noise(x,y,194), grain=field[k/4];
  const moss=max(0,-patch*.76-vein*.5-pores*.39-grain*.34-.16);
  const pit=max(0,-grit-grain-.43);
  const c=214+patch*31+vein*23+pores*22+grit*30+grain*40-pit*122;
  data[k]=max(0,min(255,c-121*moss));
  data[k+1]=max(0,min(255,c-88*moss));
  data[k+2]=max(0,min(255,c-172*moss));
  data[k+3]=255;
 }
 const t=new T.DataTexture(data,N,N);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;
 return t;
}

// Tiles contain the ink only. The aluminium backing, rolled edges, fixings
// and assemblies are modelled separately so they also read from behind.
function markings(){
 const c=document.createElement('canvas');
 c.width=c.height=mobile?512:1024;
 const p=c.getContext('2d');
 if(mobile)p.scale(.5,.5);
 const ink='#17191a', white='#fffcf0', yellow='#ffcd21', red='#db2820';
 function tile(id,colour,draw){
  p.save();p.translate((id%4)*256,floor(id/4)*256);
  p.beginPath();p.rect(0,0,256,256);p.clip();
  p.fillStyle=colour;p.fillRect(0,0,256,256);
  p.translate(5,5);p.scale(246/256,246/256);draw();p.restore();
 }
 function polygon(col,a){
  p.beginPath();for(let i=0;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);
  p.closePath();p.fillStyle=col;p.fill();
 }
 function label(str,x,y,size,col=white,maxWidth=235){
  p.textAlign='center';p.textBaseline='middle';p.fillStyle=col;
  p.font='bold '+size+'px "Microsoft JhengHei","PingFang TC",sans-serif';
  p.fillText(str,x,y,maxWidth);
 }
 tile(0,yellow,()=>polygon(ink,[126,1,211,1,117,128,211,255,126,255,32,128]));
 tile(1,red,()=>{
  polygon(white,[128,43,229,233,27,233]);
  p.strokeStyle=ink;p.lineCap='butt';p.lineWidth=16;p.beginPath();
  p.moveTo(139,217);p.lineTo(139,190);p.bezierCurveTo(139,171,102,176,102,152);
  p.bezierCurveTo(102,134,133,140,133,122);p.lineTo(133,110);p.stroke();
  polygon(ink,[113,117,153,117,133,82]);
 });
 tile(2,yellow,()=>{
  for(let i=-2;i<5;i++){
   const y=i*64;polygon(ink,[-8,y+68,264,y-4,264,y+28,-8,y+100]);
  }
 });
 // Small street-light inventory tags, varied representative serials.
 for(let i=0;i<6;i++)tile(5+i,'#17447f',()=>{
  p.strokeStyle=white;p.lineWidth=5;p.strokeRect(7,7,242,242);
  label('陽金公路',127,48,49);label('北 投',127,105,43);
  label(String(112+i),127,184,93);
 });
 // Oxidised slotted iron covers with paired recessed slots and a raised lip.
 tile(4,'#2e2c28',()=>{
  p.fillStyle='#6a6355';p.fillRect(4,5,248,246);
  p.fillStyle='#46453d';p.fillRect(8,11,240,236);
  for(let i=0;i<12;i++)for(const x of [18,134]){
   p.fillStyle='#8b8073';p.fillRect(x,18+i*19,102,9);
   p.fillStyle='#191a18';p.fillRect(x,16+i*19,102,9);
  }
 });
 const r=seed(6341);
 for(const j of [11,12])tile(j,'#d7ad45',()=>{
  for(let k=-2;k<6;k++){
   const x=k*128;
   p.fillStyle='#31332c';p.beginPath();p.moveTo(x,-8);p.lineTo(x+64,-8);
   p.lineTo(x+64-(j===11?116:0),264);p.lineTo(x-(j===11?116:0),264);p.fill();
  }
  for(let k=0;k<4900;k++){
   p.fillStyle=k%3?'#99957877':'#37332488';
   p.fillRect(r()*256,r()*256,r()*4,r()*2.5);
  }
  const shade=p.createLinearGradient(0,0,0,256);
  shade.addColorStop(0,'#f8e8c433');shade.addColorStop(.56,'#50483608');shade.addColorStop(1,'#23281bbb');
  p.fillStyle=shade;p.fillRect(-5,-5,266,266);
 });
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return t;
}

// A fixed view round each bend, projected from the actual pole onto an
// equidistant fisheye. Four small bakes share a single texture. The clear
// domes still reflect the scene's environment as the rider passes.
const mirrors=[[78,-1],[138,1],[332,-1],[795,-1]];
function reflectionAtlas(route){
 const c=document.createElement('canvas');c.width=c.height=mobile?512:1024;
 const p=c.getContext('2d'),r=seed(3490);
 if(mobile)p.scale(.5,.5);
 function shape(points,colour){
  p.fillStyle=colour;p.beginPath();
  for(const pt of points)p.lineTo(...pt);
  p.closePath();p.fill();
 }
 function dot(x,y,r,col){
  p.fillStyle=col;p.beginPath();p.arc(x,y,r,0,TAU);p.fill();
 }
 for(let index=0;index<4;index++){
  const [s,side]=mirrors[index];
  p.save();p.translate(512*(index%2),512*floor(index/2));
  p.beginPath();p.rect(0,0,512,512);p.clip();
  const sky=p.createLinearGradient(0,0,0,230);
  sky.addColorStop(0,'#7ca0c9');sky.addColorStop(1,'#e3eef1');
  p.fillStyle=sky;p.fillRect(0,0,512,512);
  for(let n=0;n<3;n++){
   const ridge=[[0,514]];
   for(let x=0;x<=516;x+=4)
    ridge.push([x,114+n*38+(14+n*3)*sin(x*.016+n*.72+s)+9*sin(x*.043+n)+r()*6]);
   shape([...ridge,[516,514]],['#89a0a1','#566e60','#3a5039'][n]);
  }
  for(let i=0;i<100;i++){
   const a=r()*512,x=a<256?a*.65:a*.59+210,y=77+130*r()+.29*(255-abs(x-256));
   const leaves=['#344c2d','#5c733e','#73924d','#7c8b44','#879d5e'];
   dot(x,y,28,'#344026');
   for(let k=0;k<26;k++)dot(x+r()*65-32,y+r()*35-27,2+9*r(),leaves[floor(r()*5)]);
  }
  const eye=route.at(s,side*5.09,2.49);
  const dir=route.at(s+9).sub(eye).setY(0).normalize();
  const lateral=dir.clone().cross(UP);
  const point=(d,x,h=.015)=>{
   const v=route.at(s+d,x,h).sub(eye);
   const u=-v.dot(lateral),y=-v.y,q=Math.hypot(u,y);
   const k=185*Math.atan2(q,v.dot(dir))/max(.01,q);
   return [256+u*k,196+y*k];
  };
  for(let j=99;j>=-2;j--){
   const path=(x,X,colour,h=.015)=>shape([point(j,x,h),point(j,X,h),point(j+1,X,h),point(j+1,x,h)],colour);
   path(-5.5,5.5,'#857e6a');path(-4.65,4.65,'#575956');
   for(const q of [-1,1]){
    path(q*.065,q*.193,'#d2ac47');path(q*3.44,q*3.6,'#d1d2c3');
    if(j%4!==0)continue;
    shape([point(j,4.85),point(j+4,4.85),point(j+4,4.85,.34),point(j,4.85,.34)],'#8d8e72');
    if(s===332&&j>8)shape([point(j,q*5.7,.28),point(j+4,q*5.7,.28),point(j+4,q*5.7,1.15),point(j,q*5.7,1.15)],'#ae3d22');
   }
  }
  const edge=p.createRadialGradient(256,256,134,256,256,256);
  edge.addColorStop(0,'#d3e8ee07');edge.addColorStop(.81,'#30536f39');
  edge.addColorStop(.976,'#eff9ff76');edge.addColorStop(1,'#354a5ac2');
  p.fillStyle=edge;p.fillRect(0,0,512,512);p.restore();
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;
 return t;
}

export function roadside(scene,route,U){
 const group=new T.Group();group.name='馬槽橋 · 路側設施';
 const liveMirrors=!!globalThis.document?.documentElement?.hasAttribute('data-helmet-trial');
 if(liveMirrors&&!routeMirrorsEnabled())trafficMirrors.length=0;
 const r=seed(9117),grit=aggregate();
 const materials=[
  {map:grit,bumpMap:grit,bumpScale:.007,roughness:.95},
  {metalness:.28,roughness:.55},
  {map:markings(),roughness:.59},
  {roughness:.81},
  {map:liveMirrors?null:reflectionAtlas(route),roughness:.16,metalness:.22,envMapIntensity:.39},
 ].map(opts=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...opts}));
 const STONE=0,METAL=1,PRINT=2,MATTE=3,MIRROR=4,WHITE=0xffffff;
 let striping=PRINT;
 if(globalThis.document?.documentElement?.hasAttribute('data-helmet-trial')&&U?.grit){
  const origin=route.at(468);
  mineralFinish(materials[STONE],U,origin,1);
  // The black/yellow face shares its atlas with road signs, but it is
  // painted on porous concrete. Leave the reflective signs untouched.
  striping=materials.push(materials[PRINT].clone())-1;
  mineralFinish(materials[striping],U,origin,3);
 }
 const batches=new Map(),colours=new Map();
 let batch;
 function select(s,kind){
  const key=floor((s+120)/105)*8+kind;
  if(!batches.has(key))batches.set(key,{kind,p:[],c:[],uv:[],i:[]});
  batch=batches.get(key);
 }
 function vertex(a,col,u,v){
  if(!colours.has(col))colours.set(col,new T.Color(col));
  const k=colours.get(col);
  batch.p.push(a.x,a.y,a.z);batch.c.push(k.r,k.g,k.b);batch.uv.push(u,v);
 }
 function quad(a,b,c,d,col,u=0,v=0,U=1,H=1,top=col){
  const j=batch.p.length/3;
  vertex(a,col,u,v);vertex(b,col,U,v);vertex(c,top,U,H);vertex(d,top,u,H);
  batch.i.push(j,j+1,j+2,j,j+2,j+3);
 }
 function stamp(a,b,c,d,n,tint=WHITE){
  const u=(n%4)/4,v=.75-floor(n/4)/4,t=5/1024;
  quad(a,b,c,d,tint,u+t,v+t,u+.25-t,v+.25-t);
 }
 // Local X points right in the view of an approaching rider, local Z
 // faces that rider. Keep pole axes plumb, even on a banked section.
 function local(s,offset,heading=1,yaw=0,lift=0){
  const base=route.at(s,offset,lift);
  const X=route.at(s,1).sub(route.at(s)).setY(0).normalize().multiplyScalar(heading);
  X.applyAxisAngle(UP,yaw);
  const Z=X.clone().cross(UP);
  return (x,y,z=0)=>base.clone().addScaledVector(X,x).addScaledVector(Z,z).addScaledVector(UP,y);
 }
 function box(P,x,y,z,w,h,d,col){
  const a=P(x-w/2,y-h/2,z+d/2),b=P(x+w/2,y-h/2,z+d/2);
  const c=P(x+w/2,y+h/2,z+d/2),e=P(x-w/2,y+h/2,z+d/2);
  const A=P(x-w/2,y-h/2,z-d/2),B=P(x+w/2,y-h/2,z-d/2);
  const C=P(x+w/2,y+h/2,z-d/2),E=P(x-w/2,y+h/2,z-d/2);
  quad(a,b,c,e,col,0,0,w/2,h/2);quad(B,A,E,C,col,0,0,w/2,h/2);
  quad(b,B,C,c,col,0,0,d/2,h/2);quad(A,a,e,E,col,0,0,d/2,h/2);
  quad(e,c,C,E,col,0,0,w/2,d/2);quad(b,a,A,B,col,0,0,w/2,d/2);
 }
 // Sweeps are indexed to keep smooth radial shading on the rolled poles.
 function sweep(P,points,col,n=9,striped=false){
  const start=batch.p.length/3;
  points.forEach(([x,y,z,radius],k)=>{
   const a=points[max(0,k-1)],b=points[min(k+1,points.length-1)];
   const tilt=Math.atan2(b[0]-a[0],b[1]-a[1]);
   for(let j=0;j<=n;j++){
    const f=j/n,dx=radius*cos(TAU*f),dz=radius*sin(TAU*f);
    const Q=P(x+dx*cos(tilt),y-dx*sin(tilt),z+dz);
    vertex(Q,col,striped?.505+.24*f:f,striped?.755+.24*k:y);
    if(j<n&&k){
     const i=start+k*(n+1)+j,q=i-n-1;
     batch.i.push(q,i,i+1,q,i+1,q+1);
    }
   }
  });
 }
 function post(P,x,y,z,h,radius,col,n=8,R=radius){
  sweep(P,[[x,y,z,radius],[x,y+h,z,R]],col,n);
 }
 // Profile points [edge distance, height, outgoing surface colour,
 // optional upper colour]. Missing colours deliberately leave an open face.
 function run(a,b,side,profile,step=1.4,kind=STONE){
  const count=ceil((b-a)/step);
  let last;
  for(let j=0;j<=count;j++){
   const s=mix(a,b,j/count), previous=mix(a,b,(j-1)/count);
   const path=typeof profile==='function'?profile(s):profile;
   const row=path.map(([x,y])=>route.at(s,x*side,y));
   if(last){
    select(s,kind);
    let v=0;
    for(let i=0;i<row.length-1;i++){
     const [, ,base,top]=path[i],V=v+row[i].distanceTo(row[i+1])*.49;
     if(base!=null)quad(last[i],row[i],row[i+1],last[i+1],base,previous*.49,v,s*.49,V,top);
     v=V;
    }
   }
   last=row;
  }
 }

 function disc(P,x,y,z,radius,col,n=12){
  const j=batch.p.length/3;
  vertex(P(x,y,z),col,.5,.5);
  for(let i=0;i<n;i++){
   const a=TAU*i/n,u=cos(a),v=sin(a);
   vertex(P(x+radius*u,y+radius*v,z),col,.5+.5*u,.5+.5*v);
   batch.i.push(j,j+1+i,j+1+((i+1)%n));
  }
 }
 function wire(points,radius,col,n=5){
  const start=batch.p.length/3;
  let axis;
  for(let k=0;k<points.length;k++){
   const t=points[min(k+1,points.length-1)].clone().sub(points[max(0,k-1)]).normalize();
   if(!axis)axis=abs(t.y)>.93?new V(1,0,0):UP.clone();
   const v=t.clone().cross(axis).normalize();
   axis=v.clone().cross(t);
   for(let j=0;j<n;j++){
    const a=TAU*j/n;
    vertex(points[k].clone().addScaledVector(axis,radius*cos(a)).addScaledVector(v,radius*sin(a)),col,j/n,k);
    if(k){
     const i=start+k*n+j,l=start+k*n+(j+1)%n;
     batch.i.push(i-n,l-n,l,i-n,l,i);
    }
   }
  }
 }
 function foot(s,P,h=.11){
  select(s,STONE);
  box(P,0,h*.5-.09,0,.38,h+.18,.38,0x9d998b);
  select(s,METAL);
  box(P,0,h+.012,0,.275,.024,.275,0x5a5a51);
  for(const x of [-.105,.105])for(const z of [-.105,.105])
   post(P,x,h+.023,z,.038,.017,0x9a9182,6);
 }
 function sign(s,side,right=false,triangle=false){
  const x=side*(triangle?5.18:5.08);
  const X=route.at(s,1).sub(route.at(s)).normalize(),Z=X.clone().cross(UP);
  const sight=route.at(s-14,1.75).sub(route.at(s,x));
  const P=local(s,x,1,Math.atan2(sight.dot(X),sight.dot(Z)));
  const H=triangle?2.23:1.73,w=triangle?.92:.68,h=triangle?.798:.69;
  foot(s,P);
  select(s,METAL);
  post(P,0,.12,0,H+.11,.034,0x797c76);
  select(s,PRINT);
  sweep(P,[[0,.14,0,.0355],[0,H-.36,0,.0355]],0xf2e9cd,10,true);
  select(s,METAL);
  for(const d of [-.19,.14]){
   box(P,0,H+d,.052,w*(triangle?(d>0?.24:.58):.81),.034,.028,0x646865);
   box(P,0,H+d,-.022,.11,.031,.046,0x949897);
  }
  const face=(z)=>[P(-w/2,H-h/2,z),P(w/2,H-h/2,z),...(triangle?
   [P(0,H+h/2,z)]:[P(w/2,H+h/2,z),P(-w/2,H+h/2,z)])];
  const back=face(.066),front=face(.084);
  for(let i=0;i<back.length;i++){
   const j=(i+1)%back.length;
   quad(front[i],back[i],back[j],front[j],0x777974);
  }
  if(triangle){
   const j=batch.p.length/3;
   for(const pt of back)vertex(pt,0x848781,0,0);
   batch.i.push(j,j+1,j+2);
   select(s,PRINT);
   const k=batch.p.length/3;
   vertex(front[0],WHITE,.255,.755);vertex(front[1],WHITE,.495,.755);
   vertex(front[2],WHITE,.375,.995);batch.i.push(k,k+1,k+2);
  }else{
   quad(...back,0x989d9d);
   select(s,PRINT);
   if(right)stamp(front[1],front[0],front[3],front[2],0);
   else stamp(...front,0);
  }
  select(s,METAL);
  for(const d of [-.19,.14])disc(P,0,H+d,.085,.009,0x848582,6);
 }
 function lamp(s,side,no){
  const x=s<194?5.31:5.09;
  const P=local(s,side*x),C=local(s,side*x,1,-side*1.36);
  const l=-side,iron=0x71675c, rim=0x665f57;
  foot(s,P,.155);select(s,METAL);
  post(P,0,.18,0,.31,.114,rim,10,.102);
  post(P,0,.46,0,.023,.108,0xa09c90,10);
  const shaft=[[0,.47,0,.091],[0,3,0,.078],[0,7.49,0,.051]];
  for(let j=1;j<=10;j++){
   const a=j*.14;
   shaft.push([l*1.34*(1-cos(a)),7.49+1.34*sin(a),0,.051-.0018*j]);
  }
  shaft.push([l*1.84,8.94,0,.031]);sweep(P,shaft,iron,10);
  // Removable electrical cabinet, lid overhang and two pole clamps.
  for(const y of [1.07,1.33])post(P,0,y,0,.028,.094,0xb6b6a9);
  box(C,0,1.21,.161,.238,.395,.154,0x8a8d86);
  box(C,0,1.212,.24,.224,.352,.014,0xb3b8b0);
  box(C,0,1.413,.16,.26,.031,.2,0x747b73);
  box(C,.084,1.226,.255,.018,.063,.016,0x62685f);
  for(let i=0;i<4;i++)box(C,-.03,1.08+i*.017,.249,.107,.006,.006,0x565952);
  wire([C(.04,1.014,.184),C(.04,.954,.176),C(.015,.911,.108),C(0,.907,.079)],.011,0x3d3936);
  box(C,0,2.11,.084,.163,.245,.016,0x757b76);
  select(s,PRINT);
  stamp(C(-.077,1.993,.094),C(.077,1.993,.094),C(.077,2.227,.094),C(-.077,2.227,.094),5+no%6);
  select(s,METAL);
  // Cast LED housing with tapered die-cast shell, seam, cooling ribs and lens.
  const rings=[[1.73,.054,.036],[1.94,.141,.072],[2.34,.142,.059],[2.48,.081,.034],[2.506,.018,.016]];
  let last;
  for(const [x,b,d] of rings){
   const y=8.927+.052*(x-1.73);
   const a=[[-b,0],[-.7*b,d],[.71*b,d],[b,0],[b,-.023],[-b,-.023],[-b,0]].map(([z,h])=>P(x*l,y+h,z));
   if(last)for(let i=0;i<a.length-1;i++)quad(last[i],last[i+1],a[i+1],a[i],i===3||i===5?0x53595a:0x9d9d94);
   last=a;
  }
  for(let k=0;k<6;k++)box(P,l*(1.944+.026*k),9.019,0,.012,.026,.166,0x696e6e);
  box(P,l*2.239,8.924,0,.324,.024,.215,0x484f50);
  box(P,l*2.239,8.909,0,.299,.017,.192,0xd9dfdb);
 }

 // Separate precast sections rather than one long ribbon. The top bevel
 // and underside follow the actual local grade at both ends.
 function block(s,x,len,w,height,col,paint=0,jersey=false){
  const side=Math.sign(x),edge=abs(x)-w*.5;
  const h=height;
  const points=jersey?
   [[0,-.27],[0,.17],[.114,.42],[.123,h-.03],[.15,h],[w-.15,h],
    [w-.123,h-.03],[w-.114,.42],[w,.17],[w,-.27]]:
   [[0,-.32],[0,.045],[.024,h-.028],[.048,h],[w-.047,h],[w-.024,h-.026],[w,-.32]];
  const row=t=>points.map(([a,b])=>route.at(t,side*(edge+a),b));
  const L=row(s-len*.5),R=row(s+len*.5);
  const cap=paint?0xb1ab98:0x9d9c84;
  select(s,STONE);
  for(const arr of [L,R]){
   const j=batch.p.length/3;
   arr.forEach((v,i)=>vertex(v,col,...points[i]));
   for(let i=2;i<arr.length;i++)batch.i.push(j,j+i-1,j+i);
  }
  for(let i=1;i<points.length;i++){
   const [a,u]=points[i-1],[b,v]=points[i];
   if(paint&&(i===2||jersey&&i===3)){
    select(s,striping);
    const y0=jersey?.17:.045,ty=y=>.75-.25*floor(paint/4)+.005+.24*(y-y0)/(h-.03-y0);
    const t=(paint%4)*.25+.005;
    quad(L[i-1],R[i-1],R[i],L[i],0xe9dfce,t,ty(u),t+.24,ty(v));
    select(s,STONE);
   }else{
    const q=u>=h-.03&&v>=h-.03?cap:col;
    quad(L[i-1],R[i-1],R[i],L[i],i===1?0x3c402c:q,s*.53,a+u,(s+len)*.53,b+v,q);
   }
  }
 }

 // Brick-capped curb by the grass verge before the bridge.
 function curb(a,b){
  run(a,b,-1,[[4.672,-.26,0x4a483c,0x989584],[4.672,.119,0x796256],[4.679,.135,0x97786a],
   [4.688,.151,0xb18f79],[4.938,.151,0x867761],[4.952,.136,0x6d6e56],[4.952,-.28]],.68);
  select(a,MATTE);
  const colours=[0x69584b,0x635449,0x756452,0x75695b];
  for(let s=a+.38;s<b-.01;s+=.41){
   select(s,MATTE);
   const P=(x,z,y)=>route.at(s+z,-x,y);
   const col=colours[floor(r()*4)];
   quad(P(4.678,-.006,.138),P(4.678,.006,.138),P(4.687,.006,.153),P(4.687,-.006,.153),col);
   quad(P(4.687,-.006,.153),P(4.687,.006,.153),P(4.941,.006,.153),P(4.941,-.006,.153),col);
  }
 }
 // Rainwater drain, gratings and weathered spillway at the foot of the cut.
 function drainage(a,b,x,wall=true){
  run(a,b,1,[
   [4.65,-.23,0x3c3a33],[4.65,.007,0x939082,0xb7b2a0],[4.79,.011,0x989489],
   [x-.04,.03,0x696c58],[x,.038,0x656558],[x+.04,.017,0x484938,0x27281e],
   [x+.37,.017,0x636452],[x+.399,.056,0x85836c],[x+.596,.066,0x555746],[x+.6,-.27]
  ],1.08);
  for(let s=a+.89;s<b-.65;s+=14.6+r()*1.25){
   select(s,PRINT);
   const q=(d,t)=>route.at(s+t,x+d,.045+d*.044);
   stamp(q(-.026,-.357),q(.418,-.357),q(.418,.357),q(-.026,.357),4);
   select(s,METAL);
   for(const d of [0,.39]){
    const P=local(s,x+d);
    box(P,0,.033+d*.044,0,.041,.031,.723,0x666255);
   }
  }
  if(!wall)return;
  const X=x+.508;
  const h=s=>.345+.059*sin(.179*s)+.044*cos(s*.127);
  run(a,b,1,s=>[
   [X,-.21,0x3b3e32],[X,.105,0x4e5741,0x979880],[X+.029,h(s)-.024,0xaaa792],
   [X+.058,h(s),0x969374,0x6d7450],[X+.32,h(s),0x60624e],[X+.32,-.36]
  ],1.17);
  for(let s=a+3;s<b-.16;s+=4.56){
   const H=h(s);
   select(s,MATTE);
   const p=(k,y)=>route.at(s+k,X-.009+.026*y/H,y);
   quad(p(-.008,.06),p(.008,.06),p(.008,H-.014),p(-.008,H-.014),0x39402d);
   if(r()<.57)weep(s-1,X+.006,.143,0x6f725f);
  }
 }
 function weep(s,x,y,col){
  const P=local(s,x,1,-PI/2,y);
  select(s,MATTE);
  disc(P,0,0,.028,.073,0x3c4235,10);
  disc(P,0,0,.032,.053,col,10);
  disc(P,0,0,.034,.036,0x1d211c,10);
  quad(P(-.035,-.035,.03),P(.037,-.035,.03),P(.022,-.157,.03),P(-.017,-.154,.03),0x3b4235,0,0,1,1,0x545942);
 }
 function cut(){
  // Dark green staining settles near the horizontal board marks and pipes.
  const H=s=>min(1,(s-204)/9,(296-s)/9)*(3.8+.12*cos(.102*s));
  const pt=(s,y,z=0)=>route.at(s,5.78+y*.658-z,y);
  const tint=[0x525744,0x757c66,0x8b8e7d,0x999c88,0x999781,0x858868,0x757c5f,0x696e53,0x606947];
  for(let s=205;s<295;s++){
   const a=H(s),b=H(s+1);
   select(s,STONE);
   for(let i=0;i<8;i++){
    const u=i/8,v=u+.125;
    quad(pt(s,a*u),pt(s+1,b*u),pt(s+1,b*v),pt(s,a*v),tint[i],
     s*.38,a*u*.49,(s+1)*.38,a*v*.49,tint[i+1]);
   }
   // Project the crown into the hillside, with a return down its far face.
   quad(pt(s,a),pt(s+1,b),pt(s+1,b+.06,-.57),pt(s,a+.06,-.57),0x797d65);
   quad(pt(s,a+.06,-.57),pt(s+1,b+.06,-.57),pt(s+1,-.2,-3.3),pt(s,-.2,-3.3),0x515939);
  }
  for(const s of [205,295]){
   select(s,STONE);
   const h=H(s);
   quad(pt(s,0),pt(s,h),pt(s,h+.06,-.57),pt(s,-.2,-3.3),0x77776a);
  }
  for(let s=205.5;s<295;s+=3.16){
   const a=H(s);
   select(s,MATTE);
   quad(pt(s-.012,0,.013),pt(s+.012,0,.013),pt(s+.012,a,.013),pt(s-.012,a,.013),0x4c5144);
   if(s<208||s>292)continue;
   for(const h of [.62,2.3]){
    const t=s+1.5;
    if(H(t)<h+.16)continue;
    const P=local(t,5.78+.658*h,1,-PI/2,h);
    wire([P(0,0,-.14),P(0,0,.097)],.048,0xa5a494,8);
    disc(P,0,0,.098,.048,0xb9b59e,8);disc(P,0,0,.1,.036,0x1c211c,8);
    // Irregular damp trail below each weep, draped over the face itself.
    select(t,STONE);
    const size=.062+r()*.07;
    let L=pt(t-size,h-.02,.015),R=pt(t+size,h-.02,.015);
    for(let i=1;i<=6;i++){
     const v=(h-.02)*(1-i/6),d=t+.06*sin(i*.9);
     const l=pt(d-size*r(),v,.015),q=pt(d+size*r(),v,.015);
     quad(l,q,R,L,0x4e5840,0,0,.13,.28,0x59614e);L=l;R=q;
    }
   }
  }
 }
 function bollard(s){
  const P=local(s,4.776),plastic=0xd55b24;
  select(s,MATTE);
  post(P,0,.009,0,.05,.103,0x663b2c,8,.084);
  post(P,0,.055,0,.055,.084,plastic,8,.047);
  post(P,0,.11,0,.618,.043,plastic,8,.034);
  post(P,0,.721,0,.023,.035,0xc04f1c,8,.005);
  for(let k=0;k<3;k++)post(P,0,.47+k*.091,0,.043,.0395,0xeae8d6);
 }
 function parapet(a,b){
  const n=ceil((b-a)/2.36),ds=(b-a)/n;
  for(let i=0;i<=n;i++){
   const s=a+ds*i;
   block(s,-4.938,.341,.356,.829,0x858779);
   if(i===n)break;
   select(s,STONE);
   for(const y of [.316,.641])wire([route.at(s,-4.938,y),route.at(s+ds,-4.938,y)],.067,0xb2b0a0,8);
  }
 }

 function mirror(s,side,index){
  const h=2.49,n=liveMirrors?64:40,orange=0xec5420;
  const head=liveMirrors?trafficHead(route,s,side,h):null;
  const P=head?.pole??local(s,side*5.24,1,-side*.984);
  foot(s,P);
  select(s,METAL);
  post(P,0,.14,0,2.48,.045,0xc65726,10);
  for(const y of [.14,1.03]){
   select(s,PRINT);
   sweep(P,[[0,y,0,.046],[0,y+.89,0,.046]],WHITE,10,true);
  }
  select(s,METAL);
  for(const y of [2.24,2.43]){
   post(P,0,y,0,.057,.062,0x969584);
   box(P,0,y+.026,.083,.066,.044,.144,0x716d61);
  }
  const F=head?.face??P;
  const at=(j,r,z)=>F(cos(TAU*j/n)*r,h+sin(TAU*j/n)*r,z);
  const shell=[[.001,.105],[.154,.11],[.327,.146],[.419,.196],[.431,.252],[.394,.258],[.387,.238]];
  for(let i=1;i<shell.length;i++)for(let j=0;j<n;j++){
   const a=shell[i-1],b=shell[i];
   quad(at(j,...a),at(j+1,...a),at(j+1,...b),at(j,...b),i===6?0x382d29:i===5?orange:0xc2461d);
  }
  const overhang=liveMirrors?5:3;
  for(let j=-overhang;j<n*.5+overhang;j++){
   const hood=k=>at(k,.427,.33+.092*sin(TAU*k/n));
   quad(at(j,.429,.238),at(j+1,.429,.238),hood(j+1),hood(j),orange);
   if(head){
    const lip=k=>at(k,.420,.333+.092*sin(TAU*k/n));
    quad(hood(j),hood(j+1),lip(j+1),lip(j),0xf17936);
   }
  }
  for(let j=0;j<8;j++){
   const a=TAU*j/8;
   if(head)disc(F,.41*cos(a),h+.41*sin(a),.261,.011,0x4b4138,10);
   disc(F,.41*cos(a),h+.41*sin(a),.263,.008,0xffdea3,6);
  }
  if(head){
   select(s,MATTE);
   for(let j=0;j<n;j++){
    quad(at(j,.395,.259),at(j+1,.395,.259),at(j+1,.385,.254),at(j,.385,.254),0x212424);
    quad(at(j,.385,.254),at(j+1,.385,.254),at(j+1,.385,.239),at(j,.385,.239),0x141817);
   }
   trafficGlass(group,head,s);
   return;
  }
  select(s,MIRROR);
  const a=batch.p.length/3;
  const u=.25+.5*(index%2),v=.75-.5*floor(index/2);
  vertex(P(0,h,.321),WHITE,u,v);
  for(let k=1;k<=6;k++)for(let j=0;j<n;j++){
   const d=k/6,angle=TAU*j/n;
   vertex(at(j,.392*d,.321-.080*d*d),WHITE,u+.246*d*cos(angle),v+.246*d*sin(angle));
   const i=a+1+n*(k-1)+j,b=a+1+n*(k-1)+(j+1)%n;
   if(k===1)batch.i.push(a,i,b);else batch.i.push(i-n,i,b,b,b-n,i-n);
  }
 }
 // The twin support by the turnout carries a pole-mounted distribution
 // transformer. Insulators and cable ends are separate from the canister.
 function transformer(){
  const s=100,P=local(s,-5.85,1,PI*.5);
  const steel=0x7c8079,porcelain=0x544238,copper=0x3b3430;
  const clamp=(x,h)=>post(P,x,h,0,.062,.142,steel,10);
  function insulator(x,y,z){
   post(P,x,y,z,.341,.025,copper);
   for(let i=0;i<4;i++)post(P,x,y+.066+i*.057,z,.04,.069,porcelain,8,.046);
  }
  for(const q of [-1,1]){
   const x=q*1.089;
   select(s,STONE);
   post(P,x,-.4,0,10.94,.184,0xb4b29e,12,.101);
   select(s,PRINT);
   for(const y of [.08,1.09])sweep(P,[[x,y,0,.185-y*.0078],[x,y+1,0,.177-y*.0078]],0xe3d1a6,12,true);
   select(s,METAL);
   for(const y of [5.21,5.53,6.43,8.03,9.66])clamp(x,y);
   for(let i=0;i<7;i++)box(P,x+(i%2===0?.185:-.185),6.64+.39*i,0,.149,.025,.034,steel);
   wire([P(x,7.1,0),P(x*.18,8.07,0)],.023,steel);
   wire([P(x,4.69,0),P(x*.54,5.28,.27)],.024,steel);
   for(const t of [-1,1])wire([P(x,9.032,0),P(x+.505*t,9.81,0)],.017,steel);
  }
  for(const h of [8.052,9.71])box(P,0,h,.056,3.18,.109,.124,steel);
  box(P,0,5.314,.093,2.508,.108,.792,0x595c56);
  box(P,0,5.401,.012,2.19,.057,.754,steel);
  const end=P(2.5,0,-18),base=route.ground(end.x,end.z)-end.y;
  select(s,STONE);
  post(P,2.5,base-.49,-18,10.843,.169,0xaaa894,10,.11);
  select(s,METAL);
  box(P,2.5,base+9.71,-18,3.18,.11,.124,steel);
  for(let j=-1;j<=1;j++){
   const x=j*1.265;
   insulator(x,9.765,.06);
   insulator(x+2.5,base+9.765,-18);
   const X=x*.87;
   insulator(X,8.11,.06);
   wire([P(x,10.081,.06),P(x-.08,9.82,.4),P(x-.16,9.11,.47),P(X,8.44,.062)],.009,copper);
   // Service conductors turn away from the road over the clearing.
   const span=[];
   for(let i=0;i<=14;i++){
    const t=i/14;
    span.push(P(x+2.5*t,10.085-2.31*t*(1-t)+base*t,.06-18.06*t));
   }
   wire(span,.012,0x242625,4);
  }
  for(let i=0;i<2;i++){
   const x=(i-.5)*.842;
   post(P,x,5.431,.046,1.008,.334,steel,16);
   for(const y of [5.445,6.407])post(P,x,y,.046,.062,.36,0x51534d,16);
   post(P,x,6.464,.046,.028,.354,0x94968e,16,.001);
   for(let j=-3;j<=3;j++)box(P,x+j*.066,5.945,.38,.029,.712,.124,0x737970);
   for(const k of [-1,1]){
    const X=x+.175*k;
    insulator(X,6.476,.014);
    wire([P(X,6.792,.014),P(X+.056,6.943,.163),P(X+.151,7.557,.241),P(k*1.1,8.425,.057)],.012,copper);
   }
  }
  box(P,1.089,2.703,.245,.391,.75,.226,0x9b9c90);
  box(P,1.089,2.697,.366,.364,.701,.022,0x777b72);
  for(let i=0;i<3;i++){
   const x=.99+i*.07;
   wire([P(x,2.336,.267),P(x,2.153,.279),P(x,2.064,.195),P(x,1.956,.177),P(x,-.19,.177)],.016,0x353731);
   wire([P(x,3.079,.267),P(x,3.306,.191),P(x,4.59,.198),P(.772,5.198,.196)],.016,0x353731);
  }
 }

 // Gravel deposits, dead-leaf clusters and greens along the sunken verge.
 // Kept shallow enough that the drain grates and shoulder line read clearly.
 function debris(a,b,x){
  const colours=[0x807764,0x69614f,0x9a8d6f,0x4c4538,0x8e7b54,0x72613c,0x525238];
  for(let s=a+1;s<b-1;s+=.79+r()*1.78){
   const d=mix(4.84,x-.17,r());
   select(s,MATTE);
   const n=4+floor(10*r());
   for(let k=0;k<n;k++){
    const o=d+(r()-.5)*.214,t=s+r()*.64;
    const h=mix(.012,.032,(o-4.79)/(x-4.79))+.004;
    const colour=colours[floor(r()*colours.length)],w=.009+r()*.029,L=.016+r()*.055;
    const q=route.at(t,o,h);
    const Y=route.at(t+L,o+.026,h+.003);
    const Z=route.at(t-L,o-.03,h+.001);
    const i=batch.p.length/3;
    vertex(q.clone().addScaledVector(UP,.009),colour,.5,.5);
    vertex(Y,colour,1,.5);vertex(route.at(t,o+w,h),colour,.5,1);
    vertex(Z,colour,0,.5);vertex(route.at(t,o-w,h),colour,.5,0);
    batch.i.push(i,i+1,i+2,i,i+2,i+3,i,i+3,i+4,i,i+4,i+1);
   }
  }
 }

 // South approach. Sidewalk extents are intentionally asymmetric at both
 // bridgeheads. Leave the right-hand turnout at 324–347 m unobstructed.
 function skirt(a,b,side){
  run(a,b,side,[[4.646,-.49,0x444236],[4.646,-.004,0x857c68,0x625f44],
   [4.88,-.028,0x79795a,0x606043],[5.42,-.075,0x58573d],[5.47,-.18]],1);
 }
 skirt(-119,341,-1);
 skirt(-119,194,1);
 for(let s=86.7;s<99;s+=1.443)block(s,-4.993,1.41,.56,.765,0x919181,12,true);
 transformer();
 for(let i=0;i<72;i++)block(111+(i+.5)*83/72,-4.938,83/72-.012,.365,.603,0x878371,11);
 for(let i=0;i<21;i++)block(111+(i+.5)*83/21,5.173,83/21-.018,.402,.459,0x868677);
 for(let s=112;s<194;s+=3){
  bollard(s);
  weep(s+1.33,4.974,.192,0x969588);
 }
 curb(194,341);
 drainage(194,205,5.237);drainage(205,295,5.237,false);drainage(295,324,5.237);
 cut();
 for(let s=297.5;s<323;s+=1.29)block(s,5.836,.937,.351,.208,0x777967);
 debris(194,324,5.237);

 // Jinshan approach, with discontinuous concrete blocks over the drop.
 drainage(589,1119,6.043);
 debris(589,1119,6.043);
 skirt(645,1119,-1);
 const blocks=[0x656c54,0x787c69,0x666c55,0x74795a,0x747966];
 for(let s=645.84;s<964.25;s+=2.7)
  block(s,-4.989,1.295,.496,.436+r()*.035,blocks[floor(r()*blocks.length)]);
 parapet(965,1119);
 sign(9,1);sign(198,-1,true);sign(209,-1,true);
 for(let s=604;s<=695;s+=16)sign(s,1);
 sign(624,1,false,true);
 for(const s of [969,985,1001])sign(s,1);
 mirrors.forEach(([s,k],i)=>mirror(s,k,i));
 [-85,-44,-5,35,80,119,158,195,234,273].forEach((s,i)=>lamp(s,-1,i));
 lamp(312,1,4);
 for(let s=593,i=0;s<1118;s+=36)lamp(s,1,i++);

 for(const {p,c,uv,i,kind} of batches.values()){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(i);g.computeVertexNormals();g.computeBoundingSphere();
  const object=new T.Mesh(g,materials[kind]);
  object.receiveShadow=true;object.castShadow=kind!==MIRROR;
  group.add(object);
 }
 scene.add(group);
 return group;
}
