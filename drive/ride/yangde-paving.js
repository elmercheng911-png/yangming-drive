import * as T from '../vendor/three.module.min.js';

// A tile of rounded and broken aggregate, 1.12 metres across. Each chip
// leaves a facet, an occluded rim and a different albedo. The tile wraps
// before differentiation so normal and colour mip levels share the seam.
export function aggregateMap(){
 const n=512,mask=n-1;
 const field=new Float32Array(n*n),image=new Uint8Array(n*n*4);
 let seed=33256;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<field.length;i++){
  const fine=random();
  field[i]=.08*fine;
  image[i*4+2]=58+fine*93;
  image[i*4+3]=80+random()*105;
 }
 for(let j=0;j<22800;j++){
  const x=n*random(),y=n*random(),r=1.06+3.94*random()**3;
  const turn=Math.PI*random(),c=Math.cos(turn)/r,s=Math.sin(turn)/r;
  const shape=.49+.52*random(),tilt=random()*.41-.205;
  const value=68+random()*112+(random()<.085?57:0);
  const porosity=42+random()*187;
  const h=.21+random()*.38;
  for(let v=Math.floor(y-r);v<y+r+1;v++)for(let u=Math.floor(x-r);u<x+r+1;u++){
   const a=c*(u-x)+s*(v-y),b=(c*(v-y)-s*(u-x))/shape;
   const d=a*a+b*b+tilt*a*b;
   if(d>=1)continue;
   const i=(v&mask)*n+(u&mask);
   const z=h*(1-d*d)+a*tilt*.38;
   if(z<=field[i])continue;
   field[i]=z;
   image[i*4+2]=Math.min(255,value*(1.09-.27*d)+13*random());
   image[i*4+3]=porosity;
  }
 }
 for(let v=0;v<n;v++)for(let u=0;u<n;u++){
  const i=4*(v*n+u);
  image[i]=128+168*(field[v*n+((u-1)&mask)]-field[v*n+((u+1)&mask)]);
  image[i+1]=128+168*(field[((v-1)&mask)*n+u]-field[((v+1)&mask)*n+u]);
 }
 const map=new T.DataTexture(image,n,n,T.RGBAFormat);
 map.wrapT=map.wrapS=T.RepeatWrapping;
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.anisotropy=4;map.needsUpdate=true;
 return map;
}

// The actual centreline station and transverse distance stay fixed through
// hairpins. Metric paint, parking boxes and crossing masks are applied by
// the main road material after the asphalt and repairs.
export const yangdePaving=`
 uniform sampler2D aggregate;
 // White 停 marking on the Zhonghu approach. Road-aligned strokes are
 // stretched longitudinally so the glyph reads from rider eye height.
 float stopStroke(vec2 p,vec2 a,vec2 b,float weight,float aa){
  vec2 v=b-a,q=p-a;
  float t=clamp(dot(q,v)/dot(v,v),0.,1.);
  return stripe(length(q-t*v),weight,aa);
 }
 float roadStopGlyph(vec2 road,vec2 pixel){
  vec2 p=road/vec2(1.16,1.956);
  float aa=max(.001,max(pixel.x*.86,pixel.y*.51));
  float g=stopStroke(p,vec2(-.56,.923),vec2(-.968,.165),.068,aa);
  g=max(g,stopStroke(p,vec2(-.748,.498),vec2(-.748,-.944),.067,aa));
  g=max(g,stopStroke(p,vec2(.147,.948),vec2(.229,.8),.062,aa));
  g=max(g,stopStroke(p,vec2(-.43,.737),vec2(.862,.737),.052,aa));
  // 口 above the lintel.
  vec2 windowDist=abs(p-vec2(.213,.397))-vec2(.463,.147);
  g=max(g,stripe(max(windowDist.x,windowDist.y),.051,aa));
  g=max(g,stopStroke(p,vec2(-.412,.013),vec2(.842,.013),.056,aa));
  g=max(g,stopStroke(p,vec2(-.412,.013),vec2(-.435,-.226),.061,aa));
  g=max(g,stopStroke(p,vec2(.842,.013),vec2(.817,-.196),.061,aa));
  g=max(g,stopStroke(p,vec2(-.219,-.312),vec2(.64,-.312),.058,aa));
  g=max(g,stopStroke(p,vec2(.242,-.337),vec2(.242,-.916),.063,aa));
  return max(g,stopStroke(p,vec2(.242,-.916),vec2(.021,-.871),.063,aa));
 }
 void mountainRoad(vec2 p,vec2 px,float edge,float kerb,vec3 grain,vec3 age,
   vec3 fine,vec3 coarse,vec3 variation,inout vec3 base,inout float paint,
   inout float tyres,inout float puddle,inout float gloss,inout vec2 facet,bool jing){
  float x=p.x,s=p.y,ax=px.x,az=px.y;
  float blend=jing?1.-smoothstep(32595.,32605.,s):
   smoothstep(2225.,2309.,s)*(1.-smoothstep(8807.,8839.,s));
  float nearMask=1.-smoothstep(.048,.26,max(ax,az));
  float foothill=jing?smoothstep(26080.,29090.,s):0.;
  float town=jing?smoothstep(30650.,31570.,s):0.;
  vec3 blotch=texture2D(grit,p*vec2(.128,.075)+.271).rgb;
  vec3 fracture=texture2D(grit,p*.514+.29).rgb;
  vec3 drag=texture2D(grit,p*vec2(.411,.027)).rgb;
  vec4 chips=texture2D(aggregate,W.xz/1.12);
  float height=chips.b-.496;
  float rough=clamp(.64*(fine.r-.101)+.36*(coarse.g-.104),-.088,.156);
  float grime=smoothstep(.34,.77,blotch.g*.65+age.b*.35);
  // A milling pass has finite length, a slightly wandering cold joint and
  // a separate age on each side. Boundaries align with the driving lanes.
  float wander=.067*sin(s*.116)+.165*(drag.g-.5);
  float halfLane=1.84+.13*smoothstep(6640.,6890.,s);
  // Track spacing follows the narrow carriageway up to the visitor area.
  if(jing)halfLane=clamp(.5*(abs(x)+edge)-.083-.57*town,1.69,1.98);
  float offset=abs(x)-halfLane+wander;
  float tyre=1.-smoothstep(.057,.46,abs(abs(offset)-.759)+.123*(drag.b-.5));
  tyres=mix(tyres,tyre,blend);
  float side=step(.0,x);
  float run=83.7+29.36*side;
  float station=s+side*34.1+.17*x+.09*(fracture.g-.5);
  float section=floor(station/run);
  float wear=batchSeed(section+5.3*side);
  float old=clamp(.18+.62*wear+.29*(age.g-.5)+.31*(blotch.g-.5)+.39*(variation.g-.111),0.,1.);
  float verge=1.-smoothstep(.14,.91,edge+.16*(blotch.b-.5));
  float crossJoint=abs(mod(station+.5*run,run)-.5*run);
  float longJoint=abs(abs(x)-3.59+.079*(blotch.g-.5)+.024*(fracture.r-.5));
  float cold=max(stripe(crossJoint,.017,az+.17*ax),stripe(longJoint,.018,ax+.19*az));
  float dragTone=.97+.16*(drag.g-.5)+.14*(drag.b-.5);
  float mottling=clamp(1.+2.34*rough+.53*(grain.r-.5)+.31*(fracture.r-.5)+
                        .51*(blotch.g-.5)+.46*(age.b-.5)+.91*height,.38,1.71);
  float tone=mix(.062,.118,old)*mottling*dragTone;
  vec3 mixColor=mix(vec3(.933,.977,1.057),vec3(1.089,1.019,.944),old);
  vec3 stone=mixColor*tone*(1.-.147*tyre-.49*cold-.13*grime);
  stone*=mix(vec3(1.),vec3(.87,.818,.712),verge*kerb);
  // Repairs on the two carriageways have independent extents. A second
  // inset removes one of the corners on some patches, leaving a dog-leg.
  float period=24.9+side*7.72;
  float seg=floor((s+side*15.)/period);
  float a=batchSeed(seg+.21),b=batchSeed(seg+7.93),c=batchSeed(seg+1.8);
  vec2 q=vec2(abs(x)-(.81+2.75*b),mod(s+side*15.,period)-period*(.29+.39*c));
  q.y+=q.x*(.57*a-.285);
  vec2 e=vec2(.26+.94*c,.69+4.85*a*a);
  vec2 edgeDist=abs(q)-e;
  float cut=max(edgeDist.x,edgeDist.y);
  cut=max(cut,min(q.x+.13*e.x,q.y-.32*e.y)*step(.54,c)-6.*(1.-step(.54,c)));
  cut+=.101*(fracture.b-.5)+.036*(grain.r-.5);
  float aa=max(.002,edgeDist.x>edgeDist.y?ax:az+.29*ax);
  float mask=smoothstep(.07,.29,a)*(1.-smoothstep(-aa,aa,cut));
  float tarSeal=stripe(cut,.023,aa)*smoothstep(.07,.29,a);
  vec3 repair=mix(vec3(.041,.044,.048),vec3(.092,.089,.083),b)*mottling;
  stone=mix(stone,repair*(.86+.21*drag.r),.9*mask);
  // Thin, angular branching fractures concentrated at the edge of the
  // wheel path. Dissolve the line against aggregate when subpixel.
  float displaced=offset-.95+.52*(blotch.g-.5)+.23*(fracture.b-.5)+.083*(grain.r-.5);
  float crack=stripe(displaced,.014,ax+.37*az)*smoothstep(.43,.69,age.g);
  float arm=q.y+.76*q.x+.77*(blotch.b-.5)+.19*(fracture.b-.5);
  crack=max(crack,stripe(arm,.012,az+.79*ax)*smoothstep(.41,.67,blotch.g));
  float seam=max(tarSeal,crack);
  stone*=1.-.61*seam;
  // Water and red-brown fines collect against the kerb. The drain mask
  // yields to branch mouths and to the modelled gratings near Zhuangding.
  float shoulder=kerb*(1.-smoothstep(.081,.393,edge));
  float gutter=(1.-smoothstep(.218-ax,.237+ax,edge))*kerb;
  float gap=mod(s+9.67*side,19.62)-9.81;
  float inlet=stripe(gap,.363,az)*stripe(edge-.118,.101,ax);
  if(s>5463.&&s<5968.||jing&&s>=10070.&&s<=18752.)inlet=0.;
  float grille=stripe(mod(gap+.028,.056)-.028,.016,az)*stripe(edge-.118,.071,ax);
  float cement=.134*(.93+.34*(grain.r-.5)+.35*(blotch.r-.5));
  cement-=.045*stripe(edge-.209,.01,ax);
  cement=mix(cement,.069-.053*grille,inlet);
  stone=mix(stone,vec3(1.,.974,.902)*cement,gutter);
  // Old saw-cuts on the village side and a weathered, slightly sunken
  // downhill strip. Avoid regular crossings of the carriageway uphill.
  float trench=0.,silt=0.;
  if(jing){
   float wooded=max(smoothstep(9475.,10077.,s)*(1.-smoothstep(12584.,13226.,s)),
                    smoothstep(18750.,19130.,s)*(1.-smoothstep(24330.,25820.,s)));
   float cutCell=floor((s+side*15.)/53.79);
   float seed=batchSeed(cutCell+side*317.);
   float along=mod(s+side*15.,53.79)-26.83;
   float delta=edge-(.56+.54*seed)+.081*(fracture.r-.5)+.164*(drag.g-.5);
   vec2 bounds=abs(vec2(delta,along))-vec2(.188+.21*seed,5.53+15.92*seed);
   float dist=max(bounds.x,bounds.y);
   float aaCut=bounds.x>bounds.y?ax+.057*az:az;
   trench=(1.-smoothstep(-aaCut,aaCut,dist))*smoothstep(.29,.67,seed);
   float patchLine=stripe(dist,.014,aaCut)*smoothstep(.29,.67,seed);
   vec3 resurfaced=vec3(.059,.062,.063)*mottling*(.76+.36*drag.g);
   stone=mix(stone,resurfaced,.86*trench)*(1.-.47*patchLine);
   float runnel=abs(fract(6.18*blotch.b+1.78*fracture.b+.27*grain.r)-.5);
   float spall=1.-smoothstep(.022,.078,runnel);
   float dirt=1.-smoothstep(.02,.64+.34*blotch.g,edge);
   silt=dirt*kerb*(.33+.67*wooded)*(.38+.62*grime);
   stone*=1.-.24*spall*silt*nearMask;
   stone=mix(stone,vec3(.077,.068,.046)*mottling,silt*.62);
   // Dead leaves lodged against the gutter have a vein and contact shadow.
   // Their positions stay fixed through rain, snowfall and mirror passes.
   if(edge<.87&&nearMask>.001){
    vec2 cell=vec2(edge*6.4,(s+side*14.54)*4.97);
    vec2 id=floor(cell),q=fract(cell)-.5;
    float key=batchSeed(id.y-37218.+id.x*577.11);
    float theta=6.28*key,cs=cos(theta),sn=sin(theta);
    vec2 leaf=mat2(cs,sn,-sn,cs)*q;
    float size=.19+.18*fract(25.17*key);
    float r=length(vec2(leaf.x,leaf.y*2.47))+.089*abs(leaf.x*leaf.y);
    float alias=5.7*max(ax,az);
    float amount=smoothstep(.56,.69,key+1.28*silt-.47)*nearMask*kerb;
    float blade=(1.-smoothstep(size-alias,size+alias,r))*amount;
    float vein=.73+.31*step(0.,leaf.y)+.41*stripe(leaf.y,.011,alias);
    vec3 litter=mix(vec3(.118,.078,.026),vec3(.252,.167,.044),fract(key*93.1));
    stone*=1.-amount*(1.-smoothstep(size,size+.128,r))*.48;
    stone=mix(stone,litter*vein,blade*(1.-.43*wet));
   }
  }
  float cover=0.;
  if(nearMask>.0&&(!jing||s<13910.||s>27410.)){
   float job=floor(s/102.67);
   vec2 lid=vec2(x-mix(-1.55,2.87,step(.43,batchSeed(job+7.))),
             mod(s,102.67)-22.-57.*batchSeed(job+.35));
   float r=length(lid);
   if(r<.69){
    float iron;
    cover=ironCover(lid,px,iron)*nearMask;
    stone*=1.-.39*stripe(r-.391+.046*(grain.g-.5),.058,max(ax,az));
    stone=mix(stone,vec3(.977,1.,1.01)*iron,cover);
   }
  }
  float chipped=smoothstep(.51,.77,.37*grain.r+.38*fracture.b+.25*blotch.b);
  // Mountain water seeps through the shoulder and into the saw cuts. The
  // extent follows humps in the road and occluded cuts, not camera motion.
  float damp=0.,aggregateLoss=0.,steel=0.;
  if(jing&&s>13892.){
   float upland=smoothstep(13892.,13958.,s);
   float exposed=smoothstep(14140.,14360.,s)*(1.-smoothstep(15180.,15625.,s));
   float deck=smoothstep(18492.,18502.,s)*(1.-smoothstep(18732.,18752.,s));
   float seepage=smoothstep(.31,.69,.54*age.g+.27*blotch.b+.19*drag.g);
   float fringe=1.-smoothstep(.021,.94+1.18*seepage,edge+.39*(blotch.g-.5)+.12*(fracture.r-.5));
   float ditch=fringe*kerb*(1.-deck);
   // Crossing a drainage cut leaves fans of silt and short, darker
   // runnels that meet the tyre track at a shallow angle.
   float valley=s+19.31*side+1.84*edge+.57*(blotch.b-.5)+.146*(fracture.g-.5);
   float centre=mod(valley,29.93)-14.965;
   float wetLine=1.-smoothstep(.04,.67+.51*age.g,abs(centre));
   float fines=ditch*(.57*grain.r+.43*fracture.g)*(.49+.51*seepage);
   stone=mix(stone,vec3(.083,.067,.044)*mottling,upland*fines*.59);
   damp=upland*(1.-.48*exposed)*(.19*seepage+.59*ditch*(.31+.69*seepage)+.24*wetLine*kerb);
   float valleyMist=1.-.27*foothill-.43*town;
   damp=clamp(damp*(.68+.4*wet)*valleyMist,0.,.88);
   stone*=1.-damp*vec3(.36,.322,.26);
   // A branching ravelled crack concentrated outside the downhill wheel
   // path. The coarse seed truncates individual fissures. Their millimetre
   // chips are mip-filtered and disappear below a pixel's width.
   float k=floor((s+13.8*side)/31.1);
   float seed=batchSeed(k+33.16*side);
   float local=mod(s+13.8*side,31.1)-15.55;
   float lengthwise=abs(x)-halfLane-.71-.52*seed;
   float fissure=lengthwise+.036*local+.17*(fracture.b-.5)+.57*(blotch.g-.5)+.051*(chips.b-.5);
   float run=smoothstep(.35,.71,seed)*(1.-smoothstep(3.5,10.85,abs(local)));
   float splitY=local+2.73*lengthwise+.24*(fracture.b-.5)+.77*(blotch.b-.5);
   float splitMark=stripe(splitY,.029,az+2.73*ax)*(1.-smoothstep(.22,1.28,abs(lengthwise)));
   float core=max(.83*splitMark,stripe(fissure,.012,ax+.22*az));
   float shoulderChip=smoothstep(.50,.75,.63*chips.a+.37*fracture.g);
   float damaged=stripe(fissure,.068,ax+.17*az)*shoulderChip;
   aggregateLoss=upland*run*(1.-deck)*(1.-.86*mask)*max(core,.66*damaged)*nearMask;
   stone*=1.-.77*aggregateLoss;
   seam=max(seam,aggregateLoss);
   // Preserve the measured deck joints after the alpine material pass.
   float joint=min(abs(s-18501.2),abs(s-18733.2));
   if(joint<.55){
    steel=stripe(joint,.157,az)*nearMask;
    float slot=stripe(joint,.034,az);
    float lip=stripe(joint-.106,.014,az);
    vec3 jointMetal=vec3(.077,.084,.087)*(.89+.22*grain.r-.71*slot+1.37*lip);
    stone=mix(stone,jointMetal,steel);
   }
   if(s>18750.){
    // Pale erosion and tyre-borne gravel on the mountain section, silver
    // aggregate on the lower approaches and smooth utility cuts in town.
    float salt=smoothstep(.49,.79,.44*chips.a+.30*fracture.b+.26*grain.r);
    float gravelBed=(1.-smoothstep(.16,.91+.68*age.r,edge))*kerb*(1.-town);
    stone+=vec3(.091,.083,.068)*salt*gravelBed*nearMask;
    stone=mix(stone,vec3(.125,.133,.126)*mottling,.145*foothill*(1.-mask));
    float flow=(s-18750.)+edge*1.08+side*2.31;
    float streak=stripe(mod(flow+3.73,7.46)-3.73,.07,az+ax);
    stone*=1.-streak*gravelBed*nearMask*.21;
    if(s>30500.){
     float curbside=1.-smoothstep(1.81,2.11,edge);
     float taper=smoothstep(30500.,31130.,s);
     float glossBand=smoothstep(.47,.79,.7*drag.b+.3*blotch.g);
     stone*=1.-curbside*glossBand*.23*taper;
     float cycle=mod(s+12.12*side,28.54)-14.27;
     float slotWidth=.17+.11*side;
     float inset=abs(edge-.36)-slotWidth;
     float well=max(inset,abs(cycle)-.51);
     float rim=stripe(well,.023,max(ax,az));
     float open=(1.-smoothstep(-.018,.018,well))*nearMask*kerb*taper;
     float rib=stripe(mod(cycle+.041,.082)-.041,.013,az);
     float rail=stripe(abs(edge-.36)-.084,.011,ax);
     float metal=.024+.122*max(rib,rail)+.061*rim;
     stone=mix(stone,vec3(.97,.992,1.)*metal,open);
     steel=max(steel,open);
    }
   }
  }
  float loss=clamp(.021+.058*old+.087*tyre+chipped*(.19+.31*tyre)+.48*seam+.36*tarSeal,0.,.91);
  paint*=1.-blend*max(loss,max(cover,steel));
  float basin=smoothstep(.39,.67,.44*blotch.b+.37*age.g+.19*drag.r+.13*tyre);
  float film=wet*clamp(.5*basin+.41*tyre+.4*shoulder+.28*grime-.32*mask+.29*trench+.26*silt,0.,1.);
  puddle=mix(puddle,clamp(.64*film+.51*puddle+wet*(.36*damp+.15*aggregateLoss),0.,1.),blend);
  float polish=.046*(1.-old)+.076*tyre+.22*cover+.17*seam+.085*mask+.045*paint+.28*damp+.32*steel;
  gloss=mix(gloss,polish,blend);
  facet=blend*(chips.rg-vec2(.5))*(.67+.23*aggregateLoss)*(1.-.81*puddle)*(1.-.87*snow)*(1.-max(cover,steel));
  stone*=1.-wet*(.084*basin+.095*grime+.16*(chips.a-.49));
  #ifdef HELMET_ASPHALT
  // Coarser 8–30 mm chippings run on a second, oblique grid. Work in
  // local metres to keep sub-centimetre offsets accurate at this station.
  if(jing&&s>18100.&&s<19210.){
   vec2 loc=vec2(x,s-18500.);
   vec4 rock=texture2D(aggregate,mat2(.8,-.6,.6,.8)*loc*.514);
   vec3 freckle=texture2D(grit,loc*.846).rgb;
   vec3 rut=texture2D(grit,loc*vec2(.66,.019)).rgb;
   float show=nearMask*(1.-steel);
   float banding=1.-smoothstep(.027,.237,abs(abs(offset+.096*(rut.g-.5))-.751));
   float buff=banding*(.33+.57*drag.g+.30*rut.b);
   float fines=1.-smoothstep(.037,.67,edge+.31*(blotch.g-.5)+.083*(fracture.r-.5));
   float ash=smoothstep(.41,.69,.51*rock.a+.33*freckle.r+.16*blotch.b);
   float grainDelta=clamp((rock.b-.448)*1.46+.77*(freckle.r-.5)+.5*(chips.a-.5),-.51,.62);
   stone*=1.+show*(grainDelta*(1.-.32*buff)+.45*(rut.r-.5)*tyre-.114*buff);
   stone+=show*(vec3(.021,.020,.018)*ash+vec3(.045,.040,.032)*fines*(.32+1.35*ash));
   stone*=1.-.21*show*fines*smoothstep(.49,.69,rut.g*.68+blotch.b*.32);
   facet+=show*(rock.rg-.5)*.73*(1.-.86*puddle)*(1.-snow);
   gloss+=show*(.118*buff+.127*(rock.a-.5)-.044*fines);
   // Discontinuous tar-filled splits cut inwards from the lane shoulder.
   float slab=floor((loc.y+side*13.41)/18.73);
   float defect=batchSeed(slab+side*71.6);
   float transverse=mod(loc.y+side*13.41,18.73)-4.12-9.45*defect;
   transverse+=edge*(.91*defect-.43)+.33*(blotch.b-.5)+.097*(fracture.g-.5)+.029*(freckle.r-.5);
   float reach=1.-smoothstep(.32,1.11+2.68*defect,edge);
   float fissure=stripe(transverse,.006+.012*blotch.g,az+.47*ax);
   float scar=stripe(transverse,.034,az+.47*ax)*ash;
   float fractureMask=show*reach*smoothstep(.21,.54,defect)*max(fissure,.63*scar);
   stone*=1.-.65*fractureMask;
   // Road paint flakes away first along its two exposed edges.
   float rim=smoothstep(.021,.059,max(0.,abs(abs(x)-.125)))*step(abs(x),.225);
   float abrasion=.39*rock.a+.25*freckle.r+.22*fracture.b+.14*blotch.g;
   float chipsOut=smoothstep(.587,.717,abrasion+.068*rim);
   paint*=1.-show*clamp(.92*chipsOut+.53*fractureMask+.16*(1.-rock.b),0.,.98);
  }
  #endif
  base=mix(base,stone,blend);
 }
`;
