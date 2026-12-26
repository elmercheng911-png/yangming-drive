// Site details placed by road station. Local signs and fittings are hand
// modelled from visual observations, with dimensions estimated in metres.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {branchDistance,branchClear} from './branch-space.js';
const {PI,sin,cos,max,min}=Math,iron=0x424a4a,metal=0x939b99,chalk=0xd4d2c9,glass=0x263639;
export function parked(d,p,yaw,paint){
 if(!branchClear(p,yaw,2.27,2.19,2.19,.81))return;
 const {piece,rod,wall,tile}=d;
 d.face(p,yaw);wall(0,0,.21,4.1);
 const station=paint!==0xf0ab1e&&Math.cos(p.x*12.33+p.z)<-.14;
 if(!d.vehicle(paint===0xf0ab1e?'tTaxi':station?'estate':'sedan',paint))
  piece(0x242420,0,paint===0xf0ab1e?.08:.047,0,2.25,.044,4.56,'orb');
}
function country(d,at,g,s){
 const {tile,piece,rod}=d;
 d.face(new V(),0);
 for(let k of [-1,1]){
  const point=(u,v,dy=0)=>{
   const p=at(s+u).side(k*(7.7+v));
   p.y=g.height(p.x,p.z)+.122+dy;return p;
  };
  const colors=[0x748039,0x768343,0x667337,0x707c3d,0x7a843c];
  for(let i=-12;i<12;i++){
   for(let j=0;j<12;j++){
    const u=i*2.51,v=j*2.44,tone=colors[(i+12+j*2)%5];
    const a=point(u,v),b=point(u+2.51,v),c=point(u+2.51,v+2.44),e=point(u,v+2.44);
    if([a,b,c,e].some(p=>branchDistance(p.x,p.z,true)<.49))continue;
    tile(a,b,c,e,tone);
    if(i%8===0)rod(0x645d36,a,e,.46);
    if(j%6===0)rod(0x635f40,a,b,.35);
    for(let h=0;h<5;h++){
     const m=h/5,p=a.clone().lerp(e,m),q=b.clone().lerp(c,m);
     const A=p.clone().add(new V(.09,.27,.07)),B=q.clone().add(new V(.09,.27,.07));
     tile(p,q,B,A,h%2?0x88954e:0x97a24b);
    }
   }
  }
 }
}
function canopy(d,site,k,width,shade,gate){
 const {piece,rod}=d;
 const p=site.side(k*(site.edge+2.61)),yaw=site.yaw-k*PI/2;
 if(!branchClear(p,yaw,width+.48,gate?3.59:1.09,2.58,.64))return;
 d.face(p,yaw);
 if(gate){
  piece(0x767872,0,1.4,-1.55,width,4.37,3.3);
  piece(glass,0,1.975,.167,width-.2,1.31,.112);
  for(let j=-2;j<=2;j++)piece(0x989992,(width-.31)/5*j,1.97,.22,.061,1.426,.117);
  piece(0xb2b4aa,0,1.302,.19,width,.124,.311);
  for(let i=0;i<9;i++)piece(0x52554e,0,.147+.137*i,.11,width,.02,.11);
  piece(0xb9b9b2,0,3.306,-1.526,width+.42,.379,4.036);
 }else{
  piece(0x61615a,0,1.123,-.235,width,4.171,.831);
  for(let j=0;j<19;j++)piece(0x93968d,0,.21+.141*j,.195,width-.36,.085,.044);
 }
 piece(shade,0,3.139,.747,width+.123,.134,3.477,'box',.167);
 const n=Math.ceil(width/.151);
 for(let i=0;i<n;i++)piece(shade,(i/n-.5)*width,3.223,.741,.054,.061,3.473,'box',.167);
 for(const s of [-1,1]){
  const x=s*(width/2-.091);
  piece(iron,x,1.067,1.975,.102,3.576,.11);
  rod(iron,new V(x,2.3,1.976),new V(x,3.05,.461),.064);
 }
 piece(0x696e6d,0,2.8,2.48,width+.2,.171,.115);
}
// Split an arcade into usable parcels before laying out the repeated bays.
// A skewed side road can enter from the back of a block long before reaching
// the kerb. Test the full shop depth and the front canopy at each station.
function arcade(d,at,g,frontage,s,k,n){
 const unit=6.1,depth=7.85,step=unit/24;
 function parcel(u){
  const t=at(s-unit*.5+u);
  return {t,p:t.side(k*(t.edge+3.551)),yaw:t.yaw-k*PI/2};
 }
 function returnWall(p,yaw,w,side,seed){
  const x=side*w*.5,q=p.clone().add(new V(x,0,-depth*.5).applyAxisAngle(new V(0,1,0),yaw));
  const turn=yaw+side*PI/2;
  if(!branchClear(q,turn,depth,.1,.33,.43))return;
  d.face(q,turn);
  const {piece}=d;
  // A shutter on the return, tile base, drain pipe, light and trim.
  piece(0x736e63,0,.153,.074,depth,.5,.18);
  piece(0x484949,.25,1.61,.058,3.18,3.03,.076);
  piece(0x94908a,.25,1.61,.105,2.96,2.97,.058);
  for(let j=0;j<21;j++)piece(0x676764,.25,.19+.134*j,.136,2.97,.021,.024);
  piece(0x555c5b,.25,3.07,.167,3.27,.23,.27);
  piece(0x878377,3.24,3.33,.12,.114,6.28,.119,'round');
  for(let j=0;j<5;j++)piece(iron,3.24,.73+1.27*j,.12,.162,.049,.162,'round');
  piece(0xbcb8a7,-2.15,2.44,.124,.57,.86,.19);
  for(let j=0;j<5;j++)piece(0x615956,-2.15,2.19+j*.048,.222,.39,.019,.013);
  piece(0xebe0b4,.25,3.38,.135,1.24,.063,.092,'light');
  piece(seed%2?0x73837a:0xa79483,0,3.65,.138,depth,.177,.32);
  for(let j=0;j<2;j++){
   const x=j?1.53:-1.65;
   piece(0x506164,x,5.51,.06,2.1,1.62,.13);
   piece(0xaaa799,x,4.679,.139,2.29,.121,.225);
   for(let b=-1;b<=1;b++)piece(0xa6a79c,x+b*1.04,5.51,.134,.062,1.65,.078);
  }
 }
 let start=0;
 for(let i=0;i<=24*n;i++){
  if(i!==24*n){
   const {p,yaw}=parcel((i+.5)*step);
   if(branchClear(p,yaw,step,depth,2.36,.66))continue;
  }
  const length=(i-start)*step;
  if(length>=4.31){
   const bays=Math.max(1,Math.round(length/unit)),w=length/bays;
   for(let j=0;j<bays;j++){
    const {t,p,yaw}=parcel(start*step+(j+.5)*w);
    if(!branchClear(p,yaw,w+.15,depth,2.36,.45))continue;
    const seed=(s===32120?40:20)+(s+Math.floor(start/24)+j)%18;
    p.y=max(t.p.y-.176,min(t.p.y+.451,g.height(p.x,p.z)));
    frontage(d,p,yaw,w+.001,seed,depth);
    if(!j&&start>0)returnWall(p,yaw,w,k,seed);
    if(j===bays-1&&i<24*n)returnWall(p,yaw,w,-k,seed);
   }
  }
  start=i+1;
 }
}
export function sites(district,at,g,frontage){

 district('雙溪 · 塊石牆',d=>{
  for(let j=0;j<18;j++){
   const site=at(2461+j*2.3),p=site.side(site.edge+2.23);
   if(!branchClear(p,site.yaw,.83,1.43,1.43))continue;
   d.face(p,site.yaw);
   const grade=Math.atan((at(2462.15+j*2.3).p.y-at(2459.85+j*2.3).p.y)/2.3);
   const course=(tone,x,y,z,w,h,l)=>d.piece(tone,x,y-z*Math.sin(grade),z,w,h,l,'box',grade);
   course(0x686357,0,.613,0,.61,2.95,2.428);
   course(0x8e897a,0,2.121,0,.779,.188,2.405);
   course(0x585348,-.345,2.029,0,.094,.036,2.397);
   course(0x77746c,0,.064,0,.786,.112,2.398);
   for(let b=0;b<5;b++){
    let last=-1.15;
    const count=b%2===1?5:4;
    for(let n=0;n<count;n++){
     const edge=n===count-1?1.15:-1.15+(n+(b%2?.5:1))*.575+.076*Math.sin(11*b+7*n+23*j);
     const z=(last+edge)*.5,y=.244+b*.404,span=edge-last;
     const c=[0x787267,0x969083,0x827d72,0x787768,0x958b7c,0x837b6b,0x978d7d][(13*j+7*b*j+11*b+17*n)%7];
     const x=-.313-.007*Math.cos(11.37*n+9.22*b+j*.67);
     course(c,x,y,z,.101,.392,span-.017);
     course(c,x-.041,y,z,.042,.368,span-.039);
     last=edge;
    }
   }
   for(const k of [-1,1])course(0x9e9689,0,2.219,k*.575,.795,.048,1.133);
  }
 });
 district('仰德大道 · 不鏽鋼護欄',d=>{
  for(let k of [-1,1])for(let j=0;j<26;j++){
   const t=at(6384+j*2.26),p=t.side(k*(t.edge+1.12));
   if(!branchClear(p,t.yaw,2.27,1.15,1.15))continue;
   d.face(p,t.yaw);
   d.piece(0x898a82,0,-.197,0,2.27,.62,2.29,'slab');
   if(j>=9&&j<=14&&k===-1)continue;
   for(let a of [-.723,.723])d.piece(metal,-k*.836,.489,a,.071,.97,.071,'round');
   for(let y of [.49,.96])d.piece(metal,-k*.836,y,0,.071,.071,1.495);
  }
  for(let j=0;j<4;j++)canopy(d,at(6401+j*6.2),1,6.16,j%2?0x395e5c:0x85483a,false);
 });
 district('菁山 · 門房',d=>{
  canopy(d,at(9400),-1,5.04,0x525a58,true);
  for(let i=0;i<23;i++){
   const t=at(9404+i*.27),root=t.side(-7.1-.78*sin(i*2.5));
   if(branchDistance(root.x,root.z,true)<2.21)continue;
   d.face(root,t.yaw);
   const a=1.23*sin(i*3.7),b=cos(i*1.36),h=6+1.5*cos(i*.7);
   const pt=t=>new V(a*t*t,h*t,b*t*t);
   for(let j=0;j<9;j++){
    const p=pt(j/9),q=pt((j+1)/9);
    d.rod(j%2?0x647740:0x606c3e,p,q,.071);
    if(j<3)continue;
    const dir=2.4*i+4.09*j;
    const limb=q.clone().add(new V(.91*cos(dir),.4,.91*sin(dir)));
    d.rod(0x596030,q,limb,.023,'rib');
    for(let m=0;m<7;m++){
     const u=dir+(m%2?1.31:-.65),v=q.clone().lerp(limb,m/7);
     const w=v.clone().add(new V(.07*cos(u),.069,.07*sin(u)));
     const end=v.clone().add(new V(.44*cos(u),-.19,.44*sin(u)));
     d.tile(v,w,end,w.clone().add(new V(.16*cos(u),-.052,.16*sin(u))),m%2?0x46662b:0x697e31);
    }
   }
  }
 });
 for(let s of [30150,31781])district('金山 · 畦田',d=>country(d,at,g,s));
 const paints=[0x5c6467,0xe1ded3,0x353937,0x80898d,0x505c65,0x884544,0xc2c5c6];
 for(let s of [8930,31400,32151])district('停車區 '+s,d=>{
  const parking=s===32151;
  if(parking){
   const t=at(s);d.face(t.side(-t.edge-11.91),t.yaw);
   // Trim the southern end to the Zhonghua Road entrance, bay by bay.
   for(let j=-6;j<=6;j++){
    const p=t.side(-t.edge-11.91,j*2.82);
    if(!branchClear(p,t.yaw,23.521,1.41,1.41,.26))continue;
    d.piece(0x525652,0,-.386,j*2.82,23.521,.878,2.82);
    for(let x of [-7.9,7.9])d.piece(chalk,x,.061,j*2.82,5.497,.018,.112);
   }
   d.piece(iron,10,1.91,11,.101,4.36,.11,'round');
   d.plaque(10,3.56,11,1.41,1.74,'P','#15578b','#f7f6ed','PARKING');
  }
  for(let i=0;i<(parking?11:4);i++){
   if(parking&&i%4===2)continue;
   const t=at(s+(i-(parking?5:1))*(parking?2.82:5.61));
   const p=t.side(parking?-t.edge-(i%3?4.11:19.83):t.edge+1.31);
   p.y+=parking?.04:0;
   parked(d,p,t.yaw+(parking?PI/2:0),paints[(i+s)%paints.length]);
  }
 });
 district('金山區公所 · 粉磚騎樓',d=>{
  const {piece}=d;
  for(let j=0;j<5;j++){
   const a=at(32487+j*4.2),p=a.side(a.edge+2.45);
   if(!branchClear(p,a.yaw,3.6,2.15,2.15))continue;
   d.face(p,a.yaw);
   piece(0xc09b88,0,1.573,0,.452,4.11,.491);
   for(let h=0;h<18;h++)piece(0x866e63,0,.187+h*.191,0,.461,.017,.5);
   piece(0xb29282,.51,3.713,0,3.41,.285,4.277);
   piece(0xcaab9b,-1.133,4.033,0,.15,.771,4.276);
  }
 });
 // Fill gaps in mapped coverage. Preserve the side-lane openings.
 for(const [s,k,n] of [[31376,-1,9],[31866,-1,9],[31936,1,10],[32047,-1,9],[32120,1,12],[32205,-1,9],[32279,1,10],[32347,-1,9],[32405,1,7]]){
  district('金山 · 中正路 '+s,d=>arcade(d,at,g,frontage,s,k,n));
 }
}
