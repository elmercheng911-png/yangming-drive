// Fixed 7-inch instrument and separate telltale window. The fairing carries
// the console, so steer only the bars, never the case or the screen.
// Layout reference: kymco.com.tw/motor/xciting-x350, feature 10.
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
import {addWindshield} from '../ride/x350Body.js';
const {PI,sin,cos,round,abs,min,max,floor}=Math;

// Work in millimetres in the plane of the LCD. Batch all moulded parts,
// seals, buttons and the two chamfered recesses in one vertex-colour mesh.
function housing(){
 const p=[],n=[],rgb=[];
 function plate(points,back,front,bevel,hex,holes=[]){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  for(const hole of holes)shape.holes.push(new T.Path(hole.map(([x,y])=>new T.Vector2(x,y))));
  const solid=new T.ExtrudeGeometry(shape,{depth:front-back-2*bevel,bevelSize:bevel,
   bevelThickness:bevel,bevelSegments:2,curveSegments:1});
  const {position,normal}=solid.attributes,color=new T.Color(hex);
  for(let i=0;i<position.count;i++){
   p.push(position.getX(i)*.001,position.getY(i)*.001,(position.getZ(i)+back+bevel)*.001);
   n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
   rgb.push(color.r,color.g,color.b);
  }
  solid.dispose();
 }
 const cut=(w,top,bottom,r)=>[[-w+r,top],[w-r,top],[w,top-r],[w,bottom+r],
  [w-r,bottom],[-w+r,bottom],[-w,bottom+r],[-w,top-r]];
 const body=[[-78,71],[-63,71],[-56,67.7],[56,67.7],[63,71],[78,71],[100,49],
  [100,-47],[76,-71],[-76,-71],[-100,-47],[-100,49]];
 const ports=[cut(77,53.8,-37.8,3.6),cut(78,-44.6,-58.8,1.8)];
 plate(cut(65,35,-55,12),-62,-23,3.5,0x202328);
 plate(body.map(([x,y])=>[x*.976,y*.968]),-33,-7,3,0x181c20);
 plate(body,-9,-.8,1.5,0x121518);
 plate(body,-.8,4.9,1.45,0x383c42,ports);
 // The raised surround narrows the aperture at the lens edge.
 for(const s of [-1,1]){
  const cap=[[86,19],[93,28],[102,28],[105,24],[105,-13],[101,-17],[93,-17],[86,-9]];
  plate(cap.map(([x,y])=>[s*x,y]),-12,5.1,1.5,0x0a0d11);
  plate(cap.map(([x,y])=>[s*(95.5+(x-95.5)*.82),5+(y-5)*.88]),4.8,10.4,1.5,0x292e34);
 }
 const geo=new T.BufferGeometry();
 for(const [name,array] of [['position',p],['normal',n],['color',rgb]])
  geo.setAttribute(name,new T.Float32BufferAttribute(array,3));
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.13}));
 mesh.name='TFT / moulded case and rubber side keys';mesh.castShadow=mesh.receiveShadow=true;
 return mesh;
}
const white='#f4f8ff',red='#ff6278',cyan='#14cefb';
const angle=t=>PI*(.78+.144*t);
const dial=(r,t)=>[270+r*cos(angle(t)),189+r*sin(angle(t))];
function arc(c,r,a,b,w,color){
 c.beginPath();c.arc(270,189,r,angle(a),angle(b));c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function path(c,pts,w,col,close=false){
 c.beginPath();
 for(let i=0;i<pts.length;i++)c[i?'lineTo':'moveTo'](...pts[i]);
 if(close)c.closePath();
 c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function label(c,value,x,y,size,col=white,stretch=1,weight=700){
 c.save();c.translate(x,y);c.scale(stretch,1);c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
 c.font=weight+' '+size+'px Arial, sans-serif';c.fillText(value,0,0);c.restore();
}
// Wide, slanted, continuous strokes rather than a seven-segment LCD font.
const digits=[
 [[4,0],[31,0],[35,4],[35,24],[31,28],[4,28],[0,24],[0,4],[4,0],[8,0]],
 [[8,7],[14,0],[19,0],[19,28]],
 [[0,0],[31,0],[35,4],[35,10],[31,14],[4,14],[0,18],[0,28],[35,28]],
 [[0,0],[31,0],[35,4],[35,10],[31,14],[6,14],[31,14],[35,18],[35,24],[31,28],[0,28]],
 [[0,0],[0,14],[35,14],[29,14],[29,0],[29,28]],
 [[35,0],[0,0],[0,14],[31,14],[35,18],[35,24],[31,28],[0,28]],
 [[34,0],[4,0],[0,4],[0,24],[4,28],[31,28],[35,24],[35,18],[31,14],[0,14]],
 [[0,0],[35,0],[17,28]],
 [[4,14],[0,10],[0,4],[4,0],[31,0],[35,4],[35,10],[31,14],[4,14],[0,18],[0,24],[4,28],[31,28],[35,24],[35,18],[31,14]],
 [[1,28],[31,28],[35,24],[35,4],[31,0],[4,0],[0,4],[0,10],[4,14],[35,14]]
];
function speedText(c,speed){
 const chars=String(speed),step=chars.length===3?49:53;
 const w=chars.length===3?.92:1.04;
 c.save();c.translate(270-(chars.length-1)*step/2,181);
 c.transform(w,0,-.27,1.09,0,0);c.translate(-17.5,-14);
 c.lineJoin='round';c.lineCap='square';
 for(const ch of chars){path(c,digits[+ch],8.4,white);c.translate(step/w,0)}
 c.restore();
}
function pump(c,x,y,col){
 c.save();c.translate(x,y);c.fillStyle=col;c.fillRect(-7,-7,9,14);
 c.fillStyle='#0a1019';c.fillRect(-5,-5,5,5);
 path(c,[[1,0],[4,0],[4,4],[6,4],[6,-3],[3,-6]],1.8,col);c.restore();
}
function backdrop(c){
 const sky=c.createLinearGradient(0,0,0,320);
 for(const [y,col] of [[0,'#080c16'],[.18,'#1f2aa2'],[.33,'#076dea'],[.388,'#08b2f8'],
  [.41,'#101625'],[1,'#080b12']])sky.addColorStop(y,col);
 c.fillStyle=sky;c.fillRect(0,0,540,320);
 c.fillStyle='rgba(210,240,255,.04)';
 for(let x=0;x<540;x+=4)c.fillRect(x,15,.8,112);
 const halo=c.createRadialGradient(270,189,75,270,189,146);
 halo.addColorStop(0,'#121628');halo.addColorStop(.72,'#5b3b60');halo.addColorStop(1,'#93405a');
 arc(c,112,0,10,68,halo);arc(c,80,.2,9.8,1.4,'#d5e9fc');
 const band=c.createLinearGradient(114,0,426,0);
 band.addColorStop(0,'#e077ce');band.addColorStop(.6,'#ffc3d5');band.addColorStop(1,'#fa4951');
 arc(c,153,0,10,3.1,band);
 for(let i=0;i<=50;i++){
  const t=i/5,ink=i>=40?red:white;
  path(c,[dial(142,t),dial(i%5?136:131,t)],i%5?1.55:2.6,ink);
  if(i%5===0)label(c,i/5,...dial(114,t),16.5,ink,1.42);
 }
 label(c,'km/h',270,215,13,white,1.2);
 label(c,'×1000 RPM',270,262,9.5,white,1.18);
 for(const s of [-1,1])path(c,[[36,262],[56,262],[74,266],[98,280],[116,287],[136,289],[265,289]].map(([a,b])=>[270+s*a,b]),1.6,'#e4efff');
 pump(c,24,303,'#ffa83c');
 c.fillStyle=white;
 for(const x of [48,341]){
  path(c,[[x,295],[x,309],[x+146,309],[x+146,295]],1.6,white);
  for(let i=1;i<5;i++)c.fillRect(x+146*i/5,295,1.5,4);
 }
 label(c,'E',40,303,13,red);label(c,'F',205,303,13);
 label(c,'H',331,303,13,red);label(c,'C',498,303,13);
 path(c,[[519,295],[519,304],[517,305],[521,305],[519,304],[519,295],[523,295]],2,white);
 for(const y of [308,311])path(c,[[510,y],[515,y-1],[519,y],[523,y-1],[528,y]],1.3,white);
 c.fillStyle='#a12b44';c.fillRect(343,298,29,8);
}
function telltales(c,beam,absCheck,reserve){
 c.fillStyle='#07090c';c.fillRect(0,0,554,46);
 const dim='#262930',amber='#ff9524';
 for(const s of [-1,1]){
  const x=277+s*240;
  path(c,[[13,0],[1,-11],[1,-5],[-11,-5],[-11,5],[1,5],[1,11]].map(([u,v])=>[x+s*u,23+v]),3,'#153b33',true);
 }
 const blue=beam?'#4c9dff':dim;
 for(let i=0;i<4;i++)path(c,[[74,16+i*4],[86,16+i*4]],1.7,blue);
 path(c,[[90,14],[96,14],[103,18],[103,27],[96,31],[90,31]],2,blue,true);
 label(c,'OIL',140,18,9,dim);label(c,'SERVICE',140,28,8,dim,1.18);
 path(c,[[181,16],[188,16],[191,12],[202,12],[207,18],[211,17],[211,30],[206,28],[203,31],[188,31],[181,25]],2,'#462e20',true);
 path(c,[[235,19],[249,20],[262,16],[256,23],[251,24],[249,30],[238,30],[235,22],[230,20],[235,19]],2,'#432224',true);
 const color=absCheck?amber:'#473427';
 c.beginPath();c.arc(302,23,12,0,2*PI);c.lineWidth=1.7;c.strokeStyle=color;c.stroke();
 label(c,'ABS',302,23,9,color);
 c.save();c.translate(356,23);c.scale(1.65,1.65);pump(c,0,0,reserve?amber:'#483727');c.restore();
 label(c,'TCS',408,23,13,'#333926',1.5);
}
function canvas(w,h,scale=1){
 const layer=document.createElement('canvas');layer.width=w*scale;layer.height=h*scale;
 const c=layer.getContext('2d',{alpha:false});c.scale(scale,scale);return c;
}
export function x350TFT(fork,d,id,root){
 const panel=housing();panel.position.set(0,1.064,-.465);panel.rotation.x=-.60;root.add(panel);
 function display(ctx,width,height,y,name){
  const map=new T.CanvasTexture(ctx.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const face=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,toneMapped:false}));
  face.position.copy(panel.position);face.quaternion.copy(panel.quaternion);face.translateY(y);
  face.name=name;root.add(face);return face;
 }
 const base=canvas(540,320,1.5),c=canvas(540,320,1.5),icons=canvas(554,46);
 backdrop(base);
 const face=display(c,.1524,.0903,.008,'7-inch TFT');
 const strip=display(icons,.155,.013,-.0517,'TFT / indicators');
 gaugeGlass(face,{gap:.0006});
 addWindshield(root,face);
 let odo=0,last='',status=-1,checking=true;
 return ({speed=0,rpm=0,travel=0,env={},view=1}={})=>{
  odo+=abs(travel);
  const kmh=round(abs(speed)*3.6);
  if(kmh>5)checking=false;
  if(view!==1&&last&&!env.studio)return;
  const mins=floor((env.hour??10)*60)%1440;
  const rev=min(100,round(max(0,rpm||1500)/100));
  // Auxiliary bars are illustrative, without vehicle fuel/thermal physics.
  const km=floor(odo*.001),fuel=max(0,1-km/400),heat=min(.74,.16+km*.09+rev*.0016);
  const flags=+!!env.lights+2*checking+4*(fuel<.12);
  if(flags!==status){
   status=flags;telltales(icons,env.lights,checking,fuel<.12);strip.material.map.needsUpdate=true;
  }
  const key=[kmh,rev,mins,km].join('/');
  if(key===last)return;
  last=key;c.drawImage(base.canvas,0,0,540,320);
  if(rev){
   arc(c,147,0,rev*.1,4.5,'#ff79c6');
   path(c,[dial(85,rev*.1),dial(149,rev*.1)],3.4,'#fff2be');
  }
  speedText(c,kmh);
  label(c,[floor(mins/60),mins%60].map(v=>String(v).padStart(2,'0')).join(':'),39,18,20);
  label(c,rev>22?'13.8V':'12.8V',47,262,16,white,1.29);
  label(c,'ODO: '+String(km).padStart(6,'0')+' km',270,282,13.5,white,1.5);
  c.fillStyle=cyan;c.fillRect(50,298,142*fuel,8);c.fillRect(485-141*heat,298,141*heat,8);
  face.material.map.needsUpdate=true;
 };
}
