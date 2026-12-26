// Longitudinal grade, curvature, deck limits and junction distance live in
// road coordinates. Wear and water are optical estimates, not surveyed defects.
import * as T from '../vendor/three.module.min.js';
import {loopBounds} from './loopVerges.js';
export function loopFields(g,mesh){
 const bounds=loopBounds(g);if(!bounds)return;
 const [a,b]=bounds,s=g.stations,r=g.route;
 const entries=mesh.getAttribute('position').count;
 const values=new Float32Array(entries*4),spans=new Float32Array(b+1).fill(80);
 for(const br of g.bridges){
  for(const endpoint of [br.start,br.end])for(let i=Math.max(a,endpoint-4);i<=Math.min(b,endpoint+4);i++)
   spans[i]=Math.min(spans[i],Math.abs(s[i]-s[endpoint]));
 }
 for(let i=a;i<=b;i++){
  const j=Math.max(a,i-3),k=Math.min(b,i+3),A=r[j],B=r[i],C=r[k];
  const rise=(C[1]-A[1])/Math.max(1,s[k]-s[j]);
  const g1=(B[1]-A[1])/Math.max(1,s[i]-s[j]),g2=(C[1]-B[1])/Math.max(1,s[k]-s[i]);
  const bend=((B[0]-A[0])*(C[2]-B[2])-(B[2]-A[2])*(C[0]-B[0]))/Math.max(1,(s[i]-s[j])*(s[k]-s[i]));
  const wet=Math.max(.01,Math.min(1,.86-9*Math.abs(rise)+14*(g2-g1)));
  const on=Math.min(1,(s[i]-s[a])*.16,(s[b]-s[i])*.16);
  for(let q=i*12;q<i*12+12;q+=4){
   values[q]=on;values[q+1]=wet;values[q+2]=bend;values[q+3]=spans[i];
  }
 }
 mesh.setAttribute('loopSurface',new T.BufferAttribute(values,4));
}
export const finishLayer=`
   // A dressed shoulder collects loose fines and capillary moisture.
   // Streaks run along the actual lanes; curb gaps and driveways stay open.
   float streetR=vLoop.x*(1.-step(.5,local));
   float clearR=1.-(x<0.?holes.x:holes.y);
   float medianR=smoothstep(2.1,2.7,tw.y)*smoothstep(1.5,5.5,abs(tw.x))*(1.-min(holes.x,holes.y));
   float gutterR=min(border,mix(26.,abs(r-.70),medianR));
   float edgeR=streetR*clearR*(1.-sunken);
   float outwashR=1.-smoothstep(.18,.69,gutterR+.16*(noiseA.g-.5)+.27*(roller.b-.49));
   float poreR=smoothstep(.31,.78,.36*noiseB.g+.26*roller.b+.32*noiseA.r+.065*stones.g);
   float finesR=edgeR*outwashR*(.36+.56*poreR)*(1.-.32*wet);
   float rimR=edgeR*paintLine(gutterR-.41-.017*(roller.g-.51),.019,ax+.004);
   float perimeterR=edgeR*(1.-smoothstep(.0,.31,gutterR));
   c=mix(c,(.68+.58*noiseA.r+.44*aggregate)*vec3(.138,.117,.086),finesR*.78);
   c*=1.-.23*rimR-.42*perimeterR;
   // Both wheel paths respond to the impending curve. Metres of travel,
   // not image space, govern lateral abrasion through a bend.
   float lanesR=smoothstep(6.35,7.3,hw);
   float shiftR=clamp(-.95*vLoop.z,-.21,.21)+.065*(roller.b-.5);
   float roadR=abs(x-shiftR);
   float laneR=mix(hw*.50-.27,mix(hw*.304,hw*.732,step(hw*.52,roadR)),lanesR);
   float trackR=abs(abs(roadR-laneR)-.804);
   float trafficR=streetR*(1.-smoothstep(.08,.44,trackR))*(.51+.43*roller.g)*smoothstep(.4,.85,border);
   float brakeR=1.-smoothstep(2.8,14.,abs(tw.x));
   float burnR=trafficR*(.8+.20*brakeR);
   float shoulderR=edgeR*outwashR*wet*vLoop.y;
   float tarPolishR=trafficR*(1.-smoothstep(.035,.185,trackR));
   float bridgeR=streetR*(1.-smoothstep(.03,.29,vLoop.w))*closeSeal;
   float beadR=bridgeR*paintLine(vLoop.w-.142,.019,az);
   float dampR=smoothstep(.24,.94,wet)*streetR*(1.-sunken)*vLoop.y;
   float bloomR=dampR*(.32+.68*poreR);
   c*=1.-.12*burnR-.08*tarPolishR-.27*shoulderR-.11*bridgeR;
   c=mix(c,vec3(.115,.116,.103),beadR*.67);
   c+=vec3(.021,.02,.017)*streetR*closeGrain*clamp(aggregate*3.+.32*(noiseA.g-.5),-.30,.44);
   relief+=.0014*finesR-.0017*rimR-.0024*burnR-.0011*tarPolishR-.0019*bridgeR+.0017*beadR;
   wetMix=clamp(wetMix+.12*bloomR+.14*shoulderR,0.,1.);
   pocket=clamp(pocket+.20*bloomR+.21*shoulderR,0.,1.);
   path=clamp(path+.19*trafficR,.0,1.);
   polish=clamp(polish+.42*tarPolishR,.0,1.);
`;
export const wornStripe=`
   // Only weather the existing markings, with stronger loss in wheel tracks.
   wear*=1.-streetR*min(.43,(.07+.30*burnR+.11*brakeR)*(1.-smoothstep(.29,.57,blemish))+.10*bridgeR);
   nick+=streetR*closeGrain*(.013*noiseA.g-.006+.045*aggregate);
`;

