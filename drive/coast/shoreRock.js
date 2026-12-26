// Sandstone shelves along the open sections of the Northeast Coast.
// Coordinates in TWD97 metres. Shapes subdivide the DTM relief; they are
// interpretive surface detail, not individually surveyed rocks.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
const {sin,cos,abs,min,max,PI}=Math;
const clamp=x=>min(1,max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function rockMaterial(U){
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.87,shadowSide:T.DoubleSide});
 m.customProgramCacheKey=()=>'ne-wavecut-3';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  const vary='varying vec3 cragAt,cragNormal;varying vec2 bed;\n';
  s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    cragAt=position;cragNormal=normal;bed=uv;
  `);
  s.fragmentShader=vary+'uniform sampler2D billow,rockMap,grit;uniform float wet,snow;\n'+
   s.fragmentShader.replace('#include <map_fragment>',`
    vec3 p=cragAt,nn=normalize(cragNormal);
    vec2 q=vec2(.74*p.x+.54*p.z,p.y-.41*p.x+.16*p.z);
    vec2 r=vec2(.65*p.z-.71*p.x,p.y+.26*p.x-.19*p.z);
    vec3 base=texture2D(billow,q*.026+.013*p.xz).rgb;
    vec3 layer=texture2D(rockMap,r*.117+.15*base.rb).rgb;
    vec3 chips=texture2D(rockMap,q*.174+.062*base.gr).rgb;
    vec3 gritA=texture2D(grit,r*.349+.146*q).rgb;
    float sweep=.47*p.y+dot(vec2(.217,-.129),p.xz)+2.62*base.g+.26*layer.g;
    float line=abs(fract(sweep+.054*gritA.r)-.5);
    float iron=1.-smoothstep(.023,.088+min(.2,fwidth(sweep)),line);
    float crease=abs(fract(.183*p.x-.247*p.z+.055*p.y+.24*layer.r+.16*base.b)-.5);
    float seam=1.-smoothstep(.008,.045,crease);
    float tone=clamp(.37*layer.r+.34*base.b+.41*chips.g+.08*sin(sweep*6.28),0.,1.);
    vec3 warm=mix(vec3(.142,.085,.054),vec3(.655,.474,.306),smoothstep(.28,.71,tone));
    vec3 cold=mix(vec3(.054,.049,.042),vec3(.332,.295,.247),smoothstep(.21,.81,tone));
    vec3 stone=mix(cold,warm,bed.x)+vec3(.074,.042,.018)*bed.x;
    stone*=1.-iron*vec3(.18,.38,.5);
    stone*=.67+.49*gritA.r+.51*(layer.g-.43)+.33*(chips.r-.49);
    stone*=1.-.37*seam;
    float plants=smoothstep(.51,.91,base.b+.45*base.g+.32*chips.r-.13+.16*abs(nn.y)-.27*bed.x);
    float exposed=smoothstep(1.82,5.1,p.y)*bed.y;
    vec3 grass=mix(vec3(.012,.036,.014),vec3(.168,.217,.059),smoothstep(.29,.79,gritA.g*.34+chips.r*.45+base.g*.29));
    stone=mix(stone,grass,plants*exposed);
    float damp=max(wet*.74,1.-smoothstep(.43,1.72,p.y+.84*(base.b-.5)));
    diffuseColor.rgb=mix(stone*(1.-.47*damp),vec3(.67,.741,.8),snow*smoothstep(.39,.82,abs(nn.y)));
    float height=.085*gritA.g+.168*layer.g+.12*chips.g-.057*seam-.034*iron;
   `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 first=cross(dy,normal),second=cross(normal,dx);
    float a=dot(dx,first);
    normal=normalize(normal-clamp((first*dFdx(height)+second*dFdy(height))*sign(a)/max(.000001,abs(a)),vec3(-.54),vec3(.54)));
    roughnessFactor-=.36*damp;
   `);
 };
 return m;
}
function sheet(group,material,name){
 const pos=[],uv=[],tri=[];
 function row(ps,link,warm,green){
  for(let j=0;j<ps.length;j++){
   const v=pos.length/3,u=v-ps.length;
   pos.push(...ps[j].toArray());uv.push(warm,green);
   if(j&&link)tri.push(u-1,u,v,u-1,v,v-1);
  }
 }
 return {row,finish(){
  if(!tri.length)return;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);geo.computeVertexNormals();geo.computeBoundingSphere();
  const obj=new T.Mesh(geo,material);obj.name=name;obj.receiveShadow=true;obj.castShadow=!mobile;
  group.add(obj);
 }};
}
// Close the rock face into the DTM at the upper and lower seams. Leave
// gaps for approaches and structures. No collision geometry is moved.
export function shoreCut(group,g,kit,U){
 const material=rockMaterial(U),{at,half,index,holes,bore,span,apron}=kit;
 const drawn=[];
 const active=(i,mask)=>!bore[i]&&!span[i]&&!((holes[i]|apron[i])&mask);
 for(const [start,end] of [[33600,34660],[76380,77540],[78740,79887],[80323,80605],[81342,83852],[84530,84970],[85630,87050],[110350,113250],[126445,127540]]){
  for(let m0=start;m0<end;m0+=180){
   const S=sheet(group,material,'台二線・砂岩切壁');
   const rows=mobile?10:21,n=mobile?54:125;
   let last=false;
   for(let j=0;j<=n;j++){
    const m=min(end,m0+j*180/n),i=index(m);
    const h=half(m),edge=h+1.48;
    if(!active(i,2)||kit.town[i]||!active(i+1,2)){last=false;continue}
    const anchor=at(m,edge),top=at(m,edge+27.7);
    const rise=g.earth(top.x,top.z)-anchor.y;
    if(rise<9.1){last=false;continue}
    const ps=[],lift=min(43,rise);
    for(let k=0;k<=rows;k++){
     const t=k/rows,H=lift*t,u=m*.11+H*.038;
     const ribs=.53*cos(u*3.7)+.86*sin(u*1.3)+.48*sin(.35*m+.78*H)+.21*sin(2.03*H+m);
     const channel=Math.pow(.5+.5*sin(u*1.97+.29*sin(.31*H)),6);
     const cut=clamp((rise-9.1)/13.8);
     const reach=27.7*Math.pow(t,1.21+cut*1.09);
     const offset=edge+max(0,reach+(1.34+1.23*ribs+3.46*channel)*sin(PI*t));
     const y=-2.13+H-.63*t+min(t*10,1)*.38*sin(.48*m+.06*H);
     ps.push(at(m,offset,y));
    }
    // Turn the bottom section back into the hill, concealing end triangles.
    S.row(ps,last,.12+.26*(.5+.5*sin(.031*m)),1);last=true;
    if(m===end)break;
   }
   S.finish();
  }
 }
 // The two principal rock formations are centred on OSM 4188629529
 // and 4824640749. Vertical extents estimated from the road and tidal ledge.
 function outcrop(S,m,d,rx,rz,rise,tilt,seed,warm,green=0){
  const a=at(m,-d),y=g.earth(a.x,a.z);
  if(y< -3||d-rz<half(m)+1.25)return;
  const n=mobile?9:18,levels=mobile?6:11;
  for(let j=0;j<=levels;j++){
   const t=j/levels;
   const radius=(1-.105*t-.17*sin(PI*t*1.95))*(1-.89*smooth((t-.75)/.25));
   const ps=[];
   for(let k=0;k<=n;k++){
    const u=2*PI*(k%n)/n,b=.945+.096*cos(3*u+seed)+.086*sin(5*u+1.3*t)+.047*sin(8*u+seed+2.8*t);
    const lateral=b*radius*cos(u),across=b*radius*sin(u);
    const p=at(m+rx*lateral+tilt*t,-d+rz*across);
    const dy=.26*rise*across+.18*rise*lateral+.08*rise*sin(seed+u*3+3.46*t)*radius;
    p.y=y+rise*(t-.075)+dy;
    if(j===0)p.y=min(p.y-1.2,g.earth(p.x,p.z)-1.7);
    if(j===levels){p.copy(at(m+tilt,-d));p.y=y+rise*.94}
    ps.push(p);
   }
   S.row(ps,j>0,warm,green);
  }
 }
 for(const [m,d,w,l,h,s] of [[81365,44,7.6,6.4,11.2,-2.45],[82083,22,7.1,6.4,7.9,1.6]]){
  const S=sheet(group,material,'南雅・風化砂岩');
  outcrop(S,m,d,w,l,h,s,m,.88,.17);
  for(const [x,z,k] of [[-11,3,.56],[10,5,.39],[16,1,.44],[-18,0,.26],[-5,7,.63],[4,11,.45]])
   outcrop(S,m+x,d+z,w*k*1.61,l*k,h*k,-s*.62,x,.84,.28);
  S.finish();
 }
 // Bedding planes dip into the intertidal zone. Do not scatter rocks on
 // sandy beaches or across harbours. Use the real terrain to trim each site.
 for(const [lo,hi,warm] of [[28840,29660,.24],[30720,35030,.08],[77780,78840,.3],[81000,83720,.87],[85000,85350,.54],[109520,113510,.48],[126470,127430,.64]]){
  for(let first=lo;first<hi;first+=240){
   const S=sheet(group,material,'潮間帶・風化岩棚');
   for(let m=first;m<min(hi,first+240);m+=mobile?13:8){
    const i=index(m);if(!active(i,1))continue;
    let d=half(m)+7,a;
    while(d<74){a=at(m,-d);if(g.earth(a.x,a.z)<1.6)break;d+=3}
    if(d>=74)continue;
    const k=.5+.5*sin(m*.786);
    outcrop(S,m,d+3.2*k,4.98+4*k,3+2.62*k,.81+1.56*k,1.24,m,warm);
   }
   S.finish();
  }
 }
 for(const obj of group.children)if(obj.material===material)drawn.push(obj);
 return cam=>{
  for(const obj of drawn){
   const {center,radius}=obj.geometry.boundingSphere;
   obj.visible=cam.position.distanceToSquared(center)<(radius+(mobile?413:873))**2;
  }
 };
}
