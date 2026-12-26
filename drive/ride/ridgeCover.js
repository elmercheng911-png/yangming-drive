import {grove,tussock,scrub,cover,random,helmetForest} from './forest-plants.js';
import {ridgeBamboo} from './forest-jingshan.js';
import {scar} from './ridgeData.js';
import {reserve,ventZone} from './ridgeRelief.js';
import {mobile} from '../mobile.js';

function inside(x,z){
 let bare=false;
 for(let i=0,j=scar.length-1;i<scar.length;j=i++){
  const [a,b]=scar[j],[c,d]=scar[i];
  if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))bare=!bare;
 }
 return bare;
}
// Three distance bands of wind-pruned scrub. Break the silhouette of the
// grass slopes without repeating a full mountain forest across the vent.
export function craterCover(group,g,mat,ground,batch){
 const layer=[],r=random(7513701);
 function make(name,shape,n,reach,shade,material=mat.leaf){
  const obj=batch(group,shape,n,name,material,mat.wood,shade?mat.depth:null,shade);
  layer.push({obj,reach,shade});
  return obj;
 }
 const cols=[grove(501,false),grove(200,false)],mounds=[scrub(52),scrub(75)];
 const silver=tussock(81,true),leaf=tussock(74,false),canes=ridgeBamboo(418);
 let initialized=false;
 function setup(){
  initialized=true;
  const count=mobile?1680:6300;
  const bushes=mounds.map((shape,i)=>make('小油坑 · 林緣'+i,shape,count,336,helmetForest,mat.shrub));
  const grass=make('溪谷芒穗',silver,count,274,helmetForest);
  const blade=make('溪谷草甸',leaf,count,215,helmetForest);
  const bamboo=make('竹子湖 · 迎風箭竹',canes,mobile?250:900,206,helmetForest);
  const plant=(x,z,kind,w,h,b=1)=>{
   const y=ground(x,z);
   if(!Number.isFinite(y))return;
   const k=b*(.59+.36*cover(x*.105,z*.105)+.19*r());
   kind.write(x,y-.19,z,w,h,r()*6.28,k*(.91+.26*r()),k,k*(.74+.32*r()));
  };
  // Dense banks on the right at the approach, down to the stone drains.
  const road=g.network.xiaoyou;
  for(let i=26;i<223;i++){
   if(i>121&&i<197)continue;
   const [x,y,z]=road.route[i],[X,,Z]=road.route[i+1],s=Math.hypot(z-Z,x-X);
   for(let k=0;k<(mobile?5:18);k++){
    const right=k%4!==3,side=right?1:-1;
    const d=(road.widths[i]/2+1.06+14*r()**2);
    const along=(r()-.5)*2;
    const a=x+(side*d*(z-Z)+along*(X-x))/s,b=z+(side*d*(X-x)+along*(z-Z))/s;
    if(reserve(a,b)||i>113&&right&&i<161)continue;
    const wide=Math.min(d-3.97,.8+r()*1.28);
    if(!right||d<6.1)plant(a,b,r()<.37?grass:blade,wide,.45+.9*r(),1.17);
    else if(k%6===0&&i<110)plant(a,b,bamboo,wide,.66+.48*r(),.84);
    else plant(a,b,bushes[i%2],wide,(1.27+1.82*r())*(i>110?.62:1),.97);
   }
  }
  // Boulders, stream and bridge clearance remain open. No shrubs in the
  // pedestrian area, nor on the short link across the stream.
  for(let i=0;i<(mobile?3600:14300);i++){
   const x=-3678+r()*218,z=-1889+r()*225;
   if(reserve(x,z)||x> -3622&&x< -3543&&z> -1737&&z< -1719)continue;
   const s=g.network.nearest(x,z,14),arm=g.network.branch(x,z,9);
   if(s&&s.distance<s.half+2.8||arm&&arm.distance<arm.half+2.4)continue;
   const d=cover(x*.038,z*.038),high=cover(x*.07+3,z*.07);
   if(d<.26&&r()<.64)continue;
   const kind=high<.42?(r()<.32?grass:blade):bushes[i%2];
   plant(x,z,kind,1.41+1.55*r(),.83+.46*r()+d*(high<.49?.76:1.84),high<.49?1.07:.95);
  }
  // The high hedge on the south edge of the turnout follows the cut,
  // while the sightline through the loop remains just grass.
  for(let i=0;i<(mobile?460:1450);i++){
   const x=-3620+r()*110,z=-1724.9+r()*19;
   if(x> -3590&&x< -3571&&z< -1723)continue;
   plant(x,z,i%5===0?blade:bushes[i%2],1.46+1.61*r(),1.19+1.53*r(),.99);
  }
  // Clipped shrubs and tufts behind the shelter, keeping both paths clear.
  for(let j=0;j<32;j++)plant(-3556.6+r()*8,-1754+r()*3.6,bushes[j%2],1.17,1.06+r()*.54,.9);
  for(const {obj,shade} of layer)obj.commit(-3570,727,-1772,296,shade);
  const pitch=mobile?7.3:4.18;
  for(let u=0;u<6;u++)for(let v=0;v<5;v++){
   const x0=-3922+u*183,z0=-2310+v*177;
   const n=Math.ceil(183/pitch),cell=make('七星山 · 低矮灌叢',cols[(u+v)%2],n*n,785,false);
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=x0+(i+r())*183/n,z=z0+(j+r())*177/n;
    if(ventZone(x,z)&&inside(x,z)||reserve(x,z)||x< -3510&&x> -3640&&z< -1705&&z> -1852)continue;
    const a=g.network.nearest(x,z,17);
    if(a&&a.distance<a.half+6.9||g.network.branch(x,z,7))continue;
    const d=cover(x*.022+6,z*.023),cluster=cover(x*.053,z*.049);
    const flank=x< -3690||x> -3560&&z> -1724&&x< -3385||z< -1984&&x< -3460;
    const damp=.61*d+.39*cluster;
    if(damp<(flank?.19:.34)+.22*r())continue;
    const y=ground(x,z),tall=flank&&damp>.51;
    if(!Number.isFinite(y)||y>947)continue;
    const w=(.41+.47*r())*(tall?1.26:1);
    const h=(.16+.26*damp+.08*r())*(tall?1.73:1);
    const l=.45+.39*cluster+.27*r();
    cell.write(x,y-.48,z,w,h,6.28*r(),l*(flank?.82:1.09),l*.96,l*.72);
   }
   cell.commit(x0+91,765,z0+88,265,false);
  }
 }
 return (x,z)=>{
  const dist=Math.hypot(x+3570,z+1772);
  if(!initialized&&dist<(mobile?463:894))setup();
  for(const {obj,reach,shade} of layer){
   const shown=obj.leaf.count>0&&dist<reach*(mobile?.71:1);
   obj.leaf.visible=shown;
   if(obj.bark)obj.bark.visible=shown;
   if(shown)obj.leaf.castShadow=shade&&dist<226;
  }
 };
}
