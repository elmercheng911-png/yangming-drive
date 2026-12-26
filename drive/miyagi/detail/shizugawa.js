import {seeded} from './batch.js';
const {cos,sin,hypot,PI}=Math;
// Nakahashi, north of the highway across the Hachiman. The two pedestrian
// levels tie together at both banks and are separated at mid-span.
function nakahashi(d,g){
 const {begin,put,bar}=d;
 begin(603.5,10.64,-6153.6,-.294);
 function deck(i,level){return .103*i+level*(3.24*(1-i*i/100))}
 for(const i of [-10,10]){
  put(0xb9b9ad,i*4,-3.44,0,2.75,6.95,9.06);
  put(0x97978d,i*4,-.04,0,3.29,.54,9.58);
 }
 for(let i=-10;i<10;i++)for(let k of [1,-1]){
  const x=i*4,y=deck(i,k),b=deck(i+1,k);
  bar(0x998064,[x,y,0],[x+4,b,0],.28,'box',5.83);
  for(const side of [-1,1]){
   const z=side*2.84;
   bar(0xe5e6e1,[x,y,z],[x+4,b,z],.36);
   bar(0xe5e6e1,[x,y,z],[x+4,deck(i+1,-k),z],.175);
   bar(0xf2f1e4,[x,y,z],[x,y+1.2,z],.109);
   bar(0x927358,[x,y+1.22,z],[x+4,b+1.22,z],.124);
   bar(0x786754,[x,y+.79,z],[x+4,b+.79,z],.085);
   if(k===1){
    bar(0xebede3,[x,y,z],[x,deck(i,-k),z],.228);
    for(let j=0;j<5;j++){const t=j/5;
     put(0xb09a7a,x+t*4,y+t*(b-y)+.64,z,.071,1.21,.063);
    }
   }
  }
 }
}
// Long single-storey cedar façades and charcoal gables, based on the
// six principal shop rows in the government building layer.
export function market(d,g,v){
 const [x,z,w,h,a]=v;
 const {begin,put,sign}=d;
 const nearest=z>-6040;
 const y=g.height(x,z),r=nearest?15:w,f=nearest?12:h;
 const top=nearest?3.78:4.2;
 begin(x,y,z,a);
 put(0x938e80,0,-.46,0,r+.88,1.34,f+1.01);
 put(0x90745c,0,top*.5,0,r,top,f,'wall');
 const rise=1.85;
 put(0x88694d,0,top,0,r,rise,f,'gable');
 put(0x403e3a,0,top+rise+.15,0,r+1.62,.196,.27);
 for(const k of [-1,1]){
  put(0x3f4344,0,top+rise/2-.083,k*(f+1.23)/4,r+1.59,.254,hypot(f*.5,rise)+1.34,'roof',k*Math.atan(2*rise/f));
  const n=Math.round(r/3.01);
  for(let j=0;j<n;j++){
   const u=r*((j+.5)/n-.5);
   put(0x959c9d,u,1.53,k*(f*.5+.06),r/n-.22,2.65,.11,'glass');
   put(0x664930,u-r/(2*n),top/2,k*(f*.5+.12),.16,top,.19);
  }
  for(let j=0;j<r/.29;j++)put(0xa38667,-r/2+.29*j,top-.53,k*(f*.5+.18),.173,1.12,.197);
  for(let j=0;j<f/.59;j++)put(0xa58962,k*(r/2+.06),top/2,-f*.5+.59*j,.14,top,.279);
 }
 if(nearest){
  put(0x685a4d,0,1.17,f/2+1.08,11.5,1.71,.28);
  for(let k of [-1,1])put(0x554836,k*4.63,1.11,f/2+1.08,.21,2.22,.51);
  sign('南三陸 さんさん商店街',0,1.17,f/2+1.245,11.31,1.60,'#48382a','#f8f3dd');
 }
}
export function shizugawa(d,g){
 nakahashi(d,g);
 const {begin,put,between}=d;
 const rng=seeded(398);
 // The three winding paths of the remembrance park follow the existing
 // terrain. Keep all landscaping clear of the nearby highway junction.
 function field(x,z){return [x,g.height(x,z)+.031,z]}
 function track(a,b,w){
  const p=field(...a),q=field(...b),dx=q[0]-p[0],dz=q[2]-p[2],dy=q[1]-p[1];
  begin((p[0]+q[0])/2,(p[1]+q[1])/2-.056,(p[2]+q[2])/2,Math.atan2(-dx,dz));
  put(0xd0cabb,0,0,0,w,.174,hypot(dx,dy,dz)+.15,'box',-Math.atan2(dy,hypot(dx,dz)));
 }
 for(const [x,z,a,b] of [[382,-6067,72,69],[382,-6067,46,40],[518,-6066,48,51]]){
  const path=t=>[x+a*cos(t)+7*sin(t)**2,z+b*sin(t)];
  for(let i=0;i<72;i++){
   const t=i*PI/36,u=(i+1)*PI/36;
   track(path(t),path(u),3.1);
  }
 }
 for(let i=0;i<63;i++){
  const x=396+155*rng(),z=-6022+58*rng(),y=g.height(x,z);
  begin(x,y,z);
  const h=2+rng()*2.77;
  put(0x534734,0,h*.45,0,.14,h,.14,'trunk');
  for(let j=0;j<4;j++)put([0x4c6633,0x6f803f,0x637048,0x3e582c][j],rng()-.5,h*(.69+rng()*.44),rng()-.5,h*.54,h*.48,h*.5,'green');
 }
}
