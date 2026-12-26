import {mantle} from './mantle.js';
import {woods} from './woods.js';
import {rockface} from './rockface.js';
import {wayfinding} from './signs.js';
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
// Metre-anchored, streamed road furniture. One draw per surface per sector.
export function roadside(group,g,U,kit){
 const {at,s,w,r,bore,span,holes,town}=kit;
 const stride=48,cells=[],root=new T.Group();
 const signs=wayfinding(group,g,kit),soil=mantle(group,g,U,kit);
 const cover=woods(group,g,U,kit),cliffs=rockface(group,g,U,kit),trail=g.makeTrail(kit);
 for(let i=0;i<r.length-1;i+=stride)cells.push({i,p:r[Math.min(i+stride/2,r.length-1)]});
 root.name='丹大・板岩與林道設施';group.add(root);
 if(!mobile){g.coastRayGroup=root;root.userData.coastRayGroup=true}
 const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1,mobile?1:3),bush=new T.IcosahedronGeometry(1,0),geo=[cube,cube,rock,bush];
 for(const shape of [rock,bush]){
  const pos=shape.attributes.position;
  for(let j=0;j<pos.count;j++){
   const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
   const f=shape===rock?.81+.12*Math.sin(x*8-y*18+z*11)+.125*Math.cos(y*9-z*4)+.119*Math.sin(21*y+3*z-5*x):.97+.084*Math.sin(x*130+z*31-y*29);
   pos.setXYZ(j,x*f,y*f,z*f);
  }
  shape.computeVertexNormals();
 }
 const mats=[new T.MeshStandardMaterial({roughness:.87}),new T.MeshStandardMaterial({roughness:.39,metalness:.57}),new T.MeshStandardMaterial({roughness:.89,flatShading:true}),new T.MeshStandardMaterial({roughness:.85})];
 for(const k of [0,2,3]){
  const mat=mats[k];mat.customProgramCacheKey=()=>'danda-'+k;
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
     float gritD=texture2D(grit,coord*.081).g;
     float foldD=stP.y*.81+dot(stP.xz,vec2(.18,-.19))+.17*grain+.57*stain+.32*gritD;
     float jointD=smoothstep(.02,.13,abs(fract(foldD)-.51));
     diffuseColor.rgb*=.19+.34*fracture+.88*texture2D(rockMap,coord*.069).rgb;
     diffuseColor.rgb*=(.24+.41*gritD+.42*grain+.32*stain)*(.52+.48*jointD);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.05,.012),.32*smoothstep(.43,.82,.5*gritD+.5*stain));`:k===3?`diffuseColor.rgb*=.23+grain*.64+stain*.71;`:`diffuseColor.rgb*=.89+.14*smoothstep(.01,.05,abs(fract((stP.x+stP.z)*.2)-.5));`}
   `);
  };
 }
 const dummy=new T.Object3D(),tone=new T.Color(),V=T.Vector3;
 function build(cell){
  const node=cell.node=new T.Group();root.add(node);
  const pool=[[],[],[],[],[],[]];let simulated=false;
  function emit(t,c){dummy.updateMatrix();pool[simulated&&t<2?t+4:t].push([dummy.matrix.clone(),c])}
  function beam(a,b,W,H,c,t=0){
   dummy.position.addVectors(a,b).multiplyScalar(.5);dummy.lookAt(b);
   dummy.scale.set(W,H,a.distanceTo(b)+.026);emit(t,c);
  }
  function tuft(p,r,h,z,c,k,i){
   dummy.rotation.set(.21*Math.sin(i),i*3.37,.18*Math.cos(i));dummy.scale.set(r,h,z);dummy.position.copy(p);emit(k,c);
  }
  const rockColor=[0x827766,0x918974,0x726e64,0x60594f,0x665f55,0x9c927f,0x796b5c];
  for(let i=cell.i;i<Math.min(cell.i+stride,r.length-1);i++){
   if(bore[i])continue;
   const m=s[i],t=s[i+1],q=(m+t)*.5,h=w[i]*.5,H=w[i+1]*.5,b=span[i];
   simulated=!!b;
   const avg=(h+H)*.5,dirt=m>=g.gravel-1;
   let seed=(i+145)*59373;
   const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   if(b){
    // An open steel trestle spans the gap at the former Sunhai crossing.
    beam(at(m,0,-.217),at(t,0,-.217),2*avg+.82,.50,0x979082);
    if((i-b.start)%5===1){
     for(const side of [-1,1]){
      const u=side*avg*.81,p=at(q,u,-.67),v=at(q,u,-1);
      v.y=Math.min(p.y-.5,g.earth(v.x,v.z)-2);beam(p,v,.77,.77,0x674c3e,1);
      if(i+5<b.end){
       const k=(s[i+5]+s[i+6])*.5;
       beam(p,at(k,u,-3.75),.19,.2,0x784232,1);
       beam(at(q,u,-3.75),at(k,u,-.67),.19,.2,0x784232,1);
      }
     }
     beam(at(q,-avg,-.735),at(q,avg,-.735),.48,.58,0x5d4636,1);
    }
   }
   for(const side of [-1,1]){
    const a=(d,y)=>at(m,side*(h+d),y),z=(d,y)=>at(t,side*(H+d),y);
    const strip=(d,y,width,thick,c,k=0)=>beam(a(d,y),z(d,y),width,thick,c,k);
    if(b){
     strip(.02,-.54,.29,.66,0x6e3c2d,1);
     strip(.08,.12,.47,.31,0x908c7a);
     strip(.17,1.18,.135,.13,0xb3582c,1);
     strip(.17,.74,.072,.081,0x8c4529,1);
     beam(a(.17,.22),a(.17,1.21),.126,.126,0x9e522c,1);
     beam(a(.17,.31),z(.17,1.19),.081,.084,0x844c2e,1);
     continue;
    }
    if(holes[i]&(side<0?1:2))continue;
    const probe=at(q,side*(avg+4.3)),rise=g.earth(probe.x,probe.z)-probe.y;
    if(!dirt){
     if(m>1050&&rise>1.42){
      const height=Math.min(3.18,rise*.68);
      strip(.67,height*.5-.44,1.10,height+1.08,0x817f76);
      strip(.61,height+.11,1.09,.14,0xa0988c);
      strip(.18,-.02,.49,.16,0x696862);
      if(i%2===0)strip(.09,.36,.066,.068,0x413e37);
     }else if(m<208&&side>0||m>875&&rise<-.6){
      strip(.215,.684,.107,.22,0x9da7a2,1);strip(.21,.81,.135,.065,0xb7bcb4,1);
      beam(a(.26,-.46),a(.26,.795),.135,.125,0x7d847e,1);
      if(i%3===1)beam(a(.22,.847),a(.22,.99),.1,.096,0xe3c348);
     }else if(m<920){
      strip(.22,.045,.4,.21,0x888780);
     }
     // Concrete poles with striped footings and separate sagging conductors.
     if(side===1&&m<1670&&i%9===3){
      const d=h+.52;
      const pole=(v,y)=>at(m,d+v,y);
      beam(pole(0,-1),pole(0,8.8),.225,.225,0x89847c);
      for(let k=0;k<8;k++)beam(pole(0,k*.185),pole(0,(k+1)*.185),.24,.24,k%2?0xbb8a20:0x282725);
      beam(pole(-1.27,8.13),pole(1.27,8.13),.117,.122,0x544d46);
      const nxt=s[i+9],dh=w[i+9]*.5+.52;
      if(!(holes[i+9]&2))for(const u of [-1,0,1]){
       const p=pole(u,8.31),to=at(nxt,dh+u,8.31);
       beam(pole(u,8.14),p,.125,.124,0xe4e2cf);
       let v=p;
       for(let l=1;l<=5;l++){
        const f=l/5,next=p.clone().lerp(to,f);next.y-=2.54*f*(1-f);
        beam(v,next,.024,.024,0x2b2a25);v=next;
       }
      }
     }
     continue;
    }
    // Fill exposed margins to the sampled slope; the web of fractured blocks
    // sits outside the tyre corridor. Keep openings clear at trail forks.
    const up=rise>.75,open=m>g.pano-74&&m<g.pano+140;
    // Small debris on the inside of the verge only. Copy the apron taper
    // from surface.js to seat the fragments against the same sampled slope.
    for(let k=0;k<(mobile?2:up?7:4);k++){
     const u=m+rnd()*(t-m),half=kit.half(u);
     const offset=half-.035-.27*rnd()**2,x=side*offset;
     const cover=g.trailCover(u,x);
     if(cover>.15||u>s.at(-1)-6)continue;
     const size=(.026+.05*rnd()**2)*(1-.31*cover);
     const p=at(u,x,.045+g.trailField(u,x));
     const taper=Math.max(0,1-(half-offset)/(.71+.18*Math.sin(u*.64+x)));
     const apron=g.earth(p.x,p.z);
     p.y+=taper*taper*Math.max(-.136,Math.min(.068,apron+.018-p.y))-.007;
     if(p.y<r[i][1]-1.7||p.y>r[i][1]+2.5)continue;
     tuft(p,size,size*(.21+.24*rnd()),size*(.45+.51*rnd()),rockColor[Math.floor(rnd()*7)],3,rnd()*64);
    }
    if(!open&&rise<-1.15&&i%17===3&&!bore[i-1]&&!bore[i+1]){
     beam(a(.26,-.54),a(.26,.57),.12,.12,0xe1dac8);
     beam(a(.26,.57),a(.26,.805),.13,.13,0x383734);
     beam(a(.26,.81),a(.26,.88),.13,.13,0xe1a04a);
    }
   }
  }
  pool.forEach((items,k)=>{
   if(!items.length)return;
   const mesh=new T.InstancedMesh(geo[k%4],mats[k%4],items.length);
   if(k>=4){mesh.userData.simulatedSpan=true;mesh.visible=!g.surveyRuins}
   items.forEach(([a,c],i)=>{mesh.setMatrixAt(i,a);mesh.setColorAt(i,tone.set(c))});
   mesh.userData.grit=k===3;mesh.castShadow=!mobile&&k!==3;mesh.receiveShadow=true;mesh.computeBoundingSphere();node.add(mesh);
  });
 }
 g.setSurveyRuins=active=>{
  if(active===!!g.surveyRuins)return;
  g.surveyRuins=active;g.showSimDeck?.(!active);
  for(const cell of cells)if(cell.node)for(const part of cell.node.children)if(part.userData.simulatedSpan)part.visible=!active;
 };
 let x0=Infinity,z0=Infinity;
 return (cam,e)=>{
  trail(cam);cover(cam,e);cliffs(cam,e);soil(cam);
  const {x,z}=cam.position;if((x-x0)**2+(z-z0)**2<144)return;x0=x;z0=z;
  signs(cam.position);
  for(const cell of cells){
   const d=(x-cell.p[0])**2+(z-cell.p[2])**2;
   if(d<(mobile?265:575)**2){if(!cell.node)build(cell);cell.node.visible=true;for(const m of cell.node.children)if(m.userData.grit)m.visible=d<175**2}
   else if(cell.node){
    cell.node.visible=false;
    if(d>(mobile?510:807)**2){for(const mesh of cell.node.children)mesh.dispose();root.remove(cell.node);cell.node=null}
   }
  }
 };
}
