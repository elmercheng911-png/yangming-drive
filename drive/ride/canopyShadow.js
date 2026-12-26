// Vary the sun's penumbra with actual caster distance. The directional
// camera covers 96 m with a 314 m depth range. A contact edge on a lever
// should stay much sharper than a leaf shadow from eight metres overhead.
import {ShaderChunk} from '../vendor/three.module.min.js';
const shadow=`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
// Visibility of the directional source. Depth and receiver are both in
// the light's orthographic coordinates. Blockers near the bike have a
// sharp edge. Foliage projects a wider penumbra at the same angular radius.
float rideSunVisibility(sampler2D shadowTex,vec3 p,float bias){
 if(any(greaterThan(abs(p-.5),vec3(.4999))))return 0.;
 vec2 texel=1./vec2(textureSize(shadowTex,0));
 vec2 centre=(floor(p.xy/texel)+.5)*texel;
 vec2 shift=(p.xy-centre)/texel;
 float blocked=0.,total=0.,dist=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 tap=vec2(float(x),float(y)),uv=centre+tap*texel;
  float depth=unpackRGBAToDepth(textureLod(shadowTex,uv,0.));
  float delta=(p.z+bias-depth)*314.;
  // Quadratic B-spline PCF, continuous across texels even when the sun
  // image magnifies a tiny break between the hand and the switchgear.
  vec2 d=abs(tap-shift),q=1.5-d;
  vec2 weight=mix(.75-d*d,.5*q*q,step(vec2(.5),d));
  float hit=weight.x*weight.y*smoothstep(-.001,.0025,delta);
  blocked+=hit;
  total+=hit*step(.45,delta);
  dist+=hit*max(0.,delta-.45);
 }
 if(total<.001)return clamp(1.-blocked,0.,1.);
 // Stable screen-independent disk. Keep opaque shade at full coverage.
 float radius=clamp(.00465*dist/total,.012,.093),soft=0.;
 vec2 axis=vec2(.528,.849);
 for(int i=0;i<16;i++){
  float r=radius*sqrt((float(i)+.5)/16.);
  float depth=unpackRGBAToDepth(textureLod(shadowTex,p.xy+axis*(r/96.),0.));
  soft+=step(depth,p.z+bias-(.043+1.3*r)/314.);
  axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
 }
 float exposed=1.-mix(blocked,soft/16.,.8*smoothstep(.012,.047,radius));
 // Remove isolated depth leaks before feeding a high radiance specular lobe.
 return exposed*smoothstep(.025,.175,exposed);
}

float canopyVisibility(sampler2D depthTex,vec2 texSize,float intensity,float bias,float radius,vec4 coord){
 vec3 p=coord.xyz/coord.w;
 float margin=max(abs(p.x-.5),abs(p.y-.5));
 if(margin>=.499||p.z<=0.||p.z>=1.)return 1.;
 float visibility=rideSunVisibility(depthTex,p,bias);
 return mix(1.,visibility,intensity*(1.-smoothstep(.438,.499,margin)));
}
#endif
`;
export function canopyShadow(shader){
 const begin=ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap','canopyVisibility( directionalShadowMap');
 shader.fragmentShader=shader.fragmentShader
  .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+shadow)
  .replace('#include <lights_fragment_begin>',begin);
}
