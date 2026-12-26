import * as T from '../vendor/three.module.min.js';
// World-anchored particles wrap in a volume around the camera. Flakes fall
// independently of the bike, pass behind geometry and catch the moving lamp.
export function flurry(scene,U){
 const rng=T.MathUtils.seededRandom;
 const count=15500,xyz=new Float32Array(3*count);
 rng(8397);
 for(let i=0;i<xyz.length;i++)xyz[i]=rng()*40.;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(xyz,3));
 const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
 vertexShader:`
 uniform float clockT,night,beam;
 uniform vec3 carDir,carPos;
 uniform vec2 drift;
 varying float alpha,glint;
 void main(){
  vec3 p=position;
  float f=fract(p.x*.341+p.y*.429),phase=clockT*(.72+f)+p.z;
  p.y-=clockT*(1.05+.88*f);
  p.xz+=.32*drift+vec2(.39*sin(phase),.34*cos(phase*.74));
  p=mod(p-cameraPosition+20.,40.)-20.;
  vec3 rel=p+cameraPosition-carPos;
  vec4 v=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
  gl_Position=v;
  float z=length(p);
  gl_PointSize=clamp((14.+f*23.)/max(1.,v.w),1.15,10.);
  alpha=smoothstep(.65,2.36,z)*(1.-smoothstep(12.,20.,z))*(.53+.45*f);
  glint=beam*smoothstep(.86,.99,dot(normalize(rel),carDir))*(1.-smoothstep(6.,16.,z));
 }`,fragmentShader:`
 varying float alpha,glint;
 uniform float night;
 void main(){
  float r=length(gl_PointCoord-.5);
  vec3 color=mix(vec3(1.66,1.73,1.85),vec3(.19,.26,.39),night)+vec3(1.35,1.27,1.09)*glint;
  gl_FragColor=vec4(color,alpha*(1.-smoothstep(.09,.5,r)));
 }`});
 const p=new T.Points(g,mat);
 p.frustumCulled=false;p.visible=false;p.renderOrder=5;
 scene.add(p);return p;
}
