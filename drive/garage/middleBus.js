// Coachwork generated locally in metres. Front is -Z, kerb side +X.
// The three coach bodies share fasteners, lamp beads and component builders.
import * as T from '../vendor/three.module.min.js';
const {sin,cos,PI,abs,sqrt,pow}=Math, tau=2*PI, sides=[-1,1];
const busSpec={
 citybus:[12.06,2.50,3.186,.47825,[-3.29,2.585],2.096,1.836],
 coach2:[12.20,2.50,3.49,.507,[-3.52,2.48],2.07,1.83],
 coach3:[12.20,2.50,3.59,.503,[-3.47,1.88,3.23],2.07,1.83]
};
export function makeBus(id,far=false,series=0){
 // Alternate coach body fittings at identical axle and chassis coordinates.
 const bay=series===1, tour=series===2;
 const city=id==='citybus',tri=id==='coach3', [L,W,H,R,ax,frontTrack,rearTrack]=busSpec[id],root=new T.Group();
 root.name=id+(far?' · 遠':' · 近');
 const z0=-L/2,z1=-z0, w=W/2, top=H-.2055, sill=city?1.066:tri?1.72:1.57;
 const mat=(color,roughness=.47,metalness=.08)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
 const paint=mat(0xffffff,.29,.32);paint.userData.paint=true;
 const trim=mat(0x15191e,.45),metal=mat(0xb9bdba,.27,.72),rubber=mat(0x1e2022,.86,0),head=mat(0xdde6df,.22,.5);
 const red=mat(0xa81617,.22),orange=mat(0xf39f23,.24),offwhite=mat(0xecece6,.42),blue=mat(0x1c5375,.63);
 const strip=city?mat(0xc32227,.33,.21):tri?(bay?mat(0x324459,.33):tour?mat(0xe6cf98,.36):offwhite):mat(0x146958,.31,.27);
 const signal=city?mat(0x214c93,.32):tri?mat(bay?0xb58b43:tour?0x7b3845:0x4b9eb2,.32):mat(0x393b51,.29);
 const glass=mat(far?0x24383f:0x28434b,.118,.1);
 if(!far){glass.transparent=true;glass.opacity=city?.43:.54;glass.depthWrite=false;glass.forceSinglePass=true;}
 const drape=mat(tri?(bay?0xd4ba8d:tour?0x733c4a:0x777f8a):0x7d6355,.83,0),interior=mat(0x3f484a,.8);
 const geoPool=new Map();
 function add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');root.add(o);return o;
 }
 const cube=new T.BoxGeometry();
 function box(c,x,y,z,b,h,d,rx=0,ry=0,rz=0){
  if(b<.0001||d<.0001||h<.0001)return;
  const o=add(cube,c,x,y,z,rx,ry,rz);o.scale.set(b,h,d);return o;
 }
 function cyl(m,x,y,z,r,d,axis='x',N=far?12:24){
  const key=r+'/'+d+'/'+N;
  if(!geoPool.has(key))geoPool.set(key,new T.CylinderGeometry(r,r,d,N));
  return add(geoPool.get(key),m,x,y,z,axis==='z'?PI/2:0,0,axis==='x'?PI/2:0);
 }
 function bar(m,p,q,r){
  const a=new T.Vector3(...p),b=new T.Vector3(...q),u=a.clone().lerp(b,.5),o=cyl(m,u.x,u.y,u.z,r,a.distanceTo(b),'y',6);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
 }
 // Curved surfaces are open grid strips, sharing normals between samples.
 function patch(m,n,k,fn){
  const pos=[],idx=[],uv=[];
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/k,a=pos.length/3;
   pos.push(...fn(u,v));uv.push(u,v);
   if(i*j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return add(g,m);
 }
 const lip=city?.207:.23,deck=city?.369:1.37;
 box(trim,0,.411,0,1.85,.28,L-.60);
 box(interior,0,deck,0,W-.09,.075,L-.51);
 // Roof has a continuous barrel roll over the two rain gutters.
 patch(paint,far?6:18,1,(u,v)=>[(w-.018)*sin((u-.5)*PI),top-.173+.173*cos((u-.5)*PI),z0+.306+v*(L-.53)]);
 box(interior,0,top-.178,0,W-.066,.061,L-.55);
 // Short roof fairings close the gap between the curved cap and canopy.
 for(const side of sides){
  const z=side<0?z0+.319:z1-.221;
  box(paint,0,top-.104,z,W-.03,.143,.246);
  if(!far){
   for(const k of sides){
    box(trim,k*(w-.173),top-.043,z,.076,.035,.519);
   }
  }
 }
 const roofL=city?3.77:tri?(bay?3.74:tour?4.19:4.87):4.11,roofZ=city?.665:tri?(bay?1.19:tour?-.64:.17):.71;
 box(offwhite,0,top+.047,roofZ,1.87,.235,roofL-.18);
 for(const k of sides)box(offwhite,0,top+.017,roofZ+k*(roofL/2-.045),1.84,.133,.251,-k*.43);
 for(const k of [-1,0,1]){
  const z=roofZ+k*roofL*.29;
  cyl(trim,0,top+.171,z,.407,.029,'y',far?10:22);
  cyl(metal,0,top+.193,z,.092,.025,'y',8);
  if(!far){
   for(let i=-5;i<=5;i++)box(metal,0,top+.195,z+i*.069,2*sqrt(.16-(i*.069)**2),.011,.014);
  }
 }
 box(offwhite,0,top+.067,-3.46,.78,.162,.79);
 box(trim,0,top+.074,3.86,.73,.069,.61);
 // Tyres, dish, hub, tubeless holes, lugs and recessed wells.
 function wheel(k,z,i){
  const front=i===0,tw=city?.275:.289,outer=(front?frontTrack:rearTrack)*.5+(front?tw*.5:tw+.012);
  const cx=outer-tw*.5;
  cyl(rubber,k*cx,R,z,R,tw);
  cyl(trim,k*(outer+.001),R,z,R*.891,.007);
  cyl(metal,k*(outer+.006),R,z,R*.649,.019);
  cyl(interior,k*(outer+.017),R,z,R*.533,.009);
  cyl(metal,k*(outer+.029),R,z,R*.414,.034);
  cyl(front?metal:trim,k*(outer+.055),R,z,.126,.077);
  if(far)return;
  if(!front)cyl(rubber,k*(cx-tw-.021),R,z,R,tw);
  // Stepped, moulded shoulder on the outward sidewall.
  patch(rubber,24,3,(u,v)=>[k*(outer+.024*sin(v*PI)),R+cos(tau*u)*R*(.65+.35*v),z+sin(tau*u)*R*(.65+.35*v)]);
  for(let j=0;j<10;j++){
   const a=j*tau/10,dy=cos(a),dz=sin(a);
   cyl(trim,k*(outer+.048),R+dy*.215,z+dz*.215,.038,.009,'x',8);
   cyl(metal,k*(outer+.062),R+dy*.153,z+dz*.153,.018,.036,'x',6);
  }
  box(rubber,k*(w-.148),.344,z+R+.076,.28,.459,.042);
 }
 const curve=R+.065,cz=z0+(city?.264:tri?.397:.318),dz=z1-.21;
 const entrance=city?1.199:1.05;
 const frontDoor=[cz+.032,cz+.032+entrance],midDoor=city?[-.026,1.242]:tri?[-.44,.51]:[.18,1.17];
 const doorHeight=city?2.58:2.76;
 function door(a,b,near){
  const h=doorHeight-lip-.086;
  box(trim,w-.04,lip+.052,(a+b)/2,.068,.149,b-a);
  box(trim,w-.04,doorHeight-.046,(a+b)/2,.068,.116,b-a);
  for(const z of [a+.034,b-.034])box(trim,w-.015,lip+h*.5+.043,z,.04,h+.061,.074);
  if(!far){
   for(let j=0;j<(city?1:4);j++){
    box(interior,w-.14-j*.206,lip+.05+j*.253,(a+b)/2,.252,.079,b-a-.047);
    box(orange,w-.014-j*.206,lip+.079+j*.253,(a+b)/2,.071,.023,b-a-.08);
   }
   for(const z of [a+.084,b-.084])bar(orange,[w-.089,.317,z],[w-.089,doorHeight-.02,z],.017);
  }
  box(interior,w+.005,lip+.098,(a+b)/2,.026,.094,b-a);
  const count=city?2:1;
  for(let n=0;n<count;n++){
   const t=(b-a)/count,z=a+(n+.5)*t;
   box(trim,w+.018,1.104,z,.024,.081,t);
   for(const k of sides)box(trim,w+.013,lip+h*.5+.048,z+k*(t*.5-.035),.023,h-.035,.068);
   box(trim,w+.014,doorHeight-.087,z,.024,.055,t);
   for(const [lo,hi] of [[lip+.184,1.065],[1.138,doorHeight-.105]]){
    box(glass,w+.029,(lo+hi)/2,z,.009,hi-lo,t-.142);
    if(!far){
     box(metal,w+.023,hi,z,.014,.018,t-.134);
     box(orange,w+.032,(lo+hi)/2,z-.21*t,.018,(hi-lo)*.84,.024);
    }
   }
   if(!far){
    for(const end of [-1,1])box(trim,w+.029,lip+.05+h*.5,z+end*(t*.5-.019),.012,h,.031);
    box(metal,w+.038,1.123,z,.018,.023,t-.077);
    box(red,w+.035,.305,z,.016,.047,t-.128);
   }
  }
  box(offwhite,w,doorHeight+.037,(a+b)/2,.039,.074,b-a);
  if(!far){
   box(trim,w+.021,doorHeight+.087,(a+b)/2,.069,.057,b-a-.05);
   box(head,w+.037,doorHeight+.063,(a+b)/2,.037,.013,.35);
   for(let i=0;i<2;i++)box(orange,w+.039,.588+i*1.55,b-.057,.018,.132,.025);
   if(!near&&city){
    const y=1.138,z=a+.183;
    box(blue,w+.041,y,z,.026,.227,.227);
    cyl(head,w+.058,y+.066,z-.016,.02,.003,'x',12);
    cyl(head,w+.058,y-.018,z-.016,.053,.003,'x',16);
    cyl(blue,w+.06,y-.018,z-.016,.043,.003,'x',16);
    box(head,w+.062,y+.013,z-.016,.004,.068,.014);
    box(head,w+.062,y+.003,z+.015,.004,.014,.07);
    box(head,w+.062,y-.02,z+.057,.004,.06,.014,.32);
   }
  }
 }

 function skin(k,a,b,lo,hi,c=paint,offset=0){
  box(c,k*(w-.019+offset),(lo+hi)*.5,(a+b)*.5,.038,hi-lo,b-a);
 }
 function band(k,a,b,lo,hi){
  if(b-a<.002)return;
  skin(k,a,b,lo,hi);
  const a1=city?.746:tri?1.425:1.275;
  if(lo<a1)skin(k,a,b,Math.max(lo,a1-.25),a1,strip,.005);
  if(lo<a1+.081)skin(k,a,b,Math.max(lo,a1+.026),a1+.081,signal,.006);
  if(lo<.41)skin(k,a,b,.285,.363,trim,.007);
  if(!far&&b-a>.42){
   const n=Math.ceil((b-a)/(city?1.63:1.245));
   for(let i=0;i<n;i++){
    const z=a+(b-a)*(i+.5)/n;
    skin(k,z-(b-a)/(2*n),z-(b-a)/(2*n)+.012,lo+.024,hi-.006,trim,.007);
    if(hi-lo>.37){
     box(trim,k*(w+.011),hi-.12,z,.025,.064,.171);
     box(metal,k*(w+.026),hi-.11,z,.018,.024,.136);
    }
    if(lo<.44)box(orange,k*(w+.016),.437,z-.134,.013,.048,.145);
   }
  }
 }
 for(const k of sides){
  ax.forEach((z,i)=>wheel(k,z,i));
  // Recessed wheel arches cut out of actual side panels, no dark decals.
  const gaps=ax.map(z=>[z-curve,z+curve,'wheel']);
  if(k>0)gaps.push([...frontDoor,'door'],[...midDoor,'door']);
  gaps.sort((a,b)=>a[0]-b[0]);
  let last=cz;
  for(const [a,b,t] of gaps){
   band(k,last,a,lip,sill);
   if(t==='wheel'){
    const z=(a+b)/2;
    const arch=(u,v)=>[k*w,R+curve*sin(u*PI)+(sill-R-curve*sin(u*PI))*v,z-curve*cos(u*PI)];
    patch(paint,far?8:22,1,arch);
    patch(trim,far?8:22,1,(u,v)=>[k*(w+.011),R+(curve+.038*v)*sin(u*PI),z-(curve+.038*v)*cos(u*PI)]);
    patch(rubber,far?8:22,1,(u,v)=>[k*(w-.382*v),R+curve*sin(u*PI),z-curve*cos(u*PI)]);
    if(!city){
     const v=tri?1.425:1.275;
     skin(k,a,b,v-.25,v,strip,.005);skin(k,a,b,v+.026,v+.081,signal,.006);
    }
   }else door(a,b,a===frontDoor[0]);
   last=b;
  }
  band(k,last,dz,lip,sill);
  // Doorways divide full height glass. Both sides use independent bay lengths.
  const spans=k>0?[[frontDoor[1],midDoor[0],city||bay?4:3],[midDoor[1],dz-.58,city||tour?3:4]]:[[cz,dz-.58,city||bay?9:tour?7:8]];
  const eave=top-.194;
  for(const [a,b,n] of spans){
   const step=(b-a)/n;
   for(let j=0;j<n;j++){
    const z=a+(j+.5)*step;
    skin(k,z-step/2,z-step/2+.064,sill,eave,trim);
    skin(k,z-step/2+.064,z+step/2,sill+.039,eave-.041,glass,-.01);
    if(city){
     skin(k,z-step/2,z+step/2,eave-.369,eave-.328,trim,.006);
     if(!far)skin(k,z,z+.037,eave-.329,eave-.023,trim,.007);
    }else if(!far){
     for(let q=0;q<4;q++){
      const x=q*.029;
      box(drape,k*(w-.086+(q%2)*.019),.5*(sill+eave),z-.5*step+.113+x,.040,eave-sill-.044,.033);
     }
    }
   }
   skin(k,a,b,sill,sill+.061,trim,.005);
   skin(k,a,b,eave-.058,eave,trim,.004);
  }
  skin(k,dz-.59,dz,sill,eave,paint);
  if(k>0)for(const [a,b] of [frontDoor,midDoor])skin(k,a,b,doorHeight+.045,eave,trim);
  if(k<0){
   const z=cz+1.06;
   skin(k,cz+.156,cz+.205,sill,eave,trim,.003);
   skin(k,cz+.128,cz+1.55,sill+.243,sill+.273,trim,.006);
   skin(k,z,z+.034,sill+.254,eave,trim,.009);
  }
  skin(k,cz,dz,eave,eave+.105,paint);
  skin(k,cz,dz,eave-.022,eave+.003,metal,.013);
  if(!far){
   for(let i=0;i<8;i++)skin(k,z1-1.147,dz-.018,.48+i*.062,.513+i*.062,trim,.009);
   if(city){
    // Window rail, push-open pane and contrasting accent stripe.
    for(const [a,b] of spans){
     skin(k,a,b,sill-.04,sill-.014,signal,.009);
     // Lower trim stops at the wheel cutouts.
    }
    for(let j=0;j<3;j++){
     const end=dz-.2-j*.132;
     patch(j===1?signal:strip,9,1,(u,v)=>[k*(w+.013),sill+u*(eave-sill),end-.279*u*u-.084*v]);
    }
   }else{
    // Two compound sweeps in the tour fleet livery.
    for(let j=0;j<2;j++)patch(j?signal:strip,28,1,(u,v)=>[k*(w+.013),1.39+.244*Math.sin(u*PI-1.16)+v*(j?.034:.095)-j*.062,z0+.433+u*(k>0?3.44:4.73)+(k>0?1.234:0)]);
   }
  }
 }

 // Raked windscreens, curved A pillars, sweeping masks and radiused shoulders.
 const waist=city?.927:tri?1.192:1.048;
 function face(front,u,y,offset=0){
  const side=u*2-1,round=front?(city?.266:tri?.397:.318):.21;
  const t=Math.max(0,(y-waist)/(top-waist));
  const nose=(front?((tri?.236:city?.119:.207)*t*t):.049*t);
  const cut=pow(abs(side),front?(tri?4.8:7):11);
  return [side*w,y,front?z0+.035+nose*(1-cut)+(round-.035)*cut-offset:z1-.028-nose*(1-cut)-(round-.028)*cut+offset];
 }
 function panel(front,m,a,b,y0,y1,d=0,n=far?10:26,v=1){
  patch(m,n,v,(u,t)=>face(front,a+(b-a)*u,y0+(y1-y0)*t,d));
 }
 for(const front of [false,true]){
  const high=front?waist:city?1.315:1.853;
  const topScreen=front?top-(city?.572:.289):top-.485;
  const valance=front?.46:.517;
  panel(front,paint,0,1,lip,valance);
  panel(front,trim,0,1,valance,valance+.059,.005);
  panel(front,paint,0,1,valance+.059,high);
  panel(front,trim,0,1,high,high+.06,.016);
  panel(front,glass,.044,.956,high+.054,topScreen,.003,far?12:34,far?2:7);
  for(const [a,b] of [[0,.042],[.958,1]])panel(front,trim,a,b,high,topScreen,.012,5,5);
  panel(front,trim,0,1,topScreen-.012,topScreen+.071,.009);
  panel(front,city&&front?trim:paint,0,1,topScreen+.065,top-.131,0,far?8:24,2);
  panel(front,paint,.0,1.,top-.133,top-.042,-.047);
  patch(paint,far?8:26,3,(u,v)=>{
   const q=face(front,u,top-.043,-.047);
   return [q[0]*(1.-.021*v),q[1]+v*.036,q[2]+v*((front?cz:dz)-q[2]+(front?.19:-.19))];
  });
  const z=front?z0:z1;
  // Recessed air intake, curb lights and a continuous painted bumper.
  panel(front,trim,.05,.95,lip+.026,lip+.069,.015,21);
  if(front&&!far){
   panel(true,trim,.276,.724,.311,.458,.026,20);
   panel(true,metal,.207,.793,.472,.483,.011,19);
   for(let i=0;i<13;i++){
    const t=face(true,.299+.033*i,.388,.031);
    box(interior,...t,.028,.089,.014);
   }
  }
  box(trim,0,.331,z+(front?.014:-.028),.587,.179,.108);
  box(city?blue:offwhite,0,.329,z+(front?-.051:.029),.402,.143,.027);
  if(!far){
   for(let i=-3;i<=3;i++)box(city?offwhite:trim,i*.046,.33,z+(front?-.067:.046),.023,.061,.008);
   if(front){
    for(const k of sides){
     const p=face(true,.5+k*.255,high+.074,.046),q=face(true,.5+k*.255+.089,high+.417,.051);
     bar(trim,p,q,.013);
     bar(trim,face(true,.5+k*.255-.087,high+.343,.049),face(true,.5+k*.255+.161,high+.475,.049),.019);
     cyl(trim,...p,.038,.03,'z');
    }
   }else{
    for(let i=0;i<8;i++){const y=.681+.057*i;panel(false,trim,.192,.808,y,y+.039,.021,9);}
    panel(false,red,.39,.61,topScreen+.109,topScreen+.166,.026,12);
   }
  }
  if(front&&series){
   for(let j=0;j<(bay?3:2);j++){
    const y=.606+j*.072;
    panel(true,bay?trim:metal,.308,.692,y,y+.032,.034,22);
   }
   if(tour)panel(true,trim,.14,.86,waist-.225,waist-.12,.023,24);
  }
  for(const k of sides){
   const left=k<0;
   const center=left?.144:.856;
   const low=front?.52:.575;
   const height=front?(city?.241:.339):city?.607:tri?.924:1.051;
   const span=front?(tri?.114:.094):tri?.046:.057;
   patch(trim,far?4:12,2,(u,v)=>face(front,center+span*(u*2-1)*(1.-v*.12)+k*(v-.5)*(front?.02:.046),low+v*height+(front?.043:0)*(u-.5)*k,.027));
   if(front){
    if(!city){
     // A tapered wing over the lamps and two-level touring fascia.
     patch(tri?offwhite:metal,11,1,(u,v)=>face(true,.5+k*(.475-.466*u),
       waist-.043-(bay?.024:tour?.175:.095)*u+(tour?.073:.039)*v+.052*cos(u*PI),.065));
     patch(trim,12,1,(u,v)=>face(true,.5+k*(.465-.193*u),
       low+.325-.19*u+.063*v,.041));
     if(tri&&!bay)patch(signal,10,1,(u,v)=>face(true,.5+k*(.302-.286*u),.491-.111*u+.065*v,.029));
    }
    for(const [j,r] of [[0,city?.077:.085],[1,.06]]){
     if(bay){
      const ua=center-.061+j*.064;
      panel(true,metal,ua,ua+.06,low+.095,low+.223,.059,8);
      panel(true,head,ua+.004,ua+.056,low+.104,low+.214,.064,8);
      continue;
     }
     const x=center+k*(j-.5)*.064;
     const t=face(true,x,low+height*.52,.058);
     cyl(metal,...t,r+.015,.041,'z',far?8:19);
     cyl(head,t[0],t[1],t[2]-.024,r,.026,'z',far?8:19);
     if(!far){
      cyl(interior,t[0],t[1],t[2]-.042,r*.666,.014,'z',16);
      cyl(head,t[0],t[1],t[2]-.052,r*.44,.016,'z',13);
      if(!city){
       const z=face(true,center+.019*k,.453,.055);
       box(head,z[0],z[1],z[2],.246,.018,.034);
      }
     }
    }
    const lamp=face(true,center,.351,.011);
    box(trim,...lamp,.244,.113,.115);
    box(head,lamp[0],lamp[1],lamp[2]-.047,.151,.052,.053);
    panel(true,orange,center-.066,center+.066,low+.011,low+.042,.046,6);
   }else{
    for(let j=0;j<4;j++){
     const h=height/4,ystart=low+j*h;
     const clr=[red,head,orange,red][j],lampX=center+k*((j+.5)/4-.5)*.046;
     if(city||tri)patch(clr,6,2,(u,v)=>face(false,lampX+span*(u*2-1)*.80,ystart+.012+(h-.029)*v,.041));
     else {
      const a=face(false,lampX,ystart+h*.5,.059);
      cyl(metal,...a,.112,.041,'z',far?8:20);
      cyl(clr,a[0],a[1],a[2]+.019,.092,.036,'z',far?8:20);
     }
     if(!far&&tri){
      for(let r=0;r<3;r++)panel(false,clr,lampX-.028,lampX+.028,ystart+.025+r*.052,ystart+.041+r*.052,.047,6);
     }
    }
   }
   if(!far){
    for(let j=0;j<3;j++){
     const a=face(front,center+(j-1)*.037,top-.189,.021);
     box(front?orange:red,...a,.061,.029,.034);
    }
   }
  }
 }
 for(let i=0;i<(city?2:4);i++){
  const y=.598+.058*i;panel(true,trim,.264,.736,y,y+.038,.021,11);
  if(!far)panel(true,metal,.279,.721,y+.035,y+.04,.026,13);
 }
 panel(true,strip,.093,.907,waist-.08,waist-.035,.043,24);
 if(!far){
  // Glazed corners are turned into the sealed header and roof.
  for(const f of [true,false]){
   const h=f?waist:city?1.315:1.853;
   const kMax=f?top-(city?.572:.289):top-.485;
   for(const s of sides){
    patch(trim,4,4,(u,t)=>face(f,.5+s*(.437+.023*u),h+t*(kMax-h),.018));
    const band=city?.718:tri?1.407:1.234;
    if(!f&&s===1){
     panel(f,strip,.182,.818,band,band+.071,.038,22);
     panel(f,signal,.182,.818,band-.066,band-.037,.039,22);
    }
   }
  }
  if(!city){
   panel(false,trim,.212,.788,1.505,1.546,.035,23);
   for(let k=0;k<5;k++)panel(false,trim,.231,.769,1.185+k*.043,1.208+k*.043,.033,15);
   for(let i=0;i<5;i++)box(red,(i-2)*.173,.439,z1+.01,.112,.022,.017);
   for(const k of sides){
    // Solid kicks below the driver's quarterlights and back swept C-pillars.
    patch(paint,12,1,(u,v)=>[k*(w+.004),sill+(top-sill-.177)*u,dz-.562-.364*u*u-v*.128]);
   }
  }
 }
 // Split passenger mirrors and convex kerb pane under the right main mirror.
 for(const k of sides){
  const x=k*(w+.199),z=z0-(city?.106:.303),y=top-.627;
  bar(trim,[k*(w-.043),top-.365,cz+.02],[x,top-.368,z],.052);
  bar(trim,[x,top-.345,z],[x,y-.212,z],.03);
  box(trim,x,y,z,.205,.483,.153,0,-k*.18);
  box(glass,x,y+.036,z+.081,.175,.357,.018,0,-k*.18);
  if(!far)box(metal,x,y-.168,z+.081,.158,.085,.021,0,-k*.18);
  box(city?trim:paint,x,y,z-.074,.192,.441,.039,0,-k*.18);
  if(!far){
   box(orange,x,y-.123,z-.094,.155,.026,.028,0,-k*.18);
   const bracketX=k*(w+.04);
   box(trim,bracketX,top-.392,cz+.021,.141,.096,.201);
   if(city&&k>0){
    bar(trim,[x,top-.375,z],[x-.245,top-.471,z-.092],.018);
    box(trim,x-.245,top-.474,z-.099,.218,.113,.112,.479);
   }
  }
 }
 // LED panels are printed locally using a dot mask, not photographs.
 function sign(text,x,y,z,width,height,rot){
  box(trim,x,y,z,width+.072,height+.061,.039,0,rot);
  if(typeof document==='undefined')return;
  const c=document.createElement('canvas');c.width=512;c.height=96;
  const g=c.getContext('2d');g.fillStyle='#090f11';g.fillRect(0,0,512,96);
  g.fillStyle='#ffb033';g.textAlign='center';g.textBaseline='middle';
  g.font='bold 76px "Microsoft JhengHei", sans-serif';g.fillText(text,256,50,488);
  for(let i=0;i<512;i+=4){g.fillStyle='rgba(15,18,19,.47)';g.fillRect(i,0,1,96);if(i<96)g.fillRect(0,i,512,1)}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const m=mat(0xffffff,.4);m.map=tex;m.emissiveMap=tex;m.emissive.setRGB(.74,.69,.61);
  add(new T.PlaneGeometry(width,height),m,x+.032*sin(rot),y,z+.032*cos(rot),0,rot);
 }
 if(city){
  sign('815  故宮博物院',0,top-.329,z0+.088,1.745,.291,PI);
  sign('815',0,top-.299,z1-.055,.613,.221,0);
  sign('815  故宮博物院',w+.021,top-.456,-3.736,1.397,.235,PI/2);
 }else if(!far){
  sign(tri?'觀 光':'遊 覽',-.647,waist+.212,z0+.022,.673,.167,PI);
 }
 // Interior geometry below each real window bay.
 if(!far){
  box(trim,0,waist-.065,z0+.53,W-.237,.239,.479);
  // Separate farebox, card reader, driver binnacle, steering column and wheel.
  const wheelX=-.603,wheelY=waist+.182,wheelZ=z0+.782;
  bar(trim,[wheelX,waist-.156,z0+.461],[wheelX,wheelY,wheelZ],.031);
  add(new T.TorusGeometry(.192,.015,6,19),trim,wheelX,wheelY,wheelZ,1.061,0,0);
  box(interior,wheelX,wheelY,wheelZ,.335,.029,.042);
  box(trim,wheelX,wheelY,wheelZ,.103,.068,.089);
  box(interior,-.615,waist+.834,z0+.734,.261,.312,.196,-.016);
  box(trim,0,top-.376,z0+.33,.343,.115,.055,0,.163);
  box(glass,0,top-.376,z0+.36,.318,.095,.019,0,.163);
  box(trim,0,top-.233,z0+.33,.033,.143,.033);
  if(city){
   box(interior,.152,.758,z0+1.063,.376,.721,.212);
   box(blue,.152,1.17,z0+1.083,.307,.17,.176,-.265);
   box(orange,.152,1.177,z0+.994,.187,.078,.013,-.265);
   box(interior,.119,1.57,z0+1.691,.057,1.599,.057);
  }
  for(const k of sides){
   box(interior,.737*k,top-.281,0,.456,.214,L-2.206);
   box(head,.587*k,top-.393,0,.041,.023,L-2.27);
   if(!city)box(drape,.494*k,top-.265,z0+.607,.874,.14,.25);
  }
  box(interior,-.648,waist+.039,z0+.639,.553,.137,.217);
  box(blue,-.658,waist+.278,z0+1.024,.512,.692,.182,-.09);
  box(trim,-.658,waist+.624,z0+1.024,.311,.218,.178);
  const rowCount=city?10:11,cushion=city?blue:interior;
  for(let i=0;i<rowCount;i++){
   const z=z0+2.256+i*(city?.921:.868);
   if(z>z1-.461)break;
   for(const k of sides){
    if(k>0&&z>midDoor[0]-.33&&z<midDoor[1]+.17)continue;
    if(city&&i<5&&k>0)continue;
    const y=city?(z>1.86||i===0?1.066:.808):deck+.427;
    for(let j=0;j<2;j++){
     const x=k*(.592+.432*j);
     box(cushion,x,y,z,.401,.126,.402);
     box(cushion,x,y+.351,z+.231,.393,.646,.118,.094);
     if(!city)box(offwhite,x,y+.659,z+.232,.276,.146,.135,.088);
    }
   }
  }
  if(city){
   for(const k of sides){
    bar(orange,[k*.616,2.17,-4.96],[k*.616,2.17,4.77],.021);
    for(let j=0;j<7;j++){
     const z=-4.702+j*1.435;
     bar(orange,[k*.616,.411,z],[k*.616,2.464,z],.021);
     box(trim,k*.616,2.053,z+.35,.029,.206,.037);
     box(orange,k*.616,1.954,z+.35,.034,.037,.148);
    }
   }
  }
 }
 root.userData.spec=busSpec[id];root.updateMatrixWorld(true);
 return root;
}
