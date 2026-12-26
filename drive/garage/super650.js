import {handLever} from './forms.js';
import {press,upholstery as formedSeat,outlet,ledOptic,rimTurn,wiper,pressedCover} from './retro26forms.js';
// Royal Enfield Super Meteor 650, Interstellar Green. Coordinates are metres:
// +X right, +Y forward, +Z up; the origin is midway between wheel contacts.
// Dimensions use the 2024 technical sheet. Profile and contact points are
// scaled estimates from side and rear three-quarter views of a stock bike.
import {part,box,rod,ell,torus,tube,mesh,text,PI,sin,cos,abs,sqrt,hypot,tau,
 side,X,Y,Z,graphite,enamel,iron,cast,silver,satin,bright,ink,seatCover,piping,
 edgeLight,glass,gasket,seq,plus,mix,axis,bolt,curve,pipe,grid,shell,revolve,band} from './forms.js';
import {trialDetail} from '../ride/closeup.js';

const olive=[0x466752,.52,.195],dark=[0x0b1216,.36,.166],shade=[0x101417,.42,.315],
 gold=[0xe3ad44,.58,.227],champagne=[0xd9c492,.55,.24],cream=[0xc4b99e,.02,.57],
 satinBlack=[0x222427,.26,.46],gun=[0x44464a,.63,.32],charcoal=[0x25282c,.62,.34],
 polished=[0xf3f6f8,.87,.126],alloy=[0xbfc0bb,.68,.25],groove=[0x0c0d0d,.01,.88];
// The fork has 27.6° rake, a 119 mm trail, and a 47.5 mm normal offset.
const rake=27.6*PI/180,dir=[0,-sin(rake),cos(rake)],dims={
 wheelbase:1.5,radii:[.3313,.3232],axis:[0,.422,.854],rake,
 head:[0,.614,.933],tail:[0,-1.027,.712],seat:[0,-.364,.740],
 grip:[.372,.188,1.091],gripAxis:[.888,-.450,-.092],peg:[.232,.185,.276],
 mirror:[.422,.186,1.274,.052],
 dials:[[-.048,.461,1.075,.057,.92],[.064,.46,1.074,.037,.92]]
};
const unit=v=>{const k=1/hypot(...v);return v.map(n=>n*k)};
const sub=(a,b)=>plus(a,b,-1);
const neg=v=>v.map(x=>-x);
const hex=(p,n,r=.005)=>{axis(p,n,r*1.25,.0022,iron);axis(plus(p,n,.0025),n,r,.004,alloy,6);axis(plus(p,n,.00461),n,r*.48,.0004,ink,6)};
function casing(outline,a,b,m,bevel=.006){
 const n=outline.length,c=outline.reduce((q,p)=>plus(q,p,1/n),[0,0]),lo=Math.min(a,b),hi=Math.max(a,b);
 if(outline.reduce((q,[y,z],i)=>q+y*outline[(i+1)%n][1]-z*outline[(i+1)%n][0],0)<0)outline=[...outline].reverse();
 const pts=[],faces=[];
 for(const [x,h] of [[lo,1],[lo+bevel,0],[hi-bevel,0],[hi,1]]){
  for(const [y,z] of outline){
   const f=h*bevel/hypot(c[0]-y,c[1]-z);
   pts.push([x,y+(c[0]-y)*f,z+(c[1]-z)*f]);
  }
 }
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){
  const p=j*n+i,r=j*n+(i+1)%n;
  faces.push([p,r,r+n,p+n]);
 }
 mesh(pts,faces,m,true);
 mesh(pts,[seq(n,i=>n-1-i),seq(n,i=>3*n+i)],m);
}
function tyre(y,z,front){
 const w=front?.05:.075,r=front?.2413:.2032,d=front?.041:.059;
 const crown=a=>z-d+d*sqrt(Math.max(0,1-a*a));
 const section=[[-w*.65,r-.007],[-w*.927,r+.017],[-w*.994,r+.037],
  ...seq(25,i=>{const a=PI*(i/24-.5);return [w*sin(a),z-d+d*cos(a)]}),
  [w*.994,r+.037],[w*.927,r+.017],[w*.65,r-.007]];
 revolve(y,z,section,'tire',104);
 const road=(u,t,h=0)=>[w*u,y+(crown(u)+h)*cos(t),z+(crown(u)+h)*sin(t)];
 for(const s of side){
  torus([s*w*.981,y,z],r+.035,.0016,edgeLight,'x',86,5);
  torus([s*w*.925,y,z],r+.017,.0017,shade,'x',86,5);
  // Arched, swept rain grooves with staggered shoulder sipes.
  for(let i=0;i<36;i++){
   const a=(i+.25*s)*tau/36;
   const slot=(path,d)=>{
    const steps=curve(path,2);
    grid(2,steps.length-1,(u,v,j,k)=>road(steps[k][0]*s,a+steps[k][1]+d*(j-1),.00096-.00051*abs(j-1)),groove,s<0,false);
   };
   slot([[.917,.006],[.868,.029],[.655,.041],[.326,.086],[.164,.128]],front?.006:.009);
   slot([[.685,.1],[.433,.128],[.285,.152]],.0043);
   if(i%3===0){
    const p=road(s*.978,a+.041);
    rod(p,plus(p,[s,.22*cos(a),.22*sin(a)],.0023),.0006,edgeLight,4);
   }
  }
  if(front)revolve(y,z,[[s*.004,crown(.08)+.0006],[s*.007,crown(.14)+.0006]],groove,104);
 }
}
// Drilled discs. Each cell connects its inner bore to both machined faces,
// leaving real through-holes around the circumference.
function disc(x,y,z,R,front){
 const N=front?28:24,bore=R-.033,vertices=[],plates=[],walls=[];
 const at=(r,a,d=0)=>[x+d,y+r*cos(a),z+r*sin(a)];
 for(let j=0;j<2;j++)for(let i=0;i<N;i++){
  const a=(i+j*.4)*tau/N,r=bore+.0165*(j+.5),h=vertices.length;
  for(const s of side)for(let k=0;k<12;k++){
   const t=k*tau/12,c=cos(t),l=sin(t),f=1/Math.max(abs(c),abs(l));
   vertices.push(at(r+.00825*c*f,a+PI*l*f/N,s*.0028),
    [x+s*.0028,y+r*cos(a)+.0037*cos(t+a),z+r*sin(a)+.0037*sin(t+a)]);
  }
  for(let k=0;k<12;k++){
   const v=h+k*2,w=h+(k+1)%12*2;
   plates.push([v,v+1,w+1,w],[v+24,w+24,w+25,v+25]);walls.push([v+1,v+25,w+25,w+1]);
  }
 }
 mesh(vertices,plates,alloy);mesh(vertices,walls,iron);
 for(const radius of [R,bore])revolve(y,z,[[x-.0028,radius],[x+.0028,radius]],satin,80);
 band(x,y,z,.044,.067,.007,iron,52);
 band(x,y,z,bore-.012,bore,.006,gun);
 for(let i=0;i<6;i++){
  const a=tau*i/6-.3;
  for(const s of side)rod(at(.055,a),at(bore-.006,a+s*.235),.011,iron,9,.012);
  hex(at(.061,a,.004),X,.0076);
  for(const d of [-.235,.235]){
   axis(at(bore-.006,a+d,.004),X,.0075,.003,silver,14);
   axis(at(bore-.006,a+d,.0057),X,.003,.001,ink,9);
  }
 }
 band(x+.007,y,z,.027,.054,.002,shade,54);
 for(let i=0;i<46;i++){
  const a=i*tau/46;
  rod(at(.035,a,.008),at(.049,a,.008),.0016,silver,4);
 }
}
function wheel(front){
 const y=front?.75:-.75,z=dims.radii[front?0:1],R=front?.2413:.2032,w=front?.036:.057;
 const pt=(a,r,x=0)=>[x,y+r*cos(a),z+r*sin(a)];
 part(front?'front':'rear');
 tyre(y,z,front);
 rimTurn(y,z,w,R*2);
 revolve(y,z,[[-w,R-.011],[-w-.001,R],[-w+.001,R+.006],[-w+.007,R+.006],[-w+.009,R],
  [w-.009,R],[w-.007,R+.006],[w-.001,R+.006],[w+.001,R],[w,R-.011],
  [w-.004,R-.016],[w-.013,R-.018],[-w+.013,R-.018],[-w+.004,R-.016],[-w,R-.011]],charcoal,88);
 for(const s of side){
  torus([s*w,y,z],R-.007,.002,graphite,'x',80,5);
  axis([s*.051,y,z],X,.061,.013,cast,28);
 }
 axis([0,y,z],X,.052,.134,cast,34);
 axis([0,y,z],X,.03,front?.165:.201,satinBlack,24);
 // Five broad cast ribs alternating with five slender reinforcing spokes.
 for(let j=0;j<10;j++){
  const a=tau*j/10+.17,wide=j%2===0,n=[0,-sin(a),cos(a)];
  const path=[.042,.09,R*.81,R-.012];
  const b=wide?.0156:.0067,D=front?.015:.022;
  const f=(k,s,t)=>{
   const width=[1.69,1.13,.85,1.09][k]*b,depth=[1.74,1.12,.96,1.02][k]*D;
   return plus(pt(a,path[k],s*depth),n,t*width);
  };
  const v=[],faces=[];
  for(let k=0;k<4;k++)for(const [s,t] of [[1,-1],[1,1],[-1,1],[-1,-1]])v.push(f(k,s,t));
  for(let k=0;k<12;k++){const p=(k%4===3?k-3:k+1);faces.push([k,k+4,p+4,p])}
  mesh(v,faces,wide?cast:gun);
  if(wide)for(const s of side){
   for(const t of side)tube(seq(4,k=>f(k,s,t*.76)),.0019,graphite,5);
   tube(seq(4,k=>f(k,s*1.005,0)),.0031,shade,5);
  }
 }
 rod(pt(.41,R-.015),pt(.41,R-.046),.0038,gasket,8);
 const x=front?.069:.089;
 disc(x,y,z,front?.16:.15,front);
 if(!front){
  band(-.099,y,z,.079,.103,.007,gun);
  for(let j=0;j<6;j++){
   const a=tau*j/6;
   rod(pt(a,.043,-.098),pt(a+.18,.083,-.099),.014,gun,9);
   hex(pt(a+.11,.069,-.11),neg(X),.006);
  }
  for(let j=0;j<42;j++){
   const a=tau*j/42;
   box(pt(a,.104,-.099),[.007,.009,.014],satin,[a,0,0]);
  }
 }
 part(front?'fork':'body');
 const a=front?2.86:1.63,C=pt(a,front?.146:.139,x+.011);
 box(C,[.053,.066,.103],satinBlack,[a,0,0],.013);
 for(const s of side){
  const p=plus(C,[.024,-sin(a)*s*.021,cos(a)*s*.021]);
  axis(p,X,.020,.012,iron,20);hex(plus(p,X,.007),X);
 }
 for(const s of side){
  axis([s*.112,y,z],X,.025,.016,graphite,20);
  axis([s*.122,y,z],X,.017,.005,alloy,20);
  hex([s*.125,y,z],[s,0,0],.011);
 }
}

// Shared crankcase, twin barrels, finned black block and machined cylinder head.
// The alternator cover on the left is smaller than the clutch dome on the right.
function motor(){
 const rake=.152;
 const foot=[0,.029,.455],vertical=[0,sin(rake),cos(rake)],forward=[0,cos(rake),-sin(rake)];
 const pt=(x,h,y=0)=>plus(plus(plus(foot,X,x),vertical,h),forward,y);
 const caseOutline=[[-.192,.33],[-.162,.407],[-.101,.455],[.071,.473],[.156,.426],[.18,.358],[.127,.245],[-.075,.22],[-.154,.25]];
 casing(caseOutline,-.147,.147,silver,.019);
 box([0,-.007,.205],[.231,.249,.104],cast,null,.017);
 for(let i=0;i<7;i++)box([0,.066-.026*i,.157],[.213,.012,.018],gun,null,.004);
 axis([0,-.035,.146],Z,.012,.014,satin,6);
 const RH=[[-.193,.369],[-.166,.435],[-.104,.468],[.012,.471],[.105,.453],[.172,.397],[.169,.33],[.138,.272],[.052,.229],[-.068,.235],[-.132,.257],[-.179,.313]];
 const LH=[[-.087,.253],[-.104,.327],[-.103,.416],[-.081,.471],[-.033,.482],[.025,.451],[.11,.446],[.162,.411],[.173,.366],[.151,.303],[.112,.246],[.037,.221],[-.034,.224]];
 for(const s of side){
  const outline=s>0?RH:LH,N=[s,0,0];
  casing(outline,s*.134,s*.169,shade,.012);
  casing(outline,s*.156,s*.19,gun,.014);
  for(const [y,z] of outline)hex([s*.181,y*.948,.351+(z-.351)*.938],N,.0058);
  const y=s>0?-.052:.068,z=s>0?.354:.345;
  ell([s*.167,y,z],[.032,.122,.104],gun,35,12);
  if(s<0){
   casing([[-.21,.237],[-.226,.287],[-.218,.384],[-.174,.412],[-.098,.416],[-.072,.389],[-.072,.309],[-.113,.239]],-.169,-.093,gun,.012);
   axis([-.197,y,z],N,.029,.013,alloy,30);
   axis([-.204,y,z],N,.015,.003,gun,24);hex([-.206,y,z],N,.006);
   pipe([[-.134,-.199,.352],[-.18,-.185,.316],[-.177,-.145,.242],[-.175,-.005,.236]],.006,charcoal);
  }else{
   const plug=[.186,.022,.273];
   axis(plug,X,.018,.014,shade,20);
   axis(plus(plug,X,.008),X,.012,.004,champagne,20);hex(plus(plug,X,.012),X);
   rod([.117,-.052,.447],[.176,-.059,.476],.013,alloy,17);
   pipe([[.176,-.059,.476],[.181,-.058,.501],[.163,-.094,.529]],.004,shade);
  }
 }
 // 78 mm bores. Bolts and rubber buffers span the polished edges of the fins.
 for(const s of side)rod(pt(s*.065,-.029),pt(s*.065,.213),.061,shade,26);
 box(pt(0,-.016),[.214,.136,.059],gun,[-rake,0,0],.009);
 axis(pt(0,-.014),X,.045,.237,cast,18);
 box(pt(0,.11),[.256,.127,.211],satinBlack,[-rake,0,0],.018);
 for(let i=0;i<16;i++){
  const h=.009+i*.0122,upper=i>=8;
  const wid=i<3?.227+i*.013:i>12?.298-.008*(i-12):.291;
  const depth=i<3?.121+.014*i:upper?.183:.165;
  box(pt(0,h),[wid,depth,.005],upper?alloy:charcoal,[-rake,0,0],.0023);
  if(upper)for(const s of side)for(const u of side){
   box(pt(s*(wid*.5-.002),h,u*.071),[.006,.007,.0054],ink,[-rake,0,0]);
  }
 }
 for(const s of side){
  const N=[s,0,0];
  for(const u of side){
   rod(pt(s*.121,.006,u*.073),pt(s*.121,.206,u*.073),.0052,cast,10);
   for(let i=1;i<10;i++)box(pt(s*.139,.004+.0123*i,u*.051),[.011,.013,.009],satinBlack,[-rake,0,0],.002);
  }
  for(let j=0;j<3;j++){
   const A=pt(s*.141,.12,.057-j*.022);
   box(A,[.014,.004,.034],silver,[-rake,0,0]);
  }
  const P=pt(s*.136,.167);
  axis(P,N,.017,.036,iron,18);axis(plus(P,N,.016),N,.013,.016,satinBlack,14);
  pipe([plus(P,N,.025),pt(s*.162,.202),pt(s*.148,.25),pt(s*.107,.271,-.071),pt(s*.082,.273,-.123)],.008,ink,9);
  axis(pt(s*.16,.163),vertical,.013,.055,gasket,14);
 }
 // Rocker cover and end lobes.
 box(pt(0,.209),[.271,.169,.046],gun,[-rake,0,0],.012);
 for(const u of side)axis(pt(0,.198,u*.036),X,.052,.265,gun,36);
 box(pt(0,.234),[.209,.15,.028],gun,[-rake,0,0],.008);
 for(const s of side)for(const u of side){
  hex(pt(s*.089,.25,u*.056),vertical,.0063);
  hex(pt(s*.14,.202,u*.057),[s,0,0],.0039);
 }
 // Twin throttle bodies and chrome-slotted port covers below the tank.
 for(const s of side){
  const x=s*.083;
  axis([x,-.063,.609],Y,.045,.191,gasket,26);
  for(const y of [-.105,-.054,-.032])axis([x,y,.609],Y,.049,.012,alloy,24);
  box([x,-.096,.645],[.072,.068,.078],iron,[-.3,0,0],.009);
  shell([[-.142,.033,.041,.625,s*.119],[-.127,.039,.056,.623,s*.114],[-.078,.036,.066,.628,s*.114],[-.021,.017,.053,.631,s*.132]],polished,.62,20,3);
  for(let i=0;i<4;i++){
   const p=[s*.152,-.081,.584+i*.028];
   box(p,[.007,.085,.012],shade,[-.025,0,0],.003);
   box(plus(p,Z,.007),[.008,.08,.0025],bright);
  }
  pipe([[x,-.047,.666],[x,-.04,.708],[x,.039,.733],[s*.055,.309,.743]],.0061,ink);
 }
 // Front oil cooler, transverse ribs, hose fittings and return lines.
 const cr=[0,.344,.6],a=.236;
 const C=(x,z,d=0)=>plus(cr,[x,z*sin(a)+d*cos(a),z*cos(a)-d*sin(a)]);
 box(cr,[.175,.035,.209],shade,[-a,0,0],.007);
 for(let i=0;i<20;i++)box(C(0,-.09+.0094*i,.0175),[.148,.007,.0035],graphite,[-a,0,0]);
 for(const s of side){
  rod(C(s*.081,-.091),C(s*.081,.096),.011,shade);
  for(const t of side)hex(C(s*.081,t*.084,.013),[0,cos(a),-sin(a)]);
  pipe([C(s*.058,-.099),[s*.074,.311,.465],[s*.13,.24,.452],[s*.144,.185,.374]],.008,ink,10);
  axis(C(s*.058,-.1),[0,sin(a),cos(a)],.011,.022,alloy,6);
 }
}
function exhaust(){
 for(const s of side){
  // Twin downpipes merge into the equaliser box below the crankcase, then
  // curve outboard into parallel, polished, round-ended silencers.
  const h=[s*.083,.18,.572];
  rod([s*.083,.098,.584],h,.039,iron,22,.029);
  axis(plus(h,Y,-.025),Y,.034,.012,satin,22);
  axis(h,Y,.039,.03,iron,26);
  axis(plus(h,Y,.015),Y,.038,.012,bright,26);
  for(const t of side)bolt(plus(h,[t*.035,.022,0]),Y);
  pipe([h,[s*.108,.262,.564],[s*.124,.314,.528],[s*.131,.34,.468],[s*.136,.322,.382],
   [s*.147,.283,.273],[s*.151,.247,.211],[s*.154,.178,.185],[s*.156,.119,.185]],.0248,polished,20,6);
  axis([s*.154,.005,.183],Y,.033,.287,bright,34);
  axis([s*.154,.005,.184],Y,.031,.30,polished,32);
  for(const u of side){
   const p=[s*.189,.005+u*.088,.184];
   axis(p,[s,0,0],.011,.005,gun,14);hex(plus(p,[s,0,0],.004),[s,0,0],.006);
  }
  pipe([[s*.155,-.125,.184],[s*.158,-.19,.188],[s*.169,-.272,.214],[s*.187,-.356,.232],[s*.19,-.492,.235]],.025,polished,18);
  const nozzle=t=>[s*.19,-.425-t,.231+t*.029];
  for(const [a,b,r,u] of [[0,.054,.029,.051],[.054,.49,.051,.051],[.49,.539,.051,.05],
   [.539,.56,.05,.044],[.56,.571,.044,.031],[.571,.576,.031,.027]])
   rod(nozzle(a),nozzle(b),r,polished,36,u);
  for(const f of [.053,.49,.57])torus(nozzle(f),f===.57?.031:.051,.0015,satin,'y',44,6);
  outlet(nozzle(.576),.027,.029,polished,gun,true);
  const trim=[[-.767,.304],[-.524,.302],[-.49,.282],[-.495,.251],[-.689,.25],[-.764,.281]];
  pressedCover(trim,s,.212,.238,.006,polished,alloy);
  for(const y of [-.696,-.543])hex([s*.241,y,.279],[s,0,0],.006);
 }
 axis([0,-.091,.186],X,.031,.302,satinBlack,20);
 box([0,-.198,.179],[.198,.218,.071],cast,null,.014);
}
function frame(){
 const axisP=dims.axis;
 axis(axisP,dir,.046,.174,charcoal,24);
 pipe([axisP,[0,.357,.813],[0,.168,.755],[0,-.097,.743],[0,-.248,.64]],.029,enamel,16);
 for(const s of side){
  const P=(y,z,x=.108)=>[s*x,y,z],N=[s,0,0];
  pipe([P(.409,.803,.039),P(.307,.682,.079),P(.233,.456,.105),P(.198,.279,.127),P(.147,.201,.132),
   P(-.066,.182,.131),P(-.229,.212,.121),P(-.297,.293,.114)],.019,shade,13,5);
  pipe([P(.394,.773,.063),P(.268,.73,.08),P(-.138,.699,.099),P(-.318,.632),P(-.476,.557),P(-.495,.486),
   P(-.426,.42),P(-.257,.296),P(-.202,.227)],.0178,satinBlack,14);
  pipe([P(-.277,.648),P(-.393,.637),P(-.556,.66,.121),P(-.769,.694,.117),P(-.96,.59,.114)],.013,cast,10);
  pipe([P(-.103,.705),P(-.145,.439),P(-.244,.215)],.0134,enamel);
  casing([[-.576,.653],[-.462,.638],[-.39,.607],[-.506,.539]],s*.092,s*.132,gun);
  for(const y of [-.556,-.486])hex(P(y,.614,.138),N,.009);
  // Pivot, swingarm and passenger footrest bracket.
  axis(P(-.258,.271,.114),X,.035,.053,gun,18);hex(P(-.258,.271,.148),N,.012);
  pipe([P(-.258,.278,.085),P(-.392,.331,.104),P(-.661,.331,.105),P(-.751,.321,.106)],.024,cast,11);
  casing([[-.775,.295],[-.56,.299],[-.552,.35],[-.741,.35],[-.779,.331]],s*.096,s*.123,iron);
  pipe([P(-.431,.424),P(-.501,.364,.142),P(-.544,.345,.164)],.012,gun,11);
  axis(P(-.541,.347,.171),N,.017,.067,charcoal,14);
  hex(P(-.543,.348,.208),N,.008);
  rod(P(-.543,.348,.175),P(-.615,.34,.231),.018,'rubber',12);
  // Coil-over shocks with exposed bright sleeves, spring and castellated ring.
  const A=P(-.704,.379,.142),B=P(-.543,.634,.145),v=unit(sub(B,A)),u=[0,v[2],-v[1]];
  casing([[-.767,.325],[-.719,.395],[-.691,.392],[-.661,.326]],s*.093,s*.134,gun,.006);
  hex(P(-.693,.341,.136),N,.008);
  const F=t=>mix(A,B,t);
  for(const t of [0,1]){
   axis(F(t),X,.022,.056,cast,18);hex(plus(F(t),N,.031),N,.009);
  }
  rod(F(0),F(.16),.023,gun,20);
  rod(F(.09),F(.65),.025,bright,24);
  rod(F(.57),F(.87),.012,polished,16);
  rod(F(.81),F(.94),.034,graphite,20);
  for(const u of [.105,.139,.165,.842,.86])axis(F(u),v,.036,.009,silver,26);
  tube(seq(163,i=>{const t=i/162,a=9*t*tau;return plus(plus(F(.171+.667*t),X,.032*cos(a)),u,.032*sin(a))}),.0044,satinBlack,7);
 }
 // Chain guide on the left-hand side, with two runs and a rolled return.
 const chain=[[-.099,-.241,.338],[-.099,-.608,.406],[-.099,-.75,.429],
  ...seq(31,i=>[-.099,-.75-.106*sin(i*PI/30),.323+.106*cos(i*PI/30)]),[-.099,-.235,.25]];
 tube(chain,.0088,gun,7);
 for(const [p,q] of [[chain[0],chain[2]],[chain.at(-1),chain.at(-2)]]){
  for(let i=0;i<31;i++){
   const P=mix(p,q,i/31);
   box(P,[.017,.015,.012],cast,null,.002);axis(plus(P,X,-.01),X,.0035,.003,satin,7);
  }
 }
 casing([[-.883,.428],[-.794,.458],[-.7,.455],[-.361,.403],[-.282,.353],[-.792,.419]],-.121,-.078,satinBlack,.007);
 // Folded centre stand and left kickstand.
 for(const s of side)rod([s*.084,-.239,.215],[s*.138,-.368,.155],.011,cast,10);
 axis([0,-.368,.155],X,.011,.276,iron,12);
 rod([-.154,-.202,.204],[-.178,-.454,.188],.012,shade,10);
 // Forward controls. The flat top of each ribbed rubber is the boot datum.
 for(const s of side){
  const N=[s,0,0],y=dims.peg[1],z=dims.peg[2],p=[s*dims.peg[0],y,z];
  casing([[.123,.208],[.151,.36],[.216,.368],[.248,.337],[.226,.25],[.178,.221]],s*.143,s*.183,gun,.009);
  for(const H of [.241,.348])hex([s*.184,.179,H],N,.0077);
  axis(plus(p,[-s*.038,0,-.018]),N,.016,.099,iron);
  box(plus(p,Z,-.016),[.106,.043,.028],shade,null,.008);
  for(let j=0;j<11;j++)box(plus(p,[s*(j-5)*.0091,0,-.01]),[.0066,.043,.02],'rubber',null,.003);
  rod(plus(p,[s*.036,0,-.016]),plus(p,[s*.048,0,-.045]),.0047,silver);
  if(s>0){
   pipe([[.18,.159,.301],[.185,.157,.234],[.193,.18,.211],[.194,.242,.212],[.194,.335,.317]],.012,gun,10);
   box([.217,.335,.328],[.068,.039,.019],cast,[-.47,0,0],.004);
   for(let j=-2;j<3;j++)box([.216,.337+.006*j,.34-.003*j],[.061,.005,.005],graphite,[-.47,0,0]);
  }else{
   pipe([[-.175,-.13,.219],[-.188,.142,.217],[-.201,.228,.272],[-.208,.308,.341]],.0075,alloy,10);
   axis([-.232,.308,.341],X,.012,.056,'rubber',14);
   for(let j=0;j<6;j++)axis([-.218-.006*j,.308,.341],X,.013,.003,satinBlack,10);
  }
 }
}

// A single curved tank section, split at the pinstripe so two paint finishes
// follow precisely the same profile.
function tank(){
 const profile=[[-.159,.012,.011,.787],[-.153,.055,.023,.787],[-.125,.092,.039,.796],
  [-.06,.133,.063,.813],[.019,.165,.088,.836],[.117,.18,.111,.862],[.182,.174,.121,.875],
  [.242,.152,.113,.878],[.284,.114,.091,.876],[.307,.061,.065,.868],[.316,.008,.032,.865]];
 const detailed=trialDetail(),list=curve(profile,detailed?10:5);
 const contour=(row,a,s,d=0)=>press('super650',row,a,s,d,.946);
 const seam=t=>.63-.37*Math.exp(-((t-.64)**2)/.032)+.38*Math.max(0,t-.74)*3.1;
 for(const s of side){
  const surface=(lo,hi,m,n=13,d=0)=>grid(n,list.length-1,(u,t,i,j)=>{
   const a=seam(t),x=lo(a),y=hi(a);
   return contour(list[j],x+u*(y-x),s,d);
  },m,s>0,false);
  surface(()=>-PI/2,a=>a-.019,[...dark,7],20);
  surface(a=>a-.019,a=>a+.019,gold,2);
  // One continuous arch keeps the clear coat normal smooth at the centre.
  if(!detailed)surface(a=>a+.019,()=>PI/2,[...olive,7],17);
  else if(s>0)surface(a=>a+.019,a=>PI-a-.019,[...olive,7],80);
  tube(list.map((p,j)=>contour(p,seam(j/(list.length-1))+.032,s,.0013)),.00071,champagne,6);
  tube(list.map(p=>contour(p,-1.28,s)),.0045,shade,8);
 }
 for(const p of [list[0],list.at(-1)])ell([0,p[0],p[3]],[p[1],.006,p[2]],dark,12,6);
 // Finish 5 selects the circular tool marks of the lathe in the close view.
 const turned=detailed?[0xb6babc,.83,.217,5]:silver;
 axis([0,.195,.994],Z,.052,.009,gasket,detailed?96:40);
 axis([0,.195,.999],Z,.05,.008,detailed?turned:polished,detailed?96:48);
 torus([0,.195,1.002],.048,.0021,alloy,'z',detailed?96:52,detailed?14:6);
 ell([0,.195,1.003],[.039,.043,.006],turned,detailed?96:32,detailed?26:8);
 box([0,.195,1.009],[.024,.036,.005],bright,null,.002);
 box([0,.191,1.0115],[.003,.013,.001],shade);
 if(detailed){
  torus([0,.195,1.0035],.0404,.00084,iron,'z',80,6);
  torus([0,.195,1.004],.0418,.00072,alloy,'z',80,6);
  axis([0,.195,1.0116],Z,.009,.0014,satin,36);
  axis([0,.195,1.0124],Z,.0065,.0005,gun,36);
  box([0,.195,1.0128],[.002,.0101,.0006],ink);
  rod([-.014,.209,1.008],[.014,.209,1.008],.0024,gun,12);
  torus([0,.195,1.0043],.047,.00051,bright,'z',100,8);
  for(const s of side)axis([.014*s,.209,1.008],X,.00225,.0012,bright,16);
 }
 for(let i=0;i<6;i++){
  const t=i*tau/6;hex([.043*cos(t),.195+.043*sin(t),1.003],Z,.0024);
 }
}
function upholstery(){
 box([0,-.679,.739],[.184,.262,.065],shade,[.103,0,0],.016);
 // The dipped 740 mm rider saddle stops below the higher separate pillion pad.
 const seat=formedSeat('super650',false,[[-.589,.082,.018,.791],[-.558,.141,.034,.787],[-.504,.176,.049,.754],
  [-.43,.189,.055,.699],[-.364,.182,.053,.687],[-.298,.159,.047,.699],
  [-.236,.122,.047,.725],[-.18,.079,.043,.762],[-.161,.047,.031,.783]],seatCover,.68,38,4);
 const pad=formedSeat('super650',true,[[-.843,.07,.013,.779],[-.829,.119,.027,.781],[-.786,.129,.033,.785],
  [-.678,.135,.038,.792],[-.59,.126,.044,.795],[-.55,.113,.038,.799],[-.531,.069,.021,.797]],satinBlack,.62,34,5);
 for(const s of side){
  const A=a=>s<0?PI-a:a;
  for(const [P,n] of [[seat,8],[pad,6]]){
   tube(seq(60,i=>P(i*n/59,A(.194),.0007)),.002,piping,7);
   for(let j=0;j<43;j++)for(const t of [.209,.271]){
    rod(P(j*n/43,A(t),.0013),P((j+.52)*n/43,A(t),.0013),.00051,cream,4);
   }
  }
 }
 grid(25,5,(u,v)=>pad(3.64+.34*v,-.67+u*4.48,.0048),shade,true,false);
 for(const k of [3.67,3.92])tube(seq(40,i=>pad(k,-.666+.114*i,.006)),.0022,piping,7);
 for(const s of side){
  // Triangular airbox side covers with a rolled upper edge and lower reveal.
  const outline=[[-.486,.535],[-.474,.565],[-.438,.587],[-.254,.648],[-.192,.644],[-.166,.62],
   [-.171,.573],[-.235,.422],[-.263,.397],[-.352,.408],[-.446,.468],[-.481,.492]];
  casing(outline,.088*s,.144*s,dark,.018);
  const field=outline.map(([y,z])=>[-.312+(y+.312)*.886,.523+(z-.523)*.861]);
  pressedCover(field,s,.133,.151,.013,shade,dark);
  pipe([[s*.155,-.402,.453],[s*.155,-.351,.453],[s*.154,-.26,.452],[s*.152,-.228,.462]],.0038,cast);
 }
}
// Wrap the arched mudguards over the tyres; the midline ridge and gold
// pinstripe follow the changing edge at the ends of each pressing.
function fender(front){
 const y=front?.75:-.75,z=front?.3313:.3232,R=front?.359:.414,w=front?.071:.112;
 const arc=front?[1.034,3.17]:[.465,2.593];
 const Q=(a,x,r)=>[x,y+r*cos(a),z+r*sin(a)];
 const strip=(u,v,d=0)=>{
  const k=abs(u),a=arc[0]+(arc[1]-arc[0])*v+.042*k*k*(1-2*v);
  return Q(a,w*u,R+d-(front?.025:.035)*(1-sqrt(Math.max(0,1-u*u))));
 };
 for(const s of side){
  grid(9,54,(u,v)=>strip(s*u,v),olive,s<0,false);
  for(const u of [.925,.959])tube(seq(55,i=>strip(s*u,i/54,.001)),u<.95?.0024:.00073,gold,7);
  grid(3,54,(u,v)=>{
   const a=arc[0]+(arc[1]-arc[0])*v+.042*(1-2*v);
   return Q(a,w*s,R-(front?.025:.035)-u*(front?.015:.052));
  },front?olive:satinBlack,s<0,false);
  for(const end of [0,1])tube(seq(12,i=>strip(i*s/11,end)),.0027,gun,7);
  if(front){
   const x=s*.082;
   pipe([[x,.719,.439],[x,.67,.54],[x,.586,.65],[s*.06,.538,.626]],.013,alloy,9);
   box([x,.656,.54],[.022,.048,.164],silver,[.462,0,0],.006);
   for(const t of side)hex([x+s*.013,.659-t*.03,.54+t*.058],[s,0,0]);
  }else{
   for(const a of [1.194,1.985])hex(Q(a,s*.115,.355),[s,0,0],.007);
  }
 }
}
function turnSignals(front){
 const n=front?Y:neg(Y),base=front?[0,.486,.891]:[0,-1.101,.523];
 for(const s of side){
  const p=plus(base,X,s*(front?.201:.192));
  rod(plus(base,X,s*.081),p,.014,shade,16);
  for(let i=0;i<4;i++)axis(plus(p,X,-s*(.041+i*.006)),X,.016,.003,iron,16);
  ell(plus(p,n,-.013),[.033,.043,.033],enamel,24,10);
  axis(plus(p,n,.007),n,.033,.027,shade,32);
  axis(plus(p,n,.022),n,.032,.004,bright,32);
  ell(plus(p,n,.024),[.029,.01,.029],'amber',28,10);
  for(const R of [.012,.022])torus(plus(p,n,.031),R,.00087,[0xd37213,.21,.23],n,28,6);
 }
}
function tail(){
 const p=dims.tail;
 casing([[-1.029,.684],[-.97,.653],[-.868,.699],[-.899,.724],[-.976,.719]],-.033,.033,dark,.009);
 rod(plus(p,Y,.101),p,.04,dark,40,.049);
 axis(p,Y,.048,.016,polished,40);
 ell(plus(p,Y,-.006),[.043,.024,.043],'brake',42,13);
 torus(plus(p,Y,-.019),.034,.0037,'tail','y',36,8);
 for(let i=0;i<13;i++){
  const a=i*tau/13;ell(plus(p,[.025*cos(a),-.024,.025*sin(a)]),[.003,.002,.003],'tail',8,4);
 }
 // Rear bracket, plate light, two reflectors and stock indicators.
 const rot=[-.65,0,0],n=[0,-cos(.65),sin(.65)],up=[0,sin(.65),cos(.65)];
 const M=[0,-1.151,.463];
 box([0,-1.096,.53],[.158,.065,.122],shade,rot,.01);
 box(M,[.185,.016,.103],charcoal,rot,.006);
 box(plus(M,n,.009),[.164,.005,.085],[0xeeeae0,.2,.38],rot,.003);
 text('QR-385',plus(M,n,.012),.033,ink,n,up);
 box([0,-1.123,.52],[.067,.028,.021],satinBlack,rot,.004);
 box([0,-1.134,.511],[.056,.019,.005],0xfff3dd,rot);
 box(plus(M,up,-.063),[.028,.008,.052],graphite,rot);
 box(plus(M,up,-.087),[.085,.016,.023],'tail',rot,.003);
 for(const s of side)hex(plus(plus(M,n,.012),X,s*.07),n,.0034);
 turnSignals(false);
}

// Upside-down legs move with the steering assembly. Separate inner tubes,
// cast lugs, brushed clamp surfaces and amber reflectors follow the rake.
function fork(){
 const center=[0,.75,.3313],at=(s,d,x=.102)=>plus(plus(center,X,s*x),dir,d);
 axis(dims.axis,dir,.034,.246,cast,26);
 for(const [d,w,h] of [[.511,.224,.041],[.719,.238,.032]]){
  box(at(0,d),[w,.065,h],silver,[rake,0,0],.009);
  axis(plus(dims.axis,dir,d-.586),dir,.056,h,alloy,28);
  for(const s of side){
   const p=at(s,d);
   axis(p,dir,.039,h,alloy,26);
   box(plus(p,[s*.016,-.017,-.008]),[.036,.04,h],bright,[rake,0,0],.005);
   hex(plus(p,[s*.033,-.022,-.012]),[s,0,0],.007);
  }
 }
 for(const s of side){
  const leg=(d,e,r,m,t=r)=>rod(at(s,d),at(s,e),r,m,28,t);
  leg(0,.057,.031,cast,.026);
  leg(.043,.151,.027,iron,.024);
  leg(.138,.27,.0215,polished);
  leg(.259,.29,.035,satinBlack);
  wiper(at(s,.259),dir,.0215,true);
  leg(.286,.334,.033,enamel);
  leg(.329,.495,.0312,enamel,.029);
  leg(.482,.731,.029,enamel);
  for(const d of [.283,.302,.326,.496,.727])axis(at(s,d),dir,.033,.005,cast,30);
  axis(at(s,.741),dir,.032,.016,bright,28);
  axis(at(s,.751),dir,.021,.006,gun,20);
  hex(at(s,.757),dir,.011);
  const ref=at(s,.387,.134);
  box(ref,[.008,.025,.085],shade,[rake,0,0],.003);
  box(plus(ref,X,s*.004),[.006,.02,.081],'amber',[rake,0,0],.002);
  for(let j=-6;j<=6;j++){
   box(plus(plus(ref,X,s*.0071),dir,j*.0059),[.001,.018,.0013],0xda7619,[rake,0,0]);
  }
  // Headlight bracket and indicator arm, triangular cut-out.
  const Q=(y,z)=>[s*.111,y,z];
  pipe([Q(.477,.858),Q(.486,.9),Q(.554,.933)],.011,alloy,10);
  pipe([Q(.446,.914),Q(.505,.925),Q(.556,.933)],.01,bright,10);
  axis(at(s,.628),dir,.037,.092,silver,28);
  axis(Q(.548,.934),X,.021,.018,bright,22);
  hex(Q(.56,.933),[s,0,0],.011);
 }
 pipe([[.098,.597,.385],[.124,.553,.482],[.141,.539,.628],[.133,.541,.741],
  [.102,.515,.765],[.102,.487,.948]],.0056,ink,8);
 for(const d of [.25,.477,.592]){
  const p=at(1,d,.135);axis(p,X,.011,.013,satinBlack);
 }
 fender(true);
 turnSignals(true);
 // Round LED projector with a deep gloss-black bucket and a satin bezel.
 const c=dims.head;
 const atY=t=>plus(c,Y,t);
 ell(atY(-.095),[.095,.089,.094],enamel,38,14);
 axis(atY(-.041),Y,.095,.073,dark,54);
 axis(atY(-.021),Y,.096,.028,alloy,58);
 grid(48,2,(u,v)=>plus(atY(-.013+v*.032),[.093*cos(u*tau),0,.093*sin(u*tau)]),alloy,true);
 torus(atY(.018),.089,.0045,gun,'y',46,6);
 axis(atY(-.016),Y,.087,.005,gun,58);
 torus(atY(.005),.091,.0034,bright,'y',56,7);
 ledOptic('super650',atY(.019),.085);
}
function instruments(){
 for(const [x,y,z,r,t] of dims.dials){
  const C=[x,y,z],F=[0,-cos(t),sin(t)],U=[0,sin(t),cos(t)],P=d=>plus(C,F,d);
  rod(P(-.061),P(-.014),r*.74,satinBlack,48,r+.006);
  axis(P(-.012),F,r+.0072,.018,graphite,48);
  axis(P(-.005),F,r+.006,.007,ink,54);
  torus(P(-.002),r+.0036,.0036,bright,F,64,8);
  torus(P(-.0019),r+.001,.0014,gold,F,56,6);
  rod(P(-.05),[x*.9,.43,.984],.014,iron,12);
  if(x<0)for(const s of side){
   const Q=plus(plus(C,X,.046*s),U,-.047);
   rod(plus(Q,F,-.021),P(-.018),.01,shade,10);
   axis(plus(Q,F,-.014),F,.0083,.021,shade,12);
   axis(plus(Q,F,-.003),F,.0067,.009,'rubber',12);
  }
 }
 const N=[0,-.458,.889],P=[.015,.405,1.013],U=[0,.889,.458];
 axis(P,N,.03,.047,satinBlack,28);
 axis(plus(P,N,.024),N,.025,.007,iron,32);
 axis(plus(P,N,.029),N,.015,.005,bright,26);
 text('IGNITION',plus(plus(P,N,.028),U,-.019),.004,0xd1d4cf,N,U);
 box(plus(P,N,.036),[.018,.005,.021],silver,[.48,0,0]);
 box(plus(P,N,.053),[.034,.012,.026],gasket,[.48,0,0],.004);
 torus(plus(plus(P,N,.052),X,.021),.012,.0011,bright,'y',18,5);
 box([.042,.397,1.061],[.022,.01,.016],shade,[.48,0,0],.002);
}
// The controls and gloves share the same grip point and tangent.
function controls(){
 const C=[0,.339,1.022];
 const close=trialDetail();
 axis(C,X,.014,.215,satinBlack,24);
 for(const s of side){
  const A=[s*.055,.398,.97],B=plus(C,X,s*.055);
  rod(A,B,.026,alloy,18);
  if(close){
   // Crown the clamp between the sockets. The radius over the handlebar
   // catches a moving highlight instead of one flat, clipped sky patch.
   const casting=[0xa9aba8,.74,.282];
   box(plus(B,Z,-.0038),[.041,.064,.031],casting,[.047,0,0],.006);
   box(plus(B,Z,.0116),[.037,.060,.0017],gun,null,.0006);
   shell([[-.032,.016,.0039],[-.030,.0188,.0058],[-.022,.0196,.0064],
     [-.013,.0196,.0077],[0,.0195,.0096],[.013,.0196,.0077],[.022,.0196,.0064],
     [.030,.0188,.0058],[.032,.016,.0039]].map(([d,w,h])=>[B[1]+d,w,h,B[2]+.0172,B[0]]),
     [0xc3c5c2,.79,.226],.53,36,3);
   for(const u of side){
    const p=plus(B,[0,u*.021,.0238]);
    axis(p,Z,.00945,.0015,graphite,32);
    torus(plus(p,Z,.0007),.0087,.00072,bright,'z',36,7);
   }
  }else{
   box(B,[.041,.064,.037],silver,[.047,0,0],.006);
   box(plus(B,Z,.016),[.039,.064,.017],bright,[.047,0,0],.004);
  }
  for(const u of side)hex(plus(B,[0,u*.021,.025]),Z,.0062);
  const [gx,gy,gz]=dims.grip,[dx,dy,dz]=dims.gripAxis,G=[s*gx,gy,gz],D=unit([s*dx,dy,dz]);
  const V=unit([-s*dy,dx,0]),U=unit([-s*dx*dz,-dy*dz,dx*dx+dy*dy]);
  const p=(a,b=0,h=0)=>plus(plus(plus(G,D,a),V,b),U,h);
  const ring=(a,b,r,m,k=18)=>rod(p(a),p(b),r,m,k);
  const angle=[.045,s*.093,-s*.469];
  pipe([[s*.071,.339,1.022],[s*.109,.334,1.024],[s*.15,.315,1.041],
   [s*.202,.278,1.082],p(-.147),p(-.066)],.013,satinBlack,18);
  if(s>0)part('twist');
  ring(-.067,.059,.0176,'rubber',28);
  for(let j=0;j<25;j++)ring(-.059+j*.0046,-.056+j*.0046,.0181,satinBlack,18);
  for(let i=0;i<10;i++){
   const a=tau*i/10;
   tube(seq(11,j=>{const t=a+.068*(j%2);return p(-.051+.01*j,.018*cos(t),.018*sin(t))}),.00078,gasket,5);
  }
  ring(-.071,-.064,.022,charcoal);
  part('fork');
  ring(.059,.073,.019,bright,22);ring(.073,.08,.017,alloy,22);ring(.08,.082,.011,shade,14);
  hex(p(.082),D,.0059);
  // Polished aluminium switch blocks and rotary starter / high beam selector.
  ring(-.122,-.071,.035,alloy,34);
  ring(-.121,-.116,.036,polished,34);
  ring(-.075,-.071,.036,polished,34);
  const R=[-V[0]*.74+U[0]*.673,-V[1]*.74+U[1]*.673,U[2]*.673];
  const H=plus(p(-.096),R,.039);
  axis(plus(H,R,-.007),R,.021,.007,iron,28);
  axis(H,R,.018,.015,s>0?0xbe211c:shade,28);
  box(plus(H,R,.01),[.027,.007,.011],s>0?0xeb2a1a:graphite,[.61,.08,s>0?-.45:.45],.002);
  box(p(-.097,-.032,-.01),[.022,.015,.019],shade,angle,.003);
  box(p(-.097,-.031,-.026),[.026,.016,.009],s>0?0xc9201b:gun,angle,.002);
  text(s>0?'START':'HORN',p(-.097,-.039,-.023),.0044,0xeeeade,neg(V),U);
  ring(-.146,-.126,.027,shade,24);
  ring(-.148,-.145,.028,graphite,24);
  const H1=p(-.154,.047,-.004);
  box(p(-.149,.023),[.042,.067,.029],cast,angle,.005);
  hex(plus(H1,Z,.018),Z,.0072);
  const end=p(.053,.069,-.012);
  handLever(s,[H1,p(-.143,.075,-.004),p(-.116,.083,-.003),p(-.083,.076,-.004),
   p(-.038,.071,-.008),p(.027,.068,-.009),end],.0074,alloy,11);
  ell(end,[.011,.011,.011],bright,14,7);
  part('fork');
  if(s>0){
   const jar=p(-.174,.046,.039);
   rod(p(-.166,.033),jar,.012,gun,14);
   axis(jar,Z,.031,.055,satinBlack,28);
   axis(plus(jar,Z,.028),Z,.032,.009,shade,32);
   torus(plus(jar,Z,.027),.032,.0013,iron,'z',30,5);
   for(const t of side)hex(plus(jar,X,t*.022).map((v,i)=>i===2?v+.033:v),Z,.0031);
   axis(plus(jar,Y,-.03),Y,.007,.005,glass,16);
  }else box(p(-.089,.012,.034),[.034,.021,.012],shade,angle,.003);
  for(const h of side)pipe([p(-.142,.025,h*.007),[s*.182,.308,1.055+h*.009],
   [s*.07,.379,1.019+h*.016],[s*.082,.426,.958+h*.004],[s*.069,.449,.836],[s*.035,.328,.722]],h>0?.004:.005,ink,8);
  // Round chrome mirrors on swept, tapered arms.
  const [x,y,z,r]=dims.mirror,M=[s*x,y,z],base=p(-.129,.004,.026);
  const bend=plus(base,[-s*.012,-.005,.069]);
  rod(base,bend,.012,shade,16,.009);
  axis(plus(base,Z,.005),Z,.015,.006,silver,6);
  const detail=trialDetail();
  pipe([bend,plus(bend,[s*.009,0,.021]),[s*.322,.228,1.227],[s*.388,.214,1.269],[s*.416,.214,1.277]],detail?.0056:.0066,detail?[0xbfc2c6,.93,.128]:bright,detail?22:12);
  if(detail){
   axis(bend,Z,.0104,.008,satin,16);
   axis(plus(bend,Z,.004),Z,.0091,.002,graphite,20);
   axis(plus(bend,Z,.006),Z,.0074,.003,bright,16);
   for(let j=1;j<=4;j++)axis(plus(bend,Z,-.007*j),Z,.0102,.0015,enamel,22);
   torus(plus(M,Y,-.001),r+.0002,.0016,gasket,'y',84,9);
  }
  ell(plus(M,Y,.022),[r+.004,.018,r+.004],polished,38,13);
  axis(plus(M,Y,.012),Y,r+.005,.019,alloy,48);
  axis(plus(M,Y,.0028),Y,r+.0015,.0035,glass,48);
  torus(plus(M,Y,.001),r+.0027,.003,bright,'y',50,8);
  torus(plus(M,Y,.002),r,.0017,gasket,'y',50,6);
 }
}
export function build(id){
 if(id!=='super650')throw Error('Unexpected Super Meteor identifier: '+id);
 wheel(true);wheel(false);
 part('body');
 frame();motor();exhaust();tank();upholstery();fender(false);tail();
 part('fork');
 fork();instruments();controls();
 return dims;
}
