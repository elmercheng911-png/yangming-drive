// M5 G90. Metre space, axle centre z = ±1.503, nominal 5096 × 1970 × 1510.
// Original section and lighting meshes derived from public dimensions.
import * as T from '../vendor/three.module.min.js';
const {cos,sin,PI,abs,sqrt,max,min,hypot}=Math;
const K=[-1,1],TAU=2*PI;
function profile(stations,t){
 const k=stations.findIndex(p=>p[0]>=t);
 if(k<=0)return (k<0?stations.at(-1):stations[0]).slice(1);
 const b=stations[k],a=stations[k-1],c=stations[max(0,k-2)],d=stations[min(stations.length-1,k+1)];
 const r=(t-a[0])/(b[0]-a[0]),s=1-r;
 return a.slice(1).map((v,j)=>{
  j++;const p=(b[j]-c[j])/(b[0]-c[0])*(b[0]-a[0]),q=(d[j]-a[j])/(d[0]-a[0])*(b[0]-a[0]);
  return v*s*s*(1+2*r)+b[j]*r*r*(3-2*r)+p*r*s*s-q*r*r*s
 })
}
export function makeM5(body,M,H,rear){
 const {group,mesh,box,mat,cable,line,ell,surface,pack}=H;
 const {black,trim,chrome,paint,led,brake,head,reverse,rubber}=M;
 const metal=mat(0x6d7781,.88,.23),piano=mat(0x090c11,.49,.158),alc=mat(0x242729,.03,.8),red=mat(0xad241b,.37,.27),ivory=mat(0xcbbfac,.07,.54),blau=mat(0x037daf,.53,.21);
 const day=mat(0xdde8ef,.18,.13);day.emissive.set(0xb1e3ff);day.emissiveIntensity=1.25;
 const glass=new T.MeshPhysicalMaterial({color:0x587384,roughness:.1,metalness:.34,clearcoat:.98,transparent:true,opacity:.36,side:T.DoubleSide,depthWrite:false});
 const redLens=glass.clone();redLens.color.setHex(0xd20d1c);redLens.opacity=.54;
 const bodywork=group(body),windows=group(body),trimwork=group(body);
 const circ=(g,m,x,y,z,r,t,rot=0,n=44)=>{const ring=mesh(g,m,new T.TorusGeometry(r,t,8,n),x,y,z);ring.rotation.y=rot;return ring};
 const disc=(g,m,r,d,x,y,z)=>{const o=mesh(g,m,new T.CylinderGeometry(r,r,d,48,1),x,y,z);o.rotation.z=PI/2;return o};
 function wheel(sign,z){
  const rear=z>0,r=rear?.371:.36,depth=rear?.295:.285;
  const hub=group(body.parent,.837*sign,r,z),rim=group(hub),t=group(rim),calliper=group(hub);
  t.scale.x=sign;
  surface(t,rubber,72,12,(u,v)=>{
   const a=u*TAU,q=(v-.5)*2,R=r-.017*q**8;
   return [q*depth/2,R*sin(a),R*cos(a)]
  });
  for(const side of K){
   surface(t,rubber,64,7,(u,v)=>{const R=r-.017-v*(r-.277);return [side*(depth*.5+.008*sin(PI*v)),R*sin(TAU*u),R*cos(TAU*u)]});
   circ(t,trim,side*depth*.51,0,0,r-.036,.002,PI/2)
  }
  for(let j=-2;j<=2;j++)circ(t,black,j*.045,0,0,r-.001,.0022,PI/2,70);
  for(let j=0;j<54;j++){
   const a=j*TAU/54;
   for(const d of K)line(t,black,.0017,[d*.045,r*sin(a),r*cos(a)],[d*.127,(r-.003)*sin(a+.045*d),(r-.003)*cos(a+.045*d)])
  }
  disc(t,piano,.26,.204,-.03,0,0);disc(t,metal,.206,.034,.078,0,0);
  disc(t,trim,.114,.04,.08,0,0);
  for(let j=0;j<36;j++)for(let rad of [.142,.168,.192])disc(t,black,.004,.003,.095,cos(j*PI/18+rad*6)*rad,sin(j*PI/18+rad*6)*rad);
  box(calliper,red,.082,.175,.077,sign*.071,.015,.173);
  const face=depth*.5;
  circ(t,chrome,face-.006,0,0,.259,.011,PI/2);
  circ(t,piano,face-.003,0,0,.243,.011,PI/2);
  for(let j=0;j<5;j++){
   const a=j*TAU/5;
   for(const d of K){
    const shape=[[.043,d*.01],[.098,d*.009],[.191,d*.057],[.25,d*.088],[.246,d*.105],[.144,d*.067],[.076,d*.037],[.039,d*.025]];
    const geo=new T.ExtrudeGeometry(new T.Shape(shape.map(([r,y])=>new T.Vector2(r,y))),{depth:.021,bevelThickness:.002,bevelSize:.002,bevelSegments:2,steps:1});
    const o=mesh(t,metal,geo,face-.023,0,0);o.rotation.order='XYZ';o.rotation.y=PI/2;o.rotation.x=a;
    line(t,chrome,.004,[face,.081*sin(a)+d*.017*cos(a),-.081*cos(a)+d*.017*sin(a)],[face,.235*sin(a)+d*.09*cos(a),-.235*cos(a)+d*.09*sin(a)])
   }
   disc(t,chrome,.009,.009,face,.046*cos(a),.046*sin(a))
  }
  disc(t,trim,.06,.043,face-.022,0,0);disc(t,piano,.033,.008,face+.004,0,0);
  pack(t);
  return {hub,rim,z,side:sign,radius:r}
 }
 const wheels=[-1.503,1.503].flatMap(z=>K.map(d=>wheel(d,z)));
 const sections=[[-2.489,.761,.756,.764],[-2.404,.879,.807,.806],[-2.05,.95,.881,.853],[-1.51,.98,.954,.915],[-1.13,.961,.987,.942],[-.91,.941,1.017,.951],[-.23,.922,1.013,.952],[.52,.927,1.033,.978],[1.19,.966,1.067,1.014],[1.52,.985,1.083,1.036],[1.88,.952,1.087,1.022],[2.34,.936,1.054,1.007],[2.54,.846,1.005,.941]];
 const skin=z=>profile(sections,z), arch=z=>{const d=abs(abs(z)-1.503);return d>.443?.203:.232+sqrt(max(0,.443**2-d*d))+.142*min(1,(.443-d)*25)};
 const point=(d,z,y,bias=0)=>{const [w,t,b]=skin(z);const q=max(0,min(1,(y-.2)/(b-.2)));return [d*(w-.027+.03*sin(q*PI*.79)-.014*sin(q*PI*2)+bias),y,z]};
 for(const [a,c,l,r] of [[-2.489,-.965,-1,1],[1.793,2.54,-1,1],[-.965,1.793,-1,-.852],[-.965,1.793,.852,1]])surface(bodywork,paint,48,54,(u,v)=>{
  const z=a+(c-a)*v,[w,t,b]=skin(z),f=l+u*(r-l);
  const crown=(t-b)*abs(f)**4;
  return [w*f,t-crown+.012*Math.exp(-((abs(f)-.65)**2)*620)*max(0,min(1,(-.52-z)*2)),z]
 });
 box(trimwork,black,1.6,.108,4.48,0,.222,0);
 for(const d of K){
  surface(bodywork,paint,216,18,(u,v)=>{const z=-2.489+5.029*u,[w,t,b]=skin(z),y=arch(z)+(b-arch(z))*v;
   const p=point(d,z,y);p[0]=p[0]*(1-v**8)+d*w*v**8;return p
  });
  for(const z0 of [-1.503,1.503]){
   surface(trimwork,rubber,48,6,(u,v)=>{const z=z0-.44+.88*u,p=point(d,z,arch(z)-.008);p[0]-=d*.43*v;return p});
   const border=Array.from({length:49},(_,j)=>{const z=z0-.443+.886*j/48;return point(d,z,arch(z)+.006,.003)});
   cable(trimwork,paint,.013,border)
  }
  for(const [z,ty]of [[-1.015,.91],[.205,.971],[1.231,1.021]]){
   const back=z>.7;
   cable(trimwork,piano,.004,[[back?.947:z,.219],[back?1.015:z-.013,.483],[back?1.211:z-.014,.795],[z,ty]].map(([x,y])=>point(d,x,y,.002)),true)
  }
  for(const z of [-.03,1.015]){
   const y=.853+.038*z,p=point(d,z,y,.004);
   ell(trimwork,piano,.009,.021,.10,...p);box(trimwork,paint,.018,.022,.143,p[0]+.005*d,y-.003,z)
  }
  for(const z of [-.944,-.92,-.896])line(trimwork,black,.007,point(d,z,.68,.006),point(d,z+.044,.727,.006));
  cable(trimwork,paint,.014,[-.96,-.46,.1,.91].map(z=>point(d,z,.357,.009)),true);
  box(trimwork,piano,.137,.081,2.11,d*.923,.18,0);
  line(trimwork,metal,.011,[d*.979,.189,-1.023],[d*.98,.198,1.032]);
  if(d===1){const pts=[];for(let i=0;i<=32;i++)pts.push(point(d,1.736+.124*cos(TAU*i/32),.906+.083*sin(TAU*i/32),.006));cable(trimwork,black,.003,pts)}
 }
 // Compound greenhouse sections including split quarter windows and roof crown.
 const roof=[[-1.032,.837,1.009],[-.41,.745,1.402],[-.213,.728,1.466],[.29,.72,1.501],[.85,.716,1.473],[1.236,.737,1.397],[1.90,.832,1.084]];
 const panel=(g,m,a,b)=>surface(g,m,42,24,(u,v)=>{const z=a+(b-a)*v,[w,y]=profile(roof,z),t=2*u-1;return [w*t,y+.008-.041*t**4,z]});
 panel(windows,glass,-1.022,-.317);panel(bodywork,piano,-.317,1.083);panel(windows,glass,1.083,1.91);
 for(const d of K){
  const green=(z,v,off=0)=>{const [w,y]=profile(roof,z),t=skin(z)[1]-.03;return [d*((.864+.018*z)*(1-v)+w*v+.012*sin(v*PI)+off),t*(1-v)+(y-.036)*v,z]};
  for(const [a,b,m]of [[-1.028,-.81,paint],[-.81,.17,glass],[.17,.283,piano],[.283,1.09,glass],[1.09,1.14,piano],[1.14,1.418,glass],[1.418,1.90,paint]]){
   surface(m===glass?windows:bodywork,m,21,8,(u,v)=>green(a+u*(b-a),v));
  }
  for(const [h,m,r]of [[0,piano,.025],[1,paint,.032],[.961,piano,.013]]){
   cable(trimwork,m,r,Array.from({length:46},(_,j)=>green(-1.01+2.90*j/45,h,.009)))
  }
  cable(trimwork,piano,.014,[green(1.402,1),green(1.428,.48),green(1.355,.069),green(1.211,.02)],true);
  line(trimwork,piano,.037,[d*.863,1.023,-.73],[d*1.027,1.102,-.68]);
  ell(trimwork,piano,.133,.066,.08,d*1.011,1.114,-.718);
  ell(trimwork,paint,.139,.045,.081,d*1.013,1.138,-.723);
  ell(trimwork,piano,.111,.047,.017,d*1.018,1.113,-.635);
  line(trimwork,chrome,.006,[d*.935,1.119,-.786],[d*1.105,1.116,-.78]);
  box(trimwork,piano,.017,.023,1.153,d*.652,1.462,.337);
 }
 ell(trimwork,piano,.043,.048,.087,0,1.479,.872);
 // Grille and lamp optics. Duct lips are separate from the lamellae.
 const nose=(x,h)=>-2.505+.187*abs(x)**3-.022*sin(h*PI);
 const tail=x=>2.556-.161*abs(x)**4;
 for(const sign of K){
  const fn=sign<0?nose:tail;
  surface(bodywork,paint,60,25,(u,v)=>{const x=(2*u-1)*.918,y=.177+v*((sign<0?.785:.994)-.18);
   return [x,y,fn(x,y)+sign*(-.032*(1-v)**3-.013*v**3)]});
  ell(trimwork,piano,.921,.055,.166,0,.174,sign<0?-2.388:2.392)
 }
 function plane(m,x0,x1,y0,y1,fn,off=0,t=0){
  return surface(trimwork,m,16,6,(u,v)=>{const x=x0+u*(x1-x0),y=y0+v*(y1-y0)+u*t;return [x,y,fn(x,y)+off]})
 }
 for(const d of K){
  const front=(x,y,r=-.037)=>[d*x,y,nose(x,y)+r];
  const border=[[.011,.711],[.069,.742],[.343,.733],[.41,.682],[.361,.484],[.261,.469],[.058,.478],[.014,.527],[.011,.711]];
  const surround=(points,m,r,f=front)=>cable(trimwork,m,r,points.map(c=>f(...c)),true);
  plane(piano,d*.019,d*.382,.484,.721,nose,-.021);
  surround(border,piano,.024);surround(border,metal,.009,(x,y)=>front(x,y,-.056));
  for(let i=0;i<10;i++){const x=.041+i*.034;line(trimwork,trim,.008,front(x,.50),front(x+.01,.721))}
  for(const y of [.553,.579,.608])line(trimwork,black,.007,front(.037,y,-.044),front(.378,y,-.044));
  const lens=[[.389,.703],[.527,.74],[.878,.799],[.923,.727],[.859,.613],[.523,.596],[.416,.63],[.389,.703]];
  surface(trimwork,piano,28,7,(u,v)=>front(.393+u*.52,.607+.033*u+.128*v+.046*v*u,-.022));
  surround(lens,piano,.012);
  for(let i=0;i<2;i++){
   const X=.498+i*.166;
   ell(trimwork,metal,.067,.038,.019,...front(X+.024,.674+i*.03,-.037));
   ell(trimwork,head,.047,.023,.017,...front(X+.024,.676+i*.03,-.055));
   cable(trimwork,day,.012,[[X-.052,.689+i*.03],[X-.013,.63+i*.021],[X+.087,.634+i*.021],[X+.131,.687+i*.036]].map(([x,y])=>front(x,y,-.075)))
  }
  plane(glass,d*.413,d*.907,.595,.731,nose,-.084,.051);
  const intake=[[.06,.19],[.167,.371],[.372,.44],[.546,.414],[.627,.223],[.518,.183],[.06,.19]];
  plane(piano,0,d*.557,.182,.388,nose,-.031);
  surround(intake,piano,.021);
  for(let i=0;i<8;i++)line(trimwork,trim,.006,front(.04,.22+.022*i,-.047),front(.509,.211+.022*i,-.047));
  plane(black,d*.641,d*.894,.249,.537,nose,-.047,-.023);
  surround([[.665,.237],[.638,.476],[.825,.557],[.911,.448],[.866,.259],[.665,.237]],piano,.019,(x,y)=>front(x,y,-.065));
  for(let i=0;i<4;i++)line(trimwork,trim,.012,front(.68+i*.044,.26,-.062),front(.738+i*.043,.501,-.062));
  line(trimwork,paint,.035,front(.61,.215),front(.437,.454));
  const back=(x,h,o=.029)=>[d*x,h,tail(x)+o];
  plane(piano,d*.224,d*.916,.749,.872,tail,.025,.047);
  plane(redLens,d*.24,d*.91,.746,.876,tail,.053,.048);
  for(const [y,m] of [[.861,led],[.803,brake]]){
   cable(trimwork,m,.014,[[.244,y],[.539,y+.006],[.625,y+.034],[.829,y+.044],[.922,y+.007]].map(([x,h])=>back(x,h,.055)),true)
  }
  line(trimwork,reverse,.011,back(.354,.781,.055),back(.566,.792,.055));
  cable(trimwork,black,.007,[back(.576,.941),back(.568,.736),back(.493,.568),back(.059,.574)],true);
  cable(trimwork,piano,.021,[back(.03,1.038,.014),back(.56,1.032,.014),back(.824,1.013,.014)],true);
  plane(piano,0,d*.875,.137,.385,tail,.022);
  for(const x of [.621,.737]){
   const z=tail(x)+.054;
   circ(trimwork,metal,d*x,.259,z,.056,.007);circ(trimwork,piano,d*x,.259,z-.008,.049,.009);
   mesh(trimwork,black,new T.CircleGeometry(.049,28),d*x,.259,z-.011)
  }
  line(trimwork,led,.013,back(.719,.453),back(.862,.479))
 }
 for(let i=-3;i<=3;i++)box(trimwork,trim,.014,.164,.31,i*.122,.194,2.468);
 box(trimwork,piano,.465,.133,.026,0,.681,2.577);box(trimwork,M.plate,.406,.112,.025,0,.683,2.597);
 box(trimwork,piano,.384,.096,.029,0,.437,-2.578);
 // Cockpit: curved two-pane screen, light strip, wheel, console, seats.
 const cab=group(body),steerWheel=group(cab,-.386,.844,-.353);
 for(const d of K){
  const x=.394*d;
  for(const z of [.348,1.102]){
   const c=group(cab,x,0,z);
   ell(c,black,.267,.119,.267,0,.434,0);
   const seat=ell(c,alc,.262,.357,.113,0,.766,.199);seat.rotation.x=.2;
   for(const q of K){
    ell(c,alc,.07,.285,.127,.194*q,.74,.164);
    cable(c,ivory,.003,[[q*.18,.482,.076],[q*.182,.725,.035],[q*.171,.997,.09]],true)
   }
   ell(c,black,.136,.132,.071,0,1.164,.25);
   pack(c)
  }
  box(cab,alc,.119,.399,1.75,d*.83,.722,.089);
  for(const y of [.895,.904])line(cab,metal,.002,[d*.767,y,-.471],[d*.767,y,.285]);
  line(cab,chrome,.011,[d*.77,.865,-.23],[d*.758,.851,-.123]);
  line(cab,blau,.009,[d*.778,.923,-.459],[d*.782,.913,.278])
 }
 box(cab,alc,1.56,.172,.32,0,.827,-.836);
 box(cab,black,1.661,.292,.293,0,.765,-.641);
 ell(cab,alc,.864,.055,.267,0,.918,-.692);
 box(cab,piano,1.593,.142,.094,0,.848,-.466);
 line(cab,blau,.009,[-.754,.869,-.412],[.767,.862,-.412]);
 for(let i=-6;i<=6;i++)box(cab,metal,.176,.004,.042,.549,.791+i*.006,-.403);
 box(cab,alc,.322,.285,.788,0,.502,-.025);
 box(cab,piano,.268,.037,.506,0,.65,-.115);
 mesh(cab,chrome,new T.CylinderGeometry(.051,.051,.027,42),.047,.681,-.118);
 box(cab,black,.079,.073,.042,-.054,.681,-.184);
 for(let i=0;i<5;i++)box(cab,i===1?red:metal,.045,.013,.027,.107,.673,-.232+i*.046);
 for(const d of K){
  line(cab,black,.012,[-.394,.88,-.385],[-.38+d*.214,.93,-.308]);
  line(steerWheel,metal,.018,[d*.029,-.011,0],[d*.115,-.104,-.008]);
  box(steerWheel,piano,.105,.047,.023,d*.108,-.011,0);
  for(let j=0;j<3;j++)box(steerWheel,chrome,.015,.012,.006,d*(.078+j*.024),-.008,.015);
  box(steerWheel,red,.034,.019,.014,d*.122,.038,-.008)
 }
 circ(steerWheel,black,0,0,0,.172,.019,0,72);circ(steerWheel,alc,0,0,.013,.168,.006);
 ell(steerWheel,black,.084,.064,.042,0,-.008,0);
 circ(steerWheel,chrome,0,.002,.043,.021,.002);
 steerWheel.rotation.x=-.293;pack(steerWheel);
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=320;
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const readout=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});
 const screen=group(cab,-.214,1.031,-.566);
 screen.rotation.x=-.175;
 box(screen,piano,.824,.172,.021,0,0,-.023);
 surface(screen,readout,36,2,(u,v)=>[.795*(u-.5),.145*(v-.5),.024*(u-.5)**2]);
 let last='';
 function instrument(speed,gear,rpm){
  const k=Math.round(abs(speed)*3.6),rev=Math.floor((rpm||800)/100),key=k+'/'+gear+'/'+rev;
  if(key===last)return;last=key;
  ctx.fillStyle='#060b10';ctx.fillRect(0,0,1536,320);
  for(let i=0;i<74;i++){
   ctx.fillStyle=i<rev?(i<54?'#22a3fa':'#fa4b35'):'#213142';
   ctx.fillRect(56+i*8.96,119-68*sin(i/74*PI),6,i%10?17:29)
  }
  const text=(t,x,y,f,c='#f1f6fa')=>{ctx.fillStyle=c;ctx.font='600 '+f+'px Arial';ctx.fillText(t,x,y)};
  text(k,294,158,89);text('km/h',318,190,23);text('D '+Math.max(1,gear||1),529,145,40);text('M  HYBRID',73,206,25,'#7eb9ff');
  text('ROAD',66,286,21);text('ENERGY FLOW',838,77,35);
  for(let i=0;i<33;i++){
   ctx.fillStyle=i<24?'#5bdaf5':'#344e57';ctx.fillRect(840+17*i,125,12,38)
  }
  text('eDRIVE',841,228,25,'#73d9ff');text('21.0 °C             AUTO             21.0 °C',841,292,23);
  map.needsUpdate=true
 }
 instrument(0,1,860);
 for(const d of K){
  const side=mesh(body,M.mirror,new T.PlaneGeometry(.186,.083),d*1.021,1.118,-.612);side.rotation.y=-d*.195;side.name='960-mirror-'+(d<0?'L':'R')
 }
 const wipers=K.map(d=>{const o=group(body,d*.355,1.004,-.977);line(o,black,.006,[0,0,0],[-.205,.015,0]);line(o,black,.011,[-.451,.018,0],[.063,.018,0]);o.rotation.x=.625;return o});
 let t=0;
 pack(cab);pack(bodywork);pack(trimwork);pack(windows);
 return {eye:[-.386,1.226,.146],eyePitch:-.212,front:[0,1.13,-1.104],frontPitch:-.138,wheels,wheelbase:3.006,track:1.674,
 update({dt,speed,rpm,gear,steer,env,view}){
   windows.visible=view!==1;steerWheel.rotation.z=-steer*5;
   if(view===1||env.studio)instrument(speed,gear,rpm);
   if(env.rain>.05||t%TAU>.03)t+=dt*(2.5+env.rain*4);
   if(env.rain<.05&&t%TAU<.15)t=0;
   for(const o of wipers)o.rotation.z=-.66*(1-cos(t))
 }};
}
