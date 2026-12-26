import {shopWalks} from './footways.js';
import {zhishanLights} from './zhishanLights.js';
import {zhishanFront} from './zhishanFront.js';
import {zhishanBuildings} from './zhishanBuildings.js';
import {xiashan} from './xiashan.js';
import {fittings,surface} from './fittings.js';
import {beginRouteMirrors} from './convexMirrors.js';
import {opposite} from './opposite.js';
import {zhuzihu} from './zhuzihu.js';
import {yangde} from './yangde.js';
import {yangdeBuildings} from './yangdeBuildings.js';
import {jingshanBuildings} from './jingshanBuildings.js';
import {zhonghuBuildings} from './zhonghuBuildings.js';
import {coastBuildings} from './coastBuildings.js';
import {zhishan} from './zhishan.js';
// Urban fittings, building forecourts and adjoining lanes. All meshes are
// formed in local metres, then grouped for frustum and district culling.
import * as T from '../vendor/three.module.min.js';
import {branches} from './branches.js';
import {branchDistance} from './branch-space.js';
import {sites} from './urbanSites.js';
const V=T.Vector3,{sin,cos,PI,floor,abs,min,max,hypot}=Math;
const charcoal=0x292c30, galvanised=0x8b928c, pearl=0xd2d2ca, blue=0x1578ab,amber=0xe4a635;
const iris=0x0f2d39, silver=0xbdbeb5, vermilion=0xc34826;
function available(site,k,space=.6){
 const p=site.side(k*(site.edge+.85));return branchDistance(p.x,p.z,true)>space;
}
function power(d,at,start,end,k){
 let last;
 const {piece,rod}=d;
 for(let s=start;s<=end;s+=31){
  if(abs(s-9758)<6)continue;
  const site=at(s),p=site.side(k*(site.edge+.93));
  if(!available(site,k))continue;
  d.face(p,site.yaw);d.wall(0,0,.3);
  piece(0x9a958b,0,4.1,0,.228,10.1,.228,'round');
  piece(0x716d62,0,.397,0,.312,1.12,.312,'round');
  for(let i=0;i<6;i++)piece(i%2?charcoal:amber,0,.52+.154*i,0,.261,.151,.261,'round',.22);
  for(let y of [4.28,5.44,6.6,7.86,8.51])piece(0x5f605d,0,y,0,.271,.081,.271,'round');
  for(const y of [8.37,6.9]){
   piece(0x635d51,0,y,0,1.51,.108,.118);
   for(const a of [-.64,.64]){
    rod(0x5c645f,new V(0,y-.54,0),new V(a,y,0),.047);
    piece(0xbfc6bc,a,y+.091,0,.131,.209,.131,'round');
    piece(0x9eae9f,a,y+.127,0,.182,.036,.18,'round');
   }
  }
  if((s-start)%124===0){
   piece(0x7b7f7d,.35,6.09,0,.61,1.13,.61,'round');
   for(const y of [5.51,6.67])piece(0xa0a196,.35,y,0,.677,.07,.677,'round');
   for(const a of [.18,.48]){
    piece(iris,a,6.855,0,.087,.34,.087,'round');
    for(let j=0;j<4;j++)piece(0x526567,a,6.72+.07*j,0,.142,.024,.142,'round');
   }
   piece(0x7b736c,0,5.45,0,1.35,.102,.31);
  }
  if(last){
   d.face(new V(),0);
   const ends=[[-.63,8.6], [.63,8.6], [.63,7.1], [.1,5.55], [.14,5.715]];
   for(let t=0;t<ends.length;t++){
    const [x,y]=ends[t],u=new V(x,y,0);
    const a=u.clone().applyAxisAngle(new V(0,1,0),last.yaw).add(last.p);
    const b=u.clone().applyAxisAngle(new V(0,1,0),site.yaw).add(p);
    let previous=a;
    for(let j=1;j<=7;j++){
     const f=j/7,q=a.clone().lerp(b,f);
     q.y-=f*(1-f)*(t>2?3.2:2.1);
     rod(charcoal,previous,q,t>2?.042:.029,'rib');previous=q;
    }
   }
  }
  last={p,yaw:site.yaw};
 }
}
function signal(d,site){
 const {rod,piece}=d;
 d.face(site.side(site.edge+.625),site.yaw);
 d.wall(0,0,.31);
 piece(galvanised,0,3,0,.208,7.29,.208,'round');
 piece(0x454d4d,0,.79,0,.246,1.66,.246,'round');
 for(let i=0;i<4;i++)piece(amber,0,.39+i*.318,0,.258,.14,.258,'round',.21);
 const L=site.edge*.74;
 rod(galvanised,new V(0,5.87,0),new V(-L-1,5.87,0),.115);
 rod(galvanised,new V(0,6.54,0),new V(-L*.867,5.87,0),.046);
 for(const [x,y,scale] of [[-L,5.49,1],[-.45,3.18,.76]]){
  piece(charcoal,x,y+.33,0,.09,.38,.118);
  piece(0x242e32,x,y,.08,1.321*scale,.523*scale,.214);
  for(let i=-1;i<=1;i++){
   const px=x+i*.414*scale;
   piece(0x0d1918,px,y,.218,.393*scale,.074,.393*scale,'round',PI/2);
   piece([0x662220,0x615126,0x20ed90][i+1],px,y,.259,.317*scale,i===1?.317*scale:.032,i===1?.034:.317*scale,i===1?'globe':'round',i===1?0:PI/2);
   piece(0x192023,px,y+.179*scale,.302,.328*scale,.044,.205);
  }
 }
 piece(0x4e5350,0,1.96,0,.351,.604,.42);
}
function shelter(d,site,k,s){
 const {piece,rod}=d;d.face(site.side(k*(site.edge+1.14)),site.yaw-k*PI*.5);
 d.wall(0,-.37,3.61);
 piece(0x85867f,0,-.307,0,3.88,.95,1.798);
 piece(0xafa9a1,0,.17,0,3.82,.052,1.73);
 for(const x of [-1.776,0,1.776]){
  piece(0x4e5c5e,x,1.481,-.54,.102,2.68,.12);
  piece(silver,x,.307,-.54,.203,.26,.208);
  rod(0x4e5c5e,new V(x,2.26,-.54),new V(x,2.7,.74),.077);
 }
 for(const x of [-.88,.88])piece(0x77b9ba,x,1.48,-.546,1.69,2.15,.032,'glass');
 for(let i=0;i<5;i++)piece(0x879b9a,0,2.76+.11*cos(.62*(i-2)),(i-2)*.397,4.036,.047,.41,'box',sin(i*.62)*.12);
 for(const x of [-1.92,1.92])piece(0x39575b,x,2.78,0,.11,.13,2.015);
 piece(0x365858,0,2.78,.97,4.17,.168,.102);
 for(const x of [-1.27,.21])piece(0x536467,x,.44,-.16,.129,.48,.64);
 if(s===32491)for(let i=0;i<4;i++){
  const paint=[0x366985,0xcc6439,0xd3af45,0x429294][i];
  piece(paint,-1.333+.529*i,.694,-.109,.489,.084,.48);
  piece(paint,-1.333+.529*i,.875,-.332,.489,.387,.067,'box',-.122);
 }else for(let i=0;i<4;i++)piece(0x7b5942,-.51,.709,-.35+.137*i,2.113,.069,.137);
 if(s===17444){
  piece(0xe4e3d9,0,2.922,0,4.203,.135,2.079);
  for(const x of [-1.776,0,1.776])piece(silver,x,1.498,-.471,.105,2.736,.114);
  piece(pearl,0,2.839,.991,4.196,.253,.149);
  for(const x of [-1.846,1.846])piece(pearl,x,1.531,.81,.119,2.67,.121);
 }
 piece(0x33565d,1.048,1.56,-.48,1.22,1.76,.129);
 piece(0xe0ddd1,1.048,1.56,-.41,1.15,1.64,.034);
 piece(0x137480,1.048,2.204,-.37,1.13,.221,.03);
 for(let i=0;i<7;i++){
  const x=.618+i*.143;
  piece(i%3===0?0x4d8c98:0xcc612e,x,1.416,-.38,.048,1.17,.033);
  for(let j=0;j<6;j++)piece(charcoal,x,1.934-.18*j,-.356,.103,.023,.014);
 }
 piece(0xeeeeda,-.4,2.692,-.1,1.42,.064,.14,'light');
 piece(0x496983,-1.997,1.321,.48,.075,2.42,.075,'round');
 piece(blue,-1.997,2.383,.48,.452,.86,.064,'box',0,k*PI*.5);
 for(let i=0;i<4;i++)piece(0xe2e9de,-1.997,2.53-i*.13,.48,.085,.043,.297);
}
function scooter(d,site,k,n){
 const {piece,rod}=d;
 const paint=[0x444d51,0x633232,0x215b87,0xcecbc0,0x383a41,0x978774][n%6];
 const market=site.p?.x>4500&&site.p?.z< -6000;
 const x=k*(site.edge+(market?.91:-.639));
 const stand=site.side(x);
 if(market)stand.y+=.113;
 d.face(stand,site.yaw+k*(market?.25+.12*cos(n*8.26):.54+.27*cos(n*8.26)));
 d.wall(0,0,.29,1.53);
 if(!globalThis.palaceStudy)piece(0x393837,0,.024,0,.436,.015,1.681,'orb');
 d.vehicle('scooter',paint);
}
function marketArcade(d,at){
 const {piece,rod}=d;
 for(let i=0;i<5;i++){
  const a=at(32543+i*10.89);
  d.face(a.side(-9.81),a.yaw+PI/2);
  const rust=0xbc552c;
  for(const sign of [-1,1]){
   const x=sign*5.445;
   for(const z of [-1.27,1.27]){
    piece(rust,x,2.21,z,.226,5.3,.217);
    piece(0x6a6a62,x,.382,z,.32,1.102,.35);
    rod(rust,new V(x,3.34,z),new V(x-sign*1.06,4.28,z),.091);
   }
  }
  for(const z of [-1.31,1.31]){
   piece(rust,0,4.37,z,11.02,.342,.192);
   piece(0x7a3d29,0,4.592,z,11.03,.102,.274);
  }
  for(let j=0;j<9;j++)piece(0xbec3c0,-5.45+j*1.36,4.73,0,.091,.14,3.52);
  for(let j=0;j<8;j++)piece(j%2?0x76888a:0x8caaa7,-4.76+j*1.36,4.762,0,1.31,.063,3.61,'box',.061);
  piece(0xb75730,0,4.622,1.847,10.98,.3,.073);
  piece(0xfbe5b7,0,4.208,1,2,.055,.109,'light');
 }
 for(let j=0;j<13;j++){
  const a=at(32548+j*3.44);d.face(a.side(-6.804),a.yaw);
  piece(0x77756b,0,.366,0,.124,1.21,.12,'round');
  for(const y of [.55,.879])piece(0xa8aaa8,0,y,1.725,.059,.073,3.48);
 }
}
export function urban(scene,g,U,make,at,frontage){
 const mirrors=beginRouteMirrors(scene);
 const update=[branches(scene,g,U)];
 if(g.controls){
  const paint=new Map();
  function stamp(s,x,word,forward=true){
   if(!paint.has(word)){
    const c=document.createElement('canvas');c.width=c.height=256;
    const brush=c.getContext('2d');brush.textAlign='center';brush.textBaseline='middle';
    brush.font='900 228px Microsoft JhengHei,sans-serif';brush.fillStyle=forward?'#e4e1d4':'#d9a82d';
    brush.fillText(word,128,139,240);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    paint.set(word,new T.MeshStandardMaterial({map:tex,alphaTest:.38,roughness:.78,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));
   }
   const geo=new T.PlaneGeometry(1,1,1,6),pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++){
    const k=forward?1:-1,p=surface(g,s+k*pos.getY(i)*3.56,x+k*pos.getX(i)*1.64);
    pos.setXYZ(i,p.x,p.y,p.z);
   }
   geo.computeVertexNormals();const mesh=new T.Mesh(geo,paint.get(word));mesh.receiveShadow=true;
   scene.add(mesh);
  }
  stamp(15604.6,1.86,'停');stamp(15629,-1.97,'40',false);
  for(const pt of g.controls)if(pt.textSlow)stamp(pt.s-12.7,1.87,'慢');
 }
 function district(name,fn){
  const d=make(name);
  fn(d);update.push(d.flush());
 }
 sites(district,at,g,frontage);
 zhishan(district,at,g,frontage,scooter);
 district('至善路二段 · 力行街至故宮路',d=>zhishanFront(d,at));
 zhishanBuildings(district,at,g);
 district('至善路 · 雙臂路燈與橋尾指示牌',d=>zhishanLights(d,at,g));
 yangde(district,at,g,frontage);
 yangdeBuildings(district,at,g);
 district('菁山路 · 林下候車處',d=>{
  const a=at(12103.2);
  if(!available(a,-1,1.93))return;
  d.face(a.side(-a.edge-1.31),a.yaw+PI*.5);
  d.piece(0x77776a,0,-.195,0,4.35,.64,1.74);
  for(const x of [-1.03,1.03])d.piece(0x585748,x,.304,0,.16,.41,.463);
  for(let j=-2;j<=2;j++)d.piece(0x5a4739,0,.524,j*.097,2.78,.077,.089);
  for(const x of [-1.63,1.63])d.piece(0x40392e,x,1.23,-.38,.09,2.26,.097);
  d.piece(0x524632,0,2.343,-.38,3.38,.114,.148);
  d.piece(0x897964,0,1.684,-.373,3.148,1.079,.071);
  d.plaque(0,1.69,-.307,2.84,.796,'冷水坑　→','#f2eedc','#485743');
 });
 jingshanBuildings(district,at,g);
 zhonghuBuildings(district,at,g);
 coastBuildings(district,at,g);
 shopWalks(district,at,g,scooter);
 zhuzihu(district,at,g,frontage);
 xiashan(district,at,g,frontage);
 district('至善路二段 · 對街住宅與停車場',d=>opposite(d,at,g));
 const blocks=[
  [0,3100,'故宮外圍與雙溪'],
  [3100,6700,'仰德大道'],
  [6700,10400,'文化大學與菁山街區'],
  [10400,15300,'冷水坑候車亭'],
  [15300,18000,'陽金公路候車亭'],
  [18000,22200,'馬槽與上磺溪'],[22200,26600,'陽金公路山區'],[26600,31400,'陽金公路下坡'],
  [31400,32560,'金山中正路'],
  [32560,32800,'金山區公所與市場']
 ];
 const shelters=[[2190,1],[3652,-1],[6410,-1],[7200,1],[8879,-1],[9182,1],[9758,-1],[13721,1],[14860,-1],[17444,1],[17781,1],[29010,-1],[31623,-1],[31686,-1],[32491,1]];
 const scooters=[[776,1,6],[2478,1,4],[9005,1,5],[9670,-1,3],[31716,1,4],[32282,-1,5],[32567,1,7],[32597,1,3]];
 for(const [a,b,name] of blocks)district(name,d=>{
  fittings(d,at,g,a,b,mirrors);
  const here=s=>s>=a&&s<b;
  for(const t of g.controls||[]){
   if(!here(t.s)||!t.signal)continue;
   for(let n=t.span+2;n<t.span+17;n+=.8){
    const q=at(t.s+n);if(!available(q,1))continue;signal(d,q);break;
   }
  }
  for(const [s,k] of shelters)if(here(s)&&available(at(s),k,s===17444||s===17781?.95:2.5))shelter(d,at(s),k,s);
  for(const [s,k,n] of scooters)if(here(s))for(let j=0;j<n;j++)if(available(at(s+1.86*j),k,1))scooter(d,at(s+1.86*j),k,j+floor(s));
  if(here(32586))marketArcade(d,at);
  if(here(31999))for(let s=31702;s<32010;s+=5.4){
   const site=at(s);if(!available(site,1,1.5))continue;d.face(site.side(site.edge+.166),site.yaw);
   d.piece(0x443d31,0,.069,0,.231,.105,.223,'round');
   d.piece(0xe5ad26,0,.4,0,.087,.689,.087,'round');
   for(const h of [.49,.632])d.piece(pearl,0,h,0,.098,.091,.098,'round');
  }
 });
 for(const [a,b] of [[2140,3450],[6205,6622],[7360,8770],[8867,10022],[31180,31791],[31866,32540]]){
  for(let s=a;s<b;s+=434)district('架空線路 '+s,d=>power(d,at,s,Math.min(s+433,b),-1));
 }
 return (cam,env)=>{for(const fn of update)fn(cam,env)};
}
