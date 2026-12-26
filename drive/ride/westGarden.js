import {bed} from './museum26.js';
// Ease the coarse elevation grid under the west terrace and woodland.
// Project onto the short axis of the forecourt and feather out to the DTM.
// Through lanes, bridge decks, and the road lookup are deliberately untouched.
export function westGarden(data,vertices){
 bed(vertices);
 const [x,y,z]=data.route[data.spawns[0].index];
 const clamp=a=>Math.max(0,Math.min(1,a));
 const ramp=a=>{const v=clamp(a);return v*v*(3-2*v)};
 for(let j=0;j<vertices.length;j+=4){
  const dx=vertices[j]-x,dz=vertices[j+2]-z;
  if(Math.abs(dx)>330||Math.abs(dz)>258)continue;
  const along=-dx*.856+dz*.517,across=-dx*.517-dz*.856;
  if(along<46||along>251||across<9||across>119)continue;
  const blend=ramp((along-46)/33)*ramp((251-along)/41)*ramp((across-9)/7)*ramp((119-across)/39);
  const terrace=y+Math.min(14.25,(across-8)*.30)-Math.max(0,along-105)*.009;
  for(const k of [1,3]){
   const excess=vertices[j+k]-terrace;
   if(excess>0)vertices[j+k]-=blend*excess;
  }
 }
}
