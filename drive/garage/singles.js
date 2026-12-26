import {handLever} from './forms.js';
import {reservoir,upholstery,outlet,ledOptic,rimTurn,wiper,pressedCover} from './retro26forms.js';
// 2023 Indian-market H'ness CB350 DLX. All geometry defined here in metres.
// X points right, Y forward, Z up. Wheel centres are 1.441 m apart.
import {part,box,rod,ell,torus,tube,mesh,text,PI,sin,cos,abs,sqrt,atan2,hypot,sign,tau,side,X,Y,Z,ruby,rubyEdge,graphite,enamel,iron,cast,silver,satin,bright,ink,seatCover,piping,edgeLight,glass,gasket,seq,plus,mix,signed,axis,bolt,spline,curve,pipe,grid,shell,revolve,band} from './forms.js';
function tyre(y,z,front){
 const w=front?.050:.065,bead=front?.2413:.2286,depth=front?.042:.05;
 const crown=u=>z-depth*(1-sqrt(Math.max(0,1-u*u)));
 const profile=[[-w*.64,bead-.007],[-w*.86,bead+.014],[-w*.982,bead+.033],
  ...seq(23,i=>{const a=(i-11)*PI/22;return [w*sin(a),z-depth+depth*cos(a)]}),
  [w*.982,bead+.033],[w*.86,bead+.014],[w*.64,bead-.007]];
 revolve(y,z,profile,'tire',104);
 // Canted tread blocks, winding sipes and raised sidewall mould lines.
 const tread=(a,u,d)=>[w*u,y+(crown(u)+d)*cos(a),z+(crown(u)+d)*sin(a)];
 for(const s of side){
  for(const u of [.977,.922])torus([s*w*u,y,z],bead+(u>.94?.033:.022),.0011,edgeLight,'x',68,5);
  const groove=(a,path,thick)=>{
   const rows=curve(path,2);
   grid(2,rows.length-1,(u,v,i,j)=>{
    const [k,q]=rows[j];
    return tread(a+q+thick*(i-1)/z,k*s,.00075-.00039*abs(i-1));
   },ink,s<0,false);
  };
  for(let i=0;i<42;i++){
   const a=tau*(i+(s<0?.5:0))/42;
   groove(a,[[.065,0],[.28,.028],[.46,.081],[.76,.111],[.95,.13]],.0025);
   groove(a,[[.535,.024],[.725,.053],[.84,.047],[.97,.064]],.0018);
  }
  for(const u of [.16,.46])revolve(y,z,[u-.018,u+.018].map(q=>[s*w*q,crown(q)+.00055]),gasket,104);
 }
}
// Friction bands have through-drilled holes. Each sector bridges a circular
// opening to the four boundaries of its annular cell on both disc faces.
function rotor(x,y,z,R,front){
 const inner=R-.034,at=(r,a,u=x)=>[u,y+r*cos(a),z+r*sin(a)];
 const verts=[],faces=[],walls=[];
 const count=front?28:22;
 for(let j=0;j<2;j++)for(let i=0;i<count;i++){
  const a=(i+j*.36)*tau/count,r0=inner+.017*j,b=verts.length;
  for(const s of side)for(let k=0;k<12;k++){
   const t=k*tau/12,dx=cos(t),dy=sin(t),f=1/Math.max(abs(dx),abs(dy)),u=x+s*.0027;
   verts.push(at(r0+.0085*(1+dx*f),a+PI/count*dy*f,u),
     [u,y+(r0+.0085)*cos(a)+.0034*cos(t+a),z+(r0+.0085)*sin(a)+.0034*sin(t+a)]);
  }
  for(let k=0;k<12;k++){
   const t=b+2*k,q=b+2*((k+1)%12);
   faces.push([t,t+1,q+1,q],[t+24,q+24,q+25,t+25]);
   walls.push([t+1,t+25,q+25,q+1]);
  }
 }
 mesh(verts,faces,[0xbec0c1,.79,.31]);mesh(verts,walls,iron);
 for(const r of [inner,R])revolve(y,z,[[x-.0027,r],[x+.0027,r]],silver,80);
 band(x,y,z,.037,.057,.008,iron,48);
 band(x,y,z,inner-.008,inner+.001,.006,satin);
 for(let i=0;i<6;i++){
  const a=i*PI/3+.24;
  for(const s of side)rod(at(.045,a),at(inner-.004,a+s*.23),.0068,cast,8,.009);
  bolt(at(.047,a,x+.005),X,.0058);
  axis(at(inner-.005,a,x+.003),X,.0071,.004,iron,12);
  axis(at(inner-.005,a,x+.005),X,.0038,.002,ink,8);
 }
 band(x+.006,y,z,.028,.043,.002,cast,48);
 for(let i=0;i<38;i++){
  const a=i*tau/38;
  rod(at(.031,a,x+.007),at(.039,a,x+.007),.0016,silver,4);
 }
}
function wheel(front){
 part(front?'front':'rear');
 const y=front?.7205:-.7205,z=front?.3313:.3196,R=front?.2413:.2286,w=front?.038:.048;
 const rim=(a,r,x=0)=>[x,y+r*cos(a),z+r*sin(a)];
 tyre(y,z,front);
 rimTurn(y,z,w,2*R);
 revolve(y,z,[[-w,R-.014],[-w-.002,R],[-w,R+.006],[-w+.006,R+.006],
  [-w+.008,R-.002],[w-.008,R-.002],[w-.006,R+.006],[w,R+.006],[w+.002,R],[w,R-.014],
  [w-.009,R-.018],[-w+.009,R-.018],[-w,R-.014]],cast,84);
 for(const s of side){
  torus([s*(w+.001),y,z],R-.005,.0025,silver,'x',84,6);
  torus([s*w,y,z],R+.004,.0015,graphite,'x',84,5);
 }
 axis([0,y,z],X,.046,.121,cast,32);axis([0,y,z],X,.027,.153,iron,24);
 for(const s of side)axis([s*.056,y,z],X,.056,.012,graphite,32);
 // Seven Y branches, black cast flanks and diamond-cut outer flats.
 for(let i=0;i<7;i++){
  const a=i*tau/7;
  for(const f of side){
   const p=[rim(a,.034),rim(a+f*.026,.086),rim(a+f*.14,.132),rim(a+f*.225,R-.015)];
   const v=[];
   for(let j=0;j<4;j++){
    const w=[.022,.018,.009,.008][j],d=[.026,.022,.016,.015][j];
    for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]])
     v.push(plus(p[j],[sx*d,-sy*w*sin(a),sy*w*cos(a)]));
   }
   const faces=[];
   for(let k=0;k<12;k++){const j=k%4===3?k-3:k+1;faces.push([k,k+4,j+4,j])}
   mesh(v,faces,cast);
   for(const s of side){
    const q=[];
    for(let j=0;j<4;j++){
     const w=[.013,.011,.0055,.0042][j],d=[.0264,.0224,.0164,.0154][j];
     for(const h of side)q.push(plus(p[j],[s*d,-h*w*sin(a),h*w*cos(a)]));
    }
    mesh(q,seq(3,j=>[2*j,2*j+2,2*j+3,2*j+1]),satin);
   }
  }
 }
 rod(rim(.45,R-.018),rim(.45,R-.043),.0042,'rubber',8);
 const x=front?.068:.081;
 rotor(x,y,z,front?.155:.120,front);
 if(!front){
  band(-.089,y,z,.079,.103,.007,satin,56);
  for(let i=0;i<6;i++){
   const a=i*PI/3;
   rod(rim(a,.029,-.085),rim(a+.15,.082,-.085),.012,iron,7);
   bolt(rim(a,.06,-.095),[-1,0,0],.007);
  }
  for(let i=0;i<42;i++){
   const a=tau*i/42;
   box(rim(a,.105,-.09),[.008,.012,.006],satin,[a,0,0]);
  }
 }
 part(front?'fork':'body');
 const h=front?2.72:1.02,p=rim(h,front?.139:.105,x+.011);
 box(p,[.049,.059,.10],cast,[h,0,0],.01);
 for(const s of side){
  const pt=plus(p,[.022,-sin(h)*s*.024,cos(h)*s*.024]);
  axis(pt,X,.019,.012,graphite,16);bolt(plus(pt,X,.007),X);
 }
 for(const s of side)bolt([s*.119,y,z],[s,0,0],.014);
}

// Castings extruded across the motorcycle. The outlines are in the YZ plane.
function casting(outline,lo,hi,m,bevel=.006){
 const n=outline.length,c=outline.reduce((a,p)=>plus(a,p,1/n),[0,0]);
 const order=outline.reduce((q,[y,z],i)=>q+y*outline[(i+1)%n][1]-z*outline[(i+1)%n][0],0);
 if(order<0)outline=outline.slice().reverse();
 const pts=[],faces=[];
 for(const [x,b] of [[lo,1],[lo+bevel,0],[hi-bevel,0],[hi,1]]){
  for(const [y,z] of outline){
   const scale=b*bevel/hypot(c[0]-y,c[1]-z);
   pts.push([x,y+(c[0]-y)*scale,z+(c[1]-z)*scale]);
  }
 }
 for(let j=0;j<3;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n;
  faces.push([a,b,b+n,a+n]);
 }
 mesh(pts,faces,m,true);
 mesh(pts,[seq(n,i=>n-1-i),seq(n,i=>3*n+i)],m);
}

function engine(){
 const sideCase=[[-.181,.356],[-.161,.304],[-.099,.268],[.147,.27],[.228,.305],
  [.241,.358],[.217,.424],[.121,.459],[-.056,.467],[-.151,.433]];
 casting(sideCase,-.11,.112,cast,.016);
 casting(sideCase.map(([y,z])=>[y*.97,.36+(z-.36)*.94]),-.127,.128,enamel,.012);
 box([0,.073,.261],[.177,.226,.051],iron,null,.015);
 for(let i=0;i<7;i++)box([0,.002+.024*i,.238],[.171,.009,.021],cast,null,.003);
 // Clutch and alternator covers have different bosses and fastening patterns.
 for(const s of side){
  const outward=[s,0,0],y=s>0?-.046:.091,z=s>0?.358:.362,R=s>0?.093:.112;
  axis([s*.122,y,z],X,R,.052,cast,44);
  axis([s*.148,y,z],X,R-.009,.009,enamel,40);
  torus([s*.153,y,z],R-.014,.0033,graphite,'x',48,6);
  axis([s*.154,y,z],X,R-.022,.012,s>0?silver:cast,48);
  ell([s*.158,y,z],[.011,R-.022,R-.022],s>0?bright:graphite,40,8);
  for(let j=0;j<3;j++){
   const a=j*tau/3+PI/2,d=R-.036;
   const pt=[s*.165,y+d*cos(a),z+d*sin(a)];
   axis(pt,X,.009,.008,iron,14);bolt(plus(pt,outward,.005),outward,.0064);
  }
  for(const [b,h] of [[-.121,.429],[.011,.454],[.096,.45],[.207,.406],[.22,.327],[.139,.287],[-.107,.294]])
   bolt([s*.133,b,h],outward,.0061);
 }
 axis([.139,.138,.395],X,.045,.04,graphite,32);
 axis([.158,.138,.395],X,.04,.009,cast,28);
 torus([.161,.138,.395],.032,.002,iron,'x',28,6);
 for(let j=0;j<3;j++)bolt([.162,.138+.042*cos(j*tau/3),.395+.042*sin(j*tau/3)],X,.0055);
 // Barrel with a small forward lean. Each cooling fin has a radiused profile
 // and the upper stack has a thin cut-back silver lip on its outer edge.
 const barrel=z=>.088+.125*(z-.414);
 box([0,.104,.552],[.149,.14,.238],cast,[-.124,0,0],.022);
 function fin(z,w,h,lip){
  const rings=[[-.005,.968],[-.003,1],[.003,1],[.005,.968]];
  const p=(i,j)=>{
   const [dz,k]=rings[j],a=i*tau;
   return [w*k*signed(cos(a),.68),barrel(z)+h*k*signed(sin(a),.68),z+dz];
  };
  for(let j=0;j<3;j++)grid(32,1,(u,v)=>p(u,j+v),j===1&&lip?silver:cast);
  for(const j of [0,3])grid(32,1,(u,v)=>{
   const [x,y,z0]=p(u,j);
   return [x*(1-v*.49),barrel(z)+(y-barrel(z))*(1-v*.49),z0];
  },enamel,j===0);
 }
 for(let j=0;j<7;j++)fin(.447+j*.015,.102+j*.001,.082+.002*j,false);
 for(let j=0;j<5;j++)fin(.558+.016*j,.141-.004*abs(2-j),.111-.004*abs(2-j),true);
 box([0,.113,.641],[.247,.172,.038],iron,[-.07,0,0],.013);
 ell([0,.117,.646],[.119,.097,.053],enamel,32,10);
 for(const s of side){
  axis([s*.092,.125,.646],X,.042,.062,cast,24);
  axis([s*.123,.125,.646],X,.034,.008,enamel,24);
  for(const d of side){
   const y=.112+d*.062;
   rod([s*.081,y-.026,.436],[s*.081,y,.665],.0056,satin,8);
   bolt([s*.081,y,.663],Z,.008);
   rod([s*.105,y,.624],[s*.105,y,.669],.012,graphite,12);
   bolt([s*.105,y,.668],Z,.008);
  }
  rod([s*.117,.123,.62],[s*.153,.105,.67],.01,0xdad8c9,12);
  pipe([[s*.136,.116,.65],[s*.15,.096,.678],[s*.118,.064,.701],[s*.054,.112,.729]],.009,gasket);
  pipe([[s*.105,.061,.437],[s*.111,.082,.491],[s*.153,.058,.581],[s*.118,.066,.621]],.0047,cast);
 }
 // Throttle body, bright guard, air hose, loom and starter.
 rod([0,-.179,.569],[0,.038,.589],.042,iron,24);
 for(let i=0;i<5;i++)axis([0,-.153+i*.014,.57],Y,.049,.008,gasket,16);
 box([0,-.041,.598],[.213,.112,.082],silver,null,.018);
 for(const s of side){
  box([s*.107,-.041,.588],[.008,.082,.017],enamel,null,.004);
  bolt([s*.108,-.077,.615],[s,0,0],.0048);
  pipe([[s*.058,-.12,.541],[s*.103,-.099,.51],[s*.094,-.107,.474],[s*.083,-.159,.443]],.014,gasket);
 }
 rod([-.098,-.133,.466],[.085,-.133,.466],.041,cast,24);
 for(const s of side)axis([s*.085,-.133,.466],X,.042,.013,graphite,20);
 // Upper backbone, isolators, injection bellows and throttle return.
 pipe([[0,-.264,.704],[0,-.143,.692],[0,.094,.708],[0,.305,.731],[0,.382,.865]],.033,enamel,14);
 casting([[-.195,.524],[-.156,.508],[-.104,.515],[-.076,.571],[-.092,.661],[-.155,.697],
  [-.19,.658]],-.092,.092,cast,.012);
 casting([[-.119,.422],[-.028,.44],[.001,.51],[-.017,.592],[-.117,.572]],-.059,.059,iron,.012);
 axis([0,-.045,.615],Y,.052,.162,iron,24);
 for(let j=0;j<7;j++)axis([0,-.118+j*.012,.608],Y,.057,.006,enamel,20);
 axis([0,-.126,.547],X,.03,.198,cast,20);
 axis([0,-.022,.545],X,.031,.154,graphite,20);
 rod([0,-.047,.563],[0,.044,.545],.039,cast,18);
 for(const s of side){
  pipe([[s*.067,-.029,.539],[s*.071,-.006,.51],[s*.078,.003,.468],[s*.084,.009,.44]],.009,cast);
  rod([s*.053,-.056,.49],[s*.053,.028,.469],.018,enamel,12);
 }
 axis([.083,-.022,.545],X,.026,.009,iron,20);
 bolt([.087,-.022,.545],X,.007);
 for(const s of side){
  const u=[s,0,0];
  pipe([[s*.082,-.146,.466],[s*.107,-.121,.487],[s*.105,-.117,.536],[s*.062,-.118,.594]],.011,cast);
  pipe([[s*.09,-.035,.525],[s*.091,-.081,.548],[s*.096,-.091,.65],[s*.068,-.026,.681],[s*.069,.093,.705]],.006,gasket);
  rod([s*.035,-.088,.671],[s*.062,-.05,.633],.016,graphite,12);
  axis([s*.098,-.125,.546],X,.023,.009,cast,16);
  bolt([s*.104,-.125,.546],u,.006);
  rod([s*.053,.029,.646],[s*.063,.043,.726],.015,cast,10);
  rod([s*.056,.204,.639],[s*.064,.175,.72],.014,cast,10);
  box([s*.063,.034,.694],[.043,.077,.033],gasket,[-.18,0,0],.005);
  pipe([[s*.094,.15,.67],[s*.106,.157,.687],[s*.087,.197,.718],[s*.087,.27,.721],[s*.039,.345,.794]],.009,cast,8);
  for(const d of [-1,1])pipe([[s*.099,.144,.616],[s*.134,.127,.657],
   [s*.115,.085,.691+d*.005],[s*.057,.063,.7+d*.006],[s*.039,-.07,.688+d*.006]],.0045,enamel,7);
 }
}

function exhaust(){
 // Single bent downpipe, collector, conical shield and a hollow tail.
 axis([.068,.207,.579],Y,.04,.023,cast,24);
 const route=[[.066,.211,.58],[.069,.266,.568],[.088,.31,.543],[.106,.322,.485],
  [.124,.309,.398],[.144,.273,.29],[.15,.244,.242],[.15,.191,.217],[.154,.098,.213],[.159,-.201,.21]];
 pipe(route,.025,bright,24,6);
 shell([[-.16,.026,.028,.209,.164],[-.149,.039,.037,.208,.164],
  [-.119,.042,.041,.207,.163],[.09,.041,.039,.208,.155],
  [.136,.036,.034,.212,.154],[.165,.028,.028,.213,.153]],bright,.89,30,3);
 for(const y of [-.119,.102])bolt([y<0?.205:.195,y,.207],X,.0048);
 rod([.164,-.147,.209],[.183,-.235,.233],.029,bright,28,.033);
 const exit=[.192,-.867,.368],inlet=[.164,-.191,.218];
 const axisDir=exit.map((v,i)=>v-inlet[i]),L=hypot(...axisDir),dir=axisDir.map(v=>v/L);
 const a=[0,dir[2]/hypot(dir[1],dir[2]),-dir[1]/hypot(dir[1],dir[2])];
 const b=[dir[1]*a[2]-dir[2]*a[1],-dir[0]*a[2],dir[0]*a[1]];
 const at=d=>plus(exit,dir,d);
 function lathe(profile,m){
  grid(44,profile.length-1,(u,v,i,j)=>{
   const [d,r]=profile[j];
   return plus(plus(at(d),a,r*cos(tau*u)),b,r*sin(tau*u));
  },m);
 }
 lathe([[-L,.027],[-.615,.031],[-.354,.053],[-.345,.061],[-.331,.063],[-.045,.062],[-.02,.06],[-.003,.047],[0,.042]],bright);
 outlet(exit,.042,.218,bright,graphite);
 for(const [d,r,m] of [[-.61,.032,iron],[-.35,.058,iron],[-.346,.062,silver],[-.021,.059,silver],[0,.042,bright]])
  torus(at(d),r,.0023,m,dir,40,6);
 rod([.169,-.482,.322],[.139,-.477,.426],.011,iron,8);
 for(const d of [-.569,-.382])bolt(plus(at(d),X,d<-.5?.036:.051),X,.0048);
}

function chassis(){
 for(const s of side){
  const x=s*.094;
  pipe([[s*.037,.363,.818],[s*.062,.337,.677],[s*.067,.273,.491],[x,.213,.308],
   [x,.152,.236],[x,-.036,.223],[x,-.19,.259],[x,-.236,.427],[x,-.129,.675],[s*.053,.072,.748],[s*.031,.368,.858]],.017,enamel,12);
  pipe([[s*.12,-.785,.726],[s*.132,-.56,.722],[s*.134,-.408,.713],[x,-.159,.693],[s*.04,.11,.758]],.015,enamel,12);
  rod([s*.121,-.545,.722],[s*.109,-.203,.334],.0145,enamel);
  rod([x,-.326,.594],[x,-.189,.433],.013,iron);
  box([s*.109,-.45,.353],[.034,.603,.055],enamel,[.108,0,0],.007);
  axis([s*.113,-.189,.392],X,.032,.068,graphite);
  bolt([s*.147,-.19,.394],[s,0,0],.017);
  axis([s*.108,-.72,.3196],X,.032,.033,cast);
  // Twin hydraulic units. Spring seats, dust covers and true helical coils.
  const lower=[s*.132,-.654,.359],upper=[s*.135,-.533,.69],line=t=>mix(lower,upper,t);
  const u=[0,.943,-.342];
  for(const p of [lower,upper]){
   axis(p,X,.026,.046,iron,18);axis(plus(p,[s,0,0],.018),X,.017,.021,silver,16);
   bolt(plus(p,[s,0,0],.028),[s,0,0],.011);
  }
  rod(line(.035),line(.54),.0205,bright,20);
  rod(line(.47),line(.93),.012,satin,16);
  for(const [t,d,r,m] of [[.094,.091,.027,satin],[.21,.038,.033,bright],[.811,.052,.035,bright],[.859,.091,.029,graphite]])
   rod(line(t),line(t+d),r,m,24);
  tube(seq(147,i=>{
   const t=i/146,a=t*9.1*tau;
   return plus(plus(line(.239+t*.579),X,.029*cos(a)),u,.029*sin(a));
  }),.0055,bright,8);
  // Open triangulated footrest brackets.
  const A=[s*.152,-.185,.392],B=[s*.147,-.511,.391],C=[s*.146,-.169,.308];
  for(const [p,q] of [[A,B],[B,C],[A,C],[mix(A,B,.39),mix(C,B,.28)],[mix(A,B,.63),mix(C,B,.67)]])
   rod(p,q,.016,silver,7,.011);
  rod(B,[s*.179,-.568,.455],.014,satin,10);
  axis([s*.177,-.515,.409],X,.017,.055,silver,12);
  bolt([s*.207,-.515,.409],[s,0,0],.007);
  const rest=t=>[s*(.195+.006*t),-.515-.065*t,.409+.087*t];
  rod(rest(.02),rest(1.05),.012,silver,10);
  rod(rest(.18),rest(1),.016,'rubber',10);
  for(let j=0;j<9;j++)rod(rest(.205+j*.09),rest(.247+j*.09),.0175,edgeLight,10);
  rod(rest(.96),rest(1.055),.017,silver,10,.014);
  for(const [p,q] of [[A,[s*.16,-.181,.392]],[C,[s*.15,-.17,.307]],[B,[s*.15,-.511,.391]]])
   bolt(q,[s,0,0],.0085);
  rod([s*.109,-.154,.279],[s*.24,-.093,.275],.013,iron,12);
  axis([s*.202,-.106,.274],X,.019,.094,'rubber',12);
  for(let j=0;j<9;j++)axis([s*(.163+j*.01),-.106,.274],X,.02,.006,gasket,12);
 }
 axis([0,-.201,.38],X,.024,.274,cast,16);
 axis([0,-.38,.492],X,.016,.218,cast);
 axis([0,-.518,.7],X,.016,.244,enamel);
 // Rear inner guard and the electrics tray beneath the rider.
 box([0,-.34,.49],[.163,.18,.086],enamel,[-.08,0,0],.013);
 box([0,-.315,.437],[.104,.088,.066],cast,null,.007);
 rod([-.074,-.373,.456],[.077,-.373,.456],.019,iron,12);
 for(const s of side){
  pipe([[s*.087,-.457,.603],[s*.087,-.445,.533],[s*.094,-.391,.471],[s*.074,-.288,.423],[s*.069,-.228,.402]],.006,gasket);
  bolt([s*.089,-.282,.487],[s,0,0]);
 }
 grid(8,24,(u,v)=>{
  const a=v*1.29+.05,h=.369-.018*(u-.5)**2;
  return [(u-.5)*.173,-.7205+h*cos(a),.3196+h*sin(a)];
 },cast,true,false);
 box([0,-.326,.581],[.215,.268,.217],cast,null,.03);
 // Chain and guide. Outboard link pins and inner plates ride with the frame.
 const chainPoint=(i,d)=>[-.089,-.721+i*.539,.32+.067*i+d*(.109-.064*i)];
 for(const d of side){
  rod(chainPoint(0,d),chainPoint(1,d),.007,iron,8);
  for(let j=0;j<34;j++){
   const t=j/34;
   const a=plus(chainPoint(t,d),X,-.0052),b=plus(chainPoint(t+1/34,d),X,-.0052);
   rod(a,b,.004,j%2?satin:cast,5);
   axis(plus(a,X,-.004),X,.0035,.005,graphite,6);
  }
 }
 // Rear chain wrap and its side plates. Axle blocks and the return spring
 // stay with the swingarm while the slotted sprocket follows the rear rim.
 const wrap=i=>[-.09,-.721-.109*sin(i*PI/22),.32+.109*cos(i*PI/22)];
 tube(seq(23,wrap),.007,iron,8);
 for(let j=0;j<22;j++){
  rod(plus(wrap(j),X,-.006),plus(wrap(j+1),X,-.006),.004,j%2?satin:cast,6);
  axis(plus(wrap(j),X,-.009),X,.0035,.005,graphite,6);
 }
 for(const s of side){
  box([s*.123,-.715,.32],[.009,.076,.045],graphite,null,.003);
  axis([s*.13,-.72,.32],X,.019,.009,satin,16);
  bolt([s*.135,-.72,.32],[s,0,0],.013);
  rod([s*.115,-.778,.321],[s*.115,-.731,.321],.004,satin,8);
  axis([s*.115,-.764,.321],Y,.007,.008,graphite,6);
 }
 box([-.095,-.526,.452],[.036,.536,.026],enamel,[.007,0,0],.005);
 box([-.095,-.765,.439],[.042,.095,.025],cast,[.29,0,0],.006);
 rod([-.108,-.18,.38],[-.176,.012,.305],.007,satin,8);
 axis([-.195,.014,.305],X,.012,.06,'rubber');
 pipe([[.106,-.21,.304],[.198,-.167,.25],[.201,.008,.256],[.204,.033,.307]],.008,silver);
 box([.208,.034,.309],[.06,.033,.014],satin,null,.004);
 // Retracted side and centre stands.
 rod([-.14,-.183,.255],[-.147,-.453,.217],.012,cast);
 axis([-.144,-.181,.254],X,.026,.027,iron,16);
 bolt([-.157,-.181,.254],[-1,0,0],.011);
 tube(seq(94,i=>[-.153+.007*cos(i*.97),-.172-i*.0014,.276-i*.00038+.007*sin(i*.97)]),.0016,silver,5);
 box([-.154,-.455,.214],[.058,.031,.012],iron,null,.004);
 for(const s of side)rod([s*.079,-.091,.219],[s*.114,-.421,.205],.011,cast);
 axis([0,-.344,.207],X,.011,.234,cast);
 pipe([[-.11,-.432,.204],[-.184,-.47,.195],[-.20,-.516,.195]],.008,cast);
}

function coachwork(){
 const tank=[[-.196,.061,.021,.751],[-.177,.112,.048,.763],[-.133,.138,.075,.793],
  [-.072,.154,.093,.815],[.01,.17,.114,.831],[.107,.183,.125,.842],
  [.197,.184,.13,.846],[.255,.177,.13,.845],[.308,.142,.11,.833],
  [.347,.09,.067,.833],[.359,.04,.04,.834]];
 const point=reservoir('cb350',tank,ruby,.875,56,5);
 for(const s of side){
  const edge=seq(46,i=>{const [x,y,z]=point(i/4.5,-.941,.0008);return [x*s,y,z]});
  tube(edge,.0027,rubyEdge,6);
  const panel=[[-.474,.658],[-.434,.692],[-.292,.711],[-.159,.71],[-.133,.679],[-.177,.519],[-.205,.495],[-.389,.524]];
  pressedCover(panel,s,.065,.153,.016,ruby,rubyEdge);
  bolt([s*.157,-.214,.543],[s,0,0],.007);
 }
 axis([0,.172,.975],Z,.051,.008,gasket,48);
 axis([0,.172,.98],Z,.048,.008,bright,48);
 torus([0,.172,.9845],.036,.0016,iron,'z',40,6);
 axis([0,.172,.985],Z,.034,.006,silver,40);
 for(let i=0;i<6;i++){
  const p=[.042*cos(i*PI/3),.172+.042*sin(i*PI/3),.984];
  axis(p,Z,.0029,.002,graphite,6);
 }
 box([0,.169,.989],[.028,.039,.004],bright,null,.0018);
 box([0,.166,.9913],[.018,.003,.001],gasket);
 axis([0,.19,.992],X,.004,.034,graphite);
 // Two cushions with stitched welt seams and an elevated flat pillion.
 const front=[[-.532,.145,.028,.784],[-.513,.155,.056,.787],[-.474,.164,.058,.769],
  [-.404,.169,.049,.757],[-.322,.165,.047,.753],[-.232,.144,.049,.764],
  [-.181,.118,.055,.775],[-.164,.09,.043,.781]];
 const back=[[-.817,.076,.029,.809],[-.8,.119,.05,.81],[-.761,.14,.057,.811],
  [-.677,.15,.054,.809],[-.565,.15,.057,.801],[-.53,.138,.045,.795]];
 for(const profile of [front,back]){
  const pillow=upholstery('cb350',profile===back,profile,seatCover,.651,44,6),l=profile.length-1;
  for(const s of side){
   const seam=(t,a,d)=>{const [x,y,z]=pillow(t*l,a,d);return [s*x,y,z]};
   tube(seq(44,i=>seam(i/43,.55,.001)),.0021,piping,6);
   tube(seq(44,i=>seam(i/43,-.77,.001)),.002,gasket,6);
   for(let i=0;i<40;i++)rod(seam(i/40,.65,.0015),seam((i+.58)/40,.65,.0015),.00064,0x6a6260,4);
  }
 }
 for(const s of side){
  pipe([[s*.123,-.541,.694],[s*.143,-.582,.738],[s*.15,-.787,.748],
   [s*.14,-.816,.78],[s*.129,-.842,.86],[s*.099,-.853,.87],[0,-.855,.87]],.012,enamel,12);
  bolt([s*.147,-.574,.728],[s,0,0],.008);
 }
}

function mudguard(front){
 const y=front?.7205:-.7205,z=front?.3313:.3196,R=front?.361:.392,w=front?.072:.095;
 const arc=front?[-1.485,.454]:[-1.033,1.11],span=arc[1]-arc[0];
 function point(u,v,d=0){
  const angle=(u-.5)*2.55,k=arc[0]+span*v+.027*cos(angle)*(2*v-1);
  const h=R+d-(front?.049:.083)*(1-cos(angle));
  return [w*sin(angle),y+h*sin(k),z+h*cos(k)];
 }
 grid(24,56,(u,v)=>point(u,v),[0x6e7075,.74,.233],false,false);
 // Folded central land of the stamped guard.
 grid(6,48,(u,v)=>point(.451+u*.098,v,.0006+.0024*sin(PI*u)),[0x707476,.72,.23],false,false);
 for(const s of [0,1]){
  tube(seq(57,i=>point(s,i/56)),.004,graphite,6);
  tube(seq(19,i=>point(i/18,s)),.003,silver,6);
 }
 if(front){
  for(const s of side){
   const a=[s*.092,.592,.602];
   for(const t of [.523,.816]){
    const b=point((s+1)/2,t);
    rod(a,b,.009,cast,9);bolt(b,[s,0,0],.005);
   }
  }
 }else{
  for(const s of side){
   pipe([[s*.101,-.574,.673],[s*.093,-.716,.715],[s*.092,-.841,.689],[s*.081,-.957,.627]],.013,enamel);
   bolt([s*.098,-.741,.708],[s,0,0]);
  }
 }
}

function rearLighting(){
 const P=[0,-.983,.745];
 box([0,-.928,.681],[.143,.123,.082],enamel,[.39,0,0],.014);
 ell([0,-.955,.74],[.079,.074,.057],bright,26,10);
 axis(P,Y,.057,.07,bright,40);
 axis([0,-1.018,.745],Y,.052,.015,iron,40);
 axis([0,-1.028,.745],Y,.049,.02,'tail',44);
 torus([0,-1.039,.745],.038,.005,'brake','y',44,8);
 ell([0,-1.037,.745],[.034,.006,.034],'brake',24,8);
 torus([0,-1.042,.745],.022,.0018,'tail','y',32,5);
 for(let i=0;i<12;i++)axis([.03*cos(i*PI/6),-1.042,.745+.03*sin(i*PI/6)],Y,.0032,.003,'brake',8);
 box([0,-1.027,.671],[.145,.081,.031],enamel,[.23,0,0],.008);
 box([0,-1.036,.654],[.082,.041,.012],'reverse');
 // Plate inclined over the rear tyre with a recessed reflector underneath.
 const rot=[-.365,0,0];
 const n=[0,-cos(.365),sin(.365)],vertical=[0,sin(.365),cos(.365)],plate=[0,-1.053,.561];
 box(plate,[.212,.019,.134],enamel,rot,.006);
 box(plus(plate,n,.012),[.201,.005,.119],0xf5f3e8,rot,.002);
 text('KJ-572',plus(plate,n,.0153),.039,0x1a2023,n,vertical);
 for(const s of side){
  const p=plus(plate,X,s*.064);
  rod([s*.064,-.943,.657],plus(plus(p,n,-.013),vertical,.042),.007,iron);
  rod(plus(plus(p,n,-.013),vertical,.045),plus(plus(p,n,-.013),vertical,-.09),.007,iron);
  bolt(plus(plus(plus(plate,X,s*.08),n,.0155),vertical,.045),n,.0056);
 }
 const reflector=plus(plate,vertical,-.093);
 box(reflector,[.143,.018,.035],enamel,rot,.005);
 box(plus(reflector,n,.011),[.113,.005,.024],'tail',rot,.002);
}

function indicators(front){
 const y=front?.495:-.951,z=front?.806:.714,d=front?1:-1;
 for(const s of side){
  rod([s*.05,y,z],[s*.189,y,z],.011,gasket,10);
  for(let j=0;j<4;j++)axis([s*(.129+j*.006),y,z],X,.016,.004,iron,12);
  const x=s*.19;
  ell([x,y,z],[.035,.048,.035],enamel,18,8);
  for(const [dy,r,h,m] of [[.026,.035,.017,graphite],[.035,.032,.009,silver],[.04,.029,.006,glass]])
   axis([x,y+d*dy,z],Y,r,h,m,24);
  torus([x,y+d*.044,z],.021,.0035,'amber','y',28,6);
  ell([x,y+d*.044,z],[.011,.004,.011],'amber',14,6);
 }
}

const forkY=z=>.7205-.473*(z-.3313);
function steering(){
 // The steering axis lies just behind the stanchions.
 rod([0,.463,.769],[0,.356,.994],.047,enamel,24);
 part('fork');
 for(const z of [.777,.99]){
  box([0,forkY(z)-.021,z],[.249,.088,.038],z>.9?silver:cast,[.442,0,0],.012);
  for(const s of side)bolt([s*.12,forkY(z)-.035,z],[s,0,0],.008);
 }
 for(const s of side){
  const x=s*.102,p=z=>[x,forkY(z),z];
  wiper(p(.621),[0,-.473,1],.021);
  for(const [a,b,r,t,m] of [[.3,.342,.024,.03,graphite],[.342,.58,.028,.032,cast],
   [.58,.611,.034,.034,graphite],[.611,.621,.034,.027,gasket],[.621,1.008,.021,.021,bright],
   [.746,.812,.031,.033,enamel],[.971,1.011,.028,.028,silver],[1.011,1.021,.02,.02,bright]])
   rod(p(a),p(b),r,m,24,t);
  for(const z of [.353,.582,.615,.81,1.008])torus(p(z),z<.4?.027:.031,.0017,iron,[0,-.473,1],22,5);
  bolt(p(1.024),[0,-.428,.904],.014);
  const bracket=[[.424,.946],[.514,.917],[.543,.848],[.513,.81],[.474,.832]];
  casting(bracket,s<0?-.113:.102,s<0?-.102:.113,enamel,.004);
  bolt([s*.113,.527,.875],[s,0,0],.011);
  const r=[.44,0,0],point=[s*.132,forkY(.479),.479];
  box(point,[.013,.041,.103],graphite,r,.005);
  box(plus(point,X,s*.008),[.008,.031,.09],'amber',r,.003);
  for(let j=-4;j<=4;j++)box(plus(point,[s*.012,-.004*j,.008*j]),[.001,.028,.001],0xffb74a,r);
 }
 // Front wheel axle, caliper line, speed sensor cable and horn.
 axis([0,.7205,.3313],X,.013,.24,silver,16);
 pipe([[.09,.59,.392],[.103,.549,.456],[.077,.503,.622],[.058,.458,.731],[.109,.395,.801],[.144,.352,.934],[.234,.286,1.076]],.006,gasket);
 pipe([[-.072,.719,.348],[-.087,.611,.419],[-.079,.55,.654],[-.058,.451,.81]],.004,cast);
 part('body');
 rod([.034,.304,.702],[.105,.337,.643],.009,enamel);
 pipe([[.087,.333,.658],[.053,.321,.671],[.037,.315,.715],[.037,.33,.764]],.005,gasket);
 axis([.109,.343,.645],Y,.051,.033,cast,32);
 axis([.109,.359,.645],Y,.045,.006,enamel,32);
 for(let j=1;j<=4;j++)torus([.109,.362,.645],.009*j,.002,graphite,'y',32,5);
 torus([.109,.36,.645],.048,.0025,satin,'y',32,6);
 bolt([.109,.365,.645],Y,.008);
 part('fork');
 mudguard(true);indicators(true);
}

function headlamp(){
 const z=.898;
 ell([0,.499,z],[.102,.093,.102],enamel,36,16);
 for(const [y,r,l,m] of [[.57,.104,.043,graphite],[.584,.105,.016,bright],
  [.587,.097,.011,iron],[.591,.092,.006,glass]])
   axis([0,y,z],Y,r,l,m,56);
 torus([0,.598,z],.099,.006,bright,'y',56,8);
 grid(48,3,(u,v)=>[.099*cos(tau*u),.591+v*.021,z+.099*sin(tau*u)],bright,true);
 torus([0,.611,z],.093,.005,iron,'y',42,6);
 torus([0,.612,z],.087,.0035,silver,'y',48,6);
 ledOptic('cb350',[0,.613,z],.085);
}

function cockpit(){
 const tilt=.84,face=[0,-cos(tilt),sin(tilt)],up=[0,sin(tilt),cos(tilt)],dial=[0,.442,1.056];
 // Cast handlebar top yoke with two risers, ignition, lock and instrument cup.
 rod([0,.371,.97],[0,.337,1.021],.031,graphite);
 for(const s of side){
  box([s*.048,.341,1.02],[.038,.052,.061],silver,[.29,0,0],.007);
  box([s*.048,.337,1.048],[.034,.052,.019],bright,null,.005);
  for(const t of side)bolt([s*.048,.337+t*.016,1.059],Z,.0057);
  rod([s*.068,.376,1.001],[s*.035,.463,1.008],.012,cast);
 }
 axis([0,.374,1.017],face,.021,.018,iron,24);
 axis([0,.37,1.025],face,.014,.006,bright,20);
 box([0,.366,1.03],[.019,.003,.004],ink,[.73,0,0]);
 rod(plus(dial,face,-.067),plus(dial,face,-.012),.046,cast,48,.061);
 axis(plus(dial,face,-.012),face,.061,.017,bright,52);
 axis(plus(dial,face,-.003),face,.057,.005,ink,52);
 torus(plus(dial,face,-.001),.056,.0036,bright,face,56,8);
 for(const s of side){
  const p=plus(plus(dial,X,s*.04),up,-.045);
  axis(plus(p,face,-.015),face,.008,.019,enamel,12);
  axis(plus(p,face,-.004),face,.006,.007,'rubber',12);
 }
 // A continuous bent riser with backswept knurled grips, bar ends and controls.
 axis([0,.337,1.039],X,.012,.153,bright,20);
 for(const s of side){
  const grip=[s*.321,.178,1.064],d=[s*.962,-.273,-.012],at=v=>plus(grip,d,v);
  pipe([[0,.337,1.039],[s*.079,.337,1.039],[s*.118,.317,1.049],[s*.17,.244,1.068],at(-.105),at(-.063)],.012,bright,14);
  if(s>0)part('twist');
  rod(at(-.063),at(.058),.0169,'rubber',22);
  for(let i=0;i<16;i++)rod(at(-.059+i*.007),at(-.055+i*.007),.0178,0x292928,16);
  // Opposing chevrons on the grip and a recessed hex key in each end weight.
  for(let i=0;i<14;i++){
   const a=i*tau/14;
   const pts=seq(7,k=>{
    const b=a+(k%2)*.185;
    return plus(at(-.057+k*.0175),[s*.273*cos(b)*.0177,.962*cos(b)*.0177,sin(b)*.0177]);
   });
   tube(pts,.0008,edgeLight,5);
  }
  for(const [a,b,r,m] of [[-.069,-.061,.022,gasket],[.051,.057,.019,gasket]])
   rod(at(a),at(b),r,m,18);
  part('fork');
  for(const [a,b,r,m] of [[.058,.076,.016,cast],[.076,.078,.013,iron]])
   rod(at(a),at(b),r,m,18);
  axis(at(.079),d,.006,.002,gasket,6);
  const rot=-s*.276;
  box(at(-.092),[.049,.065,.071],cast,rot,.009);
  rod(at(-.115),at(-.113),.034,iron,24);
  const control=(y,z)=>plus(at(-.092),[s*.273*y,.962*y,z]);
  box(control(-.03,.003),[.041,.008,.047],gasket,rot,.003);
  box(control(-.029,.014),[.03,.014,.021],s>0?0xc52121:enamel,rot,.003);
  box(control(-.032,-.011),[.022,.012,.012],s>0?graphite:0xccc8bb,rot,.002);
  box(control(-.027,-.027),[.023,.014,.012],s>0?0xa31917:enamel,rot,.002);
  const normal=[-s*.273,-.962,0];
  text(s>0?'RUN':'HI',control(-.037,.013),.0062,0xeeeeea,normal);
  text(s>0?'START':'HORN',control(-.035,-.027),.004,0xefeee2,normal);
  for(const t of side)bolt(plus(control(0,.035),d,t*.014),Z,.0026);
  if(s<0){
   box(control(.013,.033),[.025,.019,.013],graphite,rot,.003);
   for(const q of side)tube([[-.003,0,.003],[0,0,0],[-.003,0,-.003]].map(([x,y,z])=>
    plus(control(-.035,-.011),[-q*(.016+x),-.273*q*(.016+x),z])),.00063,0xe9e8df,5);
  }
  // Long silver levers mounted to the perches, complete with ball ends.
  const hinge=[s*.227,.26,1.06];
  box([s*.214,.239,1.065],[.05,.063,.023],enamel,rot,.006);
  bolt(plus(hinge,Z,.017),Z,.007);
  const tip=[s*.38,.239,1.049];
  handLever(s,[hinge,[s*.244,.284,1.059],[s*.277,.286,1.056],[s*.351,.252,1.051],tip],.007,silver,10);
  ell(tip,[.011,.011,.011],bright,12,6);
  part('fork');
  pipe([[s*.217,.243,1.055],[s*.174,.311,1.016],[s*.061,.366,.972],[s*.08,.391,.865],[s*.041,.298,.738]],.005,gasket);
  pipe([[s*.215,.245,1.053],[s*.182,.34,1.015],[s*.089,.375,.998],[s*.064,.37,.875],[s*.039,.326,.766]],.004,cast);
  rod([s*.225,.246,1.046],[s*.206,.275,1.033],.007,iron,10);
  if(s>0){
   box([.182,.265,1.078],[.072,.046,.044],cast,rot,.006);
   box([.182,.265,1.101],[.073,.048,.008],enamel,rot,.002);
   for(const u of side)bolt([.182+.027*u,.265-.007*u,1.106],Z,.0035);
   axis([.182,.24,1.08],Y,.008,.004,glass,16);
  }
  const mirror=[s*.392,.233,1.253];
  axis([s*.199,.229,1.091],Z,.012,.067,enamel,12);
  axis([s*.199,.229,1.118],Z,.01,.012,satin,6);
  pipe([[s*.199,.229,1.12],[s*.207,.229,1.153],[s*.269,.236,1.197],
   [s*.354,.249,1.239],[s*.385,.253,1.247]],.006,bright,10);
  const axisY=d=>plus(mirror,Y,d);
  axis(axisY(.009),Y,.056,.018,graphite,40);
  ell(axisY(.019),[.055,.016,.055],bright,36,10);
  torus(axisY(.001),.054,.0033,enamel,'y',46,7);
  torus(axisY(.005),.056,.0018,silver,'y',44,5);
 }
}

export function build(id){
 if(id!=='cb350')throw new Error('Unknown motorcycle: '+id);
 wheel(true);wheel(false);
 part('body');
 chassis();engine();exhaust();mudguard(false);coachwork();rearLighting();indicators(false);
 steering();headlamp();cockpit();
 return {wheelbase:1.441,radii:[.3313,.3196],head:[0,.618,.898],tail:[0,-1.043,.745],
  seat:[0,-.322,.8],grip:[.321,.178,1.064],peg:[.202,-.106,.274],mirror:[.392,.233,1.253,.052],
  dials:[[0,.442,1.056,.053,.84]],axis:[0,.42,.859],rake:Math.atan(.473)};
}
