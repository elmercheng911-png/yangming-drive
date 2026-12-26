// Local metre geometry. Floor plates follow the OSM boundary, including
// setbacks and non-rectangular rear wings. Facade details are reconstructions.
import * as T from '../vendor/three.module.min.js';
import {branchClear} from './branch-space.js';
import {lots} from './zhishanLots.js';

const V=T.Vector3,{abs,min,max,ceil,round,hypot,PI}=Math;
const sill=0xc7c3b5,steel=0x777b78,iron=0x343638,cream=0xe2ddca;
const tile=[0xbaa994,0xc6b79e,0xd1c8b7,0xb1b4ab,0xc3b7ad,0xb4907e,0xd4c7af];
const panes=[0x3b5259,0x2a4047,0x546163,0x232e33,0x334548,0x485956];

function edge(p,i,y){
 const [x,z]=p[i],[a,b]=p[(i+1)%p.length];
 // Reversing the CCW edge makes +Z point out onto the street.
 return {centre:new V((x+a)/2,y,(z+b)/2),yaw:Math.atan2(b-z,x-a),w:hypot(x-a,z-b)};
}
function deck(d,points,y,tone){
 d.face(new V(),0);
 const outline=points.map(p=>new T.Vector2(...p)),v=points.map(([x,z])=>new V(x,y,z));
 for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline,[]))d.tile(v[c],v[b],v[a],v[a],tone);
}
function windowBay({piece},x,y,w,h,seed,detail,trim=iron){
 piece(trim,x,y,.035,w,h,.113);
 piece(panes[seed%panes.length],x,y,.099,w-.13,h-.124,.033,'pane');
 if(!detail)return;
 const split=x+w*(seed%4===0?.146:0);
 piece(steel,split,y,.145,.047,h,.073);
 piece(trim,x,y+h*.28,.146,w,.044,.074);
 piece(sill,x,y-h/2,.143,w+.1,.085,.289);
 for(const s of [-1,1]){
  piece(steel,x+s*(w/2-.026),y,.139,.043,h,.065,'steel');
  piece(0x242a2b,x+s*(w/2-.056),y,.138,.014,h,.026);
 }
 piece(0x535b5c,x,y-h/2-.055,.093,w+.013,.029,.182);
 piece(0xadac9e,x,y+h/2,.118,w+.049,.065,.226);
 if(seed%3===1){
  piece(0xb8b297,x-w*.347,y-h*.1,.122,w*.21,h*.68,.015);
  for(let j=0;j<3;j++)piece(0x8e8b7d,x-w*(.43-j*.067),y-h*.1,.135,.019,h*.68,.019);
 }
 if(seed%7===1)piece(0xe8d5a8,x+w*.24,y+h*.342,.122,w*.35,.052,.015,'light');
}
function compressor({piece},x,y){
 piece(0xcac5b7,x,y,.293,.819,.547,.428);
 piece(iron,x-.089,y,.507,.419,.042,.419,'round',PI/2);
 for(let i=-3;i<=3;i++)piece(steel,x-.09,y+i*.053,.537,.424,.018,.019);
 for(const k of [-1,1])piece(0x545553,x+k*.27,y-.29,.27,.055,.057,.533);
 piece(0x556c82,x+.264,y+.16,.514,.185,.061,.018);
}
function balcony({piece},x,y,w,depth){
 piece(0xaa9d8b,x,y+.104,depth*.46,w,.193,depth);
 piece(sill,x,y+.213,depth*.97,w,.11,.124);
 piece(iron,x,y+1.194,depth*.97,w,.072,.076);
 piece(0x51706f,x,y+.67,depth*.97,w,.783,.05,'glass');
 const n=ceil(w/.374);
 for(let j=0;j<=n;j++)piece(steel,x+w*(j/n-.5),y+.714,depth*.97,.037,.976,.041);
 for(const k of [-1,1])piece(steel,x+k*w*.5,y+1.173,depth*.485,.063,.065,depth);
}
function roller({piece},x,y,w,h){
 piece(0x3a3b36,x,y,.093,w,h,.139);
 piece(0x848683,x,y,.183,w-.19,h-.12,.058);
 for(let j=.147;j<h-.03;j+=.152)piece(0x5d615b,x,y-h/2+j,.22,w-.19,.019,.023);
 piece(0x51534c,x,y+.48*h,.235,w+.047,.169,.374);
 for(const s of [-1,1]){
  piece(0x696b67,x+s*(w*.5-.049),y,.185,.112,h,.174,'steel');
  piece(0x9d9f94,x+s*(w*.5-.056),y,.269,.047,h,.034,'steel');
  piece(0x343936,x+s*w*.149,y-h*.5+.166,.246,.267,.058,.079);
 }
 piece(0x737976,x,y-h*.5+.052,.189,w,.087,.144,'steel');
}
function tank({piece},x,z,y){
 for(const k of [-1,1])piece(iron,x+.44*k,y+.25,z,.095,.51,.75);
 piece(0xadada2,x,y+1.26,z,1.52,1.62,1.52,'round');
 for(let j=0;j<5;j++)piece(0x777b76,x,y+.52+.361*j,z,1.551,.091,1.551,'round');
 piece(0xc0bdb4,x,y+2.103,z,.56,.141,.56,'round');
}

// A roofed garden walk is open underneath, including the polygonal bends.
function garden(d,p,front,y,id){
 const {piece,rod}=d;
 if(id===783086393){
  deck(d,p,y+3.13,0x49645b);
  for(let i=0;i<p.length;i++){
   const {centre,yaw,w}=edge(p,i,y);
   d.face(centre,yaw);piece(0x32584b,0,3.03,0,w+.04,.217,.14);
   const n=ceil(w/4.6);
   for(let j=0;j<n;j++)piece(0x843c29,(j/n-.5)*w,1.22,-.13,.18,3.671,.18,'round');
  }
  return;
 }
 const {centre,yaw,w}=edge(p,front,y);
 const depth=abs(p.reduce((sum,[x,z],j)=>sum+x*p[(j+1)%p.length][1]-z*p[(j+1)%p.length][0],0))/(2*w);
 d.face(centre,yaw);
 piece(0xa2a496,0,-.31,-depth/2,w,.941,depth);
 for(const k of [-1,1])for(const l of [-1,1]){
  const x=k*(w/2-.69),z=-depth/2+l*(depth/2-.72);
  piece(0x823625,x,1.74,z,.322,3.351,.322,'round');
  piece(0x9a998e,x,.223,z,.482,.304,.482,'round');
  rod(0x832f19,new V(x,2.4,z),new V(x-.91*k,3.245,z),.141);
 }
 d.roof(0,3.54,-depth*.5,w+.54,depth+.53,1.766,0x3b6455,0x3a5146);
}

function petrol(d,w){
 const {piece,plaque}=d;
 piece(0x918e84,0,-1.61,-4.43,w+2.5,3.35,16.46,'slab');
 piece(0x665f55,0,.46,-10.836,w+2.54,1.226,2.049,'ceramic');
 piece(0x85847d,0,1.102,-10.799,w+2.64,.063,2.176);
 for(let j=-2;j<=2;j++){
  const x=j*8.34;
  for(const k of [-1,1])piece(0xe3ca71,x+k*1.059,.081,-4.451,.092,.018,8.381);
  plaque(x,3.732,-5.082,1.039,.501,String(j+3),'#123d68','#f4eee2');
 }
 piece(0x383b39,0,2.18,-12.08,w+2,9.8,.54);
 for(let j=0;j<8;j++)for(let i=0;i<19;i++)
  piece([0x42423e,0x363839,0x50504a][(j+5*i)%3],(i-9)*2.27+(j%2)*.65,.61+j*.85,-11.77,2.245,.831,.14);
 piece(0xdedfd9,0,5.24,-5.55,w,1.06,11.1);
 piece(0xbbbcb3,0,4.742,-5.55,w-.56,.19,10.4);
 for(const [color,y,h] of [[0x055094,5.029,.258],[0xb5212a,5.252,.127]]){
  piece(color,0,y,.031,w,h,.082);
  for(const k of [-1,1])piece(color,k*w/2,y,-5.5,.084,h,11.08);
 }
 plaque(-w*.335,5.248,.16,5.89,1.036,'台灣中油','#103d75','#f7f4eb','CPC');
 for(let j=-2;j<=2;j++){
  const x=j*8.34;
  piece(0xe1ded2,x,2.42,-5.53,.61,4.824,.782);
  piece(0x333634,x,.191,-5.49,1.429,.187,8.47);
  for(let i=-2;i<=2;i++)piece(0xe4b630,x+i*.25,.194,-1.24,.134,.184,.065,'box',0,.22);
  piece(0xb9b9ae,x,.29,-5.49,1.326,.097,8.278);
  for(const z of [-3.04,-7.93]){
   piece(0xedece6,x,1.254,z,1.04,1.836,1.62);
   piece(0x204874,x,2.021,z,1.086,.251,1.669);
   piece(0x174b85,x,.587,z,1.058,.214,1.645);
   for(const k of [-1,1]){
    piece(iron,x+k*.524,1.561,z,.067,.381,1.213);
    piece(0x9fbcab,x+k*.569,1.589,z,.024,.184,.733);
    piece(0xebb242,x+k*.559,1.104,z+.6,.103,.286,.124);
    const hose=new T.CatmullRomCurve3([new V(x+k*.533,1.94,z+.44),new V(x+k*.71,.61,z+.39),
     new V(x+k*.762,.454,z+.61),new V(x+k*.563,1.094,z+.676)]).getPoints(8);
    for(let i=0;i<8;i++)d.rod(0x202122,hose[i],hose[i+1],.052);
   }
   piece(0xf5f3da,x+1.6,4.617,z,.341,.037,2.22,'light');
  }
  d.wall(x,-5.49,1.22,8.29);
 }
}

function hotel(d,w,H,levels,front){
 const {piece,plaque}=d,stone=0xba9188;
 const n=round(w/3.65),bay=w/n,dh=H/levels;
 for(let l=0;l<levels;l++){
  const y=l*dh,ground=l===0,h=ground?2.69:2.49;
  const shade=ground?0x603432:l===1?0x6f765d:stone;
  piece(shade,0,y+dh-.499,.167,w+.078,.988,.448,'ceramic');
  piece(0x865b54,0,y+dh-.037,.412,w,.041,.013);
  piece(0xd2aba0,0,y+dh-.925,.422,w,.065,.101);
  for(let j=0;j<n;j++){
   const x=(j+.5)*bay-w/2;
   piece([0x184252,0x284f5f,0x1f4857][(j+2*l)%3],x,y+dh-.981-h/2,.135,bay-.039,h,.158,'pane');
   piece(0x235d72,x,y+dh-1.273,.22,bay-.076,.541,.046,'pane');
   piece(0x1d2527,x,y+dh-.981-h/2,.268,.072,h,.131);
   piece(0x283c42,x,y+dh-1.58,.267,bay,.068,.106);
   piece(ground&&front?stone:0x342d2c,x-bay/2,y+dh*.5,.289,ground?.499:.165,dh,.451);
   if(front&&l>1&&(j===0||j===n-1))balcony(d,x,y,bay-.089,1.196);
  }
 }
 if(!front)return;
 for(let i=0;i<=n;i++){
  const x=i*bay-w/2;
  if(i%2&&i!==n)continue;
  piece(stone,x,1.44*dh,.55,.668,dh*2.98,.854);
  for(let j=0;j<16;j++)piece(0x97776f,x,.339+j*.658,.981,.671,.024,.011);
 }
 piece(0x5f3531,0,3.883,1.617,w,.538,3.258);
 piece(0xd2bca0,0,3.675,3.26,w,.083,.065);
 plaque(-.3,4.04,3.354,6.573,1.071,'有誠商旅','#4c3431','#efe1bb','YUSENSE HOTEL');
}

function firehouse(d,w,H){
 const {piece,plaque}=d;
 const fw=w*.79,cx=w*.105,r=w*.21,rx=(r-w)*.5;
 piece(0x9a988f,0,-1.019,2.243,w,2.099,4.676,'slab',.024);
 piece(0x313235,cx,2.235,.049,fw,4.634,.109);
 for(let j=-1;j<=1;j++){
  const x=cx+j*fw/3;
  piece(0xb51912,x,1.889,.792,2.662,2.275,1.56);
  piece(0x202b31,x,2.452,1.599,2.431,1.043,.15,'pane');
  piece(0x626b6b,x,2.946,1.703,2.379,.098,.026);
  piece(0xcdc9ba,x,.813,1.613,2.716,.326,.254);
  piece(0x312c2b,x,1.263,1.592,1.385,.615,.129);
  for(let k=-1;k<=1;k++)piece(steel,x,1.231+.14*k,1.673,1.365,.061,.058);
  piece(0x313232,x,2.447,1.695,.047,1.061,.063);
  piece(0xded9c5,x,.809,1.773,.531,.192,.044);
  for(let i=-3;i<=3;i++)piece(iron,x+i*.059,.816,1.797,.021,.111,.015);
  piece(0xbfb595,x,3.05,.86,2.715,.17,1.664);
  for(const k of [-1,1]){
   const hub=dx=>new V(x+k*dx,.561,.837);
   d.rod(0x171719,hub(.882),hub(1.364),1.011);
   d.rod(0x8d8982,hub(1.365),hub(1.393),.612);
   d.rod(0x343330,hub(1.392),hub(1.428),.318);
   piece(0x262724,x+k*.941,.546,1.143,.573,.756,.321);
   piece(0x222d31,x+k*1.343,2.392,.844,.064,.846,1.156,'pane');
   piece(0xf2e7d3,x+k*1.348,1.677,.827,.047,.119,1.449);
   piece(iron,x+k*1.356,1.827,.456,.037,.061,.249);
   d.rod(iron,new V(x+k*.976,1.982,1.707),new V(x+k*.151,2.191,1.709),.051);
   piece(0xeab639,x+k*1.228,1.359,1.589,.156,.172,.11);
   piece(0xf6efe2,x+k*.956,.863,1.777,.334,.047,.057);
   piece(0x555856,x+k*1.393,2.55,1.507,.331,.039,.072);
   piece(0xeddbad,x+k*1.004,1.161,1.623,.449,.244,.168);
   piece(0xd22724,x+k*.741,3.228,1.283,.721,.194,.333);
   piece(iron,x+k*1.432,2.312,1.524,.197,.527,.184);
  }
 }
 for(let j=0;j<=3;j++)piece(sill,cx+fw*(j/3-.5),2.404,.389,.491,4.807,.878);
 piece(0xb4afa1,cx,5.278,.62,fw+.431,1.304,1.468);
 plaque(cx,5.311,1.442,fw-.49,1.262,'臺北市政府消防局第四救災救護大隊雙溪分隊','#3e3d39','#fbe6a2');
 for(let i=0;i<4;i++){
  const y=7.7+3.241*i;
  piece(0x303833,cx,y,.108,fw-.692,1.73,.225);
  for(let j=-4;j<=4;j++)piece(panes[(i+j+6)%6],cx+j*(fw-.72)/9,y,.227,(fw-.72)/9-.074,1.61,.049,'pane');
  piece(0xafa99a,cx,y-.876,.225,fw-.416,.141,.569);
  piece(0x999485,cx,y+.989,.069,fw,.027,.125);
 }
 piece(0xbab39b,rx,H*.5+3.232,-3.241,r,H+6.466,6.452);
 for(let l=0;l<7;l++)windowBay(d,rx,2.229+l*3.223,r-.687,2.387,9+l,true,0x5d5349);
 piece(0x807866,rx,H+6.483,-3.241,r+.343,.211,6.804);
}

function gable(d,y,w,depth,rise,metal=false){
 const {piece,rod,tile}=d;
 for(const sign of [-1,1]){
  const apex=x=>new V(x,y+rise,-depth*.5),eave=x=>new V(x,y,-depth*.5+sign*depth*.5);
  const a=-.5*w,b=-a;
  tile(apex(a),apex(b),eave(b),eave(a),metal?0x949e9e:0x9d4730);
  const n=ceil(w/(metal?.662:.283));
  for(let j=0;j<=n;j++){
   const x=a+w*j/n;
   rod(metal?0xb4c0c1:j%3===0?0xb75c3c:0xae5037,eave(x),apex(x),.087,'rib');
  }
  piece(metal?0x5e6767:0x743625,0,y,-depth*.5+sign*depth*.5,w,.152,.181);
  const x=w*.5*sign;
  const low=new V(x,y,-depth);
  tile(low,new V(x,y,0),apex(x),apex(x),0xd6c6a7);
 }
 piece(metal?0x6c797c:0x86412d,0,y+rise,-depth*.5,w+.319,.192,.248);
}


// The building across the fork is seen almost straight ahead on the approach.
// Its two raised bays have semicircular fans above five glazed storeys.
function twinBays(d,w,H){
 const {piece,rod}=d;
 const rose=0x996d62,bronze=0x4c403a,trim=0xdcd4c2;
 const tower=w*.205,mid=w-2*tower,bay=mid/3,step=(H-4.06)/5;
 function ribbon(x,y,z,span,h,k){
  piece(bronze,x,y,z,span,h,.134);
  const n=4;
  for(let j=0;j<n;j++){
   const xx=x+span*((j+.5)/n-.5);
   piece([0x544840,0x453e36,0x5a5147,0x594e48][(j+k)%4],xx,y,z+.081,span/n-.051,h-.159,.041,'pane');
   piece(trim,xx-span/n*.5,y,z+.124,.048,h,.074);
  }
  piece(trim,x+span/2,y,z+.124,.049,h,.071);
  piece(trim,x,y+h*.179,z+.12,span,.058,.067);
 }
 piece(0x5d4743,0,2.073,.112,w,4.146,.258);
 for(let j=-1;j<=1;j++){
  const x=j*bay;
  ribbon(x,1.847,.204,bay-.497,3.347,j+3);
  for(let l=0;l<5;l++){
   const y=4.06+l*step;
   ribbon(x,y+step*.5,.108,bay-.452,step-.368,l);
   piece(rose,x,y,.133,bay,.281,.54);
   piece(trim,x,y+.2,.196,bay,.09,.491);
  }
 }
 for(let i=0;i<=3;i++)piece(rose,(i-1.5)*bay,H*.5,.321,.434,H,.728);
 piece(rose,0,H+.153,0,mid,.719,1.71);
 piece(trim,0,H+.604,0,mid,.167,1.812);
 for(const k of [-1,1]){
  const x=(mid+tower)*.5*k,r=tower*.379,top=H+.611;
  piece(rose,x,top*.5,-1.515,tower,top,5.2);
  piece(0x614c3f,x,top*.5,1.113,r*2,top,.168);
  ribbon(x,1.802,1.222,2*r,3.424,k+2);
  for(let l=0;l<5;l++)ribbon(x,4.069+(l+.5)*(top-4.06)/5,1.222,2*r,(top-4.06)/5-.089,l);
  for(const j of [-1,1])piece(0xb7846e,x+j*tower*.431,top*.5,1.194,.617,top,.483);
  const arc=(i,r,z)=>new V(x+Math.cos(i*PI/24)*r,top+Math.sin(i*PI/24)*r,z);
  const centre=new V(x,top,1.344);
  for(let j=0;j<24;j++){
   const a=arc(j,r+.671,1.38),b=arc(j+1,r+.671,1.38);
   d.tile(centre,a,b,centre,bronze);
   d.tile(a,b,arc(j+1,r+.671,-4),arc(j,r+.671,-4),rose);
   rod(rose,arc(j,r+.327,1.405),arc(j+1,r+.327,1.405),.769);
   rod(trim,arc(j,r,1.499),arc(j+1,r,1.499),.126);
   if(j%3===0)rod(trim,centre,arc(j,r,1.489),.086);
  }
 }
}

function bathhouse({piece},w,H){
 piece(0x664b37,0,H-.675,.128,w,1.178,.262);
 for(let j=-18;j<=18;j++)piece(0x997653,j*w/38,H-.668,.291,.108,1.131,.081);
 piece(0x4c3730,-w*.32,1.242,.073,1.67,2.499,.175);
 for(let j=-4;j<=4;j++)piece(0x896647,-w*.32+.168*j,1.233,.179,.154,2.387,.042);
 piece(sill,-w*.32+.51,1.169,.226,.057,.331,.096);
 piece(sill,1.211,1.373,.096,4.838,1.29,.19);
 for(let i=0;i<18;i++)for(let j=-2;j<=2;j++)
  piece([0x7b9690,0x90a49e,0x6e8985][(i+j+6)%3],1.211+(i-8.5)*.266,1.373+j*.251,.214,.241,.23,.071,'pane');
}

function kindergarten(d,w,H){
 const {piece,rod}=d;
 gable(d,H+.131,w+.576,5.599,.762);
 for(const x of [-w*.36,-w*.205,w*.198,w*.358]){
  piece(0x353a3a,x,H*.514,.089,.724,H*.814,.179,'pane');
  for(let j=1;j<7;j++)piece(steel,x,.124*H+j*1.182,.185,.759,.068,.028);
 }
 piece(0x4a4641,0,1.522,.066,5.992,3.165,.149);
 for(const k of [-1,1]){
  windowBay(d,k*1.164,1.471,2.257,2.773,4,true);
  piece(0xbeb6a1,k*2.747,1.729,.885,.419,3.511,1.855,'ceramic');
  piece(0xbeb6a1,k*2.806,.831,3.336,.429,1.715,.468,'ceramic');
  piece(0x54534e,k*2.806,1.742,3.336,.527,.139,.568);
  piece(0x6f705f,k*5.743,.411,3.318,5.519,.805,.346);
  for(let j=0;j<38;j++)piece(0x494942,k*(3.133+j*.141),1.124,3.321,.046,.779,.065);
  piece(0x42433c,k*5.743,1.533,3.315,5.595,.071,.09);
  for(let l=0;l<3;l++)piece(0x908d7d,k*w*.278,l*3.29+.266,.123,5.031,.136,.376);
 }
 piece(0xc6bca7,0,3.368,1.225,6.659,.263,2.562);
 for(let j=-9;j<=9;j++){
  const x=j*.276;
  piece(0xa6a9a3,x,.903,3.361,.046,1.793,.086);
  for(let k=0;k<3;k++)for(const dir of [-1,1])
   rod(steel,new V(x,.163+.433*k,3.339),new V(x+dir*.279,.596+.433*k,3.339),.038,'rib');
 }
 d.plaque(0,3.767,2.562,5.909,.938,'奧爾仕幼兒園','#465045','#f1ead8');
}

function frontage(d,data,i,e,H,main,detail,free){
 const {piece,plaque}=d,{w}=e;
 const [id,s,gap,use,n]=data;
 const apartments=id===608563334,industrial=use==='industrial',pub=id===608563336;
 const h=H/n;
 if(main&&id===539950809)return twinBays(d,w,H);
 if(main&&id===788104044)return bathhouse(d,w,H);
 if(main&&id===607874316)return kindergarten(d,w,H);
 if(main&&industrial){
  const depth=min(23,w*.716);
  if(gap<35)gable(d,H+.054,w+.359,depth,depth*.128,true);
  const n=ceil(w/3.88);
  piece(0x925f4f,0,.766,.229,w,1.647,.319,'ceramic');
  piece(sill,0,1.619,.232,w,.144,.381);
  for(let j=0;j<=n;j++)piece(cream,(j/n-.5)*w,.726,.238,.257,1.957,.426);
  for(let j=0;j<10;j++)piece(0x765040,0,.106+.147*j,.396,w,.018,.015);
 }
 if(main&&(use==='detached'||id===674198232||id===674198229)){
  gable(d,H+.119,w+.311,6.822,1.194,true);
  if(use==='detached'){
   const n=ceil(w/.154);
   for(let j=0;j<n;j++)piece(0x7e9da7,((j+.5)/n-.5)*w,2.966,.099,.053,5.856,.139);
   piece(0x839ea6,0,3.307,.296,w,.202,.894);
  }
 }
 if(use==='fire_station'&&main)return firehouse(d,w,H);
 if(use==='hotel'&&(main||i===4||i===0||i===2)){
  hotel(d,w,H,n,main);
  if(!main){
   const sign=i===0?1:-1;
   for(let l=1;l<n;l++){
    const base=l*h;
    balcony(d,sign*(w*.5-1.715),base,3.282,1.152);
    if(l%2===0)compressor(d,-sign*(w/2-.751),base+.132);
   }
  }
  return;
 }
 const count=max(1,round(w/(industrial?5.1:3.492))),span=w/count;
 if(detail){
  // Joint grid on street-facing stone or rendered panels.
  const tone=apartments?0x4a4c49:pub?0xb8aa8a:0x9d9282;
  const rows=ceil(H/(industrial?.71:.439));
  for(let j=1;j<rows;j++)piece(tone,0,j*H/rows,.003,w,.016,.012);
  for(let j=1;j<count*2;j++)piece(tone,w*(j/(count*2)-.5),H*.5,.004,.016,H,.014);
  piece(0x555959,w*.5-.156,H*.49,.135,.083,H,.083,'round');
 }
 for(let l=0;l<n;l++){
  const y=l*h;
  piece(apartments?0x474947:sill,0,y+h-.116,.049,w,.209,detail?.296:.109);
  for(let j=0;j<count;j++){
   const x=span*(j+.5)-w/2,seed=id+j*97+l*17+i;
   if(main&&!l&&j===Math.floor(count/2)&&!pub){
    if(industrial||use==='service'||s>2000&&s<2150)roller(d,x,1.503,span*.846,2.99);
    else windowBay(d,x,1.447,span*.775,2.822,seed,detail);
    if(detail&&free)piece(0x645e54,x,3.018,.706,span,.146,1.525);
    continue;
   }
   const tall=apartments||pub;
   const wh=industrial?1.352:tall?2.379:1.628;
   windowBay(d,x,y+(industrial?h*.662:tall?1.562:1.826),span*(tall?.784:.676),wh,seed,detail,apartments?0x57372b:iron);
   if(detail&&l&&free&&(apartments||!pub&&seed%4===0))balcony(d,x,y,span*.925,.917);
   else if(detail&&!industrial&&!pub&&!apartments&&l&&seed%3===0)compressor(d,x+.31,y+.501);
  }
 }
 if(!main)return;
 if(pub){
  gable(d,H+.037,w+.896,7.22,1.298);
  piece(0x294e38,0,3.202,.568,w,.439,1.216);
  plaque(0,3.454,1.241,6.072,1.046,'林蔭美式餐酒館','#234332','#faf2da');
  piece(0xe6e7d6,-3.461,3.434,1.176,.566,.375,.116,'orb',0,.393);
 }else if(apartments){
  const m=ceil(w/.123);
  piece(iron,0,1.734,.989,w,.08,.081);
  for(let j=0;j<=m;j++)piece(iron,(j/m-.5)*w,.847,.969,.044,1.736,.04);
 }else if(id===608563338)plaque(0,3.772,.289,8.772,1.279,'中影文化城','#58332a','#f1dda8');
}


// Each driveway meets the actual kerb on the curve. Interpolating its crossfall
// avoids the ledge that a single horizontal slab creates in front of a long lot.
function forecourt(d,at,s,frame,front,paint){
 const {centre,yaw,w}=frame;
 const along=new V(Math.cos(yaw),0,-Math.sin(yaw));
 const outward=new V(Math.sin(yaw),0,Math.cos(yaw));
 function cross(x){
  const a=centre.clone().addScaledVector(along,x).addScaledVector(outward,front);
  let station=s;
  for(let j=0;j<3;j++){
   const here=at(station);
   const delta=a.clone().sub(here.p);
   station-=delta.x*Math.sin(here.yaw)+delta.z*Math.cos(here.yaw);
  }
  const site=at(station),b=site.side(site.edge+.153);
  b.y+=.104;
  a.y+=paint?.071:.082;
  return [a,b];
 }
 d.face(new V(),0);
 const lower=p=>new V(p.x,p.y-1.67,p.z);
 const side=(a,b)=>d.tile(a,b,lower(b),lower(a),0x736e62);
 const n=ceil(w/2.6);
 let [a,b]=cross(-w/2);
 for(let j=1;j<=n;j++){
  const [c,e]=cross(w*(j/n-.5));
  if(j===1)side(a,b);
  if(j===n)side(c,e);
  side(a,c);
  d.tile(a,c,e,b,j%3===1?0x9c998f:0x98958a);
  if(j<n){
   const u=c.clone(),v=e.clone();
   u.y+=.012;v.y+=.012;
   d.tile(u,v,v.clone().addScaledVector(along,.027),u.clone().addScaledVector(along,.027),0x726e63);
  }
  if(paint){
   for(const k of [1,-1]){
    const l=(k<0?a:c).clone().lerp(k<0?c:a,.059);
    const m=(k<0?e:b).clone().lerp(k<0?b:e,.059);
    l.y+=.021;m.y+=.021;
    d.tile(l,m,m.clone().addScaledVector(along,.119),l.clone().addScaledVector(along,.119),0xcf9c35);
   }
  }
  a=c;b=e;
 }
}

function passage(d,g,p){
 const other=lots.find(row=>row[0]===608562614)[6][0];
 const [x,z]=p[3],[a,b]=other;
 const band=(u,v)=>{
  const X=x+(a-x)*u+.457*v,Z=z+(b-z)*u+.889*v;
  return new V(X,g.height(X,Z)+.127,Z);
 };
 d.face(new V(),0);
 for(let j=-14;j<8;j++)for(let i=0;i<4;i++){
  const l=i*.25,r=l+.25;
  const A=band(l,j),B=band(r,j),C=band(r,j+1),D=band(l,j+1);
  d.tile(A,B,C,D,i===0?0x7c7c77:j%4?0x9a988c:0x8d8d84);
  if(i===0){
   const v=B.clone().sub(A).multiplyScalar(.127);
   A.y+=.024;D.y+=.024;
   d.tile(A,D,D.clone().add(v),A.clone().add(v),0x535754);
  }
 }
}

function building(d,at,g,data){
 const [id,s,gap,use,n,front,p]=data;
 const road=at(s),f=edge(p,front,0),ground=p.map(a=>g.height(...a));
 const H=use==='industrial'?n===2?8.19:f.w>16?7.89:4.42:
  use==='hotel'?3.694*n:use==='fire_station'?19.14:3.368*n;
 // The terrain grid resolves the hills but is lower than street grade
 // alongside the river. Anchor the thresholds to the finished road here.
 const principal=s<=1310&&gap<26;
 const roadside=max(g.height(f.centre.x,f.centre.z),gap<42?road.p.y-.04:-Infinity);
 const y=principal?max(roadside,g.height(...p[front]),g.height(...p[(front+1)%p.length]))+(id===1475195533?.57:.116):roadside;
 if(use==='roof')return garden(d,p,front,y,id);
 if(id===1475195533){
  d.face(f.centre.setY(y),f.yaw);
  petrol(d,f.w);
  return forecourt(d,at,s,{...f,w:f.w+2.4},3.689,false);
 }
 if(use==='fire_station')passage(d,g,p);
 if(use==='hotel'||use==='fire_station'||id===608563336||id===607874316){
  forecourt(d,at,s,{...f,centre:f.centre.setY(y)},use==='fire_station'?3.963:1.679,use==='fire_station');
 }
 const tone=use==='hotel'?0xba948b:use==='fire_station'?0xc4c0b3:id===608563336?cream:
  id===607874316?0xe1dfd9:id===608563334?0x6a6b65:use==='detached'?0xb0c1c5:use==='industrial'?[0xaba99b,0xc0b8a6,0x95988e][id%3]:tile[id%tile.length];
 const skirt=max(.982,y-min(...ground)+.518);
 deck(d,p,y+H,0x7c7e76);
 for(let i=0;i<p.length;i++){
  const e=edge(p,i,y),{w,centre,yaw}=e;
  d.face(centre,yaw);
  d.wall(0,0,w);
  d.piece(tone,0,H/2,-.073,w+.034,H,.146,use==='industrial'||use==='detached'?'box':'ceramic');
  d.piece(0x746f68,0,-skirt/2,-.086,w+.017,skirt+.013,.177);
  d.piece(0x96948b,0,H+.115,0,w+.119,.263,.213);
  const main=i===front;
  const view=(road.p.x-centre.x)*Math.sin(yaw)+(road.p.z-centre.z)*Math.cos(yaw);
  if(w<2.1||!main&&!principal&&view<-(gap<40?7:-4))continue;
  const detail=gap<40&&(main||view>3||principal);
  const free=detail&&branchClear(centre,yaw,w,.101,1.577,.128,true);
  frontage(d,data,i,e,H,main,detail,free);
  if(main&&gap<29&&free){
   d.piece(0x9c998e,0,-skirt/2,1.02,w,skirt+.093,2.14,'slab');
   if(use==='detached'||use==='apartments'){
    d.piece(0x41615d,0,3.154,.713,w,.098,1.539,'box',.168);
    for(let j=-1;j<=1;j++)d.rod(iron,new V(j*w*.42,2.51,0),new V(j*w*.42,3.056,1.358),.064);
   }
  }
  if(main&&n>=2&&w>=5.6&&use!=='industrial'&&use!=='fire_station'&&id!==608563336&&id!==539950809&&id!==607874316&&id!==608563334)
   tank(d,w*.217,-2.402,H);
 }
}

export function zhishanBuildings(district,at,g){
 const bands=[[928,1093,'中油與有誠商旅'],[1093,1330,'雙溪分隊與中影'],[1330,1860,'至善路一段'],
  [1860,2100,'雙溪公園與福林路口'],[2100,2330,'復興橋與仰德大道']];
 for(const [a,b,name] of bands)district(name,d=>{
  for(const data of lots)if(data[1]>=a&&data[1]<b)building(d,at,g,data);
 });
}
