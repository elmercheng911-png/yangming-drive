import * as T from '../../vendor/three.module.min.js';
export function roadline(g){
 const s=g.stations,r=g.route,w=g.widths,n=s.length-1;
 function index(m){
  let i=0,j=n;
  while(i+1<j){const k=(i+j)>>1;if(m<s[k])j=k;else i=k}
  return i;
 }
 function at(m,d=0,h=0){
  const i=index(m),t=Math.max(0,Math.min(1,(m-s[i])/(s[i+1]-s[i]))),p=r[i],q=r[i+1];
  const a=r[Math.max(0,i-1)],b=r[Math.min(n,i+2)];
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)||1;
  return new T.Vector3(p[0]+(q[0]-p[0])*t-dz*d/len,p[1]+(q[1]-p[1])*t+h,p[2]+(q[2]-p[2])*t+dx*d/len);
 }
 const half=m=>{const i=index(m);return .5*T.MathUtils.lerp(w[i],w[i+1],(m-s[i])/(s[i+1]-s[i]))};
 const tunnel=m=>g.tunnels.find(b=>m>=s[b.start]-3&&m<=s[b.end]+3);
 const bridge=m=>g.bridges.find(b=>m>=s[b.start]&&m<=s[b.end]);
 const open=m=>g.turns.some(t=>Math.abs(m-t.m)<19);
 const walls=[];
 for(let side of [-1,1]){
  for(let i=0;i<n;i++){
   let m=s[i];
   if(open(m)||m>s[n]-43||side<0&&m>2697&&m<2763)continue;
   const dist=m>25428?13:8.2;
   if(g.branches.some(b=>Math.abs(m-s[b.index])<dist))continue;
   const a=at(m,side*(w[i]*.5+.16)),b=at(s[i+1],side*(w[i+1]*.5+.16));
   if(!bridge(m)&&!tunnel(m)&&m>25428)continue;
   walls.push([a.x,a.z,b.x,b.z]);
  }
 }
 return {at,half,index,tunnel,bridge,open,walls,end:s[n]};
}
