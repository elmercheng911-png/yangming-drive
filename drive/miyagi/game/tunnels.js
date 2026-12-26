import * as T from '../../vendor/three.module.min.js';

// Extruded arched linings on the actual centreline. The raised walkways,
// fire cabinets, reflective trim and lamps follow the grade of each bore.
export function bores(group,g,U,kit){
 const {at,beam,cell}=kit;
 const tex=document.createElement('canvas');tex.width=512;tex.height=256;
 const c=tex.getContext('2d');
 c.fillStyle='#b4b3aa';c.fillRect(0,0,512,256);
 for(let i=0;i<17000;i++){const n=i*719%4093;c.fillStyle='rgba(50,49,42,'+(n%19/100)+')';c.fillRect(n%512,(i*i*17+i*47)%256,1,2)}
 c.strokeStyle='#89887f';c.lineWidth=3;c.strokeRect(0,0,512,256);
 const map=new T.CanvasTexture(tex);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
 const outer=new T.MeshStandardMaterial({map,roughness:.9,side:T.DoubleSide});
 const cover=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84});
 const light=new T.MeshBasicMaterial({color:new T.Color(3.7,3.42,2.89)});
 const lamp=new T.BoxGeometry(.21,.135,1.65);
 for(const span of g.tunnels){
  const [start,stop]=[g.stations[span.start],g.stations[span.end]];
  const r=Math.max(...g.widths.slice(span.start,span.end+1))*.5+.98,bottom=1.42;
  const xyz=[],color=[],idx=[],normal=[];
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
    xyz.push(...p.toArray());
    const side=i<4||i>arc-4;
    const value=(side?.205:.078)*(.8+.31*brightness)*(j%5===0?.83:1);
    color.push(value,value*.975,value*.887);
    if(i<arc+1&&j<count){const k=n+arc+3;idx.push(n,k,n+1,k,k+1,n+1)}
    n++;
   }
  }
  const lining=new T.BufferGeometry();lining.setIndex(idx);
  lining.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  lining.setAttribute('color',new T.Float32BufferAttribute(color,3));lining.computeVertexNormals();
  const tube=new T.Mesh(lining,cover);tube.name=span.name;tube.castShadow=tube.receiveShadow=true;group.add(tube);
  for(let m=start;m<stop;m+=6)for(const d of [-1,1]){
   const b=Math.min(m+6,stop);
   beam(at(m,d*(r-.57),.044),at(b,d*(r-.57),.044),1.13,.35,0x7c807f);
   beam(at(m,d*(r-.05),1.31),at(b,d*(r-.05),1.31),.12,.11,0x4c5257);
   beam(at(m,d*(r-1.09),.19),at(b,d*(r-1.09),.19),.115,.093,0xe3dbb8);
   if((m-start)%12===0){
    const p=at(m,d*r*.52,bottom+r*.82);
    const led=new T.Mesh(lamp,light);led.position.copy(p);led.lookAt(at(m+2,d*r*.52,bottom+r*.82));cell(p).node.add(led);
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
   if(face<0)kit.panel(m-.22,0,bottom+r+1.01,3.06,.54,[span.name],'slate');
  }
 }
}
