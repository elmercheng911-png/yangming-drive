import * as T from '../vendor/three.module.min.js';
import {loopBounds} from './loopVerges.js';
import {loopFields,finishLayer,wornStripe} from './loopFinish.js';
import {endWidth} from '../taroko/passWorks.js';
import {canopyShadow} from '../ride/canopyShadow.js';
import {coatRoad} from '../miyagi/game/roadOptics.js';
import {makeWear,tarFns,patina,pigment,wetLayer,addStuds} from './cineTar.js';

// The asphalt, edge paint and cycle-route markings share one surface. Filter
// the strip widths in metres so they don't break into dots on distant hills.
function asphalt(U,north,taroko,danda,g){
 const onLoop=!!loopBounds(g);
 const study=!!(north&&g.id==='coast'&&globalThis.cineKm);
 const detailed=study||globalThis.document?.documentElement?.hasAttribute('data-rtx-route');
 const wearField=study?makeWear():null;
 const mat=detailed?new T.MeshPhysicalMaterial({roughness:.86,side:T.DoubleSide,clearcoat:1}):
  new T.MeshStandardMaterial({roughness:.86,side:T.DoubleSide});
 mat.customProgramCacheKey=()=>(study?'cine-pavement':detailed?'tw2-aggregate-5':'tw2-r398-paved-3')+(north?'-north':'')+(onLoop?'-loop-v3':'');
 if(danda){mat.defines={...mat.defines,DANDA:1};mat.userData.trailUniforms=U;mat.userData.soilWet=U.wet;mat.userData.soilSnow=U.snow;}
 if(taroko)mat.defines={...mat.defines,TAROKO:1};
 if(north)mat.defines={...mat.defines,NORTH_WEAR:1};
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  if(study)Object.assign(s.uniforms,{cineWear:{value:wearField}});
  if(danda){
   s.uniforms.trailStart={value:g.gravel};
   s.uniforms.trailChips={value:g.trailChips};
   const gate=g.stops.find(([,name])=>name==='二分所');
   s.uniforms.trailGate={value:gate?g.stations[gate[0]]:g.gravel};
   s.uniforms.trailEnd={value:g.stations.at(-1)};
   const station=name=>g.stations[g.stops.find(([,label])=>label===name)?.[0]]??g.stations.at(-1);
   s.uniforms.chipSection={value:new T.Vector2(station('天馬彎'),station('六分所'))};
  }
  s.vertexShader='attribute vec3 layoutTW; varying vec3 tw; attribute vec4 lane; attribute vec3 wash; varying vec4 L; varying vec3 holes,P;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n tw=layoutTW; L=lane; holes=wash; P=position;');
  if(onLoop)s.vertexShader='attribute vec4 loopSurface; varying vec4 vLoop;\n'+s.vertexShader.replace('tw=layoutTW;', 'vLoop=loopSurface; tw=layoutTW;');
  if(taroko)s.vertexShader='attribute vec2 eastCivil; varying vec2 vCivil;\n'+s.vertexShader.replace('tw=layoutTW;','tw=layoutTW;vCivil=eastCivil;');
  if(study)s.vertexShader='attribute vec2 spanC; varying vec2 roadSpan;\n'+s.vertexShader
    .replace('tw=layoutTW;', 'roadSpan=spanC;tw=layoutTW;');
  s.fragmentShader=`
  #ifdef TAROKO
  varying vec2 vCivil;
  #endif
  ${onLoop?'varying vec4 vLoop;':''}
  varying vec3 tw; varying vec4 L; varying vec3 holes,P;
  uniform sampler2D tar,grit,mirrorMap;
  uniform float wet,snow,mirrorOn,rain,clockT;
  uniform mat4 mirrorVP;
  uniform float trailStart;uniform sampler2D trailChips;
  ${study?tarFns:''}
#ifdef DANDA
uniform float trailGate,trailEnd;
uniform vec2 chipSection;
vec3 trailEdge(vec3 p,sampler2D field){
 vec2 q=p.xz+vec2(.375,-.57)*p.y;
 vec3 fine=texture2D(field,q*.54).rgb;
 vec3 coarse=texture2D(field,q*.143).rgb;
 float straw=smoothstep(2200.,2770.,p.y);
 float bunch=smoothstep(.29,.8,.54*coarse.g+.47*fine.b);
 vec3 turf=mix(vec3(.043,.058,.018),vec3(.119,.085,.028),straw);
 vec3 debris=mix(vec3(.047,.030,.016),vec3(.147,.109,.073),coarse.r);
 return mix(debris,turf,bunch*.71)*(.25+.75*fine.b+.47*coarse.g+.28*fine.r);
}
#endif

  float paintLine(float d,float h,float aa){
   // The overlap of a footprint and an interval, including subpixel strips.
   return clamp((h+aa-abs(d))/(2.*aa),0.,min(1.,h/aa));
  }
  float jpRepeat(float d,float period,float h,float aa){
   float distanceToCentre=mod(d+.5*period,period)-.5*period;
   float coverage=paintLine(distanceToCentre,h,aa);
   return mix(coverage,2.*h/period,smoothstep(.14*period,.46*period,aa));
  }
  vec3 jpHash(float key){
   vec3 a=fract(key*vec3(.1031,.11369,.13787));
   a+=dot(a,a.yzx+19.19);
   return fract((a.xxy+a.yzz)*a.zyx);
  }
  float bandM(float s,float a,float b){
   return smoothstep(a-.3,a+.3,s)*(1.-smoothstep(b-.3,b+.3,s));
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float x=L.x,r=abs(x),m=L.y,hw=L.z,local=L.w;
   float ax=clamp(fwidth(x)*.58,.0025,3.),az=clamp(fwidth(m)*.58,.004,16.);
   float footprint=max(ax,az);
   float closeGrain=1.-smoothstep(.013,.16,footprint);
   float closeSeal=1.-smoothstep(.08,.68,footprint);
   float sunken=holes.z;
   float border=hw-r;
   vec2 roadUV=vec2(x,m);
   // The scanned aggregate is sRGB-decoded by the sampler. Its linear mean
   // is .11. World-space stone stays round even in tight bends, while binder
   // and rolling marks follow the local direction of the paver.
   vec3 noiseA=texture2D(grit,P.xz*.288).rgb,noiseB=texture2D(grit,P.xz*.026).rgb;
   vec3 roller=texture2D(grit,roadUV*vec2(.117,.0123)).rgb;
   vec3 stones=texture2D(tar,mat2(.866,.5,-.5,.866)*P.xz*.242).rgb;
   vec3 chip=texture2D(tar,mat2(.69,-.724,.724,.69)*P.xz*.106).rgb;
   float sand=texture2D(tar,roadUV*.543).g;
   float rockValue=mix(stones.r,chip.g,.22+.43*noiseB.g);
   float aggregate=clamp(rockValue-.11,-.093,.236);
   float binder=.115*(noiseB.b-.47)+.128*(roller.r-.5)+.068*(noiseA.g-.52);
   float grey=(.076+.29*aggregate+.085*(sand-.11)*closeGrain)*(1.+binder);
   float rake=(noiseA.b-.49)*.021+(noiseB.g-.52)*.045;
   // Two worn contact strips per lane, converging on the narrow local road.
   float centreRun=clamp((hw*2.-2.4)*.284,.87,1.74);
   float rut=abs(r-centreRun+.105*(roller.g-.51)+.065*(noiseB.r-.5))-.745;
   float path=(1.-smoothstep(.075,.51,abs(rut)))*(.66+.33*roller.b);
   float polish=(1.-smoothstep(.047,.235,abs(rut)))*path;
   grey*=1.-.128*path-.041*polish;

   // Irregularly spaced saw cuts and a darker bituminous bead at their edges.
   // Each rectangle stays within its cell, so a change of seed is invisible.
   float lot=floor((m+5.7)/16.3);
   vec3 rep=jpHash(lot+19.),shape=jpHash(lot+147.5);
   float px=x-(rep.y>.5?1.:-1.)*(.86+1.35*rep.z);
   float pz=mod(m+5.7,16.3)-5.1-5.8*shape.x;
   vec2 gap=abs(vec2(px+pz*(shape.z-.5)*.063,pz))+vec2(rake,.014*(noiseA.r-.5))
           -vec2(.34+.57*shape.y,.75+3.15*shape.z);
   float seam=max(gap.x,gap.y);
   float patchAA=min(.45,max(.006,gap.x>gap.y?ax:az));
   float hasPatch=step(.68,rep.x)*(1.-sunken)*smoothstep(.15,.62,border);
   float repair=hasPatch*(1.-smoothstep(-patchAA,patchAA,seam))*(1.-smoothstep(.37,2.6,footprint));
   float seal=hasPatch*paintLine(seam,.018,patchAA);
   grey*=1.-repair*(.13+.165*rep.z);
   // Paving runs, an occasional diagonal tar repair at the shoulder and
   // sandy fines between the edge stripe and concrete gutter.
   float join=paintLine(x-.12-rake,.013,ax)*(.17+.74*roller.b);
   float jointStation=mod(m+23.1,71.6)-35.8+.026*x+rake;
   float transverse=paintLine(jointStation,.026,az)*(.58+.32*noiseB.b);
   float fissure=border-(.49+.86*noiseB.g)+.23*(roller.r-.5)+.083*(noiseA.r-.5);
   float crack=paintLine(fissure,.009,ax+.004)*smoothstep(.59,.77,noiseB.r);
   float coal=closeSeal*min(1.,seal+(join+transverse+crack)*(1.-repair));
   float gritEdge=1.-smoothstep(.012,.54,border+.075*(noiseA.g-.5));
   float gutter=paintLine(border-.058-rake*.36,.018,ax)*closeSeal;
   float dust=gritEdge*(.19+.68*noiseB.g)*(.57+.71*noiseA.r);
   grey*=1.-.39*coal-.32*gutter-.17*gritEdge;
   vec3 c=vec3(.967,.985,1.)*max(.015,grey)+dust*vec3(.031,.023,.013);
   float pocket=smoothstep(.32,.81,.50*roller.g+.38*noiseB.r+.22*polish+.13*gritEdge+.10*noiseA.b);
   float wetMix=smoothstep(.02,.94,wet)*(.61+.39*pocket)*(1.-.78*sunken);
   // Relief in metres, independent of fwidth-based masks. This allows us
   // to differentiate it later without nesting screen-space derivatives.
   float relief=.0043*aggregate+.00165*(sand-.11)+.00046*(noiseA.r-.5)
               -.0047*path-.0014*polish+.00185*hasPatch*(1.-smoothstep(-.025,.025,seam))
               -.0024*(1.-smoothstep(.004,.036,abs(border-.058-rake*.36)));
   float paint=0.;
   float lid=0.,tear=0.;
   #ifdef NORTH_WEAR
   // Distances on the carriageway in metres. Wet patches pick up the
   // sky, while the tar seal and cast iron have different roughness.
   float scope=(1.-step(.5,local))*(1.-sunken);
   float east=scope*smoothstep(41220.,41360.,m);
   ${study?`
   // Both distances are tied to the actual span's abutments. Outside a
   // deck at least one is negative, even in triangles at the boundary.
   float bridgeZone=smoothstep(.0,.32,min(roadSpan.x,roadSpan.y))*scope;
   float deckM=max(.2,roadSpan.x+roadSpan.y-.86);
   float jointPitch=deckM/max(1.,floor(deckM/36.+.5));
   float jointN=jpRepeat(roadSpan.x-.43+.009*x,jointPitch,.048,az);
   float jointMetal=bridgeZone*closeSeal*jointN;
   `:`
   float bridgeZone=max(bandM(m,50019.,50242.),bandM(m,60947.,61231.));
   float jointN=jpRepeat(m+.032*x,28.8,.043,az);
   float jointMetal=east*bridgeZone*closeSeal*jointN;`}
   float bay=floor((m+1.2)/23.3);
   vec3 idN=jpHash(bay+172.73);
   float longN=mod(m+1.2,23.3)-6.05-10.*idN.z;
   float sideN=(x<0.?-1.:1.);
   float widthN=abs(x)-hw*(.39+.42*idN.y);
   vec2 br=vec2(widthN,longN)+.13*(noiseA.rg-.51)+.047*(stones.rg-.12);
   float lith=scope*smoothstep(.6,1.2,border)*step(.27,idN.x)*(1.-smoothstep(2.,5.6,abs(longN)));
   float spine=br.x+.093*br.y+.38*(noiseB.b-.5)+.26*sin(br.y*2.34+4.*idN.y);
   float splitN=abs(br.y+1.52*br.x+.21*sin(5.7*br.x))+.003;
   float crease=min(abs(spine),mix(1.,splitN,1.-smoothstep(.12,1.09,abs(spine))));
   float tarN=lith*paintLine(crease,.013+.013*idN.z,ax+.18*az);
   float rind=lith*(1.-smoothstep(.038,.17,crease))*.42;
   float spall=scope*step(.54,idN.z)*smoothstep(.33,.75,noiseA.r)*smoothstep(.46,.73,roller.r)*smoothstep(.44,.78,noiseB.b);
   tear=clamp(.89*tarN+.37*spall+.55*rind,0.,1.)*closeSeal;
   vec2 fixN=abs(vec2(x-sideN*hw*.7,longN+.07*x))+.102*(noiseA.rb-.51)-vec2(1.22,1.4+2.4*idN.x);
   float rectN=max(fixN.x,fixN.y);
   float pad=scope*step(.67,idN.x)*(1.-smoothstep(-.02,.02,rectN));
   vec2 steelUV=vec2(r-hw+1.48+1.03*idN.y,longN);
   float disk=length(steelUV);
   float cap=scope*(1.-bridgeZone)*step(.59,idN.x)*smoothstep(4.,6.,hw)*(1.-smoothstep(.065,.22,footprint));
   lid=cap*(1.-smoothstep(.32-ax,.32+ax,disk));
   float rim=cap*(paintLine(disk-.306,.019,ax)+paintLine(disk-.231,.006,ax));
   float ribs=jpRepeat(steelUV.x+steelUV.y,.071,.009,ax+az)*jpRepeat(steelUV.y-steelUV.x,.071,.024,ax+az);
   c*=1.-.55*tear-.23*pad-.20*scope*step(.67,idN.x)*paintLine(rectN,.019,ax+az);
   c=mix(c,vec3(.044,.042,.039)+.081*ribs,lid)*(1.-.69*rim);
   relief+=.0031*pad-.005*lith*(1.-smoothstep(.004,.052,crease))-.003*spall-.004*lid+.002*lid*ribs-.0025*rim;
   // Subsurface utility trenches, stone loss and bridge expansion joints.
   float cityCut=east*max(max(bandM(m,42200.,43300.),bandM(m,55050.,71000.)),max(bandM(m,99700.,100460.),bandM(m,133550.,135500.)));
   float trenchDist=abs(border-1.55+.12*roller.r+.07*noiseA.g)-.26;
   float trench=cityCut*(1.-bridgeZone)*(1.-smoothstep(-.044,.031,trenchDist))*smoothstep(.42,.62,noiseB.r);
   float eroded=cityCut*smoothstep(.37,.65,noiseB.g)*smoothstep(.56,.72,noiseA.g+.32*aggregate)*closeSeal;
   float drainN=${study?'scope':'east'}*jpRepeat(m+4.,19.2,.354,az)*paintLine(border-.274,.156,ax)*(1.-max(holes.x,holes.y));
   float slots=jpRepeat(m,.071,.021,az);
   c*=1.-.23*trench-.18*eroded-.65*jointMetal-.49*drainN;
   c+=.018*eroded*vec3(1.,.76,.58);
   c=mix(c,vec3(.062,.06,.054)*(1.-slots*.91),drainN);
   tear=min(1.,tear+jointMetal+.51*trench+.55*eroded+drainN);
   relief-=.0031*trench+.005*eroded+.0067*jointMetal+.004*drainN;
   pocket=clamp(pocket+.44*tear+.16*pad,0.,1.);
   wetMix=smoothstep(.02,.94,wet)*(.61+.39*pocket)*(1.-.78*sunken);
   #endif
   #ifdef TAROKO
   // Surface changes from the coastal urban approach to worn gorge asphalt.
   // The same station mask carries measured span endpoints and gallery shade.
   float valley=smoothstep(20960.,21710.,m)*(1.-step(.5,local));
   float roof=vCivil.g;
   float endOfDeck=1.-smoothstep(.074,.113,abs(vCivil.r+.02*x));
   float bead=(1.-smoothstep(.01,.024,abs(abs(vCivil.r+.02*x)-.058)))*endOfDeck;
   float steel=endOfDeck*closeSeal;
   float washed=valley*(1.-sunken)*(1.-roof*.9);
   float silt=washed*(1.-smoothstep(.03,.36+.25*noiseB.r,border+.059*roller.r))*(.52+.48*noiseB.g);
   float pot=washed*max(0.,noiseA.g-.45)*smoothstep(.52,.85,noiseB.r)*closeSeal;
   float mistPatch=smoothstep(.54,.695,noiseB.b*.44+roller.g*.51+.08*noiseA.b);
   c=mix(c,c*vec3(1.03,1.02,.99),valley);
   c*=1.-.17*mistPatch*valley-.31*pot;
   c+=vec3(.011+.033*aggregate)*valley*(1.-sunken);
   c=mix(c,vec3(.14,.123,.096)*(.61+.83*noiseA.g),silt);
   c=mix(c,vec3(.022+.067*bead),steel);
   wetMix*=1.-.83*roof;
   relief+=.003*silt-.008*pot-.005*steel;
   #endif
   ${study?patina:''}
   ${onLoop?finishLayer:''}
   float blemish=(.53*noiseA.r+.23*roller.g+.24*noiseA.b);
   float flaking=(1.-smoothstep(.22,.355,blemish))*(.36+.52*closeGrain);
   float wear=clamp(.891+.144*(noiseB.b-.5)+.089*(noiseA.g-.5)
                    -.091*path-.67*flaking-.42*coal+.24*aggregate,.17,.989);
   float nick=.006*closeGrain*(noiseA.b-.5+aggregate*1.5);
   wear*=1.-.88*tear-.91*lid;
   #ifdef TAROKO
   nick+=valley*closeGrain*.023*(noiseA.r-.5);
   wear*=1.-.20*valley*(1.-smoothstep(.27,.655,noiseA.b))-.85*steel;
   #endif
   ${study?pigment:''}
   ${onLoop?wornStripe:''}
   if(local<.5){
    float open=x<0.?holes.x:holes.y;
    float branchless=1.-open;
    float zebra=jpRepeat(x,.81,.206,ax)*(1.-smoothstep(1.45-az,1.45+az,abs(tw.x)))*smoothstep(.56,.74,border);
    float bar=paintLine(tw.x-2.87,.184,az)*smoothstep(.25,.41,r);
    float band=bandM(tw.z,79780.,83650.)+bandM(tw.z,99130.,100070.);
    #ifdef NORTH_WEAR
    band=max(bandM(m,77820.,82910.),bandM(m,99020.,99740.));
    #endif
    float outside=1.-smoothstep(5.7,7.1,hw);
    float hatch=jpRepeat(m+.82*x,1.85,.129,az+ax*.82)*(1.-smoothstep(.38,.48,r))*band;
    float centre=paintLine(r-.122-.339*band+nick,.059,ax);
    float divided=smoothstep(1.6,3.,tw.y);
    centre=mix(centre,paintLine(r-.924,.066,ax),divided);
    float edge=paintLine(border-mix(.97,.57,divided)+nick,.07,ax)*branchless;
    float dash=jpRepeat(m-2.4,10.,2.,az);
    float split=paintLine(r-hw*.52+nick,.069,ax)*dash*smoothstep(6.4,7.6,hw);
    split=max(split,paintLine(r-hw+2.24+nick,.071,ax)*smoothstep(8.95,9.5,hw));
    float qy=smoothstep(135286.,135320.,tw.z);
    split=mix(split,max(paintLine(r-3.58+nick,.069,ax),paintLine(r-5.82+nick,.061,ax)),qy);
    edge*=1.-qy;
    float keep=smoothstep(2.1,4.,abs(tw.x))*(1.-min(holes.x,holes.y));
    float yellow=max(hatch,centre)*keep;
    float white=max(max(zebra,bar),max(edge,split)*keep);
    #ifdef DANDA
    float boxD=max(bandM(m,0.,9.),bandM(m,261.,274.))*step(.38,border);
    yellow=max(yellow,boxD*max(jpRepeat(m+x,3.6,.09,ax+az),jpRepeat(m-x,3.6,.09,ax+az)));
    float weathered=1.-.74*smoothstep(510.,2800.,m);
    yellow*=weathered;white*=weathered;
    #endif
    #ifdef TAROKO
    float whiteEdge=paintLine(border-mix(.97,.36,valley)+nick,.068,ax)*branchless;
    float endMix=smoothstep(38792.,38830.,m);
    white=mix(white,max(max(zebra,bar),max(whiteEdge,split)*keep),valley);
    edge=mix(edge,whiteEdge,valley);
    float redZone=max(bandM(m,35490.,35710.),step(38230.,m)*(1.-endMix));
    redZone=max(redZone,step(21760.,m)*sunken);
    c=mix(c,vec3(.49,.046,.044),edge*redZone*wear);
    white*=1.-redZone*edge;
    float box=bandM(m,0.,22.)*step(.3,border);
    yellow=max(yellow,box*max(jpRepeat(m+x,4.5,.09,ax+az),jpRepeat(m-x,4.5,.09,ax+az)));
    #endif
    #ifdef NORTH_WEAR
    // Calibrated to the 3D route length, independent of kilometre posts.
    float sandiao=bandM(m,107235.,107609.);
    float slopeCut=bandM(m,81975.,82305.)*step(0.,x);
    float bay=bandM(m,15638.,15737.)*step(0.,x);
    float shoulder=max(max(sandiao,slopeCut),bay)*branchless;
    float inside=mix(1.66,2.31,max(sandiao,bay));
    float stripe=jpRepeat(m+.86*r,.89,.105,az+ax*.86);
    if(shoulder>0.){
     float strip=max(paintLine(border-inside,.071,ax),stripe*bandM(border,.08,inside));
     edge=mix(edge,strip,shoulder);
     white=max(max(zebra,bar),max(edge,split*(1.-sandiao))*keep);
    }
    float fulong=bandM(m,99850.,100330.);
    float sidewalk=fulong*branchless*bandM(border,.05,.93);
    float crosswalk=fulong*(1.-smoothstep(1.45,1.58,abs(tw.x)));
    c=mix(c,vec3(.046,.237,.182),.71*max(sidewalk,crosswalk)*wear);
    float curbLine=branchless*max(bandM(m,2590.,2860.),bandM(m,81172.,81410.))*step(0.,x);
    c=mix(c,vec3(.51,.038,.018),curbLine*paintLine(border-.095,.076,ax)*wear);
    float dashes=max(bandM(m,78215.,78465.),bandM(m,118263.,118563.));
    white=max(white,dashes*branchless*keep*paintLine(border-1.24,.093,ax)*jpRepeat(m,1.45,.405,az));
    float outbound=east*bandM(m,59650.,66000.);
    float xRoad=east*max(bandM(m,42700.,43000.),bandM(m,61420.,62390.));
    float foot=xRoad*(1.-smoothstep(1.43,1.56,abs(tw.x)))*smoothstep(.71,.95,border);
    c=mix(c,vec3(.02,.264,.185),.68*foot*wear);
    float boxBand=east*max(bandM(m,48578.,48591.),bandM(m,61537.,61549.))*smoothstep(1.2,1.4,border);
    float gridStripe=max(jpRepeat(m+x,3.1,.067,ax+az),jpRepeat(m-x,3.1,.067,ax+az));
    yellow=max(yellow,boxBand*gridStripe);
    float curbPaint=outbound*paintLine(border-.12,.077,ax)*branchless*keep;
    c=mix(c,vec3(.51,.036,.018),curbPaint*wear);
    float arrowU=abs(r-hw*.7);
    float stopD=abs(tw.x)-9.7;
    float arrow=max(paintLine(arrowU,.094,ax)*bandM(stopD,-.08,2.47),
       (1.-smoothstep(-ax,ax,arrowU-.288*(stopD+1.36)))*bandM(stopD,-1.36,.13));
    white=max(white,arrow*xRoad);
    #endif
    vec3 pigment=vec3(.749,.75,.706)*(.81+.26*noiseA.r+.37*aggregate);
    c=mix(c,vec3(.89,.55,.092)*(.95+.38*aggregate),yellow*wear);
    c=mix(c,pigment,white*wear);
    paint=max(white,yellow)*wear;
   }else if(local>1.5){
    c=mix(vec3(.36,.33,.284)*(.51+.66*noiseA.r),c,smoothstep(29.,43.,m));
   }else if(hw>3.05){
    paint=smoothstep(6.,10.,m)*max(paintLine(x+nick,.065,ax)*jpRepeat(m-2.5,10.,2.5,az),paintLine(border-.26+nick,.068,ax))*wear;
    c=mix(c,vec3(.64,.65,.62),paint);
   }
#ifdef DANDA
   float unpaved=(local<.5?smoothstep(trailStart-1.5,trailStart+2.8,m):step(1.5,local));
   bool fieldD=local<.5&&m>trailStart;
   float dig=fieldD?holes.x:0.;
   float soilH=fieldD?tw.y:0.;
   // The tyre sampler and this mesh use the same signed material coverage.
   // Match g.trailHazard(m, d, wet): positive coverage marks drainage
   // potential. A dry crest must not show a pool from grain noise alone.
   float mudRaw=fieldD?clamp(tw.x-16.,0.,1.)*(.14+.86*clamp(wet,0.,1.)):0.;
   if(fieldD&&m>33310.65&&m<37310.65) {
    float lfArea=smoothstep(33310.65,33345.65,m)*(1.-smoothstep(37275.65,37310.65,m));
    mudRaw=max(mudRaw,lfArea*clamp(tw.x-16.,0.,1.)*(.63+.37*wet));
   }
   float wetBankD=smoothstep(.0,.19,mudRaw);
   float looseRaw=fieldD?clamp(-tw.z,0.,1.):0.;
   vec2 domain=P.xz+vec2(.34,-.29)*P.y;
   vec4 gravelA=texture2D(trailChips,domain*.231);
   vec4 gravelB=texture2D(trailChips,mat2(.58,.815,-.815,.58)*domain*.652);
   vec4 gravelC=texture2D(trailChips,mat2(.933,.36,-.36,.933)*domain*.098);
   float chipNoise=.53*(gravelA.a-.5)+.41*(gravelB.a-.5)+.39*(noiseA.b-.5);
   float mudD=smoothstep(.09,.80,mudRaw+.25*chipNoise*wetBankD);
   float looseD=smoothstep(.05,.94,looseRaw+.23*chipNoise);
   // Sunhai to the second checkpoint: worn cement under deposited fines.
   // 2020-11-28 mnya.tw/yo/word/2221.html. No surveyed slab or slip boundaries.
   // Use the existing per-wheel samples, not a separate map of obstacles.
   // The section limits follow existing station markers, with a gradual
   // change in lithology instead of a hard transition across the lane.
   float shatteredD=smoothstep(chipSection.x-930.,chipSection.x+65.,m)
                    *(1.-smoothstep(chipSection.y-2380.,chipSection.y,m));
   float scree=max(looseD,shatteredD);
   float rutD=fieldD?holes.y*(.62+.38*smoothstep(.26,.86,gravelC.a+.25*chipNoise)):0.;
   float cementReach=fieldD?1.-smoothstep(trailGate-4.,trailGate+3.,m):0.;
   float vergeD=border+.51*chipNoise+.38*(noiseB.r-.5)+.14*(roller.g-.5);
   float loadD=max(max(looseRaw,mudRaw),.77*dig);
   float liuGate=fieldD?smoothstep(33310.65,33345.65,m)*(1.-smoothstep(37275.65,37310.65,m)):0.;
   float yardLF=liuGate*smoothstep(35274.,35281.,m+.86*chipNoise)*(1.-smoothstep(35316.,35321.,m+1.2*chipNoise));
   cementReach=max(cementReach,yardLF);
   float cementD=cementReach*smoothstep(.08,.69,vergeD)
      *(1.-smoothstep(.05,.47,loadD+.13*chipNoise));
   float shoulderD=(1.-smoothstep(.05,.77,vergeD))*(1.-mudD);
   float materialD=clamp(.34+.21*scree+.36*(noiseB.r-.5)+.26*gravelA.a+.48*looseD-.26*rutD-.75*mudD+.29*shoulderD,0.,1.);
   vec4 bedD=mix(gravelB,gravelA,materialD);
   bedD=mix(bedD,gravelC,(.12+.26*looseD+.29*shoulderD)*materialD*smoothstep(.29,.75,gravelC.r));
   float ochre=smoothstep(.30,.85,noiseB.b+.18*(roller.g-.5)-.078*scree);
   float matrixD=smoothstep(.33,.76,gravelA.a*.28+bedD.a*.32+.38*noiseB.r+.24*roller.b-.065*dig);
   vec3 clayD=mix(vec3(.077,.049,.026),vec3(.145,.083,.046),ochre);
   vec3 mineralD=mix(vec3(.059,.053,.044),vec3(.143,.124,.099),matrixD);
   vec3 soil=mix(clayD,mineralD,clamp(.33+.19*rutD+.24*scree+.31*bedD.b+.45*looseD,0.,1.));
   float cavityD=clamp(.96+.42*(bedD.r-.4)+.14*(bedD.a-.5),.64,1.21);
   float facets=clamp(.94+.82*(bedD.g-.50)+.32*(gravelB.g-.49)+.26*(noiseA.r-.5)+.28*(gravelA.a-.5),.45,1.55);
   float dampD=smoothstep(.48,.91,.29*noiseB.g+.48*roller.r+.45*gravelC.a+.2*dig)*(.16+.84*wet);
   float compactD=rutD*(1.-.68*looseD);
   soil*=mix(facets*cavityD,.87+.22*gravelB.a,.48*compactD)*(1.-.25*dampD-.34*dig);
   soil=mix(soil,mix(vec3(.083,.076,.066),vec3(.152,.144,.122),gravelC.a)*facets*cavityD,.75*looseD);
   // Flaky grey weathered rock with finer wheel-compacted dust. Keep this
   // an albedo and microrelief change only; no added obstacles or hazards.
   float flakeD=smoothstep(.36,.67,gravelA.b*.53+gravelB.r*.32+.15*noiseA.g);
   float fragmentD=(.035+.024*noiseB.r+.045*flakeD+.021*(gravelA.g-.5))*
     (.71+.28*gravelB.a+.34*gravelB.g)*(1.-.33*shoulderD-.22*dampD-.3*dig);
   vec3 shaleD=mix(vec3(.96,.94,.90),vec3(.84,.89,.95),noiseB.g)*fragmentD;
   soil=mix(soil,shaleD,shatteredD*(.85+.15*shoulderD));
   // Fine bedding between the aggregate, increasingly visible on compressed tracks.
   vec3 finesD=texture2D(grit,vec2(x*1.21,m*.343)+.034*noiseA.rg).rgb;
   soil*=1.+(.32+.27*compactD)*(finesD.b-.5)*closeGrain+.22*compactD*(1.-2.*wet);
   soil*=1.+.18*(roller.g-.5)+.24*(noiseB.r-.5);
   float sandD=clamp(1.+.61*(noiseB.r-.5)+.23*(roller.r-.5)+.28*(noiseA.b-.5)
      +.25*closeGrain*(finesD.g-.5)+.72*aggregate+.48*(gravelB.g-.5),.46,1.43);
   vec3 mortarD=mix(vec3(.143,.134,.114),vec3(.233,.224,.203),noiseB.g);
   // Variable fines migration across the width. The low relief derives
   // from the actual wheel surface and the graded material channels.
   float runoffD=smoothstep(.12,.79,.19-6.1*soilH+.24*dig+.29*compactD+.15*(noiseB.g-.5));
   float bowlsD=smoothstep(.031,.071,-soilH+.031*dig+.013*(gravelB.a-.5));
   float foldD=smoothstep(.34,.76,.34*gravelB.a+.42*roller.g+.22*noiseB.r+.21*(gravelC.a-.5));
   soil*=mix(1.04,.78-.09*wet,runoffD)*(1.-.31*bowlsD);
   soil=mix(soil,vec3(.17,.148,.112)*(.64+.67*finesD.r),(.28+.24*foldD)*compactD*(1.-mudD)*(1.-.45*wet));
   soil*=1.-.13*foldD+.16*(gravelA.r-.45);
   mortarD*=.91+.22*foldD-.21*smoothstep(.25,.6,.54*noiseB.g+.24*roller.r+.25*(finesD.b-.44))-.13*shoulderD;
   mortarD*=sandD*(1.-.11*compactD-.19*dampD-.12*(1.-smoothstep(.12,1.2,vergeD)));
   if(liuGate>0.){
    float packedLF=clamp(rutD*1.22+dig*.34+.38*runoffD,0.,1.);
    float chipsLF=smoothstep(.46,.74,.51*gravelA.g+.37*gravelB.r+.12*gravelC.a);
    soil=mix(soil,soil*vec3(1.08,.98,.88)*(.90+.31*chipsLF-.31*packedLF),liuGate);
    cementD=max(cementD,yardLF*(.92-.25*chipsLF-.23*looseD));
    mortarD*=.90+.13*foldD;
   }
   soil=mix(soil,mortarD,cementD);
   // Organic, waterlogged soil: softly stepped banks taper into a smoother
   // water film, with tiny isolated dry aggregates showing through at the rim.
   float eddyD=.61*noiseA.r+.27*gravelC.a+.12*gravelB.a;
   float poolD=smoothstep(.56,.98,mudRaw+.28*(eddyD-.5)+.11*wet-.09*dig);
   float outerD=smoothstep(.02,.56,mudRaw+.13*chipNoise*wetBankD);
   vec3 mudColor=mix(vec3(.046,.026,.013),vec3(.167,.092,.038),eddyD);
   mudColor*=mix(.48+gravelB.g+.4*(gravelA.g-.5),.62+.54*eddyD,mudD);
   mudColor=mix(mudColor,vec3(.099,.059,.029)*(.92+.16*noiseB.b),poolD*.86);
   soil=mix(soil,mudColor,outerD);
   // Broken margins and grit running into the concrete by the station.
   // Keep the shoulder transition continuous with the unsealed track.
   if(liuGate>0.){
    float gritLF=gravelA.b*.39+gravelB.a*.29+.32*roller.b;
    float axleLF=abs(x+.21*sin(.213*m)+.15*sin(.59*m));
    float compressionLF=(1.-smoothstep(.06,.39,abs(axleLF-.74)+.27*(gritLF-.5)))*rutD;
    float clodLF=smoothstep(.34,.74,.49*gritLF+.38*noiseA.g+.22*finesD.g+chipNoise);
    float grooveLF=clamp(6.8*max(0.,-soilH)+.54*dig+.62*compressionLF,0.,1.);
    vec3 siltLF=mix(vec3(.113,.069,.036),vec3(.047,.027,.013),grooveLF);
    siltLF*=.66+.72*clodLF+.31*(bedD.r-.52)+.22*(gravelC.b-.4);
    soil=mix(soil,siltLF,liuGate*min(.71,.22*compressionLF+.5*grooveLF*outerD+.17*dig)*(1.-cementD));
    float gritSideLF=smoothstep(.06,.84,1.-vergeD+.4*chipNoise);
    float darkLF=smoothstep(.35,.78,noiseB.r*.51+gravelC.a*.32+.28*roller.g);
    float tintLF=yardLF*(1.-gritSideLF)*(.75+.17*clodLF);
    float seamLF=abs(fract((m-35272.+.071*x+.026*chipNoise)*.251)-.5);
    float separationLF=(1.-smoothstep(.002,.011+.24*fwidth(m),seamLF))*(1.-smoothstep(.028,.2,fwidth(m)));
    vec3 oldBedLF=mix(vec3(.205,.203,.186),vec3(.118,.116,.102),.29+.64*darkLF);
    oldBedLF*=(.87+.22*gritLF+.11*clodLF+.24*(finesD.b-.5))*(1.-.39*separationLF-.19*compressionLF-.19*foldD);
    soil=mix(soil,oldBedLF,tintLF);
   }
   float puddle=max(smoothstep(.37,.92,.81*dig+.08*rutD-3.9*soilH+.48*dampD+.13*(gravelA.g-.5))*(1.-looseD),poolD);
   float film=max(outerD*(.28+.35*mudD+.37*poolD),wet*(.14+.79*puddle+.12*dampD))*(1.-.91*sunken);
   soil=mix(soil,vec3(.082,.061,.032)*(.86+.24*noiseA.g),smoothstep(.65,1.,film)*.32);
   // Match the verge to the neighbouring ground in world coordinates.
   float margin=vergeD+.72*(gravelC.a-.5)+.36*(noiseA.b-.5);
   float spread=(1.-smoothstep(-.18,.79,margin))*(1.-.7*sunken);
   spread=max(spread,1.-smoothstep(-.20,.21,border));
   spread=max(spread,smoothstep(trailEnd-9.,trailEnd,m+1.7*chipNoise));
   vec3 fringe=mix(trailEdge(P,grit),shaleD,shatteredD*.79);
   soil=mix(soil,fringe,spread*(1.-.56*outerD*smoothstep(.0,.48,border)));
   film=mix(film,.16*wet,spread);
   c=mix(c,soil,unpaved);
   path=mix(path,mudD*.8,unpaved);
   polish*=1.-unpaved;paint*=1.-unpaved;coal*=1.-unpaved;repair*=1.-unpaved;
   pocket=mix(pocket,puddle,unpaved);
   wetMix=mix(wetMix,clamp(film,0.,1.),unpaved);
   float grainsD=(gravelA.r-.4)*.020*materialD+.009*(gravelB.r-.4)+.008*(bedD.r-.4)+.002*(noiseA.r-.5);
   grainsD=grainsD*(1.-.48*compactD)+shatteredD*.004*(flakeD-.5);
   grainsD=mix(grainsD,.0038*(gravelB.r-.5)+.005*aggregate+.0013*(finesD.b-.5),cementD);
   grainsD=mix(grainsD,.004*(noiseA.r-.5),spread);
   grainsD=mix(grainsD*(1.+looseD*.6),.004*(gravelB.r-.5)+.006*chipNoise,mudD);
   relief=mix(relief,grainsD*(1.-.86*smoothstep(.63,.98,film)),unpaved);
   #endif

   c*=1.-.47*wetMix;
   float flakes=smoothstep(0.,.10,snow)*clamp((snow*1.5-.3*path-.25+.46*noiseB.g)*(1.-sunken),0.,.98);
   diffuseColor.rgb=mix(c,vec3(.86,.91,.94)*(.84+.21*noiseA.r),flakes)*(1.-.37*sunken);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float dryRough=.843+.128*(noiseA.r-.5)-.078*path-.052*polish-.105*paint-.085*coal-.043*repair;
   dryRough=mix(dryRough-.11*tear,.36,lid);
   #ifdef DANDA
   dryRough=mix(dryRough,.945-.071*path+.04*(noiseA.b-.5)-.085*cementD-.04*compactD,unpaved);
   #endif
   roughnessFactor=clamp(mix(mix(dryRough,.495-.31*pocket,wetMix),.927,flakes),.18,.97);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   // Transform the differential height into a slope on the actual graded
   // surface. The same slope follows corners and works for rear reflections.
   vec3 jpDx=-dFdx(vViewPosition),jpDy=-dFdy(vViewPosition);
   vec3 jpU=cross(jpDy,normal),jpV=cross(normal,jpDx);
   float jpDet=dot(jpDx,jpU);
   vec3 jpGradient=(jpU*dFdx(relief)+jpV*dFdy(relief))*sign(jpDet)/max(1.e-9,abs(jpDet));
   float jpSlope=1./sqrt(1.+28.*dot(jpGradient,jpGradient));
   normal=normalize(normal-jpGradient*jpSlope*(1.-.56*paint)*(1.-.83*flakes)*(1.-.75*wetMix*pocket));
  `).replace('#include <opaque_fragment>',`
   #ifndef USE_CLEARCOAT
   if(mirrorOn>.5&&wet>.02){
    vec4 projected=mirrorVP*vec4(P,1.);
    vec2 at=projected.xy/max(.0001,projected.w)*.5+.5;
    vec2 warp=(noiseA.rg-.5)*(.016-.009*pocket);
    vec3 env=texture2D(mirrorMap,clamp(at+warp,.001,.999)).rgb;
    vec2 margin=min(at,1.-at);
    float onScreen=smoothstep(.002,.064,min(margin.x,margin.y));
    float fr=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    outgoingLight=mix(outgoingLight,env,onScreen*wetMix*(1.-flakes)*(.066+.50*fr*fr*fr)*(.6+.4*pocket));
   }
   #endif
   #ifdef TAROKO
   float patchLight=pow(max(0.,cos(m*.5235988)),3.);
   float warmPool=.34+.60*patchLight+.11*noiseA.g;
   outgoingLight+=sunken*vec3(1.,.465,.116)*warmPool*(.042+.74*diffuseColor.rgb);
   #endif
   outgoingLight+=sunken*(diffuseColor.rgb*.32+vec3(.013,.012,.010))*(.71+.29*cos(m*.52));
   #include <opaque_fragment>
  `);
  if(detailed){
   coatRoad(s,{point:'P',grain:'noiseA',lane:'path',polish:'polish+.53*coal',paint:'paint',
    pool:'pocket',water:'wetMix',frost:'flakes',cover:'sunken',
    paved:danda?'(1.-unpaved*(1.-smoothstep(.08,.84,wetMix)))':'(local>1.5?smoothstep(29.,43.,m):1.)'});
   canopyShadow(s);
   if(study)wetLayer(s);
  }
 };
 return mat;
}


// Existing side-road triangles can bridge a steep bank. Stitch their
// outer lip to the actual sampled earth; leave driving vertices untouched.
function bankSupports(road,g,U,edges){
 const pos=[],rgb=[],index=[];
 let stitched=0;
 const at=(x,y,z,f)=>{pos.push(x,y,z);rgb.push(f*.91,f*.806,f*.664)};
 for(const [p,q,side]of edges){
  const dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz)||1,N=Math.ceil(len/.32);
  for(let j=0;j<=N;j++){
   const k=j/N,x=p[0]+k*dx,y=p[1]+k*(q[1]-p[1]),z=p[2]+k*dz;
   const h=g.earth(x,z),d=Math.max(0,y-h);
   if(d>.25)stitched++;
   const spread=Math.min(1.55,.045+d*.56),X=x-side*dz/len*spread,Z=z+side*dx/len*spread;
   const lo=Math.min(h-.22,g.earth(X,Z)-.29,y-.25),w=.142+.033*Math.sin(x*.93-z*.516);
   const a=pos.length/3;
   at(x,y-.001,z,w);at(x+(X-x)*.41,y-.45*d-.09,z+(Z-z)*.41,w*.84);at(X,lo,Z,w*.61);
   if(j)for(let u=a;u<a+2;u++)index.push(u-3,u-2,u,u,u-2,u+1)
  }
 }
 if(!index.length)return;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setIndex(index);geo.computeVertexNormals();
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.92,vertexColors:true});
 m.customProgramCacheKey=()=>'danda-roadfill';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader='varying vec3 cutGround;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cutGround=position;');
  s.fragmentShader='varying vec3 cutGround;uniform sampler2D grit,rockMap;uniform float wet;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 st=cutGround.xz+vec2(.39,-.84)*cutGround.y;
   vec3 granular=texture2D(grit,st*.739).rgb,sediment=texture2D(rockMap,st*.187).rgb;
   diffuseColor.rgb*=(.24+.76*granular.g+1.31*sediment.b+.33*granular.r)*(1.-.31*wet);
  `);
 };
 const bank=new T.Mesh(geo,m);bank.receiveShadow=true;bank.name='丹大・支道路肩接地';road.add(bank);
 g.shoulderStats={edges:edges.length,stitched};
}
export function pavement(scene,g,U){
 const layoutTW=[],crossing=new Float32Array(g.route.length).fill(48);
 for(const i of g.cross)for(let j=Math.max(0,i-6);j<=Math.min(i+6,g.route.length-1);j++){
  const m=g.stations[j]-g.stations[i];
  if(Math.abs(m)<Math.abs(crossing[j]))crossing[j]=m;
 }
 const vertices=[],indices=[],lane=[],wash=[],gaps=g.route.map(()=>[0,0,0]);
 const road=new T.Group();road.name=g.taroko?'花蓮・台9與台8公路':g.danda?'丹大林道':'台2線・北部濱海公路';scene.add(road);
 const line=g.route,stations=g.stations;
 for(const t of g.tunnels)for(let i=t.start;i<=t.end;i++)gaps[i][2]=1;
 const mouths=[];
 for(const b of g.branches){
  const i=b.index,a=line[Math.max(i-1,0)],p=line[i],c=line[Math.min(i+1,line.length-1)],q=b.points[Math.min(2,b.points.length-1)];
  const dx=q[0]-p[0],dz=q[2]-p[2],vx=c[0]-a[0],vz=c[2]-a[2];
  const dot=dx*vx+dz*vz,cr=dz*vx-dx*vz;
  const side=cr<0?-1:1,dir=dot>0?1:-1,ang=Math.atan2(Math.abs(cr),Math.abs(dot));
  const near=stations[i],trunk=b.width>=6.4;
  const where=near+dir*Math.min(14,g.widths[i]/2/Math.max(.16,Math.tan(ang)));
  const span=Math.min(22,(b.width*.55+1.35)/Math.max(.24,Math.sin(ang)));
  mouths.push({s:where,w:span,side,b});
  for(let j=Math.max(0,i-16);j<=Math.min(i+16,line.length-1);j++){
   if(Math.abs(stations[j]-where)<span+1.0)gaps[j][side<0?0:1]=1;
   if(trunk&&Math.abs(stations[j]-near)<9)gaps[j][0]=gaps[j][1]=1;
  }
 }
 const fills=[];
 function strip(points,main,width,gravel=false){
  let start=vertices.length/3,s=0;
  for(let i=0;i<points.length;i++){if(main&&g.danda&&i>g.trailStartIndex)break;
   const a=points[Math.max(i-1,0)],p=points[i],b=points[Math.min(i+1,points.length-1)];
   const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)||1;
   if(i>0)s+=Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]);
   const hw=main?(g.taroko?endWidth(g.widths[i]*.5,stations.at(-1)-stations[i]):g.widths[i]*.5):width*.5+.86*Math.max(0,1-s/12);
   const count=main?(g.danda?4:2):1;
   for(let k=0;k<=count;k++){
    const skirt=main&&g.danda&&(k===0||k===4);
    const delta=skirt&&s>g.gravel?.21+.13*Math.sin(i*2.71)+.16*(1+Math.sin(i*1.51)):skirt?.095:0;
    const v=g.danda&&main?Math.sign(k-2)*(hw+delta):(2*k/count-1)*hw,x=p[0]-v*dz/len,z=p[2]+v*dx/len;
    const height=main?(skirt?Math.max(p[1]-.61,Math.min(p[1]-.14,g.earth(x,z)-.1)):p[1]+.045):g.height(x,z)+.026;
    vertices.push(x,height,z);
    layoutTW.push(...(main?[Math.abs(crossing[i])>16?16:Math.abs(crossing[i]),g.divider[i],g.mileage[i]]:[48,0,0]));
    lane.push(v,s,hw,main?0:gravel?2:1);
    wash.push(...(main?gaps[i]:[0,0,0]));
    if(i&&k<count){
     const t=start+i*(count+1)+k,u=t-count-1;
     indices.push(u,u+1,t,t,u+1,t+1);
    }
   }
  }
 }
 strip(line,true,0);
 for(const startEnd of ((g.danda||g.taroko)?[0]:[0,line.length-1])){
  const a=line[startEnd],back=startEnd===0,b=line[back?1:startEnd-1];
  const dx=a[0]-b[0],dz=a[2]-b[2],len=Math.hypot(dx,dz)||1;
  const start=vertices.length/3,hw=g.widths[startEnd]*.5;
  for(const t of (g.danda?[0,3,6,9]:back?[0,5,12,26]:[0,36,56,66,70,73,77,81,84,88,99,143,202]))for(const v of [-hw,0,hw]){
   vertices.push(a[0]+(t*dx-v*dz)/len,a[1]+.045,a[2]+(t*dz+v*dx)/len);
   layoutTW.push(back?16:Math.min(16,Math.abs(t-73)),g.divider[startEnd],g.mileage[startEnd]);
   lane.push(v,back?-t:g.stations.at(-1)+t,hw,0);wash.push(0,0,0);
   if(t&&v<hw){const i=vertices.length/3-1;indices.push(i-3,i-2,i,i,i-2,i+1)}
  }
 }
 for(const b of g.branches){
  const before=vertices.length,rough=g.danda&&g.stations[b.index]>g.gravel;
  strip(b.points,false,b.width,rough);
  if(rough){
   const p=i=>vertices.slice(before+i*3,before+i*3+3);
   for(let i=2;i<b.points.length*2;i+=2){
    fills.push([p(i-2),p(i),-1],[p(i-1),p(i+1),1]);
   }
   const n=b.points.length*2;fills.push([p(n-2),p(n-1),-1]);
  }
 }
 if(g.danda)bankSupports(road,g,U,fills);
 const mesh=new T.BufferGeometry();mesh.setIndex(indices);
 if(g.danda){
  // Keep the road for normal play. In the stationary ruins view only, omit
  // the 4 quads per segment spanning the former bridge, including shadows.
  const {start,end}=g.bridges[0],from=24*start,to=24*end;
  const index=mesh.index,cache=index.array.slice(from,to);
  g.showSimDeck=on=>{
   if(on)index.array.set(cache,from);else index.array.fill(index.array[from],from,to);
   index.needsUpdate=true;
  };
 }
 for(const [name,values,size] of [['position',vertices,3],['lane',lane,4],['wash',wash,3],['layoutTW',layoutTW,3]])
  mesh.setAttribute(name,new T.Float32BufferAttribute(values,size));
 mesh.computeVertexNormals();
 if(g.taroko){
  const prop=new Float32Array(vertices.length/3*2);
  for(let i=0;i<prop.length;i+=2)prop[i]=1000;
  for(const b of g.bridges)for(const k of [b.start,b.end]){
   for(let i=Math.max(0,k-3);i<=Math.min(line.length-1,k+3);i++){
    for(let j=0;j<3;j++)prop[6*i+2*j]=Math.abs(stations[i]-stations[k])
   }
  }
  for(const t of g.galleries)for(let i=t.start;i<=t.end;i++)for(let j=0;j<3;j++)prop[6*i+2*j+1]=1;
  mesh.setAttribute('eastCivil',new T.BufferAttribute(prop,2))
 }
 loopFields(g,mesh);
 const asphaltMesh=new T.Mesh(mesh,asphalt(U,!g.tpe&&!g.taroko&&!g.danda,g.taroko,g.danda,g));asphaltMesh.receiveShadow=true;road.add(asphaltMesh);if(g.danda)g.bindTrail(road,asphaltMesh.material,gaps);
 if(globalThis.cineKm&&g.id==='coast'){
  const offsets=new Float32Array(vertices.length/3*2).fill(-1);
  for(const {start,end} of g.bridges){
   if(end<=start||end>=stations.length||start<0)continue;
   for(let j=start;j<=end;j++)for(let n=0;n<3;n++){
    const k=j*6+n*2;
    offsets[k]=stations[j]-stations[start];offsets[k+1]=stations[end]-stations[j];
   }
  }
  mesh.setAttribute('spanC',new T.BufferAttribute(offsets,2));
  addStuds(road,g,U,gaps,vertices,crossing);
 }
 return {road,mouths};
}
