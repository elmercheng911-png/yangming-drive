// Rendition of low gravel bars inside the original exposed alluvium.
// Never raise the mapped dry bank beside the highway or narrow a tributary.
import * as T from '../vendor/three.module.min.js';
const {max,min,hypot,abs,sin,cos}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
function step(a,b,q){const u=min(1,max(0,(q-a)/(b-a)));return u*u*(3.-2*u)}

export function gravelBars(g,U){
 const material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.92});
 material.customProgramCacheKey=()=>'liwu-gravel-bank-1';
 material.onBeforeCompile=shader=>{
  for(const key of ['billow','grit','rockMap','wet'])shader.uniforms[key]=U[key];
  shader.vertexShader='varying vec4 grainAt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    grainAt=vec4(position,uv.x);
   `);
  shader.fragmentShader='varying vec4 grainAt;uniform sampler2D billow,grit,rockMap; uniform float wet;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 tile=grainAt.xz+vec2(-.21,.34)*grainAt.y;
   vec3 ripple=texture2D(billow,tile*.086).rgb;
   vec3 fleck=texture2D(rockMap,tile*.29+.07*ripple.rg).rgb;
   vec3 b=texture2D(grit,tile*.64).rgb;
   float grain=.62*sqrt(fleck.g)+.41*b.b+.26*ripple.g;
   vec3 pebbles=mix(vec3(.061,.062,.059),vec3(.451,.438,.415),smoothstep(.27,.72,grain));
   pebbles*=.65+.26*(ripple.r-.32)+.38*(b.g-.52);
   float cool=smoothstep(-7600.,-6600.,grainAt.x)*(1.-smoothstep(-2790.,-2100.,grainAt.x));
   pebbles*=mix(vec3(.99,1.,.94),vec3(1.,1.,1.03),cool);
   float soaked=1.-smoothstep(.02,.44,grainAt.w+.115*(ripple.g-.5)+.074*(fleck.r-.46));
   diffuseColor.rgb=pebbles*(1.-.51*soaked)*(1.-.31*wet);
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor-=.31*soaked+.16*wet;
   `);
 };
 return (rows,start,end)=>{
  const vertices=[],uv=[],index=[];
  for(const side of [-1,1]){
   let last=-1;
   for(let i=start;i<=end;i++){
    const {x,y,z,nx,nz,s,w,bed}=rows[i],span=bed-w;
    if(span<1.7||w<3.6){last=-1;continue}
    const at=(offset)=>g.earth(x+nx*offset*side,z+nz*offset*side);
    const shoulder=w+min(2.75,span*.58),h=at(shoulder);
    // The reach test rejects narrow slots, intersecting branches and
    // banks already high above the waterline.
    if(h<y+.14||h>y+2.1||abs(g.height(x+nx*shoulder*side,z+nz*shoulder*side)-h)>.01){
     last=-1;continue;
    }
    const phase=s+side*541;
    const field=.34*sin(phase*.096)+.31*cos(phase*.224+1.2*sin(phase*.101))+.27*sin(phase*.41)+.1*sin(.93*phase);
    const tongue=step(-.57,.64,field)*step(1.7,6.,span);
    const reach=min(.216*w,3.5)*(.09+.91*tongue);
    const left=w-reach-.28,base=vertices.length/3;
    for(let j=0;j<=9;j++){
     const f=j/9,d=mix(left,shoulder,f),u=x+nx*d*side,v=z+nz*d*side;
     const level=g.earth(u,v),n=vertices.length/3;
     const uneven=.032*sin(u*3.+v*.74)+.028*cos(v*4.-u*1.28)+.03*cos(u*.7+v*1.1);
     const ramp=mix(-.37,min(1.03,h-y+.11),step(-.07,.94,f));
     const fluvial=ramp+(.086+.35*tongue)*sin(f*3.14159265)+uneven;
     // The east Yanzikou view grazes the original shoreline. Preserve
     // that cross-section instead of filling it with inferred gravel.
     const preserve=side>0?step(6,24,hypot(u+2351,v-5662)):1;
     const fade=1.-step(.46,.91,f+.21*field+.13*sin(.53*phase));
     const Y=mix(level-.17,min(max(y+fluvial,level-.17),level+1.66),preserve*fade);
     vertices.push(u,Y,v);uv.push(Y-y,f);
     if(j&&last>=0){
      const k=last+j;
      if(side>0)index.push(k-1,k,n,k-1,n,n-1);
      else index.push(k-1,n,k,k-1,n-1,n);
     }
    }
    last=base;
   }
  }
  if(!index.length)return null;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
  const slab=new T.Mesh(geo,material);
  slab.name='低水礫灘・立霧溪';slab.receiveShadow=true;
  return slab;
 };
}
