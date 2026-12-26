import {district,seeded} from './batch.js';
import {shrine} from './shrine.js';
import {shizugawa,market} from './shizugawa.js';
import {gardens} from './gardens.js';
const {min,max,abs,round,floor,hypot,sin,cos,atan2,PI}=Math;
const asphalt=0x85837a,metal=0x797e79,black=0x252726,iron=0x595c5a;
import {residence} from './residence.js';
import {kanyo} from './kanyo.js';
import {annexes} from './annexes.js';
export async function loadDetail(geo){
 const read=async name=>{
  const response=await fetch('miyagi/detail/'+name+'.json');
  if(!response.ok)throw Error('Miyagi '+name+' '+response.status);
  return response.json();
 };
 const [records,shapes]=await Promise.all([read('buildings'),read('footprints')]);
 if(records.length!==shapes.length)throw Error('Miyagi building index mismatch');
 geo.miyagiBuildings=records;
 geo.miyagiOutlines=shapes.map(r=>r[0]);
 geo.miyagiEaves=shapes.map(r=>r[1]);
 gardens(geo);
 return records;
}
function home(d,g,v,i){
 const [x,z,w]=v;
 if(x< -469&&x> -475&&z>5929&&z<5936)return;
 if(abs(x-746.57)<.25&&abs(z+3961.7)<.25)return;
 if(x>680&&x<749&&z<-6000&&z>-6180&&w>20)return market(d,g,v);
 if(abs(x-775)<2&&abs(z+3963)<2)return kanyo(d,g,v,g.miyagiOutlines[i]);
 if(hypot(x-116,z+5085)<2||hypot(x-4579,z+1826)<2||hypot(x-4709,z-3454)<2)return;
 residence(d,g,v,g.miyagiOutlines[i],g.miyagiEaves[i]);
}
function lines(d,g){
 const {begin,bar,at,put,choose,between}=d,pts=g.route;
 const skip=new Uint8Array(pts.length);
 for(const ob of [...g.tunnels,...g.bridges])skip.fill(1,max(0,ob.start-2),ob.end+3);
 const forbidden=g.branches.flatMap(b=>b.points.map(([x,y,z])=>[x,z,b.width*.5+2.7]));
 function clear(x,z){
  return !forbidden.some(([a,b,r])=>(a-x)**2+(b-z)**2<r*r);
 }
 const ways=[[872,2375,-1],[2470,3400,-1],[3760,5110,1],[5330,7170,1],[7530,14193,-1],[14270,15600,1],[15620,17630,-1],[17750,20560,1],[20600,21600,1],[22325,22880,1],[23300,25380,1],[25470,26620,1],[26660,26940,-1]];
 let j=0;
 for(const [start,end,side] of ways){
  let prev=null;
  for(let i=round(start/3.3);i<min(pts.length-2,end/3.3);i+=11){
   if(skip[i]){prev=null;continue}
   const poleIndex=i===7149?i+2:i;
   const [x,y,z]=pts[poleIndex],a=pts[poleIndex-2],b=pts[poleIndex+2],dx=b[0]-a[0],dz=b[2]-a[2];
   const t=atan2(dx,-dz),l=side*(g.widths[i]/2+1.26),u=x+l*cos(t),v=z+l*sin(t);
   if(!clear(u,v)||u>151&&u<162&&v<-1692&&v>-1702)continue;
   begin(u,y,v,t);j++;
   put(0x999890,0,4.05,0,.261,13.1,.261,'trunk');
   put(0x77746d,0,.36,0,.314,1.41,.314,'tube');
   choose(1);
   for(let axis of [9.78,8.41,6.34]){
    put(iron,0,axis,0,2.18,.077,.084);
    for(let k of [-1,1]){
     bar(metal,[0,axis-.48,0],[k*.86,axis,0],.042,'box');
     put(0xccd1be,k*.93,axis+.121,0,.122,.243,.122,'tube');
    }
    put(iron,0,axis-.07,0,.302,.087,.309,'tube');
   }
   if(j%5===0){
    put(iron,0,7,0,1.59,.13,.25);
    put(0x969a92,side*.54,7.559,0,.729,.98,.729,'metal');
    put(0x656d65,side*.54,8.05,0,.813,.065,.813,'tube');
   }
   if(j%4===0)for(let k=0;k<5;k++)put(k%2?0xf2c045:black,0,.51+k*.174,0,.316,.17,.316,'tube');
   const head=[[-.94,10.031],[.94,10.031],[0,10.52],[.65,8.43],[-.72,6.37],[.14,6.15]].map(([a,b])=>at(a,b,0));
   if(prev&&hypot(u-prev.x,v-prev.z)<57){
    for(let c=0;c<head.length;c++){
     const from=prev.head[c],to=head[c];let last=from;
     choose(c<3?0:1);
     for(let k=1;k<=5;k++){
      const t=k/5,next=from.map((a,i)=>a+(to[i]-a)*t);
      next[1]-=t*(1-t)*(c<3?2.15:3.85);
      between(black,last,next,c<3?.026:.043,'wire');last=next;
     }
    }
   }
   prev={x:u,z:v,head};
  }
 }
}
export function detail(group,geo,U){
 const d=district(group,U);
 geo.miyagiBuildings.forEach((rec,i)=>home(d,geo,rec,i));
 annexes(d,geo);lines(d,geo);shrine(group,geo,d);shizugawa(d,geo);
 return d.complete();
}
