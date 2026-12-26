// Jinbaoli, from Zhongzheng Road down to the cross passage at Guang'an Temple.
// Modelled from street observations at different dates. Metres relative to the
// existing game finish. Bay boundaries without cadastral data are estimates.
import {Vector3 as V, Color} from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {guangan} from './guangan.js';
import {peopleAndFittings} from './stalls.js';
const {PI,cos,sin,floor,min,max}=Math;
const frame=0x575852,pipe=0x92918a,zinc=0xb8bbb6,shadow=0x252624,chrome=0xcccac3;
const grass=0x4e7b62,brick=0xac6755,cream=0xbeb9aa,clay=0xa29582,slate=0x7e8988;
const coral=0x9d3930,cyan=0x317278,plum=0x73373a,sage=0x567266,cobalt=0x395a71;
const ash=0x827d6d,navy=0x38424b,green=0x2d584e;
const rng=n=>{const a=sin(173.192*n+7.74)*43182.31;return a-floor(a)};
const shade=(color,n)=>new Color(color).multiplyScalar(n);
const palettes=[['#fff5ca','#bd2826'],['#edd048','#992b1b'],['#a6362e','#fff6d7'],['#e6e8dd','#156055'],['#dedcc7','#414242'],['#15715a','#f0ebce'],['#e5712e','#fffbdf'],['#f2f1df','#29518b']];
export function marketLetter(c,text,bg,fg,note,vertical){
 const [w,h]=vertical?[128,512]:[512,128],N=[...text].length;
 const tint=c.createLinearGradient(0,0,0,h);
 tint.addColorStop(0,'rgba(23,18,12,.23)');tint.addColorStop(.22,'rgba(255,249,227,.05)');tint.addColorStop(1,'rgba(47,27,5,.18)');
 c.fillStyle=tint;c.fillRect(0,0,w,h);
 c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
 const face=N%2?'"DFKai-SB","Microsoft JhengHei",serif':'"Microsoft JhengHei","Noto Sans TC",sans-serif';
 if(vertical){
  c.font='900 '+min(96,435/N)+'px '+face;
  [...text].forEach((ch,i)=>c.fillText(ch,64,262+(i-(N-1)*.5)*min(104,449/N),102));
 }else{
  c.font='900 '+min(note?74:93,460/N)+'px '+face;
  if(text.includes('｜')){
   let words=text.split('｜'),step=469/words.length;
   for(const [i,t] of words.entries()){
    c.fillStyle=['#2b7855','#aa2b37','#284e8a','#863b6d','#a6481f'][i%5];
    c.beginPath();c.ellipse(22+step*(i+.5),64,step*.4,52,0,0,2*PI);c.fill();
    c.fillStyle='#fff7db';c.font='bold 30px Microsoft JhengHei';
    [...t].forEach((ch,j)=>c.fillText(ch,22+step*(i+.5),66+(j-(t.length-1)*.5)*30,step*.62));
   }
  }else{
   c.fillText(text,256,note?47:69,487);
   if(note){
    c.fillRect(0,87,512,41);c.fillStyle=bg;c.font='bold 26px Microsoft JhengHei';
    c.fillText(note,256,105,465);
   }
  }
 }
 for(let i=0;i<340;i++){c.fillStyle=i%2?'rgba(9,10,5,.09)':'rgba(252,252,238,.09)';c.fillRect(rng(i+1)*w,rng(i+772)*h,1+rng(i)*4,1+rng(i*3)*2)}
}
function board(d,x,y,z,w,h,text,p,tag='',yaw=0){
 const [bg,fg]=palettes[p];d.plaque(x,y,z,w,h,'@'+text,bg,fg,tag,h>w,yaw);
}
// Front planes have independent tile grids, grilles, service ducts and
// drainage. Recesses use actual room depth behind the canopy.
function upper(d,w,y0,floors,tone,seed,grille=false){
 const {piece:b,rod}=d,a=w/2,fh=3.03,top=y0+floors*fh,depth=7.55;
 b(tone,0,(top+y0)/2,-depth/2,w,top-y0,depth,'ceramic');
 b(shade(tone,.75),0,top+.21,-.09,w,.53,.26);
 b(0x77776f,0,top+.49,-.11,w+.045,.095,.39);
 const tint=[0x364343,0x445557,0x2e383a,0x344442][seed%4],metal=grille?grass:seed%3?pipe:frame;
 for(let f=0;f<floors;f++){
  const y=y0+f*fh,rail=grille||(seed+f)%3===1;
  const count=w>6.25?3:seed%2?2:1,bay=(w-.52)/count;
  b(shade(tone,.7),0,y+.064,.08,w,.143,.21);
  b(shade(tone,1.13),0,y+.12,.1,w,.05,.26);
  for(let j=0;j<count;j++){
   const x=(j+.5-count/2)*bay,u=bay*(seed%3===1?.89:.82),h=1.68+(seed%4)*.076;
   b(0x393d3a,x,y+1.56,.035,u+.134,h+.12,.092);
   b(tint,x,y+1.56,.084,u,h,.048,'pane');
   b(0xa7a9a2,x,y+1.94,.126,u,.058,.056);
   b(0x9c998a,x,y+1.56-h*.5-.08,.16,u+.23,.105,.381);
   for(let i=1;i<Math.ceil(u/1.02);i++)b(zinc,x-u*.5+i*u/Math.ceil(u/1.02),y+1.56,.128,.048,h,.056);
  }
  if(rail){
   b(shade(metal,.68),0,y+.53,.34,w-.26,.137,.77);
   b(metal,0,y+(grille?2.66:1.58),.697,w-.26,.066,.071);
   const strips=mobile?12:Math.ceil(w/.179);
   for(let j=0;j<=strips;j++)b(metal,(j/strips-.5)*(w-.32),y+(grille?1.59:1.05),.687,.019,grille?2.132:1.064,.026);
   for(const v of (grille?[.74,1.11,1.84,2.08,2.48]:[.67,1.423]))b(metal,0,y+v,.682,w-.28,.033,.029);
  }
  if(grille||seed%4===2){
   b(grille?0x709d87:slate,0,y+2.7,.538,w-.11,.056,1.2,'box',.181);
   for(let j=0;j<5;j++)b(metal,(j/4-.5)*(w-.11),y+2.744,.535,.049,.038,1.213,'box',.181);
  }
  if((seed+f)%3===0){
   const x=a-.777,z=rail?.985:.42;
   b(cream,x,y+.945,z,.925,.631,.472);
   b(0x555858,x-.08,y+.957,z+.241,.513,.045,.514,'round',PI*.5);
   for(let j=-4;j<=4;j++)b(pipe,x-.08,y+.958+.055*j,z+.272,.488,.019,.024);
   for(const i of [-1,1])b(pipe,x+i*.36,y+.61,z*.62,.056,.07,z+.268);
   rod(zinc,new V(x+.461,y+1,z),new V(a-.107,y+.28,.278),.063);
  }
 }
 const x=(seed%2?1:-1)*(a-.13);
 b(0x88897f,x,top*.5,.21,.102,top,.102,'round');
 for(let j=1;j<top;j+=2.27)b(frame,x,j,.207,.126,.064,.132);
}
// Tailored cloth with sag between metal arms and a scalloped valance.
function awning(d,w,base,reach,fall,color,striped,seed){
 const {tile,rod,piece:b}=d,N=mobile?16:Math.ceil(w/.104),edge=base-fall;
 const at=(i,t)=>new V((i/N-.5)*w,base-fall*t-.052*sin(PI*t)-.077*sin(PI*i/N)*t+.012*(i%2),t*reach);
 for(let i=0;i<N;i++){
  const p=at(i,1),q=at(i+1,1),c=striped&&floor(i*18/N)%2?0xbab297:color;
  for(let j=0;j<2;j++)tile(at(i,j*.5),at(i+1,j*.5),at(i+1,(j+1)*.5),at(i,(j+1)*.5),shade(c,.83+.19*rng(i+seed)));
  const tip=j=>.183+.037*sin(j*PI*17/N);
  const A=p.clone().add(new V(0,-tip(i),-.03)),B=q.clone().add(new V(0,-tip(i+1),-.03));
  tile(p,q,B,A,shade(c,.92));
  tile(A,B,B.clone().add(new V(0,-.021,0)),A.clone().add(new V(0,-.021,0)),striped?0xc5b6a2:shade(c,.59));
 }
 b(frame,0,base,.07,w,.117,.16);
 b(0x696a65,0,edge-.101,reach-.083,w,.067,.066);
 for(const s of [-1,1]){
  const x=s*(w*.5-.125);
  rod(frame,new V(x,base-.076,.09),new V(x,edge-.08,reach-.09),.063);
  rod(pipe,new V(x,base-.68,.167),new V(x,edge-.163,reach-.29),.043);
 }
 if(seed%3!==1){
  b(0x777776,0,edge-.103,reach-.473,1.29,.092,.153);
  b(0xfff6d9,0,edge-.164,reach-.483,1.168,.056,.085,'light');
 }
}
function bulb(d,x,y,z,amber=false){
 const {piece:b}=d;
 b(0x282521,x,y+.183,z,.016,.351,.016);
 b(frame,x,y+.019,z,.068,.101,.066,'round');
 if(amber)b(0xfbb751,x,y-.055,z,.245,.154,.245,'orb');
 b(amber?0xffebad:0xedf2e9,x,y-.116,z,.096,.137,.096,'globe');
}
function umbrella(d,x,z,r,edge,c1,c2){
 const {piece:b,tile,rod}=d,n=12;
 const pt=(i,t)=>new V(x+r*t*cos(2*PI*i/n),edge+.418*(1-t*t)+.017*sin(i*4),z+r*t*sin(2*PI*i/n));
 b(0x8d8981,x,(edge+.4)/2,z,.05,edge+.4,.05,'round');
 b(0x454844,x,.137,z,.413,.182,.41,'round');
 b(frame,x,edge+.45,z,.1,.085,.1,'orb');
 for(let j=0;j<n;j++){
  const col=j%4<2?c1:c2;
  const hub=pt(0,0);
  tile(hub,pt(j+1,.49),pt(j,.49),hub,col);
  tile(pt(j,.49),pt(j+1,.49),pt(j+1,1),pt(j,1),shade(col,.86));
  const p=pt(j,1),q=pt(j+1,1);
  tile(p,q,q.clone().setY(edge-.119),p.clone().setY(edge-.119),col);
  rod(pipe,pt(j,1),pt(j,.49),.022);rod(pipe,new V(x,edge-.082,z),pt(j,.49),.021);
 }
}
function table(d,x,z,w,deep,top=.84,tone=zinc){
 const {piece:b}=d;
 b(tone,x,top-.04,z,w,.082,deep,'steel');
 for(const k of [-1,1])for(const j of [-1,1])b(frame,x+k*(w*.5-.07),top*.5,z+j*(deep/2-.065),.044,top,.043);
 b(0x736f66,x,.21,z,w-.07,.047,deep-.115);
 b(shadow,x,.066,z,w*1.05,.027,deep*1.07,'orb');
}
function crate(d,x,y,z,w,type,seed){
 const {piece:b}=d;
 const tray=type===1?0x527049:type===2?0x9f3820:0xad844e;
 b(tray,x,y+.037,z,w,.084,.631);
 for(const k of [-1,1]){
  b(tray,x+w*.49*k,y+.095,z,.025,.172,.64);
  b(tray,x,y+.098,z+.31*k,w,.129,.024);
 }
 const c=[0xbb6635,0xd8b729,0x774027,0xab6843,0x77924c,0xe1b062][type%6];
 if(mobile){b(c,x,y+.136,z,w*.96,.15,.51,'orb');return}
 for(let i=0;i<13;i++){
  const n=seed+i*35,u=x+(i%5-2)*w*.184+.041*rng(n);
  b(shade(c,.69+.58*rng(n)),u,y+.169+floor(i/10)*.094,z+(floor(i/5)-1)*.158+.066*rng(n+1),w*.195,.115,.178,'orb',.32*rng(n+65),1.94*rng(n));
 }
}

// Counters face the street. The rendered shelves, folded shutters, stock,
// lamps and cabinets remain independent of the collision boundary.
function wares(d,w,n,type,x,z,label,skin){
 const {piece:b}=d;const a=w/2;
 if(type==='eat'){
  for(let j=0;j<2;j++){
   const X=x+(j-.5)*w*.5;
   table(d,X,z-.71,1.33,.82,.777);
   for(const l of [-1,1])for(const r of [-1,1]){
    const u=X+l*.35,v=z-.696+r*.682;
    b(0x863329,u,.446,v,.37,.076,.375,'round');
    for(const s of [-1,1])b(0x6b2521,u+s*.122,.239,v,.062,.432,.232);
   }
   for(let p=0;p<3;p++)b([0x812e1e,zinc,0xb4905c][p],X-.23+p*.102,.89,z-.72,.089,.214,.091,'round');
  }
  return;
 }
 if(type==='cloth'){
  const x1=x-.24;
  b(frame,x1,1.68,z,w*.85,.04,.04,'steel');
  for(const x2 of [-1,1])b(pipe,x1+x2*w*.417,.91,z,.054,1.65,.062);
  const colors=[0x373739,0x444e54,0x2b3541,0x274c4d,0x563b3b,0x6c4832,0x594b60];
  for(let j=0;j<23;j++){
   const v=x1+(j/22-.5)*w*.78;
   b(colors[j%7],v,1.052,z,.112,.83+.26*rng(j),.53,'box',0,-.44);
   b(zinc,v,1.583,z,.011,.169,.02);
   b(cream,v,1.422,z+.25,.065,.122,.023);
  }
  board(d,x1,1.895,z,.998,.409,label,0);
  return;
 }
 if(type==='chill'){
  b(shadow,x,.196,z,w,.21,.81);
  b(chrome,x,.605,z,w,.733,.91,'steel');
  b(0x465350,x,.987,z,w-.17,.071,.73,'pane');
  for(let i=-2;i<=2;i++)b(zinc,x+i*w*.189,1.035,z,.057,.04,.825,'steel');
  board(d,x,.619,z+.486,w-.141,.56,label,skin);return;
 }
 table(d,x,z,w,.827,.878,(n%3===1?0x926448:chrome));
 const drape=n%3===0||type==='juice';
 if(drape){
  b([0x2d6e78,0x9f4232,0xaf6f39,0xb9a46b][n%4],x,.484,z+.405,w-.06,.748,.039);
  for(let j=0;j<6;j++)b(shade(cream,.72+.14*rng(j)),x-w*.453+j*w*.18,.471,z+.43,.015,.704,.02);
 }
 if(type==='oven'){
  b(slate,x,.496,z,w-.12,.664,.781,'steel');
  for(let j=0;j<3;j++){
   const X=x+(j-1)*w*.297;
   const count=1+floor(rng(n+j)*3),r=min(.65,w*.28);
   for(let r0=0;r0<count;r0++){
    b(n%2?0x977048:zinc,X,.981+r0*.206,z,r,.204,r,'round');
    b(n%2?0xb58e58:chrome,X,1.072+r0*.206,z,r+.025,.038,r+.025,'round');
   }
   b(frame,X,.93+count*.206,z,.098,.083,.107);
  }
 }else if(type==='fruit'||type==='snack'){
  for(let j=0;j<3;j++){
   const X=x+(j-1)*w*.323;
   crate(d,X,.889,z,w*.307,(j+2*n)%6,n+j);
   b(0x413a2f,X+.087,1.233,z-.062,.012,.501,.018);
   b(n%2?0xeddfb6:0xe4b142,X+.08,1.42,z-.06,.243,.14,.025,'box',-.159,.137*sin(j));
   b(0x853428,X+.08,1.428,z-.04,.12,.022,.026);
  }
 }else if(type==='jars'||type==='juice'){
  for(let j=0;j<9;j++){
   const h=.19+.08*rng(j+n);
   const X=x+(j-4)*(w-.21)/9;
   for(let l=0;l<2;l++){
    b([0x86632e,0xd59b44,0x9f512a,0x734639,0xe1ba67][(j+2*l)%5],X,.91+h*.5,z+l*.23,.196,h,.191,'round');
    b([0xb72519,0xeecb38,0x709341][(j+l)%3],X,.91+h,z+l*.23,.198,.037,.201,'round');
    b(cream,X,1.012,z+l*.23+.087,.105,.083,.013);
   }
  }
 }else{
  for(const l of [-1,1]){
   for(const t of [0,.384])b(pipe,x+l*(a-.024),1.268,z+t,.051,.792,.044,'steel');
  }
  for(const y of [1.201,1.627])b(zinc,x,y,z,w,.043,.797,'steel');
  b(0x9bb3b9,x,1.26,z+.407,w,.723,.018,'glass');
  for(let row=0;row<2;row++)for(let j=0;j<6;j++){
   const X=x+(j-2.5)*(w-.21)/6;
   b([0xc38441,0xeadaaf,0xb17b47,0x754426][(row+n+j)%4],X,.982+row*.343,z+.203,.297,.153,.249,'orb',0,rng(n+j)*.65);
  }
 }
 if(n%4===0||type==='juice')board(d,x,.574,z+.448,w*.905,.498,label,skin);
}
function shutter(d,x,z,w,h,c){
 const {piece:b}=d;
 b(0x323434,x,h/2,z-.04,w,h+.08,.119);
 b(c,x,h*.5,z+.012,w-.076,h-.09,.047,'steel');
 for(let i=0;i<h/.109;i++)b(shade(c,.528),x,.108+i*.108,z+.042,w-.086,.016,.018);
 b(frame,x,.158,z+.064,w,.073,.07);
 b(shade(c,.78),x,h+.09,z,w+.139,.267,.428,'steel');
}
function fold(d,x,z,w,tone){
 const {piece:b}=d;
 b(tone,x,.577,z,w,.846,.89);
 b(0xc1b39b,x,1.019,z,w+.051,.039,.917);
 for(let i=0;i<13;i++)b([0xaa3931,0xdda940,0x437052][i%3],x,1.05,z+(i-6)*.068,w,.044,.066);
}
function bay(d,street,k,start,end,n,spec){
 const [floors,tone,can,type,label='',skin=0,tag='',depth=4.94]=spec;
 const {piece:b,rod}=d,mid=(start+end)*.5,site=street(mid),w=end-start+.027,a=w*.5;
 const p=site.side(k*depth),y0=3.33+.092*(n%4);
 d.face(p,site.yaw-k*PI/2);
 const pillar=n%2?.252:.364;
 upper(d,w,y0,floors,tone,n,can===grass||n%7===0);
 b(shade(tone,.55),0,1.39,-4.161,w,5.408,1.28);
 b(shadow,0,2.76,-1.587,w-.084,.891,3.63);
 b(0x252422,0,1.12,-3.463,w-.24,2.897,.269);
 const reach=depth-(2.31+.75*rng(n+2)),width=w-.07;
 const shadeFront=depth-(1.718+.862*rng(n));
 const edge=depth-2.958;
 b(shade(tone,.78),0,-.529,(edge-3.68)*.5,w,1.27,edge+3.68,'ceramic');
 b(0x77756b,0,.069,edge+.063,w,.155,.157);
 b(0x4f504a,0,.029,edge+.14,w,.083,.037);
 for(const s of [-1,1]){
  const X=s*(a-.087);
  b(shade(tone,.81),X,1.51,-1.803,.169,3.81,3.83,'ceramic');
  b(tone,s*(a-pillar/2),1.451,.067,pillar,3.71,.484,'ceramic');
  b(0x5c5751,s*(a-pillar/2),.41,.079,pillar+.041,.788,.513);
 }
 b(0x47423c,0,2.971,-1.064,w-.16,.181,2.79);
 b(0xffedd0,.25,2.831,-.369,1.26,.058,.108,'light');
 b(0x303433,0,2.948,.16,w,.231,.57);
 if(type==='closed'){
  shutter(d,0,-.113,w-.56,2.789,n%2?0x898983:0x536572);
  if(n%3===1)fold(d,-a*.31,.947,1.32,0x805c42);
 }else{
  if(n%3===0||type==='eat'){
   const nDoors=4;
   for(let j=0;j<nDoors;j++){
    const u=(j-1.5)*(w-.58)/nDoors;
    b(0x354043,u,1.335,-2.563,(w-.58)/nDoors,.89*2.67,.108,'pane');
    b(0x54443b,u+(w-.58)/8,1.334,-2.477,.075,2.63,.091);
   }
   b(0x624835,0,.927,-2.479,w-.583,.097,.09);
  }else{
   for(let j=0;j<3;j++){
    const y=.715+j*.562;
    b(0x655241,0,y,-2.59,w-.54,.08,.67);
    for(let i=0;i<8;i++){
     const X=(i-3.5)*(w-.89)/8,H=.211+.224*rng(i+j*n);
     b([0xa48959,0x7d3b30,0xb8a570,0x4b6962,0xb3b097][(n+j+i)%5],X,y+H/2+.056,-2.46,.23,H,.24);
    }
   }
  }
  const W=min(w-.965,(type==='eat'?4.75:type==='cloth'?2.74:2.192+rng(n+4)*1.39));
  const x=(a-.48-W*.5)*(n%2?-.94:.93);
  const front=depth-3.17-.619*rng(n);
  wares(d,w<4.6?min(W,3.25):W,n,type,x,front,label,skin);
  peopleAndFittings(d,n,x,front,W,type,k,w,board);
  if(type==='snack'||type==='fruit'||type==='juice'){
   for(let i=0;i<3;i++)bulb(d,x+(i-1)*W*.345,2.423+.025*sin(i),front+.073,n%2===1);
  }
  if(type==='snack'){
   fold(d,x*.44,-.646,W*.84,0x68362a);
   for(let i=0;i<8;i++)b([0xe5cf9c,0xb47842,0xac7850,0x715f49][i%4],x*.44+W*.086*(i-3.5),1.264,-.378,.213,.398,.158);
  }
  if(type!=='cloth'&&label){
   const h=n%4===2?.477:.594;
   const horizontal=type!=='chill'||n%2===1;
   if(horizontal)board(d,0,2.576,.36,min(w-.67,tag?4.697:3.71),h,label,skin,tag);
   if(n%4===1||type==='chill'){
    const X=k*(a-.462),z1=reach-.22;
    b(frame,X,2.678,z1*.46,.045,.05,z1);
    b(frame,X,2.459,z1,.042,.466,.052);
    board(d,X,2.168,z1,1.319,.449,label,skin,'',k*PI*.45);
   }
  }
  if(w>5.36&&type!=='eat'&&type!=='cloth'){
   const u=x>0?-a+.919:a-.919;
   if(n%2===1)fold(d,u,front-.162,1.027,0xb99768);
   else for(let j=0;j<3;j++){
    const y=.244+j*.239;
    b([0xa74232,0x676e61,0x33636e][j],u,y,front-.221,.826,.226,.568);
    b(shadow,u,y+.034,front+.065,.255,.048,.024);
   }
  }
 }
 awning(d,width,y0+.102,shadeFront,.361+.292*rng(n+11),can,n%4===0||n===1||n===22,n);
 if(n%5===2&&label){
  const u=k*(a-.386);
  for(const y of [3.92,5.16])b(frame,u,y,1.042,.052,.058,2.201);
  board(d,u,4.536,1.926,.615,1.951,label.slice(0,6),skin,'',k*PI*.5);
 }
 // The awning may extend past the kerb, but all stall furniture and collision
 // edges stay on the raised apron. Wet road reflections see the real underside.
 d.wall(0,edge-.05,w-.128);
 if(n%5===0){
  const u=a-.48;
  b(0x5d7066,u,1.895,.331,.341,.634,.197);
  b(pipe,u,2.604,.298,.045,.828,.053);
  b(cream,u,1.984,.437,.207,.12,.03);
 }
}

// The market separates from the uphill arm at a pale, rounded, banded corner.
function entrance(d,street,at){
 const {piece:b,tile,rod}=d;
 const site=street(-100);
 d.face(site.p,site.yaw);
 const x=-5.19,z=11.873,r=2.16,h=12.713;
 const arc=(i,y,ext=0)=>new V(x-r+(r+ext)*cos(i*PI/20),y,z-r+(r+ext)*sin(i*PI/20));
 const floorY=[3.364,6.43,9.51];
 b(0xacaea8,x-6.348,h*.5-.3,z-7.3,12.64,h+.6,9.8,'ceramic');
 b(0x85827c,x-4.79,-.38,z-5.19,11.92,.926,12.83,'slab');
 // Stop the raised shop apron at the corner. A slim tapered toe follows
 // the carriageway, so that the triangular piece under the eave has no turf.
 d.face(new V(),0);
 for(let s=32615;s<32632;s+=.5){
  const ledge=(s,x,h)=>{
   const t=at(s),p=t.side(-t.edge-x);
   p.y+=h;
   return p;
  };
  const wide=min(2.96,.12+(s-32615)*.879);
  const a=ledge(s,-.06,-.004),b0=ledge(s+.5,-.06,-.004);
  tile(a,b0,ledge(s+.5,wide,.068),ledge(s,wide,.068),s%1===0?0x847e75:0x7f7a70);
 }
 d.face(site.p,site.yaw);
 b(0xbdbdb3,x-8.64,h*.5-.18,z-5.934,12.88,h+.36,11.839,'ceramic');
 for(let i=0;i<10;i++){
  const strip=(l,u,c,t=0)=>tile(arc(i,l,t),arc(i,u,t),arc(i+1,u,t),arc(i+1,l,t),c);
  strip(-.7,h,0xb6b9b5);strip(.21,2.91,0x484640,.037);
  for(const y of [...floorY,h]){
   strip(y-.246,y+.285,0xc59d91,.062);
   strip(y-.335,y-.239,0x807b76,.076);
  }
 }
 b(slate,x-6.36,h+.224,z-5.88,8,.59,7.67);b(0x8b928c,x-9.82,h+1.53,z-7.41,4.87,3.043,3.61,'ceramic');
 for(const side of [0,1]){
  const width=side?9.96:12.91;
  const base=side?site.side(x,z-r-width/2):site.side(x-r-width/2,z);
  d.face(base,site.yaw+side*PI/2);
  b(0xc1c0b9,0,7.9,-.085,width,9.771,.187,'ceramic');
  for(const y of [...floorY,h]){
   b(0xc8a397,0,y,.031,width,.539,.125,'ceramic');
   b(0x827b79,0,y-.286,.05,width,.087,.183);
   if(y===h)continue;
   for(let j=0;j<4;j++){
    const X=(j-1.5)*width*.25,w=(side?1.88:1.68);
    b(0x6c6d68,X,y+1.53,.084,w+.13,2.061,.125);
    b(y===9.51?0x384746:0x53776e,X,y+1.547,.155,w,1.961,.063,'pane');
    for(const l of [-1,0,1])b(pipe,X+l*w*.492,y+1.548,.197,.049,1.989,.041);
    b(zinc,X,y+1.974,.201,w,.05,.043);
    b(0xe0d8c6,X,y+.534,.177,w+.19,.1,.382);
   }
  }
  if(!side)for(let i=0;i<4;i++){
   const u=(i-1.5)*width/4;
   b(0x968980,u,1.15,.058,width/4,3.89,.136,'ceramic');
   b(0x464842,u,1.41,.179,2.11,1.53,.097,'pane');
   b(zinc,u,1.39,.242,.067,1.59,.08);
  }
  if(side){
   shutter(d,1.433,.012,4.67,2.731,0x888784);
   b(0x392f29,-2.78,1.39,.127,3.91,3.387,.317);
   b(0xb8ac93,-2.76,.635,.44,3.995,1.006,.603,'ceramic');
   for(let j=0;j<14;j++)b(0xa49c87,-4.64+j*.29,1.96,.31,.028,1.68,.044);
   awning(d,width,3.35,1.751,.39,cobalt,false,8);
  }
 }
 d.face(site.side(x-1.126,z-.579),site.yaw+.694);
 b(0x362c29,0,1.422,.18,2.63,2.81,.253);
 b(0xd0c2a8,0,.531,.459,2.677,.976,.646,'ceramic');
 awning(d,3.355,3.27,1.714,.537,0x346353,false,8);
 for(let j=-2;j<=2;j++)bulb(d,j*.54,2.39,.973,true);
 for(let j=0;j<4;j++)crate(d,(j-1.5)*.657,1.026,.653,.61,j+2,j*71);
 b(0x704739,0,1.119,.905,2.675,.094,.071);
 b(0x8c3a2d,0,2.001,.31,2.462,.336,.093);
 board(d,0,1.987,.392,1.88,.329,'金山番薯',1);
 // Sheet roof and blue shutters, below the wire bundle on the inside of the bend.
 for(const [i,m] of [32587.5,32592.5,32597.5,32602.5,32607.2,32611.65,32616.2,32620.6].entries()){
  const t=at(m);
  d.face(t.side(t.edge+2.46),t.yaw-PI/2);
  const W=i<4?5.14:4.61;
  b(i<3?0x909492:0xb2afa4,0,1.884,-2.502,W,5.408,5.09,'ceramic');
  b(0x928f88,0,4.556,-2.42,W,.145,5.67,'box',.033);
  for(let j=0;j<24;j++)b(slate,(j/24-.48)*W,4.024,.063,.019,1.069,.046);
  if(i<5)shutter(d,0,.07,W-.32,3.011,[0x425867,0x899699,0x3c5363,0x274970,0x203c63][i]);
  else{
   b(0x26211e,0,1.389,.138,W-.277,3.002,.222);
   b(shade(frame,.71),0,1.201,.56,W-.532,2.343,.34);
   for(let j=0;j<10;j++){
    const X=(j-4.5)*(W-.73)/10,y=1.886+.113*sin(j*2);
    const c=[0x995e39,0xba7d44,0x9e3525,0xdaa259][(i+j)%4];
    b(c,X,y,.866,.221,.387,.192,'orb');
    b(0xc09c73,X,y+.221,.866,.082,.164,.105);
    for(let r=0;r<3;r++)b(0x9c653c,X,y-.083+r*.071,.872,.243,.018,.206,'round');
    b(zinc,X,2.421,.876,.012,.932,.013);
   }
   b(0xa38162,0,1.063,1.485,W-.858,.104,.829);
   for(let j=0;j<4;j++)crate(d,(j-1.5)*.88,1.131,1.456,.873,(j+i)%6,j*i);
   fold(d,.1,1.315,W-.937,[0x53675a,0x80382d,0x646458][i-5]);
   if(i!==6)board(d,0,.642,1.798,2.078,.559,i===5?'當季水果':'金山地瓜',i===5?3:1);
  }
  awning(d,W,3.47,2.268,.408,i<5?0x909699:i===5?0x454349:0x2e614b,i===6,i);
  b(0x79756e,0,-.295,1.24,W,.818,2.544);
  d.wall(0,1.83,W-.24);
 }
 for(const [i,m] of [32585,32592,32599,32606,32611].entries()){
  const t=at(m);d.face(t.side(-t.edge-1.855),t.yaw+PI/2);
  b(0x7a7972,0,-.161,-.03,7.009,1.045,2.648);
  b(0x737168,0,.455,.282,6.975,.943,.474);
  for(let j=0;j<10;j++){
   const X=(j-4.5)*.699;
   b(0xa9a28e,X,1.36,.259,.118,.97,.169);
   b(cream,X,1.811,.26,.129,.124,.175,'orb');
  }
  b(cream,0,1.614,.254,7.014,.098,.144);
  if(i===2||i===3){
   b(0x39534d,0,.694,.984,1.569,1.284,.859,'steel');
   for(const l of [-1,0,1])b(0x547064,l*.491,.71,1.436,.459,1.016,.058);
  }
 }
 const pole=at(32602);
 d.face(pole.p,pole.yaw);
 for(const k of [-1,1]){
  const X=k*(pole.edge+.346);
  b(pipe,X,3.486,0,.16,7.424,.16,'round');
  rod(pipe,new V(X,6.768,0),new V(X*.689,7.155,0),.143);
  rod(pipe,new V(X*.689,7.155,0),new V(.09,7.155,0),.139);
  b(shadow,X*.546,6.518,0,.522,1.377,.309);
  for(let j=0;j<3;j++){
   b(0x2a2c29,X*.546,6.91-j*.391,.193,.349,.128,.344,'wheel',PI/2);
   b([0x712e28,0x594227,0x356158][j],X*.546,6.91-j*.391,.263,.271,.03,.27,'wheel',PI/2);
  }
 }
 board(d,-.89,6.671,.19,2.355,.827,'金包里街',5,'Jinbaoli St.');
}
// Left and right are independent runs. The break on the right is the
// mapped market side alley. Beyond the endpoint geometry continues around
// the shallow bend without moving the player's route or destination.
const left=[
 [-101.98,3,0xc7beb0,sage,'closed'],
 [-96.93,3,0xc1c4bf,grass,'closed'],
 [-90.35,4,cream,grass,'chill','金山地瓜',2],
 [-85.91,3,0xc5a598,green,'fruit','果乾',0],
 [-80.78,3,0xb1aea3,grass,'cloth','手套',0],
 [-75.54,3,0xc8baa7,ash,'closed'],
 [-70.64,2,0x978677,green,'jars','老街名產',1],
 [-64.39,3,0xc0a292,slate,'snack','台灣黑糖',2,'養 生 系 列'],
 [-59.66,2,clay,plum,'oven','手工肉包',0],
 [-54.77,3,cream,grass,'jars','穀粉｜果乾｜杏仁｜黑糖',0],
 [-48.05,3,0xb7b197,green,'juice','檸檬汁',1,'新鮮現榨'],
 [-43.09,2,0xa38a78,green,'closed'],
 [-38.26,3,cream,grass,'snack','張媽媽小舖',1,'地瓜餅　地瓜酥　傳統點心'],
 [-32.08,3,0xafa696,cyan,'fruit','番薯',2],
 [-27.56,2,0xa2a08b,0xb89e49,'oven','鮮蚵豆腐之家',2,'麵　飯　小吃'],
 [-19.35],[-6.25,3,0x9c5849,ash,'juice','青草茶',5],
 [-.46,3,brick,0x90483a,'oven','鴨肉',0],
 [5.55,2,clay,ash,'chill','雪豹冰城',7],
 [10.62,3,cream,grass,'closed'],
 [16.15,3,cream,green,'snack','麻粩',1],
 [22.1,3,0x938e87,slate,'closed'],[28.5]
];
const right=[
 [-106.1,1,0xb7b8b2,ash,'case','金包里本舖',1,'金山名產　蕃薯製品'],
 [-99.6,1,cream,0x504842,'snack','地瓜乳酪蛋糕',0],
 [-94.18,2,clay,cobalt,'case','花生糖',2],[-89.26,3,0xa29a8b,grass,'closed'],
 [-83.21,3,0xb19e81,grass,'juice','愛玉',0],
 [-78.73,3,cream,cobalt,'closed'],[-73.05,3,clay,green,'fruit','金山甘藷',6],
 [-67.14,3,0xa79380,slate,'oven','早餐',0],
 [-61.72,3,cream,cyan,'case','手作糕餅',3],
 [-56.01,3,0xb58072,plum,'jars','黑糖薑母茶',1,'原味　桂圓　紅棗'],
 [-50.21,3,0xb78072,green,'eat','小吃',2],
 [-43.79,3,0xb88072,green,'eat','',1],
 [-38.09,3,0xb78072,coral,'eat','',0],
 [-32.72,2,slate,ash,'jars','古早味｜花生糖｜芝麻酥｜杏仁酥｜南瓜酥',0],
 [-26.26,2,cream,slate,'chill','冰　棒',1],
 [-21.75,2,cream,cobalt,'jars','花生糖',0,'芝麻　杏仁　南瓜'],
 [-16.64,2,cream,green,'eat','用餐區',1],
 [-12.52],[-5.49,2,brick,coral,'eat','鴨肉用餐區',1],
 [.48,3,cream,grass,'oven','烤玉米',2],[6.58,2,clay,plum,'case','芋圓',3],
 [11.94,2,brick,ash,'closed'],[17.1,2,clay,green,'juice','甘蔗汁',1],
 [22.16,3,0xb6ada5,sage,'closed'],[28.5]
];

function templeCourt(d,street){
 const {piece:b}=d,ref=street(-12.8);
 d.face(ref.side(-7.4),ref.yaw+PI/2);
 b(0x817c70,0,-.273,-.162,13.093,.664,9.35,'slab');
 for(const k of [-1,1]){
  b(0x9b5546,k*5.773,1.78,-2.356,1.383,5.476,5.774,'ceramic');
  b(0x906252,k*6.576,2.94,-3.661,1.447,8.94,7.699,'ceramic');
  b(brick,k*5.915,1.361,2.084,.572,3.914,3.662,'ceramic');
  b(slate,k*5.26,3.87,1.22,2.267,.122,5.456,'box',.143);
 }
 for(const s of [-1,1]){
  const X=s*3.458;
  table(d,X,2.977,3.25,.877);
  b(0x868782,X,.512,3.309,3.082,.639,.153,'steel');
  for(let j=0;j<8;j++){
   for(let k=0;k<2;k++){
    const x=X+(j-3.5)*.36,z=2.858+.321*k;
    b(0xe5e3ce,x,.884,z,.311,.069,.311,'wheel');
    b([0xb78d53,0x925239,0x728b49,0xe2bd7c][(j+3*k)%4],x,.934,z,.231,.086,.215,'orb');
   }
  }
  for(const k of [-1,1])b(chrome,X+k*1.59,1.22,3.34,.035,.839,.05,'steel');
  b(chrome,X,1.604,3.036,3.248,.051,.791,'steel');
  b(0xb8dce3,X,1.259,3.353,3.137,.603,.016,'glass');
  b(0xf6f3de,X,1.554,2.964,1.58,.037,.056,'light');
  umbrella(d,X-.2,2.321,1.993,s===1?2.66:2.485,s===1?0x493b6b:0xb92c45,s===1?0x4c4778:0x8d2432);
  board(d,X+s*.985,1.667,3.508,.444,1.244,s===1?'請至對面':'鴨肉',1);
  peopleAndFittings(d,s>0?82:83,X,2.977,3.25,'platter',s,9.97,board);
  d.wall(X,3.45,3.13);
 }
 b(0x967058,-.09,.064,3.047,1.143,.044,1.183);
 b(0x544941,-.09,.101,3.047,.674,.029,.674,'wheel');
 for(let j=0;j<4;j++){
  b(frame,1.22,1.06-j*.291,1.59,.951,.067,.553,'steel');
  b(cream,1.22,1.197-j*.291,1.59,.45,.181,.45,'wheel');
 }
 for(const x of [.804,1.642])b(zinc,x,.75,1.624,.057,1.417,.066);
 for(const k of [-1,1]){
  const X=k*4.823;
  b(0x656666,X,1.239,1.074,1.258,2.438,1.09,'steel');
  b(slate,X,2.628,1,1.023,.573,.903);
  b(zinc,X,2.93,1,.484,.462,.476,'wheel');
 }
 guangan(d,street);
}
export function marketStreet(d,street,at){
 entrance(d,street,at);
 for(const [k,rows] of [[-1,left],[1,right]]){
  for(let i=0;i<rows.length-1;i++){
   const [start,...spec]=rows[i];
   if(spec.length)bay(d,street,k,start,rows[i+1][0],(k<0?1:22)+i,spec);
  }
 }
 templeCourt(d,street);
 const {piece:b,rod}=d;
 // Short return kerbs and covered drain channels at the cross passage.
 d.face(new V(),0);
 for(const [lo,hi] of [[-13.75,-10.92],[-6.5,-4.62]]){
  for(let j=0;j<8;j++){
   const toe=(i,x)=>{
    const q=street(lo+(hi-lo)*i/8),p=q.side(x);
    p.y+=x<3?.002:.027;return p;
   };
   d.tile(toe(j,2.9),toe(j+1,2.9),toe(j+1,6.97),toe(j,6.97),j%2?0x706e65:0x77746c);
  }
 }
 for(const [s,k] of [[-92,-1],[-69,1],[-45,-1],[-40.9,-1],[-27,1],[-6.97,-1],[2.86,1]]){
  const u=street(s),p=u.side(k*3.516);
  d.face(p,u.yaw);
  for(let i=0;i<3;i++){
   const r=.149+.024*i,x=k*(.069+i*.122),z=(i-1)*.388;
   b([0x804434,0x7f6655,0x676053][i],x,.274,z,2*r,.316,2*r,'wheel');
   b(0x363620,x,.441,z,1.94*r,.036,1.94*r,'round');
   for(let j=0;j<14;j++){
    const phi=j*2.4+i,H=.183+rng(j+3*i)*.461;
    const a=new V(x,.427,z),tip=new V(x+.179*cos(phi),.47+H,z+.193*sin(phi));
    const mid=new V(x+.066*cos(phi),.462+H*.773,z+.083*sin(phi));
    const side=new V(.056*sin(phi),0,-.056*cos(phi));
    d.tile(a,mid.clone().sub(side),tip,mid.clone().add(side),[0x466339,0x668349,0x3e643a,0x486543][j%4]);
   }
  }
 }
 for(const [s,k,r,c,p] of [[-32,-1,1.18,coral,plum],[-23,1,1.36,0x237188,0x5e476f],[-17.15,-1,1.41,coral,0x93434d],[-14.74,1,1.04,0xa14535,0xe2b532],[-3,1,1.24,cobalt,plum],[3,-1,1.37,coral,ash],[6,1,1.12,sage,0xce7f3b],[10,-1,1.32,green,plum]]){
  const u=street(s);d.face(u.side(k*3.339),u.yaw);
  umbrella(d,0,0,r,2.528+.17*sin(s),c,p);
 }
 for(const [s,k] of [[-78,1],[-61.88,-1],[-45,1],[-24.96,-1]]){
  const u=street(s),p=u.side(k*3.56);p.y+=.13;
  d.face(p,u.yaw+k*.29);
  b(shadow,0,.012,0,.544,.019,1.655,'orb');
  d.vehicle('scooter',s===-24.96?0xb4a790:0x35424a);
 }
 // Utility drops along the facades and sagging branch lines above the tarps.
 d.face(new V(),0);
 for(const k of [-1,1]){
  for(let j=0;j<3;j++){
   let last;
   for(let i=0;i<=97;i++){
    const u=street(-99+1.17*i),p=u.side(k*(3.88+j*.11));
    p.y+=4.093+j*.132+.051*cos(i*.71)+.133*cos(i*.514);
    if(last)rod(shadow,last,p,.018+j*.004,'rib');
    last=p;
   }
  }
 }
 for(const [s,dy] of [[-98,6.9],[-71,7.364],[-46,5.2],[-22,6.3],[-9,7.99],[6,6.39]]){
  const u=street(s);d.face(u.p,u.yaw);
  for(let k=0;k<2;k++){
   const pt=t=>new V((t-.5)*10.6,dy+.176*k-(.589+.316*k)*sin(t*PI),t*(1.037+k*.369));
   for(let j=0;j<12;j++)rod(shadow,pt(j/12),pt((j+1)/12),.023,'rib');
  }
 }
 const end=street(0);d.face(end.p,end.yaw);
 b(0x5c5e60,0,-.362,-16,6.29,.692,32.03);
 for(let j=0;j<71;j++){
  for(let l=-4;l<=4;l++){
   const x=l*.736+(j%2)*.287;
   b(shade(0x636569,.72+.36*rng(j*67+l)),x,-.041,-.212-j*.429,.731,.088,.424);
  }
 }
 for(const y of [4.344,5.02]){
  rod(pipe,new V(-5,y,-20),new V(5,y,-20),.071);
  rod(frame,new V(-4,y,-25),new V(4,y+.22,-25),.057);
 }
 for(const k of [-1,1]){
  for(const [i,t] of [12.5,17.1,21.8,26.43].entries()){
   d.face(end.side(k*3.965,-t),end.yaw-k*PI*.5);
   awning(d,4.77,3.761+.14*(i%2),3.17+.34*(i%2),.593,[0x41545b,sage,plum,clay][(i+(k===1?1:0))%4],i===3,6+i);
   if(i>0)board(d,-1.61,2.301,2.097,1.56,.49,['','甘藷','茶飲','手工點心'][i],(i+1)*2-1,'',k*1.48);
  }
 }
 d.face(end.p,end.yaw);
 b(0x414842,.118,3.316,-28.902,7.706,.319,3.91,'box',.082);
 b(0x363028,.106,1.384,-29.063,6.18,3.616,.231);
 for(let j=0;j<4;j++){
  b(0xefd5a3,j*1.467-2.202,2.747,-28.88,.58,.06,.096,'light');
  b(0x65524b,j*1.467-2.202,.71,-28.42,1.317,1.429,1.31);
 }
 for(let j=0;j<=13;j++){
  const p=street(2.36*j);
  for(const k of [-1,1]){
   d.face(p.side(k*2.908),p.yaw);
   b(0x514e42,0,.019,0,.24,.038,2.358);
  }
 }
 d.face(end.p,end.yaw);
 d.wall(0,-24,8.64);
 // Retain the original termination distance without putting a monument across the lane.
 for(let k=-2;k<=2;k++){
  b(0x6b6e68,k*1.037,.333,-24,.174,.693,.174,'wheel');
  b(0xd9b671,k*1.037,.599,-24,.182,.076,.182,'wheel');
 }
}
