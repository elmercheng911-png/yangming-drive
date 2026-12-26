// Heights in metres. Grid resampled from the MOI 20 m DTM, not imagery.
import {heights} from './ridgeData.js';
import route from './xiaoyouRoad.js';
const clamp=t=>Math.min(1,Math.max(0,t)),mix=(a,b,t)=>a+(b-a)*clamp(t);
const fade=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const {sin,cos,abs,floor,min,max,hypot}=Math;
export const terrace=x=>x<-3576.125?726.409+.075*(x+3576.125):726.409+.037*(x+3576.125);
// Forest paths along former highway, including the short bridge across the stream.
export const track=[[-3557,727.30,-1735.4],[-3548,727.63,-1736.1],[-3540,727.9,-1739.4],[-3534,728.2,-1745],[-3528,728.41,-1755],[-3525,728.68,-1773],[-3527,728.81,-1780],[-3534,728.98,-1790],[-3553,729.32,-1812],[-3584,729.85,-1837],[-3592,730.1,-1845]];
export const access=route.arms.find(a=>a[3]===230730599)[5];
export function ventZone(x,z){return x>-3410&&x< -3180&&z> -1785&&z< -1580}
export function detail(x,z,L){
 const pad=min(100,L*.6);
 if(x> -4033-pad&&x< -3984+pad&&z> -854-pad&&z< -786+pad)return L>1.42;
 if(x> -3090-pad&&x< -3025+pad&&z> -2294-pad&&z< -2230+pad)return L>1.52;
 if(x< -4110-pad||x> -2440+pad||z< -2440-pad||z> -1160+pad)return false;
 if(x> -3730-pad&&x< -3506+pad&&z> -1860-pad&&z< -1684+pad)return L>1.9;
 if(x> -3422-pad&&x< -3172+pad&&z> -1800-pad&&z< -1560+pad)return L>3.15;
 return L>18;
}
export function volcanicHeight(x,z,h){
 const edge=min(x+4110,-2440-x,z+2440,-1160-z);
 if(edge<=0)return h;
 const X=(x+4110)*.1,Z=(z+2440)*.1,i=floor(X),j=floor(Z),k=j*168+i;
 let y=mix(mix(heights[k],heights[k+1],X-i),mix(heights[k+168],heights[k+169],X-i),Z-j)*.1;
 if(ventZone(x,z)){
  // Two scarps and discontinuous ribs, diminishing into a loose fan below.
  const t=fade(min(x+3410,-3180-x,z+1785,-1580-z),0,22);
  const escarpment=fade(y,775,827)*(1-fade(y,864,902));
  const facets=sin(x*.32+z*.14)+.57*sin(1.61*x-.24*z)+.88*cos(.55*z+.83*x);
  const lip=sin(z*.22+x*.075)*2.27+sin(z*.46-x*.21);
  y+=t*escarpment*(facets*1.32+5.2*(fade(y+lip,836,844)-fade(y,845,866))+
   3.6*(fade(y-lip,804,809)-fade(y,812,825))-.94*abs(sin(z*.37)));
 }else y+=.48*sin(x*.121+z*.106)*sin(z*.19);
 return mix(h,y,fade(edge,0,120));
}
function trailGap(x,z){
 let best=1e5,level=0;
 for(let i=1;i<track.length;i++){
  const [a,b,c]=track[i-1],[u,v,w]=track[i],dx=u-a,dz=w-c;
  const t=clamp(((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz));
  const d=(x-a-t*dx)**2+(z-c-t*dz)**2;
  if(d<best){best=d;level=mix(b,v,t)}
 }
 return [Math.sqrt(best),level];
}
export function picnic(x,z,y,mesh){
 if(mesh&&x> -4033&&x< -3984&&z> -854&&z< -786){
  const a=x+4007.91,b=z+807.62;
  const d=.779*a-.627*b,s=-.627*a-.779*b;
  const weight=fade(min(17-d,22-s,s+15),0,5)*fade(d,4.1,6.1);
  const pad=650.44+.033*s+.17*max(0,d-9.4);
  return mix(y,min(y,pad),weight);
 }
 if(x< -3665||x> -3507||z< -1858||z> -1691)return y;
 const [gap,level]=trailGap(x,z);
 const grove=fade(min(x+3607,-3539-x,z+1760,-1719-z),0,11);
 const apron=fade(min(x+3640,-3540-x,z+1749,(-1699-z)*.34),0,9);
 const patch=max(grove,apron);
 if(patch>0){
  let h=terrace(x);
  if(x< -3576.125){
   const i=max(1,min(access.length-1,floor((x+3648)/1.844)+1));
   const a=access[i-1],b=access[i];h=mix(a[1],b[1],(x-a[0])/(b[0]-a[0]));
  }
  const verge=fade(-z,1735,1742);
  const lawn=mix(h,h+.10+sin(x*.21)*.052,verge);
  y=mix(y,lawn-(mesh?.125:.015),patch);
 }
 if(gap<7){
  const bridge=x> -3530&&z< -1754&&z> -1775;
  const below=bridge?min(level-.54,y):level-.13;
  y=mix(y,below,1-fade(gap,1.7,6.99));
 }
 return y;
}
const clearings=[[-3593.34,-2113.64,7],[-3730.32,-2183.97,5.8],[-3344,-2222,10],[-3314.5,-2284.7,6],[-3372,-2200.5,5.8],[-3127,-2264,6],[-3049.5,-2268.5,6]];
export function reserve(x,z){
 if(x< -3740||x> -3020||z< -2330||z> -1685)return false;
 if(z< -2050)return clearings.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r);
 return x> -3645&&x< -3507&&z> -1858&&((x> -3599&&x< -3533&&z> -1758&&z< -1719)||trailGap(x,z)[0]<2.5);
}
