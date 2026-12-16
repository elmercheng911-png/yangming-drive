// Small area at the start of the north route. Coordinates are metres east/south.
// Manual PHOTO2 z19 traces, with OSM geometry checked against visible roof outlines.
// The two lobes of the red roof share a wall. No facade lettering or windows are inferred.
import * as T from 'three';

const innFront=[[-1030.5,2138.4],[-1022.2,2134.6],[-1020.1,2139.1],[-1028.4,2143]];
const innRear=[[-1030.3,2143.8],[-1020.1,2139.1],[-1016.6,2146.1],[-1026.6,2150.8]];
const small=[[-999.6,2079.1],[-993.9,2074.8],[-989.8,2080.7],[-995.3,2084.9]];
// Leave space at the road-facing corner where the mapped outline overlaps the
// simulated 5.3 m carriageway. The shadow on the road isn't part of the footprint.
const large=[[-1028.9,2034.1],[-1021.3,2028.5],[-1011.9,2041],[-1016.4,2044.8],
             [-1018.8,2041.7],[-1022,2044]];
const west=[[-1103.2,2058.4],[-1095.3,2061.9],[-1099.3,2071.5],[-1089.1,2075.8],
            [-1087.3,2071.7],[-1065.6,2079.5],[-1069.3,2087.9],[-1082.8,2082.6],
            [-1086,2090.1],[-1094.4,2086.6],[-1092.3,2080.5],[-1101.7,2075.2],
            [-1102.8,2076.5],[-1111.2,2072.6],[-1105.7,2060.1]];
const shelter=[[-1056,2163.8],[-1049.6,2161],[-1048,2164.4],[-1054.6,2167]];
const walls=[
  [[-992.7,2105.8],[-983.2,2101.9],[-972.5,2097.5]],
  [[-964.8,2094],[-962.5,2092.7]],
  [[-990,2067.5],[-992.1,2069.4]],
  [[-984,2062.5],[-981.4,2060.3]]
];
// Each pavement outline can run slightly under an adjoining road. Its surface
// follows the *visible* relief triangles below the driving surface.
const aprons=[
  [[-1031,2134.3],[-1026,2132],[-1021.5,2138],[-1032,2144.7],[-1034.7,2138]],
  [[-1107.3,2158],[-1101,2158],[-1099,2161.6],[-1071.3,2159.7],[-1045,2148.8],
   [-1041,2141.7],[-1043,2139.5],[-1033.1,2135.3],[-1037.7,2151.6],[-1044.5,2157.3],
   [-1056.6,2163.2],[-1063.7,2164],[-1067.8,2172],[-1069,2185],[-1090.8,2186.6],
   [-1091.2,2181.5],[-1099,2181.5],[-1104.7,2178.7],[-1107.3,2173.3]],
  [[-1048.6,2126.6],[-1040.7,2122.1],[-1035.4,2132.2],[-1043.5,2136.3]],
  [[-982.7,2101.9],[-993.4,2083.4],[-999.6,2079.1],[-987.4,2065.1],[-966.5,2096.5]],
  [[-985.6,2063.5],[-979.4,2059],[-971.9,2073.5],[-977.9,2076]],
  [[-1006.1,2038.2],[-1003.3,2036.4],[-996.9,2036.1],[-992.1,2038.5],[-984.2,2048.8],
   [-983.7,2057.6],[-987.6,2062.5]],
  [[-1016.7,2044.2],[-1011,2040.1],[-1002.9,2047.4],[-1006.8,2051],[-1012.4,2048.1]],
  [[-948.7,2093.8],[-945.1,2084.2],[-942.5,2080.3],[-937.6,2077.8],[-934,2078],
   [-920,2084.3],[-916,2085.3],[-926,2089.7]],
];
// Centre of the curved paved strip west of the start, ending at the dark roof.
const lane=[[-1044,2125],[-1046.6,2121.8],[-1051.5,2120.2],[-1057.8,2121.4],
            [-1075.3,2127.5],[-1094.7,2134],[-1100,2134.8],[-1106.1,2133.8],
            [-1113.5,2129.5],[-1119.1,2123.4],[-1121.5,2118.9],[-1122.3,2110.9],
            [-1120.9,2103.1],[-1117.5,2097.1],[-1110,2089.3],[-1105.1,2079.5],[-1104,2074.1]];
function strip(path,r){
 const sides=[1,-1].map(sign=>path.map(([x,z],i)=>{
  const [a,b]=path[i-1]||path[i],[c,d]=path[i+1]||path[i];
  const k=sign*r/Math.hypot(c-a,d-b);
  return [x+(b-d)*k,z+(c-a)*k];
 }));
 return sides[0].concat(sides[1].reverse());
}
const westDrive=strip(lane,2);
export const footprints=[innFront,innRear,small,large,west,shelter,...aprons,westDrive,
                        ...walls.map(w=>strip(w,.4))];

function faces(poly){
 return T.ShapeUtils.triangulateShape(poly.map(([x,z])=>new T.Vector2(x,z)),[]);
}

// Trim the existing terrain triangles to the traced edges. This keeps even thin
// parking stripes attached to steep shoulders without altering height or grip.
function projector(terrain,emit,[x0,z0,x1,z1]=[-1160,2000,-880,2220]){
 const {position}=terrain.attributes,index=terrain.index.array,triangles=[];
 for(let j=0;j<index.length;j+=3){
  const x=position.getX(index[j]),z=position.getZ(index[j]);
  if(x<x0||x>x1||z<z0||z>z1)continue;
  const p=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(position,index[j+k]));
  triangles.push({p,minX:Math.min(...p.map(q=>q.x)),maxX:Math.max(...p.map(q=>q.x)),
                    minZ:Math.min(...p.map(q=>q.z)),maxZ:Math.max(...p.map(q=>q.z))});
 }
 function clip(p,[x,z],[X,Z]){
  const side=q=>(X-x)*(q.z-z)-(Z-z)*(q.x-x);
  const out=[];
  let a=p.at(-1),s=side(a);
  for(const b of p){
   const t=side(b);
   if((s<0)!=(t<0))out.push(a.clone().lerp(b,s/(s-t)));
   if(t>=0)out.push(b);
   a=b;s=t;
  }
  return out;
 }
 return (poly,color,lift)=>{
  for(const face of faces(poly)){
   // ShapeUtils emits counter-clockwise triangles in the 2D east/south plane.
   const corners=face.map(i=>poly[i]),xs=corners.map(a=>a[0]),zs=corners.map(a=>a[1]);
   const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
   for(const t of triangles){
    if(t.maxX<left||t.minX>right||t.maxZ<top||t.minZ>bottom)continue;
    let p=t.p;
    for(let i=0;i<3&&p.length>=3;i++)p=clip(p,corners[i],corners[(i+1)%3]);
    for(let i=2;i<p.length;i++)emit(p[0],p[i-1],p[i],color,lift);
   }
  }
 };
}

export function addStructures(scene,g,U,barriers,extras=()=>{}){
 const V=T.Vector3,pos=[],colors=[],profile=[];
 const point=([x,z],y)=>new V(x,y,z);
 const height=([x,z])=>g.height(x,z);
 const mix=([x,z],[X,Z],t)=>[x+(X-x)*t,z+(Z-z)*t];
 const tone=new T.Color();
 function tri(a,b,c,color,lift=0,top=0){
  tone.setHex(color);
  for(const p of [a,b,c]){
   pos.push(p.x,p.y+lift,p.z);
   colors.push(tone.r,tone.g,tone.b);
   // Height above the local foundation and distance below the eave.
   profile.push(top?p.y-g.height(p.x,p.z):10,top?top-p.y:10);
  }
 }
 function quad(a,b,c,d,color){tri(a,b,c,color);tri(c,d,a,color)}
 function commit(name,solid){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('profile',new T.Float32BufferAttribute(profile,2));
  geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
   s.uniforms.grit=U.grit;s.uniforms.wet=U.wet;
   s.vertexShader='attribute vec2 profile; varying vec2 wallCoord; varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nlocalP=position;wallCoord=profile;');
   s.fragmentShader='varying vec2 wallCoord; varying vec3 localP; uniform sampler2D grit; uniform float wet;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 n=abs(cross(dFdx(localP),dFdy(localP)));
     vec2 p=n.y>max(n.x,n.z)?localP.xz:n.x>n.z?localP.zy:localP.xy;
     vec3 fleck=texture2D(grit,p*.185).rgb;
     vec3 wear=texture2D(grit,p*.046).rgb;
     float stain=texture2D(grit,p*vec2(.085,.017)).g;
     float footing=smoothstep(-.05,.54,wallCoord.x+.24*(stain-.5)+.11*(fleck.r-.5));
     float rim=smoothstep(.0,.29,wallCoord.y);
     float wall=1.-step(9.9,wallCoord.y);
     float value=(.29+.62*fleck.r+.48*wear.g+.28*stain)*(1.-.36*wet);
     diffuseColor.rgb*=value*mix(1.,(.38+.62*footing)*(.35+.65*rim)*(.36+.32*stain),wall);
   `);
  };
  const obj=new T.Mesh(geo,mat);obj.name=name;obj.castShadow=solid;obj.receiveShadow=true;
  scene.add(obj);pos.length=colors.length=profile.length=0;
 }
 const pave=projector(g.terrain,tri);
 aprons.forEach((p,i)=>pave(p,[0x94816e,0x595555,0x655e59,0x605b5a,0x746c60,0x6a625b,0x665f59,0x786e62][i],.014));
 pave(westDrive,0x615953,.01);
 // Only the visible strokes of the parking rows. The row in shade has short stubs.
 function stripe(a,b,color=0xd3d0c2){pave(strip([a,b],.063),color,.024)}
 function bays(a,b,c,d,n){
  stripe(a,b);
  for(let i=0;i<=n;i++)stripe(mix(a,b,i/n),mix(c,d,i/n));
 }
 bays([-985.7,2080.1],[-977.5,2095.2],[-990.9,2083.1],[-982.6,2098.1],7);
 bays([-987.2,2073],[-984,2077],[-991,2075.9],[-988.5,2080.4],2);
 bays([-1001.8,2040.7],[-988.9,2056.4],[-997.7,2037.4],[-984.8,2053.1],8);
 bays([-1095.6,2175.4],[-1075.6,2174.3],[-1095.8,2169.3],[-1075.8,2168.2],8);
 bays([-1089.2,2181.2],[-1071.7,2180.2],[-1089.1,2183.1],[-1071.6,2182.1],7);
 // Yellow cross-hatching at the small paved spur behind the spawn.
 const box=[[-1046.1,2126.8],[-1040.7,2123],[-1036.8,2129.2],[-1042.7,2132.1]];
 for(let i=0;i<4;i++){
  const p=box[i],q=box[(i+1)%4],r=box[(i+2)%4];
  stripe(p,q,0xc79c5b);stripe(mix(p,q,.5),mix(q,r,.5),0xc79c5b);
  if(i<2)stripe(p,r,0xc79c5b);
 }
 commit('PHOTO2 · hardstanding',false);

 function shell(poly,top,base,wall,roof,thickness=.19){
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length];
   const A=point(a,top[i]),B=point(b,top[(i+1)%poly.length]);
   const c=A.clone(),d=B.clone();c.y-=thickness;d.y-=thickness;
   quad(A,B,d,c,roof);
   if(wall){
    const f=point(b,base),e=point(a,base);
    const edge=(c.y+d.y)*.5;
    tri(c,d,f,wall,0,edge);
    tri(f,e,c,wall,0,edge);
    barriers.push([...a,...b]);
   }
  }
  for(const [i,j,k] of faces(poly)){
   const p=[i,j,k].map(t=>point(poly[t],top[t]));
   tri(...p,roof);
   if(!wall)tri(...p,roof,-thickness);
  }
 }
 function building(poly,h,wall,roof){
  const y=poly.map(height),eave=Math.min(...y)+h;
  shell(poly,poly.map(()=>eave),Math.min(...y)-1,wall,roof);
 }
 building(innFront,3.7,0xab9680,0x975b45);
 building(innRear,6.6,0xb8a58c,0x855345);
 building(small,3.2,0xa39d8e,0x706460);
 building(large,4.1,0x999481,0x645f58);
 building(west,5.8,0x8a8375,0x454644);
 // Only the canopy is resolved. Two plain supports are a modelling approximation.
 const canopy=Math.min(...shelter.map(height))+3.3;
 shell(shelter,shelter.map(()=>canopy),0,null,0x666e69);
 for(const t of [.14,.86]){
  const [x,z]=mix(mix(shelter[0],shelter[3],.5),mix(shelter[1],shelter[2],.5),t);
  shell(strip([[x-.1,z],[x+.1,z]],.1),Array(4).fill(canopy-.1),g.height(x,z)-.4,0x686863,0x686863);
 }
 for(const path of walls){
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],outline=strip([a,b],.17);
   const ya=height(a)+1.7,yb=height(b)+1.7;
   shell(outline,[ya,yb,yb,ya],Math.min(ya,yb)-2.4,0x65655f,0x77786f,.09);
  }
 }
 commit('PHOTO2 · roofs and walls',true);
 extras({building,shell,commit,tri,projector});
}
