import * as T from '../vendor/three.module.min.js';
// Measure the unclipped floating-point road scene. The previous exposure
// remains on the GPU. No readPixels or CPU round-trip during gameplay.
export function roadMeter(U,target){
 const bins=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}));
 const u={lit:{value:target.texture},prev:{value:null},dt:{value:0},night:U.night,wet:U.wet,solar:U.transmission};
 const meter=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthTest:false,depthWrite:false,uniforms:u,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
   uniform sampler2D lit,prev;
   uniform float dt,night,wet,solar;
   void main(){
    float weight=0.,logLum=0.,white=0.;
    for(int y=0;y<9;y++)for(int x=0;x<15;x++){
     vec2 pos=(vec2(float(x),float(y))+.5)/vec2(15.,9.);
     vec2 p=(pos-vec2(.5,.555))*vec2(1.28,2.6);
     float w=exp(-2.25*dot(p,p))*(1.-.53*smoothstep(.68,.86,pos.y));
     vec3 b=textureLod(lit,pos,6.4).rgb;
     float l=dot(max(b,vec3(0.)),vec3(.2126,.7152,.0722));
     logLum+=w*log2(clamp(l,.012,2.4));weight+=w;
     white+=w*smoothstep(.76,2.3,l);
    }
    float avg=logLum/weight;
    float goal=(mix(-2.63,-5.42,night)-avg)*.53+.11+.06*wet;
    goal=clamp(goal-min(.31,white/weight),-.42,.74);
    float old=texture2D(prev,vec2(.5)).r;
    float ev=dt<=0.?goal:mix(old,goal,1.-exp(-dt*(goal<old?5.3:1.85)));
    gl_FragColor=vec4(ev,avg,white/weight,1.);
   }`
 }));
 meter.frustumCulled=false;
 let n=0,ts=-1,last='',clock=-1;
 const xyz=new T.Vector3(1e8,0,0);
 return (renderer,flat,e,cam,state,car)=>{
  const tag=car.vehicle+':'+state.view+':'+e.mode;
  const reset=last!==tag||Math.abs(e.hour-clock)>.35||ts<0||cam.position.distanceToSquared(xyz)>64;
  xyz.copy(cam.position);clock=e.hour;last=tag;
  u.dt.value=reset?0:Math.min(.115,Math.max(0,e.time-ts));ts=e.time;
  u.prev.value=bins[1-n].texture;
  renderer.setRenderTarget(bins[n]);renderer.render(meter,flat);
  U.roadEV.value=bins[n].texture;n=1-n;
 };
}
// Near contact occlusion in camera-relative metres. Use the shorter depth
// derivative at silhouettes and reject occluders far from the shading point.
export const daylightContact=`
float contact(vec2 uv,float z){
 if(z>.001&&z<84.&&q>.5){
  uv=centre(uv);
  vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
  vec3 P=getRay(uv)*z;
  vec3 L=P-samplePoint(uv-dx),R=samplePoint(uv+dx)-P;
  vec3 D=P-samplePoint(uv-dy),T=samplePoint(uv+dy)-P;
  vec3 N=cross(dot(L,L)<dot(R,R)?L:R,dot(D,D)<dot(T,T)?D:T);
  N*=inversesqrt(max(1e-17,dot(N,N)));
  if(dot(P,N)>0.)N=-N;
  float radius=mix(.115,1.18,smoothstep(1.,8.,z));
  float rho=clamp(.515*radius/z,3.25*pixel.y,.054);
  float rot=hash(gl_FragCoord.xy)*6.283;
  vec2 disk=vec2(cos(rot),sin(rot));
  float sum=0.;
  for(int i=0;i<16;i++){
   float j=(float(i)+.57)/16.;
   disk=mat2(-.73737,.67549,-.67549,-.73737)*disk;
   vec2 a=uv+disk*vec2(pixel.x/pixel.y,1.)*(rho*(.04+.96*j*j)+1.3*pixel.y);
   vec3 V=samplePoint(centre(a))-P;
   float d2=dot(V,V);
   float hemi=max(0.,(dot(N,V)-min(.008,z*.00032))*inversesqrt(d2+1e-9)-.082);
   sum+=hemi*max(0.,1.-d2/(radius*radius));
  }
  float ao=exp(-sum*.178);
  // Short camera-depth ray towards the actual sun fills the small gap
  // between the depth-map bias and the contact point. Far misses stay lit.
  float hit=0.,facing=max(0.,dot(N,solar));
  if(transmission>.02&&facing>.13&&z<30.){
   vec4 P0=relVP*vec4(P+N*clamp(z*.00089,.0022,.012),1.);
   vec4 stepLight=relVP*vec4(solar,0.);
   float reach=clamp(z*.049,.08,.54);
   for(int i=0;i<8;i++){
    float s=(float(i)+.78)/8.;
    vec4 H=P0+stepLight*(s*s*reach);
    vec2 xy=.5+.5*H.xy/max(H.w,.001);
    float gap=H.w-depth(xy);
    float bias=.0017+z*.00083;
    float visible=step(.001,min(min(xy.x,xy.y),min(1.-xy.x,1.-xy.y)));
    float occ=smoothstep(bias,2.1*bias,gap)*(1.-smoothstep(3.4*bias+.013,6.*bias+.058,gap));
    hit=max(hit,occ*(1.-s*s)*visible);
   }
  }
  return mix(1.,max(.39,ao)*(1.-.48*transmission*hit*facing),1.-smoothstep(47.,84.,z));
 }
 return 1.;
}
`;