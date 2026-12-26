// Garden trees only. Bark Brown 02, Rob Tuytel / Poly Haven, CC0.
// UVs are in metres of branch length with a new phase per stem and planting.
import * as T from '../../vendor/three.module.min.js';
const V=T.Vector3,{cos,sin,PI,min,max,abs}=Math;
export function barkSurface(mat,wind){
 const loader=new T.TextureLoader();
 function read(kind){
  const m=loader.load(new URL('./bark_brown_02_'+kind+'_2k.jpg',import.meta.url).href);
  m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8;
  if(kind==='diff')m.colorSpace=T.SRGBColorSpace;
  return m;
 }
 const coat=new T.MeshStandardMaterial({map:read('diff'),normalMap:read('nor_gl'),roughnessMap:read('arm'),
  vertexColors:true,metalness:0,roughness:1,normalScale:new T.Vector2(.77,.77)});
 coat.name='行道樹 ｜ 樹皮・木質部 2K';
 coat.customProgramCacheKey=()=>'street-camphor-v2';
 coat.onBeforeCompile=s=>{
  mat.moss(s);wind(s,mat.viewer,mat.reach);
  s.uniforms.cambiumWet=mat.wet;
  s.vertexShader='varying float stemAltitude;\n'+s.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    vec2 rootXZ=instanceMatrix[3].xz;
    vec2 slide=fract(rootXZ*vec2(.6421,.3923));
    vec2 trace=vMapUv+slide;
    trace.y*=clamp(length(instanceMatrix[1].xyz),.82,1.28);
    trace.x+=sin(trace.y*4.81+slide.x*21.)*.008;
    stemAltitude=position.y;
    vMapUv=trace;vNormalMapUv=trace;vRoughnessMapUv=trace;
  `);
  s.fragmentShader='varying float stemAltitude;uniform float cambiumWet;\n'+s.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
      vec3 barkARM=texture2D(roughnessMap,vRoughnessMapUv).rgb;
      float roughnessFactor=clamp(barkARM.g+.063-.22*cambiumWet,.53,1.);
      vec3 timber=diffuseColor.rgb;
      float damp=1.-smoothstep(.05,.71,stemAltitude);
      timber=mix(timber,vec3(dot(timber,vec3(.27,.56,.17))),.25);
      diffuseColor.rgb=timber*mix(.65,1.15,barkARM.r)*(1.-.21*cambiumWet)*(1.-vec3(.23,.14,.21)*damp);
    `);
 };
 return coat;
}

// A parallel-transport frame avoids twisting the bark at angled forks.
// Close trunks have additional radial fluting, root flares and branch collars.
export function shapeStem(path,radii,n,l,tint=[1,1,1]){
 const main=path.length>5,large=radii[0]>.062;
 const N=main?(n>6?26:9):n>=5?n+4:n;
 const sub=large&&n>=5?3:1,steps=(path.length-1)*sub;
 const curve=new T.CatmullRomCurve3(path);
 let side,prev,dist=0;
 const seed=sin(path[0].x*16.32+path[0].z*7.38+path[0].y*92.6);
 const wraps=main?1:Math.max(.115,min(.84,PI*1.62*radii[0]));
 for(let j=0;j<=steps;j++){
  const p=curve.getPoint(j/steps),axis=curve.getTangent(j/steps),idx=min(path.length-2,Math.floor(j/sub)),t=j/sub-idx;
  const radius=radii[idx]+(radii[idx+1]-radii[idx])*t;
  if(!side)side=new V(abs(axis.x)>.94?0:1,0,abs(axis.x)>.94?1:0).cross(axis).normalize();
  else side.addScaledVector(axis,-axis.dot(side)).normalize();
  const binormal=axis.clone().cross(side);
  if(prev)dist+=p.distanceTo(prev);prev=p;
  const v=seed+dist*.96;
  for(let k=0;k<=N;k++){
   const a=2*PI*k/N;
   const normal=side.clone().multiplyScalar(cos(a)).addScaledVector(binormal,sin(a));
   const ridge=sin(5*a+dist*.58+seed)*.048+cos(8*a-dist*.98+seed)*.023+cos(3*a+dist*1.25)*.043;
   const collar=(main?0:.16)*max(0,1.-dist/.24);
   const flare=main?max(0,1.-abs(p.y)/.85)*.139*cos(6*a+seed):0;
   const point=p.clone().addScaledVector(normal,radius*(1.+ridge+flare+collar));
   const pale=1.+.076*sin(2*a+v*3.16)+.041*cos(7*a-2.33*v);
   this.vertex(point,normal,seed*.66+k/N*wraps,v,l*1.27*pale*(.73+.27*min(1,max(0,p.y*.82))),0,tint);
   if(k&&j){
    const i=this.p.length/3-1;
    this.idx.push(i-N-2,i-N-1,i-1,i-1,i-N-1,i);
   }
  }
 }
}

// Leaf cutouts painted once for the local atlas. Shoots have rounded shoulders,
// a subtly curved tip and two surfaces curving away from the midrib.
export function blade(p,x,y,dx,dy,w,color,bend){
 const h=Math.hypot(dx,dy),a=Math.sin(13*x+7*y),c=Math.sin(x*3.6+y*4.2);
 const nx=-dy/h,ny=dx/h,b=bend*.44;
 const X=(q,d)=>x+dx*q+nx*d,Y=(q,d)=>y+dy*q+ny*d;
 const left=w*(.71+.07*c),right=-w*(.63+.13*a);
 p.fillStyle=color;p.beginPath();p.moveTo(x,y);
 p.bezierCurveTo(X(.22,b*.47+left),Y(.22,b*.47+left),X(.81,b+left*.96),Y(.81,b+left*.96),x+dx,y+dy);
 p.bezierCurveTo(X(.81,b+right*.97),Y(.81,b+right*.97),X(.21,b*.54+right),Y(.21,b*.54+right),x,y);
 p.fill();
 p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(X(.56,b*1.5),Y(.56,b*1.5),x+dx,y+dy);
 p.bezierCurveTo(X(.81,b+right*.97),Y(.81,b+right*.97),X(.21,b*.54+right),Y(.21,b*.54+right),x,y);
 p.fillStyle=a>.7?'rgba(221,219,165,.085)':'rgba(22,33,19,.23)';p.fill();
 p.strokeStyle='rgba(198,204,153,.26)';p.lineWidth=.45+.003*h;
 p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(X(.56,b*1.5),Y(.56,b*1.5),X(.89,b*.29),Y(.89,b*.29));p.stroke();
 if(h<23)return;
 p.beginPath();p.lineWidth=.32;
 for(let j=0;j<8;j++){
  const f=.12+j*.078,d=j%2?right:left,off=3*f*(1-f)*b;
  p.moveTo(X(f,off),Y(f,off));
  p.quadraticCurveTo(X(f+.05,off+d*.43),Y(f+.05,off+d*.43),X(f+.21,off+d*.51),Y(f+.21,off+d*.51));
 }
 p.strokeStyle='rgba(169,183,105,.23)';p.stroke();
}
