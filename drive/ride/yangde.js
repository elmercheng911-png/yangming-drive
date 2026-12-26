// Surveyed details along Yangde, Gezhi and Jingshan roads. Model dimensions
// and colours are estimates. Signs are independently redrawn from street views.
import {storefront} from './yangdeBuildings.js';
import {Vector3 as V} from '../vendor/three.module.min.js';
import {branchClear,branchDistance} from './branch-space.js';

const {PI,min,max,sin,cos}=Math;
const chalk=0xdedcce, zinc=0x95968e, steel=0x434844, amber=0xe5b939, oxide=0x9c4938,
      pine=0x336657, glass=0x324648, ivory=0xb6ae9a, tar=0x343333;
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
function slope(at,s){return Math.asin((at(s+1).p.y-at(s-1).p.y)*.5)}
function block(d,at,station,k,n,w,material,h=1.8){
 for(let i=0;i<n;i++){
  const s=station+i*w;
  if(!select(d,at,s,k*1.22,.69,w+.05))continue;
  const a=slope(at,s);
  d.piece(material,0,h/2-.38,0,.359,h+.76,w+.036,'box',a);
  d.piece(ivory,0,h,0,.456,.116,w+.047,'box',a);
  d.piece(material,0,h/2-.24,w*.42,.524,h+.53,.384);
  d.piece(ivory,0,h+.09,w*.42,.574,.147,.49);
  for(let j=1;j<5;j++)d.piece(0x8e816e,-k*.18,h*j*.19,0,.016,.017,w+.003,'box',a);
 }
}
function gate(d,at,s,k,tone){
 if(!select(d,at,s,1.65*k,4.04,.76,-k*PI/2))return;
 const {piece}=d;
 for(const x of [-1.79,1.79]){
  piece(0x877f70,x,.93,0,.48,3.16,.52);
  piece(ivory,x,2.545,0,.576,.141,.621);
  piece(steel,x,2.66,0,.223,.139,.213);
  piece(0xffe3ac,x,2.835,0,.178,.222,.178,'light');
 }
 piece(tone,0,.342,0,3.191,1.43,.124);
 for(let i=-8;i<=8;i++)piece(tone,i*.18,1.665,0,.041,1.389,.059);
 for(const y of [1.037,1.97,2.251])piece(tone,0,y,0,3.187,.058,.096);
 piece(zinc,.19,1.153,.066,.127,.203,.041);
}
function median(d,at){
 const {piece}=d;
 // The two OSM carriageways diverge. Ground cover is wider through the
 // middle and tapers off before the minor turn on the left.
 for(let j=0;j<31;j++){
  const s=3446+j*2.28,w=1.37+3.96*sin(PI*j/30),a=slope(at,s);
  if(!select(d,at,s,-w/2-.236,w+.16,2.42))continue;
  piece(0x888375,0,-.106,0,w,.549,2.39,'box',a);
  piece(0x616b36,0,.193,0,w-.252,.074,2.371,'box',a);
  for(const k of [-1,1]){
   piece(0xc3bda9,k*(w*.5-.114),.218,0,.226,.16,2.39,'box',a);
   piece([0x404f24,0x556531,0x4f6030][j%3],k*(w*.5-.535),.422,0,.717,.542,2.364,'box',a);
   for(let m=0;m<2;m++){
    piece(m?0x728541:0x637733,k*(w*.5-.535)+.09*cos(j*4.8+m),.641+.095*cos(j*3.8+m),m*1.117-.551,.777,.344,1.153,'box',a);
   }
  }
 }
 // Narrow flared nose, clearance checked independently of the planters.
 d.face(new V(),0);
 function pt(s,v){
  const t=at(s),p=t.side(-t.edge-.127-v);
  p.y+=.125;return p;
 }
 for(let i=0;i<9;i++){
  const s=3514.45+i*.561;
  const a=pt(s,0),b=pt(s+1.071,.906-i*.067);
  const c=pt(s+1.242,.906-i*.067),e=pt(s+.193,0);
  if([a,b,c,e].some(p=>branchDistance(p.x,p.z,true)<.36))continue;
  d.tile(a,b,c,e,amber);
 }
}
function warning(d,at,s,x,school){
 if(!select(d,at,s,x,1.066,.35,-Math.sign(x)*.138))return;
 const {piece,rod,tile}=d;
 piece(zinc,0,1.29,0,.087,2.997,.087,'round');
 const y=2.155;
 function rim(r,z,tone){
  const a=new V(-.495*r,y-.286*r,z),b=new V(.495*r,y-.286*r,z),c=new V(0,y+.572*r,z);
  tile(a,b,c,c,tone);
 }
 rim(1,.064,0xb6211a);rim(.737,.071,0xf8f1df);
 function person(x,Y,h){
  const p=(u,v)=>new V(x+u*h,y+Y+v*h,.086);
  const line=(a,b,c,e,t)=>rod(0x282723,p(a,b),p(c,e),t*h,'box');
  piece(0x282723,x+.027*h,y+Y+.271*h,.086,.078*h,.081*h,.015,'orb');
  line(.017,.225,0,.102,.064);
  line(.011,.191,.091,.12,.025);
  line(-.006,.187,-.072,.133,.026);
  line(0,.104,.075,0,.031);
  line(0,.104,-.078,.009,.03);
 }
 if(school){person(-.074,-.151,.98);person(.09,-.15,.718)}
 else person(0,-.174,1.33);
 if(school)d.plaque(0,1.574,.07,1.045,.281,'學校區域','#f3eee0','#252821');
}
function kilometre(d,at){
 if(!select(d,at,4161.6,1.081,.932,.32,-.15))return;
 d.piece(zinc,0,.947,0,.086,2.404,.086,'round');
 d.piece(chalk,0,1.687,.067,.793,1.115,.104);
 d.piece(0x186144,0,1.687,.131,.755,1.077,.042);
 d.plaque(0,1.988,.161,.691,.365,'2甲','#215e48','#fff9eb');
 d.plaque(0,1.439,.161,.691,.512,'30','#215e48','#fff9eb');
}
function stopSign(d,at,s,x,count=1){
 if(!select(d,at,s,x,.71,.704))return;
 const {piece}=d;
 piece(zinc,0,1.131,0,.071,2.813,.071,'round');
 for(let i=0;i<count;i++){
  const a=-Math.sign(x)*.49+i*PI*2/3;
  const panel=(tone,y,w,h,dist)=>piece(tone,dist*sin(a),y,dist*cos(a),w,h,.021,'box',0,a);
  panel(steel,1.641,.534,1.894,.164);
  panel(chalk,1.643,.496,1.829,.181);
  panel(0x345a75,2.324,.478,.359,.196);
  panel(0xf5eee6,2.332,.369,.081,.211);
  for(let j=0;j<4;j++)panel(j%2?0xd1874b:0x6398a3,1.967-j*.287,.441,.086,.196);
 }
}

function grill(d,at,s,x){
 if(!select(d,at,s,x,.602,1.03))return;
 const {piece}=d,a=slope(at,s);
 piece(0x262822,0,.047,0,.559,.066,.93,'box',a);
 for(let i=-5;i<=5;i++){
  const z=.081*i;
  piece(0x797d76,0,.088-z*sin(a),z,.519,.025,.039,'box',a);
 }
 for(const k of [-1,1])piece(zinc,k*.246,.083,0,.044,.025,.962,'box',a);
}
function guard(d,at){
 if(!select(d,at,5039.65,2.957,3.166,3.176,-PI*.5))return;
 const {piece}=d;
 piece(zinc,0,-.13,0,3.157,.537,2.96);
 piece(0xaca796,0,.621,0,2.412,1.012,2.343);
 piece(glass,0,1.764,0,2.351,1.27,2.279);
 piece(chalk,0,1.144,0,2.536,.126,2.434);
 piece(0x777a6f,0,2.454,0,2.748,.208,2.812);
 piece(0x566761,0,2.621,0,3.155,.17,3.126,'box',.037);
 for(const k of [-1,1]){
  for(let j=-2;j<=2;j++){
   piece(ivory,j*.574,1.746,k*1.141,.055,1.241,.085);
   piece(ivory,k*1.175,1.746,j*.554,.099,1.241,.063);
  }
 }
 piece(0xffe1ad,0,2.371,1.432,1.359,.057,.067,'light');
}
function tiledRoof(d,at){
 if(!select(d,at,5961.2,-6.64,7.239,7.58,PI/2))return;
 const {piece,rod}=d;
 piece(0xb0a18b,0,.081,-.107,6.58,5.38,5.849);
 for(const x of [-2.17,-.328,2.02]){
  piece(0x4b3730,x,1.064,2.834,1.327,2.613,.18);
  piece(glass,x,1.67,2.949,1.157,1.124,.063);
  for(let j=-2;j<=2;j++)piece(0x756857,x+j*.218,1.701,2.969,.034,1.211,.062);
  piece(0x6e5141,x,1.753,3.027,1.293,.078,.064);
 }
 piece(0x604f40,0,2.615,0,6.87,.26,6.46);
 for(const k of [-1,1]){
  // Hip ends return to the shorter centre ridge on the lane-side booth.
  const tip=new V(1.218*k,3.836,0);
  const A=new V(-3.586,2.697,k*3.348),B=new V(3.586,2.697,k*3.348);
  d.tile(A,B,new V(1.218,3.836,0),new V(-1.218,3.836,0),0x9c4634);
  d.tile(new V(k*3.586,2.697,-3.348),new V(k*3.586,2.697,3.348),tip,tip,0xa74b32);
  for(let n=-17;n<=17;n++){
   const t=n/17,c=n%3?0xaf5338:0xb96348;
   rod(c,new V(t*3.586,2.711,k*3.348),new V(1.218*t,3.846,0),.093,'rib');
   rod(c,new V(3.586*k,2.711,t*3.348),tip,.091,'rib');
  }
  for(const s of [-1,1])rod(0x78412b,new V(k*3.586,2.735,s*3.348),tip,.173);
 }
 piece(0x74372d,0,3.858,0,2.727,.217,.205);
 for(const x of [-3.083,3.083])piece(0x928572,x,1.118,3.421,.193,3.032,.181);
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
// Low bent tubes in the school zone. Each foot and elbow follows the slope.
function hoops(d,at,s,S,k){
 const {rod}=d;
 for(;s<S;s+=2.047){
  if(!select(d,at,s,.553*k,.249,1.871))continue;
  const a=slope(at,s);
  const p=(z,y)=>new V(0,y-z*sin(a),z);
  for(const side of [-1,1]){
   rod(amber,p(side*.859,-.174),p(side*.859,.647),.083,'rib');
   rod(amber,p(side*.859,.626),p(side*.723,.766),.086,'rib');
   rod(steel,p(side*.859,.025),p(side*.859,.201),.096,'rib');
  }
  rod(amber,p(-.733,.756),p(.733,.756),.089,'rib');
 }
}
function cabinet(d,at,s,x){
 if(!select(d,at,s,x,1.578,.957,-Math.sign(x)*PI*.5))return;
 const {piece}=d;
 piece(0x89867c,0,-.074,0,1.567,.593,.912);
 piece(0x576559,0,.839,0,1.386,1.351,.779);
 piece(0x445248,0,1.564,0,1.481,.131,.867);
 for(const k of [-1,1]){
  piece(0x899080,.322*k,.876,.413,.597,1.094,.063);
  piece(steel,.091*k,.867,.458,.037,.148,.081);
  for(let i=0;i<6;i++)piece(0x4b4f48,.322*k,.466+i*.044,.451,.435,.019,.016);
 }
}
function market(d,at){
 if(!select(d,at,6540,6.239,9.539,8.811,-PI/2))return;
 const {piece}=d;
 piece(0xb9a68b,0,1.316,-.51,9.431,5.74,7.571,'ceramic');
 piece(0x9b9487,0,-.154,.7,9.478,.599,7.28);
 piece(chalk,0,3.613,-.119,9.488,.879,8.69);
 for(const k of [-1,1]){
  piece(0x4e717b,0,1.594,k*3.279,9.062,2.779,.09);
  piece(0x4e717b,k*4.705,1.594,0,.086,2.779,6.459);
  for(let i=-3;i<=3;i++)piece(0x9b9c93,k*4.761,1.607,i*.921,.043,2.897,.077);
 }
 for(let i=-5;i<=5;i++)piece(0xb8b8b0,i*.909,1.625,3.347,.049,2.85,.061);
 for(let i=-1;i<=1;i++){
  const c=[0x1b7350,0xc3482b,0xe78c2a][i+1],y=3.607+.198*i;
  piece(c,0,y,4.26,9.48,.186,.074);
  piece(c,4.744,y,-.116,.076,.186,8.712);
 }
 d.plaque(.519,3.625,4.369,4.139,.831,'7-ELEVEN','#f4f1df','#177361');
 d.plaque(4.852,3.631,.261,3.287,.783,'7-ELEVEN','#f4f1df','#177361','',false,PI/2);
 for(const x of [-3.025,0,3.025])piece(0xfdf0ca,x,3.131,3.861,2.246,.052,.134,'light');
 // Recess the doorway visually against the aluminium frames. A shallow
 // fascia, condenser units and awning return onto the side street.
 piece(0x324547,0,1.31,3.374,2.32,2.60,.03);
 for(const x of [-1.18,0,1.18])piece(0xb0aaa0,x,1.34,3.413,.057,2.58,.045);
 piece(0x67675e,0,2.617,3.456,2.473,.143,.184);
 piece(0x363934,0,.149,3.823,2.294,.052,.781);
 piece(0x766759,0,2.992,3.774,9.52,.112,1.05);
 piece(0x686762,4.782,2.991,.126,.23,.112,7.264);
 for(const h of [.62,2.31]){
  piece(0x999b89,0,h,3.425,9.407,.041,.057);
  piece(0x999b89,4.823,h,.055,.048,.041,6.51);
 }
 for(let j=0;j<3;j++){
  const x=-3.38+j*1.36;
  piece(0xa19887,x,4.481,2.783,1.13,.853,.57);
  piece(0x333a36,x,4.50,3.076,.746,.694,.06);
  piece(0x5d625a,x,4.50,3.105,.557,.55,.065,'orb');
  for(let i=-4;i<=4;i++)piece(0xb2b19e,x,4.50+i*.074,3.144,.716,.011,.015);
 }
 for(let j=-3;j<=3;j++){
  const z=j*.921+.32;
  piece(j%3?0xdecdb3:0xad4834,4.819,1.38,z,.04,.90,.699);
  for(const n of [-1,0,1])piece(n?0xa16642:0x673b26,4.849,1.48+n*.156,z,.012,.055,.463);
  piece(0x394045,4.837,.39,z,.042,.506,.78);
 }
 for(let j=-3;j<=3;j++){
  if(Math.abs(j)<2)continue;
  piece(j%2?0xb04937:0xc3a262,j*.95,1.735,3.441,.632,.855,.04);
  piece(0xe8d4a6,j*.95,1.688,3.467,.462,.375,.018);
 }
 d.plaque(-.04,1.177,3.466,1.997,.177,'7-ELEVEN','#006b47','#ffffff');
 piece(0xd1ccc2,3.523,.679,3.689,.716,1.17,.537);
 piece(0x375868,3.523,1.242,3.689,.748,.299,.55);
}

function row(d,at,s,offset,kind){
 if(!select(d,at,s,offset,4.692,2.128,-PI/2))return;
 const {piece}=d;
 piece(ivory,0,-.512,0,4.589,1.467,2.071);
 piece(0x81786c,0,1.876,-.878,4.589,4.035,.311);
 for(const k of [-1,1])piece(ivory,k*2.167,1.722,-.254,.251,3.621,1.336);
 if(kind==='viet'){
  storefront(d,0,4.397,'viet',.886);
  for(const x of [-1.846,1.846]){
   piece(0xcd3721,x,1.472,.546,.318,2.811,.323);
   piece(0xe7c383,x,1.061,.746,.25,1.099,.128);
  }
 }else if(kind==='shutter'){
  piece(0x694939,0,1.503,-.431,4.119,3.01,.263);
  for(let i=0;i<29;i++)piece(0x503829,0,.211+i*.092,-.271,4.039,.023,.061);
  piece(0x805e4e,0,3.317,-.122,4.341,.791,1.634);
  piece(0x616260,0,3.111,.45,4.531,.099,1.404,'box',.172);
 }else{
  piece(0x36423f,0,1.594,-.589,4.287,2.824,.222,'pane');
  for(let i=-2;i<=2;i++)piece(zinc,i*.967,1.659,-.453,.074,2.837,.087);
  piece(0x575957,0,3.457,-.217,4.522,1.284,1.388,'ceramic');
  piece(0x323635,0,2.944,.398,4.617,.196,1.433);
  piece(0xe1ddbf,0,2.851,.519,2.961,.045,.081,'light');
  if(kind==='stop'){
   piece(0x2b2d2c,0,2.793,.645,4.191,.161,1.619);
   for(let i=-1;i<=1;i++)piece(0x292d2c,i*1.895,1.428,.43,.101,2.694,.109);
   piece(0x7a7a70,0,.642,.741,3.367,.114,.411);
   piece(0x465454,-1.277,1.767,.468,1.032,1.408,.103);
   for(let t=0;t<7;t++)piece(t%2?ivory:0x80a5af,-1.277,1.174+.174*t,.538,.837,.111,.022);
  }
 }
}
function railing(d,at,s,S,k,arched=false){
 const material=arched?0x924533:0x795336;
 const dx=arched?1.01:.283;
 const {piece,rod}=d;
 for(;s<S;s+=2.564){
  if(!select(d,at,s,dx*k,.342,2.626))continue;
  const a=slope(at,s),r=sin(a);
  const p=(z,y)=>new V(0,y-z*r,z);
  piece(arched?0x898677:material,0,.492-1.251*r,1.251,.196,1.367,.216);
  piece(arched?ivory:0x533c2a,0,1.181-1.251*r,1.251,.238,.107,.255);
  if(arched){
   let prev=p(-1.28,.765);
   for(let j=1;j<=6;j++){
    const next=p((j/3-1)*1.282,.765+.282*sin(PI*j/6));
    rod(material,prev,next,.094,'rib');prev=next;
   }
   rod(material,p(-1.298,.516),p(1.298,.516),.077,'rib');
  }else{
   for(const y of [.476,1.087])piece(material,0,y,0,.138,.176,2.608,'box',a);
   for(const j of [-1,0,1])piece(material,0,.767-.653*j*r,j*.653,.089,.586,.115);
  }
 }
}
function fence(d,at,s,S,k){
 for(;s<S;s+=2.757){
  if(!select(d,at,s,k*1.1,.334,2.859))continue;
  const {piece}=d,a=slope(at,s);
  piece(0x848075,0,.174,0,.223,.904,2.82,'box',a);
  piece(steel,0,1.289,1.372,.062,1.83,.064);
  // Stretched welded wire mesh. Render thin wires as quads, using one draw
  // call per district and no texture alpha sorting across the vegetation.
  const point=(z,y)=>new V(0,y-z*sin(a),z);
  for(let j=0;j<=7;j++){
   const y=.674+j*.176;
   d.tile(point(-1.395,y),point(1.395,y),point(1.395,y+.019),point(-1.395,y+.019),0x6b706e);
  }
  for(let j=-7;j<=7;j++){
   const z=.177*j;
   d.tile(point(z,.629),point(z,1.911),point(z+.014,1.911),point(z+.014,.629),0x777b77);
  }
  piece(zinc,0,1.954,0,.053,.056,2.82,'box',a);
 }
}
function trail(d,at){
 if(!select(d,at,11328.3,1.913,2.562,1.417,-PI*.33))return;
 for(const x of [-.987,.987]){
  d.piece(0x63462d,x,1.034,0,.134,3.119,.138);
  d.piece(zinc,x,.034,0,.241,.736,.257);
 }
 d.piece(0x63462d,0,1.496,0,2.125,1.553,.11);
 d.piece(0xc6c7a8,0,1.329,.068,1.852,1.041,.033);
 for(let j=0;j<8;j++)d.piece(0x637767,.456,1.695-.094*j,.097,.729,.032,.016);
 const p=[[-.573,.907],[-.707,1.133],[-.416,1.285],[-.563,1.545],[-.281,1.761]];
 for(let j=1;j<p.length;j++)d.rod(oxide,new V(...p[j-1],.103),new V(...p[j],.103),.048);
 d.plaque(0,2.051,.137,1.856,.355,'絹絲瀑布步道','#334d3a','#fcf3cf');
 for(const k of [-1,1])d.piece(0x513e30,0,2.467,.294*k,2.525,.112,.732,'box',.423*k);
}

export function yangde(district,at,g,frontage){
 district('仰德大道一段 · 花圃與大門',d=>{
  gate(d,at,2338.5,1,oxide);
  warning(d,at,2500.41,1.027,false);
  median(d,at);
  gate(d,at,3559.41,1,0x4b4d49);
  gate(d,at,3690.54,-1,steel);
 });
 district('仰德大道二段 · 彎道里程牌與候車區',d=>{
  kilometre(d,at);
  stopSign(d,at,4706.6,1.433,3);
  stopSign(d,at,4996.42,1.428);
  guard(d,at);
  waiting(d,at,5475.48,-2.116);
 });
 district('莊頂路至永公路 · 紅瓦與排水溝',d=>{
  tiledRoof(d,at);
  cabinet(d,at,5925.16,1.423);
  for(const s of [5537.48,5576.31,5916.5,5938.7,5941.6,5956.9,5960.7,5964.5])grill(d,at,s,-.505);
  for(const s of [5470.69,5479.43,5504.55,5820.53,5846.28,5924.3])grill(d,at,s,.473);
 });
 district('仰德大道三段 · 通學區',d=>{
  for(const [s,S,k] of [[6352,6372,1],[6381,6386,1],[6434,6459,1],[6464,6487,1],
   [6503,6524,1],[6570,6639,1],[6650,6687,1],[6652,6685,-1],[6697,6717,-1],[6446,6454,-1]]){
   hoops(d,at,s,S,k);
  }
  warning(d,at,6483.09,1.031,true);
  market(d,at);
  waiting(d,at,6999.9,-2.015);
 });
 district('仰德大道四段 · 仿木護欄',d=>{
  railing(d,at,7676.3,7711,1);
  railing(d,at,7731.76,7772,1);
  railing(d,at,7817.46,7842,1);
  warning(d,at,7837.6,.934,false);
  cabinet(d,at,8191.37,-1.594);
  block(d,at,8352,-1,5,2.281,0x736e5d);
 });
 district('格致路 · 沿街店面',d=>{
  block(d,at,8680,-1,7,2.412,0x985342,1.4);
  // Additional fronts on the other three blocks follow their surveyed lot
  // edges in yangdeBuildings. Leave the arcade at the side street open.
  for(const [s,x,kind] of [
   [8638.9,3.956,'lobby'],[8643.56,4.069,'lobby'],[8648.22,4.307,'stop'],[8652.88,4.338,'lobby'],
   [8713.88,4.076,'viet'],[8718.52,4.124,'shutter'],[8723.16,4.206,'shutter'],[8727.8,4.214,'shutter']
  ])row(d,at,s,x,kind);
 });
 district('菁山路 · 路口與候車區',d=>{
  railing(d,at,9153.78,9176,1);
  stopSign(d,at,9175.71,1.116);
  grill(d,at,9174.392,.596);
  stopSign(d,at,10014.2,-1.104);
  railing(d,at,10067.91,10081,-1,true);
  railing(d,at,10097.12,10128,-1,true);
  for(let j=0;j<4;j++){
   if(!select(d,at,10049.09+j*1.375,.643,.356,.308))continue;
   d.piece(tar,0,.044,0,.232,.114,.231);
   d.piece(amber,0,.509,0,.107,.923,.107,'round');
   d.piece(chalk,0,.799,0,.114,.092,.114,'round');
  }
 });
 district('菁山路101巷 · 石牆與步道口',d=>{
  block(d,at,10272,-1,5,2.13,0xbdbbb3,1.35);
  for(const k of [-1,1]){
   fence(d,at,10309.5,10329,k);
   fence(d,at,10344.5,10373,k);
  }
  waiting(d,at,10385.72,-2.398);
  waiting(d,at,10608.94,2.436);
  waiting(d,at,11287.35,-2.388);
  trail(d,at);
 });
}
