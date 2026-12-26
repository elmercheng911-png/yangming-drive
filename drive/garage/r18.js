import {handLever} from './forms.js';
import {part,box,rod,ell,torus,tube,mesh,text,PI,sin,cos,abs,sqrt,hypot,tau,
 side,X,Y,Z,graphite,enamel,iron,cast,silver,satin,bright,ink,seatCover,piping,
 edgeLight,glass,gasket,seq,plus,mix,axis,bolt,curve,pipe,grid,shell,revolve,band} from './forms.js';
import {trialDetail} from '../ride/closeup.js';
import {bead,encoder} from './touring26.js';


// Big Boxer 1802. Positive Y forward, Z up. No badges or manufacturer marks.
// 1,731 mm wheelbase, 690 mm solo seat, 120/70-19 and 180/65-16 tyres.
const rake=32.7*PI/180,dir=[0,-sin(rake),cos(rake)],dims={
 wheelbase:1.731,radii:[.3253,.3202],axis:[0,.466,.856],rake,
 head:[0,.701,.877],tail:[0,-1.189,.523],seat:[0,-.356,.690],
 grip:[.391,.162,1.043],gripAxis:[.876,-.475,-.089],
 peg:[.233,-.128,.263],mirror:[.424,.19,1.173,.053],
 dials:[[0,.449,1.055,.052,.806]]
};
const piano=[0x101115,.37,.116],milk=[0xfaf9f0,.23,.17],charcoal=[0x19191a,.64,.33],
 satinBlack=[0x212123,.36,.37],gun=[0x525457,.65,.255],groove=[0x08080a,0,.88],
 shade=[0x151619,.29,.315],polished=[0xf4f5f7,.92,.104],alloy=[0xbfc0be,.69,.247],
 nickel=[0xd9dcde,.88,.177],leather=[0x201f21,.049,.6],crease=[0x111111,.01,.83];
const nHi=()=>trialDetail()?52:28;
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
 const w=front?.060:.09,r=front?.2413:.2032,d=front?.047:.071;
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
 const y=(front?1:-1)*.8655,z=dims.radii[+!front],r=front?.2413:.2032,w=front?.04445:.0635;
 const p=(x,r,a)=>[x,y+r*cos(a),z+r*sin(a)];
 part(front?'front':'rear');tyre(y,z,front);
 revolve(y,z,[[-w,r-.013],[-w-.002,r+.005],[-w+.004,r+.007],[-w+.01,r],
  [w-.01,r],[w-.004,r+.007],[w+.002,r+.005],[w,r-.013],[w-.008,r-.017],
  [.02,r-.015],[.014,r-.025],[-.014,r-.025],[-.02,r-.015],[-w,r-.013]],piano,92);
 axis([0,y,z],X,.044,.146,enamel,36);
 for(const s of side){
  const c=p(.038*s,0,0);
  axis(c,X,.058,.014,cast,36);torus(c,.056,.0045,polished,'x',40,7);
  torus([s*w,y,z],r-.006,.00135,bright,'x',72,5);
  for(let i=0;i<20;i++){
   const a=(i+(s>0?.5:0))*PI/10,b=a+(i%2?1:-1)*.574;
   const A=p(s*(.034+(i%2)*.01),.054,a),B=p(s*.0115,r-.021,b);
   rod(A,B,.002,nickel,7);rod(mix(A,B,.912),B,.00394,alloy,6);
  }
  if(front||s>0)disc((front?.075:.097)*s,y,z,.15,front);
 }
 bead(y,z,r,w,.18,false);
 encoder(front?-.071:.093,y,z,.069,44);
 part(front?'fork':'body');
 for(const s of side){
  const N=[s,0,0],C=p(s*(front?.124:.121),0,0);
  axis(C,X,.026,.012,alloy,20);hex(plus(C,N,.009),N,.013);
  if(front||s>0){
   const a=front?2.87:1.048,H=p(s*(front?.087:.101),.136,a);
   box(H,[.045,.062,.115],satinBlack,[a,0,0],.015);
   for(const t of side){
    const v=plus(H,[s*.022,-sin(a)*t*.025,cos(a)*t*.025]);
    axis(v,X,.02,.009,gun);hex(plus(v,N,.005),N);
   }
  }
 }
}
function boxer(){
 // Crank running fore and aft. Left barrel sits ahead of right barrel.
 const centre=[0,.123,.423];
 shell([[-.316,.045,.072,.405],[-.27,.134,.116,.396],[-.144,.156,.169,.423],
  [.015,.173,.218,.435],[.239,.177,.227,.439],[.357,.149,.196,.43],
  [.386,.129,.169,.43],[.397,.125,.164,.43]],satinBlack,.667);
 for(const [y,r,d,m] of [[.398,.145,.025,alloy],[.416,.136,.018,enamel],[.429,.121,.016,nickel],[.441,.113,.015,piano]])
  axis([0,y,.421],Y,r,d,m,48);
 for(let j=0;j<8;j++)hex([.125*cos(j*PI/4),.43,.421+.125*sin(j*PI/4)],Y);
 for(let j=0;j<10;j++)box([0,-.114+j*.046,.205],[.275,.012,.072],cast,null,.006);
 box([0,.095,.192],[.25,.458,.055],iron,null,.009);
 for(const s of side){
  const N=[s,0,0],y=.215-s*.026,z=.402;
  const P=(d,b=0,h=0)=>[d*s,y+b,z+h];
  const drum=(a,b,r,m,n=40)=>rod(P(a),P(b),r,m,n);
  drum(.114,.308,.114,shade);
  drum(.299,.375,.13,cast);
  // The two banks have non-round rib profiles and machined edge bands.
  for(let j=0;j<18;j++){
   const b=.167+j*.01073,r=.130+.012*sin(j*PI/17)+(j>=11?.012:0);
   const vertices=(u,v)=>{
    const a=tau*u,bias=[-.0024,-.0021,.0021,.0024][v],w=r+[0,.004,.004,0][v];
    const q=k=>Math.sign(k)*abs(k)**.773;
    return P(b+bias,w*q(cos(a))*.937,w*q(sin(a))*.844);
   };
   const n=trialDetail()?40:20;
   grid(n,3,(u,v,i,k)=>vertices(u,k),j<11?cast:shade);
   grid(n,1,(u,v,i,k)=>{const q=vertices(u,k+1);return [q[0],y+(q[1]-y)*1.002,z+(q[2]-z)*1.002]},j%2?alloy:silver);
  }
  for(const t of side){
   const h=.126,b=t*.048;
   rod(P(.126,b*.7,h+.043),P(.358,b,h),.0135,polished,24);
   rod(P(.317,b,h+.008),P(.362,b,h),.017,nickel,18);
   rod(P(.154,b*.735,h+.038),P(.166,b*.751,h+.036),.017,gun,18);
  }
  // Bib-shaped rocker covers with scalloped lower corners, polished lip,
  // peripheral gasket, split lobes and centre spark-plug recess.
  const outer=[[.141,.037],[.141,-.043],[.119,-.085],[.078,-.105],
   [.022,-.104],[0,-.093],[-.022,-.104],[-.083,-.105],[-.124,-.082],
   [-.143,-.036],[-.143,.045],[-.12,.088],[-.075,.105],[-.025,.1],
   [0,.089],[.025,.1],[.093,.101],[.124,.079]];
  const rim=(d,k)=>outer.map(([b,h])=>P(d,b*k,h*k));
  const jacket=[[.349,.988],[.358,1.018],[.365,1.018],[.37,1.02],
   [.381,1.017],[.404,.976],[.417,.9],[.427,.72],[.431,.46],[.433,.014]];
  const n=outer.length;
  for(let j=1;j<jacket.length;j++){
   const a=rim(...jacket[j-1]),b=rim(...jacket[j]);
   grid(n,1,(u,v,i,k)=>(k?b:a)[i],j===2?ink:j===1?alloy:polished,s>0);
  }
  // The chrome valve covers are two lobes with a bead that turns down at
  // the ends. Their reflection changes continuously as one orbits the bike.
  for(const t of side){
   for(const u of side)hex(P(.422,.091*t,.051*u),N,.0057);
   const cam=(u,v,d=0)=>{
    const a=(u-.5)*PI,b=.011+.081*v;
    const reach=.127-.051*v*v;
    return P(.428-.016*v*v-(.021+.006*v)*sin(a)**2+.012*sin(PI*v)*cos(a)+d,reach*sin(a),t*(b-.017*sin(a)**4*v));
   };
   grid(22,7,(u,v)=>cam(u,v),polished,s*t<0,false);
   for(const [v,d,r,m] of [[0,.004,.0021,gun],[.16,.002,.002,bright],[.27,.002,.0015,nickel]])
    tube(seq(25,j=>cam(j/24,v,d)),r,m,7);
  }
  axis(P(.433),N,.024,.0055,graphite,26);axis(P(.437),N,.016,.006,piano);
  hex(P(.441),N,.0076);
  pipe([P(.305,-.1,.017),P(.282,-.154,.022),P(.192,-.19,.052),P(.113,-.192,.072)],.042,gasket,18);
  // Swept intake elbow above the shaft housing. The machined bands
  // keep the black rubber sleeve clearly separate from the alloy neck.
  const intake=[P(.273,-.079,.067),P(.265,-.135,.092),P(.213,-.189,.128),P(.158,-.233,.159),P(.123,-.286,.17)];
  pipe(intake,.04,polished,22,5);
  for(const j of [1,3]){
   const dir=unit(sub(intake[j+1],intake[j-1]));
   axis(intake[j],dir,.042,.014,gun,24);
   axis(plus(intake[j],dir,.007),dir,.043,.003,nickel,26);
  }
  const bank=[s*.148,.152,.613];
  box(bank,[.099,.224,.081],alloy,null,.016);
  for(let j=0;j<5;j++)box(plus(bank,[s*.049,0,.011*j-.022]),[.003,.147,.004],gun,null,.001);
  for(let j=0;j<6;j++)axis(P(.187+j*.011,-.192+.0023*j,.053-.004*j),[s,.24,-.39],.044,.0043,cast,22);
  axis([s*.148,-.081,.394],N,.106,.058,nickel,40);
  axis([s*.18,-.081,.394],N,.09,.017,piano,40);
  for(let j=0;j<5;j++)hex([s*.193,-.081+.075*cos(tau*j/5),.394+.075*sin(tau*j/5)],N);
 }
}

function chassis(){
 axis(dims.axis,dir,.049,.237,piano,32);
 pipe([[0,.446,.892],[0,.241,.819],[0,.025,.708],[0,-.265,.576],[0,-.528,.595]],.047,piano,16);
 for(const s of side){
  const N=[s,0,0];
  pipe([[s*.024,.473,.845],[s*.075,.448,.777],[s*.128,.438,.634],
    [s*.153,.444,.467],[s*.159,.422,.312],[s*.155,.378,.21],
    [s*.148,.299,.178],[s*.146,-.135,.178],[s*.149,-.327,.237],
    [s*.146,-.367,.458],[s*.116,-.412,.565],[s*.111,-.48,.631]],.023,piano,14);
  pipe([[s*.025,.417,.843],[s*.079,.208,.757],[s*.122,-.159,.615],
    [s*.128,-.392,.591],[s*.116,-.591,.67]],.021,piano,16);
  const H=[s*.117,-.8655,.3202];
  for(const [y,z] of [[-.346,.25],[-.421,.572]])rod(H,[s*.14,y,z],.019,piano,16);
  axis(H,X,.055,.038,cast,28);hex(plus(H,N,.025),N,.018);
  pipe([[s*.123,-.395,.581],[s*.118,-.71,.666],[s*.115,-.905,.709],[s*.114,-1.065,.676]],.014,piano,10);
  // Rolled edges on the side tool-box under the solo saddle.
  const sidebox=[[-.579,.576],[-.533,.63],[-.407,.635],[-.223,.585],
    [-.195,.557],[-.203,.455],[-.243,.391],[-.302,.413],[-.527,.536]];
  casing(sidebox,s*.084,s*.161,piano,.014);
  tube(sidebox.map(([y,z])=>[s*.157,y,z]),.002,graphite,7,true);
  for(let i=0;i<3;i++)box([s*.162,-.368,.554-i*.013],[.004,.106-i*.012,.004],nickel,[.239,0,0],.0012);
  const [x,y,z]=dims.peg;
  rod([s*.133,y-.116,z-.04],[s*.196,y,z],.022,enamel,12);
  rod([s*.175,y,z],[s*.296,y,z],.017,alloy,16);
  for(let j=0;j<14;j++)axis([s*(.201+.0065*j),y,z],X,.022,.0046,'rubber');
  axis([s*.296,y,z],X,.019,.009,nickel);
  const tip=[s*.235,y+.132,z+.031];
  pipe([[s*.174,y-.01,z],[s*.188,y+.031,z-.02],[s*.205,y+.103,z-.014],tip],.009,nickel,10);
  axis(tip,X,.012,.051,ink,14);
  if(s>0)box(tip,[.06,.029,.016],nickel,null,.004);
  for(let j=0;j<5;j++)axis(plus(tip,X,.009*(j-2)),X,.013,.0035,gun,10);
 }
 // Exposed nickel-plated shaft and universal joints pass on the right.
 const A=[.165,-.294,.327],B=[.146,-.798,.32];
 rod(A,B,.016,polished,26);
 for(const x of [A,B]){
  axis(x,Y,.033,.081,cast,22);
  for(const t of side)axis(plus(x,Y,t*.022),Y,.034,.008,nickel,22);
  axis(x,X,.017,.072,alloy,14);hex(plus(x,X,.037),X,.008);
 }
 axis([.128,-.8655,.32],X,.101,.064,piano,36);
 axis([.164,-.8655,.32],X,.088,.013,gun,32);
 for(let j=0;j<9;j++)hex([.171,-.8655+.074*cos(j*tau/9),.32+.074*sin(j*tau/9)],X);
 // Multi-row oil cooler.
 box([0,.451,.286],[.251,.061,.14],cast,[.12,0,0],.015);
 for(let i=0;i<14;i++)box([0,.487-.001*i,.229+i*.009],[.227,.006,.003],satin);
 for(const k of side){
  const edge=[[.117,.496,.228],[.128,.493,.233],[.128,.48,.337],[.116,.477,.352],[.004,.477,.352]];
  pipe(edge.map(([x,y,z])=>[x*k,y,z]),.0052,nickel,8);
  for(const z of [.238,.333])hex([.12*k,.497-(z-.234)*.135,z],Y,.005);
  pipe([[k*.093,.362,.251],[k*.108,.396,.265],[k*.117,.417,.323],[k*.093,.448,.356]],.009,gasket);
 }
 // Shaft housing and rear brake line follow the separate lower frame tubes.
 pipe([[.104,-.85,.4],[.139,-.714,.426],[.147,-.556,.492],[.154,-.397,.532],[.158,-.329,.444],[.155,-.209,.357]],.0043,gasket);
 for(let j=0;j<3;j++){
  const pos=[.138+.004*j,-.697+.124*j,.433+.046*j];
  axis(pos,[0,.93,.37],.009,.016,alloy,10);
 }
}
function fishtails(){
 for(const s of side){
  const x=.219*s,y=.215-s*.026;
  const line=[[s*.304,y+.093,.369],[s*.304,y+.164,.374],
   [s*.29,y+.187,.319],[s*.25,y+.156,.247],[s*.224,.222,.184],[x,.021,.165],[x,-.25,.165]];
  pipe(line,.031,polished,22,6);
  axis(line[0],[0,.89,-.48],.045,.029,alloy,24);
  for(const h of [-.21,-.18,.035])axis([x,h,.165],Y,.032,.016,nickel,22);
  const profile=[[-1.112,.037,.09,.237],[-1.088,.037,.083,.235],[-1.028,.042,.077,.23],
    [-.936,.053,.071,.22],[-.79,.056,.066,.199],[-.535,.056,.06,.174],
    [-.356,.054,.051,.16],[-.241,.036,.034,.163],[-.214,.031,.032,.165]];
  const Q=shell(profile.map(p=>[...p,x]),polished,.84,nHi(),6);
  // Swaged transition from the collar to the chrome silencer.
  for(const d of [.2,.42,3.98,4.035,6.62]){
   tube(seq(36,i=>Q(d,i*tau/36,.0005)),.0015,d<1?bright:nickel,6,true);
  }
  // Separate rolled perimeter and recessed black end plate.
  const rim=t=>[x+.034*cos(t),-1.112,.237+.089*sin(t)];
  tube(seq(56,i=>rim(tau*i/56)),.0027,nickel,8,true);
  ell([x,-1.113,.237],[.034,.002,.089],satinBlack,32,12);
  axis([x,-1.117,.236],Y,.026,.009,gun,32);
  axis([x,-1.122,.236],Y,.022,.003,ink,32);
  for(const j of [-.057,.057])hex([x,-1.117,.237+j],neg(Y),.0037);
  for(const t of [.19,PI-.19])tube(seq(57,i=>Q(i/7,t,.0004)),.0012,nickel,6);
  pipe([[s*.173,-.581,.308],[x,-.542,.232],[x,-.439,.189]],.014,graphite,9);
 }
}
function paint(){
 // Long teardrop profile, broadest at the rider's far end. Independent
 // enamel double lines sit on the varnish and wrap the full curved panel.
 const profile=[[-.202,.014,.009,.715],[-.192,.064,.021,.72],[-.145,.092,.044,.742],
  [-.047,.14,.071,.774],[.058,.169,.099,.803],[.16,.183,.117,.833],
  [.244,.18,.119,.843],[.311,.146,.103,.849],[.353,.098,.075,.839],
  [.379,.047,.054,.825],[.385,.008,.031,.814]];
 const tank=shell(profile,piano,.911,trialDetail()?104:54,trialDetail()?10:5);
 for(const s of side){
  const outer=(u,v,d=0)=>{
   const t=5+4.12*u,a=v*(.995-.09*u)+.073-.048*u;
   return tank(t,s>0?a:PI-a,d);
  };
  for(const [factor,r] of [[1,.00203],[.931,.00097]]){
   const edge=seq(142,i=>{
    const a=i*tau/142;
    const soft=x=>Math.sign(x)*abs(x)**.767;
    return outer(factor*soft(cos(a)),factor*soft(sin(a)),.00094);
   });
   tube(edge,r,milk,8,true);
  }
  tube(seq(96,i=>tank(i*10/95,s>0?-1.008:PI+1.008)),.0043,gun,8);
 }
 const v=[0,.219,.963],n=trialDetail()?96:44;
 axis(plus(v,Z,-.003),Z,.046,.012,ink,n);
 axis(plus(v,Z,.004),Z,.044,.011,polished,n);
 torus(plus(v,Z,.009),.0415,.0023,bright,'z',n,9);
 const turned=trialDetail()?[0xc3c7c7,.87,.18,5]:bright;
 ell(plus(v,Z,.011),[.039,.039,.006],turned,n,13);
 for(let i=0;i<38;i++){
  const a=i*tau/38;
  rod(plus(v,[.0439*cos(a),.0439*sin(a),.001]),plus(v,[.0439*cos(a),.0439*sin(a),.008]),.00064,nickel,5);
 }
 axis(plus(v,Z,.017),Z,.012,.0023,silver,30);
 box(plus(v,Z,.0186),[.002,.013,.0014],ink);
 const saddle=shell([[-.657,.018,.011,.749],[-.635,.096,.025,.74],
  [-.581,.157,.038,.714],[-.491,.177,.046,.678],[-.42,.179,.052,.646],
  [-.356,.173,.052,.638],[-.293,.15,.049,.646],[-.239,.126,.047,.663],
  [-.187,.088,.041,.693],[-.158,.043,.021,.713]],leather,.661,46,6);
 for(const s of side){
  const E=(u,a)=>saddle(9*u,s>0?a:PI-a,.001);
  tube(seq(78,i=>E(i/77,.198)),.0023,piping,7);
  for(const t of [.267,.336])for(let j=0;j<57;j++)rod(E(j/57,t),E((j+.57)/57,t),.00056,satin,5);
 }
}

function fender(front){
 const y=(front?1:-1)*.8655,z=front?.3253:.3202;
 const R=front?.357:.407,w=front?.073:.113,drop=front?.036:.061;
 const lo=front?.911:.644,hi=front?3.16:2.74;
 const point=(u,v,d=0)=>{
  const a=lo+v*(hi-lo)+.103*u*u*(1-2*v);
  const r=R+d-drop*(1-sqrt(Math.max(0,1-u*u)));
  return [w*u,y+r*cos(a),z+r*sin(a)];
 };
 // One curved panel with folded edges, shoulder stripes and engraved stays.
 grid(32,56,(u,v)=>point(u*2-1,v),piano,true,false);
 grid(22,56,(u,v)=>point(u*2-1,v,-.004),shade,false,false);
 for(const s of side){
  for(const x of [.855,.926])tube(seq(64,i=>point(s*x,i/63,.0009)),x<.9?.00182:.00085,milk,6);
  grid(2,56,(u,v)=>point(s,v,-.034*u),piano,s<0,false);
  for(const k of [0,1])tube(seq(28,i=>point(s*i/27,k)),.0027,graphite,7);
  if(front){
   pipe([[s*.082,.819,.417],[s*.083,.772,.493],[s*.08,.689,.613],[s*.066,.666,.604]],.013,nickel,10);
   pipe([[s*.087,.782,.444],[s*.08,.707,.469],[s*.072,.563,.481]],.008,piano,9);
   for(const t of [.527,.615])hex(point(s,t),[s,0,0]);
  }else{
   const bar=seq(48,j=>point(s,.23+.63*j/47,-.035));
   tube(bar,.012,piano,9);
   for(const j of [3,21,39,46])hex(plus(bar[j],X,s*.01),[s,0,0]);
   const p=[s*.172,-1.097,.585];
   rod([s*.11,-1.071,.581],p,.009,piano,12);
   ell(p,[.026,.036,.026],piano,22,10);
   axis(plus(p,Y,-.029),Y,.023,.01,ink,24);
   torus(plus(p,Y,-.034),.023,.0017,polished,'y',28,6);
   torus(plus(p,Y,-.036),.017,.0036,'tail','y',28,6);
   for(let i=0;i<12;i++){
    const a=tau*i/12;
    axis(plus(p,[.011*cos(a),-.036,.011*sin(a)]),Y,.0025,.004,'brake',7);
   }
   axis(plus(p,Y,-.035),Y,.007,.003,'amber',18);
  }
 }
 if(!front){
  // The plate carrier is cantilevered from the rear mudguard, not suspended
  // in the gap behind the tyre. The two combination lamps live on the sides.
  for(const s of side){
   pipe([[s*.087,-1.135,.589],[s*.076,-1.19,.552],[s*.07,-1.216,.509],[s*.064,-1.216,.451]],.009,enamel,9);
   hex([s*.064,-1.238,.488],[0,-.969,-.247],.004);
  }
  box([0,-1.203,.538],[.114,.058,.034],piano,[.37,0,0],.007);
  box([0,-1.218,.517],[.072,.018,.007],'reverse',null,.003);
  box([0,-1.227,.454],[.181,.012,.108],ink,[.25,0,0],.003);
  box([0,-1.235,.452],[.172,.002,.097],silver,[.25,0,0]);
  box([0,-1.225,.399],[.084,.01,.014],[0x9b090e,.2,.18],[.25,0,0],.003);
 }
}
function steering(){
 const O=[0,.8655,.3253],at=(s,t,x=.112)=>plus(plus(O,X,s*x),dir,t);
 for(const t of [.512,.74]){
  box(at(0,t),[.242,.075,.04],piano,[rake,0,0],.01);
  axis(plus(at(0,t),[0,-.033,-.02]),dir,.059,.048,enamel,30);
  for(const s of side){
   axis(at(s,t),dir,.046,.039,piano,32);
   hex(plus(at(s,t),X,s*.041),[s,0,0],.009);
  }
 }
 for(const s of side){
  const leg=(a,b,r,m,R=r)=>rod(at(s,a),at(s,b),r,m,32,R);
  leg(-.022,.039,.028,enamel,.033);
  leg(.038,.294,.032,satinBlack,.029);
  leg(.291,.392,.0245,polished);
  leg(.379,.417,.038,nickel);
  leg(.412,.482,.037,piano,.034);
  leg(.478,.775,.034,piano,.032);
  for(const t of [.053,.255,.293,.377,.405,.475,.731,.765])axis(at(s,t),dir,.036,.005,nickel,30);
  axis(at(s,.777),dir,.031,.009,polished,32);hex(at(s,.788),dir,.011);
  box(at(s,.18,.149),[.011,.023,.112],enamel,[rake,0,0],.004);
  box(at(s,.18,.155),[.004,.02,.106],'amber',[rake,0,0],.001);
  const mount=[s*.099,.637,.876],N=[s,0,0];
  rod(at(s,.644),mount,.019,piano,14);
  hex(plus(mount,X,s*.01),N,.009);
  const sig=at(s,.619,.192);
  rod(at(s,.619),sig,.009,gun,12);
  ell(sig,[.026,.034,.026],piano,18,9);
  axis(plus(sig,Y,.024),Y,.021,.012,'amber',24);
  for(const d of [-.009,0,.009])axis(plus(sig,[d,.031,0]),Y,.003,.004,bright);
  pipe([[s*.102,.735,.35],at(s,.168,.132),at(s,.375,.123),at(s,.484,.143),at(s,.677)],.005,gasket,9);
 }
 const C=dims.head,P=d=>plus(C,Y,d);
 ell(P(-.063),[.102,.099,.102],piano,40,18);
 axis(P(-.034),Y,.102,.058,piano,52);
 axis(P(-.005),Y,.101,.024,nickel,60);
 axis(P(.008),Y,.092,.005,ink,56);
 // A swept lower DRL and segmented mirrored bowls under a single domed lens.
 axis(P(.009),Y,.088,.004,gun,60);
 torus(P(.013),.089,.0038,bright,'y',56,8);
 torus(P(.014),.084,.0032,ink,'y',56,8);
 for(const s of side){
  for(let j=0;j<8;j++){
   const a=(j-4)*.0174+.0004;
   const reflector=(u,v)=>{
    const x=a+u*.0166,z=s*(.0095+v*(sqrt(.075**2-x*x)-.0095));
    return [x,.713+.01*(u-.5)**2+.0085*v*v,z+.877];
   };
   grid(4,5,reflector,j%2?polished:nickel,s>0,false);
   if(j>0&&j<7)rod(reflector(.2,.33),reflector(.8,.33),.0026,'head',6);
  }
  const moon=seq(27,j=>{
   const a=PI*.534*j/26;
   return [s*.076*sin(a),.724,.877-.073*cos(a)];
  });
  tube(moon,.0062,satin,8);
  tube(moon.map(p=>plus(p,Y,.003)),.0047,'head',9);
 }
 box(P(.022),[.149,.008,.013],charcoal,null,.004);
 box(P(.027),[.119,.004,.002],bright);
 for(const s of side)box(plus(P(.029),X,s*.05),[.038,.004,.0035],'head',null,.001);
 const [x,y,z,r,t]=dims.dials[0],N=[0,-cos(t),sin(t)],D=k=>plus([x,y,z],N,k);
 rod(D(-.073),D(-.018),.042,piano,56,r+.008);
 axis(D(-.014),N,r+.008,.018,polished,64);
 axis(D(-.004),N,r+.005,.009,gun,64);
 torus(D(.001),r+.004,.0038,nickel,N,72,9);
 torus(D(0),r+.00089,.0012,bronze,N,64,7);
 rod(D(-.058),[0,.469,.942],.029,piano,18);
}
const bronze=[0xc5b797,.7,.29];
function controls(){
 const C=[0,.347,.997];
 const close=trialDetail();
 axis(C,X,.014,.215,polished,24);
 for(const s of side){
  const A=[s*.055,.444,.939],B=plus(C,X,s*.055);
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
  pipe([[s*.071,.347,.997],[s*.109,.346,.999],[s*.155,.326,1.018],
   [s*.219,.268,1.047],p(-.147),p(-.066)],.0135,polished,28);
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

  ring(-.117,-.074,.033,shade,30);
  ring(-.116,-.112,.034,graphite,30);
  ring(-.076,-.073,.034,enamel,30);
  box(p(-.095,-.022,.002),[.042,.04,.061],satinBlack,angle,.006);
  box(p(-.094,-.039,.021),[.031,.015,.021],s>0?0xcc211a:gun,angle,.003);
  box(p(-.094,-.041,-.004),[.031,.013,.013],gun,angle,.003);
  box(p(-.094,-.041,-.022),[.027,.017,.01],shade,angle,.003);
  text(s>0?'MODE':'MENU',p(-.096,-.0487,-.004),.0047,0xefefeb,neg(V),U);
  text(s>0?'START':'HORN',p(-.094,-.049,-.023),.004,0xeeeee8,neg(V),U);
  if(s<0){
   ring(-.134,-.118,.028,gun,32);
   for(let j=0;j<34;j++)rod(p(-.132,.028*cos(j*tau/34),.028*sin(j*tau/34)),
      p(-.119,.028*cos(j*tau/34),.028*sin(j*tau/34)),.0012,graphite,5);
  }else ring(-.134,-.118,.021,enamel);
  ring(-.148,-.135,.028,nickel,24);
  const H1=p(-.154,.047,-.004);
  box(p(-.149,.023),[.042,.067,.029],cast,angle,.005);
  hex(plus(H1,Z,.018),Z,.0072);
  const end=p(.053,.069,-.012);
  handLever(s,[H1,p(-.143,.075,-.004),p(-.116,.083,-.003),p(-.083,.076,-.004),
   p(-.038,.071,-.008),p(.027,.068,-.009),end],.0074,alloy,11);
  ell(end,[.011,.011,.011],bright,14,7);
  part('fork');

  const jar=p(-.18,.049,.043);
  rod(p(-.165,.033),jar,.012,gun,14);
  box(jar,[.068,.046,.041],piano,angle,.009);
  box(plus(jar,Z,.021),[.069,.047,.005],graphite,angle,.0019);
  box(plus(jar,Z,.025),[.066,.044,.004],nickel,angle,.0016);
  for(const t of side)hex(p(-.18+t*.023,.049,.071),Z,.0033);
  for(const h of side)pipe([p(-.142,.025,h*.007),[s*.182,.304,1.019+h*.009],
   [s*.07,.379,.977+h*.016],[s*.082,.426,.958+h*.004],[s*.069,.449,.836],[s*.035,.328,.722]],h>0?.004:.005,ink,8);
  // Round chrome mirrors on swept, tapered arms.
  const [x,y,z,r]=dims.mirror,M=[s*x,y,z],base=p(-.129,.004,.026);
  const bend=plus(base,[-s*.012,-.005,.049]);
  rod(base,bend,.012,shade,16,.009);
  axis(plus(base,Z,.005),Z,.015,.006,silver,6);
  const detail=trialDetail();
  pipe([bend,plus(bend,[s*.009,0,.012]),[s*.334,.224,1.148],[s*.387,.213,1.166],[s*.421,.212,1.176]],detail?.0056:.0066,detail?[0xbfc2c6,.93,.128]:bright,detail?22:12);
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
 wheel(false);wheel(true);
 part('body');chassis();boxer();fishtails();paint();fender(false);
 part('fork');steering();fender(true);controls();
 return dims;
}
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
const dark='#222',two=n=>String(Math.floor(n)).padStart(2,'0');
function face(parent,[x,y,z,r,tilt],width=0,height=0){
 const node=new T.Group();node.name='Instrument';node.position.set(x,z,-y);node.rotation.x=-tilt;parent.add(node);
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 const scale=trialDetail()?2:1;canvas.width=canvas.height=512*scale;c.scale(scale,scale);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const mat=new T.MeshBasicMaterial({map,toneMapped:false});
 const plate=new T.Mesh(width?new T.PlaneGeometry(width,height):new T.CircleGeometry(r,80),mat);
 node.add(plate);plate.position.z=.0012;
 gaugeGlass(plate);
 c.translate(256,256);c.textAlign='center';c.textBaseline='middle';
 function circle(radius,color,x=0,y=0){
  c.beginPath();c.arc(x,y,radius,0,PI*2);c.fillStyle=color;c.fill();
 }
 function line(x,y,u,v,color,w=2){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
 }
 function print(s,x,y,n,col=dark,font='Arial'){
  c.font='bold '+n+'px '+font;c.fillStyle=col;c.fillText(s,x,y);
 }
 function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function needle(short=false){
  const tick=new T.Group();node.add(tick);
  const inner=short?.65:-.115,outer=.947;
  const hand=new T.Mesh(new T.BoxGeometry((outer-inner)*r,.00165,.00085),new T.MeshBasicMaterial({color:0xf0e8db}));
  hand.position.set((outer+inner)*r*.5,0,.0021);tick.add(hand);
  if(!short)for(const [radius,color,z] of [[.138,0x999991,.0029],[.119,0x11131a,.0033]]){
   const cap=new T.Mesh(new T.CircleGeometry(r*radius,48),new T.MeshStandardMaterial({color,metalness:.45,roughness:.38}));
   cap.position.z=z;node.add(cap);
  }
  return angle=>tick.rotation.z=-angle;
 }
 return {c,circle,line,print,box,needle,refresh:()=>map.needsUpdate=true,mat};
}

// Single 200 km/h speedometer. Trip, gear and riding mode are in the lower LCD.
export function meter(fork,d){
 const obj=face(fork,d.dials[0]),{circle,line,print,box}=obj;
 const ink='#15181a',white='#f8f4e9',light='#b3b8ac',silver='#9b9a91';
 circle(256,ink);circle(248,silver);circle(246,ink);
 const start=2.54,sweep=2*(PI-start)+PI;
 for(let j=0;j<=100;j++){
  const a=start+j*.01*sweep,u=cos(a),v=sin(a),big=j%10===0,l=big?212:j%5===0?219:228;
  line(l*u,l*v,239*u,239*v,white,big?5:j%5===0?3:2);
  if(big)print(j*2,u*187,v*187,28,white);
 }
 print('km/h',0,-104,19,white);
 for(const s of side){
  line(s*46,-104,s*104,-104,silver,2);
  line(s*47,-101,s*88,-101,silver,1);
 }
 box(-135,58,270,91,silver);box(-131,62,262,83,ink);
 const needle=obj.needle();
 let total=0,key='';
 return ({speed=0,gear=1,travel=0,env={},view=1})=>{
  total+=abs(travel);if(view!==1)return;
  const kph=abs(speed)*3.6,mode=env.snow>.05||env.rain>.09?'RAIN':'ROLL';
  needle(start+sweep*Math.min(1,kph/200));
  const hour=env.hour??10,clock=two(hour)+':'+two(hour*60%60),G=kph<1?'N':String(gear||1);
  const distance=(total*.001).toFixed(1),now=G+clock+distance+mode+env.lights;
  if(now===key)return;key=now;
  box(-127,65,254,77,light);
  print(mode,-78,85,23,ink);print(clock,10,85,22,ink,'monospace');
  line(68,66,68,140,ink,2);print(G,97,105,49,ink,'monospace');
  print('KM',-94,120,19,ink);print(distance,-3,119,32,ink,'monospace');
  circle(16,G==='N'?'#33905a':'#273a30',0,190);print('N',0,191,21,white);
  circle(13,env.lights?'#3872db':'#273045',51,185);
  print('ABS',-54,187,14,silver);
  obj.refresh();
 };
}
