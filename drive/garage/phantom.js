// Phantom VIII Series II SWB. Metres, axle midpoint origin, front toward -Z.
// Proportions based on published unladen dimensions. All geometry generated here.
import * as T from '../vendor/three.module.min.js';
import {sedanOptics} from './sedanOptics.js';
import {mobile} from '../mobile.js';
import {interior} from './phantomCabin.js';
const {PI,sin,cos,min,max,abs,sqrt,exp}=Math,TAU=PI*2;
const mix=(a,b,t)=>a+(b-a)*t,cl=v=>min(1,max(v,0)),sq=x=>x*x;
const track=1.688,wb=3.552,F=-2.65,B=3.112;
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
function section(rows,z){
 let j=1;
 while(j<rows.length-1&&z>rows[j][0])j++;
 const a=rows[j-1],b=rows[j],p=rows[max(0,j-2)],q=rows[min(rows.length-1,j+1)];
 const length=b[0]-a[0],t=cl((z-a[0])/length);
 return a.map((x,i)=>mix(x,b[i],t*t*(3-2*t))+length*t*(1-t)*((1-t)*(b[i]-p[i])/(b[0]-p[0])-t*(q[i]-x)/(q[0]-a[0])));
}
// Each fillet has independent radius and a planar centre, retaining hard highlights.
function rounded(w,h,d,r,n=2){
 const c=2*n+1,geom=new T.BoxGeometry(1,1,1,c,c,c);
 const {position,normal}=geom.attributes,P=new T.Vector3(),a=new T.Vector3();
 r=min(r,w*.499,h*.499,d*.499);
 const dim=new T.Vector3(w/2-r,h/2-r,d/2-r);
 for(let i=0;i<position.count;i++){
  P.fromBufferAttribute(position,i);
  for(const k of ['x','y','z']){
   a[k]=Math.sign(P[k])*dim[k];
   P[k]=Math.sign(P[k])*max(0,abs(P[k])*2-1/c);
  }
  P.normalize();a.addScaledVector(P,r);
  position.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i,P.x,P.y,P.z);
 }
 return geom;
}
function rimAssembly(body,M,H,k,z,C){
 const {mesh,group,pack,surface,box}=H,{alloy,smoke}=C;
 const R=z<0?.3942:.39495,W=z<0?.1275:.1425;
 const hub=group(body.parent,k*track/2,R,z),rim=group(hub);
 const lathe=(m,profile,n=72)=>surface(rim,m,n,profile.length-1,(u,v,i,j)=>{
  const [x,r]=profile[j];return [k*x,r*cos(TAU*u),r*sin(TAU*u)];
 });
 const edge=[[-1,.28],[-1,.326],[-.986,.349],[-.966,.362],[-.923,.38],[-.827,R-.002],[-.768,R],[-.637,R],[-.628,R-.007],[-.587,R-.007],[-.578,R],[-.249,R],[-.24,R-.007],[-.202,R-.007],[-.19,R]];
 lathe(M.rubber,[...edge,...[...edge].reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[x*W,y]));
 lathe(M.trim,[[W,.316],[W+.0012,.317],[W+.0012,.321],[W,.322]]);
 lathe(alloy,[[-W,.281],[W-.012,.287],[W+.001,.283],[W+.003,.277],[W,.268],[W-.021,.259],[W-.036,.246]]);
 lathe(M.chrome,[[W-.014,.267],[W+.004,.274],[W+.004,.277],[W,.281]]);
 const disc=(m,r,x,d)=>{mesh(rim,m,new T.CylinderGeometry(r,r,d,56),x*k,0,0).rotation.z=PI/2};
 disc(M.rotor,.225,.016,.02);disc(smoke,.243,.036,.008);
 // Deep sculpted facets, polished leading and trailing faces.
 for(let i=0;i<12;i++){
  const a=TAU*i/12;
  const spoke=(t,h)=>{
   const r=.084+.184*t,b=a+h*(.169-.066*t+.013*sin(PI*t))+.065*t;
   const x=W+.001-.021*sin(PI*t)-.012*t-.009*h*h;
   return [k*x,r*cos(b),r*sin(b)];
  };
  surface(rim,alloy,8,6,(u,v)=>spoke(u,2*v-1));
  for(const edge of [-1,1]){
   surface(rim,M.chrome,8,1,(u,v)=>{const p=spoke(u,edge*(.79+.21*v));p[0]+=.0009*k;return p});
   surface(rim,smoke,8,1,(u,v)=>{const p=spoke(u,edge);p[0]-=.029*k*v;return p});
  }
 }
 // A stationary hub cap is mounted on the steering knuckle.
 disc(smoke,.102,W-.02,.025);
 lathe(M.chrome,[[W-.01,.088],[W+.005,.095],[W+.005,.103],[W,.11]]);
 for(const [m,r,x] of [[alloy,.092,W+.006],[smoke,.068,W+.009],[M.chrome,.052,W+.011],[M.black,.047,W+.013]]){
  const ring=mesh(hub,m,new T.CylinderGeometry(r,r,.004,48),x*k);ring.rotation.z=PI/2;
 }
 pack(rim);pack(hub);
 return {hub,rim,side:k,z,radius:R};
}
export function makePhantom(body,M,H,rear){
 const {group,mesh,box,ell,line,cable,surface,mat,pack,canvasMap}=H;
 const {paint,chrome,black,trim,rubber,head,led,brake,reverse,ruby,plate,window:glass}=M;
 const bevel=(g,m,w,h,d,r,...p)=>mesh(g,m,rounded(w,h,d,r),...p);
 const physical=(color,metalness,roughness,coat=.85)=>new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:coat,clearcoatRoughness:.097,side:T.DoubleSide,envMapIntensity:1.46});
 paint.color.setHex(0x15161a);Object.assign(paint,{metalness:.51,roughness:.193,clearcoat:1,clearcoatRoughness:.088,envMapIntensity:1.6});
 chrome.color.setHex(0xe4e0da);chrome.roughness=.138;chrome.metalness=.89;
 glass.color.setHex(0x455965);Object.assign(glass,{roughness:.10,metalness:.28,envMapIntensity:1.28,opacity:.46,transparent:true,depthWrite:false,side:T.DoubleSide});
 const silver=physical(0xa6a9ae,.76,.234),alloy=mat(0xb7b8b9,.78,.21),smoke=mat(0x2a2d33,.55,.26);
 const seam=mat(0x070709,.05,.68),jewel=mat(0xe8edf0,.55,.13);
 const piping=mat(0xcfbf99,.49,.29),shadow=mat(0x14191b,.32,.37),lens=physical(0xc8e1ff,.14,.104);
 Object.assign(lens,{transparent:true,opacity:.21,depthWrite:false});
 const bead=new T.MeshBasicMaterial({color:0xf2f6fb,toneMapped:false});
 const hull=group(body),windowSet=group(body),optics=group(body),wheels=[];
 hull.name='Phantom · coachbuilt black and silver';windowSet.name='Phantom · insulated glazing';optics.name='Phantom · Pantheon and lamps';
 for(const k of [-1,1])for(const z of [-wb*.5,wb*.5])wheels.push(rimAssembly(body,M,H,k,z,{alloy,smoke}));
 const path=(g,m,r,f,n=20)=>cable(g,m,r,seq(n,f));
 const edge=(m,r,f,n)=>path(hull,m,r,f,n);
 // Lengthwise stations: fender breadth, upper crease, bonnet / parcel shelf.
 const rows=[[-2.59,.782,.955,1.027],[-2.543,.865,.970,1.038],[-2.433,.941,.987,1.054],[-2.245,.978,1.001,1.07],[-1.804,1.001,1.017,1.095],[-1.15,.993,1.04,1.113],[-.84,.989,1.046,1.115],[.26,.99,1.063,1.127],[1.3,1.0,1.08,1.136],[1.78,1.008,1.088,1.138],[2.26,.99,1.071,1.125],[2.65,.967,1.026,1.077],[2.898,.939,.987,1.026],[3.003,.861,.951,.994],[3.034,.804,.94,.986]];
 const A=rows[0][0],Z=rows.at(-1)[0],at=z=>section(rows,z);
 const side=(z,y)=>{
  const [,w,b]=at(z);
  return w-.024*sq(cl((y-.715)/.365))-.046*sq(cl((.57-y)/.402))-.009*exp(-sq((y-.302)/.034));
 };
 const arch=z=>{
  const d=abs(abs(z)-wb/2),r=.452;
  return d>=r?.164:.164+.226*cl((r-d)/.021)+.464*sqrt(max(0,1-sq(d/r)));
 };
 const shoulder=(z,t,k)=>{
  const [,w,b,h]=at(z);
  return [k*mix(side(z,b),w-.14,t*t),mix(b,h,1-sq(1-t)),z];
 };
 function deck(z,u){
  const [,w,b,h]=at(z);return [(w-.14)*u,h+.018*(1-u*u),z];
 }
 for(const k of [-1,1]){
  const pos=(z,y,n=.002)=>[k*(side(z,y)+n),y,z];
  surface(hull,paint,300,16,(u,v)=>{
   const z=mix(A,Z,u),y=mix(arch(z),at(z)[2],v);return pos(z,y,0);
  });
  surface(hull,paint,144,8,(u,v)=>shoulder(mix(A,Z,u),v,k));
  edge(piping,.00265,t=>shoulder(mix(-2.406,2.893,t),.368,k),120);
  for(const axle of [-wb/2,wb/2]){
   function archPoint(u,v=0,n=0){
    const z=axle+.452*sin(PI*(u-.5));return pos(z,arch(z)+v,n);
   }
   surface(hull,paint,72,5,(u,v)=>archPoint(u,.038*v,.007*sin(PI*v)+.002));
   surface(hull,shadow,72,2,(u,v)=>archPoint(u,0,-.286*v));
   surface(hull,black,72,1,(u,v)=>{const p=archPoint(u);return [k*.651,mix(.155,p[1],v),p[2]]});
   // Keep upholstered trim inside the wheelhouse.
   surface(hull,black,72,3,(u,v)=>{
    const p=archPoint(u);return [k*(.648+.024*v),mix(.16,p[1]+.035,v),p[2]];
   });
   path(hull,shadow,.004,t=>archPoint(t,.003,.002),68);
  }
  // Opposed handles and separate shut lines meet at the polished B pillar.
  for(const [bottom,top] of [[-.85,-.902],[.414,.427],[1.294,1.845]]){
   edge(seam,.0048,t=>{
    const z=mix(bottom,top,top>1?t**3:t);
    return pos(z,max(arch(z)+.006,mix(.224,at(z)[2],t)),.003);
   },32);
  }
  edge(seam,.005,t=>pos(mix(-.852,1.294,t),.224),32);
  edge(chrome,.0095,t=>pos(mix(-1.307,1.31,t),.25,.006),44);
  for(const h of [-1,1]){
   const z=.42+h*.156,y=.949+.002*h;
   bevel(hull,seam,.014,.052,.205,.006,k*.99,y,z);
   bevel(hull,chrome,.028,.026,.185,.011,k*.999,y+.005,z);
   bevel(hull,alloy,.036,.04,.036,.008,k*.99,y,z-h*.1);
  }
  edge(chrome,.0058,t=>pos(mix(-1.29,1.286,t),.174,.001),30);
  for(let i=0;i<3;i++)edge(smoke,.004,t=>pos(-1.127+t*.085,.749+i*.013,.003),5);
 }
 // Open cabin section, painted bonnet, silver arc over the tail.
 surface(hull,silver,36,50,(u,v)=>deck(mix(A,-.863,v),u*2-1));
 surface(hull,silver,36,30,(u,v)=>deck(mix(1.98,Z,v),u*2-1));
 for(const k of [-1,1]){
  surface(hull,paint,5,60,(u,v)=>{
   const z=mix(-.863,1.98,v),p=deck(z,k);return [k*mix(.77,abs(p[0]),u),p[1],z];
  });
  edge(alloy,.004,t=>deck(mix(A,-.903,t),k*.997),42);
  edge(seam,.0035,t=>deck(mix(A,-.921,t),k*(.59+.21*t)),42);
 }
 box(hull,black,1.435,.15,5.42,0,.231,.19);
 // Curved roof, flared A- and C-pillars, and a separate fixed rear quarter.
 const roof=(u,t)=>{
  const q=u*u;
  return [u*(.712+.021*sin(PI*t)),1.646-.029*sq(2*t-1)-.053*q-.009*q*q,mix(-.367+.054*q,1.503-.015*q,t)];
 };
 surface(hull,silver,40,52,(u,t)=>roof(2*u-1,t));
 const screen=(u,v,back)=>{
  const a=roof(u,back?1:0),z=back?2.243-.09*u*u:-1.013+.116*u*u;
  const p=deck(z,u*.99);
  return [mix(p[0],a[0],v),mix(p[1],a[1],v)+.031*sin(PI*v),mix(z,a[2],v)+(back?.02:-.02)*sin(PI*v)];
 };
 for(const back of [false,true]){
  surface(windowSet,glass,36,16,(u,v)=>screen(u*2-1,v,back));
  for(const v of [0,1])edge(shadow,.016,t=>screen(t*2-1,v,back),30);
 }
 for(const k of [-1,1]){
  const corner=(z,h)=>[k*(.882-.126*h+.018*sin(PI*h)),mix(at(z)[3],1.507+.032*cos((z-.44)*1.72),h),z];
  const glassP=(a,b,c,d,u,v)=>corner(mix(mix(a,b,u),mix(c,d,u),v),v);
  const bounds=[[-.86,.382,-.302,.371],[.479,1.51,.479,1.418],[1.548,1.819,1.458,1.563]];
  for(const [a,b,c,d] of bounds){
   const p=(u,v)=>glassP(a,b,c,d,u,v);
   surface(windowSet,glass,17,10,p);
   for(const e of [0,1]){
    edge(shadow,.013,t=>p(e,t),15);
    edge(chrome,.009,t=>p(t,e),16);
   }
  }
  const fill=(a,b,c,d,m)=>surface(hull,m,5,10,(u,v)=>glassP(a,b,c,d,u,v));
  fill(.382,.479,.371,.479,chrome);fill(1.51,1.548,1.418,1.458,black);
  for(const back of [false,true]){
   const start=back?1.819:-.86,end=back?1.563:-.302;
   surface(hull,silver,10,18,(u,v)=>{
    const p=screen(k,v,back),q=corner(mix(start,end,v),v);
    return [mix(p[0],q[0],u)+k*.017*sin(u*PI),mix(p[1],q[1],u)+.019*sin(u*PI),mix(p[2],q[2],u)];
   });
   edge(chrome,.011,t=>corner(mix(start,end,t),t));
   edge(shadow,.012,t=>screen(k,t,back));
  }
  surface(hull,silver,9,44,(u,t)=>{
   const p=roof(k,t),q=corner(mix(-.302,1.563,t),1);
   return [mix(p[0],q[0],u),mix(p[1],q[1],u*u)+.015*sin(PI*u),mix(p[2],q[2],u)];
  });
  surface(hull,paint,6,62,(u,t)=>{
   const z=mix(-.898,2.159,t),p=deck(z,k),q=corner(z,0);
   return [mix(p[0],q[0],u),mix(p[1],q[1],u),z];
  });
  edge(chrome,.015,t=>corner(mix(-.86,1.819,t),0),36);
  edge(chrome,.008,t=>corner(mix(-.302,1.563,t),1),36);
  // Slim mirror stem and a separate optical pane.
  line(hull,trim,.024,[k*.86,1.129,-.726],[k*.979,1.169,-.764]);
  bevel(hull,paint,.19,.115,.129,.05,k*.982,1.202,-.789);
  bevel(hull,chrome,.19,.015,.092,.007,k*.982,1.176,-.76);
  bevel(hull,shadow,.179,.107,.016,.008,k*.982,1.2,-.73);
  const mirror=mesh(body,M.mirror,new T.PlaneGeometry(.162,.091),k*.979,1.202,-.719);
  mirror.name=k<0?'960-mirror-L':'960-mirror-R';mirror.castShadow=false;mirror.receiveShadow=false;
 }
 // Return the fenders around the end faces. These inset surfaces close the
 // grille recess and the rear number plate panel without crossing the wheels.
 for(const back of [false,true]){
  const z=back?Z:A;
  surface(hull,paint,28,24,(u,v)=>{
   const a=2*u-1,y=mix(.177,at(z)[2],v);
   return [a*side(z,y),y,back?z:z+.056*cl((y-.742)/.056)*cl((.957-y)/.027)*cl((abs(a)-.498)/.088)];
  });
  surface(hull,back?silver:paint,32,6,(u,v)=>{
   const a=2*u-1,q=deck(z,a),h=at(z)[2];
   return [mix(side(z,h)*a,q[0],v),mix(h,q[1],v),z];
  });
  bevel(hull,paint,back?1.875:1.842,.34,back?.34:.327,.108,0,.344,back?2.935:-2.484);
  bevel(hull,smoke,back?1.862:1.823,.043,.232,.02,0,.202,back?2.975:-2.528);
  for(const k of [-1,1]){
   const end=back?3.09:-2.634;
   edge(chrome,.006,t=>[k*mix(back?0:.227,.905,t),.346+.011*t*t,end+(back?1:-1)*(.009-.09*t**10)],28);
  }
 }
 // Pantheon grille. A recessed dark core, folded blades, gloss side cheeks
 // and a broad overhanging cap are all individual sculpted surfaces.
 bevel(optics,seam,.872,.594,.024,.012,0,.725,-2.594);
 for(let i=-16;i<=16;i++){
  const x=i*.024;
  surface(optics,alloy,4,3,(u,v)=>[x+(u-.5)*.012,.436+v*(.549-.012*abs(i)/16),-2.623+.013*abs(2*u-1)+.006*sq(i/16)]);
  line(optics,chrome,.0018,[x,.446,-2.625],[x,.978,-2.625]);
 }
 for(const k of [-1,1]){
  bevel(optics,chrome,.045,.583,.066,.007,k*.417,.708,-2.617);
  bevel(optics,alloy,.026,.061,.035,.004,k*.43,1.005,-2.625);
 }
 bevel(optics,chrome,.878,.037,.057,.006,0,.43,-2.619);
 surface(optics,chrome,56,8,(u,v)=>{
  const x=2*u-1;return [.445*x,.982+v*(.069-.022*abs(x)),-2.65+.01*x*x+.009*v*v];
 });
 surface(optics,silver,48,8,(u,v)=>{
  const x=2*u-1;return [.445*x,mix(1.051-.022*abs(x),1.045-.008*x*x,v),mix(-2.64+.01*x*x,-2.587,v)];
 });
 bevel(optics,alloy,.047,.047,.013,.005,0,1.011,-2.641);
 bevel(optics,smoke,.034,.037,.009,.004,0,1.011,-2.6455);
 // No manufacturer badge, licensing text, or copied artwork.
 bevel(optics,black,.446,.146,.018,.007,0,.332,-2.639);
 mesh(optics,plate,new T.PlaneGeometry(.389,.123),0,.334,-2.65).rotation.y=PI;
 const drl=mat(0xfafaff,.12,.127);
 drl.emissive.set(0xe7f1ff);drl.emissiveIntensity=.84;
 for(const k of [-1,1]){
  const lamp=group(optics,k*.648,.898,-2.522);lamp.rotation.y=k*-.136;
  // Recess angled slightly toward the corner. Clear outer cover, two lenses,
  // running light and a field of 290 starlight cuts per bezel.
  bevel(lamp,paint,.427,.186,.134,.042,0,0,.005);
  bevel(lamp,chrome,.412,.154,.096,.027,0,0,-.016);
  bevel(lamp,black,.401,.14,.062,.019,0,0,-.037);
  for(const dx of [-.086,.087]){
   bevel(lamp,smoke,.136,.076,.027,.011,dx,-.006,-.049);
   bevel(lamp,chrome,.109,.063,.014,.006,dx,-.006,-.061);
   bevel(lamp,head,.093,.051,.016,.007,dx,-.006,-.071);
   ell(lamp,lens,.044,.023,.014,dx,-.006,-.078);
  }
  bevel(lamp,drl,.36,.009,.012,.004,0,.048,-.076);
  bevel(lamp,drl,.011,.075,.012,.005,k*.182,.013,-.076);
  const sparks=[];
  for(let n=0;n<290;n++){
   const col=n%58,y=n/58|0;
   const lineY=y<2?.031+.005*y:-.046-.005*(y-2);
   sparks.push(-.168+.336*(col+(y%2)*.3)/58,lineY+.001*sin(n*23),-.084);
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(sparks,3));
  lamp.add(new T.Points(geom,new T.PointsMaterial({color:0xf6f9ff,size:.0024,transparent:true,opacity:.74})));
  bevel(lamp,lens,.392,.132,.022,.01,0,0,-.087);
  pack(lamp);
  // Lower intake with three separate horizontal bright blades.
  bevel(optics,black,.572,.123,.036,.018,k*.536,.297,-2.631);
  for(const h of [-1,0,1])bevel(optics,h?smoke:alloy,.533,.008,.017,.003,k*.536,.298+h*.031,-2.641);
  bevel(optics,chrome,.157,.013,.027,.005,k*.699,.531,-2.594);
  // Upright tail lamps with a dark red frame and U-shaped light piping.
  const tail=group(optics,k*.773,.779,3.0095);tail.rotation.y=k*.254;
  bevel(tail,chrome,.221,.32,.101,.044,0,0,0);
  bevel(tail,ruby,.206,.302,.084,.04,0,0,.027);
  bevel(tail,smoke,.136,.219,.031,.015,0,.012,.055);
  bevel(tail,brake,.119,.193,.025,.012,0,.013,.071);
  for(const h of [-1,1])bevel(tail,led,.017,.215,.015,.007,h*.082,0,.067);
  for(const h of [-1,1])bevel(tail,led,.147,.018,.019,.008,0,h*.115,.063);
  bevel(tail,reverse,.115,.023,.02,.009,0,-.071,.083);
  pack(tail);
  path(optics,seam,.005,t=>[k*(.623+.018*t),.523+t*.447,3.038]);
  bevel(optics,ruby,.244,.02,.021,.009,k*.667,.397,3.095);
  bevel(optics,chrome,.229,.06,.047,.021,k*.637,.215,3.086);
  bevel(optics,black,.199,.042,.017,.008,k*.637,.215,3.1035);
 }
 bevel(optics,paint,1.273,.432,.096,.043,0,.758,3.031);
 bevel(optics,chrome,1.289,.024,.031,.011,0,.91,3.079);
 bevel(optics,smoke,.475,.159,.012,.005,0,.746,3.081);
 bevel(optics,chrome,.432,.014,.018,.005,0,.832,3.087);
 mesh(optics,plate,new T.PlaneGeometry(.395,.128),0,.747,3.091);
 bevel(optics,brake,.41,.022,.038,.01,0,1.166,2.095);
 pack(hull);pack(optics);pack(windowSet);
 const glaze=H.cabinOccluders(windowSet,glass);
 // Reuse the existing two independent road cameras. The optics helper
 // captures object references at registration, so rig labels can then be local.
 const renderMirrors=mobile?undefined:sedanOptics(body);
 for(const k of ['L','R'])body.getObjectByName('960-mirror-'+k).name='Phantom-mirror-'+k;
 const cab=interior(body,M,H,rear,{bevel,alloy,smoke,jewel,piping,bead,physical,shadow});
 function update(a){
  glaze(a.view);cab.update(a);
  drl.emissiveIntensity=.62+.7*(a.env?.night||0);
 }
 return {wheels,renderMirrors,eye:[-.391,1.364,.269],eyePitch:-.214,front:[0,1.357,-1.092],frontPitch:-.124,wheelbase:wb,track,update};
}
