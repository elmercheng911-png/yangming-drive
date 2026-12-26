import {Exhaust} from './exhaust-processor.js';

// Effective RPM per m/s includes final drive and tyre circumference.
// Shift points, clutch slip and engine response are tuned for game speeds.
// For both adventure bikes use the owner's manual reductions and nominal
// rolling radius (17-inch rim plus the rear tyre sidewall), in metres.
const driveRates=(primary,final,radius,ratios)=>
  ratios.map(ratio=>60*primary*ratio*final/(2*Math.PI*radius));
const engines={
  // G38CM1, 2.71 final drive. Intermediate shift ratios and timing
  // are game approximations, including the starting crawler gear.
  m5:{idle:770,launch:1780,up:7040,lastUp:5600,red:7300,delay:.075,drive:driveRates(1,3.15,.368,[5,3.2,2.14,1.72,1.31,1,.82,.64])},
  revuelto:{idle:970,launch:3200,up:9250,lastUp:8400,red:9500,delay:.056,drive:driveRates(1,3.91,.36,[3.7,2.35,1.76,1.35,1.08,.88,.76,.64])},
  e250:{idle:730,launch:1410,up:5740,lastUp:5020,red:6370,delay:.161,drive:driveRates(1,2.82,.339,[5.5,3.33,2.32,1.66,1.21,1,.865,.717,.601])},
  phantom:{idle:570,launch:1020,up:4840,lastUp:4440,red:5750,delay:.19,drive:driveRates(1,2.81,.394,[4.714,3.143,2.106,1.667,1.285,1,.839,.667])},
  fh16:{idle:545,launch:1060,up:1690,lastUp:1300,red:2070,delay:.28,
    drive:driveRates(1,2.71,.52,[14.94,11.73,9.04,7.09,5.54,4.35,3.44,2.7,2.08,1.63,1.27,1])},
  actros:{idle:565,launch:1090,up:1710,lastUp:1350,red:2130,delay:.30,
    drive:driveRates(1,2.82,.52,[14.93,11.67,9.02,7.06,5.58,4.37,3.43,2.68,2.07,1.62,1.28,1])},
  scania:{idle:555,launch:1030,up:1770,lastUp:1300,red:2210,delay:.285,
    drive:driveRates(1,2.71,.52,[20.81,16.20,12.61,9.83,7.65,5.98,4.66,3.63,2.82,2.20,1.71,1.33,1,.78])},
  r18:{idle:950,launch:1820,up:5250,lastUp:4700,red:5750,delay:.215,
    drive:driveRates(1.160,3.091,.3202,[2.438,1.696,1.296,1.065,.903,.784])},
  // CB200X, 140/70-17. Air-cooled 184.4 cc single, peak power at 8,500.
  cb200x:{idle:1500,launch:2780,up:8520,red:9100,delay:.196,
    drive:driveRates(3.136,3.214,.3139,[3.076,1.789,1.300,1.066,.916])},
  // 800MT Touring, 150/70 R17. Quickshifter and earlier 5th -> 6th
  // shift to enter the cruising gear before the 180 km/h limiter.
  mt800:{idle:1610,launch:3040,up:9100,lastUp:8400,red:9800,delay:.086,
    drive:driveRates(1.923,2.813,.3209,[2.846,2.000,1.550,1.273,1.083,.957])},
  tesla:{idle:0,launch:0,drive:[233],up:15100,red:15500,delay:.1},
  x350:{idle:1580,launch:3550,drive:[204],up:7700,red:8500,delay:.1},
  gogoro:{idle:0,launch:0,drive:[319],up:8600,red:9000,delay:.1},
  gtr:{idle:850,launch:2460,drive:[431,258,179,134,101,79],up:6810,red:7130,delay:.13},
  porsche:{idle:790,launch:2200,drive:[447,283,195,145,117,95,77,62],up:7340,red:7550,delay:.088},
  v960:  {idle:735,launch:1780,drive:[360,198,126,89],up:5730,red:6350,delay:.22},
  gt:    {idle:840, launch:1930, drive:[415,272,198,154,126,108], up:5900, red:6600, delay:.23},
  ae86:  {idle:900, launch:2450, drive:[507,315,214,164,133], up:7050, red:7650, delay:.17},
  meteor350:{idle:1050,launch:2070,drive:[515,325,243,195,162],up:5840,red:6250,delay:.235},
  super650:{idle:1200,launch:2460,drive:[558,387,295,236,198,165],up:7060,red:7520,delay:.175},
  cb350: {idle:1050,launch:2140, drive:[495,310,230,182,146], up:5200, red:5700, delay:.20},
  // Scale sound RPM and the shift point together to retain the shift speeds.
  benelli:{idle:1392,launch:3460, drive:[426,277,206,164,136].map(r=>r*1.28), up:4700*1.28, red:6500, delay:.29}
};

async function connect(context,output,read){
  // On HTTP origins without AudioWorklet (e.g. a phone on the LAN), reuse
  // the same sample generator in the older Web Audio callback.
  if(context.audioWorklet && window.AudioWorkletNode){
    try{
      await context.audioWorklet.addModule(new URL('./exhaust-processor.js',import.meta.url));
      const node=new AudioWorkletNode(context,'mountain-exhaust',{
        numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]
      });
      node.connect(output);
      const send=()=>node.port.postMessage(read());
      send();
      return send;
    }catch(err){console.warn('無法啟用 AudioWorklet，改用相容模式',err.name)}
  }
  const engine=new Exhaust(context.sampleRate);
  const node=context.createScriptProcessor(2048,0,2);
  node.onaudioprocess=event=>engine.render(event.outputBuffer.getChannelData(0),read(),event.outputBuffer.getChannelData(1));
  node.connect(output);
  return ()=>{};
}

// CB200X five-speed with a manually operated clutch. A small throttle
// dead-band lets the bike stay in gear while rolling down a hill.
class CBDrive {
  update(speed,gas,h,reset){
    const {idle,launch,drive,up,red,delay}=engines.cb200x;
    const v=Math.max(0,speed);
    const g=Math.max(0,Math.min(1,gas));
    if(reset||Math.abs(v-this.speed)>Math.max(4,h*22)){
      this.gear=0;this.shift=this.overrun=this.blip=0;
      this.gas=this.lever=g;
      while(this.gear<drive.length-1&&v*drive[this.gear]>5350+(up-5350)*g)this.gear++;
      this.rpm=Math.min(red,Math.max(idle,drive[this.gear]*v));
    }
    this.speed=v;
    this.shift=Math.max(0,this.shift-h);
    this.overrun=Math.max(this.overrun*Math.exp(-h*6.6),v>3?this.gas-g:0);
    this.gas=g;
    this.lever+=(g-this.lever)*(1-Math.exp(-h*10));
    const wheel=v*drive[this.gear];
    const upper=g<.018?red-100:5350+(up-5350)*this.lever;
    const lower=2930+970*this.lever;
    if(v<.20){
      this.gear=0;this.shift=this.blip=0;
    }else if(!this.shift){
      if(this.gear<drive.length-1&&wheel>=upper){
        this.gear++;
        this.shift=delay;
        this.blip=0;
      }else if(this.gear>0&&wheel<lower&&v*drive[this.gear-1]<upper-480){
        this.gear--;
        this.shift=delay;
        this.blip=Math.min(1,Math.max(0,(wheel-idle)/1180));
      }
    }
    // Closed clutch drives the engine from the wheel; the initial slip
    // lasts only until road speed catches the selected launch rpm.
    const travel=Math.min(1,v*drive[0]/launch);
    const floor=this.gear===0?idle+(launch-idle)*this.lever*(.69+.31*travel):idle;
    const elapsed=1-this.shift/delay;
    const ramp=Math.min(1,elapsed/.85);
    const kick=ramp<1?this.blip*Math.sin(Math.PI*ramp):0;
    const target=Math.min(red,Math.max(floor,v*drive[this.gear])+285*kick);
    const response=this.shift?16:v<2&&target<this.rpm?8.5:20;
    this.rpm+=(target-this.rpm)*(1-Math.exp(-h*response));
    this.cut=(1-.52*this.blip)*Math.min(1,(1-elapsed)/.53);
    this.load=Math.max(g,.35*kick);
  }
}

export function audio(){
  const single=new CBDrive();
  let context,output,send,lastID,enabled=false,muteTimer;
  let gear=0,rpm=0,shift=0,blip=0,gasLast=0,overrun=0;
  let data={enabled:false};
  function sound(on,id,speed,gas,rain,dt=1/60,bore=0,brake=0){
    if(on&&!context){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      sound.context=context=new Context();
      sound.output=output=context.createGain();
      output.gain.value=0;
      output.connect(context.destination);
      sound.ready=connect(context,output,()=>data).then(fn=>{send=fn});
    }
    if(on!==enabled){
      enabled=on;
      clearTimeout(muteTimer);
      if(on){
        context.resume().catch(()=>{});
      }else{
        muteTimer=setTimeout(()=>{data={enabled:false};send?.()},150);
      }
      output.gain.setTargetAtTime(on?1:0,context.currentTime,.014);
    }
    // Keep instruments and the gearbox in sync even with the output muted.
    const {idle,launch,drive,up,lastUp,red,delay}=engines[id];
    const v=Math.abs(speed),h=Math.min(.12,Math.max(.001,dt));
    if(id==='cb200x'){
      single.update(speed,gas,h,lastID!==id);
      lastID=id;
      sound.gear=single.gear+1;sound.rpm=single.rpm;
      if(on){
        data={enabled:true,id,rpm:single.rpm,gear:sound.gear,bore,load:single.load,rain,
          road:Math.min(1,v/32),cut:single.cut,overrun:single.overrun,h,
          rider:window.game?.state?.view===1&&!window.game.state.choosing};
        send?.();
      }
      return;
    }
    // Keep the current gear on lift-off for engine braking.
    const shiftScale=['scania','fh16','actros'].includes(id)?.77+.23*gas:gas>.01 ? .55+.45*gas : 1;
    const needsShift=()=>gear<drive.length-1&&v*drive[gear]>
      shiftScale*(gear===drive.length-2?(lastUp??up):up);
    if(lastID!==id){
      lastID=id;
      gear=0;shift=blip=overrun=0;
      gasLast=gas;
      while(needsShift())gear++;
      rpm=Math.max(idle,Math.min(red,v*drive[gear]));
    }
    shift=Math.max(0,shift-h);
    blip*=Math.exp(-h*11);
    overrun=Math.max(overrun*Math.exp(-h*3.6),v>2?gasLast-gas:0);
    gasLast=gas;
    if(v<.3)gear=0;
    else if(!shift){
      // Separate up/down thresholds prevent hunting when cruising on a slope.
      if(needsShift()){
        gear++;shift=delay;
      }else if(gear>0&&v*drive[gear]<up*(['scania','fh16','actros'].includes(id)?.43+.09*gas:.20+.24*gas)){
        gear--;shift=delay;
        blip=.65;
      }
    }
    const clutch=launch===0?0:idle+(launch-idle)*gas*(.72+.28*Math.min(1,v*drive[0]/launch));
    // Approximate CVT engagement and load-dependent belt ratio with no shift cut.
    const target=id==='x350'?
      Math.min(red,Math.max(clutch,v*drive[0],idle+Math.min(1,v/7)*(1580+gas*4070)+gas*130)):
      Math.min(red,Math.max(clutch,v*drive[gear])+blip*580);
    rpm+=(target-rpm)*(1-Math.exp(-h*(shift?17:target>rpm?10:5.8)));
    sound.rpm=rpm;
    sound.gear=gear+1;
    if(!on)return;
    data={enabled:true,id,rpm,bore,brake,load:Math.max(gas,blip),rain,road:Math.min(1,v/32),
      cut:Math.min(1,shift/(delay*.58)),overrun};
    send?.();
  }
  sound.preview=id=>{lastID=null;sound(true,id,0,0,0)};
  return sound;
}
