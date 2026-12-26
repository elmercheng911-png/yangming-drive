// Paved Provincial Highway 8 and 14A only. Preserve the raw cross-sections,
// steering, camera and physics. Separate lead-in strips at the Tianxiang seam.
import * as T from '../vendor/three.module.min.js';
import {decorateRidge,saddleRoof,otherBore,fork,west,east,climb,dayulingDirections} from './passJunction.js';
import {coatRoad} from '../miyagi/game/roadOptics.js';
import {sectionMesh,worksMaterials,atRoad,tween,upperSpan,tunnelPiece,alpine,endWidth,jointId,frame,portalSign} from './passWorks.js';
const {min,max,ceil,floor,sin,cos,abs,hypot}=Math;
function mountainAsphalt(U){
 const deep=globalThis.document?.documentElement?.hasAttribute('data-rtx-route');
 const m=deep?new T.MeshPhysicalMaterial({side:T.DoubleSide,clearcoat:1}):new T.MeshStandardMaterial({side:T.DoubleSide});
 m.customProgramCacheKey=()=>deep?'liwu-tar-rt-2':'liwu-tar-2';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader='attribute vec4 crossSection;attribute vec3 segmentData;varying vec4 xRoad;varying vec3 roadSpec,roadPosition;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroadPosition=position;xRoad=crossSection;roadSpec=segmentData;');
  s.fragmentShader='varying vec4 xRoad;varying vec3 roadSpec,roadPosition;uniform sampler2D grit,tar,mirrorMap;uniform mat4 mirrorVP;uniform float wet,snow,rain,mirrorOn,clockT;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`
   #include <color_fragment>
   float lateral=xRoad.x,mile=xRoad.y,inside=xRoad.z-abs(lateral),bore=clamp(xRoad.w,0.,1.);
   float overpass=roadSpec.x,inner=roadSpec.y,joint=roadSpec.z;
   vec2 cell=vec2(lateral,mile);
   float soft=max(.002,min(1.7,fwidth(lateral)*.58)),v=max(.004,min(.95,fwidth(mile)*.52));
   float closeStone=1.-smoothstep(.029,.36,max(v,soft));
   vec3 fine=texture2D(grit,roadPosition.xz*.31).rgb;
   vec3 mottled=texture2D(grit,roadPosition.xz*.036).rgb;
   vec3 aggregate=texture2D(tar,roadPosition.xz*mat2(.214,.145,-.145,.214)).rgb;
   float chip=texture2D(tar,roadPosition.xz*.54).g;
   float relief=aggregate.r-.11;
   float stipple=texture2D(grit,cell*vec2(.136,.041)).g-.48;
   float heightBand=smoothstep(1200.,2670.,roadPosition.y);
   float trackDev=abs(abs(abs(lateral)-.5*xRoad.z)-.735+.056*stipple);
   float path=1.-smoothstep(.05,.41,trackDev);
   float shine=path*path;
   float margin=1.-smoothstep(.0,.40+.44*mottled.g,inside+.05*stipple);
   float segment=floor((mile+3.7)/17.1);
   float repeatId=fract(sin(mod(segment,937.)*76.33)*735.73);
   vec2 delta=abs(vec2(lateral-1.91*sin(segment*.76),mile+3.7-(segment+.5)*17.1));
   float cut=max(delta.x-.43-1.03*repeatId,delta.y-1.21-2.61*repeatId)+.046*stipple;
   float repair=(1.-smoothstep(-v,v,cut))*step(.59,repeatId)*(1.-bore);
   float lineCrack=1.-smoothstep(.004,.023+soft,abs(inside-.86-.52*mottled.b-.16*stipple-.041*fine.g));
   float pitch=step(.51,mottled.g)*closeStone*lineCrack;
   float skin=(.093+.35*relief+.15*(chip-.11)*closeStone)
    *(.95+.105*mottled.r+.115*stipple+.068*heightBand-.126*path-.23*repair-.42*pitch);
   vec3 blacktop=mix(vec3(.989,.992,1.)*max(.017,skin),vec3(.128,.114,.09),margin*(1.-bore)*(.24+.33*mottled.g));
   float post=abs(joint+.014*lateral);
   float jointMix=overpass*(1.-smoothstep(.049,.087+v,post))*closeStone;
   float tooth=smoothstep(.019,.032,post)*(1.-smoothstep(.039,.057,post));
   blacktop=mix(blacktop,vec3(.015+.12*tooth),jointMix);
   float scuff=(fine.b-.5)*.017*closeStone;
   float outer=abs(inside-.36+scuff);
   float yellow=abs(abs(lateral)-.122+scuff);
   float white=clamp((.064+soft-outer)/(2.*soft),0.,min(1.,.064/soft));
   float divider=clamp((.059+soft-yellow)/(2.*soft),0.,min(1.,.059/soft));
   float intact=clamp(.95-.16*path+.26*(fine.b-.54)-.61*jointMix-.18*pitch-.08*heightBand,.13,1.);
   float paint=max(white,divider)*intact*inner;
   vec3 tone=mix(vec3(.78,.77,.70),vec3(.91,.55,.095),step(white,divider));
   blacktop=mix(blacktop,tone*(.87+.44*relief+.26*(fine.r-.46)),paint);
   float puddle=smoothstep(.31,.84,.56*mottled.b+.33*stipple+.37*shine+.13*margin);
   float saturation=wet*(.66+.34*puddle)*(1.-.91*bore);
   float frost=clamp((snow*1.45-.25-.39*path+.33*margin+.14*stipple)*(1.-bore),0.,.975);
   diffuseColor.rgb=mix(blacktop*(1.-.42*saturation)*(1.-.28*bore),vec3(.84,.89,.96)*(.92+.18*fine.g),frost);
   float bumps=.005*relief+.002*(chip-.11)*closeStone-.004*path-.003*jointMix-.003*pitch+.0016*repair;
  `)
  .replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(mix(.84-.133*shine-.11*paint-.15*jointMix+.14*(fine.b-.5),.49-.27*puddle,saturation)+.19*frost,.18,.96);
  `)
  .replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 ad=-dFdx(vViewPosition),bd=-dFdy(vViewPosition);
   vec3 tangentA=cross(bd,normal),tangentB=cross(normal,ad);
   float detRoad=dot(ad,tangentA);
   vec3 gradient=(tangentA*dFdx(bumps)+tangentB*dFdy(bumps))*sign(detRoad)/max(1.e-9,abs(detRoad));
   normal=normalize(normal-gradient*inversesqrt(1.+23.*dot(gradient,gradient))*(1.-.64*paint)*(1.-.87*frost)*(1.-.72*puddle*saturation));
  `)
  .replace('#include <opaque_fragment>',`
   float falloff=.28+.62*pow(max(0.,cos(mile*.5235988)),3.);
   outgoingLight+=bore*(diffuseColor.rgb*(.26+falloff*vec3(.84,.49,.28))+vec3(.023,.014,.008)*falloff);
   #include <opaque_fragment>
  `);
  if(deep)coatRoad(s,{point:'roadPosition',grain:'fine',lane:'path',polish:'shine',paint:'paint',pool:'puddle',water:'saturation',frost:'frost',cover:'bore',paved:'1.'})
 };
 return m
}
export function passKit(U){return {deck:mountainAsphalt(U),materials:worksMaterials(U),U}}
function curb(G,a,b,d,bridge){
 const {band,box}=G,A=d*a.w,B=d*b.w;
 band(0,a,b,A,.011,A+d*.74,-.028,0x948f82,B,B+d*.74);
 band(0,a,b,A+d*.74,-.028,A+d*(bridge?.74:1.39),bridge?-.64:-1.56,0x746e60,B+d*.74,B+d*(bridge?.74:1.39));
 if(bridge){
  box(0,a,b,A+d*.17,-.18,A+d*.59,.71,0xb3b0a6,B+d*.17,B+d*.59,false);
  box(0,a,b,A+d*.12,.71,A+d*.64,.805,0xcecabe,B+d*.12,B+d*.64,false);
  box(1,a,b,A+d*.32,1.04,A+d*.426,1.141,0x818784,B+d*.32,B+d*.426,false);
  for(let m=ceil(a.m/2.38)*2.38;m<b.m;m+=2.38){
   const p=tween(a,b,m-.065),q=tween(a,b,m+.065),u=d*(p.w+.37);
   box(1,p,q,u-.061,.79,u+.061,1.07,0x858b89)
  }
 }
}
function shoulder(G,a,b,d,alpine){
 const {band,box}=G,drift=alpine?.01:0,U=d*a.w,V=d*b.w;
 const metal=alpine?0x979c97:0x868d89;
 // Curved shoulders take the actual road normals. Posts are on a metre grid
 // instead of per spline vertex, which changes density through tight bends.
 const ys=[.48,.506,.561,.636,.697,.743,.803,.831],offset=[.243,.195,.151,.204,.24,.16,.184,.232];
 for(let j=0;j<ys.length-1;j++)band(1,a,b,U+d*offset[j],ys[j]+drift,U+d*offset[j+1],ys[j+1]+drift,j===3?0x696f6f:metal,V+d*offset[j],V+d*offset[j+1]);
 for(let j=ceil(a.m/3.84);j*3.84<b.m;j++){
  const m=j*3.84,p=tween(a,b,m-.059),q=tween(a,b,m+.059),u=d*(p.w+.30);
  box(1,p,q,u-.064,-.14,u+.064,.818,0x666a67);
  box(1,p,q,u-d*.127,.593,u,.727,0x606565);
  if(j%3===0){
   box(1,p,q,u-.053,.806,u+.053,1.07,0xb6b6ac);
   box(3,p,q,u-.054,.917,u+.054,1.049,0xbd6425)
  }
 }
}

function station(r,i){
 let q=atRoad(r,i);
 if(r.id===jointId&&i===r.points.length-1){
  // Final chord of the adjoining 3.84 m Taroko strip, reversed into the
  // incoming frame. Both regions meet at the same full-width cross-section.
  q=frame(r.points[i],[0,0,0],[-.3154296875,0,3.837402344],q.w,q.m)
 }
 if(r.lead===-1){
  q.w=endWidth(q.w,q.m);
  if(i===0)q=frame(r.points[0],[0,0,0],[-.3154296875,0,3.837402344],q.w,q.m)
 }
 if(r.lead===1&&i===0)q=frame(r.points[0],[0,0,0],[.3154296875,0,-3.837402344],q.w,q.m);
 return q
}
export function passSector(parent,sec,mats,g){
 const {road:r,first,last}=sec;
 const node=new T.Group(),G=sectionMesh(node,mats.materials);
 node.name='台灣東部・'+(r.ref||'天祥接續');
 parent.add(node);
 const crowns=[],vertices=[],track=[],extra=[],idx=[];
 let a=station(r,first);
 const slopeSide=(p,d)=>{
  const [x,,z]=p.pt((p.w+14)*d,0);
  const h=g?.ground?.(x,z);
  return Number.isFinite(h)?h-p.y:-1
 };
 const length=r.dist.at(-1);
 for(let i=first;i<last;i++){
  const b=station(r,i+1),hehuan=r.id===west&&i>=otherBore.start&&i<otherBore.end;
  const span=hehuan?otherBore:upperSpan(r,i);
  if(r.id===east&&a.m<=11.8&&b.m>11.8)dayulingDirections(node,G,a,b);
  const gallery=span?.kind==='gallery',tube=span?.kind==='bore',bridge=span?.kind==='bridge';
  const start=span?r.dist[span.start]:0,end=span?r.dist[span.end]:0;
  const open=!r.lead&&(a.m<9||length-a.m<9||alpine(r)&&length-b.m<77||r.id===jointId&&length-a.m<83||r.id===fork||r.id===east&&a.m<17);
  const mark=p=>r.lead||r.id===jointId&&p.m>length-30?1:min(1,max(0,(min(p.m,length-p.m)-7)/6));
  // Symmetric geometry in both directions. Never float a separate painted
  // strip over a graded bend. Apply lane markings in the wearing course.
  const firstVertex=vertices.length/3;
  for(const p of [a,b]){
   const h=gallery?.62:tube?min(1,max(.23,min(p.m-start,end-p.m)/5)):0;
   const joint=bridge?min(p.m-start,end-p.m):100;
   for(const d of [-1,0,1]){
    // At the outer edge of the existing T, fill in the paved apron from
    // the original control points. No widening of the lane, nor road graph edits.
    const extraPave=r.id===fork&&d===-1&&p.m>1&&p.m<length-1?2.12:0;
    vertices.push(...p.pt(d*(p.w+extraPave),.045));
    track.push(d*p.w,p.m,p.w,h);extra.push(bridge?1:0,mark(p),joint)
   }
  }
  for(let j=0;j<2;j++){
   const k=firstVertex+j;
   idx.push(k,k+1,k+3,k+3,k+1,k+4)
  }
  if(tube||gallery){
   const spec={...span,ms:start,me:end};
   // Use the downhill side of the existing cut for an avalanche gallery.
   // Existing two mapped avalanche galleries share the same valley side.
   // MOI 20m DTM at both 30 m offsets was lower on the negative side at 44/44 samples.
   const openSide=gallery?-1:1;
   tunnelPiece(G,a,b,spec,i===span.start,i===span.end-1,!hehuan,openSide);
   if(hehuan)saddleRoof(G,a,b,i,crowns);
   if(gallery)shoulder(G,a,b,openSide,false);
   if(tube&&i===span.start&&upperSpan(r,i-1)?.kind!=='gallery')portalSign(node,spec,a,b);
   if(tube&&i===span.end-1&&upperSpan(r,i+1)?.kind!=='gallery')portalSign(node,spec,a,b,false);
   a=b;
   continue;
  }
  if(bridge){
   G.box(0,a,b,-a.w-.72,-.67,a.w+.72,-.041,0x908d83,-b.w-.72,b.w+.72,false);
   for(const d of [-1,1])G.box(0,a,b,d*(a.w-.98),-1.14,d*(a.w-.48),-.66,0x807d73,d*(b.w-.98),d*(b.w-.48),false)
  }
  for(const d of [-1,1]){
   const apron=alpine(r)&&(length-b.m<77||a.m<12)||r.id===fork||r.id===east&&a.m<12;
   if(!apron)curb(G,a,b,d,bridge);
   if(!bridge&&!open&&!r.lead&&a.y>290&&a.w<6){
    const rise=slopeSide(a,d);
    if(rise>1.65){
     const h=min(1.34,.52+rise*.055);
     G.box(0,a,b,d*(a.w+.2),-.51,d*(a.w+.85),h,0x7c7b70,d*(b.w+.2),d*(b.w+.85));
     G.box(0,a,b,d*(a.w+.162),h,d*(a.w+.89),h+.10,0x989787,d*(b.w+.162),d*(b.w+.89));
     G.band(0,a,b,d*(a.w+.196),.192,d*(a.w+.196),.229,0x534e43,d*(b.w+.196),d*(b.w+.196))
    }else shoulder(G,a,b,d,alpine(r))
   }
  }
  a=b
 }
 const pavement=new T.BufferGeometry();
 pavement.setIndex(idx);
 for(const [name,arr,n]of [['position',vertices,3],['crossSection',track,4],['segmentData',extra,3]])pavement.setAttribute(name,new T.Float32BufferAttribute(arr,n));
 pavement.computeVertexNormals();pavement.computeBoundingSphere();
 const slab=new T.Mesh(pavement,mats.deck);slab.receiveShadow=true;slab.name='台8・台14甲 山區瀝青面';node.add(slab);
 G.finish();decorateRidge(node,crowns,mats.U);
 return node
}
