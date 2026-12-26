// Taipei, directional boards and signal arms. Rebuilt by link/plates.py.
import * as T from '../../vendor/three.module.min.js';
import {mobile} from '../../mobile.js';

const {PI,cos,sin,abs,min,max}=Math;
const steel=0x8c9697,post=0x737f7c,iron=0x434c4c,lamp=0xabb4b6,black=0x171b1c;
const V=T.Vector3,up=new V(0,1,0);
const white='#faf9ee',green='#00674b',blue='#15457e';
// Build one indexed template per fixture, reused in distance-culled sectors.
function cast(builder){
 const p=[],n=[],c=[],code=[],idx=[],v=new V();
 function add(geo,tint,tag=0){
  const a=geo.attributes.position,b=geo.attributes.normal,offset=p.length/3;
  const col=new T.Color(tint);
  for(let j=0;j<a.count;j++){
   v.fromBufferAttribute(a,j);p.push(v.x,v.y,v.z);
   v.fromBufferAttribute(b,j);n.push(v.x,v.y,v.z);
   c.push(col.r,col.g,col.b);code.push(tag);
  }
  for(const k of geo.index.array)idx.push(k+offset);
  geo.dispose();
 }
 const box=(x,y,z,w,h,d,col,tag=0,rot=0)=>add(new T.BoxGeometry(w,h,d).rotateZ(rot).translate(x,y,z),col,tag);
 function shaft(a,b,r,col,tag=0,rTop=r,count=mobile?6:9){
  const pa=new V(...a),pb=new V(...b),axis=pb.clone().sub(pa);
  const g=new T.CylinderGeometry(rTop,r,axis.length(),count);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
  add(g.translate(...pa.lerp(pb,.5).toArray()),col,tag);
 }
 function mast(height,r,stripe=true){
  box(0,-.036,0,.48,.31,.48,0x898681);
  shaft([0,.102,0],[0,.19,0],r*1.52,iron);
  shaft([0,.17,0],[0,1.51,0],r*1.12,post,stripe?5:0,r*1.04);
  shaft([0,1.49,0],[0,height,0],r,steel,0,r*.55);
  shaft([0,1.48,0],[0,1.55,0],r*1.11,iron);
  if(!mobile){
   box(0,.73,r*1.06,.084,.29,.011,iron);
   box(0,1.77,r*.98,.054,.108,.008,0x2f6171);
   for(const s of [-1,1])for(const k of [-1,1])box(s*r,.174,k*r,.026,.066,.026,lamp);
  }
 }
 builder({box,shaft,mast,add});
 const g=new T.BufferGeometry();
 for(const [key,values,size] of [['position',p,3],['normal',n,3],['color',c,3],['fixture',code,1]])
  g.setAttribute(key,new T.Float32BufferAttribute(values,size));
 g.setIndex(idx);g.computeBoundingSphere();return g;
}

function lantern(double,striped){
 return cast(({mast,shaft,box})=>{
  const h=double?9.36:8.19;
  mast(h,.098,striped);
  for(const side of double?[1,-1]:[-1]){
   // Tapered swan neck from a galvanised column to a die-cast LED head.
   const arc=[[0,h-.35,0],[.09*side,h-.057,0],[.29*side,h+.139,0],
      [.67*side,h+.334,0],[1.51*side,h+.564,0],[2.096*side,h+.591,0]];
   for(let i=1;i<arc.length;i++)shaft(arc[i-1],arc[i],.058-.004*i,steel);
   shaft([side*.42,h+.201,0],[0,h-.83,0],.021,post);
   box(2.106*side,h+.602,0,.756,.125,.349,lamp);
   box(2.167*side,h+.673,0,.583,.086,.294,post);
   box(2.15*side,h+.534,0,.682,.041,.281,iron);
   box(2.19*side,h+.508,0,.487,.018,.228,0xe3e8da,4);
   if(!mobile)for(let i=-2;i<=2;i++)box(2.14*side+.091*i,h+.713,0,.019,.053,.269,steel);
  }
 });
}

function signal(wide){
 return cast(({mast,shaft,box,add})=>{
  const x=wide?-4.52:-3.22;
  mast(6.49,.102,true);
  shaft([0,6.256,0],[x-.716,6.256,0],.079,steel,0,.051);
  shaft([0,5.284,0],[-1.48,6.256,0],.038,post);
  for(const i of [-1,1])shaft([x+i*.445,6.263,0],[x+i*.445,5.667,0],.033,iron);
  box(x,5.696,0,1.331,.492,.215,0x272f2d);
  box(x,5.696,.103,1.315,.459,.039,0x141919);
  for(let i=0;i<3;i++){
   const a=x+(i-1)*.424;
   shaft([a,5.696,.108],[a,5.696,.148],.186,black,0,.179,14);
   shaft([a,5.696,.145],[a,5.696,.161],.144,[0x501817,0x594322,0x183f33][i],1+i,.143,18);
   // Upper visor and the inner soot-black lining, open underneath.
   const hood=new T.CylinderGeometry(.174,.174,.199,18,1,true,PI*.44,PI*1.12);
   hood.rotateX(PI*.5).translate(a,5.696,.238);
   add(hood,0x243332);
   if(!mobile)box(a,5.464,-.089,.15,.05,.13,iron);
  }
  box(-.147,1.74,-.015,.188,.335,.144,0x858a82);
  box(-.147,1.74,.063,.137,.252,.025,0x5c6664);
 });
}
function overhead(){
 return cast(({mast,shaft,box})=>{
  mast(7.53,.144,false);
  for(const h of [5.839,7.171]){
   shaft([0,h,0],[-5.266,h,0],.097,post,0,.071);
   shaft([0,h-.14,0],[0,h+.14,0],.171,steel);
  }
  box(-2.868,6.489,.11,4.83,1.81,.048,0x879593);
  for(let i=0;i<=5;i++)box(-.61-i*.90,6.489,-.083,.069,1.681,.114,steel);
  shaft([0,5.073,-.229],[-1.397,5.836,-.138],.06,post);
 });
}
function standard(small){
 return cast(({box,shaft})=>{
  const h=small?1.12:2.651;
  shaft([0,-.41,0],[0,h,0],.041,post);
  box(0,h-.12,0,.107,.056,.102,lamp);
  if(!small){
   box(0,2.216,-.005,.127,.059,.111,iron);
   box(0,1.876,-.005,.127,.059,.111,iron);
  }
 });
}


const names={三芝:'Sanzhi',福林路:'Fulin Rd.',士林:'Shilin',淡水:'Tamsui',北投:'Beitou',關渡:'Guandu',文林路:'Wenlin Rd.',大度路:'Dadu Rd.',福國路:'Fuguo Rd.'};
const directions=[
 [1470,'福林路','士林',-1],[2450,'北投','淡水',1],[3200,'福國路','北投',-1],
 [3690,'文林路','北投',1],[4930,'北投','關渡'],[6460,'大度路','淡水'],
 [8110,'關渡','淡水'],[9560,'關渡','淡水'],[10400,'淡水','三芝']
];
function graphics(){
 const cv=document.createElement('canvas'),scale=mobile?.5:1;
 cv.width=cv.height=2048*scale;
 const c=cv.getContext('2d');
 c.scale(scale,scale);c.textAlign='center';c.textBaseline='middle';
 function rect(x,y,w,h,paint){
  c.save();c.translate(x+3,y+3);c.scale(w-6,h-6);paint();c.restore();
  return [(x+3.5)/2048,1-(y+h-3.5)/2048,(x+w-3.5)/2048,1-(y+3.5)/2048];
 }
 function label(s,x,y,w,h,english=false){
  c.save();c.translate(x,y);c.scale(h/100,h/100);
  c.font=english?'bold 100px Arial,sans-serif':'bold 100px "Microsoft JhengHei",sans-serif';
  c.fillStyle=white;c.fillText(String(s),0,3,w/h*100);c.restore();
 }
 function board(color,r=.08){
  c.fillStyle=color;c.strokeStyle=white;
  c.beginPath();c.roundRect(.013,.025,.974,.95,r);c.fill();
  c.lineWidth=.016;c.stroke();
 }
 function shield(){
  c.save();
  for(const [s,color] of [[1,blue],[.957,white],[.91,blue],[.838,white],[.792,blue]]){
   c.save();c.translate(.5,.5);c.scale(s,s);
   c.fillStyle=color;c.beginPath();c.moveTo(-.49,-.457);
   c.lineTo(-.49,-.123);c.bezierCurveTo(-.49,.217,-.264,.385,0,.492);
   c.bezierCurveTo(.264,.385,.49,.217,.49,-.123);c.lineTo(.49,-.457);
   c.quadraticCurveTo(.267,-.495,0,-.47);c.quadraticCurveTo(-.235,-.495,-.49,-.457);
   c.fill();c.restore();
  }
  label('2乙',.5,.436,.684,.448,true);c.restore();
 }
 const route=rect(0,1856,178,182,shield);
 const curves=[-1,1].map((side,i)=>rect(203+i*130,1857,120,159,()=>{
  board('#ffbd13',.016);c.fillStyle='#121f20';c.translate(.5,.5);c.scale(side,1);
  c.beginPath();c.moveTo(-.41,-.4);c.lineTo(-.013,-.4);c.lineTo(.39,0);
  c.lineTo(-.013,.4);c.lineTo(-.41,.4);c.lineTo(.008,0);c.fill();
 }));
 const km=Array.from({length:136},(_,i)=>rect((i%23)*89,1152+Math.floor(i/23)*48,89,48,()=>{
  board(green,.064);label(i,.5,.474,.86,.888,true);
 }));
 const targets=directions.map(([distance,a,b,turn],i)=>rect((i%5)*408,Math.floor(i/5)*144,408,144,()=>{
  board(green,.03);
  if(distance>=5200){c.save();c.translate(.181,.19);c.scale(.174,.605);shield();c.restore();}
  c.save();c.fillStyle=white;c.translate(.095,.494);c.scale(.085,.317);c.rotate((turn||0)*PI*.5);
  c.beginPath();c.moveTo(0,-1);c.lineTo(.816,-.26);c.lineTo(.234,-.26);c.lineTo(.234,.98);
  c.lineTo(-.234,.98);c.lineTo(-.234,-.26);c.lineTo(-.816,-.26);c.fill();c.restore();
  c.save();c.scale(1/400,1/136);
  for(const [name,x] of [[a,210],[b,333]]){
   label(name,x,48,112,49);
   label(names[name],x,100,109,23,true);
  }
  c.restore();
 }));
 const blades=new Map();
 function street(name){
  if(blades.has(name))return blades.get(name);
  const i=blades.size;
  if(i>=108)return null;
  const uv=rect((i%12)*170,1440+Math.floor(i/12)*46,170,46,()=>{
   board(green,.036);c.scale(1/158,1/40);
   label(name,79,19,147,28);
  });
  blades.set(name,uv);return uv;
 }
 const tex=new T.CanvasTexture(cv);
 tex.anisotropy=mobile?2:8;tex.colorSpace=T.SRGBColorSpace;
 return {route,curves,km,targets,street,tex};
}

function paint(U){
 const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.47,side:T.DoubleSide});
 m.customProgramCacheKey=()=> 'tw2-lighting-5';
 m.onBeforeCompile=s=>{
  s.uniforms.coastTime=U.clockT;
  s.uniforms.coastNight=U.night;
  s.vertexShader='attribute float fixture; varying vec4 vBeacon;\n'+s.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    float cycle=0.;
    #ifdef USE_INSTANCING_COLOR
     cycle=instanceColor.r;
     vColor.rgb=color.rgb;
    #endif
    vBeacon=vec4(fixture,position.y,position.x,cycle);
   `);
  s.fragmentShader='varying vec4 vBeacon;uniform float coastTime,coastNight;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    // Diagonal hazard paint, tied to the post rather than screen pixels.
    if(vBeacon.x>4.5){
     float u=(vBeacon.y+.92*vBeacon.z)*3.93;
     float a=min(.244,.64*fwidth(u));
     float yellow=1.-smoothstep(.234-a,.235+a,abs(fract(u)-.5));
     diffuseColor.rgb=mix(vec3(.014,.015,.015),vec3(.894,.498,.008),yellow);
    }`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(vBeacon.x>3.5&&vBeacon.x<4.5)
     totalEmissiveRadiance+=vec3(5.4,4.57,3.55)*smoothstep(.13,.65,coastNight);
    if(vBeacon.x>.5&&vBeacon.x<3.5){
     float sec=mod(coastTime+13.*vBeacon.w,75.);
     float phase=sec<45.?3.:sec<48.?2.:1.;
     vec3 hue=phase>2.5?vec3(.031,1.,.426):phase>1.5?vec3(1.,.51,.008):vec3(1.,.019,.005);
     totalEmissiveRadiance+=hue*(3.55-.69*coastNight)*(1.-step(.3,abs(phase-vBeacon.x)));
    }`);
 };
 return m;
}

export function signs(group,g,U,kit){
 const {at,index,half}=kit,S=g.stations,M=g.mileage,count=S.length,end=S[count-1];
 const pieces=new Map(),paper=graphics(),coat=paint(U),fixtures={
  street:lantern(false,true),silver:lantern(false,false),island:lantern(true,false),
  signal:signal(false),wide:signal(true),gantry:overhead(),
  km:standard(false),curve:standard(true)
 };
 // All lettering is rasterised locally into a single atlas. No remote tile
 // requests, no branded photographs, no per-frame text atlas regeneration.
 const print=new T.MeshStandardMaterial({map:paper.tex,roughness:.58,metalness:.054,
   emissive:0x4e514e,emissiveMap:paper.tex,alphaTest:.43,side:T.DoubleSide});
 print.customProgramCacheKey=()=> 'tw2-direction-plate-2';
 print.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(!gl_FrontFacing){
      totalEmissiveRadiance=vec3(0.);
      diffuseColor.rgb=vec3(.268,.293,.286);
    }
  `);
 };
 const blocked=new Uint8Array(count),busy=new Uint8Array(count),bridge=new Uint8Array(count);
 const arms=new Map(),crossings=new Map();
 for(const t of g.tunnels)blocked.fill(1,max(0,t.start-2),t.end+3);
 for(const b of g.bridges)bridge.fill(1,b.start,b.end);
 for(const b of g.branches){
  for(let j=max(0,b.index-12);j<min(count,b.index+13);j++){
   if(!crossings.has(j))crossings.set(j,[]);
   crossings.get(j).push(b);
  }
  const i=b.index,a=g.route[i],p=b.points.at(-1),right=at(S[i],1);
  const bit=(p[0]-a[0])*(right.x-a[0])+(p[2]-a[2])*(right.z-a[2])>0?2:1;
  const length=b.width*.5+3.1;
  for(let j=max(0,i-4);j<min(count,i+5);j++)if(abs(S[j]-S[i])<length)busy[j]|=bit;
  if(b.name&&b.name.length<8&&b.width>=5.5)for(let j=max(0,i-3);j<min(count,i+4);j++){
   if(!arms.has(j)||arms.get(j).width<b.width)arms.set(j,b);
  }
 }
 function station(odometer){
  let a=0,b=count-1;
  while(b-a>1){const mid=(a+b)>>1;if(M[mid]<odometer)a=mid;else b=mid}
  return S[a]+(S[b]-S[a])*T.MathUtils.clamp((odometer-M[a])/(M[b]-M[a]),0,1);
 }
 function free(s,side,range,bridges=false){
  const bit=side>0?2:1;
  for(let j=0;j<=range;j+=3)for(const d of j?[1,-1]:[1]){
   const test=s+j*d;
   if(test<1||test>end-1)continue;
   const i=index(test);
   if(blocked[i]||(!bridges&&bridge[i])||(busy[i]&bit))continue;
   if(crossings.has(i)){
    const pos=at(test,side*(half(test)+.65));
    if(crossings.get(i).some(b=>b.points.some(([x,y,z],k)=>{
     if(!k)return false;
     const [u,v,w]=b.points[k-1],dx=x-u,dz=z-w;
     const t=T.MathUtils.clamp(((pos.x-u)*dx+(pos.z-w)*dz)/(dx*dx+dz*dz||1),0,1);
     return Math.hypot(pos.x-u-t*dx,pos.z-w-t*dz)<b.width*.5+1.23;
    })))continue;
   }
   return test;
  }
  return null;
 }
 const tile=280;
 function batch(s){
  const k=Math.floor(s/tile);
  if(!pieces.has(k))pieces.set(k,{
   center:at(min(end,(k+.5)*tile)),frames:new Map(),p:[],uv:[],idx:[],k
  });
  return pieces.get(k);
 }
 function place(kind,s,side,offset=.68,turn=0,phase=null){
  const i=index(s),chain=M[i];
  // Match retaining walls, deck edges and foundations in the coast scene.
  if(side!==0&&g.earth){
   const probe=at(s,side*(half(s)+12)),earth=g.earth(probe.x,probe.z)-probe.y;
   if(bridge[i]||earth< -2.8)offset=min(offset,.328);
   else if(side>0&&(earth>4.75||chain>30800&&chain<33200||chain>79500&&chain<83750))offset=.064;
  }
  const d=side*(half(s)+offset),b=batch(s);
  const a=at(s-2),q=at(s+2);
  const yaw=Math.atan2(a.x-q.x,a.z-q.z)+(side<0?PI:0)+turn;
  const m=new T.Matrix4().makeRotationY(yaw).setPosition(at(s,d));
  if(phase!==null)m.phase=phase;
  if(!b.frames.has(kind))b.frames.set(kind,[]);
  b.frames.get(kind).push(m);
  if(kind!=='island'){
   busy[i]|=side>0?2:1;
  }
  return (x,y,z,w,h,uv)=>{
   if(!uv)return;
   const j=b.p.length/3;
   for(const f of [-1,1])for(const r of [-1,1]){
    const p=new V(x+r*w*.5,y+f*h*.5,z).applyMatrix4(m);
    b.p.push(p.x,p.y,p.z);
    b.uv.push(uv[r+1],uv[f+2]);
   }
   b.idx.push(j,j+1,j+2,j+1,j+3,j+2);
  };
 }

 // Signal stations are taken from highway=traffic_signals. Install near the
 // far side of each approach and avoid planting the pole in a side street.
 for(const i of g.signals){
  if(blocked[i])continue;
  const name=arms.get(i)?.name;
  for(const side of [1,-1]){
   const desired=S[i]+side*9.1;
   const s=free(desired,side,9,true)??free(desired+side*11,side,12,true);
   if(s==null)continue;
   const wide=half(s)>7;
   const board=place(wide?'wide':'signal',s,side,.715,0,Math.floor(S[i]/315)%75);
   if(name)board(wide?-1.93:-1.56,5.699,.157,wide?2.39:1.798,.51,paper.street(name));
  }
 }
 for(let i=0;i<directions.length;i++){
  const wanted=station(directions[i][0]),s=free(wanted,1,45);
  if(s!=null)place('gantry',s,1,.913)(-2.868,6.489,.148,4.79,1.791,paper.targets[i]);
 }

 // Segmented bend arrows on the outside shoulder of tight rural curves.
 const delta=(m0,m1)=>{const a=at(m0),b=at(m1);return Math.atan2(b.x-a.x,a.z-b.z)};
 for(let s=40;s<end-40;s+=19){
  const i=index(s);
  if(blocked[i]||kit.holes?.[i]||kit.town?.[i])continue;
  const change=delta(s,s+23)-delta(s-23,s);
  const angle=Math.atan2(sin(change),cos(change));
  if(abs(angle)<.35||abs(angle)>1.45)continue;
  const side=angle>0?-1:1;
  if(busy[i]&(side>0?2:1))continue;
  const face=place('curve',s,side,.55,angle*.29+(side<0?PI:0));
  face(0,1.236,.078,.527,.692,paper.curves[angle>0?1:0]);
 }
 // Heights and pitch are fitted to road class. Only actual divided
 // sections get double arms. Keep junction openings clear on the median.
 let lampId=0;
 for(let m=27;m<end-5;){
  const i=index(m),inside=blocked[i],isTown=kit.town?.[i]||half(m)>8.74;
  if(!inside){
   const divide=g.divider[i]>2.2&&!bridge[i]&&!kit.holes?.[i]&&
         g.divider[max(0,i-2)]>2.2&&g.divider[min(count-1,i+2)]>2.2;
   if(divide)place('island',m,0,0);
   else{
    const side=bridge[i]&&lampId%2?-1:1;
    const s=free(m,side,9,true);
    if(s!=null)place((isTown||lampId%4===2)?'street':'silver',s,side,bridge[index(s)]?.266:.643);
   }
  }
  m+=(isTown?53:bridge[i]?60:68)+4.2*sin(lampId++*2.49);
 }
 const all=[];
 for(const b of pieces.values()){
  const node=new T.Group();
  node.name='台2線・標誌與照明 '+b.k;
  for(const [key,items] of b.frames){
   const obj=new T.InstancedMesh(fixtures[key],coat,items.length);
   obj.name='TW2 '+key;
   const tint=new T.Color();
   items.forEach((mat,i)=>{
    obj.setMatrixAt(i,mat);
    // Store a common cycle offset for both approaches of this junction.
    if(mat.phase!==undefined)obj.setColorAt(i,tint.setRGB(mat.phase,1,1));
   });
   obj.instanceMatrix.needsUpdate=true;
   obj.castShadow=!mobile;obj.receiveShadow=!mobile;
   node.add(obj);
  }
  if(b.idx.length){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
   geo.setIndex(b.idx);geo.computeVertexNormals();geo.computeBoundingSphere();
   const obj=new T.Mesh(geo,print);obj.receiveShadow=!mobile;
   node.add(obj);
  }
  node.visible=false;group.add(node);all.push({node,center:b.center});
 }
 return (_dt,cam,_e,q)=>{
  const distance=(mobile?254:q===2?645:q===1?473:320)+tile*.5;
  for(const {node,center} of all){
   const x=center.x-cam.position.x,z=center.z-cam.position.z;
   node.visible=x*x+z*z<distance*distance;
  }
 };
}
