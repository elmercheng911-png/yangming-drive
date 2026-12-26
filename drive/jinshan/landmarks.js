import {marketStreet,marketLetter} from './jinbaoli.js';
import {fleet} from '../garage/traffic26.js';
import {cityRoad} from '../garage/cityLane.js';
import {mobile} from '../mobile.js';
import {gateRoad} from '../ride/gate.js';
// Architecture at the two ends of the drive. The arches, museum and
// individual shop fittings use visual estimates for their dimensions.
import * as T from '../vendor/three.module.min.js';
import {gardenPlants} from '../ride/urbanGarden.js';
import {urban} from '../ride/urban.js';
import junctions from '../ride/intersections.js';
import {branchClear,branchDistance} from '../ride/branch-space.js';

const V=T.Vector3,up=new V(0,1,0),PI=Math.PI;
const stone=0xd1cec4,jade=0x26534e,teal=0x40756a,brass=0xc09952,
      pine=0x1b403a,wood=0x563025,red=0x963928,ink=0x302e2c;

// Sample by metres along the centreline so the architecture is independent
// of point spacing. The local +Z axis faces back towards the approach.
function station(g){
 const points=g.route.map(p=>new V(...p)),s=[g.stationBase||0];
 for(let i=1;i<points.length;i++)s.push(s[i-1]+points[i-1].distanceTo(points[i]));
 const length=s.at(-1);
 function at(d){
  let i=1,j=points.length-1;
  while(i<j){
   const k=(i+j)>>1;
   if(s[k]<d)i=k+1;else j=k;
  }
  const t=(d-s[i-1])/(s[i]-s[i-1]);
  return points[i-1].clone().lerp(points[i],t);
 }
 return d=>{
  if(d<0)d+=length;
  const p=at(d),v=at(d+2.5).sub(at(d-2.5));
  const yaw=Math.atan2(-v.x,-v.z);
  let j=d<length/2?0:points.length-1;
  while(j>0&&s[j]>d)j--;
  while(j+1<s.length&&s[j+1]<=d)j++;
  const next=Math.min(j+1,s.length-1);
  const t=next===j?0:(d-s[j])/(s[next]-s[j]);
  const edge=T.MathUtils.lerp(g.widths[j],g.widths[next],t)*.5;
  return {p,yaw,edge,side:(x,b=0)=>p.clone().add(new V(x,0,b).applyAxisAngle(up,yaw))};
 };
}

// Shared lettered plaques. Horizontal and hanging shop signs use one
// texture atlas and a single draw call per district, even at night.
function lettering(){
 // Pack the full corridor into a single WebGL texture. Geometry and type
 // metrics below still use the original 512 px drawing coordinates.
 const atlasSize=4096,canvas=document.createElement('canvas');
 canvas.width=canvas.height=mobile?1024:atlasSize;
 const c=canvas.getContext('2d'),cache=new Map();
 // Preserve the original packing grid and UVs at either resolution.
 if(mobile)c.scale(canvas.width/atlasSize,canvas.height/atlasSize);
 let row=0,col=0;
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 texture.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:0xffffff,roughness:.72});
 function glyph(words,bg,fg,caption,vertical){
  const key=[words,bg,fg,caption,vertical].join('|');
  if(cache.has(key))return cache.get(key);
  const k=vertical?col++:row++;
  const w=vertical?128:512,h=vertical?512:128;
  const columns=vertical?10:8,density=.75;
  const x=(vertical?3072:0)+k%columns*w*density,y=Math.floor(k/columns)*h*density;
  if(y+h*density>atlasSize)throw new Error('Sign texture capacity exceeded: '+[row,col]);
  const uv=[(x+3)/atlasSize,1-(y+h*density-3)/atlasSize,(x+w*density-3)/atlasSize,1-(y+3)/atlasSize];
  c.save();c.translate(x,y);c.scale(density,density);c.fillStyle=bg;c.fillRect(0,0,w,h);
  if(words[0]==='@'){
   marketLetter(c,words.slice(1),bg,fg,caption,vertical);
   c.restore();cache.set(key,uv);return uv;
  }
  c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(7,7,w-14,h-14);
  for(const dx of [12,w-21])for(const dy of [12,h-21])c.strokeRect(dx,dy,9,9);
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
  if(words==='JET'){
   c.fillStyle=fg;c.font='italic 950 152px Arial';c.fillText('JET',254,66,375);
   c.fillStyle='#b23439';c.beginPath();c.moveTo(92,35);c.lineTo(135,11);c.lineTo(191,11);c.lineTo(170,32);c.fill();
   c.restore();
   cache.set(key,uv);return uv;
  }
  const letters=[...words],step=Math.min(98,434/letters.length),size=Math.floor(Math.min(caption?60:84,step*.92));
  c.font='bold '+size+'px "DFKai-SB","Noto Serif TC","Microsoft JhengHei",serif';
  letters.forEach((ch,i)=>{
   const pos=256+step*(i-(letters.length-1)*.5);
   c.fillText(ch,vertical?64:pos,vertical?pos:caption?47:64);
  });
  if(caption){
   c.font='bold 20px Georgia,serif';c.fillText(caption,256,98,445);
  }
  c.restore();
  cache.set(key,uv);return uv;
 }
 return {mat,glyph};
}

function district(scene,U,atlas,barriers,name){
 const group=new T.Group();group.name=name;scene.add(group);
 const frame=new T.Matrix4(),m=new T.Matrix4(),q=new T.Quaternion(),scale=new V();
 const groups=new Map();
 function face(p,yaw){frame.makeRotationY(yaw).setPosition(p)}
 function point(x,y,z){return new V(x,y,z).applyMatrix4(frame)}
 function wall(x,z,w,depth=0){
  const a=point(x-w*.5,0,z-depth*.5),b=point(x+w*.5,0,z+depth*.5);
  barriers.push([a.x,a.z,b.x,b.z]);
 }
 function add(kind,color,x,y,z,w,h,d){
  const items=groups.get(kind)||[];
  m.compose(new V(x,y,z),q,scale.set(w,h,d)).premultiply(frame);
  items.push([m.clone(),new T.Color(color)]);groups.set(kind,items);
 }
 function piece(color,x,y,z,w,h,d,kind='box',pitch=0,yaw=0){
  q.setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'));
  add(kind,color,x,y,z,w,h,d);
 }
 function rod(color,a,b,r,kind='round'){
  const dir=b.clone().sub(a),len=dir.length();
  if(len<.001)return;
  q.setFromUnitVectors(up,dir.normalize());
  const c=a.clone().lerp(b,.5);
  add(kind,color,c.x,c.y,c.z,r,len,r);
 }
 const pos=[],uv=[],idx=[];
 function plaque(x,y,z,w,h,words,bg,fg,caption='',vertical=false,yaw=0){
  piece(words[0]==='@'?0x595957:wood,x,y,z,w+(words[0]==='@'?.013:.06),h+(words[0]==='@'?.013:.06),.13,'box',0,yaw);
  const [u,v,U,Vt]=atlas.glyph(words,bg,fg,caption,vertical),i=pos.length/3;
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const t=new V(a*w*.5,b*h*.5,.073).applyAxisAngle(up,yaw);
   pos.push(...point(x+t.x,y+t.y,z+t.z).toArray());
  }
  uv.push(u,v,U,v,U,Vt,u,Vt);idx.push(i,i+1,i+2,i,i+2,i+3);
 }
 // Two-sided surfaces for tiled roofs and canvas awnings.
 const roofPos=[],roofColor=[],asphaltMask=[];
 let hasHatching=false;
 function tile(A,B,C,D,tone){
  const col=new T.Color(tone);
  // The opposing carriageway, taxi loop and parking apron share the tile
  // batch with road paint, kerbs and roofs. Tag only the three bitumen tones.
  const asphalt=tone===0x494845||tone===0x52504f||tone===0x62605e;
  for(const p of [A,B,C,A,C,D]){
   roofPos.push(...point(p.x,p.y,p.z).toArray());roofColor.push(col.r,col.g,col.b);
   // Only the museum loop stores a continuous paint coordinate in this attribute.
   if(tone===0x53504f){
    hasHatching=true;
    asphaltMask.push(2+(p.x-p.z)/.675);
   }else asphaltMask.push(asphalt?1:0);
  }
 }
 // A swept hip roof, with curved eaves, turned-up ends and glazed tile ribs.
 function roof(x,y,z,w,d,h,base=jade,ridge=teal){
  const a=w*.5,b=d*.5,r=Math.max(.18,a-b*.88);
  for(const k of [-1,1]){
   for(const end of [false,true]){
    const count=Math.ceil((end?d:w)/Math.max(.286,w/50));
    function sample(i,t){
     const s=i*2/count-1;
     const u=end?k*(a+(r-a)*t):s*(a+(r-a)*t);
     const v=end?s*b*(1-t):k*b*(1-t);
     const curl=Math.abs(s)**5*(1-t)**2;
     return new V(x+u,y+h*(.32*t+.68*t*t+.24*curl),z+v);
    }
    for(let i=0;i<count;i++){
     let A=sample(i,0),B=sample(i+1,0);
     tile(A,B,B.clone().addScaledVector(up,-.17),A.clone().addScaledVector(up,-.17),pine);
     rod(ridge,A,B,.103);
     for(let j=1;j<=4;j++){
      const C=sample(i+1,j/4),D=sample(i,j/4);
      tile(A,B,C,D,base);rod(ridge,A,D,i===0?.16:.067,i===0?'round':'rib');
      A=D;B=C;
     }
    }
   }
   const tip=new V(x+k*r,y+h,z);
   rod(ridge,tip,new V(x+k*(r+.34),y+h+.33,z),.155);
   piece(brass,x+k*r,y+h+.17,z,.15,.22,.15,'orb');
  }
  piece(ridge,x,y+h,z,2*r,.19,.22);
  piece(pine,x,y-.145,z,w-.18,.13,d-.2);
 }
 function lantern(x,y,z,r=.24){
  piece(ink,x,y+r*1.58,z,.022,r*1.25,.022);
  piece(0xce391d,x,y,z,2*r,2.24*r,2*r,'lantern');
  for(const k of [-1,1]){
   piece(0xbd6529,x,y+k*r*.78,z,1.54*r,.014,1.54*r,'round');
   piece(brass,x,y+k*r,z,r,.072,r,'round');
   piece(ink,x,y+k*r*1.17,z,.7*r,.047,.7*r,'round');
  }
  piece(0xed9b37,x,y-1.64*r,z,.32*r,.76*r,.32*r,'round');
 }
 const lamps=new T.MeshBasicMaterial();
 const traffic=fleet(group,true);
 function vehicle(kind,color,flip){return traffic.park(kind,frame,color,flip)}
 function flush(){
  traffic.finish(true);
  const solid=new T.MeshStandardMaterial({roughness:.88});
  solid.onBeforeCompile=shader=>{
   shader.uniforms.grit=U.grit;shader.uniforms.wet=U.wet;
   shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nsite=(instanceMatrix*vec4(transformed,1.)).xyz;');
   shader.fragmentShader='varying vec3 site;uniform sampler2D grit;uniform float wet;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=vec2(site.x+.73*site.z,site.y+.29*site.x-.35*site.z);
    float grain=texture2D(grit,p*.24).g;
    float patina=texture2D(grit,p*.071).r;
    diffuseColor.rgb*=(.59+.45*grain+.34*patina)*(1.-wet*.19);
   `);
  };
  const granite=new T.MeshStandardMaterial({roughness:.84});
  granite.onBeforeCompile=s=>{
   s.uniforms.grit=U.grit;s.uniforms.wet=U.wet;
   s.vertexShader='varying vec2 paver;varying vec2 ws;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    paver=(position.xz+.5)*vec2(8.,5.);
    ws=(instanceMatrix*vec4(position,1.)).xz;
    vec2 rel=ws-vec2(-3090.284,6574.793);
    vec2 local=vec2(dot(rel,vec2(.910328,-.413884)),dot(rel,vec2(.413884,.910328)));
    if(abs(local.x)<76.&&local.y<48.&&local.y> -197.){
     paver=local/vec2(.82,.54);
     paver.x+=.5*mod(floor(paver.y),2.);
    }
   `);
   s.fragmentShader='varying vec2 paver;varying vec2 ws;uniform sampler2D grit;uniform float wet;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 gap=abs(fract(paver+.5)-.5);
    vec2 aa=min(fwidth(paver),vec2(.11));
    vec2 edge=smoothstep(vec2(.003)-aa,vec2(.008)+aa,gap);
    vec3 chip=texture2D(grit,ws*.72).rgb;
    float stone=texture2D(grit,floor(paver)*.17).r;
    diffuseColor.rgb*=(.59+.36*chip.r+.47*stone)*(.65+.35*edge.x*edge.y)*(1.-wet*.34);
   `);
  };
  // Opaque reflective glazing. Keep the highlights view-dependent even on
  // mobile devices where we don't allocate a cubemap per shopfront.
  const pane=new T.MeshStandardMaterial({roughness:.27,metalness:.14});
  pane.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{grit:U.grit,night:U.night||{value:0}});
   s.vertexShader='varying vec3 atGlass,nGlass;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    atGlass=(instanceMatrix*vec4(position,1.)).xyz;
    nGlass=normalize(mat3(instanceMatrix)*normal);
   `);
   s.fragmentShader='varying vec3 atGlass,nGlass;uniform sampler2D grit;uniform float night;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 N=normalize(nGlass),I=normalize(atGlass-cameraPosition),R=reflect(I,N);
    vec2 skyUV=R.xz/(.44+abs(R.y))*.43+atGlass.xz*.001;
    float flecks=texture2D(grit,skyUV*1.215).g;
    float broad=texture2D(grit,skyUV*.4).r;
    float skyline=smoothstep(.021,.058,R.y-.16*(broad-.32)-.082*(flecks-.47));
    float cloud=smoothstep(.34,.83,broad*.92+.08*flecks);
    vec3 col=mix(vec3(.52,.68,.8),vec3(.14,.33,.54),clamp(R.y*1.27,0.,1.));
    col=mix(vec3(.034,.065,.045)*(.55+flecks),mix(col,vec3(.89,.93,.96),cloud),skyline);
    float fresnel=.134+.41*pow(1.-abs(dot(I,N)),3.);
    outgoingLight=mix(outgoingLight,col*(1.-.965*night),fresnel);
    #include <opaque_fragment>
   `);
  };
  // Angular stone courses in the museum's retaining wall. Positions in
  // metres keep the random block outlines uninterrupted across the curve.
  const masonry=new T.MeshStandardMaterial({roughness:.94});
  masonry.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{grit:U.grit,wet:U.wet});
   s.vertexShader='varying vec3 wallP;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    wallP=(instanceMatrix*vec4(position,1.)).xyz;
   `);
   s.fragmentShader=`
   varying vec3 wallP;
   uniform sampler2D grit;uniform float wet;
   vec2 stoneCode(vec2 v){
    vec3 u=fract(v.xyx*vec3(.11369,.13787,.10311));
    u+=dot(u,u.yzx+19.19);
    return fract(vec2((u.x+u.y)*u.z,(u.y+u.z)*u.x));
   }
   `+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uv0=vec2(dot(wallP.xz+vec2(3140.,-6700.),vec2(-.856,.517)),wallP.y);
    vec3 smallGrain=texture2D(grit,uv0*1.13).rgb;
    vec2 grid=uv0*vec2(2.36,2.91)+.073*(smallGrain.gr-.5);
    float first=10.,second=10.,tone=.5;vec2 ray=vec2(0.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     vec2 id=floor(grid)+vec2(float(i),float(j)),key=stoneCode(id);
     vec2 delta=grid-id-.16-key*.68;
     float dist=dot(delta,delta);
     if(dist<first){second=first;first=dist;tone=key.x;ray=delta;}
     else second=min(second,dist);
    }
    float edgeDist=sqrt(second)-sqrt(first);
    float aa=clamp(length(fwidth(grid))*.35,.01,.42);
    float joint=smoothstep(.041-aa,.065+aa,edgeDist);
    float age=texture2D(grit,uv0*.196).r;
    float chip=smoothstep(.061,.245,edgeDist);
    vec3 rock=mix(vec3(.12,.113,.089),vec3(.22,.224,.21),tone);
    rock*=.61+.51*smallGrain.x+.22*age+.12*chip+.41*ray.y*(1.-chip);
    vec3 mortar=vec3(.058,.059,.051)*(.68+.74*age);
    diffuseColor.rgb=mix(mortar,rock,joint)*(1.-.49*wet);
   `);
  };
  const ceramic=new T.MeshStandardMaterial({roughness:.71});
  ceramic.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{grit:U.grit,wet:U.wet});
   s.vertexShader='varying vec2 tileXY;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec3 metric=(position+.5)*span;
    tileXY=vec2(metric.x+metric.z,metric.y);
   `);
   s.fragmentShader='varying vec2 tileXY;uniform sampler2D grit;uniform float wet;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvTile=tileXY*vec2(4.39,8.88);
    vec2 aaTile=max(fwidth(uvTile),vec2(.003));
    vec2 line=1.-smoothstep(vec2(.014)-aaTile*.5,vec2(.014)+aaTile*.5,abs(fract(uvTile+.5)-.5));
    float seam=max(line.x*clamp(1.-aaTile.x,0.,1.),line.y*clamp(1.-aaTile.y,0.,1.));
    vec2 dust=texture2D(grit,tileXY*vec2(.39,.06)).rg;
    float tileTone=texture2D(grit,floor(uvTile)*.071).g;
    diffuseColor.rgb*=(.83+.13*dust.x+.12*dust.y+.12*tileTone)*(1.-.31*seam)*(1.-.24*wet);
   `);
  };
  const glass=new T.MeshStandardMaterial({color:0xe7f4f7,metalness:.3,roughness:.17,
   transparent:true,opacity:.24,depthWrite:false});
  const brushed=new T.MeshStandardMaterial({roughness:.36,metalness:.43});
  brushed.onBeforeCompile=solid.onBeforeCompile;
  const geometries={steel:new T.BoxGeometry(),masonry:new T.BoxGeometry(),wheel:new T.CylinderGeometry(.5,.5,1,16),ceramic:new T.BoxGeometry(),pane:new T.BoxGeometry(),box:new T.BoxGeometry(),round:new T.CylinderGeometry(.5,.5,1,6),
   slab:new T.BoxGeometry(),glass:new T.BoxGeometry(),sprig:new T.CylinderGeometry(.026,.5,1,6,3),
   rib:new T.CylinderGeometry(.5,.5,1,3,1,true),orb:new T.SphereGeometry(.5,7,4),
   globe:new T.SphereGeometry(.5,10,7),lantern:new T.SphereGeometry(.5,10,7),light:new T.BoxGeometry()};
  let ribs;
  for(const [type,items] of groups){
   const glow=type==='light'||type==='lantern'||type==='globe';
   const material=type==='steel'?brushed:type==='masonry'?masonry:type==='ceramic'?ceramic:type==='pane'?pane:glow?lamps:type==='slab'?granite:type==='glass'?glass:solid;
   const mesh=new T.InstancedMesh(geometries[type],material,items.length);
   items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
   mesh.castShadow=!glow&&type!=='glass'&&type!=='slab';
   mesh.receiveShadow=!glow;group.add(mesh);
   if(mobile&&mesh.count>=75)mesh.userData.staticDistrict=true;
   if(type==='rib'){ribs=mesh;ribs.castShadow=false}
  }
  if(roofPos.length){
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(roofPos,3));
   geometry.setAttribute('asphalt',hasHatching?new T.Float32BufferAttribute(asphaltMask,1):new T.Uint8BufferAttribute(asphaltMask,1));
   geometry.setAttribute('color',new T.Float32BufferAttribute(roofColor,3));geometry.computeVertexNormals();
   const surface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.76});
   surface.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{grit:U.grit,tar:U.tar||U.grit,wet:U.wet,snow:U.snow||{value:0}});
    shader.vertexShader='attribute float asphalt;varying float paved;varying vec3 worldPt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nworldPt=position;paved=asphalt;');
    shader.fragmentShader='varying float paved;varying vec3 worldPt;uniform sampler2D grit,tar;uniform float wet,snow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 coords=worldPt.xz+worldPt.y*.15;
      float grain=texture2D(grit,coords*.4).r;
      float stain=texture2D(grit,coords*.052).g;
      if(paved>.5){
       // Project in metres across all strips to avoid a new seam every metre.
       vec2 road=worldPt.xz;
       float fine=texture2D(tar,road/4.15).r;
       float coarse=texture2D(tar,mat2(.83,-.56,.56,.83)*road*.114).g;
       float stone=clamp(.58*fine+.42*coarse,.022,.30);
       float aggregate=1.+2.26*(stone-.115)+.34*(grain-.5);
       diffuseColor.rgb*=aggregate*(.85+.31*stain)*(1.-.57*wet);
       if(paved>1.5){
        // Analytic antialiasing. Integrate the repeating paint band over the pixel
        // footprint so distant diagonals resolve to their mean instead of strobing.
        float span=max(fwidth(paved)*1.1,.002);
        vec2 limits=paved+span*vec2(-.5,.5);
        vec2 area=.332*floor(limits)+min(fract(limits),vec2(.332));
        float cover=mix(clamp((area.y-area.x)/span,0.,1.),.332,smoothstep(.8,2.0,span));
        vec3 paint=vec3(.625,.611,.567)*(.64+.27*grain+.14*stain+.11*aggregate);
        diffuseColor.rgb=mix(diffuseColor.rgb,paint*(1.-.4*wet),cover);
       }
       float deposit=clamp(.31+.57*(stain-.31)+.27*(grain-.4),0.,1.);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.75,.81)*(.78+.35*grain),snow*deposit);
      }else diffuseColor.rgb*=(.44+.76*grain+.39*stain)*(1.-wet*.33);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      if(paved>.5)roughnessFactor=mix(.86,.42-.21*stain,wet*(1.-snow*.84));
    `);
   };
   const mesh=new T.Mesh(geometry,surface);
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  const panels=new T.BufferGeometry();panels.setIndex(idx);
  panels.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  panels.setAttribute('uv',new T.Float32BufferAttribute(uv,2));panels.computeVertexNormals();
  group.add(new T.Mesh(panels,atlas.mat));
  // Keep only the buffers owned by the meshes once the district is built.
  groups.clear();
  roofPos.length=asphaltMask.length=roofColor.length=pos.length=uv.length=idx.length=0;
  const bounds=new T.Box3().setFromObject(group);
  return (cam,env)=>{
   const distance=bounds.distanceToPoint(cam.position);
   group.visible=distance<(mobile?335:850);
   if(group.visible)traffic.update(cam);
   if(ribs)ribs.visible=distance<125;
   lamps.color.setScalar(.85+env.lamps*2.35);
  };
 }
 return {vehicle,face,wall,piece,rod,roof,tile,plaque,lantern,flush};
}

function balustrade(d,x,y,z,length,count,drop=0,along=false,omitLast=false){
 const {piece,rod}=d;
 const step=length/count;
 const p=t=>new V(x+(along?0:t*step),y-t*drop/count,z+(along?t*step:0));
 for(let i=0;i<=(omitLast?count-1:count);i++){
  const a=p(i);
  for(const [h,w,r] of [[.15,.36,.3],[.65,.22,.87],[1.07,.3,.08],[1.16,.26,.12],[1.25,.18,.07]]){
   piece(stone,a.x,a.y+h,a.z,w,r,w);
  }
  if(i===count)continue;
  const b=p(i+1),m=p(i+.5),pitch=along?Math.atan2(drop,length):0;
  for(const [h,w,r,tone] of [[.19,.21,.13,0xb7b1a6],[.54,.105,.57,0xc8c5bb],[.85,.18,.105,stone]]){
   const span=Math.hypot(step,drop/count)-.08;
   piece(tone,m.x,m.y+h,m.z,along?w:span,r,along?span:w,'box',pitch);
  }
  if(!along){
   piece(0xa9a89f,m.x,m.y+.525,m.z+.06,step-.47,.36,.033);
   piece(stone,m.x,m.y+.525,m.z+.084,step-.56,.27,.033);
   piece(0xbab9ad,m.x,m.y+.525,m.z+.108,.17,.17,.035);
  }
  rod(0xdddcd4,a.clone().addScaledVector(up,.95),b.addScaledVector(up,.95),.138);
 }
}
// OSM way 203799171, front at local z=0. +Z points towards Zhishan Road.
// Survey centre and bearing are supplied by the entrance layout. Plan offsets
// use NLSC PHOTO2. Heights and the eave curves are perspective estimates.
function hall(d,p,yaw){
 const {piece,tile,plaque,wall,rod}=d;
 d.face(p,yaw);
 const limestone=0xe3e0d4,tan=0xd0ac72,ochre=0xc29c63,trim=0xb8935e;
 const coping=0xf0eee6,shadow=0x605a4c,bronze=0x544332,frame=0x91816b;
 const jadeTile=0x387f70,ridge=0xd79842,dark=0x203a33,glaze=0x599887;
 const pi=Math.PI;
 // Full, truncated and square-pyramidal roof sections. A matching inset on
 // all four faces leaves the glazed edge around the upper open roof.
 function glazeRoof(x,y,z,W,D,H,inset,deck=true){
  const X=W/2,Z=D/2,u=Math.max(.012,X-inset),v=Math.max(.012,Z-inset);
  const point=(a,b,t)=>{
   const end=(Math.abs(a*b)**6)*(1-t)**2;
   return new V(x+a*(X+(u-X)*t),y+H*(.41*t+.59*t*t+.24*end),z+b*(Z+(v-Z)*t));
  };
  for(const side of [-1,1])for(const ix of [false,true]){
   const at=(s,t)=>ix?point(side,s,t):point(s,side,t);
   const n=Math.max(8,Math.ceil((ix?D:W)/(ix||side<0?(mobile?1.68:.91):(mobile?.74:.32))));
   for(let i=0;i<n;i++){
    const a=i/n*2-1,b=(i+1)/n*2-1;
    let A=at(a,0),B=at(b,0);
    tile(A,B,B.clone().addScaledVector(up,-.21),A.clone().addScaledVector(up,-.21),dark);
    rod(glaze,A,B,.14,'rib');
    for(let j=1;j<=4;j++){
     const C=at(b,j/4),D=at(a,j/4);
     tile(A,B,C,D,[jadeTile,0x398173,0x357e6e,0x448679][i%4]);
     if(!mobile&&!ix&&side===1)rod(glaze,A,D,.089,'rib');
     A=D;B=C;
    }
   }
   if(Math.max(u,v)>.04)rod(ridge,at(-1,1),at(1,1),H>.9?.36:.22);
   const edge=ix?-side:side;
   for(let j=0;j<5;j++)rod(ridge,at(edge,j/5),at(edge,(j+1)/5),.23);
   if(H>2.8&&deck){
    const tip=at(edge,1);
    piece(0xc48537,tip.x,tip.y+.41,tip.z,.84,.99,.74);
    for(const a of [-1,1])piece(ridge,tip.x+a*.32,tip.y+.99,tip.z,.21,.46,.62);
    for(let j=1;j<=4;j++){
     const pt=at(edge,j*.043);
     piece(ridge,pt.x,pt.y+.22,pt.z,.164,.33,.21);
    }
   }
  }
  if(deck&&u>.01&&v>.01)piece(0x72645a,x,y+H-.093,z,2*u,.18,2*v);
  piece(0x927f62,x,y-.185,z,W-.28,.15,D-.28);
 }
 // Painted concrete bracket course and the inverted V between corbels.
 function frieze(x,z,w,y,upper=false){
  const color=upper?0x537061:limestone;
  const pitch=upper?2.56:1.91,n=Math.max(2,Math.round(w/pitch));
  piece(upper?dark:0x9e825a,x,y-.86,z+.06,w,1.59,.29);
  piece(color,x,y-1.4,z+.33,w,.23,.54);
  piece(color,x,y-.33,z+.65,w,.18,1.07);
  for(let j=0;j<n;j++){
   const a=x-w/2+w*(j+.5)/n;
   piece(color,a,y-1.49,z+.49,.25,.48,.69);
   piece(color,a,y-.74,z+.49,.28,.71,.67);
   piece(color,a,y-.94,z+.58,.96,.18,.76);
   if(upper){
    piece(0x334e40,a,y-.57,z+.78,1.58,.24,1.3);
    piece(0x839889,a,y-.56,z+1.22,.32,.39,1.26);
   }
   if(!mobile&&j<n-1){
    const m=a+w/n*.5;
    for(const k of [-1,1])rod(color,new V(m,y-.51,z+.35),new V(m+k*.47,y-1.19,z+.35),.14,'box');
   }
  }
 }
 // Glazed daylight well. Eleven mullion bays over the two pitches. The
 // calligraphy was not available as surveyed artwork and is left unprinted.
 const half=8.52,deckY=4.65;
 piece(0x89857e,0,.18,6.75,17.16,.51,10.28,'slab');
 for(const [y0,z0,y1,z1] of [[.44,11.33,2.94,7.42],[2.94,7.42,4.19,2.36]]){
  const h=y1-y0,r=z0-z1,L=Math.hypot(h,r),angle=Math.atan2(h,r);
  for(let i=0;i<11;i++){
   const x=(i-5)*(16.89/11);
   piece(y0<1?0x527274:0x829b8b,x,(y0+y1)*.5,(z0+z1)*.5,16.89/11-.015,.13,L,'pane',angle);
  }
  for(let j=0;j<=11;j++){
   const x=-8.45+j*16.9/11;
   rod(frame,new V(x,y0+.08,z0),new V(x,y1+.08,z1),.061,'box');
  }
  for(const t of [.015,.5,.99])piece(shadow,0,y0+h*t+.071,z0-r*t,16.92,.072,.079,'box',angle);
 }
 piece(0x596338,0,.43,11.53,16.89,.067,.35);
 piece(0x827967,0,.325,11.89,17.19,.37,.34);
 const N=30,step=9.9/N,rise=deckY/N;
 for(const k of [-1,1]){
  // Front door recesses underneath the upper terrace.
  const a=k*30.2;
  piece(0x776e5f,a,1.86,-2.4,32.58,5.16,2.37);
  piece(0x283738,a,1.75,-1.12,32.13,3.98,.13,'pane');
  for(let j=0;j<23;j++)piece(bronze,k*(14.65+1.42*j),1.74,-1.03,.094,3.92,.12);
  for(let j=0;j<6;j++){
   const x=k*(15.05+6.25*j);
   piece(0x9f9486,x,1.76,-.34,.61,3.94,.97);
   piece(limestone,x,3.49,-.31,.97,.39,1.24);
  }
  piece(0x9d9381,a,3.74,.36,32.5,.49,3.23);
  piece(coping,a,4.19,.59,32.58,.48,3.01);
  for(let i=0;i<N;i++){
   const y=deckY-i*rise,z=2.1+(i+.5)*step;
   piece([0x918c83,0x898780,0x838178,0x97928b][i%4],k*11.88,y/2-.07,z,5.91,y+.14,step+.006);
   piece(0xb2ada4,k*11.88,y-.024,z+.15,5.91,.049,.05);
  }
  for(const x of [8.74,15.03]){
   for(const [dy,h,w] of [[-.44,1.01,.58],[.16,.21,.42]]){
    piece(limestone,k*x,deckY*.5+dy,7.05,w,h,Math.hypot(deckY,9.9)+.06,'box',Math.atan2(deckY,9.9));
   }
   balustrade(d,k*x,deckY,2.1,9.9,8,deckY,true);
  }
  balustrade(d,k<0?-46.45:15.03,deckY,2.1,31.42,16);
  wall(k*30.7,.06,31.92);
 }
 piece(0xa39b8d,0,1.85,-10.69,93.41,5.23,17.78);
 piece(coping,0,4.515,-8.75,93.37,.27,21.78,'slab');
 piece(limestone,0,2.16,.13,30.23,4.57,4.2);
 balustrade(d,-8.68,deckY,2.02,17.36,10);
 wall(0,11.98,30.57);
 // Ochre brick podium with projecting bays. The crown and shoulders have
 // different setbacks, and the upper hall stands farther back again.
 piece(tan,0,8.78,-40.6,31.61,12.8,43.2,'ceramic');
 piece(trim,0,8.74,-19.06,31.74,.14,.34);
 piece(0x805336,0,6.71,-18.91,5.58,4.14,.19);
 for(const x of [-3.28,3.28])piece(limestone,x,6.78,-18.65,.76,4.38,.78);
 piece(limestone,0,9.11,-18.66,7.5,1.71,.67);
 plaque(0,9.12,-18.272,6.71,1.29,'院 物 博 山 中','#dfdac9','#8a6736');
 frieze(0,-19,31.6,14.31);
 glazeRoof(0,14.26,-40.68,33.18,46.21,1.01,2.1);
 for(const k of [-1,1]){
  const x=26.2*k;
  piece(tan,x,9.1,-29.07,21.56,12.67,28.3,'ceramic');
  piece(ochre,k*49.5,8.67,-29.35,27,12.34,23.64,'ceramic');
  piece(trim,x,4.88,-14.88,21.75,.47,.23);
  frieze(x,-14.96,21.65,15.66);
  frieze(k*49.5,-17.48,27.04,14.93);
  glazeRoof(x,15.66,-29.07,22.79,31.4,1.03,1.91);
  glazeRoof(k*49.5,14.93,-29.35,28.07,26.7,1.12,2.21);
  // Narrow white ornamental panels above the projecting stone balconies.
  piece(limestone,k*26.4,9.86,-14.68,3.01,8.67,.47);
  for(let j=0;j<8;j++){
   const y=7.08+.871*j;
   piece(j>=6?0x657774:0xcebc9d,k*26.4,y,-14.41,2.37,.61,.093);
   for(const z of [-1,0,1])piece(coping,k*26.4+z*.66,y,-14.33,.14,.66,.093);
  }
  piece(coping,k*26.4,8.14,-14.11,5.56,.42,2.1);
  balustrade(d,k*26.4-2.58,8.35,-13.22,5.16,3);
  // Inner square pavilions, visible over the side galleries.
  piece(0xcdb787,k*31,16.63,-46.6,12.94,3.05,13.93,'ceramic');
  glazeRoof(k*31,17.62,-46.6,15.26,15.26,3.41,7.63,false);
  piece(ridge,k*31,21.52,-46.6,.54,1.15,.54,'round');
  piece(ridge,k*31,22.12,-46.6,.56,.59,.56,'orb');
  // OSM front returns and projecting outer wings.
  const w=k<0?13.72:15.96,jut=k<0?8.38:7.19,bx=k*(46.69+w*.5);
  piece(0xa19682,bx,1.88,jut-12.4,w,5.2,24.8);
  piece(tan,bx,8.13,jut-12.4,w,7.82,24.8,'ceramic');
  piece(limestone,bx,4.68,jut-.15,w+.54,.68,1.06);
  piece(trim,bx,5.34,jut+.02,w,.35,.31);
  frieze(bx,jut,w,12.25);
  glazeRoof(bx,12.25,jut-12.4,w+2.2,27.24,3.58,w*.34);
  wall(bx,jut,w);
  // Irregular side returns beyond the line of the projecting front wings.
  // The service walls are plain where the documented street view ends.
  const edge=k<0?67.4:68.1,front=k<0?-24.4:-26.4,rear=k<0?-45.5:-44;
  piece(ochre,k*(edge+38)*.5,6.15,(front+rear)*.5,edge-38,14.35,front-rear,'ceramic');
  piece(limestone,k*(edge+38)*.5,13.43,(front+rear)*.5,edge-37.9,.26,front-rear+.09);
  const reach=k<0?-71.1:-69.6,width=k<0?39.1:40.1;
  piece(ochre,k*(width+15)*.5,6.87,(reach-42)*.5,width-15,16.99,-reach-42,'ceramic');
  piece(frame,k*(width+15)*.5,15.43,(reach-42)*.5,width-15,.14,-reach-42);
 }
 // Recessed fourth-storey loggia and its broad, gilded truncated hip roof.
 piece(limestone,0,17.74,-43.64,23.64,5.48,23.8);
 piece(0x344642,0,16.76,-31.62,15.86,2.84,.23,'pane');
 for(let j=-6;j<=6;j++){
  const x=j*1.29;
  piece(j%4===2||j%4===-2?limestone:frame,x,16.88,-31.43,j%4===2||j%4===-2?.39:.095,3,.19);
 }
 piece(frame,0,17.13,-31.44,15.87,.106,.2);
 piece(dark,0,18.13,-31.4,23.88,.41,.51);
 piece(0x839c89,0,18.54,-31.39,23.99,.42,.52);
 frieze(0,-31.71,23.88,20.63,true);
 piece(limestone,0,15.21,-30.37,28.48,.37,3.52);
 for(let n=-20;n<=20;n++)piece(coping,n*.684,15.77,-28.72,.053,.85,.053);
 for(const y of [15.95,16.15])piece(coping,0,y,-28.72,27.4,.07,.072);
 glazeRoof(0,20.71,-43.64,31.75,31.55,4.36,7.58);
 // The festival recolouring of individual flags is not simulated. The flag
 // here follows the north campus's own front view and uses solid colour panels.
 const mast=-14.15;
 piece(0xbab9ac,0,16.76,mast,.12,24.17,.12,'round');
 piece(0xc8a667,0,28.91,mast,.24,.24,.24,'orb');
 const cloth=(u,v)=>new V(-3.06*u,28.57-2.04*v-.46*u+.071*Math.sin(6*u),mast+.26*Math.sin(7*u+.42*v));
 function patch(x,y,u,v,color){tile(cloth(x,y),cloth(u,y),cloth(u,v),cloth(x,v),color)}
 for(let i=0;i<12;i++)for(let j=0;j<2;j++)patch(i/12,j*.5,(i+1)/12,(j+1)*.5,i<6&&!j?0x12257a:0xd7322d);
 if(!mobile){
  const emblem=(r,a)=>cloth(.25+r*Math.cos(a)/3.06,.25+r*Math.sin(a)/2.04).add(new V(0,0,.025));
  for(let j=0;j<24;j++){
   const a=(j-.5)*pi/12,b=(j+.5)*pi/12;
   tile(emblem(.16,a),emblem(.16,b),emblem(.007,b),emblem(.007,a),0xffffff);
   if(j%2===0)tile(emblem(.194,a),emblem(.194,b),emblem(.373,b-.12),emblem(.373,a+.12),0xffffff);
  }
 }
}

const signs=[
 ['#782724','#ffe6a8',0x762c30],['#ead09c','#782a20',0xb78b30],
 ['#193e3b','#f4d28f',0x45664e],['#443024','#f3c375',0x8d3c37],
 ['#972e20','#fff6d6',0xa3792b],['#284040','#f7ebca',0x2d594c]
];

function marketLane(d,height){
 const arm=junctions.find(j=>j.id===3402242235).arms[0];
 const [a,b]=arm.points,yaw=Math.atan2(a[0]-b[0],a[1]-b[1]);
 const base=new V(a[0],0,a[1]);
 const at=(x,s)=>{
  const p=new V(x,0,-s).applyAxisAngle(up,yaw).add(base);
  p.y=height(p.x,p.z);
  return p;
 };
 const w=arm.w*.5;
 for(const k of [-1,1]){
  // Metal returns in the openings between the main row and market units.
  const p=at(k*(w+1.31),8.31);
  d.face(p,yaw-k*PI/2);
  d.piece(0x807461,0,1.02,-.34,9.23,4.54,.56);
  d.piece(0x53554e,0,1.41,-.032,8.95,2.81,.17);
  for(let i=-1;i<=1;i++){
   const x=i*2.94;
   d.piece(0x97938a,x,1.37,.072,2.82,2.66,.059);
   for(let j=0;j<19;j++)d.piece(0x5a5d54,x,.16+.13*j,.106,2.82,.022,.023);
   d.piece(0x6c6554,x+1.461,1.68,.098,.112,3.71,.243);
   d.piece(0xb54a33,x,2.99,.41,2.97,.11,1.16,'box',.17);
   d.piece(0x913426,x,2.82,.976,2.97,.24,.096);
  }
  for(let i=0;i<5;i++){
   const p=at(k*(w+2.71),16.14+6.04*i);
   frontage(d,p,yaw-k*PI/2,6.055,27+i+(k+1)*4,4.47);
  }
 }
 d.face(at(0,4.7),yaw);
 const x=w+.72;
 d.piece(0x5e5341,x,1.84,0,.133,4.31,.136);
 d.piece(0x5e5341,x+.41,3.73,0,1.19,.091,.107);
 d.plaque(x+.36,3.69,.07,1.89,.56,'中山路新市場','#0f5642','#fffbe3');
}

function frontage(d,p,yaw,w,seed,depth=6.5){
 const {piece,rod,plaque,wall}=d;
 d.face(p,yaw);
 const dark=seed>=40;
 const ash=dark?[0x736d67,0x4b4e50,0x595b5b][seed%3]:
   [0xb3a390,0xa47764,0x938e83,0xc2b49e,0x8f715f][seed%5];
 const [bg,fg,fabric]=signs[seed%6],h=3.94+3*(1+seed%3),a=w*.5;
 const name=['金山茶行','北海岸旅店','手工糕餅','五金百貨','海味乾貨','老街麵館','涼水舖','山海小館','水果行'][seed%9];
 piece(ash,0,h*.5-1.6,-depth*.5,w,h+3.2,depth);
 if(dark){
  for(let i=0;i<26;i++)piece(0x838482,(i/26-.5)*w,h*.5,.004,.009,h,.013);
  for(let i=16;i<h*4;i++)piece(0x838482,0,i/4,.004,w,.009,.014);
 }
 piece(0x414039,0,1.61,.035,w-.36,3.39,.13);
 piece(0x726d62,0,-.98,.81,w,2.25,2.07);
 piece(0xafaa9c,0,.137,.81,w,.087,2.12);
 wall(0,1.56,w-.07);
 for(const s of [-1,1]){
  const x=s*(a-.23);
  piece(ash,x,1.75,.83,.38,4.58,1.7);
  piece(0x655e55,x,.32,.89,.43,1.16,1.72);
  piece(0x8b8178,x,h*.5+1,.065,.22,h-2,.25);
 }
 if(seed%4===2){
  piece(0x76746d,0,1.62,.16,w-.69,3.2,.14);
  for(let j=0;j<23;j++)piece(0x54534e,0,.3+.116*j,.25,w-.76,.043,.041);
 }else{
  for(let j=-2;j<=2;j++){
   const x=(w-.93)*j/5;
   piece(0x2c3939,x,1.59,.18,(w-1.22)/5,2.89,.11);
   piece(0xb3a896,x,.7,.247,(w-1.03)/5,.11,.073);
   piece(0x756954,x,2.59,.247,(w-1.03)/5,.086,.084);
  }
  piece(0xf7ddab,0,2.73,.99,w*.51,.05,.075,'light');
  if(seed%2===0)for(let j=-1;j<=1;j++){
   piece(0x72513d,j*1.23,.57,.85,1.19,.83,.91);
   piece(0xc39963,j*1.23,1.02,.85,1.26,.14,.97);
   for(let i=-2;i<=2;i++)piece(0xb88845,j*1.23+.217*i,1.22,1.14,.206,.23,.24,'orb');
  }
 }
 piece(0x797163,0,3.21,.98,w,.26,2.37);
 piece(fabric,0,3,1.69,w-.55,.085,1.04,'box',.24);
 piece(fabric,0,2.8,2.16,w-.55,.22,.045);
 plaque(0,3.74,2.14,w-.43,.99,name,bg,fg);
 for(let floor=0;floor<1+seed%3;floor++){
  const y=5.54+floor*3;
  piece(0xc8beac,0,y-1.2,.19,w,.19,.64);
  for(const k of [-1,1]){
   const x=k*w*.217;
   piece(0x535048,x,y,.095,w*.37,1.97,.24);
     piece((seed+floor)%3?0x394342:0x586766,x,y,.23,w*.352,1.81,.12);
     if((seed*11+floor*3+k+37)%7===0){
      piece(0x988869,x-.08,y+.42,.303,w*.26,.613,.024,'light');
      piece(0x454741,x-.08,y+.383,.319,w*.28,.043,.022);
     }
   for(let j=-1;j<=1;j++)piece(0xb5aea1,x+j*w*.089,y,.31,.048,1.87,.057);
   piece(0xc2bbb0,x,y+.37,.31,w*.35,.062,.057);
   if((seed+floor+k)%3===0){
    piece(0xc4bbb0,x,y-.79,.62,.86,.62,.53);
    piece(0x52544f,x-.09,y-.79,.899,.46,.043,.46,'round',PI/2);
    for(let j=-2;j<=2;j++)piece(0xa39d90,x-.078,y-.79+j*.08,.925,.45,.023,.025);
   }
  }
  if((seed+floor)%2===1){
   piece(0x9c9384,0,y-1.18,.61,w-.47,.18,1.4);
   piece(0x565750,0,y-.35,1.23,w-.54,.063,.057);
   for(let j=-7;j<=7;j++)piece(0x565750,(w-.57)*j/14,y-.76,1.23,.032,.86,.044);
  }
 }
 piece(0x675e54,0,h,.04,w+.11,.26,1.06);
 piece(0xc8b7a4,0,h+.17,.02,w+.15,.11,1.17);
 if(seed%2){
  piece(0x8f9088,1,h+.87,-1.8,1.48,1.59,1.48,'round');
  for(let i=0;i<4;i++)piece(0x555b56,1,h+.31+i*.42,-1.8,1.54,.044,1.54,'round');
 }
 // Suspended local service cables with a slight sag.
 for(let j=0;j<2;j++){
  const y=4.17+j*.17;
  for(const s of [-1,1])rod(ink,new V(s*a,y,2.33),new V(0,y-.19,2.33),.023);
 }
 // Both corner units have an exposed end facing traffic. Wrap the awning
 // and window openings around the corner, keeping them on the pavement.
 if(seed===8||seed===11){
  const side=p.clone().add(new V(a,0,-depth/2).applyAxisAngle(up,yaw));
  d.face(side,yaw+PI/2);
  const plinth=seed===11?1.39:0;
  piece(0x343c39,0,1.6-plinth*.5,.05,depth-.41,3.03+plinth,.12);
  for(let j=-2;j<=2;j++)piece(0x8d7960,j*(depth-.5)/4,1.58-plinth*.5,.126,.063,3.01+plinth,.073);
  piece(0x8d7960,0,.43-plinth,.15,depth-.46,.066,.069);
  if(plinth){
   piece(0x776b60,0,-1.91,.071,depth,1.08,.19);
   piece(0xafa694,0,-1.35,.103,depth,.116,.26);
   piece(0x8d7960,0,.82,.151,depth-.46,.107,.061);
  }
  piece(0xb5a584,0,2.38,.15,depth-.46,.066,.069);
  piece(fabric,0,3.16,.29,depth+.12,.087,.75,'box',.18);
  piece(fabric,0,3,.63,depth,.19,.034);
  for(let j=0;j<1+seed%3;j++){
   const y=5.5+3*j;
   piece(0x374140,0,y,.06,depth-.77,1.89,.14);
   piece(0xaba89c,0,y-.99,.14,depth-.53,.18,.34);
   piece(0xb5b0a4,0,y+.34,.144,depth-.62,.08,.057);
   for(let k=-2;k<=2;k++)piece(0x8d8980,k*(depth-.73)/4,y,.16,.06,1.92,.083);
  }
  plaque(0,3.74,.14,depth-.23,.87,name,bg,fg);
  if(seed===11)plaque(-depth*.31,6.21,.44,1.01,3.98,'金包里街','#843726','#fee1a7','',true);
 }
}

function junction(d,at,height){
 // At the turn into Jinbaoli the uphill lane follows the mapped bend to
 // Wenhua 2nd Rd. Its first metres meet the outside of the playable curve.
 const {piece,tile}=d;
 const entry=junctions.find(j=>j.id===771821281);
 const arm=entry.arms.find(a=>a.way===61919921);
 const controls=arm.points.map(([x,z])=>new V(x,0,z));
 // Corner rounding stays close to the surveyed vertices, even at the short
 // bend with two long adjacent tangents.
 const smooth=[controls[0]];
 for(let i=1;i<controls.length-1;i++){
  const a=controls[i-1],b=controls[i],c=controls[i+1];
  const span=Math.min(3.2,.38*b.distanceTo(a),.38*b.distanceTo(c));
  const p=b.clone().lerp(a,span/b.distanceTo(a)),q=b.clone().lerp(c,span/b.distanceTo(c));
  smooth.push(p,b.clone().lerp(p,.055).lerp(q,.055),q);
 }
 smooth.push(controls.at(-1));
 const line=new T.CatmullRomCurve3(smooth),length=line.getLength();
 const walk=Array.from({length:37},(_,i)=>at(entry.m+i-14));
 const roadGap=p=>{
  let best=30;
  for(const a of walk)best=Math.min(best,Math.hypot(p.x-a.p.x,p.z-a.p.z)-a.edge);
  return best;
 };
 function along(s){
  const t=s/length,p=line.getPointAt(t),v=line.getTangentAt(t);
  const yaw=Math.atan2(-v.x,-v.z);
  const w=arm.w*.5+1.64*Math.max(0,1-s/10)**2;
  function side(x,h=.122){
   const q=p.clone().add(new V(x,0,0).applyAxisAngle(up,yaw));
   q.y=height(q.x,q.z)+h;
   if(s<10)q.y-=.179*(1-T.MathUtils.smoothstep(roadGap(q),-.34,.18));
   return q;
  }
  return {p,yaw,side,w};
 }
 d.face(new V(),0);
 const bands=[0x777670,0x797671,0x7b7770,0x746f69,0x827e75];
 const steps=Math.ceil(length/.375);
 let a=along(0);
 for(let j=1;j<=steps;j++){
  const s=j*length/steps,b=along(s);
  // Stagger pavers. The outer courses and gutter continue up the steeper
  // part of the slope and share vertices with the lower stone surface.
  const n=9;
  const edge=(r,i)=>r.side((r.w-.244)*T.MathUtils.clamp((i-.5*(j%2))*2/n-1,-1,1));
  for(let i=0;i<n+j%2;i++)tile(edge(a,i),edge(a,i+1),edge(b,i+1),edge(b,i),bands[(j*17+i*7+Math.floor(i*j*.11))%5]);
  for(const k of [-1,1]){
   const lane=(r,x,h)=>r.side(k*(r.w+x),h);
   const strip=(l,r,h,H,c)=>tile(lane(a,l,h),lane(a,r,H),lane(b,r,H),lane(b,l,h),c);
   strip(-.244,-.113,.122,.118,0x999689);
   strip(-.113,.07,.118,.116,j%21===3?0x373432:0x5e5c55);
   if(s<6)continue;
   strip(.07,.07,.116,.244,0x6e6b64);
   strip(.07,.27,.244,.249,j%13<6?0x9c5044:0xb3aa9a);
   strip(.27,1.45,.249,.231,0x95918a);
   strip(1.45,1.45,.231,-.135,0x807971);
  }
  a=b;
 }
 // The direction board hangs off a single post by the left curb. Neither
 // the sign nor the pedestrian route should block the connecting street.
 const step=along(8.4);
 const base=step.side(-step.w-.73,.22);
 d.face(base,at(32605).yaw);
 piece(0x656964,0,1.68,0,.158,4.1,.157,'round');
 piece(0x656964,0,3.56,0,2.94,.11,.11);
 d.plaque(0,3.55,.12,3.43,.91,'金山老街  ↗','#075943','#f7f4de','JINSHAN OLD STREET');
 d.wall(0,0,.21);
 // Retain shop fronts on both sides, setting each back where the branch
 // bends. A return wing must also clear the playable old street.
 function unit(p,yaw,w,i,depth=5.4){
  if(!branchClear(p,yaw,w+.16,depth,2.34,.23))return;
  for(let x of [-w/2,0,w/2])for(let z of [-depth,2.34]){
   if(roadGap(p.clone().add(new V(x,0,z).applyAxisAngle(up,yaw)))<.35)return;
  }
  frontage(d,p,yaw,w,i,depth);
 }
 for(let k of [-1,1]){
  for(let i=0;i<11;i++){
   if(k<0&&i<5||k>0&&i<2)continue;
   const b=along(10.8+i*6.54);
   const p=b.side(k*(b.w+3.48),.19);
   unit(p,b.yaw-k*PI/2,6.56,3+i+(k+1)*5,4.63);
  }
 }
 // Set the eastern end of the block beyond the junction of Wenquan Ln 21.
 const cornerUnit=along(24.2);
 for(let i=0;i<4;i++){
  const p=cornerUnit.side(cornerUnit.w+5.91+i*5.85,.21);
  unit(p,cornerUnit.yaw,5.9,i+7,4.58);
 }
 const origin=at(32599);
 // Inside of the bend, beyond the last row of parked scooters.
 d.face(new V(),0);
 function kerb(s,extra,h,k=1){
  const a=at(s),p=a.side(k*(a.edge+extra));
  p.y=height(p.x,p.z)+h;return p;
 }
 // Paved apron behind the scooter row and at the uphill corner.
 for(let s=32591;s<32605;s++){
  const near=1.32;
  tile(kerb(s,near,.078),kerb(s+1,near,.078),kerb(s+1,6,.078),kerb(s,6,.078),0x8d8577);
 }
 function corner(s,t){
  const a=kerb(s,.03,.144,-1);
  const x=a.clone().sub(origin.p).applyAxisAngle(up,-origin.yaw).x;
  const width=Math.min(3.2,Math.max(0,(x-5.54)*1.72));
  return kerb(s,width*t,.138,-1);
 }
 for(let s=32620;s<32631;s++){
  for(let k=0;k<3;k++)tile(corner(s,k/3),corner(s+1,k/3),corner(s+1,(k+1)/3),corner(s,(k+1)/3),0x8b8678);
  const a=corner(s,0),b=corner(s+1,0);
  tile(a,b,b.clone().addScaledVector(up,-.33),a.clone().addScaledVector(up,-.33),0x726d65);
  if(s>32620)tile(a,b,kerb(s+1,.14,.149,-1),kerb(s,.14,.149,-1),0xbbada0);
 }
 for(let s=32605;s<32630;s++){
  const a=kerb(s,.06,.136),b=kerb(s+1,.06,.136);
  tile(a,b,kerb(s+1,2.88,.136),kerb(s,2.88,.136),0x928c80);
  tile(a,b,kerb(s+1,.06,-.18),kerb(s,.06,-.18),0x6b665e);
  tile(kerb(s,.05,.145),kerb(s+1,.05,.145),kerb(s+1,.27,.145),kerb(s,.27,.145),s%8<3?0x9b4d41:0xbfbbae);
 }

}

export function landmarks(scene,g,U,barriers=[]){
 cityRoad(g);
 const at=station(g),atlas=lettering();
 // Extra districts are positioned after the western road bed is graded.
 g.makeDistrict=name=>district(scene,U,atlas,barriers,name);
 const palace=district(scene,U,atlas,barriers,'故宮 · 正館與庭園');
 gateRoad(palace,at,g,hall,balustrade);
 const plants=gardenPlants(scene,at,palace,g);
 const streetFurniture=urban(scene,g,U,name=>district(scene,U,atlas,barriers,name),at,frontage);
 const market=district(scene,U,atlas,barriers,'金山 · 金包里街');
 junction(market,at,g.height);
 const finish=at(-.001);
 function street(distance){
  if(distance<0)return at(distance);
  return {...finish,p:finish.side(0,-distance),side:(x,z=0)=>finish.side(x,z-distance)};
 }
 marketLane(market,g.height);
 marketStreet(market,street,at);
 const updatePalace=palace.flush(),updateMarket=market.flush();
 return (camera,env)=>{
  plants(camera,env);streetFurniture(camera,env);
  updatePalace(camera,env);updateMarket(camera,env);
  atlas.mat.emissiveIntensity=.09+.86*env.lamps;
 };
}
