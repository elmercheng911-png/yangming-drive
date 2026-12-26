// Fine foreground plants for the 1 km local edition. Poly Haven, CC0:
// tree_small_02, shrub_02 and fern_02. See 製作資料/helmetGroves.py.
import * as T from '../vendor/three.module.min.js';
import {riderLight} from './closeup.js';
import {gustSource,gustUniforms} from './gust.js';
import {droneCanopy} from './drone.js';
import {plumes} from './plumes.js';
import {routeGroves} from './routeGroves.js';
// Branches, trunk and leaves share the same world-space bend. A separate
// leaf-tip weight adds flutter with no displacement at the petiole.
function groveWind(shader){
 Object.assign(shader.uniforms,gustUniforms);
 shader.vertexShader=gustSource+'\nattribute vec3 bendProfile;\n'+shader.vertexShader
  .replace('#include <uv_vertex>',`
    #include <uv_vertex>
    mat3 stems=mat3(instanceMatrix);
    vec3 length2=max(vec3(.00001),vec3(dot(stems[0],stems[0]),dot(stems[1],stems[1]),dot(stems[2],stems[2])));
    vec3 foot=instanceMatrix[3].xyz,location=foot+stems*position;
    vec3 bend=windMotion(foot,location,bendProfile.x,bendProfile.y);
    float flutter=bendProfile.z*valleyForce*(1.-smoothstep(32.,84.,distance(foot.xz,valleyEye)))
        *sin(dot(location,vec3(4.3,7.2,2.84))+valleyClock*13.8+sin(3.38*valleyPhase+location.y));
    bend+=vec3(valleyWind.y,.64,-valleyWind.x)*flutter*.032;
  `).replace('#include <defaultnormal_vertex>',`
    #include <defaultnormal_vertex>
    vec3 leafN=inverseTransformDirection(transformedNormal,viewMatrix);
    leafN=windNormal(leafN,bend,bendProfile.y);
    transformedNormal=mat3(viewMatrix)*normalize(leafN+.49*flutter*vec3(valleyWind.x,-.53,valleyWind.y));
  `).replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed+=(bend*stems)/length2;
  `);
}
// The directional light has already been attenuated by terrain and canopy
// shadows. Only thin materials scatter light towards the viewer.
const forwardScatter=T.ShaderChunk.lights_physical_pars_fragment.replace(
 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
 $&
 float facing=dot(geometryNormal,directLight.direction);
 float sunward=pow(saturate(dot(-geometryViewDir,directLight.direction)),5.);
 float translucency=saturate(-facing)*(.27+.44*sunward)+.064*sunward;
 vec3 thin=vec3(1.24,1.03,.54)*material.diffuseColor*leafThickness;
 reflectedLight.directDiffuse+=thin*directLight.color*translucency*RECIPROCAL_PI;
`);
function plantSurface(i,map,alphaMap,normalMap,arm){
 const leaf=i>1,bump=[.93,.73,.54,.62,.47][i];
 const mat=new T.MeshStandardMaterial({map,alphaMap,side:T.DoubleSide,vertexColors:true,
  alphaTest:leaf?.29:0,normalMap,normalScale:new T.Vector2(bump,bump),roughnessMap:arm});
 const params=mat.userData.surface={leafThickness:{value:0},plantWet:{value:0}};
 mat.customProgramCacheKey=()=>leaf?'grove-leaf2':'grove-bark2';
 mat.onBeforeCompile=s=>{
  droneCanopy(s);
  groveWind(s);
  Object.assign(s.uniforms,params);
  s.fragmentShader='uniform float leafThickness,plantWet;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    float pore=1.-texelRoughness.r;
    float bead=plantWet*smoothstep(.02,.95,texelRoughness.r);
    diffuseColor.rgb*=1.-pore*.47-bead*.19;
    roughnessFactor=${leaf?'clamp(.155+roughnessFactor*.76-.24*bead,.255,.82)':'clamp(.37+roughnessFactor*.69-.21*bead,.52,.98)'};
   `);
  if(leaf)s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>',forwardScatter);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   reflectedLight.indirectDiffuse*=1.-.29*pore;
   reflectedLight.indirectSpecular*=(1.-.57*pore)*(.59+.33*bead);
   reflectedLight.directSpecular*=.59+.33*bead;
  `);
 };
 return mat;
}
export async function loadGroves(region=document.documentElement.dataset.region){
 const loader=new T.TextureLoader(),url=name=>'./grove/'+name;
 const geometry=fetch(url('woods.bin')).then(r=>{if(!r.ok)throw Error('grove '+r.status);return r.arrayBuffer()});
 const leather=Promise.all(['nor_gl','arm'].map(async(map,i)=>{
  const texture=await loader.loadAsync(url('brown_leather_'+map+'_1k.jpg'));
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=8;
  riderLight[i?'hideArm':'hideNormal'].value=texture;
 }));
 const maps=await Promise.all(['tree_small_02','tree_small_02_branch','tree_small_02_leaves','shrub_02','fern_02'].map(async(name,i)=>{
  const textures=await Promise.all(['diff_1k.jpg','alpha_1k.png','nor_gl_1k.jpg','arm_1k.jpg']
   .map((file,j)=>j===1&&i<2?null:loader.loadAsync(url(name+'_'+file))));
  for(const t of textures)if(t){t.flipY=false;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping}
  textures[0].colorSpace=T.SRGBColorSpace;
  return plantSurface(i,...textures);
 }));
 const depths=maps.map(mat=>{
  // Depth must use the same alpha mask and the precise same pose as colour.
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,
   side:T.DoubleSide,alphaMap:mat.alphaMap,alphaTest:mat.alphaTest});
  depth.onBeforeCompile=groveWind;
  depth.customProgramCacheKey=()=>'grove-wind-depth';
  mat.shadowSide=T.DoubleSide;
  return depth;
 });
 const data=await geometry;await leather;
 let at=0;
 function next(i){
  const [n,k]=new Uint32Array(data,at,2);at+=8;
  const geo=new T.BufferGeometry(),buf=new T.InterleavedBuffer(new Float32Array(data,at,n*8),8);
  for(const [key,width,offset] of [['position',3,0],['normal',3,3],['uv',2,6]])
   geo.setAttribute(key,new T.InterleavedBufferAttribute(buf,width,offset));
  at+=n*32;geo.setIndex(new T.BufferAttribute(new Uint16Array(data,at,k),1));at+=2*(k+k%2);
  const color=new Float32Array(n*3),pos=geo.attributes.position;
  geo.computeBoundingBox();
  const extent=geo.boundingBox.max.y,bend=new Float32Array(n*3);
  for(let j=0;j<n;j++){
   const y=pos.getY(j)/extent;
   const shade=T.MathUtils.clamp(i<2?.62+.31*y:i===2?.25+.51*y+.13*Math.hypot(pos.getX(j),pos.getZ(j)-.8):.34+.78*y,.15,1.24);
   color.set([shade*.93,shade,shade*.94],3*j);
   const t=T.MathUtils.clamp(i<3?pos.getY(j)/4.52:y,0,1.03);
   const flex=i<3?t*t*(1.45-.44*t):i===3?.71*t**1.55:.54*t*t;
   const tip=i===2?Math.max(0,1-geo.attributes.uv.getY(j)/.62):i>=3?t*t*.66:0;
   bend.set([flex,i<3?0:i===3?.45:.81,tip],3*j);
  }
  geo.setAttribute('color',new T.BufferAttribute(color,3));
  geo.setAttribute('bendProfile',new T.BufferAttribute(bend,3));
  return [geo,maps[i]];
 }
 const tree=[next(0),next(1),next(2)],brush=Array.from({length:4},()=>[next(3)]),fern=Array.from({length:4},()=>[next(4)]);
 if(['miyagi','coast','tpe','taroko','danda'].includes(region)){
  const grass=plumes(groveWind);
  return {tree,brush,fern,maps,depths,grass};
 }
 return (parent,g,{stations,locate,bridge0},height)=>{
  const anchor=stations[g.spawns[0].index],groups=new Map(),obj=new T.Object3D();
  let seed=918362;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let side of [-1,1])for(let tier=0;tier<3;tier++){
   let i=0;
   for(let s=anchor+17424;s<anchor+18625;s+=tier===0?4.7+5.4*rnd():tier===1?1.1+1.7*rnd():.54+.92*rnd()){
    while(stations[i+1]<s)i++;
    if(s>bridge0+338&&s<bridge0+602)continue;
    const a=g.route[i],b=g.route[i+1],t=(s-stations[i])/(stations[i+1]-stations[i]);
    const dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz);
    const gap=tier===0?3.78+rnd()*3.5:tier===1?1.85+rnd()*2.11:1.48+rnd()*1.34;
    const cross=side*(g.widths[i]*.5+gap);
    const x=a[0]+t*dx-dz*cross/d,z=a[2]+t*dz+dx*cross/d;
    const site=locate(x,z);
    if(!site||site.span||site.edge<(tier===0?site.tree:site.minPlant)||site.gap<(tier===0?1.6:.6))continue;
    const y=height(x,z);
    if(!Number.isFinite(y)||Math.abs(y-a[1])>gap*1.4+.83)continue;
    const index=tier===0?0:(tier===1?1:5)+Math.floor(rnd()*4);
    const id=Math.floor(s/25)*10+index;
    if(!groups.has(id))groups.set(id,{index,plants:[],tier});
    const h=tier===0?1.39+rnd()*1.01:tier===1?.78+rnd()*.72:.72+rnd()*.99;
    const width=tier===0?Math.min(h*.95,site.edge*.34):h;
    obj.scale.set(width,h,width*(.83+.31*rnd()));
    obj.position.set(x,y-(tier===0?.22:.07)*h,z);
    obj.rotation.set(.06*(rnd()-.5),rnd()*2*Math.PI,.05*(rnd()-.5));
    obj.updateMatrix();
    const light=.81+rnd()*.46;
    groups.get(id).plants.push([obj.matrix.clone(),new T.Color(light*(.81+.37*rnd()),light,light*(.96+.33*rnd()))]);
   }
  }
  const grass=plumes(groveWind);
  for(const side of [-1,1]){
   let i=0;
   for(let s=anchor+17510;s<anchor+18560;s+=.78+1.14*rnd()){
    while(stations[i+1]<s)i++;
    if(s>bridge0+336&&s<bridge0+604)continue;
    const m=s-anchor-17520;
    if(Math.sin(.265*m+side*1.82)+.42*Math.sin(.52*m)+.41*rnd()<.25&&!(m>968&&m<979))continue;
    const a=g.route[i],b=g.route[i+1],t=(s-stations[i])/(stations[i+1]-stations[i]);
    const dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz);
    const gap=1.82+.53*rnd(),cross=side*(g.widths[i]*.5+gap);
    const x=a[0]+t*dx-dz*cross/d,z=a[2]+t*dz+dx*cross/d;
    const site=locate(x,z);
    if(!site||site.span||site.edge<site.minPlant||site.gap<.83)continue;
    const y=height(x,z);
    if(!Number.isFinite(y)||Math.abs(y-a[1])>1.75)continue;
    const id=Math.floor(s/25)*10+9;
    if(!groups.has(id))groups.set(id,{index:9,plants:[],tier:3});
    const size=.65+.4*rnd(),h=.76+.49*rnd();
    obj.scale.set(size,h,size);obj.position.set(x,y-.064,z);
    obj.rotation.set(.11*(rnd()-.5),rnd()*Math.PI*2,.09*(rnd()-.5));
    obj.updateMatrix();
    const light=.79+.38*rnd();
    groups.get(id).plants.push([obj.matrix.clone(),new T.Color(light,light,light*(.87+.18*rnd()))]);
   }
  }
  const batches=[],types=[tree,...brush,...fern,[[grass.geo,grass.mat]]];
  const depthFor=mat=>mat===grass.mat?grass.depth:depths[maps.indexOf(mat)];
  const streamed=document.documentElement.hasAttribute('data-rtx-route')
   ?routeGroves(parent,g,{stations,locate,anchor},height,types,depthFor):null;
  for(const {index,plants,tier} of groups.values()){
   const group=new T.Group();parent.add(group);group.name='路肩細節';
   const center=new T.Vector3();
   for(const [m] of plants)center.add(obj.position.setFromMatrixPosition(m));
   center.multiplyScalar(1/plants.length);
   for(const [geo,mat] of types[index]){
    const mesh=new T.InstancedMesh(geo,mat,plants.length);
    plants.forEach(([m,c],j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,c)});
    mesh.customDepthMaterial=depthFor(mat);
    mesh.castShadow=true;
    mesh.receiveShadow=true;mesh.computeBoundingSphere();
    mesh.boundingSphere.radius+=1.35;
    group.add(mesh);
   }
   batches.push({group,center,r:[102,69,50,52][tier]});
  }
  const snow=new T.Color(2.12,2.1,2.4);
  return (camera,env,q)=>{
   grass.mat.roughness=.71-.26*env.wet;
   grass.mat.color.setScalar(1-.28*env.wet).lerp(snow,.42*env.snow);
   for(const {group,center,r} of batches)group.visible=q>0&&center.distanceToSquared(camera.position)<r*r;
   streamed?.(camera.position,q);
   for(let i=0;i<maps.length;i++){
    const k=1-.14*env.wet,m=maps[i],u=m.userData.surface;
    u.leafThickness.value=[0,0,.86,.65,1.08][i]*(1-env.snow);
    u.plantWet.value=env.wet*(1-env.snow);
    m.roughness=[1,.98,.95,.81,.86][i]+env.snow*.33;
    m.color.setRGB(k,k,k).lerp(snow,.32*env.snow);
   }
  };
 };
}
