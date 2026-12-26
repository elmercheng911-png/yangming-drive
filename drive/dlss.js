// Only local Windows viewers exchange frame data with the renderer.
import {dxHost,packFrame} from './pack.js';
import {female} from './ride/riderChoice.js';
import * as T from './vendor/three.module.min.js';
import {navigation} from './navigation.js';
const native=globalThis.location?.origin==='https://ride.local'&&globalThis.chrome?.webview;
const root=globalThis.document?.documentElement;
let buf,planes,active=false,started=false,ready=false,seq=0,last=0,pending=0,stats,mode,cut=true;
let quad,ortho,packed,U;
const prev=new T.Matrix4(),vp=new T.Matrix4(),invVP=new T.Matrix4(),eye=new T.Vector3(),q=new T.Quaternion();
const body=new T.Matrix4(),oldBody=new T.Matrix4(),projection=new T.Matrix4();
let jx=0,jy=0,key='',fence;
let generation=0,shown=0,measureStart=0;
let meta,canRay=false,canFG=false,fg=false,fgLive=false,baseCount=0,generatedCount=0,baseFps=0;
const identity=new T.Matrix4(),params=new URLSearchParams(globalThis.location?.search);
const rayWanted=params.get('dxr')!=='0',fgWanted=params.get('fg')!=='0';
function halton(i,b){let t=0,k=1;for(;i>0;i=Math.floor(i/b)){k/=b;t+=i%b*k}return t-.5}
function fail(){
 clearTimeout(fence);pending=0;active=false;ready=false;root.classList.remove('nativeSR');
 if(stats){stats.dlss='';stats.srNote=' DLSS 無法啟動，已回到原生 4K。'}
 if(sr.width){
  sr.width=0;const u=new URL(location.href);u.searchParams.set('dlss','fallback');location.replace(u)
 }
}
// 2 RGBA8 planes. Keep the GL depth sample's original float bits and pack
// unjittered motion in half floats, as D3D11 R32_FLOAT and R16G16_FLOAT.
function allocate(W,H){
 const val=value=>({value});
 U={depthMap:val(null),projectOld:val(new T.Matrix4()),onBike:val(new T.Matrix4()),screen:val(new T.Vector2(W,H)),
    j:val(new T.Vector2()),aspect:val(1),lens:val(false),nearZ:val(.048),farZ:val(19500),reset:val(true),view:val(0)};
 packed=new T.WebGLRenderTarget(W,2*H,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
 vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 precision highp int;
 uniform sampler2D depthMap;
 uniform mat4 projectOld,onBike;
 uniform vec2 screen,j;
 uniform float aspect,nearZ,farZ,view;
 uniform bool lens,reset;
 vec4 bytes(uint u){return vec4(uvec4(u,u>>8u,u>>16u,u>>24u)&uvec4(255u))/255.;}
 float radial(vec2 p){
  vec2 a=p*vec2(aspect,1.);
  float r=clamp(dot(a,a)/(1.+aspect*aspect),0.,1.);
  return .665+.235*r+.092*r*r;
 }
 void main(){
  vec2 uv=fract(gl_FragCoord.xy/screen);
  vec2 p=2.*uv-1.;
  vec2 sampleNdc=lens?p*radial(p):p;
  float d=textureLod(depthMap,.5+.5*sampleNdc,0.).r;
  if(gl_FragCoord.y<screen.y){gl_FragColor=bytes(floatBitsToUint(d));return;}
  float z=nearZ/((1.-d)+nearZ*d/farZ);
  vec2 motion=vec2(0.);
  if(!reset){
   vec2 now=sampleNdc+j;
   vec4 h=vec4(now,d*2.-1.,1.);
   vec4 prev=projectOld*h;
   if(view==1.&&z<1.32)prev=onBike*h;
   if(view==0.&&z<7.8&&abs(p.x)<.43&&p.y<.2)prev=onBike*h;
   if(prev.w>0.){
    vec2 old=prev.xy/prev.w,prior=old;
    if(lens){
     // Invert the action camera's radial projection (Newton iteration).
     float radius=length(old*vec2(aspect,1.))/sqrt(1.+aspect*aspect);
     float a=min(radius/.665,1.);
     for(int i=0;i<4;i++){
      float t=a*a;
      a-=(a*(.665+.235*t+.092*t*t)-radius)/(.665+.705*t+.46*t*t);
     }
     prior=radius>1e-5?old*(a/radius):old/.665;
    }
    motion=(prior-p-j)*screen*vec2(.5,-.5);
   }
  }
  gl_FragColor=bytes(packHalf2x16(clamp(motion,-screen,screen)));
 }`}));
 quad.frustumCulled=false;
}
export const sr={
 width:0,dxr:false,
 get pending(){return !!pending&&active},
 async connect(){
  if(!native)return;
  const requested=new URLSearchParams(location.search).get('dlss')||'performance';
  if(!['performance','quality'].includes(requested))return;
  mode=requested==='quality'?'品質':'效能';
  const stage=document.getElementById('stage');
  if(stage)stage.textContent=(dxHost?'啟動 DirectX 12 與 NVIDIA DLSS':'正在啟動 NVIDIA DLSS ')+mode+'模式，首次載入可能需要數十秒';
  await new Promise(resolve=>{
   const finish=()=>{clearTimeout(timer);native.removeEventListener('sharedbufferreceived',bind);
    if(stage)stage.textContent='準備車輛與道路光照';resolve()};
   const timer=setTimeout(finish,dxHost?90000:45000);
   const bind=e=>{
    const w=e.additionalData?.width;
    if(w!==(requested==='quality'?2560:1920))return;
    const b=w*w*9/4;buf=e.getBuffer();if(buf.byteLength!==b*3+(dxHost?48000:0))return;
    if(dxHost){
     meta=new Float32Array(buf,b*3,12000);
     sr.dxr=!!e.additionalData.ray;canRay=!!e.additionalData.raySupport;
     fg=!!e.additionalData.fg;canFG=!!e.additionalData.fgSupport;
    }
    planes=[new Uint8Array(buf,0,b),new Uint8Array(buf,b,2*b)];
    generation=e.additionalData.generation;sr.width=w;ready=true;finish();
   };
   native.addEventListener('sharedbufferreceived',bind);
   native.addEventListener('message',e=>{
    if(e.data==='failed'){finish();fail();return}
    if(!pending||typeof e.data!=='string')return;
    const [ack,presented,objects,enabled,focused]=e.data.split(' ');
    if(ack!=='ok'+pending)return;
    clearTimeout(fence);pending=0;ready=true;
    if(!active)return;
    const now=performance.now();
    if(!started){root.classList.add('nativeSR');started=true;measureStart=now;shown=baseCount=generatedCount=stats.fps=0;fgLive=false}
    if(dxHost)fg=enabled==='1';
    const delivered=fg?Number(presented):1;
    baseCount++;shown+=delivered;generatedCount+=Number(delivered>1);
    if(now-measureStart>850){
     fgLive=fg&&generatedCount>0&&shown>baseCount;
     baseFps=Math.round(1000*baseCount/(now-measureStart));
     stats.fps=Math.round(1000*(fgLive?shown:baseCount)/(now-measureStart));
     measureStart=now;shown=baseCount=generatedCount=0;
    }
    stats.dlss=(sr.dxr?'4K DXR':'4K RT')+' · DLSS '+mode+(fgLive?' · FG 2×':'');
    stats.srNote=' DLSS 超解析度 · '+sr.width+' × '+sr.width*9/16+' → 3840 × 2160';
    if(dxHost){
     const rt=sr.dxr?'硬體 DXR 1.1 · '+objects+' 個近景物件':rayWanted?'DXR 無法使用，已改用著色器光追':'著色器光追';
     const motion=fgLive?'畫格生成 2× · Reflex':fg?(focused==='0'?'點一下遊戲視窗以恢復畫格生成':'等待 NVIDIA 確認額外畫格'):fgWanted?'畫格生成不可用，請檢查驅動程式與硬體加速 GPU 排程':'畫格生成已關閉';
     stats.nativeInfo=rt+'　/　'+sr.width+' × '+sr.width*9/16+' → 4K　/　'+motion+
      (baseFps?'　/　算繪 '+baseFps+' FPS'+(fgLive?' · 呈現 '+stats.fps+' FPS':''):'');
    }
   });
   native.postMessage(dxHost?['sr',requested==='quality'?2560:1920,+rayWanted,+fgWanted].join(' '):requested==='quality'?'sr2560':'sr1920');
  })
 },
 mount(game){
  stats=game.stats;
  if(!game.state.rtx)return;
  if(!native){stats.srNote=' 若要使用 NVIDIA DLSS，請啟動 Windows 本機 DLSS 版。';return}
  const menu=document.createElement('div');menu.id='dlssMode';menu.className='choices';
  document.getElementById('rtDetail').after(menu);
  if(!this.width&&new URLSearchParams(location.search).get('dlss')!=='off')stats.srNote=' DLSS 未就緒，已採用原生 4K。';
  function restart(values){
    const {car,state,climate,geo}=game;
    const url=new URL(location.href),p=url.searchParams;
    for(const k of ['s','m','trip','garage','tour','look'])p.delete(k);
    const at=navigation(geo,car).project().progress;
    for(const [k,v] of Object.entries({at:at.toFixed(1),vehicle:car.vehicle,h:climate.e.hour,w:climate.e.mode,v:state.view,trail:state.trail,...values}))p.set(k,v);
    document.getElementById('loader').hidden=false;
    document.getElementById('stage').textContent='套用畫質設定，保留目前里程';
    location.replace(url.href)
  }
  for(const [w,label,value] of [[0,dxHost?'4K 著色器':'原生 4K','off'],[2560,'DLSS 品質','quality'],[1920,'DLSS 效能','performance']]){
   const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',w===this.width);
   b.onclick=()=>{if(w!==this.width)restart({dlss:value})};menu.append(b)
  }
  if(dxHost){
   const extra=document.createElement('div');extra.className='choices';extra.id='dxControls';menu.after(extra);
   for(const [id,label,enabled,supported] of [['dxr','硬體 DXR',this.dxr,canRay],['fg','畫格生成 2×',fg,canFG]]){
    const b=document.createElement('button');b.textContent=label+(enabled?'　開':'　關');
    b.setAttribute('aria-pressed',enabled);b.disabled=!!this.width&&!supported;
    b.onclick=()=>restart({dlss:this.width===2560?'quality':'performance',[id]:+!enabled});extra.append(b);
   }
   if(!this.width)stats.nativeInfo='著色器光追。開啟硬體 DXR 或畫格生成時，會一併啟用 DLSS 升頻。';
  }
 },
 suspend(){if(!active)return;active=false;started=false;cut=true;root.classList.remove('nativeSR');stats.dlss=''},
 begin(cam,car,state,lens){
  if(!ready)return;
  const W=this.width,H=W*9/16;
  if(!quad)allocate(W,H);
  const id=[state.view,car.vehicle,car.bike&&female,cam.aspect,lens,state.route].join(':');
  cut=!active||key!==id||performance.now()-last>320||cam.position.distanceToSquared(eye)>110||Math.abs(q.dot(cam.quaternion))<.965;
  if(cut)seq=0;
  const n=seq++%(W===1920?32:18)+1;jx=halton(n,2);jy=halton(n,3);
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);invVP.copy(vp).invert();
  car.group.updateWorldMatrix(true,false);body.copy(car.group.matrixWorld);
  U.projectOld.value.multiplyMatrices(prev,invVP);
  if(meta)packFrame(meta,cam,cam.projectionMatrix,cut?identity:U.projectOld.value,car,state,lens);
  U.onBike.value.copy(body).invert().premultiply(oldBody).premultiply(prev).multiply(invVP);
  U.reset.value=cut;U.view.value=state.view;U.nearZ.value=cam.near;U.farZ.value=cam.far;
  U.lens.value=!!lens;U.aspect.value=cam.aspect;U.j.value.set(2*jx/W,-2*jy/H);
  projection.copy(cam.projectionMatrix);cam.projectionMatrix.elements[8]+=U.j.value.x;cam.projectionMatrix.elements[9]+=U.j.value.y;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  prev.copy(vp);oldBody.copy(body);eye.copy(cam.position);q.copy(cam.quaternion);key=id;last=performance.now();active=true;
 },
 end(r,cam,depth){
  if(!ready)return;
  cam.projectionMatrix.copy(projection);cam.projectionMatrixInverse.copy(projection).invert();
  try{
   const gl=r.getContext(),w=this.width,h=w*9/16;
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,planes[0]);
   U.depthMap.value=depth;
   gl.disable(gl.DITHER);
   try{r.setRenderTarget(packed);r.render(quad,ortho);
    gl.readPixels(0,0,w,h*2,gl.RGBA,gl.UNSIGNED_BYTE,planes[1]);
   }finally{r.setRenderTarget(null);gl.enable(gl.DITHER)}
   if(gl.getError()!==gl.NO_ERROR)throw Error('DLSS buffer');
   ready=false;pending=seq;
   native.postMessage('frame '+generation+' '+seq+' '+jx.toFixed(7)+' '+jy.toFixed(7)+' '+Number(cut));
   fence=setTimeout(fail,started?7000:45000);
  }catch(e){native.postMessage('error '+String(e).slice(0,128));fail()}
 }
};
