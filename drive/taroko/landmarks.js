import {fleet} from '../garage/traffic26.js';
// TWD97 TM2-121, e−310000, 2680000−n. Map positions © OpenStreetMap contributors,
// architectural interpretations from Hualien Cultural Affairs Bureau and Taroko NP.
// Local +Z faces the approach, X points to the traveller's right. Metres.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
const {PI,cos,sin,max,min,hypot,atan2,abs}=Math,tau=2*PI;
const sides=[-1,1],seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const red=0xac3221,redDark=0x6c271c,tile=0xd89840,ochre=0xb76b25,
      lime=0xd9d7cb,shadow=0xa39e91,blue=0x26506a,green=0x2b7567,gold=0xf3c867;
const pull=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
function workshop(origin,material){
 const xyz=[],rgb=[],indices=[],swatches=new Map();
 let dx=0,dy=0,dz=0,yaw=0,co=1,si=0;
 function frame(x,y,z,a){
  dx=x-origin.position.x;dy=y-origin.position.y;dz=z-origin.position.z;
  yaw=a;co=cos(a);si=sin(a);
 }
 const local=([x,y,z])=>[dx+x*co-z*si,dy+y,dz+x*si+z*co];
 function face(color,...pts){
  if(!swatches.has(color))swatches.set(color,new T.Color(color));
  const {r,g,b}=swatches.get(color),base=xyz.length/3;
  for(const p of pts){xyz.push(...local(p));rgb.push(r,g,b)}
  for(let k=2;k<pts.length;k++)indices.push(base,base+k-1,base+k);
 }
 function box(x,y,z,w,h,d,c){
  const pts=seq(8,i=>[x+((i&1)-.5)*w,y+((i>>2)-.5)*h,z+(((i>>1)&1)-.5)*d]);
  for(const ring of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[1,5,7,3],[0,2,6,4]])face(c,...ring.map(i=>pts[i]));
 }
 function bar(a,b,r,c,n=5,t=r,cap=false){
  const d=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
  const u=new T.Vector3(0,abs(d.y)>.97?0:1,abs(d.y)>.97?1:0).cross(d).normalize();
  const v=d.clone().cross(u),ring=(p,s)=>seq(n,i=>new T.Vector3(...p)
   .addScaledVector(u,s*cos(tau*(i+.5)/n)).addScaledVector(v,s*sin(tau*(i+.5)/n)).toArray());
  const lo=ring(a,r),hi=ring(b,t);
  for(let i=0;i<n;i++){const j=(i+1)%n;face(c,lo[i],lo[j],hi[j],hi[i])}
  if(cap)face(c,...hi);
 }
 function post(x,z,b,h,r,c,n=8,t=r,cap=false){bar([x,b,z],[x,b+h,z],r,c,n,t,cap)}
 function plaque(label,x,y,z,w,h,ink='#f6dc8a',bg='#211e20',flip=false,kind=''){
  const c=document.createElement('canvas'),W=c.width=mobile?512:1024,H=c.height=Math.round(W*h/w);
  const u=c.getContext('2d');u.fillStyle=bg;u.fillRect(0,0,W,H);
  const n=label.length,b=W/n;
  u.textAlign='center';u.textBaseline='middle';
  u.font='bold '+Math.min(H*.85,b*.82)+'px "DFKai-SB","BiauKai","Noto Serif TC",serif';
  for(let i=0;i<n;i++){
   if(kind==='grid'){
    u.fillStyle='#542c27';u.fillRect(i*b,0,6,H);u.fillRect((i+1)*b-6,0,6,H);
    u.fillStyle='#c19351';u.fillRect(i*b+8,4,b-16,H-8);u.fillStyle=bg;u.fillRect(i*b+11,7,b-22,H-14);
   }
   u.fillStyle=ink;u.fillText(label[i],b*(i+.5),H*.535,b*.94);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex,roughness:.69,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  plate.position.set(...local([x,y,z]));plate.rotation.y=(flip?PI:0)-yaw;plate.receiveShadow=true;
  origin.add(plate);
 }
 function lion(x,y,z,dir=1){
  box(x,y+.5,z,.92,1,1.1,shadow);
  for(const h of [.04,.22,.89,1.03])box(x,y+h,z,1.02,.115,1.19,lime);
  const base=y+1.085,front=z+dir*.17;
  post(x,z-dir*.1,base,.6,.4,lime,8,.23);
  post(x,front,base+.43,.36,.34,lime,9,.31,true);
  post(x,z+dir*.396,base+.478,.17,.188,0xc6c6be,6,.19,true);
  for(const s of sides){
   post(x+s*.18,z+dir*.28,base,.43,.132,lime,6,.096);
   box(x+s*.18,base+.07,z+dir*.395,.23,.14,.22,lime);
   post(x+s*.23,front,base+.73,.13,.118,lime,6,.056,true);
   box(x+s*.13,base+.71,z+dir*.45,.079,.082,.065,shadow);
  }
 }
 // Hip roof with swept eaves, concave tile planes and ridge caps.
 function roof(x,y,z,w,d,h,detail=false,c=tile){
  const n=detail?12:6,layers=detail?4:2,run=w/2,depth=d/2;
  const top=max(.08,run-depth*1.13);
  for(const s of sides){
   const p=(u,t)=>[x+u*(run+(top-run)*t),y+h*(.55*t+.45*t*t+.204*(1-t)*u**4),z+s*depth*(1-t)];
   for(let i=0;i<n;i++){
    const a=i*2/n-1,b=(i+1)*2/n-1;
    for(let j=0;j<layers;j++){
     const t=j/layers,k=(j+1)/layers;
     face(c,p(a,t),p(b,t),p(b,k),p(a,k));
    }
    const l=p(a,0),r=p(b,0);
    face(ochre,l,r,[r[0],r[1]-.13,r[2]],[l[0],l[1]-.13,l[2]]);
    face(redDark,[l[0],l[1]-.13,l[2]],[r[0],r[1]-.13,r[2]],
     [x+b*(run-.34),y-.18,z+s*(depth-.32)],[x+a*(run-.34),y-.18,z+s*(depth-.32)]);
    if(detail)for(let k=0;k<4;k++){
     const u=a+(b-a)*k/4;
     for(let j=0;j<layers;j++)bar(p(u,j/layers),p(u,(j+1)/layers),.043,0xe5a94a,4);
    }
   }
   for(let j=0;j<layers;j++){
    const t=j/layers,b=(j+1)/layers;
    const edge=(u,t)=>[x+s*(run+(top-run)*t),y+h*(.55*t+.45*t*t+.204*(1-t)*u**4),z+u*depth*(1-t)];
    for(let i=0;i<4;i++){
     const u=i*.5-1;
     face(c,edge(u,t),edge(u+.5,t),edge(u+.5,b),edge(u,b));
    }
    for(const e of sides)bar(edge(e,t),edge(e,b),.108,ochre,6);
   }
   const corner=x+s*top;
   bar([corner,y+h,z],[corner+s*.24,y+h+.35,z],.153,ochre,6,.095,true);
   if(detail)for(const e of sides)post(x+e*(run-.1),z+s*(depth-.08),y+h*.19,.25,.105,ochre,5,.045,true);
  }
  box(x,y+h,z,2*top+.24,.192,.216,ochre);
  box(x,y-.12,z,w-.54,.2,d-.4,redDark);
 }
 function pavilion(x,y,z,r,n=6,color=tile){
  post(x,z,y-1.2,1.3,r,shadow,n,r,true);
  post(x,z,y+.04,.17,r*1.04,lime,n,r*1.04,true);
  const eave=y+r*1.29;
  const at=(i,h,w)=>[x+w*cos(tau*i/n),h,z+w*sin(tau*i/n)];
  for(let i=0;i<n;i++){
   const [u,,v]=at(i,y,r*.86);post(u,v,y+.21,eave-y-.16,.133,red);
   bar(at(i,eave,r*.86),at(i+1,eave,r*.86),.19,green,4);
   bar(at(i,y+.99,r*.95),at(i+1,y+.99,r*.95),.077,lime,4);
   const peak=[x,eave+r*1.04,z],rim=j=>at(j,eave+r*(.16+.15*cos(tau*j)),1.27*r);
   const bend=j=>at(j,eave+.45*r,.71*r);
   for(let k=0;k<2;k++){
    const m=i+k*.5;
    face(color,rim(m),rim(m+.5),bend(m+.5),bend(m));
    face(color,bend(m),bend(m+.5),peak);
   }
   bar(rim(i),bend(i),.094,ochre);bar(bend(i),peak,.094,ochre);
  }
  post(x,z,eave+r*1.04,.46,.157,gold,6,.023,true);
 }
 function finish(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,material);mesh.name=origin.name;
  mesh.receiveShadow=true;mesh.castShadow=!mobile&&geo.boundingSphere.radius<130;
  origin.add(mesh);
 }
 return {face,box,bar,post,plaque,roof,pavilion,lion,frame,finish};
}
function arch(kit,half){
 const {box,bar,post,plaque,roof,lion}=kit,m=half+.73,side=3.36;
 for(const s of sides){
  // The outside bay stands on the riverbank, below the edge of the carriageway.
  box(s*(m+.5*side),-4.08,.06,side+1.08,8,5.96,shadow);
  box(s*(m+.5*side),-.091,.06,side+1.18,.23,6.14,lime);
  for(const k of [0,1]){
   const x=s*(m+k*side),h=k?5.74:7.87,r=k?.32:.426;
   box(x,.02,0,2*r+.24,.87,2.68,lime);
   for(const e of sides){
    box(x,.74,e*.66,2*r+.095,1.01,.54,lime);
    bar([x,1.41,e*.48],[x,.46,e*1.08],.34,lime,4);
   }
   post(x,0,.36,h,r,red,12);
   for(const t of [.39,.51,h-.49,h-.26])post(x,0,t,.106,r+.051,t<1?shadow:blue,12);
   for(const t of [h-.83,h-.34])box(x,t,0,2*r+.21,.19,1.06,green);
  }
  const a=s*(m+.5*side);
  box(a,4.66,0,side,.32,.625,redDark);
  box(a,5.21,0,side,.79,.41,blue);
  box(a,5.61,0,side,.16,.91,green);
  for(let j=0;j<5;j++){
   const x=a+(j-2)*.52;
   box(x,5.83,0,.29,.38,1.446,red);
   box(x,6,0,.441,.18,1.784,green);
  }
  roof(a,6.25,0,side+1.05,2.73,.93,true);
 }
 box(0,5.61,0,2*m,.46,.64,blue);
 box(0,6.47,0,2*m,1.29,.49,red);
 box(0,7.33,0,2*m,.445,.64,blue);
 for(const s of sides){
  for(const h of [5.61,7.33]){
   for(const k of sides)box(0,h+k*.188,s*.341,2*m-.61,.049,.055,gold);
   // Paired gilded scrolls converge at the centre pearl.
   for(const dir of sides){
    const front=i=>[dir*(.25+(m-.78)*i/32),h+.093*sin(i*PI/4),s*.346];
    for(let i=0;i<32;i++)bar(front(i),front(i+1),.036,0xdaae5d,4);
   }
   box(0,h,s*.361,.182,.178,.05,0xe05e29);
  }
  for(const k of sides)box(k*(m-.87),6.47,s*.271,.61,1.18,.057,green);
  plaque('路公貫橫西東',0,6.47,s*.26,min(2*m-2.52,8.57),1.27,'#ffd477','#201e1e',s<0,'grid');
 }
 for(let i=-8;i<=8;i++){
  const x=i*m/8;
  box(x,7.65,0,.29,.26,1.13,redDark);box(x,7.83,0,.49,.18,1.69,green);
  box(x,8.035,0,.33,.25,2.22,red);box(x,8.21,0,.59,.13,2.53,blue);
 }
 roof(0,8.48,0,2*m+2.41,3.91,1.62,true);
 lion(m+side,.04,2.01);
}

function hualien({box,bar,face,post,plaque}){
 const timber=0xb78152,ash=0xc8c2b5,roof=0xc3bbb0,trim=0xf7e9d7;
 box(0,-1.72,2,130,3.4,95,0xb9b3a4);
 box(0,4,-16,94,9.2,24,0x78898a);
 box(0,8.86,-16,95,.47,25,ash);
 for(let i=-21;i<=21;i++){
  const x=i*2.16;
  box(x,4.14,-3.94,1.95,7.7,.36,i%5?0x364f57:0x446065);
  box(x,4.72,-3.67,2.1,.145,.18,ash);
  box(x-1,4.2,-3.65,.114,7.8,.15,0x887c72);
 }
 box(0,4.64,-1.17,28,.46,6.25,ash);
 plaque('花蓮車站   HUALIEN',0,6,-3.32,20.1,2.1,'#f5f3e4','#314649');
 // Flowering canopy. The four-sided rafts share curved boundaries, with
 // glulam ribs springing out from concrete column heads.
 for(let row=0;row<2;row++)for(let col=-2;col<=2;col++){
  const x=col*18,z=row*18+4;
  const h=(u,v)=>11.16+1.24*(u*u+v*v)+1.38*(.5*v+row-.5);
  const p=(u,v,t=0)=>[x+u*9,h(u,v)+t,z+v*9];
  post(x,z,-.25,6.31,.69,ash,10,.92);
  post(x,z,5.9,1.2,.94,0x87563d,10,1.23,true);
  const n=mobile?4:6;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const u=i*2/n-1,v=j*2/n-1,a=u+2/n,b=v+2/n;
   face(roof,p(u,v),p(a,v),p(a,b),p(u,b));
   face((i+j)%2===1?0xc89967:0xc38b53,p(u,v,-.24),p(u,b,-.24),p(a,b,-.24),p(a,v,-.24));
  }
  for(const s of sides){
   for(let i=0;i<n;i++){
    const t=2*i/n-1,k=t+2/n;
    if(s>0||col===-2)bar(p(s,t,-.18),p(s,k,-.18),.28,trim,4);
    if(s>0||row===0)bar(p(t,s,-.18),p(k,s,-.18),.28,trim,4);
   }
   for(const k of [-1,0,1]){
    for(const [u,v] of k===0?[[s,k],[k,s]]:[[s,k]]){
     bar([x+u*.54,6.37,z+v*.54],p(u*.59,v*.59,-.45),.32,timber,5,.24);
     bar(p(u*.59,v*.59,-.45),p(u,v,-.28),.258,timber,5,.183);
    }
   }
   for(const i of [-.66,-.33,0,.33,.66])bar(p(i,0,-.35),p(i,s,-.35),.115,0x895831,4);
  }
 }
 // Vertical sunbreakers around the ticket office.
 box(42,6.1,4,20,12.4,17,0x637575);
 box(42,12.42,4,21,.49,17.6,ash);
 for(let i=0;i<=17;i++)box(32.1+i*1.16,6.2,13.03,.43,12.38,1.22,i%3?ash:lime);
 for(const s of sides){
  box(s*34,.18,36,29,.5,3.3,shadow);
  box(s*34,.67,36,28.5,.55,2.92,0x607447);
  for(let j=0;j<4;j++){
   const x=s*(20+j*8);
   post(x,38,0,4.41,.102,0x767d7c);post(x,38,4.4,.33,.34,trim,8,.27,true);
  }
 }
}

function cimu({box,bar,post,plaque,lion},half){
 const vermilion=0xc83529,border=0x8c2922,eye=0xf0e6cb,m=half+.92;
 // One transverse portal, two steel legs, a stay down to each end of each girder.
 box(0,17.71,0,2*m,1.92,1.68,vermilion);
 box(0,16.69,0,2*m,.12,1.91,border);
 for(const s of sides){
  plaque('橋母慈',0,17.69,s*.852,5.12,1.56,'#fff7eb','#c83529',s<0);
  const x=m*s;
  box(x,-1.59,0,1.74,4.22,3.68,shadow);
  box(x,11.41,0,1.458,22.74,2.06,vermilion);
  for(const y of [1.06,4.6,9.3,16.7,18.71,22.53])box(x,y,0,1.50,.093,2.123,border);
  box(x,22.83,0,1.679,.22,2.38,border);
  for(const d of sides){
   // Approach tangent offsets at the east abutment bend south before the deck.
   const sideShift=d>0?-.46:.19,anchor=x+s*.18+sideShift;
   const start=[x,21.53,d*.701],end=[anchor,.22-.155*d,d*63.4];
   bar(start,end,.166,vermilion,8);
   bar(start,pull(start,end,.044),.32,border,8,.238);
   bar(pull(start,end,.947),end,.249,border,8,.35);
   box(anchor,-.27-.155*d,d*63.4,1.28,1.91,3.53,vermilion);
   box(x,10.8,d*1.047,1.21,18.4,.042,0xd13a2b);
   for(const side of sides){
    box(x+side*.61,10.85,d*1.096,.065,19.2,.095,border);
    for(let j=0;j<9;j++)box(x+side*.61,2.11+j*2.17,d*1.162,.073,.052,.053,eye);
   }
   const pedestal=(half+1.02)*s+(d>0?-.82:.18);
   box(pedestal,-1.03-.16*d,d*66,1.09,2.15,1.19,shadow);
   lion(pedestal,.048-.16*d,d*66,d);
  }
  box((half+.05)*s,-1.43,0,1.04,2.08,134.6,border);
  for(let j=-8;j<=8;j++)box((half+.19)*s,-1.41,8*j,.92,2.17,.26,vermilion);
 }
}
function frogRock({face,post,pavilion}){
 // Marble layers under the Lanting, on the south side of the deck.
 const sizes=[[9.45,-57,-1],[8.4,-7,-.79],[6.61,-4.11,-.69],[7.12,-2.98,-.85],
  [5.97,-1.11,-.22],[6.19,-.29,-.14],[6.55,.1,-.32],[5.94,.63,-.16],
  [6.35,1.63,-.56],[6.24,1.83,-.56],[6.56,2.43,-.96],[5.55,3.56,-1.12],
  [5.76,3.91,-1.36],[4.52,5.54,-.17],[3.97,6.05,0]];
 const n=24,levels=sizes.map(([r,h,d],k)=>seq(n,i=>{
  const a=i*tau/n,v=r*(1+.18*sin(4*a+.47)+.06*sin(i*4.41)+.049*sin(i*3.28+k*5.6));
  const shift=.74*cos(a)-.51*sin(3*a+.193*k)+.132*sin(4.15*i+k);
  return [min(7.32,v*cos(a)+d),h+(k===sizes.length-1?0:shift),1.16*v*sin(a)-1.41*sin(a*2)];
 }));
 const slate=[0x797e76,0x555957,0x5c605a,0x70746d,0x626460,0x93968f,
  0x5f655e,0x80817a,0x5b605e,0x9a9f98,0x717672,0x565c53,0x767970,0x56604e,0x4d5642];
 for(let k=1;k<levels.length;k++)for(let i=0;i<n;i++){
  const j=(i+1)%n,a=levels[k-1],b=levels[k];
  const c=slate[k],M=(i+2*k)%6;
  face(M===1?c-0x0c0b0a:c,a[i],a[j],b[j]);
  face(M===3?c+0x090b08:c,a[i],b[j],b[i]);
  if(k>2&&k<14&&M<3){
   const bump=[.31*cos(i*tau/n),.041,.43*sin(i*tau/n)];
   const p=pull(a[i],b[i],.57).map((q,j)=>q+bump[j]);
   face(0x555751,p,a[i],a[j]);face(0x888b81,p,a[j],b[i]);
  }
 }
 face(0x56604b,...levels.at(-1));post(0,0,5.59,.66,3.27,0x938f81,10,3.14,true);
 pavilion(0,6.31,0,2.55,6,0x9e7435);
}
function suspension({box,bar},length,width,drop,tower,c){
 box(0,-.284,0,width,.536,length,0x70594c);
 const n=mobile?20:40;
 for(const s of sides){
  const x=s*width*.53;
  for(const end of sides){
   const z=end*(length*.5);
   box(x,tower*.43-1,z,.68,tower*1.16+2,1.02,c);
   box(x,-7.93,z,1.91,15.94,3.4,shadow);
   const backstay=tower<10&&end>0?1.24:13;
   bar([x,tower,z],[x,-.2,z+end*backstay],.103,0x4c5352,6);
  }
  let prev;
  for(let j=0;j<=n;j++){
   const a=2*j/n-1,z=a*length*.5,h=tower-drop*(1-a*a);
   const pt=[x,h,z];
   if(prev)bar(prev,pt,.108,0x525454,5);
   bar([x,-.19,z],pt,.051,c,4);
   prev=pt;
  }
  for(const y of [.077,.76,1.34])box(x,y,0,.083,.103,length,c);
  box(x,-.275,0,.137,.63,length,c);
  box(0,tower*.81,s*length*.5,width*1.31,.81,.88,c);
 }
}
function pudu({box,bar,post,plaque},length){
 const c=0xc33528;
 box(0,-.37,0,4.82,.69,length,shadow);
 for(const side of sides)box(0,-7.02,side*(length/2-.92),5.21,13.96,2.69,shadow);
 // South landing continues up the slope instead of ending above the scree.
 for(let i=0;i<10;i++){
  box(0,-4.94+.14*i,-length/2-i*.68,4.95,9.87,.75,shadow);
  for(const s of sides)box(s*2.36,.56+i*.14,-length/2-i*.68,.12,1.13,.11,c);
 }
 for(const s of sides)bar([s*2.36,1.14,-length/2],[s*2.36,2.41,-length/2-6.12],.084,c);
 for(const s of sides){
  const x=s*2.36;
  box(x,.68,0,.118,.08,length,c);box(x,1.14,0,.18,.182,length,c);
  for(let j=0;j<=36;j++)box(x,.53,length*(j/36-.5),.135,1.134,.15,c);
  for(const e of sides){
   const z=e*(length/2-8.7);
   box(x,5,z,.77,10.23,.88,c);box(x,-4.6,z,1.18,9.72,2,shadow);
   bar([x,9.4,z],[x,.01,z+e*8.72],.085,c);
   if(s>0)box(0,8.79,e*(length/2-8.7),5.33,.69,.81,c);
  }
  const span=length-17.4;
  const top=t=>[x,2.16+7.24*t*t,span*.5*t];
  for(let j=0;j<20;j++){
   const t=j/10-1;
   bar(top(t),top(t+.10),.112,c);
   bar([x,.01,span*.5*t],top(t),.056,c,4);
  }
 }
 plaque('橋渡普',0,8.79,length/2-8.28,2.06,.614,'#ffefd4','#c33528');
}
function pagoda({post,bar,face}){
 post(0,0,-9,9.5,5.36,shadow,8,5.16,true);
 for(let k=0;k<7;k++){
  const y=.5+k*3.55,r=3.61-k*.18;
  post(0,0,y,3.61,r,lime,8,r-.06,true);
  post(0,0,y+.11,.32,r+.33,0xa64629,8,r+.32,true);
  const p=(j,h,w)=>[w*sin(tau*j/8),y+h,w*cos(tau*j/8)];
  for(let i=0;i<8;i++){
   const c=p(i,0,r*.933);post(c[0],c[2],y+.46,1.84,.391,0x492c28,6);
   const a=p(i+.5,2.43,r+1.2),b=p(i+1.5,2.43,r+1.2),m=p(i+1,2.03,r+1.1);
   const t=p(i+.5,3.55,k===6?.15:r-.12),u=p(i+1.5,3.55,k===6?.15:r-.12);
   face(ochre,a,m,t);face(tile,m,b,u,t);
   bar(a,t,.09,ochre);bar(a,m,.119,red);bar(m,b,.119,red);
   bar(p(i+.5,.14,r),p(i+.5,2.92,r),.11,red);
  }
 }
 post(0,0,25.3,3.75,.38,gold,8,.046,true);
 for(let i=0;i<5;i++)post(0,0,25.57+i*.43,.17,.78-i*.103,ochre,8,.48-i*.088,true);
}

function pagodaHall({box,post,roof}){
 box(0,-5.3,0,38,11.5,32,shadow);
 box(0,.72,0,38.46,.63,32.18,lime);
 box(0,4.11,0,28,7.54,16,lime);
 for(let i=-5;i<=5;i++){
  post(i*2.65,9.22,1,7.3,.316,red);
  box(i*2.65,3.53,8.03,2.1,4.9,.14,redDark);
 }
 roof(0,8.47,0,34,20,4.73);
 roof(0,11.12,0,26,16,4.83);
 for(let k=0;k<=4;k++)box(0,.09+k*.19,16-k*.83,13,.26,.86,lime);
}
function shrine({box,post,bar,roof,face,plaque},root){
 box(0,-9.71,-4,34,19.34,10.46,0x8c8a7e);
 box(0,.02,-1,29,.59,8,lime);
 box(0,2.03,-1.22,9.67,4.48,5.83,redDark);
 for(let i=-2;i<=2;i++){
  box(i*1.92,2,1.721,1.45,3.31,.122,0x51372c);
  post(i*2.26,2.57,.34,3.97,.173,red);
 }
 box(0,4.11,.02,10,.42,6.44,green);
 roof(0,4.48,.04,12.09,7.97,1.95);
 plaque('祠春長',0,4.11,3.26,1.84,.586);
 for(const s of sides){
  roof(10*s,3.28,.21,10.49,3.48,1.46);
  box(s*10,2.83,.09,10,.44,1.85,blue);
  for(let j=0;j<5;j++)post(s*(5.59+j*2.1),1.16,.32,2.41,.182,red);
  box(s*10,-9.78,3.61,12.72,19.36,6,0x8e9389);
  box(s*8.54,-1.12,4.33,9.27,2.44,4.79,shadow);
 }
 const p=(t,z)=>[-4*cos(t),-2.72+2.82*sin(t),z];
 for(let j=0;j<16;j++){
  const u=j*PI/16,t=(j+1)*PI/16,a=p(u,6.39),b=p(t,6.39);
  face(lime,a,b,[b[0],.32,6.39],[a[0],.32,6.39]);
  face(shadow,a,b,p(t,2.79),p(u,2.79));bar(a,b,.138,lime);
 }
 for(let j=-12;j<=12;j++)box(j*1.01,.85,6.27,.136,1.12,.136,lime);
 box(0,1.35,6.27,24.51,.15,.141,lime);
 box(0,.71,6.27,24.51,.084,.11,lime);
 // The spring emerges at the waterline of the little stone arch. Build broken
 // ribbons with a vertical, repeating foam map. No screen-space sprite.
 const canvas=document.createElement('canvas');
 canvas.width=128;canvas.height=256;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#d4eeea70';ctx.fillRect(0,0,128,256);
 for(let i=0;i<390;i++){
  const a=31.25*i%128,b=17.77*i%256,k=4+(i%19);
  ctx.fillStyle=i%3?'#edf6f488':'#9dc5bb88';ctx.fillRect(a,b,1+i%4,k);
  if(b+k>256)ctx.fillRect(a,b-256,1+i%4,k);
 }
 const map=new T.CanvasTexture(canvas);map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
 const pos=[],uv=[],ix=[];
 for(let i=0;i<9;i++){
  const start=pos.length/3;
  for(let j=0;j<=8;j++){
   const u=j/8,x=(i-4)*(.325+.489*u)+.35*sin(i*23+u*7),w=.063+.085*(i%5)+.11*u;
   const h=-1.15-24.66*u,d=3.31+u*6.93+3.39*Math.sqrt(u)+.88*sin(i);
   pos.push(x-w,h,d,x+w,h,d);uv.push(.14*i,1-u*3,.14*i+.14,1-u*3);
   if(j){const a=start+2*j;ix.push(a-2,a,a-1,a,a+1,a-1)}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
 const falls=new T.Mesh(geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,roughness:.57}));
 falls.name='長春飛瀑';root.add(falls);return map;
}
// End-point street furniture. Group lots into one solid mesh at either end.
// Road markings interpolate the same grade as the playable route.
function square(k,node,g,park,trees){
 const {frame,box,bar,post,face,plaque}=k,r=g.route,N=r.length-1;
 const at=(i,off=0,dy=0)=>{
  const p=r[i],a=r[max(0,i-1)],b=r[min(N,i+1)],dir=atan2(b[0]-a[0],a[2]-b[2]);
  const X=p[0]+off*cos(dir),Z=p[2]+off*sin(dir);
  frame(X,p[1]+dy,Z,dir);return [X,p[1]+dy,Z];
 };
 const verge=(i,s,d=0)=>s*(g.widths[i]*.5+d);
 const basalt=[0x64655e,0x85827c,0x79756e,0x9c9a8d,0x646862,0x7a7972];
 function lamp(i,s){
  at(i,verge(i,s,.56));
  post(0,0,-.61,8.41,.122,0x676e69,8,.072);
  post(0,0,-.34,.89,.23,0x404443);post(0,0,.56,.19,.147,0xc8bd9a);
  bar([0,7.48,0],[-s*.63,8.04,0],.085,0x818680);
  bar([-s*.63,8.04,0],[-s*2.43,8.22,0],.076,0x818680);
  box(-s*2.43,8.22,0,.93,.168,.48,0x515854);
  box(-s*2.43,8.12,0,.78,.073,.39,0xf3dfaa);
 }
 function flower(i,s){
  const o=verge(i,s,park?1.86:1.34);
  const [x,y,z]=at(i,o);
  const w=park?2.64:1.63;
  box(0,-.4,0,w,1.73,3.56,0x716d65);box(0,.484,0,w+.06,.11,3.62,0xc1b7a8);
  box(0,.57,0,w-.14,.105,3.41,0x525b30);
  if(park)for(let a=0;a<5;a++)for(let t=0;t<3;t++){
   const dz=(a-2)*.71;
   box(-s*(w*.5+.02),t*.172+.04,dz,.11,.15,.68,basalt[(i+t+a)%6]);
  }
  for(let j=0;j<15;j++){
   const a=((j%3)-1)*w*.279,b=(Math.floor(j/3)-2)*.606;
   post(a,b,.56,.19+.125*sin(i+j*6.71),.34,[0x456234,0x68833e,0x677d42][(j+i)%3],6,.248,true);
   if(!park)post(a+.11,b-.045,.732,.122,.092,[0xefbd54,0xb74f51,0xdbc58b][(j+i)%3],5,.121,true);
  }
  if(park||s<0&&i%2===0)trees.push([x,y+.61,z,park?.96:.68]);
 }
 const traffic=fleet(node);
 function taxi(i,colour){
  const p=at(i,7.51,-.011),a=r[i-1],b=r[i+1];
  const mx=new T.Matrix4().makeRotationY(-atan2(b[0]-a[0],a[2]-b[2]));
  traffic.park('hTaxi',mx.setPosition(new T.Vector3(...p).sub(node.position)),colour);
 }
 if(!park){
  for(let i=2;i<25;i++){
   at(i,0,-.03);
   box(7.71,-.39,0,4.411,.76,3.887,0x737771);
   box(9.75,-.16,0,.34,.587,3.89,0xb0a899);
   box(5.87,.024,0,.14,.031,2.8,lime);
   box(-7.02,-.4,0,2.99,1.02,3.87,0xaba79c);
   box(-5.64,.153,0,.214,.124,3.86,0xb74637);
   if(i>13)box(5.603,.211,0,.184,.08,3.86,0xb24d36);
  }
  for(const i of [4,6,8,10,12])taxi(i,i===8?0xf5ae15:0xeeb01d);
  traffic.finish();
  for(const i of [3,10,17,24])lamp(i,-1);
  for(const i of [5,13,22])lamp(i,1);
  for(const i of [4,6,8,12,14,16,18,20,21,23])flower(i,-1);
  for(const i of [16,18,20,24])flower(i,1);
  at(3,9.72);post(0,0,-.36,3.42,.077,shadow);
  box(0,3.24,0,2.16,.694,.159,0x335579);
  plaque('計程車排班區',0,3.24,.087,2.03,.45,'#f5f4ee','#34547a');
  // Separate paint from solid props so the clearance checks ignore only paint.
  const paint=[],base=node.position;
  for(const i of [9,21])for(const s of sides){
   const q=r[i],b=r[i+1],l=hypot(q[0]-b[0],q[2]-b[2]),u=(b[0]-q[0])/l,v=(b[2]-q[2])/l;
   const pt=(x,z)=>[q[0]-base.x+s*(u*z-v*(2.37+x)),q[1]-base.y+.042+s*z*(b[1]-q[1])/l,q[2]-base.z+s*(v*z+u*(2.37+x))];
   paint.push(...pt(-.16,-2.43),...pt(.16,-2.43),...pt(.16,.56),...pt(-.16,-2.43),...pt(.16,.56),...pt(-.16,.56),
    ...pt(-.67,.46),...pt(.67,.46),...pt(0,2.34));
  }
  const flat=new T.BufferGeometry();flat.setAttribute('position',new T.Float32BufferAttribute(paint,3));flat.computeVertexNormals();
  const arrows=new T.Mesh(flat,new T.MeshStandardMaterial({side:T.DoubleSide,color:0xe3e1d4,roughness:.87}));
  arrows.name='國興一街白色直行箭頭';arrows.receiveShadow=true;node.add(arrows);
 }else{
  for(let i=N-56;i<N-3;i++){
   if(i>=N-39&&i<N-21)continue;
   for(const s of sides){
    if(s<0&&abs(i-(N-14))<=2)continue;
    at(i,verge(i,s,.431));box(0,.132,0,.22,.186,3.88,0xb54130);
    if(i<N-39)box(.46*s,-.234,0,1.39,.763,3.92,shadow);
   }
  }
  for(const d of [54,48,44,19,17,9,7,5])flower(N-d,d>39?-1:1);
  for(const d of [51,41,20,10,4])lamp(N-d,d>39?-1:1);
  at(N-16,verge(N-16,1,1.02));
  post(0,0,-.5,3.83,.079,0x606765);box(0,1.67,0,.714,1.63,.127,0xc9c9bb);
  box(0,2.99,0,.866,.889,.185,0x125377);
  plaque('天祥',0,3.12,.111,.746,.371,'#f4f7eb','#125377');
  plaque('TIANXIANG',0,2.77,.11,.75,.16,'#f5f7ec','#125377');
  for(let i=0;i<14;i++)box(0,2.31-.088*i,.069,.58,i%4?.017:.053,.012,i%4?0x444848:0x206882);
 }
}
function plant(group,list){
 // Share the existing wind, depth and seasonal materials with the route's trees.
 for(const sample of group.children.filter(m=>m.isInstancedMesh&&m.name==='闊葉・山毛櫸')){
  const mesh=new T.InstancedMesh(sample.geometry,sample.material,list.length);
  const o=new T.Object3D();
  list.forEach(([x,y,z,size],i)=>{
   o.position.set(x,y,z);o.scale.set(size,size*(1+.15*sin(i)),size);o.rotation.y=i*1.923;
   o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
   if(sample.instanceColor)mesh.setColorAt(i,new T.Color(.73,.81,.61));
  });
  mesh.name='站前行道樹';mesh.receiveShadow=true;mesh.castShadow=!mobile;
  mesh.customDepthMaterial=sample.customDepthMaterial;group.add(mesh);
 }
}
export function landmarks(group,g,U){
 const sites=[],mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:.03,side:T.DoubleSide});
 function ground(x,z,fallback){
  const h=g.landHeight?.(x,z);
  return Number.isFinite(h)&&h>0&&abs(h-fallback)<31?h:fallback;
 }
 function add(name,x,y,z,angle,range,f){
  const node=new T.Group();node.name=name;node.position.set(x,y,z);node.rotation.y=-angle;
  const kit=workshop(node,mat);f(kit,node);kit.finish();
  group.add(node);sites.push([node,(mobile?min(990,range):range)**2]);
 }
 function onRoad(x,z){
  const r=g.route;
  let k=0,best=Infinity;
  for(let i=0;i<r.length;i++){
   const d=(r[i][0]-x)**2+(r[i][2]-z)**2;
   if(d<best){k=i;best=d}
  }
  const a=r[max(0,k-2)],b=r[min(k+2,r.length-1)];
  return [...r[k].slice(0,3),atan2(b[0]-a[0],a[2]-b[2]),(g.widths?.[k]??9.6)*.5];
 }
 function span(name,x0,z0,x1,z1,y,fn){
  const length=hypot(x1-x0,z1-z0);
  add(name,.5*(x0+x1),y,.5*(z0+z1),atan2(x1-x0,z0-z1),1600,k=>fn(k,length));
 }
 add('花蓮車站・東站迎賓棚',1225,ground(1225,25581,13.6),25581,-1.154,1020,hualien);
 for(const park of [false,true]){
  const stems=[],p=g.route[park?g.route.length-17:14];
  add(park?'天祥・公車站與林蔭':'花蓮・國興一街站前',...p.slice(0,3),0,660,(k,node)=>square(k,node,g,park,stems));
  plant(group,stems);
 }
 {
  const [x,y,z,a,w]=onRoad(3170.17,7614.84);
  add('太魯閣牌樓・東西橫貫公路',x,y,z,a,1020,k=>arch(k,w));
 }
 let cascade;
 add('長春祠・拱橋與迴廊',1375,79.7,7044,PI,1710,(k,node)=>{cascade=shrine(k,node)});
 add('太魯閣樓',1342,ground(1342,7069,154)+1,7069,PI,1560,k=>{
  k.post(0,0,-23,23,7,shadow,6,6,true);k.pavilion(0,0,0,5.39,6);
 });
 add('長春鐘樓',1426,ground(1426,7105,185)+1,7105,PI,1560,k=>{
  k.post(0,0,-12,12.1,7.15,shadow,6,6.8,true);k.pavilion(0,.11,0,5.36,6);
  k.post(0,0,2.72,2.58,1.48,0x635a41,12,.93);
 });
 span('布洛灣吊橋・山月吊橋',-2089,5693,-2163,5511,344.4,(k,n)=>suspension(k,n,2.5,13.2,15.3,0x7c5549));
 span('錐麓吊橋',-2424,5715.61,-2395.69,5622.09,onRoad(-2424,5716)[1],(k,n)=>suspension(k,n,1.57,5.29,7.23,0x993b2b));
 {
  const [x,y,z,a,w]=onRoad(-7311.21,5194.59);
  add('慈母橋・紅色橋塔與斜索',x,y+.017,z,a,1830,k=>cimu(k,w));
  add('青蛙石・蘭亭',-7313.48,y,5210.13,a,1530,frogRock);
  add('慈母亭',-7257.23,max(y+.19,ground(-7257,5149,y)),5149.5,a,1530,k=>{
   k.post(0,0,-26,26,4.68,shadow,8,4.26,true);k.pavilion(0,.12,0,3.42,6,0x9e7435);
  });
 }
 span('普渡橋',-9617.43,4733.84,-9574.95,4812.01,onRoad(-9617,4734)[1]-.33,pudu);
 add('天峰塔・七層塔',-9621.65,ground(-9622,4909,493.3)+2.1,4909.36,PI,2240,pagoda);
 add('祥德寺・大雄寶殿',-9601,ground(-9601,5016,506.6),5016,PI-.19,1880,pagodaHall);
 return (dt,cam)=>{
  const {x,z}=cam.position;
  for(const [o,limit] of sites)o.visible=(o.position.x-x)**2+(o.position.z-z)**2<limit;
  if(cascade)cascade.offset.y=(cascade.offset.y+dt*.81)%1;
 };
}
