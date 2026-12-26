// Space Residence 04 • original, metric fit-out after the owner-supplied side view and cutaway.
// Shell in trailer coordinates. Furniture uses a local finished floor at Y=0.
// The running gear, signals and moving camera belong to the parent rig.
import * as T from '../vendor/three.module.min.js';
const {sin,cos,abs,max,min,PI,pow}=Math,TAU=2*PI,Q=PI/2;
const fore=-.91,aft=11.282,centre=5.186,F=1.495,hat=4.271-F,ceil=2.61;
const clamp=t=>max(0,min(1,t)),ease=t=>clamp(t)**2*(3-2*clamp(t)),lerp=(a,b,t)=>a+(b-a)*t;
const both=[-1,1];
function fillet(w,h,d,r,n=1){
 const g=new T.BoxGeometry(w,h,d,n*2+1,n*2+1,n*2+1),p=g.attributes.position,normal=g.attributes.normal;
 const half=[w/2,h/2,d/2],a=new T.Vector3(),b=new T.Vector3();
 r=min(r,...half)*.999;
 for(let i=0;i<p.count;i++){
  a.fromBufferAttribute(p,i);
  for(let j=0;j<3;j++){
   const t=a.getComponent(j)/half[j],v=Math.sign(t);
   b.setComponent(j,v*max(0,(abs(t)*(n*2+1)-1)/(2*n)));
   a.setComponent(j,v*(half[j]-r));
  }
  b.normalize();a.addScaledVector(b,r);
  p.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i,b.x,b.y,b.z);
 }
 return g;
}
export function space(root,M,H){
 const {mat,group,box,mesh,surface,cable,line,pack,canvasMap,ell}=H;
 const house=group(root,0,F,0),shell=group(house),glass=group(house),deck=group(house),
 living=group(house),galley=group(house),suite=group(house),wet=group(house),trim=group(house);
 house.name='04 • SPACE RESIDENCE';shell.name='Satin orbital shell';deck.name='Pressure liner';
 living.name='Salon';galley.name='Galley';suite.name='Sleeper';wet.name='Wet module';
 const m=(rgb,metal=.05,rough=.45,power=0)=>{
  const a=mat(rgb,metal,rough);
  if(power){a.emissive.copy(a.color);a.emissiveIntensity=power}
  return a;
 };
 const silver=m(0xc4cdd1,.68,.257,.07),nickel=m(0x909fa8,.69,.257,.078),
 polished=m(0xd5dee0,.828,.194,.086),dark=m(0x192630,.512,.298,.083),
 titanium=m(0x344554,.476,.34,.121),seal=m(0x080f16,.108,.62,.083),
 black=m(0x0d171d,.267,.223,.128),grille=m(0x2e383e,.37,.39,.107),
 cyan=m(0x7be5ff,.094,.248,1.92),ice=m(0xe2f8ff,.043,.235,1.97),warm=m(0xffce88,.018,.412,1.57),
 white=m(0xe1dbd1,.134,.431,.221),snow=m(0xf7f6f0,.065,.475,.292),mist=m(0x978e84,.16,.354,.196),
 pearl=m(0xbdb5ae,.145,.343,.182),metal=m(0x87949a,.578,.24,.182),
 graphite=m(0x263442,.348,.384,.213),rubber=m(0x121e24,.022,.61,.132),
 floor=m(0x827f7a,.057,.394,.138),joint=m(0x56646c,.18,.455,.14),
 moss=m(0x325f61,.025,.727,.232),teal=m(0x38647a,.05,.711,.194),clay=m(0xa87350,.16,.44,.175),
 linen=m(0xe0d9cd,.024,.84,.242),cloud=m(0xf7f1e8,.015,.835,.255),slate=m(0x4c484a,.014,.827,.247),
 soot=m(0x383539,.024,.862,.184),chrome=m(0xc7d2d7,.858,.12,.16),pv=m(0x1b3042,.56,.182,.088);
 const tint=m(0x4b7a88,.274,.071),screen=m(0xc6e1e8,.132,.07),frost=m(0xb8d6dd,.18,.37,.226);
 Object.assign(tint,{transparent:true,opacity:.406,depthWrite:false,envMapIntensity:1.1});
 Object.assign(screen,{transparent:true,opacity:.24,depthWrite:false,envMapIntensity:.8});
 Object.assign(frost,{transparent:true,opacity:.67,depthWrite:false});
 const tile=(g,a,w,h,d,r,x,y,z,n=1)=>mesh(g,a,fillet(w,h,d,r,n),x,y,z);
 const tube=(g,a,r,p)=>cable(g,a,r,p,true);
 const disc=(g,a,r,h,x,y,z,top=r,segments=32)=>mesh(g,a,new T.CylinderGeometry(top,r,h,segments),x,y,z);
 const hoop=(g,a,r,w,x,y,z)=>{const h=mesh(g,a,new T.TorusGeometry(r,w,6,42),x,y,z);h.rotation.x=Q;return h};
 const label=(w,h,draw,brightness=1)=>{
   const map=canvasMap(w,h,draw);const a=new T.MeshBasicMaterial({map,color:new T.Color().setScalar(brightness),side:T.DoubleSide});return a;
 };
 const decal=(g,a,w,h,x,y,z,ang=0)=>{const o=mesh(g,a,new T.PlaneGeometry(w,h),x,y,z);o.rotation.y=ang;o.castShadow=false;return o};
 const type=(c,s,x,y,h,col='#dcf6ff',align='left',w=1700)=>{
   c.fillStyle=col;c.font='500 '+h+'px "Segoe UI", Arial, sans-serif';c.textBaseline='middle';c.textAlign=align;c.fillText(s,x,y,w)
 };
 const access=label(192,432,(c,w,h)=>{
   c.fillStyle='#07141c';c.fillRect(0,0,w,h);
   type(c,'04',96,63,56,'#d4f5fe','center');
   for(let i=0;i<4;i++){
    c.strokeStyle=i===2?'#e7feff':'#5dd5e4';c.lineWidth=4;c.beginPath();c.arc(96,205,18+i*14,-2.2+i*.2,3.2-i*.09);c.stroke()
   }
   c.fillStyle='#42e5fa';c.fillRect(33,312,126,7);type(c,'ACCESS',96,371,24,'#bbeaf3','center')
 });
 // Rounded aperture collars and flush ribs use real through-openings. The
 // side evaluator maps horizontal u to Z, vertical v to finished-floor Y.
 function frame(g,a,w,h,r,l,d,x,y,z,side=true){
   // Include straight runs between the four circular corners.
   const pos=(i,off,b)=>{
     const k=Math.floor(i/9)%4,j=i%9,theta=(k+j/8)*Q;
     const u=(k===0||k===3?1:-1)*(w*.5-r)+(r-off)*cos(theta),
       v=(k<2?1:-1)*(h*.5-r)+(r-off)*sin(theta);
     return side?[x+b,y+v,z+u]:[x+u,y+v,z+b];
   };
   surface(g,a,36,4,(u,v,i,j)=>pos(i,[0,0,l,l,0][j],[-d/2,d/2,d/2,-d/2,-d/2][j]));
 }

 const roof=group(house),wood=m(0x927158,.09,.417,.213),oak=m(0xc9ac88,.15,.38,.185),haze=m(0x56504b,.107,.48,.163);
 const cladding=m(0xf5f4f2,.557,.306,.097);
 let seed=259132;const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 cladding.map=canvasMap(3072,768,(c,w,h)=>{
   c.fillStyle='#c1c4c8';c.fillRect(0,0,w,h);
   for(let i=0;i<8500;i++){
    const g=124+random()*129,a=.082+random()*.29;
    c.fillStyle='rgba('+g+','+g+','+g+','+a+')';c.fillRect(random()*w,random()*-370,random()*1.36,1240)
   }
   for(let i=0;i<1800;i++){c.fillStyle=random()>.5?'#3332300a':'#fff5dc1a';c.fillRect(random()*w,random()*h,170+random()*1208,.69)}
   for(let x=0;x<w;x+=54){c.fillStyle='#363e4309';c.fillRect(x,0,1,h)}
 });
 const fabric=m(0x474545,.06,.872,.211);
 fabric.map=canvasMap(256,256,(c,w,h)=>{
   c.fillStyle='#ababac';c.fillRect(0,0,w,h);
   for(let j=0;j<256;j+=4)for(let i=0;i<256;i+=4){
    const g=127+random()*112;c.fillStyle='rgb('+g+','+g+','+g+')';c.fillRect(i+2*(j%8===0),j,3,3.5)
   }
 });
 fabric.map.wrapS=fabric.map.wrapT=T.RepeatWrapping;fabric.map.repeat.set(7,4);
 // Solid cheek sheets with pierced, bevel-shaped openings. Each ring is
 // fitted to the same outline, with the inner edge returned to the liner.
 function sheet(g,material,x,p,holes=[]){
   const shape=new T.Shape(p.map(([z,y])=>new T.Vector2(z,y)));
   for(const a of holes)shape.holes.push(new T.Path(a.map(([z,y])=>new T.Vector2(z,y))));
   const q=new T.ShapeGeometry(shape),v=q.attributes.position,uv=q.attributes.uv;
   for(let i=0;i<v.count;i++){const z=v.getX(i),y=v.getY(i);v.setXYZ(i,x,y,z);uv.setXY(i,(z-fore)/12.192,(y+.12)/2.896)}
   q.computeVertexNormals();return mesh(g,material,q)
 }
 const rect=(z1,z2,y1,y2)=>[[z1,y1],[z2,y1],[z2,y2],[z1,y2]];
 const recess=(z0,z1,y0,y1,c,d=0)=>{
  const [a,b,f,g]=c.map(x=>max(.009,x-d*.42));
  return [[z0+d+a,y0+d],[z1-d-b,y0+d],[z1-d,y0+d+b],[z1-d,y1-d-f],[z1-d-f,y1-d],[z0+d+g,y1-d],[z0+d,y1-d-g],[z0+d,y0+d+a]]
 };
 const seam=(p,m,x,d)=>{for(let i=1;i<p.length;i++)line(shell,m,d,[x,p[i-1][1],p[i-1][0]],[x,p[i][1],p[i][0]])};
 const surround=(a,x1,x2,m)=>surface(shell,m,a.length,1,(u,v,i)=>[lerp(x1,x2,v),a[i%a.length][1],a[i%a.length][0]]);
 const grid=m(0x182028,.122,.38,.235);
 grid.map=canvasMap(64,64,(c,w,h)=>{
  c.fillStyle='#333e42';c.fillRect(0,0,w,h);
  for(let i=0;i<64;i+=8){c.fillStyle='#969c9d';c.fillRect(i,0,3,64);c.fillRect(0,i,64,2)}
 });grid.map.wrapT=grid.map.wrapS=T.RepeatWrapping;grid.map.repeat.set(111,27);
 Object.assign(grid,{side:T.BackSide,transparent:true,depthWrite:false,opacity:.76,envMapIntensity:.135});
 // The outside screen is one-sided, leaving a clear view from the cabin.
 tint.opacity=.313;tint.color.setHex(0x43505a);
 const shades=group(house);
 const wovenShade=new T.MeshBasicMaterial({map:canvasMap(256,256,(c,w,h)=>{
  c.fillStyle='#32353b';c.fillRect(0,0,w,h);
  for(let j=0;j<256;j+=4)for(let i=0;i<256;i+=4){
    const v=58+Math.floor(14*random())+(j%8===0?6:0)+Math.floor(6*sin(i/61));c.fillStyle='rgb('+v+','+(v+1)+','+(v+4)+')';
    c.fillRect(i,j,3,3);c.fillStyle='#16191d';c.fillRect(i+(j%8===0?0:2),j,1,2)
  }
 }),side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.796});
 wovenShade.map.wrapS=wovenShade.map.wrapT=T.RepeatWrapping;
 wovenShade.map.repeat.set(11,2.7);
 const doorZ=5.20,L=4.771,R=5.629;
 tile(shell,nickel,2.438,.12,12.192,.017,0,-.06,centre);
 tile(roof,silver,2.433,.126,12.188,.017,0,2.697,centre);
 tile(roof,white,2.266,.044,11.936,.016,0,2.609,centre);
 for(const sign of both){
   const args=sign===1?[
    [-.218,4.22,1.073,2.246,[.089,.115,.087,.331]],
    [6.177,8.678,1.031,2.212,[.056,.144,.152,.054]],
    [9.236,10.853,1.039,2.21,[.123,.058,.103,.136]]
   ]:[
    [.049,3.39,1.122,2.182,[.083,.092,.129,.232]],
    [9.519,10.636,1.375,2.18,[.093,.05,.057,.086]]
   ];
   const holes=[];
   for(const [a,b,y0,y1,c]of args){
     const p=recess(a,b,y0,y1,c),q=recess(a,b,y0,y1,c,.087),r=recess(a,b,y0,y1,c,.111);
     holes.push(p);surround(p,sign*1.075,sign*1.211,dark);
     sheet(shell,titanium,sign*1.21,p,[q]);
     sheet(shell,seal,sign*1.209,q,[r]);surround(q,sign*1.185,sign*1.211,black);
     sheet(deck,metal,sign*1.076,p,[q]);sheet(deck,dark,sign*1.075,q,[r]);
     surround(r,sign*1.075,sign*1.194,black);
     sheet(glass,tint,sign*1.15,r);
     if(sign===1)sheet(shades,wovenShade,1.182,r);
     const scr=sheet(glass,grid,sign*1.176,r);
     scr.geometry.computeVertexNormals();
     const matFacing=scr.geometry.attributes.normal.getX(0);
     if(matFacing*sign>0){
       const index=scr.geometry.index.array;
       for(let k=0;k<index.length;k+=3)[index[k],index[k+1]]=[index[k+1],index[k]];
       scr.geometry.computeVertexNormals()
     }
     seam([...p,p[0]],polished,sign*1.21,.006);
     seam([...q,q[0]],grille,sign*1.212,.007);
     if(b-a>2)for(const t of [.31,.712])box(shell,dark,.049,y1-y0-.193,.027,sign*1.118,(y1+y0)/2,lerp(a,b,t));
     if(a<1||a>9){
       const z1=a+.2,z2=b-.135;
       tile(deck,titanium,.083,.035,z2-z1,.01,1.052*sign,y0,z1+(z2-z1)*.5);
       tile(deck,warm,.008,.009,z2-z1-.06,.003,1.009*sign,y0-.005,(z1+z2)/2)
     }
   }
   const outline=sign===1?[[fore+.063,.019],[L,.019],[L,2.539],[R,2.539],[R,.019],[aft-.075,.019],[aft-.075,2.638],[fore+.063,2.638]]:rect(fore+.063,aft-.075,.019,2.638);
   sheet(shell,cladding,sign*1.196,outline,holes);
   sheet(deck,pearl,sign*1.081,outline,holes);
   for(const y of [.018,2.666]){
    box(shell,nickel,.087,.111,12.013,sign*1.168,y,centre);
    box(shell,silver,.043,.079,11.965,sign*1.195,y,centre);
    box(shell,grille,.007,.01,11.86,sign*1.212,y+(y<1?.057:-.057),centre)
   }
   for(const z of [fore+.097,aft-.097]){
    tile(shell,silver,.141,2.716,.145,.014,sign*1.143,1.323,z);
    for(const y of [-.004,2.655]){
     tile(shell,nickel,.154,.228,.186,.018,sign*1.142,y,z,2);
     ell(shell,seal,.004,.069,.052,sign*1.215,y,z)
    }
   }
   const lit=(p,thick=.009)=>{
    seam(p,grille,sign*1.196,.017);seam(p,cyan,sign*1.204,min(.0148,thick+.004))
   };
   // Segmented light paths follow the folded aluminium fascia.
   const sx=sign*1.199;
   seam([[-.695,.136],[-.528,.295],[4.061,.295],[4.352,.672],[4.763,.672]],grille,sx,.008);
   lit([[-.678,.15],[-.527,.277],[4.042,.277]],.012);
   seam([[5.64,.691],[7.888,.691],[8.232,.295],[11.088,.295]],grille,sx,.008);
   lit([[5.679,.557],[7.946,.557],[8.036,.455]]);
   lit([[8.931,.274],[11.091,.274],[11.124,.203]],.009);
   lit([[-.656,2.546],[.352,2.546],[.389,2.568]],.012);
   lit([[5.702,2.458],[7.354,2.458],[7.45,2.546]]);
   lit([[10.085,2.526],[11.066,2.526]]);
   seam([[2.708,2.247],[2.803,2.326],[4.189,2.326],[4.448,2.577],[5.616,2.577]],grille,sx,.009);
   seam([[7.377,2.283],[8.408,2.283],[8.534,2.179]],nickel,sx,.009);
   sheet(shell,titanium,sign*1.203,[[4.198,2.25],[4.446,2.589],[4.93,2.589],[4.771,2.494],[4.625,2.25]]);
   for(const z of [-.179,2.06,4.379,5.991,8.615,10.953]){
     box(shell,metal,.013,.039,.111,1.209*sign,-.051,z);
     box(shell,clay,.012,.024,.083,1.213*sign,-.05,z)
   }
 }
 for(const z of [fore+.067,aft-.067]){
   box(shell,silver,2.375,2.735,.133,0,1.34,z);
   box(deck,pearl,2.176,2.603,.027,0,1.308,z+(z<0?.077:-.077))
 }
 for(const z of [1.57,6.816,9.662]){
   tile(roof,graphite,1.727,.022,.589,.009,0,2.765,z);
   for(let i=0;i<13;i++)box(roof,metal,1.614,.01,.011,0,2.77,z-.246+i*.041)
 }
 // Solid plug door. The full-height light strip travels with the slider.
 const door=group(house,1.141,0,doorZ),steps=group(house);
 for(const z of [L,R]){
   tile(shell,grille,.122,2.552,.061,.007,1.152,1.281,z);
   box(shell,polished,.012,2.478,.015,1.213,1.265,z+.009)
 }
 tile(shell,dark,.013,.185,.092,.006,1.206,1.49,4.604);
 decal(shell,access,.063,.147,1.214,1.491,4.604,Q);
 tile(shell,titanium,.162,.065,.892,.008,1.136,2.53,doorZ);
 tile(deck,metal,.237,.038,.813,.009,1.086,.019,doorZ);
 tile(shell,ice,.014,.022,.747,.004,1.209,.063,doorZ);
 tile(door,dark,.093,2.44,.788,.013,0,1.266,0);
 tile(door,silver,.024,2.393,.732,.009,.053,1.26,0);
 tile(door,pearl,.023,2.352,.711,.009,-.054,1.264,0);
 for(const s of both){
   tile(door,grille,.012,1.763,.081,.004,.067*s,1.297,0);
   tile(door,cyan,.008,1.734,.047,.003,.074*s,1.297,0);
 }
 for(let i=0;i<4;i++){
   const x=.196+i*.326,y=-.092-.378*i;
   tile(steps,nickel,.266,.062,.833,.009,x,y,0);
   for(let j=0;j<4;j++)for(let k=0;k<10;k++)box(steps,grille,.017,.004,.036,x-.078+.052*j,y+.033,-.317+k*.07);
   box(steps,silver,.015,.031,.819,x+.132,y+.003,0)
 }
 for(const s of both){
   const z=.409*s;
   box(steps,nickel,1.847,.136,.047,.72,-.739,z).rotation.z=-.858;
   box(steps,silver,.153,.243,.052,1.273,-1.343,z);
   box(steps,dark,.201,.027,.115,1.27,-1.471,z);
   for(let j=0;j<4;j++)line(steps,dark,.013,[.169+.326*j,-.118-.378*j,z],[.169+.326*j,-.118-.378*j,z+s*.029])
 }
 function setOpen(t,facade=false){
  const a=ease(t/.22),b=ease((t-.169)/.831),d=ease((t-.045)/.937);
  door.position.x=1.141+(facade?0:.169*a);door.position.z=doorZ+(facade?0:1.013*b);
  shades.visible=!!facade;
  steps.visible=d>.001;steps.position.set(1.187,0,doorZ);steps.scale.set(max(.001,d),max(.001,d),1)
 }
 // Warm linear ceiling, indirect side slots and broad-format grey slabs.
 box(deck,joint,2.178,.011,11.946,0,-.002,centre);
 for(let j=0;j<18;j++)for(let i=0;i<4;i++)box(deck,floor,.537,.013,.654,-.812+i*.541,.006,-.413+.659*j);
 for(const s of both){
   tile(roof,oak,.104,.102,11.728,.014,s*1.003,2.533,centre);
   tile(roof,warm,.033,.015,11.743,.006,s*.928,2.555,centre);
   for(let i=0;i<10;i++){
     const z=-.165+i*1.15;disc(roof,metal,.048,.013,s*.691,2.582,z);disc(roof,warm,.043,.013,s*.691,2.572,z)
   }
 }
 for(const z of [.176,2.92,4.886,7.059,9.478]){
   tile(roof,white,1.048,.055,.219,.019,0,2.56,z);
   tile(roof,warm,1.003,.011,.171,.005,0,2.531,z)
 }
  const contact=new T.MeshBasicMaterial({color:0x17252e,transparent:true,opacity:.47,depthWrite:false,map:canvasMap(192,192,c=>{
   const gr=c.createRadialGradient(96,96,20,96,96,96);gr.addColorStop(0,'#ffffffff');gr.addColorStop(.6,'#ffffff92');gr.addColorStop(1,'#ffffff00');
   c.fillStyle=gr;c.fillRect(0,0,192,192)
 })});
 function occlude(x,y,z,w,d){
  const o=decal(trim,contact,w,d,x,y,z);o.rotation.x=-Q;o.receiveShadow=false;
 }
 // A local emissive art display generated in code, independent of the sky.
 const planet=label(1440,744,(c,w,h)=>{
   const sky=c.createLinearGradient(0,0,w,h);
   sky.addColorStop(0,'#172e45');sky.addColorStop(.67,'#050f20');sky.addColorStop(1,'#0a314c');c.fillStyle=sky;c.fillRect(0,0,w,h);
   let seed=173;const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
   for(let k=0;k<1644;k++){c.fillStyle='rgba(193,228,255,'+(.25+.7*random())+')';const r=.35+1.9*random()**6;c.fillRect(random()*w,random()*h,r,r)}
   c.save();c.translate(w*.676,h*1.278);c.rotate(-.34);
   const globe=c.createRadialGradient(0,0,20,0,0,839);
   for(const [a,k]of[[0,'#07131c'],[.42,'#09151e'],[.61,'#0f3048'],[.724,'#3f7790'],[.748,'#84daf7'],[.752,'#e8f8ff'],[.758,'#4fb9e0b0'],[.83,'#1b4d7c47'],[1,'#0b318400']])globe.addColorStop(a,k);
   c.fillStyle=globe;c.fillRect(-1000,-1000,2000,2000);
   for(let i=0;i<440;i++){c.beginPath();const a=Math.PI+random()*Math.PI;c.arc(0,0,593-random()*288,a,a+.02+random()*.08);c.lineWidth=1+random()*4;c.strokeStyle='rgba(147,208,241,'+random()*.095+')';c.stroke()}
   c.restore();
 });
 function plant(g,x,y,z,h){
   disc(g,mist,h*.193,h*.264,x,y+h*.132,z,h*.236);
   disc(g,rubber,h*.195,.008,x,y+h*.269,z);
   for(let i=0;i<12;i++){
     const a=i*2.39,r=h*(.146+.151*(i%4)/3);
     const o=ell(g,i%3?moss:teal,h*.058,h*(.207+.091*sin(i)),h*.018,x+cos(a)*r*.56,y+h*(.486+.092*sin(i)),z+sin(a)*r*.56);
     o.rotation.set(.5*sin(a),a,-.49*cos(a),'ZXY')
   }
 }
 plant(living,.694,.591,-.435,.39);

 // Front living bay. Thin planet display over a floating cabinet,
 // left-hand chaise, separate armchair and an extending daybed.
 tile(living,wood,1.908,2.315,.045,.019,0,1.314,-.707);
 for(let j=0;j<28;j++)box(living,oak,.044,2.214,.009,(j-13.5)*.065,1.317,-.683);
 tile(living,haze,1.818,1.942,.049,.021,0,1.308,-.662);
 frame(living,warm,1.686,1.049,.071,.024,.016,0,1.389,-.623,false);
 tile(living,black,1.611,.927,.059,.026,0,1.39,-.608,2);
 decal(living,planet,1.565,.878,0,1.391,-.577);
 tile(living,white,1.985,.35,.251,.027,0,.414,-.578,2);
 for(let i=-1;i<=1;i++)tile(living,oak,.649,.308,.026,.009,i*.657,.416,-.448);
 tile(living,warm,1.874,.009,.017,.004,0,.236,-.472);
 for(const s of both){
   line(living,warm,.007,[s*1.036,.026,-.687],[s*1.036,2.561,-.687]);
   tile(living,graphite,.116,.226,.122,.015,.896*s,.705,-.552)
 }
 const rug=m(0xc3b7a8,.021,.83,.185);
 tile(living,rug,1.424,.022,2.054,.01,.051,.029,1.572);
 for(const s of both)for(let j=0;j<2;j++)box(living,linen,.007,.002,1.986,.052+s*(.665-.011*j),.04,1.572);
 tile(living,soot,.788,.173,2.305,.031,-.641,.133,1.373);
 tile(living,linen,.814,.199,2.334,.067,-.633,.244,1.373,2);
 tile(living,soot,.871,.214,.752,.05,.016,.148,.637);
 tile(living,linen,.914,.261,.798,.063,.026,.243,.64,2);
 tile(living,cloud,.777,.163,.775,.063,.048,.376,.641,2);
 for(const z of [.637,1.403,2.166]){
   tile(living,cloud,.701,.161,.758,.061,-.539,.382,z,2);
   tile(living,linen,.175,.489,.751,.055,-.941,.646,z,2).rotation.z=.099;
   for(const j of [-1,1])line(living,linen,.003,[-.837,.828,z+j*.346],[-.851,.504,z+j*.346])
 }
 for(const z of [.211,2.552])tile(living,linen,.76,.37,.124,.046,-.645,.478,z,2);
 tile(living,soot,.738,.171,.811,.064,-.633,.172,3.094,2);
 tile(living,linen,.77,.253,.822,.051,-.633,.276,3.087,2);
 tile(living,cloud,.672,.154,.648,.053,-.576,.401,3.084,2);
 tile(living,linen,.2,.437,.698,.05,-.93,.666,3.087,2).rotation.z=.122;
 for(const z of [2.731,3.444])tile(living,linen,.676,.267,.128,.036,-.619,.519,z,2);
 for(const [z,k]of[[.548,.217],[3.116,-.152]]){
   const o=tile(living,fabric,.204,.443,.435,.079,-.727,.638,z,3);o.rotation.set(k,k*1.517,-.437);
   tile(living,wood,.601,.551,.233,.019,-.742,.294,z+(k>0?-.578:.539));
   tile(living,haze,.569,.026,.207,.011,-.742,.584,z+(k>0?-.578:.539));
 }
 plant(living,-.862,.599,-.031,.232);
 line(living,warm,.011,[-1.036,.671,3.526],[-1.036,2.462,3.526]);
 const table=group(house),leaf=group(house),pedestal=group(house),feet=group(house);
 tile(table,metal,.637,.068,1.177,.031,0,-.015,0,3);
 tile(table,graphite,.622,.05,1.166,.022,0,.019,0,3);
 tile(table,cyan,.451,.003,.008,.001,0,.048,-.525);
 tile(table,metal,.189,.016,.043,.005,-.021,.057,.459);
 plant(table,.006,.046,.041,.212);
 tile(pedestal,wood,.419,.384,.831,.049,0,.228,0,2);
 tile(pedestal,warm,.427,.013,.85,.005,0,.08,0);
 for(const z of [1.403,2.166]){
   tile(leaf,linen,.632,.163,.75,.061,0,.088,z,2);tile(leaf,mist,.618,.085,.739,.017,0,0,z);
   for(const s of both)line(feet,metal,.02,[s*.231,.038,z],[s*.231,.303,z])
 }
 occlude(-.291,.044,1.589,1.478,2.86);occlude(.202,.044,1.794,.875,1.671);
 function setLounge(t){
   const park=ease(t/.456),slide=ease((t-.391)/.453),lift=ease((t-.803)/.197);
   table.position.set(.174+.066*park,.456,1.824+1.297*park);pedestal.position.set(table.position.x,0,table.position.z);
   leaf.position.set(-.534+.666*slide,.168+.123*lift,0);
   leaf.visible=feet.visible=t>.403;feet.position.x=leaf.position.x;feet.scale.y=.396+lift*.516
 }
 // One-wall galley matching the plan: compact oven and sink, two zone
 // cooktop, espresso machine and a tall dark refrigerator at the end.
 const kitchenStart=3.838,span=1.858,kMid=kitchenStart+span/2;
 tile(galley,graphite,.539,.154,span,.011,-.785,.087,kMid);
 tile(galley,warm,.009,.017,span-.094,.003,-.511,.107,kMid);
 tile(galley,wood,.638,.744,span,.021,-.743,.515,kMid);
 tile(galley,snow,.683,.051,span+.024,.016,-.732,.914,kMid);
 for(let j=0;j<4;j++){
   const z=kitchenStart+.233+j*.4645;
   for(const [y,h]of[[.311,.284],[.589,.254],[.797,.146]]){
    tile(galley,j===0?pearl:mist,.038,h,.455,.008,-.419,y,z);
    box(galley,joint,.009,.008,.413,-.397,y+h/2-.011,z)
   }
   tile(galley,mist,.364,.629,.46,.021,-.895,2.166,z);
   tile(galley,pearl,.022,.609,.451,.008,-.711,2.165,z)
 }
 tile(galley,oak,.024,.925,span,.009,-1.054,1.404,kMid);
 for(let j=0;j<33;j++)box(galley,wood,.003,.873,.004,-1.04,1.409,kitchenStart+.035+j*.055);
 tile(galley,warm,.014,.016,span-.085,.005,-.748,1.851,kMid);
 tile(galley,black,.396,.023,.419,.011,-.738,.945,4.466);
 tile(galley,titanium,.349,.009,.37,.004,-.735,.958,4.466);
 disc(galley,chrome,.022,.004,-.749,.966,4.436);
 tube(galley,graphite,.016,[[-.979,.949,4.454],[-.979,1.219,4.454],[-.956,1.254,4.454],[-.831,1.253,4.454],[-.797,1.208,4.454],[-.797,1.143,4.454]]);
 line(galley,black,.009,[-.979,1.014,4.45],[-.962,1.057,4.386]);
 tile(galley,black,.431,.019,.402,.009,-.731,.95,5.124);
 for(const z of [5.031,5.221]){
   hoop(galley,grille,.084,.003,-.705,.961,z);hoop(galley,grille,.066,.002,-.705,.961,z)
 }
 box(galley,cyan,.008,.003,.022,-.546,.96,5.19);
 for(const [z,q]of[[3.999,false],[5.514,true]]){
  tile(galley,q?metal:graphite,.251,.301,.193,.032,-.905,1.09,z,2);
  tile(galley,black,.133,.171,.161,.008,-.787,1.053,z);
  tile(galley,chrome,.068,.033,.129,.01,-.73,1.154,z);
  if(q){
   tile(galley,metal,.185,.025,.164,.009,-.726,.956,z);
   disc(galley,white,.037,.078,-.72,1.006,z,.043);
   disc(galley,wood,.038,.002,-.72,1.046,z);
  }
 }
 tile(galley,graphite,.651,2.405,.562,.017,-.744,1.216,5.998);
 for(const [y,h]of[[.376,.609],[1.503,1.615]]){
   tile(galley,haze,.064,h,.517,.014,-.417,y,5.996);
   box(galley,black,.019,.45,.017,-.379,y+.014,5.798)
 }
 tile(galley,grille,.018,.136,.195,.006,-.38,1.596,5.99);
 for(let j=0;j<4;j++)box(galley,j<3?cyan:nickel,.005,.028,.009,-.367,1.591,5.962+.019*j);
 occlude(-.444,.018,5.019,.696,3);
 // Actual partitions stop short of the side passage. Shower return glass
 // and washstand occupy the same bays as the top-down reference.
 for(const z of [6.375,8.165]){
   tile(wet,wood,1.588,2.583,.147,.017,-.277,1.312,z);
   tile(wet,metal,.061,2.56,.156,.015,.528,1.313,z);
   tile(wet,warm,.009,2.429,.01,.003,.56,1.317,z);
   for(const s of both)box(wet,mist,1.543,2.54,.009,-.277,1.306,z+s*.074)
 }
 box(wet,haze,1.546,.033,1.615,-.289,.032,7.262);
 box(wet,slate,.018,2.509,1.613,-1.061,1.277,7.262);
 box(wet,haze,1.363,2.515,.012,-.39,1.277,6.462);
 box(wet,graphite,1.387,.045,1.035,-.368,.074,6.992);
 for(let j=0;j<5;j++){
   box(wet,slate,.011,.012,1.561,-1.041,.467+.399*j,7.259);
   box(wet,joint,1.361,.007,.011,-.37,.467+.399*j,6.476);
 }
 for(const z of [6.663,7.133,7.591])box(wet,joint,.008,2.423,.007,-1.046,1.267,z);
 for(let j=0;j<4;j++)for(let i=0;i<3;i++)box(wet,floor,.334,.015,.337,-.884+.343*j,.105,6.65+i*.343);
 tile(wet,warm,.018,.016,1.023,.004,.335,.11,6.998);
 tile(wet,silver,.027,2.287,.036,.008,-.283,1.255,7.524);
 box(glass,screen,1.311,2.211,.009,-.37,1.207,7.522);
 for(const x of [-1.025,.285]){
  box(wet,graphite,.021,2.226,.02,x,1.208,7.522);
  box(wet,graphite,.021,2.226,.02,x,1.208,6.501)
 }
 box(glass,screen,.014,2.219,.511,.286,1.205,6.754);
 box(wet,graphite,.019,2.217,.019,.285,1.208,7.004);
 box(wet,titanium,.016,.262,.028,.31,1.265,6.953);
 tile(wet,graphite,.094,.517,.226,.021,-1.005,1.211,6.945);
 for(const y of [1.064,1.216])line(wet,metal,.036,[-.981,y,6.944],[-.914,y,6.944]);
 tube(wet,black,.017,[[-.986,1.388,6.945],[-.986,2.182,6.945],[-.946,2.248,6.945],[-.653,2.251,6.945]]);
 tile(wet,black,.289,.039,.243,.018,-.649,2.223,6.944,2);
 for(let k=0;k<6;k++)for(let i=0;i<5;i++)disc(wet,metal,.006,.008,-.746+.039*k,2.203,6.868+.037*i,.005,6);
 tile(wet,oak,.392,.417,.511,.022,-.836,.657,7.824);
 tile(wet,white,.473,.056,.516,.014,-.812,.883,7.819);
 tile(wet,pearl,.296,.013,.305,.006,-.797,.918,7.815);
 disc(wet,chrome,.018,.008,-.774,.928,7.815);
 tube(wet,chrome,.011,[[-.951,.905,7.816],[-.95,1.092,7.816],[-.92,1.114,7.816],[-.821,1.11,7.816],[-.818,1.063,7.816]]);
 tile(wet,chrome,.043,.923,.489,.012,-1.018,1.704,7.815);
 for(const z of [7.596,8.032])box(wet,warm,.009,.898,.019,-.991,1.706,z);
 tile(wet,white,.42,.383,.352,.043,-.41,.31,7.84,2);
 ell(wet,white,.312,.094,.179,-.248,.469,7.835);
 ell(wet,pearl,.288,.024,.164,-.239,.554,7.835);
 tile(wet,metal,.177,.083,.014,.005,-.203,.985,8.079);

 // Bedroom turned across the vehicle: headboard and reading lights at -X.
 tile(suite,oak,.483,2.535,.663,.013,-.819,1.283,8.61);
 for(const z of [8.44,8.779]){
   tile(suite,mist,.041,2.478,.319,.011,-.571,1.285,z);
   box(suite,titanium,.025,.216,.018,-.538,1.287,z+(z<8.6?.109:-.109))
 }
 box(suite,warm,.011,.015,.622,-.544,2.503,8.606);
 tile(suite,wood,.086,1.225,2.079,.021,-1.017,.664,10.014);
 tile(suite,wood,.086,.369,2.079,.021,-1.017,2.38,10.014);
 for(const z of [9.249,10.881])tile(suite,wood,.086,1.016,.426,.018,-1.017,1.743,z);
 for(const s of both)tile(suite,warm,.011,1.894,.016,.004,-.97,1.378,10.025+s*.896);
 tile(suite,oak,.261,.529,.295,.018,-.807,.285,9.119);
 tile(suite,haze,.345,.036,.322,.009,-.77,.568,9.119);
 disc(suite,metal,.058,.006,-.78,.59,9.112);disc(suite,metal,.013,.138,-.78,.656,9.112);
 disc(suite,warm,.056,.084,-.78,.749,9.112,.04);
 const bed=group(suite,0,0,10.006);bed.rotation.y=-Q;
 tile(bed,soot,1.293,.24,1.725,.059,0,.166,.008,2);
 tile(bed,warm,1.309,.013,1.754,.006,0,.298,0);
 tile(bed,wood,1.456,.093,1.909,.031,0,.346,0,2);
 tile(bed,cloud,1.426,.263,1.896,.081,0,.518,0,3);
 tile(bed,linen,1.456,.619,.121,.058,0,.766,.903,3);
 for(const s of both){
   const pillow=tile(bed,cloud,.646,.17,.403,.084,.336*s,.743,.61,3);
   pillow.rotation.set(-.268,s*.041,s*.022);
 }
 const sweep=(u,v)=>{
    const x=2*u-1,edge=max(0,(abs(x)-.861)/.139),lip=max(0,(.142-v)/.142),h=.667+.008*sin(9*v+49*u)+.007*cos(19*u-2*v);
    return [.73*x-.023*edge**2*Math.sign(x),h-.167*edge**2-.089*lip**2,-.981+1.388*v+.043*lip**2+.019*sin(u*12)*v**4];
 };
 surface(bed,linen,54,30,sweep);
 surface(bed,fabric,52,20,(u,v)=>{const [x,y,z]=sweep(u,.094+.434*v);return[x*1.024,y+.033+.006*sin(u*39-v*5),z+.01*sin(22*u)]});
 for(let k=0;k<2;k++)cable(bed,soot,.002,Array.from({length:50},(_,i)=>{
   const u=i/49,[x,y,z]=sweep(u,.487+.013*k);return[x*1.025,y+.035+.006*sin(39*u-4.6),z+.01*sin(22*u)]
 }));
 for(const s of both)tile(suite,warm,.009,2.237,.011,.004,s*.992,1.264,11.046);
 tile(suite,wood,1.982,2.416,.054,.016,0,1.249,11.07);
 for(let i=-7;i<=7;i++)tile(suite,oak,.112,2.339,.009,.003,i*.13,1.239,11.037);
 tile(suite,haze,1.634,2.201,.03,.013,0,1.247,11.018);
 for(const s of both)tile(suite,warm,.012,2.172,.008,.003,s*.831,1.277,11.012);
 tile(suite,oak,1.436,.284,.064,.015,0,2.075,10.965);
 tile(suite,warm,1.393,.013,.01,.005,0,1.928,10.942);
 occlude(.021,.021,10.018,2.236,2.117);
 for(const g of [shell,glass,deck,trim,living,galley,wet,suite,bed,door,steps,leaf,table,pedestal,feet,roof,shades]){
   pack(g);
   for(const q of g.children)if(q.material?.transparent||q.material?.isMeshBasicMaterial)q.castShadow=false
 }
 for(const o of shades.children){o.castShadow=false;o.receiveShadow=false;o.renderOrder=3}
 setOpen(0);setLounge(0);
 const views=[
   {name:'外觀',eye:[8.075,2.967,-2.693],look:[0,2.739,3.559],fov:39},
   {name:'客廳',eye:[.827,2.912,3.857],look:[-.203,2.552,.425],fov:74},
   {name:'臥室',eye:[.846,2.913,8.356],look:[-.293,2.423,10.024],fov:79},
   {name:'廚房',eye:[.947,3.031,3.191],look:[-.708,2.674,4.924],fov:76},
   {name:'衛浴',eye:[1.018,2.79,7.296],look:[-.635,2.68,7.325],fov:89}
 ];
 const walk={start:[.646,doorZ],stairs:[1.075,2.65,4.774,5.626],blocks:[
   [-1.081,1.036,-.762,-.419],[-1.08,-.149,-.151,3.755],[-.256,.486,.171,1.08],[-.163,.508,1.209,2.433],
   [-1.081,-.373,3.809,6.296],[-1.08,.559,6.299,6.46],[-1.08,.552,8.084,8.252],
   [-1.081,.308,6.456,7.546],[-1.081,.072,7.543,8.081],
   [-1.081,-.515,8.256,8.951],[-1.081,-.56,8.946,9.281],[-1.081,.963,9.266,10.751],[-1.081,1.081,11.002,11.179]
 ]};
 return {setOpen,setLounge,views,cut(on){roof.visible=!on},walk}
}
