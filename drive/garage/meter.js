import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
const {cos,sin,PI}=Math;
const angle=n=>2.68+4.065*n/160;

// Printed face and LCD share a small local texture. The needle is a separate
// mesh, so changing speed does not require rerasterising the scale.
export function speedometer(fork,[x,y,z,r,tilt]){
 const node=new T.Group();node.position.set(x,z,-y+.00075);node.rotation.x=-tilt;fork.add(node);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
 const c=canvas.getContext('2d');
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false});
 const face=new T.Mesh(new T.CircleGeometry(r,96),mat);node.add(face);
 gaugeGlass(face,{gap:.00225});
 const stroke=(x,y,u,v,w,color)=>{
  c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
 };
 const print=(s,x,y,size,col='#eeeae2',font='Arial')=>{
  c.fillStyle=col;c.font='bold '+size+'px '+font;c.fillText(s,x,y);
 };
 c.translate(384,384);c.textAlign='center';c.textBaseline='middle';
 const bg=c.createRadialGradient(-60,-150,11,0,0,370);
 bg.addColorStop(0,'#42464d');bg.addColorStop(.6,'#222731');bg.addColorStop(1,'#10141c');
 c.fillStyle=bg;c.fillRect(-384,-384,768,768);
 for(let i=0;i<3;i++){
  c.beginPath();c.arc(0,0,[374,354,263][i],2.58,6.85);
  c.strokeStyle=['#928e87','#dedaca','#b2b2ae'][i];c.lineWidth=i===1?4:2;c.stroke();
 }
 for(let i=0;i<=80;i++){
  const a=angle(i*2),u=cos(a),v=sin(a),major=i%10===0,b=major?287:i%5===0?307:330;
  stroke(u*b,v*b,u*351,v*351,major?8:3,major?'#fffaf1':'#c4c5c4');
  if(major)print(i*2,222*u,222*v,44);
 }
 print('km/h',0,-127,23);
 for(const s of [-1,1]){
  print(s===-1?'◀':'▶',s*226,161,35,'#345749');
  print(s===-1?'ABS':'ECO',s*204,212,20,s===-1?'#d6a453':'#6e8a71');
 }
 for(const [x,y,w,h,col] of [[-170,71,340,210,'#070b0e'],[-160,81,320,190,'#bcc9c2']]){
  c.fillStyle=col;c.fillRect(x,y,w,h);
 }
 const needle=new T.Group();node.add(needle);
 const hand=new T.Mesh(new T.BoxGeometry(r*.89,.002,.001),new T.MeshBasicMaterial({color:0xf43d0e,toneMapped:false}));
 hand.position.set(.333*r,0,.0015);needle.add(hand);
 for(const [size,offset,col] of [[.118,.0025,0x989e9c],[.095,.0033,0x191a1d]]){
  const cap=new T.Mesh(new T.CircleGeometry(size*r,44),new T.MeshStandardMaterial({color:col,metalness:.53,roughness:.27}));
  cap.position.z=offset;node.add(cap);
 }
 let prev='',trip=0;
 return (kph,travel,env)=>{
  trip+=Math.abs(travel);
  kph=Math.max(0,kph);
  needle.rotation.z=-angle(Math.min(160,kph));
  const gear=kph<1?'N':Math.min(5,1+Math.floor(kph/22)),clock=env.hour??10.17;
  const time=String(Math.floor(clock)).padStart(2,'0')+':'+String(Math.floor((clock%1)*60)).padStart(2,'0');
  const km=(trip/1000).toFixed(1),key=gear+time+km;
  if(key===prev)return;prev=key;
  c.fillStyle='#b6c2bb';c.fillRect(-157,84,314,184);
  const ink='#1c3032';
  print('GEAR',-113,108,18,ink);print(gear,-114,165,76,ink,'monospace');
  stroke(-70,90,-70,206,3,ink);stroke(-62,149,152,149,2,ink);
  print(time,50,119,43,ink,'monospace');
  print('TRIP A',-26,179,16,ink);print(km,63,178,37,ink,'monospace');print('km',132,181,17,ink);
  print('E',-133,238,22,ink);print('F',133,238,22,ink);
  c.fillStyle=ink;
  for(let j=0;j<8;j++)c.fillRect(-105+j*26,236-j*2,21,13+j*2);
  print('N',0,319,49,gear==='N'?'#77eea2':'#426654');tex.needsUpdate=true;
 };
}
