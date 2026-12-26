// From the high, humid folds of Yangjin Road to the fields at Jinshan.
// Segment landmarks follow the approach to Jinshan. Within each stand,
// relief and two spatial moisture fields control the local mix and height.
import {Vector3} from '../vendor/three.module.min.js';
import {Shape,cover,random} from './forest-plants.js';
const {sin,cos,min,max,PI,floor,abs}=Math;
const polar=(a,d,y)=>new Vector3(d*sin(a),y,d*cos(a));
const pick=(list,r)=>list[floor(list.length*r())];
const add=(o,a,d,y)=>o.clone().add(polar(a,d,y));

// A tree fern is distinct from a palm even under the canopy. Older
// fronds curl down beneath the new growth around a hairy dark caudex.
function treeFern(seed){
 const leaf=new Shape(),stem=new Shape(),r=random(seed);
 const crown=new Vector3(.34,.96+1.62*r(),-.18);
 const axis=t=>new Vector3(.34*t*t,crown.y*t,-.18*t);
 stem.twig([axis(-.47),axis(0),axis(.41),axis(.74),crown],[.19,.163,.134,.091,.109],6,.54,[.68,.49,.37]);
 for(let i=0;i<17;i++){
  const t=i/16,a=i*2.4+.24*r(),h=.32-.35*r();
  const o=add(crown,a,.076,-.18+t*.17);
  if(i<6){
   const end=add(o,a,.34+r()*.22,-.48-r()*.43);
   stem.twig([o,add(o,a,.31,.08),end],[.028,.017,.006],3,.57,[.65,.52,.29]);
  }
  const span=1.44+.59*r()-.45*t*t,tip=-.99+1.93*t+h;
  leaf.spray(9,o,polar(a,span,tip),a,.63+.49*r(),.63+.51*t,.57+.21*r(),.102,.2*(r()-.5));
 }
 for(let j=0;j<5;j++){
  const a=2.4*j;
  leaf.spray(9,crown,polar(a,.42+.24*r(),.82+.31*r()),a,.52,1.27,.13,.091);
 }
 return [leaf.geometry(),stem.geometry()];
}

// A wind-shaped, multi-stemmed broadleaf for the damp banks and creeks.
// Both LODs share all branch tips so the tree's outline remains fixed.
function bankTree(seed,detail){
 const bark=new Shape(),leaf=new Shape(),r=random(seed),fine=random(seed*491);
 const a=r()*2*PI,tilt=.58+1.03*r(),tint=[.69,.72,.58];
 const trunk=t=>polar(a,tilt*t*t,7.26*t).add(polar(a+1.6,.17*sin(t*6),0));
 const knots=detail?[-.17,.015,.086,.17,.24,.43,.56,.69,.84,1]:[-.18,.07,.24,.52,.81,1];
 bark.twig(knots.map(trunk),knots.map(t=>.045+.28*(1-t)**1.62),detail?8:4,.83,tint);
 if(detail)for(let j=0;j<6;j++){
  const u=a+j*2.39;
  bark.twig([trunk(.079),polar(u,.29,.13),polar(u,.69,-.22)],[.11,.105,.026],4,.63,tint);
 }
 for(let i=0;i<9;i++){
  const q=i/8,b=a+2.399*i+.25*r(),start=trunk(.21+.69*q),d=(2.74+.89*r())*(1-.66*q*q);
  const elbow=add(start,b+.21,d*.39,1.13+.57*r());
  const tip=add(elbow,b-.1,d*.61,.86+.81*r());
  const light=.63+.26*r()+.26*q;
  bark.twig([start,elbow,tip],[.121-.073*q,.074-.041*q,.018],detail?5:3,.69,tint);
  for(let j=-1;j<=1;j++){
   const u=b+j*(.91+.54*r()),end=add(tip,u,.69+.47*r(),.3+.73*r());
   const size=2.16+.71*r();
   if(detail)bark.twig([tip,end],[.029,.006],3,.72,tint);
   leaf.crown(4+(i+j+seed)%3,end.x,end.y,end.z,u+.59,size,size*.76,light,(r()-.43)*1.26);
   if(!detail)continue;
   for(let n=0;n<3;n++){
    const w=u+n*2.24+fine()*.51;
    leaf.spray((i+j+n+seed)%4,end,polar(w,.59+.82*fine(),-.39+1.29*fine()),
     w,1.37+.56*fine(),light*(.82+.41*fine()),n===1?.12:0,.084,fine()-.5);
   }
   if(j<0&&i<5){
    const tail=add(elbow,b,.18,-.87-.71*fine());
    bark.twig([elbow,tail],[.011,.004],3,.64,tint);
    leaf.spray(8,elbow,tail.clone().sub(elbow),b,.46,.76,.13,.062);
   }
  }
 }
 return [leaf.geometry(),bark.geometry()];
}
export function valleyTypes(kind){
 const treeFerns=[491,527].map(i=>kind('筆筒樹',treeFern(i),100,[36,68,93],true));
 const canopy=[443,671].map(i=>{
  const t=kind('常綠 · 谷地闊葉樹',[...bankTree(i,true),...bankTree(i,false)],143,[97,144,192],true);
  t.close=.64;
  return t;
 });
 return {treeFerns,canopy};
}

// The road is sampled on each side independently. clearances are resolved
// by the common plant() callback against all roads and building footprints.
export function valleyPlanting(side,p,s,r,plant,t,ground,next,vista,field){
 const {mountains,middle,canopy,sapling,treeFerns,shrubs,ferns,bank,thicket,canes,bamboos,rocks,tufts,reeds,bladesNear,islandPalm}=t;
 const right=side>0,inRange=(a,b)=>s>a&&s<b;
 const d=side*(p.hw+8.7);
 const rise=ground(p.x+d*p.nx,p.z+d*p.nz)-p.y;
 const water=cover(p.x*.042+.43,p.z*.042),pocket=cover(p.x*.113,p.z*.113+.75);
 const dense=s<23188,low=s>28591,street=s>30925;
 const hotSpring=inRange(24746,24937)||inRange(26392,26490)||inRange(28011,28124);
 const path=right&&(inRange(22102,22199)||inRange(22785,22849)||inRange(25199,25298));
 const rockCut=rise>1.63&&s<28538&&!(right&&inRange(27261,27831));
 // The upper slope at a switchback can be only a few metres away from the
 // next leg. Put the layered thickets on the bank rather than on its crest.
 const shade=.46*water+.54*pocket;
 const shoulder=street?4.71:low&&s>29150?3.51:hotSpring?2.46:1.56;
 if(street){
  if(s>31828)return;
  // Preserve the arcade openings. A few palms break up the approach to town.
  if(s>=next.tree){
   const tree=water>.65?islandPalm:pick(canopy,r);
   plant(tree,4.85+1.69*r(),.68+.18*r(),.71+.21*r(),true,null,.16);
   next.tree=s+9.24+8.53*r();
  }
  if(!field&&r()<.37)plant(pick(shrubs,r),shoulder+.58+r(),.81+.36*r(),.39+.32*r());
  return;
 }
 if(field){
  if(r()<.056)plant(sapling,6.5+3.22*r(),.81+.33*r(),.74+.21*r(),true,null,.19);
  if(r()<.62)plant(pick(tufts,r),shoulder+.21+r(),.76+.37*r(),.37+.24*r());
  if(s>29200)return;
  // Paddy rows are limited to the flat plots above Sanhe Bridge.
  if(abs(rise)<1.38)for(let j=0;j<9;j++){
   const gap=5.86+j*1.71+.09*r(),h=.49+.18*water+.054*r();
   plant(tufts[j%2],gap,1.14,h,false,[1.13,1.18,.71],.08,1,.17+.21*r());
  }
  return;
 }
 if(!vista&&!path&&s>=next.tree){
  const dark=.72+.32*water;
  const gap=(hotSpring?5.74:low?4.82:4.13)+2.91*r();
  const tree=low&&water>.69&&r()>.52?islandPalm:r()<(dense?.46:.69)?pick(canopy,r):pick(mountains,r);
  const w=(.93+.61*r())*(low?.82:1.09),h=(.84+.44*r())*(low?.87:dense?1.17:1.05);
  plant(tree,gap,w,h,true,[dark*(.89+.23*pocket),dark,dark*(1.16-.33*water)],.19);
  next.tree=s+(dense?3.24:hotSpring?10.62:low?8.82:5.03)+(dense?3.21:5.19)*r();
 }
 if(!vista&&s>=next.grove){
  const distance=9.43+4.31*r(),bamboo=(rise>.43||right)&&water>.61&&s<28430;
  if(bamboo&&!path&&r()<.37)plant(pick(bamboos,r),5.33+2.21*r(),.68+.43*r(),.71+.36*r(),true,null,.21);
  if(!low||r()<.67)plant(pick(middle,r),distance,1.06+.64*r(),.96+.55*r(),true,null,.22);
  if(!low&&r()<.69)plant(sapling,5.52+2.11*r(),1.06+.83*r(),.93+.49*r(),true,null,.21);
  if(dense&&r()<.67)plant(pick(middle,r),16.21+3.94*r(),1.06+.37*r(),1.17+.6*r(),true,null,.23,1);
  next.grove=s+(dense?2.88:low?7.19:4.19)+r()*3.34;
 }
 if(!low&&!vista&&!path&&!hotSpring){
  if(water>.29&&s>(next.fern||0)){
   const scale=.62+.42*r();
   plant(pick(treeFerns,r),3.17+2.38*r(),scale,scale*(.92+.54*r()),false,null,.145);
   next.fern=s+2.93+8.3*r();
  }
  if(rockCut&&r()<.42&&pocket>.26){
   const w=.78+1.09*r(),l=.67+.31*water;
   plant(pick(rocks,r),3.72+4.12*r(),w,w*(.56+.74*r()),false,[l*.92,l,l*.84],.21);
  }
  if(r()<.47&&pocket>.53)plant(canes,3.02+2.61*r(),.66+.32*r(),.61+.44*r(),false,null,.12);
  if(r()<.64)plant(thicket,4.16+2.13*r(),1.06+.77*r(),.91+.54*r(),false,null,.15);
 }
 if(!low&&!hotSpring&&!path&&r()<.53)plant(bank,shoulder+.39+.86*r(),.71+.56*r(),.84+.43*r(),false,null,.12);
 if(!low&&r()<.71)plant(pick(ferns,r),shoulder+.12+1.11*r(),.63+.61*r(),.69+.64*r());
 if(!vista&&r()<(low?.28:.66)){
  const w=.93+.72*r(),h=w*(path?.51:low?.66:.76+.27*shade);
  plant(pick(shrubs,r),shoulder+.91+1.21*r(),w,h,false,null,.118);
 }
 if(!low&&r()<.64)plant(bladesNear,shoulder+.13+r()*.27,.76+.61*r(),.52+.54*r(),false,[.19,.31,.068],.055,1);
 for(let j=0;j<(vista?4:low?1:2);j++){
  const reed=vista&&r()<.48+.24*water||!dense&&r()<.11;
  const gap=shoulder+.19+j*1.17+.7*r();
  plant(pick(reed?reeds:tufts,r),gap,.71+.61*r(),(vista?.41:.6)+.59*r(),false,null,.077,j>1?1:0);
 }
}
