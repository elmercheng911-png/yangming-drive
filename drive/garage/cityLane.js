// Original kerbside traffic for the museum test. Keep each world anchor,
// heading, dimensions in metres, and make the visual rig follow road grade.
import * as T from '../vendor/three.module.min.js';
import {riderLight} from '../ride/closeup.js';
const {PI,sin,cos,max,min,abs,hypot,sqrt}=Math;
const types=[
 // half length, half width, roof, wheels, radius, screen top, back glass, belt
 [2.168,.881,1.446,1.308,.308,.874,1.578,.925], // saloon
 [1.984,.854,1.501,1.251,.299,1.407,1.869,.913], // compact
 [2.149,.891,1.644,1.319,.337,1.502,2.015,1.033], // crossover
 [2.203,.871,1.523,1.327,.316,1.576,2.062,.956], // wagon
 [2.204,.889,1.772,1.370,.329,1.774,2.096,1.024], // small MPV
 [2.158,.888,1.424,1.329,.318,.77,1.885,.982], // liftback
];
let lanes=[];
export function cityRoad(g){
 if(!globalThis.palaceStudy)return;
 lanes=[];
 const base=g.stations[g.spawns[0].index];
 for(let i=0;i<g.stations.length-1&&g.stations[i]-base<=2001;i++){
  const [x,y,z]=g.route[i],p=g.route[i+1],dx=p[0]-x,dz=p[2]-z;
  const d=dx*dx+dz*dz;
  if(d>.001)lanes.push({x,y,z,dx,dz,dy:p[1]-y,d,hw:g.widths[i]/2,m:g.stations[i]-base});
 }
}
const recipes=new Map();
export function streetSpot(m,id,n){
 if(!globalThis.palaceStudy||!['sedan','estate','tTaxi','scooter','citybus','coach3','coach2'].includes(id))return;
 const a=m.elements,x=a[12],z=a[14];
 let f=125**2,road,t;
 for(const r of lanes){
  const dx=x-r.x,dz=z-r.z,u=min(1,max(0,(dx*r.dx+dz*r.dz)/r.d)),dist=(dx-r.dx*u)**2+(dz-r.dz*u)**2;
  if(dist<f){road=r;t=u;f=dist}
 }
 if(!road||road.m< -4)return;
 if(['citybus','coach3','coach2'].includes(id))return 'z-'+id;
 const longitudinal=(a[8]*road.dx+a[10]*road.dz)/sqrt(road.d);
 if(id==='scooter'){
  if(f<(road.hw+.27)**2&&abs(a[13]-road.y-road.dy*t)<.056){
   a[13]=road.y+road.dy*t+.019;
   m.multiply(new T.Matrix4().makeRotationX(-Math.atan(road.dy*longitudinal/sqrt(road.d))));
  }
  return 'z-scooter'+n%4;
 }
 if(f<(road.hw+.25)**2&&abs(a[13]-road.y-road.dy*t)<.08&&abs(longitudinal)>.75){
  a[13]=road.y+road.dy*t+.017;
  m.multiply(new T.Matrix4().makeRotationX(-Math.atan(road.dy*longitudinal/sqrt(road.d))));
 }
 const order=[0,2,5,1,3,0,4,1,2,0,5,3,1,4];
 const type=id==='tTaxi'?6:order[n%order.length];
 const tag='urban'+type;
 if(!globalThis.palaceStudy&&!recipes.has(tag)){recipes.set(tag,vehicle(type));recipes.set('low-'+tag,vehicle(type,true))}
 return tag;
}
const paint=-1,black=0x14161a,satin=0x32363b,metal=0xb1b7b9,glass=-2,
 ruby=0xa50b16,led=0xf04332,crystal=0xc6d1d1,amber=0xe28114,seat=0x302f2e;
function vehicle(type,far=false){
 const [L,W,H,A,R,V,B,Y]=types[type===6?0:type],low=type===0||type===5||type===6,
 suv=type===2||type===4,w=low?.201:.17;
 let buf;
 const parts=[0,1].map(()=>({pos:[],idx:[],tones:[],props:[]}));
 function point(c,v){
  buf=c===glass?parts[1]:parts[0];
  const i=buf.pos.length/3;
  buf.pos.push(...v);
  const tint=new T.Color(c===paint?0xffffff:c===glass?0x1d2b2b:c);
  buf.tones.push(tint.r,tint.g,tint.b);
  buf.props.push(...(c===paint?[.258,.26,1]:c===glass?[.098,.02,0]:c===metal?[.311,.72,0]:[ruby,led,crystal,amber].includes(c)?[.179,.139,0]:[.73,.03,0]));
  return i;
 }
 function grid(c,n,h,fn){
  let i;
  if(far){if(n!==Z.length-1)n=n>10?Math.ceil(n*.39):n>3?3:n;h=h>2?Math.ceil(h*.39):h;}
  for(let j=0;j<=h;j++)for(let k=0;k<=n;k++){
   i=point(c,fn(k/n,j/h,k,j));
   if(k&&j)buf.idx.push(i-n-2,i-n-1,i,i-n-2,i,i-1);
  }
 }
 function line(c,a,b,width){
  const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p),rad=width*.5;
  const axis=d.clone().normalize();
  const x=new T.Vector3(0,abs(axis.y)<.9?1:0,abs(axis.y)<.9?0:1).cross(axis).normalize(),y=axis.clone().cross(x);
  grid(c,6,1,(u,v)=>p.clone().addScaledVector(d,v).addScaledVector(x,rad*cos(u*2*PI)).addScaledVector(y,rad*sin(u*2*PI)).toArray());
 }
 function box(c,x,y,z,b,h,d,rx=0){
  const p=Array.from({length:8},(_,i)=>{
   let Y=(i&2?.5:-.5)*h,Z=(i&4?.5:-.5)*d;
   return [x+(i&1?.5:-.5)*b,y+Y*cos(rx)-Z*sin(rx),z+Z*cos(rx)+Y*sin(rx)];
  });
  for(const [a,b,d,e] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])grid(c,1,1,(u,v)=>p[v?u?d:e:u?b:a]);
 }
 function pod(c,x,y,z,b,h,d){
  grid(c,14,8,(u,v)=>[x+b*.5*cos(u*PI*2)*sin(v*PI),y+h*.5*cos(v*PI),z+d*.5*sin(u*PI*2)*sin(v*PI)]);
 }
 // Shell with swept elliptical plan, open wings, turned under sill and shoulder.
 const arch=R+.056,mouth=L-.225,Z=[-mouth,mouth,-A-arch-.005,-A+arch+.005,A-arch-.005,A+arch+.005];
 for(let j=0;j<=16;j+=far?2:1)for(const s of [-1,1])Z.push(A*s+arch*cos(PI*j/16));
 for(let j=1;j<26;j+=far?3:1)Z.push(mouth*(2*j/26-1));Z.sort((a,b)=>a-b);
 const cross=(z,h)=>W-.053*(z/L)**4-.057*(1-h)**3-.049*h**8+.016*Math.exp(-((abs(z)-A)**2)/.109);
 const nose=type===4?-1.475:-1.269,roofX=W-w;
 const cab=(e,v)=>e<0?nose+(-.432-nose)*v-.051*sin(PI*v):B+(V-B)*v+.035*sin(PI*v);
 const sill=z=>Y+.012*z-.043*max(0,-z-1.15);
 const pane=(s,z,v,off=0)=>[s*(W-.063-(w-.063)*v+.022*sin(v*PI)-.031*(z/2)**4+off),sill(z)*(1-v)+(H-.062-.027*(z*.72)**2)*v,z];
 for(const s of [-1,1]){
  grid(paint,Z.length-1,12,(u,v,k)=>{
   const z=Z[k],q=abs(abs(z)-A),base=q<=arch?R+sqrt(max(0,arch*arch-q*q)):.166;
   const y=base+(sill(z)-base)*v;
   return [s*cross(z,(y-.166)/(sill(z)-.166)),y,z];
  });
  grid(paint,Z.length-1,2,(u,v,k)=>{
    const z=Z[k],p=pane(s,z,0);
    return [s*cross(z,1)*(1-v)+v*p[0],p[1]+.006*sin(PI*v),z];
  });
  for(const e of [-1,1]){
   const a=A*e,r=R,hub=W-.108;
   for(const [c,r1,r2,off] of [[suv?satin:paint,arch-.017,arch+.021,.004],[black,arch-.02,arch-.01,-.019]]){
    grid(c,28,1,(u,v)=>{
     const t=PI*u,rr=r1+(r2-r1)*v,z=a+rr*cos(t),y=r+rr*sin(t);
     return [s*(cross(z,(y-.166)/(sill(z)-.166))+off+.007*v),y,z];
    });
   }
   grid(black,28,1,(u,v)=>[s*(W-.029-v*.221),r+arch*sin(PI*u),a+arch*cos(PI*u)]);
   const radial=(u,dx,scale)=>[s*(hub+dx),r+r*scale*sin(u*2*PI),a+r*scale*cos(u*2*PI)];
   function tyre(c,profile){
    grid(c,36,profile.length-1,(u,v,k,j)=>radial(u,...profile[j]));
   }
   tyre(black,[[-.098,.58],[-.106,.84],[-.081,.98],[-.065,1],[.065,1],[.086,.976],[.102,.898],[.106,.826],[.101,.675],[.099,.604]]);
   if(!far)for(const r of [.71,.844,.86])tyre(satin,[[.106,r],[.106,r+.009]]);
   tyre(metal,[[.103,.665],[.109,.648],[.106,.597],[.091,.572]]);
   tyre(satin,[[.079,.6],[.079,0]]);
   tyre(metal,[[.112,.14],[.116,.127],[.116,0]]);
   const spokes=[7,8,5,10,6,5,8][type];
   for(let j=0;j<spokes;j++)grid(metal,2,3,(u,v)=>radial((j+v*.102+(u-.5)*(.20+.34*(1-v)))/spokes,.116-v*.014+.002*sin(PI*u),.115+.502*v));
   if(!far)for(let j=0;j<5;j++)pod(satin,...radial(j/5,.117,.099),.005,.012,.012);
  }
  box(suv?satin:paint,s*(W-.045),.201,0,.071,.081,2*(A-arch));
  // Quarter glass, B/C pillars, seals and real interior.
  
  for(const [z1,z2,c] of [[0,.038,paint],[.038,.055,black],[.055,.46,glass],[.46,.501,black],[.501,.809,glass],[.809,.843,low?glass:black],[.843,.911,low?paint:glass],[.911,.928,black],[.928,1,paint]]){
   grid(c,c===glass?7:2,6,(u,v)=>{
    const z=cab(-1,v)+(cab(1,v)-cab(-1,v))*(z1+(z2-z1)*u);
    return pane(s,z,v);
   });
  }
  for(const [v,c] of [[0,metal],[1,black]]){
   const a=cab(-1,v),b=cab(1,v);
   for(let k=0;k<8;k++)line(c,pane(s,a+(b-a)*k/8,v),pane(s,a+(b-a)*(k+1)/8,v),.019);
  }
  for(const z of [nose+.19,.18,A-.168]){
   for(let j=0;j<6;j++){
    const p=u=>[s*(cross(z,u)+.005),.166+(sill(z)-.166)*u,z];
    if(abs(z-A)<arch&&j<5)continue;line(satin,p(j/6),p((j+1)/6),.011);
   }
  }
  for(const z of [-.106,.89]){
   pod(satin,s*(W+.002),sill(z)-.112,z,.032,.048,.162);
   pod(type%2?metal:paint,s*(W+.023),sill(z)-.114,z,.035,.03,.176);
  }
  box(black,s*(W-.042),Y+.04,-.876,.189,.039,.102);
  pod(paint,s*(W+.067),Y+.085,-.867,.213,.135,.171);
  pod(black,s*(W+.074),Y+.081,-.806,.19,.123,.07);
  pod(metal,s*(W+.074),Y+.081,-.789,.165,.098,.045);
  for(const z of [-.22,.733]){
   box(seat,s*.365,.763,z,.465,.571,.137,.15);
   box(black,s*.365,.49,z-.184,.465,.164,.475);
   pod(seat,s*.365,1.107,z+.066,.279,.233,.155);
  }
 }
 box(black,0,.375,0,W*1.48,.41,2*L-.5);
 box(black,0,.715,-.922,W*1.704,.316,.558);
 box(black,0,.799,.98,W*1.65,.172,.456);
 for(const e of [-1,1]){
  const glassP=(u,v)=>{
   const q=u*2-1,z=cab(e,v),p=pane(1,z,v);
   return [p[0]*q,p[1]+.039*(1-q*q),z+e*.071*(1-q*q)];
  };
  for(const [t,b,c] of [[0,.078,black],[.078,.926,glass],[.926,1,black]])grid(c,15,6,(u,v)=>glassP(u,t+(b-t)*v));
  for(const s of [-1,1]){
   grid(paint,4,10,(u,v)=>{
    const a=(e<0?.028:.047)*s;
    const p=glassP((1+s)*.5-a*u,v);
    return [p[0]+s*.014*(1-u),p[1]+.004,p[2]+e*(.016+.014*sin(PI*u))];
   });
   grid(black,1,8,(u,v)=>{
    const p=glassP((1+s)*.5-(e<0?.028:.047)*s-u*.019*s,v);
    return [p[0],p[1],p[2]+e*.009];
   });
  }
  for(const s of [-1,1])for(let k=0;k<7;k++)line(paint,glassP(s<0?0:1,k/7),glassP(s<0?0:1,(k+1)/7),.057);
  if(e>0){
   const p=glassP(.5,.88);box(ruby,0,p[1],p[2],.326,.028,.034);
   if(!low){
    grid(paint,14,5,(u,v)=>{
     const p=glassP(u,1);return [p[0],p[1]-.018+.023*sin(PI*v),p[2]+.101*v];
    });
    line(black,glassP(.4,.066),glassP(.756,.111),.023);
    line(black,glassP(.516,.084),glassP(.828,.122),.014);
   }
  }
  const end=(x,y,f=0)=>e*(L-.105*(x/W)**4-.038*((y-.525)/.35)**2+f+.028*Math.exp(-(((y-.399)/.082)**2))-.023*Math.exp(-(((y-.608)/.108)**2)-((x/.317)**4)));
  // Rounded bumper and wing corner continuing the side section.
  grid(paint,34,15,(u,v)=>{
   const y=.17+(sill(e*mouth)-.17)*v,x=(2*u-1)*cross(e*mouth,v);
   const radius=.218;
   const t=max(0,(abs(x)-cross(e*mouth,v)+radius)/radius);
   const lip=t**3;
   return [x,y+.036*(1-(2*u-1)**2)*v**7,end(x,y,.003*sin(PI*v))*(1-lip)+e*mouth*lip];
  });
  const backY=sill(e*mouth);
  grid(paint,34,10,(u,v)=>{
   const x=2*u-1,bump=abs(x)**4;
   const z0=cab(e,0)+e*.071*(1-x*x);
   const width=cross(e*mouth,1);
   const t=max(0,(abs(x)*width-width+.219)/.219),xf=x*width;
   const Z=end(xf,backY,.0)*(1-t**3)+e*mouth*t**3;
   return [x*(width*(1-v)+pane(1,cab(e,0),0)[0]*v),backY*(1-v)+glassP(u,0)[1]*v+.033*(1-x*x)*(1-v)+.022*sin(PI*v)*(1-bump),Z*(1-v)+z0*v];
  });
  const rear=e>0;
  const band=(c,a,b,y,h,f,curve=0)=>{
   grid(c,12,2,(u,v)=>{
    const x=a+(b-a)*u,yy=y+h*(v-.5)+curve*u;
    return [x,yy,end(x,yy,f+.005*sin(PI*v)),];
   });
  };
  const base=rear?(low?.706:.785):.682;
  band(satin,-.746,.746,.262,.122,.012);
  band(black,-.566,.566,.31,.052,.015);
  band(metal,-.673,.673,.373,.012,.021);
  if(!rear){
   band(black,-.446,.446,.635,.214,.015);
   for(let i=0;i<5;i++)band(i===4?metal:satin,-.413,.413,.562+.036*i,.013,.02);
  }else{
   band(satin,-.718,.718,.487,.008,.006);
   for(const s of [-1,1]){
    const x=low?.503:.536;
    const P=y=>[s*x,y,end(x,y,.004)];
    for(let k=0;k<8;k++)line(satin,P(.487+k*.055),P(.542+k*.055),.007);
   }
   band(type===5?ruby:metal,-.454,.454,base-.009,.022,.021);
   band(black,-.233,.233,base+.003,.027,.025);
   band(metal,-.069,.069,base+.071,.018,.015);
  }
  for(const s of [-1,1]){
   const start=s*(rear?[.402,.536,.313,.475,.49,.27,.402][type]:.399);
   const edge=s*(W-.114),tilt=rear?[.032,.048,.08,.039,.02,.05,.032][type]:.054;
   const ht=rear?[.142,.128,.104,.132,.167,.089,.145][type]:.132;
   const lamp=(c,u0,u1,y,h,f)=>grid(c,14,3,(u,v)=>{
    const q=u0+(u1-u0)*u,x=start+(edge-start)*q+(v-.5)*.015*s;
    const yy=base+y+h*(v-.5)*(.7+.42*sin(PI*q))+tilt*q;
    return [x,yy,end(x,yy,f-.045*q**7+.003*sin(v*PI))];
   });
   lamp(black,-.021,1,0,ht+.021,.021);
   lamp(rear?ruby:crystal,0,1,0,ht,.028);
   for(let j=0;j<3;j++)lamp(rear?led:metal,.04,.975,ht*.306-j*.012,.006,.035);
   lamp(rear?crystal:amber,.55,.965,-.022,.022,.04);
   if(rear&&[1,3,4].includes(type)){
    const t=type===4?.152:.094;
    lamp(ruby,.612,.982,t*.61,t,.031);
    lamp(led,.642,.931,t*.935,.012,.042);
   }
   // Curved lens around the end of the wing.
   grid(rear?ruby:crystal,9,3,(u,v)=>{
    const y=base+tilt+.016*u+ht*(v-.5)*(.78-.68*u);
    const z=mouth-.065*u;
    const x0=abs(edge)-.018;
    const x=x0+(cross(e*z,(y-.166)/(sill(e*z)-.166))-x0+.016)*sin(PI*u*.5);
    return [s*x,y,end(x0,y,-.008)*(1-u*u)+e*z*u*u];
   });
   band(rear?ruby:crystal,s*.566,s*.727,.312,.031,.028);
  }
  const plateY=rear?(low?.575:.604):.454;
  box(black,0,plateY,e*(L+.001),.409,.173,.025);
  box(0xe3e2d8,0,plateY,e*(L+.019),.385,.15,.015);
 }
 grid(type===2?black:paint,14,10,(u,v)=>{
  const q=u*2-1,z=cab(-1,1)+(cab(1,1)-cab(-1,1))*v;
  return [q*pane(1,z,1)[0],pane(1,z,1)[1]+.039*(1-q*q)+.034*sin(PI*v),z+.071*(1-q*q)*(2*v-1)];
 });
 if(suv||type===3)for(const s of [-1,1]){
  line(satin,[s*.511,H-.009,-.32],[s*.511,H+.011,.067],.044);
  line(satin,[s*.511,H+.011,.067],[s*.511,H-.01,V-.248],.041);
  line(satin,[s*.511,H-.01,V-.248],[s*.511,H-.063,V-.147],.043);
 }
 if(type===6)box(0xe6e6d7,0,H+.055,.034,.461,.131,.184);
 return parts.map(b=>{
  const g=new T.BufferGeometry();
  for(const [n,v] of [['position',b.pos],['tint26',b.tones],['surface26',b.props]])g.setAttribute(n,new T.Float32BufferAttribute(v,3));
  g.setIndex(b.idx);g.computeVertexNormals();g.computeBoundingBox();
  return g;
 });
}

function material(window,civic=false){
 
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,transparent:window,opacity:window?.56:1,depthWrite:!window});
 m.forceSinglePass=true;m.userData.civic=civic;m.customProgramCacheKey=()=>(civic?'fleet2-':'')+(window?'z-glass066':'z-coat066');
 const map={value:null},ready={value:0};
 // Never sample the texture during any cube pass.
 m.onBeforeRender=renderer=>{
  const rt=renderer.getRenderTarget();
  map.value=rt?.isWebGLCubeRenderTarget||rt?.texture===riderLight.rideCube.value||!riderLight.rideGloss.value?null:riderLight.rideCube.value;
  ready.value=map.value?1:0;
 };
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{localGloss:map,reflectEnabled:ready,cityWet:riderLight.rideWet});
  const vars='varying vec3 tones,layer,carLocal;\n'+(civic?'varying float trans26;\n':'');
  s.vertexShader=vars+(civic?'attribute float opacity26;\n':'')+'attribute vec3 tint26,surface26;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n tones=tint26;layer=surface26;carLocal=position;'+(civic?'trans26=opacity26;':''));
  s.fragmentShader=vars+'uniform float reflectEnabled,cityWet; uniform samplerCube localGloss;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
   #include <color_fragment>
   diffuseColor.rgb=tones*mix(vec3(1.),diffuseColor.rgb,layer.z);
   diffuseColor.rgb*=mix(.63,1.,smoothstep(.16,.76,carLocal.y));
   `)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=layer.x*(1.-.18*cityWet);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=layer.y;')
   .replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   vec3 streetV=normalize(vViewPosition);
   float grazing=pow(clamp(1.-abs(dot(streetV,normal)),0.,1.),5.);
   ${window?`
   diffuseColor.a=min(.93,${civic?'trans26':'.714'}+.20*grazing+.071*(1.-smoothstep(1.,1.42,carLocal.y)));
   float ry = carLocal.y*19.7;
   float pitch = max(.0001,fwidth(ry));
   float trace = (1.-smoothstep(.006,.018+pitch*.64,abs(fract(ry)-.5)))*min(1.,.047/pitch);
   trace *= (1.-smoothstep(.536,.616,abs(carLocal.x)))*smoothstep(.74,.85,carLocal.z);
   diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.05,.025,.009),.82*trace);
   diffuseColor.a += trace*.12;
   `:''}
   if(reflectEnabled>.5&&layer.x<.48){
    vec3 streetR=inverseTransformDirection(reflect(-streetV,normal),viewMatrix);
    vec3 incoming=textureLod(localGloss,streetR,.7+material.roughness*7.2).rgb;
    vec3 F=material.specularColor+(vec3(1.)-material.specularColor)*grazing;
    vec3 localSpec=min(vec3(3.),incoming)*F*(1.-.58*material.roughness);
    reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,localSpec,${window?'.93':'.62'});
   }
   `);
 };
 return m;
}
const materials=[material(false),material(true)];
export const civicMaterials=[material(false,true),material(true,true)];
export const fleetCoat=materials[0];
function licence(list,tag,group){
 const c=document.createElement('canvas');
 c.width=256;c.height=96*list.length;
 const p=c.getContext('2d');
 p.fillStyle='#e6e5df';p.fillRect(0,0,c.width,c.height);
 p.font='600 49px Consolas,monospace';p.textAlign='center';p.fillStyle='#17211f';
 const pos=[],uv=[],idx=[];
 const level=+tag.at(-1),L=types[level===6?0:level][0];
 list.forEach(([m],j)=>{
  // Game-only registrations, deliberately unrelated to actual plates.
  const n=Math.floor(abs(m.elements[12]*1047+m.elements[14]*121))%10000;
  p.fillText('YMS-'+String(n).padStart(4,'0'),128,j*96+65,230);
  for(const s of [-1,1]){
   const i=pos.length/3;
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    const h=s<0?.454:[0,5,6].includes(level)?.575:.604;
    pos.push(...new T.Vector3(s*(u-.5)*.369,h+(v-.5)*.138,s*(L+.028)).applyMatrix4(m).toArray());
    uv.push(u,1-(j+1-v)/list.length);
   }
   idx.push(i,i+1,i+2,i,i+2,i+3);
  }
 });
 const geo=new T.BufferGeometry(),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 const label=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.52}));
 label.receiveShadow=true;label.name='交通 · 模擬牌照';group.add(label);
}
export function streetBatch(id,entries,group,lod){
 const list=recipes.get(id);
 if(!list)return false;
 list.forEach((geo,j)=>{
  const m=new T.InstancedMesh(geo,materials[j],entries.length);
  const color=new T.Color();
  entries.forEach(([mx,c],i)=>{m.setMatrixAt(i,mx);m.setColorAt(i,color.setHex(c))});
  m.name='交通 · '+id+(j?' · 玻璃':' · 鈑金');m.castShadow=!j;m.receiveShadow=true;
  m.computeBoundingSphere();m.computeBoundingBox();lod.push([m,geo,recipes.get('low-'+id)[j]]);group.add(m);
 });
 contact(entries,id,group);licence(entries,id,group);
 return true;
}

let occlusion;
function contact(entries,id,group){
 
 if(!occlusion){
  const c=document.createElement('canvas');c.width=160;c.height=288;
  const p=c.getContext('2d');
  function spot(x,y,w,h,a){
   p.save();p.translate(x,y);p.scale(w,h);
   const g=p.createRadialGradient(0,0,.03,0,0,1);
   g.addColorStop(0,'rgba(4,5,7,'+a+')');g.addColorStop(1,'rgba(4,5,7,0)');
   p.fillStyle=g;p.fillRect(-1,-1,2,2);p.restore();
  }
  spot(80,144,83,146,.51);
  for(const s of [-1,1]){
   spot(80,144+s*56,75,76,.43);
   for(const e of [-1,1])spot(80+49*e,144+s*75,21,18,.79);
  }
  occlusion=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 }
 const geo=new T.PlaneGeometry(2.57,4.96);geo.rotateX(-PI/2);geo.translate(0,.019,0);
 const m=new T.InstancedMesh(geo,occlusion,entries.length);
 entries.forEach(([mx],i)=>m.setMatrixAt(i,mx));
 m.name='交通 · 車底接觸遮蔽';m.computeBoundingSphere();group.add(m);
}
