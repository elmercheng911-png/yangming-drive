// Folded calcite bands share a world-space field across the DEM, cliff and old road.
import * as T from '../vendor/three.module.min.js';
export const mineralGLSL=`
// Geology is zoned by the mapped river corridor, not a polygonal geological map.
// The X references are in local TWD97, between Yanzikou and Cimu Bridge.
// All detail fields share one 3D phase across road cuts, riverbank and terrain.
float liwuCalcite(vec3 p) {
 float core=smoothstep(-7540.,-7200.,p.x)*(1.-smoothstep(-2690.,-2370.,p.x));
 return core*(1.-smoothstep(640.,1190.,p.y));
}
// Footprint-aware lines: do not broaden thin, distant veins to full pixels.
float liwuSeam(float phase,float thickness){
 float fw=clamp(fwidth(phase),.0005,.42);
 float d=abs(fract(phase)-.5);
 return (1.-smoothstep(thickness*.35,thickness+.62*fw,d))*
        thickness/(thickness+.29*fw)*(1.-smoothstep(.17,.4,fw));
}
vec3 liwuStone(vec3 p, float above, float pit, out float relief){
 float core=liwuCalcite(p);
 vec2 q=vec2(dot(p,vec3(.82,.12,.57)),p.y-.19*p.z+.058*p.x);
 vec2 r=vec2(dot(p,vec3(-.57,.06,.82)),p.y-.11*p.x-.09*p.z);
 vec3 shear=texture2D(billow,q*.0078+p.xz*.004).rgb;
 vec3 fold=texture2D(billow,r*.023+q*.011+shear.gr*.19).rgb;
 // rockMap is sRGB and sampled in linear space. Normalise the muted
 // source microstructure before using it to perturb calcite, never as
 // the colour of the rock. Mid-grey in this image is near 0.08 linear.
 vec3 crust=clamp(vec3(.15,.173,.2)+sqrt(texture2D(rockMap,r*vec2(.067,.093)+shear.gr*.082).rgb)*vec3(.92,.93,1.42),0.,1.);
 vec3 rock=clamp(vec3(.15,.173,.2)+sqrt(texture2D(rockMap,q*vec2(.075,.041)+fold.rb*.053).rgb)*vec3(.92,.93,1.42),0.,1.);
 vec3 grain=texture2D(grit,q*.25+r*.12).rgb;
 vec3 flow=texture2D(billow,p.xz*.068+vec2(.0024*p.y)+.028*rock.gr).rgb;
 float rust=smoothstep(.46,.76,flow.g+.18*(rock.g-.45)+.38*(shear.b-.46));
 float waterline=above+.96*(fold.g-.5)+.42*(rock.b-.5);
 float scoured=1.-smoothstep(2.,14.,waterline+5.*(shear.g-.47));
 float warp=4.62*(shear.g-.39)+1.14*(fold.b-.47)+.42*(rock.r-.42)+.46*(crust.g-.43);
 // Break up the two joint families at the metre and outcrop scales.
 // Staggering and termination avoid a regular grid across entire walls.
 float bend=sin(.067*q.x+.058*q.y+1.1*shear.g);
 float shearAxis=.46*bend+.37*sin(.16*r.x-.078*p.y+2.4*fold.g);
 float fracture=dot(p,vec3(.085,-.029,-.096))+.162*warp+.034*(grain.b-.5)+shearAxis;
 float slip=fract(fracture);
 float strata=dot(p,vec3(.178,.196,-.058))+warp+.31*slip;
 float foldAxis=sin(.047*p.y+.011*p.x+.035*p.z+2.5*shear.g);
 float band=strata+1.73*foldAxis;
 float line=liwuSeam(.478*band+.07*rock.g,.019+.036*fold.g);
 float chip=liwuSeam(1.94*band-.36*rock.b,.056);
 float joint=liwuSeam(fracture+.086*fold.g,.003+.008*crust.b)
             *smoothstep(.24,.6,.61*fold.r+.39*shear.r);
 float split=liwuSeam(dot(p,vec3(.095,.136,.104))+.116*warp+.015*grain.b-.33*shearAxis+.2*fold.r,.009)
             *smoothstep(.31,.68,.68*fold.g+.32*shear.g);
 float shade=smoothstep(-.86,1.13,.29*sin(band*2.37)+.39*sin(.66*band+.23*rock.r)
                  +1.88*(rock.g+crust.g-.85)+1.51*(shear.r-.41)+.89*(grain.b-.49));
 float layers=smoothstep(.07,.9,fold.g+.25*sin(strata*4.)+.2*(crust.r-.49));
 vec3 pale=mix(vec3(.104,.107,.114),vec3(.476,.448,.406),shade);
 vec3 gneiss=mix(vec3(.085,.081,.071),vec3(.327,.329,.301),.68*layers+.32*shade);
 vec3 c=mix(gneiss,pale,core);
 // Dark, rain-washed joints offset polished white beds; iron stains emerge
 // above the stream. The lower few metres are smoother and paler.
 c+=vec3(.158,.156,.149)*(.28+.72*core)*(line+.32*chip);
 c=mix(c,vec3(.4,.421,.424)+.158*(shade-.45),.40*scoured);
 c*=.63+.37*rock.r+.37*crust.g+.42*(grain.g-.52)+.38*(fold.b-.48);
 c*=mix(vec3(1.),vec3(.88,.69,.504),rust*(1.-.89*scoured)*(.8-.19*core));
 c*=1.-(.36-.24*scoured)*smoothstep(.41,.68,flow.r+.14*crust.r+.14*(fold.b-.5));
 c*=(1.-.58*joint)*(1.-.36*split*(.19+.89*flow.b));
 c*=.48+.52*smoothstep(.06,1.41,waterline);
 vec3 moss=vec3(.045,.060,.018)*(.35+.87*grain.g);
 float film=smoothstep(.55,.82,.56*flow.b+.44*shear.r+.32*(rock.r-.36))*smoothstep(1.,6.,waterline);
 c=mix(c,moss,film*(.63-.23*core));
 relief=(rock.r*.122+.021*grain.g+.13*crust.b-.037*joint-.018*split+.012*line)
       *(1.-.47*scoured);
 return max(c,vec3(.011))*(1.-.89*pit);
}
vec3 liwuNormal(vec3 eye,vec3 n,float relief){
 vec3 dx=dFdx(eye),dy=dFdy(eye),a=cross(dy,n),b=cross(n,dx);
 float area=dot(dx,a);
 vec3 h=dFdx(relief)*a+dFdy(relief)*b;
 return normalize(n-clamp(h*sign(area)/max(abs(area),.000001),vec3(-.33),vec3(.33)));
}
`;
export function marble(U,bank=false){
 const m=new T.MeshStandardMaterial({roughness:.84,side:T.DoubleSide,shadowSide:T.DoubleSide});
 m.customProgramCacheKey=()=>bank?'liwu-bank-2':'liwu-bluff-2';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  const v='varying vec3 localRock; varying vec2 shore;\n';
  s.vertexShader=v+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   localRock=position;
   shore=${bank?'uv':'vec2(90.,0.)'};
  `);
  s.fragmentShader=v+'uniform sampler2D billow,grit,rockMap;uniform float wet,snow;\n'+mineralGLSL+
   s.fragmentShader.replace('#include <map_fragment>',`
    float relief;
    diffuseColor.rgb=liwuStone(localRock,shore.x,shore.y,relief)*(1.-.28*wet);
   `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=liwuNormal(-vViewPosition,normal,relief);
    roughnessFactor-=.29*(1.-smoothstep(0.,2.7,shore.x))+.25*wet+.052*liwuCalcite(localRock);
   `);
 };
 return m;
}

