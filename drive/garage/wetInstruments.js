// Local normals for rain resting on the small dial crystals. The visor
// remains entirely the helmet pass's responsibility. No duplicate overlay.
import * as T from '../vendor/three.module.min.js';
import {riderLight} from '../ride/closeup.js';
const ready=new WeakSet();
export function wetInstruments(body,mode){
 if(ready.has(body))return;
 ready.add(body);
 body.traverse(o=>{
  const m=o.material;
  if(o.name!=='Instrument crystal'||!m?.isShaderMaterial||m.defines?.DASH_CABIN)return;
  const p=o.geometry.parameters,r=p?.outerRadius||0;
  const size=new T.Vector2(p?.width||2*r,p?.height||2*r);
  if(Math.min(size.x,size.y)<.01)return;
  Object.assign(m.uniforms,{
   coastDialActive:mode,coastDialRain:riderLight.shieldRain,coastDialTime:riderLight.shieldClock,
   coastDialSize:{value:size}
  });
  m.fragmentShader=`
   uniform vec2 coastDialSize;
   uniform float coastDialActive,coastDialRain,coastDialTime;
   vec3 microLens(vec2 coord,float scale,float t){
    vec2 cell=coord*scale;
    vec3 d=fract(floor(cell).xyx*vec3(.193,.221,.379)+scale*.0017);
    d+=dot(d,d.yxz+17.95);
    vec3 seed=fract(d.xyx*d.yzz+d);
    float age=fract(seed.y+t*(.52+.83*seed.z));
    float a=smoothstep(.0,.2,age)*(1.-smoothstep(.67,1.,age));
    float shape=(.047+.149*seed.z)*a;
    vec2 diff=fract(cell)-(.26+.48*seed.xy)+vec2(0.,age*age*.07);
    diff.y*=.83;
    float edge=max(.018,min(.09,length(fwidth(cell))*.51));
    float weight=smoothstep(.017,.142,coastDialRain)
           *smoothstep(seed.x,seed.x+.09,coastDialRain*.72)
           *(1.-smoothstep(shape-edge,shape+edge,length(diff)));
    return vec3(diff/max(.06,shape),1.)*weight;
   }
  `+m.fragmentShader.replace('vec3 R=reflect(-V,N);',`
   // Align drop normals with the actual crystal basis. The probe, moving
   // rider silhouette and soft shadow test below then relight every bead.
   if(coastDialActive>2.5&&coastDialRain>.018){
    vec2 dialP=faceUV*coastDialSize;
    vec3 droplets=microLens(dialP,153.,coastDialTime*.39)
                  +microLens(dialP,321.,coastDialTime*.65)*.63;
    vec3 dx=dFdx(eyeToGlass),dy=dFdy(eyeToGlass);
    vec2 du=dFdx(dialP),dv=dFdy(dialP);
    vec3 u=dx*dv.y-dy*du.y,w=dy*du.x-dx*dv.x;
    float inv=sign(du.x*dv.y-du.y*dv.x)*inversesqrt(max(1.e-20,max(dot(u,u),dot(w,w))));
    N=normalize(N+.67*(u*droplets.x+w*droplets.y)*inv);
   }
   vec3 R=reflect(-V,N);`);
  m.needsUpdate=true;
 });
}
