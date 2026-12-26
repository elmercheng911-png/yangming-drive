// Liwu River. Keep the existing fitted OSM/DTM sections and the surveyed
// longitudinal order. Velocities, shoals, boulders and discharge are simulated.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {gravelBars} from './shoal.js';

const {min,max,abs,hypot,sin,cos,pow}=Math;
const sat=x=>max(0,min(1,x));
const flowVS=`
 attribute vec4 current,bank,deck;
 attribute vec3 span;
 uniform vec3 solar;
 uniform float clockT;
 varying vec4 W,F,B;
 varying vec3 surge;
 void main(){
  // A low stationary train behind exposed rock, small downstream capillary
  // waves above it. Original fitted elevations remain at both banks.
  float channel=(1.-smoothstep(.72,.98,abs(uv.x)))*smoothstep(.06,.38,current.z);
  float phase=current.y+clockT;
  float moor=.58*sin(.73*uv.y+.16*current.x)+.42*cos(1.89*uv.y-.46*current.x);
  float live=.44*sin(3.73*phase+.77*current.x)+.51*sin(2.17*phase-1.6*current.x);
  float wave=channel*(.015*live+current.w*(.099*moor+.044*live));
  vec3 p=position+vec3(0.,wave,0.);
  W=vec4(p,uv.x);F=current;B=bank;
  // Project the actual crossing deck's chord along the animated light ray.
  // Only rows in its vicinity carry an active span.
  float dark=0.;
  if(deck.w>0.&&solar.y>.035){
   vec2 toDeck=p.xz-deck.xz+solar.xz*((deck.y-p.y)/solar.y);
   vec2 local=vec2(dot(toDeck,span.xy),dot(toDeck,vec2(span.y,-span.x)));
   vec2 edge=abs(local)-vec2(span.z,deck.w);
   dark=1.-smoothstep(-1.3,2.3,max(edge.x,edge.y));
  }
  surge=vec3(moor*channel,live*channel,dark);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }
`;
const flowFS=`
 varying vec4 W,F,B;
 varying vec3 surge;
 uniform sampler2D billow,grit,skyMap,rockMap;
 uniform float clockT,night,cloud,rain,mist,transmission;
 uniform vec3 solar,sunTint,fogTint;

 // Elevation of each bank viewed from the local channel. Rays out of the
 // valley (along the channel) are less occluded than steep transverse rays.
 float hillside(vec3 ray,vec2 across){
  float c=dot(ray.xz,across);
  return max(c*B.z,-c*B.w)-ray.y;
 }
 void main(){
  vec3 p=W.xyz;
  vec2 across=normalize(B.xy),upstream=vec2(across.y,-across.x);
  float shore=smoothstep(.67,1.,abs(W.w));
  float shallow=1.-smoothstep(.19,1.57,F.z);
  float rapids=clamp(F.w*(.75+.43*surge.x+.18*surge.y),0.,1.);
  // F.y is the integral of inverse velocity along the channel. Adding
  // time moves a feature towards smaller stations (towards the Pacific).
  float time=clockT;
  vec2 advection=vec2(F.x,F.y+time);
  vec2 bar=p.xz*vec2(.058,.074);
  vec3 stones=texture2D(billow,bar).rgb;
  vec3 large=texture2D(billow,advection*vec2(.115,.162)+.23*stones.br).rgb;
  vec2 swirls=vec2(large.r-.4,large.b-.46);
  vec3 laces=texture2D(grit,advection*vec2(.281,.5)+.36*swirls+.1*stones.gb).rgb;
  vec3 crossFlow=texture2D(billow,advection*vec2(.42,.20)+swirls*.67+vec2(0.,time*.025)).rgb;
  float turbulence=clamp(.13+rapids*.72+rain*.23+.13*shallow,0.,1.);
  vec2 tilt=(swirls*.47+.39*(laces.rb-.5)+.21*(crossFlow.gr-.4))*turbulence;
  vec2 ripple=across*tilt.x+upstream*tilt.y;
  vec3 tangentN=cross(dFdx(p),dFdy(p));
  vec2 incline=tangentN.xz*sign(tangentN.y)/max(1e-6,abs(tangentN.y));
  vec3 N=normalize(vec3(ripple.x,1.,ripple.y)+vec3(1.,0.,1.)*
         clamp(vec3(incline.x,0.,incline.y),vec3(-.23),vec3(.23)));
  vec3 V=normalize(cameraPosition-p);
  vec3 ray=reflect(-V,N);
  float bankView=smoothstep(-.04,.065,hillside(ray,across));
  float sunlit=1.-smoothstep(-.043,.061,hillside(solar,across));
  float direct=sunlit*transmission*max(0.,solar.y)*(1.-surge.z);
  float reflection=.024+.927*pow(1.-clamp(dot(V,N),0.,1.),4.7);
  vec2 skyUV=vec2(.5+(atan(ray.z,ray.x)-atan(solar.z,solar.x))*.15915494,
                 .5+asin(clamp(ray.y,0.,1.))*.31831);
  vec3 sky=mix(texture2D(skyMap,skyUV).rgb,fogTint,.1+.67*cloud);
  vec2 reflectionHit=p.xz+ray.xz*(18./max(.27,abs(dot(ray.xz,across))));
  vec3 cliff=texture2D(rockMap,vec2(dot(reflectionHit,upstream)*.066,ray.y*1.53)+.082*swirls).rgb;
  vec3 marble=mix(vec3(.038,.052,.049),vec3(.231,.239,.231),
                     smoothstep(.16,.71,sqrt(cliff.r)+.24*(stones.b-.52)+.17*crossFlow.r));
  vec3 reflected=mix(sky*.86,marble,bankView);
  float shoal=clamp(.12+.64*shallow+.29*stones.g+.13*large.r,0.,1.);
  // Gravel is fixed on the bed, refracted by the moving surface. Cloudy,
  // pale-green water near riffles; blue-grey where bed illumination falls.
  vec2 bedUV=p.xz+N.xz*min(F.z,1.8)*.39;
  vec3 bed=texture2D(rockMap,.38*bedUV+stones.gr*.08).rgb;
  vec3 gravel=texture2D(grit,bedUV*.51).rgb;
  vec3 bottom=mix(vec3(.079,.08,.072),vec3(.417,.387,.314),
                 smoothstep(.24,.74,.79*sqrt(bed.r)+.42*gravel.b));
  vec3 water=mix(vec3(.018,.092,.106),vec3(.176,.31,.272),shoal);
  water=mix(water,bottom,.81*exp(-1.7*F.z)*(1.-.63*rain));
  // Rock flour and runoff desaturate the water after rain.
  water=mix(water,vec3(.172,.156,.124)+.092*shoal,.67*rain);
  // Standing tongues are tied to the riffles, banks and boulder wakes;
  // the bubbles themselves travel downstream through those fixed features.
  float riffle=smoothstep(.4,.72,stones.r+.25*(large.b-.5)+.23*crossFlow.g);
  float wash=1.-smoothstep(.02,.19,F.z);
  float plume=clamp(.84*rapids+(.11*shore+.22*shallow)*riffle+.09*rain+.17*wash,0.,1.);
  float bubble=.36*large.r+.23*crossFlow.b+.21*laces.g+.20*stones.b;
  float white=smoothstep(.566,.746,bubble+.319*plume+.064*surge.x);
  float froth=clamp(white*(.12+.89*plume)+.13*plume*plume,0.,.98);
  vec3 lit=mix(water,reflected,reflection*(.93-.44*froth));
  lit=mix(lit,vec3(.774,.884,.829)*(.81+.36*laces.r),froth);
  float spec=pow(clamp(dot(ray,solar),0.,1.),mix(366.,81.,turbulence));
  float occlusion=clamp((B.z+B.w)*.138,0.,.54);
  float waterShade=1.-occlusion*(.65-.34*W.w*sign(B.w-B.z));
  lit*=vec3(.49,.589,.632)*(1.-cloud*.23)*waterShade+sunTint*direct*.51;
  lit*=(1.-shallow*.22-.19*shore*(1.-riffle))*(1.-.19*surge.z);
  lit+=sunTint*spec*direct*(1.-froth)*2.2;
  lit*=1.-.955*night;
  float fog=smoothstep(315.,3900.-1880.*mist,distance(p,cameraPosition));
  gl_FragColor=vec4(mix(lit,fogTint,fog),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;

function stoneMaterial(U){
 const mat=new T.MeshStandardMaterial({roughness:.79,flatShading:true});
 mat.customProgramCacheKey=()=>'liwu-stream-stone-2';
 mat.onBeforeCompile=p=>{
  for(const key of ['grit','billow','wet','snow'])p.uniforms[key]=U[key];
  p.vertexShader='attribute float riverY; varying vec4 looseRock;\n'+p.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=(instanceMatrix*vec4(position,1.)).xyz;
   // Subtle variation in abrasion and split plane, independently seeded.
   float type=fract(instanceMatrix[3].x*.1481+instanceMatrix[3].z*.1398);
   transformed*=1.+.106*sin(type*47.+dot(position,vec3(3.9,5.4,-1.94)));
   transformed.y=min(transformed.y,.69+.21*type);
   base=(instanceMatrix*vec4(transformed,1.)).xyz;
   looseRock=vec4(base,base.y-riverY);
  `);
  p.fragmentShader='varying vec4 looseRock;uniform sampler2D grit,billow;uniform float wet,snow;\n'+p.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 u=looseRock.xz+vec2(.81,-.41)*looseRock.y;
   vec3 a=texture2D(billow,u*.27).rgb;
   vec3 b=texture2D(grit,u*.91).rgb;
   float q=dot(looseRock.xyz,vec3(.42,1.41,.29))+a.g*.55+.12*b.b;
   float vein=1.-smoothstep(.012,.059+fwidth(q)*.36,abs(fract(q)-.5));
   float sunken=1.-smoothstep(-.03,.32,looseRock.w+.075*(a.g-.5));
   diffuseColor.rgb*=(.5+.39*a.b+.54*b.g+.22*vein)*(.99-.57*sunken)*(1.-wet*.32);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.82,.87),snow*smoothstep(.45,.81,looseRock.w));
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor-=.27*sunken+.16*wet;
  `);
 };
 return mat;
}

// Keep the centreline and mean water profiles unchanged; only resample
// between recorded stations. Narrow reaches get a finer longitudinal grid.
function subRows(line){
 if(mobile)return line;
 const out=[];
 const tangent=line.map(([x,y,z,w],i)=>{
  const a=line[max(i-1,0)],b=line[min(i+1,line.length-1)];
  const dx=b[0]-a[0],dz=b[2]-a[2],norm=(w+.62)/max(.001,hypot(dx,dz));
  return [-dz*norm,dx*norm];
 });
 for(let i=0;i+1<line.length;i++){
  const a=[...line[i],...tangent[i]],b=[...line[i+1],...tangent[i+1]];
  out.push(a);
  const div=a[3]<15?3:2;
  for(let k=1;k<div;k++)out.push(a.map((x,j)=>x+(b[j]-x)*k/div));
 }
 out.push([...line.at(-1),...tangent.at(-1)]);return out;
}

function crossings(g){
 const spans=[];
 for(const bridge of g.bridges){
  const a=g.route[bridge.start],b=g.route[bridge.end];
  const dx=b[0]-a[0],dz=b[2]-a[2],len=hypot(dx,dz);
  if(len<4||!Number.isFinite(len))continue;
  spans.push([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
   (g.widths[bridge.start]+g.widths[bridge.end])*.25,dx/len,dz/len,len*.5]);
 }
 const none=[0,0,0,0,0,0,0];
 return ({x,z,y})=>{
  let best=none,score=260*260;
  for(const span of spans){
   if(span[1]<y+1)continue;
   const d=(x-span[0])**2+(z-span[2])**2;
   if(d<score){best=span;score=d}
  }
  return best;
 };
}

function crossSections(g,path){
 let s=0,seconds=0;
 return path.map(([x,y,z,w,bed,ex,ez],i)=>{
  const a=path[max(0,i-1)],b=path[min(path.length-1,i+1)];
  const dx=b[0]-a[0],dz=b[2]-a[2],len=max(.01,hypot(dx,dz));
  const reach=ex===undefined?0:hypot(ex,ez);
  const nx=reach?ex/reach:-dz/len,nz=reach?ez/reach:dx/len;
  if(reach)w=reach-.62;
  const grade=max(0,(b[1]-a[1])/len);
  const narrow=sat((11.5-w)/7.5);
  const length=hypot(x-a[0],z-a[2]);
  s+=length;
  seconds+=length/(.99+.58*narrow+min(2.62,grade*42));
  function horizon(side){
   let slope=0;
   for(let d=w+5;d<195;d*=1.87){
    const h=g.earth(x+side*nx*d,z+side*nz*d);
    slope=max(slope,(h-y)/d);
   }
   return min(slope,4);
  }
  const riffle=sat((grade-.007)*13+.21*narrow+.2*sin(s*.186+sin(.022*s))+.17*cos(s*.039));
  return {x,y,z,w,bed,nx,nz,s,seconds,riffle,plus:horizon(1),minus:horizon(-1)};
 });
}

function boulderShape(){
 const rock=new T.IcosahedronGeometry(1,mobile?0:1);
 const v=rock.attributes.position;
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
  const k=.93+.126*sin(5.3*x+2.1*y+6.9*z)+.08*cos(2.13*x-5.8*z);
  v.setXYZ(i,x*k+.084*z,min(.82,y*k),z*k+.18*y);
 }
 v.needsUpdate=true;rock.computeVertexNormals();
 return rock;
}

export function liwuScene(g,U){
 const group=new T.Group();group.name='立霧溪及支流';
 const material=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:flowVS,fragmentShader:flowFS});
 const shape=boulderShape(),stone=stoneMaterial(U),dummy=new T.Object3D();
 const count=mobile?6:16,step=mobile?68:192,bridge=crossings(g),bar=mobile?null:gravelBars(g,U);
 const sectors=[];
 let seed=20261221;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [branch,line] of [g.river.river,...g.river.tributaries].entries()){
  const rows=crossSections(g,subRows(line));
  // Keep the mid-channel open. Talus gathers near the margins, with a
  // sparse population of emergent blocks that split individual tongues.
  const boulders=rows.map((r,i)=>{
   const list=[];
   const {x,y,z,nx,nz,w,bed}=r;
   const narrow=sat((26-bed)/19);
   const density=mobile?5:w<15?5:7;
   for(let n=0;n<density;n++){
    const inStream=n===0&&i>2&&rnd()<(mobile?1:w<15?.36:.53)*(.22+.42*r.riffle);
    const sign=rnd()>.5?1:-1;
    const margin=n%2===1;
    const cluster=.5+.32*sin(.069*r.s+sign*2.7)+.18*sin(.17*r.s+sign*.7);
    const d=sign*(inStream?w*(.24+.51*rnd()):margin?w+1.77*rnd()-.2-1.37*cluster:w*.93+pow(rnd(),1.17)*max(2,bed-w*.93));
    const stagger=(rnd()-.5)*(mobile?5.4:w<15?1.84:2.81);
    const X=x+nx*d+nz*stagger,Z=z+nz*d-nx*stagger,Y=g.earth(X,Z);
    if(abs(Y-y)>2.4||abs(g.height(X,Z)-Y)>.01)continue;
    const size=inStream?min(w*.205,1.34+.83*rnd()):.106+pow(rnd(),2.34)*(1.01+1.31*narrow)*(margin?.48+1.04*cluster:1.);
    const height=inStream?min(size,1.35):size*(.43+.43*rnd());
    const origin=inStream?max(Y+.13,y-height*.42):Y+.112*height;
    if(origin+height<y-.02||origin-Y>height*.88||origin>y+.11&&inStream)continue;
    dummy.position.set(X,origin,Z);
    dummy.scale.set(size*(.7+.56*rnd()),height,size*(.55+.55*rnd()));
    dummy.rotation.set(.42*rnd()-.21,rnd()*6.28,.36*rnd()-.18);
    dummy.updateMatrix();
    const albedo=.134+.38*rnd()**1.2;
    const warm=(x>-2390||x<-7490)?.21+.42*rnd():.04+.17*rnd();
    const tint=new T.Color(albedo*(1.02+.35*warm),albedo,albedo*(.99+.13*rnd()-.58*warm));
    list.push({matrix:dummy.matrix.clone(),tint,size,d,riverY:y,s:r.s+stagger,wet:abs(d)<w+size*.42});
   }
   return list;
  });
  for(let start=0;start<rows.length-1;start+=step){
   const end=min(start+step,rows.length-1),samples=[];
   const vertices=[],idx=[],uv=[],flow=[],banks=[],deck=[],span=[];
   for(let i=start;i<=end;i++){
    const {x,y,z,nx,nz,w,s,seconds,riffle,plus,minus}=rows[i];
    const under=bridge(rows[i]);
    if(i<end)samples.push(...boulders[i]);
    for(let j=0;j<=count;j++){
     const cross=j*2/count-1;
     const d=cross*(w+.62),X=x+nx*d,Z=z+nz*d;
     const depth=max(0,y-g.earth(X,Z));
     let wake=0;
     for(let l=max(0,i-2);l<=min(i+7,rows.length-1);l++)for(const p of boulders[l]){
      if(!p.wet)continue;
      const behind=p.s-s;
      if(behind<-2||behind>p.size*6.5)continue;
      const reach=1.3*p.size+max(0,behind)*.23;
      wake=max(wake,sat(1-abs(d-p.d)/reach)*sat(1-abs(behind-1)/max(2,p.size*6)));
     }
     const k=vertices.length/3;
     const strength=sat(riffle*(.7+.3*cos(.51*s+.8*d))+wake*1.22);
     // Distinct offsets at tributary joins avoid coplanar flashing.
     vertices.push(X,y+(branch?.036*sat(1-s/32):0),Z);
     uv.push(d/w,s);
     flow.push(cross*min(w+.62,9),seconds,depth,strength);
     banks.push(nx,nz,plus,minus);deck.push(under[0],under[1],under[2],under[3]);span.push(under[4],under[5],under[6]);
     if(i>start&&j>0)idx.push(k-count-2,k-count-1,k,k-count-2,k,k-1);
    }
   }
   const geo=new T.BufferGeometry();
   for(const [name,v,n] of [['position',vertices,3],['uv',uv,2],['current',flow,4],['bank',banks,4],['deck',deck,4],['span',span,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(v,n));
   geo.setIndex(idx);geo.computeBoundingSphere();
   const stream=new T.Mesh(geo,material);
   stream.name=branch?'立霧溪支流':'立霧溪主流';group.add(stream);
   const pieces=shape.clone();
   pieces.setAttribute('riverY',new T.InstancedBufferAttribute(new Float32Array(samples.map(p=>p.riverY)),1));
   const rocks=new T.InstancedMesh(pieces,stone,samples.length);
   for(const [i,p] of samples.entries()){rocks.setMatrixAt(i,p.matrix);rocks.setColorAt(i,p.tint)}
   rocks.name='河床卵石與崩積岩塊';rocks.receiveShadow=true;group.add(rocks);
   const shelf=!branch&&bar?bar(rows,start,end):null;
   if(shelf)group.add(shelf);
   sectors.push([geo.boundingSphere,stream,rocks,shelf]);
  }
 }
 group.userData.update=eye=>{
  for(const [b,r,stones,shelf] of sectors){
   const distance=eye.distanceToSquared(b.center);
   r.visible=distance<((mobile?1400:4900)+b.radius)**2;
   if(shelf)shelf.visible=distance<(1190+b.radius)**2;
   stones.visible=distance<((mobile?445:986)+b.radius)**2;
  }
 };
 return group;
}

