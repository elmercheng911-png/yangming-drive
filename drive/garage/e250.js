// 2017 W213 E 250 Avantgarde, pre-facelift saloon. World units metres.
// Reference dimensions: Mercedes-Benz press kit https://presse.mercedes-benz.at/news-die-neue-e-klasse?id=43766
// and MY17 owner's manual pp.463–464. 4.923 × 1.852 × 1.474 m, axle spacing 2.939.
// Five-spoke wheels, grille and lamp outlines interpreted from E 250 Avantgarde
// launch photographs, AutoPro.vn (Feb 2017) & paultan.org (Apr 2017).
// No logo, scanned geometry or third-party texture data. Options are illustrative.
import * as T from '../vendor/three.module.min.js';
import {roundPart} from './actrosCab.js';
import {sedanOptics} from './sedanOptics.js';
import {mobile} from '../mobile.js';
import {cabin213} from './e250Interior.js';

const {abs,sin,cos,min,max,PI,sqrt,exp}=Math;
const C=x=>min(1,max(x,0)),sq=x=>x*x,S=x=>C(x)**2*(3-2*C(x)),mix=(a,b,t)=>a+(b-a)*t;
const WB=2.939,A=WB/2,front=-2.3215,aft=2.6015,R=.339;
const trace=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function spline(rows,x){
 let j=1;while(j<rows.length-1&&rows[j][0]<x)j++;
 const a=rows[j-1],b=rows[j],l=rows[max(0,j-2)],r=rows[min(rows.length-1,j+1)];
 const d=b[0]-a[0],t=C((x-a[0])/d);
 return a.slice(1).map((p,i)=>{
  const k=i+1;
  return mix(p,b[k],S(t))+t*(1-t)*d*((1-t)*(b[k]-l[k])/(b[0]-l[0])-t*(r[k]-p)/(r[0]-a[0]));
 });
}
function fiveSpoke(parent,s,z,M,H,bright,alloy,deep){
 const {group,surface,line,box,mesh,pack}=H;
 const hub=group(parent,s*(z<0?.81:.813),R,z),rim=group(hub),caliper=group(hub);
 function polar(a,r,d){return [s*d,r*cos(a),r*sin(a)]}
 function shell(m,rows,n=56){
  return surface(rim,m,n,rows.length-1,(u,v,i,j)=>polar(2*PI*u,...rows[j]));
 }
 shell(M.rubber,[[.221,-.097],[.306,-.102],[.325,-.095],[R,-.078],[R,-.055],[.334,-.051],[R,-.048],[R,-.02],[.334,-.016],[R,-.013],[R,.011],[.334,.015],[R,.018],[R,.048],[.335,.051],[R,.055],[R,.079],[.331,.092],[.321,.102],[.278,.112],[.237,.105],[.226,.1]]);
 shell(deep,[[.303,.109],[.305,.109],[.305,.106],[.305,.101]]);
 shell(alloy,[[.214,-.091],[.211,.087],[.221,.101],[.23,.102]]);
 shell(bright,[[.222,.1],[.228,.107],[.234,.107],[.237,.104]]);
 shell(M.rotor,[[.044,.017],[.159,.017],[.165,.02],[.16,.033],[.062,.033]],40);
 shell(deep,[[.001,.031],[.079,.031],[.072,.056],[.061,.072]]);
 shell(alloy,[[.001,.07],[.045,.08],[.059,.075],[.075,.046]]);
 shell(bright,[[.025,.081],[.031,.082],[.031,.079]]);
 shell(deep,[[.001,.082],[.026,.082],[.026,.079]]);
 // Asymmetric pockets behind cast spokes, five stud sleeves and machined lips.
 for(let i=0;i<5;i++){
  const a=i*PI*.4;
  const spoke=(u,t,depth=0)=>{
   const angle=a+-.021*sin(t*PI)+(.912-.501*S(t/.65)+.068*S((t-.8)/.2))*(u-.5);
   return polar(angle,.04+.184*t,.078-.008*cos(t*PI)+.018*sin(t*PI)-.008*(2*u-1)**2+depth);
  };
  surface(rim,alloy,6,9,spoke2);
  function spoke2(u,t){return spoke(u,t)}
  surface(rim,bright,5,9,(u,t)=>spoke(.042+u*.823,t,.0017));
  for(const u of [0,1])surface(rim,deep,1,9,(v,t)=>spoke(u,t,-.037*v));
  line(rim,deep,.011,polar(a+PI*.2,.047,.067),polar(a+PI*.2,.047,.08));
  line(rim,bright,.0063,polar(a+PI*.2,.047,.079),polar(a+PI*.2,.047,.082));
 }
 for(let j=0;j<56;j++){
  const a=j*PI/28;
  for(const d of [-1,1])box(rim,deep,.032,.0017,.004,...polar(a,R-.001,d*.068)).rotation.x=a;
 }
 roundPart(H,caliper,alloy,.065,.123,.068,.024,s*.036,.013,-.139);
 pack(rim);pack(caliper);
 return {hub,rim,z,side:s,radius:R};
}
export function makeE250(body,M,H,rear){
 const {mat,mesh,box,line,group,cable,surface,canvasMap,pack}=H;
 const {paint,chrome,black,rubber,head,ruby,brake,led,reverse,mirror,window:glass}=M;
 paint.color.setHex(0x181b21);paint.metalness=.602;paint.roughness=.191;
 paint.clearcoat=.956;paint.clearcoatRoughness=.103;paint.envMapIntensity=1.235;
 const bright=mat(0xb9c0c4,.734,.227),alloy=mat(0x656970,.609,.312),deep=mat(0x111316,.26,.36);
 const joint=mat(0x08090c,.038,.51),smoke=mat(0x1c2732,.59,.155),silver=mat(0x858d93,.813,.22);
 const running=mat(0xcef1ff,.19,.137),lens=mat(0xbfecff,.27,.107);
 running.emissive.setHex(0xd4efff);
 Object.assign(lens,{transparent:true,opacity:.139,depthWrite:false,envMapIntensity:1.45});
 Object.assign(glass,{transparent:true,opacity:.39,depthWrite:false,metalness:.263,roughness:.115});
 const hull=group(body),windows=group(body),wheels=[],arms=[];
 hull.name='W213 | enamel, pressings and optics';
 const tile=(...a)=>roundPart(H,hull,...a);
 const edge=(m,r,p)=>cable(hull,m,r,p);
 const meshGrille=mat(0xffffff,.371,.381);
 meshGrille.map=canvasMap(128,64,(c,w,h)=>{
  c.fillStyle='#060708';c.fillRect(0,0,w,h);
  for(let j=-1;j<=2;j++)for(let i=-1;i<=2;i++){
   const x=i*64+(j&1)*32,y=j*32;
   c.beginPath();for(let k=0;k<7;k++)c.lineTo(x+31*cos(k*PI/3),y+18*sin(k*PI/3));
   c.strokeStyle='#383c3f';c.lineWidth=4;c.stroke();
  }
 });
 meshGrille.map.wrapS=meshGrille.map.wrapT=T.RepeatWrapping;
 meshGrille.map.repeat.set(22,7);meshGrille.bumpMap=meshGrille.map;meshGrille.bumpScale=.0007;
 const form=[[-1.962,.899,.812],[-1.644,.917,.858],[-1.411,.924,.887],[-1.013,.919,.918],[-.712,.913,.933],[.18,.905,.966],[.91,.913,1.007],[1.432,.926,1.028],[1.787,.92,1.019],[2.038,.907,.986],[2.212,.887,.947]];
 const belt=z=>spline(form,z)[1];
 const arch=z=>{const d=abs(abs(z)-A);return d<.374?.338+sqrt(max(0,.374**2-d*d)):.161};
 function skin(z,y,k=0){
  const [w,h]=spline(form,z),t=C((y-.16)/(h-.16));
  const bulge=exp(-sq((abs(z)-A)/.5));
  return w-.042*sq(1-t)-.078*t**6+.007*sin(t*PI*2)-.016*exp(-sq((t-.216)/.063))+.015*exp(-sq((t-.817)/.069))+.004*bulge+k;
 }
 const side=(s,z,y,k=0)=>[s*skin(z,y,k),y,z];
 const bf=()=>-1.962,br=()=>2.212;
 for(const s of [-1,1]){
  for(const a of [-A,A]){
   wheels.push(fiveSpoke(body.parent,s,a,M,H,bright,alloy,deep));
   const flare=(t,r,k)=>{let z=a+r*cos(PI*t),y=.338+r*sin(PI*t);return side(s,z,y,k)};
   surface(hull,rubber,42,1,(u,v)=>flare(u,.373,-.32*v));
   surface(hull,paint,42,4,(u,v)=>flare(u,.373+.034*v,.006*(1-v)+.005*sin(PI*v)));
   edge(joint,.004,trace(44,t=>flare(t,.373,.001)));
   for(const j of [-1,1])surface(hull,rubber,1,1,(u,v)=>side(s,a+j*.374,.157+.182*u,-.292*v));
  }
  for(const [a,b,n,cut] of [[bf(),-A-.374,13],[-A-.374,-A+.374,56,true],[-A+.374,A-.374,69],[A-.374,A+.374,56,true],[A+.374,br(),21]]){
   surface(hull,paint,n,30,(u,v)=>{
    const z=cut?a+(b-a)*(.5-.5*cos(u*PI)):mix(a,b,u);
    return side(s,z,mix(cut?.338+.374*sin(u*PI):.158,belt(z),v));
   });
  }
  for(const [y,m,r] of [[.18,paint,.025],[.211,chrome,.009],[.228,bright,.0025]])edge(m,r,trace(36,t=>{
   let z=mix(-1.08,1.078,t);
   return side(s,z,y+.027*sq(2*t-1),.014);
  }));
  // Door seams slope away from the C-pillar toward the rear wheel.
  for(const seam of [[[-.885,.911],[-.873,.764],[-.847,.44],[-.826,.228]],[[.201,.956],[.208,.811],[.222,.521],[.203,.23]],[[1.317,1.017],[1.324,.939],[1.253,.822],[1.126,.675],[1.056,.528],[1.015,.384],[.979,.248]]]){
   const p=[]; for(let i=1;i<seam.length;i++){const [a,b]=seam[i-1],[c,d]=seam[i];for(let j=0;j<8;j++)p.push(side(s,mix(a,c,j/8),mix(b,d,j/8),.0016))}
   cable(hull,joint,.0034,p,true);
  }
  for(const z of [.049,1.111]){
   const y=belt(z)-.132;
   tile(deep,.021,.043,.176,.01,...side(s,z,y,.001));
   tile(chrome,.031,.021,.173,.009,...side(s,z,y,.017));
   tile(paint,.018,.01,.155,.004,...side(s,z,y+.008,.022));
  }

 }
 // End surfaces wrap to both flanks. All lights share this mapping so the
 // facets, trim, indicators and bumper ducts follow the painted shell.
 function end(f,x,y,k=0){
  const z=f?bf():br(),w=skin(z,y),q=min(1,abs(x)/w);
  const mid=f?front+.061*sq((y-.408)/.42):aft-.063*sq((y-.479)/.501);
  const r=.37*q*q+.19*q**4+.44*(1-sqrt(max(0,1-q**6)));
  return [x,y,mix(mid,z,r)+(f?-k:k)];
 }
 function panel(f,m,rows,k=0,n=46){
  return surface(hull,m,n,rows.length-1,(u,v,i,j)=>{
   const [y,w]=rows[j];return end(f,w*(2*u-1),y,k);
  });
 }
 for(const f of [true,false]){
  const z=f?bf():br(),h=belt(z);
  surface(hull,paint,90,34,(u,v)=>{
   const y=mix(.159,h,v);return end(f,(2*u-1)*skin(z,y),y);
  });
  edge(joint,.0031,trace(50,u=>end(f,1.614*u-.807,f?.448:.563,.003)));
  edge(deep,.019,trace(51,u=>end(f,1.618*u-.809,.171,.009)));
  const y=f?.414:.696;
  tile(joint,.451,.121,.029,.011,...end(f,0,y,.012));
  mesh(hull,M.plate,new T.PlaneGeometry(.425,.105),...end(f,0,y,.031)).rotation.y=f?PI:0;
 }
 // Double horizontal pre-facelift slats, bright grille edge and lower intake.
 const surround=[[.49,.293],[.494,.351],[.519,.38],[.576,.418],[.706,.461],[.731,.455],[.748,.424],[.756,.333],[.761,.145],[.763,.007]];
 panel(true,meshGrille,surround,.009);
 edge(bright,.011,[end(true,-.025,.763,.019),end(true,.025,.763,.019)]);
 panel(true,meshGrille,[[.757,.241],[.763,.151]],.008);
 for(const s of [-1,1]){
  edge(bright,.011,[[0,.49],...surround.map(([y,x])=>[x,y])].map(([x,y])=>end(true,s*x,y,.019)));
  for(const [y,w] of [[.579,.402],[.672,.432]]){
   panel(true,alloy,[[y-.019,w-.009],[y+.019,w]],.021);
   edge(chrome,.006,trace(17,t=>end(true,s*t*w,y+.013,.026)));
   edge(bright,.004,trace(17,t=>end(true,s*t*w,y-.014,.026)));
  }
 }
 panel(true,meshGrille,[[.202,.693],[.219,.768],[.264,.779],[.326,.72],[.345,.609],[.343,.41]],.007);
 edge(chrome,.007,trace(40,u=>end(true,(u*2-1)*.762,.204+.035*(1-S((abs(u-.5)-.252)/.136)),.018)));
 tile(smoke,.118,.051,.017,.008,...end(true,0,.293,.016));
 // W213 double eyebrow headlamp and three-dimensional rear stardust modules.
 for(const s of [-1,1]){
  function lamp(f,u,v,k=0){
   const t=S(v);
   const x=f?mix(.432+.061*t,.842-.024*sq(2*v-1),u):mix(.495-.083*(1-t),.82-.053*sq(2*v-1),u);
   const low=f?.522+.072*u+.066*u**4:.583+.023*u+.049*u**3;
   const high=f?.69+.114*u+.028*sin(PI*u):.849+.047*u-.019*u**4;
   const cut=(f?.78:.88)*u**10;
   return end(f,s*x,mix(low,high,mix(v,.59,cut)),k);
  }
  for(const f of [true,false]){
   surface(hull,f?smoke:ruby,37,16,(u,v)=>lamp(f,u,v,.012));
   surface(hull,lens,37,13,(u,v)=>lamp(f,u,v,.022+.022*sin(u*PI)*sin(v*PI)));
   for(const v of [0,1])edge(joint,.005,trace(26,u=>lamp(f,u,v,.017)));
   for(const u of [0,1])edge(joint,.004,trace(7,v=>lamp(f,u,v,.017)));
  }
  for(let j=0;j<2;j++){
   const start=.017+.367*j;
   const ledArc=trace(21,t=>lamp(true,start+t*(j?.54:.418),.047+.831*(1-(1-t)**2.7),.018));
   edge(bright,.009,ledArc);edge(running,.0058,ledArc.map(([x,y,z])=>[x,y,z-.006]));
   const [x,y,z]=lamp(true,j?.684:.321,j?.432:.394,.017);
   const g=group(body,x,y,z);g.rotation.y=-s*(j?.478:.24);
   mesh(g,chrome,new T.TorusGeometry(.036,.006,8,22));
   mesh(g,black,new T.TorusGeometry(.027,.005,7,22));
   mesh(g,head,new T.SphereGeometry(1,18,10)).scale.set(.026,.025,.014);
   for(let k=0;k<6;k++){
    let a=k*PI/3;
    box(g,alloy,.009,.009,.011,.046*cos(a),.044*sin(a),-.003).rotation.z=a;
   }
   pack(g);
  }
  for(let j=0;j<3;j++){
   const t=.212+j*.286;
   edge(j<1?reverse:brake,.011,trace(24,u=>lamp(false,u*.858+.065,t+.087*sin(u*PI),.018)));
   edge(j<1?silver:led,.0065,trace(24,u=>lamp(false,u*.846+.068,t+.133*sin(u*PI),.018)));
   for(let k=0;k<21;k++){
    const p=lamp(false,.079+.039*k,t-.062+.069*sin(k*PI/20),.018);
    box(hull,j?led:bright,.007,.004,.005,...p).rotation.z=PI/4;
   }
  }
  edge(ruby,.011,trace(16,t=>end(false,s*(.421+.301*t),.442-.015*t,.009)));
  const cutout=trace(34,t=>end(false,s*(.593+.116*cos(t*2*PI)),.228+.041*sin(t*2*PI),.014));
  edge(chrome,.01,cutout);
  surface(hull,deep,34,1,(u,v,i)=>v?cutout[i]:end(false,s*.593,.229,.022));
  edge(joint,.004,[[0,.55],[.277,.55],[.342,.568],[.415,.583],[.499,.85],[.637,.923]].map(([x,y])=>end(false,s*x,y,.006)));
 }
 edge(chrome,.013,trace(36,u=>end(false,1.048*u-.524,.839-.022*sq(2*u-1),.021)));
 edge(chrome,.006,trace(44,u=>end(false,1.489*u-.744,.303-.034*sq(2*u-1),.018)));
 panel(false,deep,[[.171,.783],[.212,.748],[.249,.737],[.299,.445]],.007);
 // Edge-matched upper body. Glass, rails, quarter windows and roof share the
 // same four seam curves. The hood has twin pressed ribs running into the cowl.
 const baseZ=(f,u)=>f?-1.018+.134*u*u:1.944-.165*u*u;
 const roofZ=(f,u)=>f?-.319+.114*u*u:.983-.096*u*u;
 const top=(f,u)=>{
  const z=baseZ(f,u),y=belt(z),w=skin(z,y);
  return [w*u,y+(f?.013:.027)*(1-u*u),z];
 };
 function roof(u,v){
  const z=mix(roofZ(true,u),roofZ(false,u),v),k=2*v-1;
  return [u*(.674+.012*sin(PI*v)),1.474-.048*u*u-.028*u**8-.06*k*k-.014*k**4,z];
 }
 const pane=(f,u,v)=>{
  const a=top(f,u),b=roof(u,f?0:1);
  return [mix(a[0],b[0],v),mix(a[1],b[1],v)+.018*sin(v*PI),mix(a[2],b[2],v)+(f?-.019:.022)*sin(v*PI)];
 };
 const flank=(s,u,v)=>{
  const a=pane(true,s,v),b=pane(false,s,v),z=mix(a[2],b[2],u);
  const w=skin(z,belt(z)),p=roof(s,u);
  return [s*mix(w,abs(p[0]),v),mix(belt(z),p[1],v)+.018*sin(PI*v),z];
 };
 for(const f of [true,false]){
  const l=f?bf():br(),h=belt(l),w=skin(l,h);
  const deck=(u,v)=>{
   const p=end(f,u*w,h),q=top(f,u);
   const z=mix(p[2],q[2],v),k=sin(v*PI);
   const y=mix(h,q[1],v)+k*(f?.011:.018);
   const press=f?.013*exp(-sq((abs(u)-.643+.08*v)/.045)):.005;
   return [mix(p[0],q[0],v)+u*k*(skin(z,belt(z))-mix(w,abs(top(f,1)[0]),v)),mix(y,belt(z),u**8)+k*(press+.024*(1-u*u)),z];
  };
  surface(hull,paint,62,24,(u,v)=>deck(2*u-1,v));
  for(const s of [-1,1])edge(joint,.0033,trace(28,t=>deck(s*(f?.551+.329*t:.711+.203*t),t)));
  surface(windows,glass,46,12,(u,v)=>pane(f,2*u-1,v));
  for(const b of [0,1]){
   const sign=b?-1:1;
   surface(hull,deep,44,2,(u,v)=>pane(f,2*u-1,b+sign*v*.025));
   edge(deep,.007,trace(35,u=>pane(f,2*u-1,b)));
  }
  for(const s of [-1,1]){
   surface(hull,paint,6,17,(u,v)=>pane(f,s*(1-(f?.046:.123)*u),v));
   edge(joint,.007,trace(15,t=>pane(f,s*(f?.954:.877),t)));
  }
 }
 surface(hull,paint,48,19,(u,v)=>roof(2*u-1,v));
 surface(hull,smoke,29,18,(u,v)=>{const [x,y,z]=roof((u*2-1)*.833,.068+.756*v);return [x,y+.003,z]});
 for(const s of [-1,1]){
  surface(windows,glass,58,15,(u,v)=>flank(s,u,v));
  const strip=(m,a,b,k=0)=>{
   surface(hull,m,4,13,(u,v)=>{
    const [x,y,z]=flank(s,mix(a(v),b(v),u),v);return [x+s*k,y,z];
   });
  };
  const leading=v=>.023+.033*v,rearward=v=>.937-.087*v**4;
  strip(paint,()=>0,leading);strip(paint,rearward,()=>1);
  strip(deep,v=>.396+.014*v,v=>.438+.014*v,.005);
  strip(deep,v=>.826-.013*v,v=>.838-.013*v,.004);
  for(const b of [0,1]){
   const layer=u=>b?1-.055-.105*sq(2*u-1)-.176*u**12:.038+.02*u**12;
   surface(hull,paint,42,3,(u,v)=>flank(s,u,mix(b,layer(u),v)));
   edge(deep,.017,trace(42,t=>{const u=.024+.89*t;return flank(s,u,layer(u))}));
   edge(chrome,.007,trace(42,t=>{const u=.024+.89*t,p=flank(s,u,layer(u));p[0]+=s*.014;return p}));
  }
  edge(chrome,.008,trace(24,t=>flank(s,leading(t),.041+.826*t)));
  edge(chrome,.008,trace(24,t=>flank(s,rearward(t),.041+.684*t)));
  const bracket=tile(joint,.136,.055,.087,.022,s*.866,.973,-.69);bracket.rotation.z=.302*s;
  tile(black,.193,.097,.129,.033,s*.934,1.009,-.686,2);
  tile(deep,.175,.084,.029,.013,s*.934,1.009,-.635,2);
  tile(paint,.19,.073,.131,.034,s*.935,1.038,-.691,2);
  tile(bright,.148,.009,.018,.004,s*.947,1.012,-.75);
  const sideMirror=mesh(body,mirror,new T.PlaneGeometry(.151,.073),s*.934,1.01,-.615);
  sideMirror.name=s<0?'960-mirror-L':'960-mirror-R';
  sideMirror.castShadow=sideMirror.receiveShadow=false;
 }
 // The windscreen angle is shallower than a truck. Wipers rotate in its plane.
 for(const x of [-.061,.726]){
  const bearing=group(body,x,.951,-.982+.119*sq(x/.817));
  bearing.rotation.x=1.006;
  const arm=group(bearing);
  line(arm,deep,.005,[0,0,0],[-.369,.026,.006]);box(arm,joint,.555,.013,.012,-.406,.028,.008);
  pack(arm);arms.push(arm);
 }
 box(hull,joint,1.388,.092,3.978,0,.191,.098);
 pack(hull);pack(windows);
 for(const o of hull.children)if(o.material===lens)o.castShadow=false;
 const glaze=H.cabinOccluders(windows,glass);
 const cab=cabin213(body,M,H,rear);
 const renderMirrors=globalThis.cineKm&&!mobile?sedanOptics(body):undefined;
 let wipe=0;
 function update(state){
  const {view=0,dt=0,env={}}=state;
  glaze(view);cab.update(state);
  running.emissiveIntensity=env.lights?2.05:.46;
  const wet=(env.rain||0)>.04&&(env.sunCover||0)<.7;
  if(wet||wipe>0){
   wipe+=dt*(.62+(env.rain||0)*.59);
   if(wipe>=1)wipe=wet?wipe%1:0;
  }
  for(const arm of arms)arm.rotation.z=-.011-.722*(1-cos(2*PI*wipe));
 }
 return {wheels,eye:[-.362,1.206,.167],front:[0,1.114,-1.11],eyePitch:-.198,frontPitch:-.123,wheelbase:WB,track:1.623,renderMirrors,update};
}
