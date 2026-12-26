// Arc length along the driving line, in metres including grade. Steering
// always goes through the same tyre and suspension model as manual input.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function navigation(geo,car){
 const pts=geo.route,n=pts.length-1;
 const s=[0],segments=[],limit=Array(n+1).fill(geo.jinshan?13.2:9.4);
 for(let i=0;i<n;i++){
  const [x,y,z]=pts[i],[a,b,c]=pts[i+1],dx=a-x,dz=c-z;
  const len=Math.hypot(dx,b-y,dz),plan=Math.hypot(dx,dz);
  s.push(s[i]+len);
  segments.push({x,z,dx,dz,len,plan,yaw:Math.atan2(dx,-dz)});
  if(geo.danda){
   limit[i]=geo.stations[i]<geo.gravel?11.6:geo.widths[i]<4.7?6.6:7.4;
   if(i>n-14)limit[i]=3.8;
  }else if(geo.taroko){limit[i]=geo.widths[i]>13?15.7:geo.widths[i]<7.2?7.5:11.8;if(i>n-12)limit[i]=4.6;}else if(geo.coast){limit[i]=geo.widths[i]>13.8?16.55:14.85;if(geo.mileage[i]>58000&&geo.mileage[i]<65000)limit[i]=10.4;if(i>n-12)limit[i]=4.6;}
  else if(geo.miyagi){limit[i]=geo.widths[i]<5.5?4.4:geo.widths[i]<7?9:13.2;if(i>n-9)limit[i]=4.2;}else if(geo.jinshan&&geo.widths[i]<8)limit[i]=geo.widths[i]<6.5?5.2:8.8;
 }
 // The approach behind the rider is scenery. Measure the trip from the gate.
 if(geo.gateStation){
  const origin=s[geo.spawns[0].index];
  for(let i=0;i<=n;i++)s[i]-=origin;
 }
 const length=s[n];
 // Limit lateral acceleration in bends and start braking before the apex.
 // On the island loop only, anticipate very tight bends at highway
 // junctions. Use the total heading change, including turns past 90 degrees.
 const ring=geo.ringPilot,newBend=ring?new Float32Array(n+1):null;
 limit[n]=0;
 for(let i=n-1;i>0;i--){
  const a=segments[i-1],b=segments[i];
  const curvature=Math.abs(Math.sin(b.yaw-a.yaw))*2/(a.plan+b.plan);
  if(ring){
   const angle=Math.acos(clamp(Math.cos(b.yaw-a.yaw),-1,1));
   const k=2*angle/(a.plan+b.plan);
   if(k>.053||angle>.72){
    const cap=Math.max(1.8,Math.min(7.6,Math.sqrt(2.5/k),angle>.93?2.4:8));
    for(let j=i;j>=0&&s[i]-s[j]<9;j--){limit[j]=Math.min(limit[j],cap);newBend[j]=1}
    for(let j=i;j<n&&s[j]-s[i]<8;j++){limit[j]=Math.min(limit[j],cap);newBend[j]=1}
   }
  }
  limit[i]=Math.min(limit[i],Math.sqrt(3.6/Math.max(.001,curvature)));
 }
 for(let i=n-1;i>=0;i--)limit[i]=Math.min(limit[i],Math.sqrt(limit[i+1]**2+5*segments[i].len));
 const campusFork=geo.trail===4?geo.network?.west?.join:null;
 let last=0,hasFix=false;
 function project(){
  let index=0,d2=Infinity,progress=0;
  // Most updates move less than one segment. Search globally after a jump.
  const local=geo.jinshan,lo=local?Math.max(0,last-24):0,hi=local?Math.min(n,last+25):n;
  function scan(from,to){
   for(let i=from;i<to;i++){
   const a=segments[i],x=car.x-a.x,z=car.z-a.z;
   if(x*x+z*z>d2+2*a.plan*Math.sqrt(d2)+a.plan*a.plan)continue;
   const t=clamp((x*a.dx+z*a.dz)/(a.plan*a.plan));
   const d=(x-t*a.dx)**2+(z-t*a.dz)**2;
   if(d<d2){index=i;d2=d;progress=s[i]+a.len*t}
   }
  }
  scan(lo,hi);
  const jumped=local&&d2>(geo.coast?100:64);
  if(jumped){scan(0,lo);scan(hi,n)}
  // The university junction occurs twice on the descent itinerary.
  // On a fresh fix or teleport use the direction of travel to break ties
  // between the two visits. A continuous trip keeps its local progress.
  if((!hasFix||jumped)&&campusFork!=null&&d2<36&&Math.cos(car.yaw-segments[index].yaw)<0){
   const onAscent=Math.abs(index-campusFork)<=6;
   if(onAscent||n-index<=8){
    const start=onAscent?n-8:campusFork-6,end=onAscent?n:campusFork+7;
    let best=d2+16;
    for(let i=Math.max(0,start);i<Math.min(n,end);i++){
     const a=segments[i];
     if(Math.cos(car.yaw-a.yaw)<.45)continue;
     const x=car.x-a.x,z=car.z-a.z,t=clamp((x*a.dx+z*a.dz)/(a.plan*a.plan));
     const d=(x-t*a.dx)**2+(z-t*a.dz)**2;
     if(d<best){best=d;d2=d;index=i;progress=s[i]+a.len*t}
    }
   }
  }
  hasFix=true;
  last=index;
  return {index,progress,remaining:length-progress,offset:Math.sqrt(d2)};
 }
 function drive(e){
  const {index,progress,remaining}=project();
  if(remaining<.48)return {gas:0,brake:0,turn:0,hand:true};
  let i=index;
  const look=Math.min(length,progress+(car.trailer?5.32:ring&&newBend[i]?2.25:geo.danda?1.65:geo.miyagi?1.95:3.25)+.46*Math.max(0,car.speed));
  while(i<n-1&&s[i+1]<look)i++;
  const a=segments[i],t=(look-s[i])/a.len;
  // Move closer to the centre of the much narrower, unmarked service road.
  let side=geo.coast?geo.laneOffset(i):geo.miyagi?geo.lane(geo.widths[i]):geo.jinshan?clamp((geo.widths[i]-5)*.47,.42,1.67):geo.north?.32+1.23*clamp(1-look/55):1.52;
  if(car.trailer?.attached){
   // A tridem axle tracks inside the kingpin's line. Lead right-hand
   // bends away from the shoulder, limited to this side of the road.
   let lo=i,hi=i;
   while(lo>0&&s[lo]>look-7)lo--;
   while(hi+1<n&&s[hi]<look+7)hi++;
   const curve=Math.sin(segments[hi].yaw-segments[lo].yaw)/Math.max(1,s[hi]-s[lo]);
   const margin=Math.max(.3,(geo.widths?.[i]||8)/2-1.82);
   const mid=geo.coast&&geo.divider?.[i]?1.84:.36;
   side=clamp(side-clamp(curve*42,-.44,1.69),Math.min(mid,margin),margin);
  }
  const x=a.x+t*a.dx-side*a.dz/a.plan-car.x,z=a.z+t*a.dz+side*a.dx/a.plan-car.z;
  const turn=remaining<2?0:Math.atan(2*car.wheelbase*Math.sin(Math.atan2(x,-z)-car.yaw)/Math.max(2,Math.hypot(x,z)))/car.steerLimit;
  const fraction=(progress-s[index])/segments[index].len;
  const v=Math.sqrt(limit[index]**2*(1-fraction)+limit[index+1]**2*fraction);
  let target=v*(1-.14*e.wet)*(car.trailer?.attached?.79:car.trailer?.91:1);
  if(geo.danda&&look>geo.gravel&&geo.trailHazard){
   const hazard=geo.trailHazard(look,side,e.wet);
   if(hazard)target*=1-.23*Math.max(hazard.mud,hazard.loose);
  }
  return {guided:!!geo.danda,gas:clamp(.8*(target-car.speed)),brake:clamp(.45*(car.speed-target)),hand:false,turn:clamp(turn,-1,1)};
 }
 return {length,project,drive,s};
}
