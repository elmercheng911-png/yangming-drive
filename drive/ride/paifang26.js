// 五開間天下為公牌坊，前方沿 +Z，柱腳在原有石坪上。
// Ratios from frontal photographs. span is the distance between outer column axes.
import {Vector3 as V} from '../vendor/three.module.min.js';
const stone=0xe5e4dd,light=0xf0eee6,recess=0xc4c4bc,trim=0xd7d6cb;
const sides=[-1,1],gold=0xc67d31;
export function paifang(d,span=24){
 const scale=span/24;
 const Y=y=>4.58+scale*y,Z=z=>-1.30+scale*z;
 const box=(c,x,y,z,w,h,t,k='box',a=0,b=0)=>d.piece(c,x*scale,Y(y),Z(z),w*scale,h*scale,t*scale,k,a,b);
 const p=(x,y,z)=>new V(x*scale,Y(y),Z(z));
 const line=(c,a,b,r,k='rib')=>d.rod(c,a,b,r*scale,k);
 // Small carved disks with a central relief, on the face of the stone bands.
 function disk(x,y,z,r){
  const side=Math.sign(z);
  box(trim,x,y,z,r*2,.053,r*2,'wheel',Math.PI/2);
  box(stone,x,y,z+.026*side,r*1.72,.035,r*1.72,'wheel',Math.PI/2);
  box(light,x,y,z+.033*side,r*.82,.07,r*.82,'orb');
 }
 const posts=[3.00,7.94,12];
 for(let k=0;k<3;k++)for(const s of sides){
  const x=s*posts[k],H=[10.46,9.88,9.27][k];
  box(stone,x,(H-1.67)/2,0,.86,H-1.67,.86);
  // Plinth profile and paired scroll-shaped support slabs (抱鼓石).
  for(const [y,w,h,t,c] of [[.09,1.62,.21,3.8,trim],[.25,1.54,.14,3.69,light],
     [.45,1.41,.29,3.5,stone],[.65,1.49,.15,3.66,recess],[.814,1.63,.187,3.86,light]])
   box(c,x,y,0,w,h,t);
  for(const j of sides){
   for(const [y,h,z] of [[.99,.17,1.69],[1.18,.26,1.55],[1.46,.31,1.45],[1.82,.48,1.32],[2.19,.3,.99],[2.45,.27,.84],[2.71,.28,.69]])
    box(stone,x,y,j*(z+.38)/2,.56,h,z-.38);
   line(stone,p(x-.285,1.75,j*1.15),p(x+.285,1.75,j*1.15),.74,'wheel');
   for(const k of sides)line(light,p(x+k*.275,1.75,j*1.15),p(x+k*.33,1.75,j*1.15),.49,'round');
  }
  // Columns rise past the eaves to drum-shaped carved capitals.
  for(const [dy,w,h,c] of [[1.69,1.05,.13,light],[1.49,.84,.33,stone],[1.32,.99,.13,trim],
   [1.19,1.18,.15,light],[1.07,1.1,.105,recess],[.561,.834,1.055,stone],[.05,.79,.107,light]])
   box(c,x,H-dy,0,w,h,w,'wheel');
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){
   const a=(i+j*.5)*Math.PI/4;
   box(j?trim:stone,x+.398*Math.sin(a),H-.31-j*.46,.398*Math.cos(a),.31,.335,.078,'orb',0,a);
  }
 }
 function canopy(x,h,w){
  const half=w/2+.065;
  const count=2*Math.round(w/.54);
  const surface=(i,q,s)=>{
   const u=i*2/count-1;
   return p(x+half*u,h+.37*q*q+.11*q+.12*u**6,s*.89*(1-q));
  };
  for(const s of sides){
   for(let i=0;i<count;i++){
    const a=surface(i,0,s),b=surface(i+1,0,s);
    for(let j=0;j<2;j++){
     const A=surface(i,j/2,s),B=surface(i+1,j/2,s),C=surface(i+1,(j+1)/2,s),D=surface(i,(j+1)/2,s);
     d.tile(A,B,C,D,0x27736a);
     line(0x47958a,A,D,.105,'round');
    }
    line(0x2e655b,a,b,.099);
    box(0x437d73,(a.x+b.x)/2/scale,(a.y-4.58)/scale-.026,s*.882,.152,.102,.152,'orb');
    box(light,(a.x+b.x)/2/scale,(a.y-4.58)/scale-.135,s*.753,.116,.118,.33);
   }
   // Yellow glazed ridge end returns and the stepped rake at the column.
   const at=(u,v,t)=>p(x+s*(half-u),h+v,t);
   line(gold,at(.52,.528,0),at(.03,.64,0),.163,'round');
   line(gold,at(.03,.64,0),at(.01,.798,0),.12,'round');
   for(const j of sides)line(gold,at(.052,.604,0),at(.052,.182,j*.93),.144,'round');
  }
  box(0xb27238,x,h+.444,0,w-.19,.153,.26);
  box(0xd89948,x,h+.558,0,w-.21,.091,.19);
  box(trim,x,h-.096,0,w-.39,.176,1.35);
 }
 for(const j of [-2,-1,0,1,2]){
  const k=Math.abs(j),b=posts[k],a=k?posts[k-1]:-posts[0];
  const w=b-a,x=(a+b)/2*Math.sign(j),h=[7.84,7.39,6.95][k];
  canopy(x,h,w);
  // The beams are separated by a real strip of daylight.
  for(const y of [h-.65,h-1.64]){
   box(stone,x,y,0,w-.78,.807,.563);
   for(const s of sides){
    box(light,x,y+s*.385,0,w-.75,.078,.683);
    for(const i of sides)disk(x+i*(w*.5-.988),y,s*.281,k===2?.237:.297);
    if(k||y<h-1)box(light,x,y,s*.282,w*.284,.421,.065);
   }
  }
  box(trim,x,h-1.165,0,w*.17,.325,.396);
  for(const s of sides){
   // Scalloped stone spandrels under the lintel and staggered eave blocks.
   for(let i=0;i<5;i++){
    const dx=.484+i*.16*w/5,H=.15+.405*(1-i/4);
    box(stone,x+s*(w/2-dx),h-2.035-H/2,0,w*.032+.037,H,.386);
   }
   for(let i=0;i<3;i++){
    box(light,x+s*(w/2-.62),h-.33+.08*i,0,.42+.122*i,.098,.82+.208*i);
   }
  }
 }
 // Inscription faces the road and is read from right to left.
 box(light,0,7.02,.38,2.47,1.11,.25);
 for(const s of sides)box(trim,0,7.02+.532*s,.407,2.553,.09,.328);
 d.plaque(.03*scale,Y(7.018),Z(.517)-.066,2.314*scale,.788*scale,'公為下天','#eeeae0','#ab802e');
}

// Viewed from Zhishan Rd the left lion has a cub and the right a ball.
export function guardianPair(d,half=6.4,z=-15,floor=4.58){
 const c=0x676257,shadow=0x433f37,high=0x807868;
 for(const s of sides){
  function put(color,x,y,dz,w,h,t,k='orb',pitch=0){
   d.piece(color,s*(half+x),floor+y,z+dz,w,h,t,k,pitch);
  }
  // Carved rectangular pedestal and dark sculpture bed.
  put(stone,0,.67,0,2.06,1.345,2.34,'box');
  for(const sy of sides){
   put(light,0,.67+.591*sy,0,2.13,.156,2.425,'box');
   put(light,sy*.972,.67,1.165,.127,1.088,.087,'box');
   for(const sx of sides)for(let i=0;i<4;i++){
    put(light,sx*i*.11,.67+sy*(.342-i*.097),1.183,.168,.128,.083);
    put(light,sx*(.851-i*.071),.67+sy*(.198+i*.067),1.18,.123,.163,.079);
   }
  }
  put(0x878176,0,1.397,0,1.786,.141,2.00,'box');
  put(c,0,2.151,-.027,1.152,1.114,1.405);
  put(c,0,2.406,.281,1.281,.793,.908);
  for(const i of sides){
   put(c,i*.459,1.94,-.32,.602,.911,.887);
   put(c,i*.515,2.275,.408,.505,.71,.574);
   put(c,i*.44,1.972,.59,.357,.728,.426,'orb',-.154);
   put(high,i*.497,1.565,-.212,.375,.227,.593);
   const paw=i===1?1.569:1.874;
   put(c,i*.44,paw,.697,.45,.26,.459);
   for(let j=-1;j<=1;j++)put(high,i*.444+j*.121,paw-.018,.878,.139,.18,.185);
  }
  put(c,0,2.92,.333,1.067,.923,.925);
  for(let i=0;i<13;i++){
   const a=i*Math.PI*2/13;
   put(i%2?c:high,.51*Math.cos(a),2.942+.43*Math.sin(a),.254,.275,.302,.321);
  }
  put(shadow,0,2.783,.758,.693,.157,.241);
  put(high,0,2.697,.737,.705,.108,.278);
  for(const i of sides){
   put(shadow,i*.246,3.028,.735,.194,.105,.122);
   put(high,i*.24,3.123,.694,.442,.146,.246);
   put(high,i*.136,2.898,.781,.334,.231,.295);
   put(high,i*.472,3.226,.364,.236,.19,.232);
  }
  put(c,0,2.985,.862,.236,.158,.18);
  put(shadow,0,2.481,.728,.374,.16,.101);
  put(high,0,2.314,.771,.248,.287,.194);
  put(c,-.45,1.625,.721,.441,.422,.437);
  if(s<0){
   put(high,-.391,1.749,.833,.289,.316,.295);
   put(shadow,-.378,1.749,.959,.158,.087,.098);
   for(const i of sides)put(c,-.389+i*.117,1.797,.836,.102,.137,.153);
  }else for(let i=0;i<6;i++){
   put(high,-.45+.123*Math.cos(i*Math.PI/3),1.625+.123*Math.sin(i*Math.PI/3),.915,.084,.084,.066);
  }
 }
}
