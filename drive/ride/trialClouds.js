// Wind advects two distinct layers. At the altitude of the lower layer the
// same coordinates feed the volume, the projected shadow and the sun meter.
export const movingClouds=`
#ifndef MOUNTAIN_SHADE
uniform vec3 carPos;
uniform highp sampler3D cloudVolume;
uniform vec4 upperWind;
uniform float upperBlend;
vec3 highCloud(vec3 dir,vec2 travel){
 vec3 p=normalize(dir-vec3(travel.x,0.,travel.y)*(.16+max(0.,dir.y)));
 vec2 uv=vec2(.5+(atan(p.z,p.x)-atan(solar.z,solar.x))*.15915494,
               .5+asin(clamp(p.y,-1.,1.))*.31831);
 // Keep the moving photographic detail below the brightness of the actual sun.
 vec3 high=texture2D(skyMap,uv).rgb;
 return min(high,vec3(.96,.98,1.));
}
#endif
float lowField(vec2 uv){
 vec3 shape=textureLod(billow,uv,0.).rgb;
 return dot(shape,vec3(.46,.34,.20));
}
vec2 ridgeAir(vec3 point,vec3 ray){
 return (point.xz+ray.xz*((1010.-point.y)/max(.09,ray.y))-drift*2.9)*.00068;
}
float cloudShade(vec3 point){
 float x=lowField(ridgeAir(point,solar));
 return smoothstep(.522-cloud*.157,.681-cloud*.15,x);
}
`;
export const cloudLayer=`
 // Wind shear between the high broken deck and the lower cumulus.
 vec3 cirrus=mix(highCloud(dir,upperWind.xy),highCloud(dir,upperWind.zw),upperBlend);
 float airLight=(1.-night)*(1.-gold)*(1.-cloud*.89);
 // Moving high cloud detail sits above the volumetric low cloud deck.
 float fibrous=smoothstep(.16,.8,texture2D(billow,dir.xz*.161/(alt+.147)-drift*.000094).b);
 col=mix(col,cirrus*(.88+.128*fibrous),airLight*(.39+.29*fibrous)*smoothstep(.0,.19,alt));
 float cover=0.;
 if(alt>.002){
  vec2 origin=ridgeAir(carPos,dir);
  vec2 along=dir.xz*(.00068/max(.09,alt));
  vec2 toLight=solar.xz*(.00068*47.);
  vec3 light=vec3(0.);
  float trans=1.;
  float threshold=.574-cloud*.217;
  float jitter=.12+.76*hash(gl_FragCoord.xy);
  vec3 edgeLight=sunTint*(.89+1.14*pow(mu,6.)+1.82*pow(mu,36.))*(1.-night)*(1.-cloud*.76);
  for(int i=0;i<22;i++){
   float h=(float(i)+jitter)/22.;
   vec2 p=origin+along*(h-.5)*72.;
   float base=lowField(mix(origin,p,.61));
   vec3 q=vec3(p.x*5.55,h*.316+drift.y*.00038,p.y*5.55);
   float lobe=textureLod(cloudVolume,q,0.).r;
   float small=textureLod(cloudVolume,q*3.77+vec3(drift.x*.00058,0.,drift.y*.00058),0.).r;
   float heightCost=(h-.47)*(h-.47)*.69;
   float mass=base+.43*(lobe-.5)+.114*(small-.52)-heightCost;
   float d=smoothstep(threshold-.045,threshold+.102,mass);
   float facingLight=textureLod(cloudVolume,q+solar*.059,0.).r;
   float dark=smoothstep(threshold-.083,threshold+.13,lowField(p+toLight*.53)+.3*(facingLight-.5)-heightCost-.068*h);
   float firstLight=(1.-dark)*(.45+.53*h);
   vec3 diffuse=fogTint*(.37+.36*h-.16*cloud);
   vec3 color=diffuse+edgeLight*firstLight;
   float opacity=1.-exp(-d*min(.29,.174/max(.26,alt)));
   light+=color*(trans*opacity);
   trans*=1.-opacity;
   if(trans<.01)break;
  }
  float horizon=smoothstep(.019,.26,alt);
  cover=(1.-trans)*horizon;
  col=col*(1.-cover)+light*horizon;
  col=mix(col,fogTint*(.87-.22*rain),cloud*cloud*.63);
 }
`;

// Periodic 3D Worley fields, generated once. The 3D sampler lets a ray cross
// rounded cloud lobes instead of stretching a single sheet along its path.
function volume(T){
 const n=80,total=n*n*n,field=new Float32Array(total);
 let seed=17117;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [cells,weight] of [[5,.61],[11,.27],[23,.12]]){
  const points=Float32Array.from({length:cells**3*3},rnd);
  const step=cells/n;
  for(let z=0,i=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,i++){
   const a=x*step,b=y*step,c=z*step;
   const u=a|0,v=b|0,w=c|0;
   let best=1;
   for(let k=w-1;k<=w+1;k++)for(let j=v-1;j<=v+1;j++){
    const row=(((k+cells)%cells)*cells+(j+cells)%cells)*cells;
    for(let r=u-1;r<=u+1;r++){
     const m=(row+(r+cells)%cells)*3;
     const dx=a-r-points[m],dy=b-j-points[m+1],dz=c-k-points[m+2];
     best=Math.min(best,dx*dx+dy*dy+dz*dz);
    }
   }
   field[i]+=weight*(1.-Math.sqrt(best));
  }
 }
 const texels=Uint8Array.from(field,f=>Math.max(0,Math.min(255,128+377*(f-.474))));
 const tex=new T.Data3DTexture(texels,n,n,n);
 tex.format=T.RedFormat;tex.type=T.UnsignedByteType;
 tex.minFilter=tex.magFilter=T.LinearFilter;
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.needsUpdate=true;
 return tex;
}

// Bilinear sampling of the same repeat-wrapped noise texture as the GPU.
// The local sun updates even when the motorcycle and the clock are stopped.
export function skyMotion(T,U){
 U.cloudVolume={value:volume(T)};
 const image=U.billow.value.image,w=image.width,h=image.height;
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d');
 ctx.drawImage(image,0,0);
 const pixels=ctx.getImageData(0,0,w,h).data;
 const level=new Float32Array(w*h);
 for(let i=0;i<level.length;i++){
  const j=4*i;
  level[i]=(.46*pixels[j]+.34*pixels[j+1]+.20*pixels[j+2])/255;
 }
 const sample=(x,y)=>level[((x%w+w)%w)+((y%h+h)%h)*w];
 const mix=T.MathUtils.lerp;
 const wind=U.upperWind={value:new T.Vector4()};
 const blend=U.upperBlend={value:0};
 const shade=U.localShade={value:0};
 let start,stage=0;
 return (dt,e,car)=>{
  start??=new T.Vector2(car.x,car.z);
  const p=e.time/144,phase=p%1;
  // Alternate advection windows to prevent stretching over long stops.
  const periods=Math.floor(2*p);
  const dx=U.drift.value.x*2.06-(car.x-start.x)*.52;
  const dz=U.drift.value.y*2.06-(car.z-start.y)*.52;
  if(stage!==periods){
   if(periods%2){start.ax=dx;start.az=dz}
   else{start.bx=dx;start.bz=dz}
   stage=periods;
  }
  wind.value.set(dx-(start.ax||0),dz-(start.az||0),dx-(start.bx||0),dz-(start.bz||0)).multiplyScalar(.00078);
  blend.value=.5-.5*Math.cos(phase*Math.PI*2);
  const k=(1010-car.y)/Math.max(.09,e.sun.y);
  let x=(car.x+k*e.sun.x-2.9*U.drift.value.x)*.00068*w-.5;
  let y=(car.z+k*e.sun.z-2.9*U.drift.value.y)*.00068;
  y=(U.billow.value.flipY?1-y:y)*h-.5;
  const u=Math.floor(x),v=Math.floor(y);
  const field=mix(mix(sample(u,v),sample(u+1,v),x-u),
                  mix(sample(u,v+1),sample(u+1,v+1),x-u),y-v);
  const f=T.MathUtils.smoothstep(field,.522-e.cloud*.157,.681-e.cloud*.15);
  shade.value=mix(shade.value,f,1-Math.exp(-dt*4.6));
  return 1-.424*shade.value*(1-e.night)*(1-.86*e.cloud);
 };
}
