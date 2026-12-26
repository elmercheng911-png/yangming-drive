import * as T from '../vendor/three.module.min.js';
import {loopVerge} from './loopVerges.js';
import {viaduct} from './elevated.js';
import {mobile} from '../mobile.js';
const {max,min,floor,cos,sin,abs}=Math;
// Permanent seeds belong to chainage, so mirrored and main views agree.
export function coastalEdges(group,g,U,kit){
 const {at,s,w,r,bore,span,holes,town}=kit;
 const blocks=new Map(),step=54,loop=loopVerge(g,kit,U);
 for(let i=0;i<r.length-1;i+=step){
  const p=r[i+Math.min(27,r.length-1-i)];
  blocks.set(i,{x:p[0],z:p[2]});
 }
 const parent=new T.Group();group.add(parent);
 // These guardrails and retaining walls stream after the initial BVH is built.
 if(!mobile){g.coastRayGroup=parent;parent.userData.coastRayGroup=true}
 const block=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(1,0),leaf=new T.IcosahedronGeometry(1,0);
 const tone=new T.Color(),dummy=new T.Object3D(),d=new T.Vector3(),up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),basis=new T.Matrix4();
 const concrete=new T.MeshStandardMaterial({roughness:.88,metalness:.035});
 const steel=new T.MeshStandardMaterial({roughness:.41,metalness:.58});
 const basalt=new T.MeshStandardMaterial({roughness:.87,flatShading:true});
 const hedge=new T.MeshStandardMaterial({roughness:.86,flatShading:true});
 function detail(mat,type){
  mat.customProgramCacheKey=()=>type;
  mat.onBeforeCompile=p=>{
   Object.assign(p.uniforms,U);
   p.vertexShader='varying vec3 locationRoad;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocationRoad=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
   p.fragmentShader='varying vec3 locationRoad;uniform sampler2D grit,billow,rockMap;uniform float wet,snow;\n'+p.fragmentShader.replace('#include <map_fragment>',`
    vec3 p=locationRoad;
    vec2 uv=p.xz+vec2(.32,-.98)*p.y;
    float grain=texture2D(grit,uv*.28).r;
    float macro=texture2D(billow,uv*.068).g;
    diffuseColor.rgb*=.62+.36*grain+.52*macro;
    ${type==='wall'?`
     vec2 grout=abs(fract(vec2((p.x+p.z*.86)*.43,p.y*.88))-.5);
     diffuseColor.rgb*=1.-.21*smoothstep(.483,.50,max(grout.x,grout.y))*(1.-smoothstep(16.,48.,length(p-cameraPosition)));
     vec3 runoff=texture2D(billow,vec2(dot(p.xz,vec2(.18,-.137)),p.y*.024)+.026*grain).rgb;
     vec3 pores=texture2D(grit,uv*.87).rgb;
     float streak=smoothstep(.39,.71,runoff.r+.12*pores.g+.23*(macro-.5));
     diffuseColor.rgb*=.91+.26*(pores.b-.5)-.29*streak-.21*wet;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.063,.081,.035),.26*streak*smoothstep(.47,.61,macro));`:
    type==='rock'?`
     diffuseColor.rgb*=.46+texture2D(rockMap,uv*.086).rgb*2.1;
     diffuseColor.rgb*=.52+.48*smoothstep(.3,1.43,p.y);
     diffuseColor.rgb*=1.-.25*wet;`:
     'diffuseColor.rgb*=.73+.69*texture2D(billow,uv*.38).g;'}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.76,.8),snow*.58);
   `);
  };
 }
 detail(concrete,'wall');detail(basalt,'rock');detail(hedge,'leaf');
 const sets=[[block,concrete],[block,steel],[stone,basalt],[leaf,hedge],[block,hedge]];
 const poles=new Map();
 if(g.northMouths&&!mobile){
  for(const [start,end] of [[7260,9790],[10870,15230],[16440,20060],[24700,28640],[31050,31730],[38100,43490],[48130,49830],[54800,60900],[64200,66000]]){
   let last=null;
   for(let station=start;station<end;station+=33){
    const i=kit.index(station);
    if(bore[i]||span[i]||kit.apron[i]&2||holes[i]&2)continue;
    const d=w[i]*.5+(station>31000&&station<31800?1.38:1.56);
    poles.set(i,{station,d,last:last&&station-last.station<80?last:null});
    if(station>41290){
     kit.curbClearance??=holes.slice();
     for(let j=kit.index(station-1.2);j<=kit.index(station+1.2);j++)kit.curbClearance[j]|=2;
    }
    last={station,d};
   }
  }
 }
 function build(first,entry){
  const edge=loop(first,step);
  const bins=sets.map(()=>[]);let seed=first+7311;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function add(kind,color){
   dummy.updateMatrix();bins[kind].push([dummy.matrix.clone(),color]);
  }
  function rod(p,q,x,y,color,kind=0){
   d.subVectors(q,p);const len=d.length();if(len<.005)return;
   dummy.position.addVectors(p,q).multiplyScalar(.5);
   d.normalize();a.crossVectors(d,up);
   if(a.lengthSq()<.0001)dummy.quaternion.setFromUnitVectors(up,d);
   else {a.normalize();b.crossVectors(a,d);dummy.quaternion.setFromRotationMatrix(basis.makeBasis(a,d,b))}
   dummy.scale.set(x,len+.035,y);add(kind,color);
  }
  function rock(p,x,y,z,color,kind=2){
   dummy.position.copy(p);dummy.scale.set(x,y,z);dummy.rotation.set(.32*random(),random()*6.28,random()*.41);
   add(kind,color);
  }
  for(let i=first;i<Math.min(first+step,r.length-1);i++){
   if(bore[i])continue;
   const m=s[i],t=s[i+1],mid=(m+t)*.5,I=g.mileage[i],h=w[i]*.5,H=w[i+1]*.5;
   const urban=I<11200||I>39700&&I<44400||I>55350&&I<73000||I>93700&&I<95900||I>132000;
   const shore=!g.tpe&&I>28900&&I<35200;
   if(poles.has(i)){
    const {station:a,d,last}=poles.get(i);
    rod(at(a,d,-.82),at(a,d,9.31),.19,.19,0x7c776a);
    for(let j=0;j<8;j++)rod(at(a,d,.2+j*.21),at(a,d,.41+j*.21),.209,.209,j%2?0x2e3030:0xe7aa24,1);
    rod(at(a,d-.78,8.79),at(a,d+.78,8.79),.125,.105,0x67635a,1);
    for(const [v,y] of [[-.64,9],[.04,9],[.61,9],[-.16,6.5],[.16,6.92]]){
     rod(at(a,d+v,y-.22),at(a,d+v,y),.104,.104,0x55504a,1);
     if(!last)continue;
     const p=at(last.station,last.d+v,y),q=at(a,d+v,y);
     let prev=p;
     for(let l=1;l<=5;l++){
      const t=l/5,b=p.clone().lerp(q,t),size=y<7?.044:.022;
      b.y-=t*(1-t)*(y<7?3.6:1.76);
      rod(prev,b,size,size,0x353634,1);prev=b;
     }
    }
   }
   const diamond=shore&&I>33710&&I<34470||I>58600&&I<59250;
   const fence=I>30800&&I<31880||I>32000&&I<33200||m>79500&&m<80640||m>81346&&m<83630;
   if(!g.tpe&&viaduct[i])for(const [x,y,z,X,Y,Z,pier] of viaduct[i]){
    const len=Math.hypot(x-X,z-Z),u=(Z-z)/len,v=(x-X)/len;
    const deck=(off,h,w,d,c)=>rod(new T.Vector3(x+off*u,y+h,z+off*v),new T.Vector3(X+off*u,Y+h,Z+off*v),w,d,c);
    deck(0,0,8.15,1.08,0xaaa9a3);deck(0,-.85,5.42,.89,0x818077);
    for(const side of [-1,1])deck(side*3.91,.93,.32,1.14,0xc4c2b8);
    if(pier){
     rod(new T.Vector3(x,y-23,z),new T.Vector3(x,y-1,z),1.83,1.83,0xaba99e);
     rod(new T.Vector3(x-2.9*u,y-1.46,z-2.9*v),new T.Vector3(x+2.9*u,y-1.46,z+2.9*v),2.1,1.17,0x9d9b92);
    }
   }
   const beach=I>14500&&I<17350||I>21970&&I<24990||I>97300&&I<100400||I>129800&&I<133800;
   const divided=g.divider[i]>2.2&&holes[i]!==3&&!span[i];
   if(divided){
    const lowBed=m>97320&&m<99160||m>131022&&m<131930;
    const high=shore||I>30700&&I<34720||I>44200&&I<47040||I>48300&&I<52530||I>62900&&I<64000||m>106550&&m<108380;
    rod(at(m,0,high?.30:.068),at(t,0,high?.30:.068),1.19,high?.82:.41,0x928e82);
    if(high&&I>41300){
     rod(at(m,0,.72),at(t,0,.72),1.225,.068,0xaba895);
     if(i%2===0)for(const side of [-1,1]){
      const u=side*.607;
      rod(at(m,u,.56),at(min(t,m+.7),u,.56),.047,.124,0xf2a437,1);
     }
    }
    if(edge?.includes(i)&&holes[i+1]!==3)for(const sign of [-1,1])edge.median(i,sign,false,high);
    if(lowBed){
     rod(at(m,0,.157),at(t,0,.157),.97,.054,m>131000?0x798547:0x887f70);
     if(i%2===1)rod(at(m,-.523,.184),at(m,.523,.184),.081,.06,0xc6aa66,1);
    }else if(!high&&(I<28660||I>131000||I>54000&&I<57000||I>41300&&I<42500||I>43100&&I<44180)){
     const north=g.northMouths&&I<66000;
     rod(at(m,0,.485),at(t,0,.485),1.07,.55,north?0x324727:0x385129,north?4:3);
     const buds=north?9:3;
     for(let k=0;k<buds;k++)rock(at(m+(t-m)*(k+.5)/buds,random()*.21-.1,.66),north?.51:.68,north?.19+random()*.15:.44,north?.46:.85,[0x44612d,0x536b36,0x405535][k%3],3);
    }else if(!high){
     for(let k=0;k<4;k++){
      const x=m+(t-m)*k/4;
      rod(at(x,0,.256),at(x+(t-m)*.25,0,.256),1.2,.13,k%2?0x282b29:0xe8aa30);
     }
    }
   }
   if(span[i])rod(at(m,0,-.52),at(t,0,-.52),w[i]+.74,1.05,0x858379);
   for(const side of [-1,1]){
    const mask=side<0?1:2;
    const coastalRail=side<0&&I>29100&&I<38200;
    if((kit.apron[i]&mask)||(!coastalRail&&(holes[i]&mask)&&!span[i]))continue;
    const sample=at(mid,side*(h+12)),earth=g.earth(sample.x,sample.z)-sample.y;
    const facing=side<0&&I>13500&&(I<40000||I>45000&&I<54200||I>63900&&I<133400);
    const urbanSide=(urban||town[i])&&!span[i]&&abs(earth)<3.1;
    function beam(offset,y,x,z,color,kind=0){rod(at(m,side*(h+offset),y),at(t,side*(H+offset),y),x,z,color,kind)}
    function post(off,y0,y1,x,z,color,kind=0){rod(at(m,side*(h+off),y0),at(m,side*(h+off),y1),x,z,color,kind)}
    const cliff=side>0&&(fence||earth>4.75);
    const coastal=g.id==='coast'&&!span[i];
    const waterSide=coastal&&side===-1;
    if(waterSide&&m>83720&&m<84053){
     // Rust-red supports, stainless tubing and green handrail at Bitou.
     beam(.34,-.21,.81,.75,0x9b9386);
     post(.35,.15,.94,.129,.156,0x814e3f,1);
     rod(at(mid,-(h+H)*.5-.35,.15),at(mid,-(h+H)*.5-.35,.94),.13,.156,0x814e3f,1);
     for(const y of [.41,.67,.93])beam(.34,y,.085,.084,y>.9?0x438880:0xb5b4a9,1);
    }else if(waterSide&&m>111640&&m<112820){
     beam(1.09,-.255,2.27,.71,0x82817b);
     beam(.083,.155,.19,.2,0xaea899);
     post(.08,.246,.318,.108,.092,0xb0321d,1);
     for(let j=0;j<2;j++){
      const M=m+j*(t-m)/2,u=h+(H-h)*j/2+2.08;
      rod(at(M,-u,.08),at(M,-u,1.18),.15,.177,0x776854);
     }
     for(const y of [.42,.76,1.09])beam(2.06,y,.043,.041,0x4f453a,1);
    }else if(waterSide&&(m>77984&&m<78948||m>81138&&m<81329||m>81910&&m<82435)){
     const stripe=m>81138&&m<81329;
     beam(.32,-1.06,.66,3.54,0x716c60);
     beam(.32,.694,.68,.096,0x87847a);
     if(stripe)for(let j=0;j<7;j++){
      const a=m+(t-m)*(j+.16)/7,b=a+.285;
      const x=k=>h+(H-h)*(k-m)/(t-m);
      rod(at(a,-x(a)+.027,.03),at(b,-x(b)+.027,.67),.12,.037,0xe1a82c,1);
     }
     if(i%2===0)post(.077,.729,.82,.13,.087,0xae2824,1);
     if(m>82104){
      beam(.16,.67,.112,.194,0x99958e,1);
      post(.21,-.09,.69,.116,.12,0x85817e,1);
     }
    }else if(waterSide&&m>33160&&m<34780){
     beam(.39,-.27,.84,.94,0xb6aa91);
     post(.26,.19,1.17,.134,.13,0x7e827f,1);
     for(const y of [.48,.802,1.147])beam(.26,y,.081,.093,0xa4997e,1);
    }else if(coastal&&side===1&&m>30068&&m<30559){
     beam(.36,-.053,.73,1.01,0x8b8980);
     beam(.41,.519,.43,.31,0xb0b1a6);
     if(i%2===0)post(.28,.653,.788,.083,.089,0xe9a733,1);
    }else if(coastal&&side===1&&m>46667&&m<46956){
     beam(.11,.025,.37,.291,0x7e786c);
    }else if(span[i]&&(I>60900&&I<61350||I>50000&&I<50270)){
     const wanli=I<51000;
     beam(.24,-.1,.60,1.22,wanli?0xadada3:0x78959c);
     post(.13,.36,1.15,.099,.099,wanli?0x4b705e:0x588498,1);
     beam(.13,1.16,.13,.13,wanli?0x80a995:0x85b1be,1);
     beam(.13,.79,.081,.098,wanli?0x5f8b70:0x7293a0,1);
     if(!mobile)rod(at(mid,side*((h+H)*.5+.13),.35),at(mid,side*((h+H)*.5+.13),1.15),.083,.083,wanli?0x4b705e:0x588498,1);
    }else if(side>0&&I>50650&&I<52300&&!urbanSide&&!span[i]){
     beam(.22,-.04,.52,.23,0x888783);
     const count=mobile?2:5;
     for(let j=0;j<count;j++){
      const f=(j+.4+.19*random())/count,u=m+f*(t-m),off=h+(H-h)*f;
      const p=at(u,off+1.12+random()*.56);
      const dy=g.earth(p.x,p.z)-p.y;
      if(dy<-.55)continue;
      p.y+=min(dy,.86)-.13;
      const size=.56+.38*random();
      if(j%2===0)rock(p,size,1.12*size,1.07*size,0x726d59);
      p.y+=.26+.42*random();
      rock(p,size,.52+random()*.75,size,[0x355425,0x39542b,0x496636,0x425b30][(i+j)%4],3);
     }
    }else if(diamond&&side>0&&!span[i]){
     beam(.93,1.4,1.44,4.72,0x605f56);
     if(!mobile)for(let j=0;j<5;j++){
      const x=m+(t-m)*j/5,X=m+(t-m)*(j+1)/5;
      for(let k=0;k<5;k++){
       const yy=.74*k-.15,Y=yy+.74,up=(k+j)%2===0;
       rod(at(x,h+.192,up?yy:Y),at(X,H+.192,up?Y:yy),.103,.105,0x837f72);
      }
     }
     beam(.93,3.78,1.62,.2,0xa39d90);
    }else if(urbanSide){
     if(edge?.includes(i)){
      beam(1.01,edge.sidewalks[i]===0?-.362:-.222,1.86,.68,0x99958b);
      edge.kerb(i,side,false)
     }else{
      beam(.88,-.169,2.14,.612,0x99958b);
      beam(.026,.058,.22,.212,0xa8a59d);
     }
     if(!mobile&&i%9<6){
      if(!edge?.includes(i))beam(-.156,.053,.126,.012,0xa04135);
      else if(edge.sidewalks[i]!==0)beam(-.022,.168,.115,.015,0x9d4534);
     }
    }else if(cliff){
     const y=fence?(m>80000?1.93:3.14):min(5.4,max(1.28,earth*.54));
     beam(.68,y*.5-.48,1.03,y+1.13,0x777971);
     beam(.68,y+.065,1.145,.18,0x99988b);
     if(fence){
      post(.5,y,y+2.38,.086,.094,0x4f4942,1);
      rod(at(m,side*(h+.48),y+1.8),at(m,side*(h+1.66),y-.24),.057,.065,0x554e40,1);
      for(let k=0;k<=(mobile?2:5);k++)beam(.5,y+.15+2*k/(mobile?2:5),.022,.026,0x5a5b53,1);
     }
     if(!mobile&&i%3===0)post(.08,.36,.59,.081,.072,0xdac9a1);
    }else if(span[i]||earth< -1.46||facing||!urban&&I<32000){
     if(earth< -2.8||span[i]){
      beam(.24,-.1,.62,1.35,0x989587);
      if(!span[i])beam(.42,-2.44,.98,4.9,0x83827d);
     }
     if(edge?.includes(i)){
      edge.folded(i,side);
      if(span[i])edge.bridge(i,side,false)
     }else{
      beam(.16,.67,.087,.201,0xa9aaa5,1);
      beam(.16,.822,.091,.077,0xb7b9b5,1);
     }
     post(.24,-.29,.78,.112,.131,0x777d7b,1);
     if(i%2===0)post(.058,.79,.95,.103,.105,side===-1?0xeeb254:0xe1dacb,1);
    }else beam(.14,-.065,.47,.18,0x848582);
    if(!facing||span[i]||beach||urbanSide||m>81000&&m<83720||m>109520&&m<113510)continue;
    // Intertidal boulders and concrete wave protection use the coastal slope.
    const n=mobile?2:6;
    for(let k=0;k<n;k++){
     const p=at(m+random()*(t-m),-(h+4+random()*69));
     const y=g.earth(p.x,p.z);
     if(y>2.3||y< -2.8)continue;
     // Consume the same size and angle draws to keep neighbouring rocks fixed.
     if(g.inHarbor?.(p.x,p.z)){for(let skip=0;skip<5;skip++)random();continue}
     const height=.62+random()*1.49;
     p.y=y<-.8?-.83:y-.41;
     rock(p,height*1.44,height*(.51+.74*random()),height*1.13,[0x706454,0x635849,0x514f46,0x484746][i%4]);
     if(y<.3&&y>-.85&&i%4===1&&!mobile){
      for(let f=0;f<3;f++)rod(p,new T.Vector3(p.x+1.5*cos(f*2.09),p.y+(f===1?1.94:.61),p.z+1.5*sin(f*2.09)),.8,.84,0x88877d);
     }
    }
   }
  }
  const node=new T.Group();parent.add(node);entry.group=node;
  edge?.finish(node);
  bins.forEach((items,i)=>{
   if(!items.length)return;
   const mesh=new T.InstancedMesh(...sets[i],items.length);
   items.forEach(([mx,color],j)=>{mesh.setMatrixAt(j,mx);mesh.setColorAt(j,tone.set(color))});
   mesh.receiveShadow=true;mesh.castShadow=!mobile;
   mesh.computeBoundingSphere();node.add(mesh);
  });
 }
 let x0=1e6,z0=1e6;
 return cam=>{
  const {x,z}=cam.position;
  if((x-x0)**2+(z-z0)**2<14**2)return;
  x0=x;z0=z;
  for(const [i,c] of blocks){
   const d=(c.x-x)**2+(c.z-z)**2;
   if(d<(mobile?409:850)**2){
    if(!c.group)build(i,c);
    c.group.visible=true;
   }else if(c.group){
    c.group.visible=false;
    if(d>(mobile?650:1420)**2){
     for(const m of c.group.children)m.dispose();
     parent.remove(c.group);c.group=null;
    }
   }
  }
 };
}
