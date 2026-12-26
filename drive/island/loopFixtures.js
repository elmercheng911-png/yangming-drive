import {lamps} from './loopLamps.js';
import {tween} from '../taroko/passWorks.js';
const {PI,cos,sin,hypot,ceil}=Math;
// Only OSM street_lamp points on the retained route. Jinlun's deck is a
// separate treatment: THB's aerial reference shows two outer rows and an
// arched type. Their spacing and profiles are illustrative, not measured.
function pole(G,p,d,offset,bridge){
 const H=bridge?9.3:7.7,wall=bridge?.58:0;
 const pos=(x,y,z)=>[p.x+(offset+x)*p.c-p.s*z,p.y+y,p.z+(offset+x)*p.s+p.c*z];
 const rod=(u,y,r,v,h,R,paint,faces=7)=>{
  const a=Math.atan2(v-u,h-y),C=cos(a),S=sin(a);
  const rim=(x,H,r,k)=>pos(x+C*r*cos(k),H-S*r*cos(k),r*sin(k));
  for(let j=0;j<faces;j++){
   const k=j*2*PI/faces,l=(j+1)*2*PI/faces;
   G.quad(1,rim(u,y,r,k),rim(v,h,R,k),rim(v,h,R,l),rim(u,y,r,l),paint);
  }
 };
 const enamel=bridge?0xc1cacc:0x999f9f;
 rod(0,wall-(bridge?.02:1.15),.188,0,wall+.21,.172,0x777b7d);
 rod(0,wall+.21,.13,0,wall+.79,.099,0x707474);
 rod(0,wall+.79,.097,0,H,.049,enamel,9);
 rod(0,H-.81,.041,-d*.43,H-.41,.041,enamel);
 rod(-d*.43,H-.41,.041,-d*1.01,H-.13,.041,enamel);
 rod(-d*1.01,H-.13,.041,-d*1.80,H-.047,.041,enamel);
 if(bridge){
  rod(0,H-.45,.034,d*.45,H-.42,.036,enamel);
  rod(d*.45,H-.42,.036,d*.75,H-.51,.034,enamel);
 }
 const at=(u,y,z)=>pos(-d*u,H+y,z);
 const strip=(x,r,y,end,q,Y,k,color)=>{
  G.quad(k,at(x,y,-r),at(end,Y,-q),at(end,Y,q),at(x,y,r),color);
 };
 strip(1.62,.083,.013,2.23,.173,.071,1,0x757f84);
 strip(2.23,.173,.071,2.54,.103,.009,1,0x888f92);
 strip(1.66,.08,-.116,2.48,.105,-.116,0,0xd6d9cf);
 for(const m of [-1,1])G.quad(1,at(1.62,.013,.083*m),at(2.54,.009,.103*m),at(2.48,-.116,.105*m),at(1.66,-.116,.08*m),0x59616a);
}
export function fixtures(G,id,i,a,b,bridge,bore){
 if(bore)return;
 if(id==='is-valley_3192_3615'&&bridge&&i>=4&&i<223){
  const m=ceil((a.m-46)/42)*42+46;
  if(m>=a.m&&m<b.m){
   const p=tween(a,b,m);
   for(const d of [-1,1])pole(G,p,d,d*(p.w+.336),true)
  }
 }else if(!bridge){
  const pts=lamps[id]?.[i];
  if(pts)for(const [m,offset]of pts){
   const p=tween(a,b,a.m+m);
   if(Math.abs(offset)>p.w+.36)pole(G,p,Math.sign(offset),offset,false);
  }
 }
}
