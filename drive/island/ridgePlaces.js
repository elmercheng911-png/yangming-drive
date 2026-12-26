// Licensed plan geometry in ridgePlacesWays.js. Facades interpreted from public photos.
// The local axes are east and south, in metres. No reference photograph is rendered.
import * as T from '../vendor/three.module.min.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {footprints as way} from './ridgePlacesWays.js';
const {max,min,abs,hypot,atan2,PI}=Math;
const center={X:-44106,Z:105165,Y:3131.35},pass={X:-43830,Z:102981,Y:2990.45};
const clamp=t=>min(1,max(0,t));
const square=[[-19,-18],[14,-16],[24,-6],[28,8],[18,24.5],[-4,28],[-21,27]];
const deck=[[-25,-25],[25,9],[26.98,20.17],[19.38,14.87],[14.91,21.25],[-28,-6],[-36,-12]];
const upper=(x,z)=>.93+.045*(z-28),lower=(x,z)=>-16.7-.063*z;
const visitor=(x,z)=>-1.77-.019*x+.003*(z-42);
const visitorCourt=[[-42,-5],[-25,-6],[16,5],[22,2],[30.47,3],[29.18,14],[27.7,26],[26.45,34],[24.28,42],[22.38,47],[19,52],[9,55],[-20,35],[-46,13],[-60,-3]];
const visitorFlat=(x,z)=>max(visitor(x,z)-.03,-1.03-.035*z);
// Narrow ramps are joined to the edge of the existing road, never over its crown.
const mainEntry=[[-23,43],[-20.1,56.4],[-10.5,59.54],[.5,62.7],[5.8,55.8],[-14,44]];
const entryY=(x,z)=>visitor(x,z)+clamp((z-44-.31*x)/18.6)*(.686-.013*x);
const passEntry=[[-4,58],[4.42,58],[2.57,61.57],[1.45,64.74],[-.67,70.12],[-5,66]];
const passY=(x,z)=>upper(x,z)+.044+.048*(z-62.7);
const passRamp=[[-19,25],[-4,24],[.8,42],[-20,41]];
const rampY=(x,z)=>.045*(z-24);
const rot=(a,b)=>(x,z)=>[x*a-z*b,z*a+x*b];
const align=rot(.8192,.5735),station=rot(.9959,.0908);
const apron=way[413338207],low=way[413338211],visitorPark=way[153344677];
function distance(x,z,p,open=false){
 let inside=false,d=Infinity;
 for(let i=0;i<p.length-(open?1:0);i++){
  const [a,b]=p[i],[c,e]=p[(i+1)%p.length],u=x-a,v=z-b,w=c-a,h=e-b;
  const t=clamp((u*w+v*h)/(w*w+h*h||1));
  d=min(d,(u-w*t)**2+(v-h*t)**2);
  if((b>z)!==(e>z)&&u<w*v/h)inside=!inside
 }
 return inside&&!open?-Math.sqrt(d):Math.sqrt(d)
}
function grade(s,x,z,source){
 let y=source-s.Y;
 function plane(poly,h){
  const d=distance(x,z,poly);
  if(d>7)return;
  const f=clamp((6-d)*.2);
  // Leave headroom for coarse terrain triangles and preserve the highway crown.
  y=min(y,y+(h-.53-y)*f);
 }
 if(s===center){
  plane(mainEntry,entryY(x,z));
  plane(deck,0);plane(way[237332540],0);plane(visitorPark,visitor(x,z));plane(visitorCourt,visitorFlat(x,z));
 }else{
  plane(square,0);plane(apron,upper(x,z));plane(low,lower(x,z));plane(passEntry,passY(x,z));plane(passRamp,rampY(x,z));
 }
 return y+s.Y
}
function within(x,z){
 if(abs(x-pass.X)<161&&abs(z-pass.Z)<84)return pass;
 if(abs(x-center.X)<92&&abs(z-center.Z)<75)return center;
}
function clear(X,Z){
 const s=within(X,Z);if(!s)return false;
 const x=X-s.X,z=Z-s.Z;
 if(s===center)return distance(x,z,deck)<1.9||distance(x,z,way[237332540])<1.9||distance(x,z,visitorPark)<2.3||distance(x,z,visitorCourt)<2.2||distance(x,z,mainEntry)<2.3||distance(x,z,way[1026557734],true)<3.1;
 return distance(x,z,square)<2.1||distance(x,z,apron)<2.4||distance(x,z,low)<2.3||distance(x,z,passEntry)<2.1||distance(x,z,passRamp)<1.9||distance(x,z,way[413338212],true)<3.6
}
function build(parent,U,s){
 const root=new T.Group();root.name=s===center?'合歡山遊客服務中心':'小風口・合歡山管理站';
 root.position.set(s.X,s.Y,s.Z);parent.add(root);
 const bins=new Map();
 function mat(c,r=.84,m=.02){
  const a=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:T.DoubleSide});
  if(r>.45&&U?.grit&&U?.wet){
   a.onBeforeCompile=sh=>{
    sh.uniforms.grain=U.grit;sh.uniforms.rain=U.wet;sh.uniforms.stoneBase={value:c===0x605855?1:c===0xa39588?2:c===0x575757?3:c===0xdc9870?4:0};
    sh.vertexShader='varying vec3 posR;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nposR=position;');
    sh.fragmentShader='varying vec3 posR;uniform sampler2D grain; uniform float rain,stoneBase;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 tc=posR.xz+posR.y*vec2(0.15,0.82);
     float n=texture2D(grain,tc*.23).r*.57+texture2D(grain,tc*2.15).b*.43;
     diffuseColor.rgb*=mix(.61,1.39,n)*(1.0-rain*.24);
     if(stoneBase>3.5){
      float board=fract((posR.x*.913+posR.z*.819)*6.);
      diffuseColor.rgb*=mix(1.,.68,smoothstep(.90,.99,board))*(.82+.18*smoothstep(3.,4.,posR.y));
     }else if(stoneBase>2.5){
      float dust=texture2D(grain,tc*.049).r;
      diffuseColor.rgb*=mix(vec3(.76,.74,.75),vec3(1.21,1.14,1.06),smoothstep(.18,.76,dust));
     }else if(stoneBase>.1){
      vec2 p=stoneBase>1.5 ? posR.xz*vec2(3.25,6.5) : vec2((posR.x+posR.z*.7)*1.63,posR.y*3.47);
      p.x+=.5*mod(floor(p.y),2.);
      vec2 edge=abs(fract(p)-.5);
      float shade=fract(sin(dot(floor(p),vec2(64.3,86.71)))*122.18);
      float aa=min(.21,max(fwidth(p.x),fwidth(p.y))*.53);
      float seam=smoothstep(.454-aa,.48+aa,max(edge.x,edge.y));
      diffuseColor.rgb*=mix(1.+(shade-.5)*.34,.48,seam);
      if(stoneBase>1.5)diffuseColor.rgb*=shade>.78?vec3(.87,.64,.59):vec3(1.13,1.17,1.18);
     }`)
   }
  }
  return a
 }
 const stone=mat(0x605855),sand=mat(0xc1b7a3),concrete=mat(0x938c81),wood=mat(0x745345),slat=mat(0x54372c),glass=mat(0x354c52,.18,.24),white=mat(0xe1ded1),steel=mat(0x425250,.49,.53),roof=mat(0x7c9592,.63,.33),copper=mat(0xb7aca0,.68,.18),paint=mat(0xdc9870),wall=mat(0xd6bc83),shadow=mat(0x2a2c2a),pave=mat(0x575757),tile=mat(0xa39588);
 const yellow=mat(0xd3ac54),lightTrim=mat(0xe9dab6),lead=mat(0x60595a);
 function add(m,g){if(!bins.has(m))bins.set(m,[]);bins.get(m).push(g.index?g.toNonIndexed():g)}
 function box(m,x,y,z,w,h,d,a=0){
  add(m,new T.BoxGeometry(w,h,d).rotateY(-a).translate(x,y,z))
 }
 function line(m,a,b,w,h=w){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);
  if(v.length()<.0001)return;
  const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),v.clone().normalize());
  add(m,new T.BoxGeometry(w,h,v.length()).applyQuaternion(rot).translate(...p.lerp(q,.5).toArray()))
 }
 function face(m,pp){
  const g=new T.BufferGeometry(),xyz=[],uv=[];
  for(const p of pp){xyz.push(...p);uv.push(p[0],p[2])}
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(pp.length===3?[0,1,2]:[0,1,2,2,3,0]);g.computeVertexNormals();add(m,g)
 }
 function slab(m,p,h,bottom,side=stone){
  const top=p.map(([x,z])=>[x,h(x,z),z]);
  for(const tri of T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[]))face(m,tri.map(i=>top[i]));
  if(bottom)for(let i=0;i<p.length;i++){
   const [x,y,z]=top[i],[u,v,w]=top[(i+1)%top.length];
   face(side,[[x,y,z],[u,v,w],[u,bottom(u,w),w],[x,bottom(x,z),z]])
  }
 }
 function street(path,w,y,m){
  for(let j=1;j<path.length;j++){
   const [x,z]=path[j-1],[a,b]=path[j],l=hypot(x-a,z-b),dx=(b-z)*w*.5/l,dz=(x-a)*w*.5/l;
   slab(m,[[x-dx,z-dz],[x+dx,z+dz],[a+dx,b+dz],[a-dx,b-dz]],(u,v)=>y(u,v,j),(u,v)=>y(u,v,j)-2.3)
  }
 }
 function curb(points,h,m=concrete,width=.23,height=.17){
  for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[a,b]=points[j],N=Math.ceil(hypot(a-x,b-z)/1.16);
   function p(t){let u=x+(a-x)*t,v=z+(b-z)*t;return [u,h(u,v)+height*.34,v]}
   for(let k=0;k<N;k++)line(m,p((k+.008)/N),p((k+.992)/N),width,height)
  }
 }
 function drain(a,b,h){
  const [x,z]=a,[u,v]=b,len=hypot(x-u,z-v),n=Math.ceil(len/.156),dx=(v-z)*.19/len,dz=(x-u)*.19/len;
  line(shadow,[x,h(x,z)+.009,z],[u,h(u,v)+.009,v],.42,.011);
  for(let j=0;j<n;j++){
   const xx=x+(u-x)*j/n,zz=z+(v-z)*j/n,y=h(xx,zz)+.026;
   line(steel,[xx-dx,y,zz-dz],[xx+dx,y,zz+dz],.064,.021)
  }
 }
 function frame(a,ox=0,oz=0){
  const f=rot(Math.cos(a),Math.sin(a));
  const pt=(x,y,z)=>{const [u,v]=f(x,z);return [u+ox,y,v+oz]};
  const B=(m,x,y,z,w,h,d)=>box(m,...pt(x,y,z),w,h,d,a);
  const L=(m,q,p,w,h=w)=>line(m,pt(...q),pt(...p),w,h);
  function win(x,y,z,w,h,m=white,bays=2){
   B(m,x,y,z,w+.16,h+.16,.12);
   B(glass,x,y,z+.07,w,h,.04);
   B(m,x,y+.18*h,z+.11,w,.065,.06);
   for(let j=1;j<bays;j++)B(m,x-w*.5+w*j/bays,y,z+.115,.064,h,.065);
   B(m,x,y-h*.5-.09,z+.04,w+.24,.083,.23)
  }
  function gable(x,z,w,d,y,r,m,side,along=1){
   const span=w/2,front=z+d*.5,back=z-d*.5;
   for(const k of [-1,1]){
    const u=x+span*k,edge=[u,y,back],end=[u,y,front];
    face(m,[edge,[x,y+r,back],[x,y+r,front],end].map(q=>pt(...q)));
    L(side,edge,end,.17,.17);
    for(const v of [front,back])L(side,[u,y,v],[x,y+r,v],.17);
    for(let j=0;j<=d/.39;j++)L(m,[u,y+.02,back+j*.39],[x,y+r+.02,back+j*.39],.038,.045)
   }
   L(m,[x,y+r,front],[x,y+r,back],.18);
   if(along)for(const t of [front-.45,back+.45])face(along===2?wood:paint,[pt(x-span,y,t),pt(x+span,y,t),pt(x,y+r,t)])
  }
  return {B,L,win,gable,pt}
 }
 if(s===pass)makeStation();else makeVisitor();
 for(const [material,list]of bins){
  const geo=mergeGeometries(list,false);
  const mesh=new T.Mesh(geo,material);
  mesh.castShadow=material!==pave&&material!==tile;
  mesh.receiveShadow=true;root.add(mesh)
 }
 return root;
 function makeStation(){
  // Separated parking levels. The service ramps are scenery only.
  slab(pave,apron,upper,()=>-6);
  slab(pave,low,lower,()=>-27);
  slab(tile,square,()=>.02,()=>-6);
  const lowerRoad=way[413338212].slice();
  lowerRoad[0]=[111.4,-69.2];
  street(lowerRoad,4.9,(x,z,j)=>max(lower(x,z)+.05,(-9.78-.098*(x-105)-.09*(z+71.5))),pave);
  for(const id of [1472639861,1472639862,1492454566,1472639860,1492454567])street(way[id],4.7,(x,z)=>lower(x,z)+.013,pave);
  // DTM-derived levels and the tagged parking aisles define the rows, not vehicle locations.
  for(const [id,count]of [[1472639861,13],[1472639862,12]]){
   const [[u,v],[a,b]]=way[id],len=hypot(u-a,v-b),dx=(a-u)/len,dz=(b-v)/len;
   for(let i=0;i<=count;i++)for(const dir of [-1,1]){
    const q=t=>[u+dx*(4.6+2.5*i)-dz*dir*t,v+dz*(4.6+2.5*i)+dx*dir*t];
    const at=([x,z])=>[x,lower(x,z)+.037,z];
    if(distance(...q(7.45),low)<-.5)line(white,at(q(2.7)),at(q(7.45)),.072,.014);
   }
  }
  // Approach apron slopes down to the tiled lower level on the east.
  slab(concrete,passRamp,rampY,()=>-4);
  slab(pave,passEntry,passY,()=>-4);
  curb([[-1,70],[-14.4,65.27],[-22.62,64.73],[-21.4,27.21]],upper);
  curb([[1.44,41.91],[.11,57.88]],upper);curb([[27.8,8.1],[17.8,24.25],[-3.85,27.9]],()=>.02);
  drain([3.55,58.55],[.23,66.83],passY);
  // Timber identification board on the inside of the entrance, paired stone planter and globe lamp.
  const entry=frame(.27,-3.63,54.26);
  for(let i=-9;i<=9;i++){
   const z=54.53-.03*i*i,x=-3.52+i*.35;
   for(let j=0;j<3;j++)add(j===1?concrete:stone,new T.DodecahedronGeometry(1,0).scale(.28,.147,.21).rotateY(i*1.11).translate(x,upper(x,z)+.119+.183*j,z))
  }
  for(const k of [-1,1])entry.B(wood,1.16*k,3.39,-.87,.32,2.58,.31);
  for(let i=0;i<4;i++)entry.B(wood,0,3.46+.291*i,-.84,3.83,.278,.33);
  entry.B(slat,0,4.49,-.82,4.04,.12,.56);
  if(typeof document!=='undefined'){
   const cv=document.createElement('canvas');cv.width=768;cv.height=256;
   const ctx=cv.getContext('2d');ctx.font='bold 71px sans-serif';ctx.fillStyle='#f1e4ce';ctx.textAlign='center';
   ctx.fillText('太魯閣國家公園',384,96);ctx.font='bold 88px sans-serif';ctx.fillText('合歡山管理站',384,211);
   const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;
   const letters=new T.Mesh(new T.PlaneGeometry(3.49,1.08),new T.MeshStandardMaterial({map:texture,alphaTest:.46,roughness:.78}));
   letters.position.set(...entry.pt(0,3.88,-.656));letters.rotation.y=-.27;root.add(letters)
  }
  box(steel,-6.42,4.14,52.89,.108,4.44,.108);
  add(white,new T.SphereGeometry(.28,12,8).translate(-6.42,6.42,52.89));
  // Continuous masonry podium with the original irregular footprint.
  slab(concrete,way[413338206],()=>3.35,()=>-1.8,stone);
  const front=frame(.0909-PI/2);
  const {B,L,win,gable}=front;
  B(paint,1.3,5.01,-1.05,15.4,3.32,19.3);
  B(paint,3.05,8.25,-.75,11.7,3.2,13.2);
  B(paint,4.6,7.42,7.7,7.9,2.75,4.45);
  B(paint,13,5.95,-11.1,8.4,5.3,8.8);
  // Main pitched roof, front dormer and low projecting shed.
  gable(3.05,-.75,13.2,14.9,9.68,2.14,roof,white);
  L(steel,[3,11.1,-1],[3,13.6,-1],.052);
  for(const x of [2.65,6.6]){
   win(x,7.36,10,2.2,1.95);
   win(x,4.9,8.67,2.37,2.14)
  }
  for(const v of [1]){
   const from=12.74;
   const y=6.06,d=11,x=1.3;
   const frontY=y-.37,backY=y+.52;
   face(roof,[front.pt(x-d/2,frontY,from),front.pt(x+d/2,frontY,from),front.pt(x+d/2,backY,from-4.2),front.pt(x-d/2,backY,from-4.2)]);
   L(white,[x-d/2,frontY,from],[x+d/2,frontY,from],.17)
  }
  face(roof,[front.pt(.17,8.75,10.86),front.pt(9.17,8.75,10.86),front.pt(9.17,9.49,4.63),front.pt(.17,9.49,4.63)]);
  L(white,[.17,8.75,10.86],[9.17,8.75,10.86],.17);
  for(let x=.22;x<=9.17;x+=.16)L(roof,[x,8.78,10.85],[x,9.52,4.64],.041);
  for(let x=-4.14;x<6.75;x+=.16)L(roof,[x,5.73,12.74],[x,6.61,8.54],.041);
  B(steel,4.67,8.79,10.95,9.16,.062,.092);
  B(steel,1.3,5.73,12.81,11.07,.062,.092);
  // Small awning left of the snack bar and planting troughs at the shop windows.
  for(let j=0;j<24;j++)L(j%3===0?lead:steel,[-9.86+.132*j,2.17,16.11],[-9.86+.132*j,2.63,14.96],.136,.082);
  for(const x of [-6.61,1.13,3.08,5.01]){
   B(concrete,x,.238,15.8,1.55,.45,.63);B(sand,x,.444,15.8,1.61,.106,.71);
   for(let i=0;i<5;i++)add(i%2?steel:slat,new T.IcosahedronGeometry(.22,0).scale(1.1,1+.29*Math.sin(i*3+x),1).translate(...front.pt(x+(i-2)*.29,.53,15.8)));
  }
  for(let i=0;i<4;i++){
   const x=-8.38+i*5.65;
   B(glass,x,1.38,14.86,4.91,2.63,.09);
   B(steel,x,1.37,14.94,.1,2.72,.07);
   B(steel,x,2.11,14.94,4.99,.1,.1)
  }
  for(let i=0;i<5;i++){
   const x=-11.15+i*5.67;
   B(stone,x,1.64,14.95,.93,3.28,.73);
   for(let j=0;j<10;j++)for(let k=-1;k<=1;k++){
    const q=i*131+7*j+k,dx=.031*Math.sin(q*1.63);
    const p=front.pt(x+.31*k+dx,.169+.294*j,15.28);
    const block=new T.DodecahedronGeometry(1,0).scale(.194+dx,.164,.128).rotateZ(Math.sin(q)*.37).rotateY(q).translate(...p);
    add(q%4===1?steel:stone,block);
   }
   B(concrete,x,3.67,15.03,.5,.96,.62);
   B(sand,x,4.17,15.03,.56,.115,.67)
  }
  for(const h of [3.57,3.87,4.1])B(steel,.1,h,15.12,22.5,.067,.067);
  B(concrete,.17,3.14,14.88,23,.54,1.23);
  for(const col of [-1.45,1.06,5.01,7.55]){
   B(white,col,4.82,8.77,1.79,2.85,.18);
   B(sand,col,4.68,8.88,1.56,2.46,.08);
   for(let i=0;i<15;i++)B(white,col,3.57+i*.153,8.96,1.56,.128,.064)
  }
  for(const col of [1.25,4.02,5.17,8.01]){
   B(white,col,7.34,10.12,.65,2.15,.064);
   for(let i=0;i<15;i++)B(concrete,col,6.39+i*.134,10.19,.58,.116,.078)
  }
  for(const col of [-8.36,-2.59,3.07,8.75]){
   B(shadow,col,1.32,15.01,2.45,2.56,.084);
   for(let k=0;k<10;k++)B(steel,col-1.19+k*.053,1.35,15.1,.027,2.56,.045)
  }
  if(typeof document!=='undefined')for(const [x,title,en] of [[-2.69,'販賣部','Snack Bar'],[8.45,'公　廁','Restrooms']]){
   const cv=document.createElement('canvas');cv.width=512;cv.height=128;
   const p=cv.getContext('2d');
   p.fillStyle='#342732';p.fillRect(0,0,512,128);
   p.fillStyle='#f4f4ed';p.textAlign='center';p.font='bold 60px sans-serif';p.fillText(title,256,65);
   p.font='bold 39px sans-serif';p.fillText(en,256,113);
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
   const sign=new T.Mesh(new T.PlaneGeometry(2.33,.59),new T.MeshStandardMaterial({map:tex,roughness:.74}));
   sign.position.set(...front.pt(x,3.09,15.54));sign.rotation.y=PI/2-.0909;root.add(sign)
  }
  B(paint,-3.16,4.91,10.45,6.24,3.35,5.03);
  gable(-3.16,10.8,7.5,6.83,6.23,1.48,roof,white);
  win(-3.16,4.72,13.02,4.95,2.37,white,4);
  // Projecting open pavilion on mapped roof 1492454558.
  const shade=frame(-.713,10.38,17.39);
  shade.B(concrete,0,3.09,0,7.12,.43,6.32);
  shade.gable(0,0,7.65,7.12,6.33,1.73,roof,white,0);
  for(const x of [-2.92,2.92])for(const z of [-2.52,2.52]){
   shade.B(stone,x,2.82,z,.81,5.65,.81);
   shade.B(white,x,5.96,z,.57,.81,.57);
   shade.B(sand,x,5.63,z,.94,.19,.94)
  }
  for(const z of [-2.54,2.54]){
   shade.B(white,0,6.34,z,6.7,.29,.35);
   for(const x of [-3.38,3.38])shade.L(white,[x,6.28,z],[0,7.88,z],.14)
  }
  for(const x of [-2.92,2.92])for(const h of [3.64,4.2])shade.B(steel,x,h,0,.08,.08,5.16);
  // Southern wing with a clerestory and offset mono-pitch roof.
  const wing=frame(.0909);
  wing.B(paint,-11.62,5.71,-2.02,7.95,4.74,21.7);
  win(-3.8,8.42,5.96,1.86,1.57);
  wing.win(-12.12,6.04,8.89,1.86,.81);
  wing.B(wood,-8.79,4.29,9.11,1.59,2.2,.23);
  face(roof,[wing.pt(-16.46,8.08,-13.61),wing.pt(-16.46,8.08,9.73),wing.pt(-6.79,9.92,9.73),wing.pt(-6.79,9.92,-13.61)]);
  wing.L(white,[-16.46,8.08,9.73],[-6.79,9.92,9.73],.15);
  face(paint,[wing.pt(-15.6,7.91,8.82),wing.pt(-7.64,7.91,8.82),wing.pt(-7.64,9.71,8.82),wing.pt(-15.6,8.24,8.82)]);
  wing.B(white,-7.45,6.29,8.97,.21,6.68,.25);
  for(let j=0;j<7;j++)wing.B(glass,-6.73,3.57+.776*j,8.68,.79,.64,.141);
  wing.B(steel,-15.71,5.48,8.68,.117,5.21,.112);
  wing.L(white,[-10.89,5.01,10.67],[-8.04,5.01,10.67],.124);
  for(let j=0;j<18;j++)wing.L(roof,[-10.9+j*.16,5.08,10.68],[-10.9+j*.16,5.61,8.65],.167,.094);
  for(let j=0;j<16;j++){
   const h=3.3-.183*j;wing.B(concrete,-6.62,h-.23,9.51+j*.35,5.56,.46,.353);
   for(const k of [-1,1])if(j%3===0)wing.B(steel,-6.62+k*2.57,h+.41,9.51+j*.35,.061,.86,.061)
  }
  for(const k of [-1,1])wing.L(steel,[-6.62+k*2.57,4.14,9.51],[-6.62+k*2.57,1.395,14.76],.072);
  // Low bollards and plank benches seen on the courtyard side of the station.
  for(let k=0;k<9;k++){
   const x=-11.78+k*2.36;
   B(concrete,x,.39,21.1,.41,.77,.41);
   if(k===8)continue;
   L(steel,[x,.58,21.1],[x+1.18,.36,21.1],.037);
   L(steel,[x+1.18,.36,21.1],[x+2.36,.58,21.1],.037);
  }
  for(const x of [.4,5.28]){
   B(wood,x,.79,18.36,.88,.11,2.26);
   for(const k of [-1,1]){
    B(wood,x+.73*k,.43,18.36,.34,.11,2.2);
    for(const z of [17.54,19.18])L(slat,[x+k*.73,.05,z],[x+k*.23,.75,z],.105)
   }
  }
 }
 function makeVisitor(){
  slab(pave,visitorPark,visitor,()=>-15);
  slab(pave,visitorCourt,visitorFlat,()=>-15);
  slab(pave,mainEntry,entryY,()=>-14);
  curb([[-79,17.01],[-64.32,24.03],[-47.76,29.08],[-32.59,37.5],[-31.77,41.28],[-21.41,45.75]],visitor);
  curb([[29.81,3],[28.62,14],[27.24,26],[25.96,32]],visitorFlat);
  drain([-19.05,55.48],[-1.93,60.75],entryY);
  street([[23.7,37.1],...way[1026557734].slice(1)],4.4,(x,z)=>visitor(x,z)+.06,pave);
  slab(tile,deck,()=>0,()=>-13);
  slab(concrete,way[237332540],()=>.04,()=>-13);
  const front=frame(.6108);
  const {B,L,pt,win}=front;
  B(lightTrim,-4.2,.44,-1.1,53.3,1.08,8.06);
  B(wood,-4.2,2.45,-1.1,53.3,3.12,8.08);
  for(let j=0;j<17;j++)B(j%4===0?slat:wood,-4.2,1.08+.173*j,2.992,53.24,.156,.15);
  for(const [x,w] of [[-17,27.69],[13.01,19.26]]){
   const m=Math.floor(w/4.35);
   for(let j=0;j<m;j++){
    const a=x-w/2+(j+.5)*w/m;
    const narrow=j%3===1;
    win(a,narrow?2.07:1.97,3.11,narrow?1.79:2.27,narrow?1.12:1.67,slat,narrow?2:3);
    B(wood,a,2.95,3.18,narrow?2.14:2.63,.157,.41);
    B(lightTrim,a,1.07,3.25,narrow?2.04:2.52,.12,.26);
    B(steel,a-w/m/2,.91,3.57,.077,1.83,.077);
    L(steel,[a-w/m/2,1.77,3.57],[a-w/m/2,3.78,3.67],.073);
    B(slat,a-w/m/2,1.94,3.12,.125,3.84,.18)
   }
  }
  const roofAxis=frame(.6108-PI/2,...align(-4.18,-1.14));
  roofAxis.gable(0,0,9.63,54.84,3.59,2.43,copper,slat,2);
  B(lead,-4.18,3.57,3.69,54.98,.16,.18);
  for(const k of [-1,1])for(let row=1;row<5;row++)B(white,-4.18,6.047-.486*row,-1.14+k*.963*row,54.86,.063,.067);
  for(let x=-30.8;x<22.5;x+=2.55){
   if(Math.abs(x)<3.8)continue;
   L(wood,[x,3.66,3.49],[x,3.01,3.06],.132);
   L(lead,[x,3.62,3.7],[x,3.16,3.42],.049)
  }
  B(wall,-.04,.47,4.22,6.52,1.02,3.09);
  B(wood,-.04,2.42,4.22,6.52,3.02,3.09);
  front.gable(-.04,4.01,7.24,4.4,3.72,2.59,copper,slat,2);
  for(let j=0;j<26;j++)B(j%4===2?slat:wood,-.04,1.07+.178*j,5.793,min(6.53,6.49-(j-15)*.49),.159,.073);
  for(let j=-1;j<=1;j+=2){
   win(j*1.96,1.9,5.855,1.69,1.96,slat,1);
   B(shadow,j*.51,4.97,5.862,.65,.43,.07)
  }
  B(shadow,-.05,1.31,5.915,1.94,2.58,.12);
  for(let j=0;j<8;j++)B(wood,-.88+j*.22,1.29,5.983,.066,2.54,.09);
  // Rounded end facade facing the roadway.
  // Pale projecting stair wing and two horizontal vents visible at the outside corner.
  B(lightTrim,21.48,1.76,4.77,6.05,3.59,3.26);
  B(sand,21.48,3.61,4.77,6.22,.14,3.45);
  for(const x of [19.81,23.12]){
   B(shadow,x,2.63,6.42,1.72,.39,.084);
   for(let j=0;j<4;j++)B(lead,x,2.48+j*.098,6.49,1.64,.037,.072);
  }
  B(steel,21.48,1.05,6.45,1.53,2.07,.185);
  B(glass,21.48,1.07,6.58,1.32,1.84,.074);
  for(const x of [20.77,21.48,22.19])B(sand,x,1.07,6.64,.074,2.14,.084);
  B(wood,21.48,2.23,6.71,1.81,.11,.64);
  for(let j=0;j<13;j++){
   const start=-PI*.5+PI*j/13,end=start+PI/13;
   const rim=(a,y,r=4.1)=>pt(22.36+Math.cos(a)*r,y,-1.08+Math.sin(a)*r);
   face(glass,[rim(start,.47),rim(end,.47),rim(end,3.77),rim(start,3.77)]);
   for(const [y,t]of [[-.3,.89],[3.73,.64]]){
    face(lightTrim,[rim(start,y,4.2),rim(end,y,4.2),rim(end,y+t,4.2),rim(start,y+t,4.2)])
   }
   face(copper,[rim(start,4.37,4.2),rim(end,4.37,4.2),pt(22.36,4.37,-1.08)]);
   line(steel,rim(start,.46,4.13),rim(start,3.76,4.13),.086);
  }
  // Service approach landings and stair rise meet the sloping aisle near its lower end.
  for(let j=0;j<11;j++){
   const y=-.09-.156*j;B(lead,29.12,y-1,1.35+j*.413,9.16,2,.423);B(concrete,29.12,y+.003,1.55+j*.413,9.16,.021,.039)
  }
  for(const j of [-1,1]){
   L(steel,[29.12+4.35*j,.88,1.33],[29.12+4.35*j,-.71,5.53],.065);
   for(const u of [0,1,2,3,4])B(steel,29.12+4.35*j,.37-u*.396,1.33+u*1.05,.059,1.02,.059);
  }
  for(let i=0;i<21;i++){
   const x=-31.2+i*2.46;
   if(x>-2.1&&x<3.61)continue;
   B(lightTrim,x,.47,8.18,.42,.94,.42);
   B(white,x,.96,8.18,.48,.11,.49);
   if(i<20&&!(x<0&&x+2.46>-2.11)){
    L(steel,[x,.78,8.18],[x+1.23,.57,8.18],.039);
    L(steel,[x+1.23,.57,8.18],[x+2.46,.78,8.18],.039)
   }
  }
  // Yellow exclusion hatch follows actual triangles of the approach, not a flat decal.
  const triangles=[];
  for(const [poly,y] of [[visitorCourt,visitorFlat],[visitorPark,visitor],[mainEntry,entryY]]){
   const loop=poly.map(([x,z])=>new T.Vector2(x,z));
   for(const ids of T.ShapeUtils.triangulateShape(loop,[]))triangles.push(ids.map(i=>[...poly[i],y(...poly[i])]));
  }
  function mark(u,v){
   const [x,z]=align(u,v);
   let y=-Infinity;
   for(const [[a,b,c],[d,e,f],[g,h,i]] of triangles){
    const det=(d-a)*(h-b)-(g-a)*(e-b);
    const p=((x-a)*(h-b)-(z-b)*(g-a))/det,t=((z-b)*(d-a)-(x-a)*(e-b))/det;
    if(p>=0&&t>=0&&p+t<=1)y=max(y,c+(f-c)*p+(i-c)*t)
   }
   return [x,y+.029,z];
  }
  function stripe(a,b,c,d){
   const n=Math.ceil(hypot(a-c,b-d)/.58);
   let p=mark(a,b);
   for(let i=1;i<=n;i++){
    const v=mark(a+(c-a)*i/n,b+(d-b)*i/n);
    if(Number.isFinite(p[1]+v[1])&&abs(p[1]-v[1])<.2)line(yellow,p,v,.111,.012);
    p=v
   }
  }
  for(let j=0;j<2;j++){
   stripe(12,16+j*6,33,16+j*6);stripe(12+j*21,16,12+j*21,22);
   for(let k=0;k<=15;k+=3)stripe(12+k,16+j*6,18+k,22-j*6)
  }
  for(const y of [.52,2.92,3.74])for(let j=0;j<13;j++){
   const rim=a=>pt(22.36+Math.cos(a)*4.18,y,-1.08+Math.sin(a)*4.18);
   line(steel,rim(-PI*.5+PI*j/13),rim(-PI*.5+PI*(j+1)/13),.096);
  }
  for(let i=-47;i<30;i+=2.58){
   const ends=[align(i,30.3),align(i,35.1)];
   if(ends.every(q=>distance(...q,visitorPark)<0)){
    line(white,...ends.map(([x,z])=>[x,visitor(x,z)+.024,z]),.073,.018)
   }
  }
  if(typeof document!=='undefined'){
   const cv=document.createElement('canvas');cv.width=512;cv.height=128;
   const p=cv.getContext('2d');p.textAlign='center';p.fillStyle='#e7e3d5';p.font='bold 75px sans-serif';p.fillText('3158 Café',256,102);
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
   const label=new T.Mesh(new T.PlaneGeometry(3.85,.97),new T.MeshStandardMaterial({map:tex,alphaTest:.43,roughness:.75}));
   label.position.set(...pt(-.04,3.54,5.98));label.rotation.y=-.6108;root.add(label);
  }
 }
}
export function ridgePlaces(group,g,U){
 const apronY=g.apronY,oldClear=g.parkClear;
 g.ridgePlacesCovered=clear;
 g.parkClear=(x,z)=>clear(x,z)||!!oldClear?.(x,z);
 g.apronY=(x,z,h)=>{
  const y=apronY?apronY(x,z,h):h;
  const s=within(x,z);
  return s?grade(s,x-s.X,z-s.Z,y):y
 };
 const sites=[{s:center},{s:pass}];
 return (dt,cam)=>{
  const {x,z}=cam.position;
  for(const site of sites){
   const {s}=site,active=(x-s.X)**2+(z-s.Z)**2<1500**2;
   if(!site.node&&active)site.node=build(group,U,s);
   if(site.node)site.node.visible=active
  }
 }
}


