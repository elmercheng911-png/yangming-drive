import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
const {min,max}=Math;
// An analytic HDR photo studio for the lacquer, chrome and polished edges.
// Softbox light cards are evaluated on a unit sphere and prefiltered by PMREM.
export function softboxes(renderer,scene){
 const W=mobile?256:768,H=W/2,pixels=new Float32Array(W*H*4);
 const cards=[
  // longitude, elevation, angular size, edge, intensity, colour
  [54,50,34,10,2,6.8,[1,.96,.91]],[-48,36,39,12,1,5,[.85,.91,1]],
  [-129,15,6,29,1.1,5.2,[1,1,1]],[101,17,7,29,1.5,4.6,[1,.98,.96]],
  [168,52,48,6,1.3,7,[1,1,1]],[2,74,58,8,1,5,[1,.98,.94]],
  [-8,14,4,19,.6,3.2,[.94,.97,1]],[-84,20,4,23,.7,4.8,[1,.98,.94]],
  [132,7,19,4,.6,2.3,[1,1,1]],[-163,1.4,17,4,.6,2.8,[.93,.97,1]]
 ];
 for(let j=0;j<H;j++){
  const h=(j/H-.5)*180;
  const lum=h<0?.062+.30*min(1,-h/27):.027+.13*h/90;
  for(let i=0;i<W;i++){
   const k=4*(i+j*W),a=(i/W-.5)*360;
   let r=lum,g=lum,b=lum*1.04;
   for(const [A,B,bw,bh,s,p,c] of cards){
    const u=Math.abs((a-A+540)%360-180)-bw,v=Math.abs(h-B)-bh;
    const l=p*max(0,min(1,.5-max(u,v)/s));
    r+=l*c[0];g+=l*c[1];b+=l*c[2];
   }
   pixels[k]=r;pixels[k+1]=g;pixels[k+2]=b;pixels[k+3]=1;
  }
 }
 const tex=new T.DataTexture(pixels,W,H,T.RGBAFormat,T.FloatType);
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
 const gen=new T.PMREMGenerator(renderer),map=gen.fromEquirectangular(tex);
 tex.dispose();gen.dispose();
 scene.environment=map.texture;scene.environmentIntensity=1.02;
}
