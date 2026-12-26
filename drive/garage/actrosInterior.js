// ProCabin Giga LHD – an independent instrument pack and cockpit.
// Reference picture D673068 https://www.daimlertruck.com/fileadmin/press/6/7/D673068/screenview.jpeg
// Layout and proportions are interpreted, with original graphics driven by game telemetry.
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
import {roundPart} from './actrosCab.js';
import {nearCabinLight} from './tractorCabLight.js';
import {mobile} from '../mobile.js';
const {abs,cos,sin,PI,min,max,round}=Math;
function instruments(main,centre){
 const c=main.map.image.getContext('2d'),b=centre.map.image.getContext('2d');
 const text=(a,t,x,y,h,colour='#eff6ff',align='center')=>{
  a.font='500 '+h+'px "Segoe UI", sans-serif';a.textAlign=align;a.textBaseline='middle';a.fillStyle=colour;a.fillText(t,x,y);
 };
 const path=(a,col,w,...points)=>{
  a.beginPath();a.strokeStyle=col;a.lineWidth=w;
  for(const [x,y] of points)a.lineTo(x,y);
  a.stroke();
 };
 const bg=(a,w,h)=>{
  const g=a.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#06080f');g.addColorStop(.46,'#0f2b4e');g.addColorStop(.61,'#123867');g.addColorStop(.63,'#0c2549');g.addColorStop(1,'#05090e');
  a.fillStyle=g;a.fillRect(0,0,w,h);
 };
 let frame='',display='',trip=0,elapsed=0;
 const digit=n=>String(n).padStart(2,'0');
 return function({view,speed=0,rpm=550,gear=1,dt=0,env={},attached=false,input={}}){
  trip+=abs(speed)*dt*.001;elapsed+=dt;
  if(view!==1&&frame&&elapsed<.4||frame&&elapsed<.049)return;
  elapsed=0;
  const v=round(abs(speed)*3.6),rev=round(rpm/10)*10;
  const t=round((env.hour??10)*60)%1440,time=digit(Math.floor(t/60))+':'+digit(t%60);
  const gas=min(1,input.gas||0),shift=speed<-.05?'R':!gear||v===0&&!gas?'N':'A'+gear;
  const day=1-.32*max(env.bore||0,env.night||0);
  for(const m of [main,centre]){if(m.isMeshStandardMaterial)m.emissiveIntensity=.72*day;else m.color.setScalar(day)}
  const d=trip.toFixed(1),k=[v,rev,shift,time,attached,d,env.lights,input.hand].join('/');
  if(k!==frame){
   frame=k;bg(c,1280,540);
   for(let i=-12;i<=12;i++)path(c,'#203d5f',2,[640+i*17,301],[640+i*89,441]);
   for(let i=0;i<9;i++)path(c,'#244361',1,[0,300+i*i*2.3],[1280,300+i*i*2.3]);
   path(c,'#66dcce',7,[433,426],[606,303],[675,303],[838,426]);
   path(c,'#7b9dba',2,[56,133],[395,133],[478,206]);path(c,'#7b9dba',2,[812,206],[894,133],[1222,133]);
   text(c,'ProCabin',60,54,30,'#9aadbf','left');text(c,'E C O N O M Y',638,53,25,'#7dd89d');text(c,time,1217,55,35,'#ecf5ff','right');
   text(c,String(v),634,158,136);text(c,'km/h',638,249,33,'#d4e6ef');
   text(c,shift,1063,217,78);text(c,attached?'40 ft':'4 × 2',178,217,51);
   if(env.lights)text(c,'◖≡',452,81,38,'#82dca5');if(input.hand)text(c,'(P)',835,81,38,'#ff8071');
   for(let i=0;i<=48;i++){
    const x=51+i*7.48,y=304+i*i*.036;
    c.fillStyle=rev>=i*50?(i>41?'#f9694a':i>16&&i<30?'#51e595':'#a6e8ff'):'#395879';
    c.fillRect(x,y-(i%10?13:29),5,i%10?13:29);
    if(i%10===0)text(c,String(i/2),x,y+26,22,'#c5d4e0');
   }
   text(c,rev+' rpm',179,410,31);
   text(c,'TRIP',906,302,25,'#a5c5e4','left');text(c,d+' km',1216,365,45,'#eff7ff','right');
   path(c,'#467095',2,[34,450],[1246,450]);
   text(c,'DRIVE',66,492,23,'#a7cfe4','left');text(c,attached?'SEMITRAILER':'TRACTOR',640,493,24);text(c,'G I G A',1214,493,24,'#a7cfe4','right');
   main.map.needsUpdate=true;
  }
  const key=[time,shift,env.lights,attached,round(gas*10),d].join('/');
  if(display===key)return;
  display=key;bg(b,1000,582);text(b,'⌂     Vehicle',50,46,29,'#eff7ff','left');text(b,time,952,46,28,'#d7efff','right');
  for(let j=0;j<6;j++){
   const x=53+j%3*304,y=93+Math.floor(j/3)*195;
   b.fillStyle=j?'#0c1729':'#183754';b.fillRect(x,y,283,177);
   b.strokeStyle=j?'#446480':'#5bbff2';b.lineWidth=j?2:4;b.strokeRect(x,y,283,177);
   text(b,[shift,attached?'40 ft':'4 × 2',d+' km',round(gas*100)+' %',env.lights?'ON':'AUTO','Giga'][j],x+142,y+63,43);
   text(b,['Gearbox','Coupling','Trip','Accelerator','Lights','ProCabin'][j],x+142,y+134,26,'#b9d2ea');
  }
  path(b,'#cbddef',2,[48,488],[945,488]);text(b,'21.0°     −   +                 AC      AUTO                 −   +     21.0°',502,533,28);
  centre.map.needsUpdate=true;
 };
}
export function tractorInterior(body,M,H){
 const {group,mat,line,cable,canvasMap,mesh,box,surface,pack}=H;
 const cabin=group(body),fixed=group(cabin);
 cabin.name='ProCabin | Interactive 2, LHD cabin';
 const part=(g,...a)=>roundPart(H,g,...a),tile=(...a)=>part(fixed,...a);
 const vinyl=mat(0x26292d,.028,.58),hide=mat(0x242528,.045,.57),black=mat(0x11151b,.071,.4);
 const graphite=mat(0x373d43,.15,.48),metal=mat(0x959fa7,.71,.286),dark=mat(0x0a0c10,.25,.205);
 const ivory=mat(0xb2aba0,.03,.79),cloth=mat(0x585758,.007,.876),red=mat(0xc62c20,.02,.32);
 const grain=canvasMap(256,256,(c,w,h)=>{
  let r=73;
  for(let i=0;i<w*h;i++){
   r=(Math.imul(r,1664525)+1013904223)>>>0;
   c.fillStyle='hsl(0 0% '+(81+(r>>>24)*.069)+'%)';c.fillRect(i%w,i>>8,1,1);
  }
 });
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3.4,1.6);
 vinyl.map=grain;vinyl.bumpMap=grain;vinyl.bumpScale=.00022;
 hide.map=grain;hide.bumpMap=grain;hide.bumpScale=.00024;
 const light=mat(0xdce8f2,.22,.24);light.emissive.setHex(0xb8d9ee);light.emissiveIntensity=.12;
 const ambient=mat(0x7492af,.22,.4);ambient.emissive.setHex(0x487bc6);
 function vent(g,x,y,z,w=.098,h=.136){
  part(g,metal,w,h,.033,.012,x,y,z);
  part(g,black,w-.006,h-.006,.032,.01,x,y,z+.004);
  for(let i=0;i<8;i++)box(g,graphite,w-.014,.003,.014,x,y+(h-.023)*(i/7-.5),z+.023).rotation.x=-.21;
  for(let i=-1;i<=1;i++)box(g,vinyl,.003,h-.019,.014,x+i*w*.24,y,z+.017);
  part(g,metal,.035,.007,.008,.002,x,y,z+.033);
 }
 // Wrapped instrument cowl, recessed de-mister vents, two-tier passenger pad.
 const sections=[[1.598,-2.734],[1.843,-2.67],[1.987,-2.638],[2.045,-2.654],[2.162,-2.686],[2.181,-2.719],[2.201,-2.788],[2.201,-2.994],[2.198,-3.086],[2.126,-3.188],[1.589,-3.188]];
 const lip=x=>.101*Math.exp(-((x+.072)**2)/.044)-.089*max(x,0);
 surface(fixed,46,sections.length-1,(u,v,i,j)=>{
  const x=2.276*u-1.138,[y,z]=sections[j];
  return [x,y+.021*cos((x+.59)*3),z+lip(x)*max(0,1+(z+2.7)*2)];
 });
 tile(vinyl,2.229,.231,.387,.071,0,2.029,-2.842,3);
 tile(vinyl,.588,.268,.388,.067,-.039,2.05,-2.689,3);
 tile(black,.267,.027,.125,.012,-.023,2.188,-2.66);
 tile(graphite,.605,.245,.235,.078,-.594,2.155,-2.769,3);
 tile(vinyl,.857,.213,.259,.044,.628,2.034,-2.815);
 tile(black,.731,.114,.073,.024,.61,2.032,-2.686);
 tile(vinyl,.713,.106,.078,.022,.612,2.032,-2.684);
 tile(metal,.128,.016,.016,.006,.615,2.061,-2.638);
 for(const s of [-1,1]){
  tile(black,.671,.024,.06,.01,s*.577,2.223,-2.979);
  for(let i=0;i<4;i++)box(fixed,graphite,.647,.008,.004,s*.577,2.235,-3+.014*i);
  tile(black,.212,.011,.121,.005,s*.953,2.209,-2.858);
 }

 const run=(m,y,r,z)=>{for(const [a,b] of [[-1.115,-.272],[.126,1.115]])cable(fixed,m,r,Array.from({length:23},(_,j)=>{let x=a+(b-a)*j/22;return [x,y+.021*cos((x+.59)*3),z+lip(x)]}))};
 run(metal,2.134,.006,-2.638);run(ambient,2.124,.003,-2.638);run(hide,2.108,.013,-2.649);
 const dash=group(cabin,-.59,2.238,-2.626),centre=group(cabin,-.067,2.181,-2.455);
 dash.rotation.x=-.34;centre.rotation.set(-.301,-.619,0,'YXZ');
 function screen(g,w,h,W,H){
  part(g,metal,w+.028,h+.026,.024,.011,0,0,0,2);
  part(g,dark,w+.023,h+.022,.022,.009,0,0,.005,2);
  const map=canvasMap(W,H,()=>{}),m=new T.MeshBasicMaterial({map});
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const lcd=mesh(g,m,new T.PlaneGeometry(w,h),0,0,.017);
  lcd.castShadow=false;gaugeGlass(lcd,{car:true});
  return lcd.material;
 }
 const main=screen(dash,.296,.125,1280,540),stack=screen(centre,.255,.148,1000,582);
 vent(dash,-.24,-.047,.008,.091,.136);vent(dash,.238,-.044,.009,.089,.139);
 vent(centre,.223,-.018,-.036,.104,.142);
 part(centre,vinyl,.307,.28,.096,.027,0,-.083,-.054,2);
 part(centre,metal,.281,.005,.008,.002,0,-.098,.012);
 for(let j=-5;j<=5;j++){
  part(centre,j===0?red:black,.022,.021,.014,.003,.024*j,-.119,.01);
  if(j===0)cable(centre,light,.0009,[[-.007,-.125,.018],[0,-.113,.018],[.007,-.125,.018],[-.007,-.125,.018]]);
  else box(centre,light,.011,.0013,.001,.024*j,-.117,.018);
  part(centre,graphite,.022,.021,.013,.003,.024*j,-.142,.01);
 }
 for(const s of [-1,1]){
  const x=s*.101;
  line(centre,metal,.024,[x,-.197,-.013],[x,-.197,.016]);
  line(centre,black,.022,[x,-.197,.015],[x,-.197,.023]);
  for(let i=0;i<22;i++)line(centre,graphite,.0012,[x+.023*cos(i*.2856),-.197+.023*sin(i*.2856),0],[x+.023*cos(i*.2856),-.197+.023*sin(i*.2856),.019]);
  box(centre,light,.002,.008,.002,x,-.183,.024);
 }
 // Sloping leather four-spoke wheel with its own molded airbag and button islands.
 const column=group(cabin,-.59,2.243,-2.369),wheel=group(column);
 column.rotation.x=-.795;
 line(column,vinyl,.058,[0,0,-.032],[0,0,-.381]);
 for(let i=0;i<7;i++)line(column,black,.066,[0,0,-.11-i*.02],[0,0,-.121-i*.02]);
 mesh(wheel,hide,new T.TorusGeometry(.213,.019,14,96));
 for(const s of [-1,1]){
  line(column,graphite,.008,[0,-.012,-.086],[s*.157,.032,-.067]);
  part(column,black,.061,.025,.027,.009,s*.171,.033,-.068).rotation.z=s*.125;
  for(let k=0;k<4;k++)box(column,metal,.001,.023,.027,s*(.176+.004*k),.035,-.067);
  for(let k=0;k<52;k++){
   const a=(k/52-.5)*PI;
   line(wheel,cloth,.0008,[s*.199*cos(a),.199*sin(a),.013],[s*.199*cos(a+.033),.199*sin(a+.033),.013]);
  }
  part(wheel,hide,.142,.074,.049,.022,s*.139,.025,-.002,2).rotation.z=-s*.111;
  part(wheel,hide,.132,.039,.038,.017,s*.115,-.107,-.004,2).rotation.z=-s*.856;
  part(wheel,metal,.097,.062,.031,.013,s*.144,.031,.016,2).rotation.z=-s*.126;
  part(wheel,black,.073,.047,.027,.012,s*.147,.031,.022,2).rotation.z=-s*.126;
  part(wheel,graphite,.024,.029,.009,.004,s*.15,.031,.036);
  for(const j of [-1,1])for(const h of [-1,1]){
   const x=s*.147+j*.024,y=.031+h*.009;
   part(wheel,vinyl,.016,.016,.006,.002,x,y,.036);
   box(wheel,light,.009,.001,.001,x,y,.04);
   if(h>0)box(wheel,light,.001,.008,.001,x,y,.04);
  }
  for(let j=-2;j<=2;j++)box(wheel,metal,.016,.0009,.002,s*.15,.031+.003*j,.041);
  cable(wheel,metal,.005,[[s*.168,.059,.024],[s*.111,.067,.025],[s*.095,.054,.024],[s*.077,-.061,.026],[s*.063,-.077,.026],[0,-.093,.025]],true);
 }
 const pad=[[.082,.068],[.095,.058],[.091,.022],[.074,-.064],[.056,-.078],[0,-.09],[-.056,-.078],[-.074,-.064],[-.091,.022],[-.095,.058],[-.082,.068]];
 surface(wheel,hide,11,4,(u,v,i,j)=>{
  const [x,y]=pad[i%11],k=[.992,1,.963,.85,0][j];return [x*k,y*k,[-.052,.012,.026,.032,.035][j]];
 });
 line(wheel,dark,.034,[0,.006,.031],[0,.006,.035]);mesh(wheel,metal,new T.TorusGeometry(.032,.002,8,36),0,.006,.036);
 mesh(wheel,hide,new T.CircleGeometry(.028,40),0,.006,.036);
 // Sleeping area, flat floor, folding arm rests and door trimmings.
 tile(vinyl,2.315,.055,1.998,.024,0,1.578,-2.032);
 tile(ivory,2.314,.056,1.68,.025,0,3.764,-1.97);
 tile(ivory,2.322,1.927,.084,.036,0,2.673,-1.089);
 tile(cloth,2.23,.132,.504,.058,0,1.954,-1.351);
 tile(ivory,2.146,.158,.52,.054,0,3.323,-1.328);
 for(let j=-1;j<=1;j++){
  tile(ivory,.69,.299,.313,.036,.704*j,3.481,-2.754);
  tile(cloth,.67,.246,.042,.018,.704*j,3.492,-2.589);
  tile(graphite,.157,.029,.023,.009,.704*j,3.412,-2.564);
 }
 for(const s of [-1,1]){
  const x=s*.59;
  tile(graphite,.42,.219,.479,.036,x,1.749,-1.932);
  for(let j=0;j<4;j++)tile(black,.417,.028,.41,.013,x,1.668+j*.045,-1.947);
  tile(hide,.513,.126,.466,.054,x,1.888,-1.958,2);
  tile(hide,.514,.722,.137,.065,x,2.249,-1.671,2).rotation.x=.112;
  tile(hide,.341,.203,.128,.059,x,2.663,-1.635,2);
  tile(cloth,.331,.525,.042,.019,x,2.231,-1.744,2).rotation.x=.112;
  for(let j=-1;j<=1;j+=2){
   tile(hide,.114,.574,.143,.051,x+.191*j,2.213,-1.752,2).rotation.x=.121;
   tile(vinyl,.079,.062,.39,.029,x+.274*j,2.067,-1.912);
   line(fixed,cloth,.0021,[x+.173*j,1.98,-1.852],[x+.173*j,2.472,-1.788]);
  }
  line(fixed,graphite,.063,[s*1.118,2.156,-3.099],[s*1.137,3.233,-2.885]);
  tile(black,.061,.071,.221,.024,s*1.119,2.13,-2.598);
  tile(ivory,.092,.964,.253,.038,s*1.15,2.677,-1.845);
  for(let j=0;j<9;j++)tile(cloth,.069,1.019,.052,.024,s*(1.124+.02*cos(j)),2.638,-1.706+.046*j);
  tile(vinyl,.119,.599,1.25,.042,s*1.152,1.903,-2.358);
  tile(black,.096,.052,.596,.024,s*1.075,2.025,-2.319);
  tile(metal,.018,.024,.122,.008,s*1.086,2.147,-2.588);
  tile(graphite,.114,.039,.008,.003,s*1.081,2.019,-2.332);
  for(let j=0;j<4;j++){
   tile(graphite,.042,.012,.041,.004,s*1.061,2.052,-2.47+.048*j);
   box(fixed,light,.018,.001,.002,s*1.061,2.059,-2.475+.048*j);
  }
 }
 for(const g of [fixed,wheel,column,dash,centre]){
  const animated=g.children.filter(o=>o.isMesh&&(o.material===main||o.material===stack));
  for(const o of animated)g.remove(o);
  pack(g);for(const o of animated)g.add(o);
 }
 const updateLCD=instruments(main,stack);
 const field=globalThis.cineKm&&!mobile?nearCabinLight(body,cabin,wheel):null;
 const rot=new T.Matrix3(),q=new T.Quaternion(),f=new T.Matrix4(),fill={value:1};
 for(const m of [vinyl,hide,black,graphite,metal,dark,ivory,cloth,red]){
  m.customProgramCacheKey=()=>'procabin-glass-v2'+!!field;
  m.onBeforeCompile=shader=>{
   shader.uniforms.s20Cab={value:rot};shader.uniforms.opening=fill;
   shader.fragmentShader='uniform mat3 s20Cab; uniform float opening;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 nCab=(vec4(normal,0.)*viewMatrix).xyz*s20Cab;
    vec3 reflected=(vec4(reflect(-normalize(vViewPosition),normal),0.)*viewMatrix).xyz*s20Cab;
    float sky=smoothstep(.54,.86,max(abs(reflected.x),-reflected.z))*(1.-smoothstep(.12,.53,abs(reflected.y-.21)));
    outgoingLight+=opening*(diffuseColor.rgb*(.09+.37*max(0.,dot(nCab,vec3(-.6,.72,-.23))))+vec3(.82,.93,1.)*sky*.068*(1.-roughnessFactor*.76));
    #include <opaque_fragment>`);
   field?.patch(shader,m);
  };
 }
 function update(state){
  const env=state.env||{};
  wheel.rotation.z=-(state.steer||0)*10.3;
  body.getWorldQuaternion(q);rot.setFromMatrix4(f.makeRotationFromQuaternion(q));
  const dim=max(env.night||0,env.bore||0);
  fill.value=(1-.986*dim)*(1-.81*(env.sunCover||0))*(1-.25*(env.rain||0));
  ambient.emissiveIntensity=.095+.86*dim;light.emissiveIntensity=.084+.421*dim;
  field?.update(env);updateLCD(state);
 }
 update({view:1});
 return {eye:[-.59,2.75,-1.86],eyePitch:-.334,update};
}
