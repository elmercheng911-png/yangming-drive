// Desktop-only world-space rays. The first hit is rasterized. Secondary rays
// travel through a threaded BVH of nearby road and building solids. The moving
// vehicle is intersected separately in a frame that follows pitch, yaw and lean.
export const rtxRays=`
uniform highp sampler2D sceneNodes;
uniform int nodeCount;
uniform mat3 toChassis;
uniform vec3 rig; // wheelbase, track, class (1 bike, 0 car, -1 tractor)
uniform mat3 toBox;
uniform vec4 boxOrigin; // independent parking pose, w marks a visible trailer
vec4 item(int i){
 return texelFetch(sceneNodes,ivec2(i&1023,i>>10),0);
}
vec3 reciprocal(vec3 d){
 return mix(vec3(-1.),vec3(1.),step(vec3(0.),d))/max(abs(d),vec3(.000001));
}
float nearPlane(vec3 t){return max(t.x,max(t.y,t.z));}
float farPlane(vec3 t){return min(t.x,min(t.y,t.z));}
// The BVH is flattened in preorder. lo.w skips the whole subtree on a miss.
// Upper bound guarantees a bounded workload even in a dense town centre.
float neighbourhood(vec3 origin,vec3 direction,float limit,out vec3 albedo){
 albedo=vec3(0.);
 vec3 inv=reciprocal(direction);
 float closest=limit;
 int id=0;
 for(int visit=0;visit<96;visit++){
  if(id>=nodeCount)break;
  int k=id*7;
  vec4 lo=item(k),hi=item(k+1);
  vec3 a=(lo.xyz-origin)*inv,b=(hi.xyz-origin)*inv;
  if(max(.0,nearPlane(min(a,b)))>min(closest,farPlane(max(a,b)))){
   id=int(lo.w);continue;
  }
  id++;
  if(hi.w<.5)continue;
  vec4 x=item(k+3),y=item(k+4),z=item(k+5);
  vec3 span=vec3(x.w,y.w,z.w);
  mat3 axes=mat3(x.xyz,y.xyz,z.xyz);
  vec3 p=(origin-item(k+2).xyz)*axes,d=direction*axes;
  vec3 v=reciprocal(d);
  a=(-span-p)*v;b=(span-p)*v;
  vec3 entry=min(a,b);
  float t=nearPlane(entry);
  // Ignore origins inside the proxy, e.g. a recessed window in a wall.
  if(t>.025&&t<closest&&t<=farPlane(max(a,b))){
   closest=t;
   vec3 norm=entry.x>=max(entry.y,entry.z)?x.xyz:entry.y>=entry.z?y.xyz:z.xyz;
   norm*=dot(direction,norm)<0.?1.:-1.;
   albedo=item(k+6).rgb*(vec3(.26,.32,.40)*(1.-.82*night)+
    sunTint*transmission*max(.0,dot(norm,solar))*.96);
  }
 }
 return closest;
}
float solid(vec3 o,vec3 d,vec3 center,vec3 radius){
 vec3 p=(o-center)/radius,q=d/radius;
 float a=dot(q,q),b=dot(q,p),c=dot(p,p)-1.,disc=b*b-a*c;
 if(disc<=0.||b>=0.||c<=0.)return 99.;
 return (-b-sqrt(disc))/a;
}
float panelHit(vec3 o,vec3 d,vec3 center,vec3 halfSize){
 vec3 r=reciprocal(d),u=(center-o-halfSize)*r,v=(center-o+halfSize)*r;
 float t=nearPlane(min(u,v));
 return t>.028&&t<=farPlane(max(u,v))?t:99.;
}
float vehicleHit(vec3 p,vec3 dir){
 vec3 o=toChassis*(p-carPos),d=toChassis*dir;
 float a=rig.x*.5,t=99.;
 if(rig.z<-.5){
  t=panelHit(o,d,vec3(0.,2.12,-2.12),vec3(1.245,1.84,1.175));
  t=min(t,panelHit(o,d,vec3(0.,.73,.71),vec3(1.126,.396,1.93)));
  if(boxOrigin.w>.5){
   vec3 h=toBox*(p-boxOrigin.xyz),f=toBox*dir;
   t=min(t,panelHit(h,f,vec3(0.,2.568,5.186),vec3(1.218,1.39,6.096)));
   t=min(t,panelHit(h,f,vec3(0.,.605,8.41),vec3(1.17,.488,1.815)));
  }
 }else if(rig.z>.5){
  t=solid(o,d,vec3(.0,.6,.035),vec3(.20,.31,.61));
  t=min(t,solid(o,d,vec3(.0,.33,-a),vec3(.074,.32,.32)));
  t=min(t,solid(o,d,vec3(.0,.33,a),vec3(.091,.32,.32)));
  t=min(t,solid(o,d,vec3(.0,1.14,.125),vec3(.214,.40,.168)));
  t=min(t,solid(o,d,vec3(0.,1.62,.035),vec3(.145,.164,.162)));
 }else{
  t=solid(o,d,vec3(0.,.53,.0),vec3(rig.y*.58,.40,a+1.02));
  t=min(t,solid(o,d,vec3(.0,1.006,.12),vec3(rig.y*.50,.395,a+.096)));
 }
 return t;
}
vec3 distantLighting(vec3 color,vec3 P,vec3 normal,vec3 incident,float bias,bool resolvedAsphalt){
 float range=length(P);
 if(range>57.||range<.22)return color;
 vec3 p=eye+P+normal*max(.021,bias*1.3);
 vec3 local=toChassis*(p-carPos);
 float fade=1.-smoothstep(32.,57.,range);
 bool onBody=abs(local.x)<(rig.z>.5?.54:1.11)&&abs(local.z)<rig.x*.5+(rig.z>.5?.47:1.18)
   &&local.y>.075&&local.y<2.;
 if(rig.z<-.5){
  onBody=abs(local.x)<1.36&&local.z> -3.39&&local.z<2.76&&local.y>.065&&
         local.y<(local.z<-.4?4.025:1.22);
  vec3 c=toBox*(p-boxOrigin.xyz);
  if(boxOrigin.w>.5&&abs(c.x)<1.253&&c.y>1.13&&c.y<4.01&&c.z>-.96&&c.z<11.38)onBody=true;
 }
 if(onBody&&range<1.85)return color;
 float cosine=max(0.,dot(normal,solar));
 vec3 bounce;
 // Secondary sun visibility adds contact and off-screen occlusion to the
 // raster shadow, with limited attenuation to avoid doubling the penumbra.
 if(transmission>.02&&cosine>.01){
  float t=neighbourhood(p,solar,44.,bounce);
  if(!onBody&&(dot(local,local)<100.||(rig.z<-.5&&dot(local,local)<528.)))t=min(t,vehicleHit(p,solar));
  float blocked=1.-smoothstep(24.,44.,t);
  color*=1.-vec3(.192,.174,.151)*blocked*fade*sqrt(cosine)*transmission;
 }
 if(range<32.){
  vec3 R=reflect(incident,normal);
  float levelSurface=smoothstep(.64,.986,normal.y);
  float strength=levelSurface*wet*(1.-snow*.94);
  float metallic=onBody?.28:0.;
  // Trace a specular ray for chrome and wet surfaces, otherwise sample
  // a short diffuse bounce from a nearby wall or road embankment.
  float spec=resolvedAsphalt?0.:max(metallic,strength);
  vec3 direction=spec>.08?R:normalize(normal+vec3(.02,.63,.06));
  float limit=spec>.08?35.:7.;
  float hit=neighbourhood(p,direction,limit,bounce);
  if(hit<limit){
   float weight=(1.-smoothstep(limit*.56,limit,hit))*(1.-smoothstep(21.,32.,range));
   float f=pow(1.-sat(-dot(normal,incident)),4.);
   if(spec>.08){
    color=mix(color,min(bounce,vec3(1.9)),weight*spec*(.115+.38*f));
   }else{
    float falloff=weight/(1.+.19*hit*hit);
    color=color*(1.-.093*falloff)+color*min(bounce,vec3(.92))*.41*falloff;
   }
  }
 }
 return color;
}
`;
