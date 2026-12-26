import * as T from '../vendor/three.module.min.js';
// MOI 20 m DTM. Sky view, eastern/western horizon sectors and curvature.
// The same texture covers both local frames. Sample in island coordinates.
let field;
export function horizon(){
 return field??=(async()=>{
  const a=await fetch(new URL('./exposure.bin',import.meta.url));
  if(!a.ok)throw Error('合歡山地形光照 '+a.status);
  const bytes=new Uint8Array(await a.arrayBuffer());
  if(bytes.length!==2944*1536*4)throw Error('地形光照資料長度');
  const tex=new T.DataTexture(bytes,2944,1536);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex
 })()
}
export const hLight=`
uniform sampler2D liwuSky;
uniform vec3 solar;
vec4 liwuAt(vec2 p){
 vec2 uv=((p-vec2(-49880.,92080.))*.05+.5)/vec2(2944.,1536.);
 return texture2D(liwuSky,uv);
}
float landLight(vec4 field){
 float horiz=mix(field.b,field.g,smoothstep(-.28,.28,solar.x));
 float altitude=asin(clamp(solar.y,0.,1.))*.63662;
 float shade=(1.-smoothstep(horiz-.06,horiz+.08,altitude))*smoothstep(0.,.09,solar.y);
 return (.68+.37*field.r)*(.86+.26*field.a)*(1.-shade*.31);
}
`;
export const upperCover=`
 // Bands of fissile rock alternate with litter and wind-combed high meadows.
 vec2 eastField=islandW.xz;
 float reachLiwu=smoothstep(-47900.,-46200.,eastField.x)*(1.-smoothstep(-20800.,-18200.,eastField.x))*smoothstep(92500.,95300.,eastField.y)*(1.-smoothstep(108000.,110000.,eastField.y));
 if(reachLiwu>.0){
  vec4 horizonL=liwuAt(eastField);
  vec3 old=baseTint;
  vec2 bedUV=vec2(dot(eastField,vec2(.48,-.57))+.43*islandW.y,islandW.y*.87+dot(eastField,vec2(.09,.185)));
  vec3 lamina=texture2D(grit,bedUV*vec2(.038,.41)+.23*stand.rb).rgb;
  vec3 chip=texture2D(rockMap,bedUV*vec2(.082,.185)+.03*gravel.rb).rgb;
  float fold=abs(fract(.56*bedUV.y+.78*crowns.b+lamina.r*.35)-.5);
  vec3 schist=mix(vec3(.052,.049,.047),vec3(.28,.258,.219),smoothstep(.24,.86,.65*chip.g+.28*stand.g+.27*(soil.b-.48)));
  schist*=.48+.5*lamina.b+.37*gravel.r+.26*smoothstep(.01,.092,fold);
  float alphaRock=smoothstep(.36,.86,escarpment+.45*(crowns.b-.49)+.3*(lamina.g-.43));
  float meadow=smoothstep(2820.,3210.,islandW.y+96.*(stand.g-.5))*(1.-alphaRock);
  vec3 windswept=texture2D(grit,eastField*vec2(.29,.62)+.024*stand.rg+islandW.y*.15).bgr;
  float bronze=smoothstep(.25,.73,.43*soil.r+.19*horizonL.r+.2*stand.g+.18*gust.g);
  vec3 tussock=mix(vec3(.039,.073,.019),vec3(.254,.208,.086),bronze);
  tussock*=.32+.61*windswept.r+.6*gust.r+.24*crowns.b+.31*(gravel.g-.5);
  vec3 forestSoil=mix(vec3(.037,.026,.014),vec3(.115,.126,.056),smoothstep(.23,.72,stand.g+.35*(lamina.g-.51)));
  baseTint=mix(baseTint,forestSoil*(.47+gravel.g+.27*lamina.r),.43*(1.-distant));
  baseTint=mix(baseTint,schist,.89*alphaRock);
  baseTint=mix(baseTint,tussock,meadow);
  baseTint=mix(old,baseTint*landLight(horizonL),reachLiwu);
 }
`;