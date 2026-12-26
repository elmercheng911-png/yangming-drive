// Separate dial textures, glass bezels and mechanical needles. Drawing uses
// the same tilt and mounting coordinates as each model's instrument housing.
import * as T from '../vendor/three.module.min.js';
import {trialDetail} from '../ride/closeup.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
const {sin,cos,PI,min,max,floor}=Math;
const dark='#242424',paper='#f0eee4',lcd='#cdd3c3',inks='#233036';
const two=x=>String(floor(x)).padStart(2,'0');
function face(parent,[x,y,z,r,tilt],width=0,height=0){
 const node=new T.Group();node.name='Instrument';node.position.set(x,z,-y);node.rotation.x=-tilt;parent.add(node);
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=width?160:512;canvas.height=512;
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const mat=new T.MeshBasicMaterial({map,toneMapped:false});
 const plate=new T.Mesh(width?new T.PlaneGeometry(width,height):new T.CircleGeometry(r,80),mat);
 node.add(plate);plate.position.z=.0012;
 gaugeGlass(plate);
 c.translate(canvas.width/2,256);c.textAlign='center';c.textBaseline='middle';
 function circle(radius,color,x=0,y=0){
  c.beginPath();c.arc(x,y,radius,0,PI*2);c.fillStyle=color;c.fill();
 }
 function line(x,y,u,v,color,w=2){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
 }
 function print(s,x,y,n,col=dark,font='Arial'){
  c.font='bold '+n+'px '+font;c.fillStyle=col;c.fillText(s,x,y);
 }
 function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function needle(short=false){
  const tick=new T.Group();node.add(tick);
  const inner=short?.65:-.115,outer=.947;
  const hand=new T.Mesh(new T.BoxGeometry((outer-inner)*r,.00165,.00085),new T.MeshBasicMaterial({color:0xf12f10}));
  hand.position.set((outer+inner)*r*.5,0,.0021);tick.add(hand);
  if(!short)for(const [radius,color,z] of [[.207,0x999991,.0029],[.186,0x11131a,.0033]]){
   const cap=new T.Mesh(new T.CircleGeometry(r*radius,48),new T.MeshStandardMaterial({color,metalness:.45,roughness:.38}));
   cap.position.z=z;node.add(cap);
  }
  return angle=>tick.rotation.z=-angle;
 }
 return {c,circle,line,print,box,needle,refresh:()=>map.needsUpdate=true,mat};
}
function benelli(fork,d){
 const left=face(fork,d.dials[0]),right=face(fork,d.dials[1]);
 const [x,y,z,w,h,t]=d.center??[0,.438,1.076,.018,.062,.804];
 const mid=face(fork,[x,y,z,0,t],w,h);
 const start=2.723,sweep=4.02;
 for(const side of [left,right]){
  const {print,circle,line,box}=side,isTach=side===right;
  const maxVal=isTach?8:180,steps=isTach?16:90;
  circle(256,'#a3a29a');circle(250,'#e3e4e0');circle(188,dark);circle(180,paper);circle(175,'#333439');circle(110,paper);
  for(let i=0;i<=steps;i++){
   const a=start+sweep*i/steps,u=cos(a),v=sin(a),major=i%(isTach?2:10)===0;
   const red=isTach&&i>=12;
   const color=red?'#b12511':dark;
   line(u*185,v*185,u*(major?211:195),v*(major?211:195),color,major?4:2);
   if(major)print(Math.round(i*maxVal/steps),u*224,v*224,isTach?28:23,color);
   if(isTach)line(u*150,v*150,u*173,v*173,red?'#fe321a':paper,4);
   else if(i%8===0)print(i/8*10,u*145,v*145,14,paper);
  }
  print(isTach?'×1000 r/min':'km/h',0,-83,isTach?16:19);
  if(isTach){
   for(let i=-4;i<=4;i++)circle(16,'#262626',221*sin(i*.25),221*cos(i*.25));
  }else box(-108,104,216,89,'#191c1e');
 }
 const kmh=left.needle(),tach=right.needle();
 let key='';
 return (kph,rpm,gear,trip,clock,env)=>{
  kmh(start+sweep*min(kph/180,1));tach(start+sweep*min(rpm/8000,1));
  const token=clock+gear+trip+env.lights;
  if(key===token)return;key=token;
  left.box(-103,109,206,79,lcd);left.print('TOTAL',-60,129,15,inks);
  left.print(clock,45,128,22,inks,'monospace');left.print(trip,0,163,31,inks,'monospace');
  right.circle(16,gear==='N'?'#39b876':'#404643',-221*sin(.5),221*cos(.5));
  right.print('N',-221*sin(.5),221*cos(.5),22,paper);
  right.circle(14,env.lights?'#4076cd':'#28292b',221*sin(.25),221*cos(.25));
  mid.box(-80,-256,160,512,lcd);
  mid.print(gear,0,-184,86,inks);mid.print('GEAR',0,-104,31,inks);
  mid.print('F',0,-45,29);mid.print('E',0,218,29);
  for(let j=0;j<7;j++)mid.box(-42,173-j*27,84,19,j<6?inks:'#949d93');
  for(const o of [left,right,mid])o.refresh();
 };
}
function enfield(fork,d,id){
 const large=id==='super650',limit=large?200:160,detail=trialDetail();
 const dial=face(fork,d.dials[0]),pod=d.dials[1]?face(fork,d.dials[1]):null;
 const {circle,line,print,box}=dial,start=2.556,sweep=4.307;
 const scale=large?'#eee9db':'#c4e1f3',fill=large?'#242427':'#182231';
 circle(256,'#aaa99f');circle(249,fill);circle(168,'#abaeab');circle(164,'#131818');
 for(let n=0;n<=limit;n+=2){
  const a=start+sweep*n/limit,u=cos(a),v=sin(a);
  const major=n%20===0,r=major?214:n%10===0?224:234;
  line(r*u,r*v,243*u,243*v,scale,major?(detail?6:4):2);
  if(major)print(n,u*192,v*192,detail?29:large?22:24,scale);
  if(n%10===0)line(u*154,v*154,u*163,v*163,'#bdcdd4',2);
 }
 print('km/h',0,-95,18,scale);
 for(let i=0;i<7;i++){
  const a=(i-3)*.229;
  circle(16,'#403e39',sin(a)*216,cos(a)*216);
 }
 const needle=dial.needle(true);
 let key='',lastTurn='';
 return (kph,rpm,gear,trip,clock,env)=>{
  needle(start+sweep*min(1,kph/limit));
  const token=gear+trip+clock+env.lights;
  if(key!==token){
   key=token;
   circle(123,detail?'#a9b1a2':lcd,0,31);
   print('ODO',-71,17,16,inks);print(trip,30,15,29,inks,'monospace');print('km',77,38,13,inks);
   line(-115,46,115,46,inks);
   print(gear,-75,77,detail?45:37,inks);print(clock,24,79,detail?35:29,inks,'monospace');
   print('E',-69,-39,17);print('F',69,-39,17);
   for(let i=0;i<8;i++)box(-56+i*14,-39-12*sin(i*.45),10,16,i<7?inks:'#96a69c');
   print('GEAR',-56,107,11,inks);print('TRIP A',25,113,12,inks);
   circle(17,gear==='N'?'#1ca15d':'#32443d',0,216);print('N',0,217,20,paper);
   circle(14,env.lights?'#386ec4':'#283942',sin(.229)*216,cos(.229)*216);
   print('ABS',sin(-.458)*216,cos(-.458)*216,12,'#b38b4d');
   dial.refresh();
  }
  if(!pod)return;
  const next=env.routeCue,dist=next?.metres??0;
  const caption=dist>=1000?(dist*.001).toFixed(1)+' km':Math.max(0,Math.round(dist/5)*5)+' m';
  const token2=next?caption+next.symbol:clock;
  if(token2===lastTurn)return;lastTurn=token2;
  pod.circle(256,'#111519');pod.circle(238,'#1a292f');pod.circle(211,'#0b1015');
  pod.print('NAV',0,-149,28,'#efefe7');
  if(next){
   const left=next.symbol==='↰',right=next.symbol==='↱',b=left?-1:1;
   const color=dist<230?'#ffbc53':'#86d1ac';
   if(left||right){
    pod.line(-40*b,65,-40*b,-48,color,20);pod.line(-48*b,-42,87*b,-42,color,20);
    pod.line(90*b,-42,38*b,-94,color,21);pod.line(90*b,-42,38*b,10,color,21);
   }else{
    pod.line(0,62,0,-92,color,22);pod.line(0,-92,-56,-33,color,22);pod.line(0,-92,56,-33,color,22);
   }
   pod.print(caption,0,121,54,paper);
  }else pod.print(clock,0,9,85,paper,'monospace');
  pod.refresh();
 };
}
export function instruments(fork,data,id){
 const draw=id==='benelli'?benelli(fork,data):enfield(fork,data,id);
 let trip=0;
 return ({speed=0,rpm=0,travel=0,env={},gear=1,view=1})=>{
  trip+=Math.abs(travel);
  if(view!==1)return;
  const v=Math.abs(speed)*3.6,h=env.hour??10;
  draw(v,Math.max(0,rpm||0),v<1?'N':String(gear||1),(trip*.001).toFixed(1),two(h)+':'+two(h*60%60),env);
 };
}
