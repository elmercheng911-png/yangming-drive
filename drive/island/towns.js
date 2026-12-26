import {isLoop} from './loopForest.js';
// EPSG:3826, east/south in metres. Tiles contain original OSM perimeters,
// courtyards, heights where known and DTM elevation samples. Facades and the
// arrangement of vehicles inside surface parking areas are illustrative.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {networkFleet} from '../garage/districtFleet.js';
const {min,max,floor,round,hypot,abs}=Math;
const walls=[0xb8afa2,0xb3b0a8,0x9d9b92,0x9d887b,0xc4baa7,0xc0b6ae,0xb89a87,0xc8c4ac];
const tops=[0x847e71,0x97948a,0x84908b,0x777d80,0x827669];
const roofs=[0x5d828e,0x858781,0x527d74,0x9d5e4d,0x8199a5,0x94705c];
const carTypes=['altis','fit','rav4','wish','veryca','camry','altis','fit','porter','wish'];
const bikeTypes=['cScooter','sBox','cScooter','sHelmet'];
const paint=[0xd1d2d2,0xe4e4dd,0x99a3a6,0xb7c0c2,0x747b80,0x27333b,0x354554,0x404340,0x7c4240];
const hash=i=>Math.imul(i^(i>>>16),0x45d9f3b)>>>0;
function blockMaterial(){
 const material=new T.MeshStandardMaterial({side:T.FrontSide,vertexColors:true,roughness:.82,metalness:.035});
 // Preserve Standard lighting, fog, shadow maps and tone mapping. Window
 // spacing is derived from physical wall length and storeys, not world scale.
 material.onBeforeCompile=s=>{
  s.vertexShader='attribute vec4 frontage; varying vec4 vFace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFace=frontage;');
  s.fragmentShader='varying vec4 vFace;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float windowMask=0.;
  vec2 fw=fwidth(vFace.xy);
  if(vFace.z<-.5){
   vec2 pos=vFace.xy;
   vec2 cell=floor(pos*7.8);
   float noiseTile=fract(33.89*fract(dot(cell,vec2(.83215,.56188))));
   float textureWeight=1.-smoothstep(.04,.19,max(fw.x,fw.y));
   float grain=.16*(noiseTile-.5)*textureWeight;
   float mottling=.047*cos(pos.x*.51+sin(pos.y*.46))+.032*sin(pos.x*1.22+pos.y*1.56);
   diffuseColor.rgb*=1.+grain+mottling;
  }else if(vFace.z>0.5){
   vec2 f=fract(vFace.xy);
   float y=f.y, x=abs(f.x-.5);
   vec2 bay=floor(vFace.xy);
   float variation=fract(19.353*fract(dot(bay,vec2(.8273,.4424))+vFace.w*.565));
   float detail=1.-smoothstep(.009,.033,max(fw.x,fw.y));
   bool localWall=vFace.z>10.;
   float zone=floor(vFace.z+.5)-(localWall?12.:0.);
   float cue=vFace.w;
   bool groundFloor=vFace.y<1.;
   bool store=(zone>4.5&&zone<5.5&&groundFloor);
   bool shutter=groundFloor&&((zone==1.&&cue>.61)||(store&&variation>.74)||(zone==2.&&bay.x<1.));
   bool entrance=groundFloor&&bay.x==0.&&zone!=2.&&zone!=3.&& !shutter;
   bool iron=zone>1.5&&zone<3.5;
   float grain=iron?.93+.07*cos(6.283185*vFace.x*14.)*(1.-smoothstep(.016,.062,fw.x)):1.;
   float span=store?.44:(zone>3.5&&zone<4.5?.37:.27+.08*cue);
   float bottom=store?.06:(iron?.60:.29);
   if(entrance||shutter){bottom=.027;span=shutter?.449:.322;}
   float aperture=min(min(y-bottom,.82-y),span-x);
   float aa=clamp(max(fw.x,fw.y),.003,.14);
   float glass=smoothstep(-aa,aa,aperture);
   float edge=smoothstep(-.041-aa,-.041+aa,aperture);
   float frame=1.-smoothstep(.009,.014+aa,x);
   float horizontal=smoothstep(.01,.04+aa,abs(y-.88));
   float weather=.51+.26*cos(vFace.x*16.+cue*8.)+.2*cos(vFace.x*38.-vFace.y*.62);
   float stain=weather*smoothstep(.42,.85,y)*.138+weather*.045;
   vec2 tile=abs(fract(vFace.xy*vec2(17.,29.))-.5);
   float joint=smoothstep(.4,.49,max(tile.x,tile.y))*detail;
   vec3 cement=diffuseColor.rgb*grain*mix(.73,1.,horizontal)*(1.-stain-(iron?.0:.094)*joint);
   cement*=1.-.15*smoothstep(.76,.84,y)*(1.-smoothstep(.855,.88,y));
   vec3 glazing=mix(vec3(.033,.056,.067),vec3(.119,.174,.179),y*.83+cue*.17);
   glazing*=.62+.6*variation;
   float curtain=step(.65,variation)*smoothstep(.027,.037,y-.23*variation-.21);
   glazing=mix(glazing,vec3(.19,.193,.187)*(.78+.16*sin(f.x*76.)),curtain*detail*.78);
   float mullion=max(frame,1.-smoothstep(.005,.013+aa,abs(y-.673)));
   if(entrance)mullion=max(mullion,1.-smoothstep(.005,.014+aa,abs(y-.26)));
   glazing=mix(glazing,vec3(.22,.222,.213),mullion*(1.-smoothstep(.007,.05,aa)));
   if(shutter){
    float rib=.81+.17*detail*cos(y*206.);
    glazing=mix(vec3(.095,.126,.132),vec3(.25,.245,.216),cue)*rib;
    glazing*=1.-.36*smoothstep(.395,.44,x);
   }
   if(localWall){
    float head=1.-smoothstep(.80,.86,y);
    float runoff=.4+.28*cos(vFace.x*39.+cue*11.+.13*sin(y*6.))+.24*sin(57.*vFace.x+cue);
    float lower=1.-smoothstep(.0,.175,vFace.y);
    float jointH=1.-smoothstep(.007,.024+aa,abs(y-.027));
    float grime=.19*lower+.1*runoff*(1.-head)+.08*jointH;
    cement*=mix(vec3(.99,.98,.96),vec3(.64,.68,.65),grime*2.25);
    cement*=.92+.073*variation+.069*cue;
    // Glass and shutters occupy the same bays as the previous geometry.
    vec3 eye=normalize(vViewPosition);
    float fr=pow(1.-clamp(abs(dot(normalize(vNormal),eye)),0.,1.),4.);
    vec3 sky=mix(vec3(.051,.093,.109),vec3(.345,.44,.496),smoothstep(.13,.98,y));
    if(!shutter&&!iron){
     glazing=mix(glazing,sky,(.15+.64*fr)*(.48+.42*variation));
     float seal=1.-smoothstep(.008,.02+aa,abs(x-span));
     glazing*=1.-.3*seal;
    }
    if(shutter)glazing*=.82+.14*detail*step(.59,fract(y*36.));
   }
   float fade=1.-smoothstep(.13,.43,aa*2.);
   vec3 face=mix(mix(cement,cement*.48,edge),glazing,glass);
   diffuseColor.rgb=mix(diffuseColor.rgb*.84,face,fade)*mix(.61,1.,smoothstep(.0,.33,vFace.y));
   windowMask=glass*fade;
  }`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.245,windowMask);');
 };
 return material;
}
function shape(loops){
 const rings=loops.map(row=>{
  const points=[];
  for(let i=0;i<row.length;i+=2)points.push(new T.Vector2(row[i]*.1,row[i+1]*.1));
  return points;
 });
 const tri=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
 return {rings,tri,all:rings.flat()};
}
// A single gently graded plane supports both the pavement and every tire.
// Constrain corners nearest the carriageway more tightly than the DEM at
// the back: a high spot at the far side must not raise the entire frontage.
function lotPlane(g,x,z,geom,lx,lz,cy,spaces){
 const sample=[];
 function take(u,v,importance){
  const r=g.near(x+u,z+v,52),dem=g.ground?.(x+u,z+v);
  const ground=Number.isFinite(dem)&&abs(dem-cy)<3.5?dem:cy;
  const edge=r&&!r.bridge&&!r.tunnel?max(0,r.d-r.w*.5):Infinity;
  const t=min(1,max(0,(edge-3)/20));
  const y=t===1?ground+.085:max(ground+.064,(r.y+.04)*(1-t)+(ground+.085)*t);
  sample.push({u:u-lx,v:v-lz,y,w:importance*(1+4*(1-t)**2)});
 }
 for(const p of geom.all)take(p.x,p.y,1);
 for(const [sx,sz] of spaces)take(sx*.1,sz*.1,.62);
 take(lx,lz,1);
 let a=0,b=0,c=0,m=0;
 for(const {u,v,y,w} of sample){a+=u*w;b+=v*w;c+=y*w;m+=w}
 a/=m;b/=m;c/=m;
 let xx=1,xz=0,zz=1,xy=0,zy=0;
 for(const {u,v,y,w} of sample){
  xx+=(u-a)**2*w;zz+=(v-b)**2*w;xz+=(u-a)*(v-b)*w;
  xy+=(u-a)*(y-c)*w;zy+=(v-b)*(y-c)*w;
 }
 const det=xx*zz-xz*xz;
 let dx=(xy*zz-zy*xz)/det,dz=(zy*xx-xy*xz)/det;
 const scale=min(1,.062/max(1e-8,hypot(dx,dz)));
 dx*=scale;dz*=scale;
 const at=(u,v)=>c+(u-lx-a)*dx+(v-lz-b)*dz;
 const tilt=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-dx,1,-dz).normalize());
 return {at,tilt};
}
function buildTile(rows,x,z,g,material){
 const tile=new T.Group(),parking=networkFleet(tile),xyz=[],rgb=[],uv=[],idx=[];
 tile.position.set(x,0,z);
 let cars=0;
 function point(p,y,c,u=0,v=0,type=0,seed=0){
  xyz.push(p.x,y,p.y);rgb.push(c.r,c.g,c.b);uv.push(u,v,type,seed);
 }
 function lid(geom,y,c,kind=-1){
  const n=xyz.length/3;
  for(const p of geom.all)point(p,y,c,p.x,p.y,kind);
  for(const [a,b,d] of geom.tri)idx.push(n+a,n+d,n+b);
 }
 function wall(a,b,y0,y1,c,type=0,count=1,n=1,seed=0,shade=c){
  const i=xyz.length/3;
  point(a,y0,shade,0,0,type,seed);point(b,y0,shade,count,0,type,seed);
  point(a,y1,c,0,n,type,seed);point(b,y1,c,count,n,type,seed);
  idx.push(i,i+1,i+2,i+2,i+1,i+3);
 }
 const band=(geom,bottom,top,c,shade=c)=>{
  if(bottom>=top)return;
  for(const ring of geom.rings){
   let a=ring.at(-1);
   for(const b of ring){wall(a,b,bottom,top,c,0,1,1,0,shade);a=b}
  }
 };
 for(const [uid,lx,lz,y,low,high,kind,height,levels,src,minH,wallHex,roofHex,pitched,loops] of rows[0]){
  if(g.ridgePlacesCovered?.(x+lx*.1,z+lz*.1)||g.ridgeTownId?.(uid))continue;
  const geom=shape(loops),id=hash(uid),iron=kind===1||kind===2;
  const c=new T.Color(wallHex||walls[id%walls.length]),roof=iron||pitched?roofs:tops;
  const cap=new T.Color(roofHex||roof[(id>>>9)%roof.length]);
  const ground=y*.1,r=g.near(x+lx*.1,z+lz*.1,34);
  const shift=r&&!r.bridge&&!r.tunnel&&abs(r.y-ground)<3.4?(r.y-ground)*max(0,1-max(0,r.d-r.w*.5-4)/22):0;
  const base=ground+shift+minH*.1,top=ground+shift+height*.1;
  let foot=min(low*.1-.75,base-.5);
  const localWall=r&&isLoop(r.road.id);
  if(!minH&&g.ground&&(localWall||r?.road.id==='is-cross8_2632_4237'||r?.road.id==='is-hehuan_0_14')){
   for(const p of geom.rings[0]){
    const actual=g.ground(x+p.x,z+p.y);if(Number.isFinite(actual))foot=min(foot,actual-1.22)
   }
  }
  if(!minH)band(geom,foot,base,c.clone().multiplyScalar(.66),c.clone().multiplyScalar(.36));
  const ring=geom.rings[0],gable=pitched&&geom.rings.length===1&&ring.length===4;
  const eave=gable?top-min(1.22,(top-base)*.15):!iron&&height>38?top-.17:top;
  const floors=max(1,round(levels*(height-minH)/height));
  for(const ring of geom.rings){
   let a=ring.at(-1);
   for(const b of ring){
    const l=a.distanceTo(b),opening=l>(iron?3.3:2.35)&&kind!==2;
    wall(a,b,base,eave,c,opening?kind+1+(localWall?12:0):0,max(1,round(l/(iron?4.95:3.15))),floors,(id%59)/59);
    // Limited projection: the original OSM footprint, number of bays,
    // existing shader apertures and order of the walls are retained.
    if(localWall&&!mobile&&opening&&r.d<30&&floors<=8&&l<70&&ring===geom.rings[0]){
     const nx=-(b.y-a.y)/l,nz=(b.x-a.x)/l;
     const bays=max(1,round(l/(iron?4.95:3.15))),w=l/bays;
     const q=(t,z)=>new T.Vector2(a.x+(b.x-a.x)*t/l+nx*z,a.y+(b.y-a.y)*t/l+nz*z);
     const cue=(id%59)/59,shadow=c.clone().multiplyScalar(.42);
     const sash=c.clone().lerp(new T.Color(0x516064),.7),rim=c.clone().multiplyScalar(.94);
     const level=(eave-base)/floors;
     const lip=(lo,hi,h,thick,z,tone)=>{
      const p=q(lo,z),v=q(hi,z),a1=q(lo,0),b1=q(hi,0);
      wall(p,v,h-thick,h,tone,0,1,1,0,shadow);
      wall(a1,p,h-thick,h,shadow);wall(v,b1,h-thick,h,shadow);
      const n=xyz.length/3;
      point(a1,h,tone);point(b1,h,tone);point(p,h,tone);point(v,h,tone);
      idx.push(n,n+2,n+1,n+2,n+3,n+1);
     };
     // Real thickness on the top edge. No additional storeys or signs.
     if(!gable)lip(0,l,eave,.095,.086,rim);
     if(!iron&&level>1.8){
      for(let k=0;k<floors;k++)for(let j=0;j<bays;j++){
       const main=k===0,store=kind===4&&main;
       const shutter=main&&((kind===0&&cue>.61)||store);
       const entry=main&&j===0&&!shutter;
       const half=(store?.44:(kind===3?.37:.27+.08*cue))*w;
       const u=w*(j+.5),a0=u-half,b0=u+half;
       const floorY=base+k*level,bottom=floorY+level*(store?.06:.29);
       const topY=floorY+level*.82;
       if(!entry&&!shutter){
        lip(a0-.073,b0+.073,bottom+.016,.075,.13,rim);
        for(const pos of [a0,u,b0]){
         wall(q(pos-.026,.043),q(pos+.026,.043),bottom,topY,sash,0,1,1,0,shadow)
        }
        wall(q(a0,.048),q(b0,.048),floorY+level*.673-.025,floorY+level*.673+.025,sash)
       }else if(shutter){
        lip(w*j+.04,w*(j+1)-.04,topY+.073,.124,.108,shadow)
       }
      }
     }
    }
    // Rolled concrete eyebrow above visible window banks. The 16 cm
    // projection stays inside the culling allowance at the road boundary.
    if(!mobile&&opening&&r&&r.d<27&&floors<10&&geom.rings.length===1){
     const dx=-(b.y-a.y)*.16/l,dz=(b.x-a.x)*.16/l;
     const p=new T.Vector2(a.x+dx,a.y+dz),q=new T.Vector2(b.x+dx,b.y+dz);
     const shade=c.clone().multiplyScalar(.71);
     for(let k=0;k<floors;k++){
      const h=base+(eave-base)*(k+.865)/floors;
      const n=xyz.length/3;
      point(a,h,c);point(b,h,c);point(p,h,c);point(q,h,c);
      idx.push(n,n+2,n+1,n+2,n+3,n+1);
      wall(p,q,h-.12,h,c,0,1,1,0,shade);
     }
    }
    a=b;
   }
  }
  if(gable){
   const [a,b,d,f]=ring[0].distanceTo(ring[1])<ring[1].distanceTo(ring[2])?ring:[...ring.slice(1),ring[0]];
   const u=a.clone().lerp(b,.5),v=d.clone().lerp(f,.5);
   const i=xyz.length/3;
   for(const p of [a,b,d,f])point(p,eave,cap);
   point(u,top,cap);point(v,top,cap);
   for(const v of [0,1,4,2,3,5,0,5,3,5,0,4,1,5,4,5,1,2])idx.push(i+v);
  }else{
   lid(geom,top,cap);
   if(!iron&&height>38)band(geom,top-.17,top,c.clone().multiplyScalar(.73));
  }
 }
 for(const [uid,lx,lz,cy,bike,loops,spaces] of rows[1]){
  if(g.ridgePlacesCovered?.(x+lx*.1,z+lz*.1)||g.ridgeTownId?.(uid))continue;
  const geom=shape(loops),tarmac=new T.Color(0x676762),curb=new T.Color(0x797b75);
  const {at,tilt}=lotPlane(g,x,z,geom,lx*.1,lz*.1,cy*.1,spaces);
  const start=xyz.length/3;
  for(const p of geom.all)point(p,at(p.x,p.y),tarmac,p.x,p.y,-2);
  for(const [a,b,d] of geom.tri)idx.push(start+a,start+d,start+b);
  for(const ring of geom.rings){
   let a=ring.at(-1);
   for(const b of ring){
    const n=xyz.length/3,ya=at(a.x,a.y),yb=at(b.x,b.y);
    point(a,ya-2.72,curb);point(b,yb-2.72,curb);
    point(a,ya,curb);point(b,yb,curb);
    idx.push(n,n+1,n+2,n+2,n+1,n+3);a=b;
   }
  }
  for(const [lx,lz,a] of spaces){
   const rx=lx*.1,rz=lz*.1;
   const r=g.near(x+rx,z+rz,20);
   if(r&&!r.tunnel&&r.d<r.w*.5+(bike?1.34:3.02))continue;
   const id=hash(uid+lx+lz*513),types=bike?bikeTypes:carTypes;
   const yaw=a/10000;
   const mx=new T.Matrix4().makeRotationFromQuaternion(tilt).multiply(new T.Matrix4().makeRotationY(yaw)).setPosition(rx,at(rx,rz)+.004,rz);
   const width=bike?.55:1.18,depth=bike?1.07:2.58,mark=new T.Color(0xc2c2b4);
   for(const side of [-1,1]){
    const n=xyz.length/3;
    for(const dz of [-depth,depth])for(const dx of [-.032,.032]){
     const u=rx+(width*side+dx)*Math.cos(yaw)+dz*Math.sin(yaw),v=rz-(width*side+dx)*Math.sin(yaw)+dz*Math.cos(yaw);
     point(new T.Vector2(u,v),at(u,v)+.017,mark);
    }
    idx.push(n,n+2,n+1,n+2,n+3,n+1);
   }
   parking.park(types[id%types.length],mx,paint[(id>>>12)%paint.length],!mobile);
   cars++;
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(idx);
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setAttribute('frontage',new T.Float32BufferAttribute(uv,4));
 geo.computeVertexNormals();geo.computeBoundingSphere();
 const shell=new T.Mesh(geo,material);shell.name='建物輪廓與地面停車場';shell.receiveShadow=shell.castShadow=true;
 tile.add(shell);parking.finish();
 return {tile,cars,buildings:rows[0].length,lots:rows[1].length,dispose(){tile.removeFromParent();parking.dispose();geo.dispose()}};
}
const read=async file=>{
 const res=await fetch('./island/towns/'+file+'.json');
 if(!res.ok)throw Error('towns '+res.status+' '+file);
 return res.json();
};
// 16 m broad phase with exact even/odd tests on active rings only.
function plantMask(){
 const bins=new Map(),key=(x,z)=>x*100000+z;
 function add(rows,x,z){
  const used=new Set();
  for(const list of rows)for(const row of list){
   const rings=list===rows[0]?row.at(-1):row.at(-2);
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
   const outer=rings[0];
   for(let i=0;i<outer.length;i+=2){
    const u=x+outer[i]*.1,v=z+outer[i+1]*.1;
    l=min(l,u);r=max(r,u);t=min(t,v);b=max(b,v);
   }
   const shape={x,z,l:l-1,r:r+1,t:t-1,b:b+1,rings};
   for(let i=floor(shape.l/16);i<=floor(shape.r/16);i++)for(let j=floor(shape.t/16);j<=floor(shape.b/16);j++){
    const k=key(i,j);let cell=bins.get(k);
    if(!cell)bins.set(k,cell=new Set());used.add(k);cell.add(shape);
   }
  }
  return ()=>{
   for(const k of used){
    const cell=bins.get(k);
    for(const s of cell)if(s.x===x&&s.z===z)cell.delete(s);
    if(!cell.size)bins.delete(k);
   }
  };
 }
 function blocked(x,z){
  const cell=bins.get(key(floor(x/16),floor(z/16)));
  if(!cell)return false;
  for(const s of cell){
   if(x<s.l||x>s.r||z<s.t||z>s.b)continue;
   const u=(x-s.x)*10,v=(z-s.z)*10;let inside=false;
   for(const ring of s.rings){
    let a=ring.at(-2),b=ring.at(-1);
    for(let i=0;i<ring.length;i+=2){
     const c=ring[i],d=ring[i+1],dx=c-a,dz=d-b;
     if((b>v)!==(d>v)&&u<a+dx*(v-b)/dz)inside=!inside;
     const t=min(1,max(0,((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz||1)));
     if((u-a-t*dx)**2+(v-b-t*dz)**2<=100)return true;
     a=c;b=d;
    }
   }
   if(inside)return true;
  }
  return false;
 }
 return {add,blocked};
}
export function makeTowns(group,g,U){
 const mask=plantMask();g.townsBlocked=mask.blocked;g.townRevision=0;
 const holder=new T.Group(),material=blockMaterial();
 holder.name='環島公路 · OSM 建物與停車場';group.add(holder);
 const visible=new Map(),requests=new Map(),pending=new Map(),retry=new Map();
 const stats={loaded:false,chunks:0,pending:0,buildings:0,lots:0,cars:0,errors:0};
 holder.userData.stats=stats;
 let manifest,desired=new Map(),lastX=Infinity,lastZ=Infinity,lastR,stopped=false;
 function fault(e){stats.errors++;stats.lastError=String(e);console.warn('聚落載入',e)}
 const ready=read('index').then(m=>{manifest=m;stats.loaded=true;return m}).catch(fault);
 function advance(item,dir){
  if(dir<0)item.release();g.townRevision++;
  for(const k of ['cars','buildings','lots'])stats[k]+=item[k]*dir;
  stats.chunks+=dir;
 }
 function refresh(x,z,r){
  const w=manifest.tile,list=[];
  for(let a=floor((x-r)/w);a<=floor((x+r)/w);a++)
  for(let b=floor((z-r)/w);b<=floor((z+r)/w);b++){
   const key=a+'_'+b;if(!manifest.tiles[key])continue;
   const d=hypot(max(0,abs(x-(a+.5)*w)-w*.5),max(0,abs(z-(b+.5)*w)-w*.5));
   if(d<=r||(visible.has(key)&&d<=r+70))list.push([key,{x:a*w,z:b*w,d}]);
  }
  desired=new Map(list.sort((a,b)=>a[1].d-b[1].d));
  for(const [key,item] of visible)if(!desired.has(key)){
   item.dispose();visible.delete(key);advance(item,-1);
  }
  for(const key of pending.keys())if(!desired.has(key))pending.delete(key);
  lastX=x;lastZ=z;lastR=r;
 }
 function update(dt,cam,e,q=2){
  if(!manifest||stopped)return;
  const {x,z}=cam.position,r=mobile?390:[460,580,760][q]||650;
  if(abs(lastX-x)+abs(lastZ-z)>22||r!==lastR)refresh(x,z,r);
  let built=false;
  for(const [key,cell] of desired){
   if(visible.has(key)||requests.has(key)||retry.get(key)>performance.now())continue;
   if(pending.has(key)){
    if(built)continue;
    const rows=pending.get(key);pending.delete(key);built=true;
    try{
     const item=buildTile(rows,cell.x,cell.z,g,material);
     item.release=mask.add(rows,cell.x,cell.z);
     item.tile.name=key;holder.add(item.tile);visible.set(key,item);advance(item,1);
    }catch(err){fault(err);retry.set(key,performance.now()+60000)}
   }else if(requests.size<(mobile?2:4)&&pending.size<6){
    requests.set(key,read(key).then(rows=>{
     if(!stopped&&desired.has(key))pending.set(key,rows);
    }).catch(err=>{fault(err);retry.set(key,performance.now()+4500)}).finally(()=>requests.delete(key)));
   }
  }
  stats.pending=desired.size-visible.size;
 }
 update.dispose=()=>{
  stopped=true;
  for(const item of visible.values()){item.dispose();advance(item,-1)}
  visible.clear();pending.clear();holder.removeFromParent();material.dispose();
 };
 update.ready=ready;update.stats=stats;update.group=holder;
 return update;
}