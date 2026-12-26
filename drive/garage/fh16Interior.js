// Globetrotter XL left-hand-drive cabin, modelled from Volvo Trucks' FH
// driver area (12" cluster / 9" accessory screen), FH16 Aero camera system
// and FH 780 interior photos. Interface graphics are original, driven by
// live game state. No copied logos, photos, fonts or dashboard textures.
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
import {nearCabinLight} from './tractorCabLight.js';
import {mobile} from '../mobile.js';
import {screens} from './fh16Cab.js';
const {abs,min,max,sin,cos,PI,round}=Math;
const TAU=2*PI,sides=[-1,1];
function rounded(w,h,d,r,n=2){
  const g=new T.BoxGeometry(w,h,d,2*n+1,2*n+1,2*n+1),p=g.attributes.position,norm=g.attributes.normal;
  const half=[w/2,h/2,d/2];r=min(r,...half)*.999;
  const a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<p.count;i++){
   a.fromBufferAttribute(p,i);
   for(let j=0;j<3;j++){
    const t=a.getComponent(j)/half[j],m=Math.sign(t);
    b.setComponent(j,m*max(0,(abs(t)*(2*n+1)-1)/(2*n)));
    a.setComponent(j,m*(half[j]-r));
   }
   b.normalize();a.addScaledVector(b,r);p.setXYZ(i,a.x,a.y,a.z);norm.setXYZ(i,b.x,b.y,b.z);
  }
  return g;
}
const label=(c,t,x,y,size,colour='#e4eef7',align='center',maxW=1100)=>{
 c.fillStyle=colour;c.font='600 '+size+'px "Segoe UI",sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y,maxW);
};
const circle=(c,x,y,r,a,b,colour,width)=>{
 c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=colour;c.lineWidth=width;c.stroke();
};
function displayData(cluster,side){
 const dial=cluster.image.getContext('2d'),aux=side.image.getContext('2d');
 let last='',lastSide='',km=0,time=0;
 return ({view,speed=0,gear=1,rpm=520,input={},env={},attached=false,dt=0})=>{
  km+=abs(speed)*dt*.001;time+=dt;
  if(view!==1&&last)return;
  const sim=globalThis.game,v=round(abs(speed)*3.6),r=round(rpm/20)*20;
  const mode=speed<-.06?'R':v||input.gas?'A'+gear:'N',n=round((env.hour??10)*60)%1440;
  const hour=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  const alt=round(sim?.car?.y||0);
  const key=[v,r,mode,hour,input.hand,attached,env.lights,km.toFixed(1)].join('/');
  if(last!==key){
   last=key;
   const c=dial,g=c.createLinearGradient(0,0,0,436);
   g.addColorStop(0,'#162533');g.addColorStop(.62,'#070b11');g.addColorStop(1,'#152331');
   c.fillStyle=g;c.fillRect(0,0,1024,436);
   for(const y of [62,374]){c.fillStyle='#64819a';c.fillRect(22,y,980,2)}
   label(c,hour,38,33,30,'#f2f5f8','left');label(c,attached?'6×4    +   TRAILER':'6×4',512,34,23,'#9faeba');
   label(c,mode,964,33,33,'#fff','right');label(c,'TRIP   '+km.toFixed(1)+' km',44,403,24,'#ced8df','left');
   label(c,'I–SHIFT',979,403,20,'#a3bac8','right');
   label(c,v,512,206,150,'#fff');label(c,'km/h',512,314,33,'#dceaf1');
   for(const s of sides){
    const x=512+307*s,y=232;
    circle(c,x,y,128,PI*.79,PI*2.21,'#647783',8);
    circle(c,x,y,129,PI*.79,PI*(.79+min(1,(s>0?r/2400:v/120))*1.42),'#addefc',7);
    if(s>0){circle(c,x,y,114,PI*1.37,PI*1.70,'#6edeba',7);circle(c,x,y,114,PI*1.98,PI*2.21,'#fa7859',7)}
    for(let i=0;i<=24;i++){
     let a=PI*(.79+1.42*i/24),len=i%4?5:13;
     c.beginPath();c.moveTo(x+cos(a)*119,y+sin(a)*119);c.lineTo(x+cos(a)*(119-len),y+sin(a)*(119-len));c.strokeStyle='#d0dfec';c.lineWidth=i%4?2:4;c.stroke();
     if(i%4===0)label(c,s>0?i:i*5,x+cos(a)*89,y+sin(a)*89,19);
    }
    label(c,s>0?r:mode,x,y,48,'#eef7fa');label(c,s>0?'r/min':'AUTO',x,y+40,17,'#b7c8d2');
   }
   if(input.hand)label(c,'(P)',448,405,30,'#ff6443');
   if(env.lights)label(c,'◀ ≋',569,405,26,'#68edb3');
   cluster.needsUpdate=true;
  }
  const sideKey=[hour,attached,alt,km.toFixed(1),mode].join('/');
  if(sideKey!==lastSide||time>.65){
   lastSide=sideKey;time=0;
   const c=aux;c.fillStyle='#111a23';c.fillRect(0,0,784,440);
   c.fillStyle='#273642';c.fillRect(0,0,784,62);c.fillStyle='#202e3d';c.fillRect(0,62,164,378);
   c.fillStyle='#cc8d67';c.fillRect(0,62,5,96);
   label(c,'TRIP COMPUTER',30,32,24,'#fff','left');label(c,hour,755,32,25,'#fff','right');
   ['Drive','Vehicle','Climate','Settings'].forEach((t,i)=>label(c,t,30,112+i*92,22,i?'#adbecd':'#fff','left'));
   label(c,attached?'6×4   /   40 FT':'6×4   /   SOLO',207,113,25,'#a6c0d8','left');
   label(c,km.toFixed(1),207,212,78,'#fff','left');label(c,'km',596,229,31);
   c.fillStyle='#41515e';c.fillRect(207,274,527,2);
   label(c,'ALTITUDE',207,313,18,'#a5b8cd','left');label(c,alt+' m',207,367,33,'#f4f6f7','left');
   label(c,'GEAR',578,313,18,'#a5b8cd','left');label(c,mode,578,367,33,'#f4f6f7','left');
   side.needsUpdate=true;
  }
 };
}
export function tractorInterior(body,M,H){
 const {mat,group,mesh,box,surface,line,cable,pack,canvasMap,ell}=H;
 const cabin=group(body),fixed=group(cabin);
 cabin.name='FH16 • XL / CMS / digital instruments';
 const leather=mat(0x33373d,.035,.58),top=mat(0x262a2e,.04,.53),hide=mat(0x1f2329,.04,.52),
 grey=mat(0x52575c,.1,.45),edge=mat(0x8e969a,.57,.31),warm=mat(0x9a5233,.39,.357),
 shadow=mat(0x08090b,.02,.63),key=mat(0x2a2f37,.13,.397),black=mat(0x111418,.096,.42),
 seam=mat(0x9e9082,.02,.66),knob=mat(0x171c21,.21,.29),silver=mat(0xc0c7ca,.67,.294),
 screenSeal=mat(0x0d1118,.35,.187),linen=mat(0x656362,.052,.71);
 const fillet=(g,m,w,h,d,r,x,y,z,n=1)=>mesh(g,m,rounded(w,h,d,r,n),x,y,z);
 const disc=(g,m,x,y,z,r,d=0.006,n=32)=>{
    const o=mesh(g,m,new T.CylinderGeometry(r,r,d,n),x,y,z);o.rotation.x=PI/2;return o;
 };
 const status=mat(0x7ff5c7,.15,.28);status.emissive.set(0x3fc486);
 const red=mat(0xc64c39,.04,.4);
 // Hand made keycap atlas. Small frequently repeated controls stay in one
 // opaque draw, their legends in one alpha-tested draw.
 const icons=['+','−','◀','▶','OK','⏏','SET','RES','◀◀','▶▶','MODE','⌄','▲','AC','≋','AUTO','P','H','◯','R','M','L','A','D','☼','■','Ⅰ','Ⅱ','Ⅲ','※','↗','↘'];
 const ink=new T.MeshBasicMaterial({map:canvasMap(1024,512,(c,w,h)=>icons.forEach((t,i)=>label(c,t,64+128*(i%8),64+128*(i>>3),54,'#ecf2f5','center',120))),alphaTest:.45,side:T.DoubleSide});
 function mark(g,i,x,y,z,w=.013,h=.013){
  const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setXY(k,(uv.getX(k)+i%8)/8,1-((i>>3)+1-uv.getY(k))/4);
  return mesh(g,ink,geo,x,y,z);
 }
 function button(g,i,x,y,z,w=.025,h=.024){
  fillet(g,key,w,h,.011,.002,x,y,z);
  mark(g,i,x,y,z+.0059,w*.78,h*.82);
 }
 function display(g,w,h,x,y,z,a,b){
  const tex=canvasMap(a,b,()=>{});
  const lcd=mesh(g,new T.MeshBasicMaterial({map:tex}),new T.PlaneGeometry(w,h),x,y,z);
  lcd.castShadow=false;gaugeGlass(lcd,{car:true});return tex;
 }
 function vent(g,x,y,z,w=.097,h=.112){
   fillet(g,edge,w+.006,h+.006,.017,.008,x,y,z);
   fillet(g,shadow,w,h,.014,.005,x,y,z+.004);
   for(let i=0;i<7;i++)box(g,grey,w-.012,.0028,.009,x,y+(i-3)*h*.116,z+.013).rotation.x=-.22;
   fillet(g,black,.029,.009,.011,.003,x,y,z+.018);
   fillet(g,edge,.023,.004,.003,.001,x,y+.001,z+.024);
 }
 // Front panel has a broad asymmetric shelf wrapping round to the driver.
 const profile=[[-1.14,2.311,-2.66],[-1.038,2.336,-2.65],[-.986,2.357,-2.64],[-.85,2.368,-2.632],[-.774,2.371,-2.628],[-.454,2.371,-2.628],[-.365,2.368,-2.624],[-.307,2.361,-2.604],[-.227,2.348,-2.566],[-.145,2.338,-2.508],[.021,2.316,-2.419],[.094,2.305,-2.402],[.139,2.29,-2.405],[.215,2.268,-2.455],[.263,2.261,-2.561],[.316,2.247,-2.626],[.465,2.228,-2.651],[.943,2.234,-2.692],[1.123,2.251,-2.67]];
 const section=[[-.14,-.56],[-.042,-.31],[-.009,-.093],[-.002,-.04],[0,-.014],[-.006,0],[-.016,.003],[-.028,.001],[-.04,-.028],[-.086,-.07],[-.411,-.096]];
 surface(fixed,top,profile.length-1,section.length-1,(u,v,i,j)=>{
  const [x,y,z]=profile[i],[dy,dz]=section[j];return[x,y+dy,z+dz]
 });
 for(const [m,r,dy,dz]of [[hide,.006,-.025,0],[grey,.002,-.028,.005]])cable(fixed,m,r,profile.map(([x,y,z])=>[x,y+dy,z+dz]));
 fillet(fixed,top,2.19,.232,.415,.034,0,2.089,-2.903,2);
 fillet(fixed,leather,2.109,.131,.212,.032,0,2.16,-3.1,2);
 for(const s of sides){
   fillet(fixed,shadow,.78,.014,.07,.006,s*.534,2.235,-3.048);
   for(let j=0;j<5;j++)box(fixed,grey,.753,.004,.004,s*.534,2.243,-3.079+j*.014);
 }
 const dash=group(cabin,-.59,2.238,-2.622);dash.rotation.x=-.40;
 fillet(dash,hide,.718,.215,.115,.023,0,-.008,-.034,2);
 fillet(dash,grey,.375,.177,.043,.02,0,.01,.009,2);
 fillet(dash,screenSeal,.367,.171,.035,.016,0,.01,.014,2);
 fillet(dash,black,.324,.145,.012,.006,0,.012,.029);
 const cluster=display(dash,.281,.119,.0,.012,.036,1024,436);
 for(const s of sides){
  fillet(dash,key,.092,.133,.021,.008,s*.239,.005,.016);
  for(let j=0;j<7;j++)for(const t of sides)box(dash,grey,.022,.002,.003,s*.241+t*.016,.006+(j-3)*.012,.028);
  fillet(dash,edge,.005,.14,.009,.002,s*.192,.008,.03);
 }
 vent(dash,-.337,.01,.029,.08,.129);
 fillet(dash,black,.073,.076,.037,.01,-.253,-.032,.038);
 disc(dash,edge,-.253,-.032,.061,.026);disc(dash,key,-.253,-.032,.068,.023);
 box(dash,silver,.006,.033,.005,-.253,-.029,.074).rotation.z=.32;
 for(let i=0;i<3;i++)button(dash,16+i,-.289+i*.031,.046,.033);
 // Driver-facing angled centre stack, tablet, air outlets, electronic
 // parking brake, lighting, HVAC and auxiliary switches.
 const stack=group(cabin,-.088,2.137,-2.435);stack.rotation.set(-.298,-.491,0,'YXZ');
 fillet(stack,leather,.49,.335,.141,.02,.044,-.087,-.045,2);
 fillet(stack,edge,.474,.31,.043,.012,.043,-.082,.011,2);
 fillet(stack,black,.469,.306,.033,.012,.043,-.082,.019,2);
 fillet(stack,warm,.46,.01,.011,.003,.04,-.232,.043);
 fillet(stack,grey,.26,.162,.036,.012,-.038,.145,.019,2);
 fillet(stack,screenSeal,.256,.156,.03,.009,-.038,.145,.025,2);
 const side=display(stack,.199,.112,-.038,.152,.041,784,440);
 for(let j=0;j<6;j++)mark(stack,j+4,-.131+j*.037,.079,.041,.018,.016);
 fillet(stack,hide,.172,.021,.017,.004,-.041,.055,.033);
 for(let j=0;j<6;j++)button(stack,8+j,-.133+j*.036,.025,.046,.033,.029);
 for(const i of [-1,1]){
  const x=-.045+i*.069;
  disc(stack,silver,x,-.079,.052,.031,.008);disc(stack,knob,x,-.079,.062,.029,.016);
  for(let j=0;j<27;j++){
   const a=TAU*j/27;
   line(stack,key,.001,[x+.028*cos(a),-.079+.028*sin(a),.055],[x+.028*cos(a),-.079+.028*sin(a),.072]);
  }
  mark(stack,i<0?24:15,x,-.079,.071,.029,.023);
 }
 for(let i=0;i<3;i++)button(stack,13+i,-.047+(i-1)*.023,-.074,.044,.021,.028);
 for(let i=0;i<6;i++)button(stack,i+19,-.128+i*.034,-.147,.043,.03,.036);
 vent(stack,.162,.021,.036,.182,.067);
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){
   const x=.092+i*.037,y=-.049-j*.06;
   button(stack,(17+i+5*j)%32,x,y,.044,.032,.052);
   box(stack,(i+j)%3?shadow:status,.012,.003,.002,x,y+.017,.051);
 }
 fillet(stack,red,.03,.016,.014,.003,.06,.021,.049);
 mark(stack,12,.06,.02,.057);
 const tray=group(cabin,.595,2.232,-2.736);tray.rotation.x=-.146;
 fillet(tray,leather,.822,.052,.371,.024,0,0,.014,2);
 fillet(tray,hide,.763,.018,.322,.008,0,.025,.008,2);
 for(let i=0;i<20;i++)box(tray,top,.686,.002,.002,0,.036,.115-i*.012);
 fillet(tray,grey,.73,.139,.11,.009,0,-.11,.026);
 fillet(tray,black,.716,.131,.073,.009,0,-.11,.054);
 fillet(tray,warm,.705,.026,.031,.006,0,-.107,.08);
 fillet(tray,edge,.071,.015,.028,.007,0,-.078,.087);
 // Electrically assisted steering column with a truck-specific open
 // lower spoke, flattened centre pad and two tactile six-key banks.
 const column=group(cabin,-.59,2.238,-2.389);column.rotation.x=-.801;
 const wheel=group(column);
 disc(column,hide,0,0,-.134,.082,.251);
 disc(column,shadow,0,0,-.068,.092,.057);
 disc(column,key,0,0,-.043,.081,.037);
 surface(wheel,hide,112,16,(u,v)=>{
   const a=TAU*u,b=TAU*v,r=.215+(.018+.003*abs(cos(a))**8)*cos(b);
   return [r*cos(a),r*sin(a)+.007*max(0,-sin(a))**12,.019*sin(b)];
 });
 for(let i=0;i<108;i++){
  const p=f=>[.199*cos(f),.199*sin(f)+.007*max(0,-sin(f))**12,.009];
  line(wheel,seam,.00074,p(i*TAU/108),p((i+.58)*TAU/108));
 }
 for(const s of sides){
   const plate=(m,xy,d,z)=>{
    const sh=new T.Shape(xy.map(([x,y])=>new T.Vector2(x*s,y)));
    mesh(wheel,m,new T.ExtrudeGeometry(sh,{steps:1,depth:d,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2}),0,0,z)
   };
   plate(black,[[.061,.047],[.196,.037],[.208,.019],[.198,-.028],[.17,-.071],[.088,-.081],[.069,-.1]],.027,-.017);
   plate(grey,[[.074,.042],[.182,.032],[.194,.007],[.171,-.036],[.078,-.036]],.009,.011);
   plate(hide,[[.056,-.103],[.119,-.122],[.173,-.085],[.136,-.157],[.109,-.165],[.104,-.138],[.071,-.132]],.014,-.011);
   line(wheel,edge,.0026,[s*.08,-.036,.023],[s*.171,-.036,.023]);
   for(let j=0;j<2;j++)for(let i=0;i<3;i++)button(wheel,(s===1?8:0)+i+3*j,s*(.095+i*.03),.015-j*.03,.024,.027,.025);
   line(column,black,.016,[s*.062,.008,-.107],[s*.193,.028,-.099]);
   fillet(column,key,.09,.038,.042,.012,s*.183,.027,-.091,2);
   for(let k=0;k<3;k++)mark(column,k+7,s*(.158+k*.023),.027,-.069,.023,.018);
 }
 const shield=[[.0,.083],[.06,.079],[.074,.067],[.078,.049],[.066,-.093],[.054,-.111],[-.054,-.111],[-.066,-.093],[-.078,.049],[-.074,.067],[-.06,.079]];
 const sh=new T.Shape(shield.map(a=>new T.Vector2(...a)));
 mesh(wheel,leather,new T.ExtrudeGeometry(sh,{depth:.025,bevelSize:.009,bevelThickness:.013,bevelSegments:5}),0,0,.002);
 fillet(wheel,grey,.218,.016,.026,.007,0,-.121,.004);
 disc(wheel,edge,0,.018,.042,.027,.004);disc(wheel,black,0,.018,.045,.024,.004);
 const numeral=mat(0xf4f4f4,.24,.36);
 numeral.map=canvasMap(288,96,(c,w,h)=>label(c,'780',144,49,92));numeral.alphaTest=.5;
 mesh(wheel,numeral,new T.PlaneGeometry(.038,.013),0,.018,.0471);

 // Full seats, curtain folds, dashboard flank and lower sleeper bunk.
 fillet(fixed,hide,2.299,.139,2.051,.042,0,1.54,-2.041,2);
 fillet(fixed,linen,2.221,.174,.564,.059,0,1.771,-1.297,2);
 fillet(fixed,leather,2.245,.134,.591,.019,0,1.612,-1.301);
 fillet(fixed,hide,2.233,.25,.518,.067,0,3.618,-2.639,2);
 for(let j=0;j<3;j++){
   fillet(fixed,grey,.69,.195,.114,.026,(j-1)*.716,3.624,-2.412);
   fillet(fixed,shadow,.14,.029,.016,.008,(j-1)*.716,3.575,-2.352);
 }
 for(const s of sides){
  const x=.59*s;
  fillet(fixed,black,.445,.298,.411,.043,x,1.757,-1.9);
  fillet(fixed,hide,.559,.145,.507,.059,x,1.957,-1.885,2);
  fillet(fixed,leather,.53,.185,.707,.062,x,1.82,-1.873,2);
  fillet(fixed,hide,.56,.753,.163,.066,x,2.319,-1.673,2).rotation.x=.118;
  fillet(fixed,grey,.392,.581,.088,.037,x,2.352,-1.757,2).rotation.x=.11;
  for(let k=0;k<10;k++)box(fixed,hide,.347,.003,.015,x,2.145+k*.046,-1.818+k*.005).rotation.x=.114;
  for(const t of sides){
   fillet(fixed,leather,.109,.631,.179,.049,x+t*.216,2.344,-1.75,2).rotation.x=.106;
   cable(fixed,warm,.0024,[[x+t*.214,2.091,-1.87],[x+t*.199,2.361,-1.845],[x+t*.187,2.641,-1.809]],true);
   fillet(fixed,top,.081,.076,.404,.032,x+t*.287,2.178,-1.974,2);
  }
  fillet(fixed,hide,.409,.259,.177,.057,x,2.719,-1.661,2);
  fillet(fixed,hide,.085,.421,1.58,.028,s*1.145,2.027,-2.111);
  fillet(fixed,leather,.155,.338,1.41,.042,s*1.113,1.916,-2.226,2);
  fillet(fixed,top,.139,.083,.691,.036,s*1.039,2.069,-2.229,2);
  fillet(fixed,warm,.023,.026,.64,.007,s*.979,2.062,-2.259);
  fillet(fixed,grey,.13,.031,.351,.013,s*1.041,2.103,-2.341);
  const bank=group(cabin,s*1.04,2.122,-2.334);bank.rotation.x=-PI/2;
  for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)button(bank,i+2+j*2,.032*i,-.065+j*.073,0,.027,.055);
  pack(bank);
  fillet(fixed,black,.043,.17,.182,.019,s*1.112,2.124,-2.674);
  fillet(fixed,silver,.035,.032,.127,.01,s*1.081,2.145,-2.673).rotation.x=-.138;
  for(let j=0;j<9;j++)fillet(fixed,linen,.16,.931,.039,.019,s*(1.053+.031*sin(j*3)),2.895,-1.233-.029*j);
  cable(fixed,hide,.055,[[s*1.112,2.163,-3.013],[s*1.097,2.724,-2.919],[s*1.075,3.279,-2.83]],true);
 }
 // CMS portrait monitors and separate wide-angle inset are assigned the
 // live render targets by tractor.js. Keep their UVs out of static packing.
 for(const desc of screens.get(body)||[]){
   const s=desc.side;
   const bracket=group(cabin,s*1.034,2.592,-2.699);
   bracket.rotation.set(-.073,s<0?.414:-.938,0,'YXZ');
   const bezel=group(bracket);
   fillet(bezel,hide,.204,.421,.064,.015,0,0,-.022,2);
   fillet(bezel,screenSeal,.201,.415,.036,.013,0,0,-.004,2);
   fillet(bezel,grey,.183,.006,.003,.001,0,-.074,.016);
   fillet(bezel,status,.004,.003,.003,.001,-.046,-.191,.017);
   for(let i=0;i<4;i++)button(bezel,i,i*.022-.022,-.189,.014,.018,.012);
   pack(bezel);
   const screen=(h,y)=>{
     const a=mesh(bracket,screenSeal,new T.PlaneGeometry(.179,h),0,y,.0167);
     a.castShadow=a.receiveShadow=false;return a;
   };
   desc.mesh=screen(.264,.061);desc.wide=screen(.099,-.127);
   line(fixed,black,.027,[s*1.108,2.575,-2.978],[s*1.034,2.591,-2.699]);
 }
 for(const g of [wheel,column,fixed,tray,dash,stack]){
  // Keep independently animated textures and their protective glass.
  const keep=g.children.filter(o=>o.isMesh&&(o.material.transparent||(o.material.map&&o.material!==ink&&o.material!==numeral)));
  for(const o of keep)g.remove(o);pack(g);for(const o of keep)g.add(o);
  for(const o of g.children)if(o.material===ink||o.material===numeral)o.castShadow=false;
 }
 // Use the game's directional contact-field renderer and the cabin's own
 // coordinate matrix for occlusion. Only patch materials owned by this cab.
 const ao=globalThis.cineKm&&!mobile?nearCabinLight(body,cabin,wheel):null;
 const axes={value:new T.Matrix3()};
 if(ao){
   const materials=new Set();cabin.traverse(o=>{if(o.material?.isMeshStandardMaterial)materials.add(o.material)});
   for(const m of materials){
     m.customProgramCacheKey=()=>'FH16 cabin / CMS';
     m.onBeforeCompile=shader=>{
       shader.uniforms.s20Cab=axes;
       shader.fragmentShader='uniform mat3 s20Cab;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
         vec3 nCab=inverseTransformDirection(normal, viewMatrix)*s20Cab;
         #include <opaque_fragment>`);
       ao.patch(shader,m);
     };
   }
 }
 const lcd=displayData(cluster,side);
 function update(state){
   wheel.rotation.z=-(state.steer||0)*10.3;
   if(ao){axes.value.setFromMatrix4(body.matrixWorld);ao.update(state.env||{})}
   lcd(state);
 }
 update({view:1});
 return {eye:[-.59,2.765,-1.854],eyePitch:-.342,update};
}
