import {seeded} from './batch.js';
const {sin,cos,round,abs,PI,hypot}=Math;
// Additional trees use exactly the same wind, rain, sunlight and LOD path
// as the coast. The slope behind the torii is planted in irregular rows.
export function gardens(g){
 const out=[],random=seeded(231889),h=g.route.at(-1)[1];
 const paths=new Map(),key=(a,b)=>a*8192+b;
 function protect(line,width,main){
  for(let i=1;i<line.length;i++){
   const [x,y,z]=line[i-1],[X,Y,Z]=line[i],dx=X-x,dz=Z-z;
   const w=main?Math.max(width[i-1],width[i])*.5:width*.5;
   const seg={x,z,dx,dz,d:Math.max(.001,dx*dx+dz*dz),w};
   for(let a=Math.floor((Math.min(x,X)-w-3)/18);a<=Math.floor((Math.max(x,X)+w+3)/18);a++)
    for(let b=Math.floor((Math.min(z,Z)-w-3)/18);b<=Math.floor((Math.max(z,Z)+w+3)/18);b++){
     const k=key(a,b);if(!paths.has(k))paths.set(k,[]);paths.get(k).push(seg);
    }
  }
 }
 protect(g.route,g.widths,true);for(const b of g.branches)protect(b.points,b.width,false);
 function tree(x,z,t,y=g.height(x,z)){
  if(y<.04||!Number.isFinite(y))return;
  const roads=paths.get(key(Math.floor(x/18),Math.floor(z/18)))||[];
  for(const r of roads){
   const a=x-r.x,b=z-r.z,u=Math.min(1,Math.max(0,(a*r.dx+b*r.dz)/r.d));
   if((a-u*r.dx)**2+(b-u*r.dz)**2<(r.w+(t===2||t===6||t===7?2.9:1.5))**2)return;
  }
  out.push(round(x*4),round(y*50),round(z*4),t);
 }
 function clump(x,z,size,count){
  for(let i=0;i<count;i++){
   const a=random()*PI*2,r=size*random();
   tree(x+cos(a)*r,z+sin(a)*r,random()<.36?3:random()<.74?4:5);
  }
 }
 const C=cos(.4),S=sin(.4);
 function altar(x,z,t,y){tree(-434.3+C*x-S*z,5924.2+S*x+C*z,t,y)}
 for(let i=0;i<36;i++){
  const x=-21+40*random(),z=7+random()*16;
  if(abs(x+4.7)<2.1&&z<16)continue;
  altar(x,z,6,h+5+random()*5);
 }
 for(let i of [-13,-9,-7,-2.7,5.1,8,10,11]){
  altar(i,4+random()*2,6,h+.4);
 }
 for(let i=0;i<72;i++){
  const x=-20+38*random();
  if(abs(x+4.7)<1.82)continue;
  altar(x,random()*4,3,h+.035);
  altar(x,5+random()*3,2,h+3+random()*3);
 }
 for(let i=0;i<14;i++){
  const x=-456+i*.95,z=5867+i*1.65;
  tree(x,z,i%2===0?2:7);clump(x,z,2.5,4);
 }
 for(let i=0;i<14;i++)clump(-398.8+random()*1.26,5855+i*3.03,1.05,6);
 for(let i=0;i<18;i++)clump(-444+i*1.42,5866-i*.15,1.36,3);
 for(let i=0;i<40;i++){
  const x=-381+random()*15,z=5874+random()*47;
  if(x<-377&&z>5880)continue;
  clump(x,z,1.28,3);
 }
 for(let i=0;i<65;i++){
  const x=384+random()*152,z=-6034+random()*48;
  tree(x,z,2);clump(x,z,2.11,4);
 }
 for(let j=0;j<2;j++)for(let i=0;i<13;i++){
  const x=476+i*8.62,z=-5903-(x-476)*.306-j*16;
  if(x<510)continue;
  if(i%3===0)tree(x,z,2);
  clump(x,z,1.5,5);
 }
 for(let i=0;i<7;i++){
  const x=682+7.5*i,z=-5963-2.68*i;
  tree(x,z,2);clump(x,z,2.44,4);
 }
 for(let i=0;i<12;i++){
  const x=742+4.12*i,z=-5980.2-1.55*i;
  clump(x,z,1.07,7);
 }
 for(let i=0;i<25;i++){
  const x=486+4.07*i,z=-5907-1.26*i;
  clump(x,z,1.92,5);
 }
 // Keep sight triangles at the first intersection open. Short clumps
 // punctuate the paved strips rather than forming a continuous hedge.
 for(let i=8;i<92;i+=2){
  const [x,y,z]=g.route[i],a=g.route[i-1],b=g.route[i+1],dx=b[0]-a[0],dz=b[2]-a[2];
  if(i>=32&&i<=60||i===22||i===30)continue;
  const offset=(8.9+random()*2.5)/hypot(dx,dz);
  clump(x-dz*offset,z+dx*offset,.74,3);
  if(i<28)clump(x+dz*offset,z-dx*offset,1,5);
 }
 // Garden trees and street-edge shrubs at the settlement margins.
 for(const [x,z,w,dep,a,kind,station,gap] of g.miyagiBuildings){
  if(kind===2||gap>43||gap<11||station<750||station>25100||random()<.27)continue;
  const u=(random()<.5?.44:-.44)*w,v=dep/2+2.02;
  const xx=x+u*cos(a)-v*sin(a),zz=z+u*sin(a)+v*cos(a);
  if(g.branches.some(b=>b.points.some(p=>(p[0]-xx)**2+(p[2]-zz)**2<(b.width*.5+3)**2)))continue;
  clump(xx,zz,1.31,4);
  if(random()<.74)tree(xx,zz,random()<.42?7:2);
 }
 for(const [x,z] of [[724,-3990],[740,-3967],[746,-3945],[759,-3920],[761,-3915],[753,-3940]]){
  tree(x,z,6);clump(x,z,2.24,8);
 }
 g.extraPlantSites=Int16Array.from(out);
}
