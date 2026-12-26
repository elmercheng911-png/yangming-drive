// CC0 material samples for the first 2 km. Source metadata in 街牆來源.md.
// Store PBR maps in their native encodings; normal and roughness are linear.
import * as T from '../vendor/three.module.min.js';
const sets={};
if(globalThis.palaceStudy){
 const loader=new T.TextureLoader();
 await Promise.all(['japanese_stone_wall','concrete_pavement_02','grey_plaster'].map(async (name,k)=>{
  const pack=sets[k+1]={};
  await Promise.all(['a','n','r'].map(async c=>{
   const m=await loader.loadAsync(new URL('./courtyard/'+name+'_'+c+'.jpg',import.meta.url).href);
   m.name=name+'_'+c;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=c==='a'?8:4;
   if(c==='a')m.colorSpace=T.SRGBColorSpace;
   pack['zMap'+c]={value:m};
  }));
 }));
}
// Project only the existing gate footway onto the terrain shader. Slab faces
// and their collision coordinates remain untouched. At a driveway the mask
// contains zero, so it cannot remove terrain where no slab covers the ground.
export function footwayCover(group,g){
 const ground=group.children.find(m=>m.geometry===g.terrain)?.material;
 if(!ground)return;
 const rects=[],N=1536;
 group.traverse(m=>{
  if(!m.isInstancedMesh||m.geometry.type!=='BoxGeometry')return;
  const a=m.instanceMatrix.array;
  for(let i=0;i<m.count*16;i+=16){
   if(Math.abs(a[i+5]-.574)>.001||Math.abs(Math.hypot(a[i],a[i+2])-2.87)>.001||Math.abs(a[i+12]+3160)>76)continue;
   rects.push([a[i+12],a[i+14],a[i]/2.87,a[i+2]/2.87]);
  }
 });
 if(!rects.length)return;
 const x0=Math.min(...rects.map(r=>r[0]))-3,z0=Math.min(...rects.map(r=>r[1]))-3;
 const span=Math.max(...rects.flatMap(([x,z])=>[x-x0,z-z0]))+3,pixel=span/N;
 const field=new Uint8Array(N*N);
 for(const [x,z,a,b] of rects){
  const X=x-x0,Z=z-z0;
  for(let i=Math.floor((X-2)/pixel);i<=(X+2)/pixel;i++)for(let j=Math.floor((Z-2)/pixel);j<=(Z+2)/pixel;j++){
   const u=(i+.5)*pixel-X,v=(j+.5)*pixel-Z;
   if(a*u+b*v> -1.34&&a*u+b*v<1.424&&Math.abs(a*v-b*u)<1.28)field[j*N+i]=255;
  }
 }
 const mask=new T.DataTexture(field,N,N,T.RedFormat);mask.needsUpdate=true;
 mask.minFilter=mask.magFilter=T.LinearFilter;
 const earlier=ground.onBeforeCompile,key=ground.customProgramCacheKey();
 ground.customProgramCacheKey=()=>key+'-walk-cut';
 ground.onBeforeCompile=(s,r)=>{
  earlier.call(ground,s,r);
  s.uniforms.stepCut={value:mask};
  s.uniforms.stepBounds={value:new T.Vector3(x0,z0,1/span)};
  s.fragmentShader='uniform sampler2D stepCut;uniform vec3 stepBounds;\n'+s.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n if(texture2D(stepCut,(WP.xz-stepBounds.xy)*stepBounds.z).r>.48)discard;');
 };
 return rects.length;
}
const head=`
uniform sampler2D zMapa,zMapn,zMapr;
`;
const apply=`
 vec2 zST=esFace;
 vec3 zBasis;
 float zStrength=esMask;
 #if ZMAT==1
   vec2 zRel=estP.xz+vec2(3140.,-6700.);
   if(length(zRel)<180.){
    zST=vec2(dot(zRel,vec2(-.871,.491)),estP.y);
    zBasis=vec3(-.871,0.,.491);
   }else{
    zBasis=esAbs.x>esAbs.z?vec3(0.,0.,1.):vec3(1.,0.,0.);
   }
   zST/=vec2(2.12,1.92);
 #elif ZMAT==2
   vec2 zRel=estP.xz+vec2(3140.,-6700.);
   vec2 zWalk=length(zRel)<235.?vec2(-.871,.491):vec2(-.337,-.9415);
   zBasis=vec3(zWalk.x,0.,zWalk.y);
   zST=vec2(dot(zWalk,zRel),dot(vec2(-zWalk.y,zWalk.x),zRel))/1.81;
   zStrength*=smoothstep(.68,.90,esAbs.y);
 #else
   zBasis=esAbs.x>esAbs.z?vec3(0.,0.,1.):vec3(1.,0.,0.);
   zST/=vec2(2.18,2.72);
   zStrength*=1.-smoothstep(.37,.83,esAbs.y);
 #endif
 vec2 zU=dFdx(zST),zV=dFdy(zST);
 vec3 zN=vec3(0.,0.,1.);
 float zR=.84;
 if(zStrength>.001){
   vec3 zTone=textureGrad(zMapa,zST,zU,zV).rgb;
   zN=textureGrad(zMapn,zST,zU,zV).rgb*2.-1.;
   zR=textureGrad(zMapr,zST,zU,zV).r;
   vec3 zDirt=textureGrad(zMapa,zST*vec2(.36,.49),zU*vec2(.36,.49),zV*vec2(.36,.49)).rgb;
   float zGrey=dot(zTone,vec3(.22,.66,.12));
   float zLeak=textureGrad(grit,zST*vec2(1.4,.086),zU*vec2(1.4,.086),zV*vec2(1.4,.086)).r;
   float zMud=(1.-smoothstep(.074,.82,esBase))*(.31+.66*zLeak);
   float zAge=clamp((.215-zDirt.g)*3.4+.52*zLeak,.04,.96);
   #if ZMAT==1
    float zLedge=smoothstep(1.15,1.24,esBase)+smoothstep(1.51,1.62,esBase);
    vec3 zWall=mix(zTone,vec3(zGrey),.31)*vec3(1.018,1.055,1.092);
    float zTrace=textureGrad(grit,zST*vec2(2.32,.163),zU*vec2(2.32,.163),zV*vec2(2.32,.163)).g;
    float zWetSeep=smoothstep(.49,.774,.56*zTrace+.44*zLeak);
    zWall*=1.02-.28*zAge-.063*zLedge;
    zWall*=mix(vec3(1.),vec3(.53,.58,.41),zWetSeep*.62);
    zWall*=mix(vec3(1.),vec3(.37,.465,.205),min(.88,zMud+.13*zAge));
    diffuseColor.rgb=mix(diffuseColor.rgb,zWall*(1.-.41*esHumid),zStrength);
   #elif ZMAT==2
    vec3 zSlab=mix(zTone,vec3(zGrey),.44)*vec3(1.12,1.165,1.19);
    zSlab*=1.018-.24*zAge-.34*esAO;
    diffuseColor.rgb=mix(diffuseColor.rgb,zSlab*(1.-.39*esHumid),zStrength);
    zN.xy*=1.09;
   #else
    vec3 zWeather=clamp(zTone*4.46,vec3(.42),vec3(1.45));
    zWeather=mix(zWeather,vec3(dot(zWeather,vec3(.21,.72,.07))),.45);
    float zDrip=textureGrad(grit,zST*vec2(9.1,.47),zU*vec2(9.1,.47),zV*vec2(9.1,.47)).g;
    float zLine=textureGrad(grit,zST*vec2(3.11,.231),zU*vec2(3.11,.231),zV*vec2(3.11,.231)).r;
    float zRun=smoothstep(.49,.735,.40*zLine+.31*zDrip+.29*zLeak);
    float zBay=estP.x< -4210.?3.322:3.368;
    float zLedge=1.-smoothstep(.02,.73,mod(.985-esBase+.051*zDrip,zBay));
    float zEave=1.-smoothstep(.13,1.03,mod(-esBase+.29*zLine,zBay));
    float zDeposit=clamp(zRun*(.66+zLedge*.71+zEave*.53)+.32*zMud,0.,1.);
    zWeather*=1.074-.238*zAge-.286*zMud;
    zWeather*=mix(vec3(1.),vec3(.47,.425,.378),zDeposit);
    zWeather*=1.-.072*zLedge-.046*zEave;
    diffuseColor.rgb*=mix(vec3(1.),zWeather,zStrength*.69);
    zN.xy*=.84;
   #endif
 }
`;
const bump=`
 if(zStrength>.001){
  vec3 zT=normalize(zBasis-esWorldNormal*dot(zBasis,esWorldNormal)+vec3(.00001));
  vec3 zB=normalize(cross(esWorldNormal,zT));
  #if ZMAT==2
   if(dot(zB,vec3(-zBasis.z,0.,zBasis.x))<0.)zB=-zB;
  #else
   if(zB.y<0.)zB=-zB;
  #endif
  vec3 zShading=mat3(viewMatrix)*(zT*zN.x+zB*zN.y);
  normal=normalize(normal+zShading*zStrength*(1.-.22*esHumid));
  roughnessFactor=mix(roughnessFactor,clamp(zR*(1.-.44*esHumid),.26,.97),zStrength*.9);
 }
`;
export function courtFinish(s,f,kind){
 const z=f.includes('varying vec3 wallP;')?1:f.includes('varying vec2 paver;')?2:
  kind===1&&(f.includes('varying vec3 site;')||f.includes('varying vec2 tileXY;'))?3:0;
 if(!z||!sets[z])return f;
 Object.assign(s.uniforms,sets[z]);
 return '#define ZMAT '+z+'\n'+head+f.replace('#include <roughnessmap_fragment>',apply+'\n#include <roughnessmap_fragment>')
  .replace('vec3 estViewN=',bump+'\nvec3 estViewN=');
}