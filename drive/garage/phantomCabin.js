// SWB left hand drive. The hand-finished fascia and star positions are
// procedural interpretations. The reserve gauge is a load proxy, not CAN data.
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
const {PI,sin,cos,min,max,abs}=Math,tau=2*PI;
const seed=n=>{let a=n;return ()=>((a=Math.imul(1664525,a)+1013904223|0)>>>0)/4294967296};
function instruments(c,km,gear,reserve,night){
 const fg=night>.5?'#e3f5f8':'#f6f2df',tau=2*PI;
 const panel=c.createLinearGradient(0,0,0,400);
 panel.addColorStop(0,'#263139');panel.addColorStop(.5,'#0d1119');panel.addColorStop(1,'#14181e');
 c.fillStyle=panel;c.fillRect(0,0,1440,420);
 c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
 function circle(x,y,r,color,width){
  c.beginPath();c.arc(x,y,r,0,tau);
  if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 function stroke(x,y,X,Y,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 }
 function gauge(x,r,n,unit,text,v,labels){
  const y=205,a0=PI*.79,span=1.42*PI;
  circle(x,y,r,'#56636b');circle(x,y,r-4,'#0a1016');
  circle(x,y,r-10,'#505961',2);circle(x,y,r-39,'#323d47',1.4);
  for(let i=0;i<=n*5;i++){
   const t=i/(n*5),a=a0+span*t,dx=cos(a),dy=sin(a);
   const len=i%5===0?.765:.873;
   stroke(x+r*dx*len,y+r*dy*len,x+r*dx*.926,y+r*dy*.926,fg,i%5?1.6:4);
   if(!(i%5)){
    c.fillStyle=fg;c.font=(r>160?'22px':'21px')+' Georgia,serif';
    const label=labels?labels[i/5]:i/5*unit;
    c.fillText(String(label),x+r*dx*.65,y+r*dy*.65);
   }
  }
  const a=a0+span*max(0,min(1,v));
  stroke(x-r*.115*cos(a),y-r*.115*sin(a),x+r*.839*cos(a),y+r*.839*sin(a),'#e6f4fc',4.5);
  circle(x,y,13,'#b9c5ce');circle(x,y,9,'#232a31');
  c.font='16px Arial';c.fillStyle='#d4dce0';c.fillText(text,x,y+r*.42);
 }
 gauge(254,143,5,20,'POWER RESERVE',1-reserve/100,[100,80,60,40,20,0]);
 gauge(715,188,13,20,'km/h',km/260);
 gauge(1166,143,4,0,'FUEL',.78,['E','¼','½','¾','F']);
 c.font='bold 30px Arial';c.fillStyle=fg;c.fillText(km,715,320);
 c.font='24px Georgia';c.fillText(gear,1000,331);
 for(const x of [486,939]){
  stroke(x,86,x,314,'#49565d',1);
  stroke(x+3,86,x+3,314,'#10141d',1);
 }
}
export function interior(body,M,H,rear,C){
 const {group,mesh,box,ell,line,cable,surface,pack,canvasMap,wiper,mat}=H;
 const {bevel,alloy,smoke,jewel,piping,bead,physical,shadow}=C;
 const {black,trim,chrome}=M;
 const cabin=group(body),lounge=group(body),dash=group(cabin),wheel=group(cabin,-.391,.906,-.209);
 cabin.name='Phantom · Gallery';lounge.name='Phantom · rear suite';
 const hide=mat(0x242329,.035,.53),seat=mat(0xafa091,.04,.51),bone=mat(0xc8b9a6,.02,.48),silk=mat(0xDDD2c0,.03,.45);
 const liner=mat(0x24242d,.03,.85),carpet=mat(0x242428,.01,.88),ebony=physical(0x15151a,.16,.258),wood=physical(0x92705a,.064,.278,.89);
 const rand=seed(770960);
 wood.map=canvasMap(1024,128,(c,w,h)=>{
  c.fillStyle='#5d4635';c.fillRect(0,0,w,h);
  for(let i=0;i<365;i++){
   const y=rand()*h,dy=rand()*12,phase=rand()*tau;
   c.beginPath();c.lineWidth=.32+rand()*1.6;
   for(let x=0;x<=w;x+=5)c.lineTo(x,y+dy*sin(x*.007+phase)+.9*sin(x*.031+phase)+rand()*.34);
   c.strokeStyle=rand()>.42?'rgba(224,190,164,.18)':'rgba(35,24,22,.26)';c.stroke();
  }
 });
 // Microperforated hides. Leather and brightwork retain separate PBR responses.
 const hideMap=canvasMap(256,256,(c,w,h)=>{
  c.fillStyle='#f7f6f4';c.fillRect(0,0,w,h);
  for(let j=0;j<32;j++)for(let i=0;i<36;i++){
   c.beginPath();c.arc((i+j%2*.5)*w/36,j*h/32,1.25,0,tau);c.fillStyle='#a3a29e';c.fill();
  }
 });
 seat.map=hideMap;
 const circle=(g,m,r,t,x,y,z)=>mesh(g,m,new T.TorusGeometry(r,t,7,54),x,y,z);
 const disk=(g,m,r,t,x,y,z)=>{const a=mesh(g,m,new T.CylinderGeometry(r,r,t,40),x,y,z);a.rotation.x=PI/2;return a};
 const stripe=(g,m,r,p)=>cable(g,m,r,p,true);
 box(lounge,carpet,1.69,.135,2.88,0,.362,.57);
 for(const k of [-1,1]){
  for(const back of [false,true]){
   const xx=k*(back?.354:.399),z=back?1.41:.355;
   const chair=group(lounge,xx,.426,z);
   if(back)chair.scale.x=.793;
   const backrest=group(chair,0,.101,.248);
   backrest.rotation.x=.135;
   bevel(chair,bone,.662,.206,.62,.088,0,.067,-.071);
   bevel(chair,seat,.46,.124,.549,.055,0,.13,-.093);
   bevel(backrest,bone,.634,.672,.183,.087,0,.319,.025);
   bevel(backrest,seat,.433,.554,.087,.04,0,.341,-.064);
   for(let i=-3;i<=3;i++){
    const a=i*.054;
    line(backrest,silk,.0024,[a,.119,-.109],[a,.573,-.109]);
    line(chair,seat,.0025,[a,.192,-.309],[a,.192,.144]);
   }
   for(const side of [-1,1]){
    const x=side*.246;
    ell(backrest,bone,.078,.296,.083,x,.315,-.061);
    stripe(backrest,hide,.003,[[x,.119,-.123],[x,.292,-.143],[x,.49,-.131],[x,.602,-.078]]);
    line(backrest,alloy,.013,[side*.075,.632,.016],[side*.075,.775,.016]);
   }
   bevel(backrest,bone,.331,.234,.17,.073,0,.792,-.011);
   bevel(backrest,seat,.28,.18,.068,.031,0,.8,-.078);
   bevel(backrest,wood,.349,.21,.028,.011,0,.41,.121);
   pack(chair);pack(backrest);
  }
  // Front and rear door cards, pull recesses, veneer belt and lower grille.
  for(const [z,len] of [[-.175,1.12],[1.05,1.15]]){
   bevel(lounge,hide,.105,.612,z>1?.782:len,.04,k*.839,.783,z>1?.868:z);
   bevel(lounge,bone,.086,.42,z>1?.754:len-.05,.04,k*.793,.709,z>1?.872:z);
   bevel(lounge,wood,.071,.094,len-.066,.016,k*.799,.996,z);
   bevel(lounge,chrome,.052,.011,len-.071,.005,k*.797,.941,z);
   bevel(lounge,ebony,.099,.071,z>1?.616:len-.34,.025,k*.75,.775,z>1?.91:z);
   bevel(lounge,chrome,.039,.04,.205,.014,k*.75,.893,z-.218);
   for(let n=0;n<11;n++)box(lounge,trim,.008,.068,.004,k*.749,.61,z-.293+n*.016);
  }
  stripe(dash,hide,.039,[[k*.827,1.096,-.886],[k*.778,1.262,-.672],[k*.696,1.502,-.298]]);
 }
 // Starlight headliner, two curves follow the roof crown. Bright filaments
 // are a single point cloud rather than 1,200 draw calls.
 const roofY=(u,v)=>1.597-.028*(v*2-1)**2-.053*u*u;
 surface(lounge,liner,24,22,(a,b)=>[(a*2-1)*.705,roofY(a*2-1,b),-.313+1.80*b]);
 const spark=[],tones=[];
 for(let j=0;j<1200;j++){
  const u=rand()*1.96-.98,v=rand(),t=.53+rand()*.46;
  spark.push(.701*u,roofY(u,v)-.004,-.313+1.798*v);
  tones.push(t*.83,t*.91,t);
 }
 const stars=new T.BufferGeometry();stars.setAttribute('position',new T.Float32BufferAttribute(spark,3));stars.setAttribute('color',new T.Float32BufferAttribute(tones,3));
 const sky=new T.Points(stars,new T.PointsMaterial({size:.0018,vertexColors:true,transparent:true,opacity:.92}));
 sky.name='Starlight · fibre points';lounge.add(sky);
 // Stacked leather dashboard, polished gallery, clock, and organ-stop vents.
 bevel(dash,hide,1.732,.213,.538,.055,0,.966,-.661);
 bevel(dash,hide,1.676,.115,.206,.044,0,1.046,-.908);
 bevel(dash,black,1.128,.017,.067,.008,0,1.099,-.865);
 for(let i=0;i<64;i++)box(dash,smoke,.003,.004,.054,(i-31.5)*.017,1.109,-.865);
 for(const side of [-1,1]){
  for(let i=0;i<26;i++)box(dash,trim,.13,.003,.002,side*.683,1.072,-.741+i*.005);
  stripe(dash,seat,.0012,[[side*.789,1.065,-.464],[side*.683,1.07,-.62],[side*.645,1.08,-.895]]);
 }
 bevel(dash,bone,1.657,.243,.4,.048,0,.724,-.632);
 bevel(dash,ebony,1.568,.189,.059,.026,0,.921,-.378);
 bevel(dash,chrome,1.527,.012,.029,.005,0,1.016,-.348);
 bevel(dash,alloy,1.546,.016,.022,.005,0,.823,-.344);
 bevel(dash,wood,1.56,.108,.045,.017,0,.757,-.374);
 stripe(dash,bone,.0019,[[-.72,1.072,-.483],[-.4,1.073,-.48],[.52,1.073,-.48],[.75,1.068,-.49]]);
 // Relief installation beneath a glass pane. Each vane has a different twist.
 surface(dash,alloy,154,8,(u,v)=>[.201+.534*u,.845+.155*v,-.346-.007*sin(u*154+sin(v*3+u*4)*2)]);
 const gallery=physical(0x87969f,.15,.12);gallery.transparent=true;gallery.opacity=.31;gallery.depthWrite=false;
 mesh(dash,gallery,new T.PlaneGeometry(.539,.158),.467,.922,-.332);
 for(const [x,y] of [[-.704,.754],[-.083,.753],[.075,.753],[.671,.754]]){
  disk(dash,shadow,.044,.029,x,y,-.345);
  circle(dash,chrome,.043,.004,x,y,-.321);
  circle(dash,alloy,.036,.0017,x,y,-.325);
  for(let k=-3;k<=3;k++){
   const h=.009*k,l=sqrtSafe(.035**2-h*h);
   line(dash,alloy,.0019,[x-l,y+h,-.319],[x+l,y+h,-.319]);
  }
  disk(dash,chrome,.008,.026,x,y-.064,-.313);
 }
 function sqrtSafe(n){return Math.sqrt(Math.max(0,n))}
 disk(dash,ebony,.045,.015,.477,.927,-.321);
 circle(dash,chrome,.048,.004,.477,.927,-.312);
 for(let i=0;i<12;i++){
  const a=tau*i/12;
  line(dash,jewel,.0011,[.477+.035*cos(a),.927+.035*sin(a),-.311],[.477+.041*cos(a),.927+.041*sin(a),-.311]);
 }
 line(dash,silk,.0011,[.477,.927,-.31],[.492,.955,-.31]);
 line(dash,silk,.0016,[.477,.927,-.31],[.458,.938,-.31]);
 const display=canvasMap(640,320,()=>{});
 function displayInfo(km,reserve,drive){
  const c=display.image.getContext('2d');
  const grad=c.createLinearGradient(0,0,640,320);grad.addColorStop(0,'#172631');grad.addColorStop(1,'#030813');
  c.fillStyle=grad;c.fillRect(0,0,640,320);
  c.fillStyle='#e6d9c0';c.font='23px Georgia';c.fillText('P O W E R    R E S E R V E',34,42);
  c.fillRect(33,59,576,2);
  c.fillStyle='#dbdedf';c.font='85px Georgia';c.fillText(reserve+'%',35,172);
  for(let i=0;i<30;i++){
   c.fillStyle=i<reserve*.3?'#c4bbad':'#3f4950';
   c.fillRect(35+i*19,202,14,17);
  }
  c.fillStyle='#c5ced4';c.font='30px Georgia';c.fillText(km+' km/h',40,279);
  c.fillText(drive,522,279);c.font='23px Georgia';c.fillText('V12',526,45);
  display.needsUpdate=true;
 }
 mesh(dash,new T.MeshBasicMaterial({map:display,toneMapped:false}),new T.PlaneGeometry(.308,.143),.018,.92,-.341);
 for(let j=0;j<10;j++)bevel(dash,j===4?chrome:ebony,.031,.025,.026,.004,(j-4.5)*.034,.651,-.356);
 bevel(dash,wood,.32,.227,.956,.045,0,.508,.031);
 for(const x of [-.136,.136])line(dash,chrome,.004,[x,.62,-.355],[x,.62,.39]);
 mesh(dash,chrome,new T.CylinderGeometry(.043,.048,.029,32),.039,.633,.03);
 mesh(dash,ebony,new T.CylinderGeometry(.04,.042,.008,32),.039,.651,.03);
 bevel(dash,seat,.3,.135,.42,.059,0,.663,.335);
 // Thin-rim, three-spoke wheel. Chrome liners sit just inside the hide.
 wheel.rotation.x=-.262;
 circle(wheel,hide,.188,.016,0,0,0);
 circle(wheel,chrome,.175,.002,0,0,.01);
 for(const k of [-1,1]){
  bevel(wheel,chrome,.136,.054,.027,.012,k*.109,.005,.003);
  bevel(wheel,ebony,.087,.041,.031,.011,k*.113,.006,.011);
  for(let i=0;i<3;i++)bevel(wheel,alloy,.014,.008,.005,.002,k*(.095+i*.019),.007,.028);
  line(wheel,chrome,.004,[k*.03,-.048,.006],[k*.022,-.176,.004]);
  line(dash,shadow,.009,[-.39,.843,-.259],[-.39+k*.216,.881,-.248]);
  line(dash,ebony,.014,[-.39+k*.18,.876,-.244],[-.39+k*.245,.893,-.235]);
 }
 bevel(wheel,hide,.046,.12,.021,.01,0,-.115,.005);
 disk(wheel,hide,.076,.06,0,0,.004);circle(wheel,chrome,.074,.0022,0,0,.032);
 disk(wheel,ebony,.035,.009,0,0,.036);circle(wheel,alloy,.036,.0017,0,0,.041);
 const X=-.391;
 bevel(dash,black,.528,.17,.065,.025,X,.934,-.349);
 const dial=canvasMap(1440,420,()=>{}),material=new T.MeshBasicMaterial({map:dial,toneMapped:false});
 const cluster=mesh(cabin,material,new T.PlaneGeometry(.501,.146),X,.937,-.312);
 gaugeGlass(cluster,{car:true});
 box(dash,trim,.034,.083,.025,0,1.515,-.329);
 bevel(dash,black,.263,.081,.038,.016,0,1.478,-.312);
 const rearView=mesh(dash,rear,new T.PlaneGeometry(.242,.066),-.002,1.477,-.292);
 const uv=rearView.geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
 pack(wheel);pack(dash);pack(lounge);
 const blades=[-.676,.033].map(x=>wiper(cabin,M,x));
 for(const b of blades){b.parent.position.y=1.141;b.parent.position.z=-.979+.091*abs(b.parent.position.x);b.parent.rotation.x=.91}
 let key='',progress=0;
 function update({view=0,speed=0,steer=0,rpm=720,gear=1,env={},dt=0}){
  cabin.visible=view!==2;lounge.visible=view!==2;wheel.rotation.z=-steer*4.5;
  const wet=(env.rain||0)>.03&&(env.sunCover||0)<.69;
  if(wet||progress>0){progress+=dt*(.63+env.rain*.7);if(progress>=1)progress=wet?progress%1:0}
  for(const w of blades)w.rotation.z=-1.41+.694*(1-cos(tau*progress));
  const km=Math.round(abs(speed)*3.6),reserve=Math.round(100-100*max(0,min(1,((rpm||740)-745)/5120)));
  const drive=speed<-.12?'R':km?'D'+(gear||1):'D',night=env.night||0;
  const now=[km,drive,reserve,Math.round(night*12)].join('|');
  if(now===key)return;
  key=now;material.color.setScalar(.77-.16*night);
  displayInfo(km,reserve,drive);
  instruments(dial.image.getContext('2d'),km,drive,reserve,night);dial.needsUpdate=true;
 }
 return {update};
}
