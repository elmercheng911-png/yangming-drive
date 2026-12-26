// 20 m DTM samples across the saddle at the Dayuling junction. The abutment
// makes room for the game gauge where the raw height field cannot model rock
// above a road. Outside the tunnel footprint, overlap the unmodified DTM.
import * as T from '../vendor/three.module.min.js';
import {conifer} from '../ride/avenue.js';
import {scrub,materials} from '../ride/forest-plants.js';
import {saddle} from './passSaddle.js';
import {tween} from './passWorks.js';
export const fork='is-dayuling_0_1',west='is-cross8_2632_4237',east='is-cross8_4237_4591',climb='is-hehuan_0_14';
export const summitSection=sec=>sec.road.id===fork||(sec.road.id===west&&sec.last>4973);
export const otherBore={start:4973,end:5006,name:'合歡山隧道',kind:'bore',id:221162015};
const {abs,hypot,sin,cos,PI,min,max}=Math;
export function saddleRoof(G,a,b,i,crowns){
 const {off,h}=saddle;
 const id=i-otherBore.start,back=otherBore.end-otherBore.start;
 function rim(q,j,k){
  const u=off[k],dist=min(j,back-j);
  const cover=abs(u)<=8?max(8.18-(u*.136)**2,7):5.4;
  const pad=min(1,max(0,(24-abs(u))/8)),rise=h[j][k];
  const y=max(cover*pad-3*(1-pad),rise-.28);
  return q.pt(u,y)
 }
 for(let k=0;k<off.length-1;k++){
  const c=Math.abs(off[k])<=8&&Math.min(id,back-id)<3?0x66675b:0x4c603f;
  const A=rim(a,id,k),B=rim(b,id+1,k),C=rim(b,id+1,k+1),D=rim(a,id,k+1);
  G.quad(4,A,B,C,D,c,a.m,off[k],b.m,off[k+1]);
  const H=saddle.chm[id][k],seed=id*17+k;
  if(H===255||H<2||k<2||k>11)continue;
  function point(u,v){
   return u>=v?A.map((p,i)=>p*(1-u)+(u-v)*B[i]+v*C[i]):A.map((p,i)=>p*(1-v)+(v-u)*D[i]+u*C[i])
  }
  if(H>=5&&sin(seed*77.78)<.42)crowns.push([point(.45+.24*sin(seed*13.3),.46+.19*cos(seed*7)),H,seed]);
  for(let j=0;j<4;j++)crowns.push([point(.50+.47*sin(seed*13.1+j),.50+.48*cos(seed*7.3-j*1.7)),0,seed*4+j])
 }
 for(const [k,d]of [[0,-1],[off.length-1,1]])G.quad(4,rim(a,id,k),rim(b,id+1,k),b.pt(d*43,-2),a.pt(d*43,-2),0x595d48,a.m,9,b.m,-2);
 if(i!==otherBore.start&&i!==otherBore.end-1)return;
 const p=i===otherBore.start?a:b,n=i===otherBore.start?0:back;
 // Close the front around the portal. Each shell vertex and the jamb are
 // outside the driveable gauge. The rim intersects the neighbouring slope.
 const top=x=>{
  let k=1;while(k<off.length-1&&off[k]<x)k++;
  const t=(x-off[k-1])/(off[k]-off[k-1]);
  return rim(p,n,k-1).map((q,j)=>q+t*(rim(p,n,k)[j]-q))
 };
 const arc=j=>p.pt((p.w+1.63)*cos(j*PI/24),2.58+4.68*sin(j*PI/24));
 const edge=j=>(p.w+1.63)*cos(j*PI/24);
 for(let j=0;j<24;j++){
  G.quad(0,arc(j),arc(j+1),top(edge(j+1)),top(edge(j)),0x99998b,edge(j),1,edge(j+1),2)
 }
 for(const d of [-1,1]){
  const face=tween(a,b,p.m+(n?.09:-.09));
  const start=d*(p.w+1.63);
  G.quad(0,p.pt(start,-1.7),p.pt(start,2.58),p.pt(d*(p.w+1.5),2.58),p.pt(d*(p.w+1.5),-1.7),0x959487);
  let prev=start;
  for(const u of [8,12,16,22,30,40]){
   G.quad(u<12?0:4,p.pt(prev,-1.7),p.pt(u*d,-1.7),top(u*d),top(prev),u<12?0xa2a294:0x686b54,prev,-1.7,u*d,8);
   prev=u*d
  }
  G.box(0,face,p,d*(p.w+1.38),-1,d*(p.w+2.06),3.52,0x929285)
 }
}
// Wayfinding for the playable left turn. Only the destinations and their
// relative directions are asserted. Pole location and lettering are estimated.
export function dayulingDirections(node,G,a,b){
 const p=tween(a,b,11.8),q=tween(a,b,11.97),d=-5.46;
 G.box(1,p,q,d-.096,-1.46,d+.096,4.13,0x9c9e9a);
 G.box(0,tween(a,b,11.60),tween(a,b,12.19),d-.31,-1.64,d+.31,.25,0x888477);
 G.box(1,tween(a,b,11.64),p,d-1.696,2.13,d+1.696,4.06,0x5d6563);
 if(typeof document==='undefined')return;
 const cv=document.createElement('canvas');cv.width=768;cv.height=436;
 const ctx=cv.getContext('2d');
 ctx.fillStyle='#165744';ctx.fillRect(0,0,768,436);
 ctx.strokeStyle='#e9efe1';ctx.lineWidth=7;ctx.strokeRect(7,7,754,422);
 ctx.fillStyle='#f5f3de';ctx.fillRect(18,207,732,5);
 for(const [j,main,english,number,angle]of [[0,'梨 山','Lishan','8',0],[1,'武 嶺','Wuling','14甲',-PI/2]]){
  ctx.save();ctx.translate(0,j*209);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#eeeedd';
  ctx.font='bold 91px sans-serif';ctx.fillText(main,385,78);
  ctx.font='bold 44px sans-serif';ctx.fillText(english,385,162);
  ctx.fillStyle='#114891';ctx.beginPath();ctx.roundRect(560,56,151,110,31);ctx.fill();ctx.stroke();
  ctx.fillStyle='#f6f6e2';ctx.font='bold 59px sans-serif';ctx.fillText(number,635,116);
  ctx.translate(122,110);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(-12,61);ctx.lineTo(-12,-8);ctx.lineTo(-48,-8);ctx.lineTo(0,-67);ctx.lineTo(48,-8);ctx.lineTo(12,-8);ctx.lineTo(12,61);ctx.fill();ctx.restore()
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const plate=new T.Mesh(new T.PlaneGeometry(3.36,1.91),new T.MeshStandardMaterial({map,roughness:.58,emissiveMap:map,emissive:0x444444}));
 plate.userData.localSign=true;plate.name='大禹嶺 · 武嶺左轉';
 const c=tween(a,b,12.02),to=tween(a,b,14.47);
 plate.position.set(...c.pt(d,3.10));plate.lookAt(...to.pt(d,3.10));node.add(plate)
}

let cache;
export function decorateRidge(node,crowns,U){
 if(!crowns.length||typeof document==='undefined')return;
 if(!cache){
  const mat=materials();
  mat.viewer.value.set(-41510,100906);mat.reach.value=1420;
  if(U?.clockT)mat.time=U.clockT;
  if(U?.wet)mat.wet=U.wet;
  cache={mat,shapes:[scrub(18),conifer(false),conifer(true)]}
 }
 const {mat,shapes}=cache,o=new T.Object3D();
 for(let i=0;i<3;i++){
  const batch=crowns.filter(([,h])=>(h===0?0:h<10?1:2)===i);
  if(!batch.length)continue;
  shapes[i].forEach((geo,n)=>{
   const tree=new T.InstancedMesh(geo,n?mat.wood:i?mat.leaf:mat.shrub,batch.length);
   tree.name='大禹嶺 · 林冠';tree.userData.saddle=true;
   if(!n)tree.customDepthMaterial=mat.depth;
   batch.forEach(([[x,y,z],h,seed],j)=>{
    o.position.set(x,y-(h?.51:.22),z);
    o.rotation.y=3.27*seed;
    const height=h?min(h,16)/(i===1?6.4:10.5):1.29+.39*cos(seed),width=height*(.95+.24*sin(seed));
    o.scale.set(width,height,width);o.updateMatrix();tree.setMatrixAt(j,o.matrix);
    if(!n)tree.setColorAt(j,new T.Color(i?0x7d9581:0xb0bc81).multiplyScalar(.87+.22*cos(seed*13.5)))
   });
   tree.castShadow=tree.receiveShadow=true;tree.computeBoundingSphere();node.add(tree)
  })
 }
}
