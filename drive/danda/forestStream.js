import {guild,foliageSheets} from './dandaBiomes.js';
// Per-site forest for the Danda branch. The root, seed, canopy top and bearing
// are immutable. Swapping mesh topology never removes the site from the horizon.
import * as T from '../vendor/three.module.min.js';
import {Shape,tree,grove,helmetForest} from '../ride/forest-plants.js';
import {conifer} from '../ride/avenue.js';
const {sin,cos,imul,floor,max,min,sqrt}=Math;
const V=T.Vector3;
const pineNames=['松型針葉','塔型針葉'];
const forms=['闊葉甲','闊葉乙','闊葉丙',...pineNames,'林冠甲','林冠乙','楠櫧狹冠','楠櫧展冠','檜木型','二葉松型','雲杉型','鐵杉型'];
const tags=['近林','中林','遠林','山林'];
// Keep the same branch tips and card UVs, dropping the internal subdivisions
// for the remote copy. No billboard rotation when the rider looks around.
function reduceCrowns(g,step){
 const quads=new T.BufferGeometry(),indices=[];
 const size=helmetForest?9:4,k=helmetForest?2:1;
 for(let n=0;n+size<=g.attributes.position.count;n+=size*step)
  indices.push(n,n+k,n+size-1-k,n+size-1-k,n+k,n+size-1);
 for(const [name,a] of Object.entries(g.attributes))quads.setAttribute(name,a.clone());
 quads.setIndex(indices);quads.computeBoundingSphere();return quads;
}
// Far and intermediate conifers retain the leader and the changing branch
// length of the detailed pine and fir rather than substituting a broadleaf.
function tiers(pine,remote){
 const crown=new Shape(),wood=new Shape(),H=pine?10.5:6.4,low=pine?2.5:.46;
 const stem=y=>new V(.085*sin(y*.86),y,.052*cos(y*.53));
 const n=remote?5:pine?9:12;
 for(let i=0;i<n;i++){
  const f=i/n,y=low+f*(H-low),r=(pine?2.36:1.11)*Math.pow(1-f,.64);
  const layers=remote?2:3;
  for(let j=0;j<layers;j++){
   const a=j*Math.PI/layers+i*2.4,t=stem(y);
   crown.crown(pine?5:4,t.x,y+(pine?.61:.31),t.z,a,2.34*r+(pine?.7:.43),
      (pine?2.62:1.47)*(remote?1.26:1)*(.96-.19*f),.57+.3*f+.054*sin(a),.34*cos(a));
  }
 }
 const leaf=crown.geometry();
 wood.twig([-.65,H*.41,H*.92].map(stem),[.24,.14,.023],3,.65,[.81,.74,.67]);
 return remote?[reduceCrowns(leaf,1)]:[leaf,wood.geometry()];
}
function broad(seed){
 const [leaf,wood,mid]=tree(seed,true);
 // Branch envelopes from the very same representative tree.
 const trunk=wood.clone();
 trunk.setDrawRange(0,helmetForest?240:144);
 const far=reduceCrowns(mid,1);
 return [[leaf,wood],[mid,trunk],[far]];
}
function bindTier(input,band,params){
 const obj=input.clone(),compile=input.onBeforeCompile;
 const key=input.customProgramCacheKey();
 obj.color=input.color;
 obj.customProgramCacheKey=()=>key+'-danda-blend-'+band;
 obj.onBeforeCompile=shader=>{
  compile.call(input,shader);
  Object.assign(shader.uniforms,params);
  // The main eye, not the shadow camera or a reflected view, selects LOD.
  // Overlap is a complementary pair of tests against one fixed pixel mask.
  shader.vertexShader=`
   varying vec3 standWindow;
   uniform vec2 standEye;
   uniform vec2 standNear,standMid,standFar;
  `+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 baseDD=instanceMatrix[3].xz;
   float phaseDD=fract(dot(fract(baseDD*vec2(.1031,.0837)),vec2(17.11,61.23)));
   float rDD=length(baseDD-standEye)*(1.+.08*(phaseDD-.5));
   float aDD=smoothstep(standNear.x,standNear.y,rDD);
   float bDD=smoothstep(standMid.x,standMid.y,rDD);
   float cDD=smoothstep(standFar.x,standFar.y,rDD);
   standWindow=vec3(${
    band===0?'aDD,1.':band===1?'bDD,aDD':band===2?'cDD,bDD':'cDD,1.'
   },phaseDD);
  `).replace('#include <project_vertex>',`
   #include <project_vertex>
   if(standWindow.x>=standWindow.y)gl_Position=vec4(2.,2.,2.,1.);
  `);
  shader.fragmentShader='varying vec3 standWindow;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   if(standWindow.x>0.||standWindow.y<1.){
    float orderDD=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+standWindow.z);
    if(orderDD<standWindow.x||orderDD>=standWindow.y)discard;
   }
  `);
 };
 return obj;
}
function tierSet(mat,i,params){
 const bind=x=>x&&bindTier(x,i,params);
 return {leaf:bind(mat.leaf),depth:bind(mat.depth),wood:bind(mat.wood),solidDepth:bind(mat.solidDepth||new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))};
}
function drawPool(group,mat,parts,cap,k,id,make,geo){
 const title='丹大・'+tags[k]+'・'+forms[id],pages=[];
 const yy=parts[0];yy.computeBoundingBox();
 const top=max(.01,yy.boundingBox.max.y);
 const addPage=()=>{
  const page=make(group,mat,parts,cap,title,false,!!pages.length);
  page.mesh.userData.forestLayer=k;
  page.mesh.userData.forestForm=id;
  if(k===0&&geo.trunkRayMeshes)geo.trunkRayMeshes.push(page.mesh);
  pages.push(page);return page;
 };
 addPage();
 let items=0;
 return {add(site){
   const page=pages[floor(items/cap)]||addPage();
   page.add(site.x,site.y,site.z,site.w,site.height/top,site.angle,site.r,site.g,site.b);
   items++;
  },flush(eye,r,shadow){
   for(const page of pages)page.flush(eye,r+120,shadow&&k<2);
   const size=items;items=0;return size;
  }};
}
// A shared physical skeleton is projected to each fixed quality level.
// Spray centres stay attached to the same tips; the middle and remote
// versions omit twig wood, then combine sprays. Broadleaf cards are not
// used for conifers. The mixed canopy changes by measured height band.
function hillslope(kind){
 const group=[new Shape(),new Shape(),new Shape()],wood=new Shape(),stem=new Shape();
 const broad=kind<2,pine=kind===3,spire=kind===4,hem=kind===5;
 const tint=kind===2?[1.13,.78,.66]:pine?[1.09,.82,.67]:[.85,.88,.77];
 const beam=(a,d,y)=>new V(sin(a)*d,y,cos(a)*d),lean=[.58,.73,.26,1.09,.21,.63][kind];
 const axis=t=>beam(kind+.316*sin(t*7),lean*t*t,t*11.4);
 const R=broad?.223:.201;
 wood.twig([-.082,0,.07,.33,.56,.79,1].map(axis),[R*1.5,R*1.37,R,R*.74,R*.6,.077,.014],7,.74,tint);
 stem.twig([-.08,.41,.92].map(axis),[R*1.28,R*.69,.02],3,.68,tint);
 const draw=(level,o,a,w,h,d,L,roll)=>{
   const sheet=group[level],id=kind===5?4:kind;
   const U=id%4*.25+.005,V=.507-Math.floor(id/4)*.5;
   const k=sheet.p.length/3,n=level===0?2:1;
   for(let i=0;i<=n;i++){
    const t=i/n;
    for(const side of [-1,1]){
     const p=o.clone().add(beam(a,t*d,h*t+.132*sin(Math.PI*t))).add(beam(a+1.571,w*side*(.408+.121*t),side*roll));
     const normal=beam(a+.71*side,.723,.39+.61*t).normalize();
     sheet.vertex(p,normal,U+.12*(side+1),V+.485*t,L*(.51+.73*t),.073*t);
    }
    if(i){const j=k+2*i;sheet.idx.push(j-2,j-1,j,j,j-1,j+1)}
   }
 };
 const n=broad?13:pine?20:28;
 for(let i=0;i<n;i++){
   const t=i/n,a=i*2.39996+kind+.242*sin(4.87*i),u=(broad?.225:pine?.363:spire?.227:.301);
   const A=axis(u+(.98-u)*t);
   const reach=(broad?2.01-1.16*t:pine?1.84+.23*sin(3*t)-.74*t:hem?2.29-1.4*t:2.03-1.58*t)*(.911+.168*sin(i*1.448+kind));
   const dy=broad?2.3-.72*t:pine?.84+.27*cos(i*.82):spire?-.47+.67*t:hem?-.48+.62*t:.26*t;
   const B=A.clone().add(beam(a-.13,reach*.54,dy*.39-.12)),D=A.clone().add(beam(a,reach,dy));
   wood.twig([A,B,D],[.082-.051*t,.047-.031*t,.009],3,.72,tint);
   const E=D.clone();E.y-=broad?.54:.17;
   const L=.64+.47*t+.14*sin(4.24*i);
   const span=broad?2.42:pine?1.47:1.13+.42*reach;
   for(let j=0;j<(broad?6:3);j++){
    const angle=a+2.4*j+.5*t,S=j===2?B:E;
    const h=broad?(j===0?1.39:.43+1.05*sin(j*2.13+i*.74)):pine?1.15:j===1?-.894:.72;
    draw(0,S,angle,span,h,broad?1.19+.43*sin(j+i):.83,L,broad?.57*sin(4.2*j+i):.33*sin(4.2*j+i));
   }
   draw(1,E,a,span*1.34,broad?1.72:pine?1.42:1.19,.72,L,.21);
   draw(1,E,a+1.7,span*1.21,broad?.91:pine?1.21:-.88,.67,L,-.28);
   if(broad||i%2===0||i===n-1)draw(2,E,a,span*1.77,broad?2.65:1.59,.58,L,.1);
 }
 for(const [k,S] of group.entries())for(let j=0;j<3;j++)draw(k,axis(.941),2.094*j,spire?1.16:1.94,1.69,.38,1.03,.03);
 return [[group[0].geometry(),wood.geometry()],[group[1].geometry(),stem.geometry()],[group[2].geometry()]];
}
// Determine local treatment from proximity to the measured road including
// hairpins, keeping the west approach and Liufensuo custom stands intact.
function corridor(geo){
 const slots=new Map();
 for(let i=geo.bridges[0].end;i<geo.route.length;i+=6){
   const [x,y,z]=geo.route[i],m=geo.stations[i];
   const X=floor(x/96),Z=floor(z/96);
   for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
    const id=(X+a)*65536+Z+b,range=(x-96*(X+a+.5))**2+(z-96*(Z+b+.5))**2;
    if(range>360**2)continue;
    if(range<(slots.get(id)?.range??Infinity))slots.set(id,{m,range})
   }
 }
 return (x,z)=>slots.get(floor(x/96)*65536+floor(z/96))?.m
}
export function forestStream(group,geo,sites,mat,small,make,shade){
 const ultra=!!geo.forestUltra&&!small;
 const layers=[...([33,47,58].map(broad)),...[true,false].map(p=>[conifer(p),tiers(p,false),tiers(p,true)])];
 const habitats=[0,1,2,3,4,5].map(hillslope);
 const localStation=corridor(geo);
 const params={standEye:mat.viewer,standNear:{value:new T.Vector2()},standMid:{value:new T.Vector2()},standFar:{value:new T.Vector2()}};
 const buckets=[0,1,2,3].map((k)=>{
  const set=tierSet(mat,k,params);
  const makeOne=(part,id)=>drawPool(group,set,part,small?[64,512,1024,1024][k]:[1024,3072,8192,4096][k],k,id,make,geo);
  if(k===3)return [makeOne(grove(13,false),5),makeOne(grove(20,false),6)];
  const local=tierSet(mat,k,params);
  local.depth.map=local.leaf.map=foliageSheets(small);local.leaf.alphaTest=local.depth.alphaTest=.247;
  const additions=habitats.map((a,i)=>drawPool(group,local,a[k],small?[53,256,768][k]:[341,1112,4960][k],k,i+7,make,geo));
  return [...layers.map((a,i)=>makeOne(a[k],i)),...additions];
 });
 const key=(i,j)=>i*32768+j,S=64,cells=new Map();
 const debug=geo.forestStats={ultra,sources:0,merged:0};
 const known=new Set();debug.habitat=[0,0,0,0,0,0];
 for(let j=0;j<sites.length;j+=4){
  const type=sites[j+3];
  if(type>=3&&type<=5)continue;
  const x=sites[j]*.25,z=sites[j+2]*.25,y=sites[j+1]*.02;
  if((x-10047.77989)**2+(z-635.28816)**2<=4000000)continue;
  const ident=sites[j]+','+sites[j+1]+','+sites[j+2];
  if(known.has(ident)){debug.merged++;continue}known.add(ident);
  const seed=(imul(j+13,2654435761)^(sites[j]*31))>>>0;
  const a=(seed&255)/255,b=((seed>>>8)&255)/255,c=((seed>>>16)&255)/255;
  const f=.68+.44*a+.083*sin(.083*x+.046*z),angle=6.283*c;
  const cedar=type===6||type===7;
  let id=!type?(seed&32?6:5):cedar?(type===6||a<.29?3:4):a<.31?2:seed&64?0:1;
  const metres=geo.woodHeight[j>>2];
  const height=metres||((!type?8.15:cedar?10:9.7)*(.89+.55*b));
  let w=type===0?1.11+.72*c:(.78+.49*a)*(type===2||type===6?.77:1);
  if(cedar)w*=id===3?1.03:1.25;
  if(metres)w*=min(1.12,max(.51,sqrt(metres/14)));
  // At Liufensuo the sampled canopy is often over 20 m. Repeating the
  // slender 6.4 m sapling at that height made near-black needle columns
  // behind the apron. Keep the root, family and sampled top across all LODs.
  if(cedar&&metres>7&&Math.abs(x-819)<150&&Math.abs(z-572)<150){
   const range=Math.hypot(x-819,z-572);
   if(range<150){
    const mix=1-T.MathUtils.smoothstep(range,98,150);
    const d=((seed>>>22)&1023)/1023;
    if(id===4&&d<.62*mix)id=3;
    const ratio=min(1.11,max(.6,sqrt(metres/19)));
    const width=(id===3?1.13:1.81)*ratio*(.89+.37*b+.13*sin(.14*x+.21*z));
    w+=(width-w)*mix;
   }
  }
  if(metres&&(type||y>2350)){
    const m=localStation(x,z);
    if(m!=null&&(m<33311||m>37311)){
      const shade=min(1,metres/18);
      const exposed=max(0,min(1,.53+.27*sin(.026*x+.057*z)+.33*(.66-shade)));
      const k=guild(y,x,z,metres,shade,b,c,exposed,m>60335&&m<60808);
      debug.habitat[k]++;
      w=max(.46,min(1.56,sqrt(metres/13)))*(.87+.32*a)*(k===5?1.21:k===3?1.22:k<2?1.14:1)*(type?1:1.22);
      id=k+7;
    }
  }
  const ridge=sin(.063*x+.031*z)+.47*cos(.18*z-.04*x);
  const warm=max(0,min(1,.49+.29*ridge+.32*(b-.5)));
  const sink=type===0&&id<7?1.35:.19;
  const site={x,y:y-sink,z,w,height:height+.105+sink,id,angle,
    r:f*(id>=7?.911+.19*c+.17*warm:.69+.26*c+.24*warm),g:f*(1.04+.05*ridge),b:f*(id>=7?.95+.11*b-.12*warm:.99+.2*b-.32*warm)};
  const bin=key(floor(x/S),floor(z/S));
  let list=cells.get(bin);if(!list)cells.set(bin,list=[]);
  list.push(site);debug.sources++;
 }
 known.clear();
 let lastX=Infinity,lastZ=Infinity,quality=-1;
 return (eye,q,paint)=>{
  const x=eye.x,z=eye.z;
  mat.viewer.value.set(x,z);
  const update=q!==quality||(lastX-x)**2+(lastZ-z)**2>=100;
  if(!update&&!paint)return;
  // Full overlap throughout each band. The 4% per-root variation staggers
  // neighbouring trees; a further 26 m guard protects both driving directions.
  const [l0,l1,m0,m1,f0,f1]=small?[32,53,76,117,165,220]:ultra?[94,154,245,371,620,890]:q===2?[69,118,178,276,390,540]:q===1?[51,93,145,215,302,420]:[38,62,95,138,192,260];
  if(update){
   params.standNear.value.set(l0,l1);params.standMid.value.set(m0,m1);params.standFar.value.set(f0,f1);
   lastX=x;lastZ=z;quality=q;
   debug.bands=[l0,l1,m0,m1,f0,f1];
  }
  const near=(l1/.96+26)**2,middle=(m1/.96+26)**2;
  const midFrom=max(0,l0/1.04-26)**2,farFrom=max(0,m0/1.04-26)**2;
  const R=update?f1/.96+26:62;
  for(let i=floor((x-R)/S);i<=floor((x+R)/S);i++)for(let j=floor((z-R)/S);j<=floor((z+R)/S);j++){
   const bin=cells.get(key(i,j));if(!bin)continue;
   for(const site of bin){
    const dx=x-site.x,dz=z-site.z,d=dx*dx+dz*dz;
    if(d>R*R)continue;
    const id=site.id>=7?site.id-2:site.id;
    if(paint&&(id<5||site.id>=7)&&d<62*62){
     shade.root(site.x,site.z,3.6*site.w,127);
     shade.root(site.x,site.z,1.12*site.w,222);
    }
    if(!update)continue;
    if(site.id===5||site.id===6){buckets[3][id-5].add(site);continue}
    if(d<=near)buckets[0][id].add(site);
    if(d>=midFrom&&d<=middle)buckets[1][id].add(site);
    if(d>=farFrom)buckets[2][id].add(site);
   }
  }
  if(update){
   debug.counts=buckets.map((level,k)=>level.map(pool=>pool.flush(eye,[l1+45,m1+55,R,R][k],q>0&&(k===0||q===2))));
   debug.preload=R;
  }
 };
}
