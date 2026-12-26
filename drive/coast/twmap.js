import {chart} from './chart.js';
export function national(g,x,z){
 if(g.coast)return [x,z];
 x-=5221.35576;z+=6800.70753;
 return [-9342.39717+.9991898*x+.00469866*z,-14449.3945-.00469504*x+.99996781*z];
}
const X=x=>340+.00945*x,Z=z=>206+.0084*z;
const names=[[76,153,'關渡',0,0],[71,238,'故宮',1,3],[124,47,'石門',0,470],[193,33,'金山',0,695],[277,139,'基隆',0,1032],[403,92,'水湳洞',0,1325],[498,147,'鼻頭',0,1412],[414,253,'福隆',0,1649],[560,272,'三貂角',0,1807],[538,380,'外澳',0,2210],[366,410,'頭城',0,-1]];
let background=null;
function build(mask){
 const base=document.createElement('canvas');base.width=680;base.height=442;
 const c=base.getContext('2d'),data=c.createImageData(680,442);
 for(let j=0;j<442;j++){
  let prev=0;
  for(let i=0;i<680;i++){
   const col=Math.round((i-340)/.00945/88)+512,row=Math.round((j-206)/.0084/64)+512;
   const h=(mask[col+1024*row]||0)**2/35;
   const f=24+Math.min(48,h*.044)+Math.max(-14,Math.min(14,(prev-h)*.56));
   data.data.set(h<.3?[19,47,60,255]:[f-7,f+13,f+5,255],4*(j*680+i));prev=h;
  }
 }
 c.putImageData(data,0,0);return base;
}
let mask;
export function taiwanAtlas(c,g,car,pointer){
 if(!mask)mask=fetch('coast/atlas.bin').then(r=>r.arrayBuffer()).then(buf=>{background=build(new Uint8Array(buf));if(!document.getElementById('route').hidden)taiwanAtlas(c,g,car,pointer)}).catch(()=>{mask=null});
 c.fillStyle='#17343a';c.fillRect(0,0,680,530);
 if(background)c.drawImage(background,0,0);
 c.lineJoin=c.lineCap='round';
 for(const points of chart){
  c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(X(points[i]),Z(points[i+1]));
  c.lineWidth=6;c.strokeStyle='#122422';c.stroke();c.lineWidth=3.5;c.strokeStyle='#82d8d2';c.stroke();
 }
 const trip=document.documentElement.dataset.journey;
 function part(k,a,b){
  c.beginPath();
  const r=chart[k];for(let j=a*2;j<Math.min(r.length,b*2);j+=2)c.lineTo(X(r[j]),Z(r[j+1]));
  c.strokeStyle='#ffca79';c.lineWidth=4.6;c.stroke();
 }
 if(trip){
  if(trip==='loop'||trip==='direct')part(6,3,166);
  if(trip!=='direct')part(1,3,659);
  part(0,trip==='east'?694:0,trip==='east'||trip==='direct'?2278:696);
 }else{
  c.beginPath();
  for(let i=0;i<g.route.length;i+=6){
   const p=g.route[i],[a,b]=national(g,p[0],p[2]);c.lineTo(X(a),Z(b));
  }
  c.strokeStyle='#ffca79';c.lineWidth=4.6;c.stroke();
 }
 c.textAlign='left';c.textBaseline='middle';c.font='bold 20px system-ui';
 for(const [x,y,s,r,t] of names){
  const a=chart[r],i=t<0?a.length-2:Math.min(a.length-2,t*2),w=s.length*21+12;
  const u=X(a[i]),v=Z(a[i+1]);
  c.beginPath();c.moveTo(u,v);c.lineTo(x+w/2,y);c.lineWidth=1.5;c.strokeStyle='#ffffffa0';c.stroke();
  c.beginPath();c.arc(u,v,4.5,0,Math.PI*2);c.fillStyle='#fff1cf';c.fill();
  c.fillStyle='#0f1f20e8';c.beginPath();c.roundRect(x-6,y-15,w,30,7);c.fill();c.fillStyle='#fff1cf';c.fillText(s,x,y);
 }
 c.fillStyle='#efebde';c.fillText('↑ N',17,28);
 c.fillStyle='#ffca79';c.fillText('━ 導引路段',21,366);c.fillStyle='#82d8d2';c.fillText('━ 相連道路',21,400);
 c.fillStyle='#12201c';c.fillRect(0,442,680,88);
 const peak=Math.max(1,...g.route.map(p=>p[1]));
 c.fillStyle='#d6ded2';c.font='18px system-ui';c.fillText('最高點',19,467);c.fillText(Math.round(peak)+' m',19,498);
 c.beginPath();
 for(let i=0;i<g.route.length;i+=6)c.lineTo(109+548*i/(g.route.length-1),513-g.route[i][1]/peak*56);
 c.lineTo(657,513);c.strokeStyle='#ffca79';c.lineWidth=2;c.stroke();c.fillStyle='#ffca7934';c.fill();
 const [u,v]=national(g,car.x,car.z);pointer(c,X(u),Z(v),.76);
}
