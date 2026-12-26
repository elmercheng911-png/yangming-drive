import * as T from '../../vendor/three.module.min.js';
import {trafficGlass,trafficHead,beginRouteMirrors} from '../../ride/convexMirrors.js';
const ink='#1156a1',white='#fffdf3',silver=0x84898a;
export function signs(group,g,U,kit){
 const {line,at,half,beam,pole,cell}=kit;
 const tiles=new Map();
 function panel(s,x,y,w,h,labels,type='blue'){
  const key=[type,...labels].join('|');
  if(!tiles.has(key)){
   const canvas=document.createElement('canvas');canvas.width=type==='blue'?768:512;
   canvas.height=Math.round(canvas.width*h/w);
   const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=type==='slate'?'#383e41':ink;
   if(type==='limit'){
    c.fillStyle=white;c.arc(W/2,H/2,W*.431,0,Math.PI*2);c.fill();
    c.strokeStyle='#cc2b1d';c.lineWidth=W*.099;c.stroke();c.fillStyle='#193458';
    c.font='bold 228px Arial';c.fillText(labels[0],W/2,H*.55);
   }else if(type==='shield'){
    c.beginPath();c.moveTo(W*.04,H*.18);c.bezierCurveTo(W*.03,-.035*H,W*.961,-.035*H,W*.96,H*.18);
    c.bezierCurveTo(W*.94,.43*H,.625*W,.98*H,W*.50,H*.98);c.bezierCurveTo(.36*W,.98*H,W*.06,H*.48,W*.04,H*.18);c.fill();
    c.lineWidth=13;c.strokeStyle=white;c.stroke();c.fillStyle=white;
    for(const [txt,f,y] of [['国 道',61,.197],[labels[0],155,.49],['ROUTE',41,.736]]){c.font='bold '+f+'px sans-serif';c.fillText(txt,W/2,y*H)}
   }else{
    c.fillRect(0,0,W,H);c.fillStyle=white;c.strokeStyle=white;c.lineWidth=6;
    c.strokeRect(10,10,W-20,H-20);
    const step=(H-27)/labels.length;
    for(let i=0;i<labels.length;i++){
     c.font='bold '+Math.floor(step*(i===1&&labels.length===3?.55:.73))+'px "Yu Gothic","Microsoft JhengHei",sans-serif';
     c.fillText(labels[i],W*.50,16+(i+.5)*step,W-44);
    }
   }
   const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
   tiles.set(key,new T.MeshStandardMaterial({map:texture,roughness:.59,alphaTest:.45,emissiveMap:texture,emissive:0x474646}));
  }
  const p=at(s,x,y),obj=new T.Mesh(new T.PlaneGeometry(w,h),tiles.get(key));
  obj.position.copy(p);const dir=at(s-4).sub(at(s+4));dir.y=0;obj.lookAt(p.clone().add(dir));obj.receiveShadow=true;
  cell(p).node.add(obj);
 }
 kit.panel=panel;
 function large(s,lines){
  const d=-half(s)-.82;
  pole(s,d,6.35,silver,.158);
  for(const h of [4.98,6.23])beam(at(s,d,h),at(s,d+3.64,h),.114,.089,silver);
  panel(s-.105,d+1.99,5.62,3.48,2.02,lines);
 }
 for(const [m,...text] of [
  [237,'↑　登米　石巻','Tome     Ishinomaki','←　398　＋　県道　→'],
  [4277,'石巻　　↑ 45','Ishinomaki','女川　← 398'],
  [5500,'↑　女川　石巻','Onagawa   Ishinomaki','戸倉　Tokura　→'],
  [13965,'↑　石巻　女川','Ishinomaki   Onagawa','←　神割崎　Kamiwarizaki'],
  [25260,'↑　国道 398 号','Ishinomaki','釣石神社　→']
 ])large(m,text);
 for(const m of [87,1421,3636,4645,6320,8755,11246,14248,16590,18524,20902,23551,24750]){
  const d=-half(m)-.76;
  pole(m,d,2.68,silver);panel(m-.08,d,2.68,.83,.721,[m<4400?'45':'398'],'shield');
 }
 for(const m of [50,648,1839,4599,7680,12671,15071,18886,21691,22805,24200]){
  const d=-half(m)-.41;
  pole(m,d,2.475,silver,.067);panel(m-.06,d,2.50,.661,.661,['50'],'limit');
 }
 for(const m of [332,5658,4430,25398,27035]){
  const x=m===27035||m===4430?half(m)+.65:-half(m)-.66;
  pole(m,x,3.2,0x626968,.108);
  const labels=m===4430?['← 398　女川','Onagawa']:m>25000?['釣石神社  →','Tsuriishi Shrine']:m===5658?['↑　国道 398','戸倉　→']:['↑　国道 45・398','←　県道　→'];
  panel(m-.081,x,2.84,1.91,1.04,labels,m>25000?'slate':'blue');
 }
 for(const s of [37,366,769,5697]){
  const d=-half(s)-.52;
  pole(s,d,6.0,silver,.17);
  beam(at(s,d,5.81),at(s,-1,5.81),.112,.102,silver);
  beam(at(s,-3.06,5.22),at(s,-1.55,5.22),.245,.48,0x242830);
  for(let k=0;k<3;k++){
   const loc=at(s-.145,-2.79+k*.47,5.22);
   const obj=new T.Mesh(new T.SphereGeometry(.147,12,8),new T.MeshBasicMaterial({color:k===0?0x42ff98:0x313738}));
   obj.position.copy(loc);cell(loc).node.add(obj);
  }
  beam(at(s,-2.24,5.23),at(s,-2.24,5.82),.091,.10,silver);
 }
 for(const m of [12,88,346,742,1340,2287,4432,4484,5654,5698,7242,12874,14436,17777,18915,21725,22295,22879,23370,25407,25600,27038]){
  const x=-half(m)-.34;
  pole(m,x,7.63,0x707374,.121);
  beam(at(m,x,7.56),at(m,x+1.45,7.92),.104,.091,silver);
  beam(at(m,x+1.43,7.91),at(m,x+2.09,7.91),.32,.125,0xa5a7a5);
 }
 const mirrors=beginRouteMirrors(group);
 for(const m of [1180,2450,5522,6280,8160,9300,11516,13405,15886,17655,19585,20813,25593,26307,26789]){
  const d=half(m)+.59,p=at(m,d,2.66);
  pole(m,d,2.66,0xd36a22,.095);
  const head=trafficHead({at:(s,t,h)=>at(s,-t,h)},m,1,2.66,p);
  const shell=new T.Mesh(new T.SphereGeometry(.418,20,14),new T.MeshStandardMaterial({color:0xf26d20}));
  shell.scale.z=.097;shell.position.copy(head.center).addScaledVector(head.normal,-.161);
  shell.lookAt(head.center);cell(p).node.add(shell);
  if(mirrors)trafficGlass(mirrors,head,m,'宮城');
  else{
   const mirror=new T.Mesh(new T.CircleGeometry(.387,24),new T.MeshStandardMaterial({color:0x91aec3,roughness:.16,metalness:.42}));
   mirror.position.copy(head.center).addScaledVector(head.normal,-.059);mirror.lookAt(head.center);cell(p).node.add(mirror);
  }
 }
}
