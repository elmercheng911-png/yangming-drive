import {yushanExposure,activeYushan,yushanRange} from './yushan.js';
import {onCentral8,corridor8,swap8,face8,layer8,normal8} from './relief8.js';
import {loadLoop,isLoop} from './loopForest.js';
// MOI Taiwan DTM and OSM land cover. g.near only registers existing roads.
// Fixed world-space quadtree cells keep detailed roads and distant ridges
// on one datum when the player drives back across a tile boundary.
import * as T from '../vendor/three.module.min.js';
import {approach} from './tianxiang.js';
import {hLight,upperCover} from '../taroko/valley.js';
import {loadDEM} from './tiles.js';
import {materials,tree,grove,scrub,fern,bamboo,tussock,random,palette} from '../ride/forest-plants.js';
import {conifer} from '../ride/avenue.js';
import {ridgeLoad,ridgeForest,crownContact} from './ridgeFlora.js';

const {abs,hypot,min,max,floor,cos,sin,imul}=Math;
const clamp=t=>max(0,min(1,t)),smooth=t=>(t=clamp(t),t*t*(3-2*t));
const colour=[0x57683e,0x324b2b,0x727943,0x889154,0x787974,0x8d887e,0x28635a,0x144f61].map(n=>new T.Color(n));
const high=new T.Color(0x354937),cliff=new T.Color(0x736f63),heath=new T.Color(0x99835c);
const extent=10240;
const base=()=>new URL('./island/tiles/',document.baseURI);
function hash(a,b){
 let n=imul(a,0x9e3779b1)^imul(b,0x85ebca6b);
 n=imul(n^(n>>>16),0x7feb352d);return (n^(n>>>15))>>>0;
}
function material(U,g){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,side:T.DoubleSide});
 const liwuActive8=m.userData.liwuActive8={value:0},southField=m.userData.southField={value:g.liwuSky};
 const loopActive=m.userData.loopActive={value:0};
 const ridgeEnabled=m.userData.ridgeEnabled={value:0};
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U,{liwuActive8,southField,loopActive,liwuSky:{value:g.liwuSky},ridgeEnabled});
  s.vertexShader='attribute float flooded;attribute float crownShade,coverCentral;varying float canopyAO,shadeCentral;varying vec3 islandW;varying float shore;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   islandW=(modelMatrix*vec4(position,1.)).xyz;
   shore=flooded;
   canopyAO=crownShade;shadeCentral=coverCentral;
  `);
  s.fragmentShader=hLight+'varying vec3 islandW;varying float shore;varying float canopyAO,shadeCentral;uniform float liwuActive8,ridgeEnabled,loopActive;uniform sampler2D grit,billow,rockMap,southField;uniform float clockT,wet,snow;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 fieldUV=islandW.xz;
    vec2 faceUV=fieldUV*vec2(.83,.51)+islandW.y*vec2(.45,1.15);
    vec2 grainUV=mat2(.738,-.674,.674,.738)*faceUV;
    vec3 gravel=.57*texture2D(grit,faceUV*.34).rgb+.43*texture2D(grit,grainUV*.119).gbr;
    vec3 soil=texture2D(billow,fieldUV*.00525).rgb;
    vec3 crowns=texture2D(billow,fieldUV*.052+.095*soil.rb).rgb;
    vec3 stand=texture2D(billow,grainUV*.027+soil.rb*.053).bgr;
    vec3 gust=texture2D(grit,grainUV*.071+stand.gb*.075).rgb;
    float depthToEye=length(cameraPosition-islandW);
    float distant=smoothstep(110.,640.,depthToEye);
    float lake=smoothstep(.44,.62,shore);
    float escarpment=smoothstep(.56,1.23,length(vec2(dFdx(islandW.y)/max(.0001,length(dFdx(islandW.xz))),dFdy(islandW.y)/max(.0001,length(dFdy(islandW.xz))))));
    float reachCentral8=smoothstep(-42900.,-41350.,islandW.x)*(1.-smoothstep(-22760.,-21100.,islandW.x))
      *smoothstep(93300.,95800.,islandW.z)*(1.-smoothstep(102600.,105500.,islandW.z));
    float southern=smoothstep(139200.,143450.,islandW.z)*(1.-smoothstep(179600.,183100.,islandW.z))
      *smoothstep(-99200.,-93400.,islandW.x)*(1.-smoothstep(-81200.,-75300.,islandW.x));
    reachCentral8=max(reachCentral8,southern);
    ${face8}
    vec3 block=texture2D(rockMap,faceUV*.159).rgb;
    float rocky=escarpment*(1.-lake);
    vec3 baseTint=diffuseColor.rgb*(.56+.51*soil.r+.54*crowns.g);
    baseTint*=mix(.62+.7*gravel.g,.8+.35*crowns.r,distant);
    float forest=smoothstep(-.005,.035,baseTint.g-baseTint.r);
    float tangle=clamp(.54+crowns.r*1.32+stand.r*.72+gust.b*.23-.72,0.51,1.42);
    baseTint*=mix(1.,tangle,distant*forest);
    baseTint=mix(baseTint,mix(baseTint,block,.63),rocky);
    ${upperCover}
    ${layer8}
    // Tree shadowing and the cover response are limited to the station strip.
    if(loopActive>.5){
      float occl=canopyAO*(1.-lake);
      vec2 rockFace=vec2(islandW.x*.393+islandW.z*.721,islandW.y*.91+islandW.x*.083-islandW.z*.033);
      vec3 stone=texture2D(rockMap,rockFace*.135+.063*soil.rb).rgb;
      float ribs=smoothstep(.27,.33,abs(fract(rockFace.y*.41+.215*stone.r+.47*stand.r)-.51));
      float facet=smoothstep(.24,.70,rocky)*mix(1.,.15,occl);
      vec3 mineral=mix(baseTint,stone*vec3(.81,.84,.80),.60)*(.78+.30*ribs+.22*gravel.r);
      baseTint=mix(baseTint,mineral,facet);
      vec3 foliage=mix(vec3(.032,.062,.025),vec3(.11,.153,.062),clamp(soil.g*1.48-.20,0.,1.));
      foliage*=.55+.51*crowns.g+.38*gust.b;
      baseTint=mix(baseTint,mix(foliage,baseTint,.36),occl*.89);
      baseTint*=1.-.29*occl*(1.-distant);
    }
    float woodlot=ridgeEnabled*canopyAO*(1.-lake)*(1.-.76*rocky);
    vec3 litter=baseTint*vec3(.74,.80,.76);
    vec3 standTint=vec3(.031,.064,.037)*(.57+.62*crowns.r+.36*stand.b);
    baseTint=mix(baseTint,mix(litter,standTint,.83*smoothstep(510.,970.,depthToEye)),woodlot);
    baseTint*=1.-.18*wet;
    baseTint=mix(baseTint,vec3(.71,.76,.8),snow*(.92-.81*rocky)*(.72+.27*soil.b));
    vec2 swell=fieldUV*vec2(.026,.037);
    vec2 chop=texture2D(billow,swell-vec2(.014,-.01)*clockT).rg
       +texture2D(grit,swell.yx*2.63+vec2(.017,.033)*clockT).gb-1.;
    vec3 waterTint=diffuseColor.rgb*(.76+.29*soil.r+.28*chop.y);
    float glance=1.-abs(normalize(cameraPosition-islandW).y);
    waterTint+=vec3(.114,.177,.214)*pow(glance,4.);
    diffuseColor.rgb=mix(baseTint,waterTint,lake);
   `)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(mix(.94,.66,wet),.155+.058*gravel.r,lake);
   `)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 perturb=mix((gravel.rb-.5)*.24*(1.-distant),chop*.285,lake);
    normal=normalize(normal+mat3(viewMatrix)*vec3(perturb.x,0.,perturb.y));
    ${normal8}
   `);
 };
 m.customProgramCacheKey=()=>'island-terrain-yushan-1';
 return m;
}
// Numeric classes come directly from closed OSM polygons. Unknown cells
// remain unclassified. Do not infer rivers or the sea from elevation alone.
async function masks(){
 const dir=new URL('cover/',base());
 const meta=await fetch(new URL('index.json',dir)).then(r=>{if(!r.ok)throw Error('land cover '+r.status);return r.json()});
 const loaded=new Map(),pending=new Map();
 async function get(k){
  if(meta.tiles[k]!==-1)return;
  if(loaded.has(k)){
   const a=loaded.get(k);loaded.delete(k);loaded.set(k,a);return;
  }
  if(pending.has(k))return pending.get(k);
  const promise=(async()=>{
   const r=await fetch(new URL(k+'.png',dir));
   if(!r.ok)throw Error('land cover '+k);
   const bmp=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none'});
   const w=meta.width;
   if(bmp.width!==w||bmp.height!==w)throw Error('land cover dimensions '+k);
   const canvas=document.createElement('canvas');canvas.width=canvas.height=w;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(bmp,0,0);bmp.close();
   const px=ctx.getImageData(0,0,w,w).data,v=new Uint8Array(w*w);
   for(let i=0;i<v.length;i++)v[i]=(px[i*4]+16)>>5;
   loaded.set(k,v);
   while(loaded.size>48)loaded.delete(loaded.keys().next().value);
  })();
  pending.set(k,promise);
  try{await promise}finally{pending.delete(k)}
 }
 async function prefetch(x,z,r){
  const work=[];
  for(let j=floor((z-r)/extent);j<=floor((z+r)/extent);j++)
   for(let i=floor((x-r)/extent);i<=floor((x+r)/extent);i++)work.push(get(i+'_'+j));
  await Promise.all(work);
 }
 function sample(x,z){
  const i=floor(x/extent),j=floor(z/extent),k=i+'_'+j;
  const fixed=meta.tiles[k];
  if(fixed!==-1)return fixed??0;
  const arr=loaded.get(k);
  return arr?arr[floor((z-j*extent)/meta.step)*meta.width+floor((x-i*extent)/meta.step)]:0;
 }
 return {prefetch,sample};
}
// A sparse occupancy pass avoids testing every distant vertex against
// long roads. All final cuts still use the exact segment projection.
function shoulderIndex(g){
 const cells=new Set(),code=(i,j)=>i*65536+j;
 for(const road of g.roads||[]){
  const points=road.points;
  if(!points)continue;
  for(let i=0;i<points.length;i++){
   const p=points[i],q=points[i+1]||p;
   const n=max(1,Math.ceil(hypot(q[0]-p[0],q[2]-p[2])/37));
   for(let m=0;m<n;m++){
    const a=floor((p[0]+(q[0]-p[0])*m/n)/80),b=floor((p[2]+(q[2]-p[2])*m/n)/80);
    if(cells.has(code(a,b)+.5))continue;
    cells.add(code(a,b)+.5);
    for(let x=a-1;x<=a+1;x++)for(let z=b-1;z<=b+1;z++)cells.add(code(x,z));
   }
  }
 }
 return (x,z)=>!cells.size||cells.has(code(floor(x/80),floor(z/80)));
}
function landscape(g,dem,cover){
 const near=shoulderIndex(g),central=corridor8(g);
 const raw=(x,z)=>dem.height(x,z,0);
 function point(x,z,spacing=2.5){
  const surface=cover.sample(x,z);
  const source=surface===7?0:raw(x,z);
  let y=source,edge=Infinity;
  const r=near(x,z)?g.near(x,z,50):null;
  if(r&&Number.isFinite(r.y)){
   edge=r.d-r.w*.5;
   // Full width plus a triangle diagonal. Where a bridge is higher
   // than the ground, leave the valley floor untouched below the deck.
   const pad=min(17,1.46*spacing+.8);
   const blend=smooth((edge-pad)/max(8,24-pad));
   const bed=r.y-.47-min(1.24,spacing*.054);
   const cut=r.bridge?min(source,bed):bed;
   y=cut+(source-cut)*blend;
   if(r.tunnel&&edge<24)y=central.cover(r,source,y);
  }
  if(abs(x+22753)<250&&abs(z-100680)<265){
   let best=1e6,bed;
   for(let j=1;j<approach.length;j++){
    const p=approach[j-1],b=approach[j],dx=b[0]-p[0],dz=b[1]-p[1];
    const k=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz)),d=(x-p[0]-k*dx)**2+(z-p[1]-k*dz)**2;
    if(d<best){best=d;bed=p[2]+(b[2]-p[2])*k}
   }
   const b=Math.sqrt(best)-6.95-Math.min(16,spacing*1.5);
   if(b<11)y=Math.min(y,(bed-.46-.07*spacing)+(y-bed+.46+.07*spacing)*smooth(b/11));
  }
  if(g.riverbed)y=g.riverbed(x,z,y,spacing,r,edge);
  if(g.apronY)y=g.apronY(x,z,y);
  if(spacing===2.5&&r&&edge<4.2&&(onCentral8(r.road.id)&&edge<3.8||yushanRange(r.road,r.i)||x> -85925&&x< -85860&&z>144208&&z<144310))y=central.floor8(x,z,y);
  return {y,edge,source,surface};
 }
 function ground(x,z){return point(x,z).y}
 // In the double switchback, the upper tube and the valley tunnel share
 // a 2D footprint at two different grades. Never let a terrain skirt
 // bridge the 78 m vertical gap through the lower arch.
 const under=g.lookup?.get('is-cross8_4591_7879')?.points.slice(7685,7737);
 function cuts(X,Z,size,xyz,ii){
  ii=central.cutRoof(X,Z,size,xyz,ii);
  if(!under||X+size< -24038||X> -23566||Z>97730||Z+size<97370)return ii;
  const live=[];
  for(let i=0;i<ii.length;i+=3){
   const a=3*ii[i],b=3*ii[i+1],c=3*ii[i+2];
   const high=max(xyz[a+1],xyz[b+1],xyz[c+1]),low=min(xyz[a+1],xyz[b+1],xyz[c+1]);
   let inside=false;
   if(high>695&&low<745&&high-low>2.1){
    const x=X+(xyz[a]+xyz[b]+xyz[c])/3,z=Z+(xyz[a+2]+xyz[b+2]+xyz[c+2])/3;
    for(let j=1;j<under.length;j++){
     const p=under[j-1],q=under[j],dx=q[0]-p[0],dz=q[2]-p[2],t=clamp(((x-p[0])*dx+(z-p[2])*dz)/(dx*dx+dz*dz));
     const y=p[1]+(q[1]-p[1])*t;
     if(low>y+8.5||high<y-.12)continue;
     if((x-p[0]-t*dx)**2+(z-p[2]-t*dz)**2<(5.4+Math.min(8,size/32))**2){inside=true;break}
    }
   }
   if(!inside)live.push(ii[i],ii[i+1],ii[i+2])
  }
  return live
 }
 return {point,ground,raw,cover,cuts,central};
}
function patch(cell,site,material){
 const {x,z,size}=cell;
 const n=32,step=size/n,P=n+1;
 const count=P*P+4*P;
 const xyz=new Float32Array(count*3),rgb=new Float32Array(count*3),water=new Float32Array(count);
 const elev=new Float32Array(P*P),classId=new Uint8Array(P*P),indices=[];
 const ao=new Float32Array(count);
 const canopy8=new Uint8Array(count);
 const use8=(x+size> -42900&&x< -21100&&z+size>93300&&z<105500)||(x+size> -99200&&x< -75200&&z+size>139200&&z<183200&&site.central.activeSouth(x+size*.5,z+size*.5));
 for(let j=0;j<P;j++)for(let i=0;i<P;i++){
  const id=i+P*j;
  const pt=site.point(x+i*step,z+j*step,step);
  xyz[3*id]=i*step;xyz[3*id+1]=pt.y;xyz[3*id+2]=j*step;
  elev[id]=pt.source;
  classId[id]=pt.surface;
  if(site.ridge&&step<=40)ao[id]=crownContact(site.ridge,x+i*step,z+j*step,pt.surface)*smooth((pt.edge-1)/4.5);
  if(site.loop&&step<=40&&pt.surface<5){
   const h=site.loop.sample(x+i*step,z+j*step);
   if(h>=0)ao[id]=smooth((h-1.8)/11)*smooth((pt.edge-1)/5);
  }
  if(use8&&step<=40)canopy8[id]=Math.round(255*site.central.crown(x+i*step,z+j*step,pt));
  water[id]=(pt.surface===6||pt.surface===7)&&pt.edge>1?1:0;
  if(i&&j)indices.push(id-P-1,id-1,id,id-P-1,id,id-P);
 }
 const tint=new T.Color();
 for(let j=0;j<P;j++)for(let i=0;i<P;i++){
  const id=i+j*P,h=elev[id],type=classId[id];
  const dx=(elev[id+(i<n?1:0)]-elev[id-(i>0?1:0)])/((i===0||i===n?1:2)*step);
  const dz=(elev[id+(j<n?P:0)]-elev[id-(j>0?P:0)])/((j===0||j===n?1:2)*step);
  const slope=hypot(dx,dz);
  tint.copy(colour[type]||colour[0]);
  if(type<6){
   if(type<3){
    tint.lerp(high,smooth((h-700)/1450)*.68);
    tint.lerp(heath,smooth((h-2920)/580));
   }
   tint.lerp(cliff,smooth((slope-.59)/.76));
   const ax=x+i*step,az=z+j*step;
   const noise=hash(floor(ax/30),floor(az/30))/4294967296;
   const shade=.87+.175*noise+.07*sin(ax*.0094+az*.0068);
   tint.multiplyScalar(shade);
  }
  tint.toArray(rgb,id*3);
 }
 // Vertical returns hide the rare mismatch of a coarse and fine rim.
 // Duplicate the upper normals by extending outwards after normal generation.
 let cursor=P*P;
 const skirt=max(2,step*1.84);
 for(let d=0;d<4;d++){
  for(let i=0;i<P;i++){
   const id=[i,n*P+i,i*P,i*P+n][d],v=cursor++;
   for(let c=0;c<3;c++){xyz[3*v+c]=xyz[3*id+c];rgb[3*v+c]=rgb[3*id+c]}
   xyz[3*v+1]-=skirt;water[v]=water[id];ao[v]=ao[id];canopy8[v]=canopy8[id];
   if(i){
    const a=id-(d<2?1:P);
    if(d===0||d===3)indices.push(a,id,v,a,v,v-1);
    else indices.push(a,v,id,a,v-1,v);
   }
  }
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.BufferAttribute(xyz,3));geom.setIndex(site.cuts(x,z,size,xyz,indices));
 geom.setAttribute('color',new T.BufferAttribute(rgb,3));
 geom.setAttribute('crownShade',new T.BufferAttribute(ao,1));
 geom.setAttribute('coverCentral',new T.BufferAttribute(canopy8,1,true));
 geom.setAttribute('flooded',new T.BufferAttribute(water,1));geom.computeVertexNormals();
 // Do not let the downward returns create visible dark seams at tile boundaries.
 const normal=geom.attributes.normal;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  if(i>0&&j>0&&i<n&&j<n)continue;
  const u=i+P*j;
  if(use8&&step<=20){
   // Central derivatives at shared terrain rims. Sample the same spacing
   // across both cells and exclude the artificial skirt from the result.
   const X=x+i*step,Z=z+j*step;
   const loX=i?xyz[3*(u-1)+1]:site.point(X-step,Z,step).y;
   const hiX=i<n?xyz[3*(u+1)+1]:site.point(X+step,Z,step).y;
   const loZ=j?xyz[3*(u-P)+1]:site.point(X,Z-step,step).y;
   const hiZ=j<n?xyz[3*(u+P)+1]:site.point(X,Z+step,step).y;
   const nx=loX-hiX,nz=loZ-hiZ,s=2*step,H=hypot(nx,nz,s);
   normal.setXYZ(u,nx/H,s/H,nz/H);
   continue
  }
  const dx=xyz[3*(u+(i<n?1:0))+1]-xyz[3*(u-(i?1:0))+1];
  const dz=xyz[3*(u+(j<n?P:0))+1]-xyz[3*(u-(j?P:0))+1];
  const a=-dx/((i===0||i===n?1:2)*step),b=-dz/((j===0||j===n?1:2)*step),l=hypot(a,1,b);
  normal.setXYZ(u,a/l,1/l,b/l);
 }
 geom.computeBoundingSphere();
 const mesh=new T.Mesh(geom,material);
 mesh.position.set(x,0,z);mesh.name='臺灣 20m DTM · '+cell.id;
 mesh.receiveShadow=true;mesh.castShadow=size<=320;
 return mesh;
}

// Use the local project's original branches, foliage atlases, bark shaders and
// wind uniforms. Sizes and densities are inferred from height, cover and grade.
function vegetation(group,site,U,g){
 const mat=materials();
 const batches=[];
 function make(name,shapes,count,shadow=true,shrub=false){
  const objs=[];
  for(let i=0;i<min(shapes.length,2);i++){
   if(!shapes[i])continue;
   const o=new T.InstancedMesh(shapes[i],i?mat.wood:shrub?mat.shrub:mat.leaf,count);
   o.name='臺灣・'+name+(i?' 樹幹':'');
   o.count=0;o.visible=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
   o.castShadow=shadow;o.receiveShadow=true;
   if(!i&&mat.depth)o.customDepthMaterial=mat.depth;
   if(i&&mat.solidDepth)o.customDepthMaterial=mat.solidDepth;
   o.boundingSphere=new T.Sphere();group.add(o);objs.push(o);
  }
  let n=0;
  const b={
   put(v){
    if(n>=count)return;
    const a=sin(v.angle)*v.w,c=cos(v.angle)*v.w;
    for(let i=0;i<objs.length;i++){
     const obj=objs[i],m=obj.instanceMatrix.array,k=16*n;
     m[k]=c;m[k+2]=-a;m[k+5]=v.h;m[k+8]=a;m[k+10]=c;
     m[k+12]=v.x;m[k+13]=v.y;m[k+14]=v.z;m[k+15]=1;
     if(i===0)obj.setColorAt(n,v.tint);
    }
    n++;
   },
   commit(x,y,z,r,q){
    for(const o of objs){
     o.visible=!!n;o.count=n;o.castShadow=shadow&&q>0;
     if(!n)continue;
     o.boundingSphere.center.set(x,y,z);o.boundingSphere.radius=r*3.1+125;
     o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,16*n);o.instanceMatrix.needsUpdate=true;
     if(o.instanceColor){o.instanceColor.clearUpdateRanges();o.instanceColor.addUpdateRange(0,3*n);o.instanceColor.needsUpdate=true}
    }
    n=0;
   }
  };
  batches.push(b);
  return b;
 }
 const broad=[make('闊葉樹',tree(703,false),86),make('闊葉樹',tree(711,false),86)];
 const highPine=make('針葉樹',conifer(true),88),reed=make('竹叢',bamboo(182),36);
 const reedbed=make('芒草',tussock(805,true),668,false,true),grass=make('草叢',tussock(312,false),1140,false,true);
 const bush=make('灌木',scrub(396),179,true,true),under=make('蕨類',fern(418),267,true,true);
 const mid=[make('林地',grove(338,true),930,false),make('林地',grove(389,true),930,false)];
 const far=[make('樹冠',grove(369,false),5200,false),make('樹冠',grove(438,false),5200,false)];
 const cells=new Map();
 const pitch=80;
 const thicket=[make('林緣闊葉',tree(613,true),48),make('坡側闊葉',tree(716,true),48)];
 const young=make('次生灌木',scrub(802),190,true,true);
 let mapped=false;
 function stand(a,b){
  const guess=site.loop,items=[];
  for(let j=0;j<14;j++)for(let i=0;i<14;i++){
   const r=random(hash(a*14+i,b*14+j)||17);
   const x=pitch*(a+(i+.12+.76*r())/14),z=pitch*(b+(j+.12+.76*r())/14);
   const ht=guess.sample(x,z),kind=site.cover.sample(x,z);
   if(ht<2||kind>=4||kind===3&&ht<5)continue;
   const hx=guess.sample(x+4,z),hz=guess.sample(x,z+4);
   const thick=(ht+max(0,hx)+max(0,hz))/3;
   if(r()>min(.97,.26+thick*.071)*(kind===3?.31:1))continue;
   const slope=hypot(site.raw(x+7,z)-site.raw(x-7,z),site.raw(x,z+7)-site.raw(x,z-7))/14;
   if(slope>1.67)continue;
   const pt=site.point(x,z);
   if(pt.edge<2.95||pt.y<1.05||pt.surface>=5)continue;
   const shrub=ht<4,scale=min(2.18,(ht*.77+thick*.23)*(.91+.17*r())/9.05);
   const tint=new T.Color(...palette(r,x,z,false));
   tint.multiplyScalar(.77+.18*r()+.17*(1-clamp(thick/15)));
   const w=min((pt.edge-1)/6.2,.46+.72*scale,.58+thick*.063)*(.77+.23*r());
   if(w<.22)continue;
   items.push({x,z,y:pt.y-.22,w,h:scale,angle:r()*6.283185,tint,index:r()>.5?1:0,local:true,shrub,lush:r()<.42});
  }
  return items;
 }
 function plants(a,b){
  const list=[],r=random(hash(a,b)||13);
  function add(x,z){
   const c=site.cover.sample(x,z);
   // No planted objects on water, urban, agricultural, bare rock or quarry polygons.
   if(c>=3)return;
   const y=site.raw(x,z);
   if(y<1.3||y>3420)return;
   const dx=(site.raw(x+9,z)-site.raw(x-9,z))/18;
   const dz=(site.raw(x,z+9)-site.raw(x,z-9))/18;
   const slope=hypot(dx,dz);if(slope>1.27)return;
   const canopy=c===1?.94:c===2?.114:y>180?.71:slope>.24?.51:y>40?.19:.085;
   if(r()>canopy*(1-.7*smooth((slope-.81)/.48)))return;
   const pt=site.point(x,z);
   const clearance=pt.edge;
   if(clearance<5.86)return;
   const alpine=smooth((y-1380)/1360),highland=smooth((y-2690)/660);
   const pine=r()<alpine*.84,wetBamboo=!pine&&y<1620&&y>178&&slope<.72&&r()<.075;
   const size=(.73+r()*.61)*(1-.37*highland);
   const w=min(size,(clearance-.72)/8.7);
   const h=size*(.93+.39*r());
   const color=palette(r,x,z,false),tint=new T.Color(...color);
   if(pine)tint.multiplyScalar(.84);
   const index=r()>.5?1:0;
   list.push({x,z,y:pt.y-.29,w,h,angle:r()*6.283185,tint,pine,wetBamboo,index});
  }
  for(let j=0;j<10;j++)for(let i=0;i<10;i++)add(a*pitch+(i+r())*8,b*pitch+(j+r())*8);
  return list;
 }
 function plantsLow(a,b){
  const r=random(hash(b+7002,a-836)||51),list=[];
  for(let j=0;j<26;j++)for(let i=0;i<26;i++){
   const x=pitch*(a+(i+r())/26),z=pitch*(b+(j+r())/26);
   const pt=site.point(x,z);
   const ch=mapped?site.loop.sample(x,z):-1;
   if(ch>=0){
    if(ch<1&&pt.surface!==1&&pt.surface!==2&&r()<.83)continue;
    if(ch>8&&r()<.21)continue
   }
   if(pt.edge<1.83||pt.edge>23||pt.surface>=3||pt.y<1.38||pt.y>3450)continue;
   const size=.51+.57*r();
   list.push({x,z,y:pt.y-.064,w:size,h:size*(.78+.56*r()),angle:r()*6.283185,
    tint:new T.Color(...palette(r,x,z,true)),index:r()>.5?1:0,low:true});
   if(pt.edge<11||pt.surface===2){
    // Small patches, never a continuous repeated strip along the road.
    const r0=.48+.72*r(),phase=r()*6.28;
    for(let l=0;l<7;l++){
     const d=r()*1.69,alpha=phase+l*2.4;
     const px=x+d*cos(alpha),pz=z+d*sin(alpha),pp=site.point(px,pz);
     if(pp.edge<1.36||pp.surface>=3)continue;
     const reed=pp.y<2180&&r()>(ch>5?.95:.73);
     list.push({x:px,z:pz,y:pp.y-.015,w:r0*(.62+.5*r()),h:r0*(.43+.59*r()),
      angle:r()*6.28,tint:new T.Color(...palette(r,x,z,true)),index:r()>.5?1:0,low:true,clump:reed?2:1});
    }
   }
  }
  return list;
 }
 let pastX=1e9,pastZ=1e9,pastQ=-1,lastTownRevision=-1;
 return function fill(x,y,z,e,q,force=false){
  mat.time.value=e.time??0;mat.snow.value=clamp(e.snow??0);
  mat.strength.value=clamp(.29+hypot(e.windX||0,e.windZ||0)*.055);
  mat.wet.value=clamp(e.wet??0);mat.viewer.value.set(x,z);
  mat.leaf.color.setScalar(1-.24*mat.wet.value);mat.wood.color.setScalar(.97-.17*mat.wet.value);
  if(!force&&lastTownRevision===g.townRevision&&pastQ===q&&hypot(x-pastX,z-pastZ)<10)return;
  pastX=x;pastZ=z;pastQ=q;lastTownRevision=g.townRevision;
  const onStrip=!!(site.loop&&isLoop(g.current?.id));
  if(mapped!==onStrip){cells.clear();mapped=onStrip}
  const reach=(mapped?[289,452,665]:[250,398,568])[q],close=[34,51,69][q],grid=[];
  let count=0;
  mat.reach.value=reach;
  for(let b=floor((z-reach)/pitch);b<=floor((z+reach)/pitch);b++)
   for(let a=floor((x-reach)/pitch);a<=floor((x+reach)/pitch);a++){
    const d=hypot((a+.5)*pitch-x,(b+.5)*pitch-z);
    if(d<reach+58)grid.push({a,b,d,id:a*65536+b});
   }
  grid.sort((a,b)=>a.d-b.d);
  const alive=new Set();
  for(const {a,b,d,id} of grid){
   let block=cells.get(id);
   if(!block){block={trees:mapped&&site.loop.sample(a*80+40,b*80+40)>=0?stand(a,b):plants(a,b)};cells.set(id,block)}
   alive.add(id);
   const emit=v=>{
    if(g.townsBlocked?.(v.x,v.z)||g.tatakaClear?.(v.x,v.z))return;
    const dist2=(v.x-x)**2+(v.z-z)**2;
    if(v.local){
     count++;
     if(dist2<close*close&&v.shrub){
      young.put({...v,h:v.h*4,w:v.w*1.6});return
     }
     if(dist2<close*close&&v.lush){thicket[v.index].put(v);return}
    }
    if(v.low){
     if(dist2>close*close)return;
     (v.clump===2?reedbed:v.clump?grass:v.index?under:bush).put(v);
    }else if(dist2<close*close)(v.pine?highPine:v.wetBamboo?reed:broad[v.index]).put(v);
    else if(dist2<(close*3.23)**2)mid[v.index].put(v);
    else if(dist2<reach*reach){
     const f=smooth((reach-Math.sqrt(dist2))/(reach*.36));
     const h=v.h,w=v.w;v.h=h*f;v.w=w*f;
     if(f>.075)far[v.index].put(v);
     v.h=h;v.w=w;
    }
   };
   for(const v of block.trees)emit(v);
   if(d<close+58){
    if(!block.low)block.low=plantsLow(a,b);
    for(const v of block.low)emit(v);
   }
  }
  if(mapped)site.loop.stats.candidates=count;
  for(const id of cells.keys())if(!alive.has(id))cells.delete(id);
  for(const b of batches)b.commit(x,y,z,reach,q);
 };
}

function selection(x,z,q,central){
 const limit=[3200,6300,10400][q];
 const span=2560,cells=[];
 function split(ax,az,size){
  const dx=max(0,ax-x,x-(ax+size)),dz=max(0,az-z,z-(az+size)),d=hypot(dx,dz);
  if(d>limit)return;
  // Stabilise the 2.5 m road-adjacent triangle mesh used for root attachment.
  // Beyond the drivable ribbon retain more 20 m DTM samples in the skyline.
  const ribbon=central&&d<[325,640,1010][q]&&central.near(ax,az,size);
  const land=central&&q===2&&((size>640&&d<2100)||(size>1280&&d<4450));
  if(size>80&&(ribbon||land||d<size*(q===2?.96:q===1?.76:.55))){
   const h=size*.5;
   split(ax,az,h);split(ax+h,az,h);split(ax,az+h,h);split(ax+h,az+h,h);
  }else cells.push({x:ax,z:az,size,d,id:ax+'_'+az+'_'+size});
 }
 for(let j=floor((z-limit)/span);j<=floor((z+limit)/span);j++)
  for(let i=floor((x-limit)/span);i<=floor((x+limit)/span);i++)split(i*span,j*span,span);
 return cells.sort((a,b)=>a.d-b.d);
}
export function makeTerrain(group,g,U){
 const holder=new T.Group();holder.name='臺灣本島地形 · TWD97';group.add(holder);
 const groundMat=material(U,g),live=new Map();
 const stats={chunks:0,pending:0,loaded:false,ready:false,lastError:''};
 const source=Promise.all([loadDEM(base()),masks()]);
 let skyPending=null;
 function southLight(x,z){
  if(!activeYushan(g,x,z))return;
  return skyPending??=yushanExposure().then(t=>{groundMat.userData.southField.value=t});
 }
 let strip8=false,required8=[],jump8=false;
 let site,woods,serial=0,retry=0,target='',box='',todo=[],needed=new Set(),wanted='',lastX=0,lastZ=0;
 function remove(cell){
  holder.remove(cell.mesh);cell.mesh.geometry.dispose();live.delete(cell.id);
 }
 function request(x,z,q){
  const active=site.central.active(x,z);
  const cx=floor(x/64),cz=floor(z/64),key=cx+':'+cz+':'+q+':'+Number(active);
  if(key===target)return;
  // On station jumps the previous skyline may now be in front of the
  // rider at a completely different elevation. Never draw the old coarse
  // cover over the destination while the new near-road cells are filling.
  jump8=active&&(!strip8||hypot(x-lastX,z-lastZ)>130);
  if(active&&!skyPending)southLight(x,z);
  target=key;lastX=x;lastZ=z;
  strip8=active;
  groundMat.userData.liwuActive8.value=strip8?1:0;
  const list=selection(x,z,q,strip8?site.central:null);
  required8=strip8?list:[];
  needed=new Set(list.map(v=>v.id));
  todo=list.filter(v=>!live.has(v.id));
  for(const cell of live.values()){
   if(needed.has(cell.id)){cell.mesh.visible=true;continue}
   // A resident coarse tile must not cover the fine drivable surface.
   if((!strip8||jump8)&&hypot(cell.x+cell.size/2-x,cell.z+cell.size/2-z)<cell.size*.74+360||
      hypot(cell.x-x,cell.z-z)>15500)remove(cell);
  }
  stats.pending=todo.length;stats.chunks=live.size;
 }
 function build(ms,allNear){
  const count=todo.length;
  const end=performance.now()+ms;
  while(todo.length){
   const v=todo[0];
   if(!jump8&&performance.now()>end&&(!allNear||v.d>240))break;
   todo.shift();
   if(live.has(v.id))continue;
   v.mesh=patch(v,site,groundMat);
   live.set(v.id,v);holder.add(v.mesh);
  }
  jump8=false;
  if(strip8&&(count||!todo.length&&live.size!==needed.size))swap8(live,required8,needed,remove);
  else if(todo.length===0)for(const v of live.values())if(!needed.has(v.id))remove(v);
  stats.pending=todo.length;stats.chunks=live.size;
 }
 const loadedKey=(x,z,q)=>floor(x/2560)+'_'+floor(z/2560)+'_'+q;
 async function prime(x,z,q=2,background=false){
  const token=++serial,key=loadedKey(x,z,q);
  wanted=key;
  const along=isLoop(g.near(x,z,120,g.deck)?.road.id||g.current?.id||'');
  const [[dem,cover],ridge,canopy]=await Promise.all([source,ridgeLoad(x,z),along?loadLoop(g,x,z):null]);
  const range=[9200,12100,16000][q];
  await Promise.all([dem.prefetch(x,z,range),cover.prefetch(x,z,range),southLight(x,z)]);
  if(token!==serial)return;
  if(!site){
   site=landscape(g,dem,cover);
   g.ground=site.ground;
   const nativeGroup=new T.Group();holder.add(nativeGroup);
   const liwu=new T.Group();holder.add(liwu);
   const legacyWoods=vegetation(nativeGroup,site,U,g),special=g.liwuforest?.(liwu,g,site.ground,U,null,site);
   const western=ridgeForest(holder,g,site);
   woods=(x,y,z,e,q)=>{
    const enabled=western({x,y,z},e,q);
    groundMat.userData.ridgeEnabled.value=enabled?1:0;
    liwu.visible=!enabled;
    nativeGroup.visible=!enabled&&!special?.({x,y,z},e,q);
    if(nativeGroup.visible)legacyWoods(x,y,z,e,q)
   };
  }
  if(ridge)site.ridge=ridge;
  site.loop=canopy;
  groundMat.userData.loopActive.value=+along;
  box=key;stats.loaded=true;stats.lastError='';
  request(x,z,q);build(9,true);stats.ready=true;
  // When riding up the gorge there is a second local coordinate system beyond
  // Tianxiang. Fill the horizon in spare slices before that scene is shown.
  if(background){
   while(todo.length&&token===serial){
    await new Promise(resolve=>setTimeout(resolve,9));
    if(token===serial)build(4,false)
   }
  }
 }
 function update(dt,cam,e,q=2){
  const {x,y,z}=cam.position;
  q=clamp((q??2)/2)*2|0;
  const key=loadedKey(x,z,q);
  if(key!==wanted&&performance.now()>retry){
   prime(x,z,q).catch(err=>{wanted='';retry=performance.now()+3500;stats.lastError=String(err);console.error('地形資料',err)});
  }
  if(!site||key!==box&&hypot(x-lastX,z-lastZ)>1600)return;
  request(x,z,q);build(3.4,true);woods(x,y,z,e,q);
 }
 prime.readyAt=(x,z,q)=>!!site&&box===loadedKey(x,z,q)&&hypot(x-lastX,z-lastZ)<300;
 update.prime=prime;update.stats=stats;update.group=holder;
 return update;
}
