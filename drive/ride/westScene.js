// The continuous Tai 2A carriageway, in metres from the Jingshan fork.
// Shared meshes and grid for both directions of travel.
import * as T from '../vendor/three.module.min.js';
import west from './westRoad.js';
import {shoulderProfile} from './approach.js';
import north from './xiaoyouRoad.js';
const V=T.Vector3,{min,max,abs,sin,cos,PI}=Math;
export function westScene({vertex,tri,pos,beam,post,piece,sign,lamps,bulb,metal,cats,barriers,stone}){
 const {route:r,widths,stations,arms}=west, [start,end]=west.bridges[0],last=r.length-1;
 function frame(line,i){
  const p=new V(...line[i]),a=line[max(0,i-1)],b=line[min(i+1,line.length-1)];
  const dir=new V(b[0]-a[0],0,b[2]-a[2]).normalize(),side=new V(-dir.z,0,dir.x);
  const yaw=Math.atan2(-dir.x,-dir.z);
  return {dir,yaw,p,off:(x,y=0,z=0)=>p.clone().addScaledVector(side,x).addScaledVector(dir,z).setY(p.y+y)};
 }
 function strip(j,off,hw,y,type,s){
  const n=pos.length/3;
  for(const x of [-hw,0,hw])vertex(off(x,y),x,hw,type,s);
  if(j)for(let i=n-3;i<n-1;i++)tri.push(i,i+1,i+3,i+1,i+4,i+3);
 }
 const gaps=[new Uint8Array(r.length),new Uint8Array(r.length)];
 for(const [index,side,w,id,name,line] of arms){
  const hw=w/2,walk=w<2.6,roadWidth=widths[index]/2;
  const t=frame(r,index),v=frame(line,min(3,line.length-1)).dir;
  const u=v.dot(t.dir),h=max(.24,Math.sqrt(max(0,1-u*u))),ds=roadWidth*u/h;
  const aperture=hw/h+(walk?.88:2.18),s=stations[index]+ds;
  for(let i=max(0,index-21);i<=min(last,index+21);i++)if(abs(stations[i]-s)<aperture+1.29)
   gaps[side<0?0:1][i]=1;
  let prev,metres=0;
  for(let j=0;j<line.length;j++){
   const {p,off}=frame(line,j);
   if(j)metres+=p.distanceTo(prev.p);
   const lip=walk?.21:min(2.41,hw*.62);
   const extra=lip*max(0,1-abs(metres-roadWidth/h)/7.5);
   strip(j,off,hw+extra,metres<roadWidth+.25?.004:.026,w>6.1&&metres>10?6:4,88000+metres);
   if(prev&&metres>roadWidth/h+3.2){
    for(const k of [-1,1]){
     const P=(v,y)=>v.off(k*v.w,y);
     beam(P(prev,-.35),off(k*(hw+extra),-.35),.157,.84,walk?0x736c5d:0x77776e);
    }
    if(walk&&j%2===0)beam(off(-hw,.033),off(hw,.033),.046,.017,0x968c76);
   }
   prev={off,p,w:hw+extra};
  }
 }
 // Raised road furniture sits outside the turning envelopes.
 const smooth=(i,k,n=2)=>{
  const row=gaps[k<0?0:1];
  for(let j=i-n;j<=i+n;j++)if(row[j])return false;
  return true;
 };
 function light(f,k,hw){
  const a=k*(hw+.99),O=(d,h)=>f.off(a-k*d,h);
  post(O(0,-.6),7.25,.125,0x808783,metal);
  for(let j=0;j<7;j++)post(O(0,j*.171),.171,.137,j%2?0xe9b21c:0x292a24);
  for(const [u,v,x,y] of [[0,6.61,.13,7.14],[.13,7.14,.54,7.49],[.54,7.49,1,7.62],[1,7.62,2.07,7.62]])
   beam(O(u,v),O(x,y),.077,.077,0x7d8683,metal,true);
  piece(O(2.21,7.61),[.962,.137,.339],f.yaw,0x4a504a,metal);
  piece(O(2.21,7.532),[.8,.043,.276],f.yaw,0xffeccf,bulb);
  lamps.push(O(2.21,7.409));
 }
 function signal(f,k,hw,warning=false){
  const O=(x,y,z=0)=>f.off(k*(hw+.99-x),y,z);
  post(O(0,-.64),6.22,.142,0x4d634e,metal);
  beam(O(0,5.48),O(3.77,5.48),.112,.112,0x4d634e,metal,true);
  beam(O(0,4.17),O(1.5,5.48),.084,.084,0x4d634e,metal,true);
  const cols=warning?[0xffb10e]:[0x412220,0x40391c,0x2adb8c];
  piece(O(3,5.2),[warning?.6:1.48,.577,.32],f.yaw,0x26352f);
  cols.forEach((c,i)=>{
   const x=3+(i-(cols.length-1)/2)*.412;
   piece(O(x,5.2,-.19*k),[.313,.313,.057],f.yaw,c,c===0x2adb8c||warning?bulb:metal);
   piece(O(x,5.41,-.29*k),[.371,.052,.339],f.yaw,0x25352f);
  });
 }
 let prev;
 for(let i=0;i<=last;i++){
  const f=frame(r,i),{p,off,dir,yaw}=f,hw=widths[i]/2,s=stations[i],br=i>=start&&i<=end;
  if(i===last)f.off=frame(north.route,0).off;
  const type=10+(gaps[0][i]?1:0)+(gaps[1][i]?2:0);
  strip(i,f.off,hw,i<4?.015:.036,type,90000+s);
  if(!i){prev={...f,hw};continue}
  if(br){
   beam(prev.off(0,-.39),off(0,-.39),hw*2+1.59,.84,0x716e61);
   for(const k of [-1,1])beam(prev.off(k*2.72,-1.05),off(k*2.72,-1.05),1.41,1.362,0x6a6b5c);
   if(i===start+8||i===end-8){
    beam(off(-4.72,-1.592),off(4.72,-1.592),1.485,1.195,0x79796e);
    for(const k of [-1,1])piece(off(k*2.69,-7.01),[1.25,11.05,1.64],yaw,0x65665c);
   }
  }
  for(const k of [-1,1]){
   if(i<9||abs(i-925)<6||!br&&!smooth(i,k,1)||i>last-4)continue;
   const O=(d,y,l=0)=>off(k*(hw+d),y,l);
   const bar=(d,y,w,h,c,m,round=false)=>beam(prev.off(k*(prev.hw+d),y),O(d,y),w,h,c,m,round);
   const terrain=west.slopes[Math.floor(i/8)][k<0?1:4]-p.y;
   const kerb=s<240||s>1290&&s<2390||s>3190&&s<3550;
   const stoneWall=!br&&!kerb&&terrain>1.9;
   if(!shoulderProfile(i,k,O,bar,yaw,piece,metal,cats,stone)){
   bar(.237,-.175,.527,.423,0x7d7d72);
   if(br){
    bar(.37,.087,.84,.197,0x979385);
    bar(.508,.361,.31,.422,0x605d4d);
    bar(.509,1.019,.283,.185,0x77735e);
    for(let t=0;t<4;t++)piece(O(.509,.742,.49*t),[.173,.417,.132],yaw,0x615c51);
    if(i%5===0)piece(O(.508,.72),[.438,.95,.464],yaw,0x827d6c);
   }else if(kerb){
    bar(.965,.041,1.72,.245,0x929083);
    bar(.136,.091,.19,.199,0xaea99e);
    if(i%2===1)piece(O(.373,.173),[.339,.018,.608],yaw,0x444941,metal);
   }else if(stoneWall){
    const h=min(3.23,.43+terrain*.29);
    bar(.813,h/2-.52,.611,h+1.034,0x777b68,stone);
    bar(.813,h+.02,.696,.087,0x7a7b6b);
    bar(.338,.018,.315,.069,0x4b4b42);
    if(i%3===2)piece(O(.337,.061),[.346,.017,.678],yaw,0x343b38,metal);
   }else if(s<5310){
    bar(.444,.194,.347,.632,0x77776a,stone);
    bar(.42,.672,.116,.105,0x675d47,metal,true);bar(.42,.947,.129,.131,0x594d3c,metal,true);
    piece(O(.43,.689),[.214,.796,.208],yaw,0x605643);
    if(i%2===0)piece(O(.285,.733),[.061,.083,.142],yaw,0xf4c755,cats);
   }else{
    bar(.273,.667,.143,.277,0x8b9193,metal);
    if(!(i%2))post(O(.352,-.277),1.134,.12,0x767d7e,metal);
   }
   }
   const a=prev.off(k*(prev.hw+.127)),b=O(.127,0);
   barriers.push([a.x,a.z,b.x,b.z]);
   if(!br&&abs(i-925)>15&&i%17===6&&(i<2538||i>2582)&&k===(s<2420||i>2718?-1:1)&&smooth(i,k,3))light(f,k,hw);
  }
  if([54,790,917,1148,1675,2202].includes(i))signal(f,1,hw);
  if([70,802,933,1164,1690,2217].includes(i))signal(f,-1,hw);
  if(i===2550)signal(f,1,hw);
  if(i===2579)signal(f,-1,hw);
  if(i%3===1&&i>9&&smooth(i,-1,0)&&smooth(i,1,0))piece(off(0,.05),[.084,.022,.103],yaw,0xd7a239,cats);
  if(s>2230&&i%6===0&&i>21&&i<last-22&&!(i>=2190&&i<=2232||i>=2360&&i<=2400||i>=2540&&i<=2580)){
   const next=frame(r,i+11),prior=frame(r,i-11),bend=next.dir.x*prior.dir.z-next.dir.z*prior.dir.x;
   const k=bend>0?1:-1;
   if(abs(bend)>.486&&smooth(i,k,3)){
    const O=off(k*(hw+.69),.08);
    const v=dir.clone().multiplyScalar(k);
    sign(O,v,bend>0?'L':'R','','arrow',.79,.93,1.37);
    sign(O.clone().addScaledVector(v,.119),v.negate(),bend>0?'R':'L','','arrow',.79,.93,1.37);
   }
  }
  prev={...f,hw};
 }
 const boards=[
 [41,-1,'文大・菁山路  ↖','Chinese Culture University'],[144,1,'陽明山  ↑','Yangmingshan'],
 [609,1,'福壽橋','Fushou Bridge'],[661,-1,'福壽橋','Fushou Bridge'],[699,-1,'文化大學  ↑','Chinese Culture University'],
 [904,1,'←  竹子湖　中山樓  ↗','Zhuzihu       Chungshan Hall'],[946,-1,'中山樓  ↖　文大  →','Chungshan Hall       Shanzihou'],
 [1133,1,'竹子湖・金山  ↑','Zhuzihu    Jinshan'],[1174,-1,'中山樓・台北  ↑','Chungshan Hall   Taipei'],
 [1659,1,'遊客中心  ↖','Visitor Center'],[1702,-1,'遊客中心  ↗','Visitor Center'],[2184,1,'←  中興路','Zhongxing Rd.'],
 [2535,1,'←  竹子湖　小油坑  ↑','Zhuzihu      Xiaoyoukeng'],[2595,-1,'台北  ↑　竹子湖  ↗','Taipei     Zhuzihu'],[3014,1,'小油坑橋  ↑','Xiaoyoukeng Bridge']];
 for(const [i,k,msg,en] of boards){
  const f=frame(r,i),wide=msg.length>8;
  sign(f.off(k*(widths[i]/2+1.52)),f.dir.multiplyScalar(k),msg,en,i===609||i===661||i===1659||i===1702?'park':'green',wide?3.9:3.06,wide?1.29:1.07,2.144);
 }
}
