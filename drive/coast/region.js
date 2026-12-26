import {landscape} from './land.js';
import {curbScene} from './curb.js';
import {fillApproaches} from './approaches.js';
import {loadBreakers,sea} from './sea.js';
import {town} from './town.js';
import {applyEastTown} from './easttown.js';
import {eastmarks,tracksideTrees} from './eastmarks.js';
import {shoreCut} from './shoreRock.js';
import {dredge,moorings} from './ports.js';
import {qingyun} from './qingyun.js';
import {signs} from './signs.js';
import {highway} from './highway.js';
import {trialSpawn} from '../ride/helmetTrial.js';

const areas=[[0,'淡水・關渡'],[1100,'竹圍'],[3430,'淡金路'],[13240,'三芝'],[14700,'淺水灣'],[18700,'三芝'],[22230,'白沙灣'],[24220,'富貴角'],[25500,'老梅'],[27110,'石門'],[33300,'跳石海岸'],[38600,'金山'],[42700,'萬里・加投'],[44500,'野柳岔口'],[46700,'萬里'],[52200,'大武崙'],[55800,'基隆・安樂'],[60800,'基隆市區'],[62200,'基隆港'],[65300,'正濱'],[67800,'八斗子'],[70400,'深澳'],[73100,'瑞濱'],[75500,'水湳洞'],[79940,'南雅'],[83450,'鼻頭角'],[84600,'龍洞'],[87510,'和美'],[91000,'美艷山'],[93400,'澳底'],[97750,'福隆'],[102800,'香蘭'],[105930,'卯澳'],[107110,'馬崗・三貂角'],[113600,'石城'],[117780,'大里'],[121760,'大溪'],[127240,'梗枋'],[130320,'外澳'],[132680,'烏石港'],[134000,'頭城市區']];
async function read(file){
 const r=await fetch('coast/'+file);
 if(!r.ok)throw Error('台2線 '+file+' '+r.status);
 return file.endsWith('.json')?r.json():r.arrayBuffer();
}
export function roadData(data,buf){
 const n=new Uint32Array(buf,0,1)[0],v=new Float32Array(buf,4,n*6),coords=new Int32Array(buf,4+n*24);
 const route=[],stations=[0],widths=[],divider=[],mileage=[];
 for(let i=0;i<n;i++){
  const k=i*6;
  route.push([v[k],v[k+1],v[k+2]]);widths.push(v[k+3]);divider.push(v[k+4]);mileage.push(v[k+5]);
  if(i)stations.push(stations[i-1]+Math.hypot(v[k]-v[k-6],v[k+1]-v[k-5],v[k+2]-v[k-4]));
 }
 function locate(i,j){
  const k=Math.min(2*(i>>2),coords.length-4)+j;
  return (coords[k]+(coords[k+2]-coords[k])*(i-k*2+j*2)*.25)*1e-7;
 }
 const g=Object.assign(data,{coast:true,jinshan:true,north:false,id:'coast',trail:0,route,widths,stations,divider,mileage,locate,
  parking:[],buildings:[],district:i=>areas.findLast(a=>a[0]<=mileage[i])[1],
  roads:[{points:route,widths,kind:'primary',name:'台2線',width:11.6},...data.branches]});
 fillApproaches(g);
 // Aim between the dashed line and shoulder, then move in before lane reductions.
 const lanes=widths.map((w,i)=>{
  if(g.danda&&w<6.2)return Math.max(0,(w-4.1)*.54);
  if(mileage[i]>135267)return Math.min(4.64,2.03+Math.max(0,135318-mileage[i])*.053);
  const a=Math.max(0,Math.min(1,(w-12.6)/3.1)),single=w*.25-.40;
  return single+(Math.min(6.99,w*.38-.43)-single)*a*a*(3-2*a);
 });
 for(let i=1;i<n;i++)lanes[i]=Math.min(lanes[i],lanes[i-1]+.071*(stations[i]-stations[i-1]));
 for(let i=n-2;i>=0;i--)lanes[i]=Math.min(lanes[i],lanes[i+1]+.071*(stations[i+1]-stations[i]));
 g.laneOffset=i=>lanes[i];
 g.spawns=g.stops.map(([index,name])=>({name,area:g.district(index),index,...trialSpawn(g,stations,stations[index])}));
 g.callouts=[[0,72,219,'淡水'],[2,106,103,'白沙灣'],[3,204,24,'石門'],[5,224,143,'金山'],[7,309,224,'基隆'],[8,403,117,'水湳洞'],[10,547,162,'鼻頭'],[12,394,273,'福隆'],[13,551,301,'三貂角'],[15,331,354,'外澳']];
 return g;
}
export async function load(){
 const {landmarks}=await import('./landmarks.js');
 const [data,track,raw,forest,mask,bay,lots,east,ports]=await Promise.all([read('roads.json'),read('track.bin'),read('terrain.bin'),read('trees.bin'),read('atlas.bin'),loadBreakers(),read('lots.json'),read('easttown.json'),read('harbor26.json')]);
 const g=roadData(data,track);
 // The shipyard, Sandiao lighthouse and radar are modelled separately.
 g.lots=lots.filter(([x,z])=>Math.hypot(x-4606,z+7029)>15&&Math.hypot(x-28133,z-9013)>6&&Math.hypot(x-28047,z-9028)>6);
 applyEastTown(g,east);
 const avenue=qingyun(g);
 g.miyagiBuildings=g.lots.map(([x,z,r])=>[x,z,r*1.65,r*1.65,0]);
 const map=new Uint8Array(mask);
 g.atlasHeight=(x,z)=>{const i=Math.round(x/88)+512,j=Math.round(z/64)+512;return i<0||j<0||i>1023||j>1023?0:map[i+j*1024]**2/35};
 const dryLand=dredge(ports,raw,new Int16Array(forest),bay);
 // Same 32 m cells as the sheltered-water mask sampled in sea.js.
 g.inHarbor=(x,z)=>bay.shelter.image.data[Math.round(x/32)+1024+(Math.round(z/32)+1024)*2048]>0;
 const t=await landscape(g,raw,bay,tracksideTrees(g.clearBitou(dryLand)));
 g.fitBitou(t.terrain);
 g.createSea=(U,tex)=>sea(U,tex,null);
 Object.assign(g,{height:t.height,earth:t.earth,terrain:t.terrain});
 g.scenery={highway,populate(group,geo,world,U){
  avenue(group);
  // Keep parked vehicles clear of the new power poles and planted verges.
  const holes=(world.kit.curbClearance??world.kit.holes).slice();
  const land=t.populate(group,U,holes),homes=town(group,g,U),s=signs(group,g,U,world.kit),l=landmarks(group,g,U,world.kit);
  const rail=eastmarks(group,g,U,world.kit),rock=shoreCut(group,g,world.kit,U);
  const boats=moorings(group,g,U,ports),parked=curbScene(group,g,{...world.kit,holes});
  return (dt,cam,e,q)=>{land(dt,cam,e,q);homes?.(dt,cam,e,q);s?.(dt,cam,e,q);l?.(dt,cam,e,q);rail(cam);rock(cam);boats(cam);parked(cam)};
 }};
 return g;
}
