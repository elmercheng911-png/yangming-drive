// Ocean Glass • high-cube conversion. Local coordinates in metres; -Z forward.
// The structure and furnishings are generated here, without external textures.
import * as T from '../vendor/three.module.min.js';
const {sin,cos,PI,abs,max,min}=Math,TAU=2*PI;
const clamp=x=>max(0,min(1,x)),ease=x=>{const t=clamp(x);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const F=-.91,E=11.282,L=12.192,W=2.438,C=5.186,deck=1.5,low=-.125,hi=2.771;
function radiusBox(w,h,d,r,n=2){
 const s=2*n+1,g=new T.BoxGeometry(1,1,1,s,s,s),p=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv;
 const a=new T.Vector3(),v=new T.Vector3(),half=new T.Vector3(w,h,d).multiplyScalar(.5);
 r=min(r,.499*min(w,h,d));
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);
  for(const k of ['x','y','z']){
   a[k]=Math.sign(v[k])*(half[k]-r);
   v[k]=Math.sign(v[k])*max(0,abs(v[k])*2-1/s);
  }
  v.normalize();a.addScaledVector(v,r);
  const axis=i/(s+1)**2|0;
  if(axis<2)uv.setXY(i,.5+a.z/d,.5+a.y/h);
  else if(axis<4)uv.setXY(i,.5+a.x/w,.5+a.z/d);
  else uv.setXY(i,.5+a.x/w,.5+a.y/h);
  p.setXYZ(i,a.x,a.y,a.z);N.setXYZ(i,v.x,v.y,v.z);
 }
 return g;
}
export function ocean(root,M,H){
 const {group,box,mesh,line,cable,ell,pack,surface,canvasMap}=H;
 const holder=group(root,0,deck,0),shell=group(holder),living=group(holder),galley=group(holder),suite=group(holder),bath=group(holder),glass=group(holder),door=group(holder),washDoor=group(holder),steps=group(holder),contact=group(holder);
 holder.name='Ocean Glass · 海濱玻璃宅';
 [shell,living,galley,suite,bath,glass,door,washDoor,steps,contact].forEach((g,i)=>g.name=['香檳金高櫃','客廳','餐廚','臥房','衛浴','採光玻璃','側滑門','衛浴拉門','收折梯','室內接地'][i]);
 const rng=random(40421);
 function standard(hex,roughness=.54,metalness=.03,glow=.19){
  const m=new T.MeshStandardMaterial({color:hex,roughness,metalness,side:T.DoubleSide});
  m.emissive.copy(m.color);m.emissiveIntensity=glow;return m;
 }
 const pearl=standard(0xf4f2ef,.245,.25,.064),gold=standard(0xceaa78,.246,.71,.112),steel=standard(0xa9ada9,.22,.73,.055),dark=standard(0x241f1b,.313,.43,.064),rubber=standard(0x16201f,.78,.02,.08);
 const chalk=standard(0xe4dfd3,.721,.01,.246),cream=standard(0xe7e0d1,.392,.11,.245),ceramic=standard(0xede8de,.269,.025,.226),stone=standard(0xc2b2a1,.437,.031,.201);
 const clay=standard(0x9c543e,.58),sage=standard(0x6e8b82,.5),lagoon=standard(0x254d52,.553),green=standard(0x3d6147,.68),olive=standard(0x789066,.72),ochre=standard(0xc59958,.56),recess=standard(0x765f4c,.68),deep=standard(0x3c332f,.58);
 const light=standard(0xffdfaf,.41,.04,.93),halo=standard(0xf2c687,.394,.055,.657);
 const clear=standard(0xb1cbd0,.098,.213,.021);
 Object.assign(clear,{transparent:true,opacity:.173,depthWrite:false,envMapIntensity:1.04});
 const frosted=standard(0xa8bbb5,.517,.085,.265);frosted.transparent=true;frosted.opacity=.825;frosted.depthWrite=false;
 // Material atlases are generated once per shell. No network or image downloads.
 const grain=canvasMap(768,512,(c,w,h)=>{
  c.fillStyle='#ebe1d0';c.fillRect(0,0,w,h);
  for(let i=0;i<1400;i++){
   const y=h*rng(),phase=rng()*TAU,d=2.5*rng();
   c.beginPath();c.lineWidth=.45+1.33*rng();
   for(let x=0;x<=w;x+=6)c.lineTo(x,y+d*sin(phase+TAU*x/w)+.51*sin(x*.062+phase)+rng()*.42);
   c.strokeStyle=rng()<.68?'rgba(118,71,34,.10)':'rgba(255,253,239,.31)';c.stroke();
  }
  for(let i=0;i<4;i++){
   const x=w*rng(),y=h*rng();
   for(let j=1;j<7;j++){
    c.strokeStyle='rgba(95,69,40,.114)';c.lineWidth=1;c.beginPath();c.ellipse(x,y,j*6,j*1.28,0,0,TAU);c.stroke();
   }
  }
 });
 const weave=canvasMap(256,256,(c,w,h)=>{
  c.fillStyle='#ebe6df';c.fillRect(0,0,w,h);
  for(let i=0;i<256;i+=2){
   c.fillStyle=i%4?'#ddd8d0':'#f6f3ed';c.fillRect(i,0,1,h);
   c.fillStyle=i%4?'rgba(96,90,78,.13)':'rgba(255,253,243,.29)';c.fillRect(0,i,w,1);
  }
  for(let i=0;i<8400;i++){c.fillStyle=rng()>.5?'#fbf7ef':'#bdb8ae';c.fillRect(w*rng(),h*rng(),1,1)}
 });
 function mapped(map,hex,r=.7,glow=.225){
  const m=standard(hex,r,.012,glow);m.map=m.emissiveMap=map;return m;
 }
 const oak=mapped(grain,0xf2d3ac,.51),honey=mapped(grain,0xdab88f,.59),walnut=mapped(grain,0x805437,.48);
 const cotton=mapped(weave,0xffefda,.87,.285),linen=mapped(weave,0xe1c9ae,.84),sea=mapped(weave,0x919da3,.83),ink=mapped(weave,0x757e84,.86),rust=mapped(weave,0xcdb8a1,.86);
 for(const m of [cotton,linen,sea,ink,rust]){m.bumpMap=weave;m.bumpScale=.0039}
 const terrazzo=canvasMap(512,512,(c,w,h)=>{
  c.fillStyle='#e4ddd3';c.fillRect(0,0,w,h);
  for(let i=0;i<7200;i++){
   c.fillStyle=['#c1b9a6','#edeae1','#d6d2c7','#f6eee2','#dbd6cd'][i%5];
   c.fillRect(w*rng(),h*rng(),1+rng()*2,1+rng());
  }
 });
 const quartz=mapped(terrazzo,0xf9f9f5,.277),tile=mapped(terrazzo,0xd5cbbf,.46);
 const shadeMap=canvasMap(128,128,(c,w,h)=>{
  const g=c.createRadialGradient(64,64,.1,64,64,64);g.addColorStop(0,'rgba(26,14,9,.62)');g.addColorStop(.57,'rgba(31,20,11,.32)');g.addColorStop(1,'rgba(31,20,11,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
 });
 const soft=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:shadeMap,polygonOffset:true,polygonOffsetFactor:-1,opacity:.72});
 function ao(x,y,z,w,d){const a=mesh(contact,soft,new T.PlaneGeometry(w,d),x,y+.003,z);a.rotation.x=-PI/2;return a}
 const slab=(g,m,w,h,d,x,y,z,r=0,n=2)=>r?mesh(g,m,radiusBox(w,h,d,r,n),x,y,z):box(g,m,w,h,d,x,y,z);
 const cyl=(g,m,r,h,x,y,z,r0=r,n=26)=>mesh(g,m,new T.CylinderGeometry(r,r0,h,n),x,y,z);
 const hoop=(g,m,r,t,x,y,z)=>mesh(g,m,new T.TorusGeometry(r,t,8,52),x,y,z);
 const rod=(g,m,r,a,b)=>line(g,m,r,a,b);
 function lathe(g,m,x,y,z,profile,n=32){
  return surface(g,m,n,profile.length-1,(u,v,i,j)=>{
   const [r,h]=profile[j];return [x+r*cos(TAU*u),y+h,z+r*sin(TAU*u)];
  });
 }
 function leaves(g,x,y,z,S){
  const h=.183*S;
  lathe(g,ceramic,x,y,z,[[.036*S,0],[.074*S,0],[.103*S,h*.78],[.102*S,h],[.094*S,h],[.092*S,h*.795]]);
  cyl(g,deep,.095*S,.014*S,x,y+h*.856,z);
  for(let n=0;n<8;n++){
   const a=n*2.3999,reach=(.084+rng()*.127)*S,tip=(.392+rng()*.476)*S;
   const px=t=>x+cos(a)*reach*(t*t+.13*t),pz=t=>z+sin(a)*reach*(t*t+.13*t);
   const py=t=>y+h*.82+(tip-h*.82)*(t+.164*sin(t*PI));
   cable(g,green,.0026*S,Array.from({length:6},(_,i)=>[px(i/5),py(i/5),pz(i/5)]));
   for(const dir of [-1,1]){
    const j=dir<0?.46:.67,b=a+.96*dir;
    surface(g,n%3?green:olive,7,3,(u,v)=>{
     const w=(2*v-1)*sin(PI*u)*S*.044,l=u*S*.174;
     return [px(j)+cos(b)*l+sin(b)*w,py(j)+S*(.067*u+.035*sin(PI*u))-.39*abs(w),pz(j)+sin(b)*l-cos(b)*w];
    });
   }
  }
 }
 // White recessed high cube. Keep the whole overhead structure separable,
 // including every cable and downlight, so the plan can be seen from above.
 const roof=group(holder),dining=group(holder);roof.name='剖視 · 可移除屋頂與照明';
 const S=(m,w,h,d,x,y,z)=>box(shell,m,w,h,d,x,y,z);
 const T0=(m,w,h,d,x,y,z)=>box(roof,m,w,h,d,x,y,z);
 const oakPale=mapped(grain,0xe7cfb5,.45,.26),sand=mapped(weave,0xe2ccb3,.87),natural=mapped(terrazzo,0xf7e5ce,.542);
 const glassGold=standard(0xb69a74,.206,.638,.18);
 clear.opacity=.169;clear.color.set(0xb8c6c4);
 S(pearl,W,.113,L,0,low+.0565,C);
 T0(pearl,W,.108,L,0,hi-.054,C);
 T0(chalk,2.279,.032,L-.17,0,2.647,C);
 for(let i=0;i<18;i++)T0(chalk,.044,.008,L-.289,(i-8.5)*.129,hi-.004,C);
 for(const k of [-1,1]){
  S(pearl,.097,.102,L-.008,k*1.17,-.06,C);
  S(gold,.007,.013,L-.069,k*1.215,-.087,C);
  T0(pearl,.101,.108,L-.06,k*1.165,2.688,C);
  T0(oakPale,.079,.083,L-.256,k*1.089,2.589,C);
  T0(light,.027,.017,L-.43,k*1.063,2.545,C);
  for(const z of [F+.061,E-.061]){
   S(pearl,.122,2.769,.122,k*1.158,1.26,z);
   for(const h of [low+.067,hi-.067]){
    const g=h>0?roof:shell;
    box(g,cream,.146,.134,.142,k*1.146,h,z+(z<0?.01:-.01));
    box(g,gold,.009,.124,.139,k*1.214,h,z+(z<0?.009:-.009));
    const a=cyl(g,rubber,.037,.003,k*1.217,h,z+(z<0?.01:-.01),.037,16);
    a.rotation.z=PI/2;a.scale.x=1.24;
   }
  }
 }
 // End plates are deliberately flush. The shared trailer supplies the locking rods.
 for(const z of [F+.065,E-.065]){
  S(pearl,2.218,2.66,.13,0,1.319,z);
  S(oakPale,2.226,2.598,.036,0,1.296,z+(z<0?.078:-.078));
 }
 const span=(side,z0,z1,y0,y1,finish=chalk)=>{
  S(pearl,.083,y1-y0,z1-z0,side*1.165,(y0+y1)/2,(z0+z1)/2);
  S(finish,.019,y1-y0,z1-z0,side*1.115,(y0+y1)/2,(z0+z1)/2);
 };
 function pane(g,m,x,z1,z2,y1,y2){
  const p=mesh(g,m,new T.PlaneGeometry(z2-z1,y2-y1),x,(y1+y2)*.5,(z1+z2)*.5);p.rotation.y=PI/2;
 }
 const head=2.358,sill=.284,jambL=-.454,jambR=10.905,entryA=5.139,entryB=6.021;
 // The front elevation is a single, unbroken ribbon of bronze-framed glass.
 span(1,F+.119,jambL,-.012,2.654);span(1,jambR,E-.119,-.012,2.654);
 span(1,jambL,jambR,head,2.654);
 span(1,jambL,entryA,-.012,sill);span(1,entryB,jambR,-.012,sill);
 for(const s of [-1,1])for(const z of [-.74,-.648,-.556,10.964,11.052,11.139]){
  S(pearl,.03,2.627,.036,s*1.202,1.318,z);
 }
 for(const [a,b] of [[jambL,entryA],[entryB,jambR]]){
  S(gold,.081,.041,b-a,1.165,sill,(a+b)*.5);
  S(dark,.052,.025,b-a,1.161,sill+.033,(a+b)*.5);
  S(gold,.009,.006,b-a,1.207,.113,(a+b)*.5);
 }
 S(gold,.084,.049,jambR-jambL,1.165,head,(jambR+jambL)*.5);
 S(dark,.062,.024,jambR-jambL,1.16,head-.033,(jambR+jambL)*.5);
 const divisions=[jambL,1.174,3.754,entryA,entryB,6.341,8.325,9.96,jambR];
 for(let i=0;i<divisions.length;i++){
  const z=divisions[i],gateway=z===entryA||z===entryB;
  S(dark,.063,gateway?head:head-sill,gateway?.039:.031,1.171,gateway?head/2:(sill+head)*.5,z);
  S(glassGold,.011,gateway?head:head-sill,.009,1.208,gateway?head/2:(sill+head)*.5,z-.009);
  if(i>0&&z!==entryB)pane(glass,clear,1.161,divisions[i-1]+.013,z-.013,sill+.033,head-.032);
 }
 for(const z of [-.367,1.174,3.754,entryA,entryB,8.325,9.96]){
  S(stone,.005,.242,.005,1.207,2.506,z);
  if(z!==entryA&&z!==entryB)S(stone,.005,.163,.005,1.207,.187,z);
 }
 S(gold,.136,.024,.9,1.14,.012,5.58);
 S(gold,.133,.023,1.849,1.131,head+.008,5.143);
 for(const z of [5.161,6.001])box(door,dark,.036,2.31,.041,1.082,1.175,z);
 for(const y of [.058,2.297])box(door,glassGold,.043,.075,.867,1.082,y,5.582);
 pane(door,clear,1.082,5.163,5.998,.277,2.306);
 box(door,pearl,.033,.222,.866,1.082,.153,5.582);
 box(door,glassGold,.048,.04,.867,1.082,sill,5.582);
 for(const k of [-1,1]){
  const x=1.082+.043*k;
  rod(door,gold,.009,[x,.852,5.96],[x,1.391,5.96]);
  for(const h of [.898,1.345])rod(door,gold,.007,[1.083,h,5.96],[x,h,5.96]);
 }
 // Opposite lounge window and the opaque furniture walls.
 span(-1,F+.119,-.391,-.012,2.655,oakPale);span(-1,-.391,2.993,-.012,.673);
 span(-1,-.391,2.993,2.119,2.655,oakPale);span(-1,2.993,E-.119,-.012,2.655,oakPale);
 pane(glass,clear,-1.147,-.39,2.994,.657,2.139);
 for(const z of [-.391,1.301,2.993])S(dark,.095,1.454,.034,-1.151,1.398,z);
 for(const h of [.67,2.12])S(glassGold,.097,.035,3.384,-1.15,h,1.301);
 // Stone floor laid in staggered rectangular modules.
 S(stone,2.256,.014,11.877,0,-.012,C);
 for(let i=0;i<5;i++){
  let a=-.747;
  while(a<11.1){
   const b=min(a+(i%2&&a<0?.465:.935),11.123);
   S((i+Math.round(a*2))%4?natural:tile,.448,.012,b-a-.002,(i-2)*.45,-.006,(a+b)/2);a=b;
  }
 }
 for(const x of [-.716,.693])for(const z of [.29,1.717,3.187,4.66,5.761,7.212,8.738,10.612]){
  cyl(roof,gold,.049,.018,x,2.621,z);cyl(roof,light,.04,.014,x,2.61,z);
 }
 function drape(g,x,a,b,h=2.541,foot=.036){
  surface(g,cotton,66,10,(u,v)=>[x+.041*cos(u*TAU*9)*(1.02-v*.23)+.007*sin(v*PI),mix(foot+.016*cos(u*TAU*9),h,v),mix(a,b,u)+.014*sin(PI*u)*(1-v)]);
 }
 for(const [a,b] of [[-.415,.214],[8.39,8.654],[10.537,10.871]])drape(shell,1.031,a,b);
 for(const [a,b] of [[-.433,.095],[2.683,2.986]])drape(shell,-1.026,a,b,2.459,.614);
 // Inset curtains remain attached to the sidewalls in plan view.
 // Original elongated boucle sofa. The banana-shaped seat, return arms
 // and welt follow the same continuous centreline, with loose back cushions.
 function softArc(m,w,h,len,x,y,z,r,bow,n=5){
  const geo=radiusBox(w,h,len,r,n),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
   const t=p.getZ(i)/(len/2);
   p.setX(i,p.getX(i)+bow*t*t);
  }
  geo.computeVertexNormals();return mesh(living,m,geo,x,y,z);
 }
 const centre=1.324;
 const rug=mapped(weave,0xd9c8ae,.928);
 slab(living,rug,1.976,.021,2.716,-.015,.011,1.518,.01,1);
 for(let i=0;i<3;i++)for(const k of [-1,1])box(living,linen,.005,.002,2.661,k*(.954-.009*i)-.015,.023,1.518);
 softArc(walnut,.732,.095,2.057,-.574,.095,centre,.045,.211);
 softArc(linen,.837,.22,2.127,-.579,.214,centre,.107,.219);
 softArc(cotton,.812,.184,2.088,-.53,.375,centre,.091,.195,7);
 const signed=(v,t)=>Math.sign(v)*abs(v)**t;
 function back(u,t){
  const a=mix(-1.809,1.809,u),b=t*TAU,c=cos(a),s=sin(a);
  const x=-.929+.733*(1-c),z=centre+1.005*s;
  const f=.101*signed(cos(b),.68);
  return [x+f*c,.626+.309*signed(sin(b),.72)-.057*(1-c),z-f*s];
 }
 const curved=surface(living,cotton,66,24,back);
 // Keep weave density on the long upholstered return close to that on cushions.
 const tight=cotton.clone(),tightlyWoven=weave.clone();
 tightlyWoven.wrapS=tightlyWoven.wrapT=T.RepeatWrapping;tightlyWoven.repeat.set(6,3);tightlyWoven.needsUpdate=true;
 tight.map=tight.emissiveMap=tight.bumpMap=tightlyWoven;curved.material=tight;
 for(const v of [0,1]){
  const p=back(v,.25);
  ell(living,cotton,.117,.289,.107,p[0],.55,p[2]);
 }
 cable(living,linen,.004,Array.from({length:73},(_,i)=>back(i/72,.256)));
 cable(living,sand,.004,Array.from({length:51},(_,i)=>{
  const t=i/25-1;return [-.123+.195*t*t,.388,centre+.949*t];
 }));
 for(const [j,t] of [-.952,-.509,-.161,.201,.624].entries()){
  const x=-.613+.575*(1-cos(t)),z=centre+.892*sin(t);
  const h= j===1||j===4?.326:.378;
  const cushion=slab(living,[linen,cotton,sand,cotton,rust][j],.137,h,j===2?.295:.343,x,.602,z,.066,4);
  cushion.rotation.order='YXZ';cushion.rotation.set(.125*sin(3+j*4),t*.759,.206);
 }
 ao(-.429,.023,1.317,1.244,2.477);
 // Ovoid travertine table with a glazed flower vase and books.
 lathe(living,stone,.678,.023,1.335,[[.186,0],[.226,.005],[.239,.023],[.247,.257],[.239,.312]]).scale.z=1;
 const table=cyl(living,natural,.302,.088,.678,.367,1.335,.299,60);table.scale.z=1.284;
 const apron=cyl(living,quartz,.299,.015,.678,.413,1.335,.295,60);apron.scale.z=1.286;
 ao(.678,.023,1.335,.84,1.032);
 const vaseGlass=standard(0x718274,.121,.33,.113);vaseGlass.transparent=true;vaseGlass.opacity=.729;
 function bouquet(g,x,y,z,S){
  lathe(g,vaseGlass,x,y,z,[[.003,0],[.071*S,0],[.079*S,.012*S],[.072*S,.148*S],[.05*S,.177*S],[.05*S,.194*S],[.046*S,.194*S]]);
  for(let i=0;i<15;i++){
   const f=i*2.39996,r=.132*Math.sqrt(i/15)*S,xx=x+r*cos(f),zz=z+r*sin(f),yy=y+(.392-.079*i/15)*S;
   rod(g,olive,.003*S,[x+.022*S*cos(f),y+.021*S,z+.022*S*sin(f)],[xx,yy,zz]);
   // Low-poly convex petals assembled into white hydrangea clusters.
   for(let j=0;j<7;j++){
    const a=j*TAU/6,d=j===6?0:.038*S;
    const f=mesh(g,j===6?cream:ceramic,new T.IcosahedronGeometry(.034*S,0),xx+d*cos(a),yy+(j===6?.029:0)*S,zz+d*sin(a));
    f.scale.y=.81;
   }
  }
 }
 bouquet(living,.631,.421,1.281,.964);
 for(const [m,h,a] of [[cotton,.434,.021],[dark,.461,.084]]){
  const o=slab(living,m,.194,.024,.149,.726,h,1.521,.005,1);o.rotation.y=a;
 }
 leaves(living,-.391,.001,-.257,1.92);
 // Free-standing opal dome, twin slender shafts and weighted metal base.
 cyl(living,gold,.16,.037,.465,.024,.075,.172,36);
 for(const z of [.002,.148])rod(living,glassGold,.01,[.465,.032,z],[.465,1.534,z]);
 lathe(living,cream,.465,1.486,.075,[[.003,.188],[.078,.178],[.142,.154],[.192,.112],[.228,.057],[.237,.016],[.237,0],[.226,.004],[.219,.031]],44);
 cyl(living,light,.227,.012,.465,1.49,.075,.225,40);
 hoop(living,gold,.235,.006,.465,1.486,.075).rotation.x=PI/2;
 // Galley follows the back wall, with tall storage to the left of the sink.
 const K=(m,w,h,d,x,y,z,r=0,n=1)=>slab(galley,m,w,h,d,x,y,z,r,n);
 K(oakPale,.565,2.554,.811,-.822,1.278,3.428,.009);
 for(const z of [3.227,3.628])K(oak,.017,2.491,.394,-.532,1.28,z,.006);
 K(oakPale,.517,.696,1.641,-.836,.391,4.663);
 K(recess,.51,.094,1.673,-.842,.052,4.659);
 for(const [a,b] of [[3.824,4.029],[4.407,5.49]])K(cream,.619,.046,b-a,-.791,.887,(a+b)/2,.007);
 for(const [a,b] of [[-1.1,-1.006],[-.642,-.4815]])K(cream,b-a,.046,.378,(a+b)/2,.887,4.218,.004);
 for(let j=0;j<4;j++){
  const z=4.048+.412*j;
  K(oak,.022,.742,.403,-.563,.477,z,.005);
  K(glassGold,.014,.008,.349,-.549,.823,z);
  K(oakPale,.026,.766,.405,-.778,2.156,z,.007);
 }
 K(natural,.02,.912,1.739,-1.093,1.343,4.653);
 K(oak,.306,.799,1.691,-.947,2.16,4.654,.009);
 K(light,.027,.013,1.608,-.824,1.754,4.657);
 K(gold,.081,.019,1.671,-.819,1.768,4.659);
 K(sand,.568,2.551,.509,-.821,1.281,5.779,.012);
 K(oakPale,.019,2.497,.476,-.533,1.277,5.778,.006);
 for(const k of [-1,1]){
  K(steel,.018,.009,.399,-.824+k*.182,.911,4.218,.004);
  K(steel,.369,.009,.018,-.824,.911,4.218+k*.189,.004);
  K(steel,.009,.126,.381,-.824+k*.179,.849,4.218);
  K(steel,.362,.126,.009,-.824,.849,4.218+k*.185);
 }
 K(steel,.359,.011,.382,-.824,.787,4.218,.005);
 cyl(galley,rubber,.026,.007,-.824,.798,4.218);
 cable(galley,gold,.012,[[-1.039,.926,4.21],[-1.039,1.162,4.21],[-1.004,1.231,4.21],[-.938,1.237,4.21],[-.879,1.189,4.21],[-.877,1.136,4.21]],true);
 cyl(galley,gold,.025,.083,-1.039,.959,4.21);
 rod(galley,gold,.006,[-1.038,.991,4.21],[-1.038,1.068,4.274]);
 K(dark,.419,.018,.396,-.802,.92,5.078,.007);
 for(const x of [-.895,-.717])for(const z of [4.989,5.171])hoop(galley,steel,.073,.002,x,.932,z).rotation.x=PI/2;
 K(dark,.027,.276,.375,-.542,.498,5.078,.012);
 K(steel,.012,.046,.353,-.524,.595,5.079);
 rod(galley,gold,.007,[-.51,.536,4.928],[-.51,.536,5.227]);
 for(const z of [5.353,5.435]){
  cyl(galley,green,.033,.175,-1.003,1.002,z);
  cyl(galley,green,.013,.094,-1.003,1.124,z);
  cyl(galley,chalk,.034,.061,-1.003,.995,z);
 }
 leaves(galley,-.861,.914,3.932,.849);
 // Two curved, wraparound dining chairs and a rounded rectangular stone top.
 function tablet(g,m,x,y,z,w,d,h,r){
  const shape=new T.Shape(),l=-w/2,b=-d/2,R=w/2,t=d/2;
  shape.moveTo(l+r,b);shape.lineTo(R-r,b);shape.quadraticCurveTo(R,b,R,b+r);shape.lineTo(R,t-r);shape.quadraticCurveTo(R,t,R-r,t);shape.lineTo(l+r,t);shape.quadraticCurveTo(l,t,l,t-r);shape.lineTo(l,b+r);shape.quadraticCurveTo(l,b,l+r,b);
  const top=mesh(g,m,new T.ExtrudeGeometry(shape,{steps:1,depth:h-.014,bevelSegments:3,bevelThickness:.007,bevelSize:.007,curveSegments:8}),x,y-h/2+.007,z);top.rotation.x=-PI/2;
 }
 const tx=.572,tz=3.664;
 tablet(dining,natural,tx,.762,tz,.906,.652,.063,.134);
 cyl(dining,honey,.137,.691,tx,.383,tz,.182);
 cyl(dining,gold,.235,.026,tx,.025,tz,.245);
 ao(tx,.005,tz,.921,1.401);
 for(const side of [-1,1]){
  const z=tz+side*.421;
  for(const a of [-1,1])for(const b of [-1,1])rod(dining,walnut,.017,[tx+a*.175,.012,z+b*.162],[tx+a*.13,.411,z+b*.117]);
  tablet(dining,sand,tx,.433,z,.451,.411,.108,.144);
  surface(dining,linen,37,14,(u,v)=>{
   const a=mix(-1.862,1.862,u),b=TAU*v,r=.226+.036*signed(cos(b),.53);
   return [tx+r*sin(a),.597+.175*signed(sin(b),.482),z+side*r*cos(a)];
  });
 }
 lathe(dining,stone,tx,.795,tz,[[.024,0],[.066,.005],[.102,.055],[.109,.069],[.1,.069],[.062,.026]]);
 for(let i=0;i<7;i++)ell(dining,i%2?ochre:olive,.034,.035,.034,tx+cos(i)*.052,.879+(i===6?.032:0),tz+sin(i)*.052);
 // A single wet core. Its opening faces the seaside passage, with a
 // screened shower toward the galley and stone basin toward the bedroom.
 const V=(m,w,h,d,x,y,z,r=0,n=1)=>slab(bath,m,w,h,d,x,y,z,r,n);
 V(chalk,1.405,2.624,.073,-.419,1.31,6.127);
 V(chalk,1.405,2.624,.077,-.419,1.31,7.923);
 V(natural,.078,2.619,.811,.258,1.31,6.489);
 V(natural,.078,2.619,.378,.258,1.31,7.769);
 V(natural,.081,.371,.736,.258,2.444,7.239);
 V(oakPale,1.395,2.606,.391,-.414,1.305,8.159,.011);
 V(honey,.032,2.53,.371,.29,1.282,8.159,.011);
 // Door slides along the outer side of the shower wall.
 box(washDoor,honey,.034,2.203,.725,.325,1.134,7.236);
 for(const x of [.297,.36])box(washDoor,gold,.014,.029,.134,x,1.079,7.496);
 for(let i=0;i<4;i++)for(let j=0;j<5;j++)V(tile,.319,.023,.341,-.929+.323*i,.013,6.324+.346*j);
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)V(tile,.018,.508,.341,-1.098,.276+.511*i,6.324+.346*j);
 V(stone,.771,.022,.047,-.713,.034,6.878);
 pane(glass,clear,-.116,6.166,6.866,.073,2.151);
 mesh(glass,clear,new T.PlaneGeometry(.95,2.127),-.598,1.116,6.874);
 V(gold,.017,2.149,.018,-.121,1.119,6.878);
 V(gold,.021,2.115,.023,-.122,1.123,6.175);
 V(gold,.967,.018,.019,-.598,2.167,6.874);
 V(gold,.021,.021,.725,-.121,2.167,6.521);
 rod(bath,glassGold,.012,[-1.011,.913,6.531],[-1.011,2.199,6.531]);
 rod(bath,glassGold,.012,[-1.011,2.195,6.531],[-.69,2.195,6.531]);
 cyl(bath,gold,.127,.018,-.69,2.18,6.531);
 cyl(bath,steel,.119,.012,-.69,2.162,6.531);
 rod(bath,steel,.027,[-1.012,.957,6.414],[-1.012,.957,6.612]);
 cable(bath,steel,.005,[[-1.007,.948,6.612],[-.947,.592,6.668],[-.981,.519,6.77],[-1.001,1.406,6.763]],true);
 rod(bath,glassGold,.015,[-1.013,1.377,6.754],[-.991,1.603,6.754]);
 V(ceramic,.161,.632,.312,-1.002,.365,7.193,.044);
 V(gold,.009,.053,.109,-.915,.575,7.193,.004);
 ell(bath,ceramic,.257,.171,.157,-.788,.283,7.193);
 V(ceramic,.398,.109,.322,-.793,.403,7.193,.049,2);
 ell(bath,ceramic,.219,.023,.163,-.741,.465,7.193);
 V(oak,1.196,.433,.304,-.405,.538,7.716,.008);
 V(natural,1.234,.063,.346,-.411,.783,7.703,.016);
 V(ceramic,.409,.097,.271,-.238,.847,7.678,.048,3);
 V(stone,.331,.009,.221,-.238,.894,7.678,.004);
 cyl(bath,steel,.026,.005,-.239,.898,7.678);
 cable(bath,gold,.012,[[-.231,.813,7.853],[-.231,1.047,7.853],[-.231,1.097,7.824],[-.231,1.097,7.73],[-.231,1.066,7.73]],true);
 V(light,.672,.904,.025,-.306,1.57,7.862,.011);
 V(standard(0xabc0c3,.123,.36,.235),.636,.874,.037,-.306,1.573,7.841,.016);
 bouquet(bath,-.866,.816,7.692,.614);
 // Full transverse bed. Headboard, two wall lamps, bolsters and folded slate throw.
 const R=(m,w,h,d,x,y,z,r=0,n=2)=>slab(suite,m,w,h,d,x,y,z,r,n);
 R(oakPale,.059,2.601,2.749,-1.07,1.304,9.74);
 R(walnut,.057,.925,1.422,-1.009,.738,9.668,.021);
 R(sand,.077,.754,1.377,-.966,.834,9.668,.037);
 R(light,.019,.015,1.462,-1.007,1.218,9.668);
 R(rug,1.873,.018,2.298,-.004,.012,9.687,.009,1);
 R(walnut,1.687,.192,1.124,-.041,.117,9.668,.047);
 R(oak,1.82,.178,1.288,-.048,.236,9.668,.061);
 R(cotton,1.818,.202,1.293,-.051,.417,9.668,.091,4);
 R(cotton,1.433,.151,1.327,.144,.536,9.668,.074,4);
 for(const side of [-1,1]){
  const z=9.668+side*.872;
  R(oak,.411,.481,.416,-.79,.282,z,.016);
  R(oakPale,.018,.192,.391,-.58,.405,z,.007);
  R(gold,.016,.008,.117,-.566,.429,z);
  cyl(suite,gold,.098,.023,-.806,.543,z);
  cyl(suite,gold,.012,.221,-.806,.664,z);
  cyl(suite,cream,.093,.164,-.806,.876,z,.142,36);
  cyl(suite,light,.127,.011,-.806,.799,z,.127,36);
  cyl(suite,light,.088,.008,-.806,.953,z);
  const zp=9.668+side*.323;
  R(cotton,.351,.208,.594,-.708,.677,zp,.099,4).rotation.z=-.384;
  R(sea,.241,.179,.347,-.496,.665,9.668+side*.177,.087,3).rotation.z=-.316;
 }
 surface(suite,sea,38,64,(u,v)=>{
  const t=v*2-1,s=max(0,(abs(t)-.813)/.187),cross=Math.sign(t);
  const wave=.009*sin(24*v+2*sin(7*u))+.005*sin(13*u);
  return [.201+.473*u+.012*sin(v*17),.635+wave-.284*s,9.668+cross*(min(.667,abs(t)*.816)+.035*sin(s*PI/2))];
 });
 ao(-.042,.02,9.668,2.09,1.784);
 R(oakPale,2.178,2.584,.042,-.002,1.306,11.092);
 for(let i=0;i<4;i++)R(oak,.503,2.532,.031,-.77+.514*i,1.287,11.053,.008,1);
 for(const x of [-.542,-.49,.49,.541])rod(suite,gold,.006,[x,.813,11.027],[x,1.261,11.027]);
 // Four projecting oak treads on an open champagne stringer.
 const stair=group(steps,1.202,-.009,5.58);
 for(let i=0;i<4;i++){
  const u=.153+i*.298,y=-.239-i*.354;
  slab(stair,oak,.294,.048,.852,u,y,0,.011,1);
  box(stair,gold,.013,.019,.847,u+.146,y+.008,0);
  for(const s of [-1,1]){
   const z=.414*s;box(stair,dark,.27,.033,.029,u,y-.043,z);
   cyl(stair,gold,.015,.026,u,y+.012,z);
  }
 }
 for(const side of [-1,1]){
  const z=side*.428;
  const rail=box(stair,gold,1.724,.072,.032,.597,-.795,z);
  rail.rotation.z=-.867;
  rod(stair,dark,.021,[.019,-.11,z],[.019,-1.442,z]);
  rod(stair,glassGold,.023,[1.131,-1.299,z],[1.131,-1.477,z]);
  box(stair,dark,.104,.039,.041,.024,-1.471,z);
  box(stair,dark,.093,.034,.041,1.131,-1.471,z);
 }
 // Public walking rectangles are in local X,Z before any exterior mirroring.
 const walk={"start":[0.746,5.58],"stairs":[1.199,2.409,5.135,6.025],"blocks":[[-1.111,-0.085,0.481,2.069],[-0.947,0.124,0.087,0.506],[-0.947,0.124,2.19,2.465],[-0.659,-0.14,-0.568,-0.094],[0.305,0.628,-0.101,0.231],[0.401,0.964,1.088,1.572],[0.497,0.868,0.961,1.704],[-0.947,-0.013,2.06,2.194],[-1.114,-0.492,3.014,6.049],[0.118,1.029,3.328,4.002],[0.339,0.812,2.975,3.465],[0.339,0.812,3.862,4.345],[-1.105,0.295,6.056,6.163],[0.202,0.318,6.16,6.88],[0.209,0.316,7.596,7.945],[-1.093,-0.096,6.164,6.885],[-1.092,-0.532,7.019,7.351],[-1.094,0.21,7.528,7.929],[-1.108,0.299,7.885,8.369],[-1.09,-0.57,8.574,9.006],[-1.089,0.851,9.004,10.332],[-1.09,-0.57,10.34,10.77],[-1.118,1.112,11.014,11.164]]};
 for(const g of [shell,roof,living,dining,galley,bath,suite,glass,door,washDoor,stair,contact]){
  pack(g);
  for(const obj of g.children){
   if(obj.material?.transparent)obj.castShadow=false;
   if(obj.material===soft){obj.receiveShadow=false;obj.renderOrder=2}
  }
 }
 function setOpen(t,facade=false){
  t=clamp(Number(t)||0);
  const a=ease((t-.034)/.873);
  door.position.z=facade?0:-.883*a;
  washDoor.position.z=facade?0:-.763*ease((t-.201)/.775);
  stair.visible=t>.035;stair.scale.set(max(.001,a),max(.001,a),1);
 }
 function cut(on){roof.visible=!on}
 setOpen(0);
 const views=[
  {name:'海景長窗',eye:[11.793,3.254,-4.192],look:[0,2.571,4.604],fov:31},
  {name:'客廳',eye:[.73,2.761,2.889],look:[-.181,2.358,1.198],fov:76},
  {name:'廚房',eye:[.886,2.893,5.872],look:[-.532,2.689,4.267],fov:74},
  {name:'衛浴',eye:[.48,2.962,7.23],look:[-.599,2.737,7.025],fov:88},
  {name:'臥房',eye:[.982,2.891,8.502],look:[-.299,2.353,9.773],fov:78},
  {name:'餐區',eye:[-.309,2.914,5.007],look:[.442,2.254,3.472],fov:73}
 ];
 return {setOpen,views,cut,walk};
}
