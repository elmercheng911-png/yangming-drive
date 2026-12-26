// Zhongzheng Rd × Huanjin Rd. These are directional lane centres for
// navigation only. Do not apply another lane offset when following them.
export function curves(jinshan,coast){
 const {abs,hypot,min,max}=Math;
 const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const span=(a,b)=>hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
 const project=([x,y,z])=>{
  if(x<0)return [x,y,z]; // already registered in the coastal frame
  x-=5221.35576;z+=6800.70753;
  return [-9342.39717+.9991898*x+.00469866*z,y+.02717,-14449.39450-.00469504*x+.99996781*z];
 };
 // Signed metres from the actual centreline intersection. Increasing
 // station runs east on Zhongzheng and south on Huanjin.
 function road(g,index,t,mountain){
  const strip=[],start=index-55;
  for(let i=start;i<=index+55;i++){
   const p=mountain?project(g.route[i]):g.route[i];
   const d=mountain?max(.42,min(1.67,(g.widths[i]-5)*.47)):
    (g.laneOffset?.(i)??min(6.99,.38*g.widths[i]-.43));
   const prev=strip.at(-1);
   strip.push({p,d,s:prev?prev.s+span(prev.p,p):0});
  }
  const center=strip[55].s*(1-t)+strip[56].s*t;
  for(let i=1;i<strip.length-1;i++){
   const [x,,z]=strip[i-1].p,[u,,v]=strip[i+1].p,n=hypot(u-x,v-z);
   strip[i].dx=(z-v)/n;strip[i].dz=(u-x)/n;
  }
  return (s,dir,left)=>{
   const j=strip.findIndex(r=>r.s>center+s),a=strip[j-1],b=strip[j];
   // Use the inner lane for left turns, changing lanes over ~80 m.
   const f=max(0,min(1,(abs(s)-24)/84)),k=left&&!mountain?f*f*(3-2*f):1;
   function at({p:[x,y,z],dx,dz,d}){
    // Stay inside the outer lane at a tight right turn so the rear axle
    // and the long cruiser's footboards also clear the kerb.
    const a=max(0,min(1,(abs(s)-14)/48));
    // The west arm of the divided highway joins the branch 1.24 m
    // south of the projected centreline, tapering out before handover.
    const extra=left?0:(mountain?(dir<0?1.62:.38):1.18)*(1-a*a*(3-2*a));
    const u=dir*(2.84+(d-2.84)*k-extra);
    return [x+dx*u,y,z+dz*u];
   }
   return blend(at(a),at(b),(s+center-a.s)/(b.s-a.s));
  };
 }
 const j=road(jinshan,11835,.37543274,true),c=road(coast,9726,.52056165,false);
 // Use tangents measured on the offset lanes. The two left turns pass on
 // opposite sides of the centre and the two right turns hug their corners.
 function line(from,to,entry,exit,left){
  const before=u=>from(entry*(1-u/abs(entry)),-Math.sign(entry),left);
  const after=u=>to(exit*(1+u/abs(exit)),Math.sign(exit),left);
  const a=before(0),b=after(0),start=before(-2),end=after(2);
  const h=span(a,b)*.39;
  const u=blend(a,start,-h/span(a,start)),v=blend(b,end,-h/span(b,end));
  const pts=[];
  for(let s=abs(entry)-120;s<0;s++)pts.push(before(s));
  for(let i=0;i<48;i++){
   const t=i/48,r=blend(a,u,t),q=blend(u,v,t),p=blend(v,b,t);
   pts.push(blend(blend(r,q,t),blend(q,p,t),t));
  }
  for(let s=0;s<=120-abs(exit);s++)pts.push(after(s));
  const m=[0];
  for(let i=1;i<pts.length;i++)m.push(m[i-1]+span(pts[i-1],pts[i]));
  const length=m.at(-1),n=Math.round(length/2),path=[];
  for(let i=0,k=1;i<=n;i++){
   const s=length*(i/n);
   while(k<m.length-1&&m[k]<s)k++;
   path.push(blend(pts[k-1],pts[k],(s-m[k-1])/(m[k]-m[k-1])));
  }
  return path;
 }
 return {mountainHead:line(j,c,-15,10,false),mountainWest:line(j,c,-12,-16,true),
         westMountain:line(c,j,-9,-14,false),headMountain:line(c,j,16,-12,true)};
}
