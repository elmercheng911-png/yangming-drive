// Danda alone uses the negative half of lane.w. Positive values retain their
// meaning for access roads and off-route strips in the common highway shader.
export function gradePigment(material){
 const prior=material.onBeforeCompile,key=material.customProgramCacheKey;
 material.customProgramCacheKey=()=>key.call(material)+'-danda-runoff-v3';
 material.onBeforeCompile=function(s,renderer){
  prior.call(this,s,renderer);
  const color='float margin=vergeD+.72*(gravelC.a-.5)+.36*(noiseA.b-.5);';
  const relief='grainsD=mix(grainsD,.004*(noiseA.r-.5),spread);';
  if(!s.fragmentShader.includes(color)||!s.fragmentShader.includes(relief))throw Error('丹大林道路床材質不相符');
  s.fragmentShader=s.fragmentShader.replace(color,`
   float wearQ=clamp(-local,0.,1.)*(1.-liuGate);
   float screeQ=clamp(-local-1.,0.,1.);
   float bendQ=1.-smoothstep(trailGate-49.,trailGate+59.,m);
   float trackQ=clamp(rutD*1.42+.15*runoffD,0.,1.);
   float uplandQ=smoothstep(2220.,2570.,P.y);
   float highQ=smoothstep(2650.,2810.,P.y);
   float moistQ=(1.-smoothstep(.22,.78,screeQ))*(1.-bendQ)*(.4+.6*smoothstep(.06,.66,dampD+.3*dig+.41*mudRaw));
   vec2 dragQ=vec2(x+.052*sin(m*.82)+.024*chipNoise,m);
   vec4 fineQ=texture2D(trailChips,dragQ*vec2(1.24,.337));
   vec3 speckQ=texture2D(grit,domain*2.62+.18*gravelA.rg).rgb;
   float fractionQ=clamp(.20+.44*roller.g+.23*gravelC.r+.29*chipNoise-.12*trackQ,.03,.98);
   float lapQ=smoothstep(.21,.76,gravelB.a*.54+fineQ.a*.4+.45*chipNoise-.19*trackQ);
   float skinQ=closeGrain*(.53*speckQ.g+.74*fineQ.g+.39*finesD.r-.788);
   // Rough edged slab lines crossed by cement fines. Controlled by the
   // exposed portion of the original concrete bed only.
   float phaseQ=m+.077*x+.106*sin(.42*m)+.045*(gravelC.a-.44)+.022*chipNoise;
   float lineQ=abs(fract(phaseQ*.2365)-.5);
   float jointQ=(1.-smoothstep(.0018,.009+.25*az,lineQ))*(1.-smoothstep(.018,.168,az));
   float crackQ=abs(.035*sin(m*.75)+.028*sin(3.84*m)+.039*(gravelB.a-.5)+.14*sin(.64*m)+x-.58*sin(.15*m));
   crackQ=(1.-smoothstep(.002,.010+ax,crackQ))*smoothstep(.41,.66,noiseB.g+.11*chipNoise)*(1.-smoothstep(.015,.05,ax));
   float flawQ=max(jointQ*.74,crackQ);
   float weatherQ=smoothstep(.23,.71,.35*noiseA.b+.25*gravelA.r+.37*roller.r+.21*shoulderD-.18*trackQ);
   vec3 slabQ=mix(vec3(.209,.202,.18),vec3(.112,.114,.105),weatherQ);
   slabQ*=clamp(.94+.41*(sandD-.94)+.36*(fineQ.a-.49)+.16*skinQ-.55*flawQ-.11*trackQ,.33,1.41);
   // Abraded plate fragments are dark at a cut bank and finer/paler in
   // wheel hollows. Shaded soil and moist tyre channels stay less specular.
   vec3 fragmentsQ=mix(vec3(.074,.072,.068),vec3(.213,.199,.181),fractionQ);
   fragmentsQ=mix(fragmentsQ,vec3(.115,.128,.134)*(.54+.91*fractionQ),.62*shatteredD);
   fragmentsQ*=clamp(.83+.51*(facets-.80)+.38*(gravelB.a-.52)+.43*skinQ+.24*(bedD.g-.48)-.18*dig,.26,1.68);
   vec3 finesQ=mix(vec3(.096,.059,.035),vec3(.176,.125,.081),.74*noiseB.g+.22*gravelA.b);
   finesQ*=.79+.35*matrixD+.27*(fineQ.b-.48)+.37*skinQ;
   vec3 originQ=mix(finesQ,fragmentsQ,clamp(.19+.74*screeQ+.34*lapQ+.14*highQ-.28*trackQ-.25*moistQ,0.,1.));
   float grooveShadeQ=clamp(.66*runoffD+.51*bowlsD,0.,1.);
   float peelQ=clamp(.38+.31*screeQ+.14*trackQ+.10*uplandQ-.25*outerD,0.,.89);
   originQ*=1.+.10*trackQ-.22*grooveShadeQ-.29*film-.14*dig-.14*moistQ;
   originQ=mix(originQ,slabQ,cementD);
   float washQ=smoothstep(.07,.91,compactD+.46*dig+.38*runoffD)*(.55+.45*weatherQ);
   // Wheel scouring shifts the fine fraction away from the lip. Break up
   // the channel according to local compression rather than drawing stripes.
   float polishQ=smoothstep(.07,.58,rutD+.27*(fineQ.a-.46)+.29*(gravelA.a-.55));
   float gougeQ=smoothstep(.14,.67,runoffD*.34+dig*.56+polishQ*.45+.19*(gravelA.a-.55));
   float surfaceQ=.5+.5*smoothstep(.08,.75,screeQ);
   originQ*=max(.46,1.+(.35*polishQ*surfaceQ-.41*gougeQ-.21*moistQ*dig)*(1.-.84*cementD));
   originQ*=1.+.26*(fineQ.r-.5)*closeGrain+.22*(gravelC.a-.5);
   float binderQ=wet*washQ*(1.-.75*screeQ)*(1.-.89*cementD);
   float shoreQ=1.-smoothstep(.05,.86,vergeD+.47*chipNoise+.24*(gravelB.a-.45));
   originQ=mix(originQ,originQ*vec3(.66,.61,.53),shoreQ*(.44+.43*moistQ));
   soil=mix(soil,originQ,wearQ*max(.77*cementD,peelQ)*(1.-.80*poolD));
   film=mix(film,min(1.,film+(.12+.10*moistQ)*binderQ),wearQ);
   float reliefQ=(.009*skinQ+.008*(gravelB.g-.5))*(.61+.67*screeQ)*(1.-.51*trackQ)-.005*gougeQ
       -.0035*flawQ*cementD+.004*(fineQ.a-.5);
   `+color)
   .replace(relief,'grainsD+=reliefQ*wearQ*(1.-.75*poolD);\n'+relief);
 };
}
