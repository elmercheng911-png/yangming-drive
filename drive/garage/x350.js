// Xciting X350 (SK64MA). Metres, X right, Y forward, Z up. The outer
// tyre diameter comes from rim size + twice the nominal section height.
import {part,rod,box,ell,torus,tube,mesh,text,handLever,band,revolve,pipe,shell,
 axis,bolt,seq,side,X,Y,Z,plus,mix,grid,tau,sin,cos,signed,silver,bright,satin,
 gasket,graphite,ink,iron,cast} from './forms.js';
import {mobile} from '../mobile.js';
import {buildBody} from '../ride/x350Body.js';
const wheelbase=1.563,F=wheelbase*.5,radii=[.1905+.084,.1778+.098];
const paint=[0xa79985,.54,.316],alloy=[0xc3c6c5,.75,.27],machined=[0x767675,.70,.27],
 dark=[0x222427,.32,.37],darkRim=[0x212325,.64,.238],black=[0x151619,.08,.53],
 bronze=[0x796e61,.67,.31],reflector=[0xffa024,.23,.22],nickel=[0x626362,.54,.29];
const grip=[.342,.215,1.080],gripAxis=[.967,-.254,-.016];
const mirror=[.38665,.254,1.314,.074];
const mirrorOutline=seq(60,i=>{
 const a=i*tau/60,x=.073*signed(cos(a),.504);
 return [x+.008*sin(a),.0368*signed(sin(a),.58)+.373*x-.006*(x/.073)**2];
});
// Coordinates derived from the Taiwan 3 and 9 side views using the wheel
// centres as anchors. t = longitudinal station, h = height from road.
function slab(s,points,lo,hi,m,k=.93){
 const p=points.map(([t,h])=>[t*.001,h*.001]);
 const n=p.length,a=p.reduce((a,b)=>[a[0]+b[0]/n,a[1]+b[1]/n],[0,0]);
 const v=[],f=[];
 for(const [x,u] of [[lo,1],[hi-Math.min(6,(hi-lo)*.6),1],[hi,k]]){
  const j=v.length;
  for(const b of p)v.push([s*x*.001,...mix(a,b,u)]);
  if(j)for(let i=0;i<n;i++){
   const q=j+i,r=j+(i+1)%n;f.push([q-n,r-n,r,q]);
  }
 }
 // Each plate is star-shaped, fan from its own centre, not a corner.
 const c=v.push([s*hi*.001,...a])-1;
 const o=v.push([s*lo*.001,...a])-1;
 for(let i=0;i<n;i++)f.push([o,(i+1)%n,i]);
 for(let j=0;j<n;j++)f.push([c,2*n+j,2*n+(j+1)%n]);
 mesh(v,s>0?f:f.map(q=>q.reverse()),m);
}
const satinCast=[0x68685f,.44,.42],cover=[0x887f71,.32,.435],shoes=[0x292929,.58,.37],
 goldStanchion=[0xf1af1c,.74,.197],hotGold=[0xffc941,.65,.23],ebony=[0x0d0f11,.24,.32],
 lip=[0xe2e1de,.67,.24],rib=[0x040405,0,.6];
function rubber(y,R,w,r,front,N){
 // Thin central water channel and curved, paired cuts, staggered on the rear.
 const P=[[0,R],[.20,R-.0013],[.45,R-.0058],[.67,R-.013],[.84,R-.023],[.94,R-.034],[1,R-.052],[.99,r+.02],[.93,r+.007],[.83,r-.004]];
 const sec=P.map(([t,z])=>[t*w,z]);
 if(front)sec.splice(0,1,[0,R-.0032],[.0018,R-.0032],[.0024,R]);
 revolve(y,R,[...sec.slice(1).reverse().map(([x,h])=>[-x,h]),...sec],'tire',N);
 const sectors=front?26:28;
 for(const s of side)for(let i=0;i<sectors;i++){
  const base=tau*(i+(s>0?.25:0))/sectors;
  const n=mobile?6:10;
  grid(1,n,(u,t)=>{
   const x=(front?.075:.064)+t*.858;
   const j=P.findIndex(p=>p[0]>=x),[a,h]=P[j-1],[b,f]=P[j];
   const rad=Math.min(R,h+(f-h)*(x-a)/(b-a)+(mobile?.001:.00049));
   const A=base+(front?-.145:.126)*t+.030*sin(Math.PI*t)+(u-.5)*(.008+.012*sin(Math.PI*t));
   return [s*x*w,y+rad*cos(A),R+rad*sin(A)];
  },rib,false,false);
 }
}
function wheel(front){
 const y=front?F:-F,R=radii[front?0:1],r=front?.1905:.1778,w=front?.060:.070;
 const seg=mobile?44:88,rotor=front?.13:.12;
 part(front?'front':'rear');
 rubber(y,R,w,r,front,seg);
 const W=w*.81;
 revolve(y,R,[[-W,r],[-W,r-.007],[-W*.77,r-.014],[0,r-.017],[W*.77,r-.014],[W,r-.007],[W,r]],darkRim,seg);
 for(const s of side){
  torus([s*W,y,R],r-.0005,.005,darkRim,'x',seg,7);
  torus([s*(W+.0046),y,R],r,.0011,nickel,'x',seg,5);
  torus([s*(w*.982),y,R],r+.017,.0012,gasket,'x',seg,5);
 }
 const polar=(a,r,x)=>[x,y+r*cos(a),R+r*sin(a)];
 // Five paired, tapering alloy spokes. The gap within each pair is
 // narrower than the gap across the open sector of the rim.
 for(let i=0;i<5;i++)for(const s of side){
  const a=i*tau/5+(front?.304:.12);
  const sections=[[.033,.139,.009,.022],[.058,.163,.0069,.019],[r-.046,.181,.0058,.017],[r-.022,.186,.006,.018],[r-.012,.19,.011,.024]];
  const pts=[],faces=[];
  for(const [dr,da,k,d] of sections){
   const o=pts.length;
   for(const [sx,sy] of [[.66,-1],[1,-.42],[1,.42],[.66,1],[-.66,1],[-1,.42],[-1,-.42],[-.66,-1]])
    pts.push(polar(a+s*da+sy*k/dr,dr,sx*d));
   if(o)for(let j=0;j<8;j++){const p=o+j,q=o+(j+1)%8;faces.push([p-8,q-8,q,p])}
  }
  mesh(pts,faces,[0x202226,.6,.20]);
  if(!mobile)for(const u of side)tube(sections.map(([dr,da,k,d])=>polar(a+s*da,dr,u*d)),.00085,graphite,5);
 }
 axis([0,y,R],X,.042,.115,cast,24);
 axis([0,y,R],X,.024,.184,satin,18);
 for(const s of side)axis([s*.066,y,R],X,.031,.014,darkRim,18);
 // Fixed scalloped rotors, 260/240 mm. Separate inner ABS reluctor.
 const x=front?.063:.076,holes=front?60:50;
 const wave=(t)=>rotor-.0063*(1-cos(t*tau*10));
 const steps=mobile?60:120;
 for(const s of side){
  grid(steps,1,(u,v)=>polar(u*tau,wave(u)-(1-v)*.035,x+s*.0024),alloy,s<0);
  grid(steps,1,(u,v)=>polar(u*tau,wave(u)-(s<0?.035:0),x+.0048*(v-.5)),machined,s<0);
 }
 band(x,y,R,.031,.051,.005,alloy,40);
 band(x+.005,y,R,.034,.049,.0018,satin,48);
 for(let i=0;i<5;i++){
  const a=i*tau/5;
  const wedge=[[.036,-.28],[.051,-.31],[rotor-.034,-.51],[rotor-.031,-.29],[.056,.047],[rotor-.034,.27],[rotor-.034,.43],[.045,.22]];
  const vi=wedge.map(([r,b])=>polar(a+b,r,x));
  for(const k of [[0,1,4,7],[1,2,3,4],[7,4,5,6]])mesh(vi,[k],alloy);
  bolt(polar(a,.041,x+.008),X,.0058);
 }
 for(let i=0;i<holes;i++){
  const a=tau*i/holes;
  if(i%2===0||!mobile)box(polar(a,.042,x+.0061),[.001,.009,.0025],ink,[a,0,0]);
  for(let k=0;k<(mobile?1:2);k++){
   const t=a+.035*k,d=wave(t/tau)-.008-.012*k;
   for(const s of mobile?[1]:side){
    const pts=seq(7,j=>polar(t+.003*sin(j*tau/7)/d,d+.003*cos(j*tau/7),x+s*.00268));
    mesh(pts,[[0,1,2,3,4,5,6]],ink);
   }
  }
 }
 part(front?'fork':'body');
 const angle=front?3.37:3.53,p=polar(angle,rotor-.009,x+.029);
 box(p,[.056,.057,.129],shoes,[angle,0,0],.014);
 for(const t of (front?[-.038,0,.038]:[-.029,.029])){
  const c=plus(p,[0,-sin(angle),cos(angle)],t);
  axis(c,X,.020,.066,shoes,14);axis(plus(c,X,.034),X,.015,.003,darkRim,12);
 }
 for(const t of [-.045,.045]){
  const c=plus(p,[0,-sin(angle),cos(angle)],t);
  rod(c,[.098,y,R],.011,iron,8);bolt(plus(plus(c,Y,.02),X,.029),X,.0047);
 }
 pipe([p,plus(p,Z,.09),front?[.103,.635,.48]:[.121,-.764,.372],front?[.101,.475,.792]:[.123,-.566,.347]],.0046,'rubber',7,3);
}
function fender(front){
 const y=front?F:-F,h=radii[front?0:1],w=front?.106:.088,r=front?.311:.309;
 const pt=(u,t,delta=0)=>{
  const a=front?-1.28+t*(1.86-.068*u*u):-1.31+t*2.39;
  const ridge=front?.012*Math.max(0,1-Math.abs(Math.abs(u)-.67)*3):0;
  const d=r-(front?.031:.041)*u**4+ridge+delta-(front?.008*t:0);
  return [w*u*(1-.12*t**6),y+d*sin(a),h+d*cos(a)];
 };
 part(front?'fork':'body');
 grid(mobile?12:24,22,(u,t)=>pt(u*2-1,t),front?paint:dark,false,false);
 for(const k of [0,1])tube(seq(17,i=>pt((i-8)/8,k)),.0028,front&&k?paint:dark,7);
 for(const s of side){
  tube(seq(24,i=>pt(s,i/23)),.003,dark,6);
  if(front){
   const contour=[[648,549],[727,328],[758,305],[803,371],[788,469],[808,507],[734,538]];
   slab(s,contour,87,149,[0x303236,.20,.43],.91);
   slab(s,[[650,548],[726,531],[806,508],[765,546],[702,558]],76,148,paint);
   slab(s,[[755,312],[800,375],[786,463],[769,437]],144,152,iron);
   slab(s,[[648,546],[722,352],[749,318],[737,368],[679,522]],134,152,dark);
   for(const [yy,zz] of [[.713,.462],[.754,.387]]){
    const p=[s*.15,yy,zz],N=[s,0,0];
    axis(p,N,.013,.006,ebony,14);
    axis(plus(p,N,.003),N,.009,.002,ink,12);
    axis(plus(p,N,.0042),N,.005,.001,iron,6);
   }
   // The side cheeks rise into the skirt of the crown.
   grid(12,4,(u,t)=>mix(pt(s,u*.312+.452),[s*.146,.652+u*.152,.548-.038*u+.017*sin(u*Math.PI)],t),paint,s<0,false);
   grid(12,1,(u,t)=>mix(pt(s,u*.312+.452,-.001),[s*.09,.652+u*.152,.504-.034*u],t),dark,s<0,false);
   
  }else{
   slab(s,[[-1035,456],[-978,395],[-909,489],[-850,553],[-929,527]],71,90,dark);
   rod([s*.086,-.934,.494],[s*.122,-.775,.286],.011,cast,8);
  }
 }
}
function suspension(){
 part('fork');
 const yAt=z=>F-.486*(z-radii[0]);
 for(const s of side){
  const p=z=>[s*.108,yAt(z),z];
  for(const [lo,hi,r,m] of [[.251,.31,.025,dark],[.299,.341,.024,cast],[.331,.51,.0185,bright],[.473,.502,.026,gasket],[.501,.522,.029,hotGold],[.522,.693,.0268,goldStanchion],[.693,.744,.026,hotGold],[.744,.919,.024,goldStanchion],[.719,.769,.031,dark],[.874,.912,.031,dark]]){
   rod(p(lo),p(hi),r,m,mobile?16:24);
  }
  for(const z of [.509,.524,.691,.897])torus(p(z),.027,.0016,hotGold,[0,-.437,.9],18,6);
  axis([.107*s,F,radii[0]],X,.024,.046,cast,18);
  const P=[s*.13,F,radii[0]],N=[s,0,0];
  axis(P,N,.018,.003,machined,14);axis(plus(P,N,.006),N,.014,.009,iron,6);
  axis(plus(P,N,.011),N,.007,.001,gasket,12);
  for(const z of [.735,.88])rod(p(z),[0,yAt(z),z],.025,iron);
 }
 rod([0,.544,.773],[0,.409,1.005],.031,iron,16);
 part('body');
 for(const s of side){
  const low=[s*.139,-.76,.311],top=[s*.14,-.814,.715];
  const at=t=>mix(low,top,t);
  rod([s*.139,-.32,.295],low,.027,cast);
  rod([s*.157,-.365,.308],[s*.151,-.567,.476],.024,dark);
  rod(plus(low,Z,-.035),top,.012,satin);
  for(const p of [top,low]){axis(p,X,.022,.053,cast,12);bolt(plus(p,X,.026*s),[s,0,0],.011)}
  rod(at(.06),at(.56),.021,black,16);
  for(const [u,v,r,m] of [[.246,.314,.028,machined],[.31,.334,.031,silver],[.334,.374,.032,ebony],[.806,.85,.034,darkRim],[.85,.879,.03,[0xd17b21,.64,.24]],[.88,.955,.025,iron]])
   rod(at(u),at(v),r,m,18);
  for(let k=0;k<5;k++)box(plus(at(.286+.004*k),[cos(tau*k/5),sin(tau*k/5),0],.029),[.008,.01,.016],cast,[0,0,tau*k/5]);
  const n=mobile?84:176;
  tube(seq(n+1,j=>{const t=j/n,a=t*tau*10;return plus(at(.374+.44*t+.016*sin(tau*t)),[.031*cos(a),.031*sin(a),.0041*sin(a)])}),.0048,darkRim,mobile?5:8);
  rod([s*.127,.45,.51],[s*.109,.19,.211],.023,iron);
  rod([s*.109,.19,.211],[s*.151,-.285,.204],.025,dark);
  rod([s*.151,-.285,.204],top,.025,dark);
 }
 // Centre stand and folded side stand. Feet stay above the 140 mm keel.
 for(const s of side){
  rod([s*.11,-.298,.204],[s*.119,-.555,.158],.013,cast);
  box([s*.119,-.56,.155],[.043,.059,.012],iron,null,.004);
 }
 rod([-.213,-.037,.207],[-.21,-.383,.174],.011,darkRim);
 box([-.222,-.389,.167],[.047,.08,.013],iron,null,.005);
}
function drivetrain(){
 part('body');
 shell([[-.474,.073,.08,.311],[-.438,.141,.105,.299],[-.354,.147,.113,.302],[-.267,.127,.096,.291]],cast,.69,16,2);
 // Visible stator casting, oil line and stand pivots.
 axis([0,-.403,.331],X,.084,.343,iron,30);
 axis([.159,-.416,.331],X,.089,.022,darkRim,28);
 axis([.17,-.416,.331],X,.059,.012,graphite,28);
 torus([.178,-.416,.331],.059,.003,cast,'x',32,6);
 axis([.182,-.416,.331],X,.028,.016,darkRim,18);
 for(let i=0;i<7;i++)bolt([.172,-.416+.074*cos(tau*i/7),.331+.074*sin(tau*i/7)],X,.004);
 pipe([[.106,-.46,.349],[.144,-.522,.418],[.152,-.58,.45],[.11,-.648,.421]],.007,ebony,8);
 // The transmission rises over the clutch shaft. Each station includes a
 // distinct offset and breadth for the upper and lower sculpted ridges.
 const stations=[
 [-.902,.231,.29,.303,.322,.104,.157],[-.886,.211,.27,.308,.341,.126,.19],
 [-.852,.199,.269,.324,.366,.134,.209],[-.818,.191,.252,.308,.376,.14,.226],
 [-.758,.185,.253,.302,.383,.149,.231],[-.673,.17,.229,.298,.39,.166,.241],
 [-.578,.171,.216,.325,.393,.16,.245],[-.509,.196,.243,.341,.391,.158,.24],
 [-.449,.211,.279,.354,.39,.164,.23],[-.404,.224,.292,.325,.388,.165,.225],
 [-.38,.246,.288,.323,.37,.147,.208],[-.368,.267,.292,.321,.345,.133,.163]
 ];
 const sections=stations.map(([y,b,l,h,t,x,v])=>[
  [-.086,y,b+.017],[-x,y,b],[-v+.015,y,l-.015],[-v,y,l],[-v+.014,y,h],
  [-v+.032,y,t-.023],[-x-.017,y,t],[-.086,y,t-.003]
 ]);
 for(let j=0;j<8;j++)grid(1,sections.length-1,(u,t,i,k)=>sections[k][(i+j)%8],[iron,satinCast,cover,cover,cover,satinCast,cast,iron][j],true,false);
 for(const k of [0,sections.length-1])mesh(sections[k],[seq(8,i=>k?i:7-i)],satinCast);
 tube(sections.slice(2,-2).map(a=>a[3]),.0015,satinCast,6);
 tube(sections.slice(3,-1).map(a=>a[6]),.0035,cast,6);
 for(const [u,v,x] of [[-.81,.267,-.228],[-.745,.374,-.189],[-.45,.383,-.172]]){
  axis([x,u,v],X,.017,.014,cast,14);axis([x-.008,u,v],X,.012,.004,ebony,12);
  bolt([x-.011,u,v],[-1,0,0],.004);
 }
 // Cable guide and swept crease in the alloy transmission cover.
 const shellTone=[0x756f65,.38,.42];
 mesh([[-.232,-.436,.363],[-.248,-.523,.286],[-.246,-.583,.249],[-.244,-.584,.263],[-.244,-.514,.303]],[[0,1,4],[1,2,3,4]],shellTone);
 mesh([[-.246,-.52,.285],[-.249,-.563,.309],[-.241,-.81,.267],[-.242,-.676,.29]],[[0,1,3],[1,2,3]],satinCast);
 pipe([[-.212,-.489,.42],[-.243,-.504,.357],[-.257,-.51,.267],[-.241,-.527,.215],[-.21,-.56,.17]],.0065,ebony,7,3);
 rod([-.226,-.543,.214],[-.25,-.511,.255],.012,cast,8);
 axis([-.228,-.489,.431],X,.018,.024,iron,15);
 bolt([-.24,-.489,.431],[-1,0,0],.006);
 // Pressed airbox shell, two-level perimeter, recessed outlet and bolts.
 const filter=[[-809,418],[-753,393],[-588,398],[-473,406],[-452,421],[-478,452],[-583,503],[-743,548],[-779,538],[-793,520]];
 slab(-1,filter,94,181,ebony);
 slab(-1,[[-795,433],[-750,400],[-630,404],[-474,418],[-500,449],[-594,492],[-740,536],[-768,521]],172,216,[0x313339,.08,.485]);
 // Faceted face below the intake seam and the triangular louvre.
 const air=[[-.216,-.774,.43],[-.224,-.742,.411],[-.223,-.48,.425],[-.224,-.619,.469],[-.22,-.743,.503]];
 mesh(air,[[0,1,2,3,4]],[0x383a3f,.065,.412]);
 mesh([air[2],air[3],air[4],[-.217,-.74,.526],[-.217,-.592,.484]],[[0,1,2,3,4]],cast);
 slab(-1,[[-780,436],[-746,409],[-698,412],[-743,445],[-769,451]],209,228,ebony);
 tube([[-.221,-.49,.433],[-.223,-.605,.477],[-.219,-.739,.516]],.0022,cast,6);
 for(const [y,z,x] of [[-.771,.486,.208],[-.736,.535,.188],[-.608,.497,.186],[-.53,.456,.204]]){
  axis([-x,y,z],X,.009,.024,black,12);bolt([-x-.013,y,z],[-1,0,0],.0034);
 }
 // Silver swingarm pivots at the rear axle and wraps over the brake.
 slab(1,[[-861,291],[-814,248],[-761,233],[-724,252],[-657,269],[-548,281],[-535,315],[-698,321],[-742,365],[-804,357]],89,149,alloy);
 slab(1,[[-752,308],[-714,287],[-571,304],[-571,312],[-699,330]],145,155,iron);
 axis([.15,-F,.276],X,.038,.02,machined,24);bolt([.162,-F,.276],X,.017);
 axis([.166,-F,.276],X,.009,.007,iron,12);
 slab(1,[[-645,334],[-602,265],[-467,193],[-454,205],[-547,313]],152,189,alloy);
 tube([[.191,-.636,.326],[.192,-.56,.255],[.184,-.464,.194]],.006,satin,7);
 pipe([[.057,-.326,.31],[.073,-.32,.216],[.174,-.395,.202],[.214,-.485,.256],[.215,-.652,.322]],.019,[0x514331,.45,.53],12);
 // Swept silencer with a stepped, dark octagonal end and a bright,
 // three-ribbed lower heat shield running forward to the heel guard.
 const pipeBody=[[-.979,.044,.056,.486,.224],[-.933,.066,.076,.469,.222],[-.859,.067,.074,.428,.222],[-.666,.063,.077,.343,.221],[-.551,.054,.059,.293,.222],[-.497,.037,.041,.274,.219]];
 shell(pipeBody,shoes,.67,12,2);
 const end=[.224,-.996,.491],dir=[0,-.962,.272],up=[0,.272,.962];
 const octagon=(r,t)=>seq(8,i=>{const a=tau*(i+.5)/8;return plus(plus(plus(end,dir,t),X,r*cos(a)),up,r*sin(a))});
 const rings=[octagon(.076,-.067),octagon(.066,-.011),octagon(.052,.008),octagon(.044,.009),octagon(.042,-.003)];
 for(let j=0;j<4;j++){
  const verts=[...rings[j],...rings[j+1]];
  mesh(verts,seq(8,k=>[k,(k+1)%8,8+(k+1)%8,k+8]),[darkRim,cast,graphite,ebony][j]);
 }
 mesh(rings[4],[[0,1,2,3,4,5,6,7]],ink);
 axis(plus(end,dir,.002),dir,.029,.008,cast,16);
 axis(plus(end,dir,.0065),dir,.021,.0016,ebony,16);
 torus(plus(end,dir,.007),.023,.0025,iron,dir,16,5);
 bolt(plus(end,up,-.057),dir,.006);
 // Wrap a luminous folded perimeter over the oval body. The black inset
 // deliberately follows the outlet contour instead of crossing its cap.
 slab(1,[[-942,474],[-862,391],[-744,321],[-664,302],[-590,279],[-565,306],[-571,347],[-622,398],[-801,491],[-865,537],[-905,529]],256,288,[0x9d9c99,.41,.365]);
 slab(1,[[-963,465],[-916,421],[-786,401],[-749,429],[-884,502],[-929,523]],264,299,shoes);
 slab(1,[[-908,524],[-786,450],[-723,415],[-578,348],[-557,357],[-635,414],[-741,485],[-858,551],[-888,554]],258,304,lip);
 const strip=[[-.891,.554,.519],[-.838,.535,.483],[-.76,.488,.436],[-.68,.438,.393],[-.605,.40,.353],[-.561,.372,.348]];
 for(let j=0;j<strip.length-1;j++){
  const row=([y,h,l])=>[[.207,y,h-.011],[.254,y,h+.003],[.286,y,h-.003],[.304,y,l]];
  mesh([...row(strip[j]),...row(strip[j+1])],[[0,1,5,4],[1,2,6,5],[2,3,7,6]],lip);
 }
 slab(1,[[-925,435],[-882,399],[-703,326],[-659,299],[-626,327],[-666,367],[-778,412],[-882,466]],279,309,lip);
 slab(1,[[-819,432],[-737,397],[-715,413],[-824,473]],302,306,ink);
 for(let j=0;j<8;j++)rod([.308,-.808+j*.011,.44-j*.005],[.308,-.816+j*.011,.466-j*.005],.002,iron,5);
 for(let i=0;i<3;i++){
  const t=i*48,h=i*21;
  slab(1,[[-879+t,408-h],[-842+t,392-h],[-819+t,430-h],[-854+t,444-h]],302,316,[0xb5b4ad,.55,.28]);
 }
 slab(1,[[-644,310],[-579,249],[-458,229],[-362,249],[-398,279],[-521,315],[-626,369]],236,295,shoes);
 slab(1,[[-592,319],[-558,278],[-429,266],[-459,288],[-517,302]],288,298,ebony);
 slab(1,[[-548,265],[-529,247],[-373,249],[-400,262],[-448,268]],283,302,cast);
 for(const [y,z,x] of [[-.892,.434,.31],[-.702,.351,.31],[-.608,.333,.298]]){
  axis([x,y,z],X,.011,.005,cast,12);bolt([x+.003,y,z],X,.005);
 }
}

function controls(){
 part('fork');
 for(const s of side){
  // A short swept riser sets the bar further back than the headstock.
  // The lever, twist tube, wrist and optics use the same grip reference.
  const sym=([x,y,z])=>[s*x,y,z],v=([x,y,z])=>sym([x,y-.070,z+.010]);
  const P=p=>p.map(v),vec=sym(gripAxis),at=t=>plus(sym(grip),vec,t);
  rod(sym([.039,.411,.97]),sym([.046,.319,1.009]),.017,cast,12);
  rod(sym([0,.411,.97]),sym([.039,.411,.97]),.019,iron,12);
  const rot=[0,.016*s,-.257*s];
  pipe(P([[0,.389,1.012],[.109,.389,1.013],[.164,.352,1.063],[.257,.307,1.072],[.407,.268,1.069]]),.0128,iron,12);
  box(v([.046,.389,.989]),[.036,.051,.077],cast,null,.005);
  box(v([.046,.389,1.026]),[.037,.067,.013],graphite,null,.004);
  for(const k of side)bolt(v([.046,.389+.021*k,1.034]),Z,.005);
  for(let j=0;j<3;j++)pipe([at(-.112),v([.184,.315+j*.012,.997]),v([.084,.343+j*.013,.973]),v([.043,.416,.878])],.0041,gasket);
  const gripMat=[0x212022,.02,.66];
  if(s>0)part('twist');
  rod(at(-.065),at(.066),.0173,gripMat,24);
  for(const t of [-.063,.058])axis(at(t),vec,.021,.005,dark,20);
  for(let i=0;i<25;i++)axis(at(-.055+i*.0045),vec,.01775,.0014,gasket,16);
  part('fork');
  axis(at(.081),vec,.018,.034,graphite,16);
  box(at(-.09),[.053,.067,.074],dark,rot,.009);
  for(let i=0;i<3;i++){
   const color=i===2&&s>0?0xc83326:i===0&&s<0?0xe2b826:0x595d60;
   box(plus(at(-.091),[-s*.006,-.036,.022*(i-1)]),[i===2?.028:.023,.012,.014],color,rot,.004);
  }
  const lid=v([.202,.349,1.105]);
  box(plus(lid,[0,0,-.016]),[.074,.057,.036],dark,rot,.006);
  box(lid,[.076,.059,.007],iron,rot,.003);
  for(const a of side)bolt(plus(lid,vec,a*.027),Z,.003);
  if(!mobile){
   text(s<0?'TCS':'RUN',v([.25,.274,1.108]),.008,bright,[0,-.46,.89],[0,.89,.46]);
   text('DOT 4',plus(lid,Z,.004),.0068,machined,Z,Y);
  }
  const lever=P([[.236,.348,1.072],[.271,.359,1.057],[.33,.348,1.052],[.388,.332,1.048],[.409,.313,1.049]]);
  axis(lever[0],Z,.013,.036,graphite,14);bolt(plus(lever[0],Z,.019),Z,.006);
  handLever(s,lever,.0063,graphite);
  ell(lever.at(-1),[.009,.009,.009],graphite,9,6);
  part('fork');
  // The outer lip rolls back behind the alloy bar end. Both creases run
  // into the inner mounting knuckle under the master cylinder.
  const guard=[0x24262a,.12,.432],high=[0x46494b,.19,.36],trim=[0x33353a,.18,.38];
  const rails=[
   [194,365,1093,1063,5],[228,389,1101,1054,9],[271,401,1104,1041,16],
   [314,404,1095,1027,22],[350,407,1091,1019,25],[384,399,1095,1024,24],
   [414,381,1086,1030,18],[434,343,1075,1038,12],[438,294,1071,1047,6],
   [434,263,1074,1054,4]
  ];
  const bands=rails.map(([x,y,top,b,d])=>{
   const edge=b+.35*(top-b);
   return [[x,y-d,top],[x,y-d+5,top-1],[x,y+1,edge+9],[x,y+2,edge+3],
    [x,y-1,edge],[x,y-5,b+2],[x,y-9,b],[x,y-15,b+4],[x,y-10,edge+1],[x,y-d-5,top-7]].map(p=>v(p.map(k=>k*.001)));
  });
  for(const [u,w,m] of [[0,1,high],[1,2,trim],[2,3,high],[3,4,guard],[4,6,dark],[6,9,black],[9,10,guard]]){
   const pts=[],faces=[];
   for(const row of bands){
    const start=pts.length;
    for(let j=u;j<=w;j++){
     const n=pts.length;pts.push(row[j%10]);
     if(start&&j>u)faces.push([n-2-w+u,n-1-w+u,n,n-1]);
    }
   }
   mesh(pts,faces,m,true);
  }
  for(const row of [bands[0],bands.at(-1)])mesh(row,[seq(10,i=>i)],trim);
  tube(bands.map(row=>row[3]),.00115,cast,5);
  tube(P([[.199,.346,1.085],[.197,.358,1.093],[.211,.372,1.089]]),.008,graphite,9);
  axis(at(.094),vec,.022,.014,cast,16);
  axis(at(.103),vec,.0142,.006,ink,16);
  bolt(at(.107),vec,.006);
  // Two knuckles, rubber bellows and taper on the original mirror arms.
  const stalk=P([[.218,.349,1.095],[.219,.348,1.15],[.243,.341,1.166],[.279,.337,1.20],[.326,.335,1.24],[.349,.337,1.273]]);
  pipe(stalk,.0073,graphite,12);rod(stalk[0],stalk[1],.0134,black,14,.0097);
  axis(plus(stalk[0],Z,.019),Z,.0156,.011,iron,8);
  for(let i=0;i<4;i++)torus(plus(stalk[0],Z,.029+i*.005),.0115-i*.00045,.0013,gasket,Z,12,5);
  ell(stalk[1],[.013,.014,.013],dark,12,7);
  ell(stalk[2],[.009,.011,.009],graphite,10,7);
  rod(stalk[3],stalk[4],.0096,black,14,.014);
  rod(stalk[4],stalk[5],.0145,dark,14,.0171);
  const rim=(scale,t,h=0)=>mirrorOutline.map(([x,z])=>sym([mirror[0]+x*scale+h,mirror[1]+t,mirror[2]+z*scale+.28*h]));
  tube(rim(1.006,.002),.0037,black,7,true);
  mesh(rim(1,.003),[seq(60,i=>s===1?i:59-i)],[0x99a7b0,.82,.135]);
  // Shallow wedge and a folded ridge running diagonally across the rear.
  const B=[rim(1.045,.002),rim(1.035,.011),rim(1.009,.018),rim(.89,.027),
    rim(.77,.035),rim(.38,.045,.003),rim(.025,.048,.006)];
  grid(60,2,(u,t,i,j)=>B[j][i],dark,s>0);
  grid(60,4,(u,t,i,j)=>B[j+2][i],guard,s>0);
  tube(B[2],.00115,gasket,6,true);
  const facet=P([[.322,.347,1.287],[.363,.371,1.317],[.429,.363,1.337],[.458,.347,1.354]]);
  tube(facet,.00145,cast,5);

 }
}
export function build(){
 part('body');buildBody();drivetrain();suspension();
 for(const front of [true,false]){wheel(front);fender(front)}
 controls();
 return {wheelbase,radii,seat:[0,-.22,.805],peg:[.196,.105,.288],head:[.129,.748,.819],tail:[0,-1.036,.812],
  grip,gripAxis,axis:[0,.562,.726],rake:.452,mirror,mirrorOutline};
}
