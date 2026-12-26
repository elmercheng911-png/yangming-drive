// Jingshan Rd, Lane 101 and Xinyuan St. All coordinates in local metres.
// The base of each building follows the site, the eaves follow the OSM
// outline, and a cut through the roof triangles forms continuous pitched roofs.
import * as T from '../vendor/three.module.min.js';
import {branchClear,branchDistance} from './branch-space.js';
import {parked} from './urbanSites.js';
import {lots} from './jingshanLots.js';

const V=T.Vector3,{PI,sin,cos,abs,min,max,hypot,round,ceil}=Math;
const steel=0x7b817c,iron=0x363938,light=0xc6c4b6,ivory=0xd4cfc0;
const windows=[0x344347,0x172728,0x414b4a,0x263437,0x54615f,0x253439,0x354448];
const render=[0xb3ac9e,0xbcb5a1,0xa5a69b,0xb79582,0xd0c6af,0xb9b6ad,0x9b998c];
const roofing=[0x396966,0x54696e,0x757c79,0x456c7a,0x885446,0x817970];
const campus=new Set([524406388,195837497,525607600,524342569]);
const eaves=new Set([660415099,746954231,660652457,660652460,674459009,674459010,674459011,1024485416]);
const glasshouses=new Set([1302639940,1302639939]);
const visitor=263306102,nature=643973071;
function edge(q,i,y){
 const [x,z]=q[i],[X,Z]=q[(i+1)%q.length];
 return {p:new V((x+X)/2,y,(z+Z)/2),yaw:Math.atan2(Z-z,x-X),w:hypot(X-x,Z-z)};
}
function pane(d,color,x,y,z,w,h){
 const l=x-w*.5,r=l+w,b=y-h*.5,t=b+h;
 d.tile(new V(l,b,z),new V(r,b,z),new V(r,t,z),new V(l,t,z),color);
}
// Clip each triangulated polygon against the ridge. This keeps re-entrant
// corners, angled lot lines and small wings covered, even on the back row.
function roof(d,q,y,tone,grade,detail,ridge=-1){
 const triangles=T.ShapeUtils.triangulateShape(q.map(v=>new T.Vector2(...v)),[]);
 let walls=q.map((_,i)=>edge(q,i,y));
 const e=ridge<0?walls.reduce((a,b)=>a.w>b.w?a:b):walls[ridge];
 const {p,yaw}=e,co=cos(yaw),si=sin(yaw);
 const plan=q.map(([x,z])=>new V(co*(x-p.x)-si*(z-p.z),0,si*(x-p.x)+co*(z-p.z)));
 const us=plan.map(v=>v.x),vs=plan.map(v=>v.z),lo=min(...vs),hi=max(...vs),mid=(lo+hi)/2;
 const pitch=min(grade,6.8/max(hi-lo,1));
 d.face(p,yaw);
 const top=(x,z)=>new V(x,pitch*min(z-lo,hi-z),z);
 function half(points,k){
  const poly=[];
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   if((a.z-mid)*k>=0)poly.push(top(a.x,a.z));
   if((a.z-mid)*(b.z-mid)<0)poly.push(top(a.x+(b.x-a.x)*(mid-a.z)/(b.z-a.z),mid));
  }
  return poly;
 }
 for(const indices of triangles){
  const tri=indices.map(i=>plan[i]);
  for(const side of pitch?[-1,1]:[1]){
   const f=pitch?half(tri,side):tri;
   if(f.length>=3)d.tile(f[0],f[1],f[2],f[3]||f[2],tone);
  }
 }
 if(!pitch)return;
 for(let i=0;i<plan.length;i++){
  const a=plan[i],b=plan[(i+1)%plan.length];
  let cut=[a,b];
  if((a.z-mid)*(b.z-mid)<0)cut.splice(1,0,a.clone().lerp(b,(mid-a.z)/(b.z-a.z)));
  for(let j=1;j<cut.length;j++){
   const A=cut[j-1],B=cut[j],C=top(B.x,B.z),D=top(A.x,A.z);
   d.tile(A,B,C,D,tone);
   if(detail)d.rod(0x4a4b43,C,D,.142,'box');
  }
 }
 if(!detail)return;
 function intersections(axis,value){
  const list=[];
  for(let i=0;i<plan.length;i++){
   const a=plan[i],b=plan[(i+1)%plan.length];
   if((a[axis]>value)===(b[axis]>value))continue;
   const m=a.clone().lerp(b,(value-a[axis])/(b[axis]-a[axis]));
   list.push(axis==='x'?m.z:m.x);
  }
  return list.sort((a,b)=>a-b);
 }
 const caps=intersections('z',mid);
 for(let i=1;i<caps.length;i+=2)d.rod(tone,top(caps[i-1],mid),top(caps[i],mid),.192);
 for(let x=min(...us)+.11;x<max(...us);x+=grade>.32?.292:.49){
  const v=intersections('x',x);
  for(let i=1;i<v.length;i+=2){
   const a=v[i-1],b=v[i],t=max(a,min(mid,b));
   for(const h of [a,b])if(abs(t-h)>.026)d.rod(tone,top(x,t),top(x,h),grade>.32?.092:.059,'rib');
  }
 }
}
function nursery(d,q,y,front){
 const {w,p,yaw}=edge(q,front,y);
 const depth=max(3,...q.map(([x,z])=>-sin(yaw)*(x-p.x)-cos(yaw)*(z-p.z)));
 d.face(p,yaw);
 d.piece(0x5f5a47,0,-.376,-depth*.5,w,.978,depth);
 const point=(x,i)=>new V(x,1.912+sin(PI*i/10)*1.431,depth*(cos(PI*i/10)-1)*.5);
 for(let i=0;i<10;i++){
  const a=point(0,i),b=point(0,i+1);
  d.piece(0x879e91,0,(a.y+b.y)/2,(a.z+b.z)/2,w,.056,a.distanceTo(b),'glass',Math.atan2(b.y-a.y,a.z-b.z));
  d.rod(steel,point(-w/2,i),point(w/2,i),.072);
 }
 const bays=ceil(w/1.7);
 for(let j=0;j<=bays;j++){
  const x=w*(j/bays-.5);
  for(let i=0;i<10;i++)d.rod(0x858c83,point(x,i),point(x,i+1),.058,'rib');
  for(const z of [0,-depth])d.piece(steel,x,.742,z,.076,2.654,.077);
 }
 for(const z of [0,-depth])d.piece(0x829a8b,0,.984,z,w,1.923,.045,'glass');
 for(let j=0;j<4;j++){
  const z=-depth*(j+.5)/4;
  d.piece(0x433c33,0,.46,z,w-.32,.541,depth*.155);
  d.piece(j%2?0x4e6137:0x606e3c,0,.88,z,w-.42,.328,depth*.154);
 }
}
function splitUnit({piece,rod},x,y){
 piece(0xb5b7ad,x,y,.285,.813,.547,.401);
 piece(0x434846,x-.078,y,.495,.426,.041,.426,'round',PI/2);
 for(let i=-3;i<=3;i++)piece(0x8e958f,x-.078,y+i*.053,.532,.413,.019,.021);
 for(const k of [-1,1])piece(iron,x+.274*k,y-.306,.236,.057,.059,.495);
 piece(0x39616d,x+.258,y+.167,.504,.134,.047,.029);
 rod(ivory,new V(x+.386,y,.279),new V(x+.546,y-.378,.122),.041);
}
function glazing(d,x,y,w,h,seed,detail,grill=false){
 const {piece}=d;
 piece(iron,x,y,.064,w,h,.146);
 piece(windows[seed%7],x,y,.14,w-.119,h-.138,.024,'pane');
 if(!detail)return;
 piece(0xb4b2a5,x,y-h*.5,.156,w+.114,.091,.317);
 piece(steel,x,y+h*.231,.169,w,.041,.061);
 const n=max(2,ceil(w/1.227));
 for(let j=1;j<n;j++)piece(steel,x+(j/n-.5)*w,y,.175,.049,h,.078);
 if(seed%4===1){
  for(let j=0;j<6;j++)pane(d,0xa09a8a,x-.284*w,y+h*(.149-.054*j),.16,w*.324,.032);
 }else if(seed%6===2){
  // Warm light through the transom follows the district's dusk control.
  piece(0xc58d53,x-.184*w,y+h*.341,.168,w*.445,.073,.021,'light');
 }
 if(grill){
  const count=ceil(w/.234);
  for(let j=0;j<=count;j++)piece(0x525956,x+w*(j/count-.5),y,.267,.029,h+.049,.034);
  for(const b of [-.437,.042,.459])piece(0x555c56,x,y+b*h,.291,w,.036,.048);
 }
}
function shade(d,x,y,w,depth,tone){
 const {piece,rod}=d;
 piece(tone,x,y-.135,depth*.472,w,.094,depth,'box',.242);
 piece(tone,x,y-.287,depth*.958,w,.181,.081);
 for(const k of [-1,1]){
  const a=x+k*(w*.5-.126);
  rod(iron,new V(a,y-.711,.041),new V(a,y-.259,depth*.881),.048,'rib');
 }
}

function shop(d,w,id,reach){
 const {piece,plaque}=d;
 const sym=id===746954231,salon=id===660415099;
 const base=sym?0xc62e26:salon?0x211e23:0x404544;
 const width=sym?w-.176:salon?min(w,9.39):w-.137;
 piece(0x202221,0,1.45,.114,width,2.95,.256);
 const n=max(2,round(width/1.584));
 for(let i=0;i<n;i++){
  const x=width*((i+.5)/n-.5);
  if(salon||i%3===1)piece(0x283638,x,1.454,.253,width/n-.057,2.672,.053,'pane');
  else{
   piece(0x746c5e,x,.58,.257,width/n-.116,.981,.184);
   for(let j=0;j<4;j++)piece(j===1?0xb08555:0x837c68,x,1.155+j*.334,.267,width/n-.204,.084,.166);
  }
  piece(steel,x-width/(2*n),1.464,.293,.062,2.812,.092);
  if(i%2===0)piece(0xe6d4a5,x,2.695,.319,width/n-.362,.063,.081,'light');
 }
 piece(base,0,3.078,reach*.5,width,.803,reach);
 if(sym){
  plaque(0,3.112,reach+.071,min(5.211,width-.09),.769,'機 車 維 修','#b5181b','#fff9ef');
  const x=width*.393;
  piece(iron,x,3.932,reach*.62,.108,.091,1.12);
  piece(0xe9e5da,x,3.603,reach+.188,1.266,.121,1.266,'round',PI/2);
  piece(0xcb322a,x,3.603,reach+.262,1.138,.071,1.138,'round',PI/2);
  plaque(x,3.603,reach+.37,.944,.391,'機車','#b5181b','#fff9ef');
 }else if(salon)plaque(0,3.097,reach+.075,width-.179,.829,'羽林　時尚沙龍','#242225','#e3dcd3');
 else{
  shade(d,0,2.831,width,reach,0x854136);
  if(w>4.4){
   plaque(-w*.201,3.126,reach+.097,w*.47,.651,'修理','#28514e','#eadcbb');
   plaque(w*.24,3.119,reach+.104,w*.354,.592,'工具','#82352d','#f5eee0');
  }
 }
}
function rail(d,x,y,w,z,wood=false){
 const {piece}=d,n=ceil(w/(wood?.211:.268)),tone=wood?0x543f32:0x424846;
 for(let i=0;i<=n;i++)piece(tone,x+(i/n-.5)*w,y+.53,z,.046,.971,.051);
 for(const h of [.171,1.083])piece(tone,x,y+h,z,w+.052,.074,.081);
}
function tank(d,x,y,z){
 const {piece}=d;
 for(const k of [-1,1])piece(iron,x+k*.477,y+.316,z,.112,.628,.766);
 piece(0xb3b4ad,x,y+1.381,z,1.407,1.581,1.407,'round');
 for(let j=0;j<5;j++)piece(steel,x,y+.646+j*.36,z,1.481,.091,1.481,'round');
 piece(0xa5a8a5,x,y+2.231,z,.544,.104,.544,'round');
}
function entrance(d,w,H,id,reach){
 const {piece,rod}=d;
 const cols=max(2,round(w/3.272)),span=w/cols;
 for(let i=0;i<cols;i++){
  const x=(i+.5)*span-w/2;
  glazing(d,x,H-1.814,span-.321,2.367,i+1,true,true);
 }
 for(let j=0;j<=cols;j++)piece(0x514335,j*span-w/2,H-1.981,reach,.228,3.737,.224);
 piece(0x817865,0,H-3.626,reach*.452,w+.089,.181,reach*1.344);
 piece(0x565450,0,H-.193,reach*.374,w+.233,.356,reach*1.785);
 piece(0x372f2b,0,H-.385,reach*1.212,w+.206,.119,.203);
 for(let j=0;j<cols;j++){
  const x=span*(j+.5)-w/2;
  if(j!==1)rail(d,x,H-3.535,span-.028,reach,true);
  rod(0x514335,new V(x-span*.5,H-1.409,reach),new V(x-span*.5+.799,H-.286,reach),.119,'box');
  piece(0xd9ca9f,x,H-.384,reach*.576,1.08,.051,.119,'light');
 }
 if(id===visitor)d.plaque(0,H-.582,reach*1.309,min(w*.79,6.223),.832,'冷水坑遊客服務站','#503d2c','#f4eace','LENGSHUIKENG');
 else d.plaque(0,H-.582,reach*1.309,5.383,.799,'菁山自然中心','#324c45','#f4eace');
}
function elevation(d,item,e,H,main,free,metal){
 const [id,s,k,use,n]=item,{piece}=d,{w}=e;
 const close=abs(k)<24,formal=campus.has(id)||id===195837510;
 const h=H/n,shopfront=main&&(id===746954231||id===660415099||id===674459011);
 if(main&&(id===visitor||id===nature)){
  entrance(d,w,H,id,free?1.637:.597);return;
 }
 const count=max(1,round(w/(formal?3.03:3.774))),span=w/count;
 if(metal&&close){
  const cols=ceil(w/.205);
  for(let i=0;i<cols;i++)piece(0x676861,(i/cols-.5)*w,H/2,.041,.042,H,.061);
 }
 for(let l=0;l<n;l++){
  const y=l*h;
  if(!l&&shopfront){
   shop(d,w,id,free?.98:.593);continue;
  }
  if(!metal)piece(formal?ivory:light,0,y+h-.131,.114,w,.195,.288);
  for(let j=0;j<count;j++){
   const x=(j+.5)*span-w*.5,seed=id%259+l*41+j;
   if(l===0&&j===Math.floor(count*.5)&&main&&!formal){
    if(metal){
     piece(0x323536,x,1.376,.115,span-.237,2.832,.247);
     for(let a=0;a<20;a++)piece(a%3===1?0x787a74:0x888781,x,.123+.133*a,.269,span-.355,.115,.079);
    }else glazing(d,x,1.456,span*.678,2.801,seed,true);
    if(free)shade(d,x,3.006,span-.098,1.118,roofing[seed%6]);
    continue;
   }
   const ribbon=formal||id===660652478||id===660652470;
   glazing(d,x,y+1.861,span*(ribbon?.899:.687),ribbon?1.763:1.656,seed,close,close&&!ribbon&&seed%4===0);
   if(ribbon)piece(0xb1a899,x-span/2,y+h*.5,.144,.147,h,.381);
   if(id===660652456&&l>0){
    for(let m=0;m<12;m++){
     const v=t=>new V(x+cos(t*PI/12)*span*.346,y+2.636+sin(t*PI/12)*.479,.236);
     d.rod(0xc39577,v(m),v(m+1),.141,'box');
    }
   }
   if(!close||!l)continue;
   if(seed%4===0)splitUnit(d,x+.221,y+.515);
   else if(main&&free&&!ribbon&&seed%3===0){
    piece(0x858275,x,y+.143,.446,span-.033,.203,.968);
    rail(d,x,y+.21,span-.07,.874);
   }
  }
 }
 if(close){
  piece(0x61655b,w/2-.174,H/2,.151,.092,H,.092,'round');
  for(let j=0;j<n;j++)piece(iron,w/2-.174,j*h+.285,.151,.136,.112,.136,'round');
 }
 if(!main)return;
 if(id===660652470||id===660652478||id===660652456){
  tank(d,-w*.204,H,-2.38);rail(d,0,H,w,.071);
  if(id===660652470)shade(d,0,H-.288,w,1.137,0x8a9190);
 }
}


// The visitor centre sits on two grades. Its upper gallery faces the road,
// while the lower stone level opens on to the parking approach.
function lodgeRoof(d,q,y,i){
 const {piece,rod}=d,{p,yaw,w}=edge(q,i,y);
 d.face(p,yaw);
 const depth=max(...q.map(([x,z])=>-(x-p.x)*sin(yaw)-(z-p.z)*cos(yaw)));
 const a=w/2+1.149,b=depth/2+1.149,h=2.727,r=b-.782*a;
 const point=(u,v,t)=>new V(u,t,-depth/2+v);
 for(const k of [-1,1]){
  const left=point(-a,k*b,0),right=point(a,k*b,0),tip=point(0,k*r,h);
  const far=point(k*a,-b,0),near=point(k*a,b,0);
  d.tile(left,right,tip,tip,0x485052);
  d.tile(far,near,point(0,r,h),point(0,-r,h),0x3f4748);
  for(const edge of [left,right])rod(0x585e5a,edge,tip,.231);
  for(let j=-31;j<=31;j++){
   const t=j/31;
   rod(0x586261,point(t*a,k*b,0),tip,.073,'rib');
  }
  for(let j=-46;j<=46;j++){
   const t=j/46;
   rod(0x5b6260,point(k*a,t*b,0),point(0,t*r,h),.076,'rib');
  }
  piece(0x373c3c,0,-.133,-depth/2+k*b,2*a+.162,.364,.243);
  piece(0x3c4140,k*a,-.133,-depth/2,.233,.347,2*b+.153);
  piece(0x695547,0,-.286,-depth/2+k*b,2*a+.105,.116,.273);
 }
 piece(0x453d33,0,-.138,-depth/2,2*a,.141,2*b);
 piece(0x575e60,0,h,-depth/2,.243,.218,2*r+.131);
}
function gallery(d,w,H){
 const {piece}=d;
 const n=max(3,round(w/3.571)),bay=w/n;
 piece(0x857d6f,0,H/2,.641,w,.218,1.513);
 for(let j=0;j<n;j++){
  const x=(j+.5)*bay-w/2;
  glazing(d,x,H/2+1.836,bay-.671,2.062,3+j,true,true);
  glazing(d,x,1.648,bay-.542,1.852,7+j,true);
  rail(d,x,H/2+.107,bay-.063,1.229,true);
  piece(0x5a483c,x-bay/2,H*.75,1.218,.218,H*.5,.216);
  piece(0xc29663,x,H-.273,.793,.78,.043,.213,'light');
 }
}

// A recessed lower entrance faces the service path. The upper entrance
// bridges that path and steps down to the bank instead of ending in mid-air.
function lodgeAccess(d,g,e,H){
 const {piece,rod}=d,{p,yaw,w}=e;
 const x=-w/8,top=H-3.537,run=.364,steps=14,span=2.194;
 const base=3.291,end=base+run*steps;
 const ground=(u,z)=>g.height(p.x+cos(yaw)*u+sin(yaw)*z,p.z-sin(yaw)*u+cos(yaw)*z)-p.y;
 const low=ground(x,end)+.147,rise=(top-low)/steps;
 piece(0x5c5447,x,top-.156,base/2,span+.233,.312,base+.013);
 for(let i=0;i<steps;i++){
  const z=base+(i+.5)*run,h=top-i*rise,foot=ground(x,z)-.612;
  piece(0x706e62,x,(h+foot)/2,z,span,h-foot,run+.015,'masonry');
  piece(0xa4a195,x,h+.021,z,span+.077,.054,run+.049);
  piece(0xd6c4a0,x,h+.049,z+.14,span,.012,.047);
 }
 for(const k of [-1,1]){
  const X=x+k*span*.476;
  for(let i=-4;i<=steps;i++){
   const z=i<0?base+i*.694:base+i*run;
   const h=top-max(0,i)*rise;
   piece(0x523928,X,h+.536,z,i%3===0?.112:.058,1.137,.084);
  }
  for(const v of [.349,1.091]){
   rod(0x493423,new V(X,top+v,.415),new V(X,top+v,base),.092,'box');
   rod(0x493423,new V(X,top+v,base),new V(X,low+v,end),.097,'box');
  }
  piece(0x645142,X,1.698,base-.431,.188,3.976,.187);
  piece(0x8b8b7f,X,.263,base-.431,.342,.826,.361,'masonry');
 }
 for(const u of [-w*.348,w*.192,w*.369])glazing(d,u,1.946,1.786,1.382,3,true,true);
 glazing(d,x,1.488,1.976,2.841,5,true);
 piece(0x735442,x,top+1.506,.273,2.139,2.906,.174);
 for(const k of [-1,1]){
  piece(0x273735,x+k*.489,top+1.793,.384,.844,1.964,.103,'pane');
  piece(0xb4aca1,x+k*.168,top+1.399,.497,.043,.52,.067);
 }
 // A path from the bottom landing to the side of the parking approach.
 d.face(new V(),0);
 const vec=(u,z,h=null)=>{
  const a=p.x+cos(yaw)*u+sin(yaw)*z,b=p.z-sin(yaw)*u+cos(yaw)*z;
  return new V(a,h===null?g.height(a,b)+.104:p.y+h,b);
 };
 let A=vec(x-1.087,end,low+.046),B=vec(x+1.087,end,low+.046);
 for(let j=1;j<=12;j++){
  const z=end+.618*j;
  const C=vec(x+1.087,z),D=vec(x-1.087,z);
  d.tile(A,B,C,D,j%3?0x989585:0x888576);
  for(const [u,v] of [[A,D],[B,C]])d.tile(u,v,v.clone().add(new V(0,-.54,0)),u.clone().add(new V(0,-.54,0)),0x61594e);
  A=D;B=C;
 }
 d.face(p,yaw);
}
function building(d,at,g,item){
 const [id,s,k,use,n,front,q]=item,seed=id%12991,range=abs(k);
 const f=edge(q,front,0),ground=g.height(f.p.x,f.p.z),road=at(s);
 const close=range<36||id===visitor||id===nature;
 const metal=eaves.has(id)||s>10200&&s<11650&&n===1&&seed%4!==0;
 const dark=id===visitor||id===674459009||id===nature;
 const brick=id===195837510||id===660415099||id===660652456||seed%6===0&&!metal&&!dark;
 const H=n*(dark?3.713:campus.has(id)?3.62:3.452);
 const y=id===visitor?road.p.y-3.731:range<13?max(ground+.08,road.p.y-.122):ground+.086;
 if(glasshouses.has(id))return nursery(d,q,y,front);
 const bottom=min(y-1.33,...q.map(a=>g.height(...a)-1.261));
 const tone=id===674459011?0x434741:id===660652457?0x8e4333:dark?0x545651:brick?0x9d5844:
  id===746954231?0xd5c8a9:metal?0x8b8e89:render[seed%7];
 const grade=dark?.42:metal?.186:s>=10200&&n===1?.369:0;
 const tint=dark?0x485153:metal?roofing[seed%6]:grade?0x984a37:0x838278;
 if(id===visitor)lodgeRoof(d,q,y+H,front);
 else roof(d,q,y+H,tint,grade,close);
 for(let i=0;i<q.length;i++){
  const e=edge(q,i,y),{w,p,yaw}=e,main=i===front;
  if(w<.01)continue;
  d.face(p,yaw);d.wall(0,0,w);
  if(close){
   d.piece(tone,0,H/2,-.085,w+.034,H,.17,dark?'masonry':metal?'box':'ceramic');
   d.piece(0x6b6b64,0,(bottom-y)/2,-.098,w+.026,y-bottom+.018,.197,'masonry');
   d.piece(grade?tint:0x7e827b,0,H-.024,0,w+.198,.196,.307);
  }else pane(d,tone,0,(H+bottom-y)/2,0,w+.013,H+y-bottom);
  if(w<1.911)continue;
  const view=(road.p.x-p.x)*sin(yaw)+(road.p.z-p.z)*cos(yaw);
  if(!close||!main&&view<-max(19,w)){
   if(!main&&view<-range*.55)continue;
   const m=max(1,round(w/3.481));
   for(let l=0;l<n;l++)for(let j=0;j<m;j++)
    pane(d,windows[(j+l+seed)%7],w*((j+.5)/m-.5),(l+.556)*H/n,.058,w/m*.651,1.716);
   continue;
  }
  const free=range>5.57&&branchClear(p,yaw,w,.102,1.177,.125,true);
  if(id===visitor&&!main&&w>10)gallery(d,w,H);
  else elevation(d,item,e,H,main,free,metal);
  if(id===visitor&&main)lodgeAccess(d,g,e,H);
  if(main&&free&&range<18){
   d.piece(0x969287,0,-.612,.569,w,1.327,1.271,'slab');
  }
 }
}

function placement(d,at,g,s,k,offset,w,back,front=.41){
 const site=at(s),p=site.side(offset*k),yaw=site.yaw-k*PI/2;
 if(!branchClear(p,yaw,w,back,front,.135,true))return false;
 p.y=g.height(p.x,p.z)+.088;
 d.face(p,yaw);
 return true;
}
function fallsAbutment(d,g){
 // These are the downhill edges of the mapped 1.47 m steps and 1.65 m
 // footpath. Close the cross-slope under the stair treads to the terrain.
 d.face(new V(),0);
 const flights=[
  [[-1796.98,917.965],[-1801.306,924.655],.669],
  [[-1801.306,924.655],[-1803.887,923.492],.669],
  [[-1805.41,927.491],[-1803.887,923.492],.781],
  [[-1804.089,933.107],[-1794.055,918.508],.79]
 ];
 for(const [[x,z],[X,Z],w] of flights){
  const L=hypot(X-x,Z-z),n=ceil(L/.76);
  const du=(Z-z)/L,dv=(x-X)/L;
  const u=(j,k)=>{
   const a=x+(X-x)*j/n,b=z+(Z-z)*j/n;
   return new V(a+k*du*w,g.height(a,b)-.058,b+k*dv*w);
  };
  const down=p=>new V(p.x,min(p.y-1.21,g.height(p.x,p.z)-.455),p.z);
  for(let i=0;i<n;i++){
   const A=u(i,-1),B=u(i,1),C=u(i+1,1),D=u(i+1,-1);
   d.tile(A,B,C,D,0x867c6c);
   for(const [a,b] of [[A,D],[B,C]])d.tile(a,b,down(b),down(a),i%3?0x756e61:0x736d5c);
   if(i===0)d.tile(A,B,down(B),down(A),0x726954);
   if(i===n-1)d.tile(C,D,down(D),down(C),0x726954);
  }
 }
}
function wayfinding(d,at,g,a){
 const {piece,rod,plaque}=d;
 if(a===9640){
  const t=at(10070.86),p=t.side(t.edge+1.764);
  d.face(p,t.yaw-.054);
  piece(0x6c7472,0,1.893,0,.128,4.014,.128,'round');
  piece(0x565953,0,.439,0,.247,.712,.247,'round');
  for(const y of [2.979,3.419])piece(steel,.566,y,.011,4.471,.084,.119);
  plaque(.564,3.178,.176,4.759,1.139,'← 擎天崗 • 冷水坑','#633422','#fcf6e3','Chingtiangang  •  LengShuiKeng');
  const u=at(10069.367);
  d.face(u.side(u.edge+1.847),u.yaw-.173);
  const ring=(i,r,h)=>{
   const t=i*PI/4;
   return new V(r*cos(t)*(.926+.123*cos(3*t)),h+.058*sin(t*3),r*sin(t)*.685);
  };
  const c=new V(0,1.148,-.029);
  for(let i=0;i<8;i++){
   const A=ring(i,1.036,.081),B=ring(i+1,1.036,.081);
   const C=ring(i+1,.808,.796),D=ring(i,.808,.796);
   d.tile(A,B,C,D,i%3?0x7e5342:0x825946);
   d.tile(C,D,c,c,0x9b7058);
  }
  d.wall(0,0,1.8);
  for(let j=0;j<3;j++)piece(0x6b5d42,.42*j-.428,.162,.251,.392,.266,.483,'orb');
 }
 if(a===10792){
  fallsAbutment(d,g);
  // Keep the direction sign above the existing timber map and set the
  // supports back from the diagonal footway at its crossing with the verge.
  const t=at(11332.18),p=t.side(t.edge+1.346);
  p.y=g.height(p.x,p.z)+.043;
  d.face(p,t.yaw-.324);
  for(const x of [-.827,.827]){
   piece(0x6b7477,x,1.821,0,.093,4.251,.093,'round');
   piece(0x888779,x,.111,0,.239,.371,.237);
   rod(iron,new V(x,2.762,0),new V(x,3.427,.126),.057);
  }
  piece(0xe5ded3,0,3.569,.082,2.679,.926,.095);
  plaque(0,3.569,.205,2.614,.851,'絹絲瀑布步道 →','#11597b','#f5f3ea','JUANSI WATERFALL TRAIL');
 }
}

function village(d,at,g,a){
 const {piece,rod}=d;
 if(a===8900){
  for(const s of [8928,8933,8938,8943]){
   if(!placement(d,at,g,s,1,8.75,4.96,5.24))continue;
   d.wall(0,0,4.936);
   piece(0x655e53,0,.644,-2.42,4.958,5.041,4.848);
   piece(0x777970,0,1.331,.046,4.38,2.742,.138);
   for(let j=0;j<21;j++)piece(0x555755,0,.124+j*.12,.131,4.377,.019,.039);
   piece(0x873e2e,0,3.292,-2.087,5.021,.143,6.033,'box',.143);
   for(let x=-2.22;x<=2.23;x+=.313)piece(0x994633,x,3.373,-2.087,.058,.051,6.027,'box',.143);
   shade(d,0,3.081,4.956,.774,0x844330);
  }
 }
 if(a===9142)for(let s=9169;s<9215;s+=2.251){
  if(!placement(d,at,g,s,-1,6.47,2.268,.441))continue;
  piece(0x515652,0,.176,0,2.308,2.853,.388,'ceramic');
  for(let i=-2;i<=2;i++)piece(0x272d2c,i*.421,1.037,.191,.079,.821,.044);
  piece(0x8e8f85,0,1.636,0,2.326,.137,.547);
 }
 if(a!==9640)return;
 if(placement(d,at,g,10071,1,7.74,4.417,3.542)){
  piece(0xcdbc9e,0,.571,-1.712,4.392,4.625,3.411,'ceramic');
  piece(0x397f75,0,1.303,.113,3.743,2.577,.152);
  glazing(d,-.627,1.566,1.866,1.096,3,true);
  piece(0x92614c,.984,1.14,.24,.931,2.224,.094);
  for(const k of [-1,1])piece(0xb6532b,0,3.189,-1.72+k*.973,4.794,.146,2.175,'box',.318*k);
  piece(0x833c27,0,3.563,-1.721,4.932,.131,.16);
 }
 for(const k of [-1,1])for(let s=10236;s<10291;s+=2.044){
  if(!placement(d,at,g,s,k,5.107,2.092,.352))continue;
  const white=k>0&&s>10263;
  piece(white?0xe0ddce:0x323431,0,.312,0,2.11,3.467,.263,white?'ceramic':'box');
  piece(white?light:0x63665e,0,2.115,0,2.135,.117,.362);
  if(!white)for(let j=-4;j<=4;j++)piece(0x464a47,.213*j,1.021,.142,.024,2.017,.036);
 }
 if(placement(d,at,g,10269,1,5.499,.981,.713)){
  piece(0x737368,0,1.225,0,.882,4.218,.924,'masonry');
  piece(light,0,3.377,0,1.065,.201,1.113);
 }
}
function parking(d,at,g){
 const {piece,rod,plaque}=d;
 // Four transverse parking aisles derived from the approach and exit ways.
 // The clearance test rejects stalls beside a footway, bend or crossing.
 const cars=[0x42474a,0x9a9890,0x333531,0x7f4036,0xdbdbd3,0x485966];
 for(const [x,z,X,Z] of [[-1619.121,-638.263,-1589.705,-647.601],[-1593.9,-673.345,-1633.753,-660.274],
  [-1601.967,-696.463,-1641.438,-683.591],[-1615.995,-716.413,-1650.998,-704.738]]){
  const L=hypot(X-x,Z-z),ux=(X-x)/L,uz=(Z-z)/L;
  for(const side of [-1,1])for(let j=0;j<Math.floor(L/2.712);j++){
   const t=2.712*j+1.702,off=5.419*side;
   const p=new V(x+ux*t-uz*off,0,z+uz*t+ux*off),yaw=Math.atan2(-uz,ux);
   if(!branchClear(p,yaw,2.402,2.294,2.291,.046,true))continue;
   p.y=g.height(p.x,p.z)+.177;
   d.face(p,yaw);
   piece(0x65655e,0,-.541,0,2.743,1.088,6.248,'slab');
   piece(0xdbd9c6,-1.284,.026,0,.102,.036,5.21);
   piece(0xd3cfb9,0,.026,side*2.409,2.611,.043,.121);
   if((j+round(-x))%5!==0)parked(d,p,yaw+(side<0?PI:0),cars[(j+round(-x))%6]);
  }
 }
 if(placement(d,at,g,13811,1,6.359,4.768,.396)){
  for(const x of [-1.798,1.798])piece(0x493825,x,.916,0,.164,3.213,.188);
  plaque(0,1.894,.131,4.436,1.287,'冷水坑　遊客服務站','#593a24','#faf2cf','LENGSHUIKENG VISITOR CENTER');
 }
 for(const [s,width] of [[13816,7.361],[13829,8.163],[13895,9.289]]){
  if(!placement(d,at,g,s,1,width,1.303,1.15))continue;
  // The primary entrance and exit already have ticket islands in zhuzihu.
  // Only the second entrance lane needs an additional machine.
  if(s===13829){
  piece(0x99978f,0,-.326,0,1.251,.904,2.09);
  piece(0xf0e8db,0,.818,0,.527,1.421,.54);
  piece(0x363637,0,1.139,.289,.387,.453,.063);
  piece(0x759d96,0,1.209,.33,.266,.131,.046,'light');
  piece(0xc69e23,0,.64,.297,.347,.133,.061);
  for(let j=0;j<8;j++){
   const bar=i=>new V(.159+i*.143,1.392+i*.364,.033);
   rod(j%2?0xc63923:0xf4ebdc,bar(j),bar(j+1),.093,'box');
  }
  }
  for(const z of [-.698,.704]){
   piece(iron,.456,.182,z,.313,.061,.32);
   piece(0xe8a933,.456,.543,z,.282,.709,.282,'sprig');
   piece(ivory,.456,.566,z,.181,.084,.181,'round');
  }
 }
 if(placement(d,at,g,13832,1,7.52,4.804,.411)){
  for(const x of [-1.827,-.662,.611,1.857])piece(iron,x,1.161,0,.091,3.74,.091);
  plaque(-1.827,2.533,.103,1.022,1.168,'P','#10578a','#efefdc');
  for(const x of [-.662,.611]){
   piece(0xdcaf35,x,1.878,.079,1.096,1.652,.082);
   for(let i=0;i<8;i++)piece(0x624d31,x,1.258+i*.132,.133,.753,.028,.025);
  }
  plaque(-.662,2.482,.147,1.046,.293,'停車收費','#e1b536','#503e2a');
  plaque(.611,2.482,.147,1.046,.293,'小型車','#e1b536','#503e2a');
  piece(0xe7b531,1.857,2.148,.109,1.142,.097,1.142,'round',PI/2);
  piece(0x20231f,1.857,2.148,.183,1.023,.063,1.023,'round',PI/2);
  plaque(1.857,2.148,.238,.857,.353,'CAR','#22231e','#f4cb55');
 }
 for(let s=13834;s<13885;s+=1.916){
  if(!placement(d,at,g,s,1,5.037,.753,.571))continue;
  piece(0x818076,0,.207,0,.684,.648,.509,'masonry');
  if(s<13869)piece(0x405339,0,.622,-1.541,2.054,.748,1.322,'orb');
 }
}

export function jingshanBuildings(district,at,g){
 const bands=[[8900,9142,'菁山路 · 校舍與街屋'],[9142,9640,'菁山路 · 林間公寓'],
  [9640,10370,'菁山路101巷 · 分岔口'],[10370,10792,'菁山里 · 聚落與工寮'],
  [10792,11572,'菁山里 · 田園與絹絲瀑布'],[11572,12500,'菁山自然中心'],
  [12500,13400,'新園街 · 溫室'],[13400,13950,'冷水坑 · 遊客服務站']];
 for(const [a,b,name] of bands)district(name,d=>{
  village(d,at,g,a);wayfinding(d,at,g,a);
  if(a===13400)parking(d,at,g);
  for(const item of lots)if(item[1]>=a&&item[1]<b)building(d,at,g,item);
 });
}
