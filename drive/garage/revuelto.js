// Revuelto • hand-authored metric geometry, not an OEM scan.
// Lamborghini 2024 LB744 brochure pp.30–32. Origin midway between the
// axles; vehicle points down -Z. Exterior 4.947 × 2.033 × 1.160 m, wheel
// centres 1.720 / 1.701 m. Overhang split, spline stations and creases
// interpreted from photos. The glass, DRLs and gauge faces are original.
import * as T from '../vendor/three.module.min.js';
import {driver} from './revueltoCockpit.js';
import {sedanOptics} from './sedanOptics.js';
import {mobile} from '../mobile.js';
const {sin,cos,PI,abs,max,min,sqrt}=Math,sides=[-1,1],tau=PI*2;
const C=t=>min(1,max(0,t)),mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function interp(rows,z){
 let k=1;while(k<rows.length-1&&rows[k][0]<z)k++;
 const a=rows[k-1],b=rows[k];return blend(a,b,C((z-a[0])/(b[0]-a[0])));
}
// Flat triangles only for genuine planar panels. Lofted panels elsewhere.
export function panel(H,g,m,p){
 const a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3();
 for(let i=0;i<p.length;i++)v.add(a.fromArray(p[i]).cross(b.fromArray(p[(i+1)%p.length])));
 const k=abs(v.x)>abs(v.z)?(abs(v.x)>abs(v.y)?0:1):(abs(v.z)>abs(v.y)?2:1);
 const u=p.map(q=>new T.Vector2(q[(k+1)%3],q[(k+2)%3]));
 const geo=new T.BufferGeometry(),index=T.ShapeUtils.triangulateShape(u,[]).flat();
 geo.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(u.flatMap(q=>[q.x,q.y]),2));
 geo.setIndex(index);geo.computeVertexNormals();return H.mesh(g,m,geo);
}
function roller(body,M,H,get,side,front){
 const {group,box,mesh,mat,line,surface,pack}=H;
 const {trim,black,rubber,chrome,paint}=M;
 const {carbon,rotor,milled,polish,vent}=get;
 const z=front?-1.3895:1.3895,radius=front?.34675:.3702,B=front?.254:.2667,
 half=front?.1325:.166,track=front?.86:.8505;
 const hub=group(body.parent,track*side,radius,z),rim=group(hub);
 hub.name=front?'265/35 ZR20':'345/30 ZR21';
 const turn=(m,rows,n=52)=>surface(rim,m,n,rows.length-1,(u,v,i,j)=>{
  const [x,r]=rows[j];return [x*side,r*cos(tau*u),r*sin(tau*u)];
 });
 const profile=[[.74,B-.005],[.95,B+.005],[.998,B+.034],[1,radius-.039],[.968,radius-.015],[.904,radius-.004],[.829,radius]];
 const crown=profile.map(([x,r])=>[-half*x,r]);
 for(const t of [-.49,-.173,.135,.496])crown.push([half*t-.004,radius],[half*t-.003,radius-.008],[half*t+.003,radius-.008],[half*t+.004,radius]);
 crown.push(...profile.slice().reverse().map(([x,r])=>[half*x,r]));
 turn(rubber,crown);
 for(const r of [B+.021,B+.032,radius-.032])turn(black,[[half*.996,r-.002],[half+.001,r],[half*.996,r+.002]]);
 for(let i=0;i<47;i++)for(const s of sides)surface(rim,black,1,3,(u,v,k,j)=>{
  const a=(i+.02*u+.034*j)*tau/47,r=[radius+.0007,radius+.0007,radius-.0026,radius-.01][j];
  return [half*s*[.51,.762,.9,.947][j],r*cos(a),r*sin(a)]
 });
 turn(carbon,[[-half,B+.003],[-half,B-.015],[half*.94,B-.015],[half*.972,B-.008],[half*.978,B+.004]]);
 turn(milled,[[half*.948,B-.003],[half*.985,B],[half*.98,B+.005]]);
 const rd=front?.205:.195;
 turn(rotor,[[half-.073,.096],[half-.073,rd],[half-.04,rd],[half-.04,.091]]);
 turn(trim,[[half-.047,.116],[half-.039,.11],[half-.033,.078],[half-.02,.066],[half-.017,0]]);
 for(let i=0;i<27;i++)for(let j=0;j<3;j++){
  const a=tau*(i+j*.16)/27,r=rd-.014-j*.024;
  mesh(rim,vent,new T.CircleGeometry(.0035,7),side*(half-.039),r*cos(a),r*sin(a)).rotation.y=PI/2;
 }
 // The brake caliper steers with the knuckle but stays fixed when spinning.
 const cal=group(hub,side*(half-.065),.026,front?.159:-.148);
 cal.rotation.x=front?-.19:.22;
 for(const y of [-.048,0,.048])H.ell(cal,paint,.04,.048,.042,0,y,0);
 box(cal,paint,.072,.116,.079);
 for(let i=0;i<4;i++)box(cal,black,.005,.003,.041,.041*side,(i-1.5)*.017,0);
 pack(cal);
 // Split Y forged spokes with the milled perimeter on the outward face.
 const point=(d,y,t,a)=>[side*(half+d),y*cos(a)-t*sin(a),y*sin(a)+t*cos(a)];
 for(let i=0;i<5;i++){
  const a=tau*i/5;
  for(const s of sides){
   const rows=[[.036,.0,.029,-.016],[.078,.011,.022,-.008],[.131,.036,.015,.0],[B*.749,.064,.014,-.002],[B*.92,.091,.022,-.005]];
   const q=(j,d,b=0)=>{const [y,t,w,f]=rows[j];return point(f+b,y,s*(t+d*w),a)};
   surface(rim,carbon,4,4,(u,v,k,j)=>q(j,[-1,-1,-.51,1,1][k],[-.025,-.006,.001,-.003,-.024][k]));
   surface(rim,milled,1,4,(u,v,k,j)=>q(j,-.63+u*.34,.0014));
   line(rim,carbon,.012,point(-.018,B*.937,s*.091,a),point(-.018,B*.927,s*.118,a));
  }
  const u=point(-.002,.053,0,a);
  mesh(rim,black,new T.CylinderGeometry(.011,.011,.013,12),...u).rotation.z=PI/2;
  mesh(rim,polish,new T.CylinderGeometry(.006,.006,.018,6),...u).rotation.z=PI/2;
 }
 turn(carbon,[[half-.016,.067],[half-.007,.059],[half-.003,.038],[half,.033],[half,0]]);
 turn(milled,[[half,.035],[half+.001,.033],[half,.031]]);
 pack(rim);return {hub,rim,z,side,radius};
}
export function makeRevuelto(body,M,H,rear){
 const {group,mesh,box,surface,cable,line,ell,mat,pack,canvasMap}=H;
 const {paint,chrome,head,brake,ruby,led,reverse,black,trim,rubber}=M;
 Object.assign(paint,{metalness:.414,roughness:.218,clearcoat:.96,clearcoatRoughness:.092});
 paint.color.setHex(0xff6510);
 const carbon=mat(0x181b21,.49,.32),weave=mat(0x383c40,.57,.274),rotor=mat(0x6b645b,.456,.45),
 milled=mat(0x9b9d9e,.775,.294),polish=mat(0xb9b9b4,.82,.246),vent=mat(0x060708,.055,.84),
 smoke=mat(0x101520,.415,.117),gasket=mat(0x0a0e12,.17,.47),glass=mat(0x425263,.34,.061),
 drl=mat(0xedf7ff,.21,.172),lens=mat(0xbadcf0,.31,.083),red=mat(0x5b0611,.31,.182),
 bronze=mat(0x9c7853,.76,.285),gill=mat(0x272b32,.493,.319);
 drl.emissive.set(0xdaf3ff);drl.emissiveIntensity=.85;
 Object.assign(glass,{transparent:true,opacity:.51,depthWrite:false,envMapIntensity:1.06});
 Object.assign(lens,{transparent:true,opacity:.218,depthWrite:false,envMapIntensity:1.27});
 // Small original 2×2 twill swatch, used only on UV-mapped planar parts.
 weave.map=canvasMap(128,128,(c,w,h)=>{
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const t=(x+y)%4<2;
    for(let k=0;k<8;k++){const a=(t?168:127)+Math.floor(34*sin(PI*k/8)+.5);c.fillStyle='rgb('+a+','+a+','+a+')';c.fillRect(x*8+(t?k:0),y*8+(t?0:k),t?1:8,t?8:1)}
   }
 });

 weave.map.wrapS=weave.map.wrapT=T.RepeatWrapping;weave.map.repeat.set(16,16);
 const wheels=sides.flatMap(s=>[true,false].map(f=>roller(body,M,H,{carbon,rotor,polish,milled,vent},s,f)));
 const hull=group(body),windows=group(body),optics=group(body),power=group(body);
 hull.name='LB744 • aluminium flanks / carbon lower body';
 power.name='V12 • inlet runners / braces';
 const plate=(m,p,g=hull)=>panel(H,g,m,p);
 const stroke=(m,d,p,smooth=false,g=hull)=>cable(g,m,d,p,smooth);
 box(hull,carbon,1.359,.125,4.354,0,.183,-.014);
 const shape=[[-2.055,.957,.543,.676],[-1.977,.964,.567,.704],[-1.84,.979,.592,.747],[-1.655,.991,.659,.783],[-1.474,.996,.713,.801],[-1.36,.996,.715,.805],[-1.248,.993,.706,.797],[-1.116,.979,.679,.774],[-.967,.963,.649,.746],[-.788,.936,.632,.722],[-.438,.918,.606,.714],[-.154,.917,.59,.73],[.119,.93,.591,.759],[.363,.946,.605,.791],[.588,.966,.628,.833],[.785,.981,.649,.854],[1.019,.997,.691,.872],[1.218,1.013,.735,.88],[1.378,1.0165,.758,.879],[1.577,1.016,.719,.86],[1.739,1.012,.674,.837],[1.918,.997,.591,.807],[2.061,.976,.567,.781],[2.174,.947,.554,.757],[2.27,.877,.56,.734],[2.33,.793,.572,.718]];
 const row=z=>interp(shape,z);
 // Arch cutouts use actual wheel stations, not black circles.
 const arch=z=>{
  const f=z<0,q=z-(f?-1.3895:1.3895),r=f?.373:.396;
  const t=abs(q);
  if(t>r+.038)return .168;
  return t>r?mix(f?.347:.37,.168,(t-r)/.038):(f?.347:.37)+sqrt(max(0,r*r-t*t));
 };
 const flank=(s,z,u)=>{
  const [,w,y,h]=row(z),d=arch(z),k=C((z+1.064)*3)*C((1.05-z)*3),H=max(y,d+.026),f=max(h,H+.017);
  const q=interp([[0,w-.047-k*.031,d],[.079,w-.031-k*.018,mix(d,H,.116)],[.21,w-.015-k*.125,mix(d,H,.275)],[.58,w-.004-k*.052,mix(d,H,.74)],[.75,w,H],[.81,w-.004,mix(H,f,.45)],[.91,w-.018,mix(H,f,.805)],[1,w-.054,f]],u);
  return [s*q[1],q[2],z-.26*C((z-2.05)/.28)*C((.746-q[2])/.12)];
 };
 const pts=[...new Set([...shape.map(a=>a[0]),...sides.flatMap(s=>Array.from({length:49},(_,j)=>s*1.3895+(s<0?.373:.396)*sin((j/48-.5)*PI))),...[-1.8005,-.9785,.9555,1.8235]])].sort((a,b)=>a-b);
 const layer=[0,.079,.21,.58,.75,.81,.91,1];
 // Front lid twin blades and sharp nose between the black headlamp masks.
 const nose=[[0,0,.381,-2.518],[.285,.271,.395,-2.504],[.415,.395,.406,-2.468],[.474,.451,.439,-2.424],[.568,.536,.492,-2.37],[.661,.62,.548,-2.291],[.817,.76,.616,-2.171],[.944,.84,.659,-2.093],[1,.903,.676,-2.055]];
 const bonnet=(s,u,v)=>{
  const [,x,y,z]=interp(nose,u);
  const [,w,,h]=row(-.967),endH=.687+.059*u**4;
  const X=mix(x,(w-.054)*u,v),Z=mix(z,-.967,v),glow=sin(v*PI);
  const crest=interp([[0,.016],[.4,.004],[.462,-.009],[.493,.014],[.51,.019],[.555,.017],[.76,.043],[.86,.063],[1,.039]],u)[1];
  const edge=flank(s,Z,1),a=u**9;
  return [mix(s*X,edge[0],a),mix(mix(y,endH,v)+crest*glow,edge[1],a),Z]
 };
 for(const s of sides){
   surface(hull,paint,layer.length-1,pts.length-1,(u,v,i,j)=>flank(s,pts[j],layer[i]));
   surface(hull,carbon,1,pts.length-1,(u,v,i,j)=>{
    const [x,y,z]=flank(s,pts[j],0);return [mix(x,s*.625,u),y-.079*u,z]
   });
   for(const a of [-1.3895,1.3895]){
    const r=a<0?.373:.396;
    const lip=t=>{const z=a+r*sin(PI*(t-.5));return flank(s,z,0)};
    const bead=t=>{const [x,y,z]=lip(t);return[x+s*.022,y+.008*cos((t-.5)*PI),z+.011*sin((t-.5)*PI)]};
    surface(hull,paint,2,56,(u,v,i)=>i===0?lip(v):i===1?bead(v):flank(s,bead(v)[2],.105));
    surface(hull,black,1,56,(u,v)=>[s*mix(.706,.912,u),.311+(r-.025)*sin(v*PI),a+(r+.012)*cos(v*PI)]);
   }
   const stations=nose.map(a=>a[0]);
   surface(hull,paint,stations.length-1,26,(u,v,i)=>bonnet(s,stations[i],v));
   stroke(gasket,.0021,Array.from({length:16},(_,i)=>bonnet(s,.82+.039*i/15,i/15)));
   const part=(m,coords,g=hull)=>plate(m,coords.map(([x,y,z])=>[s*x,y,z]),g);
   const path=(m,r,p,smooth=false)=>stroke(m,r,p.map(([x,y,z])=>[s*x,y,z]),smooth);
   // Faceted split bumper, actual recessed lower ducts and upper light wells.
   
   part(vent,[[0,.16,-2.492],[.466,.15,-2.481],[.842,.142,-2.324],[.948,.326,-2.09],[.934,.595,-2.061],[.814,.61,-2.09],[.436,.433,-2.417],[0,.381,-2.513]]);
   const tip=[.866,.462,-2.271];
   surface(hull,smoke,nose.length-1,3,(u,v,i)=>{
    const [x,y,z]=bonnet(s,stations[i],0);
    return blend([x,y,z],[s*mix(.004,.922,stations[i]),.344+stations[i]*.081,mix(-2.49,-2.16,stations[i])],v)
   });
   part(carbon,[[0,.361,-2.48],[.391,.384,-2.447],[.5,.143,-2.528],[0,.134,-2.54]]);
   part(paint,[[.949,.645,-2.055],[.957,.541,-2.055],[.922,.168,-2.055],[.947,.151,-2.235],[.894,.138,-2.309],[.928,.275,-2.229],[.917,.529,-2.135]]);
   part(paint,[[.892,.672,-2.055],[.944,.632,-2.08],[.962,.556,-2.055],[.941,.195,-2.213],[.921,.32,-2.228],[.919,.544,-2.174]]);
   part(black,[[.473,.362,-2.45],[.834,.415,-2.299],[.917,.278,-2.261],[.835,.154,-2.371],[.542,.156,-2.496],[.409,.31,-2.471]]);
   for(let j=0;j<12;j++){
     const y=.18+j*.017;
     path(gill,.004,[[.527,y,-2.468],[.687,y,-2.395],[.832,y,-2.318]]);
   }
   const outer=[[.39,.401,-2.478],[.55,.434,-2.433],tip,[.914,.635,-2.096]];
   part(smoke,[...outer,[.806,.617,-2.159],[.614,.55,-2.29]]);
   path(carbon,.024,outer.slice(1));path(carbon,.024,[tip,[.918,.271,-2.279]]);
   const lit=p=>p.map(([x,y,z])=>[x,y,z-.031]);
   path(drl,.012,lit(outer.slice(1)));path(drl,.012,lit([tip,[.918,.271,-2.279]]));ell(hull,drl,.012,.012,.012,s*tip[0],tip[1],tip[2]-.031);
   for(let i=0;i<3;i++){
    const x=.695+.065*i,y=.492+.022*i,z=-2.323+i*.038;
    ell(hull,gasket,.047,.035,.038,s*x,y,z);
    ell(hull,head,.021,.021,.014,s*x,y,z-.033);
    ell(optics,lens,.039,.026,.017,s*x,y,z-.036);
   }
   part(lens,[[.545,.477,-2.395],[.907,.644,-2.133],[.87,.463,-2.276],[.552,.434,-2.445]],optics);
   part(paint,[[.382,.275,-2.52],[.459,.288,-2.499],[.585,.167,-2.469],[.846,.157,-2.355],[.931,.283,-2.262],[.947,.145,-2.28],[.855,.116,-2.385],[.511,.123,-2.535]]);
   part(black,[[.349,.381,-2.464],[.719,.54,-2.255],[.9,.652,-2.073],[.952,.556,-2.061],[.93,.168,-2.054],[.835,.137,-2.36],[.48,.159,-2.466]]);
   part(gasket,[[.891,.29,-2.234],[.783,.397,-2.291],[.485,.397,-2.409],[.652,.198,-2.414],[.84,.172,-2.352]]);
   const skirt=[[0,.129,-2.541],[.517,.129,-2.54],[.842,.116,-2.399],[.951,.132,-2.303],[.99,.14,-2.191],[.982,.147,-1.8]];
   surface(hull,carbon,skirt.length-1,2,(u,v,i,j)=>{
    const [x,y,z]=skirt[i];return[s*(x-.014*v),y-[0,.027,.022][j],z+[0,.009,.207][j]]
   });
   part(weave,[[0,.117,-2.539],[.519,.125,-2.525],[.846,.115,-2.377],[.976,.136,-2.201],[.972,.13,-1.81],[0,.129,-1.865]]);
   // The side cooling aperture is a separate sunken intake, with painted
   // triangular pressings opening onto the carbon shadow line.
   part(weave,[[.974,.715,.125],[.989,.703,.335],[.993,.277,.745],[.978,.262,.589],[.961,.635,.303]]);
   part(vent,[[.982,.715,.128],[.998,.72,.362],[.999,.281,.777],[.995,.257,.58],[.986,.641,.316]]);
   part(weave,[[.982,.716,.128],[.987,.717,.357],[1.003,.278,.775],[.991,.269,.735],[.997,.665,.352]]);
   path(gill,.008,[[.996,.303,.703],[.997,.503,.533],[.998,.685,.352]]);
   part(paint,[[.978,.734,.122],[.982,.689,.275],[.989,.259,.713],[1.004,.277,.816],[.997,.821,.842],[.971,.773,.464]]);
   part(paint,[[.987,.253,.703],[.921,.221,.387],[.892,.19,-.554],[.946,.214,-.917],[.957,.132,-.87],[.965,.151,.87],[.995,.217,.881]]);
   part(paint,[[.95,.56,-.985],[.991,.216,-.988],[.991,.17,-.749],[.943,.231,-.768],[.869,.284,-.799]]);
   part(carbon,[[.917,.165,-1.019],[.985,.109,-.97],[.973,.11,.942],[.913,.196,.97],[.899,.196,-.899]]);
   part(weave,[[.972,.132,-.989],[.97,.124,.939],[.938,.19,.973],[.99,.187,-.984]]);
   path(carbon,.014,[[.99,.136,-.989],[.986,.135,-.771],[.971,.126,.715],[.974,.14,.939]]);
   path(gasket,.003,[[.927,.699,-.78],[.93,.612,-.756],[.92,.531,-.776],[.821,.303,-.733],[.92,.195,-.685],[.94,.19,.474],[.878,.279,.585],[.91,.449,.441],[.944,.652,.257],[.897,.757,.237]]);
   path(milled,.006,[[.928,.749,.384],[.963,.769,.59]]);
 }

 // Tapered greenhouse, single sweeping windscreen and two flying buttresses.
 const wind=(x,v,d=0)=>[x*(.821-.209*v),.687+.438*v+.045*x**2-.051*x*x*v+.021*sin(v*PI),-1.13+.997*v+(.237-.124*v)*x*x+d];
 const roof=(x,v)=>[x*(.612+.019*sin(v*PI)),1.125+.03947*sin(v*PI)-.009*v-.007*x*x-.016*x*x*sin(v*PI),-.133+.706*v+.113*x*x*(1-.72*v)];
 surface(windows,glass,42,15,(u,v)=>wind(2*u-1,v));
 surface(hull,paint,44,15,(u,v)=>roof(2*u-1,v));
 surface(hull,black,36,2,(u,v)=>wind(1.98*u-.99,v*.044,.003));
 stroke(gasket,.012,Array.from({length:31},(_,i)=>wind((i-15)/15,1)));
 const deck=(s,z)=>{
   let q=interp([[-.967,.821,.737],[-.87,.82,.731],[-.457,.794,.72],[-.14,.773,.733],[.16,.759,.75],[.41,.748,.779],[.574,.721,.811],[.88,.659,.832],[1.13,.608,.821],[1.6,.571,.789],[1.91,.543,.776],[2.12,.533,.761],[2.33,.436,.71]],z);
   return [s*q[1],q[2],z]
 };
 
 for(const s of sides){
  const local=(m,p,g=hull)=>plate(m,p.map(([x,y,z])=>[s*x,y,z]),g);
  const path=(m,r,p,soft=false)=>stroke(m,r,p.map(([x,y,z])=>[s*x,y,z]),soft);
  surface(hull,paint,1,36,(u,v)=>blend(bonnet(s,v,1),wind(s*v,0),u));
  surface(hull,paint,4,73,(u,v)=>{
     const z=mix(-.967,2.33,v),p=blend(deck(s,z),flank(s,z,1),u);p[1]+=.018*sin(PI*u);return p;
  });
  const pane=[[.821,.73,-.893],[.79,.713,-.457],[.774,.727,-.137],[.758,.749,.156],[.73,.791,.515],[.606,1.051,.545],[.609,1.083,.41],[.616,1.104,.128],[.613,1.097,-.014],[.676,.994,-.296],[.756,.86,-.628]];
  local(glass,pane,windows);path(gasket,.012,[...pane,pane[0]]);
  stroke(paint,.022,Array.from({length:17},(_,i)=>wind(s,i/16)));
  stroke(paint,.016,Array.from({length:17},(_,i)=>roof(s,i/16)));
  local(gasket,[[.821,.73,-.893],[.787,.729,-.491],[.612,1.108,-.017]]);
  const shoulder=[[.612,1.112,.605],[.639,1.086,.683],[.671,1.026,.902],[.689,.946,1.22],[.697,.883,1.496],[.736,.85,1.827],[.767,.773,2.107]];
  surface(hull,paint,shoulder.length-1,4,(u,v,i)=>{
    const [x,y,z]=shoulder[i];const target=flank(s,z-.071,1);return blend([s*x,y,z],target,v)
  });
  local(paint,[[.607,1.108,.391],[.615,1.113,.607],[.859,.861,.97],[.843,.812,.693],[.729,.782,.51],[.606,1.051,.545]]);
  local(carbon,[[.586,1.112,.576],[.616,1.114,.61],[.709,.947,1.22],[.706,.822,1.85],[.513,.789,1.923],[.493,.917,.955]]);
  path(gasket,.003,[[.739,.785,.303],[.708,.858,.341],[.624,1.066,.445]]);
  path(carbon,.021,[[.828,.737,-.632],[.929,.74,-.657],[1.037,.803,-.606]]);
  const casePts=[[-.685,.797,.995,1.089],[-.658,.812,.957,1.122],[-.609,.825,.95,1.133],[-.551,.822,.947,1.129],[-.533,.813,.952,1.116]];
  surface(hull,paint,12,4,(u,v,i,j)=>{const [z,y,l,h]=casePts[j];return[s*mix(l,h,u),y+.039*sin(PI*u),z]});
  ell(hull,carbon,.09,.038,.067,s*1.04,.8,-.609);
  const face=mesh(body,M.mirror,new T.PlaneGeometry(.149,.067),s*1.039,.814,-.532);
  face.rotation.y=-s*.216;face.name='960-mirror-'+(s<0?'L':'R');
  face.castShadow=false;
  // Longitudinal intake plenums, amber ribs, ignition leads and engine rails.
  box(power,carbon,.243,.098,.952,s*.274,.823,1.319);
  for(let i=0;i<6;i++){
   const z=.92+i*.144;
   const pipe=[[.076,.908,z],[.143,.929,z+.022],[.273,.911,z+.022],[.327,.873,z-.005]];
   stroke(gill,.05,pipe.map(([x,y,z])=>[s*x,y-.078*(z-1),z]),true,power);
   stroke(bronze,.005,pipe.map(([x,y,z])=>[s*x,y+.046-.078*(z-1),z]),true,power);
   box(power,polish,.068,.011,.043,s*.37,.856-.067*(z-1),z);
  }
  for(const t of sides)line(power,gill,.021,[.521*s,1.058,.706],[.441*t,.84,1.857]);
  path(black,.014,[[.556,1.096,.594],[.535,.993,.879],[.544,.854,1.581],[.577,.816,1.918]],true);
  for(let i=0;i<10;i++)line(power,trim,.013,[s*.499,1.065-.016*i,.673+.052*i],[s*.571,1.095-.018*i,.673+.052*i]);
 }
 box(power,black,1.316,.135,1.239,0,.717,1.341);
 box(power,bronze,.106,.09,.91,0,.853,1.298).rotation.x=.078;
 box(hull,gasket,1.42,.643,.044,0,.557,.689);
 box(hull,smoke,1.216,.226,.021,0,.951,.655).rotation.x=.17;
 surface(hull,carbon,26,3,(u,v)=>blend(roof(2*u-1,1),[(2*u-1)*.576,1.053,.677],v));
 // Rear deck and variable-geometry tail plane. Parked wing settles flush.
 const lid=(x,v)=>[x*(.656+.163*v),.785-.071*v+.016*abs(x)+.046*(1-v)**2,1.866+.534*v-.077*x*x];
 surface(hull,paint,24,9,(u,v)=>lid(2*u-1,v));
 const wing=group(body,0,.749,2.021);
 surface(wing,paint,38,5,(u,v)=>{const x=u*2-1;return [.749*x,.027-.043*v+.038*x*x+.018*sin(v*PI),.037+.317*v-.041*x*x]});
 for(const s of sides){
  line(wing,carbon,.023,[s*.42,-.145,.165],[s*.42,0,.137]);
  const local=(m,p,g=hull)=>plate(m,p.map(([x,y,z])=>[s*x,y,z]),g);
  const path=(m,r,p,soft=false)=>stroke(m,r,p.map(([x,y,z])=>[s*x,y,z]),soft);
  const A=[.285,.606,2.369],B=[.711,.609,2.337],C1=[.878,.679,2.227],D=[.859,.529,2.246];
  local(paint,[[0,.7,2.402],[.571,.739,2.358],[.814,.731,2.323],[.975,.748,2.114],[.989,.556,2.061],[.93,.357,2.132],[.698,.359,2.213],[.422,.402,2.298],[0,.459,2.316]]);
  local(vent,[[0,.701,2.396],[.503,.705,2.361],[.848,.715,2.307],[.959,.728,2.133],[.903,.482,2.232],[.753,.447,2.291],[.287,.473,2.345],[0,.449,2.371]]);
  local(smoke,[[.248,.692,2.38],[.766,.683,2.325],[.916,.682,2.187],[.911,.492,2.219],[.703,.556,2.334],[.252,.556,2.365]]);
  for(const end of [C1,D]){
   path(red,.019,[A,B,end]);path(led,.01,[A,B,end].map(([x,y,z])=>[x,y,z+.024]));
   path(brake,.006,[[.317,.587,2.398],[.723,.588,2.363],[end[0],end[1]-.012,end[2]+.021]]);
  }
  local(ruby,[[.601,.345,2.221],[.82,.328,2.169],[.814,.299,2.169],[.588,.323,2.239]]);
  local(weave,[[.374,.451,2.284],[.953,.444,2.154],[.981,.294,2.095],[.925,.127,2.157],[.473,.113,2.346],[.345,.162,2.371]]);
  local(gasket,[[.543,.34,2.286],[.856,.334,2.196],[.936,.273,2.181],[.871,.153,2.213],[.552,.147,2.313]]);
  for(let j=0;j<3;j++)path(gill,.014,[[.551,.187+.05*j,2.315],[.891,.177+.05*j,2.214]]);
  for(const x of [.148,.35,.592,.798]){
   const fin=[[x,.106,2.39-.123*x],[x,.491-.026*x,2.274-.17*x],[x,.165,1.816],[x,.094,1.843]];
   local(carbon,fin);path(gill,.009,fin.slice(0,2))
  }
  // Hexagonal high exits with deep, independently lined throats.
  const loop=[[.017,.598],[.057,.665],[.19,.665],[.248,.609],[.198,.548],[.067,.548],[.017,.598]];
  surface(hull,polish,6,3,(u,v,i,j)=>[s*mix(.129,loop[i][0],[1.12,1.097,.982,.91][j]),mix(.609,loop[i][1],[1.12,1.097,.982,.91][j]),[2.344,2.396,2.404,2.376][j]]);
  surface(hull,black,6,2,(u,v,i)=>[s*mix(.129,loop[i][0],.91),mix(.609,loop[i][1],.91),2.378-.062*v]);
  local(vent,loop.slice(0,-1).map(([x,y])=>[x,y,2.373]));
  box(hull,reverse,.082,.021,.019,s*.387,.437,2.308)
 }
 box(hull,carbon,1.079,.338,.154,0,.284,2.247);
 box(hull,trim,.587,.137,.086,0,.387,2.34);
 box(hull,black,.522,.11,.015,0,.389,2.392);
 box(hull,vent,.735,.128,.063,0,.218,2.316);
 for(let i=-4;i<=4;i++)box(hull,gill,.013,.122,.117,i*.082,.204,2.29);
 box(hull,brake,.407,.017,.019,0,.708,2.3965);
 const blades=[];
 for(const s of sides){
  const g=group(body);blades.push(g);const [x,y,z]=wind(s*.383,.034,.003);g.position.set(x,y,z);
  line(g,black,.006,[0,0,0],[-.175,.004,-.018]);line(g,gasket,.007,[-.302,.013,-.017],[.288,.013,-.017]);
 }
 for(const g of [hull,power,wing,windows,optics])pack(g);
 for(const o of [...windows.children,...optics.children])o.castShadow=false;
 const interior=driver(body,M,H,rear,{weave,carbon,milled,gasket,polish,vent});
 let sweep=0;
 function update(state){
  const {view=0,dt=0,speed=0,env={}}=state;
  windows.visible=view!==1;drl.emissiveIntensity=env.lights?2.8:.84
  const raised=C((abs(speed)-24)*.078);
  wing.rotation.x=mix(wing.rotation.x,-.209*raised,C(dt*3.5));wing.position.y=.749-.507*wing.rotation.x;
  const rain=env.rain||0;
  if(rain>.07||sweep){sweep+=dt*(.626+.766*rain);if(sweep>=1)sweep=rain>.07?sweep%1:0}
  const t=.5-.5*cos(tau*sweep);
  for(const blade of blades)blade.rotation.set(0,.93*t,-.371*t,'YZX');
  interior.update(state);
 }
 return {wheels,eye:interior.eye,eyePitch:interior.eyePitch,front:[0,.896,-1.166],frontPitch:-.146,
  wheelbase:2.779,track:1.7105,renderMirrors:mobile?undefined:sedanOptics(body),update};
}
