// Cockpits for fairing-mounted ADV instruments. Coordinates use the garage
// convention (right, forward, up) in metres, with the steering pivot separate.
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
const {PI,sin,cos,round,min,max}=Math;
import {formShield,touringOptics} from '../miyagi/game/touring.js';
const screens={
 cb200x:{pos:[0,.476,1.083],tilt:Math.atan2(.644,.765),width:.151,height:.070,
  // height, forward position at crest, half width, edge setback
  rows:[[.967,.621,.113,.056],[1.05,.59,.111,.057],[1.135,.547,.095,.048],
        [1.179,.522,.087,.046],[1.201,.508,.107,.054],[1.227,.49,.109,.055],[1.248,.478,.097,.047]]},
 mt800:{pos:[0,.467,1.216],tilt:Math.atan2(.454,.891),width:.155,height:.0872,
  rows:[[1.067,.713,.135,.055],[1.115,.691,.175,.063],[1.17,.665,.183,.064],
   [1.26,.623,.152,.06],[1.315,.598,.141,.057],[1.36,.577,.149,.059],
   [1.438,.541,.162,.061],[1.46,.531,.159,.059],[1.47,.526,.152,.057]]}
};
function shield(root,rows,touring){
 const dense=touring&&globalThis.document?.documentElement?.hasAttribute('data-rtx-route');
 if(dense)rows=formShield(rows);
 const points=[],idx=[],edge=[],uv=[],N=dense?72:32;
 // Pressed, curved polycarbonate. The edge of each section recedes to the
 // rider, and a separate bevel catches reflected light in profile.
 for(let i=0;i<rows.length;i++){
  const [h,y,w,d]=rows[i],t=dense?(h-rows[0][0])/(rows.at(-1)[0]-rows[0][0]):i/(rows.length-1);
  for(let j=0;j<=N;j++){
   const x=j/N*2-1,u=x*x,k=points.length/3;
   const v=new T.Vector3(x*w,h-u*(.008*t**4-.007*(1-t)**4),-y+d*u*(.78+.22*u));
   points.push(...v.toArray());uv.push(j/N,t);
   if(i===0||j===N)edge.push(v);
   else if(i===rows.length-1||j===0)edge.unshift(v);
   if(i&&j)idx.push(k-N-2,k-N-1,k,k-N-2,k,k-1);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();
 const poly=new T.MeshPhysicalMaterial({color:touring?0xbad2de:0x131622,
  side:T.DoubleSide,transparent:true,opacity:touring?.139:.81,depthWrite:false,
  roughness:.105,metalness:.16,clearcoat:touring?.92:.34,clearcoatRoughness:.14,envMapIntensity:touring?1.18:.63});
 poly.forceSinglePass=true;
 const glass=new T.Mesh(geo,poly);
 glass.name=touring?'Clear tall touring shield':'Smoke flyscreen';
 const line=new T.CatmullRomCurve3(edge,true,'centripetal');
 const rim=new T.Mesh(new T.TubeGeometry(line,154,touring?.0018:.00235,6,true),
  new T.MeshStandardMaterial({color:touring?0x738890:0x18202a,roughness:.213,metalness:.51,transparent:true,opacity:touring?.68:.98}));
 root.add(glass,rim);
 if(touring){
  // A single curved lens bridges the two banks of low/high beams.
  const verts=[],index=[];
  for(const side of [-1,1]){
   const start=verts.length/3;
   const sections=[[0,.745,.957,1.004],[.047,.744,.958,1.004],[.084,.741,.962,1.031],
    [.109,.733,.968,1.044],[.146,.719,.976,1.063],[.161,.686,1.001,1.055]];
   for(const [x,y,a,b] of sections){
    const j=verts.length/3;
    verts.push(x*side,a,-y+.003,x*side,(a+b)/2,-y-.003,x*side,b,-y+.004);
    if(j>start)for(const k of [j,j+1])index.push(k-3,k,k+1,k-3,k+1,k-2);
   }
  }
  const housing=new T.BufferGeometry();
  housing.setAttribute('position',new T.Float32BufferAttribute(verts,3));housing.setIndex(index);housing.computeVertexNormals();
  const lens=poly.clone();lens.opacity=.31;lens.clearcoat=.63;lens.color.setHex(0x4c5860);
  root.add(new T.Mesh(housing,lens));
 }
 if(dense)return {glass,rim};
}
const bars=['abcdef','bc','abged','abgcd','fgbc','afgcd','afegcd','abc','abcdefg','abcdfg'];
function segments(ctx,value,x,y,height,col){
 const p=[[2,0,10,0],[11,1,11,9],[11,11,11,19],[2,20,10,20],[1,11,1,19],[1,1,1,9],[2,10,10,10]];
 ctx.save();ctx.translate(x,y);ctx.scale(height/20,height/20);ctx.transform(1,0,-.198,1,0,0);
 ctx.fillStyle=col;
 const str=String(value);
 for(let j=0;j<str.length;j++){
  const mask=bars[Number(str[str.length-1-j])];
  for(let i=0;i<7;i++){
   if(!mask?.includes('abcdefg'[i]))continue;
   const [a,b,c,d]=p[i];
   ctx.save();ctx.translate(a-j*15-12,b);
   if(c===a)ctx.rotate(PI/2);
   ctx.beginPath();ctx.moveTo(-.9,0);ctx.lineTo(.46,-1.22);ctx.lineTo(7.5,-1.22);
   ctx.lineTo(8.9,0);ctx.lineTo(7.5,1.22);ctx.lineTo(.46,1.22);ctx.fill();ctx.restore();
  }
 }
 ctx.restore();
}
function lightscreen(c){
 function text(label,x,y,size,col,weight='600',face='Arial'){
  c.fillStyle=col;c.font=weight+' '+size+'px '+face;c.fillText(label,x,y);
 }
 function line(x,y,u,v,col,w=2){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
 }
 function arc(x,y,r,a,b,col,w){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,a,b);c.stroke();
 }
 return {text,line,arc};
}
function compact(c,{speed,gear,revs,light,clock,trip}){
 const {text,line}=lightscreen(c);
 const fg=light?'#ebf6ff':'#feeb90';
 c.fillStyle='#080b0d';c.fillRect(0,0,768,356);
 const wash=c.createLinearGradient(0,0,0,270);wash.addColorStop(0,'#07142b');wash.addColorStop(.6,'#102c62');wash.addColorStop(1,'#0b2354');
 c.beginPath();c.moveTo(57,24);c.lineTo(708,24);c.lineTo(743,231);c.lineTo(726,254);c.lineTo(22,254);c.lineTo(22,211);c.fillStyle=wash;c.fill();
 const point=t=>[59+t*58,236-155*min(1,t/2.45)];
 for(let j=0;j<=11;j++){
  const [x,y]=point(j);
  text(j,x-16,y-25,29,fg,'italic 900');
  if(j===11)continue;
  for(let i=0;i<5;i++){
   const t=j+i/5,p=point(t),q=point(t+.18);
   const color=t>9?'#fc4d25':fg;
   line(...p,...q,color,3);
   if(t<revs/1000)line(p[0],p[1]+5,p[0],p[1]+22,color,8);
  }
 }
 segments(c,speed,339,134,99,fg);text('km/h',371,228,23,fg,'italic bold');
 text('TOTAL',424,134,17,fg,'italic bold');text(trip+' km',492,163,27,fg,'italic 700','monospace');
 text(clock,471,219,43,fg,'italic 700','monospace');
 text('×1000r/min',628,114,16,fg,'italic bold');
 c.save();c.transform(1,0,-.205,1,39,0);text('F',570,140,17,fg);text('E',570,231,17,fg);
 for(let n=0;n<7;n++){c.fillStyle=n<6?fg:'#34466c';c.fillRect(583,229-15*n,40,11)}
 line(635,240,635,130,fg,2);line(635,130,714,130,fg,2);c.restore();
 text(gear,676,190,76,fg,'italic 600');text('GEAR',690,237,15,fg,'italic bold');
 line(24,268,733,268,'#34383d',3);
 for(let j=0;j<2;j++){c.fillStyle='#21252b';c.fillRect(77+j*89,286,82,37);line(79+j*89,286,158+j*89,286,'#606568',3)}
 text('◖≡',452,306,26,light?'#71a7ff':'#262c2e');text('ABS',536,307,19,speed<4?'#ffbf47':'#303534');
 text('N',595,306,32,gear==='N'?'#8bff38':'#2d3430');
}
function touring(c,{speed,gear,revs,light,clock,trip,wet}){
 const {text,line,arc}=lightscreen(c),white='#eef4ff',muted='#919aa3',red='#ff573b';
 const g=c.createRadialGradient(382,195,16,382,195,387);
 g.addColorStop(0,'#20232b');g.addColorStop(.62,'#101218');g.addColorStop(1,'#080a11');
 c.fillStyle=g;c.fillRect(0,0,768,432);
 text('Trip1  '+trip+' km',138,24,17,white);text(clock,651,24,20,white);
 line(53,41,715,41,'#66696d',1.6);line(53,386,715,386,'#66696d',1.6);
 const a=PI*.793,range=PI*1.414;
 const dial=(r,t)=>[384+r*cos(t),213+r*sin(t)];
 arc(384,213,168,0,2*PI,'#adb3b8',3);arc(384,213,115,0,2*PI,'#b5bcc4',2);arc(384,213,108,0,2*PI,'#3d4247',1);
 arc(384,213,122,a,a+range*min(1,revs/11000),'#ffa348',3);
 for(let i=0;i<=55;i++){
  const theta=a+range*i/55,ink=i>48?red:white;
  line(...dial(164,theta),...dial(i%5?159:153,theta),ink,i%5?1:3);
  if(i%5===0)text(i/5,...dial(138,theta),18,ink);
 }
 const t=a+range*min(1,revs/11000);
 line(...dial(115,t),...dial(167,t),'#ff762c',5);
 text(speed,384,204,72,white,'700');text('km/h',384,256,20,white);
 text('×1000 r/min',384,309,13,muted);
 for(const side of [-1,1]){
  const x=384+side*280,b=side===1?0:PI;
  arc(384,213,302,b-.45,b+.45,'#7c888e',3);
  arc(384,213,287,b-.35,b+.35,'#50585d',8);
  arc(384,213,287,b+(side===1?-.199:-.35),b+(side===1?.35:-.075),white,7);
  text(side===1?'F':'H',x,115,17,side===1?white:red);
  text(side===1?'E':'L',x,318,17,side===1?red:white);
  for(const dy of [-26,26])line(x-side*82,213+dy,x-side*12,213+dy,'#a9b1be',1.7);
 }
 text(wet?'RAIN':'SPORT',153,213,19,white);text(wet?'SPORT':'RAIN',153,260,13,muted);
 const n=gear==='N'?0:Number(gear);
 text(n<6?n+1:'',617,164,25,muted);
 text(gear,617,215,46,n?white:'#81f69b');
 text(n>1?n-1:n?'N':'',617,262,25,muted);
 text('◖≡',143,408,23,light?'#58d885':'#323739');text('ABS',316,408,16,speed<5?'#ffce50':'#343a3c');
 text('TCS',466,408,16,'#788689');text('ECO',620,408,16,revs<4400?'#7bdc93':'#343a3c');
}
export function adventureDisplay(fork,d,id,root){
 const cfg=screens[id],large=id==='mt800',draw=large?touring:compact;
 const visor=shield(root,cfg.rows,large);
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=large?432:356;
 const c=canvas.getContext('2d',{alpha:false});
 c.textAlign='center';c.textBaseline='middle';
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const mat=new T.MeshBasicMaterial({map,toneMapped:false});
 const face=new T.Mesh(new T.PlaneGeometry(cfg.width,cfg.height),mat);
 face.name=large?'7-inch TFT':'Negative LCD';
 const [x,y,z]=cfg.pos;
 face.rotation.x=-cfg.tilt;face.position.set(x,z,-y);face.translateZ(.0016);root.add(face);
 gaugeGlass(face);
 if(visor)touringOptics(visor.glass,visor.rim,face);
 let trip=0,prev='';
 return ({view=1,travel=0,speed=0,rpm=large?1610:1500,gear=1,env={}}={})=>{
  trip+=Math.abs(travel);
  if(view!==1&&prev&&!env.studio)return;
  const h=env.hour??10,clock=[Math.floor(h)%24,Math.floor(h*60)%60].map(v=>String(v).padStart(2,'0')).join(':');
  const v=round(Math.abs(speed)*3.6);
  const info={speed:v,gear:v<1?'N':speed<0?'R':String(gear),revs:round(rpm/100)*100,light:!!env.lights,
   clock,trip:(trip*.001).toFixed(1),wet:env.wet>.3};
  const key=Object.values(info).join('|');
  if(key===prev)return;
  prev=key;draw(c,info);map.needsUpdate=true;
 };
}
