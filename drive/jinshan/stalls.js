// Stock, cooking equipment and sun-shaded fittings below the individual eaves.
import {Vector3 as V} from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {vendor} from './vendors.js';
const metal=0xa6a7a3,dark=0x484b45,cyan=0x348695,red=0x9f3a29,steel=0xc4c5bf;
const palette=[0x5c9162,0x638fa3,0xa54037,0xd68c3c,0xbf9951,0xc4baa2,0x94684a];
function sink(d,x,z){
 const b=d.piece;
 b(0xb0ada5,x,.52,z,1.159,.878,.781,'steel');
 b(0x515352,x,.943,z,.931,.079,.523);
 b(metal,x-.362,1.091,z-.213,.032,.434,.032,'wheel');
 b(steel,x-.362,1.301,z-.119,.032,.036,.218,'steel');
 b(metal,x-.362,1.271,z,.032,.098,.032);
 for(let i=0;i<5;i++){
  b(palette[i],x+.232,.985+i*.048,z,.361,.053,.35,'wheel');
  b(0xf0ecdf,x+.232,1.01+i*.048,z,.343,.027,.342,'wheel');
 }
 for(let i=0;i<3;i++){
  b(0xacb2b2,x-.365+i*.358,.557,z+.381,.23,.307,.053);
  b(dark,x-.365+i*.358,.644,z+.411,.133,.036,.021);
 }
}
function fan(d,x,y,z){
 const b=d.piece;
 b(dark,x,y+.38,z-.21,.083,.682,.057);
 b(0x79817c,x,y,z-.111,.331,.274,.333,'wheel',Math.PI/2);
 b(0x40433e,x,y,z,.538,.131,.538,'wheel',Math.PI/2);
 b(metal,x,y,z+.077,.134,.139,.136,'wheel',Math.PI/2);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  d.rod(0xabaea2,new V(x+.263*Math.cos(a),y+.263*Math.sin(a),z+.071),new V(x,y,z+.139),.014);
  for(const r of [.159,.233])d.rod(0xaaa9a3,new V(x+r*Math.cos(a),y+r*Math.sin(a),z+.091),new V(x+r*Math.cos(a+.785),y+r*Math.sin(a+.785),z+.091),.012);
 }
}
function tubs(d,x,z,seed){
 for(let i=0;i<3;i++){
  const xx=x+(i-1)*.34;
  d.piece(palette[(seed+i)%7],xx,.278,z,.315,.369,.317,'wheel');
  d.piece(metal,xx,.461,z,.332,.045,.331,'wheel');
  d.piece(dark,xx,.478,z,.24,.017,.241,'wheel');
  d.piece(steel,xx,.461,z,.016,.232,.34);
 }
}
export function peopleAndFittings(d,n,x,z,w,type,k,span,board){
 const {piece:b,rod}=d;
 // Semi-enclosed surfaces, roll-up door channels and warmer fluorescent fixtures.
 if(type==='platter'){
  vendor(d,x+(n%2?.17:-.21),.06,z-.868,n%2?-.14:.35,n);
  const sign=n===82?'用餐請至對面':'廟口鴨肉';
  board(d,x,2.77,-.08,2.149,.486,sign,1);
  sink(d,x,.592);
  tubs(d,x+.43,1.127,n);
  b(0x666854,x,3.318,.39,3.482,.092,3.791,'box',.09);
  for(let j=0;j<3;j++)b(0xffedde,x+(j-1)*1.046,3.136,1,.093,.073,1.281,'light',.091);
  for(const s of [-1,1]){
   b(dark,x+s*1.568,1.619,.652,.089,3.228,.093,'wheel');
   b(red,x+s*1.518,1.979,.697,.138,1.271,.098);
  }
  b(0x999690,x-.971,1.357,z-.066,.338,.791,.319,'wheel');
  b(metal,x-.971,1.818,z-.066,.224,.141,.282,'wheel');
  for(let j=0;j<6;j++)b(0xe6dfcd,x+.864,1.012+j*.04,z-.299,.323,.038,.31,'wheel');
  fan(d,x-.856,1.969,.859);
  return;
 }
 const inset=(n%2===0?-1:1)*(span/2-.383);
 const sides=n%3===2?0x56544f:0x736b5c;
 for(const edge of [-1,1]){
  b(sides,edge*(span*.5-.285),1.493,.021,.076,2.943,.133,'steel');
  b(0x363531,edge*(span*.5-.344),1.497,.077,.024,2.952,.053);
 }
 if(!mobile){
  for(let i=0;i<4;i++)b(0x76776f,0,3.055,.227+i*.13,span-.345,.055,.079,'steel');
  if(n%3===2)fan(d,inset*.847,1.99,.364);
 }
 if(n%4===1||n%7===0){
  b(metal,0,2.173,-1.842,span-.714,.105,.227,'steel');
  b(0xffdd9c,0,2.109,-1.851,span-.882,.036,.16,'light');
 }
 if(type==='eat'){
  const X=inset*.695;
  b(0x505149,X,1.027,-1.881,1.404,1.761,.598,'steel');
  for(let i=0;i<4;i++)b(0x99968c,X,.573+i*.392,-1.545,1.26,.043,.151);
  board(d,X,1.634,-1.463,.834,.419,'餐具',0);
  if(n%2===1)board(d,-X*.891,2.246,.493,.486,1.124,'內用',1,'',k*.987);
  return;
 }
 if([3,4,9,11,13,15,22,23,26,30,31,35,37,40].includes(n)){
  vendor(d,x+.197*(n%3-1),.103,z-.842,.321*Math.sin(n*1.31),n);
 }
 if(type==='cloth')return;
 // Labels, packaging, trays and the stacked coolers are slightly recessed.
 if(type==='snack'||type==='fruit'||type==='jars'){
  for(let i=0;i<7;i++){
   const X=x+w*(i-3)*.129;
   b(palette[(n+i)%7],X,1.233+.058*(i%2),z-.355,.226,.658,.146,'box',-.078,.158*Math.sin(i));
   b(0xe7d4b0,X,1.261+.058*(i%2),z-.267,.168,.182,.022);
   b(0x8c3631,X,1.286+.058*(i%2),z-.251,.124,.033,.022);
  }
  if(n%3!==1){
   b(0x6e5141,x,.621,z+.372,w-.141,.297,.062);
   for(let j=0;j<3;j++){
    const u=x+(j-1)*w*.287;
    b(0xeee2b6,u,.627,z+.427,w*.237,.147,.024);
    for(let t=-2;t<=2;t++)b(t<0?0xae5c32:dark,u+t*w*.034,.616,z+.447,.05,.046,.011);
   }
  }
 }else if(type==='juice'||type==='oven'){
  b(0xa1a59b,inset,.862,-.918,.548,1.38,.513,'steel');
  b(dark,inset,1.294,-.642,.441,.309,.076);
  tubs(d,.047,-1.016,n);
 }
 if(n%4===0)for(let j=0;j<5;j++){
  const X=inset*.655+j*.213- .428;
  const Y=2.513+.079*Math.sin(j*1.316);
  rod(dark,new V(X,2.98,1.7),new V(X,Y,1.674),.012);
  b(palette[(n+j)%7],X,Y-.236,1.671,.169,.426,.086,'box',-.07,.386);
  b(0xf6e2b7,X,Y-.196,1.724,.127,.128,.041);
 }
}
