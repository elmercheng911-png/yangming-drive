// Ray origins and directions are in camera-relative world metres. Project each
// step into the scene depth buffer. Misses retain the existing IBL / road pass.
export const rays=`
uniform mat4 relVP;
uniform float traceLevel;
vec3 traceLight(vec3 color,vec2 screen,float z){
 if(traceLevel<.5||z>87.||z<.18)return color;
 vec2 uv=centre(screen),px=vec2(pixel.x,0.),py=vec2(0.,pixel.y);
 vec3 P=getRay(uv)*z,eyeRay=normalize(P);
 vec3 l=P-samplePoint(uv-px),r=samplePoint(uv+px)-P;
 vec3 b=P-samplePoint(uv-py),t=samplePoint(uv+py)-P;
 vec3 dx=dot(l,l)<dot(r,r)?l:r,dy=dot(b,b)<dot(t,t)?b:t;
 vec3 N=normalize(cross(dx,dy));
 if(dot(N,eyeRay)>0.)N=-N;
 float ndl=max(dot(N,solar),0.);
 float bias=clamp(z*.0019,.013,.12),fade=1.-smoothstep(47.,87.,z);
 vec3 origin=P+N*bias;
#ifdef RTX50_RIDE
 float surfaceTag=textureLod(colorT,uv,0.).a;
 bool resolvedGlass=abs(surfaceTag-.25)<.0005&&z<1.8;
 if(resolvedGlass)return color;
 bool resolvedAsphalt=surfaceTag<.65;
 #ifndef NATIVE_DXR
 color=distantLighting(color,P,N,eyeRay,bias,resolvedAsphalt);
 #endif
#endif
 // Trace to the sun for details finer than the area shadow map.
 if(transmission>.04&&ndl>.04){
  float shadow=0.;
  #ifdef RTX50_RIDE
  for(int i=0;i<22;i++){
  #else
  for(int i=0;i<12;i++){
  #endif
   if(traceLevel<1.5&&i>=7)break;
   float a=float(i+1);
   #ifdef RTX50_RIDE
   a*=.62;
   #endif
   float dist=.022*a+.011*a*a;
   vec4 proj=relVP*vec4(origin+solar*dist,1.);
   vec2 uv2=proj.xy*(.5/proj.w)+.5;
   if(proj.w<=nearZ||any(greaterThan(abs(uv2-.5),vec2(.498))))break;
   float gap=proj.w-depth(uv2);
   if(gap>.34*bias&&gap<.075+.18*dist+bias){
    shadow=1.-smoothstep(.11,1.92,dist);break;
   }
  }
  color*=1.-shadow*fade*transmission*sqrt(ndl)*vec3(.38,.355,.32);
 }
 #ifdef RTX50_RIDE
 if(resolvedAsphalt)return color;
 #endif
 // Wet surface reflections with a short binary refinement at the depth crossing.
 float strength=wet*(1.-.9*snow)*smoothstep(.67,.97,N.y);
 if(strength<.032||eyeRay.y>-.006)return color;
 vec3 R=reflect(eyeRay,N);
 float prevD=0.,gap=-1.;
 #ifdef RTX50_RIDE
 for(int i=0;i<60;i++){
 #else
 for(int i=0;i<36;i++){
 #endif
  if(traceLevel<1.5&&i>=18)break;
  float a=float(i+1)*(traceLevel<1.5?1.75:1.);
  #ifdef RTX50_RIDE
  a*=.67;
  #endif
  float d=.058*a+.014*a*a+.00047*a*a*a;
  vec4 proj=relVP*vec4(origin+R*d,1.);
  vec2 uv2=proj.xy*(.5/proj.w)+.5;
  if(proj.w<=nearZ||any(greaterThan(abs(uv2-.5),vec2(.498))))break;
  float next=proj.w-depth(uv2);
  if(next>0.&&gap<0.&&next<.17+bias+1.5*(d-prevD)){
   float lo=prevD,hi=d;
   for(int j=0;j<4;j++){
    float m=(lo+hi)*.5;
    vec4 h=relVP*vec4(origin+R*m,1.);
    uv2=h.xy*(.5/h.w)+.5;
    if(h.w>depth(uv2))hi=m;else lo=m;
   }
   float edgeFade=1.-smoothstep(.37,.495,max(abs(uv2.x-.5),abs(uv2.y-.5)));
   float fresnel=.093+.34*pow(1.-clamp(dot(-eyeRay,N),0.,1.),4.);
   vec3 bounce=textureLod(colorT,uv2,clamp(.46+.055*d,.5,2.8)).rgb;
   return mix(color,min(vec3(4.),bounce),edgeFade*fade*fresnel*strength*(1.-smoothstep(16.,43.,d)));
  }
  prevD=d;gap=next;
 }
 return color;
}
`;

