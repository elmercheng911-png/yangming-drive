// Sanriku coast. The physical surface follows the road's exact longitudinal
// grade. Bridge decks do not raise the visual terrain beneath them.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {dxHost} from '../pack.js';
import {added,refine} from './terrace26.js';
import {materials,tree,grove,scrub,tussock,fern,blades,random,helmetForest} from '../ride/forest-plants.js';
import {conifer} from '../ride/avenue.js';
import {loadSlopeField,slopesHeader,soil as dandanSoil} from '../danda/slopeLight.js';
import {forestStream} from '../danda/forestStream.js';
import {qicaiPlants,qicaiSoil,qicaiNormal,qicaiPattern} from '../danda/qicaiPlants.js';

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
   const seg={x,y,z,u,v,ax,az,bx,bz,dy:Y-y,d,w,dw:W-w,primary,index:i};
   for(let a=floor((min(x,X)-m)/12);a<=floor((max(x,X)+m)/12);a++)for(let b=floor((min(z,Z)-m)/12);b<=floor((max(z,Z)+m)/12);b++){
    let id=key(a,b);if(!cells.has(id))cells.set(id,[]);cells.get(id).push(seg);
   }
  }
 }
 insert(g.route,g.widths,true);
 for(const b of g.branches||[])insert(b.points,b.width,false);
 return function(x,z,tyre){
  if(tyre){
   tyre.dirt=tyre.relief=tyre.metres=tyre.offset=0;
   tyre.trailSample??=[0,0,0];
  }
  const cell=cells.get(key(floor(x/12),floor(z/12)));
  if(!cell)return null;
  let least=Infinity,y=null,winner,fraction;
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
   if(score<least){least=score;y=s.y+t*s.dy;winner=s;fraction=t}
  }
  if(tyre&&winner?.primary){
   // Interpolate the same centred normals as the strip mesh. Refine the
   // fraction for inside and outside tyres on tight hairpins.
   const s=winner,i=s.index,A=x-s.x,B=z-s.z;
   const du=s.bx-s.ax,dv=s.bz-s.az;
   let t=fraction;
   const px=A-t*s.u,pz=B-t*s.v,tx=s.ax+du*t,tz=s.az+dv*t;
   const den=s.u*tx+s.v*tz-px*du-pz*dv;
   if(den>.01)t=clamp(t+(px*tx+pz*tz)/den);
   const u=s.ax+du*t,v=s.az+dv*t;
   const d=((B-t*s.v)*u-(A-t*s.u)*v)/max(.01,u*u+v*v);
   const m=g.stations[i]+t*(g.stations[i+1]-g.stations[i]);
   tyre.metres=m;tyre.offset=d;
   if(m>g.gravel){
    tyre.dirt=clamp((m-g.gravel)*.25);
    tyre.dirt*=tyre.dirt*(3-2*tyre.dirt);
    tyre.relief=g.trailRow?g.trailRow(m)(d,tyre.trailSample):g.trailField(m,d);
    if(g.danda&&g.trailCondition)tyre.dirt*=.105+.895*tyre.trailSample[4];
   }
  }
  return y;
 };
}
function terrainSampler(pos,idx,basin=false){
 // Packed grid of faces, indexed in world coordinates.
 // In the Danda corridor a coarse 64 m bucket contains thousands of small
 // bank faces. A second, tight spatial index uses the same GPU triangles.
 const n=basin?1792:1024,rows=basin?768:n,size=basin?16:64,ox=basin?932:n/2,oz=basin?436:n/2,offset=new Uint32Array(n*rows+1);
 let slots;
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<idx.length;i+=3){
   const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
   let l=floor(min(pos[a],pos[b],pos[c])/size)+ox,r=floor(max(pos[a],pos[b],pos[c])/size)+ox;
   if(basin){l=max(0,l);r=min(n-1,r);if(l>r)continue}
   let t=floor(min(pos[a+2],pos[b+2],pos[c+2])/size)+oz,h=floor(max(pos[a+2],pos[b+2],pos[c+2])/size)+oz;
   if(basin){t=max(0,t);h=min(rows-1,h);if(t>h)continue}
   for(let p=t;p<=h;p++)for(let j=l;j<=r;j++)if(pass)slots[offset[p*n+j]++]=i;else offset[p*n+j+1]++;
  }
  if(!pass){
   for(let k=1;k<offset.length;k++)offset[k]+=offset[k-1];
   slots=new Uint32Array(offset[n*rows]);
  }
 }
 offset.copyWithin(1,0,n*rows);offset[0]=0;
 return (x,z)=>{
  let id=(floor(z/size)+oz)*n+floor(x/size)+ox;
  for(let j=offset[id];j<offset[id+1];j++){
   let i=slots[j],a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
   let dx=x-pos[a],dz=z-pos[a+2],xb=pos[b]-pos[a],zb=pos[b+2]-pos[a+2],xc=pos[c]-pos[a],zc=pos[c+2]-pos[a+2];
   let det=xb*zc-zb*xc, u=(dx*zc-dz*xc)/det,v=(dz*xb-dx*zb)/det;
   if(u>=-.00001&&v>=-.00001&&u+v<1.00001)return pos[a+1]*(1-u-v)+pos[b+1]*u+pos[c+1]*v;
  }
  return -.1;
 };
}
export async function landscape(geo,raw,bay,forest){
 if(geo.taroko){
  const mod=await import('../taroko/valley.js');
  [geo.liwuSky,geo.ridgePatches]=await Promise.all([mod.horizon(),fetch('taroko/ridgeM.bin').then(r=>r.arrayBuffer()).then(b=>new Int32Array(b))]);
  geo.skySource=mod.hLight;
 }
 const ridgeMod=geo.danda?await import('../danda/ridgeline.js'):null;
 const [ridgeRaster,slopeMap]=ridgeMod?await Promise.all([ridgeMod.ridgeData(),loadSlopeField(geo)]):[null,null];
 const [n,f,groups,count]=new Uint32Array(raw,0,4);
 if(count!==geo.route.length||raw.byteLength!==16+n*12+f*12+groups*8)throw Error('台2線地形版本不符');
 const points=new Int32Array(raw,16,n*3),packed=new Int16Array(raw,16,n*6);
 let tri=new Uint32Array(raw,16+n*12,f*3),tiles=new Uint32Array(raw,16+n*12+f*12);
 const count3=(n+(geo.id==='coast'?added:0))*3;
 const pos=new Float32Array(count3),zone=new Uint8Array(count3);
 for(let k=0;k<n;k++){
  const a=k*3;
  pos[a]=points[a]*.1;pos[a+1]=packed[k*6+4]*(geo.danda?.125:.05);pos[a+2]=points[a+1]*.1;
  zone[a]=packed[k*6+5]&255;zone[a+2]=packed[k*6+5]>>>8;
 }
 if(geo.taroko){
  const patches=geo.ridgePatches;
  for(let i=0;i<patches.length;i+=2)pos[3*patches[i]+1]=patches[i+1]*.01;
 }
 if(geo.danda){
  // Packed terrain uses a 12.5 cm step. Preserve the sub-step shoreline
  // before both the terrain sampler and vertex normals are constructed.
  const response=await fetch('danda/lakeRelief.bin');
  if(!response.ok)throw Error('七彩湖岸高程 HTTP '+response.status);
  const mm=new Int8Array(await response.arrayBuffer());
  if(mm.length!==n)throw Error('七彩湖地形版本不符');
  for(let k=0;k<n;k++)if(mm[k])pos[3*k+1]+=mm[k]*.001;
 }
 if(geo.id==='coast')[tri,tiles]=refine(pos,zone,tri,tiles);
 // Cut back the terrain under the short aprons at either end of Route 2.
 for(const i of [0,geo.route.length-1]){
  const [x,y,z]=geo.route[i],p=geo.route[i===0?1:i-1];
  const angle=Math.atan2(x-p[0],z-p[2]),sx=Math.sin(angle),sz=Math.cos(angle);
  for(let k=0;k<pos.length;k+=3){
   const dx=pos[k]-x,dz=pos[k+2]-z;
   if(Math.abs(dx)>240||Math.abs(dz)>240)continue;
   const along=dx*sx+dz*sz,cross=Math.abs(dx*sz-dz*sx);
   if(along>=-6&&along<=(geo.danda?16:i===0?36:220)&&cross<geo.widths[i]*.5+14)pos[k+1]=Math.min(pos[k+1],y-.15);
  }
 }
 const terrain=new T.BufferGeometry();
 terrain.setAttribute('position',new T.BufferAttribute(pos,3));
 terrain.setAttribute('biome',new T.BufferAttribute(zone,3,true));
 terrain.setAttribute('bankCoord',new T.BufferAttribute(new Uint8Array(pos.length/3*2),2));
 terrain.setIndex(new T.BufferAttribute(tri,1));terrain.computeVertexNormals();
 const route=roads(geo),wide=terrainSampler(pos,tri);
 const fine=geo.danda?terrainSampler(pos,tri,true):null;
 const earth=fine?((x,z)=>x>=-14912&&x<13760&&z>=-6976&&z<5312?fine(x,z):wide(x,z)):wide;
 const height=(x,z,tyre)=>route(x,z,tyre)??earth(x,z);
 return {height,terrain,earth,populate(group,U,curbClearance=new Uint8Array(geo.route.length)){
  const shade=forestFloor(),mat=ground(U,shade,geo.taroko,geo.danda),list=[];if(geo.taroko){mat.userData.minerals=geo.skySource+geo.mineralGLSL;mat.userData.liwuSky=geo.liwuSky}
  for(let k=0,j=0;k<tiles.length/2;k++){
   const cell=tiles[k*2],size=tiles[k*2+1]*3;
   const x=Math.floor(cell/100)*750-32625,z=(cell%100)*750-32625;
   const part=new T.BufferGeometry();
   for(const [name,attr] of Object.entries(terrain.attributes))part.setAttribute(name,attr);
   part.setIndex(terrain.index);part.setDrawRange(j,size);j+=size;
   part.boundingSphere=new T.Sphere(new T.Vector3(x,geo.danda?1940:260,z),geo.danda?2350:1650);
   const surface=new T.Mesh(part,mat);surface.name='臺灣北部地形';
   surface.receiveShadow=true;group.add(surface);list.push({surface,x,z});
  }
  const alpine=geo.danda?qicaiPlants(group,geo,U,ridgeRaster,mobile):null;
  const ridgeUpdate=ridgeMod?ridgeMod.ridgeLayer(group,ridgeRaster,earth,mobile,U,!!geo.forestUltra,geo.lakeCrownAllowed):null;
  if(ridgeMod){mat.userData.ridge=ridgeRaster;mat.userData.slopeMap=slopeMap}
  const water=geo.createSea(U,bay);group.add(water);
  const ridges=tunnelRoofs(group,mat,geo,earth);
  const avenue=[];
  if(geo.northMouths){
   const {mileage:S,route:R}=geo;
   const omit=new Uint8Array(R.length);
   for(const b of geo.branches)omit.fill(1,max(0,b.index-3),b.index+4);
   for(const b of geo.bridges)omit.fill(1,max(0,b.start-1),b.end+2);
   for(const b of geo.tunnels)omit.fill(1,max(0,b.start-1),b.end+2);
   for(let i=2;i<R.length-1&&S[i]<66000;i++){
    const m=S[i],p=R[i],q=R[i+1];
    if(omit[i])continue;
    const len=Math.hypot(q[0]-p[0],q[2]-p[2])||1;
    function plant(d,t,h){
     const x=p[0]-d*(q[2]-p[2])/len,z=p[2]+d*(q[0]-p[0])/len;
     avenue.push(Math.round(x*4),Math.round((p[1]+h)*50),Math.round(z*4),t);
    }
    if(geo.divider[i]>2.2&&m<28660){
     if(!mobile)plant(0,3,.38);
     if((m<3550||m>7350&&m<9480||m>20500&&m<22950)&&i%5===1)plant(0,2,.18);
    }
    const verge=geo.widths[i]*.5+1.55;
    if(m<3370||m>7100&&m<9200||m>17100&&m<18900||m>39100&&m<40650||m>41280&&m<42400||m>48160&&m<50000||m>55500&&m<56300||m>61800&&m<62400){
     const street=m>41280;
     if(!street||!(curbClearance[i]&2)){
      if(i%4===2)plant(verge,2,.1);
      if(!mobile&&i%2===1&&(!street||i%4===1))plant(verge,3,.1);
      if(street&&(i%4===2||!mobile&&i%4===1))curbClearance[i]|=2;
     }
    }
    if(m>20000&&m<23600||m>37800&&m<40600||m>43920&&m<47060||m>50850&&m<54750||m>58500&&m<59770){
     for(const sign of [-1,1]){
      if(sign<0&&(m>43920&&m<47060||m>50850&&m<52300))continue;
      const d=sign*(verge+2+i%4),x=p[0]-d*(q[2]-p[2])/len,z=p[2]+d*(q[0]-p[0])/len;
      const y=earth(x,z)-p[1];
      if(y> -1&&y<(m>41300?9:4)&&(m<41300||route(x,z)==null))plant(d,i%2===0?1:3,y-.08);
      if(m>50850&&m<52300&&!mobile){
       const a=verge+.79,b=p[0]-a*(q[2]-p[2])/len,c=p[2]+a*(q[0]-p[0])/len;
       const rise=earth(b,c)-p[1];
       if(rise>-.5&&rise<5&&route(b,c)==null)plant(a,i%3===0?5:3,rise-.07);
      }
     }
    }
   }
  }
  const all=new Int32Array(ridges.length+forest.length+avenue.length);
  // CHMv2: one unfiltered byte per source site, followed by 40 m verge statistics.
  if(geo.danda&&geo.canopyHeight){
   const n=forest.length/4;
   if(geo.canopyHeight.length!==n+8*Math.ceil(geo.stations.at(-1)/40))throw Error('丹大樹冠資料與路線版本不符');
   geo.woodHeight=new Uint8Array(all.length/4);
  }
  all.set(ridges);let k=ridges.length;
  for(let i=0;i<forest.length;i+=4){
   const last=geo.route.at(-1),dx=forest[i]-last[0],dz=forest[i+2]-last[2],along=-dx*.627+dz*.779;
   if(!geo.danda&&along>-355&&along<220&&Math.abs(dx*.779+dz*.627)<31)continue;
   if(geo.taroko&&geo.trailClearing?.(forest[i],forest[i+1]*.05,forest[i+2]))continue;
   const kind=forest[i+3];if(mobile&&kind===0&&i%12)continue;
   // Danda tree IDs and the CHM stay in their original order. Anchor the
   // existing trunks to the refined TIN rather than the old quantized Y.
   const rootLevel=geo.danda?(earth(forest[i],forest[i+2])-.105)*50:
     geo.id==='coast'?earth(forest[i],forest[i+2])*50:forest[i+1]*2.5;
   if(geo.woodHeight&&(kind<3||kind>5)){
    const metres=geo.canopyHeight[i>>2];
    if(metres<5)continue;
    geo.woodHeight[k>>2]=metres;
   }
   all[k++]=forest[i]*4;all[k++]=Math.round(rootLevel);all[k++]=forest[i+2]*4;all[k++]=kind;
  }
  all.set(avenue,k);k+=avenue.length;
  const trees=geo.liwuforest?.(group,geo,earth,U,shade)||stand(group,all.subarray(0,k),0,geo,route,earth,shade);
  let px=1e7,pz=1e7;
  return (dt,cam,e,q)=>{
   const {x,z}=cam.position;
   if((x-px)**2+(z-pz)**2>40**2){
    px=x;pz=z;
    for(const b of list){
     const d=(b.x-x)**2+(b.z-z)**2;
     b.surface.visible=d<(mobile?1600:geo.danda?12300:5900)**2;
     b.surface.castShadow=!mobile&&d<1100**2;
    }
   }
   ridgeUpdate?.(cam.position);alpine?.(cam.position);
   water.userData.update(cam.position,e);trees(cam.position,e,q);
  };
 }};
}

// The road, tunnel lining and ridge above it are different surfaces. Patch
// the hill over the cut and continue the forest belt across each summit.
function tunnelRoofs(group,material,g,earth){
 const points=[],faces=[],biome=[],seed=[];
 const levels=[-18,-13,-10,-8,-6,-3,0,3,6,8,10,13,18],cols=levels.length;
 for(const span of g.tunnels){
  if(span.name==='明隧道')continue;
  const first=span.start,last=span.end;
  for(let j=first;j<=last;j++){
   const [x,y,z]=g.route[j],a=g.route[j-1],b=g.route[j+1];
   const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
   const sideX=-dz/len,sideZ=dx/len;
   const toe=min(j-first,last-j);
   const A=earth(x-14*sideX,z-14*sideZ),B=earth(x+14*sideX,z+14*sideZ);
   for(let k=0;k<cols;k++){
    const d=levels[k],r=Math.abs(d),u=x+d*sideX,v=z+d*sideZ;
    const floorY=earth(u,v),entrance=y+g.widths[j]*.5+3.94-.014*d*d;
    const centre=T.MathUtils.lerp(A,B,clamp(.5+d/28));
    const crest=max(entrance+1.5,centre+1.85+.72*sin(j*.35+d*.63));
    const bank=T.MathUtils.lerp(entrance,crest,T.MathUtils.smoothstep(toe,0,7));
    const cap=g.dandaTunnelCap?.get(j);
    const height=cap&&r<=10?max(floorY,cap(d)):T.MathUtils.lerp(bank,floorY-1.5,T.MathUtils.smoothstep(r,6.5,16));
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
 // The Danda bore is one continuous cut from floor to roof. Only the
 // existing seed order is needed above, never a second cap on top of it.
 if(g.dandaTunnelCap)return seed;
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
function ground(U,shade,taroko,danda){

 const m=new T.MeshStandardMaterial({roughness:.94,side:T.FrontSide,shadowSide:T.DoubleSide});
 m.customProgramCacheKey=()=>taroko?'taroko-veins':'tw2-soil-1';if(danda)m.defines={...m.defines,DANDA:1};if(taroko)m.defines={...m.defines,TAROKO:1};
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U,shade.uniforms);
  if(taroko)s.uniforms.liwuSky={value:m.userData.liwuSky};
  if(danda){s.uniforms.ridgeDD={value:m.userData.ridge};s.uniforms.ddSkyValley={value:m.userData.slopeMap}}
  s.vertexShader='attribute vec2 bankCoord;varying vec2 dikeUV;attribute vec3 biome; varying vec3 terrainAt,canopy,slopeNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   terrainAt=position;canopy=biome;slopeNormal=normal;dikeUV=bankCoord;
  `);
  s.fragmentShader=`#ifdef DANDA
uniform sampler2D ridgeDD;
${qicaiPattern}
${slopesHeader}
vec3 trailEdge(vec3 p,sampler2D field){
 vec2 q=p.xz+vec2(.375,-.57)*p.y;
 vec3 fine=texture2D(field,q*.54).rgb;
 vec3 coarse=texture2D(field,q*.143).rgb;
 float straw=smoothstep(2200.,2770.,p.y);
 float bunch=smoothstep(.29,.8,.54*coarse.g+.47*fine.b);
 vec3 turf=mix(vec3(.043,.058,.018),vec3(.119,.085,.028),straw);
 vec3 debris=mix(vec3(.047,.030,.016),vec3(.147,.109,.073),coarse.r);
 return mix(debris,turf,bunch*.71)*(.25+.75*fine.b+.47*coarse.g+.28*fine.r);
}
#endif

`+'varying vec2 dikeUV;uniform sampler2D grit,billow,rockMap,rootShade;uniform vec2 rootOrigin;uniform float snow,wet; varying vec3 terrainAt,canopy,slopeNormal;\n'+(m.userData.minerals||'')+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   #ifdef TAROKO
   normal=liwuNormal(-vViewPosition,normal,cliffHeight);
   #endif
   #ifdef DANDA
   ${qicaiNormal}
   #endif
  `).replace('#include <map_fragment>',`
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
   vec3 gritSand=vec3(.385,.303,.198)*(.64+.49*b.r+.19*a.g);
   float beach=1.-smoothstep(.7,3.6,p.y);
   cover=mix(cover,mix(gritSand,rock,.22+.7*smoothstep(.05,.22,slope)),beach);
   cover=mix(cover,stone*.37,smoothstep(.26,.55,slope));
   #ifdef TAROKO
   float valley=clamp(dikeUV.y/255.,0.,1.);
   float rise=mix(110.,dikeUV.x*.5-4.,smoothstep(.08,.58,valley));
   float cliffHeight=0.;
   float exposed=smoothstep(.19,.49,slope+(c.r-.46)*.32);
   float bar=valley*(1.-smoothstep(1.3,5.4,rise+.6*(a.g-.5)));
   vec3 leafNoise=texture2D(billow,p.xz*.013+p.yy*vec2(.014,.008)).rgb;
   float green=dot(vec3(leafNoise.b,a.g,c.r),vec3(.46,.27,.27))+.19*(b.r-.47);
   float grove=smoothstep(.4,.62,green-.36*(slope-.35)-bar*.55);
   vec3 lush=mix(vec3(.009,.024,.016),vec3(.07,.118,.043),smoothstep(.29,.79,c.g+.42*(b.r-.5)));
   lush*=.35+.87*b.r+.55*leafNoise.b;
   vec3 bluff=liwuStone(p,rise,0.,cliffHeight);
   cliffHeight*=exposed*(1.-grove);
   cover=mix(cover,mix(bluff,lush,grove),exposed);
   cover=mix(cover,lush,(1.-exposed)*smoothstep(52.,168.,p.y)*.75);
   vec3 gravel=texture2D(grit,q*.49+.15*leafNoise.rg).rgb;
   vec3 scree=mix(vec3(.13,.139,.15),vec3(.415,.402,.36),smoothstep(.17,.78,gravel.r+.53*(a.g-.5)+.57*(leafNoise.b-.5)+.17*(b.g-.5)));
   scree*=.67+.6*gravel.b;
   cover=mix(cover,scree*(.52+.48*smoothstep(-.05,.92,rise)),bar*(1.-exposed));
   #endif
#ifdef DANDA
   // Schist road cuts with tilted bedding, exposed talus and dry high meadow.
   vec2 cutUV=vec2(dot(p.xz,vec2(.52,.61))+.19*p.y,p.y*.95+dot(p.xz,vec2(.047,-.17)));
   vec3 flake=texture2D(rockMap,cutUV*.056+c.br*.076).rgb;
   vec3 fissure=texture2D(grit,cutUV*vec2(.035,.265)).rgb;
   float shelf=cutUV.y*.63+1.66*c.r+.41*flake.g+4.33*a.g;
   float strata=1.-smoothstep(.018,.081+.21*min(1.,fwidth(shelf)),abs(fract(shelf)-.5));
   vec3 shale=mix(vec3(.081,.070,.06),vec3(.32,.287,.259),.51*c.r+.24*stone.r+.15*b.b+.24*flake.b);
   shale*=.23+.42*flake.r+.33*stone.b+.52*fissure.g+.54*b.g-.33*strata;
   float altitude=smoothstep(2280.,2830.,p.y+160.*(a.g-.5));
   vec3 hay=mix(vec3(.049,.059,.022),vec3(.212,.167,.065),.42*c.r+.38*a.g+.27*b.r);
   hay*=.55+.56*b.r+.43*stalk.g+.37*thatch;
   vec3 native=mix(woodland,hay,altitude*smoothstep(.22,.71,c.g*.38+.46*a.g+.19*b.g+.17));
   cover=mix(cover,native,smoothstep(630.,1080.,p.y));
   cover=mix(cover,hay*.94,altitude*.63);
   float saddleD=1.-smoothstep(57.,198.,length(p.xz-vec2(6635.,-952.)));
   cover=mix(cover,mix(vec3(.049,.037,.014),vec3(.142,.106,.031),.49*stalk.g+.32*c.g+.19*thatch)*(.56+stalk.b*.78),saddleD*.82);
   cover=mix(cover,mix(woodland,turf,.24),.63*canopy.b*(1.-smoothstep(365.,790.,p.y)));
   vec3 litter=mix(vec3(.052,.032,.017),vec3(.178,.113,.067),stalk.r)*(.48+.76*stalk.b+.25*b.g);
   cover=mix(cover,litter,smoothstep(.31,.95,canopy.b)*smoothstep(500.,950.,p.y)*.74);
   cover*=.67+.46*stalk.b+.17*b.r+.37*(a.r-.5);
   cover=mix(cover,shale,smoothstep(.22,.49,slope+.33*(c.g-.5)+.21*(b.g-.45)));
   // Wind-exposed meadow above the lake basin.  Use the same near and far
   // colour ranges as the shallow shelf, filtered at long optical distances.
   float basin=(1.-smoothstep(390.,780.,length(p.xz-vec2(10180.,712.))))*smoothstep(2780.,2880.,p.y);
   vec2 contour=p.xz*.026+vec2(.036,.012)*p.y;
   vec3 scrub=texture2D(billow,contour+.1*a.gb).rgb;
   float blades=smoothstep(.29,.78,.48*scrub.r+.36*scrub.g+.16*c.b);
   vec3 meadowD=mix(vec3(.035,.067,.014),vec3(.238,.172,.052),blades);
   vec2 slopeQ=p.xz+vec2(.29,-.4)*p.y;
   float tuftsD=texture2D(billow,slopeQ*.137+scrub.gr*.34).b;
   float stemsD=texture2D(grit,slopeQ*vec2(.32,.42)+tuftsD*.04).r;
   float hollowsD=smoothstep(.33,.67,tuftsD*.69+stemsD*.31);
   meadowD*=.24+.36*scrub.b+.32*fissure.r+.29*stalk.b+.46*hollowsD+.21*(stemsD-.5);
   cover=mix(cover,meadowD,.81*basin*(1.-smoothstep(.18,.4,slope)));
   #endif

   cover*=.64+.52*b.r+.15*a.b+.1*c.r;
   #ifdef TAROKO
   cover*=landLight(liwuAt(p.xz+vec2(-13000.,96000.)));
   #endif
   #ifdef DANDA
   float boundary=smoothstep(.28,.92,canopy.b+.22*(b.g-.5))*(1.-smoothstep(.12,.39,slope));
   cover=mix(cover,trailEdge(p,grit),boundary*.92);
   // Local alluvial terrace at the crossing. Use the height of the existing water surface.
   float bankLevel=p.y-(455.35-.0049*(p.z+3459.));
   float fan=(1.-smoothstep(120.,230.,distance(p.xz,vec2(-12849.,-3459.))))*(1.-smoothstep(1.65,3.36,bankLevel))*(1.-smoothstep(.14,.48,slope));
   vec3 cob=texture2D(grit,p.xz*.52+.14*b.gb).rgb;
   vec3 depositColor=mix(vec3(.047,.042,.032),vec3(.209,.190,.166),smoothstep(.22,.86,.37*stalk.r+.46*cob.r+.29*b.g+.37*(a.g-.5)));
   depositColor*=.33+.75*cob.g+.49*stalk.b+.23*c.b;
   cover=mix(cover,depositColor*(.46+.54*smoothstep(.02,1.04,bankLevel+.42*(b.r-.49))),fan);
   // Finer sloped forest texture beyond the geometric canopy. Heights,
   // clearings and the upper treeline follow the same TWD97 field.
   vec2 ridgeUV=(p.xz+vec2(16000.,10000.))/vec2(32768.,16384.);
   float chmDD=255.*texture2D(ridgeDD,ridgeUV).r;
   float validDD=smoothstep(-16000.,-15500.,p.x)*(1.-smoothstep(14200.,14800.,p.x))*
                 smoothstep(-9990.,-9510.,p.z)*(1.-smoothstep(5940.,6370.,p.z));
   float levelDD=smoothstep(4.,10.,chmDD+.84*(a.r-.5))*smoothstep(46.,169.,distanceToEye);
   float shadeDD=smoothstep(1.,27.,chmDD);
   vec2 fUV=p.xz*.028+vec2(.009,.014)*p.y;
   vec3 gapsDD=texture2D(billow,fUV+.077*a.rg).rgb;
   float overlapDD=dot(gapsDD,vec3(.38,.24,.38));
   float foliageDD=texture2D(grit,q*.036+.034*c.br).g;
   vec3 standDD=mix(vec3(.074,.124,.046),vec3(.024,.066,.033),shadeDD);
   float sideDD=clamp((texture2D(ridgeDD,ridgeUV+vec2(.000244,.000488)).r-
                 texture2D(ridgeDD,ridgeUV-vec2(.000244,.000488)).r)*10.,-.31,.31);
   standDD*=.12+1.06*overlapDD+.43*foliageDD+.39*c.r+sideDD;
   cover=mix(cover,standDD,validDD*levelDD*.97);
   ${qicaiSoil}
   ${dandanSoil}
   #endif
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
function batch(group,mat,pair,cap,name,brush=false,prelit=false){
 // A cooler, occluded inner crown blends into the brighter new shoots.
 const {position:P,color:C0}=pair[0].attributes;
 if(C0&&!prelit){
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
 return {add,flush,mesh:list[0]};
}
function cleared(x,z){
 return (x-2105.923)**2+(z-4476.84)**2<54||(x-1089.846)**2+(z-5174.754)**2<54;
}
function stand(group,sites,priority,geo,road,earth,shade){
 const mat=materials(),small=mobile;
 const broad=[tree(33,true),tree(47,true)];
 const managed=!!(geo.danda&&geo.woodHeight);
 const batches=managed?[
   null,null,null,
   batch(group,mat,scrub(27),small?256:780,'山徑灌叢',true),
   batch(group,mat,tussock(11,false),small?300:1150,'丹大・短草',true),
   batch(group,mat,tussock(24,true),small?180:450,'丹大・高草',true)
 ]:[
  batch(group,mat,grove(13,false),small?4000:19000,geo.danda?'丹大・遠山・山林':'遠山・常綠林'),
  batch(group,mat,grove(24,true),small?2100:6500,geo.danda?'丹大・混合林':'沿海・雜木林'),
  batch(group,mat,broad[0],small?50:190,geo.danda?'丹大・闊葉甲':'闊葉・山毛櫸'),
  batch(group,mat,scrub(27),small?160:570,'山徑灌叢',true),
  batch(group,mat,tussock(11,false),small?300:1150,geo.danda?'丹大・短草':'堤岸短草',true),
  batch(group,mat,tussock(24,true),small?180:450,geo.danda?'丹大・高草':'野芒',true),
  batch(group,mat,conifer(true),small?28:146,geo.danda?'丹大・松型針葉':'赤松'),
  batch(group,mat,conifer(false),small?34:182,geo.danda?'丹大・塔型針葉':'柳杉'),
  batch(group,mat,broad[1],small?50:190,geo.danda?'丹大・闊葉乙':'闊葉・楢'),
  batch(group,mat,grove(20,false),small?3000:17000,geo.danda?'丹大・山林樹冠':'濱海林冠'),
  batch(group,mat,grove(49,true),small?1150:3800,'北向坡・林冠'),
  batch(group,mat,tree(58,true),small?45:165,geo.danda?'丹大・闊葉丙':'闊葉・山櫸')
 ];
 if(dxHost)geo.trunkRayMeshes=managed?[]:[2,6,7,8,11].map(i=>batches[i].mesh);
 const continuous=managed?forestStream(group,geo,sites,mat,small,batch,shade):null;
 const edge=verges(group,geo,road,earth,mat,shade);
 const cells=new Map(),stride=64;
 for(let i=0;i<sites.length;i+=4){
  if(managed&&(sites[i+3]<3||sites[i+3]>5||(sites[i]*.25-10047.77989)**2+(sites[i+2]*.25-635.28816)**2<=4000000))continue;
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
  if(q===level&&(x-x0)**2+(z-z0)**2<(q===2?2.2:3.75)**2){continuous?.(eye,q,false);return}
  x0=x;z0=z;level=q;
  shade.begin(eye,q);
  continuous?.(eye,q,true);
  const reach=managed?142:[238,428,helmetForest?645:552][q];
  // Disable the legacy sinking transition. The tree shaders blend at fixed height.
  mat.reach.value=managed?2200:reach;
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
  batches.forEach((b,i)=>b?.flush(eye,reach+110,q>0&&i!==0&&i!==9&&((i!==1&&i!==10)||q>1)));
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
  batch(group,mat,tussock(79,true),mobile?130:450,'北海岸・薄芒',true),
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
 // Keep grass off hardstandings in front of the eastern shop houses.
 const hardstands=[];
 for(const row of g.lots||[]){
  const f=row[10]?.profile;
  if(f!==7&&f!==8&&f!==11&&f!==12)continue;
  const [x,z]=row,front=row[6],shape=row[8];
  const yard=(k,d)=>{
   const j=(k+2)%shape.length,X=x+.1*shape[k],Z=z+.1*shape[k+1];
   const u=(shape[j]-shape[k])*.1,v=(shape[j+1]-shape[k+1])*.1,l=Math.hypot(u,v);
   if(l>.05)hardstands.push([X+.5*(u-v*d/l),Z+.5*(v+u*d/l),l,d,Math.atan2(v,u)]);
  };
  yard(2*front,f===7?18:f===8?13:f===11?6:7.8);
  if(f===7||f===8)yard((2*front+2)%shape.length,f===7?2.5:.37);
 }
 for(const [x,z,w,d,a] of (g.miyagiBuildings||[]).concat(hardstands)){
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
  if(hidden[i])continue;
  register(chunks,floor(x/block),floor(z/block),i);
 }
 function sow(indices){
  const out=[];
  for(const i of indices){
   const [x,y,z]=roads[i],[X,Y,Z]=roads[i+1],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
   if(len<.01)continue;
   const station=arcs[i];
   for(const side of [-1,1]){
    // Preserve the concrete yard, walls and pad on the Liufensuo bend.
    if(g.danda&&(side<0?station<35334&&arcs[i+1]>35244:station<35324&&arcs[i+1]>35278))continue;
    const r=random(imul(i+3101,2654435761)+side*17931);
    const sea=!g.danda&&side<0&&station>13600;
    const park=false,town=g.danda?station<460:station<11000||station>39500&&station<45100||station>52800&&station<72700||station>131000;
    const wall=side>0&&station>79400&&station<84000;
    const shoulder=g.danda&&station>g.gravel?.12:wall?3.4:town?3.2:1.25;
    const under=!town&&(side>0||g.danda);
    const n=Math.ceil(len*(g.danda?(y>2580?(mobile?2.8:6.6):mobile?3.5:10.8):mobile?1.75:3.6));
    for(let j=0;j<n;j++){
     const t=(j+.08+.84*r())/n,s=station+len*t;
     const wet=.43+.19*sin(.081*s+side)+.22*cos(.56*s+2*side)+.12*sin(1.33*s);
     if(r()>(park?.53:town?.41:1.02)*(.47+.92*wet))continue;
     const inner=r()<.55,off=g.danda&&station>g.gravel?(inner?.066+r()*1.45:1.34+6.5*r()):shoulder+(inner?r()*.91:.83+3.15*r());
     const cross=side*(.5*(g.widths[i]+t*(g.widths[i+1]-g.widths[i]))+off);
     const u=x+dx*t-dz*cross/len,v=z+dz*t+dx*cross/len;
     if(((!g.danda||off>1.15||station<=g.gravel)&&road(u,v)!=null)||built(u,v)||cleared(u,v))continue;
     const h=earth(u,v),rise=h-y-(Y-y)*t;
     if(h<.51||Math.abs(rise)>off*1.2+.34||wall&&rise<3.15)continue;
     const angle=r()*6.283,light=.73+.39*r(),dry=clamp(.9-wet+.32*r()+(g.danda&&y>2450?.37:0));
     let w=.37+.52*r(),height=(inner?.12:.18)+r()*(.19+.29*wet),kind=r()<.64?0:1;
      const hedge=g.id==='coast'&&side>0&&station>46667&&station<46956;
      if(hedge&&off>1.49&&rise>-.8&&r()<.78){
       kind=3;w=1.13+.66*r();height=1.18+.98*r();
      }else if(park||sea||town){
      height*=park?.43:sea?.64:.56;
     }else if(wet>.25){
      const b=r();
      if((!g.danda||y<1800)&&!inner&&under&&off>4.35&&b<.096&&surfaces){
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
     if(g.danda&&station>g.gravel&&kind!==5){
      // The local stand supplies branching shrubs here, including on
      // steep banks. Leave the common verge layer to small grass blades.
      if(s>=33311&&s<=37311&&kind===3)continue;
      height*=kind<2?1.45:1.23;w*=kind===3?1.54:1.31;
      if(y>1800&&(kind===2||kind===4)){kind=0;w*=.84;height*=.58;}
      if(s<33311||s>37311){if(kind===3){w*=.79;height*=.57}if(kind<2){height*=.70;w*=1.05}if(y>2490)height*=.82}
     }
     const red=light*(.72+.55*dry),green=light*(1.08-.16*dry),blue=light*(.92-.29*dry);
     if(g.danda&&(u-10047.77989)**2+(v-635.28816)**2<=4000000)continue;
     out.push({x:u,z:v,y:h,angle,w,height,kind,red,green,blue,d:0});
    }
   }
  }
  return out;
 }
 let recent=new Set(),used=new Set();
 function move(eye,q){
  used.clear();
  const radius=[37,60,88][q],d=radius+19,live=[];
  for(let i=floor((eye.x-d)/block);i<=floor((eye.x+d)/block);i++){
   for(let j=floor((eye.z-d)/block);j<=floor((eye.z+d)/block);j++){
    const chunk=chunks.get(key(i,j));if(!chunk)continue;
    used.add(chunk);
    chunk.plants??=sow(chunk);
    for(const p of chunk.plants){
     const dist=(eye.x-p.x)**2+(eye.z-p.z)**2;
     if(dist>radius*radius)continue;
     p.d=Math.sqrt(dist);live.push(p);
    }
   }
  }
  for(const c of recent)if(!used.has(c))c.plants=null;
  const previous=recent;recent=used;used=previous;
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
