import {westBuildings} from '../ride/westBuildings.js';
import {hallEntry} from '../ride/hallEntry.js';
import {eastRoad} from '../ride/eastScene.js';
import eastTown from '../ride/eastTown.js';
export {eastRoad};
import {vapour} from '../ride/geothermal.js';
import {linkEast} from '../ride/network.js';
import {openEdge} from '../ride/junctions.js';
import {branchDistance} from '../ride/branch-space.js';
import * as T from '../vendor/three.module.min.js';
import {populateForest} from '../ride/forest.js';
import {buildStudy,prepareSurvey} from '../ride/survey.js';
export {prepareSurvey};
import {landmarks} from './landmarks.js';
import {town} from './town.js';
import {verges} from '../ride/verges.js';
import {bankSign,tieSlopes} from '../ride/yangjinBank.js';
import {visibility} from './visibility.js';
import {mobile} from '../mobile.js';
import {districtDetails} from './districtDetails.js';

const {min,max,abs,floor}=Math;
const V=T.Vector3;
const translations={
 '至善路二段113巷':'Zhishan Rd. Ln. 113','至善路二段':'Zhishan Rd.','復興橋':'Fuxing Bridge',
 '菁山路':'Jingshan Rd.','菁山路101巷':'Jingshan Rd. Ln. 101','中湖戰備道路':'Zhonghu Rd.',
 '竹子湖路':'Zhuzihu Rd.','中正路':'Zhongzheng Rd.','金包里街':'Jinbaoli St.'
};
// Called inside the existing road builder to reuse its weathered materials,
// batched geometry, night lights and collision system.
export function roadside(ctx){
 const {g,i,p,a,phase,prev,hw,off,dir,side,post,beam,piece,sign,barriers,lamps,bulb,metal,cats}=ctx;
 if(phase<58&&i%6===2)for(const k of [-1,1])lamps.push(off(5.02*k,3.05));
 if(i>=g.route.length-40&&i%6===0)lamps.push(off(0,4.9));
 if(phase<935||i>=g.route.length-47)return;
 const bridge=g.bridges.some(([start,end])=>i>start&&i<=end);
 const built=phase<3050||phase>30150||phase>7260&&phase<10090;
 const curve=dir.x*prev.dir.z-dir.z*prev.dir.x;
 const lift=(pt,h)=>new V(pt.x,pt.y+h,pt.z);
 if(phase>18029.2&&phase<19269.2){
  for(const k of [-1,1]){if(openEdge(prev,off,k,hw))continue;const a=prev.off(k*prev.hw),b=off(k*hw);barriers.push([a.x,a.z,b.x,b.z])}
  return;
 }
 verges(ctx,bridge,built,curve);
 if(i%3===0&&hw>3.88&&phase>=1990&&phase<32490&&!(phase>8850&&phase<9520))piece(off(0,.04),[.108,.028,.1],0,0xffbf55,cats);
 if(!bridge&&abs(phase-15606)>12&&i%(built?14:22)===0&&abs(i-g.spawns[3].index-13)>5&&
    !openEdge(prev,off,1,hw)&&!(g.controls||[]).some(t=>t.signal&&abs(t.s-phase)<12)){
  const x=hw+.39;
  post(off(x,-1),8.12,.123,0x777d7e,metal);
  post(off(x,-.42),1.62,.198,0x2f302d,metal);
  for(let j=0;j<3;j++)post(off(x,.22+j*.36),.18,.205,0xe8a526);
  beam(off(x,6.1),off(x-.73,7.23),.088,.09,0x858888,metal,true);
  beam(off(x-.73,7.23),off(x-2.22,7.46),.082,.087,0x858888,metal,true);
  const rot=Math.atan2(-side.z,side.x);
  piece(off(x-2.6,7.46),[.97,.14,.38],rot,0x515756,metal);
  piece(off(x-2.6,7.37),[.82,.054,.31],rot,0xffe2b2,bulb);
  lamps.push(off(x-2.6,7.19));
 }
 const verge=off(hw+.95);
 if(branchDistance(verge.x,verge.z,true)<1.2)return;
 const turn=g.turns.find(t=>t.index===i+14);
 const crossing=g.sections.find(t=>t.index===i+8&&t.name.endsWith('橋'));
 if(turn?.name==='金包里街'){
  // The awnings are low here. Carry the board over the approach lane.
  const arm=(x,h)=>off(x,h).addScaledVector(dir,.15);
  post(arm(hw+.32,-.42),6.43,.175,0x777d7e,metal);
  beam(arm(hw+.32,5.71),arm(.18,5.71),.134,.128,0x7d8382,metal);
  beam(arm(hw+.32,4.63),arm(hw-1.27,5.71),.085,.082,0x7d8382,metal);
  sign(off(1.97),dir,turn.arrow+'  '+turn.name,translations[turn.name],'green',3.52,1.28,4.86,true);
 }else if(turn)bankSign(ctx,1.02,turn.arrow+'  '+turn.name,translations[turn.name],'green',3.65,1.43,2.05);
 else if(crossing)bankSign(ctx,.94,crossing.name,'','green',2.4,1,1.88);
 else if(i%369===0&&g.sections.findLast(s=>s.index<=i).ref==='2甲'){
  bankSign(ctx,.43,'2甲','','shield',.86,.78,1.35);
 }else if(i%743===0&&i>800&&abs(phase-14078)>40){
  const km=((phase>19269.2?g.stations.at(-1)-phase:(g.route.length-1-i)*2.705)/1000).toFixed(1);
  bankSign(ctx,.95,'金山老街  ↑','Jinshan   '+km+' km','green',3.1,1.39,2.18);
 }
 if(i===g.spawns[3].index+13)sign(off(hw+1.1),dir,'冷水坑','Lengshuikeng','park',3,1.27,1.7);
 if(i===g.spawns[2].index+4)sign(off(-hw-.48),dir,'菁山路','BUS  •  公車站','bus',1.14,.78,1.61);
 if(i===g.spawns[3].index+41)sign(off(hw+.48),dir,'冷水坑','BUS  •  公車站','bus',1.14,.78,1.61);
}

export function populate(scene,g,world,U){
 const places=landmarks(scene,g,U,world.barriers);
 const buildings=town(scene,g,U,world.barriers);
 const study=buildStudy(scene,g,world,U);
 linkEast(g,world);
 tieSlopes(scene,g,world,U);
 const steam=vapour(scene,g,U);
 const added=[];
 function district(name,draw){
  const d=g.makeDistrict(name);
  draw(d);added.push(d.flush());
 }
 westBuildings(district,g);
 district('陽明路 · 中山樓入口',d=>hallEntry(d,g));
 const eastern=eastTown(scene,g,U);
 const flora=populateForest(scene,g,world,U);
 const visible=g.terrain?visibility(g,world):null;
 const details=mobile?districtDetails(scene):null;
 return (dt,camera,env,q)=>{
  steam(dt,camera,env);visible?.(camera,env);
  for(const draw of added)draw(camera,env);
  eastern(camera,env);places(camera,env);buildings(camera,env);study(camera);flora(dt,camera,env,q);
  details?.(camera);
 };
}
