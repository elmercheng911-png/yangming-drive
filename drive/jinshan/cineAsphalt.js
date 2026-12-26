import {tarFns,wetLayer,makeWear} from '../coast/cineTar.js';
import {cineLamps} from '../coast/cineLamps.js';
import {palaceSurface} from './palaceSurface.js';
import * as T from '../vendor/three.module.min.js';

// Keep the route's metric paint, aggregate, drainage and cobble shaders.
// Import the same rain kernel as the coast. The extra roadSpan vertex
// input there contains bridge and tunnel metadata only used by the coast.
const filmFunctions=tarFns.replace('varying vec2 roadSpan;','').replace('uniform vec3 carPos,carDir;','')+`
 float bandM(float coord,float startM,float endM){
   return smoothstep(startM-.8,startM+.8,coord)*(1.-smoothstep(endM-.8,endM+.8,coord));
 }
`;
const surface=`
  vec3 P=W,noiseA=t;
  // vLane.z=7 marks the Wanli bore, not its lighted approaches.
  float dryBore=(vLane.z>6.5&&vLane.z<7.5)?1.:0.;
  float ck=(!east&&metres>32539.)?0.:1.;
  float wetMix=wet*(1.-dryBore),filmCoverage=0.;
  vec2 pulseC=vec2(0.);
  float spotFoot=length(fwidth(W));
  vec2 wearDx=dFdx(roadCoord)*vec2(.060,.015625);
  vec2 wearDy=dFdy(roadCoord)*vec2(.060,.015625);
  float runoff=0.,gradeC=0.;
  vec3 patchC=vec3(0.);
  // Respect the stone-paved market at the end of the route.
  if(ck>.0){
    float wide=smoothstep(5.2,6.8,vLane.y);
    float centre=mix(vLane.y*.477,mix(vLane.y*.25,vLane.y*.75,step(vLane.y*.5,band)),wide);
    float rut=abs(abs(band-centre+.07*(t2.g-.5)+.027*(t.r-.5))-.83);
    float rubber=(1.-smoothstep(.055,.41,rut))*(.66+.32*t2.r);
    float coarse=clamp(.49*(t.r-.5)+.30*(t2.g-.55)+1.41*(grain0.g-.102),-.26,.21);
    runoff=(1.-smoothstep(.07,.57,edge))*smoothstep(.044,.113,edge);
    // Road-aligned, non-repeating seal and patch lengths. Match mip
    // footprints even where consecutive 64 metre sections change phase.
    float along=metres+step(across,0.)*21.31;
    float panel=floor(along/64.);
    vec2 cellSeed=fract(vec2(panel*.658732,panel*.432798));
    vec2 stamp=vec2(across*(.91+.094*cellSeed.x)+1.1*(cellSeed.y-.5),mod(along,64.));
    stamp+=vec2(.11,.19)*(t2.rg-.5)+.014*(t.rg-.5);
    float valid=bandM(stamp.y,1.,63.)*smoothstep(.33,.86,edge)*smoothstep(.44,.73,band);
    float fadeC=1.-smoothstep(.041,.41,spotFoot);
    patchC=textureGrad(cineWear,stamp*vec2(.0625,.015625)+vec2(.5,0.),wearDx,wearDy).rgb*valid;
    float seamC=clamp(patchC.r*1.25+.52*patchC.b,.0,.93)*fadeC;
    float fillC=patchC.g*(1.-smoothstep(.28,.97,spotFoot));
    float macroC=texture2D(grit,roadCoord*vec2(.092,.031)).g;
    base*=clamp(1.+.33*coarse-.094*rubber-.47*seamC-.28*fillC,.38,1.12);
    paint*=1.-.32*seamC-.16*fillC+.31*min(.0,coarse);
    tyrePath=max(tyrePath*.68,rubber);
    roadGloss+=.067*rubber+.083*fillC+.121*patchC.b+.046*coarse;
    // A steeper surface drains faster. Exclude wet film in tunnels.
    vec3 facetC=normalize(cross(dFdx(W),dFdy(W)));
    gradeC=smoothstep(.025,.147,length(facetC.xz));
    float catchC=.37*macroC+.34*t2.b+.135*t.g+.155*grain2.r
                +.147*rubber+.122*runoff+.132*seamC-.08*fillC-.09*gradeC-.05*coarse;
    float level=.789-.224*wet;
    float waterC=smoothstep(level-.063,level+.028,catchC);
    filmCoverage=waterC*smoothstep(.15,.92,wetMix);
    puddle=mix(puddle,waterC,.66)*(1.-dryBore);
    wetMix=smoothstep(.024,.93,wetMix)*(.54+.17*tyrePath+.28*waterC);
    if(rain>.01&&filmCoverage>.05&&spotFoot<.043){
      vec2 frostUV=roadCoord*3.07;
      pulseC=(impact(frostUV,clockT*1.89,spotFoot)+impact(mat2(.8,-.6,.6,.8)*frostUV*.83,clockT*1.47,spotFoot))*(.084*rain*filmCoverage);
    }
    if(dryBore>.5)base/=mix(1.,.43,wet);
  }
`;

export function filmAsphalt(origin=null){
 const field=makeWear();
 return s=>{
  s.uniforms.cineWear={value:field};
  s.fragmentShader=filmFunctions+s.fragmentShader.replace('diffuseColor.rgb=mix(base,pigment,',surface+'\n    diffuseColor.rgb=mix(base,pigment,')
    .replace('snow*deposit*','snow*(1.-dryBore)*deposit*');
  wetLayer(s);
  if(origin!==null)palaceSurface(s,origin);
 };
}

// Paint the very same triangles as the rendered strip. Markers sit level
// with the deck even on changing cambers, particularly the east branch.
function lampHeads(geometry,lights){
 const p=geometry.attributes.position.array,l=geometry.attributes.lane.array;
 const main=[];
 for(let n=3;n<p.length-3;n+=3){
  if(l[n]!==0||l[n-3]>=0||l[n+3]<=0)continue;
  main.push(n);
 }
 // This lookup runs once as the world is built. Aim each spot from its
 // actual bulb toward the road, independently of heading and reverse.
 const cells=new Map(),key=(x,z)=>x*65536+z;
 for(const n of main){
  const id=key(Math.floor(p[n]/24),Math.floor(p[n+2]/24));
  if(!cells.has(id))cells.set(id,[]);
  cells.get(id).push(n);
 }
 return lights.map(point=>{
  const ix=Math.floor(point.x/24),iz=Math.floor(point.z/24);
  let best=26*26,yaw=0;
  for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
   const around=cells.get(key(i,j));if(!around)continue;
   for(const n of around){
    const dx=p[n]-point.x,dz=p[n+2]-point.z;
    const score=dx*dx+dz*dz+.6*(p[n+1]+6-point.y)**2;
    if(score>=best)continue;
    best=score;
    const x=p[n+3]-p[n-3],z=p[n+5]-p[n-1];
    yaw=Math.atan2(-z,x)+(x*dx+z*dz<0?Math.PI:0);
   }
  }
  return {point,sign:1,pair:false,m:new T.Matrix4().makeRotationY(yaw)};
 });
}
export function mountainLighting(scene,geo,road,lamps,U,junctions){
 fitMarkers(road,geo,U,junctions);
 // The surveyed Ma-Cao bridge contributes fourteen physical lamps
 // in scenery.populate, after road construction but before the first frame.
 let draw;
 return (camera,e)=>{
  if(!draw){
   geo.cineLamps=lampHeads(road.geometry,lamps);
   draw=cineLamps(scene,geo);
   const halo=scene.getObjectByName('台2線・鄰近路燈光暈');
   if(halo)halo.name='陽明山・近場路燈光暈';
  }
  draw(0,camera,e);
 };
}

function fitMarkers(road,g,U,junctions){
 const stride=160,rg=road.geometry,points=rg.attributes.position.array;
 const lane=rg.attributes.lane.array,station=rg.attributes.station.array,tri=rg.index.array;
 const cells=new Map(),matrix=new T.Matrix4(),white=new T.Color(0xf3faf9),amber=new T.Color(0xffbb36);
 let peak=0,total=0;
 const key=(x,z)=>x*65536+z;
 const lut=junctions.image.data;
 const blocked=new Uint8Array(32768);
 for(const h of g.controls||[])if(h.signal||h.major)blocked.fill(1,Math.max(0,Math.floor(h.s-h.span-2)),Math.ceil(h.s+h.span+2));
 const noMain=m=>m<80||m>32480||blocked[m|0]||(m>8820&&m<9640)||
  (m>28600&&m<30590)||(m>31000&&m<31800)||Math.abs(m-15612)<12||Math.abs(m-14055)<18;
 const noWest=[110,136,1559,1586,1814,1847,2274,2301,3313,3341,4340,4380,5054,5103,5737];
 const noPark=[238,772,874,1081,1541];
 function insert(px,py,pz,sx,sz,grade,color){
  matrix.set(sz,0,sx,px, 0,1,grade,py, -sx,0,sz,pz, 0,0,0,1);
  const k=key(Math.floor(px/stride),Math.floor(pz/stride));
  if(!cells.has(k))cells.set(k,{world:[],color:[]});
  const cell=cells.get(k);
  matrix.toArray(cell.world,cell.world.length);color.toArray(cell.color,cell.color.length);
  peak=Math.max(peak,cell.world.length/16);total++;
 }
 for(let q=0;q<tri.length;q+=3){
  const i=tri[q];
  if(tri[q+1]!==i+1||tri[q+2]!==i+3||lane[i*3]>=0||lane[i*3+3]!==0)continue;
  const a=station[i],b=station[i+3],kind=lane[i*3+2];
  if(!(b>a&&b-a<28)||kind!==lane[i*3+11]||![1,2,5,6,8,9,10].includes(kind))continue;
  const start=3*i+3,dx=points[start+9]-points[start],dz=points[start+11]-points[start+2];
  const len=Math.hypot(dx,dz);
  if(len<.2||Math.min(lane[i*3+1],lane[i*3+10])<3.42)continue;
  const sx=dx/len,sz=dz/len,grade=(points[start+10]-points[start+1])/len;
  const gap=kind>=8?9:11;
  for(let m=Math.ceil((a-4.1)/gap)*gap+4.1;m<b;m+=gap){
   const main=m<40000,west=m>90000,park=m>=80000&&m<=82800;
   if(main){
    if(noMain(m))continue;
    const h=Math.floor(m*4)*4;
    if(lut[h]||lut[h+1]||lut[h+2]||lut[h+3])continue;
   }else if(west){
    if(m<90012||noWest.some(v=>Math.abs(m-90000-v)<11))continue;
   }else if(park){
    if(m<80015||m>82726||noPark.some(v=>Math.abs(m-80000-v)<11))continue;
   }else if(m>80000||m<40024)continue;
   const t=(m-a)/(b-a),lerp=(j)=>points[j]+(points[j+9]-points[j])*t;
   insert(lerp(start),lerp(start+1),lerp(start+2),sx,sz,grade,
     kind===5||main&&m<1990?white:amber);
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
 mesh.name='陽明山・嵌地反光路釘';mesh.receiveShadow=true;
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
