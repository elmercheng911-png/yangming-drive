// Local metric coordinates, TWD97 TM2 121. Origin E264000 N2628000.
import {roadData} from '../coast/region.js';
import {makeup} from './grade.js';
import {trialSpawn} from '../ride/helmetTrial.js';
export function dandaData(data,buf){
 const g=roadData({...data,danda:true},buf);
 g.id='danda';g.gravel=g.pavement;g.pano=g.stations[g.panorama];
 const lookout=67461;
 const point=trialSpawn(g,g.stations,lookout);
 g.spawns.push({...point,lake:true,index:g.stations.findIndex(m=>m>=lookout),name:'七彩湖遠眺'});
 makeup(g);
 const bridgeIndex=g.bridges[0].end, start=g.stops.findIndex(([,label])=>label==='孫海橋遺址');
 if(start>=0)g.spawns[start]={...g.spawns[start],...trialSpawn(g,g.stations,g.stations[bridgeIndex]),index:bridgeIndex,name:'孫海橋遺址・林道端'};
 g.roads[0].name='台16線・丹大林道';
 g.district=i=>g.wards.findLast(p=>p[0]<=g.mileage[i]+.01)?.[1]||'地利村';
 // Follow the surveyed main track past the short side arms.
 g.turns=[[272,'↑','往孫海橋'],[9027,'↑','丹大林道'],[12123,'↑','模擬便橋'],[12483,'↑','丹大林道隧道'],
          [g.stations[g.sections.at(-1).index],'↱','七彩湖支線'],[57281,'↑','三連隧道'],[67444,'↑','七彩湖步道口']]
  .map(([m,arrow,name])=>({index:g.stations.findIndex(d=>d>=m),arrow,name}));
 for(const p of g.spawns)p.area=g.district(p.index);
 // The lake lies below and to the right of this hairpin. A stationary
 // optical zoom uses the rider's location, retaining foreground occlusion.
 let button,aerial,ruins,exit;
 const scenes=[
  [-12847,473,-3424,-12849,461.6,-3460,46],
  [-12830,464,-3440,-12859,459.2,-3459,33],
  [-12883,475,-3455,-12897,473.1,-3432,37]
 ];
 const bridge=g.spawns[start];
 g.observeLake=({cam,state,car,reset},input)=>{
  const here=Math.hypot(car.x-bridge.x,car.z-bridge.z)<84&&!state.loading&&
   !state.choosing&&!state.tour&&!car.trailIncident&&Math.abs(car.speed)<.12;
  if(here&&!ruins){
   const row=document.createElement('div');
   row.style.cssText='position:fixed;right:3vw;top:27%;display:grid;gap:7px;justify-items:end;pointer-events:none';
   document.getElementById('hud').append(row);
   const action=(id,fn)=>{
    const b=document.createElement('button');b.id=id;b.type='button';
    b.style.cssText='pointer-events:auto;background:#121f21eb;color:#ffe5ae;font:600 14px system-ui;padding:9px 16px;min-height:42px;border:1px solid #f4d9a965;border-radius:28px;touch-action:manipulation;cursor:pointer';
    b.onclick=()=>{if(document.documentElement.dataset.region==='danda')fn();b.blur()};row.append(b);return b;
   };
   ruins=action('sunhaiLook',()=>{state.lake=state.lake>=11?11+(state.lake-10)%3:11});
   exit=action('sunhaiBack',()=>state.lake=false);exit.textContent='回到騎乘 · 恢復模擬接線';
   g.hideRuins=()=>{ruins.hidden=exit.hidden=true;g.setSurveyRuins?.(false)};
  }
  if(state.lake>=11&&(!here||input.gas>.18||input.brake>.18))state.lake=false;
  const watching=here&&state.lake>=11&&state.lake<=13;
  if(ruins){
   ruins.hidden=!here;exit.hidden=!watching;
   const name=watching?['遺址全景　›　看殘墩','橋墩近景　›　看舊橋塔','橋塔近景　›　看全景'][state.lake-11]:'查看孫海橋遺址';
   if(ruins.textContent!==name)ruins.textContent=name;
  }
  g.setSurveyRuins?.(watching);
  if(watching){
   if(button)button.hidden=aerial.hidden=true;
   const [x,y,z,a,b,c,f]=scenes[state.lake-11];
   cam.position.set(x,y,z);cam.lookAt(a,b,c);cam.fov=Math.min(82,Math.max(f,f*1.53/cam.aspect));cam.updateProjectionMatrix();return;
  }
  const dist=Math.hypot(car.x-point.x,car.z-point.z);
  if(!button&&dist<150){
   button=document.createElement('button');
   button.style.cssText='position:fixed;top:27%;right:3vw;pointer-events:auto;background:#132222e6;color:#ffe0a7;font:600 14px system-ui;padding:10px 16px;min-height:44px;border:1px solid #f4d9a965;border-radius:30px;touch-action:manipulation;cursor:pointer';
   document.getElementById('hud').append(button);
   aerial=button.cloneNode(false);
   aerial.style.top='calc(27% + 53px)';
   button.after(aerial);
   aerial.onclick=()=>{
    if(state.lake)state.lake=state.lake===2?true:2;
    aerial.blur();
   };
   button.onclick=()=>{
    if(state.lake)state.lake=false;
    else{state.tour=false;reset(g.spawns.length-1)}
    button.blur();
   };
  }
  if(input.gas>.18||state.tour||dist>8||car.trailIncident)state.lake=false;
  if(button){
   button.hidden=dist>140||!!car.trailIncident||state.choosing;
   const label=state.lake?'回到騎乘':'停車遠眺七彩湖';
   if(button.textContent!==label)button.textContent=label;
   aerial.hidden=button.hidden||!state.lake;
   const second=state.lake===2?'回到路邊':'俯瞰全湖';
   if(aerial.textContent!==second)aerial.textContent=second;
  }
  if(state.lake){
   const high=state.lake===2;
   cam.position.set(point.x+1.83,point.y+(high?46:1.69),point.z-(high?0:1.21));
   cam.lookAt(high?10039:10046,high?2877:2880.15,high?625:608);
   cam.fov=Math.min(68,Math.max(high?33:22,(high?47:38)/cam.aspect));cam.updateProjectionMatrix();
  }
 };
 Object.assign(g,{mapScale:.0184,mapX:436,mapY:249});
 g.callouts=[[0,29,108,'地利村'],[2,102,51,'黑黑谷'],[5,108,273,'孫海橋'],[6,235,108,'二分所'],
             [7,206,343,'三分所'],[9,316,191,'天馬彎'],[11,354,369,'六分所'],
             [14,415,91,'海天寺'],[17,529,151,'松林草坡']];
 return g;
}
