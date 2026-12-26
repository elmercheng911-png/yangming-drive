// Northern approach, Tai 2A. Local east/up/south metres in the Jinshan frame.
// Outlines & path stations: © OpenStreetMap contributors (ODbL). Roof pitches,
// timber joints and colours are visual estimates. All assemblies use the road
// builder's instancing, weather materials and 120 m visibility grid.
import * as T from '../vendor/three.module.min.js';
import route from './xiaoyouRoad.js';
const V=T.Vector3, {abs,cos,sin,PI,hypot,min,max,atan2}=Math;
const {route:line,stations:S,widths}=route;
const timber=0x533d2c, cedar=0x765339, trim=0x362c27, slate=0x4b5150,
 concrete=0x99978c, pale=0xc0baa6, grey=0x797a71, bronze=0x504639,
 brick=0x994d39, glass=0x394946, silver=0x989992, charcoal=0x252a28,
 ochre=0xe8ad36, white=0xe2dec8;
const lift=(p,h)=>new V(p.x,p.y+h,p.z);
const yawQ=yaw=>new T.Quaternion().setFromAxisAngle(new V(0,1,0),yaw);
const pitchQ=a=>new T.Quaternion().setFromAxisAngle(new V(1,0,0),a);
function frame(i){
 const [x,y,z]=line[i],a=line[i-1],b=line[i+1];
 const dir=new V(b[0]-a[0],0,b[2]-a[2]).normalize(),yaw=atan2(-dir.x,-dir.z);
 const p=(d,h=0,m=0)=>new V(x-dir.z*d+dir.x*m,y+h,z+dir.x*d+dir.z*m);
 return {p,yaw,dir,hw:widths[i]*.5};
}

export function north({beam,piece,post,sign,metal,stone,cats,barriers}){
 const solid=(a,b)=>barriers.push([a.x,a.z,b.x,b.z]);
 // Local X runs along the eaves, +Z towards the rear wall.
 function site(c,yaw){
  const s=sin(yaw),k=cos(yaw);
  const p=(x,y,z)=>new V(c.x+k*x+s*z,c.y+y,c.z-s*x+k*z);
  const box=(color,x,y,z,w,h,d,mat,rot=yaw)=>piece(p(x,y,z),[w,h,d],rot,color,mat);
  const bar=(color,a,b,w,d=w,mat)=>beam(p(...a),p(...b),w,d,color,mat);
  return {c,p,yaw,box,bar};
 }
 const at=(i,side,gap,h=0)=>{
  const {p,yaw,hw}=frame(i);
  return site(p((hw+gap)*side,h),yaw+(side<0?PI:0));
 };
 const endWall=new T.BufferGeometry();
 endWall.setAttribute('position',new T.Float32BufferAttribute([0,0,-.5,0,1,0,0,0,.5],3));
 endWall.computeVertexNormals();
 function gable(o,w,d,y,h,tint=slate,closed=false){
  const {box,bar,yaw}=o,L=hypot(d/2,h),angle=atan2(h,d/2);
  for(const k of [-1,1]){
   const rot=yawQ(yaw).multiply(pitchQ(k*angle));
   if(closed)piece(o.p(k*(w*.5-.321),y-.144,0),[1,h+.142,d-.35],yaw+(k<0?PI:0),closed,undefined,endWall);
   box(tint,0,y+h*.5,k*d*.25,w,.137,L+.048,undefined,rot);
   box(trim,0,y-.051,k*(d*.5-.025),w+.024,.185,.12);
   for(const a of [-1,1])box(timber,a*(w/2-.013),y+h*.5-.074,k*d*.25,.129,.217,L,undefined,rot);
   for(let m=1;m<w/.53;m++){
    const x=m*.53-w*.5;
    bar(0x656965,[x,y+.08,k*d*.5],[x,y+h+.08,0],.046,.054);
   }
  }
  box(0x62665f,0,y+h+.065,0,w+.12,.186,.258);
 }
 function bench(o,x,z,w,rock=false){
  const {box}=o;
  if(rock)box(pale,x,.469,z,w,.141,.476);
  else for(const d of [-.168,0,.168])box(cedar,x,.459,z+d,w,.085,.148);
  for(const k of [-1,1])box(rock?grey:trim,x+k*(w*.5-.287),.205,z,.176,.42,.384);
 }
 // Grey four-sided roof, with a separately shaded soffit and diagonal ridges.
 function hip(o,width,h,rise){
  const points=[],half=width/2,t=new V(0,rise,0);
  const base=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>new V(x*half,0,z*half));
  for(let j=0;j<4;j++){
   const a=base[j],b=base[(j+1)%4];
   points.push(...a.toArray(),...b.toArray(),...t.toArray());
   for(const f of [0,.25,.50,.75]){
    const v=a.clone().lerp(b,f);
    o.bar(f?0x5b5f5a:0x747570,[v.x,h+.025,v.z],[0,h+rise+.05,0],f?.055:.151,f?.049:.12);
   }
  }
  const skin=new T.BufferGeometry();
  skin.setAttribute('position',new T.Float32BufferAttribute(points,3));skin.computeVertexNormals();
  piece(o.p(0,h,0),[1,1,1],o.yaw,slate,undefined,skin);
  o.box(0x686960,0,h-.086,0,width,.18,width);
  o.box(0x55564d,0,h-.191,0,width-.2,.069,width-.2);
  o.box(0x757870,0,h+rise+.071,0,.248,.202,.248);
 }
 // 422135110 Bailaka bus shelter, 1058034674 no. 2 pavilion and
 // 1058034675 Qixing Waterfall pavilion. Each keeps its own surveyed angle.
 function shelter(o,w,d,kind){
  const {box,p,bar}=o,h=kind===2?2.78:2.62;
  const stonePosts=kind!==0,x=w/2-.48,z=d/2-.47;
  box(grey,0,-.738,0,w,1.45,d,stone);
  box(pale,0,-.053,0,w+.054,.111,d+.053);
  for(const row of [-1,1]){
   const X=row*x,Z=row*z;
   for(const k of [-1,1]){
    box(grey,X,.229,k*z,.51,.468,.509,stone);
    box(stonePosts?concrete:timber,X,h*.5,k*z,.272,h,.272);
    box(stonePosts?pale:cedar,X,h-.24,k*z,.4,.19,.398);
    if(!stonePosts)for(const a of [true,false])
     bar(cedar,[X,h-.76,k*z],[X-(a?row*.6:0),h-.19,k*z-(a?0:k*.6)],.118);
   }
   box(stonePosts?grey:timber,0,h-.137,Z,w-.24,.24,.189);
   box(stonePosts?grey:timber,X,h-.14,0,.2,.219,d-.2);
   if(kind===2)bench(o,X*.83,0,.86,true);
  }
  if(kind===2){
   hip(o,w+.33,h,1.34);
   post(p(0,0,0),.75,.41,grey,stone);
   post(p(0,.718,0),.142,1.44,pale,undefined);
   for(const k of [-1,1]){
    post(p(0,0,k*1.079),.39,.283,grey,stone);
    post(p(0,.36,k*1.079),.106,.456,pale);
   }
   return;
  }
  for(const k of [-1,1]){
   box(timber,k*x*.5,h*.5+.11,z,.173,h-.2,.174);
   bench(o,k*x*.48,z-.45,x-.22);
   for(let j=0;j<2;j++)box(cedar,k*x*.48,.715+.154*j,z-.189,x-.24,.123,.081);
  }
  gable(o,w+.37,d+.44,h,.941);
  if(!kind){
   for(const k of [-1,1]){
    box(trim,k*x*.48,1.632,z-.12,1.97,1.053,.102);
    box(0xc3ccaf,k*x*.48,1.632,z-.184,1.86,.94,.041);
    for(let j=-1;j<2;j++){
     box(0x3b6859,k*x*.48+j*.6,1.938,z-.211,.515,.132,.027);
     box(j?0x789072:0x556d55,k*x*.48+j*.6,1.594,z-.213,.512,.39,.024);
    }
   }
   for(const y of [.84,1.28])for(const k of [-1,1])box(cedar,k*x,y,0,.114,.114,z*2);
  }else{
   for(const y of [.493,.984])box(timber,0,y,z,w-.53,.121,.114);
  }
 }
 function fence(a,b,n){
  let prev;
  for(let i=0;i<=n;i++){
   const p=a.clone().lerp(b,i/n);
   piece(lift(p,.319),[.31,1.362,.322],0,grey,stone);
   piece(lift(p,1.009),[.364,.092,.364],0,concrete);
   if(prev)for(const h of [.413,.845])beam(lift(prev,h),lift(p,h),.103,.109,timber);
   prev=p;
  }
 }
 function steps(coords,n,width){
  const [a,b]=coords,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const yaw=atan2(-dx,-dz),step=hypot(dx,dz)/n;
  for(let j=0;j<n;j++){
   const u=(j+.5)/n;
   piece(new V(a[0]+u*dx,a[1]+(j+1)*dy/n-.275,a[2]+u*dz),
    [width,.55,step+.019],yaw,j%4?concrete:0xafaa9c);
  }
 }
 function bus(o,label,name=false){
  const {p,box,yaw}=o;
  post(p(0,-.519,0),3.261,.067,silver,metal);
  box(0xc4c2b4,0,1.2,.068,.405,1.04,.088,metal);
  box(0xdad8c7,0,1.2,.129,.349,.943,.052);
  for(const [y,tint] of [[2.421,0xb63423],[2.094,0x27614c]]){
   box(tint,0,y,.075,.571,.308,.099);
   box(white,0,y+.023,.13,.354,.031,.027,metal);
  }
  if(name){
   const dir=new V(-sin(yaw),0,-cos(yaw));
   sign(p(0,0,.151),dir,label,'','bus',1.27,.39,2.646,true);
  }
 }
 // Build the P and the rounded yellow entry totem at their real scale.
 function parking(i,gap,label,counter){
  const o=at(i,1,gap),{p,box,bar,yaw}=o;
  const dir=new V(-sin(yaw),0,-cos(yaw));
  post(p(0,-.77,0),3.601,.107,silver,metal);
  box(white,0,2.521,.071,.927,.995,.103,metal);
  box(0x155493,0,2.521,.129,.853,.921,.052);
  box(white,-.143,2.521,.163,.113,.653,.02);
  const pts=[[-.155,2.794],[.097,2.794],[.186,2.733],[.186,2.555],[.091,2.492],[-.17,2.492]];
  for(let j=1;j<pts.length;j++)bar(white,[...pts[j-1],.165],[...pts[j],.165],.103,.103);
  if(label)sign(p(0,0,.108),dir,label,'','bus',1.84,.43,1.561,true);
  if(!counter)return;
  box(0xe1a633,.773,1.103,.019,.445,2.24,.314);
  beam(p(.773,2.285,-.134),p(.773,2.285,.18),.68,.68,ochre,undefined,true);
  box(charcoal,.773,1.692,.174,.406,.389,.048,metal);
  box(0x463b25,.773,1.23,.178,.346,.245,.033);
  for(let k=0;k<3;k++)box(0xec8633,.668+k*.105,1.69,.205,.068,.033,.019,cats);
 }
 // The painted boxes follow both longitudinal grade and the change of
 // heading across each junction. The original red verge and zebra remain.
 function boxJunction(i,half,shift){
  const s=S[i]+shift,w=widths[i]/2-.25;
  function paint(x,z){
   const m=z+s;
   let j=i;
   while(S[j]>m)j--;
   while(S[j+1]<m)j++;
   return frame(j).p(x,.052).lerp(frame(j+1).p(x,.052),(m-S[j])/(S[j+1]-S[j]));
  }
  function edge(x,z,X,Z,wd){
   const n=max(1,Math.ceil(abs(Z-z)/1.69));
   let a=paint(x,z);
   for(let k=1;k<=n;k++){
    const b=paint(x+(X-x)*k/n,z+(Z-z)*k/n);
    beam(a,b,wd,.009,0xf1ae34);a=b;
   }
  }
  for(const k of [-1,1]){
   edge(k*w,-half,k*w,half,.138);
   edge(-w,k*half,w,k*half,.138);
   for(let v=-9.9;v<half+w;v+=3.3){
    const a=max(-w,-half-v),b=min(w,half-v);
    if(b>a+.16)edge(k*a,v+a,k*b,v+b,.126);
   }
  }
 }
 function slow(i){
  if(!globalThis.document?.createElement)return;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.fillStyle='#e5e1d0';ctx.font='900 175px "Microsoft JhengHei", sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('慢',96,100,179);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map:tex,roughness:.88,alphaTest:.34});
  const o=frame(i),a=line[i-1],b=line[i+1];
  const q=yawQ(o.yaw).multiply(pitchQ(-PI/2+atan2(b[1]-a[1],hypot(b[0]-a[0],b[2]-a[2]))));
  piece(o.p(o.hw*.508,.059),[1.65,3.02,1],q,0xffffff,mat,new T.PlaneGeometry(1,1));
 }
 // 774696445, single-storey sanitary building at the bridge parking lot.
 // The apron already in the map is at 754.02 m, above the approach road.
 {
  const o=site(new V(-3592.77,754.21,-2113.59),-1.164);
  const {box,p}=o;
  box(grey,0,-1.205,0,10.05,2.41,7.14,stone);
  box(0xb3a994,0,1.53,0,9.74,3.06,6.78);
  box(grey,0,.442,0,9.85,.889,6.89,stone);
  for(const k of [-1,1]){
   for(let j=-2;j<=2;j++){
    box(timber,1.94*j,1.56,k*3.419,.182,3.1,.158);
    if(j===2)continue;
    box(trim,1.94*j+.97,2.594,k*3.415,1.648,.611,.147);
    for(let slat=0;slat<3;slat++)box(cedar,1.94*j+.97,2.409+.151*slat,k*3.507,1.583,.05,.103);
   }
   box(trim,-4.918,1.168,k*1.643,.194,2.338,1.33);
   box(cedar,-5.71,1.036,k*1.92,.178,2.07,2.19);
   box(k>0?0x2f677f:0x9c443b,-5.817,1.647,k*1.89,.047,.334,.354);
   solid(p(-4.87,0,k*3.39),p(4.87,0,k*3.39));
   solid(p(k*4.87,0,-3.39),p(k*4.87,0,3.39));
  }
  gable(o,10.71,7.6,3.13,1.36,0x53574f,0x938774);
 }
 parking(388,1.54,'小油坑橋停車場',true);
 // The original lot perimeter leaves the opening at its final vertex.
 // Keep a clear span between the entry controller and the two-way lane.
 {
  const o=site(new V(-3614.6,754.118,-2141.43),.01);
  o.box(grey,0,.114,0,3.77,.234,.59);
  o.box(ochre,-.85,.698,0,.412,1.109,.439);
  o.box(trim,-.85,1.023,0,.442,.39,.448,metal);
  o.box(silver,.88,.894,0,.334,1.337,.398,metal);
  for(let j=0;j<9;j++)o.bar(j%2?white:0xba4733,[-.886,1.139+.295*j,-.245],[-.886,1.434+.295*j,-.245],.073,.073);
 }
 {
  const o=site(new V(-3730.32,758.35,-2183.97),PI-.308);
  shelter(o,7.46,4.33,0);
  // Stone curb and two approaches to the pedestrian crossing.
  o.box(grey,0,-.437,-2.235,8.21,.916,1.63,stone);
  o.box(pale,0,-.027,-2.235,8.24,.111,1.62);
  for(let j=-6;j<=6;j++)o.box(0x756e60,.583*j,.036,-2.404,.023,.009,1.202);
  bus(at(453,1,1.16),'百拉卡公路入口',true);
  bus(at(454,-1,1.11),'',false);
 }
 // The fork joins county road 101甲. The sign faces the uphill lane.
 {
  const o=frame(541);
  sign(o.p(o.hw+1.954,-1.932),o.dir,'↖ 百拉卡公路','Balaka Rd.','green',3.068,1.085,3.756);
  const a=frame(555);
  for(let i=0;i<3;i++){
   const p=a.p(-a.hw-.54,0,i*.878);
   post(lift(p,-.419),1.31,.124,0xe19228);
   for(const h of [.629,.776])post(lift(p,h),.08,.133,white,cats);
  }
 }
 // East leg of the parking loop, including the no. 2 shelter. Mainland
 // road links 235179645 and 513612166 are supplied by the shared junctions.
 {
  const o=site(new V(-3372.076,791.062,-2200.488),.403);
  shelter(o,7.269,3.859,1);
  fence(new V(-3384.3,790.72,-2197.98),new V(-3376.37,790.72,-2201.34),4);
  steps([[-3366.8,790.109,-2206.6],[-3365.4,791.28,-2203.4]],7,1.48);
  steps([[-3365.4,791.28,-2203.4],[-3365.5,794.057,-2197.1]],16,1.48);
  steps([[-3365.5,794.057,-2197.1],[-3368.2,795.19,-2192.9]],8,1.48);
  const lot=site(new V(-3406.05,790.21,-2193.265),.0697);
  lot.box(0x787974,0,-.371,0,37.96,.74,18.576);
  lot.box(0x878780,0,-.348,11.866,36.85,.682,6.51);
  lot.box(grey,0,.054,-3.48,21.5,.109,.47);
  for(let i=0;i<=8;i++){
   const x=-9.97+i*2.492;
   lot.box(white,x,.007,.048,.098,.019,5.14);
   if(i<8)lot.box(grey,x+1.246,.088,-1.934,1.675,.176,.158);
  }
  for(let i=0;i<=21;i++)lot.box(white,-10.3+i*.968,.009,-6.121,.066,.019,2.155);
  for(let i=0;i<=9;i++)lot.box(white,-5.551+i*2.51,.005,12.014,.109,.019,5.456);
  lot.box(white,-.22,.011,-5.058,20.37,.021,.09);
  const link=site(new V(-3378.34,790.121,-2207.18),.359);
  link.box(0x747772,0,-.33,0,21.62,.667,5.45);
  link.box(grey,0,-.083,2.646,21.63,.431,.216);
  bus(at(716,1,1.17),'',false);
 }
 // Former police station / mountain lab, OSM 965915222. Two floors,
 // stepped front plan, exposed fair-faced frame and recessed brick panels.
 {
  const o=site(new V(-3343.382,790.028,-2221.498),.446);
  const {box,p}=o;
  box(grey,0,-1.12,0,11.033,2.252,13.22,stone);
  box(0x934b3b,-.94,3.09,2.112,9.057,6.189,8.89);
  box(brick,.058,3.09,-.09,8.926,6.189,12.91);
  box(brick,4.777,3.09,-.243,1.39,6.189,12.604);
  for(const h of [.145,3.175,6.211]){
   box(concrete,.463,h,0,10.23,.266,13.363);
   box(concrete,-5.033,h,2.245,1.174,.267,8.915);
  }
  for(const x of [-4.404,-1.28,1.902,5.399])box(concrete,x,3.067,-6.492,.275,6.304,.377);
  for(const [x,w] of [[-2.816,2.372],[.31,2.45],[3.538,2.716]]){
   for(const k of [0,1]){
    const entrance=!k&&x<0,y=entrance?1.401:1.78+3.104*k,h=entrance?2.572:1.545;
    box(trim,x,y,-6.579,w+.155,h+.162,.151);
    box(glass,x,y,-6.667,w,h,.064,metal);
    for(const j of [-1,0,1])box(0x242a29,x+j*w*.264,y,-6.712,.055,h,.059);
    box(concrete,x,y-h/2-.102,-6.691,w+.23,.118,.279);
    box(0xc8c1ac,x,y+h*.233,-6.707,w,.042,.033,metal);
   }
  }
  for(const z of [-1.74,2.071,6.35]){
   box(concrete,-5.439,3.118,z,.289,6.243,.251);
   if(z>4)continue;
   for(const y of [1.725,4.886]){
    box(glass,-5.459,y,z+1.82,.109,1.455,2.845,metal);
    for(const k of [-1,0,1])box(trim,-5.551,y,z+1.822+k*.716,.105,1.481,.06);
   }
  }
  gable(o,11.609,13.791,6.408,1.79,0x635c52,brick);
  for(const k of [-1,1]){
   solid(p(k*5.487,0,-6.51),p(k*5.487,0,6.51));
   solid(p(-5.487,0,k*6.51),p(5.487,0,k*6.51));
  }
 }
 // Low, grey-framed brick wall steps down as the road loses altitude.
 // Keep the gateway span clear of the transverse 100149160 access lane.
 {
  const sphere=new T.SphereGeometry(.5,9,6);
  const run=(first,last)=>{
   for(let j=first;j<last;j+=2){
    const a=frame(j).p(-5.573),b=frame(min(j+2,last)).p(-5.573);
    const h=a.y+1.229;
    const span=(dh,w,d,c,mat)=>beam(a.clone().setY(h+dh),b.clone().setY(b.y+1.229+dh),w,d,c,mat);
    span(-1.81,.297,1.49,grey,stone);
    span(-.635,.328,1.051,0x8b5844);
    span(-1.139,.361,.177,concrete);
    span(-.011,.427,.171,concrete);
    for(const y of [-1.012,-.846,-.68,-.514,-.348,-.182])span(y,.336,.025,0x534c44);
    piece(a.clone().setY(h-1.064),[.422,2.37,.4],frame(j).yaw,concrete);
    if(j+2>=last)piece(b.clone().setY(b.y+.165),[.422,2.37,.4],frame(last).yaw,concrete);
    solid(a,b);
   }
  };
  run(739,763);run(769,780);
  const access=route.arms.find(a=>a[3]===100149160)[5];
  const [x,y,z]=access[4],a=access[1],b=access[6];
  const gate=site(new V(x,y,z),atan2(a[0]-b[0],a[2]-b[2]));
  for(const k of [-1,1]){
   const x=k*2.802,p=gate.p(x,0,0),edge=frame(k<0?763:769).p(-5.573);
   gate.box(0x594239,x,.78,0,.681,3.106,.644);
   gate.box(concrete,x,2.367,0,.781,.153,.801);
   gate.box(bronze,x,2.541,0,.291,.194,.291,metal);
   piece(gate.p(x,2.785,0),[.421,.421,.421],0,0xe0d7ae,undefined,sphere);
   beam(lift(edge,.752),lift(p,.754),.341,1.589,0x844331);
   beam(lift(edge,1.548),lift(p,1.556),.398,.152,concrete);
   solid(p,edge);
   // Both gate leaves folded back along the driveway.
   gate.box(timber,x,.247,-1.838,.106,.161,3.537);
   gate.box(timber,x,1.618,-1.838,.104,.146,3.537);
   for(let j=1;j<15;j++)gate.box(0x45372f,x,.947,-.24*j,.114,1.678,.105);
  }
  // Small building set behind the wall (497867228).
  const o=site(new V(-3314.5,784.49,-2284.75),.625);
  o.box(0x958a77,0,1.193,0,7.292,4.047,7.33);
  for(const x of [-1.8,1.8])o.box(glass,x,1.765,3.686,1.93,1.282,.12,metal);
  gable(o,7.85,7.91,3.331,1.312,slate,0x958a77);
 }
 boxJunction(766,5.805,-.857);
 parking(759,1.203,'',false);
 bus(at(762,1,1.083),'',false);
 slow(776);
 boxJunction(786,6.63,1.772);
 // Basalt entrance tablet. Handedness follows the Jinshan-facing route.
 {
  const f=frame(780),o=at(780,1,1.808);
  o.box(0x746c5d,0,.247,0,2.92,1.284,.824,stone);
  o.box(grey,0,.883,0,2.813,.161,.86);
  sign(o.p(0,0,.44),f.dir,'小油坑  ↗','Xiaoyoukeng','park',2.51,.719,.185,true);
 }
 // Roadside footpath 1184507100, between the upper trail and waterfall.
 // Stones follow each bend instead of bridging a chord through the lane.
 for(let i=824;i<887;i++){
  const f=frame(i),g=frame(i+1),d=i<878?5.886:6.144;
  beam(f.p(d,-.36),g.p(d,-.36),1.641,1.077,grey,stone);
  beam(f.p(d,.197),g.p(d,.197),1.65,.118,i%3?pale:concrete);
  if(i%3===1)beam(f.p(d-.79,.26),f.p(d+.79,.26),.044,.02,grey);
 }
 // 5578292613, octagonal timber overlook on the higher bank.
 {
  const o=site(new V(-3128,783.294,-2263),-.48);
  const r=[[-4.5,-1.11],[-2.77,-3],[2.77,-3],[4.5,-1.11],[4.5,1.11],[2.77,3],[-2.77,3],[-4.5,1.11]];
  for(let j=0;j<16;j++){
   const z=(j-7.5)*.372;
   o.box(j%3?cedar:timber,0,-.101,z,9-1.86*max(0,abs(z)-1.09),.174,.365);
  }
  for(let i=0;i<8;i++){
   const a=r[i],b=r[(i+1)%8];
   o.box(timber,a[0],-.971,a[1],.211,4.197,.213);
   o.bar(timber,[a[0],-.302,a[1]],[b[0],-.302,b[1]],.196,.287);
   if(i===5)continue;
   for(const h of [.351,.719,1.046])o.bar(timber,[a[0],h,a[1]],[b[0],h,b[1]],.109);
  }
 }
 // Adjacent, lower stone viewing bay (883) and Qixing pavilion (890).
 {
  const o=site(new V(-3064.4,769.625,-2257.2),.094);
  o.box(0x837f75,0,-.672,0,5,1.314,4.57,stone);
  o.box(pale,0,-.064,0,5.095,.129,4.624);
  fence(o.p(-2.31,0,1.957),o.p(2.31,0,1.957),3);
  fence(o.p(-2.31,0,1.957),o.p(-2.31,0,-2.1),2);
  bench(o,0,1.28,2.623,true);
  steps([[-3064.73,768.93,-2260.98],[-3064.58,769.625,-2259.39]],4,2.944);
  const f=site(new V(-3049.45,768.412,-2268.467),.847);
  shelter(f,5.11,5.024,2);
  f.box(pale,0,-.246,-2.72,3.026,.166,.621);
  f.box(grey,0,-.409,-3.032,3.09,.158,.42);
  steps([[-3053.5,768.13,-2267.1],[-3041.6,778.27,-2252.4]],55,1.521);
 }
 // Retroreflective chevrons stand on the outside of the bend. Re-use
 // the existing L/R textures and turn the reverse-facing plates around.
 for(const [i,k,d,arrow] of [[473,1,-1,'R'],[480,-1,-1,'L'],[792,1,1,'L'],[819,-1,-1,'L'],[828,1,-1,'R'],
                              [881,1,1,'L'],[884,1,1,'L'],[887,1,1,'L'],[893,1,1,'L'],[912,-1,-1,'L']]){
  const f=frame(i),view=frame(i-k*5).dir.multiplyScalar(k);
  const bay=d>0&&i>=824&&i<=887;
  const base=f.p(d*(f.hw+(bay?3.099:1.022)),-.878);
  sign(base,view,arrow,'','arrow',.674,.851,(bay?1.55:1.237)+.878);
 }
 for(let i=916;i<=1024;i+=6){
  const {p,yaw,hw}=frame(i);
  piece(p(-hw-.44,.768),[.137,.137,.048],yaw,0x4b4d46,metal);
  piece(p(-hw-.44,.768,-.031),[.095,.096,.018],yaw,0xeeb149,cats);
 }
}

// Clip only the ground mesh beneath the new slabs. The tyre surface,
// original road triangles and signal queues are not changed.
export function lot(x,z,y){
 if(z< -2290||z> -2170||x< -3434||x> -3044)return y;
 const pad=(cx,cz,u,v,c,s,top,fade)=>{
  const a=x-cx,b=z-cz;
  const d=max(abs(c*a-s*b)-u,abs(s*a+c*b)-v);
  const t=max(0,min(1,1-d/fade));
  y+=(min(y,top)-y)*t*t*(3-2*t);
 };
 if(x< -3362){
  // 220903967 parking island, aisle and the second row of car spaces.
  pad(-3406.05,-2193.265,19.4,10.11,.99757,.06965,789.948,2.2);
  pad(-3405.32,-2182.548,19.3,4.94,.99757,.06965,789.887,2.5);
  pad(-3378.34,-2207.18,11.65,3.26,.9362,.3513,789.839,1.7);
  pad(-3372.076,-2200.488,4.5,2.63,.9199,.39217,790.797,2.1);
 }else if(x> -3141){
  pad(-3128,-2263,5.21,3.81,.88699,-.46178,782.858,2.75);
  pad(-3064.4,-2257.2,3.45,3.19,.99558,.09386,769.225,1.82);
  pad(-3049.45,-2268.467,2.951,3.074,.6622,.74933,768.182,1.9);
 }
 return y;
}
