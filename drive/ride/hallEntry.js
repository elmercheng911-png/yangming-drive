// At Yangming Rd Sec. 2 the public route stays on HuShan Rd. Model the
// guarded driveway as a side entrance, not a public shortcut through the grounds.
import * as T from '../vendor/three.module.min.js';
const V=T.Vector3;
export function hallEntry(d,g){
 const arm=id=>g.network.west.arms.find(a=>a[3]===id)[5];
 const {piece,plaque,rod}=d;
 const lane=arm(330745384),other=arm(330745400);
 function pose(line,i){
  const p=new V(...line[i]),q=line[i+1],yaw=Math.atan2(p.x-q[0],p.z-q[2]);
  d.face(p,yaw);
 }
 pose(lane,lane.length-3);
 // Green entrance gate, patterned rail, concrete stone abutments.
 for(const k of [-1,1]){
  piece(0xb5b09a,k*3.76,.83,0,.98,2.49,1.43,'masonry');
  piece(0x7f7a6a,k*3.76,2.127,0,1.08,.175,1.55);
  piece(0x586e56,k*3.76,2.282,0,1.16,.11,1.64);
  piece(0x708e7d,k*3.76,2.374,0,.919,.099,1.36);
  for(const h of [.143,.91,1.108])piece(0x458477,k*1.76,h,0,3.48,.092,.119);
  for(let j=0;j<18;j++)piece(0x599d8d,k*(.081+.188*j),.59,0,.055,1.07,.065);
 }
 plaque(0,.814,.094,2.174,.668,'中 山 樓','#842c25','#ffe5bd');
 d.wall(0,0,7.96);
 // Gatehouse and the glazed green tiled coping.
 piece(0xd7d5b8,-5.87,.991,-1.312,2.8,2.953,3.25,'masonry');
 piece(0x25433c,-5.87,1.61,.328,2.26,1.16,.051);
 for(const k of [-1,0,1])piece(0x82907e,-5.87+k*.766,1.61,.38,.053,1.17,.064);
 piece(0xebdfba,-5.87,1.01,.419,2.5,.087,.24);
 for(const k of [-1,1])piece(0x357767,-5.87+k*.856,2.762,-1.311,1.857,.139,4.272,'box',0,0);
 piece(0x276d5d,-5.87,2.907,-1.31,2.83,.236,3.584);
 piece(0x467e69,-5.87,3.067,-1.31,2.146,.132,3.043);
 for(const k of [-1,1])for(let j=0;j<3;j++){
  const X=k*4.22,Z=j*4.04+2.54;
  piece(0x877d6d,X,.04,Z,.52,1.32,.52,'masonry');
  for(const y of [.099,.479])piece(0x508378,X,y,Z+2.01,.102,.106,4.1);
 }
 pose(lane,7);
 piece(0x7e7967,4.46,.173,.93,2.44,1.51,.865,'masonry');
 plaque(4.46,.536,1.387,2.16,.621,'中 山 樓','#bdac88','#692c22');
 pose(other,5);
 for(let k=-3;k<=3;k++)piece(0xf1edda,k*.899,.062,0,.464,.039,2.73);
 // White signal post and red hydrant next to the Xinyuan St crosswalk.
 piece(0xe7e2cf,-3.78,2.183,0,.117,5.84,.117,'round');
 piece(0xf4eddb,-2.346,4.928,0,2.96,.105,.106);
 piece(0x3d6653,-1.344,4.649,0,1.41,.54,.387);
 for(let k=-1;k<=1;k++)piece(k===-1?0xe64725:0x233833,-1.344+k*.416,4.641,.212,.331,.096,.331,'round',1.571);
 piece(0xba3c26,-3.96,.376,1.879,.242,.889,.242,'round');
 piece(0xbd3b27,-3.96,.842,1.879,.264,.219,.264,'orb');
 piece(0x7c4139,-3.96,.594,1.879,.513,.161,.164);
}
