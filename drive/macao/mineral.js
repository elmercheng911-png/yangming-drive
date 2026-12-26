// Focused ride only. The bridge and approach meshes have baked world-space
// vertices. Project from a common local origin to preserve millimetre detail
// across the ends of precast sections and the edges of the paving atlas.
export function mineralFinish(material,U,origin,kind){
 if(!globalThis.document?.documentElement?.hasAttribute('data-helmet-trial')||!U?.grit)return;
 const original=material.onBeforeCompile;
 material.defines.MACAO_CAST=kind; // 1 exposed concrete, 2 pavers, 3 painted faces
 material.metalness=0;
 material.onBeforeCompile=function(s,r){
  original.call(this,s,r);
  Object.assign(s.uniforms,{maStone:U.grit,maWet:U.wet,maRain:U.rain,maSnow:U.snow,maAnchor:{value:origin}});
  s.vertexShader='uniform vec3 maAnchor;varying vec3 maPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
     #ifdef USE_INSTANCING
      maPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz-maAnchor;
     #else
      maPoint=position-maAnchor;
     #endif
    `);
  s.fragmentShader='uniform sampler2D maStone;uniform float maWet,maRain,maSnow;varying vec3 maPoint;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 maEdgeX=dFdx(maPoint),maEdgeY=dFdy(maPoint);
    vec3 maCross=cross(maEdgeX,maEdgeY);
    vec3 maN=maCross*inversesqrt(max(1.e-18,dot(maCross,maCross)));
    float maTop=smoothstep(.49,.96,maN.y);
    vec2 maFace=abs(maN.y)>.79?maPoint.xz:vec2(abs(maN.z)>abs(maN.x)?maPoint.x:maPoint.z,maPoint.y);
    vec3 maGrain=texture2D(maStone,maFace*.31).rgb;
    vec3 maPea=texture2D(maStone,mat2(.8,.6,-.6,.8)*maFace*.102).rgb;
    vec3 maWeep=texture2D(maStone,maFace*vec2(.062,.008)+.427).rgb;
    float maDetail=1.-smoothstep(.007,.044,max(length(maEdgeX),length(maEdgeY)));
    float maVoid=(1.-smoothstep(.18,.335,.63*maGrain.r+.37*maPea.b))*maDetail;
    float maPatch=smoothstep(.315,.715,.51*maWeep.b+.3*maPea.g+.19*maGrain.r);
    float maScale=smoothstep(.53,.78,maWeep.r*.59+maPea.b*.41);
    float maFilm=clamp(.085*maPatch+maWet*(.24+.43*maPatch+.29*maTop)+maRain*.11,0.,1.)
                 *(1.-.64*maVoid)*(1.-maSnow*.87);
    #if MACAO_CAST == 3
     const float maPorosity=.40;
    #elif MACAO_CAST == 2
     const float maPorosity=.72;
    #else
     const float maPorosity=1.;
    #endif
    float maStain=maPorosity*maScale*(1.-.72*maTop);
    diffuseColor.rgb*=1.+maPorosity*(.29*(maGrain.g-.52)+.23*(maPea.r-.50)-.29*maVoid);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.845,.732),maStain);
    diffuseColor.rgb*=vec3(1.)-maFilm*vec3(.255,.225,.185);
    // Fine depressions break up highlights. A wet film partially fills the pores.
    float maRelief=(.00081*(maGrain.b-.5)+.00157*(maPea.r-.5)-.00124*maVoid)*
                   maDetail*maPorosity*(1.-.63*maFilm);
  `)
  .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    float maDry=clamp(.38*roughnessFactor+.43+.052*maPorosity-.145*maTop+
                     .17*(maPea.g-.5)+.11*maVoid+.059*maStain,.49,.96);
    float maGlaze=.365-.112*maTop+.087*maVoid+.097*(maGrain.r-.5);
    roughnessFactor=mix(maDry,maGlaze,maFilm);
  `)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    // Surface gradient in metres, followed by the ordinary Three.js
    // directional light, shadow and environment BRDF passes.
    vec3 maTx=dFdx(-vViewPosition),maTy=dFdy(-vViewPosition);
    vec3 maA=cross(maTy,normal),maB=cross(normal,maTx);
    float maDet=dot(maTx,maA);
    vec3 maTilt=(maA*dFdx(maRelief)+maB*dFdy(maRelief))*sign(maDet)/max(abs(maDet),1.e-9);
    normal=normalize(normal-maTilt*min(1.,.29/max(.001,length(maTilt))));
  `);
 };
}
