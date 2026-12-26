// Taiwan roadside passenger cars. Dimensions in metres. Origin under the
// centre of the overall length, front -Z. No badges or copied registrations.
import * as T from '../vendor/three.module.min.js';
const {PI,cos,sin,abs,max,min,sqrt,pow}=Math;
const tau=2*PI,sg=[-1,1],flat=(a,b,t)=>a+(b-a)*t,cl=x=>min(1,max(x,0));
function lerp(a,b,t){return a.map((x,i)=>flat(x,b[i],t))}
function posAt(u,seq){
 const j=min(seq.length-2,Math.floor(cl(u)*(seq.length-1)));
 return lerp(seq[j],seq[j+1],cl(u)*(seq.length-1)-j);
}
// body length / width / height / wheelbase / axle offsets and track widths,
// radius / section / rim, glazing belt, roof pillars, bumper returns and crown
const shapes={
 altis:{size:[4.620,1.775,1.460,2.700],ax:[.938,1.520,1.520],tyre:[.317,.195,.1905],end:[.307,.246],belt:[.737,.873,.909,.973,.933],cab:[-1.214,-.505,.766,1.663],divider:[.402,.438,.888,.884],narrow:.148,sill:.166,spokes:7},
 camry:{size:[4.885,1.840,1.445,2.825],ax:[.975,1.590,1.606],tyre:[.334,.215,.216],end:[.385,.296],belt:[.694,.855,.932,.987,.922],cab:[-1.297,-.484,.744,1.835],divider:[.418,.429,.832,.793],narrow:.156,sill:.154,spokes:10},
 fit:{size:[3.990,1.695,1.525,2.530],ax:[.803,1.475,1.465],tyre:[.310,.185,.203],end:[.293,.202],belt:[.719,.837,.923,1.019,1.032],cab:[-1.432,-.592,1.403,1.868],divider:[.461,.427,.784,.775],narrow:.132,sill:.163,spokes:5},
 rav4:{size:[4.600,1.855,1.685,2.690],ax:[.910,1.605,1.625],tyre:[.364,.225,.229],end:[.267,.180],belt:[.918,1.011,1.043,1.085,1.121],cab:[-1.145,-.487,1.691,2.174],divider:[.409,.366,.722,.699],narrow:.133,sill:.205,spokes:5},
 wish:{size:[4.635,1.720,1.590,2.750],ax:[.966,1.505,1.510],tyre:[.317,.195,.1905],end:[.291,.197],belt:[.706,.841,.900,1.005,1.026],cab:[-1.512,-.636,1.789,2.218],divider:[.438,.400,.752,.721],narrow:.114,sill:.175,spokes:6}
};
export function makeAuto(id,far=false){
 const taxi=id==='taxiWish'||id==='taxiAltis';
 const kind=taxi?(id==='taxiWish'?'wish':'altis'):id;
 const S=shapes[kind];
 if(!S)throw Error('Unknown auto '+id);
 const cam=kind==='camry',fit=kind==='fit',mpv=kind==='wish',uv=kind==='rav4',saloon=cam||kind==='altis';
 const [len,breadth,H,wb]=S.size,L=len/2,W=breadth/2,[R,tw,rim]=S.tyre,
   zF=-L+S.ax[0],zB=zF+wb,front=-L+S.end[0],rear=L-S.end[1];
 const root=new T.Group(); root.name='Street · '+id+(far?' · low':'');
 root.userData.blueprint={id,kind,nominal:S.size,axles:[zF,zB],tracks:S.ax.slice(1)};
 // One indexed surface for each material. Vertex normals across panel
 // boundaries are kept separate at shut lines and hard creases.
 const bins=new Map();
 function finish(hex,rough=.52,metal=.08,opacity=1){
  const m=new T.MeshStandardMaterial({color:hex,roughness:rough,metalness:metal,side:T.DoubleSide});
  if(opacity<1){m.transparent=true;m.opacity=opacity;m.depthWrite=false;m.forceSinglePass=true}
  const b={m,p:[],ix:[]};bins.set(m,b);return b;
 }
 const paint=finish(0xffffff,.245,.39);paint.m.userData.paint=true;
 const tyre=finish(0x17191b,.83,.002),liner=finish(0x090d11,.62,.02),dark=finish(0x2e343c,.46,.17),
   alu=finish(0xb8c0c4,.235,.75),reflect=finish(0xe5e9df,.14,.36),red=finish(0x9f0a12,.177,.205),
   flare=finish(0xe42420,.148,.16),signal=finish(0xe39b3c,.197,.19),cloth=finish(taxi?0x5e5952:0x444447,.86,.01),
   glass=finish(far?0x293a44:0x29404a,.114,.105,far?1:.41),tinted=finish(0x172930,.121,.081,far?1:.61),
   white=finish(0xecebe3,.441,.052),taxiBlue=taxi?finish(mpv?0x115c70:0x274574,.265,.31):paint;
 const wheelMat=uv?dark:alu;
 function grid(b,n,h,fn){
  const {p,ix}=b,offset=p.length/3;
  for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
   p.push(...fn(i/n,j/h,i,j));
   if(j&&i){
    const q=offset+i+j*(n+1);
    ix.push(q-n-2,q-n-1,q,q-n-2,q,q-1);
   }
  }
 }
 // Evaluate tangents on the continuous panel, not on the long diagonal
 // of each quad. Keeps the studio reflection smooth across bumper rows.
 const customNormals=new Map();
 function shell(b,n,rows,fn){
  const start=b.p.length/3;
  grid(b,n,rows.length-1,(u,v,i,j)=>fn(u,rows[j]));
  if(far)return;
  const normal=customNormals.get(b)||[];
  customNormals.set(b,normal);
  const t=new T.Vector3(),h=new T.Vector3(),p=new T.Vector3(),eps=.00027;
  for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=rows[j];
   t.fromArray(fn(cl(u+eps),v)).sub(p.fromArray(fn(cl(u-eps),v)));
   h.fromArray(fn(u,cl(v+eps))).sub(p.fromArray(fn(u,cl(v-eps))));
   t.cross(h).normalize();
   normal.push([start+j*(n+1)+i,t.x,t.y,t.z]);
  }
 }
 function box(b,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const r=new T.Euler(rx,ry,rz,'YXZ');
  const p=Array.from({length:8},(_,i)=>new T.Vector3(i&1?w/2:-w/2,i&2?h/2:-h/2,i&4?d/2:-d/2).applyEuler(r).add(new T.Vector3(x,y,z)).toArray());
  for(const f of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])grid(b,1,1,(_,__,i,j)=>p[f[j?3-i:i]]);
 }
 function pod(b,x,y,z,w,h,d,n=10,m=5){
  grid(b,n,m,(u,v)=>[x+w*cos(tau*u)*sin(PI*v),y-h*cos(PI*v),z+d*sin(tau*u)*sin(PI*v)]);
 }
 function rod(b,width,a,c,n=5){
  const axis=new T.Vector3(...c).sub(new T.Vector3(...a)).normalize(),
    rb=new T.Vector3(0,abs(axis.y)>.89?0:1,abs(axis.y)>.89?1:0).cross(axis).normalize(),
    rt=axis.clone().cross(rb);
  grid(b,n,1,(u,v)=>new T.Vector3(...(v?c:a)).addScaledVector(rb,width*cos(u*tau)).addScaledVector(rt,width*sin(u*tau)).toArray());
 }
 // Lower shell. Wheel arches are cut out of the side surfaces, including
 // the wheel-well returns. Flared shoulders and sill indentation follow y.
 const lo=S.sill,[A,B,C]=S.cab,D=min(rear-.024,S.cab[3]);
 function belt(z){
  const [f,b,c,d,e]=S.belt;
  const r=[front,A,0,min(D,rear-.001),rear];
  if(z<A)return flat(f,b,cl((z-front)/(A-front))**.76);
  if(z<0)return flat(b,c,cl((z-A)/(-A)));
  if(z<r[3])return flat(c,d,cl(z/r[3]));
  return flat(d,e,cl((z-r[3])/(rear-r[3])));
 }
 function half(z,y){
  const u=cl((y-lo)/(belt(z)-lo));
  const q=min(abs(z-zF),abs(z-zB));
  const shoulder=.018*cl(1.46-q*1.75);
  return W-.034+shoulder+.016*sin(u*PI)-.019*pow(u,7)-.024*pow(1-u,5)
      +.014*Math.exp(-pow((u-.824)/.068,2))-.012*(cam||fit?1:.46)*Math.exp(-pow((u-.38-.12*z)/.11,2));
 }
 const edge=(s,z,y,d=0)=>[s*(half(z,y)+d),y,z];
 const cut=R+(uv?.075:.053);
 function samples(){
  const arr=[];
  function lines(a,b,n){
   for(let i=0;i<n;i++)arr.push([flat(a,b,i/n),lo]);
  }
  function arch(z){
   const n=far?8:20;
   arr.push([z-cut,lo],[z-cut,R]);
   for(let j=1;j<n;j++){
    const u=j*PI/n;let dx=-cos(u),dy=sin(u);
    if(uv){dx=Math.sign(dx)*pow(abs(dx),.77);dy=pow(dy,.73)}
    arr.push([z+cut*dx,R+cut*dy]);
   }
   arr.push([z+cut,R]);
  }
  lines(front,zF-cut,far?2:7);arch(zF);lines(zF+cut,zB-cut,far?6:24);arch(zB);lines(zB+cut,rear,far?2:9);arr.push([rear,lo]);return arr;
 }
 const st=samples();
 for(const s of sg){
  const yn=far?[0,.46,1]:[0,.044,.084,.14,.21,.28,.35,.42,.49,.56,.60,.63,.663,.695,.729,.763,.824,.891,.933,.96,1];
  grid(paint,st.length-1,yn.length-1,(u,v,i,j)=>{
   const [z,base]=st[i];return edge(s,z,flat(base,belt(z),yn[j]));
  });
  for(const wz of [zF,zB]){
   const well=st.filter(q=>q[1]>=R-.001&&abs(q[0]-wz)<cut+.001);
   for(const dz of [-cut,cut])if(dz<0)well.unshift([wz+dz,lo]);else well.push([wz+dz,lo]);
   const mask=(u,v,i)=>{const [z,y]=well[i];return [s*flat(half(z,y)+.001,W-.31,v),y,z]};
   grid(liner,well.length-1,1,mask);
   grid(liner,well.length-1,1,(u,v,i)=>[s*(W-.31),flat(lo,well[i][1],v),well[i][0]]);
   if(!far||uv)grid(uv?dark:paint,well.length-1,far?1:3,(u,v,i)=>{
    const [z,y]=well[i],extra=(uv?.052:.023)*v,Z=z+(z-wz)/cut*extra,Y=y+max(0,(y-R)/cut)*extra;
    return edge(s,Z,Y,.002+.008*sin(PI*v));
   });
  }
  const sill=uv?dark:paint;
  box(sill,s*(W-.042),lo+.037,(zB+zF)/2,.063,.091,wb-2*cut-.045);
  if(!far){
   const sculpt=(z,t)=>edge(s,z,lo+.089+.056*cl((z-zF)/wb)+t,.005);
   grid(uv?alu:paint,17,2,(u,v)=>sculpt(flat(zF+cut+.012,zB-cut-.012,u),.019*v));
   // Two crisp shoulders with the GK's rising side scallop.
   grid(paint,35,2,(u,v)=>{
     const z=flat(zF+(fit?.395:.065),zB,u),y=belt(z)-.065-(fit?.128:.052)*(1-u)+.015*v;
     return edge(s,z,y,.004+.005*sin(PI*v));
   });
  }
 }
 box(liner,0,lo+.112,0,2*W-.544,.23,len-.57);
 // Horizontal bumper sections sweep into the same side returns.
 function face(back,x,y,push=0){
  const side=back?rear:front,m=back?1:-1;
  const u=cl((y-lo)/(belt(side)-lo)),a=cl(abs(x)/half(side,y));
  const q=back?S.end[1]:S.end[0];
  const curve=.24*a*a+.76*a**7;
  const nose=back?.028+.033*pow(1-u,6)+.024*pow(u,5)+.013*Math.exp(-pow((u-.675)/.089,2))
                 :.032+.025*pow(1-u,3)+.044*u**4;
  // The end tangent turns into the fender rather than forming a sharp corner.
  x*=1+.982*a**8*(1-a);
  return [x,y,m*(L-flat(nose,q,curve)+push)];
 }
 for(const back of [false,true]){
  const z=back?rear:front,yTop=belt(z);
  const hrows=far?[0,.46,1]:[0,.044,.084,.14,.21,.28,.35,.42,.49,.56,.60,.63,.663,.695,.729,.763,.824,.891,.933,.96,1];
  shell(paint,far?12:54,hrows,(u,v)=>{
   const y=flat(lo,yTop,v);return face(back,(2*u-1)*half(z,y),y);
  });
  function apron(material,halfBase,halfTop,y0,y1,push=0,arc=0){
   grid(material,far?8:28,far?1:4,(u,v)=>{
    const a=u*2-1,x=flat(halfBase,halfTop,v)*a;
    return face(back,x,flat(y0,y1,v)+arc*a*a,push);
   });
  }
  // The lower valance ends exactly at the side edge of the curved bumper.
  grid(uv?dark:liner,far?12:54,far?1:3,(u,v)=>{
   const x=2*u-1,y=lo+(uv?.145:.049)*v+.01*x*x;
   const p=face(back,x*half(z,y),y,.007*(1-x**8));
   p[0]+=x**9*.004;p[1]-=.011*(1-v);return p;
  });
  if(!far&&uv)for(const s of sg)grid(dark,8,2,(u,v)=>{
   const span=back?rear-zB-cut-.046:zF-cut-front-.046;
   return edge(s,z+(back?-1:1)*span*u,lo+(.155-.031*sin(u*PI))*v-.011*(1-v),.004+.002*sin(u*PI));
  });
  if(!back){
   const gy=uv?.755:cam?.608:fit?.471:mpv?.423:.512;
   apron(liner,cam?.774:uv?.435:fit?.454:mpv?.399:.597,uv?.606:fit?.339:cam?.339:mpv?.412:.391,lo+.058,gy,.012,uv?-.071:fit?.027:.009);
   if(!far){
    const n=uv?6:cam?9:6;
    for(let i=0;i<n;i++){
     const y=flat(lo+.094,gy-.037,i/(n-1));
     const a=flat(cam?.697:uv?.404:mpv?.393:fit?.398:.527,uv?.551:fit?.312:mpv?.384:.353,i/(n-1));
     apron((cam&&i%2)||(!cam&&!uv&&i===0)?alu:dark,a,a,y,y+.013,.019,uv?-.032:.006);
    }
    if(uv)for(let i=-4;i<=4;i++){
     const x=i*.111;
     grid(dark,2,2,(u,v)=>face(false,x+.013*u+.038*(v-.5),flat(.381,.72,v),.022));
    }
   }
   const centerY=yTop-(fit?.199:uv?.126:cam?.142:mpv?.147:.094);
   apron(fit||mpv||uv?liner:dark,fit?.317:mpv?.186:.302,fit?.492:mpv?.517:.463,centerY-.029,yTop-.023,.009,.011);
   apron(uv?dark:alu,mpv?.142:.293,.448,centerY-.009,centerY+(fit?.038:.018),.018,mpv?.104:cam?.053:.034);
  }else{
   const y=saloon?.55:mpv?.585:.693;
   apron(dark,.219,.265,y-.104,y+.105,.012,.018);
   apron(uv?dark:alu,.269,.306,y+.099,y+.121,.019,.016);
   if(!far)for(const s of sg){
    if(!fit&&!(taxi||mpv))rod(alu,.042,[s*.627,lo+.014,L-.168],[s*.627,lo+.014,L-.031],12);
    if(!fit&&!(taxi||mpv))rod(liner,.035,[s*.627,lo+.014,L-.066],[s*.627,lo+.014,L-.025],12);
   }
  }
  // Short no-data plates. No registration text or fleet markings.
  const py=back?(saloon?.55:mpv?.585:.693):uv?.467:cam?.392:.382;
  apron(liner,.207,.207,py-.09,py+.09,.027);
  apron(taxi?white:reflect,.193,.193,py-.078,py+.078,.031);
  if(!far){
   for(const x of [-.138,.138])pod(dark,...face(back,x,py+.054,.033),.006,.006,.003,6,3);
   // The same non-identifying fictional marker on each vehicle.
   for(const [x1,y1,x2,y2] of [[-.082,.032,-.061,0],[-.041,.032,-.061,0],[-.061,0,-.061,-.031],[-.029,.03,-.029,-.031],[-.029,.03,0,-.011],[0,-.011,.029,.03],[.029,.03,.029,-.031],[.083,.03,.049,.03],[.049,.03,.049,0],[.049,0,.083,0],[.083,0,.083,-.031],[.083,-.031,.049,-.031]]){
    rod(taxi?red:dark,.004,face(back,x1*(back?1:-1),py+y1,.033),face(back,x2*(back?1:-1),py+y2,.033),4);
   }
  }
 }

 // Wind tunnel outline. Individual A/B/C pillars are ruled patches;
 // the front and rear glass edges share the exact cowl/roof curves.
 const roofH=(u)=>H-(uv?.02:mpv?.018:0)-.049*pow(2*u-1,2);
 const rw=(u)=>W-S.narrow-.036*pow(abs(2*u-1),2);
 const roof=(x,u)=>[x*rw(u),roofH(u)-.059*x*x-.017*x**8,flat(B,C,u)+(.054-.106*u)*(x*x-1)];
 const sidelight=(s,u,v,d=0)=>{
   const z=flat(A,D,u),pt=lerp(edge(s,z,belt(z)),roof(s,u),v);
   pt[0]+=s*(.033*sin(v*PI)+d);pt[1]+=.014*sin(v*PI);
   return pt;
 };
 function cowl(back,x){
   const z=back?D:A;
   const p=[x*half(z,belt(z)),belt(z)+.032*(1-x*x),z+(back?(saloon?.113:.039):-.113)*(1-x*x)];
   if(back&&!saloon){
    const lip=face(true,x*half(rear,belt(rear)),belt(rear));
    p[2]=flat(z,lip[2]-.055,1-pow(x,8));
    p[1]=flat(belt(z),belt(rear)+.013,1-pow(x,6));
   }
   return p;
 }
 function shield(back,x,v,d=0){
   const u=back?1:0,pt=lerp(cowl(back,x),roof(x,u),v);
   pt[0]+=x*.033*sin(v*PI);pt[1]+=.014*sin(v*PI)+d*.47;
   pt[2]+=(back?1:-1)*(.041*sin(PI*v)*(1-x*x)+d);return pt;
 }
 for(const back of [false,true]){
  const end=back?rear:front;
  grid(paint,far?12:32,far?4:11,(u,v)=>{
   const a=2*u-1,w=flat(end,back?D:A,v);
   const p=lerp(face(back,a*half(end,belt(end)),belt(end)),cowl(back,a),v);
   p[1]+=belt(w)-flat(belt(end),belt(back?D:A),v)+(.028-.033*abs(a))*sin(v*PI)*(back?.56:1);
   p[1]+=sin(v*PI)*.019*Math.exp(-((abs(a)-.763)**2)*168);
   p[0]=flat(p[0],a*half(w,belt(w)),sin(v*PI)*.48);
   if(back&&!saloon)p[1]=flat(belt(end),cowl(back,a)[1],v);
   return p;
  });
  if(!far&&(!back||saloon))for(const s of sg){
    grid(dark,10,1,(u,v)=>{
     const a=s*((back?.784:.832)+v*.006),w=flat(end,back?D:A,u);
     const p=lerp(face(back,a*half(end,belt(end)),belt(end)),cowl(back,a),u);
     p[1]+=belt(w)-flat(belt(end),belt(back?D:A),u)+(.028-.033*abs(a))*sin(u*PI)*(back?.56:1)+sin(u*PI)*.019*Math.exp(-((abs(a)-.763)**2)*168)+.003;
     p[0]=a*half(w,belt(w));return p;
    });
  }
  const ww=back?(saloon?.822:.907):.931;
  const border=(t)=>ww-.033*t*t;
  grid(back?tinted:glass,far?6:24,far?3:10,(u,v)=>shield(back,(2*u-1)*border(v),v));
  for(const s of sg){
   grid(paint,far?1:4,far?3:8,(u,v)=>shield(back,s*flat(border(v),1,u),v));
   if(!far)grid(liner,1,10,(u,v)=>shield(back,s*(border(v)+.004-u*.029),v,.005));
  }
  if(!far){
   for(const edgeT of [0,.949])grid(liner,16,1,(u,v)=>shield(back,(2*u-1)*border(edgeT),edgeT+v*.051,.004));
   if(back){
    const r=shield(true,0,.899,.002);box(red,r[0],r[1]-.025,r[2]-.036,.324,.022,.031);
    for(let j=0;j<8;j++)grid(dark,22,1,(u,v)=>shield(true,(u*2-1)*.787,.127+.091*j+v*.0039,.006));
    if(!saloon)rod(liner,.011,shield(true,-.57,.095,.011),shield(true,.11,.149,.018));
   }else for(const x of [-.489,.244])rod(liner,.011,shield(false,x-.34,.073,.012),shield(false,x+.34,.123,.012));
  }
 }
 grid(taxi&&!mpv?taxiBlue:paint,far?6:18,far?5:14,(u,v)=>roof(2*u-1,v));
 if(!far&&cam)grid(tinted,14,9,(u,v)=>{const p=roof((2*u-1)*.749,.129+.42*v);p[1]+=.004;return p});
 if(uv||mpv)for(const s of sg)grid(dark,far?4:15,far?4:8,(u,v)=>{
  const p=roof(.828*s,.047+.902*u);return [p[0]+.027*cos(v*tau),p[1]+.04*abs(sin(PI*u))+.023*sin(v*tau),p[2]]
 });
 if(!saloon){
  const p=roof(0,1);
  const lip=(s,v,r=1)=>[(W-.121-.023*pow(abs(s),8))*s,p[1]-.032-.056*s*s+.032*r*sin(v*tau),p[2]+.096+.139*r*cos(v*tau)-s*s*.029];
  grid(paint,far?6:16,far?4:10,(u,v)=>lip(2*u-1,v));
  for(const s of sg)grid(paint,far?4:10,1,(u,v)=>lip(s,u,v));
  box(liner,0,p[1]-.068,p[2]+.164,1.31,.027,.105);
  box(red,0,p[1]-.062,p[2]+.229,.346,.023,.014);
 }
 for(const s of sg){
  const [b0,b1,c0,c1]=S.divider;
  // Separate quarter windows and side openings. The rear aperture tapers
  // into a sail panel on the sedans, an upright D-post on the MPVs.
  const endT=(v)=>1-(saloon?.13:uv?.104:.075)*v*v-.024*v;
  const openAt=(v)=>[.039+.008*v,flat(b0,b1,v)-.022,flat(b0,b1,v)+.022,flat(c0,c1,v)-.01,flat(c0,c1,v)+.01,endT(v)];
  for(let j=0;j<5;j++)grid(j%2?liner:j<2?glass:tinted,far?2:j%2?2:8,far?2:6,(u,v)=>{
   const h=.048+v*.848,a=openAt(h);
   const q=flat(a[j],a[j+1],u);
   return sidelight(s,q,h,0);
  });
  for(const j of [0,1])grid(paint,far?1:4,far?2:7,(u,v)=>sidelight(s,j?flat(endT(v),1,u):u*(.039+.008*v),v,.001));
  for(const top of [0,1])grid(paint,far?8:23,far?1:3,(u,v)=>sidelight(s,u,top?.896+.104*v:.048*v,.001));
  if(!far){
   for(const [y,mat] of [[.046,uv?liner:alu],[.887,dark]])grid(mat,23,1,(u,v)=>{
    const h=y+.022*v;return sidelight(s,flat(openAt(h)[0],endT(h),u),h,.006);
   });
   for(const j of [0,1,2,3,4,5])grid(liner,1,8,(u,v)=>{
    const h=.048+v*.848;return sidelight(s,openAt(h)[j]+(u-.5)*.008,h,.003);
   });
   if(fit||mpv)grid(liner,1,7,(u,v)=>sidelight(s,.135-.049*v+u*.013,.054+v*.835,.005));
   // Door gaps and recessed handles.
   for(const [r1,r2,r3] of [[.097,.083,.067],[b0+.014,b0+.012,b0],[c0-.13,c0-.029,c0]]){
    grid(liner,1,15,(u,v)=>{
     let z=flat(A,D,flat(r1,r3,v)+(r2-.5*(r1+r3))*sin(PI*v))+.005*u;
     z=max(z,zF+cut+.013);
     let y=flat(lo+.064,belt(z),v);
     const gap=abs(z-zB);
     if(gap<cut)y=max(y,R+sqrt(max(0,cut*cut-gap*gap))+.03);
     return edge(s,z,y,.006);
    });
   }
   for(const t of [b0-.053,c0-.091]){
    const z=flat(A,D,t),y=belt(z)-.109;
    pod(dark,...edge(s,z,y,.004),.013,.029,.075);
    pod(taxi?alu:paint,...edge(s,z,y,.024),.016,.017,.106);
   }
   const bottom=flat(A,D,.124);
   rod(liner,.027,edge(s,bottom,belt(bottom)),[s*(W+.053),belt(bottom)+.071,bottom+.029],8);
   pod(liner,s*(W+.074),belt(bottom)+.117,bottom+.046,.103,.071,.089);
   pod(paint,s*(W+.074),belt(bottom)+.133,bottom+.038,.106,.058,.089);
   pod(alu,s*(W+.074),belt(bottom)+.122,bottom+.118,.091,.049,.014);
   rod(reflect,.007,[s*(W+.107),belt(bottom)+.111,bottom-.039],[s*(W+.171),belt(bottom)+.117,bottom+.021]);
  }
 }

 // Each optical assembly has its own inboard and fender-end contours.
 // Each sample is x fraction / lower edge / upper edge above the road.
 const fore=cam?[[.31,.547,.617],[.482,.582,.65],[.683,.582,.676],[.845,.618,.70],[.988,.667,.711]]:
  fit?[[.268,.527,.616],[.475,.562,.658],[.757,.575,.714],[.94,.641,.733],[.981,.672,.731]]:
  uv?[[.453,.699,.794],[.59,.727,.813],[.752,.701,.826],[.917,.758,.885],[.986,.786,.9]]:
  mpv?[[.282,.535,.64],[.5,.539,.654],[.694,.555,.686],[.85,.583,.702],[.995,.635,.717]]:
  [[.298,.547,.639],[.534,.558,.673],[.711,.568,.681],[.887,.606,.731],[.99,.646,.75]];
 const aft=cam?[[.32,.795,.851],[.588,.754,.849],[.647,.681,.866],[.87,.72,.899],[.99,.786,.889]]:
  fit?[[.444,.803,.867],[.668,.809,.945],[.741,.751,1.001],[.918,.784,1.015],[.998,.893,.978]]:
  uv?[[.294,.864,.948],[.528,.887,.971],[.692,.854,1.023],[.882,.876,1.039],[.992,.924,1.046]]:
  mpv?[[.315,.819,.901],[.537,.803,.928],[.736,.778,.982],[.926,.752,.987],[.999,.811,.961]]:
  [[.312,.731,.813],[.517,.718,.847],[.677,.667,.867],[.863,.662,.896],[.99,.719,.873]];
 for(const s of sg)for(const back of [false,true]){
   const list=back?aft:fore;
   const z=back?rear:front;
   const reach=back?(uv?.37:saloon?.257:mpv?.167:.116):(uv?.193:fit?.167:mpv?.28:.224);
   // One continuous shell wraps the full corner. All optical layers sample
   // the same breakpoints and wrap curve, including the thin light guide.
   const lit=(a,v,d=0)=>{
    const [x0,l,h]=posAt(min(1,a),list),q=cl((a-1)*4),yTip=min(belt(z)-.005,h);
    let y=flat(l,yTip,v);
    const gap=.006+d+.003*sin(v*PI);
    if(a>=1){
     const wz=z+(back?-1:1)*reach*q;
     const hi=min(belt(wz)-.006,yTip+q*(back?.018:.062));
     y=hi-(1-v)*(yTip-l)*(1-.83*q);
     return edge(s,wz,y,gap);
    }
    const x=x0/list[4][0];
    const t=cl((x-.689)/.31),theta=t*t*(3-2*t)*PI*.5;
    const p=face(back,s*x*half(z,y),y,gap*cos(theta));
    p[0]+=s*gap*sin(theta);return p;
   };
   if(far){
    grid(back?red:reflect,5,1,(u,v)=>lit(1.25*u,v));
   }else{
    const band=(mat,low,high,d,start=0,stop=1.25,n=25,m=1)=>grid(mat,n,m,(u,v)=>lit(flat(start,stop,u),flat(low,high,v),d));
    band(liner,0,1,0,0,1.25,25,3);
    band(back?red:reflect,.047,.95,.004,0,1.25,25,4);
    if(back){
     band(flare,.151,.239,.008);
     band(flare,.792,.872,.008);
     band(white,.475,.632,.009,.1,1.2,22);
     band(reflect,.526,.56,.011,.1,1.2,22);
     grid(liner,1,4,(u,v)=>lit((uv?.573:mpv?.54:fit?.418:cam?.527:.54)+u*.011,v,.014));
     grid(flare,12,1,(u,v)=>face(true,s*(.553+u*.206),lo+.156+.032*v+.036*u,.014));
     grid(dark,18,1,(u,v)=>face(true,s*(u*.678),.467+.004*v+.058*u*u,.009));
    }else{
     for(const a of [.232,.52]){
      const [x,bot,top]=posAt(a,list),p=lit(a,.465,.011);
      const radius=(top-bot)*.354;
      pod(dark,...p,radius*1.35,radius,.016,12,5);
      pod(alu,p[0],p[1],p[2]-.012,radius*.979,radius*.88,.013,10,5);
      pod(reflect,p[0],p[1],p[2]-.017,radius*.733,radius*.654,.013,10,5);
     }
     band(signal,.198,.643,.008,.75,1.2,9);
     band(white,.802,.90,.012,.05,1.25,24);
     const yi=uv?.477:cam?.407:fit?.361:mpv?.299:.348;
     grid(liner,7,2,(u,v)=>face(false,s*(W-(cam?.195:uv?.218:fit?.251:.266)+u*(cam?.135:uv?.166:.198)-.025*v),yi-.075+(uv?.211:cam?.161:fit?.154:.119)*v+(mpv?-.022:cam?-.039:.041)*u,.012));
     if(cam||fit)grid(alu,2,2,(u,v)=>face(false,s*(W-.097-.093*v+.016*u),yi+.128*v-.064,.015));
     if(uv||mpv)grid(alu,11,1,(u,v)=>face(false,s*(.38+.367*u),yi-.064+.019*v-.016*u,.017));
     const fog=face(false,s*(W-(uv?.135:cam?.142:.157)),yi,.019);
     pod(alu,...fog,.047,.04,.016);
     pod(reflect,fog[0],fog[1],fog[2]-.013,.036,.029,.018);
    }
   }
   if(fit&&back)grid(red,3,far?3:10,(u,v)=>{
    const h=.019+v*.825;return shield(true,s*flat(.826,.968,u),h,.012);
   });
 }
 if(!far){
  // Frame the luggage aperture at the hinge line and the boot latch.
  for(const s of sg){
   const p0=saloon?.575:mpv?.633:uv?.636:.592;
   grid(liner,1,16,(u,v)=>{
     const xx=flat(p0-.025,p0+.035,v)+.005*u-.077*(1-v)**4;
     return face(true,s*xx,flat(.487,belt(rear)-.013,v),.011);
   });
   grid(alu,14,1,(u,v)=>face(true,s*u*(saloon?.284:uv?.269:fit?.373:.263),(saloon?.767:fit?.859:uv?.912:.847)+v*.017+u*.009,.008));
   if(mpv||fit||uv){
    if(s===1)grid(dark,24,1,(u,v)=>shield(true,(u*2-1)*.91,.034*v,.009));
    // Integral rear quarter window trim.
    grid(liner,1,11,(u,v)=>sidelight(s,1-(uv?.104:.075)*pow(v*.842+.049,2)-.024*(v*.842+.049)+u*.007,v*.842+.049,.004));
   }
  }
 }
 // Wheels: rubber tread to outer sidewall, rim lip, rotor, inset barrel,
 // cast spokes and a small dust cap. Track is measured between tyre centres.
 for(const s of sg)for(const z of [zF,zB]){
  const x=S.ax[z===zF?1:2]*.5;
  const ring=(b,N,r1,r2,w1,w2)=>grid(b,N,1,(u,v)=>[s*(x+flat(w1,w2,v)),R+cos(u*tau)*flat(r1,r2,v),z+sin(u*tau)*flat(r1,r2,v)]);
  const n=far?10:30,t=tw*.5;
  const profile=far?[[0,-t],[R,-t],[R,t],[rim,t]]:[[0,-t*.86],[R-.03,-t],[R,-t*.76],[R,t*.77],[R-.018,t*.95],[R-.032,t],[rim+.032,t+.005],[rim+.012,t],[rim,t-.009]];
  grid(tyre,n,profile.length-1,(u,v,i,j)=>{
    const [radius,w]=profile[j];return [s*(x+w),R+cos(tau*u)*radius,z+sin(tau*u)*radius];
  });
  ring(alu,n,rim,rim*.94,t-.004,t+.007);
  ring(far?alu:dark,n,rim*.94,0,t-.009,t-.009);
  if(!far){
   ring(tyre,n,rim+.034,rim+.037,t+.006,t+.006);
   ring(dark,n,rim*.76,rim*.28,t-.006,t-.006);
   ring(alu,n,rim*.706,rim*.686,t-.005,t-.005);
   ring(wheelMat,n,.051,.036,t+.011,t+.014);
   ring(dark,n,.036,0,t+.014,t+.014);
   const spokes=taxi?9:S.spokes;
   for(let j=0;j<spokes;j++){
    const q=j*tau/spokes;
    for(const dir of (uv||fit?sg:[1])){
     grid(alu,2,3,(u,v)=>{
      const angle=q+(u-.5)*(.55-.416*v)+v*(uv||fit?.178:.083)*dir;
      const span=flat(.045,rim*.96,v),depth=t+.009-.005*v+.005*sin(u*PI);
      return [s*(x+depth),R+cos(angle)*span,z+sin(angle)*span];
     });
    }
   }
   for(let j=0;j<(fit?4:5);j++){
    const q=j*tau/(fit?4:5);
    pod(alu,s*(x+t+.015),R+.041*cos(q),z+.041*sin(q),.008,.008,.008,5,3);
   }
  }
 }
 if(!far){
  // Cabin furniture is visible through actual transparent glass.
  const row1=fit?-.182:mpv?-.253:uv?-.21:-.243;
  box(liner,0,.401,0,W*1.85,.104,wb);
  box(dark,0,belt(A)-.066,A+.229,2*(W-.122),.167,.459,-.095);
  for(const s of sg){
   box(liner,(W-.106)*s,.704,(A+D)/2,.084,.403,D-A-.111);
   for(const z of [row1,row1+(saloon?.906:.856)]){
    const y=uv?.672:mpv||fit?.588:.518;
    pod(cloth,.402*s,y,z-.093,.235,.094,.264,9,5);
    pod(cloth,.402*s,y+.271,z+.091,.229,.315,.102,10,6);
    pod(cloth,.402*s,y+.617,z+.119,.135,.104,.084,9,6);
    for(const hole of [-.052,.052])rod(alu,.008,[.402*s+hole,y+.49,z+.121],[.402*s+hole,y+.6,z+.121]);
   }
  }
  if(mpv)box(cloth,0,.794,1.523,1.281,.378,.147);
  if(saloon)box(dark,0,belt(D)-.046,D-.224,2*(W-.106),.078,.463);
  const steer=taxi&&mpv?-.374:-.396;
  grid(tyre,22,6,(u,v)=>{
    const a=.171+.016*cos(v*tau);
    return [steer+cos(tau*u)*a,belt(A)+.019+sin(u*tau)*a,A+.503+.015*sin(v*tau)-.082*sin(u*tau)];
  });
  box(dark,steer,belt(A),A+.491,.134,.093,.069);
  if(!saloon)box(liner,0,.728,D-.352,1.352,.073,.635);
 }
 if(taxi){
  const z=(B+C)*.5-.106,y=H-.009;
  // Fleet accent strips, a raised two-sided roof sign and a meter.
  box(liner,0,y,z,.453,.043,.214);
  grid(white,far?8:20,4,(u,v)=>{
    const a=tau*u;
    return [.229*Math.sign(cos(a))*pow(abs(cos(a)),.39)*(1-.11*v),y+.015+.14*v,.113*Math.sign(sin(a))*pow(abs(sin(a)),.62)*(1-.116*v)+z];
  });
  box(white,0,y+.154,z,.373,.008,.163);
  for(const s of sg){
   if(!far){
    for(const [x,t] of [[-.124,0],[-.04,1],[.048,2],[.129,3]]){
     const line=(u,v,j,k)=>rod(liner,.008,[s*(x+u*.03),y+.087+v*.039,z+s*.121],[s*(x+j*.03),y+.087+k*.039,z+s*.121],4);
     if(t===0){line(-1,1,1,1);line(0,-1,0,1)}
     if(t===1){line(-1,-1,0,1);line(1,-1,0,1);line(-.65,0,.65,0)}
     if(t===2){line(-1,-1,1,1);line(-1,1,1,-1)}
     if(t===3){line(0,-1,0,1);line(-.54,1,.54,1);line(-.54,-1,.54,-1)}
    }
   }
   grid(taxiBlue,12,1,(u,v)=>edge(s,flat(zF+cut+.01,zB-cut-.01,u),lo+.055+.103*v+.043*u,.008));
   if(!far)for(let j=-1;j<2;j++)grid(white,1,1,(u,v)=>edge(s,-.46+.09*j+.051*u+.073*v,lo+.059+.094*v,.014));
  }
  box(liner,0,belt(A)+.029,A+.327,.183,.109,.073);
 }
 for(const b of bins.values()){
  if(!b.p.length)continue;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setIndex(b.ix);
  g.computeVertexNormals();
  for(const [j,x,y,z] of customNormals.get(b)||[])g.attributes.normal.setXYZ(j,x,y,z);
  g.computeBoundingSphere();
  const mesh=new T.Mesh(g,b.m);mesh.name=id+(b.m.userData.paint?' · body':' · parts');
  mesh.castShadow=!b.m.transparent;mesh.receiveShadow=true;root.add(mesh);
 }
 return root;
}
