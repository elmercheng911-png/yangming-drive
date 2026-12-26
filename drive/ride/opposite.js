// South frontage of Zhishan Rd Sec. 2. The entrance to lane 256, the
// cultural centre, the apartment wings and the coach entrance are keyed
// to OSM positions. Finishes, landscaping and openings are visual estimates.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {branchDistance} from './branch-space.js';
import {parked} from './urbanSites.js';

const {PI,cos,sin}=Math;
const ink=0x28282a,stone=0xb7ada0,bronze=0x685d55,iron=0x424344;
const dark=0x24323b,white=0xe9e6db,cement=0xaaa59a;
const side=PI/2;
const start=g=>g.stationBase??g.stations[0];
function front(d,t,distance,h=0){
 const p=t.side(-distance);
 p.y+=h;
 d.face(p,t.yaw+side);
}
function foundation(d,w,h,l,wall){
 d.piece(wall,0,h*.5-1,-l/2,w,h+2,l);
 d.piece(0x666465,0,-.33,-l/2,w+.16,1,l+.16);
 d.piece(wall,0,h+.16,-l/2,w+.45,.32,l+.45);
}
function blooms(d,x,y,z,n){
 for(let j=0;j<n;j++){
  const p=x+j*.57,b=y+.12*cos(j*2.22);
  d.piece(j%3?0x345328:0x475f2e,p,b,z,.89,.66,.84,'orb');
  for(let i=0;i<3;i++){
   const a=j*6.7+i*2.22;
   d.piece([0xcd2861,0xe65b86,0xf0adbb][i],p+.26*cos(a),b+.27+.17*sin(a),z+.16+.17*i,.22,.21,.24,'orb');
  }
 }
}
function villa(d,site){
 const {piece}=d;
 front(d,site,18.3,.8);
 foundation(d,28,12.6,16,0xd6cfc0);
 // Round corner stairwell alongside the lane, with continuous projecting balconies.
 for(let k=0;k<12;k++){
  const a=k*PI/12;
  piece(0xb7ab9b,12.15,6,-1.21,4.86,14.21,.7,'box',0,a);
 }
 for(let j=0;j<4;j++){
  const y=1.74+j*3.05;
  piece(0x38403e,-1.61,y,.058,22.27,2.01,.18);
  for(let k=-8;k<=6;k++)piece(0x928470,k*1.44,y,.17,.092,2,.098);
  piece(0xc0b6a6,-1.61,y-1.07,1.32,23.18,.33,2.87);
  piece(0xa69e8e,-1.61,y-.64,2.54,23.19,.79,.4);
  piece(iron,-1.61,y-.13,2.81,23.22,.081,.09);
  if(j>0)blooms(d,-9+j*2,y-.11,2.98,9);
  piece(dark,12.36,y,1.209,.74,1.11,.11);
 }
 piece(0xd7d1c5,-1.61,12.24,1.21,23.7,.356,3.2);
 piece(stone,.34,.52,4.51,31.5,1.59,.29);
 piece(stone,15.99,.52,-3.17,.25,1.59,15.66);
 for(let j=-43;j<45;j++)piece(ink,j*.35,1.878,4.51,.034,1.32,.04);
 for(let y of [1.48,2.29])piece(ink,0,y,4.5,31,.054,.063);
}
function culture(d,site){
 const {piece,plaque}=d;
 front(d,site,19.2,1.13);
 const sand=0xc7ad81;
 foundation(d,44,17.2,26,sand);
 piece(0x3c3635,0,17.58,-12.58,45.6,.34,27.72);
 piece(0x302f30,0,2.25,-12.94,44.3,5.12,26.56);
 piece(0x434746,0,5.26,-12.79,44.52,.29,26.95);
 // The long strip of clerestory glazing wraps around the lane elevation.
 for(let i=0;i<34;i++){
  piece(i%3?0x526465:0x657575,i*1.29-21.29,4.37,.433,1.21,1.43,.096,'pane');
  if(i<20)piece(0x465557,-22.181,4.37,-.58-i*1.3,.114,1.43,1.18);
 }
 for(let j=0;j<3;j++){
  for(let k=0;k<5;k++){
   piece(dark,-22.026,7.14+j*3.52,-2.7-k*4.54,.11,1.34,1.81);
   piece(0x919991,-22.096,7.14+j*3.52,-2.7-k*4.54,.068,1.31,.081);
  }
 }
 for(let x of [-18.71,-2.1,6.4,15.1])piece(0x859797,x,11.51,.074,.92,9.63,.13);
 piece(0x333438,-10.3,11.36,.156,11.51,12.02,.342);
 for(let k=0;k<8;k++)for(let j=0;j<4;j++){
  piece((k+j)%4?0x718b94:0x829aaa,-15.28+1.423*k,6.94+2.929*j,.355,1.337,2.852,.066,'pane');
 }
 piece(dark,-10.3,1.73,.453,8.25,3.58,.13);
 for(let k=-3;k<=3;k++)piece(0x8d7b61,-10.3+1.213*k,1.76,.542,.051,3.54,.089);
 for(let x of [-19.6,-16.4,-4.45,-1.52,3.68,8.78,13.88,19.04])
  piece(0xb4b5a9,x,2.08,.372,.59,2.94,.127);
 for(let k=0;k<4;k++)piece(cement,-10.3,.097+k*.143,3.75-k*.416,11.27,.2+k*.283,.441);
 piece(0x323d3d,-10.3,3.46,1.89,10.36,.161,3.06);
 plaque(-10.3,3.927,1.12,7.77,.754,'台灣創價學會至善文化會館','#ac8741','#fff5d6');
 piece(0x878179,8.49,.275,3.85,20.6,.66,1.579);
 blooms(d,-1.05,.894,4.02,34);
}
// Surveyed street corners, clockwise from the approach end of each frontage.
// Local X,Z coordinates in metres from 製作資料/ride/frontage.py. These are
// plotted from the actual vertices, not the extremes of the station ranges.
// OSM 587073514, 275949147 and 275949342. The last block is only 4.17 m deep.
const plans=[
 {s:514.25,xy:[[-3014.57,6656.66],[-3028.88,6666.37],[-2995.54,6715.42],[-2981.37,6705.06]]},
 {s:598.35,xy:[[-3086.22,6704.60],[-3096.36,6712.81],[-3060.25,6758.91],[-3051.07,6752.04]]},
 {s:558.61,xy:[[-3030.94,6673.63],[-3079.64,6709.59],[-3077.14,6712.92],[-3028.45,6676.98]]}
];
function streetWall(d,a,b){
 d.face(a.clone().lerp(b,.5),Math.atan2(a.z-b.z,b.x-a.x));
 return a.distanceTo(b);
}
function glassBay(d,x,y,w,salt){
 const {piece}=d;
 const shade=[0x46555e,0x72848a,0x304048,0x565859,0x5f6668][salt%5];
 piece(0x303437,x,y,-.225,w+.18,1.815,.148);
 piece(shade,x,y,-.138,w,1.645,.056,'pane');
 piece(0xb6b2a9,x,y,-.096,.055,1.66,.068);
 piece(0x9c9589,x,y+.471,-.086,w,.048,.06);
 piece(0x978f85,x,y-.882,-.125,w+.19,.119,.337);
 if(salt%9===3)piece(0xffdc96,x,y+.62,-.107,w*.934,.242,.032,'light');
}
function apartments(d,plan,k){
 const {piece}=d;
 const base=4.59,pitch=3.03,h=base+14*pitch,granite=0x8a7f79,panel=0x675c59;
 const [A,B,C,D]=plan;
 const w=streetWall(d,A,B),step=w/3;
 // The western footway almost touches the first tower. Its entrance and
 // columns are set back under the upper floors, behind the kerb line.
 const recess=k===0?2.31:1.62;
 piece(panel,0,base*.5-.55,-recess-.337,w,base+1.1,.674);
 piece(0x625953,0,base-.106,-recess*.5-.22,w+.08,.286,recess+.52);
 piece(0xafa28e,0,base-.184,-.092,w+.13,.13,.25);
 piece(0x3c3734,0,base-.273,-.074,w+.11,.046,.17);
 for(let i=0;i<6;i++)piece(0x463f3b,0,.24+i*.703,-recess+.007,w,.018,.021);
 for(let i=-6;i<=6;i++)piece(0x534943,i*w/13,2.19,-recess+.011,.016,4.32,.02);
 for(let i=-1;i<=1;i++){
  const x=i*step;
  piece(0x342e2d,x,1.893,-recess+.061,step*.641,3.748,.118);
  piece(0x465154,x,1.757,-recess+.156,step*.579,3.41,.097,'pane');
  piece(bronze,x,1.76,-recess+.231,.072,3.49,.091);
  piece(bronze,x,2.957,-recess+.23,step*.614,.082,.091);
  for(const sign of [-1,1]){
   const p=x+sign*step*.377;
   piece(0x897c72,p,1.994,-recess+.218,.41,4.586,.447);
   piece(0xb1ab98,p,3.18,-recess+.463,.16,.487,.094);
   piece(0xc5ae81,x+sign*.133,1.346,-recess+.288,.042,.754,.058);
  }
 }
 // Four independent walls follow the taper in the second tower. The slab
 // edge sits behind the stone spandrel, with glazing inset from the jambs.
 piece(granite,0,(base+h)*.5,-.738,w,h-base,.831,'ceramic');
 for(const i of [-1,0,1])piece(0x7c706c,i*step,(base+h)*.5,-.327,step*.768,h-base,.146);
 for(let j=0;j<14;j++){
  const y=base+(j+.5)*pitch;
  for(let i=-1;i<=1;i++){
   const x=i*step;
   glassBay(d,x,y,step*(i===0&&j%4===0?.367:.589),17+i+7*j+k);
   piece(panel,x,y-1.216,-.213,step*.768,.584,.214,'ceramic');
   if(j%3===1){
    piece(0x746766,x,y-.825,-.041,step*.761,.175,.373);
    piece(0x383739,x,y-.295,.091,step*.737,.061,.044);
    for(let u of [-1,0,1])piece(0x383739,x+u*step*.352,y-.512,.09,.033,.54,.053);
   }
  }
  piece(0x615956,0,y-1.477,-.282,w,.044,.132);
  if(j%5===0)piece(0xb3a693,0,y-1.4,-.155,w+.08,.151,.532);
 }
 for(let i=0;i<4;i++){
  const x=(i-1.5)*(w-.33)/3;
  piece(0x6c605b,x,(base+h)*.5,-.205,.314,h-base,.462);
  piece(0x988878,x-.09,(base+h)*.5,.026,.066,h-base,.039);
 }
 piece(granite,0,h+1.293,-13,w*.59,2.83,14);
 piece(0x605854,0,h+2.828,-13,w*.63,.34,14.8);
 piece(0x514a49,0,h-.064,-.316,w+.16,.379,.942);
 for(const [a,b,dir] of [[B,C,1],[D,A,-1]]){
  const depth=streetWall(d,a,b),bay=depth/9;
  piece(granite,0,(base+h)*.5,-.397,depth,h-base,.722,'ceramic');
  piece(0x514a49,0,h-.064,-.235,depth,.379,.713);
  piece(panel,dir*recess*.5,base*.5-.47,-.323,depth-recess,base+.94,.647);
  for(let i=0;i<9;i++){
   const x=(i-4)*bay;
   if(i!==4-dir*4){
    piece(0x353537,x,2.49,.038,3.827,1.22,.103);
    for(let n=0;n<8;n++)piece(0x605c5c,x,1.96+n*.152,.094,3.81,.047,.065);
   }
   piece(0x746963,x-bay*.473,(base+h)*.5,.013,.131,h-base,.16);
   for(let j=0;j<14;j++){
    const y=base+(j+.5)*pitch;
    piece((i+j)%5?0x414e53:0x707c7f,x,y,.022,3.921,1.635,.14,'pane');
    piece(panel,x,y-1.16,.043,4.079,.637,.17);
    piece(0x938a7e,x,y,.127,.068,1.654,.063);
    if((j+3*i+k)%6===1){
     piece(0xbcb8a9,x+2.529,y-.582,.203,.831,.557,.4);
     piece(0x5f6562,x+2.422,y-.582,.415,.421,.417,.047);
    }
   }
  }
 }
 const rear=streetWall(d,C,D);
 piece(granite,0,h*.5-.52,-.353,rear,h+1.04,.737,'ceramic');
 d.face(new V(),0);
 const top=p=>p.clone().add(new V(0,h,0));
 d.tile(top(A),top(B),top(C),top(D),0x645f5c);
}
function podium(d,plan){
 const {piece}=d;
 const [A,B,C,D]=plan;
 const w=streetWall(d,A,B),depth=(B.distanceTo(C)+A.distanceTo(D))*.5;
 const step=w/26;
 foundation(d,w,5.1,depth,0x6e635b);
 piece(0x343432,0,2.05,.074,w-.29,4.29,.287);
 for(let i=-13;i<13;i++){
  const x=(i+.5)*step;
  piece(i%3?0x424d4e:0x586361,x,2.03,.238,step-.229,3.726,.058,'pane');
  piece(0x4d433c,x,3.254,.29,step-.12,.088,.087);
  piece(0x504a44,x,1.735,.289,.067,2.987,.086);
  piece(0x887f73,x,.332,.329,step-.09,.463,.135);
 }
 for(let i=-13;i<=13;i++)piece(0x81766c,i*step,2.23,.322,.17,4.59,.299);
 piece(0x9e9180,0,4.719,.167,w+.22,.77,.593,'ceramic');
 piece(0x4f4338,0,4.263,.361,w+.21,.137,.268);
 piece(0xae9d89,0,5.086,.317,w+.38,.125,.494);
 piece(bronze,0,4.459,1.915,14.88,.456,4.1);
 piece(0xada08b,0,4.104,3.533,14.85,.248,.664);
 for(let i=-5;i<=5;i++)piece(0x776959,i*1.197,4.157,1.96,.088,.188,3.114);
 for(let k of [-1,1]){
  piece(0x57504d,k*6.69,1.922,3.24,.677,4.3,.7);
  // The arcade runs at an angle to the pavement. Pull back the nearer
  // planter so its low wall is behind the pedestrian strip at both ends.
  const z=k<0?2.63:4.41;
  piece(0x8b8074,k*19,.19,z,20.64,1.65,1.44);
  piece(0x3e532f,k*19,1.253,z,20.54,.743,1.386);
  for(let j=0;j<10;j++)piece(0x4a633b,k*(10+2*j),1.66,z+.04,2.23,.54,1.48,'orb');
 }
}

function coach(d,t,offset,paint){
 const {piece,rod}=d;
 front(d,t,offset,.103);
 d.vehicle('coach3',paint,true);
}
function apron(d,site,a,b,x,z,y,h,color){
 d.face(new V(),0);
 const vertex=(s,k,u)=>{
  const p=site(s).side(-k);p.y+=u;return p;
 };
 for(let s=a;s<b;s+=3){
  const j=Math.min(s+3,b);
  d.tile(vertex(s,x,y),vertex(j,x,y),vertex(j,z,h),vertex(s,z,h),color);
 }
}
function parking(d,site){
 const {piece,plaque}=d;
 apron(d,site,234,338,18,69,.084,.084,0x62605e);
 // Leave the access road open, with a ticket dispenser and raised barrier.
 front(d,site(234.6),22.31,.087);
 piece(0x2c4859,0,.9,0,1.34,1.81,1.68);
 piece(0x40718a,0,1.374,0,1.35,.84,1.71);
 piece(0xffffff,0,1.386,.876,.624,.484,.054);
 piece(ink,0,1.438,.924,.482,.203,.059);
 piece(0xebb239,-.544,2.17,0,.14,4.15,.14);
 for(let j=0;j<5;j++)piece(0xcb3a29,-.544,2.14+j*.44,0,.15,.166,.15);
 for(let i=0;i<8;i++){
  const x=-.889+i*1.189;
  piece(ink,x,.046,2.81,.42,.094,.42);
  for(let j=0;j<5;j++)piece(j===3?white:0xdd571a,x,.158+.13*j,2.81,.29-j*.048,.143,.29-j*.048,'round');
 }
 front(d,site(237.4),19.61,.089);
 for(let k of [-1,1])piece(iron,k*.857,1.58,0,.094,3.33,.094,'round');
 plaque(0,2.773,.092,2.124,.94,'P 停車場','#155385','#ffffff');
 // Each parking row sits on a ruled strip following the road grade.
 const paints=[0xebebe7,0x30393a,0xd3d2c8,0x435566,0x777975,0xb2b3b2,0x783331];
 for(let i=0;i<35;i++){
  const t=site(239+i*2.75);
  for(let x of [26,38]){
   if(x===38&&i<8)continue; // the lane sweeps diagonally across this corner
   front(d,t,x,.097);piece(cement,0,0,0,.086,.018,5.64);
   if(i<34&&(i*5+x)%11<5){
    const spot=site(240.375+i*2.75),p=spot.side(-x);
    p.y+=.094;parked(d,p,spot.yaw+side+(i%2?PI:0),paints[(i+2*x)%paints.length]);
   }
  }
 }
 for(let j=0;j<15;j++){
  const t=site(240+j*5.96);
  front(d,t,55,.103);piece(cement,0,0,0,.104,.02,13.2);
  if(j%4!==1)coach(d,site(243+j*5.96),55,[0x235393,0x4a9fba,0x6ea9bf,0x317aba,0xebedea][j%5]);
 }
 for(let j=0;j<25;j++){
  front(d,site(241+j*3.87),18.55,.097);
  piece(0x676b65,0,.394,0,3.91,.824,.178);
  piece(0x868a84,0,.872,0,3.937,.126,.238);
  piece(0x979690,0,.826,0,.095,1.674,.089);
  piece(0x999891,0,1.55,0,3.939,.065,.074);
 }
}

export function opposite(d,at,g){
 const site=s=>at(start(g)+s);
 apron(d,site,12,44,13,19,.133,1.19,cement);
 apron(d,site,55,103,13,21,.144,1.48,cement);
 apron(d,site,112,214,17.94,29.4,.218,1.04,0x99948c);
 villa(d,site(28));culture(d,site(78));
 // Plans use absolute route stationing. site() uses distances from the
 // start of the data (392.19 m), not the palace gate (501.92 m).
 const blocks=plans.map(({s,xy},i)=>{
  const y=site(s-start(g)).p.y+[.42,.58,.81][i];
  return xy.map(([x,z])=>new V(x,y,z));
 });
 apartments(d,blocks[0],0);apartments(d,blocks[1],1);
 podium(d,blocks[2]);
 parking(d,site);
}

export function oppositeTrees(at,g,plant){
 const tree=(s,x,h,conifer=false)=>{
  const site=at(s+start(g)),p=site.side(-x);
  if(branchDistance(p.x,p.z,true)<2.9)return;
  p.y+=.08;
  plant(conifer?0:1,site,p,h*(1.09+.12*sin(s)),h,s*.782);
  if(!conifer){p.y+=2.05*h;plant(4,site,p,.84,5.1*h)}
 };
 for(let s of [16,39,59,81,94,110,135,147,156,172,188,196])tree(s,s<100?13.67:18.875,1.17+.23*cos(s));
 for(let s=244;s<337;s+=11.73){
  tree(s,19.53,1.41+.38*cos(s),s<258);
  tree(s+1.8,66.27,2.07+.23*sin(s));
 }
}
