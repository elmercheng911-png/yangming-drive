// Tai 2A uphill, Zhongxing junction to the Xiaoyoukeng connection.
// Station distances use westRoad, in metres. OSM contributors (ODbL):
// 2949195377–80, 1503508222/8235/8238, 374912754, 5577960544.
// Openings are cut by westScene's original swept junction test. Height,
// finish, hardware and dimensions between survey controls are estimates.
import {Vector3 as V,MeshStandardMaterial} from '../vendor/three.module.min.js';
import west from './westRoad.js';

const {route,widths,stations}=west;
const steel=0x7a807c,iron=0x333831,paint=0xd5d2bf,wood=0x594537;
const amber=0xeeb63b,slab=0x76796e;
function frame(i){
 const p=new V(...route[i]),a=route[i-1],b=route[i+1];
 const dir=new V(b[0]-a[0],0,b[2]-a[2]).normalize();
 const side=new V(-dir.z,0,dir.x);
 const at=(x,y=0,z=0)=>p.clone().addScaledVector(side,x).addScaledVector(dir,z).setY(p.y+y);
 return {at,dir,side,yaw:Math.atan2(-dir.x,-dir.z),hw:widths[i]/2};
}

// Alternate shoulder profiles replace, never stack on, the default steel
// rail and retaining wall. The driving surface and collision edge stay put.
export function shoulderProfile(i,k,O,bar,yaw,piece,metal,cats,stone){
 if(i<2190||i>2970)return false;
 const left=k<0,between=(a,b)=>i>=a&&i<=b;
 const footway=left&&(between(2190,2204)||between(2538,2562))||
    !left&&(between(2195,2208)||between(2540,2586));
 if(footway){
  const width=i<2250?2.46:left?2.38:1.83;
  bar(width*.5+.063,-.11,width,.49,0x8e8979);
  bar(.145,.117,.198,.192,0xb2ae9e);
  bar(.411,.129,.157,.051,0x615f57);
  return true;
 }
 const reflect=left?(between(2598,2660)||between(2919,2961)):between(2209,2240);
 if(reflect){
  bar(.46,.025,.62,1.76,0x494c47);
  bar(.46,.932,.675,.109,0x61635b);
  // A short amber strip recessed into a dark fixing plate, one every 2 m.
  piece(O(.133,.765,-.72),[.04,.124,.65],yaw,iron,metal);
  piece(O(.103,.765,-.72),[.022,.081,.586],yaw,amber,cats);
  if((i&3)===1){
   piece(O(.138,.424),[.013,.784,.026],yaw,0x303530);
   piece(O(.126,.228,-.38),[.057,.117,.104],yaw,0x232722);
  }
  return true;
 }
 if(left&&between(2318,2452)){
  bar(.289,.004,.497,.242,0x827f6e);
  // Stone boundary blocks, staggered relative to the ~1.98 m mesh samples.
  const u=(stations[i]-stations[2317])%2.61;
  if(u<stations[i]-stations[i-1]){
   piece(O(.287,.354,-u),[.405,.577,.525],yaw,0x949284,stone);
   piece(O(.287,.658,-u),[.44,.079,.564],yaw,0xb1ae9c);
   piece(O(.287,.519,-u-.27),[.141,.069,.024],yaw,amber,cats);
  }
  return true;
 }
 if(!left&&between(2340,2398)){
  // Lower the bank in the sight-line of the five left chevrons.
  const h=1.09+Math.min(1.25,Math.max(0,2367-i,i-2391)*.123);
  bar(.65,h*.5-.53,.72,h+1.06,0x797665,stone);
  bar(.65,h+.029,.789,.125,slab);
  bar(.104,.034,.145,.078,0x484640);
  return true;
 }
 if(between(2748,2870)||!left&&between(2919,2961)){
  // Low shoulder and drainage lip on the bamboo straight and open bank.
  bar(.283,-.127,.585,.329,0x7e8175);
  bar(.497,.071,.129,.122,0x979587);
  if(!left&&i%4===2)piece(O(.23,.055),[.314,.022,.58],yaw,iron,metal);
  return true;
 }
 return false;
}

export function approach({beam,piece,post,sign,metal,stone,cats}){
 const glass=new MeshStandardMaterial({roughness:.17,metalness:.23,transparent:true,opacity:.31,depthWrite:false});
 function stop(i,x,name){
  const {at:loc,yaw,side}=frame(i),k=Math.sign(x);
  const at=(d,h)=>loc(d,h,i===2553?.887:0);
  const B=(y,w,h,l,c)=>piece(at(x,y),[w,h,l],yaw,c,metal);
  post(at(x,-.36),2.94,.078,steel,metal);
  B(.203,.132,.383,.132,iron);
  B(1.33,.093,.791,.392,0xedeadb);
  B(1.57,.098,.114,.398,0x38616b);
  for(let n=0;n<4;n++)B(1.395-n*.092,.102,.023,.321,0x828a83);
  sign(at(x-k*.074),side.clone().multiplyScalar(k),name,'','bus',1.01,.402,1.898,true);
  B(2.354,.13,.076,1.09,0x923d32);
 }
 // Glass shelters are open towards the kerb. The municipal stops and
 // benches are separate from the timber park information signs.
 function shelter(i,depth,length){
  const {at,yaw}=frame(i),hh=length*.5;
  const box=(x,y,z,w,h,l,c,m=metal)=>piece(at(-depth+x,y,z),[w,h,l],yaw,c,m);
  box(0,.04,0,1.92,.292,length+.226,slab,stone);
  for(let j=-1;j<=1;j++){
   const z=j*(hh-.11);
   box(-.728,1.405,z,.121,2.523,.115,steel);
   box(-.728,.314,z,.213,.266,.183,iron);
   box(-.025,2.555,z,1.94,.112,.11,iron);
   if(j){
    box(-.727,1.472,j*(hh-.11)*.5,.028,1.827,hh-.21,0xb1d3ce,glass);
    box(-.664,1.182,j*(hh-.11)*.5,.04,.044,hh-.21,paint);
    box(-.09,1.471,z,1.155,1.818,.023,0xafc9c7,glass);
    box(.485,1.411,z,.064,2.321,.058,steel);
    box(-.422,.41,z*.805,.374,.421,.139,iron);
   }
  }
  for(let j=0;j<4;j++)box(-.622+.128*j,.639,0,.115,.078,length-.772,wood);
  box(-.668,.913,0,.094,.285,length-.772,wood);
  box(-.626,1.742,-hh*.54,.079,.876,hh*.62,paint);
  for(let n=0;n<8;n++)box(-.576,2.053-n*.092,-hh*.54,.022,.03,hh*.5,n?0x91988b:0xb4543a);
  box(0,2.68,0,2.16,.131,length+.313,0x8a908a);
  box(0,2.765,0,2.21,.055,length+.365,0x474f4d);
  box(.846,2.414,.074,.128,.263,2.44,0x172825);
  for(let n=0;n<10;n++)box(.92,2.413,.83-n*.197,.021,.086,n%3?.143:.084,n<8?0xbd8038:0x4a916a,cats);
 }
 function cone(f,x,z){
  piece(f.at(x,.119,z),[.386,.083,.38],f.yaw,iron);
  for(let n=0;n<5;n++)post(f.at(x,.156+.112*n,z),.114,.297-.046*n,n===2?paint:0xe66324);
 }
 const corner=frame(2204);
 for(let j=0;j<3;j++)cone(corner,-4.89-j*1.1,.28+j*.19);
 const fork=frame(2215),arm=fork.at(-7.71);
 post(arm.clone().add(new V(0,-1.5,0)),4.33,.083,steel);
 sign(arm,fork.dir,'中興路','Zhongxing Rd.','green',1.61,.465,2.405,true);
 sign(arm.clone().addScaledVector(fork.side,.21),fork.side,'竹子湖路','Zhuzihu Rd.','green',1.68,.482,1.894,true);
 shelter(2193,5.846,3.84);
 stop(2191,-5.44,'陽明書屋');stop(2200,5.82,'陽明書屋');
 for(const [i,d,n] of [[2249,1,'竹子湖路4-1號'],[2292,-1,'水雲澗'],[2326,1,'竹子湖路2-2號'],
   [2476,-1,'竹子湖路7號'],[2478,1,'竹子湖路7號'],[2549,1,'竹子湖派出所'],
   [2553,-1,'竹子湖派出所'],[2915,1,'頂湖山'],[3012,1,'游園站']]){
  stop(i,d*(widths[i]/2+1.012),n);
 }
 for(const i of [2370,2374,2378,2382,2386]){
  const f=frame(i),axis=frame(i-9).dir;
  const p=f.at(f.hw+.494);
  sign(p,axis,'L','','arrow',.746,.931,1.271);
  sign(p.clone().addScaledVector(axis,.125),axis.clone().negate(),'R','','arrow',.746,.931,1.271,true);
 }
 shelter(2554,5.857,4.26);
 // Timber outlook behind Zhuzihu Police Substation stop. Bridge the
 // falling terrain on columns. Keep all supports clear of the bus pad.
 for(let j=2548;j<2563;j++){
  const f=frame(j),n=frame(j+1);
  const a=f.at(10.21,-.267),b=n.at(10.21,-.267);
  beam(a,b,.39,1.66,0x777269,stone);
  beam(f.at(10.21,.585),n.at(10.21,.585),.462,.128,0x978e7b);
  if(j>=2553&&j<2558)beam(f.at(7.41,-.259),n.at(7.41,-.259),5.58,.484,0x8c877b);
 }
 const {at,yaw,side}=frame(2551);
 const plate=(x,y,z,w,h,l,c,m)=>piece(at(x,y,z),[w,h,l],yaw,c,m);
 plate(-13,.269,0,10.82,.355,14.92,wood);
 for(let j=-3;j<=3;j++){
  const z=j*2.416;
  for(const x of [-18.14,-12.4,-7.86]){
   plate(x,-3.261,z,.413,6.919,.43,0x6f6a5e,stone);
  }
  plate(-18.23,.978,z,.167,1.125,.167,wood);
  if(j%2)continue;
  for(const k of [-1,1])plate(-13.07+j*2.42,.978,k*7.243,.154,1.125,.154,wood);
 }
 for(let j=-30;j<=30;j++)plate(-13,.448,j*.238,10.73,.022,.023,0x392e27);
 for(const h of [.72,1.095,1.481]){
  plate(-18.23,h,0,.119,.106,14.56,wood);
  for(const k of [-1,1])plate(-13.07,h,k*7.243,10.39,.108,.117,wood);
 }
 for(const k of [-1,1]){
  for(const x of [-14.4,-16.6])plate(x,.674,k*6.16,.158,.49,.432,iron,metal);
  plate(-15.5,.918,k*6.16,3.21,.094,.477,wood);
  plate(-15.5,1.23,k*6.397,3.21,.307,.092,wood);
  for(let n=0;n<5;n++)plate(-7.46+n*.278,.333-n*.052,k*6.63,.324,.233,1.442,0x989079);
 }
 const tx=-9.746,tz=-2.2;
 post(at(tx,.45,tz),.646,.448,slab,stone);
 post(at(tx,1.092,tz),.109,1.383,0x95968d);
 for(const [x,z] of [[1,0],[0,1],[-1,0],[0,-1]]){
  post(at(tx+x,.45,tz+z),.381,.338,slab,stone);
  post(at(tx+x,.831,tz+z),.095,.461,0x9a9b8e);
 }
 for(const z of [3.23,5.07])plate(-8.22,1.554,z,.147,2.224,.146,wood);
 sign(at(-8.105,0,4.15),side.clone().negate(),'竹子湖','Zhuzihu','park',2.37,.71,1.931,true);
 sign(at(-8.105,0,4.15),side.clone().negate(),'小油坑　→','Xiaoyoukeng','park',2.37,.59,1.274,true);
 // A red and white open lattice antenna behind the front wing. Keep the
 // existing police building footprint and ridge, not a second facade.
 const node=(j,k)=>new V(-4005.48+Math.cos(k*2.0943951)*(.953-.085*j),657.0+j*2.03,
   -834.03+Math.sin(k*2.0943951)*(.953-.085*j));
 for(let j=0;j<7;j++)for(let k=0;k<3;k++){
  const c=j%2?paint:0xae3727,a=node(j,k),b=node(j+1,k);
  beam(a,b,.091,.091,c,metal,true);
  beam(b,node(j+1,k+1),.065,.065,c,metal,true);
  beam(a,node(j+1,k+1),.047,.047,c,metal,true);
 }
 post(new V(-4005.48,671.18,-834.03),2.33,.081,steel);
}
