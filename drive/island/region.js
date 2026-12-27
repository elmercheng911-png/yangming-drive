import * as T from '../vendor/three.module.min.js';
import {trialSpawn} from '../ride/helmetTrial.js';
import {pavement} from './pavement.js';
const {hypot,min,max,floor,abs,sin,cos,atan2}=Math;
const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path+' '+r.status);return r.json()};
let source;
export const roadGraph=()=>source??=get('./explore/roads.json');
export async function load(){
 const [data,info]=await Promise.all([roadGraph(),get('./island/info.json')]);
 const g={coast:true,jinshan:true,island:true,north:false,id:'island',trail:0,origin:[121,23.9],parking:[],buildings:[],miyagiBuildings:[],callouts:[],turns:[],roads:[],atlasHeight:()=>0};
 const roads=g.roads,index=new Map(),bins=new Map(),keys=new Map(),memo=new Map(),sections=[];
 const key=(x,z)=>x*100000+z;
 function addIndex(bin,id,v){if(!bin.has(id))bin.set(id,[]);const a=bin.get(id);if(a.at(-1)!==v)a.push(v)}
 for(const edge of data.edges){
  if(edge.zone!=='island')continue;
  const {id,name,ref,points:p}=edge,t=info[id],w=p.map(v=>v[3]);
  const route=p.map(([x,z,y])=>[x,y,z]),dist=[0];
  const road={id,points:route,widths:w,width:w[0],name,ref,kind:'primary',dist,flags:t.flags,labels:[t.a,t.b],restricted:edge.restricted,edge};
  keys.set(id,road);roads.push(road);
  let sector=null;
  for(let i=1;i<p.length;i++){
   const [x,z,y]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,dy=p[i][2]-y,l=dx*dx+dz*dz;
   dist.push(dist[i-1]+Math.sqrt(l+dy*dy));
   if(!sector||i-sector.first>48){sector={road,first:i-1,last:i};sections.push(sector)}
   sector.last=i;
   if(l<1e-6)continue;
   const k={x,z,y,dx,dz,dy,l,road,i:i-1};
   addIndex(index,key(floor(x/60),floor(z/60)),k);
   addIndex(bins,key(floor(x/360),floor(z/360)),sector);
  }
 }
 g.lookup=keys;
 g.sectors=(x,z,r)=>{
  const out=new Set();
  for(let i=floor((x-r)/360);i<=floor((x+r)/360);i++)for(let j=floor((z-r)/360);j<=floor((z+r)/360);j++){
   const b=bins.get(key(i,j));if(b)for(const v of b)out.add(v)
  }
  return out
 };
 g.near=(x,z,r=50,Y=NaN,drive=false)=>{
  // 台9 德高陸橋 (OSM way 207551403). The upper and lower roads
  // intersect in plan, but only meet at is-degao ~340 m farther on.
  // Keep the active deck for vehicle support within the crossing only.
  const active=drive && Math.abs(x+54854)<24 && Math.abs(z-221759)<24 && g.current?.id;
  const other=active==='is-valley_1767_1831'?'is-cross20_7437_7478':
              active==='is-cross20_7437_7478'?'is-valley_1767_1831':null;
  let best=null,u=0,md=r*r;const withY=Number.isFinite(Y);
  for(let X=floor((x-r-10)/60);X<=floor((x+r+10)/60);X++)for(let Z=floor((z-r-10)/60);Z<=floor((z+r+10)/60);Z++){
   const b=index.get(key(X,Z));if(!b)continue;
   for(const s of b){
    if(other&&s.road.id===other)continue;
    const a=x-s.x,c=z-s.z,t=max(0,min(1,(a*s.dx+c*s.dz)/s.l));
    const m=(a-s.dx*t)**2+(c-s.dz*t)**2+(withY?min(300,(Y-s.y-t*s.dy)**2):0);
    if(m<md){md=m;u=t;best=s}
   }
  }
  if(!best)return null;
  const {road,i,dx,dz,dy}=best;
  return {road,i,t:u,d:hypot(x-best.x-dx*u,z-best.z-dz*u),y:best.y+dy*u,w:road.widths[i]+(road.widths[i+1]-road.widths[i])*u,
   bridge:road.flags[i]==='1',tunnel:road.flags[i]==='2',yaw:atan2(dx,-dz)}
 };
 g.isPaved=(x,z)=>{const h=g.near(x,z,16,g.deck,true);if(!h)return false;
  if(h.road.id==='is-dayuling_0_1'){
   const [a,,b]=h.road.points[h.i],[u,,v]=h.road.points[h.i+1];
   if((x-a)*(v-b)>(z-b)*(u-a))return h.d<=h.w*.5+.36+2.12*(h.i?1-h.t:h.t)
  }
  return h.d<=h.w*.5+.36};
 g.height=(x,z)=>{
  const h=g.near(x,z,29,g.deck,true);
  if(!h)return g.ground?.(x,z)??g.deck??0;
  const m=max(0,h.d-h.w*.5);
  return h.y-min(.32,.021*m)-min(1,max(0,(m-2)/12))*min(5,max(-5,h.y-(g.ground?.(x,z)??h.y)))
 };
 g.earth=g.height;
 g.pick=road=>{
  if(!road||road===g.current)return false;
  g.current=road;const {points,widths,dist,id,labels,ref,name}=road;
  g.route=points;g.widths=widths;g.stations=g.mileage=dist;
  g.sections=[{index:0,name:ref+' · '+name}];g.divider=[];
  g.laneOffset=i=>max(.65,min(1.74,(widths[i]||7)*.23));
  g.locate=(i,j)=>info[id].latlon[j][i];
  g.district=i=>ref+' '+labels[+(i>=points.length*.5)];
  g.stops=[[0,labels[0]],[points.length-1,labels[1]]];
  g.spawns=g.stops.map(([index,name])=>({index,name,area:g.district(index),...trialSpawn(g,dist,index?dist.at(-1)-min(12,dist.at(-1)*.2):min(14,dist.at(-1)*.13))}));
  g.origin=g.locate?[g.locate(0,0),g.locate(0,1)]:g.origin;
  return true
 };
 const req=new URLSearchParams(location.search).get('road')||'east';
 g.pick(keys.get(req)||roads.find(r=>r.id.startsWith('is-'+req+'_'))||roads[0]);
 g.follow=(game)=>{
  const {car,state}=game;
  if(state.loading||state.choosing)return;
  const at=g.near(car.x,car.z,34,car.y,true);
  if(!at)return;
  g.deck=at.y;
  if(at.road!==g.current&&at.d<at.w*.65+1&&at.i>=1&&at.i<at.road.points.length-2){
   g.pick(at.road);state.spawn=0;state.reversed=cos(car.yaw-at.yaw)<0;game.controls.bindRoute(true);game.climate.locate(g.origin)
  }
 };
 g.scenery={highway:pavement,populate:(group,g,world,U)=>(...args)=>world.land?.(...args)};
 g.warm=async(group,world,U)=>{
  const fn=[];
  const [mod,trees]=await Promise.all([import('../taroko/valley.js'),import('../taroko/flora.js')]);
  [g.liwuSky]=await Promise.all([mod.horizon(),trees.loadLiwu(g)]);
  g.upperCleared=(x,z)=>!!(g.parkClear?.(x,z)||g.streamClear?.(x,z));
  fn.push(await (await import('./headwaters.js')).streams(group,g,U));
  fn.push((await import('./summit.js')).pass(group,g,U));
  fn.push((await import('./ridgePlaces.js')).ridgePlaces(group,g,U));
  fn.push((await import('./ridgeTown.js')).ridgeTown(group,g));
  fn.push((await import('./ridgeTurn.js')).ridgeTurn(group,g));
  fn.push((await import('./guanyuan.js')).guanyuan(group,g,U));
  fn.push((await import('./tatakaPlaces.js')).tatakaPlaces(group,g,U));
  g.towns=(await import('./towns.js')).makeTowns;
  g.terrain=(await import('./terrain.js')).makeTerrain;
  if(g.terrain){const u=g.terrain(group,g,U);fn.push(u);world.prime=u.prime}
  if(g.towns)fn.push(g.towns(group,g,U));
  world.land=(dt,cam,e,q)=>{for(const f of fn)f(dt,cam,e,q)};
 };
 return g
}
export function map(g,car){
 const cv=document.getElementById('atlas'),c=cv.getContext('2d');
 return full=>{
  if(!full)return;
  c.fillStyle='#101e25';c.fillRect(0,0,cv.width,cv.height);
  const s=cv.height/405000,x=a=>cv.width*.56+a*s,y=b=>(b+35000)*s;
  for(const r of g.roads){
   c.beginPath();c.strokeStyle=r===g.current?'#fec87b':r.restricted?'#c59268':'#72aba5';c.lineWidth=r===g.current?4:1.3;
   for(let i=0;i<r.points.length;i+=5){const [a,,b]=r.points[i];c.lineTo(x(a),y(b))}c.stroke();
  }
  c.beginPath();c.arc(x(car.x),y(car.z),6,0,Math.PI*2);c.fillStyle='#fff';c.fill()
 }
}
