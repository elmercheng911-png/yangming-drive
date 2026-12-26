// Static interior contact field. Coordinates are metres in the unsprung cab
// frame. The scene and player dashboard are modelled locally by the game.
// Exclude the moving steering wheel from the bake to avoid a frozen shadow.
import * as T from '../vendor/three.module.min.js';

const cell=.008;
function field(cabin,body,skip,base,W,H,D,name){
 const bits=new Uint8Array(W*H*D);
 const {floor,max,ceil,sqrt}=Math;
 const inv=new T.Matrix4(),matrix=new T.Matrix4();
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),edge=new T.Vector3(),other=new T.Vector3(),normal=new T.Vector3();
 // Choose the triangle's longest edge and rasterise parallel to it. This
 // matters for the many long, very narrow strips used on the dashboard.
 function raster(x,y,z){
  edge.subVectors(y,x);
  other.subVectors(z,x);
  const width=sqrt(edge.lengthSq());
  if(width<1e-6)return;
  const rows=max(1,ceil(normal.crossVectors(edge,other).length()*1.52/width));
  for(let row=0;row<=rows;row++){
   const t=row/rows,n=max(1,ceil(width*(1-t)*1.52)),stride=(1-t)/n;
   const ox=x.x+other.x*t,oy=x.y+other.y*t,oz=x.z+other.z*t;
   const dx=edge.x*stride,dy=edge.y*stride,dz=edge.z*stride;
   for(let j=0;j<=n;j++){
    const i=floor(ox+j*dx),h=floor(oy+j*dy),k=floor(oz+j*dz);
    if(i>=0&&i<W&&h>=0&&h<H&&k>=0&&k<D)bits[(k*H+h)*W+i]=255;
   }
  }
 }
 body.updateWorldMatrix(true,true);
 inv.copy(body.matrixWorld).invert();
 function bake(o){
  if(skip.has(o))return;
  if(o.isMesh&&o.material.isMeshStandardMaterial){
   const geometry=o.geometry,p=geometry.attributes.position,idx=geometry.index;
   matrix.multiplyMatrices(inv,o.matrixWorld);
   const decode=(v,i)=>v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(matrix).sub(base).multiplyScalar(1/cell);
   const count=idx?idx.count:p.count;
   for(let i=0;i<count;i+=3){
    decode(a,i);decode(b,i+1);decode(c,i+2);
    const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
    if(ab>=bc&&ab>=ca)raster(a,b,c);
    else if(bc>=ca)raster(b,c,a);
    else raster(c,a,b);
   }
  }
  for(const child of o.children)bake(child);
 }
 bake(cabin);
 const tex=new T.Data3DTexture(bits,W,H,D);
 tex.name=name+' • cabin opacity / 8 mm';
 tex.format=T.RedFormat;tex.type=T.UnsignedByteType;
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex;
}

const shade=`
varying vec3 s20Point;
uniform vec3 s20Base,s20InvExtent;
uniform vec3 s20Screen,s20ScreenColor;
uniform highp sampler3D s20Occluders;
uniform float s20Night,s20CabActive;
float s20Read(vec3 uv,float mip){
 return textureLod(s20Occluders,uv,mip).r;
}
float s20Cone(vec3 pt,vec3 n,vec3 t,vec3 b,float radius,float mip){
 vec3 c=pt+n*radius;
 vec3 p=t*radius*.83,q=b*radius*.83;
 float density=s20Read((c+p)*s20InvExtent,mip)+s20Read((c-p)*s20InvExtent,mip)
              +s20Read((c+q)*s20InvExtent,mip)+s20Read((c-q)*s20InvExtent,mip);
 return density*.25;
}
vec3 s20Bounce(vec3 p,vec3 n,vec3 source,vec3 panelNormal,float scale){
 vec3 d=source-p;
 float d2=max(.0001,dot(d,d));
 vec3 l=d*inversesqrt(d2);
 float emit=smoothstep(-.32,.68,dot(-l,panelNormal));
 float catchLight=max(0.,dot(l,n));
 return vec3(.21,.41,.68)*emit*(.24+.76*catchLight)/(1.+d2*scale);
}
vec3 s20Shading(vec3 lin,vec3 alb,vec3 n){
 vec3 pt=s20Point-s20Base;
 vec3 axis=abs(n.y)>.84?vec3(1.,0.,0.):vec3(0.,1.,0.);
 vec3 t=normalize(cross(n,axis)),b=cross(n,t);
 // Occlusion cones at 2, 5 and 10 cm detect recesses, button surrounds,
 // the instrument hood and the shadow cast by the navigation console.
 float closeAO=s20Cone(pt,n,t,b,.022,1.);
 float midAO=s20Cone(pt,n,.7071*(t+b),.7071*(b-t),.052,2.12);
 float farAO=s20Cone(pt,n,t,b,.111,3.16);
 float visibility=clamp(1.-.57*closeAO-1.04*midAO-1.18*farAO,.38,1.);
 // Smooth the boundary outside of the voxel grid, e.g. on the sleeper bunk.
 vec3 loc=pt*s20InvExtent;
 vec3 border=min(loc,1.-loc);
 visibility=mix(1.,visibility,smoothstep(0.,.046,min(border.x,min(border.y,border.z))));
 if(s20Screen.y>0.){
  // The travelling cars have their displays on different sides of the
  // wheel. Diffuse return from either end of the actual screen aperture.
  vec3 edge=vec3(.097,0.,0.);
  vec3 p0=vec3(0.,.082,.997);
  vec3 light=s20Bounce(s20Point,n,s20Screen-edge,p0,48.)
            +s20Bounce(s20Point,n,s20Screen+edge,p0,48.);
  vec3 ret=s20ScreenColor*(light.b*.73)*(.11+1.14*s20Night);
  return (lin+ret*(.026+.51*alb))*visibility;
 }
 vec3 illum=s20Bounce(s20Point,n,vec3(-.59,2.255,-2.597),vec3(0.,.41,.91),37.)
           +s20Bounce(s20Point,n,vec3(-.040,2.19,-2.454),vec3(-.44,.35,.826),30.);
 // Textured switch banks cast a low amber return at night, while the
 // larger panels are cooler and illuminate the upper grip and centre stack.
 vec3 q=(s20Point-vec3(-.036,2.081,-2.391))*vec3(5.8,19.,12.);
 vec3 warm=vec3(1.,.495,.22)*exp(-dot(q,q));
 return lin*visibility+((.12+1.33*s20Night)*illum+.19*s20Night*warm)*(.025+.54*alb)*visibility;
}`;

export function nearCabinLight(body,cabin,wheel,car=null){
 const [W,H,D]=car?[240,144,176]:[320,208,224];
 const base=car?new T.Vector3(-.96,.32,-1.2):new T.Vector3(-1.28,1.632,-3.312);
 const extent=new T.Vector3(W,H,D).multiplyScalar(cell);
 const invExtent=new T.Vector3(1,1,1).divide(extent);
 const grid=field(cabin,body,car?.moving||new Set([wheel]),base,W,H,D,car?.id||'770 S');
 const u={
  s20Screen:{value:car?.screen||new T.Vector3()},s20ScreenColor:{value:car?.color||new T.Vector3()},
  s20Base:{value:base},s20InvExtent:{value:invExtent},
  s20Occluders:{value:grid},s20Pivot:{value:new T.Vector3()},
  s20Night:{value:0},s20CabActive:{value:1}
 };
 let bound=false;
 function patch(shader,material){
  if(!bound){
   material.addEventListener('dispose',()=>grid.dispose());
   bound=true;
  }
  Object.assign(shader.uniforms,u);
  shader.vertexShader='varying vec3 s20Point; uniform mat3 s20Cab; uniform vec3 s20Pivot;\n'+
    shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      s20Point=((modelMatrix[3].xyz-s20Pivot)+mat3(modelMatrix)*transformed)*s20Cab;`);
  shader.fragmentShader=shade+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(s20CabActive>.5)outgoingLight=s20Shading(outgoingLight,diffuseColor.rgb,nCab);
    #include <opaque_fragment>`);
 }
 return {patch,update(e){
  u.s20CabActive.value=globalThis.cineActive&&!e.studio?1:0;
  u.s20Pivot.value.setFromMatrixPosition(body.matrixWorld);
  u.s20Night.value=Math.max(e.night||0,e.bore||0);
 }};
}
