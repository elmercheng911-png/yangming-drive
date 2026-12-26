import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {blade as streetBlade} from './camphor/detail.js';
import {gustSource,gustUniforms} from './gust.js';
import {droneCanopy} from './drone.js';
export const helmetForest=!mobile&&!!globalThis.document?.documentElement?.hasAttribute?.('data-helmet-trial');

// All distances are metres. Texture and geometry generation are deterministic.
// Generated shapes and cutouts from the Ma-Cao sample, extended for winter
// tint and wind. Geometry and maps never change when a sector streams in.
const {sin,cos,PI,sqrt,min,max,floor,abs,pow}=Math,TAU=PI*2;
const V=T.Vector3,up=new V(0,1,0),polar=(a,d,h)=>new V(sin(a)*d,h,cos(a)*d);
const clamp=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t;
function random(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
const rgb=(a,b,c,l=1)=>'rgb('+floor(a*l)+','+floor(b*l)+','+floor(c*l)+')';

// Atlas quadrants contain branch sprays, crowns, undergrowth and verge plants.
// The bottom of a tile is the attachment point, so twigs follow their branch.
function botany(){
 const canvas=document.createElement('canvas'),p=canvas.getContext('2d'),r=random(5816);
 canvas.width=canvas.height=mobile?1024:helmetForest?4096:2048;
 if(helmetForest)p.scale(2,2);
 if(mobile)p.scale(.5,.5);
 const stem=(x,y,X,Y,w,c)=>{
  p.lineWidth=w;p.strokeStyle=c;p.beginPath();p.moveTo(x,y);p.lineTo(X,Y);p.stroke();
 };
 function lance(x,y,dx,dy,w,color,bend=0,vein=false){
  const len=Math.hypot(dx,dy)||1,v=-dy/len,u=dx/len;
  const a=x+dx*.51+v*bend,b=y+dy*.51+u*bend;
  p.fillStyle=color;p.beginPath();p.moveTo(x,y);
  p.quadraticCurveTo(a+v*w,b+u*w,x+dx,y+dy);
  p.quadraticCurveTo(a-v*w,b-u*w,x,y);p.fill();
  if(!vein)return;
  p.fillStyle='rgba(12,33,21,.19)';p.beginPath();p.moveTo(x,y);
  p.quadraticCurveTo(a-v*w,b-u*w,x+dx,y+dy);p.quadraticCurveTo(a,b,x,y);p.fill();
  p.strokeStyle='rgba(230,235,145,.32)';p.lineWidth=.76;p.beginPath();p.moveTo(x,y);
  p.quadraticCurveTo(a,b,x+dx,y+dy);p.stroke();
 }
 function spray(i){
  const fine=i===7,large=i===8,fan=i===3;
  const study=helmetForest&&globalThis.palaceStudy&&i!==7;
  const C=helmetForest?[[104,125,72],[80,108,67],[116,130,73],[119,136,82]][i%4]:
    fine?[148,162,79]:i===1?[103,146,86]:fan?[132,151,72]:[122,153,78];
  const wood='#645534',leaves=[];
  const axis=(t)=>[256+sin(t*3.6+i)*32*t,496-411*t];
  const count=large?7:fine?13:15;
  for(let j=0;j<count;j++){
   const t=j/count,[x,y]=axis(t),[a,b]=axis(t+1/count);
   stem(x,y,a,b,(large?10:7)*(1-t)+2,wood);
   const dir=j%2?1:-1,span=(.44+.56*sin(t*PI))*(117+58*r()),rise=min(63+92*r(),y-62);
   let u=x,v=y;
   const n=large?4:fine?10:12;
   for(let k=0;k<=n;k++){
    const q=k/n,X=x+dir*q*span,Y=y-rise*q*(1.41-.41*q);
    if(k)stem(u,v,X,Y,1.2+(1-q)*3.4,wood);
    u=X;v=Y;
    const m=large?1:fan?4:fine?2:3;
    for(let l=0;l<m;l++){
     const angle=dir*(.62+(k%2?.75:-.75)+1.52*(r()-.5)+(fine?.76:0));
     const size=(fine?94:large?77:fan?35:49)*(.4+.65*r())*(helmetForest&&!fine&&!large?.77:1);
     const light=(.51+.67*r())*(1.12-.4*v/512);
     const dx=sin(angle)*size,dy=-cos(angle)*size+(fine?18:0);
     if(u+dx<16||u+dx>496||v+dy<15||v+dy>494)continue;
     leaves.push([u,v,dx,dy,
      size*(fine?.135:large?.43:i===1?.31:.51),rgb(...C,light),size*(r()-.5)*.49,!fan]);
    }
   }
  }
  if(study){
   leaves.forEach(([x,y,dx,dy,w,c,b])=>streetBlade(p,x,y,dx*(large?.77:.9),dy*(large?.79:.9),w*.92,c,b));
  }else leaves.forEach(v=>lance(...v));
 }
 // A forked scaffold supports asymmetric, interleaved sprays. The lower
 // twigs are shaded, the new tips catch light on the outward-facing side.
 function broadleaf(tile){
  const q=random(tile*9153),C=[[92,119,65],[111,130,75],[84,112,66]][tile-4];
  const clusters=[];
  for(let j=0;j<19;j++){
   const turn=j*2.399+q()*.45,t=.38+.62*sqrt(q());
   const x=252+sin(turn)*t*166,y=251+cos(turn)*t*135+23*sin(j*3.5);
   stem(254,332,x,y,3.8,'#473e29');
   for(let k=0;k<9;k++){
    const a=k*2.4+q()*.8,d=16+48*q(),X=x+d*sin(a),Y=y+d*cos(a)-14;
    stem(x,y,X,Y,1.45,'#53462c');
    clusters.push([X,Y,a,.53+.53*q()+.16*t]);
   }
  }
  clusters.sort((a,b)=>b[1]-a[1]);
  for(const [x,y,a,l] of clusters){
   for(let k=0;k<9;k++){
    const A=a+2.4*k+.72*q(),d=12+35*q(),u=sin(A),v=cos(A);
    const shade=l*(1.33-.0012*y-.21*v)*(.74+.43*q());
    stem(x,y,x+u*d,y+v*d,1.18,'#51472c');
    for(let n=0;n<12;n++){
     const angle=A+(n%2?1:-1)*(.36+1.16*q()),size=7+13*q(),t=n/12*d;
     lance(x+t*u,y+t*v,sin(angle)*size,cos(angle)*size+2,size*(.31+.29*q()),
      rgb(...C,shade*(.56+.69*q()+.022*n)),size*.36*(q()-.5));
    }
   }
  }
 }
 // Cloudlets are built from many overlapping leaflets with common light
 // direction and individual occlusion, not a single gradient over the tree.
 function crown(i){
  const C=i===4?[84,115,76]:i===5?[101,124,74]:[77,114,89];
  const clumps=[];
  for(let k=0;k<62;k++){
   const a=r()*TAU,d=sqrt(r()),x=256+175*sin(a)*d,y=265+(i===5?135:166)*cos(a)*d+19*sin(x*.024+i);
   const rad=min((.56+r()*.59)*(79-22*d),229-abs(x-256),(230-abs(y-256))*1.15);
   clumps.push([x,y,rad,.65+.48*r()+.17*(1-d)]);
  }
  clumps.sort((a,b)=>b[1]-a[1]);
  for(const [x,y,rad,l] of clumps){
   p.fillStyle=rgb(...C,l*.6);p.beginPath();p.ellipse(x,y,rad*.78,rad*.61,0,0,TAU);p.fill();
   for(let j=0;j<287;j++){
    const a=r()*TAU,d=sqrt(r()),dx=rad*sin(a)*d,dy=rad*cos(a)*d*.84;
    const L=l*(.92-.24*dy/rad+.13*dx/rad)*(.74+.49*r());
    p.fillStyle=rgb(...C,L);p.beginPath();
    p.ellipse(x+dx,y+dy,3+9*r(),1.7+5*r(),r()*PI,0,TAU);p.fill();
   }
  }
 }
 function frond(){
  let x=256,y=498;
  for(let i=1;i<=39;i++){
   const t=i/40,a=256-29*sin(t*4.6),b=498-468*t;
   stem(x,y,a,b,6.5-5.3*t,'#97a153');x=a;y=b;
   for(const s of [-1,1]){
    const width=(.9+.2*r())*pow(sin(t*PI),.54)*196;
    const X=x+s*width,Y=y-width*(.24+t*.47),l=.55+.46*t+.19*r();
    lance(x,y,X-x,Y-y,11.5,rgb(125,159,70,l),-7*s);
    const n=1+floor(width/8);
    for(let j=0;j<n;j++){
     const u=j/n,span=pow(sin(u*PI),.42)*18;
     for(const h of [-1,1])lance(mix(x,X,u),mix(y,Y,u)-2,span*s,h*span*.63-span*.26,5,rgb(120,157,68,l*(.84+.36*r())));
    }
   }
  }
 }
 function broad(){
  for(let j=0;j<7;j++){
   const t=(j-3)/3,x=256+t*182,y=87+227*abs(t)+r()*24;
   stem(256,497,x,y,6,'#758946');
   lance(256,479,x-256,y-488,48+r()*31,rgb(92,145,70,.61+.47*r()),t*55,true);
  }
 }
 function grass(i){
  const plume=i===14,dry=i===12;
  const C=dry?[180,163,95]:plume?[140,150,80]:i===11?[137,169,80]:[101,148,76];
  for(let j=0;j<(helmetForest?196:plume?86:144);j++){
   const u=r()*2-1,x=256+82*u,y=501-r()*31;
   const w=r()*2-1,dx=w*139+u*22,dy=-(.39+.61*r())*(1-abs(w)*.38)*(plume?316:422);
   const lean=(i===13?-1:1)*28;
   const a=x+dx*.32+lean,b=max(8,y+dy*(1+abs(w)*.75));
   const c=rgb(...C,(.43+r()*.79)*(helmetForest?.81:1)),width=(3+8*r())*(dry?.68:1)*(helmetForest?.48:1);
   p.beginPath();p.moveTo(x-width*.4,y);p.quadraticCurveTo(a-width,b,x+dx,y+dy);
   p.quadraticCurveTo(a+width,b,x+width*.4,y);p.fillStyle=c;p.fill();
  }
  if(plume)for(let i=0;i<13;i++){
   const x=128+238*r(),y=122+163*r(),dir=r()*42+3;
   stem(256,494,x,y,2.5,'#a99561');
   for(let j=0;j<98;j++){
    const q=j/98;
    lance(x+q*dir,y-q*92,(r()-.36)*23,-4-r()*18,1.6+2*r(),rgb(238,217,174,.69+.38*r()));
   }
  }
  const g=p.createLinearGradient(0,260,0,490);
  g.addColorStop(0,'rgba(13,24,12,0)');g.addColorStop(1,'rgba(11,23,12,.69)');
  p.globalCompositeOperation='source-atop';p.fillStyle=g;p.fillRect(0,0,512,512);
 }
 function panicles(){
  // The cream inflorescences of the silvergrass have many separate, soft
  // racemes. Coarser central stalks remain visible after mipmapping.
  for(let j=0;j<5;j++){
   const side=j-2,x0=254+side*15,d=side*77,base=108+r()*145;
   const to=t=>[x0+d*t*t,499-(499-base)*t];
   let prev=to(0);
   for(let k=1;k<=12;k++){
    const here=to(k/12);
    stem(...prev,...here,4-k*.14,k<7?'#948846':'#c7b473');prev=here;
   }
   const [x,y]=prev;
   for(let k=0;k<53;k++){
    const a=k/53,l=58*(1-.73*a),tx=x+d*a*.125,ty=y-a*82;
    const dx=l*(r()*2-1)+5,dy=-l*(.33+.46*r());
    stem(tx,ty,tx+dx,ty+dy,1.5,'#dccc9c');
    for(let f=0;f<10;f++){
     const t=f*.1;
     lance(tx+dx*t,ty+dy*t,dx*.27+(r()-.5)*8,dy*.32-3,1.2+r()*1.8,rgb(230,214,175,.76+.34*r()));
    }
   }
  }
 }
 for(let i=0;i<16;i++){
  p.save();p.translate((i%4)*512,floor(i/4)*512);p.beginPath();p.rect(7,7,498,498);p.clip();p.lineCap='round';
  if(i<=3||i===7||i===8)spray(i);
  else if(i<=6)helmetForest?broadleaf(i):crown(i);
  else if(i===9)frond();
  else if(i===10)broad();
  else if(i===15)panicles();
  else grass(i);
  p.restore();
 }
 // A faint green gutter keeps bilinear filtering soft at cutout edges.
 p.globalCompositeOperation='destination-over';p.fillStyle='rgba(73,104,53,.035)';p.fillRect(0,0,2048,2048);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=helmetForest?8:2;
 return t;
}

function bark(){
 const c=document.createElement('canvas'),p=c.getContext('2d'),r=random(11254);
 c.width=256;c.height=512;
 p.fillStyle=helmetForest?'#756959':'#9e9686';p.fillRect(0,0,256,512);
 for(let j=0;j<6200;j++){
  const x=r()*256,y=r()*512,l=3+135*pow(r(),3);
  p.globalAlpha=.075+r()*.27;p.strokeStyle=r()<.46?'#3a3027':'#eee9dd';
  p.lineWidth=.45+pow(r(),3)*4.5;p.beginPath();
  for(let k=-1;k<2;k++){
   p.moveTo(x,y+512*k);p.quadraticCurveTo(x-3+6*r(),y+512*k+l*.35,x+2*sin(j),y+512*k+l);
  }
  p.stroke();
 }
 for(let j=0;j<85;j++){
  const x=r()*256,y=r()*512;
  p.fillStyle=r()<.6?'#c0c195':'#636841';
  for(let i=0;i<54;i++)p.fillRect(x+r()*15,y+r()*30,1+r()*4,1+r()*4);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 return map;
}

// Use the actual shadowed light in Three's direct-light loop. Its colour
// already accounts for solar altitude, cloud, headlamp falloff and shadows.
// The damp leaf cuticle has a narrower highlight than porous wet bark.
function forestLighting(shader,wet,kind){
 const bark=kind==='bark',shrub=kind==='shrub';
 const response=bark?`
   vec3 irradiance=directLight.color*dotNL;
   float polish=mix(.0028,.013,film);
   float exponent=mix(5.,14.,film);
 `:`
   // Use the projected blade plane for grazing incidence, retaining the smooth
   // volume normal for self-shading and the real shadow map for sun visibility.
   vec3 areaNormal=cross(dFdx(geometryPosition),dFdy(geometryPosition));
   areaNormal*=inversesqrt(max(1.e-17,dot(areaNormal,areaNormal)));
   float areaView=dot(areaNormal,geometryViewDir);
   float facing=dot(areaNormal,directLight.direction)*sign(areaView);
   float areaMask=1.-smoothstep(31.,98.,length(geometryPosition));
   float incidence=mix(dot(geometryNormal,directLight.direction),facing,.32*areaMask);
   float projected=mix(1.,.48+.52*smoothstep(.017,.46,abs(areaView)),areaMask);
   float through=max(-incidence,0.);
   float against=pow(saturate(-dot(geometryViewDir,directLight.direction)),4.);
   float edge=1.-smoothstep(.35,.96,material.specularStrength);
   float rim=max(edge,(1.-NV)*(1.-NV));
   float density=clamp(.62+1.1*material.diffuseColor.g,.56,.94);
   float trans=(.28*through+against*(.042+.18*through+.09*rim))*clearLeaf*density;
   vec3 irradiance=directLight.color*(.082+projected*(.81*max(incidence,0.)+trans*vec3(1.04,.97,.53)));
   float wax=${shrub?'1.0':'.62'};
   #ifdef USE_MAP
    // Pale silvergrass and the dry roadside blades have a matte surface.
    if(vMapUv.y<.25 || (vMapUv.y<.5 && vMapUv.x>.75))wax*=.21;
   #else
    wax*=.21;
   #endif
   float polish=wax*projected*mix(.024,.065,film)*(.41+.59*smoothstep(.018,.16,material.diffuseColor.g));
   float exponent=mix(${shrub?'29.,66.':'17.,44.'},film);
 `;
 const direct=`
   float clearLeaf=1.-forestedSnow;
   float film=forestWet*clearLeaf;
   float NV=saturate(abs(dot(geometryNormal,geometryViewDir)));
   ${response}
   vec3 halfSum=geometryViewDir+directLight.direction;
   vec3 halfway=halfSum*inversesqrt(max(.0001,dot(halfSum,halfSum)));
   float highlight=pow(saturate(dot(geometryNormal,halfway)),exponent);
   float fresnel=1.+.56*pow(1.-NV,4.);
   float detail=1.-smoothstep(34.,117.,length(geometryPosition));
   float gloss=highlight*polish*fresnel*dotNL*detail*clearLeaf;
   reflectedLight.directSpecular+=directLight.color*gloss;
 `;
 shader.uniforms.forestWet=wet;
 shader.fragmentShader='uniform float forestWet;\n'+shader.fragmentShader
  .replace('#include <lights_lambert_pars_fragment>',T.ShaderChunk.lights_lambert_pars_fragment.replace(
   'vec3 irradiance = dotNL * directLight.color;',direct))
  .replace('#include <lights_lambert_fragment>',`
    #include <lights_lambert_fragment>
    // Preserve atlas coverage for thin edge transmission after alpha test.
    material.specularStrength=diffuseColor.a;
  `)
  .replace('reflectedLight.indirectDiffuse + totalEmissiveRadiance',
   'reflectedLight.indirectDiffuse + reflectedLight.directSpecular + totalEmissiveRadiance');
}

// Both colour and depth start with the same *undeformed* world position.
// Wind uses the rider's eye for the distance fade even in the light camera.
// Stems and leaves share the same tree frame, including non-uniform scale.
export function forestWind(shader,viewer,reach){
 Object.assign(shader.uniforms,gustUniforms,{forestEye:viewer,forestReach:reach});
 shader.vertexShader=gustSource+`
   attribute vec2 windProfile;
   uniform vec2 forestEye;
   uniform float forestReach;
 `+shader.vertexShader
  .replace('#include <batching_vertex>',`
   #include <batching_vertex>
   mat4 plantWorld=modelMatrix*instanceMatrix;
   vec3 plantRoot=plantWorld[3].xyz;
   float eyeRange=distance(plantRoot.xz,forestEye);
   vec3 plantDrift=vec3(0.);
   vec3 localBend=vec3(0.);
   if(eyeRange<245.&&windProfile.x>0.){
    mat3 axes=mat3(plantWorld);
    vec3 axisLength2=max(vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2])),vec3(.000001));
    vec3 windPoint=plantRoot+axes*position;
    // Shrinking LODs must not blow sideways when fading into the soil.
    float scaleFade=min(1.,sqrt(min(axisLength2.x,axisLength2.y))*1.6);
    float response=windProfile.x*scaleFade;
    plantDrift=windMotion(plantRoot,windPoint,response,windProfile.y);
    // Invert orthogonal scaled axes without a per-vertex matrix inverse.
    localBend=(plantDrift*axes)/axisLength2;
   }
  `)
  .replace('#include <defaultnormal_vertex>',`
   #include <defaultnormal_vertex>
   vec3 plantNormal=inverseTransformDirection(transformedNormal,viewMatrix);
   transformedNormal=mat3(viewMatrix)*windNormal(plantNormal,plantDrift,windProfile.y);
  `)
  .replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed+=localBend;
   transformed.y-=15.*smoothstep(forestReach*.73,forestReach,eyeRange);
  `);
}

function materials(){
 const map=botany(),cut={map,alphaTest:.34,side:T.DoubleSide};
 const leaf=new T.MeshLambertMaterial({...cut,vertexColors:true});
 const depth=new T.MeshDepthMaterial({...cut,depthPacking:T.RGBADepthPacking});
 const wood=new T.MeshLambertMaterial({map:bark(),vertexColors:true});
 const solidDepth=helmetForest?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}):null;
 const wet={value:0};
 // Lighting uses the gradient of the crown volume, including on the back of a
 // leaf card. Forward-scattered warm light is attenuated by the real shadows.
 const time={value:0},snow={value:0},strength={value:1},reach={value:720},viewer={value:new T.Vector2()};
 // Set a visibility band per instance; reuse one program for shadow, reflection
 // and camera passes. Below the local horizon crowns recede into the terrain.
 const moss=shader=>{
  droneCanopy(shader);
  shader.uniforms.forestedSnow=snow;
  shader.vertexShader='varying vec2 frostFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    frostFace=vec2(clamp(normal.y*.82+.17,0.,1.),dot(position.xz,vec2(5.11,3.7))+position.y*8.);
  `);
  shader.fragmentShader='uniform float forestedSnow;varying vec2 frostFace;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float temper=0.67+.23*sin(frostFace.y)+.1*sin(frostFace.y*6.42);
   float layer=pow(max(frostFace.x,.0),1.72)*temper;
   vec3 baseTint=clamp(diffuseColor.rgb,vec3(.0),vec3(1.));
   vec3 rime=vec3(.73,.82,.88)*(.48+min(.62,.84*sqrt(baseTint.g)+.16*temper));
   diffuseColor.rgb=mix(diffuseColor.rgb,rime,forestedSnow*min(1.,.13+1.16*layer));
  `);
 };
 wood.onBeforeCompile=moss;wood.customProgramCacheKey=()=>'full-wood';
 if(helmetForest){
  wood.bumpMap=wood.map;wood.bumpScale=.0032;
  wood.onBeforeCompile=shader=>{moss(shader);forestLighting(shader,wet,'bark');forestWind(shader,viewer,reach)};
  wood.customProgramCacheKey=()=>'helmet-bark';
  solidDepth.onBeforeCompile=shader=>forestWind(shader,viewer,reach);
  solidDepth.customProgramCacheKey=()=>'helmet-stem-depth';
 }
 for(const m of [leaf,depth]){
  m.shadowSide=T.DoubleSide;

  m.customProgramCacheKey=()=>m===leaf?'ride-leaf':'ride-shadow';
  m.onBeforeCompile=shader=>{
   if(m===leaf)moss(shader);
   if(helmetForest)forestWind(shader,viewer,reach);
   else{
    shader.uniforms.macaoWind=time;
    shader.uniforms.forestReach=reach;shader.uniforms.breezeStrength=strength;shader.uniforms.forestEye=viewer;
    shader.vertexShader='attribute float flex; uniform float macaoWind,breezeStrength,forestReach; uniform vec2 forestEye;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 root = instanceMatrix[3].xyz;
     float fromEye=distance(root.xz,forestEye);
     transformed.y-=15.*smoothstep(forestReach*.73,forestReach,fromEye);
     float gust=dot(root.xz,vec2(.44,.348)) - macaoWind * 1.25;
     float flutter=sin(dot(position,vec3(5.,3.,2.3))+2.2*gust);
     transformed.xz += (1.-smoothstep(112.,207.,fromEye))*breezeStrength*flex*vec2(.75*sin(gust)+.23*flutter,.46*cos(gust*1.4)+.19*flutter);
    `);
   }
   if(m!==leaf)return;
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''));
   if(helmetForest){
    forestLighting(shader,wet,shader.defines?.FOREST_SHRUB?'shrub':'tree');
    return;
   }
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',T.ShaderChunk.lights_lambert_pars_fragment.replace(
     'vec3 irradiance = dotNL * directLight.color;',`
      float forwardGlow=pow(max(0.,-dot(geometryViewDir,directLight.direction)),4.);
      float through=max(0.,-dot(geometryNormal,directLight.direction));
      vec3 irradiance=directLight.color*(.89*dotNL+.105+vec3(.47,.39,.16)*(.36*forwardGlow+through*(.53+.51*forwardGlow)));
     `));
  };
 }
 const shrub=helmetForest?leaf.clone():leaf;
 if(helmetForest){
  shrub.defines={...leaf.defines,FOREST_SHRUB:1};
  shrub.onBeforeCompile=leaf.onBeforeCompile;
  shrub.customProgramCacheKey=()=>'helmet-shrub';
  shrub.color=leaf.color;
 }
 return {leaf,shrub,depth,wood,solidDepth,time,snow,wet,strength,viewer,reach,moss};
}

// Meshes are built once per habit, in prototype coordinates. Colour here is a
// linear-light multiplier; each instance also has an independent tint.
class Shape{
 p=[];n=[];c=[];uv=[];idx=[];flex=[];
 vertex(p,n,u,v,l,f=0,tint=null){
  this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.uv.push(u,v);this.flex.push(f);
  if(tint)this.c.push(l*tint[0],l*tint[1],l*tint[2]);else this.c.push(l,l,l);
 }
 // Curled strip with its base at o. The shape is arched over the chord D.
 spray(tile,o,D,a,width,light,arch=0,sway=.045,roll=0){
  const W=polar(a+PI*.5,width*.5,roll*width*.5);
  const N=polar(a,.48,.77),u=(tile%4)*.25+.0038,v=.7538-floor(tile/4)*.25;
  const bend=helmetForest&&globalThis.palaceStudy&&(tile<=3||tile===8);
  const k=bend?4:helmetForest&&tile>=11?4:arch?3:1,at=this.p.length/3;
  for(let j=0;j<=k;j++){
   const t=j/k;
   for(const h of [-1,1]){
    const p=o.clone().addScaledVector(D,t).addScaledVector(W,h);
    p.y+=arch*4*t*(1-t);
    if(bend){
     const phase=sin(o.x*5.43+o.y*11.72+o.z*8.71+a);
     p.y+=width*(.086*sin(PI*t)+h*.068*t*sin(t*4.19+phase*2.61));
     const turn=t*width*(h*.062*sin(PI*t+phase*2.)+.059*phase);
     p.x+=sin(a)*turn;p.z+=cos(a)*turn;
    }
    const normal=N.clone().addScaledVector(W,h*.95/width);
    normal.y+=t*.32-.16;
    if(bend)normal.y+=.23*sin(o.x*3.+o.z*1.6+t*5.2+h*1.5);
    this.vertex(p,normal.normalize(),u+(h+1)*.1212,v+t*.2424,light*(.48+.65*t),sway*t);
   }
   if(j){
    const i=at+j*2;
    this.idx.push(i-2,i-1,i,i,i-1,i+1);
   }
  }
 }
 // A cutout through a crown, with bent normals and dark under-canopy.
 crown(tile,x,y,z,a,w,h,light,tilt=0){
  const base=this.p.length/3,U=(tile%4)*.25+.0038,V0=.7538-floor(tile/4)*.25;
  if(helmetForest){
   // Bend the cutout around the branch and shade its underside. The same
   // three-dimensional outline appears in the shadow and reflection passes.
   const twist=sin(x*4.17+y*7.43+z*2.72+a);
   if(this.streetCrown===true&&w>1.4){
    // Split billboard intersections into several small, rotated, overlapping
    // lobes. Keep their centre of mass on the original branch endpoint.
    this.streetCrown=2;
    const phase=x*1.47+y*.81-z*3.221+a;
    for(let j=0;j<5;j++){
     const phi=phase+j*2.39996;
     const reach=j===0?0:.198+.064*sin(4.75*phi);
     const ratio=j===0?.651:.45+.066*sin(phase+j*4.2);
     const A=a+(j===0?0:1.11*j+.41*twist);
     const X=x+w*reach*sin(phi);
     const Z=z+w*reach*cos(phi);
     const Y=y+h*(j===0?.004:.211*sin(phi*2.17));
     const l=light*(.862+.087*cos(phi*2.)+.109*(Y-y)/h);
     this.crown(4+(tile+j-4)%3,X,Y,Z,A,w*ratio,h*ratio,l,tilt*.65+.46*cos(phi));
    }
    this.streetCrown=true;
    return;
   }
   if(this.streetCrown){
    // Rounded volumes with a saddle-shaped rim. Each layer uses an independent
    // offset and rotation so backlit folds do not fall on the same hard line.
    const outward=polar(a+PI*.5,1,0),side=polar(a,1,0);
    const phase=x*.91+z*3.7+y*.87+a;
    const c=cos(tilt),s=sin(tilt),step=2;
    for(let j=0;j<=step;j++)for(let i=0;i<=step;i++){
     const u=2*i/step-1,t=2*j/step-1;
     const hatch=cos(4.3*u+2.15*t+phase);
     const bend=(u*u+.82*t*t)*.083;
     const du=hatch*.028+.069*twist*t;
     const dv=.074*twist*u-.094*u*u+.03*sin(5.2*t+phase);
     const p=new V(x,y,z).addScaledVector(side,w*(u*.48+du));
     p.addScaledVector(outward,h*(t*.47*s+.12-bend+.038*twist*hatch));
     p.y+=h*(t*.47*c+dv);
     const n=side.clone().multiplyScalar(u*.78+.132*hatch).addScaledVector(outward,.57+.21*twist+.22*t*s);
     n.y=.59+.46*t-.19*u*twist+.073*hatch;
     const value=light*(.82+.215*t+.113*u*twist+.072*hatch);
     this.vertex(p,n.normalize(),U+(u+1)*.1212,V0+(t+1)*.1212,value,.023*(t+1));
     if(i&&j){const k=base+j*(step+1)+i;this.idx.push(k-step-2,k-step-1,k-1,k-1,k-step-1,k)}
    }
    return;
   }
   for(let t=-1;t<=1;t++)for(let u=-1;u<=1;u++){
    const bend=(u*u+.72*t*t)*.14,depth=w*(.14-bend);
    const p=new V(x,y,z).add(polar(a,u*w*.5,h*(t*.48*cos(tilt)-.086*u*u+.09*u*twist)));
    p.add(polar(a+PI*.5,t*h*.5*sin(tilt)+depth,0));
    const n=polar(a,.68*u,.52+.61*t).add(polar(a+PI*.5,.43-.33*bend,0));
    this.vertex(p,n.normalize(),U+(u+1)*.1212,V0+(t+1)*.1212,light*(.81+.36*t+.1*u*twist),.024*(t+1));
    if(u>-1&&t>-1){
     const i=base+(t+1)*3+u+1;
     this.idx.push(i-4,i-3,i-1,i-1,i-3,i);
    }
   }
   return;
  }
  for(const t of [-1,1])for(const u of [-1,1]){
   const side=polar(a,u*w*.5,0),rise=polar(a+PI*.5,t*h*.5*sin(tilt),t*h*.5*cos(tilt));
   const p=new V(x,y,z).add(side).add(rise);
   const n=polar(a,u*.66,.74+.67*t*cos(tilt)).addScaledVector(rise,.37/h);
   this.vertex(p,n.normalize(),U+(u+1)*.1212,V0+(t+1)*.1212,light*(.79+.37*t),.026*(t+1));
  }
  this.idx.push(base,base+1,base+2,base+2,base+1,base+3);
 }
 // Tapered branch, tapered bamboo culm or flared buttress. A fixed seam and
 // continuous texture coordinates keep the bark running along the grain.
 twig(path,radii,n,l,tint=[1,1,1]){
  const start=this.p.length/3;
  let along=0;
  for(let j=0;j<path.length;j++){
   const p=path[j],axis=path[min(j+1,path.length-1)].clone().sub(path[max(0,j-1)]).normalize();
   const A=(abs(axis.x)<.94?new V(1,0,0):new V(0,0,1)).cross(axis).normalize(),B=axis.clone().cross(A);
   if(j)along+=p.distanceTo(path[j-1]);
   for(let k=0;k<=n;k++){
    const a=k*TAU/n,N=A.clone().multiplyScalar(cos(a)).addScaledVector(B,sin(a));
    this.vertex(p.clone().addScaledVector(N,radii[j]*(1+.072*sin(k*2.6))),N,k/n,along*.58,
     l*(.46+.54*clamp(p.y*.59+.14))*(.89+.13*cos(3*a)),0,tint);
    if(j&&k){
     const i=start+(n+1)*j+k;
     this.idx.push(i-n-2,i-n-1,i-1,i-1,i-n-1,i);
    }
   }
  }
 }
 geometry(blade=0){
  if(!this.idx.length)return null;
  const g=new T.BufferGeometry();
  for(const [key,size,values] of [['position',3,this.p],['normal',3,this.n],['uv',2,this.uv],['color',3,this.c],['flex',1,this.flex]]){
   g.setAttribute(key,new T.Float32BufferAttribute(values,size));
  }
  if(helmetForest){
   // Two bytes per prototype vertex. Trunk and branches share a continuous
   // bend profile; only the unsupported tips add extra leaf flutter.
   const profile=new Uint8Array(this.flex.length*2);
   for(let j=0;j<this.flex.length;j++){
    const y=max(0,this.p[3*j+1]),f=this.flex[j];
    let weight;
    if(blade===1){
     const height=clamp(y/1.41);
     weight=height*(.25+.63*height)+min(.25,2.1*f)*clamp(y*3);
    }else if(blade>0){
     weight=clamp(y*.55)*.69+min(.3,3.9*f)*clamp(y*3);
    }else{
     const h=clamp((y-.41)/9.2);
     const radial=clamp(Math.hypot(this.p[j*3],this.p[j*3+2])*.29);
     weight=.78*h*h+.18*radial*clamp((y-1)*.33)+min(.27,3.4*f)*clamp(y*.55);
    }
    profile[2*j]=Math.round(255*clamp(weight));profile[2*j+1]=Math.round(blade*255);
   }
   g.setAttribute('windProfile',new T.Uint8BufferAttribute(profile,2,true));
  }
  g.setIndex(this.idx);g.computeBoundingSphere();return g;
 }
}

function tree(seed,close){
 const r=random(seed),leaf=new Shape(),wood=new Shape(),silhouette=new Shape();
 const bend=r()*TAU,lean=.48+r()*1.05,spread=.79+r()*.34,crown=4+seed%3;
 const trunk=(y)=>polar(bend,lean*pow(max(0,y)/8,1.44),y).add(polar(bend+.9,sin(y*1.27)*.16,0));
 const barkTint=seed%2?[.83,.85,.66]:[.85,.74,.63];
 wood.twig([-.68,.19,1.56,3.41,5.4,7.75].map(trunk),[.39,.24,.154,.126,.089,.029],close?8:5,.66,barkTint);
 if(close)for(let i=0;i<5;i++){
  const d=i*TAU/5;
  wood.twig([trunk(.61),polar(d,.32,.044),polar(d,.78,-.31)],[.135,.139,.043],4,.59,barkTint);
 }
 const boughs=close?10:7;
 for(let i=0;i<boughs;i++){
  const a=2.4*i+r()*.55,t=i/(boughs-1);
  const base=trunk(2.12+4.91*t+r()*.43);
  const d=(1.56+1.22*r())*spread*(1-.61*t*t),reach=1.54+r()*1.25;
  const elbow=base.clone().add(polar(a-.18,d*.44,reach*.3));
  const top=base.clone().add(polar(a,d,reach));
  wood.twig([base,elbow,top],[.099-.053*t,.058-.028*t,.023],close?5:3,.61,barkTint);
  // Irregular interleaved crowns, from long lower laterals to short leaders.
  const size=(2.86+1.89*r())*spread;
  const l=.72+.27*t+.18*r();
  for(let j=0;j<(close?2:3);j++){
   const tilt=(r()-.48)*1.23;
   leaf.crown(crown,top.x,top.y+.35,top.z,a+1.19*j,size,size*.73,l,tilt);
   if(j<2)silhouette.crown(crown,top.x,top.y+(close?.58:.35),top.z,a+1.19*j,size*(close?1.11:1),size*(close?.87:.73),l,tilt);
  }
  if(!close)continue;
  for(let q=-1;q<=1;q++){
   const to=a+q*(.57+.57*r()),start=elbow.clone().lerp(top,q?.32:.75);
   const tip=start.clone().add(polar(to,.95+r()*1.11,.77+r()*1.11));
   if(q)wood.twig([start,tip],[.041,.008],3,.67,barkTint);
   for(let j=0;j<3;j++){
    const angle=to+(j-1)*1.9+.32*r(),o=tip.clone().lerp(start,j?.22:.85);
    const D=polar(angle,.53+1.01*r(),.27+1.18*r());
    leaf.spray((seed+j)%4,o,D,angle,1.26+r(),l*(.78+r()*.46),j===1?.17:0,.083,(r()-.5)*.75);
   }
  }
 }
 const distantWood=new Shape();
 distantWood.twig([trunk(-.68),trunk(4.2)],[.21,.087],3,.53,barkTint);
 const scaffold=wood.geometry();
 return [leaf.geometry(),scaffold,silhouette.geometry(),helmetForest?scaffold:distantWood.geometry()];
}
function grove(seed,mid){
 const leaf=new Shape(),r=random(seed),tile=4+seed%3;
 // Different lateral lobes share an irregular, shallow canopy. Staggering
 // their heights and centres breaks the repeated round treetops on ridges.
 for(let i=0;i<3;i++){
  const a=i*2.29+.56*r(),d=.43+1.02*r();
  leaf.crown(4+(i+seed)%3,d*sin(a),4.7+1.46*r(),d*cos(a),a,9.4+2.25*r(),5.24+1.32*r(),.79+.18*r(),(r()-.58)*1.13);
 }
 // Oblique cap is important to drivers looking down into the ravine.
 leaf.crown(tile,.18,6.32,-.11,.71,10.45,8.87,.95,1.29);
 if(mid){
  for(let i=0;i<9;i++){
   const a=i*2.4,radius=r()*3.49;
   leaf.crown(4+floor(3*r()),sin(a)*radius,5.38+r()*2.23,cos(a)*radius,r()*PI,4.73+2.45*r(),2.97+1.63*r(),.72+r()*.37,(r()-.51)*2);
  }
  const wood=new Shape();wood.twig([new V(0,-1,0),new V(.32,5.27,-.11)],[.21,.09],4,.47);
  return [leaf.geometry(),wood.geometry()];
 }
 // Distant canopy skirts ground the two intersecting ridge planes.
 for(const a of [.28,1.88])leaf.crown(tile,0,2.24,0,a,6.92,6.88,.69,.04);
 return [leaf.geometry()];
}

// A forked bamboo thicket with culm nodes, lanceolate shoots and low dry sheaths.
function bamboo(seed){
 const r=random(seed),leaf=new Shape(),wood=new Shape();
 for(let i=0;i<7;i++){
  const a=i*2.4+r(),o=polar(a,r()*.81,0),d=.26+1.23*r(),h=5.8+r()*4;
  const stalk=t=>o.clone().add(polar(a,d*(t*.51+t*t*.49),t*h));
  const size=.035+.028*r(),tint=[.52+.31*r(),.87,.37];
  wood.twig([stalk(-.17),stalk(.34),stalk(.65),stalk(.85),stalk(1)],[size,size*.84,size*.61,size*.36,.009],5,1,tint);
  for(let j=1;j<15;j++){
   const t=j/15,A=stalk(t),B=stalk(t+.003),R=size*(1.16-.71*t);
   if(t<.8)wood.twig([A,B],[R,R],5,1.38,tint);
   if(j<5&&r()>.1)continue;
   const to=a+2.41*j,span=(.76+r()*.87)*(1.44-.74*t);
   const b=polar(to,span,.42+r()*.52);
   leaf.spray(7,A,b,to,1.5*span,.85+.31*t,.26,.113,(r()-.5)*.77);
   leaf.spray(7,A.clone().addScaledVector(b,.37),polar(to+1,.69,.71),to+1,1.41,1.03,.22,.097,.39);
  }
  leaf.spray(7,stalk(.84),polar(a,1.26,1.82),a,1.9,1.21,.41,.13);
 }
 return [leaf.geometry(),wood.geometry()];
}
function scrub(seed){
 const r=random(seed),g=new Shape();
 for(let j=0;j<13;j++){
  const a=r()*TAU,b=.14+.83*r(),o=polar(a,.18*r(),-.13);
  g.spray(j%3===1?8:seed%4,o,polar(a,b,.56+r()*.72),a,.83+.63*r(),.73+.43*r(),j<4?.18:0,.053,r()-.5);
 }
 return [g.geometry(.45)];
}
function fern(seed){
 const r=random(seed),g=new Shape();
 for(let j=0;j<10;j++){
  const a=j*2.4+.45*r(),b=j<7?.47+.48*r():.21+.35*r();
  g.spray(9,new V(0,-.065,0),polar(a,b,(1-b)*(.69+.41*r())),a,.34+.39*r(),.76+.62*r(),.12+.14*r(),.056,.49*(r()-.5));
 }
 if(seed%2===0)g.spray(10,new V(0,-.064,0),polar(0,.24,1.14),2.1,.94,.88,.14,.048);
 return [g.geometry(.45)];
}
function tussock(seed,reed){
 const r=random(seed),g=new Shape();
 for(let j=0;j<(reed?6:4);j++){
  const a=j*2.4+r()*.42,o=polar(a,.07*r(),-.18);
  const tile=reed&&j%3===0?14:seed%3===0&&j%2?12:(j%2?13:11);
  const h=(.74+.35*r())*(tile===14?1.37:1);
  g.spray(tile,o,polar(a,.24+r()*.22,h),a,.99+.51*r(),.78+.36*r(),j===1?.085:0,reed?.11:.057,.16*(r()-.5));
 }
 if(reed)for(let i=0;i<3;i++){
  const a=i*2.4+.6*r(),h=.86+.62*r();
  g.spray(15,polar(a,.07,-.16),polar(a,.22+.21*r(),h),a,.56,.94+.25*r(),.095,.107);
 }
 return [g.geometry(1)];
}

// Individual curved blades and fine winnowed tips break up the very nearest
// verge. Their two-sided blade normals blend into the larger tussocks.
function blades(seed){
 const g=new Shape(),r=random(seed);
 for(let i=0;i<21;i++){
  const a=r()*TAU,o=polar(a,.085*r(),-.087),W=polar(a+1.57,.008+r()*.017,0);
  const h=.25+.67*r(),d=.14+r()*.39,l=.47+.54*r();
  const N=polar(a,.43,.9),b=g.p.length/3;
  for(let j=0;j<4;j++){
   const t=j/3,p=o.clone().add(polar(a,d*t*t,h*(1.55*t-.72*t*t)));
   const w=1-t*.97,light=l*(.24+.9*t);
   for(const s of [-1,1])g.vertex(p.clone().addScaledVector(W,s*w),N,.44,.39,light,t*t*.066);
   if(j){
    const q=b+j*2;g.idx.push(q-2,q-1,q,q,q-1,q+1);
   }
  }
 }
 return [g.geometry(1)];
}

const mottling=(x,z)=>.49+.16*sin(.114*x+.041*z)+.22*cos(.079*z-.047*x)+.11*sin(x*.358+.29*z);
// Smooth spatial fields organise stands, wind exposure, colour and age on
// independent scales. A curved domain keeps patches off the sampling grid.
function cover(x,z){
 const i=floor(x),j=floor(z),u=x-i,v=z-j;
 function hash(a,b){
  let k=Math.imul(a,73856093)^Math.imul(b,19349663);
  k=Math.imul(k^(k>>>16),0x27d4eb2d);return ((k^(k>>>15))>>>0)/4294967296;
 }
 const a=u*u*(3-2*u),b=v*v*(3-2*v);
 return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);
}
function clearing(s,d,pad=0){
 if(d<4.5-pad||d>30+pad||s<302||s>368)return false;
 const x=max(0,min(25.43,d-4.57));
 return abs(s-(333.7+.54*x))<3.25+6.3*Math.exp(-x*.43)+pad;
}
function palette(r,x,z,field){
 const u=mottling(x,z),q=.53+.35*u+r()*.42;
 const green=.95+.14*r(),red=.7+.38*u+.32*r(),blue=.78+.61*r()-.14*u;
 return field?[red*q*1.12,green*q,blue*q*.89]:[red*q,green*q,blue*q];
}

export {Shape,materials,tree,grove,bamboo,scrub,fern,tussock,blades,random,mottling,cover,palette,clearing};
