// D6152. Map origin and azimuth from OSM way 428384147 (ODbL 1.0).
// Facade reconstruction by observation of the remodelled station, Oct 2022.
// Heights are relative to the existing road, not the listed elevation.
import * as T from '../vendor/three.module.min.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {foliageSheets} from '../danda/dandaBiomes.js';
import {gustSource,gustUniforms} from '../ride/gust.js';
import {mobile} from '../mobile.js';
import {atRoad} from '../taroko/passWorks.js';
const roadId='is-cross8_4237_4591',X=-38247.24,Z=100438.288,Y=2336.055;
const angle=Math.atan2(6.7468,14.7387),c=Math.cos(angle),s=Math.sin(angle);
const local=(x,z)=>[(x-X)*c-(z-Z)*s,(z-Z)*c+(x-X)*s];
const around=(x,z)=>Math.abs(x-X)<61&&Math.abs(z-Z)<64;
function clearance(x,z){
 if(!around(x,z))return false;
 const [u,v]=local(x,z);
 return u>-10.1&&u<10.4&&v>-33&&v<23
}
function apron(x,z,h){
 if(!around(x,z))return h;
 const [u,v]=local(x,z);
 if(u< -11||u>19||v< -42||v>32)return h;
 const b=Math.max(u-12,-v-35,v-25,(-u-9.25)*4,0),t=Math.min(1,b/7);
 const y=Y-.48-Math.max(0,v-13)*.047;
 return h+(y-h)*(1-t*t*(3-2*t))
}
function build(group,g,U){
 const root=new T.Group();
 root.name='台8 關原站 D6152';root.position.set(X,Y,Z);root.rotation.y=angle;
 const bins=new Map(),V=(x,y,z)=>new T.Vector3(x,y,z);
 const chalk=0xe6e5db,steel=0x8e969b,smoke=0x3b4242,coal=0x22272a,blue=0x0963ad,red=0xd33c3d,brown=0x654b3d;
 const cold=0xbfc3bd;
 function put(k,geo,color){
  const col=new T.Color(color),n=geo.attributes.position.count,arr=new Float32Array(n*3);
  for(let i=0;i<n;i++)col.toArray(arr,i*3);
  geo.setAttribute('color',new T.BufferAttribute(arr,3));
  if(!bins.has(k))bins.set(k,[]);
  bins.get(k).push(geo.index?geo.toNonIndexed():geo)
 }
 function box(k,color,x,y,z,w,h,l,ry=0){
  put(k,new T.BoxGeometry(w,h,l).rotateY(ry).translate(x,y,z),color)
 }
 const line=(k,color,a,b,r,n=7)=>{
  const A=V(...a),B=V(...b),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize());
  put(k,new T.CylinderGeometry(r,r,A.distanceTo(B),n).applyQuaternion(q).translate(...A.lerp(B,.5).toArray()),color)
 };
 // Registration with every road cross section, including width and gradient.
 const r=g.lookup.get(roadId),side=[];
 for(let i=778;i<=787;i++){
  const f=atRoad(r,i),[x,y,z]=f.pt(-f.w,.045),[u,v]=local(x,z);
  side.push([u,y-Y,v])
 }
 const pav=new T.BufferGeometry(),pos=[],uv=[],idx=[];
 for(const [u,h,v]of side){
  const k=pos.length/3;
  for(const [x,y]of [[u,h],[-7.18,.023],[9.7,.023]]){
   pos.push(x,y,v);uv.push(x/3,v/3)
  }
  if(k)for(const j of [k,k+1])idx.push(j-3,j,j-2,j-2,j,j+1)
 }
 pav.setAttribute('position',new T.Float32BufferAttribute(pos,3));pav.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 pav.setIndex(idx);pav.computeVertexNormals();put('apron',pav,0xafaca3);
 // Join each end of the inclined apron to the terrain including the narrow
 // road-side wedge. Avoid a raised straight lip over the sloped entrance.
 for(const [u,h,v]of [side[0],side.at(-1)]){
  const cap=new T.BufferGeometry(),a=[],uv=[];
  const end=(x,y)=>{a.push(x,y,v);uv.push(x,y)};
  for(const [l,lo,r,ro]of [[u,h,-7.18,.023],[-7.18,.023,9.7,.023]]){
   end(l,lo);end(l,-3.2);end(r,ro);end(r,ro);end(l,-3.2);end(r,-3.2)
  }
  cap.setAttribute('position',new T.Float32BufferAttribute(a,3));cap.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  cap.computeVertexNormals();put('base',cap,0x7e807a);
 }
 box('wall',0x747571,9.646,-2,side[0][2]+26.94,.099,4.024,53.92);
 // The station's southwest entrance has a trench drain and a planted divider.
 for(const x of [-7.05,8.72]){
  box('metal',smoke,x,.032,-5.3,.185,.012,53.4);
  for(let j=-134;j<91;j++)box('metal',steel,x,.041,j*.235,.186,.013,.025)
 }
 box('wall',0x807d77,-7.375,.131,-1,.93,.214,13.8);
 box('wall',0x4c4439,-7.375,.244,-1,.79,.021,13.65);
 // The current forecourt has a leafy crown over the concrete divider.
 // Flat blades use the same original branch sheets and wind field as the gorge.
 const leaf=(a,t,b,w,h,p,k)=>{
  const geo=new T.PlaneGeometry(w,h,1,2).translate(0,h/2,0).rotateX(b).rotateY(t).translate(...a);
  const uv=geo.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setXY(j,(k+.01+.98*uv.getX(j))*.25,.505+.49*uv.getY(j));
  put('leaf',geo,p)
 };
 for(let i=0;i<52;i++){
  const h=.36+.138*Math.sin(i*2.13);
  for(let j=0;j<4;j++)leaf([-7.375,.235,i*.25-7.38],j*1.512+i*.72,.684,.53,h+.21,[0x96a78e,0x989e8a,0x727b6b,0xa8ad89][i%4],i%2)
 }
 const wood=0x685746,base=[-7.375,.247,-2.722],fork=[-7.708,2.31,-2.736];
 line('wall',wood,base,fork,.131,9);
 const crown=[-7.864,4.527,-2.554];
 line('wall',wood,fork,crown,.088,9);
 for(let i=0;i<14;i++){
  const phase=i*2.399,extent=1.039+.65*Math.sin(i*.468+.48)**2;
  const a=[-7.707-.149*i/14,2.32+i*.154,-2.734+.18*i/14];
  const b=[a[0]-.25+Math.min(.06,Math.sin(phase)*extent*.64),a[1]+1.47,a[2]+Math.cos(phase)*extent*.685];
  const tip=[a[0]-.23+Math.sin(phase)*extent,b[1]+(Math.sin(phase)>.02?Math.max(6.33-b[1],1.414):1.354),a[2]+Math.cos(phase)*extent];
  if(tip[0]>-7.34)b[1]=Math.max(b[1],5.88);
  b[0]=Math.max(-8.03,b[0]);b[1]=Math.max(4.68,b[1]);tip[1]=Math.max(5.33,tip[1]);
  line('wall',wood,a,b,.051);line('wall',wood,b,tip,.033);
  for(let j=0;j<9;j++){
   const k=phase+j*2.397,h=.52+.179*Math.sin(j*.64+.99);
   const to=[tip[0]+h*Math.cos(k),tip[1]+.296*Math.sin(j*2.2),tip[2]+h*Math.sin(k)];
   line('wall',wood,tip,to,.016,4);
   for(let f=0;f<3;f++)leaf(to,k+f*2.093,.85+.454*Math.sin(k+f),.83,1.1+.28*Math.cos(f+k),[0xd9d5a7,0xb5bc99,0xbcb896,0x9d9d84][(i+j)%4],j%2)
  }
 }
 // White fuel lane bay edges. The sectioned slab underneath carries its own roughness.
 for(const x of [-5.79,-3.82,-1.32,1.03])box('wall',chalk,x,.033,0,.071,.008,18.7);
 for(const z of [-9.32,9.32])for(const x of [-4.805,-.145])box('wall',chalk,x,.033,z,2,.008,.074);
 // Low service room with plinth, ribbed siding, recessed sales windows and louvres.
 box('wall',0x747473,4.96,.135,0,6.42,.24,29.54);
 box('wall',0xc4bca8,5.35,1.59,0,5.19,2.79,29);
 box('wall',0x8b8a87,4.89,3.024,0,6.68,.409,29.68);
 box('wall',0xbebeb7,4.9,3.242,0,6.72,.043,29.72);
 for(const d of [-1,1]){
  const z=d*14.5;
  for(let j=0;j<=66;j++)box('wall',0xacaa9b,2.79+j*.077,1.595,z,.016,2.74,.045);
  box('metal',coal,5.4,1.28,z+ d*.047,1.54,2.1,.069);
  for(let j=0;j<29;j++)box('metal',0x555854,5.4,.267+j*.072,z+d*.1,1.46,.031,.066);
  for(const y of [3.64,4.026])line('metal',steel,[1.84,y,d*14.57],[7.96,y,d*14.57],.028);
  for(const x of [1.84,4.88,7.96])line('metal',steel,[x,3.22,d*14.57],[x,4.06,d*14.57],.033);
  for(const x of [1.84,7.96]){
   for(const y of [3.64,4.026])line('metal',steel,[x,y,0],[x,y,d*14.57],.029);
   for(let i=0;i<6;i++)line('metal',steel,[x,3.22,d*i*2.43],[x,4.06,d*i*2.43],.031)
  }
 }
 for(const z of [-6,-3,0,3,6]){
  box('metal',0x63584b,2.69,1.51,z,.23,2.572,2.995);
  box('glass',0x314041,2.545,1.48,z,.064,2.296,2.846);
  box('metal',cold,2.497,2.06,z,.044,.06,2.85);
  box('metal',cold,2.497,1.48,z,.044,2.29,.061);
  box('metal',0x873735,2.394,2.694,z,.605,.177,2.985)
 }
 // Canopy fascia bounds. 4.3 m clear as on the circular sign; columns are stone clad.
 const x0=-2.62;
 box('wall',0xc4c6c4,x0,4.475,0,8.94,.272,18.68);
 box('wall',0xd1d1c8,2.235,4.326,0,1.56,.191,15.38);
 for(const [y,h,col] of [[4.665,.708,blue],[5.116,.195,chalk],[5.36,.296,red]]){
  for(const d of [-1,1]){
   box('metal',col,x0,y,d*9.38,9.023,h,.101);
   box('metal',col,x0+4.46*d,y,0,.102,h,18.654);
   box('metal',col,2.4,y-.354,d*7.687,1.1,h,.092)
  }
 }
 box('metal',steel,x0,5.52,0,9.054,.041,18.877);
 for (const z of [-7.74,0,7.74]){
  box('wall',0x595954,x0,2.231,z,.675,4.184,.627);
  for(const s of [-1,1])box('metal',steel,x0+s*.316,2.25,z,.042,4.11,.65);
  box('wall',0xa4a8a6,x0,4.305,z,8.799,.117,.34)
 }
 box('wall',0xaeb1ac,x0,4.298,0,.7,.194,18.6);
 for(const x of [-4.981,-.179])for(const z of [-6.38,-2,2,6.38]){
  box('metal',steel,x,4.313,z,.407,.075,.743);
  box('light',0xfff8e7,x,4.266,z,.346,.047,.673)
 }
 box('wall',blue,x0,.102,0,1.436,.164,17.324);
 box('wall',0x777b7d,x0,.194,0,1.389,.025,17.205);
 for (const z of [-4.54,4.54]){
  box('metal',smoke,x0,1.063,z,.715,1.748,1.441);
  box('metal',chalk,x0,1.452,z,.831,.707,1.339);
  box('metal',blue,x0,2.119,z,.846,.309,1.535);
  for (const d of [-1,1]){
   const fx=x0+d*.426;
   box('glass',coal,fx,1.484,z,.033,.37,.87);
   box('metal',blue,fx,.563,z,.019,.425,1.303);
   for(const p of [-1,1]){
    const chain=[[fx,2.035,z+p*.668],[fx+.096*d,1.937,z+p*.917],[fx+.16*d,.73,z+p*.983],[fx+.206*d,.528,z+p*.812],[fx+.126*d,1.201,z+p*.636]];
    for(let j=1;j<chain.length;j++)line('wall',coal,chain[j-1],chain[j],.029);
    line('metal',p===1?0x007c98:0x953332,chain[4],[fx,1.063,z+p*.534],.06)
   }
  }
 }
 // Timber-clad tower with exposed telecom superstructure visible above the lettering.
 const mastZ=1.47;
 for(const a of [-1,1])for(const b of [-1,1]){
  const u=x0+a*.603,v=mastZ+b*.603;
  line('metal',smoke,[u,5.55,v],[u,11.07,v],.056);
  for(let j=0;j<5;j++){
   const base=5.56+j*1.05;
   line('metal',steel,[u,base,v],[x0+.603*b,base+1.045,mastZ-.603*a],.032);
   line('metal',smoke,[u,base,v],[x0+.603*b,base,mastZ-.603*a],.035)
  }
 }
 for(let j=0;j<8;j++){
  const t=j*Math.PI/4,px=x0+Math.sin(t)*1.083,pz=mastZ+Math.cos(t)*1.083;
  line('metal',steel,[x0,10,pz+(mastZ-pz)*.52],[px,9.93,pz],.034);
  box('metal',cold,px,10.424+(j%3)*.16,pz,.233,1.65,.172,t);
  line('metal',smoke,[px,9.184,pz],[px,11.452,pz],.024);
 }
 line('metal',steel,[x0-.58,8.4,mastZ],[-6.64,5.63,mastZ],.016);
 line('metal',steel,[x0+.58,8.4,mastZ],[1.48,5.63,mastZ],.016);
 box('wall',0x46352e,x0,7.092,mastZ,1.32,3.05,1.32);
 for(let j=0;j<26;j++){
  const k=[0x866857,0x907565,0x94786a,0xa28068][j%4];
  box('wall',k,x0,5.63+.117*j,mastZ,1.373,.102,1.373)
 }
 // The documented information board in the planted strip and the altitude plaque at the southeast end.
 for(const x of [-7.639,-6.987])line('metal',steel,[x,.226,5.55],[x,4.066,5.55],.033);
 for(let j=0;j<10;j++){
  const a=t=>[-7.313+.326*Math.cos(t*Math.PI/10),4.066+.326*Math.sin(t*Math.PI/10),5.55];
  line('metal',steel,a(j),a(j+1),.033)
 }
 for(const x of [-5.86,-3.34])line('wall',brown,[x,-.11,19.82],[x,1.727,19.82],.071);
 for(let i=0;i<6;i++)box('wall',brown,-4.6,.61+i*.183,19.82,2.446,.174,.085);
 const cv=typeof document==='undefined'?null:document.createElement('canvas');
 if(cv){
  cv.width=2048;cv.height=2048;
  const ctx=cv.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';
  function panel(text,x,y,z,w,h,ry,l,b,sx,sy,col='#ffffff',pct=.8,bg=null){
   if(bg){ctx.fillStyle=bg;ctx.fillRect(l,b,sx,sy)}
   ctx.font='bold '+Math.round(sy*pct)+'px "Microsoft JhengHei",sans-serif';
   ctx.fillStyle=col;ctx.fillText(text,l+.5*sx,b+.52*sy,sx*.967);
   const pg=new T.PlaneGeometry(w,h).rotateY(ry).translate(x,y,z),a=pg.attributes.uv;
   for(let i=0;i<a.count;i++)a.setXY(i,(l+1+a.getX(i)*(sx-2))/2048,1-(b+1+(1-a.getY(i))*(sy-2))/2048);
   put('letters',pg,0xffffff)
  }
  for(const d of [-1,1]){
   const ry=d===1?0:Math.PI;
   for(const [j,ch] of ['關','原','站'].entries())panel(ch,x0,8.031-.96*j,mastZ+d*.704,1.1,.974,ry,0,j*346,365,338);
   panel('中      油',x0-2.48*d,4.655,d*9.449,3.246,.705,ry,390,0,960,210);
   panel('4.3',x0,4.66,d*9.45,.45,.3,ry,405,243,251,159,'#21272b');
   put('metal',new T.CircleGeometry(.275,32).rotateY(ry).translate(x0,4.66,d*9.443),chalk);
   put('metal',new T.RingGeometry(.27,.33,40).rotateY(ry).translate(x0,4.66,d*9.444),red);
   for(const [j,[name,col]]of [['95無鉛','#847040'],['92無鉛','#722049'],['柴油','#11689c']].entries()){
    panel(name,x0,2.728-j*.252,d*8.069,.724,.248,ry,390,454+j*134,380,127,'#fff',.69,col)
   }
  }
  // Outside information boards. Tariffs are intentionally blank.
  for(const [j,caption] of ['台灣中油股份有限公司','關原站  9–18','客服專線 1912','CUP&GO','95 無鉛','92 無鉛','超級柴油'].entries()){
   const y=3.934-j*.327;
   box('metal',smoke,-7.313,y,5.55,1.167,.298,.072);
   panel(caption,-7.313,y,5.599,1.152,.284,0,1370,j*133,655,124,j<3?'#263740':'#fff',.7,['#e1e0d8','#e1e0d8','#e1e0d8','#d07236','#796342','#87204c','#19709d'][j]);
  }
  for(const [j,text]of ['台灣最高加油站','海拔 2374 公尺','中油關原站'].entries())
   panel(text,-4.6,1.361-j*.293,19.88,2.173,.292,0,0,1120+j*216,1450,195);
 }
 function material(k){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:k==='glass'?.185:k==='metal'?.425:.885,metalness:k==='metal'?.295:k==='glass'?.35:0});
  if(k==='leaf'){
   m.side=T.DoubleSide;m.map=foliageSheets(mobile);m.alphaTest=.245;
   m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,gustUniforms);
    sh.vertexShader=gustSource+sh.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 gwRoot=(modelMatrix*vec4(-7.375,.23,-2.722,1.)).xyz;
     vec3 gwPoint=(modelMatrix*vec4(position,1.)).xyz;
     transformed+=windMotion(gwRoot,gwPoint,.31+.10*uv.y,1.)*mat3(modelMatrix);
    `)
   }
  }
  if(k==='base')m.side=T.DoubleSide;
  if(k==='light'){m.emissive.setHex(0xfff4d1);m.emissiveIntensity=.446}
  if(k==='letters'){
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;m.map=tex;m.alphaTest=.415;m.roughness=.58
  }
  if((k==='wall'||k==='apron')&&U?.grit&&U?.wet){
   m.onBeforeCompile=sh=>{
    sh.uniforms.stationWet=U.wet;sh.uniforms.stationGrit=U.grit;
    sh.vertexShader='varying vec3 stationP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstationP=position;');
    sh.fragmentShader='varying vec3 stationP;uniform float stationWet;uniform sampler2D stationGrit;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 siteUV=stationP.xz+stationP.y*vec2(.246,.84);
      float siteNoise=texture2D(stationGrit,siteUV*.162).x*.6+texture2D(stationGrit,siteUV*2.4).b*.4;
      diffuseColor.rgb*=mix(.673,1.308,siteNoise)*(1.-stationWet*.197);
      ${k==='apron'?`
       vec2 joint=abs(fract((siteUV+vec2(.71,.43))/vec2(3.354,4.943))-.5);
       float crack=1.-smoothstep(.0008,.0039,min(joint.x,joint.y));
       float lanes=exp(-pow(abs(abs(stationP.x+2.54)-2.93)*1.255,2.));
       diffuseColor.rgb*=1.-.337*crack-.108*lanes;
      `:''}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-.342*stationWet,.24,.977);')
   };
   m.customProgramCacheKey=()=>('guanyuan-2022-'+k)
  }
  return m
 }
 for(const [k,list] of bins){
  const geo=mergeGeometries(list,false);geo.computeBoundingSphere();
  const out=new T.Mesh(geo,material(k));
  out.name='D6152 '+k;out.castShadow=k==='wall'||k==='metal'||k==='leaf';out.receiveShadow=true;
  root.add(out)
 }
 group.add(root);return root
}
export function guanyuan(group,g,U){
 const oldPark=g.parkClear,oldY=g.apronY;
 g.parkClear=(x,z)=>clearance(x,z)||!!oldPark?.(x,z);
 g.apronY=(x,z,y)=>apron(x,z,oldY?oldY(x,z,y):y);
 // No original building for 428384147 in towns/-120_313.json.
 // Do not remove its two unrelated neighbours or the separate public toilet.
 let node;
 return (dt,cam)=>{
  const {x,z}=cam.position,near=(x-X)**2+(z-Z)**2<1080**2;
  if(near&&!node&&g.lookup?.has(roadId))node=build(group,g,U);
  if(node)node.visible=near
 }
}



