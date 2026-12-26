// Zhonghu military road and the shoulders of Mt. Qixing. All positions are
// world metres. The structural details and materials are reconstructions.
import * as T from '../vendor/three.module.min.js';
import {branchClear,branchDistance} from './branch-space.js';
import {lots} from './zhonghuLots.js';
import {parked} from './urbanSites.js';
export {edge,local,plane,pitched,windowBay,shade,railing,reservoir,doorway};

const V=T.Vector3,{PI,cos,sin,min,max,hypot,abs,ceil,round}=Math;
const ivory=0xd2c8af,steel=0x858b82,iron=0x393c39,oak=0x604633,wood=0x49352b;
const stone=0x635e51,zinc=0x838b89,black=0x282a28;
const panes=[0x2b3d41,0x425352,0x334542,0x3a4d52,0x242f30];
const storeNames=new Map([[660702624,'台寶休閒農村'],[660878847,'華之友'],
 [831770389,'馬槽驛棧土雞野菜'],[767955336,'珠珠小歇'],[767955335,'農產品']]);
// The four adjoining dwellings turn a corner. Keep the full party walls but
// keep doorways and awnings clear of the neighbouring roof and wall faces.
const sharedEdges=new Map([[1024487634,[0]],[1024487635,[0,2,3]],
 [1024487636,[0,1]],[1024487637,[2]],[832872644,[0]],[767955335,[1]]]);
function edge(q,i,y){
 const [x,z]=q[i],[X,Z]=q[(i+1)%q.length];
 return {p:new V((x+X)/2,y,(z+Z)/2),w:hypot(X-x,Z-z),yaw:Math.atan2(Z-z,x-X)};
}
function local(e,x,y,z){
 const {p,yaw}=e;
 return new V(p.x+x*cos(yaw)+z*sin(yaw),p.y+y,p.z-x*sin(yaw)+z*cos(yaw));
}
function plane(d,q,y,c){
 d.face(new V(),0);
 const v=q.map(([x,z])=>new V(x,y,z));
 for(const [a,b,c1] of T.ShapeUtils.triangulateShape(q.map(p=>new T.Vector2(...p)),[]))
  d.tile(v[c1],v[b],v[a],v[a],c);
}
// Folds over the ridge are split before triangulation so even narrow stepped
// wings keep their original exterior boundary. Cap each gable below the tiles.
function pitched(d,q,y,tone,rise,spacing=.296,overhang=.254){
 const side=q.map((_,i)=>edge(q,i,y)).reduce((a,b)=>a.w>=b.w?a:b);
 const {p,yaw}=side;
 const toLocal=([x,z])=>[(x-p.x)*cos(yaw)-(z-p.z)*sin(yaw),(x-p.x)*sin(yaw)+(z-p.z)*cos(yaw)];
 const path=q.map(toLocal),xx=path.map(v=>v[0]),zz=path.map(v=>v[1]);
 const l=min(...zz),h=max(...zz),r=(l+h)/2;
 const top=(x,z)=>new V(x,rise*min(z-l,h-z),z);
 const {tile,rod}=d;
 d.face(p,yaw);
 const cut=(a,b)=>[a[0]+(b[0]-a[0])*(r-a[1])/(b[1]-a[1]),r];
 for(const f of T.ShapeUtils.triangulateShape(path.map(v=>new T.Vector2(...v)),[])){
  for(const k of [-1,1]){
   const poly=[];
   for(let j=0;j<3;j++){
    const a=path[f[j]],b=path[f[(j+1)%3]];
    if((a[1]-r)*k>=0)poly.push(top(...a));
    if((a[1]-r)*(b[1]-r)<0)poly.push(top(...cut(a,b)));
   }
   if(poly.length>=3)tile(poly[0],poly[1],poly[2],poly[3]||poly[2],tone);
  }
 }
 for(let j=0;j<path.length;j++){
  const a=path[j],b=path[(j+1)%path.length],seg=[a,b];
  if((a[1]-r)*(b[1]-r)<0)seg.splice(1,0,cut(a,b));
  const len=hypot(a[0]-b[0],a[1]-b[1]);
  const dx=(b[1]-a[1])*overhang/len,dz=(a[0]-b[0])*overhang/len;
  for(let i=1;i<seg.length;i++){
   const A=top(...seg[i-1]),B=top(...seg[i]);
   tile(A,B,new V(B.x,0,B.z),new V(A.x,0,A.z),tone);
   const C=top(B.x+dx,B.z+dz),D=top(A.x+dx,A.z+dz);
   tile(A,B,C,D,tone);rod(0x524f46,C,D,.141,'box');
  }
 }
 function intersections(axis,t){
  const v=[];
  for(let i=0;i<path.length;i++){
   const a=path[i],b=path[(i+1)%path.length];
   if((a[axis]>t)===(b[axis]>t))continue;
   v.push(a[1-axis]+(b[1-axis]-a[1-axis])*(t-a[axis])/(b[axis]-a[axis]));
  }
  return v.sort((a,b)=>a-b);
 }
 const ridge=intersections(1,r);
 for(let i=1;i<ridge.length;i+=2)rod(tone,top(ridge[i-1],r),top(ridge[i],r),.186);
 for(let x=min(...xx)+.121;x<max(...xx);x+=spacing){
  const z=intersections(0,x);
  for(let j=1;j<z.length;j+=2){
   const mid=max(z[j-1],min(r,z[j]));
   for(const end of [z[j-1],z[j]])if(abs(end-mid)>.016)rod(tone,top(x,mid),top(x,end),spacing>.4?.052:.088,'rib');
  }
 }
}
function windowBay(d,x,y,w,h,n,grille=false,fr=iron){
 const {piece}=d;
 piece(fr,x,y,.063,w,h,.139);
 piece(panes[n%5],x,y,.147,w-.117,h-.118,.049,'pane');
 const count=max(2,ceil(w/1.072));
 for(let i=1;i<count;i++)piece(steel,x+w*(i/count-.5),y,.182,.049,h,.057);
 piece(fr,x,y+.234*h,.177,w,.058,.085);
 piece(0xada593,x,y-h*.5,.151,w+.123,.098,.325);
 if(grille){
  const m=ceil(w/.179);
  for(let j=0;j<=m;j++)piece(0x797d70,x+w*(j/m-.5),y,.26,.028,h+.012,.052);
  for(const b of [-.433,.407])piece(steel,x,y+h*b,.27,w,.043,.057);
 }
 if(n%5===2)piece(0xb28255,x+.182*w,y+.363*h,.174,w*.287,.043,.03,'light');
}
function railing(d,x,y,z,w,material=wood){
 const {piece}=d,n=ceil(w/.237);
 for(let i=0;i<=n;i++)piece(material,x+(i/n-.5)*w,y+.538,z,.048,1.069,.056);
 for(const b of [.162,1.086])piece(material,x,y+b,z,w+.094,.082,.101);
}
function shade(d,x,y,w,D,c){
 const {piece,rod}=d;
 piece(c,x,y-D*.099,D*.484,w,.094,D,'box',.212);
 piece(c,x,y-D*.241,D*.959,w,.171,.087);
 for(let i=0;i<3;i++){
  const X=x+w*(i-1)*.461;
  rod(iron,new V(X,y-.709,.036),new V(X,y-D*.195,D*.9),.054,'box');
 }
}
function reservoir(d,x,y,z){
 const {piece}=d;
 for(const k of [-1,1])piece(iron,x+.401*k,y+.36,z,.085,.774,.823);
 piece(0xb7b4a8,x,y+1.371,z,1.394,1.518,1.394,'round');
 for(let j=0;j<5;j++)piece(steel,x,y+.676+j*.346,z,1.444,.084,1.444,'round');
 piece(0xc8c7bf,x,y+2.167,z,.543,.111,.543,'round');
}
// A roof classification in OSM indicates a covered open structure. Test
// each post separately and allow the footway to pass under the roof.
function openHall(d,g,item){
 const [id,s,k,use,n,front,q]=item;
 const high=abs(k)>26;
 const ground=q.map(([x,z])=>g.height(x,z));
 const y=max(...ground)+.137;
 const H=high?2.721:id===1302639982?2.798:3.094;
 const {piece,rod}=d;
 if(id===409242370){
  const c=q.reduce(([x,z],pt)=>[x+pt[0]/4,z+pt[1]/4],[0,0]);
  const e=edge(q,front,y);
  d.face(new V(c[0],y,c[1]),e.yaw);
  d.roof(0,H,0,6.38,6.32,1.192,0x515752,0x474b48);
  // Recess the stairs into the plinth so the path below stays unobstructed.
  function plinth(x,z,w,b,h=.103){
   piece(0x8b877e,x,(h-1.85)*.5,z,w,h+1.628,b,'masonry');
   piece(0xb5aa99,x,h-.061,z,w+.024,.122,b+.016);
  }
  plinth(.658,0,4.282,5.59);
  plinth(-2.141,-1.96,1.316,1.67);
  plinth(-2.141,1.66,1.316,2.27);
  for(let j=0;j<4;j++)plinth(-2.635+.329*j,-.3,.329,1.65,.103-(3-j)*.164);
  for(const k of [-1,1]){
   const z=k*.872-.3;
   for(const [x,y] of [[-2.708,.491],[-1.412,.981]])
    piece(wood,x,y-.53,z,.078,1.12,.077);
   rod(oak,new V(-2.737,.498,z),new V(-1.375,.99,z),.105);
  }
  railing(d,0,.102,2.25,4.459);
  for(const a of [-1,1])for(const b of [-1,1]){
   const x=a*2.238,z=b*2.25;
   piece(wood,x,H*.5,z,.269,H,.279);
   piece(stone,x,.261,z,.441,.388,.451,'masonry');
   rod(oak,new V(x,H-1,z),new V(x-.851*a,H-.157,z),.118,'box');
   rod(oak,new V(x,H-1,z),new V(x,H-.157,z-.822*b),.118,'box');
  }
  for(const k of [-1,1])piece(wood,2.22*k,H-.202,0,.227,.244,5.983);
  for(const k of [-1,1])piece(oak,0,H-.131,2.25*k,6.033,.209,.275);
  for(const k of [-1,1])piece(stone,k*1.1,.338,-2.121,.259,.558,.514);
  for(let j=0;j<5;j++)piece(oak,0,.636,-2.373+j*.126,2.92,.114,.117);
  return;
 }
 pitched(d,q,y+H,high?0x52594c:0x434e49,high?.398:.288,.238,.135);
 for(let i=0;i<q.length;i++){
  const e=edge(q,i,y),{p,w,yaw}=e;
  if(w<.21)continue;
  d.face(p,yaw);
  piece(wood,0,H-.102,0,w+.137,.253,.187);
  piece(oak,0,H-.213,-.071,w+.082,.126,.219);
  const count=ceil(w/4.162);
  for(let j=0;j<count;j++){
   const x=w*(j/count-.5)+.177,z=-.219;
   const pos=local(e,x,0,z);
   if(branchDistance(pos.x,pos.z,false,true)<.282)continue;
   const base=g.height(pos.x,pos.z)-y;
   d.wall(x,z,.28);
   piece(0x8a8579,x,base+.273,z,.436,.817,.423,'masonry');
   piece(wood,x,(H+base)/2,z,.236,H-base,.232);
   piece(0x76644b,x,H-.406,z,.354,.164,.341);
   for(const k of [-1,1])rod(oak,new V(x,H-.977,z),new V(x+k*.629,H-.167,z),.106,'box');
  }
  if(i===front||w<2.218||!branchClear(p,yaw,w,.919,.21,.178,true))continue;
  const top=H*.079+g.height(p.x,p.z)-y;
  for(const k of [-1,1])piece(0x6c6658,k*w*.323,top-.322,-.429,.218,1.061,.418);
  for(let j=0;j<5;j++)piece(j%2?0x75513d:oak,0,top+.219,-.62+j*.103,w-.586,.089,.094);
  for(const Y of [.526,.743])piece(oak,0,top+Y,-.218,w-.624,.156,.081);
 }
}

// Public bath, restrooms, timber-fronted farm kitchens and tin-clad houses.
function doorway(d,x,w,c){
 const {piece}=d;
 piece(wood,x,1.163,.076,w,2.351,.158);
 piece(black,x,1.115,.153,w-.14,2.23,.086);
 for(const k of [-1,1]){
  const X=x+k*w*.213;
  piece(c,X,1.119,.204,w*.409,2.216,.064);
  piece(0x324742,X,1.458,.249,w*.347,1.202,.036,'pane');
  for(let j=0;j<5;j++)piece(iron,X,.26+j*.104,.246,w*.344,.033,.054);
  piece(0xbab39d,x+k*.106,1.035,.282,.041,.352,.066);
 }
 piece(0x96917e,x,.036,.252,w+.14,.111,.481);
}
function shop(d,w,name,id,free,H){
 const {piece,plaque}=d,deep=free?1.625:.412;
 const signW=min(w-.6,name.length*.779+1.1),red=id===831770389||id===767955336;
 const marquee=id===767955335?0x445848:red?0x813f32:wood;
 piece(marquee,0,3.112,.142,signW+.137,.93,.271);
 plaque(0,3.112,.292,signW,.824,name,red?'#982e24':'#493528','#eee0bd');
 shade(d,0,2.674,w-.251,deep,marquee);
 const span=min(7.81,w-.646),cols=ceil(span/1.96);
 for(let j=0;j<=cols;j++){
  const x=span*(j/cols-.5);
  piece(wood,x,2.418,deep*.937,.091,.314,.143);
  piece(0xe5c799,x,2.365,deep*.913,.081,.099,.078,'light');
 }
 if(!free)return;
 piece(0x94907d,0,-.724,.85,w-.19,1.453,1.76,'slab');
 for(const k of [-1,1]){
  const X=k*(w/2-.418);
  piece(steel,X,1.13,1.419,.101,2.338,.108);
  piece(stone,X,.25,1.419,.272,.513,.284,'masonry');
  d.lantern(k*span*.383,2.113,1.073,.172);
  if(H>5){
   const x=k*.289*w,b=.352*w;
   piece(0xb7b198,x,3.469,.539,b,.185,1.166);
   railing(d,x,3.539,1.073,b,steel);
  }
  if(w>9){
   const x=k*.294*w;
   piece(oak,x,.41,.97,2.339,.758,.761);
   for(let j=0;j<7;j++)piece(wood,x-.999+j*.332,.378,1.362,.292,.713,.063);
   piece(0xaa8958,x,.861,.98,2.573,.122,.924);
   for(let j=0;j<3;j++){
    const xx=x+(j-1)*.744;
    piece(0xb19163,xx,1.049,.953,.659,.209,.713);
    for(let m=-1;m<=1;m++)piece([0x597049,0xad8b3c,0x6c773f][j],xx+m*.181,1.182,.985,.221,.211,.46,'orb');
   }
  }
 }
}
function building(d,at,g,item){
 const [id,s,k,use,n,front,q]=item;
 if(use==='roof')return openHall(d,g,item);
 const bath=id===409242381||id===409242379,wc=use==='toilets',park=s>14420&&s<14470;
 const name=storeNames.get(id),near=abs(k)<40,metal=(!bath&&!park&&!name&&n===1);
 const entrance=id===1024487634?1:front;
 const f=edge(q,entrance,0),Y=g.height(f.p.x,f.p.z);
 const y=bath?749.296:max(Y+.134,abs(k)<10?at(s).p.y-.07:-Infinity);
 const low=min(y-1.6,...q.map(([x,z])=>g.height(x,z)-.977));
 const H=bath?3.392:park?3.257:n*3.365+(name ? .398 : 0);
 const {piece,rod,plaque}=d;
 const tint=bath?0x847861:park?0x847e70:metal?[0x9ba298,0x818b87,0xabaca6,0x95887c][id%4]:[0xae8c76,0xbab5a5,0x978e81,0xc8bfa5,0x997561][id%5];
 const roof=bath?0x434c48:park?0x4e524b:metal?[0x72797b,0x843c2d,0x6a706b,0x867366][id%4]:name?0x734432:0x645c51;
 const flat=n>1&&!name;
 if(flat){
  plane(d,q,y+H,0x8d8a7b);
  d.face(new V(q.reduce((v,a)=>v+a[0],0)/q.length,y+H,q.reduce((v,a)=>v+a[1],0)/q.length),f.yaw);
  reservoir(d,0,0,0);
 }else pitched(d,q,y+H,roof,metal?.169:park||bath?.354:.228,near?.216:.553);
 for(let i=0;i<q.length;i++){
  const e=edge(q,i,y),{p,yaw}=e;
  let w=e.w;
  if(w<.062)continue;
  d.face(p,yaw);d.wall(0,0,w);
  piece(stone,0,(low-y)/2,-.104,w+.009,y-low+.01,.222,'masonry');
  piece(tint,0,H*.5,-.092,w+.011,H,.197,bath||park?'masonry':metal?'box':'ceramic');
  piece(park?wood:stone,0,H-.145,.011,w+.112,.22,.219);
  piece(iron,0,H-.307,.052,w+.066,.062,.177);
  if(flat)piece(tint,0,H+.267,-.147,w+.056,.583,.368,'ceramic');
  if(w<1.6||sharedEdges.get(id)?.includes(i))continue;
  if(id===1024487635&&i===1){
   const open=5.392,center=local(e,(open-w)/2,0,0);
   w=open;p.copy(center);d.face(p,yaw);
  }
  const main=i===entrance,clear=branchClear(p,yaw,w,.233,1.916,.124,true);
  if(bath||park){
   const span=w-.384;
   if(main){
    doorway(d,0,min(1.886,span*.352),wood);
    const msg=bath?(id===409242381?'男 湯':'女 湯'):wc?'公 廁　WC':'停 車 場';
    piece(wood,0,2.782,.096,2.553,.588,.191);
    plaque(0,2.782,.205,2.356,.513,msg,'#4b382a','#f3ead1');
    shade(d,0,2.421,2.973,clear?1.238:.51,0x494e46);
   }
   const slots=ceil(span/2.275);
   for(let j=0;j<slots;j++){
    const x=(j+.5-slots*.5)*span/slots;
    if(main&&abs(x)<2.22)continue;
    windowBay(d,x,2.256,span/slots*.812,.887,j,false,wood);
    if(!wc&&!bath)continue;
    for(let r=0;r<7;r++)piece(oak,x,1.919+.119*r,.224,span/slots*.815,.061,.099,'box',-.385);
   }
   piece(0x57564e,0,.548,-.074,w,.976,.217,'masonry');
   for(const a of [-1,1])piece(wood,a*span*.5,1.66,.081,.169,3.365,.179);
   continue;
  }
  if(metal&&near){
   for(let j=.167;j<w;j+=.259)piece(0x85877d,j-w/2,H*.504,.029,.034,H-.215,.053);
  }
  if(w<2.234)continue;
  const bays=max(1,round(w/(metal?3.96:3.205)));
  for(let level=0;level<n;level++){
   const base=level*3.365;
   if(level>0)piece(0x817966,0,base,.037,w,.162,.234);
   if(main&&!level){
    if(metal&&w>5.4){
     const span=min(w*.61,4.79);
     piece(iron,0,1.32,.074,span,2.713,.178);
     for(let j=0;j<21;j++)piece(j%5===2?0x77786e:0x898c82,0,.085+j*.124,.154,span-.168,.116,.057);
     piece(0x5e5d53,0,2.637,.189,span+.126,.236,.261);
    }else doorway(d,0,min(1.865,w*.623),name?wood:steel);
    if(name)shop(d,w,name,id,clear,H);
    else if(near&&clear)shade(d,0,2.778,min(w-.234,6.65),1.095,roof);
   }
   for(let j=0;j<bays;j++){
    const x=w*((j+.5)/bays-.5);
    if(main&&!level&&abs(x)<(metal?3.71:2.019))continue;
    if(!main&&metal&&j%3===2)continue;
    const width=min(3.47,w/bays*.675);
    const tall=!!(name&&main&&level===0);
    windowBay(d,x,base+(metal?1.988:1.65),width,tall?1.968:metal?1.129:1.536,
              (id+j+level)%5,near&&!metal&&!tall&&(j+id)%3===0);
    if(near&&!metal&&clear&&!tall&&(j+id)%5===2){
     piece(ivory,x,base+.556,.276,.931,.536,.414);
     piece(iron,x-.154,base+.56,.506,.424,.068,.424,'round',PI/2);
     for(let j=-2;j<=2;j++)piece(steel,x-.154,base+.56+j*.072,.55,.406,.025,.034);
    }
   }
  }
  if(w>5){
   piece(zinc,w/2-.184,H*.481,.126,.115,H-.052,.114,'round');
   for(let Y=.353;Y<H;Y+=1.973)piece(iron,w/2-.184,Y,.126,.142,.062,.151,'round');
  }
 }
}

function trail(d,g){
 // Steps land on the mapped footpath between the baths and the road.
 const p=new V(-1720.217,0,-858.912);p.y=g.height(p.x,p.z)+.085;
 d.face(p,PI*.5-.052);
 const {piece,rod}=d;
 for(let j=4;j<15;j++){
  const z=-.168-.346*j,y=j*.034;
  piece(j%2?0x978f7c:0xa8a797,0,y-.157,z,1.69,.355,.351,'masonry');
  for(const k of [-1,1])if(j%4===0||j===14){
   piece(wood,k*.961,y+.217,z,.136,1.586,.137);
   piece(0x926e4f,k*.961,y+1.021,z,.163,.052,.157);
  }
 }
 for(const y of [.374,.92])for(const k of [-1,1])
  rod(oak,new V(k*.961,y+.136,-1.552),new V(k*.961,y+.476,-5.012),.098);
 d.face(new V(),0);
 for(const k of [-1,1]){
  let prev;
  for(let j=0;j<6;j++){
   const x=-1734.601-j*1.211,z=-866.45-j*.041+k*.983;
   const point=new V(x,g.height(x,z)+1.045,z);
   piece(wood,x,point.y-.696,z,.124,1.466,.131);
   piece(0x935e3f,x,point.y+.061,z,.152,.081,.137);
   if(prev)for(const dy of [0,-.451])
    rod(oak,new V(x,point.y+dy,z),new V(prev.x,prev.y+dy,prev.z),.124);
   prev=point;
  }
 }
}
function ticket(d,g,x,z,yaw,k){
 const p=new V(x,g.height(x,z)+.073,z),{piece,rod,plaque}=d;
 d.face(p,yaw);
 const orange=0xea9e27,red=0xbb3924;
 d.wall(0,0,.939,3.507);
 piece(0x928f87,0,-.288,0,1.01,.874,3.71);
 piece(orange,0,.176,0,1.031,.131,3.75);
 for(let i=-3;i<=3;i++)piece(black,0,.172,i*.497,1.047,.151,.251);
 piece(0xbab2a6,0,.247,0,.993,.038,3.708);
 piece(orange,0,.976,-.51,.538,1.461,.492);
 piece(black,0,1.452,-.51,.567,.244,.519);
 piece(0x6e7269,.257*k,1.51,-.319,.371,.371,.179,'round',PI/2);
 const arm=t=>new V(k*(.29+.157*t),1.515+.988*t,-.173);
 for(let i=-2;i<11;i++)rod(i%2?red:ivory,arm(i*.289),arm((i+1)*.289),.121,'box');
 piece(iron,0,1.122,.825,.449,1.668,.511);
 piece(ivory,0,1.526,.827,.498,.832,.572);
 piece(0x314342,k*.259,1.567,.836,.071,.26,.365,'pane');
 piece(orange,k*.254,1.279,.759,.11,.126,.258);
 piece(black,0,1.979,.815,.652,.078,.743);
 for(const a of [-1,1])piece(iron,.257*a,2.184,.527,.049,.443,.055);
 piece(steel,0,1.489,-1.522,.115,3.018,.115,'round');
 piece(ivory,0,2.887,-1.413,.305,.234,.714,'box',.27);
 piece(black,0,2.793,-1.045,.229,.172,.049,'box',.27);
 plaque(0,2.396,.415,1.17,.564,k===1?'入口':'出口',k===1?'#1e593f':'#a02820','#f4f2dc');
}
function carpark(d,g){
 ticket(d,g,-1769.28,-1002.38,PI-.137,1);
 ticket(d,g,-1784.864,-1002.93,PI+.214,-1);
 const {piece,plaque}=d;
 const p=new V(-1786.463,0,-1006.715);
 p.y=g.height(p.x,p.z);
 d.face(p,PI+.221);
 for(const k of [-1,1])piece(iron,k*.816,1.413,0,.12,3.52,.126);
 plaque(0,2.841,.128,2.171,.764,'夢幻湖停車場','#5e3928','#f6eddb');
 plaque(0,1.647,.124,2.016,.811,'停車繳費','#dfb431','#352e27');
 const palette=[0x555759,0xacb0ae,0xd2cdbe,0x754238,0x242935,0xeae4db];
 const e={p:new V(-1822.523,0,-985.514),yaw:-PI/4};
 for(const k of [-1,1])for(let j=0;j<11;j++){
  const pos=local(e,4.605+j*2.61,0,k*4.989);
  if(!branchClear(pos,e.yaw,2.512,2.64,2.64,.082,true))continue;
  pos.y=g.height(pos.x,pos.z)+.098;
  d.face(pos,e.yaw);
  piece(0x575754,0,-.42,0,2.65,.84,5.483);
  piece(ivory,-1.246,.014,0,.091,.026,5.02);
  piece(ivory,0,.018,k*2.411,2.583,.029,.1);
  piece(0x9e9885,0,.096,k*1.939,1.431,.185,.262);
  if((j+k*4)%3!==1)parked(d,pos,e.yaw+(k>0?PI:0),palette[(j+3*k+3)%6]);
 }
}

function summit(d,at,g){
 const {piece,rod,tile,plaque}=d;
 const t=at(15622),p=t.side(-11.7);
 p.y=g.height(p.x,p.z)+.291;
 d.face(p,at(15608).yaw);
 const up=new V(0,1,0),pt=(i,R,Y)=>new V(R*sin(i),Y,R*cos(i));
 const apex=new V(0,4.362,0);
 for(let i=0;i<6;i++){
  const a=(i-.5)*PI/3,b=a+PI/3;
  const A=pt(a,2.572,0),B=pt(b,2.572,0);
  tile(A,B,new V(),new V(),0xaaa598);
  tile(A,B,B.clone().addScaledVector(up,-1.728),A.clone().addScaledVector(up,-1.728),0x757269);
  rod(0xada794,A,B,.18,'box');
  const P=pt(a,2.161,0),Q=pt(b,2.161,0);
  piece(0x696458,P.x,.191,P.z,.482,.462,.472,'masonry');
  piece(0x5c4336,P.x,1.557,P.z,.301,2.749,.301,'round');
  rod(oak,pt(a,2.158,2.722),pt(b,2.158,2.722),.223,'box');
  for(const k of [-1,1])rod(wood,pt(a,2.158,1.981),pt(a+k*PI/7,1.876,2.768),.144,'box');
  if(i>=2&&i<=4){
   for(const j of [.18,.82]){
    const v=P.clone().lerp(Q,j);
    piece(0x8a867d,v.x,.205,v.z,.286,.461,.393);
   }
   for(const r of [1.782,1.935,2.089])rod(oak,pt(a,r,.466),pt(b,r,.466),.143,'box');
   for(const y of [.816,.999])rod(oak,pt(a,2.108,y),pt(b,2.108,y),.133,'box');
  }
  const start=pt(a,3.293,2.93),end=pt(b,3.293,2.93);
  rod(wood,start,end,.219,'box');
  rod(0x61625e,start,apex,.227);
  for(let j=0;j<17;j++){
   const A=start.clone().lerp(end,j/17),B=start.clone().lerp(end,(j+1)/17);
   const C=A.clone().lerp(apex,.416),D=B.clone().lerp(apex,.416);
   C.y-=.186;D.y-=.186;
   tile(A,B,D,C,j%2?0x545855:0x5d605c);tile(C,D,apex,apex,0x545652);
   rod(0x6a6964,A,C,.094);rod(0x62635f,C,apex,.075);
  }
 }
 piece(0x4a4d4a,0,4.496,0,.413,.266,.413,'round');
 piece(0x525451,0,4.768,0,.311,.437,.311,'orb');
 for(let j=0;j<13;j++){
  const s=15617.88+j*1.627,t=at(s),p=t.side(-t.edge-1.241);
  if(branchDistance(p.x,p.z,false,true)<.684)continue;
  p.y=g.height(p.x,p.z);
  d.face(p,t.yaw);
  piece(0x726e64,0,-.076,0,.711,.61,.569,'masonry');
  piece(0x999486,0,.417,0,.562,.689,.489,'masonry');
  piece(0xaba698,0,.776,0,.616,.109,.563);
  piece(0xedad36,0,.589,.252,.153,.075,.027);
 }
 const right=at(15606.08),sign=right.side(right.edge+2.577);
 d.face(sign,at(15596).yaw);
 for(const k of [-1,1])piece(steel,k*1.093,1.845,0,.155,6.032,.155,'round');
 for(const [i,msg,en] of [[0,'馬槽・金山　→','Macao   Jinshan'],[1,'←　小油坑','Xiaoyoukeng'],[2,'←　台北','Taipei']]){
  const y=4.331-i*1.057;
  piece(ivory,0,y,.014,3.758,1.032,.137);
  plaque(0,y,.114,3.668,.973,msg,i===1?'#74422b':'#15563e','#ffffee',en);
 }
 for(let i=0;i<4;i++){
  const v=at(15609.1+i*1.232);
  d.face(v.side(v.edge+.57),v.yaw);
  piece(0x342e23,0,.037,0,.461,.076,.461);
  for(let j=0;j<8;j++)piece(j===5||j===3?0xefe6d3:0xe9b022,0,.122+j*.085,0,.343-.036*j,.101,.343-.036*j,'round');
 }
}
function bus(d,at,g){
 const {piece,plaque}=d,t=at(17114.26);
 d.face(t.side(t.edge+1.052),t.yaw);
 piece(steel,0,1.313,0,.082,3.32,.082,'round');
 plaque(0,2.434,.1,.642,.931,'公車站','#214e83','#f9f4e5');
 piece(ivory,0,1.354,.033,.491,.982,.088);
 for(let j=0;j<7;j++)piece(j%3?0x464b50:0x406899,0,1.742-.133*j,.091,.404,.044,.036);
 // The normal main route already supplies a convex mirror at this junction.
 if(g.controls?.some(t=>t.mirror&&abs(t.s-17116)<3))return;
 const m=at(17117.2);
 d.face(m.side(m.edge+1.124),m.yaw-.563);
 piece(0xb44c26,0,1.236,0,.096,3.433,.096,'round');
 for(let j=0;j<8;j++)piece(j%2?black:0xf2bd2a,0,.152+j*.148,0,.115,.145,.115,'round');
 piece(0xc65027,0,2.793,.095,1.091,.194,1.091,'round',PI/2);
 piece(0x99abb3,0,2.793,.185,.987,.987,.343,'orb',-.138);
 piece(0xf08134,0,3.315,.187,.676,.085,.396);
}
function valleyBalustrade(d,at){
 const {piece,rod,plaque}=d;
 let prev;
 for(let j=0;j<=16;j++){
  const t=at(17774.04+j*2.165),p=t.side(-t.edge-.407);
  d.face(p,t.yaw);
  piece(0xbcb5a7,0,.301,0,.464,.184,.493);
  piece(0xdad6c9,0,.75,0,.326,.933,.334);
  piece(0xbdb8a7,0,1.169,0,.381,.123,.406);
  piece(0xe2dccd,0,1.276,0,.434,.103,.451);
  piece(0x9e9d93,0,.839,.166,.154,.128,.047);
  piece(0xf2b538,0,.84,.195,.116,.073,.017);
  if(prev){
   d.face(new V(),0);
   for(const height of [.542,.977]){
    const a=prev.clone().add(new V(0,height,0)),b=p.clone().add(new V(0,height,0));
    rod(black,a,b,.089);
    rod(iron,a.clone().lerp(b,.069),a.clone().lerp(b,.128),.13);
    rod(iron,b.clone().lerp(a,.071),b.clone().lerp(a,.134),.13);
   }
  }
  prev=p;
 }
 const t=at(17777.23);
 d.face(t.side(-t.edge-1.935),t.yaw+.198);
 for(const k of [-1,1]){
  piece(iron,k*.812,1.131,0,.094,4.324,.101);
  piece(0x64655f,k*.812,-.24,0,.263,1.134,.251);
 }
 piece(0x922722,0,2.351,.033,2.232,1.702,.164);
 plaque(0,2.648,.147,2.154,1.003,'華之友','#a01e1d','#fff3d8');
 plaque(0,1.834,.152,2.152,.585,'←　山莊','#921b1d','#fff4cf');
 for(const x of [-.66,.66]){
  piece(iron,x,3.313,.252,.039,.052,.619);
  piece(iron,x,3.294,.526,.358,.099,.179,'box',.363);
  piece(ivory,x,3.245,.475,.319,.043,.186,'light',.363);
 }
}
function teaSign(d,at){
 const t=at(17968.37),{piece,plaque}=d;
 d.face(t.side(-t.edge-1.244),t.yaw+.139);
 piece(0x716b60,0,-.042,0,1.213,.944,.761,'masonry');
 for(const k of [-1,1])piece(iron,.425*k,1.355,0,.123,2.311,.164);
 piece(0x9a2822,0,2.863,0,1.312,3.965,.261);
 plaque(0,3.263,.151,1.114,2.927,'珠珠小歇','#251f1b','#faf3df','',true);
 plaque(0,1.356,.155,1.114,.733,'茶館','#9b201b','#fff4dc');
 piece(0x952521,0,4.921,.044,1.521,.166,.479);
 piece(iron,0,4.809,.198,1.313,.085,.163);
 piece(0xd6bf80,0,4.754,.224,.815,.034,.089,'light');
}
export function zhonghuBuildings(district,at,g){
 for(const [a,b,name] of [
  [13950,14300,'冷水坑 · 公共浴室與涼亭'],[14300,15400,'中湖 · 夢幻湖停車場'],
  [15400,16800,'中湖 · 竹子湖路六角亭'],[16800,17400,'陽金公路 · 台寶農村'],
  [17400,17700,'陽金公路 · 竹子湖路民居'],[17700,17910,'馬槽 · 山莊與餐廳'],
  [17910,18990,'馬槽 · 山坡農舍']]){
  district(name,d=>{
   for(const item of lots)if(item[1]>=a&&item[1]<b)building(d,at,g,item);
   if(a===13950)trail(d,g);
   if(a===14300)carpark(d,g);
   if(a===15400)summit(d,at,g);
   if(a===16800)bus(d,at,g);
   if(a===17700)valleyBalustrade(d,at);
   if(a===17910)teaSign(d,at);
  });
 }
}
