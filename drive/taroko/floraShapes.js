// Liwu + Hehuan forest. Geometry ribbons, wind, palette and instanced
// pages share the project's Danda pipeline. Local prototypes and three LODs.
import * as T from '../vendor/three.module.min.js';
import {dandagrove,foliageSheets} from '../danda/dandaBiomes.js';
import {gustSource,gustUniforms} from '../ride/gust.js';
import {mobile} from '../mobile.js';
const {sin,cos,PI,floor,min,max,abs,imul}=Math,turn=2*PI;
const rand=s=>()=>((s=(imul(s,1664525)+1013904223)>>>0)/4294967296);
const V=T.Vector3,polar=(a,d,h)=>new V(sin(a)*d,h,cos(a)*d);
class Branches{
 P=[];N=[];C=[];UV=[];I=[];W=[];
 vertex(p,n,t,weight,light,u=0,v=0){
  this.P.push(p.x,p.y,p.z);this.N.push(n.x,n.y,n.z);
  this.UV.push((t%4+.012+u*.976)/4,1-(floor(t/4)+.988-v*.976)/2);
  this.W.push(weight,t>=5?1:0);this.C.push(light,light,light);
 }
 limb(a,b,r,R,lum,sides=4){
  // On touch devices triangulate the thinnest secondary shoots and
  // taper their last centimetre to the leaf attachment. Never simplify
  // primary leaders, ground-contact trunks or flexible fern spines.
  const twig=mobile&&sides===4&&r<.10;
  if(twig)sides=3;
  const tip=twig&&R<=.016;
  const start=this.P.length/3,d=b.clone().sub(a).normalize();
  const X=new V(0,0,1).cross(d).normalize(),Z=d.clone().cross(X);
  for(let j=0;j<sides;j++){
   const k=start+j*2,h=start+((j+1)%sides)*2;
   const phi=turn*j/sides,n=X.clone().multiplyScalar(cos(phi)).addScaledVector(Z,sin(phi));
   this.vertex(a.clone().addScaledVector(n,r),n,0,.035*max(0,a.y),lum*(.72+.11*sin(phi)));
   this.vertex(b.clone().addScaledVector(n,R),n,0,.035*max(0,b.y),lum);
   if(tip)this.I.push(k,h,start+sides*2);
   else this.I.push(k,h,k+1,h,h+1,k+1);
  }
  if(tip)this.vertex(b,d,0,.035*max(0,b.y),lum);
 }
 fan(tile,A,D,a,w,l,bend,weight,flex){
  const k=this.P.length/3;
  for(let j=0;j<3;j++){
   const t=.5*j;
   for(const side of [-1,1]){
    const p=A.clone().addScaledVector(D,t).add(polar(a+PI/2,side*w*(.39+.14*t),j===1?bend:0));
    const n=polar(a+side*.73,.74,.68+.37*t).normalize();
    this.vertex(p,n,tile,weight+t*flex,l*(.55+.69*t),(side+1)*.5,t);
   }
   // Reduce touch-device ribbon tessellation without changing bounds,
   // weights, upper silhouette or ground attachments.
   const halves=mobile&&bend<=.5*D.y;
   if(j===2&&halves)this.I.push(k,k+1,k+4,k+1,k+5,k+4);
   else if(j&&!halves){const i=k+2*j;this.I.push(i-2,i-1,i,i-1,i+1,i)}
  }
 }
 finish(){
  const geo=new T.BufferGeometry();geo.setIndex(this.I);
  for(const [key,v,n] of [['position',this.P,3],['normal',this.N,3],['color',this.C,3],['uv',this.UV,2],['dandaFlex',this.W,2]])
   geo.setAttribute(key,new T.Float32BufferAttribute(v,n));
  return geo;
 }
}
const woodInputs=`
 attribute float ddLimit;
 uniform vec3 bandEnd;
 uniform vec2 ddEye;
 varying vec3 ddGrain;
 varying float ddOpacity;
`;
const woodFade=`
    vec2 radialDD=rootDD.xz-ddEye;
    float phaseDD=fract(dot(rootDD.xz,vec2(.15671,.33193)));
    float distDD=length(radialDD)*(1.+.12*phaseDD);
    float middle=smoothstep(bandEnd.x*.61,bandEnd.x,distDD);
    float range=smoothstep(bandEnd.y*.69,bandEnd.y,distDD);
    ddOpacity=ddLimit<.5?1.-middle:ddLimit<1.5?middle*(1.-range):ddLimit<2.5?
      range*(1.-smoothstep(.72*bandEnd.z,bandEnd.z,distDD)):
      1.-smoothstep(.48*bandEnd.x,.90*bandEnd.x,distDD);
    if(ddOpacity<=0.){
     gl_Position=vec4(2.,2.,2.,1.);
     return;
    }
    // Scale the spatial grain with distance class, not eye motion.
    ddGrain=mat3(ddForest)*position*(ddLimit==2.?2.1:ddLimit==1.?4.6:17.3)
        +vec3(59.,211.,137.)*phaseDD;
`;
const woodMask=`
 varying vec3 ddGrain;
 varying float ddOpacity;
 float ddCutout(vec3 localPoint){
  vec3 cube=fract(floor(localPoint)*vec3(.1031,.1030,.0973));
  cube+=dot(cube,cube.yzx+33.33);
  return fract((cube.x+cube.y)*cube.z);
 }
`;
const woodDiscard=`
   #include <alphatest_fragment>
   if(ddOpacity<1.&&ddCutout(ddGrain)>=ddOpacity)discard;
`;

function palette(eye,bandEnd){
 const full=true,sheets=foliageSheets(mobile);
 const cut={map:sheets,alphaTest:sheets?.25:.32,side:T.DoubleSide};
 const leaf=new T.MeshLambertMaterial({...cut,vertexColors:true}),wood=new T.MeshLambertMaterial({color:0x786352,vertexColors:true});
 if(full)wood.color.set(0x736456);
 const depth=new T.MeshDepthMaterial({...cut,depthPacking:T.RGBADepthPacking});
 const depthW=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 const snow={value:0},wet={value:0};
 for(const mat of [leaf,wood,depth,depthW]){
  const bark=mat===wood||mat===depthW;
  mat.customProgramCacheKey=()=>(full?'liwu-forest-':'danda-sway-')+(bark?'wood':'cut');
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,gustUniforms,{frostDD:snow,dampDD:wet,ddEye:eye,bandEnd});
   s.vertexShader=woodInputs+gustSource+'\nattribute vec2 dandaFlex; varying vec3 forestPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    mat4 ddForest=modelMatrix*instanceMatrix;
    forestPos=(ddForest*vec4(position,1.)).xyz;
    vec3 rootDD=ddForest[3].xyz;
    ${woodFade}
    mat3 ddAxis=mat3(ddForest);
    vec3 axis2=max(vec3(.0001),vec3(dot(ddAxis[0],ddAxis[0]),dot(ddAxis[1],ddAxis[1]),dot(ddAxis[2],ddAxis[2])));
    transformed+=(windMotion(rootDD,forestPos,dandaFlex.x,dandaFlex.y)*ddAxis)/axis2;
   `);
   s.fragmentShader=woodMask+s.fragmentShader.replace('#include <alphatest_fragment>',woodDiscard);
   if(mat===depth||mat===depthW)return;
   s.fragmentShader='uniform float dampDD,frostDD; varying vec3 forestPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float grainDD=sin(dot(forestPos,vec3(7.71,3.17,11.37)));
    float coverageDD=clamp(inverseTransformDirection(normalize(vNormal),viewMatrix).y*.57+.21+grainDD*.15,0.,1.);
    diffuseColor.rgb*=1.-.23*dampDD;
    ${bark?`float splitDD=sin(dot(forestPos,vec3(99.31,4.89,-79.24))+.53*grainDD);
     diffuseColor.rgb*=.86+.25*splitDD+.23*grainDD;`:''}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.76,.78),frostDD*coverageDD);
   `);
   if(full&&bark){
    // Stem-relative striations stay fixed through camera motion, gusts
    // and route streaming. Derivative attenuation limits distant shimmer.
    s.vertexShader='varying vec3 ddTree;\n'+s.vertexShader.replace('forestPos=(ddForest*','ddTree=mat3(ddForest)*position;forestPos=(ddForest*');
    s.fragmentShader='varying vec3 ddTree;\n'+s.fragmentShader.replace('diffuseColor.rgb*=.86+.25*splitDD+.23*grainDD;',`
      vec2 stem=ddTree.xz+vec2(.013*sin(5.1*ddTree.y),.018*cos(3.3*ddTree.y));
      float broadDD=sin(31.73*stem.x+19.531*stem.y+sin(ddTree.y*2.14));
      float f=dot(stem,vec2(74.4,-129.73))+.857*broadDD;
      float fissure=smoothstep(.35,.972,sin(f))*(1.-smoothstep(.6,3.5,fwidth(f)));
      float barkVar=.5+.5*sin(ddTree.y*3.5+4.*broadDD+3.*cos(dot(stem,vec2(-47.4,83.1))));
      diffuseColor.rgb*=.857+.151*broadDD-.281*fissure+.193*barkVar+.106*grainDD;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.525,.809,.566),smoothstep(.445,.944,barkVar)*(1.-smoothstep(.09,1.8,ddTree.y)));
    `);
   }
   if(full&&!bark){
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      // A small sky transmission term for shaded, thin foliage. No
      // emissive leaves and no independent sun when the scene is dark.
      float transDD=(1.-coverageDD)*(.084+.074*grainDD)*(1.-.67*dampDD);
      outgoingLight+=reflectedLight.indirectDiffuse*vec3(.713,1.,.656)*transDD;
      #include <opaque_fragment>
    `);
   }
   if(!bark)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''));
  };
 }
 return {leaf,wood,depth,depthW,snow,wet};
}

// Each page has fixed GPU buffers. When even a long hairpin fills a page,
// append a second page of the same prototype. No eviction, matrix scaling,
// reassignment of existing DX trunk handles, or shrinking on a turn.
function pool(group,mat,name,forms,capacity,limit){
 for(const geom of forms){
  const a=new Float32Array(geom.attributes.position.count);
  geom.setAttribute('ddLimit',new T.BufferAttribute(a.fill(limit),1));
 }
 const pages=[];
 function reserve(count){
  const parts=forms.map((geom,k)=>{
   const obj=new T.InstancedMesh(geom,k?mat.wood:mat.leaf,count);
   obj.name=name;obj.visible=false;obj.count=0;obj.frustumCulled=false;
   obj.receiveShadow=limit!==2;obj.castShadow=!mobile&&limit!==2;
   obj.customDepthMaterial=k?mat.depthW:mat.depth;
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
   if(!k)obj.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage);
   group.add(obj);return obj;
  });
  const matrix=parts[0].instanceMatrix,tint=parts[0].instanceColor;
  if(parts[1])parts[1].instanceMatrix=matrix;
  const page={parts,matrix,tint,count,n:0,registered:null};
  pages.push(page);
  return page;
 }
 let page=reserve(capacity),index=0;
 return {limit,add(p){
  if(page.n===page.count){
   index++;
   page=pages[index]||reserve(page.count*2);
  }
  const n=page.n++,j=16*n,d=page.matrix.array,u=p.w*cos(p.a),v=p.w*sin(p.a);
  d[j]=u;d[j+2]=-v;d[j+5]=p.h;d[j+8]=v*p.asym;d[j+10]=u*p.asym;
  // Ground cover follows the local tangent while trunks stay vertical.
  d[j+1]=(p.sx||0)*u-(p.sz||0)*v;
  d[j+9]=((p.sx||0)*v+(p.sz||0)*u)*p.asym;
  d[j+12]=p.x;d[j+13]=p.y;d[j+14]=p.z;d[j+15]=1;
  page.tint.setXYZ(n,p.red,p.green,p.blue);
 },flush(){
  for(const a of pages){
   for(const mesh of a.parts){mesh.count=a.n;mesh.visible=a.n>0}
   if(a.n)for(const attr of [a.matrix,a.tint]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,a.n*attr.itemSize);attr.needsUpdate=true;
   }
   a.n=0;
  }
  page=pages[0];index=0;
 },register(rays){
  if(!pages[0].parts[1])return;
  for(const a of pages)if(a.registered!==rays){
   const trunk=a.parts[1];
   if(!rays.includes(trunk))rays.push(trunk);
   a.registered=rays;
  }
 }};
}


// Taiwan fir. Layered taper, horizontal whorls bending up at the ends,
// short needles, wind exposure expressed as asymmetry rather than uniform cones.
function fir(n){
 const stems=new Branches(),tips=new Branches(),r=rand(13641+n*49271),head=turn*r();
 const trunk=t=>polar(head,.62*t*t+.19*sin(t*6),15*t);
 for(let j=-1;j<13;j++){
  const u=j/13;
  stems.limb(trunk(u),trunk(u+1/13),.244*(1-u)+.019,.244*(1-u-1/13)+.019,.69+.34*u,9)
 }
 for(let j=0;j<15;j++){
  const f=j/15,t=.126+.835*f;
  for(let k=0;k<4;k++){
   const a=j*2.37+k*PI/2+.53*r(),q=t+.052*r(),p=trunk(q);
   const d=(2.27+.82*r())*(1-.827*f)*(1+.18*cos(a-head));
   const m=p.clone().add(polar(a,.51*d,-.31*(1-f))),b=p.clone().add(polar(a,.96*d,.39*f-.18));
   stems.limb(p,m,.056-.04*f,.035-.019*f,.74+.17*f,4);
   stems.limb(m,b,.034-.019*f,.009,.87+.2*f,4);
   for(let l=0;l<3;l++){
    const x=p.clone().lerp(b,.27*l);
    for(const side of [-1,1]){
     const dir=a+side*(.94-.27*l),len=.59*d+.21;
     tips.fan(4,x,polar(dir,len*(.73+.36*r()),.37+.44*f),dir,.49*len+.72,.71+.36*f+.11*r(),.156,.036*x.y,.25);
     if(side===1||l===0){
       const root=x.clone().add(polar(dir,.24*len,.115));
       tips.fan(4,root,polar(dir+.26,.67*len,-.47-.85*r()+.48*f),dir+.26,.43*len+.81,.63+.31*f+.14*r(),.24,.036*x.y,.31)
     }
    }
   }
  }
 }
 for(let j=0;j<7;j++)tips.fan(4,trunk(.92),polar(j*2.4,.29,1.48),j*2.4,1.13,1.08,.13,.45,.37);
 return [tips.finish(),stems.finish()]
}
// Tufts of dwarf bamboo, including upright shared internodes and hanging
// lanceolate blades. Distinct from the palmate silhouettes on the gorge floor.
function alpine(k){
 const l=new Branches(),r=rand(76819+k*5521);
 if(k===0){
  for(let j=0;j<9;j++){
   const a=j*2.4,p=polar(a,.28*r(),-.09),h=.57+.45*r();
   l.fan(7,p,polar(a,.32+.35*r(),h),a,.42+.32*r(),.86+.31*r(),.048,.05,.48);
   const b=p.clone().add(polar(a,.19,.33*h));
   l.fan(7,b,polar(a-.85,.42+.26*r(),h*.47),a-.85,.61,.91,.114,.18,.43)
  }
 }else if(k===1){
  for(let j=0;j<11;j++){
   const a=j*2.4,p=polar(a,.11*r(),-.065);
   l.fan(0,p,polar(a,.54+.39*r(),.31+.38*r()),a,.71+.23*r(),.81+.22*r(),.117,.06,.25)
  }
 }else{
  for(let j=0;j<14;j++){
   const a=j*2.39,p=polar(a,.097*r(),-.058),f=j/14;
   l.fan(5,p,polar(a,.48+.86*f,.91-.61*f+.17*r()),a,.36+.55*f,.87+.33*r(),.34,.05,.41)
  }
 }
 return [l.finish()]
}
// Fixed topology LODs. Trunk and normalised crown height do not shrink
// with viewer distance. The visual transition is spatially dithered.
function silhouette(k,n,far,trunk=false){
 const wood=new Branches(),leaf=new Branches(),r=rand(13774+k*431+n*6589);
 const pine=k===3,broad=k<2,drop=k===5,fir=k===6;
 const offset=turn*r(),layers=far?(broad?3:4):(broad?6:9),arms=far?3:5;

 if(broad){
  const rows=far?12:31,lean=1.21*r();
  const trunk=t=>polar(offset,t*lean,t*13);
  for(let j=-1;j<3;j++)wood.limb(trunk(j/3),trunk((j+1)/3),.261-.068*j,.189-.068*j,.68+.13*j,5);
  for(let part=0;part<rows;part++){
   const t=(part+.17)/rows,a=offset+part*2.39+.23*r(),level=.33+.59*t+.17*r();
   const r1=2.5+1.63*sin(2.85*t+.61),lum=.66+.376*t;
   const start=trunk(level),base=start.clone().add(polar(a,r1*.38,-.66+.5*r()));
   if(!far)wood.limb(trunk(level*.72),base,.074,.032,.74,3);
   leaf.fan(k,base,polar(a,.79*r1,.82+2.47*r()),a,3.72+2.4*r(),lum,.48,.33,.23);
   if(!far)leaf.fan(k,start,polar(a-.46,.92*r1,.44+1.41*r()),a-.46,3.72,lum,.44,.33,.23);
  }
  return far?[leaf.finish()]:[leaf.finish(),wood.finish()]
 }
 const start=pine?.42:broad?.36:fir?.15:.24;
 const lean=(pine||broad?1.2:.43)*r();
 const stem=t=>polar(offset,lean*t*t,t*14);
 for(let j=-1;j<3;j++)wood.limb(stem(j/3),stem((j+1)/3),.219-.06*j,.154-.06*j,.74+.17*j,far?3:5);
 for(let i=0;i<layers;i++)for(let j=0;j<arms;j++){
   const f=i/layers,a=i*2.39+j*turn/arms+offset+.21*r();
   const t=start+f*(.93-start)+.093*r(),x=stem(t);
   const radius=(broad?3.94-.86*f:pine?3.15-1.26*f:3.21-2.42*f)*(.8+.32*r());
   const dY=broad?1.88:pine?.96:drop?-.36:.24;
   const light=.62+.49*f+.12*r();
   const tile=min(k,4);
   if(!far)wood.limb(x,x.clone().add(polar(a,radius*.89,dY)),.065,.012,light,3);
   leaf.fan(tile,x,polar(a,radius*1.23,dY+(far?2.2:.91)),a,radius*(far?1.63:1.12)+.66,light,drop?-.62:.2,.35,.27);
   if(!far||!broad)leaf.fan(tile,x,polar(a+.25,radius*1.14,dY-(fir?1.37:.99)-.43*r()),a+.25,radius*1.42+.74,light,.35,.35,.31);
 }
 return far&&!trunk?[leaf.finish()]:[leaf.finish(),wood.finish()]
}

// Gorge broadleaf crowns grow horizontally over the valley. Longer lateral limbs,
// alternating terminal rosettes and shorter upright leaders on the dry ridge form.
function valley(type,v){
 const l=new Branches(),w=new Branches(),r=rand(73671+419*v+4762*type),base=turn*r();
 const oak=type===0,h=oak?10.8:13.4,s=oak?.84:1,tilt=(1+v*.46)*s;
 const point=t=>polar(base+sin(4*t)*.26,(tilt*t+.137*sin(8*t))*t,t*h);
 const R=t=>.026+(oak?.22:.33)*(1-t)*(.97+.08*cos(30*t))+max(0,1-t*7)*.165;
 for(let j=-1;j<11;j++){
  const t=j/11;
  w.limb(point(t),point(t+1/11),R(t),R(t+1/11),.68+.41*t,9)
 }
 for(let j=0;j<8;j++){
  const a=base+turn*j/8;
  w.limb(point(.087),polar(a,.76,-.39),.207,.085,.55,5)
 }
 const layers=oak?11:10;
 for(let i=0;i<layers;i++){
  const t=i/layers,a=base+2.399*i+.27*r(),stem=.173+.616*t+.057*r();
  const reach=s*(1.49+1.61*sin(.43+t*3.04))*(.85+.31*r());
  const A=point(stem),B=A.clone().add(polar(a,reach*.53,1.15+1.26*r()));
  const C=B.clone().add(polar(a+.42-.84*r(),reach*.48,.48+.88*r()));
  const radius=.047+.112*(1-t);
  w.limb(A,B,radius,.66*radius,.75,6);w.limb(B,C,.67*radius,.035,.84,5);
  for(let j=0;j<4;j++){
   const b=a+.93*(j-1.6)+.45*r(),L=.82+.96*r();
   const start=j===0?B:C,E=start.clone().add(polar(b,L,.18+1.26*r()));
   const D=start.clone().lerp(E,.41).add(polar(b-.42,.35,-.14));
   w.limb(start,D,.045,.026,.87,4);w.limb(D,E,.028,.007,.93,3);
   const bright=.67+.266*t+.228*r(),flex=.034*E.y;
   for(let k=0;k<5;k++){
    const a0=b+k*2.41,root=k===0?D:E.clone().add(polar(a0,.18,-.26*r()));
    const len=.94+.78*r(),rise=k===0?-.43+.65*r():k<3?.26+.89*r():1.34+.52*r();
    l.fan(type,root,polar(a0,len,rise),a0,1.39+.84*r(),bright*(k<2?.85:1),.3*r(),flex,.29)
   }
  }
 }
 for(let j=0;j<12;j++){
  const a=base+j*2.39;
  l.fan(type,point(.89+.052*r()),polar(a,.97+1.08*r(),1.51+.61*r()),a,2.51,1.18,.27,.34,.37)
 }
 return [l.finish(),w.finish()]
}
function understory(){
 const b=new Branches(),r=rand(17318);
 for(let k=0;k<8;k++){
  const a=k*2.399;
  b.fan(k%3?6:7,polar(a,.16,-.14),polar(a,.53+.52*r(),.68+.41*r()),a,1.03+.61*r(),.83+.36*r(),.11,.03,.47)
 }
 return [b.finish()]
}
function meadow(){
 const b=new Branches(),r=rand(265421);
 for(let k=0;k<12;k++){
  const a=k*2.399,d=.73*r(),h=.61+.34*r();
  b.fan(k%3?7:6,polar(a,d*.83,-.31),polar(a,.49+.53*r(),h+.34),a,1.34+.54*r(),.71+.35*r(),.094,.05,.53)
 }
 return [b.finish()]
}
// The same tree skeleton supplies all three LODs. The final LOD retains
// a tapered trunk rather than a suspended fan of leaves. Forms describe
// guilds from the park surveys and are not labelled individual specimens.
function centralCrown(k,variant,lod){
 const leaf=new Branches(),wood=new Branches();
 const broad=k<2,pine=k===3,hemlock=k===5,spruce=k===4,leader=k===2;
 const far=lod===2,near=lod===0,detail=near&&!mobile;
 const r=rand(51839+k*43197+variant*617),face=r()*turn;
 const top=[11.4,14.2,18,14.9,19,16.8,16][k];
 const lean=[1.2,1.02,.41,1.42,.28,.84,.39][k]*(.67+.38*r());
 const angle=t=>face+.31*sin(t*4.71);
 const stem=t=>polar(angle(t),lean*t*t,top*t).add(polar(face+1.02,hemlock?.93*(max(0,t-.84)/.16)**2:.113*sin(8*t),0));
 const bark=t=>[.28,.34,.34,.31,.29,.29,.27][k]*(1-.946*t+.53*max(0,1-11*t));
 const knots=near?[-.116,0,.032,.083,.14,.22,.32,.43,.55,.68,.79,.87,.93,.98,1]:far?[-.13,.73]:[-.12,0,.24,.52,.79,1];
 for(let j=1;j<knots.length;j++){
  const a=knots[j-1],b=knots[j];
  wood.limb(stem(a),stem(b),bark(a),bark(b),.59+.41*b,far?3:near?10:5)
 }
 if(near)for(let i=0;i<7;i++){
  const a=face+i*2.399,b=polar(a,.37+.07*sin(a*11),.057);
  wood.limb(stem(.072),b,.187,.121,.62,6);
  wood.limb(b,polar(a+.13,.84+.32*sin(4*a),-.71),.121,.029,.52,5)
 }
 const levels=broad?13:pine?11:13,arms=broad?1:pine?2:4;
 const start=[.097,.219,.19,.384,.174,.199,.125][k];
 for(let i=0;i<levels;i++)for(let j=0;j<arms;j++){
  const f=i/(levels-1),a=face+2.399*i+j*turn/arms+.33*r();
  const t=start+(.894-start)*f+.032*r();
  const h=stem(t),droop=hemlock?1.37:spruce?.91:leader?.51:.12;
  const exposure=(.82+.32*r())*(1+(hemlock||pine?.19:.078)*cos(a-face));
  const span=exposure*(broad?2.26+1.67*sin(.63+2.62*f):pine?3.06-.87*f:3.79*(1-.808*f));
  const rise=broad?1.15+1.47*r():pine?.54+.89*r():.067+.36*f-(.17+.46*r())*droop;
  const split=a+.32*(r()-.5),A=h.clone().add(polar(a,.52*span,.41*rise-(pine?.52:broad?-.18:.21)));
  const B=h.clone().add(polar(split,span,rise)),R=(broad?.144:pine?.105:.073)*(1-.69*f);
  const light=.67+.35*f+.17*r(),tile=broad?k:pine?3:leader?2:4;
  if(far&&!broad&&((i%2===1&&i<levels-2)||j>1))continue;
  if(far&&broad&&i%5===1)continue;
  if(near){
   wood.limb(h,A,R,.61*R,light*.85,detail?6:4);
   wood.limb(A,B,.64*R,.013,light*.96,4)
  }else if(!far)wood.limb(h,B,R,.021,light*.88,3);
  if(!near){
   const wide=(broad?4.84:pine?2.71:span*1.41+.46)*(far?1.32:1);
   leaf.fan(tile,h,polar(a,span*1.21,rise+.59),a,wide,light,.28,.035*h.y,.28);
   leaf.fan(tile,A,polar(split,.71*span,rise*.58+(broad?1.79:pine?1.31:-droop)),split,wide,light,.41,.035*A.y,.36);
   if(!far&&(broad||pine)){
    for(let side of [-1,1])leaf.fan(tile,A,polar(split+side*.91,.71*span,1.54),split+side*.91,3.84,light,.23,.035*A.y,.31)
   }
   continue
  }
  // Separate detail stream so the trunk, arm azimuth and reach survive
  // a change in graphics preset and projected size.
  const q=rand(99713+i*971+j*4109+k*5547+variant*391);
  if(broad||pine){
   if(broad)leaf.fan(tile,h,polar(a,span*1.16,rise+.67),a,3.74,light*.81,.63,.035*h.y,.37);
   const count=detail?(broad?5:4):3;
   for(let twig=0;twig<count;twig++){
    const dir=a+2.399*twig+.41*q(),base=twig===0?A:B;
    const C=base.clone().add(polar(dir,.54+.76*q(),pine?.55+.64*q():.69+1.14*q()));
    wood.limb(base,C,.038,.007,light,4);
    const blades=detail?(broad?5:4):3;
    for(let l=0;l<blades;l++){
     const b=dir+2.4*l,u=l===0?base:C;
     const up=l===0?.16:l===1&&broad?-.69:.61+1.13*q();
     const n=(pine?.72:.96)+.85*q();
     leaf.fan(tile,u,polar(b,n,up),b,(pine?1.69:2.52)+.62*q(),light*(.86+.29*q()),.18+.19*q(),.035*u.y,.36)
    }
   }
  }else{
   leaf.fan(tile,h,polar(a,span*1.09,rise+.28),a,.72*span+.67,light,.21,.035*h.y,.33);
   for(const side of [-1,1])for(let n=0;n<(detail?3:2);n++){
    const src=A.clone().lerp(B,.42*n),dir=split+side*(.68+.48*q());
    const len=(.39+.26*q())*span+.36,dy=(.19+.31*q())*f-.43*droop;
    leaf.fan(tile,src,polar(dir,len,dy),dir,.83+.32*span,light,.2,.035*src.y,.33);
    if(detail||n===0){
     const root=src.clone().add(polar(dir,.52*len,.47*dy));
     leaf.fan(tile,root,polar(dir+.32,.33*len,-droop*(.47+.66*q())),dir+.32,.68+.23*span,.87*light,.067,.035*root.y,.33)
    }
   }
  }
 }
 for(let i=0;i<(far?3:7);i++){
  const a=face+i*2.39,b=stem(.915);
  leaf.fan(broad?k:pine?3:leader?2:4,b,polar(a,broad?1.39:pine?1.13:.45,hemlock?1.52-.13*i:1.87-.079*i),a,broad?2.69:1.44,1.18,.12,.035*b.y,.35)
 }
 return [leaf.finish(),wood.finish()]
}

// Small discontinuous turf patches and bent shoots on occupied edges.
// The shoots have dispersed bases; no single rosette tiled on the verge.
function margin(){
 const herb=new Branches(),r=rand(997621);
 for(let i=0;i<(mobile?9:14);i++){
  const a=i*2.399+.24*r(),d=.08+.69*r(),dir=a+2.22*r();
  const A=polar(a,d,-.164),h=(.53+.49*r())*(1-.34*d);
  herb.fan(i%5===0?7:6,A,polar(dir,.23+.24*r(),h),dir,.58+.45*r(),.79+.32*r(),.12,.023,.39)
 }
 return [herb.finish()]
}

// Dense, irregular plagiotropic sprays and a fluted bole for the
// mid-altitude hinoki/red-cypress guild. These are original forms, not
// measured trunks transplanted from inside the recreation area.
function cloudCypress(v,level){
 const leaf=new Branches(),bark=new Branches(),r=rand(781173+697*v),a0=r()*turn;
 const near=level===0,far=level===2,full=near&&!mobile;
 const stem=t=>polar(a0,.34*t*t+.16*sin(5*t),19.1*t);
 const sides=far?3:near?11:5;
 const rings=far?[-.1,.86]:near?[-.10,0,.026,.072,.146,.235,.37,.51,.64,.738,.837,.91,.963,1]:[-.10,.12,.47,.74,1];
 for(let j=0;j<rings.length;j++){
  const f=rings[j],h=max(0,f),butt=Math.exp(-h*19),C=stem(f);
  for(let i=0;i<=sides;i++){
   const a=i*turn/sides,flute=sin(a*5+h*3.66)+.27*cos(a*8+h*1.33);
   const rad=.018+.369*(1-h)*(.99+.085*flute+butt*(.64+.44*flute));
   bark.vertex(C.clone().add(polar(a,rad,0)),polar(a+.11*flute,.97,.12+.14*butt).normalize(),0,.035*C.y,.65+.31*h+.087*flute);
   const id=bark.C.length-3;
   bark.C[id]*=1.08;bark.C[id+1]*=.87;bark.C[id+2]*=.72;
   if(i&&j){
    const m=j*(sides+1)+i;
    bark.I.push(m-sides-2,m-sides-1,m-1,m-sides-1,m,m-1)
   }
  }
 }
 if(near)for(let i=0;i<8;i++){
  const a=a0+i*2.399;
  bark.limb(stem(.069),polar(a,.66,.044),.24,.155,.58,6);
  bark.limb(polar(a,.66,.044),polar(a+.25,1.03,-.65),.156,.04,.57,5)
 }
 for(let i=0;i<15;i++){
  const f=i/15,t=.21+.727*f;
  for(let j=0;j<3;j++){
   const a=a0+2.399*i+j*turn/3+.32*r();
   const len=(2.56+1.1*sin(2.62*f+.11)-2.24*f)*(.78+.36*r())*(1+.11*cos(a-a0));
   const rise=.43*f-.39+.43*r(),A=stem(t+.036*r());
   const B=A.clone().add(polar(a-.071,.53*len,.34*rise-.1));
   const C=A.clone().add(polar(a+.044,len,rise));
   if(far&&(j===2||i%2===1))continue;
   if(near){
    bark.limb(A,B,.074-.04*f,.042-.02*f,.82,4);
    bark.limb(B,C,.043-.02*f,.014,.91,4)
   }else if(!far)bark.limb(A,C,.064-.035*f,.016,.81,3);
   const intensity=.65+.48*f+.053*cos(i);
   leaf.fan(2,A,polar(a,1.17*len,rise+.33),a,.82+len*(far?1.46:near?.77:1.02),intensity,.11,.035*A.y,.26);
   if(far)continue;
   for(let side of [-1,1]){
    const dir=a+side*.82,project=polar(dir,.68*len+.15,rise+.1);
    leaf.fan(2,B,project,dir,1.22+.31*len,intensity,.19,.035*B.y,.33);
    if(near){
     const y=B.clone().lerp(C,.72).add(polar(dir,.21*len,0));
     leaf.fan(2,y,polar(dir+.11,.39*len+.27,-.57+.21*f),dir+.11,.89+.28*len,.92*intensity,.093,.035*y.y,.39);
     if(full)leaf.fan(2,y,polar(dir-.41,.42*len,.78-.21*f),dir-.41,1.23+.12*len,1.08*intensity,.11,.035*y.y,.37);
    }
   }
  }
 }
 for(let k=0;k<(far?3:7);k++)leaf.fan(2,stem(.91),polar(a0+k*2.39,.68,2.05-.13*k),a0+k*2.39,1.41,1.13,.24,.51,.37);
 return [leaf.finish(),bark.finish()]
}

export function createPlants(root,central=false,tataka=false){
 const viewer={value:new T.Vector2()},band={value:new T.Vector3()};
 const mat=palette(viewer,band),all=[];
 const plus=(name,forms,n,k)=>{
  const near=k===0;
  const slot=pool(root,mat,(tataka?'新中橫・':'立霧溪・')+name,forms,n,near?0:3);
  let H=0,R=0;
  for(const geo of forms){
   geo.computeBoundingBox();
   const p=geo.attributes.position;
   H=max(H,geo.boundingBox.max.y);
   for(let i=0;i<p.count;i++)R=max(R,Math.hypot(p.getX(i),p.getZ(i)))
  }
  slot.H=H;slot.R=R;all.push(slot);return slot
 };
 let ab=0;
 const {tree,lower}=dandagrove({Branches,polar,mobile,plus:(name,forms,n,k)=>{
  if(central&&ab<12){
   const v=ab++,f=v>>1;
   if(tataka&&f===2)return plus('阿里山檜木型鱗葉冠'+(v%2?'乙':'甲'),cloudCypress(v%2,0),n,k);
   return plus(['櫟型分枝冠','闊葉展冠','杉形針葉冠','二葉松型傘冠','雲杉型層枝','鐵杉型垂梢'][f]+(v%2?'乙':'甲'),centralCrown(f,v%2,0),n,k)
  }
  if(ab<4){
   const v=ab++;
   return plus((v<2?'太魯閣硬葉型':'低地闊葉展冠型')+(v%2?'乙':'甲'),valley(v>>1,v%2),n,k)
  }
  return plus(name,forms,n,k)
 }});
 tree.push([0,1].map(v=>plus('臺灣冷杉型輪生枝冠'+(v?'乙':'甲'),fir(v),52,0)));
 lower.push(plus('玉山箭竹型叢',alpine(0),1690,3),plus('高山伏生灌草',alpine(1),356,3),plus('溪谷羽葉叢',alpine(2),306,3),plus('林緣低草叢',central?margin():understory(),1353,3),plus('高山箭竹連片草甸',meadow(),5700,3));
 const mid=[],far=[];
 for(let i=0;i<tree.length;i++)for(let level=1;level<=2;level++){
  const group=level===1?mid:far,forms=tataka&&i===2?cloudCypress(0,level):central&&i<6?centralCrown(i,0,level):silhouette(i,i%2,level===2,central);
  const slot=pool(root,mat,'山地林分・'+level+'・'+i,forms,level===1?431:3184,level);
  const leaves=forms[0];leaves.computeBoundingBox();slot.H=leaves.boundingBox.max.y;
  let R=0;const P=leaves.attributes.position;
  for(let j=0;j<P.count;j++)R=max(R,Math.hypot(P.getX(j),P.getZ(j)));
  slot.R=R;all.push(slot);group.push(slot)
 }
 return {viewer,band,mat,all,tree,lower,mid,far}
}

