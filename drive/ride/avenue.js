// Zhishan Road. Both detail levels use exactly the same scaffold, including
// the low forks, so the outline of a tree is stable as the rider approaches.
import * as T from '../vendor/three.module.min.js';
import {Shape,random,helmetForest} from './forest-plants.js';
import {shapeStem} from './camphor/detail.js';
const {sin,cos,PI}=Math;
const radial=(a,d,y)=>new T.Vector3(d*sin(a),y,d*cos(a));
const offset=(v,a,d,y)=>radial(a,d,y).add(v);

export function camphor(seed,near){
 const leaf=new Shape(),wood=new Shape(),r=random(87341+seed*877);
 if(helmetForest&&globalThis.palaceStudy){
  wood.twig=shapeStem;
  leaf.streetCrown=near;
 }
 const bearing=r()*PI*2,lean=.3+.48*r(),lift=.77+.22*r(),span=1.02+.29*r();
 const tint=seed%2?[.84,.78,.69]:[.73,.79,.7];
 // A wandering axis; the trunk above the first fork is a lateral leader.
 const stem=y=>offset(radial(bearing,lean*(y/7)**2,y),bearing+1.26,
                     .092*sin(y*1.73)+Math.max(y-2.4,0)*.105,0);
 const axes=[-.84,.035,.26,.72,1.57,2.22,2.67,3.04,3.9,4.7,5.43,6.3,7.25];
 const diam=[.407,.34,.263,.222,.204,.19,.207,.168,.136,.12,.09,.065,.023];
 const ids=near?axes.map((_,i)=>i):[0,1,5,7,9,12];
 wood.twig(ids.map(i=>stem(axes[i])),ids.map(i=>diam[i]),near?11:5,.77,tint);
 if(near)for(let j=0;j<7;j++){
  const a=bearing+j*2.4;
  wood.twig([stem(.49+.18*sin(j)),radial(a,.239,.117),radial(a,.413,.024),
   radial(a+.24,.72+.13*cos(j),-.17)],[.103,.12,.077,.021],5,.69,tint);
 }
 for(let i=0;i<11;i++){
  const t=i/10,a=i*2.4+bearing+r()*.51,d=(2.27+1.04*r())*(1-.69*t*t)*span;
  const origin=stem(2.53+t*4.24+.19*r()),rise=(1.87+1.38*r())*lift*(1-.25*t);
  const root=offset(origin,a+.23,d*.17,.55);
  const elbow=offset(origin,a-.15,d*.49,rise*.58+.23*sin(i*8));
  const crotch=offset(origin,a+.13,d*.84,rise*.82+.27*cos(i*3));
  const tip=offset(origin,a,d,rise),girth=.137-.085*t;
  if(near)wood.twig([origin,root,elbow,crotch,tip],
    [girth,girth*.85,girth*.59,girth*.34,.012],6,.69,tint);
  else wood.twig([origin,elbow,tip],[girth,girth*.53,.018],3,.69,tint);
  const light=.78+.32*t+.18*r(),width=(2.76+1.11*r())*span;
  // Each primary end carries a dark inner leaf mass. Exposed growth is
  // split between two lateral twigs and an upright, lighter extension.
  for(let j=0;j<3;j++){
   const tile=4+(seed+i+j)%3,tilt=(r()-.5)*1.48;
   leaf.crown(tile,tip.x,tip.y+.23,tip.z,a+j*1.11,width*(near?1:1.1),
    width*(near?.72:.83),light,tilt);
  }
  for(let j=-1;j<=1;j++){
   const angle=a+j*(.67+.57*r()),b=j?elbow:crotch;
   const fork=offset(b,angle,.5+.47*r(),.47+r()*.61);
   const end=offset(fork,angle-.17,.31+r()*.48,.26+.54*r());
   if(near)wood.twig([b,fork,end],[.049-.021*t,.026,.008],4,.63,tint);
   const size=1.5+.84*r(),vigor=light*(.83+r()*.41);
   leaf.crown(4+(seed+2*i)%3,end.x,end.y+.18,end.z,angle+1.26,size,size*.85,vigor,.22);
   // Independent random stream keeps the two skeletons in registration.
   if(!near)continue;
   const q=random(27456+seed*927+i*135+j*439);
   // Offset two clusters and grow a shaded stunted twig off the lower fork.
   // The rest of the scaffold uses the same deterministic stream in both LODs.
   if(leaf.streetCrown&&i<7&&j===0){
    const p=origin.clone().lerp(elbow,.64);
    const turn=angle+sin(i*8.89+seed)*1.23;
    const rad=offset(p,turn+.36,.34,.23);
    const F=offset(rad,turn,.42,.09+.21*sin(9*i+seed));
    wood.twig([p,rad,F],[.034,.021,.004],4,.76,tint);
    for(let f=0;f<4;f++){
     const d=turn+f*1.58;
     leaf.spray((f+seed)%4,F,radial(d,.48+.13*sin(d),.46*cos(d+seed)),d,.81,vigor*(.68+.15*sin(d)),.122,.068,.22);
    }
   }
   // Short descending shoots make the portion visible from below ragged.
   if(j&&i<7){
    const B=offset(fork,angle,.59+.32*q(),-.24-.36*q());
    wood.twig([fork,B],[.022,.005],3,.64,tint);
    leaf.spray((seed+2)%4,B,radial(angle,.75+q()*.77,-q()*.92),angle,1.51,vigor*.8,.21,.079);
    leaf.spray((seed+1)%4,B,radial(angle+.83,.81,.32),angle+.83,1.18,vigor*.88,.12,.05);
   }
   for(let k=0;k<5;k++){
    const a=angle+(k-2)*1.21+.5*q(),h=(k===0?-.32:.18)+.96*q();
    const from=k===0?fork:end;
    const D=radial(a,.45+.91*q(),h);
    leaf.spray((i+k+seed)%4,from,D,a,1.13+.81*q(),vigor*(.84+.36*q()),
     k%3===0?.13:0,.075,q()-.5);
   }
  }
 }
 return [leaf.geometry(),wood.geometry()];
}

// Short, spreading understorey trees and rooted clumps for obscured slopes.
// Each centre sits low enough to conceal the break between dirt and trunk.
export function coppice(seed,bush){
 const r=random(seed),leaf=new Shape(),wood=new Shape();
 const center=new T.Vector3(.18,2.07,-.11);
 if(!bush)wood.twig([new T.Vector3(0,-1.28,0),new T.Vector3(),center],
  [.26,.195,.114],5,.74,[.81,.78,.72]);
 const count=bush?4:6;
 for(let j=0;j<count;j++){
  const a=j*2.4+.64*r(),t=j/count,l=.73+.33*t+.19*r();
  const tip=bush?radial(a,.55+.46*r(),.65+.65*t):
   offset(center,a,(1.83+.63*r())*(1-t*.61),1.04+3.2*t+.58*r());
  if(!bush)wood.twig([center,tip],[.084,.023],3,.67);
  const w=bush?1.86+.84*r():3.63+1.37*r();
  for(let k=0;k<3;k++){
   leaf.crown(4+(j+seed)%3,tip.x,tip.y,tip.z,a+1.08*k,w,w*.82,l,(r()-.5)*1.32);
  }
  leaf.spray((seed+j)%4,tip,radial(a,w*.47,w*(.19+.2*r())),a,w*.63,l,.11,.07);
 }
 return bush?[leaf.geometry(.45)]:[leaf.geometry(),wood.geometry()];
}

// Slender garden cypresses and the taller tiered pines by the car park.
export function conifer(pine){
 const leaf=new Shape(),wood=new Shape(),r=random(pine?448:897);
 const H=pine?10.5:6.4,low=pine?2.5:.46,tiers=pine?11:16;
 const stem=y=>new T.Vector3(.085*sin(y*.86),y,.052*cos(y*.53));
 wood.twig([-.65,.2,H*.36,H*.68,H].map(stem),[.283,.194,.149,.083,.021],7,.74,[.81,.74,.67]);
 for(let i=0;i<tiers;i++){
  const f=i/tiers,y=low+f*(H-low),length=(pine?2.36:1.11)*Math.pow(1-f,.64);
  for(let j=0;j<7;j++){
   const a=j*PI*2/7+i*2.4+.15*r(),d=length*(.77+.38*r());
   const start=stem(y),bend=offset(start,a,d*.55,pine?-.085:.52);
   const tip=offset(bend,a+.13,d*.45,pine?.24:.56);
   if(pine)wood.twig([start,bend,tip],[.042,.025,.008],3,.6);
   for(let k=-1;k<=1;k++){
    const b=a+k*.57,p=k?bend:start,D=k?radial(b,d*.66,.3+r()*.52):tip.clone().sub(start);
    leaf.spray(pine?7:1,p,D,b,(pine?.42:.57)+.57*length,.58+.25*f+.29*r(),
     pine&&!k?-.08:0,.061,k*.46);
   }
  }
 }
 return [leaf.geometry(),wood.geometry()];
}

// Royal palms at the steps. Ring scars follow the bowed stem. Each frond
// is attached to its rib and folds downwards along the outer half.
export function palm(){
 const wood=new Shape(),leaf=new Shape(),r=random(225);
 const stem=y=>new T.Vector3(.43*sin(y*.24),y,.13*cos(y*.4));
 const heights=[-.65,.04,.54,2.85,5.61,7.46,9.3,10.48,11.62];
 wood.twig(heights.map(stem),[.38,.316,.218,.192,.239,.218,.181,.169,.125],10,1.29);
 for(let i=0;i<43;i++){
  const y=.63+i*.225,d=.217+.048*Math.sin(y*.303)**2;
  wood.twig([stem(y),stem(y+.043)],[d,d-.076],10,.78);
 }
 wood.twig([9.92,10.23,11.42,11.76].map(stem),[.18,.218,.187,.085],9,1.12,[.59,.87,.34]);
 for(let i=0;i<33;i++){
  const a=2.4*i+.14*r(),t=i/32,span=1.46+2.13*sin(.13+t*2.84);
  const P=stem(11.22+t*.44),D=radial(a,span,-2.83+5.74*t),bow=.85+.41*r();
  const rib=u=>P.clone().addScaledVector(D,u).add(new T.Vector3(0,bow*4*u*(1-u),0));
  wood.twig([0,1/3,2/3,1].map(rib),[.077,.047,.024,.007],3,.84,[.8,.97,.42]);
  leaf.spray(9,P,D,a,1.23+.61*r(),.65+t*.42,bow,.112,.48*r()-.24);
 }
 return [leaf.geometry(),wood.geometry()];
}

// Large, spreading roadside figs and upright hillside laurels. Every crown
// is carried on a fork arising from a continuous stem. Primary limb centres
// are identical between the near and middle distance versions.
export function hillside(seed,fig,near){
 const r=random(seed),q=random(seed+193),leaf=new Shape(),wood=new Shape();
 const bend=r()*2*PI,lean=fig?.68:.91,ring=fig?.373:.282;
 const bark=fig?[.79,.85,.73]:[.91,.82,.68],branches=fig?10:9;
 const stem=y=>offset(radial(bend,lean*(y/8)**2,y),bend+1.7,.126*sin(y*1.123),0);
 const radii=[1.72,1.65,1.23,.97,.89,.79,.64,.48,.32,.15,.05];
 const ys=[-1.18,.057,.421,1.28,2.13,2.71,3.77,4.26,5.64,7.15,8.81];
 const keep=near?ys.map((_,i)=>i):[0,1,4,6,8,10];
 wood.twig(keep.map(i=>stem(ys[i])),keep.map(i=>ring*radii[i]),near?10:5,.8,bark);
 if(near)for(let i=0;i<(fig?9:5);i++){
  const a=2.4*i+bend,o=stem(1.17+.86*q()),d=.52+.31*q();
  wood.twig([o,offset(stem(.79),a,.298,.01),radial(a+.11,d*.72,.218),
   radial(a+.21,d,.041),radial(a+.28,d+.41,-.49)],[.077,.109,.126,.093,.039],5,.67,[.76,.81,.61]);
 }
 for(let i=0;i<branches;i++){
  const t=i/(branches-1),a=i*2.399+r()*.61+bend;
  const y=(fig?2.13:2.79)+t*4.97+.36*r(),base=stem(y);
  const d=(fig?3.18:2.23)*(.87+r()*.38)*(1-.59*t*t);
  const reach=(fig?1.73:2.48)+r()*1.34-t*.49;
  const toe=offset(base,a-.22,d*.23,.59);
  const fork=offset(base,a+.21,d*.58,reach*.67);
  const shoulder=offset(base,a,d*.85,reach*.82);
  const end=offset(base,a+.03,d,reach);
  const R=(fig?.178:.131)*(1-.71*t);
  if(near)wood.twig([base,toe,fork,shoulder,end],[R,R*.8,.58*R,R*.31,.014],6,.7,bark);
  else wood.twig([base,fork,end],[R,R*.62,.018],3,.69,bark);
  const light=.74+.36*t+.22*r(),crown=4+((seed+i)%3);
  const w=(fig?3.48:2.79)+.93*r();
  for(let j=0;j<3;j++)leaf.crown(crown,end.x,end.y+.29,end.z,a+1.12*j,w,w*(fig?.66:.87),light,(r()-.5)*1.42);
  // Broad, slightly descending laterals below the mass of the crown.
  for(let j=-1;j<=1;j++){
   const b=a+j*(.82+.32*r()),root=j?fork:shoulder;
   const knot=offset(root,b-.12,.58+.46*r(),.34+.71*r());
   const terminal=offset(knot,b,.43+.41*r(),r()*.67-(fig?.23:.034));
   const S=1.79+.99*r(),L=light*(.87+.24*r());
   leaf.crown(crown,terminal.x,terminal.y+.14,terminal.z,b+1.59,S,S*.87,L,.37);
   if(!near)continue;
   wood.twig([root,knot,terminal],[R*.34+.014,.032,.006],4,.67,bark);
   for(let k=0;k<4;k++){
    const v=b+k*1.71+.5*q(),length=.73+.75*q();
    leaf.spray((seed+k)%4,terminal,radial(v,length,(fig?-.28:-.07)+1.28*q()),
     v,1.17+.55*q(),L*(.9+.28*q()),k===0?.23:0,.074,.64*(q()-.5));
   }
   if(i>5||!j)continue;
   const P=offset(knot,b,.71,-.13-.54*q());
   wood.twig([knot,P],[.021,.006],3,.67,bark);
   leaf.spray(1,P,radial(b,.59+q()*.72,-.29-q()*.54),b,1.27,L*.8,.17,.063,.23);
   if(fig&&q()<.52){
    const endY=1.78+q()*.93;
    for(let k=0;k<3;k++){
     const A=offset(P,b+k,.11,.09);
     wood.twig([P,A,offset(A,b+k,.06,endY-.46*k-A.y)],[.016,.012,.004],3,.56,bark);
    }
   }
  }
  // Small rosettes of epiphytic ferns rooted in damp branch collars.
  if(near&&i<5&&q()>.43)for(let k=0;k<8;k++){
   const b=a+2.4*k;
   leaf.spray(k%2?9:8,toe,radial(b,.31+.26*q(),.24+.36*q()),b,.4,.86,.094,.044);
  }
 }
 return [leaf.geometry(),wood.geometry()];
}

// Banks of large taro-like leaves with a high midrib and swept-back wings.
// The surrounding fern fans conceal the foot of the stalk on steep ground.
export function forestFloor(seed){
 const r=random(seed),leaf=new Shape();
 for(let i=0;i<13;i++){
  const a=2.399*i+.31*r(),d=.44+.67*r(),o=radial(a,.18*r(),-.145);
  const rise=.33+.49*r()+.62*(1.15-d);
  leaf.spray(i<9?9:10,o,radial(a,d,rise),a,.51+.31*r(),.65+.59*r(),.19+.18*r(),.069,.66*(r()-.5));
 }
 return [leaf.geometry(.45)];
}
