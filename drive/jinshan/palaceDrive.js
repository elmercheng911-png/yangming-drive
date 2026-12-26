import {navigation} from '../navigation.js';
import {trialSpawn} from '../ride/helmetTrial.js';
// Clip only the navigator. The render scene and wheel contact queries use
// the original survey, so the end still has a continuous horizon.
export function palaceGuide(g){
 const {s}=navigation(g,{}),i=s.findIndex(d=>d>=2000);
 if(i<1)throw Error('無法定位 2 km 終點');
 const t=(2000-s[i-1])/(s[i]-s[i-1]),lerp=(a,b)=>a+(b-a)*t;
 const route=g.route.slice(0,i),widths=g.widths.slice(0,i),stations=g.stations.slice(0,i+1);
 route.push(g.route[i].map((v,j)=>lerp(g.route[i-1][j],v)));
 widths.push(lerp(g.widths[i-1],g.widths[i]));stations[i]=lerp(g.stations[i-1],g.stations[i]);
 const spawns=[g.spawns[0]];
 for(const [d,name] of [[390,'390 m'],[934,'934 m'],[1390,'1,390 m'],[1662,'1,662 m'],[1856,'1,856 m']]){
  const index=s.findLastIndex(x=>x<=d),area=g.sections.findLast(p=>p.index<=index).name;
  spawns.push({index,area,name:area+' · '+name,...trialSpawn(g,s,d)});
 }
 const xs=route.map(p=>p[0]),zs=route.map(p=>p[2]);
 const span=Math.min(546/(Math.max(...xs)-Math.min(...xs)),288/(Math.max(...zs)-Math.min(...zs)));
 const mapX=340-(Math.min(...xs)+Math.max(...xs))*.5*span,mapY=214-(Math.min(...zs)+Math.max(...zs))*.5*span;
 return {...g,route,widths,stations,spawns,network:null,studySource:g,mapX,mapY,mapScale:span,
 callouts:[[0,516,91,'故宮門口'],[1,425,320,'390 m'],[2,289,107,'934 m'],[3,158,331,'1,390 m'],[4,66,173,'1,662 m']],
 sections:g.sections.filter(p=>p.index<i),turns:g.turns.filter(p=>p.index<i)};
}
export function limitDrive(game){
 const {state,car}=game,guide=navigation(game.geo,car);
 const mask=document.createElement('dialog');
 mask.className='endStudy';
 mask.innerHTML='<small>故宮出發　／　2.00 km</small><h2>試駕完成</h2><button>回到故宮　T</button>';
 document.body.append(mask);
 const restart=()=>{mask.close();state.atEnd=false;state.tour=false;if(game.trial)game.trial.restart();else game.reset(0)};
 mask.querySelector('button').onclick=restart;
 mask.oncancel=ev=>{ev.preventDefault();restart()};
 window.addEventListener('keydown',ev=>{if(state.atEnd){ev.stopImmediatePropagation();if(ev.code==='KeyT'||ev.code==='Escape'){ev.preventDefault();restart()}}},true);
 return ()=>{
  if(state.atEnd||state.choosing)return;
  const fix=guide.project();
  if(fix.remaining<=.002||(!state.tour&&fix.remaining<=.52&&Math.abs(car.speed)<.05)){
   state.tour=false;state.atEnd=true;mask.showModal();
  }else if(fix.progress< -4){state.tour=false;game.reset(0)}
 };
}