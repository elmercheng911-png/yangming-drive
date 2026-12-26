import {Vector3,MeshLambertMaterial,DoubleSide} from '../vendor/three.module.min.js';
import {Shape,random,cover,helmetForest} from './forest-plants.js';
const {sin,cos,PI,floor,min,max,abs}=Math;
const polar=(a,d,y)=>new Vector3(d*sin(a),y,d*cos(a));

// Exposed andesite has broken faces and ledges. Its bottom extends
// into the cut so a sloping shoulder cannot expose a hovering base.
function andesite(seed){
 const g=new Shape(),r=random(seed);
 function facet(a,b,c){
  const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  const start=g.p.length/3,light=.76+.27*r(),top=n.y>.52;
  const tint=top?[.81,.88,.62]:[1,.97,1.13];
  for(const p of [a,b,c]){
   const u=abs(n.x)>abs(n.z)?p.z:p.x;
   const v=top?p.z-p.x*.14:p.y;
   g.vertex(p,n,u*.51+.39*v,v*.45+.091*u,light*(.63+.34*min(1,max(0,p.y+.24))),0,tint);
  }
  g.idx.push(start,start+1,start+2);
 }
 for(let lob=0;lob<3;lob++){
  const a=lob*2.43+r()*.81,shift=polar(a,lob?.71+.19*r():.04,0);
  const h=lob?.52+.41*r():1.09+.37*r();
  const n=lob?5:7,axis=polar(a,.13+.12*r(),0);
  const cap=shift.clone().add(axis).setY(h);
  const ring=[];
  for(let j=0;j<n;j++){
   const angle=a+(j+.24*r())*2*PI/n;
   const p=polar(angle,(.76+.35*r())*(lob?.63:1),0);
   p.z*=.79;
   ring.push([shift.clone().add(p).setY(-1.41),
    shift.clone().addScaledVector(p,.86+.08*r()).setY(h*(.39+.34*r())),
    cap.clone().addScaledVector(p,.49+.26*r()).setY(h*(.82+.18*r()))]);
  }
  for(let j=0;j<n;j++){
   const A=ring[j],B=ring[(j+1)%n];
   for(let t=0;t<2;t++){
    facet(A[t],B[t],A[t+1]);facet(A[t+1],B[t],B[t+1]);
   }
   facet(A[2],B[2],cap);
  }
 }
 return [g.geometry()];
}

// Bent stalks and seedheads face the prevailing wind, with neighbouring
// tufts sharing exposure and ripeness. The outer stands use wider sprays.
function silvergrass(seed,distant){
 const g=new Shape(),r=random(seed),n=distant?4:6;
 for(let j=0;j<n;j++){
  const a=j*2.399+r()*.37,d=distant?.17+.65*r():.07+.12*r();
  const o=polar(a,d,distant?-.42:-.18),blade=polar(a,.26+.42*r(),.87+.43*r());
  blade.x+=.32;
  g.spray(j%3===1?14:j%2?13:12,o,blade,a,distant?1.89:1.09,.83+.39*r(),
   !distant&&j%3===0?.18:0,.094,(r()-.5)*.32);
  if(j%2===0){
   const tip=polar(a,.15+.18*r(),1.27+.61*r());tip.x+=.46;
   g.spray(15,o,tip,a+.35,distant?.98:.57,.94+.38*r(),distant?0:.11,.151);
  }
 }
 return [g.geometry(1)];
}
export function ridgeTypes(kind,mat,U){
 const rockMat=new MeshLambertMaterial({map:U?.rockMap?.value||null,vertexColors:true,side:DoubleSide});
 rockMat.onBeforeCompile=mat.moss;
 rockMat.customProgramCacheKey=()=>'summit-rock';
 const rocks=[726,844].map(seed=>kind('安山岩露頭',andesite(seed),137,[38,69,102],true,rockMat));
 const near=[541,666].map(seed=>kind('芒草 · 迎風坡',silvergrass(seed,false),1170,[38,64,93],helmetForest));
 const drift=kind('芒草 · 山腰',silvergrass(331,true),2690,[79,126,174],helmetForest);
 return {near,drift,rocks,rockMat};
}

export function ridgePlanting(side,p,s,ma,r,plant,t,ground,next,vista){
 const {near,drift,rocks,mountains,middle,ferns,reeds,tufts,bladesNear,bamboos,bank,thicket,sapling,shrubs,canes}=t;
 const right=side>0,range=(a,b)=>s>=a&&s<b;
 const rise=gap=>{
  const d=side*(p.hw+gap);
  return ground(p.x+p.nx*d,p.z+p.nz*d)-p.y;
 };
 const slope=rise(9.5),wind=cover(p.x*.033+.41,p.z*.033),pocket=cover(p.x*.078,p.z*.078);
 const fine=cover(s*.26,side*3.86);
 const stand=(wind*.62+.38*pocket);
 const shoulder=right&&ma>204&&ma<296?4.37:!right&&ma>245&&ma<352?3.57:ma>0?2.02:1.58;
 const bridge=ma>=352&&ma<=584;
 if(bridge)return;
 const pavilion=range(15566,15699),bath=range(14042,14536);
 if(pavilion||bath){
  // A forest belt behind the two shelters screens the older hairpin.
  // Within this belt the paths, ticket gates and car bays remain clear.
  const strong=pavilion&&!right||bath&&s>14103;
  for(let j=0;j<(strong?3:2);j++){
   const d=5.81+j*6.86+r()*4.55;
   if(r()<(strong?.235:.13)){
    const w=.96+.62*r();
    plant(middle[floor(3*r())],d,w,(pavilion?1.23:.96)+.41*r(),true,null,.22);
   }else if(r()<.34){
    plant(sapling,d,1.05+.72*r(),.79+.47*r(),true,null,.21);
   }
   if(r()<.54)plant(thicket,d-.86,1.25+.87*r(),.97+.53*r(),false,null,.15,j===2?1:0);
  }
  if(strong&&r()<.76)plant(shrubs[floor(r()*3)],3.17+2.49*r(),1.24+.57*r(),.97+.54*r(),false,null,.147);
 }
 const openTurn=range(13950,14123)||range(14393,14477)||range(15579,15658)||range(17005,17154);
 const exposed=range(14405,15371)||range(13950,14084)||range(17404,18025)&&!right;
 const damp=range(15372,15580)||range(15723,16633)||s>18072;
 const bamboo=range(15772,15967)||range(15989,16104)&&!right||s>19103||right&&ma>108&&ma<174;
 const steppe=vista||exposed||openTurn||stand<.27&&!damp;
 const rocky=slope>1.85&&(range(14778,15303)||range(15669,16494)||range(17496,18024)||ma>119&&ma<244);
 if(helmetForest&&range(17300,18740)){
  // Stagger low growth in the gaps between the first row and the distant
  // forest. Preserve views across the gorge and all bridge clearances.
  if(!vista&&r()<.34+.27*pocket){
   const gap=6.8+9.3*r(),w=1.16+1.14*r();
   plant(thicket,gap,w,.8+.66*stand,false,null,.21);
   if(r()<.38)plant(sapling,gap+2.4*r(),.84+.51*r(),.54+.49*stand,true);
  }
  if(!vista&&slope>1&&r()<.41){
   const gap=2.55+3.35*r();
   plant(shrubs[floor(3*r())],gap,.99+.81*r(),.72+.85*pocket,false,null,.17);
   if(r()<.52)plant(ferns[floor(r()*2)],gap-1.1,.86+.51*r(),.67+.62*r());
  }
  for(let j=0;j<2;j++){
   const t=.55+.47*r();
   plant(bladesNear,shoulder-.19+.61*r(),.72+.52*r(),t*(.27+.43*fine),false,[.17,.21,.078],.03);
  }
 }
 // Deeply incised cuts carry clusters of dark jointed rock. Omit them
 // on low embankments, clearings and both approaches to the bridge.
 if(rocky&&!openTurn&&fine>.31&&pocket>.24&&r()<.42){
  const d=3.16+4.19*r(),w=.68+r()*1.48;
  const light=.73+.39*r();
  plant(rocks[floor(2*r())],d,w,w*(.51+.72*r()),false,[light,light,light],.23);
 }
 if(!steppe&&s>=next.tree){
  const gap=(slope>1.6?4.82:5.71)+2.87*r();
  const scale=(damp?1:.86)*(.78+.44*stand);
  if(!bamboo||r()<.38){
   const tall=mountains[r()<.37?2:floor(r()*2)];
   const tint=.71+.45*pocket;
   plant(tall,gap,scale*(.91+.55*r()),scale*(.77+.52*r()),true,[tint*.94,tint,tint*1.07],.207);
  }
  next.tree=s+(damp?4.17:6.83)+4.75*r();
 }
 if(s>=next.grove&&!vista){
  if(!steppe||stand>.64&&!openTurn){
   const tall=steppe?sapling:middle[floor(r()*3)];
   plant(tall,9.31+6.22*r(),.91+.64*r(),steppe?.41+.3*r():.82+.39*r(),true,null,.23);
   if(!steppe&&r()<.69)plant(sapling,5.28+2.4*r(),.84+.67*r(),.79+.44*r(),true,null,.195);
  }
  next.grove=s+2.76+3.97*r();
 }
 if(bamboo&&r()<.21){
  plant(bamboos[floor(r()*2)],4.32+4.38*r(),.64+.38*r(),.5+.37*r(),true,null,.18);
 }
 // Gradual transition from dense arrow bamboo to wind-pruned scrub.
 if(!openTurn&&(bamboo||exposed&&stand>.51||slope>2&&pocket>.61)){
  const n=bamboo?3:2;
  for(let j=0;j<n;j++)if(r()<.68){
   const h=(bamboo?.77:.53)+r()*.52;
   plant(canes,shoulder+.74+j*1.51+r(),h*(.74+.31*r()),h,false,[.83+.21*wind,.92,.77],.117,j===2?1:0);
  }
 }
 if(!steppe){
  if(r()<.57)plant(bank,shoulder+.38+.91*r(),.71+.48*r(),.83+.57*r(),false,null,.132);
  if(r()<.75)plant(ferns[floor(2*r())],shoulder+.19+r(),.62+.67*r(),.77+.46*r());
  if(r()<.51)plant(shrubs[floor(3*r())],shoulder+1.07+1.7*r(),1.26+.57*r(),.94+.48*r());
  if(r()<.61)plant(thicket,shoulder+2.87+r()*3.29,.89+1.13*r(),.73+.64*r(),false,null,.178);
 }else if(!openTurn&&stand>.54&&r()<.43){
  plant(shrubs[floor(r()*3)],3.72+4.91*r(),1.07+.51*r(),.52+.36*r(),false,null,.124);
 }
 const windYaw=1.43*wind+.64*(pocket-.45)-.87;
 const pale=exposed||vista||right&&ma>33&&ma<204;
 const stem=((pale?.67:steppe?.38:.09)+.29*wind)*(helmetForest?.46:1);
 const scale=(openTurn?.54:.9)*(.64+.6*pocket);
 const rows=steppe?5:2;
 for(let j=0;j<rows;j++){
  const gap=shoulder+.15+j*1.12+.91*r();
  const head=r()<stem,windward=head&&r()<.68;
  const kind=(windward?near:head?reeds:tufts)[floor(2*r())];
  const w=.76+.69*r(),h=(.68+.69*r())*scale;
  const tint=head?[.98+.29*pocket,.93+.21*wind,.74+.2*pocket]:null;
  plant(kind,gap,w,h,false,tint,.081,j>2?1:0,windward?windYaw+.48*r():null);
 }
 // Farther uphill scatter small groups, leaving dark seams in the field.
 if(steppe&&!openTurn){
  for(let j=0;j<7;j++){
   const d=6.6+2.19*j+2.27*r();
   const patch=cover(s*.13,d*.133+side*4.29);
   if(patch<.23||r()>.61+.44*patch)continue;
   const w=1.13+.83*r(),h=(.71+.64*r())*(.69+.73*patch);
   const l=.83+.35*wind;
   plant(drift,d,w,h,false,[l*1.17,l,l*.76],.09,1,windYaw+.63*r());
  }
 }
 if(r()<.66)plant(bladesNear,shoulder+.17+.37*r(),.81+.46*r(),.42+.51*r(),false,[.237,.336,.091],.049,1);
}
