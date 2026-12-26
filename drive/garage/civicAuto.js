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
 const satin=finish(0x828b92,.414,.458);
 const gun=finish(0x464b52,.295,.60),chrome=finish(0xe8eff4,.141,.865),
       reflector=finish(0xc7d2d8,.24,.784),clear=finish(0xbad6e1,.083,.12,.18),
       ruby=finish(0x960019,.122,.041,.266),rubyDeep=finish(0x690214,.237,.32),
       glassBlue=finish(0x365266,.124,.732),velvet=finish(0x20252b,.916,.004);
 function optic(back,cx,cy,rx,ry,base,depth,projector){
  // An elliptic reflector assembled in layers that follow the panel curvature.
  const layer=(mat,spec,n=24)=>{
   grid(mat,n,spec.length-1,(u,v,i,j)=>{
    const [r,d]=spec[j],a=u*tau;
    const x=cx+cos(a)*rx*r,y=cy+sin(a)*ry*r;
    return face(back,x,y,base+d*depth);
   });
  };
  layer(liner,[[1.18,.05],[1.091,.64],[1.028,.776],[.984,.758]]);
  layer(gun,[[1.11,.594],[1.07,.72],[.994,.79],[.915,.859]]);
  layer(reflector,[[.938,.868],[.864,.943],[.80,.826]]);
  layer(reflector,[[.80,.82],[.63,.36],[.386,.234],[.12,.15],[0,.15]]);
  for(let i=0;i<15;i++){
   grid(i%2?alu:chrome,2,1,(u,v)=>{
    const a=tau*(i+.224*u)/15,r=.29+.494*v;
    return face(back,cx+cos(a)*rx*r,cy+sin(a)*ry*r,base+depth*(.236+.598*v));
   });
  }
  if(projector){
   layer(liner,[[.698,.988],[.644,1.009],[.617,.971],[.509,.886]]);
   layer(glassBlue,[[.59,.873],[.476,1],[.223,1.09],[0,1.13]]);
   layer(clear,[[.55,.976],[.406,1.155],[.23,1.21],[0,1.238]]);
  }else layer(reflect,[[.297,.409],[.212,.892],[.143,.968],[0,.99]]);
  layer(clear,[[.926,.888],[.77,1.139],[.533,1.194],[0,1.24]]);
 }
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
  const span=cl((z-zF-cut)/(wb-2*cut));
  const indent=far?0:sin(span*PI)**1.38*((fit?.023:uv?.016:cam?.017:.012)*Math.exp(-pow((u-.518+span*(fit?.224:.113))/.216,2))
   -.009*Math.exp(-pow((u-.144-.086*span)/.061,2)));
  return W-.034+shoulder-indent+.016*sin(u*PI)-.019*pow(u,7)-.024*pow(1-u,5)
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
  const crease=far?0:(1-a**5)*((back?.012:.009)*Math.exp(-pow((u-(back?.309:.164))/.073,2))-.006*Math.exp(-pow((u-.192)/.07,2)));
  return [x,y,m*(L-flat(nose+crease,q,curve)+push)];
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
  if(!back&&!far){
   // Trapezoidal aperture, chamfered lip, inset channels and winged top bar.
   // The panel equation is shared by the grille, lamps and painted fascia.
   const profile=uv?[[.393,.359],[.468,.377],[.614,.709],[.539,.754],[.367,.774]]:
    cam?[[.524,.202],[.608,.236],[.529,.404],[.374,.541],[.216,.59]]:
    fit?[[.304,.212],[.439,.228],[.397,.315],[.349,.414],[.28,.441]]:
    mpv?[[.487,.214],[.533,.231],[.503,.329],[.411,.418],[.334,.448]]:
         [[.571,.204],[.594,.235],[.503,.352],[.432,.471],[.388,.493]];
   const opening=(u,v,offset=0)=>{
    const [w0,y]=posAt(v,profile);
    return face(false,w0*u,y+(uv?-.018:cam?.012:.008)*u*u,offset);
   };
   grid(liner,44,12,(u,v)=>opening(2*u-1,v,.006));
   for(const s of sg){
    for(const [mat,from,to,depth] of [[dark,1,1.027,.012],[uv?dark:paint,1.027,1.063,.016],[paint,1.063,1.098,.002]]){
     grid(mat,3,16,(u,v)=>opening(s*flat(from,to,u),v,flat(mat===dark?.008:.014,depth,u)));
    }
   }
   for(const v of [0,1])grid(uv?dark:paint,36,2,(u,h)=>{
     const p=opening(2*u-1,v,.007+.008*sin(h*PI));p[1]+=h*(v?1:-1)*.023;return p;
   });
   if(uv){
    // Diamond texture cut into the XA50's satin black grille.
    for(let j=0;j<6;j++){
     const y=.396+j*.059,span=.462+j*.0216;
     for(let i=-8;i<=8;i++){
      const x=(i+(j%2)*.5)*.08;
      if(abs(x)>.946*span)continue;
      for(const t of sg){
       grid(t>0?gun:dark,4,2,(u,v)=>{
        const u0=(u-.5)*2;
        return face(false,x+.0401*u0,y+.0296*t*(1-abs(u0))+.008*t*v,.012+.007*sin(v*PI));
       });
      }
     }
    }
    apron(liner,.368,.396,.258,.331,.012,.021);
    apron(gun,.309,.355,.253,.28,.018,.02);
    for(const s of sg)grid(alu,12,3,(u,v)=>face(false,s*(.313+.354*u),.246+.04*v+.11*u,.018+.005*sin(v*PI)));
   }else{
    const count=cam?10:fit?4:mpv?5:6;
    for(let n=0;n<count;n++){
     const v=.064+.861*n/(count-1);
     grid(cam&&n%2===0?gun:dark,30,3,(u,b)=>{
       const p=opening((2*u-1)*.998,v,.013+.006*sin(b*PI));p[1]+=.014*b;return p;
     });
    }
    if(!cam&&!fit&&!mpv)apron(alu,.608,.616,.206,.219,.018,.018);
   }
   const wing=uv?[[0,.734,.836],[.208,.749,.832],[.35,.778,.82],[.392,.797,.811]]:
    cam?[[0,.568,.64],[.143,.57,.644],[.202,.58,.643],[.286,.606,.634]]:
    fit?[[0,.43,.659],[.119,.464,.661],[.246,.516,.67],[.407,.627,.699]]:
    mpv?[[0,.486,.628],[.154,.491,.631],[.209,.529,.64],[.37,.603,.663]]:
    [[0,.578,.681],[.134,.587,.68],[.273,.616,.678],[.414,.639,.684]];
   for(const s of sg){
    const bar=(u,v,d)=>{
      const [x,y0,y1]=posAt(u,wing);return face(false,s*x,flat(y0,y1,v),d);
    };
    grid(uv?dark:liner,25,6,(u,v)=>bar(u,v,.012));
    grid(uv?gun:alu,33,4,(u,v)=>bar(u,(fit?.137:uv?.067:mpv?.501:.343)+v*(fit?.216:uv?.18:mpv?.29:.322),.018+.005*sin(v*PI)));
    grid(uv?liner:gun,25,2,(u,v)=>bar(u,.841+v*.117,.017));
    if(!uv&&!cam&&!fit)grid(alu,25,2,(u,v)=>bar(u,.059+v*.11,.018+.003*sin(v*PI)));
    const fy=uv?.488:cam?.375:fit?.355:mpv?.339:.321;
    const fx=uv?.717:fit?.645:cam?.744:mpv?.635:.694;
    // A recessed fog-light well at the end of each bumper wing.
    const shape=uv?[[.585,.415,.429],[.66,.386,.585],[.784,.348,.624],[.822,.352,.61]]:
      cam?[[.56,.439,.455],[.672,.266,.542],[.774,.251,.576],[.811,.398,.58]]:
      fit?[[.477,.252,.284],[.584,.238,.486],[.695,.229,.52],[.781,.249,.462]]:
      mpv?[[.538,.242,.252],[.586,.232,.415],[.707,.249,.446],[.748,.365,.408]]:
       [[.535,.329,.346],[.614,.236,.386],[.753,.225,.423],[.781,.229,.424]];
    const facet=(u,v,d)=>{
     const [x,b,h]=posAt(u,shape);return face(false,s*x,flat(b,h,v),d);
    };
    grid(liner,18,6,(u,v)=>facet(u,v,.007));
    for(const k of [0,1]){
      grid(gun,18,4,(u,v)=>facet(u,k+(k?-1:1)*(.014+.071*v),.011+.009*sin(v*PI)));
    }
    grid(uv?dark:alu,5,9,(u,v)=>facet(.963+.035*u,v,.009+.007*sin(u*PI)));
    if(uv||fit||cam)for(let i=0;i<3;i++)grid(dark,14,2,(u,v)=>facet(.25+u*.70,.66+i*.091+v*.031,.012+.004*sin(v*PI)));
    optic(false,s*fx,fy,uv?.05:cam?.043:.047,.038,.007,.024,false);
   }
  }else if(!back){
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
   }
  }
 }
 grid(taxi&&!mpv?taxiBlue:paint,far?6:18,far?5:14,(u,v)=>roof(2*u-1,v));
 if(!far&&cam)grid(tinted,14,9,(u,v)=>{const p=roof((2*u-1)*.749,.129+.42*v);p[1]+=.004;return p});
 if(uv||mpv)for(const s of sg)grid(dark,far?4:25,far?4:10,(u,v)=>{
  const p=roof(.828*s,.047+.902*u);return [p[0]+.027*cos(v*tau),p[1]+.04*abs(sin(PI*u))+.023*sin(v*tau)-(far?0:.031*(2*u-1)**10),p[2]]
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
   // Window reveals and the recessed trailing edge of each handle.
   for(const id of [1,3]){
    grid(gun,2,10,(u,v)=>{
     const h=.051+v*.834;
     return sidelight(s,flat(openAt(h)[id],openAt(h)[id+1],u),h,.003+.002*sin(u*PI));
    });
    grid(velvet,1,12,(u,v)=>{
     const h=.051+v*.834;
     return sidelight(s,flat(openAt(h)[id],openAt(h)[id+1],.39+.095*u),h,.006);
    });
   }
   for(const t of [b0-.053,c0-.091]){
    const z=flat(A,D,t),y=belt(z)-.109;
    grid(dark,24,3,(u,v)=>{
     return edge(s,z+.093*cos(tau*u)*v,y+.033*sin(tau*u)*v,.010-.003*v);
    });
    for(const dir of sg)pod(uv?chrome:paint,...edge(s,z+dir*.088,y,.019),.022,.022,.021,8,4);
    grid(taxi||cam||mpv?chrome:paint,14,9,(u,v)=>{
     const q=sin(u*PI);
     return edge(s,z+(u-.5)*.175,y+.014*cos(v*tau)+.004*q,.023+.012*sin(v*tau)+.014*q);
    });
    if(s===-1&&t<b0)pod(gun,...edge(s,z+.078,y,.044),.003,.007,.007,8,4);
   }
   const track=uv?.218:fit?.177:cam?.182:.151;
   grid(uv?gun:paint,31,4,(u,v)=>{
    const z=flat(zF+cut+.038,zB-cut-.038,u);
    const y=lo+.026+.064*v+.058*u**1.32;
    return edge(s,z,y,.007+sin(v*PI)*track*.039);
   });
   if(uv||mpv||cam)grid(uv?alu:chrome,32,2,(u,v)=>{
    const z=flat(zF+cut+.049,zB-cut-.043,u);
    return edge(s,z,lo+.042+.029*v+.059*u**1.32,.016);
   });
   for(const w of [zB+(fit?.074:uv?-.048:mpv?.087:.164)]){
    if(s===-1)grid(velvet,24,1,(u,v)=>{
     const a=u*tau,r=.067+.003*v,soft=q=>Math.sign(q)*pow(abs(q),uv||cam?.49:.923);
     return edge(s,w+r*soft(cos(a)),belt(w)-.119+.774*r*soft(sin(a)),.003);
    });
   }
   // Windshield wiper, spring arm, hinge and swept blade.
   {
     const left=s<0,baseX=left?-.606:.13,v0=left?.082:.039,u0=left?-.436:.273;
     const point=(t,v,h)=>shield(false,u0+(left?.711:.697)*(t-.5),v0+.085*t+.019*sin(t*PI)+v,h);
     const joint=point(.493,.013,.019),base=shield(false,baseX,.028,.023);
     grid(tyre,20,1,(u,v)=>point(u,.014*v,.014));
     grid(velvet,16,3,(u,v)=>point(.042+.907*u,.015+.011*v,.015+.007*sin(u*PI)));
     rod(velvet,.008,base,joint,6);
     for(const p of [joint,base])pod(tyre,...p,.016,.012,.009,8,5);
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
 const fore=!far&&uv?[[.417,.758,.808],[.551,.695,.833],[.711,.674,.839],[.913,.749,.893],[.993,.833,.925]]:!far&&!cam&&!mpv&&!fit?[[.299,.574,.661],[.495,.546,.694],[.724,.545,.731],[.915,.607,.739],[.991,.674,.755]]:cam?[[.31,.547,.617],[.482,.582,.65],[.683,.582,.676],[.845,.618,.70],[.988,.667,.711]]:
  fit?[[.268,.527,.616],[.475,.562,.658],[.757,.575,.714],[.94,.641,.733],[.981,.672,.731]]:
  uv?[[.453,.699,.794],[.59,.727,.813],[.752,.701,.826],[.917,.758,.885],[.986,.786,.9]]:
  mpv?[[.282,.535,.64],[.5,.539,.654],[.694,.555,.686],[.85,.583,.702],[.995,.635,.717]]:
  [[.298,.547,.639],[.534,.558,.673],[.711,.568,.681],[.887,.606,.731],[.99,.646,.75]];
 const aft=!far&&uv?[[.303,.893,.946],[.508,.906,.989],[.679,.854,1.054],[.878,.852,1.061],[.992,.931,1.034]]:!far&&!cam&&!mpv&&!fit?[[.281,.733,.819],[.487,.701,.845],[.643,.676,.877],[.874,.691,.883],[.991,.726,.892]]:cam?[[.32,.795,.851],[.588,.754,.849],[.647,.681,.866],[.87,.72,.899],[.99,.786,.889]]:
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
    const band=(mat,low,high,d,start=0,stop=1.25,n=40,m=2)=>grid(mat,n,m,(u,v)=>lit(flat(start,stop,u),flat(low,high,v),d));
    const trace=(mat,coords,depth,width,n=36)=>{
     grid(mat,n,3,(u,v)=>{
       const [a,h]=posAt(u,coords);return lit(a,h+v*width,depth+.0015*sin(PI*v));
     });
    };
    band(liner,0,1,.000,0,1.25,50,6);
    if(back){
      band(rubyDeep,.047,.955,.004,0,1.25,50,6);
      const upper=uv?[[0,.661],[.252,.667],[.544,.699],[.741,.79],[1,.715],[1.22,.67]]:
       fit?[[0,.652],[.332,.74],[.603,.784],[.968,.677],[1.17,.619]]:
       cam?[[.015,.639],[.177,.679],[.349,.79],[.725,.814],[1.208,.64]]:
       mpv?[[0,.659],[.361,.637],[.573,.715],[.871,.745],[1.18,.705]]:
       [[.005,.599],[.179,.628],[.451,.7],[.751,.727],[.944,.763],[1.208,.64]];
      const lower=uv?[[.03,.273],[.292,.363],[.511,.254],[.759,.19],[.989,.225],[1.232,.451]]:
       fit?[[0,.275],[.259,.281],[.647,.166],[1,.173],[1.206,.467]]:
       cam?[[.13,.388],[.296,.347],[.57,.201],[.741,.154],[1.136,.462]]:
       mpv?[[0,.24],[.4,.325],[.759,.189],[1.19,.201]]:
       [[.095,.307],[.356,.294],[.645,.174],[.96,.142],[1.228,.406]];
      trace(red,upper,.007,.186);trace(flare,upper,.009,.079);
      trace(red,lower,.007,.071);trace(flare,lower,.009,.044);
      const split=uv?.565:mpv?.533:fit?.419:cam?.516:.548;
      const strips=uv?[[.04,.28,.487,.558],[.572,.938,.428,.588]]:
       cam?[[.087,.474,.511,.626],[.56,.83,.414,.536]]:
       mpv?[[.07,.431,.438,.552],[.57,.945,.383,.558]]:
       fit?[[.042,.363,.411,.591],[.48,.91,.377,.531]]:
       [[.08,.49,.425,.557],[.566,1.081,.378,.599]];
      for(const [from,to,b,h] of strips){
       band(reflector,b,h,.008,from,to,20);
       for(let j=0;j<15;j++)band(j%2?chrome:reflect,b+.012,h-.012,.0095,flat(from,to,(j+.07)/15),flat(from,to,(j+.85)/15),2);
      }
      for(let j=0;j<16;j++){
       const a=.584+j*.031;
       band(red,.64,.873,.007,a,a+.018,2);
       band(flare,.695,.747,.009,a,a+.012,2);
      }
      grid(ruby,50,6,(u,v)=>lit(1.25*u,.039+.922*v,.012+.003*sin(v*PI)));
      grid(liner,1,6,(u,v)=>lit(split+u*.009,v,.017));
      grid(liner,20,3,(u,v)=>face(true,s*(.538+u*.218),lo+.141+.057*v+.046*u,.009));
      grid(red,20,3,(u,v)=>face(true,s*(.55+u*.195),lo+.15+.039*v+.046*u,.014));
      for(let i=0;i<15;i++)grid(flare,2,1,(u,v)=>face(true,s*(.554+.0125*i+u*.006),lo+.159+.017*v+.003*i,.015));
      grid(dark,20,1,(u,v)=>face(true,s*(u*(saloon?.491:uv?.552:mpv?.546:.517)),(saloon?.382:.476)+.004*v+.037*u*u,.009));
    }else{
     band(gun,.045,.954,.003,0,1.25,50,6);
     band(uv?dark:reflector,.124,.675,.004,.058,.913,34,5);
     const beams=uv?[[.313,.453,.058,.048,true]]:
      fit?[[.312,.43,.055,.038,false],[.573,.43,.062,.047,true]]:
      cam?[[.229,.454,.044,.03,true],[.441,.448,.04,.032,true],[.632,.448,.039,.033,true]]:
      mpv?[[.284,.423,.052,.039,true],[.592,.434,.058,.042,false]]:
      [[.274,.41,.061,.041,true],[.562,.432,.058,.041,false]];
     for(const [a,v,rx,ry,proj] of beams){
      const [x0,y0,y1]=posAt(a,list),y=flat(y0,y1,v);
      optic(false,s*x0/list[4][0]*half(z,y),y,rx,ry,.009,.015,proj);
     }
     const led=uv?[[.012,.233],[.123,.697],[.322,.832],[.543,.754],[.676,.719],[.746,.782],[1.109,.872]]:
       cam?[[0,.686],[.455,.727],[.748,.759],[1.062,.618]]:
       fit?[[.031,.65],[.236,.814],[.567,.839],[1.232,.688]]:
       mpv?[[0,.748],[.542,.798],[1.102,.751]]:
       [[.014,.681],[.323,.72],[.673,.811],[.867,.823],[1.212,.83]];
     trace(chrome,led,.019,.108);trace(reflect,led,.021,.052);
     // Internal eyebrows and prismatic ribs break up the headlamp bowls.
     if(uv){
      // Projector and separated trapezoidal outer chambers.
      for(let i=0;i<3;i++){
       const start=.463+i*.105;
       const cube=(u,v,d)=>lit(start+.094*u+.032*v,.224+.437*v+.053*u,d);
       grid(liner,6,4,(u,v)=>cube(u,v,.013));
       grid(chrome,6,4,(u,v)=>cube(.068+.871*u,.056+.813*v,.015+.005*sin(PI*u)*sin(PI*v)));
       grid(gun,6,3,(u,v)=>cube(.224+.637*u,.243+.441*v,.021));
       grid(reflect,5,2,(u,v)=>cube(.277+.515*u,.206+.105*v,.023));
      }
      trace(reflect,led,.024,.126);
      for(let j=0;j<9;j++)band(j%2?signal:chrome,.171,.66,.016,.87+.019*j,.883+.019*j,2);
     }else if(!fit&&!mpv&&!cam){
      trace(reflect,[[.008,.614],[.349,.662],[.615,.729],[.721,.785],[1.12,.819]],.023,.064);
     }
     trace(uv?liner:gun,led,.023,.073);
     trace(reflect,led,.024,.031);
     if(cam)for(let j=0;j<6;j++)band(gun,.294,.627,.016,.725+j*.016,.732+j*.016,2);
     if(uv||fit)trace(reflect,[[.01,.212],[.165,.105],[.722,.065],[.845,.28]],.02,.064);
     for(let j=0;j<11;j++)band(j%2?signal:reflect,.164,.608,.011,.83+.024*j,.851+.024*j,2);
     grid(clear,54,8,(u,v)=>lit(1.25*u,.033+.925*v,.017+.008*sin(PI*v)));
    }
   }
   if(fit&&back&&!far){
    grid(rubyDeep,5,14,(u,v)=>shield(true,s*flat(.834,.951,u),.016+.798*v,.008));
    grid(flare,4,11,(u,v)=>shield(true,s*flat(.87,.895,u),.016+.774*v,.014));
   }
   if(fit&&back)grid(red,3,far?3:10,(u,v)=>{
    const h=.019+v*.825;return shield(true,s*flat(.826,.968,u),h,.012);
   });
 }
 if(!far){
  // Lower bumper character line, sensor inserts and skirt.
  for(const back of [false,true]){
    const end=back?rear:front;
    const endY=back?lo+.084:lo+.022;
    for(const s of sg){
      if(back){
       grid(uv?gun:paint,36,5,(u,v)=>face(true,s*(W-.078)*u,endY+.061*v+.045*u**4,.003+.007*sin(v*PI)));
       for(const x of [.328,.75]){
        grid(gun,10,1,(u,v)=>face(true,s*x+(.012+.002*v)*cos(u*tau),lo+.204+(.012+.002*v)*sin(u*tau),.005));
       }
       grid(uv?alu:liner,20,2,(u,v)=>{
        return face(true,s*u*(uv?.482:.564),lo+.021+.017*v-.008*u,.013);
       });
      }
    }
  }
  // Frame the luggage aperture at the hinge line and the boot latch.
  for(const s of sg){
   const p0=saloon?.575:mpv?.633:uv?.636:.592;
   grid(liner,1,28,(u,v)=>{
     const xx=flat(p0-.038,p0+.035,v)+.004*u-.056*(1-v)**3;
     return face(true,s*xx,flat(saloon?.419:.514,belt(rear)-.013,v),.010);
   });
   const bridge=(u,v,d)=>face(true,s*u*(cam?.286:saloon?.262:uv?.292:fit?.391:.271),
     (cam?.809:saloon?.778:fit?.821:uv?.906:.847)+v*(uv?.048:cam?.026:.037)+.018*u*u,d);
   grid(uv?gun:alu,20,4,(u,v)=>bridge(u,v,.009+.005*sin(v*PI)));
   grid(chrome,20,2,(u,v)=>bridge(u,.019+.16*v,.014));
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
  const n=far?10:60,t=tw*.5;
  const profile=far?[[0,-t],[R,-t],[R,t],[rim,t]]:[[0,-t*.86],[R-.034,-t],[R-.014,-t*.96],[R-.003,-t*.856],[R,-t*.734],[R,-t*.207],[R-.005,-t*.176],[R-.005,-t*.137],[R,-t*.117],[R,t*.117],[R-.005,t*.137],[R-.005,t*.176],[R,t*.207],[R,t*.738],[R-.003,t*.866],[R-.015,t*.95],[R-.029,t],[rim+.046,t+.004],[rim+.027,t+.005],[rim+.012,t],[rim,t-.009]];
  grid(tyre,n,profile.length-1,(u,v,i,j)=>{
    const [radius,w]=profile[j];return [s*(x+w),R+cos(tau*u)*radius,z+sin(tau*u)*radius];
  });
  ring(alu,n,rim,rim*.94,t-.004,t+.007);
  if(far)ring(alu,n,rim*.94,0,t-.009,t-.009);
  if(!far){
   // Cast alloy with a recessed barrel, vented rotor, caliper, lip and studs.
   const inset=t-.038;
   ring(tyre,n,rim+.026,rim+.028,t+.005,t+.006);
   ring(gun,n,rim*.979,rim*.957,t+.001,t+.007);
   ring(chrome,n,rim*.964,rim*.949,t+.008,t+.007);
   ring(gun,n,rim*.94,rim*.916,t+.006,t-.064);
   ring(liner,n,rim*.916,0,t-.062,t-.062);
   ring(uv?satin:alu,n,rim*.754,rim*.39,inset,inset);
   ring(gun,n,rim*.776,rim*.755,inset-.002,inset+.001);
   ring(dark,n,rim*.41,rim*.18,inset+.006,inset+.012);
   for(let i=0;i<3;i++)ring(i%2?gun:reflector,n,rim*(.703-.12*i),rim*(.699-.12*i),inset+.001,inset+.001);
   // Individual tread ribs sit below the catalogue rolling radius; even
   // the shoulder blocks therefore cannot move the tyre's contact plane.
   const polar=(r,a,d)=>[s*(x+d),R+cos(a)*r,z+sin(a)*r];
   const lugCount=fit?36:uv?44:40;
   for(let j=0;j<lugCount;j++){
    const a=tau*j/lugCount;
    for(const dir of sg){
     grid(tyre,3,2,(u,v)=>polar(R-.004*(1-v)-.00055-.009*u*u,
       a+.018+.043*v+.034*u,t*(.207+.666*u)*dir));
     grid(liner,3,1,(u,v)=>polar(R-.00065-.009*u*u,a+.057+.009*v+.034*u,t*(.207+.666*u)*dir));
    }
    grid(liner,1,2,(u,v)=>polar(R-.014-.013*v,a+.02+.016*u-.011*v,t*(.942+.049*v)));
   }
   // Tyre bead and moulded sidewall ribs.
   for(const d of [.016,.035])ring(tyre,n,rim+d,rim+d+.003,t+.006,t+.007);
   ring(tyre,n,R-.045,R-.042,t+.003,t+.004);
   for(let j=0;j<6;j++){
    const angle=tau*j/6;
    grid(dark,8,2,(u,v)=>polar(rim+.042+.006*v,angle+u*.394,t+.006));
   }
   const cal=uv?gun:dark;
   grid(cal,9,4,(u,v)=>polar(rim*(.504+.289*v),1.22+.662*u,inset+.008+.008*sin(u*PI)));
   grid(alu,8,2,(u,v)=>polar(rim*(.568+.016*v),1.334+.425*u,inset+.019));
   ring(gun,n,.059,.035,t+.009,t+.02);
   ring(alu,n,.038,.025,t+.021,t+.022);
   ring(dark,n,.025,0,t+.023,t+.023);
   const spokes=taxi?8:uv?5:fit?4:mpv?6:cam?9:7;
   for(let j=0;j<spokes;j++){
    const q=(j+.5)*tau/spokes;
    const split=uv||fit||!saloon?sg:[1];
    for(const dir of split){
      const spoke=(u,v,d)=>{
       const spread=uv?.269:fit?.264:.176;
       const twist=uv?.078:fit?.201:cam?.114:mpv?-.093:taxi?.151:-.072;
       const angle=q+(u-.5)*(taxi?.436-.321*v:uv?.534-.382*v:fit?.548-.372*v:.468-.336*v)
         +twist*v+(split.length===2?dir*spread*v**1.63:0);
       const span=flat(.048,rim*.951,v),depth=t+.011-.006*v+.004*sin(u*PI)+.008*sin(v*PI);
       return polar(span,angle,depth+d);
      };
      grid(uv?gun:taxi?alu:chrome,4,5,(u,v)=>spoke(u,v,0));
      for(const side of [0,1])grid(gun,1,5,(u,v)=>spoke(side,v,-u*.023));
      const cut=uv?.486:fit?.58:.34;
      grid(uv?satin:dark,2,4,(u,v)=>spoke(.117+u*cut,.174+.772*v,.0015));
    }
   }
   for(let j=0;j<(fit?4:5);j++){
    const q=j*tau/(fit?4:5);
    const [X,Y,Z]=polar(.044,q,t+.018);
    grid(liner,10,1,(u,v)=>[X+s*.005*v,Y+.013*(1-v)*cos(u*tau),Z+.013*(1-v)*sin(u*tau)]);
    grid(chrome,6,2,(u,v)=>[X+s*.012*v,Y+.008*(v===1?0:1)*cos(u*tau),Z+.008*(v===1?0:1)*sin(u*tau)]);
   }
  }
 }
 if(!far){
  // Cushion bolsters, joined headrest seams and rear headrests.
  const row1=fit?-.182:mpv?-.253:uv?-.21:-.243;
  const seatY=uv?.672:mpv||fit?.588:.518;
  box(liner,0,.401,0,W*1.85,.104,wb);
  const dashY=belt(A)-.034;
  box(dark,0,dashY-.075,A+.229,2*(W-.122),.167,.459,-.095);
  grid(velvet,32,7,(u,v)=>{
    const a=2*u-1;
    return [a*(W-.098),dashY+.036+.031*sin(v*PI)-.052*a*a,A+.073+.402*v-.041*a*a];
  });
  for(const s of sg){
   box(velvet,(W-.116)*s,.644,(A+D)/2,.084,.359,D-A-.111);
   for(const z of [row1,row1+(saloon?.906:.856)]){
    const y=seatY;
    pod(cloth,.402*s,y,z-.093,.235,.094,.264,14,8);
    const frontRow=z===row1;
    const seat=(u,v,d=0)=>{
     const a=u*2-1;
     return [.402*s+a*(.229-.053*v+.018*sin(v*PI)),y+.089+.463*v,
       z+.133*v-.059+.042*a*a-.038*sin(v*PI)+d];
    };
    grid(cloth,12,9,(u,v)=>seat(u,v));
    for(let j=0;j<5;j++)grid(velvet,1,7,(u,v)=>seat(.258+.121*j+u*.005,.024+.93*v,-.0018));
    pod(velvet,.402*s,y+.29,z+.122,.206,.284,.09,13,8);
    for(const dir of sg){
      grid(frontRow?velvet:cloth,7,8,(u,v)=>{
       const p=seat(dir===1?.943:.057,v);
       p[0]+=dir*.048*cos(u*tau);p[1]+=.036*sin(v*PI);
       p[2]+=.074*sin(u*tau)-.027;return p;
      });
      const X=.402*s+dir*.052;
      rod(alu,.007,[X,y+.491,z+.121],[X,y+.648,z+.121],8);
    }
    const shell=(u,v,d=0)=>{
     const a=tau*u,b=PI*v,soft=q=>Math.sign(q)*pow(abs(q),.57);
     return [.402*s+(.117+d)*soft(cos(a)*sin(b)),
       y+.621+(.094+d)*soft(cos(b)),z+.116+(.076+d)*soft(sin(a)*sin(b))+.011*cos(b)];
    };
    grid(cloth,20,10,(u,v)=>shell(u,v));
    for(const f of [.206,.795])grid(velvet,20,1,(u,v)=>shell(u,f+.012*v,.0017));
   }
   box(velvet,(W-.172)*s,.772,row1+.242,.059,.049,.425);
   box(velvet,(W-.21)*s,dashY+.028,A+.35,.145,.02,.067);
   for(let i=0;i<4;i++)box(gun,(W-.21)*s,dashY+.04,A+.323+i*.012,.119,.004,.004);
   // Interior sun visors.
   const pv=shield(false,.47*s,.864,-.041);
   box(velvet,pv[0],pv[1]-.011,pv[2]+.075,.34,.041,.102,-.263);
  }
  if(mpv)box(cloth,0,.794,1.523,1.281,.378,.147);
  if(saloon)box(velvet,0,belt(D)-.046,D-.224,2*(W-.106),.078,.463);
  const steer=taxi&&mpv?-.374:-.396,cy=belt(A)+.018;
  pod(velvet,steer,cy-.041,A+.319,.221,.083,.172,18,7);
  const wheel=(u,v)=>{
    const a=.166+.018*cos(v*tau);
    return [steer+cos(tau*u)*a,cy+sin(u*tau)*a,A+.517+.018*sin(v*tau)-.068*sin(u*tau)];
  };
  grid(tyre,38,9,(u,v)=>wheel(u,v));
  for(const ang of [0,.5,.75]){
    grid(velvet,4,4,(u,v)=>lerp([steer+(u-.5)*.041,cy,A+.515],wheel(ang+(u-.5)*.053,.44),v));
  }
  pod(velvet,steer,cy,A+.522,.084,.062,.047,13,7);
  const mr=shield(false,0,.808,-.044);
  rod(velvet,.011,mr,[0,mr[1]-.049,mr[2]+.044],8);
  pod(liner,0,mr[1]-.049,mr[2]+.044,.141,.041,.026,18,8);
  box(velvet,0,dashY+.057,A+.434,.214,uv?.104:.073,.042,-.091);
  box(glassBlue,0,dashY+.057,A+.457,.189,uv?.093:.057,.005,-.091);
  if(!saloon)box(velvet,0,.728,D-.352,1.352,.073,.635);
 }
 if(taxi){
  const z=(B+C)*.5-.106,y=H-.009;
  if(!far){
    const lamp=finish(0xf3f1df,.316,.061);
    lamp.m.emissive.setHex(0xffdb95);lamp.m.emissiveIntensity=.082;
    const outline=(a,v,offset=0)=>{
     const soft=q=>Math.sign(q)*pow(abs(q),.386);
     return [soft(cos(a))*(.233-.023*v+offset),y+.015+.14*v,
       z+soft(sin(a))*(.112-.014*v+offset)];
    };
    grid(velvet,32,4,(u,v)=>{
     const p=outline(tau*u,-.144+.154*v,.002+.004*sin(v*PI));p[1]-=.012;return p;
    });
    grid(lamp,40,7,(u,v)=>outline(tau*u,v));
    grid(lamp,40,5,(u,v)=>{
     const p=outline(tau*u,1);
     return [p[0]*(1-v),p[1]+.003*(1-(1-v)**2),flat(p[2],z,v)];
    });
    grid(gun,32,2,(u,v)=>outline(tau*u,.009+.021*v,.002));
    for(const s of sg){
     for(let j=0;j<3;j++)grid(gun,4,2,(u,v)=>outline(s*.23+.081*j+.011*u,.16+.658*v,.001));
     const letter=(a,b,c,d)=>{
      const ex=(c-a)*.031,ey=(d-b)*.041,n=Math.hypot(ex,ey);
      const q=(u,v)=>{
       const X=(x+flat(a,c,u)*.031+ey/n*v),Y=.086+.041*flat(b,d,u)-ex/n*v;
       const h=cl((Y-.015)/.14),limit=.233-.023*h;
       const radius=(.112-.014*h)*pow(1-pow(abs(X)/limit,2/.386),.386/2);
       return [s*X,y+Y,z+s*(radius+.003)];
      };
      grid(liner,6,1,(u,v)=>q(u,(v-.5)*.014));
     };
     let x=-.128;
     letter(-1,1,1,1);letter(0,-1,0,1);
     x=-.047;letter(-1,-1,0,1);letter(1,-1,0,1);letter(-.65,-.095,.65,-.095);
     x=.046;letter(-1,-1,1,1);letter(1,-1,-1,1);
     x=.128;letter(0,-1,0,1);letter(-.54,1,.54,1);letter(-.54,-1,.54,-1);
     grid(taxiBlue,38,1,(u,v)=>edge(s,flat(zF+cut+.01,zB-cut-.01,u),lo+.092+.091*v+.067*u,.011));
     for(let j=-1;j<2;j++)grid(white,2,1,(u,v)=>edge(s,-.46+.09*j+.051*u+.073*v,lo+.124+.072*v,.015));
    }
    const hh=belt(A)+.032;
    box(velvet,0,hh,A+.327,.19,.113,.084);
    box(glassBlue,0,hh,A+.373,.166,.097,.012);
    for(let k=0;k<6;k++)box(red,k*.022-.059,hh+.027,A+.382,.014,.017,.002);
  }else{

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