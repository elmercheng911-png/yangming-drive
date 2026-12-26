// Dedicated low HPEV driving position. Screen graphics drawn locally and
// updated from the car's live state. Interior controls are visual geometry.
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
const {sin,cos,abs,min,max,PI,round}=Math,TAU=2*PI,sides=[-1,1];
const text=(c,t,x,y,h,col='#eef2f3',w=900)=>{
 c.fillStyle=col;c.font='italic 600 '+h+'px "Segoe UI",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y,w)
};
const arc=(c,x,y,r,u,v,col,w)=>{
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,u,v);c.stroke();
};
function displays(main,mid,right){
 const a=main.image.getContext('2d'),b=mid.image.getContext('2d'),c=right.image.getContext('2d');
 let prev,seconds=0,last=0;
 return ({speed=0,steer=0,rpm=875,gear=1,input={},view=0,env={},dt=0})=>{
   seconds+=dt;
   if(view!==1&&prev)return;
   const V=round(abs(speed)*3.6),R=round(rpm/50)*50,G=speed<-.05?'R':V||input.gas?gear:'N';
   const n=round((env.hour??10)*60)%1440,m=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
   const hash=[V,R,G,m,env.lights,env.rain>.05,round(steer*180/PI),Math.floor(seconds*5)].join('/');
   if(prev===hash)return;
   prev=hash;
   const g=a.createLinearGradient(0,0,0,420);
   g.addColorStop(0,'#21252e');g.addColorStop(.44,'#040609');g.addColorStop(1,'#12151d');
   a.fillStyle=g;a.fillRect(0,0,1024,420);
   for(const s of sides){
    a.strokeStyle='#555e68';a.lineWidth=6;
    a.beginPath();a.moveTo(512+s*154,395);a.lineTo(512+s*444,395);a.lineTo(512+s*491,318);a.lineTo(512+s*491,107);a.lineTo(512+s*320,35);a.stroke();
    for(let j=0;j<11;j++){
     a.fillStyle=j<8?'#f2f4f7':'#444957';a.fillRect(507+s*440,314-9*j,12,6)
    }
   }
   text(a,m,118,53,25);text(a,'STRADA',512,32,30,'#efb758');text(a,'V12',909,54,26);
   const t0=-2.039,t1=-1.102;
   arc(a,512,938,841,t0,t1,'#6d7887',21);
   arc(a,512,938,844,t1-.075,t1,'#f43031',15);
   arc(a,512,938,841,t0,t0+min(1,R/10000)*(t1-t0),'#ffe768',19);
   for(let j=0;j<=50;j++){
    const t=t0+j*(t1-t0)/50;
    a.beginPath();a.moveTo(512+824*cos(t),938+824*sin(t));a.lineTo(512+(j%5?811:798)*cos(t),938+(j%5?811:798)*sin(t));a.strokeStyle='#f9fafb';a.lineWidth=j%5?2:4;a.stroke();
    if(!(j%5))text(a,j/5,512+772*cos(t),938+772*sin(t),28,j>45?'#ff513b':'#f1f7fa');
   }
   text(a,G,512,255,109,'#ff6538');text(a,V,500,352,65);text(a,'km/h',613,360,25);
   text(a,R,207,293,43);text(a,'r/min',207,339,20,'#b6bbc6');
   text(a,env.lights?'ON':'AUTO',816,293,32,'#99decc');text(a,'LIGHTS',816,338,20);
   main.needsUpdate=true;
   if(seconds-last<.12&&last)return;last=seconds+.0001;
   b.fillStyle='#0c0e12';b.fillRect(0,0,480,760);text(b,m,362,59,30);text(b,'HPEV',113,59,30);
   for(let i=0;i<3;i++){
    const y=124+i*171;
    b.beginPath();b.moveTo(64,y);b.lineTo(405,y);b.lineTo(445,y+43);b.lineTo(445,y+138);b.lineTo(61,y+138);b.lineTo(32,y+95);b.lineTo(32,y+36);b.closePath();
    b.lineWidth=4;b.strokeStyle=i?'#495460':'#ffa041';b.stroke();
    text(b,['DRIVE MODE','STEERING','ROAD'][i],240,y+37,24,'#bbc1c7');
    text(b,['STRADA',round(steer*180/PI)+'°',(env.rain||0)>.05?'WET':'DRY'][i],240,y+91,43);
   }
   for(let j=0;j<5;j++)text(b,['◀','＋','◆','−','▶'][j],72+j*84,692,31);
   mid.needsUpdate=true;
   c.fillStyle='#080b10';c.fillRect(0,0,880,260);
   text(c,'SPEED',172,61,27,'#f3ad5f');text(c,V+' km/h',172,156,57);
   text(c,'ENGINE',520,61,27,'#f3ad5f');text(c,R+' rpm',520,156,57);text(c,G,773,128,81,'#ff713d');
   right.needsUpdate=true;
 };
}
export function driver(body,M,H,rear,{carbon,weave,milled,polish,vent,gasket}){
 const {group,box,mat,surface,pack,mesh,line,ell,cable,canvasMap}=H;
 const fixed=group(body),inside=group(body);
 inside.name='HPEV • digital cockpit';
 const leather=mat(0x232629,.023,.641),suede=mat(0x15161a,.03,.753),graphite=mat(0x2d3239,.38,.356),
 orange=mat(0xe56524,.073,.48),seam=mat(0xf7873a,.04,.511),black=mat(0x090b10,.26,.208),
 red=mat(0xb21d19,.352,.242),trim=mat(0x575a63,.75,.244),white=mat(0xeae9e4,.093,.37);
 const X=-.354;
 const poly=(g,m,p,z,d,f=.002)=>{
  const shape=new T.Shape(p.map(a=>new T.Vector2(...a)));
  return mesh(g,m,new T.ExtrudeGeometry(shape,{steps:1,depth:d,bevelEnabled:!!f,bevelThickness:f,bevelSize:f,bevelSegments:2}),0,0,z)
 };
 const hex=(g,m,w,h,t,z,d,x=0,y=0)=>poly(g,m,[[x-w/2+t,y-h/2],[x+w/2-t,y-h/2],[x+w/2,y],[x+w/2-t,y+h/2],[x-w/2+t,y+h/2],[x-w/2,y]],z,d,.001);
 function display(g,w,h,x,y,z,A,B){
  const map=canvasMap(A,B,()=>{});
  const lcd=mesh(g,new T.MeshBasicMaterial({map}),new T.PlaneGeometry(w,h),x,y,z);
  lcd.castShadow=false;gaugeGlass(lcd,{car:true});return map;
 }
 const desc=[[-.81,.694,-.546],[-.72,.727,-.551],[-.624,.738,-.582],[-.588,.747,-.611],[-.55,.805,-.597],[-.456,.843,-.57],[-.333,.85,-.568],[-.251,.843,-.567],[-.179,.823,-.551],[-.135,.789,-.501],[0,.774,-.492],[.134,.776,-.518],[.267,.755,-.572],[.542,.737,-.589],[.749,.724,-.561],[.811,.701,-.535]];
 const sections=[[-.131,-.371],[-.041,-.225],[-.01,-.057],[0,-.011],[-.005,.004],[-.023,.009],[-.039,-.003],[-.219,-.057]];
 surface(inside,leather,desc.length-1,sections.length-1,(u,v,i,j)=>{
  const [x,y,z]=desc[i],[dy,dz]=sections[j];return[x,y+dy,z+dz];
 });
 for(const [m,r,dy,dz]of[[black,.004,-.026,.008],[seam,.0012,-.032,.006]])cable(inside,m,r,desc.map(([x,y,z])=>[x,y+dy,z+dz]));
 box(inside,leather,1.517,.257,.28,0,.518,-.738);
 box(inside,suede,1.526,.169,.126,0,.392,-.63);
 box(inside,suede,1.53,.112,.37,0,.201,-.448);
 box(inside,suede,1.607,.091,.546,0,.189,.067);
 for(const s of sides){
  box(inside,leather,.048,.438,1.166,s*.741,.48,-.063);
  box(inside,orange,.04,.057,.727,s*.738,.524,-.034);
  box(inside,carbon,.082,.061,.59,s*.694,.507,-.016);
  cable(inside,suede,.039,[[s*.8,.678,-.824],[s*.688,.911,-.441],[s*.578,1.094,-.019]],true);
  cable(inside,seam,.0016,[[s*.731,.619,-.504],[s*.722,.611,-.314],[s*.707,.591,.211]],true);
  const x=-s*X;
  box(fixed,suede,.436,.095,.41,x,.288,.083);
  ell(fixed,suede,.239,.319,.08,x,.556,.326).rotation.x=.228;
  ell(fixed,leather,.145,.129,.071,x,.859,.413);
  for(const t of sides){
   ell(fixed,orange,.052,.291,.093,x+t*.17,.575,.293).rotation.x=.24;
   ell(fixed,suede,.067,.096,.205,x+t*.187,.323,.058)
  }
  const slots=group(inside,s*.653,.687,-.542);slots.rotation.set(-.164,-s*.181,0,'YXZ');
  hex(slots,trim,.148,.074,.026,0,.014);hex(slots,black,.134,.06,.019,.012,.004);
  for(let k=-1;k<=1;k++)box(slots,graphite,.103,.003,.012,0,k*.014,.02);
  hex(slots,orange,.156,.023,.014,-.002,.019,0,-.061);pack(slots);
 }
 // Front console V, high air outlet and the three independent displays.
 const dash=group(inside,X,.742,-.553);dash.rotation.x=-.263;
 const windowShape=[[-.198,-.058],[-.19,.054],[-.114,.083],[.096,.083],[.177,.058],[.195,-.054],[.135,-.077],[-.144,-.077]];
 poly(dash,weave,windowShape,-.037,.048,.009);
 poly(dash,black,windowShape.map(([x,y])=>[x*.951,y*.919]),.019,.003,.004);
 const cluster=display(dash,.289,.118,0,0,.029,1024,420);
 const side=group(inside,.357,.661,-.568);side.rotation.x=-.21;
 hex(side,orange,.508,.141,.042,-.036,.024);hex(side,black,.359,.096,.026,-.012,.024);
 const passenger=display(side,.221,.065,0,.001,.015,880,260);
 const stack=group(inside,-.012,.557,-.446);stack.rotation.set(-.505,-.146,0,'YXZ');
 const frame=[[-.118,.136],[-.079,-.125],[-.065,-.149],[.075,-.149],[.093,-.114],[.121,.136]];
 poly(stack,weave,frame,-.044,.053,.006);
 hex(stack,black,.151,.219,.012,.007,.014);
 const mid=display(stack,.114,.182,0,0,.026,480,760);
 hex(stack,graphite,.241,.062,.026,-.019,.043,0,.165);
 hex(stack,vent,.229,.048,.024,.014,.016,0,.163);
 for(let i=-3;i<=3;i++)box(stack,leather,.004,.034,.013,i*.024,.164,.036);
 box(stack,trim,.209,.003,.015,0,.164,.039);
 box(inside,carbon,.186,.163,.623,0,.321,-.05);
 hex(stack,red,.059,.052,.014,.044,.044,0,-.204);
 const column=group(inside,X,.69,-.349);column.rotation.x=-.421;
 const wheel=group(column);
 const roundel=(g,m,r,d,x,y,z,n=24)=>{
   const o=mesh(g,m,new T.CylinderGeometry(r,r,d,n),x,y,z);o.rotation.x=PI/2;return o
 };
 roundel(column,leather,.074,.161,0,0,-.103);
 const rimPoint=(a,b)=>{
  const x=cos(a),y=sin(a),r=.169+.016*cos(b)+.002*x**6;
  return [x*r,y*r+.021*max(0,-y)**11,.016*sin(b)]
 };
 for(let j=0;j<8;j++)surface(wheel,j===1||j===2||j===5||j===6?weave:leather,15,12,(u,v)=>rimPoint((u+j)*PI/4,TAU*v));
 surface(wheel,red,4,12,(u,v)=>{const [x,y,z]=rimPoint(PI/2+.054*(u-.5),TAU*v);return[x,y+.0008*cos(TAU*v),z+.0008*sin(TAU*v)]});
 for(let k=0;k<84;k++)line(wheel,seam,.00063,rimPoint(k/84*TAU,2.58),rimPoint((k+.495)/84*TAU,2.58));
 const pad=[[0,.057],[.053,.047],[.058,.029],[.046,-.043],[.031,-.059],[-.031,-.059],[-.046,-.043],[-.058,.029],[-.053,.047]];
 poly(wheel,leather,pad,-.018,.032,.011);
 hex(wheel,graphite,.073,.061,.015,.023,.006);
 const title=mat(0xf4f2ea,.1,.4);title.map=canvasMap(256,128,c=>text(c,'V12',128,56,97));title.alphaTest=.5;
 mesh(wheel,title,new T.PlaneGeometry(.044,.022),0,0,.0301);
 for(const s of sides){
   const piece=(g,m,p,z,d)=>poly(g,m,p.map(([x,y])=>[x*s,y]),z,d,.003);
   piece(column,trim,[[.119,-.064],[.145,-.059],[.153,.062],[.114,.114],[.119,.041]],-.059,.01);
   box(column,white,.014,.002,.003,.136*s,.069,-.046);
   if(s>0)box(column,white,.002,.014,.003,.136,.069,-.046);
   piece(wheel,graphite,[[.055,.032],[.134,.025],[.155,.011],[.149,-.022],[.058,-.026]],-.014,.022);
   piece(wheel,black,[[.065,.018],[.124,.017],[.134,.002],[.126,-.01],[.067,-.011]],.006,.009);
   piece(wheel,weave,[[.029,-.049],[.058,-.043],[.04,-.131],[.073,-.137],[.063,-.148],[.012,-.146]],-.007,.013);
   for(const y of [.035,-.021]){
     const x=.083*s;
     roundel(wheel,s<0&&y>0?red:milled,.014,.014,x,y,.019);
     roundel(wheel,black,.01,.015,x,y,.021);
     box(wheel,white,.003,.007,.003,x,y+.003,.03)
   }
   for(let i=0;i<3;i++){
    const x=(.083+i*.018)*s;
    hex(wheel,graphite,.015,.014,.004,.017,.003,x,.005);
    box(wheel,white,.006,.0016,.001,x,.005,.022)
   }
 }

 box(wheel,milled,.053,.004,.003,0,-.142,.009);
 if(rear){
   const g=group(body,0,1.009,-.468);g.rotation.y=-.277;
   hex(g,gasket,.228,.071,.018,-.02,.021);
   const m=mesh(g,rear,new T.PlaneGeometry(.202,.056),0,0,.003);m.castShadow=false;
   line(g,black,.008,[0,.019,-.01],[.004,.024,.036]);line(g,black,.007,[.004,.024,.036],[.074,.119,.353])
 }
 for(const g of [fixed,wheel,column,inside])pack(g);
 const updateLCD=displays(cluster,mid,passenger);
 function update(state){wheel.rotation.z=-(state.steer||0)*5.8;updateLCD(state)}
 update({view:1});
 return {eye:[X,.964,.124],eyePitch:-.204,update};
}
