// 馬槽橋 • 臺 2 甲 • E032. Section coordinates are metres from the road centre.
// References and inferred dimensions are listed in 製作資料/macao/bridge_sources.md.
import * as T from '../vendor/three.module.min.js';
import {mineralFinish} from './mineral.js';

const V=T.Vector3, up=new V(0,1,0), {sin,cos,PI,floor,abs,min,max}=Math;
const clamp=x=>min(1,max(0,x)), mix=(a,b,t)=>a+(b-a)*t;
const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
const station=[352,584], mid=468, spring=67;
const color=(hex,k=1)=>new T.Color(hex).multiplyScalar(k);
const sid=[-1,1];
const helmetStudy=!!globalThis.document?.documentElement?.hasAttribute('data-helmet-trial');

// Runoff, porous concrete and oxidised enamel use the unused blue channel
// in the relief tile. Projection follows the span, continuous across welds.
function patina(mat,a,b,enamel){
 const axis=b.clone().sub(a);axis.y=0;axis.normalize();
 mat.defines.BRIDGE_ENAMEL=enamel?1:0;
 mat.onBeforeCompile=s=>{
  s.uniforms.spanOrigin={value:a};s.uniforms.spanAxis={value:axis};
  s.vertexShader='uniform vec3 spanOrigin,spanAxis;varying vec3 vSpan;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 rel=position-spanOrigin;
   vec2 chain=vec2(dot(rel.xz,spanAxis.xz),dot(rel.xz,vec2(-spanAxis.z,spanAxis.x)));
   vSpan=vec3(chain.x+chain.y*.36,rel.y+chain.y*.19,chain.y);
  `);
  s.fragmentShader='varying vec3 vSpan;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 face=vSpan.xy+vec2(0.,.47*vSpan.z);
   float area=texture2D(roughnessMap,face*vec2(.084,.147)).b;
   float streak=texture2D(roughnessMap,vSpan.xy*vec2(1.37,.109)).b;
   float speck=texture2D(roughnessMap,face*vec2(1.71,2.15)).b;
   float smear=smoothstep(.48,.76,.39*area+.31*streak+.30*speck);
   #if BRIDGE_ENAMEL
    float vermilion=smoothstep(.03,.16,diffuseColor.r-diffuseColor.g);
    float oxidised=smoothstep(.625,.801,.27*area+.24*streak+.49*speck);
    diffuseColor.rgb*=.73+.33*area+.34*(speck-.5)-.22*smear;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.154,.071,.031),vermilion*.84*oxidised);
    diffuseColor.rgb+=vec3(.046,.039,.028)*smoothstep(.54,.81,.68*area+.32*speck)*vermilion;
   #else
    float scum=smoothstep(.452,.74,area*.28+streak*.59+speck*.13);
    diffuseColor.rgb*=vec3(.82,.80,.77)*(.94+.32*(area-.5)+.31*(speck-.5)-.19*smear);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.53,.45),scum*.83);
   #endif
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.26*smear+.19*(speck-.5),.23,1.);
  `);
 };
}

// Seamlessly tiled paint, stone and paving, with independent height/roughness.
// Twelve courses per paving repeat, every other course starts half a tile later.
function surface(kind) {
 const tile=kind==='paving',paint=kind==='enamel',n=tile?768:paint?128:384;
 const rgb=new Uint8Array(n*n*4),depth=new Uint8Array(n*n*4);
 let seed=142;
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const noise=new Float32Array(128*128).map(()=>random()-.5);
 function sample(x,y,period){
  const X=floor(x),Y=floor(y),a=(Y%period)*128,b=((Y+1)%period)*128;
  const c=X%period,d=(X+1)%period;
  return mix(mix(noise[a+c],noise[a+d],x-X),mix(noise[b+c],noise[b+d],x-X),y-Y);
 }
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
  const x=i/n,y=j/n,grain=random()-.5;
  const coarse=sample(x*8,y*8,8),f=sample(x*47,y*47,47),p=sample(x*124,y*124,124);
  const pits=random()<.016?.2+random()*.16:0;
  let a=240+coarse*26+f*18+p*25+grain*32-pits*195;
  let h=.71+p*.14+grain*.15-pits;
  if(tile){
   const u=x*12,v=y*12+.5*(floor(u)%2),r=floor(u),c=floor(v);
   const dx=u-r,dy=v-c,dist=min(dx,dy,1-dx,1-dy)*.30;
   const joint=clamp((dist-.0028+.0018*grain)/.004);
   const value=.93+(noise[(r*12+c%12)+552]*.18);
   const tone=(r+c)%2?[.71,.52,.46]:[.72,.70,.654];
   const rim=dist<.011?(dx<.04||dy<.04?17:-11):0;
   for(let ch=0;ch<3;ch++)rgb[k+ch]=mix(a*.32+grain*31,a*tone[ch]*value+rim,joint);
   h*=joint;
  } else {
   if(paint){a=243+coarse*10+f*7+grain*8-pits*39;h=.77+grain*.055-pits*.22;}
   else {
    // Thin run-off marks down the exposed fascias.
    const stain=max(0,sample(x*81,1.2+y*3,81)-.22);
    a-=stain*(36+coarse*27);
   }
   rgb[k]=rgb[k+1]=rgb[k+2]=min(255,a);
  }
  rgb[k+3]=255;depth[k]=255*clamp(h);depth[k+1]=min(255,222+45*grain-30*coarse);depth[k+3]=255;
  if(helmetStudy&&!tile)depth[k+2]=255*clamp(.5+.79*coarse+.57*f+.38*p+.28*grain);
 }
 function tex(bytes,srgb=false){
  const t=new T.DataTexture(bytes,n,n,T.RGBAFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=tile?8:4;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;if(srgb)t.colorSpace=T.SRGBColorSpace;
  t.needsUpdate=true;return t;
 }
 const relief=tex(depth);
 return new T.MeshStandardMaterial({vertexColors:true,map:tex(rgb,true),roughnessMap:relief,
  bumpMap:relief,bumpScale:tile?.007:paint?.001:.004,roughness:paint?.47:.99,
  metalness:paint?.24:.015,side:T.DoubleSide});
}

// Objects sharing shading are emitted as indexed batches, including all fasteners.
class Batch {
 constructor(name,mat){this.name=name;this.mat=mat;this.p=[];this.n=[];this.c=[];this.u=[];this.i=[];}
 put(p,n,c,u,v){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r,c.g,c.b);this.u.push(u,v);}
 // Hint is a point on the inside. Resolve winding at assembly time for both sides.
 face(v,c,inside,uv=null,colors=null){
  const n=new V().subVectors(v[1],v[0]).cross(new V().subVectors(v[2],v[0])).normalize();
  const back=inside && n.dot(new V().subVectors(v[0],inside))<0;
  if(back)n.negate();
  const k=this.p.length/3;
  for(let i=0;i<v.length;i++){
   const p=v[i],u=uv?uv[i][0]:(p.x*.74+p.z*.67)/2.3,w=uv?uv[i][1]:(p.y+.66*p.x-.74*p.z)/2.3;
   this.put(p,n,colors?colors[i]:c,u,w);
   if(i>1)this.i.push(...(back?[k,k+i,k+i-1]:[k,k+i-1,k+i]));
  }
 }
 pipe(a,b,r,c,N=10,end=r,caps=false){
  const d=new V().subVectors(b,a),l=d.length();if(l<1e-6)return;
  d.normalize();
  const ax=new V().crossVectors(d,abs(d.y)>.96?new V(1,0,0):up).normalize();
  const ay=new V().crossVectors(d,ax),k=this.p.length/3,aa=[],bb=[];
  for(let j=0;j<=N;j++){
   const ang=j*PI*2/N,n=ax.clone().multiplyScalar(cos(ang)).addScaledVector(ay,sin(ang));
   const A=a.clone().addScaledVector(n,r),B=b.clone().addScaledVector(n,end);
   n.addScaledVector(d,(r-end)/l).normalize();
   this.put(A,n,c,0,j/N);this.put(B,n,c,l,j/N);
   if(j<N){
    const i=k+2*j;
    this.i.push(i,i+2,i+1,i+1,i+2,i+3);
    if(caps){aa.push(A);bb.push(B);}
   }
  }
  if(caps){this.face(aa,c,b);this.face(bb,c,a);}
 }
 finish(group,shadow=true){
  const g=new T.BufferGeometry();
  for(const [name,a,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.u,2]])
   g.setAttribute(name,new T.Float32BufferAttribute(a,size));
  g.setIndex(this.i);g.computeBoundingSphere();
  const m=new T.Mesh(g,this.mat);m.name=this.name;m.castShadow=shadow;m.receiveShadow=true;
  m.matrixAutoUpdate=false;group.add(m);
 }
}
const rect=(x,h,w,t)=>[[x-w/2,h-t/2],[x+w/2,h-t/2],[x+w/2,h+t/2],[x-w/2,h+t/2]];
const avg=points=>points.reduce((v,p)=>v.add(p),new V()).multiplyScalar(1/points.length);

export function bridge(scene,route,U){
 const root=new T.Group();root.name='馬槽橋 | E032';scene.add(root);
 const stone=new Batch('SRC • 橋拱、底板、緣石',surface('mineral'));
 const tiles=new Batch('人行道 • 30 cm 交錯鋪面',surface('paving'));
 const iron=new Batch('朱紅欄杆與路燈',surface('enamel'));
 const trim=new Batch('五金與伸縮縫',new T.MeshStandardMaterial({vertexColors:true,metalness:.44,roughness:.48,side:T.DoubleSide}));
 const lens=new Batch('反光片與燈罩',new T.MeshStandardMaterial({vertexColors:true,metalness:.08,roughness:.24,side:T.DoubleSide,emissive:0x302c20}));
 const at=(s,x=0,y=0)=>route.at(s,x,y);
 if(helmetStudy){
  patina(iron.mat,at(352),at(584),true);
  patina(stone.mat,at(352),at(584),false);
  mineralFinish(stone.mat,U,at(mid),1);
  mineralFinish(tiles.mat,U,at(mid),2);
 }
 const silver=color(0xb6baba),wall=color(0xdcdcd5),concrete=color(0xa8a9a4);
 const shade=color(0x646969),black=color(0x292c2a),metal=color(0x97948b);
 const red=color(0xf24420),redbase=color(0xbd3518),deck=color(0xbcc1c1);
 function sweep(batch,ss,section,tint){
  let prev;
  for(const s of ss){
   const row=(typeof section==='function'?section(s):section).map(([x,h])=>at(s,x,h));
   if(prev){
    const center=avg([...row,...prev]);
    for(let j=0;j<row.length;j++){
     const n=(j+1)%row.length;
     const c=Array.isArray(tint)?tint[j]:tint;
     if(c)batch.face([prev[j],row[j],row[n],prev[n]],c,center);
    }
    if(s===ss[1])batch.face(prev,Array.isArray(tint)?tint.find(Boolean):tint,center);
    if(s===ss.at(-1))batch.face(row,Array.isArray(tint)?tint.find(Boolean):tint,center);
   }
   prev=row;
  }
 }
 function block(b,s,x,h,length,width,height,c){sweep(b,[s-length/2,s+length/2],rect(x,h,width,height),c);}
 function pillar(s,x,bottom,top,l,w,c){
  if(bottom<top)block(stone,s,x,(bottom+top)/2,l,w,top-bottom,c);
 }
 function ground(s,x){
  const p=at(s,x);return route.ground(p.x,p.z)-p.y;
 }


 // One SRC deck arch (134 m clear main span, 27 m rise) and three
 // approach spans at each bank. Use a level parabola relative to the
 // chord between the two seats even where the road grade changes.
 const ends=[mid-spring,mid+spring];
 const archSS=seq(...ends,88),deckSS=seq(...station,116);
 const baseY=ends.map(s=>at(s).y);
 const crownGap=max(1.48,1.48+mix(...baseY,.5)-at(mid).y);
 function archTop(s){
  const u=(s-mid)/spring;
  return mix(...baseY,u*.5+.5)-at(s).y-crownGap-27*u*u;
 }
 sweep(stone,deckSS,[[-5.99,-.51],[-4.96,-.66],[-4.19,-1.39],[4.19,-1.39],[4.96,-.66],[5.99,-.51],[5.99,-.065],[-5.99,-.065]],
       [silver,concrete,shade,concrete,silver,deck,shade,deck]);
 for(const d of sid){
  sweep(stone,deckSS,rect(d*5.956,-.487,.10,.088),silver);
  sweep(trim,deckSS,rect(d*5.993,-.113,.017,.039),shade);
  // Darker return on lower edge, the ribs thicken toward the springings.
  sweep(stone,archSS,s=>{
   const x=d*3.28,t=archTop(s),b=t-1.86-1.05*((s-mid)/spring)**2;
   return [[x-.93,b],[x+.93,b],[x+1.04,b+.16],[x+1.04,t-.09],[x+.96,t],[x-.96,t],[x-1.04,t-.09],[x-1.04,b+.16]];
  },[concrete,silver,deck,deck,silver,deck,deck,silver]);
  const end=mid+d*116,seat=mid+d*spring;
  // Trapezoidal bank seat, resting on the ground rather than on the road plane.
  const low=min(ground(seat,4),ground(seat,-4),archTop(seat)-3.4);
  pillar(seat,0,low-2,archTop(seat)+.58,6.1,10.3,concrete);
  block(stone,seat,0,archTop(seat)+.4,6.16,10.48,.48,silver);
  pillar(end,0,min(-5,ground(end,0)-1),-.53,1.4,11.54,concrete);
  for(let j=0;j<=2;j++){
   const s=mix(seat,end,j/3);
   for(const side of sid){
    const x=side*3.26,b=j===0?archTop(s)+.4:min(ground(s,x)-.5,-2.75);
    pillar(s,x,b,-2.12,j?1.68:2.03,1.91,silver);
    block(stone,s,x,b+.42,2.55,2.71,.89,concrete);
    block(trim,s,x,-1.495,1.35,1.58,.22,black);
   }
   block(stone,s,0,-2.03,2.21,9.69,.9,silver);
  }
 }
 for(let j=-6;j<=6;j++){
  const s=mid+spring*j/7,h=archTop(s);
  if(j%2===0)block(stone,s,0,h-.86,1.12,5.85,1.16,silver);
  for(const side of sid){
   const x=side*3.26;
   pillar(s,x,h-.23,-1.31,1,1.47,silver);
   if(h< -2.66){
    block(stone,s,x,-1.65,1.38,1.74,.54,deck);
    block(stone,s,x,h+.18,1.44,1.72,.51,concrete);
   }
  }
 }

 // The sidewalk starts before each end of the structural deck. A small
 // edge chamfer and sloped 3 m transition avoid a step at the tie-ins.
 const limits=d=>d<0?[341,645]:[347,589];
 function grade(s,d){const [a,b]=limits(d);return clamp(min(s-a,b-s)/3);}
 function foot(s,d){return .158*grade(s,d)+.002;}
 function paved(d){
  const [a,b]=limits(d),stations=seq(a,b,b-a);
  for(const [u,v] of [[a,352],[584,b]]){
   sweep(stone,seq(u,v,v-u),s=>rect(d*4.78,-.275,2.44,.5),concrete);
   sweep(stone,seq(u,v,v-u),s=>{
    const base=min(-.48,ground(s,d*5.93)-.27);
    return rect(d*5.8,(base-.38)/2,.4,-.38-base);
   },concrete);
  }
  // White, chamfered kerb with darkened asphalt joint.
  sweep(stone,stations,s=>{
   const h=foot(s,d),k=max(.001,.022*grade(s,d));
   return [[3.55,-.089],[3.753,-.089],[3.753,h],[3.55+k,h],[3.55,h-k]].map(([x,y])=>[d*x,y]);
  },[shade,concrete,color(0xebebe4),wall,wall]);
  sweep(stone,stations,s=>rect(d*4.65,(foot(s,d)-.11)/2,1.8,foot(s,d)+.078),shade);
  let prev;
  for(const s of stations){
   const h=foot(s,d);
   const xx=[3.75,3.81,4.11,4.94,5.37,5.49,5.55];
   const shade0=[.61,.88,1,1,.88,.65,.39];
   const row=xx.map((x,i)=>{
    const k=.96+.044*sin(s*2.8)+.047*sin(s*.48+i);
    return {p:at(s,d*x,h+(x-3.75)*.009*grade(s,d)),c:color(0xfffaf5,k*shade0[i]),uv:[(x-3.75)/3.6,s/3.6]};
   });
   if(prev)for(let i=1;i<xx.length;i++){
    const q=[prev[i-1],prev[i],row[i],row[i-1]];
    tiles.face(q.map(o=>o.p),null,at(s,d*4.5,-.7),q.map(o=>o.uv),q.map(o=>o.c));
   }
   prev=row;
  }
  // Narrow construction seams break up the curb. Approach curbs trail
  // into the bank outside the bridge instead of floating over the ravine.
  for(let s=a+1.4;s<b-1;s+=2.4){
   const h=foot(s,d);
   block(trim,s,d*3.652,h+.001,.009,.168,.003,shade);
   block(trim,s,d*3.55,h*.435,.009,.004,h*.82,shade);
  }
  const end=d<0?645:583;
  sweep(stone,seq(a,end,end-a),s=>{
   const h=foot(s,d)+.32;
   return [[5.55,-.105],[5.999,-.105],[5.999,h-.025],[5.974,h],[5.578,h],[5.55,h-.029]].map(([x,y])=>[x*d,y]);
  },[shade,silver,wall,color(0xe4e4df),wall,wall]);
  // Scuffed toe and drip groove are inset on the traffic side of the beam.
  sweep(stone,seq(a,end,end-a),s=>rect(5.551*d,foot(s,d)+.036,.012,.063),concrete);
  for(let s=352;s<end;s+=11.6){
   block(trim,s,d*5.775,.482,.016,.395,.004,shade);
   block(trim,s,d*5.55,.316,.016,.005,.237,shade);
  }
  // Cast iron scupper covers and discharge pipes, spaced at half bays.
  for(let i=0;i<16;i++){
   const s=359.25+i*14.5;
   block(trim,s,d*3.55,.069,.397,.019,.116,black);
   for(let j=-4;j<=4;j++)block(trim,s+j*.041,d*3.54,.069,.013,.011,.107,shade);
   const u=at(s,5.39*d,-.51),v=at(s,5.39*d,-1.13);
   trim.pipe(u,v,.083,shade,10,.081,true);
   trim.pipe(at(s,5.39*d,-1.09),v,.091,metal);
   trim.pipe(v,at(s,5.39*d,-1.14),.065,black,10,.065,true);
  }
 }


 // Red uprights fold in toward traffic at mid-height. Make both cheeks
 // separately so that each face, including the return, has a sharp normal.
 function barrier(d){
  const a=limits(d)[0],b=d<0?645:583,half=.121;
  const ss=[a+.27,352];
  if(d<0)ss.splice(1,0,...seq(a+.27,352,4).slice(1,-1));
  else ss.splice(1,0,(a+.27+352)/2);
  ss.push(...seq(352,582.75,77).slice(1));
  if(d<0)ss.push(...seq(582.75,b-.27,21).slice(1));
  const pane=(x,h)=>[d*x,h];
  const horizontal=(s,x,h,delta,r,c)=>iron.pipe(at(s-delta,x*d,h),at(s+delta,x*d,h),r,c,10,r,true);
  // Move the two post positions that would share a streetlight footing.
  for(let j=0;j<ss.length;j++){
   const delta=ss[j]-354-38*Math.round((ss[j]-354)/38);
   if(abs(delta)<.54)ss[j]+=Math.sign(delta||1)*.54-delta;
  }
  const bars=[[5.584,.812,.062],[5.695,1.18,.073]];
  for(let i=0;i<ss.length;i++){
   const s=ss[i],bed=foot(s,d)+.32;
   const fade=.957+.043*cos(i*4.63),post=color(0xe3421c,fade);
   block(iron,s,5.77*d,bed+.022,.31,.343,.044,redbase);
   if(helmetStudy){
    // Thin isolator beneath each plate, oxidised washers under the nuts.
    block(trim,s,5.77*d,bed+.004,.338,.361,.009,color(0x494238));
    for(const v of sid)trim.pipe(at(s+.132*v,5.631*d,bed+.044),at(s+.132*v,5.631*d,bed+.050),.023,shade,9,.022,true);
   }
   // Two triangular castings meeting in a slight radius.
   const near=[s-half,s+half],z=bed+.042;
   sweep(iron,near,[pane(5.687,z),pane(5.861,z),pane(5.708,.812),pane(5.576,.812)],post);
   sweep(iron,near,[pane(5.576,.812),pane(5.708,.812),pane(5.845,1.161),pane(5.682,1.161)],post);
   block(iron,s,d*5.764,1.144,.26,.193,.042,redbase);
   // Zinc anchor nuts in the two accessible corners of the foot plate.
   for(const v of sid)trim.pipe(at(s+.132*v,5.631*d,bed+.044),at(s+.132*v,5.631*d,bed+.073),.016,metal,6,.014,true);
   for(const [x,h,r] of bars){
    if(i>0)iron.pipe(at(ss[i-1],d*x,h),at(s,d*x,h),r,red,12);
    // Slip collars at joints and outer caps close the exposed tube ends.
    if(i===0||i===ss.length-1||i%4===0)horizontal(s,x,h,.153,r+.007,post);
   }
   // Amber reflectors, zinc backing, dark rubber gasket. Faces are canted
   // toward traffic in the appropriate direction for each edge of the road.
   if(i%4===0||i===ss.length-1){
    const P=(u,r)=>at(s-u*d,d*r,.983);
    trim.pipe(P(.11,5.715),P(.154,5.704),.074,black,12,.071,true);
    trim.pipe(P(.155,5.704),P(.164,5.701),.064,metal,12,.062,true);
    lens.pipe(P(.165,5.701),P(.175,5.699),.054,color(d>0?0xffb329:0xf1e7ce),12,.049,true);
   }
  }
 }
 function walkRail(){
  const white=color(0xe7e9e6);
  for(const s of [584.5,587.5]){
   const pts=[],x=5.663;
   for(const d of sid){
    const leg=s+d*1.395;
    const arc=seq(0,PI/2,6).map(a=>at(s+d*(1.225+.17*cos(a)),x,1.03+.17*sin(a)));
    if(d<0)pts.push(at(leg,x,foot(leg,1)),...arc);
    else pts.push(...arc.reverse(),at(leg,x,foot(leg,1)));
    block(stone,leg,x,foot(leg,1)+.023,.171,.175,.061,concrete);
    trim.pipe(at(leg,x,foot(leg,1)+.04),at(leg,x,foot(leg,1)+.077),.068,metal,10,.063,true);
   }
   for(let i=1;i<pts.length;i++)iron.pipe(pts[i-1],pts[i],.036,white,10,.036,true);
   for(const h of [.51,.858])iron.pipe(at(s-1.395,x,h),at(s+1.395,x,h),.023,white);
  }
  // Fill the narrow outer verge below the handrail along the final 6 m.
  sweep(stone,seq(583,589,6),s=>{
   const h=foot(s,1)+.017*grade(s,1);
   return rect(5.775,(h-.10)*.5,.45,h+.10);
  },wall);
 }

 // Paired hot-dip galvanized poles with a tapered mast, curved outreach,
 // weatherproof base door, anchor flange and shallow LED road luminaire.
 function lamp(s,d){
  const grey=color(0x938e82),alloy=color(0xb5b2a4),cap=color(0x686963);
  const x=5.91;
  const p=(w,h,l=0)=>at(s+l,(x-w)*d,h);
  block(stone,s,x*d,.451,.60,.425,.208,concrete);
  block(trim,s,x*d,.567,.414,.356,.04,cap);
  block(trim,s,x*d,.596,.341,.329,.025,alloy);
  for(const a of sid)for(const b of sid)
   trim.pipe(p(.122*a,.608,.128*b),p(.122*a,.672,.128*b),.022,metal,6,.02,true);
  iron.pipe(p(0,.608),p(0,.794),.147,grey,12,.114,true);
  iron.pipe(p(0,.788),p(0,2.14),.112,grey,12,.1);
  iron.pipe(p(0,2.139),p(0,7.79),.085,grey,12,.053);
  trim.pipe(p(0,2.089),p(0,2.165),.111,cap,12,.1,true);
  trim.pipe(p(0,2.14),p(0,2.185),.105,alloy,12,.083,true);
  block(trim,s,d*(x-.103),1.382,.124,.015,.524,cap);
  block(trim,s,d*(x-.116),1.382,.104,.012,.502,grey);
  for(const h of [1.175,1.589])trim.pipe(p(.118,h),p(.13,h),.008,metal,6,.008,true);
  const arc=seq(0,PI*.463,10).map(a=>p(1.16*(1-cos(a)),7.79+1.16*sin(a)));
  for(let k=1;k<arc.length;k++)iron.pipe(arc[k-1],arc[k],.054,grey,10,.054,true);
  iron.pipe(arc.at(-1),p(1.928,9.044),.052,grey,10,.043,true);
  trim.pipe(p(1.85,9.036),p(2.018,9.051),.071,cap,10,.069,true);
  const x0=1.938;
  const hood=(w,h)=>[d*(x-x0-w),h];
  // Low-profile enclosure wraps the finned driver and inset diffuser.
  sweep(iron,[s-.159,s+.159],
   [hood(0,8.978),hood(.863,8.978),hood(.916,9.017),hood(.875,9.069),
    hood(.246,9.126),hood(.081,9.101),hood(0,9.055)],grey);
  block(trim,s,d*(x-x0-.526),8.977,.295,.689,.026,cap);
  block(lens,s,d*(x-x0-.551),8.958,.239,.596,.022,color(0xd5d5c9));
  for(let i=0;i<5;i++)block(trim,s,d*(x-x0-.19-.095*i),9.123-.008*i,.261,.023,.027,alloy);
 }


 function plaque(){
  const s=352.98,h=.327,w=.612;
  block(trim,s,5.532,h,w+.022,.034,.221,metal);
  if(typeof document==='undefined')return;
  const face=document.createElement('canvas'),p=face.getContext('2d');
  face.width=640;face.height=208;
  p.fillStyle='#146654';p.fillRect(0,0,640,208);
  p.strokeStyle='#dbe7dc';p.lineWidth=5;p.strokeRect(9,9,622,190);
  p.fillStyle='#f7f4e5';p.textAlign='center';p.textBaseline='middle';
  p.font='bold 109px "Microsoft JhengHei",sans-serif';
  p.fillText('馬 槽 橋',320,75);
  p.font='bold 42px sans-serif';p.fillText('E032    ·    台 2 甲',320,156);
  for(const x of [29,611]){p.fillStyle='#b6bab7';p.beginPath();p.arc(x,104,7,0,2*PI);p.fill();}
  const t=new T.CanvasTexture(face);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  const q=new Batch('馬槽橋 • 橋名牌',new T.MeshStandardMaterial({map:t,roughness:.38,metalness:.13,side:T.DoubleSide}));
  const v=[[0,0],[1,0],[1,1],[0,1]];
  q.face(v.map(([u,y])=>at(s+(.5-u)*w,5.512,h+(y-.5)*.198)),color(0xffffff),at(s,5.55,h),v);
  q.finish(root,false);
 }
 for(const d of sid){
  paved(d);barrier(d);
  for(let s=354;s<=582;s+=38)lamp(s,d);
 }
 walkRail();plaque();
 for(const b of [stone,tiles,iron,trim,lens])b.finish(root,b!==tiles&&b!==lens);
 return root;
}

