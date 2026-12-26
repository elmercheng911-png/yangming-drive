import * as T from '../vendor/three.module.min.js';
// Foreground silvergrass. A stem carries separate sprays of spikelets.
// The root remains planted, and particles are never aligned to the camera.
export function plumes(groveWind){
 const vertices=[],tones=[],flex=[],normals=[],indices=[];
 let seed=67448;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const V=T.Vector3;
 const lateral=(a,w,h)=>new V(Math.cos(a)*w,h,Math.sin(a)*w);
 function strip(p,q,angle,w,b,color,tone,tip=0){
  const right=lateral(angle,w,0),end=lateral(angle,b,0);
  const base=vertices.length/3;
  for(let k=0;k<4;k++){
   const side=(k%2)*2-1;
   const loc=(k<2?p:q).clone().addScaledVector(k<2?right:end,side);
   const t=T.MathUtils.clamp(loc.y/1.78,0,1.13);
   vertices.push(loc.x,loc.y,loc.z);
   flex.push(t*(.19+.81*t),1,t*(k<2?tip*.77:tip));
   const shade=tone*(.69+.31*t)*(.94+.06*side);
   tones.push(...color.map(v=>v*shade));
   const n=lateral(angle+1.57+side*.64,1,.38+tip*.62).normalize();
   normals.push(n.x,n.y,n.z);
  }
  indices.push(base,base+1,base+2,base+2,base+1,base+3);
 }
 for(let i=0;i<7;i++){
  const angle=i*2.4,dir=lateral(angle,.21+.26*rand(),0);
  const root=lateral(angle,.12*rand(),-.11);
  const height=1.24+.53*rand();
  const stem=t=>root.clone().addScaledVector(dir,t*t).add(new V(.17*t*t,t*height,0));
  const stalk=[.28,.22,.085];
  for(let k=0;k<7;k++){
   const p=stem(k/7),q=stem((k+1)/7);
   for(let j=0;j<2;j++)strip(p,q,angle+j*1.57,.0042,.0033,stalk,.92);
  }
  for(let k=0;k<4;k++){
   const a=angle+k*2.42,base=stem(k*.115);
   const reach=.33+.32*rand(),rise=.43+.46*rand(),tuft=[.109+.095*rand(),.184+.084*rand(),.036];
   const leaf=t=>base.clone().add(lateral(a,reach*t,rise*t*(1.88-1.43*t)));
   for(let j=0;j<6;j++)strip(leaf(j/6),leaf((j+1)/6),a+1.6,.012*(1-j/6),.012*(1-(j+1)/6),tuft,1,j*.05);
  }
  const length=.27+.17*rand(),tint=[.56,.421+rand()*.095,.237+rand()*.086];
  const tuft=t=>stem(1).addScaledVector(dir,t*length*.85).add(new V(.072*t,t*length,0));
  for(let k=0;k<4;k++)strip(tuft(k/4),tuft((k+1)/4),angle,.004,.003,tint,.94,.23);
  for(let k=0;k<36;k++){
   const t=k/36,a=angle+k*2.39+rand()*.22,p=tuft(t);
   const l=(.096-.062*t)*(.5+.78*rand()),q=p.clone().add(lateral(a,l*.53,l));
   strip(p,q,a+1.57,.0048,.0009,tint,.74+.44*rand(),.38);
   for(let j=0;j<4;j++){
    const o=p.clone().lerp(q,.22*j);
    const fine=o.clone().add(lateral(a+j*1.73,.012+rand()*.009,.024+rand()*.024));
    strip(o,fine,a-j,.0038,.0001,tint,.86+.41*rand(),.46);
   }
  }
 }
 const geo=new T.BufferGeometry();
 for(const [key,data] of Object.entries({position:vertices,color:tones,bendProfile:flex,normal:normals}))
  geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
 geo.setIndex(indices);
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.69});
 mat.shadowSide=T.DoubleSide;
 mat.onBeforeCompile=s=>{
  groveWind(s);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>',
   T.ShaderChunk.lights_physical_pars_fragment.replace(
    'vec3 irradiance = dotNL * directLight.color;',`
    // Diffuse transmission through pale spikelets during backlighting.
    float silk=smoothstep(.19,.37,material.diffuseColor.r);
    float glow=pow(saturate(-dot(directLight.direction,geometryViewDir)),4.);
    vec3 irradiance=directLight.color*(dotNL*.78+.054+(.14+.26*glow)*silk*
      (.24+abs(dot(geometryNormal,directLight.direction))));`))
   .replace('#include <opaque_fragment>',`
    // A pixel can cover many fibres and air gaps. Roll off the collective
    // highlight before the HDR bloom pass, preserving the warm hue.
    float peak=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
    outgoingLight/=1.+max(0.,peak-.27)*1.48;
    #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>'silvergrass-fibres';
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 depth.onBeforeCompile=groveWind;depth.customProgramCacheKey=()=>'plume-depth';
 return {geo,mat,depth};
}
