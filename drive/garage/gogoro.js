import {handLever,grid,revolve,band,pipe,seq,plus,bolt,axis,X,Y,Z,curve,bright,silver,graphite,gasket,ink,signed} from './forms.js';
import {bead,compact} from './touring26.js';
// Gogoro 2 Plus. Same fork, tyre animation, rider IK and metal finish as
// the classic motorcycles. +Y forward, Z vertical in the geometry kit.
import * as T from '../vendor/three.module.min.js';
import {part,mesh,box,ell,torus,tube,rod,text} from './kit.js';
import {motorcycleFrame} from './honda.js';
import {rider} from '../ride/rider.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
const {PI,cos,sin,abs,sign}=Math;
const paint=[0x12a89e,.42,.235],rim=[0x636869,.68,.28],trim=[0x303535,.31,.39],cream=[0xeaeade,.26,.21],black='black',rubber='rubber';
const unit=t=>sign(t)*abs(t)**.68;
// Loft a series of softly squared horizontal sections.
function loft(rows,m,wheelWell=false){
 const pts=[],faces=[],n=compact()?32:52;
 rows=curve(rows,compact()?2:3);
 rows.forEach(([h,x,y,l],j)=>{
  for(let i=0;i<n;i++){
   const a=i*2*PI/n,A=n*j+i,B=n*j+(i+1)%n;
   const w=x*unit(cos(a)),d=y+l*unit(sin(a));
   // Keep the centre of the leg shield clear of the tyre and its curved guard.
   const recess=Math.sqrt(Math.max(0,.314**2-(h-.2424)**2));
   const c=Math.min(1,Math.max(0,(abs(w)-.093)/.082));
   pts.push([w,wheelWell?Math.min(d,.653-recess+.23*c*c*(3-2*c)):d,h]);
   if(j)faces.push([A-n,B-n,B,A]);
  }
 });
 faces.push(Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>pts.length-n+i));
 mesh(pts,faces,m,true);
}

// The panel is attached to the fork. Build the pod in the same x/y plane
// as the illuminated face, positive z towards the rider. The kit expects
// [right,forward,up] while the face is placed in Three's [right,up,back].
const meterTilt=.89,meterForward=.182,meterHeight=1.091;
function meterPod(){
 const C=cos(meterTilt),S=sin(meterTilt);
 const at=(x,y,z)=>[x,meterForward+S*y-C*z,meterHeight+C*y+S*z];
 // Follow the 512 x 224 display's roundRect including its 5 px half-stroke.
 // Roll the injection-moulded rim behind the glass, then taper it down
 // into the original handlebar pod. No separate draw calls or glass copies.
 const steps=18;
 function ring(radius,depth){
  const pts=[];
  for(let half=0;half<2;half++)for(let j=0;j<=steps;j++){
   const a=PI*(half-.5+j/steps);
   pts.push(at((half?-.0554:.0554)+radius*cos(a),radius*sin(a),depth));
  }
  return pts;
 }
 const shell=[0x272e30,.19,.43],anodized=[0x707a7b,.79,.223],seal=[0x101414,.04,.59];
 const profiles=[
  [.0357,-.052,shell],[.0481,-.029,shell],[.0508,-.016,shell],
  [.0504,-.006,shell],[.0484,-.001,shell],[.0466,.0009,anodized],
  [.0448,.0013,anodized],[.0434,.0009,seal],[.0423,-.0011,seal]
 ];
 let prev=ring(...profiles[0]);
 const n=prev.length;
 mesh(prev,[prev.map((_,i)=>n-1-i)],shell);
 for(const [r,z,m] of profiles.slice(1)){
  const next=ring(r,z);
  mesh([...prev,...next],prev.map((_,i)=>{
   const j=(i+1)%n;return [i,j,n+j,n+i];
  }),m,true);
  prev=next;
 }
 mesh(prev,[prev.map((_,i)=>i)],seal);
}

// Injection-moulded lamp bezels. The return of each extrusion follows its
// rounded face around to meet the fairing, including the shoulder indicators.
function lights(){
 const surround=[0x11191a,.43,.129],reflector=[0x939e9c,.74,.187];
 const pill=(y,z,w,h,depth,m,dir)=>{
  const at=(a,d)=>[w*signed(cos(a),.62),y+d*dir,z+h*signed(sin(a),.94)];
  const n=compact()?28:48;
  grid(n,1,(u,v)=>at(u*2*PI,-depth*(1-v)),m,dir<0);
  grid(n,compact()?2:4,(u,v)=>{const p=at(u*2*PI,.002*(1-v*v));return [v*p[0],p[1],z+v*(p[2]-z)]},m,dir<0);
  return seq(n,i=>at(i*2*PI/n,.001));
 };
 const a=pill(.600,.828,.171,.071,.098,surround,1);
 tube(a,.003,trim,7,true);
 const h=pill(.605,.829,.148,.048,.012,gasket,1);
 tube(h,.0045,'head',8,true);
 axis([0,.611,.829],Y,.039,.012,reflector,36);
 axis([0,.618,.829],Y,.033,.006,ink,36);
 ell([0,.619,.829],[.029,.011,.029],[0x7da3b4,.43,.09],26,11);
 torus([0,.625,.829],.029,.0023,bright,'y',30,6);
 axis([0,.630,.829],Y,.012,.002,'head',24);
 const halo=pill(-.857,.639,.178,.045,.065,[0x461014,.245,.195],-1);
 tube(halo,.0039,trim,7,true);
 tube(pill(-.862,.639,.151,.032,.011,[0x77121e,.21,.18],-1),.0052,'tail',9,true);
 for(const s of [-1,1]){
  const x=s*.089;
  box([x,.612,.829],[.084,.008,.012],'head',null,.004);
  for(let i=0;i<6;i++)box([s*(.051+.013*i),.612,.811],[.009,.006,.008],reflector,null,.002);
  for(let j=0;j<10;j++)box([s*(.005+.009*j),-.866,.64],[.007,.006,.023],'brake',null,.002);
  for(let j=0;j<5;j++)box([s*(.103+.009*j),-.865,.64],[.006,.005,.015],'amber',null,.002);
  const slot=[s*.18,.533,.745];
  ell(slot,[.024,.028,.067],surround,14,8);
  ell(plus(slot,Y,.014),[.019,.019,.059],reflector,14,8);
  for(let i=-2;i<=2;i++)box([s*.18,.566-abs(i)*.002,.745+i*.017],[.013,.004,.011],'amber',null,.002);
 }
}
function geometry(){
 // 12-inch rims. Sidewall heights are 90 and 77 mm. Axis height and
 // angular displacement are visual data, independent of the handling model.
 const wheelbase=1.306,radii=[.2424,.2294],grip=[.301,.18,1.011],head=[0,.57,.886],tail=[0,-.837,.663];
 for(let i=0;i<2;i++){
  part(i?'rear':'front');
  const y=(i?-.5:.5)*wheelbase,R=radii[i],r=i?.055:.05;
  const l=i?.041:.035,curveR=t=>R-.044*(1-Math.sqrt(Math.max(0,1-t*t)));
  const profile=[[l,.1524],[r*.89,.168],[r*.978,.18],[r,R-.044],
   ...seq(8,j=>[r*cos((j+1)*PI/16),curveR(cos((j+1)*PI/16))])];
  revolve(y,R,[...profile.slice(0,-1).map(([x,h])=>[-x,h]),...profile.slice().reverse()],'tire',64);
  revolve(y,R,[[-l,.16],[-l-.003,.153],[-l,.147],[-.013,.14],[.013,.14],[l,.147],[l+.003,.153],[l,.16]],trim,52);
  bead(y,R,.153,l,.48);
  const disc=(w,r,m,x=0)=>rod([x-w,y,R],[x+w,y,R],r,m,44);
  disc(.042,.061,rim);disc(.088,.025,'steel');
  const p=(x,a,t)=>[x,y+t*cos(a),R+t*sin(a)];
  for(let j=0;j<5;j++)for(const side of [-1,1]){
   const a=j*2*PI/5;
   const pts=[[.048,.038,.017],[.086,.078,.012],[.142,.167,.009],[.142,.284,.01],[.081,.231,.014],[.045,.295,.018]];
   const outline=k=>pts.map(([t,d,w])=>p(k*w,a+side*d,t));
   const all=[...outline(1),...outline(-1)];
   mesh(all,[[0,1,4,5],[1,2,3,4],[6,7,10,11],[7,8,9,10],...seq(6,k=>[k,(k+1)%6,6+(k+1)%6,k+6])],rim);
   for(const k of [-1,1])rod(p(k*.018,a+side*.21,.059),p(k*.009,a+side*.235,.142),.0016,silver,5);
  }
  for(const k of [-1,1]){
   torus([k*r*.97,y,R],.181,.0013,rubber,'x',52,5);
   for(let j=0;j<27;j++){
    const groove=seq(6,n=>{
     const t=.13+n*.136;
     return p(k*r*t,(j+.31*k)*2*PI/27+.115*t-.046*t*t,curveR(t)-.0005);
    });
    tube(groove,.00166,ink,5);
   }
  }
  const side=i?1:-1,x=side*(i?.067:.058),outer=i?.09:.11;
  band(x,y,R,outer-.024,outer,.004,'steel',48);
  band(x,y,R,.024,.046,.006,trim,30);
  for(let j=0;j<6;j++){
   const a=j*PI/3;
   rod(p(x,a,.036),p(x,a+.27,outer-.019),.008,rim,6,.012);
   bolt(p(x+side*.003,a,.036),[side,0,0],.0035);
   for(let t=0;t<5;t++)axis(p(x,a+.21*t,outer-.007-.009*(t%2)),X,.0025,.005,ink,6);
  }
  part(i?'body':'fork');
  const cal=p(x+.009*side,i?.93:2.86,outer-.012);
  box(cal,[.038,.046,.079],trim,[i?.93:2.86,0,0],.009);
  rod(cal,p(.082*side,i?.88:2.11,.042),.009,rim);
  for(const k of [-1,1])bolt(p(k*.09,0,0),[k,0,0],.009);
 }
 part('body');
 box([0,.062,.207],[.376,.511,.154],paint,null,.051);
 box([0,.103,.292],[.354,.417,.036],trim,null,.017);
 for(let i=-6;i<=6;i++)box([.024*i,.143,.313],[.012,.281,.007],rubber,null,.003);
 loft([[.202,.139,-.205,.128],[.288,.197,-.218,.184],[.372,.205,-.237,.2],[.426,.209,-.288,.242],[.497,.212,-.424,.359],[.581,.212,-.438,.397],[.661,.196,-.438,.401],[.706,.18,-.418,.378]],paint);
 const cover=[0x22262a,.035,.567];
 loft([[.67,.183,-.436,.39],[.697,.195,-.416,.395],[.743,.193,-.412,.388],[.766,.17,-.384,.351],[.77,.156,-.349,.301]],cover);
 ell([0,-.599,.75],[.171,.201,.036],cover);
 for(const [w,l,z,m] of [[.193,.397,.69,gasket],[.195,.389,.74,trim]])tube(seq(64,i=>[w*unit(cos(i*PI/32)),-.414+l*unit(sin(i*PI/32)),z]),.0027,m,6,true);
 const handle=[[-.158,-.506,.692],[-.205,-.566,.754],[-.198,-.73,.781],[-.147,-.839,.78],[0,-.878,.775],[.147,-.839,.78],[.198,-.73,.781],[.205,-.566,.754],[.158,-.506,.692]];
 pipe(handle,.0165,trim,12);
 pipe(handle.map(([x,y,z])=>[x,y,z-.014]),.011,black,9);
 lights();
 for(const k of [-1,1]){
  pipe([[k*.094,-.762,.564],[k*.09,-.848,.57],[k*.064,-.91,.555],[k*.063,-.924,.403]],.012,trim);
  bolt([k*.079,-.951,.503],[0,-.971,.238],.005);
 }
 box([0,-.925,.434],[.168,.045,.269],black,[-.24,0,0],.017);
 box([0,-.954,.459],[.232,.014,.128],cream,[-.24,0,0],.005);
 text('EQA-0202',[0,-.963,.457],.037,black,[0,-.971,.238],[0,.238,.971]);
 box([0,-.917,.556],[.105,.047,.024],trim,null,.006);
 box([0,-.927,.543],[.078,.02,.005],'reverse');
 for(const k of [-1,1]){
  rod([k*.102,-.182,.267],[k*.102,-.653,.2294],.032,trim,16);
  rod([k*.102,-.633,.23],[k*.142,-.478,.562],.015,'steel');
  rod([k*.104,-.635,.23],[k*.126,-.549,.417],.026,trim,16);
  bolt([k*.135,-.653,.2294],[k,0,0],.009);
  const sp=seq(83,j=>{
   const u=j/82,a=2*PI*u*10;
   return [k*(.115+.023*u)+.027*cos(a),-.571+.092*u+.024*sin(a),.362+.197*u-.0113*sin(a)];
  });
  tube(sp,.005,black,compact()?5:7);
  for(const end of [0,1])axis([k*(.115+.023*end),-.571+.092*end,.362+.197*end],[k*.11,.42,.901],.033,.013,rim,16);
  box([k*.194,-.164,.369],[.026,.181,.043],rim,null,.012);
  box([k*.174,.119,.276],[.036,.383,.031],black,null,.01);
  pipe([[k*.182,-.203,.275],[k*.179,.227,.255],[k*.171,.301,.33],[k*.189,.346,.485],[k*.21,.378,.63],[k*.177,.406,.889]],.004,trim,6);
  box([k*.192,-.166,.366],[.026,.164,.022],silver,null,.007);
  for(let j=0;j<5;j++)box([k*.209,-.207+.02*j,.369],[.004,.009,.013],gasket);
 }
 rod([-.148,-.237,.288],[.13,-.237,.288],.127,trim,32);
 rod([-.155,-.237,.288],[-.148,-.237,.288],.079,rim,32);
 box([-.108,-.453,.258],[.061,.442,.082],black,[.082,0,0],.025);
 axis([-.103,-.653,.2294],X,.083,.042,trim,28);
 torus([-.124,-.653,.2294],.069,.0022,rim,'x',30,6);
 for(let i=0;i<5;i++)bolt([-.125,-.653+.055*cos(i*PI/2.5),.2294+.055*sin(i*PI/2.5)],[-1,0,0],.004);
 // Leg shield and uninterrupted rounded front fairing.
 loft([[.175,.133,.344,.087],[.284,.184,.357,.141],[.424,.214,.372,.131],[.619,.235,.402,.146],[.781,.228,.42,.171],[.892,.186,.422,.161],[.943,.136,.404,.116]],paint,true);
 loft([[.305,.141,.243,.034],[.49,.16,.264,.031],[.71,.166,.266,.04],[.875,.135,.287,.049],[.969,.077,.338,.074]],trim);
 box([0,.228,.797],[.06,.031,.068],trim,null,.011);
 box([0,.205,.783],[.04,.021,.038],rim,null,.008);
 for(const k of [-1,1])pipe([[k*.165,.261,.536],[k*.141,.257,.689],[k*.132,.274,.854],[k*.072,.312,.935]],.003,graphite);
 part('fork');
 for(const k of [-1,1]){
  rod([k*.08,.653,.2424],[k*.08,.497,.676],.0165,'steel');
  rod([k*.08,.656,.227],[k*.08,.584,.437],.027,trim);
  rod([k*.08,.59,.419],[k*.08,.581,.447],.029,gasket);
  rod([k*.08,.584,.439],[k*.08,.582,.445],.0295,rim);
  rod([k*.08,.527,.588],[0,.525,.598],.024,trim);
 }
 const panels=[],faces=[];
 for(let i=0;i<=30;i++)for(let j=0;j<=10;j++){
  const a=-1.03+i*.071,b=(j/10-.5)*PI*.8,R=.251+.032*cos(b);
  panels.push([.077*sin(b),.653+R*sin(a),.2424+R*cos(a)]);
  const q=panels.length-1;if(i&&j)faces.push([q-12,q-11,q,q-1]);
 }
 mesh(panels,faces,paint,true);
 rod([0,.477,.679],[0,.344,1.006],.034,black);
 ell([0,.305,1.018],[.18,.118,.068],trim);
 ell([0,.248,1.047],[.12,.086,.044],black);
 meterPod();
 for(const k of [-1,1]){
  rod([k*.096,.293,1.022],[k*.255,.194,1.014],.02,trim);
  if(k>0)part('twist');
  rod([k*.239,.198,1.011],[k*.355,.164,1.01],.0185,rubber);
  part('fork');
  box([k*.223,.203,1.011],[.052,.074,.069],trim,null,.018);
  box([k*.223,.164,1.023],[.023,.012,.012],k<0?0xd3dcde:0x30c8ca);
  // Mirror ball joint sits behind the silvering, not in front of it.
  tube([[k*.216,.242,1.041],[k*.246,.263,1.141],[k*.296,.278,1.181],[k*.34,.289,1.219]],.007,'steel');
  rod([k*.346,.264,1.217],[k*.346,.286,1.217],.063,trim,48);
  torus([k*.346,.264,1.217],.0618,.0026,black,'y',48,7);
  ell([k*.346,.287,1.217],[.065,.023,.065],trim);
  const tip=[k*.365,.233,.991];
  handLever(k,[[k*.238,.225,1.012],[k*.283,.254,.997],tip],.006,rim);
  ell(tip,[.009,.009,.009],rim,10,6);part('fork');
 }
 return {head,tail,seat:[0,-.258,.77],peg:[.11,.103,.293],wheelbase,radii,grip,axis:[0,.476,.699],rake:.338,mirror:[.346,.263,1.217,.06]};
}
function dash(fork){
 const el=document.createElement('canvas');el.width=512;el.height=224;
 const c=el.getContext('2d'),tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.015,toneMapped:false});
 const screen=new T.Mesh(new T.PlaneGeometry(.196,.087),m);screen.rotation.x=-meterTilt;screen.position.set(0,meterHeight,-meterForward);screen.receiveShadow=true;fork.add(screen);
 gaugeGlass(screen,{mask:true});
 let prev='';
 return ({speed=0,input={}})=>{
  const v=Math.round(abs(speed)*3.6),key=v+' '+!!input.brake;if(prev===key)return;prev=key;
  c.clearRect(0,0,512,224);c.beginPath();c.roundRect(8,8,496,208,103);c.fillStyle='#07171b';c.fill();
  c.lineWidth=10;c.strokeStyle=input.brake?'#fc8059':'#4bede4';c.stroke();c.textAlign='center';c.fillStyle='#ecffff';
  c.font='bold 135px Arial';c.fillText(String(v).padStart(2,'0'),244,156);
  c.font='bold 24px Arial';c.fillText('km/h',391,151);c.fillStyle='#8affb4';c.fillText('D',100,114);tex.needsUpdate=true;
 };
}
export function makeGogoro(body,M,H,rear){
 const bike=motorcycleFrame(body,rear,'gogoro','Electric scooter',geometry,dash),pilot=rider(body,bike);
 bike.root.traverse(o=>{if(o.isMesh&&o.material?.isMeshStandardMaterial)o.receiveShadow=true;});
 return {bike,pilot,eye:[0,1.495,.372],eyePitch:-.292,front:[0,1.151,-.529],frontPitch:-.109,
  eyeRelief:(aspect,fov)=>Math.max(0,Math.min(.46,.422/(Math.tan(fov*PI/360)*aspect)-.631)),
  update(st){bike.update(st);pilot.update(st)}};
}
