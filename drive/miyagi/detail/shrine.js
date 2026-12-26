import * as T from '../../vendor/three.module.min.js';
import {seeded} from './batch.js';
const {sin,cos,PI,abs,max}=Math;
const red=0xdd3b24,bright=0xf35525,cap=0x264037,wood=0x764732,gold=0xe4c990,stone=0xb5b4a9;
// The approach on the north of the shrine is a gravel forecourt. The
// public road remains on its east side. No running surface is collidable.
export function shrine(group,g,d){
 const {begin,choose,put,bar,sign,at,texture}=d;
 const y=g.route.at(-1)[1]+.055, rnd=seeded(305);
 const gravel=texture(384,384,c=>{
  c.fillStyle='#ada595';c.fillRect(0,0,384,384);
  for(let i=0;i<32000;i++){
   c.fillStyle=rnd()<.5?'rgba(64,61,51,.36)':'rgba(226,220,210,.44)';
   c.fillRect(rnd()*384,rnd()*384,1+rnd()*3,.5+rnd()*2.5);
  }
 });
 const loop=[[-448,5860],[-414,5850],[-396,5846],[-395,5881],[-395,5892],[-391,5911],[-408,5938],[-434,5941],[-449,5926],[-458,5897]];
 const points=loop.map(([x,z])=>new T.Vector2(x,z));
 const ground=new T.BufferGeometry();
 ground.setAttribute('position',new T.Float32BufferAttribute(loop.flatMap(([x,z])=>[x,y,z]),3));
 ground.setAttribute('uv',new T.Float32BufferAttribute(loop.flatMap(([x,z])=>[x/4.9,z/4.9]),2));
 ground.setIndex(T.ShapeUtils.triangulateShape(points,[]).flat());ground.computeVertexNormals();
 // Darken the wheel tracks and eaves at ground level. The parking lot
 // remains unmarked gravel, with scattered concrete wheel stops.
 const stoneBed=new T.MeshStandardMaterial({map:gravel,roughness:1,side:T.DoubleSide});
 stoneBed.customProgramCacheKey=()=>'miyagi-gravel-approach';
 stoneBed.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 p=vMapUv*4.9-vec2(-422.,5898.);
   vec2 face=mat2(.92106,-.38942,.38942,.92106)*p;
   vec2 gate=abs(face)-vec2(2.4,0.);
   float shadow=.32*exp(-.21*dot(gate,gate));
   float shop=length(max(vec2(0.),abs(face+vec2(11.77,2.91))-vec2(3.2,4.5)));
   float office=length(max(vec2(0.),abs(face+vec2(9.5,-16.34))-vec2(5.,12.5)));
   float arc=abs(abs(face.x+face.y*.117-1.9)-1.25);
   float wheels=.115*(1.-smoothstep(.14,.7,arc))*(1.-smoothstep(-13.,-4.,face.y));
   vec3 grit=texture2D(map,vMapUv*.167).rgb;
   diffuseColor.rgb*=clamp(1.02-shadow-.45*exp(-.82*min(office,shop))-wheels+.42*(grit-.45),.36,1.26);`);
 };
 const m=new T.Mesh(ground,stoneBed);
 m.name='釣石神社 · 參拜者停車場';m.receiveShadow=true;group.add(m);
 begin(-422,y,5898,.4);
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const z=-16.7-i*2.94,x=side<0?-9.25:11.62;
   for(const k of [-1,1])put(0x98948b,x,.081,z+k*.794,.236,.162,.67);
  }
 }
 // The arrival view is from the north, just past the turn. Keep these
 // signs on the west side of that turn, clear of the final spawn.
 begin(-425.45,y,5868,.37);
 for(let k of [-1,1])put(0x807668,k*1.42,1.07,0,.134,2.14,.134);
 put(0x725846,0,1.57,0,3.21,1.29,.13);
 sign('釣石神社　参拝者駐車場',0,1.58,-.081,3.10,1.11,'#392c24','#f5eed3',false,PI);
 put(0x5b5148,0,2.27,0,3.43,.127,.48,'roof');
 for(let i=0;i<5;i++){
  const z=5867+i*4.38,x=-401.1-.5*i;
  begin(x,y,z,.65);
  put(0x686962,0,.113,0,.43,.22,.45);
  put(0xcfcebd,0,1.97,0,.057,3.79,.055,'tube');
  put(0xccc5a8,.412,3.76,0,.9,.035,.04);
  sign('釣石神社',.425,2.42,0,.772,2.61,'#a42122','#fff4da',true,PI);
 }
 // Local +Z points from the torii towards the stones. The red gate has
 // four buttress posts, a laminated upward sweep, and a five-tassel rope.
 begin(-422,y,5898,.40);
 for(let i=0;i<13;i++)put(i%3===1?0xd9cdb9:0xd7ccb5,0,.025,4.4+i*1.75,3.4,.058,1.735);
 for(const k of [-1,1]){
  const x=2.36*k;
  put(stone,x,.075,0,.74,.15,2.73);
  bar(red,[x,0,0],[x*.937,6.38,0],.459,'tube');
  for(const z of [-1.02,1.02]){
   put(red,x,1.19,z,.262,2.38,.262,'tube');
   put(cap,x,2.395,z,.29,.041,.29,'tube');
  }
  put(red,x,1.64,0,.22,.24,2.35);
  put(bright,x*.936,6.10,0,.56,.18,.59,'tube');
  for(let i=0;i<11;i++){
   const px=k*(2.67+.169*i);
   put(red,px,.43,.72,.13,.86,.13);
   if(i===10||i===0)put(cap,px,.91,.72,.17,.13,.17);
  }
  for(let j of [.22,.65])put(red,k*3.52,j,.78,1.82,.085,.11);
  // Unpainted lantern housings flanking the torii.
  put(0xc69868,k*3.3,1.71,1.5,.17,3.42,.17);
  put(0xffdfaa,k*3.3,3.11,1.5,.53,.60,.5);
  for(let xx of [-.24,-.08,.08,.24])put(0xb47a47,k*3.3+xx,3.11,1.22,.04,.61,.05);
  for(let a of [2.82,3.01,3.21,3.39])put(0xb47a47,k*3.3,a,1.22,.58,.037,.05);
  for(let a of [-1,1])put(0x8e603b,k*3.3+a*.229,3.54,1.50,.54,.074,.87,'box',0,0);
  put(0xb98350,k*3.3,3.67,1.5,.5,.23,.44);
  put(0xa36a3d,k*3.3,3.88,1.5,.15,.23,.15,'tube');
 }
 put(red,0,4.95,0,6.77,.379,.29);
 put(red,0,5.52,0,.41,.97,.32);
 function sweep(i,dy){return [4.17*i,6.21+dy+.41*i**4,0]}
 for(let i=-12;i<12;i++){
  const u=i/12,v=(i+1)/12;
  bar(red,sweep(u*.89,-.185),sweep(v*.89,-.185),.32,'box',.59);
  bar(bright,sweep(u*.946,.08),sweep(v*.946,.08),.34,'box',.64);
  bar(cap,sweep(u,.31),sweep(v,.31),.14,'box',.81);
 }
 put(0x825942,0,5.55,-.37,.82,1.17,.16);
 sign('釣石神社',0,5.55,-.456,.754,1.094,'#241f25','#e8c981',true,PI);
 function line(x){return [x,3.92+.22*x*x,-.283]}
 for(let j=-16;j<16;j++)bar(0xdabc82,line(2.28*j/16),line(2.28*(j+1)/16),.147-.005*abs(j));
 for(let i=-2;i<=2;i++){
  const [x,v,z]=line(i*.614);
  put(gold,x,v-.254,z,.187,.436,.187,'trunk');
  put(0x94734e,x,v-.11,z,.131,.052,.13,'tube');
 }
 // Shrine office to the right of the gate, and the adjacent yellow food shop.
 function lodge(x,z,w,h,roof,tone,shop){
  begin(x,y,z,-1.16);
  put(stone,0,.14,0,w+.62,.28,h+.86);
  put(tone,0,1.99,0,w,3.7,h,'wall');
  put(tone,0,3.76,0,w,1.65,h,'gable');
  for(const side of [-1,1])put(roof,0,4.56,side*(h*.25+.18),w+1.34,.23,Math.hypot(1.85,h*.5+.64),'roof',side*Math.atan(3.65/(h+.91)));
  put(roof,0,5.5,0,w+1.43,.224,.26);
  for(let i=0;i<w/3.4;i++){
   const a=-w/2+1.35+i*3.22;
   put(0xcfc7b3,a,1.95,h/2+.021,1.83,1.8,.08,'glass');
   put(wood,a-1.33,1.96,h/2+.03,.12,3.7,.13);
  }
  put(0x51392d,0,3.36,h*.5+.55,w+.45,.14,1.44,'roof',.139);
  if(shop)sign('から揚げ　こっこ屋',0,2.93,h*.5+1.31,5.3,.83,'#f6bd33','#602512');
  else sign('社務所',0,2.99,h*.5+1.30,2.4,.6,'#fff0cd','#342a22');
  if(shop){
   sign('こっこ屋',w/2+.035,2.77,0,4.77,1.24,'#cc3618','#fff1be',false,-PI/2);
   put(0x4c463a,w/2+.057,1.27,0,.115,1.43,3.12);
   put(0xc9d3d5,w/2+.13,1.26,0,2.95,1.29,.076,'glass',0,-PI/2);
   put(0xad3516,w/2+.51,2.09,0,.98,.147,3.67);
   for(let k of [-1,1])put(0x6c503f,w/2+.069,1.86,2.79*k,.089,3.64,.126);
  }
 }
 lodge(-437.25,5909.8,25,10,0x505153,0xf5e7cb,false);
 lodge(-431.8,5890.9,8.2,6.3,0x594238,0xf8c341,true);
 begin(-422,y,5898,.40);
 for(let i=0;i<5;i++){
  const x=i===0?6.1:-4.93, z=i===0?-9:4*i+2;
  put(0xc8c5af,x,1.59,z,.054,3.2,.052,'tube');
  put(0xc8c5af,x+.315,3.15,z,.704,.04,.04);
  sign(i===0?'釣石神社':'合格祈願',x+.327,2.00,z,.607,2.22,'#9c2420','#fff0c3',true,PI);
 }
 // The sacred stones on the escarpment. A red-white braided rope traces
 // the bulging surface of the upper rock and the stairs climb on its right.
 begin(-434.3,y,5924.2,.4);
 for(let i=0;i<32;i++){
  const x=rnd()*37-16;
  put(i%3===0?0x747266:0x656653,x,2+rnd()*3,9+rnd()*5,7+rnd()*7,8+rnd()*5,7+rnd()*3,'stone');
 }
 for(let i=0;i<16;i++)put(0x797a6a,-4+rnd()*10,2+rnd()*6,4+rnd()*4,2+rnd()*5,3+rnd()*4,3+rnd()*4,'stone');
 put(0x9d9a8c,1.2,11.27,3.52,6.8,7.4,6.6,'stone',.44);
 put(0x9a958d,2.2,1.53,1,8.9,4.2,6.72,'stone',-.14);
 const robe=t=>[1.2+3.16*sin(t),9.57+1.23*t*t,3.52-3.23*cos(t)];
 for(let i=-19;i<19;i++)bar(i%2?0xf2eee5:0xb22a1b,robe(i/14),robe((i+1)/14),.154);
 for(let i=-2;i<=2;i++){
  const [x,v,z]=robe(i*.47);put(0xe9d7c0,x,v-.34,z,.178,.637,.178,'trunk');
 }
 for(let i=0;i<8;i++){
  const x=i*.9-1.3;put(wood,x,.8,-2.48,.071,1.5,.071);put(gold,x,1.48,-2.48,.906,.063,.061);
  for(let j=0;j<5;j++)put(0xcea273,x+.18*j,1.31-rnd()*.10,-2.54,.14,.22,.031,'box',0,rnd()*.33);
 }
 for(let i=0;i<82;i++)put(i%2?0xb5afa2:0xbcb8af,-4.7,i*.195-.75,1+i*.31,2.67,1.8,.31);
 for(let j=0;j<10;j++){
  put(0x903832,-4.7,j*1.56+.58,1+j*2.48,.067,.94,.067,'tube');
  bar(0x992f22,[-4.7,j*1.56+1.01,1+j*2.48],[-4.7,(j+1)*1.56+1.01,1+(j+1)*2.48],.064);
 }
 // Wooden offering shelter in front of the lower stone.
 for(const x of [1.47,4.71])for(const z of [-2.57,-3.67])put(0xae8159,x,1.4,z,.16,2.81,.15);
 for(const side of [-1,1])put(0x715345,3.09,3.04,-3.12+side*.57,4.13,.16,1.31,'roof',side*.49);
 put(0x633b22,3.09,3.38,-3.12,4.19,.175,.18);
 put(0xc19b70,3.09,.37,-3.11,1.25,.69,.79);
 for(let i=0;i<5;i++)put(0xe1c98d,2.09+i*.5,2.41,-3.81,.16,.48,.16,'trunk');
 // The hilltop shrine replaces the small generic building in the footprint
 // data; it is mostly screened by the cedar grove from the car park.
 begin(-471.76,g.height(-471.76,5931.91),5931.91,-1.45);
 put(0x797264,0,-1.14,0,6.4,3,5.9);
 put(0x714430,0,1.97,0,5.86,3.43,4.92,'wall');
 put(0x79503b,0,3.61,0,5.9,1.69,4.94,'gable');
 for(const side of [-1,1])put(cap,0,4.24,side*1.61,8.02,.33,4.23,'roof',side*.56);
 put(0x36453f,0,5.53,0,8.32,.31,.26);
}
