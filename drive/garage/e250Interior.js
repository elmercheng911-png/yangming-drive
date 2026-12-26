// LHD W213 cockpit. The two 12.3-inch displays, ambient light and leather are
// optional equipment chosen for this interpretation. See the 2016 launch kit,
// https://presse.mercedes-benz.at/news-die-neue-e-klasse?id=43766
import * as T from '../vendor/three.module.min.js';
import {roundPart} from './actrosCab.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
const {PI,cos,sin,round,abs,min,max}=Math;
const p=2*PI,clamp=x=>max(0,min(1,x));
function pair(driver,centre){
 const ctx=driver.map.image.getContext('2d'),b=centre.map.image.getContext('2d');
 const txt=(c,t,x,y,h,col='#eaf3fd',align='center')=>{
  c.font='500 '+h+'px "Segoe UI",sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y);
 };
 function base(c){
  const g=c.createLinearGradient(0,0,0,540);
  g.addColorStop(0,'#04090f');g.addColorStop(.46,'#172a47');g.addColorStop(.69,'#091523');g.addColorStop(1,'#03060a');c.fillStyle=g;c.fillRect(0,0,1280,540);
 }
 function gauge(x,n,units,k,caption,number){
  const c=ctx,start=2.327,a=4.774;
  c.save();c.translate(x,265);
  const g=c.createRadialGradient(0,0,112,0,0,241);
  g.addColorStop(0,'#060e18');g.addColorStop(.627,'#182b41');g.addColorStop(.91,'#070e17');g.addColorStop(.982,'#566c85');g.addColorStop(1,'#111d2b');
  c.beginPath();c.arc(0,0,240,0,p);c.fillStyle=g;c.fill();
  function arc(r,from,to,w,col){
   c.beginPath();c.strokeStyle=col;c.lineWidth=w;c.arc(0,0,r,start+from*a,start+to*a);c.stroke();
  }
  arc(225,0,1,3,'#a8b6b9');arc(221,0,clamp(k),4,'#59bdff');
  if(units===1)arc(216,.762,1,7,'#ba272b');
  for(let i=0;i<=n*5;i++){
   const r=i%5===0?188:204,u=i/(n*5),theta=start+u*a;
   c.strokeStyle=i%5?'#a5b6cb':'#eff7ff';c.lineWidth=i%5?1.6:4;
   c.beginPath();c.moveTo(r*cos(theta),r*sin(theta));c.lineTo(217*cos(theta),217*sin(theta));c.stroke();
   if(i%5===0)txt(c,String(i/5*units),161*cos(theta),161*sin(theta),n>9?25:32);
  }
  const needle=start+clamp(k)*a;c.save();c.rotate(needle);
  c.fillStyle='#ff5b4f';c.beginPath();c.moveTo(216,0);c.lineTo(91,6);c.lineTo(91,-6);c.fill();c.restore();
  txt(c,number,0,-18,65);txt(c,caption,0,39,26,'#c0dff9');
  c.restore();
 }
 let frame='',screen='',trip=0,elapsed=0;
 return ({speed=0,rpm=800,env={},input={},gear=1,dt=0,view=1})=>{
  trip+=abs(speed)*dt*.001;elapsed+=dt;
  if(frame&&elapsed<(view===1?.056:.42))return;
  elapsed=0;
  const v=round(abs(speed)*3.6),rev=round(rpm/10)*10,m=round((env.hour??10)*60)%1440;
  const two=v=>String(v).padStart(2,'0'),time=two(Math.floor(m/60))+':'+two(m%60);
  const shift=speed<-.037?'R':!gear?'N':('D'+gear);
  const d=trip.toFixed(1),key=[v,rev,shift,time,d,env.lights,input.hand].join('/');
  const day=1-.317*max(env.night||0,env.bore||0);
  for(const ob of [driver,centre]){
   if(ob.isMeshStandardMaterial)ob.emissiveIntensity=.696*day;
   else ob.color.setScalar(day);
  }
  if(frame!==key){
   frame=key;base(ctx);
   gauge(272,13,20,v/260,'km/h',String(v));
   gauge(1007,8,1,rev/8000,'×1000 /min',(rev*.001).toFixed(1));
   txt(ctx,shift,640,93,46);txt(ctx,'C',721,93,38,'#7cc3fa');
   txt(ctx,'Trip',640,189,33,'#a1cee9');txt(ctx,d+' km',640,251,40);txt(ctx,time,639,376,41,'#d5e8f8');
   if(input.hand)txt(ctx,'(P)',629,459,34,'#ff554f');if(env.lights)txt(ctx,'◖≡',272,427,42,'#75db93');
   driver.map.needsUpdate=true;
  }
  const k=[time,d,shift,round((input.gas||0)*50),env.lights].join('/');
  if(screen!==k){
   screen=k;base(b);
   txt(b,'Vehicle',59,50,32,'#b4c3dc','left');txt(b,time,1211,50,31,'#eef6fc','right');
   const pages=['Vehicle','Driving','Comfort','System'];
   for(let j=0;j<4;j++){
    if(!j){b.fillStyle='#29557f';b.fillRect(52,104,241,74)}
    txt(b,pages[j],74,139+j*84,29,'#e6f4f9','left');
   }
   txt(b,'E 250',361,137,46,'#f6fcff','left');txt(b,'9G-TRONIC',1207,139,29,'#a5c8e0','right');
   for(let j=0;j<3;j++){
    b.fillStyle='#496584';b.fillRect(358,189+j*92,844,2);
    txt(b,['Trip','Transmission','Throttle'][j],364,229+j*92,28,'#bbd3e2','left');
    txt(b,[d+' km',shift,round((input.gas||0)*100)+' %'][j],1198,229+j*92,32,'#f4fbff','right');
   }
   b.fillStyle='#132438';b.fillRect(0,462,1280,78);txt(b,'21.5 °C                          AUTO        AC                          21.5 °C',640,499,30);
   centre.map.needsUpdate=true;
  }
 };
}
export function cabin213(body,M,H,rear){
 const {group,mat,mesh,line,box,surface,cable,pack,canvasMap}=H;
 const cab=group(body),seats=group(body),fixed=group(cab),eyeTrim=group(cab);
 cab.name='W213 | Widescreen cockpit';seats.name='W213 | cognac leather';
 const part=(g,...a)=>roundPart(H,g,...a),tile=(...a)=>part(fixed,...a);
 const graphite=mat(0x242529,.018,.641),black=mat(0x0e1114,.054,.37),piano=mat(0x0a0d12,.31,.145);
 const hide=mat(0x292929,.067,.526),saddle=mat(0x925b38,.024,.561),thread=mat(0xc99969,.032,.62);
 const nickel=mat(0x9fa4a8,.733,.22),silver=mat(0xd7dde1,.803,.23),dark=mat(0x36383d,.432,.35);
 const light=mat(0xcdd6e5,.02,.33),glow=mat(0x32628f,.21,.36);
 light.emissive.setHex(0xe3f2f9);glow.emissive.setHex(0x3569dc);
 const leather=canvasMap(128,128,(c,w,h)=>{
  let r=3476;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   r=(Math.imul(1664525,r)+1013904223)>>>0;
   const lum=200+(r>>>27);
   c.fillStyle='rgb('+lum+','+lum+','+lum+')';c.fillRect(i,j,1,1);
  }
 });
 leather.wrapS=leather.wrapT=T.RepeatWrapping;leather.repeat.set(9,3);
 for(const m of [hide,saddle]){m.map=leather;m.bumpMap=leather;m.bumpScale=.00016}
 const carbon=mat(0xffffff,.498,.326);
 carbon.map=canvasMap(96,96,(c,w,h)=>{
  c.fillStyle='#141516';c.fillRect(0,0,w,h);
  for(let j=0;j<12;j++)for(let i=0;i<12;i++){
   const x=i*8,y=j*8,tilt=(i+j)%4<2;
   const g=c.createLinearGradient(x,y,x+(tilt?8:0),y+(tilt?0:8));g.addColorStop(0,'#141519');g.addColorStop(.32,'#46494c');g.addColorStop(1,'#1b1d21');c.fillStyle=g;c.fillRect(x,y,8,8);
  }
 });
 carbon.map.wrapS=carbon.map.wrapT=T.RepeatWrapping;carbon.map.repeat.set(46,4);
 // Curved top pad and the separate strip of metallic woven trim.
 const profile=[[.51,-.469],[.613,-.47],[.66,-.488],[.741,-.461],[.813,-.487],[.861,-.56],[.868,-.633],[.857,-.907],[.774,-.969],[.316,-.945]];
 const curve=x=>.032*Math.cos(4*x)+.128*Math.pow(x/.84,4);
 surface(fixed,hide,52,profile.length-1,(u,v,i,j)=>{
  const x=1.564*u-.782,[y,z]=profile[j];return [x,y+.032*Math.exp(-((x+.322)**2)/.144),z+curve(x)];
 });
 surface(fixed,carbon,43,6,(u,v)=>{
  const x=u*1.584-.792;return [x,.655+.135*v+.038*x*x,-.449+.006*Math.cos(v*PI)+curve(x)];
 });
 for(const [y,m,r] of [[.641,glow,.0036],[.65,silver,.004],[.79,nickel,.0033],[.836,thread,.001]])cable(fixed,m,r,Array.from({length:46},(_,j)=>{
  const x=(j/45-.5)*1.59;return [x,y+.031*x*x,(y>.81?-.48:-.438)+curve(x)];
 }));
 tile(saddle,1.508,.143,.161,.048,0,.567,-.548,2);
 tile(hide,1.52,.268,.137,.042,0,.357,-.601,2);
 tile(hide,1.18,.025,.056,.011,-.057,.904,-.804);
 for(let i=0;i<5;i++)box(fixed,black,1.108,.004,.004,-.064,.918,-.828+.012*i);
 const fascia=group(cab,-.193,.874,-.409);
 fascia.rotation.x=-.207;
 part(fascia,hide,.732,.146,.199,.052,0,.026,-.115,3);
 part(fascia,hide,.724,.032,.179,.014,0,.086,-.063,2);
 cable(fascia,thread,.0011,[[-.352,.083,.024],[-.237,.083,.029],[.205,.083,.029],[.353,.083,.024]],true);
 part(fascia,nickel,.674,.163,.039,.019,0,0,-.016,2);
 part(fascia,piano,.668,.156,.035,.017,0,0,-.009,2);
 const display=x=>{
  const tex=canvasMap(1280,540,()=>{});tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const lcd=mesh(fascia,new T.MeshBasicMaterial({map:tex}),new T.PlaneGeometry(.287,.121),x,0,.01);
  lcd.castShadow=false;gaugeGlass(lcd,{car:true});
  return lcd.material;
 };
 const dash=display(-.165),media=display(.165),screens=pair(dash,media);
 // Four circular vents in the central bank. Two angled vents at the doors.
 for(const x of [-.66,-.171,-.079,.013,.105,.659]){
  const pod=group(cab,x,.716+.064*x*x,-.421+curve(x));
  pod.rotation.y=-x*.32;pod.rotation.x=-.147;
  line(pod,black,.04,[0,0,-.041],[0,0,.006]);
  mesh(pod,nickel,new T.TorusGeometry(.04,.0042,8,42),0,0,.004);
  mesh(pod,silver,new T.TorusGeometry(.036,.0015,7,39),0,0,.008);
  for(let i=-2;i<=2;i++){
   const w=2*Math.sqrt(.0345**2-(i*.012)**2);
   box(pod,black,w,.004,.008,0,i*.012,.008);
   box(pod,nickel,w,.0012,.001,0,i*.012,.012);
  }
  box(pod,graphite,.006,.055,.005,0,0,.013);pack(pod);
 }
 for(const x of [-.124,-.033,.059]){
  line(fixed,nickel,.006,[x,.663,-.426+curve(x)],[x,.663,-.407+curve(x)]);
 }
 // Piano black tunnel, HVAC toggles, clock, touch pad and padded armrest.
 tile(saddle,.361,.196,.659,.047,-.004,.362,-.089,2);
 tile(piano,.313,.075,.56,.032,-.004,.459,-.143,2);
 tile(black,.26,.12,.273,.029,-.004,.314,.249);
 tile(saddle,.296,.087,.28,.038,-.004,.459,.256);
 const console213=group(cab,-.007,.556,-.362);console213.rotation.x=-.62;
 part(console213,piano,.29,.164,.046,.022,0,0,0);
 for(let j=-5;j<=5;j++){
  const x=.0231*j;
  for(const y of [-.034,.042]){
   part(console213,nickel,.021,.017,.012,.003,x,y,.024);
   box(console213,black,.021,.009,.003,x,y+.001,.03);
   box(console213,light,.008,.001,.001,x,y+.002,.032);
  }
 }
 mesh(console213,silver,new T.TorusGeometry(.019,.0021,7,30),0,-.028,.038);
 line(console213,black,.018,[0,-.028,.028],[0,-.028,.037]);
 line(console213,light,.001,[0,-.028,.038],[.008,-.018,.038]);
 line(fixed,nickel,.044,[0,.491,-.071],[0,.506,-.071]);
 tile(black,.09,.039,.12,.017,0,.527,-.018,2).rotation.x=-.199;
 // Raked three-spoke wheel with thumb pads and two control stalks.
 const column=group(cab,-.362,.855,-.241),wheel=group(column);
 column.rotation.x=-.354;
 line(column,graphite,.054,[0,0,-.008],[0,0,-.314]);
 mesh(wheel,hide,new T.TorusGeometry(.176,.016,14,86));
 mesh(wheel,graphite,new T.TorusGeometry(.163,.003,6,72));
 mesh(wheel,black,new T.CylinderGeometry(.071,.071,.05,44),0,0,-.004).rotation.x=PI/2;
 mesh(wheel,hide,new T.CylinderGeometry(.067,.067,.009,44),0,0,.0245).rotation.x=PI/2;
 mesh(wheel,nickel,new T.TorusGeometry(.026,.0015,8,42),0,0,.03);
 part(wheel,nickel,.061,.119,.027,.013,0,-.107,-.005,2);
 part(wheel,black,.039,.079,.024,.011,0,-.109,0,2);
 for(const s of [-1,1]){
  line(column,black,.008,[s*.034,0,-.093],[s*.15,.048,-.093]);
  part(column,graphite,.056,.023,.026,.008,s*.15,.045,-.09);
  for(let i=0;i<3;i++)box(column,silver,.002,.022,.024,s*(.162+.004*i),.045,-.088);
  part(wheel,graphite,.12,.056,.044,.021,s*.113,.012,-.005,2).rotation.z=.13*s;
  part(wheel,nickel,.102,.044,.026,.012,s*.115,.022,.006,2).rotation.z=.139*s;
  part(wheel,piano,.079,.034,.014,.006,s*.115,.022,.016).rotation.z=.139*s;
  part(wheel,dark,.022,.022,.006,.002,s*.117,.022,.024);
  for(const j of [-1,1])for(const h of [-1,1]){
   const x=s*(.115+j*.023),y=.022+h*.007;
   part(wheel,black,.015,.011,.005,.002,x,y,.024);
   box(wheel,light,.007,.001,.001,x,y,.027);
   if(h>0)box(wheel,light,.001,.006,.001,x,y,.027);
  }
  for(let i=0;i<42;i++){
   const a=(i/42-.5)*PI;
   line(wheel,thread,.00059,[s*.163*cos(a),.163*sin(a),.009],[s*.163*cos(a+.03),.163*sin(a+.03),.009]);
  }
 }
 // Seats and door furniture. Seat assemblies are hidden in eye view to avoid
 // clipping when looking rearward. The mirrors always use the game's own feed.
 for(const s of [-1,1]){
  const x=s*.362;
  for(const z of [.157,1.031]){
   part(seats,saddle,.481,.112,.438,.053,x,.446,z,2);
   part(seats,saddle,.476,.636,.143,.065,x,.745,z+.244,2).rotation.x=.158;
   part(seats,saddle,.269,.183,.141,.061,x,1.139,z+.294,2);
   for(let i=0;i<8;i++){
    const y=.544+.063*i;
    part(seats,saddle,.308,.062,.039,.018,x,y,z+.148+.01*i,2);
   }
   for(const j of [-1,1]){
    part(seats,saddle,.082,.49,.097,.036,x+.182*j,.741,z+.181,2).rotation.x=.166;
    line(seats,thread,.0015,[x+.156*j,.534,z+.102],[x+.156*j,.957,z+.166]);
    line(seats,nickel,.007,[x+.072*j,1.037,z+.277],[x+.072*j,1.098,z+.277]);
   }
  }
  tile(hide,.119,.538,1.461,.052,s*.79,.618,-.037,2);
  tile(saddle,.082,.328,1.114,.036,s*.748,.573,-.179,2);
  tile(saddle,.132,.073,.693,.032,s*.707,.643,-.048,2);
  tile(carbon,.042,.108,.712,.021,s*.712,.805,-.273);
  tile(glow,.011,.005,.723,.002,s*.691,.744,-.269);
  tile(black,.059,.05,.156,.022,s*.716,.708,-.306);
  tile(nickel,.019,.024,.129,.008,s*.682,.712,-.303);
  tile(saddle,.116,.131,.355,.039,s*.729,.622,-.35);
  tile(piano,.076,.014,.226,.006,s*.704,.691,-.206);
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
   const z=-.247+.078*j,x=s*(.686+.033*k);
   tile(graphite,.024,.015,.045,.005,x,.704,z);tile(silver,.021,.004,.006,.001,x,.712,z+.016);
  }
  line(fixed,silver,.008,[s*.688,.793,-.402],[s*.688,.796,-.325]);
  line(fixed,nickel,.012,[s*.688,.797,-.326],[s*.689,.81,-.314]);
  line(eyeTrim,graphite,.024,[s*.794,.926,-.841],[s*.632,1.409,-.095]);
  line(eyeTrim,hide,.024,[s*.778,.913,-.818],[s*.629,1.408,-.091]);
 }
 line(seats,black,.008,[0,1.29,-.402],[0,1.367,-.302]);
 tile(black,.244,.084,.034,.013,0,1.281,-.374,2);
 line(eyeTrim,black,.009,[0,1.29,-.403],[0,1.446,-.362]);
 const rearPanel=mesh(fixed,rear,new T.PlaneGeometry(.22,.063),0,1.281,-.356);
 const uv=rearPanel.geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
 for(const g of [eyeTrim,seats,fixed,wheel,column,console213,fascia]){
  const separate=g.children.filter(o=>o.isMesh&&[dash,media,rear].includes(o.material));
  for(const o of separate)g.remove(o);pack(g);for(const o of separate){g.add(o);o.castShadow=false}
 }
 function update(state){
  const {view=0,steer=0,env={}}=state;
  eyeTrim.visible=view===1;cab.visible=view===0||view===1;seats.visible=view===0;wheel.rotation.z=-steer*4.61;
  const night=max(env.night||0,env.bore||0);
  glow.emissiveIntensity=.233+1.27*night;light.emissiveIntensity=.16+.41*night;
  screens(state);
 }
 update({view:1});return {update};
}
