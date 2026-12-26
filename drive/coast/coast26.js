// North-east Coast, metres from Guandu along the 3D road alignment.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';

// Continuous arched side openings with soffits, end faces and a shadowed
// inner edge. The gallery follows the curved road in both plan and grade.
export function gallery(group,kit,start,end,beam){
 const {at,half}=kit;
 const N=Math.round((end-start)/5.34),pitch=(end-start)/N;
 const pos=[],rgb=[],idx=[];
 function face(a,b,c,d,shade){
  const j=pos.length/3;
  for(const p of [a,b,c,d]){pos.push(p.x,p.y,p.z);rgb.push(shade,shade*.953,shade*.875)}
  idx.push(j,j+1,j+2,j,j+2,j+3);
 }
 const right=m=>half(m)+.29;
 const bulb=new T.MeshBasicMaterial({color:new T.Color(3.8,2.02,.77)});
 const box=new T.BoxGeometry(.214,.109,.78);
 for(let k=0;k<N;k++){
  const a=start+k*pitch,b=a+pitch,r=right(a),R=right(b);
  beam(at(a,0,6.57),at(b,0,6.57),2*r+2.08,.8,0x827e72);
  beam(at(a,r+.39,2.97),at(b,R+.39,2.97),1.13,6.87,0x99988e);
  beam(at(a,r-.29,.083),at(b,R-.29,.083),1.11,.28,0x777671);
  beam(at(a,-r,.16),at(b,-R,.16),1.14,.55,0xaba99b);
  beam(at(a,-r,2.15),at(a,-r,-.36),1.06,1.26,0x989589);
  for(const side of [-1,1]){
   beam(at(a,3.54*side,6.02),at(b,3.54*side,6.02),.134,.15,0x393731);
   beam(at(a,4.16*side,6.07),at(b,4.16*side,6.07),.064,.084,0x393731);
  }
  beam(at(a,-r,6.045),at(a,r,6.045),.102,.174,0x5b574f);
  for(const y of [1.68,3.24,4.86])beam(at(a,r-.189,y),at(b,R-.189,y),.017,.023,0x696862);
  beam(at(a,r-.193,.2),at(a,r-.193,6.11),.022,.025,0x67655f);
  if(k%2===1){
   const led=new T.Mesh(box,bulb);led.position.copy(at(a,3.54,5.892));led.lookAt(at(b,3.54,5.892));group.add(led);
  }
  function profile(m,h){
   const s=-right(m);
   return [at(m,s-.53,h),at(m,s+.53,h),at(m,s-.53,6.28),at(m,s+.53,6.28)];
  }
  let prev=profile(a,2.05);
  function extend(m,y){
   const q=profile(m,y);
   face(prev[0],q[0],q[2],prev[2],.33);
   face(prev[1],q[1],q[3],prev[3],.29);
   face(prev[0],q[0],q[1],prev[1],.19);
   prev=q;
  }
  extend(a+.47,2.05);extend(a+.47,3.27);
  const steps=mobile?8:16;
  for(let i=1;i<=steps;i++){
   const theta=i*Math.PI/steps;
   extend(a+pitch*.5-(pitch*.5-.47)*Math.cos(theta),3.27+2.13*Math.sin(theta));
  }
  extend(b-.47,2.05);extend(b,2.05);
 }
 for(let m=start+1.27;m<end-.6;m+=2.62){
  for(const [lo,hi,w,c] of [[.045,.092,.21,0x494139],[.08,.66,.079,0xd59019],[.44,.495,.087,0xffefd0],[.56,.615,.087,0xffefd0]])
   beam(at(m,0,lo),at(m,0,hi),w,w,c);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.91,vertexColors:true}));
 mesh.name='南雅明隧道・海側連拱';mesh.receiveShadow=true;mesh.castShadow=!mobile;group.add(mesh);
}
