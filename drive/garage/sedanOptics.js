import * as T from '../vendor/three.module.min.js';
// Each wing sees the actual lane behind that side of the saloon. Move the
// virtual camera with the sprung body and shift its reflected ray with the
// driver's eye, leaving a small portion of the quarter panel in view.
export function sedanOptics(body){
 const quat=new T.Quaternion(),point=new T.Vector3(),axis=new T.Vector3(),eye=new T.Vector3(),clip=new T.Vector3();
 const views=[];
 for(const side of [-1,1]){
  const mesh=body.getObjectByName('960-mirror-'+(side<0?'L':'R'));
  if(!mesh)continue;
  const target=new T.WebGLRenderTarget(528,292,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  const lens=new T.PerspectiveCamera(side<0?26:29,528/292,.04,2200);
  const mat=new T.ShaderMaterial({uniforms:{feed:{value:target.texture}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform sampler2D feed;
   void main(){
    vec2 q=2.*v-1.;vec2 corner=max(abs(q)*vec2(1.81,1.)-vec2(1.65,.84),0.);
    if(length(corner)>.16)discard;
    vec2 p=q*vec2(-.5,.5)*(.938+.031*dot(q,q));
    vec3 c=texture2D(feed,p+.5).rgb;
    gl_FragColor=vec4(c*vec3(.752,.837,.872)*(1.-.073*dot(q,q))+.002,1.);
   }`});
  mesh.material=mat;mesh.castShadow=mesh.receiveShadow=false;
  views.push({mesh,side,target,lens});
 }
 if(views.length!==2)return;
 let frame=0;
 function capture(renderer,scene,shell,cam,full){
  const saved=renderer.getRenderTarget();
  frame++;
  body.getWorldQuaternion(quat);body.worldToLocal(eye.copy(cam.position));
  const dx=T.MathUtils.clamp(eye.x+.349,-.125,.125);
  const dy=T.MathUtils.clamp(eye.y-1.209,-.076,.076);
  for(const v of views)v.mesh.visible=false;
  try{
   for(const {mesh,side,lens,target} of views){
    mesh.getWorldPosition(point);
    if(frame>1&&frame%8&&Math.abs(clip.copy(point).project(cam).x)>1.2)continue;
    if(!full&&frame>1&&(frame&1)===(side>0?1:0))continue;
    lens.position.copy(point).add(axis.set(.011*side,0,.052).applyQuaternion(quat));
    lens.up.set(0,1,0).applyQuaternion(quat);
    axis.set(.256*side-dx*.71,-.114-dy*.78,1).normalize().applyQuaternion(quat);
    lens.lookAt(point.copy(lens.position).add(axis));
    renderer.setRenderTarget(target);renderer.render(scene,lens);
   }
  }finally{
   renderer.setRenderTarget(saved);
   for(const v of views)v.mesh.visible=true;
  }
  // Keep the separate, centrally mounted rear-view camera live.
  return false;
 }
 capture.dispose=()=>views.forEach(v=>v.target.dispose());
 return capture;
}