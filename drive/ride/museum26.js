// Local dimensions in metres. Axis and steps from OSM 607087716, 607087720–5,
// 398094808, 203799171. Elevations are fitted to the existing 20 m DTM.
// Original roads and physics coordinates stay in the Zhishan local frame.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {paifang,guardianPair} from './paifang26.js';
const yaw=.426719798,C=Math.cos(yaw),S=Math.sin(yaw);
const axis=(x,y,z)=>new V(-3090.283705+C*x+S*z,y,6574.792949-S*x+C*z);
const ivory=0xdcdcd4,edge=0xd2cfc3,slate=0x918f87;
export function court(d,g,hall,rail){
 const {piece,rod,tile}=d;
 const origin=()=>d.face(axis(0,0,0),yaw);
 origin();
 function deck(w,z0,z1,y,tone=0xbeb8ad,x=0){
  const depth=z1-z0;
  piece(0x888277,x,y-3.2,(z0+z1)/2,w,6.32,depth,'masonry');
  piece(tone,x,y-.08,(z0+z1)/2,w,.16,depth,'slab');
 }
 function flight(n,wide,topY,bottomY,topZ,bottomZ,guard=true){
  const t=(bottomZ-topZ)/n;
  for(let i=0;i<n;i++){
   const y=topY+(bottomY-topY)*i/n,z=topZ+t*(i+.5);
   piece(0x777771,0,y-2.04,z,wide,4.04,t+.013);
   piece(i%3===0?0x9f9e97:0xaba79e,0,y-.021,z,wide,.042,t+.016);
   piece(0xb8b5ab,0,y-.016,z+t*.5,wide,.025,.023);
  }
  if(guard)for(const side of [-1,1]){
   rail(d,side*(wide/2+.02),topY+.04,topZ,bottomZ-topZ,Math.ceil(n/3),topY-bottomY,true);
   rod(0xbcbab2,new V(side*wide*.497,topY-.14,topZ),new V(side*wide*.497,bottomY-.13,bottomZ),.4,'box');
  }
 }
 // Main approach, first court and stair landing. The main gate is 19.3 m behind the top step.
 deck(22.8,36.77,43.66,17.8,0xa6a098);
 flight(38,10.8,23.11,18.07,19.26,36.78);
 deck(48.24,-17.58,19.28,23.11);
 // Flush beds leave the central processional route and gate piers clear.
 for(const side of [-1,1])for(const z of [11.7,3.6,-4.45]){
  const x=side*10.56-.36;
  piece(0x9b998d,x,23.137,z,2.5,.104,2.48);
  piece(0x525d34,x,23.181,z,2.21,.036,2.19);
 }
 for(const side of [-1,1]){
  const l=side<0?-24.05:5.55;
  rail(d,l,23.11,19.28,18.5,9);
  rail(d,24.03*side,23.11,-17.5,36.7,17,0,true);
  rail(d,side===1?5.62:-24.03,18.065,37.01,18.41,9);
  for(let i=0;i<14;i++){
   const y=23.08-i*.347,z=19.95+i*1.25;
   piece(0x838077,side*14.93,y-3.06,z,18.6,5.95,1.28,'masonry');
   piece(0x718348,side*14.93,y-.072,z,18.62,.169,1.28);
  }
 }
 d.face(axis(0,23.11-4.58,1.3),yaw);paifang(d,24.0609);
 origin();guardianPair(d,6.57,-16.07,23.11);
 flight(11,11.6,24.56,23.11,-22.8,-17.57,false);
 // Granite pavement and stairs rising from Huabiao Avenue to the main court.
 for(let i=0;i<37;i++){
  const z=-22.8-1.985*i,y=24.56+.051*i;
  deck(12.7,z-2,z,y,0xbab6ac);
 }
 flight(9,12.7,27.72,26.405,-102.35,-96.2,false);
 deck(43.2,-107.45,-102.32,27.72);
 terrace(d,deck,rail);
 deck(101,-162,-128.9,34.42);
 // Foreground ramp to the sidewalk is independent of the riding surface.
 for(let j=0;j<10;j++){
  const a=36.78+j*.71,b=a+.713,h=18.077-.022*j;
  for(let k=-10;k<10;k++){
   const cell=(i,z,y)=>new V(i*1.14,y,z);
   tile(cell(k,a,h),cell(k+1,a,h),cell(k+1,b,h-.022),cell(k,b,h-.022),[0xb4b0a8,0xadaaa4,0xbcb8af,0xb5b2ac][(j*17+k+10)%4]);
   rod(0x77746e,cell(k,a,h),cell(k,b,h-.022),.012,'box');
   rod(0x77746e,cell(k,a,h),cell(k+1,a,h),.012,'box');
  }
 }
 for(const side of [-1,1]){
  // Single landing between the flights and a pair of spherical lamps.
  const x=side*5.57;
  piece(ivory,x,21.99,28.45,.24,2.91,.24,'round');
  piece(0xf8f1dd,x,23.56,28.45,.52,.52,.52,'orb');
  const c=side*11.2;
  piece(0x7a7a70,c,23.57,-16.64,7.05,.86,1.98,'slab');
  piece(0x405a28,c,24.28,-16.64,6.85,.71,1.56);
  for(const [y,w,h] of [[23.38,1.16,.54],[23.9,.84,.56],[24.25,1.15,.22],[27.18,.69,5.75],[30.05,.91,.28],[30.38,.62,.33]]){
   piece(ivory,c,y,-16.7,w,h,w,'round');
  }
  for(let i=0;i<47;i++){
   const a=i*.359;
   piece(0xc4c2b9,c+.328*Math.cos(a),24.54+i*.111,-16.7+.328*Math.sin(a),.13,.185,.13,'orb');
  }
  for(const k of [-1,1])for(let i=0;i<6;i++)piece(ivory,c+k*(.41+i*.192),29.17+.062*i,-16.7,.235,.55-i*.056,.34);
  piece(0xdad8d0,c,30.75,-16.7,.53,.58,.47,'orb');
  for(const z of [-26,-98])rail(d,side*6.3,z===-26?24.61:26.78,z,4.05,3,z===-26?1.21:.4,true);
 }
 hall(d,new V(-3157.40547,34.42,6430.91544),.43833308);
}
// The steps here rise across the axis and reverse behind the centre wall.
// Their runs follow OSM 244450336, 244450343, 244450345 and the north court panorama.
function terrace(d,deck,rail){
 const {piece,rod,tile}=d;
 const ash=0xa6a29a,cap=0xe4e2db,stone=0xb4afa4;
 function stair(side,start,end,low,high,z,width){
  const step=(end-start)/30;
  for(let j=0;j<30;j++){
   const y=low+(j+1)*(high-low)/30,x=side*(start+step*(j+.5));
   piece(j%3?ash:0x9e9b93,x,y-3.05,z,Math.abs(step)+.004,6.1,width);
  }
  for(const edge of [-1,1]){
   const f=z+edge*(width/2-.08);
   const p=(t,h)=>new V(side*(start+(end-start)*t),low+(high-low)*t+h,f);
   for(const [y,w] of [[.06,.33],[.32,.125],[.88,.16]])rod(cap,p(0,y),p(1,y),w,'box');
   for(let i=0;i<9;i++){
    const q=p(i/8,.56);
    piece(cap,q.x,q.y,q.z,.18,1.18,.18);piece(cap,q.x,q.y+.62,q.z,.26,.12,.26);
    if(i===8)continue;
    const r=p((i+.5)/8,.54);
    piece(0xc8c5bb,r.x,r.y,r.z,Math.abs(end-start)/8-.11,.53,.13,'box',0,0);
   }
  }
 }
 deck(44.2,-113,-107.39,27.72);
 deck(14.4,-116.71,-108.09,31.04,stone);
 rail(d,-7,31.04,-107.98,14,10);
 for(let i=-6;i<=6;i++)for(let j=0;j<3;j++){
  piece([0xa9a69e,0xafa9a0,0xb4b0aa][(i+6+j)%3],i*1.1,28.282+1.101*j,-107.992,1.093,1.092,.201);
  piece(0x716e68,i*1.1,28.23+j*1.101,-107.884,.042,.042,.02);
 }
 for(const side of [-1,1]){
  stair(side,20.74,7.14,27.72,31.04,-110.23,4.6);
  stair(side,7.14,20.74,31.04,34.42,-115.03,4.89);
  deck(16,-129.55,-117.42,34.42,stone,side*20.87);
  deck(9,-117.55,-113.1,34.42,stone,side*25.16);
 }
 // Central arc and parapet, viewed across the lower service drive.
 deck(26,-129.2,-117.51,31.12);
 for(let j=0;j<48;j++){
  const sample=(k,y=0,z=-117.56)=>{
   const x=26*(k/48-.5);
   return new V(x,(y||31.38+2.16*(1-(x/13)**2)),z);
  };
  const a=sample(j),b=sample(j+1);
  tile(a,b,sample(j+1,34.42),sample(j,34.42),stone);
  tile(a,b,sample(j+1,0,-123),sample(j,0,-123),0x767571);
  rod(cap,a,b,.162,'box');
 }
 piece(0x565e55,0,32.63,-122.97,26,3.16,.08);
 piece(stone,0,34.496,-123.24,26.3,.16,11.44,'slab');
 rail(d,-20.7,34.59,-117.59,41.4,31);
 // Simplified patinated bronze tripod and stone pedestal. No inferred inscriptions.
 piece(0x514d46,0,27.81,-105.77,2.79,.18,1.9);
 piece(0x77796e,0,28.05,-105.77,1.91,.37,1.36);
 piece(0x37443a,0,29.26,-105.77,1.41,.85,.96);
 piece(0x41524a,0,29.71,-105.77,1.58,.093,1.13);
 for(const k of [-1,1]){
  for(const z of [-106.07,-105.47])piece(0x334338,k*.55,28.54,z,.155,.66,.175,'round');
  for(const x of [.53,.71])piece(0x3b4a3d,k*x,29.86,-105.77,.066,.39,.084);
  piece(0x465344,k*.62,30.04,-105.77,.244,.062,.093);
 }
}
// Limit the old terrain to the underside of the fitted paved court. No changes on the through lanes.
export function bed(v){
 for(let j=0;j<v.length;j+=4){
  const dx=v[j]+3090.283705,dz=v[j+2]-6574.792949;
  if(Math.abs(dx)>205||Math.abs(dz)>255)continue;
  const x=Math.abs(C*dx-S*dz),z=S*dx+C*dz;
  if(z>84||z< -237)continue;
  let w=0,h=0;
  if(z>46){ w=40;h=17.38 }
  else if(z>36.8){w=26;h=17.63}
  else if(z>19.2){w=26;h=17.78+(36.8-z)*.274}
  else if(z> -18){w=26;h=22.78}
  else if(z> -96){w=9;h=22.98+(-18-z)*.039}
  else if(z> -120){w=24;h=26.15+Math.max(0,-z-106)*.37}
  else if(z> -160){w=53;h=32.23+Math.min(1.9,(-z-120)*.108)}
  else {w=69;h=34.16}
  if(x>w+6)continue;
  // At the toe, clip only the actual forecourt footprint.
  const a=-.84820599*(v[j]+3021.107)+.5296665*(v[j+2]-6639.348);
  const b=-.5296665*(v[j]+3021.107)-.84820599*(v[j+2]-6639.348);
  if(b<6||b<47&&(a< -8||a>79||a>60&&b>46-(a-60)*1.5))continue;
  const blend=Math.min(1,(w+6-x)/6);
  for(const k of [1,3])if(v[j+k]>h)v[j+k]+=(h-v[j+k])*blend;
 }
 // In this relief.bin revision, coarse faces span several changes of grade.
 // Bounds solved against the interpolated triangles by check/terrain.mjs.
 const paving=[[120646,34.04],[120647,31.2],[120648,35.36],[120663,33.01],[120664,25.74],[120665,25.8],[120678,32.46],[120679,29.62],[120680,24.6],[120681,24.42],[120693,37.79],[120694,34.87],[120696,25.53],[143846,24.61],[143855,22.61],[143859,23.93],[143860,22.26],[143912,22.74],[143913,23.51],[143918,22],[143919,22.25],[143920,22.44],[143930,18.25],[143931,17.47],[143934,18],[180011,17.36]];
 if(v.length===229010*4)for(const [id,y] of paving)for(const k of [1,3])v[id*4+k]=Math.min(v[id*4+k],y);
}
