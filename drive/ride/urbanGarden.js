import {oppositeTrees} from './opposite.js';
import {mobile} from '../mobile.js';
import {materials,random,scrub,fern,forestWind,helmetForest} from './forest-plants.js';
import {barkSurface} from './camphor/detail.js';
import {camphor,conifer,palm,coppice} from './avenue.js';
import {lots} from './zhishanLots.js';
// Azalea and clipped hedge textures at the Jinshan end of the route.
import * as T from '../vendor/three.module.min.js';
import {branchDistance} from './branch-space.js';
const V=T.Vector3, {sin,cos,PI}=Math;
function foliage(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=mobile?512:1024;
 const ctx=canvas.getContext('2d'),r=random(180);
 if(mobile)ctx.scale(.5,.5);
 function leaf(x,y,a,l,c,broad=.21){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-l*broad,-l*.36,0,-l);
  ctx.quadraticCurveTo(l*broad*1.5,-l*.55,0,0);ctx.fill();ctx.restore();
 }
 for(let i=2;i<4;i++){
  ctx.save();ctx.translate(i%2*512,(i>>1)*512);
  ctx.beginPath();ctx.rect(2,2,508,508);ctx.clip();
  const flower=i===3;
  const green=(j)=>'rgb('+[j*115,j*149,j*76].map(Math.floor)+')';
  {
   for(let j=0;j<8000;j++){
    const x=r()*512,y=r()*512;
    if(x<12||x>500||y<15)continue;
    const k=.48+.69*r()+.16*sin(x*.05+y*.02);
    leaf(x,y,r()*PI*2,10+24*r(),green(k),.48);
   }
   if(flower)for(let j=0;j<71;j++){
    const x=20+r()*469,y=21+r()*465;
    for(let k=0;k<5;k++)leaf(x,y,2*PI*k/5,7+r()*9,r()>.5?'#eb85a7':'#f6becc',.75);
   }
  }
  ctx.restore();
 }
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;
 return map;
}
function prototype(kind){
 const r=random(710+kind),p=[],n=[],uv=[],idx=[],colors=[];
 function sprig(x,y,z,a,lean,w,h,shade,tile=kind){
  const i=p.length/3;
  const o=new V(x,y,z),along=new V(sin(a)*sin(lean),cos(lean),cos(a)*sin(lean)),wide=new V(cos(a),0,-sin(a));
  for(let j=0;j<=2;j++)for(let s=-1;s<2;s++){
   const k=j*.5,bow=(j===1?.13:0)*h;
   const u=o.clone().addScaledVector(along,k*h).addScaledVector(wide,.5*w*s);
   u.y+=bow*.44;u.x+=sin(a)*bow;u.z+=cos(a)*bow;
   p.push(...u.toArray());
   const normal=new V(sin(a)+s*.31*cos(a),.35+.76*k,cos(a)-s*.31*sin(a)).normalize();
   n.push(...normal.toArray());uv.push((tile%2+.5+s*.493)*.5,(1-(tile>>1)+.01+k*.98)*.5);
   const c=shade*(.37+.81*k);colors.push(c*.86,c,c*.94);
   const t=i+j*3+s+1;
   if(j&&s>=0)idx.push(t-4,t-3,t,t-4,t,t-1);
  }
 }
 {
  for(let i=0;i<4;i++){
   const z=i*.69-1.035;
   for(const k of [-1,1]){
    sprig(k*.55,-.107,z,k*PI/2,.049,.72,.771+.05*r(),.48+r()*.21);
    sprig(.016*k,.668,z,k*PI/2,PI/2+.08,.73,.65,.84);
   }
  }
  for(const k of [-1,1])sprig(0,-.1,k*1.374,k===-1?PI:0,0,1.17,.805,.66);
 }
 const g=new T.BufferGeometry();
 for(const [id,data,size] of [['position',p,3],['normal',n,3],['color',colors,3],['uv',uv,2]])g.setAttribute(id,new T.Float32BufferAttribute(data,size));
 g.setIndex(idx);return g;
}

// The planting survey uses absolute stations. Only the entrance plaza is
// relative to the gate. Planting widths and heights are visual estimates.
export function gardenPlants(scene,at,d,g){
 const r=random(133),mat=g.avenueMaterials??=materials(),ground=g.ground||g.height;
 const gate=g.gateStation,turn=Math.PI*2;
 const variants=new Map(),spots=[];
 const small=typeof navigator!=='undefined'&&/iPhone|iPad|Android/.test(navigator.userAgent);
 function stand(kind,site,p,w,h,da=turn*r(),clear=2.6,detail=true){
  if(branchDistance(p.x,p.z,true,true)<clear)return;
  if(kind==='tree'){
   kind='樟木'+Math.floor(r()*3);
   // Avoid doubled trunks when the verge meets the parking frontage.
   const radius=Math.max(2.65,2.6*w);
   if(spots.some(q=>p.distanceToSquared(q)<radius**2))return;
   spots.push(p.clone());
  }
  const m=new T.Matrix4().makeRotationY(site.yaw+da);
  m.scale(new V(w,h,w));m.setPosition(p);
  const light=.78+.39*r(),amber=.78+.41*r();
  const tint=new T.Color(light*amber,light,light*(.73+.41*r()));
  if(!variants.has(kind))variants.set(kind,[]);
  variants.get(kind).push({m,tint,x:p.x,z:p.z,range:detail?(.88+r()*.23):.35});
 }
 // oppositeTrees also sends an old k=4 stem for each broadleaf. Each new
 // prototype already includes its own tapered trunk and subsurface roots.
 oppositeTrees(at,g,(k,t,p,w,h,yaw)=>{
  if(k===4)return;
  if(k===0)stand('南洋杉',t,p,w*.78,h*.86,yaw);
  else stand('tree',t,p,w*.86,h*.92,yaw);
 });
 function place(s,x,w,h,kind='tree',y=.089,clear=2.6){
  const t=at(s),p=t.side(x);
  if(y===null)p.y=ground(p.x,p.z)-.09;
  else p.y+=y;
  stand(kind,t,p,w,h,r()*turn,clear,y!==null);
 }
 // Low, clipped fig standards, and narrow evergreens set back between the
 // drive and the steps. The ceremonial axis through the middle stays clear.
 for(const s of [9,27,60,66,74])place(gate+s,s>47?39.4:37.6,.435,.43,'tree',.056,1.25);
 for(const s of [4,12,19,55,61,70])place(gate+s,42.5,1+.11*r(),1+.13*Math.sin(s),'大王椰子',.05,1.41);
 for(const s of [3,15,20,24,53,57,72,77]){
  place(gate+s,41.1,.94+.35*r(),1.03+.32*r(),'龍柏',.05,1.45);
 }
 // Woodland on the inclined ground. The front rank is set just behind
 // the retaining wall. Avoid the upper terrace and the exhibition hall.
 for(let s=393;s<723;s+=5.3+r()*1.8){
  for(let i=0;i<13;i++){
   const u=s+(r()-.5)*3.8,x=10.3+i*6.15+2.5*r(),v=u-gate;
   if(v>-17&&v<88&&x<76||v>92&&v<178&&x>54)continue;
   place(u,x,1.24+.58*r(),.98+.59*r(),'tree',null,3.1);
  }
 }
 for(let s=-49;s<218;s+=3.74){
  if(s>-14&&s<88)continue;
  const t=at(gate+s);
  for(const dx of [3.8,5.2])place(gate+s,t.edge+dx,1.69+1.24*r(),1.73+1.86*r(),'女貞',null,1.6);
 }
 for(let [s,w,h] of [[732.42,1,1.04],[744.12,.86,1.05],[765.32,1.08,1.17],[815.76,.91,1.04],[863,.94,1.06]]){
  const t=at(s);place(s,t.edge+.75,w,h,'tree',.103,1.68);
 }
 // The planting strip narrows in front of the shop doors. Leave the bus
 // loop, lamps and apartment entrances open rather than clipping fixtures.
 const lights=[-19,-7,88,91,111,154,190,221,276,325,363];
 for(let s=401;s<928;s+=8.32+2.2*r()){
  const t=at(s),u=s-gate;
  if(u>-14&&u<92||u>224&&u<322||u>389&&u<410||lights.some(l=>Math.abs(l-u)<2.45))continue;
  place(s,t.edge+1.24,.94+.38*r(),1.07+.24*r());
  for(const off of [-.56,.41])place(s+off,t.edge+1.32,.64,.41+.31*r(),'蕨叢',.117,1.4);
 }
 for(let s=732;s<938;s+=10.55){
  if(Math.abs(s-799)<11||Math.abs(s-914)<13)continue;
  place(s,-19.44,1.07+.25*r(),1.09+.31*r());
 }
 // The raised median and two pavements are distinct. Keep crossings,
 // refuge islands, both bridges, the fire station and bus bays unplanted.
 const crossing=s=>s>1284&&s<1380||s>1149&&s<1176||
   [1056,1439,1968].some(q=>Math.abs(s-q)<6);
 for(let s=950;s<1988;s+=11.45+3*r()){
  if(crossing(s))continue;
  const t=at(s),x=-t.edge-1.29;
  place(s,x,.82+.24*r(),.91+.27*r(),'tree',.173,3.5);
  for(let j=-2;j<=2;j++)place(s+.69*j,x+r()*.38-.19,.58+.38*r(),.42+.28*r(),'蕨叢',.2,2.7);
 }
 for(let s=977;s<1968;s+=10.22+r()*5.63){
  if(crossing(s)||s>1578&&s<1603||s>1741&&s<1817||Math.abs(s-1193)<3.2||Math.abs(s-1267)<3.2)continue;
  const t=at(s);
  if(s<1884||s>1947)place(s,t.edge+1.36,.84+.34*r(),1.11+.26*r());
  if(r()<.83)place(s+1,-t.edge-15.48,.88+.35*r(),1.16+.22*r());
 }
 for(const s of [2198,2214,2239,2253,2283,2295]){
  const t=at(s);
  place(s,t.edge+2.2,.96+r()*.35,1.05+.28*r());
 }
 // Keep the open granite apron clear. The bank turns to face the rider
 // alongside the coach loop and forms a steep screen below the west hall.
 // Vary both the distance from the wall and the height of the low canopy.
 function wild(s,x,w,h,bush=false){
  const site=at(s),p=site.side(x);
  p.y=ground(p.x,p.z)-(bush?.12:.26);
  if(!Number.isFinite(p.y)||p.y<.7)return;
  if(s>890&&nearFacade(p,bush?1.38:2.9))return;
  stand(bush?'矮灌木':r()<.5?'榕樹':'青剛櫟',site,p,w,h,r()*turn,bush?1.38:2.61,false);
 }
 // Conservative footprint clearance also protects balconies and awnings.
 const plans=lots.map(row=>row[6]);
 for(const {points} of g.town||[])if(points.some(([x,z])=>x<-3000&&z>6150))plans.push(points);
 const parcels=plans.map(points=>{
  const x=points.map(p=>p[0]),z=points.map(p=>p[1]);
  return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];
 });
 function nearFacade(p,m){
  return parcels.some(([x,z,X,Z])=>p.x>x-m&&p.x<X+m&&p.z>z-m&&p.z<Z+m);
 }
 for(let u=61;u<110;u+=2.66){
  // The west shoulder fans away from the steps along the top of the slope.
  const near=u<77?46.5:u<88?43-(u-77)*1.58:10.1;
  for(let x=near+r()*.92;x<54;x+=2.57+.66*r()){
   const s=gate+u+r()*.81;
   wild(s,x,1.16+r()*.95,1.05+r()*1.19,true);
   if(r()>.51)wild(s+.66,x+.87,.88+r()*.51,.57+r()*.72);
  }
 }
 for(let s=593;s<720;s+=2.23+r()*.74){
  for(let j=0;j<5;j++){
   const u=s+r()*1.87,x=10.98+3.68*j+r()*1.91;
   wild(u,x,1.17+r()*.84,.94+r()*1.32,true);
   if(j!==0&&r()>.69)wild(u+.61,x-.88,.83+r()*.46,.48+r()*.67);
  }
 }
 // Mixed woodland above the hotel, fire station and Wangxing Bridge.
 // Plant to the natural ground outside building and side-road setbacks.
 for(let s=899;s<1316;s+=4.66+r()*2.49){
  for(let j=0;j<8;j++){
   const u=s+r()*4.17,x=13.1+j*7.47+4.85*r();
   if(u<1036&&x<32||u>1111&&u<1173&&x<28)continue;
   wild(u,x,1.19+.82*r(),.94+1.08*r());
   if(j<4)wild(u+1.85,x-1.6,1.49+.94*r(),.81+1.28*r(),true);
  }
 }
 // Deep park planting with irregular clearings by the walks, the bus
 // lay-by, parking entrances and riverside. No rows across the bridges.
 for(let s=1384;s<1995;s+=5.4+r()*3.89){
  for(const side of [-1,1]){
   for(let j=0;j<4;j++){
    const u=s+r()*4.16,x=side*(side>0?13.64:27.59)+side*(j*7.71+r()*4.35);
    if(side>0&&u>1745&&u<1817&&j<2||side<0&&u>1934)continue;
    const open=sin(.067*u+j*.66)+cos(.128*u+j*1.92);
    if(open<-.96&&j<2)continue;
    const w=.94+.91*r(),h=.84+.93*r();
    if(j===0&&r()>.61&&!nearFacade(at(u).side(x),3.4))place(u,x,w,h*.88,'tree',null,3.43);
    else wild(u,x,w,h);
    if(open>.07||j===0)wild(u-1.43,x-side*1.66,1.04+1.21*r(),.56+.98*r(),true);
   }
   if(side>0&&s>1746&&s<1817||side<0&&s>1934)continue;
   for(let j=0;j<3;j++){
    const u=s+1.97*j,x=side*((side>0?11.91:25.32)+r()*1.52);
    if(sin(.08*u)+r()>.03)wild(u,x,.69+.77*r(),.34+.47*r(),true);
   }
  }
 }
 // Keep the sight triangles open, including the turning pocket at Fulin.
 // Low masses sit below the crowns and break up the continuous grass strip.
 for(let s=956;s<1950;s+=1.23+.74*r()){
  if(crossing(s)||Math.cos(s*.159)+r()<-.13)continue;
  const t=at(s);
  place(s,-t.edge-1.27+.12*sin(s*.67),.39+.16*r(),.19+.17*r(),'矮灌木',.218,1.75);
 }
 for(const s of [1946,1958,1973,1983,1997]){
  const t=at(s);
  for(const dx of [-1.26,-15.18])place(s,dx-t.edge,.85,1.04,'tree',.171,2.82);
  place(s,t.edge+1.35,.89,.98,'tree',.112,3.15);
 }
 for(let s=1652;s<1950;s+=7.74+1.46*r()){
  if(crossing(s)||s>1745&&s<1767||s>1793&&s<1813||s>1849&&s<1865)continue;
  const t=at(s),x=-t.edge-1.246,p=t.side(x);
  if(spots.some(q=>p.distanceToSquared(q)<6.44**2))continue;
  place(s,x,.81+.17*r(),.94+.23*r(),'tree',.168,1.83);
 }
 // Retain the azalea planting at the Jinshan end of the ride.
 const hedgeMat=new T.MeshLambertMaterial({map:foliage(),side:T.DoubleSide,alphaTest:.36,vertexColors:true});
 for(let j=0;j<18;j++){
  const t=at(32539+j*2.6),p=t.side(-6.2);
  p.y+=.21;stand(j%3?'綠籬':'杜鵑',t,p,1,.86,0,1.1);
 }
 // Replace just the old entrance planting after all seeded draws have been
 // consumed. This keeps every other district's vegetation unchanged.
 for(const [kind,items] of variants){
  variants.set(kind,items.filter(({x,z})=>{
   const dx=x+3021.107,dz=z-6639.348;
   const u=-.848206*dx+.529666*dz,v=-.529666*dx-.848206*dz;
   return !(u>-10&&u<81&&v>6&&v<48||u>57&&u<85&&v>15&&v<48-(u-57)*.64||v>40&&v<120&&Math.abs(u-35.9+v*.125)<26);
  }));
 }
 for(const [u,v] of [[3,39.2],[10.5,43.8],[17,46.7],[46,49.5],[55.6,48.6],[63.7,42.3]]){
  place(gate+u,v,1.01,1.03+r()*.16,'大王椰子',.14,1.08);
 }
 for(const [u,v] of [[-.4,29.3],[3,33.2],[6.9,36.7],[10.7,39],[14.85,41.22],[18.5,42.54],[43.6,45.97],[47.5,46.77],[51.6,45.5],[55.4,44.88],[59.5,42.8],[62.75,40.24]]){
  place(gate+u,v,1.48+.37*r(),.665+.16*r(),'龍柏',.15,.56);
 }
 for(const [u,v] of [[-5.3,24.8],[-6.3,29],[-7,33],[1,37.8],[7.1,41.5],[49,48.6],[59.2,48.8],[63.8,45.2],[68,39]]){
  place(gate+u,v,.52+r()*.13,.43+r()*.09,'tree',.155,1.01);
 }
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const u=29.8+side*10.45-1.11*i,v=55.83+8*i+side*1.38;
  place(gate+u,v,1.7,.83,'龍柏',Math.min(5.66,.57+i*2.2),1.23);
 }
 for(const u of [74.8,76.26,77.71,79.14]){
  const t=at(gate+u),p=t.side(12.6-(u-76)*1.54);
  p.y+=.12;stand('綠籬',t,p,.98,1.02,.985,.49);
 }
 // The two rows of clipped evergreens flank Huabiao Avenue, not the forecourt asphalt.
 const gardenFrame={yaw:.426719798};
 const anchor=(x,y,z)=>new V(-3090.283705+.910328*x+.413884*z,y,6574.792949-.413884*x+.910328*z);
 for(const side of [-1,1]){
  for(let i=0;i<18;i++){
   const z=-24.2-4.09*i,y=24.34+i*.108;
   stand('龍柏',gardenFrame,anchor(side*8.08,y,z),1.85+.39*r(),.928+.2*r(),r()*6,.45);
   stand('女貞',gardenFrame,anchor(side*7.39,y-.07,z),1.47,.99,r()*6,.42);
  }
  for(let i=0;i<24;i++)stand('綠籬',gardenFrame,anchor(side*7,24.49+i*.079,-24.14-i*3.01),1.1,.92,0,.29);
  for(let i=0;i<5;i++)stand('綠籬',gardenFrame,anchor(side*(8.95+i*2.66),23.82,-16.44),1,.76,Math.PI/2,.29);
  for(let i=0;i<2;i++)stand('大王椰子',gardenFrame,anchor(side*(23+i*7),33.9,-134.5),.97,1.12+r()*.21,r()*6,.52);
 }
 const streetBark=helmetForest&&globalThis.palaceStudy?barkSurface(mat,forestWind):null;
 const batches=[];
 for(const [kind,items] of variants){
  const broad=kind.startsWith('樟木'),hedge=kind==='綠籬'||kind==='杜鵑';
  function mesh(shapes,far){
   const list=shapes.map((shape,index)=>{
    const m=new T.InstancedMesh(shape,hedge?hedgeMat:index?(broad&&streetBark?streetBark:mat.wood):mat.leaf,items.length);
    m.name='庭園與行道樹 · '+kind+(index?' · 枝幹':' · 葉');
    // Keep original placements available before the first camera-dependent LOD pass.
    if(globalThis.palaceStudy&&!far&&index&&!hedge){
     m.userData.crownSources=items;
     m.userData.crownWidth=broad?3.0:kind==='榕樹'?3.5:kind==='青剛櫟'?2.8:kind==='大王椰子'?2.0:1.25;
    }
    if(!index&&!hedge)m.customDepthMaterial=mat.depth;
    if(index&&broad&&streetBark)m.customDepthMaterial=mat.solidDepth;
    m.castShadow=!far&&!(small&&['矮灌木','榕樹','青剛櫟'].includes(kind));m.receiveShadow=true;
    m.count=0;m.visible=false;scene.add(m);return m;
   });
   return {list,n:0};
  }
  const seed=Number(kind.at(-1));
  const shapes=broad?camphor(seed,true):kind==='女貞'?scrub(109):kind==='蕨叢'?fern(133):
   kind==='矮灌木'?coppice(63,true):kind==='榕樹'?coppice(87,false):kind==='青剛櫟'?coppice(223,false):
   kind==='大王椰子'?palm():hedge?[prototype(kind==='綠籬'?2:3)]:conifer(kind==='南洋杉');
  batches.push({items,primary:mesh(shapes,false),distant:broad?mesh(camphor(seed,false),true):null});
 }
 // Only re-pack instance lists when the camera has moved five metres.
 // No per-frame allocation and one shadow pass per near species.
 let oldX=Infinity,oldZ=Infinity;
 return (camera,env)=>{
  const {x,z}=camera.position;
  mat.viewer.value.set(x,z);
  if(env){
   mat.wet.value=env.wet??0;
   mat.time.value=env.time??0;mat.snow.value=env.snow??0;
   mat.strength.value=Math.min(1,.33+Math.hypot(env.windX||0,env.windZ||0)*.051);
  }
  if((x-oldX)**2+(z-oldZ)**2<25)return;
  oldX=x;oldZ=z;
  for(const {items,primary,distant} of batches){
   primary.n=0;if(distant)distant.n=0;
   for(const t of items){
    const d2=(x-t.x)**2+(z-t.z)**2;
    if(d2>(small?198:248)**2)continue;
    if(small&&t.range===.35&&d2>80**2&&Math.sin(t.x+t.z)<0)continue;
    const b=distant&&d2>((small?39:streetBark?88:74)*t.range)**2?distant:primary;
    for(const m of b.list){m.setMatrixAt(b.n,t.m);m.setColorAt(b.n,t.tint)}
    b.n++;
   }
   for(const b of [primary,distant])if(b)for(const m of b.list){
    m.count=b.n;m.visible=b.n>0;
    if(!b.n)continue;
    m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
    m.computeBoundingSphere();
   }
  }
 };
}
