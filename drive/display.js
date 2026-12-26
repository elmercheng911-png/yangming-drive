// A Home Screen web app already has its own window. Browser fullscreen
// and the compact HUD are separate states; only iOS can hide browser chrome.
export function setupDisplay({resize,icon,say,clearInput}){
 const root=document.documentElement,full=document.getElementById('fullscreen');
 const appHint=document.getElementById('appHint'),how=document.getElementById('installHow');
 const app=matchMedia('(display-mode: standalone)');
 const params=new URLSearchParams(location.search);
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const showGuide=(ios||params.get('mobile')==='1')&&location.protocol!=='file:';
 const installed=()=>!!navigator.standalone||app.matches;
 const native=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 let compact=params.get('immersive')==='1',pending=false,timer;
 // F11 changes the browser's display mode without setting fullscreenElement.
 // Keep that separate from the in-game fullscreen button and its exit action.
 const fullWindow=matchMedia('(display-mode: fullscreen)');
 const body=document.body.classList,world=document.getElementById('world');
 let hidePointer=false,pointerTimer;
 function quiet(){
  clearTimeout(pointerTimer);pointerTimer=undefined;
  body.remove('showRideCursor');
 }
 function syncPointer(){
  const hide=compact||native()||fullWindow.matches||window.fullScreen===true;
  if(hide===hidePointer)return;
  hidePointer=hide;quiet();body.toggle('rideFullscreen',hide);
 }
 function hover(event){
  if(!hidePointer||event.pointerType==='touch')return;
  const target=event.target;
  if(target===world||!target.closest?.('button,input,#wheel')||target.closest('#panels,#riderTray')){
   if(pointerTimer!==undefined)quiet();
   return;
  }
  if(pointerTimer===undefined)body.add('showRideCursor');
  clearTimeout(pointerTimer);pointerTimer=setTimeout(quiet,1400);
 }
 document.addEventListener('pointermove',hover,{capture:true,passive:true});
 fullWindow.addEventListener?.('change',syncPointer);
 window.addEventListener('resize',syncPointer);
 window.addEventListener('blur',quiet);
 function sync(){
  const active=native(),inApp=installed();
  if(active)compact=false;
  document.body.classList.toggle('immersive',compact);
  syncPointer();
  full.firstElementChild.innerHTML=icon(active||compact?'shrink':'expand');
  full.lastElementChild.textContent=full.title=active?'離開全螢幕':compact?'還原介面':inApp?'精簡介面':'全螢幕';
  full.setAttribute('aria-pressed',String(active||compact));
  how.hidden=!showGuide||inApp||active;
  appHint.hidden=!compact||how.hidden;
  resize();requestAnimationFrame(resize);
 }
 function minimal(on){
  clearInput();compact=on;sync();
  if(on&&!installed()&&!showGuide)say('已收起選單，點「還原介面」即可返回');
 }
 function settle(){
  pending=false;clearTimeout(timer);
 }
 function fallback(){
  if(!pending)return;
  settle();
  if(native())sync();else minimal(true);
 }
 function changed(){
  settle();sync();
 }
 full.onclick=async()=>{
  if(pending)return;
  if(compact){minimal(false);return}
  if(native()){
   try{await (document.exitFullscreen||document.webkitExitFullscreen).call(document);sync()}
   catch{say('請用瀏覽器控制項離開全螢幕')}
   return;
  }
  const enter=root.requestFullscreen||root.webkitRequestFullscreen;
  if(installed()||!enter||(document.fullscreenEnabled??document.webkitFullscreenEnabled)===false){
   minimal(true);return;
  }
  pending=true;
  // Older WebKit may return void or reject via an event only.
  timer=setTimeout(fallback,1350);
  try{
   await enter.call(root);
   if(native())changed();
  }catch{fallback()}
 };
 for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,changed);
 for(const event of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(event,fallback);
 app.addEventListener?.('change',sync);
 sync();
 return ()=>{if(compact)minimal(false)};
}
