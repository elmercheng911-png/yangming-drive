// Test the same WebGL 2 context that draws the road. A separate WebGPU
// adapter could be a different card. Never save or send raw driver strings.
const width=3840,height=2160;
const deny=(reason,model='')=>({allowed:false,model,reason});
const unknown='無法確認顯卡型號，請用開啟硬體加速的 Chrome 或 Edge。';
const unsupported='需要 GeForce RTX 40 或 50 系列顯卡。';
const bufferError='此瀏覽器無法建立 4K HDR 畫面，請檢查硬體加速與顯示卡驅動程式。';

function has4KTarget(gl){
 const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
 if(!(viewport?.[0]>=width&&viewport[1]>=height&&
   gl.getParameter(gl.MAX_TEXTURE_SIZE)>=width&&gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)>=width))return false;
 if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return false;
 // RGBA16F with mipmaps and a sampleable depth texture, as in film.js.
 // Restore the bindings behind Three's state cache, including on failure.
 const oldTarget=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
 const oldTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);
 let target,color,depth;
 try{
  target=gl.createFramebuffer();
  color=gl.createTexture();depth=gl.createTexture();
  if(!target||!color||!depth)return false;
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,target);
  if(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==target)return false;
  function attach(texture,format,slot,levels){
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texStorage2D(gl.TEXTURE_2D,levels,format,width,height);
   gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,slot,gl.TEXTURE_2D,texture,0);
  }
  attach(color,gl.RGBA16F,gl.COLOR_ATTACHMENT0,1+Math.floor(Math.log2(width)));
  attach(depth,gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT,1);
  return gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE&&!gl.isContextLost();
 }finally{
  gl.bindTexture(gl.TEXTURE_2D,oldTexture);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,oldTarget);
  if(target)gl.deleteFramebuffer(target);
  if(color)gl.deleteTexture(color);
  if(depth)gl.deleteTexture(depth);
 }
}

// Call once per context, not on every frame or viewport resize.
export function detectRTX50(renderer,mobile){
 if(mobile)return deny('僅限桌機模式使用。');
 let model='';
 try{
  const gl=renderer.getContext();
  if(!gl||gl.isContextLost())return deny('無法使用 WebGL 2。');
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  if(!ext)return deny(unknown);
  const name=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  if(typeof name!=='string'||!name.trim())return deny(unknown);
  if(/\b(?:swiftshader|llvmpipe|softpipe|swrast|software|warp|virtualbox|vmware|quadro|pro|tesla)\b|Microsoft Basic Render/i.test(name))return deny(unsupported);
  const match=/\bGeForce\s+RTX\s*([45]0[5-9]0)(?:\s*(Ti|D))?(?:\s*(SUPER|V2))?\b/i.exec(name);
  if(!match)return deny(/\b(?:GeForce|Radeon|Intel|RTX|AMD)\b/i.test(name)?unsupported:unknown);
  model='RTX '+match[1]+(match[2]?(/^ti$/i.test(match[2])?' Ti':' D'):'')+(match[3]?' '+match[3].toUpperCase():'');
  if(!has4KTarget(gl))return deny(bufferError,model);
  return {allowed:true,model,reason:''};
 }catch{
  return deny(model?bufferError:unknown,model);
 }
}
