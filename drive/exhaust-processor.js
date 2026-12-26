// One engine cycle spans two crankshaft revolutions. Generate each exhaust
// event in time, so the period varies with rpm but the exhaust pipe does not.
const TAU=2*Math.PI;
// Large opposed cylinders, one exhaust stroke every 360 degrees.
// The two long silencers have a low pressure tail and a reflected wave.
function boxerResponse(rate){
  const n=Math.ceil(rate*.09),body=new Float32Array(n),crack=new Float32Array(n);
  const mode=(t,hz,life,attack)=>t<=0?0:Math.sin(TAU*hz*t)*Math.exp(-t/life)*(1-Math.exp(-t/attack));
  for(let j=0;j<n;j++){
    const t=j/rate-.0021;
    body[j]=.98*mode(t,65,.0129,.0013)+.51*mode(t,123,.009,.0011)
       +.29*mode(t,208,.0052,.00086)-.33*mode(t-.0054,82,.014,.0022)
       -.135*mode(t-.0031,192,.0058,.001);
    crack[j]=.42*mode(t,323,.0037,.00052)+.21*mode(t,561,.0024,.00042)
       +.15*mode(t,940,.00175,.00033)+.086*mode(t-.0013,1320,.0015,.00036);
  }
  return {body,crack};
}
const voices={
  m5:{pipe:[72,154,275,855],decay:.014,edge:.55,order:[1,.76,.94,.86,.98,.67,.92,.87]},
  revuelto:{pipe:[114,324,736,1640],decay:.010,edge:.69,order:[1,.91,.98,.9,.95,.93,.98,.89,1,.95,.98,.91]},
  e250:{pipe:[98,217,399,1060],decay:.009,edge:.29,order:[1,.92,.98,.9]},
  phantom:{pipe:[66,133,247,590],decay:.016,edge:.18,order:[1,.93,.96,.94,.98,.94,.99,.94,.97,.96,1,.95]},
  fh16:{pipe:[47,97,207,855],decay:.018,edge:.34,order:[1,.89,.96,1,.83,.94]},
  actros:{pipe:[57,116,264,1070],decay:.013,edge:.29,order:[1,.86,.95,.94,.81,.9]},
  scania:{pipe:[53,103,241,896],decay:.015,edge:.36,order:[1,.78,.93,.81,1,.96,.75,.91]},
  x350:{pipe:[92,204,478,1130],decay:.0108,edge:.34,order:[1]},
  r18:{order:[1,.974],firstGap:1,response:boxerResponse},
  porsche:{pipe:[94,194,381,843],decay:.0091,edge:.49,order:[1,.82,.902,1,.82,.902]},
  gtr:{pipe:[69,133,279,572],decay:.011,edge:.42,order:[1,.86,.97,.99,.86,.96]},
  // [pipe resonances in Hz, decay in seconds, timbre, strength of each firing]
  v960:  {pipe:[73,145,295,541],decay:.0115,edge:.235,order:[1,.978,.987,.964,.992,.975]},
  gt:    {pipe:[79,156,335,710], decay:.009, edge:.29, order:[1,.90,1.03,.94,1,.89]},
  ae86:  {pipe:[126,267,615,1190], decay:.0065, edge:.64, order:[1,.94,.91,1.02]},
  meteor350:{pipe:[72,147,298,692],decay:.017,edge:.25,order:[1]},
  super650:{pipe:[81,173,348,918],decay:.011,edge:.41,order:[1,.93],firstGap:270/360},
  cb200x:{dedicated:true},
  mt800:{pipe:[74,159,377,932],decay:.0095,edge:.49,order:[1,.956],firstGap:285/360},
  cb350: {pipe:[88,183,412,850], decay:.014, edge:.36, order:[1]},
  benelli:{order:[1], response:imperialeImpulse}
};

// The Imperiale has a short, rounded midrange attack, then the pipe rings
// on its own. Prepare the responses once, in seconds at the device rate.
function imperialeImpulse(rate){
  const n=Math.ceil(rate*.09);
  const body=new Float32Array(n),drum=new Float32Array(n),crack=new Float32Array(n);
  const ring=(t,hz,decay,rise)=>t<=0 ? 0 : Math.sin(TAU*hz*t)*Math.exp(-t/decay)*(1-Math.exp(-t/rise));
  for(let i=0;i<n;i++){
    const t=i/rate;
    body[i]=ring(t,111,.017,.0045)+.34*ring(t,52,.012,.003);
    drum[i]=.78*ring(t,88,.011,.0018)+.2*ring(t,48,.009,.002);
    crack[i]=1.1*ring(t-.0004,410,.0031,.0018)+.69*ring(t-.0011,248,.005,.002)
      +.33*ring(t,565,.004,.002)+.09*ring(t,1180,.003,.001);
  }
  return {body,drum,crack};
}

// Two pressure responses per pipe. A short, bright crack at the valve,
// followed by the lower tail and a delayed reflection from the outlet.
function impulse(rate,voice){
  const n=Math.ceil(rate*.09),body=new Float32Array(n),crack=new Float32Array(n);
  const {pipe:[a,b,c,d],decay,edge}=voice;
  const wave=(t,hz,span)=>Math.sin(TAU*hz*t)*Math.exp(-t/span);
  for(let i=0;i<n;i++){
    const t=i/rate,echo=t-1.05/a;
    body[i]=wave(t,a,decay)+.48*wave(t,b,.64*decay)
      -(echo>0?.26*wave(echo,a*1.34,decay*.7):0);
    crack[i]=edge*(.86*wave(t,c,.0038)+.5*wave(t,d,.0019)+.27*wave(t,d*2.34,.0011));
  }
  return {body,crack};
}

// Inserted into the existing engine processor for both AudioWorklet and LAN.
// Concrete tube with 5.105 m radius, source about 1.65 m left of the axis.
// Distances below are excess paths relative to the direct pipe-to-ear path.
class Bore {
  constructor(rate){
    const samples=t=>Math.max(1,Math.round(rate*t));
    this.left=samples(5.55/343);this.roof=samples(9.80/343);
    this.right=samples(12.12/343);this.cross=samples(18.99/343);
    this.history=new Float32Array(this.cross+1);
    // Four diffuse paths, each with its own absorption per metre. An
    // orthogonal scattering matrix preserves power before wall losses.
    this.a=new Float32Array(samples(.04121));
    this.b=new Float32Array(samples(.04789));
    this.c=new Float32Array(samples(.05977));
    this.d=new Float32Array(samples(.06733));
    const loss=line=>.5*Math.pow(.001,line.length/(1.47*rate));
    this.ga=loss(this.a);this.gb=loss(this.b);
    this.gc=loss(this.c);this.gd=loss(this.d);
    const lp=hz=>1-Math.exp(-2*Math.PI*hz/rate);
    this.low=lp(53);this.top=lp(5100);this.absorb=lp(1880);
    this.slew=1-Math.exp(-1/(rate*.034));
    this.flush=Math.ceil(rate*1.68);
    this.reset();
  }
  reset(){
    this.history.fill(0);
    this.a.fill(0);this.b.fill(0);this.c.fill(0);this.d.fill(0);
    this.i=this.ia=this.ib=this.ic=this.id=0;
    this.fa=this.fb=this.fc=this.fd=this.hp=this.lp=0;
    this.target=this.send=this.L=this.R=this.remaining=0;
  }
  active(bore,block){
    this.target=Math.min(1,Math.max(0,bore||0));
    if(this.target>0)this.remaining=this.flush;
    else if(this.remaining<=0){
      if(this.remaining<0)this.reset();
      return false;
    }else this.remaining=this.remaining>block?this.remaining-block:-1;
    return true;
  }
  step(pipe){
    // Ramp the send, never the return. After leaving the portal the sound
    // already in the tunnel continues to decay. No tyre, rain or EV input.
    this.send+=this.slew*(this.target-this.send);
    this.hp+=this.low*(pipe-this.hp);
    this.lp+=this.top*(pipe-this.hp-this.lp);
    const x=this.send*this.lp,h=this.history,k=this.i,n=h.length;
    h[k]=x;
    const l=h[k<this.left?k+n-this.left:k-this.left];
    const u=h[k<this.roof?k+n-this.roof:k-this.roof];
    const r=h[k<this.right?k+n-this.right:k-this.right];
    const m=h[k<this.cross?k+n-this.cross:k-this.cross];
    this.i=k+1===n?0:k+1;
    const a=this.fa+=this.absorb*(this.a[this.ia]-this.fa);
    const b=this.fb+=this.absorb*(this.b[this.ib]-this.fb);
    const c=this.fc+=this.absorb*(this.c[this.ic]-this.fc);
    const d=this.fd+=this.absorb*(this.d[this.id]-this.fd);
    this.a[this.ia]=x+this.ga*(a+b+c+d);
    this.b[this.ib]=x+this.gb*(a-b+c-d);
    this.c[this.ic]=x+this.gc*(a+b-c-d);
    this.d[this.id]=-x+this.gd*(a-b-c+d);
    if(++this.ia===this.a.length)this.ia=0;
    if(++this.ib===this.b.length)this.ib=0;
    if(++this.ic===this.c.length)this.ic=0;
    if(++this.id===this.d.length)this.id=0;
    // Near wall is louder to the left. A shared roof return and partially
    // correlated late field keep the pair usable on mono phone speakers.
    const mid=.176*u+.081*m+.144*(a+c);
    this.L=mid+.34*l+.10*r+.153*b+.063*d;
    this.R=mid+.15*l+.245*r-.052*b-.148*d;
  }
}

// Dedicated 184.4 cc SOHC single. All waveforms are procedural. Angular
// events follow the crank; reflection delays and silencers live in seconds.
// Acoustic resonance estimates are for a quiet stock pipe and airbox.
class ShortSingle {
  constructor(rate){
    this.rate=rate;
    // A positive opening lobe followed by rarefaction as in a vented box.
    // These short responses are sampled once, not recalculated every cycle.
    const n=Math.ceil(rate*.047);
    this.silencer=new Float32Array(n);
    this.port=new Float32Array(n);
    this.airbox=new Float32Array(n);
    this.head=new Float32Array(Math.ceil(rate*.014));
    this.dog=new Float32Array(Math.ceil(rate*.033));
    this.tail=new Float32Array(n);
    this.inlet=new Float32Array(n);
    const ring=(t,hz,decay,rise)=>t<=0?0:Math.sin(TAU*hz*t)*Math.exp(-t/decay)*(1-Math.exp(-t/rise));
    for(let i=0;i<n;i++){
      const t=i/rate;
      // Broad, damped modes prevent the loud "one note" of a bare resonator.
      const a=t-.00215;
      this.silencer[i]=.76*ring(a,118,.0067,.0012)+.55*ring(a,203,.0042,.0009)
        +.30*ring(a,338,.0029,.00065)+.16*ring(a,548,.0022,.00062)
        -.34*ring(a-.00438,139,.0074,.0016)-.17*ring(a-.00183,318,.0041,.00085)
        +.13*ring(a-.00826,114,.0058,.0015);
      this.port[i]=.31*ring(a,271,.0044,.00065)+.32*ring(a,466,.0031,.00044)
        +.20*ring(a,765,.0024,.00041)+.12*ring(a,1190,.00185,.00037)
        +.04*ring(a,2020,.00121,.00029)-.11*ring(a-.0028,591,.0028,.0005);
      this.airbox[i]=.78*ring(t,165,.0073,.0017)+.53*ring(t,312,.0048,.0012)
        -.21*ring(t-.00277,235,.0046,.0012)+.29*ring(t,486,.0035,.00087)
        +.12*ring(t,890,.0024,.00064);
      if(i<this.head.length)this.head[i]=.61*ring(t,388,.003,.00063)
        +.44*ring(t,728,.0022,.00046)+.35*ring(t,1310,.0016,.00031)
        +.23*ring(t,2340,.0011,.00018);
      if(i<this.dog.length)this.dog[i]=.70*ring(t,273,.006,.00062)
        +.53*ring(t,784,.004,.00036)+.40*ring(t,1610,.002,.00018)
        -.32*ring(t-.0057,418,.003,.00027)+.14*ring(t-.0057,1220,.0016,.00021);
    }
    const lp=hz=>1-Math.exp(-TAU*hz/rate);
    this.friction=lp(4900);
    this.helmet=lp(2760);
    this.roll=1-Math.exp(-1/(rate*.023));
    this.release=1-Math.exp(-1/(rate*.046));
    this.leak=Math.exp(-1/(rate*.005));
    this.intakeLeak=Math.exp(-1/(rate*.009));
    this.seatLeak=Math.exp(-1/(rate*.00155));
    this.clear();
  }
  clear(){
    this.tail.fill(0);this.inlet.fill(0);
    this.k=0;this.tolerance=1;
    this.gear=0;this.contact=0;
    this.mouth=this.snort=this.seat=this.detail=this.filtered=this.rider=0;
    this.seed=5473;
  }
  variation(){
    this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;
    return this.seed/2147483648-1;
  }
  blowdown(rev,g,cut,off,rolling){
    const parked=Math.max(0,1-rolling*16);
    const idle=Math.max(0,1-rev*4);
    // Off the throttle, deceleration fuel cut leaves a restrained pumping
    // pulse. Fuel resumes progressively as the clutch disengages at idle.
    const fill=Math.min(1,g*3.8);
    const decel=(1-idle)*(1-fill);
    const variation=this.variation();
    this.tolerance=1+(idle*.017+.0032)*variation;
    const fired=(.218+.232*g+.041*fill+.031*rev-.078*decel-.056*parked*g)
      *(1-.72*cut)*(1+variation*(.130-.070*rev)+off*.045*this.variation());
    const edge=(.34+.41*g+.41*rev+.16*g*rev)*(.95+.12*this.variation());
    // The crank stays uninterrupted by gear and load changes. No extra
    // exhaust ignition is added when closing the throttle.
    const {tail,silencer,port}=this;
    let p=this.k;
    for(let i=0;i<tail.length;i++){
      tail[p]+=fired*(silencer[i]+edge*port[i]);
      if(++p===tail.length)p=0;
    }
    this.mouth=fired*(.48+.35*rev+.14*g);
  }
  breathe(rev,g,cut){
    // Intake starts close to exhaust TDC, after blowdown. Charge noise
    // grows near peak torque and follows throttle, not road speed.
    const torque=1-.50*(rev-.62)**2;
    const pull=(.051+(.196+.087*rev)*g)*torque*(1-.78*cut)*(1+.066*this.variation());
    const {inlet,airbox}=this;
    let p=this.k;
    for(let i=0;i<inlet.length;i++){
      inlet[p]+=pull*airbox[i];
      if(++p===inlet.length)p=0;
    }
    this.snort=pull;
  }
  // Engine case and gearbox impulses travel to the rider separately from
  // the exhaust and must never be sent to the tailpipe reverberator.
  strike(response,gain){
    let p=this.k;
    for(let i=0;i<response.length;i++){
      this.inlet[p]+=response[i]*gain;
      if(++p===this.inlet.length)p=0;
    }
  }
  generate(e,out,state,wet,right){
    const {rpm,load,cut,rain,road,overrun}=state;
    const dt=1/this.rate;
    // One power stroke per two crank revolutions. At 1500 rpm the exhaust
    // interval is 80 ms; the crank and counterbalance turn at 25 Hz.
    const target=rpm/120;
    if(e.id!=='cb200x'){
      this.clear();
      e.id='cb200x';e.phase=.985;e.fire=0;
      e.freq=target;e.load=load;e.cut=cut;e.overrun=0;
      e.noiseLow=e.noiseMid=e.noiseHigh=0;
    }
    if(state.gear&&this.gear!==state.gear){
      if(this.gear&&cut>.2)this.contact=Math.round(.086*this.rate);
      this.gear=state.gear;
    }
    const slow=Math.max(0,Math.min(1,(2400-rpm)/900));
    const wander=1+slow*(.012*Math.sin(6.4*e.clock)+.006*Math.sin(16.71*e.clock));
    const accel=load>e.load?this.roll:this.release;
    const drift=1-Math.exp(-dt/Math.min(.058,Math.max(.014,(state.h||.02)*.48)));
    const rider=state.rider?1:0;
    const {tail,inlet,friction}=this;
    const {bass,mid,upper,highPass}=e;
    for(let i=0;i<out.length;i++){
      e.freq+=(target*wander*this.tolerance-e.freq)*drift;
      e.load+=(load-e.load)*accel;
      e.cut+=(cut-e.cut)*dt*63;
      this.rider+=(rider-this.rider)*dt*12;
      e.overrun+=(overrun-e.overrun)*this.roll;
      e.rain+=(rain-e.rain)*dt*8;
      e.road+=(road-e.road)*dt*8;
      const rev=Math.min(1,Math.max(0,(e.freq-12.5)/62.5));
      const g=e.load;
      const last=e.phase;
      e.phase+=e.freq*dt;
      if(e.phase>=1){
        e.phase-=1;
        this.blowdown(rev,g,e.cut,e.overrun,e.road);
      }
      // Separate free-running crank, valve seats and enclosed induction.
      if(last<.285&&e.phase>=.285)this.breathe(rev,g,e.cut);
      if(last<.35&&e.phase>=.35||last<.634&&e.phase>=.634)
        this.seat=(.036+.037*rev)*(1+.15*this.variation());
      if(last<.822&&e.phase>=.822)
        this.strike(this.head,(.042+.043*g-.011*rev)*(1-.75*e.cut)*(1+.14*this.variation()));
      if(this.contact>0&&--this.contact===0)this.strike(this.dog,.095+.02*this.variation());
      e.seed=(Math.imul(e.seed,1664525)+1013904223)>>>0;
      const white=e.seed/2147483648-1;
      e.noiseLow+=(white-e.noiseLow)*bass;
      e.noiseMid+=(white-e.noiseMid)*mid;
      e.noiseHigh+=(white-e.noiseHigh)*upper;
      this.detail+=(white-this.detail)*friction;
      const turbulence=e.noiseMid-e.noiseLow;
      const metal=this.detail-e.noiseMid;
      const p=TAU*e.phase;
      const open=g*(1-.85*e.cut);
      const crank=Math.sin(2*p+.30);
      const vibration=(.010+.014*rev+.027*open)*crank
        +(.008+.020*rev+.036*open)*Math.sin(4*p-1.52)
        +(.005+.026*rev+.020*open)*Math.sin(6*p+1.18);
      // Mild cyclic speed variation, valve closure and primary gear whirr.
      const valve=metal*(this.seat+.007+rev*.014)+(.010+.018*rev)*(e.noiseHigh-e.noiseLow)
        +(.003+.006*rev)*Math.sin(12*p+.66)
        +(.0022+.002*rev+.002*open)*Math.sin(44*p+.95*crank);
      const whine=(.004+.018*open+.008*rev)*Math.sin(8*p-1.78)
        +(.003+.010*open+.002*rev)*Math.sin(10*p+.7);
      const air=inlet[this.k]+this.snort*(.73*turbulence+.17*e.noiseHigh)+whine
        +(.032+.122*open+.05*rev)*e.noiseLow;
      const pipe=tail[this.k]+this.mouth*(.48*turbulence+.12*(e.noiseHigh-e.noiseLow));
      this.mouth*=this.leak;
      this.snort*=this.intakeLeak;
      this.seat*=this.seatLeak;
      inlet[this.k]=tail[this.k]=0;
      if(++this.k===tail.length)this.k=0;
      if(wet)e.bore.step(pipe);
      // The rider sits ahead of the tailpipe and closer to the induction
      // tract. Only direct sound is attenuated by exhaust orientation.
      const source=pipe*(1-.31*this.rider)+vibration+valve+air*(1+.30*this.rider);
      this.filtered+=this.helmet*(source-this.filtered);
      const raw=source+(.40+.47*this.rider)*(this.filtered-source);
      e.dc+=(raw-e.dc)*highPass;
      const environment=e.noiseMid*e.rain*.176+e.noiseLow*e.road*(.105+.112*e.road*this.rider);
      const dry=1.29*(raw-e.dc)+environment;
      if(wet){
        const l=.91*Math.tanh(dry+e.bore.L);
        const r=.91*Math.tanh(dry+e.bore.R);
        out[i]=right?l:.5*(l+r);
        if(right)right[i]=r;
      }else out[i]=.91*Math.tanh(dry);
    }
    e.clock+=out.length*dt;
  }
}

export class Exhaust {
  constructor(rate){
    this.rate=rate;
    this.bore=new Bore(rate);
    this.ramp=Math.max(1,Math.round(rate*.006));
    this.oldL=this.oldR=this.fade=0;
    this.cb200x=new ShortSingle(rate);
    this.responses={};
    for(const id in voices){
      const voice=voices[id];
      if(voice.dedicated)continue;
      this.responses[id]=voice.response ? voice.response(rate) : impulse(rate,voice);
    }
    const LP=hz=>1-Math.exp(-TAU*hz/rate);
    this.bass=LP(420);this.mid=LP(1640);this.upper=LP(3700);this.highPass=LP(24);
    this.buffer=new Float32Array(Math.ceil(rate*.09));
    this.read=0;
    this.phase=0;
    this.fire=0;
    this.clock=0;
    this.noiseLow=this.noiseMid=this.noiseHigh=this.breath=0;
    this.seed=1337;
    this.freq=this.load=this.cut=this.rain=this.road=this.overrun=0;
    this.dc=0;
  }
  // Add one exhaust pulse, preserving the decaying tails from earlier
  // events. Cylinder balance and small cycle variation keep the sound alive.
  ignite(level,opening){
    const {body,crack}=this.responses[this.id],dst=this.buffer;
    let p=this.read;
    for(let i=0;i<dst.length;i++){
      dst[p]+=level*(body[i]+opening*crack[i]);
      if(++p===dst.length)p=0;
    }
    this.breath=level*opening;
  }
  igniteImperiale(rev,variation,lift,burble){
    const g=this.load;
    // A stationary blip has a brighter edge and less low-end load.
    // Fade it out over the first 2 m/s of take-off (road = speed / 32).
    const flare=g*Math.max(0,1-16*this.road);
    const edge=1.24+.17*g+.67*flare+.23*this.overrun+.55*burble-.8*g*(1-g);
    const opening=edge*(1+(variation-1)*1.5);
    const pressure=.3+.15*g-.08*rev*(1-g)-.11*flare;
    const level=pressure*variation*(1-.64*this.cut)*(1+lift*.6);
    const {body,drum,crack}=this.responses.benelli,dst=this.buffer;
    let p=this.read;
    for(let i=0;i<dst.length;i++){
      dst[p]+=level*((1-rev)*body[i]+rev*drum[i]+opening*crack[i]);
      if(++p===dst.length)p=0;
    }
    this.breath=level*opening;
  }
  render(out,state,right){
    const id=state?.enabled?state.id:null;
    if(this.id!==id){
      if(this.bore.remaining)this.bore.reset();
      this.fade=id?this.ramp:0;
      this.fromL=this.oldL;this.fromR=this.oldR;
      if(this.id&&id){
        this.buffer.fill(0);this.dc=this.breath=0;
      }
    }
    const wet=!!voices[id]&&this.bore.active(state.bore,out.length);
    this.generate(out,state,wet,right);
    if(right&&!wet)right.set(out);
    // Smooth vehicle changes in the garage. Master mute stays downstream.
    for(let i=0;i<out.length&&this.fade;i++){
      const f=--this.fade/this.ramp;
      out[i]+=(this.fromL-out[i])*f;
      if(right)right[i]+=(this.fromR-right[i])*f;
    }
    this.oldL=out[out.length-1];
    this.oldR=right?right[right.length-1]:this.oldL;
  }
  generate(out,state,wet,right){
    if(!state?.enabled){
      if(this.id){
        this.id=null;this.buffer.fill(0);
        this.dc=this.rain=this.road=this.breath=0;
      }
      out.fill(0);
      return;
    }
    const {id,load,rpm,cut,rain,road,overrun}=state;
    if(id==='cb200x')return this.cb200x.generate(this,out,state,wet,right);
    if(id==='tesla'||id==='gogoro'){
      if(this.id!==id){this.id=id;this.phase=0;this.freq=0;this.buffer.fill(0)}
      const dt=1/this.rate,scooter=id==='gogoro';
      for(let j=0;j<out.length;j++){
        this.freq+=(rpm/60*(scooter?5:3)-this.freq)*dt*31;
        this.phase=(this.phase+this.freq*dt)%1;
        this.load+=(load-this.load)*dt*24;
        this.road+=(road-this.road)*dt*12;
        this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
        const white=this.seed/2147483648-1;
        this.noiseLow+=(white-this.noiseLow)*this.bass;
        this.noiseMid+=(white-this.noiseMid)*this.mid;
        const a=TAU*this.phase;
        const motor=(Math.sin(a)+.32*Math.sin(2*a)+.16*Math.sin(4*a))*Math.min(1,this.freq*.017)*(.013+.042*this.load);
        out[j]=motor*(scooter?1:.59)+this.noiseLow*this.road*.193+this.noiseMid*rain*.091;
      }
      return;
    }
    const truck=['scania','fh16','actros'].includes(id),boxer=id==='r18',imperiale=id==='benelli',sports=id==='ae86',voice=voices[id];
    const order=voice.order,n=order.length,dt=1/this.rate,target=rpm*n/120;
    const twin=n===2,single=n===1;
    if(id!==this.id){
      this.id=id;
      this.fire=0;this.phase=.97;
      this.freq=target;this.load=load;this.cut=cut;this.overrun=0;
    }
    if(truck){
      if(this.truckBrake>.15&&state.brake<.04)this.release=.39*this.truckBrake;
      this.truckBrake=state.brake||0;
    }else this.release=this.truckBrake=0;
    const smooth=dt*40,airLoss=Math.exp(-dt/(single ? .009 : .004));
    const {bass,mid,upper,highPass}=this;
    const idleWander=rpm<1450 ? (imperiale ? .018 : .005) : .0018;
    const wobble=1+idleWander*(Math.sin(7*this.clock)+.4*Math.sin(22*this.clock));
    for(let i=0;i<out.length;i++){
      this.freq+=(target*wobble-this.freq)*smooth;
      this.load+=(load-this.load)*smooth;
      this.cut+=(cut-this.cut)*dt*95;
      this.overrun+=(overrun-this.overrun)*smooth;
      this.rain+=(rain-this.rain)*dt*8;
      this.road+=(road-this.road)*dt*8;
      this.phase+=this.freq*dt;
      const g=this.load,off=this.overrun;
      // Crossfade pipe modes as the single climbs from 3120 to 4920 RPM.
      const rev=imperiale ? Math.min(1,Math.max(0,(this.freq-26)/15)) : 0;
      if(this.phase>=1){
        // The twins fire twice per 720°. The 800MT has 285°/435° gaps
        // whereas the Super Meteor has 270°/450° gaps.
        this.phase-=twin?(this.fire===0?voice.firstGap:2-voice.firstGap):1;
        const variation=.95+.1*Math.random();
        // Intermittent combustion on the overrun. Occasionally leave a
        // stronger, sharper pulse among the quiet ones after throttle lift.
        const burble=off>0&&Math.random()<4/target ? off : 0;
        const lift=off*(Math.random()-.79)+burble;
        if(boxer){
          const speed=Math.min(1,Math.max(0,(this.freq-15.83)/80));
          const fuel=(.304+.235*g-.137*speed*(1-g))*(1-.8*this.cut);
          this.ignite(fuel*order[this.fire]*variation,.36+.76*g+.27*speed+.13*off);
        }else if(imperiale){
          this.igniteImperiale(rev,variation,lift,burble);
        }else{
          const opening=.42+1.24*g+.45*off+burble;
          const gain=twin?.217+.29*g:(single ? .31 : sports ? .16 : .137)+g*(single ? .34 : sports ? .21 : .17);
          this.ignite(gain*order[this.fire]*variation*(1-.81*this.cut)*(1+lift*.87),opening);
        }
        this.fire=(this.fire+1)%n;
      }
      // Noise through the valve, tyre hiss and rain share a broadband source.
      this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
      const white=this.seed/2147483648-1;
      this.noiseLow+=(white-this.noiseLow)*bass;
      this.noiseMid+=(white-this.noiseMid)*mid;
      this.noiseHigh+=(white-this.noiseHigh)*upper;
      const air=imperiale ? (this.noiseMid-this.noiseLow)*this.breath*.36+.078*this.noiseLow :
        (this.noiseHigh-this.noiseLow)*this.breath*(sports ? .87 : .60);
      this.breath*=airLoss;
      // Crank-order vibration & intake resonances. Keep the thumper's
      // inter-pulse gaps clear, especially when waiting at the lights.
      // Follow crank angle through the short gap for the 800MT intake.
      // Resetting to zero with each exhaust event would click at high rpm.
      const p=(id==='mt800'&&this.fire===1?this.phase+voice.firstGap:this.phase)*TAU;
      let tone;
      if(truck){
        const load=g*(1-.87*this.cut);
        this.turbo=(this.turbo||0)+(load-(this.turbo||0))*dt*3.8;
        this.whistle=((this.whistle||0)+(410+this.turbo*1640+this.freq*1.36)*dt)%1;
        this.release=(this.release||0)*(1-dt*6.3);
        tone=(.077+.147*load)*Math.sin(p)+(.036+.073*load)*Math.sin(2*p+.83)
          +(.025+.032*load)*Math.sin((this.phase+this.fire)*Math.PI)
          +this.turbo*(.018*Math.sin(this.whistle*TAU)+.083*(this.noiseMid-this.noiseLow))
          +this.release*(this.noiseHigh-this.noiseLow);
      }else if(boxer){
        const draw=g*(1-.86*this.cut),rev=Math.min(1,this.freq/95.8);
        const intake=(.042+.086*draw)*Math.sin(p-.28)
          +(.019+.052*draw)*Math.sin(2*p+.74)+(.011+.027*draw)*Math.sin(3*p+.44);
        const rocker=Math.max(0,Math.cos(2*p-.59))**6;
        const valves=(this.noiseHigh-this.noiseMid)*(.013+(.048+.047*rev)*rocker);
        tone=intake+valves+(.003+.008*rev)*Math.sin(6*p+.45)
          +(.025+.16*draw)*this.noiseLow;
      }else if(imperiale){
        // Under load the second and sixth orders dominate. On lift-off,
        // leave a quieter fundamental and a more audible fourth order.
        const pull=.025*Math.sin(2*p)+rev*(.09*Math.sin(2*p+1.45)
          +.057*Math.sin(3*p-2.4)+.064*Math.sin(6*p-1.4));
        const coast=rev*(.041*Math.sin(p+1)+.036*Math.sin(4*p-1.1));
        tone=((.15+g)*pull+(1-g)*coast)*(1-.64*this.cut);
      }else{
        const intake=single ? .018*Math.sin(4*p)+.014*this.noiseMid : (sports?
          .072*Math.sin(p)+.036*Math.sin(2*p+.5)+.033*Math.sin(4*p+.9):
          .081*Math.sin(p)+.038*Math.sin(2*p+.35)+.017*Math.sin(3*p));
        tone=intake*(.15+g)*(1-.88*this.cut);
      }
      const pipe=this.buffer[this.read]+air;
      const raw=pipe+tone;
      if(wet)this.bore.step(pipe);
      this.buffer[this.read]=0;
      if(++this.read===this.buffer.length)this.read=0;
      this.dc+=(raw-this.dc)*highPass;
      const environment=this.noiseMid*this.rain*.176+this.noiseLow*this.road*.105;
      const dry=1.22*(raw-this.dc)+environment;
      if(wet){
        const l=.91*Math.tanh(dry+this.bore.L);
        const r=.91*Math.tanh(dry+this.bore.R);
        out[i]=right?l:.5*(l+r);
        if(right)right[i]=r;
      }else out[i]=.91*Math.tanh(dry);
    }
    this.clock+=out.length*dt;
  }
}

if(typeof AudioWorkletProcessor!=='undefined'){
  class ExhaustProcessor extends AudioWorkletProcessor{
    constructor(){
      super();
      this.engine=new Exhaust(sampleRate);
      this.port.onmessage=e=>{this.state=e.data};
    }
    process(inputs,outputs){
      this.engine.render(outputs[0][0],this.state,outputs[0][1]);
      return true;
    }
  }
  registerProcessor('mountain-exhaust',ExhaustProcessor);
}
