// Upper Liwu catchment. Source sections are OSM lines resampled in local
// EPSG:3826 metres, upstream first, with heights from the MOI 20 m DTM.
// Widths, rock positions, bed forms and speed are estimates. No new paths.
import * as T from '../vendor/three.module.min.js';
import {hLight} from '../taroko/valley.js';
import {mobile} from '../mobile.js';
const {abs,min,max,floor,hypot,sin,cos,sqrt}=Math;
const sat=x=>min(1,max(0,x)),smooth=t=>(t=sat(t),t*t*(3-2*t)),mix=(a,b,t)=>a+t*(b-a);
const key=(x,z)=>x*65536+z,cellSize=24;
function cap(g,x,z,y,half){
 const road=g.near(x,z,half+19);
 if(!road)return y;
 const gap=road.d-.5*road.w-half;
 const limit=road.y-(road.bridge?3.4:2.9);
 return mix(min(y,limit),y,smooth((gap-5)/10));
}
function lines(g,source){
 const joins=new Map();
 const water=source.map(({name,v,id})=>{
  const rows=v.map(([x,z,h,w],i)=>{
   const y=cap(g,x,z,h,w),a=v[max(0,i-1)],b=v[min(i+1,v.length-1)];
   const dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz)||1;
   const p={x,z,h,w,y,nx:-dz/len,nz:dx/len,span:Infinity};
   if(!i||i===v.length-1){
    const k=x+'_'+z;
    if(!joins.has(k))joins.set(k,[]);
    joins.get(k).push(p);
   }
   return p;
  });
  return {rows,id,name};
 });
 // Keep each line monotonic through the shared OSM endpoints. Different
 // DEM filter lengths at confluences can otherwise leave a perched outlet.
 for(let pass=0;pass<4;pass++){
  for(const set of joins.values())if(set.length>1){
   const y=min(...set.map(q=>q.y));for(const q of set){q.y=y;q.join=true}
  }
  for(const {rows} of water){
   for(let i=1;i<rows.length;i++)rows[i].y=min(rows[i].y,rows[i-1].y);
  }
 }
 for(const {rows} of water){
  let s=0,clock=0;
  for(let i=0;i<rows.length;i++){
   const q=rows[i],a=rows[max(0,i-1)],b=rows[min(rows.length-1,i+1)];
   const dx=q.x-a.x,dz=q.z-a.z,d=hypot(dx,dz);
   const grade=(a.y-b.y)/max(.1,hypot(a.x-b.x,a.z-b.z));
   const turn=abs((q.nx-a.nx)*dx+(q.nz-a.nz)*dz);
   if(turn>1e-4){
    const trim=.74*d*d/turn;
    q.span=min(q.span,trim);a.span=min(a.span,trim);
   }
   q.grade=grade;q.s=s+=d;q.clock=clock+=d/(1.12+min(3.74,grade*8.8));
  }
  for(const q of rows){
   // Only contract a bank inside a bend whose local radius would make its
   // cross sections intersect. Do not open a channel under a surface road.
   q.w=min(q.w,q.span*.76);
   q.side=min(q.span,q.w+min(8.8,max(4.9,q.w*1.38)));
   const angle=q.s*.232+1.12*cos(q.s*.114);
   q.rapid=.049+smooth((q.grade-.018)*3.6)*(.18+.43*smooth(.32+.57*cos(angle)))+.125*smooth(.23+.7*sin(q.s*.37));
  }
 }
 return water;
}
function indexBanks(g,network){
 const hash=new Map();
 let west=Infinity,north=Infinity,east=-Infinity,south=-Infinity;
 for(const {rows} of network)for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],dx=b.x-a.x,dz=b.z-a.z,inv=1/max(.01,dx*dx+dz*dz);
  const m=max(a.w,b.w)+20;
  const x0=min(a.x,b.x)-m,x1=max(a.x,b.x)+m,z0=min(a.z,b.z)-m,z1=max(a.z,b.z)+m;
  west=min(west,x0);north=min(north,z0);east=max(east,x1);south=max(south,z1);
  const rec={a,b,dx,dz,inv};
  for(let x=floor(x0/cellSize);x<=floor(x1/cellSize);x++)for(let z=floor(z0/cellSize);z<=floor(z1/cellSize);z++){
   const k=key(x,z);
   let list=hash.get(k);if(!list)hash.set(k,list=[]);list.push(rec);
  }
 }
 function frame(x,z){
  if(x<west||z<north||x>east||z>south)return;
  const arr=hash.get(key(floor(x/cellSize),floor(z/cellSize)));if(!arr)return;
  let best,frac,d2=Infinity;
  for(let i=0;i<arr.length;i++){
   const e=arr[i],u=x-e.a.x,v=z-e.a.z,t=sat((u*e.dx+v*e.dz)*e.inv);
   const m=(u-t*e.dx)**2+(v-t*e.dz)**2;
   if(m<d2){d2=m;best=e;frac=t}
  }
  if(!best||d2>953)return;
  const {a,b}=best;
  const y=mix(a.y,b.y,frac),w=mix(a.w,b.w,frac),d=sqrt(d2);
  if(d>w+20)return;
  return {y,w,d,edge:d-w,grade:mix(a.grade,b.grade,frac)};
 }
 g.streamClear=(x,z)=>{
  const p=frame(x,z);return !!p&&p.edge<min(4.7,p.w*.56+2.55);
 };
 g.riverbed=(x,z,y,spacing,r,edge)=>{
  if(spacing>20)return y;
  const p=frame(x,z);if(!p)return y;
  if(r&&!r.bridge&&edge<1.05)return y;
  // Embed the bed in terrain, including the adjacent triangle diagonal.
  // Close hillsides against the outer bar rather than raising the highway.
  const coarse=smooth((spacing-5)/10);
  const feather=1.-smooth((p.edge-min(3.2,spacing*.94)-.39*spacing*coarse)/(2.9+min(2.,spacing*.61)+coarse*6.2));
  if(!feather)return y;
  // Return smoothly to the fitted valley floor. A broad flat cut here
  // would turn steep mountain tributaries into raised levees.
  const floorY=p.y-.46-min(.49,p.w*.13)-min(1.08,p.grade*spacing*.53)
    +.285*max(0,p.edge-.28*spacing)*(1.-coarse)-coarse*(.6+.08*spacing);
  const carved=min(y,floorY);
  const fill=(r&&edge<4)?0:smooth((y-p.y+4.5)/3);
  const shaped=mix(carved,floorY,fill);
  const shouldered=r&&!r.bridge?smooth((edge-1.)/3):1;
  return mix(y,shaped,shouldered*feather);
 };
 return frame;
}

function waterMaterial(g,U){
 return new T.ShaderMaterial({
  uniforms:{...U,liwuSky:{value:g.liwuSky}},side:T.DoubleSide,
  vertexShader:`
   varying vec3 riverP;
   varying vec4 pulse;
   attribute vec4 flow;
   uniform float clockT;
   void main(){
    pulse=flow;
    // Distance increases downstream. Subtract time to advect ripples.
    float phase=flow.y-clockT;
    float waves=(1.-smoothstep(.42,.89,abs(flow.x)))*(.014+.057*flow.z);
    vec3 p=position;
    p.y+=waves*(.59*sin(2.91*phase+4.63*flow.x)+.36*cos(.63*flow.w+1.26*flow.x));
    riverP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }
  `,
  fragmentShader:hLight+`
   varying vec3 riverP;
   varying vec4 pulse;
   uniform sampler2D billow,grit,skyMap;
   uniform vec3 sunTint,fogTint;
   uniform float clockT,rain,wet,mist,night,transmission,cloud;
   void main(){
    vec3 pockets=texture2D(billow,riverP.xz*.197+vec2(.031,.016)*riverP.y).rgb;
    vec2 scroll=vec2(pulse.x*.44,.55*(pulse.y-clockT))+.38*pockets.rb;
    vec3 a=texture2D(billow,scroll).rgb;
    vec3 b=texture2D(grit,scroll*1.83+.21*a.gr).rgb;
    float shoal=smoothstep(.32,.92,abs(pulse.x)+.31*(pockets.g-.28));
    float jets=clamp(.77*pulse.z+.13*rain+.12*shoal+.55*(pockets.g-.42),0.,1.);
    vec3 t=cross(dFdx(riverP),dFdy(riverP));
    vec2 slope=sign(t.y)*t.xz/max(.000001,abs(t.y));
    vec2 perturb=(.63*(a.rg-.41)+.37*(b.rb-.5))*(.23+.69*jets);
    slope=clamp(slope,vec2(-1.4),vec2(1.4))+perturb;
    vec3 N=normalize(vec3(slope.x,1.,slope.y)),V=normalize(cameraPosition-riverP);
    vec3 R=reflect(-V,N);
    vec4 horizonR=liwuAt(riverP.xz);
    float skyOpen=horizonR.r,channelLight=landLight(horizonR);
    vec2 skyUV=vec2(.5+(atan(R.z,R.x)-atan(solar.z,solar.x))*.15915494,.5+asin(clamp(R.y,0.,1.))*.31831);
    vec3 bankLight=mix(vec3(.044,.066,.053),vec3(.162,.157,.136),pockets.r);
    vec3 reflected=mix(bankLight,texture2D(skyMap,skyUV).rgb,smoothstep(.16,1.,R.y+.68*skyOpen-.24));
    float fres=.026+.61*pow(1.-clamp(abs(dot(N,V)),0.,1.),4.6);
    float depth=clamp(.21+.41*a.r+.21*b.b+.22*pockets.b+.31*shoal,0.,1.);
    vec3 tint=mix(vec3(.011,.057,.076),vec3(.12,.277,.243),depth);
    tint=mix(tint,vec3(.174,.145,.116),.66*rain);
    tint=mix(tint,vec3(.153,.126,.096)*(.52+.96*pockets.r),.65*shoal);
    vec3 water=mix(tint,reflected,.82*fres);
    float streak=.37*a.g+.28*b.g+.23*pockets.b+.12*b.r;
    float foam=smoothstep(.546,.763,streak+.254*jets)*(.085+.95*jets);
    water=mix(water,vec3(.74,.82,.79)*(.78+.31*b.g),clamp(foam,0.,.95));
    float reach=mix(horizonR.b,horizonR.g,smoothstep(-.3,.3,solar.x));
    float direct=transmission*max(0.,solar.y)*smoothstep(reach-.04,reach+.06,asin(clamp(solar.y,0.,1.))*.63662);
    water*=vec3(.45,.52,.59)*channelLight+sunTint*direct*.32;
    water+=sunTint*pow(max(0.,dot(solar,R)),mix(205.,58.,jets))*direct*(1.-foam)*.83;
    water*=1.-.958*night;
    float fog=smoothstep(164.,2710.-mist*1580.,length(cameraPosition-riverP));
    gl_FragColor=vec4(mix(water,fogTint,fog),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
}
function banks(U){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.91,vertexColors:true});
 mat.customProgramCacheKey=()=>'liwu-headwater-alluvium-1';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader='varying vec3 bedW;varying float bankWet;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   bedW=position;bankWet=uv.x;
  `);
  s.fragmentShader='varying vec3 bedW;varying float bankWet;uniform sampler2D grit,billow;uniform float wet,snow;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 gravel=bedW.xz+vec2(.294,.53)*bedW.y;
   vec3 a=texture2D(grit,gravel*.462).rgb;
   vec3 b=texture2D(billow,gravel*.108).rgb;
   float soak=1.-smoothstep(.018,.37,bankWet+.11*(a.g-.5)+.21*(b.r-.39));
   diffuseColor.rgb*=(.41+.69*a.r+.52*b.b+.42*(a.g-.49))*(1.-.58*soak)*(1.-.26*wet);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.78,.83),snow*(1.-soak)*.68);
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor-=.31*soak+.18*wet;
  `);
 };
 return mat;
}
function mesh(root,name,material,positions,index,attrs){
 if(!index.length)return;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 for(const [name,values,n] of attrs)geo.setAttribute(name,new T.Float32BufferAttribute(values,n));
 geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
 const obj=new T.Mesh(geo,material);obj.name=name;obj.receiveShadow=true;
 root.add(obj);return obj;
}

function build(cell,g,materials){
 const {rows,start,end,name}=cell,holder=new T.Group();
 holder.name=name+'・上游河床';
 const P=[],index=[],flow=[],bed=[],tris=[],uv=[],rgb=[],samples=[];
 const across=mobile?6:10,steps=mobile?2:3;
 const M=new T.Object3D();
 let seed=cell.seed;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let ii=start;ii<=end;ii++){
  const a=rows[ii],b=rows[min(ii+1,end)];
  for(let jj=0;jj<(ii===end?1:steps);jj++){
   const t=jj/steps,m=k=>mix(a[k],b[k],t);
   const x=m('x'),z=m('z'),y=m('y'),s=m('s'),w=m('w'),side=m('side'),velocity=m('clock');
   const nx=m('nx'),nz=m('nz'),power=m('rapid');
   const left=sin(.49*s+.7*cos(s*.27)),right=cos(.74*s+.66*sin(.34*s));
   // Keep water inside the source radius while allowing alternating bars
   // to narrow each side independently. Water and bank share these edges.
   const posW=w*(.83+.12*right+.051*sin(.19*s+.73*right));
   const negW=w*(.84+.11*left+.052*cos(.25*s+left));
   const dS=m('grade');
   const ring=[],first=bed.length/3;
   // Both banks and the submerged centre share triangles along the current.
   // The return folds into the surrounding DEM. Do not extrude through a road.
   for(const dir of [-1,1]){
    const e=dir>0?right:left;
    const wetWidth=dir>0?posW:negW;
    const rim=wetWidth*(.86+.079*e-.044*sin(.48*s+dir));
    const shoulder=mix(w,side,.21+.085*e+.056*sin(.93*s+dir));
    const groundAt=d=>g.ground(x+dir*nx*d,z+dir*nz*d);
    const outer=groundAt(side),outerRoad=g.near(x+dir*nx*side,z+dir*nz*side,15);
    const taper=min(side,max(wetWidth+.21,shoulder));
    const h=.139+.151*e+.083*sin(.86*s)+.064*cos(x*.21+z*.73);
    const lift=.097+.037*e;
    const bank=max(.12,min(.47+h+.09*cos(s*.36),outer-y+.34));
    const mid=mix(taper,side,.61),midLevel=groundAt(mid)-y;
    const seq=[[rim*.69,-.56],[rim,-.044],[wetWidth,lift],
      [taper,bank],[mid,max(midLevel-.26,mix(bank,outer-y,.71))],
      [side,outer-y-.28],[side-.017,min(-21.,outer-y-20.)]];
    for(let k=0;k<seq.length;k++){
     const [d,H]=seq[k],px=x+dir*nx*d,pz=z+dir*nz*d;
     let Y=y+H;
     if(outerRoad||k>3){
      const c=g.near(px,pz,10);
      if(c&&c.d<c.w*.5+1.86)Y=min(Y,c.y-.96);
     }
     const warmth=.21*sin(.045*s)+.09*dir;
     const v=(.075+.011*e+.032*cos(.34*s+1.9*d))*(k>3?.63:1);
     const point=[px,Y,pz,Y-y,v*(1.05+.11*warmth),v,v*(.931-.2*warmth)];
     if(dir>0)ring.push(point);else ring.unshift(point);
    }
    if(ii<end&&(!mobile||jj===0)){
     for(let n=0;n<(mobile?1:3);n++){
      const band=.42+.25*cos(.23*s+dir)+.21*sin(.78*s+1.8*dir);
      if(rnd()>band+.16)continue;
      const inWater=n===0&&rnd()<(.26+.44*power);
      const v=rnd(),anchor=inWater?wetWidth*(.32+.53*rnd()):mix(wetWidth,taper,v);
      const jitter=(rnd()-.5)*1.07;
      const px=x+dir*nx*anchor+nz*jitter,pz=z+dir*nz*anchor-nx*jitter;
      const size=inWater?min(w*.39,.26+.48*rnd()):.11+.61*rnd()**2;
      const bottom=inWater?-.24:mix(lift,bank,v);
      const py=y+bottom-(inWater?.04:.12)*size+dS*jitter;
      if(outerRoad){
       const c=g.near(px,pz,9);if(c&&c.d<c.w*.5+size+1&&py+size>c.y-.9)continue;
      }
      M.position.set(px,py,pz);
      M.scale.set(size*(1.+.31*rnd()),size*(inWater?1.01:.46+.32*rnd()),size*(.78+.61*rnd()));
      M.rotation.set(.43*rnd()-.225,6.28*rnd(),.39*rnd()-.18);M.updateMatrix();
      const l=(.046+.123*rnd())*(inWater?.65:1);
      samples.push([M.matrix.clone(),new T.Color(l*1.08,l,l*(.8+.2*rnd()))]);
     }
    }
   }
   for(let j=0;j<ring.length;j++){
    const [u,H,v,d,r,c,b]=ring[j],k=bed.length/3;
    bed.push(u,H,v);uv.push(d,s);rgb.push(r,c,b);
    if(first&&j){const prev=k-ring.length;tris.push(prev-1,prev,k,prev-1,k,k-1)}
   }
   for(let j=0;j<=across;j++){
    const u=j*2/across-1,k=P.length/3;
    const r=sat(power+.1*sin(.39*s+2.6*u)+.09*cos(.83*s+1.3*u));
    const dx=u*(u<0?negW:posW);
    P.push(x+nx*dx,y,z+nz*dx);flow.push(u,velocity,r,s);
    if(k>across&&j)index.push(k-across-2,k-across-1,k,k-across-2,k,k-1);
   }
  }
 }
 mesh(holder,name+'・水面',materials.flow,P,index,[['flow',flow,4]]);
 mesh(holder,name+'・溪床',materials.bed,bed,tris,[['uv',uv,2],['color',rgb,3]]);
 if(samples.length){
  const rocks=new T.InstancedMesh(materials.rock,materials.stone,samples.length);
  rocks.name=name+'・溪石';rocks.receiveShadow=true;
  for(let i=0;i<samples.length;i++){rocks.setMatrixAt(i,samples[i][0]);rocks.setColorAt(i,samples[i][1])}
  holder.add(rocks);
 }
 return holder;
}

export async function streams(group,g,U){
 const file=await fetch(new URL('./headwaters.json',import.meta.url));
 if(!file.ok)throw Error('上游河線 '+file.status);
 const network=lines(g,await file.json()),frame=indexBanks(g,network);
 const rock=new T.IcosahedronGeometry(1,mobile?0:1),p=rock.attributes.position;
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j),t=.96+.149*sin(6.1*x-3.9*y+2.1*z);
  p.setXYZ(j,x*t+.102*z,min(y*t,.81),z*t+.091*y);
 }
 rock.computeVertexNormals();
 const mat={rock,stone:new T.MeshStandardMaterial({roughness:.77,flatShading:true}),
  flow:waterMaterial(g,U),bed:banks(U)};
 const root=new T.Group();root.name='立霧溪上游・台八線';group.add(root);
 const cells=[];
 for(const {name,id,rows} of network)for(let start=0;start+1<rows.length;start+=36){
  const end=min(start+36,rows.length-1),mid=rows[(start+end)>>1];
  cells.push({name,rows,start,end,x:mid.x,z:mid.z,seed:id+start});
 }
 const pending=[];
 const update=(dt,cam,e,q=2)=>{
  if(!g.ground)return;
  const {x,z}=cam.position,reach=q>=2?1550:q>0?1040:610;
  pending.length=0;
  for(const c of cells){
   const d=(x-c.x)**2+(z-c.z)**2;
   if(d<(reach+140)**2){
    if(c.mesh)c.mesh.visible=true;
    else {c.d=d;pending.push(c)}
   }else if(c.mesh){
    c.mesh.visible=false;
    if(d>(reach+610)**2){
     for(const m of c.mesh.children){if(m.isInstancedMesh)m.dispose();else m.geometry.dispose()}
     root.remove(c.mesh);c.mesh=null;
    }
   }
  }
  pending.sort((a,b)=>a.d-b.d);
  for(let i=0;i<pending.length;i++){
   const cell=pending[i];
   if(i>=3&&cell.d>350**2)break;
   cell.mesh=build(cell,g,mat);root.add(cell.mesh);
  }
 };
 update.frame=frame;update.network=network;update.root=root;
 return update;
}
