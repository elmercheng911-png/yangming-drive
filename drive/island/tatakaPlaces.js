// Tataka & Alishan. Positions in the island grid (EPSG:3826, east/south).
// Footprints, endpoints and access centreline data © OpenStreetMap contributors,
// ODbL 1.0. All meshes and lettering here are generated, not mapped photographs.
// Building elevations are tied to local DEM / game road elevations.
import * as T from '../vendor/three.module.min.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {foliageSheets} from '../danda/dandaBiomes.js';
import {mobile} from '../mobile.js';
import {atRoad} from '../taroko/passWorks.js';
const {abs,max,min,sin,cos,PI,atan2,hypot,sqrt}=Math;
const one='is-n21_3190_4765',eight='is-n18_2995_3841',entrance='is-n18_1820_2995';
const white=0xe6e2d3,grey=0x88847a,metal=0x6b6f6a,coal=0x33352e,wood=0x81513a,timber=0x543627,rock=0x906f4b,glass=0x355054,amber=0xf9d573;
const tat={X:-84200,Z:177730,Y:2612,name:'玉山・塔塔加',radius:880};
const tree={X:-84169.04,Z:174950.04,Y:2458,name:'新中橫・夫妻樹',radius:570};
const bus={X:-93280,Z:175420,Y:2188,name:'阿里山・轉運站與入園收費站',radius:880};
const pt=(x,y,z)=>new T.Vector3(x,y,z);
const sat=t=>max(0,min(1,t)),blend=t=>(t=sat(t),t*t*(3-2*t));
// Coordinates below are [east offset, south offset, height above the tile datum].
// These are non-drivable ground finishes for existing junctions only.
// 302276867, 1138508576, 1138508577, 1117163326, 1117163327, 808895756.
const connections=[
 [tat,one,6877,6880,3.55,[[20.81,-33.48,.58],[41.71,-32.87,1.95],[54.72,-31.20,2.94],[73.75,-26.92,4.2],[103.44,-21.91,5.46],[116.05,-18.70,5.85],[166.06,-12.86,7.18]]],
 [bus,entrance,4189,4193,3.52,[[-49.9,6.73,-2.33],[-28.77,-10.37,-1.69]]],
 [bus,entrance,4197,4201,3.23,[[-31.75,6.93,.09],[-28.77,-10.37,-1.69]]],
 [bus,null,0,0,5.18,[[-28.77,-10.37,-1.69],[-12.26,-23.36,-.95],[-4.72,-30.35,-.8],[14.45,-48.11,-.04],[31.41,-62.45,1.2],[41.68,-68.13,1.85],[73.97,-82.88,3.18],[86.2,-87.14,3.47]]],
 [bus,null,0,0,3.26,[[-28.77,-10.37,-1.69],[-19,-.01,-.64],[-11.26,8.7,-.21],[-1.9,14.5,.02],[8.18,14.13,.12],[14,9,.15],[17,2,.15],[16,-2,.15]]]
];
function access(s,g,rows,cut){
 function map(p){return [p[0]-s.X,p[1]-s.Y,p[2]-s.Z]}
 for(const [site,id,start,end,w,shape]of connections){
  if(site!==s)continue;
  const p=shape.map(([x,z,y])=>[x,y,z]),edges=[];
  if(id){
   const road=g.lookup.get(id);
   for(let j=start;j<=end;j++){
    const f=atRoad(road,j);
    edges.push(map(f.pt(-f.w,.045)))
   }
   const a=edges[0],b=edges.at(-1);p.unshift(a.map((x,i)=>(x+b[i])/2))
  }
  let old;
  for(let i=0;i<p.length;i++){
   const a=p[max(0,i-1)],b=p[min(p.length-1,i+1)],q=p[i];
   const dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz);
   const pair=[-1,1].map(d=>[q[0]+d*w*dz/l,q[1],q[2]-d*w*dx/l]);
   if(i===0&&id){
    if((edges.at(-1)[0]-edges[0][0])*dz-(edges.at(-1)[2]-edges[0][2])*dx<0)edges.reverse();
    old=edges;continue
   }
   if(old){
    if(i===1&&start===4197){
     // Taper the tangential fork from the exact edge sections, with the
     // outside edge following the same bend. A straight fan folds back over
     // the uphill lane where the paved edge turns through the ramp chord.
     const [e4,e3,e2,e1,e0]=old;
     const r3=[-13.63,2.233,38.95],r2=[-15.4,1.29,30.9],r1=[-20.42,.255,22.54];
     rows.push([e4,e3,r3,e4,true,false],[r3,e3,e2,r2,true,false],
               [r2,e2,e1,r1,true,false],[r1,e1,e0,r1,false,false],
               [r1,e0,pair[1],pair[0],true,true]);
    }else for(let k=1;k<old.length;k++){
     const interp=t=>pair[0].map((c,j)=>c+(pair[1][j]-c)*t/(old.length-1));
     rows.push([old[k-1],old[k],interp(k),interp(k-1),k===1,k===old.length-1])
    }
    cut.push([p[i-1],q,w])
   }
   old=pair
  }
 }
}
function display(s,g,U,rows){
 const root=new T.Group();root.position.set(s.X,s.Y,s.Z);root.name=s.name;
 const bins=new Map();
 const add=(k,col,geo)=>{
  const n=geo.attributes.position.count,t=new Float32Array(n*3),c=new T.Color(col);
  for(let j=0;j<n;j++)c.toArray(t,j*3);
  geo.setAttribute('color',new T.BufferAttribute(t,3));
  if(!bins.has(k))bins.set(k,[]);
  bins.get(k).push(geo.index?geo.toNonIndexed():geo)
 };
 function plate(k,col,a,b,c,d){
  const geo=new T.BufferGeometry(),v=[],uv=[];
  const tri=(a,b,c,u)=>{
   const A=pt(...a),B=pt(...b),C=pt(...c);
   if(B.sub(A).cross(C.sub(A)).lengthSq()<1e-12)return;
   v.push(...a,...b,...c);uv.push(...u)
  };
  tri(a,b,c,[0,0,1,0,1,1]);tri(a,c,d,[0,0,1,1,0,1]);
  if(!v.length)return;
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  add(k,col,geo)
 }
 function box(color,x,y,z,w,h,l,rot=0,k='shell'){
  add(k,color,new T.BoxGeometry(w,h,l).rotateY(rot).translate(x,y,z))
 }
 function stick(color,a,b,r,t=r,n=7,k='shell'){
  const A=pt(...a),B=pt(...b);
  const q=new T.Quaternion().setFromUnitVectors(pt(0,1,0),B.clone().sub(A).normalize());
  add(k,color,new T.CylinderGeometry(t,r,A.distanceTo(B),n).applyQuaternion(q).translate(...A.lerp(B,.5).toArray()))
 }
 function timberPost(a,b,r,hue=wood,rough=.17){
  const A=pt(...a),B=pt(...b),L=B.distanceTo(A);
  const q=new T.Quaternion().setFromUnitVectors(pt(0,1,0),B.clone().sub(A).normalize());
  const geo=new T.CylinderGeometry(.72*r,r,L,29,10,false),p=geo.attributes.position;
  for(let j=0;j<p.count;j++){
   const phi=atan2(p.getZ(j),p.getX(j)),f=1+rough*(.56*sin(7*phi+.14*p.getY(j))+.4*sin(13*phi+p.getY(j)*.6));
   p.setXYZ(j,p.getX(j)*f,p.getY(j)+.063*r*sin(phi*9),p.getZ(j)*f)
  }
  geo.computeVertexNormals();add('bark',hue,geo.applyQuaternion(q).translate(...A.lerp(B,.5).toArray()))
 }
 const cv=typeof document!=='undefined'&&document.createElement('canvas');
 if(cv){cv.width=1024;cv.height=1024}
 let cursor=0;
 function text(str,x,y,z,w,h,rot,color='#f8e2a1',bg=null){
  if(!cv)return;
  const ctx=cv.getContext('2d'),tall=h>w,H=tall?942:126,W=tall?135:min(845,str.length*137),L=tall?876:0,B=tall?0:cursor;
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(bg){ctx.fillStyle=bg;ctx.fillRect(L,B,W,H)}
  ctx.fillStyle=color;
  if(tall){
   const st=H/str.length;ctx.font='bold '+Math.floor(st*.89)+'px "Microsoft JhengHei"';
   for(let j=0;j<str.length;j++)ctx.fillText(str[j],L+W/2,B+st*(.5+j),W-8)
  }else{
   ctx.font='bold 112px "Microsoft JhengHei"';ctx.fillText(str,L+W/2,B+H*.535,W-12);cursor+=133
  }
  const p=new T.PlaneGeometry(w,h).rotateY(rot).translate(x,y,z),a=p.attributes.uv;
  for(let j=0;j<a.count;j++)a.setXY(j,(L+2+(W-4)*a.getX(j))/1024,1-(B+2+(H-4)*(1-a.getY(j)))/1024);
  add('text',0xffffff,p)
 }
 for(const [a,b,c,d,left,right]of rows){
  plate('access',0x595958,a,b,c,d);
  // Feather a short bevel from the outer faces of the paved apron. The inner
  // side seams are left untouched so the pavement cannot cover the highway.
  for(const [p,q,j]of [[a,d,1],[b,c,-1]]){
   if(j===1?!left:!right)continue;
   const dx=q[0]-p[0],dz=q[2]-p[2],l=hypot(dx,dz)||1;
   const vec=t=>[t[0]-j*dz/l*.28,t[1]-.185,t[2]+j*dx/l*.28];
   const at=(t,r)=>[t[0]+(r[0]-t[0])*.052,t[1]+(r[1]-t[1])*.052,t[2]+(r[2]-t[2])*.052];
   plate('shell',0x73716c,p,q,vec(at(q,p)),vec(at(p,q)))
  }
  for(const [p,q,active]of [[a,d,left],[b,c,right]])if(active)plate('shell',0x757265,p,q,[q[0],q[1]-2.4,q[2]],[p[0],p[1]-2.4,p[2]])
 }
 const h={root,box,stick,plate,text,timberPost,add};
 if(s===tat)visitor(h,g);
 if(s===bus)alishan(h);
 if(s===tree)snag(h);
 for(const [k,q]of bins){
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:k==='glass'?.24:.83,metalness:k==='glass'?.36:.027});
  if(k==='brush'){material.map=foliageSheets(mobile);material.alphaTest=.31}
  else if(k==='text'){
   material.map=new T.CanvasTexture(cv);material.map.colorSpace=T.SRGBColorSpace;material.map.anisotropy=8;material.alphaTest=.4;material.side=T.FrontSide
  }else if(k!=='glass'&&U?.grit&&U.wet){
   material.customProgramCacheKey=()=>('tataka-places-1'+k);
   material.onBeforeCompile=sh=>{
    sh.uniforms.landGrain=U.grit;sh.uniforms.landWet=U.wet;sh.uniforms.barkIndex={value:k==='bark'?1:k==='masonry'?2:0};
    sh.vertexShader='varying vec3 zSite;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nzSite=position;');
    sh.fragmentShader='varying vec3 zSite;uniform sampler2D landGrain;uniform float landWet,barkIndex;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 areaUV=zSite.xz+vec2(.38,.62)*zSite.y;
     if (barkIndex>.5&&barkIndex<1.5) areaUV=zSite.xz*vec2(3.7,2.8)+vec2(.06,.12)*zSite.y;
     float grainT=.72*texture2D(landGrain,areaUV*.25).r+.28*texture2D(landGrain,areaUV*.9).b;
     diffuseColor.rgb*=mix(.57,1.38,grainT)*(1.-landWet*.21);
     if(barkIndex>1.5){
      vec2 cell=vec2((zSite.x+zSite.z)*2.9,zSite.y*4.2);
      cell.x+=.41*floor(cell.y);
      vec2 st=fract(cell+.17*(grainT-.5));
      float mortar=smoothstep(.44,.497,max(abs(st.x-.5),abs(st.y-.5)));
      diffuseColor.rgb*=mix(1.,.46,mortar)*(.87+.25*sin(dot(floor(cell),vec2(1.274,.96))));
     }`)
   }
  }
  const m=new T.Mesh(mergeGeometries(q,false),material);
  m.name=s.name+' '+k;m.castShadow=k!=='text'&&k!=='access';m.receiveShadow=true;root.add(m)
 }
 return root
}

// Alishan Transportation Station way 1138508578, entrance gate way 361089054.
// The rounded stair tower is in the southwestern lobe of the plan. The gate
// remains by the admission lanes 144 m from Highway 18, not on its centreline.
function alishan({box,stick,plate,text,timberPost,add}){
 const X=2.16,Z=1.32;
 const brown=0x874731,tan=0xb08060,sand=0xb5a486;
 function ring(x,z,y,r,h,col,n=42){
  add('shell',col,new T.CylinderGeometry(r,r,h,n).translate(x,y,z))
 }
 ring(X,Z,-.25,7.3,1.18,0x9a958a);
 ring(X,Z,4.03,7.12,1.64,white);
 ring(X,Z,7.52,5.57,5.67,0xb9aaa0);
 ring(X,Z,10.41,5.93,.37,0xb9bab4);
 for(let j=0;j<88;j++){
  const az=2*PI*j/88,x=sin(az),z=cos(az),t=(j+1)*PI*2/88;
  box(brown,X+6.34*x,7.95,Z+6.34*z,.149,6.28,.47,az);
  if(j%11===0)stick(white,[X+5.87*x,.06,Z+5.87*z],[X+5.87*x,3.31,Z+5.87*z],.308,.308,14);
  if(j%4!==0)plate('glass',glass,[X+5.61*x,6.32,Z+5.61*z],[X+5.61*sin(t),6.32,Z+5.61*cos(t)],[X+5.61*sin(t),8.64,Z+5.61*cos(t)],[X+5.61*x,8.64,Z+5.61*z])
 }
 // Characters follow the stair tower's actual convex facade.
 const title='阿里山轉運站';
 for(let j=0;j<title.length;j++){
  const az=-.65+(j-2.5)*.173;
  text(title[j],X+7.158*sin(az),4.127,Z+7.158*cos(az),1.06,1.009,az,'#282424')
 }
 // building rear and covered passenger bays
 const ox=14,oz=-18,a=-.893,tx=cos(a),tz=-sin(a),nx=sin(a),nz=cos(a);
 const P=(u,v,h)=>[ox+tx*u+nx*v,h,oz+tz*u+nz*v];
 const block=(c,u,v,h,w,d,l,k)=>box(c,...P(u,v,h),w,d,l,a,k);
 block(0xada798,0,0,-.45,29,1.14,20);
 block(brown,-8,-2,5.52,11,11.14,11.4);
 block(wood,2.85,-5.8,4.76,12.1,9.65,4.64);
 for(let j=0;j<24;j++)block(j%2?0x945038:0x844530,-8,3.73,.56+j*.44,11.08,.398,.143);
 for(let j=-12;j<=-5;j++)block(glass,j,3.872,7.11,.92,3.96,.12,'glass');
 for(let j=0;j<13;j++){
  const t=-13+j*.803;
  plate('shell',[white,0xb53b37,coal][j%3],P(t,3.94,9.4),P(t+.8,3.94,9.4),P(t+.4,3.94,10.12),P(t+.4,3.94,10.12))
 }
 
 // White membrane flying over three smaller scalloped bus canopies.
 for(let j=0;j<3;j++){
  const z=-12+j*7.33;
  for(let k=0;k<16;k++){
   const coord=(p,v,dy)=>P(z+7.33*p/16,v,4.84+1.018*sin(PI*p/16)+dy);
   plate('shell',white,coord(k,3,.01),coord(k+1,3,.01),coord(k+1,10.22,.01),coord(k,10.22,.01));
   stick(0xe1ded0,coord(k,10.22,0),coord(k+1,10.22,0),.108)
  }
 }
 
 for(const j of [-12,-4.67,2.66,9.99]){
  stick(white,P(j,8.43,.04),P(j,8.43,4.92),.163);
  stick(white,P(j,8.43,3.16),P(j,6.48,4.92),.073);
  stick(white,P(j,8.43,3.16),P(j,9.93,4.92),.073)
 }
 const top=(a,r=1)=>P(11.1*r*sin(a),1+10*r*cos(a),13.61-r*r*1.58+.42*sin(a)*r);
 for(let i=0;i<36;i++){
  const a=PI*i/18,b=PI*(i+1)/18;
  for(let j=0;j<5;j++)plate('shell',white,top(a,j/5),top(b,j/5),top(b,(j+1)/5),top(a,(j+1)/5));
  stick(0xd7d8d6,top(a),top(b),.105);
  if(i%3===0)stick(0x9b9e97,top(a),P(0,1,11.68),.094)
 }
 for(const u of [-7,7])for(const v of [-3.7,6]){
  stick(white,P(u,v,.04),P(u,v,12.55),.227,.17);
  stick(white,P(u,v,8.2),P(0,1,11.72),.094)
 }
 // Vertical timber wayfinding marker in front, not a copy of a photo.
 // Fill in the terminal pavement back to the mapped bus lane, with joints
 // running to the rounded stair base. This is a ground finish, not an edge
 // in the routing graph.
 const fore=[[-22.05,-12.61,-.79],[-13,-19.44,-.433],[.85,-34.426,-.113],[17.58,-32.43,.042],[21.72,-21.2,.095],[22.13,-4.728,.156],[18.62,6.27,.146],[12.52,12.48,.023],[2.622,13.263,-.01],[-6.791,10.91,-.048],[-14.47,5.22,-.066],[-18.132,-1.43,-.47]];
 for(let i=0;i<fore.length;i++){
  const p=fore[i],q=fore[(i+1)%fore.length];
  const pt=([x,z,y],h=0)=>[x,y+h,z];
  plate('access',0x8e8b82,pt(p),pt(q),[1.06,.038,-11.21],[1.06,.038,-11.21]);
  plate('shell',grey,pt(p),pt(q),pt(q,-1.87),pt(p,-1.87))
 }
 // Tapered edge along the observed bus apron, without moving the bus loop.
 for(let i=4;i<fore.length-1;i++){
  const a=fore[i],b=fore[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz);
  const n=max(1,Math.round(l/1.56));
  for(let k=0;k<n;k++){
   const t=(k+.5)/n;
   box(0x99998e,a[0]+dx*t,a[2]+(b[2]-a[2])*t+.051,a[1]+dz*t,l/n-.015,.158,.219,-atan2(dz,dx))
  }
 }
 const signX=-10.56,signZ=3.71,ax=-.454;

 timberPost([signX,-.27,signZ],[signX,8.83,signZ],.893,0x693c27,.107);
 box(0x67412b,signX+sin(ax)*.79,4.7,signZ+cos(ax)*.79,.789,7.38,.164,ax,'bark');
 text('阿里山國家森林遊樂區',signX+sin(ax)*.984,4.71,signZ+cos(ax)*.984,.746,7.232,ax,'#ffd484');
 // Gate axis matches the measured plan. Clear openings face the climbing road.
 const yaw=-1.312;
 const gate=(u,h,v)=>[70.27+cos(yaw)*u+sin(yaw)*v,3.21+h,-77.54-sin(yaw)*u+cos(yaw)*v];
 const gb=(c,u,h,v,w,H,l,k)=>box(c,...gate(u,h,v),w,H,l,yaw,k);
 for(const d of [-12.3,-4.1,4.1,12.3]){
  gb(sand,d,.69,0,1.89,4.33,6.6,'masonry');
  gb(timber,d,4.233,0,1.71,3.43,6.78);
  gb(tan,d,2.537,3.494,2.158,.212,1.125);
  gb(glass,d,1.977,3.352,1.213,.982,.088,'glass')
 }
 for(const d of [-14.15,14.15])gb(wood,d,3.481,0,1.86,9.47,7.1);
 gb(wood,0,6.919,0,30.133,2.09,7.12);
 for(let j=0;j<10;j++)gb(0x714634,0,6+j*.207,3.581,30.18,.027,.055);
 text('阿里山國家森林遊樂區',...gate(0,7.041,3.684),12.85,1.032,yaw,'#f7d078');
 for(const d of [-1,1]){
  plate('shell',coal,gate(-15.64,9.988,0),gate(15.64,9.988,0),gate(15.64,7.96,d*4.87),gate(-15.64,7.96,d*4.87));
  gb(timber,0,7.926,d*4.877,31.36,.237,.187);
  for(let j=-15;j<=15;j++)stick(timber,gate(j,7.856,d*4.866),gate(j,9.88,0),.094,.091,4)
 }
}
// Main visitor centre front, OSM 302276864 and west elevation based on
// the national park's views from the paved terrace.
function visitor({box,plate,stick,text,add},g){
 const a=-.131;
 const P=(u,h,v)=>[129.1+cos(a)*u+sin(a)*v,5.57+h,-3.279-sin(a)*u+cos(a)*v];
 const b=(k,u,h,v,w,H,d,kind)=>box(k,...P(u,h,v),w,H,d,a,kind);
 const slate=0x444644,tile=0xa05e38;
 b(0x888376,0,-.74,9,52.2,1.6,15.9);
 for(let j=0;j<13;j++)b(0x6e665c,-23+j*3.82,.065,11.9,.026,.018,8.9);
 b(rock,0,.798,-.762,47.24,5.976,16.85,'masonry');
 b(white,0,5.76,-.762,47.24,4.04,16.85);
 for(const d of [-1,1]){
  plate('shell',slate,P(-24.2,10.679,0),P(24.2,10.679,0),P(24.2,7.828,d*10.15),P(-24.2,7.828,d*10.15));
  b(tile,0,7.765,d*10.15,48.6,.38,.36)
 }
 for(let j=0;j<12;j++){
  const x=-21.37+j*3.902;
  b(glass,x,1.084,7.69,2.54,2.122,.096,'glass');
  const arch=t=>P(x+1.32*cos(t*PI/16),2.102+1.28*sin(t*PI/16),7.76);
  for(let p=0;p<16;p++){
   stick(0xb4a893,arch(p),arch(p+1),.157,.157,7);
   plate('glass',glass,arch(p),arch(p+1),P(x,2.103,7.751),P(x,2.103,7.751))
  }
  for(const t of [-1,1])b(0xd1c8b7,x+t*1.308,1.074,7.767,.243,2.16,.21);
  b(timber,x,1.606,7.846,.098,3.062,.107);
  b(0x547078,x,5.803,7.68,3.553,3.736,.179,'glass');
  b(coal,x,5.793,7.821,.107,3.744,.089);
  b(timber,x-1.862,5.743,9.53,.213,4.039,.237)
 }
 b(timber,0,3.956,8.737,47.336,.213,2.246);
 b(wood,0,5.082,9.723,47.392,.126,.139);
 for(let i=0;i<132;i++)b(wood,-23.44+i*.358,4.549,9.702,.084,1.061,.115);
 for(const x of [-18.7,9.9]){
  b(white,x,6.445,9.261,7.49,4.979,1.714);
  b(glass,x,6.478,10.156,5.236,4.993,.104,'glass');
  for(let i=-2;i<=2;i++)b(coal,x+i*1.28,6.46,10.234,.105,5.047,.099);
  b(coal,x,8.983,10.334,5.947,.181,.357);
  plate('shell',white,P(x-3.756,8.892,10.11),P(x+3.756,8.892,10.11),P(x,10.793,10.11),P(x,10.793,10.11));
  for(const d of [-1,1]){
   plate('shell',slate,P(x,10.903,.023),P(x,10.903,10.932),P(x+d*4.038,8.825,10.932),P(x+d*4.038,8.825,.023));
   stick(tile,P(x,10.91,10.927),P(x+d*4.048,8.83,10.927),.212,.212,4)
  }
 }
 // Offset annex with glazed screen at the eastern end of the mapped footprint.
 b(white,31.66,3.231,.991,15.84,8.96,17.4);
 b(glass,32.71,4.146,9.769,13.35,7.517,.191,'glass');
 for(let i=0;i<=10;i++)b(timber,26.07+i*1.316,4.026,9.948,.12,7.91,.232);
 b(timber,32.662,4.27,9.953,13.457,.154,.255);
 b(slate,31.94,7.985,.975,17.805,.358,19.728);
 // Only route and endpoint, as changes in measured length make old kilometre
 // values on photographs unreliable. Offset markers outside the travelled width.
 for(const [id,i,d,ref]of [[one,6884,-1,'21'],[eight,3026,1,'18']]){
  const f=atRoad(g.lookup.get(id),i),[x,y,z]=f.pt(d*(f.w+(id===one?1.236:.94)),0),u=x-tat.X,v=z-tat.Z,h=y-tat.Y;
  const rot=atan2(-f.s,f.c);
  const norm=[sin(rot),cos(rot)],tangent=[cos(rot),-sin(rot)];
  const anchor=(w,off,hi)=>[u+w*tangent[0]+off*norm[0],h+hi,v+w*tangent[1]+off*norm[1]];
  const high=id===eight,shift=high?-3.53:0,lev=high?6.248:2.511;
  if(high){
   stick(metal,anchor(0,-.15,-1.34),anchor(0,-.15,lev+.39),.098);
   stick(metal,anchor(0,-.15,lev),anchor(shift-.72,-.15,lev),.075);
   stick(metal,anchor(0,-.15,lev-1.44),anchor(-1.55,-.15,lev),.046)
  }else for(const d of [-1,1])stick(metal,anchor(d*.493,-.1,-1.461),anchor(d*.493,-.1,lev+.377),.046);
  box(0xdeddd7,...anchor(shift,0,lev),1.892,1.012,.098,rot);
  box(0x157451,...anchor(shift,.056,lev),1.822,.945,.02,rot);
  const pos=anchor(shift-.482,.073,lev);
  add('shell',white,new T.CircleGeometry(.306,24).rotateY(rot).translate(...pos));
  add('shell',0x155595,new T.CircleGeometry(.283,24).rotateY(rot).translate(...anchor(shift-.482,.083,lev)));
  text(ref,...anchor(shift-.482,.097,lev),.496,.388,rot,'#fff');
  text('終點',...anchor(shift+.329,.095,lev),.952,.622,rot,'#fff')
 }
}
// Official records: the northern tree fell in June 2017. Only one tall
// standing dead Taiwan red cypress is represented at the mapped viewpoint.
function snag({timberPost,stick,add}){
 const a=[[-.01,-4,.06],[.02,1,.08],[-.43,5,.18],[-.97,9.75,.44],[-1.34,14.5,.32],[-1.92,18.2,.62]];
 // One continuous irregular tapered shell. Joining separate tapered
 // cylinders would expose the end caps as bands along the dry trunk.
 const trunk=(path,radii,color,segs)=>{
  const geo=new T.BufferGeometry(),v=[],tex=[],idx=[];
  const ring=segs+1,rows=6*(path.length-1);
  for(let row=0;row<=rows;row++){
   const n=min(path.length-2,Math.floor(row/6)),t=row/6-n;
   const [x,y,z]=path[n].map((q,j)=>q+(path[n+1][j]-q)*t);
   const r=radii[n]+(radii[n+1]-radii[n])*t;
   for(let j=0;j<=segs;j++){
    const u=2*PI*j/segs;
    const size=r*(1+.082*sin(6*u+.18*y)+.093*sin(13*u+.122*y)+.036*cos(21*u+.167*y));
    v.push(x+size*cos(u),y+(row===rows?.28:.026)*sin(11*u),z+size*sin(u));
    tex.push(j/segs,row*.33);
    if(j&&row){const k=row*ring+j;idx.push(k-ring-1,k-1,k,k-ring-1,k,k-ring)}
   }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  geo.setIndex(idx);geo.computeVertexNormals();add('bark',color,geo)
 };
 trunk(a,[1.422,1.16,.94,.747,.551,.395],0x867164,46);
 trunk([[-.61,5.871,.331],[-1.69,7.64,.14],[-3.79,9.27,.647],[-4.27,10.648,.531],[-4.69,11.94,.871]],[.532,.497,.348,.254,.143],0x756051,22);
 trunk([[-3.31,8.694,.615],[-4.849,9.784,.124],[-6.029,10.411,.334]],[.283,.186,.104],0x62524a,18);
 for(let j=0;j<34;j++){
  const y=3+j*.442,x=-.104*y,z=.034*y,t=j*2.392;
  const aa=[x,y,z],mid=[x+(1.077-.018*y)*sin(t),y+.228,z+.974*cos(t)],end=[x+(1.47-.018*y)*sin(t+.082),y+.514+(j%4)*.133,z+1.238*cos(t+.043)];
  stick(j%2?0x736157:0x695647,aa,mid,.212,.112,7);
  stick(j%2?0x776159:0x695647,mid,end,.119,.066,7)
 }
 const blades=(x,y,z,t,h,k,col)=>{
  const p=new T.PlaneGeometry(h*.83,h,1,2).translate(0,h*.5,0).rotateX(.72+.31*sin(t)).rotateY(t).translate(x,y,z);
  const uv=p.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setXY(j,(k+.01+.98*uv.getX(j))*.25,.505+.49*uv.getY(j));
  add('brush',col,p)
 };
 // Reach the grassed, uneven crest and surrounding short leafy growth from
 // the park view. Heights and positions are samples, not individual tree IDs.
 for(let j=0;j<71;j++){
  const phi=j*2.391,rr=.69+2.34*Math.sqrt((j%43)/43),x=cos(phi)*rr,z=sin(phi)*rr;
  for(let b=0;b<6;b++)blades(x,.887,z,phi+b*1.128,.81+.45*sin(j*.514+b*.227),b%2,[0xbbaf72,0xaaa463,0xb2ad82][b%3])
 }
 const base=[.18,-1.6,3.62],joint=[.17,3.88,3.811];
 stick(0x6f604e,base,joint,.322,.183);
 for(let j=0;j<9;j++){
  const phi=j*2.401,v=[.17+sin(phi)*1.26,5.13+.715*cos(phi*1.27),3.811+cos(phi)*1.262];
  stick(0x665949,joint,v,.102,.035);
  for(let b=0;b<9;b++)blades(...v,phi+b*2.399,.884+.23*sin(phi*b),b%2,0xb3bc86)
 }
 for(let i=0;i<7;i++)stick(0x887769,[-1.887,17.83,.624],[-1.892+.383*sin(2.52*i),18.438+(i%4)*.202,.606+.344*cos(2.52*i)],.181,.039,5);
 for(let j=0;j<7;j++){
  const a=j*PI/3.5;
  stick(0x5e5044,[0,1.72,.05],[1.7*sin(a),-.723,1.796*cos(a)],.275,.601,8)
 }
}
function treatment(s,u,v,cuts,mask){
 let target=null,best=1e9;
 for(const [a,b,w]of cuts){
  const dx=b[0]-a[0],dz=b[2]-a[2];
  const k=sat(((u-a[0])*dx+(v-a[2])*dz)/(dx*dx+dz*dz));
  const d=hypot(u-a[0]-k*dx,v-a[2]-k*dz)-w;
  if(d<best){best=d;target=a[1]+k*(b[1]-a[1])}
 }
 if(mask===true){
  if(best<1.3)return true;
  if(s===tree)return u*u+v*v<36;
  if(s===bus)return u>=-19&&u<36&&v>=-43&&v<=13||abs(u-70)<11&&abs(v+78)<19;
  return u>=98&&u<=176&&v>=-22&&v<=21
 }
 let h=mask.y;
 if(target!==null&&best<6){
  const y=s.Y+target-.29;
  h=h+(y-h)*(1-blend((best-1.1)/4.9))
 }
 if(s===tree){
  h=h+(2459.07-h)*(1-blend((hypot(u,v)-1.84)/5.26));
 }else if(s===bus){
  const d=max(-16-u,u-34,-41-v,v-12);
  if(d<6){
   const base=2187.752-.069*max(0,-u-4)-.16*max(0,v-13);
   h=h+(min(base,target!==null&&best<.92?s.Y+target-.153:base)-h)*(1-blend(d/6));
  }
  const e=max(abs(u-70)-9,abs(v+78)-16);
  if(e<4)h=h+(2191.026-h)*(1-blend(e/4))
 }else{
  const d=max(102-u,u-173,-15-v,v-15);
  if(d<5)h=h+(2617.346-h)*(1-blend(d/5))
 }
 return h
}
export function tatakaPlaces(group,g,U){
 const oldPark=g.parkClear,oldId=g.ridgeTownId,prior=g.apronY;
 const sites=[tat,tree,bus].map(s=>{
  const rows=[],cuts=[];access(s,g,rows,cuts);return {s,rows,cuts,node:null}
 });
 const nearby=(x,z)=>abs(x+84169)<22&&abs(z-174950)<21?sites[1]:abs(x+93260)<118&&abs(z-175374)<107?sites[2]:abs(x+84113)<133&&abs(z-177730)<67?sites[0]:null;
 g.tatakaClear=(x,z)=>{
  const loc=nearby(x,z);return !!loc&&treatment(loc.s,x-loc.s.X,z-loc.s.Z,loc.cuts,true)
 };
 g.parkClear=(x,z)=>g.tatakaClear(x,z)||!!oldPark?.(x,z);
 const ids=new Set([302276864,329109707,1138508578,361089054]);
 g.ridgeTownId=id=>ids.has(+id)||!!oldId?.(id);
 g.apronY=(x,z,y)=>{
  if(prior)y=prior(x,z,y);
  const loc=nearby(x,z);
  if(!loc)return y;
  const v=treatment(loc.s,x-loc.s.X,z-loc.s.Z,loc.cuts,{y});
  if(v<=y)return v;
  const at=g.near?.(x,z,13);
  if(!at)return v;
  const d=at.d-at.w*.5;
  return y+(v-y)*blend((d-.66)/2.98)
 };
 return (dt,cam)=>{
  const {x,z}=cam.position;
  for(const site of sites){
   const {s}=site,visible=(x-s.X)**2+(z-s.Z)**2<s.radius*s.radius;
   if(visible&&!site.node){site.node=display(s,g,U,site.rows);group.add(site.node)}
   if(site.node)site.node.visible=visible
  }
 }
}


