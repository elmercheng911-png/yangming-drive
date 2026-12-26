import {ridgeCanopy} from './ridgeline.js';
import {dandagrove,foliageSheets,guild} from './dandaBiomes.js';
// Danda River valley to the alpine saddle. Trunks, whorls, needle sprays,
// arrow bamboo and winter meadows are drawn here, without image downloads.
import {canopyStrips,startRow} from './canopyStrips.js';
import {liufenPlants,inLiufen} from './liufenPlants.js';
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {gustSource,gustUniforms,updateGust} from '../ride/gust.js';

const {sin,cos,PI,floor,min,max,abs,imul}=Math,turn=2*PI;
const rand=s=>()=>((s=(imul(s,1664525)+1013904223)>>>0)/4294967296);
const V=T.Vector3,polar=(a,d,h)=>new V(sin(a)*d,h,cos(a)*d);
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);

// Eight cutouts. Basal attachments line up with the supporting shoots.
function foliage(full=false){
 const map=document.createElement('canvas'),ctx=map.getContext('2d'),r=rand(7341);
 map.width=mobile?1024:2048;map.height=map.width/2;
 const ratio=map.width/2048;
 ctx.scale(ratio,ratio);
 function line(x,y,u,v,w,c){
  ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
 }
 function leaf(x,y,u,v,w,col,curl=0){
  const n=Math.hypot(u,v)||1,X=-v/n,Y=u/n,a=x+.52*u+X*curl,b=y+.52*v+Y*curl;
  ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y);
  ctx.quadraticCurveTo(a+X*w,b+Y*w,x+u,y+v);ctx.quadraticCurveTo(a-X*w,b-Y*w,x,y);ctx.fill();
 }
 function rgb(c,k){return 'rgb('+c.map(x=>floor(x*k)).join(',')+')'}
 // Tufts of paired needles along a forked terminal shoot. The tip receives
 // more light and carries last season's warmer needles.
 function spray(cedar){
  const color=cedar?[87,113,75]:[92,110,68],twigs=[];
  for(let i=0;i<20;i++){
   const y=469-18*i,x=250+14*sin(y*.018),side=i%2?1:-1;
   line(x,y,250+14*sin((y+20)*.018),y+20,8-.29*i,'#4e4031');
   const n=cedar?7:4,span=55+(99-4*i)*(.79+.56*r());
   let a=x,b=y;
   for(let j=1;j<=n;j++){
    const t=j/n,X=x+side*t*span,Y=y-t*(45+25*r())+(cedar?67:-23)*t*t;
    line(a,b,X,Y,4.4-2.2*t,'#584c32');a=X;b=Y;
    twigs.push([a,b,(cedar?1.3:.59)*side+.65*(r()-.5),t]);
   }
  }
  twigs.push([242,104,.08,1]);
  for(const [x,y,a,t] of twigs){
   const n=cedar?21:44;
   for(let j=0;j<n;j++){
    const ang=a+(r()-.5)*(cedar?2.8:3.32),len=(cedar?20:30)*(1+.98*r())*(.86+.23*t);
    const dx=len*sin(ang),dy=-len*cos(ang);
    if(x+dx<8||x+dx>504||y+dy<10||y+dy>504)continue;
    const shade=rgb(color,(.49+.87*r())*(1.3-y/1000));
    leaf(x,y,dx,dy,1.6+3.1*r(),shade,(r()-.5)*11);
    if(full&&!cedar){
     const d=ang+.132+.057*sin(j);
     leaf(x,y,.976*len*sin(d),-.976*len*cos(d),1.893,shade,1.281);
    }
   }
  }
 }
 function shrub(tile){
  const c=tile===3?[84,111,68]:tile===4?[104,122,61]:[104,139,76];
  const leaves=[];
  for(let i=0;i<22;i++){
   const a=i*2.399,rho=160*Math.sqrt(r()),x=256+sin(a)*rho,y=253+cos(a)*rho;
   line(255,430,x,y,4,'#665134');
   for(let j=0;j<8;j++){
    const b=a+j*2.4,d=18+34*r(),u=x+d*sin(b),v=y+d*cos(b);
    line(x,y,u,v,2.1,'#685236');
    for(let k=0;k<8;k++)leaves.push([u,v,turn*r(),(.51+r()*.88)*(1.27-v/880)]);
   }
  }
  leaves.sort((a,b)=>b[1]-a[1]);
  for(const [x,y,a,l] of leaves){
   const d=(tile===3?21:29)*(.76+.92*r()),u=d*sin(a),v=d*cos(a)-6;
   if(x+u<9||x+u>503||y+v<7||y+v>503)continue;
   leaf(x,y,u,v,d*(full&&tile===2?.322:.47),rgb(c,l),4);
   if(full&&tile===2){
     ctx.globalAlpha=.256;
     line(x,y,x+u*.82,y+v*.82,1.22,'#b9c797');
     for(const n of [.35,.53,.701])line(x+u*n,y+v*n,x+u*(n+.141)-v*.093,y+v*(n+.141)+u*.093,.77,'#92ab72');
     ctx.globalAlpha=1;
   }
   if(l>.93)line(x,y,x+u*.76,y+v*.76,.9,'#a8ad6b');
  }
 }
 function grass(bamboo,dry){
  for(let i=0;i<(bamboo?17:312);i++){
   const b=2*r()-1,x=256+b*(bamboo?77:96),spread=b*(78+38*r()),h=(407-115*abs(b))*(.28+.79*r());
   const l=.55+.78*r(),c=dry?[159,114,61]:[132,133,72];
   if(!bamboo){
    const y=496-r()*47,d=spread+(r()-.5)*46;
    leaf(x,y,d,-h,4+r()*6,rgb(c,l),-d*.49);
    if(i%8===2)line(x,y,x+d*.4,y-h*.96,1.36,rgb([199,162,98],l));
    continue;
   }
   const y=492;
   line(x,y,x+spread,y-h,3,'#86713e');
   for(let j=0;j<12;j++){
    const t=.25+.72*r(),a=x+t*spread,v=y-t*h;
    const dir=j%2?1:-1,len=38+62*r(),u=dir*len*.85,z=len*(r()-.67);
    if(a+u<8||a+u>504||v+z<10||v+z>498)continue;
    leaf(a,v,u,z,7+r()*9,rgb([111,130,58],l*(.55+t*.64)),dir*(-22-23*r()));
   }
  }
 }
 for(let tile=0;tile<8;tile++){
  ctx.save();ctx.translate(tile%4*512,floor(tile/4)*512);
  if(tile<2)spray(tile===1);else if(tile<5)shrub(tile);else grass(tile===5,tile===7);
  if(full&&tile===3){ctx.fillStyle="#588143";ctx.fillRect(248,248,16,16)}
  ctx.restore();
 }
 const tx=new T.CanvasTexture(map);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx;
}

// Forked tapered trunks and non-coplanar ribbons. Per-vertex weight matches
// the trunk at each attachment and increases toward the unsupported tips.
class Branches{
 P=[];N=[];C=[];UV=[];I=[];W=[];
 vertex(p,n,t,weight,light,u=0,v=0){
  this.P.push(p.x,p.y,p.z);this.N.push(n.x,n.y,n.z);
  this.UV.push((t%4+.012+u*.976)/4,1-(floor(t/4)+.988-v*.976)/2);
  this.W.push(weight,t>=5?1:0);this.C.push(light,light,light);
 }
 limb(a,b,r,R,lum,sides=4){
  // On touch devices triangulate the thinnest secondary shoots and
  // taper their last centimetre to the leaf attachment. Never simplify
  // primary leaders, ground-contact trunks or flexible fern spines.
  const twig=mobile&&sides===4&&r<.10;
  if(twig)sides=3;
  const tip=twig&&R<=.016;
  const start=this.P.length/3,d=b.clone().sub(a).normalize();
  const X=new V(0,0,1).cross(d).normalize(),Z=d.clone().cross(X);
  for(let j=0;j<sides;j++){
   const k=start+j*2,h=start+((j+1)%sides)*2;
   const phi=turn*j/sides,n=X.clone().multiplyScalar(cos(phi)).addScaledVector(Z,sin(phi));
   this.vertex(a.clone().addScaledVector(n,r),n,0,.035*max(0,a.y),lum*(.72+.11*sin(phi)));
   this.vertex(b.clone().addScaledVector(n,R),n,0,.035*max(0,b.y),lum);
   if(tip)this.I.push(k,h,start+sides*2);
   else this.I.push(k,h,k+1,h,h+1,k+1);
  }
  if(tip)this.vertex(b,d,0,.035*max(0,b.y),lum);
 }
 fan(tile,A,D,a,w,l,bend,weight,flex){
  const k=this.P.length/3;
  for(let j=0;j<3;j++){
   const t=.5*j;
   for(const side of [-1,1]){
    const p=A.clone().addScaledVector(D,t).add(polar(a+PI/2,side*w*(.39+.14*t),j===1?bend:0));
    const n=polar(a+side*.73,.74,.68+.37*t).normalize();
    this.vertex(p,n,tile,weight+t*flex,l*(.55+.69*t),(side+1)*.5,t);
   }
   // Reduce touch-device ribbon tessellation without changing bounds,
   // weights, upper silhouette or ground attachments.
   const halves=mobile&&bend<=.5*D.y;
   if(j===2&&halves)this.I.push(k,k+1,k+4,k+1,k+5,k+4);
   else if(j&&!halves){const i=k+2*j;this.I.push(i-2,i-1,i,i-1,i+1,i)}
  }
 }
 finish(){
  const geo=new T.BufferGeometry();geo.setIndex(this.I);
  for(const [key,v,n] of [['position',this.P,3],['normal',this.N,3],['color',this.C,3],['uv',this.UV,2],['dandaFlex',this.W,2]])
   geo.setAttribute(key,new T.Float32BufferAttribute(v,n));
  return geo;
 }
}
function crown(type,seed){
 const wood=new Branches(),leaf=new Branches(),r=rand(seed);
 const pine=type===0,cedar=type===1;
 const H=cedar?15:pine?10.7:9.4,turns=cedar?9:7,lean=cedar?.26:pine?1.03:1.34;
 const axis=t=>polar(seed*.45+sin(t*5)*.46,lean*t*t,t*H).add(polar(seed,.13*sin(t*7),0));
 const width=cedar?.246:pine?.201:.264;
 let p=axis(-.08);
 for(let j=1;j<=turns;j++){
  const v=axis(j/turns);
  wood.limb(p,v,width*(1-(j-1)/turns),.021+width*(1-j/turns),.91+.37*r(),7);p=v;
 }
 for(let i=0;i<5;i++)wood.limb(axis(.046),polar(turn*i/5,.83,-.37),width*.58,.046,.83);
 const n=cedar?38:pine?23:17;
 for(let i=0;i<n;i++){
  const t=(i+r()*.4)/n,level=.29+.68*t,a=2.399*i+r()*(pine?.93:.48);
  const A=axis(level),len=(.72+.51*r())*(cedar?2.47-1.93*t:pine?1.84+.32*sin(t*PI)-.74*t:2.27-.83*t);
  const D=polar(a,len,cedar?-.24-.38*r():.33+.68*r());
  const B=A.clone().addScaledVector(D,.63);B.y-=.19;
  const tip=A.clone().add(D);
  wood.limb(A,B,.065*(1-t)+.02,.041*(1-t)+.015,.91);
  wood.limb(B,tip,.042*(1-t)+.015,.014,1.31);
  if(i<3&&!cedar)continue;
  const lit=.62+t*.46+.16*r(),base=.035*A.y;
  if(cedar){
   leaf.fan(1,A,D.clone().multiplyScalar(1.52),a,len*1.08+.64,lit,.37,base,.29);
   leaf.fan(1,B,polar(a+.83,len*.71,.12),a+.63,len*.63+.91,lit,.15,base,.36);
  }else{
   for(let j=-1;j<=1;j++){
    const b=a+j*(.94+r()*.36),tipD=polar(b,.71+.55*r(),.74+.71*r());
    const Q=(j?B:tip).clone();
    if(j)wood.limb(Q,Q.clone().addScaledVector(tipD,.61),.022,.008,1);
    if(pine){
     leaf.fan(0,Q,tipD,b,1.41+.69*r(),lit,.17,base,.33);
     leaf.fan(0,Q,polar(b+1.21,.83,.92),b+1.43,1.53,lit*.92,.29,base,.41);
    }else{
     Q.y-=.88;
     leaf.fan(2,Q,polar(b,1.13,2.97),b,3.84,lit,.28,base,.29);
     leaf.fan(2,Q,polar(b+.73,.41,2.69),b+1.65,3.08,lit,.14,base,.23);
    }
   }
  }
 }
 if(cedar)for(let i=0;i<5;i++)leaf.fan(1,axis(.93),polar(i*1.26,.33,1.65),i*1.26,.93,1.14,.22,.43,.21);
 return [leaf.finish(),wood.finish()];
}
function low(type){
 const b=new Branches(),r=rand(722+type);
 const bush=type===3,bamboo=type===4,n=bush?13:bamboo?10:6;
 for(let i=0;i<n;i++){
  const a=i*2.399+.62*r(),l=.77+.34*r();
  const A=polar(a,bush?.29:bamboo?.42:.32,-.06);
  if(bush)b.fan(3+i%2,A,polar(a,.61*r(),.65+.74*r()),a,1.33,l,.25,0,.36);
  else if(bamboo)b.fan(5,A,polar(a,.26+.24*r(),.93+.53*r()),a,1.12,l,.08,0,.73);
  else b.fan(type===5?7:6,A,polar(a,.37,.45+.28*r()),a,.98,l,.085,0,.88);
 }
 return [b.finish()];
}

// Forest structure only, never a species label. Region and plots:
// https://www.forest.gov.tw/File.aspx?fno=62729#page=6
// https://yilan.forest.gov.tw/File.aspx?fno=18847#page=22
// Needles and canopy outlines: https://www.asrs.gov.tw/file/62097#page=68
// Field observations used qualitatively, from the March 2024 Danda traverse:
// https://colorfulbutterfly.net/2024/03/22/2024-03-12-六順山＋七彩湖＋丹大林道-🦋花蝴蝶🦋/
function mountainTree(type,seed){
 const wood=new Branches(),leaf=new Branches(),r=rand(seed);
 const broad=type===2,spire=type===1,flat=type===7;
 const h=broad?12:spire?16:flat?13.7:11;
 const lean=(.52+.47*r())*(broad?1.23:spire?.29:flat?.79:1.27),a0=r()*turn;
 const axis=t=>polar(a0+.31*sin(t*4.2),lean*t*t,h*t).add(polar(a0+1.43,.063*sin(t*7),0));
 const radius=t=>(spire?.239:flat?.287:broad?.262:.218)*(1-.94*max(0,t))+.012+.102*Math.exp(-max(0,t)*36);
 // Continuous lobed bole. Local azimuth and height provide unwrapped bark
 // UVs independent of road slope and world direction.
 const stages=[-.069,.001,.023,.062,.185,.33,.495,.673,.827,.934,1],N=mobile?7:11;
 for(let j=0;j<stages.length;j++)for(let k=0;k<=N;k++){
   const phi=k*turn/N,t=stages[j],C=axis(t),n=polar(phi,1,.064).normalize();
   const ridge=.063*sin(phi*5+a0+t*1.3)+.034*sin(phi*3+a0+t*3);
   const p=C.clone().addScaledVector(n,radius(t)*(1+ridge));
   wood.vertex(p,n,0,.035*max(0,p.y),(.73+.36*t+.91*ridge)*(j<3?.66:1));
   if(j&&k){const y=j*(N+1)+k;wood.I.push(y-N-2,y-N-1,y-1,y-N-1,y,y-1)}
 }
 for(let j=0;j<7;j++){
  const a=j*2.399+a0,rho=.269+.244*r(),base=polar(a,rho,.023);
  wood.limb(axis(.042+r()*.05),base,.087,.07,.82,5);
  wood.limb(base,polar(a+.163,rho+.247+r()*.21,-.277),.073,.023,.68);
 }
 if(broad){
  // Multiple leaders, branch crotches and clumps at unequal elevations.
  for(let j=0;j<7;j++){
   const z=.22+.064*j+.063*r(),angle=a0+2.4*j+.21*r();
   const A=axis(z),B=A.clone().add(polar(angle,.89+r()*.38,1.6+r()*.58));
   const C=B.clone().add(polar(angle+.36,1.32+r()*.39,.697+r()*.851));
   wood.limb(A,B,.146-.011*j,.089,.89,6);wood.limb(B,C,.09,.046,.98,5);
   for(let k=0;k<4;k++){
    const a=angle+(k-1.5)*1.16+.35*r(),d=.711+r()*.753;
    const Q=(k===0?B:C),E=Q.clone().add(polar(a,d,.612+r()*1.13));
    wood.limb(Q,E,.048,.011,.975);
    const lum=.71+.32*(E.y/h)+.18*r(),base=.035*E.y;
    const L=E.clone();L.y-=.917;
    for(let i=0;i<3;i++){
     const phi=a+i*2.025,reach=.869+.457*r();
     leaf.fan(2,L,polar(phi,reach,2.207+.818*r()),phi,2.481+1.061*r(),lum,.296,base,.281);
    }
   }
  }
 }else{
  // Irregular spreading boughs, tiered mixed conifers, and shorter drooping
  // twigs on the narrow crowns in the managed forest.
  const layers=spire?11:flat?8:7;
  for(let j=0;j<layers;j++){
   const u=j/layers,count=3+(j%2)+(flat?1:0);
   for(let k=0;k<count;k++){
    const ang=a0+turn*k/count+j*1.54+r()*.283;
    const t=(spire?.234:flat?.337:.383)+(spire?.706:flat?.644:.594)*u+.052*r();
    const A=axis(t),d=(spire?2.612-2.021*u:flat?2.878-1.543*u:1.912+.381*sin(u*PI)-.926*u)*(.728+.411*r());
    const gain=spire?-.447+.492*u:flat?-.282+.468*u:.426+.476*r();
    const B=A.clone().add(polar(ang-.092,d*.506,gain*.515-.194));
    const E=A.clone().add(polar(ang+.041,d,gain)),R=.026+.061*(1-u);
    wood.limb(A,B,R,R*.651,.94);wood.limb(B,E,R*.68,.011,1.083);
    if(j===0&&k%2===0)continue;
    const light=.677+.445*u+.126*r(),base=A.y*.035;
    if(spire||flat){
     leaf.fan(1,A,polar(ang,d*1.38,gain+.204),ang,d*.81+.517,light,.192,base,.41);
     // Oblique hanging branchlets give a continuous crown in side view.
     // Vary pitch and length, without changing the planting random stream.
     if(!mobile){
      const curl=sin(5.63*ang+j*.93),taper=.72+.25*cos(j+ang*3.41);
      const len=(.66+.22*d)*taper;
      for(const side of [-1,1]){
       const phi=ang+side*(.60+.21*curl);
       const src=B.clone().lerp(E,.25+.17*side*curl);
       const tip=polar(phi,d*(.22+.08*side*curl),-(.46+len*.76)*(1.-.43*u));
       leaf.fan(1,src,tip,phi,.66+.34*d,light*(.82+.085*side*curl),-.18,base+.14,.19);
       const upper=polar(phi+.27,.19*d,(.48+.51*len)*(.83+.15*side*curl));
       leaf.fan(1,src,upper,phi+.27,.53+.27*d,light*.97,.16,base+.12,.26);
      }
     }
     for(const sign of [-1,1]){
      const a=ang+sign*.731;
      const vec=polar(a,.642*d+.197,(flat?.31:-.348)+r()*.279);
      leaf.fan(1,B,vec,a,.486*d+.485,light,.258,base+.047,.32);
      if(!mobile&&j%2===0)wood.limb(B,B.clone().addScaledVector(vec,.626),.019,.005,.83,3);
     }
    }else{
     for(const sign of [-1,0,1]){
      const a=ang+sign*(.916+r()*.351),L=sign?B:E;
      const D=polar(a,.658+.487*r(),.527+r()*.711);
      wood.limb(L,L.clone().addScaledVector(D,.591),.021,.008,1.08,3);
      leaf.fan(0,L,D,a,1.51+.413*r(),light,.14,base,.426);
      leaf.fan(0,L,polar(a+1.343,.656,1.094),a+1.41,1.426,light,.12,base,.42);
     }
    }
   }
  }
 }
 for(let j=0;j<6;j++){
   const a=j*2.4;
   const tip=spire||flat;
   const rise=broad?2.31:tip?1.724-.135*j:1.724;
   leaf.fan(broad?2:tip?1:0,axis(.914),polar(a,broad?1.14:tip?.26+.126*j:.535,rise),a,broad?2.58:tip?.62+.136*j:1.31,1.158,.225,.391,.299);
 }
 return [leaf.finish(),wood.finish()];
}
function groundTuft(type){
 const g=new Branches(),r=rand(9311+type);
 if(type===8){
  // Pinnate understory on shaded banks: a curved rachis with opposed
  // pinnae, given real depth instead of a single cross plane.
  for(let f=0;f<7;f++){
   const a=2.399*f+.42*r(),L=.323+r()*.376;
   const curve=t=>polar(a+.121*t,L*t,.55*L*sin(t*PI*.842)+.18*t-.026);
   for(let i=0;i<8;i++){
     const t=i/8,A=curve(t),B=curve(t+.125);
     g.limb(A,B,.005,.004,.74,3);
     const size=L*(.089+.143*sin(t*PI))*(1-.56*t);
     for(const s of [-1,1]){
       const k=g.P.length/3,n=polar(a,.38,.913),D=A.clone().add(polar(a+s*.918,size,.038));
       g.vertex(A,n,3,.136*t,.56,.492,.491);
       g.vertex(D,n,3,.216*t,.95,.51,.509);
       g.vertex(B,n,3,.14*t,.636,.504,.494);
       g.I.push(k,k+1,k+2);
     }
   }
  }
 }else{
  const grass=type===9;
  for(let j=0;j<(grass?18:12);j++){
   const a=j*2.399+.21*r(),size=.443+.55*r();
   const base=polar(a,.117+r()*.172,-.056);
   g.fan(grass?6:5,base,polar(a,size*(grass?.55:.41),size*(grass?.63:1.479)),a,grass?.66:.943,.762+.337*r(),.158,0,.677);
  }
 }
 return [g.finish()];
}

// The colour and shadow passes use one rider position (never the light,
// reflection camera, frame time or the current instance index). The mask
// is attached to a point on the plant *before* wind bends that point.
const woodInputs=`
 attribute float ddLimit;
 uniform vec2 ddEye;
 varying vec3 ddGrain;
 varying float ddOpacity;
`;
const woodFade=`
    vec2 radialDD=rootDD.xz-ddEye;
    float phaseDD=fract(dot(rootDD.xz,vec2(.15671,.33193)));
    float outerDD=ddLimit*(.88+.12*phaseDD);
    float innerDD=ddLimit*(.53+.145*phaseDD);
    ddOpacity=1.-smoothstep(innerDD,outerDD,length(radialDD));
    if(ddOpacity<=0.){
     gl_Position=vec4(2.,2.,2.,1.);
     return;
    }
    // Scale the spatial grain with distance class, not eye motion.
    ddGrain=mat3(ddForest)*position*(1570./ddLimit)
        +vec3(59.,211.,137.)*phaseDD;
`;
const woodMask=`
 varying vec3 ddGrain;
 varying float ddOpacity;
 float ddCutout(vec3 localPoint){
  vec3 cube=fract(floor(localPoint)*vec3(.1031,.1030,.0973));
  cube+=dot(cube,cube.yzx+33.33);
  return fract((cube.x+cube.y)*cube.z);
 }
`;
const woodDiscard=`
   #include <alphatest_fragment>
   if(ddOpacity<1.&&ddCutout(ddGrain)>=ddOpacity*ddOpacity)discard;
`;

function palette(U,eye,full=false,sheets=null){
 const cut={map:sheets||foliage(full),alphaTest:sheets?.25:.32,side:T.DoubleSide};
 const leaf=new T.MeshLambertMaterial({...cut,vertexColors:true}),wood=new T.MeshLambertMaterial({color:0x786352,vertexColors:true});
 if(full)wood.color.set(0x736456);
 const depth=new T.MeshDepthMaterial({...cut,depthPacking:T.RGBADepthPacking});
 const depthW=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 const snow={value:0},wet={value:0};
 for(const mat of [leaf,wood,depth,depthW]){
  const bark=mat===wood||mat===depthW;
  mat.customProgramCacheKey=()=>(full?'danda-sunhai-':'danda-sway-')+(bark?'wood':'cut');
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,gustUniforms,{frostDD:snow,dampDD:wet,ddEye:eye});
   s.vertexShader=woodInputs+gustSource+'\nattribute vec2 dandaFlex; varying vec3 forestPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    mat4 ddForest=modelMatrix*instanceMatrix;
    forestPos=(ddForest*vec4(position,1.)).xyz;
    vec3 rootDD=ddForest[3].xyz;
    ${woodFade}
    mat3 ddAxis=mat3(ddForest);
    vec3 axis2=max(vec3(.0001),vec3(dot(ddAxis[0],ddAxis[0]),dot(ddAxis[1],ddAxis[1]),dot(ddAxis[2],ddAxis[2])));
    transformed+=(windMotion(rootDD,forestPos,dandaFlex.x,dandaFlex.y)*ddAxis)/axis2;
   `);
   s.fragmentShader=woodMask+s.fragmentShader.replace('#include <alphatest_fragment>',woodDiscard);
   if(mat===depth||mat===depthW)return;
   s.fragmentShader='uniform float dampDD,frostDD; varying vec3 forestPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float grainDD=sin(dot(forestPos,vec3(7.71,3.17,11.37)));
    float coverageDD=clamp(inverseTransformDirection(normalize(vNormal),viewMatrix).y*.57+.21+grainDD*.15,0.,1.);
    diffuseColor.rgb*=1.-.23*dampDD;
    ${bark?`float splitDD=sin(dot(forestPos,vec3(99.31,4.89,-79.24))+.53*grainDD);
     diffuseColor.rgb*=.86+.25*splitDD+.23*grainDD;`:''}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.76,.78),frostDD*coverageDD);
   `);
   if(full&&bark){
    // Stem-relative striations stay fixed through camera motion, gusts
    // and route streaming. Derivative attenuation limits distant shimmer.
    s.vertexShader='varying vec3 ddTree;\n'+s.vertexShader.replace('forestPos=(ddForest*','ddTree=mat3(ddForest)*position;forestPos=(ddForest*');
    s.fragmentShader='varying vec3 ddTree;\n'+s.fragmentShader.replace('diffuseColor.rgb*=.86+.25*splitDD+.23*grainDD;',`
      vec2 stem=ddTree.xz+vec2(.013*sin(5.1*ddTree.y),.018*cos(3.3*ddTree.y));
      float broadDD=sin(31.73*stem.x+19.531*stem.y+sin(ddTree.y*2.14));
      float f=dot(stem,vec2(74.4,-129.73))+.857*broadDD;
      float fissure=smoothstep(.35,.972,sin(f))*(1.-smoothstep(.6,3.5,fwidth(f)));
      float barkVar=.5+.5*sin(ddTree.y*3.5+4.*broadDD+3.*cos(dot(stem,vec2(-47.4,83.1))));
      diffuseColor.rgb*=.857+.151*broadDD-.281*fissure+.193*barkVar+.106*grainDD;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.525,.809,.566),smoothstep(.445,.944,barkVar)*(1.-smoothstep(.09,1.8,ddTree.y)));
    `);
   }
   if(full&&!bark){
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      // A small sky transmission term for shaded, thin foliage. No
      // emissive leaves and no independent sun when the scene is dark.
      float transDD=(1.-coverageDD)*(.084+.074*grainDD)*(1.-.67*dampDD);
      outgoingLight+=reflectedLight.indirectDiffuse*vec3(.713,1.,.656)*transDD;
      #include <opaque_fragment>
    `);
   }
   if(!bark)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''));
  };
 }
 return {leaf,wood,depth,depthW,snow,wet};
}

// Each page has fixed GPU buffers. When even a long hairpin fills a page,
// append a second page of the same prototype. No eviction, matrix scaling,
// reassignment of existing DX trunk handles, or shrinking on a turn.
function pool(group,mat,name,forms,capacity,limit){
 for(const geom of forms){
  const a=new Float32Array(geom.attributes.position.count);
  geom.setAttribute('ddLimit',new T.BufferAttribute(a.fill(limit),1));
 }
 const pages=[];
 function reserve(count){
  const parts=forms.map((geom,k)=>{
   const obj=new T.InstancedMesh(geom,k?mat.wood:mat.leaf,count);
   obj.name=name;obj.visible=false;obj.count=0;obj.frustumCulled=false;
   obj.receiveShadow=true;obj.castShadow=!mobile;
   obj.customDepthMaterial=k?mat.depthW:mat.depth;
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
   if(!k)obj.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage);
   group.add(obj);return obj;
  });
  const matrix=parts[0].instanceMatrix,tint=parts[0].instanceColor;
  if(parts[1])parts[1].instanceMatrix=matrix;
  const page={parts,matrix,tint,count,n:0,registered:null};
  pages.push(page);
  return page;
 }
 let page=reserve(capacity),index=0;
 return {limit,add(p){
  if(page.n===page.count){
   index++;
   page=pages[index]||reserve(page.count*2);
  }
  const n=page.n++,j=16*n,d=page.matrix.array,u=p.w*cos(p.a),v=p.w*sin(p.a);
  d[j]=u;d[j+2]=-v;d[j+5]=p.h;d[j+8]=v*p.asym;d[j+10]=u*p.asym;
  d[j+12]=p.x;d[j+13]=p.y;d[j+14]=p.z;d[j+15]=1;
  page.tint.setXYZ(n,p.red,p.green,p.blue);
 },flush(){
  for(const a of pages){
   for(const mesh of a.parts){mesh.count=a.n;mesh.visible=a.n>0}
   if(a.n)for(const attr of [a.matrix,a.tint]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,a.n*attr.itemSize);attr.needsUpdate=true;
   }
   a.n=0;
  }
  page=pages[0];index=0;
 },register(rays){
  if(!pages[0].parts[1])return;
  for(const a of pages)if(a.registered!==rays){
   const trunk=a.parts[1];
   if(!rays.includes(trunk))rays.push(trunk);
   a.registered=rays;
  }
 }};
}

// Road clearances include the opposite arm of every hairpin, the side arms
// and ridge trailheads. Sampling the final terrain mesh keeps roots grounded.
function exclusion(g){
 const cells=new Map(),id=(x,z)=>x*16384+z;
 function place(x,z,D,row){
  for(let u=floor((x-D)/16);u<=floor((x+D)/16);u++)for(let v=floor((z-D)/16);v<=floor((z+D)/16);v++){
   let a=cells.get(id(u,v));if(!a)cells.set(id(u,v),a=[]);a.push(row);
  }
 }
 function strip(line,widths){
  for(let i=1;i<line.length;i++){
   const [x,,z]=line[i-1],dx=line[i][0]-x,dz=line[i][2]-z;
   const w=typeof widths==='number'?widths*.5+.85:max(widths[i],widths[i-1])*.5;
   const h=dx*dx+dz*dz;
   place(x+dx*.5,z+dz*.5,Math.sqrt(h)*.5+w+5,[x,z,dx,dz,1/max(h,.001),w]);
  }
 }
 strip(g.route,g.widths);
 for(const arm of g.branches)strip(arm.points,arm.width);
 for(const [x,z,r] of [...(g.lots||[]),[-9414,-2517,12],[-9390,-2493,17],[-7451,11,12],[796,575,45],[2719,-47,11],[3003,-2832,28],[2938,-2862,24],[7155,-1467,12],[9701,-138,21],[9716,-42,12]])
  place(x,z,r+5,[x,z,0,0,0,r]);
 return (x,z,r,stationSlope=false)=>{
  const a=cells.get(id(floor(x/16),floor(z/16)));if(!a)return false;
  for(const [X,Z,dx,dz,inv,w] of a){
   if(stationSlope&&X===796&&Z===575&&w===45)continue;
   const u=x-X,v=z-Z,t=max(0,min(1,(u*dx+v*dz)*inv));
   if((u-t*dx)**2+(v-t*dz)**2<(w+r)**2)return true;
  }
  return false;
 };
}
export function woods(group,g,U,kit){
 const ultra=!mobile&&!!g.forestUltra;
 const limits=mobile?[79,55,38]:ultra?[244,138,98]:[167,108,75];
 const fadeLimit=i=>limits[i<3?0:i<5?1:2];
 const refill=mobile?2.5:ultra?6:4;
 const margin=mobile?4:ultra?15:8;
 const warm=mobile?32:ultra?134:71;
 const eye={value:new T.Vector2()};
 const mat=palette(U,eye),{s,w,at,bore,span,holes}=kit,root=new T.Group();
 root.userData.forestStream={ultra,limits,refill,margin,warm};
 root.name='丹大林帶';group.add(root);
 const names=['疏枝松型','塔型針葉','常綠闊葉','矮灌叢','箭竹狀叢','山地草坡','林下草'];
 const tops=[],chm=g.canopyHeight,base=chm.length-8*Math.ceil(s.at(-1)/40);
 const sets=names.map((v,i)=>{
  const forms=i<3?crown(i,51+i):low(i);
  if(i<3)tops[i]=max(...forms.map(a=>{a.computeBoundingBox();return a.boundingBox.max.y}));
  return pool(root,mat,v,forms,mobile?[54,53,43,145,111,320,240][i]:[164,185,166,632,346,1480,1120][i],fadeLimit(i));
 });
 // Added forms use separate pools. The west approach keeps its old
 // silhouettes, material program, densities and RNG sequence.
 const local=palette(U,eye,true),all=[...sets];
 const plus=(name,forms,n,kind=0,material=local)=>{
   for(const geo of forms)geo.computeBoundingBox();
   const slot=pool(root,material,name,forms,ultra?n*2:n,fadeLimit(kind));
   let radius=0;
   for(const geo of forms){
    const a=geo.attributes.position;
    for(let i=0;i<a.count;i++)radius=max(radius,Math.hypot(a.getX(i),a.getZ(i)));
   }
   slot.radius=radius;slot.top=max(...forms.map(q=>q.boundingBox.max.y));
   all.push(slot);return slot;
 };
 const needles=['山地松形','尖塔型針葉','叉枝闊葉','平展層冠'];
 const crowns=[0,1,2,7].map((type,k)=>[0,1].map(v=>plus(needles[k]+(v?'乙':'甲'),mountainTree(type,4277+811*type+v*13387),mobile?31:93)));
 const ground=[3,4,5,6,8,9,10].map((type,i)=>plus(['林緣灌叢','細竹葉','開闊草坡','山徑矮草','羽狀林下蕨','疏生草叢','低矮竹叢'][i],type>=8?groundTuft(type):low(type),mobile?[132,88,242,205,35,127,90][i]:[516,335,1065,911,117,607,393][i],type));
 const special=palette(U,eye,true,foliageSheets(mobile));
 const band=dandagrove({Branches,polar,rand,mobile,plus:(name,forms,n,kind)=>plus(name,forms,n,kind,special)});
 const corridorStart=g.bridges[0].end;
 const turf=new Branches();
 for(let i=0;i<4;i++){
   const a=i*2.4,base=polar(a,.12,-.093);
   turf.fan(i===1?7:6,base,polar(a,.32+.06*i,.62+.17*sin(a)),a,1.16,.82+.13*cos(a),.08,.06,.49)
 }
 const moor=plus('高山草地・矮草混灌',[turf.finish()],mobile?54:4130,0,special);
 const blocked=exclusion(g),sectors=[],step=16;
 let liufen;
 const stand=()=>liufen??=liufenPlants({Branches,polar,rand,mobile,plus,earth:g.earth,blocked});
 sectors.push({p:[812,2412,589],radius:97,stationSlope:true,plants:null});
 for(let i=0;i<g.route.length-1;i+=step){
  const end=min(i+step,g.route.length-1),p=g.route[min(i+step/2,end)];
  // Bound the whole centreline arc, not a fixed midpoint approximation.
  // Candidate offsets in sow() never exceed a half width plus 19 m.
  let radius=0;
  for(let j=i;j<=end;j++){
   const q=g.route[j];
   radius=max(radius,Math.hypot(q[0]-p[0],q[2]-p[2])+.5*w[j]+21);
  }
  sectors.push({i,p,radius,plants:null});
 }
 // East/south exposure and moisture are spatial proxies. Actual tree
 // identities are not present in the canopy height data.
 function satLight(x,z,rise,shade){
  const sun=.52*(g.earth(x-1,z)-g.earth(x+1,z))+.34*(g.earth(x,z-1)-g.earth(x,z+1));
  return min(1,max(0,.39+.3*sun+.38*(1-shade)-.1*rise))
 }
 function fringe(out,i,side,cell){
  const r=rand(imul(i+721,91552317)+side*961803),S=s[i],D=s[i+1]-S;
  // The same curve and signed bank distances as CHM strips. Additional
  // understory is correlated in patches rather than a continuous road rail.
  for(let j=0;j<(mobile?5:ultra?24:15);j++){
   const t=r(),d=.71+(j%3===0?11.3:4.8)*r()**1.58;
   const p=at(S+t*D,side*(.5*((1-t)*w[i]+t*w[i+1])+d));
   const {x,z}=p;
   if((x-10047.77989)**2+(z-635.28816)**2<4000000)continue;
   const h=g.earth(x,z),rise=h-p.y;
   if(!Number.isFinite(h)||h<100||abs(rise)>d*1.29+.24)continue;
   const ix=28*(i-startRow+(t>.5?1:0))+(side>0?14:0)+max(0,Math.round((d-3)/1.5));
   const H=canopyStrips[ix],shade=min(1,.76*min(1,H/13)+.24*chm[cell]*.01);
   const banding=.40+.24*sin(x*.29+.147*z)+.23*cos(.52*z-.19*x)+.16*sin(.724*z+.59*x);
   const slope=Math.hypot(g.earth(x+.8,z)-g.earth(x-.8,z),g.earth(x,z+.8)-g.earth(x,z-.8))/1.6;
   if(slope>1.08||r()>banding+.3*shade-.33*slope)continue;
   const exposed=satLight(x,z,rise/d,shade);
   const flower=h<2350&&shade<.41&&exposed>.49;
   const alpine=smooth(h,2170,2570);
   const form=r()<.23+.52*alpine?ground[r()<alpine*.74?6:3]:
    flower&&r()<.65?band.lower[1]:r()<.29+.67*shade&&h<2620?band.lower[0]:band.lower[2];
   const f=(.46+.76*r())*(.79+.38*min(1,banding));
   const size=f*(.68+.43*r()),asym=.68+.42*r();
   if(blocked(x,z,.106+form.radius*size*max(1,asym)))continue;
   const colour=(.71+.53*r())*(1.-.16*shade);
   out.push({form,x,z,y:h-.052,a:r()*turn,asym,w:size,h:f*(.69+.38*r()),
    red:colour*(.82+.21*exposed),green:colour,blue:colour*(.93+.14*shade)});
  }
 }
 // Open subalpine sites. Use sparse 8 m CHM cells outside the alpine
 // reserve; the actual planting is conditional on the signed slope, local
 // canopy gaps and final relief. Wind-shorn banks never form a road edge.
 const clumps=new Map();
 function meadows(x,z,y){
  if(mobile||!ridgeCanopy||y<2370||x<3600||x>10350)return;
  const range=moor.limit+margin;
  const reach=range+24;
  for(let i=floor((x-range)/32);i<=floor((x+range)/32);i++)
   for(let j=floor((z-range)/32);j<=floor((z+range)/32);j++){
    const d=(x-32*i-16)**2+(z-32*j-16)**2;
    if(d>reach*reach)continue;
    const id=i*65536+j;
    let b=clumps.get(id);
    if(!b){
     b=[];clumps.set(id,b);
     const r=rand(imul(i+775,48163987)^imul(j+423,18771667));
     for(let v=4*j;v<4*j+4;v++)for(let u=4*i;u<4*i+4;u++){
      const H=ridgeCanopy[2000+u+4096*(1250+v)];if(H>=5)continue;
      const n=ultra?12:7;
      for(let k=0;k<n;k++){
       const X=(u+r())*8,Z=(v+r())*8;
       if((X-10047.77989)**2+(Z-635.28816)**2<=4000000)continue;
       const crest=.29+.23*sin(X*.12+Z*.052)+.151*cos(Z*.23-X*.054)+.15*sin(X*.56+Z*.31);
       if(r()>crest+.09*H)continue;
       const h=g.earth(X,Z);if(!Number.isFinite(h)||h<2490)continue;
       const dX=g.earth(X+1,Z)-h,dZ=g.earth(X,Z+1)-h;
       if(dX*dX+dZ*dZ>.56||blocked(X,Z,2.13))continue;
       const sc=(.64+.68*r())*(.91+.37*crest);
       const f=(.61+.46*r())*(1-.22*H/4);
       b.push({x:X,z:Z,y:h-.044,a:r()*turn,asym:.77+.21*r(),w:sc*1.43,h:sc*(.44+.46*r()+.24*H),
        red:f*(.81+.22*r()),green:f*(.87+.17*r()),blue:f*.69});
      }
     }
    }
    for(const p of b)if((x-p.x)**2+(z-p.z)**2<range*range)moor.add(p);
   }
   if(clumps.size>384)for(const id of clumps.keys()){
    const i=Math.round(id/65536),j=id-i*65536;
    if((x-32*i-16)**2+(z-32*j-16)**2>(range+81)**2)clumps.delete(id)
   }
 }
 function sow(start){
  const out=[];
  for(let i=start;i<min(start+step,g.route.length-1);i++){
   const m=s[i],y=g.route[i][1];
   if(m<1130||bore[i]||span[i]||m>11750&&m<12436)continue;
   const zone=m<=37311&&s[i+1]>=33311;
   if(zone){
    // The same prewarm radius used for the rest of Danda constructs the
    // local prototypes before they become visible in either direction.
    stand();
    if(m<=35311&&s[i+1]>35311)liufen.deck(out);
   }
   const scar=m>24600&&m<33100,grove=m>=35271&&m<48265;
   for(const side of [-1,1]){
    if(holes[i]&(side<0?1:2))continue;
    // Keep the uphill station yards and downhill apron clear of crowns.
    if(side<0?m<35341&&s[i+1]>35235:m<35328&&s[i+1]>35274)continue;
    // CHMv2 aggregates on the left and right verge independently. Heights
    // refer to canopy above ground, never to elevation or the understory.
    const cell=base+8*floor(m/40)+(side===1?4:0),cover=chm[cell]*.01;
    if(zone)liufen.bank(out,i,side,m,s[i+1],at,(w[i]+w[i+1])*.25,cover);
    else if(i>=corridorStart)fringe(out,i,side,cell);
    const r=rand(imul(i+41,1385820119)+side*855),wave=sin(m*.061+.43*side)+.53*cos(m*.095+side);
    const refined=i>=corridorStart&&!zone;
    const n=mobile?10:19;
    for(let j=0;j<n;j++){
     const tree=j<3,far=j>8;
     const pass=m>60335&&m<60808;
     if(tree&&r()>=cover*(pass?1.6:scar?.45:.81)*(.96+.14*wave))continue;
     if(!tree&&(m<g.gravel&&r()>.31||r()>(scar?.23:.82)+.17*wave))continue;
     const u=m+r()*(s[i+1]-m),off=tree?4+j*5+r()*5:far?3.6+r()**2*13:.78+r()**2*3.1;
     const p=at(u,side*(w[i]*.5+off)),x=p.x,z=p.z;
     const saddle=pass&&x<6649.5&&x>6610&&z>-989&&z<-907;
     if(tree&&(saddle||x>9783&&z>423))continue;
     if(x>9800&&z>430&&off>5)continue;
     const h=g.earth(x,z),rise=h-p.y;
     if(!Number.isFinite(h)||h<=1||rise<-(off*.78+.43)||rise>off*(tree?1.04:1.29)+.41)continue;
     // Broad structure follows the altitudinal transition and field accounts.
     // These are not species occurrences or plot census proportions.
     const alta=smooth(h,2390,2810),mixed=smooth(h,1360,2400);
     let type;
     if(tree){
      const needle=grove?.58+.32*mixed:.86*mixed+.13*alta;
      const spire=grove?.76:(.22+.34*mixed)*(1-.83*alta);
      type=r()>=needle?2:r()<spire?1:0;
     }
     else if(saddle)type=r()<.15?3:5;
     else if(r()<alta)type=r()<.16+.25*cover?3:r()<.35?4:r()>.52*cover?5:6;
     else type=r()<.32?3:r()<.24*mixed?4:6;
     // Interpolate P20–P50–P85 only among pixels reaching at least 5 m.
     const uH=r()*2-1,med=chm[cell+2];
     const metres=med+abs(uH)*(chm[cell+(uH<0?1:3)]-med);
     const size=tree?(.79+.33*r())*min(1.2,Math.sqrt(metres/12)):.54+r()*.76;
     const H=tree?(metres+.21)/tops[type]:size*(saddle?.78:m>67300?.71:1);
     const W=size*(tree?.78+.36*r():type===3?1.11:1.24);
     const canopy=type===0?4.04:type===1?5.23:4.78;
     if(blocked(x,z,tree?max(scar&&rise>0?5.5:3.58,canopy*W):1.11*W+.41))continue;
     const tint=.69+.39*r()+.09*wave,heat=r()*.21;
     const plant={x,z,y:h-(tree?.21:.093),a:r()*turn,asym:.76+.37*r(),w:W,h:H,type,red:tint*(.83+heat),green:tint*(tree?.98:.94),blue:tint*(.93-heat*.57)};
     // Keep candidate roots and the entire random stream stable, even when
     // a later local sample identifies a gap. 14 samples per side per row.
     if(i>=startRow){
       const row=i-startRow+(u*2>s[i+1]+s[i]?1:0);
       const ix=28*row+(side>0?14:0)+min(13,max(0,Math.round((off-3)/1.5)));
       const sample=canopyStrips[ix],prev=canopyStrips[ix-28]??sample,next=canopyStrips[ix+28]??sample;
       const localHeight=max(min(prev,sample),min(max(prev,sample),next));
       const shade=min(1,(sample*.45+localHeight*.55)*.089);
       const q=rand(imul(i+97,71511623)+j*6703+side*4141);
       if(tree){
         // An individual pixel estimates the canopy, not a stem. Avoid
         // growing trees where the sampled surface lies below 5 m.
         if(sample<5)continue;
         const metres=sample*.74+max(5,localHeight)*.26;
         const cloudBand=smooth(h,1970,2360)*(1-smooth(h,2710,2930));
         const flat=type===1&&q()<cloudBand*(grove?.213:.513);
         const sunward=refined?satLight(x,z,rise/off,shade):.5;
         const species=refined?guild(h,x,z,metres,shade,q(),q(),sunward,pass):0;
         const standard=(refined?band.tree[species]:crowns[flat?3:type])[q()>.5?1:0];
         const shape=zone&&inLiufen(u)&&liufen.tree(u,imul(i+717,11213451)+side*4777+j*71021,sample,shade)||standard;
         plant.form=shape;plant.h=(metres+.21)/shape.top;
         if(shape!==standard){
           plant.w*=.91+.24*q();
           plant.asym=.76+.48*q();
         }
         plant.w*=min(1.161,max(.63,Math.sqrt(metres/max(5,H*tops[type]))));
         // Bound actual geometry (not just a species average) at bends.
         const footprint=shape.radius*plant.w*max(1,plant.asym);
         if(blocked(x,z,footprint+.13)){
           let lo=0,hi=1;
           for(let n=0;n<4;n++){
            const t=.5*(lo+hi);if(blocked(x,z,footprint*t+.13))hi=t;else lo=t;
           }
           plant.w*=lo;if(lo<.45)continue;
         }
         plant.red*=refined?(species===3?1.06:species<2?1.01:.88):flat?.796:type===2?.904:.943;
         if(refined){plant.green*=.97+.12*sunward;plant.blue*=species===3?.84:.95}
         plant.green*=.88+.11*q();plant.blue*=1.037+.146*shade;
       }else{
         // Patch scale follows canopy gaps and exposure, independent on
         // each verge. Under the canopy, shade-tolerant lower foliage
         // replaces scattered grass blades. No extrapolated census labels.
         const exposure=1-shade;
         const patch=.48+.18*sin(x*.303+z*.041)+.179*cos(z*.229-x*.199)+.17*wave;
         if(patch<.22&&q()>.32+shade*.227)continue;
         let b=type-3;
         if(type===6&&shade>.49&&h<2590&&q()<.38*shade)b=4;
         else if((type===4||type===6)&&alta>.37&&patch>.56&&q()<.68)b=6;
         else if(type===5&&exposure>.43&&q()<.433)b=5;
         if(b===4){plant.h*=.81;plant.w*=.774}
         if(b===6)plant.h*=.73+.27*patch;
         if(b===5)plant.h*=.87;
         plant.form=ground[b];
         if(refined){
           if(shade>.53&&h<2620&&b!==6&&q()<.5*shade)plant.form=band.lower[0];
           else if(shade<.45&&h<2370&&patch>.41&&q()<.52)plant.form=band.lower[1];
           else if(b===0&&q()<.6)plant.form=band.lower[2];
         }
         if(zone&&inLiufen(u)){
           if(b===4&&q()<.61)plant.form=liufen.fronds;
           if(b===0||b===2||b===3&&q()<.42){
            plant.form=liufen.shoots[b===0&&q()<.77?0:1];
            plant.w*=.68+.34*q();
            plant.h*=.77+.46*q();
           }
         }
         const footprint=plant.form.radius*plant.w*max(1,plant.asym);
         if(blocked(x,z,footprint+.096))continue;
         plant.red*=.89+.134*exposure;plant.green*=.886+.103*exposure;
         plant.blue*=.963+.209*shade;
       }
     }
     if((x-10047.77989)**2+(z-635.28816)**2<=4000000)continue;
     out.push(plant);
    }
   }
  }
  return out;
 }
 // The full helmet mode updates gustUniforms via sky.js. Use the same
 // wind field on the standard and mobile paths that skip skyMotion.
 const localWind=!globalThis.document?.documentElement?.hasAttribute('data-helmet-trial');
 let x0=Infinity,z0=Infinity,last=0;
 return (cam,e)=>{
  if(localWind){
   const time=e.time??last;
   updateGust(time-last,{windX:e.windX,windZ:e.windZ,snow:e.snow||0},cam.position);
   last=time;
  }
  special.wet.value=local.wet.value=mat.wet.value=e.wet||0;special.snow.value=local.snow.value=mat.snow.value=e.snow||0;
  const {x,z}=cam.position;
  eye.value.set(x,z); // every rendered frame, including sub-metre movement
  if((x-x0)**2+(z-z0)**2>=refill*refill){
   x0=x;z0=z;
   for(const b of sectors){
    const d2=(x-b.p[0])**2+(z-b.p[2])**2;
    const range=b.radius+limits[0];
    // Sow once outside the GPU margin. Keep the rows behind us for
    // U-turns; teleports fill the same entire neighbourhood synchronously.
    if(d2>(range+warm)**2){
     if(d2>(range+warm*1.72)**2)b.plants=null;
     continue;
    }
    if(!b.plants){
     if(b.stationSlope)stand().hillside(b.plants=[],at);
     else b.plants=sow(b.i);
    }
    if(d2>(range+margin)**2)continue;
    for(const p of b.plants){
     const target=p.form||sets[p.type];
     if((p.x-x)**2+(p.z-z)**2<=(target.limit+margin)**2)target.add(p);
    }
   }
   meadows(x,z,cam.position.y);
   for(const set of all)set.flush();
  }
  if(g.trunkRayMeshes)for(const set of all)set.register(g.trunkRayMeshes);
 };
}