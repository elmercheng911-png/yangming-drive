// OSM © contributors. Hall w331961066, stair w706210131, information w687983645.
// Footprints in the game's projected meters. Profiles and colours interpreted from THB and Tri-Mountain photos.
import * as T from '../vendor/three.module.min.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
const hall=[-47455.87,92788.11,1956.7,-.638], centre=[-47493.68,92734.02,1951.15,-.626];
const {min,max,abs,cos,sin,PI,hypot}=Math;
// The origin is the centre of the top stair in w706210131. Coordinates below
// are hall-local metres. East and west approaches meet the existing road kerb.
const pavement=0x996f63,west=0x77736c,gold=0xd8ad54,lamp=0xffe6bd,granite=0x525658;
const edgeA=[[-21.79,-5.02,-21.98],[-12.9,-4.88,-18.98],[0,-4.775,-20.44],[12.61,-4.82,-18.96],[19.05,-4.86,-20.58],[24.24,-4.835,-25.61],[28.49,-4.842,-28.9]];
const edgeB=[[-15.65,-5.11,-27.91],[-11.83,-5.07,-29.62],[0,-5.015,-30.37],[9.08,-5.068,-31.55],[14.22,-5.13,-30.97],[17.63,-5.168,-32.4],[21.27,-5.249,-34.8]];
const serviceA=[[-28.02,-7.25,-40.25],[-25.21,-6.16,-33.61],[-23.4,-5.43,-28.73],edgeA[0]];
const serviceB=[[-21.82,-7.105,-40.19],[-19.28,-6.09,-34.11],[-17.42,-5.51,-30.75],edgeB[0]];
const along=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);
function siteHeight(x,z){
 if(z>-18)return;
 for(const [a,b] of [[edgeA,edgeB],[serviceA,serviceB]]){
  for(let j=1;j<a.length;j++)for(const [p,q,r] of [[a[j-1],a[j],b[j-1]],[b[j-1],a[j],b[j]]]){
   const U=q[0]-p[0],V=q[2]-p[2],W=r[0]-p[0],H=r[2]-p[2],D=U*H-W*V;
   const u=((x-p[0])*H-(z-p[2])*W)/D,v=((z-p[2])*U-(x-p[0])*V)/D;
   if(u>=-.023&&v>=-.023&&u+v<1.023)return p[1]+(q[1]-p[1])*u+(r[1]-p[1])*v
  }
 }
}
function local(a,x,z){
 x-=a[0];z-=a[1];return [cos(a[3])*x-sin(a[3])*z,sin(a[3])*x+cos(a[3])*z];
}
// 碧綠巷 w1572370732. Visible approach to the two recorded parcels only.
// Fixed outside the carriageway. Elevations from the 20 m model blended to the road edge.
const lane=[[-43582.49,2227.64,96211.71],[-43587.22,2229.26,96211.68],[-43592.54,2230.10,96209.18],[-43592.59,2229.11,96182.37]];
function laneGeometry(){
 const strip=new T.Group(),floor=new T.MeshStandardMaterial({color:0x78766f,roughness:.95}),base=new T.MeshStandardMaterial({color:0x615c51});
 for(let i=1;i<4;i++){
  const a=lane[i-1],b=lane[i],u=b[0]-a[0],v=b[2]-a[2],h=b[1]-a[1],l=hypot(u,v);
  const q=new T.Mesh(new T.BoxGeometry(3.95,.24,hypot(l,h)+.36),floor);q.rotation.order='YXZ';q.rotation.y=Math.atan2(u,v);q.rotation.x=-Math.atan2(h,l);q.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5-.107,(a[2]+b[2])*.5);strip.add(q);
  const bed=new T.Mesh(new T.BoxGeometry(3.85,2.52,hypot(l,h)+.33),base);bed.position.copy(q.position);bed.position.y-=1.27;bed.rotation.copy(q.rotation);strip.add(bed);
 }
 for(const [x,z,w,d,y]of [[-43599.39,96224.7,9.92,19.91,2230.48],[-43600.97,96189.5,9.52,17.84,2229.82]]){
  const side=new T.Mesh(new T.BoxGeometry(w+1.28,4.6,d+.66),base);side.position.set(x,y-2.3,z);strip.add(side)
 }
 return strip
}
function model(a){
 const root=new T.Group();root.position.set(a[0],a[2],a[1]);root.rotation.y=a[3];
 const batch=new Map(),timber=0x452c23,tile=0x99462c,grey=0x686d70,red=0x962c25,ink=0x192629,stone=0xcac9bc,shade=0x273b40,trim=0x246562;
 const add=(col,b)=>{if(!batch.has(col))batch.set(col,[]);batch.get(col).push(b.index?b.toNonIndexed():b)};
 function box(c,x,y,z,w,h,d,ax=0,az=0){add(c,new T.BoxGeometry(w,h,d).rotateX(ax).rotateZ(az).translate(x,y,z))}
 function rod(c,p,q,r,k=8){
   const v=new T.Vector3(...q).sub(new T.Vector3(...p)),d=v.length(),mid=new T.Vector3(...p).addScaledVector(v,.5);
   const quat=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
   add(c,new T.CylinderGeometry(r,r,d,k).applyQuaternion(quat).translate(mid.x,mid.y,mid.z));
 }
 function face(c,p,q,r,s){
  const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute([...p,...q,...s,...s,...q,...r],3));b.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,0,1,1,0,1,1],2));b.computeVertexNormals();add(c,b)
 }
 function letters(str,y,z,w,h,color){
  if(typeof document==='undefined')return;
  const b=document.createElement('canvas');b.width=1024;b.height=192;const c=b.getContext('2d');
  c.font='bold 151px Microsoft JhengHei, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(str,512,99,997);
  const map=new T.CanvasTexture(b);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,alphaTest:.25,roughness:.78}));sign.rotation.y=PI;sign.position.set(0,y,z);root.add(sign)
 }
 if(a===hall){
  box(grey,0,-2.09,9,31,4.18,20);box(stone,0,-.25,9,31.6,.53,21);
  box(ink,0,2.23,10.55,30.3,4.42,17);
  for(const s of [-1,1]){
   box(0xb5ae99,s*15.19,1.97,11,.22,4,17);
   for(let i=0;i<7;i++)box(red,s*15.32,2,2.2+i*2.74,.2,4,.2);
  }
  for(let i=-7;i<=7;i++){
   box(i%2?shade:0x324746,i*2,1.8,1.98,1.86,3.32,.18);
   for(const x of [-.63,-.39,.39,.63])box(timber,i*2+x,1.83,1.84,.047,2.59,.071);
   for(const y of [2.55,3.48])box(i%2?0xaba270:0xb59d73,i*2,y,1.86,1.78,.109,.088);
   for(const x of [-.88,0,.88])box(timber,i*2+x,1.8,1.85,.11,3.67,.13);
   for(const y of [.46,2.84,3.29,3.61])box(timber,i*2,y,1.84,2,.11,.12);
  }
  for(let j=-4;j<=4;j++){
   const x=j*3.67;
   rod(red,[x,0,0],[x,4.27,0],.235,14);rod(stone,[x,0,0],[x,.31,0],.34,12);
   for(let k=0;k<4;k++){
    box(k%2?trim:0x264052,x,3.61+.22*k,0,.76+k*.48,.21,.8+k*.36);
    for(const d of [-1,1])box(0x346b63,x+d*(.34+k*.20),3.74+.22*k,-.38-k*.19,.21,.26,.48)
   }
  }
  for(let k=0;k<3;k++)box([0x1c4248,trim,0x383c37][k],0,4.23+k*.19,-.28,31.9,.19,2.57);
  for(let i=-32;i<=32;i++)box(0x235368,i*.495,4.64,-1.19,.23,.2,1.35);
  box(timber,0,3.8,-.81,4.28,.9,.23);letters('梨山賓館',3.81,-.94,3.94,.731,'#dabc7c');
  for(const y of [3.35,4.24])box(gold,0,y,-.947,4.34,.036,.046);
  for(let j=0;j<8;j++){
   const x=(j-3.5)*3.67;
   box(0x174e55,x,4.13,-1.53,3.32,.498,.089);
   for(const k of [-1,1]){
    box(gold,x,4.13+k*.193,-1.591,3.23,.036,.033);
    for(let i=0;i<3;i++){
     const u=x+k*(1.36-.249*i);
     rod(gold,[u,4.13-.174,-1.595],[u-k*.149,4.13,-1.595],.036,5);
     rod(gold,[u,4.13+.174,-1.595],[u-k*.149,4.13,-1.595],.036,5)
    }
   }
   box(trim,x,4.13,-1.591,1.15,.24,.05);
   box(gold,x,4.13,-1.63,.57,.082,.04);
  }
  // Swept concave tiles, eaves and hipped returns. No photographic textures.
  const span=(u,t,d)=>[(16.96-7.87*t)*u,4.82+4.63*t**1.47+1.28*abs(u)**8*(1-t)**2,9.5+d*11.67*(1-t)];
  for(const d of [-1,1]){
   for(let j=0;j<9;j++){
    const t=j/9,k=(j+1)/9;
    for(let i=-54;i<54;i++){
     const u=i/54,v=(i+1)/54,p=span(u,t,d),q=span(v,t,d),r=span(v,k,d),s=span(u,k,d);
     face(tile,p,q,r,s);rod(i%3?0xb45a3f:0xaa5037,p,s,.067,5);
     if(!j){
      rod(timber,p,q,.134);
      rod(0xa05330,[p[0],p[1]-.076,p[2]-.035],[p[0],p[1]-.076,p[2]+.069],.104);
      rod(gold,[p[0],p[1]-.076,p[2]-.04],[p[0],p[1]-.076,p[2]-.058],.048,6)
     }
    }
    const p=span(d,t,1),q=span(d,t,-1),r=span(d,k,-1),s=span(d,k,1);
    face(tile,p,q,r,s);rod(0xbf734b,p,s,.15);rod(0xbf734b,q,r,.15);
   }
   rod(0xce8656,[d*9,9.55,9.5],[d*9.9,10.15,9.5],.2);
   for(const side of [-1,1]){
    const tip=span(side,0,d);
    const curl=[tip[0]+.17*side,tip[1]+.43,tip[2]+.14*d];
    rod(0xbe7653,tip,curl,.127);rod(0xbe7653,curl,[curl[0]-.19*side,curl[1]+.09,curl[2]],.091)
   }
  }
  rod(0xb56042,[-9.32,9.54,9.5],[9.32,9.54,9.5],.24);
  // Steps along mapped axis, two flights with a blue mosaic band and carved parapets.
  for(let i=0;i<=32;i++){
   const z=-1.6-i*.54-(i>=16?1.78:0),y=-i*.148;
   box(i%2?0x515658:0x5b6265,0,y-1.10,z,16.7,2.2,.57);
   box(0x9d9c96,0,y-.014,z-.27,16.65,.028,.04);
   if(i===15)box(grey,0,y-.5,z-1.05,16.7,1,1.8);
   if(i!==15&&i<32){
    box(0xb04735,0,y-.04,z-.24,2.49,.083,.58,-.268);
    box(0xe4dfcc,0,y-.022,z-.24,2.27,.08,.58,-.268);
    box(0x375889,0,y-.008,z-.24,2.05,.079,.58,-.268);
    for(let k=-1;k<=1;k++){
     const x=k*.64+(i%2?.14:-.14),w=i%4===1?.21:i%4===3?.52:.394;
     box(stone,x,y+.042,z-.24,w,.023,.189,-.268);
     box(stone,x,y+.055,z-.24,w*.45,.022,.368,-.268);
    }
   }
   for(const side of [-1,1]){
    const x=side*8.15;
    box(stone,x,y+.011,z,.51,1.02,.565);
    if(i%4===0||i===15){
     box(0xdbd8ca,x,y+.31,z,.55,1.59,.57);box(stone,x,y+1.14,z,.64,.16,.67);rod(stone,[x,y+1.2,z],[x,y+1.47,z],.176)
    }
    if(i<32){const step=i===15?2.32:.54;rod(stone,[x,y+.92,z],[x,y+.772,z-step],.123)}
   }
  }
  for(const d of [-1,1]){
   box(granite,d*12,-1.61,-1.13,7.9,3.22,1.38);box(stone,d*12,.96,-1.4,7.36,.17,.38);
   box(stone,d*12,.244,-1.4,7.34,.457,.28);
   for(let i=0;i<10;i++){
    const x=d*(8.74+.75*i);
    box(stone,x,.5,-1.4,.23,.98,.25);
    if(i%3===0){
     box(0xe2e0d8,x,.56,-1.4,.334,1.23,.34);
     rod(stone,[x,1.16,-1.4],[x,1.43,-1.4],.146,12);
    }
   }
  }
  box(granite,0,-5.64,-20,16.92,1.79,1.6)
  // Forecourt steps and railing details visible in the Tri-Mountain tourism office images.
  const sphere=(color,x,y,z,w,h,d)=>add(color,new T.SphereGeometry(1,10,7).scale(w,h,d).translate(x,y,z));
  for(const dir of [-1,1]){
   const x=dir*9.56,z=-19.18,y=-4.41;
   box(granite,dir*11.55,-5.51,-19.63,6.36,2.34,3.56);
   box(0x5d6161,dir*11.55,-4.32,-19.63,6.42,.119,3.58);
   box(grey,x,y-.48,z,2.67,1.4,2.46);box(0x53463b,x,y+.24,z,2.26,.26,2.04);
   for(const s of [-1,1])rod(timber,[x,-4.67,z-1.241],[x+s*.88,-4.198,z-1.241],.078);
   const brass=0xdaae39;
   sphere(brass,x,y+1.25,z,.69,.93,.78);sphere(brass,x,y+2.03,z-.33,.7,.65,.68);
   for(let i=0;i<11;i++)sphere(0xa97527,x+.64*cos(i*.5712),y+2.03+.6*sin(i*.5712),z-.24,.218,.25,.27);
   sphere(brass,x,y+1.91,z-.93,.49,.3,.28);sphere(0x81512a,x,y+2.08,z-1.13,.208,.097,.134);
   for(const s of [-1,1]){
    sphere(0x392714,x+s*.27,y+2.23,z-.941,.092,.098,.08);
    sphere(brass,x+s*.41,y+.85,z-.46,.214,.55,.22);sphere(brass,x+s*.43,y+.47,z-.65,.259,.148,.26);
    sphere(brass,x+s*.433,y+2.553,z-.554,.183,.153,.18);
    sphere(0xb38a2b,x+s*.246,y+2.319,z-.94,.20,.08,.114);
    sphere(brass,x+s*.25,y+1.864,z-1.014,.239,.13,.21);
    rod(red,[x+s*.58,y+1.61,z-.68],[x,y+1.29,z-.961],.08,7);
    for(const j of [-.12,0,.12])sphere(brass,x+s*.43+j,y+.475,z-.858,.065,.119,.128)
   }
   sphere(red,x,y+1.299,z-1.04,.193,.143,.132);
   sphere(0x61251c,x,y+1.734,z-1.022,.278,.081,.13);
   for(let j=-2;j<=2;j++)sphere(0xe7ca70,x+j*.083,y+1.75,z-1.146,.044,.066,.03);
   if(dir>0)sphere(red,x-.328,y+.577,z-1.043,.265,.265,.265)
   for(const i of [0,8,16,24,32]){
    const z=-1.6-i*.54-(i>=16?1.78:0),y=1.46-i*.148;
    box(0x6b3022,dir*8.15,y,z,.56,.16,.56);
    box(0xffd396,dir*8.15,y+.42,z,.45,.74,.45);
    for(const dx of [-.24,0,.24])for(const dz of [-.24,.24])box(timber,dir*8.15+dx,y+.42,z+dz,.048,.78,.046);
    for(const dh of [.37,.77])box(timber,dir*8.15,y+dh,z,.57,.077,.56);
    add(0x923a26,new T.ConeGeometry(.53,.41,4).rotateY(PI/4).translate(dir*8.15,y+1.01,z))
   }
   const lx=dir*13.6;
   rod(red,[lx,-5.18,-20],[lx,1.1,-20],.116);
   add(red,new T.CylinderGeometry(.144,.343,.79,10).translate(lx,-3.87,-20));
   for(const y of [-4.19,-3.44,.54,.98])rod(red,[lx,y,-20],[lx,y+.09,-20],y<0?.24:.162,10);
   for(const d of [-1,1]){
    const cx=lx+d*.947;
    rod(red,[lx,.3,-20],[cx,.65,-20],.066);rod(red,[lx,.63,-20],[cx,.65,-20],.073);
    add(lamp,new T.CylinderGeometry(.321,.281,.858,8).translate(cx,1.129,-20));
    for(let n=0;n<8;n++){
     const t=n*PI/4;
     rod(red,[cx+.284*sin(t),.69,-20+.284*cos(t)],[cx+.338*sin(t),1.57,-20+.338*cos(t)],.028,5)
    }
    for(const y of [.691,1.12,1.56])rod(red,[cx,y,-20],[cx,y+.054,-20],.335,8);
    add(red,new T.ConeGeometry(.404,.237,8).translate(cx,1.718,-20));
    sphere(gold,cx,1.87,-20,.063,.104,.063);
    rod(red,[cx,.66,-20],[cx,.34,-20],.081)
   }
  }
  // w221162018 stone paving and the short street-side segment of w331961067.
  // Triangulated running surface and retaining faces have exactly the same edge.
  const raise=(p,h)=>[p[0],p[1]+h,p[2]];
  function edge(p,q,parapet){
   const n=Math.ceil(hypot(q[0]-p[0],q[2]-p[2])/1.67);
   for(let k=0;k<n;k++){
    const a=along(p,q,k/n),b=along(p,q,(k+1)/n);
    face(granite,a,b,raise(b,-4.8),raise(a,-4.8));
    if(!parapet)continue;
    const dx=b[0]-a[0],dz=b[2]-a[2],len=hypot(dx,dz);
    const angle=-Math.atan2(dz,dx),mid=along(a,b,.5);
    for(const [h,w,d,c] of [[.087,.41,.88,granite],[.538,.457,.112,grey]]){
     add(c,new T.BoxGeometry(len-.006,d,w).rotateZ(Math.atan2(b[1]-a[1],len)).rotateY(angle).translate(...raise(mid,h)))
    }
    if(k%3===0||k===n-1){
     box(grey,a[0],a[1]+.46,a[2],.437,.96,.437);
     box(stone,a[0],a[1]+.973,a[2],.46,.078,.46)
    }
    rod(grey,raise(a,.86),raise(b,.86),.057,9)
   }
  }
  for(const [A,B,material] of [[edgeA,edgeB,pavement],[serviceA,serviceB,west]]){
   for(let j=1;j<A.length;j++){
    face(material,A[j-1],A[j],B[j],B[j-1]);
    edge(A[j-1],A[j],false);edge(B[j-1],B[j],A===edgeA&&j>=2&&j<6)
   }
   if(A===serviceA)edge(A[0],B[0],false);
   else edge(A[A.length-1],B[B.length-1],false)
  }
  for(const [a,b] of [[edgeA[6],edgeB[6]],[serviceA[0],serviceB[0]]]){
   const n=Math.ceil(hypot(b[0]-a[0],b[2]-a[2])/.59);
   for(let i=0;i<n;i++)rod(grey,along(a,b,(i+.01)/n),along(a,b,(i+.99)/n),.032,6)
  }

 }else{
  box(0x968777,0,-1.55,3,18.9,3,9.45);box(0xb2a38d,0,-.22,-3.36,20,.45,7.65);
  box(0xdbc69d,0,1.81,3.72,18.58,3.62,7.22);box(shade,0,1.52,.005,17.82,3.01,.27);
  for(let i=-8;i<=8;i++)box(timber,i,1.58,-.15,.096,3.09,.14);
  for(let i=-3;i<=3;i++){box(timber,i*2.95,1.67,-1.45,.21,3.39,.22);box(grey,i*2.95,.27,-1.45,.32,.55,.35)}
  for(const d of [-1,1]){
   box(tile,0,4.19,3+d*2.55,20,.23,5.57,d*.356);
   for(let i=-50;i<=50;i++)rod(0xb15a3b,[.198*i,5.26,3],[.198*i,3.34,3+5.24*d],.078,6);
   box(timber,0,3.24,3+d*5.21,20,.22,.19);
   box(timber,d*2.8,1.68,-4.25,.19,3.4,.21);
   box(ink,d*1.61,4.25,-2.24,3.8,.29,5.22,0,-d*.484);
   rod(timber,[0,5.16,-4.95],[d*3.36,3.4,-4.95],.112);
  }
  box(timber,0,3.55,-4.62,5.42,.94,.26);letters('梨山遊客中心',3.68,-4.765,4.12,.67,'#d6785e');
  box(0xa79d8c,0,-.74,-7.02,18,1.36,1.1)
 }
 for(const [color,items]of batch){
  const b=mergeGeometries(items),mat=new T.MeshStandardMaterial({color,roughness:color===shade?.22:.82,side:T.DoubleSide});
  if(color===pavement){
   mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 brickTown;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nbrickTown=position.xz;');
    s.fragmentShader='varying vec2 brickTown;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 q=brickTown-vec2(.1,-24.8);
     vec2 band=abs(fract(q/3.15)-.5);
     vec2 pp=q*vec2(3.175,6.35);pp.x+=.5*mod(floor(pp.y),2.);
     float s1=fract(sin(dot(floor(pp),vec2(14.57,62.32)))*137.53);
     vec2 f=abs(fract(pp)-.5);
     float aa=clamp(max(fwidth(pp.x),fwidth(pp.y))*.366,.005,.24);
     float seam=smoothstep(.448-aa,.49+aa,max(f.x,f.y));
     vec3 c=diffuseColor.rgb;
     if(max(band.x,band.y)>.41||s1<.115)c=vec3(.262,.239,.216);
     if(max(abs(q.x),abs(q.y))<1.35)c=vec3(.446,.343,.293);
     diffuseColor.rgb=mix(c*(.83+.33*s1),vec3(.072,.060,.050),seam*.7);`)
   }
  }
  if(color===lamp){mat.emissive.setHex(0xffb869);mat.emissiveIntensity=.18}
  if(color===0xdaae39){mat.metalness=.32;mat.roughness=.38}
  const part=new T.Mesh(b,mat);part.castShadow=true;part.receiveShadow=true;root.add(part);
 }
 return root
}
export function ridgeTown(group,g){
 const prev=g.apronY;
 g.ridgeTownId=id=>+id===331961066||+id===687983645;
 function inLot(x,z){
  if(abs(x+47470)>65||abs(z-92765)>77)return;
  for(const a of [hall,centre]){
   const [u,v]=local(a,x,z);
   if(a===hall?(abs(u)<25.8&&v>=-33&&v<22)||(abs(u)<30&&v>=-43&&v<-18&&siteHeight(u,v)!==undefined):abs(u)<13&&v>=-18&&v<11)return [a,u,v]
  }
 }
 g.ridgeClear=(x,z)=>!!inLot(x,z)||(x>-43595&&x<-43582&&z>96180&&z<96214&&(x<-43590||z>96207));
 g.apronY=(x,z,y)=>{
  const h=prev?prev(x,z,y):y,b=inLot(x,z);if(!b)return h;
  const [a,u,v]=b,l=a===hall;
  if(l&&v<-18){
   const at=siteHeight(u,v);
   if(at!==undefined){
    const near=g.near(x,z,10);
    if(near&&near.d<4.15)return h;
    return at-.18
   }
  }
  const t=min(1,((l?25.8:13)-abs(u))/4,((l?22:11)-v)/3,(v+(l?33:18))/(l?2:5));
  const floor=a[2]-(l?.29+min(5.43,max(0,-v-1.22)*.30):.13+min(2.84,max(0,-v-7)*.27));
  if(l&&v<-15&&u>14){const r=g.near(x,z,15);if(r&&r.d<6)return h}
  return h+(floor-h)*t
 };
 let layer,spur;return (dt,cam)=>{
  const {x,z}=cam.position,on=(x+47470)**2+(z-92765)**2<1300**2;
  const nearby=(x+43592)**2+(z-96212)**2<670**2;
  if(nearby&&!spur){spur=laneGeometry();group.add(spur)}
  if(spur)spur.visible=nearby;
  if(on&&!layer){layer=new T.Group();layer.name='梨山 · 中正路';layer.add(model(hall),model(centre));group.add(layer)}
  if(layer)layer.visible=on
 }
}

