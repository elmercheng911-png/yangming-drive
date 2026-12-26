import * as T from '../vendor/three.module.min.js';
import {branchDistance} from './branch-space.js';

// The deck is 22 mm above the survey line. Outside the line the original
// DTM starts 120 mm lower and rises toward the hillside. Join the two
// without moving a tyre sample or replacing a bridge or a junction apron.
function shoulders(U){
 const m=new T.MeshStandardMaterial({roughness:.91,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{cutRain:U.wet,cutSnow:U.snow,cutRock:U.rockMap,cutGrain:U.grit});
  s.vertexShader='varying vec3 cutCoord;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ncutCoord=vec3(position.xz,uv.x);');
  s.fragmentShader='varying vec3 cutCoord;uniform float cutRain,cutSnow;uniform sampler2D cutRock,cutGrain;\n'+
   s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    {
     vec2 q=cutCoord.xy;
     float scatter=texture2D(cutGrain,q*.49).r;
     vec3 grain=texture2D(cutGrain,q*.081).rgb;
     vec3 rock=texture2D(cutRock,q*.39).rgb;
     float d=cutCoord.z+.18*(grain.r-.5)+.064*(scatter-.5);
     vec3 tar=vec3(.064,.062,.055)*(.59+.82*scatter);
     vec3 bed=vec3(.112,.099,.073)*(.36+.91*grain.g+.31*scatter)+.26*rock;
     vec3 dirt=vec3(.041,.053,.023)*(.36+.92*grain.b+.77*scatter)+.18*rock;
     vec3 mix0=mix(tar,bed,smoothstep(.034,.23,d));
     mix0=mix(mix0,dirt,smoothstep(.32,.82,d+grain.g*.16));
     float fall=clamp(cutSnow*(.72+grain.r*.46),0.,1.);
     diffuseColor.rgb=mix(mix0*(1.-.32*cutRain),vec3(.63,.683,.72)*(.8+.3*scatter),fall);
    }`).replace('#include <roughnessmap_fragment>',
       '#include <roughnessmap_fragment>\nroughnessFactor=mix(.94,.51,cutRain*(1.-cutSnow));');
 };
 return m;
}

export function tieSlopes(scene,g,world,U){
 if(!g.terrain||!world?.road?.geometry)return;
 const road=world.road.geometry.attributes.position.array,mat=shoulders(U);
 const S=g.stations,first=S.findIndex(n=>n>=19269.2),last=S.findIndex(n=>n>=30150);
 if(first<1||last<=first)return;
 // Index positions directly out of the final float32 deck to share an
 // exact border even on a steep reverse bend. The outer edge is always
 // tucked into the existing 1.4 m bench. Sector boundaries share a row.
 const sealed=new Uint8Array(last+1);
 for(const [a,b] of g.bridges)sealed.fill(1,Math.min(last+1,a+1),Math.min(last+1,b+1));
 for(let start=first;start<last;start+=128){
  const pos=[],uv=[],tri=[],end=Math.min(last,start+128);
  for(const k of [-1,1]){
   let prev=-1;
   for(let i=start;i<=end;i++){
    const c=i*9+3,o=c+k*3,x=road[o],z=road[o+2],y=road[o+1];
    const gap=branchDistance(x,z,true,true);
    const blend=gap<.36?0:Math.max(.18,Math.min(1,(gap-.34)/1.68));
    const dx=x-road[c],dz=z-road[c+2],len=Math.hypot(dx,dz);
    const t=pos.length/3;
    // Mirror the camber into the drainage channel, then expose a short
    // gravel shoulder where the rail posts are set into the outer bank.
    const width=blend*(.925+.115*Math.sin(S[i]*.36)+.088*Math.cos(S[i]*.153));
    for(const [f,h] of [[0,0],[.24,.016],[.62,.047],[1,.241]]){
     const d=width*f;
     pos.push(x+d*dx/len,y-h-(1-blend)*(.065*f),z+d*dz/len);
     uv.push(d,0);
    }
    // At side roads the four vertices collapse into the vertical end
    // face of the asphalt. This closes the lip but leaves the ramp clear.
    if(prev>=0&&!sealed[i]){
     for(let j=0;j<3;j++){
      const a=prev+j,b=t+j;
      if(k>0)tri.push(a,a+1,b,b,a+1,b+1);
      else tri.push(a,b,a+1,b,b+1,a+1);
     }
    }
    prev=t;
   }
  }
  if(!tri.length)continue;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);geo.computeVertexNormals();geo.computeBoundingSphere();
  const strip=new T.Mesh(geo,mat);
  strip.name='陽金公路 · 路基與坡腳';strip.receiveShadow=true;
  scene.add(strip);
 }
}

// Centre the panel outside the travelled width, including its aluminium
// backing, and socket both posts below local grade. Where a tall security
// fence runs along the uphill shoulder use a short cantilever instead.
export function bankSign(ctx,offset,label,en,type,w,h,base){
 const {phase,off,hw,dir,sign,post,beam,g,metal}=ctx;
 if(phase<19269.2)return sign(off(hw+offset),dir,label,en,type,w,h,base);
 const at=(x,y)=>off(hw+x,y).addScaledVector(dir,.126);
 const steel=0x808582;
 if(phase>=26420&&phase<26740){
  const arm=.29-w*.5;
  post(at(.37,-.41),6.23,.16,steel,metal);
  beam(at(.37,5.52),at(arm-w*.46,5.52),.113,.113,steel,metal);
  beam(at(.37,4.61),at(arm,5.52),.072,.072,steel,metal);
  sign(off(hw+arm),dir,label,en,type,w,h,5.52-h*.5,true);
  return;
 }
 const margin=w*.5+(type==='shield'?.16:.285);
 sign(off(hw+margin),dir,label,en,type,w,h,base,true);
 for(const f of w>2?[-.31,.31]:[0]){
  const x=margin+w*f,foot=at(x,0);
  const bottom=Math.min(-.33,g.height(foot.x,foot.z)-foot.y-.28);
  post(at(x,bottom),base+h*.88-bottom,.088,steel,metal);
 }
}
