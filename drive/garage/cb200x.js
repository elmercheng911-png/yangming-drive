import {handLever} from './forms.js';
import {bead,compact} from './touring26.js';
import {ShapeUtils,Vector2} from '../vendor/three.module.min.js';
// CB200X, 2023 Decent Blue Metallic. Axle centres, seat, wheels and brakes:
// https://www.harithahonda.com/assets/pdf/CB_200X_Latest_Brochure.pdf
// Styling based on the manufacturer's right profile and a front photograph:
// https://www.autocarpro.in/news/2023-honda-cb200x-launched-at-rs-147-lakh-116785
// https://images.autox.com/uploads/2021/09/honda-cb200x-review-detail-headlight-knuckle-guards-m.jpg
// Metres (+Y forward), trim depths and rider contact points estimated from photos.
import {part,box,rod,ell,torus,tube,mesh,text,PI,sin,cos,abs,hypot,tau,side,X,Y,Z,graphite,enamel,iron,cast,silver,satin,bright,ink,piping,glass,gasket,seq,plus,mix,signed,axis,bolt,pipe,grid,shell,revolve,band} from './forms.js';
const blue=[0x183872,.51,.19],shadow=[0x0d1a43,.45,.2],crest=[0x36568b,.52,.19],
 cyan=[0x10b2df,.34,.18],white=[0xf1f1eb,.26,.2],gold=[0xe6aa45,.68,.224],
 black=[0x14161a,.29,.34],carb=[0x28292c,.095,.45],panel=[0x45464b,.29,.36],
 seatMat=[0x26262a,.036,.58],stitch=[0x45464a,.014,.61],alloy=[0x818184,.68,.28],
 rotor=[0xbec1bf,.78,.27],sand=[0xc6a673,.57,.32],polish=[0xb1c0cd,.51,.134];
const WB=1.355,F=WB/2,radii=[.2929,.3139],steering=[0,.416,.79],rake=Math.atan(.466);
const grip=[.339,.233,1.069],gripAxis=[.961,-.276,-.012],seat=[0,-.279,.810],peg=[.176,-.164,.307],
 head=[0,.661,.868],tail=[0,-.842,.835],mirror=[.345,.267,1.256,.073],
 mirrorOutline=seq(60,i=>{const a=i*tau/60,u=signed(cos(a),.713),v=signed(sin(a),.785);
 return [.065*u+.005*v,.041*v+.014*u-.003*cos(2*a)];});
const normal=s=>[s,0,0];
// Design grid calibrated with rear and front wheel centres. Positive x depth in mm.
const P=(s,u,v,x=0)=>[s*x/1000,(u-625.5)*WB/583,(618-v)*WB/583];
function face(points,m){mesh(points,[points.map((_,i)=>i)],m)}
// Mould a faceted fairing from its outer perimeter and a recessed return.
function cheek(s,m,pts,t=0){
 // Project each sculpted panel into the manufacturer's side-elevation frame.
 // A fan cut across the old concave vent outlines and bridged negative space.
 const q=pts.map(p=>P(s,...p));
 const triangles=ShapeUtils.triangulateShape(pts.map(([a,b])=>new Vector2(a,-b)),[]);
 const outer=s>0?triangles:triangles.map(r=>r.slice().reverse());
 mesh(q,outer,m,true);
 if(t){
  const r=q.map(v=>plus(v,X,-s*t/1000));
  mesh(r,outer.map(f=>f.slice().reverse()),black);
  for(let i=0;i<q.length;i++){const j=(i+1)%q.length;face([q[i],q[j],r[j],r[i]],m)}
 }
}
function wheel(front){
 const y=front?F:-F,z=radii[+!front],w=front?.055:.07,l=front?.04:.052;
 part(front?'front':'rear');
 const radial=(r,a,x=0)=>[x,y+r*cos(a),z+r*sin(a)];
 const profile=[[.8,0],[.95,.15],[1,.34],[.99,.51],[.92,.65],[.82,.754],[.6,.89],[.33,.97],[0,1]];
 revolve(y,z,[...profile.map(([a,b])=>[-a,b]),...profile.slice(0,-1).reverse()].reverse()
  .map(([a,b])=>[a*w,.2159+(z-.2159)*b]),'tire',84);
 revolve(y,z,[[-l,.222],[-l-.002,.214],[-l+.003,.206],[-l*.47,.205],[-l*.32,.198],
  [l*.32,.198],[l*.47,.205],[l-.003,.206],[l+.002,.214],[l,.222]],graphite,72);
 bead(y,z,.216,l,.645);
 for(const s of side){
  torus([s*w*.997,y,z],.245,.0016,gasket,'x',68,5);
  torus([s*(l+.001),y,z],.219,.0021,alloy,'x',68,6);
  for(let i=0;i<38;i++){
   const a=tau*(i+.25*s)/38;
   tube([[0,0,1],[.32,.013,.97],[.6,.051,.89],[.82,.085,.754],[.92,.087,.65]]
    .map(([u,t,r])=>radial(.216+(z-.216)*r,a+t,s*u*w)),.0026,ink,5);
   tube([radial(z-.0015,a+.019,s*w*.13),radial(z-.001,a+.093,s*w*.11),radial(z-.002,a+.132,s*w*.21)],.0017,ink,5);
  }
 }
 axis([0,y,z],X,.049,2*l,cast,32);axis([0,y,z],X,.031,2*l+.058,graphite,28);
 for(let j=0;j<5;j++){
  const a=tau*j/5;
  for(const t of side){
   const q=[[.035,.19],[.08,.18],[.188,.28],[.206,.34],[.206,.183],[.19,.212],[.08,.036],[.035,.027]];
   const pts=side.flatMap(s=>q.map(([r,b])=>radial(r,a+t*b,s*(.018-.04*r))));
   mesh(pts,[[0,1,6,7],[1,2,5,6],[2,3,4,5],[8,9,14,15],[9,10,13,14],[10,11,12,13],...seq(8,i=>[i,(i+1)%8,(i+1)%8+8,i+8])],cast);
   rod(radial(.055,a+t*.193,.016),radial(.196,a+t*.27,.011),.0026,graphite,6);
   // Tapered milled edge on each Y-spoke with a thicker cast root.
   for(const k of side){
    grid(9,1,(u,v)=>radial(.05+.149*u,a+t*(.137+.133*u+.025*v),k*(.018-.04*(.05+.149*u)+.0006)),graphite,t*k<0,false);
    rod(radial(.045,a+t*.103,k*.012),radial(.075,a+t*.122,k*.013),.005,iron,7,.002);
   }
  }
 }
 // Wave-edged drilled rotor and the front ABS encoder.
 const x=front?.061:.079,R=front?.138:.110;
 band(x,y,z,R-.029,R-.004,.004,rotor,72);
 band(x,y,z,.032,.051,.006,alloy,48);
 for(let i=0;i<6;i++){
  const a=tau*i/6;
  rod(radial(.042,a,x),radial(R-.022,a+.31,x),.008,alloy,6,.012);
  bolt(radial(.043,a,x+.004),X,.0046);
  for(let j=0;j<2;j++){
   const b=a+j*tau/12;
   face([radial(R-.005,b,x+.002),radial(R,b+.056,x+.002),radial(R,b+.277,x+.002),radial(R-.005,b+.35,x+.002)],rotor);
   for(let k=0;k<4;k++)axis(radial(R-.012-.009*(k%2),b+.131*k,x),X,.0032,.005,ink,7);
  }
 }
 if(front){
  band(.07,y,z,.018,.034,.002,cast,42);
  for(let i=0;i<38;i++)rod(radial(.023,i*tau/38,.071),radial(.033,i*tau/38,.071),.00146,silver,4);
 }else{
  band(-.087,y,z,.079,.095,.007,alloy);
  for(let i=0;i<6;i++){
   const a=tau*i/6;rod(radial(.025,a,-.087),radial(.086,a+.25,-.087),.012,graphite,6);
   bolt(radial(.037,a,-.095),normal(-1));
  }
  for(let i=0;i<40;i++)axis(radial(.096,tau*i/40,-.087),X,.005,.013,graphite,5);
 }
}
function caliper(p,angle){
 box(p,[.047,.042,.09],sand,[angle,0,0],.009);
 for(const s of side){
  const c=plus(p,[0,-sin(angle),cos(angle)],s*.019);
  axis(c,X,.024,.053,sand,16);bolt(plus(c,X,.027),X,.005);
 }
}
function chassis(){
 for(const s of side){
  const p=(...args)=>P(s,...args);
  const rail=[p(571,460,93),p(565,390,112),p(634,294,94),p(747,280,46)];
  tube(rail,.025,enamel,12);
  tube([p(576,415,86),p(464,337,92),p(294,266,86)],.017,cast,10);
  rod(p(507,366,88),p(448,447,109),.0095,graphite);
  rod(p(448,447,109),p(421,427,132),.009,graphite,8);
  axis(p(421,427,132),X,.014,.025,cast,10);
  rod(p(526,394,88),p(448,447,109),.0095,graphite);
  cheek(s,enamel,[[316,482,107],[445,469,113],[545,439,94],[576,450,93],[558,473,93],[341,505,107],[316,503,107]],29);
  cheek(s,cast,[[410,469,117],[507,439,115],[572,425,112],[575,456,114],[533,452,115]],20);
  for(const [u,v,x] of [[335,490,120],[442,445,121],[575,462,123]]){axis(p(u,v,x),X,.019,.013,cast,20);bolt(p(u,v,x+7),normal(s),.01)}
  // Triangular mounts, folding rear sets and boot stops.
  for(const [a,b] of [[[575,462],[555,487]],[[555,487],[573,509]],[[573,509],[575,462]]])
   rod(p(...a,134),p(...b,140),.010,alloy,7);
  cheek(s,alloy,[[505,447,135],[544,458,139],[558,485,143],[529,478,141]],5);
  for(const [u,v,x] of [[555,486,147],[421,427,140]]){
   rod(p(u,v,x-19),p(u,v,x+59),.012,satin,10);
   for(let j=0;j<11;j++)rod(p(u,v,x+j*5),p(u,v,x+j*5+3),.014,u===555?'rubber':bright,8);
  }
  rod(p(563,502,149),p(608,494,157),.006,graphite);
  rod(p(606,494,154),p(606,494,191),.013,'rubber');
  // Rear tyre hugger and tubular stays.
  tube([p(442,446,108),p(389,365,105),p(352,350,99),p(272,363,95),p(221,402,89),p(233,424,87)],.007,black,8);
  tube([p(448,447,106),p(414,355,108),p(363,325,95),p(294,337,92),p(257,368,88)],.0055,cast,8);
 }
 axis([0,-F,radii[1]],X,.013,.259,satin,12);
 caliper([.088,-.631,.39],-.56);
 pipe([[.106,-.62,.405],[.112,-.524,.446],[.116,-.374,.407],[.13,-.184,.414]],.004,gasket);
 for(const s of side){
  const a=[-.087,-F,.314+s*.096],b=[-.087,-.039,.355+s*.046];
  rod(a,b,.009,iron,6);
  for(let i=0;i<42;i++)axis(mix(a,b,i/42),X,.004,.016,alloy,5);
 }
 box([-.086,-.301,.431],[.038,.555,.021],black,[-.039,0,0],.005);
 // Monoshock between the swingarm rocker and subframe.
 const a=[0,-.225,.367],b=[0,-.354,.651];
 rod(a,b,.027,iron);rod(mix(a,b,.15),mix(a,b,.88),.019,bright);
 tube(seq(99,i=>{const ang=tau*i/12;return plus(mix(a,b,.22+.69*i/98),[cos(ang),sin(ang)*.91,sin(ang)*.413],.044)}),.007,0xb82322,8);
 grid(18,7,(u,v)=>[(v-.5)*.176,-F+.346*cos(.79+u*1.5),.314+.346*sin(.79+u*1.5)-.018*(2*v-1)**4],carb,false,false);
}

function engine(){
 // Air-cooled single. Tilt the head towards the front of the diamond frame.
 const tilt=.235,A=[0,sin(tilt),cos(tilt)],o=[0,.115,.404],at=t=>plus(o,A,t);
 shell([[-.085,.066,.064,.356],[-.048,.094,.103,.363],[.063,.111,.112,.355],[.153,.099,.096,.347],[.206,.077,.053,.343]],cast,.62,24,2);
 box(at(.092),[.133,.151,.208],iron,[-tilt,0,0],.018);
 for(let j=0;j<12;j++){
  const p=at(.009+.0147*j),w=j<6?.156:.183;
  box(p,[w,.168,.0081],cast,[-tilt,0,0],.0032);
  for(const s of side)box(plus(p,X,s*w/2),[.002,.133,.0027],j%3===1?silver:alloy,[-tilt,0,0]);
 }
 box(at(.204),[.172,.163,.052],enamel,[-tilt,0,0],.016);
 box(at(.224),[.152,.158,.027],cast,[-tilt,0,0],.009);
 for(const s of side){
  const p=(...v)=>P(s,...v),out=normal(s);
  for(const [u,v,r] of [[634,454,.067],[668,465,.045],[677,434,.021]]){
   const c=p(u,v,106);
   axis(c,X,r,.033,cast,32);
   axis(plus(c,out,.019),X,r*.865,.009,panel,32);
   torus(plus(c,out,.022),r*.788,.0018,iron);
   if(r>.04)for(let i=0;i<7;i++){
    const a=tau*i/7,q=plus(c,[0,sin(a),cos(a)],r*.98);
    axis(q,X,.008,.03,iron,8);bolt(plus(q,out,.016),out,.004);
   }
  }
  for(const t of side){
   const q=[s*.067,t*.056,0];
   rod(plus(at(0),q),plus(at(.185),q),.007,graphite,10);
   bolt(plus(at(.237),q),A,.006);
  }
  // Cast angular belly pan with recessed cooling slots.
  cheek(s,carb,[[625,487,107],[687,492,120],[736,459,105],[759,471,91],[732,511,97],[697,534,93],[639,514,105]],97);
  cheek(s,panel,[[637,492,110],[685,494,122],[721,514,110],[699,532,96],[642,511,110]],4);
  cheek(s,graphite,[[693,491,122],[734,460,107],[749,466,103],[722,511,110]],5);
  bolt(p(643,498,113),out);
 }
 for(let j=0;j<4;j++)box([0,.261+j*.0081,.256+j*.0118],[.13,.012,.008],ink,[.94,0,0]);
 for(const side of [-1,1]){
  const f=(x,y,z)=>[side*x,y,z];
  // Curled edges of the belly pan and its sloping front inlet.
  const rim=[f(.119,.144,.322),f(.105,.243,.353),f(.088,.303,.329),f(.087,.248,.257),f(.085,.185,.207),f(.089,.071,.212)];
  tube(rim,.0043,graphite,7);
  for(let k=0;k<3;k++){
   const p=f(.104+.002*k,.139+.027*k,.296+.009*k);
   rod(p,plus(p,[0,.039,-.032]),.007,gasket,7);
  }
 }
 rod([.091,.138,.538],[.105,.157,.601],.009,0xcc1f25);
 pipe([[.104,.153,.58],[.096,.168,.63],[.072,.157,.67],[.06,.073,.681],[.072,.026,.558]],.005,gasket);
 pipe([[.108,.128,.346],[.134,.157,.368],[.127,.169,.407],[.107,.151,.433],[.089,.18,.484]],.004,satin);
 pipe([[0,.105,.543],[0,.004,.567],[0,-.036,.607],[0,-.098,.62]],.031,black,14);
 axis([0,.044,.556],Y,.039,.062,alloy);
 box([0,-.099,.612],[.138,.112,.097],enamel,0,.009);
}
function exhaust(){
 // Low tucked collector, then the upswept right-hand silencer and folded shield.
 pipe([[0,.238,.516],[0,.276,.498],[.011,.303,.467],[.017,.297,.406],[.016,.236,.313],[.018,.137,.248],[.028,.003,.216], [.062,-.145,.21],[.141,-.279,.215],[.173,-.37,.245]],.024,iron,16);
 rod([.027,.063,.215],[.056,-.133,.215],.046,cast,22);
 axis([0,.247,.514],Y,.035,.012,satin,16);
 shell([[-.611,.041,.068,.388,.195],[-.578,.048,.084,.365,.197],
  [-.512,.049,.089,.323,.199],[-.405,.044,.071,.274,.187],[-.296,.032,.043,.224,.162],
  [-.267,.025,.026,.217,.143]],black,.56,24,2);
 cheek(1,cast,[[364,481,229],[403,449,231],[476,495,229],[522,539,198],[412,519,237]],22);
 cheek(1,panel,[[404,448,235],[466,481,241],[521,537,202],[444,505,248]],8);
 cheek(1,graphite,[[470,487,240],[509,511,227],[518,533,207],[484,515,232]],3);
 cheek(1,ink,[[479,493,240],[502,512,229],[505,517,223],[484,507,235]]);
 bolt(P(1,461,498,243),X);
 cheek(1,enamel,[[350,469,222],[376,427,232],[405,446,238],[369,491,232]],71);
 const D=[.065,-.925,.374],p=[.196,-.613,.412];
 axis(p,D,.045,.045,black,8);axis(plus(p,D,.022),D,.031,.009,graphite,12);
 axis(plus(p,D,.028),D,.023,.006,alloy,20);axis(plus(p,D,.032),D,.018,.004,ink,20);
 torus(plus(p,D,.033),.021,.0027,silver,D,26,6);
 // Fold the shield over the short upturned black collector and inset the
 // two recessed fixings. Face corners stay outside the alloy stub.
 const lip=[[.233,-.574,.43],[.244,-.538,.401],[.254,-.441,.346],[.242,-.345,.264],[.211,-.304,.221]];
 const hem=[[.243,-.572,.344],[.253,-.531,.325],[.255,-.45,.275],[.231,-.339,.221],[.207,-.304,.208]];
 for(let j=1;j<lip.length;j++){
  grid(4,4,(a,b)=>{
   const v=mix(mix(lip[j-1],lip[j],a),mix(hem[j-1],hem[j],a),b);
   return plus(v,X,.009*sin(PI*b));
  },j===1?graphite:panel,true,false);
 }
 tube(lip,.0031,alloy,6);tube(hem,.0027,black,6);
 for(const i of [1,3]){
  const c=plus(mix(lip[i],hem[i],.54),X,.0092);
  axis(c,X,.012,.005,gasket,12);bolt(plus(c,X,.004),X,.005);
 }
}
function saddle(){
 // Narrow nose, broad rider pocket and the separate rising passenger pad.
 shell([[-.839,.052,.024,.849],[-.757,.098,.048,.823],[-.593,.114,.074,.753],[-.472,.139,.102,.706],
  [-.292,.127,.122,.606],[-.167,.115,.126,.575],[-.073,.11,.129,.612],[.028,.076,.087,.671]],black,.65,24,3);
 const frontPad=shell([[-.50,.089,.025,.808],[-.458,.137,.05,.777],[-.393,.15,.049,.762],[-.275,.14,.043,.767],
  [-.19,.119,.048,.77],[-.139,.102,.047,.782],[-.1,.093,.032,.791],[-.071,.063,.013,.771]],seatMat,.55,32,3);
 const pillion=shell([[-.792,.068,.013,.912],[-.739,.094,.023,.894],[-.617,.135,.036,.869],[-.536,.14,.047,.853],
  [-.478,.127,.051,.833],[-.44,.104,.023,.806]],seatMat,.49,30,4);
 for(const s of side){
  const p=(...v)=>P(s,...v);
  for(const [seatFn,k] of [[frontPad,7],[pillion,5]]){
   const hem=(i,t,d)=>seatFn(i,s>0?t:PI-t,d);
   tube(seq(k*4+1,i=>hem(i/4,.55,.0006)),.0016,stitch,6);
   tube(seq(k*4+1,i=>hem(i/4,.05,.0007)),.0021,ink,6);
   if(!compact())for(let j=0;j<k*5;j++)rod(hem(j/5,.68,.001),hem((j+.55)/5,.68,.001),.00065,alloy,4);
  }
  // Layered blue tail under the separate raised grab rails.
  cheek(s,shadow,[[255,235,68],[358,258,125],[429,273,145],[489,357,117],[412,333,125],[335,293,109]],55);
  cheek(s,blue,[[315,252,111],[426,273,144],[478,341,128],[413,322,145]],12);
  cheek(s,crest,[[364,267,138],[426,275,148],[454,310,144],[418,282,146]]);
  cheek(s,carb,[[263,239,98],[361,265,149],[409,315,145],[323,284,120]],22);
  cheek(s,graphite,[[248,224,104],[282,228,127],[343,246,158],[373,265,159],[328,253,149],[262,237,109]],25);
  cheek(s,alloy,[[249,224,105],[280,226,129],[335,241,160],[373,264,161],[331,250,163],[267,235,121]],13);
  rod(p(357,257,150),p(370,272,119),.014,graphite);
  // Knee panels and a chamfered airbox cover. The inset is textured with ribs.
  cheek(s,carb,[[441,306,129],[558,325,134],[678,294,134],[648,382,121],[598,389,121],[573,463,105],[547,419,112]],45);
  cheek(s,panel,[[442,310,139],[561,334,141],[626,336,149],[574,363,149],[551,416,129],[536,414,128]],13);
  cheek(s,graphite,[[552,415,131],[575,364,150],[624,336,149],[674,348,139],[645,379,126],[605,382,134],[578,426,121],[574,460,118]],8);
  cheek(s,cast,[[575,361,154],[624,338,155],[671,349,146],[647,375,137],[612,367,151],[598,382,139]],8);
  cheek(s,ink,[[487,341,148],[539,361,149],[538,399,139],[480,348,147]],7);
  cheek(s,carb,[[488,344,149],[534,365,150],[535,393,141],[488,350,148]]);
  cheek(s,silver,[[472,319,146],[562,348,153],[582,357,155],[569,362,155]]);
  cheek(s,blue,[[547,347,155],[581,357,156],[570,363,155]]);
  cheek(s,cyan,[[549,352,156],[572,350,156],[563,357,156],[569,362,156],[561,360,156]]);
 }
}
function rear(){
 // Split X lens, fluted prismatic surfaces, clear rear indicators.
 shell([[-.881,.048,.016,.886],[-.858,.08,.034,.869],[-.821,.096,.043,.851],[-.768,.113,.04,.836]],black,.59,24,2);
 for(const s of side){
  const back=(x,z,d=0)=>[s*x,-.894+.59*(.887-z)+.109*x-d,z];
  face([back(0,.868),back(.051,.878),back(.077,.861),back(.052,.85),back(0,.839)],'tail');
  face([back(0,.845),back(.047,.851),back(.069,.821),back(.034,.824),back(0,.836)],'brake');
  for(let j=1;j<15;j++){
   const x=j*.0045;
   rod(back(x,.845+abs(x)*.173,.001),back(x,.869+.151*x-.6*Math.max(0,x-.047),.001),.00093,'brake',5);
  }
  tube([back(0,.84,.002),back(.049,.863,.002),back(.064,.862,.002)],.003,'brake');
  tube([back(0,.844,.002),back(.035,.83,.002),back(.058,.829,.002)],.003,'tail');
  // Edged red X-shaped outer lens and its black inner return.
  const arc=[[0,.872],[.053,.882],[.082,.861],[.057,.846],[.073,.821],[.034,.819],[0,.832]];
  const outline=arc.map(([x,z])=>back(x,z,.003));
  tube(outline,.0035,[0x6a1018,.34,.15],6);
  for(let j=1;j<outline.length;j++){
   const a=outline[j-1],b=outline[j];
   face([a,b,plus(b,Y,.024),plus(a,Y,.024)],[0x52161a,.18,.23]);
  }
  rod([s*.042,-.795,.769],[s*.057,-.885,.723],.014,cast,8);
  rod([s*.041,-.945,.707],[s*.107,-.938,.715],.011,black,8);
  box([s*.126,-.946,.717],[.063,.032,.022],cast,[0,-s*.09,0],.007);
  box([s*.127,-.963,.717],[.056,.006,.016],polish,[0,-s*.09,0],.003);
  for(let j=0;j<5;j++)axis([s*(.11+j*.008),-.967,.716+j*.00075],Y,.0026,.003,'amber',7);
 }
 shell([[-.975,.059,.008,.739],[-.936,.062,.022,.747],[-.87,.057,.023,.757],[-.726,.05,.025,.791]],carb,.6,20,2);
 box([0,-.968,.723],[.046,.014,.009],'reverse',0,.004);
 box([0,-.99046,.615],[.141,.019,.302],black,[-.455,0,0],.007);
 box([0,-.965,.688],[.077,.021,.026],0xa3131c,[-.455,0,0],.004);
 box([0,-.993,.641],[.205,.012,.095],enamel,[-.455,0,0],.003);
 box([0,-1.0002,.6445],[.195,.002,.085],[0xd7d9ce,.31,.31],[-.455,0,0]);
 for(const s of side)bolt([s*.08,-.984,.674],[0,-.89,.45],.004);
}

function tank(){
 const shape=shell([[-.155,.06,.032,.787],[-.128,.093,.069,.786],[-.046,.129,.109,.808],
  [.056,.159,.134,.855],[.127,.173,.138,.863],[.206,.17,.126,.863],[.268,.148,.109,.858],
  [.328,.103,.084,.843],[.367,.062,.05,.843]],blue,.75,40,4);
 // Matte spine wraps over the fuel tank, terminating below the flush fuel cap.
 grid(12,36,(u,v)=>shape(.46+v*7.3,PI/2+(.43-u*.86)*(.76+.24*sin(PI*v)),.003),black,false,false);
 for(const s of side){
  const ridge=(v,t,o)=>shape(.46+v*7.3,PI/2+s*(.43+t)*(.76+.24*sin(PI*v)),o);
  grid(3,35,(a,b)=>ridge(b,.083*a,.001+.0025*cos(a*PI*.5)),shadow,s>0,false);
  tube(seq(37,i=>ridge(i/36,.079,.002)),.0017,crest,6);
 }
 const cap=[0,.143,1.007],D=[0,.062,.998];
 axis(cap,D,.062,.014,graphite,36);axis(plus(cap,D,.008),D,.0575,.006,silver,36);
 axis(plus(cap,D,.011),D,.042,.005,iron,36);axis(plus(cap,D,.014),D,.036,.003,satin,32);
 box(plus(cap,D,.016),[.038,.059,.005],alloy,[-.062,0,0],.002);
 box(plus(cap,D,.019),[.016,.004,.003],ink);
 for(let j=0;j<7;j++){
  const a=tau*j/7;
  bolt(plus(plus(cap,D,.012),[cos(a),sin(a),-.062*sin(a)],.049),D,.0032);
 }
 for(const s of side){
  const q=(m,a,t)=>cheek(s,m,a,t),p=(...v)=>P(s,...v);
  // Deep knee scallop and raised edge at the tank/side cover junction.
  q(carb,[[557,268,103],[607,247,154],[685,273,193],[750,301,195],[728,328,166],[671,318,145],[644,347,141],[589,326,129]],43);
  q(black,[[568,269,109],[611,255,163],[697,280,196],[617,314,153],[614,292,148]],10);
  q(panel,[[592,324,141],[698,283,201],[733,301,201],[728,319,180],[671,315,160],[652,346,151]],8);
  bolt(p(726,306,205),normal(s),.005);
  // The shoulder ridge becomes a forward-pointing shroud, with no painted logos.
  q(blue,[[562,267,111],[594,237,139],[641,212,181],[712,216,198],[751,304,206],[611,256,163]],43);
  q(shadow,[[579,262,136],[627,226,184],[658,222,198],[711,268,204],[694,276,201],[607,256,163]],5);
  q(crest,[[627,214,171],[657,199,145],[709,205,159],[748,218,194],[645,214,184]],18);
  q(blue,[[633,212,175],[657,195,126],[696,196,133],[753,213,180],[732,214,183],[656,204,157]],52);
  q(black,[[654,215,193],[737,217,205],[897,274,176],[885,284,166],[735,246,221],[759,307,208],[739,300,207]],29);
  q(blue,[[714,210,193],[804,232,180],[899,272,157],[859,275,192],[742,238,222]],26);
  // Metallic sky-blue and pearl chevrons around the vent. Their offsets follow
  // the underlying folded panels, leaving the large sloping field logo-free.
  q(cyan,[[656,222,202],[680,222,209],[746,301,210],[705,269,206]],8);
  q(white,[[683,222,213],[718,223,222],[739,231,228],[709,240,227],[746,300,213]],4);
  q(white,[[718,223,227],[778,238,225],[772,244,227],[726,235,230]]);
  q(silver,[[735,241,229],[871,273,192],[824,265,210]],5);
  q(blue,[[718,218,218],[789,239,223],[873,264,204],[860,273,190],[736,242,222]],22);
  q(white,[[787,241,227],[865,264,207],[859,267,210],[787,248,226]]);
  q(shadow,[[806,246,222],[830,253,217],[828,254,217],[804,247,223]]);
  pipe([p(645,214,186),p(710,216,206),p(824,249,211),p(892,273,178)],.0022,shadow);
  // Charcoal lower scoops, folded inlet lip and vent slots.
  q(black,[[729,261,204],[805,251,201],[877,280,188],[766,293,195]],58);
  q(black,[[723,240,213],[858,269,188],[873,285,155],[827,315,176],[771,409,148],[735,394,154],[741,289,197]],21);
  q(graphite,[[731,249,227],[795,263,242],[814,302,242],[768,405,162],[742,393,167],[754,287,225]],28);
  q(panel,[[732,248,228],[836,270,237],[850,288,242],[801,282,246],[755,277,234]],19);
  q(black,[[790,273,248],[818,275,247],[836,298,241],[807,301,244]],11);
  q(ink,[[797,277,251],[816,278,250],[825,292,246],[808,297,247]]);
  for(let j=0;j<3;j++)rod(p(801+3*j,281+5*j,252),p(817+2*j,281+5*j,251),.0012,iron,5);
  q(alloy,[[807,301,246],[850,286,243],[865,286,206],[821,306,212]],5);
  q(carb,[[807,303,245],[864,287,210],[825,318,197],[767,407,162]],12);
  q(black,[[744,280,223],[754,289,226],[741,394,167],[735,393,155]],10);
  tube([p(750,279,227),p(760,289,226),p(745,393,170)],.0016,alloy,5);
  rod(p(799,302,191),p(734,301,86),.009,cast);
  rod(p(769,391,154),p(738,355,85),.008,iron);
  // Sculpt the tank-to-beak transition around its lateral air scoop.
  const lead=[p(716,217,208),p(751,223,216),p(792,236,219),p(834,251,211),p(876,266,195),p(899,274,162)];
  const lip=[p(722,224,219),p(749,231,227),p(789,244,227),p(826,256,215),p(866,269,201),p(897,275,167)];
  for(let k=1;k<lead.length;k++)grid(4,5,(u,v)=>{
   const top=mix(lead[k-1],lead[k],u),base=mix(lip[k-1],lip[k],u);
   return plus(mix(top,base,v),normal(s),.0028*sin(PI*v));
  },blue,s<0,false);
  tube(lead,.0021,crest,6);
  tube(lip,.0016,cyan,6);
  const slot=[p(757,283,232),p(773,286,239),p(781,315,235),p(764,377,191),p(749,388,177),p(751,345,198)];
  face(slot,gasket);tube(slot,.0026,cast,6,true);
  for(let i=0;i<5;i++){
   const a=mix(slot[1],slot[3],.13+i*.156),b=mix(slot[0],slot[4],.13+i*.156);
   rod(plus(a,X,.003*s),plus(b,X,.003*s),.0026,graphite,6);
  }
 }
}
function fairing(){
 // The front cowl and short nose stay fixed on the frame, independent of steering.
 shell([[.392,.074,.035,.883],[.45,.13,.079,.883],[.519,.154,.109,.889],
  [.569,.144,.114,.888],[.585,.125,.099,.882],[.615,.098,.072,.858],[.652,.059,.025,.822]],carb,.58,28,2);
 shell([[.459,.104,.018,.806],[.558,.158,.033,.806],[.641,.123,.027,.794],[.681,.077,.021,.788],[.698,.039,.009,.784]],black,.54,24,2);
 for(const s of side){
  const q=(m,a,t)=>cheek(s,m,a,t),p=(...v)=>P(s,...v);
  q(black,[[725,213,134],[798,198,157],[835,159,136],[896,196,81],[919,269,73],[810,234,159]],53);
  q(blue,[[744,212,183],[799,204,165],[821,187,158],[853,226,147],[904,260,83],[893,266,85],[813,231,172]],15);
  q(crest,[[814,200,166],[822,187,163],[858,227,150],[899,259,91],[841,222,157]]);
  q(cyan,[[817,194,169],[827,198,168],[851,222,159],[899,258,92],[843,221,160]]);
  q(white,[[823,191,168],[834,199,166],[857,225,157],[833,202,168]]);
  q(ink,[[812,232,179],[890,259,92],[906,271,70],[860,253,138]]);
  q(blue,[[807,239,180],[873,266,150],[903,273,88],[872,275,165]]);
  // Side returns to the central LED aperture.
  face([[s*.16,.507,.923],[s*.121,.591,.917],[s*.081,.651,.813],[s*.159,.55,.865]],blue);
  face([[s*.161,.514,.922],[s*.165,.531,.902],[s*.091,.656,.816],[s*.11,.606,.867]],cyan);
  face([[s*.136,.535,.96],[s*.099,.604,.957],[s*.071,.657,.814],[s*.119,.594,.89]],black);
  // Windshield mounting pads and visible fasteners.
  const mounts=[[.043,.607,.999],[.063,.553,1.075]];
  rod([s*.06,.473,.976],[s*.061,.551,1.087],.009,cast);
  rod([s*.064,.49,1.047],[s*.043,.599,.998],.008,cast);
  tube(mounts.map(([x,y,z])=>[s*x,y-.013,z]),.013,black);
  for(const [x,y,z] of mounts){
   const n=[s*.22,.86,.45],a=[s*x,y,z];
   axis(a,n,.012,.024,black);bolt(plus(a,n,.013),n,.0055);
  }
 }
 // Split butterfly headlamp. Rim, upper and lower reflector facets and LED strip.
 for(const s of side){
  const L=(x,z,d=0)=>[s*x/1000,.673-(z-864)*.000463-.0000018*x*x+d,z/1000];
  const lens=(m,points,d)=>face(points.map(p=>L(...p,d)),m);
  for(const [a,b] of [[[0,919],[87,956]],[[87,956],[108,936]],[[108,936],[85,884]],[[85,884],[70,859]],[[70,859],[55,805]],[[55,805],[0,792]]])face([L(...a),L(...b),L(...b,-.072),L(...a,-.072)],black);
  lens(ink,[[0,919],[87,956],[108,936],[85,884],[70,859],[55,805],[0,792]],.001);
  lens(polish,[[0,908],[83,945],[96,936],[74,892],[45,871],[0,865]],.005);
  lens('head',[[0,903],[77,935],[64,888],[39,873],[0,870]],.012);
  lens(glass,[[0,860],[82,869],[55,805],[0,797]],.006);
  lens('head',[[0,860],[68,863],[49,817],[0,805]],.01);
  for(let j=0;j<6;j++){
   const x=7+j*11;
   rod(L(x,871+j*2,.015),L(x+7,902+j*5,.015),.0016,polish,6);
   if(j<5)rod(L(x,811+j*2,.014),L(x+2,858,.014),.0013,silver,5);
  }
  tube([L(0,866,.016),L(38,869,.016),L(59,875,.016)],.0045,'head',8);
  tube([L(0,805,.014),L(46,817,.014),L(67,862,.014)],.0027,rotor);
  const bezel=[[0,918],[86,956],[108,934],[86,884],[73,858],[53,808],[0,795]].map(p=>L(...p,.012));
  tube(bezel,.0052,black,7);
  tube(bezel.map(p=>plus(p,Y,.004)),.0018,silver,6);
  // Separate eyebrow above the wide upper bank, with a recessed light guide.
  tube([L(1,907,.018),L(38,922,.018),L(82,943,.018),L(96,935,.018)],.0034,'head',7);
  rod(L(3,864,.014),L(76,874,.014),.0025,cast);
  rod([s*.054,.598,.765],[s*.068,.716,.754],.008,cast);
 }
 box([0,.718,.748],[.226,.008,.046],enamel,[-.22,0,0],.003);
 for(const s of side)bolt([s*.079,.724,.758],Y,.0035);
 // Fixed LCD binnacle. The display itself is rendered by the cockpit module.
 const d=[0,.476,1.083],n=[0,-.765,.644],rot=[Math.atan2(.765,.644),0,0];
 box(plus(d,n,-.026),[.202,.115,.041],black,rot,.015);
 box(plus(d,n,-.008),[.185,.096,.011],graphite,rot,.005);
 box(plus(d,n,-.003),[.167,.083,.004],ink,rot,.002);
 for(const s of side){
  rod([s*.065,.492,1.055],[s*.064,.531,.957],.015,black);
  for(let j=0;j<2;j++)axis([s*.092,.479+.012*j,1.087+.014*j],n,.0045,.008,gasket,10);
 }
}

function fork(){
 part('fork');
 const y=F,z=radii[0];
 axis([0,y,z],X,.015,.239,alloy,18);
 for(const s of side){
  const p=(...a)=>P(s,...a),D=[0,-sin(rake),cos(rake)],a=[s*.094,y,z],from=t=>plus(a,D,t);
  rod(a,from(.253),.018,bright,20);
  for(const t of [.218,.231,.25,.302]){
   torus(from(t),t<.231?.022:.028,.00195,t<.24?gasket:sand,D,26,5);
  }
  pipe([p(919,451,111),p(912,421,116),p(894,389,110),p(883,375,98)],.0032,graphite,7);
  rod(a,from(.104),.031,cast,14,.026);
  axis(a,X,.036,.046,black,16);bolt(plus(a,X,s*.024),normal(s),.014);
  rod(from(.234),from(.727),.027,gold,24,.024);
  for(const [t,r,m] of [[.223,.028,black],[.24,.029,gold],[.259,.028,gold],[.277,.029,gold],[.303,.028,gold],[.714,.026,cast],[.73,.022,alloy]])
   axis(from(t),D,r,.009,m,20);
  axis(from(.742),D,.012,.011,bright,8);
  for(const t of [.541,.703]){
   const c=from(t);
   axis(c,D,.035,.039,cast,16);
   rod(c,[0,c[1]-.039,c[2]-.017],.022,graphite,10);
   bolt(plus(c,X,s*.035),normal(s));
  }
  box(plus(from(.187),X,.025*s),[.013,.025,.069],iron,[rake,0,0],.004);
  box(plus(from(.187),X,.032*s),[.006,.021,.061],'amber',[rake,0,0],.002);
  // Blades protecting the stanchions, backed by the curved mudguard.
  cheek(s,black,[[878,376,116],[913,389,111],[930,466,111],[915,477,110],[905,454,115]],19);
  cheek(s,cast,[[879,374,117],[908,387,115],[922,450,115],[899,411,119]],8);
  cheek(s,blue,[[874,371,89],[894,352,52],[930,357,70],[978,386,46],[952,384,66],[921,393,79],[905,378,89]],25);
  for(const [u,v] of [[898,400],[920,451]])bolt(p(u,v,118),normal(s),.0047);
  rod(from(.131),p(915,450,106),.006,iron);
 }
 const arc=(a,t,r=.334)=>[t*.075,F+(r-.02*t*t)*cos(a),z+(r-.02*t*t)*sin(a)];
 grid(32,14,(u,v)=>arc(.755+2.364*u,2*v-1,.325),black,false,false);
 grid(20,14,(u,v)=>arc(.79+1.017*u+.11*abs(2*v-1),2*v-1,.327),blue,false,false);
 for(const s of side)tube(seq(21,i=>arc(.90+1.017*i/20,s,.327)),.003,shadow,6);
 caliper([.08,.565,.321],-.21);
 rod([.08,.565,.328],[.098,.663,.342],.014,cast,8);
 pipe([[.087,.556,.348],[.091,.547,.438],[.086,.528,.544],[.065,.454,.688],
  [.067,.436,.805],[.052,.399,.923],[.093,.367,.982],[.201,.31,1.089]],.0055,gasket);
 rod([0,.43,.752],[0,.334,.963],.035,iron,16);
 axis([0,.346,.965],X,.022,.188,black,18);
}
function mirrors(s){
 const [x,y,z]=mirror,o=[x*s,y,z],a=[s*.196,.285,1.103];
 axis(a,Z,.009,.038,graphite);
 axis(plus(a,Z,.017),Z,.012,.03,black,8);
 pipe([plus(a,Z,.027),[s*.198,.287,1.153],[s*.215,.287,1.176],[s*.311,.296,1.236],[s*.353,.297,1.259]],.0058,black,10);
 const oval=(j,k)=>plus(o,[s*mirrorOutline[j][0]*k,0,mirrorOutline[j][1]*k]);
 const rings=[[1,.001],[1.097,.001],[1.126,.008],[1.087,.024],[.786,.039],[.072,.046]];
 grid(60,rings.length-1,(u,v,i,j)=>plus(oval(i,rings[j][0]),Y,rings[j][1]),black);
 tube(seq(60,i=>oval(i,1.033)),.0027,graphite,6,true);
 const a1=plus(o,[-.053*s,.035,-.01]),b1=plus(o,[.046*s,.041,.019]);
 rod(a1,b1,.012,cast,8,.007);
 bolt(a1,Y,.004);
}
function controls(){
 axis([0,.318,1.012],X,.012,.19,alloy,16);
 for(const s of side){
  const b=[.04*s,.318,1.012];
  rod([.041*s,.337,.952],b,.017,cast);
  box(b,[.028,.054,.034],cast,[-.26,0,0],.004);
  for(const t of side)bolt(plus(b,[0,.02*t,.018-.005*t]),Z,.0058);
  const g=[s*grip[0],grip[1],grip[2]],D=[s*gripAxis[0],gripAxis[1],gripAxis[2]],at=u=>plus(g,D,u),rot=-s*.279;
  pipe([[s*.072,.318,1.012],[s*.103,.313,1.018],[s*.15,.29,1.062],[s*.174,.282,1.071],at(-.072)],.0118,alloy,16);
  rod(at(-.145),at(-.05),.0115,graphite);
  if(s>0)part('twist');
  rod(at(-.064),at(.053),.0167,'rubber',18);
  for(let i=0;i<23;i++)rod(at(-.055+i*.0045),at(-.053+i*.0045),.0173,carb,14);
  for(const t of [-.061,.052])axis(at(t),D,.019,.005,black,18);
  part('fork');
  rod(at(.054),at(.077),.0178,graphite,16);
  bolt(at(.077),D,.005);
  box(at(-.087),[.046,.057,.062],black,rot,.008);
  box(plus(at(-.087),[0,-.013,.029]),[.028,.023,.018],s>0?0xd02a16:cast,rot,.003);
  box(plus(at(-.087),[0,-.028,-.011]),[.025,.017,.013],graphite,rot,.003);
  const anchor=[s*.213,.3,1.071],tip=[s*.39,.27,1.049];
  box(anchor,[.058,.054,.029],black,rot,.004);bolt(plus(anchor,Z,.017),Z,.005);
  handLever(s,[anchor,[s*.25,.321,1.066],[s*.292,.311,1.061],tip],.0064,cast,9);
  ell(tip,[.011,.011,.011],cast,10,6);
  part('fork');
  if(s>0){
   box([.201,.303,1.103],[.066,.043,.042],black,rot,.005);
   box([.201,.303,1.126],[.067,.044,.007],cast,rot,.002);
   for(const t of side)bolt([.201+.025*t,.303-.007*t,1.129],Z,.0032);
  }
  for(let i=0;i<2;i++)pipe([at(-.08),[s*.245,.243,1.024],[s*.146,.302,1.006-i*.019],[s*.056,.36,.95],[s*.037,.365,.837]],.004,gasket,7);
  // Split knuckle guard, moulded into the LED indicator.
  const k=(x,y,z)=>[s*x*.001,y*.001,z*.001];
  const sections=[[184,340,1062,18],[208,362,1062,27],[254,366,1069,29],[289,357,1075,41],
   [342,344,1076,45],[399,313,1072,43],[420,268,1068,31],[415,222,1064,15]];
  function sweep(points,m){
   for(let j=1;j<sections.length;j++){
    const pts=sections.slice(j-1,j+1).flatMap(([x,y,z,h])=>points.map(([a,b])=>k(x,y+a,z+b*h)));
    const n=points.length;mesh(pts,seq(n,i=>[i,(i+1)%n,n+(i+1)%n,n+i]),m);
    if(j===1)face(pts.slice(0,n),m);if(j===sections.length-1)face(pts.slice(n),m);
   }
  }
  sweep([[0,0],[-4,.45],[-29,1],[-43,.94],[-21,.29],[-15,0]],carb);
  sweep([[0,-.045],[-13,-.04],[-33,-.91],[-23,-.9],[-4,-.49]],black);
  rod(k(202,348,1059),anchor,.012,cast,8);
  bolt(k(206,365,1061),Y,.006);
  rod(at(.067),k(414,224,1064),.011,graphite,8);
  box(k(332,351,1067),[.092,.02,.027],black,-s*.292,.006);
  box(k(335,361,1067),[.077,.008,.017],polish,-s*.292,.004);
  for(let i=0;i<7;i++)axis(k(308+9*i,373-i*2.7,1067),[s*.28,.96,0],.0027,.003,i===3?'amber':silver,8);
  mirrors(s);
 }
 axis([0,.373,.981],Z,.024,.029,graphite,16);axis([0,.373,.998],Z,.016,.006,silver,16);
 box([0,.373,1.002],[.018,.004,.002],ink);
}
export function build(){
 wheel(true);wheel(false);
 part('body');
 chassis();engine();exhaust();saddle();rear();tank();fairing();
 fork();controls();
 return {wheelbase:WB,radii,grip,gripAxis,seat,peg,head,tail,mirror,mirrorOutline,axis:steering,rake};
}
