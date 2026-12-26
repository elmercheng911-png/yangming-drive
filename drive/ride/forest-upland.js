import {helmetForest} from './forest-plants.js';

// Local terrain treatment around Qixingshan. Keep the DEM, its normals
// and the vehicle contact surface intact. The same coordinates work under
// the mirrored camera, in rain and in the snow cover pass.
export const uplandGround=`
   vec2 shoulder=abs(WP.xz+vec2(2640.,1850.));
   float highCountry=(1.-smoothstep(1580.,2430.,shoulder.x))*
     (1.-smoothstep(1260.,2280.,shoulder.y))*smoothstep(476.,619.,WP.y);
   if(highCountry>.001){
    vec3 N=normalize(Wn);
    float incline=1.-abs(N.y);
    // Small ridges and drainage folds break up the large pale grass slopes.
    // Rotate the weathering field independently from the original aerial UVs.
    vec2 slopeUV=mat2(.917,.399,-.399,.917)*WP.xz;
    vec2 folds=(slopeUV+vec2(.29,-.47)*WP.y)*vec2(.0063,.0094)+.29*noise.bg;
    vec3 relief=texture2D(billow,folds).rgb;
    vec3 clumps=texture2D(billow,(slopeUV+.37*WP.y)*.042+.13*relief.rg).rgb;
    float exposure=smoothstep(645.,793.,WP.y+153.*(relief.b-.5)+55.*N.z+29.*N.x);
    float gully=smoothstep(.36,.64,.68*relief.g+.32*clumps.r);
    float shelter=smoothstep(.41,.75,.47*gully+.23*clumps.b+.25*relief.r+.15*noise.g);
    float woodland=clamp((1.-exposure)*(.38+.64*gully)+.85*shelter,0.,1.);
    float dryGrass=clamp(exposure*(1.-.79*shelter)+.24*(relief.r-.5),0.,1.);
    vec3 sod=mix(vec3(.046,.082,.031),vec3(.187,.168,.071),dryGrass);
    vec3 foliage=mix(vec3(.012,.033,.016),vec3(.055,.094,.036),clumps.g);
    vec3 cover=mix(sod,foliage,woodland*(.44+.56*smoothstep(21.,133.,dist)));
    float windrows=texture2D(grit,(slopeUV+vec2(.13,.61)*WP.y)*vec2(.064,.237)+.12*clumps.bg).g;
    cover*=max(.32,.94+.63*(relief.r-.5)+.74*(clumps.b-.5)+.57*(windrows-.5)+.29*(chips-.5));
    // Andesite breaks through the turf on the steepest cuts. Vertical
    // projections give the exposed faces an undistorted grain.
    float scar=smoothstep(.128,.375,incline+.091*(relief.g-.5)+.122*(clumps.b-.5)+.055*(windrows-.5));
    if(scar>.002){
     vec2 plane=vec2(.9*WP.y+.16*WP.x+.08*WP.z,.23*WP.y);
     vec3 fractureX=texture2D(rockMap,(plane+vec2(0.,WP.z))*.215).rgb;
     vec3 fractureZ=texture2D(rockMap,(plane+vec2(0.,WP.x))*.157).rgb;
     vec3 gritFace=mix(fractureZ,fractureX,smoothstep(.23,.69,abs(N.x)));
     float line=abs(fract(.283*plane.x+.19*clumps.b+.057*detail.g)-.5);
     float seam=(1.-smoothstep(.008,.049+fwidth(line),line))*(1.-smoothstep(31.,99.,dist));
     vec3 rock=mix(vec3(.098,.092,.082),vec3(.162,.127,.094),relief.b)*(.53+3.35*gritFace);
     rock*=.69+.48*clumps.b+.11*windrows-.27*seam;
     cover=mix(cover,rock,scar*(1.-.36*shelter));
    }
    surface=mix(surface,cover,highCountry*(.66+.29*smoothstep(15.,120.,dist)));
   }
   // The descent stays in humid forest until the fields near Sanhe.
   // A dark moss belt breaks up the foot of the steep, shaded road cuts.
   // Rock and humus are projected in world metres, independent of travel.
   float valleyFoot=smoothstep(22.,115.,WP.y)*(1.-smoothstep(535.,635.,WP.y));
   float valleyArea=smoothstep(1240.,1920.,-WP.z)*smoothstep(-2090.,-1380.,WP.x)
    *(1.-smoothstep(3170.,3650.,WP.x));
   float western=(1.-smoothstep(570.,940.,abs(WP.x+3450.)))*(1.-smoothstep(1430.,1850.,abs(WP.z-551.)));
   float valleyMix=max(valleyArea,western)*valleyFoot;
   if(valleyMix>.001){
    vec3 bankNormal=normalize(Wn);
    float cut=1.-abs(bankNormal.y);
    vec2 crossGrain=mat2(.79,.61,-.61,.79)*WP.xz;
    vec3 groveField=texture2D(billow,crossGrain*.016+noise.bg*.14).rgb;
    vec3 lichen=texture2D(grit,(crossGrain+.36*WP.y)*.35+.12*groveField.rg).rgb;
    float dampBank=smoothstep(.32,.75,groveField.r*.48+noise.g*.19+detail.r*.33);
    vec3 humus=mix(vec3(.064,.051,.028),vec3(.022,.051,.019),dampBank);
    humus*=.51+.67*lichen.b+.32*chips+.31*(groveField.g-.5);
    float bedrock=smoothstep(.10,.36,cut+.113*(groveField.b-.5)+.095*(lichen.r-.5));
    if(bedrock>.002){
     vec2 rockCoords=vec2(dot(WP.xz,vec2(.76,.64)),WP.y-.21*WP.x+.31*WP.z);
     vec3 basalt=texture2D(rockMap,rockCoords*.21).rgb;
     float moss=smoothstep(.41,.81,.41*groveField.b+.28*dampBank+.31*lichen.b);
     vec3 wall=mix(vec3(.095,.091,.076),vec3(.033,.056,.021),moss)*(.41+3.7*basalt);
     humus=mix(humus,wall,bedrock);
    }
    float bankMix=.37+.48*smoothstep(.022,.159,cut)+.12*dampBank;
    surface=mix(surface,humus,bankMix*valleyMix*(1.-smoothstep(58.,219.,dist)));
   }
   ${helmetForest?`
    // Ground under the trees: litter, fern beds and soil seams follow
    // drainage folds instead of the horizontal UVs of the aerial map.
    if(dist<440.){
     vec2 bankUV=mat2(.921,.389,-.389,.921)*WP.xz+WP.y*vec2(.37,-.69);
     vec3 colony=texture2D(billow,bankUV*.096+.126*detail.gb).rgb;
     vec3 litter=texture2D(grit,bankUV*1.21+.041*colony.rg).rgb;
     float seep=smoothstep(.28,.71,.47*colony.g+.26*detail.b+.27*litter.r);
     vec3 understory=mix(vec3(.067,.049,.025),vec3(.023,.055,.017),seep);
     float fleck=smoothstep(.61,.81,.66*litter.g+.34*colony.b);
     understory+=fleck*vec3(.062,.046,.022);
     float steep=1.-abs(normalize(Wn).y);
     vec3 loam=mix(understory,surface,.46+.41*smoothstep(.12,.36,steep));
     float dapple=clamp(.73+.72*(colony.r-.5)+.51*(litter.b-.5)+.38*(chips-.5),.29,1.18);
     surface=mix(surface,loam*dapple,1.-smoothstep(174.,440.,dist));
    }
   `:''}
`;

// The final roadside mesh is subdivided after the DTM was sampled. A
// vegetation anchor must lie on its actual triangle, especially near the
// hairpins where interpolating a new cross section creates hanging grass.
export function uplandSurface(geo,fallback,g){
 if(!geo?.index)return fallback;
 const p=geo.getAttribute('position').array,f=geo.index.array;
 const {min,max,floor}=Math,grid=new Map(),tiles=new Set(),cell=x=>floor(x/12);
 // Index only the corridor neighbouring the detailed hillsides. A large
 // coarse tile is cheap to reject even for the full north-coast mesh.
 const tile=(x,z)=>floor(x/96)*4096+floor(z/96);
 function corridor(route,from){
  if(!route)return;
  for(let i=from;i<route.length;i+=11){
   const [x,,z]=route[i],center=tile(x,z);
   for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)tiles.add(center+a*4096+b);
  }
 }
 corridor(g.route,5090);
 corridor(g.network?.west?.route,0);
 corridor(g.network?.xiaoyou?.route,0);
 for(let t=0;t<f.length;t+=3){
  const a=f[t]*3,b=f[t+1]*3,c=f[t+2]*3;
  if(!tiles.has(tile(p[a],p[a+2])))continue;
  const x0=cell(min(p[a],p[b],p[c])),x1=cell(max(p[a],p[b],p[c]));
  const z0=cell(min(p[a+2],p[b+2],p[c+2])),z1=cell(max(p[a+2],p[b+2],p[c+2]));
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
   const key=x*4096+z,bin=grid.get(key);
   if(bin)bin.push(t);else grid.set(key,[t]);
  }
 }
 return (x,z)=>{
  const bin=tiles.has(tile(x,z))&&grid.get(cell(x)*4096+cell(z));
  if(bin)for(let j=0;j<bin.length;j++){
   const t=bin[j],a=f[t]*3,b=f[t+1]*3,c=f[t+2]*3;
   const X=x-p[a],Z=z-p[a+2],dx=p[b]-p[a],dz=p[b+2]-p[a+2];
   const ex=p[c]-p[a],ez=p[c+2]-p[a+2],det=dx*ez-dz*ex;
   if(!det)continue;
   const u=(X*ez-Z*ex)/det;
   if(u<0||u>1)continue;
   const v=(Z*dx-X*dz)/det;
   if(v>=0&&u+v<=1)return p[a+1]+(p[b+1]-p[a+1])*u+(p[c+1]-p[a+1])*v;
  }
  return fallback(x,z);
 };
}
