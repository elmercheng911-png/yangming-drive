// 台21水里—塔塔加 and 台18阿里山. Meter stations follow the original drive graph.
// Structures use OSM ways and source span limits, lateral grade from MOI DTM.
// Shoulder cross sections are visual approximations, not a road safety survey.
import * as T from '../vendor/three.module.min.js';
import {atRoad,frame,tunnelPiece,sectionMesh,tween} from '../taroko/passWorks.js';
import {southWorks} from './yushanData.js';
import {lastYushan,yushanGate,yushanSpan} from './yushan.js';
const {min,max,ceil,abs}=Math;
const clamp=t=>min(1,max(0,t));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
const summit='is-n21_3190_4765',top='is-n18_2995_3841';
const links=['is-n21_2570_2592','is-n21_2592_2862','is-n21_2862_3190',summit];
export function southFrame(g,r,i){
 const p=atRoad(r,i),k=links.indexOf(r.id);
 if(i===0||i===r.points.length-1){
  const last=i!==0;
  const other=r.id===summit&&last?top:r.id===top?(last?summit:lastYushan):r.id===lastYushan?(last?top:null):links[k+(last?1:-1)];
  const road=other&&g.lookup.get(other);
  if(road){
   const back=(r.id===summit||r.id===top)&&last,adjacent=road.points[!last||back?road.points.length-2:1];
   const a=last?r.points[i-1]:adjacent,b=last?adjacent:r.points[i+1];
   const w=back?3.75:p.w;
   return frame(r.points[i],a,b,w,p.m)
  }
 }
 if(r.id===top)p.w+=(3.75-p.w)*smooth(1-(r.dist.at(-1)-p.m)/12);
 return p;
}
function strip(G,a,b,d){
 return (k,x,y,z,w,col)=>G.band(k,a,b,d*(a.w+x),y,d*(a.w+z),w,col,d*(b.w+x),d*(b.w+z))
}
function course(G,a,b,d,k,x,y,z,w,col,cap=false){
 G.box(k,a,b,d*(a.w+x),y,d*(a.w+z),w,col,d*(b.w+x),d*(b.w+z),cap)
}
function repeat(a,b,step,w,f){
 for(let i=ceil(a.m/step);i*step<b.m;i++){
  const h=i*step;f(tween(a,b,h-w*.5),tween(a,b,h+w*.5),i)
 }
}
// Visual reference stations from the local manual field log. Offsets use
// the increasing road direction. Lengths of individual finishes are estimates.
function feature(id,m){
 if((id==='is-n21_2592_2862'&&m>=4472&&m<=4541)||(id==='is-n21_2862_3190'&&m>=8411&&m<=8481))return 'moss';
 if(id===summit){
  if(m>=4086&&m<=4147)return 'gutter';
  if(m>=12245&&m<=12305)return 'wang';
  if(m>=13981&&m<=14053)return 'parapet';
  if(m>=21983&&m<=22048)return 'bank';
  if(m>=30982&&m<=31053)return 'mesh';
 }
 if(id===top&&m>=17969&&m<=18037)return 'timber';
 if(id==='is-n21_2570_2592'&&m<72)return 'town';
 if(id===top&&m>=13383&&m<=13455)return 'drain';
 if(id===top&&m>=7508&&m<=7574)return 'grass';
 if(id===lastYushan&&m>=25200&&m<=25277)return 'fern';
 if(id===summit&&m>=41270&&m<=41337)return 'summit';
 if(id===summit&&m>=38039&&m<=38125)return 'pair';
 return ''
}
export function openEdge(r,i,d){
 const type=feature(r.id,(r.dist[i]+r.dist[i+1])*.5);
 return (type==='gutter'&&d>0)||(d<0&&type==='grass')||(d>0&&(type==='drain'||type==='fern'))||(d<0&&r.id==='is-n21_2592_2862'&&i<7);
}
function beam(G,a,b,d,bronze=false){
 const band=strip(G,a,b,d),profile=[[.226,.519],[.174,.53],[.143,.578],[.185,.622],[.239,.672],[.181,.729],[.143,.776],[.168,.818],[.23,.847]];
 for(let j=1;j<profile.length;j++)band(1,...profile[j-1],...profile[j],bronze?(j===4?0x9e682d:0xc18d48):(j===4?0x707575:0x9da29f));
 repeat(a,b,3.84,.124,(p,q,i)=>{
  course(G,p,q,d,1,.245,-.205,.373,.801,0x747977,true);
  course(G,p,q,d,1,.162,.601,.254,.721,0x707876,true);
  if(i%3===0){
   course(G,p,q,d,0,.211,.794,.316,1.019,0xbebdb5,true);
   course(G,p,q,d,3,.199,.89,.322,.995,0xb78135,true)
  }
 })
}
// Short portions with observed moss/grass. Variation is a material-scale
// visual treatment, not a map of individual stones or tufts.
function mossBank(G,a,b,d){
 const {sin,cos}=Math;
 function pt(t,j){
  const p=tween(a,b,t),f=j/6;
  const rib=.048*sin(t*1.6+j*.37)+.072*cos(t*.63-f)+.024*sin(t*5+j);
  const off=.46+.35*f+rib+.102*sin(16*f+t*.38);
  const y=.019+f*(1.94+.176*sin(t*.91)+.09*cos(t*2.8))+.033*sin(t+j);
  return p.pt(d*(p.w+off),y)
 }
 const swatches=[0x777462,0x69685a,0x59603b,0x717568,0x625e51,0x515838];
 for(let j=0;j<6;j++){
  const stone=swatches[Math.abs(Math.floor(a.m*9.86+j*2.58))%6];
  for(let i=0;i<7;i++){
   const m=a.m+(b.m-a.m)*i/7,n=a.m+(b.m-a.m)*(i+1)/7;
   const shade=.63*sin(m*2+j*.36)+.37*sin(n*.42+j*1.46);
   const c=shade>.26?(j<3?0x536039:0x626c48):stone;
   G.quad(4,pt(m,j),pt(n,j),pt(n,j+1),pt(m,j+1),c,m,j*.32,n,(j+1)*.32);
   if(j===5){
    const tail=v=>{const p=tween(a,b,v);return p.pt(d*(p.w+2.5),-.97)};
    G.quad(4,pt(m,6),pt(n,6),tail(n),tail(m),0x596344,m,.2,n,2)
   }
  }
 }
}
function lowTurf(G,a,b,d){
 const {sin,cos}=Math;
 repeat(a,b,.14,.09,(p,q,i)=>{
  for(let j=0;j<3;j++){
   const t=i*5.7+j*12.84,w=.43+j*.31+.114*sin(t);
   const h=.072+.058*cos(1.6*t)+.073*(1+sin(i*.31+j*.2));
   const A=p.pt(d*(p.w+w),-.041),B=q.pt(d*(q.w+w+.086*cos(t)), -.041);
   const L=.08*sin(t*.81),tip=p.pt(d*(p.w+w+L),h),tip2=q.pt(d*(q.w+w+L+.017),h*.49);
   G.quad(0,A,B,tip2,tip,j===1?0x63713f:i%3===0?0x879247:0x748152,p.m,0,q.m,h)
  }
 })
}
// Reference stations, visual inspections 2026/09. Shape and span of
// individual retaining blocks, mesh and reflectors are estimates.
function stoneBarrier(G,a,b,d,h,moss=false){
 const edge=strip(G,a,b,d);
 const c=moss?0x787970:0x9c9b90;
 edge(0,.176,.006,.223,h*.68,c);
 edge(0,.223,h*.68,.255,h-.086,moss?0x767769:0xa6a49b);
 edge(0,.255,h-.086,.214,h-.082,0x727369);
 edge(0,.214,h-.082,.214,h,0x9b9b8c);
 edge(0,.214,h,.619,h,0xb1b0a4);
 edge(0,.619,h,.656,-.10,0x808079);
 if(moss){
  const pt=(m,k)=>{const p=tween(a,b,m),t=k?(.19+.107*Math.cos(m*1.7)+.085*Math.sin(m*4.15))*h:0;
   return p.pt(d*(p.w+.163+t*.052/h),t+.012)};
  for(let j=0;j<10;j++){
   const m=a.m+j*(b.m-a.m)/10,n=a.m+(j+1)*(b.m-a.m)/10;
   G.quad(4,pt(m,0),pt(n,0),pt(n,1),pt(m,1),j%3===0?0x4e5836:0x586044,m,0,n,.29)
  }
 }
}
function wireCatch(G,a,b,d,h){
 const edge=strip(G,a,b,d);
 repeat(a,b,2.4,.082,(p,q)=>course(G,p,q,d,1,.411,h-.04,.499,h+1.29,0x767d7a,true));
 for(const y of [.046,.625,1.215])course(G,a,b,d,1,.413,h+y,.459,h+y+.037,0x8a9292);
 for(let j=0;j<10;j++)edge(1,.434,h+.076+j*.121,.434,h+.086+j*.121,0x828888);
 repeat(a,b,.148,.013,(p,q)=>strip(G,p,q,d)(1,.441,h+.068,.441,h+1.215,0x838982))
}
function chevron(G,a,b){
 const m=31019;
 if(m<a.m||m>=b.m)return;
 const pole=tween(a,b,m-.052),back=tween(a,b,m+.052);
 course(G,pole,back,-1,1,.77,-.53,.849,1.69,0x838882,true);
 const panel=(f,u,y)=>{const p=tween(a,b,m-f);return p.pt(-(p.w+.81)+u,y+1.67)};
 const sq=(f,r,c)=>G.quad(0,panel(f,-r,-r),panel(f,r,-r),panel(f,r,r),panel(f,-r,r),c,0,0,1,1);
 sq(.07,.423,0x222824);sq(.102,.395,0xf1b527);
 for(const s of [-1,1]){
  const v=(u,y)=>panel(.135,u,s*y);
  G.quad(0,v(.026,0),v(.272,0),v(-.015,.328),v(-.262,.328),0x222627,0,0,1,.35)
 }
}
function wangCollar(G,a,b){
 // Concentric arch stones follow the existing 2.58 m spring line, with a
 // separate recessed grey joint bed rather than coplanar decals.
 const {cos,sin,PI}=Math;
 const layer=(rad,depth,u)=>{
  const p=tween(a,b,a.m-depth);
  return p.pt((p.w+1.02+rad)*cos(u),2.58+(4.05+rad)*sin(u))
 };
 const annulus=(x,y,r,d,R,D,c)=>{
  G.quad(0,layer(r,d,x),layer(r,d,y),layer(R,D,y),layer(R,D,x),c,x*4.1,r,y*4.1,R)
 };
 for(let j=0;j<32;j++){
  const x=PI*j/32,y=PI*(j+1)/32;
  annulus(x,y,.007,.53,1.36,.53,0x767b7b);
  annulus(x,y,.007,.52,.007,.723,0x898d8e);
  annulus(x,y,.007,.723,.245,.723,0xcacbc6);
  annulus(x,y,.245,.723,.315,.576,0x989d9c);
  annulus(x+.002,y-.002,.32,.613,1.218,.613,[0xbebfbd,0xb4b8b5,0xc2c3bf,0xc6c7c1][j%4]);
  annulus(x,y,1.24,.659,1.36,.659,0xbbbeba);
  annulus(x,y,1.36,.659,1.36,.015,0x8f9493)
 }
 const p=tween(a,b,a.m-.732),q=tween(a,b,a.m+.193);
 for(const d of [-1,1]){
  for(let j=0;j<5;j++)course(G,p,q,d,0,1.026,j*.516,2.38,(j+1)*.516-.012,j%2?0xb9bcb9:0xc0c2bf,true)
 }
}
function wangLining(G){
 return {...G,band(k,p,q,x,y,X,Y,c,...rest){
  G.band(k,p,q,x,y,X,Y,k===2?(y>2.4?0x636768:0x777976):c,...rest)
 }}
}


function roadEdge(G,a,b,d,tilt,rail,open,type){
 if(type==='timber'&&d<0){
  const face=strip(G,a,b,d);
  face(0,0,.025,.215,.009,0x897d6a);
  face(4,.215,.009,1.36,-.033,0x687348);
  face(4,1.36,-.033,1.63,-1.45,0x555634);
  lowTurf(G,a,b,d);
  repeat(a,b,1.92,.136,(p,q)=>course(G,p,q,d,0,.914,-.24,1.038,.733,0x645442,true));
  for(const h of [.227,.521])course(G,a,b,d,0,.828,h,.915,h+.103,0x7d654e);
  return
 }
 if(type==='grass'&&d<0){
  const face=strip(G,a,b,d);
  face(0,0,.028,.29,.017,0x887f6a);face(4,.29,.017,1.37,-.03,0x58653c);
  face(4,1.37,-.03,1.63,-1.45,0x4b5230);lowTurf(G,a,b,d);
  return
 }
 if((type==='drain'||type==='gutter')&&d>0)tilt=.43;
 const band=strip(G,a,b,d),uphill=tilt*d;
 if(!open&&uphill>.19){
  // Recessed high-side channel is restricted to the existing shoulder.
  band(0,0,.025,.074,.009,0x827f71);
  band(0,.074,.009,.153,-.089,0x69675a);
  band(0,.153,-.089,.356,-.106,0x454844);
  band(0,.356,-.106,.438,.062,0x747364);
  band(0,.438,.062,.748,.071,0x989383);
  repeat(a,b,11.78,.726,(p,q)=>{
   const line=strip(G,p,q,d);
   line(1,.082,.006,.402,.026,0x393c37);
   for(let h=0;h<8;h++)line(1,.092+h*.038,.017,.107+h*.038,.028,0x83837b)
  });
  band(0,.748,.071,1.36,-1.47,0x636255);
 }else{
  band(0,0,.025,.116,.021,0x807d72);
  band(0,.116,.021,.588,-.016,uphill<-.21?0x868479:0x747164);
  band(0,.588,-.016,.77,-.057,0x7d7a6b);
  band(0,.77,-.057,1.36,-1.47,0x605e50);
 }
 if(type==='moss'||type==='parapet'||type==='gutter'&&d<0){
  stoneBarrier(G,a,b,d,.638,type==='moss');return
 }
 if(type==='bank'){
  if(d<0)stoneBarrier(G,a,b,d,.46);
  else{
   stoneBarrier(G,a,b,d,1.368,true);
   repeat(a,b,7.12,.294,(p,q)=>strip(G,p,q,d)(3,.194,.81,.194,.886,0xe5a226));
  }
  return
 }
 if(type==='mesh'){
  if(d>0){
   stoneBarrier(G,a,b,d,1.27);
   wireCatch(G,a,b,d,1.27);
   return
  }
  chevron(G,a,b)
 }
 if(type==='summit'&&d>0){
  band(0,.17,.028,.192,.54,0x969485);
  band(0,.192,.54,.265,.641,0xaaa69b);
  band(0,.265,.641,.587,.641,0xb3b0a4);
  band(0,.587,.641,.608,-.09,0x787768);
 }else if(type==='pair'&&d<0||type==='grass'&&d>0){
  if(type==='grass'){mossBank(G,a,b,d);return}
  const h=1.23;
  band(0,.45,.023,.70,h,0x727663);
  band(4,.71,h,.99,h+.02,0x505938);
  band(4,.99,h+.02,2.54,-.82,0x62684d);
  band(4,.445,.056,.49,.29,0x545c39);
 }else if(rail)beam(G,a,b,d,type==='pair'&&d>0)
}
function spanRail(G,a,b,d){
 const band=strip(G,a,b,d);
 band(0,0,.031,.743,-.014,0x949185);
 band(0,.743,-.014,.743,-.66,0x7d7972);
 band(0,.13,.011,.135,.465,0xa09b92);
 band(0,.135,.465,.211,.582,0xb8b5a8);
 band(0,.211,.582,.60,.582,0xbdb8a9);
 band(0,.60,.582,.60,-.019,0x898276);
 course(G,a,b,d,1,.257,.708,.364,.793,0x868980);
 course(G,a,b,d,1,.217,.991,.374,1.114,0x959a92);
 repeat(a,b,2.5,.136,(p,q,i)=>{
  course(G,p,q,d,1,.261,.58,.391,1.035,0x767a75,true);
  course(G,p,q,d,1,.193,.58,.462,.63,0x5e635e,true);
  if(i%4===0)course(G,p,q,d,3,.184,.867,.277,.951,0xb66d23,true)
 });
}
// Render the locally observed red curb paint inside the single asphalt
// material. No coplanar decals on either side of a longitudinal join.
function surfaceMaterial(kit){
 if(kit.yushanSkin)return kit.yushanSkin;
 const m=kit.deck.clone(),source=kit.deck;
 m.onBeforeCompile=s=>{
  source.onBeforeCompile(s);
  s.vertexShader='attribute float curbRed;varying float yRed;\n'+s.vertexShader.replace('alongRoad=stripUV;', 'yRed=curbRed;alongRoad=stripUV;');
  s.fragmentShader=s.fragmentShader.replace('float white=', 'float brokenCenter=(1.-smoothstep(.073-pixel,.073+pixel,abs(sideM+worn)))*dash*min(1.,.073/pixel);yellow=mix(yellow,brokenCenter,1.-smoothstep(-15500.,-11500.,striping.w));float white=');
  s.fragmentShader='varying float yRed;\n'+s.fragmentShader.replace('asphalt=mix(asphalt,tone*','tone=mix(tone,vec3(.57,.043,.032),yRed*step(.2,white));asphalt=mix(asphalt,tone*')
 };
 m.customProgramCacheKey=()=>source.customProgramCacheKey()+'-yushan-survey2';
 return kit.yushanSkin=m
}
export function yushanSector(parent,sec,kit,g,old){
 const {road:r,last}=sec,node=new T.Group();
 let first=sec.first;
 if(r.id===lastYushan&&first<4183){
  const previous=old(node,{...sec,last:4183});
  for(const o of previous.children.slice())node.add(o);
  previous.removeFromParent();
  first=4183
 }
 const G=sectionMesh(node,kit.materials),arr=[],track=[],lane=[],wear=[],ids=[],red=[];
 const total=r.dist.at(-1),data=southWorks[r.id];
 let a=southFrame(g,r,first);
 for(let i=first;i<last;i++){
  const b=southFrame(g,r,i+1),s=yushanSpan(r,i);
  const tilt=(data.grade.charCodeAt(i)-80)/12;
  const bridge=s?.kind==='bridge',tube=s?.kind==='bore',gallery=s?.kind==='gallery';
  const ms=r.dist[s?.start??0],me=r.dist[s?.end??last],open=a.m<9||total-a.m<9;
  const n=arr.length/3;
  const type=feature(r.id,(a.m+b.m)*.5);
  for(const p of [a,b]){
   const lip=min(p.m-ms,me-p.m),bore=gallery?.59:tube?min(1,.26+lip/6):0;
   const mark=smooth((min(p.m,total-p.m)-5)/7)*(r.id==="is-n21_2592_2862"?smooth((p.m-23)/7):1);
   for(const d of [-1,0,1]){
    const h=r.id===lastYushan&&i===4183&&p===a?0:.045;
    arr.push(...p.pt(d*p.w,h));
    track.push(d*p.w,p.m,p.w,bore);
    const paint=feature(r.id,p.m);
    red.push(+(paint==='fern'||paint==='summit'||paint==='pair'||paint==='timber'&&d>0));
    lane.push(max(2.25,p.w-.31),0,mark,paint==="moss"?-17000:-9999);
    wear.push(bridge?lip:100,tube?1:0,0,min(1,abs(tilt)))
   }
  }
  for(let j=n;j<n+2;j++)ids.push(j,j+1,j+3,j+3,j+1,j+4);
  if(gallery||tube){
   const wang=s.id===816100229;
   if(wang&&i===s.start)wangCollar(G,a,b);
   tunnelPiece(wang?wangLining(G):G,a,b,{...s,ms,me},i===s.start&&r.flags[i-1]!=='2',i===s.end-1&&r.flags[i+1]!=='2',true,s.side)
  }else if(bridge){
   G.box(0,a,b,-a.w-.741,-.679,a.w+.741,-.035,0x928e83,-b.w-.741,b.w+.741,false);
   for(const d of [-1,1]){
    course(G,a,b,d,0,-1,-1.116,-.5,-.67,0x7d7d71);
    spanRail(G,a,b,d)
   }
  }else{
   for(const d of [-1,1])if(!yushanGate(r,i,d)&&!(r.id==="is-n21_2592_2862"&&d<0&&i<7))roadEdge(G,a,b,d,tilt,!open&&!openEdge(r,i,d)&&a.y>290&&a.w<6,open,type);
  }
  a=b;
 }
 const geo=new T.BufferGeometry();
 for(const [k,v,n] of [['position',arr,3],['curbRed',red,1],['stripUV',track,4],['laneInfo',lane,4],['wearInfo',wear,4]])geo.setAttribute(k,new T.Float32BufferAttribute(v,n));
 geo.setIndex(ids);geo.computeVertexNormals();geo.computeBoundingSphere();
 const deck=new T.Mesh(geo,surfaceMaterial(kit));deck.name=r.ref+' · 玉山路面';deck.receiveShadow=true;
 node.name='水里・塔塔加・阿里山 '+r.id;node.add(deck);G.finish();parent.add(node);return node;
}


// 水里東 junction: the old 台16 and 台21 ribbons diverge from the same
// centre point but gain different heights. Retain only the non-overlapping
// wedge of the existing 台16 apron. Both road axes and drive heights stay put.
export function fork16(parent,sec,kit,g,legacy){
 const node=legacy(parent,{...sec,first:7}),r=sec.road,through=g.lookup.get('is-n21_2592_2862');
 const G=sectionMesh(node,kit.materials),arr=[],ids=[],track=[],wear=[],lane=[],red=[];
 const edges=[];
 for(let i=0;i<=7;i++){
  const a=southFrame(g,through,i),b=atRoad(r,i),l=a.pt(-a.w,.045);
  const left=i?b.pt(-b.w,0):l,right=b.pt(b.w,0);
  const f=smooth((i-4)/3),R=l.map((x,k)=>x+f*(right[k]-x));
  edges.push([left,R,l]);
  for(const [v,d] of [[left,-1],[R,1]]){
   arr.push(...v);track.push(b.w*d,b.m,b.w,0);
   lane.push(b.w-.33,0,0,-9999);red.push(0);wear.push(100,0,0,0)
  }
  if(!i)continue;
  const k=i*2;
  ids.push(k-2,k,k+1);if(i>1)ids.push(k-2,k+1,k-1);
  const [u,v,c]=edges[i-1],p=atRoad(r,i-1);
  if(i>=5)G.quad(0,c,v,R,l,0x837e72,p.m,0,b.m,2);
  if(i>=3)beam(G,p,b,-1);
  if(i>=7)beam(G,p,b,1);
  const down=w=>[w[0],w[1]-2.04,w[2]];
  G.quad(0,u,left,down(left),down(u),0x787266,p.m,0,b.m,2)
 }
 const geo=new T.BufferGeometry();
 for(const [k,v,n]of [['position',arr,3],['curbRed',red,1],['stripUV',track,4],['laneInfo',lane,4],['wearInfo',wear,4]])geo.setAttribute(k,new T.Float32BufferAttribute(v,n));
 geo.setIndex(ids);geo.computeVertexNormals();
 const deck=new T.Mesh(geo,surfaceMaterial(kit));deck.name='台16 台21 水里東交接';deck.receiveShadow=true;
 node.add(deck);G.finish();return node
}
