// 台 8 大禹嶺 → 關原 → 天祥. Uses the in-game OSM road ribbons and
// MOI terrain, not inferred bends, cliffs, or a re-traced alignment.
import {activeYushan,yushanRange,yushanSpan} from './yushan.js';
import {mappedWorks} from '../taroko/passSpans.js';
const {floor,min,max,abs,hypot}=Math;
const cover8=new Map();
for(const t of mappedWorks){
 // Only OSM tunnel spans, never surface roads or covered galleries.
 if(t.kind!=='bore'||t.end-t.start<16)continue;
 for(let i=t.start;i<t.end;i++)cover8.set(i,t)
}
export const onCentral8=id=>id==='is-cross8_4237_4591'||id==='is-cross8_4591_7879';
const key=(x,z)=>x*131072+z;
const maskKey=(x,z,size)=>key(floor(x/size),floor(z/size));
const clamp=n=>max(0,min(1,n));
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
export function corridor8(g){
 const buriedCells=new Set();
 const strips=new Map(),cells=new Map([80,160,320,640,1280,2560].map(s=>[s,new Set()]));
 // Mark the existing route only. Split near the highway according to
 // physical distance, independently of viewer direction and travel speed.
 for(const r of g.roads){
  if(!onCentral8(r.id)&&!yushanRange(r,Infinity))continue;
  const p=r.points;
  for(let i=0;i<p.length-1;i++){
   if(!onCentral8(r.id)&&!yushanRange(r,i))continue;
   const [x,y,z]=p[i],[X,Y,Z]=p[i+1],dx=X-x,dz=Z-z,l=dx*dx+dz*dz;
   if(l<1e-6)continue;
   const w=.5*max(r.widths[i],r.widths[i+1]),pad=w+3.61;
   const e={x,z,y,dx,dz,dy:Y-y,l,pad2:pad*pad,reach:3.61/Math.sqrt(l),buried:r.flags[i]==='2'};
   if(r.id==='is-cross8_4591_7879'&&cover8.has(i)||e.buried&&yushanSpan(r,i)?.kind==='bore'){
    for(let a=floor((min(x,X)-14)/80);a<=floor((max(x,X)+14)/80);a++)
     for(let b=floor((min(z,Z)-14)/80);b<=floor((max(z,Z)+14)/80);b++)buriedCells.add(key(a,b));
   }
   for(let a=floor((min(x,X)-pad)/16);a<=floor((max(x,X)+pad)/16);a++){
    for(let b=floor((min(z,Z)-pad)/16);b<=floor((max(z,Z)+pad)/16);b++){
     const id=key(a,b);
     if(!strips.has(id))strips.set(id,[]);
     strips.get(id).push(e);
    }
   }
   for(let a=floor((min(x,X)-36)/80);a<=floor((max(x,X)+36)/80);a++){
    for(let b=floor((min(z,Z)-36)/80);b<=floor((max(z,Z)+36)/80);b++){
     if(cells.get(80).has(key(a,b)))continue;
     for(const [size,set] of cells)set.add(maskKey(a*80,b*80,size))
    }
   }
  }
 }
 function near(x,z,size){return cells.get(size)?.has(maskKey(x,z,size))}
 // DTM is the mountain top surface, not the centreline of a bored
 // tunnel. Restore the overburden only where the mapped arch and terrain
 // leave a vertical safety margin. The first and last rings stay open.
 function cover(xz,source,h){
  if(source<xz.y+8.6)return h;
  const span=xz.road.id==='is-cross8_4591_7879'?cover8.get(xz.i):yushanSpan(xz.road,xz.i);
  if(!span||span.kind!=='bore'||span.end-span.start<16)return h;
  const dist=xz.road.dist,i=xz.i,m=dist[i]+(dist[i+1]-dist[i])*xz.t;
  const setback=min(m-dist[span.start],dist[span.end]-m);
  const w=smooth((setback-6)/29);
  if(!w)return h;
  const H=h+(source-h)*w;
  // Never allow interpolation to place the mountain within the barrel.
  return H>xz.y+8.6?H:h;
 }
 function cutRoof(X,Z,size,xyz,ii){
  if(size!==80||!buriedCells.has(maskKey(X,Z,80)))return ii;
  const live=[];
  next:for(let i=0;i<ii.length;i+=3){
   const a=3*ii[i],b=3*ii[i+1],c=3*ii[i+2];
   const high=max(xyz[a+1],xyz[b+1],xyz[c+1]),low=min(xyz[a+1],xyz[b+1],xyz[c+1]);
   if(high-low>1.4){
    const x=X+(xyz[a]+xyz[b]+xyz[c])/3,z=Z+(xyz[a+2]+xyz[b+2]+xyz[c+2])/3;
    const hits=strips.get(maskKey(x,z,16));
    if(hits)for(const p of hits){
     if(!p.buried)continue;
     const dx=x-p.x,dz=z-p.z,t=clamp((dx*p.dx+dz*p.dz)/p.l),H=p.y+p.dy*t;
     if(low>H+7.6||high<H-.15)continue;
     // The tunnel has its own closed lining and separate outer shell.
     // Cut only the triangles that cross the active tunnel volume.
     if((dx-p.dx*t)**2+(dz-p.dz*t)**2<6.92**2)continue next
    }
   }
   live.push(ii[i],ii[i+1],ii[i+2]);
  }
  return live;
 }
 function floor8(x,z,h){
  const hits=strips.get(maskKey(x,z,16));
  if(!hits)return h;
  let cap=h;
  for(const p of hits){
   const a=x-p.x,b=z-p.z,t=clamp((a*p.dx+b*p.dz)/p.l);
   if((a-p.dx*t)**2+(b-p.dz*t)**2>p.pad2)continue;
   // Do not carve the 78 m vertical separation of the two tunnel levels.
   // The lower tube clearance is resolved by the separate aperture pass.
   if(p.buried&&h>p.y+t*p.dy+8.5)continue;
   const H=p.y+clamp(t+(p.dy<0?p.reach:-p.reach))*p.dy-.19;
   cap=min(cap,H);
  }
  return cap;
 }
 // Use measured CHM only, not a procedural tree density as proxy for cover.
 function crown(x,z,pt){
  const h=z>139000?g.alishanCHM?.(x,z):g.reliefCHM?.(x+13000,z-96000);
  if(h===undefined||h===255||pt.surface>=3)return 0;
  return smooth((h-1.2)/8.2)*smooth((pt.edge-1.25)/5)
 }
 return {near,floor8,cover,cutRoof,crown,activeSouth:()=>yushanRange(g.current,Infinity),active:(x,z)=>onCentral8(g.current?.id)||activeYushan(g,x,z)};
}
// Keep a resident section until all covering target children are built.
// Do not expose both tessellations to the depth buffer at the same time.
export function swap8(live,required,needed,evict){
 for(const v of live.values())if(needed.has(v.id))v.mesh.visible=true;
 for(const prev of live.values()){
  if(needed.has(prev.id))continue;
  if(!prev.mesh.visible){evict(prev);continue}
  let ready=true;
  const replacing=[];
  for(const next of required){
   if(prev.x>=next.x+next.size||next.x>=prev.x+prev.size||prev.z>=next.z+next.size||next.z>=prev.z+prev.size)continue;
   const tile=live.get(next.id);
   if(tile)replacing.push(tile);
   else ready=false
  }
  if(ready)evict(prev);
  else for(const v of replacing)v.mesh.visible=false
 }
}

export const face8=/* glsl */`
  // Use actual world-space face inclination; the former ratio of screen
  // derivatives depends on the rider orientation, especially near vertical.
  vec3 d8x=dFdx(-vViewPosition)*mat3(viewMatrix),d8y=dFdy(-vViewPosition)*mat3(viewMatrix);
  vec3 ns8=cross(d8x,d8y);
  ns8=ns8*inversesqrt(max(dot(ns8,ns8),1.e-20));
  float center8=liwuActive8*reachCentral8*(1.-lake);
  float steep8=1.-smoothstep(.54,.84,abs(ns8.y));
  escarpment=mix(escarpment,steep8,center8);
`;
export const layer8=/* glsl */`
  float micro8=0.;
  if(center8>0.){
   float shade8=clamp(shadeCentral,0.,1.);
   // Project existing rock in both horizontal directions. No baked sky
   // or screen projection. Slope and exposure come from the same DTM.
   vec2 face8a=vec2(islandW.x,islandW.y);
   vec2 face8b=vec2(islandW.z,islandW.y);
   vec2 uv8=(soil.rb-.5)*.062+(stand.rg-.5)*.027;
   float blend8=smoothstep(.22,.78,abs(ns8.z)/(abs(ns8.x)+abs(ns8.z)+.0001));
   vec3 face8c=mix(texture2D(rockMap,face8b*.133+uv8).rgb,texture2D(rockMap,face8a*.133+uv8).rgb,blend8);
   float mineral8=smoothstep(.14,.84,steep8)*(1.-.88*shade8);
   vec3 scree8=texture2D(grit,fieldUV*.056+vec2(.19,.47)*islandW.y+stand.rb*.043).bgr;
   float flakes8=smoothstep(.33,.72,dot(scree8,vec3(.54,.28,.18))+.18*(stand.g-.5));
   float plane8=dot(face8c,vec3(.24,.66,.10));
   float bump8=dot(gravel,vec3(.43,.38,.19));
   vec3 chips8=face8c*vec3(.76,.77,.75)*(.51+.44*gust.g+.47*flakes8+.39*(bump8-.45));
   vec3 slabs8=mix(baseTint, chips8,.67);
   float cutBank8=(1.-smoothstep(.79,.99,abs(ns8.y)))*(1.-shade8)*(1.-distant);
   slabs8=mix(slabs8,slabs8*(.56+.75*flakes8+.29*gravel.g),.51*cutBank8);
   vec3 floor8=baseTint*vec3(.74,.81,.73);
   vec3 leaves8=mix(vec3(.036,.073,.025),vec3(.022,.049,.028),smoothstep(1150.,2440.,islandW.y));
   leaves8*=.45+.71*crowns.g+.46*stand.r+.20*gust.b;
   float lit8;
   if(southern>0.){
    vec2 texel=((fieldUV-vec2(-99200.,139200.))*.025+.5)/vec2(600.,1100.);
    vec4 profile=texture2D(southField,texel);
    lit8=landLight(profile);
    slabs8*=mix(vec3(.91,.91,.87),vec3(1.07,1.056,.99),profile.a);
    baseTint*=lit8;floor8*=lit8;slabs8*=lit8;
   }else lit8=landLight(liwuAt(fieldUV));
   leaves8*=lit8;
   vec3 mantle8=mix(floor8,leaves8,smoothstep(46.,425.,depthToEye)*.95);
   vec3 earth8=baseTint*(.73+.40*flakes8+.21*(stand.g-.46)+.12*scree8.r);
   earth8=mix(earth8,mix(earth8,chips8,.4),cutBank8*(.32+.36*flakes8));
   baseTint=mix(baseTint,mix(mix(earth8,slabs8,mineral8),mantle8,shade8*.98),center8);
   micro8=mix(.018*bump8+.026*flakes8,.066*plane8+.028*bump8+.023*flakes8,mineral8)*center8*(1.-distant);
  }
`;
export const normal8=/* glsl */`
  vec3 dx8=mat3(viewMatrix)*d8x,dy8=mat3(viewMatrix)*d8y;
  vec3 sx8=cross(dy8,normal),sy8=cross(normal,dx8);
  float det8=dot(dx8,sx8);
  vec3 grad8=(sx8*dFdx(micro8)+sy8*dFdy(micro8))*sign(det8)/max(1.e-9,abs(det8));
  normal=normalize(normal-grad8*inversesqrt(1.+6.*dot(grad8,grad8)));
`;
