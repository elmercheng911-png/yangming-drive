import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';

// Each cut is a continuous strip between the road shoulder and the sampled
// valley slope. Station and world-space bedding coordinates also drive the
// small fracture normals, so a new sector never changes the geology.
const {min,max,floor,abs,sin,cos,imul}=Math;
function hash(j){
 let h=imul(j^0x1849a4d1,0x7feb352d);
 h=imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
const clamp=x=>max(0,min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
function noise(t){
 const j=floor(t);
 return mix(hash(j),hash(j+1),smooth(t-j));
}
function material(U,bend,six,chipsMap,sky){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.91});
 mat.customProgramCacheKey=()=>'danda-bedding-3';
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,U);
  shader.uniforms.cutRange={value:new T.Vector2(bend,six)};
  shader.uniforms.cutDebris={value:chipsMap};shader.uniforms.rockClimate={value:sky};
  shader.vertexShader='attribute vec4 bed;varying vec4 cutB;varying vec3 cutPos;varying float cutUp;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   cutPos=position;cutB=bed;cutUp=normal.y;
  `);
  shader.fragmentShader=`
   varying vec4 cutB;
   varying vec3 cutPos;
   varying float cutUp;
   uniform sampler2D rockMap,grit,billow,cutDebris,rockClimate;
   uniform float wet,snow;
   uniform vec2 cutRange;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 faceUV=vec2(cutB.x+.23*cutPos.y,cutPos.y+.58*cutB.y);
   float folded=cutPos.y+.235*cutPos.x-.16*cutPos.z;
   vec2 layerUV=vec2(cutB.x+.12*folded,folded+.33*cutB.y);
   vec3 bloom=texture2D(billow,faceUV*.042).rgb;
   vec3 erode=texture2D(grit,faceUV*.133).rgb;
   vec3 grains=texture2D(grit,faceUV*.72).rgb;
   vec3 chips=texture2D(rockMap,layerUV*vec2(.103,.163)+.047*bloom.rg).rgb;
   vec3 shale=texture2D(rockMap,faceUV*vec2(.039,.061)).rgb;
   float drainage=texture2D(grit,faceUV*vec2(.061,.008)).r;
   float broken=smoothstep(cutRange.x-930.,cutRange.x+65.,cutB.x)*(1.-smoothstep(cutRange.y-2380.,cutRange.y,cutB.x));
   float sheet=folded+1.7*bloom.g+.34*erode.b+.082*grains.g+.07*chips.r;
   float detail=1.-smoothstep(.013,.123,fwidth(sheet));
   float fold1=fract(sheet*1.69);
   float fold2=fract(sheet*6.2+.21*chips.g);
   float joint=abs(fract(cutB.x*.299+.31*cutPos.y+bloom.r+.31*erode.r)-.5);
   float seam=(1.-smoothstep(.012,.079,abs(fold1-.50))) * (.46+.54*erode.g);
   float hair=(1.-smoothstep(.05,.21,abs(fold2-.5)))*detail;
   float split=(1.-smoothstep(.009,.044,joint))*smoothstep(.22,.66,bloom.b);
   float cutAO=clamp(cutB.w,.26,1.);
   float rust=smoothstep(.36,.74,.38*bloom.r+.43*drainage+.19*erode.g+.24*shale.r);
   float ground=clamp(cutB.z-.17+.29*erode.g+.24*(bloom.b-.5),0.,1.);
   float cap=smoothstep(.31,.83,cutUp);
   vec3 mineral=mix(vec3(.115,.122,.126),vec3(.212,.164,.107),rust);
   mineral*=.39+.37*erode.g+.41*grains.b+1.19*chips.rgb+.72*shale.b;
   // A compressed flake field oriented along the strata. The two directions
   // and staggered scales break up the long continuous wall at grazing angles.
   vec2 stratum=vec2(cutB.x+.25*cutB.y,folded+.37*cutB.y+.4*bloom.g+.095*erode.g);
   vec4 flakesCut=texture2D(cutDebris,stratum*vec2(.12,.319));
   vec4 scalesCut=texture2D(cutDebris,mat2(.291,-.184,.199,.48)*stratum);
   float jointFine=1.-smoothstep(.14,.44,.64*flakesCut.r+.36*scalesCut.r);
   float darkStone=(.034+.053*shale.g+.035*grains.b+.028*flakesCut.r+.027*scalesCut.g);
   darkStone*=1.+.63*(flakesCut.g-.5)-.41*jointFine+.24*(erode.g-.5);
   mineral=mix(mineral,darkStone*vec3(.94,.96,.98),broken*.95);
   mineral*=1.-(.19+.16*detail)*seam-.16*hair-.32*split;
   mineral*=1.+(flakesCut.g-.49)*detail*(.35+.22*broken);
   vec3 soil=mix(vec3(.052,.035,.022),vec3(.181,.113,.055),.47*bloom.g+.36*erode.r+.37*chips.g);
   soil*=.17+.62*grains.b+.47*erode.g+.58*shale.r+.41*chips.g;
   vec3 bedColor=mix(mineral,soil,ground*(1.-.82*broken));
   bedColor*=1.-broken*.17*(1.-smoothstep(.32,1.28,cutB.y));
   float lichen=smoothstep(.51,.79,.32*erode.r+.18*grains.g+.22*bloom.r+.28*drainage+.19*cap);
   bedColor=mix(bedColor,mix(vec3(.026,.037,.011),vec3(.098,.087,.029),grains.g),lichen*(.41+.47*ground));
   float damp=clamp(.07*drainage+wet*(.19+.64*drainage+.19*bloom.b+.12*seam+.14*cap),0.,1.);
   vec4 cutField=texture2D(rockClimate,(cutPos.xz+vec2(14090.,7210.))/vec2(28160.,11520.));
   vec2 bUV=vec2(cutB.x+.09*cutPos.y,cutPos.y+cutB.y*.43);
   vec3 macro=texture2D(billow,bUV*vec2(.094,.172)+.08*erode.rg).rgb;
   vec3 spall=texture2D(rockMap,bUV*vec2(.32,.82)+.073*macro.br).rgb;
   vec3 dust=texture2D(grit,bUV*3.24+spall.rg*.071).rgb;
   float sheltered=clamp(.33+.83*cutField.g+.41*cutField.b-.39*cutField.r,0.,1.);
   float cleft=1.-smoothstep(.021,.125,abs(fract(sheet*.72+macro.r*.56+.204*erode.g)-.5));
   float vertical=texture2D(billow,bUV*vec2(.71,.098)+.043*erode.gb).g;
   float runnels=smoothstep(.41,.70,.69*vertical+.21*bloom.g+.27*macro.b+.17*(sheltered-.5));
   float flecks=smoothstep(.26,.74,.54*spall.g+.46*dust.b+.27*(macro.g-.41));
   float mossCover=smoothstep(.40,.72,.26*macro.g+.39*drainage+.19*spall.r+.24*ground+.18*runnels+.06*dust.b+.23*sheltered-.23-.14*broken);
   vec3 oxide=mix(vec3(.041,.033,.025),vec3(.21,.133,.065),flecks);
   vec3 mossBed=mix(vec3(.017,.024,.006),vec3(.091,.107,.034),.31*flecks+.36*macro.b+.38*dust.g);
   bedColor*=.54+.47*flecks+.36*macro.r+.19*dust.g-.22*cleft-.16*runnels;
   bedColor=mix(bedColor,oxide,.27*ground*runnels);
   bedColor=mix(bedColor,mossBed,mossCover*.79);
   damp=clamp(damp+.20*sheltered*runnels+.26*wet*runnels,0.,1.);
   bedColor*=1.-.49*damp-.21*sheltered;
   float broadSeam=1.-smoothstep(.012,.092,abs(fract(.89*folded+.97*bloom.r+.22*erode.g+.05*grains.g)-.57));
   bedColor*=.84+.32*spall.g+.18*macro.r-.23*broadSeam;
   float powder=snow*cap*(.54+.37*grains.g);
   diffuseColor.rgb=mix(bedColor,vec3(.69,.74,.81),powder)*cutAO;
   float relief=(-.013*broadSeam+.022*spall.g+.008*dust.g+.02*flecks+.024*mossCover-.016*cleft+.031*shale.g+.024*chips.g+.012*erode.b+.0024*grains.r-.012*seam-.009*split+
     detail*(.006*flakesCut.r-.003*hair+.007*broken*(scalesCut.r-jointFine)))*(1.-.61*ground*(1.-broken));
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(.926-.47*damp+.041*ground,.954,powder);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 dxBed=-dFdx(vViewPosition),dyBed=-dFdy(vViewPosition);
   vec3 txBed=cross(dyBed,normal),tyBed=cross(normal,dxBed);
   float detBed=dot(dxBed,txBed);
   vec3 gradBed=(txBed*dFdx(relief)+tyBed*dFdy(relief))*sign(detBed)/max(abs(detBed),1.e-8);
   normal=normalize(normal-gradBed*inversesqrt(1.+4.6*dot(gradBed,gradBed)));
  `);
 };
 return mat;
}
export function rockface(group,g,U,kit){
 const {at,r,s,w,bore,span,holes}=kit;
 const root=new T.Group();root.name='丹大・林道路塹、岩層與崩積坡';group.add(root);
 const stop=name=>s[g.stops.find(([,n])=>name===n)?.[0]]??s.at(-1);
 const bend=stop('天馬彎'),six=stop('六分所');
 const segments=[],face=material(U,bend,six,g.trailChips,g.forestSlopeMap);
 const stride=36,step=mobile?4:g.forestUltra?15:9,layers=mobile?8:g.forestUltra?32:16;
 const clear=new Uint8Array(r.length);
 // Keep the station buildings, temple steps and open pass clear of fill.
 for(const [x,z,radius] of [[-9392,-2494,31],[-7451,11,25],[795,572,56],[2718,-47,23],[2968,-2850,80],[7155,-1467,38],[9701,-138,42],[9716,-42,28]]){
  for(let i=0;i<r.length;i++)if((r[i][0]-x)**2+(r[i][2]-z)**2<radius*radius)clear[i]=3;
 }
 for(let i=0;i<r.length;i++){
  if(bore[i]||span[i]||s[i]<g.gravel+4||s[i]>67030)clear[i]=3;
  clear[i]|=holes[i];
 }
 // Shallow branches can graze the main trail well past their nominal mouth.
 for(const b of g.branches){
  const d=kit.s[b.index];if(d<g.gravel)continue;
  for(let i=max(0,b.index-50);i<min(r.length,b.index+51);i++){
   const lim=(b.width*.5+w[i]*.5+7.5)**2;
   if(b.points.some(p=>(r[i][0]-p[0])**2+(r[i][2]-p[2])**2<lim))clear[i]=3;
  }
 }
 for(let i=kit.index(g.gravel);i<r.length-1;i+=stride){
  const end=min(i+stride,r.length-1);
  segments.push({i,end,center:r[(i+end)>>1]});
 }
 // A terrain measurement per station is shared across its interpolated
 // cross-sections. The outer mantle returns below the unmodified terrain.
 const cache=[[],[]];
 function anchor(i,side){
  const array=cache[side>0?1:0];
  if(array[i])return array[i];
  const m=s[i],half=w[i]*.5,eye=r[i],y=eye[1];
  if(clear[i]&(side>0?2:1))return array[i]=[0,0];
  const rise=d=>{const p=at(m,(half+d)*side);return g.earth(p.x,p.z)-y};
  const far=rise(6.25),close=rise(3.6);
  const tilt=.58*far+.42*close;
  const active=smooth((tilt-.58)/1.3);
  if(active<=.01)return array[i]=[0,0];
  const h=max(.42,min(7.9,max(far,close),tilt*(1.02+.18*noise(m*.046+59))));
  return array[i]=[active,h];
 }
 function build(cell){
  const pos=[],bed=[],faces=[];
  const tri=(a,b,c,flip=false)=>flip?faces.push(a,c,b):faces.push(a,b,c);
  for(const side of [-1,1]){
   let last=-1;
   for(let k=cell.i*step;k<=cell.end*step;k++){
    const i=min(floor(k/step),r.length-2),t=k/step-i;
    const a=anchor(i,side),b=anchor(i+1,side);
    const strength=mix(a[0],b[0],smooth(t)),height=mix(a[1],b[1],t);
    if(strength<.008&&last<0)continue;
    const m=mix(s[i],s[i+1],t),hw=mix(w[i],w[i+1],t)*.5,road=at(m);
    const x=road.x,z=road.z,base=road.y;
    const flip=side<0;
    const extension=at(m,side),dx=extension.x-x,dz=extension.z-z;
    const crest=clamp((height-.65)/3.5),weak=1-crest;
    const tone=noise(m*.043+18),fault=noise(m*.48-.26);
    const broken=smooth((m-bend+930)/995)*smooth((six-m)/2380);
    const exposed=crest*(.64+.23*broken)+.31*tone;
    const toe=.23+.49*noise(m*.085+5)+.12*fault;
    const lip=toe+.56+.62*noise(m*.116+6)+.12*fault;
    const toeRise=.092+.33*crest+.24*noise(m*.62);
    const cap=min(4.32,lip+height*(.31+.147*noise(m*.12))+.38);
    const tail=cap+1.43;
    const yTail=g.earth(x+dx*(hw+tail),z+dz*(hw+tail))-base-.55;
    const off=pos.length/3;
    let rng=imul(k+31,1398269)+side;
    const rand=()=>{rng=imul(1664525,rng)+1013904223|0;return (rng>>>0)/4294967296};
    for(let j=0;j<=layers;j++){
     const f=j/layers;
     const foot=f<=.25,top=f>.8125;
     const u=clamp((f-.25)/.5625),v=clamp((f-.8125)/.1875);
     let d=foot?mix(toe,lip,f*4):top?mix(cap,tail,v):mix(lip,cap,u);
     let h=foot?mix(-.59,toeRise,f*4):top?mix(height,yTail,v):mix(toeRise,height,u);
     const fold=(base+h)+.235*x-.16*z+.41*sin(.41*m)+.27*sin(m*.72);
     const slip=noise(fold*1.67),erode=noise(fold*.51+91);
     const notch=sin(fold*8.7+.31*fault);
     const detail=(.34+.53*crest)*smooth(f*5)*(1-smooth((f-.8)*5));
     const pocket=clamp((.66-fault)*2)*(.3+.7*erode);
     const shelf=.185*(slip-.5)+.29*(erode-.5)+.054*notch+.13*pocket;
     // Bound each perturbation to less than half the local grid spacing.
     // This prevents folded triangles and pitch-black holes on low cuts.
     const reliefSpan=foot?(lip-toe)*4/layers:top?(tail-cap)/(.1875*layers):(cap-lip)/(.5625*layers);
     const riseSpan=foot?(toeRise+.59)*4/layers:top?abs(yTail-height)/(.1875*layers):(height-toeRise)/(.5625*layers);
     let displacement=detail*(shelf+.04*(rand()-.5));
     // Uneven thin overhangs in the existing uphill cut. Relief fades to zero
     // at the crest and toe, and never extends across the road boundary.
     const cleavage=fold*2.63+.48*noise(m*.17);
     const ridge=cleavage-floor(cleavage);
     displacement+=broken*detail*.066*(ridge-.5)*smooth(u*5)*(1.-smooth((u-.77)*4.36));
     // Fold the existing continuous surface along slanted bedding.
     // Both axes move along a shared normal. Never place a freestanding
     // slab in front of the surface or narrow the wheel corridor.
     const band=fold*(.92-.25*broken)+noise(m*.37+h*.26)*.71+noise(m*.18+h*1.08)*.38;
     const bound=band-floor(band),stair=smooth(bound*1.35)-smooth((bound-.76)*4.17);
     const rib=(stair-.45)*(.12+.25*noise(m*.8+31)+broken*.14);
     const ridgeFoot=smooth((f-.18)*6)*smooth((.935-f)*6);
     const weathered=.7*noise(m*2.15+h*.44+13.3)+.3*noise(h*3.8-m*.67);
     const shear=ridgeFoot*(rib+.31*(weathered-.5)+.31*(noise(h*1.7+m*.28)-.5))*(.43+.64*crest);
     d=max(.22,d+max(-.40*reliefSpan,min(.40*reliefSpan,displacement))-shear);
     h+=min(.12,riseSpan*.38)*detail*(.39*notch+.27*(rand()-.5)+.62*(erode-.5));
     // Where the slope or geology disappears the geometry dips back into
     // the ground instead of leaving a visible end cap.
     const joins=last<0&&k!==cell.i*step?0:strength;
     h=mix(-.54-.25*d,h+shear*.27,joins);
     const longitudinal=.043*detail*(rand()-.5);
     const worldD=hw+max(.15,d);
     pos.push(x+dx*worldD-dz*longitudinal,base+h,z+dz*worldD+dx*longitudinal);
     const weather=clamp(.82-exposed+.28*weak+.33*(fault-.5)+.44*Number(foot)+.6*v-.3*u*(1-v));
     const ao=clamp(.88-.21*pocket-.46*shelf+.1*slip-.33*(1-smooth(f*5)));
     bed.push(m+longitudinal*side,d,weather,ao);
     if(j&&last>=0){
      const l=last+j-1,c=off+j-1;
      if((k^j)&1){tri(l,l+1,c,flip);tri(l+1,c+1,c,flip)}
      else{tri(l,l+1,c+1,flip);tri(l,c+1,c,flip)}
     }
    }
    last=strength<.008?-1:off;
    if(strength<.68||k===cell.end*step||mobile&&k%2===0)continue;
    // Flat angular slabs shed from the bedding plane. Each rests partly
    // buried in the same toe triangle strip, with its sharp side exposed.
    const count=rand()<.61*crest+.22+.22*broken?(mobile?1:2+floor(2.8*broken)):0;
    for(let n=0;n<count;n++){
     const shift=rand()*.34-.17,scale=.055+.13*rand()**1.85;
     const D=hw+toe+.2+(lip-toe-.21)*rand(),depth=min(D-hw-.12,.67*scale);
     const H=scale*(.27+.29*rand())*(1.-.48*broken);
     // Sink the foot into whichever surface is higher, the DEM or the
     // generated face. Partly eroded cuts fall below their original toe.
     let edge=off;
     while(edge<off+layers/4-1&&bed[4*(edge+1)+1]<D-hw)edge++;
     const u=clamp((D-hw-bed[edge*4+1])/max(.01,bed[edge*4+5]-bed[edge*4+1]));
     const shoulder=mix(pos[edge*3+1],pos[edge*3+4],u);
     const floorY=g.earth(x+dx*D-dz*shift,z+dz*D+dx*shift);
     const hm=max(floorY,shoulder)-base-.022;
     const center=pos.length/3,tilt=(rand()-.48)*.61,angle=rand()*Math.PI;
     const tint=.14+rand()*.47;
     const cv=(along,across,y,ao)=>{
      pos.push(x+dx*(D+across)-dz*(shift+along),base+hm+y+along*tilt,z+dz*(D+across)+dx*(shift+along));
      bed.push(m+(shift+along)*side,D+across-hw,tint,ao);
     };
     cv(0,0,H,1);
     for(let b=0;b<6;b++){
      const th=angle+b*Math.PI/3+(rand()-.5)*.36,scaleK=.82+.35*rand();
      const along=scale*scaleK*cos(th),across=depth*scaleK*sin(th);
      cv(along,across,H*(.48+.32*rand()),.88);
      cv(along*.76,across*.85,-.055-H,.4);
     }
     for(let b=0;b<6;b++){
      const n=center+1+2*b,l=center+1+2*((b+1)%6);
      tri(center,n,l);tri(n,n+1,l);tri(l,n+1,l+1);
     }
    }
   }
  }
  if(!faces.length)return;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('bed',new T.Float32BufferAttribute(bed,4));
  geo.setIndex(faces);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=cell.mesh=new T.Mesh(geo,face);
  mesh.receiveShadow=true;mesh.castShadow=!mobile;
  mesh.name='路塹・'+Math.round(s[cell.i]);root.add(mesh);
 }
 let lastX=Infinity,lastZ=Infinity;
 return cam=>{
  const {x,z}=cam.position;
  if((x-lastX)**2+(z-lastZ)**2<10**2)return;
  lastX=x;lastZ=z;
  for(const cell of segments){
   const d=(x-cell.center[0])**2+(z-cell.center[2])**2;
   if(d<(mobile?252:503)**2){
    if(!cell.active){build(cell);cell.active=true}
    if(cell.mesh){cell.mesh.visible=true;cell.mesh.castShadow=!mobile&&d<234**2}
   }else if(cell.active){
    if(cell.mesh)cell.mesh.visible=false;
    if(d>(mobile?432:765)**2){
     if(cell.mesh){cell.mesh.geometry.dispose();root.remove(cell.mesh);cell.mesh=null}
     cell.active=false;
    }
   }
  }
 };
}
