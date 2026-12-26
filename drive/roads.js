import {filmAsphalt,mountainLighting} from './jinshan/cineAsphalt.js';
import {coatRoad} from './miyagi/game/roadOptics.js';
import {mobile} from './mobile.js';
import {zhishanPaving} from './ride/zhishan-paving.js';
import {aggregateMap,yangdePaving} from './ride/yangde-paving.js';
import {junctionMap} from './ride/junctions.js';
import {canopyShadow} from './ride/canopyShadow.js';
import {mineralFinish} from './macao/mineral.js';
import * as T from './vendor/three.module.min.js';
const V=T.Vector3, PI=Math.PI, up=new V(0,1,0);
const at=([x,y,z])=>new V(x,y,z);

// Local road coordinates are lateral offset and graded distance, in metres.
// Keep the paint and masonry in the pavement shader so the same headlight,
// rain, reflection and tyre treatments apply around bends and over crests.
const jinshanSurface=`
#ifdef JINSHAN_ROAD
 varying float vMetres;
 uniform sampler2D junctionLUT;
 float stripe(float offset,float radius,float pixel){
  return (1.-smoothstep(max(0.,radius-pixel),radius+pixel,abs(offset)))*min(1.,radius/pixel);
 }
 ${zhishanPaving}
 ${yangdePaving}
 vec3 paving(vec2 road,vec2 pixel,vec3 grain,vec3 age,float edge){
  bool palace=road.y<55.;
  bool brick=!palace&&road.y<32618.;
  vec2 uv=road-vec2(0.,palace?0.:brick?32490.:32618.);
  vec2 id,size,local;
  if(brick){
   // Arc courses at the market entrance. Wedge-shaped blocks radiate
   // from the corner with staggered radial joints and a granite rim.
   vec2 fan=road-vec2(-.72,32599.);
   float radius=length(fan),course=floor(radius/.137);
   float mid=(course+.5)*.137;
   float along=atan(fan.x,fan.y)*mid+.119*mod(course,2.);
   size=vec2(.238*max(.01,radius)/mid,.137);
   id=vec2(floor(along/.238),course);
   local=vec2(mod(along,.238)*radius/mid,mod(radius,.137));
   pixel=mat2(abs(fan.y),abs(fan.x),abs(fan.x),abs(fan.y))*pixel/max(.01,radius);
  }else{
   // Dressed granite at the palace and smaller grey slabs in the market.
   size=palace?vec2(.8,.42):vec2(.316,.48);
   if(!palace){uv=uv.yx;pixel=pixel.yx;}
   uv.x+=.5*size.x*mod(floor(uv.y/size.y),2.);
   id=floor(uv/size);
   local=uv-id*size;
  }
  vec2 border=min(local,size-local);
  float joint=brick?.003:.005;
  float fade=1.-smoothstep(.017,brick?.065:.125,max(pixel.x,pixel.y));
  float seam=max(stripe(border.x,joint,pixel.x),stripe(border.y,joint,pixel.y));
  float bevel=1.-smoothstep(joint,joint+.011,min(border.x,border.y));
  float stone=fract(52.982*fract(dot(id,vec2(.06711,.00583))));
  vec3 tone=brick?mix(vec3(.125,.092,.075),vec3(.212,.168,.139),stone):
    palace?mix(vec3(.32,.312,.289),vec3(.47,.467,.45),stone):
           mix(vec3(.071,.076,.083),vec3(.145,.154,.156),stone);
  vec3 average=brick?vec3(.16,.127,.112):palace?vec3(.395,.39,.37):vec3(.104,.113,.119);
  tone=mix(average,tone,fade)*(.72+.37*grain.r+.19*age.g);
  tone*=1.-fade*(.56*seam+.18*bevel);
  tone*=.82+.18*smoothstep(.03,.37,edge);
  if(!palace){
   if(!brick){
    pixel=pixel.yx;
    // Alternating lighter inserts, edge channels and weathered service covers.
    float crossSeam=abs(mod(road.y+.165,.632)-.316);
    float ivory=stripe(crossSeam,.135,pixel.y)*stripe(abs(road.x)-1.37,.103,pixel.x);
    tone+=ivory*vec3(.072,.068,.061)*(.43+.8*grain.r);
    float grime=(.67+.44*age.r+.18*grain.r)*mix(.53,1.,smoothstep(.22,1.74,edge));
    tone*=grime;
    vec2 q=vec2(road.x-.83,mod(road.y-32640.+9.5,19.)-9.5);
    float cover=length(q);
    float lid=stripe(cover,.283,max(pixel.x,pixel.y));
    float knurl=stripe(mod(q.y+q.x,.048)-.024,.006,pixel.x+pixel.y);
    float hoop=stripe(cover-.252,.008,max(pixel.x,pixel.y));
    tone=mix(tone,vec3(.052,.043,.034)*(.76+.65*grain.r+.38*knurl+.52*hoop),lid);
   }
   float channel=1.-smoothstep(.27-pixel.x,.27+pixel.x,edge);
   float curbJoint=stripe(mod(road.y+.294,.588)-.294,.009,pixel.y);
   float groove=stripe(edge-.216,.009,pixel.x);
   vec3 drain=vec3(.126,.132,.129)*(.76+.38*grain.g-.56*curbJoint-.39*groove);
   tone=mix(tone,drain,channel);
   tone*=1.-(1.-smoothstep(.04,.97,edge))*(.21+.38*age.b);
   tone+=vec3(.039,.034,.025)*stripe(edge-.32,.038,max(pixel.x,pixel.y))*(.41+.62*grain.r);
  }
  return tone;
 }
#endif
`;
export function makeWorld(scene,g,U){
 const filmRoad=!!(globalThis.cineKm&&g.jinshan&&!g.coast&&!mobile);
 const crossings=g.jinshan?junctionMap(g):null;
 const bounds=g.north||g.jinshan?[]:[[-710,-565,687,-565],[687,-565,687,630],[687,630,-710,630],[-710,630,-710,-565]], barriers=[...bounds];
 const batches={},boxG=new T.BoxGeometry(),cylG=new T.CylinderGeometry(.5,.5,1,8),q=new T.Quaternion(),v=new V(),m=new T.Matrix4();
 const stone=new T.MeshStandardMaterial({roughness:.94});stone.defines.ROCK_WALL=1;
 const diamond=new T.MeshStandardMaterial({roughness:.94});diamond.defines.DIAMOND=1;
 const concrete=new T.MeshStandardMaterial({roughness:.84});
 const metal=new T.MeshStandardMaterial({roughness:.39,metalness:.45});
 // Weathering follows world coordinates across the modular rail segments.
 for(const mat of [concrete,metal,stone,diamond])mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{grit:U.grit,wet:U.wet,snow:U.snow,rockMap:U.rockMap});
  s.vertexShader='varying vec3 vSurface;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvSurface=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vSurface;uniform sampler2D grit,rockMap;uniform float wet,snow;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 co=vec2(vSurface.x+.7*vSurface.z,vSurface.y-.24*vSurface.z+.17*vSurface.x);
    vec3 tex=texture2D(grit,co*.28).rgb;
    vec3 grain=texture2D(grit,co*vec2(.057,.021)).rgb;
    float rust=smoothstep(.59,.85,grain.g*.75+tex.g*.25);
    diffuseColor.rgb*=mix(vec3(.81,.825,.81),vec3(.57,.396,.30),rust)*(.37+.37*tex.r+.47*tex.g+.43*grain.b)*(1.-wet*.26);
    #ifdef DIAMOND
     vec3 N=normalize(cross(dFdx(vSurface),dFdy(vSurface)));
     vec2 face=vec2(abs(N.x)>abs(N.z)?vSurface.z:vSurface.x,vSurface.y);
     vec2 block=mat2(1.,-1.,1.,1.)*face*1.19+.03*tex.rb;
     vec2 hole=fract(block)-.5;
     float joint=max(abs(hole.x),abs(hole.y));
     float border=smoothstep(.319,.42,joint);
     float damp=smoothstep(.42,.71,grain.g*.8+.32*tex.b);
     vec3 agg=mix(diffuseColor.rgb,texture2D(rockMap,face*.29).rgb,.26);
     diffuseColor.rgb=agg*mix(.43+.38*grain.g,1.26,border)*mix(vec3(1.),vec3(.39,.59,.28),damp);
     diffuseColor.rgb*=.96+.32*border*sign(hole.x+hole.y)-.37*smoothstep(.454,.499,joint);
    #endif
    #ifdef ROCK_WALL
     vec2 tile=vec2(vSurface.x+.79*vSurface.z,vSurface.y+.08*vSurface.z);
     vec3 rock=texture2D(rockMap,tile*.265).rgb;
     float moss=smoothstep(.34,.71,grain.r*.79+tex.b*.28+rock.g*.15);
     vec2 ashlar=tile*vec2(2.55,3.97)+vec2(tex.r,tex.g)*.091;
     ashlar.x+=.48*floor(ashlar.y);
     vec2 local=abs(fract(ashlar)-.5);
     float mortar=smoothstep(.416,.493,max(local.x,local.y))*(1.-smoothstep(.023,.24,fwidth(ashlar.x)));
     float cobble=.74+.47*fract(sin(dot(floor(ashlar),vec2(25.7,12.65)))*1607.);
     diffuseColor.rgb=mix(diffuseColor.rgb,rock,.54)*mix(vec3(.89,.86,.83),vec3(.39,.57,.27),moss);
     diffuseColor.rgb*=mix(cobble, .47, mortar*.81);
    #endif
    vec3 worldNormal=normalize(cross(dFdx(vSurface),dFdy(vSurface)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.80,.86)*(.78+.27*tex.g),snow*smoothstep(.34,.9,worldNormal.y));
    `);
 };
 if(globalThis.document?.documentElement?.hasAttribute('data-rtx-route')){
  const origin=new V();
  for(const mat of [concrete,stone,diamond])mineralFinish(mat,U,origin,1);
 }
 const bulb=new T.MeshBasicMaterial(),windows=new T.MeshStandardMaterial({color:0x617077,roughness:.24,metalness:.42}), cats=new T.MeshBasicMaterial();
 function piece(pos,dim,rot,color,mat=concrete,shape=boxG){
  // Replace only the two legacy flat centre markers, retaining curb reflectors.
  if(filmRoad&&mat===cats&&((color===0xffbf55&&dim[1]===.028)||(color===0xf3ac27&&dim[1]===.023)))return;
  const key=shape.id+'_'+mat.id+'_'+Math.floor(pos.x/120)+'_'+Math.floor(pos.z/120);
  const a=batches[key]??={shape,mat,list:[]};
  const quat=typeof rot=='number'?q.setFromAxisAngle(up,rot):rot;
  a.list.push([m.compose(pos,quat,v.fromArray(dim)).clone(),new T.Color(color)]);
 }
 function beam(a,b,w,d,color,mat=concrete,cyl=false){
  let dir=b.clone().sub(a),len=dir.length();
  if(len<.003)return;
  // Along horizontal spans, keep the top face level across the road.
  const ax=dir.normalize(),az=ax.clone().cross(up);
  const orient=cyl?q.setFromUnitVectors(up,ax):az.lengthSq()<1e-6?q.setFromUnitVectors(up,ax):
   q.setFromRotationMatrix(new T.Matrix4().makeBasis(ax,az.clone().normalize().cross(ax),az.normalize()));
  piece(a.clone().lerp(b,.5),cyl||Math.abs(ax.y)>.999999?[w,len,d]:[len,d,w],orient,color,mat,cyl?cylG:boxG);
 }
 const lift=(p,y)=>new V(p.x,p.y+y,p.z);
 const post=(p,h,d,c=0x969489,mat=metal)=>beam(p,lift(p,h),d,d,c,mat,true);
 const lamps=[],signs=new Map();
 function sign(p,dir,txt,en='',type='green',w=2.7,h=1.38,base=2.05,overhead=false){
  let key=[txt,en,type].join('|'),mat=signs.get(key);
  if(!mat){
   const canvas=document.createElement('canvas'),H=Math.round(512*h/w);
   canvas.width=mobile?256:512;canvas.height=mobile?Math.ceil(H/2):H;
   const c=canvas.getContext('2d');
   if(mobile)c.scale(.5,canvas.height/H);
   c.fillStyle=type=='green'?'#006747':type=='shield'?'#155796':type=='arrow'?'#efad20':type=='bus'?'#15546c':'#503929';c.fillRect(0,0,512,H);
   if(type=='tablet'){
    c.fillStyle='#452c24';c.fillRect(0,0,512,H);
    c.fillStyle='#e3b659';c.textAlign='center';c.textBaseline='middle';c.font='bold 86px serif';c.fillText(txt,256,H*.52,476);
   }else if(type=='shield'){
    c.fillStyle='#fff';c.beginPath();c.moveTo(38,32);c.lineTo(474,32);c.quadraticCurveTo(492,383,256,440);c.quadraticCurveTo(20,383,38,32);c.fill();
    c.fillStyle='#135395';c.font='bold 207px sans-serif';c.textAlign='center';c.fillText('2甲',256,289);
   }else if(type=='arrow'){
    c.fillStyle='#1b1b16';c.beginPath();for(let [x,y] of [[.82,.04],[.38,.04],[.04,.5],[.38,.96],[.82,.96],[.49,.5]])c.lineTo((txt=='L'?x:1-x)*512,H*y);c.fill();
   }else{
    c.strokeStyle=c.fillStyle='#f6f7e8';c.lineWidth=6;c.beginPath();c.roundRect(11,11,490,H-22,17);c.stroke();
    c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.min(115,H*.43)+'px sans-serif';c.fillText(txt,256,H*(en?.385:.53),449);
    if(en){c.font='500 '+Math.min(51,H*.23)+'px Arial';c.fillText(en,256,H*.76,434)}
   }
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   mat=new T.MeshStandardMaterial({map:tex,roughness:.68,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.064});
   signs.set(key,mat);
  }
  let yaw=Math.atan2(-dir.x,-dir.z);
  let s=new T.Mesh(new T.PlaneGeometry(w,h),mat);s.position.copy(lift(p,base+h/2));s.rotation.y=yaw;scene.add(s);
  piece(s.position.clone().addScaledVector(dir,.06),[w+.035,h+.035,.077],yaw,0x858780,metal);
  if(overhead)return;
  for(let i of w>2?[-.31,.31]:[0])post(p.clone().add(new V(Math.cos(yaw)*w*i,0,-Math.sin(yaw)*w*i)).addScaledVector(dir,.11),base+h*.84,.08);
 }
 // World-space gravel, smooth mitered shoulders and road coordinates for markings.
 const detailed=filmRoad||g.jinshan&&globalThis.document?.documentElement?.hasAttribute('data-rtx-route');
 const asphalt=detailed?new T.MeshPhysicalMaterial({side:T.DoubleSide,roughness:.9,clearcoat:1}):
   new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9,bumpMap:U.grit.value,bumpScale:.006});
 const pebbles=g.jinshan?aggregateMap():null;
 if(g.jinshan){
  asphalt.defines.JINSHAN_ROAD=1;
  if(globalThis.document?.documentElement?.hasAttribute('data-helmet-trial')){
   asphalt.defines.HELMET_ASPHALT=1;
   pebbles.anisotropy=8;
  }
  if(U.pavingMap){asphalt.bumpMap=null;asphalt.normalMap=U.pavingMap.value;asphalt.normalScale.set(.36,.36)}
 }
 const study=filmRoad&&globalThis.palaceStudy===true;
 const cinema=filmRoad?filmAsphalt(study?g.stations[g.spawns[0].index]:null):null;
 if(study)asphalt.defines.PALACE_ASPHALT=1;
 if(filmRoad)asphalt.defines.CINE_ASPHALT=1;
 asphalt.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  if(pebbles)s.uniforms.aggregate={value:pebbles};
  if(crossings)s.uniforms.junctionLUT={value:crossings};
  s.vertexShader=`attribute vec3 lane; varying vec3 vLane,W;
   #ifdef JINSHAN_ROAD
    attribute float station;
    varying float vMetres;
   #endif
  `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vLane=lane;W=position;
   #ifdef JINSHAN_ROAD
    vMetres=station;
   #endif
  `);
  s.fragmentShader=`varying vec3 vLane,W;uniform sampler2D grit,mirrorMap,tar;uniform float snow;uniform mat4 mirrorVP;
    uniform float wet,clockT,mirrorOn,rain,lampsOn;
    uniform vec3 carPos,carDir;uniform float brakeOn,bike;
  `+jinshanSurface+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 t=texture2D(grit,W.xz*.198).rgb;
    vec3 t2=texture2D(grit,W.zx*.032).rgb;
    float band=abs(vLane.x),edge=vLane.y-band;
    float stain=smoothstep(.3,.73,t2.g+.17*(t.g-.5));
    float tire=1.-smoothstep(.11,.43,abs(abs(band-1.73)-.78)+.055*t.b);
    float marks=0.,yellow=0.;
    #ifdef JINSHAN_ROAD
    float metres=vMetres,across=vLane.x;
    vec2 roadCoord=vec2(across,metres);
    vec2 roadFacet=vec2(0.);
    vec2 pixel=max(vec2(.001),fwidth(roadCoord)*.55);
    float ax=pixel.x,az=pixel.y;
    bool east=vLane.z>3.5;
    bool paved=metres>=32605.&&!east;
    bool city=(metres>=31683.&&metres<32033.)||(metres>8748.&&metres<8828.);
    bool divided=metres<1990.;
    float redEdge=0.,path=0.,blue=0.,green=0.,clearCurb=0.,roadGloss=0.;
    if(east){
     if(vLane.z>9.5){
      float wst=metres-90000.;
      float gapL=mod(vLane.z-10.,2.),gapR=floor((vLane.z-10.)*.5+.025);
      float gap=across>0.?gapR:gapL;
      bool town=wst<217.||(wst>1288.&&wst<2345.)||(wst>3191.&&wst<3524.);
      float crossD=min(min(min(abs(wst-110.),abs(wst-136.)),min(abs(wst-1559.),abs(wst-1586.))),
        min(min(abs(wst-1814.),abs(wst-1847.)),min(abs(wst-2274.),abs(wst-2301.))));
      crossD=min(crossD,min(min(abs(wst-3313.),abs(wst-3341.)),abs(wst-4337.23)));
      float fork=min(min(abs(wst-1831.),abs(wst-2287.)),min(abs(wst-3327.),abs(wst-123.)));
      yellow=stripe(band-.13,.061,ax)*smoothstep(7.,8.,fork)*smoothstep(11.,13.,wst);
      float stripeMask=(1.-smoothstep(.11,.78,gap));
      marks=town?0.:stripe(edge-.215,.065,ax)*stripeMask;
      redEdge=town?stripe(edge-.135,.074,ax)*stripeMask:0.;
      if(crossD<1.85){
        yellow=0.;
        marks=stripe(mod(across+.34,.87)-.435,.219,ax)*step(.44,edge);
      }
      if(abs(wst-3327.)<6.75||abs(wst-123.)<6.73){
        float mx=mod(wst+across,3.52),my=mod(wst-across,3.52);
        yellow=max(stripe(mx-1.76,.065,az+ax),stripe(my-1.76,.065,az+ax));
        yellow=max(yellow,max(stripe(fork-6.59,.095,az),stripe(edge-.28,.071,ax)));
      }
      if(wst<11.){redEdge=0.;marks=0.;}
      if(wst>4349.){
       bool verge=across>0.&&wst>5106.&&wst<5240.;
       bool redSide=across>0.&&(wst<4651.||wst>5024.&&wst<5240.);
       if(redSide){
        redEdge=stripe(edge-.137,.073,ax)*stripeMask;
        marks=redEdge;
       }
       if(verge){
        float apron=.93*smoothstep(5106.,5112.,wst)*(1.-smoothstep(5233.,5240.,wst));
        green=(1.-smoothstep(apron-ax,apron+ax,edge))*smoothstep(.15,.23,edge)*stripeMask;
        marks=max(marks,stripe(edge-apron,.051,ax)*stripeMask*smoothstep(.4,.75,apron));
       }
       float sideRoad=min(abs(wst-4374.72),abs(wst-5087.86));
       yellow*=smoothstep(5.8,7.1,sideRoad);
       float zWalk=min(min(abs(wst-5054.48),abs(wst-5103.54)),abs(wst-5736.98));
       if(zWalk<1.77){
        marks=stripe(mod(across+.37,.843)-.4215,.206,ax)*smoothstep(.39,.46,edge);
        yellow=0.;green=0.;redEdge=0.;
       }
       float stopS=across>0.?min(abs(wst-5051.5),abs(wst-4364.5)):min(abs(wst-5106.2),abs(wst-4384.2));
       marks=max(marks,stripe(stopS,.163,az)*smoothstep(.13,.23,band)*smoothstep(.31,.44,edge));
      }
     }else if(vLane.z>7.5){
      float bridgeS=metres-80000.;
      bool sideWalk=bridgeS>247.6&&bridgeS<367.;
      bool access=abs(bridgeS-238.)<6.5||abs(bridgeS-772.)<5.||abs(bridgeS-1081.)<7.6||abs(bridgeS-1541.)<6.4;
      yellow=stripe(band-.128,.058,ax);
      marks=sideWalk||access?0.:stripe(edge-.214,.061,ax);
      if(!access&&!sideWalk&&(bridgeS>700.&&bridgeS<851.||bridgeS>1322.&&bridgeS<1590.)){
        redEdge=stripe(edge-.132,.068,ax);marks=0.;
      }
      if(abs(bridgeS-874.)<2.18){
        marks=stripe(mod(across+.2,.83)-.415,.21,ax)*step(.42,edge);yellow=0.;
      }
      if(abs(bridgeS-238.)<6.38&&across>.31){
       float l=mod(bridgeS+across,3.3),r=mod(bridgeS-across,3.3);
       yellow=max(yellow,max(stripe(l-1.65,.063,az+ax),stripe(r-1.65,.063,az+ax)));
       yellow=max(yellow,max(stripe(abs(bridgeS-238.)-6.25,.094,az),stripe(edge-.16,.07,ax)));
      }
      if(bridgeS>2730.)yellow=0.;
     }else if(vLane.z>4.5&&vLane.z<5.5){
      yellow=stripe(across+vLane.y-.22,.066,ax);
      marks=stripe(across,.072,ax)*stripe(mod(metres,6.)-3.,1.45,az);
     }else if(vLane.z>5.5){
      yellow=vLane.y<3.19?stripe(band,.063,ax)*stripe(mod(metres,7.)-3.5,1.85,az):stripe(band-.125,.057,ax);
      marks=stripe(edge-.27,.062,ax);
      if(vLane.y>5.)marks=max(marks,stripe(band-3.25,.068,ax)*stripe(mod(metres,6.)-3.,1.45,az));
     }
    }else if(!paved){
     // Crosswalk centres and approach bars. Crossings interrupt the lines.
     float slot=floor(metres*4.);
     vec4 jct=texture2D(junctionLUT,(vec2(mod(slot,2048.),floor(slot/2048.))+.5)/vec2(2048.,64.));
     vec2 offset=(jct.ba*255.-128.)/15.+(metres-slot*.25);
     float crossing=offset.x;
     float mouth=across>0.?jct.g:jct.r;
     clearCurb=(1.-mouth)*smoothstep(1.6,3.,abs(crossing));
     if(across>0.&&metres>490.&&metres<588.)clearCurb=0.;
     if(across<0.&&((metres>790.&&metres<818.)||(metres>891.&&metres<929.)||(metres>1990.&&metres<2049.)))clearCurb=0.;
     if(metres<940.){
      float pos=metres-392.19;
      float dash=stripe(mod(pos,6.)-3.,1.48,az);
      if(pos<230.)marks=stripe(across,.069,ax)*dash;
      else if(pos<380.){
       marks=max(stripe(across+1.04,.061,ax)*dash,stripe(vLane.y-across-2.12,.061,ax));
       if(across>vLane.y-2.16)marks=max(marks,stripe(mod(pos,5.98)-2.99,.062,az));
      }else marks=stripe(band-1.69,.062,ax)*dash;
      yellow=stripe(across+vLane.y-.19,.063,ax);
      if(pos<107.)yellow=max(yellow,stripe(across+vLane.y-.366,.056,ax));
      if((pos>395.&&pos<419.)||(pos>504.&&pos<539.)||pos<14.)yellow=0.;
      if(across>0.&&(pos>374.||pos>189.&&pos<230.))redEdge=stripe(edge-.12,.069,ax);
      if(pos>454.&&pos<482.&&across>vLane.y-1.41)
        marks=max(marks,stripe(mod(pos+across,1.12)-.56,.075,az+ax));
     }else if(divided){
      yellow=stripe(vLane.y+across-.38,.069,ax);
      float dash=stripe(mod(metres,5.6)-2.8,1.1,az);
      marks=max(stripe(across,.072,ax)*dash,
                stripe(vLane.y-across-.37,.065,ax));
     }else{
      yellow=stripe(band-.125,.054,ax);
      if((metres>8835.&&metres<9200.)||(metres>28600.&&metres<30590.)||(metres>31000.&&metres<31800.)){
       yellow=stripe(band,.06,ax)*stripe(mod(metres,8.)-4.,2.08,az);
      }
      if((metres>9200.&&metres<9620.)||(metres>17420.&&metres<17458.))yellow=0.;
      if((metres>30600.&&metres<30873.)||(metres>25243.&&metres<25312.)){
       yellow=max(stripe(band-.30,.06,ax),(1.-smoothstep(.27,.32,band))*stripe(mod(metres+across*.37,.65)-.32,.061,az));
      }
      if(!city&&((metres>2215.&&metres<4300.)||(metres>=8120.&&metres<15620.)||abs(metres-24900.)<83.||abs(metres-17430.)<46.||abs(metres-18472.)<24.)){

       redEdge=stripe(edge-.145,.062,ax);
      }else if(city&&across>0.){
       path=1.-smoothstep(1.29-ax,1.29+ax,edge);
       marks=stripe(edge-1.29,.064,ax);
      }else {
       marks=stripe(edge-(metres>15500.?.176:.32),.058,ax);
       if(metres>26720.&&metres<28880.)marks=max(marks,stripe(edge-1.17,.054,ax));
       if(metres>26510.&&metres<26720.)marks=max(marks,stripe(edge-1.95,.068,ax)*stripe(mod(metres,4.2)-2.1,.97,az));
       if(metres>1980.&&metres<2240.&&vLane.y>5.)marks=max(marks,stripe(band-3.38,.062,ax)*stripe(mod(metres,6.)-3.,1.44,az));
      }
     }
     if(metres>8838.2&&metres<9120.){
      yellow=0.;
      marks=max(marks,stripe(band,.064,ax)*stripe(mod(metres+1.7,6.)-3.,1.44,az));
     }else if(abs(metres-10063.)<5.6||abs(metres-10398.)<4.68){
      yellow=0.;
      marks=max(marks,stripe(band,.052,ax)*stripe(mod(metres,2.)-1.,.435,az));
     }
     if(metres>14038.&&metres<14072.){
      // Keep the guide dashes aligned with the fan at the three-way access.
      float turn=smoothstep(14043.,14070.,metres);
      float guide=stripe(across-2.24-1.63*turn,.068,ax+.11*az);
      marks=max(marks,guide*stripe(mod(metres,3.15)-1.575,.79,az));
     }
     if(abs(metres-17034.46)<6.85){
      yellow=0.;
      marks=max(marks,stripe(across,.061,ax)*stripe(mod(metres-17034.46,3.14)-1.57,.815,az));
     }
     if(abs(metres-17443.85)<12.4){
      yellow=0.;
      if(across<0.)redEdge=0.;
     }
     if(metres>18752.){
      if(abs(metres-21499.27)<10.8)yellow=0.;
      if(abs(metres-22909.2)<39.8)
       yellow*=.29+.56*smoothstep(.32,.64,t.g+.085*t2.b);
      if((abs(metres-24793.74)<14.7||abs(metres-31669.29)<24.2||abs(metres-32424.01)<12.8)&&across>0.||
          abs(metres-32339.11)<11.6)redEdge=stripe(edge-.135,.068,ax);
      if(abs(metres-32339.11)<4.85||abs(metres-29163.53)<4.39)yellow=0.;
      // Short, paired lead-in strokes over the two Ring Road carriageways.
      if(metres>32008.4&&metres<32033.4){
       yellow=0.;
       float lane=across-.45*sign(across);
       marks=max(marks,stripe(lane,.056,ax)*stripe(mod(metres,3.02)-1.51,.72,az));
      }
      if(abs(metres-32534.54)<4.12){
       yellow=0.;
       float s=metres-32534.54;
       float arc=length(vec2(across-5.88,s+4.23))-4.26;
       marks=max(marks,stripe(arc,.061,ax+az)*stripe(mod(s+across,2.25)-1.125,.52,ax+az)*step(0.,across));
      }
      // Scooter waiting bays. Front edges touch the stop bar before the
      // pedestrian crossing and the rear ones hold approaching cars.
      if(across>.23&&edge>.54){
       float m=min(abs(metres-31476.26),abs(metres-32002.38));
       if(m<1.87){
        float frame=max(stripe(m-1.62,.077,az),stripe(min(across-.32,edge-.61),.064,ax));
        marks=max(marks,frame);
       }
      }
      if(metres>32055.&&metres<32519.&&edge<1.94&&abs(crossing)>3.19&&abs(offset.y)>6.28){
       float curb=step(.06,edge)*step(edge,1.79);
       float bay=stripe(mod(metres+13.3*sign(across),5.62)-2.81,.049,az);
       float divider=stripe(edge-1.748,.053,ax);
       marks=max(marks,max(divider,bay*curb)*smoothstep(.0,.065,edge));
      }
     }
     if(metres>=2060.&&metres<=2155.&&band>2.85){
      marks=stripe(abs(band-3.38)-.116,.06,ax);
     }
     if(divided&&metres>1010.&&metres<1987.){
      marks=max(stripe(abs(across)-1.81,.073,ax)*stripe(mod(metres,6.)-3.,1.47,az),
                stripe(vLane.y-across-.36,.062,ax));
     }
     marks*=1.-mouth*(1.-smoothstep(1.37,1.84,edge));
     if(metres>32055.&&metres<32519.&&edge<1.94)marks*=1.-mouth;
     if((abs(metres-26419.9)<4.1||abs(metres-26455.18)<4.28)&&across>0.)
      marks=max(marks,stripe(edge-.37,.057,ax)*stripe(mod(metres,1.8)-.9,.385,az));
     path*=1.-mouth;
     redEdge*=1.-mouth;
     if(divided&&across<0.)yellow*=1.-mouth;
     if(!divided&&jct.r*jct.g>.7)yellow*=smoothstep(.33,.49,band);
     if(abs(crossing)<4.){
      if(abs(metres-31699.)<15.||(metres>32518.&&metres<32534.))blue=stripe(crossing,1.83,az);
      if(metres>=32534.&&metres<32550.)green=stripe(crossing,1.83,az);
      float openRoad=smoothstep(2.6,2.75,abs(crossing));
      yellow*=openRoad;
      float zebra=stripe(crossing,metres>8800.&&metres<8900.?1.35:1.82,az)
                  *stripe(mod(across+.415,.83)-.415,.217,ax);
      float approach=divided?1.:sign(across);
      float stopBar=stripe(crossing*approach+2.49,.16,az);
      if(!divided)stopBar*=step(.23,band);
      float margin=city&&across>0.?1.39:.38;
      marks=max(marks*openRoad,max(zebra,stopBar)*smoothstep(margin-ax,margin+ax,edge));
     }
     float boxS=abs(offset.y);
     bool macaoBox=abs(metres-18491.96)<8.;
     bool longBox=abs(metres-28562.55)<8.||abs(metres-30889.82)<8.||abs(metres-31669.29)<8.;
     float boxHalf=macaoBox||longBox?7.18:5.6,boxRim=macaoBox?.191:.37;
     if(boxS<boxHalf&&edge>boxRim-.09&&!(metres>32420.&&metres<32531.&&across<0.)){
      redEdge=0.;
      float grid=max(stripe(mod(offset.y+across,3.)-1.5,.065,ax+az),stripe(mod(offset.y-across,3.)-1.5,.065,ax+az));
      yellow=max(grid,max(stripe(boxS-boxHalf+.12,.08,az),stripe(edge-boxRim,.075,ax)));marks=0.;
      if(metres>32420.&&metres<32531.)yellow=max(yellow,stripe(across-.11,.065,ax));
     }
     if(boxS>=boxHalf&&metres>18469.2&&metres<18490.2){
      yellow=max(stripe(band-.44,.062,ax),step(band,.44)*stripe(mod(metres+across*.65,.93)-.465,.068,az));
     }
     if(abs(metres-15614.)<8.||abs(metres-15656.)<6.)yellow=0.;
     if(abs(metres-15608.)<.6&&across>0.)marks=max(marks,stripe(metres-15608.,.198,az)*smoothstep(.25,.42,edge));
     if(abs(metres-15604.3)<2.35&&across>.22)
      marks=max(marks,roadStopGlyph(vec2(across-vLane.y*.49,metres-15604.3),pixel));
     marks=max(marks,redEdge);
    }
    #else
    if(vLane.z>.5){
     float aa=min(.19,max(fwidth(vLane.x)*.65,.006));
     marks=1.-smoothstep(.069-aa,.069+aa,abs(edge-.39));
     yellow=(1.-smoothstep(.055-aa,.055+aa,abs(band-.126)))*step(1.5,vLane.z);
    }
    #endif
    float paint=max(marks,yellow)*smoothstep(.07,.31,t.r+.24*t2.b);
    float puddle=smoothstep(.49,.73,t2.b*.69+t.g*.28+t.r*.055+.12*tire)*wet;
    float l=.062+.021*(t.g-.5)+.025*(t2.b-.5)+.018*stain-.011*tire;
    vec3 wear=texture2D(grit,W.xz*.071+t.bg*.002).rgb;
    float split=1.-smoothstep(.0,.025,abs(wear.b-.52));
    l*=1.-split*.46*smoothstep(.4,.69,t2.g)*(1.-smoothstep(5.,20.,length(vViewPosition)));
    l*=.9+.22*wear.g;
    paint*=.84+.15*wear.r;
    paint*=1.-.71*(1.-smoothstep(.055,.207,t.b));
    if(vLane.z>.5)l*=.66+.34*smoothstep(.18,.76,edge);
    vec3 base=vec3(.97,.99,1.)*l*(.48+1.04*t.r);
    // Unpainted concrete on OSM surface=concrete sections.
    if(vLane.z<-1.5)base=vec3(.31,.299,.27)*(.59+.56*t.r+.27*t2.b-.14*tire);
    else if(vLane.z<-.5)base*=vec3(1.15,1.36,.91);
    if(vLane.z>.5)base+=vec3(.019,.015,.011)*(1.-smoothstep(.0,.7,edge));
    vec3 pigment=mix(vec3(.56,.55,.496),vec3(.91,.514,.039),yellow);
    #ifdef JINSHAN_ROAD
     if(!east&&metres>9120.&&metres<11420.){
      float fade=.77*(1.-smoothstep(25.,71.,abs(metres-11331.)))+.48*(1.-smoothstep(14.,55.,abs(metres-9183.)));
      paint*=1.-fade*yellow;
     }
     vec3 grain0=texture2D(tar,roadCoord/4.15).rgb;
     vec3 grain1=texture2D(tar,mat2(.83,-.56,.56,.83)*roadCoord*.114).rgb;
     vec3 grain2=texture2D(tar,roadCoord*vec2(.071,.049)).rgb;
     float roughTar=clamp(((grain0.r+grain1.g)*.5+.017)*(.24+.58*grain2.r),.016,.16);
     float tyrePath=1.-smoothstep(.14,.55,abs(abs(band-1.84+.051*sin(.21*metres)+.093*(t2.g-.5))-.746));
     roughTar*=1.28*(.86+.22*t2.r+.29*t.g)*(1.-.15*tyrePath)*(1.-.26*(1.-smoothstep(.033,.54,edge)));
     base=mix(base,vec3(1.,.99,.986)*roughTar,.79);
     float joint=min(abs(metres-18501.2),abs(metres-18733.2));
     base=mix(base,vec3(.025,.028,.029),stripe(joint,.095,az)*.84);
     float manhole=length(vec2(across-1.07,mod(metres+17.,136.)-68.));
     if(east&&metres>8839.&&manhole<.44&&ax+az<.19){
      float metalTex=.057+.022*step(0.,sin(across*96.)*sin(metres*91.));
      base=mix(base,vec3(metalTex)-.041*stripe(manhole-.327,.014,ax),stripe(manhole,.368,ax));
     }
     if(metres<2310.)boulevard(roadCoord,pixel,edge,clearCurb,t,t2,grain0,grain1,base,paint,tyrePath,puddle,roadGloss);
     if(east||(metres>2225.&&metres<32605.))mountainRoad(roadCoord,pixel,edge,clearCurb,t,t2,grain0,grain1,grain2,base,paint,tyrePath,puddle,roadGloss,roadFacet,!east&&metres>=8807.);
     base=mix(base,vec3(.045,.327,.52),blue*.79);
     base=mix(base,vec3(.048,.33,.204),green*.83);
     if(vLane.z>6.5&&vLane.z<7.5)base*=.41;
     if(vLane.z>7.5&&vLane.z<9.5&&metres<82309.){
      float km=metres-80000.;
      float deck=smoothstep(246.,249.,km)*(1.-smoothstep(366.,369.,km));
      float age=smoothstep(.34,.67,texture2D(grit,W.xz*.048).b+.14*(t.g-.5));
      float resurfaced=smoothstep(.51,.55,texture2D(grit,W.xz*vec2(.028,.19)).g+.17*age);
      base*=(.91+.23*age+.18*deck-.117*resurfaced)*mix(vec3(1.),vec3(1.07,1.022,.96),deck);
      paint*=.86+.14*age;
     }
     if(paved||(!east&&metres>=32539.)){
      base=paving(roadCoord,pixel,t,t2,edge);
      if(metres>32618.){
       vec2 slab=vec2(across,metres-32618.);
       slab.y+=.158*mod(floor(slab.x/.48),2.);
       vec2 joint=mod(slab+.5*vec2(.48,.316),vec2(.48,.316))-.5*vec2(.48,.316);
       roadFacet+=sign(joint)*(1.-smoothstep(vec2(.002),vec2(.014)+pixel,abs(joint)))*.082*clamp(1.-pixel*18.,0.,1.);
       roadGloss+=.067+.091*t2.g;
      }
     }
     if(city)base=mix(base,vec3(.038,.235,.19)*(.66+.47*t.r+.24*t2.g),path*(.75+.16*wear.r));
     pigment=mix(pigment,vec3(.61,.036,.018),redEdge);
    #endif
    diffuseColor.rgb=mix(base,pigment,paint*(.65+.35*t.r))*mix(1.,.43,wet);
    #ifdef JINSHAN_ROAD
     float deposit=clamp(.34+.66*(1.-smoothstep(.15,1.04,edge))+.53*(t2.g-.31)+.27*(t.r-.4)-.39*tyrePath,0.,1.);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.75,.81)*(.78+.35*t.r),snow*deposit*(1.-.67*paint));
    #endif
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   #if defined(JINSHAN_ROAD) && defined(USE_NORMALMAP_TANGENTSPACE)
    normal=normalize(normal+tbn[0]*roadFacet.x+tbn[1]*roadFacet.y);
   #endif
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(.87,mix(.44,.12,puddle),wet*(1.-snow*.84));
   #ifdef JINSHAN_ROAD
    roughnessFactor=max(.095,roughnessFactor-roadGloss*(1.-.75*wet)*(1.-snow));
   #endif
   #ifdef HELMET_ASPHALT
    // Polished chippings, line paint and worn wheel tracks have different
    // widths of specular response, even before water pools on the surface.
    float polishing=(.15*paint+.082*tyrePath+.087*(t.r-.43))*(1.-snow);
    roughnessFactor=clamp(roughnessFactor-polishing*(1.-wet)+.095*wet*(1.-puddle),.127,.96);
   #endif
  `).replace('#include <opaque_fragment>',`
   #ifndef USE_CLEARCOAT
   if(mirrorOn>.5 && wet>.03){
    vec4 pr=mirrorVP*vec4(W,1.);
    vec2 st=pr.xy/pr.w*.5+.5;
    vec2 cell=W.xz*2.9,df=fract(cell)-.5;
    float age=fract(clockT*1.9+texture2D(grit,floor(cell)*.0371).r*9.);
    float ripple=sin((length(df)-age*.45)*55.)*exp(-210.*pow(abs(length(df)-age*.45),2.))*(1.-age)*rain;
    vec2 warp=(t.rg-.5)*(.032-.024*puddle)+ripple*df*.036;
    vec3 ref=texture2D(mirrorMap,clamp(st+warp,.002,.998)).rgb;
    float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5);
    float mask=smoothstep(.0,.075,min(min(st.x,st.y),min(1.-st.x,1.-st.y)))*(1.-smoothstep(21.,54.,length(vViewPosition)));
    #ifdef HELMET_ASPHALT
     float pool=smoothstep(.33,.83,puddle+.15*(t2.b-.47)+.06*(t.g-.51));
     outgoingLight=mix(outgoingLight,ref,mask*wet*(.057+.71*fr)*(.16+.81*pool)*(1.-snow));
    #else
     outgoingLight=mix(outgoingLight,ref,mask*wet*(.10+.65*fr)*(.3+.69*puddle));
    #endif
   }
   #endif
   vec3 rel=W-carPos;
   float f=dot(rel,carDir),r=dot(rel.xz,vec2(-carDir.z,carDir.x));
   float contact=bike>.5 ? 1.-smoothstep(.09,.59,length(vec2(r,max(0.,abs(f)-.74)))) : 1.-smoothstep(.5,1.32,length(vec2(max(0.,abs(r)-.43),max(0.,abs(f)-1.45))));
   outgoingLight*=1.-mix(.83,.56,bike)*contact;
   // Legacy brake splash only in standard quality. The physical tail
   // lamp already illuminates the surface and is absent in the rider probe.
   #ifndef USE_CLEARCOAT
   outgoingLight+=vec3(1.,.015,.002)*exp(-2.7*abs(abs(r)-.72*(1.-bike))-1.32*abs(f+mix(2.39,1.1,bike)))*(brakeOn*.61+.08*lampsOn)*(.32+.98*wet);
   #endif
   #include <opaque_fragment>`);
  if(detailed)coatRoad(s,{point:'W',grain:'t',lane:'tyrePath',polish:'roadGloss*2.5+.29*tyrePath',
    paint:'paint',pool:'puddle',water:filmRoad?'wetMix':'wet',frost:'snow',cover:filmRoad?'dryBore':'0.',paved:'(paved?0.:1.)'});
  cinema?.(s);
  if(asphalt.defines.HELMET_ASPHALT)canopyShadow(s);
 };
 let pos=[],uv=[],lanes=[],stations=[],tri=[];
 function vertex(p,side,hw,type,phase=0){
  pos.push(...p.toArray());uv.push(p.x*.198,p.z*.198);lanes.push(side,hw,type);
  if(g.jinshan)stations.push(phase);
 }
 const major=r=>r.kind=='primary'||r.kind=='secondary';
 const roads=g.roads, ends=roads.filter(major).flatMap(r=>[r.points[0],r.points.at(-1)]);
 function inside(pt,poly){let b=false;for(let i=1;i<poly.length;i++){let [x,,z]=poly[i-1],[X,,Z]=poly[i];if((z>pt.z)!=(Z>pt.z)&&pt.x<(X-x)*(pt.z-z)/(Z-z)+x)b=!b}return b}
 function junction(a,road){
  if(g.parking.some(p=>inside(a,p)))return true;
  for(let r of roads){
   if(r==road||r.kind==road.kind&&(r.kind=='primary'||r.kind=='secondary')&&(a.distanceTo(at(r.points[0]))<6.7||a.distanceTo(at(r.points.at(-1)))<6.7))continue;
   for(let [x,,z] of r.points)if(Math.abs(x-a.x)<6&&(x-a.x)**2+(z-a.z)**2<(r.width*.5+1.37)**2)return true;
  }
  return false;
 }
 for(let poly of g.parking){
  let ring=poly.slice(0,-1),start=pos.length/3;
  for(let p of ring)vertex(at(p),0,10,0);
  for(let face of T.ShapeUtils.triangulateShape(ring.map(([x,,z])=>new T.Vector2(x,z)),[]))tri.push(...face.reverse().map(i=>i+start));
  // Perimeter bays, with an open aisle in the middle.
  const center=ring.reduce((s,p)=>s.add(at(p)),new V()).multiplyScalar(1/ring.length);
  for(let i=1;i<poly.length;i++){
   let a=at(poly[i-1]),b=at(poly[i]),len=a.distanceTo(b),along=b.clone().sub(a).normalize();
   let toward=new V(-along.z,0,along.x);if(toward.dot(center.clone().sub(a))<0)toward.negate();
   for(let k=5;k<len-3;k+=2.65){
    let p=a.clone().addScaledVector(along,k).addScaledVector(toward,.45),e=p.clone().addScaledVector(toward,4.6);
    if(!inside(e,poly))continue;
    e.y=g.height(e.x,e.z);
    beam(lift(p,.024),lift(e,.024),.081,.012,0xd8d8cc);
   }
  }
 }
 const railGrey=0x949791;
 const old=g.oldRoads||[];
 for(let r of [...old,...roads]){
  let pts=r.points.map(at),hw=r.width/2,ab=old.includes(r),main=major(r),bridge=!!r.bridge,type=g.north?(r.surface==='concrete'?-2:0):ab?-1:main?2:r.kind=='unclassified'?1:0;
  let phase=g.stationBase||0,lastPole=-9,lastPost=-10,lastStud=-10,prev=null,lastChev=-7;
  for(let i=0;i<pts.length;i++){
   const p=pts[i],a=pts[i-1]||p,b=pts[i+1]||p;
   phase+=p.distanceTo(a);
   let dir=b.clone().sub(a);dir.y=0;dir.normalize();
   if(!i||i==pts.length-1){
    for(let other of roads){
     if(other===r||other.kind!=r.kind)continue;
     let pp=other.points,pt=at(pp[0]).distanceTo(p)<.2?pp[1]:at(pp.at(-1)).distanceTo(p)<.2?pp.at(-2):null;
     if(!pt)continue;
     let along=at(pt).sub(p);along.y=0;along.normalize().multiplyScalar(i?1:-1);
     if(dir.dot(along)>.3){dir.add(along).normalize();break}
    }
   }
   const side=new V(-dir.z,0,dir.x),off=(d,h=0)=>lift(p,h).addScaledVector(side,d);
   if(g.jinshan){
    hw=r.widths[i]/2;
    type=hw<3.35?0:hw<3.88?1:2;
   }
   let j=pos.length/3;
   for(let k of [-1,0,1]){
    const extent=g.margin?g.margin(phase,k,hw):hw;
    vertex(off(k*extent,ab?-.008:main?.022:.006),k*extent,extent,type,phase);
   }
   if(i)for(let k of [j-3,j-2])tri.push(k,k+1,k+3,k+1,k+4,k+3);
   // The north route has its own PHOTO2 survey. Skip legacy fixtures.
   if(g.north)continue;
   if(g.jinshan){
    if(prev)g.scenery.roadside({g,i,p,a,b,phase,prev,hw,off,dir,side,post,beam,piece,sign,barriers,lamps,bulb,metal,windows,cats,stone,diamond});
    prev={off,p,hw,dir};continue;
   }
   if(!prev){prev={off,p};continue}
   if(bridge){
    beam(lift(a,-.52),lift(p,-.52),hw*2+.42,1.02,0x777369);
    if((i%15)==7){
     for(let f of [-1,1])beam(off(f*2.6,-.6),off(0,-6),2,1.56,0x878177);
     piece(off(0,-10),[3.2,14,2.6],Math.atan2(-side.z,side.x),0x827d72);
    }
   }
   if(ab){prev={p,off};continue}
   if(r.id===55476736&&(i===2||i===pts.length-2||i===29)){
    for(let k of [-1,1])beam(off(-hw,.029).addScaledVector(dir,k*.06),off(hw,.029).addScaledVector(dir,k*.06),.055,.009,0x353635,metal);
   }
   let doPost=phase-lastPost>=(bridge?1.8:3.1);
   if(doPost)lastPost=phase;
   for(let k of [-1,1]){
    let d=k*(hw-.03),edge=off(d),before=prev.off(d);
    let open=(!main&&!bridge)||(!bridge&&junction(edge,r));
    if(!open){
     const drop=p.y-g.height(...[off(d+k*5).x,off(d+k*5).z]);
     let rail=bridge||drop>.78||main&&k===1&&p.x>-152&&p.x<234;
     if(bridge||rail){
      if(bridge){
       beam(lift(before,.155),lift(edge,.155),.39,.35,0x777165);
       beam(prev.off(d-k*.18,.329),off(d-k*.18,.329),.09,.048,0x827d73);
       for(let h of [.55,.81,1.04])beam(lift(before,h),lift(edge,h),.078,.079,railGrey,metal);
      }else{
       beam(lift(before,.65),lift(edge,.65),.106,.275,railGrey,metal);
       beam(lift(before,.68),lift(edge,.68),.157,.066,0xb4b6ae,metal);
      }
      if(doPost){
       beam(off(d,-.15),off(d+k*.065,bridge?1.1:.77),.11,.13,0x686960,metal);
       if(bridge)piece(off(d,.36),[.216,.065,.22],0,0x484942,metal);
       if(!bridge)piece(off(d-k*.079,.66),[.054,.056,.058],0,0x434438,metal);

       if(i%3==0||bridge&&i%2==0)piece(off(d,bridge?1.14:.82),[.09,.068,.082],0,k<0?0xffb031:0xfff5d7,cats);
      }
      barriers.push([before.x,before.z,edge.x,edge.z]);
     }else{
      beam(prev.off(d+k*.12,-.05),off(d+k*.12,-.05),.45,.16,0x646257);
      beam(prev.off(d+k*.35,.018),off(d+k*.35,.018),.18,.37,0x9b998e);
      if(i%5===0)beam(prev.off(d,.045),off(d,.045),.26,.021,0x353532,metal);
     }
    }
   }
   if(main&&phase-lastStud>5.6){
    lastStud=phase;
    piece(off(0,.038),[.093,.027,.085],0,0xffba31,cats);
   }
   if(r.kind=='primary'&&phase-lastPole>33){
    lastPole=phase;
    let d=hw+.38,base=off(d);
    if(!junction(base,r)){
     post(lift(base,-1.15),8.36,.117,0x707571);post(lift(base,-.27),1.6,.185,0x575a50);
     for(let band=0;band<5;band++)post(lift(base,band*.185+.21),.185,.194,band%2?0xd79627:0x24231f);
     const pts=[[0,6.1],[.35,6.57],[.9,7.04],[1.47,7.3],[2.33,7.46],[2.88,7.46]];
     for(let k=1;k<pts.length;k++)beam(off(d-pts[k-1][0],pts[k-1][1]),off(d-pts[k][0],pts[k][1]),.061,.061,0x777a76,metal,true);
     beam(off(d,7.12),off(d-.97,7.11),.039,.039,0x70736f,metal,true);
     let top=off(d-2.85,7.44),rot=Math.atan2(-side.z,side.x);
     piece(top,[.93,.15,.39],rot,0x595c56,metal);
     piece(lift(top,-.09),[.82,.056,.31],rot,0xffddb8,bulb);
     lamps.push(lift(top,-.22));
    }
   }
   if(r.kind=='primary'){
    if(bridge&&phase-lastChev>21&&p.z>24){
     lastChev=phase;sign(off(hw+.15),dir,'L','','arrow',.67,.86,1.32)
    }
    if(r.id===689317168&&p.x>-103&&a.x<=-103)sign(off(hw+.41),dir,'2甲','','shield',.81,.76,1.4);
    if(r.id===689317168&&p.x>-51&&a.x<=-51)sign(off(hw+.56),dir,'小油坑   ↑','Xiaoyoukeng','green',2.6,1.24,1.94);
    if(!bridge&&r.id===689317168&&p.x>34&&a.x<=34)sign(off(hw+.63),dir,'小油坑橋','Xiaoyoukeng Br.','green',2.52,1.15,1.8);
    if(p.z< -266&&a.z>=-266)sign(off(hw+1.18),dir,'小油坑橋停車場  ↗','P   Xiaoyoukeng Br.','green',3.4,1.51,2);
    if(p.x>39&&a.x<=39&&p.z< -325)sign(off(hw+.9),dir,'←  百拉卡公路','Balaka Rd.','green',3,1.4,2);
   }
   prev={p,off};
  }
 }
 if(g.jinshan)g.scenery.eastRoad?.({geo:g,vertex,tri,pos,beam,post,piece,sign,lamps,bulb,metal,cats,barriers,stone});
 const rg=new T.BufferGeometry();
 for(let [name,arr,k] of [['position',pos,3],['uv',uv,2],['lane',lanes,3]])rg.setAttribute(name,new T.Float32BufferAttribute(arr,k));
 if(g.jinshan)rg.setAttribute('station',new T.Float32BufferAttribute(stations,1));
 rg.setIndex(tri);rg.computeVertexNormals();
 // Three copied the build arrays. The material callbacks live for the entire ride.
 pos.length=uv.length=lanes.length=stations.length=tri.length=0;
 const road=new T.Mesh(rg,asphalt);road.receiveShadow=true;road.name='pavement';scene.add(road);
 // OSM footprints. Extrude to eaves with a foundation sunk into the hillside.
 const walls=[],roofColors=[0x555251,0x58413c,0x4c5c57,0x5f5a4d,0x4c5d69];
 for(let [idx,building] of g.buildings.entries()){
  let points=building.points.map(at);
  if(points[0].distanceTo(points.at(-1))<.01)points.pop();
  if(points.length<3)continue;
  const h=building.height||4.6,base=points.reduce((a,b)=>a+b.y,0)/points.length,top=base+h,isStation=building.name?.includes('服務站');
  const shape=new T.Shape(points.map(p=>new T.Vector2(p.x,-p.z)));
  const roof=roofColors[idx%5];
  let geom=new T.ExtrudeGeometry(shape,{depth:h+5,bevelEnabled:false});geom.rotateX(-PI/2);geom.translate(0,base-5,0);
  const mat=new T.MeshStandardMaterial({color:isStation?0x955e48:[0xbcb2a0,0x9f9284,0x867969,0xbdb59f][idx%4]});
  let wall=new T.Mesh(geom,mat);wall.castShadow=wall.receiveShadow=true;scene.add(wall);walls.push(wall);
  let roofGeo=new T.ExtrudeGeometry(shape,{depth:.26,bevelThickness:.12,bevelSize:.32,bevelSegments:1});
  roofGeo.rotateX(-PI/2);roofGeo.translate(0,top,0);
  let cap=new T.Mesh(roofGeo,new T.MeshStandardMaterial({color:roof}));cap.castShadow=true;scene.add(cap);walls.push(cap);
  let longest=0,front,back;
  for(let i=0;i<points.length;i++){
   let a=points[i].clone(),b=points[(i+1)%points.length].clone();
   barriers.push([a.x,a.z,b.x,b.z]);a.y=b.y=top;
   let length=a.distanceTo(b);
   if(length>longest){longest=length;front=a;back=b}
   if(length<1)continue;
   beam(a,b,.66,.21,roof,metal);
   beam(lift(a,-.59),lift(b,-.59),.14,.18,0xd1c7b4);
   beam(lift(a,-.4),lift(a,-h-2),.31,.31,0xaca393);
   for(let j=1.7;j<length-.95;j+=3.05){
    for(let level=1.96;level<h-.4;level+=3.32){
     const l=lift(a.clone().lerp(b,(j-.78)/length),-level),r=lift(a.clone().lerp(b,(j+.78)/length),-level);
     beam(l,r,.13,1.46,0x969898,windows);
     for(let y of [-.74,.72])beam(lift(l,y),lift(r,y),.21,.095,0xbfb9a6);
     let mid=l.clone().lerp(r,.5);beam(lift(mid,-.73),lift(mid,.73),.19,.07,0x514d42);
    }
   }
  }
  if(longest>3&&(points.length==4||isStation)){
   let dir=back.clone().sub(front).normalize(),s=new V(-dir.z,0,dir.x);
   let d=points.map(p=>p.clone().sub(front).dot(s)),w=Math.max(...d)-Math.min(...d),center=front.clone().lerp(back,.5).addScaledVector(s,(Math.max(...d)+Math.min(...d))/2);
   let rise=Math.min(2.8,w*.21),orientation=new T.Quaternion().setFromAxisAngle(up,Math.atan2(-dir.z,dir.x));
   for(let k of [-1,1]){
    let rot=orientation.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.atan2(rise,w/2)*k));
    piece(lift(center,rise*.5+.23).addScaledVector(s,k*w/4),[longest+1,.24,Math.hypot(w/2,rise)+.56],rot,roof);
   }
  }
 }
 for(let poi of g.pois||[]){
  let {x,z,name,kind}=poi,p=new V(x,g.height(x,z),z);
  if(kind=='bus_stop'){
   let nearest,ds=Infinity;
   for(let r of roads)for(let pt of r.points){
    let d=at(pt).distanceTo(p);
    if(d<ds){ds=d;nearest={pt,r}}
   }
   let normal=p.clone().sub(at(nearest.pt));normal.y=0;normal.normalize();
   if(normal.lengthSq()<.1)normal.set(0,0,1);
   p=at(nearest.pt).addScaledVector(normal,Math.max(ds,nearest.r.width/2+.85));
   sign(p,normal,name,'BUS  •  公車站','bus',1.1,.82,1.52);
   if(['小油坑服務站','游園站','百拉卡公路入口','頂湖'].includes(name)){
    const axis=new V(normal.z,0,-normal.x),yaw=Math.atan2(normal.x,normal.z),b=p.clone().addScaledVector(axis,2.86).addScaledVector(normal,.5);
    for(let k of [-1,1])for(let d of [-.6,.6])post(lift(b,-.35).addScaledVector(axis,1.86*k).addScaledVector(normal,d),3.1,.095,0x444138);
    piece(lift(b,2.77),[4.6,.19,1.97],yaw,0x414940);
    piece(lift(b,.49),[3.47,.13,.54],yaw,0x7e583b);
    piece(lift(b,.27),[2.8,.52,.3],yaw,0x444138);
   }
  }
  if(kind=='historic'||kind=='trailhead')sign(p,new V(1,0,0),name,'','park',2.8,.7,1.43);
 }
 const batchesDraw=[];
 for(let {shape,mat,list} of Object.values(batches)){
  let mesh=new T.InstancedMesh(shape,mat,list.length);
  list.forEach(([M,c],i)=>{mesh.setMatrixAt(i,M);mesh.setColorAt(i,c)});
  list.length=0;
  mesh.castShadow=mat==concrete||mat==stone||mat==metal;
  mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);batchesDraw.push(mesh);
 }
 const mountain=filmRoad?mountainLighting(scene,g,road,lamps,U,crossings):null;
 const pool=Array.from({length:filmRoad?0:Math.min(4,lamps.length)},()=>{let l=new T.PointLight(0xffc483,0,23,2);scene.add(l);return l});
 const glowG=new T.BufferGeometry().setFromPoints(lamps);
 const glowM=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:U,
  vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=min(192.,2600./max(1.,gl_Position.w));}`,
  fragmentShader:`uniform float lampsOn,mist;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.55,.24),lampsOn*(.32+mist)*exp(-d*10.));}`});
 if(!filmRoad&&lamps.length)scene.add(new T.Points(glowG,glowM));
 function update(camera,env){
  let eye=camera.position;
  if(mountain)mountain(camera,env);
  else lamps.sort((a,b)=>a.distanceToSquared(eye)-b.distanceToSquared(eye));
  pool.forEach((l,i)=>{l.position.copy(lamps[i]);l.intensity=env.lamps*106});
  bulb.color.setScalar(.43+env.lamps*12);windows.emissive.setRGB(1.45,.74,.28).multiplyScalar(env.lamps);
  cats.color.setScalar(.67+env.lamps*.42);
  for(let mesh of batchesDraw)mesh.visible=mesh.boundingSphere.center.distanceTo(eye)<(env.overview?2500:Math.min(mobile?205:650,env.visibility+130))+mesh.boundingSphere.radius;
 }
 return {barriers,road,update,lamps};
}
