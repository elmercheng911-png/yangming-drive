// Extra layers for the northern coastal highway. Positions follow the
// actual mesh triangles, retained walls and curbs. Individual plants and
// maintenance details are procedural interpretation, not surveyed objects.
import * as T from '../vendor/three.module.min.js';
import {random,Shape,scrub,tussock,tree,fern} from '../ride/forest-plants.js';
import {coastRailAxes} from './eastmarks.js';
import {viaduct} from './elevated.js';
const {abs,sin,cos,floor,hypot,min,max,PI}=Math;
const V=T.Vector3, saturate=t=>max(0,min(1,t));

// One moving XZ atlas follows the camera. The texture is reused even across
// teleports and highway U-turns; a metre has four texels as in the short trial.
// Stamps are cached per resident page, never across the full route.
function footShade(group){
 const centre=group.getObjectByName('臺灣北部地形')?.material;
 if(!centre)return ()=>{};
 const w=1536,ppm=4,size=w/ppm,data=new Uint8Array(w*w);
 const map=new T.DataTexture(data,w,w,T.RedFormat,T.UnsignedByteType);
 map.magFilter=map.minFilter=T.LinearFilter;
 const coords=[new V(1/size,0,0),new V(0,1/size,0)];
 const old=centre.onBeforeCompile,cache=centre.customProgramCacheKey();
 centre.customProgramCacheKey=()=>cache+'-verge-north';
 centre.onBeforeCompile=(s,renderer)=>{
  old.call(centre,s,renderer);
  s.uniforms.cineAO={value:map};s.uniforms.cineAxis={value:coords};
  s.fragmentShader='uniform sampler2D cineAO;uniform vec3 cineAxis[2];\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec3 planC=vec3(terrainAt.xz,1.);
    vec2 uvC=vec2(dot(cineAxis[0],planC),dot(cineAxis[1],planC));
    float footC=texture2D(cineAO,uvC).r;
    vec2 gravelUV=terrainAt.xz*.61+vec2(.57,-.42)*terrainAt.y;
    vec3 fragmentC=texture2D(grit,gravelUV).rgb;
    vec3 mossC=texture2D(billow,gravelUV*.42+fragmentC.xy*.03).rgb;
    float dirtC=smoothstep(.43,.69,mossC.y*.37+fragmentC.b*.37+c.b*.26);
    float bankC=footC*(1.-smoothstep(62.,146.,distanceToEye));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.048,.024)*(.42+1.34*fragmentC.g),dirtC*bankC*.76);
    diffuseColor.rgb*=1.-vec3(.57,.54,.49)*bankC;
    float reliefC=(.025*fragmentC.r+.043*mossC.g+.026*dirtC)*bankC;
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition),crossY=cross(vy,normal),crossX=cross(normal,vx);
    float detC=dot(vx,crossY);
    vec3 gn=(crossY*dFdx(reliefC)+crossX*dFdy(reliefC))*sign(detC)/max(.0000001,abs(detC));
    normal=normalize(normal-clamp(gn,vec3(-.47),vec3(.47)));
   `);
 };
 centre.needsUpdate=true;
 let X=Infinity,Z=Infinity;
 return (x,z,resident)=>{
  if(abs(x-X)<37&&abs(z-Z)<37)return;
  X=Math.round(x);Z=Math.round(z);
  coords[0].z=.5-X/size;coords[1].z=.5-Z/size;
  data.fill(0);
  for(const page of resident.values()){
   const dots=page.stamps;
   for(let i=0;i<dots.length;i+=4){
    const u=(dots[i]-X)*ppm+w*.5-.5,v=(dots[i+1]-Z)*ppm+w*.5-.5;
    const r=max(1,dots[i+2]*ppm);
    if(u<1+r||u>=w-1-r||v<1+r||v>=w-1-r)continue;
    const k=1/(r*r),opacity=dots[i+3],x0=floor(u-r),x1=floor(u+r),z1=floor(v+r);
    for(let j=floor(v-r);j<=z1;j++){
     const byZ=1-(j-v)*(j-v)*k;
     for(let l=x0;l<=x1;l++){
      const q=byZ-(l-u)*(l-u)*k;
      if(q<=0)continue;
      const at=j*w+l;
      data[at]+=(255-data[at])*opacity*q*q;
     }
    }
   }
  }
  map.needsUpdate=true;
 };
}

// Additional upright sprays, scattered grass and pendulous runners all use
// the same texture as the existing ground layer. Both depth and colour
// shaders evaluate the same gust, from the main driver's position.
function foliage(atlas,U){
 const cut={map:atlas,alphaTest:.3,side:T.DoubleSide};
 const mat=new T.MeshStandardMaterial({...cut,vertexColors:true,roughness:.82});
 mat.shadowSide=T.DoubleSide;
 const depth=new T.MeshDepthMaterial({...cut,depthPacking:T.RGBADepthPacking});
 const breeze={value:new T.Vector2(-.6,.21)};
 for(const m of [mat,depth]){
  m.customProgramCacheKey=()=>m===mat?'shore-verge-leaf-3':'shore-verge-shade-3';
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{shoreWind:breeze,clockT:U.clockT,carPos:U.carPos,wet:U.wet});
   s.vertexShader='uniform vec2 shoreWind;uniform float clockT;uniform vec3 carPos;attribute float flex;\n'+s.vertexShader
    .replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 stem=instanceMatrix[3].xyz;
     float phase=clockT*1.41;
     float front=dot(stem.xz,vec2(.28,-.64))-phase;
     float tip=dot(position,vec3(2.1,4.8,3.14));
     float fl=sin(front*2.12+tip+phase*7.3);
     vec2 gust=shoreWind*(.78+.41*sin(front)+.34*sin(front+tip+.27*phase)+.15*fl)
                +vec2(.23,-.17)*sin(phase*1.97+tip+front*.93);
     vec2 move=gust*flex*(1.-smoothstep(60.,144.,distance(stem.xz,carPos.xz)));
     mat2 axes=mat2(instanceMatrix[0].xz,instanceMatrix[2].xz);
     transformed.xz+=(move*axes)/max(vec2(.03),vec2(dot(axes[0],axes[0]),dot(axes[1],axes[1])));
     transformed.y-=flex*.12*(fl+.3);
    `);
   if(m===depth)return;
   s.fragmentShader='uniform float wet;\n'+s.fragmentShader
    .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))
    .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float newLeaf=smoothstep(.12,.52,diffuseColor.g);
     diffuseColor.rgb*=.84+.22*newLeaf-.21*wet;
     roughnessFactor=clamp(.81-.22*newLeaf-.34*wet,.335,.9);
    `)
    .replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace(
     'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
     $&
     float trans=saturate(-dot(geometryNormal,directLight.direction));
     float rim=pow(saturate(-dot(geometryViewDir,directLight.direction)),5.);
     reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*vec3(1.17,1.02,.53)*RECIPROCAL_PI
       *((.25+.45*rim)*trans+.045*rim);
    `));
  };
 }
 return {mat,depth,breeze};
}

function runner(){
 const bush=new Shape(),r=random(493);
 for(let i=0;i<8;i++){
  const x=-.41+.118*i,t=.4+.64*r();
  bush.spray([0,8,2,3][i%4],new V(x,0,.016),new V((r()-.5)*.19,-t,.04+.05*r()),0,.19+.27*r(),.91+.3*r(),.017,.024,.044);
  bush.spray(3,new V(x,-.014,.01),new V(.22*(r()-.5),.06+.21*r(),.143),0,.53,.95+.28*r(),.081,.024,-.29);
 }
 return bush.geometry(.7);
}

function weatheredStone(U){
 const mat=new T.MeshStandardMaterial({flatShading:true,roughness:.91});
 mat.customProgramCacheKey=()=>'foreshore-rock-3';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{rockMap:U.rockMap,billow:U.billow,wet:U.wet});
  s.vertexShader='varying vec3 basaltP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   basaltP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
  `);
  s.fragmentShader='varying vec3 basaltP;uniform sampler2D rockMap,billow;uniform float wet;\n'+s.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     vec2 chipsUV=basaltP.xz*.36+basaltP.y*vec2(.23,-.42);
     vec3 chips=texture2D(rockMap,chipsUV).rgb;
     float film=texture2D(billow,chipsUV*.63+.028*chips.bg).r;
     float moss=smoothstep(.49,.73,.69*film+.5*chips.g);
     diffuseColor.rgb*=.33+chips*2.94;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.072,.093,.029),moss*.84)*(.94-.32*wet);
     roughnessFactor=.9-.44*wet;
    `);
 };
 return mat;
}


// Broad phase contains source geometry only. A spatial query (not a
// station interval) protects the other arm of a bend and nearby side roads.
const sector=(x,z)=>floor(x/16)*65536+floor(z/16);
function cover(cells,item,x,z,X,Z,pad){
 for(let i=floor((min(x,X)-pad)/16);i<=floor((max(x,X)+pad)/16);i++)
 for(let j=floor((min(z,Z)-pad)/16);j<=floor((max(z,Z)+pad)/16);j++){
  const key=i*65536+j;
  let cell=cells.get(key);
  if(!cell){cell=[];cells.set(key,cell)}
  cell.push(item);
 }
}
function exclusions(g,kit){
 const hard=new Map(),curbs=new Map();
 const {r,s,w,at,span,bore,holes,apron,town}=kit;
 const kind=new Uint8Array(r.length);
 function keep(x,z,X,Z,width,endWidth=width){
  const u=X-x,v=Z-z,len=1/max(.000001,u*u+v*v);
  cover(hard,{x,z,u,v,len,width,dw:endWidth-width},x,z,X,Z,max(width,endWidth)+2.6);
 }
 for(const [x,z,radius,,,,,,,,extra] of g.lots||[]){
  const f=extra?.profile;
  // Shop front courts are pavement even when the terrain mesh is green.
  const apron=f===7?18:f===8?13:f===11?6:f===12?7.8:0;
  keep(x,z,x,z,radius+1.35+apron);
 }
 for(const road of g.branches){
  for(let k=1;k<road.points.length;k++){
   const [x,,z]=road.points[k-1],[X,,Z]=road.points[k];
   keep(x,z,X,Z,road.width*.5+1.12);
  }
 }
 for(const [,,line] of coastRailAxes)for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[X,Z]=line[i];
  keep(x,z,X,Z,3.55);
 }
 for(const run of Object.values(viaduct))for(const [x,,z,X,,Z] of run)keep(x,z,X,Z,4.24);
 const gallery=new Uint8Array(r.length);
 for(const item of g.galleries||[])gallery.fill(1,item.start,item.end);
 for(let i=0;i<r.length-1;i++){
  const [x,,z]=r[i],[X,,Z]=r[i+1];
  keep(x,z,X,Z,w[i]*.5+.5,w[i+1]*.5+.5);
  if(bore[i]||span[i]||gallery[i])continue;
  const m=s[i],I=g.mileage[i],h=w[i]*.5,H=w[i+1]*.5;
  const urban=I<11200||I>39700&&I<44400||I>55350&&I<73000||I>93700&&I<95900||I>132000;
  const diamond=I>33710&&I<34470||I>58600&&I<59250;
  const beach=I>14500&&I<17350||I>21970&&I<24990||I>97300&&I<100400||I>129800&&I<133800;
  const high=I>28900&&I<35200||I>44200&&I<47040||I>48300&&I<52530||I>62900&&I<64000||m>106550&&m<108380;
  // Follow the actual edge types and dimensions used by coastalEdges.
  let profile=(beach?16:0)|(high?32:0)|(urban?64:0);
  for(const side of [1,-1]){
   const bit=side>0?2:1;
   if((apron[i]|holes[i])&bit)continue;
   profile|=bit;
   if(side>0&&diamond){profile|=128;continue}
   if(side>0&&(m>30068&&m<30559||m>46667&&m<46956))continue;
   if(side<0&&(m>83720&&m<84053||m>111640&&m<112820||m>77984&&m<78948||
    m>81138&&m<81329||m>81910&&m<82435||m>33160&&m<34780))continue;
   if(!urban&&!town[i])continue;
   const p=at(.5*(m+s[i+1]),side*(h+12));
   if(abs(g.earth(p.x,p.z)-p.y)>=3.1)continue;
   profile|=bit<<2;
   const a=at(m,side*h),b=at(s[i+1],side*H),u=b.x-a.x,v=b.z-a.z;
   const l=hypot(u,v);
   if(l>.02)cover(curbs,{x:a.x,z:a.z,ux:u/l,uz:v/l,l,side},a.x,a.z,b.x,b.z,2.42);
  }
  kind[i]=profile;
 }
 return {kind,curbs,blocked(x,z,b){
  const cell=hard.get(sector(x,z));if(!cell)return false;
  for(const a of cell){
   const dx=x-a.x,dz=z-a.z,t=saturate((dx*a.u+dz*a.v)*a.len);
   if((dx-t*a.u)**2+(dz-t*a.v)**2<(a.width+a.dw*t+b)**2)return true;
  }
  return false;
 }};
}

// Correct the older grass stream once per upload on both raised sidewalks.
function curbFilter(group,g,{curbs,blocked}){
 const names=['堤坡・茅草','路旁・野草','北海岸・薄芒','林緣・低木','林蔭・蕨類','草甸・葉尖','林緣・灌叢','野甸・芒穗','堤岸短草','野芒','山徑灌叢'];
 const selected=group.children.filter(o=>o.isInstancedMesh&&names.includes(o.name));
 const stamps=new WeakMap();
 return ()=>{
  for(const m of selected){
   const data=m.instanceMatrix;
   if(!m.visible||!m.count||stamps.get(data)===data.version)continue;
   stamps.set(data,data.version);
   const a=data.array;
   for(let i=0;i<m.count;i++){
    const j=i*16+12,x=a[j],z=a[j+2],near=curbs.get(sector(x,z));
    if(!near)continue;
    for(const seg of near){
     const dx=x-seg.x,dz=z-seg.z;
     const u=dx*seg.ux+dz*seg.uz;
     if(u<-.1||u>seg.l+.1)continue;
     const offset=seg.side*(dz*seg.ux-dx*seg.uz);
     if(offset<-.29||offset>2.17)continue;
     const step=seg.side*(2.52-offset+.21*sin(7*x+3*z));
     const X=x-step*seg.uz,Z=z+step*seg.ux;
     if(blocked(X,Z,.3)){a[j+1]=-500;break}
     a[j+1]+=g.earth(X,Z)-g.earth(x,z);a[j]=X;a[j+2]=Z;
     break;
    }
   }
  }
 };
}

// Salt bloom, drainage streaks and a porous grain on the shore-side concrete.
// The wall material appears only after the first streamed edge chunk.
function salt(g){
 return ()=>{
  if(!g.coastRayGroup?.children.length)return false;
  for(const cell of g.coastRayGroup.children)for(const node of cell.children){
   const m=node.material;
   if(!m||m.customProgramCacheKey()!=='wall')continue;
   const old=m.onBeforeCompile;
   m.customProgramCacheKey=()=>'wall-north-coast';
   m.onBeforeCompile=(s,renderer)=>{
    old.call(m,s,renderer);
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float localRange=1.-smoothstep(23.,91.,length(locationRoad-cameraPosition));
    float along=dot(locationRoad.xz,vec2(.81,.57));
     vec2 runoffUV=vec2(along,locationRoad.y);
     vec3 mineral=texture2D(grit,runoffUV*vec2(.76,.62)).rgb;
     vec3 damp=texture2D(billow,runoffUV*vec2(.33,.032)+mineral.rg*.026).rgb;
     vec3 patches=texture2D(billow,runoffUV*vec2(.064,.158)).rgb;
     float seaStain=smoothstep(.44,.66,damp.r*.61+patches.b*.29+mineral.r*.1);
     float lime=smoothstep(.61,.79,damp.g*.46+patches.r*.32+mineral.g*.22);
     float saltPit=smoothstep(.62,.76,mineral.g);
     diffuseColor.rgb*=1.+localRange*(vec3(.33,.38,.4)*(mineral.b-.5)-vec3(.33,.25,.46)*seaStain-.32*saltPit);
     diffuseColor.rgb+=vec3(.07,.063,.046)*localRange*lime;
     roughnessFactor=clamp(roughnessFactor-.29*wet*localRange*(.44+seaStain),.38,.95);
     float saltHeight=.0054*localRange*(mineral.r+lime*.47-saltPit*.67);
    `).replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec3 dX=dFdx(-vViewPosition),dY=dFdy(-vViewPosition),pY=cross(dY,normal),pX=cross(normal,dX);
     float detSi=dot(dX,pY);
     vec3 saltN=(pY*dFdx(saltHeight)+pX*dFdy(saltHeight))*sign(detSi)/max(.0000001,abs(detSi));
     normal=normalize(normal-clamp(saltN,vec3(-.32),vec3(.32)));
    `);
   };
   m.needsUpdate=true;return true;
  }
  return false;
 };
}

export function cineVerges(group,geo,world,U){
 const {at,index,half,town,holes,s,end:length}=world.kit;
 const source=group.getObjectByName('山徑灌叢');
 if(!source||geo.id!=='coast')return ()=>{};
 const paintShade=footShade(group),mask=exclusions(geo,world.kit);
 const {kind,blocked}=mask;
 let page=null;
 const shade=(p,r,a)=>page.stamps.push(p.x,p.z,r,a);
 const {mat,depth,breeze}=foliage(source.material.map,U);
 const sapling=tree(150,true),wood=group.children.find(m=>m.name==='闊葉・山毛櫸'&&!m.material?.alphaTest);
 const root=new T.Group();root.name='淡水至頭城 · 沿岸林下層';group.add(root);
 const rock=new T.IcosahedronGeometry(1,1),xyz=rock.attributes.position;
 for(let i=0;i<xyz.count;i++){
  const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i),k=1+.118*sin(3*x-2*z+4*y)+.082*cos(5*z+2*x);
  xyz.setXYZ(i,x*k+.13*y,min(.78,y*k),z*k);
 }
 rock.computeVertexNormals();
 const rockMat=weatheredStone(U),trim=new T.MeshStandardMaterial({roughness:.71,metalness:.32});
 const bins=[],plan=new T.Object3D(),tone=new T.Color(),faded=new T.Matrix4(),scale=new V();
 function bed(name,geo,range,limit,surface=mat,casts=true){
  const obj=new T.InstancedMesh(geo,surface,limit);
  obj.name=name;obj.castShadow=casts;obj.receiveShadow=true;obj.visible=false;
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
  if(surface===mat)obj.customDepthMaterial=depth;
  obj.boundingSphere=new T.Sphere();root.add(obj);
  const id=bins.length;
  bins.push({obj,id,range,limit});
  return (p,w,h,a,colour,stretch=w,t=0)=>{
   plan.position.copy(p);plan.scale.set(w,h,stretch);plan.rotation.set(t,a,0,'YXZ');plan.updateMatrix();
   page.layers[id].push({x:p.x,z:p.z,m:plan.matrix.clone(),c:tone.set(colour).clone()});
  };
 }
 const clump=bed('鹽風下低木',scrub(235)[0],128,3900),
       ferns=bed('坡腳蕨叢',fern(129)[0],81,920),
       plumes=bed('山芒',tussock(152,true)[0],106,1620),
       grasses=bed('堤岸草帶',tussock(134,false)[0],72,2600,mat,false),
       creeper=bed('垂蔓',runner(),143,740),
       canopy=bed('林下小喬木',sapling[0],184,450),
       stalk=bed('林下枝幹',sapling[1],184,450,wood?.material??trim),
       boulder=bed('風化石',rock,121,1600,rockMat),
       grit=bed('碎石',new T.DodecahedronGeometry(.99,0),58,1250,rockMat,false),
       sill=bed('排水與分縫',new T.BoxGeometry(),134,4600,trim,false);
 const tau=PI*2,colour=new T.Color(),resident=new Map(),blocks=new Map(),step=40;
 // Only a station ID and its centre are initially indexed for each page.
 for(let m=0;m<length;m+=step){
  const p=at(min(m+step*.5,length));
  const key=floor(p.x/128)*65536+floor(p.z/128);
  if(!blocks.has(key))blocks.set(key,[]);
  blocks.get(key).push({start:m,x:p.x,z:p.z});
 }
 const tint=(v,d)=>colour.setRGB(v*(.82+d*.27),v*(1.07-.16*d),v*(.99-.33*d));
 function build(start){
 const r=random(9118703^Math.imul(start,12582917)),end=min(length,start+step);
 page={layers:bins.map(()=>[]),stamps:[]};
 for(let m=start;m<end-.49;m+=.5){
  const i=index(m),I=geo.mileage[i],h=half(m),edge=kind[i];
  if(!(edge&3))continue;
  const retaining=!!(edge&128),urban=!!(edge&64),beach=!!(edge&16),sidewalk=!!(edge&8);
  const side=at(m,h+1).sub(at(m,h));
  const yaw=Math.atan2(-side.x,-side.z);
  const wet=saturate(.52+.25*sin(.153*m)+.21*cos(.44*m)+.15*sin(.822*m));
  const dry=1-wet;
  if(retaining){
   // Tangent cuboids follow the road-normal face of the existing diamond wall.
   if(r()<.45+.63*wet){
    const x=m+r()*.35,w=.5+r()*.8,drop=.27+(r()**1.7*1.97+.29)*wet;
    creeper(at(x,half(x)+.102,3.887),w,drop,yaw,tint(.78+.42*r(),dry),.47);
    grasses(at(x,half(x)+.52,3.865),.53+r()*.32,.21+r()*.43,r()*tau,tint(.88,dry));
   }
   if(r()<.29*wet)grasses(at(m,h+.103,.042),.145,.079+r()*.2,yaw,tint(.76,dry),.124);
   if(m%8===0){
    sill(at(m,h+.176,.369),.132,.111,yaw,0x837c68,.10);
    sill(at(m,h+.123,.369),.092,.078,yaw,0x201e19,.015);
   }
  }
  if(sidewalk&&m%3===0){
   sill(at(m,h+.991,.143),.013,.003, yaw,0x655e52,1.66);
   if(m%15===0){
    sill(at(m,h+.34,.148),.705,.012,yaw,0x252b2e,.345);
    for(let l=-5;l<=5;l++)sill(at(m+.061*l,h+.34,.16),.027,.013,yaw,0x535756,.325);
    for(const sign of [-1,1])sill(at(m,h+.34+.17*sign,.154),.71,.014,yaw,0x606266,.023);
   }
  }
  if((edge&32)&&I<41300&&geo.divider[i]>2.2&&holes[i]!==3&&m%6===0){
   const amp=m%18===0;
   sill(at(m,.598,.35),.018,.71,yaw,0x58554f,.011);
   if(amp){
    sill(at(m,.622,.54),.195,.112,yaw,0x5a5850,.059);
    sill(at(m,.65,.54),.161,.078,yaw,0xe89c32,.014);
   }
  }
  // Seaward planting stays short and sparse; preserve the existing beach,
  // harbour and promontory geometry. Windward cliff bands use warm stone.
  const east=I>73100&&I<129800;
  const built=urban||!!town[i],parked=town[i]&&I>41300&&I<66000;
  const inland=built?(urban?6:13):15,coastal=beach?2:built?1:4;
  for(let j=0;j<inland+coastal;j++){
   const sea=j>=inland,bit=sea?1:2;
   if(!(edge&bit))continue;
   const paved=sea?(edge&4):sidewalk;
   if(sea&&(m>109520&&m<113510||m>81000&&m<83720||I>60800&&I<68000||I>132000))continue;
   const low=sea||j<8,middle=j<12,t=m+r()*.49;
   if(!(kind[index(t)]&bit))continue;
   const verge=parked?5.94:paved?(urban?3.1:2.5):retaining?4.8:east&&!sea?1.91:1.32;
   const d=low?verge+(r()**1.54)*(sea?2.7:3.95):middle?4.72+r()*8.48:12+r()*22;
   if(d<verge||r()>(low?.74:middle?.74:.65)+.26*wet)continue;
   const p=at(t,(sea?-1:1)*(half(t)+d)),y=geo.earth(p.x,p.z),rise=y-p.y;
   if(y<1||rise<-1.37||rise>d*1.31||retaining&&!sea&&rise<1.08||blocked(p.x,p.z,d>9?2.32:d>4?1.15:.65))continue;
   if(geo.inHarbor?.(p.x,p.z)||sea&&beach&&y<2.75)continue;
   p.y=y-.044;
   const field=.52+.22*sin(.21*m-.64*d)+.18*cos(.84*d+.037*m)+.15*sin(.113*m+.68*d);
   const a=r()*tau,light=.64+.45*r()+.14*field,di=min(1.5,d-verge+.24),q=r();
   if(low&&d<verge+.85&&q<.42){
    const L=.025+r()**2*.123;
    grit(p,L,.42*L,a,0x938262,L*.73,r()*.26);shade(p,L*1.95,.78);
   }else if(!beach&&!urban&&d>2.82&&field<(east?.41:.34)&&q<.49){
    const L=min(d*.22,.24+1.46*r()**2);
    p.y-=.16*L;
    boulder(p,L,L*(.33+.55*r()),a,east?0xab906b:0x847c6b,.72*L,.37*r());shade(p,L*1.8,.83);
   }else if(!low&&d>6.2&&q<(beach?.033:.074)&&field>.31&&!blocked(p.x,p.z,2.58)){
    const size=.39+.42*r();
    p.y-=.08;canopy(p,size*1.14,size,a,tint(light,dry));
    stalk(p,size*1.14,size,a,0xe6e1d3);shade(p,size*5,.84);
   }else if(!sea&&((!low&&q<.75)||(d>verge+1.22&&q<.24&&field>.36))){
    const L=min(di,(low?.67:1.42)*(.63+.88*r()));
    clump(p,L,L*(.79+.61*r()),a,tint(light,dry));shade(p,L*1.52,.83);
   }else if(!sea&&!beach&&field>.46&&d>verge+.47&&q<.52){
    const L=min(di,.55+.66*r());
    ferns(p,L,L*(.58+.31*r()),a,tint(light,.2));shade(p,L*1.32,.71);
   }else if(field<.56&&d>verge+.33&&q<.77){
    const L=min(di,.38+.72*r());
    plumes(p,L,L*(.64+.62*dry),a,tint(light+.12,.44+dry*.72));shade(p,L,.77);
   }else if(low){
    const L=min(di,.29+.64*r());
    grasses(p,L,L*(.27+.25*wet+.21*r()),a,tint(light+.08,dry));shade(p,L*.87,.55);
   }
  }
 }
 // Small flush anchor blocks close the square-cut ends of adjacent ribs.
 for(let i=index(start);i<=index(end);i++){
  if(s[i]<start||s[i]>=end||!(kind[i]&128))continue;
  for(let j=0;j<5;j++){
   const station=s[i]+j*(s[i+1]-s[i])*.2,h=half(station);
   const side=at(station,h+1).sub(at(station,h));
   const yaw=Math.atan2(-side.x,-side.z);
   for(let k=1;k<5;k++){
    if(j>0&&(j+k)%2!==0)continue;
    const height=.74*k-.15;
    sill(at(station,h+.184,height),.143,.154,yaw,0x797868,.108);
    if((j+k)%2===0)sill(at(station,h+.125,height),.048,.048,yaw,0x4c4a42,.018);
   }
  }
 }
 resident.set(start,page);page=null;
 }
 const nudge=curbFilter(group,geo,mask),weather=salt(geo);
 const visible=[];
 function stream(x,z){
  visible.length=0;
  for(let i=floor((x-278)/128);i<=floor((x+278)/128);i++)
  for(let j=floor((z-278)/128);j<=floor((z+278)/128);j++){
   const list=blocks.get(i*65536+j);
   if(!list)continue;
   for(const cell of list){
    const d=(x-cell.x)**2+(z-cell.z)**2;
    if(d>278*278)continue;
    if(!resident.has(cell.start))build(cell.start);
    cell.distance=d;visible.push(cell);
   }
  }
  visible.sort((a,b)=>a.distance-b.distance);
  // Evict by coordinate, not by direction of travel or order of visits.
  for(const id of resident.keys()){
   if(!visible.some(c=>c.start===id))resident.delete(id);
  }
  paintShade(x,z,resident);
 }
 let patched=false;
 // Bounded instance lists shared by the main, shadow and mirror passes.
 let lastX=1e8,lastZ=1e8;
 return (dt,cam,e)=>{
  const {x,z}=cam.position;
  if(!patched)patched=weather();
  nudge();
  breeze.value.set(e.windX||0,e.windZ||0).clampLength(0,8).multiplyScalar(.217);
  if((x-lastX)**2+(z-lastZ)**2<1.45)return;
  lastX=x;lastZ=z;
  stream(x,z);
  for(const {obj,id,range,limit} of bins){
   let n=0;
   for(const cell of visible){
    if(cell.distance>(range+75)**2||n>=limit)break;
    for(const p of resident.get(cell.start).layers[id]){
    const d2=(x-p.x)**2+(z-p.z)**2;
    if(d2>range*range||n>=limit)continue;
    // Let vegetation grow in over the last third of the draw radius.
    // Scale from the soil or the top of the wall, never around its centre.
    const fade=T.MathUtils.smoothstep(d2,.56*range*range,range*range);
    if(fade>.97)continue;
    if(fade>0&&obj.material!==trim){
      faded.copy(p.m).scale(scale.setScalar(1-fade));
      obj.setMatrixAt(n,faded);
    }else obj.setMatrixAt(n,p.m);
    obj.setColorAt(n,p.c);
    n++;
    }
   }
   obj.count=n;obj.visible=n>0;
   if(n){
    obj.boundingSphere.center.copy(cam.position);obj.boundingSphere.radius=range+65;
    for(const a of [obj.instanceColor,obj.instanceMatrix]){
      a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;
    }
   }
  }
 };
}

