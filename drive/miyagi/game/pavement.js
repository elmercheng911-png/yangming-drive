import * as T from '../../vendor/three.module.min.js';
import {canopyShadow} from '../../ride/canopyShadow.js';
import {coatRoad} from './roadOptics.js';

// The asphalt, edge paint and cycle-route markings share one surface. Filter
// the strip widths in metres so they don't break into dots on distant hills.
function asphalt(U){
 const detailed=globalThis.document?.documentElement?.hasAttribute('data-rtx-route');
 const mat=detailed?new T.MeshPhysicalMaterial({roughness:.86,side:T.DoubleSide,clearcoat:1}):
  new T.MeshStandardMaterial({roughness:.86,side:T.DoubleSide});
 mat.customProgramCacheKey=()=>detailed?'sanriku-aggregate-4':'sanriku-r398-paved-2';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader='attribute vec4 lane; attribute vec3 wash; varying vec4 L; varying vec3 holes,P;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n L=lane; holes=wash; P=position;');
  s.fragmentShader=`
  varying vec4 L; varying vec3 holes,P;
  uniform sampler2D tar,grit,mirrorMap;
  uniform float wet,snow,mirrorOn,rain,clockT;
  uniform mat4 mirrorVP;
  float paintLine(float d,float h,float aa){
   // The overlap of a footprint and an interval, including subpixel strips.
   return clamp((h+aa-abs(d))/(2.*aa),0.,min(1.,h/aa));
  }
  float jpRepeat(float d,float period,float h,float aa){
   float distanceToCentre=mod(d+.5*period,period)-.5*period;
   float coverage=paintLine(distanceToCentre,h,aa);
   return mix(coverage,2.*h/period,smoothstep(.14*period,.46*period,aa));
  }
  vec3 jpHash(float key){
   vec3 a=fract(key*vec3(.1031,.11369,.13787));
   a+=dot(a,a.yzx+19.19);
   return fract((a.xxy+a.yzz)*a.zyx);
  }
  float bandM(float s,float a,float b){
   return smoothstep(a-.3,a+.3,s)*(1.-smoothstep(b-.3,b+.3,s));
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float x=L.x,r=abs(x),m=L.y,hw=L.z,local=L.w;
   float ax=clamp(fwidth(x)*.58,.0025,3.),az=clamp(fwidth(m)*.58,.004,16.);
   float footprint=max(ax,az);
   float closeGrain=1.-smoothstep(.013,.16,footprint);
   float closeSeal=1.-smoothstep(.08,.68,footprint);
   float sunken=holes.z;
   float border=hw-r;
   vec2 roadUV=vec2(x,m);
   // The scanned aggregate is sRGB-decoded by the sampler. Its linear mean
   // is .11. World-space stone stays round even in tight bends, while binder
   // and rolling marks follow the local direction of the paver.
   vec3 noiseA=texture2D(grit,P.xz*.288).rgb,noiseB=texture2D(grit,P.xz*.026).rgb;
   vec3 roller=texture2D(grit,roadUV*vec2(.117,.0123)).rgb;
   vec3 stones=texture2D(tar,mat2(.866,.5,-.5,.866)*P.xz*.242).rgb;
   vec3 chip=texture2D(tar,mat2(.69,-.724,.724,.69)*P.xz*.106).rgb;
   float sand=texture2D(tar,roadUV*.543).g;
   float rockValue=mix(stones.r,chip.g,.22+.43*noiseB.g);
   float aggregate=clamp(rockValue-.11,-.093,.236);
   float binder=.115*(noiseB.b-.47)+.128*(roller.r-.5)+.068*(noiseA.g-.52);
   float grey=(.076+.29*aggregate+.085*(sand-.11)*closeGrain)*(1.+binder);
   float rake=(noiseA.b-.49)*.021+(noiseB.g-.52)*.045;
   // Two worn contact strips per lane, converging on the narrow local road.
   float centreRun=clamp((hw*2.-2.4)*.284,.87,1.74);
   float rut=abs(r-centreRun+.105*(roller.g-.51)+.065*(noiseB.r-.5))-.745;
   float path=(1.-smoothstep(.075,.51,abs(rut)))*(.66+.33*roller.b);
   float polish=(1.-smoothstep(.047,.235,abs(rut)))*path;
   grey*=1.-.128*path-.041*polish;

   // Irregularly spaced saw cuts and a darker bituminous bead at their edges.
   // Each rectangle stays within its cell, so a change of seed is invisible.
   float lot=floor((m+5.7)/16.3);
   vec3 rep=jpHash(lot+19.),shape=jpHash(lot+147.5);
   float px=x-(rep.y>.5?1.:-1.)*(.86+1.35*rep.z);
   float pz=mod(m+5.7,16.3)-5.1-5.8*shape.x;
   vec2 gap=abs(vec2(px+pz*(shape.z-.5)*.063,pz))+vec2(rake,.014*(noiseA.r-.5))
           -vec2(.34+.57*shape.y,.75+3.15*shape.z);
   float seam=max(gap.x,gap.y);
   float patchAA=min(.45,max(.006,gap.x>gap.y?ax:az));
   float hasPatch=step(.68,rep.x)*(1.-sunken)*smoothstep(.15,.62,border);
   float repair=hasPatch*(1.-smoothstep(-patchAA,patchAA,seam))*(1.-smoothstep(.37,2.6,footprint));
   float seal=hasPatch*paintLine(seam,.018,patchAA);
   grey*=1.-repair*(.13+.165*rep.z);
   // Paving runs, an occasional diagonal tar repair at the shoulder and
   // sandy fines between the edge stripe and concrete gutter.
   float join=paintLine(x-.12-rake,.013,ax)*(.17+.74*roller.b);
   float jointStation=mod(m+23.1,71.6)-35.8+.026*x+rake;
   float transverse=paintLine(jointStation,.026,az)*(.58+.32*noiseB.b);
   float fissure=border-(.49+.86*noiseB.g)+.23*(roller.r-.5)+.083*(noiseA.r-.5);
   float crack=paintLine(fissure,.009,ax+.004)*smoothstep(.59,.77,noiseB.r);
   float coal=closeSeal*min(1.,seal+(join+transverse+crack)*(1.-repair));
   float gritEdge=1.-smoothstep(.012,.54,border+.075*(noiseA.g-.5));
   float gutter=paintLine(border-.058-rake*.36,.018,ax)*closeSeal;
   float dust=gritEdge*(.19+.68*noiseB.g)*(.57+.71*noiseA.r);
   grey*=1.-.39*coal-.32*gutter-.17*gritEdge;
   vec3 c=vec3(.967,.985,1.)*max(.015,grey)+dust*vec3(.031,.023,.013);
   float pocket=smoothstep(.32,.81,.50*roller.g+.38*noiseB.r+.22*polish+.13*gritEdge+.10*noiseA.b);
   float wetMix=smoothstep(.02,.94,wet)*(.61+.39*pocket)*(1.-.78*sunken);
   // Relief in metres, independent of fwidth-based masks. This allows us
   // to differentiate it later without nesting screen-space derivatives.
   float relief=.0043*aggregate+.00165*(sand-.11)+.00046*(noiseA.r-.5)
               -.0047*path-.0014*polish+.00185*hasPatch*(1.-smoothstep(-.025,.025,seam))
               -.0024*(1.-smoothstep(.004,.036,abs(border-.058-rake*.36)));
   float paint=0.;
   float blemish=(.53*noiseA.r+.23*roller.g+.24*noiseA.b);
   float flaking=(1.-smoothstep(.22,.355,blemish))*(.36+.52*closeGrain);
   float wear=clamp(.891+.144*(noiseB.b-.5)+.089*(noiseA.g-.5)
                    -.091*path-.67*flaking-.42*coal+.24*aggregate,.17,.989);
   float nick=.006*closeGrain*(noiseA.b-.5+aggregate*1.5);
   if(local<.5){
    float open=x<0.?holes.x:holes.y;
    float branchless=1.-open;
    float highway=1.-smoothstep(25416.,25434.,m);
    float gravel=smoothstep(27078.,27085.,m);
    float crossing=bandM(m,12.,16.)+bandM(m,331.,335.)+bandM(m,5684.,5688.)+bandM(m,754.,758.);
    float city=bandM(m,23.,313.)+bandM(m,4358.,4432.)+bandM(m,5651.,5682.);
    float edge=border-mix(.22,.52,highway)+nick;
    float zebra=jpRepeat(x+11.55+nick,.9,.225,ax)*crossing*smoothstep(.6-ax,.6+ax,border);
    float dash=jpRepeat(m-2.55,10.,2.5,az);
    float orange=bandM(m,0.,4050.)+bandM(m,14855.,15112.);
    float junction=bandM(m,0.,14.)+bandM(m,339.,364.)+bandM(m,4440.,4473.)+bandM(m,25411.,25440.)+bandM(m,25596.,25619.)+bandM(m,27063.,27110.);
    float divider=paintLine(x+nick,.075,ax)*max(dash,max(orange,sunken));
    float split=city*smoothstep(-.01,22.,min(min(abs(m-23.),abs(m-313.)),min(abs(m-4432.),abs(m-5682.))));
    float guide=paintLine(r-.56*split+nick,.071,ax);
    float hatch=jpRepeat(m+r*1.16-.45,2.1,.22,az+ax)*(1.-smoothstep(.52*split,.58*split+.001,r));
    divider=mix(divider,max(guide,hatch),city);
    divider*=(1.-junction)*(1.-crossing)*(1.-gravel);
    float white=paintLine(edge,.075,ax)*branchless*(1.-gravel);
    float bicycle=paintLine(edge-.138,.061,ax)*branchless*highway*(1.-sunken);
    float tint=mix(.84,.12,bandM(m,4750.,14500.));
    float chevron=jpRepeat(sign(-x)*m+abs(edge-.58)*.58-.9,26.,.128,az+.58*ax)*paintLine(edge-.58,.37,ax)*highway*branchless*(1.-sunken);
    float coast=bandM(m,23368.,24755.);
    float blue=max(tint*bicycle*(1.-.88*coast),chevron*.88)*(1.-crossing);
    // Faded red high-friction transverse surfacing on the climb out of
    // Shirahama. Keep the lane divider and paint readable on top.
    float ribs=bandM(m,24014.,24186.)*jpRepeat(m,3.12,.741,az)*smoothstep(.4,.58,border);
    c=mix(c,c*vec3(1.7,.85,.73)+vec3(.044,.011,.007),ribs*wear);
    float turnGuide=bandM(m,25406.,25433.)*jpRepeat(m-.84,2.8,.76,az);
    blue=max(blue,turnGuide*paintLine(edge-.25,.116,ax)*.86);
    white=max(white,turnGuide*paintLine(edge,.095,ax));
    float stopBar=paintLine(m-328.,.18,az)+paintLine(m-5681.,.18,az)+paintLine(m-4439.,.18,az);
    vec3 pigment=vec3(.76,.762,.725)*(.81+.26*noiseA.r+.37*aggregate);
    c=mix(c,vec3(.08,.39,.74)*(.81+.31*noiseA.r),blue*wear);
    c=mix(c,mix(pigment,vec3(.91,.386,.067),orange*mix(1.,step(-.02,x),city)),divider*wear);
    paint=clamp(max(max(white,zebra),x<0.&&edge>.1?stopBar:0.),0.,1.);
    c=mix(c,pigment,paint*wear);
    c=mix(c,vec3(.34,.315,.273)*(.48+noiseA.r),gravel);
    paint=max(max(paint,blue),divider)*wear;
   }else if(local>1.5){
    c=mix(vec3(.36,.33,.284)*(.51+.66*noiseA.r),c,smoothstep(29.,43.,m));
   }else if(hw>3.05){
    paint=smoothstep(6.,10.,m)*max(paintLine(x+nick,.065,ax)*jpRepeat(m-2.5,10.,2.5,az),paintLine(border-.26+nick,.068,ax))*wear;
    c=mix(c,vec3(.64,.65,.62),paint);
   }
   c*=1.-.47*wetMix;
   float flakes=smoothstep(0.,.10,snow)*clamp((snow*1.5-.3*path-.25+.46*noiseB.g)*(1.-sunken),0.,.98);
   diffuseColor.rgb=mix(c,vec3(.86,.91,.94)*(.84+.21*noiseA.r),flakes)*(1.-.37*sunken);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float dryRough=.843+.128*(noiseA.r-.5)-.078*path-.052*polish-.105*paint-.085*coal-.043*repair;
   roughnessFactor=clamp(mix(mix(dryRough,.495-.31*pocket,wetMix),.927,flakes),.18,.97);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   // Transform the differential height into a slope on the actual graded
   // surface. The same slope follows corners and works for rear reflections.
   vec3 jpDx=-dFdx(vViewPosition),jpDy=-dFdy(vViewPosition);
   vec3 jpU=cross(jpDy,normal),jpV=cross(normal,jpDx);
   float jpDet=dot(jpDx,jpU);
   vec3 jpGradient=(jpU*dFdx(relief)+jpV*dFdy(relief))*sign(jpDet)/max(1.e-9,abs(jpDet));
   float jpSlope=1./sqrt(1.+28.*dot(jpGradient,jpGradient));
   normal=normalize(normal-jpGradient*jpSlope*(1.-.56*paint)*(1.-.83*flakes)*(1.-.75*wetMix*pocket));
  `).replace('#include <opaque_fragment>',`
   #ifndef USE_CLEARCOAT
   if(mirrorOn>.5&&wet>.02){
    vec4 projected=mirrorVP*vec4(P,1.);
    vec2 at=projected.xy/max(.0001,projected.w)*.5+.5;
    vec2 warp=(noiseA.rg-.5)*(.016-.009*pocket);
    vec3 env=texture2D(mirrorMap,clamp(at+warp,.001,.999)).rgb;
    vec2 margin=min(at,1.-at);
    float onScreen=smoothstep(.002,.064,min(margin.x,margin.y));
    float fr=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    outgoingLight=mix(outgoingLight,env,onScreen*wetMix*(1.-flakes)*(.066+.50*fr*fr*fr)*(.6+.4*pocket));
   }
   #endif
   outgoingLight+=sunken*(diffuseColor.rgb*.32+vec3(.013,.012,.010))*(.71+.29*cos(m*.52));
   #include <opaque_fragment>
  `);
  if(detailed){
   coatRoad(s,{point:'P',grain:'noiseA',lane:'path',polish:'polish+.53*coal',paint:'paint',
    pool:'pocket',water:'wetMix',frost:'flakes',cover:'sunken',
    paved:'(local>1.5?smoothstep(29.,43.,m):local<.5?1.-smoothstep(27078.,27085.,m):1.)'});
   canopyShadow(s);
  }
 };
 return mat;
}

export function pavement(scene,g,U){
 const vertices=[],indices=[],lane=[],wash=[],gaps=g.route.map(()=>[0,0,0]);
 const road=new T.Group();road.name='三陸海岸・國道 45 / 398 號';scene.add(road);
 const line=g.route,stations=g.stations;
 for(const t of g.tunnels)for(let i=t.start;i<=t.end;i++)gaps[i][2]=1;
 const mouths=[];
 for(const b of g.branches){
  const i=b.index,a=line[Math.max(i-1,0)],p=line[i],c=line[Math.min(i+1,line.length-1)],q=b.points[Math.min(2,b.points.length-1)];
  const dx=q[0]-p[0],dz=q[2]-p[2],vx=c[0]-a[0],vz=c[2]-a[2];
  const dot=dx*vx+dz*vz,cr=dz*vx-dx*vz;
  const side=cr<0?-1:1,dir=dot>0?1:-1,ang=Math.atan2(Math.abs(cr),Math.abs(dot));
  const near=stations[i],trunk=b.width>=6.4;
  const where=near+dir*Math.min(14,g.widths[i]/2/Math.max(.16,Math.tan(ang)));
  const span=Math.min(22,(b.width*.55+1.35)/Math.max(.24,Math.sin(ang)));
  mouths.push({s:where,w:span,side,b});
  for(let j=Math.max(0,i-16);j<=Math.min(i+16,line.length-1);j++){
   if(Math.abs(stations[j]-where)<span+1.0)gaps[j][side<0?0:1]=1;
   if(trunk&&Math.abs(stations[j]-near)<9)gaps[j][0]=gaps[j][1]=1;
  }
 }
 function strip(points,main,width,gravel=false){
  let start=vertices.length/3,s=0;
  for(let i=0;i<points.length;i++){
   const a=points[Math.max(i-1,0)],p=points[i],b=points[Math.min(i+1,points.length-1)];
   const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)||1;
   if(i>0)s+=Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]);
   const hw=main?g.widths[i]*.5:width*.5+.86*Math.max(0,1-s/12);
   const count=main?2:1;
   for(let k=0;k<=count;k++){
    const v=(2*k/count-1)*hw,x=p[0]-v*dz/len,z=p[2]+v*dx/len;
    const height=main?p[1]+.045:g.height(x,z)+.026;
    vertices.push(x,height,z);
    lane.push(v,s,hw,main?0:gravel?2:1);
    wash.push(...(main?gaps[i]:[0,0,0]));
    if(i&&k<count){
     const t=start+i*(count+1)+k,u=t-count-1;
     indices.push(u,u+1,t,t,u+1,t+1);
    }
   }
  }
 }
 strip(line,true,0);
 for(const b of g.branches)strip(b.points,false,b.width,b.index===g.turns.at(-1).index&&b.points[1][0]<-394);
 const mesh=new T.BufferGeometry();mesh.setIndex(indices);
 for(const [name,values,size] of [['position',vertices,3],['lane',lane,4],['wash',wash,3]])
  mesh.setAttribute(name,new T.Float32BufferAttribute(values,size));
 mesh.computeVertexNormals();
 const asphaltMesh=new T.Mesh(mesh,asphalt(U));asphaltMesh.receiveShadow=true;road.add(asphaltMesh);
 return {road,mouths};
}
