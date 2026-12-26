// Local profiles for existing kerbs, median beds and beams. The graph's start/end
// sample numbers are authoritative (two names contain superseded end points).
import * as T from '../vendor/three.module.min.js';
import {walkRanges} from './loopFootways.js';
import {mobile} from '../mobile.js';
const ranges={tpe:[1653,2964],coast:[12,31879],taroko:[0,4823]};
export function loopBounds(g){
 const a=ranges[g.id];
 return a&&g.route.length>a[1]?a:null;
}
const {max,min,floor}=Math;
const colors=new Map();
function ink(hex){
 if(!colors.has(hex))colors.set(hex,new T.Color(hex));
 return colors.get(hex);
}
// The same materials are reused by all loaded cells. Materials carry no new
// image files. The edge texture coordinates are distance and profile offset.
function roadEdgeMaterial(U){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.87});
 mat.name='環島 · 路緣、排水及折板';
 mat.customProgramCacheKey=()=> 'loop-edge-20261226-v4';
 mat.onBeforeCompile=p=>{
  Object.assign(p.uniforms,U);
  p.vertexShader='attribute vec3 edgeU; varying vec3 vRoadKit;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRoadKit=edgeU;');
  p.fragmentShader='varying vec3 vRoadKit;uniform sampler2D grit,billow;uniform float wet,snow;\n'+p.fragmentShader
   .replace('#include <map_fragment>','#include <map_fragment>\n'
    +'vec2 rk=vRoadKit.xy; float surf=vRoadKit.z;'
    +'vec3 dustRK=texture2D(grit,rk*vec2(.57,.69)).rgb;'
    +'vec3 ageRK=texture2D(billow,rk*vec2(.095,.35)).rgb;'
    +'float chipRK=clamp(.55*dustRK.r+.52*ageRK.g,.0,1.);'
    +'float nearRK=1.-smoothstep(.032,.16,max(fwidth(rk.x),fwidth(rk.y)));'
    +'float metalRK=step(.5,surf)*(1.-step(1.5,surf));'
    +'float pavementRK=step(1.5,surf)*(1.-step(2.5,surf));'
    +'float concreteRK=1.-metalRK;'
    +'float seamRK=abs(fract(rk.x*.80+.002*dustRK.r)-.5);'
    +'float alongRK=abs(fract(rk.y*2.4+.003*dustRK.g)-.5);'
    +'float grainRK=1.-smoothstep(.002,.013+fwidth(rk.x)*.5,min(seamRK,mix(1.,alongRK,pavementRK)));'
    +'float dampRK=(.58+.42*ageRK.g)*wet;'
    +'float stainRK=smoothstep(.45,.79,ageRK.r*.56+dustRK.b*.26+ageRK.g*.18);'
    +'float cutRK=1.-nearRK*grainRK*concreteRK*.33;'
    +'diffuseColor.rgb*=mix(.72+.49*chipRK,.81+.37*chipRK,metalRK)*cutRK;'
    // Narrow runoff stains track gravity. Deposits collect at the curb toe
    // and along joints, while the sunlit bevel keeps its polished highlight.
    +'vec3 dripRK=texture2D(billow,rk*vec2(.36,.064)+dustRK.rg*.015).rgb;'
    +'vec3 granRK=texture2D(grit,rk*vec2(1.28,1.71)+ageRK.gb*.05).rgb;'
    +'float rimRK=1.-smoothstep(.009,.11+.056*granRK.r,seamRK);'
    +'float sedimentRK=smoothstep(.29,.71,.52*dripRK.g+.31*granRK.g+.22*ageRK.b+.095*rimRK);'
    +'float poresRK=smoothstep(.24,.59,granRK.b+.12*granRK.g);'
    +'float panelRK=fract(sin(mod(floor(rk.x*.80+.5),372.)*71.729)*1624.29);'
    +'float oxideRK=nearRK*clamp(.53+.48*poresRK+.18*granRK.r-.23*rimRK,.33,1.21)+(1.-nearRK);'
    +'float limeRK=clamp(.86+.21*panelRK-.28*sedimentRK-.15*stainRK-.18*rimRK*nearRK-.21*dampRK,.36,1.06);'
    +'float mossRK=smoothstep(.43,.78,.46*dripRK.r+.23*ageRK.g+.24*dustRK.g+.19*rimRK);'
    +'diffuseColor.rgb*=mix(1.,limeRK*oxideRK,concreteRK);'
    +'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.064,.029),concreteRK*.53*mossRK*sedimentRK);'
    +'diffuseColor.rgb*=1.-metalRK*(.12*stainRK+.06*sedimentRK);'
    +'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.73,.72),snow*.51);')
   .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(.89,.43,metalRK)+.15*(dustRK.b-.48)-.21*dampRK,.24,.96);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=.58*metalRK;');
 };
 return mat;
}
export function loopVerge(g,kit,U){
 const bounds=loopBounds(g);
 if(!bounds||mobile)return ()=>null;
 const [first,last]=bounds,mat=roadEdgeMaterial(U);
 const {s,w,at}=kit;
 const sidewalks=new Int8Array(g.route.length).fill(-1);
 for(const [start,end,flag] of walkRanges[g.id])sidewalks.fill(flag,start,end);
 return (lo,count)=>{
  if(lo>=last||lo+count<=first)return null;
  const v=[],u=[],color=[],idx=[];
  // Profile coordinates are relative to asphalt *edges*, except the divider.
  // Adjacent panels share station normals even on radius changes and transitions.
  function strip(i,sign,list,divider=false,from=s[i],to=s[i+1]){
   if(i<first||i>=last||to-from<.004)return;
   const width=m=>divider?0:.5*(w[i]+(w[i+1]-w[i])*(m-s[i])/(s[i+1]-s[i]));
   const a=width(from),b=width(to);
   let A,B;
   for(let k=0;k<list.length;k++){
    const [x,y,c,type=0]=list[k];
    const C=at(from,sign*(a+x),y),D=at(to,sign*(b+x),y);
    if(k){
     const n=v.length/3,tint=ink(c);
     v.push(A.x,A.y,A.z,C.x,C.y,C.z,D.x,D.y,D.z,B.x,B.y,B.z);
     for(let j=0;j<4;j++)color.push(tint.r,tint.g,tint.b);
     const [X,Y]=list[k-1];
     u.push(from,X+Y,type,from,x+y,type,to,x+y,type,to,X+Y,type);
     if(sign>0)idx.push(n,n+1,n+2,n,n+2,n+3);else idx.push(n,n+2,n+1,n,n+3,n+2);
    }
    A=C;B=D;
   }
  }
  function kerb(i,sign,east){
   if(sidewalks[i]===0){
    // A missing sidewalk tag is unknown. An explicit "no" gets only a
    // shoulder apron, not a raised pedestrian platform. No change to physics.
    const span=east?1.375:1.95;
    strip(i,sign,[[-.101,.048],[.058,.052,0x696961],[.19,.045,0x5c5d58],[span,-.008,0x706d63],[span,-.25,0x726f67]]);
    return;
   }
   const top=east?.162:.137,end=east?1.375:1.95;
   // The trough is outside the model's main riding strip, with both lips
   // above the true wearing surface (road spline + 45 mm).
   strip(i,sign,[
    [-.36,.049],[-.316,.053,0x77766e],[-.188,.049,0x777770],[-.139,.052,0x696861],
    [-.106,.055,0x434642],[-.086,.061,0x61605a],[-.086,top+.004,0x97988f],
    [-.064,top+.026,0xc3c1ae],[.115,top+.026,0xbab7a6],[.132,top+.015,0x8a877f],
    [.149,top+.01,0x666761],[end,top+.01,east?0xa7a59b:0xa39e94,sidewalks[i]===1?2:0],
    [end,-.23,0x868179]
   ]);
   // Coast: follow the pre-existing grate period and phase of tar.js. No
   // survey is implied. On the two urban connectors follow the same design
   // only inside continuous, raised curb runs, never across a driveway.
   const pitch=19.2;
   let j=Math.ceil((s[i]+4-.355)/pitch);
   for(let centre=j*pitch-4;centre<s[i+1]+.355;centre+=pitch){
    const slab=(a,b,x,y,top,c)=>strip(i,sign,[[x,top],[y,top,c,1]],false,max(s[i],a+centre),min(s[i+1],b+centre));
    slab(-.355,.355,-.416,-.103,.057,0x494c49);
    slab(-.318,.318,-.395,-.129,.06,0x202525);
    for(let t=-.31;t<.319;t+=.071)slab(t,t+.024,-.397,-.127,.064,0x737570);
   }
  }
  function folded(i,sign){
   // Two corrugations, a returned lip, darker web and overlap strap share
   // the original post line (240 mm out from the edge).
   strip(i,sign,[
    [.19,.56],[.174,.584,0x616966,1],[.112,.624,0x919b9c,1],
    [.11,.652,0xadb6b4,1],[.175,.697,0x737c7e,1],
    [.175,.728,0x626d6e,1],[.107,.774,0x858e90,1],
    [.107,.807,0xacb3af,1],[.171,.841,0xc3c9c1,1],
    [.195,.845,0x909794,1]
   ]);
   const end=min(s[i+1],s[i]+.084);
   strip(i,sign,[[.099,.59],[.099,.829,0x798382,1]],false,s[i],end);
   for(const z of [.647,.788])strip(i,sign,[[.092,z-.013],[.086,z,0x565d5f,1],[.092,z+.014,0xb3b9b6,1]],false,s[i]+.025,min(s[i]+.056,end));
  }
  function median(i,sign,east,high=false){
   const a=east?.725:.595,b=high?.758:(east?.257:.276);
   strip(i,sign,[
    [a+.25,.049],[a+.156,.052,0x747471],[a+.084,.05,0x474945],
    [a+.063,.067,0x454847],[a+.005,.104,0x81817a],[a+.005,b-.031,high?0x919288:0xa09d92],
    [a-.004,b-.008,0xb1b0a6],[a-.06,b-.008,0xbdbab1]
   ],true);
  }
  function bridge(i,sign,east){
   const a=east?.47:.27,deck=east?.251:.581;
   strip(i,sign,[
    [-.30,.049],[-.13,.054,0x8a877b],[-.089,.053,0x565854],
    [-.088,.066,0x494d49],[-.075,.085,0x72736c],
    [-.075,deck-.034,0x97968d],[-.052,deck-.01,0xb7b4a7],
    [a,deck-.01,0xa09f94]
   ]);
  }
  function finish(node){
   if(!idx.length)return;
   const geo=new T.BufferGeometry();
   for(const [key,value]of [['position',v],['color',color],['edgeU',u]])
    geo.setAttribute(key,new T.Float32BufferAttribute(value,3));
   geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,mat);mesh.name='環島 · 分段路緣';mesh.receiveShadow=true;
   mesh.dispose=()=>geo.dispose();node.add(mesh);
  }
  return {includes:i=>i>=first&&i<last,sidewalks,kerb,folded,median,bridge,finish};
 };
}

