// The branch surface and its graded sub-base share the same triangulation.
// The separate driving-height TIN and the main road mesh are never modified.
// East, elevation, south in metres. © OpenStreetMap contributors, ODbL 1.0.
import {coatRoad} from '../miyagi/game/roadOptics.js';
import * as T from '../vendor/three.module.min.js';
import junctions from './intersections.js';
import jingArms from './jingArms.js';
import zhonghuArms from './zhonghuArms.js';
import yangjinArms from './yangjinArms.js';
const localArms=[...jingArms,...zhonghuArms,...yangjinArms];
import auxiliary from './urbanWays.js';

const {min,max,hypot,sqrt,abs,floor,ceil}=Math;
const clamp=x=>max(0,min(1,x));
function smooth(a,b,x){
 const u=clamp((x-a)/(b-a));return u*u*(3-2*u);
}
const key=(x,z)=>floor(x/12)*16384+floor(z/12);
function indexSegment(map,e,pad){
 const X=e.x+e.dx,Z=e.z+e.dz;
 for(let i=floor((min(e.x,X)-pad)/12);i<=floor((max(e.x,X)+pad)/12);i++)
 for(let j=floor((min(e.z,Z)-pad)/12);j<=floor((max(e.z,Z)+pad)/12);j++){
  const k=i*16384+j;
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(e);
 }
}
function segment(a,b){
 const dx=b.x-a.x,dz=b.z-a.z,len=hypot(dx,dz);
 return {x:a.x,z:a.z,dx,dz,y:a.y,dy:b.y-a.y,len,inv:1/(len*len||1)};
}

// Distance and level measured at the actual left or right mitred edge. Using
// centreline distance alone would cut through the pavement at sharp turns.
function carriageway(g){
 const bins=new Map(),route=g.route,other=[],S=g.stations;
 let u=0,v=0,prior=[null,null],s=g.stationBase||0;
 for(let i=0;i<route.length;i++){
  const [x,y,z]=route[i],a=route[i-1]||route[i],b=route[i+1]||route[i];
  s=S?S[i]:s+hypot(x-a[0],y-a[1],z-a[2]);
  const dx=b[0]-a[0],dz=b[2]-a[2],inv=1/hypot(dx,dz);
  u=-dz*inv;v=dx*inv;
  const hw=g.widths[i]/2;
  for(let j=0;j<2;j++){
   const k=j*2-1,r=(g.margin?g.margin(s,k,hw):hw)*k;
   const p={x:x+u*r,y,z:z+v*r,s};
   if(i){
    const e=segment(prior[j],p);
    e.side=k;e.s=prior[j].s;e.ds=s-e.s;
    e.opposite=k<0&&s>2010&&s<2210;
    indexSegment(bins,e,e.opposite?26:9);
   }
   prior[j]=p;
  }
  // The opposite carriageway on Zhishan Rd has a planted median 2.4m
  // wide. Its mapped centre is offset 15–18m on the left. Cover the
  // shoulder up to the kerb without laying asphalt underneath the median.
  if(s>=916&&s<1984)other.push([x-u*(hw+8.3),z-v*(hw+8.3),y]);
 }
 function margin(x,z){
  const edges=bins.get(key(x,z));
  if(!edges)return null;
  let best=Infinity,owner=null,along=0,side=0;
  for(const e of edges){
   const u=x-e.x,v=z-e.z,t=clamp((u*e.dx+v*e.dz)*e.inv);
   const d=(u-t*e.dx)**2+(v-t*e.dz)**2;
   if(d<best){best=d;owner=e;along=t;side=(v*e.dx-u*e.dz)*e.side}
  }
  if(best>81&&(!owner.opposite||side<0))return null;
  return {d:sqrt(best)*(side<0?-1:1),y:owner.y+owner.dy*along,s:owner.s+owner.ds*along,side:owner.side};
 }
 return {margin,other};
}

function armNetwork(g,{margin,other}){
 const bins=new Map(),stairs=[];
 function add(arm,site,parallel=false){
  const {type,w,oneway=0,surface,way}=arm;
  let points=arm.points;
  // A smoothed turn can move the junction centre away from the source
  // node. Keep the original bearing and bridge just the displaced mouth.
  const jing=site&&site.m>=8790&&site.m<18500;
  const north=site&&site.m>18492;
  if((jing||north)&&hypot(site.x-site.anchor[0],site.z-site.anchor[1])>1.22){
   points=[site.anchor,...points];
  }
  const brick=way===135930141||way===135930155||way===1302723381;
  const walk=brick||type==='path'||type==='steps'||type==='footway'||type==='pedestrian';
  const trail=!brick&&(type==='path'||type==='track'||surface==='ground'||surface==='unpaved');
  const flag=site&&g.junctions?.get(site.id);
  // March 2025 field notes: the right driveway at the 101 Lane fork and
  // the stop-side apron are poured concrete. The forest entrance is gravel.
  const concrete=/^concrete/.test(surface)||way===262967775||way===135930146;
  const gravel=flag?.id==='106'||way===498270020||way===583499937;
  const flagstone=site&&(site.id===1544319605||site.id===3112902733);
  const steps=type==='steps'||site?.id===2091208119;
  const kind=flagstone?3:brick?5:gravel?6:trail?2:walk?3:concrete?1:0;
  // Adjoining vehicle queues share the paved apron at Lengshuikeng.
  const lot=way===1301766507;
  const radius=lot?2.91:site?.id===689650112?w*.5+.32:w*.5;
  const flare=site&&!walk?(lot?2.44:w>=6?2.6:w>=3.6?1.45:.6):0;
  const marked=!trail&&!walk&&w>=5.75&&arm.lane_markings!=='no';
  const zebra=!walk&&!trail&&!!(flag?.sideZebra||flag?.signal&&(w>=5.75||flag.id==='186'));
  const parking=jing&&(arm.service==='parking_aisle'||site.id===689650112)&&oneway;
  const line=lot?-5:parking?(oneway>0?-3:-4):marked?(oneway?2:1):0;
  const stop=zebra||flag?.id==='158'||((flag?.signal||flag?.grid)&&!trail&&!walk&&w>=4);
  const approach=stop?(oneway>0?0:oneway<0?2:1):0;
  const grate=(jing&&(['092','097','109','121','122','124','126','129','132','135'].includes(flag?.id))&&!walk)||
   (north&&[3112902733,305937824,2008914170].includes(site.id));
  const street={radius,flare,kind,line,approach,zebra,parallel,site,grate,
   stripe:walk||trail?0:flag?.red?-1:flag?.white?1:0};
  const fill=[];
  let s=0;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   const dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz);
   if(len<.01)continue;
   const count=ceil(len/3.2);
   for(let j=fill.length?1:0;j<=count;j++){
    const t=j/count,x=a[0]+t*dx,z=a[1]+t*dz;
    const y=parallel?a[2]+t*(b[2]-a[2]):g.height(x,z);
    fill.push({x,z,y,s:s+t*len});
   }
   s+=len;
  }
  if(!fill.length)return;
  // Soften DTM spikes on short ramps. Both passes leave the first point
  // fixed; we blend to the crossfall of the main carriageway below.
  if(site)fill[0].y=g.route[site.i][1];
  let depth=0;
  if(site){
   let d0=margin(fill[0].x,fill[0].z)?.d??0;
   for(let i=1;i<fill.length;i++){
    const p=fill[i],d1=margin(p.x,p.z)?.d??10;
    if(d1>0){depth=fill[i-1].s+clamp(-d0/(d1-d0||1))*(p.s-fill[i-1].s);break}
    d0=d1;
   }
  }
  street.depth=depth;
  // Set the crossing back far enough that both kerbs, not just the
  // centreline, have cleared the turn. Important at diagonal Y junctions.
  let setback=0;
  if(zebra){
   for(let i=1;i<fill.length;i++){
    const a=fill[i-1],b=fill[i],len=b.s-a.s;
    if(b.s<depth||a.s>depth+7)continue;
    const du=(b.z-a.z)*(radius-.25)/len,dv=(a.x-b.x)*(radius-.25)/len;
    for(let k=max(a.s,depth);k<=min(depth+7,b.s);k+=.25){
     const x=a.x+(b.x-a.x)*(k-a.s)/len,z=a.z+(b.z-a.z)*(k-a.s)/len;
     if((margin(x+du,z+dv)?.d??10)<-.08||(margin(x-du,z-dv)?.d??10)<-.08)setback=k-depth;
    }
   }
  }
  street.setback=setback;
  const grade=type==='steps'?.54:walk?.39:trail?.29:.224;
  if(!parallel)for(let pass=0;pass<2;pass++){
   const heights=fill.map(p=>p.y);
   for(let i=1;i<fill.length;i++){
    const a=fill[i-1],p=fill[i],lim=(p.s-a.s)*grade;
    const avg=.25*heights[i-1]+.5*heights[i]+.25*(heights[i+1]??heights[i]);
    p.y=max(a.y-lim,min(a.y+lim,avg));
   }
  }
  for(let i=1;i<fill.length;i++){
   const a=fill[i-1],b=fill[i],e=segment(a,b);
   e.street=street;e.s=a.s;
   indexSegment(bins,e,radius+9.4);
  }
  if(steps)stairs.push({street,fill,wood:site?.id===2091208119,way});
 }
 for(const site of junctions){
  // The last uphill extension has its own measured shoulder, bollard row,
  // raised walkway and zebra in jinshan/landmarks.js.
  for(const arm of site.arms){
   // The Xiaoyoukeng leg has its own driveable deck. Keep its surveyed
   // approach in branch-space for kerbs, collisions and furniture clearance.
   // linkEast installs g.network after this mesh is built.
   if(arm.crossing||arm.way===300330398||arm.way===264073859||(site.id===771821281&&arm.name==='中正路'))continue;
   add(arm,site);
  }
 }
 // Side streets and walks beyond the original branch stubs start at their
 // own surveyed levels. Do not project them back to the main road.
 for(const site of localArms)for(const arm of site.arms)add(arm,null);
 if(other.length>1)add({type:'primary',points:other,w:11.7,oneway:-1},null,true);
 // Keep the existing urban back streets and linking segments. The new
 // first-hand junction geometry takes priority on coincident segments.
 for(const [w,points] of auxiliary){
  const p=points[0],q=points[1];
  if(w>=8&&p[0]<-3350&&p[0]>-4398&&p[1]>6700&&p[1]<7000&&
    abs(q[0]-p[0])>.78*abs(q[1]-p[1]))continue;
  const r=margin((p[0]+q[0])*.5,(p[1]+q[1])*.5);
  const west=w>=8&&r?.side===-1&&r.s>2028&&r.s<2207;
  add({type:'street',points,w,oneway:west?-1:0},null);
 }
 return {bins,stairs};
}

function footprint(x,z,net,margin){
 const candidates=net.get(key(x,z));
 if(!candidates)return null;
 const rim=margin(x,z);
 const apron=rim?max(0,rim.d):20;
 let edge=-Infinity,best=-Infinity,line=null,hint=0,weight=0,level=0,narrow=false;
 for(const e of candidates){
  const u=x-e.x,v=z-e.z,t=clamp((u*e.dx+v*e.dz)*e.inv);
  const d=sqrt((u-t*e.dx)**2+(v-t*e.dz)**2);
  const road=e.street;
  let delta=road.radius-d;
  if(road.radius<1.48&&delta> -1.66)narrow=min(narrow||.82,road.radius*1.09);
  if(road.flare&&apron<5.5){
   // Quadratic return around the corners of the junction. No repeated
   // widening where a nearly parallel lane passes the route further on.
   const f=1-min(1,apron/(road.flare*2.1));
   delta+=road.flare*f*f*(1-smooth(9,16,e.s+t*e.len-road.depth));
  }
  // A Y junction has two centreline profiles. Blend the elevations over
  // their shared apron, so a downhill arm does not make a vertical seam.
  const f=max(0,delta+2.75)/(road.radius+2.75);
  const k=f*f*e.len*min(5,road.radius);
  weight+=k;level+=k*(e.y+t*e.dy);
  edge=max(edge,delta);
  const score=delta+(road.site?1.56:0);
  if(score>best){best=score;line=e;hint=t}
 }
 if(edge< -8.6||!line)return null;
 const road=line.street,main=rim?.d??20;
 const lane=((z-line.z)*line.dx-(x-line.x)*line.dz)/line.len;
 const along=line.s+hint*line.len-road.depth-road.setback;
 const y=(weight>0?level/weight:line.y+hint*line.dy)-.014*min(road.radius,abs(lane));
 // The west carriageway of Fuxing Bridge is on the same structure.
 // Sample its deck grade, not the river bed under the outer lanes.
 const deck=rim?.side<0?smooth(2019,2053,rim.s)*(1-smooth(2166,2203,rim.s)):0;
 const grade=rim?rim.y+smooth(.45,4.8,main)*(1-deck)*(y-rim.y):y;
 return {edge,main,lane,along,grade,road,narrow};
}

function material(U){
 const coated=!!globalThis.document?.documentElement?.hasAttribute('data-rtx-route');
 const options={roughness:.88,side:T.DoubleSide};
 const mat=coated?new T.MeshPhysicalMaterial({...options,clearcoat:1}):new T.MeshStandardMaterial(options);
 if(coated)mat.defines.TW_SIDE_COAT=1;
 mat.onBeforeCompile=s=>{
  if(coated)Object.assign(s.uniforms,U);
  Object.assign(s.uniforms,{branchGrit:U.grit,branchTar:U.tar||U.grit,branchWet:U.wet,branchSnow:U.snow||{value:0}});
  s.vertexShader=`
   attribute vec4 street;
   attribute vec4 roadLayout;
   varying vec4 roadUV,roadInfo;
   varying vec2 gravel;
   #ifdef TW_SIDE_COAT
    varying vec3 W;
   #endif
  `+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef TW_SIDE_COAT
    W=(modelMatrix*vec4(position,1.)).xyz;
   #endif
   gravel=position.xz;roadUV=street;roadInfo=roadLayout;
  `);
  s.fragmentShader=`
   uniform sampler2D branchGrit,branchTar;
   uniform float branchWet,branchSnow;
   #ifdef TW_SIDE_COAT
    uniform sampler2D mirrorMap;
    uniform mat4 mirrorVP;
    uniform float mirrorOn,rain,clockT;
   #endif
   varying vec4 roadUV,roadInfo;
   varying vec2 gravel;
   #ifdef TW_SIDE_COAT
    varying vec3 W;
   #endif
   float stripWidth(float x,float halfWidth,float footprint){
    float p=max(.002,footprint*.59);
    return (1.-smoothstep(max(0.,halfWidth-p),halfWidth+p,abs(x)))*min(1.,halfWidth/p);
   }
  `+s.fragmentShader.replace('#include <color_fragment>',`
   float edge=roadUV.x,apron=roadUV.y,lateral=roadUV.z,s=roadUV.w;
   vec4 pixel=fwidth(roadUV);
   float radius=roadInfo.x,kind=roadInfo.y,line=roadInfo.z;
   float control=max(0.,roadInfo.w);
   bool grated=fract(control)>.35;
   control=floor(control);
   bool zebra=control>2.5;
   if(zebra)control-=3.;
   vec3 t=texture2D(branchGrit,gravel*.39).rgb;
   vec3 age=texture2D(branchGrit,gravel*.098).rgb;
   vec3 fine=texture2D(branchTar,gravel*.237).rgb;
   vec3 coarse=texture2D(branchTar,gravel*.115).rgb;
   #ifdef TW_SIDE_COAT
    vec3 sideDx=-dFdx(vViewPosition),sideDy=-dFdy(vViewPosition);
    float sideRut=abs(abs(abs(lateral)-radius*.48)-.77);
    float sideHeight=.0041*(fine.r-.11)+.0014*(coarse.g-.11)+.00052*(t.b-.5)
                    -.0037*(1.-smoothstep(.09,.52,sideRut));
    vec2 sideDh=vec2(dFdx(sideHeight),dFdy(sideHeight));
    // Only kind zero is asphalt. Fade out through mixed junction triangles.
    float sidePaved=1.-smoothstep(.21,.5,kind);
    float sideRed=0.;
   #endif
   if(edge<-.023||apron<-.23)discard;
   float wear=.69+.31*smoothstep(.08,.79,t.r+.24*age.b);
   float tyre=1.-smoothstep(.14,.53,abs(abs(abs(lateral)-radius*.48)-.77));
   float tar=clamp(((fine.r+coarse.g)*.5+.017)*(.24+.58*coarse.r),.016,.16);
   tar=mix(tar*1.28,.065,.21)*(.85+.21*age.r+.29*t.g)*(1.-.12*tyre);
   vec3 base=vec3(1.,.99,.986)*tar;
   float white=0.,yellow=0.;
   if(kind>6.5){
    // Slatted timber on the hillside stair above the stream.
    float strand=.63+.33*t.g+.25*fine.b+.19*age.r;
    float edgeSeal=stripWidth(mod(s+.176,.352)-.176,.016,pixel.w);
    base=vec3(.164,.103,.058)*strand*(1.-.57*edgeSeal);
   }else if(kind>5.5){
    float stone=clamp(fine.r*1.28+coarse.g*.68+.098,.075,.46);
    base=vec3(1.,.928,.789)*stone*(.63+.49*t.g+.31*age.g);
   }else if(kind>4.5){
    vec2 unit=roadUV.zw/vec2(.192,.099);
    unit.x+=.5*mod(floor(unit.y),2.);
    vec2 joint=abs(fract(unit+.5)-.5);
    float mortar=(1.-smoothstep(.023,.064,min(joint.x,joint.y)))*(1.-smoothstep(.15,.36,max(pixel.z,pixel.w)));
    base=mix(vec3(.321,.103,.067),vec3(.147,.113,.091),mortar);
    base*=(.57+.29*age.b+.42*t.r+.25*coarse.r);
   }else if(kind>1.5&&kind<2.5){
    base=mix(vec3(.061,.043,.026),vec3(.3,.21,.14),.65*age.r+.31*t.r);
    base*=.56+.77*t.g+.25*age.b;
   }else if(kind>.5){
    vec2 slab=(roadUV.zw/(kind>2.5?vec2(.37,.31):vec2(2.7,3.5)));
    slab.x+=.5*mod(floor(slab.y),2.);
    vec2 joint=abs(fract(slab-.5)-.5);
    vec3 concrete=kind>2.5?vec3(.217,.187,.156):vec3(.276,.265,.234);
    base=concrete*(.49+.81*t.g+.29*age.b);
    float grout=1.-smoothstep(.009,.036,min(joint.x,joint.y));
    base*=1.-grout*.53*(1.-smoothstep(.08,.21,max(pixel.z,pixel.w)));
   }else{
    float open=smoothstep(.18,1.54,apron);
    float gutter=(1.-smoothstep(.245,.29,edge))*open;
    float recess=stripWidth(edge-.23,.014,pixel.x);
    float slot=stripWidth(mod(s+.045,.09)-.045,.025,pixel.w);
    float frame=stripWidth(mod(s+6.25,12.5)-6.25,.384,pixel.w);
    vec3 concrete=vec3(.215,.206,.196)*(.53+.52*t.r+.38*age.g);
    concrete*=1.-recess*.49;
    concrete=mix(concrete,vec3(.079-.067*slot),frame*stripWidth(edge-.112,.094,pixel.x));
    base=mix(base,concrete,gutter);
     #ifdef TW_SIDE_COAT
      sidePaved*=1.-gutter;
     #endif
    float halt=zebra?3.62:1.31;
    float paint=smoothstep(halt,halt+.23,s)*smoothstep(.6,1.02,apron);
    if(line>.5){
     float border=stripWidth(edge-.417,.062,pixel.x);
     float centre=stripWidth(abs(lateral)-.123,.055,pixel.z);
     if(line<1.5)yellow=centre*paint;
     else{
      float centreDash=stripWidth(mod(s,6.)-3.,1.26,pixel.w);
      float divider=radius>4.82?abs(lateral)-radius*.32:lateral;
      white=stripWidth(divider,.073,pixel.z)*centreDash*paint;
      if(roadInfo.w<-.25){
       yellow=border*paint*step(0.,lateral);
       border*=step(lateral,0.);
      }
     }
     white=max(white,border*paint);
    }
    else if(abs(line)>.12&&abs(line)<.37){
     float rim=stripWidth(edge-.16,.068,pixel.x)*smoothstep(.34,1.15,apron);
     #ifdef TW_SIDE_COAT
       if(line<0.)sideRed=rim;
      #endif
      if(line<0.)base=mix(base,vec3(.61,.036,.018),rim*wear);else white=max(white,rim);
    }
    float extent=smoothstep(.22,.37,edge)*smoothstep(.24,.58,apron);
    if(zebra){
     float bars=stripWidth(mod(lateral+.404,.808)-.404,.218,pixel.z);
     white=max(white,bars*stripWidth(s-1.72,1.15,pixel.w)*extent);
    }
    if(control>.5&&(control>1.5||lateral<-.11)){
     white=max(white,stripWidth(s-halt,.17,pixel.w)*extent);
    }
    if(line< -2.5){
     // Incoming and outgoing parking aisles have opposite arrows.
     bool pairOfArrows=line< -4.5;
     float across=pairOfArrows?abs(lateral)-1.33:lateral;
     float axis=(s-5.54)*(pairOfArrows?sign(lateral):(line> -3.5?1.:-1.));
     float stem=stripWidth(across,.113,pixel.z)*stripWidth(axis+.278,.774,pixel.w);
     float head=stripWidth(abs(across)-(.995-axis)*.581,.097,pixel.z+.58*pixel.w)*stripWidth(axis-.577,.461,pixel.w);
     white=max(white,max(head,stem)*extent);
     if(pairOfArrows)yellow=max(yellow,stripWidth(lateral,.055,pixel.z)*smoothstep(.68,1.24,s)*(1.-smoothstep(10.,10.2,s)));
    }
    float lid=length(vec2(lateral-.81,mod(s+12.2,37.)-18.5));
    if(radius>1.63&&lid<.46){
     float grid=step(0.,sin(lateral*81.)*sin(s*85.));
     float metal=.05+.027*grid-.048*stripWidth(lid-.281,.016,pixel.z+pixel.w);
      float lidMask=stripWidth(lid,.31,pixel.z+pixel.w);
      base=mix(base,vec3(metal),lidMask);
      #ifdef TW_SIDE_COAT
       sidePaved*=1.-lidMask;
      #endif
    }
   }
   if(grated){
    float drain=stripWidth(s-.468,.171,pixel.w)*smoothstep(.04,.19,edge);
    float holes=stripWidth(mod(lateral+.041,.082)-.041,.023,pixel.z)*stripWidth(s-.468,.129,pixel.w);
    base=mix(base,vec3(.109,.116,.116)*(.83+.36*t.r-.857*holes),drain);
    white*=1.-drain;
     #ifdef TW_SIDE_COAT
      sidePaved*=1.-drain;
     #endif
   }
   // Road-edge runoff, old saw cuts and the exposed fragments of filler
   // at a narrow drive landing. Retain the undisturbed trail materials.
   float damp=0.;
   if(kind<1.5){
    float fringe=(1.-smoothstep(.09,1.06,edge+.27*(age.g-.5)))*smoothstep(.1,1.4,apron);
    float cut=s-.79*lateral+.13*(t.b-.5)+.51*(age.r-.5);
    float seam=stripWidth(mod(cut+7.51,15.02)-7.51,.018,pixel.w+.79*pixel.z);
    float wearMask=1.-smoothstep(.12,.46,pixel.w+pixel.z);
    damp=clamp(.14*tyre+.52*fringe+.34*seam+.32*smoothstep(.49,.76,age.b),0.,1.);
    base*=1.-.19*damp-.56*seam*wearMask;
    base=mix(base,vec3(.072,.067,.049)*(.64+.79*t.r),.27*fringe);
   }
   vec3 paintCol=mix(vec3(.61,.588,.526),vec3(.92,.527,.044),yellow);
   base=mix(base,paintCol,max(white,yellow)*wear);
   float blanket=branchSnow*clamp(.36+.59*(1.-smoothstep(.16,1.18,edge))+.81*(age.g-.34)-tyre*.33,0.,1.);
   diffuseColor.rgb=mix(base*(1.-.54*branchWet),vec3(.74,.78,.84)*wear,blanket);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor-.15*damp,.24,branchWet*(.45+.52*age.g)*(1.-.8*branchSnow));
  `);
   if(coated){
    // Place the slope before the shared optics hook at normal_fragment_maps.
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     float sidePaint=clamp(max(max(white,yellow),sideRed)*wear,0.,1.);
     float sideShine=tyre*smoothstep(.19,.74,.55*t.r+.45*age.g);
     float sidePool=smoothstep(.39,.84,.39*age.b+.27*age.g+.15*t.g+.19*damp+.18*tyre);
     vec3 sideU=cross(sideDy,normal),sideV=cross(normal,sideDx);
     float sideDet=dot(sideDx,sideU);
     vec3 sideGrad=(sideU*sideDh.x+sideV*sideDh.y)*sign(sideDet)/max(1.e-9,abs(sideDet));
     float sideRelief=sidePaved*(1.-.56*sidePaint)*(1.-.85*blanket)*(1.-.79*branchWet*sidePool);
     sideRelief*=1.-smoothstep(.028,.18,max(length(sideDx),length(sideDy)));
     normal=normalize(normal-sideGrad*sideRelief*inversesqrt(1.+31.*dot(sideGrad,sideGrad)));
    `);
    coatRoad(s,{point:'W',grain:'t',lane:'tyre',polish:'sideShine',pool:'sidePool',
      water:'branchWet',frost:'blanket',paint:'sidePaint',cover:'0.',paved:'sidePaved'});
   }
  };
  return mat;
}

function surfaceTiles(scene,U){
 const tiles=new Map();
 function tile(x,z){
  const id=floor(x/133)*4096+floor(z/133);
  let t=tiles.get(id);
  if(!t){
   t={pos:[],street:[],roadLayout:[],tri:[],indices:new Map()};
   tiles.set(id,t);
  }
  return t;
 }
 function push(t,x,y,z,edge,main,lane,s,r,kind,line,control){
  const j=t.pos.length/3;
  t.pos.push(x,y,z);
  t.street.push(edge,main,lane,s);
  t.roadLayout.push(r,kind,line,control);
  return j;
 }
 function point(t,v,plain){
  const index=v.index*2+(plain?1:0);
  let j=t.indices.get(index);
  if(j!==undefined)return j;
  const p=v.profile,road=p.road;
  j=push(t,v.x,v.y+.052,v.z,p.edge,p.main,p.lane,p.along,
    road.radius,road.kind,plain?0:road.line||road.stripe*.25,plain?0:road.parallel?-1:road.approach+(road.zebra?3:0)+(road.grate?.5:0));
  t.indices.set(index,j);
  return j;
 }
 function face(a,b,c){
  const t=tile(a.x,a.z);
  // A branch transition has no unique lane coordinates. Suppress
  // interpolated paint streaks where a triangle spans multiple approaches.
  const A=a.profile,B=b.profile,C=c.profile;
  const plain=A.road!==B.road||A.road!==C.road||
   max(A.along,B.along,C.along)-min(A.along,B.along,C.along)>3.2;
  t.tri.push(point(t,a,plain),point(t,b,plain),point(t,c,plain));
 }
 // Step treads rest on the *finished* landing. At the end of a flight
 // the opposite footpath can change the DTM estimate appreciably.
 function landing(x,z,guess){
  const t=tile(x,z),pos=t.pos;
  for(let i=0;i<t.tri.length;i+=3){
   const a=t.tri[i],b=t.tri[i+1],c=t.tri[i+2];
   if(t.roadLayout[4*a+1]>3)continue;
   const ox=x-pos[3*a],oz=z-pos[3*a+2];
   if(abs(ox)>3||abs(oz)>3)continue;
   const dx=pos[3*b]-pos[3*a],dz=pos[3*b+2]-pos[3*a+2];
   const ex=pos[3*c]-pos[3*a],ez=pos[3*c+2]-pos[3*a+2];
   const det=dx*ez-dz*ex;
   if(abs(det)<1e-9)continue;
   const r=(ox*ez-oz*ex)/det,u=(dx*oz-dz*ox)/det;
   if(min(r,u,1-r-u)<-1e-6)continue;
   return (1-r-u)*pos[3*a+1]+r*pos[3*b+1]+u*pos[3*c+1];
  }
  return guess;
 }
 function staircase({fill,street,wood,way},margin){
  const w=street.radius*.94;
  let last=null;
  for(let i=1;i<fill.length;i++){
   const p=fill[i-1],q=fill[i],d=q.s-p.s;
   const steps=max(1,ceil(d/.36),ceil(abs(q.y-p.y)/.167));
   const u=(q.z-p.z)/d*w,v=(p.x-q.x)/d*w;
   for(let k=i===1?0:1;k<=steps;k++){
    const a=k/steps,x=p.x+(q.x-p.x)*a,z=p.z+(q.z-p.z)*a;
    const ramp=p.y+(q.y-p.y)*a,main=margin(x,z);
    if(main&&main.d<.31)continue;
    const center=landing(x,z,ramp+.022);
    const l=landing(x-u,z-v,center),r=landing(x+u,z+v,center);
    const bottom=min(center,l,r)-.023;
    // Two stair flights by Wenquan Ln 21 cut obliquely across two
    // grades. Seat both cheeks below the fill, clear the high outside
    // corner with each tread and keep a level walking surface.
    const y=way===1536743613||way===700516967?max(center,l,r,landing(x-u*.5,z-v*.5,l),
                              landing(x+u*.5,z+v*.5,r)):center;
    const S=p.s+a*d;
    if(last){
     const t=tile(x,z),base=t.pos.length/3;
     const row=(X,Y,Z,U,V,b)=>{
      for(const side of [-1,1])push(t,X+U*side,Y,Z+V*side,.34,5,w*side,b,w,wood?7:4,0,0);
     };
     const h=max(last.y,y)+.042,low=last.h??last.bottom;
     row(last.x,low,last.z,last.u,last.v,last.s);
     row(last.x,h,last.z,last.u,last.v,last.s);
     row(x,h,z,u,v,S);
     row(last.x,last.bottom,last.z,last.u,last.v,last.s);
     row(x,bottom,z,u,v,S);
     if(abs(low-h)>.001)t.tri.push(base,base+2,base+1,base+1,base+2,base+3);
     t.tri.push(base+2,base+4,base+3,base+3,base+4,base+5);
     for(const b of [base,base+1])t.tri.push(b+2,b+4,b+6,b+4,b+8,b+6);
     last={x,y,z,s:S,u,v,h,bottom};
    }else last={x,y,z,s:S,u,v,bottom};
   }
  }
 }
 function finish(){
  const meshes=[],mat=material(U);
  for(const t of tiles.values()){
   if(!t.tri.length)continue;
   const geo=new T.BufferGeometry();
   geo.setIndex(t.tri);
   geo.setAttribute('position',new T.Float32BufferAttribute(t.pos,3));
   geo.setAttribute('street',new T.Float32BufferAttribute(t.street,4));
   geo.setAttribute('roadLayout',new T.Float32BufferAttribute(t.roadLayout,4));
   geo.computeVertexNormals();geo.computeBoundingSphere();
   const m=new T.Mesh(geo,mat);m.name='街區支路';m.receiveShadow=true;scene.add(m);meshes.push(m);
  }
  // Geometry owns typed copies of the temporary triangulation buffers.
  tiles.clear();
  return camera=>{
   for(const m of meshes){
    const b=m.geometry.boundingSphere;
    m.visible=camera.position.distanceToSquared(b.center)<(b.radius+380)**2;
   }
  };
 }
 return {face,staircase,finish};
}

// Refine only terrain faces near a junction. Neighbours split a shared edge
// by the same criterion, so a cut into a hillside has no cracks at its rim.
// Driving and tree placement still read the source heights via g.height.
function insertPavement(g,net,margin,out){
 const geo=g.terrain,src=geo.getAttribute('position').array,idx=geo.index.array;
 // Outside the old 90 m branch stubs the DTM can have 40 m triangles.
 // All three corners may be on bare terrain while the road crosses the
 // interior. Test the triangle's bounds against the surveyed runs as well.
 const coarse=new Set();
 let loX=Infinity,loZ=Infinity,hiX=-Infinity,hiZ=-Infinity;
 for(const {arms} of localArms)for(const {points} of arms){
  for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[X,Z]=points[j];
   loX=min(loX,x-6,X-6);hiX=max(hiX,x+6,X+6);
   loZ=min(loZ,z-6,Z-6);hiZ=max(hiZ,z+6,Z+6);
   for(let u=floor((min(x,X)-5)/12);u<=floor((max(x,X)+5)/12);u++)
   for(let v=floor((min(z,Z)-5)/12);v<=floor((max(z,Z)+5)/12);v++)
    coarse.add(u*16384+v);
  }
 }
 function through(x,z,X,Z,q,r){
  const a=min(x,X,q),b=max(x,X,q),c=min(z,Z,r),d=max(z,Z,r);
  if(b<loX||a>hiX||d<loZ||c>hiZ)return false;
  for(let u=floor(a/12);u<=floor(b/12);u++)
  for(let v=floor(c/12);v<=floor(d/12);v++)if(coarse.has(u*16384+v))return true;
  return false;
 }
 const corners=new Array(src.length/3),mids=new Map(),hanging=[];
 let faces=new Uint32Array(idx.length+1100000),used=0;
 function emit(a,b,c){
  if(used+3>faces.length){const grown=new Uint32Array(faces.length+450000);grown.set(faces);faces=grown}
  faces[used++]=a;faces[used++]=b;faces[used++]=c;
 }
 function vertex(i,x,z,h){
  const p=footprint(x,z,net,margin);
  const edge=p?p.edge:-50,main=p?p.main:-50;
  const influence=smooth(-2.08,-.02,edge)*smooth(-.65,-.01,main);
  const level=p?p.grade-.03+.017*smooth(.06,1.14,main):h;
  const y=h+influence*(level-h);
  let size=3.7;
  if(p?.narrow)size=max(.31,p.narrow);
  else if(edge>-.25)size=main<2.7?1.26:main<7||p.road.radius<1.87?2.24:3.1;
  return corners[i]={index:i,x,h,y,z,edge,main,size,profile:p};
 }
 function at(i){return corners[i]||vertex(i,src[i*3],src[i*3+2],src[i*3+1])}
 const pair=(a,b)=>min(a.index,b.index)*4194304+max(a.index,b.index);
 function mid(a,b){
  const id=pair(a,b);
  let p=mids.get(id);
  if(p)return p;
  p=vertex(corners.length,(a.x+b.x)/2,(a.z+b.z)/2,(a.h+b.h)/2);
  mids.set(id,p);
  return p;
 }
 const longEdge=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
 function refine(a,b,c){
  const ab=longEdge(a,b),bc=longEdge(b,c),ca=longEdge(c,a);
  const limit=min(a.size,b.size,c.size),outside=max(0,-max(a.edge,b.edge,c.edge)-.48);
  if(max(ab,bc,ca)>max(limit*limit,2.7*outside*outside)||
     max(ab,bc,ca)>52&&through(a.x,a.z,b.x,b.z,c.x,c.z)){
   if(ab>=bc&&ab>=ca){
    const m=mid(a,b);refine(a,m,c);refine(m,b,c);
   }else if(bc>=ca){
    const m=mid(b,c);refine(a,b,m);refine(a,m,c);
   }else{
    const m=mid(c,a);refine(a,b,m);refine(m,b,c);
   }
   return;
  }
  hanging.push(a.index,b.index,c.index);
 }
 // An adjacent face may have been refined more aggressively. Split only
 // along existing edge midpoints so both sides have the exact same profile.
 function conform(a,b,c){
  let m=mids.get(pair(a,b));
  if(m){conform(a,m,c);conform(m,b,c);return}
  m=mids.get(pair(b,c));
  if(m){conform(a,b,m);conform(a,m,c);return}
  m=mids.get(pair(c,a));
  if(m){conform(a,b,m);conform(m,b,c);return}
  emit(a.index,b.index,c.index);
  if(max(a.edge,b.edge,c.edge)>=-.026&&max(a.main,b.main,c.main)>=-.23&&
      a.profile&&b.profile&&c.profile)out.face(a,b,c);
 }
 for(let j=0;j<idx.length;j+=3){
  const a=idx[j],b=idx[j+1],c=idx[j+2];
  if(!net.has(key(src[a*3],src[a*3+2]))&&!net.has(key(src[b*3],src[b*3+2]))&&!net.has(key(src[c*3],src[c*3+2]))&&
    !through(src[a*3],src[a*3+2],src[b*3],src[b*3+2],src[c*3],src[c*3+2])){
   emit(a,b,c);continue;
  }
  refine(at(a),at(b),at(c));
 }
 // Relax short ramps along the actual triangle edges. Keep every shared
 // kerb fixed and allow the path and stair profiles to follow steeper land.
 function settle(a,b){
  if(a.edge<-.45||b.edge<-.45||a.main<0||b.main<0)return;
  const width=(a.profile.road.kind>1||b.profile.road.kind>1) ? .46 : .205;
  const diff=a.y-b.y,len2=(a.x-b.x)**2+(a.z-b.z)**2;
  if(diff*diff<=width*width*len2)return;
  const p=smooth(.5,1.35,a.main),q=smooth(.5,1.35,b.main),sum=p+q;
  if(sum===0)return;
  const adjustment=.79*(diff-Math.sign(diff)*sqrt(len2)*width)/sum;
  a.y-=p*adjustment;b.y+=q*adjustment;
 }
 for(let pass=0;pass<4;pass++)for(let i=0;i<hanging.length;i+=3){
  const a=corners[hanging[i]],b=corners[hanging[i+1]],c=corners[hanging[i+2]];
  if(max(a.edge,b.edge,c.edge)<0)continue;
  settle(a,b);settle(b,c);settle(c,a);
 }
 for(let i=0;i<hanging.length;i+=3)conform(corners[hanging[i]],corners[hanging[i+1]],corners[hanging[i+2]]);
 const xyz=new Float32Array(corners.length*3),uv=new Float32Array(corners.length*2);
 xyz.set(src);
 for(let i=0;i<corners.length;i++){
  const v=corners[i];
  if(v){xyz[3*i]=v.x;xyz[3*i+1]=v.y;xyz[3*i+2]=v.z}
  uv[2*i]=.5+xyz[3*i]/g.orthoSize;
  uv[2*i+1]=.5-xyz[3*i+2]/g.orthoSize;
 }
 geo.setAttribute('position',new T.BufferAttribute(xyz,3));
 geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 geo.setIndex(new T.BufferAttribute(faces.slice(0,used),1));
 geo.deleteAttribute('normal');
 geo.computeVertexNormals();
 geo.boundingSphere=geo.boundingBox=null;
}

export function branches(scene,g,U){
 if(!g.terrain)return ()=>{};
 const main=carriageway(g),{bins,stairs}=armNetwork(g,main),out=surfaceTiles(scene,U);
 insertPavement(g,bins,main.margin,out);
 for(const stair of stairs)out.staircase(stair,main.margin);
 return out.finish();
}
