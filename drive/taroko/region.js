// East Taiwan. Metres in EPSG:3826, origin 310000 E 2680000 N, south positive.
import {roadData} from '../coast/region.js';
import {landscape} from '../coast/land.js';
import {highway} from '../coast/highway.js';
import {town} from '../coast/town.js';
import {signs} from './signs.js';
import {riverScene} from './river.js';
import {roadside} from './edges.js';
import {landmarks} from './landmarks.js';
import {jinwen} from './jinwen.js';
import {notchTrail} from './oldwalk.js';
import {mineralGLSL} from './marble.js';
import {setupVistas} from './vistas.js';
import {loadLiwu} from './flora.js';
import {gorge} from './gorge.js';

async function read(name){
 const res=await fetch('taroko/'+name);
 if(!res.ok)throw Error('花蓮 → 天祥 '+name+' '+res.status);
 return name.endsWith('.json')?res.json():res.arrayBuffer();
}
export function tarokoData(data,buf){
 const g=roadData(data,buf);
 g.id='taroko';g.taroko=true;
 g.roads[0].name='台 9 線・台 8 線';
 g.district=i=>g.wards.findLast(p=>p[0]<=g.mileage[i]+.01)?.[1]||'花蓮';
 for(const p of g.spawns)p.area=g.district(p.index);
 g.callouts=[[0,422,397,'花蓮車站'],[3,462,311,'北埔'],[6,489,220,'新城'],[8,486,128,'中橫牌樓'],[10,373,41,'寧安橋'],[14,239,155,'燕子口'],[17,194,32,'慈母橋']];
 g.roadside=roadside;
 g.setupVistas=setupVistas;
 return g;
}
export async function load(){
 const [data,buf,terr,plants,mask,lots,river,banks]=await Promise.all(['roads.json','track.bin','terrain.bin','trees.bin','atlas.bin','lots.json','river.json','banks.bin'].map(read));
 const g=tarokoData(data,buf),map=new Uint8Array(mask);
 g.river=river;g.lots=lots;g.miyagiBuildings=lots.map(([x,z,r])=>[x,z,1.5*r,1.5*r,0]);
 g.atlasHeight=(x,z)=>{const i=Math.round(x/88)+512,j=Math.round(z/64)+512;return i<0||j<0||i>1023||j>1023?0:map[i+j*1024]**2/35};
 const [t]=await Promise.all([landscape(g,terr,null,new Int16Array(plants)),loadLiwu(g)]);
 g.createSea=U=>riverScene(g,U);
 Object.assign(g,{height:t.height,landHeight:t.earth,earth:t.earth,terrain:t.terrain});
 const bank=t.terrain.getAttribute('bankCoord');
 if(banks.byteLength!==bank.array.byteLength)throw Error('立霧溪地形版本不符');
 bank.array.set(new Uint8Array(banks));
 notchTrail(g);
 g.mineralGLSL=mineralGLSL;
 g.scenery={highway,populate(group,geo,world,U){
  const land=t.populate(group,U),homes=town(group,g,U),poles=signs(group,g,U,world.kit);
  const detail=landmarks(group,g,U),walls=gorge(group,g,U);jinwen(group,g,U);
  return (dt,cam,e,q)=>{land(dt,cam,e,q);walls(cam);homes?.(dt,cam,e,q);poles?.(dt,cam,e,q);detail?.(dt,cam,e,q)};
 }};
 return g;
}
