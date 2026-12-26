import * as T from '../../vendor/three.module.min.js';
import {mobile} from '../../mobile.js';
import {pavement} from './pavement.js';
import {roadline} from './roadline.js';
import {signs} from './signs.js';
import {bores} from './tunnels.js';

const up=new T.Vector3(0,1,0);
export function highway(group,g,U){
 const {road,mouths}=pavement(group,g,U),line=roadline(g);
 const {at,half,bridge,tunnel,end,open}=line;
 // Store identical hardware as spatially binned instances, not a draw call
 // per post. Cells follow the road even across map tile boundaries.
 const cells=new Map(),cube=new T.BoxGeometry(),m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),size=new T.Vector3(),pos=new T.Vector3();
 const painted=new T.MeshStandardMaterial({roughness:.78,metalness:.095});
 function cell(p){
  const key=Math.floor(p.x/232)+':'+Math.floor(p.z/232);
  let c=cells.get(key);
  if(!c){
   const node=new T.Group();group.add(node);
   c={node,center:new T.Vector3((Math.floor(p.x/232)+.5)*232,0,(Math.floor(p.z/232)+.5)*232),boxes:[]};
   cells.set(key,c);
  }
  return c;
 }
 function beam(a,b,width,depth,color){
  v.subVectors(b,a);const length=v.length();if(length<.001)return;
  pos.addVectors(a,b).multiplyScalar(.5);
  const axis=v.normalize(),across=new T.Vector3().crossVectors(axis,up);
  if(across.lengthSq()<.00001)q.setFromUnitVectors(up,axis);
  else{
   across.normalize();
   q.setFromRotationMatrix(m.makeBasis(across,axis,new T.Vector3().crossVectors(across,axis)));
  }
  // Local Y is the length of the beam, X across the road and Z up.
  m.compose(pos,q,size.set(width,length+.008,depth));
  cell(pos).boxes.push([m.clone(),color]);
 }
 function pole(s,d,h,c,w=.082,start=-.23){beam(at(s,d,start),at(s,d,h),w,w,c)}
 function nearby(s,side,pad=0){
  return open(s)||mouths.some(b=>b.side===side&&Math.abs(s-b.s)<b.w+pad);
 }
 const gray=0x91918a,dark=0x4e4b45,silver=0xb9bdb7;
 const delta=mobile?6:4;
 for(let side of [-1,1])for(let s=0;s+delta<end-19;s+=delta){
  const t=s+delta,a=half(s),b=half(t),mid=(s+t)*.5,span=bridge(mid);
  const riverRail=mid>25391&&mid<25414&&side<0;
  if(tunnel(mid)||(!riverRail&&nearby(mid,side,delta*.62))||mid<10)continue;
  const promenade=mid<1920||mid>4025&&mid<6280||side<0&&mid>7400&&mid<13030||side>0&&mid>15000&&mid<16900||side>0&&mid>23788&&mid<25400;
  const shore=mid>23352&&mid<25430;
  const edge=(offset,h)=>at(s,side*(a+offset),h),far=(offset,h)=>at(t,side*(b+offset),h);
  function run(offset,h,width,depth,c){beam(edge(offset,h),far(offset,h),width,depth,c)}
  const extra=promenade?1.78:0;
  if(promenade){
   run(.84,-.07,1.78,.45,0x888983);
   run(.87,.156,1.58,.025,0x696b68);
   run(.065,.128,.156,.224,0xbdbab1);
   if(!mobile&&s%16===0)run(.23,.171,.036,.015,0x777772);
  }else if(mid<25404)run(.13,-.052,.32,.181,0x949491);
  if(span&&side<0){
   beam(at(s,0,-.55),at(t,0,-.55),a*2+.44,.84,0x7f7b76);
   if(s%24===0){
    beam(at(s,0,-1),at(s,0,s>16560&&s<18940?-36:-17),1.6,5.8,0x939089);
    beam(at(s,-a,-1.18),at(s,a,-1.18),2.05,.92,0x9c9a93);
   }
  }
  if(side<0&&mid>2697&&mid<2763)continue;
  if(side<0&&mid>23626&&mid<24179){
   if(s%12===0){
    pole(s,-a-.23,.732,dark,.091);
    pole(s,-a-.23,.82,0xeeb350,.109,.71);
   }
   continue;
  }
  const barrier=span||promenade&&s<1520||shore&&side<0||mid>13500&&mid<23130||mid>2150&&mid<4150||mid>6800&&mid<13700||side>0&&((mid>23971&&mid<24248)||mid>24880&&mid<25400);
  if(!barrier||mid>25445&&!span)continue;
  const foot=extra+.19,pipe=promenade||span;
  const tone=shore&&mid<23626?silver:shore||mid<1180||mid>23300||mid>18675&&mid<18940?dark:pipe?0xd2d2cb:0xbebfb9;
  if(pipe){
   run(foot,1.052,.085,.074,tone);run(foot,.39,.056,.05,tone);
   if(!mobile)run(foot,.713,.052,.043,tone);
   if((mid<700||span)&&!mobile){
    for(let i=0;i<delta;i+=.4)pole(s+i,side*(half(s+i)+foot),1.04,tone,.03,.36);
   }
   pole(s,side*(a+foot),1.094,tone,.093);
  }else{
   run(foot,.645,.094,.26,tone);
   if(!mobile)run(foot-.056,.57,.054,.065,tone);
   pole(s,side*(a+foot+.08),.8,gray,.128);
  }
  if(s%24===0)pole(s,side*(a+foot),pipe?1.15:.899,side<0?0xf9f6e5:0xff9827,.105,pipe?1.066:.806);
 }
 // The through highway continues beyond the two junctions where we turn
 // off. Follow its own alignment and terrain rather than the turning lane.
 for(const b of g.branches){
  if(b.kind!=='trunk'||b.index===0)continue;
  const pts=b.points,river=b.index===g.turns[1].index;
  for(const side of [-1,1]){
   const link=river&&side<0,c=river?dark:gray;
   let prev=link?at(25412,-half(25412)-.19):null;
   for(let i=link?1:3;i<pts.length;i++){
    const a=pts[i-1],d=pts[Math.min(pts.length-1,i+1)];
    const dx=d[0]-a[0],dz=d[2]-a[2],off=side*(.5*b.width+.24)/Math.hypot(dx,dz);
    const x=pts[i][0]-off*dz,z=pts[i][2]+off*dx;
    const p=new T.Vector3(x,g.height(x,z),z);
    const raised=(v,y)=>v.clone().addScaledVector(up,y);
    if(prev){
     const count=Math.max(1,Math.ceil(p.distanceTo(prev)/3.6));
     for(let k=0;k<count;k++){
      const base=prev.clone().lerp(p,k/count);
      beam(raised(base,-.32),raised(base,1.03),.092,.092,c);
     }
     for(const h of [.45,.97])beam(raised(prev,h),raised(p,h),.085,.098,c);
     beam(raised(prev,-.08),raised(p,-.08),.51,.36,gray);
    }
    prev=p;
   }
  }
 }
 // Grid revetment above the Kitakami estuary. A ribbed diagonal toe meets
 // the cycle path; the seawall and armour units are below the left rail.
 for(let s=24256;s<24444;s+=4){
  if(nearby(s,1,5))continue;
  const h=3.9+1.07*Math.sin(s*.027);
  const point=(m,y)=>at(m,half(m)+2.32+y*.63,y);
  for(let y=0;y<h;y+=1.22){
   beam(point(s,y+.44),point(s+4,y+.44),.95,1.34,0x75746f);
   beam(at(s,half(s)+1.79+y*.63,y+.43),at(s+4,half(s+4)+1.79+y*.63,y+.43),.14,.13,0xaaa699);
  }
  for(let d of [0,2])beam(at(s+d,half(s+d)+1.79,.23),at(s+d,half(s+d)+1.79+h*.63,h+.39),.17,.18,0x9f9e96);
 }
 // Rounded four-arm concrete armour in irregular, interlocking rows.
 const arms=new T.CylinderGeometry(.238,.518,1.56,mobile?5:8);
 const cast=new T.MeshStandardMaterial({roughness:.92,metalness:.014});
 const axes=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(a=>new T.Vector3(...a).normalize());
 const pieces=new Map();
 let seed=734690;
 const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let s=24179;s<24802;s+=mobile?2.34:1.69){
  for(let row=0;row<(mobile?1:2);row++){
   const l=s+noise()*.91;
   const p=at(l,-half(l)-18.92-2.04*row-noise()*1.72);
   p.y=g.height(p.x,p.z)+.27+.54*noise();
   const rot=new T.Euler(noise()*3,noise()*6,noise()*3);
   const k=.79+.36*noise(),tone=new T.Color(0xaaa79d).multiplyScalar(.61+.45*noise());
   const owner=cell(p);if(!pieces.has(owner))pieces.set(owner,[]);
   for(const a of axes){
    const axis=a.clone().applyEuler(rot);
    const pose=new T.Matrix4().compose(p.clone().addScaledVector(axis,.419*k),new T.Quaternion().setFromUnitVectors(up,axis),new T.Vector3(k,k,k));
    pieces.get(owner).push([pose,tone]);
   }
  }
 }
 for(const [c,parts] of pieces){
  const mesh=new T.InstancedMesh(arms,cast,parts.length);
  parts.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color)});
  mesh.receiveShadow=true;mesh.castShadow=!mobile;mesh.computeBoundingSphere();c.node.add(mesh);
 }
 // Fill gaps in the narrow flood levee that fall between elevation samples.
 // Keep the ramp up from the crossroads clear of the concrete facing.
 const ridge=[[-357,5964,9.4],[-330,5919,8.65],[-310,5903,8.0],
   [-265,5896,7.63],[-207,5893,6.82],[-133,5853,6.24],[-78,5836,5.9],[-12,5820,1.3]];
 const revet=[],rgb=[];
 for(let i=1;i<ridge.length;i++){
  const b=ridge[i];
  const p=ridge[i-1],count=Math.ceil(Math.hypot(p[0]-b[0],p[1]-b[1])/5);
  function point(k,dy,dz){
   const f=k/count;
   return new T.Vector3(p[0]+(b[0]-p[0])*f,p[2]+(b[2]-p[2])*f+dy,p[1]+(b[1]-p[1])*f+dz);
  }
  for(let k=0;k<count;k++){
   const section=[[-10,-21],[-.19,-3],[0,-3],[0,2],[-10,16]];
   for(let j=1;j<section.length;j++){
    const lo=section[j-1],hi=section[j];
    const l=point(k,...lo),r=point(k+1,...lo),L=point(k,...hi),R=point(k+1,...hi);
    const shade=new T.Color(j===1?0x918f83:0xb2b0a4).multiplyScalar(.93+.065*Math.cos(k*27+i));
    for(const vert of [l,L,r,L,R,r]){revet.push(...vert.toArray());rgb.push(...shade.toArray())}
    if(j===1)beam(l,L,.064,.092,0x736f69);
   }
  }
 }
 const levee=new T.BufferGeometry();
 levee.setAttribute('position',new T.Float32BufferAttribute(revet,3));levee.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 levee.computeVertexNormals();
 const concrete=new T.Mesh(levee,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}));
 concrete.receiveShadow=true;cell(at(27076)).node.add(concrete);
 const kit={at,half,pole,beam,cell,nearby,line};
 signs(group,g,U,kit);
 bores(group,g,U,kit);
 for(const c of cells.values()){
  if(!c.boxes.length)continue;
  const mesh=new T.InstancedMesh(cube,painted,c.boxes.length);
  c.boxes.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))});
  mesh.receiveShadow=true;mesh.castShadow=!mobile;mesh.computeBoundingSphere();c.node.add(mesh);
  c.boxes=null;
 }
 // The lining uses the road polyline, including its grade and bends. Test the
 // chassis against that same corridor, independent of head or chase-camera yaw.
 const boresAt=g.tunnels.map(({start,end})=>{
  const radius=Math.max(...g.widths.slice(start,end+1))*.5+.98;
  const min=g.stations[start],max=g.stations[end],points=[];
  for(let i=start;i<=end;i++)points.push(at(g.stations[i]));
  const bounds=new T.Box3().setFromPoints(points).expandByScalar(radius+3);
  return {points,bounds,start,min,max,radius};
 });
 function enclosure(car,e){
  e.bore=e.sunCover=0;
  for(const {points,bounds,start,min,max,radius} of boresAt){
   if(!bounds.containsPoint(car))continue;
   let range=Infinity,m=0;
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],x=car.x-a.x,z=car.z-a.z,dx=b.x-a.x,dz=b.z-a.z;
    const t=(dx*x+dz*z)/Math.max(.000001,dx*dx+dz*dz);
    const u=T.MathUtils.clamp(t,i===1?-Infinity:0,i===points.length-1?Infinity:1);
    const d=(x-u*dx)**2+(z-u*dz)**2;
    if(d>=range||Math.abs(car.y-a.y-u*(b.y-a.y))>radius)continue;
    range=d;m=T.MathUtils.lerp(g.stations[start+i-1],g.stations[start+i],u);
   }
   if(range>radius*radius)continue;
   const depth=Math.min(m-min,max-m);
   e.sunCover=T.MathUtils.smoothstep(depth,-1.25,0);
   e.bore=T.MathUtils.smoothstep(depth,0,9);
   break;
  }
 }
 function update(cam,e){
  for(const c of cells.values())c.node.visible=(cam.position.x-c.center.x)**2+(cam.position.z-c.center.z)**2<(mobile?420:765)**2;
 }
 return {road,barriers:line.walls,lamps:[],update,enclosure};
}
