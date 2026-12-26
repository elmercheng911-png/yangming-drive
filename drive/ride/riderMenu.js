import {female,selectRider} from './riderChoice.js';

const get=id=>document.getElementById(id);
const outfits=[['male','男騎士','棕色皮衣'],['female','女騎士','墨綠皮衣']];
// Match the actual helmet stripe, shoulder tape, leathers and braid.
function portrait(kind){
 const girl=kind==='female';
 return `<svg class="riderPortrait" viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <circle cx="32" cy="32" r="31" fill="var(--rider-bg)"/>
  <path d="${girl?'M10 53Q12 41 22 39L25 36H39L42 39Q52 41 54 53Q32 72 10 53':'M6 49Q8 41 20 38L24 35H40L44 38Q56 41 58 49Q32 76 6 49'}" fill="var(--coat)"/>
  <path d="M11 47L21 44 27 47H37L43 44 53 47" stroke="var(--stripe)" stroke-width="4"/>
  <path d="M12 49L21 46 27 49H37L43 46 52 49" stroke="#e2dfce" stroke-width="1.5"/>
  <path d="M22 38L32 45 42 38M32 45V62" stroke="#141f23" stroke-width="3"/>
  <path d="M33 44V62" stroke="#a5acaa" stroke-width=".9"/>
  ${girl?'<path d="M43 34Q49 41 42 49L40 56" stroke="#241b17" stroke-width="6" stroke-linecap="round"/><path d="M44 39L47 42 42 45 45 48 40 51 42 54" stroke="#654a36" stroke-width="2"/>':''}
  <path d="M16 24Q16 7 32 7T48 24L46 34Q42 41 32 41T18 34Z" fill="var(--shell)" stroke="#263134" stroke-width="1.5"/>
  <path d="M30 8H34L35 20H29Z" fill="var(--stripe)"/>
  <path d="M18 20Q32 16 46 20L44 30Q32 34 20 30Z" fill="#122027"/>
  <path d="M21 21L37 19 28 29 22 28Z" fill="#495e69"/>
  <path d="M22 22L31 21" stroke="#b1ccd3" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M27 35H37L35 38H29Z" fill="#263239"/>
 </svg>`;
}
function options(){
 return outfits.map(([kind,name,detail])=>`<button type="button" data-suit="${kind}" aria-label="${name}">${portrait(kind)}<span>${name}<small>${detail}</small></span><i aria-hidden="true">✓</i></button>`).join('');
}

export function riderMenu({game,say,pose}){
 const {state,car}=game,garage=get('riderChoice'),hud=get('hud');
 const trigger=document.createElement('button');
 trigger.id='riderSwitch';trigger.className='pill';trigger.type='button';
 trigger.setAttribute('aria-controls','riderTray');
 trigger.setAttribute('aria-expanded','false');trigger.title='J　選擇騎士';
 trigger.innerHTML='<span></span><kbd>J</kbd><svg viewBox="0 0 12 8" fill="none" aria-hidden="true"><path d="M1 1l5 5 5-5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
 const tray=document.createElement('div');tray.hidden=true;tray.id='riderTray';
 tray.setAttribute('role','group');tray.setAttribute('aria-label','選擇騎士');
 tray.innerHTML='<div class="riderTitle">選擇騎士</div><div class="riderChoices">'+options()+'</div>';
 hud.append(tray);
 const panel=document.createElement('div');panel.id='riderSetting';
 panel.innerHTML='<label id="riderLabel">騎士</label><div class="riderChoices" role="group" aria-labelledby="riderLabel">'+options()+'</div>';
 get('views').after(panel);
 const buttons=[...garage.children,...panel.querySelectorAll('[data-suit]'),...tray.querySelectorAll('[data-suit]')];
 function close(restore=false){
  if(tray.hidden)return;
  tray.hidden=true;trigger.setAttribute('aria-expanded','false');hud.classList.remove('pickingRider');
  if(restore&&trigger.getClientRects().length)trigger.focus({preventScroll:true});
 }
 function sync(){
  const selected=female?'female':'male',label=female?'女騎士':'男騎士';
  trigger.hidden=panel.hidden=!car.bike;
  if(!car.bike)close();
  trigger.firstElementChild.textContent=label;
  trigger.setAttribute('aria-label','選擇騎士，目前是'+label);
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.suit===selected));
 }
 for(const b of buttons)b.onclick=()=>{
  const fromTray=tray.contains(b);
  selectRider(b.dataset.suit);
  state.redraw=true;
  if(garage.contains(b)&&state.pose===2)pose(0);
  sync();close(fromTray);
  if(fromTray)say(female?'已切換為女騎士':'已切換為男騎士');
 };
 function position(){
  if(tray.hidden)return;
  const anchor=trigger.getBoundingClientRect(),w=tray.offsetWidth,h=tray.offsetHeight;
  const x=anchor.width?anchor.left+(anchor.width-w)*.5:(innerWidth-w)*.5;
  const y=!anchor.width?(innerHeight-h)*.5:anchor.top>h+18?anchor.top-h-10:anchor.bottom+10;
  tray.style.left=Math.max(8,Math.min(x,innerWidth-w-8))+'px';
  tray.style.top=Math.max(8,Math.min(y,innerHeight-h-8))+'px';
 }
 function toggle(){
  if(!car.bike)return;
  if(!tray.hidden){close(true);return}
  hud.hidden=false;tray.hidden=false;trigger.setAttribute('aria-expanded','true');
  hud.classList.add('pickingRider');position();
  tray.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 trigger.onclick=toggle;
 function attach(before){before.before(trigger);sync()}
 if(!game.trial)attach(get('settings'));
 sync();
 document.addEventListener('pointerdown',e=>{
  if(!tray.hidden&&!tray.contains(e.target)&&!trigger.contains(e.target))close();
 },true);
 document.addEventListener('focusin',e=>{
  if(!tray.hidden&&!tray.contains(e.target)&&!trigger.contains(e.target))close();
 });
 window.addEventListener('blur',()=>close());
 window.addEventListener('resize',position);
 function handleKey(ev,code){
  if(tray.hidden)return false;
  if(code==='Escape'||code==='KeyJ'){ev.preventDefault();if(!ev.repeat)close(true);return true}
  if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(code)){
   ev.preventDefault();
   tray.querySelector('[data-suit="'+(['ArrowLeft','ArrowUp'].includes(code)?'male':'female')+'"]').focus({preventScroll:true});return true;
  }
  if(code==='Enter'||code==='Space'){
   ev.preventDefault();
   if(!ev.repeat&&tray.contains(document.activeElement))document.activeElement.click();
   return true;
  }
  if(code==='KeyH')close();
  return false;
 }
 return {sync,toggle,close,attach,handleKey};
}
