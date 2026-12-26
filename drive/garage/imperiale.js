import {handLever} from './forms.js';
import {reservoir,press,upholstery,outlet,reflector,rimTurn,wiper} from './retro26forms.js';
// Benelli Imperiale 400, silver / black / gold. Metres, X right, Y forward, Z up.
// Dimensions: https://www.benelli.com/gb-en/products/imperiale-400
// Shape references: 2020 silver three-quarter photographs and Benelli press profile.
// Measurements between the specified hard points are visual estimates.
import {
 part,box,rod,ell,torus,tube,mesh,text,
 PI,sin,cos,abs,sqrt,hypot,sign,tau,side,X,Y,Z,graphite,enamel,iron,cast,silver,
 satin,bright,ink,piping,glass,gasket,seq,plus,mix,signed,axis,bolt,spline,curve,pipe,
 grid,shell,revolve,band
} from './forms.js';
const pearl=[0xd3d5da,.57,.208],gilt=[0xecaf52,.56,.237],black=[0x101113,.36,.189],
 stove=[0x242426,.43,.39],tread=[0x101114,.025,.83],leather=[0x242529,.028,.548],
 edge=[0x39383b,.024,.47],nickel=[0xc6c1b6,.78,.298],nickelEdge=[0xe6dccd,.81,.18],
 bronze=[0x9b6d49,.79,.295],pin=[0x99938d,.134,.661];
const WB=1.44,radii=[.3313,.3326],grip=[.333,.204,1.049],peg=[.205,-.052,.288],
 gripAxis=[.943,-.332,-.012],mirror=[.382,.189,1.247,.051],
 dials=[[-.064,.442,1.080,.047,.804],[.064,.442,1.080,.047,.804]],
 center=[0,.438,1.076,.018,.062,.804],
 head=[0,.626,.928],tail=[0,-.982,.738],seat=[0,-.302,.780],
 steeringAxis=[0,.415,.871],rake=Math.atan(.49);
const mirrorOutline=seq(60,i=>{
 const a=tau*i/60,u=signed(cos(a),.759),v=signed(sin(a),.759);
 return [.064*u+.003*v,.048*v+.0065*u+.002*cos(a*2)];
});
const outward=s=>[s,0,0],toward=s=>[0,s,0];
const unit=p=>p.map(x=>x/hypot(...p));
const axle=(x,y,z,r,w,m,k=24)=>axis([x,y,z],X,r,w,m,k);
const link=(a,b,w,h,m)=>box(mix(a,b,.5),[w,hypot(a[1]-b[1],a[2]-b[2]),h],m,
 [Math.atan2(b[2]-a[2],b[1]-a[1]),0,0],.002);
function tire(y,z,front){
 const w=front?.050:.065,r=front?.2413:.2286;
 const section=[[-1,.47],[-1,.27],[-.89,.108],[-.78,.02],[.78,.02],[.89,.108],[1,.27],
  [1,.47],[.96,.61],[.83,.745],[.645,.858],[.366,.965],[.168,.991],[0,1],
  [-.168,.991],[-.366,.965],[-.645,.858],[-.83,.745],[-.96,.61],[-1,.47]];
 // Reversed profile normals face out at the tyre crown.
 revolve(y,z,section.reverse().map(([u,v])=>[w*u,r+(z-r)*v]),'tire',72);
 for(const s of side){
  torus([w*s*.99,y,z],r+.026,.0016,tread,'x',68,5);
  torus([w*s*.863,y,z],r+.011,.0015,gasket,'x',68,5);
  for(let i=0;i<44;i++){
   const a=tau*(i+(s>0?.5:0))/44;
   const path=[[.083,.003,.999],[.33,.007,.972],[.48,.033,.93],[.699,.03,.839],[.87,.045,.72]];
   const pts=path.map(([u,t,v])=>[s*w*u,y+(r+(z-r)*v)*cos(a+t),z+(r+(z-r)*v)*sin(a+t)]);
   tube(pts,.0022,ink,5);
  }
 }
}
function brake(front,y,z){
 const x=front?-.068:.079,s=sign(x),R=front?.15:.12;
 const radial=(a,r,h=0)=>[x+s*h,y+r*cos(a),z+r*sin(a)];
 band(x,y,z,R-.036,R,.005,nickel,72);
 band(x,y,z,.043,.062,.006,satin,54);
 band(x+s*.004,y,z,.026,.05,.002,iron,54);
 for(let i=0;i<9;i++){
  const a=tau*i/9;
  const verts=[];
  for(const h of [-.002,.002]){
   for(const [t,r] of [[-.21,.06],[.026,.06],[.36,R-.03],[.19,R-.03]])verts.push(radial(a+t,r,h));
  }
  mesh(verts,[[0,1,2,3],[7,6,5,4],[0,3,7,4],[1,5,6,2]],satin);
  bolt(radial(a,.055,.003),outward(s),.0045);
 }
 for(let i=0;i<45;i++){
  const a=tau*i/45;
  for(const [r,t] of [[R-.009,0],[R-.021,.04]]){
   axle(...radial(a+t,r),.003,.0058,ink,6);
  }
  rod(radial(a,.034,.005),radial(a,.049,.005),.00175,silver,5);
 }
}
function wheel(front){
 part(front?'front':'rear');
 const y=front?WB/2:-WB/2,z=radii[front?0:1],rim=front?.2413:.2286,w=front?.029:.041;
 tire(y,z,front);
 rimTurn(y,z,w,rim*2,true);
 const profile=[[-w,rim+.006],[-w-.002,rim-.008],[-w+.002,rim-.013],[-w*.56,rim-.014],
 [-w*.38,rim-.023],[w*.38,rim-.023],[w*.56,rim-.014],[w-.002,rim-.013],[w+.002,rim-.008],[w,rim+.006]];
 revolve(y,z,profile.map(x=>x),bright,72);
 for(const s of side){
  torus([s*(w+.001),y,z],rim+.005,.0033,bright,'x',72,7);
  torus([s*w,y,z],rim-.01,.0028,satin,'x',72,7);
  const hub=front?.036:.046;
  axle(s*hub,y,z,.063,.01,satin,30);
  axle(s*(hub+.01),y,z,.054,.018,silver,32);
  for(let j=0;j<18;j++){
   const a=tau*(j*2+(s>0?1:0))/36;
   const b=a+(j%2?1:-1)*.812;
   const end=[s*.006,y+(rim-.021)*cos(a),z+(rim-.021)*sin(a)];
   const start=[s*(hub+.003),y+.057*cos(b),z+.057*sin(b)];
   rod(start,end,.00183,bright,6);
   rod(mix(start,end,.903),end,.0031,satin,6,.00455);
   ell(start,[.0042,.004,.004],bright,7,4);
  }
 }
 axle(0,y,z,.052,front?.077:.096,silver,32);
 axle(0,y,z,.026,front?.18:.208,nickel,26);
 rod([0,y,z-rim+.018],[0,y,z-rim+.048],.0034,silver);
 rod([0,y,z-rim+.039],[0,y,z-rim+.051],.0046,gasket,9);
 brake(front,y,z);
 if(!front){
  const c=-.085;
  band(c,y,z,.079,.106,.006,satin);
  band(c,y,z,.045,.053,.011,nickel);
  for(let i=0;i<9;i++){
   const a=tau*i/9;
   rod([c,y+.051*cos(a),z+.051*sin(a)],[c,y+.087*cos(a+.231),z+.087*sin(a+.231)],.009,satin,6);
   bolt([c-.005,y+.051*cos(a),z+.051*sin(a)],[-1,0,0],.005);
  }
  for(let i=0;i<42;i++){
   const a=tau*i/42,pt=[c,y+.106*cos(a),z+.106*sin(a)];
   box(pt,[.011,.011,.0075],nickel,[a,0,0]);
   if(cos(a)<0)axle(...pt,.004,.017,iron,7);
  }
  torus([c,y,z],.104,.0066,cast,'x',65,7);
 }
}

// Smooth laid-back case cover, outlined with a rolled edge and cast-in dowels.
function cover(profile,s,x1,x2,mat,bulge=.014,ridge=false){
 const pts=curve([profile.at(-1),...profile,profile[0],profile[1]],3).slice(3,-4);
 const cy=profile.reduce((a,b)=>a+b[0],0)/profile.length;
 const cz=profile.reduce((a,b)=>a+b[1],0)/profile.length;
 const rows=[[x1,.945],[x1+.008,.995],[x2-.008,1],[x2,.946],[x2+bulge*.84,.653],[x2+bulge,.175]];
 const point=(i,x,r)=>[s*x,cy+(pts[i][0]-cy)*r,cz+(pts[i][1]-cz)*r];
 grid(pts.length,rows.length-1,(u,v,i,j)=>point(i,...rows[j]),mat,s<0);
 mesh(pts.map((_,i)=>point(i,...rows.at(-1))),[seq(pts.length,i=>s<0?pts.length-1-i:i)],mat);
 if(ridge)tube(pts.map((p,i)=>point(i,x2-.003,.98)),.0022,ridge,6,true);
}
function engine(){
 const lower=[[-.169,.273],[-.123,.244],[-.041,.238],[.104,.238],[.143,.267],
 [.151,.406],[.115,.451],[.033,.46],[-.087,.454],[-.153,.406],[-.178,.332]];
 const headcover=[[.019,.655],[.048,.638],[.108,.643],[.14,.674],[.135,.722],[.101,.744],[.024,.735],[.009,.711]];
 box([0,-.018,.344],[.203,.316,.2],cast,null,.033);
 box([0,-.032,.225],[.129,.249,.069],iron,null,.018);
 // Upright long-stroke cylinder with alternating fin thickness and a rounded valve cover.
 box([0,.071,.563],[.146,.142,.248],black,null,.013);
 box([0,.066,.691],[.182,.208,.089],stove,null,.019);
 for(let i=0;i<17;i++){
  const top=i>7,z=.457+i*.0121+(top?.008:0);
  const wide=top?.221:.173,depth=top?.198:.151;
  box([0,.068,z],[wide,depth,.0052],stove,null,.0024);
  for(const s of side){
   box([s*wide*.496,.068,z+.00065],[.0028,depth-.025,.0019],i%3?graphite:satin);
  }
 }
 for(const s of side){
  const S=outward(s);
  cover(lower,s,.079,.119,stove,.016,iron);
  for(const [y,z] of [[-.159,.286],[-.146,.394],[-.105,.438],[-.049,.454],[.043,.454],[.116,.442],[.147,.373],[.122,.261],[-.06,.242]])
   bolt([s*.119,y,z],S,.0054);
  cover(headcover,s,.07,.117,stove,.008,graphite);
  box([s*.106,.068,.544],[.031,.073,.182],stove,null,.007);
  for(let i=0;i<7;i++)box([s*.122,.068,.477+i*.008],[.003,.061,.003],graphite);
  for(const t of side)rod([s*.122,.068+t*.036,.461],[s*.122,.068+t*.036,.644],.004,iron,9);
  axle(s*.127,.074,.599,.018,.014,iron,17);
  bolt([s*.134,.074,.599],S,.009);
  axle(s*.122,.067,.673,.016,.013,stove);
  rod([s*.123,.064,.619],[s*.145,.076,.647],.008,ink);
  pipe([[s*.145,.076,.647],[s*.144,.055,.669],[s*.117,.01,.686],[s*.105,-.048,.712],[s*.055,-.086,.706]],.004,gasket,7);
  for(let j=0;j<3;j++)bolt([s*.11,.143-.076*j,.671],S,.005);
   rod([s*.059,.148,.696],[s*.041,.209,.642],.0058,silver,8);
   rod([s*.041,.209,.642],[s*.014,.343,.692],.013,black);
   rod([s*.041,.209,.642],[s*.065,.149,.559],.0077,iron);
   bolt([s*.054,.209,.642],S,.005);
 }
 // Clutch casing, inspection caps and left generator housing.
 cover([[-.152,.288],[-.061,.276],[.011,.285],[.033,.35],[.083,.372],
 [.144,.377],[.149,.414],[.113,.439],[-.08,.438],[-.141,.39]],1,.11,.133,stove,.011,cast);
 axle(.139,.068,.298,.047,.028,black,32);
 torus([.153,.068,.298],.041,.003,satin,'x',32,6);
 axle(.157,.068,.298,.026,.009,cast,24);
 for(const t of side)bolt([.153,.068+.035*t,.298],X,.004);
 axle(.138,-.133,.3,.019,.014,cast,22);
 axle(.145,-.133,.3,.013,.007,ink,20);
 cover([[-.027,.307],[.075,.264],[.122,.286],[.158,.358],[.141,.431],
 [.054,.449],[-.024,.417],[-.054,.357]],-1,.114,.147,stove,.012,iron);
 for(const [y,z,r] of [[.059,.352,.029],[.128,.393,.015]]){
  axle(-.157,y,z,r,.012,iron);
  box([-.164,y,z],[.003,r*1.47,.0035],ink,[-.45,0,0]);
 }
 axle(-.129,-.106,.352,.062,.022,cast,26);
 axle(-.141,-.106,.352,.022,.009,iron,16);
 // Intake boot, throttle body, starter and oil line.
 axis([0,-.034,.587],Y,.047,.126,ink);
 for(let k=0;k<6;k++)axis([0,-.010-k*.012,.587],Y,.05,.006,cast);
 axis([0,-.098,.587],Y,.059,.076,satin);
 box([0,-.101,.543],[.138,.057,.114],iron,null,.008);
 axle(0,-.075,.468,.037,.202,graphite);
 // Airbox, filter elbow, throttle cable and twin fuel lines.
 box([0,-.263,.568],[.189,.207,.196],stove,null,.033);
 axis([0,-.165,.569],Y,.047,.112,gasket,18);
 for(let i=0;i<4;i++)axis([0,-.13-.012*i,.569],Y,.051,.007,graphite,17);
 for(const s of side){
  const S=outward(s);
  axle(s*.082,-.097,.545,.037,.026,black,24);
  axle(s*.096,-.097,.545,.026,.006,graphite,20);
  bolt([s*.099,-.097,.545],S,.005);
  pipe([[s*.098,-.099,.569],[s*.117,-.097,.589],[s*.129,-.135,.582],[s*.134,-.157,.613],[s*.11,-.151,.708]],.0053,iron,8);
  pipe([[s*.074,-.105,.48],[s*.089,-.144,.454],[s*.089,-.205,.486],[s*.102,-.235,.536]],.008,black,9);
  rod([s*.086,-.139,.51],[s*.103,-.261,.479],.0075,cast);
  box([s*.084,-.25,.507],[.056,.109,.053],graphite,null,.011);
  for(const h of [.502,.522])bolt([s*.114,-.227,h],S,.004);
 }
 pipe([[.074,.119,.419],[.121,.16,.455],[.137,.19,.538],[.11,.13,.558]],.004,iron);
}
function exhaust(){
 // Oxidized elbow with a brushed cover and two domed screws.
 const header=[[.038,.136,.613],[.056,.221,.61],[.074,.273,.584],
 [.093,.288,.535],[.105,.264,.443],[.12,.203,.265],
 [.136,.16,.227],[.141,.099,.214],[.148,-.143,.214],[.168,-.359,.219]];
 pipe(header,.024,bronze,20);
 rod(header[0],mix(header[0],header[1],.42),.033,cast,16);
 pipe(header.slice(5),.0255,nickel,18);
 const from=[.134,.282,.52],to=[.158,.188,.262];
 rod(from,to,.036,nickel,20);
 for(const t of [0,1])ell(t?to:from,[.036,.036,.036],nickel,20,9);
 for(const t of [.098,.895]){
  const p=plus(mix(from,to,t),X,.035);
  axle(...p,.012,.004,satin);bolt(plus(p,X,.003),X,.005);
 }
 // Slightly upswept single torpedo. Asymmetric outer shield over the body.
 shell([[-1.086,.029,.029,.279,.184],[-.98,.031,.031,.275,.184],[-.958,.045,.045,.271,.184],
 [-.942,.051,.051,.27,.184],[-.891,.052,.052,.267,.183],[-.345,.053,.053,.233,.174],
 [-.26,.049,.049,.226,.168],[-.209,.035,.035,.218,.16],[-.114,.025,.025,.213,.147]],nickel,.997,28);
 outlet([.184,-1.086,.279],.029,.037,nickelEdge,nickel,true);
 const path=[[-.64,.267,.019],[-.615,.261,.042],[-.555,.256,.047],[-.32,.242,.049],[-.19,.23,.029],[-.114,.226,.008]];
 const sections=curve(path,4);
 grid(13,sections.length-1,(u,v,i,j)=>{
  const [y,z,h]=sections[j],a=u*2.75-1.375;
  return [.197+.037*cos(a)+.057*Math.min(0,-y-.303),y,z+h*sin(a)];
 },nickelEdge,true,false);
 for(const y of [-.551,-.377,-.148])bolt([y<-.3?.232:.222,y,.213-y*.079],X,.005);
}
function spring(a,b,r,wire,loops,mat){
 const dir=unit(b.map((t,i)=>t-a[i])),v=[0,dir[2],-dir[1]];
 tube(seq(loops*11+1,i=>plus(plus(mix(a,b,i/(loops*11)),X,cos(i*tau/11)*r),v,sin(i*tau/11)*r)),wire,mat,6);
}
function shocks(s){
 const p=[s*.118,-.812,.344],q=[s*.118,-.555,.646],S=outward(s);
 const f=t=>mix(p,q,t);
 rod(p,q,.013,bright,12);
 rod(f(.637),q,.024,black,16);
 rod(p,f(.25),.020,enamel,16);
 for(const t of [.212,.78]){
  rod(f(t-.012),f(t+.012),.039,bright,20);
  rod(f(t-.029),f(t-.012),.033,iron,20);
 }
 spring(f(.225),f(.764),.031,.0054,9,black);
 for(const v of [p,q]){
  axle(...v,.022,.043,cast,16);
  bolt(plus(v,S,.021),S,.011);
 }
}
function drive(){
 // Two straight loaded chain runs and folded return guard.
 for(const s of side){
  const a=[-.086,-.725,.333+s*.104],b=[-.086,-.15,.323+s*.047];
  rod(a,b,.0064,iron,7);
  for(let i=0;i<37;i++){
   const p=mix(a,b,i/36);
   box(p,[.013,.017,.009],i%2?nickel:graphite,[-s*.099,0,0]);
   axle(...p,.0036,.016,satin,6);
  }
 }
 link([-.092,-.826,.471],[-.092,-.268,.41],.047,.024,black);
 link([-.093,-.83,.461],[-.093,-.684,.45],.035,.056,enamel);
 box([.081,-.781,.419],[.054,.089,.066],silver,[-.512,0,0],.012);
 for(const y of [-.794,-.762])axle(.106,y,.419,.014,.011,bright,13);
 pipe([[.089,-.768,.433],[.096,-.71,.448],[.093,-.504,.396],[.103,-.306,.382],[.095,-.208,.44]],.0045,iron);
}

function chassis(){
 const neck=[0,.422,.866],frontBrace=[0,.349,.683];
 rod([0,.457,.791],[0,.376,.964],.036,black,24);
 rod([0,.421,.851],[0,-.132,.719],.031,enamel,16);
 rod([0,.454,.799],frontBrace,.028,enamel);
 for(const s of side){
  const S=outward(s),pt=(y,z,x=.086)=>[s*x,y,z];
  pipe([neck,pt(.254,.769,.055),pt(.028,.712),pt(-.186,.683,.098),
   pt(-.428,.69,.094),pt(-.564,.659,.102),pt(-.682,.659,.092),pt(-.855,.604,.084)],.015,black,14);
  pipe([frontBrace,pt(.329,.61,.064),pt(.301,.54,.074),pt(.196,.259),
   pt(.135,.195),pt(.066,.187),pt(-.168,.187),pt(-.229,.231),pt(-.284,.335),pt(-.312,.443),
   pt(-.356,.569),pt(-.421,.681,.094)],.0157,enamel,13);
  pipe([pt(-.56,.64,.102),pt(-.49,.54,.104),pt(-.375,.401,.105),pt(-.29,.307,.104),
   pt(-.248,.29,.102)],.018,black,14);
  link(pt(-.24,.307,.106),pt(-.795,.333,.106),.033,.062,enamel);
  link(pt(-.296,.329,.125),pt(-.555,.399,.125),.016,.017,iron);
  link(pt(-.555,.399,.125),pt(-.62,.344,.125),.017,.017,iron);
  axle(...pt(-.244,.345,.106),.045,.021,cast,20);
  bolt(pt(-.244,.345,.119),S,.012);
  box(pt(-.731,.333,.112),[.043,.116,.055],iron,[.025,0,0],.004);
  bolt(pt(-.72,.333,.134),S,.014);
  bolt(pt(.245,.489,.086),S,.009);
  bolt(pt(.305,.576,.08),S,.007);
  rod(pt(-.216,.383,.106),pt(-.468,.426,.134),.0095,black,8);
  rod(pt(-.335,.484,.096),pt(-.468,.426,.134),.01,black,8);
  // Folding pillion pegs next to the rear shock and its rack support.
  const a=pt(-.465,.424,.135),b=pt(-.54,.495,.16);
  rod(a,b,.013,cast,10);
  for(let i=1;i<=11;i++)rod(mix(a,b,i/12-.035),mix(a,b,i/12+.03),.0155,piping,10);
  bolt(a,S,.007);
  shocks(s);
  // Centre controls and rubber-block footrests.
  rod(pt(-.161,.247),pt(-.052,.286,.143),.016,cast,9);
  rod(pt(-.052,.286,.133),pt(-.052,.286,.253),.013,black,12);
  box(pt(-.052,.283,.205),[.103,.057,.035],ink,null,.009);
  for(let i=0;i<11;i++)box(pt(-.052,.286,.161+.0087*i),[.006,.059,.039],piping,null,.0028);
  bolt(pt(-.052,.278,.252),S,.004);
  // Linkage, foot brake on right and selector on left.
  const pivot=pt(-.133,.267,.152),end=pt(.116,.303,.176);
  pipe([pivot,pt(-.072,.24,.162),pt(-.009,.245,.17),pt(.079,.267,.174),end],.0085,graphite,9);
  bolt(pivot,S,.006);
  if(s>0){
   box(pt(.116,.31,.195),[.063,.038,.01],satin,null,.003);
   for(let j=0;j<6;j++)box(pt(.117,.316,.172+.009*j),[.004,.036,.004],iron);
  }else rod(end,pt(.116,.303,.225),.012,gasket,14);
  // External rear fender brace, its chromed passenger handle and paired upper stays.
  pipe([pt(-.469,.649,.114),pt(-.619,.687,.114),pt(-.756,.701,.114),pt(-.883,.669,.114),pt(-.965,.61,.114)],.023,black,12);
  for(const [y,z] of [[-.47,.646],[-.615,.677],[-.74,.684],[-.87,.664],[-.946,.61]])bolt(pt(y,z,.137),S,.009);
  pipe([pt(-.557,.645,.137),pt(-.613,.658,.157),pt(-.691,.681,.158),pt(-.741,.684,.137)],.0094,bright,10);
  bolt(pt(-.741,.683,.154),S,.008);
  pipe([pt(-.632,.661,.125),pt(-.639,.557,.128),pt(-.7,.503,.122),pt(-.977,.547,.12),pt(-1.038,.576,.109)],.0069,black,9);
  rod(pt(-.978,.547,.119),pt(-1.061,.426,.117),.008,enamel);
 }
 // Muffler support bracket, rise to passenger footrest, and folded side stand.
 box([.16,-.468,.333],[.026,.114,.104],silver,[-.086,0,0],.011);
 box([.174,-.468,.331],[.003,.046,.016],ink,[-.086,0,0],.001);
 for(const n of side)bolt([.174,-.463+.039*n,.367],X,.008);
 pipe([[-.096,-.195,.217],[-.133,-.255,.188],[-.146,-.394,.175],[-.195,-.465,.191]],.0096,iron);
 box([-.195,-.465,.191],[.049,.035,.01],cast,.16,.003);
 axle(0,-.202,.196,.022,.254,iron,18);
 drive();
}

function fender(front){
 const y=front?.72:-.72,z=front?.3313:.3326;
 const width=front?.071:.093,r=front?.374:.407;
 const profile=front?[[-1,-.063],[-1,-.034],[-.94,-.02],[-.8,-.012],[-.57,-.006],
 [-.28,-.001],[0,0],[.28,-.001],[.57,-.006],[.8,-.012],[.94,-.02],[1,-.034],[1,-.063]]
 :[[-1,-.068],[-1,-.04],[-.953,-.021],[-.762,-.006],[-.382,-.002],[0,0],[.382,-.002],
 [.762,-.006],[.953,-.021],[1,-.04],[1,-.068]];
 const point=(u,j)=>{
  const [x,h]=profile[j],end=front?1.59:1.114,start=front?-.612:-1.099;
  const a=start+(end-start)*u+.069*x*x*(1-2*u);
  return [width*x,y-(r+h)*sin(a),z+(r+h)*cos(a)];
 };
 grid(42,profile.length-1,(u,v,i,j)=>point(u,j),black,false,false);
 // Shallow pressed spine above the central crown, rolled down at each tip.
 grid(42,6,(u,v,i,j)=>{
  const p=point(u,(profile.length-1)/2),ramp=sin(PI*u)*sin(PI*v)*.0037;
  return [(2*v-1)*.0105,p[1]+ramp*(p[1]-y)/r,p[2]+ramp*(p[2]-z)/r];
 },black,false,false);
 for(const j of [0,profile.length-1])tube(seq(41,i=>point(i/40,j)),.0038,enamel,7);
 for(const i of [0,1])tube(profile.map((_,j)=>point(i,j)),.003,front?cast:black);
 if(front)for(const s of side){
  const p=[s*.09,.647,.496];
  rod(p,[s*.066,.456,.544],.004,stove);
  rod(p,[s*.065,.802,.641],.004,stove);
  for(const y of [.455,.802])bolt([s*.071,y,y<.5?.544:.641],outward(s),.005);
 }
}
// Split, stitched saddle. The rider scoop, pivot and coil pair are distinct parts.
function saddles(){
 const profile=[[-.527,.033,.012,.767],[-.509,.103,.042,.764],[-.476,.14,.047,.766],
 [-.443,.15,.054,.754],[-.379,.146,.059,.733],[-.308,.131,.056,.724],
 [-.225,.105,.048,.734],[-.158,.074,.032,.752],[-.139,.055,.023,.758]];
 const rider=upholstery('benelli',false,profile,leather,.72,40,5);
 const passenger=upholstery('benelli',true,[[-.856,.056,.018,.789],[-.837,.107,.041,.794],[-.806,.128,.049,.795],
 [-.708,.134,.049,.79],[-.582,.123,.047,.785],[-.538,.109,.04,.783],[-.522,.079,.026,.779]],leather,.463,34,4);
 shell([[-.836,.078,.021,.749],[-.779,.124,.022,.747],[-.616,.112,.023,.742],[-.536,.087,.013,.743]],black);
 for(const s of side){
  for(const [shape,end,angle] of [[passenger,6,.784],[rider,8,.69]]){
   const A=s>0?angle:PI-angle;
   tube(seq(42,i=>shape(end*i/41,A,.001)),.00192,edge,6);
   for(let i=0;i<26;i++){
    const f=t=>shape((i+t)*end/26,A+.038*s,.0013);
    rod(f(.12),f(.74),.00062,pin,4);
   }
  }
  tube(seq(20,j=>rider(3.42+j*.035,(s>0?.68:PI-.68)-s*.085*j,.0011)),.0017,piping,5);
  const p=[s*.087,-.454,.672],q=[s*.087,-.454,.731];
  spring(p,q,.023,.0041,5,graphite);
  for(const end of [p,q])axis(end,Z,.028,.008,enamel,14);
  link([s*.078,-.45,.717],[s*.078,-.15,.72],.025,.014,black);
  axle(s*.098,-.183,.713,.021,.038,iron);
  bolt([s*.12,-.183,.713],outward(s),.006);
  const P=(x,y,z)=>[s*x,y,z];
  pipe([P(.127,-.732,.757),P(.132,-.794,.757),P(.123,-.856,.769),P(.119,-.87,.812),
   P(.109,-.875,.862),P(.077,-.878,.881),P(.0,-.878,.882)],.008,black,10);
  for(let j=0;j<2;j++)bolt(P(.141,-.741-.036*j,.758),outward(s),.005);
 }
}

// Rubber knee pads project directly onto the curved tank skin.

function tank(){
 const profile=[[-.146,.055,.015,.748],[-.131,.069,.036,.762],[-.079,.091,.054,.779],
 [.009,.121,.077,.804],[.089,.147,.092,.821],[.173,.158,.105,.835],
 [.23,.158,.104,.838],[.276,.141,.098,.835],[.314,.112,.088,.836],
 [.339,.063,.059,.843],[.344,.026,.039,.844]];
 const exponent=.665;
 const surface=reservoir('benelli',profile,pearl,exponent,52,5);
 function outside(y,z,s,depth){
  let i=1;
  while(i<profile.length-1&&profile[i][0]<y)i++;
  let a=i-1,b=i;
  for(let j=0;j<11;j++){
   const mid=(a+b)*.5;
   if(spline(profile,mid)[0]<y)a=mid;else b=mid;
  }
  const row=spline(profile,(a+b)/2);
  let lo=-PI*.5,hi=PI*.5;
  for(let j=0;j<10;j++){
   const mid=(lo+hi)*.5;
   if(press('benelli',row,mid,s,0,exponent)[2]<z)lo=mid;else hi=mid;
  }
  const Q=press('benelli',row,(lo+hi)*.5,s,0,exponent);
  return [Q[0]+s*depth,y,Q[2]];
 }
 for(const s of side){
  // Each pad is a quad patch. Pull the rear end of the knee pad into a shallow notch.
  const pad=(u,v,h=.006)=>{
   const y=-.111+.136*u+.029*v+.003*sin(v*PI),e=Math.pow(abs(u*2-1),6);
   const lo=.755+.002*u+.008*e,hi=.786+.07*u+.008*sin(u*PI)-.009*e;
   return outside(y,lo+(hi-lo)*v,s,h);
  };
  const frame=(fn,h)=>[...seq(23,i=>fn(i/23,0,h)),...seq(10,i=>fn(1,i/10,h)),
   ...seq(23,i=>fn(1-i/23,1,h)),...seq(10,i=>fn(0,1-i/10,h))];
  grid(22,17,(u,v)=>pad(u,v),ink,s<0,false);
  tube(frame(pad,.004),.004,gasket,8,true);
  tube(frame(pad,.006),.00132,piping,6,true);
  // Molded diagonal herringbone on the knee grips.
  for(let j=0;j<6;j++)for(let i=0;i<10;i++)for(let k=0;k<3;k++){
   const mark=n=>pad((i+.17+.29*k)/10+.031*(n-.5)*((j+i)%2?1:-1),(j+.09+n*.8)/6,.00695);
   tube([mark(0),mark(.5),mark(1)],.00085,edge,4);
  }
  const angle=s===1?-.86:PI+.86;
  tube(seq(45,j=>surface(j*10/44,angle,.0018)),.0022,nickelEdge,6);
 }
 // Four concentric cap shoulders, raised hinge, cover, lock and recess.
 for(const [z,r,m,h] of [[.943,.048,pearl,.011],[.95,.043,gasket,.004],[.954,.041,bright,.006],[.958,.031,nickel,.005]])
  axis([0,.186,z],Z,r,h,m,40);
 box([0,.205,.963],[.041,.025,.011],bright,null,.003);
 axis([0,.173,.962],Z,.012,.004,graphite,20);
 box([0,.173,.965],[.016,.002,.001],ink);
 for(const s of side)bolt([s*.03,.189,.957],Z,.0024);
}
function lockers(){
 const profile=[[-.451,.61],[-.416,.559],[-.34,.531],[-.262,.523],[-.213,.546],
 [-.175,.628],[-.196,.671],[-.301,.661],[-.405,.638]];
 for(const s of side){
  cover(profile,s,.047,.136,black,.012,graphite);
  cover(profile.map(([y,z])=>[.88*y-.036,.86*z+.082]),s,.13,.142,black,.012,graphite);
  const lip=curve([[-.402,.638],[-.357,.649],[-.291,.655],[-.228,.667],[-.194,.666]],4);
  tube(lip.map(([y,z])=>[s*.135,y,z]),.0028,stove,6);
  if(s===1){
   axle(.149,-.223,.62,.014,.013,bright,16);
   axle(.156,-.223,.62,.01,.003,iron,16);
   box([.158,-.223,.62],[.002,.002,.013],ink);
  }
  cover([[-.133,.629],[-.071,.596],[-.043,.615],[-.052,.683],[-.123,.673]],s,.022,.114,cast,.007,graphite);
  box([s*.084,-.104,.698],[.033,.093,.049],graphite,null,.006);
  for(let i=0;i<3;i++)box([s*.103,-.134+.03*i,.699],[.005,.017,.025],black,[-.239,0,0],.002);
 }
}
function indicators(front){
 const d=front?1:-1;
 for(const s of side){
  const x=front?.214:.187,y=front?.533:-1.006,z=front?.93:.594,p=[s*x,y,z],D=toward(d);
  const at=t=>plus(p,D,t);
  rod([s*.055,y,z],[s*(x-.011),y,z],.01,black);
  for(let j=0;j<4;j++)axis([s*(x-.05-j*.006),y,z],X,.013,.004,gasket,10);
  rod(at(-.052),at(.014),.011,bright,24,.037);
  ell(at(-.017),[.028,.04,.028],bright,18,8);
  axis(at(.013),D,.037,.006,nickel,24);
  axis(at(.022),D,.036,.014,'amber',26);
  ell(at(.028),[.036,.006,.036],'amber',22,8);
  for(let j=1;j<4;j++)torus(at(.034-.00047*j*j),.008*j,.001,[0xff9725,.19,.24],'y',24,4);
 }
}
function rear(){
 fender(false);
 // Black fender cover and rear number carrier sloping under the lamp.
 box([0,-1.014,.616],[.157,.111,.058],black,[-.33,0,0],.015);
 box([0,-1.064,.558],[.095,.022,.029],'tail',[-.42,0,0],.004);
 for(const s of side){
  link([s*.055,-1.035,.597],[s*.055,-1.098,.449],.029,.015,iron);
  bolt([s*.057,-1.076,.537],[0,-1,0],.004);
 }
 const a=-.39,n=[0,-cos(a),-sin(a)],up=[0,-sin(a),cos(a)],plate=[0,-1.091,.489];
 box(plate,[.191,.011,.092],black,[a,0,0],.003);
 box(plus(plate,n,.007),[.182,.004,.084],0xe6e4db,[a,0,0]);
 text('ZH-175',plus(plate,n,.011),.029,ink,n,up);
 for(const s of side)bolt(plus(plus(plus(plate,n,.011),X,s*.071),up,.031),n,.0036);
 // Round inclined tail lamp. Reflector ribs remain visible when braking.
 const lamp=t=>plus([0,-.932,.703],[0,-.961,.277],t);
 rod(lamp(-.016),lamp(.032),.026,black,22,.042);
 rod(lamp(.031),lamp(.048),.041,bright,32);
 rod(lamp(.048),lamp(.071),.04,'tail',32);
 ell(lamp(.071),[.04,.013,.039],'brake',28,10,[-.28,0,0]);
 for(let i=1;i<5;i++)torus(lamp(.084-.00044*i*i),i*.008,.0012,'tail',[0,-.961,.277],28,5);
 indicators(false);
}

function steering(){
 part('fork');
 // 41 mm telescopic forks with 121 mm nominal travel. Offset axle at y=.720.
 const F=unit([0,-.49,1]);
 axle(0,.72,.3313,.016,.25,satin);
 for(const s of side){
  const S=outward(s),at=z=>[s*.107,.72-.49*(z-.3313),z];
  wiper(at(.658),F,.0205);
  for(const [a,b,r,m,t] of [
   [.318,.427,.029,stove,.029],[.427,.641,.029,stove,.033],
   [.641,.65,.035,graphite,.035],[.65,.658,.031,ink,.027],
   [.651,.979,.0205,bright,.0205],[.807,.823,.039,black,.039],
   [.823,.961,.033,black,.033],[.961,.966,.033,silver,.033],
   [.966,.989,.031,enamel,.031],[.989,.995,.024,silver,.024]
  ])rod(at(a),at(b),r,m,24,t);
  bolt(at(.996),F,.013);
  axle(...at(.3313),.026,.053,graphite,20);
  bolt(plus(at(.3313),S,.027),S,.014);
  const orange=plus(at(.526),S,.032);
  box(orange,[.006,.032,.087],iron,[.455,0,0],.0028);
  box(plus(orange,S,.005),[.005,.025,.077],'amber',[.455,0,0],.002);
  for(const h of [.808,.83,.959,.978])bolt(plus(at(h),S,.032),S,.0055);
  rod(at(.816),[0,.444,.82],.021,black,12);
  rod(at(.98),[0,.358,.982],.021,black,12);
  rod(at(.93),[s*.107,.543,.934],.025,black,12);
  rod(at(.831),[s*.107,.544,.882],.021,enamel,12);
  bolt([s*.123,.541,.927],S,.011);
 }
 axis([0,.358,.984],F,.034,.026,graphite,22);
 axis([0,.353,.995],F,.023,.016,nickel,6);
 box([-.075,.587,.382],[.057,.068,.114],satin,[-.299,0,0],.009);
 for(const h of [.342,.425]){
  rod([-.108,.604,h],[-.107,.72-.49*(h-.3313),h+.006],.011,cast);
 }
 for(const y of [.567,.591])axle(-.099,y,.39,.016,.019,nickelEdge,14);
 for(const h of [.339,.435])bolt([-.102,.593,h],[-1,0,0],.006);
 pipe([[-.08,.57,.419],[-.097,.557,.48],[-.106,.536,.581],[-.091,.511,.691],[-.079,.47,.807],
 [-.107,.372,.947],[-.102,.324,1.04]],.0048,iron,7);
 fender(true);
}
function front(){
 const lamp=t=>plus(head,Y,t);
 ell(lamp(-.085),[.094,.084,.093],black,32,20);
 axis(lamp(-.036),Y,.095,.049,enamel,42);
 axis(lamp(-.009),Y,.096,.024,bright,50);
 torus(lamp(.003),.089,.0046,bright,'y',48,7);
 torus(lamp(.005),.085,.0025,gasket,'y',46,7);
 reflector(lamp(.011),.081,.008,21,true);
 // Fluted lens and the oval inner shield of the halogen reflector.
 for(let i=-11;i<=11;i++){
  const k=sqrt(1-(i/12)**2),x=.007*i;
  tube(seq(10,j=>{
   const t=(j/9-.5)*1.8;
   return plus(plus(lamp(.013+.0102*k*sqrt(1-t*t)),X,x),Z,.084*t*k);
  }),.00074,[0xb4bec0,.49,.184],4);
 }
 torus(lamp(.023),.019,.0023,bright,'y',26,5);
 for(const s of side)bolt([s*.09,.609,.929],outward(s),.0047);
 indicators(true);
}
function instruments(){
 const tilt=dials[0][4],face=[0,-cos(tilt),sin(tilt)],up=[0,sin(tilt),cos(tilt)],C=center.slice(0,3);
 const dash=(x,v,t)=>plus(plus(plus(C,X,x),up,v),face,t);
 for(const [x,y,z,r] of dials){
  const p=[x,y,z],at=t=>plus(p,face,t);
  rod(at(-.082),at(-.033),.037,stove,36,.0525);
  rod(at(-.033),at(-.016),.053,black,42);
  rod(at(-.016),at(-.001),.0535,bright,48);
  torus(p,.0506,.00385,bright,face,52,8);
  torus(p,.0476,.0011,gasket,face,50,6);
  rod(at(-.079),[x,.426,.963],.013,iron,13);
 }
 box(dash(0,0,-.034),[.171,.046,.108],black,[-tilt,0,0],.012);
 box(dash(0,0,-.012),[.083,.022,.098],stove,[-tilt,0,0],.009);
 box(dash(0,0,-.002),[.021,.003,.065],ink,[-tilt,0,0],.0012);
 for(const s of side)bolt(dash(.009*s,.039,.0003),face,.0031);
 const key=[0,.367,1.03],pos=t=>plus(key,face,t);
 rod(pos(-.034),pos(.003),.023,cast,24);
 torus(pos(.003),.022,.0018,bright,face,32,6);
 text('LOCK',[0,.36,1.021],.005,bright,face,up);
 rod(pos(0),pos(.019),.006,silver,10);
 box(pos(.029),[.024,.021,.008],black,[-tilt,0,0],.004);
 rod([0,.37,.991],[0,.368,1.013],.023,black,18);
}
function mirrorBody(s){
 const [x,y,z]=mirror,p=[s*x,y,z];
 const point=(i,h,k)=>[p[0]+s*mirrorOutline[i][0]*k,y+h,z+mirrorOutline[i][1]*k];
 const rows=[[.001,.99],[.006,1.064],[.012,1.073],[.022,.957],[.028,.666],[.031,.208],[.031,.001]];
 grid(60,rows.length-1,(u,v,i,j)=>point(i,...rows[j]),bright,s>0);
 tube(seq(60,i=>point(i,.0009,1.001)),.0028,black,7,true);
 tube(seq(60,i=>point(i,.004,1.064)),.0021,bright,7,true);
 const base=[s*.226,.279,1.074];
 const pts=[base,[s*.229,.28,1.122],[s*.238,.272,1.145],
 [s*.294,.244,1.219],[s*.318,.23,1.244],[s*.343,.218,1.244],[s*.374,.216,1.244]];
 pipe(pts,.0061,bright,12);
 axis(plus(base,Z,.008),Z,.013,.027,enamel,14);
 axis(plus(base,Z,.025),Z,.009,.009,bright,6);
 axis(plus(base,Z,.036),Z,.008,.013,nickel,14);
 ell(pts[5],[.016,.012,.012],bright,14,8);
}
function controls(){
 axis([0,.322,1.017],X,.012,.195,bright,20);
 for(const s of side){
  const c=[s*.046,.325,1.016];
  rod([s*.046,.366,.97],c,.019,black,15);
  box(c,[.027,.063,.03],stove,[-.289,0,0],.007);
  for(const t of side)bolt([s*.046,.325+t*.02,1.033-t*.005],Z,.0066);
  const P=[s*grip[0],grip[1],grip[2]],D=[s*gripAxis[0],gripAxis[1],gripAxis[2]],at=u=>plus(P,D,u);
  const rot=-s*.339,N=[-.332*s,-.943,0],switchAt=(u,v,h)=>plus(plus(at(u),N,v),Z,h);
  pipe([[s*.054,.322,1.017],[s*.091,.322,1.017],[s*.132,.306,1.027],
   [s*.19,.257,1.049],at(-.106),at(-.057)],.012,bright,18);
  if(s>0)part('twist');
  rod(at(-.061),at(.052),.0165,'rubber',24);
  for(const t of [-.062,.052])rod(at(t-.002),at(t+.002),.0192,gasket,20);
  for(let j=0;j<24;j++){
   const t=-.057+.0045*j;
   rod(at(t),at(t+.0016),.0171,piping,14);
  }
  for(let j=0;j<12;j++){
   const a=j*tau/12,n=plus(N.map(x=>x*cos(a)),Z,sin(a));
   tube(seq(7,k=>plus(at(-.05+.016*k),n,.017)),.0006,gasket,4);
  }
  part('fork');
  rod(at(.052),at(.081),.0184,graphite,18);
  rod(at(.08),at(.083),.015,black,18);
  bolt(at(.082),D,.0041);
  // Cast switch housings with a red rocker, starter, indicators and horn.
  const atBox=(v,h)=>switchAt(-.083,v,h);
  box(at(-.083),[.041,.056,.064],stove,rot,.008);
  axis(at(-.101),D,.027,.007,black,24);
  box(atBox(.026,.004),[.036,.012,.049],black,rot,.004);
  box(atBox(.022,.028),[.026,.026,.017],s===1?0xd32c1b:graphite,rot,.003);
  box(atBox(.032,.002),[.019,.015,.013],s===1?0xee2817:graphite,rot,.003);
  box(atBox(.027,-.019),[.026,.014,.013],graphite,rot,.002);
  text(s>0?'I    O':'HI    LO',atBox(.034,.016),.0054,bright,N);
  text(s>0?'START':'HORN',atBox(.036,-.019),.0051,bright,N);
  const anchor=[s*.226,.279,1.058],tip=[s*.391,.252,1.027];
  box([s*.219,.262,1.054],[.049,.051,.023],black,rot,.003);
  bolt(anchor,Z,.0065);
  handLever(s,[anchor,[s*.247,.294,1.052],[s*.286,.291,1.044],[s*.354,.265,1.033],tip],.0068,bright,10);
  ell(tip,[.0105,.0105,.0105],bright,10,6);
  part('fork');
  if(s>0){
   box([.191,.287,1.082],[.071,.042,.046],black,rot,.004);
   box([.191,.287,1.106],[.073,.045,.007],graphite,rot,.002);
   for(const t of side)bolt([.191+t*.027,.287-t*.009,1.11],Z,.003);
   for(let i=0;i<3;i++)box([.191,.279+.007*i,1.11],[.034,.0015,.001],iron,rot);
   rod([.188,.265,1.08],[.185,.26,1.08],.007,bright);
  }
  for(let j=0;j<2;j++){
   pipe([atBox(.001,-.021),[s*.25,.224,1-.012*j],[s*.134,.291,1.001-.018*j],
    [s*.075,.363,.974-.007*j],[s*.067,.371,.9],[s*.056,.323,.796]],.004+j*.001,gasket,8);
  }
  mirrorBody(s);
 }
 box([0,.321,1.024],[.093,.044,.025],stove,[-.22,0,0],.005);
 instruments();
}

export function build(id){
 if(id!=='benelli')throw Error('Expected benelli');
 wheel(true);wheel(false);
 part('body');
 chassis();engine();exhaust();lockers();saddles();tank();rear();
 steering();front();controls();
 return {wheelbase:WB,radii,head,tail,seat,grip,gripAxis,peg,mirror,mirrorOutline,
  dials,center,axis:steeringAxis,rake};
}

