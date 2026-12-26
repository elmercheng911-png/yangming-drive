// A material-only treatment. Station is the original survey station in
// metres, with an approach outside the playable section before the gate.
// Derive a metric relief field, with independent porosity and polishing.
// All inputs are already bound for the original road, including the two
// channels of the aggregate height gradient generated in yangde-paving.js.
import {streetPass} from './streetAggregate.js';
const surface=`
 float gateS=metres-palaceOrigin;
 float pmask=east?0.:smoothstep(0.,1.3,gateS)*(1.-smoothstep(1988.,2000.,gateS));
 float pheight=0.,pglaze=0.,pgrain=0.,pseal=0.,ppool=0.;
 vec2 pfootX=dFdx(roadCoord),pfootY=dFdy(roadCoord);
 if(pmask>0.){
   // Edges, oblique patches and short stretches of exposed foundation.
   // Follow the actual transitions through the parking bays and the
   // centre strip. Keep the same line masks and drainage apertures.
   vec2 p=vec2(across,gateS);
   vec2 fineStep=vec2(.621,.0193);
   vec3 rollerP=textureGrad(grit,p*fineStep,pfootX*fineStep,pfootY*fineStep).rgb;
   vec2 medStep=vec2(.127,.0527);
   vec3 baseP=textureGrad(grit,p*medStep+.627,pfootX*medStep,pfootY*medStep).rgb;
   vec3 localP=textureGrad(grit,p*.593,pfootX*.593,pfootY*.593).rgb;
   mat2 spinP=mat2(.779,-.476,.476,.779);
   vec4 chipP=textureGrad(aggregate,spinP*p,spinP*pfootX,spinP*pfootY);
   vec4 largeP=textureGrad(aggregate,p*.483+.29,pfootX*.483,pfootY*.483);
   float gritP=1.-smoothstep(.019,.119,spotFoot);
   float mediumP=1.-smoothstep(.064,.52,spotFoot);
   float parkingP=smoothstep(601.,628.,metres)*(1.-smoothstep(750.,782.,metres));
   float tripleP=smoothstep(764.,783.,metres)*(1.-smoothstep(922.,974.,metres));
   float marginP=mix(.0,.36,smoothstep(921.,969.,metres)*(1.-smoothstep(1984.,2010.,metres)));
   float lwP=mix(clamp(vLane.y-marginP,3.11,4.39),3.43,max(tripleP,parkingP));
   float offsetP=across+parkingP*1.04+lwP*.5*tripleP;
   float laneP=mod(offsetP,lwP)-lwP*.5;
   float shiftP=.036*sin(.13*gateS)+.102*(baseP.r-.5)+.115*(rollerP.g-.5);
   float contactP=abs(abs(laneP+shiftP)-.785);
   float shoulderP=(1.-smoothstep(.05,1.16,edge+.24*(baseP.r-.5)))*clearCurb;
   float lanesP=(1.-parkingP*smoothstep(2.27,2.91,across))*(1.-.91*shoulderP);
   float rubP=(1.-smoothstep(.047,.49,contactP))*lanesP;
   float slipP=(1.-smoothstep(.022,.178,contactP))*lanesP;
   float brushP=clamp(.57*baseP.g+.33*rollerP.r+.1*t.g,.0,1.);
   pglaze=clamp((.67*rubP+.36*slipP)*(.42+.92*brushP),0.,1.);
   tyrePath=mix(tyrePath,clamp(.25*tyrePath+.92*pglaze,.0,1.),pmask);
   // Resolve chip faces at their native scale and gradually replace
   // subpixel variance with wider specular lobes. No screen-space noise.
   float stoneP=clamp(.62*(chipP.b-.45)+.38*(largeP.b-.45),-.34,.43);
   float gritLoss=clamp(.6*(chipP.a-.52)+.4*(largeP.a-.52),-.35,.37);
   float mineralP=clamp(1.65*(grain0.g-.104)+.72*(grain1.r-.109),-.21,.37);
   float poreP=smoothstep(.525,.743,chipP.a*.51+localP.r*.31+.18*t2.g)*gritP;
   pgrain=(stoneP*.93+.37*gritLoss)*gritP+mineralP*mediumP;
   // Lift boundaries in the original boulevard material. Dark, uneven
   // sealant sinks slightly at the edges and reflects in a narrow lobe.
   float oldBay=smoothstep(592.,625.,metres)*(1.-smoothstep(754.,780.,metres));
   float passWidth=mix(mix(3.65,3.41,oldBay),3.36,smoothstep(1993.,2049.,metres));
   float phaseP=(across+.031*(textureGrad(grit,roadCoord*.419,pfootX*.419,pfootY*.419).b-.5)
               +.069*(textureGrad(grit,roadCoord*vec2(.156,.108)+.23,pfootX*vec2(.156,.108),pfootY*vec2(.156,.108)).g-.5)
               +.031*sin(metres*.25)+.24+oldBay)/passWidth+.5*smoothstep(772.,805.,metres)*(1.-smoothstep(1984.,2021.,metres));
   float gapP=abs(fract(phaseP+.5)-.5)*passWidth;
   float sealP=stripe(gapP,.019,ax)*(.53+.42*baseP.r)*(1.-smoothstep(2215.,2307.,metres));
   float scarP=stripe(gapP-.049,.025,ax)*(.3+.47*rollerP.b);
   pseal=clamp(sealP+.37*scarP+patchC.r*.98+patchC.b*.49,0.,1.)*mediumP;
   float bondP=clamp(patchC.g*.68+pseal*.77,0.,1.);
   float tonerP=clamp(.167*(rollerP.g-.51)+.146*(baseP.b-.48)+.108*(localP.r-.5),-.165,.165);
   vec3 asphaltP=base*vec3(.956,.983,1.017);
   asphaltP*=clamp(.946+tonerP+.83*pgrain-.117*pglaze-.095*poreP-.24*pseal,.47,1.44);
   asphaltP+=vec3(.009,.0076,.0054)*smoothstep(.57,.79,.45*chipP.b+.31*largeP.b+.24*localP.g)*gritP;
   asphaltP=mix(asphaltP,asphaltP*vec3(.76,.71,.66),shoulderP*(.62+.36*baseP.g));
   base=mix(base,asphaltP,pmask);
   float chipsP=smoothstep(.56,.71,.52*localP.b+.27*rollerP.r+.21*chipP.a);
   float attritP=clamp((chipsP*(.21+.35*pglaze)+.14*pglaze+.28*pseal)*mediumP,0.,.65);
   paint*=1.-pmask*attritP;
   pigment*=1.+pmask*clamp(.047+gritP*(chipP.b-.47)*.52-.14*shoulderP,-.22,.22);
   // Wet depressions form a continuous film preferentially on tyre
   // paths and against the gutter. Flat high spots remain diffuse.
   float waterP=smoothstep(.105,.8,wet);
   float basinP=.38*baseP.b+.23*t2.g+.16*t.g+.14*rollerP.b+.09*localP.r
          +.10*rubP+.083*shoulderP-.068*bondP-.055*gradeC+.089*runoff;
   float thresholdP=.747-.23*wet;
   ppool=waterP*smoothstep(thresholdP-.068,thresholdP+.085,basinP);
   filmCoverage=mix(filmCoverage,ppool,.82*pmask);
   puddle=mix(puddle,clamp(.27*puddle+.83*ppool,0.,1.),pmask);
   wetMix=mix(wetMix,clamp(wet*(.61+.12*pglaze+.29*ppool),0.,1.),pmask);
   // The height in metres contributes a signed differential to the
   // existing normal map, with raised paint and recessed cut edges.
   pheight=pmask*(1.-snow)*(.00123*paint-.00265*pseal-.00059*poreP
           +(.0042*stoneP+.0011*gritLoss)*gritP+.00092*tonerP
           +.00084*mineralP-.00117*rubP-.00066*patchC.g);
   roadGloss+=pmask*(.055*pglaze+.074*pseal+.031*paint);
 }
`;

const normal=`
 #ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 prX=-dFdx(vViewPosition),prY=-dFdy(vViewPosition);
  vec3 prU=cross(prY,nonPerturbedNormal),prV=cross(nonPerturbedNormal,prX);
  float prDet=dot(prX,prU);
  vec3 corrP=(prU*dFdx(pheight)+prV*dFdy(pheight))*sign(prDet)/max(abs(prDet),1.e-10);
  if(pmask>0.)normal=normalize(normal-corrP*(1.-.76*filmCoverage)*min(1.,.24/max(.001,length(corrP))));
 #endif
`;

const finish=`
  float polishedP=clamp(.56*pglaze+.73*paint+.58*pseal-.31*pgrain,0.,1.);
  float dryRoughP=clamp(.849-.205*polishedP+.23*pgrain,.5,.949);
  float satP=clamp(tarFilm*(1.-snow),0.,1.);
  float coatP=mix(.478-.193*polishedP,.298-.216*ppool+.027*rain,satP);
  material.roughness=mix(material.roughness,mix(dryRoughP,.465,satP),pmask*(1.-snow)*.77);
  material.clearcoatRoughness=mix(material.clearcoatRoughness,clamp(coatP+geometryRoughness*.46,.078,.58),pmask*(1.-snow));
  material.clearcoat=mix(material.clearcoat,mix(.106+.187*polishedP,.996,satP),pmask*(1.-snow));
`;

export function palaceSurface(s,origin){
 s.uniforms.palaceOrigin={value:origin};
 // Insert in the same colour, normal and physical lighting passes as
 // the base road. The existing planar probe remains the only reflection.
 s.fragmentShader='uniform float palaceOrigin;\n'+s.fragmentShader
  .replace('diffuseColor.rgb=mix(base,pigment,',surface+'\n  diffuseColor.rgb=mix(base,pigment,')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normal)
  .replace('float surfaceDetail=mix(',finish+'\n float surfaceDetail=mix(');
 streetPass(s);
}
