import * as T from '../vendor/three.module.min.js';
// A visual canopy layer, never part of g.height or wheel contact. Sample
// only uplands above the valley's built-up area. The original relief and
// its projected outline control altitude, slope, and the bases of clumps.
export function valleyCrowns(scene,g,U){
 const mat=new T.MeshStandardMaterial({roughness:.939,vertexColors:true});
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{thorn:U.billow,barkTex:U.grit,white:U.snow});
  s.vertexShader='varying vec3 woodPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwoodPos=position;');
  s.fragmentShader='varying vec3 woodPos;uniform sampler2D thorn,barkTex;uniform float white;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
     vec2 rib=woodPos.xz+woodPos.y*vec2(.41,-.67);
     vec3 lodge=texture2D(thorn,rib*.045).rgb;
     vec3 leaf=texture2D(barkTex,rib*.103).rgb;
     float warm=smoothstep(.41,.73,lodge.r*.76+.24*leaf.b);
     diffuseColor.rgb*=mix(vec3(.77,.84,1.04),vec3(1.32,1.16,.81),warm)*(.39+.87*leaf.r+.32*lodge.g);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.31,.32),white*lodge.g);
    `)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     normal=normalize(normal+mat3(viewMatrix)*vec3(lodge.r-.5,leaf.r-.5,lodge.g-.5)*.85);
    `);
 };
 let seed=73436;
 const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const forest=new T.Group();forest.name='至善路遠坡 · 地形林冠';scene.add(forest);
 let n=0;
 // Split each aspect into sectors for frustum culling, using a fixed seed
 // so that changing view, car and weather cannot move the tree outline.
 for(let i=-5;i<5;i++)for(let j=-5;j<5;j++){
  const X=-3680+i*480,Z=6660+j*480;
  const range=Math.hypot(X+240+3680,Z+240-6660);
  if(range>2420)continue;
  let p=[],col=[],idx=[],nm=[];
  const step=range<1330?6.8:10.4;
  for(let u=0;u<480;u+=step)for(let v=0;v<480;v+=step){
   let x=X+u+step*(rand()*1.48-.24),z=Z+v+step*(rand()*1.48-.24);
   x+=3.9*Math.sin(.048*z+.085*x);z+=4.7*Math.cos(.031*x-.027*z);
   const y=g.height(x,z);
   const edge=35.+19.*Math.sin(.021*x+.008*z)+13.*Math.sin(.013*z-.007*x);
   if(y<Math.max(37.,edge+rand()*23.)||range<480)continue;
   const rise=T.MathUtils.smoothstep(y,Math.max(38,edge+9),Math.max(94,edge+60));
   const ridge=Math.sin(.018*x+.037*z)+Math.sin(.08*z-.013*x)+.6*Math.cos(.081*x);
   if(ridge<-1.48&&rand()<.71)continue;
   const dr=step*(.47+.61*rand()),h=(.255*dr+rand()*2.4+.53*ridge+1.44)*(.25+.75*rise);
   const tint=.91+.23*rand()+ridge*.071,green=rand();
   const r=(.028+.016*green)*tint,b=(.020+.008*green)*tint,a=(.052+.030*green)*tint;
   const phase=rand()*6.28,base=p.length/3;
   function vert(x,y,z,c,nx,ny,nz){p.push(x,y,z);col.push(r*c,a*c,b*c);nm.push(nx,ny,nz)}
   const tiltX=(g.height(x-dr,z)-g.height(x+dr,z))*.45/dr;
   const tiltZ=(g.height(x,z-dr)-g.height(x,z+dr))*.45/dr;
   vert(x,y+h,z,1.055,tiltX,1,tiltZ);
   for(let k=0;k<6;k++){
    const angle=phase+k*Math.PI/3,dx=Math.cos(angle),dz=Math.sin(angle);
    const w=dr*(.67+.5*rand()),xx=x+w*dx,zz=z+w*dz,dy=g.height(xx,zz)-y;
    vert(xx,y+.54*h+.93*dy+2.85*(rand()-.5),zz,.79+.24*rand(),.26*dx+tiltX,.94,.26*dz+tiltZ);
    vert(xx,y+dy-3.,zz,.72,.39*dx+tiltX,.79,.39*dz+tiltZ);
    const c=base+1+k*2,d=base+1+((k+1)%6)*2;
    idx.push(base,d,c,c,d,c+1,d,d+1,c+1);
   }
   n++;
  }
  if(p.length){
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setAttribute('color',new T.Float32BufferAttribute(col,3));geom.setAttribute('normal',new T.Float32BufferAttribute(nm,3));geom.setIndex(idx);
   const m=new T.Mesh(geom,mat);m.name='河谷林冠 · '+i+'/'+j;forest.add(m);
  }
 }
 g.valleyClusters=n;
}
