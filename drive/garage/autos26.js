// Five road cars. This pass is called before the reflection probe is bound.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {passengerCabin} from './passengerCabin.js';
const {sin,cos,PI,max,min,sqrt}=Math, tau=PI*2;
const mix=(x,y,t)=>x+(y-x)*t;
export function autos26(id,shell,rig,M,H){
 if(!rig.wheels||!['gtr','porsche','tesla','gt','ae86'].includes(id))return;
 M.paint.clearcoat=.92;M.paint.clearcoatRoughness=.096;
 M.rubber.roughness=.775;
 M.window.roughness=.09;
 M.chrome.roughness=.18;
 M.mirror.metalness=.91;
 M.head.roughness=.107;
 M.ruby.roughness=.14;
 M.brake.roughness=.156;
 M.reverse.roughness=.167;
 M.led.roughness=.136;
 wheelSet(id,rig,M,H);
 if(id==='gt')gtPanels(shell.children[0],M,H);
 finishEnds(id,shell);
 upholstery(id,shell,rig,M,H);
 if(globalThis.cineKm&&!mobile)passengerCabin(id,shell,rig);
}
// The rolling radius and steer pivots come from the drive rig. One strip
// profile traces the section from inner bead to the outside shoulder.
const wheelSpecs={
 // front/rear half section width, rim bead radii, spoke count, bolt count
 tesla:[.1275,.1275,.2413,.2413,7,5],
 porsche:[.1175,.1475,.2413,.254,5,5],
 gtr:[.1275,.1425,.254,.254,10,5],
 gt:[.115,.115,.216,.216,5,5],
 ae86:[.0925,.0925,.165,.165,8,4]
};
function refinishWheel(id,wheel,M,H,ink){
 const {hub,rim,side:k,z}=wheel,R=wheel.radius??.334;
 const [front,rear,Fr,Rr,spokes,bolts]=wheelSpecs[id];
 const w=z<0?front:rear,L=z<0?Fr:Rr;
 const classic=id==='ae86',ev=id==='tesla',p=id==='porsche',g=id==='gtr',gt=id==='gt';
 const {group,mesh,surface,box,pack}=H;
 // Steering pivot is fixed relative to the brake caliper. Only the
 // wheel barrel, rotor, spokes and tyre spin on the axle.
 rim.name=id+' · rolling section';hub.name=id+' · steering knuckle';
 const count=mobile?36:56;
 const point=(x,r,a)=>[k*x,r*cos(a),r*sin(a)];
 function lathe(m,rows,n=count,target=rim){
  return surface(target,m,n,rows.length-1,(u,v,i,j)=>point(rows[j][0],rows[j][1],u*tau));
 }
 const tread=[[w*.756,R-.001],[w*.927,R-.011],[w,R-.04],[w*.976,L+.013],[w*.919,L-.002]];
 const profile=tread.slice().reverse().map(([x,r])=>[-x,r]);
 for(const c of [-.485,0,.485]){
  const x=w*c;
  profile.push([x-.0055,R],[x-.0035,R-.005],[x+.0035,R-.005],[x+.0055,R]);
 }
 lathe(M.rubber,[...profile,...tread]);
 // Raised sidewall lettering bands, unbranded.
 const ringL=R-.034;
 lathe(M.black,[[w*.955,ringL+.005],[w*.998,ringL],[w*.987,ringL-.003]],mobile?36:64);
 const lip=classic?M.chrome:ev?M.trim:ink;
 lathe(lip,[[w*.83,L+.004],[w*.98,L+.007],[w*1.01,L+.002],[w*.988,L-.003],[w*.886,L-.009]]);
 lathe(M.trim,[[-w*.83,L+.001],[-w*.79,L-.016],[w*.905,L-.015],[w*.91,L-.002]]);
 const rotor=classic?.119:p?.165:g?(z<0?.195:.19):L*.769,rot=w*.50;
 lathe(M.rotor,[[rot-.02,.033],[rot-.02,rotor],[rot,rotor],[rot+.002,.042]],mobile?32:48);
 lathe(M.black,[[rot+.003,.065],[rot+.012,.064],[rot+.018,.039]]);
 if(!mobile&&!ev){
 for(let j=0;j<12;j++){
   const angle=tau*j/12;
   for(let l=0;l<(classic?1:2);l++){
    const r=rotor-.016-.019*l,a=angle+.046*l;
    const x=rot+.001;
    surface(rim,M.black,4,1,(u,t)=>[k*(x+.0001),r*cos(a)+.0036*t*cos(u*tau),r*sin(a)+.0036*t*sin(u*tau)]);
   }
  }
 }
 // Profiled, closed blades. The front face is crowned, the sides fall
 // away at the edges. The 911 uses paired open Ys, the EV covered sails,
 // the GT-R ten narrow curved blades and the liftback eight convex ribs.
 function blade(mat,a,root,tip,from,to,phaseA,phaseB,depth,bow,thickness){
  const skin=(u,v)=>{
   const s=2*u-1,q=mix(phaseA,phaseB,v),r=mix(from,to,v);
   const b=q+Math.atan2(mix(root,tip,v)*s,r);
   const x=depth+bow*sin(v*PI)-thickness*(.29*s*s+.35*(1-v)**2);
   return point(x,r,a+b);
  };
  surface(rim,mat,classic?5:2,4,skin);
  for(const s of [0,1])surface(rim,M.trim,4,1,(v,t)=>{
   const q=skin(s,v);q[0]-=k*thickness*t;return q;
  });
 }
 for(let i=0;i<spokes;i++){
  const a=tau*i/spokes;
  if(ev){
   blade(M.trim,a,.018,.065,.032,L-.008,-.16,.105,w*.94,.006,.021);
   blade(M.black,a,.009,.028,.045,L-.012,.268,.365,w*.884,-.012,.017);
   blade(ink,a,.003,.007,.068,L-.012,-.225,-.147,w*.966,.003,.011);
  }else if(classic){
   blade(M.trim,a,.015,.023,.034,L-.011,0,.12,w*.831,.019,.035);
  }else if(g){
   blade(ink,a,.011,.018,.042,L-.008,-.075,.109,w*.959,-.014,.023);
   blade(M.trim,a,.002,.005,.061,L-.009,-.047,.116,w*.978,-.013,.008);
  }else{
   blade(ink,a,.027,.024,.034,L*.516,0,.023,w*.925,-.005,.026);
   for(const s of [-1,1]){
    blade(p?ink:M.trim,a,p?.013:.017,p?.017:.021,L*.45,L-.008,s*.104,s*(p?.207:.251),w*.97,-.01,.028);
    if(gt)blade(ink,a,.004,.006,L*.471,L-.01,s*.117,s*.245,w*.99,-.01,.009);
   }
  }
 }
 const cap=classic?.048:ev?.067:.062;
 lathe(ink,[[w*.61,cap],[w*.86,cap],[w*.978,cap*.93],[w*.997,.019]],32);
 lathe(M.trim,[[w*.979,.03],[w*1.02,.026],[w*1.02,0]],28);
 if(!ev)for(let i=0;i<bolts;i++){
  const a=tau*(i+.5)/bolts,r=classic?.034:.045;
  const nut=mesh(rim,ink,new T.CylinderGeometry(.007,.007,.011,6),...point(w-.006,r,a));
  nut.rotation.z=PI/2;
 }
 const brake=classic?M.trim:p?M.black:g?M.stitch:ev?M.rotor:M.ruby;
 const carrier=group(hub);
 if(p||g){
  const half=(p?(z<0?1.591:1.557):(z<0?1.59:1.6))*.5;
  rim.position.x=carrier.position.x=k*half-hub.position.x;
 }
 for(const [y,sz] of [[0,.105],[-.064,.027],[.064,.027]]){
  const pos=(z<0?1:-1)*(rotor-(y===0?.011:.022));
  box(carrier,brake,w*.235,sz,.054,k*(rot+.016),y,pos);
 }
 box(carrier,brake,.005,.099,.014,k*(rot+.031),0,(z<0?1:-1)*(rotor+.002));
 pack(rim);pack(carrier);
}
function wheelSet(id,rig,M,H){
 // Keep the GT rig as owner of the rear camera, but exchange its stock
 // wheel geometry. The other four model builders supply bare pivots.
 const ink=H.mat(id==='gtr'?0x676a6c:id==='porsche'?0xbec1c3:0xa6a6a6,.76,.226);
 for(const wheel of rig.wheels){
  const {rim}=wheel;
  if(id==='gt')for(const o of [...rim.children]){
   o.geometry?.dispose();rim.remove(o);
  }
  refinishWheel(id,wheel,M,H,ink);
 }
}
// Original GT, a short-wheelbase fastback. Keep its hatch profile and lamp
// ribbon, redraw the cladding, front air channels, sill and lower tail.
function gtPanels(shell,M,H){
 const {surface,ell,box,cable,pack}=H;
 const {trim,paint,chrome,black,ruby,head}=M;
 const width=z=>.894+.036*Math.exp(-(((Math.abs(z)-1.29)/.56)**2));
 const line=(m,r,n,fn)=>cable(shell,m,r,Array.from({length:n+1},(_,i)=>fn(i/n)));
 for(const s of [-1,1]){
  // Swept undercut below each door and an exposed side skirt.
  const blade=(u,t)=>{
   const z=mix(-.861,.859,u);
   return [s*(width(z)-.011+.022*sin(PI*t)),.16+.106*t+.068*u**4*t,z];
  };
  surface(shell,trim,28,5,blade);
  line(paint,.013,25,t=>blade(t,.816));
  line(black,.013,25,t=>blade(t,.084));
  for(const z of [-1.25,1.25]){
   const lip=(u,t)=>{
    const a=u*PI,r=.365+t*.038,b=z-r*cos(a);
    return [s*(width(b)+.009*sin(PI*t)),.334+r*sin(a),b];
   };
   surface(shell,paint,41,5,lip);
   line(trim,.006,38,u=>lip(u,.018));
  }
  // Three inset fins on the front wing, behind the tyre.
  const duct=(u,t)=>{
   const z=-.831+.192*u+.137*t;
   return [s*(width(z)+.004+.013*sin(PI*u)),.43+.278*t+.05*u,z];
  };
  surface(shell,black,5,8,duct);
  for(const t of [.21,.44,.68])line(trim,.01,8,u=>duct(u,t));
  line(chrome,.006,10,u=>duct(u,1));
  // Sweeping lower intake with individual grille fins and a C light guide.
  const scoop=(u,t)=>{
   const x=.536+.242*u+.041*t;
   return [s*x,.256+.256*t-.031*u,-2.153+.111*u*u-.017*t];
  };
  surface(shell,black,12,5,scoop);
  for(const t of [.16,.38,.61,.78])line(trim,.009,12,u=>scoop(u,t));
  line(paint,.023,14,u=>scoop(u,.997));
  line(trim,.016,10,v=>scoop(1,v));
  line(head,.008,13,u=>{const q=scoop(u,.893);q[2]-=.01;return q});
  const lip=u=>[s*.807*u,.211+.039*u**6,-2.171+.121*u**5];
  line(trim,.018,20,lip);
  // Tight bumper shoulders, integrated diffuser and high-mounted aero lip.
  line(trim,.014,20,u=>[s*(.289+.528*u),.351+.052*u**3,2.177-.051*u-.072*u**4]);
  const edge=u=>[s*(.344+.435*u),.177+.038*u*u,2.184-.119*u**4];
  line(trim,.012,18,edge);
  for(const t of [.13,.334,.528,.721]){
   const q=edge(t);box(shell,trim,.011,.054,.131,q[0],q[1]-.001,q[2]-.062).rotation.x=.143;
  }
  line(ruby,.008,17,u=>[s*(.532+u*.21),.475+.018*u,2.16-.075*u*u]);
  // Rear glazing side-strip and twin aerodynamic buttresses.
  line(trim,.014,16,u=>[s*(.72+.048*u),1.333-.141*u,1.333+.294*u]);
  line(paint,.016,20,u=>[s*.746*u,1.412-.064*u*u,1.518-.075*u*u]);
  line(trim,.005,16,u=>[s*.82,.94+.02*u,.556+.562*u]);
  ell(shell,chrome,.017,.016,.014,s*.263,.561,2.17);
 }
 const chin=(u,t)=>{
  const f=2*u-1;
  return [.575*f,.203+.091*t+.042*f**6,-2.172+.026*f**4+.018*t];
 };
 surface(shell,trim,28,3,chin);
 line(black,.008,28,u=>chin(u,.654));
 pack(shell);
}
// Interior silhouettes visible through the smoked windows. They remain behind
// the driver camera and use the existing cockpit for the moving instruments.
function upholstery(id,body,rig,M,H){
 const {box,ell,surface,cable,group,pack}=H;
 const p=id==='porsche',g=id==='gtr',ev=id==='tesla',classic=id==='ae86';
 const height=ev?1.412:p?1.148:g?1.204:classic?1.181:1.231;
 const x0=classic?.332:ev?.382:.354,z0=p?.316:ev?.426:.38;
 const leather=H.mat(classic?0x613135:ev?0x545257:g?0x433332:0x393b3b,.036,.677);
 const seats=group(body);seats.name='Cabin · cushions and seat bolsters';
 for(const k of [-1,1]){
  const x=k*x0;
  const back=(u,t)=>{
   const f=2*u-1,half=.215+(ev?.012:0)-.035*t**3+.019*sin(PI*t);
   return [x+half*f,.377+t*(height-.558),z0+.146*t-.088*f**4+.021*sin(t*PI)];
  };
  surface(seats,leather,16,9,back);
  surface(seats,M.black,10,5,(u,t)=>{const a=back(u,t);a[2]+=.088;return a});
  for(const s of [0,1]){
   surface(seats,M.trim,7,2,(t,u)=>{const q=back(s,t);q[2]+=.088*u;return q});
   surface(seats,leather,8,2,(u,t)=>{const q=back(u,s);q[2]+=.088*t;return q});
   cable(seats,g?M.stitch:M.trim,.003,Array.from({length:12},(_,i)=>back(s?.916:.084,i/11)));
   box(seats,M.trim,.013,.141,.013,x+(s-.5)*.133,height-.164,z0+.129);
  }
  ell(seats,leather,classic?.108:.132,.109,.076,x,height-.11,z0+.128);
  box(seats,M.black,.451,.118,.446,x,.377,z0-.192);
 }
 const base=ev?.875:classic?.722:p?.756:.832;
 box(seats,M.black,classic?1.382:1.56,.119,.306,0,base,-.575);
 box(seats,M.black,classic?1.321:1.493,.226,.735,0,base-.093,ev?1.473:1.283);
 box(seats,M.trim,.188,.174,.784,0,.512,-.078);
 if(ev){
  box(seats,M.trim,.402,.205,.032,0,1.072,-.43);
  box(seats,M.black,.383,.187,.008,0,1.072,-.412);
  for(const k of [-1,0,1]){
   const x=k*.442;
   box(seats,leather,.435,.437,.146,x,.894,1.154).rotation.x=.146;
   for(const s of [-1,1])box(seats,M.black,.016,.109,.019,x+s*.062,1.141,1.182);
   ell(seats,leather,.112,.095,.075,x,1.183,1.187);
  }
 }else{
  const x=classic?.336:-.345;
  ell(seats,M.trim,.245,.098,.129,x,base+.048,-.625);
  H.mesh(seats,M.black,new T.TorusGeometry(.165,.017,6,32),x,base+.044,-.267).rotation.x=-.27;
 }
 pack(seats);
 const update=rig.update;
 rig.update=function(state){
  seats.visible=(state.view??0)===0;
  return update.call(this,state);
 };
 M.window.transparent=true;M.window.opacity=ev?.836:p||g?.771:classic?.582:.647;
 M.window.depthWrite=false;M.window.metalness=.224;
 M.window.color.set(0x22303b);
 M.window.forceSinglePass=true;
}
// Fit overhangs with mirrors, integrated wings, exhaust finishers and DRLs in place.
// The wheelbase, simulation footprint and contact plane are never scaled.
const fit={
 // front, aft, height (m), front/aft blend start, baseline extremities.
 tesla:[2.334,2.456,1.624,1.89,2.407,2.528,1.628],
 porsche:[2.228,2.291,1.298,1.69,2.324,2.331,1.300],
 gtr:[2.345,2.365,1.37,1.84,2.407,2.411,1.374],
 ae86:[2.096,2.109,1.335,1.603,2.133,2.169,1.343]
};
function finishEnds(id,body){
 const dim=fit[id];
 body.updateMatrixWorld(true);
 const point=new T.Vector3();
 body.traverse(o=>{
  if(!o.isMesh||!o.material?.isMeshStandardMaterial)return;
  const p=o.geometry.attributes.position;
  const inv=o.matrixWorld.clone().invert();
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
   const {x,y,z}=point,a=Math.abs(z);
   if(id==='gt'){
    // The original shaded inner tubs projected below road level.
    if(y<.096)point.y=.09+.006*max(0,y/.096);
   }else{
    const [nose,tail,crown,soft,front,back,top]=dim;
    if(a>soft)point.z=Math.sign(z)*(soft+(a-soft)*((z<0?nose:tail)-soft)/((z<0?front:back)-soft));
    if(y>1.08)point.y=1.08+(y-1.08)*(crown-1.08)/(top-1.08);
    if(id==='tesla'&&y<.167)point.y=.167-(.167-y)*.08;
   }
   if(id==='tesla'||id==='porsche'||id==='gtr'){
    const near=z<0?(id==='porsche'?1.71:id==='tesla'?1.91:1.832):(id==='porsche'?1.73:id==='tesla'?1.93:1.85);
    const ratio=min(1,max(0,(a-near)/((z<0?dim[4]:dim[5])-near)));
    // Fair the lower valance in toward the undertray while keeping
    // the wheel opening and the upper trailing lip in the same plane.
    const roll=min(1,max(0,1-((y-.152)/.281)));
    point.z-=Math.sign(z)*ratio**2*roll**2*(id==='tesla'?.129:id==='gtr'?.072:.055);
   }
   if(point.y===y&&point.z===z&&point.x===x)continue;
   point.applyMatrix4(inv);
   p.setXYZ(i,point.x,point.y,point.z);
  }
  o.geometry.boundingBox=null;o.geometry.boundingSphere=null;
 });
}
