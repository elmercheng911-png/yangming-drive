import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
const {hypot,min,max,floor,sin,cos,abs,imul,sqrt}=Math;
const sat=x=>max(0,min(1,x));
const seed=n=>()=>{n=imul(n^(n>>>16),0x7feb352d);n=imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296};
// Roadside detail is generated in world coordinates. Each fragment of
// shale is embedded in its sampled cut. No obstacle is inserted on a lane.
function litterSurface(U){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide,flatShading:true});
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader='varying vec3 toePos; varying vec2 toeKind; attribute vec2 debris;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n toePos=position;toeKind=debris;');
  s.fragmentShader='varying vec3 toePos;varying vec2 toeKind;uniform sampler2D grit,rockMap,billow;uniform float wet,snow;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 st=toePos.xz+toePos.y*vec2(.29,-.75);
    vec3 lo=texture2D(billow,st*.46).rgb;
    vec3 hi=texture2D(grit,st*3.9+.047*lo.br).rgb;
    vec3 sp=texture2D(rockMap,st*.53+lo.rg*.07).rgb;
    float seam=1.-smoothstep(.065,.18,abs(fract(dot(toePos,vec3(2.34,8.56,-1.41))+lo.g+.22*hi.b)-.5));
    float fungal=smoothstep(.51,.76,.51*lo.g+.31*sp.r+.29*hi.b)*toeKind.y;
    float wash=clamp(wet*(.54+.34*lo.b)+.23*fungal,0.,1.);
    float wear=clamp(.65*hi.g+.68*sp.b+lo.r*.53-.21*seam,.4,1.45);
    diffuseColor.rgb=mix(diffuseColor.rgb*wear,vec3(.048,.072,.019)*(.48+hi.g),fungal*.89);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.36*wash),vec3(.7,.73,.79),snow*.91);
  `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=.93-.37*wash+.044*(hi.g-.5);
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);
    vec3 s1=cross(dp2,normal),s2=cross(normal,dp1);
    float d1=dot(dp1,s1);
    float fineH=toeKind.x*(.005*hi.r+.008*sp.r-.004*seam);
    vec3 ng=(s1*dFdx(fineH)+s2*dFdy(fineH))*sign(d1)/max(abs(d1),.00000001);
    normal=normalize(normal-ng*inversesqrt(1.+6.*dot(ng,ng)));
  `);
 };
 m.customProgramCacheKey=()=>'danda-toe-v2';
 return m;
}
export function mantle(group,g,U,kit){
 const {r,w,s,at,bore,span,holes}=kit,mat=litterSurface(U),cells=[],road=new Map(),stride=12;
 const ultra=g.forestUltra&&!mobile;
 const key=(x,z)=>floor(x/12)*65536+floor(z/12);
 function reserve(a,b,W){
  const [x,,z]=a,u=b[0]-x,v=b[2]-z,k=1/max(.001,u*u+v*v),d=W*.5+.24;
  const q={x,z,u,v,k,d};
  for(let i=floor((min(x,b[0])-d-2)/12);i<=floor((max(x,b[0])+d+2)/12);i++)
  for(let j=floor((min(z,b[2])-d-2)/12);j<=floor((max(z,b[2])+d+2)/12);j++){
   const id=i*65536+j;let v=road.get(id);if(!v)road.set(id,v=[]);v.push(q)
  }
 }
 const start=g.bridges[0].end;
 for(let i=start;i<r.length-1;i++)reserve(r[i],r[i+1],max(w[i],w[i+1]));
 for(const b of g.branches)for(let i=1;i<b.points.length;i++)reserve(b.points[i-1],b.points[i],b.width);
 function free(x,z,radius){
  const list=road.get(key(x,z));if(!list)return true;
  for(const a of list){
   const X=x-a.x,Z=z-a.z,k=sat((X*a.u+Z*a.v)*a.k);
   if((X-k*a.u)**2+(Z-k*a.v)**2<(a.d+radius)**2)return false;
  }
  return true
 }
 for(let i=start;i<r.length-1;i+=stride)cells.push({i,end:min(r.length-1,i+stride),p:r[min(i+6,r.length-1)]});
 const stats=g.mantle={formed:0,meshes:0,stones:0,leaves:0,bad:0,scanned:0};
 function make(cell){
  let P=[],K=[],C=[],I=[],blocks=0,duff=0;
  const emit=(x,y,z,col,t,moss,ao=1)=>{
   P.push(x,y,z);K.push(t,moss);C.push(col[0]*ao,col[1]*ao,col[2]*ao);
  };
  for(let i=cell.i;i<cell.end;i++){
   const m=s[i];
   if(m<g.gravel+3||bore[i]||span[i]||bore[i+1]||bore[i-1]||holes[i]||m>67025)continue;
   if((r[i][0]-10047.77989)**2+(r[i][2]-635.28816)**2<2012**2)continue;
   if(m>35228&&m<35367||m>48179&&m<48266)continue;
   for(const side of [-1,1]){
    const R=seed(imul(i+900,232789)^imul(side,0x60af449)),a=at(m),b=at(m,side);
    const nx=b.x-a.x,nz=b.z-a.z,hw=w[i]*.5;
    const slopeX=a.x+nx*(hw+4),slopeZ=a.z+nz*(hw+4);
    const rise=g.earth(slopeX,slopeZ)-a.y;
    const data=g.forestSlopeAt(slopeX,slopeZ);
    const wet=sat(.18+data[1]+.51*data[2]+.35*(1-data[0]));
    const shade=sat(data[1]*3.85),rough=data[3],rockExit=sat((rise-.3)*.36);
    const steep=rockExit>.1;
    const wash=sat((m-27940)/840)*sat((35100-m)/2030);
    const frac=sat(.25*rough+.45*rockExit+.61*wash+.3*(.5-shade));
    const rocks=steep?floor((4+frac*11+9*R())*(mobile?.27:ultra?1:.72)):floor(1+3*rough);
    for(let j=0;j<rocks;j++){
     const q=m+R()*(s[i+1]-m),d=.44+(steep?7.8:1.38)*R()**1.65;
     const p=at(q,side*(hw+d)),x=p.x,z=p.z,h=g.earth(x,z);
     if(h<p.y-.45||h>p.y+d*2.3||h<1)continue;
     const shelf=d>1.2&&steep;
     const size=min(.67*d,(.065+(shelf?.67:.115)*R()**1.73)*(.73+.54*frac));
     if(!free(x,z,size*1.44))continue;
     const G=(g.earth(x+.33*nx,z+.33*nz)-h)*3;
     if(G<-.74||G>3.51)continue;
     const rim=shelf?.13+.36*R():.18+.58*R();
     const split=shelf&&R()<.42+.38*wash?2+floor(R()*3):1;
     const tilt=(R()-.5)*.27+.3*sin(.051*q),c=(.055+.143*R())*(.96-.22*wet);
     const rgb=[c*(1.04+.16*R()-.19*wash),c,c*(.86+.13*wash+.13*R())];
     const beta=.38+.32*R(),T=max(.018,size*rim/sqrt(split));
     const a0=R()*1.1;
     for(let k=0;k<split;k++){
      const start=P.length/3,scl=size*(1-k*.067)*(.96+.09*R());
      const inwards=(k-(split-1)*.5)*T*.24;
      const base=h+T*(.38+k*.69),depth=max(.065,.87*scl+T*k);
      const uv=[];
      for(let n=0;n<6;n++){
       const rad=a0+n*Math.PI/3+(R()-.5)*.44,s=scl*(.79+.36*R());
       const u=s*cos(rad),v=beta*s*sin(rad)+inwards;
       const tx=nx*v-nz*u,tz=nz*v+nx*u,top=base+u*tilt+v*(.13+min(.24,.22*G))+T*(R()-.5)*.27;
       emit(x+tx,top,z+tz,rgb,1,wet,.82+.25*R());
       emit(x+tx*.95,top-T*.78,z+tz*.95,rgb,1,wet,.41+.16*R());
       emit(x+tx*.73,h-depth,z+tz*.73,rgb,1,wet,.22);
      }
      for(let n=0;n<6;n++){
       const e=start+n*3,f=start+((n+1)%6)*3;
       if(n>0&&n<5)I.push(start,e,f);
       I.push(e,f,e+1,e+1,f,f+1);
       if(k===0)I.push(e+1,f+1,e+2,e+2,f+1,f+2);
      }
      blocks++;
     }
    }
    // Thin curled leaves settle along the moist, canopy-sheltered soil.
    if(mobile||shade<.115||a.y>2690)continue;
    const total=floor((5+shade*17)*(1-.49*rockExit)*(ultra?1:.6));
    for(let j=0;j<total;j++){
     const along=m+R()*(s[i+1]-m),d=.31+R()**2*2.68,v=at(along,side*(hw+d));
     if(!free(v.x,v.z,.14))continue;
     const y=g.earth(v.x,v.z);
     if(y<v.y-.25||y>v.y+2.1)continue;
     const tilt=R()*6.28,dx=cos(tilt),dz=sin(tilt),len=.058+.108*R(),rs=.12+.16*R();
     const p=g.earth(v.x+dx*len,v.z+dz*len),q=g.earth(v.x-dz*len,v.z+dx*len);
     if(abs(y-p)>len*.87||abs(y-q)>len*.87)continue;
     const start=P.length/3,tone=(.47+.8*R())*(1-wet*.26),col=[.205*tone,.119*tone,.035*tone];
     const leaf=(a,b,l)=>emit(v.x+len*(a*dx-b*dz),y+.003+(p-y)*a+(q-y)*b+l,v.z+len*(a*dz+b*dx),col,0,0,.73+.4*R());
     leaf(0,0,0);leaf(.39,-rs,.011);leaf(.49,0,.006);leaf(.44,rs,.008);leaf(1,0,.013);
     for(let k=0;k<4;k++){const ring=[0,1,4,3,0];I.push(start+ring[k],start+2,start+ring[k+1])}duff++;
    }
   }
  }
  stats.formed++;
  if(!I.length)return null;
  const geo=new T.BufferGeometry();geo.setIndex(I);
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(C,3));
  geo.setAttribute('debris',new T.Float32BufferAttribute(K,2));
  geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;mesh.castShadow=!mobile;mesh.name='丹大・坡面碎岩與落葉';
  mesh.userData.detail=[blocks,duff];group.add(mesh);
  return mesh
 }
 let X=Infinity,Z=Infinity;
 return cam=>{
  const {x,z}=cam.position;
  if((x-X)**2+(z-Z)**2<7**2)return;
  X=x;Z=z;let active=0,stones=0,leaves=0;
  const limit=mobile?95:ultra?305:190;
  for(const item of cells){
   const d=(item.p[0]-x)**2+(item.p[2]-z)**2;
   if(d<limit**2){
    if(!item.ready){item.mesh=make(item);item.ready=true}
    if(item.mesh){
     item.mesh.visible=true;item.mesh.castShadow=!mobile&&d<125**2;
     active++;stones+=item.mesh.userData.detail[0];leaves+=item.mesh.userData.detail[1];
    }
   }else if(item.ready){
    if(item.mesh)item.mesh.visible=false;
    if(d>(limit+150)**2){if(item.mesh){group.remove(item.mesh);item.mesh.geometry.dispose();item.mesh=null}item.ready=false}
   }
  }
  stats.meshes=active;stats.leaves=leaves;stats.stones=stones;
 };
}
