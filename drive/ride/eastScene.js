import {approach} from './approach.js';
import {north} from './north.js';
import {bridgePark} from './bridgePark.js';
import {westScene} from './westScene.js';
import {xiaoyou} from './xiaoyou.js';
import * as T from '../vendor/three.module.min.js';
import east from './eastRoads.js';
import {legs} from './network.js';
const {abs,cos,sin,min,max,PI,hypot}=Math;
const V=T.Vector3;
const boards=[
 ['short',790,'至善路三段  ↑','Zhishan Rd. Sec. 3'],['short',3153,'336 巷  ↱','Lane 336'],
 ['short',4081,'萬溪左線  ↱','Wanxi Rd.'],['short',4348,'↰  萬溪右線','Wanxi Rd.'],
 ['short',5418,'萬崁公路  ↑','Wankan Rd.'],['short',7114,'萬崁路  ↱','Wankan Rd.'],
 ['short',10256,'內中福路  ↑','Neizhongfu Rd.'],['short',east.split-35,'↰ 太和路　萬里 ↑','Taihe Rd.        Wanli'],
 ['short',13079,'麗水路  ↱','Lishui Rd.'],['short',13896,'員潭路  ↑','Yuantan Rd.'],
 ['short',east.shortMerge-38,'↰ 加投路・金山','Jinshan'],['short',east.short.length-32,'中正路  ↱','Zhongzheng Rd.'],
 ['long',13042,'瑪鋉路  ↑','Malian Rd.'],['long',13539,'北部濱海公路  ↑','North Coast'],
 ['long',east.longTunnel[0]-26,'萬里隧道','Wanli Tunnel'],['long',east.longMerge-84,'金山  ↑','Jinshan']
];
export function eastRoad({geo,vertex,tri,pos,beam,post,piece,sign,lamps,bulb,metal,cats,barriers,stone}){
 westScene({vertex,tri,pos,beam,post,piece,sign,lamps,bulb,metal,cats,barriers,stone});
 const site={geo,vertex,tri,pos,beam,post,piece,sign,lamps,bulb,metal,cats,barriers,stone};
 approach(site);north(site);bridgePark(site);
 xiaoyou({vertex,tri,pos,beam,post,piece,sign,lamps,bulb,metal,cats,barriers,stone});
 function corner(x,y,z,angle,radius,upper,lower){
  const p=new V(x,y,z),dir=new V(sin(angle),0,-cos(angle)),right=new V(-dir.z,0,dir.x);
  for(const k of [-1,1]){
   const a=p.clone().addScaledVector(right,k*1.146);
   post(a.clone().setY(y-.52),4.624,.12,0x77786f,metal);
   for(let j=0;j<7;j++)post(a.clone().setY(y+.207*j),.21,.126,j%2?0xf1be2d:0x292d2c);
  }
  sign(p,dir,...upper,'green',3.837,1.128,2.884,true);
  sign(p,dir,...lower,'green',3.837,1.128,1.69,true);
  // Small hardstanding under the roadside sign.
  piece(p.clone().setY(y-.128),[4.68,.445,radius],-angle,0x8b877e);
 }
 corner(8847.35,east.short[east.split+10][1],-565.59,.55,1.691,['↖ 太和路　員潭','Taihe Rd.   /   Yuantan'],['萬里　濱海公路 ↗','Wanli   /   North Coast']);
 corner(6733.73,east.short[east.shortMerge-16][1],-5789.94,.347,1.744,['↖ 金山　中山路','Jinshan   /   Zhongshan Rd.'],['萬里　台２線 ↗','Wanli   /   Provincial Hwy 2']);
 for(const [k,lo,hi,id] of legs){
  const pts=east[k],widths=east[k+'Widths'],bank=east[k+'Bank'];
  const [mouth,exit]=east.longTunnel;
  let prev,phase=0;
  for(let i=lo;i<=hi;i++){
   const p=new V().fromArray(pts[i]);
   const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)];
   const dir=new V(b[0]-a[0],0,b[2]-a[2]).normalize(),side=new V(-dir.z,0,dir.x);
   const yaw=Math.atan2(-side.z,side.x),hw=widths[i]*.5;
   const tilt=bank[i],off=(d,h=0)=>p.clone().addScaledVector(side,d).setY(p.y+h+tilt*d);
   const tunnel=id===2&&i>=mouth&&i<=exit;
   const bridge=east[k+'Bridges'].some(([a,b])=>i>=a&&i<=b);
   const fork=abs(i-east.split)<29||abs(i-east[k+'Merge'])<30;
   const busy=i<1240||i>=(id===1?15696:13044);
   if(prev)phase+=p.distanceTo(prev.p);
   const start=pos.length/3;
   // Unique stations above the main route's range. lane.z supplies the
   // marking class. The two branches share their first and last road strips.
   const openLines=(i>east.split+1&&i<east.split+(id===1?15:14))||
    (i>east[k+'Merge']-(id===1?22:21)&&i<east[k+'Merge']-10);
   const kind=i<14||i>pts.length-21||openLines?4:i<294?5:tunnel?7:6;
   const deck=id===1?(i<275?.058:i>pts.length-35?.043:.026):.035;
   for(const d of [-hw,0,hw])vertex(off(d,deck),d,hw,kind,40000+phase);
   if(prev)for(let n=start-3;n<start-1;n++)tri.push(n,n+1,n+3,n+1,n+4,n+3);
   if(prev&&fork){
    // Continue the drainage lip through each outside corner. The inside
    // of both Y junctions is unobstructed, including the offset left turn.
    const n=i-east.split,m=i-east[k+'Merge'];
    const outer=i<east.split+40?(id===1&&n>3?-1:1):(id===1?-1:1);
    const curb=(k,d,h,w,t,c,mat)=>beam(prev.off(k*(prev.hw+d),h),off(k*(hw+d),h),w,t,c,mat);
    curb(outer,.36,-.066,.75,.216,0x8a8981);
    if(!openLines&&(n<2||n>14||m< -22||m> -9)&&!(id===2&&n<=10)&&!(id===2&&m>=-11))curb(-outer,.34,-.071,.72,.211,0x797b78);
    if(i===east.split+1&&id===1||i===east.shortMerge-23&&id===1){
     // Advance bar, with a short row of raised white reflectors.
     piece(off(hw*.5,.056),[hw-.45,.017,.25],yaw,0xe5e3c9);
     for(let j=0;j<5;j++)piece(off(.52+j*.61,.064).addScaledVector(dir,-.42),[.12,.029,.077],yaw,0xf3ead0,cats);
    }
    if(i%10===0&&!(id===1&&(n===12||m===-24))&&!(id===2&&n<=15)&&!(id===2&&m>=-17)){
     const d=outer*(hw+.87);
     post(off(d,-.38),6.93,.163,0x8d908b,metal);
     for(let j=0;j<8;j++)post(off(d,.14+.179*j),.182,.166,j%2?0xffbc37:0x22231f);
     beam(off(d,5.75),off(d-outer*1.1,6.75),.089,.085,0xa1a098,metal,true);
     piece(off(d-outer*1.45,6.75),[.89,.13,.284],yaw,0x656963,metal);
     piece(off(d-outer*1.45,6.684),[.81,.034,.246],yaw,0xffe9be,bulb);
     lamps.push(off(d-outer*1.45,6.64));
    }
   }
   if(prev&&!fork&&i>298&&i<pts.length-33){
    const curve=dir.x*prev.dir.z-dir.z*prev.dir.x;
    for(const k of [-1,1]){
     const edge=(d,h=0)=>off(k*(hw+d),h);
     const strip=(d,h,w,t,c,m)=>beam(prev.off(k*(prev.hw+d),h),edge(d,h),w,t,c,m);
     const A=prev.off(k*prev.hw),B=edge(0);
     const open=busy&&!bridge&&!tunnel;
     if(!open)barriers.push([A.x,A.z,B.x,B.z]);
     // Service bench and drain at the toe of the cut.
     strip(.36,-.166,.768,.358,tunnel?0x726f63:busy?0x989789:0x77786a);
     if(tunnel){
      strip(.46,1.47,.44,3.28,0x707371);
      strip(.2,1.13,.102,.147,0xc6a26c);
      strip(.2,.26,.24,.51,0x404543);
      if(i%8===0)piece(edge(.152,1.12),[.062,.075,.19],yaw,0xe6d6ac,cats);
     }else if(bridge||!busy&&((sin(i*.009)>0?1:-1)===k||k*curve>.019)||busy&&id===2&&i>13565&&k>0){
      strip(.28,.61,.16,.295,bridge?0xb8b9aa:0x919690,metal);
      strip(.258,.759,.185,.033,0xc1c6bb,metal);
      if(i%2===0)post(edge(.3,-.32),1.11,.104,0x74797b,metal);
      if(i%6===0)piece(edge(.28,.83),[.094,.113,.098],yaw,0xfeb92a,cats);
      if(bridge)strip(.19,.11,.47,.46,0x757970);
     }else if(!busy){
      const h=.38+.27*sin(i*.025)**2;
      strip(.775,h*.5-.205,.32,h+.42,0x646751,stone);
      strip(.775,h,.36,.07,0x939383);
      if(i%8===0)post(edge(.7,h),.37,.067,0xebd49b,metal);
     }else if(i<pts.length-70){
      strip(.82,-.083,1.56,.44,0x97938a);
      strip(.092,.134,.16,.048,0xa34436);
     }
    }
    if(bridge)beam(prev.off(0,-.39),off(0,-.39),hw*2+.54,.8,0x858787);
    if(tunnel){
     // Vaulted concrete lining, rib joints, raised cable trays and luminaires.
     const portal=i===mouth||i===exit;
     const rib=i%6===0||portal;
     if(portal){
      for(const k of [-1,1]){
       piece(off(k*(hw+1.07),2.77),[1.75,6.42,1.96],yaw,0x928d80,stone);
       piece(off(k*(hw+1.07),5.93),[2.02,.23,2.24],yaw,0xaba69b);
       for(let j=0;j<7;j++)piece(off(k*(hw+.41),.25+j*.294),[.37,.292,2.08],yaw,j%2?0x282724:0xe6aa2e);
      }
      piece(off(0,7.837),[12.9,1.814,1.854],yaw,0x847f76);
      piece(off(0,8.773),[13.34,.208,2.22],yaw,0xc1bfb3);
      if(i===mouth)sign(off(0).addScaledVector(dir,-1.38),dir,'萬  里  隧  道','WANLI TUNNEL','park',4.08,1.34,7.154,true);
     }
     const depth=min(12,i-mouth,exit-i);
     if(!portal)piece(off(0,7.83+depth*.14),[12.1,1.11+.28*depth,2.28],yaw,0x656e49,stone);
     for(const k of [-1,1]){
      if(!portal)piece(off(k*(hw+1.36),4.03),[1.89,8.61,2.31],yaw,0x666458);
     }
     for(let j=0;j<14;j++){
      const a=PI*(j+.5)/14,r=hw+.46;
      const d=r*cos(a),h=3.02+r*sin(a)*.81;
      const rot=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,Math.atan2(.81*cos(a),-sin(a)),'YXZ'));
      piece(prev.off(d,h).lerp(off(d,h),.5),[1.21,.32,p.distanceTo(prev.p)+.12],rot,portal?0xb5b2a7:rib?0x464747:0x575b5b);
     }
     if(i%6===0)for(const k of [-1,1]){
      piece(off(k*2.85,5.65),[.178,.068,1.93],yaw,0xffebbd,bulb);
      if(k===1)lamps.push(off(.12,5.5));
     }
    }else if(i%(busy?16:29)===0){
     const d=hw+.66;
     post(off(d,-.58),7.37,.16,0x919393,metal);
     for(let j=0;j<6;j++)post(off(d,.14+.193*j),.202,.17,j%2?0xf8bb2d:0x20211f);
     beam(off(d,5.67),off(d-1.36,6.94),.093,.083,0xa0a49e,metal,true);
     piece(off(d-1.92,6.943),[1.27,.116,.362],yaw,0x596169,metal);
     piece(off(d-2.04,6.879),[.78,.041,.32],yaw,0xffe3af,bulb);
     lamps.push(off(d-2,6.72));
    }
   }
   for(const [key,num,label,en] of boards)
    if(k===key&&num===i)sign(off(hw+1.55),dir,label,en,'green',3.44,1.41,1.92);
   prev={p,hw,off,dir};
  }
 }
}
