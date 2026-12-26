import * as T from '../vendor/three.module.min.js';

// Capture points stay on the very front of the glass, not on its supporting
// pole or at the centre of curvature, both of which are inside the housing.
export const trafficMirrors=[];
const up=new T.Vector3(0,1,0);
const radius=.392,sag=.100,depth=.241+sag;

export function routeMirrorsEnabled(){
 const root=globalThis.document?.documentElement;
 return !!(root?.hasAttribute?.('data-rtx-route')&&root.hasAttribute('data-helmet-trial'));
}
// Urban fittings are built before the Ma-Cao bridge. Start a fresh registry
// once per world, then let the bridge add its own four mirrors to that list.
export function beginRouteMirrors(scene){
 if(!routeMirrorsEnabled())return null;
 for(const {mesh} of trafficMirrors){
  mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
 }
 trafficMirrors.length=0;
 const group=new T.Group();
 group.name='沿線路口 · 凸面鏡';
 scene.add(group);
 return group;
}

// The head is fixed to the pole. Aim it once from the incoming and outgoing
// lane samples. A rider approaching sees the blind section first, then their
// own reflection along the inside of the dome as they reach the bend.
export function trafficHead(route,s,side,h,pivot=route.at(s,side*5.24,h)){
 const incoming=route.at(s-6.5,1.75,1.34).sub(pivot).normalize();
 const outgoing=route.at(s+12,-1.75,1.34).sub(pivot).normalize();
 const arc=incoming.angleTo(outgoing)*.215;
 const tangent=outgoing.addScaledVector(incoming,-incoming.dot(outgoing)).normalize();
 const normal=incoming.multiplyScalar(Math.cos(arc)).addScaledVector(tangent,Math.sin(arc));
 normal.y=T.MathUtils.clamp(normal.y,-.195,-.11);
 normal.normalize();
 const right=new T.Vector3().crossVectors(up,normal).normalize();
 const vertical=new T.Vector3().crossVectors(normal,right);
 const flat=normal.clone().setY(0).normalize();
 return {
  normal,right,vertical,center:pivot.clone().addScaledVector(normal,depth),
  pole:(x,y,z=0)=>pivot.clone().addScaledVector(right,x).addScaledVector(up,y-h).addScaledVector(flat,z),
  face:(x,y,z=0)=>pivot.clone().addScaledVector(right,x).addScaledVector(vertical,y-h).addScaledVector(normal,z),
 };
}

// One spherical cap with exact radial normals. The linear HDR cube map is a
// render target in Three's world convention. Do not flip X as for loaded skyboxes.
export function trafficGlass(group,head,station,label='陽金公路'){
 const {center,normal,right,vertical}=head;
 const R=(radius*radius+sag*sag)/(2*sag);
 const aperture=Math.asin(radius/R),segments=64,rings=12;
 const xyz=[0,0,0],normals=[0,0,1],index=[];
 for(let i=1;i<=rings;i++){
  const t=i*aperture/rings,u=Math.sin(t),w=Math.cos(t);
  for(let j=0;j<segments;j++){
   const angle=2*Math.PI*j/segments,x=Math.cos(angle)*u,y=Math.sin(angle)*u;
   xyz.push(R*x,R*y,R*(w-1));normals.push(x,y,w);
   const a=1+(i-1)*segments+j,b=1+(i-1)*segments+(j+1)%segments;
   if(i===1)index.push(0,a,b);
   else index.push(a-segments,a,b,b,b-segments,a-segments);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geometry.setIndex(index);geometry.computeBoundingSphere();
 const material=new T.ShaderMaterial({
  uniforms:{trafficCube:{value:null},trafficReady:{value:0}},
  vertexShader:`
   varying vec3 tEye,tNormal;varying vec2 tDisc;
   void main(){
    vec4 eyePoint=modelViewMatrix*vec4(position,1.);
    tEye=mat3(modelMatrix)*position+(modelMatrix[3].xyz-cameraPosition);
    tNormal=mat3(modelMatrix)*normal;
    tDisc=position.xy/.392;
    gl_Position=projectionMatrix*eyePoint;
   }`,
  fragmentShader:`
   varying vec3 tEye,tNormal;varying vec2 tDisc;
   uniform samplerCube trafficCube;uniform float trafficReady;
   void main(){
    vec3 I=normalize(tEye),N=normalize(tNormal),D=reflect(I,N);
    float rim=smoothstep(.920,.997,dot(tDisc,tDisc));
    float glance=1.-clamp(-dot(I,N),0.,1.);
    vec3 backing=mix(vec3(.036,.041,.043),vec3(.19,.224,.246),smoothstep(-.38,.62,D.y));
    vec3 metal=backing;
    if(trafficReady>.001){
     vec3 incident=textureCube(trafficCube,D).rgb;
     vec3 mirror=incident*vec3(.855,.888,.898);
     metal=mix(backing,mirror,clamp(trafficReady,0.,1.));
    }
    metal*=1.-.39*rim-.08*glance*glance;
    gl_FragColor=vec4(metal,1.);
   }`,
  depthWrite:true,depthTest:true,side:T.FrontSide,toneMapped:false
 });
 const mesh=new T.Mesh(geometry,material);
 mesh.name=label+' · 凸面鏡 '+station+' m';
 mesh.position.copy(center);
 mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,vertical,normal));
 mesh.updateMatrix();mesh.matrixAutoUpdate=false;
 group.add(mesh);
 trafficMirrors.push({mesh,center,normal,radius,material});
}
