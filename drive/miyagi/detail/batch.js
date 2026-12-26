import * as T from '../../vendor/three.module.min.js';
const {sin,cos,floor,max,min,PI}=Math;
export function seeded(n){
 let h=n|0;return ()=>{h=(Math.imul(h,1664525)+1013904223)|0;return(h>>>0)/4294967296};
}
// Single material per geometry, per visible district. Each Vector3 stays
// in the same east/up/south frame as the road and is measured in metres.
export function district(scene,U){
 const root=new T.Group();root.name='宮城 · 街道與社寺';scene.add(root);
 const rand=seeded(4635);
 const tiles=new Map(),color=new T.Color(),p=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);
 const local=new T.Matrix4(),mat=new T.Matrix4(),v=new T.Vector3(),s=new T.Vector3(),spin=new T.Quaternion(),tilt=new T.Quaternion(),axis=new T.Vector3(1,0,0);
 function generate(material,side=0){
  return new T.MeshStandardMaterial({color:0xffffff,roughness:.83,metalness:.025,side,...material});
 }
 function texture(w,h,paint,repeat=[1,1]){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(...repeat);return map;
 }
 function siding(tiled){
  const map=texture(384,256,(c,w,h)=>{
   c.fillStyle='#f5f4f1';c.fillRect(0,0,w,h);
   const step=tiled?16:9;
   for(let y=0;y<h;y+=step){
    c.fillStyle=tiled?'#999d9e':'#dbdcd7';c.fillRect(0,y,w,1);
    c.fillStyle='#fff';c.fillRect(0,y+1,w,1);
    if(tiled)for(let x=0;x<w;x+=16){
     const g=c.createLinearGradient(x,0,x+16,0);
     g.addColorStop(0,'#9c9fa0');g.addColorStop(.2,'#ffffff');g.addColorStop(.77,'#e5e7e7');g.addColorStop(1,'#cdcdcd');
     c.fillStyle=g;c.fillRect(x,y+2,16,step-2);
    }
   }
   for(let i=0;i<4300;i++){
    c.fillStyle='rgba(83,78,65,'+(rand()*.09)+')';c.fillRect(rand()*w,rand()*h,rand()*2,1+rand()*4);
   }
  },tiled?[2,1.5]:[1.6,1]);
  return generate({map,roughness:tiled?.44:.8});
 }
 const sash=texture(256,192,(c,w,h)=>{
  c.fillStyle='#312e2d';c.fillRect(0,0,w,h);
  for(let i=0;i<2;i++){
   const x=i*122+7,g=c.createLinearGradient(0,9,5,183);
   g.addColorStop(0,'#19252a');g.addColorStop(.21,'#50646c');g.addColorStop(.37,'#758790');g.addColorStop(.58,'#445356');g.addColorStop(1,'#384142');c.fillStyle=g;c.fillRect(x,7,118,177);
   for(let j=0;j<16;j++){c.fillStyle='rgba(208,212,207,'+(rand()*.24+.05)+')';c.fillRect(x+(i?118-j*5:j*5),8,4,173)}
   c.fillStyle='#282929';c.fillRect(x,104,118,5);c.fillStyle='#8d8680';c.fillRect(x,109,118,2);
   c.fillStyle='#807d74';c.fillRect(x-2,6,2,177);c.fillRect(x,182,118,3);
  }
 });
 const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,9),trunk=new T.CylinderGeometry(.34,.57,1,9);
 const gambrel=new T.BufferGeometry();
 const pts=[-.5,0,-.5,.5,0,-.5,-.5,0,.5,.5,0,.5,-.5,1,0,.5,1,0];
 gambrel.setAttribute('position',new T.Float32BufferAttribute(pts,3));gambrel.setIndex([0,2,4,1,5,3,0,4,1,4,5,1,2,3,4,4,3,5,0,1,2,2,1,3]);gambrel.computeVertexNormals();
 const stone=new T.IcosahedronGeometry(.5,2);
 const attr=stone.attributes.position;
 for(let i=0;i<attr.count;i++){
  const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
  const k=1+sin(19*x+4*z)*cos(9*y-17*z)*.14+sin(33*z+35*y)*.053;
  attr.setXYZ(i,x*k,y*k,z*k);
 }
 stone.computeVertexNormals();
 const verd=new T.IcosahedronGeometry(.5,1);
 const base=generate({}),metal=generate({metalness:.25,roughness:.45});
 const rock=generate({roughness:.97,flatShading:false});
 // Use the terrain's mineral normal variation on the sacred boulders.
 if(U.rockMap){
  rock.customProgramCacheKey=()=>'miyagi-granite';
  rock.onBeforeCompile=s=>{
   s.uniforms.rockMap=U.rockMap;
   s.vertexShader='varying vec3 boulder;\n'+s.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    boulder=(instanceMatrix*vec4(position,1.)).xyz;`);
   s.fragmentShader='uniform sampler2D rockMap; varying vec3 boulder;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 p=boulder.xy + vec2(.39,.77)*boulder.z;
    vec3 surface=texture2D(rockMap,p*.119).rgb;
    vec3 fine=texture2D(rockMap,p.yx*.484).rgb;
    float shift=smoothstep(.49,.73,surface.g*.8+fine.r*.28);
    diffuseColor.rgb*=.51+.83*surface+.41*fine;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.153,.063),shift*.81);`);
  };
 }
 const materials={
  box:[box,base],tube:[round,base],metal:[round,metal],trunk:[trunk,base],
  wire:[box,base],wall:[box,siding(false)],roof:[box,siding(true)],
  gable:[gambrel,generate({flatShading:true},T.DoubleSide)],stone:[stone,rock],green:[verd,base],
  glass:[new T.PlaneGeometry(),generate({map:sash,roughness:.23,metalness:.2},T.DoubleSide)]
 };
 function cladding(brick){
  const map=texture(256,256,(c,w,h)=>{
   c.fillStyle=brick?'#c6c3b8':'#857e72';c.fillRect(0,0,w,h);
   if(brick){
    for(let j=0;j<24;j++)for(let i=-1;i<8;i++){
     const x=(i+.5*(j%2))*32,y=j*256/24;
     const v=203+floor(rand()*48);c.fillStyle='rgb('+v+','+(v-3)+','+(v-9)+')';c.fillRect(x,y,30.5,9);
     c.fillStyle='#fcf8ed';c.fillRect(x,y,30.5,.7);
    }
   }else for(let x=0;x<w;x+=16){
    const g=c.createLinearGradient(x,0,x+16,0);
    g.addColorStop(0,'#767a7d');g.addColorStop(.12,'#e3e1d9');g.addColorStop(.57,'#ebece3');g.addColorStop(.70,'#fff');g.addColorStop(.82,'#bcbdb4');g.addColorStop(1,'#898a85');c.fillStyle=g;c.fillRect(x,0,16,h);
   }
   for(let i=0;i<3400;i++){c.fillStyle='rgba(50,45,35,.06)';c.fillRect(rand()*256,rand()*256,1,rand()*(brick?2:14))}
  });
  return generate({map,roughness:brick?.87:.53,metalness:brick?.01:.2});
 }
 materials.brick=[box,cladding(true)];materials.sheet=[box,cladding(false)];
 const cedar=texture(384,512,(c,w,h)=>{
  for(let j=0;j<12;j++){
   const x=j*32,value=201+floor(rand()*46);
   c.fillStyle='rgb('+value+','+(value-4)+','+(value-11)+')';c.fillRect(x,0,32,h);
   c.fillStyle='rgba(46,32,25,.71)';c.fillRect(x,0,1.38,h);
   c.fillStyle='rgba(255,247,233,.58)';c.fillRect(x+1.42,0,1.1,h);
   for(let i=0;i<390;i++){
    c.fillStyle='rgba(52,38,23,'+(.02+rand()*.101)+')';
    c.fillRect(x+2.5+rand()*29,rand()*h,.29+rand()*1.1,8+rand()*59);
   }
   for(let i=0;i<3;i++){
    const u=x+8+rand()*15,v=rand()*h;
    c.fillStyle='rgba(48,38,27,.42)';
    c.beginPath();c.ellipse(u,v,1.6+rand()*2,3+rand()*4,0,0,2*PI);c.fill();
    c.strokeStyle='rgba(84,66,42,.23)';c.lineWidth=.9;
    for(let t=1;t<=3;t++){c.beginPath();c.ellipse(u,v,4+.9*t,5+t*4,0,0,2*PI);c.stroke()}
   }
  }
 });
 const gravel=texture(256,256,(c,w,h)=>{
  c.fillStyle='#aba79e';c.fillRect(0,0,w,h);
  for(let j=0;j<11500;j++){
   const x=rand()*w,y=rand()*h,a=.67+rand()*2.29,b=a*(.56+.7*rand()),v=118+floor(114*rand());
   c.fillStyle='rgba(63,56,48,.64)';c.fillRect(x+.36,y+.65,a,b);
   c.fillStyle='rgb('+v+','+(v-3)+','+(v-7)+')';c.fillRect(x,y,a,b);
  }
 });
 materials.cedar=[box,generate({map:cedar,roughness:.92})];
 materials.gravel=[box,generate({map:gravel,roughness:.94})];
 const surfaces=new Map();
 // World-space polygons share a mesh and material per district.
 // Horizontal and vertical UV dimensions are in metres.
 function face(kind,tint,vertices){
  if(vertices.length<3)return;
  if(!surfaces.has(kind)){
   const m=materials[kind][1].clone();
   m.vertexColors=true;m.side=T.DoubleSide;surfaces.set(kind,m);
  }
  const mesh=cell.faces[kind]??={positions:[],colors:[],uv:[]};
  color.set(tint);
  for(let i=2;i<vertices.length;i++)for(const j of [0,i-1,i]){
   const [x,y,z,u,v]=vertices[j];
   mesh.positions.push(x,y,z);mesh.colors.push(color.r,color.g,color.b);mesh.uv.push(u,v);
  }
 }
 const PAD=170;
 let level=0,cell,ox=0,oy=0,oz=0,C=1,S=0;
 function begin(x,y,z,a=0){
  ox=x;oy=y;oz=z;C=cos(a);S=sin(a);
  spin.setFromAxisAngle(up,-a);
  const X=floor(x/PAD),Z=floor(z/PAD),k=X+Z*4096;
  if(!tiles.has(k))tiles.set(k,{x:(X+.5)*PAD,z:(Z+.5)*PAD,lists:new Map(),faces:{},groups:[new T.Group(),new T.Group()]});
  cell=tiles.get(k);level=0;
 }
 function at(x,y,z){return [ox+x*C-z*S,oy+y,oz+x*S+z*C]}
 function choose(n){level=n}
 function push(kind,tint){
  const key=kind+level;
  if(!cell.lists.has(key))cell.lists.set(key,{kind,level,ms:[],cs:[]});
  const list=cell.lists.get(key);
  mat.toArray(list.ms,list.ms.length);color.set(tint).toArray(list.cs,list.cs.length);
 }
 function put(tint,x,y,z,w,h,d,kind='box',pitch=0,angle=0){
  v.set(ox+x*C-z*S,oy+y,oz+x*S+z*C);
  q.copy(spin);if(angle)q.multiply(tilt.setFromAxisAngle(up,-angle));
  if(pitch)q.multiply(tilt.setFromAxisAngle(axis,pitch));
  s.set(w,h,d);mat.compose(v,q,s);push(kind,tint);
 }
 function between(tint,a,b,d,kind='tube',wide=d){
  v.set(...a);p.set(...b).sub(v);const length=p.length();
  if(length<1e-4)return;
  v.addScaledVector(p,.5);q.setFromUnitVectors(up,p.normalize());
  mat.compose(v,q,s.set(d,length,wide));push(kind,tint);
 }
 function bar(tint,a,b,d,kind='tube',wide=d){between(tint,at(...a),at(...b),d,kind,wide)}
 function sign(txt,x,y,z,w,h,bg,fg,vert=false,angle=0){
  const W=vert?128:768,H=vert?640:160;
  const map=texture(W,H,c=>{
   c.fillStyle=bg;c.fillRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';
   c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(6,6,W-12,H-12);
   const n=[...txt].length;
   c.fillStyle=fg;c.font='bold '+(vert?min(93,565/n):min(106,683/n))+'px "Yu Mincho","Noto Serif CJK JP","Microsoft JhengHei",serif';
   if(vert)[...txt].forEach((ch,i)=>c.fillText(ch,64,42+(i+.5)*556/n));
   else c.fillText(txt,384,80,711);
  });
  const m=new T.Mesh(new T.PlaneGeometry(w,h),generate({map},T.DoubleSide));
  m.position.set(...at(x,y,z));m.quaternion.copy(spin).multiply(tilt.setFromAxisAngle(up,-angle));m.receiveShadow=true;
  cell.groups[level].add(m)
 }
 function complete(){
  const districts=[...tiles.values()];
  for(const tile of districts){
   for(const [kind,b] of Object.entries(tile.faces)){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const mesh=new T.Mesh(geometry,surfaces.get(kind));
    mesh.castShadow=mesh.receiveShadow=true;
    tile.groups[0].add(mesh);
   }
   delete tile.faces;
   for(const {kind,level,ms,cs} of tile.lists.values()){
    const [geo,material]=materials[kind],n=cs.length/3;
    const mesh=new T.InstancedMesh(geo,material,n);
    mesh.instanceMatrix.array.set(ms);mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cs),3);
    mesh.castShadow=kind!=='wire'&&kind!=='glass';mesh.receiveShadow=true;
    mesh.computeBoundingSphere();tile.groups[level].add(mesh);
   }
   for(const group of tile.groups){group.visible=false;root.add(group)}
   tile.lists.clear();
  }
  return (dt,cam,e,q)=>{
   const x=cam.position.x,z=cam.position.z,r=q===0?480:1000;
   for(const t of districts){
    const d=(x-t.x)**2+(z-t.z)**2;
    t.groups[0].visible=d<r*r;
    t.groups[1].visible=d<(q===0?225:340)**2;
   }
  };
 }
 return {begin,put,at,choose,between,bar,sign,complete,texture,face};
}
