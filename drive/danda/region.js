// Local metric coordinates, TWD97 TM2 121. Origin E264000 N2628000.
import {setupPark,layTrails} from './qicaiPark.js';
import {attachTrail} from './surface.js';
import {trailFX} from './trailFX.js';
import {dandaData} from './data.js';
import {landscape} from '../coast/land.js';
import {highway} from '../coast/highway.js';
import {town} from '../coast/town.js';
import {riverScene} from '../taroko/river.js';
import {lakes} from './lakes.js';
import {roadside} from './edges.js';
import {landmarks} from './landmarks.js';

async function read(name){
 const res=await fetch('danda/'+name);
 if(!res.ok)throw Error('丹大林道 '+name+' '+res.status);
 return name.endsWith('.json')?res.json():res.arrayBuffer();
}
export async function load(){
 const [data,buf,terr,plants,mask,lots,river,chips,canopy]=await Promise.all(['roads.json','track.bin','terrain.bin','trees.bin','atlas.bin','lots.json','river.json','chips.bin','canopy.bin'].map(read));
 const g=dandaData(data,buf),map=new Uint8Array(mask);
 g.canopyHeight=new Uint8Array(canopy);
 attachTrail(g,chips);
 g.roadside=roadside;g.river=river;g.lots=lots;g.miyagiBuildings=lots.map(([x,z,r])=>[x,z,1.5*r,1.5*r,0]);
 g.atlasHeight=(x,z)=>{const i=Math.round(x/88)+512,j=Math.round(z/64)+512;return i<0||j<0||i>1023||j>1023?0:map[i+j*1024]**2/16};
 setupPark(g);
 const t=await landscape(g,terr,null,new Int16Array(plants));
 g.createSea=U=>{const water=riverScene(g,U);lakes(water,g,U);return water};
 Object.assign(g,{height:t.height,landHeight:t.earth,earth:t.earth,terrain:t.terrain});
 g.scenery={highway,populate(group,geo,world,U){
  trailFX(group,g);
  const land=t.populate(group,U),homes=town(group,g,U),detail=landmarks(group,g,U);
  layTrails(group,g,U);
  return (dt,cam,e,q)=>{land(dt,cam,e,q);homes?.(dt,cam,e,q);detail?.(dt,cam,e,q)};
 }};
 return g;
}
