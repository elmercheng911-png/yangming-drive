import * as T from '../vendor/three.module.min.js';

// All dimensions are in game metres. The span, alignment and roadway widths
// come from track.bin. The individual fracture and weathering patterns are
// procedural, not a survey of the rock. A single indexed surface joins the
// lining to the daylight faces, the outer slope and the buried rock feet.
const {abs,min,max,sin,cos,PI,pow}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const wall=8,arc=48,last=arc+2*wall;
function bedrock(U,chips){
 const mat=new T.MeshStandardMaterial({roughness:.89,side:T.DoubleSide,shadowSide:T.DoubleSide});
 mat.customProgramCacheKey=()=>'danda-rock-cut-v1';
 mat.onBeforeCompile=p=>{
  Object.assign(p.uniforms,U);p.uniforms.rockChips={value:chips};
  p.vertexShader='attribute vec3 rockCut; varying vec3 facePos,faceCut,faceN;\n'+p.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   facePos=position;
   faceN=normal;
   faceCut=rockCut;
  `);
  p.fragmentShader=`
   varying vec3 facePos,faceCut,faceN;
   uniform sampler2D grit,rockMap,billow,rockChips;
   uniform float wet,snow;
   vec3 cutRock(sampler2D tex,vec3 atCut,vec3 axis){
    return texture2D(tex,atCut.zy).rgb*axis.x
     +texture2D(tex,atCut.xz).rgb*axis.y
     +texture2D(tex,atCut.xy).rgb*axis.z;
   }
  `+p.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 axisCut=faceN*faceN;
   axisCut*=axisCut;
   axisCut/=max(.00001,dot(axisCut,vec3(1.)));
   vec3 cutGrain=cutRock(grit,facePos*.71,axisCut);
   vec3 cutMass=cutRock(billow,facePos*.087,axisCut);
   vec3 cutOre=cutRock(rockMap,facePos*vec3(.146,.19,.146)+.041*cutMass,axisCut);
   float bandsCut=dot(facePos,vec3(.235,1.,-.16))+1.58*cutMass.g+.096*cutGrain.g+.19*cutOre.r;
   float sharpCut=1.-smoothstep(.024,.15,fwidth(bandsCut));
   float seamCut=1.-smoothstep(.012,.109,abs(fract(bandsCut*1.47)-.5));
   float faultCut=dot(facePos,vec3(.48,.21,.31))+.63*cutMass.r+.26*cutOre.b;
   float cleftCut=(1.-smoothstep(.016,.06,abs(fract(faultCut)-.5)))*smoothstep(.35,.66,cutMass.b);
   float stainCut=smoothstep(.25,.74,.53*cutMass.r+.25*cutOre.b+.22*cutGrain.g);
   vec3 foldCut=vec3(facePos.x,bandsCut,facePos.z);
   vec3 scalesCut=cutRock(rockChips,foldCut*vec3(.064,.319,.067),axisCut);
   vec3 bedsCut=cutRock(rockChips,foldCut*vec3(.14,.547,.135),axisCut);
   float shardsCut=clamp(.61*scalesCut.r+.39*bedsCut.r,0.,1.);
   float seamFine=1.-smoothstep(.04,.23,abs(fract(bandsCut*6.2+scalesCut.r*.51)-.5));
   float splinterCut=smoothstep(.33,.82,.43*cutMass.r+.57*scalesCut.g);
   float splitCut=(1.-smoothstep(.14,.40,shardsCut))+.23*seamFine*sharpCut;
   float layerCut=(.41+.78*cutOre.g+.56*cutGrain.r+.32*cutMass.g)
     *(.57+.74*shardsCut+.13*scalesCut.g+.39*splinterCut)*(1.-.51*splitCut);
   vec3 shaleCut=mix(vec3(.120,.128,.134),vec3(.194,.146,.109),stainCut);
   float coverCut=faceCut.y*smoothstep(.29,.65,.43*cutMass.g+.19*cutGrain.g+.21*cutOre.b+.17*scalesCut.r);
   float upCut=clamp(faceN.y,0.,1.);
   vec3 rockCutColor=mix(shaleCut,vec3(.065,.093,.032),min(1.,coverCut));
   float moistureCut=clamp(.15*stainCut+wet*(.04+.88*faceCut.z),0.,1.);
   diffuseColor.rgb=rockCutColor*layerCut*faceCut.x*(1.-.25*sharpCut*seamCut-.38*cleftCut)*(1.-.42*moistureCut);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.76,.82),snow*faceCut.z*smoothstep(.32,.88,upCut));
   float reliefCut=.073*cutOre.g+.0048*cutGrain.r+.039*cutMass.g-.023*sharpCut*seamCut-.034*cleftCut
     +.022*scalesCut.g+.009*bedsCut.g-.012*splitCut;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=.936-.46*moistureCut;
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 dxCut=-dFdx(vViewPosition),dyCut=-dFdy(vViewPosition);
   vec3 uCut=cross(dyCut,normal),vCut=cross(normal,dxCut);
   float detCut=dot(dxCut,uCut);
   vec3 gradCut=(uCut*dFdx(reliefCut)+vCut*dFdy(reliefCut))*sign(detCut)/max(abs(detCut),1.e-8);
   normal=normalize(normal-gradCut*inversesqrt(1.+1.34*dot(gradCut,gradCut)));
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*(1.-faceCut.z)*.064;
   #include <opaque_fragment>
  `);
 };
 return mat;
}

export function excavate(g,b,at){
 const xyz=[],rock=[],idx=[],bank=new Map();
 const s=g.stations,first=s[b.start],end=s[b.end];
 const radius=.98+.5*max(...g.widths.slice(b.start,b.end+1));
 function vertex(m,x,h,ao,green,open){
  const p=at(m,x,h);
  xyz.push(p.x,p.y,p.z);rock.push(ao,green,open);
  return xyz.length/3-1;
 }
 function between(a,b,reverse=false){
  // a and b index the same two edges for both adjoining bands. At a
  // portal there is no additional circular cap with a different radius.
  if(reverse)[a,b]=[b,a];
  for(let k=1;k<a.length;k++)idx.push(a[k-1],b[k-1],a[k],a[k],b[k-1],b[k]);
 }
 const cols=7,strips=24;
 let prev;
 for(let n=0;n<=(b.end-b.start)*cols;n++){
  const j=b.start+Math.floor(n/cols),f=(n%cols)/cols;
  const m=f?mix(s[j],s[j+1],f):s[j],depth=min(m-first,end-m);
  const mouth=1-ease(depth,0,7);
  const high=at(m).y;
  const level=d=>{const p=at(m,d);return g.earth(p.x,p.z)-high};
  const left=level(-14),right=level(14);
  const bulge=2.42+.51*sin(.167*m)+min(4,max(.25,.23*(left+right)));
  const crest=8.52+bulge*ease(depth,0,17)+.54*sin(.42*m)+.29*cos(.15*m);
  // Tuck the exposed rim back into the slope. On the valley side the
  // original terrain may sit tens of metres below the centreline.
  const rim=d=>{
   const valley=ease(-(d<0?left:right),.7,10);
   return m+(m-first<end-m?1:-1)*mouth*ease(abs(d),5.9,12.3)
    *(.56+valley*(1.56+.52*cos(1.42*d+b.start)));
  };
  const row={inside:[],outside:[],profile:[],curve:[]};
  const {inside,outside,profile,curve}=row;
  for(let i=0;i<=last;i++){
   const side=i<=last/2?1:-1;
   const z=min(i,last-i),a=PI*(max(0,z-wall)/arc),v=sin(a),u=cos(a);
   const phase=i+.45*sin(.35*m);
   const chip=.073*cos(.92*phase+.96*m)+.066*sin(m*.51-.34*phase)+.046*cos(m*2.76+i*1.27)+.029*sin(3.7*i-1.2*m);
   const width=radius+.045+chip;
   const x=side*width*pow(u,.86);
   const h=z<wall?mix(-1.30,1.42,z/wall):1.42+pow(v,.82)*(width-.18);
   const light=.62+.21*mouth+.12*ease(h,0,1.6)+.37*chip;
   inside.push(vertex(m,x,h,light,.035*mouth,0));
   curve.push([x,h]);
   // Follow the actual cross slope. The buried foot on the downhill
   // side can be many metres below the road. Do not leave it in the air.
   const flank=side<0?left:right;
   const shoulder=11.45+.48*sin(.25*m+.83*side);
   const fraction=z<wall?0:(z-wall)/(arc*.5);
   const d=z<wall?mix(14,shoulder,z/wall):shoulder*(1-fraction);
   const out=side*d;
   const drop=ease(-flank,.7,11);
   const toe=1.97+.35*sin(.29*m+side)-min(7.8,max(0,-flank*.32))-drop;
   const ledge=1-pow(1-fraction,4);
   const ripple=.46*cos(.75*m-.88*out)+.74*sin(.31*m+.71*out)+.27*cos(1.75*m+1.46*out);
   const slope=min(.62,max(-.62,(right-left)*.034));
   const top=z<wall?mix(min(-1.9,flank-2.3),toe,z/wall):
    mix(toe,crest,ledge)+slope*out*ledge+ripple*ledge+max(0,flank*.09)*sin(PI*fraction)-drop*1.53*sin(PI*fraction)*pow(1-fraction,1.3);
   profile.push([out,top]);
   outside.push(vertex(rim(out),out,top,1.+.2*chip,.72+.48*ledge,1));
  }
  if(!f){
   // Interpolate on the very same row as the cap when placing the
   // existing ridge vegetation. Do not change the order of the seeds.
   bank.set(j,d=>{
    let k=1;
    while(k<last&&profile[k][0]>d)k++;
    const [x,y]=profile[k-1],[X,Y]=profile[k];
    return high+mix(y,Y,(d-x)/(X-x));
   });
  }
  const foot=i=>{
   const [x,h]=curve[i],[d,y]=profile[i],parts=[inside[i]];
   for(let k=1;k<strips;k++){
    const u=mix(x,d,k/strips),v=mix(h,y,k/strips);
    parts.push(vertex(rim(u),u,min(v,level(u)-1.2),.71,.28,1));
   }
   parts.push(outside[i]);
   return parts;
  };
  row.base=[foot(0),foot(last)];
  if(prev){
   between(prev.inside,inside,true);
   between(prev.outside,outside);
   between(prev.base[0],row.base[0]);
   between(prev.base[1],row.base[1],true);
  }
  if(!prev||m===end){
   const sign=prev?1:-1;
   let earlier=inside;
   for(let k=1;k<=strips;k++){
    const t=k/strips,warp=sin(PI*t),ring=k===strips?outside:[];
    if(k<strips)for(let i=0;i<=last;i++){
     if(i===0||i===last){ring.push(row.base[i===0?0:1][k]);continue}
     const [x,h]=curve[i],[d,y]=profile[i],u=mix(x,d,t),v=mix(h,y,t);
     const sheet=v+.19*u+.19*sin(u*.48+v*.75+m)+.076*cos(v*4-.73*u);
     const bed=sin(sheet*4.95+.58*sin(u*1.2+m));
     const shelf=mix(-.24,.28,ease(bed,-.37,.18));
     const split=cos(v*.43+1.85*u+.53*cos(v*.71-u*.87+m*.34));
     const mass=.55+.37*sin(.87*u-.76*v+m)+.42*cos(v*.64+u*.32)+.34*sin(m+u*.25);
     const cut=mass+shelf+.225*split+.187*sin(2.6*u-1.8*v+m)+.11*cos(3.4*u+3.17*v);
     const inset=warp*(cut+.73*ease(abs(u),4,10))+.27*sin(PI*t*3);
     const moss=ease(t,.31,.91)*.97+.21*ease(abs(u),4.9,8.2)+.06*sin(v*1.55);
     const ao=.78+.21*ease(t,0,.20)+.15*(cut-.4)+.14*bed;
     ring.push(vertex(rim(u)+sign*inset,u,v,ao,max(0,moss),ease(t,0,.19)));
    }
    between(earlier,ring,sign>0);
    earlier=ring;
   }
  }
  prev=row;
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('rockCut',new T.Float32BufferAttribute(rock,3));
 geometry.setIndex(idx);geometry.computeVertexNormals();
 return {geometry,bank};
}
export function rockTunnels(group,g,U,at){
 const mat=bedrock(U,g.trailChips);
 const cap=g.dandaTunnelCap=new Map();
 for(const span of g.tunnels){
  const {geometry,bank}=excavate(g,span,at);
  for(const [j,fn]of bank)cap.set(j,fn);
  const tube=new T.Mesh(geometry,mat);
  tube.name=span.name;tube.receiveShadow=tube.castShadow=true;group.add(tube);
 }
}
