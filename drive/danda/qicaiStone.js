// Local coordinates in metres, +Z south. Geographic anchor from the public
// place listing. The bearing, dimensions and surface wear are visual estimates.
// Four face references: adson888.pixnet.net/blog/posts/14219281293.
// All surfaces, text masks and schematic diagrams are drawn here. No photo maps.
import * as T from '../vendor/three.module.min.js';
export const stoneSite=Object.freeze({x:9750.803,z:150.317,angle:-.704,halfW:1.535,halfD:1.535,height:5.32,padHalf:2.43,padRise:.115});
const {sin,cos,PI,max,min,abs}=Math,tau=2*PI;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function random(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
// Single atlas for the inset dark stone plates.  Geometry is kept separate
// from the surrounding aggregate and projects a few mm above the finish.
function plaqueAtlas(){
 const N=2048,c=document.createElement('canvas');c.width=c.height=N;
 const p=c.getContext('2d'),a=[],gold='#efcc77',soft='#c8b47e',rng=random(93);
 p.fillStyle='#1a1d25';p.fillRect(0,0,N,N);
 function panel(x,y,w,h,draw){
  const k=a.push([(x+1)/N,1-(y+h-1)/N,(x+w-1)/N,1-(y+1)/N])-1;
  p.save();p.beginPath();p.rect(x,y,w,h);p.clip();p.translate(x,y);
  const base=p.createLinearGradient(0,0,w,h);
  base.addColorStop(0,'#1f2229');base.addColorStop(.72,'#151823');base.addColorStop(1,'#242631');
  p.fillStyle=base;p.fillRect(0,0,w,h);
  p.fillStyle=gold;p.strokeStyle=gold;p.textAlign='center';p.textBaseline='middle';
  draw(w,h);p.restore();return k;
 }
 function mark(str,x,y,h,w=.97){
  p.font=h+'px "DFKai-SB","BiauKai","KaiTi","Noto Serif TC",serif';
  p.fillText(str,x,y,h*w);
 }
 function vert(s,x,y,h,k=.88){
  for(let i=0;i<s.length;i++)mark(s[i],x,y+h*(i+.5),h*k);
 }
 function line(path,width=2,tint=soft){
  p.beginPath();p.strokeStyle=tint;p.lineWidth=width;p.lineJoin='round';
  for(let i=0;i<path.length;i++){const [x,y]=path[i];if(!i)p.moveTo(x,y);else p.lineTo(x,y)}
  p.stroke();
 }
 function title(s,x,y,h){
  p.font=h+'px "DFKai-SB","BiauKai","Noto Serif TC",serif';p.fillStyle=soft;p.fillText(s,x,y);
 }
 const name=[...'光華復旦'].map((ch,i)=>panel(3+490*i,4,482,482,(w,h)=>{
  p.translate(w*.5,h*.507);p.rotate(-.046+sin(8*i)*.018);p.transform(1,0,-.03,1,0,0);
  p.shadowColor='#705221';p.shadowOffsetY=3;p.shadowBlur=2;mark(ch,0,0,402);
 }));
 const owner=panel(5,496,207,942,()=>{
  vert('臺灣電力公司',151,19,99,.93);
  vert('新東西輸電線路工程竣工紀念',53,20,63,1.33);
 });
 const dated=[...'中華民國八十七年十月'].map((ch,i)=>panel(222+118*(i%5),494+Math.floor(i/5)*139,114,134,(w,h)=>mark(ch,w*.5,h*.5,101)));
 const sig=[...'李登輝'].map((ch,i)=>panel(224+183*i,777,176,202,(w,h)=>mark(ch,w*.5,h*.49,153)));
 const seal=panel(225,987,169,169,(w,h)=>{
   p.strokeStyle=soft;p.lineWidth=6;p.strokeRect(12,12,w-24,h-24);
   // Seal-sized engraved wear, without a facsimile of the seal.
   for(let i=0;i<100;i++)p.fillRect(20+122*rng(),20+123*rng(),4+rng()*5,2+rng()*12);
 });
 const map=panel(829,496,571,688,()=>{
   const shore=[[391,50],[425,76],[460,83],[421,140],[411,201],[380,253],[358,328],[319,397],[290,476],[260,527],[237,580],[218,558],[215,500],[184,465],[147,431],[139,382],[159,317],[189,273],[207,224],[260,166],[288,118],[333,94],[368,84],[391,50]];
   line(shore,3.5);line([[121,328],[108,340],[116,354],[128,346],[121,328]],2);
   // Schematic Taiwan outline and abstract linework, not a utility map.
   for(const path of [[[402,98],[334,125],[270,201],[241,267],[183,329],[175,403],[217,465],[238,511]],[[382,111],[295,187],[273,231],[198,316],[192,386],[232,456]],[[194,341],[248,295],[323,298],[384,182]],[[344,122],[393,140],[398,188],[347,278],[278,431],[210,456]]]){
    line(path,2);p.fillStyle=soft;
    for(const q of path){p.beginPath();p.arc(q[0],q[1],4,0,tau);p.fill()}
   }
   title('臺灣輸電幹線分佈圖',285,639,34);
 });
 const profile=panel(1410,496,623,688,()=>{
  line([[66,63],[66,480],[562,480]],2.2);
  for(let k=1;k<10;k++)line([[66+47*k,480],[66+47*k,492]],2.4);
  for(let k=1;k<=6;k++)line([[58,480-62*k],[72,480-62*k]]);
  line([[90,386],[121,356],[139,382],[160,319],[180,318],[205,258],[215,253],[253,134],[277,142],[299,86],[324,117],[361,167],[380,251],[402,267],[414,336],[431,334],[444,371],[469,415],[477,452],[508,459],[525,477]],3.4);
  title('大觀',115,334,26);title('鳳林',534,432,26);
  title('大觀、明潭－鳳林 345kV 輸電線路',311,555,29);title('線路標高示意圖',311,626,35);
 });
 const rear=panel(811,1197,1219,829,()=>{
   p.scale(1,.6667);
   vert('台灣電力公司新東西輸電線路工程紀要',1146,229,44);
   // The inscription's column widths and negative spaces are visible
   // in the references. Unreadable text remains abstract incisions.
   for(let i=0;i<23;i++){
    let rows=i===22?12:i===21?25:i===20?30:i===19?34:43;
    const x=1070-i*44,top=i<19?65:i===19?155:1154-rows*24;
    for(let j=0;j<rows;j++){
     const y=top+j*25;
     p.fillStyle='rgba(204,187,138,'+(.34+.61*rng())+')';
     for(let l=0;l<6;l++){
      const b=rng()>.53;p.fillRect(x+rng()*13,y+rng()*13,b?7:3,b?3:9);
     }
    }
   }
 });
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 return {name,owner,dated,sig,seal,map,profile,rear,uv:a,t};
}
// CPU meshes are batched by material. Stone stain coordinates remain local,
// so changing viewpoint and driving into the area cannot resample the weathering.
function speckles(){
 // A sub-centimetre exposed-aggregate mix, painted from random stone
 // fragments in a tileable field. Mip levels filter the irregular flecks.
 const n=512,rng=random(352),v=new Uint8Array(n*n);
 for(let i=0;i<v.length;i++)v[i]=121+35*rng();
 for(let i=0;i<31700;i++){
  const x=rng()*n,y=rng()*n,c=rng(),tone=c<.32?5+44*rng():c<.69?173+79*rng():65+76*rng();
  const a=rng()*tau,u=sin(a),w=cos(a),rx=.78+rng()*2.26,ry=rx*(.38+.57*rng());
  for(let j=Math.floor(y-3);j<=y+3;j++)for(let k=Math.floor(x-3);k<=x+3;k++){
   const l=k-x,t=j-y;if(((l*u+t*w)/rx)**2+((l*w-t*u)/ry)**2>1+.26*(rng()-.5))continue;
   v[(j&511)*n+(k&511)]=min(255,tone*(.82+.28*rng()));
  }
 }
 const t=new T.DataTexture(v,n,n,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
 t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;
}
function aggregate(U,coarse,aggregateMap){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.81,metalness:.02});
 if(!U?.billow||!U?.grit)return material;
 material.customProgramCacheKey=()=>'qicai-stone-6-'+coarse;
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{mineralQS:{value:aggregateMap},chipStone:U.grit,patinaStone:U.billow,rainStone:U.wet});
  s.vertexShader='varying vec3 pointStone;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npointStone=position;');
  s.fragmentShader='varying vec3 pointStone;uniform sampler2D mineralQS,chipStone,patinaStone;uniform float rainStone;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 qsP=pointStone;
    vec2 qsUV=qsP.xz+vec2(.86,-.78)*qsP.y;
    vec3 qsGrain=texture2D(chipStone,qsUV*1.64).rgb;
    vec3 qsLayer=texture2D(chipStone,mat2(.84,-.55,.55,.84)*qsUV*.38).rgb;
    vec3 qsTint=texture2D(patinaStone,qsUV*.26).rgb;
    float qsBroad=texture2D(patinaStone,qsP.xz*1.31+vec2(.04,-.09)*qsP.y).r;
    float qsWick=texture2D(chipStone,(qsP.xz+vec2(.04,-.04)*qsP.y)*.53).g;
    float qsBlemish=clamp(.6*qsBroad+.32*qsWick+.23*qsTint.g,0.,1.);
    float qsRain=smoothstep(.51,.78,qsBlemish);
    float qsSalt=texture2D(mineralQS,qsUV*1.069).r;
    float qsPepper=texture2D(mineralQS,mat2(.89,.45,-.45,.89)*qsUV*1.95).r;
    float qsChip=clamp(.90+1.22*(qsSalt-.5)+.65*(qsPepper-.5)+.35*(qsGrain.r-.46)+.19*(qsLayer.g-.5),.13,1.68);
    float qsCrust=clamp(1.0+.48*(qsLayer.r-.5)+.68*(qsTint.r-.5)+.45*(qsGrain.b-.55),.45,1.37);
    float qsSoak=1.-smoothstep(.1,.77,qsP.y+.22*(qsTint.r-.5));
    float qsDrip=.46*smoothstep(2.96,3.99,qsP.y)+.52*(1.-smoothstep(.82,1.68,qsP.y));
    diffuseColor.rgb*=mix(qsCrust,qsChip,${coarse?'0.86':'0.14'});
    diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.40,.31),qsRain*(.20+qsDrip));
    diffuseColor.rgb*=1.-.19*rainStone-.25*qsSoak-.10*qsRain;
    float qsLight=clamp(.89+.28*qsTint.b-.11*qsTint.r,.7,1.15);
    diffuseColor.rgb*=qsLight;
  `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.84+.21*(qsLayer.g-.5)-.34*rainStone-.09*qsRain,.3,.96);
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 qsX=dFdx(-vViewPosition),qsY=dFdy(-vViewPosition);
    vec3 qsU=cross(qsY,normal),qsV=cross(normal,qsX);
    float qsDet=dot(qsX,qsU);
    float qsRelief=.0011*qsChip+.0014*qsCrust;
    vec3 qsSlope=(qsU*dFdx(qsRelief)+qsV*dFdy(qsRelief))*sign(qsDet)/max(1.e-9,abs(qsDet));
    normal=normalize(normal-qsSlope*inversesqrt(1.+15.*dot(qsSlope,qsSlope)));
  `);
 };
 return material;
}
function batch(node,title,mat,uvs){
 const xyz=[],colors=[],st=[],index=[];
 function quad(a,b,c,d,tint,chart=-1){
  const p=xyz.length/3,clr=new T.Color(tint);
  for(const q of [a,b,c,d]){xyz.push(...q);colors.push(clr.r,clr.g,clr.b)}
  index.push(p,p+1,p+2,p,p+2,p+3);
  if(uvs){
   const [l,b,r,t]=uvs[chart];st.push(l,b,r,b,r,t,l,t);
  }
 }
 function complete(){
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  m.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(uvs)m.setAttribute('uv',new T.Float32BufferAttribute(st,2));
  m.setIndex(index);m.computeVertexNormals();m.computeBoundingSphere();
  const item=new T.Mesh(m,mat);item.castShadow=item.receiveShadow=true;item.name=title;node.add(item);
 }
 return {quad,complete};
}
function body(node,U){
 const rng=random(916),tex=plaqueAtlas();
 const mix=speckles(),lit=aggregate(U,true,mix),crete=aggregate(U,false,mix);
 const polished=new T.MeshStandardMaterial({vertexColors:true,metalness:.17,roughness:.39});
 const bronze=new T.MeshStandardMaterial({vertexColors:true,metalness:.58,roughness:.47});
 const gold=new T.MeshStandardMaterial({color:0xffffff,map:tex.t,metalness:.075,roughness:.39,bumpMap:tex.t,bumpScale:-.0017});
 const marble=batch(node,'洗石子・錐台與壓頂',lit),cast=batch(node,'水泥台・風化邊緣',crete),reveal=batch(node,'花崗石嵌槽',polished),strut=batch(node,'基座墊片',bronze),ink=batch(node,'光華復旦・四面銘板',gold,tex.uv);
 const rotate=(x,y,z,i)=>[[x,y,z],[z,y,-x],[-x,y,-z],[-z,y,x]][i];
 function block(pool,y0,y1,r0,r1,tint,bevel=0){
  const rings=bevel?[[y0,r0-bevel],[y0+bevel,r0],[y1-bevel,r1],[y1,r1-bevel]]:[[y0,r0],[y1,r1]];
  for(let j=1;j<rings.length;j++){
   const [a,u]=rings[j-1],[b,v]=rings[j];
   for(let i=0;i<4;i++){
    pool.quad(rotate(-u,a,u,i),rotate(u,a,u,i),rotate(v,b,v,i),rotate(-v,b,v,i),tint);
   }
  }
  const y=y1,r=r1-bevel,l=r0-bevel;
  pool.quad([-r,y,r],[r,y,r],[r,y,-r],[-r,y,-r],tint);
  pool.quad([-l,y0,-l],[l,y0,-l],[l,y0,l],[-l,y0,l],tint);
 }
 block(cast,-.30,.115,2.43,2.43,0xa29f98,.013);
 block(marble,.112,.386,1.535,1.535,0x89847e,.012);
 block(reveal,.383,.557,1.32,1.32,0x50483e,.008);
 block(marble,.553,.803,1.498,1.498,0xafaba4,.008);
 for(let i=0;i<4;i++){
  for(const x of [-1.389,-1.255,-.711,-.315,.048,.721,1.204,1.365]){
   const w=.012+rng()*.022;
   const shift=.03*(rng()-.5);
   const p=(u,v,h)=>rotate(x+u+v*shift,.386+v*.177,1.44+h,i);
   strut.quad(p(-w,0,0),p(w,0,0),p(w,1,0),p(-w,1,0),0x866750);
   for(const s of [-1,1])strut.quad(p(s*w,0,s>0?0:-.151),p(s*w,0,s>0?-.151:0),p(s*w,1,s>0?-.151:0),p(s*w,1,s>0?0:-.151),0x5e4b3a);
  }
 }
 // Main taper. Every slab is mounted on the inclined face itself.
 const low=.801,high=3.984,r0=1.138,r1=.625;
 block(marble,low,high,r0,r1,0xc3bdb4,.006);
 block(reveal,high-.002,4.057,.557,.557,0x39322c);
 block(marble,4.055,4.237,.69,.69,0xb9b4ae,.006);
 block(reveal,4.235,4.333,.559,.559,0x4d433c);
 block(marble,4.332,4.516,.69,.69,0xb9b4ae,.006);
 function plate(i,x,y,w,h,map){
  const r=v=>r0+(r1-r0)*(v-low)/(high-low);
  const grid=(u,v,z)=>rotate(x+u*w*.5,y+v*h*.5,r(y+v*h*.5)+z,i);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const ring=z=>corners.map(([a,b])=>grid(a,b,z));
  const A=ring(-.001),B=ring(.018);
  for(let k=0;k<4;k++){
   const l=(k+1)%4;reveal.quad(A[k],A[l],B[l],B[k],0x393839);
  }
  ink.quad(...B,0xffffff,map);
 }
 tex.name.forEach((id,i)=>plate(0,-.019,3.418-i*.603,.515,.517,id));
 plate(0,.434,2.994,.218,1.376,tex.owner);
 tex.dated.forEach((id,i)=>plate(0,-.604,2.398-i*.135,.103,.114,id));
 [...tex.sig,tex.seal].forEach((id,i)=>plate(0,-.399,1.999-i*.204,.155,.178,id));
 plate(1,0,2.465,.706,.815,tex.map);
 plate(2,0,2.587,1.06,1.42,tex.rear);
 plate(3,0,2.433,.735,.774,tex.profile);
 for(const b of [marble,cast,reveal,strut,ink])b.complete();
}
function crown(node){
 const shiny=new T.MeshStandardMaterial({metalness:.68,roughness:.23,color:0xedeee9,envMapIntensity:1.68});
 const underside=new T.MeshStandardMaterial({metalness:.61,roughness:.33,color:0x9b9e9f,envMapIntensity:1.34});
 const hub=new T.Group();hub.position.y=4.892;hub.name='光華復旦・環球雕塑';node.add(hub);
 function item(geo,mat,x=0,y=0,z=0){
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;hub.add(mesh);return mesh;
 }
 const shaft=(a,b,d)=>{
  const v=b.clone().sub(a),m=a.clone().lerp(b,.5);
  const rod=item(new T.CylinderGeometry(d,d,v.length(),10),underside,m.x,m.y,m.z);
  rod.quaternion.setFromUnitVectors(vec(0,1,0),v.normalize());
 };
 item(new T.CylinderGeometry(.127,.167,.09,20),underside,0,-.35);
 shaft(vec(0,-.35,0),vec(0,.312,0),.016);
 item(new T.SphereGeometry(.139,40,24),shiny);
 // Rolled metal bands are planar through their thickness. The two ends
 // separate across a pointed seam with a broad, polished shoulder.
 for(let i=0;i<3;i++){
  const arc=new T.Shape(),phase=i*2.0944-.04;
  const b=i===0?.408:.426;
  arc.moveTo(b*.97,-.027);
  arc.absarc(0,0,b,.048,PI-.062,false);
  arc.lineTo(-.491,.013);arc.lineTo(-.35,-.118);
  arc.lineTo(-.242,.025);arc.lineTo(-b+.128,.025);
  arc.absarc(0,0,b-.131,PI-.077,.05,true);
  arc.lineTo(.285,-.023);arc.closePath();
  const profile=new T.ExtrudeGeometry(arc,{depth:.047,curveSegments:36,bevelSegments:2,steps:1,bevelSize:.003,bevelThickness:.0024});
  profile.translate(0,0,-.0235);
  const part=item(profile,[shiny,underside]);
  part.rotation.order='YXZ';part.rotation.set(.47,phase,.32);
  shaft(vec(0,0,0),vec(.306*cos(phase),.063,-.306*sin(phase)),.009);
  const outer=item(profile,[shiny,underside]);
  outer.rotation.order='YXZ';outer.rotation.set(-.29,phase+.12,PI+.12);
  outer.scale.setScalar(.925);
 }
}
export function qicaiStone(group,g,U,sites){
 const {x,z,angle}=stoneSite,y=g.landHeight(x,z);
 const node=new T.Group();node.name='七彩湖・光華復旦';
 node.position.set(x,y,z);node.rotation.y=angle;
 g.qicaiStone={...stoneSite,y};
 body(node,U);crown(node);
 group.add(node);sites.push([node,2150**2]);return node;
}
