// Travel Hualien, 大禹嶺. Junction from the existing map, approximated post and panel dimensions.
// Original canvas lettering, no captured pixels. This is game wayfinding only.
import * as T from '../vendor/three.module.min.js';
import {atRoad,tween} from '../taroko/passWorks.js';
const {abs,cos,sin,min,max}=Math;
const hub=[-41491.69,2564.87,100910.47];
const clip=t=>max(0,min(1,t));
// Grounded on the unmodified road frames. Dimensions beyond the surveyed
// carriageway are visual approximations, not new lanes or physical barriers.
function approach(node,g){
 if(!g?.lookup)return;
 const branch=g.lookup.get('is-hehuan_0_14'),link=g.lookup.get('is-dayuling_0_1'),down=g.lookup.get('is-cross8_4237_4591');
 if(!branch||!link||!down)return;
 const sample=(road,s)=>{
  const n=road.dist.findIndex(t=>t>s);
  if(n<1)return atRoad(road,n===-1?road.dist.length-1:0);
  return tween(atRoad(road,n-1),atRoad(road,n),s)
 };
 const frame=s=>s<=0?sample(link,link.dist.at(-1)+s):sample(down,s);
 const p=(s,w,h)=>frame(s).pt(-w,h);
 const geom=(name,mat)=>{
  const xyz=[],uv=[],rgb=[],loc=new T.Vector3();
  const put=(a,u,v,col)=>{
   loc.set(...a);loc.x-=hub[0];loc.y-=hub[1];loc.z-=hub[2];loc.applyAxisAngle(new T.Vector3(0,1,0),1.08);
   xyz.push(...loc);uv.push(u,v);rgb.push(...col)
  };
  return {
   tri(a,b,c,r){for(const v of [a,b,c])put(v[0],v[1],v[2],v[3]||r)},
   quad(a,b,c,d,r){this.tri(a,b,c,r);this.tri(a,c,d,r)},
   finish(){
    const b=new T.BufferGeometry();
    for(const [key,data,n]of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])b.setAttribute(key,new T.Float32BufferAttribute(data,n));
    b.computeVertexNormals();
    const mesh=new T.Mesh(b,mat);mesh.name=name;mesh.receiveShadow=true;node.add(mesh)
   }
  }
 };
 const yellow=geom('台14甲 • 近路口槽化線',new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 const width=t=>.188+.45*clip((13.1-t)/4.5)*clip((t-5.9)/.72);
 const stripe=(s,t,u,v,a,b,k)=>{
  const q=(d,x)=>[sample(branch,d).pt(x,.049),d,x];
  yellow.quad(q(s,u),q(s,v),q(t,b),q(t,a),[.91*k,.604*k,.123*k]);
 };
 for(let i=0;i<60;i++){
  const from=5.9+i*.12,to=from+.12;
  for(const d of [-1,1]){
   const a=width(from),b=width(to);
   stripe(from,to,d*a,d*(a-.112),d*b,d*(b-.112),.79+.09*sin(i*31))
  }
 }
 // The hatch is visual only. Avoid coplanar duplicates over the centre lines.
 for(let i=0;i<7;i++){
  const m=6.32+i*.83,w=width(m)-.098;
  const a=(t,x)=>[sample(branch,t).pt(x,.051),t,x];
  yellow.quad(a(m,-w),a(m+.135,-w),a(m+.49,w),a(m+.355,w),[.81,.522,.106])
 }
 yellow.finish();
 // Approximate batter of the uphill retaining face. The 20 m DTM rises
 // roughly 3.5–4 m above the centreline at an 11 m offset near the fork.
 const rock=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96});
 rock.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 slopeUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslopeUV=uv;');
  shader.fragmentShader=`varying vec2 slopeUV;
   float whash(vec2 n){ vec3 a=fract(n.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float wn(vec2 u){vec2 i=floor(u),f=fract(u);f=f*f*(3.-2.*f);
    return mix(mix(whash(i),whash(i+vec2(1.,0.)),f.x),mix(whash(i+vec2(0.,1.)),whash(i+1.),f.x),f.y);}
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 q=slopeUV;
   float clump=wn(q*vec2(2.7,1.7))*.5+wn(q*8.)*.3+wn(q*17.)*.2;
   float fleck=wn(q*57.);
   diffuseColor.rgb*=.39+.67*clump+.48*fleck;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.108,.124,.047),.84*smoothstep(.52,.82,clump+.09*fleck));
   diffuseColor.rgb+=vec3(.3,.285,.26)*smoothstep(.68,.84,fleck*.42+clump*.58);
  `);
 };
 const wall=geom('大禹嶺 • 山側擋牆與坡腳',rock);
 const toe=s=>7.24+1.96*clip((s+8)/8)+.14*sin(1.6*s);
 const base=(s,h)=>{
  const t=clip((s+15)/3.4)*clip((12-s)/3.8);
  const top=2.42+.12*cos(s*.94)+.2*sin(s*.41);
  const y=t*top*h-.62*(1-t)+.065;
  return [p(s,toe(s)+h*.57+.044*sin(s*11.4+h*21),y),s,y]
 };
 for(let i=0;i<84;i++){
  const a=-14.8+i*.317,b=a+.317;
  const z=(s,w,h)=>[p(s,w,h),s,w];
  wall.quad(z(a,toe(a),-2.85),z(b,toe(b),-2.85),base(b,0),base(a,0),[.145,.122,.084]);
  wall.quad(z(a,3.47,-.119),z(b,3.47,-.119),base(b,0),base(a,0),[.186,.166,.14]);
  for(let j=0;j<6;j++){
   const h=j/6,k=(j+1)/6,c=.122+.032*sin(i*13+j*315);
   wall.quad(base(a,h),base(b,h),base(b,k),base(a,k),[c*1.08,c,c*.84]);
  }
  const outer=s=>z(s,13.4,base(s,1)[2]+.55);
  wall.quad(base(a,1),base(b,1),outer(b),outer(a),[.09,.12,.041]);
  wall.quad(outer(a),outer(b),z(b,15.2,-1.3),z(a,15.2,-1.3),[.09,.092,.044])
 }
 wall.finish()
}
function build(group,g){
 const node=new T.Group();
 node.position.set(...hub);node.rotation.y=-1.08;node.name='大禹嶺 • 台8';
 const steel=new T.MeshStandardMaterial({color:0xa1a7a7,roughness:.43,metalness:.39});
 function bar(x,y,X,Y,r,mat=steel){
  const m=new T.Mesh(new T.CylinderGeometry(r,r,Math.hypot(X-x,Y-y),10),mat);
  m.rotation.z=-Math.atan2(X-x,Y-y);m.position.set((X+x)/2,(Y+y)/2,0);node.add(m)
 }
 approach(node,g);
 bar(0,-2,0,4.76,.095);
 const concrete=new T.MeshStandardMaterial({color:0x928b7e,roughness:.95});
 const foot=new T.Mesh(new T.BoxGeometry(.53,1.29,.48),concrete);foot.position.y=-.501;node.add(foot);
 for(const h of [.211,3.03,3.82,4.41,4.68])bar(0,h-.041,0,h+.041,.113);
 for(const h of [3.59,4.19,4.59])bar(-.043,h,.043,h,.018);
 for(const d of [-1,1]){
  bar(0,4.43,d*2.85,4.43,.056);const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,3.41,0),new T.Vector3(.184*d,4.27,0),new T.Vector3(1.16*d,4.42,0));
  node.add(new T.Mesh(new T.TubeGeometry(curve,12,.054,8,false),steel));
  bar(d*.72,4.42,d*.72,4.57,.041);bar(d*.73,4.5,d*2.87,4.5,.023);
  const cv=document.createElement('canvas'),list=d===1?[['梨 山','Lishan','←'],['天 祥','Tianxiang','→'],['太 魯 閣','Taroko','→']]:[['福壽山農場','Fushoushan Farm','←'],['雪霸國家公園','Shei-Pa National Park','←']];
  cv.width=768;cv.height=list.length*211;
  const ctx=cv.getContext('2d');
  ctx.fillStyle=d===1?'#935a3c':'#78583d';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.font='bold 100px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=ctx.strokeStyle='#fffde8';ctx.lineWidth=8;
  for(const [i,[han,en,arrow]]of list.entries()){
   ctx.save();ctx.translate(0,i*211);
   ctx.strokeRect(4,4,760,204);
   ctx.font='bold 127px sans-serif';ctx.fillText(arrow,arrow==='←'?104:669,97);
   if(d===1){
    ctx.save();ctx.translate(arrow==='←'?253:514,108);ctx.fillStyle='#225593';ctx.beginPath();ctx.roundRect(-67,-72,134,144,50);ctx.fill();ctx.stroke();ctx.restore();
    ctx.font='bold 98px Arial';ctx.fillText('8',arrow==='←'?253:514,110)
   }
   const x=d<0?463:arrow==='←'?528:234;
   ctx.font='bold 101px Microsoft JhengHei, sans-serif';ctx.fillText(han,x,70,d<0?532:386);
   ctx.font='bold 51px Arial';ctx.fillText(en,x,164,d<0?532:383);ctx.restore()
  }
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const m=new T.Mesh(new T.PlaneGeometry(2.53,2.53*cv.height/768),new T.MeshStandardMaterial({map:tex,roughness:.67}));
  m.position.set(d*2.08,4.27,.125);node.add(m);
  const back=new T.Mesh(new T.BoxGeometry(2.56,2.53*cv.height/768+.026,.067),steel);back.position.set(d*2.08,4.27,.076);node.add(back)
 }

 const strip=new T.CylinderGeometry(.106,.106,1.25,36,1,true);
 const wrap=document.createElement('canvas');wrap.width=128;wrap.height=256;const paint=wrap.getContext('2d');
 paint.fillStyle='#24221e';paint.fillRect(0,0,128,256);paint.fillStyle='#d2a739';
 for(let i=-2;i<6;i++){paint.beginPath();paint.moveTo(0,64*i);paint.lineTo(128,64*i+64);paint.lineTo(128,64*i+96);paint.lineTo(0,64*i+32);paint.closePath();paint.fill()}
 const texture=new T.CanvasTexture(wrap);texture.colorSpace=T.SRGBColorSpace;
 const band=new T.Mesh(strip,new T.MeshStandardMaterial({map:texture,roughness:.73}));band.position.y=.79;node.add(band)
 group.add(node);return node
}
export function ridgeTurn(group,g){
 let node;
 return (dt,cam)=>{
  const active=(cam.position.x+41492)**2+(cam.position.z-100910)**2<820**2;
  if(active&&!node)node=build(group,g);
  if(node)node.visible=active
 }
}
