// Taipei connection. Same metre frame, binary track, world and scene callbacks as Route 2.
import * as T from '../vendor/three.module.min.js';
import {roadData as coastData} from './region.js';
import {landscape} from './land.js';
import {town} from './town.js';
import {highway as coastHighway,alignment as coastAlignment} from './highway.js';
import {signs} from './tpe/plates.js';
import {trialSpawn} from '../ride/helmetTrial.js';

const wards=[[0,'士林・故宮'],[1130,'士林・至善路'],[1630,'士林・福林路'],[2150,'士林・中正路'],[2820,'士林・福林橋'],[3360,'士林・福國路'],[4080,'北投・文林北路'],[5200,'北投・承德路'],[6880,'北投・大度路'],[9610,'北投・關渡'],[11000,'淡水・民權路']];
async function read(file){
 const r=await fetch('coast/'+file);
 if(!r.ok)throw Error('關渡連絡道 '+file+' '+r.status);
 return file.endsWith('.json')?r.json():r.arrayBuffer();
}
export function roadData(data,buf){
 const g=coastData(data,buf);
 g.id='tpe';g.tpe=true;g.coast=true;
 g.roads[0].name='至善路・大度路';
 g.district=i=>wards.findLast(a=>a[0]<=(g.mileage[i]??0))[1];
 const lane=g.laneOffset;
 // Preserve the mountain scene's exact rider offset through the first boundary.
 g.laneOffset=i=>{
  if(i>=760)return lane(i);
  const t=Math.max(0,(i-g.palaceIndex)/(760-g.palaceIndex));
  return (1-t)*Math.min(1.67,Math.max(.42,(g.widths[i]-5)*.47))+t*lane(i);
 };
 g.spawns=g.stops.map(([index,name])=>({name,index,area:g.district(index),...trialSpawn(g,g.stations,g.stations[index])}));
 g.callouts=[[1,238,232,'故宮'],[4,160,252,'北投'],[7,120,178,'關渡']];
 return g;
}
// Keep the gaps at the large junctions clear where the two carriageways diverge.
function clearJunctions(g,kit){
 const turns=g.turns.map(t=>g.route[t.index]);
 kit.walls=kit.walls.filter(([x,z,X,Z])=>!turns.some(([a,,b])=>Math.hypot((x+X)*.5-a,(z+Z)*.5-b)<22));
 return kit;
}
export function alignment(g){return clearJunctions(g,coastAlignment(g))}
export function highway(group,g,U){
 const world=coastHighway(group,g,U);
 world.barriers=clearJunctions(g,world.kit).walls;
 return world;
}
export async function load(){
 const [data,track,raw,forest,mask,lots]=await Promise.all(['tpe/roads.json','tpe/track.bin','tpe/terrain.bin','tpe/trees.bin','atlas.bin','tpe/lots.json'].map(read));
 const g=roadData(data,track);
 g.lots=lots;
 g.miyagiBuildings=lots.map(([x,z,r])=>[x,z,r*1.65,r*1.65,0]);
 const map=new Uint8Array(mask);
 g.atlasHeight=(x,z)=>{const i=Math.round(x/88)+512,j=Math.round(z/64)+512;return i<0||j<0||i>1023||j>1023?0:map[i+j*1024]**2/35};
 const t=await landscape(g,raw,null,new Int16Array(forest));
 // Inland floodplain. Do not apply the coast's breaker field or shore mask here.
 g.createSea=()=>{const obj=new T.Group();obj.userData.update=()=>{};return obj};
 Object.assign(g,{height:t.height,earth:t.earth,terrain:t.terrain});
 g.scenery={highway,populate(group,geo,world,U){
  const land=t.populate(group,U),homes=town(group,g,U),poles=signs(group,g,U,world.kit);
  return (dt,cam,e,q)=>{land(dt,cam,e,q);homes?.(dt,cam,e,q);poles?.(dt,cam,e,q)};
 }};
 return g;
}
