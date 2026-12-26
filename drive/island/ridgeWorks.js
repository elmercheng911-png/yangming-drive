import {edgeType,mountainEdge} from './ridgeEdges.js';
import {shelter97} from './ridgeShelter.js';
import {weatherConcrete,portalSkin,newel,balustrade,mossApron} from './ridgeMasonry.js';
// Dayuling to Lishan. Work positions are tied to the immutable sampled OSM
// axis. Appearance sources and uncertainty are in works/道路核實.md.
import {rises} from './ridgeWorksCuts.js';
import * as T from '../vendor/three.module.min.js';
import {saddleRoof,otherBore,west,climb,decorateRidge} from '../taroko/passJunction.js';
import {sectionMesh,atRoad,tween} from '../taroko/passWorks.js';
const {PI,sin,cos,min,max,ceil,abs}=Math;
export const isRidge=r=>r.id===west||r.id===climb;
const mulan={start:1686,end:1691,kind:'bridge',id:221162016};
const shelter={start:2647,end:2654,kind:'gallery',id:1572370731};
export function ridgeSpan(r,i){
 if(r.id!==west)return null;
 for(const v of [mulan,shelter,otherBore])if(v.start<=i&&i<v.end)return v;
 return null
}
// Signed offsets refer to the increasing road-axis order, opposite the tour.
const openings=[[1378,1398,1],[1433,1451,1],[5019,5035,1],[5200,5215,-1]];
export function ridgeAccess(r,i,d){
 if(r.id!==climb)return false;
 const end=r.dist.at(-1)-r.dist[i],start=r.dist.at(-1)-r.dist[i+1];
 return openings.some(([a,b,k])=>k===d&&start<b&&end>a)
}
// These sections have mapped frontages. Retain the existing game boundary,
// but use a low edge rather than run a high wall through the frontage.
export function lowEdge(r,i,d){
 if(r.id!==west||d!==1)return false;
 const offset=10186.17628807049+r.dist.at(-1),m=offset-.5*(r.dist[i]+r.dist[i+1]);
 return (m>=22713&&m<=22791)||(m>=39402&&m<=39596);
}
// The side walls are lit by white strips following the 2026 relighting.
// Do not carry the original twin rows of sodium fixtures or a centre divider
// into the single-lane bore. Do not change vehicle offsets or the collision envelope.
export function ridgeKit(k){
 const convert=(source,tag,update)=>{
  const mat=source.clone(),old=source.onBeforeCompile;
  mat.onBeforeCompile=(s,r)=>{old(s,r);s.fragmentShader=update(s.fragmentShader)};
  mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-lishan-v4-'+tag;
  return mat
 };
 const deck=convert(k.deck,'surface',s=>s
  .replace('float divider=clamp(', `
   float kmM=40208.374-mile;
   float westAxis=step(0.,joint);
   float clearMid=westAxis*max(step(10186.,kmM)*step(kmM,10412.),max(step(22723.,kmM)*step(kmM,22748.),step(30054.,kmM)*step(kmM,30104.15)));
   // Only suppress the divider at sampled, independently located cuts.
   clearMid=max(clearMid,westAxis*step(joint,130.)*step(120.,joint));
   float alps=-joint;
   float cut14=max(max(step(1767.,alps)*step(alps,1812.),step(2492.,alps)*step(alps,2537.)),max(step(3492.,alps)*step(alps,3537.),step(4492.,alps)*step(alps,4537.)));
   clearMid=max(clearMid,cut14);
   inner=max(inner,clearMid);
   float divider=(1.-clearMid)*step(bore,.72)*clamp(`)
  .replace('blacktop=mix(blacktop,tone*','float parkRed=max(cut14,max(step(7492.,alps)*step(alps,7537.),step(5170.,alps)*step(alps,5195.)))*step(divider+.0001,white); tone=mix(tone,vec3(.64,.041,.022),parkRed); blacktop=mix(blacktop,tone*')
  .replace('*(1.-.91*bore);','*(1.-.91*bore); saturation=max(saturation,westAxis*step(.61,bore)*step(bore,.63)*(.16+.43*smoothstep(.43,.72,fine.r+.11*mottled.g)));')
  .replace('vec3(.84,.49,.28)','vec3(.54,.60,.59)').replace('vec3(.023,.014,.008)','vec3(.013,.016,.016)')
  .replace('float falloff=.28+.62*pow(max(0.,cos(mile*.5235988)),3.);','float falloff=.49+.05*cos(mile*1.32);'));
 const materials=k.materials.slice();
 materials.push(...[0,1,2].map(i=>weatherConcrete(materials[0],i)));
 materials[2]=convert(materials[2],'wall',s=>s
  .replace('vec3(.88,.50,.237)','vec3(.71,.80,.82)')
  .replace('float indirect=.29+.4*pool+.27*pow(pool,8.);','float indirect=.53+.03*pool;')
  .replace('twArc.y-3.85','twArc.y-2.05'));
 const mirror=new T.MeshStandardMaterial({color:0xdce1df,metalness:.84,roughness:.095,envMapIntensity:1.14});
 const rim=new T.MeshStandardMaterial({color:0xb45731,metalness:.36,roughness:.48});
 return {U:k.U,deck,materials,mirror,rim}
}
function panel(node,p,offset,y,w,h,facing,fn,label){
 if(typeof document==='undefined')return;
 const cv=document.createElement('canvas');cv.width=512;cv.height=max(70,Math.round(512*h/w));
 const c=cv.getContext('2d');c.scale(cv.width/512,cv.height/512);fn(c);
 const map=new T.CanvasTexture(cv);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
 const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({roughness:.89,map,emissive:0x313131,emissiveMap:map,transparent:true,alphaTest:.3}));
 plate.name=label;plate.userData.localSign=true;
 const [x,Y,z]=p.pt(offset,y);plate.position.set(x,Y,z);
 plate.lookAt(x+p.s*facing,Y,z-p.c*facing);node.add(plate)
}
function hehuan(node,G,a,b,i,crowns){
 const R=a.w+.41,h=2.61;
 for(let n=0;n<32;n++){
  const u=n*PI/32,v=(n+1)*PI/32;
  G.band(2,a,b,R*cos(u),h+3.21*sin(u),R*cos(v),h+3.21*sin(v),0x8a8c88);
 }
 for(const d of [-1,1]){
  const k=R*d;
  G.band(2,a,b,k,-.28,k,h,0xb7b8b0);
  G.box(0,a,b,d*a.w,-.31,k,.16,0x787b76,undefined,undefined,false);
  G.box(1,a,b,k,2.15,k-d*.058,2.31,0x424545,undefined,undefined,false);
  G.band(3,a,b,k-d*.061,2.20,k-d*.061,2.256,0xc4e3ec);
  G.band(2,a,b,k-d*.013,.14,k-d*.013,.52,0x64635b)
 }
 saddleRoof(G,a,b,i,crowns);
 if(i===otherBore.start)portalSkin(node,G,a,b,-1,panel);
 if(i===otherBore.end-1)portalSkin(node,G,a,b,1,panel)
}

function curb(G,a,b,d,bridge){
 const {band,box}=G,A=d*a.w,B=d*b.w;
 band(0,a,b,A,.011,A+d*.74,-.028,0x948f82,B,B+d*.74);
 band(0,a,b,A+d*.74,-.028,A+d*(bridge?.74:1.39),bridge?-.64:-1.56,0x746e60,B+d*.74,B+d*(bridge?.74:1.39));
}
function shoulder(G,a,b,d,alpine){
 const {band,box}=G,drift=alpine?.01:0,U=d*a.w,V=d*b.w;
 const c14=10171.105-.5*(a.m+b.m),amber=alpine&&d<0&&((c14>=7492&&c14<=7537)||(c14>=9492&&c14<=9537));
 const metal=amber?0xb18539:alpine?0x979c97:0x868d89;
 // Curved shoulders take the actual road normals. Posts are on a metre grid
 // instead of per spline vertex, which changes density through tight bends.
 const ys=[.48,.506,.561,.636,.697,.743,.803,.831],offset=[.243,.195,.151,.204,.24,.16,.184,.232];
 for(let j=0;j<ys.length-1;j++)band(1,a,b,U+d*offset[j],ys[j]+drift,U+d*offset[j+1],ys[j+1]+drift,j===3?0x696f6f:metal,V+d*offset[j],V+d*offset[j+1]);
 for(let j=ceil(a.m/3.84);j*3.84<b.m;j++){
  const m=j*3.84,p=tween(a,b,m-.059),q=tween(a,b,m+.059),u=d*(p.w+.30);
  box(1,p,q,u-.064,-.14,u+.064,.818,0x666a67);
  box(1,p,q,u-d*.127,.593,u,.727,0x606565);
  if(j%3===0){
   box(1,p,q,u-.053,.806,u+.053,1.07,0xb6b6ac);
   box(3,p,q,u-.054,.917,u+.054,1.049,0xbd6425)
  }
 }
}

// Xiaofengkou. Keep the surveyed access gaps and the road envelope.
// Painted limits follow the travel chainage, even on partially covered panels.
export function windEdge(G,a,b,d,length){
 const mid=length-.5*(a.m+b.m),A=d*a.w,B=d*b.w;
 const upper=mid>=5028&&mid<5068,lower=mid>=5170&&mid<5195;
 if(!upper&&!lower)return false;
 if(upper){
  G.band(0,a,b,A,.028,A+d*.57,.008,0x918f83,B,B+d*.57);
  if(d<0){
   G.box(0,a,b,A-.17,-.38,A-.56,.427,0x8e8f84,B-.17,B-.56);
   G.box(0,a,b,A-.14,.427,A-.59,.488,0xb3b4ab,B-.14,B-.59);
  }else{
   G.box(0,a,b,A+.19,-.43,A+.61,.249,0x66675d,B+.19,B+.61);
   const n=max(1,Math.round((b.m-a.m)/.46));
   for(let k=0;k<n;k++){
    const p=tween(a,b,a.m+(b.m-a.m)*k/n+.008),q=tween(a,b,a.m+(b.m-a.m)*(k+1)/n-.008);
    G.box(0,p,q,p.w+.166,.024,p.w+.619,.27+.017*sin(p.m*1.49),[0x888578,0x828379,0x949081,0x74776c][k%4],q.w+.166,q.w+.619)
   }
  }
  G.band(0,a,b,A+d*.57,.008,A+d*.92,-1.06,0x686956,B+d*.57,B+d*.92);
 }else if(d>0){
  const profile=[[0,.028],[.13,.022],[.18,-.066],[.38,-.066],[.43,.154],[.64,.154],[.73,-.53]];
  for(let i=0;i+1<profile.length;i++){
   const [x,y]=profile[i],[u,v]=profile[i+1];
   G.band(0,a,b,A+x,y,A+u,v,[0x938f86,0x737367,0x46473e,0x717167,0xaba99c,0x65645c][i],B+x,B+u)
  }
 }else{
  G.band(0,a,b,A,.026,A-.27,-.055,0x8f897d,B,B-.27);
  G.band(4,a,b,A-.27,-.055,A-.68,-.69,0x665f47,B-.27,B-.68);
 }
 return true
}
// Mulan Bridge: named by the highway bureau. The span and supports follow
// the original road frames. Sign dimensions and mounting are approximate.
function mulanApproach(node,G,a,b,mats,offset){
 const anchor=offset-30071.4;
 if(a.m>anchor||b.m<=anchor)return;
 const at=d=>tween(a,b,anchor+d),v=at(0),r=-v.w-1.48;
 G.box(1,at(-.055),at(.055),r-.057,-1.33,r+.057,2.81,0x92928c);
 G.box(1,at(.058),at(.104),r-1.075,2.061,r+1.075,2.969,0x92958d);
 panel(node,at(.112),r,2.515,2.15,.908,1,c=>{
  c.scale(1,2.15/.908);
  c.fillStyle='#135f47';c.fillRect(0,0,512,218);
  c.strokeStyle='#efefdc';c.lineWidth=7;c.beginPath();c.roundRect(5,5,502,206,9);c.stroke();
  c.fillStyle='#173981';c.beginPath();c.moveTo(78,151);c.bezierCurveTo(56,151,27,98,34,81);c.bezierCurveTo(42,59,109,59,119,81);c.bezierCurveTo(126,99,98,151,78,151);
  c.fill();c.lineWidth=3;c.stroke();c.fillStyle='#f9f8e6';c.textAlign='center';
  c.font='bold 52px sans-serif';c.fillText('8',76,119);
  c.font='bold 86px sans-serif';c.fillText('木 蘭 橋',306,116,324);
  c.font='bold 49px sans-serif';c.fillText('合 歡 溪',235,184,205)
 },'台8 木蘭橋・合歡溪');
 // Environment reflection only; this is not a second live scene camera.
 const R=v.w+.93,C=v.pt(R,2.42),A=at(7).pt(.5,2.2);
 G.box(1,at(-.054),at(.054),R-.052,-1.2,R+.052,2.46,0x98442b);
 const face=new T.Mesh(new T.SphereGeometry(1.03,40,9,0,2*PI,0,.414).rotateX(PI/2).translate(0,0,-.943),mats.mirror);
 face.name='木蘭橋・凸面鏡';face.position.set(...C);face.lookAt(...A);node.add(face);
 const ring=new T.Mesh(new T.TorusGeometry(.411,.029,6,40),mats.rim);
 ring.name='木蘭橋・鏡框';ring.position.copy(face.position);ring.quaternion.copy(face.quaternion);node.add(ring)
}
// Open gates flank the western portal. No closed leaf enters the roadway.
function westGate(G,a,b,d){
 const offset=d*(b.w+.31),at=dist=>tween(a,b,b.m-dist);
 const n=min(3.03,b.m-a.m-.21);
 if(n<1)return;
 G.box(1,at(.33),at(.46),offset-.075,-.5,offset+.075,2.03,0x686d67);
 for(const y of [.33,1.68])G.box(1,at(.39),at(n),offset-.046,y,offset+.046,y+.083,0x8a8b84);
 for(let j=0;j<=12;j++){
  const x=.46+(n-.49)*j/12;
  G.box(1,at(x-.018),at(x+.018),offset-.024,.38,offset+.024,1.89,0x838981)
 }
}
export function ridgeSector(parent,sec,mats,g){
 const {road:r,first,last}=sec;
 const node=new T.Group(),G=sectionMesh(node,mats.materials);
 node.name='武嶺至梨山・'+(r.ref||'天祥接續');
 parent.add(node);
 const crowns=[],vertices=[],track=[],extra=[],idx=[];
 let a=atRoad(r,first);
 const sideTable=rises[r.id];
 const length=r.dist.at(-1);
 for(let i=first;i<last;i++){
  const b=atRoad(r,i+1),span=ridgeSpan(r,i);
  const gallery=span?.kind==='gallery',tube=span?.kind==='bore',bridge=span?.kind==='bridge';
  const start=span?r.dist[span.start]:0,end=span?r.dist[span.end]:0;
  const open=a.m<9||length-a.m<9||(r.id===climb&&(length-b.m<77||a.m<12));
  const mark=p=>min(1,max(0,(min(p.m,length-p.m)-7)/6));
  // Symmetric geometry in both directions. Never float a separate painted
  // strip over a graded bend. Apply lane markings in the wearing course.
  const firstVertex=vertices.length/3;
  for(const p of [a,b]){
   const h=gallery?.62:tube?1:0;
   // For non-bridge 14A only, unused joint depth carries negative chainage.
   const m0=10186.176288+length-.5*(a.m+b.m);
   const located=r.id===west?edgeType(m0):null;
   const joint=bridge?min(p.m-start,end-p.m):r.id===climb?p.m-length:gallery||(located&&located[0]!==26500)?125:100;
   for(const d of [-1,0,1]){
    vertices.push(...p.pt(d*p.w,.045));
    track.push(d*p.w,p.m,p.w,h);extra.push(bridge?1:0,mark(p),joint)
   }
  }
  for(let j=0;j<2;j++){
   const k=firstVertex+j;
   idx.push(k,k+1,k+3,k+3,k+1,k+4)
  }
  if(r.id===west)mulanApproach(node,G,a,b,mats,length+10186.176288);
  if(tube){hehuan(node,G,a,b,i,crowns);a=b;continue}
  if(gallery){
   shelter97(G,a,b,start,end);
   a=b;continue
  }
  if(bridge){
   G.box(0,a,b,-a.w-.72,-.67,a.w+.72,-.041,0x908d83,-b.w-.72,b.w+.72,false);
   for(const d of [-1,1])G.box(0,a,b,d*(a.w-.98),-1.14,d*(a.w-.48),-.66,0x807d73,d*(b.w-.98),d*(b.w-.48),false)
  }
  for(const d of [-1,1]){
   if((r.id===climb&&(length-b.m<77||a.m<12))||ridgeAccess(r,i,d))continue;
   if(r.id===climb&&windEdge(G,a,b,d,length))continue;
   curb(G,a,b,d,bridge);
   if(r.id===west&&i===otherBore.start-1){westGate(G,a,b,d);continue}
   if(r.id===west&&d<0&&i>=otherBore.start-4&&i<otherBore.start-1){shoulder(G,a,b,d,false);continue}
   if(lowEdge(r,i,d)){
    const m=10186.176288+length-.5*(a.m+b.m);
    if(m>=22723&&m<22748){
     for(let k=0;k<9;k++){
      const u=tween(a,b,a.m+(b.m-a.m)*k/9+.009),v=tween(a,b,a.m+(b.m-a.m)*(k+1)/9-.009);
      G.box(0,u,v,u.w+.64,.14,u.w+1.12,.37+.021*sin(u.m*1.13),[0x818273,0x696c63,0x929188][k%3],v.w+.64,v.w+1.12)
     }
    }
    G.box(0,a,b,a.w+.12,-.43,a.w+.44,.15,0x98958e,b.w+.12,b.w+.44);
    G.band(0,a,b,a.w+.44,.15,a.w+1.20,.15,0x918e83,b.w+.44,b.w+1.20);
    G.band(0,a,b,a.w+1.20,.15,a.w+1.20,-1.65,0x767264,b.w+1.20,b.w+1.20);
    continue
   }
   if(bridge)balustrade(G,a,b,d,start,end);
   if(bridge&&i===span.start)newel(node,G,a,b,d,-1,panel);
   if(bridge&&i===span.end-1)newel(node,G,a,b,d,1,panel);
   if(!bridge&&!open&&!r.lead&&a.y>290&&a.w<6){
    const rise=(sideTable[d<0?0:1].charCodeAt(i)-64)*.5;
    if(r.id===climb){
     const m=length-.5*(a.m+b.m),loc=[1775,2500,3500,4500,7500,9500].find(k=>m>=k-8&&m<=k+37);
     if(loc){
      const upside=loc===2500?-1:1;
      if(d===upside)mountainEdge(G,a,b,d,[loc,loc===3500?'low':'trench',loc===2500?'trench':'beam'],shoulder,rise);
      else shoulder(G,a,b,d,true);
      continue
     }
    }
    const section=r.id===west&&edgeType(10186.176288+length-.5*(a.m+b.m));
    if(section){mountainEdge(G,a,b,d,section,shoulder,rise);continue}
    if(rise>1.65){
     if(r.id===west&&i>=mulan.start-5&&i<=mulan.end+4){mossApron(G,a,b,d,rise);continue}
     const h=min(1.34,.52+rise*.055);
     G.box(0,a,b,d*(a.w+.2),-.51,d*(a.w+.85),h,0x7c7b70,d*(b.w+.2),d*(b.w+.85));
     G.box(0,a,b,d*(a.w+.162),h,d*(a.w+.89),h+.10,0x989787,d*(b.w+.162),d*(b.w+.89));
     G.band(0,a,b,d*(a.w+.196),.192,d*(a.w+.196),.229,0x534e43,d*(b.w+.196),d*(b.w+.196))
    }else shoulder(G,a,b,d,r.id===climb)
   }
  }
  a=b
 }
 const pavement=new T.BufferGeometry();
 pavement.setIndex(idx);
 for(const [name,arr,n]of [['position',vertices,3],['crossSection',track,4],['segmentData',extra,3]])pavement.setAttribute(name,new T.Float32BufferAttribute(arr,n));
 pavement.computeVertexNormals();pavement.computeBoundingSphere();
 const slab=new T.Mesh(pavement,mats.deck);slab.receiveShadow=true;slab.name='台8・台14甲 山區瀝青面';node.add(slab);
 G.finish();for(const o of node.children)if(!o.name&&o.material?.name)o.name=o.material.name;decorateRidge(node,crowns,mats.U);
 return node
}
