// North slope, Erchong Bridge to the entrance of Jinshan. Positions use
// route metres. Sizes and sign wording are illustrative where unreadable.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {parked} from './urbanSites.js';
import junctions from './intersections.js';
import {branchClear,branchDistance} from './branch-space.js';

const {PI,sin,cos}=Math;
const chalk=0xe4e1d6, zinc=0x949790, steel=0x444d4d, pine=0x317569, wood=0x68503c;
function select(d,at,s,x,w,len,turn=0){
 const t=at(s),p=t.side(Math.sign(x)*(t.edge+Math.abs(x)));
 const yaw=t.yaw+turn;
 if(!branchClear(p,yaw,w,len*.5,len*.5,.36))return false;
 for(const dx of [-w*.5,w*.5])for(const dz of [-len*.5,len*.5]){
  if(branchDistance(p.x+dx*cos(yaw)+dz*sin(yaw),p.z-dx*sin(yaw)+dz*cos(yaw),true)<.22)return false;
 }
 d.face(p,yaw);
 return true;
}


const up=(p,y)=>new V(p.x,p.y+y,p.z);
function shoulder(at,s,x){
 const t=at(s);
 return t.side(Math.sign(x)*(t.edge+Math.abs(x)));
}
function fence(d,points,tone,wide,posts=wide,base=false){
 d.face(new V(),0);
 let prev;
 for(const p of points){
  if(branchDistance(p.x,p.z,true)<.19){prev=null;continue}
  d.piece(tone,p.x,p.y+.362,p.z,posts,1.31,posts);
  if(prev){
   if(base)d.rod(0x948e80,up(prev,.05),up(p,.05),.294,'box');
   for(const h of [.45,.94])d.rod(tone,up(prev,h),up(p,h),wide,'box');
  }
  prev=p;
 }
}
function verge(d,at,s,end,x,tone,w,p=w,base=false){
 const pts=[];
 for(;s<=end;s+=1.93)pts.push(shoulder(at,s,x));
 fence(d,pts,tone,w,p,base);
}
// Trace the first uphill segment of each mapped trail, leaving its mouth clear.
function trail(d,g,id,tone,base=false){
 const arm=junctions.find(j=>j.id===id)?.arms[0];
 if(!arm)return;
 const [[x,z],[a,b]]=arm.points, dir=new V(a-x,0,b-z).normalize();
 const pts=[];
 for(let i=0;i<=5;i++){
  const p=new V(x+1.919*dir.z,0,z-1.919*dir.x).addScaledVector(dir,6.13+i*1.396);
  p.y=g.height(p.x,p.z);
  pts.push(p);
 }
 fence(d,pts,tone,base ? .058 : .105,base ? .078 : .133,base);
}
function island(d,at,g){
 d.face(new V(),0);
 const lawn=(s,x)=>{
  const p=shoulder(at,s,x);
  p.y=g.height(p.x,p.z)+.172;
  return p;
 };
 const curb=(a,b)=>{
  d.tile(up(a,-.34),up(b,-.34),b,a,0x908a78);
  d.rod(0xc1bbaa,a,b,.17,'box');
 };
 let prev;
 const outline=[[26435.7,.96,1.19],[26436.3,.56,2.58],[26438,.5,4.87],[26440,.5,6.96],
  [26442,.52,8.93],[26444.2,.55,10.341],[26445.65,.65,10.65],[26446.26,1.15,10.14],[26446.65,6.82,9.78]];
 for(const [s,l,r] of outline){
  const row=Array.from({length:7},(_,i)=>lawn(s,l+(r-l)*i/6));
  if(row.some(p=>branchDistance(p.x,p.z,true)<.22))continue;
  if(prev){
   for(let j=0;j<6;j++)d.tile(prev[j],row[j],row[j+1],prev[j+1],j%2?0x789247:0x739044);
   for(const k of [0,6])curb(prev[k],row[k]);
  }else curb(row[0],row[6]);
  prev=row;
 }
 if(prev)curb(prev[0],prev[6]);
 for(const [s,x] of [[26438.42,2.25],[26439.64,3.74],[26442.37,6.06],[26444.34,7.24],[26444.47,8.44]]){
  const p=lawn(s,x);
  if(branchDistance(p.x,p.z,true)>1.3)d.piece(0x466428,p.x,p.y+.163,p.z,1.56,.683,1.37,'orb');
 }
}
function monitor(d,at){
 if(!select(d,at,27426,-1.256,1.94,.96))return;
 const {piece,rod}=d;
 piece(zinc,-.664,.142,0,.489,.846,.434);
 piece(steel,-.664,2.809,0,.134,5.664,.134,'round');
 piece(zinc,.083,5.585,0,1.636,.106,.129);
 rod(steel,new V(-.65,4.92,0),new V(.33,5.56,0),.051);
 for(const x of [.102,.715]){
  piece(steel,x,5.429,0,.058,.283,.062);
  piece(chalk,x,5.179,0,.283,.237,.546,'box',.255);
  piece(0x222528,x,5.106,.27,.211,.162,.055,'box',.255);
  piece(zinc,x,5.314,.04,.329,.046,.62,'box',.255);
 }
 piece(0xcac9bc,-.568,1.62,.144,.483,.645,.342);
}
function waiting(d,at,s,x){
 if(!select(d,at,s,x,4.566,2.687,-Math.sign(x)*PI*.5))return;
 const {piece,rod}=d;
 piece(0x908e83,0,-.389,0,4.482,.952,2.646);
 for(const k of [-1,1]){
  const u=1.973*k;
  piece(steel,u,1.472,-.749,.114,2.68,.122);
  rod(steel,new V(u,1.876,-.752),new V(u,2.589,.828),.086);
  piece(steel,u,2.684,0,.108,.122,2.36,'box',.102);
  piece(steel,u*.65,.322,-.279,.107,.586,.106);
 }
 piece(0x6c8c8d,0,1.578,-.764,3.797,1.941,.058,'glass');
 piece(0x477078,0,2.751,0,4.454,.096,2.486,'box',.102);
 piece(0x285158,0,2.614,1.201,4.452,.148,.136);
 piece(0xffe7c0,0,2.673,.082,1.785,.041,.069,'light');
 for(let i=-2;i<=2;i++)piece(0x745944,-.37,.621,-.279+i*.102,2.893,.063,.085);
 piece(0x456c69,1.229,1.556,-.683,.992,1.628,.089);
 piece(chalk,1.229,1.527,-.63,.888,1.31,.024);
 for(let j=-2;j<=2;j++)piece(j%2?0xc8754b:0x348c8d,1.229+j*.171,1.547,-.61,.075,1.166,.019);
}

function board(d,at,s,x,label,en){
 if(!select(d,at,s,x,2.45,.52,-Math.sign(x)*.1))return;
 for(const k of [-1,1])d.piece(zinc,k*.854,1.331,0,.088,3.532,.088,'round');
 d.piece(chalk,0,2.873,.095,2.391,1.167,.075);
 d.plaque(0,2.873,.187,2.245,1.011,label,'#774029','#fff6df',en);
}

function cone(d,at,s,x){
 if(!select(d,at,s,x,.4,.45))return;
 d.piece(0x262a29,0,.047,0,.339,.111,.339);
 for(let j=0;j<5;j++){
  const w=.248-.042*j;
  d.piece(j===3?chalk:0xe36524,0,.153+j*.118,0,w,.119,w,'round');
 }
}
function booth(d,at){
 if(!select(d,at,29492,2.376,2.741,2.684,-PI*.5))return;
 const {piece}=d;
 piece(zinc,0,.048,0,2.395,.72,2.433);
 piece(chalk,0,.876,0,2.004,.954,2.092);
 piece(0x385458,0,1.92,0,1.944,1.177,2.026);
 piece(chalk,0,1.354,0,2.146,.098,2.205);
 for(const k of [-1,1]){
  for(let i=-2;i<=2;i++){
   piece(chalk,.478*i,1.933,k*1.021,.074,1.178,.048);
   piece(chalk,k*.977,1.933,.502*i,.047,1.178,.06);
  }
  piece(zinc,k*1.033,.828,0,.049,.938,2.13);
 }
 piece(chalk,0,2.564,0,2.302,.176,2.287);
 piece(0x6e7e7b,0,2.709,0,2.645,.127,2.606,'box',.04);
 piece(0xffefc7,0,2.599,1.203,1.056,.055,.118,'light');
}
function gate(d,at,s,k){
 if(!select(d,at,s,2.538,.658,3.81))return;
 const {piece,rod}=d;
 piece(0x958e81,0,.966,-1.65*k,.437,2.48,.41);
 piece(0xb5af9f,0,2.191,-1.65*k,.495,.134,.487);
 for(const y of [.35,1.593,1.831])piece(steel,0,y,.14*k,.097,.083,3.26);
 for(let j=-8;j<=8;j++)piece(steel,0,1.11,(.146+.198*j)*k,.034,1.669,.039);
 rod(steel,new V(.015,.343,-1.442*k),new V(.015,1.592,1.726*k),.065,'box');
}
function arcade(d,at,s,shutter,tint){
 if(!select(d,at,s,4.855,7.933,5.31,-PI*.5))return;
 const {piece,rod}=d;
 piece(0x999282,0,-.23,.11,7.863,.624,4.842);
 piece(0x968776,0,1.264,-1.693,7.634,3.59,1.827);
 for(const x of [-3.71,0,3.71]){
  piece(chalk,x,1.357,1.934,.213,3.439,.239);
  piece(zinc,x,.471,1.932,.323,.827,.338);
  piece(steel,x,3.037,.738,.119,.118,3.743,'box',.072);
  rod(steel,new V(x,2.158,1.946),new V(x,3.066,.695),.061,'box');
 }
 for(const x of [-1.86,1.86]){
  piece(steel,x,1.372,-.776,3.567,2.814,.146);
  piece(shutter?0x93a09e:0x33474b,x,1.366,-.679,3.424,2.674,.101);
  if(shutter){
   for(let i=0;i<12;i++)piece(0x737979,x,.214+.207*i,-.619,3.421,.029,.025);
  }else for(const k of [-1,0,1])piece(zinc,x+.907*k,1.378,-.606,.074,2.656,.064);
 }
 piece(tint,0,3.195,.023,7.879,.123,5.145,'box',.072);
 piece(tint,0,2.934,2.577,7.876,.228,.071);
 for(let i=-6;i<=6;i++)piece(0x96a19d,i*.612,3.253,.035,.038,.059,5.145,'box',.072);
}
export function xiashan(district,at,g,frontage){
 district('二重橋 · 溝渠與山徑',d=>{
  verge(d,at,24931,24952,.984,wood,.109,.147);
  trail(d,g,2091208119,wood);
  trail(d,g,2091208137,wood);
 });
 district('名流路 · 上坡分隔島',d=>island(d,at,g));
 district('陽金公路 · 監測桿',d=>monitor(d,at));
 district('陽金公路 · 候車亭',d=>{
  waiting(d,at,28055.9,-2.53);
  board(d,at,28061.6,-1.951,'金山','JINSHAN');
  for(let i=0;i<6;i++){
   if(!select(d,at,28089+i*1.82,-1.3,.6,1.911))continue;
   d.piece(i%2?0x807769:0x897f70,0,.132,0,.482,1.124,1.848);
   d.piece(0xaba492,0,.701,0,.542,.106,1.868);
  }
 });
 district('三和 · 田邊護欄',d=>{
  verge(d,at,28570,28599,-1.36,zinc,.075,.112);
  for(const s of [28628,28630,28646,28649])cone(d,at,s,s<28634 ? .727 : -.804);
 });
 district('三和 · 白色崗亭',d=>booth(d,at));
 district('南勢湖 · 巷口路錐',d=>{
  for(const s of [29841,29855])cone(d,at,s,.39);
 });
 district('磺溪 · 路旁階梯',d=>{
  trail(d,g,4274931781,zinc,true);
  verge(d,at,30607.2,30614,.854,zinc,.072,.097,true);
  verge(d,at,30625,30630,.854,zinc,.072,.097,true);
  for(const s of [30681,30682.5,30696])cone(d,at,s,.373);
 });
 district('磺溪中橋 · 入口鐵柵',d=>{
  board(d,at,30831.7,1.676,'金山老街','JINSHAN OLD STREET');
  gate(d,at,30841.34,1);
  gate(d,at,30854.8,-1);
 });
 district('金山 · 市區入口',d=>{
  arcade(d,at,30996,true,0x7a665a);
  arcade(d,at,31227,false,0x8c594a);
  arcade(d,at,31355,false,0x58777b);
  if(select(d,at,31352,1.257,1.925,.71)){
   d.piece(pine,.677,3.268,0,.161,7.303,.161,'round');
   d.piece(pine,.677,.494,0,.261,1.141,.261,'round');
   d.rod(pine,new V(.677,6.487,0),new V(-.446,7.147,0),.088);
   d.piece(pine,-.567,7.154,0,.701,.189,.322);
   d.piece(0xffedc4,-.567,7.069,0,.587,.071,.261,'light');
  }
  for(const [s,tint] of [[31224,0x919699],[31357,0x505858],[31595,0x788388],[31600,0xe7e3d9]]){
   parked(d,shoulder(at,s,1.331),at(s).yaw,tint);
  }
 });
}
