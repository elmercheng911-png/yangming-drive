// PHOTO2 z19, local east/south metres. Only invoked for the north scene.
import {addStructures,footprints} from './structures.js';
import {makeCover} from './cover.js';
import {addMarkings} from './markings.js';

// [roof outline, estimated height above low corner, roof colour]. The first
// rectangle has a shadow but no matched OSM feature. No use or text assigned.
const roofs=[
 [[[-1013,1612],[-1009.8,1612.5],[-1010.3,1616.3],[-1013.5,1615.8]],2.65,0xa29b8e],
 [[[-527.9,-145.4],[-528.8,-141.8],[-522.6,-140.3],[-521.8,-143.8]],3.7,0x81756a],
 [[[-192.6,-1049.9],[-193,-1046],[-186.2,-1045.4],[-185.9,-1049.3]],3.7,0x584c48],
 [[[-190,-1023.7],[-180.8,-1023.7],[-180.8,-1017.7],[-190,-1017.7]],4.3,0x938677]
];
// Bare shoulders and visible approaches. No change to tyre grip, elevation or routing.
const clearings=[
 [[[-1009,1621],[-1013.7,1617.3],[-1013,1611],[-1010.2,1606.6],[-1006.1,1603.4],
   [-995.7,1600],[-1004.5,1607.5],[-1007.5,1613.4]],0x98836a],
 [[[-1154.1,915],[-1163,915],[-1167,913],[-1162,911],[-1154.7,910]],0x94846f],
 [[[-1032,437],[-1031,434],[-1026,433],[-1014,436.5],[-1006,436],[-1000,435],
   [-992,429],[-988,424],[-983,418],[-979,414],[-976,407],[-972,403],[-969,404],
   [-974,414],[-980,422],[-988,431],[-993,435],[-1001,438.8],[-1014,440],
   [-1026,437.6]],0xb7a179],
 [[[-518.8,-154.8],[-516.3,-153.7],[-519,-147],[-520.5,-142.5],[-524,-143],
   [-523,-146],[-521,-147]],0x897b64],
 [[[405.5,-1425.8],[406,-1429],[408,-1432.5],[408,-1424],[405,-1420],[399,-1415],
   [397.5,-1416.4],[403,-1421]],0x988066]
];

export function addFixed(scene,geo,U,barriers){
 addStructures(scene,geo,U,barriers,({building,commit,tri,projector})=>{
  for(const [poly,h,roof] of roofs)building(poly,h,0x9b9488,roof);
  commit('PHOTO2 · 山路屋頂',true);
  for(const [poly,tone] of clearings){
   const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
   projector(geo.terrain,tri,[Math.min(...xs)-32,Math.min(...zs)-32,
                             Math.max(...xs)+32,Math.max(...zs)+32])(poly,tone,.012);
  }
  commit('PHOTO2 · 坡面及岔口',false);
 });
}

export function populate(scene,geo,world,U){
 addMarkings(world.road,geo);
 addFixed(scene,geo,U,world.barriers);
 return makeCover(scene,geo,[...footprints,...roofs.map(r=>r[0]),...clearings.map(c=>c[0])]);
}
