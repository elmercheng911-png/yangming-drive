import * as T from '../vendor/three.module.min.js';
// Each patch follows the exact road triangles projected onto a horizontal
// plane. The banks occlude the free surface and water level responds to rain.
// No water texture or puddle decal taken from reference photographs.
export function basinMaterial(U,g){
 const mat=new T.MeshStandardMaterial({color:0x55412b,metalness:0,roughness:.135});
 const splash=new T.Vector4(0,0,-99,0);g.liufen.splash=splash;
 mat.customProgramCacheKey=()=>'liufen-water-3';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U,{splashLF:{value:splash}});
  s.vertexShader='attribute vec2 basinLF;varying vec3 pointLF;varying vec2 bedLF;uniform float wet;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.y+=.022*wet;
   pointLF=transformed;
   bedLF=vec2(transformed.y-basinLF.x,basinLF.y);
  `);
  s.fragmentShader=`
   uniform float wet,snow,rain,mirrorOn,clockT;
   uniform vec4 splashLF;
   uniform sampler2D mirrorMap,grit;
   uniform mat4 mirrorVP;
   varying vec3 pointLF;
   varying vec2 bedLF;
   vec2 rippleLF(vec2 p){
     vec2 grid=floor(p);
     vec2 h=fract(sin(vec2(dot(grid,vec2(73.8,13.1)),dot(grid,vec2(23.3,47.5))))*437.37);
     float phase=fract(clockT*1.67+h.x*16.);
     vec2 v=fract(p)-.28-.44*h;
     float r=length(v);
     return v/(.02+r)*cos(90.*(r-phase*.265))*exp(-42.*abs(r-phase*.265))*(1.-phase);
   }
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 pLF=pointLF.xz;
   vec3 grainLF=texture2D(grit,pLF*.74).rgb;
   float depthLF=bedLF.x-.0015+(grainLF.b-.5)*.005;
   float edgeLF=smoothstep(.001,.036,depthLF);
   if(depthLF<=0.||bedLF.y<.095||snow>.38)discard;
   vec3 wetSandLF=mix(vec3(.081,.045,.021),vec3(.145,.082,.038),grainLF.r);
   diffuseColor.rgb=mix(wetSandLF,vec3(.067,.044,.023),edgeLF)*(.81+.23*grainLF.g);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.65,.66),smoothstep(.1,.38,snow));
   vec2 fromLF=pLF-splashLF.xy;
   float distLF=length(fromLF),ageLF=max(0.,clockT-splashLF.z);
   vec2 wavesLF=fromLF/(.015+distLF)*sin(39.*(distLF-ageLF*1.9))*splashLF.w*
       exp(-7.4*abs(distLF-ageLF*1.9)-3.1*ageLF);
   wavesLF+=rain*.34*(rippleLF(pLF*2.2)+rippleLF(pLF*3.9+2.41));
   vec2 tiltLF=((grainLF.rg-.5)*.007+.085*wavesLF)*edgeLF;
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   normal=normalize(mat3(viewMatrix)*vec3(tiltLF.x,1.,tiltLF.y));
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(.41,.096+.046*rain,edgeLF);
  `).replace('#include <opaque_fragment>',`
   float incidenceLF=max(0.,dot(normal,normalize(vViewPosition)));
   float fresLF=.021+.979*pow(1.-min(1.,incidenceLF),5.);
   if(mirrorOn>.5){
    vec4 clipLF=mirrorVP*vec4(pointLF,1.);
    vec2 hitLF=clipLF.xy/max(.0001,clipLF.w)*.5+.5+tiltLF*.38;
    vec2 innerLF=min(hitLF,1.-hitLF);
    float qualityLF=smoothstep(.01,.07,min(innerLF.x,innerLF.y))*(1.-smoothstep(20.,32.,length(vViewPosition)));
    vec3 treeLF=textureLod(mirrorMap,clamp(hitLF,.001,.999),1.3+.8*rain).rgb;
    outgoingLight=mix(outgoingLight,treeLF,qualityLF*(.65+.35*edgeLF)*fresLF);
   }
   #include <opaque_fragment>
  `);
 };
 return mat;
}
export function fillBasins(bowl,g,s0,s1,mesh,points,lane,tri){
 const coords=[],attribute=[];
 for(const p of g.liufen.pools){
  if(p.m+p.rz*1.4<s0||p.m-p.rz*1.4>s1)continue;
  const level=p.h+.045-p.cut*.44;
  const uv=new Map();
  for(let j=0;j<tri.length;j+=3){
   const index=j=>tri[j]*4;
   if(Math.abs(lane[index(j)+1]-p.m)>p.rz*1.45+.55)continue;
   const sample=i=>{
    if(!uv.has(i))uv.set(i,g.liufen.patch(lane[i+1],lane[i]).water);
    return uv.get(i);
   };
   if(Math.max(sample(index(j)),sample(index(j+1)),sample(index(j+2)))<.095)continue;
   for(let n=j;n<j+3;n++){
    const k=tri[n]*3;
    coords.push(points[k],level,points[k+2]);attribute.push(points[k+1],sample(index(n)));
   }
  }
 }
 if(!coords.length)return;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geo.setAttribute('basinLF',new T.Float32BufferAttribute(attribute,2));
 geo.computeVertexNormals();geo.computeBoundingSphere();geo.boundingSphere.radius+=.05;
 const pond=new T.Mesh(geo,bowl);pond.receiveShadow=true;pond.name='六分所・積水';mesh.add(pond);
}
