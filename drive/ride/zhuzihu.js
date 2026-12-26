// Survey notes 106–150. Local stations are distances on the 3-D drive,
// signage and structures are modelled at estimated sizes in metres.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {branchDistance,branchClear} from './branch-space.js';
import {parked} from './urbanSites.js';
import junctions from './intersections.js';

const {PI,cos,sin,max,min}=Math;
const dark=0x3b403e,wood=0x654936,beam=0x47372a,stone=0x848173,slate=0x68695f,
  buff=0xb9b4a3,white=0xe4e0ce,metal=0xa7ada7,yellow=0xe3ae28,red=0xbc3928;
const up=new V(0,1,0);
const dr=(yaw,x,z=0)=>new V(x,0,z).applyAxisAngle(up,yaw);
const near=(p,r=.37)=>branchDistance(p.x,p.z,true)<r;

function marker(d,label,blue=false){
 const {piece,plaque}=d;
 piece(metal,0,1,0,.069,2.55,.069,'round');
 piece(dark,0,.194,0,.132,.61,.132,'round');
 for(const y of [.108,.29])piece(yellow,0,y,0,.135,.092,.135,'round');
 if(blue){
  piece(white,0,1.83,0,.712,.761,.112);
  plaque(0,1.83,.063,.647,.693,'P','#1d5392','#f7faf4');
 }else{
  piece(red,0,1.95,0,.73,.134,.117);
  plaque(0,1.65,.065,.74,.534,'公車站','#e7e5d7','#154d3a');
 }
 plaque(0,1.198,.058,1.11,.359,label,'#efece1','#253d3b');
}

// Gate hinges stand on the kerbs. Raised arms leave each direction open.
function gate(d,g,id,exit){
 const {piece,plaque,rod}=d;
 const path=junctions.find(j=>j.id===id).arms.find(a=>a.service==='parking_aisle');
 const [a,b]=exit?path.points.slice(0,2):path.points.slice(2,4);
 const yaw=Math.atan2(a[0]-b[0],a[1]-b[1])+(exit?PI:0);
 const p=new V(a[0],0,a[1]).lerp(new V(b[0],0,b[1]),exit?.57:.37);
 const x=-path.w*.5-.81;
 const base=p.clone().add(dr(yaw,x));base.y=g.height(base.x,base.z);
 d.face(base,yaw);
 piece(slate,0,-.319,0,1.12,1.148,4.29);
 piece(yellow,0,.196,0,1.18,.14,4.32);
 for(let i=0;i<8;i++)piece(dark,0,.185,-1.86+i*.522,1.19,.154,.253);
 piece(buff,0,.294,0,1.165,.105,4.31);
 piece(0xd18a25,0,.987,-.78,.427,1.31,.419);
 piece(dark,0,1.556,-.78,.442,.227,.43);
 piece(white,0,1.14,-.78,.453,.36,.441);
 // Broken red and white reflective pattern on the counterbalanced arm.
 const arm=t=>new V(.203+.177*t,1.52+.984*t,-.554);
 for(let i=-2;i<12;i++)rod(i%2?red:white,arm(i*.284),arm((i+1)*.284),.094,'box');
 piece(0x444d48,.223,1.56,-.542,.223,.228,.141);
 piece(0x3c494c,0,1.088,.81,.41,1.46,.52);
 piece(white,0,1.541,.81,.49,.72,.57);
 piece(0x213437,.245,1.65,.81,.03,.247,.371);
 piece(yellow,.28,1.41,.81,.068,.088,.29);
 piece(dark,0,1.922,.81,.67,.076,.749);
 piece(0x8f999d,-.29,1.72,-1.62,.077,3.34,.077,'round');
 piece(white,-.27,2.981,-1.52,.213,.18,.56,'box',.29);
 piece(dark,-.27,2.908,-1.244,.161,.111,.094,'box',.29);
 plaque(.02,2.47,-1.46,1.01,.494,exit?'出口':'入口',exit?'#9d3229':'#125944','#f6f3dd');
}

// The stone bank at the uphill edge of the visitor car park tapers down
// to a narrow raised walkway at the crossing. Keep the drainage strip open.
function visitorBank(d,at){
 const {piece,rod}=d;
 let last;
 for(let j=0;j<50;j++){
  const s=13827.7+j*1.472,t=at(s),p=t.side(-t.edge-1.07);
  if(near(p,.83)){last=null;continue}
  d.face(p,t.yaw);
  const h=.32+1.94*min(1,max(0,(s-13828)/13),max(0,(13884.3-s)/9.85));
  piece(0x524f43,-.55,h*.5-.45,0,1.89,h+.91,1.572,'masonry');
  piece(0x706d5d,-.6,h+.035,0,2.06,.099,1.56);
  if(s<13880){
   // Cap planting and a smaller irregular row behind the coping.
   piece(j%3?0x465635:0x626840,-.56,h+.201,0,1.78,.59+.31*cos(j*4),1.953,'orb');
   piece(j%4?0x33482e:0x565e38,-1.47,h+.45,0,1.91,.962+.386*sin(j*8),2.12,'orb');
  }
  piece(0x7e7d72,.764,-.12,0,.613,.318,1.56);
  if(j%2===0){
   piece(0x333937,.759,.045,0,.317,.023,.535);
   for(let q=-3;q<=3;q++)piece(0x5e615a,.759,.061,q*.071,.333,.018,.032);
  }
  if(s<13874){last=null;continue}
  const u=t.side(-t.edge-.89).addScaledVector(up,h+.08);
  d.face(u,t.yaw);
  piece(beam,0,.427,0,.118,.945,.122);
  piece(wood,0,.902,0,.145,.08,.151);
  if(last){
   d.face(new V(),0);
   for(const y of [.38,.817])rod(wood,last.clone().addScaledVector(up,y),u.clone().addScaledVector(up,y),.093);
  }
  last=u;
 }
}
function parking(d,at,g){
 visitorBank(d,at);
 gate(d,g,305937254,false);gate(d,g,2689319092,true);
 const {piece}=d,paints=[0xdcdcd5,0x43474b,0xa1a9ac,0x414f61,0x815551,0xeee9db];
 for(let i=0;i<19;i++){
  const s=13831+i*2.665,t=at(s),p=t.side(13.79);
  if(!branchClear(p,t.yaw,5.82,1.37,1.37,.34))continue;
  p.y=g.height(p.x,p.z)+.223;
  d.face(p,t.yaw);
  piece(0x575957,0,-.562,0,5.83,1.134,2.72);
  piece(white,0,.018,-1.262,5.28,.024,.09);
  piece(white,-2.56,.018,0,.088,.026,2.63);
  piece(stone,2.218,.071,0,.205,.133,1.27);
  piece(buff,2.77,.129,0,.239,.276,2.72);
  if([0,3,7,8,13,15,18].includes(i))continue;
  p.y+=.026;
  parked(d,p,t.yaw+(i%4?PI/2:-PI/2)+.043*sin(i*7),paints[i%paints.length]);
 }
}

function bench(d,z=0){
 const {piece}=d;
 for(let x of [-.93,.93]){
  piece(slate,x,.232,z,.189,.41,.436);
  piece(dark,x,.598,z-.208,.068,.672,.065);
 }
 for(let j=0;j<4;j++)piece(wood,0,.462,z-.129+.094*j,2.31,.089,.083);
 for(let j=0;j<3;j++)piece(wood,0,.698+.119*j,z-.171,2.31,.103,.062);
}

function shelter(d,at){
 const t=at(17123.4),p=t.side(-t.edge-1.88);
 const {piece,plaque}=d;
 d.face(p,t.yaw+PI/2);
 piece(stone,0,-.27,0,4.88,.868,2.412);
 piece(0xafa99b,0,.174,0,4.94,.086,2.423);
 piece(0x968e81,0,1.44,-.995,4.74,2.59,.172);
 piece(0xd0ccc2,0,2.831,.12,5.225,.243,2.834);
 piece(0x636960,0,3.003,.11,5.313,.104,2.941);
 for(let k of [-1,1]){
  piece(0x87877f,k*2.27,1.44,0,.174,2.6,2.12);
  piece(0xbbbbb2,k*2.262,1.457,1.07,.194,2.656,.101);
  piece(0x99978c,k*1.49,.411,-.511,.292,.609,.596);
 }
 piece(0xafac9f,0,.705,-.479,3.99,.126,.695);
 piece(0x546358,0,1.72,-.876,1.71,1.41,.09);
 for(let i of [-1,0,1]){
  piece(white,i*.49,1.72,-.812,.422,1.221,.043);
  for(let j=0;j<8;j++)piece(j?metal:red,i*.49,2.21-.132*j,-.78,.35,.029,.028);
 }
 plaque(0,2.649,1.525,2.38,.423,'竹子湖路','#2b5547','#f1f2e6');
}

// Keep the distances between posts along the actual road edge, changing
// height at both ends of each beam. Leave a generous gap at every branch.
function guard(d,at,start,end,k,mode='wood',offset=.54){
 const {piece,rod}=d;
 const masonry=mode==='stone',steel=mode==='steel';
 let prev=null;
 for(let s=start;s<=end;s+=masonry?1.57:1.94){
  const t=at(s),p=t.side(k*(t.edge+offset));
  if(near(p,1.29)){prev=null;continue}
  d.face(p,t.yaw);
  if(masonry){
   piece(slate,0,-.022,0,.57,.397,.69);
   piece(0x9c9988,0,.294,0,.475,.47,.541);
   piece(0xabaa97,0,.572,0,.488,.085,.555);
   piece(0xe7aa37,0,.364,.282,.136,.089,.024);
  }else{
   piece(steel?stone:beam,0,.218,0,.189,1.519,.181,'round');
   piece(steel?buff:wood,0,.989,0,.188,.053,.181,'round');
   if(prev){
    d.face(new V(),0);
    for(let y of [.38,.826]){
     const a=prev.clone().addScaledVector(up,y),b=p.clone().addScaledVector(up,y);
     rod(steel?metal:wood,a,b,steel?.087:.126);
     if(!steel)rod(0x896c57,a.addScaledVector(up,.051),b.addScaledVector(up,.051),.034);
    }
   }
   prev=p;
  }
 }
}
function chevrons(d,at,s,count,k,offset=.99){
 const {piece,rod}=d;
 for(let i=0;i<count;i++){
  const t=at(s+i*6.47),p=t.side(k*(t.edge+offset));
  if(near(p,.92))continue;
  d.face(p,at(s+i*6.47-8).yaw);
  piece(metal,0,.712,0,.068,2.01,.068,'round');
  for(let j=0;j<7;j++)piece(j%2?dark:yellow,0,.104+.133*j,0,.079,.142,.079,'round');
  piece(dark,0,1.52,0,.728,1.006,.099);
  piece(yellow,0,1.52,.062,.671,.944,.046);
  for(let side of [-1,1])rod(0x191d1a,new V(k*.191,1.52+side*.374,.147),new V(-k*.137,1.52,.147),.122,'box');
 }
}
function parkingForecourt(d,at){
 const {piece}=d;
 for(let s of [23138.7,23140.35,23142,23143.65,23145.3,23156.5,23158.15,23159.8,23161.45]){
  const t=at(s),p=t.side(t.edge+1.62);
  if(!branchClear(p,t.yaw,3.04,.86,.86,.55))continue;
  d.face(p,t.yaw);
  piece(slate,0,-.34,0,3.08,.892,1.93);
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
   piece((i+j)%2?0x9e9b8e:0xa7a599,i*.601,.129,j*.559,.589,.088,.549);
  }
  piece(slate,-.948,.198,0,.518,.141,.518,'round');
  piece(0x787970,-.948,.457,0,.528,.565,.528,'orb');
 }
}
function gateFence(d,at,s,k){
 const {piece,rod}=d,t=at(s),p=t.side(k*(t.edge+1.78));
 if(!branchClear(p,t.yaw,.5,2.95,2.95,.68))return;
 d.face(p,t.yaw);
 piece(stone,0,.145,0,.471,.832,5.72);
 for(let z of [-2.7,0,2.7])piece(dark,0,1.29,z,.101,1.94,.101);
 for(let y of [.568,2.19])piece(dark,0,y,0,.081,.081,5.51);
 for(let i=-19;i<=19;i++){
  for(let k of [-1,1]){
   const z=.181*i,a=max(0,-2.69-z),b=min(1.6,2.69-z);
   if(b-a<.04)continue;
   rod(0x657669,new V(0,.572+a,k*(a+z)),new V(0,.572+b,k*(b+z)),.013,'rib');
  }
 }
}
export function zhuzihu(district,at,g){
 function signpost(d,s,k,text,parking=false){
  const t=at(s),p=t.side(k*(t.edge+1.31));
  if(near(p,1))return;
  d.face(p,t.yaw);
  marker(d,text,parking);
 }
 district('菁山路 · 步道與候車處',d=>{
  chevrons(d,at,11793,5,-1);
  guard(d,at,11908,11923,1,'stone',.98);
  const t=at(12103),p=t.side(-t.edge-1.33);
  d.face(p,t.yaw+PI/2);
  bench(d);
  signpost(d,12106.8,-1,'菁山路');
  signpost(d,12704.4,-1,'菁山路');
  guard(d,at,12637,12656,-1,'stone',.87);
  guard(d,at,13538,13564,1,'stone',1.12);
 });
 district('冷水坑 · 停車出入口',d=>{
  parking(d,at,g);
  signpost(d,13813.3,1,'停車場 →',true);
  signpost(d,13898.6,1,'出口',true);
 });
 district('中湖戰備道路 · 草坡涼亭',d=>{
  // The bath pavilion now follows roof 409242370 in zhonghuBuildings.
  // A walking link hugs the inner kerb here. Keep its full width open.
  guard(d,at,14065.5,14074.7,-1);
  guard(d,at,14106.3,14126,-1);
  signpost(d,14429,1,'← 停車場',true);
  signpost(d,14451,-1,'停車場',true);
 });
 district('竹子湖路 · 候車亭',d=>{
  shelter(d,at);
  signpost(d,17120.02,-1,'停車場',true);
 });
 district('馬槽 · 分岔處',d=>signpost(d,19402,1,'竹子湖路'));
 district('竹子湖路 · 彎道',d=>{
  guard(d,at,20587.6,20626,-1,'stone',.98);
  chevrons(d,at,20590,6,-1,1.52);
  guard(d,at,21481,21523,1,'wood',.946);
 });
 district('七股山 · 山徑入口',d=>{
  chevrons(d,at,22119,7,1);
  guard(d,at,22165,22191,1);
  guard(d,at,22902,22920,-1,'stone',1.05);
 });
 district('上磺溪橋 · 停車指標',d=>{
  parkingForecourt(d,at);
  signpost(d,23137.4,1,'停車場 →',true);
 });
 district('陽金公路 · 農地',d=>{
  gateFence(d,at,24344.5,1);
  chevrons(d,at,24611,5,-1);
  const t=at(24234),p=t.side(t.edge+1.74);
  d.face(p,t.yaw);
  d.piece(dark,0,.973,0,.083,2.62,.083,'round');
  d.plaque(0,1.978,.09,1.797,.455,'陽金公路','#205539','#f4f1df');
  for(let j=0;j<8;j++){
   const t=at(24244.8+j*.888),p=t.side(t.edge+1.56+.47*cos(j*5));
   if(near(p,1))continue;
   d.face(p,t.yaw);
   d.piece(j%2?slate:stone,0,.162,0,.82+.287*cos(j*7),.99+.366*sin(j*5),1.18,'orb',j*1.31);
  }
 });
}
