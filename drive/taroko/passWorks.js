import {edgePortal,frontages} from './eastWorks.js';
// Tunnel and avalanche-shelter sections rebuilt along the two existing game axes.
// No baked imagery. Centrelines and mapped portal limits: OSM contributors, ODbL.
// Lining sections, deck details, fixtures and lighting are illustrative.
import * as T from '../vendor/three.module.min.js';
import {mappedWorks} from './passSpans.js';
const {sin,cos,abs,min,max,floor,hypot,PI}=Math;
const passIds=['is-cross8_4591_7879','is-cross8_4237_4591','is-hehuan_0_14'];
export const isPass=r=>passIds.includes(r?.id);
export const upperMap=new Map();
for(const a of mappedWorks)for(let i=a.start;i<a.end;i++)upperMap.set(i,a);
export const upperSpan=(r,i)=>r.id===passIds[0]?upperMap.get(i):null;
export const alpine=r=>r.id===passIds[2];
export const jointId=passIds[0];
const clamp=t=>max(0,min(1,t));
const blend=t=>(t=clamp(t),t*t*(3-2*t));
export const endWidth=(w,left)=>3.65+(w-3.65)*blend(left/38);
export const lampPeriod=12;
const shades=new Map();
function col(c){
 let rgb=shades.get(c);
 if(!rgb){rgb=new T.Color(c).toArray();shades.set(c,rgb)}
 return rgb
}
export function sectionMesh(node,mats){
 const bins=mats.map(()=>({v:[],uv:[],c:[],idx:[]}));
 function quad(k,a,b,c,d,paint,ua=0,va=0,ub=1,vb=1){
  const q=bins[k],idx=q.v.length/3,t=col(paint);
  q.v.push(...a,...b,...c,...d);
  q.uv.push(ua,va,ub,va,ub,vb,ua,vb);
  q.c.push(...t,...t,...t,...t);
  q.idx.push(idx,idx+1,idx+2,idx,idx+2,idx+3)
 }
 // Extrude a cross-section between consecutive station frames. The shared
 // frame at each bend is important for steep gradients and hairpins.
 function band(k,a,b,l,h,r,H,color,L=l,R=r,va=h,vb=H){
  quad(k,a.pt(l,h),b.pt(L,h),b.pt(R,H),a.pt(r,H),color,a.m,va,b.m,vb)
 }
 function box(k,a,b,u,y,v,Y,c,U=u,V=v,seal=true){
  band(k,a,b,u,y,u,Y,c,U,U);
  band(k,a,b,u,Y,v,Y,c,U,V,u,v);
  band(k,a,b,v,Y,v,y,c,V,V);
  band(k,a,b,v,y,u,y,c,V,U,v,u);
  if(seal){
   quad(k,a.pt(u,y),a.pt(u,Y),a.pt(v,Y),a.pt(v,y),c,y,u,Y,v);
   quad(k,b.pt(V,y),b.pt(V,Y),b.pt(U,Y),b.pt(U,y),c,y,V,Y,U)
  }
 }
 function finish(){
  bins.forEach(({v,uv,c,idx},k)=>{
   if(!idx.length)return;
   const geo=new T.BufferGeometry();
   for(const [attr,a,n]of [['position',v,3],['uv',uv,2],['color',c,3]])geo.setAttribute(attr,new T.Float32BufferAttribute(a,n));
   geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,mats[k]);mesh.castShadow=k!==3;mesh.receiveShadow=k!==3;
   mesh.name=['清水混凝土','鍍鋅鋼板','隧道襯砌','反光標與燈具','洞體岩盤','谷園 ‧ 菱格擋土牆'][k];node.add(mesh)
  });
  return node
 }
 return {band,quad,box,finish}
}
function shade(k,U){
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:k===1?.39:.89,metalness:k===1?.52:0});
 if(k===3)return new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:new T.Color(2.95,2.95,2.95)});
 m.customProgramCacheKey=()=>('liwu-segment-5-'+k);
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader='varying vec2 twArc;varying vec3 twLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n twArc=uv;twLocal=position;');
  s.fragmentShader='varying vec2 twArc;varying vec3 twLocal;uniform sampler2D billow,grit,rockMap;uniform float wet;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 rp=twLocal.xz+twLocal.y*vec2(.48,.82);
    float lateral=texture2D(grit,rp*.25).r;
    float pore=texture2D(grit,rp*1.16).g;
    float fade=1.-smoothstep(.015,.25,length(fwidth(twArc)));
    float dark=texture2D(billow,twArc*vec2(.21,.025)+.014*lateral).r;
    float runoff=smoothstep(.57,.78,dark+.07*pore);
    float seamDist=abs(fract(twArc.x/5.85+.5)-.5)*5.85;
    float seam=(1.-smoothstep(.009,.024,seamDist))*fade;
    ${k===5?`
     // Recessed diamond joint pattern in a continuous wall. No floating plaques.
     vec2 cell=abs(fract(vec2(twArc.x+twArc.y,twArc.x-twArc.y)*1.62+.009*pore)-.5);
     float groove=max(cell.x,cell.y);
     float bed=smoothstep(.443,.498,groove);
     float lime=smoothstep(.25,.91,.37*dark+.36*pore+.47*lateral);
     float moss=smoothstep(.25,.91,runoff*.65+abs(twArc.y-.61)*.79);
     diffuseColor.rgb*=vec3(.58+.57*lime+.25*lateral-.12*bed*fade-.18*wet)*mix(vec3(1.),vec3(.47,.5,.34),moss);
     diffuseColor.rgb+=vec3(.04,.035,.027)*smoothstep(.3,.445,groove)*(1.-bed)*fade;
    `:k===4?`
     vec2 slope=vec2(rp.x-.72*rp.y,twLocal.y+.25*rp.x);
     vec3 strata=texture2D(rockMap,slope*.147).rgb;
     float vein=smoothstep(.40,.50,abs(fract(slope.y*.55+.43*lateral+.14*dark)-.5));
     diffuseColor.rgb*=vec3(.47+.35*lateral+.18*vein)+1.6*strata;
     diffuseColor.rgb*=1.-.26*wet;
    `:k===1?`
     diffuseColor.rgb*=(.84+.17*pore+.14*lateral-.12*runoff)*(1.-.12*wet);
    `:k===2?`
     float foot=1.-smoothstep(.28,1.33,twArc.y);
     float soot=smoothstep(2.5,5.6,twArc.y);
     float streak=texture2D(grit,twArc*vec2(.51,.042)+.017*pore).r;
     float bloom=smoothstep(.71,.9,.52*streak+.38*dark+.19*lateral);
     diffuseColor.rgb*=(.70+.27*pore+.33*lateral-.32*runoff-.42*seam)
         *(1.-.51*foot-.54*soot)*(1.-.12*wet);
     diffuseColor.rgb+=vec3(.19,.18,.158)*bloom;
    `:`
     float ties=length(abs(fract(twArc*vec2(.77,1.64)+.5)-.5));
     float dotPit=(1.-smoothstep(.019,.037,ties))*fade;
     diffuseColor.rgb*=(.73+.17*pore+.37*lateral+.10*dark-.22*runoff-.38*seam-.44*dotPit)*(1.-.29*wet);
    `}
    `)
   .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor-.14*wet-.075*runoff+.09*(lateral-.49),.2,.98);
   `)
   .replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec3 grain=mat3(viewMatrix)*vec3(pore-.5,.36*(dark-.47),lateral-.5);
     normal=normalize(normal+(grain-dot(normal,grain)*normal)*${k===4?'.52':k===1?'.055':'.153'}*fade);
   `);
  if(k===2)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    // Light patches share the longitudinal phase of the fixture geometry.
    float pool=max(0.,cos(twArc.x*.5235987756));
    float indirect=.29+.4*pool+.27*pow(pool,8.);
    float spill=.35+.65*exp(-.23*pow(abs(twArc.y-3.85),2.));
    vec3 sodium=vec3(.88,.50,.237);
    outgoingLight=outgoingLight*.39+diffuseColor.rgb*sodium*(indirect*spill+.085);
    #include <opaque_fragment>
  `);
 };
 return m
}
export function worksMaterials(U){return [0,1,2,3,4].map(k=>shade(k,U))}
export function guYuanMaterial(U){return shade(5,U)}
export function frame(p,v1,v2,w,m){
 const [x,y,z]=p;
 const dx=v2[0]-v1[0],dz=v2[2]-v1[2],len=hypot(dx,dz)||1,c=-dz/len,s=dx/len;
 return {x,y,z,w,m,c,s,pt:(o,h)=>[x+c*o,y+h,z+s*o]}
}
export function atRoad(r,i){
 const p=r.points;
 return frame(p[i],p[max(0,i-1)],p[min(p.length-1,i+1)],r.widths[i]*.5,r.dist[i])
}
export function tween(a,b,m){
 const t=(m-a.m)/(b.m-a.m),f=(q,v)=>q+(v-q)*t;
 const x=f(a.x,b.x),y=f(a.y,b.y),z=f(a.z,b.z),c=f(a.c,b.c),s=f(a.s,b.s),w=f(a.w,b.w);
 return {x,y,z,c,s,w,m,pt:(o,h)=>[x+c*o,y+h,z+s*o]}
}

const beamWidth=p=>p.w+1.02;
function lampBars(G,a,b,off,lampOn){
 const {box}=G;
 for(const d of [-1,1]){
  const f=p=>d*off(p);
  box(1,a,b,f(a)-.036,5.85,f(a)+.036,5.97,0x474b48,f(b)-.036,f(b)+.036,false);
  if(!lampOn)continue;
  const m=lampPeriod*floor((a.m+lampPeriod-.0001)/lampPeriod);if(m>=b.m)continue;
  const s=tween(a,b,m-.61),e=tween(a,b,m+.61),v=f(a);
  box(1,s,e,v-.156,5.688,v+.156,5.89,0x313a40);
  for(const off of [-.41,.41]){
   const lhs=tween(a,b,m+off-.044),rhs=tween(a,b,m+off+.044),u=f(lhs);
   const high=2.58+4.05*Math.sqrt(max(0,1-(u/beamWidth(lhs))**2))+.035;
   if(high>5.91)box(1,lhs,rhs,u-.034,5.88,u+.034,high,0x434642)
  }
  box(3,s,e,v-.121,5.66,v+.121,5.69,0xffba66)
 }
}
function apron(G,a,b,d){
 const {band,box}=G;
 const u=d*a.w,v=d*b.w;
 box(0,a,b,u,-.23,u+d*1.02,.205,0x958f7e,v,v+d*1.02,false);
 band(0,a,b,u,.20,u+d*.082,.228,0xe2dbbc,v,v+d*.082);
 const mid=12*floor((a.m+11.9999)/12);
 if(mid<b.m){
  const p=tween(a,b,mid-.079),q=tween(a,b,mid+.079);
  const s=d*(p.w+.068);
  box(3,p,q,s-.02,.219,s+.02,.271,0xd5903c)
 }
}
function gallery(G,a,b,s,side){
 const {band,box}=G;
 const special=s.start===8820,bright=special?0xb0afaa:0x958f82;
 const l=p=>-side*(p.w+.30),v=p=>side*(p.w+.60);
 box(0,a,b,l(a),-.52,l(a)-side*.86,6.57,bright,l(b),l(b)-side*.86,false);
 box(0,a,b,l(a)-side*1.27,6.11,v(a)+side*1.24,6.94,bright,l(b)-side*1.27,v(b)+side*1.24,true);
 box(0,a,b,v(a)-side*.57,5.62,v(a)+side*.7,6.12,0x807e74,v(b)-side*.57,v(b)+side*.7,false);
 if(special)box(4,a,b,l(a)-side*1.14,6.94,v(a)+side*.85,7.21,0x596540,l(b)-side*1.14,v(b)+side*.85,false);
 const spacing=special?4.18:6.12,mid=spacing*Math.ceil(a.m/spacing);
 if(mid<b.m){
  const c=tween(a,b,mid-.46),d=tween(a,b,mid+.46),u=v(c);
  box(0,c,d,u-side*.40,-.81,u+side*.52,5.97,bright);
  box(0,c,d,u-side*.49,-.25,u+side*.60,.83,0x635f55);
  const Steps=special?10:3;
  for(let j=0;j<Steps;j++){
   const p=j/Steps,q=(j+1)/Steps,Y=t=>3.34+2.7*sin(t*PI*.5),D=t=>u-side*(.38+2.29*(1-cos(t*PI*.5)));
   band(0,c,d,D(p),Y(p),D(q),Y(q),bright);
   band(0,c,d,D(q),Y(q)+.51,D(p),Y(p)+.51,bright);
   for(const h of [c,d])G.quad(0,h.pt(D(p),Y(p)),h.pt(D(q),Y(q)),h.pt(D(q),Y(q)+.51),h.pt(D(p),Y(p)+.51),bright)
  }
  if(special)box(0,c,d,l(c),5.74,u-side*1.53,6.12,bright,l(d),u-side*1.53);
  const inner=u-side*.415;
  band(1,c,d,inner,.87,inner,2.12,0x2b3031);
  for(let j=0;j<4;j++){
   const x=inner-side*.018,t=1.12+.246*j;
   G.quad(0,c.pt(x,t),c.pt(x,t+.119),d.pt(x,t-.101),d.pt(x,t-.221),0xeca923)
  }
 }
 for(const d of [-1,1])box(0,a,b,d*a.w,-.4,d*(a.w+.94),.186,bright,d*b.w,d*(b.w+.94),false);
 if(special)box(1,a,b,-.096,5.61,.096,5.77,0x474b48,-.096,.096,false)
}
export function tunnelPiece(G,a,b,span,entrance,exit,nearRock=true,side=1){
 if(span.kind==='gallery'){gallery(G,a,b,span,side);return}
 const {quad,band,box}=G;
 const urban=span.name==='嘉新路地下道',steps=urban?1:span.liwu&&frontages[span.id]?32:24;
 const shell=urban?0:2;
 const h=urban?5.92:2.58,top=6.63;
 const arc=j=>PI*j/steps;
 const dy=j=>h+(urban?0:(top-h)*sin(arc(j)));
 const u=(p,j)=>beamWidth(p)*cos(arc(j));
 const capY=j=>dy(j)+(urban?.82:.64*sin(arc(j)));
 const shellU=(p,j)=>u(p,j)+.64*cos(arc(j));
 const left=span.ms,right=span.me,light=!urban&&right-left>=45;
 for(let j=0;j<steps;j++){
  // Arch sheathing and a separate outer barrel. Geometry follows the changing road grade.
  band(shell,a,b,u(a,j),dy(j),u(a,j+1),dy(j+1),0x9e9d92,u(b,j),u(b,j+1),urban?0:dy(j),urban?8:dy(j+1));
  band(0,a,b,shellU(a,j),capY(j),shellU(a,j+1),capY(j+1),0x76736d,shellU(b,j),shellU(b,j+1));
 }
 for(const d of [-1,1]){
  const r=d*beamWidth(a),R=d*beamWidth(b);
  band(shell,a,b,r,-.37,r,h,0xc2c0ae,R,R);
  band(0,a,b,r+d*.64,-.4,r+d*.64,h,0x7d796c,R+d*.64,R+d*.64);
  apron(G,a,b,d);
  band(1,a,b,r-d*.034,.35,r-d*.034,.463,0x534e48,R-d*.034,R-d*.034);
  box(1,a,b,r-d*.11,1.12,r-d*.028,1.2,0x5d6261,R-d*.11,R-d*.028,false);
  band(0,a,b,r-d*.012,1.28,r-d*.012,1.33,0x9f8966,R-d*.012,R-d*.012);
  const m=12*floor((a.m+11.9999)/12);
  if(m<b.m){
   const x=tween(a,b,m-.047),y=tween(a,b,m+.047),k=d*(beamWidth(x)-.062);
   box(1,x,y,k,1.2,k-d*.061,1.55,0x414448);
   box(3,x,y,k-d*.063,1.265,k-d*.074,1.488,0xda9b42)
  }
 }
 if(light)lampBars(G,a,b,p=>p.w*.58,true);
 // Granular flank denoting the rock cut where the DTM cannot form an overhang.
 // Fade out exactly at the same rings as the collars. No cap crosses the bore.
 if(nearRock&&!urban){
  function rock(p,j){
   const phase=PI*j/12,blendIn=blend(min(p.m-left,right-p.m)/6.5),shape=.57*sin(1.13*p.m+j*3.49)+.36*sin(.41*p.m-j*.39);
   const rim=cos(phase)*(beamWidth(p)+.64+blendIn*(2.6+shape+2.41*abs(cos(phase))));
   const edge=sin(phase);
   const y=h+edge*(top-h+.64+blendIn*(3.75+1.5*shape));
   return p.pt(rim,y)
  }
  for(let j=0;j<12;j++)quad(4,rock(a,j),rock(b,j),rock(b,j+1),rock(a,j+1),0x77766b,a.m,j,b.m,j+1);
  for(const [d,j]of [[1,0],[-1,12]]){
   const base=p=>p.pt(d*(beamWidth(p)+.64+6.2*blend(min(p.m-left,right-p.m)/6.5)),-2.36);
   quad(4,rock(a,j),rock(b,j),base(b),base(a),0x706e65,a.m,2,b.m,-2)
  }
 }
 for(const [p,sign,show] of [[a,-1,entrance],[b,1,exit]]){
  if(!show)continue;
  if(sign===-1&&span.liwu&&frontages[span.id]){edgePortal(G,a,b,span);continue}
  const deep=tween(a,b,p.m+.46*sign),back=tween(a,b,p.m-1.18*sign);
  // Recessed inner ring, deep return, and full closure between the two shells.
  const ring=(q,i,k)=>q.pt(u(q,i)+k*cos(arc(i)),dy(i)+k*(urban?1:sin(arc(i))));
  for(let j=0;j<steps;j++){
   for(const [A,B,k,K,tint]of [[p,deep,0,0,0x989687],[deep,deep,0,.24,0xbbb7a9],[deep,deep,.24,.31,0x6f6e68],[deep,deep,.31,1.08,0xb4b1a3],[deep,back,1.08,1.08,0x86867b],[back,back,1.08,.64,0x77766b]]){
    quad(0,ring(A,j,k),ring(A,j+1,k),ring(B,j+1,K),ring(B,j,K),tint,j,k+(A===p?.46:0),j+1,K+(B===back?1.64:0))
   }
  }
  for(const d of [-1,1]){
   const r=d*beamWidth(p);
   box(0,back,deep,r,-.7,r+d*1.08,h,0xa8a699,d*beamWidth(deep),d*(beamWidth(deep)+1.08));
   box(0,back,deep,r+d*.77,-.61,r+d*1.54,h+.083,0x989585);
   box(1,back,deep,r+d*.02,-.14,r+d*.12,1.33,0x474747);
   const face=tween(a,b,p.m+.472*sign),base=r+d*.06;
   quad(1,face.pt(base,.24),face.pt(base+d*.57,.24),face.pt(base+d*.57,1.88),face.pt(base,1.88),0x292f2d);
   for(let j=0;j<4;j++){
    const y=.33+j*.364,t=tween(a,b,p.m+.489*sign);
    quad(0,t.pt(base,y),t.pt(base+d*.57,y+.2),t.pt(base+d*.57,y+.36),t.pt(base,y+.16),0xf0ad31)
   }
  }
 }
}

export function portalSign(group,span,a,b,forward=true){
 if(!span.name||span.name==='中部橫貫公路'||span.kind==='gallery'||span.name==='嘉新路地下道'||typeof document==='undefined')return;
 const cv=document.createElement('canvas');cv.width=512;cv.height=96;
 const ctx=cv.getContext('2d');
 ctx.fillStyle='#3a4441';ctx.fillRect(0,0,512,96);
 ctx.strokeStyle='#acac99';ctx.lineWidth=4;ctx.strokeRect(4,4,504,88);
 ctx.fillStyle='#f3e8c3';ctx.font='bold 60px serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(Array.from(span.name).join(' '),256,51,481);
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 const plaque=new T.Mesh(new T.PlaneGeometry(2.84,.532),new T.MeshStandardMaterial({map,roughness:.74}));
 const at=d=>tween(a,b,forward?a.m-d:b.m+d);
 const special=forward&&span.liwu&&frontages[span.id],py=special?special.cap-.92:7.04;
 if(special?.plain){map.dispose();plaque.geometry.dispose();plaque.material.dispose();return}
 plaque.userData.localSign=true;plaque.name=span.name;plaque.position.set(...at(.51).pt(0,py));plaque.lookAt(...at(1.08).pt(0,py));
 group.add(plaque)
}
export function freeWorks(group){
 group.removeFromParent();
 for(const o of group.children){
  if(o.userData.saddle){o.dispose();continue}
  o.geometry?.dispose();
  if(o.userData.localSign){o.material.map.dispose();o.material.dispose()}
 }
}
export function tarokoWorks(parent,g,U){
 const mats=worksMaterials(U),cache=new Map(),sections=[];
 const r={points:g.route,widths:g.widths,dist:g.stations};
 const frameAt=i=>{let p=cache.get(i);if(!p){p=atRoad(r,i);cache.set(i,p)}return p};
 for(const span of [...g.tunnels,...g.galleries]){
  const {start,end}=span,ms=g.stations[start],me=g.stations[end];
  const spec={...span,ms,me,kind:span.openSide?'gallery':'bore'};
  for(let first=start;first<end;first+=52){
   const last=min(end,first+52),p=frameAt((first+last)>>1);
   sections.push({first,last,spec,x:p.x,z:p.z})
  }
 }
 function build({first,last,spec}){
  const group=new T.Group();group.name='花蓮・'+spec.name;parent.add(group);
  const G=sectionMesh(group,mats);
  for(let i=first;i<last;i++){
   const a=frameAt(i),b=frameAt(i+1);
   tunnelPiece(G,a,b,spec,i===spec.start,i===spec.end-1,true,spec.openSide);
   if(i===spec.start)portalSign(group,spec,a,b);
   if(i===spec.end-1)portalSign(group,spec,a,b,false)
  }
  G.finish();return group
 }
 let prevX=Infinity,prevZ=Infinity;
 function update(cam){
  const {x,z}=cam.position;
  if((x-prevX)**2+(z-prevZ)**2<324)return;
  prevX=x;prevZ=z;
  for(const s of sections){
   const d=(x-s.x)**2+(z-s.z)**2;
   if(d<1370**2){if(!s.group)s.group=build(s);s.group.visible=true}
   else if(s.group){
    s.group.visible=false;
    if(d>1850**2){freeWorks(s.group);s.group=null}
   }
  }
 }
 update.build=build;update.sections=sections;
 return update
}
