import {qicaiStone} from './qicaiStone.js';
import {liufenPlace} from './liufenPlace.js';
// 丹大林道 · EPSG:3826 metres, origin 264000 E, 2628000 N. South is +Z.
// Centroids, bridge ruins, building footprints & pylon sites © OpenStreetMap contributors.
// Hand-built architectural interpretations of the hiking and forestry photo records.
// Rebuild with marks/build.py. No photographic textures or Google tiles are included.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {piers,ruin,mineralSurface} from './sunhai.js';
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

const pylons=[[-20968.4,-4968.2,1287],[-20607.1,-4881.1,988],[-19817.0,-4687.1,556],[-19449.7,-4599.3,441],[-19023.0,-4500.1,293],[-18624.5,-4151.4,164],[-18443.1,-4165.8,64],[-17742.2,-4225.1,69],[-17166.5,-4407.3,127],[-16363.6,-4587.1,108],[-16265.0,-4577.4,79],[-15706.0,-4506.1,373],[-15441.6,-4395.2,539],[-14630.9,-4044.0,73],[-14114.9,-3827.1,158],[-13573.0,-3796.6,323],[-13237.5,-3781.2,387],[-12436.4,-3740.9,317],[-12065.6,-3689.7,429],[-11571.1,-3490.1,283],[-11122.0,-3328.8,234],[-10921.0,-3187.3,97],[-10325.8,-2902.5,118],[-10105.7,-2798.9,84],[-9487.2,-2684.7,52],[-9358.7,-2599.0,57],[-9075.9,-2414.2,66],[-8711.4,-2085.0,244],[-8685.4,-1693.6,322],[-8682.3,-1417.3,315],[-8554.6,-1088.7,179],[-8332.8,-977.4,144],[-7788.2,-902.0,278],[-7566.6,-808.9,374],[-7262.3,-665.6,217],[-7082.3,-623.0,146],[-6838.6,-565.3,47],[-6347.3,-217.0,174],[-5931.8,76.8,316],[-5657.2,269.4,287],[-5428.5,182.6,175],[-5222.6,106.3,150],[-4738.2,-302.8,145],[-4486.6,-621.8,175],[-3972.1,-810.4,321],[-3559.3,-954.1,490],[-3378.9,-985.0,393],[-3153.8,-1026.4,348],[-2571.9,-1054.8,300],[-2085.9,-889.0,257],[-1922.2,-787.2,255],[-1518.1,-526.2,169],[-1173.6,-355.6,265],[-847.2,-167.3,222],[-696.0,-35.4,200],[-424.5,186.8,246],[-151.0,238.4,222],[345.4,355.3,119],[504.1,417.9,212],[744.3,515.3,89],[967.7,522.5,18],[1121.9,526.8,23],[1599.4,277.3,28],[1798.6,57.1,32],[1985.8,-306.8,134],[2370.1,-526.5,63],[2883.0,-596.2,85],[3081.9,-591.8,250],[3451.6,-536.2,432],[3661.9,-478.4,588],[4267.1,-581.3,760],[4422.8,-610.6,865],[5045.1,-774.0,780],[5673.1,-1046.7,288],[5936.4,-1116.1,51],[6270.1,-1201.3,147],[6573.9,-1270.1,280],[6835.7,-1355.1,127],[7075.9,-1432.1,255],[7319.0,-1384.0,433],[7492.9,-1342.2,502],[7909.7,-1004.3,593],[8458.3,-731.1,668],[8557.7,-681.9,668],[9109.0,-494.9,362],[9249.8,-340.7,154],[9345.4,-232.7,10],[9520.8,-136.2,34],[9726.1,-24.0,24],[9864.5,45.6,167],[10087.1,169.8,311],[10519.6,401.2,717],[11077.5,703.3,1277],[11182.8,860.8,1410],[11386.5,1049.7,1658]];
const plaster=0xd2c9ac,slate=0x414748,glass=0x24393a,frame=0xc9cfbd,
      cedar=0x73452e,beige=0xbaab8d,tin=0x667b78,brown=0x60473c,concrete=0x88877b;
function shed(k,width,depth,floors,walls,cap,label='',log=false,porch=true){
 const {box,face,bar,post,plaque}=k,W=width/2,D=depth/2,h=2.81*floors+.35;
 box(0,-3.8,0,width+.38,8.2,depth+.4,concrete);
 box(0,.26,0,width+.49,.17,depth+.55,beige);
 box(0,(h+.35)*.5,0,width,h-.35,depth,walls);
 const roof=D+.82,span=W+.89,peak=h+roof*.37;
 for(const e of sides){
  face(cap,[-span,h,e*roof],[span,h,e*roof],[span,peak,0],[-span,peak,0]);
  face(walls,[e*W,h-.015,-D],[e*W,h-.015,D],[e*W,peak,0]);
  for(let i=0;i<8;i++)box(e*(W+.016),h+.22+i*.082,0,.04,.049,1.52-.13*i,brown);
  box(0,h-.05,e*roof,span*2,.18,.15,slate);
  for(let i=-span+.12;i<span;i+=.53)bar([i,h,e*roof],[i,peak,0],.026,frame,3);
  for(const a of sides){
   bar([e*span,h,a*roof],[e*span,peak,0],.11,brown,4);
   post(e*(W-.1),a*D,.34,h-.33,.09,brown,5);
   post(e*(W-.21),a*(D+.12),0,h,.056,slate,6);
  }
 }
 box(0,peak,0,span*2+.1,.126,.28,cap);
 if(log)for(let y=.39;y<h;y+=.185)box(0,y,0,width+.035,.019,depth+.045,brown);
 // Blue-green window reflections; the lintels and stepped mullions cast their own shadows.
 const n=max(3,Math.floor(width/4)*2+1),step=width/n;
 for(let level=0;level<floors;level++){
  const y=.37+level*2.81;
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*step;
   const door=i===(n-1)/2&&(!level||porch),w=min(1.84,step*.73),v=y+(door?1.04:1.475);
   box(x,v,D+.049,w+.12,door?2.21:1.36,.083,frame);
   box(x,v,D+.101,w,door?2.078:1.221,.065,glass);
   if(door)box(x,y+.57,D+.14,w,.96,.05,log?cedar:slate);
   for(let j=-1;j<=1;j++)box(x+j*w*.257,v,D+.155,.037,door?2.1:1.22,.036,frame);
   box(x,y+1.758,D+.16,w,.056,.036,frame);
   if(!door)box(x,y+.786,D+.125,w+.28,.061,.26,plaster);
  }
  for(const e of sides)for(let i=-1;i<2;i++){
   const z=i*depth*.26;
   box(e*(W+.057),y+1.51,z,.07,1.31,1.44,frame);
   box(e*(W+.105),y+1.51,z,.07,1.18,1.3,glass);
   box(e*(W+.15),y+1.51,z,.055,1.17,.046,frame);
   box(e*(W+.15),y+1.68,z,.055,.05,1.32,frame);
  }
  if(!porch)continue;
  const Z=D+1.52;
  box(0,y-.105,D+.79,width+.39,.195,1.7,shadow);
  if(!level)box(0,-.15,D+.79,width+.38,.65,1.69,concrete);
  for(let i=0;i<=6;i++){
   const x=(i/3-1)*W;
   box(x,y+1.39,Z,.14,2.8,.14,log?cedar:tin);
   if(level&&!i)for(const b of [.25,.55,1.04])box(0,y+b,Z,width,.05,.053,slate);
  }
  if(level)for(let x=-W;x<W;x+=.35)box(x,y+.52,Z,.034,1,.034,slate);
  box(0,y+2.56,Z,width+.4,.18,.15,brown);
  face(cap,[-W-.38,y+2.75,D],[W+.38,y+2.75,D],[W+.38,y+2.5,Z+.56],[-W-.38,y+2.5,Z+.56]);
 }
 for(let j=0;j<3;j++)box(0,.055+.113*j,D+(porch?2.21:.69)-j*.25,2.38-.29*j,.12,.416,shadow);
 if(label){
  const w=max(2,label.length*.397),z=D+(porch?1.694:.35);
  box(0,2.79,z-.087,w+.19,.604,.16,brown);
  plaque(label,0,2.79,z+.008,w,.54,'#eddfbf','#473624');
 }
}
function cistern({box,post,bar}){
 post(0,0,-2,2.2,1.18,concrete,12,1.18,true);
 post(0,0,.2,2.15,.93,0xa5abaa,18,.93,true);
 for(let j=0;j<=6;j++)post(0,0,.28+j*.32,.036,.956,0x616866,18);
 post(0,0,2.35,.27,.93,frame,18,.43,true);post(0,0,2.62,.08,.45,slate,12,.45,true);
 bar([0,.42,.88],[0,.42,1.18],.043,tin);
 post(0,1.18,-.4,.82,.043,tin);box(0,.44,1.14,.18,.19,.14,redDark);
}
function gate(k,half){
 const {post,box,bar,plaque}=k;
 for(const e of sides){
  const x=e*(half+.53);
  box(x,-1.1,0,.71,3.39,.82,shadow);
  box(x,1.54,0,.33,2.93,.31,slate);
  for(let i=0;i<8;i++)box(x,.67+i*.227,0,.34,.114,.32,0xf4bb25);
  box(x,2.96,0,.41,.23,.42,frame);post(x,0,3.1,.24,.094,red,8,.081,true);
  for(const h of [.58,2.01])box(x,h,-1.54,.104,.093,3,green);
  for(let i=1;i<=15;i++)box(x,1.29,-i*.199,.074,1.41,.051,green);
  bar([x,.58,-.051],[x,2.01,-3],.061,slate,4);
  box(x,2.39,0,.61,.215,.42,red);
  const x2=x+e*1.3;
  box(x2,1.03,0,2.49,2.29,.13,0x45463c);
  box(x2,1.52,.088,2.38,1.11,.093,0xeee6ca);
  for(let i=0;i<9;i++)box(x2,1.9-.085*i,.142,1.83+sin(i)*.28,i%3?.028:.055,.015,i%3?slate:green);
  plaque(e>0?'入山管制':'預防森林火災',x2,2.36,.12,2.37,.51,'#f4efcd','#365640');
 }
}
function pad({post,box,face}){
 const n=48,r=10,paint=0xe1d69e;
 post(0,0,-5,5.142,r,concrete,n,r,true);
 for(let i=0;i<n;i++){
  const p=(u,l)=>[l*cos(u*tau/n),.187,l*sin(u*tau/n)];
  face(paint,p(i,7.02),p(i+1,7.02),p(i+1,7.32),p(i,7.32));
 }
 for(const s of sides)box(s*1.85,.158,0,.73,.051,6.23,paint);
 box(0,.159,0,3.02,.049,.75,paint);
}

function temple(k){
 const {box,face,post,bar,plaque,roof,lion}=k;
 box(0,-3.04,1.44,15.21,6.08,13.18,concrete);
 box(0,-.08,1.44,15.4,.16,13.33,shadow);
 for(let i=0;i<9;i++){
  const h=-.161*(i+.5),z=8.23+i*.364;
  box(0,h,z,6.19+i*.136,.175,.386,i%2===0?shadow:0x979482);
  for(const e of sides){
   const x=e*(3.12+i*.069);
   post(x,z,h-.44,1.08,.142,lime,6,.139,true);
   if(i)bar([x,h+.51,z],[x-e*.069,h+.672,z-.364],.091,lime,6);
  }
 }
 box(0,-3.75,0,14.63,8.9,10.6,concrete);
 box(0,.72,0,14.84,.17,10.79,shadow);
 box(0,2.91,-.64,14.18,4.19,8.17,lime);
 box(0,1.08,-.64,14.31,.55,8.25,shadow);
 for(let j=0;j<5;j++)box(0,.076+.145*j,6.77-.33*j,6.07-j*.16,.18,.41,shadow);
 box(0,2.42,3.5,4.96,3.29,.109,redDark);
 for(let i=-4;i<=4;i++){
  box(i*.57,2.41,3.57,.052,3.03,.081,gold);
  if(!i)continue;
  box(i*.57-Math.sign(i)*.277,2.87,3.578,.397,1.68,.087,0x2a3127);
  for(let j=0;j<4;j++)box(i*.57-Math.sign(i)*.277,2.17+.448*j,3.635,.429,.046,.038,red);
 }
 for(const s of sides){
  for(let i=1;i<=2;i++){
   const x=s*(i===1?2.94:6.57);
   post(x,4.92,.8,4.29,.236,i===1?0xa79981:0xa94331,12);
   for(const h of [.94,1.17,4.67,4.89])post(x,4.92,h,.205,.324,i===1?lime:gold,10,.315,true);
   if(i===1){
    const pt=j=>[x+.263*sin(j*.93),1.31+j*.105,4.92+.263*cos(j*.93)];
    for(let j=0;j<30;j++)bar(pt(j),pt(j+1),.095,shadow,6);
    box(x,2.93,5.23,.29,3.25,.058,0x2d2921);
    for(let j=0;j<9;j++)box(x,1.65+j*.32,5.267,.158,.13,.015,gold);
   }
  }
  const x=s*4.8;
  // Ink and stone roundels in the white tile.
  for(let j=0;j<32;j++){
   const p=(i,r)=>[x+r*cos(tau*i/32),3+r*sin(tau*i/32),3.49];
   face(redDark,p(j,1.18),p(j+1,1.18),p(j+1,1.27),p(j,1.27));
   face(0x9f9e85,p(j,1.18),p(j+1,1.18),[x,3,3.49]);
   if(j<21){
    const u=v=>[x+s*cos(v*.31)*(.19+.034*v),3+sin(v*.31)*(.18+.035*v),3.61];
    bar(u(j),u(j+1),.079,0x59574a,6);
   }
  }
  lion(s*3.98,0,6.37);
  box(s*3.21,.43,6.27,.28,.84,2.13,shadow);
  for(let i=0;i<5;i++)box(s*(1.76+i*.54),4.73,5.12,.193,.42,.35,redDark);
 }
 box(0,4.94,5.11,14.43,.26,.33,green);
 box(0,4.44,5.31,2.49,.972,.183,ochre);
 plaque('寺天海',0,4.44,5.414,2.37,.862,'#daba73','#4b3022',false,'grid');
 roof(0,5.12,.14,16.2,11.86,2.79,true,0xb57840);
}
function sunhai(k){
 const {box,bar,plaque,face}=k;
 // Recessed entrance between two wings of the former Zhenchang logging hostel.
 box(0,-4,0,19.39,8.64,26.91,concrete);
 box(0,2.09,0,19.21,3.97,26.66,0xc4b396);
 const Z=13.33;
 for(const e of sides){
  box(e*5.97,2.19,e*0,7.4,3.94,26.66,beige);
  for(let i=0;i<8;i++){
   const z=-11.4+3.21*i;
   box(e*9.66,2.44,z,.2,1.64,2.31,brown);
   box(e*9.82,2.44,z,.17,1.47,2.13,glass);
   for(const n of [-.52,0,.52])box(e*9.94,2.44,z+n,.073,1.46,.047,frame);
   box(e*9.95,2.73,z,.13,.066,2.2,beige);
  }
  face(0x62564b,[e*10.67,4.08,14.37],[e*10.67,4.08,-14.37],[0,6.6,-14.37],[0,6.6,14.37]);
  face(0x81715e,[0,6.6,e*14.37],[-10.67,4.08,e*14.37],[10.67,4.08,e*14.37]);
  box(e*10.67,4.03,0,.22,.26,28.84,slate);
  for(let z=-14;z<14;z+=.64)bar([e*10.67,4.08,z],[0,6.6,z],.033,brown,3);
  for(let i=0;i<3;i++){
   const x=e*(3.8+i*2.23);
   box(x,2.46,Z+.068,1.85,1.74,.195,brown);box(x,2.46,Z+.184,1.71,1.57,.15,glass);
   for(const v of [-.44,0,.44])box(x+v,2.46,Z+.28,.054,1.57,.038,beige);
   box(x,2.77,Z+.28,1.77,.068,.052,beige);
  }
  box(e*2.69,2.28,Z+1.22,.33,3.77,.33,concrete);
 }
 box(0,6.66,0,.31,.29,28.74,slate);
 box(0,2.18,Z+.13,3.72,3.11,.22,brown);box(0,2.18,Z+.28,3.54,2.98,.19,0x191916);
 box(0,3.98,Z+.84,6.31,.235,2.2,brown);
 box(0,3.67,Z+1.83,3.51,.74,.218,shadow);
 plaque('振昌木業',0,3.67,Z+1.96,3.38,.62,'#614237','#cec1a2');
 for(let i=0;i<4;i++)box(0,.066+i*.155,Z+2.48-i*.34,6.37-i*.14,.16,.803,shadow);
}
function monument({box,bar,post,plaque}){
 for(let i=0;i<3;i++)box(0,-1.54+i*.21,0,5.5-.31*i,3.56,2.81-.32*i,shadow);
 box(0,1.71,0,4.07,2.06,1.01,concrete);
 box(0,2.82,0,4.27,.236,1.26,lime);
 box(0,1.83,.53,3.82,1.32,.15,lime);
 plaque('光華復旦',0,1.83,.624,3.64,1.19,'#882d21','#cbc8b4');
 for(const e of sides){
  box(e*2.06,1.69,0,.24,2.04,1.11,beige);
  for(let j=0;j<=4;j++)post(e*(3+j*1.375),0,-1,2,.112,concrete,6,.12,true);
  for(let j=0;j<4;j++)for(let l=0;l<6;l++){
   const p=a=>[e*(3+(j+a/6)*1.375),.91-.21*sin(a*PI/6),0];
   bar(p(l),p(l+1),.019,slate,4);
  }
 }
}

// A shared tapered lattice, sized to the 345 kV corridor; each span is fitted to
// the sampled hill profile. The insulators end where the suspended leads begin.
const arms=[[7.7,25],[9.6,31],[7.7,37]];
function tower({box,bar,post}){
 const steel=0x747e7e,web=0x78807b;
 const levels=[[-8,5.1],[0,5.1],[6,4],[12,2.91],[18,2.06],[23,1.38],[27,1.23],[31,1.12],[35,1],[39,.88],[43,.71]];
 const at=([h,r],i)=>[i%4<2?r:-r,h,((i+1)%4)<2?r:-r];
 for(let i=0;i<4;i++){
  for(let j=1;j<levels.length;j++){
   const a=levels[j-1],b=levels[j];
   bar(at(a,i),at(b,i),.155,steel,4);
   bar(at(b,i),at(b,i+1),.074,steel,4);
   if(j===1){
    const [x,,z]=at(b,i);
    box(x,-5.49,z,1.38,11.84,1.38,concrete);
    box(x,.41,z,1.64,.35,1.64,shadow);
    continue;
   }
   bar(at(a,i),at(b,i+1),.082,web,4);
   bar(at(a,i+1),at(b,i),.082,web,4);
   if(j<=4&&!mobile){
    const m=pull(at(a,i),at(b,i+1),.5);
    bar(pull(at(a,i),at(a,i+1),.5),m,.054,web,4);
    bar(pull(at(a,i+1),at(b,i+1),.5),m,.054,web,4);
   }
  }
 }
 for(const e of sides){
  for(const [w,y] of arms){
   const tip=[e*w,y+1.97,0],elbow=[e*w*.59,y+2.61,0];
   for(const side of sides){
    const start=[e,y+2,side],high=[e,y+4,side];
    bar(start,tip,.122,steel,4);bar(high,tip,.128,steel,4);
    bar(start,elbow,.07,web,4);bar(elbow,pull(start,tip,.63),.08,web,4);
   }
   post(e*w,0,y,2.03,.117,slate,6);
   for(let i=0;i<9;i++)post(e*w,0,y+.19+i*.18,.069,.193,0x426968,6);
  }
  bar([e*.6,43,0],[e*4.1,45,0],.132,steel,4);
  bar([e*.84,40.2,0],[e*4.1,45,0],.098,steel,4);
 }
}
function weathered(U,steel=false){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:steel?.67:.79,metalness:steel?.32:.028,side:T.DoubleSide});
 if(!U?.billow||!U?.grit||!U?.wet||mobile)return mat;
 mat.customProgramCacheKey=()=>'danda-weathered-joinery-v1';
 mat.onBeforeCompile=program=>{
  program.uniforms.ddCloud=U.billow;program.uniforms.ddGrain=U.grit;program.uniforms.ddWet=U.wet;
  program.vertexShader='varying vec3 ddPos;\n'+program.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   ddPos=(modelMatrix*vec4(position,1.)).xyz;
  `);
  program.fragmentShader='varying vec3 ddPos;uniform sampler2D ddCloud,ddGrain;uniform float ddWet;\n'+program.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 ddSlab=ddPos.xz+ddPos.y*vec2(.63,-.74);
    float ddWash=texture2D(ddCloud,ddSlab*.13).r;
    float ddGrit=texture2D(ddGrain,ddSlab*.67).g;
    float ddAge=texture2D(ddCloud,ddPos.xz*.61+vec2(.17,.082)*ddPos.y).b;
    diffuseColor.rgb*=(.65+.33*ddWash+.23*ddGrit+.1*ddAge)*(1.-.18*ddWet);
    diffuseColor.rgb*=mix(vec3(.78,.77,.68),vec3(1.),smoothstep(.11,.27,ddAge));
   `)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.17*(ddGrit-.5)-.43*ddWet,.22,.95);
   `);
 };
 return mat;
}
function powerline(g,group,sites,U){
 const master=new T.Group();master.name='大觀鳳林線・鋼桁電塔';
 const k=workshop(master,weathered(U,true));
 tower(k);k.finish();
 const terrain=(x,z)=>g.landHeight(x,z);
 const nodes=pylons.map(([x,z,d],i)=>{
  const [a,b]=pylons[max(0,i-1)],[c,f]=pylons[min(i+1,pylons.length-1)];
  const angle=atan2(c-a,b-f),h=terrain(x,z),s=.96+.048*cos(i*2.03);
  return {x,z,h,s,angle,d};
 });
 for(let i=1;i<nodes.length;i++){
  const a=nodes[i-1],b=nodes[i];
  const l=hypot(a.x-b.x,a.z-b.z),sag=min(28,.045*l);
  let lift=0;
  for(let j=1;j<16;j++){
   const t=j/16;
   const y=a.h*(1-t)+b.h*t+24-4*sag*t*(1-t);
   lift=max(lift,terrain(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)+12-y);
  }
  if(lift>0){a.s+=min(.64,lift/25);b.s+=min(.64,lift/25)}
  b.sag=sag;
 }
 const wire=new T.LineBasicMaterial({color:0x353d3e,transparent:true,opacity:.67,depthWrite:false});
 const anchor=(p,s,w,y)=>[p.x+s*w*cos(p.angle),p.h+y*p.s,p.z+s*w*sin(p.angle)];
 for(let i=0;i<nodes.length;i++){
  const p=nodes[i],m=master.clone();
  m.position.set(p.x,p.h,p.z);m.rotation.y=-p.angle;m.scale.y=p.s;
  group.add(m);sites.push([m,(mobile?1080:2250)**2]);
  if(!i)continue;
  const a=nodes[i-1],v=[];
  for(const [w,y] of (mobile?arms:[...arms,[4.1,45]]))for(const e of sides){
   const start=anchor(a,e,w,y),end=anchor(p,e,w,y);
   let prev=start;
   for(let j=1;j<=14;j++){
    const u=j/14,pt=pull(start,end,u);
    pt[1]-=4*u*(1-u)*p.sag;
    v.push(...prev,...pt);prev=pt;
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  const cables=new T.LineSegments(geo,wire);cables.name='東西橫貫輸電線';
  cables.position.set((p.x+a.x)/2,(p.h+a.h)/2,(p.z+a.z)/2);
  geo.translate(-cables.position.x,-cables.position.y,-cables.position.z);
  group.add(cables);sites.push([cables,(mobile?910:1610)**2]);
 }
}
export function landmarks(group,g,U){
 const sites=[],mat=weathered(U),stone=mineralSurface(weathered(U));
 function add(name,x,z,angle,f,y=g.landHeight(x,z),range=950){
  const node=new T.Group();node.name=name;
  node.position.set(x,y,z);node.rotation.y=-angle;
  const k=workshop(node,f===piers||f===ruin?stone:mat);f(k);k.finish();group.add(node);
  sites.push([node,(mobile?min(650,range):range)**2]);
  return node;
 }
 function road(x,z){
  const r=g.route;
  let best=Infinity,i=0;
  for(let j=0;j<r.length;j++){
   const d=(r[j][0]-x)**2+(r[j][2]-z)**2;
   if(d<best){best=d;i=j}
  }
  const a=r[max(i-1,0)],b=r[min(i+1,r.length-1)];
  return [...r[i].slice(0,3),atan2(b[0]-a[0],a[2]-b[2]),g.widths[i]*.5];
 }
 // Preserved piers beside, and deliberately clear of, the game's temporary access bridge.
 const level=road(-12854,-3468)[1];
 add('孫海橋・殘墩',-12849.47,-3459.45,-.033,piers,level);
 add('丹大吊橋・西橋塔遺構',-12897.12,-3431.84,-.348,ruin,level+.2);
 add('丹大吊橋・東橋塔遺構',-12817.42,-3457.68,-.348,ruin,level);
 add('舊橋頭・小工寮',-12900,-3419,.76,k=>shed(k,5.46,5.39,1,beige,tin,'',false,false));
 const [x,y,z,angle,half]=road(-9414,-2517);
 add('丹大聯外道路・二分所鐵門',x,z,angle,k=>gate(k,half),y);
 add('二分所・林業駐在所',-9391.77,-2493.71,PI+.307,k=>shed(k,16.12,9.23,1,plaster,green,'二分所'));
 add('二分所・儲水塔',-9382.1,-2491.5,PI,cistern);
 add('三分所・山屋',-7450.7,10.77,PI-.8,k=>shed(k,13.52,6.8,1,cedar,tin,'三分所',true));
 liufenPlace(add,g);
 add('舊工寮・保線路',2718.52,-47.48,PI-.52,k=>shed(k,14.1,7.02,1,0x86715e,0x695649,'',true,false));
 add('海天寺',3003.21,-2831.82,1.323,temple,g.landHeight(3003.21,-2831.82)+1.449,1530);
 add('孫海招待所・振昌木業',2938.49,-2861.72,-1.325,sunhai,undefined,1350);
 add('保線所・宿舍',7154.68,-1466.69,.4,k=>shed(k,14.57,8.91,2,lime,slate,'台電招待所'),undefined,1380);
 add('高山工寮',9700.93,-138.12,.324,k=>shed(k,28.51,6.5,1,beige,0x66594c,'',false,false));
 qicaiStone(group,g,U,sites);
 powerline(g,group,sites,U);
 return (dt,cam)=>{
  for(const [o,d] of sites)o.visible=(o.position.x-cam.position.x)**2+(o.position.z-cam.position.z)**2<d;
 };
}
