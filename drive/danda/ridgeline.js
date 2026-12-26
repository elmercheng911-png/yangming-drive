// Meta & WRI CHM v2 (2026), source imagery © 2016 Vantor. CC BY 4.0.
// https://registry.opendata.aws/dataforgood-fb-forestsv2/
// 1321233020.tif 8192-level, Web Mercator converted to TWD97 TM2 121.
// One byte per 8 m sample, centre at (-15996+8i,-9996+8j); values in m.
// Forest canopy surface only: not a tree count, species map, or recent survey.
import * as T from '../vendor/three.module.min.js';
export let ridgeCanopy=null;
export async function ridgeData(){
 const response=await fetch('danda/ridgeline.bin');
 if(!response.ok)throw Error('丹大林冠高程 HTTP '+response.status);
 const h=new Uint8Array(await response.arrayBuffer());
 if(h.length!==4096*2048)throw Error('丹大林冠高程版次錯誤');
 ridgeCanopy=h;
 const texture=new T.DataTexture(h,4096,2048,T.RedFormat);
 texture.generateMipmaps=true;texture.magFilter=T.LinearFilter;
 texture.minFilter=T.LinearMipmapLinearFilter;texture.needsUpdate=true;
 return texture;
}
// A root sample never changes as the viewer or a mirror moves. One static
// envelope per CHM cell; only coverage fades. Shared Lambert uniforms contain
// the main observer, independently of reflection and inspection passes.
export function ridgeLayer(parent,map,earth,mobile,U,ultra=false,allowed=null){
 if(mobile)return ()=>{};
 const h=map.image.data, pool=new Map(), L=160, diagonal=L*Math.SQRT1_2+12;
 const band=ultra?new T.Vector4(500,790,1510,1900):new T.Vector4(292,478,1130,1440);
 const eye=new T.Vector2(),clock={value:0},epoch=performance.now();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaHash:true});
 mat.customProgramCacheKey=()=>'danda-ridge-chm-stream3';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{grit:U.grit,billow:U.billow,ddObserver:{value:eye},
    ddEnvelope:{value:band},ddNow:clock,ddHeightMap:{value:map}});
  s.vertexShader=`
   attribute vec4 ddBase,ddAxes,ddTone;
   uniform vec2 ddObserver;
   uniform vec4 ddEnvelope;
   uniform float ddNow;
   uniform sampler2D ddHeightMap;
   varying vec3 ddFragment;
   varying float ddCover;
  `+s.vertexShader.replace('#include <beginnormal_vertex>',`
   #include <beginnormal_vertex>
   mat2 ddOrient=mat2(ddAxes.xy,-ddAxes.y,ddAxes.x);
   float ddRadius=length(ddAxes.xy);
   objectNormal.xz=ddOrient*objectNormal.xz;
   objectNormal.y*=ddRadius*ddRadius/ddBase.w;
  `).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float ddRange=distance(ddBase.xz,ddObserver);
   float ddIn=smoothstep(ddEnvelope.x,ddEnvelope.y,ddRange);
   float ddOut=1.-smoothstep(ddEnvelope.z,ddEnvelope.w,ddRange);
   vec2 ddExtents=min((ddBase.xz+vec2(16000.,10000.))/vec2(500.,490.),
                      (vec2(14640.,6370.)-ddBase.xz)/vec2(440.,430.));
   ddCover=ddIn*ddOut*smoothstep(0.,.38,ddNow-ddTone.w)*smoothstep(0.,1.,min(ddExtents.x,ddExtents.y));
   vec2 ddLocal=ddOrient*position.xz;
   float ddHeight=ddBase.w;
   if(position.y<.99){
    // Sample the neighbour in each lobe's direction rather than growing a
    // full disc across the border of a mapped clearing.
    ivec2 ddCell=ivec2(floor((ddBase.xz+vec2(16000.,10000.))*.125));
    ivec2 ddStep=ivec2(round(normalize(ddLocal)));
    float ddAdjacent=texelFetch(ddHeightMap,ddCell+ddStep,0).r*255.;
    ddLocal*=.64+.36*min(1.,ddAdjacent/9.);
    ddHeight=position.y<0.?-ddRadius:ddBase.w*position.y+.17*min(ddAdjacent,ddBase.w);
   }else ddLocal=ddAxes.zw;
   transformed=ddBase.xyz+vec3(ddLocal.x,ddHeight,ddLocal.y);
   ddFragment=transformed;
   vColor.rgb*=ddTone.rgb;
   #ifdef USE_ALPHAHASH
    vPosition=transformed;
   #endif
   // A culled crown collapses to one point, not a sheet on top of the road.
   if(ddCover<=0.)transformed=ddBase.xyz;
  `);
  s.fragmentShader='varying vec3 ddFragment;varying float ddCover;uniform sampler2D grit,billow;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 canopyUV=ddFragment.xz+vec2(.61,-.74)*ddFragment.y;
   vec3 twig=texture2D(grit,.133*canopyUV).rgb;
   vec3 bough=texture2D(billow,.055*canopyUV+.104*twig.gr).rgb;
   vec3 cell=texture2D(billow,.009*ddFragment.xz).rgb;
   float knot=smoothstep(.24,.76,dot(bough,vec3(.17,.53,.30))+.63*(twig.b-.5)+.34*(cell.b-.5));
   diffuseColor.rgb*=(.29+.64*knot+.41*twig.g+.24*cell.g)*mix(vec3(.77,.93,1.),vec3(1.06,.97,.72),cell.r);
   diffuseColor.a*=ddCover;
  `);
 };
 // Same 15 triangular facets as the old envelope. Per-instance data is now
 // 48 bytes per sample instead of a separate mesh with 11 sets of vertices.
 const base=new T.InstancedBufferGeometry(),pos=[0,1,0],col=[1.19,1.19,1.19],ids=[];
 for(let k=0;k<5;k++){
  const a=2*Math.PI*k/5,rx=Math.cos(a),rz=Math.sin(a);
  const r=[.86,1.08,.91,.98,.79][k],v=[.54,.68,.47,.62,.52][k];
  pos.push(r*rx,v,r*rz,r*.53*rx,-1,r*.53*rz);
  const t=.67+.13*rx;
  col.push(t,t,t,.28,.28,.28);
  const l=1+k*2,f=1+((k+1)%5)*2;
  ids.push(0,f,l,l,f,f+1,l,f+1,l+1);
 }
 base.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 base.setAttribute('color',new T.Float32BufferAttribute(col,3));
 base.setIndex(ids);base.computeVertexNormals();
 const scratch=new Float32Array(20*20*12);
 function build(tile){
  const ox=tile.i*20+2000,oz=tile.k*20+1250;
  let j0=0,bottom=Infinity,top=-Infinity,seed=0;
  const phase=()=>{seed=Math.imul(seed^(seed>>>16),0x7feb352d);seed=Math.imul(seed^(seed>>>15),0x846ca68b);return ((seed^(seed>>>16))>>>0)/4294967296};
  for(let j=oz;j<oz+20;j++)for(let i=ox;i<ox+20;i++){
   if(i<2||i>3830||j<2||j>2045)continue;
   const n=4096*j+i,A=h[n];
   if(A<5)continue;
   seed=Math.imul(n^Math.imul(j,7393),2654435761)>>>0;
   const x=i*8-15996+6.8*(phase()-.5),z=j*8-9996+6.8*(phase()-.5),y=earth(x,z);
   if(!(y>0))continue;
   const c=phase(),v=phase(),wt=.84+c*.25;
   if(allowed&&!allowed(x,z,A,c,v))continue;
   const r=Math.min(7.36,A*.64)*(.78+v*.47);
   const dx=(h[n+1]-h[n-1])*.07,dz=(h[n+4096]-h[n-4096])*.07;
   // Feather at the true map limits, independent of which side of the
   // former Sunhai x threshold the observer is riding on.
   const edge=Math.max(0,Math.min(1,(x+16000)/500,(14640-x)/440,(z+10000)/490,(6370-z)/430));
   if(edge<=0)continue;
   scratch[j0++]=x;scratch[j0++]=y;scratch[j0++]=z;scratch[j0++]=A;
   scratch[j0++]=r*Math.cos(3.7*c);scratch[j0++]=r*Math.sin(3.7*c);
   scratch[j0++]=dx;scratch[j0++]=dz;
   scratch[j0++]=(.026+.023*v)*wt;scratch[j0++]=(.069+.04*v)*wt;
   scratch[j0++]=(.030+.016*c)*wt;scratch[j0++]=clock.value+.047*v;
   bottom=Math.min(bottom,y-r);top=Math.max(top,y+A);
  }
  if(j0===0)return null;
  // An individual tile owns its GPU buffers; evicting it never invalidates
  // the attributes of other visible tiles.
  const geo=base.clone(),data=new T.InstancedInterleavedBuffer(scratch.slice(0,j0),12);
  for(const [j,name] of ['ddBase','ddAxes','ddTone'].entries())
   geo.setAttribute(name,new T.InterleavedBufferAttribute(data,4,j*4));
  geo.instanceCount=j0/12;
  geo.boundingSphere=new T.Sphere(new T.Vector3(tile.x,(bottom+top)*.5,tile.z),Math.hypot(diagonal,(top-bottom)*.5));
  const mesh=new T.Mesh(geo,mat);mesh.name='丹大・地形林冠高度場';mesh.receiveShadow=false;
  parent.add(mesh);return mesh;
 }
 let X=Infinity,Z=Infinity,pending=[],head=0;
 const minDraw=Math.max(0,band.x-diagonal-25),maxDraw=band.w+diagonal+25;
 const preload=maxDraw+175,retain=preload+158;
 function plan(x,z){
  X=x;Z=z;
  for(const [key,t] of pool){
   const d2=(t.x-x)**2+(t.z-z)**2;
   if(d2>retain*retain){
    if(t.mesh){parent.remove(t.mesh);t.mesh.geometry.dispose()}
    pool.delete(key);
   }else if(t.mesh)t.mesh.visible=d2<=maxDraw*maxDraw&&d2>=minDraw*minDraw;
  }
  const next=[];
  for(let i=Math.max(-100,Math.floor((x-preload)/L));i<=Math.min(91,Math.floor((x+preload)/L));i++)
   for(let k=Math.max(-63,Math.floor((z-preload)/L));k<=Math.min(39,Math.floor((z+preload)/L));k++){
    const key=i*4096+k;if(pool.has(key))continue;
    const a=(i+.5)*L,b=(k+.5)*L,d=Math.hypot(a-x,b-z);
    if(d>preload||d<minDraw-175)continue;
    const visible=d<=maxDraw&&d>=minDraw;
    const priority=visible?Math.abs(d-band.y):band.w+Math.min(Math.abs(d-minDraw),Math.abs(d-maxDraw));
    next.push({i,k,key,x:a,z:b,priority,visible});
   }
  pending=next.sort((a,b)=>a.priority-b.priority);head=0;
 }
 return ({x,z})=>{
  // Update on every render, including during the short camera-only movement
  // between planning passes. Mirrors always reuse this same observer.
  const now=performance.now();clock.value=(now-epoch)*.001;eye.set(x,z);
  if((x-X)**2+(z-Z)**2>=18**2)plan(x,z);
  if(head>=pending.length)return;
  const cold=pending.length-head>90;
  const count=cold?(ultra?32:20):(ultra?8:5);
  const deadline=now+(cold?3.1:1.15);
  for(let n=0;n<count&&head<pending.length;n++){
   const tile=pending[head++];
   tile.mesh=build(tile);
   if(tile.mesh)tile.mesh.visible=tile.visible;
   pool.set(tile.key,tile);
   if(performance.now()>=deadline)break;
  }
 };
}
