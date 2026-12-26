// Use the first intersection with the shoulder, not the tip of a side road.
// Curved approaches can finish on the other side of the centreline.
const {abs,min,max,hypot}=Math;
export function measureMouth(g,b,[nx,nz]){
 const i=b.index,p=g.route[i],h=g.widths[i]*.5;
 let before=0,length=0,gate;
 for(let j=1;j<b.points.length;j++){
  const a=b.points[j-1],q=b.points[j],dx=q[0]-a[0],dz=q[2]-a[2];
  const step=hypot(dx,q[1]-a[1],dz),side=(q[0]-p[0])*nx+(q[2]-p[2])*nz;
  if(!gate&&abs(side)>=h&&abs(side-before)>.0001){
   const sign=Math.sign(side),f=(sign*h-before)/(side-before);
   const along=(a[0]-p[0]+dx*f)*nz-(a[2]-p[2]+dz*f)*nx;
   const sine=min(1,abs(side-before)/max(.001,step));
   const half=min(24,(b.width*.5+.42)/max(.15,sine)+1.24);
   gate={m:g.stations[i]+along,side:sign,half,start:length+f*step,sine};
  }
  before=side;length+=step;
 }
 if(gate){
  const nearby=g.cross.some(j=>abs(j-i)<=3);
  const clear=gate.start+min(5,.48*b.width*Math.sqrt(1-gate.sine**2)/max(.15,gate.sine));
  // Encoded distances are metres along the actual approach. They leave
  // room for the stop line and avoid projecting stripes out into traffic.
  gate.stripes=nearby&&b.width>=5.4&&gate.sine>.51&&length-clear>6;
  gate.stop=clear+(gate.stripes?4.75:1.26);
  gate.paint=gate.sine>.46&&b.width>=5.4&&length>gate.stop+.55;
  gate.flow=b.flow||0;
  gate.arrow=!!gate.flow&&length>gate.stop+7&&gate.sine>.30;
  gate.hasStop=gate.paint&&gate.flow<=0;
  gate.stripes=gate.stripes&&gate.paint;
  gate.ink=gate.hasStop||gate.stripes||!!gate.flow;
 }
 return gate;
}

export function markApproaches(g,road,mouths){
 const mesh=road.children.find(o=>o.geometry?.attributes?.layoutTW);
 if(!mesh)return;
 const {layoutTW,lane,wash}=mesh.geometry.attributes;
 let j=layoutTW.count;
 // Branch strips are the last two vertices per cross-section. Reuse their
 // unused road attributes so paint inherits the same wear, puddles and shade.
 for(let k=g.branches.length-1;k>=0;k--){
  const b=g.branches[k],gate=mouths.get(b);
  const end=j;j-=2*b.points.length;
  if(!gate)continue;
  const axis=gate.side<0?0:1;
  for(let i=max(0,b.index-16);i<=min(g.route.length-1,b.index+16);i++){
   if(abs(g.stations[i]-gate.m)>gate.half+1.25)continue;
   for(let n=3*i;n<3*i+3;n++)wash.setComponent(n,axis,1);
  }
  if(!gate.ink||j<0||lane.getW(j)!==1)continue;
  // Negative codes distinguish two-way, incoming and outgoing road strips.
  // Incoming stop bars span the whole mouth of a one-way approach.
  const kind=gate.flow?gate.flow<0?2:3:1;
  for(let n=j;n<end;n++)layoutTW.setXYZ(n,gate.stop,gate.stripes?1:0,-kind-(gate.arrow?3:0)-(gate.hasStop?0:6));
 }
 const mat=mesh.material,compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.customProgramCacheKey=()=>key+'/gate-2';
 mat.onBeforeCompile=function(s,renderer){
  compile.call(this,s,renderer);
  s.fragmentShader=s.fragmentShader.replace('}else if(hw>3.05){',`
   }else if(tw.z<-.5){
    float gateD=m-tw.x;
    float groups=floor((-tw.z-.5)/3.);
    float oneWay=mod(-tw.z-.5,3.);
    float dividedStreet=1.-step(1.,oneWay);
    float gateStop=paintLine(gateD,.177,az)*mix(1.,smoothstep(.05,.18,-x),dividedStreet)*(1.-step(2.,groups));
    float gateCross=tw.y*paintLine(gateD+2.35,1.27,az)*jpRepeat(x,.81,.20,ax);
    float gateAfter=smoothstep(.25,.65,gateD);
    float gateSide=paintLine(border-.22+nick,.054,ax)*gateAfter;
    float gateCentre=paintLine(x+nick,.065,ax)*jpRepeat(gateD-2.,7.,1.73,az)*gateAfter*dividedStreet;
    float arrowM=(gateD-4.1)*mix(-1.,1.,step(2.,oneWay));
    float shaft=paintLine(x,.085,ax)*paintLine(arrowM+.62,1.02,az);
    float head=paintLine(x,clamp(.67-.47*(arrowM-.22),0.,.68),ax+.47*az)*paintLine(arrowM-.92,.71,az);
    float motif=mod(groups,2.)*max(shaft,head);
    float gateWhite=max(max(gateSide,motif),max(gateStop,gateCross)*smoothstep(.21,.46,border));
    paint=max(gateWhite,gateCentre)*wear;
    c=mix(c,vec3(.82,.53,.112),wear*gateCentre);
    c=mix(c,vec3(.72,.72,.68)*(.80+.26*noiseA.r+.30*aggregate),wear*gateWhite);
   }else if(hw>3.05){`);
 };
}
