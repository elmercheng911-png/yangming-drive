import {rockTunnels} from '../danda/bore.js';
import * as T from '../vendor/three.module.min.js';

// Extruded arched linings on the actual centreline. The raised walkways,
// fire cabinets, reflective trim and lamps follow the grade of each bore.
export function bores(group,g,U,kit){
 const {at,beam,cell}=kit;
 if(g.danda)return rockTunnels(group,g,U,at);
 const tex=document.createElement('canvas');tex.width=512;tex.height=256;
 const c=tex.getContext('2d');
 c.fillStyle='#b4b3aa';c.fillRect(0,0,512,256);
 for(let i=0;i<17000;i++){const n=i*719%4093;c.fillStyle='rgba(50,49,42,'+(n%19/100)+')';c.fillRect(n%512,(i*i*17+i*47)%256,1,2)}
 c.strokeStyle='#89887f';c.lineWidth=3;c.strokeRect(0,0,512,256);
 const map=new T.CanvasTexture(tex);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
 const outer=new T.MeshStandardMaterial({map,roughness:.9,side:T.DoubleSide});
 const cover=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84});
 if(g.taroko){
  cover.customProgramCacheKey=()=>'taroko-bore-1';
  cover.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,U);
   shader.vertexShader='varying vec3 liningP;varying vec2 liningUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n liningP=position;liningUV=uv;');
   shader.fragmentShader='varying vec3 liningP;varying vec2 liningUV;uniform sampler2D grit,billow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 u=liningUV;
    vec3 grain=texture2D(grit,u*vec2(.39,2.1)).rgb;
    float stain=texture2D(billow,u*vec2(.077,1.42)).r;
    float band=pow(max(0.,cos(u.x*.523599)),3.);
    float seam=1.-smoothstep(.009,.022,abs(fract(u.x/6.+.5)-.5));
    float edge=abs(u.y-.5)*2.;
    float streak=texture2D(grit,vec2(.16*u.x,u.y*.28+.3*grain.r)).b;
    float lightPool=.42+.16*band+.17*stain+.21*grain.g+.14*streak;
    float level=(.82+.46*sin(edge*3.1))*(1.-.55*seam);
    vec3 warmBounce=vec3(.35,.148,.043)*lightPool*level;
    outgoingLight=outgoingLight*.61+warmBounce*(.45+.34*band+.46*stain);
    #include <opaque_fragment>
   `);
  };
 }
 const light=new T.MeshBasicMaterial({color:new T.Color(3.7,3.42,2.89)});
 const sodium=new T.MeshBasicMaterial({color:new T.Color(5.1,2.36,.69)});
 const lamp=new T.BoxGeometry(.21,.135,1.65);
 for(const span of g.tunnels){
  if(span.name==='明隧道')continue;
  const warm=g.taroko||span.name==='萬里隧道';
  const [start,stop]=[g.stations[span.start],g.stations[span.end]];
  const r=Math.max(...g.widths.slice(span.start,span.end+1))*.5+.98,bottom=1.42;
  const surfaceUV=[],xyz=[],color=[],idx=[],normal=[];
  let n=0;
  const count=Math.ceil((stop-start)/2),arc=32;
  function sample(m,i){
   const a=Math.PI*i/arc,u=Math.cos(a),v=Math.sin(a);
   return at(m,r*u,bottom+v*r);
  }
  for(let j=0;j<=count;j++){
   const m=start+j/count*(stop-start),brightness=Math.pow(Math.cos((m-start)*Math.PI/12),8);
   for(let i=-1;i<=arc+1;i++){
    const p=i===-1?at(m,r,-.3):i===arc+1?at(m,-r,-.3):sample(m,i);
    xyz.push(...p.toArray());if(g.taroko)surfaceUV.push(m-start,(i+1)/(arc+2));
    const side=i<4||i>arc-4;
    const value=(side?.205:.078)*(.8+.31*brightness)*(j%5===0?.83:1);
    color.push(value*(warm?1.47:1),value*(warm?.88:.975),value*(warm?.52:.887));
    if(i<arc+1&&j<count){const k=n+arc+3;idx.push(n,k,n+1,k,k+1,n+1)}
    n++;
   }
  }
  const lining=new T.BufferGeometry();lining.setIndex(idx);
  if(g.taroko)lining.setAttribute('uv',new T.Float32BufferAttribute(surfaceUV,2));
  lining.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  lining.setAttribute('color',new T.Float32BufferAttribute(color,3));lining.computeVertexNormals();
  const tube=new T.Mesh(lining,cover);tube.name=span.name;tube.castShadow=tube.receiveShadow=true;group.add(tube);
  for(let m=start;m<stop;m+=6)for(const d of [-1,1]){
   const b=Math.min(m+6,stop);
   beam(at(m,d*(r-.57),.044),at(b,d*(r-.57),.044),1.13,.35,0x7c807f);
   beam(at(m,d*(r-.05),1.31),at(b,d*(r-.05),1.31),.12,.11,0x4c5257);
   beam(at(m,d*(r-1.09),.19),at(b,d*(r-1.09),.19),.115,.093,0xe3dbb8);
   if(g.taroko?Math.abs((m-start)/12-Math.round((m-start)/12))<.001:(m-start)%12===0){
    const p=at(m,d*r*.52,bottom+r*.82);
    const led=new T.Mesh(lamp,warm?sodium:light);led.position.copy(p);led.lookAt(at(m+2,d*r*.52,bottom+r*.82));cell(p).node.add(led);
    if((m-start)%60===12&&d===-1)
     beam(at(m,-r+.22,.22),at(m,-r+.22,1.52),.62,.32,0xcd472d);
   }
  }
  for(const face of [-1,1]){
   const m=face<0?start:stop;
   const pts=[],uv=[],ix=[];
   for(let j=-1;j<=arc+1;j++){
    let d=j<0?1:j>arc?-1:Math.cos(Math.PI*j/arc);
    const h=j<0||j>arc?-.42:bottom+Math.sin(Math.PI*j/arc)*r;
    const vx=d*(r+3.84),top=j<0||j>arc?-.42:bottom+r+2.65-1.05*d*d;
    const p=at(m,d*r,h),q=at(m,vx,top);
    pts.push(...p.toArray(),...q.toArray());uv.push(d*r/2.25,h/1.125,vx/2.25,top/1.125);
    let k=(j+1)*2;if(j<arc+1)ix.push(k,k+1,k+2,k+1,k+3,k+2);
   }
   const portal=new T.BufferGeometry();portal.setIndex(ix);portal.setAttribute('position',new T.Float32BufferAttribute(pts,3));portal.setAttribute('uv',new T.Float32BufferAttribute(uv,2));portal.computeVertexNormals();
   const head=new T.Mesh(portal,outer);head.castShadow=head.receiveShadow=true;group.add(head);
   for(const d of [-1,1]){
    beam(at(m,d*(r+1.85),-.36),at(m,d*(r+1.85),r+2.97),.47,3.72,0xaaa9a1);
    beam(at(m,d*(r+1.81),3.26),at(m-face*9,d*(r+1.81),3.26),3.52,7.35,0x80837b);
   }
   if(face<0&&(!g.taroko||span.name!=='中部橫貫公路'))kit.panel(m-.22,0,bottom+r+1.01,3.06,.54,[span.name],'slate');
  }
 }
}
