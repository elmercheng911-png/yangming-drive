import {Vector3} from '../vendor/three.module.min.js';
import {branchDistance} from './branch-space.js';

// Transverse paving strips, setbacks in metres from the kerb. Keep dropped
// entrances flush and trim each tile at the side street instead of putting
// an uninterrupted plane across driveways.
export function shopWalks(district,at,g,scooter){
 district('格致路 · 路側鋪面及斜停機車',d=>{
  const stretches=[
   [2470,2497,1,3],[4959,5015,1,3],[5283,5326,1,4],
   [6448,6508,-1,3],[6512,6551,1,5],[6555,6604,1,3],
   [8508,8601,-1,5],[8558,8679,1,6],[8601,8683,-1,4],
   [8683,8853,-1,7],[8679,8764,1,9],[8764,8848,1,6]
  ];
  function pt(s,k,m){
   const q=at(s),p=q.side(k*(q.edge+m));
   p.y=Math.max(p.y+.113,g.height(p.x,p.z)+.064);
   return p;
  }
  d.face(new Vector3(),0);
  for(const [a,b,k,w] of stretches){
   const n=Math.ceil((b-a)/1.25);
   let left=Array.from({length:w+1},(_,j)=>pt(a,k,.065+j));
   for(let i=1;i<=n;i++){
    const end=a+(b-a)*i/n;
    const right=Array.from({length:w+1},(_,j)=>pt(end,k,.065+j));
    for(let j=0;j<w;j++){
     const p=[left[j],right[j],right[j+1],left[j+1]];
     if(p.some(v=>branchDistance(v.x,v.z,false,true)<.035))continue;
     if(Math.max(...p.map(v=>v.y))-Math.min(...p.map(v=>v.y))>.42)continue;
     const tint=(i*7+j*17+(i*j)%11)%6;
     d.tile(...p,[0x928e86,0x94928c,0x86857f,0x97948e,0x8d8b84,0x898780][tint]);
     if(j===0||i%3===0){
      const a=p[0].clone(),b=p[3].clone();a.y+=.004;b.y+=.004;
      d.tile(a,b,b.clone().lerp(p[2],.014),a.clone().lerp(p[1],.014),0x636259);
     }
    }
    left=right;
   }
  }
  for(const [s,k,n,gap] of [[6524,1,3,1.49],[8638,1,3,1.29],[8660,1,4,1.32],[8713,1,2,1.52],[8740,1,5,1.37],[8764,-1,4,1.4],[8783,1,4,1.34],[8810,-1,3,1.52]]){
   for(let j=0;j<n;j++){
    const m=s+j*gap,q=at(m),p=pt(m,k,1.33);
    if(branchDistance(p.x,p.z,true,true)<1.56||p.y-q.p.y>.31)continue;
    const site={edge:q.edge,side:()=>p.clone(),yaw:q.yaw+k*(.37+.12*Math.cos(j))};
    scooter(d,site,k,s+j);
   }
  }
 });
}
