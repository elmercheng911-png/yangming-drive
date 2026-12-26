import * as T from '../vendor/three.module.min.js';
import {loopVerge} from '../coast/loopVerges.js';
import {mobile} from '../mobile.js';
import {outcrops} from './outcrop.js';
import {walks} from './oldwalk.js';
// Metre-anchored, streamed road furniture. One draw per surface per sector.
export function roadside(group,g,U,kit){
 const {at,s,w,r,bore,span,holes,town}=kit;
 const loop=loopVerge(g,kit,U);
 const stride=68,cells=[],gallery=new Array(r.length),root=new T.Group();
 for(const v of g.galleries)gallery.fill(v,v.start,v.end);
 for(let i=0;i<r.length-1;i+=stride)cells.push({i,p:r[Math.min(i+stride/2,r.length-1)]});
 root.name='花蓮・台九線與中橫';group.add(root);
 if(!mobile){g.coastRayGroup=root;root.userData.coastRayGroup=true}
 const faces=outcrops(root,g,U,kit,gallery),trail=walks(root,g,U);
 const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1,mobile?0:1),bush=new T.IcosahedronGeometry(1,1),geo=[cube,cube,rock,bush];
 for(const shape of [rock,bush]){
  const pos=shape.attributes.position;
  for(let j=0;j<pos.count;j++){
   const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
   const f=shape===rock?.94+.15*Math.sin(x*15-y*17+z*25)+.12*Math.cos(y*7-z*8):.97+.084*Math.sin(x*130+z*31-y*29);
   pos.setXYZ(j,x*f,y*f,z*f);
  }
  shape.computeVertexNormals();
 }
 const mats=[new T.MeshStandardMaterial({roughness:.87}),new T.MeshStandardMaterial({roughness:.39,metalness:.57}),new T.MeshStandardMaterial({roughness:.89,flatShading:true}),new T.MeshStandardMaterial({roughness:.85})];
 for(const k of [0,2,3]){
  const mat=mats[k];mat.customProgramCacheKey=()=>'gorge-'+k;
  mat.onBeforeCompile=p=>{
   Object.assign(p.uniforms,U);mat.userData.surface=k;
   p.vertexShader='varying vec3 stP;\n'+p.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    stP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   `);
   p.fragmentShader='varying vec3 stP;uniform sampler2D billow,grit,rockMap;uniform float wet;\n'+p.fragmentShader.replace('#include <map_fragment>',`
    vec2 coord=stP.xz+vec2(.27,-.72)*stP.y;
    float grain=texture2D(grit,coord*.44).r;
    float stain=texture2D(billow,coord*.074).g;
    diffuseColor.rgb*=(.48+.51*grain+.54*stain)*(1.-.3*wet);
    ${k===2?`float vein=dot(stP,vec3(.22,.41,-.11))+.84*stain+.12*grain;
     float fracture=smoothstep(.25,.49,abs(fract(vein)-.5));
     diffuseColor.rgb*=.34+.52*fracture+.87*texture2D(rockMap,coord*.15).rgb;`:k===3?`diffuseColor.rgb*=.23+grain*.64+stain*.71;`:`diffuseColor.rgb*=.89+.14*smoothstep(.01,.05,abs(fract((stP.x+stP.z)*.2)-.5));`}
   `);
  };
 }
 const dummy=new T.Object3D(),tone=new T.Color(),V=T.Vector3;
 function build(cell){
  const node=cell.node=new T.Group();root.add(node);
  const edge=loop(cell.i,stride);
  const pool=[[],[],[],[]];
  function emit(t,c){dummy.updateMatrix();pool[t].push([dummy.matrix.clone(),c])}
  function beam(a,b,W,H,c,t=0){
   dummy.position.addVectors(a,b).multiplyScalar(.5);dummy.lookAt(b);
   dummy.scale.set(W,H,a.distanceTo(b)+.026);emit(t,c);
  }
  function tuft(p,r,h,z,c,k,i){
   dummy.rotation.set(.21*Math.sin(i),i*3.37,.18*Math.cos(i));dummy.scale.set(r,h,z);dummy.position.copy(p);emit(k,c);
  }
  for(let i=cell.i;i<Math.min(cell.i+stride,r.length-1);i++){
   if(bore[i])continue;
   const m=s[i],t=s[i+1],q=(m+t)/2,h=w[i]*.5,H=w[i+1]*.5,br=span[i],gal=gallery[i];
   const avg=(h+H)*.5,urban=m<21820||m>38740;
   if(br){
    // Keep the structural slab completely beneath the wearing course.
    beam(at(m,0,-.548),at(t,0,-.548),avg*2+1.83,.958,0x969387);
    for(const d of [-1,1]){
     beam(at(m,d*(h+.65),-.28),at(t,d*(H+.65),-.28),.39,.46,0x99998d);
     beam(at(m,d*(h-.36),-1.02),at(t,d*(H-.36),-1.02),.53,.45,0x77766c)
    }
    if((i-br.start)%7===3&&br.name!=='慈母橋'){
     const p=at(q),y=g.earth(p.x,p.z);
     if(y<p.y-2.4)beam(at(q,0,-.91),at(q,0,Math.max(-122,y-p.y-2)),1.95,avg*1.12,0x867e72);
    }
   }
   // Protection galleries share the streamed vault geometry and road frames.
   const divider=g.divider[i]>2.2&&g.divider[i+1]>2.2&&holes[i]!==3&&holes[i+1]!==3;
   if(divider){
    const base=m<2850||br;
    if(edge?.includes(i)&&!base)for(const sign of [-1,1])edge.median(i,sign,true);
    beam(at(m,0,.109),at(t,0,.109),1.45,.296,base?0xd5a02d:0xbcb6a9);
    if(!base){
     beam(at(m,0,.25),at(t,0,.25),1.28,.113,0x648038);
     if(m<12400||m>18200){
      tuft(at(q,0,.62),.57,.51,.86,i%5===0?0x52692a:0x4a642e,3,i);
      if(!mobile)tuft(at(q+.45,.11,.84),.46,.34,.59,0x68863c,3,i+36);
     }
    }
   }
   for(const side of [-1,1]){
    const bit=side<0?1:2;
    if(!br&&(holes[i]&bit||holes[i+1]&bit))continue;
    const atL=(off,y)=>at(m,side*(h+off),y),atR=(off,y)=>at(t,side*(H+off),y);
    const line=(off,y,width,height,c,k=0)=>beam(atL(off,y),atR(off,y),width,height,c,k);
    if(br){
     if(edge?.includes(i))edge.bridge(i,side,true);
     const cimu=br.name==='慈母橋',rail=cimu?1.03:.49;
     line(rail*.55,.055,rail*1.29+.28,.38,cimu?0xd2d3c9:0x9e9e90);
     const paint=cimu?0xbfc5bd:br.name==='新生橋'?0x367994:0xb9c1bc;
     line(rail,1.23,.103,.092,paint,1);line(rail,.79,.085,.079,paint,1);
     beam(atL(rail,.17),atL(rail,1.27),.174,.17,paint);
     if(cimu){
      line(rail,.38,.11,.112,paint);
      for(let j=1;j<=14;j++){
       const u=j/15,d=side*(h+(H-h)*u+rail);
       beam(at(m+(t-m)*u,d,.41),at(m+(t-m)*u,d,1.11),.047,.048,paint,1);
      }
      tuft(atL(rail,1.32),.1,.137,.1,0xd2d0c1,2,i);
     }else{
      line(rail,.48,.077,.074,paint,1);
      for(let k=1;k<=2;k++){
       const u=k/3,d=side*(h+(H-h)*u+rail);
       beam(at(m+(t-m)*u,d,.208),at(m+(t-m)*u,d,1.23),.085,.092,paint,1)
      }
      line(rail-.049,.843,.017,.013,0xbfbeb6,1)
     }
     continue;
    }
    if(gal&&side===-gal.openSide)continue;
    if(urban){
     if((m<900||town[i]||m>=38500)&&m>54&&Math.abs(m-21877)>61){
      if(edge?.includes(i)){
       line(.748,edge.sidewalks[i]===0?-.208:-.04,1.24,.364,0x9b9b90);
       edge.kerb(i,side,true)
      }else{
       line(.68,.01,1.39,.304,0x9b9b90);line(.069,.096,.15,.19,0xd5d2c0);
      }
     }
     if(side===1&&m>3110&&m<20860&&!town[i]&&i%10===2){
      const d=h+2.88;
      beam(at(m,d,-1.1),at(m,d,9.6),.198,.198,0x989181);
      for(let j=0;j<7;j++)beam(at(m,d,j*.32),at(m,d,j*.32+.163),.209,.21,j%2?0x191912:0xf6b827);
      beam(at(m,d-1.41,8.94),at(m,d+1.41,8.94),.146,.21,0x50534f);
      if(!mobile&&i+10<r.length&&!town[i+10]&&!span[i+10]){
       const end=s[i+10],D=w[i+10]*.5+2.88;
       for(const k of [-1.19,0,1.19]){
        const mid=at((m+end)/2,.5*(d+D)+k,8.51);
        beam(at(m,d+k,9.14),mid,.032,.032,0x282829);
        beam(mid,at(end,D+k,9.14),.032,.032,0x282829);
       }
      }
     }
     continue;
    }
    const p=atL(8,0),rise=g.earth(p.x,p.z)-p.y;
    if(rise>1.3&&!gal){
     const exposed=m>29400&&m<35900||Math.sin(m*.025)>0;
     const low=rise<5.5,a=exposed?.24:low?.78:1.16;
     line(.46,(a-.94)*.5,.93,a+.94,low?0x77766d:0x787a71);
     line(.39,a,.97,.12,0x918f82);
     if(i%3===0)line(.49,.22,.086,.1,0x473d2f);
    }else if(rise<-.82||gal||!town[i]){
     line(.29,-.23,.68,.77,0x999a8f);
     // Rolled W-beam profile, darker web and two raised galvanised ribs.
     line(.27,.737,.082,.288,0x5f6764,1);
     for(const y of [.647,.82]){
      line(.22,y,.074,.063,0x7f8684,1);
      line(.213,y+.035,.077,.018,0x9ca39e,1)
     }
     line(.269,.893,.102,.022,0x8f938e,1);
     beam(atL(.308,.037),atL(.308,.905),.113,.115,0x5d6262,1);
     if(i%3===0){beam(atL(.22,.938),atL(.22,1.12),.062,.081,0xe1e1d8);beam(atL(.22,1.047),atL(.22,1.118),.088,.098,0xd43a23)}
    }
   }
  }
  edge?.finish(node);
  pool.forEach((items,k)=>{
   if(!items.length)return;
   const mesh=new T.InstancedMesh(geo[k],mats[k],items.length);
   items.forEach(([a,c],i)=>{mesh.setMatrixAt(i,a);mesh.setColorAt(i,tone.set(c))});
   mesh.castShadow=!mobile;mesh.receiveShadow=true;mesh.computeBoundingSphere();node.add(mesh);
  });
 }
 let x0=Infinity,z0=Infinity;
 return cam=>{
  const {x,z}=cam.position;if((x-x0)**2+(z-z0)**2<144)return;x0=x;z0=z;
  faces(cam);trail(cam);
  for(const cell of cells){
   const d=(x-cell.p[0])**2+(z-cell.p[2])**2;
   if(d<(mobile?490:1080)**2){if(!cell.node)build(cell);cell.node.visible=true}
   else if(cell.node){
    cell.node.visible=false;
    if(d>(mobile?860:1580)**2){for(const mesh of cell.node.children)mesh.dispose();root.remove(cell.node);cell.node=null}
   }
  }
 };
}
