// OSM building outlines, © OpenStreetMap contributors (ODbL 1.0).
// Facades, colours and shops are original impressions of the neighbourhoods.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {branchClear,branchDistance,cornerLots} from '../ride/branch-space.js';
import {replaced} from '../ride/zhishanLots.js';
import {replaced as yangde} from '../ride/yangdeLots.js';
import {replaced as jingshan} from '../ride/jingshanLots.js';
import {replaced as zhonghu} from '../ride/zhonghuLots.js';
import {replaced as coast} from '../ride/coastLots.js';
// A seed may occur in another town. Corner clipping may move its first vertex,
// so resolve a match against both seed and approximate location.
const special=new Map();
for(const [id,x,z] of [...yangde,...jingshan,...zhonghu,...coast]){
 if(!special.has(id))special.set(id,[]);
 special.get(id).push([x,z]);
}

const shops=['山茶行','手作麵包','好味小吃','便利商店','早安豆漿','山林咖啡','鮮果舖','街角書店'];
const signs=['#24564d','#a74724','#97342d','#4e5c45','#bc7122','#4e3931','#b86221','#294450'];
const paint=[0xd8c6ae,0xb4b4a8,0xd7d1bf,0xb28c77,0xa69f8d,0xc3c5bb,0xc6a78d,0xcfc8bb];

// One RGBA atlas. Glass carries the night-light mask in its alpha channel.
function facades(){
 const canvas=document.createElement('canvas');
 canvas.width=mobile?1024:2048;canvas.height=mobile?512:1024;
 const c=canvas.getContext('2d');
 if(mobile)c.scale(.5,.5);
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function panes(x,y,w,h,n,grill){
  rect(x-7,y-7,w+14,h+21,'#aaa69e');
  rect(x-2,y-2,w+4,h+4,'#252b29');
  for(let j=0;j<n;j++){
   const l=x+j*w/n+3,pw=w/n-6;
   const light=c.createLinearGradient(l,y,l,y+h);
   light.addColorStop(0,'rgba(30,42,47,.37)');
   light.addColorStop(.38,'rgba(60,80,87,.32)');
   light.addColorStop(1,'rgba(117,134,134,.51)');
   c.clearRect(l,y+3,pw,h-6);
   rect(l,y+3,pw,h-6,light);
   rect(l,y+4,3,h-9,'#c4c6bf');
   rect(l+3,y+4,pw-3,5,'#182025');
   if(j%3===0)rect(l+4,y+5,pw*.38,h-8,'#a4937faa');
  }
  rect(x,y+h*.25,w,4,'#495050');
  rect(x,y+h*.25,w,1,'#dad9cf');
  if(grill){
   for(let i=x+3;i<x+w;i+=11)rect(i,y+1,2,h-2,'#818581');
   for(let i=y+31;i<y+h;i+=43)rect(x,i,w,3,'#adafa9');
  }
  rect(x-9,y+h+2,w+18,5,'#dfdcd2');
  rect(x-7,y+h+8,w+14,5,'#817d78');
 }
 for(let i=0;i<32;i++){
  const k=i%8,row=i>>3;
  c.save();c.translate(k*256,(3-row)*256);
  rect(0,0,256,256,'#f9f9f5');
  const step=k%2?16:10;
  for(let y=0;y<256;y+=step){
   rect(0,y,256,1,'#e5e4df');
   for(let x=0;x<256;x+=step*2){
    rect(x,y,1,step,'#d1d0c9');
    if(Math.sin(x*.464+y*.9457+k*4)<-.51)rect(x+1,y+1,step*2-1,step-1,'#6757470c');
   }
  }
  rect(0,0,256,10,'#c5c3bd');rect(0,10,256,4,'#999895');
  if(row===0){
   const x=[32,44,26,57,43,45,30,28][k];
   panes(x,46,256-2*x,k%2?115:130,k%3+2,k%3===0);
   if(k===1||k===4){
    rect(143,181,77,47,'#888785');rect(141,177,77,45,'#e9e6dd');
    for(let j=0;j<3;j++){
     c.fillStyle=['#908f85','#d3d3c9','#73756f'][j];
     c.beginPath();c.arc(166,199,18-6*j,0,Math.PI*2);c.fill();
    }
    for(let j=0;j<6;j++)rect(193,187+4*j,18,2,'#8b8f8b');
   }
  }else if(row===1){
   rect(0,222,256,34,'#8d8b83');
   panes(18,70,89,98,2,true);
   rect(125,39,113,217,'#57564e');rect(130,44,103,206,'#584238');
   panes(140,55,83,82,2,false);
   for(let j=0;j<2;j++)rect(143+41*j,162,34,78,'#755648');
   rect(136,152,5,19,'#e0cb98');
  }else if(row===2){
   rect(0,18,256,238,'#303836');
   rect(0,20,256,57,signs[k]);
   rect(5,24,246,2,'#dccbaa');rect(5,70,246,2,'#dccbaa');
   c.fillStyle='#fff2cd';c.font='bold 34px "DFKai-SB","Microsoft JhengHei",serif';
   c.textAlign='center';c.textBaseline='middle';c.fillText(shops[k],128,48,230);
   panes(13,87,230,155,4,false);
   rect(14,215,114,29,signs[k]);rect(151,160,6,23,'#d3d7cc');
   for(let j=0;j<3;j++)rect(20+35*j,156,27,34,['#b44e3b','#ddbb79','#78845f'][j]);
  }else if(!k){
   rect(20,42,216,214,'#858988');
   for(let y=46;y<246;y+=9){
    rect(20,y,216,2,'#525e5c');rect(20,y+2,216,2,'#b1b5ad');
   }
   rect(12,34,232,14,'#51574e');
  }else{
   // Narrow blade signs are read from the driver's oblique approach.
   rect(0,0,256,256,signs[k-1]);
   rect(8,3,240,250,'#e7d9ba');rect(14,5,228,246,signs[k-1]);
   const chars=[...shops[k-1]],pitch=222/chars.length;
   c.fillStyle='#fff0c4';c.textAlign='center';c.textBaseline='middle';
   c.font='bold '+Math.floor(pitch*.87)+'px "DFKai-SB","Microsoft JhengHei",serif';
   c.translate(128,17);c.scale(3.2,1);
   chars.forEach((ch,j)=>c.fillText(ch,0,(j+.5)*pitch,65));
  }
  c.restore();
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 texture.anisotropy=4;
 return texture;
}

function townMaterial(U){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});
 const atlas={value:facades()};
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{shopMap:atlas,grit:U.grit,wet:U.wet,night:U.night});
  s.vertexShader='attribute vec3 panel; varying vec3 vPanel,vTown;\n'+s.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nvPanel=panel;vTown=position;');
  s.fragmentShader='varying vec3 vPanel,vTown; uniform sampler2D shopMap,grit; uniform float wet,night;\n'+s.fragmentShader.replace(
   '#include <color_fragment>',`
   #include <color_fragment>
   vec2 townUv=vTown.xz+vTown.y*vec2(.56,-.72);
   float grain=texture2D(grit,townUv*.27).r;
   float dust=texture2D(grit,townUv*.066).g;
   diffuseColor.rgb*=(.68+.37*grain+.26*dust)*(1.-.23*wet);
   vec2 uvCell=vPanel.xy;
   vec2 atlasScale=vec2(.125,.25);
   vec2 tx=dFdx(uvCell)*atlasScale,ty=dFdy(uvCell)*atlasScale;
   if(vPanel.z>=0.){
    float tile=floor(vPanel.z+.5);
    float retail=step(15.5,tile)*(1.-step(23.5,tile));
    tile=mix(tile,16.+mod(tile+floor(uvCell.x)*3.,8.),retail);
    vec2 cell=vec2(mod(tile,8.),floor(tile*.125));
    vec4 facade=textureGrad(shopMap,(cell+fract(uvCell)*.98+.01)*atlasScale,tx,ty);
    float noise=fract(52.982*fract(dot(floor(uvCell)+tile*.13,vec2(.06711,.00583))+.319*tile));
    float room=1.-facade.a;
    float lit=step(.52,noise)*(1.-retail)+retail;
    diffuseColor.rgb*=facade.rgb;
    totalEmissiveRadiance+=vec3(1.,.64,.31)*room*lit*night*(.47+.61*noise);
    totalEmissiveRadiance+=facade.rgb*retail*night*.36*step(.71,fract(uvCell.y));
    totalEmissiveRadiance+=facade.rgb*step(24.5,tile)*night*.58;
   }
  `);
 };
 return mat;
}

// Batch the shells, eaves and street furniture per block. Each facade spans
// many windows without generating individual window geometry or draw calls.
function block(scene,mat,g,barriers,buildings){
 const pos=[],colors=[],panels=[],indices=[],tone=new T.Color();
 function vertex(v,u,w,id){
  pos.push(...v);colors.push(tone.r,tone.g,tone.b);panels.push(u,w,id);
 }
 function quad(a,b,c,d,color,id=-1,n=1,m=1){
  tone.setHex(color);
  const i=pos.length/3;
  vertex(a,0,0,id);vertex(b,n,0,id);vertex(c,n,m,id);vertex(d,0,m,id);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 function tri(a,b,c,color){
  tone.setHex(color);
  const i=pos.length/3;
  for(const v of [a,b,c])vertex(v,0,0,-1);
  indices.push(i,i+1,i+2);
 }
 function tank([x,z],y){
  const pt=(i,h)=>[x+.73*Math.cos(i*Math.PI/5),y+h,z+.73*Math.sin(i*Math.PI/5)];
  for(let i=0;i<10;i++){
   quad(pt(i+1,0),pt(i,0),pt(i,1.52),pt(i+1,1.52),0x949995);
   tri(pt(i+1,1.52),pt(i,1.52),[x,y+1.71,z],0xb9b9b0);
  }
 }
 for(const {points:p,seed,floors,style,near,front} of buildings){
  const n=p.length,next=i=>(i+1)%n;
  const ys=p.map(([x,z])=>g.height(x,z));
  const y=(ys[front]+ys[next(front)])*.5-.13;
  const shop=style==='shop',shed=style==='shed',tile=style==='tile';
  const storey=shed?4.1:shop?3.65:3.21;
  // Keep the eave above the uphill side even when a footprint spans a cut.
  const roof=Math.max(y+storey+3.18*(floors-1),Math.max(...ys)+1.34);
  const base=Math.min(...ys,y)-2;
  const gezhi=shop&&p.some(([x,z])=>Math.hypot(x+3403.64,z-2621.5)<61);
  const wall=gezhi?[0x995441,0xae644b,0x8e4532][seed%3]:paint[seed%8];
  const trim=gezhi?0xae735b:tile?0x754336:0xaaa99e;
  const cap=tile?[0x90452e,0x655954,0x8c5643][seed%3]:[0x827f72,0x697878,0x696a65][seed%3];
  const top=([x,z])=>[x,roof,z];
  for(let i=0;i<n;i++){
   const [x,z]=p[next(i)],[X,Z]=p[i],len=Math.hypot(X-x,Z-z);
   const dx=(X-x)/len,dz=(Z-z)/len;
   const centre={x:(x+X)*.5,z:(z+Z)*.5};
   const yaw=Math.atan2(-dz,dx);
   const gap=branchDistance(centre.x,centre.z,false,true);
   // Only expose retail fittings on faces looking out into the lane. A
   // perpendicular end wall should stay plain even if its corner is close.
   const corner=gap<7.1&&len>3.25&&gap-branchDistance(centre.x-dz,centre.z+dx,false,true)>.63;
   const street=front===i||corner,detail=(near||corner)&&street&&len>3;
   // The portico, eaves, concrete steps and hanging signs share the same
   // setback. Shallow gaps get recessed doors with no projected arcade.
   let reach=1;
   if((detail||near&&tile)&&gap<.5*len+4){
    while(reach>.15&&!branchClear(centre,yaw,len+.17,0,1.68*reach,.17,true))reach-=.15;
    reach=Math.max(.09,reach);
   }
   const at=(a,b,r=0)=>[x+dx*a-dz*r*reach,b,z+dz*a+dx*r*reach];
   const bays=Math.max(1,Math.round(len/(style==='school'?3.3:4.1)));
   const k=gezhi?[1,4,6][(seed+i)%3]:(seed+3*i)%8;
   function face(lo,hi,color,id=-1,repeats=1,r=0,left=0,right=len){
    quad(at(left,lo,r),at(right,lo,r),at(right,hi,r),at(left,hi,r),color,id,bays,repeats);
   }
   face(base,y,0x78746a);
   const shutter=shed||(shop&&corner&&front!==i);
   face(y,(floors===1?roof:y+storey)-.14,shop&&street?0xffffff:wall,len<2?-1:!street?k:shutter?24:shop?16+k:8+k);
   if(floors>1)face(y+storey-.14,roof-.14,wall,len<2?-1:k,floors-1);
   face(roof-.14,roof,trim);
   barriers.push([x,z,X,Z]);
   if(near&&tile){
    quad(at(0,roof),at(len,roof),at(len,roof-.1,.36),at(0,roof-.1,.36),cap);
    face(roof-.23,roof-.1,trim,-1,1,.36);
   }
   if(!detail)continue;
   // Exposed reveals, blade brackets and overhangs catch low sun from
   // either direction. The back surface is buried inside the wall.
   function trimBox(cx,cy,cz,w,h,r,color){
    const l=cx-w*.5,t=cx+w*.5,a=cy-h*.5,b=cy+h*.5,u=cz-r*.5,v=cz+r*.5;
    face(a,b,color,-1,1,v,l,t);
    quad(at(l,a,u),at(l,a,v),at(l,b,v),at(l,b,u),color);
    quad(at(t,a,v),at(t,a,u),at(t,b,u),at(t,b,v),color);
    quad(at(l,b,v),at(t,b,v),at(t,b,u),at(l,b,u),color);
    quad(at(l,a,u),at(t,a,u),at(t,a,v),at(l,a,v),color);
   }
   if(!shed&&len>3.7){
    const a=len-.19,h=roof-y;
    trimBox(a,y+h/2,.089,.103,h,.109,0x817c71);
    for(let j=0;j<Math.min(floors,5);j++)trimBox(a,y+j*3.12+.46,.098,.137,.061,.157,0x494a47);
    trimBox(len/2,roof-.067,.145,len+.15,.132,.35,0xaba89a);
   }
   // Narrow concrete thresholds, balcony slabs and shop awnings.
   const apron=Math.min(1.62,len*.22);
   if(Math.abs(ys[i]-ys[next(i)])<1.1){
    quad(at(0,y+.18),at(len,y+.18),at(len,y+.16,apron),at(0,y+.16,apron),0x999891);
    face(y-.87,y+.16,0x898780,-1,1,apron);
    for(const a of [0,len])quad(at(a,y-.87),at(a,y-.87,apron),at(a,y+.16,apron),at(a,y+.18),0x898780);
   }
   if(corner&&front!==i&&!shed){
    // Finish the exposed end of the shop with concrete piers, a roller
    // housing, weathered plinth and a shallow angled sheet-metal hood.
    for(let a of [.11,len-.11])trimBox(a,y+storey*.47,.063,.208,storey,.16,trim);
    if(shop){
     const h=y+storey-.41;
     trimBox(len*.5,h-.08,.112,len-.36,.25,.26,0x726f62);
     trimBox(len*.5,y+.17,.19,len-.24,.31,.39,0x797a72);
     for(let a=1;a<bays;a++)trimBox(a*len/bays,y+1.54,.054,.099,3.04,.133,0x71756f);
     quad(at(.07,h+.22),at(len-.07,h+.22),at(len-.07,h-.01,.94),at(.07,h-.01,.94),0x60776f);
     face(h-.15,h-.01,0x4a615b,-1,1,.94,.07,len-.07);
    }
   }else if(shop){
    const shade=[0x943e30,0x39574f,0x89654c,0x2b575f][seed%4],h=y+2.67;
    const count=Math.min(65,bays*9),cols=Math.min(7,bays);
    if(k===3){
     trimBox(len/2,h-.123,.71,len,.32,1.48,0xe1dfce);
     for(let j=0;j<3;j++)face(h-.27+j*.11,h-.199+j*.11,[0x086556,0xb5371b,0xe78223][j],-1,1,1.47);
    }
    for(let j=0;j<=cols;j++){
     const a=.195+(len-.39)*j/cols;
     if(k===3||k===5||k===2){
      trimBox(a,y+1.18,1.16,.248,2.41,.309,trim);
      trimBox(a,y+.394,1.16,.289,.51,.343,0x565c57);
     }else{
      quad(at(a,y+1.63,.02),at(a,h-.46,1.29),at(a,h-.4,1.29),at(a,y+1.72,.02),0x424445);
     }
     if(j<cols)trimBox(a+(len-.39)*.5/cols,h-.345,.253,.912,.049,.166,0xf0dbaf);
    }
    for(let j=0;k!==3&&j<count;j++){
     const a=j*len/count,b=(j+1)*len/count,tone=j%2?0xe2d6b8:shade;
     quad(at(a,h),at(b,h),at(b,h-.41,1.4),at(a,h-.41,1.4),tone);
     face(h-.62,h-.41,tone,-1,1,1.4,a,b);
    }
    if(floors>1&&k<7){
     if(gezhi){
      for(let j=1;j<bays;j+=2){
       const o=(j+.5)*len/bays;
       trimBox(o,y+3.69,.369,.091,2.02,.828,0x3b3933);
       for(let a of [-.076,.076])
        quad(at(o+a,y+2.89,.23),at(o+a,y+2.89,1.2),at(o+a,y+5.1,1.2),at(o+a,y+5.1,.23),0xffffff,25+[1,4,6][j%3]);
       face(y+2.89,y+5.1,0xbc701f,-1,1,1.2,o-.076,o+.076);
      }
     }
     const lo=y+2.92,hi=lo+2.57,f=.27,t=.42;
     quad(at(f,lo,.12),at(f,lo,1.03),at(f,hi,1.03),at(f,hi,.12),0xffffff,25+k);
     quad(at(t,lo,1.03),at(t,lo,.12),at(t,hi,.12),at(t,hi,1.03),0xffffff,25+k);
     face(lo,hi,0x514a44,-1,1,1.03,f,t);
     for(const b of [lo,hi])quad(at(f,b),at(t,b),at(t,b,1.03),at(f,b,1.03),0x484842);
    }
   }
   if(floors>1&&!shed){
    for(let j=1;j<Math.min(floors,6);j++){
     const h=y+storey+3.18*(j-1),r=seed%3?.31:.82;
     quad(at(0,h),at(len,h),at(len,h,r),at(0,h,r),trim);
     face(h-.16,h,trim,-1,1,r);
     if(r>.5){
      face(h,h+.47,0x98948a,-1,1,r);
      trimBox(len/2,h+.79,r,len,.047,.059,0x626460);
      for(let n=0;n<Math.min(36,bays*6);n++){
       const a=n*len/Math.min(36,bays*6);
       face(h+.46,h+.78,0x484b49,-1,1,r,a,a+.038);
      }
     }else if(j<4){
      trimBox(len/2,h+.82,.069,len-.26,.085,.245,0xb6b0a4);
      if((seed+j)%3!==1){
       const a=len-.99,b=h+.523;
       trimBox(a,b,.32,.91,.632,.517,0xbdbbae);
       face(b-.238,b+.238,0x444744,-1,1,.588,a-.347,a+.11);
       for(let n=-3;n<=3;n++)face(b+.069*n,b+.069*n+.021,0x89897e,-1,1,.598,a-.35,a+.31);
       for(let x of [a-.31,a+.31])trimBox(x,b-.352,.298,.071,.064,.619,0x464847);
      }
     }
    }
   }
  }
  const polygon=p.map(([x,z])=>new T.Vector2(x,z));
  const faces=T.ShapeUtils.triangulateShape(polygon,[]);
  if(tile&&n===4&&p.every((a,i)=>{
    const b=p[next(i)],c=p[(i+2)%n];
    return (b[0]-a[0])*(c[1]-b[1])>(b[1]-a[1])*(c[0]-b[0]);
  })){
   const t=p.map(top),ridge=(a,b,c,d)=>[
    .38*(a[0]+b[0])+.12*(c[0]+d[0]),roof+1.4,.38*(a[2]+b[2])+.12*(c[2]+d[2])];
   if(Math.hypot(t[0][0]-t[1][0],t[0][2]-t[1][2])>Math.hypot(t[1][0]-t[2][0],t[1][2]-t[2][2]))t.push(t.shift());
   const [a,b,c,d]=t,u=ridge(a,b,c,d),v=ridge(c,d,a,b);
   tri(b,a,u,cap);tri(d,c,v,cap);quad(c,b,u,v,cap);quad(a,d,v,u,cap);
  }else{
   for(const [a,b,c] of faces)tri(top(p[c]),top(p[b]),top(p[a]),cap);
   if(near&&floors>1&&!tile&&seed%3===0&&faces.length){
    const [a,b,c]=faces[0].map(i=>p[i]);
    if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>32)
     tank([(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3],roof);
   }
  }
 }
 const geo=new T.BufferGeometry();
 for(const [name,array] of [['position',pos],['color',colors],['panel',panels]])
  geo.setAttribute(name,new T.Float32BufferAttribute(array,3));
 geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
 const mesh=new T.Mesh(geo,mat);
 mesh.name='陽明山 · 街屋';mesh.castShadow=true;mesh.receiveShadow=true;
 scene.add(mesh);
 return mesh;
}

export function town(scene,g,U,barriers){
 const chunks=new Map(),mat=townMaterial(U);
 for(const b of cornerLots(g.town)){
  const [x,z]=b.points[0],key=Math.floor(x/235)*128+Math.floor(z/235);
  // Use the matching custom plan here. Keep g.town intact for cornerLots
  // index validation and for vegetation exclusion on the same parcels.
  if(x>-4800&&x<-2300&&z>6200&&z<7400&&replaced.has(b.seed))continue;
  if(special.get(b.seed)?.some(([X,Z])=>Math.hypot(X-x,Z-z)<120))continue;
  if(!chunks.has(key))chunks.set(key,[]);
  chunks.get(key).push(b);
 }
 const meshes=Array.from(chunks.values(),list=>block(scene,mat,g,barriers,list));
 return (camera,env)=>{
  const reach=mobile?335-110*env.fog:1100-560*env.fog;
  for(const mesh of meshes){
   const {center,radius}=mesh.geometry.boundingSphere;
   mesh.visible=camera.position.distanceToSquared(center)<(reach+radius)**2;
  }
 };
}
