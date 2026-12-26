// 金包里街 104 號。前牆兩角取自 OSM way 333112902，沿街窗檻和簷高按照片估算。
// Facade references (no embedded photos):
// https://newtaipei.travel/zh-tw/attractions/detail/110947
// https://www.jinshan.ntpc.gov.tw/home.jsp?id=468e7f1294d86c36
// https://ctionkuni.pixnet.net/blog/posts/17337703969
import {Vector3 as V} from '../vendor/three.module.min.js';

const indigo=0x233f50, vermilion=0x98352b, ink=0x322728, yellow=0xebcb66,
      lacquer=0x663027, stone=0x9c9b90, ochre=0xbc7b36, gold=0xe6ac52,
      glaze=0x359883, jade=0x156755, clay=0xc36525, pale=0xc4c6b6;
const signs=[-1,1], pi=Math.PI, point=(x,y,z)=>new V(x,y,z);

// A raised central portico above two lower, shallower side bays. Curved
// ceramic tiles carry through to the individual round ends at the fascia.
function canopy(d,x,eave,z,w,rise,deep,n,main){
 const {tile,rod,piece}=d;
 const at=(s,t,dy=0)=>point(x+s*(w*.5-t*(main?.46:0)),
   eave+dy+rise*(.42*t+.58*t*t)+(main?.51:.04)*Math.abs(s)**4*(1-.54*t),
   z-deep*t+(main?.19:0)*Math.abs(s)**4*(1-t));
 for(let i=0;i<n;i++){
  const a=2*i/n-1,b=2*(i+1)/n-1,c=(a+b)*.5;
  const tone=[0xc67530,0xb95e25,0xde8833,0xd5762a][i%4];
  for(let j=0;j<4;j++){
   const t=j/4,u=t+.25;
   tile(at(a,t),at(b,t),at(b,u),at(a,u),tone);
   rod(0xe09545,at(c,t,.029),at(c,u,.029),.091,'rib');
  }
  tile(at(a,0),at(b,0),at(b,0,-.16),at(a,0,-.16),indigo);
  tile(at(a,0,-.16),at(b,0,-.16),at(b,.58,-.37),at(a,.58,-.37),i%2?0x27343c:0xc08346);
  const lip=at(c,0,.018);
  rod(tone,at(c,.09,.046),lip,.14);
  piece(0xe28d43,lip.x,lip.y,lip.z+.018,.132,.132,.036,'wheel',pi*.5);
  piece(ochre,lip.x,lip.y,lip.z+.041,.071,.071,.022,'round',pi*.5);
  rod(glaze,at(a,0,-.128),at(b,0,-.128),.025,'rib');
  if(main){
   tile(at(a,.06,.042),at(b,.06,.042),at(b,.06,.252),at(a,.06,.252),i%2?lacquer:0x77392e);
   rod(pale,at(a,.06,.253),at(b,.06,.253),.043);
   const q=at(c,.053,.149);
   piece(i%3===1?0xa0523d:gold,q.x,q.y,q.z,.089,.125,.08,'orb');
  }
 }
 for(const s of signs){
  for(let j=0;j<4;j++){
   const a=at(s,j*.25,.035),b=at(s,(j+1)*.25,.035);
   rod(gold,a,b,.152);
   tile(a,b,b.clone().setY(eave-.19),a.clone().setY(eave-.19),lacquer);
  }
  const p=at(s,0,.05);
  rod(gold,p,p.clone().add(point(.138*s,.275,-.071)),.131,'sprig');
 }
 rod(ochre,at(-1,1),at(1,1),.205);
}

// Coiled, glazed ridge animals. The spine, belly scales, swept horns,
// whiskers and open lower jaw remain distinct in an oblique street view.
function ridgeAnimal(d,k){
 const {piece,rod,tile}=d;
 const p=(x,y,z=0)=>point(k*x,4.74+y,1.23+z);
 const body=[[2.74,1.54],[2.52,1.41],[2.66,1.23],[2.54,1.075],[2.32,1.03],
  [2.15,1.09],[1.93,.88],[1.78,.57],[1.62,.46],[1.42,.52],[1.26,.78],
  [1.09,.89],[.93,.83],[.78,.56],[.69,.39],[.55,.48],[.48,.67]];
 for(let i=1;i<body.length;i++){
  const [x,y]=body[i-1],[u,v]=body[i],a=p(x,y),b=p(u,v);
  const f=Math.min(1,(i+.38)/5,(18-i)/4);
  rod(i<5?0xb95033:i%2?glaze:jade,a,b,.196*f);
  rod(i<5?gold:0xe4b764,p(x,y-.041*f,.073*f),p(u,v-.041*f,.073*f),.046*f,'rib');
  const apex=p((x+u)*.5+.046,(y+v)*.5+.171*f);
  tile(a,b,apex,apex.clone().add(point(.006*k,-.028,.045)),i%2?ochre:0xbc452a);
  rod(gold,p(x,y-.064*f,.051*f),p(x-.028,y+.069*f,.051*f),.02,'rib');
 }
 for(const s of signs){
  const elbow=p(1.53+s*.23,.643,.08);
  const claw=p(1.48+s*.426,.488,.169);
  rod(jade,p(1.54+s*.075,.541),elbow,.106);
  rod(glaze,elbow,claw,.08);
  for(let i=-1;i<2;i++)rod(gold,claw,claw.clone().add(point(i*.066,-.083,.047)),.033,'sprig');
 }
 const lump=(tone,x,y,z,w,h,dep)=>piece(tone,k*x,4.74+y,1.23+z,w,h,dep,'orb');
 for(let i=0;i<6;i++){
  const a=p(1.75,.98+i*.042,.039);
  rod(i%2?0x2b8274:gold,a,p(2.13-i*.047,1.02+i*.093,.068),.096,'sprig');
 }
 lump(glaze,1.683,1.114,0,.48,.41,.37);
 lump(0x702b29,1.469,1.066,.044,.354,.196,.197);
 rod(0x31927d,p(1.54,1.19,.03),p(1.29,1.164,.03),.13);
 rod(0x4fa484,p(1.58,1.004,.04),p(1.35,.967,.039),.075);
 lump(0xc75837,1.3,1.184,.047,.119,.104,.182);
 lump(pale,1.55,1.214,.146,.094,.094,.094);
 lump(ink,1.535,1.22,.19,.041,.041,.032);
 for(const s of signs){
  const a=p(1.74,1.236,s*.088),b=p(1.81,1.398,s*.144);
  rod(gold,a,b,.055);rod(gold,b,p(1.899,1.554,s*.16),.055,'sprig');
  rod(pale,b,p(1.76,1.527,s*.177),.033,'sprig');
  rod(pale,p(1.388,1.127,s*.083),p(1.4,1.045,s*.082),.05,'sprig');
  rod(ochre,p(1.392,1.115,s*.094),p(1.23,1.063,s*.23),.019);
 }
}

// Side roundels on the entrance. Single glyphs are drawn as brush strokes
// so the lettering atlas can retain its usual four-character aspect ratio.
function sideSeal(d,k){
 const x=k*1.273,y=3.625;
 for(const [z,w,h,c] of [[.448,.674,.495,ink],[.467,.639,.461,gold],[.481,.582,.418,yellow]]){
  d.piece(c,x,y,z,w,h,.055,'wheel',pi*.5);
 }
 const strokes=k<0?[
  [-.153,.019,0,.125],[0,.125,.15,.026],[-.081,.046,.081,.046],
  [-.119,-.015,.119,-.015],[0,.046,0,-.133],[-.14,-.133,.14,-.133],
  [-.085,-.05,-.053,-.093],[.085,-.05,.053,-.093]
 ]:[[0,.133,0,-.095],[-.116,.054,-.116,-.129],[.116,.054,.116,-.129],[-.116,-.095,.116,-.095]];
 for(const [a,b,c,e] of strokes)d.rod(0xb33227,point(x+a,y+b,.52),point(x+c,y+e,.52),.032,'box');
}

function front(d){
 const {piece,rod,tile,plaque}=d;
 canopy(d,0,4.705,1.506,5.14,.68,2.944,28,true);
 piece(0x573328,0,4.347,-.96,3.842,1.017,1.58);
 piece(0x43302b,0,4.424,-.024,3.81,.48,1.02);
 piece(0x2a4d4d,0,3.986,.16,3.62,1.269,.38);
 piece(lacquer,0,4.272,.41,3.61,.121,.136);
 piece(indigo,0,4.444,.399,3.31,.293,.12);
 // The central sign reads left to right in the municipal photographs.
 piece(0x402d27,0,3.868,.426,1.75,.852,.121);
 plaque(0,3.747,.51,1.655,.492,'開漳聖王','#eccf67','#b63727');
 plaque(0,4.116,.513,1.646,.247,'廣 安 宮','#b64628','#ffda76');
 // Shallow relief panels above the open passage and along the side roofs.
 piece(0x263f4b,0,3.115,0,3.403,.582,.921);
 piece(0xd0c5a8,0,3.115,.475,2.748,.473,.042);
 for(let i=0;i<21;i++){
  const a=-1.347+i*.128,b=a+.13;
  const hill=x=>point(x,3.031+.108*Math.sin(x*6.4)+.084*Math.sin(14*x),.501);
  tile(point(a,2.954,.501),point(b,2.954,.501),hill(b),hill(a),i%3?0x54695a:0x5d7a74);
  if(i%3!==1)piece([0x6c3723,0x373734,0xa9793b][i%3],a+.08,3.046+i%4*.034,.508,.065,.052+i%2*.053,.042,'orb');
 }
 for(const k of signs){
  sideSeal(d,k);
  canopy(d,3.115*k,3.273,.77,2.754,.405,2.901,12,false);
  piece(indigo,3.113*k,3.574,.235,2.705,.534,.334);
  piece(0x5c3829,3.083*k,3.371,-1.545,2.635,.331,1.372);
  piece(0x2f2524,3.111*k,3.088,-.319,2.68,.097,2.125);
  piece(pale,k*3.102,3.815,.399,2.696,.076,.095);
  for(const y of [3.029,2.988])piece(0xddd1af,k*3.155,y,.119,1.141,.024,.044,'light');
  for(let i=0;i<10;i++){
   const x=k*(1.93+i*.245),v=3.589+.104*Math.cos(i*1.63);
   rod(glaze,point(x,v,.433),point(x+.251*k,3.589+.104*Math.cos((i+1)*1.63),.433),.05);
   piece(i%3?0x809658:gold,x,v,.438,.184,.084,.066,'orb',0,i*.23);
   if(i%3===1)piece(0xca592e,x,v+.081,.46,.133,.111,.078,'orb');
  }
  // Inner and outer columns step back slightly underneath the low side canopy.
  for(const [x,z,h,r] of [[1.79,.284,4.584,.331],[4.286,.144,3.206,.31]]){
   piece(0x89352d,k*x,1.693,z,r,3.176,r,'ceramic');
   if(x<2)piece(vermilion,x*k,3.883,z,.347,1.49,.347,'wheel');
   for(const [a,b,c,col] of [[.216,.212,.475,stone],[.374,.108,.41,0x696b61],[h-.117,.144,.43,lacquer],[h,.091,.474,ochre]])
    piece(col,x*k,a,z,c,b,c,'round');
  }
  for(let j=0;j<3;j++){
   const x=1.779*k;
   piece(j===1?gold:vermilion,x,4.398+.081*j,.401,.428+.157*j,.089,.488+.238*j);
  }
  // Cloud scrolls support the ridge sculptures at the front of the roof.
  for(let j=0;j<10;j++){
   const x=.51+.191*j;
   const y=4.722+.496*Math.pow(x/2.571,4);
   const h=.293+.128*Math.sin(2.526*x)**2;
   piece(j%3===0?0x55777c:indigo,k*x,y+h*.44,1.241,.322,h,.337,'orb');
   piece(j%2===0?pale:glaze,k*x,y+h*.704,1.335,.223,.142,.138,'orb');
  }
  // Sinuous side ornaments on the two lower ridges.
  const arc=[[2.03,3.76],[2.291,4.028],[2.493,3.931],[2.614,4.125],[2.885,4.298],
             [3.083,4.186],[3.151,3.996],[3.34,3.843],[3.736,3.796]];
  for(let i=1;i<arc.length;i++){
   const [x,y]=arc[i-1],[a,b]=arc[i];
   rod(i%2===1?jade:glaze,point(k*x,y,.213),point(k*a,b,.213),.124);
   rod(gold,point(k*x,y+.036,.274),point(k*a,b+.036,.274),.034);
   if(i%2===0)rod(ochre,point(k*x,y,.214),point(k*(x+.128),y+.227,.195),.09,'sprig');
  }
  ridgeAnimal(d,k);
 }
 piece(0x614736,0,4.916,1.239,1.058,.292,.293);
 piece(jade,0,5.136,1.242,1.013,.206,.213);
 piece(gold,0,5.235,1.242,1.086,.049,.232);
 for(let i=-1;i<=1;i++){
  const x=i*.249,y=i===0?5.818:5.671;
  piece(i===0?0x306c7a:0x9a462d,x,5.246+(y-5.246)*.5,1.238,.216,y-5.246,.211,'sprig');
  piece(gold,x,y-.048,1.237,.123,.157,.129,'orb');
  piece(ink,x,y+.028,1.237,.177,.064,.127,'round');
  piece(gold,x,y+.086,1.237,.072,.083,.073,'orb');
 }
}

function censer(d,x,z,s){
 const {piece,rod}=d;
 const pt=(a,b,c)=>point(x+a*s,.202+b*s,z+c*s);
 for(const a of [0,2.094,4.189]){
  const u=Math.sin(a),v=Math.cos(a);
  rod(0x594735,pt(.367*u,.065,.367*v),pt(.247*u,.563,.247*v),.102*s);
 }
 piece(0x65523e,x,.202+.636*s,z,.908*s,.612*s,.908*s,'orb');
 for(const [y,w,h,c] of [[.455,.715,.074,ochre],[.719,.895,.054,0x987445],[.826,.886,.086,0x534533],
  [.919,1.047,.095,0x7d6447],[.974,.844,.028,0x89775f]])
  piece(c,x,.202+y*s,z,w*s,h*s,w*s,'wheel');
 for(const k of signs){
  const a=pt(k*.44,.744,0),b=pt(k*.637,.944,0),c=pt(k*.575,1.225,0);
  rod(0x736245,a,b,.079*s);rod(0x937447,b,c,.069*s);
  rod(0xbc9057,c,pt(.463*k,1.148,0),.064*s,'sprig');
 }
 for(let i=-4;i<=4;i++)rod(i%2?0xbd5541:0xc79d6e,pt(.05*i,.916,0),pt(.065*i,1.326+.046*Math.sin(i),.047*Math.cos(i*4)),.011*s,'rib');
}

function hall(d){
 const {piece,rod,lantern}=d;
 piece(0x39312b,0,-.344,-4.853,8.938,1.046,10.364);
 piece(0x827d72,0,.176,-4.87,8.77,.041,10.224,'slab');
 piece(0x87776a,0,-.287,2.057,8.93,.643,3.986,'slab');
 piece(stone,0,.098,.632,8.932,.12,.766);
 piece(0x555046,0,.064,1.129,8.928,.079,.326);
 piece(0x332921,0,2.21,-9.858,8.939,4.42,.258);
 piece(0x362a25,0,3.808,-5.121,8.919,.182,9.714);
 piece(0x211d1b,0,3.518,-5.88,8.665,.118,7.788);
 // Deeper rear hall, its parapet is screened by the front canopy and ridge.
 piece(0x553627,0,4.048,-5.617,8.827,.543,8.722);
 for(const k of signs){
  piece(0x8e4234,k*4.322,1.93,-4.886,.283,3.872,9.81,'ceramic');
  piece(0x65615b,k*4.162,.646,-5.015,.112,.92,9.616);
  for(const z of [-2.38,-5.287,-8.177]){
   piece(lacquer,k*1.877,1.858,z,.354,3.319,.354,'wheel');
   lantern(k*1.451,2.897,z+.24,.162);
  }
  // Three entrance openings, with the central passage left open.
  for(const x of [1.64,3.784]){
   piece(0x735245,k*x,1.669,-1.983,.793,2.997,.425,'ceramic');
   piece(0x877f6d,k*x,1.497,-1.733,.633,2.055,.093);
   piece(0x54483f,k*x,1.642,-1.662,.478,1.45,.047);
   for(let i=0;i<7;i++)piece(0x877e68,k*x+.123*Math.sin(i*1.41),1.08+i*.178,-1.619,.251,.23,.101,'orb');
  }
  piece(lacquer,k*1.218,1.671,-2.561,.084,2.836,1.12);
  piece(0x706d65,k*1.372,1.646,-1.488,.277,2.855,.277,'wheel');
  for(let i=0;i<22;i++){
   const pt=t=>point(k*1.372+.184*Math.cos(t*.489),.39+t*.108,-1.488+.184*Math.sin(t*.489));
   rod(i%3?stone:0xb6aea1,pt(i),pt(i+1),.088);
  }
  // Stone guardians flank the approach to the central burner.
  const x=k*1.115;
  piece(0x807b6d,x,.383,-.946,.432,.386,.504);
  piece(stone,x,.581,-.946,.495,.078,.546);
  piece(0x7d786d,x,.824,-1.013,.353,.491,.42,'orb');
  piece(stone,x,1.062,-.877,.369,.357,.357,'orb');
  piece(0xb2ab96,x,1.007,-.746,.236,.14,.177,'orb');
  for(const h of signs){
   piece(stone,x+h*.114,.722,-.792,.111,.244,.152,'round');
   piece(0x928d7e,x+h*.144,1.203,-.938,.119,.121,.103,'orb');
  }
 }
 piece(0xf1deab,0,2.983,-2.196,1.045,.038,.063,'light');
 for(const z of [-2.048,-4.852,-7.68])piece(0x302322,0,3.283,z,8.365,.424,.352);
 // Columns and altar screens are deliberately dark below the covered eaves.
 for(const k of [-1,0,1]){
  const x=k*2.735;
  piece(0x4a1c16,x,1.592,-8.72,2.306,2.89,.605);
  piece(0x231915,x,1.69,-8.38,1.877,2.297,.11);
  piece(0x8a5c32,x,2.839,-8.28,2.051,.156,.224);
  for(const sign of signs){
   piece(0xb07739,x+sign*.964,1.621,-8.264,.078,2.404,.207,'round');
   piece(0xeab76a,x+sign*.741,1.619,-7.713,.101,.161,.101,'lantern');
  }
  piece(0x7b3520,x,.723,-7.77,2.056,1.054,.927);
  piece(0xb57d39,x,1.251,-7.774,2.135,.094,.986);
  censer(d,x,-7.024,.657);
 }
 censer(d,0,-.376,.91);
}

export function guangan(d,street){
 const p=street(-12.8).p.clone();
 // The road bends just before the finish. Use the actual temple frontage
 // bearing here instead of the final route tangent. +Z faces the street.
 p.x=5882.5734;p.z=-6863.4452;
 d.face(p,Math.atan2(-5.63835,6.93807));
 hall(d);
 front(d);
}
