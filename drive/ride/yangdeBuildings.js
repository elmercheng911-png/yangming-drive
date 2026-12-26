// Yangde Blvd & Gezhih Rd. All coordinates are metres in the same horizontal
// datum as the roadway. Facades are individually assembled, not photo textures.
import * as T from '../vendor/three.module.min.js';
import {branchClear,branchDistance} from './branch-space.js';
import {lots} from './yangdeLots.js';

const V=T.Vector3;
const {min,max,abs,round,ceil,floor,PI,sin,cos,hypot}=Math;
const enamel=0xc6c1b4,iron=0x373c3d,al=0x95978f,offwhite=0xd9d6c6,slate=0x565957;
const glazing=[0x3a474b,0x354a4a,0x1e2d35,0x5e6763,0x253738,0x424847,0x384141];
const concrete=[0xb7aca0,0xaca797,0xaea99f,0xb4ae99,0xb7b3ac,0xc8bcab,0xb9b2a0];
const brick=[0xaa7464,0xb78575,0xa66e53,0xbd8c77,0x955d4c,0x986c61];
const roofMetal=[0x657780,0x677477,0x9b9d93,0x626c60,0x5e7b7d,0x797d7b];
const shophouses=new Set([660415159,660414297,660415126,1324296176,1324296175,
 660415161,660415124,660415118,660414279,660415089,1302021057]);
const villa=new Set([450762673,450762669,450762670,450762671,450762674,329995417,499546341]);
function frame(q,i,y){
 const [x,z]=q[i],[X,Z]=q[(i+1)%q.length],yaw=Math.atan2(Z-z,x-X);
 return {p:new V(.5*(x+X),y,.5*(z+Z)),yaw,w:hypot(X-x,Z-z)};
}
function panel(d,col,x,y,z,w,h){
 const a=x-.5*w,b=a+w,l=y-.5*h,u=l+h;
 d.tile(new V(a,l,z),new V(b,l,z),new V(b,u,z),new V(a,u,z),col);
}
function deck(d,q,y,c){
 d.face(new V(),0);
 const vertices=q.map(([x,z])=>new V(x,y,z));
 const index=T.ShapeUtils.triangulateShape(q.map(x=>new T.Vector2(...x)),[]);
 for(const [i,j,k] of index)d.tile(vertices[k],vertices[j],vertices[i],vertices[i],c);
}
function overhang(d,x,y,w,depth,tone){
 const {piece,rod}=d;
 piece(tone,x,y-.126,.48*depth,w,.083,depth,'box',.217);
 piece(tone,x,y-.28,depth*.941,w,.154,.067);
 for(const k of [-1,1]){
  const a=x+k*(w*.5-.119);
  rod(iron,new V(a,y-.688,.04),new V(a,y-.23,depth*.866),.043,'rib');
 }
}
function condenser(d,x,y){
 const {piece,rod}=d;
 piece(0xc2c1b6,x,y,.385,.863,.557,.452);
 piece(0x464a4a,x-.092,y,.626,.457,.058,.456,'round',PI/2);
 for(let i=-3;i<=3;i++)piece(0x9d9e97,x-.092,y+.056*i,.667,.45,.017,.018);
 piece(0x395267,x+.281,y+.164,.617,.134,.068,.017);
 for(const s of [-1,1])piece(slate,x+s*.317,y-.307,.349,.045,.069,.611);
 rod(0xc8c2a9,new V(x+.44,y-.11,.442),new V(x+.619,y-.275,.058),.046);
}
function railing(d,x,y,w,z,tone=iron,glass=false){
 const {piece}=d;
 piece(tone,x,y+1.035,z,w,.063,.082);
 if(glass)piece(0x588281,x,y+.56,z,w,.877,.041,'glass');
 else piece(tone,x,y+.247,z,w,.043,.046);
 const n=ceil(w/(glass?1.123:.217));
 for(let j=0;j<=n;j++)piece(tone,x+(j/n-.5)*w,y+.532,z,.037,1.015,.044);
}
function balcony(d,x,y,w,z,tone,glass){
 const {piece}=d;
 piece(tone,x,y+.098,z*.48,w,.172,z);
 piece(enamel,x,y+.208,z*.942,w,.085,.119);
 railing(d,x,y+.146,w-.051,z*.929,glass?al:iron,glass);
 for(const k of [-1,1])piece(iron,x+k*(w/2-.03),y+1.17,z*.47,.049,.052,z*.95);
}
function windowBay(d,x,y,w,h,seed,near,trim=iron){
 const {piece}=d,c=glazing[seed%glazing.length];
 piece(trim,x,y,.055,w,h,.124);
 piece(c,x,y,.126,w-.109,h-.127,.041,'pane');
 if(!near)return;
 piece(0xb3b4aa,x,y+.274*h,.174,w,.037,.042);
 piece(0xb9b4a8,x,y-h/2,.175,w+.106,.082,.308);
 const n=max(2,round(w/1.09));
 for(let t=1;t<n;t++)piece(0x898c85,x+w*(t/n-.5),y,.167,.046,h,.056);
 if(seed%7===2){
  for(let t=0;t<6;t++)panel(d,0xa19d8c,x-w*.271,y+(.207-t*.047)*h,.152,w*.34,.025);
 }else if(seed%9===4){
  panel(d,0x888775,x+w*.297,y-.092*h,.163,w*.262,h*.643);
  for(let k=0;k<3;k++)piece(0x746d5f,x+w*(.202+k*.074),y-.092*h,.17,.027,h*.634,.019);
 }
}
function roofTank(d,x,z,H){
 const {piece}=d;
 for(const k of [-1,1])piece(iron,x+.431*k,H+.354,z,.09,.693,.91);
 piece(0xb2b2ac,x,H+1.391,z,1.411,1.549,1.411,'round');
 for(let j=0;j<=4;j++)piece(0x6f7672,x,H+.643+j*.362,z,1.459,.083,1.459,'round');
 piece(0xc6c8bf,x,H+2.193,z,.541,.092,.541,'round');
}
function ridgeRoof(d,x,y,w,depth,rise,tile=false,z=0){
 const {piece,rod}=d,tone=tile?0xa4523d:0x778786;
 const edge=tile?0x743c28:0x4c5d61;
 for(const s of [-1,1]){
  const a=x-w/2,b=x+w/2;
  const point=(u,r)=>new V(u,y+rise*r,z-depth*.5+s*depth*.5*(1-r));
  d.tile(point(a,0),point(a,1),point(b,1),point(b,0),tone);
  const n=ceil(w/(tile?.277:.481));
  for(let j=0;j<=n;j++){
   const u=a+w*j/n;
   rod(tile?0xb45b3f:0x94a19f,point(u,0),point(u,1),tile?.089:.051,'rib');
  }
  const k=x+s*w*.5,C=point(k,1);
  d.tile(new V(k,y,z),new V(k,y,z-depth),C,C,enamel);
  piece(edge,x,y,z-depth*.5+s*depth*.5,w+.073,.114,.154);
 }
 piece(edge,x,y+rise,z-depth*.5,w+.281,.164,.211);
}

// White arcade, twisting shafts, rounded aubergine frames and blue glazed
// tiles, after the museum's own description at linyutang.org.tw/big5/house.asp.
function linResidence(d,w,H){
 const {piece,rod}=d,milk=0xdcdacf,plum=0x533e4f;
 const n=4,bay=w/n;
 for(let j=0;j<n;j++){
  const x=(j+.5)*bay-w/2;
  windowBay(d,x,1.499,bay*.678,2.156,4,true,plum);
  for(let k=-1;k<=1;k++)piece(plum,x+bay*.149*k,1.486,.195,.058,2.131,.089);
  const point=(k,r)=>new V(x+r*cos(k*PI/16),1.895+r*.732*sin(k*PI/16),1.449);
  for(let k=0;k<16;k++){
   const A=point(k,bay*.454),B=point(k+1,bay*.454);
   rod(milk,A,B,.288);
   d.tile(A,B,new V(B.x,H,1.449),new V(A.x,H,1.449),milk);
  }
 }
 for(let j=0;j<=n;j++){
  const x=j*bay-w*.5;
  piece(milk,x,.956,1.447,.288,1.931,.288,'round');
  for(let k=0;k<22;k++)piece(milk,x+.073*cos(k),.183+.076*k,1.447+.073*sin(k),.267,.137,.266,'round');
  piece(0xa19886,x,.184,1.447,.444,.363,.444);
 }
 d.roof(0,H+.143,-3.954,w+.953,11.971,1.638,0x29496e,0x2f567b);
 d.plaque(0,3.137,1.578,3.436,.67,'林語堂故居','#282538','#eddbac');
}
function shrine(d,w,H,id){
 const {piece}=d;
 const deep=min(8.26,w*1.11);
 const red=0x862e24;
 piece(0x69675d,0,-.082,.528,w+.15,.65,1.317);
 piece(0xd8b880,0,H-.459,.118,w,.576,.341);
 const n=w>11?5:3,bay=w/n;
 for(let i=0;i<n;i++){
  const x=bay*(i+.5)-w/2;
  piece(0x392d24,x,1.634,.126,bay-.174,2.664,.213);
  for(let j=-2;j<=2;j++)piece(red,x+.146*j*bay,1.589,.281,.063,2.393,.071);
 }
 for(let i=0;i<=n;i++){
  const x=bay*i-w/2;
  piece(red,x,H*.5,.636,.272,H,.272,'round');
  piece(0x939387,x,.438,.636,.448,.454,.448,'round');
  for(let j=0;j<3;j++)piece([0xbf944e,0x1a564d,red][j],x,H-.538+j*.182,.655,.441+j*.238,.167,.49+j*.146);
 }
 d.roof(0,H+.117,-deep*.44,w+1.561,deep+1.037,min(2.272,w*.321),0xa45836,0x536353);
 for(const x of [-w*.332,w*.332])d.lantern(x,H-.923,1.028,.184);
 const name=id===405593040?'芝山宮':id===556272869?'嶺頭福德宮':'福德正神';
 d.plaque(0,H-.435,.953,min(3.651,w*.583),.61,name,'#452e27','#efd185');
}
function classroom(d,w,H,n,hero,tone){
 const {piece}=d,columns=max(2,round(w/3.584)),bay=w/columns,h=H/n;
 for(let l=0;l<n;l++){
  const y=l*h;
  piece(0xb8b6a9,0,y+h-.188,.164,w,.209,.397);
  piece(0x575b57,0,y+h-.337,.189,w,.073,.308);
  for(let i=0;i<columns;i++){
   const x=(i+.5)*bay-w/2;
   windowBay(d,x,y+1.954,bay*.841,1.94,5+i+l,hero,slate);
   piece(tone,x-bay*.5,y+h/2,.146,.315,h-.349,.383);
   if(hero&&l>0)piece(0xa2a296,x,y+.391,.039,bay-.383,.411,.102);
  }
 }
 if(hero){
  const C=0xebdfc7;
  for(let i=-1;i<=1;i++)piece(C,w*.356*i,H*.5,.346,.147,H,.794);
 }
}
function shutter(d,x,w,h,open){
 const {piece}=d;
 piece(0x282924,x,h*.5,.079,w,h,.178);
 const high=open?h*.282:h-.148;
 piece(0x858681,x,h-high*.5,.172,w-.087,high,.134);
 for(let v=.052;v<high;v+=.099)piece(0x5f635f,x,h-v,.248,w-.118,.018,.03);
 piece(slate,x,h-high,.242,w,.061,.089);
 piece(slate,x,h,.222,w+.091,.173,.324);
 if(open)windowBay(d,x,(h-high)*.5,w-.426,h-high-.041,2,true);
}

// Signs and shades are mounted in each wall's own coordinate frame. In
// particular at the fork, the two storefronts face different carriageways.
const signs={
 seven:['7-ELEVEN','#f4f1df','#177361',0xf4ecce],
 family:['FamilyMart','#ebece2','#18609f',0x169872],
 farm:['士林區農會','#246647','#f1eed8',0x306656],
 snack:['永玉小吃店','#b12621','#fff4d8',0x80b1a1],
 viet:['越廚香','#b93f22','#f8ebd1',0xb34a2d],
 veg:['蔬食','#372921','#e8dab8',0x433228,'VEGETARIAN FOOD'],
 studio:['Studio 94','#2c3732','#e5dba7',0x36433a],
 food:['小吃','#83512e','#f9efd8',0x694332]
};
export function storefront(d,x,w,key,depth=.755){
 const {piece,plaque}=d;
 const [name,bg,fg,tone,caption]=signs[key];
 const chain=key==='seven'||key==='family',cols=max(2,round(w/1.438));
 const z=depth*.91;
 piece(0x292c2a,x,1.487,.11,w,2.976,.245);
 for(let j=0;j<cols;j++){
  const X=x+w*((j+.5)/cols-.5),span=w/cols;
  piece(chain?0x405455:0x383632,X,1.443,.257,span-.076,2.686,.069,'pane');
  piece(0x9a9f95,X-span/2,1.485,.319,.067,2.827,.108);
  if(chain){
   piece(tone,X,1.014,.311,span-.096,.115,.04);
   piece(0xebe0b2,X,2.502,.322,span*.788,.066,.043,'light');
   if(j%2===1){
    piece(j%3===1?0xc38754:0x93b1ae,X,1.642,.319,span*.591,.629,.023);
    piece(enamel,X,1.742,.339,span*.462,.086,.021);
   }
  }else if(j%2===0){
   piece(0x49392f,X,.647,z*.65,span-.07,1.197,z*.71);
   piece(0x947252,X,1.242,z*.646,span,.109,z*.73);
   for(let t=-1;t<=1;t++)piece(0xb3a58c,X+t*.251,1.403,z*.684,.191,.241,.196,'round');
  }
 }
 piece(tone,x,3.196,z*.5,w,1.037,z+.059);
 if(chain){
  const colors=key==='seven'?[0x196d4a,0xc53c24,0xed8c2d]:[0x2575bb,0xfdf5da,0x1c9a68];
  for(let t=0;t<3;t++)piece(colors[t],x,2.81+t*.396,z+.043,w,.286,.127);
 }else{
  piece(tone,x,2.692,z*.649,w,.093,depth*1.307,'box',.217);
  piece(tone,x,2.549,z*1.331,w,.193,.098);
  piece(0xe7d9b9,x,2.591,z*.686,w*.779,.042,.071,'light');
  if(key==='snack')for(const k of [-1,1])piece(0xe4bf52,x+k*w*.448,3.324,z+.056,w*.104,.929,.092);
 }
 plaque(x,3.276,z+.152,min(w*(chain?.704:.802),7.419),.893,name,bg,fg,caption);
}
function shopLevel(d,item,e,free){
 const [id]=item,w=e.w;
 const key=new Map([[660415161,'veg'],[660415124,'farm'],[660415126,'seven'],
  [660415118,'food'],[1324296176,'snack'],[660414279,'family'],[660415089,'seven'],
  [1302021057,'studio']]).get(id);
 if(!key||w<2.93)return;
 const width=min(key==='veg'?15.08:11.59,w-.224),x=key==='veg'?w*.155:0;
 const depth=key==='snack'?1.378:free?1.008:.643;
 storefront(d,x,width,key,depth);
 if(key==='snack'){
  for(const k of [-1,1]){
   d.piece(0x777863,x+k*width*.405,1.204,1.24,.062,2.413,.066,'round');
   d.lantern(x+k*width*.339,2.08,1.271,.149);
   d.piece(0xc48d43,x+k*width*.315,.599,.791,2.174,1.142,.579);
   d.piece(0xb0a995,x+k*width*.315,1.222,.81,2.214,.138,.741);
  }
  for(let j=-7;j<=7;j++)d.piece(0x568f82,x+j*width/15,2.667,.827,.043,.096,1.736,'box',.145);
 }
 if(key==='veg'){
  for(let j=-4;j<=4;j++)d.piece(0x4a362a,x+width*j/9,1.432,.521,.144,2.763,.317);
  d.piece(0x756659,x,.207,.425,width+.212,.524,.937);
  railing(d,x+1.427,.478,width-3.174,.886,iron);
  for(let j=0;j<3;j++)d.piece(0x958e7f,x-width*.5+1.346,.219-j*.073,.367+.168*j,2.39,.447-j*.131,.518);
 }
 if(key==='seven'||key==='family'){
  d.piece(iron,x+width*.429,4.163,.648,.097,.118,1.244);
  d.plaque(x+width*.429,3.633,1.021,1.481,.953,signs[key][0],signs[key][1],signs[key][2],'',false,Math.sign(item[2])*PI*.5);
 }
}
function roundedBay(d,x,H,n,r){
 const {piece}=d;
 for(let i=0;i<n;i++){
  const h=H/n,y=i*h;
  for(let j=-3;j<=3;j++){
   const t=j*.341,a=x+r*sin(t),z=r*(cos(t)-.353);
   piece(0x976954,a,y+.933,z,.374*r,1.891,.215,'ceramic',0,t);
   piece(0x443a37,a,y+2.568,z,.365*r,1.47,.148,'pane',0,t);
   piece(0x8d8b82,a,y+h-.221,z,.391*r,.498,.266,'box',0,t);
   piece(iron,a,y+2.573,z+.088,.056,1.49,.086,'box',0,t);
  }
 }
}
function salmon(d,w,H,n){
 const {piece}=d;
 const h=H/n;
 for(let i=1;i<n;i++){
  const y=i*h;
  piece(0x734f45,0,y+1.74,.029,w-.198,2.652,.23);
  const N=ceil(w/2.652);
  for(let j=0;j<N;j++){
   const x=w*((j+.5)/N-.5);
   windowBay(d,x,y+1.746,w/N-.178,2.178,j+2*i,false);
   piece(0x9b6755,x-w/(2*N),y+h/2,.362,.215,h,.695,'ceramic');
  }
  piece(0xb97e69,0,y+.518,.441,w,1.193,1.023,'ceramic');
  piece(0x66483b,0,y+1.11,.943,w,.078,.138);
  piece(0xc69e8c,0,y+h-.293,.403,w,.665,.912);
 }
 piece(0x302920,0,1.879,.182,w,3.69,.419);
 const count=ceil(w/.248);
 for(let i=0;i<count;i++)piece(0x644636,w*((i+.5)/count-.5),1.829,.419,.097,3.282,.137);
 for(let i=0;i<6;i++)piece(0x765440,0,.381+i*.569,.487,w,.083,.122);
 for(let i=0;i<ceil(w*.54);i++){
  const x=(i/ceil(w*.54)-.49)*w;
  for(let j=0;j<=i%4;j++)piece(0x465736,x+.131*j,3.202-.347*j,.583,.524,.679,.321,'orb');
 }
 overhang(d,0,3.443,w-.233,1.827,0x49433c);
 roundedBay(d,w*.416,H,n,1.514);
}

function domestic(d,item,e,H,main,front,free,tone){
 const [id,s,k,use,n]=item,{w}=e,{piece}=d;
 const close=abs(k)<25,large=villa.has(id),shop=shophouses.has(id)&&main;
 const count=max(1,round(w/(large?4.141:3.264))),span=w/count,h=H/n;
 const seed=id%1024;
 const rail=large||use==='apartments'||use==='residential';
 const detail=s<2502&&front&&close;
 if(detail){
  piece(0x716b62,0,H+.086,.119,w,.072,.154);
  piece(0xd1cbbd,0,H+.235,.134,w+.056,.074,.226);
  piece(0x797972,0,.238,.024,w,.368,.065);
  piece(0x9a988b,0,.439,.048,w,.051,.091);
  for(const k of [-1,1]){
   const X=k*(w*.5-.082);
   piece(0x979589,X,H*.5,.049,.139,H,.113);
   piece(0x54584f,X+k*.026,H*.5,.113,.029,H,.019);
  }
 }
 const entry=floor(count*.5);
 piece(enamel,0,H+.152,0,w+.078,.124,.281);
 for(let l=0;l<n;l++){
  if(shop&&!l)continue;
  const y=l*h;
  piece(l%2?0xaba794:0xb7b5ad,0,y+h-.149,.092,w,.148,.227);
  for(let i=0;i<count;i++){
   const x=(i+.5)*span-w/2,f=seed+i*43+l*7;
   if(l===0&&i===entry&&main&&front){
    if(large||use==='apartments'||s>8500){
     windowBay(d,x,1.48,span*.753,2.814,3,true);
     if(free)overhang(d,x,3.117,span+.206,.988,large?0x55483d:0x41615c);
     piece(enamel,x+.127,1.256,.27,.044,.491,.073);
    }else {
     const open=seed%3===1,b=span-.411;
     shutter(d,x,b,2.958,open);
     if(detail){
      for(const k of [-1,1]){
       piece(0x5f6363,x+k*(b/2-.039),1.475,.233,.093,2.952,.124,'steel');
       piece(0xb1b3aa,x+k*(b/2-.035),1.475,.294,.027,2.947,.021,'steel');
      }
      piece(0x73756b,x,2.982,.282,b+.111,.178,.279,'steel');
      if(!open)for(let l=0;l<28;l++){
       const y=2.965-l*.099;
       piece(0x989993,x,y,.25,b-.148,.028,.031,'steel',-.33);
      }
     }
    }
    continue;
   }
   const walk=l&&front&&free&&(rail||seed%5===1)&&(i===0||i===count-1);
   const tall=walk||large;
   windowBay(d,x,y+(tall?1.526:1.854),span*(tall?.764:.644),tall?2.527:1.714,f,front&&close);
   if(detail){
    const B=span*(tall?.764:.644),Y=y+(tall?1.526:1.854),A=tall?2.527:1.714;
    for(const k of [-1,1]){
     piece(0x737a76,x+k*(B/2-.024),Y,.159,.053,A,.104,'steel');
     piece(0x262d2c,x+k*(B/2-.061),Y,.151,.017,A-.084,.032);
    }
    piece(0x626764,x,Y+A*.5,.146,B+.065,.069,.173,'steel');
    piece(0xaea995,x,Y+A*.5+.083,.161,B+.146,.078,.321);
    piece(0x57544f,x,Y-A*.5-.067,.122,B+.068,.039,.215);
    if(!walk&&f%3===2&&!large&&id!==1302021057&&!(front&&l>0&&f%4===0)){
     // Return the front bars into the wall with rails below the drip edge.
     const eave=Y+A*.5+.157;
     piece(0x464b48,x,eave,.294,B+.29,.083,.596,'steel',.151);
     piece(0xb3b5ae,x,eave-.058,.578,B+.31,.088,.046,'steel');
     for(const k of [-1,1]){
      piece(0x656966,x+k*B*.452,eave-.196,.272,.033,.032,.616,'steel',-.378);
      piece(0x676d6a,x+k*B*.432,Y-.19,.319,.042,1.175,.039,'steel');
     }
     for(const j of [-1,1])piece(0x8c9290,x+j*B*.489,Y,.259,.039,A+.075,.218,'steel');
     piece(0x545d5b,x,Y-.184,.387,B,.042,.063,'steel');
    }
   }
   if(walk)balcony(d,x,y,span-.091,.943,tone,large);
   else if(front&&l>0&&f%4===0&&id!==1302021057)condenser(d,x+.22,y+.549);
   else if(front&&close&&!large&&f%3===2&&id!==1302021057){
    if(!detail)overhang(d,x,y+2.935,span*.828,.629,roofMetal[f%6]);
    for(let j=-4;j<=4;j++)piece(0x6e7473,x+span*.073*j,y+1.837,.384,.023,1.818,.041);
    for(const j of [-1,1])piece(slate,x,y+1.825+j*.805,.349,span*.733,.047,.138);
   }
  }
  if(front&&s>8390&&!shop&&l===0&&w>5.18){
   const X=(entry+.5)*span-w/2;
   d.piece(0x454842,X,3.181,.413,span+.141,.246,.987);
   for(const k of [-1,1])d.piece(0x777d7c,X+.43*span*k,1.539,.365,.131,3.109,.461);
  }
  if(large&&front)piece(0x675446,w*.42,y+h*.5,.226,.477,h,.592,'ceramic');
 }
 if(front&&close){
  const x=-w/2+.28;
  piece(0x696c64,x,H*.5,.176,.093,H,.101,'round');
  if(detail){
   piece(0x777d74,x,H-.123,.176,.143,.281,.143,'round');
   piece(0x848173,x-.109,H*.5,.119,.049,H,.051,'round');
   for(let i=0;i<n;i++){
    piece(0x494c48,x,i*h+.271,.176,.122,.069,.123,'round');
    piece(0xa8a79b,x-.114,i*h+1.385,.119,.091,.073,.085,'round');
    piece(0x666860,x-.063,i*h+.631,.109,.212,.047,.071);
   }
  }
  for(let j=1;j<n;j++)piece(iron,x,j*h+.501,.166,.157,.062,.174,'round');
 }
}

// Simpler surfaces on the back row remain aligned with the actual footprint.
function rear(d,w,H,n,seed){
 const count=max(1,round(w/3.913)),bay=w/count,step=H/n;
 if(w<2.11)return;
 for(let l=0;l<n;l++){
  const y=step*l;
  panel(d,enamel,0,y+step-.146,.053,w,.129);
  for(let j=0;j<count;j++){
   const x=(j+.5)*bay-w/2;
   panel(d,glazing[(seed+7*j+3*l)%6],x,y+.571*step,.073,.583*bay,step*.488);
   if(j%3!==0)panel(d,al,x,y+.571*step,.096,.048,step*.486);
  }
 }
}
// Derive the kerb by projecting the facade back onto the local road tangent.
// Walks become stepped plinths on steep lots, following the actual relief.
function forecourt(d,at,g,frame,s,k){
 const {p,w,yaw}=frame;
 const side=Math.sign(k),count=ceil(w/1.763);
 function section(x){
  const a=new V(p.x+x*cos(yaw),p.y+.053,p.z-x*sin(yaw));
  let m=s;
  for(let i=0;i<3;i++){
   const q=at(m);
   m-=(a.x-q.p.x)*sin(q.yaw)+(a.z-q.p.z)*cos(q.yaw);
  }
  const q=at(m),b=q.side(side*(q.edge+.105));
  b.y+=.123;
  const u=a.clone().lerp(b,.51);
  u.y=max(u.y,g.height(u.x,u.z)+.065);
  return [a,u,b];
 }
 d.face(new V(),0);
 let prev=section(-w/2);
 for(let j=1;j<=count;j++){
  const next=section(w*(j/count-.5));
  for(let i=0;i<2;i++){
   const pts=[prev[i],next[i],next[i+1],prev[i+1]];
   if(pts.some(t=>branchDistance(t.x,t.z,false,true)<.09))continue;
   if(pts[0].distanceTo(pts[3])>10.5)continue;
   d.tile(...pts,(i+j)%3?0x98968d:0x8f8e87);
   if(j===1||j===count){
    const [a,b]=j===1?[pts[0],pts[3]]:[pts[1],pts[2]],drop=new V(0,-2,0);
    d.tile(a,b,b.clone().add(drop),a.clone().add(drop),0x797971);
   }
  }
  prev=next;
 }
}
function building(d,at,g,item){
 const [id,s,k,use,n,front,q]=item,range=abs(k),seed=id%10487;
 const road=at(s),f=frame(q,front,0),base=g.height(f.p.x,f.p.z);
 const school=use==='school',temple=use==='temple',lin=id===363124307;
 const near=range<33||lin||temple||id===220338859||id===220338903;
 const floorH=school?3.63:temple?3.562:s>8470?3.627:3.322;
 const H=floorH*n;
 const ys=q.map(a=>g.height(...a));
 const y=range<14||lin?max(road.p.y-.057,base+.082):base+.045;
 const bottom=min(y-1.391,min(...ys)-1.311);
 const color=id===349687785?0xb37c68:id===660415159?0xae5242:id===660414297?0x81837e:id===715353150?0xae624c:
  id===660415089?0x966e55:id===660415118||id===1324296176?0xd4d1c2:id===1302021057?0x909f97:lin?0xdbd9cd:temple?0xa35949:school?0xccb89d:villa.has(id)?0xb2a699:
  use==='apartments'||seed%5===1?brick[seed%6]:concrete[seed%7];
 if(near&&range<17&&!temple)forecourt(d,at,g,{...f,p:f.p.setY(y)},s,k);
 deck(d,q,y+H,roofMetal[seed%6]);
 for(let i=0;i<q.length;i++){
  const e=frame(q,i,y),{p,w,yaw}=e,main=i===front;
  d.face(p,yaw);
  if(w<.009)continue;
  d.wall(0,0,w);
  const face=(road.p.x-p.x)*sin(yaw)+(road.p.z-p.z)*cos(yaw);
  const visible=near||main||face>-range*.433;
  if(near){
   d.piece(color,0,H/2,-.082,w+.041,H,.164,lin?'box':'ceramic');
   d.piece(0x736f68,0,(bottom-y)/2,-.097,w+.025,y-bottom+.021,.191,'masonry');
   if(!temple&&!lin)d.piece(0x99988d,0,H+.08,0,w+.09,.198,.194);
  }else panel(d,color,0,(H+bottom-y)*.5,0,w+.026,H+y-bottom);
  if(!visible||w<1.844)continue;
  const important=main||face>0;
  const free=near&&range>6.57&&branchClear(p,yaw,w,.012,1.119,.216,true);
  if(id===220338859&&important)gym(d,w,H);
  else if(main&&id===349687785)salmon(d,w,H,n);
  else if(main&&lin)linResidence(d,w,H);
  else if(main&&temple)shrine(d,w,H,id);
  else if(!near||!important&&range>19)rear(d,w,H,n,seed+i);
  else if(school)classroom(d,w,H,n,important,color);
  else domestic(d,item,e,H,main,range<26,free,color);
  if(id===1302021057)aerials(d,w,H,main);
  if(id===715353151){
   schoolTin(d,w,H);
   if(main)ridgeRoof(d,0,H+2.926,w+.614,29.85,.929,true,.37);
  }
  if(main&&shophouses.has(id))shopLevel(d,item,e,free);
  if(main&&id===660415089)roundedBay(d,w*.317,H,n,1.653);
  if(main&&id===660415159)for(let l=1;l<n;l++){
   const x=w*.387;
   d.piece(0xe0dbcf,x,(l+.5)*floorH,.467,2.533,floorH,.686);
   d.piece(0x945747,x,(l+.5)*floorH,.794,1.801,.19,1.801,'round',PI/2);
   d.piece(0x2f3838,x,(l+.5)*floorH,.923,1.496,.142,1.496,'round',PI/2);
  }
  if(!near||!main||temple||lin||school||w<4||id===1302021057)continue;
  if(use==='detached'||use==='house'&&n<=2&&seed%2===1){
   ridgeRoof(d,0,H+.19,w+.308,min(9,w*.733),1.281,true);
  }else if(n>1){
   if(w>5.5&&seed%3!==0)roofTank(d,w*.211,-2.319,H);
   if(w>7&&seed%4!==1){
    const W=min(8.778,w*.435),x=-w*.171;
    d.piece(roofMetal[(seed+3)%6],x,H+1.022,-3.483,W,2.09,4.633);
    d.piece(iron,x,H+1.112,-1.091,min(2.793,W*.67),.941,.162);
    ridgeRoof(d,x,H+2.099,W+.392,5.014,.509,false,-.987);
   }
  }
 }
}

// Openings in the retaining walls follow every indexed lane, including paths.
// Stone courses and iron railings are kept at the foot of the actual slope.
const walls=[
 [2350,2376,1,1.65,'ashlar'],[2422,2456,1,1.94,'ashlar'],
 [2570,2602,-1,1.09,'rail'],[2632,2666,1,2.03,'ashlar'],
 [3254,3302,1,1.12,'garden'],[3315,3332,1,1.34,'garden'],
 [3339,3373,1,1.41,'garden'],[3380,3415,1,1.31,'garden'],
 [3533,3557,1,1.97,'ashlar'],[3562,3595,1,1.83,'ashlar'],
 [3694,3724,-1,1.49,'campus'],
 [3724,3762,-1,1.84,'ashlar'],[3771,3815,-1,1.54,'campus'],
 
 [4414,4450,-1,1.74,'ashlar'],[4571,4591,-1,1.63,'garden'],
 [4597,4658,-1,1.43,'garden'],[4680,4700,-1,1.82,'ashlar'],
 [4707,4739,1,1.42,'garden'],[4752,4798,1,1.62,'garden'],
 [4837,4860,-1,1.59,'garden'],[4888,4936,-1,1.76,'ashlar'],
 [4973,4991,-1,1.93,'ashlar'],[4996,5028,-1,1.73,'garden'],
 [5296,5307,-1,1.35,'white'],[5315,5337,-1,1.35,'white'],
 [5556,5596,1,2.61,'ashlar'],[6449,6488,-1,1.06,'rail'],
 [6490,6543,-1,1.19,'campus'],[6545,6585,-1,1.11,'campus'],
 [6598,6668,-1,1.27,'campus'],[6751,6766,-1,1.24,'garden'],
 [6922,6948,1,1.46,'garden'],[6982,7003,1,1.54,'garden'],
 [7236,7263,-1,1.22,'garden'],[7282,7318,-1,1.46,'garden'],
 [7347,7399,-1,1.54,'ashlar'],[7642,7680,-1,1.66,'ashlar'],
 [7755,7794,-1,1.71,'garden'],[7847,7883,1,1.61,'ashlar'],
 [7971,8001,1,1.23,'garden'],[8158,8204,-1,1.71,'ashlar']
];
const entries=[
 [3311,1,5.08],[3433,1,4.21],[3707,-1,6.411],[4594,-1,4.65],
 [4703,-1,4.77],[4742,1,4.52],[4994,-1,4.91],[5311,-1,6.11,'林語堂故居'],
 [6591,-1,9.92,'臺北市士林區陽明山國民小學'],[7007,1,7.449],[7266,-1,4.63],[7399,-1,3.62],
 [7776,-1,4.91],[8184,-1,4.37]
];
function along(at,s,k,offset,w,back,front){
 const t=at(s),p=t.side(k*(t.edge+offset)),yaw=t.yaw-k*PI*.5;
 if(!branchClear(p,yaw,w,back,front,.274,true)||branchDistance(p.x,p.z,true,true)<.378)return null;
 return {p,yaw,w};
}
function terrace(d,at,g,a,b,k,h,type){
 const {piece}=d,N=ceil((b-a)/2.74),span=(b-a)/N;
 const open=type==='rail'||type==='campus'||type==='garden';
 const tone=type==='white'?0xd8d5c8:type==='campus'?0xa36452:open?0x817e6d:0x666457;
 for(let i=0;i<N;i++){
  const s=a+(i+.5)*span;
  if(entries.some(([m,side,w])=>side===k&&abs(s-m)<w*.5+1.137))continue;
  const e=along(at,s,k,1.714,span,.511,.391);
  if(!e)continue;
  const {p,yaw}=e;
  const top=h+max(.01,min(.53,g.height(p.x,p.z)-p.y));
  d.face(p,yaw);d.wall(0,0,span+.076);
  piece(tone,0,top*.5-1.104,0,span+.084,top+2.209,.427,type==='campus'?'ceramic':'masonry');
  piece(type==='white'?0x335467:0xa59e8f,0,top+.05,0,span+.123,.131,.53);
  if(open){
   const slab=type==='garden';
   piece(0x3a413e,0,top+.722,0,span+.071,.061,.082);
   const m=slab?9:6;
   for(let n=0;n<m;n++)piece(0x3a413e,span*((n+.5)/m-.5),top+.414,0,.039,.676,.061);
   if(i%2===0){
    piece(tone,-.49*span,top+.371,0,.364,.886,.41,'masonry');
    piece(enamel,-.49*span,top+.826,0,.401,.078,.487);
   }
  }
 }
}
function entrance(d,at,g,s,k,w,name){
 const campus=s===6591,museum=s===5311;
 const e=along(at,s,k,2.347,w+.667,1.011,1.092);
 if(!e)return;
 const {piece,rod}=d,h=campus?3.617:museum?2.891:2.412;
 const pale=s===3707||s===7007?0x595752:museum?0xe0ddd2:campus?0xa4614e:0x928c7c;
 d.face(e.p,e.yaw);
 piece(0x948f84,0,-.655,.29,w+.231,1.416,3.288,'slab');
 for(const l of [-1,1]){
  const x=(w/2-.141)*l;
  d.wall(x,0,.592);
  piece(pale,x,h*.5-.553,0,.598,h+1.143,.751,campus?'ceramic':'masonry');
  piece(enamel,x,h+.06,0,.741,.159,.917);
  if(!name){
   piece(iron,x,h+.22,0,.267,.183,.252);
   piece(0xe7d9b7,x,h+.386,0,.228,.23,.209,'light');
   piece(iron,x,h+.533,0,.336,.087,.337);
   piece(0x544e44,x,1.395,.389,.219,.358,.086);
  }
 }
 if(name){
  piece(pale,0,h-.28,-.041,w,.748,.986,'ceramic');
  if(museum)d.roof(0,h+.333,0,w+1.113,2.234,.823,0x234c6b,0x335d78);
  else piece(0xbdb5a5,0,h+.154,0,w+.853,.183,1.698);
  d.plaque(0,h-.243,.568,w*.803,.829,name,museum?'#3b3237':'#914c39','#fae3b2');
 }
 if(name){
  for(let j=0;j<15;j++){
   const x=-w/2+.558+.073*j;
   piece(al,x,1.006,.088,.041,1.86,.097);
   for(let m=0;m<3;m++)rod(al,new V(x,m*.54+.174,.124),new V(x+.147,m*.54+.703,.124),.032,'rib');
  }
 }else{
  d.wall(0,-.151,w-.581);
  if(s===3707||s===7007){
   const tone=s===3707?0x717675:0x282828;
   piece(tone,0,1.223,-.141,w-.548,2.442,.219);
   const count=ceil(w/.122);
   for(let j=0;j<count;j++)piece(s===3707?0x525756:0x4b443d,(j/count-.5)*(w-.512),1.197,.021,.039,2.379,.069);
   piece(iron,0,2.445,-.064,w,.107,.249);
   return;
  }
  piece(0x3f3a32,0,.557,-.156,w-.488,1.083,.136);
  for(let j=-9;j<=9;j++)piece(0x50493f,j*(w-.714)/18,1.507,-.108,.065,1.18,.084);
  for(const y of [.213,1.029,1.874,2.057])piece(iron,0,y,-.136,w-.459,.068,.123);
 }
}

// Short street wings are reconstructed separately where the map only
// contains a rear plan or the roof is missing from the source geometry.
function wings(d,at,g,a,b){
 const {piece,rod}=d;
 function place(s,k,w,offset,depth,front=1){
  if(s<a||s>=b)return false;
  const e=along(at,s,k,offset,w,depth,front);
  if(!e)return false;
  d.face(e.p,e.yaw);d.wall(0,0,w);
  piece(0x848176,0,-1.246,-depth*.411,w,2.596,depth+1.032,'masonry');
  return true;
 }
 if(place(4161,-1,6.488,2.28,4)){
  piece(0x943d31,0,1.891,-2,6.481,3.816,4);
  for(let j=-15;j<=15;j++)piece(0x762d23,j*.201,1.913,.041,.038,3.771,.088);
  piece(0x254866,0,1.465,.137,4.656,2.967,.161);
  for(let i=-9;i<=9;i++)piece(0x41618a,i*.238,1.473,.244,.043,2.868,.059);
  ridgeRoof(d,0,3.783,6.782,4.479,1.055,true,.211);
 }
 if(place(5304,1,10.55,2.622,6.411)){
  piece(0x949791,0,2.953,-3.189,10.557,6.166,6.378);
  for(let j=-23;j<=23;j++)piece(0x686e6f,.222*j,3.151,.043,.026,5.743,.098);
  for(let k=-1;k<=1;k++)windowBay(d,3.141*k,4.491,2.326,1.557,k+3,true);
  piece(0x195345,0,1.433,.184,9.843,2.884,.215);
  for(let j=-24;j<=24;j++)piece(0x3d7464,.198*j,1.434,.32,.073,2.874,.126);
  for(let j=-21;j<=21;j+=2)for(let k=0;k<3;k++){
   const x=j*.217,y=.168+k*.844;
   for(let t of [-1,1])rod(0x6a9885,new V(x,y,.391),new V(x+.43*t,y+.885,.391),.041,'rib');
  }
  piece(0xb5b5a9,0,2.836,.319,9.815,.179,.177);
  condenser(d,3.774,3.532);
  for(const x of [-4.987,4.987])piece(0x6c7572,x,2.993,.357,.118,6.14,.121,'round');
  overhang(d,0,3.226,10.811,1.149,0x495255);
  ridgeRoof(d,0,6.119,10.81,6.591,.634);
 }
 if(place(5954,-1,1.31,3.087,1.07)){
  piece(0xbd5f28,0,.631,0,.471,1.186,.462);
  piece(iron,0,1.228,0,.476,.104,.481);
  for(let j=0;j<9;j++)piece(j%2?0xe9dcc8:0xb3311b,j*.388,1.198,.341,.394,.116,.097);
 }
 if(place(6579,1,18.226,5.52,9.579)){
  piece(0x934e3b,0,5.492,-4.758,18.217,11.226,9.516,'ceramic');
  for(let l=0;l<3;l++){
   const y=l*3.617;
   for(let j=-2;j<=2;j++)windowBay(d,j*3.509,y+1.955,2.81,2.211,j+2+l,true);
   for(const k of [-1,1]){
    piece(0xccbeb3,9.123*k,y+3.439,-4.744,.296,.382,9.719);
    for(const z of [-7.563,-3.644]){
     piece(0xe3dacc,9.126*k,y+1.92,z,.235,2.257,2.378);
     piece(0x39494d,9.26*k,y+1.92,z,.098,1.997,2.153,'pane');
     piece(iron,9.326*k,y+1.92,z,.078,2.03,.083);
     piece(iron,9.322*k,y+2.461,z,.081,.065,2.139);
    }
   }
   piece(offwhite,0,y+3.432,.184,18.26,.447,.811);
   piece(offwhite,-4.879,y+1.729,.442,.454,3.421,.749);
  }
  piece(0x64615b,0,-.23,2.742,18.188,2.461,.581,'masonry');
  for(let j=-41;j<=41;j++)piece(j%2?0x604430:0x764e35,.216*j,1.632,2.753,.173,1.42,.121);
  piece(0x4a3529,0,2.347,2.735,18.245,.095,.189);
 }
 if(place(8597,1,9.719,2.659,8.172)){
  piece(0xd4c9b2,0,2.064,-4.073,9.714,4.292,8.15);
  piece(enamel,0,4.247,-3.801,10.081,.269,8.774);
  for(let j=-1;j<=1;j++)windowBay(d,j*2.991,1.727,2.553,2.78,3+j,true);
 }
 if(place(8611,-1,38.047,8.813,7.993,2.119)){
  piece(0xbd816d,0,9.091,-3.875,38.041,18.395,7.75,'ceramic');
  salmon(d,38.041,18.21,5);
  piece(0x5d605b,0,2.687,2.904,22.069,.163,5.872,'box',.064);
  for(let j=-2;j<=2;j++)piece(iron,j*5.346,1.282,5.573,.146,2.442,.151);
 }
}
function aerials(d,w,H,main){
 const {piece,rod}=d;
 if(main){
  piece(0x666b66,0,H+.631,-1.986,w-.619,.361,2.682);
  // Communications mast frames and ladder braces, set back from the balusters.
  for(let i=-3;i<=3;i++){
   const x=i*w*.123,y=H+5.569+(i%2)*.642;
   for(const k of [-1,1]){
    piece(0x616a6a,x+.31*k,(y+H)/2,-1.491,.146,y-H,.146,'round');
    rod(0x7d8585,new V(x+.571*k,H+.81,-3.927),new V(x+.31*k,y-.743,-1.491),.118);
   }
   for(let j=0;j<5;j++){
    const a=H+.772+j*.807;
    rod(0x626965,new V(x-.31,a,-1.491),new V(x+.31,a+.798,-1.491),.059);
    piece(0xa0a9a6,x,a,-1.518,.809,.063,.064);
   }
   piece(0xb1b2a6,x,y-.956,-1.191,.667,2.618,.287,'box',0,.223*i);
   piece(0x45494a,x,y-.163,-1.372,1.228,.087,.131);
   piece(0xa1aaa8,x+.416,y+.358,-1.48,.043,1.842,.043,'round');
  }
  for(const x of [-w*.47,w*.47])piece(0x363939,x,1.077,.472,.612,2.363,.588,'masonry');
 }
 for(const y of [H/2,H]){
  piece(0x625f53,0,y-.123,.646,w,.243,1.374);
  piece(0xaca994,0,y+.109,.722,w,.281,1.569);
  const n=ceil(w/.329);
  for(let j=0;j<n;j++){
   const x=w*((j+.5)/n-.5);
   piece(0xe1d9bd,x,y+.679,1.299,.103,.889,.117);
   piece(0xd8cfb5,x,y+.475,1.299,.197,.337,.197,'round');
   piece(0xc0b79d,x,y+.755,1.299,.148,.146,.148,'round');
  }
  for(let j=0;j<=4;j++)piece(0xa79f8a,w*.985*(j/4-.5),y+.773,1.297,.319,1.318,.292);
  piece(0xe3dcc5,0,y+1.211,1.31,w+.173,.179,.357);
 }
}
function schoolTin(d,w,H){
 const {piece}=d;
 piece(0x8a372c,0,H+1.368,-.082,w+.064,2.789,.205);
 const n=ceil(w/.225);
 for(let i=0;i<n;i++)piece(0xb14d39,w*((i+.5)/n-.5),H+1.366,.051,.039,2.762,.053);
 const m=max(2,round(w/3.86));
 for(let i=0;i<m;i++)windowBay(d,w*((i+.5)/m-.5),H+1.459,w/m-.807,1.245,i+3,true);
 piece(0xbb6647,0,H+2.819,.051,w+.525,.198,.828);
 piece(0x6b4840,0,H+2.696,.347,w+.527,.14,.135);
 piece(0x93432e,0,H+.23,.311,w+.241,.293,.689);
}
function gym(d,w,H){
 const {piece}=d;
 piece(0xd5cfb8,0,H*.5,.113,w,H,.271);
 const span=min(22,w*.751);
 for(let j=-3;j<=3;j++)windowBay(d,j*span/7,H-.984,span/7-.169,.823,2,false);
 for(const x of [w*.312,w*.356])windowBay(d,x,H*.539,.313,1.287,3,false);
 piece(enamel,0,H,.136,w+.309,.282,.644);
}

function wallRuns(d,at,g,a,b){
 for(const run of walls)if(run[0]>=a&&run[0]<b)terrace(d,at,g,...run);
 for(const x of entries)if(x[0]>=a&&x[0]<b)entrance(d,at,g,...x);
}

export function yangdeBuildings(district,at,g){
 const bands=[[2330,2850,'溪山'],[2850,3450,'芝山'],[3450,4000,'華興校區'],
  [4000,4580,'嶺頭'],[4580,5090,'山腰住宅'],[5090,5700,'林語堂故居'],
  [5700,6470,'莊頂與永公路'],[6470,6870,'陽明山國小'],[6870,7520,'新安'],
  [7520,8290,'山仔后'],[8290,8580,'中華路與仁民路'],[8580,8900,'格致路與菁山路']];
 for(const [a,b,name] of bands)district('仰德大道 · '+name,d=>{
  wallRuns(d,at,g,a,b);
  wings(d,at,g,a,b);
  for(const item of lots)if(item[1]>=a&&item[1]<b)building(d,at,g,item);
 });
}
