import {female} from './riderChoice.js';
import {riderLight} from './closeup.js';
// Articulated rider in the motorcycle's local frame. X right, Y up, -Z forward.
// Shapes use the same metric, batched geometry writer as the garage motorcycle.
import * as T from '../vendor/three.module.min.js';
import * as K from '../garage/kit.js';
import {closeup,trialDetail,rideRig} from './closeup.js';
const {sin,cos,PI,abs,sign,pow,min,max,sqrt,exp}=Math,TAU=2*PI;
const V=T.Vector3, X=new V(1,0,0), Y=new V(0,1,0);
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const signed=(x,p)=>sign(x)*pow(abs(x),p);
const leather=[0x272427,.025,.52],worn=[0x453937,.02,.54],binding=[0x171617,.008,.58],
      buff=[0x987356,.02,.53],thread=[0xb4956e,.01,.68],
      jeans=[0x34455a,.0,.86],wash=[0x41536a,0,.78],seam=[0x243446,.0,.82],
      shell=[0xf2e9d6,.17,.23],rubber=[0x131316,.01,.79],visor=[0x19232c,.56,.097],
      red=[0x992021,.09,.37],vinyl=[0xe0d9c4,.08,.45],strip=[0x971929,.22,.23],
      lacquer=[0x242023,.27,.205],metal=[0x999694,.67,.32],oxide=[0x454444,.48,.33];
const XYZ=([x,y,z])=>[x,-z,y];
function egg(p,r,m,n=16,l=8,tilt=0){K.ell(XYZ(p),[r[0],r[2],r[1]],m,n,l,tilt?[tilt,0,0]:null)}
function box(p,r,m,b=.001){K.box(XYZ(p),[r[0],r[2],r[1]],m,null,b)}
function cord(list,r,m,n=6,closed=false){K.tube(list.map(XYZ),r,m,n,closed)}
function stem(a,b,r,m,n=12){K.rod(XYZ(a),XYZ(b),r,m,n)}
function wipe(a,t){
 const k=min(a.length-2,Math.floor(t)),u=t-k,x=a[k],y=a[k+1],p=a[k-1]||x,q=a[k+2]||y;
 return x.map((v,i)=>v+.5*u*(y[i]-p[i]+u*(2*p[i]-5*v+4*y[i]-q[i]+u*(3*(v-y[i])+q[i]-p[i]))));
}
// Closed cross sections of a piece of clothing. Each column is the axial
// station, half-width, half-depth, depth offset and optional lateral offset.
function panel(profile,m,k=.91,axis='y',n=24,res=2,fold=null){
 const data=profile.map(([s,w,h,z=0,x=0])=>[s,w,h,z,x]);
 const rings=(data.length-1)*res,p=[],indices=[];
 function point(i,t,pad=0){
  const [s,w,h,z,x]=wipe(data,i);
  if(fold)pad+=fold(s,t);
  const a=x+(w+pad)*signed(cos(t),k),b=z+(h+pad)*signed(sin(t),k);
  return axis==='y'?[a,s,b]:[a,b,s];
 }
 for(let j=0;j<=rings;j++)for(let i=0;i<n;i++){
  p.push(XYZ(point(j/res,i*TAU/n)));
  if(j===0)continue;
  const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
  indices.push(axis==='y'?[a,a+n,b+n,b]:[a,b,b+n,a+n]);
 }
 K.mesh(p,indices,m,true);
 for(const j of [0,rings]){
  const cap=p.slice(j*n,j*n+n);
  K.mesh(cap,[seq(n,i=>(axis==='y')===!!j?n-1-i:i)],m);
 }
 return point;
}
const ring=(face,station,r,col,pad=.001)=>cord(seq(36,j=>face(station,TAU*j/36,pad)),r,col,6,true);
function band(face,u,v,m,pad=.001,n=36){
 const p=[],f=[];
 for(let i=0;i<n;i++){
  p.push(XYZ(face(u,TAU*i/n,pad)),XYZ(face(v,TAU*i/n,pad)));
  const a=2*i,b=2*((i+1)%n);
  f.push([a,a+1,b+1,b]);
 }
 K.mesh(p,f,m,true);
}
// Anatomical tailoring in the same metric frame as the bike's grip, seat and pegs.
function gear(female){
 const jacket=female?[0x234342,.028,.49]:[0x392a27,.02,.51],
  yoke=female?[0x1c2c2f,.025,.45]:[0x261f1e,.024,.46],
  jeans=female?[0x263034,0,.81]:[0x2c3b4c,0,.82],
  seam=female?[0x172023,.01,.71]:[0x202a38,.01,.75],
  wash=female?[0x445051,.01,.74]:[0x394c60,.01,.75],
  red=female?[0x4e918d,.15,.32]:[0x8d352d,.12,.36],
  strip=female?[0x195658,.34,.22]:[0x872e28,.23,.24],
  shell=female?[0xecebe3,.24,.19]:[0xe6dfcf,.18,.21],
  edge=female?[0xc8c2af,.29,.32]:[0xb79a74,.18,.4],
  reflector=[0xc9c8be,.45,.29],thread=female?[0x667774,.023,.66]:[0x806e58,.01,.64];
 const ripple=(y,a)=>.0023*sin(56*y+1.3*sin(3*a))+.0011*cos(88*y+2*cos(a));
 K.part('seat');
 egg([0,.892,.354],[.17,.098,.129],jeans,28,16);
 const seat=panel([[.838,.152,.114,.361],[.875,.185,.136,.357],[.903,.194,.139,.355],
  [.923,.186,.137,.351],[.956,.17,.12,.35]],jeans,.91,'y',32,3,ripple);
 band(seat,2.76,3.94,leather,.002);
 for(const side of [-1,1]){
  const px=side*.085;
  cord([[px-.047,.915,.487],[px-.043,.882,.487],[px,.863,.494],[px+.043,.882,.487],[px+.047,.915,.487]],.0016,seam);
 }
 K.part('jacket');
 // Front and rear depths are measured separately. The back rounds over a protector,
 // the waist bends toward the tank, and hip gussets flare above the saddle.
 const cuts=female?[
  [.905,.176,.216,.485],[.92,.183,.212,.489],[.938,.18,.211,.48],[.96,.17,.214,.468],
  [.985,.156,.217,.45],[1.012,.145,.214,.437],[1.033,.141,.212,.43],
  [1.075,.142,.201,.425],[1.131,.153,.172,.414],[1.199,.177,.121,.392],
  [1.253,.185,.107,.376],[1.286,.193,.117,.361],[1.312,.196,.126,.349],
  [1.335,.182,.134,.339],[1.363,.131,.145,.325],[1.385,.09,.153,.313]
 ]:[
  [.905,.18,.216,.485],[.92,.19,.209,.492],[.942,.187,.204,.481],[.959,.18,.206,.474],
  [.987,.175,.204,.469],[1.011,.169,.207,.461],[1.042,.164,.205,.451],
  [1.087,.166,.195,.446],[1.154,.178,.176,.439],[1.224,.193,.144,.428],
  [1.284,.206,.122,.409],[1.321,.219,.124,.387],[1.351,.226,.13,.37],
  [1.378,.213,.136,.352],[1.402,.158,.143,.331],[1.426,.09,.15,.311]
 ];
 const coat=panel(cuts.map(([y,w,a,b])=>[y,w,(b-a)*.5,(a+b)*.5]),jacket,.89,'y',48,4,(y,t)=>{
  const gather=exp(-((y-1.014)**2)/.0048);
  const panel=sin(t);
  const dart=sin(y*111+2.84*abs(cos(t))+.6*sin(t*3))+sin(y*173+1.82*panel)*.44;
  const shoulders=.0047*exp(-((y-1.29)**2)/.004)*cos(4*t+.32);
  return .0034*gather*dart+.0012*sin(8*t+4*y)+shoulders;
 });
 const line=(a,b,fn,r,m,pad=.002,count=22)=>cord(seq(count+1,i=>{const k=a+(b-a)*i/count;return coat(k,fn(k),pad)}),r,m);
 band(coat,.08,2.23,yoke,.0024);
 ring(coat,2.15,.0017,thread,.003);
 ring(coat,.35,.0021,binding,.003);
 band(coat,11.23,14.89,yoke,.0025);
 band(coat,11.16,11.37,reflector,.0035);
 band(coat,10.66,11.1,red,.0032);
 ring(coat,10.61,.0013,thread,.003);
 const top=cuts.at(-1)[0], neck=panel([[top-.045,.102,.091,.237],[top-.016,.108,.092,.23],
  [top+.014,.1,.086,.222],[top+.056,.084,.075,.212]],binding,.92);
 ring(neck,1.74,.0024,worn);ring(neck,1.86,.0012,edge);
 for(const s of [-1,1]){
  const seamT=u=>PI/2+s*(.69+.13*cos(.69*u)-.11*exp(-((u-6)**2)/3));
  line(.8,13.28,seamT,.0023,binding,.0039,37);
  line(1,13.32,u=>seamT(u)+s*.044,.00084,thread,.0043,37);
  line(2.4,12,u=>-PI/2+s*(.61+.085*sin(u*.74)),.0018,yoke,.0025);
  for(let row=0;row<6;row++)cord(seq(16,k=>coat(3.55+.42*row+.09*cos(k*.38),(s<0?PI:0)+k*.043-.33,.0033)),.0028,yoke);
  const tab=coat(1.55,PI/2+s*.97,.0035);
  egg(tab,[.010,.009,.006],oxide,10,5);
  egg([tab[0],tab[1],tab[2]+.003],[.006,.006,.005],metal,8,4);
  for(let u=2;u<10;u++)line(u,u+.48,k=>seamT(k)-s*.054,.0008,edge,.0046,4);
  for(let j=0;j<4;j++)cord(seq(16,i=>coat(12.12+.36*j-.27*sin(i*PI/15),PI/2+s*(.22+i*.038),.004)),.00156,j%2?binding:thread);
  line(2.4,5.4,u=>PI/2+s*(1.09+.055*(u-3)),.0024,oxide);
 }
 for(const offset of [-.024,.024])line(.5,14.89,()=>-PI/2+offset,.0022,oxide,.0035,43);
 box(coat(11.08,-PI/2,.006),[.012,.028,.005],metal);
 if(female){
  // Low tied plait anchored under the rear rim, draped along the collar.
  const plait=[[-.004,1.427,.317],[-.009,1.397,.344],[-.012,1.351,.363],[-.019,1.314,.383],[-.031,1.269,.4],[-.05,1.226,.415],[-.072,1.184,.418]];
  const hair=[[0x2c1b16,.018,.43],[0x41261d,.012,.46],[0x251818,.024,.39],[0x573527,.013,.43]];
  for(let j=0;j<9;j++)cord(seq(48,k=>{
   const f=k/47,[x,y,z]=wipe(plait,6*f),a=j*TAU/9+f*17.2;
   return [x+.015*cos(a)*(1.-.41*f),y+.003*sin(a*2),z+.012*sin(a)*(1.-.52*f)];
  }),j%3?.0064:.009,hair[j%4],7);
  for(let j=0;j<5;j++)cord(seq(10,i=>[-.072-.0012*i+.004*cos(j+i*.32),1.184-i*.004,.418+.003*j-.001*i]),.0042,hair[j%4]);
  stem([-.066,1.193,.418],[-.071,1.18,.419],.017,binding,16);
  stem([-.073,1.183,.419],[-.071,1.18,.419],.0177,edge,16);
 }

 K.part('helmet');
 const shape=panel([[-.149,.1,.121,-.026],[-.141,.109,.146,-.025],[-.117,.119,.158,-.024],
  [-.085,.132,.163,-.015],[-.041,.139,.166,-.005],[.021,.142,.167,.002],
  [.066,.134,.159,.004],[.101,.117,.142,.006],[.126,.091,.108,.007],[.142,.06,.076,.008],
  [.152,.033,.04,.009],[.155,.004,.006,.01]],shell,.895,'y',56,3);
 band(shape,.03,1.21,binding,.0015,56);
 band(shape,1.21,1.57,red,.0016,56);
 band(shape,1.57,1.77,vinyl,.0017,56);
 const visorPoint=(u,v)=>{
  const a=(u-.5)*2.88;
  return [.148*sin(a),.011+v*(.039+.021*cos(a)),-.18*cos(a)-.012];
 };
 const glass=[],faces=[];
 for(let j=0;j<=6;j++)for(let i=0;i<=48;i++){
  glass.push(XYZ(visorPoint(i/48,j/3-1)));
  if(i&&j){const a=glass.length-1;faces.push([a,a-1,a-50,a-49].reverse())}
 }
 K.mesh(glass,faces,visor,true);
 for(const s of [-1,1]){
  cord(seq(49,i=>visorPoint(i/48,s)),.004,binding);
  for(const [u1,u2,col] of [[.075,.203,strip],[.227,.269,lacquer]]){
   for(const side of [1,-1]){
    const p=[],f=[];
    for(let i=0;i<=32;i++){
     const a=side*PI/2;
     for(const t of [u1,u2])p.push(XYZ(shape((side>0?1.78:6.54)+(side>0?9.16:4.4)*i/32,a+s*t,.0025)));
     if(i){const x=2*i;f.push((s<0?[x-2,x-1,x+1,x]:[x-2,x,x+1,x+1]))}
    }
    K.mesh(p,f,col,true);
   }
  }
  const hub=[s*.144,.006,-.036];
  stem([s*.135,.006,-.036],hub,.029,binding,24);
  stem(hub,[s*.146,.006,-.036],.02,oxide,20);
  stem(hub,[s*.148,.006,-.036],.009,metal,6);
  for(let j=0;j<3;j++)cord([[s*.021,-.119+.01*j,-.181],[s*.054,-.105+.009*j,-.171]],.0027,binding);
  egg([s*.056,.062,.152],[.033,.009,.012],rubber,18,8);
  egg([s*.055,.086,-.135],[.028,.009,.011],binding,16,8);
 }
 // Small rubber seal and rear exhaust spoiler.
 cord(seq(49,i=>shape(2.6,.72+.0355*i,.001)),.003,binding);
 for(const s of [-1,1])cord(seq(16,i=>shape(6.9+.072*i,PI/2+s*(.21+.046*i),.003)),.0057,vinyl);
 for(const [i,s] of [[0,-1],[1,1]]){
  K.part('arm'+i);
  const upper=panel([[-.08,.022,.024],[-.052,.068,.072],[-.017,.082,.088],[.03,.086,.087],
   [.071,.082,.083],[.128,.077,.077],[.163,.076,.075],[.195,.071,.068],[.223,.066,.069],
   [.243,.073,.07],[.257,.064,.063],[.278,.068,.07],[.298,.065,.067],
   [.326,.057,.061],[.35,.042,.048],[.364,.022,.027]],yoke,.93,'y',26,3,ripple);
  ring(upper,3.92,.0018,worn);
  band(upper,4.23,4.5,vinyl,.0016);
  band(upper,4.54,5.31,red,.0024);
  ring(upper,5.37,.0019,worn);
  for(let j=0;j<6;j++)cord(seq(11,k=>upper(2+j*.32,(s<0?PI:0)+k*.092-.57,.002)),.003,worn);
  cord(seq(35,j=>upper(2+.334*j,(s<0?PI:0)-.51,.0015)),.002,binding);
  K.part('sleeve'+i);
  const fine=trialDetail();
  function wrinkle(y,t){
   const amount=T.MathUtils.smoothstep(y,.018,.08)*(1-T.MathUtils.smoothstep(y,.174,.204));
   const bend=y+.011*sin(t+s*.9)+.008*cos(2*t*s+y*39.);
   const phase=bend*182+1.2*sin(t*2-y*41);
   return amount*(.0024*sin(phase)-.00155*cos(phase*1.92)+.0018*sin(4*t+56*y));
  }
  const sleeve=panel([[-.063,.016,.022],[-.048,.05,.049],[-.022,.06,.06],[.009,.064,.067],
   [.037,.068,.069],[.061,.069,.071],[.091,.064,.066],[.105,.061,.066],[.132,.059,.058],
   [.166,.056,.057],[.193,.054,.053],[.207,.049,.053],[.223,.054,.051],[.234,.05,.05],[.259,.042,.043],[.28,.031,.036]],leather,.95,'y',fine?42:24,fine?8:2,fine?wrinkle:null);
  if(fine){
   const seamAt=PI/2-s*.57;
   cord(seq(64,j=>sleeve(3+j*.126,seamAt,.001)),.00165,binding);
   for(let j=0;j<48;j++){
    const u=3+j*.165;
    for(const d of [-.058,.058])stem(sleeve(u,seamAt+d,.0013),sleeve(u+.10,seamAt+d,.0013),.00049,worn,5);
   }
  }
  band(sleeve,11,13.9,binding,.002);ring(sleeve,11,.0022,worn);ring(sleeve,13.25,.002,worn);
  cord(seq(39,j=>sleeve(2+.306*j,(s<0?PI:0)+s*.26,.002)),.0023,worn);
  for(let j=0;j<4;j++)cord(seq(14,k=>sleeve(3.4+j*.5,(s<0?PI:0)-.61+k*.095,.003)),.002,binding);
  if(fine){
   // From the elbow back out of the helmet's field of view. The last ring
   // meets sleeve station 3 in the same frame, even at full steering lock.
   K.part('elbow'+i);
   const panelBack=panel([[-.49,.079,.082,.077,-s*.048],[-.30,.075,.078,.033,-s*.014],
    [-.19,.073,.075,.013],[-.128,.072,.074,.008],[-.097,.069,.071,.006],
    [-.076,.072,.073,.004],[-.051,.068,.071,.002],[-.029,.069,.071,.001],
    [-.009,.065,.068],[.009,.064,.067]],leather,.95,'y',42,8,(y,t)=>
     .69*wrinkle(-y,t)*T.MathUtils.smoothstep(y,-.20,-.12));
   ring(panelBack,9,.00155,binding,.0004);
   ring(panelBack,8.76,.00064,worn,.0005);
   cord(seq(73,j=>panelBack(j/8,PI/2-s*.57,.001)),.00165,binding);
  }
  K.part('glove'+i);
  // In the grip frame +Z points back toward the rider. The fingers curl
  // around a 35.6 mm grip. Each digit is posed below.
  const palm=panel([[-.017,.034,.009,.029],[-.006,.043,.013,.032],[.022,.049,.024,.026],
   [.038,.048,.031,.019],[.056,.042,.032,.015],[.073,.038,.032,.012],
   [.096,.042,.034,.012],[.115,.049,.042,.01]],leather,.77,'z',fine?48:26,fine?7:3,fine?(z,a)=>{
    const t=sin(a),u=cos(a);
    const weight=max(0,t)*T.MathUtils.smoothstep(z,.001,.018)*(1-T.MathUtils.smoothstep(z,.044,.068));
    return weight*(.00085*cos(z*492+u*4)+.00145*cos(u*14+sin(z*62)));
   }:null);
  for(let j=0;j<4;j++){
   const x=s*(j-1.5)*.022;
   egg([x,.043,.002],[.0099,.006,.014],binding,14,7);
   egg([x,.047,.002],[.008,.003,.012],fine?[0x323436,.10,.37]:oxide,fine?24:12,fine?10:6);
   cord([[x,.047,.017],[x,.05,.032],[x*.78,.046,.05],[x*.68,.044,.058]],.0013,worn);
  }
  const thumb=[[-s*.019,.004,.065],[-s*.039,.003,.045],[-s*.047,-.009,.021],[-s*.044,-.024,.008],[-s*.035,-.032,-.008]];
  cord(seq(17,k=>wipe(thumb,4*k/16)),.014,leather,10);egg(thumb.at(-1),[.014,.014,.014],leather,10,5);
  const strap=panel([[.062,.04,.031,.012],[.067,.046,.036,.013],
   [.085,.046,.037,.014],[.094,.046,.038,.014],[.1,.041,.035,.014]],binding,.8,'z',26);
  ring(strap,1.24,.0014,worn);ring(strap,2.92,.001,worn);
  box([0,.051,.079],[.067,.005,.023],worn,.002);
  stem([s*.024,.053,.079],[s*.024,.056,.079],.006,metal,12);
  box([-.01*s,.054,.08],[.03,.001,.003],vinyl,.00035);
  if(fine){
   for(const side of [-1,1]){
    const edge=PI/2+.72*side;
    cord(seq(21,j=>palm(1.22+j*.157,edge,.00055)),.00108,binding,8);
    for(let k=0;k<10;k++){
     const t=1.3+k*.302,a=edge-.047*side;
     stem(palm(t,a,.00078),palm(t+.17,a,.00078),.00041,worn,5);
    }
   }
   for(let k=0;k<13;k++)for(const z of [.07,.088]){
    const x=-.03+k*.0048;
    stem([x,.0536,z],[x+.0032,.0536,z],.00038,buff,5);
   }
   for(let k=0;k<3;k++){
    const x=s*(k-1)*.022;
    cord([[x,.039,-.003],[x,.046,.016],[x*.85,.046,.031]],.0012,binding);
   }
  }
 }
 for(const [i,s] of [[0,-1],[1,1]]){
  K.part('thigh'+i);
  const thigh=panel([[-.083,.033,.043],[-.048,.076,.084],[.006,.095,.101],[.082,.097,.102],
   [.142,.094,.097],[.22,.086,.094],[.29,.078,.081],[.337,.075,.073],[.37,.073,.076],
   [.386,.076,.075],[.421,.067,.071],[.452,.062,.066],[.481,.047,.05],[.498,.013,.016]],jeans,.93,'y',26,3,ripple);
  for(const off of [.019,-.019])cord(seq(39,j=>thigh(2+.25*j,(s<0?PI:0)+off,.0016)),.0016,off>0?wash:seam);
  for(let j=0;j<3;j++)cord(seq(12,k=>thigh(7+.58*j+k*.059,(s<0?PI:0)-.58+.15*k,.0015)),.002,seam);
  K.part('shin'+i);
  const leg=panel([[-.071,.015,.021],[-.061,.047,.046],[-.036,.06,.058],[0,.067,.073],
   [.061,.064,.071],[.092,.061,.067],[.144,.063,.069],[.196,.062,.067],
   [.22,.057,.064],[.252,.058,.061],[.278,.054,.056],[.303,.049,.052],[.331,.044,.044]],jeans,.94,'y',24,3,ripple);
  band(leg,9.59,10.61,seam,.0016);
  for(const off of [.02,-.02])cord(seq(42,j=>leg(2+.224*j,(s<0?PI:0)+off,.0018)),.0015,off>0?wash:seam);
  for(let j=0;j<4;j++)cord(seq(16,k=>leg(7.15+.69*j+.16*sin(k*.39),(s<0?PI:0)-.82+.102*k,.0018)),.0021,jeans);
  const padded=panel([[.245,.054,.062],[.249,.068,.073],[.263,.067,.074],[.269,.063,.066],[.308,.061,.067],
   [.346,.058,.065],[.398,.055,.064],[.444,.056,.058]],worn,.83);
  band(padded,1,2.79,binding,.002);ring(padded,2.81,.002,buff);
  for(let j=0;j<5;j++)cord(seq(14,k=>padded(3.11+.4*j,PI/2-.94+.145*k,.002)),.0024,leather);
  K.part('boot'+i);
  // Ankle is the origin. The sole bridges the peg 54 mm ahead of
  // the ankle. Upturned toe clears both gear selector and brake pedal.
  const tread=[[-.214,.019,.006,-.04],[-.205,.045,.009,-.045],
   [-.177,.054,.01,-.048],[-.122,.056,.009,-.054],[-.091,.053,.01,-.065],
   [-.055,.047,.01,-.077],[-.007,.046,.01,-.078],[.039,.046,.011,-.078],
   [.061,.039,.009,-.076],[.068,.022,.007,-.073]];
  const sole=panel(tread,rubber,.67,'z',24,3);
  cord(seq(33,j=>sole(j*9/32,s>0?.52:PI-.52,.001)),.002,buff);
  const shoe=panel([[-.211,.018,.016,-.032],[-.199,.044,.026,-.026],
   [-.176,.054,.032,-.021],[-.117,.054,.034,-.026],[-.08,.051,.045,-.025],
   [-.046,.052,.068,-.005],[0,.054,.081,.009],[.049,.049,.071,.005],
   [.066,.034,.057,-.003],[.068,.02,.046,0]],worn,.72,'z',28,3);
  ring(shoe,2.85,.002,leather);
  for(let j=0;j<4;j++){
   const z=-.102+.017*j,y=.018+.0154*j;
   cord([[-.041,y-.009,z],[.001,y+.002,z-.004],[.036,y-.002,z-.004]],.0027,leather);
   for(const k of [-1,1])egg([k*.037,y-.004,z],[.004,.004,.004],oxide,8,5);
  }
  egg([s*.052,.009,.004],[.006,.032,.032],leather,16,8);
 }
}
// One PBR batch per rigid segment. Material response includes the fabric's
// fine surface grain in object space, so it stays fixed while the rider moves.
function clothing(){
 const detail=trialDetail();
 const material=detail?new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,sheen:1,sheenColor:0x95918b,sheenRoughness:.56}):
  new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
 material.userData.helmetDetail={value:0};
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 coat; varying vec2 fabric; varying vec3 posLocal;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>', '#include <begin_vertex>\n fabric=coat.xy; posLocal=position;');
  shader.fragmentShader='varying vec2 fabric; varying vec3 posLocal;\n'+shader.fragmentShader
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=fabric.x;')
   .replace('#include <roughnessmap_fragment>',`
    vec3 dots=fract(floor(posLocal*1280.)*vec3(.137,.147,.184));
    dots+=dot(dots,dots.zxy+17.);
    float fleck=fract((dots.x+dots.y)*dots.z)-.5;
    float weave=sin(4200.*(posLocal.x-posLocal.z))*sin(4900.*posLocal.y);
    float grain=(fleck+.37*weave)*smoothstep(.26,.78,fabric.y)*(1.-smoothstep(.45,1.6,length(vViewPosition)));
    ${detail?'grain*=.54*(1.-smoothstep(.00022,.00085,length(fwidth(posLocal))));':''}
    diffuseColor.rgb*=1.+.24*grain;
    float roughnessFactor=clamp(fabric.y+.06*grain,.079,.984);`);
  if(detail)closeup(shader,material.userData.helmetDetail,true);
 };
 return material;
}
function assemble(nodes={}){
 const material=nodes.seat?.material||clothing();
 const parts=K.collect(()=>gear(female)).parts;
 for(const [id,{p,n,rgb,f,idx}] of Object.entries(parts)){
  if(!p.length)continue;
  // Third finish byte distinguishes burnished glove hide from jacket leather.
  if(trialDetail()&&id.startsWith('glove'))for(let i=2;i<f.length;i+=3)f[i]=255;
  const g=new T.BufferGeometry();
  for(const [name,data] of [['position',p],['normal',n],['color',rgb]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
  g.setAttribute('coat',new T.Uint8BufferAttribute(f,3,true));g.setIndex(idx);
  if(nodes[id]){
   const old=nodes[id].geometry;
   nodes[id].geometry=g;
   if(id.startsWith('elbow'))g.setDrawRange(0,0);
   old.dispose();
   continue;
  }
  const mesh=new T.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;
  mesh.name='Rider / '+id;
  nodes[id]=mesh;
 }
 return nodes;
}

// Analytic two-link inverse kinematics in the bike frame. A pole vector
// selects the outward bend without modifying the attachment points.
const axis=new V(),pole=new V(),Xhat=new V(),Zhat=new V(),basis=new T.Matrix4();
function aim(mesh,a,b,len){
 axis.subVectors(b,a);
 mesh.scale.y=axis.length()/len;axis.normalize();
 Xhat.copy(X).addScaledVector(axis,-axis.x).normalize();
 Zhat.crossVectors(Xhat,axis);
 mesh.position.copy(a);
 mesh.quaternion.setFromRotationMatrix(basis.makeBasis(Xhat,axis,Zhat));
}
function solve(upper,lower,a,b,j,len,length){
 axis.subVectors(b,a);
 const reach=axis.length(),d=(reach*reach+len*len-length*length)/(2*reach);
 axis.normalize();pole.addScaledVector(axis,-axis.dot(pole)).normalize();
 j.copy(a).addScaledVector(axis,d).addScaledVector(pole,sqrt(max(0,len*len-d*d)));
 aim(upper,a,j,len);aim(lower,j,b,length);
}
// Additional pitch relative to the jacket's built-in 17 degree forward slope.
// Reach and boot orientation are measured from the individual ride triangle.
// The same rider and bone lengths are used on every motorcycle.
const posture={
 x350:     {pitch:-.094,shift:.032, foot:.006,elbow:.55,knee:.33,turn:.34,stop:.344,speedTuck:.048},
 cb200x:   {pitch:.044, shift:.009, foot:-.038,elbow:.56,knee:.315,turn:.26,stop:.294,speedTuck:.071},
 mt800:    {pitch:.009, shift:.014, foot:-.036,elbow:.61,knee:.373,turn:.31,stop:.292,speedTuck:.062},
 gogoro:   {pitch:-.059,shift:.029, foot:.015,elbow:.49,knee:.236,turn:.37,stop:.308,speedTuck:.037},
 cb350:    {pitch:.024, shift:.035, foot:.00, elbow:.51, knee:.329, turn:.22, stop:.315, speedTuck:.059},
 meteor350:{pitch:-.17, shift:.013, foot:.075,elbow:.56, knee:.307, turn:.57, stop:.306, speedTuck:.046},
 r18:      {pitch:-.086,shift:.004,foot:.015,elbow:.55,knee:.347,turn:.42,stop:.335,speedTuck:.043},
 super650: {pitch:-.206,shift:.008, foot:.126,elbow:.54, knee:.326, turn:.64, stop:.337, speedTuck:.049},
 benelli:  {pitch:-.097,shift:.024, foot:.022,elbow:.49, knee:.325, turn:.40, stop:.309, speedTuck:.054}
};
// Each hand follows the same contact sequence: leave the rubber, extend,
// hook the lever, pull, then let its spring return it before closing the fist.
// The clutch uses real shift events from the gearbox, including muted audio.
function handControls(id){
 const scooter=id==='gogoro'||id==='x350',smooth=T.MathUtils.smoothstep;
 const hands=[0,1].map(()=>({reach:0,pull:0,gas:0,roll:0}));
 const lift=(a,b,delta)=>a+max(-delta,min(delta,b-a));
 let previous=null,phase=1,still=1,launch=0,backing=false;
 function update(dt,speed,gear,input){
  const h=min(.12,max(0,dt)),v=abs(speed);
  if(!h){
   previous=null;phase=1;still=1;launch=0;backing=false;
   for(const p of hands)p.reach=p.pull=p.gas=p.roll=0;
   return;
  }
  // S held beyond a stop walks the machine back. Don't pose the front
  // brake fully on while walking it, or spin up the engine to arrest it.
  const gas=max(0,min(1,+input.gas||0));
  if(speed<-.07)backing=true;
  else if(speed>=-.005)backing=false;
  const brake=input.hand?1:backing?gas:min(1,max(0,+input.brake||0));
  if(previous!==null&&gear!==previous&&v>.7)phase=0;
  previous=gear;
  still=v<.1&&!brake&&gas<.02?still+h:0;
  if(gas>.02&&speed>=0&&speed<.75)launch=.16;
  else launch=max(0,launch-h);
  // Pull through the friction zone at walking pace. At a neutral standstill
  // release the clutch again. The left scooter lever is its rear brake.
  const slip=still>.45?0:1-smooth(v,.72,brake>0?3.4:3.9);
  const shift=1-smooth(phase,.13,.218);
  const clutch=scooter?0:max(slip,shift,launch>0?1:0);
  const demand=[scooter?(input.hand?1:.74*brake):clutch,brake];
  for(let i=0;i<2;i++){
   const hand=hands[i],target=demand[i];
   // Substep the moving contacts so even a 10 Hz frame cannot skip
   // directly from closed fingers to a pulled lever.
   let remain=h;
   while(remain>1e-6){
    const step=min(remain,.008);remain-=step;
    if(target>.012)hand.reach=min(1,hand.reach+step*15.7);
    else if(hand.pull<=.001)hand.reach=max(0,hand.reach-step*10.4);
    hand.pull=lift(hand.pull,hand.reach>=1?target:0,step*(target>hand.pull?15.6:10.9));
   }
   const reach=smooth(hand.reach,0,1),pull=smooth(hand.pull,0,1);
   if(i===1){
    const twist=brake>.01||backing?0:gas*(1-.78*shift*(scooter?0:1))*(1-reach);
    const dest=(scooter?.435:.53)*twist;
    hand.gas+=(dest-hand.gas)*(1-exp(-h*(dest>hand.gas?14:brake>.01?54:27)));
    if(abs(dest-hand.gas)<.0001)hand.gas=dest;
   }
   hand.roll=hand.gas-reach*(.265-.15*pull);
  }
  phase+=h;
 }
 return {hands,update};
}

// Tangent-frame glove skin. One moving indexed mesh per hand, fixed knuckle
// anchors, tapered pads and circumferential flex ribs at PIP and DIP joints.
// The swept lever is intersected in this glove's frame at each finger plane.
function leverFingers(glove,lever,side,rest,id){
 const {pivot,path,radius}=lever;
 const fine=trialDetail(),count=fine?16:10,res=fine?4:3,steps=6*res,rows=steps+4;
 const meshData=new T.BufferGeometry(),vertices=4*rows*count;
 const pos=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
 const norm=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
 const coat=new T.Uint8BufferAttribute(new Uint8Array(vertices*3),3,true);
 const color=new T.Float32BufferAttribute(new Float32Array(vertices*3),3);
 const index=[],curve=path.map(()=>new V()),angles=seq(count,j=>[cos(j*TAU/count),sin(j*TAU/count)]);
 const inverse=rest.clone().invert(),home=glove.position.clone();
 // With a long-reach lever the palm slides slightly over the top of
 // the grip as the fingers uncurl. Thumb stays wrapped underneath.
 const over=id==='mt800'||id==='cb350'?.012:id==='meteor350'?.005:0;
 const palmSlide=new V(0,-.25*over,-over).applyQuaternion(rest);
 const ridge=t=>max(0,1-abs(t-2.75)*3.8,1-abs(t-3.25)*3.8,1-abs(t-4.75)*3.8);
 const black=new T.Color(leather[0]),sewn=new T.Color(worn[0]),pad=new T.Color(0x373235);
 for(let j=0;j<4;j++)for(let k=0;k<rows;k++){
  const a=(j*rows+k)*count,t=k/res;
  for(let l=0;l<count;l++){
   const u=a+l,v=a+(l+1)%count,c=angles[l][0],s=angles[l][1];
   const raised=s>.25&&ridge(t)>.24;
   const tone=raised||fine&&abs(c)>.99&&t<5.9?sewn:s>.52&&t>1.7&&t<3.2?pad:black;
   color.setXYZ(u,tone.r,tone.g,tone.b);
   coat.setXYZ(u,.026,raised?.45:.55,1);
   if(k<rows-1)index.push(u,u+count,v,v,u+count,v+count);
  }
 }
 meshData.setAttribute('position',pos);meshData.setAttribute('normal',norm);
 meshData.setAttribute('color',color);meshData.setAttribute('coat',coat);meshData.setIndex(index);
 meshData.boundingSphere=new T.Sphere(new V(0,0,-.034),.118);
 const skin=new T.Mesh(meshData,glove.material);
 skin.castShadow=skin.receiveShadow=true;skin.name='Rider / '+(side<0?'left':'right')+' finger joints';glove.add(skin);
 // Stop before the ball end touches the rubber on each bar. The handguard
 // on the CB200X and the short lever on the 800MT allow different arcs.
 const arc={x350:.225,cb200x:.143,mt800:.25,cb350:.298,meteor350:.193,
            r18:.192,super650:.192,benelli:.189,gogoro:.283}[id];
 const mix=T.MathUtils.lerp,S=T.MathUtils.smoothstep;
 const centers=seq(steps+1,()=>[0,0]);
 const end=new V(),radiusOf=[.0106,.01085,.0105,.00955];
 let prevReach=-1,prevPull=-1,prevRoll=0;
 function move(reach,pull,roll){
  if(reach===prevReach&&pull===prevPull&&(!reach||abs(roll-prevRoll)<.00001))return;
  prevReach=reach;prevPull=pull;prevRoll=roll;
  const load=S(pull,0,1);
  glove.position.copy(home).addScaledVector(palmSlide,S(reach,.26,.81)*(1-.5*load));
  pivot.rotation.y=-side*arc*load;
  inverse.copy(glove.quaternion).invert();
  for(let j=0;j<path.length;j++){
   curve[j].copy(path[j]).applyQuaternion(pivot.quaternion).add(pivot.position)
    .sub(glove.position).applyQuaternion(inverse);
  }
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.022,r=radiusOf[j],short=j===3;
   // Bring the outer fingers in slightly over shorter levers.
   const endX=side*curve.at(-1).x;
   const x1=x-min(.012,max(0,.031-endX))*(j+1)/4;
   let m=curve.length-1;
   while(m>1&&curve[m-1].x*side>x1)m--;
   const a=curve[m-1],b=curve[m];
   end.lerpVectors(a,b,max(0,min(1,(x1-side*a.x)/(side*(b.x-a.x)))));
   const reachJ=S(reach,j*.034,.90+j*.032);
   const slide=S(reachJ,0,.36),extend=S(reachJ,.34,.76),wrap=S(reachJ,.72,1);
   const y=end.y,z=end.z,gap=r+radius+.00035;
   const lift=4*extend*(1-extend),overY=max(.015,y+gap+.002);
   const tipY=short?-.002:-.006-.005*load;
   // Grip contact, knuckle opening, clearance over the blade, hooked pad.
   // Y is dorsal and -Z points away from the rider in this moving frame.
   const along=(closed,slideOut,above,seated)=>[
    mix(mix(mix(closed[0],slideOut[0],slide),above[0],extend),seated[0],wrap),
    mix(mix(mix(closed[1],slideOut[1],slide),above[1],extend),seated[1],wrap)
   ];
   const knots=[
    [.031,.014],[.034,-.006],
    along([.022,-.021],[.032,-.024],[.036,-.029],[.034+.005*load,max(-.033,z*.48)]),
    along([.005,-.030],[.024,-.036],[.033,z*.69],[max(.022,y+gap+.008),z*.76]),
    along([-.013,-.027],[.011,-.040],[overY+.012,z],[y+gap,z-.001]),
    along([-.024,-.016],[-.005,-.040],[overY+.006,z-.010],[y+gap*.7,z-gap*.78]),
    along([-.029,short?-.007:.002],[short?-.014:-.021,-.032],[overY,z-.016],[y+tipY,z-gap])
   ];
   knots[4][0]+=.005*lift;knots[5][0]+=.012*lift;knots[6][0]+=.022*lift;
   for(let k=0;k<=steps;k++){
    const p=wipe(knots,k/res);
    centers[k][0]=p[0];centers[k][1]=p[1];
   }
   for(let k=0;k<rows;k++){
    const u=min(k,steps),a=centers[max(0,u-1)],b=centers[min(steps,u+1)];
    const dy=b[0]-a[0],dz=b[1]-a[1],inv=1/max(1.e-6,Math.hypot(dy,dz));
    const ty=dy*inv,tz=dz*inv,alpha=(k-u)*PI/6,A=cos(alpha),B=sin(alpha),t=u/res;
    const R=r*(1.035-.15*S(t,3.5,6));
    const yy=centers[u][0]+R*B*ty,zz=centers[u][1]+R*B*tz;
    const xx=side*mix(x,x1,S(t,1,5)*extend),off=(j*rows+k)*count;
    for(let l=0;l<count;l++){
     const [c,s]=angles[l],raised=.00115*ridge(t)*max(0,s);
     const width=A*(R+raised),height=s*width;
     pos.setXYZ(off+l,xx+c*width,yy-tz*height,zz+ty*height);
     norm.setXYZ(off+l,c*A,ty*B-tz*s*A,tz*B+ty*s*A);
    }
   }
  }
  pos.needsUpdate=norm.needsUpdate=true;
 }
 return {move,skin,arc};
}

export function rider(parent,bike){
 const suit=assemble();let tailored=female,breath=0;
 const body=new T.Group(),back=new T.Group(),hands=new T.Group();
 const id=bike.id||'cb350',fit=posture[id];
 body.name=id+' rider';back.name='Seated posture';hands.name=id+' gloves';
 parent.add(body);body.add(back);bike.fork.add(hands);
 body.add(suit.seat);back.add(suit.jacket);
 const [,seatY,seatZ]=bike.data.seat;
 const rest=new V(0,.904,.357),hip=new V(0,seatZ+.104,-seatY+fit.shift);
 suit.seat.position.subVectors(hip,rest);
 const eye=new V(0,1.594,.188),head=new V();
 const tilt=new T.Quaternion(),turn=new T.Quaternion(),work=new T.Euler();
 body.add(suit.helmet);
 const [gx,gz,gy]=bike.data.grip,[fx,fz,fy]=bike.data.peg;
 const axisPoint=new V(...K.coords(bike.data.axis));
 const forkAxis=new V(0,cos(bike.data.rake),sin(bike.data.rake));
 const limbs=[-1,1].map((side,i)=>{
  const arm=suit['arm'+i],sleeve=suit['sleeve'+i],glove=suit['glove'+i];
  const thigh=suit['thigh'+i],shin=suit['shin'+i],boot=suit['boot'+i];
  body.add(arm,sleeve,thigh,shin,boot);hands.add(glove);
  // Axis of the knurled, swept handlebars in the Honda geometry.
  const [ax,ay,az]=bike.data.gripAxis||[.962,-.273,-.012];
  const gripX=new V(ax,az*side,-ay*side).normalize();
  const gripZ=new V().crossVectors(gripX,Y).normalize(),gripY=new V().crossVectors(gripZ,gripX);
  const gripFrame=new T.Quaternion().setFromRotationMatrix(basis.makeBasis(gripX,gripY,gripZ));
  glove.position.set(side*gx,gy,-gz);
  const shoulder=new V(side*.189,1.342,.225),joint=new V(.118*side,hip.y,hip.z-.002);
  // Rotate around the instep on the rubber peg. Forward controls point the toes up.
  const bootPeg=new V(side*(fx+.022),fy+.020+.089*cos(fit.foot)-.054*sin(fit.foot),
                     -fz+.054*cos(fit.foot)+.089*sin(fit.foot));
  const bootStop=new V(side*fit.stop,.089,hip.z+.005);
  const anchor=new V(),wrist=new V(),elbow=new V(),knee=new V();
  const fingers=leverFingers(glove,bike.levers[i],side,gripFrame,id);
  const full=(command,down,stabilize,first)=>{
   // +X is to the rider's right. Rolling the top of the grip
   // toward the rider (+Z) opens the throttle and lowers the wrist.
   const roll=command.roll;
   glove.quaternion.copy(gripFrame);glove.rotateX(roll);
   if(side>0)bike.twist.quaternion.setFromAxisAngle(gripX,command.gas);
   fingers.move(command.reach,command.pull,roll);
   wrist.set(0,.013,.091).applyQuaternion(glove.quaternion).add(glove.position);
   wrist.sub(axisPoint).applyQuaternion(turn).add(axisPoint);
   shoulder.set(side*(female?.163:.185),female?1.298:1.337,female?.236:.228);
   joint.x=side*(female?.107:.118);
   arm.scale.x=arm.scale.z=female?.84:.955;
   sleeve.scale.x=sleeve.scale.z=female&&!first?.93:1;
   thigh.scale.x=thigh.scale.z=female?.92:1;
   shin.scale.x=shin.scale.z=female?.9:1;
   anchor.copy(shoulder).sub(rest).applyQuaternion(tilt).add(hip);
   // Let the shoulder blade follow the outside arm at parking-lot lock.
   const span=anchor.distanceTo(wrist);
   if(span>.569)anchor.lerp(wrist,(span-.569)/span);
   pole.set(side*fit.elbow,-1,.48);
   solve(arm,sleeve,anchor,wrist,elbow,.314,.269);
   const t=side<0?down:0;
   // First lift the foot outboard, then plant it clear of the fixed peg.
   const shift=T.MathUtils.smoothstep(t,0,.48),drop=T.MathUtils.smoothstep(t,.36,1);
   boot.position.copy(bootPeg).lerp(bootStop,drop);
   boot.position.x=T.MathUtils.lerp(bootPeg.x,bootStop.x,shift)+side*.014*sin(PI*drop);
   boot.position.y+=.018*sin(PI*t);
   boot.rotation.set(fit.foot*(1-drop)+.006*t,-side*(.028+.185*t),stabilize*t,'YXZ');
   pole.set(side*(fit.knee+.035*t),-.04,-1);
   solve(thigh,shin,joint,boot.position,knee,.443,.427);
  };
  return {full,fingers,anchor,wrist,elbow,joint,knee,arm,sleeve,boot,glove,shin,thigh};
 });
 let down=1;
 const action=handControls(id);
 const system={limbs,suit,body,hands,head,hip,action};
 const reflectRig=trialDetail(),gripPoint=new V();
 // The wide helmet lens is set back to include the instruments. Only this
 // camera sees a continuous sleeve instead of the near shoulder protector.
 // Keep the physical pose for shadows, mirrors and the tank reflection.
 let eyeCamera=null;
 if(reflectRig)for(const part of [suit.jacket,suit.helmet]){
  
  part.onBeforeRender=(_renderer,_scene,camera)=>{
   if(camera===eyeCamera)part.geometry.setDrawRange(0,0);
  };
  part.onAfterRender=()=>part.geometry.setDrawRange(0,part.geometry.index.count);
 }
 if(reflectRig)for(const [i,{arm,sleeve}] of limbs.entries()){
  const elbow=suit['elbow'+i];
  sleeve.add(elbow);elbow.castShadow=false;
  for(const part of [arm,elbow]){
   const geometry=part.geometry,normal=part===arm?geometry.index.count:0;
   geometry.setDrawRange(0,normal);
   part.onBeforeRender=(_renderer,_scene,cam)=>{
    if(cam===eyeCamera)part.geometry.setDrawRange(0,part===arm?0:part.geometry.index.count);
   };
   part.onAfterRender=()=>part.geometry.setDrawRange(0,part===arm?part.geometry.index.count:0);
  }
 }
 function update({view=0,riderCamera=null,speed=0,steer=0,dt=0,input={},gear=1}={}){
  const first=view===1;
  if(tailored!==female){assemble(suit);tailored=female}
  breath=dt>0?breath+dt:0;
  eye.set(0,female?1.553:1.594,female?.195:.188);
  suit.helmet.scale.setScalar(female?.963:1);
  eyeCamera=first?riderCamera:null;
  suit.sleeve0.material.userData.helmetDetail.value=+(first||!!(riderLight.rideGloss.value&&riderLight.hideArm.value));
  body.visible=hands.visible=view!==2;
  back.visible=suit.helmet.visible=!first||reflectRig;
  suit.arm0.visible=suit.arm1.visible=!first||reflectRig;
  const rate=abs(speed),lean=parent.rotation.z;
  const desired=input.fallen?0:1-T.MathUtils.smoothstep(rate,.07,1.18);
  const k=dt>0?1-exp(-23*dt):1;
  down+=k*(desired-down);action.update(dt,speed,gear,input);
  const tuck=fit.pitch+fit.speedTuck*T.MathUtils.smoothstep(rate,5,26)+.018*(+input.brake||0)+(first?0:.004*sin(breath*1.53));
  tilt.setFromEuler(work.set(-tuck,-fit.turn*steer,lean*.057,'YXZ'));
  back.quaternion.copy(tilt);
  back.position.copy(rest).applyQuaternion(tilt).multiplyScalar(-1).add(hip);
  head.copy(eye).sub(rest).applyQuaternion(tilt).add(hip);
  suit.helmet.position.copy(head);
  suit.helmet.rotation.set(-.047-Math.max(0,tuck)*.54,-.49*steer+lean*.18,-lean*.46,'YXZ');
  turn.setFromAxisAngle(forkAxis,-steer);
  for(let i=0;i<2;i++)limbs[i].full(action.hands[i],down,-lean,first);
  if(first&&reflectRig){
   head.toArray(rideRig,0);
   limbs.forEach(({anchor,elbow,wrist,glove},i)=>{
    anchor.toArray(rideRig,3+3*i);elbow.toArray(rideRig,9+3*i);wrist.toArray(rideRig,15+3*i);
    gripPoint.copy(glove.position).sub(axisPoint).applyQuaternion(turn).add(axisPoint).toArray(rideRig,21+3*i);
   });
   gripPoint.set(0,gy-.066,-gz-.144).sub(axisPoint).applyQuaternion(turn).add(axisPoint).toArray(rideRig,27);
  }
 }
 system.update=update;
 update();
 return system;
}
