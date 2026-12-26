// Route-wide north coast material. All damage is seeded in the road frame. RGB are
// separate coverage maps (cracking, repair mix, recent sealing), not albedo.
import * as T from '../vendor/three.module.min.js';

export function makeWear(){
 let seed=0x55c6d04;
 const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 const range=(a,b)=>a+rand()*(b-a);
 const tile=document.createElement('canvas');
 tile.width=1024;tile.height=4096;
 const c=tile.getContext('2d');
 c.fillStyle='black';c.fillRect(0,0,tile.width,tile.height);
 c.scale(64,64);c.translate(8,0);
 c.lineCap='round';c.lineJoin='round';c.globalCompositeOperation='lighter';
 function line(p,w,ink){
  c.strokeStyle=ink;c.lineWidth=w;c.stroke(p);
 }
 // Form a self-affine crack by splitting segments with progressively smaller
 // lateral offsets. The small shoulders lose stone before the dark core.
 function fracture(x,z,a,reach,w,n,seal){
  const p=new Path2D(); p.moveTo(x,z);
  function branch(x,z,xx,zz){
   const dx=xx-x,dz=zz-z;
   if(dx*dx+dz*dz<.0012){p.lineTo(xx,zz);return}
   const drift=range(-.30,.30);
   const m=(x+xx)*.5+dz*drift,l=(z+zz)*.5-dx*drift;
   branch(x,z,m,l);branch(m,l,xx,zz);
  }
  let d=0,dir=a;
  while(d<reach){
   const k=range(.14,.42);
   dir+=range(-.58,.58)+(a-dir)*.26;
   const xx=x+Math.sin(dir)*k,zz=z+Math.cos(dir)*k;
   branch(x,z,xx,zz);
   if(n>0&&rand()<.25){
    fracture(xx,zz,dir+range(.6,1.5)*(rand()>.5?1:-1),range(.19,1.12),w*.61,n-1,false);
   }
   x=xx;z=zz;d+=k;
  }
  line(p,w*4.5,'#1e0000');line(p,w*1.8,'#390000');line(p,w,'#c00000');
  if(seal)line(p,w*1.9,'#0000c4');
 }
 // Saw-cut utility patch with chipped edges. The bond line may be wider
 // than the original crack, according to the repair technique.
 function patch(x,z,w,h,angle){
  c.save();c.translate(x,z);c.rotate(angle);
  const p=new Path2D();
  p.moveTo(-w/2,-h/2);
  const path=[[w/2,-h/2],[w/2,h/2],[-w/2,h/2],[-w/2,-h/2]];
  let lastX=-w/2,lastZ=-h/2;
  for(const [xx,zz] of path){
    const count=Math.ceil(Math.hypot(xx-lastX,zz-lastZ)*17);
    for(let k=1;k<=count;k++)p.lineTo(lastX+(xx-lastX)*k/count+range(-.012,.012),
      lastZ+(zz-lastZ)*k/count+range(-.012,.012));
    lastX=xx;lastZ=zz;
  }
  p.closePath();
  c.fillStyle='rgb(0,'+Math.floor(range(140,245))+',0)';c.fill(p);
  line(p,.069,'#2e0016');line(p,.021,'#8700c0');c.restore();
  if(rand()<.61)fracture(x-w*.5,z+h*.5,range(-.9,.85),range(.38,2.2),.015,1,false);
 }
 for(const s of [-1,1]){
  for(let i=0;i<12;i++){
   const z=i*5+range(1.8,5.3);
   fracture(s*range(1.2,7.3),z,range(-.49,.65),range(1.3,5.4),range(.012,.036),1,rand()>.69);
   if(i%4===1)fracture(s*range(1,3),z+2.3,s*range(1.02,2.04),range(2.5,5.3),range(.013,.032),2,rand()>.66);
  }
  for(let i=0;i<3;i++)patch(s*range(2.,6.3),i*20+range(4.5,16),range(.64,1.7),range(1.95,6.8),range(-.055,.09));
 }
 const tex=new T.CanvasTexture(tile);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.anisotropy=12;tex.flipY=false;
 return tex;
}

// Analytic expanding capillary rings. The second lattice is rotated and
// uses a different drop interval. Both damp with camera footprint.
export const tarFns=`
 uniform sampler2D cineWear;
 varying vec2 roadSpan;
 uniform float beam;
 uniform vec3 carPos,carDir;
 vec2 impact(vec2 p,float time,float span){
   vec2 cell=floor(p);
   vec3 h=fract(cell.xyx*vec3(.1093,.1317,.1279));
   h+=dot(h,h.zyx+17.13);
   h=fract((h.xxy+h.zyz)*h.zyx);
   vec2 d=fract(p)-.5-(h.xy-.5)*.21;
   float age=fract(time+h.z);
   float r=length(d);
   float dist=r-.365*age;
   float rim=sin(dist*92.)*exp(-dist*dist*520.);
   float strength=smoothstep(.0,.08,age)*(1.-age)*(1.-smoothstep(.009,.043,span));
   return d/max(.0001,r)*strength*rim;
 }
`;

export const patina=`
 // Lane centre varies with the shoulder and number of lanes. The two
 // worn bands of each heavy axle track along that lane, not the divider.
 // Under cover keep dry axle wear, reserve the liquid layer for open road.
 float ck=1.-step(.5,local);
 float filmCoverage=0.,fractureC=0.,freshC=0.,tarBead=0.;
 float spotFoot=length(fwidth(P));
 vec2 pulseC=vec2(0.);
 if(ck>0.){
  float doubleLane=smoothstep(6.15,7.39,hw);
  float wheelCentre=mix(hw*.5-.28,mix(hw*.303,hw*.742,step(hw*.52,r)),doubleLane);
  float track=abs(abs(r-wheelCentre+.19*(roller.g-.51)+.095*(noiseB.r-.5))-.895);
  float ruts=(1.-smoothstep(.048,.476,track))*(.62+.28*roller.b+.148*noiseA.r);
  float slip=(1.-smoothstep(.061,.24,track))*ruts;
  // Independent distress pattern per side. Vary the scale of successive
  // lengths without rotating the longitudinal fatigue cracks across lanes.
  float run=m+3.41+step(x,0.)*21.31;
  vec3 rnd=jpHash(floor(run/64.)+58.);
  vec2 stamp=vec2(x*(.88+.061*rnd.y)+.96*(rnd.z-.5),mod(run,64.));
  stamp+=vec2(.20,.27)*(noiseB.rg-.5)+.023*(noiseA.rg-.5);
  vec2 uv=vec2(.5,0.)+stamp*vec2(.0625,.015625);
  vec2 roadDx=dFdx(roadUV)*vec2(.057,.015625),roadDy=dFdy(roadUV)*vec2(.057,.015625);
  float valid=ck*(1.-.74*bridgeZone)*(1.-.62*sunken)*bandM(stamp.y,1.,63.)*smoothstep(.17,.87,border)*smoothstep(.5,1.1,r);
  vec3 ageing=textureGrad(cineWear,uv,roadDx,roadDy).rgb*valid;
  fractureC=clamp(1.33*ageing.r,0.,1.)*closeSeal;
  freshC=ageing.g*(1.-smoothstep(.24,1.18,footprint));
  tarBead=ageing.b*closeSeal;
  float tyreShade=ck*(.172*ruts+.064*slip);
  float grind=clamp(1.+.63*(roller.g-.5)+.27*(noiseB.r-.47)+.21*(noiseA.r-.51),.7,1.23);
  float sandLoss=clamp(.22*(sand-.11)+.63*aggregate,-.064,.125)*closeGrain;
  float streak=texture2D(grit,vec2(x*.247,m*.018)).g-.5;
  float gravel=clamp(1.+.44*streak+.14*(chip.g-.12)+.4*sandLoss,.77,1.21);
  c*=mix(1.,grind*gravel,ck)*(1.-tyreShade);
  c*=1.-freshC*.36-.49*fractureC-.21*tarBead;
  c*=1.-ck*.27*gritEdge;
  path=mix(path,ruts,ck);polish=mix(polish,slip,ck);
  coal=max(coal,tarBead);
  tear=max(tear,fractureC);
  repair=max(repair,freshC);
  relief+=ck*(.0057*aggregate+.0029*(sand-.11)-.0057*ruts)
         +.0016*freshC-.0034*fractureC+.003*tarBead;
  // Standing water in depressions and drainage margins, separated from
  // the much rougher damp binder. The waterline is broken by exposed chip.
  vec3 poolField=texture2D(grit,roadUV*vec2(.099,.036)).rgb;
  float hollow=.40*poolField.g+.26*roller.g+.245*noiseA.r+.095*noiseB.b
              +.185*ruts+.22*gritEdge+.11*fractureC-.035*freshC;
  hollow-=.217*aggregate+.032*(noiseA.g-.5);
  float level=.88-.268*wet;
  float pool=smoothstep(level-.038,level+.035,hollow)*(1.-sunken)
            *(1.-.43*bridgeZone)*(1.-.91*max(drainN,jointMetal));
  filmCoverage=pool*ck*smoothstep(.24,.93,wet);
  pocket=mix(pocket,.07+.92*pool,ck);
  wetMix=mix(wetMix,smoothstep(.025,.93,wet)*(.48+.18*ruts+.31*pool)*(1.-sunken),ck);
  if(rain>.01&&filmCoverage>.05&&spotFoot<.043){
   vec2 uvRain=roadUV*3.07;
   pulseC=(impact(uvRain,clockT*1.89,spotFoot)
          +impact(mat2(.8,-.6,.6,.8)*uvRain*.83,clockT*1.47,spotFoot))
          *(.084*rain*filmCoverage);
  }
 }
`;

export const pigment=`
 float abrasionC=clamp((.68*noiseA.r+.32*roller.b-.49)*1.24+.48*aggregate+.23*(sand-.11),-.38,.28);
 wear*=1.+ck*(min(0.,abrasionC)-.33*fractureC-.19*tarBead-.09*polish);
`;

export function wetLayer(s){
 // Work inside the existing Three clearcoat model, including the actual
 // shadow lookup and mirror-camera projection. Never add a second sky ray.
 s.fragmentShader=s.fragmentShader
  .replace('float tarFilm=smoothstep(.09,.80,tarSaturation)*(.55+.45*tarPool);',`
   float tarFilm=smoothstep(.09,.80,tarSaturation)*(.55+.45*tarPool);
   tarPool=mix(tarPool,filmCoverage,ck);
   tarFilm=mix(tarFilm,tarSaturation,ck);`)
  .replace('float liquidCoat=.275-.185*tarPool+.024*rain;',`
   float liquidCoat=mix(.275-.185*tarPool+.024*rain,.331-.271*tarPool+.012*rain,ck);`)
  .replace('if(rain*tarFilm*tarPool>.01&&tarDistance<30.){',`
   if(ck>.01){
    vec2 waterTilt=pulseC+filmCoverage*(.009+.027*rain)*(noiseA.rg-.5);
    clearcoatNormal=normalize(clearcoatNormal+mat3(viewMatrix)*vec3(waterTilt.x,0.,waterTilt.y));
   }else if(rain*tarFilm*tarPool>.01&&tarDistance<30.){`)
  .replace('#include <opaque_fragment>',`
   // Retroreflective glass beads return a little of the lamp's irradiance
   // toward the cab, but only in the projected front beam, on road paint.
   if(beam>.5&&paint>.01&&ck>.01){
    vec3 relC=P-carPos;
    float reachC=dot(carDir,relC);
    float lateralC=abs(dot(vec2(-carDir.z,carDir.x),relC.xz));
    float falloff=bandM(reachC,.8,66.)*(1.-smoothstep(.6,1.,lateralC/(.261*max(reachC,0.)+1.31)));
    float flux=falloff*paint*ck/(1.+.0029*reachC*reachC);
    outgoingLight+=diffuseColor.rgb*(.49+.32*noiseA.r)*flux*(1.-.6*wetMix);
   }
   #include <opaque_fragment>`);
}

// Local prism geometry is shared by every marker. Keep cell lists on the
// CPU and upload one neighbourhood only when crossing a 160 m cell boundary.
export function addStuds(road,g,U,gaps,positions,crossing){
 const stride=160,station=g.stations,stop=station.at(-1);
 const cells=new Map(),matrix=new T.Matrix4(),white=new T.Color(0xf3faf9),amber=new T.Color(0xffbb36);
 let peak=0,total=0;
 const key=(x,z)=>x*65536+z;
 const closed=new Uint8Array(station.length);
 for(const i of g.signals)closed.fill(1,Math.max(0,i-3),i+4);
 for(const {start,end} of g.tunnels)closed.fill(1,Math.max(0,start-1),end+2);
 for(let i=0,m=7.4;m<stop-.2;m+=10){
  while(i+1<station.length&&station[i+1]<m)i++;
  if(!g.route[i+1]||closed[i]||closed[i+1]||gaps[i].some(Boolean)||gaps[i+1].some(Boolean))continue;
  if(Math.min(Math.abs(crossing[i]),Math.abs(crossing[i+1]))<5.6||g.mileage[i+1]>135282)continue;
  const width=Math.min(g.widths[i],g.widths[i+1]);
  const narrow=width<15.2;
  if(narrow&&(width<8.2||Math.max(g.widths[i],g.widths[i+1])>13.9||Math.max(g.divider[i],g.divider[i+1])>1.5
    ||(m>77819&&m<82911)||(m>99019&&m<99741)))continue;
  const [x,y,z]=g.route[i],q=g.route[i+1],dx=q[0]-x,dz=q[2]-z;
  const span=Math.hypot(dx,dz);
  if(span<.05)continue;
  const t=(m-station[i])/(station[i+1]-station[i]);
  // Fit each position to the very same triangle split as the road mesh.
  for(const side of narrow?[1]:[-1,1]){
   const j=i*9+(side>0?3:0),p=narrow?0:side>0?.52:.48;
   const interp=k=>{
    const a=positions[j+k],b=positions[j+3+k],c=positions[j+9+k],d=positions[j+12+k];
    return p+t<=1?a+(b-a)*p+(c-a)*t:d+(c-d)*(1-p)+(b-d)*(1-t);
   };
   const px=interp(0),py=interp(1),pz=interp(2),sx=dx/span,sz=dz/span;
   matrix.set(sz,0,sx,px, 0,1,(q[1]-y)/span,py, -sx,0,sz,pz, 0,0,0,1);
   const k=key(Math.floor(px/stride),Math.floor(pz/stride));
   if(!cells.has(k))cells.set(k,{world:[],color:[]});
   const cell=cells.get(k);
   matrix.toArray(cell.world,cell.world.length);
   (narrow?amber:white).toArray(cell.color,cell.color.length);
   peak=Math.max(peak,cell.world.length/16);total++;
  }
 }
 if(!total)return;
 const pts=[],rgb=[],indices=[],facets=[];
 const base=new T.Color(0x52504a),lip=new T.Color(0x7c7871),glass=new T.Color(0xc1cbc8);
 function quad(a,b,c,d,color,reflect=0){
  const j=pts.length/3;
  for(const point of [a,b,c,d]){
   pts.push(...point);rgb.push(color.r,color.g,color.b);facets.push(reflect);
  }
  indices.push(j,j+1,j+2,j+2,j+3,j);
 }
 const front=[[-.06,.0018,-.055],[.06,.0018,-.055],[.049,.024,-.031],[-.049,.024,-.031]];
 const back=front.map(([x,y,z])=>[x,y,-z]);
 quad(...front,base);quad(...back,base);
 quad(front[0],front[3],back[3],back[0],base);
 quad(front[1],front[2],back[2],back[1],base);
 quad(front[3],front[2],back[2],back[3],lip);
 for(const s of [-1,1])for(const u of [-.023,.023])quad(
  [u-.021,.006,.053*s],[u+.021,.006,.053*s],[u+.021,.021,.036*s],[u-.021,.021,.036*s],glass,1);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setAttribute('prism',new T.Float32BufferAttribute(facets,1));
 geo.setIndex(indices);geo.computeVertexNormals();
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.15,side:T.DoubleSide});
 material.customProgramCacheKey=()=>'tw2-prisms-2';
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  const varying='varying float prismMask;varying vec3 reflectorPt;\n';
  s.vertexShader=varying+'attribute float prism;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nprismMask=prism;reflectorPt=(instanceMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=varying+'uniform vec3 carPos,carDir;uniform float beam,wet;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 vectorToMarker=reflectorPt-carPos;
   float forward=dot(carDir,vectorToMarker);
   float lateral=abs(dot(vectorToMarker.xz,vec2(-carDir.z,carDir.x)));
   float returnCone=smoothstep(1.,8.,forward)*(1.-smoothstep(36.,73.,forward));
   returnCone*=1.-smoothstep(.62,1.,lateral/(1.39+.304*max(0.,forward)));
   outgoingLight+=diffuseColor.rgb*prismMask*beam*returnCone*7.4*(1.-.45*wet);
   #include <opaque_fragment>`);
 };
 const mesh=new T.InstancedMesh(geo,material,9*peak);
 mesh.setColorAt(0,white);mesh.count=0;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
 mesh.name='台2線・嵌地反光路釘';mesh.receiveShadow=true;
 road.add(mesh);
 let previous=null;
 g.cineStudCount=total;
 g.streamStuds=position=>{
  const x=Math.floor(position.x/stride),z=Math.floor(position.z/stride);
  const here=key(x,z);
  if(here===previous)return;
  previous=here;
  let count=0;
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
   const cell=cells.get(key(i,j));if(!cell)continue;
   mesh.instanceMatrix.array.set(cell.world,count*16);
   mesh.instanceColor.array.set(cell.color,count*3);
   count+=cell.world.length/16;
  }
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  mesh.count=count;mesh.visible=count>0;
 };
}
