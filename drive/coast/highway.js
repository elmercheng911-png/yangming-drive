import {gallery} from './coast26.js';
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {pavement} from './tar.js';
import {passKit} from '../taroko/passRoad.js';
import {tarokoWorks} from '../taroko/passWorks.js';
import {bores} from './bore.js';
import {coastalEdges} from './edges.js';
import {measureMouth,markApproaches} from './mouths.js';
const {min,max,hypot,abs,floor}=Math;
export function alignment(g){
 const r=g.route,s=g.stations,w=g.widths,n=r.length-1;
 const index=m=>{let a=0,b=n;while(a+1<b){let j=(a+b)>>1;if(s[j]>m)b=j;else a=j}return a};
 const u=r.map((p,i)=>{let a=r[max(0,i-1)],b=r[min(n,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],length=hypot(dx,dz)||1;return [-dz/length,dx/length]});
 function at(m,d=0,h=0){
  const i=index(m),p=r[i],b=r[i+1],t=(m-s[i])/(s[i+1]-s[i]);
  return new T.Vector3(p[0]+t*(b[0]-p[0])+d*(u[i][0]+t*(u[i+1][0]-u[i][0])),p[1]+t*(b[1]-p[1])+h,p[2]+t*(b[2]-p[2])+d*(u[i][1]+t*(u[i+1][1]-u[i][1])));
 }
 const half=m=>{const i=index(m);return .5*T.MathUtils.lerp(w[i],w[i+1],(m-s[i])/(s[i+1]-s[i]))};
 const bore=new Array(n+1),span=new Array(n+1),holes=new Uint8Array(n+1),town=new Uint8Array(n+1),mouths=new Map();
 const apron=new Uint8Array(n+1);
 for(const b of g.tunnels)bore.fill(b,b.start,b.end);
 for(const b of g.bridges)span.fill(b,b.start,b.end);
 for(const i of g.signals)holes.fill(3,max(0,i-3),min(n,i+4));
 for(const b of g.branches){
  if(g.northMouths){
   const gate=measureMouth(g,b,u[b.index]);
   if(gate){
    mouths.set(b,gate);
    const bit=gate.side<0?1:2;
    for(let j=max(0,b.index-15);j<min(n,b.index+16);j++){
     if(s[j+1]>=gate.m-gate.half&&s[j]<=gate.m+gate.half){
      holes[j]|=bit;
      apron[j]|=bit;
     }
    }
    continue;
   }
  }
  const i=b.index,p=r[i],q=b.points.at(-1),f=(q[0]-p[0])*u[i][0]+(q[2]-p[2])*u[i][1];
  const side=f<0?1:2,spread=b.width>=7?3:2;
  for(let j=max(i-spread,0);j<=min(i+spread,n);j++)holes[j]|=side;
 }
 for(const h of g.lots||[])if(h[2]>3)town.fill(1,max(0,h[5]-5),h[5]+6);
 const walls=[];
 for(let i=0;i<n;i+=2){
  const j=min(i+2,n);
  function wall(d1,d2){const a=at(s[i],d1),b=at(s[j],d2);walls.push([a.x,a.z,b.x,b.z])}
  if(g.divider[i]>2.2&&g.divider[j]>2.2&&holes[i]!==3&&holes[j]!==3)wall(.48,.48);
  for(const d of [-1,1]){
   const bit=d<0?1:2;
   if((apron[i]|apron[i+1])&bit)continue;
   const coastalRail=!g.danda&&!g.taroko&&d<0&&g.mileage[i]>29100&&g.mileage[i]<38200;
   if(coastalRail||bore[i]||span[i]||(!(holes[i]&bit)&&!(holes[j]&bit)&&!town[i]))wall(d*(w[i]*.5+.22),d*(w[j]*.5+.22));
  }
 }
 return {r,s,w,at,half,index,span,bore,holes,town,walls,mouths,apron,end:s[n]};
}
export function highway(group,g,U){
 const {road}=pavement(group,g,U),kit=alignment(g);
 if(kit.mouths.size)markApproaches(g,road,kit.mouths);
 const {s,at}=kit;
 const cell=p=>({node:group});
 const concrete=new T.MeshStandardMaterial({color:0x989794,roughness:.83}),metal=new T.MeshStandardMaterial({color:0x51615e,metalness:.38,roughness:.61});
 const cube=new T.BoxGeometry(),matrices=[],matrix=new T.Matrix4(),dummy=new T.Object3D();
 const beam=(a,b,x,y,color)=>{
  dummy.position.addVectors(a,b).multiplyScalar(.5);dummy.lookAt(b);dummy.scale.set(x,y,a.distanceTo(b)+.012);dummy.updateMatrix();
  matrices.push([dummy.matrix.clone(),color]);
 };
 function panel(m,d,h,w,height,rows){
  const c=document.createElement('canvas');c.width=512;c.height=88;
  const ctx=c.getContext('2d');ctx.fillStyle='#2c4247';ctx.fillRect(0,0,512,88);
  ctx.fillStyle='#f6f5eb';ctx.font='bold 65px sans-serif';ctx.textAlign='center';ctx.fillText([...rows[0]].join('  '),256,66);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(w,height),new T.MeshStandardMaterial({map}));
  board.position.copy(at(m,d,h));board.lookAt(at(m-5,d,h));group.add(board);
 }
 const pass=g.taroko?tarokoWorks(group,g,U):null;
 if(pass)g.passKit=passKit(U);
 if(!pass)bores(group,g,U,{at,cell,beam,panel});
 const open=g.tunnels.find(t=>t.name==='明隧道');
 if(open)gallery(group,kit,s[open.start],s[open.end],beam);
 const structure=new T.InstancedMesh(cube,new T.MeshStandardMaterial({roughness:.79}),matrices.length),tone=new T.Color();
 matrices.forEach(([m,c],i)=>{structure.setMatrixAt(i,m);structure.setColorAt(i,tone.set(c))});
 structure.castShadow=structure.receiveShadow=true;group.add(structure);
 const update=(g.roadside||coastalEdges)(group,g,U,kit),runs=[...g.tunnels,...(g.galleries||[])].map(({start,end,name,openSide})=>{
  const points=[];for(let i=start;i<=end;i++)points.push(at(s[i]));
  return {start,end,name,openSide,points,bounds:new T.Box3().setFromPoints(points).expandByScalar(13)};
 });
 function enclosure(car,e){
  e.bore=e.sunCover=0;
  for(const run of runs){
   if(!run.bounds.containsPoint(car))continue;
   let best=Infinity,progress;
   for(let k=1;k<run.points.length;k++){
    const a=run.points[k-1],b=run.points[k],dx=b.x-a.x,dz=b.z-a.z,x=car.x-a.x,z=car.z-a.z;
    const t=T.MathUtils.clamp((x*dx+z*dz)/(dx*dx+dz*dz),k===1?-4:0,k===run.points.length-1?5:1);
    const d=(x-t*dx)**2+(z-t*dz)**2;
    if(d<best){best=d;progress=T.MathUtils.lerp(s[run.start+k-1],s[run.start+k],t)}
   }
   if(best>120)continue;
   const depth=min(progress-s[run.start],s[run.end]-progress);
   e.bore=T.MathUtils.smoothstep(depth,0,8)*(run.openSide?.48:run.name==='明隧道'?.68:1);
   e.sunCover=T.MathUtils.smoothstep(depth,-1.1,0);
   break;
  }
 }
 return {kit,road,barriers:kit.walls,lamps:[],update:pass?((cam,e)=>{update(cam,e);pass(cam)}):update,enclosure};
}
