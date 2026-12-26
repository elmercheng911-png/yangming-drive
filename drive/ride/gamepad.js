// Standard Gamepad API button layout. For unremapped Windows DualShock 4
// reports the two analogue triggers are HID axes 3/4, not button values.
const unit=x=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
const down=(pad,i)=>!!pad.buttons[i]?.pressed||unit(pad.buttons[i]?.value)>.5;
const value=(pad,i)=>unit(pad.buttons[i]?.value??(down(pad,i)?1:0));
const steering=x=>Math.sign(x||0)*unit((Math.abs(x||0)-.115)/.885);
const rawAxis=a=>unit((a+1)/2);
const dead=v=>unit((v-.025)/.975);
// On a raw DS4 the vertical right stick is Ry, AFTER the two triggers.
// A circular dead zone keeps a worn stick still, including on diagonals.
function rightStick(p,raw){
 const sony=type(p)==='ps4'||type(p)==='ps5';
 if(!sony&&p.mapping!=='standard')return {lookX:0,lookY:0};
 const axis=i=>Number.isFinite(p.axes[i])?Math.min(1,Math.max(-1,p.axes[i])):0;
 const x=axis(2),y=axis(raw?5:3),r=Math.hypot(x,y);
 const scale=r>.15?unit((r-.15)/.85)/r:0;
 return {lookX:scale?x*scale:0,lookY:scale?y*scale:0};
}
export function type(p){
 const id=p.id||'';
 if(/dual\s*shock\s*4|\bps4\b|054c.*(?:05c4|09cc|0ba0)/i.test(id))return 'ps4';
 if(/dualsense|054c.*(?:0ce6|0df2)/i.test(id))return 'ps5';
 if(/vjoy|flystick|1234.*bead|11c0.*5608/i.test(id))return 'stick';
 if(/wireless controller/i.test(id)&&p.buttons.length===14&&p.axes.length>=6)return 'ps4';
 return p.mapping==='standard'?'standard':'generic';
}
const rank={ps4:5,ps5:4,standard:3,generic:1,stick:0};
const key=p=>p.index+'|'+p.id;
const label=p=>type(p)==='ps4'?'PS4 · DualShock 4':type(p)==='ps5'?'PS5 · DualSense':(p.id||'控制器').split(' (')[0].slice(0,42);
export function selectPad(pads,choice='auto',last=''){
 if(choice==='off')return null;
 let selected=null;
 for(const p of pads){
  if(!p||p.connected===false)continue;
  if(choice!=='auto'){if(key(p)===choice)return p;continue}
  const score=rank[type(p)];
  if(!score)continue;
  if(!selected||score>rank[type(selected)]||score===rank[type(selected)]&&key(p)===last)selected=p;
 }
 return selected;
}
export function decode(p){
 const raw=(type(p)==='ps4'||type(p)==='ps5')&&p.mapping!=='standard'&&p.axes.length>=5;
 const [a,b]=[p.axes[3],p.axes[4]];
 // Some drivers send all-zero axes before the first physical report.
 const analogue=raw&&(a!==0||b!==0)&&Number.isFinite(a)&&Number.isFinite(b);
 const trigger=(i,axis)=>dead(analogue?rawAxis(axis):value(p,i));
 const keys=raw?[1,2,0,3,4,5,6,7,8,9,10,11]:[0,1,2,3,4,5,6,7,8,9,10,11];
 const buttons=keys.map(i=>down(p,i));
 return {turn:steering(p.axes[0]),gas:trigger(7,b),brake:trigger(6,a),hand:buttons[0],buttons,...rightStick(p,raw)};
}
const neutral={turn:0,gas:0,brake:0,hand:false,buttons:[],lookX:0,lookY:0};
export function controller(){
 let choice='auto',previous=neutral,current='',guard=false;
 function reset(){current='';previous=neutral;guard=true}
 function read(pads,focus,menu){
  const pad=selectPad(pads,choice,current),id=pad?key(pad):'';
  const changed=id!==current;
  if(!focus||!pad){reset();return {pad,changed,drive:neutral,tap:()=>false,raw:neutral}}
  const raw=decode(pad);
  const old=previous;previous=raw;current=id;
  const tap=i=>!changed&&raw.buttons[i]&&!old.buttons[i];
  if(menu||changed)guard=raw.hand||raw.gas>0||raw.brake>0;
  if(!raw.hand&&!raw.gas&&!raw.brake)guard=false;
  return {pad,changed,raw,tap,drive:menu||guard?neutral:raw};
 }
 return {read,reset,set(value){choice=value;reset()},get choice(){return choice}};
}
export function setupGamepads({get,say,mode,action,look}){
 const input=controller(),list=get('padChoice'),info=get('padInfo'),live=get('padLive'),hint=get('padHelp');
 let last='',layout='',shown='',reported='',lastCheck=-1;
 list.onchange=()=>{input.set(list.value);list.blur()};
 addEventListener('blur',input.reset);addEventListener('pagehide',input.reset);
 function tick(){
  const panel=mode();
  let pads=[],problem='';
  try{
   if(typeof navigator.getGamepads!=='function')problem='瀏覽器不支援手把，請用 Chrome 或 Edge 開啟本機網址';
   else pads=Array.from(navigator.getGamepads()).filter(p=>p&&p.connected!==false);
  }catch{problem='瀏覽器未允許手把，請用獨立分頁開啟遊戲'}
  const focus=!document.hidden&&document.hasFocus();
  const {pad,drive,raw,tap}=input.read(pads,focus,panel);
  const active=pad?key(pad):'';
  look?.(focus&&!panel?active:'',raw,tap(11));
  if(active!==last){
   if(active&&!panel&&focus)say(label(pad)+' 已連線');
   if(!active&&last&&!panel&&input.choice!=='off')say('手把已中斷');
   last=active;
  }
  if(panel==='garage'){
   const msg=pad?'L1 / R1 選車　'+(['ps4','ps5'].includes(type(pad))?'×':'A')+' 出發':'';
   if(hint.textContent!==msg)hint.textContent=msg;
  }
  if(panel==='options'){
   const signature=pads.map(key).join(';')+'#'+input.choice;
   if(signature!==layout){
    list.replaceChildren(new Option('自動（優先 PS4）','auto'));
    for(const p of pads)list.add(new Option((p.index+1)+' · '+label(p),key(p)));
    if(input.choice!=='auto'&&input.choice!=='off'&&!pad)list.add(new Option('已選手把離線',input.choice));
    list.add(new Option('關閉手把','off'));list.value=input.choice;
    layout=signature;
   }
   const status=problem||(input.choice==='off'?'手把已關閉':!focus?'請點一下遊戲畫面':pad?label(pad)+' 已連線':input.choice!=='auto'?'選定的手把已離線，請重新連接或切回自動':'請在遊戲中按一下手把按鍵');
   if(shown!==status){info.textContent=status;info.dataset.ready=pad&&focus?'yes':'no';shown=status}
   live.hidden=!pad;
   const now=performance.now();
   if(pad&&now-lastCheck>45){
    lastCheck=now;
    const val=[raw.turn,raw.brake,raw.gas,raw.lookX,raw.lookY].map(x=>Math.round(x*100));
    const msg=val.join('/')+raw.hand+raw.buttons[11];
    if(msg!==reported){
     const axis=['轉向','L2 煞車','R2 油門','右桿左右','右桿上下'];
     for(let j=0;j<axis.length;j++){
      const el=live.children[j];el.textContent=axis[j]+' '+val[j]+'%';
      el.style.setProperty('--amount',Math.abs(val[j])+'%');
     }
     live.children[5].textContent=raw.buttons[11]?'R3 按下':'R3';
     live.children[5].style.setProperty('--amount',raw.buttons[11]?'100%':'0%');
     reported=msg;
    }
   }
  }
  if(tap(9)){action('options');return neutral}
  if(panel==='garage'){
   if(tap(4)||tap(5))action(tap(4)?'prev':'next');
   if(tap(0))action('choose');
  }else if(panel){
   if(tap(1))action('close');
  }else if(pad){
   if(tap(1))action('lights');
   if(tap(2))action('recover');
   if(tap(3))action('camera');
   if(tap(8))action('garage');
   if(tap(4))action('couple');
  }
  return drive;
 }
 return tick;
}
