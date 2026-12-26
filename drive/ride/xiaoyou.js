// 台 2 甲 西側。This is part of the Jinshan scene: same road shader, lights,
// collision grid, tyres and spring dynamics. No second scene is loaded.
import * as T from '../vendor/three.module.min.js';
import data from './xiaoyouRoad.js';
const V=T.Vector3,{abs,max,min,PI}=Math;
// The survey for the south parking area uses the approach elevation.
export function parkingDistance(x,z){
 if(x< -3642||x> -3528||z< -2160||z> -2086)return 1000;
 let inside=false,d2=1e6;
 const lot=data.lot;
 for(let i=0,j=lot.length-1;i<lot.length;j=i++){
  const [a,,b]=lot[i],[A,,B]=lot[j],dx=A-a,dz=B-b;
  if((b>z)!==(B>z)&&x<a+dx*(z-b)/dz)inside=!inside;
  const u=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  d2=min(d2,(x-a-u*dx)**2+(z-b-u*dz)**2);
 }
 return inside?0:Math.sqrt(d2);
}
export const lotY=x=>754.021+.002*(x+3628.74);
export function xiaoyou({vertex,tri,pos,beam,post,piece,sign,lamps,bulb,metal,cats,barriers,stone}){
 const {route,widths,bridge:[start,end],arms,stations:s}=data;
 const last=route.length-1;
 const slab=new T.Shape();
 slab.moveTo(-.79,.16);
 for(const [u,v] of [[-.791,.79],[-.67,.98],[-.51,1.034],[-.37,1.001],[-.18,1.111],[-.096,1.071],[.012,1.109],[.165,1.055],[.317,1.128],[.49,1.036],[.614,1.05],[.793,.832],[.789,.16]])slab.lineTo(u,v);
 slab.closePath();
 const marker=new T.ExtrudeGeometry(slab,{depth:.382,bevelThickness:.033,bevelSize:.034,bevelSegments:2});
 marker.translate(0,0,-.191);
 function frame(pts,i){
  const p=new V().fromArray(pts[i]),a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)];
  const dir=new V(b[0]-a[0],0,b[2]-a[2]).normalize(),right=new V(-dir.z,0,dir.x);
  const yaw=Math.atan2(-dir.x,-dir.z);
  return {dir,yaw,p,off:(d,h=0,l=0)=>p.clone().addScaledVector(right,d).addScaledVector(dir,l).setY(p.y+h)};
 }
 const gap=(i,k,lim=0)=>arms.some(([a,side,w])=>side===k&&abs(s[a]-s[i])<w*.68+3.4+lim);
 function strip(j,off,hw,y,kind,station){
  const n=pos.length/3;
  for(const x of [-hw,0,hw])vertex(off(x,y),x,hw,kind,station);
  if(j)for(let i=n-3;i<n-1;i++)tri.push(i,i+1,i+3,i+1,i+4,i+3);
 }
 // Lay a concrete apron over the original parking footprint. Keep the
 // entrance level with its feeder lane rather than the hillside beyond.
 const lot=data.lot.map(([x,y,z])=>new V(x,lotY(x)+.041,z));
 const indices=T.ShapeUtils.triangulateShape(lot.map(p=>new T.Vector2(p.x,p.z)),[]);
 const offset=pos.length/3;
 for(const p of lot)vertex(p,0,5,4,83678);
 for(const [a,b,c] of indices)tri.push(offset+a,offset+c,offset+b);
 function ground(x,z,h=0){return new V(x,lotY(x)+.041+h,z)}
 for(let j=1;j<lot.length-1;j++){
  const p=lot[j],q=lot[j+1];
  beam(p.clone().add(new V(0,-.24,0)),q.clone().add(new V(0,-.24,0)),.243,.83,0x969285);
  barriers.push([p.x,p.z,q.x,q.z]);
 }
 for(const [row,c] of [[-2109,8],[-2126,13]]){
  for(let j=0;j<=c;j++){
   const x=-3547-j*2.61;
   beam(ground(x,row,.011),ground(x,row-5.36,.011),.109,.016,0xe5e3d9);
   if(j<c)beam(ground(x-.28,row-.61,.076),ground(x-2.28,row-.61,.076),.21,.145,0xa3a196);
  }
  beam(ground(-3547,row,.011),ground(-3547-c*2.61,row,.011),.094,.016,0xf5f1dc);
 }
 // Motor entrances and pedestrian crossings extracted at shared OSM nodes.
 for(const [index,side,width,id,name,line] of arms){
  let prev;
  for(let j=0;j<line.length;j++){
   const {off,p}=frame(line,j),hw=width*.5;
   strip(j,off,hw,j<3?.005:.027,width>=6?6:4,83300+j*2);
   if(id!==230730599&&prev&&j>=4)for(const k of [-1,1]){
    beam(prev(k*hw,-.51),off(k*hw,-.51),.146,1.05,width<2?0x786e5b:0x777872);
    if(width<2&&j%2===0)beam(off(-hw,.034),off(hw,.034),.053,.022,0x7a7569);
   }
   prev=off;
  }
 }
 let old;
 for(let i=0;i<=last;i++){
  const f=frame(route,i),{p,dir,off,yaw}=f,hw=widths[i]/2,br=i>=start&&i<=end;
  const edge=i>last-6?4:br?9:8;
  strip(i,off,hw,i>last-3?.012:.036,edge,80000+s[i]);
  if(!i){old={off,hw};continue}
  const prev=old;old={off,hw};
  const deck=i>start&&i<=end;
  if(deck){
   beam(prev.off(0,-.342),off(0,-.342),10.79,.69,0x817c74);
   for(const k of [-1,1])beam(prev.off(k*2.1,-.929),off(k*2.1,-.929),1.302,1.327,0x737069);
   if((i-start)%15===1){
    beam(off(-4.46,-1.62),off(4.46,-1.62),1.87,1.22,0x77716b);
    for(const k of [-1,1]){
     beam(off(k*2.37,-1.94),off(k*1.44,-7.2),1.42,1.65,0x706f67);
     piece(off(k*1.44,-16.1),[1.67,19.2,1.92],yaw,0x6c6960);
    }
   }
   if(i===start+1||i===end||i===start+31)for(const l of [-.1,.1])
    beam(off(-hw,.046,l),off(hw,.046,l),.075,.018,0x383936,metal);
  }
  for(const k of [-1,1]){
   if(!deck&&(k===1&&i>=116&&i<=127||gap(i,k)||gap(i-1,k)||i>last-10))continue;
   const bar=(d,y,w,h,c,m)=>beam(prev.off(k*(prev.hw+d),y),off(k*(hw+d),y),w,h,c,m);
   if(deck){
    bar(.841,.091,1.696,.241,0x706a61);
    bar(.094,.153,.185,.175,0xb7b09d);
    // Brick walkways, concrete parapet and three dark tubular rails.
    for(const d of [.45,.85,1.25])bar(d,.215,.017,.009,0x595750);
    for(const t of [.02,.26,.5,.74]){
     const a=prev.off(k*(prev.hw+.21),.215).lerp(off(k*(hw+.21),.215),t);
     const b=prev.off(k*(prev.hw+1.45),.215).lerp(off(k*(hw+1.45),.215),t);
     beam(a,b,.018,.008,0x56524c);
    }
    bar(1.55,.349,.346,.34,0x6b6258);
    for(const y of [.666,.883,1.105]){
     const d=(y-.48)*.34;
     beam(prev.off(k*(prev.hw+1.46+d),y),off(k*(hw+1.46+d),y),.073,.073,0x645246,metal,true);
    }
    beam(off(k*(hw+1.45),.45),off(k*(hw+1.71),1.176),.137,.139,0x42372f,metal);
    for(let j=0;j<7;j++){
     const curl=t=>off(k*(hw+1.786-.098*Math.cos(t)),1.121+.098*Math.sin(t));
     beam(curl(j*.776),curl((j+1)*.776),.071,.065,0x44382f,metal);
    }
    piece(off(k*(hw+1.55),.486),[.213,.19,.28],yaw,0x463e37,metal);
    const A=prev.off(k*(prev.hw+.039)),B=off(k*(hw+.039));
    barriers.push([A.x,A.z,B.x,B.z]);
   }else{
    bar(.175,-.085,.405,.243,0x867d6e);
    const hillside=(i<210&&k>0)||(i>=210&&i<395&&k<0)||(i>=500&&i<=940&&k>0)||(i>955&&k<0);
    if(i<=1180){
     const park=k===1&&(i>=190&&i<=201||i>=446&&i<=455||i>=824&&i<=893)||k<0&&(i>=739&&i<=782);
     const tube=k<0&&(i>=74&&i<127||i>=189&&i<250||i>=912&&i<1027);
     if(!park&&tube){
      for(const h of [.255,.618])beam(prev.off(k*(prev.hw+.44),h),off(k*(hw+.44),h),.115,.115,0xa29c8c,undefined,true);
      if(i%2===0){
       piece(off(k*(hw+.44),.263),[.29,.993,.35],yaw,0x99968a);
       if(i<127)piece(off(k*(hw+.44),.802),[.117,.117,.045],yaw,0x9d3526,cats);
      }
     }else if(!park&&k<0&&i<74){
      bar(.29,.157,.476,.596,0x79756d,stone);
      if(i%2===0)bar(.042,.302,.032,.116,0xd7ad52,cats);
     }else if(!park&&(k>0||i>214&&i<560)){
      bar(.309,.028,.412,.032,0x636059);
      if(i%3===1)for(let j=0;j<8;j++){
       const slat=(d)=>off(k*(hw+d),.055,.082*j);
       beam(slat(.095),slat(.512),.048,.019,0x353a39,metal);
      }
     }
    }else if(hillside){
     const h=.84+.41*Math.sin(s[i]/18)+.14*Math.sin(s[i]*.155);
     bar(.62,h*.5-.51,.518,h+1.026,0x929183,stone);
     bar(.62,h+.018,.573,.094,0x858578);
     if(i%4===1)beam(off(k*(hw+.045),.057),off(k*(hw+.34),.057),.493,.022,0x454642,metal);
    }else{
     bar(.31,.647,.129,.247,0x85857e,metal);bar(.31,.719,.18,.058,0xacaaa4,metal);
     if(i%2===0){post(off(k*(hw+.31),-.48),1.3,.116,0x6b6b63);piece(off(k*(hw+.216),.674),[.056,.078,.084],yaw,k>0?0xe5dec7:0xe8a442,cats)}
    }
    const A=prev.off(k*(prev.hw+.23)),B=off(k*(hw+.23));
    if(i>2)barriers.push([A.x,A.z,B.x,B.z]);
   }
   if(i%18===7&&!gap(i,k,5)&&(br||k===(i<129||i>840&&i<1181?-1:1))){
    const d=hw+(br?1.33:.67);
    post(off(k*d,-.48),7.49,.131,0x87847c);
    const rod=(a,b,c,e)=>beam(off(k*(d-a),b),off(k*(d-c),e),.076,.076,0x85837b,metal,true);
    rod(0,6.92,.12,7.41);rod(.12,7.41,.46,7.71);rod(.46,7.71,1.07,7.96);rod(1.07,7.96,2.51,8.024);
    piece(off(k*(d-2.53),7.982),[.93,.145,.325],yaw,0x474742,metal);
    piece(off(k*(d-2.53),7.898),[.776,.05,.271],yaw,0xffe9c3,bulb);
    lamps.push(off(k*(d-2.53),7.756));
   }
  }
  if(i%3===0&&i<last-6)piece(off(0,.055),[.094,.023,.078],yaw,0xf3ac27,cats);
  if(br&&(i-start)%9===0&&i>=start+9&&i<end)sign(off(hw+1.572,.205),dir,'L','','arrow',.656,.819,1.15);
  if(i===start||i===end){
   const face=i===start?dir:dir.clone().negate();
   for(const k of [-1,1]){
    const side=k*(hw+1.072);
    piece(off(side,.025),[1,1,1],yaw,0x756e61,undefined,marker);
    piece(off(side,.222),[1.626,.288,.501],yaw,0x766e61);
    sign(off(side,0,i===start?-.287:.287),face,'小油坑橋','','tablet',1.308,.39,.512,true);
   }
  }
  if(i===last-31)sign(off(hw+1.23),dir,'↖ 金山　冷水坑 ↗','Jinshan     Lengshuikeng','green',4.02,1.44,2.36);
  if(i===931)sign(off(-hw-.77),dir,'2甲','','shield',.668,.779,1.79);
 }
}
