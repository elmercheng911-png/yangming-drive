// Westbound north and south frontages between the coach park and Gugong Rd.
// Station in metres on the full alignment, separate from the trip odometer.
// Exterior widths are estimated between the visible corner/entrance anchors.
// +Z faces the sidewalk. Right-hand facade X points back toward the museum.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {parked} from './urbanSites.js';
import {branchDistance,branchClear} from './branch-space.js';
const {PI,sin,cos}=Math,iron=0x414344,alum=0xbab7ab,ivory=0xe0ded5;
const charcoal=0x353331,green=0x567c68;
function glass(d,x,y,z,w,h,n,tone,barred=false){
 const {piece}=d;
 piece(iron,x,y,z,w,h,.11);
 const dx=(w-.07)/n;
 for(let j=0;j<n;j++){
  const u=x+(j+.5-n*.5)*dx;
  piece(j===0&&n>2?0x748380:tone,u,y,z+.057,dx-.042,h-.096,.041,'pane');
  if(j>0)piece(alum,u-dx/2,y,z+.098,.042,h,.052);
 }
 piece(alum,x,y+h*.274,z+.086,w,.046,.053);
 piece(0xc5bfae,x,y-h*.5,z+.08,w+.12,.082,.273);
 if(!barred)return;
 const nBars=Math.floor(w/.167);
 for(let j=0;j<=nBars;j++)piece(0xa4a499,x+w*(j/nBars-.5),y,z+.218,.023,h+.065,.033);
 for(const k of [-.49,-.27,.49])piece(0xcecabe,x,y+h*k,z+.219,w+.072,.035,.044);
}
function ac(d,x,y,z=.12){
 const {piece}=d;
 piece(0xbeb7a6,x,y,z+.233,.978,.708,.462);
 piece(0x4d5350,x-.113,y,z+.478,.554,.045,.554,'round',PI/2);
 for(let j=-4;j<=4;j++)piece(0xb3b0a5,x-.113,y+j*.06,z+.51,.56-.015*j*j,.02,.018);
 for(let k of [-.36,.36])piece(iron,x+k,y-.378,z+.221,.06,.079,.601);
 piece(0x365e85,x+.323,y+.18,z+.47,.205,.118,.02);
}
function awning({piece,rod},x,y,z,w,depth,tone,angle=.173){
 const p=z+depth*.5,dy=Math.tan(angle)*depth/2;
 piece(tone,x,y-dy,p,w,.092,depth*1.015,'box',angle);
 for(let i=0;i<w/.18;i++)piece(tone,x-w*.5+.18*i,y-dy+.054,p,.033,.062,depth*1.015,'box',angle);
 piece(iron,x,y-2*dy-.056,z+depth,w,.114,.065);
 for(let j of [-1,1]){
  const u=x+j*w*.451;
  rod(iron,new V(u,y-.8,z),new V(u,y-2*dy-.1,z+depth*.89),.043);
 }
}
function shutter({piece},x,y,w,h,tone){
 piece(charcoal,x,y,0,w+.07,h+.1,.151);
 piece(tone,x,y,.084,w,h,.051);
 for(let j=.11;j<h;j+=.103)piece(0x726f65,x,y-h*.5+j,.118,w,.014,.025);
}
function body(d,t,x,w,h,depth,tone){
 const p=t.side(x);
 d.face(p,t.yaw-Math.sign(x)*PI/2);
 d.piece(tone,0,h*.5-.92,-depth*.5,w,h+1.84,depth,'ceramic');
 d.piece(0xb4ad9e,0,h,-depth*.5,w+.15,.142,depth+.17);
 d.piece(0x797568,0,.125,.033,w,.327,.09);
 d.wall(0,0,w);
}
function thresholds(d,at){
 // Bridge distance from curb to the actual shop thresholds. Continuous paving
 // over the two zebra ramps keeps the crossing clear at sidewalk height.
 for(let i=0;i<65;i++){
  const s=732+i*2,t=at(s);
  const width=s<781?4.59:s<803?7.78:s<821?5.94:8.27;
  const ramp=Math.min(Math.abs(s-791.73),Math.abs(s-807.68))<3.2;
  d.face(t.side(t.edge+width*.5+.04),t.yaw);
  const h=.094;
  if(ramp||branchDistance(t.p.x,t.p.z)<3.1){
   const p=(r,k)=>new V(width*(k-.5),.025+.068*k,r*1.055);
   d.tile(p(-1,0),p(-1,1),p(1,1),p(1,0),0xa29b91);
   continue;
  }
  d.piece(0xafaa9e,0,h-.322,0,width,.644,2.084,'slab');
  d.piece(0x8a8278,width*.5-.558,h+.013,0,.04,.013,2.047);
  for(let x of [.375,2.55]){
   d.piece(0x8e847c,x-width*.5,h+.006,0,.052,.016,2.082);
  }
  if(s>767&&s<788||s>799&&s<819)d.piece(0xb0544b,.067-width*.5,h+.009,0,.144,.04,2.056);
 }
}
function lixing(d,at){
 const {piece,plaque,rod}=d;
 // The first dark red tile shop has a continuous upper window and grey shutters.
 body(d,at(739),8.28,11.75,10.74,13.7,0x895b50);
 for(const x of [-3.98,0,3.98]){
  shutter(d,x,1.54,3.616,3,0x8c8881);
  for(let j=0;j<2;j++)glass(d,x,5.42+j*3.32,.05,3.28,2.34,3,0x70827e);
 }
 piece(0x262628,0,3.396,.12,11.67,.83,.317);
 plaque(-.2,3.41,.295,4.7,.761,'ART BOX　藝術禮品','#272523','#d7d7cf');
 awning(d,0,3.91,0,11.86,1.388,0x61635c);
 // White-and-beige tile pair, the projecting two-storey iron sunrooms of No.141.
 body(d,at(750.45),8.23,11.18,10.37,14.1,0xc0af96);
 piece(0xe1deda,-2.91,6.857,.023,5.41,7.05,.18,'ceramic');
 for(let j=0;j<2;j++){
  const y=5.15+j*3.18;
  glass(d,2.97,y,.065,3.76,1.79,3,0x403e38);
  glass(d,-2.71,y,.154,3.76,1.98,4,0x4e655e);
  ac(d,.493,y+.287);
  piece(0xaaa59a,0,y-.991,.157,11.2,.15,.427);
  for(let x of [-4.6,-3.84,-1.53,-.79]){
   piece(0x9da496,x,y,.873,.058,2.02,.05);
   for(let k of [-1,1])piece(alum,x,y+k*.95,.55,.045,.054,.634);
  }
  for(let k=0;k<4;k++)piece(ivory,-2.698,y-.94+k*.126,.889,3.88,.037,.044);
  awning(d,-2.68,y+1.11,.14,3.91,.878,0x82a69a,.095);
  for(let x of [-4.25,-1.85,-1.34]){
   piece(0x855039,x,y-.803,.647,.319,.304,.33,'round');
   piece(0x536138,x,y-.56,.661,.54,.43,.416,'orb');
  }
 }
 shutter(d,2.72,1.59,5.08,3.12,0xaba599);
 glass(d,-2.58,1.62,.128,5.04,2.972,4,0x938978);
 awning(d,-2.53,3.791,0,5.68,1.89,0x59766c);
 awning(d,-2.69,12.36,-3.9,5.91,4.07,0x724937,.038);
 for(let x=-5.32;x<.11;x+=.673)piece(alum,x,11.301,.045,.051,x< -5||x>-.38?1.99:.95,.05);
 for(let y of [10.59,10.83,11.11,11.54])piece(ivory,-2.712,y,.05,5.51,.061,.065);
 // Small street office, red banner and slat bench.
 body(d,at(760.41),8.38,8.47,3.34,10.3,0xe3ddd0);
 piece(0xaa623c,3.463,1.52,.055,1.54,3.2,.124,'ceramic');
 glass(d,2.22,1.392,.16,1.19,2.483,1,0x43413a);
 glass(d,-1.21,1.605,.077,4.42,1.346,4,0x7c8279,true);
 awning(d,0,3.57,0,8.861,1.94,0x974334);
 plaque(-1.04,2.394,1.51,5.78,.944,'反詐騙　165 幫你查','#9f2e27','#f1ebdd');
 for(let x of [-1.94,.18])piece(iron,x,.39,1.31,.139,.55,.627);
 for(let j=0;j<4;j++){
  piece(0xb3895e,-.878,.61,1.123+j*.128,2.43,.062,.112);
  piece(0xcd9964,-.878,.686+j*.114,1.086,2.43,.102,.063,'box',-.18);
 }
 for(let i=0;i<3;i++){
  piece(0xab6343,3.13+i*.412,.323,.588,.39,.498,.397,'round');
  piece(0x54622c,3.13+i*.412,.689,.588,.56,.59,.46,'orb');
 }
 // The two low plaster houses have offset lean-to roofs.
 for(const [s,w,h] of [[770.68,9.17,4.35],[780.014,9.387,3.79]]){
  body(d,at(s),8.84,w,h,9.87,0xe4e2d7);
  for(let x of [-2.7,.31])glass(d,x,1.78,.04,2.363,1.26,2,0x656e6f,true);
  glass(d,2.867,1.402,.048,1.23,2.571,1,0x635e53,true);
  awning(d,0,3.405,.16,w+.192,1.883,0x8e4738);
  piece(0x6e7469,0,h+.209,-4.56,w+.35,.151,10.83,'box',.068);
 }
 // Pale-blue travel office on the north side of the lights.
 body(d,at(792.67),12.11,15.92,5.79,12.31,0xc7dce1);
 piece(0x90b4d0,0,.55,.085,15.9,.851,.126);
 piece(0x7c8f91,0,5.906,-5.813,16.612,.134,13.76,'box',.034);
 glass(d,5.62,4.466,.098,2.933,1.616,3,0x4a4a42);
 glass(d,5.82,1.46,.116,1.497,2.617,2,0x42443e);
 glass(d,3.966,1.85,.08,1.437,1.354,1,0x5b7273,true);
 awning(d,5.21,3.082,.1,4.99,.89,0x8e967c);
 plaque(-.34,4.434,.121,4.58,.86,'東南旅行社','#c4d9de','#255745','SET TOUR');
 plaque(-.26,2.043,.12,4.07,1.95,'JET','#d0e1e5','#17355c');
 piece(0x394e59,-4.973,2.56,.118,4.73,3.32,.094);
 plaque(-5.09,4.894,.128,4.401,.76,'JET　東南旅行社','#cae0e9','#244276');
 for(let j=0;j<8;j++){
  const x=-6.966+.568*j,h=.9+1.22*Math.sin(j*.39);
  piece(j%2?0x99654d:0xc1956c,x,1.226+h*.5,.19,.544,h,.03);
  for(let k=0;k<h-.38;k+=.25)piece(0xd8c4a0,x,1.31+k,.22,.304,.121,.041);
 }
 plaque(-4.975,1.115,.219,4.52,.538,'東南旅遊','#253e57','#efead8');
 for(let k=0;k<2;k++)ac(d,-7.33,1.707+.831*k);
 for(let k of [-1,1]){
  const x=k*7.844;
  piece(0x7d827e,x,2.93,.162,.126,5.875,.135,'round');
  for(let y of [1.03,2.111,3.46,5.45])piece(0x606967,x,y,.178,.186,.059,.177);
 }
 const a=at(787.6);d.face(a.side(a.edge+.77),a.yaw);
 piece(0xbcb8ab,0,3.08,0,.165,6.69,.165,'round');
 rod(0xbcb8ab,new V(0,6.27,0),new V(-2.4,6.27,0),.115);
 plaque(-1.016,6.27,.32,3.08,.988,'力行街','#146849','#eff6db','Lixing St.');
}
function gugong(d,at){
 const {piece,plaque,rod}=d;
 body(d,at(811.92),10.76,16.61,11.67,16.48,0xbfaa8c);
 for(const x of [-5.21,-.765,4.98]){
  for(const y of [1.77,5.1,8.41])glass(d,x,y,.01,3.43,2.06,3,0x485652,y===5.1);
  if(x<0)ac(d,x-.947,6.526);
 }
 for(let x of [-7.77,-3.24,1.875,7.88])piece(0x9d8974,x,1.799,1.049,.438,3.69,.451,'ceramic');
 piece(0xb19c80,0,3.67,.91,16.76,.42,2.16);
 awning(d,0,3.587,.91,16.9,1.44,0x235744);
 // Distinct residences, continuous tile cladding, paired projecting sunrooms.
 for(const [s,w,H,clr] of [[829.36,17.41,16.248,0xcebea9],[847.74,19.998,16.438,0xded8ca]]){
  body(d,at(s),12.74,w,H,15.82,clr);
  const right=s<840;
  for(let j=0;j<4;j++){
   const y=j*3.055+5.17;
   for(let k of [-1,1]){
    const x=k*w*.256,u=k*(w*.5-1.559);
    glass(d,x,y,.035,4.468,1.956,4,0x3a4949);
    glass(d,u,y+.09,.02,2.06,1.37,2,0x475558,j===0);
    if(j<3){
     const depth=j===0?.875:.72;
     piece(0xb6aea3,x,y-1.144,depth*.5,4.762,.206,depth+.289);
     for(let side of [-1,1])piece(0x877e71,x+side*2.309,y-.27,depth*.5,.101,1.92,depth);
     if(j===0&&k===1||k<0&&j===1){
      for(let a=0;a<5;a++)piece(iron,x,y-.85+.147*a,depth+.092,4.43,.039,.033);
      glass(d,x,y+.11,depth,4.465,1.823,4,0x3c4542,true);
     }else glass(d,x,y,depth,4.592,1.997,4,right&&k>0?0x4e7a75:0x889b9e);
     for(let dx of [-1.82,-.82,.82,1.82])rod(iron,new V(x+dx,y-1.639,.089),new V(x+dx,y-1.21,depth),.039);
    }
    if((j+k+(right?1:2))%3!==0)ac(d,u,y-1.004);
   }
   glass(d,0,y,.069,1.64,1.58,2,0x404138,true);
   piece(0xb0a591,1.043,y,.085,.102,3.08,.145,'round');
  }
  for(let k of [-1,1]){
   const x=k*w*.259;
   if(k===1&&right){
    piece(0x885648,x,1.738,.08,6.78,3.492,.137);
    for(let j of [-1,0,1]){
     glass(d,x+j*1.85,1.48,.15,1.38,1.91,2,0x434944,true);
     for(let i=0;i<10;i++){
      const p=n=>new V(x+j*1.85+.69*cos(n*PI/10),2.41+.686*sin(n*PI/10),.17);
      rod(ivory,p(i),p(i+1),.059);
     }
    }
   }else if(k===-1&&right)shutter(d,x,1.624,w*.356,3.062,0xcac4b8);
   else glass(d,x,1.922,.091,w*.373,2.17,5,0x505a5c,true);
  }
  glass(d,0,1.544,.114,2.235,2.898,2,0x37352f,true);
  awning(d,0,3.59,0,3.195,2.21,0x24654d,.233);
  piece(0x6a7a6e,1.19,H+1.31,-7.148,12.346,2.41,9.38);
  piece(0x754e42,1.19,H+2.58,-7.148,12.67,.186,9.85,'box',.039);
  for(let x of [-1.27,1.27])piece(0xbbb5ac,x,1.59,3.457,.307,3.35,.413);
  piece(0xbfb9ac,0,3.12,3.44,2.93,.256,.84);
  glass(d,0,1.568,3.41,2.28,2.93,2,0x42433b,true);
 }
 // Garage recess, walled parking area and the roofed sign at the junction.
 for(let s=821.4;s<892;s+=2.826){
  if([829.35,847.7,860.82].some(p=>Math.abs(p-s)<2.44))continue;
  const a=at(s),p=a.side(9.041);
  if(branchDistance(p.x,p.z)<1.52)continue;
  d.face(p,a.yaw);
  piece(0x8f8a81,0,.142,0,.382,1.057,2.86);
  piece(0xa29e91,0,.83,-1.348,.46,2,.346);
  for(let i=-6;i<=6;i++)piece(0x494b45,0,1.206,.21*i,.035,1.11,.042);
  for(let y of [1.558,1.714])piece(0x383f3c,0,y,0,.065,.05,2.845);
 }

 for(let j=0;j<11;j++){
  const a=at(859.42+j*2.909);
  let D=31;
  for(let k=9.26;k<=31;k+=.33){
   const t=a.side(k);
   if(branchDistance(t.x,t.z)<1.88){D=k-.33;break}
  }
  if(D<10)continue;
  d.face(a.side(9.26),a.yaw-PI/2);
  piece(0x787672,0,-.17,-(D-9.26)*.5,2.931,.54,D-9.26);
  const p=a.side(D);
  if(branchDistance(p.x,p.z)>.74)piece(ivory,0,.781,9.26-D,2.951,1.94,.351);
  const t=a.side(D-4.64);
  if(D>17&&branchDistance(t.x,t.z)>3.51&&j!==3&&j!==7)parked(d,t,a.yaw+PI/2,[0x99463e,0x334750,0xeee8d9,0x525456][j%4]);
 }
 let a=at(867);
 d.face(a.side(6.894),a.yaw-PI/2);
 piece(0x8d8b84,0,.136,0,1.473,.523,.902);
 piece(0x245c96,0,1.015,0,1.412,1.487,.833);
 piece(0xb9bcc0,0,1.041,.426,1.298,1.207,.057);
 for(let j=0;j<5;j++)piece(j%2?0x637d90:0xaf7263,0,1.43-j*.124,.469,1.1,.053,.024);
 a=at(891.83);d.face(a.side(8.322),a.yaw-PI/2);
 for(let x of [-1.485,1.485])piece(ivory,x,.89,0,.33,2.076,.32);
 piece(ivory,0,1.208,0,3.287,1.06,.337);
 d.roof(0,1.951,0,3.87,1.793,.796,0x508779,0xb1613d);
 // Curbed parking slots and their tapered exclusion zone.
 d.face(new V(),0);
 function line(from,to,d1,d2,w=.084){
  const v=(s,k)=>{const a=at(s),p=a.side(a.edge+k);p.y+=.054;return p};
  d.tile(v(from,d1),v(from,d1+w),v(to,d2+w),v(to,d2),0xd4d0bd);
 }
 for(const [start,n] of [[702,9],[814,8]]){
  for(let j=0;j<n;j++){
   const s=start+j*6.03;
   line(s,s+6.04,-2.297,-2.297);
   line(s,s+.09,-2.28,-2.28,2.251);
   if(j%3===0)continue;
   const t=at(s+3.02);
   parked(d,t.side(t.edge-(start===702?1.02:1.12)),t.yaw,[0x8d3934,0xb1aeab,0x283437,0x616565,0xaeb3af][j%5]);
   d.face(new V(),0);
  }
 }
 for(let k=0;k<29;k++)line(862+k*.884,863.4+k*.884,-2.211,-.325,.42);
 line(862,888,-2.271,-2.271);
}
function south(d,at){
 const {piece}=d;
 // The south side remains a parking lot all the way to Lixing Street.
 for(let j=0;j<20;j++){
  const s=730.88+j*2.735,t=at(s),p=t.side(-41.517);
  if(branchDistance(p.x,p.z)<2.46)continue;
  d.face(p,t.yaw);
  piece(0x686766,0,-.248,0,46.9,.634,2.766);
  for(let x of [-9,8]){
   piece(0xd0cbbf,x,.079,0,5.452,.024,.091);
   if((j+Math.abs(x))%4>0){
    const car=t.side(-41.517+x,1.364);car.y+=.082;
    parked(d,car,t.yaw+PI/2,[0x374245,0xe3e1d7,0x878582,0x29506b,0xebeade][j%5]);
    d.face(p,t.yaw);
   }
  }
  if(j<11){
   piece(0x6e6e68,22.74,.459,0,.274,.906,2.756);
   piece(0x8b8a83,22.74,1.11,0,.084,1.12,.084);
   piece(0x777873,22.74,1.49,0,.09,.063,2.81);
  }
 }
 // Café return and kitchen across Lixing Street, followed by blue hoarding.
 for(const [s,w,h,x,tone] of [[816.5,13.14,6.84,-23.47,0x856958],[831.93,17.643,5.19,-22.914,0x987257],[853.14,20.63,14.27,-31.72,0xac907c],[876.2,16.871,8.46,-31.65,0x9b8d7c],[890.45,9.56,6.05,-27.43,0xa09f90]]){
  body(d,at(s),x,w,h,13.5,tone);
  for(let j=0;j<Math.floor(h/3);j++)for(let k of [-1,0,1]){
   glass(d,k*w*.317,1.845+j*3.124,.051,w*.26,1.838,4,0x455153,j===0);
   if(s>840&&j>0&&k&&!((j+k)%2))ac(d,k*w*.317,1.637+j*3.12);
  }
  if(s<840)awning(d,0,3.664,.11,w+.307,3.026,0x9d4640);
  if(s>860)piece(0x7b776c,0,h+.691,-6.296,w+.36,.15,14.14,'box',.081);
 }
 for(let j=0;j<19;j++){
  const t=at(842.52+j*2.59),p=t.side(-20.867);
  if(branchDistance(p.x,p.z)<1.48)continue;
  d.face(p,t.yaw+PI/2);
  piece(j%4?0x27517c:0x264970,0,.861,0,2.618,2.63,.089);
  for(let k=-8;k<=8;k++)piece(0x2e5482,k*.15,1.141,.061,.041,2.054,.05);
  piece(0x9a958a,0,2.185,0,2.616,.064,.097);
 }
}
export function zhishanFront(d,at){
 thresholds(d,at);lixing(d,at);gugong(d,at);south(d,at);
}
