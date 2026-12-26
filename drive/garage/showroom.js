// Use the actual drive rig for the turntable. No second instance of the
// renderer, motorcycle or rider is kept in memory when the menu is closed.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {softboxes} from './softboxes.js';
const {sin,cos,PI,max,min,tan}=Math;
export function showroom(renderer,car){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(22,1,.035,70);
 const {shadowMap}=renderer;
 if(!mobile||renderer.extensions.has('EXT_color_buffer_float'))softboxes(renderer,scene);
 scene.environmentIntensity=1.12;
 const key=new T.DirectionalLight(0xfff3de,2.43);
 key.position.set(4.3,6.6,-2.4);scene.add(key);
 key.castShadow=true;key.shadow.normalBias=.0019;key.shadow.bias=-.00013;
 key.shadow.mapSize.setScalar(mobile?1024:2048);
 Object.assign(key.shadow.camera,{near:.5,far:18,left:-2.8,right:2.8,bottom:-2.8,top:2.8});
 key.shadow.camera.updateProjectionMatrix();key.shadow.radius=2.4;
 const edge=new T.DirectionalLight(0xdbeaff,1.91);edge.position.set(-4,4,3);scene.add(edge);
 scene.add(new T.HemisphereLight(0xf5faff,0xe7cdaf,.48));
 // The cyclorama gradient never depends on the time of day on the road.
 const back=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`varying vec2 v;void main(){
   float glow=1.-smoothstep(.14,.82,length((v-vec2(.46,.53))*vec2(1.,1.21)));
   vec3 paper=mix(vec3(.41,.421,.388),vec3(1.22,1.185,1.075),glow);
   paper*=.93+.07*smoothstep(.12,.33,v.y);
   gl_FragColor=vec4(paper,1.);
  }`
 }));
 back.frustumCulled=false;back.renderOrder=-100;scene.add(back);
 const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.16,transparent:true,depthWrite:false}));
 floor.rotation.x=-PI/2;floor.position.y=-.001;floor.receiveShadow=true;scene.add(floor);
 const uniforms={axle:{value:.72},track:{value:0}};
 const contact=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms,
  vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float axle,track;
    float disc(vec2 a){return exp(-dot(a,a));}
    void main(){
     vec2 d=abs(v)-vec2(track,axle);
     float a=.34*disc(v/vec2(.33+track,axle*1.42))+.15*disc(v/vec2(.62+track,axle*1.9));
     a+=.39*disc(d/vec2(.112,.155))+.85*disc(d/vec2(.054,.085));
     gl_FragColor=vec4(.017,.013,.011,min(1.,a));
    }`
 }));
 contact.rotation.x=-PI/2;contact.renderOrder=1;scene.add(contact);
 const hdr=renderer.extensions.has('EXT_color_buffer_float');
 const target=new T.WebGLRenderTarget(1,1,{samples:mobile?0:4,type:hdr?T.HalfFloatType:T.UnsignedByteType});
 const quad=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 quad.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:target.texture})));
 const viewport=new T.Vector4();
 const studioEnv={studio:true,lights:false,night:0,rain:0,wet:0,snow:0,fog:0,hour:10};
 const neutral={turn:0,gas:0,hand:false,brake:0};
 let last=null;
 return (state,rect)=>{
  const {inspect:id,pose,angle,tilt}=state;
  const {left,top,width,height}=rect;
  if(width<1||height<1)return;
  const tag=[id,state.freight,state.container,pose,angle,tilt,left,top,width,height,innerWidth,innerHeight].join(',');
  if(last===tag&&!state.redraw)return;
  state.redraw=false;last=tag;
  const model=car.preview(id),motor=!!model.bike,clothed=motor&&pose!==2;
  const root=model.body,base=root.parent,old=root.rotation.clone(),pos=root.position.clone();
  const riding=pose===0;
  const haul=['scania','fh16','actros'].includes(id)&&state.freight;
  const semi=haul&&model.trailer.preview(state.container||model.trailer.kind);
  const parked=semi&&{parent:semi.parent,position:semi.position.clone(),rotation:semi.rotation.clone(),visible:semi.visible,
    members:semi.children.map(c=>[c,c.position.y])};
  studioEnv.haul=!!haul;
  if(haul){
   root.add(semi);semi.position.set(0,0,1.215);semi.rotation.set(0,0,0);semi.visible=true;
   semi.children[1].position.y=.393;
   for(const c of semi.children)if(c.name.startsWith('single'))c.position.y=.52;
  }
  if(!motor)for(const w of model.wheels)root.add(w.hub);
  scene.add(root);root.position.setScalar(0);root.rotation.set(0,0,0);
  const tone=renderer.toneMapping,exposure=renderer.toneMappingExposure;
  renderer.getViewport(viewport);
  try{
   model.update({view:0,speed:riding?13:0,steer:0,travel:0,rpm:riding?2600:1080,gear:riding?3:1,dt:0,env:studioEnv,input:neutral});
   model.illuminate(studioEnv,false,0);
   if(motor)model.pilot.body.visible=model.pilot.hands.visible=clothed;
   const axle=motor?model.bike.data.wheelbase/2:(model.wheelbase/2||(id==='gt'?1.25:1.2));
   uniforms.axle.value=axle;uniforms.track.value=motor?0:(model.track/2||.78);
   const surface=renderer.domElement;
   const sx=surface.width/(surface.clientWidth||innerWidth),sy=surface.height/(surface.clientHeight||innerHeight);
   const s=mobile?1:Math.min(1.28,2080/width);
   target.setSize(Math.round(width*(state.rtx?sx:s)),Math.round(height*(state.rtx?sy:s)));
   const radius=haul?8.14:['scania','fh16','actros'].includes(id)?3.59:motor?1.14:id==='phantom'?3.19:id==='m5'?2.74:2.57;
   const header=state.choosing?Math.max(document.querySelector('.studioTitle').offsetHeight,
    ['e250','m5','phantom','revuelto','scania','fh16','actros'].includes(id)?document.getElementById('truckPaint').getBoundingClientRect().bottom-top:0)+9:0;
   const footer=state.choosing?height-document.querySelector('.stageFooter').offsetTop+6:0;
   camera.setViewOffset(width,height,0,(footer-header)*.5,width,height);
   const H=['scania','fh16','actros'].includes(id)?4.04:motor?clothed?1.76:id==='x350'?1.40:id==='mt800'?1.50:id==='cb200x'?1.36:1.335:id==='phantom'?1.65:id==='revuelto'?1.16:id==="tesla"?1.68:1.52;
   const side=1-Math.abs(sin(angle));
   const clearance=haul?min(tilt,.9)*(side*5.4+1.65):['scania','fh16','actros'].includes(id)?min(tilt,.65)*2.41:side*min(tilt,.65)*.96;
   const framed=(H*.49+.038+clearance)*height/max(100,height-header-footer);
   const halfH=max(H*.55+.052,radius*1.22/camera.aspect,framed);
   const dist=halfH/tan(camera.fov*PI/360)+radius*.42;
   const f=dist*cos(tilt);
   const centre=haul?4.58:0;
   camera.position.set(f*sin(angle),H*.49+dist*sin(tilt),centre-f*cos(angle));
   camera.lookAt(0,H*.49,centre);
   const span=haul?14:['scania','fh16','actros'].includes(id)?5.3:id==='phantom'?3.43:2.85;
   Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span});
   key.shadow.camera.updateProjectionMatrix();
   shadowMap.needsUpdate=true;
   renderer.setRenderTarget(target);renderer.render(scene,camera);
   renderer.setRenderTarget(null);
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
   renderer.setViewport(left*sx,surface.height-(top+height)*sy,width*sx,height*sy);
   renderer.render(quad,flat);
  }finally{
   if(haul){
    root.remove(semi);parked.parent?.add(semi);
    semi.position.copy(parked.position);semi.rotation.copy(parked.rotation);semi.visible=parked.visible;
    for(const [node,y] of parked.members)node.position.y=y;
   }
   if(!motor)for(const w of model.wheels)base.add(w.hub);
   base.add(root);root.position.copy(pos);root.rotation.copy(old);
   renderer.setRenderTarget(null);renderer.setViewport(viewport);
   renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;
   shadowMap.needsUpdate=true;
  }
 };
}
