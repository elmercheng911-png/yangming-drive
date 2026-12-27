// Groundcover at observed cuts & portal lips, not a tree survey.
// Reuse the game's alpha-tested vegetation atlas. One draw call per occupied sector.
import * as T from '../vendor/three.module.min.js';
import {foliageSheets} from '../danda/dandaBiomes.js';
import {gustSource,gustUniforms} from '../ride/gust.js';
import {mobile} from '../mobile.js';
import {tween} from './passWorks.js';
import {frontages} from './eastWorks.js';
const {floor,cos,sin,min,max}=Math;
let shared;
function leafMaterial(){
 if(shared)return shared;
 shared=new T.MeshStandardMaterial({map:foliageSheets(mobile),vertexColors:true,side:T.DoubleSide,roughness:.88,alphaTest:.29,emissive:0x162411,emissiveIntensity:.52});
 shared.customProgramCacheKey=()=>'t8-bank-9';
 shared.onBeforeCompile=s=>{
  Object.assign(s.uniforms,gustUniforms);
  s.vertexShader='attribute vec3 anchored;\n'+gustSource+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ntransformed+=windMotion(anchored,position,.18,.65)*smoothstep(.50,.995,uv.y);');
 };
 return shared
}
export function fringe(node){
 const pos=[],anchors=[],uv=[],rgb=[],idx=[],colors=[0x819260,0x8b976a,0xaab888,0x919978,0x738157,0x697557].map(c=>new T.Color(c).toArray());
 let seed=1;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function crown(root,size,count,fall=false){
  for(let i=0;i<count;i++){
   const h=(.46+.69*rnd())*size,w=(.47+.42*rnd())*size,angle=i*2.399+rnd(),tilt=.17+rnd()*1.05;
   const dx=cos(angle),dz=sin(angle),col=colors[floor(rnd()*colors.length)],n=pos.length/3,k=rnd()>.52?1:0;
   for(let l=0;l<3;l++){
    const f=l/2,D=h*f*sin(tilt)*(.54+f*.46);
    for(const d of [-.5,.5]){
     const reach=w*d;
     pos.push(root[0]-reach*dz+D*dx,root[1]+(fall?-1:1)*h*f*(cos(tilt)+.18*(1-f)),root[2]+reach*dx+D*dz);
     anchors.push(...root);uv.push((k+.5+.976*d)*.25,.505+.49*f);
     const f1=.63+.4*f;rgb.push(col[0]*f1,col[1]*f1,col[2]*f1);
    }
   }
   idx.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4,n+3,n+5,n+4)
  }
 }
 function cover(a,b,d,ha,hb,rule){
  seed=(Math.round(a.m*30)+4213*d)>>>0;
  for(let m=a.m+rnd()*.39;m<b.m;m+=.19+rnd()*.53){
   const t=(m-a.m)/(b.m-a.m),v=tween(a,b,m),h=ha+(hb-ha)*t;
   const density=.46+.24*sin(m*.39)+.19*cos(.68*m+.8);
   if(rnd()>density+.26)continue;
   const root=v.pt((v.w+.969+.088*rnd())*d,h-.044);
   crown(root,(.31+.42*rnd())*(.89+.27*density),mobile?3:6);
   
  }
 }
 function rim(a,b,span){
  const model=frontages[span.id];
  if(!model)return;
  seed=span.id;
  for(let x=-a.w-1.94;x<a.w+1.94;x+=.20+.22*rnd()){
   const h=model.cap+.129,amp=.74+.27*sin(1.3*x)+.43*rnd();
   crown(tween(a,b,a.m+.32+rnd()*.76).pt(x,h),.72*amp,7);
   
  }
 }
 function finish(){
  if(!idx.length)return;
  const geom=new T.BufferGeometry();
  for(const [key,array,k]of [['position',pos,3],['anchored',anchors,3],['color',rgb,3],['uv',uv,2]])geom.setAttribute(key,new T.Float32BufferAttribute(array,k));
  geom.setIndex(idx);geom.computeVertexNormals();geom.computeBoundingSphere();
  const mesh=new T.Mesh(geom,leafMaterial());mesh.name='中橫 ‧ 林緣與洞頂蔓生層';mesh.receiveShadow=true;mesh.castShadow=!mobile;
  node.add(mesh)
 }
 return {cover,rim,finish}
}
