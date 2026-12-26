import {trimChengdeShoulder} from './chengdeJoin.js';
import {fixtures} from './loopFixtures.js';
// Travelling surface for the existing island portion of the ring only.
// Wheel polish, aggregate, bleed and weathering are material-scale estimates.
// Actual data provenance and exclusions are documented in 鋪面.md.
import * as T from '../vendor/three.module.min.js';
import {coatRoad} from '../miyagi/game/roadOptics.js';
import {atRoad,sectionMesh,tween,tunnelPiece} from '../taroko/passWorks.js';
import {ring,ways} from './loopPavingData.js';
const {abs,ceil,floor,min,max,round}=Math;
export const isCircuit=r=>!!ring[r?.id];
function floorSkin(U){
 const deep=globalThis.document?.documentElement?.hasAttribute('data-rtx-route');
 const m=deep?new T.MeshPhysicalMaterial({side:T.DoubleSide,clearcoat:1}):new T.MeshStandardMaterial({side:T.DoubleSide});
 m.customProgramCacheKey=()=>deep?'tw-ring-tarmac-coat-1':'tw-ring-tarmac-1';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  const vary='varying vec4 alongRoad,striping,finishMix; varying vec3 pavingPosition;\n';
  s.vertexShader=vary+'attribute vec4 stripUV,laneInfo,wearInfo;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nalongRoad=stripUV;striping=laneInfo;finishMix=wearInfo;pavingPosition=position;');
  s.fragmentShader=vary+'uniform sampler2D grit,tar,mirrorMap; uniform mat4 mirrorVP; uniform float wet,snow,rain,mirrorOn,clockT;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    // UVs are in metres per chord. Anti-alias paint in the wearing course,
    // never on a floating plane. Deck joints refer to true bridge limits.
    float sideM=alongRoad.x,axial=alongRoad.y,halfRoad=alongRoad.z,shelter=alongRoad.w;
    float inside=halfRoad-abs(sideM);
    float pixel=clamp(fwidth(sideM)*.48,.001,.72);
    float rangePx=clamp(fwidth(axial)*.52,.002,1.1);
    float nearby=1.-smoothstep(.026,.26,max(rangePx,pixel));
    vec2 roadUV=vec2(sideM,axial);
    vec2 worldUV=pavingPosition.xz;
    vec3 ringTonal=texture2D(grit,worldUV*.039).rgb;
    vec3 scatter=texture2D(grit,roadUV*vec2(.112,.053)).rgb;
    vec3 bits=texture2D(grit,worldUV*.41).rgb;
    vec3 gravel=texture2D(tar,worldUV*mat2(.218,.127,-.127,.218)).rgb;
    float fineStone=texture2D(tar,roadUV*.618).g-.115;
    float lanePitch=striping.x;
    float atLane=abs(mod(abs(sideM),lanePitch)-.5*lanePitch);
    float offset=abs(atLane-.767+.073*(scatter.g-.5));
    float trace=(1.-smoothstep(.047,.42,offset))*(1.-smoothstep(.18,.63,atLane-lanePitch*.4));
    float polished=trace*trace;
    float dirt=1.-smoothstep(.0,.37+.43*ringTonal.b,inside+.075*(bits.g-.5));
    float worn=.018*(bits.b-.5)*nearby;
    float phase=abs(mod(axial+.044*scatter.b,10.)-5.);
    float dash=1.-smoothstep(1.82-rangePx,1.82+rangePx,phase);
    float wide=striping.y;
    float split=abs(mod(abs(sideM)+.5*lanePitch,lanePitch)-.5*lanePitch);
    float dashed=(1.-smoothstep(.056-pixel,.056+pixel,split+worn))*dash*wide;
    dashed*=smoothstep(.5,.93,abs(sideM)) * smoothstep(.52,1.19,inside);
    float yellow=(1.-smoothstep(.062-pixel,.062+pixel,abs(abs(sideM)-.124+worn)))*min(1.,.062/pixel);
    float white=(1.-smoothstep(.066-pixel,.066+pixel,abs(inside-.346+worn)))*min(1.,.066/pixel);
    float bar=1.-smoothstep(.204-pixel,.204+pixel,abs(mod(sideM+.41,.82)-.41));
    float zebra=bar*(1.-smoothstep(1.69-rangePx,1.69+rangePx,abs(axial-striping.w)))*smoothstep(.23,.45,inside);
    float zone=striping.z;
    float jointOffset=abs(finishMix.x+.011*sideM);
    float joint=(1.-smoothstep(.060,.088+rangePx,jointOffset))*nearby;
    float seam=(1.-smoothstep(.006,.019+pixel,abs(inside-.88-.52*scatter.r-.25*ringTonal.g-.025*bits.g)))*nearby;
    float age=mix(.86,1.06,ringTonal.g);
    float bare=max(.023,(.082+.32*(gravel.r-.088)+.124*fineStone*nearby+.014*(bits.g-.49))
      *age*(1.-.126*polished-.31*seam+.13*(scatter.b-.5)-.087*finishMix.z));
    vec3 asphalt=bare*vec3(.984,.989,1.);
    asphalt=mix(asphalt,vec3(.134,.116,.087),dirt*(.24+.41*ringTonal.g+.057*finishMix.w)*(1.-shelter));
    float lip=smoothstep(.022,.033,jointOffset)*(1.-smoothstep(.038,.049,jointOffset));
    asphalt=mix(asphalt,vec3(.015+.126*lip),joint);
    float paintLife=clamp(.92+.25*(bits.r-.54)-.19*polished-.59*joint-.14*seam,.14,1.);
    float paint=max(zebra,max(white,max(yellow,dashed))*zone)*paintLife;
    vec3 tone=mix(vec3(.77,.754,.69),vec3(.92,.493,.064),step(max(white,max(zebra,dashed)),yellow));
    asphalt=mix(asphalt,tone*(.9+.38*(gravel.g-.12)+.24*(bits.r-.45)),paint);
    float pool=smoothstep(.29,.87,.51*ringTonal.g+.29*scatter.r+.36*polished+.16*dirt);
    float waterFilm=wet*(.68+.32*pool)*(1.-.96*shelter);
    float frozen=clamp((snow*1.36-.19-.37*trace+.27*dirt+.13*(scatter.b-.5))*(1.-shelter),0.,.968);
    diffuseColor.rgb=mix(asphalt*(1.-.38*waterFilm)*(1.-.23*shelter),vec3(.84,.883,.94)*(.93+.15*bits.g),frozen);
    float lift=.0049*(gravel.r-.115)+.0037*fineStone*nearby-.0017*polished-.003*joint-.0019*seam+.00096*paint;
   `)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(mix(.851-.15*polished-.129*paint-.13*joint+.17*(bits.g-.5),.46-.214*pool,waterFilm)+.17*frozen,.18,.96);
   `)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 dA=-dFdx(vViewPosition),dB=-dFdy(vViewPosition);
    vec3 pA=cross(dB,normal),pB=cross(normal,dA);
    float det=dot(dA,pA);
    vec3 gradient=(pA*dFdx(lift)+pB*dFdy(lift))*sign(det)/max(1.e-9,abs(det));
    normal=normalize(normal-gradient*inversesqrt(1.+21.*dot(gradient,gradient))*(1.-.52*paint)*(1.-.84*frozen)*(1.-.7*pool*waterFilm));
   `)
   .replace('#include <opaque_fragment>',`
    float lamp=.26+.62*pow(max(0.,cos(axial*.5235987756)),3.);
    outgoingLight+=shelter*finishMix.y*(diffuseColor.rgb*(.23+lamp*vec3(.84,.48,.26))+vec3(.023,.014,.008)*lamp);
    #include <opaque_fragment>
   `);
  if(deep)coatRoad(s,{point:'pavingPosition',grain:'bits',lane:'trace',polish:'polished',paint:'paint',pool:'pool',water:'waterFilm',frost:'frozen',cover:'shelter',paved:'1.'});
 };
 return m
}
export function circuitKit(works){return {materials:works.materials,deck:floorSkin(works.U)}}

// Fixed lateral offsets are outside the original playable footprint.
// Direction d is positive to the right along the stored axis, independent
// of whether the vehicle is currently following that axis in reverse.
function trim(G,a,b,d){
 const u=d*a.w,v=d*b.w;
 return (k,x,y,z,w,c)=>G.band(k,a,b,u+d*x,y,u+d*z,w,c,v+d*x,v+d*z)
}
function member(G,a,b,d,k,x,y,z,w,c,seal=false){
 G.box(k,a,b,d*(a.w+x),y,d*(a.w+z),w,c,d*(b.w+x),d*(b.w+z),seal)
}
function series(a,b,pitch,width,build){
 for(let i=ceil(a.m/pitch);i*pitch<b.m;++i){
  const m=i*pitch;
  build(tween(a,b,m-width*.5),tween(a,b,m+width*.5),i)
 }
}
function steel(G,a,b,d){
 const face=trim(G,a,b,d);
 const prof=[[.22,.49],[.17,.513],[.141,.572],[.189,.612],[.239,.656],[.182,.708],[.146,.766],[.172,.805],[.222,.836]];
 for(let j=1;j<prof.length;j++)face(1,...prof[j-1],...prof[j],j===4?0x707676:0x989e9d);
 series(a,b,3.84,.112,(p,q,i)=>{
  member(G,p,q,d,1,.25,-.19,.37,.806,0x666d6d,true);
  member(G,p,q,d,1,.166,.59,.258,.726,0x686c67,true);
  if(i%3===0){
   member(G,p,q,d,0,.214,.787,.316,1.032,0xaaa89e,true);
   member(G,p,q,d,3,.202,.916,.326,1.009,0xb26525,true)
  }
 })
}
function viaduct(G,a,b,d,foot){
 const face=trim(G,a,b,d),rail=foot?1.33:.19;
 face(0,0,0,rail+.51,-.034,0x8b877d);
 face(0,rail+.51,-.034,rail+.51,-.683,0x837e73);
 if(foot){
  face(0,.085,-.014,.10,.148,0xaaa59b);
  face(0,.10,.148,rail+.13,.171,0xb4afa2);
  face(0,.17,.15,.197,.15,0x6d6a66)
 }
 // Lower compression curb, cap, two exposed rails and bolted stanchions.
 face(0,rail,.017,rail,.477,0x9d988d);
 face(0,rail,.477,rail+.078,.594,0xaca8a1);
 face(0,rail+.078,.594,rail+.403,.594,0xb4b1a4);
 face(0,rail+.403,.594,rail+.403,-.04,0x818078);
 member(G,a,b,d,1,rail+.119,.702,rail+.194,.778,0x818787);
 member(G,a,b,d,1,rail+.095,.982,rail+.222,1.101,0x9fa5a1);
 series(a,b,2.41,.139,(p,q,i)=>{
  member(G,p,q,d,1,rail+.16,.59,rail+.281,1.038,0x777e7e,true);
  member(G,p,q,d,1,rail+.102,.592,rail+.334,.637,0x646a6b,true);
  if(i%4===0)member(G,p,q,d,3,rail+.098,.851,rail+.156,.946,0xaf5f21,true)
 })
}
function shoulder(G,a,b,d,slope,foot,rail,urban,open){
 const face=trim(G,a,b,d);
 const fall=slope*d;
 // Replace the old untextured strip, keeping the exact road edge.
 if(open){
  face(0,0,-.018,.76,-.045,0x807e76);
 }else if(foot&&!rail){
  face(0,0,0,.14,-.03,0x75726a);
  face(0,.14,-.03,.166,.113,0xafada2);
  face(0,.166,.113,.22,.149,0xccc9bc);
  face(0,.22,.149,.312,.149,0xb1ada6);
  face(0,.312,.148,1.45,.172,0x9b9789);
  face(0,1.45,.172,1.45,-1.26,0x777368);
  return
 }else if(fall>=2||urban){
  // Scupper in the high side of the old shoulder. A lip shadows the
  // recessed channel. Model lengths are representative, not surveyed.
  face(0,0,.001,.10,-.021,0x807b71);
  face(0,.10,-.021,.137,-.065,0x696760);
  face(0,.137,-.065,.322,-.078,0x4e514c);
  face(0,.322,-.078,.394,.024,0x858179);
  face(0,.394,.024,.76,.019,0x999588);
  series(a,b,urban?17.8:12.4,.704,(p,q)=>{
   const flange=trim(G,p,q,d);
   flange(1,.096,-.007,.385,-.009,0x313a39);
   for(let j=0;j<8;j++){
    const x=.102+j*.035;
    flange(1,x,.002,x+.013,.002,0x757f80)
   }
  })
 }else{
  face(0,0,.001,.083,-.012,0x736f67);
  face(0,.083,-.012,.44,-.036,fall<-2?0x87877c:0x827d70);
  face(0,.44,-.036,.76,-.045,fall<-2?0x786f62:0x787865)
 }
 face(0,.76,(!open&&(fall>=2||urban))?.019:-.045,1.35,-1.48,0x6e695c);
 if(rail)steel(G,a,b,d)
}
// Binary search handles source spans shorter than one resampled chord.
function findSpan(info,i){
 let lo=0,hi=info.spans.length;
 while(lo<hi){const j=(lo+hi)>>1;if(info.spans[j][1]<=i)lo=j+1;else hi=j}
 return info.spans[lo]
}
export function loopBore(r,i){
 const info=ring[r.id];if(!info)return null;
 const a=findSpan(info,i);if(!a||a[3]<2)return null;
 return {start:a[0],end:a[1],kind:a[3]===3?'gallery':'bore'}
}
function countLanes(tag,half){
 // Two-way gameplay on one representative OSM carriageway: do not
 // duplicate all its lanes on the opposite side of a narrow game road.
 const n=tag[1],one=tag[2];
 const room=max(1,min(3,floor((half-.25)/2.77)));
 if(!n||one)return min(room,half>=6.3?2:1);
 if(n%2!==0)return min(room,half>=6.3?2:1);
 return min(room,max(1,n/2))
}
export function loopSector(parent,sec,kit){
 const {road:r,first,last}=sec,info=ring[r.id];
 const node=new T.Group(),G=sectionMesh(node,kit.materials);
 const vertices=[],idx=[],road=[],lane=[],wear=[];
 const total=r.dist.at(-1),events=info.nodes;
 node.name='環島 · '+r.ref+' · '+r.id;
 const stop=(m,t)=>min(1,max(0,(min(m,total-m)-7)/4))*min(1,max(0,(abs(m-t)-4.4)/3.2));
 let a=atRoad(r,first),event=0;
 for(let i=first;i<last;i++){
  const b=atRoad(r,i+1),s=findSpan(info,i),tag=ways[s[2]];
  const gallery=s[3]===3,tube=s[3]===2,bridge=s[3]===1;
  fixtures(G,r.id,i,a,b,bridge,tube||gallery);
  const ms=r.dist[s[0]],me=r.dist[s[1]],mid=(a.m+b.m)*.5;
  const grade=parseInt(info.grade[i],11)-5;
  const lanes=countLanes(tag,(a.w+b.w)*.5);
  let crossing=-100,signal=-100;
  while(event<events.length&&events[event][0]<a.m-18)event++;
  for(let j=event;j<events.length&&events[j][0]<b.m+18;j++){
   const [m,f]=events[j];
   if((f&2)&&abs(m-mid)<abs(crossing-mid))crossing=m;
   if((f&1)&&abs(m-mid)<abs(signal-mid))signal=m
  }
  const urban=s[4]||abs(signal-mid)<18||r.id.startsWith('is-taipei_');
  const k=vertices.length/3;
  for(const p of [a,b]){
   const bore=gallery?.56:tube?min(1,.22+min(p.m-ms,me-p.m)/6):0;
   const edge=min(p.m-ms,me-p.m);
   const width=(p.w-.33)/lanes;
   const pitch=max(2.32,width);
   const marker=stop(p.m,signal)*min(1,max(0,(abs(p.m-crossing)-2.6)/3.2));
   for(const d of [-1,0,1]){
    vertices.push(...p.pt(d*p.w,0));
    road.push(d*p.w,p.m,p.w,bore);
    lane.push(pitch,lanes>1?1:0,marker,crossing);
    wear.push(bridge?edge:100,tube&&tag[6]!==-1?1:0,urban?1:0,min(1,abs(grade)/5))
   }
  }
  for(let j=k;j<k+2;j++)idx.push(j,j+1,j+3,j+3,j+1,j+4);
  if(tube||gallery){
   const span={kind:gallery?'gallery':'bore',ms,me,start:s[0],end:s[1]};
   tunnelPiece(G,a,b,span,i===s[0]&&r.flags[i-1]!=='2',i===s[1]-1&&r.flags[i+1]!=='2',true,s[5]);
   // The open face of a mapped shelter follows the lower adjacent terrain.
   if(gallery)steel(G,a,b,s[5])
  }else if(bridge){
   G.box(0,a,b,-a.w-.72,-.682,a.w+.72,-.061,0x8a877e,-b.w-.72,b.w+.72,false);
   for(const d of [-1,1]){
    member(G,a,b,d,0,-.999,-1.117,-.5,-.68,0x79776e);
    viaduct(G,a,b,d,s[4]&(d===1?2:1))
   }
  }else{
   const open=a.m<9||total-a.m<9;
   for(const d of [-1,1])shoulder(G,a,b,d,grade,s[4]&(d===1?2:1),!open&&a.y>290&&a.w<6,urban,open)
  }
  a=b
 }
 const geo=new T.BufferGeometry();
 for(const [key,v,n]of [['position',vertices,3],['stripUV',road,4],['laneInfo',lane,4],['wearInfo',wear,4]])geo.setAttribute(key,new T.Float32BufferAttribute(v,n));
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
 const deck=new T.Mesh(geo,kit.deck);deck.name='環島 · 鋪面磨層';deck.receiveShadow=true;
 node.add(deck);G.finish();
 if(first===0 && r.id==='is-taipei_1_203')trimChengdeShoulder(node,r);
 parent.add(node);return node
}

