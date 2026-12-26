// One dielectric response per surface. Shared by the coast and mountain roads.
// Both aggregate and the overlying water layer use the renderer's light/shadow
// loop, with environment radiance selected before its GGX energy integration.
export function coatRoad(s,{point,grain,lane,polish,pool,water,frost,paint,cover,paved}){
 const prepare=`
 #ifdef USE_CLEARCOAT
  vec3 tarPos=${point},tarNoise=${grain};
  float tarTrack=clamp(${lane},0.,1.),tarBuff=clamp(${polish},0.,1.);
  float tarPaint=clamp(${paint},0.,1.),tarDrift=clamp(${frost},0.,1.);
  float tarSolid=clamp(${paved},0.,1.)*(1.-tarDrift);
  float tarCover=clamp(${cover},0.,1.);
  float tarSaturation=clamp(${water},0.,1.)*(1.-tarCover);
  float tarPool=smoothstep(.35,.89,(${pool})+.13*tarTrack+.23*(tarNoise.b-.5));
  float tarFilm=smoothstep(.09,.80,tarSaturation)*(.55+.45*tarPool);
  float tarDistance=length(vViewPosition);
  float tarPolish=clamp(.39*tarTrack+.39*tarBuff+.58*tarPaint+.23*(tarNoise.x-.46),0.,1.);
  float tarFine=1.-smoothstep(.014,.113,length(fwidth(tarPos)));
  // Static chip-scale variation is filtered as a pixel covers more stones.
  // A polished wheel strip has narrower lobes than the shoulders.
  float dryWidth=.812-.192*tarPolish+.13*(tarNoise.y-.5);
  material.roughness=mix(material.roughness,clamp(mix(dryWidth,.54-.09*tarPool,tarFilm)+geometryRoughness,.39,.94),tarSolid);
  material.specularColor=mix(material.specularColor,vec3(mix(.034,.013,tarFilm)),tarSolid);
  float chips=smoothstep(.43,.75,tarNoise.g* .72+tarNoise.b*.28)*tarFine;
  float drySpec=.055+.115*tarPolish+.060*chips;
  material.clearcoat=tarSolid*mix(drySpec,.98,tarFilm);
  material.clearcoatF0=vec3(mix(.043,.02037,tarFilm));
  float dryCoat=.453-.116*tarPolish-.043*chips;
  float liquidCoat=.275-.185*tarPool+.024*rain;
  material.clearcoatRoughness=clamp(mix(dryCoat,liquidCoat,tarFilm)+geometryRoughness+.022*(1.-tarFine),.085,.53);
  // Exposed stone facets resolve on dry surfaces. Bridging water smooths
  // them but does not level the hill or erase the crossfall.
  float surfaceDetail=mix(.91-.27*tarPaint,.24-.205*tarPool,tarFilm);
  clearcoatNormal=normalize(mix(nonPerturbedNormal,normal,surfaceDetail));
  if(rain*tarFilm*tarPool>.01&&tarDistance<30.){
   vec2 p=tarPos.xz*3.68,cell=floor(p);
   vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
   h+=dot(h,h.yzx+19.19);
   vec3 seed=fract((h.xxy+h.yzz)*h.zyx);
   vec2 d=fract(p)-.5-.23*(seed.xy-.5);
   float age=fract(clockT*1.8+seed.z),r=length(d);
   float x=r-.36*age;
   float wave=sin(105.*x)*exp(-440.*x*x)*(1.-age)*smoothstep(.0,.12,age);
   vec2 tilt=wave*d/max(r,.001)*rain*tarFilm*tarPool*tarFine*.057;
   clearcoatNormal=normalize(clearcoatNormal+mat3(viewMatrix)*vec3(tilt.x,0.,tilt.y));
  }
 #endif
 `;
 const probe=`
 #if defined(USE_CLEARCOAT) && defined(RE_IndirectSpecular)
  if(mirrorOn>.5&&tarFilm>.014&&tarSolid>.01&&tarDistance<58.){
   vec3 n=inverseTransformDirection(geometryClearcoatNormal,viewMatrix);
   vec3 toEye=inverseTransformDirection(geometryViewDir,viewMatrix);
   vec3 ray=reflect(-toEye,n);
   vec3 planeRay=reflect(-toEye,roadPlane.xyz);
   float tangentError=abs(dot(roadPlane,vec4(tarPos,1.)));
   // Reflect rays about the local micro-normal. Confidence falls at crests,
   // sharp changes of grade and the edge of the reflected frustum.
   vec3 samplePos=tarPos+(ray-planeRay)*min(.59*tarDistance,6.5);
   vec4 screen=mirrorVP*vec4(samplePos,1.);
   vec2 hit=.5+.5*screen.xy/max(.00001,screen.w);
   float edge=1.-smoothstep(.398,.493,max(abs(hit.x-.5),abs(hit.y-.5)));
   float reach=1.-smoothstep(24.,58.,tarDistance);
   float valid=step(.01,screen.w)*edge*reach*(1.-smoothstep(.12,.82,tangentError));
   valid*=1.-smoothstep(.008,.132,length(planeRay-ray));
   // Convolve the reflected scene at the footprint of the water film.
   // Keep direct sunlight in the shadowed BRDF, never in this capture.
   float blur=clamp(log2(1.+206.*pow2(material.clearcoatRoughness)),.7,5.8);
   vec3 reflectedScene=textureLod(mirrorMap,clamp(hit,.001,.999),blur).rgb;
   clearcoatRadiance=mix(clearcoatRadiance,reflectedScene,valid*tarFilm);
  }
 #endif
 `;
 s.fragmentShader='uniform vec4 roadPlane;uniform float roadPass;\n'+s.fragmentShader
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n'+prepare)
  .replace('#include <lights_fragment_end>',probe+'\n#include <lights_fragment_end>')
  // The HDR scene uses RGB for colour. Tag resolved road surfaces in its
  // unused alpha channel so post rays cannot paint a second wet reflection.
  .replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(roadPass>.5)gl_FragColor.a=0.;');
}
