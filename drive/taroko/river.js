import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {liwuScene} from './liwu.js';
// River coordinates run upstream. Increasing the longitudinal texture offset
// carries the ripples towards the sea. Width and bed vary independently.
export function riverScene(g,U){
 if(g.taroko&&!g.danda){
  const streams=liwuScene(g,U);
  addCoast(streams);
  return streams;
 }
 const group=new T.Group();group.name=g.danda?'丹大・河谷':'立霧溪及支流';
 const water=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,defines:g.danda?{SUNHAI:1}:{}, 
  vertexShader:`
   varying vec3 P;varying vec2 bank;
   void main(){P=position;bank=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec3 P;varying vec2 bank;
   uniform float night,clockT,cloud;
   uniform vec3 solar,sunTint,fogTint;
   uniform sampler2D billow,grit;
   void main(){
    float bankFade=smoothstep(.69,1.04,abs(bank.x)),time=clockT*(1.17-.46*bankFade);
    vec2 coord=vec2(bank.x*8.,bank.y+time);
    vec3 a=texture2D(billow,coord*vec2(.13,.061)).rgb;
    vec3 b=texture2D(grit,coord*vec2(.28,.19)+.19*a.gr+vec2(0,time*.12)).rgb;
    float surge=smoothstep(.43,.78,a.r*.57+b.b*.66);
    float foam=smoothstep(.46,.88,b.r*.58+.48*a.g+.21*bankFade)*(.59+.45*surge);
    vec3 normal=normalize(vec3(b.r-.51,2.9,b.g-.5));
    vec3 V=normalize(cameraPosition-P);
    float fres=pow(1.-abs(dot(normal,V)),3.0);
    float sun=max(0.,dot(reflect(-V,normal),solar));
    vec3 water=mix(vec3(.022,.13,.135),vec3(.135,.41,.376),.24+.35*surge+.41*bankFade);
    water=mix(water,vec3(.61,.74,.712),foam);
    #ifdef SUNHAI
    vec3 bed=texture2D(grit,P.xz*.48).rgb;
    vec2 drift=vec2(P.x*.67,P.z*.28+time*.42);
    vec3 crest=texture2D(grit,drift*.214+.24*a.gb+vec2(.0,.023*time)).rgb;
    vec3 bottom=mix(vec3(.060,.065,.054),vec3(.23,.197,.141),bed.r);
    vec3 current=mix(vec3(.023,.064,.062),vec3(.071,.149,.123),.64*surge+.29*crest.b);
    float shallows=smoothstep(.41,.99,abs(bank.x)+.23*(bed.g-.5)+.19*(a.g-.5));
    float ripple=smoothstep(.69,.86,.45*crest.g+.38*b.g+.24*a.b+.075*bankFade);
    water=mix(current,bottom*(.71+.64*bed.b),.7*shallows);
    water=mix(water,vec3(.48,.54,.50),.73*ripple+.17*foam);
    water*=.76+.31*a.b+.28*crest.r;
    #endif
    water=mix(water,fogTint,.21*fres)*(1.-.91*night)*(.65+.45*max(0.,solar.y));
    water+=sunTint*(1.-cloud)*max(0.,solar.y)*pow(sun,195.)*2.4;
    gl_FragColor=vec4(mix(water,fogTint,smoothstep(360.,4800.,distance(P,cameraPosition))),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `});
 const rock=new T.DodecahedronGeometry(1,0),stone=new T.MeshStandardMaterial({roughness:.9,flatShading:true}),dummy=new T.Object3D();
 let seed=331017;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 if(g.danda){
  // Filter the generic bright river rocks into darker irregular cobbles.
  stone.color.setRGB(.43,.422,.393);
  stone.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,U);
   shader.vertexShader='varying vec3 barP;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    barP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   `);
   shader.fragmentShader='varying vec3 barP;uniform sampler2D grit,rockMap;uniform float wet;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 rockUV=barP.xz+barP.y*vec2(.54,-.37);
    vec3 m=texture2D(rockMap,rockUV*.34).rgb,n=texture2D(grit,rockUV*.83).rgb;
    diffuseColor.rgb*=(.23+1.3*m.rgb+.51*n.r)*(1.-.51*wet)*(.52+.48*smoothstep(455.3,456.1,barP.y));
   `);
  };
 }
 const sectors=[];
 for(const line of [g.river.river,...g.river.tributaries]){
  let s=0;
  for(let start=0;start<line.length-1;start+=118){
   const positions=[],idx=[],uv=[],samples=[];
   const end=Math.min(start+118,line.length-1);
   for(let i=start;i<=end;i++){
    const [x,y,z,w,bed]=line[i],a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)||1;
    if(i>start)s+=Math.hypot(x-a[0],z-a[2]);
    const ux=-dz/len,uz=dx/len;
    for(let j=0;j<=4;j++){
     const d=(j/2-1)*w*1.12,k=positions.length/3;
     positions.push(x+ux*d,y,z+uz*d);uv.push(j/2-1,s);
     if(i>start&&j>0)idx.push(k-6,k-5,k,k-6,k,k-1);
    }
    const local=g.danda&&Math.hypot(x+12849,z+3459)<240;
    for(let n=0;n<(local?(mobile?76:325):mobile?3:8);n++){
     const d=(rnd()<.5?-1:1)*(w*.84+rnd()*Math.max(2,bed-w*.84)),u=x+ux*d+(rnd()-.5)*5,v=z+uz*d+(rnd()-.5)*5,Y=g.landHeight(u,v);
     if(Math.abs(Y-y)>3.3||Math.abs(g.height(u,v)-Y)>.01)continue;
     const r=local?.025+Math.pow(rnd(),5)*.28+(n<6?.13+Math.pow(rnd(),2)*1.05:0):.16+Math.pow(rnd(),3)*(bed<40?2.3:1.13);
     dummy.position.set(u,Y+(local?.04:.18)*r,v);dummy.scale.set(r*(.8+.62*rnd()),r*(.44+.46*rnd()),r*.91);dummy.rotation.set(.35*rnd(),rnd()*6,.27*rnd());dummy.updateMatrix();
     samples.push([dummy.matrix.clone(),new T.Color().setHSL(.081+rnd()*.12,.028+rnd()*.055,.32+.41*rnd())]);
    }
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeBoundingSphere();
   const ribbon=new T.Mesh(geo,water);group.add(ribbon);
   const near=g.danda&&Math.hypot(geo.boundingSphere.center.x+12849,geo.boundingSphere.center.z+3459)<geo.boundingSphere.radius+240;
   const cobble=near?new T.DodecahedronGeometry(1,1):rock;
   if(near){
    const a=cobble.attributes.position;
    for(let i=0;i<a.count;i++){
     const x=a.getX(i),y=a.getY(i),z=a.getZ(i),f=.89+.137*Math.sin(x*5+y*2+z*3);
     a.setXYZ(i,x*f,.81*y*f+.098*x,z*(.86+.057*x)*f)
    }
   }
   const rocks=new T.InstancedMesh(cobble,stone,samples.length);if(near)rocks.castShadow=!mobile;samples.forEach(([mat,c],i)=>{rocks.setMatrixAt(i,mat);rocks.setColorAt(i,c)});
   rocks.receiveShadow=true;group.add(rocks);sectors.push([geo.boundingSphere.center,ribbon,rocks]);
  }
 }
 if(!g.danda)addCoast(group);
 group.userData.update=eye=>{
  for(const [p,r,stones] of sectors){let d=p.distanceToSquared(eye);r.visible=d<(mobile?1550:4700)**2;stones.visible=d<(mobile?625:1040)**2}
 };
 return group;
}
function addCoast(group){
 const sea=new T.Mesh(new T.PlaneGeometry(18000,39000),new T.MeshStandardMaterial({color:0x477984,roughness:.28,metalness:.25}));
 sea.rotation.x=-Math.PI*.5;sea.position.set(11200,.02,16500);group.add(sea);
}
