// © OpenStreetMap contributors. EPSG:3826, compact local frame at OSM node 5843148271.
// Footprints are derived from the public survey. Finishes and fitting sizes are estimates.
import * as T from '../vendor/three.module.min.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {networkFleet} from '../garage/districtFleet.js';
import {ways} from './summitOutline.js';
const X=-44982.269,Z=105755.344,H=3275,park=ways[153345299].slice(0,-1),terrace=ways[966135031].slice(0,-1),stair=ways[1351047887],out=ways[325390960];
const {min,max,sqrt,abs,hypot,sin,cos,atan2,PI}=Math,clamp=a=>min(1,max(0,a));
function edge(x,z,loop){
 let closest=1e10,inside=0;
 for(let i=0;i<loop.length;i++){
  const a=loop[i],b=loop[(i+1)%loop.length],u=x-a[0],v=z-a[1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp((u*dx+v*dz)/(dx*dx+dz*dz||1));
  closest=min(closest,(u-t*dx)**2+(v-t*dz)**2);
  if((a[1]>z)!=(b[1]>z)&&u<dx*v/dz)inside^=1;
 }
 return inside?-sqrt(closest):sqrt(closest)
}
const path=[...ways[512264680],...out.slice(1)];
function near(x,z){
 let dist=1e12,y=0;
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],u=x-a[0],v=z-a[1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp((u*dx+v*dz)/(dx*dx+dz*dz||1)),d=(u-t*dx)**2+(v-t*dz)**2;
  if(d<dist){dist=d;y=a[2]+(b[2]-a[2])*t}
 }
 return [sqrt(dist),y]
}
function grade(x,z){return .234-.042*x+.002*z}
function lay(g){
 g.parkClear=(x,z)=>{
  x-=X;z-=Z;if(x>102||x< -285||abs(z)>210)return false;
  return edge(x,z,park)<1||edge(x,z,terrace)<1.4||near(x,z)[0]<6.25||(x>2&&x<10&&z>2&&z<14)
 };
 g.apronY=(east,south,y)=>{
  const x=east-X,z=south-Z;
  if(x>100||x< -280||abs(z)>216)return y;
  const [d,v]=near(x,z);
  if(d<15)y=min(y,H+v-.38+max(0,d-6.4)*1.23);
  if(abs(x)<52&&z> -67&&z<27){
   const f=clamp(1-(edge(x,z,park)-2)/5);
   y=min(y,y+(H+grade(x,z)-.33-y)*f);
   if(z>4&&x>0&&x<31)y=min(y,H-.94+max(0,edge(x,z,terrace)-3)*.94)
  }
  return y
 };
}
function create(group,U){
 const holder=new T.Group();holder.name='武嶺・3275 m';holder.position.set(X,H,Z);group.add(holder);
 const deck=3.26;
 const tone=(color,roughness=.86,metalness=.03)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
 const rock=tone(0x736d63),cement=tone(0xa79e90),base=tone(0x40332f),post=tone(0xbf8c80),iron=tone(0x46545b,.44,.57),red=tone(0x9b4330),leaf=tone(0x436558),timber=tone(0x353235),blue=tone(0x668986),yellow=tone(0xc7a566),mark=tone(0xe6e3d1),amber=tone(0xf4bd4b),tarmac=tone(0x56575b),apron=tone(0x88827b);
 for(const m of [rock,cement,base,post,iron,red,timber,tarmac,apron]){
  m.onBeforeCompile=s=>{
   s.uniforms.grainL=U.grit;s.uniforms.waterL=U.wet;
   s.vertexShader='varying vec3 localM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalM=position;');
   s.fragmentShader='varying vec3 localM;uniform sampler2D grainL;uniform float waterL;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 cv=localM.xz+localM.y*vec2(.31,.91);
   float dist=texture2D(grainL,cv*.22).r*.45+texture2D(grainL,cv*2.1).b*.55;
   diffuseColor.rgb*=(.59+dist*.84)*(1.-waterL*.19);`);
  };
 }
 const bins=new Map(),rot=new T.Quaternion(),world=new T.Matrix4(),scale=new T.Vector3(1,1,1);
 function add(m,geo,x=0,y=0,z=0,angle=0){
  const a=bins.get(m)||[];bins.set(m,a);
  if(typeof angle==='number')rot.setFromAxisAngle(new T.Vector3(0,1,0),angle);else rot.copy(angle);
  geo.applyMatrix4(world.compose(new T.Vector3(x,y,z),rot,scale));
  a.push(geo.index?geo.toNonIndexed():geo)
 }
 function box(m,x,y,z,w,h,d,turn=0){add(m,new T.BoxGeometry(w,h,d),x,y,z,turn)}
 function beam(m,a,b,w,h=w,round=false){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.sub(A),l=d.length();A.addScaledVector(d,.5);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  add(m,round?new T.CylinderGeometry(w,w,l,12):new T.BoxGeometry(w,l,h),...A.toArray(),q)
 }
 function face(m,pp){
  const v=new T.BufferGeometry(),xyz=[],tex=[];
  for(const pt of pp){xyz.push(...pt);tex.push(pt[0],pt[2])}
  v.setAttribute('position',new T.Float32BufferAttribute(xyz,3));v.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  v.setIndex(pp.length===3?[0,1,2]:[0,1,2,2,3,0]);v.computeVertexNormals();add(m,v)
 }
 function surface(m,poly,height,thickness=0){
  const at=([x,z])=>[x,height(x,z),z];
  for(const tri of T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(...p)),[]))face(m,tri.map(i=>at(poly[i])));
  if(thickness)for(let i=0;i<poly.length;i++){
   const a=at(poly[i]),b=at(poly[(i+1)%poly.length]);face(m,[a,b,[b[0],b[1]-thickness,b[2]],[a[0],a[1]-thickness,a[2]]])
  }
 }
 // Keep the west-facing pavement visible up to its surveyed bend only.
 const section=(i,d,h=0)=>{
  const a=out[max(0,i-1)],b=out[min(i+1,out.length-1)],[x,z,y]=out[i],u=b[0]-a[0],v=b[1]-a[1],l=hypot(u,v);
  return [x-d*v/l,y+h,z+d*u/l]
 };
 for(let i=1;i<out.length;i++){
  const strip=(mat,a,b,y=0,j=y)=>face(mat,[section(i-1,a,y),section(i,a,y),section(i,b,j),section(i-1,b,j)]);
  strip(tarmac,-3.79,3.79);
  for(const d of [-1,1]){
   strip(rock,3.79*d,3.81*d,0,-1.2);
   strip(mark,d*3.33,d*3.45,.019);
   strip(amber,d*.08,d*.18,.022);
  }
 }
 surface(apron,park,grade,4.2);
 // North parking lot, documented concrete curb on rounded-stone plinth.
 for(let i=0;i<72;i++){
  const x=-32.85+i*.923;if(abs(x+8.7)<3.45||abs(x+27.26)<3.45)continue;
  const z=-5.753+x*.126,top=grade(x,z);
  box(rock,x,top-.545,z,.939,1.08,.33,-.126);
  box(cement,x,top+.118,z,.939,.243,.39,-.126);
  for(let j=0;j<3;j++)for(let k=0;k<4;k++){
   const u=(k-1.5)*.2+.045*sin(i+j+k*2),v=.078+.134*j;
   add((i+j+k)%3?rock:apron,new T.SphereGeometry(.097,6,4).scale(1.24,.78,.68),x+u,top-v,z+.155+.126*u)
  }
 }
 // Grade the verge between lane and parking. Retain the actual two mapped service entries.
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];if(a[0]>41||b[0]<-36)continue;
  function tie([x,z,y],side){
   const from=[x,y-.03,z+side*3.63],to=side<0?[x,grade(x,-6.1+.126*x)-.037,-6.1+.126*x]:[x,y-.19,8.96+(x-9)*.162];
   return [from,to]
  }
  for(const s of [-1,1]){
   if(s>0&&(a[0]>31||b[0]<0))continue;
   const [pa,qa]=tie(a,s),[pb,qb]=tie(b,s);
   face(s<0?apron:cement,[pa,pb,qb,qa])
  }
 }
 const parking=networkFleet(holder),slots=[[-30.7,-31,'fit',0xc3c6c7],[-23,-31,'rav4',0x363e48],[-20.45,-31,'wish',0xb1a99a],[-10.2,-31,'altis',0x7897a0],[1.8,-8.85,'camry',0xc9cece],[14.59,-7.24,'rav4',0x616d76]];
 const slope=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.042,1,-.002).normalize());
 for(const [x,z,type,color]of slots){
  const m=new T.Matrix4().makeRotationFromQuaternion(slope).multiply(new T.Matrix4().makeRotationY(x>0?-.12:Math.PI)).setPosition(x,grade(x,z)+.006,z);
  parking.park(type,m,color,true)
 }
 parking.finish();
 for(const x of [-8.7,-27.26]){
  const [d,y]=near(x,x*.06),u=x===-8.7?-7.8:-24.3;
  face(apron,[[x-2.65,y-.012,x*.06-3.61],[x+2.65,y-.012,x*.06-3.61],[u+2.65,grade(u+2.65,-15)+.02,-15],[u-2.65,grade(u-2.65,-15)+.02,-15]])
 }
 function line(x,z,u,v){beam(mark,[x,grade(x,z)+.014,z],[u,grade(u,v)+.014,v],.078,.025)}
 for(let j=0;j<=11;j++){const x=-32+j*2.57;line(x,-33.9,x,-28.8)}
 for(let j=0;j<=10;j++){const x=-2+j*2.54;line(x,-6.9+x*.123,x+.69,-11.45+x*.123)}
 line(-32,-28.8,-3.73,-28.8);
 for(const x of [-10.5,-25.7]){const z=-11,y=grade(x,z);box(iron,x,y+.5,z,.28,1,.31);box(yellow,x,y+.75,z,.3,.48,.34);box(timber,x,y+.82,z-.18,.18,.09,.03)}
 // The rebuilt terrace stands above the roadway. The previously descending
 // eight-block path is replaced by the mapped, ascending return staircase.
 const blueRail=tone(0x37526b,.57,.27),cap=tone(0x52423c,.59,.18),paver=tone(0xaaa8a0),ash=tone(0x595753);
 const pieces=[rock,apron,ash,tone(0x807769),tone(0x837d74)];
 const stepBase=-.224,stepCount=23,rise=(deck-stepBase)/stepCount;
 // Mineral streaking visible in the side approach. The height field on its own
 // cannot resolve the edge between the projecting footing and the scree.
 const facing=tone(0x827971,.967,.01),gravel=tone(0x8d8879,.99,.002);
 const weather=(m,stony)=>{
  m.customProgramCacheKey=()=>stony?'wuling-scree-2':'wuling-concrete-2';
  m.onBeforeCompile=shader=>{
   shader.uniforms.wulingWet=U.wet;
   shader.vertexShader='varying vec3 wPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwPos=position;');
   shader.fragmentShader=`varying vec3 wPos; uniform float wulingWet;
    float wH(vec2 x){vec3 s=fract(x.xyx*vec3(.1061,.1047,.0973));s+=dot(s,s.zxy+33.73);return fract((s.x+s.y)*s.z);}
    float wN(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wH(a),wH(a+vec2(1.,0.)),f.x),mix(wH(a+vec2(0.,1.)),wH(a+1.),f.x),f.y);}
   `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 q=${stony?'wPos.xz+wPos.y*vec2(.09,.45)':'vec2(wPos.x-.35*wPos.z,wPos.y)'};
    float macro=wN(q*.87)*.47+wN(q*2.7)*.31+wN(q*5.8)*.22;
    float spots=wN(q*19.)*.57+wN(q*38.)*.43;
    float vein=wN(q*vec2(3.2,.3)+macro*.3)*.71+wN(q*vec2(14.,.48))*.29;
    float grit=wN(q*105.);
    ${stony?`
     diffuseColor.rgb*=.32+.47*grit+.76*spots+.37*macro;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.067,.081,.026),.86*smoothstep(.54,.80,macro*.8+spots*.25));
    `:`
     float wet=smoothstep(.54,.9,vein+.21*macro);
     float low=1.-smoothstep(.0,1.05,wPos.y+.20+.063*wPos.x);
     diffuseColor.rgb*=(.6+.26*spots+.33*macro+.33*grit)*(1.-wet*.49-low*.165);
     diffuseColor.rgb+=vec3(.102,.095,.09)*smoothstep(.68,.83,spots*.56+grit*.44);
     float moss=smoothstep(.70,.91,macro*.55+spots*.26+low*.43);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.064,.078,.034),moss*.73);
    `}
    diffuseColor.rgb*=1.-wulingWet*.26;`);
  }
 };
 weather(facing,false);weather(gravel,true);
 surface(facing,terrace,()=>deck-.033,10.7);
 surface(cement,terrace,()=>deck,.046);
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const align=(a,b,h)=>[a[0],h,a[1]];
 function wall(a,b){
  const len=hypot(b[0]-a[0],b[1]-a[1]),angle=-atan2(b[1]-a[1],b[0]-a[0]);
  // Stone mosaic on both faces, with projecting coping. Use non-overlapping
  // irregular polygon courses rather than repeating equal-length rectangles.
  const at=(u,y,o=0)=>[a[0]+u*cos(angle)+o*sin(angle),deck+y,a[1]-u*sin(angle)+o*cos(angle)];
  box(ash,...at(len/2,.297),len,.595,.343,angle);
  const n=Math.ceil(len/.452);
  for(const side of [-1,1])for(let j=0;j<2;j++)for(let i=0;i<n;i++){
   const corner=(k,r)=>{
    const nx=k===0||k===n?k:k+.233*sin(k*7.4+r*29.48);
    const ny=r===1?.295+.084*cos(k*13.1+2):r*.295;
    return [len*nx/n,ny]
   };
   const corners=[corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1)],st=(i*43+j*61)%5;
   const mid=corners.reduce((p,q)=>[p[0]+q[0]*.25,p[1]+q[1]*.25],[0,0]);
   const tile=corners.map(([u,y])=>at(u*.96+.04*mid[0],y*.95+.05*mid[1],side*(.18+.009*sin(i+7*j))));
   for(let k=0;k<4;k++)face(pieces[st],[tile[k],tile[(k+1)%4],at(...mid,side*(.198+.017*sin(i)))])
  }
  box(paver,...at(len/2,.63),len+.035,.086,.448,angle);
  const bays=Math.ceil(len/1.9);
  for(let j=0;j<=bays;j++){
   const x=j*len/bays;
   box(blueRail,...at(x,.892),.112,.452,.16,angle);box(blueRail,...at(x,.696),.186,.04,.23,angle);
   box(blueRail,...at(x,1.087),.169,.06,.23,angle)
  }
  beam(blueRail,at(0,.875),at(len,.875),.034,.03,true);
  beam(cap,at(0,1.145),at(len,1.145),.068,.08,true);
  for(let k=1;k<Math.ceil(len/2.7);k++){
   const u=k*len/Math.ceil(len/2.7);beam(blueRail,at(u-.045,1.145),at(u+.045,1.145),.071,.08,true)
  }
 }
 const a=terrace[0],b=terrace[4],d=terrace[2],c=terrace[3];
 for(const pair of [[d,c],[c,b],[b,a],[a,lerp(a,terrace[1],.73)],[lerp(terrace[1],d,.36),d]])wall(...pair);
 for(let i=1;i<14;i++)beam(rock,align(lerp(a,b,i/14),0,deck+.004),align(lerp(d,c,i/14),0,deck+.004),.015,.015);
 for(let i=1;i<6;i++)beam(rock,align(lerp(a,d,i/6),0,deck+.004),align(lerp(b,c,i/6),0,deck+.004),.015,.015);
 // Continuous battered retaining face and lower footing. The toe follows
 // the original road profile, in its verge, clear of the actual asphalt.
 for(let i=0;i<19;i++){
  const p=(t,h)=>{
   const [x,z]=lerp(a,b,t),[dist,Y]=near(x,z);
   if(h===1)return [x,deck+.006,z-.03];
   if(h===0)return [x,Y-.42,z-1.12];
   return [x,Y-3.5,z-1.12]
  };
  const s=i/19,t=(i+1)/19;
  face(facing,[p(s,0),p(t,0),p(t,1),p(s,1)]);
  face(ash,[p(s,-1),p(t,-1),p(t,0),p(s,0)]);
  if(i%4===0)beam(ash,p(s,0),p(s,1),.014,.014)
 }
 function flight(A,B,n,start){
  const dx=B[0]-A[0],dz=B[1]-A[1],L=hypot(dx,dz),u=dx/L,v=dz/L,turn=-atan2(dz,dx);
  const ft=(k,w,off)=>[A[0]+k*dx/n-v*w,stepBase+rise*(k+start)+off,A[1]+k*dz/n+u*w];
  for(let i=0;i<n;i++){
   const h=.41+(i+start)*rise;
   box(paver,...ft(i+.5,0,.5*rise-h/2),L/n+.009,h,1.883,turn);
   box(rock,...ft(i+.06,0,.94*rise),.045,.021,1.853,turn);
   for(const side of [-1,1]){
    box(cement,...ft(i+.5,side*.953,.5*rise+.027),L/n+.009,.22,.146,turn);
    for(let j=0;j<3;j++){
     const k=i+(j+.5)/3;
     beam(blueRail,ft(k,side*.936,.133),ft(k,side*.936,.888),.012,.012,true)
    }
   }
  }
  for(const side of [-1,1]){
   const p=(k,h)=>ft(k,side*.936,h);
   for(const h of [.193,.867,1.078])beam(h>1?cap:blueRail,p(0,h),p(n,h),h>1?.046:.026,.026,true);
   for(let i=0;i<=3;i++)beam(blueRail,p(n*i/3,.1),p(n*i/3,1.089),.047,.05,true)
  }
 }
 const [st0,st1,st2]=stair,turn1=lerp(st1,st0,.192),turn2=lerp(st1,st2,.196);
 flight(st0,turn1,11,0);flight(turn2,st2,12,11);
 const landingY=stepBase+rise*11;
 box(cement,4.665,landingY-1.55,9.337,2.05,3.1,1.95,.15);
 for(const [f,t]of [[[3.54,8.755],[3.75,10.22]],[[3.75,10.22],[4.86,10.47]]]){
  const pt=(u,h)=>[f[0]+(t[0]-f[0])*u,landingY+h,f[1]+(t[1]-f[1])*u];
  for(let j=0;j<=10;j++)beam(blueRail,pt(j/10,0),pt(j/10,1.03),j===0?.045:.014,.014,true);
  beam(cap,pt(0,1.078),pt(1,1.078),.046,.03,true)
 }
 face(paver,[[2.86,-.18,4.43],[5.09,-.3,4.62],[5.02,stepBase,5.39],[2.96,stepBase,5.37]]);
 // Triangular scree banks abutting the stair stringers and the retaining toe.
 // Inferred detail only. Clip all toe vertices against the existing edge.
 function screePatch(u,v,side){
  const x=side?2.99-u*3.11+v*.64:5.08+u*4.95+v*.4;
  const z=side?5.20+6.51*v:5.42+.57*u+v*(3.64-.95*u);
  const y=near(x,z)[1]-.127;
  const ridge=side?1.47-.89*u:.95+.78*sin(u*PI)-.61*u;
  return [x,y+v*ridge+v*(1-v)*.41*sin(48*u+8*v),z]
 }
 for(const side of [0,1]){
  for(let i=0;i<20;i++)for(let k=0;k<11;k++){
   const at=(a,b)=>screePatch((i+a)/20,(k+b)/11,side),p=at(0,0);
   face(gravel,[p,at(0,1),at(1,1)]);face(gravel,[p,at(1,1),at(1,0)]);
   if(k>0&&(i*13+k*5)%7<3){
    const [x,y,z]=at(.5,.5),r=.036+.034*(1+cos(i*13+k*17));
    add((i+k)%3?rock:ash,new T.DodecahedronGeometry(r,0).scale(1.17,.63,.88),x,y-.018,z,.74*k)
   }
  }
  const low=p=>[p[0],p[1]-4.92,p[2]];
  for(const edge of [0,1])for(let k=0;k<11;k++){
   const a=screePatch(edge,k/11,side),b=screePatch(edge,(k+1)/11,side);face(gravel,[a,b,low(b),low(a)])
  }
  for(let i=0;i<20;i++){
   const a=screePatch(i/20,1,side),b=screePatch((i+1)/20,1,side);face(gravel,[a,b,low(b),low(a)])
  }
 }
 // Small local approach strip and edge line, ending at the lower landing.
 for(let i=3;i>0;i--){
  const start=i===1?out[0]:out[i-1],end=out[i];
  const pt=(v,w)=>[v[0],v[2]+.064,v[1]+w];
  for(const [m,q,r] of [[red,3.2,3.31],[blue,3.31,4.09]])face(m,[pt(start,q),pt(end,q),pt(end,r),pt(start,r)])
 }
  // Stone plaque under a short upturned red-tile roof. Local z+ faces the camera.
 const sx=16.8,sz=12.95,ang=PI-.16;
 function local(x,y,z){return [sx+x*cos(ang)+z*sin(ang),deck+y,sz+z*cos(ang)-x*sin(ang)]}
 const block=(m,x,y,z,w,h,d)=>box(m,...local(x,y,z),w,h,d,ang);
 block(base,0,.21,0,2.28,.42,1.16);
 for(let j=0;j<4;j++)block(timber,0,.059+j*.097,.589,2.26,.084,.027);
 block(timber,0,.448,0,2.41,.075,1.26);
 for(let j=-5;j<=5;j++)block(base,0,.493,j*.109,2.4,.023,.103);
 for(const d of [-1,1]){
  beam(post,local(.678*d,.5,0),local(.678*d,1.73,0),.109,.1,true);
  block(leaf,.68*d,1.677,0,.38,.083,.53);block(blue,.96*d,1.755,0,.77,.104,.43);
  for(const k of [-1,1]){
   beam(leaf,local(.728*d,1.54,.116*k),local(1.26*d,1.85,.3*k),.089,.11,true);
   block(iron,.86*d,1.71,.294*k,.34,.077,.074);
  }
 }
 block(rock,0,1.071,0,1.24,1.01,.123);
 const canvas=document.createElement('canvas');canvas.width=1232;canvas.height=1000;
 const ctx=canvas.getContext('2d');let seed=76;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pixels=ctx.createImageData(canvas.width,canvas.height);
 for(let j=0;j<1000;j++)for(let i=0;i<1232;i++){
  const l=4*(j*1232+i),v=i+j*.41+46*cos(i*.017-j*.005)+38*sin(i*.035+j*.023)+7*sin(i*.08+j*.12),u=cos(v*.026)+.41*sin(v*.009)+.12*sin(v*.211)+rng()*.2;
  const shade=201+u*10-41*Math.exp(-u*u*14)-18*cos((v-j*.03)*.011)+22*(rng()-.5);
  pixels.data.set([shade+1,shade+3,shade+6,255],l)
 }
 ctx.putImageData(pixels,0,0);
 for(const y of [0,842]){
  for(let i=0;i<8;i++){
   ctx.fillStyle=['#bb8f30','#263c43','#82b6a9','#406c70','#8eaca7','#31575e','#4c7f75','#cc9e43'][i];
   const x=[0,125,147,225,240,317,335,395][i];
   ctx.beginPath();ctx.moveTo(x+66,y);ctx.lineTo(1232-x-66,y);ctx.lineTo(1232-x,y+78);ctx.lineTo(1232-x-66,y+157);ctx.lineTo(x+66,y+157);ctx.lineTo(x,y+78);ctx.fill()
  }
 }
 ctx.fillStyle='#171b20';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 365px DFKai-SB, KaiTi, PMingLiU, serif';
 ctx.fillText('武',879,404);ctx.fillText('嶺',347,404);
 ctx.font='bold 115px DFKai-SB, PMingLiU, serif';
 Array.from('尺公3275高標').forEach((ch,i)=>ctx.fillText(ch,138+i*138,721));
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const stone=new T.MeshStandardMaterial({map:tex,roughness:.55,metalness:.04});
 add(stone,new T.PlaneGeometry(1.22,1),...local(0,1.075,.063),ang);
 block(timber,0,1.825,0,2.68,.15,.94);
 const roof=(xx,k)=>local(xx,2.105-.299*k+.164*Math.pow(abs(xx)/1.56,2.7),k*.616);
 for(const side of [-1,1]){
  for(let i=-5;i<=5;i++){
   const x=i*.279;
   const q=(u,k)=>{const p=roof(u,k);p[0]+=(side-1)*sin(ang)*k*.616;p[2]+=(side-1)*cos(ang)*k*.616;return p};
   face(red,[q(x-.141,0),q(x+.141,0),q(x+.141,1),q(x-.141,1)]);
   for(let k=0;k<3;k++){
    const a=q(x,k/3),b=q(x,(k+1)/3+.042);
    a[1]+=.031;b[1]+=.031;beam(red,a,b,.092,.05,true);
    if(k===2){
     const h=q(x,1.071);h[1]+=.031;beam(base,b,h,.071,.052,true);
     const j=q(x,1.079);j[1]+=.031;beam(red,h,j,.056,.03,true);
     for(let s=0;s<6;s++){
      const pt=q(x+.035*cos(s*PI/3),1.091);pt[1]+=.031+.035*sin(s*PI/3);
      add(red,new T.SphereGeometry(.014,6,4),...pt)
     }
    }
   }
   beam(leaf,local(x,1.76+abs(x)*.032,0),q(x,.87),.038,.044,true);
  }
 }
 for(let j=-4;j<=4;j++)beam(red,local(j*.17-.087,2.174,0),local(j*.17+.087,2.174,0),.076,.07,true);
 for(const [mat,arrays] of bins){
  const mesh=new T.Mesh(mergeGeometries(arrays,false),mat);
  mesh.receiveShadow=true;mesh.castShadow=mat!==mark&&mat!==tarmac&&mat!==amber;holder.add(mesh);
 }
 return holder
}
export function pass(group,g,U){
 lay(g);let model;
 return (dt,cam)=>{
  const active=hypot(cam.position.x-X,cam.position.z-Z)<1560;
  if(active&&!model)model=create(group,U);
  if(model)model.visible=active;
 }
}
export function viewpoint(game){
 const {cam,car,state}=game;
 let view=0,saved=52;
 const btn=document.createElement('button');btn.id='passView';btn.hidden=true;btn.className='bar';btn.style.cssText='left:50%;top:calc(var(--top) + 60px);transform:translateX(-50%);color:var(--gold);padding:12px 22px;pointer-events:auto;z-index:4';
 document.getElementById('hud').appendChild(btn);
 const can=()=>game.geo.island&&hypot(car.x-X,car.z-Z)<75&&abs(car.speed)<.16&&!state.tour&&!state.loading&&!state.choosing&&!game.house.active;
 const look=(n)=>{
  if(!n){if(view){cam.fov=saved;cam.updateProjectionMatrix();car.group.visible=true}view=0;return true}
  if(!can())return false;
  if(!view)saved=cam.fov;view=n;return true
 };
 const cycle=()=>look((view+1)%4);
 btn.onclick=cycle;
 window.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='KeyF'&&document.querySelector('#panels').hidden&&can())cycle();
  if(['Escape','KeyC','KeyR','KeyP','KeyV'].includes(e.code))look(0)
 });
 if(new URLSearchParams(location.search).get('summit')==='1')look(1);
 function step(){
  if(!can()){btn.hidden=true;look(0);return}
  btn.hidden=false;btn.textContent=['武嶺亭 · 停車觀景　F','合歡山稜線　F','俯看台 14 甲　F','回到車輛　F'][view];
  if(!view)return;
  const eye=[[16.94,4.89,8.42],[21.7,5.41,14.32],[-40,42,-60]][view-1],aim=[[16.8,4.355,12.95],[47.1,.97,84.22],[9,-3,-4]][view-1];
  car.group.visible=false;cam.position.set(X+eye[0],H+eye[1],Z+eye[2]);cam.up.set(0,1,0);cam.lookAt(X+aim[0],H+aim[1],Z+aim[2]);cam.fov=view===1?45:57;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 }
 return {step,look,get active(){return view}}
}
