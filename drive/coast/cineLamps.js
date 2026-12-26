import * as T from '../vendor/three.module.min.js';
// A single working light illuminates each near carriageway. Distant fixtures
// share one instanced halo pass. Their coordinates come from the arms in signs.js.
export function cineLamps(group,geo){
 const heads=geo.cineLamps||[];
 if(!heads.length)return (_dt,cam)=>geo.streamStuds?.(cam.position);
 // Spatial lookup works for every vehicle, including reversing and warps.
 // With a 325 m flare cutoff the adjoining cells are the entire visible set.
 const size=336,cells=new Map(),key=(x,z)=>x*65536+z;
 let peak=0;
 for(const src of heads){
  const {x,z}=src.point,id=key(Math.floor(x/size),Math.floor(z/size));
  if(!cells.has(id))cells.set(id,[]);
  const cell=cells.get(id);cell.push(src);
  peak=Math.max(peak,cell.length);
  src.axis=new T.Vector3(src.sign,0,0).transformDirection(src.m);
  src.dSq=0;
 }
 const poles=[];
 const lamps=Array.from({length:3},(_,i)=>{
   const bulb=new T.SpotLight(0xffe3b7,0,34,1.235,.59,1.92);
   bulb.castShadow=i===0;
   if(i===0){
     bulb.shadow.mapSize.set(1536,1536);
     bulb.shadow.normalBias=.013;bulb.shadow.bias=-.00007;
     bulb.shadow.camera.near=.21;bulb.shadow.autoUpdate=false;
   }
   group.add(bulb,bulb.target);return bulb;
 });
 const bulb=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{amount:{value:0},fogAir:{value:0}},
  vertexShader:`varying vec2 vUv;varying float rangeM,glint;
  void main(){
   vec4 head=modelViewMatrix*instanceMatrix[3];
   float d=length(head.xyz);
   vUv=uv*2.-1.;rangeM=d;
   glint=clamp((cameraPosition.y-instanceMatrix[3].y)/-7.,.14,1.);
   head.xy+=position.xy*(1.38+.022*d);
   gl_Position=projectionMatrix*head;
  }`,
  fragmentShader:`varying vec2 vUv;varying float rangeM,glint;uniform float amount,fogAir;
  void main(){
   float rr=length(vUv);
   float k=amount*(1.-smoothstep(98.,325.,rangeM))*exp(-rangeM*.003);
   float spread=exp(-rr*5.9)*(.087+.20*fogAir)+.42*exp(-rr*18.);
   float bulb=exp(-length(vUv*vec2(.72,1.54))*43.)*4.3;
   float flare=.078*exp(-abs(vUv.y)*140.-abs(vUv.x)*4.6);
   gl_FragColor=vec4(vec3(1.,.819,.586)*k*(bulb+spread+flare)*glint,1.);
  }`});
 const glow=new T.InstancedMesh(new T.PlaneGeometry(2,2),bulb,9*peak);
 const matrix=new T.Matrix4();
 glow.name='台2線・鄰近路燈光暈';glow.frustumCulled=false;glow.count=0;
 glow.instanceMatrix.setUsage(T.DynamicDrawUsage);
 glow.renderOrder=4;group.add(glow);
 let cellId=null;
 function near(position){
  const x=Math.floor(position.x/size),z=Math.floor(position.z/size);
  const id=key(x,z);
  if(cellId===id)return;
  cellId=id;
  let n=0;poles.length=0;
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
   const cell=cells.get(key(i,j));if(!cell)continue;
   for(const src of cell){
    const p=src.point;
    glow.setMatrixAt(n++,matrix.makeTranslation(p.x,p.y-.035,p.z));
    // Both arms emit, one shadow/direct-light budget per pole.
    if(!src.pair||src.sign>0)poles.push(src);
   }
  }
  glow.count=n;glow.instanceMatrix.needsUpdate=true;
 }
 const byDistance=(a,b)=>a.dSq-b.dSq;
 return (_dt,cam,e)=>{
  geo.streamStuds?.(cam.position);
  const k=T.MathUtils.smoothstep(e.lamps+.23*e.rain,.04,.84);
  bulb.uniforms.amount.value=k;bulb.uniforms.fogAir.value=e.fog;
  glow.visible=k>.001;
  for(const spot of lamps)spot.intensity=0;
  if(k<=.001)return;
  near(cam.position);
  // Suppress external light leakage through tunnel linings. The visible
  // portal can still carry its own distant, depth-tested lamp sprites.
  const exposure=1.-T.MathUtils.smoothstep(e.bore||0,0,.98);
  if(exposure<=0)return;
  for(const l of poles)l.dSq=l.point.distanceToSquared(cam.position);
  poles.sort(byDistance);
  for(let i=0;i<lamps.length;i++){
   const src=poles[i],spot=lamps[i];
   if(!src||src.dSq>15625)break;
   if(i===0)spot.shadow.needsUpdate=true;
   spot.position.copy(src.point);spot.position.y-=.065;
   spot.target.position.copy(spot.position).addScaledVector(src.axis,2.5);
   spot.target.position.y-=9;
   spot.intensity=236*(1-T.MathUtils.smoothstep(src.dSq,6400,15625))*k*exposure;
  }
 };
}
