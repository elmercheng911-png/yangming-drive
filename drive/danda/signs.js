import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
// Navigation boards and hazard markers are authored for the ride. Only
// the village approach has overhead beacons; the high trail is unlit.
export function wayfinding(group,g,kit){
 const {at,s,index,half}=kit,all=[],materials=new Map(),blink=[];
 const box=new T.BoxGeometry();
 function material(c){
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.73}));
  return materials.get(c);
 }
 function beam(root,a,b,width,depth,c){
  const mesh=new T.Mesh(box,material(c));mesh.position.addVectors(a,b).multiplyScalar(.5);
  mesh.lookAt(b);mesh.scale.set(width,depth,a.distanceTo(b));mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;
 }
 function board(m,side,text,second,mode=0,scale=1){
  const d=side*(half(m)+.84+(mode?0:.43)),w=(mode?.54:2.34)*scale,h=(mode?.70:.94)*scale;
  const base=at(m,d),y=mode?.94:1.91;
  const root=new T.Group();all.push([base,root]);group.add(root);
  const c=document.createElement('canvas');c.width=mode?128:512;c.height=mode?168:208;
  const ctx=c.getContext('2d'),W=c.width,H=c.height;
  ctx.fillStyle=mode?'#e6dbc0':m<11000?'#215642':'#392b20';ctx.fillRect(0,0,W,H);
  if(mode){ctx.fillStyle='#215642';ctx.fillRect(0,0,W,57)}
  ctx.strokeStyle='#e9d3a6';ctx.lineWidth=4;ctx.strokeRect(6,6,W-12,H-12);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff3cf';
  ctx.font=mode?'bold 36px sans-serif':'bold 74px sans-serif';ctx.fillText(text,W/2,mode?30:77,W-40);
  ctx.fillStyle=mode?'#283929':'#eac987';ctx.font=mode?'bold 65px sans-serif':'bold 38px sans-serif';ctx.fillText(second,W/2,mode?111:158,W-22);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex,roughness:.68}));
  const ahead=at(m-4,0,y);plate.position.copy(at(m,d,y));ahead.y=plate.position.y;plate.lookAt(ahead);plate.receiveShadow=true;root.add(plate);
  const back=new T.Mesh(box,material(mode?0x686055:0x493829));back.position.copy(plate.position);back.quaternion.copy(plate.quaternion);back.translateZ(-.047);back.scale.set(w+.06,h+.05,.085);back.castShadow=true;root.add(back);
  const local=(x,z)=>new T.Vector3(x,z-y,-.126).applyQuaternion(plate.quaternion).add(plate.position);
  for(const x of mode?[0]:[-w*.36,w*.36])beam(root,local(x,-1.6),local(x,y+h*.48),mode?.086:.131,mode?.086:.131,mode?0x717269:0x504131);
 }
 for(const [i,side,label,en] of [[2,1,'黑黑谷','Heihei Valley'],[3,-1,'巴庫拉斯','Bakulasi'],[5,1,'孫海橋遺址','Sunhai  /  模擬便橋'],[6,1,'二分所','Danda  02'],[8,1,'加年端','Kanetwan'],[9,-1,'天馬彎','注意落石'],[11,1,'六分所','Danda  06'],[14,-1,'海天寺','Haitian Temple'],[16,1,'三連隧道','開啟頭燈'],[19,-1,'七彩湖步道','Qicai Lake Trail']]){
  board(s[g.spawns[i].index]+15,side,label,en);
 }
 board(210,1,'達瑪巒部落','Damaluan   /   地利村');
 board(12248,1,'丹大林道','DANDA   FOREST   ROAD',0,1.13);
 // This is the end of the mapped drivable line, not a surveyed sign.
 // The HUD reports arrival, leaving the ridge unobstructed.
 const spur=s[g.sections.at(-1).index];
 for(const [start,end,label] of [[g.gravel,spur,'丹大'],[spur,kit.end,'支線']]){
  for(let km=1;start+km*1000<end;km++){
   const m=start+1000*km,i=index(m);if(kit.bore[i]||kit.holes[i]||kit.bore[i+2]||kit.bore[i-2])continue;
   board(m,1,label,String(km),1,.78);
  }
 }
 for(const m of [14,255]){
  const root=new T.Group(),d=-half(m)-.48;
  group.add(root);all.push([at(m),root]);
  const p=(x,y)=>at(m,x,y);
  beam(root,p(d,-.55),p(d,6.39),.16,.16,0x77786d);
  for(const y of [5.76,6.31])beam(root,p(d,y),p(.7,y),.082,.082,0x898782);
  for(let x=d;x<0;x+=.88)beam(root,p(x,5.76),p(x+.88,6.31),.045,.045,0x746f67);
  beam(root,p(0,5.5),p(0,6.53),.77,.33,0x282823);
  const globe=new T.Mesh(new T.SphereGeometry(.213,12,8),new T.MeshStandardMaterial({color:0xff6510,emissive:0xff6510}));
  globe.position.copy(at(m-.18,0,5.99));root.add(globe);blink.push(globe);
 }
 return eye=>{
  for(const [p,v] of all)v.visible=p.distanceToSquared(eye)<(mobile?220:435)**2;
  for(const lamp of blink)lamp.material.emissiveIntensity=Math.sin(performance.now()*.005)>0?2.9:.06;
 };
}
