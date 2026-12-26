// Sanriku coast. The physical surface follows the road's exact longitudinal
// grade. Bridge decks do not raise the visual terrain beneath them.
import * as T from '../../vendor/three.module.min.js';
import {mobile} from '../../mobile.js';
import {materials,tree,grove,scrub,tussock,fern,blades,random,helmetForest} from '../../ride/forest-plants.js';
import {conifer} from '../../ride/avenue.js';

const {min,max,floor,sin,cos,imul}=Math;
const key=(i,j)=>i*32768+j;
const clamp=t=>max(0,min(1,t));
function roads(g){
 const cells=new Map();
 function insert(line,widths,primary){
  const tangents=line.map((point,j)=>{
   const p=line[max(0,j-1)],q=line[min(j+1,line.length-1)];
   const len=Math.hypot(q[0]-p[0],q[2]-p[2])||1;
   return [(q[0]-p[0])/len,(q[2]-p[2])/len];
  });
  for(let i=0;i<line.length-1;i++){
   const [x,y,z]=line[i],[X,Y,Z]=line[i+1],u=X-x,v=Z-z,d=u*u+v*v;
   if(d<.00001)continue;
   let w=.5*(primary?widths[i]:widths)+1.1,W=.5*(primary?widths[i+1]:widths)+1.1,m=max(w,W)+2;
   const [ax,az]=tangents[i],[bx,bz]=tangents[i+1];
   const seg={x,y,z,u,v,ax,az,bx,bz,dy:Y-y,d,w,dw:W-w,primary};
   for(let a=floor((min(x,X)-m)/12);a<=floor((max(x,X)+m)/12);a++)for(let b=floor((min(z,Z)-m)/12);b<=floor((max(z,Z)+m)/12);b++){
    let id=key(a,b);if(!cells.has(id))cells.set(id,[]);cells.get(id).push(seg);
   }
  }
 }
 insert(g.route,g.widths,true);
 for(const b of g.branches||[])insert(b.points,b.width,false);
 return function(x,z){
  const cell=cells.get(key(floor(x/12),floor(z/12)));
  if(!cell)return null;
  let least=Infinity,y=null;
  for(const s of cell){
   // The asphalt strip's cross-sections are perpendicular to centred
   // tangents. Blend signed distances to the same two planes, avoiding
   // discontinuous tyre heights on the inside of tight bends.
   const a=x-s.x,b=z-s.z;
   const p=a*s.ax+b*s.az,q=(a-s.u)*s.bx+(b-s.v)*s.bz;
   const inside=p>=-1e-7&&q<=1e-7&&p-q>.001;
   const t=inside?clamp(p/(p-q)):clamp((a*s.u+b*s.v)/s.d);
   const dx=a-s.u*t,dz=b-s.v*t,w=s.w+t*s.dw;
   const d=dx*dx+dz*dz;
   if(d>w*w)continue;
   const score=d+(inside?0:300)+(s.primary?0:1000);
   if(score<least){least=score;y=s.y+t*s.dy}
  }
  return y;
 };
}
function terrainSampler(pos,idx){
 // Packed grid of faces, indexed in world coordinates.
 const n=512,size=64,base=n/2,offset=new Uint32Array(n*n+1);
 let slots;
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<idx.length;i+=3){
   const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
   const l=floor(min(pos[a],pos[b],pos[c])/size)+base,r=floor(max(pos[a],pos[b],pos[c])/size)+base;
   const t=floor(min(pos[a+2],pos[b+2],pos[c+2])/size)+base,h=floor(max(pos[a+2],pos[b+2],pos[c+2])/size)+base;
   for(let p=t;p<=h;p++)for(let j=l;j<=r;j++)if(pass)slots[offset[p*n+j]++]=i;else offset[p*n+j+1]++;
  }
  if(!pass){
   for(let k=1;k<offset.length;k++)offset[k]+=offset[k-1];
   slots=new Uint32Array(offset[n*n]);
  }
 }
 offset.copyWithin(1,0,n*n);offset[0]=0;
 return (x,z)=>{
  let id=(floor(z/size)+base)*n+floor(x/size)+base;
  for(let j=offset[id];j<offset[id+1];j++){
   let i=slots[j],a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
   let dx=x-pos[a],dz=z-pos[a+2],xb=pos[b]-pos[a],zb=pos[b+2]-pos[a+2],xc=pos[c]-pos[a],zc=pos[c+2]-pos[a+2];
   let det=xb*zc-zb*xc, u=(dx*zc-dz*xc)/det,v=(dz*xb-dx*zb)/det;
   if(u>=-.00001&&v>=-.00001&&u+v<1.00001)return pos[a+1]*(1-u-v)+pos[b+1]*u+pos[c+1]*v;
  }
  return -.1;
 };
}
export async function landscape(geo){
 const r=await fetch('miyagi/land/sanriku.bin');
 if(!r.ok)throw Error('宮城地形 '+r.status);
 const raw=await r.arrayBuffer(),[n,f,p,count]=new Uint32Array(raw,0,4);
 if(count!==geo.route.length||raw.byteLength!==16+n*8+f*12+p*8+1024*1024)throw Error('宮城路線與地形版本不符');
 const points=new Int16Array(raw,16,n*4),tri=new Uint32Array(raw,16+n*8,f*3);
 const sites=new Int16Array(raw,16+n*8+f*12,p*4),bay=new Uint8Array(raw,16+n*8+f*12+p*8);
 const pos=new Float32Array(n*3),zone=new Uint8Array(n*3);
 for(let k=0;k<n;k++){
  const a=k*4,b=k*3;
  pos[b]=points[a]*.5;pos[b+1]=points[a+1]*.02;pos[b+2]=points[a+2]*.5;
  for(let j=0;j<3;j++)zone[b+j]=Math.round(((points[a+3]>>5*j)&31)*255/31);
 }
 const terrain=new T.BufferGeometry();
 // Project the left bank onto the same centreline as the height bake. This
 // gives the concrete facing continuous UVs across the irregular DEM faces.
 const bank=new Float32Array(n*2);
 const path=geo.route;
 let metres=geo.stations;
 if(!metres){
  metres=[0];
  for(let i=1;i<path.length;i++)metres.push(metres[i-1]+Math.hypot(...path[i].map((v,k)=>v-path[i-1][k])));
 }
 const first=metres.findIndex(x=>x>23230),last=metres.findIndex(x=>x>25440);
 for(let i=0;i<n;i++){
  const x=pos[i*3],z=pos[i*3+2];
  if(x<380||x>2470||z<4150||z>5850)continue;
  let best=1e10,k=first;
  for(let j=first;j<=last;j+=6){
   const d=(x-path[j][0])**2+(z-path[j][2])**2;
   if(d<best){k=j;best=d}
  }
  const lo=max(first,k-6),hi=min(last,k+6);
  for(let j=lo;j<=hi;j++){
   const d=(x-path[j][0])**2+(z-path[j][2])**2;
   if(d<best){k=j;best=d}
  }
  const dx=path[k+1][0]-path[k-1][0],dz=path[k+1][2]-path[k-1][2],len=Math.hypot(dx,dz);
  const a=x-path[k][0],b=z-path[k][2];
  bank[2*i]=metres[k]+max(-1.7,min(1.7,(a*dx+b*dz)/len))-24000;
  bank[2*i+1]=(a*dz-b*dx)/len-geo.widths[k]*.5;
 }
 terrain.setAttribute('bankCoord',new T.BufferAttribute(bank,2));
 terrain.setAttribute('position',new T.BufferAttribute(pos,3));
 terrain.setAttribute('biome',new T.BufferAttribute(zone,3,true));
 terrain.setIndex(new T.BufferAttribute(tri,1));terrain.computeVertexNormals();
 const route=roads(geo),earth=terrainSampler(pos,tri);
 const height=(x,z)=>route(x,z)??earth(x,z);
 return {height,terrain,earth,populate(group,U){
  const shade=forestFloor();
  const surface=new T.Mesh(terrain,ground(U,shade));
  surface.name='三陸海岸・地形';surface.receiveShadow=true;group.add(surface);
  const water=geo.createSea(U,bay);group.add(water);
  const ridges=tunnelRoofs(group,surface.material,geo,earth);
  const start=geo.extraPlantSites||[];
  const all=new Int16Array(start.length+ridges.length+sites.length);
  all.set(start);all.set(ridges,start.length);all.set(sites,start.length+ridges.length);
  const trees=stand(group,all,start.length,geo,route,earth,shade);
  return (dt,cam,e,q)=>{
   water.userData.update(cam.position,e);
   trees(cam.position,e,q);
  };
 }};
}

// The road, tunnel lining and ridge above it are different surfaces. Patch
// the hill over the cut and continue the forest belt across each summit.
function tunnelRoofs(group,material,g,earth){
 const points=[],faces=[],biome=[],seed=[];
 const levels=[-18,-13,-10,-8,-6,-3,0,3,6,8,10,13,18],cols=levels.length;
 for(const span of g.tunnels){
  const first=span.start,last=span.end;
  for(let j=first;j<=last;j++){
   const [x,y,z]=g.route[j],a=g.route[j-1],b=g.route[j+1];
   const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
   const sideX=-dz/len,sideZ=dx/len;
   const toe=min(j-first,last-j);
   const A=earth(x-14*sideX,z-14*sideZ),B=earth(x+14*sideX,z+14*sideZ);
   for(let k=0;k<cols;k++){
    const d=levels[k],r=Math.abs(d),u=x+d*sideX,v=z+d*sideZ;
    const floorY=earth(u,v),entrance=y+8.76-.014*d*d;
    const centre=T.MathUtils.lerp(A,B,clamp(.5+d/28));
    const crest=max(entrance+1.5,centre+1.85+.72*sin(j*.35+d*.63));
    const bank=T.MathUtils.lerp(entrance,crest,T.MathUtils.smoothstep(toe,0,7));
    const height=T.MathUtils.lerp(bank,floorY-1.5,T.MathUtils.smoothstep(r,6.5,16));
    const n=points.length/3;
    points.push(u,height,v);biome.push(.95,.02,0);
    if(k&&j>first)faces.push(n-cols-1,n-cols,n,n-cols-1,n,n-1);
    if(r<=10&&toe>=2&&((k*7+j*9)%5<2)){
     seed.push(Math.round(u*4),Math.round(height*50),Math.round(v*4),(k+j)%5===2?7:1);
    }
    if(r<8&&toe<5&&toe>0)seed.push(Math.round(u*4),Math.round(height*50),Math.round(v*4),3);
   }
  }
 }
 const rock=new T.BufferGeometry();rock.setIndex(faces);
 rock.setAttribute('position',new T.Float32BufferAttribute(points,3));
 rock.setAttribute('bankCoord',new T.BufferAttribute(new Float32Array(points.length/3*2),2));
 rock.setAttribute('biome',new T.Float32BufferAttribute(biome,3));rock.computeVertexNormals();
 const top=new T.Mesh(rock,material);
 top.name='海岸山地・隧道上覆山林';top.castShadow=!mobile;top.receiveShadow=true;
 group.add(top);
 return seed;
}
// Small, world-locked contact occlusion map. A single scalar sample gives
// soil under roots a softer falloff even on the unlit side of a hill.
function forestFloor(){
 const size=mobile?256:512,ppm=size/128,center=new T.Vector2(1e5,1e5);
 const data=new Uint8Array(size*size);
 const tex=new T.DataTexture(data,size,size,T.RedFormat);
 tex.minFilter=tex.magFilter=T.LinearFilter;
 tex.needsUpdate=true;
 let refresh=false,previous=-1;
 function begin(eye,q){
  refresh=Math.abs(eye.x-center.x)>7.5||Math.abs(eye.z-center.y)>7.5||previous!==q;
  if(!refresh)return;
  previous=q;center.set(Math.round(eye.x),Math.round(eye.z));
  data.fill(0);tex.needsUpdate=true;
 }
 function root(x,z,radius,shade){
  if(!refresh)return;
  const u=(x-center.x+64)*ppm-.5,v=(z-center.y+64)*ppm-.5,r=radius*ppm;
  if(u<0||v<0||u>=size||v>=size)return;
  const xmax=min(size-1,floor(u+r)),zmax=min(size-1,floor(v+r)),factor=1/(r*r);
  for(let i=max(0,floor(v-r));i<=zmax;i++){
   const byZ=1-(i-v)*(i-v)*factor;
   for(let j=max(0,floor(u-r));j<=xmax;j++){
    const amount=byZ-(j-u)*(j-u)*factor;
    if(amount>0){
     const t=i*size+j;
     data[t]=max(data[t],floor(shade*amount*amount));
    }
   }
  }
 }
 return {begin,root,uniforms:{rootShade:{value:tex},rootOrigin:{value:center}}};
}
function ground(U,shade){
 const m=new T.MeshStandardMaterial({roughness:.94,side:T.FrontSide,shadowSide:T.DoubleSide});
 m.customProgramCacheKey=()=>'miyagi-soil-v4';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U,shade.uniforms);
  s.vertexShader='attribute vec2 bankCoord;varying vec2 dikeUV;attribute vec3 biome; varying vec3 terrainAt,canopy,slopeNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   terrainAt=position;canopy=biome;slopeNormal=normal;dikeUV=bankCoord;
  `);
  s.fragmentShader='varying vec2 dikeUV;uniform sampler2D grit,billow,rockMap,rootShade;uniform vec2 rootOrigin;uniform float snow,wet; varying vec3 terrainAt,canopy,slopeNormal;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 p=terrainAt;
   vec2 q=p.xz+p.y*vec2(.375,-.57);
   float distanceToEye=length(p-cameraPosition);
   float slope=1.-max(0.,normalize(slopeNormal).y);
   vec3 a=texture2D(billow,q*.0047).rgb;
   vec3 b=texture2D(grit,q*.143).rgb;
   vec3 c=texture2D(billow,q*.036+.047*a.gb).rgb;
   vec3 turf=mix(vec3(.028,.081,.023),vec3(.19,.196,.062),.17+.65*c.r+.18*a.b);
   float hill=smoothstep(.1,.82,a.r*.45+c.b*.55);
   vec3 woodland=mix(vec3(.009,.031,.023),vec3(.069,.105,.034),hill);
   woodland*=.63+.64*c.g+.34*b.r;
   vec3 cover=mix(turf,woodland,smoothstep(.12,.9,canopy.x+c.g*.29));
   // A second grass scale breaks up the broad patches on the embankments.
   vec2 stalkUV=mat2(.71,.7,-.7,.71)*q+.061*c.rg;
   vec3 stalk=texture2D(grit,stalkUV*vec2(.37,1.72)).rgb;
   float thatch=smoothstep(.44,.88,stalk.b*.65+b.g*.23+c.r*.12);
   float closeGrass=1.-smoothstep(17.,98.,distanceToEye);
   vec3 dapple=cover*(.60+.78*stalk.r+.19*b.r);
   dapple+=vec3(.091,.054,.008)*thatch*(1.-.7*canopy.r);
   cover=mix(cover,dapple,closeGrass);
   // Irrigated rectangles on the river flats. Several grain densities
   // keep levees readable at ground level without aliasing on the hills.
   vec2 field=mat2(.947,.321,-.321,.947)*p.xz;
   vec2 cell=field/vec2(61.,28.);
   vec2 rim=abs(fract(cell)-.5);
   float edging=smoothstep(.456,.495,max(rim.x,rim.y));
   float blade=.5+.5*sin(18.*field.y);
   float crop=.5+.5*sin(dot(floor(cell),vec2(7.38,17.57)));
   vec3 rice=mix(vec3(.125,.198,.04),vec3(.338,.305,.084),crop);
   rice*=.92+.14*b.r+.11*blade*(1.-smoothstep(8.,47.,distanceToEye));
   cover=mix(cover,mix(rice,vec3(.075,.058,.032),edging),smoothstep(.24,.8,canopy.y));
   cover=mix(cover,vec3(.146,.132,.104)*(.57+.74*b.g),canopy.b);
   vec3 stone=texture2D(rockMap,q*.076).rgb;
   vec3 rock=mix(vec3(.079,.065,.052),stone*.76,.62);
   rock*=.58+.62*c.b+.27*a.r;
   cover=mix(cover,rock,smoothstep(.15,.54,slope));
   float sand=1.-smoothstep(.1,1.88,p.y);
   cover=mix(cover,mix(vec3(.11,.092,.073),rock,.67),sand);
   float s=dikeUV.x,off=dikeUV.y;
   if(off>0.&&s> -550.&&s<1420.&&p.x>475.&&p.x<2340.&&p.z>4230.&&p.z<5660.){
    float rise=smoothstep(30.,192.,s);
    float toe=13.-11.6*smoothstep(-435.,-135.,s);
    float y=off-toe;
    float wall=smoothstep(-545.,-462.,s)*(1.-rise)*smoothstep(-.16,.23,y)*(1.-smoothstep(13.72,14.2,y));
    vec2 slab=vec2(s*.58,(y+.03)*.83);
    slab.x+=floor(slab.y)*.5;
    vec2 edges=abs(fract(slab)-.5);
    float seal=smoothstep(.465,.498,max(edges.x,edges.y))*(1.-smoothstep(40.,96.,distanceToEye));
    float chips=.83+.13*sin(dot(floor(slab),vec2(54.48,96.34)))+.16*b.r;
    vec3 facing=vec3(.325,.307,.273)*chips*(1.-.56*seal)*(.86+.2*stone.r);
    cover=mix(cover,facing,wall);
    float top=rise*(1.-smoothstep(1240.,1389.,s));
    float path=top*smoothstep(7.13,7.33,off)*(1.-smoothstep(11.08,11.32,off));
    cover=mix(cover,mix(vec3(.177,.158,.063),vec3(.27,.215,.11),a.b),top*(1.-smoothstep(15.,20.,off)));
    cover=mix(cover,vec3(.106,.101,.096)*(.84+.28*b.g),path);
    float tidalFlat=smoothstep(19.,25.,off)*top*(1.-smoothstep(1.6,2.3,p.y));
    cover=mix(cover,vec3(.43,.349,.214)*(.78+b.r*.39),tidalFlat);
   }
   cover*=.64+.52*b.r+.15*a.b+.1*c.r;
   cover*=1.-.28*wet;
   diffuseColor.rgb=mix(cover,vec3(.68,.744,.81),snow*pow(1.-slope,1.68)*(.58+.41*b.g));
   vec2 rootOffset=p.xz-rootOrigin;
   float roots=texture2D(rootShade,rootOffset/128.+.5).r;
   float rangeFade=1.-smoothstep(24.,53.,length(rootOffset));
   diffuseColor.rgb*=1.-roots*rangeFade*vec3(.51,.47,.41);
  `);
 };
 return m;
}
// Pools share the stem and foliage transform. Each placement is tied to a
// point on the triangulation, so rear-view passes never see a different wood.
function batch(group,mat,pair,cap,name,brush=false){
 // A cooler, occluded inner crown blends into the brighter new shoots.
 const {position:P,color:C0}=pair[0].attributes;
 if(C0){
  pair[0].computeBoundingBox();
  const top=max(.001,pair[0].boundingBox.max.y);
  for(let i=0;i<C0.count;i++){
   const x=P.getX(i),z=P.getZ(i),t=clamp(P.getY(i)/top);
   const sun=clamp(.87*t+.23*Math.hypot(x,z)/top+.058*cos(3*x+z));
   const light=(brush?.68:.53)+(brush?.51:.71)*sun;
   C0.setXYZ(i,C0.getX(i)*light*(.92+.20*sun),C0.getY(i)*light,C0.getZ(i)*light*(1.16-.27*sun));
  }
 }
 const list=pair.slice(0,2).map((geom,i)=>{
  const material=i?mat.wood:brush?mat.shrub:mat.leaf;
  const m=new T.InstancedMesh(geom,material,i?0:cap);
  if(!i)m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3).setUsage(T.DynamicDrawUsage);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.receiveShadow=true;m.visible=false;m.boundingSphere=new T.Sphere();
  if(i?mat.solidDepth:mat.depth)m.customDepthMaterial=i?mat.solidDepth:mat.depth;
  m.name=name;group.add(m);return m;
 });
 const A=list[0].instanceMatrix,C=list[0].instanceColor;
 if(list[1])list[1].instanceMatrix=A;
 let n=0;
 function add(x,y,z,w,h,angle,r,g,b){
  if(n>=cap||w<=.015||h<=.03)return;
  const u=sin(angle)*w,v=cos(angle)*w;
  const d=n*16,t=A.array;
  const spread=.96+.16*sin(3*angle+.13*x);
  t[d]=v;t[d+2]=-u;t[d+5]=h;t[d+8]=u*spread;t[d+10]=v*spread;
  t[d+12]=x;t[d+13]=y;t[d+14]=z;t[d+15]=1;
  C.setXYZ(n,r,g,b);n++;
 }
 function flush(eye,radius,shadow){
  for(const m of list){
   m.count=n;m.visible=n>0;m.castShadow=shadow;
   m.boundingSphere.center.copy(eye);m.boundingSphere.radius=radius;
  }
  if(n)for(const a of [A,C]){
   a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*n);a.needsUpdate=true;
  }
  n=0;
 }
 return {add,flush};
}
function cleared(x,z){
 return (x-2105.923)**2+(z-4476.84)**2<54||(x-1089.846)**2+(z-5174.754)**2<54;
}
function stand(group,sites,priority,geo,road,earth,shade){
 const mat=materials(),small=mobile;
 const broad=[tree(33,true),tree(47,true)];
 const batches=[
  batch(group,mat,grove(13,false),small?4000:19000,'遠山・常綠林'),
  batch(group,mat,grove(24,true),small?2100:6500,'沿海・雜木林'),
  batch(group,mat,broad[0],small?50:190,'闊葉・山毛櫸'),
  batch(group,mat,scrub(27),small?160:570,'山徑灌叢',true),
  batch(group,mat,tussock(11,false),small?300:1150,'堤岸短草',true),
  batch(group,mat,tussock(24,true),small?180:450,'野芒',true),
  batch(group,mat,conifer(true),small?28:146,'赤松'),
  batch(group,mat,conifer(false),small?34:182,'柳杉'),
  batch(group,mat,broad[1],small?50:190,'闊葉・楢'),
  batch(group,mat,grove(20,false),small?3000:17000,'濱海林冠'),
  batch(group,mat,grove(49,true),small?1150:3800,'北向坡・林冠'),
  batch(group,mat,tree(58,true),small?45:165,'闊葉・山櫸')
 ];
 const edge=verges(group,geo,road,earth,mat,shade);
 const cells=new Map(),stride=64;
 for(let i=0;i<sites.length;i+=4){
  if(cleared(sites[i]*.25,sites[i+2]*.25))continue;
  if(sites[i]>=709*4&&sites[i]<=763*4&&sites[i+2]>=-4011*4&&sites[i+2]<=-3921*4)continue;
  // Reserve the gravel apron and the side lane at the shrine entrance.
  if(sites[i]>=-446*4&&sites[i]<=-411*4&&sites[i+2]>=5838*4&&sites[i+2]<=5884*4)continue;
  const id=key(floor(sites[i]/(4*stride)),floor(sites[i+2]/(4*stride)));
  let b=cells.get(id);if(!b)cells.set(id,b=[]);b.push(i);
 }
 let x0=Infinity,z0=Infinity,level=-1;
 return (eye,e,q)=>{
  const x=eye.x,z=eye.z;
  mat.time.value=e.time??0;
  mat.snow.value=clamp(e.snow||0);mat.wet.value=clamp(e.wet||0);
  mat.strength.value=clamp(.32+Math.hypot(e.windX||0,e.windZ||0)*.055);
  mat.viewer.value.set(x,z);
  mat.wood.color.setScalar(.94-.17*mat.wet.value);
  mat.leaf.color.setScalar(.98-.22*mat.wet.value);
  edge.weather(mat.wet.value,mat.snow.value);
  q=small?0:q;
  if(q===level&&(x-x0)**2+(z-z0)**2<(q===2?2.2:3.75)**2)return;
  x0=x;z0=z;level=q;
  shade.begin(eye,q);
  const reach=[238,428,helmetForest?645:552][q];
  mat.reach.value=reach;
  const near=[52,86,112][q],mid=[112,176,259][q];
  for(let i=floor((x-reach)/stride);i<=floor((x+reach)/stride);i++)for(let j=floor((z-reach)/stride);j<=floor((z+reach)/stride);j++){
   const set=cells.get(key(i,j));if(!set)continue;
   for(const offset of set){
    const X=sites[offset]*.25,Y=sites[offset+1]*.02,Z=sites[offset+2]*.25,typ=sites[offset+3];
    const d2=(X-x)**2+(Z-z)**2;
    if(d2>reach*reach)continue;
    const d=Math.sqrt(d2),seed=(imul(offset+13,2654435761)^(sites[offset]*31))>>>0;
    const a=(seed&255)/255,b=((seed>>>8)&255)/255,c=((seed>>>16)&255)/255;
    const f=.68+.44*a+.083*sin(.083*X+.046*Z),angle=6.283*c;
    let id=typ,w=1,h=1,y=Y;
    if(typ>=3&&typ<=5){
     const radius=near*(typ===3?1.15:typ===5?.91:.84);
     if(d>radius)continue;
     const growth=1-T.MathUtils.smoothstep(d,radius*.78,radius);
     w=growth*(typ===3?.71+.75*b:.35+.55*b);
     h=growth*(typ===3?.58+.87*c:typ===4?.19+.59*c:.56+.53*c);
     y-=.044;
    }else if(typ===0){
     w=1.11+.72*c;h=.92+.8*b;y-=1.35;
     if(seed&32)id=9;
    }else{
     const cedar=typ===6||typ===7, verge=typ===2||typ===6;
     h=.89+.55*b+(cedar?.26:0);w=.78+.49*a;
     if(verge)w*=.77;
     if(d>mid){
      if((seed&3)===1)continue;
      id=9;h*=1.07;y-=.95;
     }else if(d>near||(!verge&&d>near*.63)){
      id=(seed&128)?1:10;w*=cedar?.68:.97;h*=cedar?1.4:1.04;y-=.36;
     }else if(cedar){
      id=typ===6||a<.29?6:7;
      w*=id===6?1.03:1.25;h*=id===6?1.08:1.55;
     }else id=a<.31?11:seed&64?2:8;
     if(d<near&&offset>=priority)y-=.16*h;
    }
    if(offset<priority&&typ===6&&X>-467&&X<-405&&Z>5911&&Z<5955){
     id=7;h=2.13+.98*b;w=1.08+.27*c;
    }
    if(d<62&&typ!==0){
     if(typ>=3&&typ<=5)shade.root(X,Z,.9*w,166);
     else{
      shade.root(X,Z,3.6*w,127);
      shade.root(X,Z,1.12*w,222);
     }
    }
    const ridge=sin(.063*X+.031*Z)+.47*cos(.18*Z-.04*X);
    const warm=clamp(.49+.29*ridge+.32*(b-.5));
    batches[id].add(X,y,Z,w,h,angle,f*(.69+.26*c+.24*warm),f*(1.04+.05*ridge),f*(.99+.2*b-.32*warm));
   }
  }
  batches.forEach((b,i)=>b.flush(eye,reach+110,q>0&&i!==0&&i!==9&&((i!==1&&i!==10)||q>1)));
  edge.move(eye,q);
 };
}

// Stream native grass and understorey from both road verges. Sampling the
// actual sloped triangles (not the road grade) keeps roots on the slope.
// Build each roadside cell once, with a seed independent of travel direction.
function verges(group,g,road,earth,mat,shade){
 const surfaces=g.groves?.tree?botanical(group,g.groves):null;
 // Curved blades are solid triangles, so they must skip the atlas cutout.
 const blade=mat.shrub.clone();
 blade.map=null;blade.alphaTest=0;blade.color.setRGB(.18,.275,.057);
 blade.onBeforeCompile=mat.shrub.onBeforeCompile;blade.customProgramCacheKey=()=>'miyagi-blades';
 const stemDepth=mat.depth.clone();
 stemDepth.map=null;stemDepth.alphaTest=0;stemDepth.onBeforeCompile=mat.depth.onBeforeCompile;
 stemDepth.customProgramCacheKey=()=>'miyagi-blades-depth';
 const plants=[
  batch(group,mat,tussock(93,false),mobile?660:1750,'堤坡・茅草',true),
  batch(group,mat,tussock(65,false),mobile?390:980,'路旁・野草',true),
  batch(group,mat,tussock(79,true),mobile?130:450,'三陸・薄芒',true),
  batch(group,mat,scrub(72),mobile?95:230,'林緣・低木',true),
  batch(group,mat,fern(139),mobile?100:285,'林蔭・蕨類',true),
  batch(group,{shrub:blade,depth:stemDepth},blades(328),mobile?40:250,'草甸・葉尖',true)
 ];
 const roads=g.route,arcs=new Float32Array(roads.length),hidden=new Uint8Array(roads.length);
 for(const list of [g.tunnels,g.bridges])for(const span of list||[])
  hidden.fill(1,max(0,span.start-2),span.end+2);
 const chunks=new Map(),lots=new Map(),block=48;
 function register(map,x,z,value){
  const id=key(x,z);
  if(!map.has(id))map.set(id,[]);
  map.get(id).push(value);
 }
 for(const [x,z,w,d,a] of g.miyagiBuildings||[]){
  const r=.5*Math.hypot(w,d)+3,house={x,z,w:w*.5+2,d:d*.5+2,u:cos(a),v:sin(a)};
  for(let i=floor((x-r)/block);i<=floor((x+r)/block);i++)
   for(let j=floor((z-r)/block);j<=floor((z+r)/block);j++)register(lots,i,j,house);
 }
 function built(x,z){
  const set=lots.get(key(floor(x/block),floor(z/block)));
  if(!set)return false;
  for(const h of set){
   const a=x-h.x,b=z-h.z;
   if(Math.abs(a*h.u+b*h.v)<h.w&&Math.abs(b*h.u-a*h.v)<h.d)return true;
  }
  return false;
 }
 for(let i=0;i<roads.length-1;i++){
  const [x,y,z]=roads[i],[X,Y,Z]=roads[i+1];
  arcs[i+1]=g.stations?.[i+1]??arcs[i]+Math.hypot(X-x,Y-y,Z-z);
  if(hidden[i]||arcs[i]>26970)continue;
  register(chunks,floor(x/block),floor(z/block),i);
 }
 function sow(indices){
  const out=[];
  for(const i of indices){
   const [x,y,z]=roads[i],[X,Y,Z]=roads[i+1],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
   if(len<.01)continue;
   const station=arcs[i];
   for(const side of [-1,1]){
    if(side<0&&station>2645&&station<2814)continue;
    const r=random(imul(i+3101,2654435761)+side*17931);
    const sea=side<0&&(station>8080&&station<9460||station>11720&&station<13300||station>23250&&station<25550);
    const park=station<485,town=station<1860||station>4030&&station<6330;
    const path=station<1920||station>4025&&station<6280||side<0&&station>7400&&station<13030||
      side>0&&(station>15000&&station<16900||station>23350&&station<25400);
    const wall=side>0&&station>24236&&station<24438;
    const shoulder=wall?5.9:path?2.55:1.33;
    const under=station>13960&&station<23340||station>2310&&station<4010||side>0&&station>7310&&station<13650;
    const n=Math.ceil(len*(mobile?1.75:3.6));
    for(let j=0;j<n;j++){
     const t=(j+.08+.84*r())/n,s=station+len*t;
     const wet=.43+.19*sin(.081*s+side)+.22*cos(.56*s+2*side)+.12*sin(1.33*s);
     if(r()>(park?.53:town?.41:1.02)*(.47+.92*wet))continue;
     const inner=r()<.55,off=shoulder+(inner?r()*.91:.83+3.15*r());
     const cross=side*(.5*(g.widths[i]+t*(g.widths[i+1]-g.widths[i]))+off);
     if(side<0&&s>23460&&s<24200&&off>13-11.6*T.MathUtils.smoothstep(s,23565,23865)-.3)continue;
     const u=x+dx*t-dz*cross/len,v=z+dz*t+dx*cross/len;
     if(road(u,v)!=null||built(u,v)||cleared(u,v))continue;
     const h=earth(u,v),rise=h-y-(Y-y)*t;
     if(h<.51||Math.abs(rise)>off*1.2+.34||wall&&rise<3.15)continue;
     const angle=r()*6.283,light=.73+.39*r(),dry=clamp(.9-wet+.32*r());
     let w=.37+.52*r(),height=(inner?.12:.18)+r()*(.19+.29*wet),kind=r()<.64?0:1;
     if(park||sea||town){
      height*=park?.43:sea?.64:.56;
     }else if(wet>.25){
      const b=r();
      if(!inner&&under&&off>4.35&&b<.096&&surfaces){
       // Keep branch tips clear of narrow lanes and of the sign corridor.
       kind=5;w=1.04+.38*r();height=1.45+.8*r();
      }else if(!inner&&b<.27&&rise>-.5){
       kind=3;w=.59+.55*r();height=.53+.58*r();
      }else if(under&&b<.45&&rise>-.12){
       kind=4;w=.6+.57*r();height=.62+.53*r();
      }else if(wet>.51&&b>.72){
       kind=2;w=.42+.41*r();height=.59+.54*r();
      }
     }
     const red=light*(.72+.55*dry),green=light*(1.08-.16*dry),blue=light*(.92-.29*dry);
     out.push({x:u,z:v,y:h,angle,w,height,kind,red,green,blue,d:0});
    }
   }
  }
  return out;
 }
 function move(eye,q){
  const radius=[37,60,88][q],d=radius+19,live=[];
  for(let i=floor((eye.x-d)/block);i<=floor((eye.x+d)/block);i++){
   for(let j=floor((eye.z-d)/block);j<=floor((eye.z+d)/block);j++){
    const chunk=chunks.get(key(i,j));if(!chunk)continue;
    chunk.plants??=sow(chunk);
    for(const p of chunk.plants){
     const dist=(eye.x-p.x)**2+(eye.z-p.z)**2;
     if(dist>radius*radius)continue;
     p.d=Math.sqrt(dist);live.push(p);
    }
   }
  }
  live.sort((a,b)=>a.d-b.d);
  const detail=surfaces?.fill(eye,q,live);
  for(const p of live){
   if(p.d<62&&(p.kind!==5||detail?.has(p)))shade.root(p.x,p.z,p.w*(p.kind===5?1.62:.86),p.kind<2?119:173);
   if(p.kind===5||detail?.has(p))continue;
   const k=1-T.MathUtils.smoothstep(p.d,radius*.72,radius);
   plants[p.kind].add(p.x,p.y-.044*p.height,p.z,p.w*k,p.height*k,p.angle,p.red,p.green,p.blue);
   if(p.kind<2&&q>0&&p.d<24){
    const tuft=1-T.MathUtils.smoothstep(p.d,15,24);
    plants[5].add(p.x,p.y-.035,p.z,p.w*tuft,p.height*1.65*tuft,p.angle+2,p.red,p.green,p.blue);
   }
  }
  plants.forEach((b,i)=>b.flush(eye,radius+24,q===2||q===1&&i>1));
 }
 return {move,weather:surfaces?.weather??(()=>{})};
}

// Close CC0 botanical scans share the existing game's physical material,
// bend profile, and alpha-tested shadow pass. Recycle a bounded pool even
// along the densest kilometres of woodland. The ordinary layer remains
// available at lower quality levels and for mobile players.
function botanical(group,{tree,brush,fern,maps,depths,grass}){
 const capacities=[10,4,4,4,4,6,6,6,6,36],snowColor=new T.Color(2.12,2.10,2.4);
 const sets=[tree,...brush,...fern,[[grass.geo,grass.mat]]].map((parts,i)=>{
  const cap=capacities[i];
  const matrices=new T.InstancedBufferAttribute(new Float32Array(16*cap),16).setUsage(T.DynamicDrawUsage);
  const colors=new T.InstancedBufferAttribute(new Float32Array(3*cap),3).setUsage(T.DynamicDrawUsage);
  const meshes=parts.map(([shape,material])=>{
   const mesh=new T.InstancedMesh(shape,material,0);
   mesh.customDepthMaterial=material===grass.mat?grass.depth:depths[maps.indexOf(material)];
   mesh.instanceColor=colors;mesh.instanceMatrix=matrices;
   mesh.boundingSphere=new T.Sphere();mesh.castShadow=mesh.receiveShadow=true;
   mesh.name=['林緣・小喬木','林緣・灌叢','山林・蕨類','野甸・芒穗'][i===0?0:i===9?3:i>=5?2:1];
   mesh.visible=false;group.add(mesh);return mesh;
  });
  return {cap,meshes,matrices,colors,n:0};
 });
 function weather(wet,snow){
  grass.mat.roughness=.71-.26*wet;
  grass.mat.color.setScalar(1-.28*wet).lerp(snowColor,.42*snow);
  maps.forEach((m,i)=>{
   const u=m.userData.surface;
   u.leafThickness.value=[0,0,.86,.65,1.08][i]*(1-snow);
   u.plantWet.value=wet*(1-snow);
   m.roughness=min(1,[1,.98,.95,.81,.86][i]+.33*snow);
   m.color.setScalar(1-.14*wet).lerp(snowColor,.32*snow);
  });
 }
 const node=new T.Object3D(),selected=new Set();
 function fill(eye,q,live){
  selected.clear();
  for(const p of live){
   if(q<1||p.kind<2)continue;
   const tree=p.kind===5,reed=p.kind===2,r=tree?59:reed?39:34;
   const radius=q===2?r:r*.66;
   if(p.d>radius)continue;
   const id=tree?0:reed?9:(p.kind===3?1:5)+floor(p.angle*.63661);
   const set=sets[id];
   if(set.n>=(q===2?set.cap:set.cap*.5))continue;
   const size=1-T.MathUtils.smoothstep(p.d,radius*.72,radius);
   if(size<.09)continue;
   if(size>.77)selected.add(p);
   const k=tree?size:.72+.28*size;
   const h=p.height*k*(tree?1:reed?1.02:1.35);
   const w=p.w*k*(tree?1:reed?1.18:1.24);
   node.position.set(p.x,p.y-h*(tree?.225:.089),p.z);
   node.scale.set(w,h,w*(.99+.16*cos(p.angle*6)));
   node.rotation.set(.036*sin(p.angle*7),p.angle,.038*cos(p.angle*3));
   node.updateMatrix();node.matrix.toArray(set.matrices.array,set.n*16);
   set.colors.setXYZ(set.n,p.red,p.green,p.blue);set.n++;
  }
  for(const set of sets){
   for(const mesh of set.meshes){
    mesh.count=set.n;mesh.visible=set.n>0;
    mesh.boundingSphere.center.copy(eye);mesh.boundingSphere.radius=90;
   }
   if(set.n){set.matrices.needsUpdate=true;set.colors.needsUpdate=true}
   set.n=0;
  }
  return selected;
 }
 return {fill,weather};
}
