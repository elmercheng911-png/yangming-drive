import {taiwanAtlas} from '../coast/twmap.js';
import junctions from '../ride/intersections.js';
// North-up survey map. Terrain tint and slope shading use the same surface
// as the tyres. The mini-map draws a moving window instead of a 33 km path.
export function atlas(g,car){
 const mini=document.getElementById('map').getContext('2d');
 const full=document.getElementById('atlas').getContext('2d');
 const base=document.createElement('canvas');base.width=680;base.height=530;
 const c=base.getContext('2d'),points=g.route,n=points.length-1;
 const scale=g.studySource?g.mapScale:g.danda?g.mapScale:g.taroko?.016:g.coast?.00775:g.miyagi?.031:.026,center=g.studySource?g.mapX:g.danda?g.mapX:g.taroko?350:g.coast?340:g.miyagi?223:312,cy=g.studySource?g.mapY:g.danda?g.mapY:g.taroko?0:g.coast?207:221,X=x=>center+scale*x,Z=z=>cy+scale*z;
 const paths=g.network?.paths||[g],maxH=points.reduce((h,p)=>Math.max(h,p[1]),1);
 const gold='#ffca79',cream='#fff5e3',ink='#14221f';
 function plot(ctx,a,b,stroke,width,x,z,step=1,points=g.route){
  ctx.beginPath();
  for(let i=a;i<b;i+=step)ctx.lineTo(x(points[i][0]),z(points[i][2]));
  ctx.lineTo(x(points[b][0]),z(points[b][2]));
  ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.lineCap=ctx.lineJoin='round';ctx.stroke();
 }
 function dot(ctx,x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
 }
 function pointer(ctx,x,y,size){
  ctx.save();ctx.translate(x,y);ctx.rotate(car.yaw);ctx.scale(size,size);
  ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(16,17);ctx.lineTo(0,10);ctx.lineTo(-16,17);ctx.closePath();
  ctx.lineWidth=5;ctx.strokeStyle=ink;ctx.fillStyle=cream;ctx.stroke();ctx.fill();ctx.restore();
 }
 function backdrop(){
  const data=c.createImageData(680,442);
  for(let j=0;j<442;j++){
   let prev=0;
   for(let i=0;i<680;i++){
    const x=(i-center)/scale,z=(j-cy)/scale;
    const h=g.coast?g.atlasHeight(x,z):g.height(x,z);
    const f=17+Math.min(41,h*(g.danda?.014:.037))+Math.max(-10,Math.min(12,(prev-h)*.55))+(h>2&&h%100<6?7:0);
    data.data.set(h<.3||!g.coast&&!g.miyagi&&i>538&&j<35+.71*(i-538)&&h<3.?[21,49,59,255]:[f-3,f+11,f+5,255],4*(j*680+i));prev=h;
   }
  }
  c.putImageData(data,0,0);
  if(g.taroko||g.danda){
   c.beginPath();for(const [x,,z] of g.river.river)c.lineTo(X(x),Z(z));
   c.strokeStyle='#4ec6bc';c.lineWidth=2.5;c.stroke();
  }
  for(const p of paths)if(p!==g&&p.trail!==4){
   plot(c,p.spawns[0].index,p.route.length-1,'#11211e',7,X,Z,4,p.route);
   plot(c,p.spawns[0].index,p.route.length-1,'#85baba',3.5,X,Z,4,p.route);
  }
  plot(c,g.spawns[0].index,n,'#121811',9,X,Z,3);plot(c,g.spawns[0].index,n,gold,4.6,X,Z,3);
  c.textAlign='center';c.textBaseline='middle';c.font='bold 22px sans-serif';
  c.fillStyle=cream;c.fillText('↑ N',50,40);
  // Group the two Jinshan starts into one callout so nearby labels stay apart.
  const labels=g.studySource||g.coast||g.miyagi?g.callouts:g.trail===5?[[0,77,390,'故宮正門'],[1,55,321,'仰德大道'],[2,314,285,'文大商圈'],[3,72,241,'中山樓'],[4,56,158,'小油坑橋'],[5,211,73,'馬槽橋'],[6,352,189,'上磺溪'],[7,369,105,'老街入口']]:g.trail===4?[[0,85,390,'故宮正門'],[1,67,315,'仰德大道'],[2,316,309,'菁山路'],[3,315,206,'冷水坑'],[4,56,96,'小油坑橋'],[5,48,153,'竹子湖'],[6,51,222,'中山樓'],[7,71,270,'福壽橋']]:g.trail===3?[[0,49,218,'小油坑橋'],[2,35,147,'巴拉卡'],[3,214,110,'小油坑'],[4,343,165,'馬槽橋'],[5,375,236,'上磺溪'],[7,383,110,'老街入口']]:g.trail?[[0,69,389,'故宮正門'],[1,133,323,'至善三段'],[2,211,270,'336 巷'],[3,386,362,'萬溪'],[4,421,298,'萬崁路'],[5,491,244,'中福'],g.trail===1?[6,338,175,'員潭路']:[6,550,94,'萬里'],[7,334,80,'老街入口']]:[[0,80,388,'故宮正門'],[1,63,314,'仰德大道'],[2,68,249,'菁山路'],[3,114,195,'冷水坑'],[4,226,110,'馬槽橋'],[5,368,205,'上磺溪'],[6,244,82,'金山・老街入口']];
  for(const [i,x,y,name] of labels){
   let p=g.spawns[i],u=X(p.x),v=Z(p.z),w=!g.coast&&!g.miyagi&&i===6&&!g.trail?213:40+24*name.length;
   c.strokeStyle='#f5e7cd90';c.lineWidth=2;
   c.beginPath();c.moveTo(u,v);c.lineTo(x+w/2,y);c.stroke();dot(c,u,v,6,ink);dot(c,u,v,4,gold);
   c.fillStyle='#12201cef';c.beginPath();c.roundRect(x-14,y-20,w,40,11);c.fill();
   c.fillStyle=gold;c.textAlign='left';c.fillText(!g.coast&&!g.miyagi&&i===6&&!g.trail?'7–8':i+1,x-3,y+1);
   c.fillStyle=cream;c.fillText(name,x+(g.coast&&i>=9?31:!g.coast&&!g.miyagi&&i===6&&!g.trail?44:21),y+1);
  }
  if(!g.trail&&g.network?.xiaoyou){
   const p=g.network.xiaoyou.route[127];
   c.strokeStyle='#9ec9c3';c.beginPath();c.moveTo(X(p[0]),Z(p[2]));c.lineTo(155,139);c.stroke();
   c.fillStyle=ink;c.beginPath();c.roundRect(22,116,139,40,11);c.fill();
   c.fillStyle='#b8e8df';c.fillText('小油坑橋',40,136);
  }
  const last=points[n];dot(c,X(last[0]),Z(last[2]),10,cream);dot(c,X(last[0]),Z(last[2]),6,'#f09744');
  c.fillStyle=cream;if(g.danda)c.fillText('林道終點',X(last[0])-60,Z(last[2])+33);else if(g.taroko)c.fillText('天祥',X(last[0])-63,Z(last[2])+2);else if(g.coast)c.fillText('頭城市區',X(last[0])+23,Z(last[2]));else if(g.miyagi)c.fillText('釣石神社',X(last[0])+23,Z(last[2]));else if(g.trail===4)c.fillText('文大',X(last[0])+16,Z(last[2])-12);else if(g.studySource)c.fillText('2 km',X(last[0])+20,Z(last[2])-12);else c.fillText('金山老街',X(last[0])+19,Z(last[2]));
  c.fillStyle=ink;c.fillRect(0,442,680,88);
  const max=maxH;
  c.fillStyle='#d6ded2';c.font='19px sans-serif';c.fillText('海拔',21,467);
  c.fillStyle=cream;c.font='bold 21px sans-serif';c.fillText(Math.round(max)+' m',20,500);
  c.beginPath();
  for(let i=0;i<=n;i+=8)c.lineTo(110+i/n*548,512-points[i][1]/max*55);
  c.lineTo(658,512);c.strokeStyle=gold;c.lineWidth=2;c.stroke();
  c.fillStyle='#efbd663d';c.fill();
 }
 let ready=false;
 return function draw(big,index){
  if(big){
   if(!g.miyagi&&!g.taroko&&!g.danda){taiwanAtlas(full,g,car,pointer);return}
   if(!ready){backdrop();ready=true}
   full.drawImage(base,0,0);
   pointer(full,X(car.x),Z(car.z),.88);
   dot(full,110+index/n*548,512-car.y/maxH*55,6,cream);
   return;
  }
  const x=v=>220+(v-car.x)*1.25,z=v=>220+(v-car.z)*1.25;
  mini.clearRect(0,0,440,440);mini.save();
  mini.beginPath();mini.arc(220,220,202,0,Math.PI*2);mini.clip();
  mini.fillStyle='#13211edb';mini.fillRect(0,0,440,440);
  mini.strokeStyle='#cce7cc13';mini.lineWidth=2;
  for(let i=-4;i<=4;i++){
   const a=220+62.5*i-car.x%50*1.25,b=220+62.5*i-car.z%50*1.25;
   mini.beginPath();mini.moveTo(a,0);mini.lineTo(a,440);mini.moveTo(0,b);mini.lineTo(440,b);mini.stroke();
  }
  const a=Math.max(0,index-370),b=Math.min(n,index+370);
  // The second fork and opposing carriageway remain visible when riding
  // any one of the three itineraries.
  if(g.danda){
   for(const line of [g.river.river,...g.river.tributaries,...g.river.lakes]){
    mini.beginPath();let up=true;
    for(const [a,,b] of line){
     if(Math.abs(a-car.x)>231||Math.abs(b-car.z)>231){up=true;continue}
     if(up)mini.moveTo(x(a),z(b));else mini.lineTo(x(a),z(b));up=false;
    }
    mini.strokeStyle='#4ec6bc';mini.lineWidth=4;mini.stroke();
   }
  }
  if(g.taroko){
   c.beginPath();for(const [x,,z] of g.river.river)c.lineTo(X(x),Z(z));
   c.strokeStyle='#4ec6bc';c.lineWidth=2.5;c.stroke();
  }
  for(const p of paths)if(p!==g&&p.trail!==4){
   mini.beginPath();let pen=false;
   for(let i=0;i<p.route.length;i+=3){
    const [u,,v]=p.route[i];
    if(Math.abs(u-car.x)>188||Math.abs(v-car.z)>188){pen=false;continue}
    if(pen)mini.lineTo(x(u),z(v));else mini.moveTo(x(u),z(v));pen=true;
   }
   mini.lineWidth=10;mini.strokeStyle='#92bfc7';mini.stroke();
  }
  if(g.network?.xiaoyou)for(const [,,,,,line] of g.network.xiaoyou.arms.concat(g.network.west.arms)){
   mini.beginPath();
   for(const [u,,v] of line)mini.lineTo(x(u),z(v));
   mini.strokeStyle='#96b2acbf';mini.lineWidth=4;mini.stroke();
  }
  if(g.coast||g.miyagi)for(const b of g.branches){
   if(Math.hypot(b.points[0][0]-car.x,b.points[0][2]-car.z)<420)plot(mini,0,b.points.length-1,'#95aaa5',b.width*1.2,x,z,1,b.points);
  }
  if(!g.coast&&!g.miyagi)for(const n of junctions){
   if(g.trail===4&&n.i>g.network.xiaoyou.join)continue;
   if(Math.abs(n.x-car.x)>227||Math.abs(n.z-car.z)>227)continue;
   for(const arm of n.arms){
    if(arm.crossing||arm.way===300330398||arm.way===264073859)continue;
    mini.beginPath();
    for(const [u,v] of arm.points)mini.lineTo(x(u),z(v));
    mini.strokeStyle=arm.w<3?'#96b29266':'#96b2acbf';
    mini.lineWidth=Math.max(2,arm.w*1.21);mini.stroke();
   }
  }
  plot(mini,a,b,'#101917',24,x,z);plot(mini,a,index,'#879b8b',13,x,z);
  plot(mini,index,b,gold,14,x,z);
  if(b===n){const [u,,v]=points[n];dot(mini,x(u),z(v),15,cream);dot(mini,x(u),z(v),10,'#e88c39')}
  mini.restore();mini.beginPath();mini.arc(220,220,202,0,Math.PI*2);
  mini.strokeStyle='#fff7eebb';mini.lineWidth=3;mini.stroke();
  mini.fillStyle=cream;mini.textAlign='center';mini.font='bold 26px Arial';mini.fillText('N',220,62);
  pointer(mini,220,220,1.2);
 }
}
