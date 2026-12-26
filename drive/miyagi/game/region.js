import {landscape} from '../land/landscape.js';
import {sea,loadBreakers} from '../land/ocean.js';
import {farmBuildings} from './farm.js';
import {detail,loadDetail} from '../detail/detail.js';
import {highway} from './highway.js';
import {trialSpawn} from '../../ride/helmetTrial.js';
export {highway};

// Metres from Tōkamachi. Use locations before the turn/tunnel to give
// enough room to see the sign and get moving before a manoeuvre.
const stops=[
 [0,'志津川','十日町',48,39],
 [4210,'戶倉','戶倉分岔',44,138],
 [8580,'波傳谷','波傳谷',310,42],
 [12708,'志津川灣','海灣彎道',488,106],
 [14320,'神割崎','神割崎',513,204],
 [18620,'十三浜','金比羅橋',491,297],
 [21622,'十三浜','十三浜隧道',405,370],
 [24310,'北上川口','河口海岸',52,304]
];
export async function load(){
 const data=await (await fetch('miyagi/data.json')).json();
 const {route,widths,branches}=data;
 const stations=[0];
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i];
  stations.push(stations[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));
 }
 const g=Object.assign(data,{miyagi:true,jinshan:true,north:false,id:'miyagi',trail:0,
   parking:[],buildings:[],stations,lane:w=>-Math.min(1.74,Math.max(.65,(w-2.4)*.284)),
   roads:[{points:route,widths,kind:'primary',name:'国道398号',width:8.8},...branches]});
 const at=m=>Math.max(0,stations.findIndex(x=>x>=m));
 g.sections=[[0,'國道 45・398 號'],[4457,'國道 398 號'],[25426,'十三浜・神社入口'],[27079,'釣石神社停車場']].map(([m,name])=>({index:at(m),name}));
 g.spawns=stops.map(([m,area,name])=>{
  const index=at(m);
  return {name,area,index,...trialSpawn(g,stations,stations[index])};
 });
 g.callouts=stops.map(([m,area,name,x,z],i)=>[i,x,z,name]);
 const [terrain,breakers]=await Promise.all([landscape(g),loadBreakers()]);
 g.createSea=(U,bay)=>sea(U,bay,breakers);
 Object.assign(g,{height:terrain.height,terrain:terrain.terrain});
 await loadDetail(g);
 g.scenery={highway,populate(group,geo,world,U){
  const a=terrain.populate(group,U),b=detail(group,g,U);
  const farm=farmBuildings(group,g,U);
  return (dt,cam,e,q)=>{a?.(dt,cam,e,q);b?.(dt,cam,e,q);farm(dt,cam,e,q)};
 }};
 return g;
}
