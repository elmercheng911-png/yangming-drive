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
 // Close-up components. Arc profiles keep tyre & lens detail smooth without
 // spending triangles on invisible cylinder closures under every rim.
 const chrome=mat(0xd5dbda,.166,.83),steel=mat(0x56616a,.30,.76), reflect=mat(0x93b5c7,.078,.93);
 const amber=mat(0xffb754,.28,.24),ledRed=mat(0xee4433,.19,.27);
 const lid=mat(0x9cabbb,.111,.19),pane=mat(0x7691a4,.087,.26);
 for(const [m,a] of [[lid,.223],[pane,.27]]){m.opacity=a;m.transparent=true;m.depthWrite=false;m.forceSinglePass=true;}
 function soften(c,x,y,z,b,h,d,r,rx=0,ry=0,rz=0){
  r=Math.min(r,b*.48,h*.48,d*.48);
  if(far)return box(c,x,y,z,b,h,d,rx,ry,rz);
  const key=['soft',b,h,d,r].join('/');
  if(!geoPool.has(key)){
   const g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position,n=g.attributes.normal;
   const v=new T.Vector3(),q=new T.Vector3(),l=new T.Vector3(b,h,d).multiplyScalar(.5).addScalar(-r);
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    for(const k of ['x','y','z']){q[k]=Math.sign(v[k])*l[k];v[k]=abs(v[k])>.45?Math.sign(v[k]):0;}
    v.normalize();q.addScaledVector(v,r);
    p.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,v.x,v.y,v.z);
   }
   geoPool.set(key,g);
  }
  return add(geoPool.get(key),c,x,y,z,rx,ry,rz);
 }
 // Radial profiles of convex glass, rolled edges, tyre shoulders & inner dishes.
 function spin(m,x,y,z,axis,points,n=28){
  const f=(u,v)=>{
   const [r,d]=points[Math.round(v*(points.length-1))],a=sin(tau*u)*r,b=cos(tau*u)*r;
   return axis==='z'?[x+a,y+b,z+d]:axis==='y'?[x+a,y+d,z+b]:[x+axis*d,y+a,z+b];
  };
  patch(m,n,points.length-1,f);
 }
 const lip=city?.207:.23,deck=city?.369:1.37;
 box(trim,0,.411,0,1.85,.28,L-.60);
 box(interior,0,deck,far||city?0:.793,city&&!far?1.144:W-.09,.075,L-.51-(far||city?0:1.586));
 if(!city&&!far)box(interior,-.251,.639,z0+.915,1.793,.068,1.679);
 if(!far){
  for(const k of sides){
   let a=z0+.27;
   for(const z of ax){
    if(city)box(interior,.88*k,deck,(a+z-R-.086)*.5,.628,.075,z-R-.086-a);
    // Never let low-floor slab edges show through wheel cutouts.
    box(trim,k*.616,.698,z,.075,1.06,2*R+.155);
    if(city){
     // An enclosed raised plinth separates seat bottoms from the wheelhouse.
     box(trim,.881*k,1.061,z,.64,.069,2*R+.286);
     for(const q of sides)box(trim,.874*k,.723,z+q*(R+.084),.661,.671,.033);
    }else box(trim,.881*k,1.156,z,.618,.074,2*R+.155);
    a=z+R+.086;
   }
   if(city)box(interior,.88*k,deck,(a+z1-.26)*.5,.628,.075,z1-.26-a);
  }
 }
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
 soften(offwhite,0,top+.047,roofZ,1.87,.235,roofL-.18,.058);
 if(!far){
  for(const k of sides){
   const off=city?.708:tri?.67:.63;
   box(steel,k*off,top+.166,roofZ,.328,.004,roofL-.57);
   for(let j=0;j<13;j++)box(metal,k*(off+.024*(j-6)),top+.17,roofZ,.009,.008,roofL-.57);
   for(let j=0;j<5;j++)box(offwhite,k*off,top+.179,roofZ+(j-2)*(roofL-.57)*.241,.343,.01,.032);
   for(let j=0;j<3;j++)box(steel,k*.936,top+.085,roofZ,.007,.012,roofL-.355).position.y-=j*.031;
   for(const z of [-3.46,3.86]){
    box(steel,.29*k,top+.158,z,.041,.025,.333);
    box(trim,.324*k,top+.12,z,.053,.051,.101);
   }
  }
 }
 for(const k of sides)box(offwhite,0,top+.017,roofZ+k*(roofL/2-.045),1.84,.133,.251,-k*.43);
 for(const k of [-1,0,1]){
  const z=roofZ+k*roofL*.29;
  cyl(trim,0,top+.171,z,.407,.029,'y',far?10:22);
  cyl(metal,0,top+.193,z,.092,.025,'y',8);
  if(!far){
   spin(metal,0,top,z,'y',[[.410,.169],[.406,.19],[.388,.193],[.381,.186]],28);
   for(let i=0;i<9;i++){
    const a=i*tau/9;
    box(interior,.231*sin(a),top+.188,z+.231*cos(a),.094,.004,.268,0,a+.202);
    box(steel,.227*sin(a),top+.196,z+.227*cos(a),.009,.009,.313,0,a);
   }
   for(const q of [.189,.262,.32,.371])spin(metal,0,top,z,'y',[[q,.199],[q+.009,.199]],30);
  }
 }
 box(offwhite,0,top+.067,-3.46,.78,.162,.79);
 box(trim,0,top+.074,3.86,.73,.069,.61);
 // Tyres, dish, hub, tubeless holes, lugs and recessed wells.
 function wheel(k,z,i){
  const front=i===0,tw=city?.275:.289,outer=(front?frontTrack:rearTrack)*.5+(front?tw*.5:tw+.012);
  const cx=outer-tw*.5;
  if(!far){
   const x=k*outer,rr=.295;
   spin(rubber,x,R,z,k,[[.281,.015],[rr+.015,.022],[.36,.029],[R-.052,.023],[R-.024,.014],[R-.006,-.002],[R,-.018],...[1,2,3,4].flatMap(j=>[[R,-tw*j/5+.008],[R-.009,-tw*j/5],[R,-tw*j/5-.008]]),[R,-tw+.009],[R-.016,-tw],[.245,-tw]],36);
   for(const r of [R-.04,R-.086,.339])spin(trim,x,R,z,k,[[r,.029],[r+.004,.03],[r+.008,.029]],36);
   // Longitudinal drainage and staggered shoulder cuts, never outside R.
   for(let j=1;j<=4;j++)spin(trim,x,R,z,k,[[R-.002,-tw*j/5-.006],[R-.002,-tw*j/5+.006]],36);
   for(let j=0;j<56;j++){
    const a=tau*j/56;
    patch(trim,1,2,(u,v)=>{
     const t=a+u*.011+v*.045,r=v===0?R-.028:v===.5?R-.005:R;
     return [x+k*(v===0?.017:v===.5?.0001:-.068),R+r*cos(t),z+r*sin(t)];
    });
   }
   // Raised bead, rolled flange, angled steel rim, and ventilated hub dish.
   const d=front?.048:-.024;
   spin(metal,x,R,z,k,[[rr+.017,.014],[rr+.008,.037],[rr,.042],[rr-.009,.034],[.273,-.002],[.247,d-.015],[.211,d],[.173,d+.009],[.126,d+.01]],40);
   spin(chrome,x,R,z,k,[[.296,.041],[.303,.043],[.309,.039]],44);
   spin(steel,x,R,z,k,[[.129,d+.012],[.122,d+.027],[.112,d+.04],[.056,d+.043],[.001,d+.04]],30);
   spin(metal,x,R,z,k,[[.103,d+.039],[.098,d+.044],[.095,d+.045],[.002,d+.045]],24);
   if(!front&&i===1)cyl(rubber,k*(cx-tw-.021),R,z,R,tw,'x',32);
   for(let j=0;j<10;j++){
    const a=j*tau/10,c=cos(a),s=sin(a);
    spin(steel,x,R+c*.219,z+s*.219,k,[[.042,d-.005],[.039,d+.007],[.033,d+.009]],10);
    spin(trim,x,R+c*.219,z+s*.219,k,[[.034,d+.009],[.001,d+.009]],10);
    cyl(steel,x+k*(d+.014),R+c*.153,z+s*.153,.024,.014,'x',8);
    cyl(chrome,x+k*(d+.03),R+c*.153,z+s*.153,.017,.028,'x',6);
   }
   box(rubber,k*(w-.185),.344,z+R+.076,.35,.459,.042);
   return;
  }
  cyl(rubber,k*cx,R,z,R,tw);
  cyl(trim,k*(outer+.001),R,z,R*.891,.007);
  cyl(metal,k*(outer+.006),R,z,R*.649,.019);
  cyl(interior,k*(outer+.017),R,z,R*.533,.009);
  cyl(metal,k*(outer+.029),R,z,R*.414,.034);
  cyl(front?metal:trim,k*(outer+.055),R,z,.126,.077);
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
   // Flush edge hinges, weatherstrips and rubber safety edges around both leaves.
   for(const z of [a+.031,b-.031]){
    for(const y of [.648,1.806,2.302]){
     cyl(steel,w+.04,y,z,.027,.119,'y',8);
     for(const end of [-1,1])cyl(metal,w+.04,y+.047*end,z,.029,.016,'y',8);
    }
   }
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
     bar(orange,[w-.059,lo+.04,z-.21*t],[w-.059,hi-.04,z-.21*t],.014);
     for(const v of [lo+.016,hi-.016]){
      box(rubber,w+.039,v,z,.01,.027,t-.133);
      box(steel,w+.043,v,z,.01,.009,t-.132);
     }
     for(const k of sides){
      const dz=z+k*(t/2-.08);
      box(rubber,w+.039,(hi+lo)/2,dz,.012,hi-lo-.02,.018);
      for(const l of sides)box(trim,w+.042,(hi+lo)/2+l*((hi-lo)*.5-.022),dz-.012*k,.009,.019,.053,l*k*.766);
     }
     if(lo>1){
      box(steel,w+.042,1.302,z+.137*t,.012,.066,.044);
      cyl(orange,w+.05,1.302,z+.137*t,.019,.013,'x',10);
     }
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
    if(far)skin(k,z-step/2+.064,z+step/2,sill+.039,eave-.041,glass,-.01);
    else{
     const s=z-step/2+.064,t=z+step/2;
     patch(glass,5,4,(u,v)=>[k*(w-.006+.008*sin(u*PI)*sin(v*PI)),sill+.039+v*(eave-sill-.08),s+u*(t-s)]);
     for(const [a0,g] of [[s,1],[t,-1]]){
      box(rubber,k*(w+.005),(sill+eave)*.5,a0,.012,eave-sill-.049,.024);
      box(steel,k*(w+.011),(sill+eave)*.5,a0-.012*g,.009,eave-sill-.071,.009);
      for(const l of sides)box(trim,k*(w+.006),l<0?sill+.071:eave-.077,a0+.017*g,.014,.036,.073,l*g*.766);
     }
     if(city){
      box(steel,k*(w+.009),eave-.362,z,.013,.011,step);
      box(trim,k*(w+.014),eave-.201,z+.027,.028,.104,.032);
     }
    }
    if(city){
     skin(k,z-step/2,z+step/2,eave-.369,eave-.328,trim,.006);
     if(!far)skin(k,z,z+.037,eave-.329,eave-.023,trim,.007);
    }else if(!far){
     const start=z-.5*step+.069,amp=bay?.155:tour?.248:.211;
     // Pleats are gathered at one third height rather than solid posts.
     patch(drape,12,5,(u,v)=>{
      const gather=.54+.46*Math.min(1,abs(v-.33)*2.87);
      return [k*(w-.093+.023*cos(u*tau*5)*gather),sill+.021+v*(eave-sill-.033),
       start+u*amp*gather+.018*cos(u*PI)*v];
     });
     box(signal,k*(w-.088),sill+.33*(eave-sill),start+.25*amp,.044,.055,amp*.63);
     box(drape,k*(w-.094),eave-.088,z,.098,.133,step);
     if(j%3===1)box(red,k*(w+.011),eave-.126,z-step*.5+.031,.032,.136,.023);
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
 // Optics are recessed inside body-matched surrounds. Individual reflectors
 // remain separate from the lightly tinted convex outer acrylic.
 function projector(x,y,z,r){
  spin(steel,x,y,z,'z',[[r+.009,.016],[r+.012,-.005],[r+.009,-.014],[r-.002,-.016]],24);
  spin(chrome,x,y,z,'z',[[r+.004,-.014],[r-.003,-.019],[r-.008,-.018],[r*.75,-.007],[r*.41,.008],[.001,.014]],28);
  spin(reflect,x,y,z,'z',[[r*.66,-.008],[r*.54,-.023],[r*.33,-.03],[.001,-.034]],20);
  spin(lid,x,y,z,'z',[[r-.004,-.018],[r*.71,-.032],[r*.4,-.037],[.001,-.039]],28);
  spin(head,x,y,z,'z',[[r*.26,-.031],[.001,-.035]],16);
  for(let i=0;i<16;i++){
   const a=tau*i/16;
   patch(i%3?metal:steel,1,1,(u,v)=>{
    const q=r*(.652+.189*v),b=a+u*.095;
    return [x+q*sin(b),y+q*cos(b),z-.005-.012*v];
   });
  }
 }
 function headlamp(center,k,low,height,span){
  const cy=low+height*.55;
  if(bay){
   for(let j=0;j<2;j++){
    const u=center+k*(j-.5)*.081;
    const [x,y,z]=face(true,u,cy,.063);
    soften(steel,x,y,z,.199,.168,.067,.022);
    for(let m=-2;m<=2;m++){
     const l=face(true,u+m*.013,cy,.109);
     box(m===0?head:chrome,...l,.026,.118,.009,0,k*m*.126);
    }
    soften(lid,x,y,z-.064,.181,.139,.047,.023);
   }
  }else if(tour){
   const t=face(true,center-.023*k,cy,.068);projector(...t,.093);
   for(let j=0;j<5;j++){
    const p=face(true,center+k*(.034+.014*j),cy+.022*j-.012,.079);
    box(chrome,...p,.031,.085,.024,.032,.11,-k*.14);
    box(head,p[0],p[1],p[2]-.018,.017,.063,.019);
   }
   patch(lid,11,2,(u,v)=>face(true,center+(.023+.086*u)*k,cy-.077+.097*u+.137*v,.107+.007*sin(v*PI)));
  }else{
   for(let j=0;j<2;j++){
    const x=center+k*(j-.5)*(city?.071:.082),r=j?(city?.057:.071):(city?.076:.089);
    projector(...face(true,x,cy+.009*j,.073),r);
   }
  }
  // Thin bright edge around the dark recessed housing tracks the bumper curvature.
  for(const j of [0,1]){
   patch(steel,14,1,(u,v)=>face(true,center+span*(u*2-1)*(1.-j*.12)+k*(j-.5)*.02,low+j*height+.043*(u-.5)*k+.011*v,.036));
  }
  for(const j of [0,1])patch(steel,4,1,(u,v)=>face(true,center+span*(j*2-1)*(1.-u*.12)+k*(u-.5)*.02+.0034*v,low+u*height+.043*(j-.5)*k,.036));
  panel(true,orange,center-.065,center+.065,low+.012,low+.046,.061,8);
  for(let j=-6;j<=6;j++){
   const p=face(true,center+j*.0097,low+.028,.071);
   box(amber,...p,.014,.018,.009);
  }
  const fog=face(true,center,.351,.048);
  soften(trim,...fog,.276,.128,.08,.037);
  soften(steel,fog[0],fog[1],fog[2]-.04,.224,.094,.028,.013);
  for(let i=-3;i<=3;i++)box(i%2?head:chrome,fog[0]+i*.024,fog[1],fog[2]-.059,.021,.059,.013,0,i*.094);
  soften(lid,fog[0],fog[1],fog[2]-.071,.187,.071,.027,.013);
 }
 function tailunit(x,y,h,span,clr,j,k){
  const p=face(false,x,y+h*.5,.055);
  const c=j===2?amber:j===1?head:ledRed;
  if(!city&&!tri||bay){
   const r=bay?.092:.11;
   spin(steel,...p,'z',[[r+.004,-.023],[r+.009,.009],[r,.023],[r-.008,.023]],22);
   spin(clr,...p,'z',[[r-.007,.017],[r-.012,.031],[.001,.03]],20);
   for(let i=0;i<10;i++){
    const a=tau*i/10;
    cyl(c,p[0]+r*.61*cos(a),p[1]+r*.61*sin(a),p[2]+.032,.011,.004,'z',6);
   }
   spin(lid,...p,'z',[[r,.018],[r*.79,.036],[.001,.043]],20);
  }else{
   const b=span*W*.814;
   const h0=h-.019,t=tri?(tour?.038:.019):.014;
   soften(steel,...p,2*b+.022,h0+.008,.036,.014);
   soften(clr,p[0],p[1],p[2]+.018,b*2,h0,.043,Math.min(t,.021));
   const m=city?9:5;
   for(let i=0;i<m;i++){
    for(let q=0;q<3;q++){
     const l=p[0]+b*1.74*(i/(m-1)-.5),d=p[1]+(q-1)*h0*.257;
     box(c,l,d+(tour?(i-2)*k*.009:0),p[2]+.041,b*(city?.15:.28),h0*.094,.008);
    }
   }
   patch(lid,9,3,(u,v)=>[p[0]+b*(2*u-1),p[1]+(v-.5)*h0,p[2]+.045+.007*sin(PI*u)*sin(PI*v)]);
  }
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
    // Dashboard lip, anti-glare sun blind, overhead route console.
    const xy=topScreen-.018;
    box(trim,-.585,xy-.081,z0+.312,1.011,.191,.034,-.046);
    box(steel,-.585,xy-.178,z0+.312,1.02,.017,.052);
    box(interior,.746,xy-.05,z0+.319,.659,.114,.059);
    box(interior,-.743,high+.107,z0+.574,.679,.181,.319,-.071);
    soften(trim,-.624,high+.13,z0+.491,.638,.195,.25,.054);
    box(trim,.213,high+.037,z0+.213,1.566,.111,.213,-.03);
    for(let j=0;j<10;j++)box(steel,-.25+j*.091,high+.093,z0+.186,.071,.015,.029);
    // Washer jets and double pantograph linkage with three-section blade.
    for(const k of sides){
     const a=.5+k*.222;
     const p=face(true,a,high+.058,.059),q=face(true,a+.099,high+.317,.08);
     bar(trim,p,q,.012);
     bar(steel,face(true,a-.03,high+.058,.053),face(true,a+.067,high+.295,.064),.008);
     cyl(trim,...p,.032,.036,'z',12);
     cyl(steel,p[0],p[1],p[2]-.022,.015,.018,'z',8);
     box(trim,...q,.084,.029,.035,0,0,.137);
     for(let j=0;j<5;j++){
      const f=t=>face(true,a-.108+.321*t,high+.228+.106*t,.059);
      bar(trim,f(j/5),f((j+1)/5),.012);
     }
     for(const j of [.22,.81])bar(steel,q,face(true,a-.108+.321*j,high+.229+.106*j,.064),.007);
     box(trim,...face(true,a-.045,high+.018,.051),.041,.021,.03);
    }
   }else{
    for(let i=0;i<8;i++){const y=.681+.057*i;panel(false,trim,.192,.808,y,y+.039,.021,9);}
    const brake=city?topScreen+.356:topScreen+.109;
    if(!city)panel(false,red,.39,.61,brake,brake+.057,.026,12);
    for(let j=0;j<14;j++){
     const u=.40+j*.015;
     if(!city)panel(false,ledRed,u,u+.009,brake+.012,brake+.043,.03,1);
    }
    // Hinged service lids, radiator slats and rear parking transducers.
    for(let j=0;j<8;j++){
     panel(false,steel,.194,.806,.697+.057*j,.705+.057*j,.031,12);
    }
    for(const k of sides){
     const u=.5+k*.301;
     panel(false,steel,u,u+.005,.579,high-.093,.029,1);
     box(steel,...face(false,.5+k*.246,high-.101,.031),.103,.043,.016);
     for(const v of [.226,.37]){
      const p=face(false,.5+k*v,.371,.015);
      cyl(trim,...p,.028,.022,'z',12);
      cyl(steel,p[0],p[1],p[2]+.009,.019,.009,'z',12);
     }
    }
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
     patch(!far&&tri?(bay?chrome:tour?strip:metal):tri?offwhite:metal,11,1,(u,v)=>face(true,.5+k*(.475-(far?.466:.475)*u),
       waist-.043-(bay?.024:tour?.175:.095)*u+(tour?.073:.039)*v+.052*cos(u*PI),.065));
     patch(trim,12,1,(u,v)=>face(true,.5+k*(.465-.193*u),
       low+.325-.19*u+.063*v,.041));
     if(tri&&!bay)patch(signal,10,1,(u,v)=>face(true,.5+k*(far?.302-.286*u:.243-.243*u),.491-.111*u+.065*v,.029));
    }
    if(!far)headlamp(center,k,low,height,span);
    else {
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
    }
    const lamp=face(true,center,.351,.011);
    box(trim,...lamp,.244,.113,.115);
    box(head,lamp[0],lamp[1],lamp[2]-.047,.151,.052,.053);
    panel(true,orange,center-.066,center+.066,low+.011,low+.042,.046,6);
    }
   }else{
    for(let j=0;j<4;j++){
     const h=height/4,ystart=low+j*h;
     const clr=[red,head,orange,red][j],lampX=center+k*((j+.5)/4-.5)*.046;
     if(!far)tailunit(lampX,ystart,h,span,clr,j,k);
     else if(city||tri)patch(clr,6,2,(u,v)=>face(false,lampX+span*(u*2-1)*.80,ystart+.012+(h-.029)*v,.041));
     else {
      const a=face(false,lampX,ystart+h*.5,.059);
      cyl(metal,...a,.112,.041,'z',far?8:20);
      cyl(clr,a[0],a[1],a[2]+.019,.092,.036,'z',far?8:20);
     }
    }
   }
   if(!far){
    // Curved corner cap, side reflectors and bumper return.
    const turn=k===1?.989:.011;
    const ta=turn-.008,tb=turn+.008;
    panel(front,steel,ta,tb,lip+.021,.464,.006,4);
    const cy=front?.502:.526;
    box(trim,k*(w+.003),cy,front?cz+.046:dz-.051,.01,.068,.095);
    box(front?orange:red,k*(w+.014),cy,front?cz+.046:dz-.051,.014,.051,.078);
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
  // Side and windshield roof seals.
  for(const k of sides){
   box(trim,k*(w-.007),top-.148,0,.024,.022,L-.487);
   box(metal,k*(w+.011),top-.139,0,.009,.008,L-.491);
   const z=dz-.034;
   box(trim,k*(w-.012),top-.134,z,.031,.073,.099);
   for(const edge of [cz,dz]){
    box(steel,k*(w-.006),top*.494,edge,.019,top-.508,.016);
   }
   for(let j=0;j<3;j++){
    const y=.482+j*.167;
    box(red,k*(w+.022),y,dz-.065,.009,.114,.051);
   }
  }
  if(city){
   // Rear defroster, emergency exit latch, lower rub rail and rear brake marker.
   for(let j=0;j<8;j++){
    const h=1.514+j*.109;
    panel(false,steel,.093,.907,h,h+.002,.009,21);
   }
   box(trim,0,1.414,z1-.016,.226,.038,.018);
   box(ledRed,0,1.436,z1-.003,.197,.012,.012);
   panel(false,steel,.135,.865,1.234,1.243,.012,22);
   panel(false,trim,.287,.713,.464,.469,.013,17);
   panel(true,metal,.098,.902,waist-.094,waist-.085,.027,17);
  }
  // Multi-depth intake, simulated front distance sensor & lower towing socket.
  panel(true,steel,.245,.755,.567,city?.726:.829,.014,18);
  for(let i=0;i<27;i++){
   const x=.268+i*.0179;
   panel(true,interior,x,x+.0029,.569,city?.709:.809,.018,1);
  }
  for(const k of sides) {
   const q=face(true,.5+k*.238,.369,.048);
   cyl(trim,...q,.036,.021,'z',14);
   cyl(steel,q[0],q[1],q[2]-.011,.025,.017,'z',12);
  }
  const radar=city?.66:.691;
  soften(trim,0,radar,z0-.006,.206,.102,.041,.018);
  box(steel,0,radar,z0-.03,.131,.069,.014);
  box(reflect,0,radar,z0-.039,.111,.058,.007);
 }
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
   // Coachwork variants differ in end vents, sill kick, window masks, hinged
   // service access, luggage locks and roof extensions as well as livery.
   const ventY=bay?1.601:tour?1.646:1.581;
   for(const k of sides){
    const eye=.5+k*(bay?.267:tour?.26:.282);
    for(let j=0;j<(bay?3:4);j++){
     const y=ventY+.04*j;
     panel(false,trim,eye-.043,eye+.043,y,y+.021,.028,5);
     panel(false,metal,eye-.043,eye+.043,y+.021,y+.027,.03,5);
    }
    if(tour){
     patch(chrome,12,1,(u,v)=>face(false,.5+k*u*.397,1.819-.231*pow(u,3)+.019*v,.048));
     patch(signal,12,1,(u,v)=>face(false,.5+k*(.431+.013*v),1.752+.99*u,.039));
    }
    const a=frontDoor[1]+.113,b=midDoor[0]-.05;
    for(let j=0;j<3;j++){
     const z=a+(b-a)*(j+.5)/3;
     if(abs(z-ax[0])<.692)continue;
     box(steel,k*(w+.013),.527,z,.02,.101,.203);
     box(trim,k*(w+.026),.536,z,.017,.066,.167);
     box(metal,k*(w+.037),.548,z,.019,.026,.126);
     cyl(chrome,k*(w+.043),.516,z,.013,.012,'x',8);
    }
    const end=dz-.212;
    const v0=bay?1.634:tour?1.692:1.603;
    for(let j=0;j<(tour?5:bay?7:4);j++){
     const q=end-.077*j;
     skin(k,q-.036,q,v0-.488,v0-.219,steel,.013);
     skin(k,q-.035,q-.023,v0-.485,v0-.225,metal,.019);
    }
    if(bay){
     skin(k,cz+.068,frontDoor[1]-.11,top-.233,top-.208,signal,.02);
     patch(signal,20,1,(u,v)=>[k*(w+.016),sill+u*(top-sill-.21),dz-.565-.109*v-.79*u]);
    }
   }
   if(tri){
    const y=top-(tour?.192:bay?.144:.168);
    patch(paint,24,4,(u,v)=>face(false,u,y+.058*v,.002+.083*sin(PI*v*.5)));
    panel(false,trim,.088,.912,y-.011,y+.009,.038,19);
    panel(false,red,.361,.639,y+.023,y+.041,.092,11);
   }
   panel(false,trim,.212,.788,1.505,1.546,.035,23);
   for(let k=0;k<5;k++){
    const inset=bay?.048:tour?.021+.019*k:tri?(4-k)*.012:0;
    panel(false,trim,.231+inset,.769-inset,1.185+k*.043,1.208+k*.043,.033,15);
   }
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
  soften(trim,x,y,z,.205,.483,.153,.05,0,-k*.18);
  soften(far?glass:reflect,x,y+.036,z+.081,.175,.357,.018,.008,0,-k*.18);
  if(!far)soften(reflect,x,y-.168,z+.081,.158,.085,.021,.008,.179,-k*.18);
  soften(city?trim:paint,x,y,z-.074,.192,.441,.039,.019,0,-k*.18);
  if(!far){
   box(orange,x,y-.123,z-.094,.155,.026,.028,0,-k*.18);
   for(let i=-3;i<=3;i++)box(amber,x+i*.019,y-.123,z-.11+k*i*.0034,.012,.009,.008,0,-k*.18);
   cyl(steel,x,y+.245,z,.059,.037,'y',12);
   bar(steel,[k*(w-.021),top-.397,cz+.037],[x,y+.263,z],.013);
   const bracketX=k*(w+.04);
   box(trim,bracketX,top-.392,cz+.021,.141,.096,.201);
   if(city&&k>0){
    bar(trim,[x,top-.375,z],[x-.245,top-.471,z-.092],.018);
    soften(trim,x-.245,top-.474,z-.099,.218,.113,.112,.023,.479);
    box(reflect,x-.245,top-.5,z-.048,.193,.093,.01,.479);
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
  if(!far){
   // Sample the glyph mask onto uniformly spaced circular LED pixels.
   // Keep the distant LOD's original 512x96 texture.
   const pixels=g.getImageData(0,0,512,96).data;
   const rows=28,cols=Math.round(rows*width/height),pitch=6;
   c.width=cols*pitch;c.height=rows*pitch;g.fillStyle='#080c0e';g.fillRect(0,0,c.width,c.height);
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=Math.floor((i+.5)*512/cols),v=Math.floor((j+.5)*96/rows),p=(v*512+u)*4;
    const on=pixels[p]>69;
    g.fillStyle=on?'#ff9d26':'#202224';
    g.beginPath();g.arc(i*pitch+3,j*pitch+3,2.72,0,tau);g.fill();
    if(on){g.fillStyle='#ffdc6b';g.fillRect(i*pitch+2,j*pitch+1,2,3)}
   }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const m=mat(0xffffff,.4);m.map=tex;m.emissiveMap=tex;m.emissive.setRGB(.74,.69,.61);
  if(!far){
   m.emissive.setRGB(1.38,1.14,.8);
   for(const v of sides){
    const sc=sin(rot),cc=cos(rot),d=(width/2+.022)*v;
    box(steel,x+.023*sc,y+v*(height/2+.011),z+.023*cc,width+.037,.009,.012,0,rot);
    box(steel,x+.022*sc+d*cc,y,z+.022*cc-d*sc,.012,height+.026,.008,0,rot);
   }
  }
  add(new T.PlaneGeometry(width,height),m,x+.032*sin(rot),y,z+.032*cos(rot),0,rot);
 }
 if(city){
  sign('815  故宮博物院',0,top-.329,z0+.088,1.745,.291,PI);
  sign('815',0,top-.299,z1-(far?.055:.043),.613,.221,0);
  sign('815  故宮博物院',w+.021,top-.456,-3.736,1.397,.235,PI/2);
 }else if(!far){
  sign(tri?'觀 光':'遊 覽',.665,waist+.425,z0+.136,.575,.153,PI);
  for(const k of sides){
   box(trim,.665+k*.199,waist+.204,z0+.164,.024,.328,.023);
   box(steel,.665+k*.199,waist+.068,z0+.194,.061,.019,.125);
  }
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
  // Driver terminal is fixed to the dashboard, clear of the forward view.
  const zDash=z0+.573;
  bar(trim,[-.227,waist+.017,zDash],[-.227,waist+.269,zDash+.043],.016);
  soften(interior,-.227,waist+.274,zDash+.041,.215,.167,.052,.021,-.21,-.168);
  box(steel,-.227,waist+.274,zDash+.069,.185,.135,.012,-.21,-.168);
  for(const k of sides){
   cyl(trim,-.627+k*.131,waist+.129,zDash+.107,.065,.039,'z',14);
   cyl(metal,-.627+k*.131,waist+.129,zDash+.132,.056,.014,'z',14);
   cyl(trim,-.627+k*.131,waist+.129,zDash+.144,.051,.013,'z',14);
   box(head,-.627+k*.131,waist+.129,zDash+.156,.075,.007,.007,0,0,.56*k);
   bar(trim,[wheelX+.082*k,wheelY-.012,wheelZ],[wheelX+.235*k,wheelY+.021,wheelZ-.054],.009);
   soften(trim,wheelX+.235*k,wheelY+.021,wheelZ-.054,.069,.031,.034,.011);
  }
  box(interior,-1.047,waist-.108,z0+1.087,.293,.304,.718);
  for(let j=0;j<8;j++){
   box(j===1?red:steel,-1.039,waist+.056,z0+.801+j*.055,.081,.017,.043);
  }
  // Printed frit, shadow line and return lip close the top of the windscreen.
  const edge=top-(city?.572:.289);
  panel(true,trim,.04,.96,edge-.028,edge-.006,.018,22);
  panel(true,steel,.063,.937,edge-.033,edge-.029,.014,22);
  for(const k of sides){
   const u=.5+k*.431;
   panel(true,trim,u-.004,u+.004,waist+.051,edge-.011,.019,5,4);
   box(trim,k*(w-.055),edge-.074,cz,.079,.171,.204);
   box(paint,k*(w-.043),top-.102,cz+.017,.092,.133,.211);
  }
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
  soften(city?blue:trim,-.658,waist+.278,z0+1.062,.512,.692,.182,.076,.12);
  soften(interior,-.658,waist+.624,z0+1.111,.311,.218,.178,.074,.081);
  soften(trim,-.658,waist-.061,z0+.943,.489,.148,.457,.063);
  box(interior,-.658,waist-.32,z0+.997,.313,.473,.354);
  for(const k of sides){
   bar(steel,[-.658+k*.261,waist+.185,z0+1.023],[-.658+k*.261,waist+.168,z0+.804],.019);
   soften(interior,-.658+k*.261,waist+.195,z0+.886,.069,.052,.266,.02,.021);
  }
  if(city){
   // Screen behind the driver and a transparent shield alongside the farebox.
   for(const x of [-1.182,-.167])bar(trim,[x,.362,z0+1.596],[x,top-.361,z0+1.596],.026);
   box(interior,-.687,.822,z0+1.588,1.018,.913,.038);
   box(pane,-.687,1.781,z0+1.588,1.018,1.017,.015);
   box(steel,-.687,1.286,z0+1.588,1.018,.025,.043);
   box(pane,-.158,1.732,z0+1.142,.016,.921,.886);
  }else{
   // Raised coach floor steps up behind the isolated driver well.
   box(interior,0,1.176,z0+1.741,W-.14,.347,.14);
   box(trim,0,1.428,z0+1.741,W-.14,.134,.139);
   for(const k of sides){
    bar(metal,[k*.264,1.384,z0+1.778],[k*.264,1.799,z0+1.778],.021);
    box(interior,k*.712,1.523,z0+1.766,.901,.239,.114);
    box(pane,k*.712,1.761,z0+1.766,.846,.225,.031);
    bar(steel,[k*.269,1.865,z0+1.773],[k*1.17,1.865,z0+1.773],.019);
   }
  }
  const rowCount=city?10:11,cushion=city?blue:interior;
  for(let i=0;i<rowCount;i++){
   const z=z0+2.256+i*(city?.921:.868);
   if(z>z1-.461)break;
   for(const k of sides){
    if(k>0&&z>midDoor[0]-.33&&z<midDoor[1]+.17)continue;
    if(city&&i<5&&k>0)continue;
    // The full seat envelope includes a rearward-raked backrest.
    const overWell=ax.some(v=>Math.abs(v-(z+.07))<R+.451);
    const y=city?(overWell?1.164:z>1.86?1.066:.808):deck+.427;
    for(let j=0;j<2;j++){
     const x=k*(.577+.422*j);
     // Upholstery rolls over the shell, tapering into a narrower headrest.
     const style=city?(i===1||i===2?signal:cushion):(bay?drape:tour?drape:cushion);
     const back=city?.541:bay?.615:tour?.687:.635;
     box(style,x,y,z,.398,.116,.394,-.034);
     patch(style,10,3,(u,v)=>{
      const a=tau*u;
      return [x+.2*cos(a)*(1-.119*pow(v,4)),y+.035+back*v-.057*pow(abs(cos(a)),6)*pow(v,4),
        z+.211+.099*v+.082*sin(a)-.057*pow(abs(cos(a)),4)*(1-v*.6)];
     });
     patch(style,10,1,(u,v)=>{
      const a=tau*u;
      return [x+.1762*cos(a)*v,y+.035+back-.057*pow(abs(cos(a)),6)*v,
        z+.31+v*(.082*sin(a)-.0228*pow(abs(cos(a)),4))];
     });
     if(!city){
      patch(offwhite,4,6,(u,v)=>{
       const a=(v-.5)*PI;
       return [x+(u-.5)*.29,y+back-.052+.162*cos(a)-.027*abs(2*u-1),z+.307+.134*sin(a)];
      });
      box(interior,x,y+.342,z+.338,.296,.212,.018,.16);
     }else{
      const yb=y+back+.055;
      bar(trim,[x-.084,yb,z+.289],[x+.084,yb,z+.289],.015);
      for(const t of sides)box(trim,x+t*.09,yb-.028,z+.289,.029,.081,.029);
     }
     if(j===0)box(trim,x-.198*k,y+.162,z+.042,.036,.047,.302);
    }
   }
  }
  if(city){
   for(const k of sides){
    bar(orange,[k*.616,2.17,-4.96],[k*.616,2.17,4.77],.021);
    for(let j=0;j<7;j++){
     const z=-4.702+j*1.435;
     bar(orange,[k*.616,.411,z],[k*.616,2.464,z],.021);
     const x=k*.616;
     box(trim,x,2.112,z+.35,.029,.138,.037);
     for(const l of sides)bar(orange,[x,2.066,z+.35],[x,1.934,z+.35+.071*l],.011);
     bar(orange,[x,1.934,z+.279],[x,1.934,z+.421],.013);
     if(j>0&&j<6){
      box(orange,x,1.284,z,.059,.166,.064);
      cyl(red,x,1.295,z-.036,.021,.023,'z',8);
     }
    }
   }
  }
 }
 root.userData.spec=busSpec[id];root.updateMatrixWorld(true);
 return root;
}
