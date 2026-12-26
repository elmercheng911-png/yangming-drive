import * as T from '../../vendor/three.module.min.js';
const {PI,hypot,atan2,sin,cos,round,max,min}=Math;
// Minamisanriku Hotel Kanyo sits on the edge of a bluff. The front desk
// is at street level while the seaward facade continues well below it.
export function kanyo(d,g,v,wall){
 const [x,z,,,angle,,s]=v,Y=g.route[round(s/3.3)][1]-.235;
 const {begin,choose,face,put,bar,at,sign}=d;
 const cream=0xdad1c2,rose=0xc3a69c,silver=0xb7bdba,edge=0x595f63,metal=0x717778,glass=0xaebec2;
 const P=[];
 for(let i=0;i<wall.length;i+=2)P.push(new T.Vector2(wall[i],wall[i+1]));
 begin(x,Y,z,angle);
 const h=7.61;
 for(const tri of T.ShapeUtils.triangulateShape(P,[])){
  face('box',0x978e86,tri.map(i=>[P[i].x,Y+h,P[i].y,0,0]));
 }
 for(let j=0;j<P.length;j++){
  const a=P[j],b=P[(j+1)%P.length],U=b.x-a.x,V=b.y-a.y,L=hypot(U,V);
  const X=(a.x+b.x)/2,Z=(a.y+b.y)/2;
  begin(X,Y,Z,atan2(V,U));
  const sea=U*cos(angle)+V*sin(angle)<-.5;
  const fore=(X-x)*cos(angle)+(Z-z)*sin(angle);
  const tint=sea?0xdcd4c4:fore>13?0xcdafa1:cream;
  face('wall',tint,[[a.x,Y-23,a.y,0,0],[b.x,Y-23,b.y,L/10,0],[b.x,Y+h,b.y,L/10,5],[a.x,Y+h,a.y,0,5]]);
  for(let i=sea?-5:0;i<2;i++){
   put(0xe6ded2,0,i*3.74+.13,.076,L+.11,.279,.309);
   if(L<3.4)continue;
   const n=max(1,round(L/(sea?3.45:4.8)));
   const span=L/n;
   for(let k=0;k<n;k++){
    const px=(k+.5)*span-L/2;
    put(edge,px,i*3.74+2.11,.1,span*.81,sea?1.94:1.62,.126);
    put(glass,px,i*3.74+2.11,.176,span*.77,sea?1.83:1.51,.07,'glass');
    put(metal,px,i*3.74+1.26,.245,span*.84,.098,.338);
   }
  }
  put(0xe8e0d2,0,h-.1,.06,L+.18,.435,.408);
  if(sea||L<4.3)continue;
  choose(1);
  for(let i=0;i<16;i++)put(rose,0,.25+.46*i,.031,L,.039,.046);
  for(let j=0;j<=round(L/5);j++)put(0xe4d8cd,(j/round(L/5)-.5)*L,h*.5,.234,.378,h,.556);
 }
 begin(x,Y,z,angle);
 // Set-back upper guest wing. Deep projecting frames on the top storey.
 const tower=(cx,cz,w,depth,front,k)=>{
  const p=at(cx,0,cz);
  begin(...p,angle+k);
  put(cream,0,h+5.604,0,w,11.51,depth);
  const f=depth/2;
  for(let j=0;j<3;j++){
   const py=h+1.94+j*3.68,n=round(w/3.79);
   for(const side of [-1,1]){
    put(0xe6dfd4,0,py-1.75,side*(f+.068),w+.28,.41,.487);
    for(let i=0;i<n;i++){
     const px=w*((i+.5)/n-.5);
     put(j===2?0x444747:0x948782,px,py,side*(f+.182),3.17,j===2?2.32:1.99,.392);
     put(glass,px,py,side*(f+.401),2.92,j===2?2.04:1.86,.072,'glass');
     if(side>0&&j===2){
      put(0x393f40,px,py+1.17,f+.504,3.236,.137,.594);
      for(const dir of [-1,1])put(edge,px+dir*1.529,py,f+.458,.117,2.28,.39);
     }
    }
   }
  }
  put(0xe5ded4,0,h+11.417,0,w+.37,.424,depth+.48);
  if(front){
   put(0xd8d5cb,3,h+12.869,3.53,18.28,3.13,6.73);
   sign('Kanyo',3,h+12.912,6.943,17.394,2.976,'#f8f8f2','#bd2730');
  }
  begin(x,Y,z,angle);
 };
 tower(-27,9.23,63.79,14.1,true,-.186);
 tower(16.48,7.28,26.2,16.48,false,.188);
 // Forecourt slab, double-height lobby and mullions.
 put(0x817e78,-11.37,-3.11,29.06,85.7,6.138,12.14);
 put(0x56483d,-10.73,3.456,23.07,27.38,6.927,5.2);
 for(let j=0;j<14;j++){
  const cx=-10.73+(j-6.5)*1.935;
  for(let k=0;k<2;k++)put(glass,cx,1.696+k*3.286,25.711,1.921,3.221,.051,'glass');
  put(metal,cx+.961,3.335,25.791,.078,6.672,.152);
 }
 put(cream,-10.73,6.851,25.83,27.52,.644,.688);
 put(rose,-10.73,3.294,25.76,27.46,.21,.415);
 for(const dir of [-1,1])put(cream,-10.73+dir*13.54,3.458,25.92,.941,7,.941);
 // Curved silver entrance canopy, with standing seams, arched fascia
 // and paired round columns. Columns sit outside the active drive.
 const span=9,centre=-10.73,D=10.19;
 const arch=u=>4.54+2.13*cos(PI*.5*u/span);
 for(let j=0;j<30;j++){
  const u=span*(2*j/30-1),v=span*(2*(j+1)/30-1),a=arch(u),b=arch(v);
  const vertex=(x,y,z)=>[...at(centre+x,y,25.1+z),x/4,z/5];
  face('box',j%3===0?0xb2b8b8:0xc1c5c5,[vertex(u,a,0),vertex(u,a,D),vertex(v,b,D),vertex(v,b,0)]);
  face('box',silver,[vertex(u,a-.455,D),vertex(v,b-.455,D),vertex(v,b,D),vertex(u,a,D)]);
  face('box',0x85888a,[vertex(u,a-.455,0),vertex(u,a-.455,D),vertex(v,b-.455,D),vertex(v,b-.455,0)]);
  bar(edge,[centre+u,a-.467,35.29],[centre+v,b-.467,35.29],.079);
  bar(0xd9d9d3,[centre+u,a+.01,35.29],[centre+v,b+.01,35.29],.058);
  bar(0x9b9f9d,[centre+u,a,25.1],[centre+u,a,35.29],.038);
 }
 for(const dir of [-1,1]){
  const px=centre+8.25*dir;
  for(let j=0;j<2;j++){
   const pz=27.41+j*6.34;
   put(silver,px,2.257,pz,.541,4.626,.541,'metal');
   put(0x6c6964,px,.39,pz,.68,.78,.68,'tube');
   put(0xb9b7b0,px,4.45,pz,.789,.256,.789,'tube');
  }
 }
 put(0x463d35,centre,4.121,25.943,5.643,1.051,.137);
 sign('Hotel Kanyo',centre,4.121,26.027,5.481,.929,'#f5f3ed','#b32629');
 for(let j=-2;j<=2;j++)for(let k=0;k<3;k++){
  put(0x696e6e,centre+j*3.18,arch(j*3.18)-.515,27.5+3.05*k,.412,.088,.412,'metal');
  put(0xe4daba,centre+j*3.18,arch(j*3.18)-.569,27.5+3.05*k,.312,.03,.312,'tube');
 }
 for(let k of [-1,1]){
  const px=centre+k*1.069;
  put(0x303335,px,1.54,25.946,2.149,3.02,.255);
  put(0xaec2c9,px,1.54,26.091,2.043,2.902,.05,'glass');
  put(0x797a70,px,1.204,26.117,2.098,.105,.059);
  put(0xaba491,px-k*.907,1.291,26.164,.04,.579,.04,'metal');
 }
 for(let j=0;j<5;j++)put(0xd0c9be,2.61+j*3.51,.011,32.372,.09,.029,4.921);
 const plants=[[-23.51,32.22,2.04],[-21.63,33.24,1.29],[-25.61,31.54,1.45],[-23.87,34.01,1.16],[.21,33.71,1.28]];
 for(const [px,pz,r] of plants){
  put(0x665a40,px,.64,pz,.23,1.31,.24,'trunk');
  for(let k=0;k<7;k++){
   const a=2*PI*k/7;
   put(k%2?0x455a2b:0x4a6234,px+sin(a)*r*.38,1.17+r*.6,pz+cos(a)*r*.38,r*1.31,r*1.52,r*1.31,'green');
  }
  put(0x516c3b,px,1.21+r,pz,r*1.67,r,r*1.68,'green');
 }
}
