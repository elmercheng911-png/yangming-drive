import * as T from '../vendor/three.module.min.js';
import {materials,tree,grove,bamboo,scrub,fern,tussock,blades,random,mottling,cover,palette,helmetForest} from './forest-plants.js';
import {growingSpace,opening,fields} from './forest-space.js';
import {hillside,coppice,forestFloor,conifer,palm} from './avenue.js';
import {ridgeBamboo,jingshanPlanting} from './forest-jingshan.js';
import {valleyTypes,valleyPlanting} from './forest-valley.js';
import {ridgePlanting,ridgeTypes} from './forest-zhonghu.js';
import {craterCover} from './ridgeCover.js';
import {uplandSurface} from './forest-upland.js';
import {addEasternSectors,eastPlanting} from './forest-east.js';

const {sin,cos,sqrt,abs,min,max,floor,imul,PI}=Math,TAU=PI*2;
const clamp=x=>max(0,min(x,1));
const fade=x=>{x=clamp(x);return x*x*(3-2*x)};
import {mobile} from '../mobile.js';
const usableQ=q=>mobile||q===0?0:q===2?2:1;
const gapSafety=.26;
const terrainCondition=(x,y,z)=>fade((y-625+48*sin(x*.021+z*.013)+27*cos(z*.031))/145);
const hash=(a,b)=>imul(73856093,a)^imul(19349663,b)^0xda71;
const cellKey=(x,z)=>x*16384+z;

// Instance matrices are filled directly into stable backing buffers. The stem
// and every leaf on that stem share one transform and one upload.
function batch(group,shapes,capacity,name,material,wood,shadow,casts=false,solidDepth=null){
 const leaf=new T.InstancedMesh(shapes[0],material,capacity);
 const bark=shapes[1]?new T.InstancedMesh(shapes[1],wood,0):null;
 leaf.name=name;leaf.count=0;
 const matrix=leaf.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const colour=leaf.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
 const A=matrix.array,C=colour.array;
 if(shadow)leaf.customDepthMaterial=shadow;
 if(bark){
  bark.instanceMatrix=matrix;bark.name=name+' · 樹幹';
  if(solidDepth)bark.customDepthMaterial=solidDepth;
 }
 const objects=bark?[leaf,bark]:[leaf];
 for(const obj of objects){
  obj.castShadow=casts;obj.receiveShadow=true;
  obj.boundingSphere=new T.Sphere();obj.visible=false;group.add(obj);
 }
 let n=0;
 function write(x,y,z,w,h,a,r,g,b){
  if(n>=capacity)return;
  const s=sin(a)*w,c=cos(a)*w,k=n*16,j=n*3;
  A[k]=c;A[k+2]=-s;A[k+5]=h;A[k+8]=s;A[k+10]=c;
  A[k+12]=x;A[k+13]=y;A[k+14]=z;A[k+15]=1;
  C[j]=r;C[j+1]=g;C[j+2]=b;
  n++;
 }
 function commit(x,y,z,radius,shadows=true){
  for(const o of objects){
   o.count=n;o.visible=n>0;o.castShadow=casts&&shadows;
   o.boundingSphere.center.set(x,y,z);o.boundingSphere.radius=radius;
  }
  if(n){
   matrix.clearUpdateRanges();matrix.addUpdateRange(0,16*n);matrix.needsUpdate=true;
   colour.clearUpdateRanges();colour.addUpdateRange(0,3*n);colour.needsUpdate=true;
  }
  n=0;
 }
 return {write,commit,hide(){for(const o of objects)o.visible=false},leaf,bark};
}

// The remote crowns are stable in world space. A tile owns only one draw
// call. Evicted InstancedMeshes are filled again on demand. No allocation
// occurs in this layer when a camera stays inside its present 14 m region.
function horizon(group,sample,ground,mat){
 const N=mobile?18:helmetForest?30:26,pitch=mobile?8:helmetForest?5.2:6,side=N*pitch;
 const shapes=[grove(307,false),grove(308,false),grove(309,false)];
 const radii=shapes.map(radiusOf);
 const active=new Map(),spare=[];
 let oldX=Infinity,oldZ=Infinity,oldQ=0;
 function generate(i,j,id){
  const k=(hash(i,j)>>>0)%3,cell=spare.pop()||batch(group,shapes[k],N*N,'山稜 · 遠林',
    mat.leaf,mat.wood,helmetForest?mat.depth:null);
  cell.leaf.geometry=shapes[k][0];
  const r=random(hash(i,j)),x0=side*i,z0=side*j;
  let y0=Infinity,y1=-Infinity;
  for(let u=0;u<N;u++)for(let v=0;v<N;v++){
   const x=x0+(u+r())*pitch,z=z0+(v+r())*pitch;
   // Open arrow-bamboo slopes and ravine seen over the bridge.
   if(x> -3940&&x< -2575&&z> -2370&&z< -1390){
    const opening=((x+3358)/440)**2+((z+1780)/413)**2;
    if(opening<.69||opening<1.2&&cover(x*.026,z*.026)<.71||
       x> -3288&&z< -2020||x< -3670&&z< -1790&&z> -2030&&cover(x*.031,z*.031)<.68)continue;
   }
   const site=sample(x,z);if(!site||site.edge<max(site.tree,12.7)||site.gap<3.5)continue;
   const a=x+16*sin(z*.037+x*.017),b=z+14*sin(x*.044);
   const density=.67*cover(a*.021,b*.021)+.33*cover(z*.083,x*.083);
   if(r()>clamp(.26+1.07*density))continue;
   const y=ground(x,z);
   if(!Number.isFinite(y)||y<1.8)continue;
   const upland=x>-4520&&x< -560&&z< -635&&z> -3730&&y>514;
   const shelter=upland?cover(a*.011+5.3,b*.013-2.86):0;
   const screen=upland&&((x+1809)**2+(z+1000)**2<211**2||
    (x+2325)**2+(z+1968)**2<158**2||(x+3573)**2+(z+1818)**2<270**2);
   const alpine=upland?fade((y-625+129*(.5-shelter))/171):terrainCondition(x,y,z),low=1-fade((y-6)*.021);
   if(r()<max(alpine*(upland?(screen?.69:1.05)-.42*shelter:.73+.27*cover(x*.033,z*.022)),low*.77))continue;
   const age=cover(a*.036+9,b*.036-4),hue=cover(x*.029+35,z*.029);
   const shade=.53+.56*cover(b*.013-5,a*.013+10)+.19*cover(z*.055,x*.055);
   const w=min((min(site.edge,site.gap)-gapSafety)/radii[k],(.76+.72*r())*(.82+.81*age));
   const h=(.58+.59*r())*(.58+.64*age+.26*density)*(1-(screen?.17:.46)*alpine);
   const l=shade*(.58+.34*r())*(.84+.19*mottling(x,z));
   if(helmetForest)cell.write(x,y-.58,z,w,min(h,w*1.07),r()*TAU,l*(.81+.41*hue),l*(.81+.21*r()),l*(1.01-.28*hue));
   else cell.write(x,y-(upland?.74:.27),z,w,h,r()*TAU,l*(.73+.3*hue+.12*alpine),l*(.79+.23*r()),l*(1.49-.47*hue));
   y0=min(y0,y);y1=max(y1,y);
  }
  const x=x0+side/2,z=z0+side/2;
  if(!Number.isFinite(y0))y0=y1=0;
  cell.commit(x,(y0+y1)/2+6,z,sqrt(side*side*.5+((y1-y0)*.5)**2)+24);
  cell.u=x;cell.v=z;active.set(id,cell);
 }
 return (x,z,q)=>{
  if(q===oldQ&&(x-oldX)**2+(z-oldZ)**2<196)return;
  oldX=x;oldZ=z;oldQ=q;
  const radius=mobile?245:[347,552,717][q],radius2=(radius+side*.715)**2;
  mat.reach.value=radius;
  for(const [id,c] of active)if((x-c.u)**2+(z-c.v)**2>radius2){
   active.delete(id);c.hide();spare.push(c);
  }
  const i0=floor((x-radius-side*.25)/side),j0=floor((z-radius-side*.25)/side);
  for(let i=i0;i<=(x+radius+side*.25)/side;i++)for(let j=j0;j<=(z+radius+side*.25)/side;j++){
   if((x-(i+.5)*side)**2+(z-(j+.5)*side)**2>radius2)continue;
   const id=cellKey(i,j);
   if(!active.has(id))generate(i,j,id);
  }
  // A distant-forest tile can extend right down to the outer shoulder.
  // Cast only the nearby tiles, including those uphill from the clearing.
  if(helmetForest)for(const cell of active.values()){
   const dx=max(0,abs(x-cell.u)-side*.5),dz=max(0,abs(z-cell.v)-side*.5);
   cell.leaf.castShadow=dx*dx+dz*dz<118**2;
  }
 };
}

function radiusOf(geometry){
 let r=0;
 for(const geo of geometry){
  if(!geo)continue;
  const p=geo.getAttribute('position'),f=geo.getAttribute('flex');
  for(let i=0;i<p.count;i++)r=max(r,Math.hypot(p.getX(i),p.getZ(i))+1.7*f.getX(i));
 }
 return r;
}

function thickets(group,g,space,ground,mat,U){
 const {route,widths}=g,{locate,stations,bridge0}=space;
 const blade=mat.leaf.clone();blade.map=null;blade.alphaTest=0;blade.onBeforeCompile=mat.leaf.onBeforeCompile;
 blade.customProgramCacheKey=()=>'ride-blades';
 const types=[];
 // ranges = mobile / regular / high. The body and the simpler crown are
 // switched as a pair, so shadows cannot outlast the parent tree.
 function kind(key,shapes,count,ranges,shadows=true,material=mat.leaf){
  if(mobile)count=Math.ceil(count*.56);
  const depth=material===mat.leaf||material===mat.shrub?mat.depth:material===blade?mat.solidDepth:null;
  const primary=batch(group,shapes,count,key,material,mat.wood,depth,shadows,mat.solidDepth);
  const low=shapes[2]?batch(group,shapes.slice(2),count,key+' · 林冠',material,mat.wood,
    helmetForest?depth:null,helmetForest&&shadows,mat.solidDepth):null;
  const type={primary,low,ranges,radius:radiusOf(shapes)};
  types.push(type);return type;
 }
 const edge=[],middle=[],shrubs=[],bamboos=[],ferns=[],reeds=[],tufts=[];
 for(let i=0;i<3;i++){
  edge.push(kind('常綠闊葉樹',tree(65+i,true),448,[115,160,212]));
  middle.push(kind('林內喬木',tree(974+i,helmetForest),670,[88,142,189]));
  shrubs.push(kind('山坡灌木',scrub(21+i),930,[54,92,138],true,mat.shrub));
 }
 for(let i=0;i<2;i++){
  bamboos.push(kind('竹叢',bamboo(709+i),56,[52,89,120]));
  ferns.push(kind('蕨與姑婆芋',fern(410+i),560,[32,62,91],true,mat.shrub));
  reeds.push(kind('芒草花序',tussock(32+i,true),1940,[69,114,155]));
  tufts.push(kind('草叢',tussock(22+i,false),1830,[51,85,118],helmetForest));
 }
 const bladesNear=kind('路肩草葉',blades(6932),325,[14,24,36],helmetForest,blade);
 const mountains=[];
 for(const [seed,fig] of [[83,true],[104,true],[177,false]]){
  const detail=hillside(seed,fig,true),far=hillside(seed,fig,false);
  const type=kind(fig?'常綠 · 榕樹':'常綠 · 樟科喬木',[...detail,...far],160,[99,158,202]);
  type.close=helmetForest?1.22:.66;
  mountains.push(type);
 }
 const pine=kind('常綠 · 庭園南洋杉',conifer(true),36,[57,89,132]);
 const bank=kind('姑婆芋與山蘇',forestFloor(982),520,[29,56,88],true,mat.shrub);
 const thicket=kind('林緣灌叢',coppice(511,true),840,[51,87,132],helmetForest,mat.shrub);
 const sapling=kind('林內小喬木',coppice(497,false),378,[66,109,151]);
 const canes=kind('箭竹',ridgeBamboo(418),580,[40,71,102],helmetForest);
 const islandPalm=kind('庭園棕櫚',palm(),19,[71,117,172]);
 // Build fixed candidate records only for nearby 49 m sections. Reuse them
 // over successive frames. Sampling is keyed to the section and survives a
 // fast-travel round trip without reseeding or changing the visible trees.
 const sectors=[];
 for(let i=0;i<route.length-1;i+=18){
  const end=min(route.length-1,i+18),j=(i+end)>>1;
  sectors.push({i,end,x:route[j][0],z:route[j][2],records:null});
 }
 addEasternSectors(sectors,g.network?.east,g.network?.xiaoyou,g.network?.west);
 const primaryRoute={route,widths,stations};
 const easternTypes={mountains,edge,middle,ferns,reeds,tufts,bladesNear,bamboos,bank,thicket,sapling,shrubs};
 const jingTypes={...easternTypes,canes,islandPalm};
 const highTypes={...jingTypes,...ridgeTypes(kind,mat,U),...valleyTypes(kind)};
 function seedSector(o){
  const {route,widths,stations}=o.east||primaryRoute;
  const r=random(hash(o.i,538+(o.east?.path||0))),records=[],end=stations[o.end],begin=stations[o.i];
  let current=o.i;
  function station(s){
   while(current<o.end-1&&s>=stations[current+1])current++;
   const a=route[current],b=route[current+1],t=(s-stations[current])/(stations[current+1]-stations[current]);
   const X=b[0]-a[0],Z=b[2]-a[2],H=1/sqrt(X*X+Z*Z);
   return {x:a[0]+X*t,z:a[2]+Z*t,y:a[1]+t*(b[1]-a[1]),nx:-Z*H,nz:X*H,hw:widths[current]*.5};
  }
  for(const side of [-1,1]){
   current=o.i;
   let nextTree=begin+2.14,nextSapling=begin+1.56,nextGrove=begin+2.39;
   const next={tree:nextTree,grove:nextGrove};
   for(let s=begin+.35;s<end;s+=.615+.42*r()){
    const p=station(s),ma=s-bridge0,right=side===1;
    const bridge=!o.east&&ma>352&&ma<584;
    const vista=opening(s,right);
    // Each prototype's maximum horizontal reach includes the shader's
    // wind envelope, so even large leaves avoid the full carriageway.
    function plant(type,gap,w,h,tree=false,col=null,root=.065,rarity=0,yaw=null){
     const offset=side*(p.hw+gap),x=p.x+p.nx*offset,z=p.z+p.nz*offset;
     const site=locate(x,z);
     if(!site||site.edge<(tree?site.tree:site.minPlant)||site.gap<(tree?1.12:.23))return;
     const safe=(min(site.gap,site.edge)-gapSafety)/type.radius;
     w=min(w,safe);
     if(w<(tree?.32:.22))return;
     const y=ground(x,z);
     if(!Number.isFinite(y)||y<.5)return;
     if(o.east&&Math.abs(y-p.y)>gap*1.73+1.27)return;
     if(site.span&&site.edge<14){
      if(!tree)return;
      h=min(h,(site.deckY-y-2.7)/12.6);
      if(h<.32)return;
     }
     if(bridge&&gap>3&&!tree)return;
     const c=col||palette(r,x,z,!tree);
     if(tree){
      const k=(.75+.32*cover(x*.03,z*.035))*(bridge?.82:1);
      c[0]*=k*.93;c[1]*=k;c[2]*=k*1.16;
     }
     if(helmetForest&&type!==highTypes.rocks[0]&&type!==highTypes.rocks[1]){
      const flush=cover(x*.156,z*.156),shade=.67+.36*cover(x*.048,z*.048)+.11*flush;
      c[0]*=shade*(.96+.28*flush);c[1]*=shade;c[2]*=shade*(.88-.19*flush);
      // Clearance can squeeze a tree between two obstacles. Scaling its
      // height with the crown prevents needle-like stems on the ridge.
      if(tree){
       h=min(h,w*1.12);root=max(root,.32);
      }
     }
     const angle=yaw??r()*TAU,rank=r();
     // At the stacked hairpins, the surrounding hillsides may contain
     // four or five separate planted shoulders. Shorter, staggered ranges
     // for the shaded understorey retain detail near the camera while
     // thinning out the layers that are nearly hidden behind the road cut.
     const deep=o.east?o.east.path===5:s>=19270&&s<28590;
     const span=deep?(tree?1-.28*rank:1-.66*rank):1;
     records.push({x,y:y-root,z,w,h,angle,r:c[0],g:c[1],b:c[2],type,rank,rarity,span});
    }
    if(o.east){
     eastPlanting(o.east,current,side,p,s,r,plant,highTypes,ground,cover,next);
     continue;
    }
    if(s>=8838.2&&s<13950){
     jingshanPlanting(side,p,s,r,plant,jingTypes,ground,cover,next,vista);
     continue;
    }
    if(s>=13950&&s<19270){
     ridgePlanting(side,p,s,ma,r,plant,highTypes,ground,next,vista);
     continue;
    }
    // Streets in built-up districts receive spaced avenue trees. The old
    // street, museum forecourt and urban median are detailed separately.
    if(s>=2225&&s<8838.2){
     const village=s<2350||s>2390&&s<3190||s>6770;
     // The outside of a switchback has low scrub below the parapet. Above
     // the uphill wall, shade, moisture and exposed soil favour ferns.
     const Y=ground(p.x+p.nx*side*(p.hw+5),p.z+p.nz*side*(p.hw+5));
     const bankRise=Y-p.y,uphill=bankRise>.51;
     const park=s>2584&&s<3260||s>3700&&s<4450||s>5625&&s<6300||s>7370&&s<8140||s>8302&&s<8514;
     const campus=s>6350&&s<6770||s>8295;
     const shops=s>8580||s>6481&&s<6606||s>4819&&s<5047;
     if(s>8580)continue;
     if(vista){
      // Keep the overlook clear behind the low rail.
      plant(tufts[floor(r()*2)],4.49+1.37*r(),.81,.53);
      continue;
     }
     if(!right&&s>7690&&s<7980){
      // Taro and ferns against the uphill bank along section four.
      plant(bank,2.03+r()*.53,.89+.32*r(),.89+.55*r(),false,[.87,1.12,.76],.085);
      plant(ferns[floor(r()*2)],1.76+r()*.75,.74+.46*r(),.84+.49*r());
     }
     const slope=cover(p.x*.034,p.z*.034);
     const damp=uphill||slope>.62;
     const shade=cover(.078*p.x-.158,.078*p.z);
     if(s>=nextTree){
      const size=park?1.22+.52*r():.86+.48*r();
      const wide=(park?5.21:4.08)+r()*(park?2.58:2.07);
      const age=.86+.35*shade+.12*r(),tree=mountains[r()<.5&&damp?2:floor(r()*2)];
      const dark=.75+.37*r(),warm=shade>.68?1.19:.97;
      const tint=[dark*warm,dark*(1+.16*r()),dark*(.85+.22*r())];
      // The mature canopy reaches the kerb at full scale. The radial
      // clearance guard also accounts for the wind envelope at the tips.
      if(!shops)plant(tree,wide,size,age*(park?1.17:1.04),true,tint,.123);
      else plant(edge[floor(r()*3)],wide,.8,age*.88,true,tint);
      nextTree=s+(shops?10.38:park?4.37:5.66)+r()*(campus?6.36:3.84);
     }
     if(s>=nextGrove){
      const x=9.33+5.39*r(),h=.84+.47*r()+.18*shade;
      if(campus&&s<8600&&r()<.26)plant(pine,x,.89+.33*r(),h,true,[.91,1,.84],.11);
      else plant(middle[floor(r()*3)],x,1.18+.44*r(),h,true,null,.146);
      if(park||r()>.36)plant(middle[floor(r()*3)],16.18+r()*5.2,1.02+.59*r(),.92+.6*r(),true,null,.11,1);
      nextGrove=s+(shops?5.79:3.3)+r()*3.42;
     }
     if(!shops&&s>=nextSapling){
      plant(sapling,5.24+r()*4.32,.79+.57*r(),.58+.49*r(),true,null,.16);
      nextSapling=s+(park?3.16:5.46)+r()*4.89;
     }
     if(shops)continue;
     const start=campus?4.79:village?3.77:1.61;
     const band=uphill?.92:.64;
     if(damp&&r()<.31)plant(bank,start+.43+r(),.71+.44*r(),.69+.76*r(),false,[.79,1,.78],.089);
     if(r()<band)plant(ferns[floor(r()*2)],start+.23+1.84*r(),.64+.56*r(),.71+.57*r(),false,[.89,1.1,.84]);
     if(!campus&&r()<.74)plant(bladesNear,start+.04+.54*r(),.75+.64*r(),.48+.45*r(),false,[.23,.314,.083],.04,1);
     for(let j=0;j<(park?3:2);j++){
      const width=.64+.74*r(),h=width*(.63+.49*r());
      plant(tufts[floor(r()*2)],start+.05+.97*j+r()*.76,width,h,false,null,.067,j?1:0);
     }
     // A low bank with occasional breaks exposes the tree roots, dark
     // soil and stone retaining courses through openings in the foliage.
     if(shade>.26||uphill){
      const w=.79+r()*.81;
      plant(shrubs[floor(3*r())],start+.72+1.47*r(),w,w*(.49+r()*.54));
      if(r()<.66)plant(thicket,start+3.19+1.34*r(),.83+.68*r(),.59+.73*r(),false,null,.18);
     }
     if(park&&r()<.46)plant(thicket,8.19+4.63*r(),1.4+.89*r(),1.12+.59*r(),false,null,.21,1);
     continue;
    }
    if(s>=19270){
     valleyPlanting(side,p,s,r,plant,highTypes,ground,next,vista,fields(s));
     continue;
    }
    // Zhishan's main avenues and planted medians are separate meshes.
    if(r()<.085)plant(edge[floor(r()*3)],4.39+r()*2.74,.68+r()*.31,.78+.22*r(),true);
    if(r()<.088)plant(middle[floor(r()*3)],10+r()*6,.94,1.08,true);
   }
  }
  o.records=records;return records;
 }
 const close=[mobile?21:32,63,92],reach=[115,160,212],freq=[mobile?.36:.49,.81,1];
 let oldX=Infinity,oldZ=Infinity,oldQ=0;
 return (x,y,z,q)=>{
  highTypes.rockMat.color.setScalar(1-.28*clamp(U?.wet?.value??0));
  if(q===oldQ&&(x-oldX)**2+(z-oldZ)**2<3.6**2)return;
  oldX=x;oldZ=z;oldQ=q;
  const clip=reach[q]+59,clip2=clip*clip,eye=close[q];
  for(const o of sectors){
   const d2=(x-o.x)**2+(z-o.z)**2;
   if(d2>clip2){
    if(d2>(clip+62)**2)o.records=null;
    continue;
   }
   const rec=o.records||seedSector(o);
   for(const plant of rec){
    const {x:X,z:Z,y:Y,type,rank,rarity}=plant;
    const sq=(X-x)**2+(Z-z)**2+(plant.span<1?(Y-y)**2:0),len=type.ranges[q]*plant.span;
    if(sq>len*len)continue;
    if(rank>freq[q]*(rarity?(q===0?.36:q===1?.88:1):1))continue;
    const dist=sqrt(sq),f=fade((len-dist)/max(12,len*.17));
    if(f<.026)continue;
    const buffer=type.low&&dist>eye*(type.close||1)*(.82+.34*rank)*plant.span?type.low:type.primary;
    buffer.write(X,Y,Z,plant.w*f,plant.h*f,plant.angle,plant.r,plant.g,plant.b);
   }
  }
  for(const t of types){
   const radius=t.ranges[q]*1.4+43;
   t.primary.commit(x,y,z,radius,q>0||!!t.low);
   t.low?.commit(x,y,z,radius);
  }
 };
}

export function populateForest(scene,g,world,U){
 const group=new T.Group();group.name='故宮至金山 · 植被';scene.add(group);
 const mat=g.avenueMaterials??materials(),space=growingSpace(g),base=g.ground||g.height;
 // The eastern mesh is draped below the physics surface at the roadside
 // and blends with the regional DEM over a wider strip than the wheel ray.
 const bank=g.network?.foliageHeight;
 const ground=uplandSurface(g.terrain,bank?(x,z)=>bank(x,z)??base(x,z):base,g);
 const local=thickets(group,g,space,ground,mat,U);
 const far=horizon(group,space.locate,ground,mat);
 const crater=g.network?.xiaoyou&&craterCover(group,g,mat,ground,batch);
 const details=g.groves?.(group,g,space,ground);
 return (dt,camera,env,quality)=>{
  const q=usableQ(quality),{x,y,z}=camera.position;
  mat.time.value=env.time??0;
  mat.snow.value=clamp(env.snow??U?.snow?.value??0);
  mat.strength.value=clamp(.33+Math.hypot(env.windX||0,env.windZ||0)*.051)*(1-.34*mat.snow.value);
  mat.viewer.value.set(x,z);
  mat.wet.value=clamp(env.wet??U?.wet?.value??0);
  const wet=1-.25*mat.wet.value;
  mat.leaf.color.setScalar(wet);mat.wood.color.setScalar(wet*.91+.06);
  local(x,y,z,q);far(x,z,q);crater?.(x,z);
  details?.(camera,env,q);
 };
}
