// Grip budget and recovery are scoped to Danda. Inputs are road metres and
// metres per second. The same wet patches that are rendered feed each axle.
const {abs,max,min,sign,exp,sin,tan,hypot}=Math;
const clamp=x=>min(1,max(0,x));
function ease(x,a,b){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const dry={mud:0,loose:0};

export function traction(g){
 const t={};
 function reset(car){
  Object.assign(car,{trailIncident:'',trailDrop:0,trailMud:0,trailLoose:0,trailSlip:0,trailSpin:0});
  Object.assign(t,{risk:0,bog:0,drag:0,grip:1,elapsed:0,omega:0,direction:0,
   lateral:0,roll:0,brake:0,rotation:0,drive:1,sliding:0,sink:0});
 }
 function sample(car,wheels,h,input,env,lean){
  const {speed,bike,trail}=car,v=abs(speed),{wet}=env;
  const {gas,brake,turn}=input;
  const shift=(a,b,rate)=>a+(b-a)*(1-exp(-h*rate));
  t.elapsed+=h;
  if(car.trailIncident==='fallen'){
   // A slip becomes a low-side. Let the machine coast on the ground and
   // settle once against its guard instead of turning upright at zero speed.
   const maxRoll=1.29;
   t.omega+=h*(16.5*sin(max(.16,t.roll))-.83*t.omega);
   t.roll+=t.omega*h;
   if(t.roll>=maxRoll){
    t.roll=maxRoll;
    t.omega=t.omega>1?-.125*t.omega:0;
   }
   car.trailDrop=clamp(t.roll/maxRoll);
   t.rotation=t.direction*t.roll;
   t.sliding=sign(speed)*max(0,v-h*(5.5+.235*v+1.1*car.trailDrop));
   t.lateral=shift(t.lateral,0,4);
   car.trailSpin=0;car.trailSlip=clamp(v*.22);
   return;
  }
  if(car.trailIncident==='stuck'){
   t.sink=shift(t.sink,.059,5);
   car.trailSpin=shift(car.trailSpin,gas*(bike?8:6),9);
   car.trailSlip=clamp(car.trailSpin*.25);
   return;
  }
  let mud=0,loose=0,rear=0;
  if(trail>0&&g.trailHazard){
   const mid=g.trailHazard(car.trailStation,car.trailOffset,wet)||dry;
   mud=mid.mud;loose=mid.loose;
   for(const w of wheels){
    if(!w.dirt)continue;
    const sample=g.trailHazard(w.metres,w.offset,wet)||dry;
    mud=max(mud,sample.mud);loose=max(loose,sample.loose);
    if(w.z>0)rear=max(rear,sample.mud);
   }
  }
  car.trailMud=mud;car.trailLoose=loose;
  const severity=clamp(max(mud,loose*.92))*trail;
  if(!severity&&!car.trailSlip&&!t.bog&&!t.risk&&!car.trailSpin&&!t.lateral){
   t.grip=t.drive=1;t.drag=t.sink=t.brake=0;
   return;
  }
  // The guide meters power/braking as the approach speed drops. Manual
  // riders can follow the same line with light throttle and steering.
  const guided=input.guided;
  const tractionLoad=guided?min(.37,gas):gas;
  const stop=guided?min(.3,brake):max(brake,input.hand&&!input.paused?1:0);
  const steerLoad=abs(tan(car.steer))*v*v/(9.81*car.wheelbase);
  const corner=guided?min(.24,steerLoad):min(1.55,steerLoad);
  const thrust=tractionLoad*(.88+.15*wet);
  const demand=hypot(max(thrust,stop*1.08),corner);
  const budget=1.06-.47*severity-.135*wet;
  const saturation=ease(severity,.1,.78)*ease(demand-budget,-.12,.39);
  const driveSlip=clamp(saturation*ease(tractionLoad,.33,.95));
  const digging=ease(max(rear,.93*mud),.45,.82)*ease(tractionLoad,.54,.89)*(1-ease(v,1.6,4));
  const targetSlip=max(digging,saturation*ease(v,.9,4.8));
  car.trailSlip=shift(car.trailSlip,targetSlip,targetSlip>car.trailSlip?10.5:6);
  if(car.trailSlip<.0002)car.trailSlip=0;
  car.trailSpin=shift(car.trailSpin,max(digging,driveSlip)*gas*(bike?8:6),9.7);
  if(car.trailSpin<.001)car.trailSpin=0;
  // A locked front pushes outward. A spinning rear slews along the rut.
  const lateral=-sign(turn||car.steer||car.trailOffset||1);
  const slide=car.trailSlip*min(v,12)*(bike?.132:.097);
  const direction=turn?lateral:sign(car.trailOffset||1);
  t.lateral=shift(t.lateral,direction*slide,6.2);
  if(abs(t.lateral)<.0002)t.lateral=0;
  t.brake=stop;
  t.grip=1-severity*.11-car.trailSlip*.31;
  t.drive=max(.07,1-.41*driveSlip-.83*digging);
  t.drag=.13*loose+mud*(.22+.16*wet)+1.23*digging;
  // Soft ground builds a lip ahead of a slipping drive wheel. A short
  // throttle pulse need not trap the rider, backing off clears the lip.
  t.bog=clamp(t.bog+h*(1.16*digging-1.6*(1-digging)));
  t.sink=.047*t.bog;
  if(t.bog>=1&&v<2.3){
   car.trailIncident='stuck';t.elapsed=0;t.lateral=0;
   return;
  }
  // Short contact with loose stone alone is recoverable. A sustained
  // skid at speed, especially while braking or turning, can tip a bike.
  const exposed=bike&&v>4.3&&severity>.38&&!input.paused;
  const overload=exposed?ease(car.trailSlip,.37,.89):0;
  t.risk=clamp(t.risk+h*(overload*(1.78+stop*1.62+corner*1.42+min(1,v/18))-(1-overload)*2.6));
  if(t.risk>=1){
   car.trailIncident='fallen';t.elapsed=0;t.omega=1.12+v*.058;
   t.direction=sign(abs(lean)>.08?lean:-turn||-car.trailOffset||1);
   t.roll=abs(lean);t.rotation=t.direction*t.roll;t.sliding=speed;
   car.trailSpin=0;
  }
 }
 return Object.assign(t,{reset,sample});
}

// Search a clear line behind the last safe approach. Covers the front and
// rear tyre paths as well as the centre, without skipping forward on the trip.
export function rescuePosition(g,index,wet,car){
 const track=.5*car.dimensions.track;
 let best=Infinity,pick;
 for(let i=index;i>=max(0,index-15);i--){
  const p=g.route[i],q=g.route[i+1],yaw=Math.atan2(q[0]-p[0],p[2]-q[2]);
  const d=g.laneOffset(i);
  let danger=0;
  for(const x of track?[d-track,d,d+track]:[d]){
   for(const m of [g.stations[i]-1.5,g.stations[i],g.stations[i]+1.5,g.stations[i]+3.5]){
    const h=g.trailHazard?.(m,x,wet)||dry;
    danger=max(danger,h.mud,h.loose);
   }
  }
  if(danger<best){
   best=danger;pick={x:p[0]+Math.cos(yaw)*d,y:p[1],z:p[2]+Math.sin(yaw)*d,yaw};
   if(best<.12)break;
  }
 }
 return pick;
}

export function trailHUD(game,recover){
 const {car}=game;
 const box=document.createElement('div'),note=document.createElement('strong'),rescue=document.createElement('button');
 box.id='dandaIncident';box.hidden=true;
 box.style.cssText='position:fixed;inset:auto auto 24% 50%;transform:translateX(-50%);z-index:4;pointer-events:none;text-align:center;padding:9px 15px;background:#131b18e6;color:#ffe1ae;border:1px solid #c4ae8266;border-radius:14px;font:500 clamp(12px,1.2vw,16px)/1.45 system-ui;max-width:88vw;width:max-content;box-shadow:0 2px 12px #0004';
 note.setAttribute('role','status');
 rescue.style.cssText='display:block;margin:8px auto 1px;padding:10px 17px;min-height:44px;pointer-events:auto;touch-action:manipulation;background:#ffe7be;color:#211e17;font:700 14px/1.4 system-ui;border-radius:25px;cursor:pointer';
 rescue.onclick=()=>{rescue.blur();recover()};
 box.append(note,rescue);document.body.append(box);
 let last='';
 return menu=>{
  const why=car.trailIncident;
  const label=menu?'':why==='fallen'?'輪胎失去抓地力，車輛倒地':why==='stuck'?'陷入深泥，驅動輪空轉':
   car.trailSlip>.4?(car.trailSpin>2&&abs(car.speed)<3?'輪胎空轉，請收油':'車輪打滑，請放輕油門與煞車'):
   car.trailMud>.44?'泥濘路段，輕點油門通過':car.trailLoose>.57?'鬆動碎石，請減速':'';
  if(last===label)return;
  last=label;box.hidden=!label;note.textContent=label;
  box.style.bottom=why?'38%':'24%';
  rescue.style.display=why?'block':'none';
  rescue.textContent=(why==='fallen'?'扶起機車':'拖離泥坑')+'　R ／ 手把 □';
 };
}
