// Qicai Lake alpine habitat. World metres, TWD97 TM2 121. Real OSM lake
// geometry and Meta/WRI canopy-height cells. Plant profile, stems, hummocks,
// snow response and stones are inferred details, not surveyed individuals.
import * as T from '../vendor/three.module.min.js';
import {ponds} from './lakePonds.js';
const {min,max,abs,sin,cos,imul,floor,sqrt,hypot}=Math,pi=Math.PI,tau=pi*2;
const X=10047.77989,Z=635.28816,r2=2000**2,inside=(x,z)=>(x-X)**2+(z-Z)**2<=r2;
const sat=x=>max(0,min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
function rand(n){return ()=>{n=imul(n^(n>>>16),0x7feb352d);n=imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296}}
function ring(poly){
 const seg=poly.map(([x,h,z],i)=>{const [u,,v]=poly[(i+1)%poly.length],dx=u-x,dz=v-z;return{x,z,dx,dz,d:1/max(.00001,dx*dx+dz*dz)}});
 const xx=poly.map(p=>p[0]),zz=poly.map(p=>p[2]);
 const x0=min(...xx)-42,x1=max(...xx)+42,z0=min(...zz)-42,z1=max(...zz)+42;
 return (x,z)=>{
  if(x<x0||z<z0||x>x1||z>z1)return 64;
  let D=4096,side=1;
  for(const e of seg){
   const a=x-e.x,b=z-e.z,t=sat((a*e.dx+b*e.dz)*e.d);
   D=min(D,(a-e.dx*t)**2+(b-e.dz*t)**2);
   if((b<0)!=(b<e.dz)&&a<e.dx*b/e.dz)side*=-1;
  }
  return side*sqrt(D);
 }
}
export function qicaiRegion(g){
 const zones=[...g.river.lakes,...ponds.map(p=>p.ring)].map(ring);
 function distance(x,z){
  let d=64;for(const test of zones){const v=test(x,z);if(v<d)d=v}
  return d;
 }
 // Fragment shader: reuse the existing 2-byte vertex attribute, freeing a
 // texture sampler. Segment interpolation matches the triangulated bank.
 const a=g.terrain.attributes.position.array,b=g.terrain.attributes.bankCoord;
 for(let k=0;k<a.length;k+=3){
  const x=a[k],z=a[k+2];if(!inside(x,z))continue;
  const d=distance(x,z);
  b.setXY(k/3,min(255,max(0,Math.round(d*8+16))),255);
 }
 b.needsUpdate=true;
 return distance;
}
// Patch inserted after the regional canopy and exposed-slope layers. The
// coarse tone and the foreground blade tint share the same meadow bands.
export const qicaiPattern=`
 float lakeHashQ(vec2 v){
   vec3 p=fract(vec3(v.xyx)*vec3(.1031,.11369,.13787));
   p+=dot(p,p.yzx+19.19);
   return fract((p.x+p.y)*p.z);
 }
 float lakeNoiseQ(vec2 v){
   vec2 q=floor(v),f=fract(v);f=f*f*(3.-2.*f);
   return mix(mix(lakeHashQ(q),lakeHashQ(q+vec2(1.,0.)),f.x),
      mix(lakeHashQ(q+vec2(0.,1.)),lakeHashQ(q+1.),f.x),f.y);
 }
`;
export const qicaiSoil=`
 float crQ=length(p.xz-vec2(10047.77989,635.28816));
 float focusQ=(1.-smoothstep(1900.,2000.,crQ))*smoothstep(30.,230.,dikeUV.y);
 vec2 uplandQ=p.xz-vec2(10047.77989,635.28816);
 mat2 lineQ=mat2(.899,.437,-.437,.899);
 vec2 yawQ=lineQ*uplandQ;
 vec2 swingQ=vec2(lakeNoiseQ(yawQ*.019),lakeNoiseQ(uplandQ*.023+116.))-.5;
 vec2 moorQ=mat2(.416,.908,-.908,.416)*uplandQ+18.*swingQ;
 float sweepQ=lakeNoiseQ(moorQ*.021);
 float shadeQ=lakeNoiseQ(moorQ*vec2(.079,.138));
 vec2 dipQ=yawQ+8.*swingQ+2.*vec2(sweepQ,shadeQ);
 float clumpQ=lakeNoiseQ(dipQ*vec2(.61,.35));
 float clumpDetailQ=lakeNoiseQ(lineQ*dipQ*1.36);
 clumpDetailQ=mix(clumpDetailQ,.5,smoothstep(.27,1.5,fwidth(clumpDetailQ)));
 vec2 worldQ=p.xz+vec2(.489,-.42)*p.y;
 vec3 ashQ=texture2D(grit,.61*worldQ+vec2(.13*clumpQ,.29*clumpDetailQ)).rgb;
 vec3 sandQ=texture2D(grit,mat2(.94,.31,-.31,.94)*worldQ*2.14).rgb;
 vec3 grassQ=texture2D(billow,dipQ*.36+.36*vec2(clumpQ,shadeQ)).rgb;
 float shoulderQ=(dikeUV.x-16.)*.125;
 float sunQ=clamp(.39+.116*sin(.044*p.x+.11*sin(p.z*.081)+.032*p.z)+.146*cos(.075*p.z-.053*p.x)+.23*sweepQ+.47*(shadeQ-.5)+.36*(clumpQ-.5),0.,1.);
 float closeQ=1.-smoothstep(22.,64.,distanceToEye);
 float wetQ=smoothstep(3.,12.,chmDD+2.8*(shadeQ-.5));
 vec3 strawQ=mix(vec3(.072,.091,.029),vec3(.308,.205,.056),sunQ);
 strawQ*=.46+.34*clumpQ+.42*clumpDetailQ+.21*ashQ.r+.28*(grassQ.g-.5)+.14*(sweepQ-.5);
 float padQ=smoothstep(.27,.73,.27*clumpDetailQ+.38*shadeQ+.43*clumpQ);
 vec3 dwarfQ=mix(vec3(.054,.079,.022),vec3(.219,.173,.051),.33*clumpQ+.48*sunQ);
 vec3 patinaQ=mix(strawQ,dwarfQ*(.54+.29*padQ+.37*ashQ.g),smoothstep(.24,.83,padQ+.43*(sweepQ-.5)));
 patinaQ*=.83-.4*smoothstep(.39,.91,clumpDetailQ+clumpQ*.32-.07);
 patinaQ*=mix(vec3(.83,.89,.79),vec3(1.02,1.,.92),smoothstep(.26,.77,shadeQ));
 vec3 pineQ=mix(vec3(.032,.037,.018),vec3(.068,.059,.028),b.b)*(.57+.59*ashQ.b+.37*scrub.g);
 pineQ=mix(pineQ,standDD,smoothstep(33.,129.,distanceToEye));
 patinaQ=mix(patinaQ,pineQ,wetQ);
 float tarnQ=1.-smoothstep(90.,120.,distance(p.xz,vec2(10325.,849.)));
 float stripQ=1.46+(1.-smoothstep(.016,.235,slope))*(3.39-1.75*tarnQ);
 float gravelQ=1.-smoothstep(stripQ-1.12,stripQ+1.27,shoulderQ+.44*(grassQ.g-.52)+1.7*(clumpQ-.5)+1.68*(shadeQ-.5)+.83*(clumpDetailQ-.5));
 vec3 driftQ=mix(vec3(.146,.102,.058),vec3(.415,.335,.191),.52*ashQ.g+.32*sandQ.b+ .19*clumpDetailQ);
 driftQ*=.56+.61*ashQ.r+.26*clumpQ+.48*(sandQ.r-.5);
 driftQ*=1.-.48*tarnQ;
 driftQ*=.43+.57*smoothstep(-.06,.68,shoulderQ+.3*(sandQ.g-.6));
 float bedrockQ=smoothstep(.225,.452,slope+.13*(clumpQ-.5)+.13*(shadeQ-.49)+.113*(sweepQ-.5));
 patinaQ=mix(patinaQ,driftQ,gravelQ);
 patinaQ=mix(patinaQ,shale*(.61+.53*shadeQ+.25*clumpQ),bedrockQ);
 patinaQ*=.89+.25*sandQ.b+.15*(ashQ.r-.5);
 cover=mix(cover,patinaQ,focusQ*(1.-.82*boundary));
 float qRelief=focusQ*closeQ*((clumpDetailQ-.5)*(1.-gravelQ)*.105+(ashQ.r-.5)*.027+(sandQ.g-.47)*.009+(grassQ.r-.5)*.011*(1.-gravelQ));
`;
export const qicaiNormal=`
 vec3 qp=-vViewPosition,qx=dFdx(qp),qy=dFdy(qp);
 vec3 qt=cross(qy,normal),qb=cross(normal,qx);
 float qd=dot(qx,qt);
 vec3 qg=(dFdx(qRelief)*qt+dFdy(qRelief)*qb)*sign(qd)/max(1.e-10,abs(qd));
 normal=normalize(normal-qg*inversesqrt(1.+6.*dot(qg,qg))*(1.-snow));
`;
// Original hand-coded coverage atlas. Blade, twig and needle sprays are
// reused at distance; no photos or third-party textures are embedded.
function sprays(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d'),r=rand(70819);
 const line=(a,b,x,y,w,c)=>{
  ctx.strokeStyle='rgb('+c+','+c+','+c+')';ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.stroke()
 };
 function tuft(k){
  for(let i=0;i<(k?112:255);i++){
   const t=r()-.5,x0=256+92*t,z0=492-51*r(),x=256+466*t;
   const z=23+446*t*t+r()*164;
   const d=3+4*r(),a=201+54*r();
   ctx.fillStyle='rgb('+a+','+a+','+a+')';ctx.beginPath();ctx.moveTo(x0-d,z0);ctx.quadraticCurveTo(x0+74*t,z-18,x,z);
   ctx.quadraticCurveTo(x0+67*t+d*2,z+5,x0+d,z0);ctx.fill();
   if(k)for(let j=0;j<4;j++){
    const f=.3+j*.16,a=x0+(x-x0)*f*f,b=z0+(z-z0)*(2*f-f*f);
    const u=(r()>.5?1:-1)*(21+42*r());
    line(a,b,a+u,b-23-r()*19,6+8*r(),172+83*r());
   }
  }
 }
 for(let k=0;k<4;k++){
  ctx.save();ctx.translate(k%2*512,(k>>1)*512);ctx.beginPath();ctx.rect(3,3,506,506);ctx.clip();
  if(k<2)tuft(k);else if(k===2){
   for(let i=0;i<45;i++){
    const x=16+480*i/45,a=246+sin(i*.23)*26,len=(.44+r()*.56)*209*sin((i+2)/49*pi)**.46;
    for(const side of [-1,1]){
     let b=x+(r()-.48)*72,y=a+side*len;
     line(x,a,b,y,5,205);
     for(let j=0;j<16;j++){
      const u=j/16,t=x+(b-x)*u,d=a+(y-a)*u;
      line(t,d,t+(r()-.44)*58,d+side*r()*32,3+4*r(),188+67*r());
     }
    }
   }
   line(6,256,506,255,9,204);
  }else{
   // Gaps between boughs keep the silhouette irregular even against sky.
   line(254,501,254,43,9,139);
   for(let i=0;i<43;i++){
    const v=(i+.4)/43,y=27+353*v,dir=i%2?-1:1;
    const r0=(.54+.64*r())*(.14+.86*Math.pow(v,.68))*(.68+.32*sin(v*pi));
    const w=221*dir*r0,dy=52*r()-31+15*v;
    line(254,y,254+w,y+dy,6,161);
    for(let k=0;k<25;k++){
     const f=.07+.93*r(),x=254+f*w,z=y+dy*f;
     const endX=x+(.25*r()-.063)*w,endY=z+(r()-.38)*54;
     line(x,z,endX,endY,5+r()*6,159+86*r());
     for(let a=0;a<7;a++){
      const mix=r(),m=x+(endX-x)*mix,t=z+(endY-z)*mix;
      line(m,t,m+(r()-.33)*dir*23,t+r()*19-6,4+7*r(),144+111*r());
     }
    }
   }
  }
  ctx.restore();
 }
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;
 tex.colorSpace=T.SRGBColorSpace;
 return tex;
}

const V=T.Vector3,vec=(x,y,z)=>new V(x,y,z),radial=(a,d,y)=>vec(cos(a)*d,y,sin(a)*d);
function design(seed){
 const P=[],C=[],uv=[],I=[],flow=[],r=rand(seed);
 function vert(p,k,u,v,f){
  P.push(p.x,p.y,p.z);C.push(...k);uv.push(u,v);flow.push(f)
 }
 function card(a,b,side,c,d,slot,f=0,shift=.82){
  const i=P.length/3,u=.5*(slot%2),v=slot>1?0:.5;
  const edge=side.clone().multiplyScalar(shift);
  vert(a.clone().sub(side),c,u+.003,v+.003,0);vert(a.clone().add(side),c,u+.497,v+.003,0);
  vert(b.clone().sub(edge),d,u+.003,v+.497,f);vert(b.clone().add(edge),d,u+.497,v+.497,f);
  I.push(i,i+2,i+1,i+1,i+2,i+3);
 }
 function wood(a,b,w,d,c,n=5,scar=false){
  const dir=b.clone().sub(a).normalize();
  const x=dir.clone().cross(abs(dir.z)>.91?vec(1,0,0):vec(0,0,1)).normalize(),z=dir.clone().cross(x);
  for(let j=0;j<n+(scar?1:0);j++){
   const t=tau*j/n,normal=x.clone().multiplyScalar(cos(t)).addScaledVector(z,sin(t)),id=P.length/3;
   const tone=c.map(t=>t*(.72+.38*r()));
   const dent=scar?1+.078*sin(t*4+2.73)+.062*sin(t*7+.22):1;
   vert(a.clone().addScaledVector(normal,w*dent),tone,j/n,scar?a.length():0,0);
   vert(b.clone().addScaledVector(normal,d*dent),tone,j/n,scar?b.length():0,0);
   if(scar&&j===n)break;
   let next=!scar&&j===n-1?id+2-2*n:id+2;
   I.push(id,next,id+1,id+1,next,next+1);
  }
 }
 function blade(start,angle,run,h,w,c,d,flex){
  const side=radial(angle+pi/2,w,0);
  const p=start.clone().add(radial(angle,run*.35,h*.73)),top=start.clone().add(radial(angle,run,h));
  const i=P.length/3;
  vert(start.clone().sub(side),c,0,0,0);vert(start.clone().add(side),c,0,0,0);
  const mix=d.map((a,k)=>a*.71+c[k]*.29);
  vert(p.clone().sub(side),mix,0,0,flex*.44);vert(p.add(side),mix,0,0,flex*.44);vert(top,d,0,0,flex);
  I.push(i,i+2,i+1,i+1,i+2,i+3,i+2,i+4,i+3);
 }
 function finish(){
  const g=new T.BufferGeometry();for(const [name,t,n]of [['position',P,3],['color',C,3],['uv',uv,2],['qFlex',flow,1]])g.setAttribute(name,new T.Float32BufferAttribute(t,n));
  g.setIndex(I);g.computeVertexNormals();
  const n=g.attributes.normal;
  for(let i=0;i<flow.length;i++)if(flow[i]>0){
   const v=vec(n.getX(i),abs(n.getY(i))+.57,n.getZ(i)).normalize();
   n.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
 }
 return {card,blade,wood,r,finish}
}
const bark=[.102,.072,.045],dim=[.063,.124,.062],bright=[.122,.187,.093],white=[1,1,1],black=[.55,.53,.38];
function tree(tier,kind){
 const L=design(87094+kind*907),W=design(kind+407);
 const {card,r}=L;
 const lean=kind===1?.22:.066;
 const axis=y=>vec(lean*y+.037*sin(8*y),y,.058*sin(y*3));
 if(tier===2){
  for(let j=0;j<3;j++)
   card(axis(-.02),axis(1.025),radial(j*pi/3,1.18,0),dim,bright,3,.041,1);
  return [L.finish()];
 }
 const steps=tier===0?12:3;
 for(let j=0;j<steps;j++){
  const t=j/steps,u=(j+1)/steps;
  W.wood(axis(j?t:-.09),axis(u),(.11*(1-t)+.005)*(j?1:1.48),.11*(1-u)+.005,bark,tier===0?9:5);
 }
 const wide=kind===1,base=wide?.37:.19,N=tier===0?57:23;
 for(let j=0;j<N;j++){
  const t=j/N,y=base+(1-base)*t,a=2.39996*j+.11*r(),s=axis(y);
  const length=(.76+.32*r())*(1-.91*t)**(wide?.51:.66);
  const arch=wide?.014:.034,tip=s.clone().add(radial(a,length,(-.025+arch+.036*r())*(1-t)));
  const middle=s.clone().lerp(tip,.47);middle.y-=arch*(.73+.35*r())*(1-t);
  if(!tier){
   W.wood(s,middle,.024*(1-t)+.009,.009,bark,4);W.wood(middle,tip,.011,.002,bark,3);
  }
  const tint=(.65+.52*t)*(.84+.39*r()),c=dim.map(v=>v*tint*.71),d=bright.map(v=>v*tint);
  const h=tier===0?.062:.141;
  card(s,tip,radial(a+pi/2,(tier?.33:.133)*length+.097,h*.26),c,d,2,.039,.68);
  card(middle.clone().lerp(s,.62),tip,radial(a+pi/2,.058,h*(1-.56*t)),c,d,2,.037,.72);
  if(!tier)for(let l=0;l<7;l++){
   const f=.24+.092*l,at=middle.clone().lerp(f>.5?tip:s,abs(2*f-1)),angle=a+(l%2?1:-1)*(.57+.26*r());
   const end=at.clone().add(radial(angle,(.28+.18*r())*(1-f)*length,-.046*(1-t)+.025*r()));
   card(at,end,radial(angle+pi/2,.138*(1-t)+.043,.026),c,d,2,.046);
  }
 }
 // A narrow leader, sparser and more asymmetrical on the hemlock-like form.
 for(let j=0;j<3;j++)card(axis(.86),axis(1),radial(j*pi/3,.174,0),dim,bright,2,.048,.15);
 return [L.finish(),W.finish()];
}
function field(kind,low){
 const g=design(8351+kind*111),{r,card,blade,wood}=g;
 if(low){
  for(let j=0;j<(kind===0?3:4);j++)card(vec(0,-.19,0),radial(.13,.12,1),radial(j*pi/(kind===0?3:4),kind===0?.87:.78,0),black,white,kind===0?0:1,.048,1);
 }else if(kind===0){
  for(let i=0;i<65;i++){
   const a=i*2.39996,d=r(),p=radial(a,d*.29,-.127);
   const c=white.map((v,j)=>(.68+.59*r())*(j===2?.84:1));
   blade(p,a,.13+.43*d,.58+.54*(1-d)+r()*.19,.013+.016*r(),black,c,.046);
  }
 }else{
  const cane=kind===1,N=cane?15:8;
  for(let i=0;i<N;i++){
   const a=i*2.4,b=r(),p=radial(a,.181*b,-.14),end=p.clone().add(radial(a,.39*b,.98+.19*r()-.38*b));
   wood(p,end,cane?.011:.02,.006,[.31,.31,.18],3);
   for(let j=0;j<8;j++){
    const q=p.clone().lerp(end,.43+.073*j),ang=a+2.41*j;
    const c=white.map(v=>.52+.61*r());
    blade(q,ang,(cane?.39:.26)*(.65+.42*r()),.093+.16*r(),cane?.032:.071,black,c,.048)
   }
  }
 }
 return g.finish();
}
function stone(){
 let v=new T.IcosahedronGeometry(1,0),p=v.attributes.position,c=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=.85+.164*sin(x*7+z*9+y);
  p.setXYZ(i,f*x+.18*y,y*f+.12*x,z*f);c.push(.79+.17*y,.82+.17*y,.84+.18*y);
 }
 v.setAttribute('color',new T.Float32BufferAttribute(c,3));v.setAttribute('qFlex',new T.Float32BufferAttribute(new Float32Array(p.count),1));v.computeVertexNormals();return v;
}
function relic(k){
 const {r,wood,finish}=design(81+k),twig=rand(736+k);
 const bleached=[.251,.201,.158],charred=[.104,.076,.052];
 const prev=vec(0,-.37,0),wid=k?.118:.256;
 for(let j=0;j<7;j++){
  const q=vec((j+1)*(k?.117:.58),(k?.65:.071)*(j+1)+.17*r(),.25*r());
  wood(prev,q,wid*(1-j*.12),wid*(.88-j*.121),j%2===0&&k?charred:bleached,17,true);
  if(j<6){
   const t=q.clone().add(radial(j*2.39,.42+r()*.56,.245+r()*.52));
   const limb=vec(...q.toArray()).lerp(t,.58).add(radial(j*2.39+.65,.063,.074));
   wood(q,limb,.078,.048,bleached,9,true);wood(limb,t,.048,.033,bleached,7,true);
   const tip=t.clone().add(radial(j*2.39+.5+.9*twig(),.21+.22*twig(),twig()*.33-.03));
   wood(t,tip,.033,.012,bleached,6,true);
   if(j%3!==0){
    const spur=t.clone().add(radial(j*2.39-1.1,.18+.18*twig(),.23*twig()));
    wood(t,spur,.022,.009,charred,6,true);
    wood(spur,spur.clone().add(radial(j*2.39+.06,.18,.13)),.01,.0024,bleached,5,true);
   }
  }
  prev.copy(q);
 }
 if(!k)for(let i=0;i<10;i++){
  const a=i*2.4,q=radial(a,.41,.12+sin(a)*.46);
  wood(vec(0,.09,0),q,.134,.069,bleached,8,true);wood(q,q.clone().add(radial(a+.41,r()*.62,.27*sin(a))),.083,.022,bleached,7,true);
 }
 return finish();
}

function materials(U,eye,map,fade,stone=false,meadow=false,relic=false){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map,alphaTest:map?.21:0});
 const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,map,alphaTest:map?.21:0});
 for(const mat of [m,d]){
  mat.customProgramCacheKey=()=>'alpine-33-'+(stone?'rock':meadow?'field':relic?'relic':'plants');
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{qcEye:{value:eye},qcFade:{value:fade},qcTime:U.clockT,qcDamp:U.wet,qcFrost:U.snow,qcGrit:U.grit,qcCloud:U.billow,qcSolar:U.solar});
   s.vertexShader='attribute float qFlex; uniform vec3 qcEye;uniform vec4 qcFade;uniform float qcTime;varying vec3 qcPos,qcMix;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 rootQ=instanceMatrix[3].xyz;
    vec3 bindQ=(instanceMatrix*vec4(position,1.)).xyz;
    float phaseQ=fract(dot(fract(rootQ.xz*vec2(.121,.717)),vec2(18.78,45.31)));
    float rangeQ=length(qcEye-rootQ)*(.975+.05*phaseQ);
    qcMix=vec3(smoothstep(qcFade.z,qcFade.w,rangeQ),smoothstep(qcFade.x,qcFade.y,rangeQ),phaseQ);
    float waveQ=sin(dot(bindQ.xz,vec2(.71,.26))+qcTime*1.63)+.39*cos(dot(bindQ.xz,vec2(1.52,-1.51))+qcTime*3.9);
    float windQ=.52+.28*sin(.112*bindQ.x+.151*bindQ.z+qcTime*.71);
    vec3 driftQ=qFlex*windQ*waveQ*vec3(.77,.04,-.51);
    transformed+=transpose(mat3(instanceMatrix))*driftQ/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
    qcPos=bindQ+driftQ;
   `).replace('#include <project_vertex>',`
    #include <project_vertex>
    if(qcMix.x>=qcMix.y)gl_Position=vec4(2.,2.,2.,1.);
   `);
   s.fragmentShader='varying vec3 qcPos,qcMix;uniform float qcDamp,qcFrost;uniform sampler2D qcGrit,qcCloud;uniform vec3 qcSolar;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(qcMix.x>0.||qcMix.y<1.){
     float nQ=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+qcMix.z);
     if(nQ<qcMix.x||nQ>=qcMix.y)discard;
    }
   `);
   
   if(mat===m&&relic){
    s.vertexShader='varying vec2 qcBark;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nqcBark=uv;');
    s.fragmentShader='varying vec2 qcBark;\n'+s.fragmentShader;
   }
   if(mat===m&&meadow)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    vec3 upQ=mat3(viewMatrix)*vec3(0.,1.,0.);
    normal=normalize(normal*.31+upQ*.88);
   `).replace('#include <map_fragment>',`
    #include <map_fragment>
    diffuseColor.rgb=.69+.37*diffuseColor.rgb;
   `);
   if(mat===m)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 acQ=qcPos.xz+qcPos.y*vec2(-.37,.612);
    vec3 bitsQ=texture2D(qcGrit,acQ*1.61).rgb;
    vec3 washQ=texture2D(qcCloud,acQ*.36).rgb;
    ${stone?`
    float lichenQ=smoothstep(.53,.75,.58*washQ.r+.31*bitsQ.g+.18*bitsQ.r);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.087,.12,.024),lichenQ*.62);
    diffuseColor.rgb*=.41+.59*bitsQ.g+.67*bitsQ.b+.23*washQ.r;
    `:`
    diffuseColor.rgb*=.72+.37*bitsQ.b+.23*washQ.g;
    `}
    ${relic?`
    vec2 grainQ=qcBark*vec2(6.,.63)+.021*washQ.br;
    float fibreQ=texture2D(qcGrit,grainQ).r;
    float cutQ=abs(fract(qcBark.x*15.+.53*fibreQ+.36*washQ.g)-.5);
    float crackQ=(1.-smoothstep(.005,.086,cutQ))*smoothstep(.28,.68,washQ.r);
    diffuseColor.rgb*=.44+.68*fibreQ+.38*bitsQ.b-.54*crackQ;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.116,.074),.26*smoothstep(.38,.68,washQ.r));
    `:''}
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.29*qcDamp),vec3(.72,.76,.79),qcFrost*(.49+.4*bitsQ.r));
   `).replace('#include <opaque_fragment>',`
    ${stone?'':`vec3 qcRay=normalize(qcPos-cameraPosition);
    float qcLight=pow(max(0.,dot(qcRay,qcSolar)),3.)*smoothstep(.001,.3,qcSolar.y);
    outgoingLight+=diffuseColor.rgb*vec3(.98,.87,.59)*(${meadow?'.136':'.057'}+.16*qcLight)*(1.-.64*qcDamp);
    `}
    #include <opaque_fragment>
   `);
  };
 }
 return [m,d]
}
function batch(group,geo,materials,name,cap,shadows){
 let pages=[],count=0;
 function page(){
  const mesh=new T.InstancedMesh(geo,materials[0],cap);mesh.customDepthMaterial=materials[1];
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);
  mesh.receiveShadow=true;mesh.castShadow=shadows;mesh.frustumCulled=false;mesh.name='七彩湖・'+name;
  mesh.visible=false;mesh.count=0;
  mesh.instanceColor.setUsage(T.DynamicDrawUsage);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  pages.push(mesh);group.add(mesh);return mesh
 }
 return {
  push(p){
   const mesh=pages[floor(count/cap)]||page(),i=count%cap;count++;
   const m=mesh.instanceMatrix.array,j=i*16,u=sin(p.a),v=cos(p.a);
   m[j]=v*p.w;m[j+2]=u*p.w;m[j+5]=p.h;m[j+8]=-u*p.l;m[j+10]=v*p.l;m[j+12]=p.x;m[j+13]=p.y;m[j+14]=p.z;m[j+15]=1;
   mesh.instanceColor.setXYZ(i,p.color[0],p.color[1],p.color[2]);
  },
  flush(){
   let left=count;
   for(const mesh of pages){
    mesh.count=max(0,min(left,cap));left-=cap;mesh.visible=!!mesh.count;
    if(mesh.count)for(const v of [mesh.instanceMatrix,mesh.instanceColor]){
      v.clearUpdateRanges();v.addUpdateRange(0,mesh.count*v.itemSize);v.needsUpdate=true;
    }
   }
   const drawn=count;count=0;return drawn;
  }
 }
}
const coord=(i,j)=>i*32768+j;
function gate(g){
 const strips=new Map();
 function mark(nodes,w){
  for(let i=1;i<nodes.length;i++){
   const [x,,z]=nodes[i-1],[a,,b]=nodes[i],dx=a-x,dz=b-z;
   if(Math.hypot(x-X,z-Z)>2130&&hypot(a-X,b-Z)>2130)continue;
   const width=typeof w==='number'?w*.5:max(w[i-1],w[i])*.5;
   const q=width+5,line={x,z,dx,dz,width,ratio:1/max(.001,dx*dx+dz*dz)};
   for(let m=floor((min(x,a)-q)/32);m<=floor((max(x,a)+q)/32);m++)for(let n=floor((min(z,b)-q)/32);n<=floor((max(z,b)+q)/32);n++){
    const k=coord(m,n);if(!strips.has(k))strips.set(k,[]);strips.get(k).push(line)
   }
  }
 }
 mark(g.route,g.widths);for(const b of g.branches)mark(b.points,b.width);
 return (x,z,w)=>{
  if((x-9750.803)**2+(z-150.317)**2<(3.5+w)**2||g.lakePlantClear?.(x,z,w))return true;
  const lines=strips.get(coord(floor(x/32),floor(z/32)));
  if(lines)for(const e of lines){
   const a=x-e.x,b=z-e.z,t=sat((a*e.dx+b*e.dz)*e.ratio);
   if((a-e.dx*t)**2+(b-e.dz*t)**2<(e.width+w+.12)**2)return true;
  }
  return false;
 }
}

export function qicaiPlants(group,g,U,raster,mobile){
 const map=raster.image.data,earth=g.earth,clear=gate(g),distance=qicaiRegion(g);
 const ultra=!mobile&&g.forestUltra,eye=new T.Vector3(),cache=new Map(),under=new Map(),brush=new Map();
 const root=new T.Group();root.name='七彩湖・高山植群';group.add(root);
 const out=g.qicaiPlantStats={ultra,treeTypes:2};
 let layers,ready=false;
 const R=mobile?221:ultra?785:476;
 const near=mobile?26:ultra?68:49,mid=mobile?91:ultra?242:175,meadow=mobile?41:ultra?126:79,blade=mobile?9:ultra?21:15;
 const basinRadius=mobile?0:ultra?445:294;
 const tags=['叢生髮草','高山箭竹','矮灌木','礫岸','苔岩','根株','枯梢'];
 function init(){
  const atlas=sprays(),all=[];
  const join=(name,forms,mapCount,range,cap,shadow,stone=false)=>{
   const fade=new T.Vector4(...range),pools=forms.map((v,i)=>batch(root,v,materials(U,eye,i<mapCount?atlas:null,fade,stone,tags.slice(0,3).includes(name),tags.slice(5).includes(name)),name,cap,shadow));
   all.push(...pools);
   return (p,d)=>{if(d<max(0,range[0]-.05*range[0]-6)||d>range[3]*1.05+6)return;for(const k of pools)k.push(p)};
  }
  const crowns=[0,1].map(k=>[0,1,2].map(t=>join(k?'鐵杉型':'雲杉型',tree(t,k),1,[[-4,-2,near*.67,near],[near*.67,near,mid*.67,mid],[mid*.67,mid,R*.72,R]][t],[225,1512,11300][t],t===0)));
  const low=[0,1,2].map(k=>[
   join(tags[k],[field(k,false)],0,[-4,-2,.61*blade,blade],k===0?5800:1600,ultra),
   join(tags[k],[field(k,true)],1,[.61*blade,blade,.52*meadow,meadow],k===0?13600:6400,false)
  ]);
  const extras=[stone(),stone(),relic(0),relic(1)].map((v,k)=>join(tags[k+3],[v],0,[-4,-2,...[[13,24],[43,82],[140,205],[140,205]][k]],k===0?5104:k===1?1828:12,k!==0,k<2));
  const belts=[join('高山箭竹',[field(1,true)],1,[meadow*.54,meadow*.92,basinRadius*.72,basinRadius],26000,false),
    join('矮灌木',[field(2,false)],0,[-4,-2,blade*1.6,blade*2.1],80,ultra),
    join('矮灌木',[field(2,true)],1,[blade*1.6,blade*2.1,basinRadius*.72,basinRadius],5000,false)];
  layers={crowns,low,extras,all,belts};ready=true;
 }
 // Match the distant CHM pass to the close pass including exclusion
 // zones. The distant renderer receives the same two indexed samples.
 function crownWidth(x,z,h,v,t){
  const wide=v<.52+.18*sin(x*.042+z*.04);
  return min(6.4,h*(wide?.486:.352))*(.88+.29*t);
 }
 function crownClear(x,z,w){
  return !clear(x,z,w*.79+.32)&&distance(x,z)>=max(2,w*.76)&&(x-9750.803)**2+(z-150.317)**2>=100;
 }
 g.lakeCrownAllowed=(x,z,H,v,t)=>!inside(x,z)||crownClear(x,z,crownWidth(x,z,H+.27,v,t));
 function treeBlock(i,j){
  const id=coord(i,j);
  let b=cache.get(id);if(b)return b;
  b=[];cache.set(id,b);
  const mx=i*8+2000,mz=j*8+1250;
  for(let z0=mz;z0<mz+8;z0++)for(let x0=mx;x0<mx+8;x0++){
   const n=x0+z0*4096,H=map[n];if(H<5)continue;
   // Same offset as the distant CHM proxy so position and height agree.
   const r=rand(imul(n^imul(z0,7393),2654435761));
   const x=x0*8-15996+6.8*(r()-.5),z=z0*8-9996+6.8*(r()-.5);
   if(!inside(x,z))continue;
   const Y=earth(x,z),v=r(),t=r(),h=H+.27;
   if(Y<1500)continue;
   const wide=v<.52+.18*sin(x*.042+z*.04);
   const w=crownWidth(x,z,h,v,t);
   if(!crownClear(x,z,w))continue;
   const tone=.49+.42*r();
   b.push({x,y:Y-.235,z,a:tau*r(),kind:+wide,h,w,l:w*(.82+.32*r()),color:[tone*(.68+.39*t),tone*.94,tone*(.83+.25*v)]});
  }
  return b;
 }
 g.lakeTreeBlocked=(x,z,r=.30)=>{
  for(let i=floor((x-r-1)/64);i<=floor((x+r+1)/64);i++)for(let j=floor((z-r-1)/64);j<=floor((z+r+1)/64);j++)
   for(const p of treeBlock(i,j))if((x-p.x)**2+(z-p.z)**2<(r+.071*p.w)**2)return true;
  return false;
 };
 function brushCell(i,j){
  const id=coord(i,j);
  let b=brush.get(id);if(b)return b;
  b=[];brush.set(id,b);
  const r=rand(imul(i+105,0xb8527)^imul(j+61,0xaba9c));
  // Small canopies 2–4 m mapped below the tree height limit are represented
  // by low scrub, without attributing a species, stems or collisions.
  for(let v=j*4;v<j*4+4;v++)for(let u=i*4;u<i*4+4;u++){
   const a=(u+2000)+4096*(v+1250),q=map[a],H=map[a]||0;
   if(!Number.isFinite(q)||H>=5)continue;
   const open=H<2;
   const cx=u*8+4,cz=v*8+4;
   const density=.41+.26*sin(cx*.042+cz*.104)+.24*cos(cx*.131-cz*.079);
   for(let k=0;k<(open?9:4);k++){
    const x=cx+(r()-.5)*8,z=cz+(r()-.5)*8;
    if(!inside(x,z))continue;
    const f=.29*sin(x*.42+z*.07)+.28*cos(z*.58-x*.233)+.18*sin(z*.143+x*1.58);
    if((open&&r()>.083+.72*density+f*.56)||distance(x,z)<4.6)continue;
    const y=earth(x,z);if(y<1500)continue;
    const slope=hypot(earth(x+1,z)-y,earth(x,z+1)-y);
    if(slope>.84||clear(x,z,open?.66:1.48))continue;
    const scale=(.81+.33*r())*(.82+.17*density+.17*f);
    const w=scale*(open?1.54+.61*r():.48*H+.51),h=scale*(open?.51+.46*r():H*(.69+.37*r()));
    const m=.73+.48*r(),c=sat(.49+.22*sin(.044*x+.032*z)+.23*cos(.075*z-.053*x)+.24*f);
    b.push({x,z,y:y-(open?.12:.19)*h,kind:+!open,a:r()*tau,w,h,l:w*(.68+.33*r()),
     color:open?[(.101+c*.11)*m,(.111+c*.066)*m,.039*m]:[.059*m,.078*m,.031*m]});
   }
  }
  return b;
 }
 function patch(i,j,detail){
  const id=coord(i,j)*2+detail;
  let b=under.get(id);if(b)return b;
  b=[];under.set(id,b);
  const r=rand(imul(i+392,0x45df14b)^imul(j+31,0x159a55e5)^imul(391,detail));
  const s=12,beach=distance(i*s+6,j*s+6)<17;
  if(detail&&!beach&&mobile)return b;
  const n=detail?(beach?1045:218):(mobile?96:ultra?384:252);
  for(let k=0;k<n;k++){
   const x=i*s+s*r(),z=j*s+s*r();if(!inside(x,z))continue;
   const shore=distance(x,z);if(shore<.115)continue;
   const h=earth(x,z);if(h<1500)continue;
   const shade=sat((map[(2000+floor(x/8))+4096*(1250+floor(z/8))]-1)/8);
   const coast=shade*.23+sin(.42*x+.07*z)+.82*cos(z*.58-x*.233)+.33*sin(.143*z+1.58*x);
   const dx=earth(x+.77,z)-h,dz=earth(x,z+.77)-h,steep=sat(hypot(dx,dz)*1.35);
   const exposure=sat(.58+.22*sin(.044*x+.11*sin(z*.081)+.032*z)+.23*cos(.075*z-.053*x)+.24*dx-.29*dz-.24*shade);
   const marsh=(x-10325)**2+(z-849)**2<119**2;
   const limit=1.62+(1-steep)*(marsh?2.31:4.21)+coast*.56;
   const bare=shore<limit+(r()-.5)*.93;
   const rock=bare||r()<.033+.14*steep*steep;
   let kind,w,y,l,color,offset;
   if(detail){
    if(!rock||(!bare&&r()>.45))continue;
    w=.013+.113*r()**3;y=w*(.27+.62*r());l=w*(.57+.6*r());offset=-.09*y;
    const c=(.08+.38*r())*(shore<.55?.63:1);
    color=[c,c*(.77+.17*r()),c*(.57+.36*r())];kind=3;
   }else if(rock){
    if(bare?r()>.31:r()>.14)continue;
    w=bare?.048+.42*r()**4:.07+.43*r()**4;y=w*(.36+.5*r());l=w*(.53+.66*r());offset=-.21*y;
    const c=.063+.23*r();color=[c,c*(.81+.17*r()),c*(.68+.37*r())];kind=4;
   }else{
    const step=(x-9750.803)**2+(z-150.317)**2;
    if(steep>.84||r()<.19*shade+.31*max(0,.49-coast)*.63)continue;
    const shrub=sat(.23+.21*coast+.39*shade+.14*dz);
    kind=step<49?0:r()<shrub*.19?2:r()<shrub*.85?1:0;
    const s=step<49?.39:shade?.74:1,scale=(.70+.58*r())*s*(.88+.09*coast);
    w=scale*(kind===0?.95:kind===1?1.02:1.07);
    l=w*(.73+.45*r());y=scale*(kind===0?.21+.22*r():kind===1?.47+.31*r():.44+.54*r());
    offset=-.015;
    const f=(.71+.384*r())*(1-.31*shade);
    color=kind===0?[f*(.139+.201*exposure),f*(.157+.108*exposure),f*(.053+.031*exposure)]:
     kind===1?[f*(.117+.122*exposure),f*(.142+.067*exposure),f*.043]:[.099*f,.125*f,.041*f];
   }
   if(clear(x,z,kind===3?.014:w*.52))continue;
   b.push({x,z,y:h+offset,kind,w,l,h:y,a:r()*tau,color});
  }
  return b;
 }
 // A few inferred remnants at the pebbled margins. Avoid occupied tracks,
 // structured clearings, and the water polygon. Not point-surveyed locations.
 const snags=[];
 for(const [j,lake]of g.river.lakes.entries()){
  const p=lake[j?15:lake.length-2],q=lake[j?16:lake.length-1];
  for(const k of [0,1])for(let i=0;i<65;i++){
   const t=.18+k*.39+(.01*i)% .17;
   const x=p[0]+t*(q[0]-p[0])+sin(i*2.4)*(1+.17*i),z=p[2]+t*(q[2]-p[2])+cos(i*2.4)*(1+.17*i);
   const d=distance(x,z);
   if(d<(k?3:.65)||d>(k?8:3.15)||clear(x,z,k?.66:1.7))continue;
   const y=earth(x,z);if(y<1500)continue;
   snags.push({x,z,y:y-.12,kind:k+5,w:.86,h:k?.65:.85,l:.84,a:Math.atan2(q[2]-p[2],q[0]-p[0]),color:white});break;
  }
 }
 out.snags=snags;
 let x=Infinity,z=Infinity,y=Infinity;
 function update(p){
  eye.copy(p);
  if((p.x-x)**2+(p.z-z)**2+(p.y-y)**2<3.7**2)return;
  x=p.x;z=p.z;y=p.y;
  const dist=hypot(x-X,z-Z);
  if(dist>2010+R){root.visible=false;return}
  root.visible=true;if(!ready)init();
  const counts=Array(7).fill(0);
  let trees=0;
  // Dynamic pages recycle GPU storage. A whole cell beyond each blend
  // radius is prepared; tree roots never move with the camera.
  function add(o){
   const d=hypot(o.x-x,o.z-z,o.y-y);
   if(d>(o.kind>=5?230:o.kind===4?93:o.kind===3?30:meadow*1.06+7))return;
   counts[o.kind]++;
   if(o.kind<3){layers.low[o.kind][0](o,d);layers.low[o.kind][1](o,d)}
   else layers.extras[o.kind-3](o,d);
  }
  const radius=R*1.05+8;
  for(let i=floor((x-radius)/64);i<=floor((x+radius)/64);i++)for(let j=floor((z-radius)/64);j<=floor((z+radius)/64);j++){
   if((i*64+32-x)**2+(j*64+32-z)**2>(radius+46)**2)continue;
   for(const t of treeBlock(i,j)){
    const d=hypot(t.x-x,t.z-z,t.y-y);if(d>radius)continue;
    trees++;for(const submit of layers.crowns[t.kind])submit(t,d);
   }
  }
  out.belt=[0,0];
  const farRadius=basinRadius*1.05+9;
  if(basinRadius&&dist<2000+farRadius&&abs(y-earth(x,z))<farRadius*1.6){
   for(let i=floor((x-farRadius)/32);i<=floor((x+farRadius)/32);i++)for(let j=floor((z-farRadius)/32);j<=floor((z+farRadius)/32);j++){
    if((i*32+16-x)**2+(j*32+16-z)**2>(farRadius+23)**2)continue;
    for(const o of brushCell(i,j)){
     const d=hypot(o.x-x,o.z-z,o.y-y);if(d>farRadius)continue;
     out.belt[o.kind]++;
     if(o.kind){layers.belts[1](o,d);layers.belts[2](o,d)}
     else layers.belts[0](o,d);
    }
   }
  }
  for(const id of brush.keys()){
   const i=Math.round(id/32768),j=id-i*32768;
   if((i*32+16-x)**2+(j*32+16-z)**2>(farRadius+83)**2)brush.delete(id);
  }
  if(dist<2160&&abs(y-earth(x,z))<316){
   const range=meadow*1.06+8;
   for(let i=floor((x-range)/12);i<=floor((x+range)/12);i++)for(let j=floor((z-range)/12);j<=floor((z+range)/12);j++){
    const sq=(i*12+6-x)**2+(j*12+6-z)**2;
    if(sq>(range+9)**2)continue;
    for(const o of patch(i,j,0))add(o);
    if(sq<40**2)for(const o of patch(i,j,1))add(o);
   }
   for(const o of snags)add(o);
  }
  for(const id of under.keys()){
   const c=floor(id/2),i=Math.round(c/32768),j=c-i*32768;
   if((i*12+6-x)**2+(j*12+6-z)**2>(meadow+64)**2)under.delete(id);
  }
  for(const id of cache.keys()){
   const i=Math.round(id/32768),j=id-i*32768;
   if((i*64+32-x)**2+(j*64+32-z)**2>(radius+145)**2)cache.delete(id);
  }
  out.trees=trees;out.counts=counts;out.sizes=layers.all.map(k=>k.flush());out.groundSectors=under.size;out.treeSectors=cache.size;
 }
 return update;
}
