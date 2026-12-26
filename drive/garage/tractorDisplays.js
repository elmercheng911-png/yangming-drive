// S20 Highline digital displays. No imagery from the brochure is embedded.
// Scale locations and colour hierarchy follow Smart Dash pp.4–5. Navigation
// is drawn from the active game route. Pressures, range and coaching scores
// are game estimates, entirely local to this rig and not driving controls.
import {navigation} from '../navigation.js';
const {PI,sin,cos,round,min,max,abs,hypot}=Math;
const cap=(n,a=0,b=1)=>min(b,max(a,n));
const frost='#eff8ff',aqua='#41f3dd',muted='#a3bdd3';
function label(c,v,x,y,h,fill=frost,align='center',weight=600,width=2000){
 c.font=weight+' '+h+'px "Segoe UI","Microsoft JhengHei",sans-serif';
 c.textAlign=align;c.textBaseline='middle';c.fillStyle=fill;c.fillText(String(v),x,y,width);
}
function rect(c,x,y,w,h,r,fill){
 c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function line(c,fill,w,...p){
 c.beginPath();c.lineWidth=w;c.strokeStyle=fill;c.lineJoin='round';c.lineCap='round';
 for(const v of p)c.lineTo(...v);c.stroke();
}
function disk(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
}
function polygon(c,colour,pts){
 c.fillStyle=colour;c.beginPath();for(const v of pts)c.lineTo(...v);c.closePath();c.fill();
}
const glyphs={
 lamp:'M1 5Q7 12 1 20L-4 20Q-6 12 -4 5Z M-8 6L-17 9M-8 10L-17 13M-8 14L-17 17M-8 18L-17 21',
 pump:'M3 22V3H15V22M2 22H16M3 11H15M15 12C21 12 15 20 20 20Q22 20 22 17V8L18 4M20 6V10H22',
 water:'M0 21Q3 18 6 21T12 21T18 21T24 21 M6 14L11 2 16 14Q16 19 11 19Q6 18 6 14 M19 5V14M17 12L19 14L22 12',
 thermometer:'M9 14V4A3 3 0 0 1 15 4V14A5 5 0 1 1 9 14M12 8V18 M18 4H21 M18 8H21 M18 12H21',
 lorry:'M2 3H18V14H2ZM18 7H21L24 11V17H22M1 17H4M9 17H16M9 18A2.5 2.5 0 1 1 4 18A2.5 2.5 0 0 1 9 18M22 18A2.5 2.5 0 1 1 17 18A2.5 2.5 0 0 1 22 18',
 cab:'M4 20V5L6 3H18L20 5V20H4M4 13H20M7 16H9M15 16H17M6 21V23M18 21V23M2 7V11M22 7V11',
 road:'M2 20L10 4M22 20L14 4M12 19V13M12 10V7',
 foot:'M1 18L11 16 13 6 16 6 16 14 22 17V20H1ZM3 11L7 5M6 11L10 5',
 dial:'M4 19A10 10 0 1 1 20 19M12 12L19 5M12 11A2 2 0 1 1 11 14ZM4 12H6M12 4V6M18 12H20M9 20H15',
 eye:'M1 12Q12 -2 23 12Q12 26 1 12ZM8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12',
 home:'M2 11L12 3 22 11V21H15V14H9V21H2Z',
 apps:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 music:'M7 4L18 2V15A3 3 0 1 1 15 12H18M7 4V18A3 3 0 1 1 4 15H7M7 8L18 6',
 nav:'M2 10L22 2 14 22 11 13Z',
 phone:'M6 1H18V23H6ZM10 20H14',
 layers:'M2 8L12 3 22 8 12 13ZM2 12L12 17 22 12M2 16L12 21 22 16',
 bend:'M12 22V11Q12 6 17 6H22L18 2M22 6L18 10M9 13L3 7M3 11V7H7',
 cog:'M6 6L8 7 11 4 14 4 17 7 20 7 21 11 19 14 19 17 16 20 13 19 9 20 6 18 6 15 3 13 4 9ZM9 12A3 3 0 1 1 15 12A3 3 0 0 1 9 12',
 fan:'M12 10Q6 0 12 1T14 10Q24 3 23 12T14 14Q19 23 12 23T10 14Q0 21 1 12T10 10Z',
 arrow:'M3 12H22M11 4L3 12 11 20',
 seat:'M4 5A2 2 0 1 1 8 5A2 2 0 1 1 4 5M7 10L10 15H17L15 21M3 10L8 19H13M15 5L22 8 15 11M22 8H12',
};
const icons={};
function icon(c,key,x,y,size,colour=frost,stroke=2){
 c.save();c.translate(x-size*.5,y-size*.5);c.scale(size/24,size/24);
 c.lineCap='round';c.lineJoin='round';c.strokeStyle=colour;c.lineWidth=stroke;
 c.stroke(icons[key]??=new Path2D(glyphs[key]));c.restore();
}
function circ(c,x,y,v,col){
 disk(c,x,y,10,col);disk(c,x,y,7,'#081328');
 label(c,v,x,y-1,12,col);
 for(const s of [-1,1])line(c,col,2,[x+s*11,y-7],[x+s*13,y-3],[x+s*13,y+3],[x+s*11,y+7]);
}
function star(c,x,y,lit){
 const p=[];
 for(let i=0;i<10;i++)p.push([x+sin(i*PI/5)*(i%2?4.6:10),y-cos(i*PI/5)*(i%2?4.6:10)]);
 polygon(c,lit?frost:'#60718c',p);
 if(!lit)polygon(c,'#081224',p.map(([a,b])=>[x+(a-x)*.58,y+(b-y)*.58]));
}
function zone(c,x,y,val,len){
 line(c,'#48526a',3,[x,y],[x+len,y]);line(c,aqua,3,[x,y],[x+len*val,y]);
 for(let j=0;j<4;j++)line(c,frost,1.8,[x+j*len/4,y+5],[x+(j+.81)*len/4,y+5]);
}
function clusterDraw(c,t){
 c.save();c.scale(c.canvas.width/1024,c.canvas.height/402);
 const bg=c.createRadialGradient(506,385,6,505,440,560);
 bg.addColorStop(0,'#123c85');bg.addColorStop(.46,'#07183f');bg.addColorStop(.84,'#010614');bg.addColorStop(1,'#01030a');
 rect(c,0,0,1024,402,0,bg);
 const shade=c.createLinearGradient(0,0,0,363);
 shade.addColorStop(0,'#000107');shade.addColorStop(.54,'#000105c9');shade.addColorStop(1,'#00050f15');
 rect(c,0,0,1024,402,0,shade);
 // Recessed centre with perspective ribs and the two inward-reading scales.
 for(const s of [-1,1]){
  polygon(c,'#00021046',[[512+s*256,2],[512+s*298,0],[512+s*236,402],[512+s*197,402]]);
  for(let i=0;i<4;i++){
   line(c,'#0e2751',1.6,[512+s*(185-i*32),282],[512+s*(239-i*57),401]);
  }
  const pt=f=>[512+s*(209+61*f),310-267*f];
  const rpm=s===1,amount=cap(rpm?t.rev/2500:t.speed/120);
  line(c,'#566884',2.7,pt(0),pt(1));
  line(c,'#d6edff',1.65,pt(0),pt(1));
  if(rpm){
   line(c,'#69da9c',4,pt(.4),pt(.58));
   line(c,'#ff364c',4.75,pt(.875),pt(1));
  }
  const steps=rpm?25:24;
  for(let i=0;i<=steps;i++){
   const f=i/steps,[x,y]=pt(f),v=rpm?i:i*5;
   const near=1-cap(abs(f-amount)*2.8),major=i%(rpm?5:4)===0;
   c.globalAlpha=.24+.76*near;
   line(c,frost,major?2.65:1.65,[x,y],[x-s*(major?12:6.5),y]);
   if(major&&i!==0)label(c,v,x-29*s,y,15+near*5,frost);
  }
  c.globalAlpha=1;
  line(c,aqua,4,pt(0),pt(amount));
  const [x,y]=pt(amount);
  line(c,aqua,4,[x+4*s,y],[x-19*s,y]);disk(c,x-14*s,y,5,frost);
  label(c,rpm?'rpm ×100':'km/h',512+s*193,331,14,muted);
 }
 label(c,t.speed,511,53,68,'#f9fdff','center',650);
 label(c,'km/h',590,44,16);label(c,t.shift,647,44,25,aqua);
 icon(c,t.attached?'lorry':'cab',705,44,26);
 if(t.lights)icon(c,'lamp',123,56,30,'#61f9a1');
 if(t.park)circ(c,848,56,'P','#ff584b');
 if(t.auto)icon(c,'dial',889,56,25,aqua);
 // The real Smart Dash uses a central page between scales. Show the current
 // journey instead of permanently reproducing the brochure's audio settings.
 const card=c.createLinearGradient(0,120,0,287);
 card.addColorStop(0,'#16253a');card.addColorStop(.65,'#132745');card.addColorStop(1,'#064a7e');
 label(c,t.reverse?'Reverse':'Trip information',512,111,20);
 icon(c,t.reverse?'cab':'road',365,111,21);
 rect(c,348,132,328,157,6,card);
 rect(c,348,132,328,46,5,'#486b91');
 label(c,t.place,365,154,21,'#fff','left',600,213);label(c,t.attached?'40 FT':'4×2',658,154,17,'#d3eeff','right');
 label(c,'Distance',365,201,19,frost,'left');label(c,t.distance,658,201,21,aqua,'right');
 line(c,'#6084a861',1,[364,223],[659,223]);
 label(c,'Engine speed',365,254,18,frost,'left');label(c,t.rev+' rpm',658,254,20,frost,'right');
 // Dual circuits and parking reservoir. These respond to service brake use.
 for(const [i,v] of t.pressure.entries()){
  const y=149+i*49;circ(c,50,y,['1','2','P'][i],frost);zone(c,80,y-2,v,131);
 }
 for(const [i,key] of ['road','foot','dial','eye'].entries()){
  const y=135+35*i;
  icon(c,key,815,y,23);
  for(let j=0;j<5;j++)star(c,856+j*28,y,j<t.ratings[i]);
 }
 // Fuel, time, temperature (only if live), DEF, trip and lane index.
 icon(c,'pump',21,374,21);zone(c,43,371,t.fuel,57);
 label(c,t.range+' km',122,374,18,frost,'left');
 label(c,t.time,375,374,20);
 label(c,t.temp,669,374,18);
 for(const s of [-1,1])line(c,'#b7cee8',2.5,[512+17*s,372],[512+23*s,397]);
 label(c,'T₁   '+t.trip.toFixed(1)+' km',892,374,18,frost,'right');
 icon(c,'water',922,373,23);zone(c,942,371,t.def,62);
 c.restore();
}
// Rebuild a compact north-up background when the truck leaves its cached
// neighbourhood. Terrain, coast, roads and junctions come from the game.
function survey(g,car){
 const size=352,bmp=document.createElement('canvas');bmp.width=bmp.height=size;
 const ctx=bmp.getContext('2d'),stride=g.atlasHeight?2:4;
 const dem=document.createElement('canvas');
 dem.width=dem.height=size/stride;
 const pixels=ctx.createImageData(dem.width,dem.height);
 const x0=car.x,z0=car.z,step=g.coast?22:13;
 const height=g.atlasHeight||g.height;
 const X=x=>size/2+(x-x0)/step,Z=z=>size/2+(z-z0)/step;
 // Subsample the height field. Intersections and roads retain their full
 // resolution, even for the routes that have no dedicated overview DEM.
 for(let z=0,k=0;z<size;z+=stride){
  let last=0;
  for(let x=0;x<size;x+=stride){
   const h=height?.call(g,x0+(x-size/2)*step,z0+(z-size/2)*step)||0;
   const sea=h<.26,grade=cap((h-last)*.32,-10,9),land=cap(h/22,0,14);
   pixels.data[k++]=sea?2:4+land*.56+grade;
   pixels.data[k++]=sea?10:39+grade+land;
   pixels.data[k++]=sea?19:41+grade+land*.86;
   pixels.data[k++]=255;last=h;
  }
 }
 dem.getContext('2d').putImageData(pixels,0,0);
 ctx.drawImage(dem,0,0,size,size);
 function trace(points,w,colour){
  if(!points?.length)return;
  ctx.strokeStyle=colour;ctx.beginPath();ctx.lineWidth=w;ctx.lineJoin='round';
  for(const p of points)ctx.lineTo(X(p[0]),Z(p[2]));
  ctx.stroke();
 }
 for(const r of g.roads||[]){
  const a=r.points?.[0];if(!a||r.points===g.route||abs(X(a[0])-176)>375||abs(Z(a[2])-176)>375)continue;
  trace(r.points,r.width>7?1.4:.78,'#41716e');
 }
 if(g.river?.river)trace(g.river.river,1.88,'#327ca2');
 for(const r of g.network?.paths||[])if(r?.route&&r.route!==g.route)trace(r.route,1.14,'#589493');
 return {bmp,x0,z0,step};
}

function mapDraw(c,t,g,nav,car,loc,base){
 c.save();c.scale(c.canvas.width/960,c.canvas.height/576);
 rect(c,0,0,960,576,0,'#010409');
 const fade=c.createLinearGradient(0,26,0,570);fade.addColorStop(0,'#03070d');fade.addColorStop(1,'#102244');
 rect(c,0,0,66,576,0,fade);
 for(const [i,s] of ['cab','home','apps','music','nav','phone'].entries()){
  const y=46+i*95.3;
  if(i===4){rect(c,0,y-47,66,88,1,'#275284');label(c,'Navigation',33,y+18,10)}
  icon(c,s,33,y-(i===4?9:0),26);
 }
 icon(c,'arrow',106,65,28);label(c,'Route',143,64,21,frost,'left');
 disk(c,106,116,8,frost);disk(c,106,116,4,'#020608');
 label(c,'Current position',128,115,17,frost,'left');
 line(c,frost,1.7,[325,110],[334,118],[343,110]);
 const stops=(g?.spawns||[]).filter(p=>loc&&p.index>loc.index&&nav.s[p.index]>loc.progress).slice(0,5);
 if(loc&&stops.length<5&&nav.length-loc.progress>.1&&
    (!stops.length||nav.length-nav.s[stops.at(-1).index]>100)){
   stops.push({index:g.route.length-1,name:g.coast?'終點':g.miyagi?'釣石神社':g.danda?'七彩湖':g.taroko?'天祥':'終點'});
 }
 for(const [i,p] of stops.entries()){
  const y=143+i*65;
  rect(c,84,y,264,58,4,'#14233d');disk(c,108,y+29,14,'#060e1c');label(c,i+1,108,y+29,14);
  label(c,p.name||'Destination',133,y+17,17,frost,'left',600,176);
  label(c,((nav.s[p.index]-loc.progress)/1000).toFixed(1)+' km',133,y+41,15,muted,'left');
  for(let k=-1;k<=1;k++)line(c,muted,1.7,[320,y+29+k*5],[338,y+29+k*5]);
 }
 // Route map. Same metre frame as the vehicle and no invented links.
 if(loc&&base){
  c.save();c.beginPath();c.rect(360,105,597,384);c.clip();
  const k=1.91,s=k/base.step;
  const X=x=>661+s*(x-car.x),Y=z=>302+s*(z-car.z);
  c.drawImage(base.bmp,X(base.x0)-176*k,Y(base.z0)-176*k,352*k,352*k);
  const route=g.route;
  const start=max(0,loc.index-2200),end=min(loc.index+2200,route.length-1);
  const trace=(a,b,h,col)=>{
   c.beginPath();c.lineWidth=h;c.strokeStyle=col;c.lineJoin='round';
   for(let i=a;i<=b;i+=2)c.lineTo(X(route[i][0]),Y(route[i][2]));c.stroke();
  };
  trace(start,end,10,'#051225');trace(start,end,4.5,'#658494');
  trace(loc.index,end,5.2,'#15d5fa');trace(loc.index,end,1.75,'#b8f9ff');
  // Direction and point labels anchored to the selected local route.
  const marks=(g.spawns||[]).map(p=>[p.index,p.name]);
  const direction=typeof g.district==='function'&&g.district.bind(g);
  if(direction){
   let prev=direction(start);
   for(let i=start;i<=end;i+=12){
    const next=direction(i);
    if(next!==prev&&next)marks.push([i,next]);prev=next;
   }
  }
  let labels=[];
  for(const [i,title] of marks){
   if(!route[i]||!title)continue;
   const x=X(route[i][0]),y=Y(route[i][2]);
   if(x<377||x>924||y<118||y>468||hypot(x-661,y-302)<35||labels.some(a=>hypot(x-a[0],y-a[1])<85))continue;
   labels.push([x,y]);
   disk(c,x,y,7,frost);disk(c,x,y,3,'#189eaa');
   c.shadowColor='#000000';c.shadowBlur=4;label(c,title,x,y-19,16,frost,'center',500,134);c.shadowBlur=0;
  }
  c.translate(661,302);c.rotate(car.yaw);
  disk(c,0,0,25,'#022242a9');disk(c,0,0,20,'#05c8e8');
  polygon(c,'white',[[0,-16],[12,13],[0,7],[-12,13]]);
  c.restore();
 }
 for(const [x,y,key] of [[392,404,'layers'],[392,460,'nav'],[927,457,'cog']]){
   rect(c,x-24,y-24,48,48,5,'#1c3151');icon(c,key,x,y,23);
 }
 label(c,'N',394,444,10,'#ff786b');
 // Navigation header and physical-media strip.
 icon(c,'music',706,18,15);label(c,'TA',735,19,12);
 for(let j=0;j<4;j++)rect(c,779+j*5,22-j*3,3,4+j*3,1,frost);
 label(c,'4G',826,19,14);label(c,t.time,909,19,16);
 rect(c,362,46,142,51,4,'#254878');icon(c,'bend',384,71,25);label(c,'Eco',426,72,19);
 line(c,frost,2,[468,67],[477,76],[486,67]);
 label(c,'Drive time',521,56,14,muted,'left');label(c,t.elapsed,521,79,17,frost,'left');
 label(c,'Distance',625,56,14,muted,'left');label(c,t.distance,625,79,17,frost,'left');
 label(c,'Fuel usage',733,56,14,muted,'left');rect(c,733,75,93,9,4,'#12283a');rect(c,733,75,t.usage*93+2,9,4,aqua);
 rect(c,852,43,96,54,5,'#018f91');icon(c,'nav',878,71,21);label(c,'Go',918,71,18);
 for(const [x,w] of [[85,270],[666,280]]){
   rect(c,x,509,w,54,27,'#1a2d4b');
   label(c,'−',x+24,535,24);label(c,'+',x+w-24,535,24);
   line(c,'#ccdffc',1.8,[x+19,554],[x+w-19,554]);
 }
 icon(c,'thermometer',166,535,23);label(c,'24.0 °C',233,535,21);
 icon(c,'seat',419,536,27);label(c,'AUTO',509,533,20);icon(c,'seat',599,536,27);
 line(c,'#b8e0f7',2,[468,558],[549,558]);icon(c,'fan',793,535,27);label(c,'5',833,535,21);
 c.restore();
}
export function displays(cluster,centre){
 const ctx=cluster.image.getContext('2d'),atlas=centre.image.getContext('2d');
 let frame='',screen='',g,nav,base,loc,interval=0;
 let trip=0,seconds=0,fuel=458,def=39,pressure=[.89,.87,.84],rates=[1,1,1,1],prev=0;
 return function({view,speed=0,gear=1,rpm=555,steer=0,env={},input={},attached=false,dt=0}){
  if(env.studio)return;
  const game=globalThis.game,car=game?.car;
  const gas=cap(input.gas||0),brake=cap(input.brake||0);
  const usage=cap(.025+.75*gas+.145*rpm/2150);
  const fuelUse=(2.1+gas*max(0,rpm-360)*(attached?.038:.023))*dt/3600;
  trip+=abs(speed)*dt*.001;if(abs(speed)>.09)seconds+=dt;
  fuel=max(0,fuel-fuelUse);def=max(0,def-fuelUse*.055);
  for(let i=0;i<3;i++)pressure[i]=cap(pressure[i]+(.90-i*.022-pressure[i])*dt*.56-
    (i===2?max(0,+!!input.hand-(prev>1?1:0)):max(0,brake-(prev%2)))*(.09+i*.03),.2,1);
  prev=brake+(input.hand?2:0);
  const performance=[1-abs(steer*speed)*.19,1-.86*brake,1-max(0,rpm-1450)/1050,1-max(0,gas-.35)*.8];
  for(let j=0;j<4;j++)rates[j]+=cap(dt*.72)*(cap(performance[j])-rates[j]);
  if(view!==1)return;
  const changed=game?.geo&&game.geo!==g;
  if(changed){g=game.geo;nav=navigation(g,car);screen='';base=null;loc=null}
  interval+=dt;
  const tick=!loc||!screen||interval>.235||dt===0;
  if(tick&&nav)loc=nav.project();
  const minute=round((env.hour??10)*60)%1440;
  const two=k=>String(k).padStart(2,'0');
  const t={
   time:two(Math.floor(minute/60))+':'+two(minute%60),trip,
   speed:round(abs(speed)*3.6),rev:round(rpm/10)*10,pressure,
   ratings:rates.map(x=>round(x*5)),fuel:fuel/570,range:round(fuel/(attached?.34:.269)),
   def:def/47,usage,park:input.hand,auto:!!game?.state?.tour,reverse:speed<-.06,
   temp:Number.isFinite(env.live?.temperature_2m)?round(env.live.temperature_2m)+' °C':round(car?.y||0)+' m',
   shift:speed<-.06?'R':!gear||abs(speed)<.04&&!gas?'N':'A'+gear,lights:env.lights,attached,
   elapsed:Math.floor(seconds/3600)+'h '+two(Math.floor(seconds/60)%60)+'m',
   distance:loc?(max(0,loc.remaining)*.001).toFixed(1)+' km':'—',
   place:(loc&&typeof g.district==='function'&&g.district(loc.index))||(loc&&g.spawns?.find(p=>p.index>loc.index)?.name)||'Route'
  };
  const k=[t.time,t.speed,t.rev,t.place,t.shift,t.park,t.auto,t.attached,t.lights,t.distance,t.temp,t.trip.toFixed(1),...t.ratings,...pressure.map(x=>round(x*100))].join('/');
  if(k!==frame){clusterDraw(ctx,t);cluster.needsUpdate=true;frame=k}
  if(!tick)return;
  interval=0;
  if(car&&g&&(!base||abs(car.x-base.x0)>base.step*16||abs(car.z-base.z0)>base.step*42))base=survey(g,car);
  const now=[round(car?.x),round(car?.z),round(car?.yaw*80),t.time,t.distance,t.elapsed,round(usage*25)].join('/');
  if(now!==screen){mapDraw(atlas,t,g,nav,car,loc,base);centre.needsUpdate=true;screen=now}
 };
}