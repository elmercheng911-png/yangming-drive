// Zhishan median, bridge and Fulin splitter. Survey stationing in metres.
// The lamp assemblies and hanging signs are modelled from the approach view.
// Individual mast positions and banner patterns are visual estimates.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {branchDistance} from './branch-space.js';
const {PI,sin,cos,ceil,hypot}=Math;
const silver=0xa7ada9,steel=0x808885,shadow=0x48504f,ivory=0xe1e1d7,white=0xf6f4e9;
const point=(x,y,z=0)=>new V(x,y,z);

function footing(d,colour,diameter){
 const {piece}=d;
 d.wall(0,0,diameter+.08);
 piece(0x88877e,0,.08,0,.54,.32,.54);
 piece(0x565c5c,0,.264,0,.44,.061,.44);
 piece(colour,0,.85,0,diameter+.055,1.15,diameter+.055,'round');
 piece(steel,0,1.42,0,diameter+.08,.045,diameter+.08,'round');
 for(const x of [-.16,.16])for(const z of [-.16,.16])
  piece(shadow,x,.317,z,.057,.067,.057,'round');
 piece(steel,0,.842,diameter*.52,.122,.382,.07);
 piece(ivory,0,1.127,diameter*.551,.106,.083,.063);
}
function pennants(d){
 const {piece,rod}=d;
 for(const y of [4.21,5.816]){
  piece(steel,0,y,0,1.72,.047,.057);
  piece(shadow,0,y,0,.237,.068,.226,'round');
 }
 for(const k of [-1,1]){
  const x=k*.466;
  piece(k>0?0xd16b91:0xc25a7f,x,5.014,0,.631,1.537,.036);
  piece(0xeaa9bc,x,4.446,.023,.622,.313,.013);
  piece(0xf1e7cc,x,4.331,.031,.624,.041,.015);
  // Small stylised blossom woven into the fabric.
  for(let i=0;i<5;i++){
   const a=i*2*PI/5;
   piece(0xf5d9d7,x+.13*sin(a),5.372+.13*cos(a),.023,.167,.168,.028,'orb');
  }
  piece(0xd89847,x,5.372,.042,.121,.123,.027,'orb');
  rod(0xf7e3d8,point(x-.144,4.79,.031),point(x+.155,4.79,.031),.032);
 }
}
function doubleArm(d,at,s,index,legend){
 const t=at(s),p=t.side(-t.edge-.655);
 if(branchDistance(p.x,p.z,true)<1.05)return;
 d.face(p,t.yaw);
 const {piece,rod}=d;
 footing(d,silver,.184);
 piece(silver,0,4.308,0,.179,7.328,.179,'round');
 piece(steel,0,6.889,0,.207,.099,.207,'round');
 piece(steel,0,7.691,0,.223,.184,.223,'round');
 for(const k of [-1,1]){
  // Quadratic sweep from the vertical shaft to a horizontal LED lantern.
  const arm=u=>point(k*(.044+.54*u+3.18*u*u),7.58+4.24*u-2.04*u*u);
  let a=arm(0);
  for(let j=1;j<=7;j++){
   const b=arm(j/7);
   rod(silver,a,b,.143-j*.006);a=b;
  }
  rod(steel,point(0,6.973),arm(.368),.068);
  piece(steel,k*3.891,9.791,0,.599,.139,.172);
  piece(0x626967,k*4.367,9.768,0,.941,.178,.423,'orb');
  piece(0xc3c6bf,k*4.377,9.752,0,.814,.088,.389);
  piece(0xfff0c9,k*4.387,9.694,0,.762,.054,.318,'light');
 }
 if(legend){
  for(const y of [5.901,6.526])piece(steel,1.593,y,0,3.572,.076,.093);
  rod(steel,point(0,5.303),point(1.11,5.899),.068);
  d.plaque(1.842,6.211,.129,3.285,.869,legend[0],'#17654a','#fffef2',legend[1]);
 }else if(index%3!==1)pennants(d);
}
function roundabout(d,at,g){
 // Same world-space centre as the kerbed triangular island in zhishan.js.
 const p=at(2013).side(8.4);
 p.x+=.712;p.z+=.224;p.y=g.height(p.x,p.z)+.196;
 d.face(p,at(2001).yaw);
 const {piece,rod}=d;
 footing(d,ivory,.263);
 piece(ivory,0,5.342,0,.231,10.147,.231,'round');
 for(const y of [3.18,8.92,10.29])piece(silver,0,y,0,.317,.132,.317,'round');
 for(let i=0;i<6;i++)piece(i%2?0xf7b628:0x292924,0,.399+.162*i,0,.329,.168,.329,'round');
 const polar=(theta,r,h)=>point(r*cos(theta),h,r*sin(theta));
 const radius=3.59,level=11.46;
 for(let i=0;i<3;i++){
  const a=2*PI*i/3+.193;
  const joint=polar(a,radius,level);
  rod(white,point(0,10.25),joint,.133);
  rod(white,point(0,9.08),polar(a,2.666,11.151),.087);
  rod(white,joint,polar(a,4.36,11.66),.109);
  const c=polar(a,4.494,11.642);
  piece(silver,c.x,c.y,c.z,1.221,.241,.531,'orb',0,-a);
  piece(0xfff2cf,c.x,c.y-.079,c.z,1.012,.129,.434,'globe',0,-a);
 }
 for(let i=0;i<60;i++){
  const a=i*PI/30;
  rod(white,polar(a,radius,level),polar(a+PI/30,radius,level),.079);
 }
 // Enamelled truck prohibition plate, including the two tyres and cab.
 const disc=(a,r,z)=>point(r*cos(a),3.97+r*sin(a),z);
 const centre=point(0,3.97,.21);
 for(let i=0;i<36;i++){
  const a=i*PI/18,b=(i+1)*PI/18;
  const rim=disc(a,.44,.21),next=disc(b,.44,.21);
  const inside=disc(a,.361,.21),end=disc(b,.361,.21);
  d.tile(rim,next,end,inside,0xb71f1d);
  d.tile(inside,end,centre,centre,white);
  d.tile(rim,disc(a,.44,.165),disc(b,.44,.165),next,silver);
 }
 piece(0x242728,-.065,3.999,.238,.362,.195,.032);
 piece(0x242728,.193,3.967,.237,.143,.135,.032);
 piece(0x242728,0,3.914,.233,.521,.054,.041);
 piece(white,.197,4.004,.256,.086,.039,.018);
 for(const x of [-.163,.178])piece(0x242728,x,3.865,.244,.102,.039,.102,'round',PI/2);
 rod(0xbf2820,point(-.267,4.239,.275),point(.267,3.701,.275),.068);
}
function bridgeSign(d,at){
 // At the bridge exit before the service arm opens, with the post on the
 // pavement and an unobstructed 5.6 m beneath the lower edge of the sign.
 const t=at(2193.4);
 d.face(t.side(t.edge+.563),t.yaw);
 const {piece,rod}=d;
 footing(d,silver,.257);
 piece(silver,0,3.909,0,.229,7.393,.229,'round');
 for(const y of [5.876,7.188]){
  piece(steel,0,y,0,.353,.221,.351,'round');
  piece(steel,-3.621,y,0,7.282,.153,.153);
 }
 for(let j=0;j<=7;j++){
  const x=-.9*j;
  piece(steel,x,6.532,0,.062,1.352,.088);
  rod(silver,point(x,j%2?7.17:5.876),point(x-.91,j%2?5.876:7.17),.059);
 }
 const blue=0x075a94;
 piece(0xb8bbb4,-3.779,6.536,.141,7.165,1.75,.117);
 piece(blue,-3.779,6.536,.22,7.078,1.661,.078);
 for(const [x,text,roman] of [[-5.459,'至誠路','Zhicheng Rd.'],[-2.104,'仰德大道','Yangde Blvd.']]){
  d.plaque(x,6.816,.319,3.284,.945,text,'#075a94','#ffffff',roman);
  const a=x<-4?1:0,b=1-a;
  const arrow=(u,v)=>point(x-a*u+b*v,6.002+b*u+a*v,.318);
  rod(white,arrow(-.252,0),arrow(.232,0),.071);
  for(const sign of [-1,1])rod(white,arrow(.238,0),arrow(.047,.161*sign),.071);
 }
}
function fireExit(d,at){
 // Single outside lane in front of the engine bays. Subdivide every stroke
 // to follow longitudinal grade and horizontal curvature of the carriageway.
 d.face(new V(),0);
 const lo=2.021,hi=5.434,a=1096.42,b=1113.61;
 function pt(x,s){const p=at(s).side(x);p.y+=.029;return p}
 function stroke(x,s,X,S,w){
  const length=hypot(X-x,S-s),n=ceil(length/.93);
  const dx=(S-s)*w/(2*length),ds=(x-X)*w/(2*length);
  let l=pt(x-dx,s-ds),r=pt(x+dx,s+ds);
  for(let j=1;j<=n;j++){
   const u=x+(X-x)*j/n,v=s+(S-s)*j/n;
   const L=pt(u-dx,v-ds),R=pt(u+dx,v+ds);
   d.tile(l,r,R,L,0xe6a825);
   l=L;r=R;
  }
 }
 for(const x of [lo,hi])stroke(x,a,x,b,.133);
 for(const s of [a,b])stroke(lo,s,hi,s,.139);
 // Five bays with diagonals that terminate at the border.
 for(let j=0;j<5;j++){
  const s=a+j*(b-a)/5,t=a+(j+1)*(b-a)/5;
  stroke(lo,s,hi,t,.107);stroke(hi,s,lo,t,.107);
 }
}
export function zhishanLights(d,at,g){
 const plates=new Map([
  [1032,['至善路二段','Zhishan Rd., Sec. 2']],
  [1323,['望星橋','Wangxing Bridge']],
  [1450,['至善路一段','Zhishan Rd., Sec. 1']],
  [1912,['福林路','Fulin Rd.']]
 ]);
 const positions=[948,989,1032,1074,1118,1156,1197,1239,1281,1323,1365,
  1408,1450,1492,1534,1576,1621,1660,1702,1744,1786,1828,1870,1912,1951];
 positions.forEach((s,i)=>doubleArm(d,at,s,i,plates.get(s)));
 roundabout(d,at,g);
 bridgeSign(d,at);
 fireExit(d,at);
}

