// Zhishan approach, street survey checkpoints 003–024. Distances follow the
// game centreline. Dimensions of small fittings and signs are visual estimates.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {branchDistance,branchClear} from './branch-space.js';
import {parked} from './urbanSites.js';

const {PI,cos,sin,hypot}=Math;
const white=0xdedcd1,grey=0x797f7c,black=0x2a2b29,yellow=0xe4ac2c,
      orange=0xde4d17,red=0xbc3925,tar=0x565755,glass=0x293d43;

// Stay on the footway, leaving the flared sides of every driveway clear.
// Positive Z faces the rider. Width and depth use this same local frame.
function place(d,at,s,offset,w,depth,turn=0,dy=.112){
 const t=at(s),p=t.side(Math.sign(offset)*(t.edge+Math.abs(offset)));
 const yaw=t.yaw+turn;
 if(branchDistance(p.x,p.z,true)<.25||!branchClear(p,yaw,w,depth/2,depth/2,.31))return false;
 for(const u of [-w/2,w/2])for(const v of [-depth/2,depth/2]){
  const x=p.x+cos(yaw)*u+sin(yaw)*v,z=p.z-sin(yaw)*u+cos(yaw)*v;
  if(branchDistance(x,z,true)<.155)return false;
 }
 p.y+=dy;
 d.face(p,yaw);
 return true;
}
function cone(d){
 const {piece}=d;
 piece(black,0,.027,0,.356,.053,.356);
 piece(orange,0,.059,0,.314,.026,.314,'round');
 // Thin horizontal bands on the same taper keep the white collars flush.
 for(let i=0;i<10;i++){
  const r=.271-.021*i;
  piece(i===5||i===6?white:orange,0,.098+i*.065,0,r,.068,r,'round');
 }
 piece(black,0,.719,0,.047,.007,.047,'round');
}
function striped(d,x,z,h){
 d.piece(0x898b81,x,h/2-.078,z,.126,h+.31,.126,'round');
 for(let i=0;i<9;i++)d.piece(i%2?yellow:black,x,.165+.164*i,z,.152,.161,.152,'round',.19);
 d.piece(black,x,.061,z,.23,.12,.23,'round');
}
function whiteBoard(d,z,y,w,h,words){
 d.piece(0xebede9,0,y,z,w+.12,h+.125,.114);
 d.plaque(0,y,z+.047,w,h,words,'#165182','#fffae6');
}
function lane(d,at){
 const {piece,plaque}=d;
 for(const s of [1156,1158.5,1161,1163.5,1166,1168.5,1171]){
  if(place(d,at,s,-1.27,2.14,2.515))
   piece(0x918d7d,0,.112,0,2.11,.135,2.488,'slab');
 }
 if(place(d,at,1438.8,-1.3,2.087,2.52,0,0)){
  piece(0x9f9b8e,0,-.032,0,2.04,.628,2.49,'round');
  piece(0xb1ab95,0,.272,0,1.88,.049,2.29,'round');
  for(let j=0;j<6;j++){
   const a=PI*(j-2.5)/6;
   piece(yellow,.914*sin(a),.189,1.134*cos(a),.148,.087,.147,'round');
  }
 }
 if(place(d,at,1193,1.47,1.832,.882,-PI/2)){
  piece(0x838982,0,.082,0,1.75,.34,.868);
  piece(0x607467,0,.908,0,1.556,1.41,.669);
  piece(0x455c53,0,1.643,0,1.622,.091,.741);
  for(const x of [-.379,.379]){
   piece(0x899384,x,.914,.343,.715,1.258,.047);
   for(let j=0;j<7;j++)piece(0x495343,x,.433+.051*j,.372,.556,.021,.021);
   piece(0x494848,x*.31,.99,.401,.031,.199,.065);
   piece(yellow,x,1.305,.371,.103,.128,.011);
  }
 }
 if(place(d,at,1267,1.146,.686,.599,-.835)){
  piece(grey,0,.329,0,.153,.784,.153,'round');
  piece(grey,0,.039,0,.479,.112,.427);
  piece(0x167550,0,.984,0,.641,.746,.456);
  piece(0x296247,0,1.354,0,.667,.091,.474);
  piece(black,0,1.164,.234,.482,.062,.017);
  piece(0x22865b,0,1.217,.264,.517,.056,.106,'box',.184);
  piece(white,0,1.051,.238,.285,.071,.014);
  for(const k of [-1,1])piece(0x9db19d,.181*k,.857,.238,.224,.192,.018);
 }
}

// The pavement follows the local grade. Its terracotta border, staggered
// ash-grey pavers and exposed joints are drawn on a continuous mortar bed.
function walk(d,at,start,end,outer){
 const pitch=.445,rows=Math.round((outer-.192)/pitch),width=(outer-.192)/rows;
 const grey=[0x9c998f,0xa29f95,0x999991,0xa19d97,0x99958f];
 const brick=[0xac7262,0xa36a58,0xaa725e,0xb57861,0xa66957];
 d.face(new V(),0);
 function path(s,x,y){
  const t=at(s),p=t.side(t.edge+x);p.y+=y;return p;
 }
 for(let s=start;s<end;s+=1.78){
  const b=Math.min(end,s+1.78),l=path(s,.192,.132),r=path(s,outer,.132);
  const L=path(b,.192,.132),R=path(b,outer,.132);
  if([l,r,L,R].some(p=>branchDistance(p.x,p.z,true)<.48))continue;
  d.tile(l,r,R,L,0x79766d);
  d.tile(r,path(s,outer,-.32),path(b,outer,-.32),R,0x868377);
  for(let j=0;j<rows;j++){
   const a=.192+j*width,u0=j/rows+.003,u1=(j+1)/rows-.003;
   const color=j===0||j===rows-1?brick:grey;
   const tilePoint=(t,u)=>{
    const p=l.clone().lerp(L,t).lerp(r.clone().lerp(R,t),u);
    p.y+=.008;return p;
   };
   for(let i=0;i<4;i++){
    const t=i/4+.004,T=(i+1)/4-.004;
    const k=Math.floor((a*19+s*13+i*37)%5);
    const earth=Math.sin((s+.445*i)*2.517+j*93.121)*.043+Math.sin(s*.201-j*.448)*.086;
    const darken= (j===0||j===rows-1?.918:1)+earth;
    const tint=c=>Math.max(0,Math.min(255,Math.round(c*darken)));
    const base=color[k],tone=(tint(base>>16)<<16)|(tint(base>>8&255)<<8)|tint(base&255);
    d.tile(tilePoint(t,u0),tilePoint(t,u1),tilePoint(T,u1),tilePoint(T,u0),tone);
   }
  }
 }
}
function parkEdge(d,at){
 const {piece,wall}=d;
 walk(d,at,1398,1458,3.03);
 walk(d,at,1458,1541,1.772);
 walk(d,at,1541,1578,3.03);
 // A pierced concrete parapet with real openings, deep reveals and a
 // projecting coping. Leave returns open at the ends of the parking bays.
 for(let i=0;i<66;i++){
  const s=1401+i*2.434,recess=s>1458&&s<1541;
  if(Math.abs(s-1458)<2.65||Math.abs(s-1541)<2.65)continue;
  if(!place(d,at,s,recess?4.31:3.065,.46,2.449))continue;
  const base=[0xb4b2a8,0xb7b5ac,0xbab9b0][i%3];
  piece(0x89877c,0,-.169,0,.359,.756,2.435);
  piece(base,0,.239,0,.331,.23,2.427);
  for(let k=-2;k<=2;k++){
   const end=Math.abs(k)===2;
   piece(base,0,.515,k*(end?.549:.547),.303,.371,end?.247:.146);
  }
  piece(0x8b8b80,0,.701,0,.335,.049,2.422);
  piece(0xc6c5bb,0,.781,0,.422,.121,2.431);
  piece(0xcac8bf,0,.851,0,.363,.027,2.427);
  wall(0,0,.02,2.43);
 }
 const colors=[0xd3d3ce,0x444c53,0xedece3,0x6f2623,0x7c878e,0x282d31];
 for(let i=0;i<14;i++){
  const s=1461.9+5.628*i;
  if(!place(d,at,s,2.936,2.309,5.638))continue;
  piece(0x585957,0,-.119,0,2.305,.29,5.63);
  piece(white,0,.037,2.713,2.109,.015,.082);
  for(const side of [-1,1])piece(white,side*1.056,.037,0,.084,.015,5.627);
  if([1,4,5,9,12].includes(i))continue;
  const site=at(s),p=site.side(site.edge+2.939);
  p.y+=.14;parked(d,p,site.yaw+(i%3===1?PI:0),colors[(i*5+2)%6]);
 }
}
function restArea(d,at,scooter){
 const {piece,rod}=d;
 walk(d,at,1618,1747,3.913);
 walk(d,at,1817,1851,1.854);
 // Low edging separates the footpath from the planted park verge. The
 // bus lay-by, service road around station 1610 and both gates remain open.
 for(let i=0;i<52;i++){
  const s=1619.2+i*2.456;
  if(i%13===6||!place(d,at,s,3.968,.246,2.47))continue;
  piece(0x858478,0,-.074,0,.225,.387,2.448);
  piece(0xb8b3a6,0,.13,0,.232,.044,2.445);
 }
 for(const s of [1626.9,1643.4,1671.1,1686.3,1710.1,1730.3]){
  if(!place(d,at,s,3.29,2.14,.912,-PI/2,.14))continue;
  for(const x of [-.743,.743]){
   piece(0x77766a,x,.053,0,.163,.104,.546);
   for(const z of [-.185,.176])piece(0x39413b,x,.235,z,.073,.374,.069);
   piece(0x303732,x,.376,0,.077,.083,.523);
   rod(0x373f38,new V(x,.35,-.161),new V(x,.898,-.321),.061);
   rod(0x444d44,new V(x,.623,-.242),new V(x,.623,.179),.047);
   rod(0x444d44,new V(x,.623,.177),new V(x,.42,.177),.048);
  }
  for(let j=0;j<5;j++){
   piece(j%2?0x946545:0x805336,0,.432,.098*j-.167,1.928,.054,.089);
   if(j<4)piece(j%2?0x946343:0x865736,0,.554+j*.097,-.182-j*.028,1.928,.084,.055,'box',-.28);
  }
 }
 // Side-by-side scooter spaces, perpendicular to the road beyond the
 // pedestrian strip. Reuse the street fleet meshes with their contact pads.
 for(let i=0;i<18;i++){
  const s=1828.8+i*1.036;
  if(!place(d,at,s,3.04,2.378,1.043))continue;
  piece(0x60625f,0,-.102,0,2.374,.273,1.037);
  piece(white,0,.044,.5,2.244,.016,.061);
  for(const x of [-1.1,1.1])piece(white,x,.044,0,.064,.016,1.032);
  if([2,6,7,14].includes(i))continue;
  const t=at(s),p=t.side(t.edge+3.04);
  p.y+=.145;
  const yaw=t.yaw-PI/2-.54-.27*cos(i*8.26)+.081*sin(i*1.77);
  scooter(d,{edge:t.edge,side:()=>p,yaw},1,i);
 }
 if(place(d,at,1827.6,3.474,1.048,.424,-1.194,.114)){
  piece(grey,0,1.312,0,.082,2.698,.082,'round');
  whiteBoard(d,.097,2.387,.897,.688,'P');
  whiteBoard(d,.091,1.736,1.013,.385,'機車');
 }
}
function construction(d,at){
 // A short frontage on either side of a real side lane. The offsets
 // include the flared lane mouth. The taller panels sit on steel trusses.
 const {piece,rod,plaque,wall}=d;
 for(const [s,offset,w,angle,green] of [[2200.57,8.42,5.88,.135,true],[2220.6,9.59,12.62,.255,false]]){
  if(!place(d,at,s,-offset,w,1.42,PI/2-angle,-.353))continue;
  const half=w/2,h=green?8.1:9.94,paint=green?0x266650:0x173658;
  const steel=0x686b69,trusses=green?3:5;
  for(let i=0;i<trusses;i++){
   const x=(w-.4)*(i/(trusses-1)-.5);
   piece(0xa6a092,x,-.37,-.16,.387,1.214,.71);
   piece(steel,x,h/2,-.15,.133,h+.129,.131);
   rod(steel,new V(x,.05,-.594),new V(x,3.4,-.17),.083);
   if(i>0)for(const sign of [-1,1]){
    const left=x-(w-.4)/(trusses-1);
    rod(steel,new V(left,sign<0?h:2.6,-.141),new V(x,sign<0?2.6:h,-.141),.065);
   }
  }
  piece(0x9e2e23,0,1.08,.083,w,2.913,.24);
  for(let i=0;i<w/.36;i++)piece(0xb23a2b,-half+.12+i*.36,1.18,.212,.028,2.676,.025);
  for(const y of [.102,2.566])piece(0xd7d3c6,0,y,.167,w,.125,.199);
  plaque(0,1.285,.234,Math.min(w-.35,7.63),1.453,'太子建設　自售','#ac3023','#fff2dc');
  piece(paint,0,(h+2.67)*.5,.018,w,h-2.67,.163);
  for(const x of [-half,half])piece(0xd0d1c9,x,(h+2.67)*.5,.1,.059,h-2.57,.097);
  for(const y of [2.67,h])piece(0xd0d1c9,0,y,.1,w+.08,.069,.104);
  if(green){
   // Only the ruling and tonal density of the distant white fine print
   // are represented. No fictitious licence or contact numbers.
   for(let j=0;j<8;j++){
    const y=3.066+j*.548;
    piece(0xb5d4bd,0,y,.109,w-.47,.026,.014);
    for(let i=0;i<3;i++){
     const width=1.97+.596*cos(j*3+i*4);
     piece(0x92baa0,-1.14+width*.5,y+.124+.115*i,.108,width,.049,.013);
    }
   }
   for(const x of [-half+.232,-1.347,half-.232])piece(0xb3d0b9,x,5.224,.109,.023,4.337,.013);
  }else{
   plaque(-1.677,7.696,.129,7.165,2.037,'企業總部','#173658','#fffdf1');
   // Printed elevation in the right-hand panel.
   for(let j=0;j<3;j++){
    const x=2.595+1.119*j,levels=[11,14,9][j];
    piece(0x759695,x,3.31+.184*levels,.115,1.071,.368*levels,.021);
    for(let k=0;k<levels;k++)piece(0xc4cbbb,x,3.364+.368*k,.138,1.049,.063,.018);
    for(let k=-1;k<=1;k++)piece(0xb2c8bd,x+k*.348,3.31+.184*levels,.139,.052,.368*levels,.023);
   }
   piece(0xcbb68a,0,3.205,.116,w-.73,.095,.021);
  }
  wall(0,0,w);
 }
}

function coach(d,at,stop=1591){
 // Coach parked in a recessed bay, separated from the traffic lanes.
 if(!place(d,at,stop,3.36,3.57,13.32))return;
 const {piece,rod}=d,green=0x347968,paint=0xd5d2bc;
 piece(tar,0,-.133,0,3.53,.309,13.288);
 for(const x of [-1.602,1.602])piece(white,x,.027,0,.125,.021,12.97);
 for(const z of [-6.4,6.4])piece(white,0,.027,z,3.215,.021,.117);
 if(!globalThis.palaceStudy)piece(black,0,.043,0,2.73,.024,12.12,'orb');
 d.vehicle('coach2',paint);
}
function parkingGate(d,at){
 const {piece,rod}=d;
 for(const [s,k] of [[1751,1],[1762.87,-1]]){
  if(!place(d,at,s,3.745,1.912,3.247))continue;
  piece(0x949786,0,-.075,0,1.873,.267,3.168);
  for(const x of [-.885,.885])piece(white,x,.071,0,.102,.037,3.119);
  piece(0x25414d,0,.756,0,.525,1.487,.769);
  piece(0xe1d8bc,0,1.521,0,.556,.091,.812);
  // Folded panel seams, plinth, vent slots and locks on the original cabinets.
  piece(0x414340,0,.094,0,.601,.119,.826,'steel');
  for(const side of [-1,1]){
   const z=side*.387;
   piece(0x142126,0,.826,z,.478,1.228,.023);
   piece(0x355360,0,.826,z*1.036,.429,1.184,.026,'steel');
   for(let l=0;l<6;l++)piece(0x1b2829,0,.323+l*.047,z*1.078,.338,.016,.018);
   for(const x of [-.157,.157])piece(0x9fa299,x,1.138,z*1.076,.025,.043,.023,'steel');
   piece(0x18343c,0,1.27,z*1.074,.324,.098,.029);
   piece(0x93998d,-.153,.789,z*1.079,.037,.157,.051,'steel');
   piece(0x10171a,.117,1.269,z*1.115,.088,.073,.019);
   piece(0x83b8a4,.117,1.271,z*1.133,.022,.022,.011);
  }
  piece(0xa0a299,.277,1.098,0,.051,.526,.541);
  piece(0x161f23,.313,1.159,0,.046,.168,.318);
  piece(0xffc630,.321,.924,0,.061,.038,.186);
  piece(0xe8b634,.492,.551,.771,.32,.986,.378);
  piece(0x343f43,.492,1.091,.771,.351,.151,.387);
  piece(0x473c28,.492,.119,.771,.365,.146,.419);
  piece(0x594c39,.492,.598,.976,.258,.702,.038);
  piece(0xe9b135,.492,.598,.998,.229,.658,.024);
  for(const h of [.386,.482,.578])piece(0x7d5826,.492,h,1.016,.148,.033,.021);
  piece(0x979585,.689,1.083,.771,.237,.203,.237,'round',0,0);
  piece(0xaa5d22,.492,1.225,.771,.123,.152,.123,'round');
  piece(0xe9b969,.492,1.302,.771,.114,.027,.114,'round');
  rod(white,new V(.708,1.091,.771),new V(.708,3.885,.771-.549*k),.088);
  for(let j=0;j<5;j++)piece(red,.708,1.348+.53*j,.771-k*(.05+.104*j),.093,.249,.099,'box',-.195*k);
  if(k===1){
   piece(grey,-.483,1.456,0,.094,2.951,.094,'round');
   whiteBoard(d,.119,2.689,1.628,.577,'P 停車場');
  }
 }
 // Paired circular kerb returns at the second gate. The arc stops at the
 // raised footway, leaving the foot crossing and the throat unobstructed.
 d.face(new V(),0);
 for(const side of [-1,1]){
  const s=side<0?1795.8:1810.95;
  function arc(a,r,h){
   const t=at(s+side*r*sin(a));
   const p=t.side(t.edge+3.3-r*cos(a));p.y+=h;return p;
  }
  for(let j=0;j<16;j++){
   const a=j*PI/32,b=(j+1)*PI/32;
   const A=arc(a,3.11,.147),B=arc(b,3.11,.147);
   if([A,B].some(p=>branchDistance(p.x,p.z,true)<.4))continue;
   d.tile(A,B,arc(b,3.11,-.102),arc(a,3.11,-.102),0x807d72);
   d.tile(A,B,arc(b,2.89,.147),arc(a,2.89,.147),0xbbb8ab);
   d.tile(arc(a,2.89,.139),arc(b,2.89,.139),arc(b,.001,.139),arc(a,.001,.139),0x979489);
  }
 }
 // Steel railing on the right, cut back before the diverging slip lane.
 for(let s=1886;s<1944;s+=2.34){
  if(!place(d,at,s,.56,.181,2.35))continue;
  for(const z of [-1.155,1.155])piece(grey,0,.49,z,.069,.994,.069,'round');
  for(const y of [.25,.951])piece(0xabb1a9,0,y,0,.069,.078,2.354);
  for(let j=-5;j<=5;j++)piece(0x7b8c89,0,.601,.193*j,.037,.721,.046);
 }
}

// White paint is drawn as flat strips following the grade, not raised rods.
// The tapered chevrons mark the split and end beside the motorcycle box.
function markings(d,at){
 d.face(new V(),0);
 function p(x,s){const q=at(s).side(x);q.y+=.041;return q}
 function line(x,s,X,S,width=.123){
  const n=Math.ceil(hypot(X-x,S-s)/.85),step=hypot(X-x,S-s);
  const dx=(S-s)*width/(2*step),ds=(x-X)*width/(2*step);
  let l=p(x-dx,s-ds),r=p(x+dx,s+ds);
  for(let i=1;i<=n;i++){
   const a=x+(X-x)*i/n,b=s+(S-s)*i/n;
   const L=p(a-dx,b-ds),R=p(a+dx,b+ds);
   d.tile(l,r,R,L,white);l=L;r=R;
  }
 }
 const right=s=>3.47+(s-1982)*.169;
 line(3.47,1982,3.47,1996.3);
 line(3.47,1982,right(1996.3),1996.3);
 for(let j=0;j<7;j++){
  const s=1984.19+j*1.866,w=right(s)-3.47;
  line(3.485,s,3.47+w*.468,s+w*.377,.18);
  line(3.47+w*.468,s+w*.377,right(s)-.015,s,.18);
 }
 const a=.57,b=3.418;
 line(a,1994.934,b,1994.934,.274);
 line(a,1995,a,2000.125);
 line(b,1996.25,b,2000.125);
 line(a,2000.125,b,2000.125,.232);
 // Stylised side silhouette of a scooter, with its two open wheels, on the
 // actual asphalt. The symbol is elongated along the driver's line of sight.
 function symbol(x,y,X,Y,w=.116){
  line(1.981+x,1997.208+1.51*y,1.981+X,1997.208+1.51*Y,w);
 }
 for(const x of [-.688,.694])for(let j=0;j<14;j++){
  const t=j*PI/7,T=t+PI/7;
  symbol(x+.246*cos(t),.246*sin(t),x+.246*cos(T),.246*sin(T),.092);
 }
 symbol(-.913,.371,-.163,.386,.241);
 symbol(-.85,.551,-.237,.563,.129);
 symbol(-.384,.45,-.097,.129,.161);
 symbol(-.125,.129,.422,.129,.139);
 symbol(.369,.13,.579,.65,.159);
 symbol(.69,.045,.48,.884);
 symbol(.295,.89,.67,.89);
 symbol(.49,.797,.774,.797,.188);
}
function splitter(d,at,g){
 // Rounded triangular refuge between the through lanes and the bypass of
 // the right turn. Offsets are world X,Z metres around the inside corner.
 const origin=at(2013).side(8.4);
 const xy=[[-1.58,.46],[-1.48,-.91],[-.892,-2.11],[.36,-3.86],
   [.658,-4.048],[.934,-3.96],[1.53,-2.72],[2.64,.551],
   [3.705,4.612],[3.746,5.027],[3.46,5.207],[3.023,5.09],
   [1.374,3.711],[-.51,2.094],[-1.409,1.159]];
 const points=xy.map(([x,z])=>{
  const p=origin.clone();p.x+=x;p.z+=z;
  p.y=g.height(p.x,p.z)+.192;
  return p;
 });
 if(points.some(p=>branchDistance(p.x,p.z,true)<.234))return;
 const centre=origin.clone();centre.x+=.712;centre.z+=.224;
 centre.y=g.height(centre.x,centre.z)+.198;
 d.face(new V(),0);
 const down=new V(0,-.34,0);
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  const A=a.clone().lerp(centre,.135),B=b.clone().lerp(centre,.135);
  d.tile(a,b,b.clone().add(down),a.clone().add(down),0x918e80);
  d.tile(a,b,B,A,0xd8d0b8);
  d.tile(A,B,centre,centre,0x89887a);
  d.rod(0x6c6b62,A,centre,.022,'rib');
 }
 for(const i of [3,10,14]){
  const p=points[i].clone().lerp(centre,.172);
  d.face(p,at(2001).yaw);
  d.piece(black,0,.053,0,.313,.108,.283);
  d.piece(orange,0,.453,0,.112,.84,.112,'round');
  for(const h of [.54,.728])d.piece(white,0,h,0,.128,.098,.128,'round');
 }
}
export function zhishan(district,at,g,frontage,scooter){
 district('至善路二段 · 巷口與人行道',d=>lane(d,at));
 district('至善路一段 · 水泥花欄與停車格',d=>parkEdge(d,at));
 district('雙溪公園 · 園路與機車停車格',d=>restArea(d,at,scooter));
 district('至善路一段 · 遊覽車與停車場',d=>{coach(d,at);parkingGate(d,at)});
 district('福林路口 · 機車停等區與分流島',d=>{markings(d,at);splitter(d,at,g)});
 district('復興橋北端 · 工地圍籬',d=>construction(d,at));
}
