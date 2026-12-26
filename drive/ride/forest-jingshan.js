// Wind-pruned bamboo in the upper cuts and the transition to the
// Lengshuikeng grassland. Leaves and culms use the forest atlas.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {Shape,random} from './forest-plants.js';
const {sin,cos,floor}=Math;
const polar=(a,d,h)=>new V(d*sin(a),h,d*cos(a));
export function ridgeBamboo(seed){
 const leaf=new Shape(),wood=new Shape(),r=random(seed);
 for(let i=0;i<8;i++){
  const a=2.399*i+r()*.36,h=1.06+r()*.96,span=.29+.58*r();
  const stem=t=>polar(a,.23+span*t*t,t*h).add(new V(.22*t*t,0,0));
  wood.twig([stem(-.34),stem(.46),stem(.96)],[.022,.015,.007],3,.81,[.59,.87,.36]);
  for(let j=0;j<5;j++){
   const b=a+j*2.403,o=stem(.31+j*.133),w=.62+.45*r();
   leaf.spray(7,o,polar(b,.31+.48*r(),.17+.47*r()),b,w,
    .76+.39*r()+.07*j,j===4?.123:0,.094,.52*(r()-.5));
  }
 }
 return [leaf.geometry(.45),wood.geometry(.45)];
}

export function jingshanPlanting(side,p,s,r,plant,t,ground,cover,next,vista){
 const {mountains,middle,ferns,reeds,tufts,bladesNear,bamboos,bank,thicket,sapling,shrubs,canes,islandPalm}=t;
 const right=side>0,visitor=s>13643,high=s>12475;
 const urban=s<9407,hamlet=s>10536&&s<10741,meadow=!right&&s>11887&&s<12037;
 const bamboo=right&&s>11816&&s<12094||right&&s>11276&&s<11413||!right&&s>9386&&s<9477;
 const verge=right&&s>11838&&s<12181?2.98:urban?4.67:s<10099?2.31:1.64;
 const d=side*(p.hw+5.63);
 const bankRise=ground(p.x+d*p.nx,p.z+d*p.nz)-p.y;
 const cell=cover(p.x*.0371,p.z*.0371),shade=cover(p.x*.092+1.9,p.z*.092);
 const windy=high&&cell<.42,open=vista||visitor||windy||hamlet&&right;
 const tall=right&&s>11271&&s<11434||!right&&s>12064&&s<12176||s>10138&&s<10462;
 if(s>=next.tree){
  if(!open&&!urban){
   const tree=mountains[tall?floor(2*r()):r()<.63?2:floor(2*r())];
   const w=tall?1.36+.33*r():.91+.42*r();
   const h=(.81+.37*r()+.14*shade)*(high?.78:tall?1.25:1.05);
   const light=.73+.39*r();
   plant(tree,(tall?5.94:4.53)+2.18*r(),w,h,true,[light*.94,light,light*(.82+.28*r())],.156);
  }else if(!vista&&!visitor&&r()>.58)plant(sapling,6.21+2.25*r(),.98,.88,true);
  next.tree=s+(tall?4.89:high?7.85:5.78)+4.53*r();
 }
 if(!open&&s>=next.grove){
  if(!urban||r()<.35)plant(middle[floor(3*r())],10.1+4.66*r(),1.06+.52*r(),.86+.57*r(),true,null,.17);
  if(!urban&&!hamlet&&r()<.79)plant(sapling,6.09+3.86*r(),.89+.71*r(),.69+.62*r(),true,null,.19);
  next.grove=s+3.81+3.08*r();
 }
 const palmStation=right?(s<10259?10247.5:10269.6):10276.8;
 if(s>=palmStation&&s<palmStation+1.05&&s>(next.palm||0)){
  plant(islandPalm,5.83+.46*r(),.82+.15*r(),1.09+.27*r(),true,null,.16);
  next.palm=s+2;
 }
 // The uphill lane forks twice at 菁山路 72 巷. Staggered rows run
 // across the grass wedges, with the branch index carving out each road.
 // Keep the low planting near the blind corner and the convex mirror.
 const fork=right&&s>9164&&s<9234;
 const palms=right&&s>10249&&s<10281;
 if(fork||palms){
  const extent=fork?23:14;
  for(let j=0;j<extent;j++){
   const gap=1.97+j+.86*r();
   const broad=gap>7.1&&r()<.22;
   const patch=cover((s-9180)*.22,gap*.24);
   const low=!broad&&patch<.46;
   const type=broad?(r()<.42?thicket:shrubs[floor(3*r())]):
     low?tufts[floor(2*r())]:r()<.37?bank:ferns[floor(2*r())];
   if(r()<(low?.35:.13))continue;
   const w=.84+.59*r(),h=(.72+.64*r())*(gap<5.4?.57:1)*(palms?.79:1);
   const shade=.73+.53*patch;
   plant(type,gap,w,h,false,[shade*.93,shade,shade*.75],broad?.14:.069);
  }
  if(fork&&r()<.33)plant(sapling,10.4+r()*9,.77+.67*r(),.86+.43*r(),true,null,.157);
 }
 // The village edge has walls and parked vehicles, with planted pockets
 // around the dwellings. Exclusions are keyed to driveways and facades.
 if(urban){
  if(right&&s>9147&&s<9240)plant(thicket,2.03+r()*.43,.72+.39*r(),1.22+.8*shade,false,[.62,.87,.54],.143);
  return;
 }
 if(bamboo&&r()>.72)plant(bamboos[floor(r()*2)],4.7+1.78*r(),.76+.39*r(),.67+.34*r(),true,null,.146);
 if(!right&&s>11267&&s<11407){
  plant(thicket,2.96+r()*.32,.87+.17*r(),1.28+.22*r(),false,[.68,.81,.59],.163);
 }
 if(!open&&(bankRise>.33||cell>.52)){
  if(r()<.52)plant(bank,verge+.49+r()*.92,.72+.63*r(),.88+.56*r(),false,null,.132);
  if(r()<.67)plant(ferns[floor(r()*2)],verge+.29+.94*r(),.67+.54*r(),.81+.56*r());
 }
 if(!open&&r()<.68)plant(shrubs[floor(3*r())],verge+1.17+2.2*r(),1.09+.71*r(),.93+.48*r());
 if(!open&&r()<.43)plant(thicket,verge+3.67+3.73*r(),1.18+.66*r(),1.04+.58*r(),false,null,.184,1);
 if(s>11390&&!visitor&&!meadow&&cell>.53&&r()<.57){
  plant(canes,verge+.74+1.31*r(),.53+.47*r(),.57+.33*r(),false,[.92,1,.79],.118);
 }
 // Successive groups share hue and exposure. Keep the long sightlines
 // across the meadow and the silvergrass at the high hairpins.
 const rows=visitor||vista?7:high?4:2;
 for(let j=0;j<rows;j++){
  const gap=verge+.19+j*1.24+.74*r();
  const reed=!meadow&&r()<(vista?.82:high?.48:.049);
  const w=.72+.87*r(),h=w*(.56+.59*r())*(visitor?.57:meadow?.52:1);
  const tint=reed?[1.06+.41*cell,.98+.22*shade,.72+.21*cell]:null;
  plant((reed?reeds:tufts)[floor(2*r())],gap,w,h,false,tint,.073,j>2?1:0);
 }
 if(visitor&&r()<.23)plant(thicket,3.49+r()*3.53,.67+.28*r(),.37+.24*r(),false,null,.131);
 if(r()<.73)plant(bladesNear,verge+.15+r()*.4,.79+.46*r(),.48+.59*r(),false,[.21,.36,.072],.058,1);
}
