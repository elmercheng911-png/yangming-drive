// Additional close-range layer for the Jinshan network. The forest's own
// survey knows the physical clearances, opposite carriageway and street lots.
import * as T from '../vendor/three.module.min.js';
import {scrub,fern,tussock,blades,random,cover,palette} from '../ride/forest-plants.js';
import {growingSpace,opening,silver,fields,caneGrove} from '../ride/forest-space.js';
import {addEasternSectors} from '../ride/forest-east.js';
import {ridgeBamboo} from '../ride/forest-jingshan.js';
import {forestFloor} from '../ride/avenue.js';
const {min,max,floor,hypot,abs,sin,cos,PI}=Math;
const key=(a,b)=>a*65536+b;
const surveys=new WeakMap();

export function cineSurvey(g){
 if(surveys.has(g))return;
 const build=g.groves;
 surveys.set(g,null);
 g.groves=(parent,geo,space,ground)=>{
  surveys.set(geo,{space,ground});
  return build?.(parent,geo,space,ground);
 };
}

// Project stem contacts onto the ground only. Unlike a transparent plane,
// the field follows cuts and cannot lie across asphalt, walls or a bridge.
function contacts(group,g){
 const land=group.children.find(o=>o.geometry===g.terrain)?.material;
 if(!land?.isMeshStandardMaterial)return ()=>{};
 const n=768,ppm=8,span=n/ppm,pixels=new Uint8Array(n*n);
 const tex=new T.DataTexture(pixels,n,n,T.RedFormat);
 tex.minFilter=tex.magFilter=T.LinearFilter;
 const origin=new T.Vector2(1e6,1e6);
 const hook=land.onBeforeCompile,cache=land.customProgramCacheKey();
 land.customProgramCacheKey=()=>cache+'-ground-cover-960';
 land.onBeforeCompile=(s,renderer)=>{
  hook.call(land,s,renderer);
  Object.assign(s.uniforms,{rootField:{value:tex},fieldOrigin:{value:origin}});
  s.fragmentShader='uniform sampler2D rootField;uniform vec2 fieldOrigin;\n'+s.fragmentShader.replace(
   '#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   {
   vec2 rel=WP.xz-fieldOrigin;
   float belt=1.-smoothstep(31.,44.,max(abs(rel.x),abs(rel.y)));
   float soil=texture2D(rootField,rel/96.+.5).r*belt*(1.-snow*.69);
   vec2 poreUV=vec2(dot(WP.xz,vec2(.89,.46)),dot(WP.xz,vec2(-.46,.89))+.72*WP.y);
   vec3 pores=texture2D(grit,poreUV*.943).rgb;
   float mossy=texture2D(billow,poreUV*.145+pores.bg*.077).b;
   vec3 humus=mix(vec3(.075,.041,.018),vec3(.023,.073,.025),smoothstep(.16,.64,mossy+.16*wet));
   float grain=clamp((pores.r+pores.g+.45*pores.b)*.75,.24,1.32);
   diffuseColor.rgb=mix(diffuseColor.rgb,humus*grain,soil*.63)*(1.-soil*.48);
   roughnessFactor=mix(roughnessFactor,.87-.38*wet+.09*pores.r,soil);
   }`);
 };
 land.needsUpdate=true;
 const canopy=[];
 group.traverse(o=>{
  if(o.isInstancedMesh&&/樹幹|榕樹$|樟科喬木$|庭園樹$/.test(o.name))canopy.push(o);
 });
 const stamp=(x,z,r,a)=>{
  const u=(x-origin.x)*ppm+n*.5-.5,v=(z-origin.y)*ppm+n*.5-.5,R=r*ppm;
  if(u<0||v<0||u>=n||v>=n)return;
  const a0=max(0,Math.ceil(u-R)),a1=min(n-1,floor(u+R)),b1=min(n-1,floor(v+R));
  for(let j=max(0,Math.ceil(v-R));j<=b1;j++){
   const hz=1-((j-v)/R)**2;
   for(let i=a0;i<=a1;i++){
    const w=hz-((i-u)/R)**2;
    if(w>0){const k=i+n*j;pixels[k]+=Math.round((255-pixels[k])*a*w*w)}
   }
  }
 };
 return (x,z,cells)=>{
  x=4*Math.round(x/4);z=4*Math.round(z/4);
  if(x===origin.x&&z===origin.y)return;
  origin.set(x,z);pixels.fill(0);
  for(const cell of cells)for(const p of cell.records){
   if(!p.kind.leafLitter)stamp(p.x,p.z,p.radius,p.kind.strength);
  }
  for(const o of canopy)if(o.visible){
   const m=o.instanceMatrix.array;
   for(let i=0;i<o.count*16;i+=16){
    if(abs(m[i+12]-x)>48||abs(m[i+14]-z)>48)continue;
    const w=min(2.1,1.44*hypot(m[i],m[i+2]));
    if(w>.24)stamp(m[i+12],m[i+14],w,.47);
   }
  }
  tex.needsUpdate=true;
 };
}

// Folded leaves, shaped in metres. Different tips, widths and crest heights
// give the litter silhouette some relief at motorbike eye level.
function fallen(){
 const positions=[],colors=[],indices=[],r=random(78124);
 for(let i=0;i<9;i++){
  const a=PI*2*r(),b=PI*2*r(),rad=.23*Math.sqrt(r()),x=sin(a)*rad,z=cos(a)*rad;
  const w=.013+.017*r(),l=.064+.077*r(),t=.37+.86*r(),h=.003+.003*r(),base=positions.length/3;
  for(let k=0;k<=4;k++){
   const u=k/4,ax=(u-.47)*l,sw=w*(.042+sin(u*PI)**.71);
   for(let j=-1;j<=1;j++){
    positions.push(x+ax*cos(b)+j*sw*sin(b),h+.005*sin(u*PI)*(1-abs(j))+.007*(u**4),z-ax*sin(b)+j*sw*cos(b));
    const f=t*(j===0?1.12:.8);
    colors.push(.187*f,.092*f,.024*f);
    if(k&&j<1){
     const c=base+k*3+j+1;
     indices.push(c-3,c,c-2,c-2,c,c+1);
    }
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();return [geo];
}
function layer(parent,material,depth,geometry,name,capacity,reach,strength,wood,solidDepth){
 const obj=new T.InstancedMesh(geometry[0],material,capacity),members=[obj];
 if(geometry[1]){
  const stem=new T.InstancedMesh(geometry[1],wood,0);
  stem.instanceMatrix=obj.instanceMatrix;stem.customDepthMaterial=solidDepth;members.push(stem);
 }
 const matrix=obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const tint=obj.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
 for(const m of members){
  m.count=0;m.visible=false;m.name=name+(m===obj?'':'・枝條');m.boundingSphere=new T.Sphere();
  m.receiveShadow=true;parent.add(m);
 }
 if(depth)obj.customDepthMaterial=depth;
 let radius=0;
 for(const geo of geometry){
  const {position:p,flex}=geo.attributes;
  for(let i=0;i<p.count;i++)radius=max(radius,hypot(p.getX(i),p.getZ(i))+1.85*(flex?.getX(i)??0));
 }
 return {obj,members,matrix,tint,radius,capacity,reach,strength,count:0,leafLitter:!depth};
}

function sectorMap(g,space){
 const map=new Map(),cells=[],{route,widths}=g;
 const blocked=new Uint8Array(route.length);
 for(const [a,b] of g.bridges)blocked.fill(1,max(a-1,0),b+2);
 const main={route,widths,blocked,stations:space.stations,path:0};
 for(let i=0;i<route.length-1;i+=16){
  const end=min(route.length-1,i+16),[x,,z]=route[(i+end)>>1];
  cells.push({i,end,x,z,east:main});
 }
 addEasternSectors(cells,g.network?.east,g.network?.xiaoyou,g.network?.west);
 for(const cell of cells){
  const id=key(floor(cell.x/80),floor(cell.z/80));
  if(!map.has(id))map.set(id,[]);
  const s=cell.east.stations,m=(cell.i+cell.end)>>1;
  cell.radius=max(s[m]-s[cell.i],s[cell.end]-s[m])+13;
  map.get(id).push(cell);
 }
 return map;
}

export function cineForest(group,g,world,U){
 const recorded=surveys.get(g),space=recorded?.space??growingSpace(g);
 const base=g.ground||g.height;
 const ground=recorded?.ground??((x,z)=>g.network?.foliageHeight?.(x,z)??base(x,z));
 const original=group.getObjectByName('草叢'),bush=group.getObjectByName('蕨與姑婆芋');
 const mat=g.avenueMaterials??{leaf:original?.material,shrub:bush?.material,depth:original?.customDepthMaterial,
  wood:group.getObjectByName('箭竹 · 樹幹')?.material};
 if(!mat.leaf||!mat.shrub||!mat.depth)return ()=>{};
 const parent=new T.Group();parent.name='陽明山・林下近景';group.add(parent);
 const under=contacts(group,g),map=sectorMap(g,space);
 const carpet=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82}),frost=new T.Color(.84,.91,1);
 const blade=mat.leaf.clone();blade.map=null;blade.alphaTest=0;blade.onBeforeCompile=mat.leaf.onBeforeCompile;
 blade.customProgramCacheKey=()=>'ride-blades';
 const layers=[];
 function make(label,geo,capacity,reach,shade=.49,material=mat.leaf,depth=mat.depth){
  const l=layer(parent,material,depth,geo,label,capacity,reach,shade,mat.wood,mat.solidDepth);
  layers.push(l);return l;
 }
 const reed=make('草嶺・芒花',tussock(904,true),1260,98,.46);
 const tuft=make('坡腳・草簇',tussock(506,false),2200,74,.43);
 const fernA=make('溪谷・蕨叢',fern(1274),920,59,.56,mat.shrub);
 const fernB=make('陰坡・姑婆芋',forestFloor(211),740,67,.63,mat.shrub);
 const cane=mat.wood?make('稜線・低矮竹叢',ridgeBamboo(173),310,68,.54):tuft;
 const hedge=make('林影・灌木',scrub(516),520,76,.63,mat.shrub);
 const groundGrass=make('路肩・細葉',blades(381),760,34,.37,blade,mat.solidDepth);
 const litter=make('林地・落葉',fallen(),460,27,0,carpet,null);
 const normal=new T.Vector3(),spin=new T.Quaternion(),up=new T.Vector3(0,1,0);
 const tilt=new T.Quaternion(),matrix=new T.Matrix4(),point=new T.Vector3(),scale=new T.Vector3();
 function generate(cell){
  const road=cell.east,{path,route,stations,widths,blocked,shoulder}=road;
  const r=random(0xace875^Math.imul(cell.i+1,60137)^Math.imul(path+1,429493));
  const records=cell.records=[];
  for(let i=cell.i;i<cell.end;i++){
   if(blocked[i]||blocked[i+1])continue;
   const [X,Y,Z]=route[i],to=route[i+1];
   const dx=to[0]-X,dz=to[2]-Z,dy=to[1]-Y,len=hypot(dx,dz);
   if(!(len>.03))continue;
   const nx=-dz/len,nz=dx/len,steps=Math.ceil(len/.72);
   for(const side of [-1,1]){
    if(shoulder?.[i]&(side>0?1:2))continue;
    for(let j=0;j<steps;j++){
     const t=(j+.09+.82*r())/steps,x=X+dx*t,y=Y+dy*t,z=Z+dz*t;
     const s=stations[i]+(stations[i+1]-stations[i])*t,hw=.5*(widths[i]+(widths[i+1]-widths[i])*t);
     const high=y>670,offsetMain=!path;
     const built=offsetMain?s<2350||s>31150||s>7630&&s<9430:
       path<3&&(i<road.approach||i>=road.endTown||path===2&&i>=road.town&&i<road.coast);
     const coastal=path===2&&i>=road.coast&&i<road.endTown;
     if(coastal&&side>0)continue;
     const open=offsetMain?(opening(s,side>0)||fields(s)):coastal||path===3||path===5&&y>620;
     const band=cover(.16*x+.48*side,.16*z);
     if(built&&r()<.63||band<.22&&r()<.74)continue;
     const dry=cover(.027*x,.027*z+.21*side),color=cover(.12*x,.08*z);
     function plant(kind,d,w,h,leaf=false){
      const X=x+nx*side*(hw+d),Z=z+nz*side*(hw+d);
      const spot=space.locate(X,Z);
      if(!spot||spot.span||spot.edge<spot.minPlant||spot.gap<.29)return;
      if((kind===hedge||kind===cane)&&spot.edge<spot.tree)return;
      if(spot.built&&spot.edge<3.4)return;
      const safe=min(spot.edge,spot.gap)-.27;
      if(safe<.14)return;
      const fit=min(1,safe/(w*kind.radius));
      if(fit<.54)return;
      w*=fit;h*=fit;
      const Y=ground(X,Z);
      if(!(Y>.57&&abs(Y-y)<d*1.17+.35))return;
      let axis=null;
      if(leaf){
       const a=ground(X+.17,Z),b=ground(X-.17,Z),c=ground(X,Z+.17),e=ground(X,Z-.17);
       if(!(abs(a-b)+abs(c-e)<.118&&abs(a+b-2*Y)+abs(c+e-2*Y)<.017))return;
       normal.set(b-a,.34,e-c).normalize();
       tilt.setFromUnitVectors(up,normal);spin.setFromAxisAngle(up,r()*2*PI);
       tilt.multiply(spin);point.set(X,Y+.004,Z);scale.set(w,h,w);
       axis=matrix.compose(point,tilt,scale).clone();
      }
      const rgb=leaf?[1,1,1]:palette(r,X,Z,true);
      if(!leaf){
       const warm=kind===reed||kind===tuft||kind===groundGrass;
       rgb[0]*=warm?.95+.26*dry:.77+.17*color;
       rgb[1]*=.81+.16*color;
       rgb[2]*=warm?.83-.07*dry:.96;
      }
      const angle=2*PI*r();
      records.push({x:X,y:leaf?Y+.004:Y-.042*h,z:Z,w,h,a:sin(angle)*w,b:cos(angle)*w,axis,rgb,kind,
       radius:min(2.06,.21+1.32*kind.radius*w)});
     }
     const edge=built?4.54:path===3?2.57:path===5?2.05:1.46;
     if(!built&&r()<.72)plant(tuft,edge+r()*.77,.41+.41*r(),.31+.39*band);
     if(!built&&r()<.56)plant(groundGrass,edge+.05+r()*.23,.21+.41*r(),.14+.29*r());
     if(!open&&!high&&!built&&color>.34&&r()<.52)plant(litter,edge+r()*.46,.59+.73*r(),.74,true);
     const inGrass=high||open||offsetMain&&silver(s,side>0);
     if(inGrass){
      if(r()<.36+.42*band)plant(reed,edge+.35+1.25*r(),.6+.43*r(),(.65+.5*r())*(open?.78:1));
      if(high&&!open&&r()<(caneGrove(s)?.41:.11))plant(cane,3.51+2.09*r(),.51+.19*r(),.58+.29*dry);
     }else if(r()<.31+.49*band){
      const k=dry<.59?(color>.56?fernB:fernA):tuft;
      plant(k,edge+.22+r()*1.02,.39+.43*r(),.56+.47*r());
     }
     if(!high&&!open&&band>.5&&r()<.36)plant(hedge,edge+1.84+r()*1.37,.51+.36*r(),.64+.38*band);
    }
   }
  }
 }
 let prevX=Infinity,prevY=Infinity,prevZ=Infinity,lastQ=-1;
 const active=new Set(),visible=[];
 return (dt,cam,e,q=2)=>{
  const eye=cam.position,{x,y,z}=eye;
  carpet.roughness=.89-.45*(e.wet||0);
  carpet.color.setScalar(1-.32*(e.wet||0)).lerp(frost,e.snow||0);
  if(q===lastQ&&(x-prevX)**2+(z-prevZ)**2+(y-prevY)**2<1.54)return;
  prevX=x;prevY=y;prevZ=z;lastQ=q;
  const u=floor(x/80),v=floor(z/80),ratio=q===2?1:q===1?.77:.46;
  visible.length=0;
  for(let i=u-3;i<=u+3;i++)for(let j=v-3;j<=v+3;j++){
   const row=map.get(key(i,j));
   if(!row)continue;
   for(const cell of row){
    const d2=(cell.x-x)**2+(cell.z-z)**2;
    if(d2>(113*ratio+cell.radius)**2)continue;
    cell.d2=d2;
    if(!cell.records){generate(cell);active.add(cell)}
    visible.push(cell);
   }
  }
  for(const cell of active)if((cell.x-x)**2+(cell.z-z)**2>(173+cell.radius)**2){
   cell.records=null;active.delete(cell);
  }
  visible.sort((a,b)=>a.d2-b.d2);
  under(x,z,visible);
  for(const kind of layers)kind.count=0;
  for(const cell of visible)for(const p of cell.records){
   const k=p.kind;
   if(k.count>=k.capacity||k.leafLitter&&e.snow>.26)continue;
   const d2=(p.x-x)**2+(p.y-y)**2+(p.z-z)**2,reach=k.reach*ratio;
   if(d2>=reach*reach)continue;
   const fade=1-T.MathUtils.smoothstep(d2,.54*reach*reach,reach*reach);
   if(fade<.024)continue;
   const index=k.count++,m=k.matrix.array,o=index*16;
   if(p.axis){
    scale.setScalar(fade);matrix.copy(p.axis).scale(scale);
    matrix.toArray(m,o);
   }else{
    m[o]=p.b*fade;m[o+2]=-p.a*fade;m[o+5]=p.h*fade;m[o+8]=p.a*fade;m[o+10]=p.b*fade;
    m[o+12]=p.x;m[o+13]=p.y;m[o+14]=p.z;m[o+15]=1;
   }
   k.tint.array.set(p.rgb,index*3);
  }
  for(const k of layers){
   for(const o of k.members){
    o.count=k.count;o.visible=k.count>0;
    o.castShadow=!k.leafLitter&&q>0;
    o.boundingSphere.center.copy(eye);o.boundingSphere.radius=ratio*k.reach+6;
   }
   if(k.count)for(const arr of [k.tint,k.matrix]){
    arr.clearUpdateRanges();arr.addUpdateRange(0,k.count*arr.itemSize);arr.needsUpdate=true;
   }
  }
 };
}

