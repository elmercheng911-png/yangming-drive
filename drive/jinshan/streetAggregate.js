import * as T from '../vendor/three.module.min.js';
// CC0 Poly Haven 2K sources. Keep the road samples linear until the BRDF.
// neutralise the original brown binder to a grey mineral mix for this site.
const mats={};
export async function prepareKit(){
 const l=new T.TextureLoader();
 await Promise.all([['stDiffuse','diff'],['stShape','nor_gl'],['stGloss','rough'],['stRelief','disp'],['stGutter','worn']].map(async([key,suffix])=>{
  const src=suffix==='worn'?'worn_asphalt_diff_2k.jpg':'asphalt_03_'+suffix+'_2k.jpg';
  const t=await l.loadAsync(new URL('./roadkit/'+src,import.meta.url).href);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.name='至善路 · '+src;
  t.anisotropy=8;
  t.colorSpace=key==='stDiffuse'||key==='stGutter'?T.SRGBColorSpace:T.NoColorSpace;
  mats[key]={value:t};
 }));
}
export function streetPass(s){
 Object.assign(s.uniforms,mats);
 s.fragmentShader='uniform sampler2D stDiffuse,stShape,stGloss,stRelief,stGutter;\n'+s.fragmentShader
  .replace('float gateS=metres-palaceOrigin;', 'vec2 kitNormal=vec2(0.);float kitRough=.79;float gateS=metres-palaceOrigin;')
  .replace('roadGloss+=pmask*',street+'\n   roadGloss+=pmask*')
  .replace('if(pmask>0.)normal=normalize(normal-corrP','if(pmask>0.)normal=normalize(mix(normal,nonPerturbedNormal,.61*pmask)+kitNormal.x*tbn[0]+kitNormal.y*tbn[1]-corrP')
  .replace('float dryRoughP=clamp(.849-.205*polishedP+.23*pgrain','float dryRoughP=clamp(kitRough-.127*polishedP+.11*pgrain')
  .replace('mix(.478-.193*polishedP,.298-.216*ppool+.027*rain,satP)','mix(.493-.131*polishedP,.315-.205*ppool+.031*rain,satP)')
  .replace('mix(.106+.187*polishedP,.996,satP)','mix(.036+.095*polishedP,.965,satP)');
}
const street=`
   // One tile covers 2.05 m. The secondary patch matrix rotates the aggregate,
   // NOT the lines, drain slots, route projection or collision surface.
   float filmP=1.-smoothstep(.11,.65,spotFoot);
   float ageP=clamp(.52*baseP.b+.35*rollerP.r+.13*localP.g,0.,1.);
   float rollP=textureGrad(grit,p*vec2(.321,.024),pfootX*vec2(.321,.024),pfootY*vec2(.321,.024)).g;
   vec2 uvP=p/2.05;
   vec2 d0=pfootX/2.05,d1=pfootY/2.05;
   vec3 pebble=textureGrad(stDiffuse,uvP,d0,d1).rgb;
   vec2 stoneN=textureGrad(stShape,uvP,d0,d1).rg*2.-1.;
   float binder=textureGrad(stGloss,uvP,d0,d1).g;
   float groundH=clamp((textureGrad(stRelief,uvP,d0,d1).r-.4706)*46.,-1.,1.);
   vec2 twist=mat2(.8,-.6,.6,.8)*uvP*.73;
   vec3 second=textureGrad(stDiffuse,twist,d0*.73,d1*.73).rgb;
   float shuffle=smoothstep(.28,.7,baseP.b*.36+localP.g*.64);
   float fineLuma=dot(mix(pebble,second,.54*shuffle),vec3(3.0,9.6,4.7));
   float grainLight=clamp(1.+(fineLuma-1.02)*1.06,.36,1.85);
   // Overlay old utility trenches and their broken tar edges. Keep the
   // shoulder to its original dimension, including parking and cycle paint.
   float tileP=floor((gateS+5.)/23.);
   float seedA=batchSeed(tileP+.419),seedB=batchSeed(tileP+1.291);
   float trackCentre=(seedA-.5)*vLane.y*1.62;
   vec2 relP=vec2(p.x-trackCentre,mod(gateS+5.,23.)-6.-seedB*11.);
   relP.x+=relP.y*(seedB-.5)*.14;relP.y+=relP.x*(seedA-.5)*.32;
   vec2 sizeP=vec2(.205+seedB*.95,.87+seedA*3.95);
   vec2 sdTile=abs(relP)-sizeP+vec2(.086);
   float scar=length(max(sdTile,0.))+min(max(sdTile.x,sdTile.y),0.)-.086
         +.156*(localP.r-.5)+.027*groundH+.077*(chipP.a-.48);
   float pa=.008+min(.27,spotFoot*.5);
   float allowP=smoothstep(.1,.33,seedA)*(1.-smoothstep(.17,.75,spotFoot));
   float inPatch=allowP*(1.-smoothstep(-pa,pa,scar));
   float bond=allowP*(1.-smoothstep(.014,.027+pa,abs(scar)))*min(1.,.037/pa)*(.44+.59*localP.g);
   float shoulder=clearCurb*(1.-smoothstep(.06,.62+.44*ageP,edge));
   float salt=(.47+rollP*.59)*shoulder;
   float residue=clamp(salt+.23*smoothstep(.515,.8,ageP),0.,1.);
   vec3 oldAggregate=textureGrad(stGutter,p*.5,d0,d1).rgb;
   vec3 granite=vec3(.078,.077,.073)*grainLight*(.894+.22*ageP+.15*(rollP-.47)-.119*pglaze+.072*groundH);
   float grooves=clamp(.74-.8*paint-.24*pseal,.28,.8);
   vec3 blendP=mix(base*vec3(1.12,1.045,.936),granite,grooves*(.49+.26*filmP));
   blendP*=1.-.09*pglaze-.12*residue-.142*patchC.g;
   blendP=mix(blendP,granite*mix(vec3(.52,.535,.563),vec3(.85,.83,.76),seedB),inPatch*.87);
   float scarScatter=smoothstep(-.28,.02,scar)*(1.-smoothstep(.02,.26,scar))*allowP;
   blendP*=1.-.36*bond-.072*scarScatter*(1.+2.*(localP.g-.46));
   // Hot-mix spreading streaks and small variations along the paving run.
   float bands=textureGrad(grit,p*vec2(.09,.016),pfootX*vec2(.09,.016),pfootY*vec2(.09,.016)).r;
   blendP*=clamp(.975+.18*(bands-.5)+.19*(rollP-.47)+.095*(localP.r-.5),.8,1.16);
   blendP=mix(blendP,oldAggregate*vec3(.95,1.11,1.15),clamp(residue*.71*filmP,0.,.8));
   blendP+=vec3(.045,.037,.026)*salt*(.43+.61*localP.g);
   base=mix(base,blendP,pmask*(1.-snow));
   // Irregular loss of the thermoplastic layer, pinholes and recesses.
   float flake=smoothstep(.24,.55,.32*localP.b+.45*stoneP+.23*grainLight-.36*groundH-.22);
   float sunBaked=smoothstep(.56,.795,ageP*.7+baseP.g*.15+chipP.a*.15);
   float loss=clamp(.038+.25*pglaze+.36*sunBaked+.25*inPatch+.49*bond+.68*flake+.165*(1.-binder),0.,.94);
   paint*=1.-pmask*(.12+.88*filmP)*loss;
   pigment*=mix(vec3(1.),vec3(.983,.967,.914)*(.925+.14*ageP+.1*groundH),pmask);
   pheight+=pmask*(.00029*groundH-.0012*inPatch-.0018*bond+paint*.00075*(1.-loss));
   kitNormal=stoneN*pmask*(1.-snow)*(.94-.47*paint)*(1.-.8*ppool);
   kitRough=clamp(binder+.025-.036*rollP+.053*groundH-.12*bond-.046*inPatch,.53,.936);
   // A nearly flat water surface occurs only in the lowest pockets. Water
   // bridges the microrelief but has a finite reflection lobe at grazing angles.
   float lowP=clamp(.37*baseP.g+.23*localP.r+.24*rollP+.16*ageP-.052*groundH+.085*inPatch+.09*shoulder,0.,1.);
   float pond=waterP*smoothstep(.69-.186*wet,.757-.186*wet,lowP+.047*pglaze);
   ppool=mix(ppool,pond,.37*pmask);
   filmCoverage=mix(filmCoverage,ppool,pmask);
   wetMix=mix(wetMix,wet*clamp(.51+.114*pglaze+.49*ppool,.0,1.),pmask);
   roadGloss+=pmask*(.074*bond+.04*inPatch);
`;
