// 770 S / S20H, left hand drive. Millimetre-scale details in the game's metre frame.
// Sources: Scania S770-A4x2.pdf (Transpotec, 2026), Smart Dash brochure 2023
// pp.4–5, Next Generation pp.8–9, V8 upholstery. Screen diagonals per spec.
// Curves, controls, colours and seat locations interpreted from photos, no OEM mesh.
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
import {tractorWheel} from './tractorWheel.js';
import {nearCabinLight} from './tractorCabLight.js';
import {mobile} from '../mobile.js';
import {displays} from './tractorDisplays.js';

const {abs,cos,sin,PI,min,max,round}=Math;
const cap=(x,m=1)=>max(0,min(m,x));
const white='#f0f7ff';
const txt=(c,t,x,y,h,colour=white,align='center',width=1000)=>{
 c.font='600 '+h+'px "Segoe UI",sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=colour;c.fillText(t,x,y,width);
};
// Rounded primitives retain independent dimensions without oversized fillets.
function moulding(w,h,d,r,n=1){
 const g=new T.BoxGeometry(w,h,d,n*2+1,n*2+1,n*2+1);
 const p=g.attributes.position,N=g.attributes.normal;
 r=min(w*.499,h*.499,d*.499,r);
 const a=new T.Vector3(w*.5-r,h*.5-r,d*.5-r),b=new T.Vector3(),normal=new T.Vector3();
 for(let i=0;i<p.count;i++){
  const ux=p.getX(i)*2/w,uy=p.getY(i)*2/h,uz=p.getZ(i)*2/d;
  const f=u=>Math.sign(u)*cap((abs(u)*(2*n+1)-1)/(2*n));
  b.set(Math.sign(ux)*a.x,Math.sign(uy)*a.y,Math.sign(uz)*a.z);
  normal.set(f(ux),f(uy),f(uz)).normalize();
  b.addScaledVector(normal,r);p.setXYZ(i,b.x,b.y,b.z);N.setXYZ(i,normal.x,normal.y,normal.z);
 }
 return g;
}
function grain(m){
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 txGrain;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntxGrain=position;');
  shader.fragmentShader='varying vec3 txGrain;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec3 fleck=fract(floor(txGrain*1280.)*vec3(.1373,.1231,.1193));
   fleck+=dot(fleck,fleck.yzx+22.17);
   float hide=(fract((fleck.x+fleck.y)*fleck.z)-.5)*(1.-smoothstep(.0004,.0028,length(fwidth(txGrain))));
   diffuseColor.rgb*=1.+hide*.39;
   roughnessFactor=clamp(roughnessFactor+.17*hide,.1,.99);`);
 };
 return m;
}
// A broad window reflection for the surfaces under the sun visor. Sample
// reflection and normal in the cab frame, independent of steering angle.
// The renderer still supplies all directional sun, shadows and sky IBL.
function windowLight(body,cabin,wheel){
 const local=globalThis.cineKm&&!mobile?nearCabinLight(body,cabin,wheel):null;
 const orientation={value:new T.Matrix3()},daylight={value:1};
 const installed=new Set();
 cabin.traverse(o=>{
  const m=o.material;
  if(!m?.isMeshStandardMaterial||installed.has(m))return;
  installed.add(m);
  const base=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+' / S20H glazing'+(local?' + cab cones':'');
  m.onBeforeCompile=(shader,renderer)=>{
   base.call(m,shader,renderer);
   shader.uniforms.s20Cab=orientation;shader.uniforms.s20Day=daylight;
   shader.fragmentShader='uniform mat3 s20Cab; uniform float s20Day;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 nCab=(vec4(normal,0.)*viewMatrix).xyz*s20Cab;
    vec3 rCab=(vec4(reflect(-normalize(vViewPosition),normal),0.)*viewMatrix).xyz*s20Cab;
    // Ivory headliner, tall side glass and a narrow upper edge of the windshield.
    float soft=roughnessFactor*.59;
    float aperture=smoothstep(.71-soft,.945,abs(rCab.x)-.06*rCab.x)
                 *(1.-smoothstep(.15,.7+soft,abs(rCab.y-.18)));
    float wind=smoothstep(.52-soft,.905,-rCab.z)
                 *(1.-smoothstep(.12,.36+soft,abs(rCab.y-.21)));
    float crown=smoothstep(.34,.97,rCab.y)*(1.-smoothstep(.52,.98,abs(rCab.x)));
    float opening=aperture*.97+wind*.72+crown*.127;
    float lightWrap=max(0.,dot(nCab,vec3(-.63,.74,.09)));
    float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    vec3 hue=mix(vec3(.98,.94,.88),vec3(.83,.923,1.),smoothstep(.0,.36,aperture+wind));
    outgoingLight+=s20Day*(diffuseColor.rgb*(.074+.41*lightWrap)+hue*opening*(.084+.084*fres)
      *mix(1.,.46,roughnessFactor)*mix(1.,1.64,metalnessFactor));
    #include <opaque_fragment>`);
   local?.patch(shader,m);
  };
 });
 const rot=new T.Quaternion(),frame=new T.Matrix4();
 return function(e={}){
  body.getWorldQuaternion(rot);
  local?.update(e);
  orientation.value.setFromMatrix4(frame.makeRotationFromQuaternion(rot));
  daylight.value=(1-.984*(e.night||0))*(1-.9*max(e.sunCover||0,e.bore||0))*(1-.26*(e.rain||0));
 };
}
export function tractorInterior(body,M,H){
 const {mat,mesh,box,ell,line,cable,group,surface,canvasMap,pack}=H;
 const cabin=group(body),fixed=group(cabin);
 cabin.name='S20H • LHD / V8';
 const pad=grain(mat(0x414245,.032,.644)),hide=grain(mat(0x292a2d,.04,.521)),fibre=grain(mat(0x72706b,.04,.805)),
  dark=mat(0x0a0c10,.11,.55),panel=mat(0x303136,.115,.46),satin=mat(0xa9acaf,.61,.31),
  bright=mat(0xd4d6d4,.52,.25),red=mat(0xaf1426,.19,.39),plush=mat(0x958b80,.01,.8);
 const tile=(g,m,w,h,d,r,x=0,y=0,z=0,n=1)=>mesh(g,m,moulding(w,h,d,r,n),x,y,z);
 const labelList=['◁','▷','+','−','SRC','✆','▲','▼','OK','⤺','○','▱','⏻','△','⏸','M1','P','A','≈','✣','M2','SET','0','EXT','I','II','◉','AIRBAG','⏵','AUTO','◌','⚙'];
 const atlas=canvasMap(1024,256,c=>{
  labelList.forEach((s,i)=>txt(c,s,(i%8)*128+64,(i>>3)*64+32,s.length>1?39:50,white,'center',118));
 });
 const ink=new T.MeshBasicMaterial({map:atlas,color:0xccd3dc,alphaTest:.27});
 const label=(g,id,w,h,x,y,z)=>{
  const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,((id%8)+uv.getX(i))/8,(3-(id>>3)+uv.getY(i))/4);
  return mesh(g,ink,geo,x,y,z);
 };
 // Measured visual references: Smart Dash 2023 spread 4–5, left hand
 // steering cab, satin riser under the display and recessed tridem keys.
 // The pressed key legends are local vectors, packed into one texture.
 const mould=grain(mat(0x505155,.085,.51)),veil=mat(0x08090c,.1,.77),
  metal=mat(0xb6b7bb,.66,.32),graphite=mat(0x616368,.47,.36),
  blackGlass=mat(0x07080a,.24,.173),knob=grain(mat(0x3a3b3d,.105,.38)),
  shadow=mat(0x121315,.08,.46),rubber=mat(0x252527,.02,.75),
  stone=grain(mat(0xb1a190,.05,.72)),piano=mat(0x15161a,.17,.238);
 for(const m of [metal,graphite,blackGlass,piano])m.envMapIntensity=.78;
 const symbols=canvasMap(1024,512,c=>{
  c.strokeStyle=c.fillStyle='#eef6f5';c.lineWidth=3.5;c.lineCap=c.lineJoin='round';
  const path=(d,fill=false)=>{const p=new Path2D(d);fill?c.fill(p):c.stroke(p)};
  const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,PI*2);c.stroke()};
  const text=(s,x,y,h)=>{c.font='bold '+h+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)};
  for(let k=0;k<32;k++){
   c.save();c.translate(k%8*128+64,(k>>3)*128+64);
   switch(k){
    case 0:case 1:
     circle(0,0,29);path('M-32 -29Q-55 0 -32 29M32 -29Q55 0 32 29');text(k===0?'P':'A',0,3,40);break;
    case 2:path('M0 -37L39 30H-39ZM0 -22L25 22H-25Z');break;
    case 3:
     path('M-19 -23Q-13 -24 0 -24T19 -23V15H-19ZM-21 -17H21M-21 4H21M-26 -17H-31V-4H-29M26 -17H31V-4H29M-15 15V23H-11V15M11 15V23H15V15');break;
    case 4:path('M-36 0H-18M18 0H36M27 -9V9M-4 9V-18Q0 -25 4 -18V9');circle(0,15,7);break;
    case 5:path('M-23 -12H23V22H-23Z');for(const x of [-12,0,12]){c.save();c.translate(x,0);path('M0 13C8 2 -7 -7 0 -23M-5 -18L0 -24L5 -18');c.restore()}break;
    case 6:path('M-32 -12Q0 -28 32 -12L21 16Q0 9 -21 16ZM-13 21Q-3 9 -13 1L-9 -12M0 21Q10 9 0 1L4 -12M13 21Q23 9 13 1L17 -12');break;
    case 7:path('M-24 -16L-18 7Q-15 14 -7 14H17L22 10V5H-11L-17 -17ZM-4 -20L20 -20M1 -11H15M16 -24L21 -20L16 -16');break;
    case 8:circle(0,0,11);for(let i=0;i<8;i++){c.rotate(PI/4);path('M0 -17V-25')}break;
    case 9:path('M-18 -14H18V-6H-18ZM-19 2L-28 10M-9 3L-13 17M0 4V19M9 3L13 17M19 2L28 10');break;
    case 10:path('M-33 0H-20M22 0H35M29 -7V7M-12 -6H-8L1 -15V15L-8 6H-12ZM6 -9Q15 0 6 9');break;
    case 11:path('M0 -26V-3M-10 -18A20 20 170 1 0 10 -18');break;
    case 12:text('12 V',0,-6,32);text('MAX 15 A',0,19,15);break;
    case 13:path('M-21 9L-11 -13H20V9ZM-17 14H18M-22 -5H-30M-33 2H-25');break;
    case 14:path('M-10 13H10V-3H-10ZM-7 -3V-11A7 7 0 1 1 7 -11V-3');break;
    case 15:path('M-15 17V-9Q-15 -16 -9 -16H7Q15 -16 15 -9V10Q15 16 9 16H-15ZM-23 -16V25H-7M-3 0H8M2 -6V6');break;
    case 16:case 17:case 18:case 19:case 20:case 21:
     path('M-31 -14H11V7H-31ZM13 -11H23L30 -2V7H11M-5 7H14');
     circle(-19,12,5);circle(21,12,5);
     if(k%3===1)circle(-6,12,5);
     if(k%3===2)path('M-20 -24H-2M-11 -33V-17');
     if(k>18)path('M-8 26H8M0 20V33');break;
    case 22:path('M-14 10V-10L13 -20V20ZM-16 -8H-28V8H-16M20 -9Q29 0 20 9');break;
    case 23:path('M-6 -18C21 -25 23 25 -6 18ZM-14 -13H-31M-14 -4H-31M-14 5H-31M-14 14H-31');break;
    case 24:text('AUTO',0,0,26);break;
    case 25:path('M-12 -20Q-19 6 0 12L11 12V20H-9Q-19 20 -21 11L-24 -18ZM-4 12Q6 1 0 -11L3 -19M8 12Q18 1 12 -11L15 -19');break;
    case 26:circle(0,0,16);path('M0 -33V-23M0 23V33M23 0H33M-23 0H-33');break;
    case 27:path('M-19 -16H19V16H-19ZM-7 -8V-3M7 -8V-3M-10 8H9');break;
    case 28:path('M-21 -8H21M-21 -16H21M-21 0H21M-21 8H21M-21 16H21');break;
    case 29:text('0',0,0,37);break;
    case 30:text('EXT',0,0,31);break;
    case 31:text('USB',0,0,26);break;
   }
   c.restore();
  }
 });
 const iconInk=new T.MeshBasicMaterial({map:symbols,color:0xe3e7ea,alphaTest:.18});
 const mark=(g,k,w,h,x,y,z,rot=0)=>{
  const a=new T.PlaneGeometry(w,h),uv=a.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(k%8+uv.getX(i))/8,(3-(k>>3)+uv.getY(i))/4);
  const o=mesh(g,iconInk,a,x,y,z);o.rotation.x=rot;return o;
 };
 // Sweep neighbouring rounded rectangular contours. All widths are full
 // dimensions, the fifth coordinate shifts the cross-section vertically.
 function edge(g,m,x,y,rows){
  const n=6;
  return surface(g,m,4*n,rows.length-1,(u,v,i,j)=>{
   const [w,h,r,z,b=0,taper=0,arch=0]=rows[j],k=(i%(4*n)),q=Math.floor(k/n);
   const angle=(q+(k%n)/(n-1))*PI*.5,sx=(q===0||q===3)?1:-1,sy=q<2?1:-1;
   const px=sx*(w*.5-r)+r*cos(angle),py=sy*(h*.5-r)+r*sin(angle);
   return [x+px*(1+taper*py/h),y+b+py+arch*(1-(2*px/w)**2),z];
  });
 }
 function vent(g,w,h,x,y,z){
  const wide=w>h*2,s=wide?.0055:.0084;
  const shape=(a,b,r,d)=>[w-a,h-b,r,z+d,0,wide?.06:.024];
  edge(g,shadow,x,y,[shape(-.007,-.007,s*1.6,-.008),shape(-.005,-.005,s*1.55,.010),shape(0,0,s*1.4,.014)]);
  edge(g,metal,x,y,[shape(0,0,s*1.4,.014),shape(.004,.004,s*1.23,.0155),shape(.008,.008,s,.014),shape(.01,.01,s,.008)]);
  edge(g,piano,x,y,[shape(.01,.01,s,.008),shape(.014,.012,s*.92,.004),shape(.018,.016,s*.84,-.008)]);
  box(g,veil,w-.005,h-.005,.003,x,y,z-.009);
  const count=wide?3:7;
  for(let j=0;j<count;j++){
   const yy=y+(h-.017)*((j+.5)/count-.5);
   box(g,knob,w-.013,.0017,.016,x,yy,z+.002).rotation.x=-.15;
   box(g,graphite,w-.017,.00085,.001,x,yy+.0012,z+.0102);
  }
  const nv=wide?6:3;
  for(let j=1;j<=nv;j++)box(g,panel,.0018,h-.014,.008,x+(w-.016)*(j/(nv+1)-.5),y,z-.002);
  const slide=wide?.042:.032;
  tile(g,shadow,slide,.0105,.012,.003,x,y,z+.011);
  tile(g,metal,slide*.73,.0043,.004,.0013,x,y+.001,z+.0174);
  tile(g,bright,slide*.63,.0013,.002,.0005,x,y+.002,z+.0197);
 }
 function screen(g,w,h,tw,th,x,y,z){
  tile(g,panel,w+.038,h+.032,.028,.008,x,y,z-.014);
  tile(g,dark,w+.032,h+.026,.009,.004,x,y,z-.001);
  const tex=canvasMap(mobile?Math.round(tw*2/3):tw,mobile?Math.round(th*2/3):th,()=>{});
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=mobile?1:4;
  const lcd=mesh(g,new T.MeshBasicMaterial({map:tex}),new T.PlaneGeometry(w,h),x,y,z+.004);
  lcd.castShadow=false;gaugeGlass(lcd,{car:true});
  return tex;
 }
 // Top of the fascia wraps around the left seat, passenger side falls
 // away into the glove compartment. Four separate seam runs avoid a flat slab.
 const profile=[[-1.099,2.272,-2.613],[-1.08,2.298,-2.60],[-.88,2.321,-2.64],[-.795,2.344,-2.646],[-.735,2.354,-2.646],[-.42,2.354,-2.646],[-.365,2.344,-2.636],[-.30,2.339,-2.61],[-.196,2.33,-2.584],[.096,2.323,-2.425],[.146,2.315,-2.41],[.179,2.307,-2.428],[.245,2.273,-2.57],[.287,2.26,-2.616],[.544,2.24,-2.64],[.892,2.229,-2.65],[1.09,2.227,-2.6],[1.105,2.213,-2.586]];
 const cross=[[0,-.153,-.44],[0,-.053,-.14],[0,-.016,-.058],[0,-.004,-.027],[0,0,-.003],[0,-.002,.009],[0,-.006,.014],[0,-.017,.017],[0,-.024,.016],[0,-.041,-.018],[0,-.43,-.11]];
 surface(fixed,pad,profile.length-1,cross.length-1,(u,v,i,j)=>{
  const [x,y,z]=profile[i],[,dy,dz]=cross[j];return [x,y+dy,z+dz];
 });
 for(let j=0;j<3;j++)cable(fixed,[hide,knob,panel][j],[.005,.0016,.006][j],
   profile.map(([x,y,z])=>[x,y-[.026,.029,.037][j],z+[.017,.02,.009][j]]));
 tile(fixed,pad,2.076,.245,.346,.036,0,2.047,-2.934,2);
 // The top of the bulkhead hides the inner edge of the painted cowl.
 surface(fixed,pad,48,5,(u,t)=>{
  const x=(u-.5)*2.155;return [x,2.15+.052*t,-2.819-(.37-.072*x*x)*t];
 });
 tile(fixed,panel,.206,.226,.269,.025,-.993,2.117,-2.762,2);
 tile(fixed,hide,.17,.174,.053,.02,-1.011,2.116,-2.617,2);
 tile(fixed,panel,.142,.146,.042,.018,-1.009,2.114,-2.605,2);
 for(let i=-3;i<=3;i++)box(fixed,dark,.108,.004,.007,-1.008,2.149+i*.008,-2.584);
 line(fixed,dark,.039,[-1.01,2.083,-2.598],[-1.01,2.083,-2.575]);
 line(fixed,satin,.033,[-1.01,2.083,-2.575],[-1.01,2.083,-2.571]);
 line(fixed,hide,.03,[-1.01,2.083,-2.571],[-1.01,2.083,-2.556]);
 box(fixed,bright,.003,.013,.003,-1.01,2.099,-2.555);
 tile(fixed,panel,2.24,.246,.243,.035,0,1.952,-2.802,2);
 // Short central cover for the windscreen sensor at the base of the glass.
 tile(fixed,pad,.113,.075,.093,.02,-.041,2.244,-3.075,2);
 tile(fixed,panel,.091,.071,.101,.015,-.041,2.237,-3.068,2);
 for(const s of [-1,1]){
  // Sloped demister slots and shallow dash speakers.
  tile(fixed,panel,.731,.019,.068,.008,.526*s,2.201,-3.036).rotation.x=.07;
  for(let i=0;i<4;i++)tile(fixed,dark,.693,.005,.007,.002,.526*s,2.21-.001*i,-3.058+i*.014).rotation.x=.07;
  tile(fixed,hide,.152,.02,.139,.008,s*.975,2.204,-2.95);
  for(let i=-5;i<=5;i++)box(fixed,pad,.123,.004,.003,.975*s,2.214,-2.952+.009*i);
 }
 // Dimming and gear status on the 12.3" cluster (2.55:1).
 const dash=group(cabin,-.59,2.248,-2.613);
 dash.rotation.x=-.425;
 // Rolled hood above the instrument glass. The front edge starts high
 // near the screen centre and fades into the shoulders at each end.
 tile(dash,pad,.412,.189,.113,.022,0,-.006,-.057,2);
 edge(dash,knob,0,0,[
  [.428,.193,.032,-.027,0,.062,.002],[.422,.192,.03,-.008,0,.06,.002],
  [.404,.178,.024,.007,0,.051,.003],[.387,.167,.021,.010,0,.05,.003],
  [.374,.162,.018,.010,0,.037,.002],[.362,.153,.014,.006,0,.027,.001]]);
 edge(dash,piano,0,0,[
  [.362,.153,.014,.006,0,.027,.001],[.355,.147,.012,.006,0,.015],
  [.345,.144,.012,.011,0,.013],[.33,.14,.009,.013,.0004,.011]]);
 edge(dash,graphite,0,0,[[.355,.149,.011,.0065,0,.014],[.351,.145,.011,.0089,0,.013],
  [.349,.144,.011,.008,.0002,.012]]);
 for(const side of [-1,1]){
  tile(dash,blackGlass,.012,.119,.002,.0008,side*.168,.0005,.011);
  tile(dash,graphite,.0021,.005,.002,.0008,side*.008,.083,.011);
 }
 tile(dash,blackGlass,.014,.005,.003,.001,0,.083,.011);
 const brow=[[-.009,-.042],[-.0008,-.017],[.002,.007],[.003,.028],[.001,.035],[-.002,.037],[-.006,.036],[-.009,.03],[-.012,.011]];
 surface(dash,hide,56,brow.length-1,(u,v,i,j)=>{
  const [y,z]=brow[j],a=abs(u*2-1);
  const lip=.102+.002*Math.exp(-((a-.72)**2)*85)-.014*a**6;
  return [(u-.5)*.43,lip+y,z-.024*a**5];
 });
 const cluster=screen(dash,.291,.114,1536,603,0,0,.013);
 tile(dash,knob,.099,.172,.118,.016,-.262,-.001,-.061,2);
 vent(dash,.079,.125,-.264,-.002,.007);
 // Narrow rocker banks sit below the air vents, hinged near the
 // middle. Blank covers alternate with utility and trailer controls.
 for(const s of [-1,1]){
  const x=s*.222,bank=.205;
  tile(dash,panel,bank,.153,.093,.014,x,-.161,-.047,2);
  tile(dash,shadow,bank-.012,.119,.015,.006,x,-.160,.002);
  for(let r=0;r<2;r++)for(let k=0;k<6;k++){
   const xx=x+(k-2.5)*.031,yy=-.131-r*.058;
   const key=(s>0?[18,25,19,16,22,23,20,18,17,-1,19,-1]:[17,18,19,20,21,-1,16,20,30,-1,14,15])[k+6*r];
   tile(dash,veil,.03,.056,.009,.003,xx,yy,.009);
   tile(dash,s===1&&k===3&&!r?red:knob,.0283,.053,.014,.004,xx,yy,.014);
   if(key<0)continue;
   mark(dash,key,.03,.029,xx,yy+.003,.0216);
   if(k===3&&s===1&&!r){
    tile(dash,satin,.019,.012,.004,.001,xx,yy-.013,.023);
    for(let j=0;j<4;j++)box(dash,bright,.016,.001,.001,xx,yy-.017+.0025*j,.0252);
   }else if((r+k)%3!==0){
    tile(dash,dark,.014,.003,.0018,.0007,xx,yy-.017,.0215);
    box(dash,s===-1&&k===0?red:graphite,.011,.0009,.0012,xx,yy-.017,.0225);
   }
  }
 }
 // Upper and lower shrouds of the telescoping column. Leave an aperture
 // around the bellows, like the contrasting stone-coloured lower fascia.
 tile(fixed,panel,.774,.227,.237,.029,-.599,1.98,-2.721,2);
 tile(fixed,stone,.726,.139,.209,.023,-.598,1.96,-2.57,2);
 tile(fixed,stone,.347,.136,.171,.026,-.59,1.998,-2.531,2);
 tile(fixed,pad,.313,.119,.071,.018,-.59,2.019,-2.466);
 tile(fixed,dark,.299,.104,.076,.018,-.59,2.023,-2.461);
 for(let j=0;j<5;j++)tile(fixed,panel,.276-j*.009,.008,.024,.003,-.59,1.991+j*.015,-2.427);
 const brake=group(cabin,-.312,2.236,-2.602);
 brake.rotation.set(-.362,-.189,0,'YXZ');
 tile(brake,knob,.161,.195,.123,.015,0,0,-.064,2);
 tile(brake,shadow,.066,.029,.011,.005,-.034,.052,.001);
 tile(brake,red,.061,.024,.014,.007,-.034,.052,.006,2);
 mark(brake,2,.025,.023,-.034,.052,.0138);
 for(let j=0;j<4;j++){
  const x=-.048+.027*(j%2),y=.014-(j>>1)*.047;
  tile(brake,shadow,.027,.045,.016,.003,x,y,.0002);
  tile(brake,panel,.024,.042,.011,.003,x,y,.007);
  if(j<=1)mark(brake,j?26:8,.021,.024,x,y,.0132);
 }
 // Parking rocker in a sculpted well with a polished lifting edge.
 edge(brake,mould,.034,.004,[[.086,.154,.018,-.012],[.081,.148,.017,.003],[.076,.14,.014,.005],[.072,.137,.013,.002]]);
 tile(brake,veil,.071,.139,.013,.006,.034,.004,.0008);
 tile(brake,hide,.059,.081,.027,.008,.034,.014,.013,2);
 tile(brake,panel,.058,.027,.022,.007,.034,.043,.022,2);
 tile(brake,bright,.052,.004,.004,.0017,.034,.032,.034);
 mark(brake,0,.032,.031,.034,.012,.0276);
 tile(brake,knob,.059,.023,.011,.004,.034,-.043,.011);
 mark(brake,1,.027,.024,.034,-.043,.0174);
 // 12.9" centre touchscreen. Its shadow gap, glass and silver lip sit
 // above a machined shelf which turns up into the parking-brake surround.
 const stack=group(cabin,-.034,2.181,-2.467);
 stack.rotation.set(-.361,-.49,0,'YXZ');
 tile(stack,knob,.398,.335,.132,.026,0,-.042,-.086,2);
 tile(stack,mould,.39,.251,.116,.019,0,-.014,-.078,2);
 edge(stack,knob,0,.004,[
  [.389,.245,.023,-.024,0,.018],[.383,.23,.019,-.009,0,.012],
  [.362,.218,.016,-.005,0,.008],[.33,.206,.011,-.003]]);
 edge(stack,piano,0,.004,[
  [.331,.208,.009,-.009],[.326,.204,.008,.0035],[.322,.201,.006,.008],
  [.318,.198,.005,.013],[.305,.19,.004,.0135]]);
 edge(stack,graphite,0,.004,[
  [.325,.204,.006,.006],[.321,.2,.005,.012],[.319,.198,.005,.013]]);
 const centre=screen(stack,.281,.169,1440,864,0,.004,.011);
 const turn=[[-.322,-.091,-.025],[-.248,-.091,-.015],[-.225,-.094,-.013],[-.202,-.108,-.011],
   [-.18,-.125,-.007],[-.166,-.132,-.006],[-.15,-.135,-.006],[-.127,-.136,-.006],[.133,-.136,-.006],
   [.161,-.134,-.007],[.175,-.128,-.011],[.186,-.118,-.017],[.195,-.1,-.032],[.2,-.074,-.056],[.202,-.048,-.078]];
 const curve=new T.CatmullRomCurve3(turn.map(v=>new T.Vector3(...v)));
 const riser=(m,rows)=>surface(stack,m,59,rows.length-1,(u,v,i,j)=>{
  const p=curve.getPoint(u),[y,z]=rows[j];return [p.x,p.y+y,p.z+z];
 });
 riser(shadow,[[.018,-.043],[-.013,-.041],[-.023,-.029],[-.019,-.006],[-.008,-.001]]);
 riser(metal,[[.045,-.018],[.033,.0005],[.022,.005],[.012,.009],[.003,.009],[.0006,.008],[-.004,.005],[-.005,-.005],[-.008,-.021]]);
 riser(bright,[[.004,.0091],[.003,.0099],[.0018,.0091]]);
 tile(stack,dark,.286,.028,.006,.003,0,-.112,.006);
 // Radio, temperature, demist, seat, lighting and audio shortcuts.
 for(let i=0;i<9;i++){
  const w=i===1||i===7?.047:.026;
  const x=[-.127,-.089,-.051,-.023,.005,.033,.061,.099,.137][i]-.005;
  tile(stack,panel,w,.023,.008,.0024,x,-.112,.010);
  mark(stack,i+3,w*(i===1||i===7?1.28:1.04),.024,x,-.111,.0145);
  if(i===5||i===6||i===7||i===8)box(stack,i===6?bright:graphite,.004,.0012,.0018,x-w*.41,-.121,.0142);
 }
 tile(stack,panel,.366,.078,.064,.018,0,-.169,-.057,2);
 tile(stack,hide,.318,.061,.031,.013,0,-.168,-.032);
 vent(stack,.214,.048,-.035,-.169,-.014);
 tile(stack,dark,.007,.036,.004,.001,-.151,-.169,-.012);
 tile(stack,graphite,.005,.017,.008,.002,-.151,-.173,-.009);
 for(let i=0;i<5;i++)box(stack,satin,.005,.0006,.001,-.151,-.179+.003*i,-.0046);
 tile(stack,knob,.071,.032,.009,.004,.112,-.167,-.015);
 for(let j=0;j<6;j++)box(stack,graphite,.002,.01,.001,.093+.005*j,-.167,-.010);
 line(stack,veil,.004,[.138,-.167,-.012],[.138,-.167,-.009]);
 // Glovebox and tablet recess. The vents on the passenger fascia are
 // separated by a shallow winged satin panel, independent of the work tray.
 tile(fixed,hide,.944,.238,.158,.033,.717,2.113,-2.681,2);
 tile(fixed,panel,.927,.222,.154,.022,.719,1.863,-2.716);
 tile(fixed,knob,.833,.097,.034,.014,.703,2.138,-2.607,2);
 tile(fixed,pad,.592,.089,.028,.011,.704,2.139,-2.6);
 tile(fixed,satin,.849,.008,.011,.004,.715,2.03,-2.596);
 tile(fixed,pad,.791,.027,.351,.012,.675,1.981,-2.544);
 tile(fixed,shadow,.75,.014,.307,.006,.674,1.994,-2.548);
 tile(fixed,stone,.841,.18,.305,.021,.711,1.877,-2.535,2);
 tile(fixed,hide,.831,.038,.314,.011,.711,1.963,-2.535);
 tile(fixed,knob,.749,.018,.012,.005,.673,1.995,-2.389);
 tile(fixed,satin,.715,.0025,.003,.001,.673,1.997,-2.381);
 vent(fixed,.115,.081,.346,2.138,-2.584);vent(fixed,.115,.081,1.06,2.138,-2.585);
 tile(fixed,dark,.178,.027,.016,.008,.704,1.94,-2.376);
 tile(fixed,satin,.144,.01,.012,.004,.704,1.944,-2.365);
 // Fine interlocking tread follows the plane of the moulded phone mat.
 const weave=grain(mat(0x414243,.04,.69));
 weave.color.multiplyScalar(.87);
 tile(fixed,weave,.527,.005,.286,.002,.565,2.001,-2.545);
 for(let j=0;j<58;j++)box(fixed,pad,.0031,.0016,.268,.32+j*.0086,2.004,-2.546);
 function outlet(g,x,y,z){
  line(g,dark,.021,[x,y,z-.016],[x,y,z+.003]);
  line(g,knob,.0178,[x,y,z+.003],[x,y,z+.006]);
  mark(g,12,.039,.04,x,y,z+.0067);
  tile(g,pad,.022,.007,.008,.002,x,y-.015,z+.006);
 }
 tile(fixed,rubber,.42,.056,.046,.008,.497,2.031,-2.62);
 outlet(fixed,.351,2.032,-2.594);
 for(let j=0;j<2;j++){
  tile(fixed,pad,.042,.031,.008,.003,.411+.047*j,2.033,-2.593);
  mark(fixed,31,.032,.023,.411+.047*j,2.039,-2.587);
  tile(fixed,veil,.016,.005,.004,.002,.411+.047*j,2.026,-2.588);
 }
 // Cut a recess for each cup rather than laying a chrome ring over the box.
 // Rounded deck and throat share the same perimeter with a shallow draft.
 function cup(x,y,z,r){
  const rows=[[1.18,.001],[1.084,.003],[1,.002],[.949,-.002],[.927,-.012],[.91,-.057],[.836,-.067]];
  const round=(material,layers)=>surface(fixed,material,40,layers.length-1,(u,v,k,j)=>{
   const [scale,h]=layers[j],a=u*PI*2;
   return [x+r*scale*sin(a),y+h,z+r*scale*cos(a)];
  });
  round(knob,rows.slice(0,4));round(veil,rows.slice(3));
  round(graphite,[[1.08,.003],[1.04,.0035],[1.018,.0025]]);
  mesh(fixed,rubber,new T.CylinderGeometry(.84*r,.82*r,.005,32),x,y-.0675,z);
  for(let j=0;j<3;j++){
   const a=PI*2*j/3;
   tile(fixed,panel,.018,.032,.012,.004,x+.87*r*sin(a),y-.025,z+.87*r*cos(a)).rotation.y=a;
  }
  const ring=mesh(fixed,shadow,new T.TorusGeometry(.71*r,.0014,4,28),x,y-.064,z);
  ring.rotation.x=PI/2;
 }
 // Join the cup opening to the outside of the deck and close the vertical skirt.
 function insert(x,y,z,r,dx,dz){
  // The round throat keeps its regular pitch. Snap the outer four corners
  // to the rectangle so neighbouring inserts share a closed seam.
  function deck(u,v,i,h){
   const a=u*PI*2,s=sin(a),c=cos(a),k=1/max(abs(s)/dx,abs(c)/dz);
   const corner=(i%10)===5;
   const endX=corner?Math.sign(s)*dx:k*s,endZ=corner?Math.sign(c)*dz:k*c;
   const start=r*1.165*(1-v);
   return [x+start*s+endX*v,y+.0005-h,z+start*c+endZ*v];
  }
  surface(fixed,rubber,40,2,(u,v,i)=>deck(u,v,i,0));
  surface(fixed,shadow,40,1,(u,v,i)=>deck(u,1,i,v*.068));
  cup(x,y,z,r);
 }
 tile(fixed,stone,.49,.247,.377,.042,.012,1.772,-2.541,2);
 tile(fixed,panel,.47,.099,.379,.021,.014,1.857,-2.548,2);
 tile(fixed,veil,.456,.021,.207,.009,.01,1.914,-2.46);
 tile(fixed,veil,.218,.026,.13,.011,.096,1.911,-2.326);
 tile(fixed,shadow,.468,.081,.109,.016,.01,1.972,-2.555);
 outlet(fixed,-.056,1.981,-2.491);
 const guard=[[-.248,1.999,-2.521],[-.239,1.986,-2.402],[-.211,1.981,-2.342],
   [-.173,1.981,-2.313],[-.087,1.981,-2.279],[.024,1.981,-2.25],
   [.161,1.981,-2.206],[.203,1.987,-2.203],[.237,1.997,-2.232],[.25,2.001,-2.352],[.251,2.002,-2.544]];
 const rimPath=new T.CatmullRomCurve3(guard.map(p=>new T.Vector3(...p)));
 const wall=(m,rows)=>surface(fixed,m,46,rows.length-1,(u,v,i,j)=>{
  const p=rimPath.getPoint(u),a=rimPath.getTangent(u),[k,h]=rows[j];
  return [p.x-a.z*k,p.y+h,p.z+a.x*k];
 });
 wall(stone,[[-.009,-.24],[.004,-.123],[.004,-.06],[-.002,-.03]]);
 wall(hide,[[.004,-.057],[.007,-.038],[.006,-.009],[.004,-.002],[.001,.001],[-.008,.002],[-.013,-.002],[-.016,-.008],[-.016,-.09]]);
 wall(knob,[[.002,.0005],[0,.0021],[-.006,.0025],[-.009,.001]]);
 surface(fixed,veil,46,1,(u,v)=>{
  const p=rimPath.getPoint(u);
  return [p.x,1.919,-2.52+(p.z+2.52)*v];
 });
 tile(fixed,veil,.166,.023,.121,.009,-.106,1.926,-2.403);
 for(let i=0;i<10;i++)box(fixed,rubber,.003,.0024,.104,-.18+.015*i,1.939,-2.403);
 tile(fixed,hide,.237,.063,.11,.013,.099,1.951,-2.441);
 tile(fixed,dark,.163,.004,.065,.002,.107,1.982,-2.44);
 for(const x of [.041,.15])insert(x,1.978,-2.326,.045,.0545,.065);
 // Taper the outer edge of the twin-cup deck into the sweeping fascia.
 surface(fixed,rubber,32,3,(u,v,i,j)=>{
  const x=-.0135+.218*u;
  const lip=-2.258+.05*u-.012*Math.pow(u,7);
  return [x,[1.9785,1.9785,1.975,1.918][j],[-2.261,lip-.006,lip-.001,lip][j]];
 });
 tile(fixed,hide,.025,.06,.162,.006,.216,1.947,-2.316);
 tile(fixed,shadow,.031,.057,.13,.006,-.012,1.946,-2.327);
 // Grip flange between the bin and auxiliary worktable.
 tile(fixed,knob,.031,.112,.302,.013,.262,1.949,-2.386);
 tile(fixed,hide,.037,.071,.23,.016,-.019,1.944,-2.401);
 // Airbag wheel. Wheel and rocker switches turn about the tilted column.
 const column=group(cabin,-.59,2.244,-2.374);
 column.rotation.x=-.792;
 const wheel=group(column);
 line(column,panel,.062,[0,0,-.018],[0,0,-.452]);
 for(let i=0;i<7;i++)line(column,hide,.071,[0,0,-.14-i*.023],[0,0,-.153-i*.023]);
 for(const s of [-1,1]){
  line(column,dark,.009,[s*.019,-.017,-.096],[s*.148,.024,-.076]);
  tile(column,panel,.073,.026,.032,.009,s*.166,.026,-.072).rotation.z=.143*s;
  for(let j=0;j<4;j++)box(column,dark,.003,.026,.029,s*(.174+j*.004),.026,-.071);
 }
 const controls770=tractorWheel(wheel,M,H);
 // Suspended seats, floor and black V8 pleated hides, console arm rests.
 tile(fixed,hide,2.32,.074,1.954,.027,0,1.562,-2.015);
 for(const s of [-1,1]){
  const x=s*.59;
  tile(fixed,dark,.612,.02,.759,.01,x,1.607,-2.497);
  for(let i=0;i<15;i++)box(fixed,panel,.415,.003,.007,x,1.619,-2.79+i*.021);
  tile(fixed,panel,.478,.149,.43,.033,x,1.685,-1.948);
  for(let i=0;i<5;i++)tile(fixed,hide,.439,.024,.382,.012,x,1.764+i*.027,-1.937);
  tile(fixed,pad,.528,.15,.504,.063,x,1.94,-1.943,2);
  tile(fixed,hide,.548,.712,.163,.067,x,2.278,-1.662,2).rotation.x=.112;
  tile(fixed,pad,.391,.265,.139,.06,x,2.705,-1.616,2);
  tile(fixed,hide,.352,.211,.097,.047,x,2.708,-1.673,2);
  for(let k=-2;k<=2;k++){
   tile(fixed,hide,.074,.61,.103,.036,x+.073*k,2.291,-1.739,2).rotation.x=.11;
   tile(fixed,hide,.075,.071,.43,.031,x+.073*k,2.011,-1.972,2);
  }
  for(const a of [-1,1]){
   const b=x+a*.219;
   tile(fixed,hide,.109,.143,.49,.052,b,1.998,-1.953,2);
   tile(fixed,hide,.122,.59,.225,.05,b,2.284,-1.693,2).rotation.x=.105;
   line(fixed,red,.0027,[x+a*.188,2.055,-1.83],[x+a*.188,2.54,-1.779]);
   line(fixed,red,.0026,[x+a*.191,2.064,-2.141],[x+a*.191,2.064,-1.824]);
   tile(fixed,hide,.084,.079,.4,.032,x+a*.289,2.178,-1.919,2);
  }
  box(fixed,dark,.048,.605,.018,x+s*.215,2.357,-1.852).rotation.z=.16*s;
  tile(fixed,panel,.094,.449,1.483,.031,s*1.168,1.836,-2.133);
  tile(fixed,hide,.117,.102,1.377,.026,s*1.157,2.018,-2.164);
  tile(fixed,fibre,.102,.211,.929,.023,s*1.154,1.77,-2.017);
  tile(fixed,hide,.147,.095,.77,.035,s*1.113,1.916,-2.016);
  tile(fixed,panel,.169,.129,.708,.024,s*1.041,1.944,-2.229);
  tile(fixed,satin,.14,.01,.421,.005,s*1.038,2.008,-2.319);
  tile(fixed,dark,.135,.021,.414,.009,s*1.038,2.009,-2.319);
  tile(fixed,hide,.158,.064,.217,.021,s*1.039,1.994,-1.989);
  tile(fixed,satin,.054,.033,.184,.012,s*.992,2.018,-1.986);
  for(let i=0;i<4;i++){
   const x=s*(1.007+.057*(i%2)),z=-2.298+.075*(i>>1);
   tile(fixed,pad,.048,.018,.061,.006,x,2.022,z);
   tile(fixed,satin,.033,.004,.004,.002,x,2.031,z+.018);
   label(fixed,[11,11,16,18][i],.024,.015,x,2.032,z-.005).rotation.x=-PI/2;
  }
  mesh(fixed,satin,new T.CylinderGeometry(.041,.042,.013,24),s*1.039,2.023,-2.434);
  mesh(fixed,hide,new T.CylinderGeometry(.038,.039,.026,24),s*1.039,2.035,-2.434);
  for(let i=0;i<4;i++){
   const a=i*PI/2;
   box(fixed,bright,.004,.002,.01,s*1.039+sin(a)*.024,2.048,-2.434+cos(a)*.024).rotation.y=a;
  }
  cable(fixed,satin,.004,[[s*.969,1.979,-2.546],[s*.962,1.989,-2.486],[s*.962,1.989,-2.143],[s*.97,1.998,-2.105]],true);
  // Upholstered return on the A pillar, with a grab handle on the inside.
  surface(fixed,fibre,13,9,(u,t)=>{
   const y=2.057+t*1.186;
   return [s*(1.052+(.13-.03*t)*sin(u*PI/2)),y,-3.079+.202*t+.22*(1-cos(u*PI/2))];
  });
  line(fixed,panel,.018,[s*1.057,2.095,-3.062],[s*1.057,3.224,-2.867]);
  line(fixed,panel,.018,[s*1.18,2.058,-2.86],[s*1.145,3.237,-2.656]);
  cable(fixed,pad,.018,[[s*1.108,2.019,-2.79],[s*1.088,2.175,-2.777],[s*1.075,2.559,-2.735],[s*1.086,2.609,-2.738],[s*1.153,2.63,-2.817]],true);
  tile(fixed,panel,.07,.073,.052,.015,s*1.147,2.627,-2.808);
  tile(fixed,pad,.99,.19,.286,.041,s*.516,3.387,-2.731,2);
  tile(fixed,fibre,.973,.129,.077,.029,s*.541,3.386,-2.59);
  tile(fixed,satin,.098,.016,.011,.004,s*.542,3.379,-2.549);
  tile(fixed,fibre,.763,.127,.043,.018,s*.538,3.255,-2.839).rotation.x=-.18;
 }
 for(const [x,w] of [[-.626,.086],[-.461,.062]]){
  tile(fixed,dark,w,.127,.036,.012,x,1.684,-2.572).rotation.x=-.55;
  for(let i=-3;i<=3;i++)box(fixed,pad,w*.88,.004,.007,x,1.694+.013*i,-2.555-.008*i);
 }
 tile(fixed,fibre,2.159,.057,1.677,.025,0,3.609,-1.946);
 tile(fixed,pad,.78,.042,.53,.018,0,3.574,-1.945);
 tile(fixed,fibre,.711,.039,.46,.018,0,3.555,-1.945);
 tile(fixed,pad,2.266,1.952,.066,.024,0,2.569,-1.091);
 tile(fixed,dark,2.184,.261,.585,.033,0,1.794,-1.378);
 tile(fixed,fibre,2.139,.131,.543,.047,0,1.977,-1.371,2);
 tile(fixed,plush,.368,.094,.401,.045,.831,2.065,-1.36,2);
 for(const s of [-1,1])for(let j=0;j<7;j++){
  line(fixed,pad,.027,[s*1.14,2.056,-1.139-j*.04],[s*1.116,3.421,-1.15-j*.04]);
 }
 // Body-side return, fluted door pocket liner and satin window rocker surrounds.
 for(const s of [-1,1]){
  tile(fixed,knob,.163,.053,.406,.021,s*1.058,2.001,-2.316,2);
  tile(fixed,hide,.145,.019,.411,.009,s*1.04,2.013,-2.315);
  line(fixed,satin,.041,[s*1.038,2.028,-2.434],[s*1.038,2.031,-2.434]);
  for(let j=0;j<26;j++){
   const a=PI*2*j/26;
   box(fixed,knob,.0024,.011,.0025,s*1.039+.038*sin(a),2.04,-2.434+.038*cos(a)).rotation.y=a;
  }
  for(let j=0;j<2;j++){
   const x=s*(1.007+.057*j);
   tile(fixed,shadow,.044,.009,.042,.004,x,2.031,-2.36);
   mark(fixed,j?15:14,.038,.036,x,2.036,-2.36,-PI/2);
   for(let k=0;k<2;k++){
    const z=-2.298+.075*k;
    tile(fixed,pad,.048,.012,.06,.004,x,2.031,z);
    tile(fixed,metal,.033,.004,.007,.001,x,2.037,z+.018);
    mark(fixed,13,.033,.032,x,2.0375,z-.007,-PI/2);
   }
  }
  cable(fixed,pad,.009,[[s*.956,1.962,-2.555],[s*.949,1.978,-2.461],[s*.955,1.977,-2.159],[s*.976,1.988,-2.078]],true);
  for(let j=0;j<28;j++)line(fixed,fibre,.00077,[s*.962,1.996,-2.452+.010*j],[s*.962,1.996,-2.445+.010*j]);
  tile(fixed,pad,.046,.233,.214,.018,s*1.134,2.087,-2.692,2);
  tile(fixed,shadow,.035,.104,.176,.012,s*1.109,2.064,-2.658);
  tile(fixed,metal,.032,.024,.145,.009,s*1.095,2.08,-2.66).rotation.x=-.104;
 }
 // Merge only static groups; displays retain their cover, dynamic texture & mount.
 for(const g of [fixed,wheel,column,dash,stack,brake]){
  const dynamic=g.children.filter(a=>a.isMesh&&a.material.map&&a.material!==ink&&a.material!==iconInk);
  for(const face of dynamic)g.remove(face);
  pack(g);
  for(const face of dynamic)g.add(face);
  for(const m of g.children)if(m.material===ink||m.material===iconInk)m.castShadow=false;
 }
 const updateLCD=displays(cluster,centre),fill=windowLight(body,cabin,wheel);
 const litDay=new T.Color(0xe3e7ea),litNight=new T.Color(0xe5be9c);
 function update(state){
    wheel.rotation.z=-(state.steer||0)*10.3;
    fill(state.env);
    const dim=max(state.env?.night||0,state.env?.sunCover||0,state.env?.bore||0);
    iconInk.color.copy(litDay).lerp(litNight,dim);
    ink.color.copy(iconInk.color).multiplyScalar(.81);
    controls770.update(state.env);
    updateLCD(state);
 }
 update({view:1});
 return {update,eye:[-.59,2.75,-1.86],eyePitch:-.334};
}
