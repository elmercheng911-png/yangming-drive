import * as T from '../vendor/three.module.min.js';
// DTM 20 m, project coordinates x east / z south. Baked in a 48-direction
// hemisphere on the local GPU. Bins carry no inferred ground-truth species.
export async function loadSlopeField(geo){
 const response=await fetch('danda/valleySky.bin');
 if(!response.ok)throw Error('丹大坡面採樣 '+response.status);
 const v=new Uint8Array(await response.arrayBuffer());
 if(v.length!==1408*576*4)throw Error('丹大山谷網格版本');
 const atlas=new T.DataTexture(v,1408,576,T.RGBAFormat);
 atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;
 atlas.generateMipmaps=true;atlas.needsUpdate=true;
 geo.forestSlopeAt=(x,z,out=[0,0,0,0])=>{
  const u=Math.max(0,Math.min(1406.999,(x+14080)/20)),w=Math.max(0,Math.min(574.999,(z+7200)/20));
  const i=Math.floor(u),j=Math.floor(w),k=(i+j*1408)*4,a=u-i,b=w-j;
  for(let t=0;t<4;t++)out[t]=((1-b)*(v[k+t]*(1-a)+v[k+t+4]*a)+b*(v[k+t+5632]*(1-a)+v[k+t+5636]*a))/255;
  return out;
 };
 return geo.forestSlopeMap=atlas;
}
export const slopesHeader=`
 uniform sampler2D ddSkyValley;
 vec4 valleyField(vec2 xz){return texture2D(ddSkyValley,(xz+vec2(14090.,7210.))/vec2(28160.,11520.));}
`;
export const soil=`
 // Sky visibility, canopy obstruction, concavity and slope break. The
 // low-frequency signals follow measured topography; grain is procedural.
 vec4 dsF=valleyField(p.xz);
 float dsArea=smoothstep(-12830.,-12788.,p.x)*validDD*(1.-focusQ)*(1.-fan);
 float dsEdge=smoothstep(.13,.42,slope+dsF.a*.11+.07*(c.g-.52));
 float dsBrush=smoothstep(2360.,2730.,p.y)* (1.-smoothstep(2.,8.,chmDD));
 float dsStand=smoothstep(2.,14.,chmDD+dsF.g*4.);
 float dsOccl=clamp(1.-dsF.r+dsF.g*.53,0.,1.);
 float dsWet=clamp(.17+dsF.b*.51+.44*dsOccl+.31*wet+.35*(scrub.r-.56),0.,1.);
 float dsNear=1.-smoothstep(45.,160.,distanceToEye);
 // Broken ledges and irregular mats of litter on the open forest floor.
 vec2 dsRock=vec2(dot(p.xz,vec2(.56,.83)),p.y-.23*p.x+.12*p.z);
 vec2 dsWarp=dsRock+1.66*(c.br-.5)+.138*(stalk.rg-.5);
 vec3 dsMineral=texture2D(rockMap,dsWarp*vec2(.38,.64)).rgb;
 vec3 dsFlake=texture2D(grit,dsWarp*vec2(.55,2.16)).rgb;
 vec3 dsChaff=texture2D(grit,mat2(.47,-.88,.88,.47)*worldQ*1.53+.021*b.rg).rgb;
 float dsRib=dsRock.y*1.64+.6*stalk.r+.21*dsMineral.g+3.1*scrub.g;
 float dsChip=(1.-smoothstep(.018,.115,abs(fract(dsRib)-.52)))*(1.-smoothstep(.08,.52,fwidth(dsRib)));
 float dsShelf=smoothstep(.19,.68,.57*dsMineral.g+.39*dsFlake.r+.26*ashQ.b-.12*dsChip);
 vec3 dsStone=mix(vec3(.043,.044,.043),vec3(.204,.188,.164),dsShelf)*(.46+.68*flake.r+.21*ashQ.r);
 dsStone*=1.-.31*dsChip-.14*dsWet;
 vec3 dsDuff=mix(vec3(.047,.029,.013),vec3(.158,.105,.047),smoothstep(.35,.72,dsChaff.r*.47+.36*ashQ.b+.28*stalk.g));
 vec3 dsMoss=mix(vec3(.023,.035,.009),vec3(.081,.104,.025),.55*ashQ.r+.45*dsChaff.b);
 float dsClump=smoothstep(.26,.71,.26*clumpDetailQ+.33*shadeQ+.33*padQ+.15*dsWet+.16*(sandQ.r-.52));
 vec3 dsFloor=mix(dsDuff,dsMoss,dsClump)*(.62+.43*ashQ.b+.28*dsChaff.g+.23*(b.r-.5));
 vec3 dsTuft=mix(vec3(.047,.063,.016),vec3(.224,.169,.055),.16+.38*sunQ+.23*scrub.r+.21*ashQ.b);
 dsTuft*=.33+.54*padQ+.31*clumpDetailQ+.13*stalk.g+.39*ashQ.r;
 vec3 dsBase=mix(cover,dsFloor,dsNear*(.46+.43*dsStand)*(1.-.54*boundary));
 dsBase=mix(dsBase,dsTuft,.82*dsBrush*(1.-.91*boundary));
 dsBase=mix(dsBase,dsStone,dsEdge*mix(.47,.93,dsNear)*(1.-.74*dsStand*(1.-dsNear)));
 dsBase=mix(dsBase,dsMoss,.54*dsNear*dsEdge*dsClump*smoothstep(.37,.92,dsWet));
 dsBase*=1.-.32*dsOccl-.11*dsWet*dsNear;
 cover=mix(cover,dsBase,dsArea);
 float dsRockH=.041*dsShelf+.016*dsMineral.r+.011*dsFlake.b-.018*dsChip;
 float dsFloorH=.016*ashQ.r+.012*dsChaff.g+.026*dsClump+.031*padQ;
 qRelief+=dsArea*dsNear*mix(dsFloorH,dsRockH,dsEdge);
`;
