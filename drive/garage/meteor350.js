import {handLever} from './forms.js';
import {reservoir,upholstery,outlet,reflector,rimTurn,wiper} from './retro26forms.js';
// Royal Enfield Meteor 350, Fireball Yellow, early UK specification.
// Dimensions in metres. Wheel centres and tyre sizes follow the factory sheet.
// The remaining hard points are estimated by scaling both side elevations to
// the 1.4 m wheelbase, then checking widths against oblique views.
// https://www.royalenfield.com/content/dam/royal-enfield/meteor-new/specifications/specs/meteor-350-uk.pdf
// https://www.roadracingworld.com/news/royal-enfield-bringing-all-new-meteor-350-to-north-america/
import {part,box,rod,ell,torus,tube,mesh,text,PI,sin,cos,abs,atan2,hypot,tau,
 side,X,Y,Z,graphite,enamel,iron,cast,silver,satin,bright,ink,seatCover,piping,
 edgeLight,glass,gasket,seq,plus,mix,axis,bolt,pipe,grid,shell,revolve,band} from './forms.js';

const spec={
 wheelbase:1.4,radii:[.3313,.3139],head:[0,.594,.906],tail:[0,-1,.728],
 seat:[0,-.355,.765],grip:[.349,.181,1.084],gripAxis:[.971,-.239,-.034],
 peg:[.209,.073,.254],mirror:[.389,.151,1.236,.053],
 dials:[[-.032,.444,1.057,.055,.82],[.083,.439,1.050,.036,.82]],
 axis:[0,.37,.85],rake:Math.atan(.47)
};
const gold=[0xffb706,.26,.156],undercoat=[0xb16b0b,.36,.28],
 yellow=[0xfab81a,.21,.24], black=[0x181a1d,.33,.255],barrel=[0x2a2b2d,.44,.395],
 obsidian=[0x212226,.51,.172],plenum=[0x292b2d,.28,.47],
 saddle=[0x2a292a,.018,.56],seam=[0x5a5752,.02,.69],
 rimBlack=[0x1e2022,.48,.26],matte=[0x313133,.44,.345],header=[0x343436,.46,.294],
 darkChrome=[0x8a8b8f,.86,.214],paper=[0xf2f2eb,.01,.74],screw=[0x9c9ea1,.66,.31];
const fasten=(p,v,r=.007)=>{
 axis(p,v,r*1.42,.002,screw,12);
 axis(plus(p,v,.003),v,r,.006,silver,12);
 axis(plus(p,v,.0061),v,r*.56,.0008,ink,6);
};
const ring=(p,axis,r,m,k=36,wire=.0017)=>torus(p,r,wire,m,axis,k,6);
function casting(points,lo,hi,m,round=.006){
 // Flanged pressings with rounded borders, planar end faces and smooth walls.
 const yy=points.reduce((a,p,i)=>a+p[0]*points[(i+1)%points.length][1]-p[1]*points[(i+1)%points.length][0],0);
 if(yy<0)points=points.slice().reverse();
 const n=points.length,c=points.reduce((a,p)=>plus(a,p,1/n),[0,0]),v=[],faces=[];
 for(const [x,d] of [[lo,round],[lo+round*.4,round*.25],[lo+round,0],
                         [hi-round,0],[hi-round*.4,round*.25],[hi,round]]){
  for(const [y,z] of points){
   const s=d/hypot(c[0]-y,c[1]-z);
   v.push([x,y+(c[0]-y)*s,z+(c[1]-z)*s]);
  }
 }
 for(let j=0;j<5;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n;
  faces.push([a,b,b+n,a+n]);
 }
 mesh(v,faces,m,true);
 mesh(v,[seq(n,i=>n-1-i),seq(n,i=>5*n+i)],m);
}
function discBrake(at,x,front){
 const radius=front?.150:.135,hub=front?.056:.051,base=radius-.031;
 band(x,at(0,0)[1],at(0,0)[2],base,radius,.0048,[0xbdbdbc,.76,.297],100);
 band(x,at(0,0)[1],at(0,0)[2],.029,hub,.007,cast,60);
 for(let i=0;i<48;i++){
  const a=i*tau/48;
  // Staggered drilling, recessed black faces on each side of the rotor.
  const R=radius-.008-.007*(i%3);
  axis(at(a,R,x),X,.0034,.00515,0x232425,9);
  if(i%2===0)axis(at(a+.032,base+.006,x),X,.0021,.00517,graphite,8);
  if(!(i%8)){
   for(const k of side)rod(at(a+.012*k,hub-.009,x),at(a+.229*k,base+.002,x),.0084,matte,7,.0098);
   bolt(at(a,hub-.008,x+.0038),X,.0056);
   for(const k of side)axis(at(a+.23*k,base+.002,x),X,.007,.009,iron,12);
  }
 }
 // Thin magnetic ABS tone ring with radial slots.
 const hubPt=at(0,0,x+.0068);
 band(hubPt[0],hubPt[1],hubPt[2],.046,.071,.0022,iron,64);
 for(let i=0;i<54;i++){
  const a=i*tau/54;
  rod(at(a,.05,x+.008),at(a,.066,x+.008),.00188,0x0c0e11,5);
 }
}
function wheel(front){
 const y=front?.7:-.7,z=spec.radii[front?0:1];
 const R=front?.2413:.2159,w=front?.05:.07,lip=front?.036:.048;
 part(front?'front':'rear');
 const at=(a,r,x=0)=>[x,y+cos(a)*r,z+sin(a)*r];
 const center=at(0,0);
 rimTurn(y,z,lip,2*R);
 // Curved shoulder, moulding ridges and edge-open tread sipes.
 const tread=(angle,k,d=0)=>at(angle,z-(z-R)*(1-cos(k))+d,w*sin(k));
 grid(104,28,(u,v)=>tread(u*tau,(v-.5)*3.18),'tire');
 for(const s of side){
  for(let i=0;i<42;i++){
   const a=i*tau/42+(s<0?.081:0);
   const path=[[0,.035],[.008,.26],[.032,.45],[.039,.66],[.036,.83],[.054,1.02]];
   tube(path.map(([b,h])=>tread(a+b,h*s,Math.min(.0004,(z-R)*(1-cos(h))-.00186))),.00184,ink,5);
   tube(path.slice(3).map(([b,h])=>tread(a+b+.064,h*s,.00016)),.00139,0x0e1011,5);
  }
  for(const k of [1.12,1.35,1.44]){
   const p=tread(0,s*k);
   ring([p[0],y,z],'x',p[1]-y,[0x252628,.02,.79],100,.00091);
  }
 }
 revolve(y,z,[[-lip,R-.01],[-lip-.002,R+.001],[-lip,R+.006],[-lip+.01,R+.006],
   [-lip+.012,R-.004],[lip-.012,R-.004],[lip-.01,R+.006],[lip,R+.006],
   [lip+.002,R+.001],[lip,R-.01],[lip-.011,R-.016],[-lip+.011,R-.016],[-lip,R-.01]],rimBlack,96);
 for(const s of side){
  // Colour-matched reflective rim tape.
  band(s*(lip+.0019),y,z,R-.0082,R-.0026,.001,yellow,96);
  ring([s*lip,y,z],'x',R+.004,graphite,96);
 }
 axis(center,X,.047,.119,black,32);axis(center,X,.028,.168,iron,20);
 for(const s of side){
  axis([s*.052,y,z],X,.052,.014,cast,32);
  ring([s*.06,y,z],'x',.031,iron,32,.0038);
 }
 // Ten individually tapered cast spokes, thickened at each rim attachment.
 for(let i=0;i<10;i++){
  const a=tau*i/10-.2;
  const p=(x,u,r)=>plus(at(a,r,x),[0,-sin(a)*u,cos(a)*u]);
  const v=[],f=[];
  for(const [r,d,b] of [[.036,.035,.02],[.067,.029,.013],[.13,.021,.0086],[R-.032,.016,.0078],[R-.014,.022,.016]]){
   for(const [k,h] of [[-1,-.6],[-.74,-1],[.74,-1],[1,-.6],[1,.6],[.74,1],[-.74,1],[-1,.6]])v.push(p(k*d,h*b,r));
  }
  for(let j=0;j<4;j++)for(let k=0;k<8;k++){
   const l=8*j+k,r=8*j+(k+1)%8;f.push([l,l+8,r+8,r]);
  }
  mesh(v,f,rimBlack,true);
  for(const s of side)pipe([p(s*.029,0,.067),p(s*.022,0,.13),p(s*.0165,0,R-.031)],.0017,cast,5,2);
 }
 rod(at(.091,R-.014),at(.091,R-.043),.004,'rubber',8);
 const x=front?.065:.082;
 discBrake(at,x,front);
 if(!front){
  band(-.094,y,z,.069,.099,.007,iron,56);
  axis([-.076,y,z],X,.056,.037,cast,24);
  for(let j=0;j<6;j++){
   const a=j*tau/6;
   rod(at(a,.037,-.087),at(a+.16,.077,-.093),.012,matte,7,.015);
   bolt(at(a,.074,-.099),[-1,0,0]);
  }
  for(let i=0;i<40;i++)box(at(i*tau/40,.101,-.094),[.007,.009,.007],cast,[i*tau/40,0,0]);
 }
 part(front?'fork':'body');
 const angle=front?2.78:1.98;
 const caliper=at(angle,front?.133:.121,x+.012);
 box(caliper,[.048,.058,.103],plenum,[angle,0,0],.011);
 for(const s of side){
  const p=plus(caliper,[.021,-s*sin(angle)*.023,s*cos(angle)*.023]);
  axis(p,X,.019,.016,cast,16);fasten(plus(p,X,.008),X);
 }
 rod(caliper,at(angle,.046,.096),.012,cast,8);
 for(const s of side)bolt([s*(front?.12:.127),y,z],[s,0,0],.014);
}

function engine(){
 const caseOutline=[[-.201,.379],[-.19,.317],[-.131,.284],[-.102,.255],[.116,.246],
                    [.169,.266],[.194,.33],[.172,.409],[.107,.472],[-.122,.487],[-.173,.444]];
 casting(caseOutline,-.102,.112,plenum,.02);
 box([0,-.014,.247],[.166,.276,.048],cast,null,.014);
 for(let i=0;i<6;i++)box([0,-.126+.038*i,.222],[.157,.012,.008],plenum);
 for(const s of side){
  const e=[s,0,0];
  const panel=caseOutline.map(([y,z])=>[y*.96,.371+(z-.371)*.944]);
  const lo=s>0?.115:-.13;
  casting(caseOutline,s>0?.104:-.122,s>0?.122:-.102,black,.006);
  casting(panel,lo,lo+.019,matte,.007);
  const c=s>0?[.131,-.057,.374]:[-.132,.045,.374],r=s>0?.097:.091;
  axis(c,e,r,.038,matte,48);
  ring(plus(c,e,.018),e,r-.004,barrel,48,.0045);
  rod(plus(c,e,.019),plus(c,e,.029),r-.007,matte,40,r-.019);
  if(s<0){
   axis(plus(c,e,.031),e,.031,.01,barrel,32);
   axis(plus(c,e,.036),e,.018,.004,cast,6);
  }
  const secondary=s>0?[.135,.075,.38]:[-.134,-.133,.356];
  axis(secondary,e,s>0?.044:.071,.016,barrel,32);
  for(const [y,z] of [[-.177,.41],[-.115,.464],[.007,.465],[.115,.448],[.16,.397],[.179,.33],[.146,.273],[.006,.259],[-.104,.276],[-.16,.314],[-.18,.353]]){
   const pt=[s*.137,y,z];
   axis(pt,e,.011,.025,barrel,10);bolt(plus(pt,e,.013),e,.0057);
  }
  for(let i=0;i<3;i++){
   const p=plus(secondary,[s*.009,.042*cos(i*tau/3+.12),.042*sin(i*tau/3+.12)]);
   fasten(p,e,.0041);
  }
 }
 // Air-oil cooled J-series single. Barrel vanes are dark below the two
 // valve head, which has seven turned aluminium edges and an offset gallery.
 const p=z=>[0,.068+(z-.5)*.059,z];
 rod(p(.441),p(.711),.077,barrel,28,.082);
 for(let j=0;j<17;j++){
  const z=.475+j*.0119,wide=j>=9,c=p(z);
  const width=wide?.214:.176+j*.002,h=wide?.216:.16+j*.003;
  box(c,[width,h,.0065],barrel,null,.003);
  const w=width*.5,b=h*.5;
  const border=[[-w,-b+.029],[-w+.007,-b+.011],[-w+.029,-b],[w-.029,-b],
    [w-.007,-b+.011],[w,-b+.029],[w,b-.029],[w-.008,b-.009],[w-.024,b],
    [-w+.029,b],[-w+.009,b-.009],[-w,b-.026]];
  const line=border.map(([x,y])=>plus(c,[x,y,0]));
  tube(line,.0043,black,7,true);
  if(wide)tube(line.map(([x,y,z])=>[x*1.031,y+(y-c[1])*.032,z]),.0023,satin,6,true);
 }
 for(const s of side){
  const x=s*.098;
  rod([x,.065,.45],[x,.071,.689],.013,black,16);
  box([s*.08,.059,.699],[.066,.216,.061],black,[0,0,0],.02);
  for(const y of [-.002,.135])fasten([s*.079,y,.729],Z,.006);
  for(const u of [-.01,.151])rod([s*.07,u,.49],[s*.07,u,.671],.007,iron,10);
 }
 box(p(.701),[.192,.205,.058],black,null,.022);
 box(p(.724),[.141,.154,.021],enamel,null,.008);
 // The spark plug, fuel injector, intake and throttle-body plumbing.
 rod([.097,.099,.651],[.134,.107,.665],.011,silver,9);
 rod([.119,.104,.66],[.136,.107,.668],.014,gasket,12);
 pipe([[.136,.107,.668],[.133,.054,.706],[.113,-.021,.731],[.066,-.114,.719]],.0057,gasket);
 const a=[0,-.056,.629];
 for(const [d,r,l,m] of [[0,.035,.091,ink],[-.048,.041,.045,satin],[-.081,.049,.061,barrel]]){
  axis(plus(a,Y,d),Y,r,l,m,24);
 }
 for(const y of [-.055,-.071,-.123])ring([0,y,.629],'y',.04,darkChrome,24);
 box([.052,-.1,.615],[.085,.086,.099],cast,null,.014);
 for(let j=0;j<4;j++)box([.093,-.103,.603+j*.009],[.004,.059,.003],black);
 for(const f of side){
  const path=[[f*.089,-.171,.53],[f*.089,-.127,.562],[f*.056,-.068,.558],[f*.061,-.098,.675],[f*.056,-.161,.71]];
  pipe(path,.0046,gasket);
  axis([f*.077,-.093,.488],X,.029,.024,graphite,18);
  rod([f*.056,-.126,.504],[f*.058,-.09,.559],.006,satin,8);
 }
 axis([.113,-.17,.467],Z,.016,.057,0xc9bea6,16);
 axis([.113,-.17,.503],Z,.019,.017,iron,16);
 pipe([[.11,-.171,.443],[.117,-.18,.364],[.076,-.259,.325],[.073,-.47,.307]],.0037,ink);
}
function exhaust(){
 // Right-side black upswept muffler, separate clamp strip and heat shield.
 const headerPath=[[.063,.148,.615],[.084,.244,.615],[.107,.285,.582],[.13,.289,.54],
   [.143,.239,.387],[.151,.179,.247],[.166,.129,.201],[.17,.071,.197],[.173,-.066,.205],
   [.174,-.302,.218],[.173,-.459,.228]];
 pipe(headerPath,.0247,header,24,6);
 for(const y of [.173,.186])axis([.072,y,.615],Y,.033,.009,barrel,28);
 for(const x of [.047,.09])bolt([x,.191,.643],Y,.005);
 const end=y=>[.173,y,.227-(y+.431)*.067];
 for(const [a,b,r,t,m] of [[-.423,-.449,.035,.05,cast],[-.449,-.875,.05,.049,header],[-.875,-.919,.049,.043,matte],
  [-.919,-.926,.043,.037,header]])
  rod(end(a),end(b),r,m,40,t);
 outlet(end(-.926),.037,.067,header,iron,true);
 // A pressed return at each edge of the slotted outer heat guard.
 for(const s of side)tube(seq(12,i=>plus(end(-.432-i*.02555),[.022,0,s*.049])),.0024,header,5);
 grid(14,15,(u,v)=>{
  const a=(u-.5)*2.32;
  return plus(end(-.423-v*.283-.021*cos(a)),[.054*cos(a),0,.054*sin(a)]);
 },matte,false,false);
 for(const y of [-.592,-.443])fasten(plus(end(y),X,.054),X,.007);
 for(const y of [-.326,.001,.078]){
  const p=[.174,y,.2018-y*.055];
  ring(p,'y',.025,iron,20,.0021);fasten(plus(p,X,.024),X,.0051);
 }
 rod([.16,-.501,.231],[.12,-.551,.322],.013,cast,12);
}
function frame(){
 // Twin downtube cradle and the rising single spine beneath the tank.
 rod([0,.395,.8],[0,.325,.946],.044,enamel,22);
 pipe([[0,.371,.853],[0,.268,.833],[0,-.147,.734],[0,-.38,.63]],.038,black,20);
 for(const s of side){
  const e=[s,0,0],p=(x,y,z)=>[x*s,y,z];
  pipe([p(.032,.373,.825),p(.065,.321,.697),p(.079,.212,.421),
        p(.081,.127,.254),p(.084,.07,.21),p(.076,-.175,.207),p(.078,-.241,.247),
        p(.084,-.247,.374),p(.085,-.19,.584),p(.085,-.161,.728)],.023,black,16);
  pipe([p(.035,.369,.78),p(.079,.302,.682),p(.091,.254,.554)],.017,black,12);
  pipe([p(.077,-.167,.712),p(.124,-.368,.633),p(.142,-.505,.696),p(.117,-.631,.739),
      p(.098,-.754,.737),p(.07,-.866,.701)],.019,black,14);
  pipe([p(.089,-.217,.332),p(.127,-.405,.445),p(.135,-.502,.531),p(.134,-.529,.661)],.017,black,12);
  rod(p(.111,-.215,.353),p(.105,-.704,.301),.027,black,10);
  box(p(.108,-.481,.331),[.042,.465,.054],barrel,[.114,0,0],.008);
  box(p(.111,-.707,.314),[.035,.108,.063],barrel,null,.009);
  fasten(p(.13,-.214,.358),e,.017);
  fasten(p(.135,-.701,.314),e,.013);
  // Twin emulsion units. Variable gap between spring turns and preload ring.
  const A=p(.123,-.684,.348),B=p(.144,-.548,.666),q=t=>mix(A,B,t);
  const alpha=atan2(.136,.318);
  for(const [a,b,r,m] of [[0,.43,.026,barrel],[.44,.71,.0126,bright],[.67,1,.029,black],[.184,.204,.034,silver],[.89,.917,.033,iron]])
   rod(q(a),q(b),r,m,18);
  const spring=seq(145,i=>{
   const t=i/144,a=t*tau*8.45,u=.033*cos(a);
   return plus(q(.206+.682*(t*t*.19+t*.81)),[.033*sin(a),u*cos(alpha),-u*sin(alpha)]);
  });
  tube(spring,.0058,bright,7);
  for(let j=0;j<3;j++)rod(q(.093+j*.028),q(.11+j*.028),.028,graphite,14);
  for(const a of [A,B]){
   axis(a,X,.025,.052,black);fasten(plus(a,e,.026),e,.009);
  }
  // The foot controls on the Meteor are forward of the crank.
  const foot=[s*spec.peg[0],spec.peg[1],spec.peg[2]];
  rod(p(.076,.083,.228),p(.15,.073,.25),.016,graphite,10);
  rod(p(.149,.073,.254),p(.255,.073,.254),.014,iron,12);
  box(foot,[.098,.053,.03],gasket,null,.008);
  for(let i=0;i<7;i++)box(plus(foot,X,(i-3)*.012),[.007,.052,.005],edgeLight,null,.0013);
  fasten(p(.256,.073,.254),e,.007);
  pipe([p(.14,.075,.234),p(.159,.117,.26),p(.161,.211,.284),p(.186,.223,.285)],.009,iron,9);
  if(s>0){
   box(p(.2,.221,.287),[.066,.04,.011],matte,null,.004);
   for(let i=0;i<5;i++)box(p(.2,.205+i*.008,.294),[.06,.003,.004],iron);
  }else{
   rod(p(.163,.221,.292),p(.226,.221,.292),.012,gasket,14);
   pipe([p(.16,.091,.242),p(.164,-.048,.276),p(.181,-.073,.285)],.008,iron,10);
   box(p(.195,-.076,.287),[.055,.031,.012],gasket,null,.003);
  }
  // Folding passenger pegs hang from a tubular triangular carrier.
  pipe([p(.097,-.198,.273),p(.144,-.408,.315),p(.15,-.531,.324),
   p(.148,-.489,.421),p(.137,-.389,.497)],.012,black);
  rod(p(.152,-.518,.321),p(.225,-.509,.322),.019,gasket,12);
  fasten(p(.229,-.509,.322),e);
  rod(p(.054,-.202,.213),p(.056,-.505,.23),.009,iron);
 }
 // Left-side roller chain, steel guard and side stand.
 rod([-.094,-.13,.355],[-.094,-.703,.413],.009,iron,8);
 rod([-.094,-.131,.276],[-.094,-.709,.213],.009,iron,8);
 for(let i=0;i<43;i++){
  const f=i/42;
  for(const [a,b] of [[.355,.413],[.276,.213]]){
   const p=[-.094,-.13-.57*f,a+(b-a)*f];
   box(p,[.014,.017,.011],i%2?cast:graphite,null,.002);
   axis(p,X,.003,.016,screw,6);
  }
 }
 box([-.093,-.475,.419],[.043,.589,.04],black,[-.09,0,0],.008);
 pipe([[-.132,-.125,.22],[-.141,-.286,.232],[-.161,-.369,.252]],.01,iron,9);
 box([-.166,-.366,.25],[.043,.052,.01],cast);
}

function coachwork(){
 // Deep, long teardrop tank. A low horizontal bottom flange continues to the
 // front knee scallop. The filler cap sits just behind the high crown.
 const profile=[
  [-.18,.038,.013,.762],[-.171,.073,.038,.773],[-.137,.11,.054,.786],
  [-.071,.144,.075,.806],[.026,.178,.101,.833],[.118,.192,.119,.854],
  [.178,.193,.125,.861],[.237,.18,.118,.866],[.278,.143,.091,.87],
  [.304,.092,.058,.879],[.31,.041,.029,.881]];
 const tank=reservoir('meteor350',profile,gold,.907,58,6);
 for(const s of side){
  const theta=s<0?PI:0;
  tube(seq(69,i=>tank(i*10/68,theta-s*1.21,.0014)),.0041,undercoat,7);
 }
 const cap=[0,.153,.985];
 axis(cap,Z,.051,.009,gasket,42);axis(plus(cap,Z,.007),Z,.049,.009,bright,44);
 ring(plus(cap,Z,.012),'z',.038,darkChrome,40);
 axis(plus(cap,Z,.012),Z,.033,.004,iron,36);
 box(plus(cap,Z,.016),[.044,.01,.004],satin,null,.001);
 for(let i=0;i<6;i++)fasten([.043*cos(i*tau/6),.153+.043*sin(i*tau/6),.997],Z,.0027);

 // Rider seat and separate pillion pad, with rolled welting and side seams.
 const main=upholstery('meteor350',false,[[-.581,.105,.043,.771],[-.543,.159,.056,.768],
   [-.487,.178,.064,.731],[-.393,.178,.059,.709],[-.355,.172,.059,.706],
   [-.298,.153,.055,.718],[-.233,.117,.051,.745],[-.179,.09,.045,.766],
   [-.171,.065,.025,.786]],saddle,.666,40,5);
 const pad=upholstery('meteor350',true,[[-.875,.07,.022,.785],[-.847,.124,.039,.792],[-.782,.143,.043,.796],
   [-.61,.147,.046,.795],[-.565,.139,.042,.793],[-.542,.115,.031,.788]],seatCover,.57,40,5);
 for(const s of side){
  const a=s<0?PI:0,e=[s,0,0];
  tube(seq(65,i=>main(i/8,a+s*.76,.001)),.0021,piping,6);
  tube(seq(51,i=>pad(i/10,a+s*.68,.001)),.00162,seam,5);
  tube(seq(35,i=>main(1+i*.083,a+s*(1-i*.061),.0017)),.0015,seam,6);
  // Pillion side grips are isolated from the Fireball's low, bare tail.
  pipe([[s*.13,-.547,.72],[s*.163,-.597,.772],[s*.171,-.715,.775],
   [s*.155,-.857,.777],[s*.12,-.886,.777]],.012,black,12);
  rod([s*.108,-.774,.728],[s*.161,-.75,.774],.013,iron);
  fasten([s*.152,-.774,.749],e,.007);
  // Sculpted triangular toolboxes sit just within the surrounding frame.
  const panel=shell([[-.499,.014,.015,.563,s*.099],[-.472,.037,.046,.561,s*.104],
   [-.406,.046,.074,.557,s*.107],[-.366,.052,.087,.554,s*.108],
   [-.311,.058,.099,.562,s*.108],[-.274,.059,.108,.575,s*.105],
   [-.232,.049,.097,.603,s*.105],[-.191,.034,.038,.647,s*.094],
   [-.185,.019,.014,.656,s*.088]],obsidian,.662,32,4);
  tube(seq(41,i=>panel(.44+i*.175,a+s*1.31,.002)),.0034,graphite,7);
  tube(seq(40,i=>panel(.56+i*.173,a-s*.88,.0015)),.0029,black,5);
  fasten([s*.119,-.32,.434],e,.013);
 }
}
function guards(front){
 const y=front?.7:-.7,z=front?.3313:.3139;
 const start=front?-1.56:-1.13,end=front?.428:1.28,R=front?.363:.396;
 const w=front?.068:.102;
 function pt(t,s,d=0){
  const a=start+(end-start)*t+.048*(1-2*t)*(2*s-1)**2;
  const b=(s-.5)*2.71,r=R-(front?.057:.094)*(1-cos(b))+d+.0032*cos(PI*(s-.5))**12;
  return [w*sin(b),y+r*sin(a),z+r*cos(a)];
 }
 grid(24,58,(u,v)=>pt(v,u),front?obsidian:enamel,false,false);
 for(const s of side){
  const e=[s,0,0],k=s>0?1:0;
  tube(seq(52,i=>pt(i/51,k)),.0046,black,6);
  if(front){
   for(const t of [.515,.747]){
    const a=pt(t,k),b=[s*.095,.606,.537];
    rod(a,b,.009,iron);fasten(a,e,.0054);
   }
  }else{
   pipe([[s*.089,-.477,.633],[s*.101,-.623,.685],[s*.1,-.739,.695],
    [s*.099,-.871,.634],[s*.088,-.998,.533]],.01,black);
   for(const u of [-.581,-.773])fasten([s*.113,u,.715],e,.009);
  }
 }
 for(const t of [0,1])tube(seq(25,i=>pt(t,i/24)),.0037,graphite,7);
}
function blinkers(front){
 const y=front?.456:-1.026,z=front?.894:.536,d=front?1:-1;
 for(const s of side){
  const pt=(x,l=0)=>[s*x,y+d*l,z];
  rod(pt(front?.091:.036),pt(.178),.011,black,12);
  for(let j=0;j<3;j++)axis(pt(.124+.006*j),X,.014,.004,gasket,10);
  ell(pt(.178),[.032,.044,.033],obsidian,22,10);
  axis(pt(.178,.027),Y,.033,.011,iron,32);
  axis(pt(.178,.035),Y,.031,.006,'amber',32);
  ring(pt(.178,.039),'y',.03,'amber',28,.002);
  ell(pt(.178,.038),[.026,.008,.026],[0xff8617,.29,.201],20,8);
  for(const h of [-.02,-.01,0,.01,.02])axis(plus(pt(.178,.045),X,h),Z,.00092,.033,0xe97715,5);
 }
}
function tail(){
 const C=spec.tail,q=d=>plus(C,Y,d);
 rod([0,-.854,.646],q(.029),.039,black,18,.03);
 rod(q(.098),q(.012),.022,obsidian,36,.049);
 axis(q(.011),Y,.051,.012,bright,48);
 axis(q(.001),Y,.048,.01,'tail',44);
 ring(q(-.005),'y',.04,'brake',44,.005);
 ell(q(-.005),[.034,.009,.034],'tail',32,8);
 for(let j=0;j<13;j++){
  const a=tau*j/13;
  axis(plus(q(-.013),[.031*cos(a),0,.031*sin(a)]),Y,.0038,.003,'brake',8);
 }
 const ang=.209,rot=[-ang,0,0],n=[0,-cos(ang),sin(ang)],up=[0,sin(ang),cos(ang)];
 const P=[0,-1.07559,.447];
 box(P,[.219,.016,.122],black,rot,.006);
 box(plus(P,n,.009),[.209,.004,.109],paper,rot,.0018);
 text('HJ-736',plus(P,n,.0117),.043,black,n,up);
 for(const s of side){
  const a=plus(P,X,s*.077);
  rod([s*.064,-.985,.566],plus(a,n,-.014),.01,iron);
  fasten(plus(plus(a,n,.013),up,.042),n,.005);
 }
 // Number plate light, black mud flap and a separate red reflector.
 box([0,-1.038,.53],[.115,.059,.036],enamel,rot,.008);
 box([0,-1.047,.511],[.078,.035,.005],'reverse',rot);
 box(plus(P,up,-.084),[.08,.012,.053],black,rot,.004);
 box(plus(plus(P,up,-.084),n,.009),[.072,.006,.042],'tail',rot,.002);
 blinkers(false);
}
function forks(){
 const rail=z=>.7-.47*(z-.3313),normal=[0,-sin(spec.rake),cos(spec.rake)];
 for(const z of [.77,1.001]){
  const offset=z>.9?.004:.036,depth=z>.9?.075:.122;
  box([0,rail(z)-offset,z],[.242,depth,.037],black,[spec.rake,0,0],.011);
  for(const s of side)fasten([s*.121,rail(z)-offset,z],[s,0,0]);
 }
 rod([0,.348,.922],[0,.318,1.007],.032,cast,24);
 for(const s of side){
  const p=z=>[s*.098,rail(z),z];
  wiper(p(.623),normal,.0205);
  for(const [l,h,r,t,m] of [[.305,.371,.025,.032,black],[.371,.596,.032,.033,obsidian],
   [.596,.607,.035,.035,cast],[.607,.623,.034,.028,gasket],[.623,.789,.0205,.0205,bright],
   [.767,.981,.034,.035,black],[.981,1.012,.03,.03,graphite],[1.012,1.023,.026,.026,cast]])
   rod(p(l),p(h),r,m,24,t);
  for(const z of [.341,.598,.616,.77,.982,1.012])ring(p(z),normal,z>.99?.029:.033,graphite,28);
  fasten(p(1.024),normal,.015);
  const patch=plus(p(.478),X,s*.032);
  box(patch,[.01,.044,.124],cast,[spec.rake,0,0],.0049);
  box(plus(patch,X,s*.006),[.006,.034,.109],'amber',[spec.rake,0,0],.002);
  for(let i=0;i<8;i++)axis(plus(plus(patch,X,s*.009),normal,(i-3.5)*.012),[0,.904,.425],.0017,.024,0xe89521,5);
  const center=[s*.095,.497,.894];
  rod(p(.89),center,.021,cast);bolt(center,[s,0,0],.009);
 }
 pipe([[.108,.563,.387],[.117,.514,.421],[.118,.529,.55],[.116,.491,.654],[.11,.381,.815],
  [.107,.363,.961],[.18,.304,1.022]],.004,ink);
}
function headlight(){
 const H=spec.head,P=y=>plus(H,Y,y);
 ell(P(-.093),[.101,.089,.1],obsidian,40,16);
 rod(P(-.09),P(-.036),.1,black,48,.103);
 rod(P(-.036),P(-.009),.104,bright,56,.102);
 // Recess the reflecting bowl inside the alloy nacelle.
 axis(P(-.009),Y,.089,.005,iron,56);
 ring(P(-.01),'y',.098,bright,60,.0055);
 grid(48,2,(u,v)=>plus(P(-.01+v*.018),[.096*cos(u*tau),0,.096*sin(u*tau)]),bright,true);
 ring(P(.004),'y',.085,'head',56,.0057);
 ring(P(.006),'y',.093,ink,52,.003);
 reflector(P(.013),.077,.017,29,false);
 for(const s of side)fasten(plus(P(-.022),X,s*.104),[s,0,0],.0057);
 blinkers(true);
}

function cockpit(){
 for(const [x,y,z,r,tilt] of spec.dials){
  const A=[0,-cos(tilt),sin(tilt)],P=h=>plus([x,y,z],A,h);
  rod(P(-.076),P(-.014),r*.71,black,44,r+.006);
  axis(P(-.013),A,r+.006,.014,obsidian,48);
  axis(P(-.006),A,r+.005,.008,bright,52);
  axis(P(-.002),A,r+.001,.003,ink,56);
  ring(P(-.0005),A,r+.0021,bright,56,.0025);
  rod(P(-.052),[x*.72,.38,.991],.012,iron,10);
 }
 // Ignition barrel and real key below the clock and the Tripper pod.
 const front=[0,-.52,.854],A=[.033,.365,1.018],v=[0,.854,.52];
 axis(A,front,.029,.026,black,28);
 axis(plus(A,front,.015),front,.022,.004,silver,28);
 axis(plus(A,front,.018),front,.016,.003,cast,24);
 box(plus(A,front,.032),[.006,.027,.032],gasket,[.541,0,0],.002);
 ring(plus(A,front,.041),'x',.013,bright,24,.0012);
 text('OFF',plus(plus(A,v,.022),front,.014),.007,paper,front,v);
 text('ON',plus(plus(A,X,.022),front,.015),.006,paper,front,v);
 const clamp=[0,.33,1.029];
 axis(clamp,X,.012,.155,darkChrome,22);
 for(const s of side){
  const e=[s,0,0],p=plus(clamp,X,s*.058);
  rod(plus(p,[0,.024,-.043]),p,.022,black,20);
  box(p,[.034,.063,.036],barrel,[.29,0,0],.008);
  for(const t of side)fasten(plus(p,[0,.021*t,.018+.006*t]),Z,.0059);
  const grip=[s*spec.grip[0],spec.grip[1],spec.grip[2]],d=[s*spec.gripAxis[0],...spec.gripAxis.slice(1)];
  const g=t=>plus(grip,d,t);
  // Swept bar with slightly dropped tips, ring-pattern rubber and heavy ends.
  pipe([p,[s*.081,.327,1.029],[s*.119,.289,1.04],[s*.169,.235,1.082],
       [s*.193,.22,1.089],g(-.098),g(-.061)],.0119,iron,14);
  if(s>0)part('twist');
  rod(g(-.068),g(.061),.0169,gasket,22);
  for(let j=0;j<23;j++)rod(g(-.064+j*.0054),g(-.061+j*.0054),.0176,edgeLight,16);
  for(const [a,b,r,m] of [[-.068,-.061,.021,gasket],[.054,.059,.019,gasket]])
   rod(g(a),g(b),r,m,22);
  part('fork');
  for(const [a,b,r,m] of [[.059,.0698,.017,matte],[.0698,.0719,.015,iron]])
   rod(g(a),g(b),r,m,22);
  fasten(g(.0656),d,.005);
  // Period rotary switchgear. Red kill/run switch on right, lighting on left.
  const yaw=-s*.241;
  const centre=g(-.095),out=[-s*.239,-.971,0],h=(y,z)=>plus(plus(centre,out,y),Z,z);
  box(centre,[.055,.061,.071],cast,yaw,.012);
  axis(centre,d,.036,.045,barrel,22);
  axis(h(.026,.01),out,.023,.016,ink,24);
  const knob=s>0?[0xb41816,.26,.257]:0x383a3a;
  axis(h(.037,.01),out,.018,.009,knob,24);
  box(h(.043,.011),[.011,.006,.034],knob,[0,-s*.44,yaw],.0027);
  axis(h(.031,-.019),out,.011,.013,gasket,16);
  text(s>0?'START':'HORN',h(.039,-.019),.0043,paper,out);
  text(s>0?'RUN':'HI',h(.033,.032),.006,paper,out);
  for(const t of side)fasten(plus(h(0,.035),d,t*.016),Z,.003);
  // Levers, master-cylinder reservoir, electrical loom and braided lines.
  const hinge=[s*.233,.261,1.081],tip=[s*.389,.236,1.058];
  rod(g(-.13),hinge,.014,cast);
  fasten(plus(hinge,Z,.012),Z,.008);
  handLever(s,[hinge,[s*.256,.273,1.077],[s*.316,.262,1.071],tip],.0075,barrel,10);
  ell(tip,[.011,.011,.011],graphite,14,7);
  part('fork');
  for(const dz of [0,.018])pipe([[s*.244,.237,1.081+dz],[s*.224,.276,1.063+dz],
    [s*.19,.342,1.037+dz],[s*.112,.375,1.013+dz],[s*.072,.399,.939+dz],
    [s*.055,.418,.823+dz],[s*.042,.369,.732+dz]],.0042,gasket);
  if(s>0){
   box([.203,.258,1.103],[.067,.047,.052],black,yaw,.006);
   box([.203,.258,1.129],[.069,.048,.008],barrel,yaw,.003);
   for(const k of side)fasten([.203+.023*k,.258-.006*k,1.133],Z,.0035);
   axis([.202,.234,1.099],Y,.009,.004,glass,16);
   ring([.202,.232,1.099],'y',.008,black,16);
  }else box([-.214,.213,1.057],[.045,.042,.031],gasket,null,.005);
  // Black rounded backs and a separate lens plane mounted by the game.
  const M=[s*spec.mirror[0],spec.mirror[1],spec.mirror[2]];
  const stalk=[s*.222,.212,1.101];
  axis(stalk,Z,.013,.045,barrel,12);
  axis(plus(stalk,Z,.02),Z,.011,.012,iron,6);
  pipe([stalk,[s*.228,.211,1.147],[s*.251,.208,1.169],
   [s*.35,.185,1.224],[s*.387,.179,1.236]],.0061,black,10);
  axis(plus(M,Y,.013),Y,.057,.021,black,42);
  ell(plus(M,Y,.023),[.056,.016,.056],obsidian,36,12);
  ring(plus(M,Y,.0021),'y',.0557,black,44,.0033);
  ring(plus(M,Y,.001),'y',.053,iron,46,.0012);
 }
}
export function build(id='meteor350'){
 if(id!=='meteor350')throw Error('Unexpected Meteor variant '+id);
 wheel(true);wheel(false);
 part('body');frame();engine();exhaust();coachwork();guards(false);tail();
 part('fork');forks();guards(true);headlight();cockpit();
 return spec;
}

