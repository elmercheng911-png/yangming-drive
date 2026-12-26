// Individual plans from the Macao Bridge descent to Jinbaoli Street.
// Distances are 3-D route chainage. Facade finishes, unsigned building heights
// and retail lettering are estimates. See coast-buildings.py for the sources.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {lots,clearance} from './coastLots.js';
import {edge,local,plane,pitched,windowBay,shade,railing,reservoir,doorway} from './zhonghuBuildings.js';
import {branchClear,branchDistance} from './branch-space.js';

const {max,min,abs,sin,cos,PI,hypot,ceil,round}=Math;
const cream=0xddd3b9,zinc=0x89908c,haze=0xb2afa2,slate=0x4d504d,red=0x9d3f2a;
const dark=0x303438,teak=0x684939,brown=0x46332b,white=0xe2e2db,pine=0x26635a;
const glass=[0x405457,0x2e4246,0x344d55,0x576565,0x2a3435];
const paints=[0xb17c61,0xae8a71,0xad9c89,0xbdb2a0,0x958d7f,0xc4b093,0xb6ac97,0x958c82];
const names=new Map([
 [1058264317,'金山消防分隊'],[700516977,'新北市金山區公所'],[1302771557,'台灣電力公司'],
 [1396535158,'金山地區農會'],[1528051148,'金山地區農會'],[1396186332,'藝文暨老人活動中心'],
 [1396535155,'農業資材供應中心'],[1121636372,'昭應侯廟'],[333112902,'金包里廣安宮'],
 [199077926,'八煙溫泉會館'],[1115861557,'陽明山天籟渡假酒店'],[509342797,'金山幼兒園']
]);
const shops=['金山茶行','老街麵館','五金百貨','山海小館','手工糕餅','海味乾貨','水果行','涼水舖'];
const shopSigns=[['#5d3825','#ffe5af',0x554839],['#213c3c','#ffefc2',0x226154],
 ['#96291e','#ffe8a6',0x974131],['#275376','#f0f0df',0x4e798f]];
const canopyType=use=>['carport','canopy'].includes(use);
const pubType=id=>[1302771557,700516977,509342800,1396186332,1058264317,781718061,848236023].includes(id);
function cladding(id,s,k,use,seed){
 if(id===1058264317)return 0xdfc894;
 if(id===700516977)return 0xbe9183;
 if(id===509342800||id===1302771557)return 0x984f3c;
 if(id===1396186332)return 0xa47259;
 if(id===1486774134)return 0xaaa8a0;
 if(id===948373488||s>32574&&s<32610)return 0xb69287;
 if(use==='school')return 0xc49574;
 if(use==='temple')return 0x9b3825;
 if(use==='church')return 0xdad2bd;
 if(s<30750&&use!=='hotel')return [0x857b70,0x8e8273,0x898e83,0x9e8d77][seed%4];
 if(s<32300&&s>31800&&k<0)return 0xa05946;
 return paints[seed%paints.length];
}
function band(d,x,y,w,h,j,col){
 const {piece}=d;
 piece(col,x,y,.056,w,h,.072);
 piece(glass[j%5],x,y+.01,.101,w-.143,h-.113,.036,'pane');
 for(let z=1;z<ceil(w/1.32);z++)piece(haze,x+w*(z/ceil(w/1.32)-.5),y,.132,.041,h,.053);
 piece(cream,x,y-h*.5,.082,w+.051,.071,.173);
}
function aircon(d,x,y){
 const {piece}=d;
 piece(0xbcbeb2,x,y,.296,.938,.574,.453);
 piece(0x575e5b,x-.128,y,.539,.467,.076,.467,'round',PI/2);
 for(let i=-3;i<=3;i++)piece(haze,x-.128,y+.062*i,.59,.444,.018,.023);
 for(const i of [-.302,.302])piece(slate,x+i,y-.329,.261,.059,.084,.547);
 piece(zinc,x+.535,y+.392,.118,.065,1.24,.064,'round');
}
function shutter(d,x,w,col){
 const {piece}=d;
 piece(dark,x,1.513,.058,w,2.958,.094);
 for(let i=0;i<21;i++){
  piece(col,x,.188+i*.134,.116,w-.146,.131,.083,'box',.185);
  if(i===1)piece(0x363a38,x,.311,.162,.278,.053,.041);
 }
 piece(zinc,x,.081,.133,w,.106,.09);
 piece(slate,x,3.007,.135,w+.047,.187,.264);
}
function kiosk(d,x,w,seed,deep,signName,district){
 const {piece,plaque}=d;
 const [bg,fg,canvas]=shopSigns[seed%4];
 piece(0x46423b,x,1.613,.062,w-.232,3.166,.076);
 piece(0x273233,x,1.644,.128,w-.391,2.957,.063,'pane');
 for(let i=-2;i<=2;i++){
  const X=x+i*(w-.424)*.25;
  piece(0x9d9c93,X,1.612,.187,.065,2.984,.077);
 }
 piece(haze,x,2.548,.177,w-.374,.083,.072);
 piece(slate,x,.183,.176,w-.301,.193,.116);
 piece(0xd7c895,x+.213,1.114,.244,.058,.406,.057);
 piece(0xc9c4af,x,3.578,.128,w-.064,.916,.252);
 plaque(x,3.578,.249,w-.194,.851,signName,bg,fg);
 if(deep){
  shade(d,x,3.079,w-.066,1.831,canvas);
  for(let j=0;j<6;j++){
   const X=x+(j-2.5)*(w-.092)/6;
   piece(j%2?canvas:0xc8ba98,X,2.644,1.811,w/6-.017,.116,.077);
  }
  piece(0x867a65,x,-.244,.892,w-.022,.555,1.842,'slab');
  piece(0xaaaa9b,x,.048,1.794,w-.039,.124,.129);
  if(seed%2===0)d.lantern(x+.304*w,2.433,1.259,.154);
 }
 if(!district)return;
 for(const y of [.816,1.731,2.126]){
  piece(teak,x-.274*w,y,.222,w*.378,.066,.196);
  for(let j=0;j<5;j++)piece([0xbb8148,0xe8d6aa,0x8d6243][(seed+j)%3],
    x-.274*w+(j-2)*w*.063,y+.117,.251,.175,.183,.133);
 }
}
function archedWindow(d,x,y,w,h){
 const {piece,tile,rod}=d;
 const r=w/2;
 piece(0x313832,x,y+h*.5,.067,w,h,.104,'pane');
 const C=new V(x,y+h,.122);
 for(let j=0;j<14;j++){
  const point=i=>new V(x+r*cos(i*PI/14),y+h+r*sin(i*PI/14),.12);
  const A=point(j),B=point(j+1);
  tile(C,A,B,B,0x303c3d);rod(0xc9bda6,A,B,.104,'box');
  if(j%2===1)rod(zinc,C,A,.036,'box');
 }
 for(const a of [-r,0,r])piece(cream,x+a,y+.5*h,.119,.087,h,.126);
 for(const a of [0,h])piece(cream,x,y+a,.121,w+.192,.099,.199);
}
function ground(d,id,s,k,n,w,seed,c,can,main){
 const {piece,plaque}=d;
 const named=names.get(id);
 if(id===1058264317&&main){
  const span=5.462;
  for(let j=-3;j<=3;j++){
   const x=span*j;
   piece(cream,x,2.206,.132,span-.092,4.486,.184);
   if(j===3){
    doorway(d,x,2.677,slate);
    band(d,x,3.135,3.346,1.157,2,slate);
   }else{
    piece(0x242726,x,2.033,.269,span-.58,3.941,.176);
    for(let k=0;k<(j===-1||j===0?4:16);k++)
     piece(k%6===0?0x777b74:0x9a9b92,x,3.968-k*.164,.389,span-.667,.152,.081);
    for(const k of [-1,1]){
     const X=x+k*(span*.5-.23);
     piece(0xb48a66,X,2.071,.265,.245,4.173,.314);
     for(let j=0;j<6;j++)piece(j%2?0xe2b135:dark,X,.128+j*.157,.466,.261,.155,.064);
    }
   }
  }
  piece(0xb27750,0,4.561,.381,w,.849,.491);
  plaque(0,4.568,.658,9.485,.794,named,'#a52c20','#fff2cb');
  piece(cream,0,5.013,.322,w,.163,.893);
  return;
 }
 if(main&&named){
  const wide=min(w-.262,named.length*.739+.811);
  piece(id===700516977?0x805346:0x726257,0,3.344,.113,w,.996,.148);
  plaque(0,3.369,.224,wide,.746,named,id===1302771557?'#205280':'#714333','#fff4cf');
  if(w>2.06)doorway(d,0,min(w-.313,3.223),id===700516977?0x705744:slate);
  for(const a of [-1,1])if(w>6.8)band(d,a*(w*.245+.962),1.578,min(10,w*.46-2.017),1.806,4,slate);
  if(can===4)shade(d,0,2.854,min(w,7.182),1.49,c);
  return;
 }
 if(!main||s<30500||s>32614||abs(k)>22||w<3.187||id===509342800){
  const bays=max(1,round(w/3.932));
  if(main&&w>1.61)doorway(d,0,min(2.069,w-.422),slate);
  for(let j=0;j<bays;j++){
   const x=w*((j+.5)/bays-.5);
   if(main&&abs(x)<2.48)continue;
   if(id===509342800||s>32525&&s<32581&&k>0)
    archedWindow(d,x,.865,min(1.951,w/bays-.317),1.431);
   else if(s<30000&&j%3===1&&can>1)shutter(d,x,w/bays*.812,0x878b87);
   else band(d,x,1.65,min(w/bays*.68,2.872),1.443,seed+j,zinc);
  }
  if(main&&can===4)shade(d,0,2.845,min(w,5.771),1.473,s<29900?0x475853:0x695346);
  return;
 }
 const count=max(1,round(w/5.533)),bw=w/count;
 for(let i=0;i<count;i++){
  const x=bw*(i+.5-count*.5),code=(seed+i)%8;
  const label=id===1486774134&&i===2?'順風':shops[code];
  if(id===1486774134&&i===2||s>=31865&&code%3===0&&bw>3.72)
   kiosk(d,x,bw,code,can===4,label,s>32300);
  else if(can>=2)shutter(d,x,bw-.122,s>32540?0x49677b:code%3?zinc:0x837c70);
  else band(d,x,1.781,bw-.315,2.819,i,zinc);
  for(const a of [-1,1])piece(c,x+a*(bw/2-.097),1.79,.067,.188,3.819,.178,'ceramic');
  if(can===4){
   piece(c,x,3.918,.886,bw,.27,1.994,'ceramic');
   piece(c,x-bw/2+.182,1.887,1.661,.32,3.912,.384,'ceramic');
   piece(haze,x,-.177,.918,bw,.436,1.89,'slab');
   piece(0xe4d4a7,x,3.692,.715,1.69,.077,.14,'light');
  }
 }
}

function building(d,at,g,row,mask){
 const [id,s,k,use,n,front,q]=row,seed=abs(id)%73;
 const close=abs(k)<(s>32613?14:30)||pubType(id),middle=abs(k)<(s>32613?21:41)||!!names.get(id);
 const f=edge(q,front,0),groundLevel=g.height(f.p.x,f.p.z);
 const levels=q.map(p=>g.height(...p)),avg=levels.reduce((v,h)=>v+h,0)/levels.length;
 const y=max((middle?.82:.46)*groundLevel+(middle?.18:.54)*avg+.096,abs(k)<10?at(s).p.y-.113:-Infinity);
 const base=min(...levels,y)-1.362;
 const open=canopyType(use),temple=use==='temple';
 const tin=(!temple&&n===1&&s<30800)||open||use==='hangar'||use==='warehouse';
 const first=id===1058264317?5.15:open?2.84:temple?5.31:s<30800?3.528:4.101;
 const H=first+(n-1)*3.108;
 const c=cladding(id,s,k,use,seed),trim=seed%2?0xd2c8ae:0x938576;
 const roof=tin?[0x7e8985,0x964a39,0x536455,0x86867f,0x637577][seed%5]:0x85857c;
 const {piece,rod}=d;
 if(temple){
  const center=q.reduce((a,v)=>[a[0]+v[0]/q.length,a[1]+v[1]/q.length],[0,0]);
  const yaw=f.yaw,w=id===333112902?8.69:14.964,depth=id===333112902?8.941:12.87;
  d.face(new V(center[0],y,center[1]),yaw);
  d.roof(0,H,0,w,depth,2.017,0x87381e,0xaa5b2e);
  piece(red,0,H+1.205,0,w*.544,2.231,depth*.57);
  d.roof(0,H+2.293,0,w*.703,depth*.682,1.833,0x9d3b22,0xc47532);
 }else if(tin&&middle){
  pitched(d,q,y+H,roof,open?.103:.185,close?.296:.721,.187);
 }else{
  plane(d,q,y+H,roof);
  if(close&&n>=2&&f.w>5.42&&!pubType(id)){
   d.face(f.p.clone().setY(y+H),f.yaw);
   piece(0xa59a83,-.223*f.w,.721,-2.061,2.662,1.442,2.92,'ceramic');
   piece(0x837263,-.223*f.w,1.455,-2.061,2.842,.136,3.215);
   reservoir(d,-.223*f.w,1.544,-2.118);
   if(seed%3===0){
    piece(zinc,.3*f.w,1.859,-1.557,.063,3.716,.066,'round');
    for(let i=0;i<5;i++)piece(zinc,.3*f.w,3.247+i*.106,-1.557,.473+i*.109,.035,.063);
   }
  }
 }
 for(let i=0;i<q.length;i++){
  const e=edge(q,i,y),{w,p,yaw}=e;
  const visible=+(mask?.[i]??'4'),main=i===front;
  d.face(p,yaw);
  if(open){
   const slots=ceil(w/5.12);
   for(let j=0;j<slots;j++)piece(slate,w*(j/slots-.5),.5*(H+base-y),0,.106,H-base+y,.101);
   piece(zinc,0,H-.158,0,w,.251,.162);continue;
  }
  d.wall(0,0,w);
  piece(0x70695e,0,.5*(base-y),-.117,w+.024,y-base+.032,.244,'masonry');
  piece(c,0,H*.5,-.096,w+.008,H,.205,tin||!middle?'box':'ceramic');
  if(w<.512)continue;
  if(!middle){
   const cols=max(1,round(w/6.27));
   if(w>1.91&&visible)for(let L=0;L<n;L++){
    const h=1.894+L*3.12;
    for(let j=0;j<cols;j++){
     const x=w*((j+.5)/cols-.5),r=w/cols*.326;
     d.tile(new V(x-r,h-.77,.044),new V(x+r,h-.77,.044),new V(x+r,h+.77,.044),new V(x-r,h+.77,.044),glass[(L+j+seed)%5]);
    }
   }
   continue;
  }
  piece(trim,0,H-.118,-.057,w+.038,.257,.241);
  if(!tin&&!temple)piece(c,0,H+.211,-.113,w+.033,.472,.219,'ceramic');
  if(!(visible&&w>1.85)&&!(main&&id===700516977))continue;
  if(!main&&!close){
   const cols=max(1,round(w/(abs(k)>42?8.546:5.176)));
   for(let l=0;l<n;l++){
    const Y=l===0?1.98:first+(l-1)*3.108+1.64;
    if(n>1&&middle)piece(trim,0,Y-1.425,.026,w,.102,.107);
    for(let j=0;j<cols;j++){
     const x=w*((j+.5)/cols-.5);
     const r=w/cols*.331;
     d.tile(new V(x-r,Y-.72,.065),new V(x+r,Y-.72,.065),new V(x+r,Y+.72,.065),new V(x-r,Y+.72,.065),glass[(l+seed+j)%5]);
    }
   }
   continue;
  }
  if(tin&&close&&w>3.51)for(let x=.283-w/2;x<w/2;x+=.329)piece(0x807f73,x,H*.5,.018,.031,H-.248,.029);
  ground(d,id,s,k,n,w,seed,c,visible,main);
  if(close&&visible>=3&&s>=30900&&s<=32611){
   const depth=visible===4?1.942:1.207;
   piece(0x929087,0,-.192,depth*.49,w,.422,depth,'slab');
  }
  if(main&&id===700516977){
   piece(0x835348,0,4.754,.491,w,.953,.828,'ceramic');
   d.plaque(0,4.77,.913,7.582,.839,'新北市金山區公所','#714333','#fff4cf');
  }
  if(temple&&main)for(const a of [-1,1]){
   piece(red,a*(w*.5-.483),2.47,.289,.327,5.012,.331,'round');
   d.lantern(a*w*.329,4.002,.382,.284);
  }
  const bays=max(1,round(w/(pubType(id)?5.217:3.594)));
  for(let l=1;l<n;l++){
   const floor=first+(l-1)*3.108,Y=floor+1.615;
   piece(trim,0,floor,.021,w,.189,.153);
   for(let j=0;j<bays;j++){
    const x=w*((j+.5)/bays-.5),v=(j+3*l+seed)%17;
    const W=w/bays*(pubType(id)?.877:.728);
    if(!main||!close||pubType(id)){
     if(id===509342800&&l===1)archedWindow(d,x,floor+.569,min(W,2.167),1.266);
     else band(d,x,Y,W,1.568,v,slate);
     continue;
    }
    const balcony=visible>=3&&(seed+j)%4===1;
    windowBay(d,x,Y-(balcony?.209:0),W,balcony?2.064:1.531,v,visible>=2&&!balcony&&(v%4===0));
    if(balcony){
     piece(trim,x,floor+.051,.511,w/bays,.212,1.124);
     railing(d,x,floor+.079,.989,w/bays-.133,slate);
     for(const a of [-1,1])piece(c,x+a*(w/bays*.5-.082),floor+.61,.574,.105,1.114,1.01);
     if(v%3===1)for(const a of [-1,1]){
      piece(0x7d4733,x+a*.461,floor+.259,.584,.293,.267,.286,'round');
      piece(0x496344,x+a*.461,floor+.536,.584,.569,.483,.566,'orb');
     }
    }else if(visible>=3&&v%4===1)aircon(d,x+.184*W,floor+.347);
    else if(visible>=3&&s>31000&&v%4===2)shade(d,x,Y+.872,W+.174,.864,v%3===0?0x236455:0x864636);
   }
  }
  if(visible>=2&&w>4.928&&close){
   piece(zinc,w*.5-.109,H*.5,.119,.094,H,.094,'round');
   for(let l=0;l<n;l++)piece(slate,w*.5-.109,.431+l*3.108,.113,.149,.067,.148);
  }
 }
}

// The following details are stationed from roadside views. They are separate
// from the mapped footprint count. Positive local Z faces approaching traffic.
function woodenStop(d,at){
 const t=at(24782.63),p=t.side(-6.581),{piece,rod,tile,plaque}=d;
 d.face(p,t.yaw+PI*.5);
 piece(0x7c7668,0,-.478,0,4.981,1.192,2.769,'masonry');
 piece(0xb4ab99,0,.139,0,4.98,.133,2.758);
 for(const x of [-2.13,2.13]){
  for(const z of [-1.032,1.032]){
   piece(teak,x,1.42,z,.189,2.563,.193);
   piece(0x898479,x,.333,z,.388,.381,.384,'masonry');
   rod(brown,new V(x,2.019,z),new V(x*.635,2.624,z),.133,'box');
  }
  piece(teak,x,2.623,0,.297,.21,2.713);
  piece(slate,x*.644,.431,-.37,.27,.501,.739);
 }
 for(let j=0;j<5;j++)piece(teak,0,.713,-.678+j*.132,3.598,.106,.121);
 for(let j=0;j<8;j++)piece(j%2?teak:0x755238,0,1.013+j*.167,-1.072,4.226,.145,.093);
 for(const k of [-1,1]){
  const p=(u,x)=>new V(x,3.818-u*1.078,u*1.616*k);
  tile(p(0,-2.764),p(0,2.764),p(1,2.764),p(1,-2.764),0x515b4e);
  for(let i=-14;i<=14;i++)rod(0x53584e,p(0,i*.192),p(1,i*.192),.112);
  for(const X of [-2.734,2.734])rod(teak,p(0,X),p(1,X),.182,'box');
  piece(brown,0,2.693,k*1.584,5.608,.183,.189);
 }
 piece(0x51584e,0,3.854,0,5.67,.19,.193);
 plaque(0,2.707,1.64,1.45,.414,'八煙','#55412e','#fff7ce');
 piece(zinc,-2.411,1.351,1.117,.077,2.82,.078,'round');
 plaque(-2.411,2.218,1.135,.517,.793,'公車站','#285585','#fff6e3','',false,-PI*.5);
}
function hut(d,at,g){
 const t=at(26432.7),p=t.side(-12.77),yaw=t.yaw+PI/2,{piece,rod}=d;
 p.y=g.height(p.x,p.z)+.169;
 const q=[[-4.214,-4.13],[4.214,-4.13],[4.214,4.13],[-4.214,4.13]].map(([x,z])=>{
  const v=local({p,yaw},x,0,z);return [v.x,v.z];
 });
 pitched(d,q,p.y+3.131,0x54554e,.37,.253,.559);
 d.face(p,yaw);piece(0x654c3d,0,1.212,0,8.426,3.825,8.252);
 for(let i=0;i<4;i++){
  d.face(p,yaw+i*PI/2);
  const z=i%2?4.218:4.138;
  for(let j=0;j<20;j++)piece([0x72513d,0x745440,0x654531][(i+j)%3],0,.076+j*.154,z,8.392,.145,.088);
  for(let x of [-4.093,-1.423,1.423,4.093])piece(brown,x,1.43,z+.09,.178,3.856,.127);
  d.wall(0,z,8.363);
 }
 d.face(t.side(-8.568).setY(p.y),yaw);
 doorway(d,0,1.866,brown);
 for(let k of [-1,1])windowBay(d,k*2.684,1.62,2.212,1.461,3,true,teak);
 shade(d,0,2.801,8.764,2.008,0x5b6052);
 for(const x of [-3.897,3.897])piece(teak,x,1.029,1.803,.151,3.013,.158);
 for(let j=0;j<3;j++)piece(0x797367,0,-.384-j*.131,.474+j*.887,7.91,.804,.90,'masonry');
}
function ambulance(d,at,s){
 const t=at(s),p=t.side(-12.431),{piece,rod,plaque}=d;
 p.y+=.073;
 d.face(p,t.yaw+PI*.5);
 d.wall(0,0,1.883,5.334);
 piece(0x383632,0,.032,0,2.177,.053,5.22,'orb');
 piece(dark,0,.536,0,1.929,.352,4.961);
 piece(white,0,1.573,-.764,2.027,2.14,3.91);
 piece(0xeceae3,0,1.032,1.733,2.028,1.043,1.949);
 piece(white,0,2.259,.535,2.062,.689,2.427);
 piece(0x273c43,0,1.936,1.933,1.861,1.067,.164,'pane',-.522);
 piece(white,0,1.529,2.424,2.033,.163,.616,'box',.14);
 piece(red,0,1.215,2.713,1.998,.151,.055);
 piece(0x242c2d,0,.902,2.718,1.203,.431,.097);
 for(let i=0;i<5;i++)piece(zinc,0,.737+.089*i,2.781,1.028,.031,.047);
 piece(white,0,.692,2.746,1.919,.182,.131);
 piece(0xebe8cb,0,.643,2.827,.439,.153,.044);
 piece(zinc,0,2.688,1.175,1.629,.084,.367);
 for(let i=-3;i<=3;i++)piece(i===0?white:0xc1271c,i*.23,2.778,1.175,.219,.137,.291,'light');
 plaque(0,1.411,2.72,.809,.186,'救護車','#f3eee3','#ac241e');
 for(let k of [-1,1]){
  const X=k*1.027;
  const flank=(y,z)=>new V(X,y,z);
  d.tile(flank(1.491,1.213),flank(2.586,1.213),flank(2.44,1.728),flank(1.491,2.28),white);
  rod(white,new V(.922*k,1.468,2.257),new V(.922*k,2.424,1.72),.093,'box');
  rod(dark,new V(k*.891,1.53,2.316),new V(k*.253,1.593,2.266),.029,'box');
  piece(dark,X*1.029,1.379,.917,.049,.059,.189);
  piece(slate,X*1.023,1.027,.54,.023,1.029,.018);
  piece(slate,X*1.021,1.029,-2.576,.039,1.031,.04);
  plaque(X*1.019,1.392,-1.283,1.806,.277,'金山消防分隊','#f3eee3','#ac241e','',false,k*PI/2);
  piece(0x293437,X,1.927,1.227,.055,.69,1.165,'pane');
  piece(0x3b5054,X,1.858,-1.06,.061,.74,2.914,'pane');
  piece(white,X,1.827,-.896,.096,.834,.085);
  piece(red,X,1.108,0,.073,.214,5.374);
  piece(red,X,.748,0,.071,.117,5.374);
  piece(0xb8211e,X,2.326,-.943,.067,.092,3.573);
  piece(dark,X*1.093,1.823,1.936,.177,.334,.255);
  piece(0xece6d9,k*.837,1.019,2.725,.312,.346,.068);
  piece(0xd8812f,k*.954,1.203,2.73,.103,.121,.081);
  for(const z of [-1.683,1.643]){
   const center=new V(k*.971,.433,z);
   for(const [r,dX,c] of [[.789,.173,0x222323],[.489,.191,0xadac9e],[.227,.204,0x626463]])
    rod(c,center,new V(k*(.971+dX),.433,z),r,'wheel');
   for(let i=0;i<6;i++){
    const a=i*PI/3;
    piece(0x555653,k*1.174,.433+.174*sin(a),z+.174*cos(a),.031,.074,.067,'orb');
   }
  }
 }
}
function stationEntry(d,at,g){
 const {piece,tile,plaque}=d;
 d.face(new V(),0);
 function pt(s,r){
  const p=at(s).side(-r);p.y=g.height(p.x,p.z)+.052;return p;
 }
 for(let s=31635;s<31672;s+=1.237)for(const r of [4.81,9.141,13.472,17.803,22.134]){
  const w=r===22.134?4.189:4.331;
  tile(pt(s,r),pt(s+1.237,r),pt(s+1.237,r+w),pt(s,r+w),r===17.803?0x62605e:0x8b8981);
 }
 for(const s of [31644.2,31649.7,31655.2,31660.7]){
  const t=at(s);
  d.face(t.side(-12.43),t.yaw);
  piece(white,0,.089,0,6.921,.025,.11);
 }
 ambulance(d,at,31647);ambulance(d,at,31652.4);
 const t=at(31689.58),k=t.side(t.edge+1.602);
 d.face(k,t.yaw-.127);
 piece(0xb3b5ad,0,.7,0,.272,2.692,.293);
 piece(0xe9e7dc,0,2.944,0,1.078,4.853,.229);
 plaque(0,3.151,.166,.963,4.136,'臺大醫院金山分院','#fcfcf3','#165080','',true);
 plaque(0,.869,.172,.97,.498,'右轉 →','#23528a','#f5f5ec');
 piece(0xaa3327,0,5.397,0,1.129,.135,.269);
}

function house(d,at,g,s,k,width,depth,n,offset,c,mode){
 const t=at(s),yaw=t.yaw-k*PI/2,p=t.side(offset*k);
 if(!branchClear(p,yaw,width,depth,2.06,.18,true))return;
 p.y=g.height(p.x,p.z)+.091;
 const {piece,rod,plaque}=d;
 d.face(p,yaw);d.wall(0,0,width);
 const h=4.136+(n-1)*3.15;
 piece(c,0,h/2-.825,-depth/2,width,h+1.65,depth,'ceramic');
 piece(0x867769,0,h+.221,-depth/2,width+.31,.604,depth+.227);
 for(let l=0;l<n;l++){
  const Y=l?4.097+(l-1)*3.15:0;
  const count=round(width/(mode===1?4.125:5.736)),w=width/count;
  for(let j=0;j<count;j++){
   const x=w*((j+.5)-count/2);
   if(l===0){
    if(!mode)doorway(d,x,2.064,slate);
    else shutter(d,x,w-.361,mode===2?0x758b95:0x80807b);
    piece(c,x+w/2-.173,1.98,1.563,.294,4.361,.381,'ceramic');
   }else{
    windowBay(d,x,Y+1.569,w*.763,1.809,j+l,false,zinc);
    if(mode&&j%2===0)aircon(d,x+w*.24,Y+.355);
    if(!mode||l===1&&mode===1){
     piece(cream,x,Y,.533,w,.228,1.206);
     railing(d,x,Y,.987,w-.074,dark);
    }
   }
  }
  piece(haze,0,Y-.07,.063,width,.179,.227);
 }
 piece(c,0,3.863,.841,width,.393,1.981,'ceramic');
 piece(0x8f8b80,0,-.281,1.154,width,.724,2.583,'slab');
 if(mode===1)shade(d,0,3.533,width,1.929,pine);
 if(mode===2){
  piece(dark,0,3.132,.641,width,.83,.317);
  plaque(0,3.142,.834,4.263,.766,'順風','#184339','#f5ecdb');
  for(let y of [3.766,6.262])piece(slate,width/2-.753,y,1.05,.098,.078,2.143);
  plaque(width/2-.753,5.077,2.062,.961,2.939,'順風','#e4dfca','#214a43','',true,PI/2);
 }
 if(!mode){
  for(let i=-2;i<=2;i++){
   const x=width*.237*i;
   piece(0x6b6459,x,.628,2.924,.273,1.831,.283,'masonry');
   piece(dark,x,1.529,2.923,.332,.103,.362);
  }
  railing(d,-width*.275,.357,2.917,width*.437,dark);
  railing(d,width*.275,.357,2.917,width*.437,dark);
 }
 for(const k of [-1,1]){
  const e=local({p,yaw},k*width/2,0,-depth/2);
  d.face(e,yaw+k*PI/2);
  for(let j=1;j<n;j++)for(let x of [-depth*.228,depth*.228])windowBay(d,x,2.512+j*3.152,1.966,1.695,j,false);
 }
}
function street(d,at,g){
 const {piece,rod,plaque}=d;
 house(d,at,g,31994,-1,17.42,8.17,3,10.758,0x985849,1);
 house(d,at,g,32003.41,1,11.916,8.172,4,10.213,0xb1aca2,2);
 const t=at(32347.22),p=t.side(-t.edge-3.47);
 d.face(p,t.yaw+PI/2);
 for(const [j,c]of [0x276859,white,0x2e77aa].entries())piece(c,0,3.469+j*.199,2.112,5.522,.202,.158);
 plaque(0,4.438,2.167,4.447,.817,'便利商店','#176553','#f6efd9');
 const bend=at(32549.92),post=bend.side(bend.edge+3.421);
 d.face(post,bend.yaw-PI/2);
 piece(0xa8a295,0,-.375,-1.38,10.235,.868,8.216,'slab');
 piece(0x973321,0,.871,0,9.626,2.541,.683,'ceramic');
 for(let j=-2;j<=2;j++)archedWindow(d,j*1.879,.659,1.085,.717);
 for(let k of [-1,1])piece(0xa4432b,k*4.681,1.196,0,.394,3.053,.846);
 piece(0x63584e,0,2.204,0,9.972,.183,.991);
 for(let a of [-1,1])for(let j=-23;j<=23;j++)
  rod(0x5d625f,new V(j*.211,2.639,0),new V(j*.211,2.223,a*.698),.187);
 for(let j=0;j<14;j++){
  const t=at(32548+j*2.467);
  d.face(t.side(-t.edge-1.66),t.yaw);
  piece(0x968d80,-1.961,-.302,0,6.645,.783,2.49,'slab');
  piece(j%2?0x305e89:white,0,.443,0,.115,1.379,.124,'round');
  for(let y of [.292,.908])piece(j%2?white:0x487799,0,y,0,.082,.089,2.49);
 }

}
export function coastBuildings(district,at,g){
 district('八煙 · 三角候車亭',d=>woodenStop(d,at));
 district('名流路 · 木屋',d=>hut(d,at,g));
 district('金山 · 救護車及醫院路牌',d=>{
  stationEntry(d,at,g);
  house(d,at,g,31675.421,1,12.622,9.535,3,10.913,0xc1ac8a,0);
 });
 district('金山 · 中正路轉角店住',d=>street(d,at,g));
 const groups=new Map();
 for(let index=0;index<lots.length;index++){
  const r=lots[index];
  // The clipped temple and two truncated corner lots are rebuilt in jinbaoli.js.
  if([333112902,1396194106,1396194105].includes(r[0])||r[0]===1396514974&&r[2]>0)continue;
  const m=r[1],span=m<30900?513:m<32400?146:91;
  const zone=Math.floor(m/span)*span;
  if(!groups.has(zone))groups.set(zone,[]);
  groups.get(zone).push(index);
 }
 for(const [zone,list] of groups)district('沿岸建物 · '+zone,d=>{
  for(const i of list){
   const row=lots[i];
   // Two autogenerated extrusions beyond the end of the market obscure
   // the skyline. Use a photo-based height proxy, retaining the plan.
   const guess=({1396185538:5,1396185537:4})[row[0]];
   if(guess){const proxy=row.slice();proxy[4]=guess;building(d,at,g,proxy,clearance[i])}
   else building(d,at,g,row,clearance[i]);
  }
 });
}
