// Installed only by the standalone mountain trial. Mesh positions are in metres.
import {canopyShadow} from './canopyShadow.js';
export const trialDetail=()=>typeof document!=='undefined'&&!!document.documentElement?.hasAttribute('data-helmet-trial');
// This is a linear HDR reflection probe, independent of the mirrors.
export const riderLight={shieldRain:{value:0},shieldClock:{value:0},rideCube:{value:null},rideGloss:{value:0},rideWet:{value:0},hideNormal:{value:null},hideArm:{value:null}};
// One active rider. Rig points are in the local frame of the fuel tank.
export const rideRig=new Float32Array(30);
const nearPaint=`
 varying mat3 paintView;
 uniform vec3 rigPoint[10];
 // Soft intersection of a reflection ray with an articulated capsule.
 float cover(vec3 p,vec3 d,vec3 a,vec3 b,float r){
  vec3 v=b-a,h=a-p;
  vec3 across=v-dot(d,v)*d;
  float f=clamp(-dot(h,across)/max(dot(across,across),1.e-7),0.,1.);
  vec3 q=h+f*v;
  float t=max(0.,dot(q,d));
  float blur=.003+.019*t;
  return 1.-smoothstep(r-blur,r+blur,length(q-d*t));
 }
 float nearOcclusion(vec3 p,vec3 d,out vec3 surface){
  vec3 head=rigPoint[0],neck=.5*(rigPoint[1]+rigPoint[2]);
  float hit=cover(p,d,head,head+vec3(0.,.02,-.04),.149);
  // The underside of the helmet is dark. Only the curved shell above the
  // chin guard catches the sky, with a strip of smoked visor across the face.
  vec3 delta=head+vec3(0.,.01,-.02)-p;
  float t=dot(delta,d);
  vec3 n=d*(t-sqrt(max(0.,.149*.149-dot(delta,delta)+t*t)))-delta;
  float shell=hit*smoothstep(-.127,-.112,n.y);
  float glass=(1.-smoothstep(.046,.062,abs(n.y-.012)))*(1.-smoothstep(-.055,-.012,n.z));
  surface=mix(vec3(.029,.032,.037),vec3(.27,.256,.217),shell*(1.-.85*glass));
  surface*=1.-.51*shell*(1.-smoothstep(.004,.012,abs(abs(n.x)-.021)));
  hit=max(hit,cover(p,d,neck,neck+vec3(0.,-.295,.005),.155));
  for(int j=0;j<2;j++){
   hit=max(hit,cover(p,d,rigPoint[1+j],rigPoint[3+j],.078));
   hit=max(hit,cover(p,d,rigPoint[3+j],rigPoint[5+j],.061));
   hit=max(hit,cover(p,d,rigPoint[5+j],rigPoint[7+j],.048));
   hit=max(hit,cover(p,d,rigPoint[7+j],rigPoint[9],.015));
  }
  return hit;
 }
 // Blend the local probe with the already filtered image-based lighting,
 // preserving hue in very bright cloud reflections and direct sun glints.
 vec3 compressSky(vec3 light){
  float luma=dot(light,vec3(.2126,.7152,.0722));
  return light/(1.+.16*max(0.,luma-.83));
 }
`;
const noise=`
uniform samplerCube rideCube;
uniform float rideGloss,rideWet;
uniform float helmetDetail;
float grainHash(vec3 v){
 v=fract(v*vec3(.1031,.1030,.0973)); v+=dot(v,v.yxz+33.33);
 return fract((v.x+v.y)*v.z);
}
float grain3(vec3 p){
 vec3 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 vec3 i=vec3(1.,0.,0.);
 return mix(mix(mix(grainHash(a),grainHash(a+i),b.x),
            mix(grainHash(a+i.yxz),grainHash(a+i.xxy),b.x),b.y),
            mix(mix(grainHash(a+i.yyx),grainHash(a+i.xyx),b.x),
            mix(grainHash(a+i.yxx),grainHash(a+1.),b.x),b.y),b.z)-.5;
}
vec3 reliefNormal(vec3 n,vec3 p,float bump){
 vec3 dx=dFdx(p),dy=dFdy(p),u=cross(dy,n),v=cross(n,dx);
 float det=dot(dx,u);
 return normalize(n-sign(det)*(u*dFdx(bump)+v*dFdy(bump))/max(abs(det),1.e-10));
}
`;
const brushed=`
 float stepSize=length(fwidth(localP));
 float polish=helmetDetail*smoothstep(.57,.83,fcoat.x)*(1.-smoothstep(.32,.55,fcoat.y));
 float enamel=helmetDetail*(1.-smoothstep(.56,.66,fcoat.x))*smoothstep(.16,.34,fcoat.x)*(1.-smoothstep(.23,.34,fcoat.y));
 float grainFine=grain3(localP*556.)*(1.-smoothstep(.0008,.0026,stepSize));
 float spinFinish=step(4.5,code)*(1.-step(5.5,code));
 vec2 capAxis=localP.xz+vec2(0.,.195);
 float radius=length(capAxis);
 float marks=grain3(localP*vec3(37.,469.,497.));
 // Concentric tool marks on turned metal, straight grain on brushed stock.
 float spun=grain3(vec3(radius*812.,localP.y*41.,1.));
 marks=mix(marks,spun,spinFinish)*(1.-smoothstep(.00076,.0023,stepSize));
 float smudge=grain3(localP*32.)+.63*grain3(localP*76.);
 float brushedFinish=.121*marks+.057*smudge+.044*grainFine;
 // Reduce subpixel grain at oblique angles. Wet paint and chrome lose some
 // of the microtexture, but the milled cap and satin fasteners stay duller.
 float machining=mix(.17,1.,smoothstep(.11,.26,fcoat.y));
 float rMetal=.014+.033*machining+brushedFinish*machining-.031*rideWet;
 roughnessFactor=clamp(roughnessFactor+polish*rMetal+enamel*(.037*smudge-.041),.089,.99);
 diffuseColor.rgb*=1.+.49*enamel-.082*polish+.11*helmetDetail*grainFine;
 float surfaceMicrons=polish*machining*(.038*marks+.010*grainFine)+enamel*(.007*grainFine+.052*smudge);
`;
// Existing per-vertex metalness and roughness identify paint, cast alloy,
// moulded polymers and tyres on all of the mixed-material motorcycle meshes.
const palaceBase=`
 float studyFilm=smoothstep(.04,.85,rideWet);
 float studyMatte=(1.-smoothstep(.06,.19,fcoat.x))*smoothstep(.37,.59,fcoat.y);
 float studyRubber=studyMatte*smoothstep(.601,.726,fcoat.y);
 float studyCast=smoothstep(.48,.72,fcoat.x)*smoothstep(.17,.39,fcoat.y);
 float studyWear=grain3(localP*39.+vec3(4.031));
 float studyPore=abs(grain3(localP*214.))-.157;
 studyPore*=1.-smoothstep(.0012,.0047,stepSize);
 float studyFleck=grainFine*.76+studyPore*.53;
 float studyWet=studyFilm*(.71+.52*studyWear);
 roughnessFactor=clamp(roughnessFactor-.105*studyMatte-.10*studyWet*studyRubber+
   studyCast*(.081*studyWear+.118*studyPore)+studyMatte*(.16*grainFine+.079*studyPore),.067,.945);
 surfaceMicrons+=((.143*studyPore+.095*grainFine+.145*studyWear)*studyMatte+
    .043*studyFleck*studyCast+.024*studyPore*enamel)*(1.-.54*studyFilm);
 diffuseColor.rgb*=1.+enamel*(.043+.30*studyFleck-.108*studyWet)
   +studyCast*(.113*studyWear+.13*grainFine)+studyMatte*(.12+.19*grainFine+.18*studyPore-.18*studyWet);
`;
const palaceCoat=`
 #ifdef USE_CLEARCOAT
  material.clearcoatRoughness=mix(material.clearcoatRoughness,
   clamp(.089+.048*studyFleck-.036*studyFilm+geometryRoughness,.052,.24),enamel);
  material.specularColor+=diffuseColor.rgb*enamel*(.11+.32*studyFleck);
  material.roughness=clamp(material.roughness-.063*enamel+.027*studyWear,.077,.966);
 #endif
`;
const finishPaint=`
 #ifdef USE_CLEARCOAT
  // Transparent polyurethane over the coloured base, brushed metal outside it.
  material.clearcoat=enamel;
  // The clear layer follows the actual base surface incl. brushed relief.
  clearcoatNormal=normalize(mix(clearcoatNormal,normal,.45*enamel));
  material.clearcoatRoughness=clamp(.086+.031*smudge-.021*rideWet+geometryRoughness,.058,.29);
  material.roughness=mix(material.roughness,.296+.095*grainFine+.042*smudge,enamel);
  // Metallic basecoat is wider and tinted, under a colourless dielectric.
  material.specularColor+=enamel*diffuseColor.rgb*(.215+.29*grainFine);
 #endif
`;
const reflection=`
 if(rideGloss>.5&&helmetDetail>.5){
  vec3 V=normalize(vViewPosition);
  vec3 coatedRay=inverseTransformDirection(reflect(-V,normal),viewMatrix);
  float grazing=1.-clamp(dot(V,normal),0.,1.);
  float edge=pow(grazing,5.);
  float metal=(1.-enamel)*smoothstep(.31,.78,fcoat.x);
  float rough=material.roughness;
  #ifdef USE_CLEARCOAT
   rough=mix(rough,material.clearcoatRoughness,enamel);
  #endif
  // Convert the GGX lobe width to a mip footprint in the actual cube,
  // retaining the direction of passing trees even where the road slopes.
  float cubeSize=float(textureSize(rideCube,0).x);
  float footprint=max(rough*rough,geometryRoughness*1.7);
  float focus=clamp(log2(1.+cubeSize*.40*footprint),.32,6.);
  vec3 surroundings=textureLod(rideCube,coatedRay,focus).rgb;
  if(polish>.13){
   // The brush runs along the bar or around the turned cap. Spread the
   // lobe in the transverse direction instead of blurring all axes alike.
   vec3 line=mix(vec3(1.,0.,0.),vec3(-capAxis.y,0.,capAxis.x)/max(.001,radius),spinFinish);
   vec3 spread=inverseTransformDirection(paintView*line+vec3(1.e-6),viewMatrix);
   spread=cross(coatedRay,spread)*rough*rough*.68*machining;
   surroundings=.5*surroundings+.25*(textureLod(rideCube,coatedRay+spread,focus).rgb+
                                    textureLod(rideCube,coatedRay-spread,focus).rgb);
  }
  surroundings=compressSky(surroundings);
  reflectedLight.directDiffuse*=1.-.22*polish;
  reflectedLight.indirectDiffuse*=1.+.32*enamel;
  // The road probe excludes the motorcycle. Reduce sky reflection where
  // this pixel's reflected ray hits the moving rider or handlebars first.
  float occ=0.;
  if(enamel+polish>.1&&localP.y>.58&&localP.y<1.17&&abs(localP.z)<.47&&abs(localP.x)<.36){
   vec3 surface;
   occ=nearOcclusion(localP,normalize(reflect(-V,normal)*paintView),surface);
   vec3 ambient=textureLod(rideCube,vec3(.13,.93,-.11),6.).rgb;
   surroundings=mix(surroundings,ambient*surface,occ);
   reflectedLight.indirectSpecular*=1.-.62*occ;
  }
  vec3 fMetal=mix(material.specularColor,vec3(1.),edge);
  float trim=metal*(1.-smoothstep(.27,.54,rough));
  reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,
    surroundings*fMetal*(.93-.26*rough),.78*trim);
  #ifdef USE_CLEARCOAT
   vec3 varnish=surroundings*(.054+.88*edge)*(.81+.19*fcoat.w);
   clearcoatSpecularIndirect=mix(clearcoatSpecularIndirect*(1.-.83*occ),varnish,.86*enamel);
  #endif
 }
`;
const leatherHeader=`
 uniform sampler2D hideNormal,hideArm;
 varying mat3 clothView;
 varying vec4 clothAxis;
 vec3 leatherGrain(vec3 pos,vec3 axis,out vec2 leatherData){
  vec3 w=pow(abs(axis),vec3(4.));
  w/=max(.0001,w.x+w.y+w.z);
  vec2 a=pos.zy,b=pos.xz,c=pos.xy;
  vec2 sx=texture2D(hideNormal,a).xy*2.-1.;
  vec2 sy=texture2D(hideNormal,b).xy*2.-1.;
  vec2 sz=texture2D(hideNormal,c).xy*2.-1.;
  vec3 n=w.x*vec3(.0,sx.y,sx.x)+w.y*vec3(sy.x,.0,sy.y)+w.z*vec3(sz,.0);
  leatherData=w.x*texture2D(hideArm,a).rg+w.y*texture2D(hideArm,b).rg+w.z*texture2D(hideArm,c).rg;
  return n-axis*dot(axis,n);
 }
`;
const hides=`
 float closeup=helmetDetail*smoothstep(.28,.46,fabric.y)*(1.-smoothstep(.69,.82,fabric.y))*(1.-smoothstep(.075,.35,fabric.x));
 float glove=clothAxis.w;
 float texelSize=length(fwidth(posLocal));
 float pores=grain3(posLocal*629.)*(1.-smoothstep(.0009,.002,texelSize));
 float hide=grain3(posLocal*vec3(306.,205.,313.))+.41*pores;
 float wear=grain3(posLocal*48.);
 float creases=abs(grain3(posLocal*vec3(67.,171.,67.))+.24*wear);
 vec2 leatherData;
 vec3 leatherBump=leatherGrain(posLocal*mix(4.45,6.8,glove),normalize(clothAxis.xyz),leatherData);
 float polishWear=smoothstep(.026,.049,posLocal.y)*glove;
 float patina=.34*hide+.28*wear+.36*(creases-.2);
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.43,1.38,1.34)*(1.+patina+.09*polishWear)*leatherData.x,closeup);
 float scuff=.042*hide-.079*wear+.35*(leatherData.y-.50);
 roughnessFactor=clamp(roughnessFactor+closeup*(scuff-.061-.057*polishWear-.094*rideWet),.237,.99);
 float surfaceMicrons=closeup*(.095*hide+.14*creases+.16*wear);
`;
const leatherLight=`
 #ifdef USE_SHEEN
  material.sheenColor*=closeup*vec3(.59,.56,.51)*(1.-.44*rideWet);
  material.sheenRoughness=clamp(.47+patina*.21-.08*polishWear,.30,.71);
  material.specularColor*=1.+closeup*(.17+.11*polishWear);
 #endif
`;
const leatherBounce=`
 if(rideGloss>.5&&closeup>.01){
  vec3 V=normalize(vViewPosition);
  vec3 ray=inverseTransformDirection(reflect(-V,normal),viewMatrix);
  float rim=pow(1.-clamp(dot(normal,V),0.,1.),4.);
  float lod=log2(1.+float(textureSize(rideCube,0).x)*.38*material.roughness*material.roughness);
  vec3 light=textureLod(rideCube,ray,clamp(lod,2.35,6.)).rgb;
  float gloss=(.047+.15*rim)*(.99+patina*.38+.16*polishWear+.19*rideWet);
  vec3 broad=light*(gloss*leatherData.x)/(1.+.19*dot(light,vec3(.21,.72,.07)));
  reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,broad,.61*closeup);
 }
`;
export function closeup(shader,uniform,leather=false){
 canopyShadow(shader);
 Object.assign(shader.uniforms,riderLight);
 shader.uniforms.helmetDetail=uniform;
 if(leather)shader.vertexShader='varying mat3 clothView; varying vec4 clothAxis;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclothAxis=vec4(normal,coat.z);clothView=normalMatrix;');
 else {
  shader.uniforms.rigPoint={value:rideRig};
  shader.vertexShader='varying mat3 paintView;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaintView=normalMatrix;');
 }
 const grain=leather?'normal=normalize(normal+clothView*leatherBump*closeup*(.91-.14*glove-.21*rideWet));':'';
 shader.fragmentShader=noise+(leather?leatherHeader:nearPaint)+shader.fragmentShader
  .replace('#include <normal_fragment_begin>',(leather?hides:brushed+(globalThis.palaceStudy?palaceBase:''))+'\n#include <normal_fragment_begin>')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=reliefNormal(normal,-vViewPosition,surfaceMicrons*.001);'+grain)
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n'+(leather?leatherLight:finishPaint+(globalThis.palaceStudy?palaceCoat:'')))
  .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+(leather?leatherBounce:reflection));
}
