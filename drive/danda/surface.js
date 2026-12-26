import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {hash} from './grade.js';
import {begin,end,envelope} from './liufenTrack.js';
import {basinMaterial,fillBasins} from './liufenWater.js';
import {applyWear} from './roadWear.js';
import {gradePigment} from './roadGrain.js';
const {min,max,floor,sin,cos,abs}=Math;
export function attachTrail(g,buf){
 applyWear(g);
 const t=new T.DataTexture(new Uint8Array(buf),1024,1024,T.RGBAFormat);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=mobile?2:8;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
 t.generateMipmaps=true;t.needsUpdate=true;g.trailChips=t;
 g.bindTrail=(road,material,gaps)=>{
  gradePigment(material);
  g.makeTrail=kit=>makeTrail(g,kit,road,material,gaps);
 };
}
// The same cross-sections meet at chunk seams even with different longitudinal LODs.
function makeTrail(g,kit,road,material,gaps){
 const {s,w,r,at}=kit,segments=[],length=r.length-1,step=16;
 const N=mobile?16:24,C=N+3;
 const stop=(name,def)=>s[g.stops.find(([i,n])=>n===name)?.[0]]??def;
 const gate=stop('二分所',g.gravel),bend=stop('天馬彎',Infinity),six=stop('六分所',Infinity);
 const shell=new T.Group();shell.name='丹大・沖蝕路床';road.add(shell);
 for(let first=g.trailStartIndex;first<length;first+=step){
  const last=min(length,first+step);
  segments.push({first,last,mid:at((s[first]+s[last])*.5),tier:0});
 }
 const bowl=basinMaterial(material.userData.trailUniforms,g);
 // Rainwater can collect only where the elevation bench permits it. Use
 // the same horizontal projection as Liufen, with the level below the
 // hollow's floor until wet. Both share the tyre ripple position.
 const bowlApi={liufen:{patch:g.wear.patch,pools:g.wear.pools}};
 const rainBowl=basinMaterial(material.userData.trailUniforms,bowlApi);
 g.wear.splash=bowlApi.liufen.splash;
 const compile=rainBowl.onBeforeCompile;
 rainBowl.customProgramCacheKey=()=>'danda-rain-retention-1';
 rainBowl.onBeforeCompile=(s,r)=>{
  compile(s,r);
  s.vertexShader=s.vertexShader.replace('transformed.y+=.022*wet;',
    'transformed.y+=mix(-.126,.005,smoothstep(.17,.94,wet));');
  s.fragmentShader=s.fragmentShader.replace('if(depthLF<=0.', 'if(wet<.42||depthLF<=0.');
 };
 const stone=new T.MeshStandardMaterial({roughness:.91,flatShading:true,vertexColors:true});
 stone.customProgramCacheKey=()=>'danda-chips-2';
 stone.onBeforeCompile=p=>{
  p.uniforms.wet=material.userData.soilWet;
  p.uniforms.snow=material.userData.soilSnow;
  p.fragmentShader='uniform float wet,snow;\n'+p.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*wet),vec3(.77,.81,.86),snow*.84);');
 };
 // Chipped plates have a low, nearly flat cleavage plane. Angular clasts
 // build up a second shoulder around a broken central facet. Both use
 // darker embedded lower faces and a fresh light fracture at one corner.
 const dummy=new T.Object3D(),tone=new T.Color(),slate=new T.Color(0x77797a);
 const ring=[[-.92,-.34],[-.41,-.87],[.66,-.79],[1,.01],[.43,.66],[-.67,.81]];
 function fracture(angular){
  const shape=new T.BufferGeometry(),vertices=[],triangles=[],light=[];
  const stride=angular?3:2;
  for(let i=0;i<6;i++){
   const [x,z]=ring[i],j=stride*i,k=(i+1)%6*stride;
   vertices.push(x*.95,-.83,z*.90);
   light.push(.31,.29,.265);
   if(angular){
    vertices.push(x,.18+.27*sin(i*2.2),z);
    light.push(.78,.76,.73);
    vertices.push(x*(i===5?.79:.55)+.07,.81+.23*x-.21*z,z*.54+.14);
   }else vertices.push(x*(i===4?.63:.91)+.07,.64+.22*x-.09*z,z*.82);
   const shade=i===2?1.27:i===5?.82:1.04;
   light.push(shade,shade,shade*.99);
   for(let l=0;l<stride-1;l++)triangles.push(j+l,j+l+1,k+l,k+l,j+l+1,k+l+1);
   if(i>0&&i<5)triangles.push(0,j,k,stride-1,k+stride-1,j+stride-1);
  }
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shape.setAttribute('color',new T.Float32BufferAttribute(light,3));
  shape.setIndex(triangles);shape.computeVertexNormals();return shape;
 }
 const shape=fracture(false),coarse=fracture(true);
 const litter=new T.MeshStandardMaterial({roughness:.95,vertexColors:true,side:T.DoubleSide});
 // Low bunches of wiry grass take root on the crown, with stalks bundled
 // along the gravel shoulder. Use the actual micro-mesh for all root heights.
 function clumps(ground,L,m0,m1,rand,mesh){
  const pos=[],rgb=[],density=m0>47400?1.15:m0>bend&&m0<six?.24:.63;
  const n=floor((m1-m0)*(mobile?4.6:18)*density);
  const green=[0x605629,0x726337,0x857035,0x655622,0x6c662d,0x847747,0x5a5325];
  for(let k=0;k<n;k++){
   const t=rand(),m=m0+t*(m1-m0),j=t*L;
   const v=rand(),center=v<.10;
   const vigor=.34+.28*sin(m*.72)+.25*sin(m*2.14)+.23*cos(m*.23);
   if(center&&vigor<.15+rand()*.5)continue;
   let x=center?.54*sin(.234*m)+.27*sin(.076*m)+.92*(rand()-.5):(v>.55?1:-1)*(kit.half(m)-.01-rand()**2*(.58+.32*sin(.52*m)));
   if(m<gate&&kit.half(m)-abs(x)>.16||abs(g.trailCover(m,x))>.15)continue;
   const i=(x/kit.half(m)+1)*N*.5;
   const az=floor(j),ax=floor(i),u=j-az,z=i-ax;
   const v0=az*C+ax+1,lo=u+z<=1,b=lo?u:1-z,c=lo?z:1-u;
   const sample=q=>(1-b-c)*ground[(lo?v0:v0+C+1)*3+q]+b*ground[(v0+C)*3+q]+c*ground[(v0+1)*3+q];
   const X=sample(0),Y=sample(1)-.009,Z=sample(2);
   const len=(center?.016+rand()*.044:.047+rand()*.126)*(.77+.42*max(0,vigor));
   const blades=4+floor(rand()*7);
   for(let l=0;l<blades;l++){
    const th=rand()*6.283,ux=sin(th),uz=cos(th),width=.003+.009*rand();
    const x=X+ux*len*.36,y=Y,z=Z+uz*len*.36;
    const r=len*(.38+rand()*.71);
    pos.push(x-width*uz,y,z+width*ux,x+width*uz,y,z-width*ux,x+ux*r,y+len*(.42+rand()*.82),z+uz*r);
    tone.set(green[floor(rand()*green.length)]).multiplyScalar(.61+rand()*.77);
    for(const gain of [.39,.48,1.18])rgb.push(tone.r*gain,tone.g*gain,tone.b*gain);
   }
  }
  if(!pos.length)return;
  const tufts=new T.BufferGeometry();
  tufts.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  tufts.setAttribute('color',new T.Float32BufferAttribute(rgb,3));tufts.computeVertexNormals();
  const grass=new T.Mesh(tufts,litter);grass.receiveShadow=true;grass.name='路心・細草';mesh.add(grass);
 }
 const colors=[0x938e83,0x756957,0x676057,0x4e504b,0x736453,0x9f9178,0x57514b,0x938274,0x6d675d,0x605955];
 function build(a,tier){
  const {first,last}=a,focus=s[last]>begin&&s[first]<end;
  const moisture=!focus&&g.wear.pools.some(o=>o.m+5>s[first]&&o.m-5<s[last]);
  const steps=tier===1?1:focus||moisture?(mobile?9:24):mobile?6:g.forestUltra?20:14,L=(last-first)*steps;
  const size=(L+1)*C*3,points=new Float32Array(size),layout=new Float32Array(size),wash=new Float32Array(size);
  const lane=new Float32Array(size/3*4),tri=new Uint16Array(L*(C-1)*6);
  const info=[0,0,0,0];
  let k=0;
  for(let j=0;j<=L;j++){
   const ix=first+floor(j/steps),i=min(ix,length-1),f=ix===length?1:(j%steps)/steps;
   const m=s[i]+f*(s[i+1]-s[i]),hw=(w[i]+f*(w[i+1]-w[i]))*.5;
   const axis=at(m),side=at(m,1).sub(axis),sample=g.trailRow(m),site=g.wear.context(m);
   for(let q=0;q<C;q++){
    const skirt=q===0||q===C-1;
    const edge=q===0?-1:1;
    const delta=.69+.095*sin(m*2.124+edge)+.134*sin(m*1.24)+.18*sin(m*.73+edge);
    const x=skirt?edge*(hw+delta):hw*((q-1)*2/N-1);
    const X=axis.x+side.x*x,Z=axis.z+side.z*x;
    const v=(j*C+q),p=3*v,b=4*v;
    const h=sample(x,info);
    points[p]=X;points[p+2]=Z;
    // Sink only the outermost lip. Feather the last 50–90 cm into the
    // actual triangulated terrain, blending away the straight vertical step.
    const taper=min(1,max(0,1-(hw-abs(x))/(.71+.18*sin(m*.64+x))));
    const top=axis.y+.045+h;
    const endFade=max(0,1-(s[length]-m)/6);
    const apron=taper||endFade?g.earth(X,Z):top;
    points[p+1]=skirt?max(axis.y-.85,min(axis.y+.06,apron-.071)):
      top+taper*taper*max(-.136,min(.068,apron+.018-top));
    if(endFade)points[p+1]+=(apron-.043-points[p+1])*endFade**3;
    // Trail meshes use a signed material coverage in layoutTW.z: the
    // shared smooth road still stores positive mileage and layoutTW.x ≤ 16.
    layout[p]=16+max(0,info[3]);layout[p+1]=h;layout[p+2]=min(0,info[3]);
    lane[b]=x;lane[b+1]=m;lane[b+2]=hw;
    lane[b+3]=-site.focus*(1+max(site.rubble,site.gravel));
    wash[p]=info[0];wash[p+1]=info[1];wash[p+2]=gaps[i][2]*(1-f)+gaps[i+1][2]*f;
    if(j&&q!==C-1){
     const u=v-C;
     tri[k++]=u;tri[k++]=u+1;tri[k++]=v;tri[k++]=v;tri[k++]=u+1;tri[k++]=v+1;
    }
   }
  }
  const geo=new T.BufferGeometry();geo.setIndex(new T.BufferAttribute(tri,1));
  for(const [name,v,n] of [['position',points,3],['lane',lane,4],['layoutTW',layout,3],['wash',wash,3]])
   geo.setAttribute(name,new T.BufferAttribute(v,n));
  geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;
  mesh.name='丹大・自然路床 '+first;
  if(tier===2){
   let seed=first*12834+7731;
   const rand=()=>hash(seed++),randLocal=b=>hash(first*5104+b)**3;
   const m0=s[first],m1=s[last],steep=m0>=bend&&m0<six;
   if(focus)fillBasins(bowl,g,m0,m1,mesh,points,lane,tri);
   if(moisture){
    fillBasins(rainBowl,bowlApi,m0,m1,mesh,points,lane,tri);
    const water=mesh.children.at(-1);
    if(water?.material===rainBowl)water.name='丹大・雨後窪地';
   }
   const station=g.wear.context((m0+m1)*.5);
   const loads=max(station.rubble,station.gravel);
   const copies=Math.ceil((m1-m0)*(focus?(mobile?39:170):mobile?28:steep?153:102+51*loads));
   const chips=new T.InstancedMesh(shape,stone,copies);
   const chunks=mobile||focus?null:new T.InstancedMesh(coarse,stone,Math.ceil(copies/3));
   let actual=0,tall=0;
   for(let b=0;b<copies;b++){
    const u=rand()*L,j=floor(u),fx=u-j;
    let q=rand();
    if(b%6===0)q=(rand()<.5?.012:.79)+rand()*.198;
    const i=min(N-1,floor(q*N)),fz=q*N-i;
    const v=j*C+1+i;
    const triFirst=fx+fz<=1;
    const v0=triFirst?v:v+1+C,v1=v+C,v2=v+1;
    const w1=triFirst?fx:1-fz,w2=triFirst?fz:1-fx,w0=1-w1-w2;
    const val=d=>points[v0*3+d]*w0+points[v1*3+d]*w1+points[v2*3+d]*w2;
    const mud=layout[v0*3]-16,loose=-layout[v0*3+2],edge=abs(2*q-1);
    if(rand()<.93*mud||rand()>(steep?.84:.54)+.52*loose||wash[v0*3+2]>.2&&rand()<.67)continue;
    const m=lane[v0*4+1],rim=max(0,min(1,(edge-.72)*4));
    const strong=focus?envelope(m):0;
    if(strong&&m>35274&&m<35321&&rand()>.17+.38*rim)continue;
    const dust=m<gate?max(rim,min(1,loose*2.15+wash[v0*3])):1;
    if(rand()>(.045+.955*dust)*(1-.59*wash[v0*3+1]))continue;
    // Clusters of fractured plates follow the existing slope-load field.
    // Leave the pressed part of each wheel track clear. Visual aggregate,
    // with no new blocking rocks, no random route events.
    const packed=wash[v0*3+1],strip=lane[v0*4];
    const band=max(0,.43+.31*sin(m*.77+strip*1.85)+.28*cos(.32*m-strip*3.74));
    const crumbled=min(1,2*loose+.49*rim+.44*(steep?1:0))*dust*(1-.84*packed);
    const uphill=max(0,min(1,.45+strip*station.p.cross*.56));
    const flow=station.focus*loads*(.16+.74*uphill+.35*station.corner)*min(1,.12+rim+.48*loose);
    const bedLoad=(strong+flow)*(.31+.69*band)*(.23+.76*rim+.46*loose)*(1-packed*.73)*(1-mud);
    const size=bedLoad*.095*randLocal(b)+(1+bedLoad*.44)*(.009+.018*rand()+rand()**3*(.028+.025*rim+.024*loose+.058*crumbled*band))*(.26+.74*dust);
    const height=size*(steep?.175+.24*rand():.24+.30*rand())*(1-.19*station.focus*loads);
    const chipped=chunks&&b%3===0&&size>.024&&packed<.72&&flow+loose+.7*rim>.14;
    const rise=chipped?height*1.36:height;
    dummy.position.set(val(0),val(1)-rise*.10,val(2));
    dummy.scale.set(size,rise,size*(.41+.55*rand()));
    dummy.rotation.set((rand()-.5)*.27,rand()*6.283,(rand()-.5)*.36);dummy.updateMatrix();
    const item=chipped?chunks:chips,slot=chipped?tall++:actual++;
    item.setMatrixAt(slot,dummy.matrix);
    tone.set(colors[floor(rand()*colors.length)]);
    if(steep)tone.lerp(slate,.65-strong*.26);
    else tone.lerp(slate,(.12+.37*loads)*station.focus);
    if(strong)tone.multiplyScalar(.81+.44*hash(b+9190));
    tone.multiplyScalar((.50+.82*rand())*(1+.16*loose-.69*mud));
    item.setColorAt(slot,tone);
   }
   chips.count=actual;chips.name='片岩・崩積碎石';chips.castShadow=!mobile;
   chips.receiveShadow=true;chips.computeBoundingSphere();mesh.add(chips);
   if(chunks&&tall){
    chunks.count=tall;chunks.name='風化碎屑・角礫';
    chunks.castShadow=chunks.receiveShadow=true;chunks.computeBoundingSphere();mesh.add(chunks);
   }else chunks?.dispose();
   if(!kit.bore[first]&&!kit.bore[last]&&(m1<35258||m0>35322))clumps(points,L,m0,m1,rand,mesh);
  }
  return mesh;
 }
 let x0=Infinity,z0=Infinity;
 return cam=>{
  const p=cam.position;
  if((p.x-x0)**2+(p.z-z0)**2<5**2)return;
  x0=p.x;z0=p.z;
  for(const a of segments){
   const d=a.mid.distanceToSquared(p);
   const tier=d<(a.tier===2?(mobile?112:185):(mobile?86:157))**2?2:d<(mobile?760:3100)**2?1:0;
   if(tier===a.tier)continue;
   if(a.mesh){shell.remove(a.mesh);a.mesh.geometry.dispose();for(const m of a.mesh.children){if(m.isInstancedMesh)m.dispose();else m.geometry.dispose()}a.mesh=null}
   a.tier=tier;
   if(tier){a.mesh=build(a,tier);shell.add(a.mesh)}
  }
 };
}
