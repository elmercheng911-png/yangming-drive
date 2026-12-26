import {handLever} from './forms.js';
import {bead,encoder,compact} from './touring26.js';
// 800MT Touring, Taiwan model, custom satin army green.
// https://www.cfmoto.com.tw/800MT_TOURING.php
// https://www.cfmoto.com.au/model/800mt-touring
// Studio reference for relative positions, scaled by the distance between hubs
// https://s3-ap-southeast-2.amazonaws.com/imotor-cms/images_cms/218311_motorcycles-800mttouring-blue.jpg
// X right, Y forward, Z up, metres. Bodywork and controls are visual estimates.
import {ShapeUtils,Vector2} from '../vendor/three.module.min.js';
import {part,box,rod,ell,torus,tube,mesh,PI,sin,cos,tau,side,X,Y,Z,graphite,
 enamel,iron,cast,silver,satin,bright,ink,glass,gasket,seq,plus,mix,signed,axis,
 bolt,pipe,grid,shell,revolve,band,curve} from './forms.js';

const olive=[0x606c41,.32,.347],shadow=[0x353e27,.27,.35],lime=[0xc8d084,.30,.3],
 alloy=[0xd3d4d1,.64,.30],gold=[0xc98928,.76,.24],burn=[0x8a734f,.73,.32],
 polymer=[0x202327,.1,.49],vinyl=[0x27282b,.02,.65],trim=[0x48494b,.12,.45],
 dark=[0x111519,.4,.22],tubeMetal=[0xb2b4b5,.70,.29],rubber=[0x1a1b1c,.02,.8],
 enamelLED=[0xe1f3ff,.17,.12,3],lens=[0x193047,.44,.095];
const wheelbase=1.530,F=.765,R=-F,radii=[.3293,.3209],rake=28*PI/180,
 seat=[0,-.271,.825],peg=[.191,-.172,.296],grip=[.344,.205,1.166],gripAxis=[.956,-.292,-.015],
 mirror=[.369,.29,1.358,.060],head=[0,.735,1.002],tail=[0,-1.023,.924],
 mirrorOutline=seq(60,i=>{
  const a=tau*i/60,u=signed(cos(a),.674),v=signed(sin(a),.697);
  return [.066*u+.006*v,.044*v+.006*u-.007*u*u];
 });
const atFork=(s,z)=>[s*.100,F-.024-(z-radii[0])*Math.tan(rake),z];
const normal=s=>[s,0,0];
const reflect=(s,p)=>[s*p[0],p[1],p[2]];
const strip=(a,b,m)=>mesh([...a,...b],seq(a.length-1,i=>[i,i+1,i+1+a.length,i+a.length]),m);
function panel(s,outline,m,thickness=.012){
 const a=outline.map(p=>reflect(s,p)),b=a.map(p=>plus(p,normal(s),-thickness));
 // Preserve re-entrant corners at the rider's knees and heel plates.
 const idx=ShapeUtils.triangulateShape(a.map(v=>new Vector2(v[1],v[2])),[]);
 mesh(a,idx,m,true);mesh(b,idx.map(t=>t.slice().reverse()),m);
 strip([...a,a[0]],[...b,b[0]],m);
}
function wheels(front){
 const y=front?F:R,z=radii[front?0:1],w=front?.055:.075,base=front?.2413:.2159,l=front?.036:.057;
 const at=(x,r,a)=>[x,y+r*cos(a),z+r*sin(a)];
 part(front?'front':'rear');
 const profile=[[0,z],[.24*w,z-.0018],[.52*w,z-.008],[.77*w,z-.019],[.93*w,z-.035],
  [w,z-.051],[w*.97,base+.023],[l+.002,base+.005],[l-.004,base]];
 revolve(y,z,[...profile.slice(1).reverse().map(([x,r])=>[-x,r]),...profile],rubber,72);
 const rim=[[0,base-.017],[l-.012,base-.017],[l-.003,base-.011],[l+.002,base-.005],[l+.002,base+.009],[l-.005,base+.012],[l-.005,base-.003]];
 revolve(y,z,[...rim.slice(1).reverse().map(([x,r])=>[-x,r]),...rim],gold);
 bead(y,z,base,l,.193);
 encoder(front?-.071:.085,y,z,front?.083:.068,48);
 axis([0,y,z],X,.043,.120,cast,24);
 for(const s of side){
  torus([s*l,y,z],base+.003,.003,gold,'x',56,6);
  torus([s*(l+.006),y,z],base+.015,.0013,ink,'x',48,5);
  axis([s*.045,y,z],X,.06,.009,graphite,32);
  // Slanted tread blocks stagger across the crown.
  for(let i=0;i<42;i++){
   const a=tau*(i+(s===1?.43:0))/42;
   const groove=profile.slice(0,6).map(([x,r],j)=>at(s*x,r-.0003,a+[0,.025,.073,.072,.094,.13][j]));
   tube(groove,.0021,ink,5);
  }
  for(let i=0;i<20;i++){
   const a=tau*(i+(s>0?.5:0))/20;
   const point=at(s*(l-.004),base-.009,a),root=at(s*.046,.052,a+(i%2?.52:-.52));
   rod(root,point,.002,silver,6);
   rod(point,mix(point,root,.065),.0034,bright,6);
   // Tubeless rim's outboard spoke anchors and hex ferrules.
   const nut=at(s*(l+.002),base-.007,a);
   rod(nut,point,.0048,gold,6);
   rod(nut,plus(nut,normal(s),.0027),.0049,graphite,6);
  }
  if(!front&&s<0)continue;
  const x=(front?.067:.081)*s,r=front?.16:.13;
  band(x,y,z,r-.035,r,.005,satin,56);
  band(x,y,z,r-.043,r-.035,.006,graphite,48);
  band(x,y,z,.033,.061,.006,iron,32);
  for(let j=0;j<8;j++){
   const a=j*tau/8;
   for(let t of side)rod(at(x,.054,a),at(x,r-.039,a+t*.17),.008,graphite,6);
   axis(at(x+s*.003,r-.039,a),X,.006,.005,silver,10);
   axis(at(x+s*.006,r-.039,a),X,.003,.002,ink,7);
   for(let k=0;k<6;k++){
    const u=a+k*tau/48;
    axis(at(x+s*.002,r-.009-.007*(k%3),u),X,.0037,.002,ink,7);
   }
  }
 }
 if(!front){
  // The rear sprocket rotates with the hub, independently of the chain guard.
  band(-.091,R,z,.079,.104,.009,graphite,48);
  for(let i=0;i<6;i++){
   const a=tau*i/6;
   rod(at(-.091,.029,a),at(-.091,.088,a+.237),.014,iron,6,.009);
   bolt(at(-.1,.05,a),[-1,0,0],.005);
  }
  for(let i=0;i<42;i++)rod(at(-.091,.103,tau*i/42),at(-.091,.111,tau*i/42),.005,alloy,5,.002);
 }
 part(front?'fork':'body');
 axis([0,y,z],X,.017,.238,iron);
 for(const s of side){
  bolt([s*.119,y,z],normal(s),.012);
  if(!front&&s<0)continue;
  const p=front?[s*.08,y-.12,z+.06]:[s*.085,y+.045,z+.095];
  box(p,[.051,.055,.104],cast,[front?.48:1.1,0,0],.013);
  for(const t of side){
   const q=plus(p,front?[0,-.47,.88]:[0,-.88,.45],t*.021);
   axis(plus(q,normal(s),.022),X,.021,.017,graphite,16);
   bolt(plus(q,normal(s),.03),normal(s),.004);
  }
 }
}
function frame(){
 part('body');
 for(const s of side){
  const p=a=>reflect(s,a);
  // Swing arm casting, subframe, triangular passenger stays and peg brackets.
  panel(s,[[.128,-.81,.292],[.131,-.8,.355],[.132,-.18,.458],[.136,-.126,.407],
    [.13,-.355,.304],[.13,-.697,.286]],iron,.043);
  panel(s,[[.135,-.688,.308],[.135,-.67,.344],[.135,-.29,.422],[.135,-.41,.338]],cast,.004);
  box(p([.135,-.751,.323]),[.014,.11,.046],satin,null,.004);
  bolt(p([.147,-.761,.323]),normal(s),.015);
  pipe([p([.09,-.84,.876]),p([.116,-.53,.766]),p([.119,-.196,.569]),p([.11,-.124,.429]),p([.121,.16,.645]),p([.09,.403,.844])],.017,enamel);
  rod(p([.117,-.21,.587]),p([.112,.272,.835]),.022,iron);
  panel(s,[[.149,-.231,.367],[.147,-.177,.448],[.148,-.118,.432],[.143,-.075,.278],[.142,-.175,.267]],graphite,.037);
  for(const yz of [[-.139,.399],[-.192,.359],[-.116,.291]])bolt(p([.151,...yz]),normal(s),.009);
  for(const y of [-.473,-.345])rod(p([.139,y,.745+(y<-.4?.02:-.046)]),p([.201,-.428,.474]),.01,graphite,8);
  box(p([.228,-.428,.474]),[.087,.028,.025],satin,null,.003);
  box(p(peg),[.106,.054,.025],satin,null,.004);
  for(let i=0;i<7;i++)box(p([.15+.013*i,peg[1],peg[2]+.013]),[.011,.047,.009],gasket);
  rod(p([.152,-.142,.289]),p([.186,-.027,.295]),.007,silver,7);
  axis(p([.202,-.027,.295]),X,.011,.046,gasket,10);
  pipe([p([.104,-.119,.273]),p([.11,-.273,.228]),p([.124,-.473,.211])],.011,enamel);
  box(p([.124,-.475,.21]),[.045,.049,.009],graphite,null,.003);
 }
 // Chain, rear sprocket and monoshock.
 const chain=seq(18,i=>[-.093,R-.107*sin(i*PI/17),.321+.107*cos(i*PI/17)]);
 tube([...chain,[-.093,-.068,.378],[-.093,-.068,.471]],.009,burn,6,true);
 if(!compact())for(const [a,b] of [[chain[0],[-.093,-.068,.471]],[chain.at(-1),[-.093,-.068,.378]]]){
  for(let i=0;i<44;i++){
   const point=mix(a,b,i/44);
   axis(point,X,.0045,.021,iron,6);
   rod(plus(point,X,-.006),plus(mix(a,b,(i+.821)/44),X,-.006),.0037,satin,5);
  }
 }
 // Folded centre stand is distinct from the fixed side stand.
 for(const s of side){
  pipe([[.135,-.163,.271],[.138,-.204,.215],[.141,-.332,.203],[.145,-.441,.203]].map(p=>reflect(s,p)),.011,graphite,8);
  axis([s*.136,-.174,.271],X,.016,.031,cast);
  bolt([s*.154,-.174,.271],normal(s),.007);
 }
 rod([-.146,-.359,.206],[.146,-.359,.206],.009,graphite);
 box([-.097,-.516,.463],[.054,.46,.021],polymer,[.066,0,0],.004);
 rod([0,-.373,.377],[0,-.128,.718],.042,dark);
 tube(seq(97,i=>[.053*cos(i*PI/6),-.337+.194*i/96-.043*sin(i*PI/6),.434+.25*i/96+.032*sin(i*PI/6)]),.0075,silver,6);
}
function engine(){
 box([0,.053,.322],[.266,.277,.164],cast,null,.026);
 box([0,.007,.588],[.217,.216,.218],iron,[-.29,0,0],.031);
 box([0,-.06,.624],[.169,.205,.127],polymer,[-.17,0,0],.024);
 box([0,.043,.46],[.285,.277,.24],cast,null,.047);
 box([0,.148,.567],[.312,.202,.216],satin,[-.39,0,0],.029);
 box([0,.194,.675],[.328,.202,.077],graphite,[-.39,0,0],.017);
 box([0,.366,.635],[.416,.05,.284],dark,[-.374,0,0],.009);
 for(let i=0;i<21;i++)box([0,.345+.0048*i,.516+.012*i],[.414,.012,.0038],iron,[-.374,0,0]);
 for(const s of side){
  const p=a=>reflect(s,a);
  const q=p([.155,s>0?.008:.039,.451]);
  pipe([[.089,.171,.731],[.109,.015,.68],[.101,-.061,.596],[.108,-.056,.536]].map(p),.022,enamel);
  pipe([[.079,-.092,.657],[.117,-.101,.562],[.146,-.13,.419]].map(p),.014,iron);
  pipe([[.13,.017,.528],[.149,-.032,.559],[.132,.011,.601],[.114,.013,.652]].map(p),.008,gasket);
  axis(q,X,.106,.045,graphite,32);
  axis(plus(q,normal(s),.018),X,.097,.026,satin,36);
  axis(plus(q,normal(s),.03),X,.068,.016,alloy,36);
  torus(plus(q,normal(s),.038),.062,.002,bright);
  // Split between the cast clutch basket and its bolted cover. The two end
  // casings are different, with an oil filler on the right-hand side.
  const outer=normal(s);
  torus(plus(q,outer,.031),.085,.0014,cast);
  axis(plus(q,outer,.039),X,.058,.003,[0x9e9e98,.63,.39],36);
  const cap=plus(q,[s*.041,s>0?-.045:0,s>0?.058:0]);
  axis(cap,X,.021,.014,cast,24);
  axis(plus(cap,outer,.008),X,.016,.006,satin,24);
  axis(plus(cap,outer,.0112),X,.008,.001,graphite,6);
  for(let j=0;j<10;j++){
   const a=j*tau/10+.09;
   const ear=plus(q,[s*.024,.096*cos(a),.096*sin(a)]);
   axis(ear,X,.009,.017,satin,12);
   axis(plus(ear,outer,.009),X,.006,.005,iron,12);
   bolt(plus(ear,outer,.012),outer,.0048);
  }
  for(let i=0;i<4;i++){
   const y=.056+.046*i;
   rod(p([.157,y,.551]),p([.158,y+.026,.61]),.0038,cast,6);
   bolt(p([.161,y+.02,.596]),outer,.005);
  }
  pipe([[.137,.004,.656],[.17,.029,.618],[.175,.047,.607],[.171,.049,.551],[.166,.066,.51]].map(p),.0047,graphite,7);
  pipe([[.156,.155,.511],[.169,.168,.504],[.169,.166,.441],[.164,.133,.381]].map(p),.0065,iron,7);
  for(let i=0;i<3;i++){
   const root=p([.157,.012+.059*i,.431]);
   rod(root,plus(root,[0,.096,.222]),.01,silver,8);
   bolt(plus(root,[s*.012,.089,.207]),normal(s),.009);
  }
  pipe([p([.124,.297,.68]),p([.142,.261,.631]),p([.154,.262,.55]),p([.159,.196,.422]),p([.143,.167,.356])],.015,gasket);
  pipe([p([.074,.206,.596]),p([.079,.278,.563]),p([.066,.27,.423]),p([.06,.217,.285]),p([.043,.132,.23]),p([.026,-.127,.232])],.024,burn,14);
  // Alloy skid plate with exposed header slots.
  panel(s,[[.178,-.146,.309],[.18,-.086,.405],[.18,.214,.373],[.16,.295,.402],[.157,.24,.298]],iron,.027);
  panel(s,[[.148,-.176,.205],[.145,.198,.201],[.177,.253,.266],[.177,.302,.383],[.153,.194,.259],[.146,-.159,.242]],satin,.022);
  for(let i=0;i<4;i++)axis(p([.181,-.047+.04*i,.339]),X,.012,.004,ink,10);
  bolt(p([.182,.198,.344]),normal(s),.008);
  rod(p([.174,-.131,.247]),p([.17,.179,.255]),.012,burn);
 }
 box([0,.02,.211],[.298,.347,.042],satin,null,.012);
 // Folded alloy bash plate, wrapping up in front of the two downpipes.
 box([0,.238,.279],[.309,.201,.026],satin,[.819,0,0],.008);
 const face=[0,.73,-.683],rise=[0,.683,.73];
 const plate=(x,t)=>plus(plus([x,.238,.279],rise,t),face,.0131);
 for(const x of [-.122,.122])bolt(plate(x,.076),face,.008);
 for(const x of [-.097,0,.097])for(let i=-2;i<=2;i++)for(let j=0;j<10;j++){
  if(Math.abs(i)===2&&(j===9||j===0))continue;
  const hole=plate(x+i*.012,-.075+.013*j);
  axis(hole,face,.0047,.0009,iron,8);
  axis(plus(hole,face,.0006),face,.0036,.0007,ink,8);
 }
 for(const s of side){
  panel(s,[[.151,.191,.22],[.163,.3,.341],[.157,.274,.374],[.159,.19,.315],[.149,.031,.237]],satin,.014);
  bolt([s*.164,.26,.323],normal(s),.007);
 }
 pipe([[0,-.103,.24],[.11,-.223,.32],[.168,-.237,.484],[.189,-.39,.529],[.194,-.504,.556]],.032,burn,16);
 for(let i=0;i<3;i++)axis([.18,-.313-.025*i,.505+i*.008],[0,-.96,.28],.034,.006,satin,12);
 rod([.148,-.581,.793],[.2,-.606,.718],.014,iron,10);
 rod([.173,-.548,.765],[.2,-.605,.719],.011,cast,8);
 // Upswept asymmetric silencer, polished shield, scalloped end cap.
 const silencer=shell([[-.93,.053,.063,.703,.194],[-.861,.062,.093,.692,.195],[-.632,.072,.109,.583,.194],
  [-.535,.057,.072,.564,.193],[-.457,.036,.036,.549,.19]],graphite,.58,24,3);
 panel(1,[[.266,-.872,.785],[.27,-.639,.659],[.27,-.555,.501],[.268,-.631,.488],[.263,-.86,.611]],alloy,.071);
 panel(1,[[.273,-.79,.772],[.272,-.472,.593],[.27,-.47,.536],[.27,-.62,.513],[.275,-.775,.642]],cast,.027);
 panel(1,[[.205,-.631,.72],[.205,-.577,.76],[.205,-.543,.639],[.205,-.63,.647]],graphite,.072);
 bolt([.21,-.606,.72],X,.009);
 axis([.195,-.929,.703],[0,-.963,.27],.043,.028,iron);
 axis([.195,-.943,.707],[0,-.963,.27],.032,.005,ink);
 // Swaged edges and relief of the alloy heat shield. The section tracks
 // the changing inclination of the asymmetric right-side can.
 const end=[.195,-.948,.708],n=[0,-.963,.27];
 torus(end,.037,.0032,satin,n,28,6);
 torus(end,.029,.0025,graphite,n,28,6);
 for(const t of [.135,.287,2.79])tube(seq(30,i=>silencer(t,tau*i/30,.0014)),.0025,alloy,6,true);
 const points=[[.269,-.861,.762],[.274,-.738,.703],[.279,-.597,.613],[.274,-.511,.565]];
 pipe(points,.0043,bright,7);
 for(const p of [[.276,-.758,.709],[.274,-.568,.577]]){
  axis(p,X,.013,.008,graphite,12);bolt(plus(p,X,.004),X,.006);
 }
}
function saddles(){
 // Deep saddle valley and stepped passenger cushion.
 shell([[-.982,.105,.039,.93],[-.763,.146,.056,.904],[-.621,.136,.057,.868],
 [-.514,.138,.056,.786],[-.296,.137,.068,.719],[-.127,.102,.064,.728],[.071,.11,.097,.805]],polymer,.63);
 const riderSeat=shell([[-.548,.144,.04,.827],[-.448,.156,.045,.801],[-.278,.146,.037,.788],[-.209,.122,.039,.79],
 [-.145,.101,.035,.824],[-.10,.083,.027,.876]],vinyl,.61);
 const passenger=shell([[-.859,.129,.036,.951],[-.812,.146,.05,.943],[-.67,.158,.056,.931],
 [-.559,.149,.049,.911],[-.511,.135,.026,.878]],vinyl,.51);
 for(const s of side){
  const p=a=>reflect(s,a);
  for(const [shape,l] of [[riderSeat,5],[passenger,4]]){
   const seam=(t,a)=>shape(l*t,s>0?a:PI-a,.0011);
   tube(seq(28,j=>seam(j/27,.526)),.0017,trim,6);
   if(!compact())for(let j=0;j<32;j++)rod(seam(j/32,.68),seam((j+.51)/32,.68),.00067,satin,4);
  }
  pipe([[.123,-.851,.958],[.152,-.743,.956],[.157,-.62,.933],[.147,-.552,.912],[.137,-.516,.868]].map(p),.002,trim);
  pipe([[.15,-.511,.822],[.156,-.397,.803],[.145,-.271,.795],[.111,-.183,.811],[.093,-.112,.872]].map(p),.0022,trim);
  pipe([[.124,-.947,.988],[.181,-.813,.979],[.19,-.728,.965],[.161,-.607,.919],[.144,-.543,.866]].map(p),.016,alloy,9);
  rod(p([.122,-.937,.979]),p([.111,-.913,.928]),.013,graphite);
  rod(p([.144,-.541,.864]),p([.115,-.54,.821]),.013,graphite);
  panel(s,[[.16,-.97,.948],[.17,-.717,.895],[.16,-.569,.852],[.146,-.47,.754],[.163,-.726,.844],[.15,-.97,.897]],cast,.045);
  for(let y of [-.835,-.649])bolt(p([.173,y,.892+(y+.835)*(-.24)]),normal(s),.013);
  rod(p([.128,-.836,.851]),p([.094,-1.016,.797]),.015,iron);
  rod(p([.1,-1.014,.796]),p([.06,-1.087,.717]),.013,cast);
  rod(p([.058,-1.036,.787]),p([.165,-1.046,.787]),.009,ink);
  ell(p([.176,-1.046,.787]),[.043,.016,.017],graphite,12,6);
  ell(p([.176,-1.059,.787]),[.031,.006,.011],'amber',12,6);
  // Inverted U LED tail.
  const a=[[0,-1.027,.96],[.091,-1.027,.954],[.1,-1.029,.933],[.091,-1.027,.904],[.051,-1.027,.895]].map(p);
  const b=[[0,-1.028,.933],[.042,-1.028,.932],[.046,-1.029,.92],[.048,-1.027,.904],[.049,-1.027,.895]].map(p);
  strip(a,b,[0x88141b,.32,.168,2]);tube(a,.003,'tail',6);
  tube(b,.0025,gasket,6);
  for(let j=1;j<a.length;j++){
   for(let i=0;i<5;i++){
    const start=mix(a[j-1],a[j],i/5),end=mix(b[j-1],b[j],i/5);
    rod(plus(mix(start,end,.2),Y,-.002),plus(mix(start,end,.82),Y,-.002),.0018,'brake',5);
   }
  }
  // Rack's raised perimeter, tie-down loops and support ribs.
  pipe([[.132,-1.076,.989],[.143,-1.025,.991],[.144,-.949,.993],[.123,-.903,.985]].map(p),.007,alloy,8);
  pipe([[.134,-1.059,.99],[.151,-1.049,.976],[.151,-.972,.98],[.134,-.952,.989]].map(p),.006,cast);
  rod(p([.122,-1.028,.981]),p([.14,-.875,.919]),.01,graphite);
  for(const y of [-1.058,-.95])bolt(p([.112,y,1.003]),Z,.005);
 }
 box([0,-1.001,.925],[.231,.046,.087],dark,null,.013);
 box([0,-1.008,.99],[.261,.158,.023],satin,[.071,0,0],.008);
 for(let i=-2;i<=2;i++)box([i*.044,-1.006,1.002],[.024,.086,.003],ink,[.071,0,0],.001);
 box([0,-1.006,.823],[.189,.096,.026],cast,null,.006);
 box([0,-1.079,.743],[.156,.025,.082],polymer,[-.43,0,0],.006);
 box([0,-1.0997,.691],[.202,.016,.105],iron,[-.43,0,0],.003);
 box([0,-1.1087,.695],[.189,.003,.092],alloy,[-.43,0,0]);
 box([0,-1.075,.765],[.097,.011,.027],'tail',[-.43,0,0],.003);
}
function panels(){
 const tank=shell([[-.157,.08,.042,.849],[-.115,.122,.091,.866],[-.011,.155,.144,.924],
 [.131,.196,.156,.953],[.25,.19,.142,.95],[.355,.148,.106,.933],[.396,.091,.049,.946]],olive,.76,42);
 shell([[.047,.063,.006,1.086],[.085,.088,.024,1.103],[.184,.091,.025,1.105],[.308,.083,.009,1.085]],polymer,.64,24);
 axis([0,.161,1.131],Z,.065,.011,graphite,32);
 axis([0,.161,1.137],Z,.049,.005,silver,32);
 box([0,.161,1.141],[.044,.05,.009],cast,null,.004);
 for(let i=0;i<6;i++)bolt([.056*cos(i*tau/6),.161+.056*sin(i*tau/6),1.137],Z,.003);
 for(const s of side){
  const p=a=>reflect(s,a);
  const knee=(u,v,depth)=>tank(1.02+3.05*u,s<0?PI-v:v,depth);
  grid(27,4,(u,v)=>knee(u,.51+(.43+.19*sin(PI*u))*v,.003*sin(PI*v)+.00072),olive,s>0,false);
  tube(seq(28,i=>knee(i/27,.51,.0015)),.0026,shadow,6);
  panel(s,[[.126,-.483,.779],[.134,-.266,.738],[.107,-.187,.751],[.105,-.105,.879],[.17,.203,.898],[.18,.228,.813],[.142,-.272,.62]],olive,.047);
  pipe([[.145,-.467,.775],[.148,-.311,.744],[.139,-.201,.751],[.114,-.142,.802],[.111,-.088,.879]].map(p),.005,gasket);
  panel(s,[[.145,-.272,.621],[.183,.225,.812],[.184,.216,.78],[.144,-.254,.59]],cast,.041);
  panel(s,[[.146,-.474,.767],[.148,-.188,.675],[.147,-.237,.651],[.145,-.452,.741]],alloy,.004);
  panel(s,[[.151,-.45,.765],[.152,-.214,.692],[.152,-.223,.684],[.15,-.453,.755]],lime,.003);
  // Brushed shoulder panels fan from the tank into the headlamp surround.
  const top=[[.13,.059,.917],[.194,.092,.973],[.211,.182,1.034],[.216,.298,1.054],[.215,.407,1.032],[.188,.566,.974],[.148,.688,.924]].map(p);
  const crease=[[.166,.069,.913],[.205,.111,.941],[.221,.204,.985],[.232,.302,1.013],[.227,.426,.997],[.194,.578,.953],[.169,.694,.913]].map(p);
  const base=[[.165,.074,.907],[.206,.137,.854],[.223,.19,.822],[.222,.297,.83],[.212,.421,.862],[.194,.578,.869],[.155,.676,.854]].map(p);
  // Stamped aluminium pressing, convex above the crease, concave below.
  const sculpt=(a,b,m,bow)=>{
   const A=curve(a,4),B=curve(b,4);
   grid(A.length-1,6,(u,v,i)=>{
    const point=mix(A[i],B[i],v);
    return plus(point,normal(s),bow*sin(PI*v)*sin(PI*u));
   },m,s>0,false);
  };
  sculpt(top,crease,alloy,.005);sculpt(crease,base,satin,-.004);
  tube(curve(crease),.0021,alloy,6);
  strip(top,top.map(([x,y,z])=>[x*.51,y,z-.036]),olive);
  strip(base,base.map(([x,y,z])=>[x*.73,y,z-.014]),shadow);
  tube(top,.0023,bright,6);
  tube(base,.004,polymer,6);
  const stripe=[[.208,.109,.928],[.225,.208,.987],[.236,.298,.995],[.233,.39,.983],[.209,.549,.941]].map(p);
  strip(stripe,stripe.map(([x,y,z],i)=>[x,y,z-[.006,.026,.022,.034,.008][i]]),shadow);
  tube(stripe,.0025,lime,6);
  panel(s,[[.227,.16,.911],[.234,.221,.957],[.237,.271,.934],[.233,.298,.945],[.239,.338,.923],[.231,.267,.886]],olive,.002);
  for(let j=0;j<4;j++){
   const y=.339+.014*j;
   panel(s,[[.239,y,.943],[.239,y+.023,.967],[.239,y+.03,.967],[.239,y+.007,.943]],lime,.009);
  }
  pipe([[.207,.129,.91],[.227,.18,.887],[.228,.236,.894]].map(p),.002,lime,5);
  pipe([[.2,.136,.922],[.216,.166,.962],[.219,.226,.99]].map(p),.0021,bright,6);
  panel(s,[[.217,.201,.808],[.238,.297,.847],[.252,.47,.901],[.226,.621,.86],[.217,.466,.676]],alloy,.059);
  panel(s,[[.186,.195,.796],[.211,.327,.846],[.211,.451,.695],[.19,.299,.453],[.166,.243,.531],[.178,.298,.694]],polymer,.057);
  pipe([[.181,.273,.543],[.205,.344,.668],[.206,.319,.731],[.191,.238,.782]].map(p),.0045,graphite,7);
  for(const y of [.32,.35,.38])rod(p([.244,y,.819]),p([.246,y+.042,.791]),.005,iron,6);
  panel(s,[[.174,.173,.804],[.184,.251,.804],[.206,.338,.725],[.201,.266,.746]],graphite,.023);
  // Tube guard, crash cradle and recessed auxiliary lights.
  pipe([[.181,.234,.802],[.25,.305,.833],[.282,.45,.9],[.245,.588,.891],[.152,.648,.893]].map(p),.014,tubeMetal,12);
  pipe([[.151,.276,.447],[.207,.33,.497],[.269,.476,.665],[.277,.514,.715],[.278,.479,.85],[.28,.449,.894]].map(p),.014,tubeMetal,12);
  rod(p([.183,.524,.694]),p([.294,.524,.694]),.013,tubeMetal);
  for(const [q,n] of [[[.277,.491,.774],[0,-.25,.968]],[[.248,.302,.831],[.11,.902,.414]]]){
   axis(p(q),p(n),.018,.033,graphite,12);
   bolt(plus(p(q),normal(s),.017),normal(s),.004);
  }
  // Horizontal cooling slots in the dark cut-out under the wing.
  const aperture=[[.235,.374,.783],[.24,.463,.795],[.226,.47,.716],[.225,.428,.696]];
  panel(s,aperture,ink,.019);
  for(let j=0;j<4;j++){
   const t=.13+.228*j;
   const a=mix(aperture[0],aperture[3],t),b=mix(aperture[1],aperture[2],t);
   rod(plus(p(a),normal(s),.004),plus(p(b),normal(s),.004),.0038,graphite,6);
  }
  bolt(p([.256,.306,.833]),normal(s),.009);
  rod(p([.221,.523,.695]),p([.221,.535,.827]),.022,iron);
  pipe([[.243,.517,.87],[.245,.566,.815],[.263,.564,.771],[.252,.55,.735],[.228,.528,.725]].map(p),.011,alloy,9);
  axis(p([.221,.547,.765]),Y,.041,.092,dark,24);
  axis(p([.221,.596,.765]),Y,.035,.01,silver,24);
  axis(p([.221,.604,.765]),Y,.031,.008,lens,24);
  ell(p([.221,.607,.765]),[.023,.007,.023],glass,16,8);
  torus(p([.221,.61,.765]),.028,.002,bright,'y');
  axis(p([.221,.613,.765]),Y,.012,.003,'head',16);
  for(let j=0;j<4;j++)torus(p([.221,.516+.008*j,.765]),.041,.002,graphite,'y',20,5);
 }
}
function nose(){
 // Brow and projector pods follow the dipped LED strip at the centre.
 shell([[.451,.074,.057,1.015],[.545,.124,.091,1.019],[.638,.155,.099,1.019],
  [.684,.139,.077,1.014],[.705,.085,.049,1.005]],dark,.55,32);
 shell([[.536,.128,.031,.916],[.624,.159,.046,.893],[.679,.132,.039,.888],
 [.703,.079,.025,.866],[.723,.042,.011,.855]],polymer,.68);
 for(const s of side){
  const p=a=>reflect(s,a);
  const eyebrow=[[0,.73,1.009],[.045,.727,1.009],[.052,.726,1.012],[.081,.721,1.039],[.145,.686,1.073]].map(p);
  const upper=[[0,.717,1.043],[.045,.714,1.043],[.059,.714,1.05],[.099,.691,1.089],[.14,.661,1.109]].map(p);
  const lower=[[0,.734,.957],[.052,.73,.958],[.092,.724,.962],[.139,.707,.974],[.162,.672,1.001]].map(p);
  const jaw=[[0,.747,.903],[.059,.735,.911],[.11,.727,.925],[.158,.705,.94],[.168,.665,.985]].map(p);
  const lip=[[0,.76,.844],[.04,.757,.841],[.076,.748,.886],[.157,.701,.905],[.174,.659,.905]].map(p);
  strip(eyebrow,upper,graphite);strip(lower,eyebrow,lens);strip(lower,jaw,dark);
  strip(jaw,lip,olive);tube(lip,.003,graphite,7);
  strip(lip,lip.map(([x,y,z])=>[x,y-.067,z-.008]),polymer);
  strip(upper,upper.map(([x,y,z])=>[x*.94,y-.089,z+.007]),dark);
  const edge=[upper.at(-1),eyebrow.at(-1),lower.at(-1),jaw.at(-1),lip.at(-1)];
  strip(edge,edge.map(([x,y,z])=>[x*1.02,y-.106,z-.01]),graphite);
  tube(edge,.003,bright,6);
  tube(eyebrow,.0105,dark,8);
  tube(eyebrow.map(v=>plus(v,Y,.008)),.0063,enamelLED,9);
  tube(curve(eyebrow).map(v=>plus(plus(v,Y,.005),Z,.013)),.0025,alloy,6);
  const intake=[[.009,.749,.901],[.057,.74,.907],[.097,.728,.919],[.127,.711,.92]].map(p);
  const foot=[[.01,.76,.862],[.044,.755,.865],[.082,.747,.897],[.12,.714,.912]].map(p);
  strip(intake,foot,ink);
  for(let j=0;j<3;j++)tube(intake.map((v,i)=>plus(mix(v,foot,.23+.25*j),Y,.002)),.0022,graphite,6);
  tube(jaw,.002,silver,6);
  tube(lower,.003,silver,6);
  for(let i=0;i<2;i++){
   const q=p([.081+.044*i,.721-.015*i,.986+.016*i]);
   const diag=[s*(.24+i*.18),.97-i*.06,0],along=[diag[1],-diag[0],0];
   const rot=[0,0,-s*(.24+i*.19)];
   box(q,[.042,.016,.035],graphite,rot,.004);
   box(plus(q,diag,.009),[.039,.006,.031],glass,rot,.003);
   for(let j=0;j<6;j++)box(plus(plus(q,along,.006*j-.015),diag,.013),[.0051,.003,.02],i?glass:'head',rot);
   box(plus(plus(q,diag,.014),Z,-.012),[.039,.003,.0025],silver,rot);
  }
  tube([[.022,.739,.966],[.055,.737,.97],[.067,.736,.984]].map(p),.004,satin,7);
  // Narrow stalk-mounted front indicators.
  rod(p([.135,.527,1.042]),p([.213,.524,1.041]),.008,gasket);
  ell(p([.223,.524,1.041]),[.036,.014,.014],graphite,12,6);
  ell(p([.224,.536,1.041]),[.028,.005,.01],'amber',12,6);
  // Shield rails, adjustable brackets and fixing washers.
  panel(s,[[.12,.313,.996],[.131,.487,1.074],[.149,.591,1.102],[.146,.631,1.067],[.119,.537,.977]],dark,.025);
  rod(p([.086,.546,1.073]),p([.091,.56,1.265]),.016,graphite);
  pipe([[.102,.571,1.09],[.11,.615,1.143],[.113,.537,1.31],[.1,.494,1.396]].map(p),.009,polymer,8);
  rod(p([.091,.568,1.234]),p([.117,.565,1.263]),.012,graphite);
  axis(p([.119,.564,1.262]),X,.023,.014,gasket,16);
  bolt(p([.128,.564,1.262]),normal(s),.007);
  for(const [x,y,z] of [[.106,.627,1.164],[.101,.508,1.396]]){
   const v=[0,.904,.427];
   axis(p([x,y,z]),v,.011,.052,graphite,12);
   axis(plus(p([x,y,z]),v,.027),v,.012,.004,silver);
   axis(plus(p([x,y,z]),v,.03),v,.006,.003,ink,6);
  }
 }
 // Seven-inch TFT carrier, fixed on the navigation tower.
 const center=[0,.467,1.216],n=[0,-.891,.454],rot=[-.4712,0,0];
 box(plus(center,n,-.024),[.192,.045,.129],polymer,rot,.009);
 box(plus(center,n,-.006),[.188,.01,.123],dark,rot,.004);
 for(let i=0;i<4;i++)box([0,.498+.014*i,1.182],[.123,.009,.129],cast,rot,.004);
 box([0,.571,1.145],[.19,.094,.167],polymer,rot,.016);
 for(const s of side){
  const p=reflect(s,[.113,.488,1.126]);
  axis(p,n,.021,.034,gasket,14);
  axis(plus(p,n,.018),n,.016,.004,graphite,14);
 }
}
function suspension(){
 part('fork');
 for(const s of side){
  const p=a=>reflect(s,a),at=z=>atFork(s,z);
  rod(at(.292),at(.371),.031,graphite,20);
  rod(at(.357),at(.608),.0215,bright,20);
  rod(at(.526),at(.575),.032,gasket,20);
  rod(at(.571),at(1.074),.029,enamel,20);
  for(const z of [.531,.565,.578,.606,.624]){
   const a=[0,-sin(rake),cos(rake)];
   axis(at(z),a,.0317,.004,z<.58?graphite:cast,20);
  }
  for(const z of [.57,.786,1.054,1.074])rod(at(z),at(z+.008),.03,z>1?satin:graphite,20);
  bolt(at(1.087),[0,-sin(rake),cos(rake)],.012);
  box(p([.098,.743,.329]),[.046,.087,.048],cast,null,.01);
  // Cast fork guard, reflector & rear mud flap supports.
  panel(s,[[.125,.792,.351],[.123,.716,.366],[.109,.573,.634],[.08,.635,.696],[.102,.738,.679],[.123,.71,.588]],graphite,.027);
  panel(s,[[.129,.754,.38],[.128,.722,.377],[.108,.587,.615],[.111,.654,.605]],cast,.006);
  panel(s,[[.122,.774,.354],[.122,.735,.341],[.101,.51,.455],[.087,.528,.498]],polymer,.018);
  box(p([.126,.689,.483]),[.011,.05,.095],polymer,[.415,0,0],.005);
  box(p([.132,.689,.483]),[.007,.034,.082],'amber',[.415,0,0],.003);
  for(let i=0;i<2;i++)bolt(p([.131,.724-.022*i,.39+.043*i]),normal(s),.005);
  pipe([[.071,.63,.399],[.07,.588,.479],[.067,.61,.614],[.12,.527,.76],[.096,.384,1.026]].map(p),.004,gasket);
 }
 for(const z of [.813,1.033]){
  const a=atFork(0,z);
  box(a,[.227,.067,.039],cast,[rake,0,0],.009);
  for(const s of side)axis(atFork(s,z),[0,-sin(rake),cos(rake)],.038,.047,graphite,20);
 }
 const fender=(a,b,m)=>{
  const at=(u,v,r)=>{
   const t=a+(b-a)*u,x=2*v-1,d=r-.034*x*x;
   return [.078*x,F+d*cos(t),radii[0]+d*sin(t)];
  };
  grid(30,14,(u,v)=>at(u,v,.369),m,true,false);
  grid(30,14,(u,v)=>at(u,v,.36),ink,false,false);
  for(let j=0;j<2;j++)strip(seq(31,i=>at(i/30,j,.369)),seq(31,i=>at(i/30,j,.36)),m);
 };
 fender(1.16,2.302,graphite);fender(2.302,3.038,polymer);
}
function controls(){
 part('fork');
 const bracket=atFork(0,1.078);
 rod([-.121,.331,1.119],[.121,.331,1.119],.014,enamel);
 for(const s of side){
  const p=a=>reflect(s,a),D=p(gripAxis),point=t=>plus(p(grip),D,t);
  rod(plus(bracket,[s*.044,0,-.034]),[s*.044,.331,1.12],.019,alloy);
  box(p([.044,.331,1.123]),[.032,.066,.033],satin,null,.005);
  for(let i=0;i<2;i++)bolt(p([.044,.313+.036*i,1.14]),Z,.006);
  pipe([p([.098,.33,1.119]),p([.161,.309,1.127]),p([.211,.247,1.165]),point(-.066)],.014,enamel);
  if(s>0)part('twist');
  rod(point(-.069),point(.066),.0174,gasket,20);
  for(let j=0;j<11;j++)axis(point(-.057+j*.011),D,.018,.002,polymer,16);
  axis(point(-.064),D,.025,.007,polymer,20);
  part('fork');
  axis(point(.066),D,.021,.025,iron,20);
  bolt(point(.081),D,.006);
  const rot=[0,0,-s*.29];
  box(point(-.093),[.05,.061,.066],polymer,rot,.008);
  for(let j=0;j<3;j++)box(plus(point(-.093),[0,-.031,.022-.019*j]),[.031,.014,.015],s>0&&j===0?0xcb3124:graphite,rot,.003);
  box(point(-.14),[.044,.042,.035],iron,rot,.004);
  const lever=[[.199,.265,1.167],[.225,.31,1.15],[.29,.304,1.143],[.384,.272,1.138]].map(p);
  handLever(s,lever,.007,graphite);ell(lever.at(-1),[.01,.01,.01],graphite,9,5);
  part('fork');
  pipe([point(.072),p([.423,.253,1.155]),p([.382,.316,1.156]),p([.194,.306,1.179]),point(-.147)],.009,iron);
  // Faceted wraparound wind deflectors.
  const top=[[.177,.287,1.193],[.218,.328,1.213],[.346,.332,1.202],[.416,.264,1.198],[.426,.213,1.18]].map(p);
  const ridge=[[.172,.301,1.16],[.208,.347,1.179],[.35,.349,1.167],[.427,.264,1.164],[.438,.205,1.15]].map(p);
  const bottom=[[.183,.305,1.124],[.219,.331,1.12],[.349,.332,1.118],[.419,.253,1.128],[.432,.207,1.137]].map(p);
  strip(top,ridge,graphite);strip(ridge,bottom,polymer);
  tube(ridge,.002,iron,6);tube(top,.003,polymer,6);tube(bottom,.003,polymer,6);
  bolt(p([.437,.214,1.15]),normal(s),.006);
  // Angular mirror shells and rear-view glass.
  const stalk=[[.226,.25,1.157],[.226,.25,1.205],[.315,.303,1.33],[.363,.308,1.349]].map(p);
  pipe(stalk,.007,iron);
  rod(stalk[0],stalk[1],.013,graphite);
  const ring=(scale,y)=>mirrorOutline.map(([x,z])=>p([mirror[0]+x*scale,mirror[1]+y,mirror[2]+z*scale]));
  const border=ring(1.08,.003);
  mesh(ring(1.01,.002),[seq(60,i=>i)],bright);
  tube(border,.004,polymer,7,true);
  const skin=[border,ring(1.05,.019),ring(.7,.037),ring(.06,.044)];
  mesh(skin.at(-1),[seq(60,i=>i)],polymer);
  for(let i=0;i<3;i++)strip([...skin[i],skin[i][0]],[...skin[i+1],skin[i+1][0]],polymer);
  if(s>0){
   box([.187,.277,1.197],[.07,.046,.038],polymer,rot,.004);
   box([.187,.277,1.217],[.071,.047,.006],iron,rot,.002);
   for(const t of side)bolt([.187+t*.024,.277-t*.008,1.22],Z,.003);
  }
  for(let j=0;j<2;j++)pipe([point(-.113),p([.211,.277,1.12-j*.018]),p([.114,.348,1.09-j*.02]),p([.076,.399,1.018]),p([.059,.441,.893])],.0045,gasket);
 }
}
export function build(){
 wheels(true);wheels(false);
 frame();engine();saddles();panels();nose();
 suspension();controls();
 return {wheelbase,radii,head,tail,seat,grip,gripAxis,peg,mirror,mirrorOutline,
  dials:[],center:[0,.467,1.216,.155,.0872,.4712],axis:atFork(0,.901),rake};
}
