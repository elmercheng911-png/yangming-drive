// Pick the scene before importing world builders. Some geometry and materials
// are selected at module initialisation and must not be allocated on phones.
import {mobile} from './mobile.js';
import {detectRTX50} from './rtx50.js';

const query=new URLSearchParams(location.search);
const root=document.documentElement;
export let graphics=null;

export async function startGame(){
 if(!mobile&&query.get('rtx')==='1'){
  const canvas=document.getElementById('world');
  // Reuse the game's canvas and the same WebGL2 context for the GPU check.
  const gl=canvas.getContext('webgl2',{powerPreference:'high-performance',alpha:true,antialias:false});
  graphics=detectRTX50({getContext:()=>gl},false);
  if(graphics.allowed){
   root.setAttribute('data-rtx-route','');
   root.setAttribute('data-helmet-trial','');
   document.getElementById('stage').textContent='準備 4K 全程路線、植被與儀表玻璃';
   const css=document.createElement('link');
   css.rel='stylesheet';css.href=new URL('./rtx-route.css',import.meta.url).href;
   const ready=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=()=>reject(Error('4K CSS'))});
   document.head.append(css);
   await ready;
  }
 }
 globalThis.cineActive=globalThis.cineKm=!!(globalThis.cineKm&&graphics?.allowed&&!mobile);
 return import('./main.js');
}

// Switch only at the user's request. Rebuild from the current navigation
// station, including the selected garage model and time of day.
export function switchEdition(game,position){
 const {state,car,climate}=game;
 const enable=!root.hasAttribute('data-rtx-route');
 if(mobile||enable&&!game.capability.allowed)return;
 const url=new URL(location.href),p=url.searchParams;
 for(const k of ['garage','tour','mirror','at','s','m','r','clean','helmet','rtx','h','w','play'])p.delete(k);
 if(enable)p.set('rtx','1');
 p.set('vehicle',state.choosing?state.inspect:car.vehicle);
 if(car.trailer)p.set('trailer',car.trailer.attached?'1':'0');
 p.set('trail',state.trail);
 p.set('v',state.view===3?3:enable?1:state.view);
 if(position.progress>1&&position.remaining>.01)p.set('at',position.progress.toFixed(2));
 else if(position.remaining<=.01)p.set('s',game.geo.spawns.length-1);
 if(state.choosing)p.set('garage','1');
 if(!state.choosing||position.progress>1){
  const e=climate.e;
  p.set('h',e.hour.toFixed(5));p.set('w',e.mode);
  if(e.playing)p.set('play',e.rate);
 }
 document.getElementById('loader').hidden=false;
 document.getElementById('stage').textContent=enable?'切換至 4K 全程版':'切換至一般畫質';
 location.replace(url.href);
}
