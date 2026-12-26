// Zhishan Rd, westbound. The origin of this local layout is the east
// lip of the museum bus loop. Its through lane never turns into the court.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {parked} from './urbanSites.js';
import {arrow} from './fittings.js';
import {branchDistance} from './branch-space.js';
const {abs,PI,cos,sin}=Math;
import {court} from './museum26.js';
const ink=0x263238,white=0xe4dfd5;
function ceremonial(d,T,g,hall,rail){
 const {piece,roof,plaque,rod}=d;
 court(d,g,hall,rail);
 const front=(u,v,y,a)=>{
  const p=T(u).side(v);p.y=17.48+y;d.face(p,a);
 };
 // Garden wall and the entrance of the garden by Zhishan Hall.
 front(-16,43.7,0,.433);
 for(const k of [-1,1]){
  const x=k*6.28;
  piece(0x998e80,x,1.22,0,8.94,3.65,.62,'masonry');
  piece(0xc6c0ac,x,2.03,.1,8.95,1.82,.58);
  roof(x,3.04,0,9.21,1.29,.56,0x5b534f,0x78695d);
  for(const dx of [-2.43,0,2.43]){
   piece(white,x+dx,1.96,.43,1.29,.22,1.29,'round',PI/2);
   piece(0x29362d,x+dx,1.96,.547,1.05,.13,1.05,'round',PI/2);
   for(let j=-2;j<=2;j++)piece(0x756653,x+dx+.158*j,1.96,.62,.042,.99-.092*abs(j),.042);
  }
 }
 for(const x of [-1.91,1.91])piece(0x583932,x,1.96,.43,.36,4.12,.34);
 roof(0,3.91,.26,5.44,3.28,1.08,0x6f6259,0x8d7667);
 // Gallery II, OSM 226936385. Set the road-facing wall at the mapped front edge.
 front(143.355,44.82,9.25,.421);
 piece(0xbba984,0,7,-18.4,61.65,33,36.8);
 for(let i=0;i<4;i++){
  const y=10.9+i*3.54;
  piece(0x344642,0,y,.026,61.72,2.25,.16,'pane');
  for(let j=-13;j<=13;j++)piece(0xcfc0a6,j*2.34,y,.19,.28,2.51,.32);
  piece(0xe0d0b6,0,y+1.33,.29,62.11,.49,.95);
  for(const k of [-1,1]){
   piece(0x46605b,k*30.89,y,-18.3,.2,2.38,36.76,'pane');
   piece(0xd4c39f,k*30.96,y+1.31,-18.3,.57,.55,37.13);
   for(let j=0;j<15;j++)piece(0xcaba9d,k*31.04,y,-.48-2.52*j,.37,2.43,.29);
  }
 }
 for(let i=0;i<2;i++){
  piece(0xbdb595,0,23.18+i*4.23,-18.86,61.72-i*7,3.53,37.6-i*7);
  roof(0,24.48+i*4.23,-18.86,67.3-i*7,43.4-i*7,4.17,0x457b72,0xbb803c);
 }
 // The low building behind the trees is on the east side of the forecourt.
 front(-3.51,47.68,.18,.435);
 piece(0xa9957b,0,1.45,-1,12.95,4.63,6.69);
 for(let x of [-4.2,-1.55,1.55,4.2]){
  piece(0x333430,x,1.595,2.356,2.45,3.48,.122);
  for(let j=-3;j<=3;j++)piece(0x645343,x+j*.303,1.62,2.44,.053,3.43,.1);
 }
 for(let x of [-5.665,-2.885,0,2.885,5.665])piece(0x5d4535,x,1.866,2.52,.271,3.92,.33);
 roof(0,3.922,-.68,14.79,8.54,1.58,0x736653,0x5a5041);
}
function bus(d,site,x){
 const {piece,rod,plaque}=d;
 const base=site.side(x);base.y=17.58;d.face(base,site.yaw+.53);
 if(!globalThis.palaceStudy)piece(0x323b3a,0,.086,0,3.12,.031,12.74,'orb');
 d.vehicle('citybus',0xd8d9d3);
 if(!globalThis.palaceStudy)plaque(0,2.52,5.959,1.63,.45,'故宮博物院','#202321','#feb14d');
}
export function gateRoad(d,at,g,hall,rail){
 const base=g.gateStation,T=s=>at(base+s),{piece,plaque,rod}=d;
 ceremonial(d,T,g,hall,rail);
 // The start of the street is retained behind the rider so the chase
 // camera sees an unbroken roadway. Paint the two directions separately.
 d.face(new V(),0);
 const pt=(s,x,h=.017)=>{const p=T(s).side(x);p.y+=h;return p};
 function strip(s,t,a,b,c,e,color,h){
  d.tile(pt(s,a,h),pt(s,b,h),pt(t,e,h),pt(t,c,h),color);
 }
 const outer=s=>s<0?12.94:Math.min(17.93,12.94+s*.073);
 const inner=s=>T(s).edge+(s>6&&s<97||s>126&&s<282||s>321&&s<386?2.21:0);
 for(let s=-108;s<416;s++){
  const a=T(s),b=T(s+1),u=inner(s),v=inner(s+1);
  const l=-outer(s),r=-outer(s+1);
  strip(s,s+1,l,-a.edge+.022,r,-b.edge+.022,0x494845,.014);
  if((s>4&&s<101)||(s>=128&&s<282)||(s>=314&&s<397)){
   const w=s<101?3.12:s<282?1.41:3.81;
   strip(s,s+1,l-w,l,r-w,r,0xa6a193,.097);
   strip(s,s+1,l-.19,l,r-.19,r,0xc2baa5,.112);
   if(s%7!==0)strip(s,s+1,l,l+.12,r,r+.12,0xae413a,.043);
  }
  if(u>a.edge&&v>b.edge){
   strip(s,s+1,-u,-a.edge,-v,-b.edge,0x717849,.18);
   strip(s,s+1,-u-.08,-u+.109,-v-.08,-v+.109,0xb0a68f,.20);
   strip(s,s+1,-a.edge-.18,-a.edge,-b.edge-.18,-b.edge,0xb7af97,.20);
   if(s%5===0){
    d.face(a.side(-a.edge-1.08),a.yaw);
    piece(0x6f6b61,0,-.022,0,2.22,.27,4.99);
    piece(0xa73824,1,.24,.5,.132,.12,.151);
    d.face(new V(),0);
   }
  }
  if(s%6<3)strip(s,s+1,-u-3.6,-u-3.48,-v-3.6,-v-3.48,0xd3d0c3,.037);
  if(s>6)strip(s,s+1,-u-.21,-u-.09,-v-.21,-v-.09,0xc49b45,.037);
  if(s>116&&s<121||s>288&&s<293){
   for(let x=1;x<10;x++)strip(s,s+1,-u-x,-u-x+.48,-v-x,-v-x+.48,0xd6d5c8,.039);
  }
 }
 if(g.stations){
  for(const s of [-28,35,78,147,268,370]){
   for(const x of s<140?[-1.83,1.83]:s<280?[-3,1.014]:[-3.44,0,3.44])
    arrow(d,g,base+s,x,s===268&&x<0?-1:0);
  }
 }

 // Flared loop around the hatch markings. Positive X on this frame points into the site.
 const origin=T(38);
 const anchor=()=>d.face(origin.side(0,38),origin.yaw);
 anchor();
 function q(s,x,h=.08){return new V(x,h,-s)}
 function rect(a,b,c,e,tone,y){
  d.tile(q(a,c,y),q(a,e,y),q(b,e,y),q(b,c,y),tone);
 }
 const outline=[[-11,7],[-6,22],[-3,28],[5,35],[16,40],[30.82,43.66],[48,44.89],[56,43.2],[63,38.8],[70,31.6],[76,19.4],[82,4.32]];
 for(let i=1;i<outline.length;i++){
  const [a,h]=outline[i-1],[b,H]=outline[i];
  d.tile(q(a,3.58,.052),q(b,3.58,.052),q(b,H,.073),q(a,h,.073),0x52504f);
  const curb=i===1||i>=10?.04:.156;
  const point=(s,x,w,z)=>q(s,x+w,z);
  const border=(v,w,t,y)=>d.tile(point(a,h,v,y),point(b,H,v,y),point(b,H,w,y),point(a,h,w,y),t);
  border(0,3.94,0xa49e91,curb);
  border(-.08,.25,0xc8c1b5,curb+.008);
  d.tile(q(a,h,.072),q(b,H,.072),q(b,H,curb),q(a,h,curb),0x706c60);
  if(i>1&&i<11)for(let j=0;j<b-a;j+=1.24){
   const s=a+j,t=h+(H-h)*j/(b-a);
   d.tile(q(s,t,curb+.009),q(s+.018,t,curb+.009),q(s+.018,t+3.9,curb+.009),q(s,t+3.9,curb+.009),0x777266);
  }
 }
 // Paint within the clipped polygon, filtering diagonals in the surface shader.
 const polygon=[[9.3,4.12],[72.46,4.12],[59.4,25],[53,28.1],[33.8,28.5],[19.4,23.84],[9.3,12.1]];
 const marking=0xe0ded3;
 const wedge=polygon.map(([s,x])=>q(s,x,.082+.00041*x));
 for(let k=2;k<wedge.length;k++)d.tile(wedge[0],wedge[k-1],wedge[k],wedge[k],0x53504f);
 for(let i=0;i<polygon.length;i++){
  const [s,x]=polygon[i],[t,y]=polygon[(i+1)%polygon.length],l=Math.hypot(t-s,y-x);
  const a=.147*(y-x)/l,b=.147*(s-t)/l;
  d.tile(q(s,x,.104),q(t,y,.104),q(t+a,y+b,.104),q(s+a,x+b,.104),marking);
 }
 // Flexible separators with two retroreflective tapes.
 for(let s=14;s<=66;s+=3.74){
  piece(0x836a39,4.51,.095,-s,.247,.051,.247,'round');
  piece(0xca8d38,4.51,.415,-s,.08,.665,.08,'round');
  for(let j=0;j<2;j++)piece(white,4.51,.617+.086*j,-s,.089,.05,.089,'round');
 }
 for(const [s,x] of [[3,13.36],[8.2,20.24]]){
  for(let j=0;j<3;j++)rect(s+j*.74,s+j*.74+.48,x,x+.115,marking,.094);
 }
 for(let j=0;j<8;j++)rect(-9.32,-5.58,13.08+j*.745,13.48+j*.745,marking,.087);
 // Manhole cover with a recessed edge.
 for(const [s,x] of [[5.17,9.43],[24.17,32.75],[57.03,29.33],[2.1,19.7]]){
  piece(0x444647,x,.079,-s,.772,.022,.772,'round');
  piece(0x696b67,x,.091,-s,.659,.012,.659,'round');
  for(let i=-3;i<=3;i++)piece(0x393e3c,x+i*.061,.101,-s,.017,.007,.46-.026*abs(i));
 }
 // The time of day and parked vehicles are illustrative, no real plates or advertisements.
 for(const [s,x,yaw,paint] of [[7.45,32.44,-.493,0xf0ab1e],[13.12,35.12,-.391,0xf0ab1e],[49.54,40.9,-.09,0x333a44]]){
  const p=T(s).side(x);p.y=17.575;parked(d,p,origin.yaw+yaw,paint);
 }
 bus(d,T(66.6),24.27);
 // Shelter faces the bus lane, with the bench and timetable on the uphill side.
 const stop=T(70.96).side(26.76);stop.y=17.64;
 d.face(stop,origin.yaw-.49);
 for(let j=-3;j<=3;j++){
  piece(0x4b5051,j*1.47,1.41,0,.088,2.82,.088);
  if(j<3)piece(0x86918e,(j+.5)*1.47,1.42,-.065,1.39,2.46,.05,'glass');
 }
 piece(0x414847,0,2.913,.66,9.82,.183,2.77);
 piece(0xbdbdb0,0,2.814,.66,9.71,.045,2.66);
 piece(0x737575,0,.557,.57,7.81,.145,.49);
 for(let j=-3;j<=3;j+=2)piece(0x464748,j,.28,.57,.104,.56,.31);
 plaque(0,2.56,.168,2.98,.506,'故宮博物院','#283b3c','#f2f0e5');
 for(const s of [-5.8,-3.2,1.1,78]){
  const p=T(s).side(s===78?10.5:14.2);p.y=17.58;
  d.face(p,origin.yaw);
  piece(0x333839,0,.028,0,.42,.053,.42);
  for(let i=0;i<9;i++)piece(i===4||i===6?0xefe7dc:0xec672b,0,.086+i*.081,0,.316-.026*i,.082,.316-.026*i,'round');
 }
 // Stone tablet beside the eastern entry. The western corner is a retaining wall.
 const p=T(-15.35).side(9.6);d.face(p,origin.yaw-PI/2);
 for(const [h,w,y] of [[.46,1.48,.23],[.24,1.35,.58],[4.66,1.02,3.03],[.27,1.33,5.48],[.18,1.51,5.69]])piece(0xb2aca0,0,y,0,w,h,w);
 plaque(0,2.98,.517,.86,4.19,'國立故宮博物院','#b4b09f','#2a2924','',true);
 // West stone return runs alongside the bus stop.
 for(let i=0;i<15;i++){
  const s=84.7-i*.958,a=T(s);
  d.face(a.side(7.05+2.04*i),origin.yaw-.44);
  piece(0x736e63,0,.72,0,1.16,2.67,2.39,'masonry');
  piece(0x8d8979,.075,2.076,0,1.27,.116,2.39);
 }
 for(const s of [-7,12,53,78,91,111,154,190,221,276,325,363]){
  const a=T(s),x=s===78?10.3:s===12?39.6:s===53?45.8:a.edge+.49;
  d.face(a.side(x),a.yaw);
  piece(0x707878,0,3.998,0,.153,8.27,.153,'round');
  for(let j=0;j<6;j++){
   const point=t=>new V(-2.17*(1-cos(t*.2618)),7.99+1.181*sin(t*.2618),0);
   rod(0x838887,point(j),point(j+1),.079);
  }
  piece(ink,-2.33,9.157,0,.88,.148,.33);
  piece(0xe8e9d7,-2.33,9.08,0,.81,.045,.29,'light');
  if(s<226&&!(s>0&&s<80)){
   for(const k of [-1,1]){
    const x=k*.381;piece(k===1?0xc3a2ae:0x6b907b,x,3.54,0,.65,1.24,.06);
    for(let j=0;j<5;j++){
     const a=j*PI*.4;
     piece(0xddd2bc,x+.106*sin(a),3.799+.106*cos(a),.035,.144,.142,.033,'orb');
    }
    for(let j=0;j<3;j++)piece(0xe2d8c6,x,3.35-j*.104,.039,.411-.044*j,.029,.011);
    for(let y of [2.919,4.144])piece(0x707572,x,y,0,.788,.036,.041);
   }
  }
 }
 for(let s=-105;s<430;s+=2.5){
  if(s> -11&&s<87||s>229&&s<359||s>393&&s<410)continue;
  const a=T(s),p=a.side(a.edge+1.43);
  // OSM 827269503 and 827269504 are zebra crossings here. The vehicle
  // branch is on the opposite side. Keep this walk and the bank continuous.
  const crossing=(s>=100&&s<=105)||(s>=117.5&&s<=122.5);
  if(!crossing&&branchDistance(p.x,p.z)<1.7)continue;
  d.face(p,a.yaw);
  const rise=(T(s+1.25).p.y-T(s-1.25).p.y)/2.5;
  const pitch=Math.atan(rise);
  const along=(color,x,y,z,w,h,L,kind='box')=>{
   piece(color,x,y-z*rise,z+y*rise,w,h,L,kind,pitch);
  };
  if(crossing){
   // Share the edge coordinates between adjacent sidewalk panels despite the curve.
   d.face(new V(),0);
   const atEdge=(u,x)=>{
    const t=T(u),r=t.side(t.edge+x);
    const ramp=Math.min(abs(u-102.5),abs(u-120))<=1.6;
    r.y+=x>.1||!ramp?.103:.03;
    return r;
   };
   const left=s-1.25,right=s+1.25;
   d.tile(atEdge(left,0),atEdge(left,1.49),atEdge(right,1.49),atEdge(right,0),0xb2a99c);
   d.face(p,a.yaw);
   piece(0xa89d90,-.716,-.224,0,1.465,.482,2.616);
   piece(0xac9e8f,.716,-.185,0,1.436,.574,2.549,'slab');
   if(s===117.5||s===100){
    piece(0x3c403f,-1.188,.113,.51,.32,.022,.614);
    for(let k=-4;k<=4;k++)piece(0x716f62,-1.188,.13,.51+k*.065,.325,.024,.032);
   }
  }else along(0xac9e8f,0,-.185,0,2.87,.574,2.549,'slab');
  if(s>228)continue;
  if(s>=87&&s<215){
   along(0x928571,1.35,1.216,0,.136,.103,2.61);
   along(0x615e53,1.304,1.156,0,.066,.014,2.55);
   along(0x847e6f,1.373,1.436,0,.104,.326,2.61,'masonry');
   along(0x817a68,1.345,.17,0,.093,.178,2.53);
   along(0x555247,1.287,.117,0,.073,.037,2.528);
   // Thin coping lips and a recessed rain groove below each stone.
   along(0x5b5b51,1.323,1.587,0,.054,.026,2.545);
   along(0x716d60,1.328,1.677,0,.096,.012,2.534);
   for(const k of [-1,1]){
    along(0x97917f,1.676,1.754,.625*k,.788,.056,1.234);
    along(0xb7ae9f,1.676,1.779,.625*k,.749,.019,1.202);
   }
  }
  along(0x7e7c70,1.68,.61,0,.62,1.977,2.59,'masonry');
  along(0x918c7c,1.68,1.666,0,.76,.131,2.61);
  if(s>96&&s<212&&!crossing){
   along(0x5c5951,-1.337,.039,0,.183,.135,2.527);
   for(let c=0;c<3;c++){
    const sink=s%10===0&&c===1;
    const mid=sink?-1.408:-1.337;
    along([0x938d83,0x8a8982,0x9e988e][(c+s*2)%3],mid,.059,(c-1)*.833,sink?.048:.182,.121,.819);
    along(0xaaa79b,mid,.117,(c-1)*.833,sink?.042:.152,.019,.799);
    if(!sink)along(0x756b5b,-1.224,.106,(c-1)*.833,.022,.017,.828);
   }
   if(s%10===0){
    along(0x3d3834, -1.195,.107,.051,.371,.019,.694);
    along(0x181d1c, -1.195,.118,.051,.332,.018,.666);
    for(const k of [-1,1]){
     along(0x5c5542,-1.195+k*.164,.129,.051,.027,.021,.663);
     along(0x706b59, -1.195,.129,.051+k*.32,.315,.021,.028);
    }
    for(let j=-5;j<=5;j++)along(0x706e62, -1.195,.134,.051+j*.055,.306,.022,.019);
    along(0x635f50, -1.195,.132,.051,.018,.018,.651);
   }
  }
 }
 for(const s of [18,54,87,147,184,227,276,322,370]){
  const t=T(s);d.face(t.side(-18.61),t.yaw);
  piece(0x777975,0,3.99,0,.121,8.16,.121,'round');
  rod(0x777975,new V(0,7.61,0),new V(1.32,8.53,0),.093);
  rod(0x777975,new V(1.32,8.53,0),new V(2.35,8.56,0),.086);
  piece(0x56575b,2.53,8.53,0,.94,.148,.323);
  if(s===18||s===87){
   piece(0x36618c,.53,.75,0,.63,1.39,1.02);
   piece(0x919d74,.87,.935,0,.047,.87,.87);
   for(let j=0;j<5;j++)piece(0x384349,.87,.15+j*.057,0,.063,.042,.65);
  }
 }
 for(let j=0;j<12;j++){
  if(j===3||j===6||j===7)continue;
  const a=T(133.2+5.98*j);
  parked(d,a.side(a.edge-(j<2?.89:1.052)),a.yaw,[0x424643,0x933323,0xeee9d9,0x868784,0x38444c][j%5]);
 }
}
