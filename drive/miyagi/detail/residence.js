import * as T from '../../vendor/three.module.min.js';
import {seeded} from './batch.js';
const {min,max,abs,hypot,atan2,sin,cos,floor,round,PI}=Math;
const roofColours=[0x3b4247,0x444b57,0x5b6064,0x485360,0x333641,0x634d46,0x34414e,0x70524c,0x3e4b56,0x495662,0x894337];
const plaster=[0xbdb5a4,0xd2c8b3,0xd7d7ce,0xb0997d,0xe3dac7,0xa4a8a8,0xc9b799,0xb9b6b1,0xc2c1b8,0xd7d3c5,0xc9b091];
const timber=[0x584638,0x625044,0x523f32,0x776357,0x564c43];
const metal=[0x414145,0x3d3735,0x534c42,0x7f7e74];
const dark=0x393633;
function outdoorUnit(d,px,y,z=0){
 const {put}=d;
 put(0xc6c2b7,px,y,z+.324,.922,.679,.412);
 put(0x494b49,px-.1,y-.027,z+.542,.492,.041,.492,'tube',PI*.5);
 for(let j=-3;j<=3;j++)put(0xbebeb3,px-.1,y-.027+j*.062,z+.568,.448,.018,.013);
 for(let j=0;j<4;j++)put(0x716f69,px+.281,y-.082+j*.053,z+.535,.119,.023,.01);
 for(const l of [-1,1])put(0x756e61,px+l*.324,y-.42,z+.305,.086,.178,.365);
}
function tileAwning(d,span,x,y,tint,width){
 const {put}=d;
 const angle=.332;
 put(0x3b342c,x,y-.064,width/2,span,.107,width*1.038,'box',angle);
 put(tint,x,y+.02,width/2,span,.094,width*1.061,'roof',angle);
 const count=round(span/.241);
 for(let k=0;k<=count;k++){
  const px=x+span*(k/count-.5);
  put(0x474c52,px,y+.074,width/2,.089,width*1.071,.095,'tube',angle+PI*.5);
  if(k%2===0)put(0x6c5943,px,y-.164,width/2,.059,.102,width*.921,'box',angle);
 }
 put(0x343534,x,y-width*.17-.07,width,span+.15,.142,.119);
}
function boundary(d,cx,len,z,net=false){
 const {put,bar}=d;
 put(0x898a84,cx,.04,z,len,1.31,.162);
 put(0xb0afa4,cx,.695,z,len+.092,.086,.241);
 for(let j=1;j<4;j++)put(0x626461,cx,.69-j*.193,z+.085,len,.009,.01);
 for(let k=0;k<=len;k+=1.8){
  const px=cx+k-len/2;
  put(0x9b9a93,px,.261,z,.228,.986,.247);
 }
 if(!net)return;
 const pieces=Math.ceil(len/1.63);
 for(let j=0;j<=pieces;j++)put(0x727e78,cx+len*(j/pieces-.5),1.227,z,.059,1.083,.059);
 put(0x6f807c,cx,1.745,z,len,.043,.035);
 for(let dir of [-1,1])for(let i=-1;i<len;i+=.155){
  const u=max(0,-i),v=min(1,len-i);
  bar(0x656e68,[cx-len/2+i+u,1.24+dir*(u-.5),z],[cx-len/2+i+v,1.24+dir*(v-.5),z],.01,'wire');
 }
}
function interpolate(a,b,f){return a.map((v,i)=>v+(b[i]-v)*f)}
function edges(poly,fn){for(let i=0;i<poly.length;i++)fn(poly[i],poly[(i+1)%poly.length])}
function clip(poly,plane){
 const result=[];
 edges(poly,(a,b)=>{
  const u=plane(a),v=plane(b);
  if(u<=0)result.push(a);
  if(u<0&&v>0||u>0&&v<0)result.push(interpolate(a,b,u/(u-v)));
 });
 return result;
}
// Split individual edges and triangles at each roof valley/ridge. Keeping
// this operation in the footprint plane preserves recessed walls and annexes.
function split(a,b,planes,fn){
 const ts=[0,1];
 for(let i=0;i<planes.length;i++)for(let j=0;j<i;j++){
  const u=planes[i](a)-planes[j](a),v=planes[i](b)-planes[j](b);
  if(u*v<0)ts.push(u/(u-v));
 }
 ts.sort((a,b)=>a-b);
 for(let i=1;i<ts.length;i++)if(ts[i]-ts[i-1]>1e-6)
  fn(interpolate(a,b,ts[i-1]),interpolate(a,b,ts[i]),ts[i-1],ts[i]);
}
function roofShell(d,roof,planes,top,tint,sheet,near){
 const tris=T.ShapeUtils.triangulateShape(roof.map(([x,z])=>new T.Vector2(x,z)),[]);
 for(const tri of tris)for(let i=0;i<planes.length;i++){
  let cut=tri.map(k=>roof[k]);
  const slope=planes[i];
  for(let j=0;j<planes.length;j++)if(j!==i)cut=clip(cut,p=>slope(p)-planes[j](p));
  if(cut.length<3)continue;
  const pos=([x,z,u,v])=>[x,top([x,z,u,v]),z];
  d.face(sheet?'sheet':'roof',tint,cut.map(p=>[...pos(p),p[2]/(sheet?2.1:12),p[3]/8]));
  if(near)edges(cut,(a,b)=>{
   for(let j=0;j<i;j++)if(abs(slope(a)-planes[j](a))<.0001&&abs(slope(b)-planes[j](b))<.0001)
    d.between(tint,pos(a),pos(b),.168);
  });
 }
 edges(roof,(a,b)=>split(a,b,planes,(p,q)=>{
  const h=top(p),k=top(q),e=planes.length===1?.26:.168;
  d.face('box',planes.length===1?0xb8b1a4:0x47423e,[
   [p[0],h-e,p[1],0,0],[q[0],k-e,q[1],1,0],[q[0],k,q[1],1,1],[p[0],h,p[1],0,1]
  ]);
  if(near&&abs(k-h)<.09&&planes.length>1)d.between(0x555554,[p[0],h-.132,p[1]],[q[0],k-.132,q[1]],.101);
 }));
}
export function residence(d,g,record,outline,eave){
 const [x,z,w,h,angle,kind,s,dist]=record;
 const rand=seeded(round(x*1127+z*3667)),pick=a=>a[floor(rand()*a.length)];
 const here=(u,v)=>hypot(x-u,z-v)<1.1;
 const police=here(153,-1686),ochre=here(1217,-1996),barn=here(3798,-1970),red=here(7277,52),flats=here(-65,5243);
 const joinery=here(2075,4474);
 const fixed=police||ochre||barn||red||flats||joinery;
 const shed=!fixed&&(kind===2||w<5.6||h<3.16),store=joinery||barn||!fixed&&!shed&&w>18&&kind!==1;
 const concrete=flats||!fixed&&(kind===1||w>35);
 const near=dist<62,close=dist<36,steel=store||shed;
 const hip=police||ochre||red||(!concrete&&!steel&&rand()<.408),mono=!hip&&!concrete&&!store&&rand()<.225;
 const floors=police||steel?1:ochre||red?2:concrete?3:rand()<.67?2:1;
 const step=police?3.39:barn?5.11:joinery?3.376:store?4.11:shed?2.86:concrete?3.24:3.03;
 const facade=joinery?0x694830:police?0xded8ca:ochre?0xc69b55:flats?0xe8e6e0:barn?0x6f4c39:red?0xe1d6bc:steel?pick([0x97968f,0x846654,0x8d8480,0xb6b4aa,0x727b7d,0xb5b5b1]):pick(plaster);
 const tile=joinery?0xacb1af:police||ochre||red?0x34383e:concrete?0x86857f:pick(roofColours);
 const frame=barn?0xeceae5:ochre?0x242424:pick(metal),wood=pick(timber);
 const style=joinery?'cedar':steel?'sheet':police||!fixed&&rand()<.19?'brick':'wall';
 const skirt=!fixed&&!steel&&!concrete&&rand()<.32;
 const glazing=pick([0xc4c4c0,0xe7ded1,0xe5e7e9,0xc0bdb9,0xdbdede]);
 const ix=min(g.route.length-1,round(s/3.3)),street=g.route[ix],C=cos(angle),S=sin(angle);
 const ring=arr=>{
  const out=[];
  for(let i=0;i<arr.length;i+=2){
   const u=arr[i]-x,v=arr[i+1]-z;
   out.push([arr[i],arr[i+1],C*u+S*v,C*v-S*u]);
  }
  return out;
 };
 const wall=ring(outline),roof=ring(eave);
 const grades=wall.map(p=>g.height(p[0],p[1]));
 const terrain=g.height(x,z),low=min(...grades,terrain)-.88,high=max(...grades,terrain);
 const Y=police?max(terrain,street[1]+.18):terrain+min(1.9,max(0,high-terrain-.35)*.52);
 const y=Y+step*floors+.51;
 const R=max(...roof.map(p=>abs(p[3]))),L=max(...roof.map(p=>abs(p[2])));
 const pitch=police?.584:ochre||red?.651:min(steel?.26:.389+rand()*.152,3.21/R);
 const planes=concrete?[p=>.1]:mono?[p=>pitch*(R-p[3])*.48]:[p=>pitch*(R+p[3]),p=>pitch*(R-p[3])];
 if(hip)planes.push(p=>pitch*(L+p[2]),p=>pitch*(L-p[2]));
 const top=p=>y+min(...planes.map(fn=>fn(p)));
 d.begin(x,Y,z,angle);
 roofShell(d,roof,planes,top,tile,steel,near);
 const sides=[];
 edges(wall,(a,b)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz);
  if(len<.01)return;
  const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;
  const face=(dx*(street[2]-v)-dz*(street[0]-u))/len/max(1,hypot(street[2]-v,street[0]-u));
  sides.push({u,v,len,rot:atan2(dz,dx),face});
  function panel(kind,tint,bottom,h1,h2,p=a,q=b,start=0,end=1){
   const vertex=(a,h,f)=>[a[0],h,a[1],len*f/(kind==='wall'?9:2.35),(h-Y)/(kind==='wall'?5.2:2.13)];
   d.face(kind,tint,[vertex(p,bottom,start),vertex(q,bottom,end),vertex(q,h2,end),vertex(p,h1,start)]);
  }
  panel('box',0x88847b,low,Y+.36,Y+.36);
  let main=Y+.36;
  if(red||skirt||flats){
   main=Y+(red?1.36:flats?.723:1.05);
   panel(red||flats?'brick':'sheet',red?0xd19d89:flats?0xd7a887:wood,Y+.36,main,main);
  }
  if(!fixed&&!steel&&floors===2&&((round(x)+round(z))&3)===0){
   panel(style,wood,main,Y+step+.36,Y+step+.36);main=Y+step+.36;
  }
  split(a,b,planes,(p,q,i,j)=>panel(style,facade,main,top(p)-.055,top(q)-.055,p,q,i,j));
 });
 sides.sort((a,b)=>b.face*b.len-a.face*a.len);
 const mainIndex=max(0,sides.findIndex(t=>t.len>2.2));
 for(let k=0;k<sides.length;k++){
  const {u,v,len,rot,face}=sides[k];
  if(len<1.34||face<-.15&&!near)continue;
  const main=k===mainIndex,front=face>(close?-.806:-.14);
  const detailed=near&&front&&len>1.9;
  d.begin(u,Y,v,rot);
  const {put,bar,choose,sign}=d;
  const n=max(1,floor(len/(store||shed?4.3:3.06))),span=len/n,door=police?1:floor(rand()*n);
  const veranda=main&&floors===2&&len>5.4&&rand()<.52;
  if(detailed){
   choose(1);
   put(0xa6a299,0,.321,.018,len,.114,.077);
   if(floors>1)put(frame,0,step+.29,.041,len,.085,.125);
   if(!steel)put(0x706963,0,step*floors+.304,.071,len,.077,.207);
   if((red||ochre)&&len>2.36){
    tileAwning(d,len+.23,0,step+.165,tile,red?1.037:.856);
    if(main){
     const gate=span*(door+.5)-len*.5;
     const left=gate+len/2-1.27,right=len/2-gate-1.27;
     if(left>1)boundary(d,-len/2+left/2,left,red?2.25:1.4);
     if(right>1)boundary(d,len/2-right/2,right,red?2.25:1.4);
    }
   }
   if(flats)for(let j=0;j<2;j++){
    put(0xe1b08a,0,.451+j*.175,.012,len,.154,.037);
    for(let i=.27+j*.179;i<len;i+=.36)put(0xa9876c,i-len*.5,.451+j*.175,.034,.009,.157,.015);
   }
   if(len>3.7){
    const sx=len/2-.12;
    put(frame,sx,(y-Y)/2,.098,.078,y-Y-.16,.078,'tube');
    for(let j=1;j<=floors;j++)put(0xb7b7ae,sx,j*step-.78,.098,.091,.052,.091,'tube');
    bar(frame,[sx,y-Y-.14,.1],[sx,y-Y+.03,.396],.083);
   }
   choose(0);
  }
  for(let i=0;i<n;i++){
   const cx=span*(i+.5)-len*.5;
   const entrance=main&&(i===door||police&&i===0);
   const garage=main&&(steel&&i===door||police&&i===0||store&&i===door-1);
   if(garage){
    const width=min(4.4,span*.899),height=police?2.7:min(3.74,step-.46);
    put(dark,cx,height*.5+.12,.055,width+.13,height+.14,.095);
    put(barn?0x887667:0xb6b5ab,cx,height*.5+.12,.12,width,height,.062);
    if(detailed){
     choose(1);
     for(let j=.2;j<height+.06;j+=.129)put(barn?0x62574d:0x757674,cx,j,.154,width,.017,.018);
     put(frame,cx,height+.28,.161,width+.186,.197,.327);
     if(barn){
      put(0x695747,cx,height+.157,.611,width+.499,.114,1.266,'sheet',.154);
      put(0xbdc0b1,cx,height+.051,1.236,width+.54,.096,.082);
      for(let k of [-1,1])bar(0x7a7d78,[cx+k*(width*.5+.121),height-.617,.12],[cx+k*(width*.5+.121),height+.032,1.069],.058);
     }
     choose(0);
    }
   }else if(entrance&&len>1.9){
    const width=min(span*.66,police?1.67:1.49);
    put(frame,cx,1.454,.092,width+.19,2.298,.15);
    put(wood,cx,1.427,.182,width,2.163,.057);
    put(glazing,cx,1.637,.222,width*.853,1.66,.05,'glass');
    if(detailed){
     choose(1);
     for(let j=-3;j<=3;j++)put(frame,cx+j*width*.124,1.63,.246,.038,1.73,.04);
     put(0xc5b6a0,cx+.093,1.28,.291,.045,.421,.043,'metal');
     put(tile,cx,2.781,.412,width+.56,.13,.845,'roof',.116);
     for(const side of [-1,1])bar(frame,[cx+side*width*.55,2.47,.04],[cx+side*width*.55,2.668,.586],.042);
     put(0xbdb5a6,cx,.185,.292,width+.41,.312,.58);
     put(0x968d7e,cx,.093,.655,width+.517,.17,.25);
     put(0xcbbd9d,cx-width/2-.21,1.56,.138,.169,.352,.14);
     if(police){
      put(0xc52721,cx,3.114,.35,.258,.258,.258,'green');
      sign('戸倉駐在所',cx+width*.5+.34,1.97,.194,.327,1.49,'#c79e5b','#271c11',true);
     }
     choose(0);
    }
   }
   if(steel&&!barn&&shed)continue;
   for(let floorNo=0;floorNo<floors;floorNo++){
    if((entrance&&!store||garage&&!barn)&&!floorNo)continue;
    if(!main&&rand()<.246||steel&&len<3.4)continue;
    const sill=veranda&&floorNo>0?.47:main?.883:1.149;
    const H=barn?.75:store?.69:main&&veranda&&floorNo?1.927:main?1.54:1.167;
    const t=steel?step-.46-H/2:floorNo*step+sill+H/2;
    const W=steel?span*.754:min(span*(main?.71:.62),main?2.43:1.88);
    put(glazing,cx,t,.079,W,H,.07,'glass');
    if(detailed){
     choose(1);
     put(frame,cx,t,.026,W+.136,H+.147,.085);
     put(frame,cx,t,.114,.051,H+.041,.047);
     put(frame,cx,t-H*.5-.047,.126,W+.191,.066,.214);
     if(!steel&&!concrete){
      put(tile,cx,t+H*.5+.134,.202,W+.316,.075,.429,'box',.147);
      if(close&&span>2.9&&rand()<.32){
       const dx=cx-W*.5-.228;
       put(wood,dx,t,.095,.373,H+.13,.124);
       for(let j=1;j<=4;j++)put(frame,dx-.18+.071*j,t,.174,.032,H,.047);
      }
     }
     choose(0);
    }
   }
  }
  if(!detailed)continue;
  choose(1);
  if(barn&&main){
   const px=len*.304;
   for(let j=0;j<2;j++)outdoorUnit(d,px-j*1.041,.657);
   put(0xc1bbb0,px+.708,1.346,.215,.451,.741,.342);
   put(0x8c8e84,px+.709,1.393,.402,.333,.177,.082);
   for(const l of [-1,1])put(0xabaea5,px+.708+l*.081,2.637,.123,.05,1.965,.05,'metal');
   bar(0xb3aba2,[px+.814,1.26,.078],[px-1.39,.965,.123],.049);
   put(0xbbb7a8,-.73,2.123,.121,.713,1.115,.21);
   for(let j=0;j<8;j++)put(0x777570,-.73,1.723+j*.105,.247,.619,.046,.065);
  }
  if(veranda){
   const W=min(len-.56,6.91),b=step+.391;
   put(0x90857a,0,b,.356,W,.183,.718);
   for(let j=0;j<=16;j++)put(frame,W*(j/16-.5),b+.564,.692,.052,1.04,.052);
   put(frame,0,b+1.105,.692,W+.041,.074,.067);
   for(const side of [-1,1]){
    put(frame,side*(W/2-.055),b*.5,.692,.077,b,.077);
    put(frame,side*W/2,b+1.105,.346,.058,.063,.694);
   }
  }
  if(!main&&len>3.84&&!steel&&k<=3){
   const px=-len*.5+.681;
   outdoorUnit(d,px,.702);
   put(0xb5ac96,px+.535,1.354,.102,.073,1.541,.073,'tube');
  }
  if(main&&police){
   for(const a of [-1,1]){
    const cx=a*len*.377+(a===-1?-3.015:0);
    for(let j=0;j<=30;j++)put(dark,cx+(j/30-.5)*len*.232,.702,.728,.018,1.308,.018);
    for(let j=0;j<=8;j++)put(dark,cx,.084+.163*j,.728,len*.232,.019,.018);
    for(let j=0;j<=3;j++)put(dark,cx+(j/3-.5)*len*.232,.704,.728,.067,1.405,.067);
   }
  }
  if(flats&&main){
   boundary(d,-.381,5.71,1.65,true);
   for(let k=0;k<2;k++){
    const side=k?1:-1;
    for(let j=0;j<17;j++)put(0x98958e,side*(j-8)*.274,k*step+(j+1)*step/17+.26,.48,.289,.121,.92);
    for(const z0 of [.137,.89]){
     bar(frame,[-side*2.27,k*step+.28,z0],[side*2.27,(k+1)*step+.28,z0],.169);
     bar(frame,[-side*2.27,k*step+1.247,z0],[side*2.27,(k+1)*step+1.247,z0],.052);
     for(let j=0;j<=8;j++)put(frame,side*(j-4)*.556,k*step+.74+j*step/8,z0,.044,1.06,.044);
    }
    put(0x8d8782,side*2.91,(k+1)*step+.24,.48,1.23,.16,.906);
    const v=(x,y)=>[...d.at(x,y+k*step,.962),x,y];
    d.face('box',0xdcdcd7,[v(-side*2.34,.13),v(side*2.34,.13+step),v(side*2.34,step+1.254),v(-side*2.34,1.254)]);
    put(0xe1ded5,side*2.91,(k+1)*step+.727,.956,1.254,1.05,.109);
    put(0xddddd9,side*3.47,(k+1)*step+.727,.475,.126,1.05,1.061);
   }
  }
 }
}
