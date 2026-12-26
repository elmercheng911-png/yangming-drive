// Local reflection probe is shared with the player, except during cube rendering.
// Keep the actual per-part PBR materials including double-skin lenses and glass.
import {riderLight} from '../ride/closeup.js';
const paints=new WeakMap(), ready={value:0}, probe={value:null};
function bind(renderer){
 const target=renderer.getRenderTarget(),box=riderLight.rideCube.value;
 probe.value=target?.isWebGLCubeRenderTarget||target?.texture===box||!riderLight.rideGloss.value?null:box;
 ready.value=probe.value?1:0;
}
export function coat(source,hex){
 let variants=paints.get(source);
 if(!variants){variants=new Map();paints.set(source,variants)}
 const body=!!source.userData.paint,code=body?hex:0;
 if(variants.has(code))return variants.get(code);
 const m=source.clone();variants.set(code,m);
 if(body)m.color.setHex(hex);
 m.userData.civic=true;
 if(!m.isMeshStandardMaterial||m.map)return m;
 const glass=m.transparent;
 if(!body&&!glass&&m.roughness>.43)return m;
 m.forceSinglePass=glass;m.onBeforeRender=bind;
 m.customProgramCacheKey=()=>glass?'transparent-shell-4':body?'coat-4':'trim-4';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{roadBox:probe,probeAvailable:ready,roadDamp:riderLight.rideWet});
  s.fragmentShader='uniform float probeAvailable,roadDamp; uniform samplerCube roadBox;\n'+s.fragmentShader
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(1.-.15*roadDamp),.103,1.);')
  .replace('#include <lights_fragment_end>',`
  #include <lights_fragment_end>
  vec3 vv=normalize(vViewPosition);
  float nv=clamp(abs(dot(vv,normal)),0.,1.);
  float edge5=pow(1.-nv,5.);
  ${glass?`
    // Fresnel and absorption path through tinted glass. No screen-space
    // refraction is claimed: behind the surface the true cabin is visible.
    float cosIn=sqrt(1.-(1.-nv*nv)/2.2801);
    diffuseColor.a=min(.968,1.-pow(1.-min(.94,diffuseColor.a),1./cosIn)+.28*edge5);
  `:''}
  if(probeAvailable>.5){
   vec3 R=inverseTransformDirection(reflect(-vv,normal),viewMatrix);
   float lodP=clamp(.36+material.roughness*6.72,.55,4.75);
   vec3 reflected=min(textureLod(roadBox,R,lodP).rgb,vec3(4.));
   vec3 f=mix(material.specularColor,vec3(1.),edge5);
   vec3 gloss=reflected*f*(1.-.47*material.roughness);
   reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,gloss,${glass?'.87':body?'.54':'.66'});
   ${body?`
    vec3 clear=textureLod(roadBox,R,1.0+.28*(1.-roadDamp)).rgb;
    reflectedLight.indirectSpecular+=min(clear,vec3(4.))*(.04+.96*edge5)*(.43+.10*roadDamp);
   `:''}
  }`);
 };
 return m;
}