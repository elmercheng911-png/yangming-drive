import {picker,depart} from './pickRoad.js';
// In-game road graph only. Coordinates in the texture-free vector atlas are
// east and south in metres. There is no inferred connection between roads.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const metres=m=>Number.isFinite(m)&&m>=0?(m<1000?Math.round(m)+' m':(m/1000).toFixed(m<1e4?2:1)+' km'):'—';
const svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">'+d+'</svg>';
const icons={
 map:svg('<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>'),
 point:svg('<path d="M12 22S4.5 14.5 4.5 9.7a7.5 7.5 0 0 1 15 0C19.5 14.5 12 22 12 22Z"/><circle cx="12" cy="9.6" r="2.7"/>'),
 flag:svg('<path d="M5 21V4c6-4 9 4 15 0v10c-6 4-9-4-15 0"/>'),
 search:svg('<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>'),
 locate:svg('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>'),
 fit:svg('<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>'),
 plus:svg('<path d="M4 12h16M12 4v16"/>'),
 minus:svg('<path d="M4 12h16"/>'),
 close:svg('<path d="M5 5l14 14M5 19L19 5"/>'),
 arrow:svg('<path d="M4 12h16M14 6l6 6-6 6"/>')
};
function buildRoads(graph){
 const {nodes,edges,zones}=graph;
 const project=(z,x,y)=>{
  const [a,b,c,d,e,f]=zones[z].transform;
  return [a*x+b*y+c,d*x+e*y+f];
 };
 const roadSets=new Map();
 function slice(z,pts){
  // Dividing edges into overlapping chunks allows the pocket view to skip
  // distant geometry without resampling or bridging gaps between edges.
  const chunks=[];
  for(let j=0;j<pts.length-1;j+=96){
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
   const xy=[];
   for(let i=j;i<Math.min(j+97,pts.length);i++){
    const [x,y]=project(z,pts[i][0],pts[i][1]);
    x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
    xy.push(x,y);
   }
   chunks.push({xy,x0,x1,y0,y1});
  }
  return chunks;
 }
 for(const [id,z] of Object.entries(zones)){
  if(!roadSets.has(z.component))roadSets.set(z.component,{nodes:[],roads:[],zones:[]});
  roadSets.get(z.component).zones.push(id);
 }
 for(const n of nodes){
  if(!n.label)continue;
  const [x,y]=project(n.zone,n.x,n.z);
  roadSets.get(zones[n.zone].component).nodes.push({...n,X:x,Z:y});
 }
 const cached=new WeakMap();
 function sections(zone,points){
  if(!cached.has(points))cached.set(points,slice(zone,points));
  return cached.get(points);
 }
 for(const e of edges){
  const set=roadSets.get(zones[e.zone].component);
  set.roads.push({zone:e.zone,parts:sections(e.zone,e.points),oneway:!!e.oneway});
 }
 return {project,sections,area:z=>roadSets.get(zones[z].component)};
}
export function mountAtlas(game,roam){
 const {graph}=roam,{zones}=graph,{car,state}=game;
 const $=id=>document.getElementById(id);
 if($('roadAtlas'))return;
 const hud=$('hud'),mini=$('mini'),panels=$('panels');
 const roads=buildRoads(graph);
 const sheet=document.createElement('link');
 sheet.rel='stylesheet';sheet.href=new URL('./atlas.css',import.meta.url).href;
 document.head.appendChild(sheet);
 const pocket=document.createElement('button');
 pocket.id='roadPocket';pocket.title='全路網地圖 M';pocket.setAttribute('aria-label','開啟全路網地圖');
 pocket.setAttribute('aria-haspopup','dialog');pocket.setAttribute('aria-controls','roadAtlas');
 pocket.innerHTML='<canvas aria-hidden="true"></canvas><span class="ra-key">M</span><span class="ra-caption"><span></span><b></b></span>';
 mini.append(pocket);hud.classList.add('withAtlas');
 const label=pocket.querySelector('.ra-caption span'),remain=pocket.querySelector('.ra-caption b');
 const modal=document.createElement('aside');modal.id='roadAtlas';modal.hidden=true;modal.setAttribute('role','dialog');
 modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','ra-title');
 modal.innerHTML=`
  <header>
   <div id="ra-title">${icons.map}全路網地圖</div>
   <button id="ra-pick">選點出發</button><button id="ra-old" title="原路線選單 N">路線選單 <kbd>N</kbd></button>
   <button id="ra-close" title="關閉地圖 M" aria-label="關閉地圖">${icons.close}</button>
  </header>
  <section class="ra-side">
   <div class="ra-area"><select aria-label="瀏覽地區" id="ra-zone"></select><button id="ra-switch">切換地區</button></div>
   <select id="island-routes" aria-label="選擇環島與山線導覽" style="width:100%;background:#193c43;color:#ffdd9e;font-size:14px;border:1px solid #527575;border-radius:7px;padding:7px"><option value="">環島與山線導覽…</option><option value="ring">順時針環島</option><option value="back">逆時針環島</option><option value="northToLishan">北橫到梨山</option><option value="ridge">武嶺 → 小風口 → 梨山</option><option value="wuling">花蓮 → 天祥 → 武嶺（模擬）</option><option value="centralFull">中橫（便道管制）</option><option value="yushan">水里 → 塔塔加 → 阿里山</option><option value="newCentral">新中橫</option><option value="n18">阿里山公路</option><option value="cross20">南橫（管制）</option><option value="southLink">南迴</option></select>
   <label class="ra-search">${icons.search}<input id="ra-find" type="search" placeholder="搜尋目的地" aria-label="搜尋目的地" autocomplete="off" spellcheck="false"></label>
   <div class="ra-dest"><span>目的地</span><span id="ra-count"></span></div>
   <div id="ra-list"></div>
  </section>
  <div class="ra-main">
   <canvas id="ra-canvas" tabindex="0" aria-label="路網地圖。按方向鍵移動，加減鍵縮放，0 顯示全區。"></canvas>
   <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" style="position:absolute;top:8px;left:8px;padding:3px 7px;color:#fff;font-size:11px;background:#0e2427dc;border-radius:5px">© OpenStreetMap contributors</a><div class="ra-tools">
    <button id="ra-locate" title="定位車輛" aria-label="定位車輛">${icons.locate}</button>
    <button id="ra-focus" title="查看導航路線" aria-label="查看導航路線">${icons.flag}</button>
    <button id="ra-fit" title="顯示全區 0" aria-label="顯示全區">${icons.fit}</button>
    <button id="ra-plus" title="放大 +" aria-label="放大">${icons.plus}</button>
    <button id="ra-minus" title="縮小 −" aria-label="縮小">${icons.minus}</button>
   </div>
   <div id="ra-legend"><span>虛擬道路 · 含管制及單向簡化</span><span>導航路線</span></div>
  </div>
  <footer class="ra-start">
   <div class="ra-target" aria-live="polite">${icons.point}<div><strong id="ra-pinlabel"></strong><div id="ra-pininfo"></div></div></div>
   <button id="ra-scope">環島主線</button><button id="ra-reverse">順時針</button>
   <button id="ra-start" disabled>從這裡出發 ${icons.arrow}</button>
  </footer>
  <footer class="ra-nav">
   <div class="ra-target" role="status">${icons.flag}<div><strong id="ra-name"></strong><div id="ra-status"></div></div></div>
   <button id="ra-guide" role="switch" aria-checked="false"><i></i>顯示路線</button>
   <button id="ra-free">自由探索</button>
   <button id="ra-drive">繼續駕駛 ${icons.arrow}</button>
  </footer>`;
 panels.append(modal);
 const M=pocket.querySelector('canvas'),C=$('ra-canvas'),Z=$('ra-zone'),list=$('ra-list'),filter=$('ra-find');
 const names={taiwan:'陽明山',coast:'北部濱海公路',tpe:'台北市區',danda:'丹大林道',taroko:'太魯閣',miyagi:'日本宮城'};
 const zoneName=z=>zones[z].name||names[z]||z;
 const view={cx:0,cy:0,s:1,w:0,h:0,fit:1};
 const active=()=>roam.zone(),here=()=>roads.project(active(),car.x,car.z);
 const target=()=>roam.goal?.()||graph.nodes.find(n=>n.id===roam.target());
 const local=()=>roads.area(active())===roads.area(Z.value);
 let dirty=true,fitNext=true,optionZone='',marks=[],focusBefore,picking=false;
 for(const z of Object.keys(zones))Z.add(new Option(zoneName(z),z));
 Z.value=active();
 const snap=picker(graph,roads);
 let selecting=false,pin=null,back=false,onlyLap=true;
 function pinUI(){
  dirty=true;
  $('ra-pick').textContent=selecting?'返回導航':'選點出發';
  $('ra-pick').setAttribute('aria-pressed',String(selecting));
  modal.classList.toggle('ra-select',selecting);
  $('ra-scope').textContent=onlyLap?'環島主線 ▾':'全台路網 ▾';
  $('ra-reverse').textContent=pin?.edge.oneway?'單向':(pin?.onLap??onlyLap)?(back?'逆時針 ↺':'順時針 ↻'):(back?'反向':'正向');
  $('ra-reverse').disabled=!!pin?.edge.oneway;
  $('ra-start').disabled=!pin;
  $('ra-pinlabel').textContent=pin?[(pin.edge.ref||''),pin.edge.name].filter(Boolean).join(' · '):'點地圖選起點，可縮放微調';
  $('ra-pininfo').textContent=pin?(pin.onLap?'環島里程 ':'路段里程 ')+(pin.m/1000).toFixed(3)+' km  ·  '+(pin.edge.restricted?'模擬管制段':'沿白色箭頭出發'):onlyLap?'自動對準最近的金色路段，切換全台路網可選山線':'自動對準最近的台灣道路';
 }
 function setPicking(on){
  selecting=on;pin=null;back=false;onlyLap=true;
  if(on){Z.value='island';optionZone=active()}else browse(active());
  pinUI();fitNext=true;
 }
 $('ra-pick').onclick=()=>setPicking(!selecting);
 $('ra-reverse').onclick=()=>{back=!back;pinUI()};
 $('ra-scope').onclick=()=>{onlyLap=!onlyLap;pin=null;back=false;pinUI()};
 $('ra-start').onclick=()=>{if(pin)depart(game,pin,back)};
 const highlight=()=>roam.guide()&&roam.target()!=null;
 function resize(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const d=Math.min(3,devicePixelRatio||1,4096/w,3072/h);
  if(canvas.width!==Math.round(w*d))canvas.width=Math.round(w*d);
  if(canvas.height!==Math.round(h*d))canvas.height=Math.round(h*d);
  const ctx=canvas.getContext('2d');
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  ctx.lineJoin='round';ctx.lineCap='round';
  return {ctx,w,h};
 }
 function extent(set,w,h){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const r of set.roads)for(const p of r.parts){
   left=Math.min(left,p.x0);right=Math.max(right,p.x1);
   top=Math.min(top,p.y0);bottom=Math.max(bottom,p.y1);
  }
  if(!Number.isFinite(left))return {s:1,cx:0,cy:0};
  const s=Math.min((w-Math.min(w*.28,200))/Math.max(40,right-left),(h-Math.min(h*.31,150))/Math.max(40,bottom-top));
  return {s,cx:(left+right)/2,cy:(top+bottom)/2};
 }
 function unit(n){
  const p=10**Math.floor(Math.log10(n));
  return n/p>=5?5*p:n/p>=2?2*p:p;
 }
 function render(small=false){
  const frame=resize(small?M:C);if(!frame)return;
  const {w,h,ctx:c}=frame,zone=small?active():Z.value,set=roads.area(zone);
  const [px,py]=here(),same=small||local(),goal=target();
  const q=small?clamp(w/170,.76,1.45):clamp(w/1000,1,1.65);
  if(!small&&(fitNext||view.w!==w||view.h!==h)){
   const ext=extent(set,w,h);Object.assign(view,ext,{w,h,fit:ext.s});fitNext=false;
  }
  const s=small?Math.min(w,h)/(610+Math.min(420,Math.abs(car.speed||0)*9)):view.s;
  const [cx,cy]=small?[px,py]:[view.cx,view.cy];
  const x=a=>(a-cx)*s+w/2,y=a=>(a-cy)*s+h/2;
  const left=cx-(w*.5+16)/s,top=cy-(h*.5+16)/s,right=cx+(w*.5+16)/s,bottom=cy+(h*.5+16)/s;
  const pickingMap=selecting&&!small,showPath=!pickingMap&&highlight()&&same;
  // The metric grid and scale bar snap to powers of 1, 2 and 5.
  const spacing=unit((small?74:148)*q/s);
  c.lineWidth=1;c.strokeStyle='#afdfdc14';c.beginPath();
  for(let i=Math.ceil(left/spacing)*spacing;i<right;i+=spacing){c.moveTo(x(i),0);c.lineTo(x(i),h)}
  for(let j=Math.ceil(top/spacing)*spacing;j<bottom;j+=spacing){c.moveTo(0,y(j));c.lineTo(w,y(j))}
  c.stroke();
  function stroke(path,color,width){c.strokeStyle=color;c.lineWidth=width;c.stroke(path)}
  function dot(a,b,r,col){c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
  function add(path,parts){
   for(const part of parts){
    if(part.x1<left||part.x0>right||part.y1<top||part.y0>bottom)continue;
    const a=part.xy;
    path.moveTo(x(a[0]),y(a[1]));
    for(let i=2;i<a.length;i+=2)path.lineTo(x(a[i]),y(a[i+1]));
   }
  }
  const base=new Path2D(),other=new Path2D();
  for(const r of set.roads)add(r.zone===zone?base:other,r.parts);
  const roadWidth=clamp((small?4.3:2.35)+s*6,2,13)*q;
  for(const p of [other,base])stroke(p,'#081720',roadWidth+3*q);
  stroke(other,'#78949c',roadWidth*.9);stroke(base,'#b4d6d5',roadWidth);
  const chevrons=(parts,color,interval)=>{
   let dist=interval*.65;
   for(const chunk of parts){
    if(chunk.x1<left||chunk.x0>right||chunk.y1<top||chunk.y0>bottom)continue;
    const a=chunk.xy;
    for(let i=2;i<a.length;i+=2){
     const dx=s*(a[i]-a[i-2]),dy=s*(a[i+1]-a[i-1]),len=Math.hypot(dx,dy);
     dist+=len;if(dist<interval||len<.0001)continue;
     dist=0;
     const xx=x(a[i]),yy=y(a[i+1]);c.save();c.translate(xx,yy);c.rotate(Math.atan2(dy,dx));c.scale(q,q);
     c.beginPath();c.moveTo(-3,-3);c.lineTo(1.5,0);c.lineTo(-3,3);c.lineWidth=1.55;c.strokeStyle=color;c.stroke();c.restore();
    }
   }
  };
  if(s>.09)for(const r of set.roads)if(r.oneway)chevrons(r.parts,'#183337',68*q);
  if(pickingMap){
   const available=new Path2D();
   for(const edge of graph.edges)if(edge.zone!=='miyagi'&&(!onlyLap||snap.order.has(edge.id)))add(available,roads.sections(edge.zone,edge.points));
   stroke(available,'#382e1d',roadWidth+2.8*q);stroke(available,'#ffc572',roadWidth+1.3*q);
  }
  if(showPath){
   const trace=new Path2D(),legs=[];
   for(const step of roam.path()||[]){
    const z=step.edge?.zone;
    if(zones[z]&&roads.area(z)===set&&step.points?.length>1){const chunks=roads.sections(z,step.points);add(trace,chunks);legs.push(chunks)}
   }
   stroke(trace,'#332821',roadWidth+3.6*q);stroke(trace,'#ffc46c',roadWidth+1.2*q);
   if(s>.085)for(const parts of legs)chevrons(parts,'#594022',79*q);
  }

  // Labels are placed in screen space; a point and its caption are both pickable.
  const rects=[[0,0,47*q,48*q],[w-63*q,h-210*q,w,h],[0,h-42*q,125*q,h],[0,0,0,0]];
  if(same)rects.push([x(px)-15*q,y(py)-15*q,x(px)+15*q,y(py)+15*q]);
  if(!small)marks=[];
  c.textBaseline='middle';c.textAlign='left';
  const ink='#0a1b22',labelSize=small?11*q:clamp(w/73,12,20);
  const priority=n=>(n.id===goal?.id?100:0)+(n.zone===zone?10:0)+(n.kind==='stop'?4:n.kind==='portal'?2:1);
  const visible=set.nodes.filter(n=>!pickingMap||s>.025||n.kind==='stop').filter(n=>n.X>left&&n.X<right&&n.Z>top&&n.Z<bottom).sort((a,b)=>priority(b)-priority(a));
  const crowded=[];
  const slots=visible.map(n=>[x(n.X),y(n.Z)]);
  for(const [a,b] of slots)rects.push([a-3*q,b-3*q,a+3*q,b+3*q]);
  for(const n of visible){
   const a=x(n.X),b=y(n.Z),selected=n.id===goal?.id,hot=n.zone===zone;
   if(!selected&&crowded.some(([u,v])=>Math.hypot(a-u,b-v)<8*q))continue;
   const color=selected?'#ffca7a':hot?'#ecfff8':'#aac6c6';
   crowded.push([a,b]);dot(a,b,(selected?8:5)*q,ink);dot(a,b,(selected?6:3)*q,color);
   if(selected)dot(a,b,2*q,ink);
   const hit={a,b,n};if(!small)marks.push(hit);
   c.font=(selected?'700 ':'500 ')+labelSize+'px system-ui,"Microsoft JhengHei",sans-serif';
   const d=c.measureText(n.label).width,l=labelSize+4*q,offset=9*q;
   const options=[[a+offset,b],[a-offset-d,b],[a-d/2,b-l],[a-d/2,b+l],[a+offset,b+l],[a-d-offset,b-l]];
   for(const [tx,ty] of options){
    const v=[tx-4*q,ty-l*.6,tx+d+4*q,ty+l*.6];
    if(v[0]<2||v[1]<2||v[2]>w-2||v[3]>h-(small?24*q:3))continue;
    if(rects.some(r=>v[0]<r[2]&&v[2]>r[0]&&v[1]<r[3]&&v[3]>r[1]))continue;
    rects.push(v);hit.rect=v;
    c.lineWidth=4*q;c.strokeStyle='#102128f0';c.strokeText(n.label,tx,ty);c.fillStyle=color;c.fillText(n.label,tx,ty);break;
   }
  }
  if(same){
   const [fx,fy]=roads.project(active(),car.x+Math.sin(car.yaw),car.z-Math.cos(car.yaw));
   const angle=Math.atan2(fx-px,py-fy);
   c.save();c.translate(x(px),y(py));c.rotate(angle);c.scale(q,q);
   dot(0,0,19,'#63ede32f');dot(0,0,13,'#0c2532b0');
   c.beginPath();c.moveTo(0,-13);c.lineTo(9,10);c.lineTo(0,6);c.lineTo(-9,10);c.closePath();
   c.lineWidth=2;c.strokeStyle='#f8fffb';c.fillStyle='#28bcb5';c.fill();c.stroke();c.restore();
  }
  if(pickingMap&&pin){
   c.save();c.translate(x(pin.X),y(pin.Y));c.rotate(pin.bearing+(pin.r!==back?Math.PI:0));
   dot(0,0,16,'#092024');dot(0,0,14,'#007973');
   c.beginPath();c.moveTo(11,0);c.lineTo(-7,8);c.lineTo(-4,0);c.lineTo(-7,-8);c.closePath();
   c.fillStyle='#fff';c.fill();c.restore();
  }
  const scale=unit(100*q/s);
  c.save();c.scale(q,q);c.font='600 11px system-ui,sans-serif';c.textAlign='center';c.fillStyle='#e0f3f1';
  c.fillText('N',16,13);
  c.beginPath();c.moveTo(16,21);c.lineTo(20,31);c.lineTo(16,29);c.lineTo(12,31);c.closePath();c.fill();
  if(!small){
   c.translate(17,h/q-17);
   const bar=scale*s/q;
   c.fillText(scale>=1000?(scale/1000)+' km':scale+' m',bar*.5,-12);
   c.lineWidth=1.6;c.strokeStyle='#cce4e1';
   c.beginPath();c.moveTo(0,-4);c.lineTo(0,0);c.lineTo(bar,0);c.lineTo(bar,-4);c.stroke();
  }
  c.restore();
 }
 function refresh(){
  const n=target(),same=local(),id=n?.id,show=roam.guide(),arrived=!!roam.finished?.();
  $('ra-name').textContent=roam.itineraryName?.()||n?.label||'自由探索';
  $('ra-status').textContent=!same?'此區沒有相接道路，請切換地區':arrived?'已抵達目的地':n?'預估剩餘 '+metres(roam.distance())+(show?'  ·  P 自動駕駛':'  ·  路線已隱藏'):'點選地圖上的地點即可導航';
  $('ra-switch').hidden=Z.value===active();
  $('ra-guide').setAttribute('aria-checked',String(show));
  $('ra-focus').hidden=!same||!n||!show||arrived;
  $('ra-guide').disabled=!n||arrived;$('ra-free').disabled=!n;
  $('ra-legend').lastElementChild.hidden=!same||!n||!show;
  for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.node===id));
  dirty=true;
 }
 function fitPath(){
  if(fitNext||view.w===0)render();
  const legs=(roam.path()||[]).filter(s=>s.edge&&s.points?.length>1&&zones[s.edge.zone]);
  if(!legs.length)return;
  const roadsAlong=legs.map(s=>({parts:roads.sections(s.edge.zone,s.points)}));
  const ext=extent({roads:roadsAlong},view.w,view.h);
  Object.assign(view,ext,{s:Math.min(ext.s,Math.min(view.w,view.h)/480)});
  dirty=true;
 }
 $('ra-focus').onclick=fitPath;
 function choose(n){
  if(picking||!local())return;
  picking=true;
  try{
   const ok=roam.setTarget(n.id);
   refresh();
   if(ok===false||target()?.id!==n.id){$('ra-status').textContent='目前無法規劃到此地的路線';return}
   if(!roam.guide())roam.setGuide(true);
   refresh();
   fitPath();
   list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  }finally{picking=false}
 }
 function populate(){
  const set=roads.area(Z.value),parts=document.createDocumentFragment(),needle=filter.value.trim().toLowerCase();
  const names=[Z.value,...set.zones.filter(z=>z!==Z.value)];
  let count=0;
  for(const z of names){
   const group=set.nodes.filter(n=>n.zone===z&&n.label.toLowerCase().includes(needle));
   if(!group.length)continue;
   count+=group.length;
   const head=document.createElement('div');head.className='ra-place';head.textContent=zoneName(z);
   parts.append(head);
   for(const n of group){
    const b=document.createElement('button');b.dataset.node=n.id;b.disabled=!local();
    b.innerHTML=icons.point+'<span></span><small></small>';
    b.querySelector('span').textContent=n.label;
    b.querySelector('small').textContent=n.kind==='portal'?'接續點':n.kind==='junction'?'路口':'';
    b.onclick=()=>choose(n);
    parts.append(b);
   }
  }
  if(!count){const p=document.createElement('p');p.textContent='找不到符合的地點';parts.append(p)}
  $('ra-count').textContent=count+' 處';
  list.replaceChildren(parts);list.scrollTop=0;refresh();
 }
 function browse(z){
  Z.value=z;filter.value='';fitNext=true;populate();
 }
 function opened(){return !modal.hidden&&!panels.hidden}
 function open(){
  if(state.loading||state.choosing||game.trial?.finished||!panels.hidden)return;
  focusBefore=document.activeElement;
  hud.hidden=false;game.trial?.release();game.controls.show('roadAtlas');
  browse(active());$('ra-close').focus({preventScroll:true});
  list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
 }
 function close(){
  if(!opened())return;
  if(selecting)setPicking(false);
  game.controls.show();
  if(focusBefore?.isConnected&&focusBefore!==pocket)focusBefore.focus({preventScroll:true});
 }
 Z.onchange=()=>{
  browse(Z.value);render();
  const scope=roads.area(Z.value).roads.filter(r=>r.zone===Z.value);
  if(scope.length)Object.assign(view,extent({roads:scope},view.w,view.h));
  dirty=true;
 };
 $('island-routes').onchange=evt=>{
  const k=evt.target.value;evt.target.value='';
  if(!k)return;
  if(!roam.itinerary(k)){$('ra-status').textContent='請先切換到台灣路網';return}
  browse(active());refresh();fitPath();
 };
 filter.oninput=populate;
 $('ra-switch').onclick=()=>{const z=Z.value;close();roam.switchArea(z)};
 $('ra-free').onclick=()=>{roam.clear();refresh();close()};
 $('ra-drive').onclick=close;$('ra-close').onclick=close;
 $('ra-guide').onclick=()=>{roam.setGuide(!roam.guide());refresh()};
 $('ra-old').onclick=()=>game.controls.show('route');
 pocket.onclick=open;
 function zoom(k,a=view.w/2,b=view.h/2){
  const {s,w,h}=view,next=clamp(s*k,view.fit*.7,Math.max(4,view.fit*3));
  view.cx+=(a-w/2)*(1/s-1/next);view.cy+=(b-h/2)*(1/s-1/next);view.s=next;dirty=true;
 }
 function locate(){
  if(!local())browse(active());
  if(fitNext)render();
  [view.cx,view.cy]=here();view.s=Math.max(view.fit,Math.min(view.w,view.h)/1400);dirty=true;
 }
 $('ra-fit').onclick=()=>{fitNext=dirty=true};
 $('ra-locate').onclick=locate;
 $('ra-plus').onclick=()=>{if(selecting&&pin){view.cx=pin.X;view.cy=pin.Y}zoom(1.65)};$('ra-minus').onclick=()=>zoom(1/1.65);
 const down=new Map();let tap=null;
 function offset(ev){
  const rect=C.getBoundingClientRect();
  return [ev.clientX-rect.left,ev.clientY-rect.top];
 }
 function pinch(){
  const [a,b]=down.values();
  return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]:[...a,1];
 }
 C.onwheel=ev=>{
  ev.preventDefault();zoom(Math.exp(-clamp(ev.deltaY*(ev.deltaMode===1?.044:.0017),-.9,.9)),...offset(ev));
 };
 C.onpointerdown=e=>{
  if(e.button!==0||down.size>=2)return;
  C.setPointerCapture(e.pointerId);down.set(e.pointerId,offset(e));
  tap=down.size===1?offset(e):null;
 };
 C.onpointermove=e=>{
  if(!down.has(e.pointerId))return;
  const [a,b,d]=pinch();down.set(e.pointerId,offset(e));
  const [x,y,r]=pinch();
  if(tap&&Math.hypot(tap[0]-x,tap[1]-y)>5)tap=null;
  view.cx-=(x-a)/view.s;view.cy-=(y-b)/view.s;
  if(down.size===2)zoom(r/d,x,y);
  dirty=true;
 };
 C.onpointercancel=C.onlostpointercapture=e=>{down.delete(e.pointerId);tap=null};
 C.onpointerup=e=>{
  if(!down.delete(e.pointerId)||!tap)return;
  tap=null;
  const [x,y]=offset(e);
  if(selecting){
   const X=view.cx+(x-view.w/2)/view.s,Y=view.cy+(y-view.h/2)/view.s;
   pin=snap.nearest(X,Y,onlyLap);
   if(pin?.edge.oneway)back=false;
   pinUI();return;
  }
  let best=Infinity,chosen;
  for(const {a,b,n,rect:r} of marks){
   const dist=Math.hypot(x-a,y-b);
   if(dist<best&&dist<(e.pointerType==='touch'?24:15)){best=dist;chosen=n}
   if(r&&x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]){chosen=n;break}
  }
  if(chosen)choose(chosen);
 };
 function onKey(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  const code=e.code||e.key,editing=e.target===filter,up=opened();
  const take=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if((code==='KeyM'||e.key==='m'||e.keyCode===77)&&!e.shiftKey&&!editing){
   if(!up&&(!panels.hidden||state.choosing||state.loading||hud.classList.contains('pickingRider')))return;
   take();if(!e.repeat)up?close():open();return;
  }
  if(!up)return;
  if(code==='Escape'){take();close();return}
  if(code==='Tab'){
   const els=[...modal.querySelectorAll('button:enabled,select,input,canvas')].filter(el=>el.getClientRects().length);
   const next=els.indexOf(document.activeElement)+(e.shiftKey?-1:1);
   if(next<0||next===els.length){take();els[next<0?els.length-1:0].focus()}
   return;
  }
  if(editing){if(code==='Enter'){take();list.querySelector('button:enabled')?.click()}return}
  if(code==='KeyN'){take();game.controls.show('route');return}
  if(e.target===Z)return;
  if(['Equal','NumpadAdd','Minus','NumpadSubtract'].includes(code)){take();zoom(code==='Equal'||code==='NumpadAdd'?1.4:1/1.4)}
  if(code==='Digit0'){take();fitNext=dirty=true}
  if(code.startsWith('Arrow')){
   take();view.cx+=((code==='ArrowRight')-(code==='ArrowLeft'))*65/view.s;
   view.cy+=((code==='ArrowDown')-(code==='ArrowUp'))*65/view.s;dirty=true;
  }
 }
 window.addEventListener('keydown',onKey,true);

 let autoPick=new URLSearchParams(location.search).get('pick')==='1';
 let last=-Infinity,prev='',id,wasOpen=false;
 const ro=new ResizeObserver(()=>{dirty=true;prev=''});
 ro.observe(C);ro.observe(M);
 function tick(t){
  id=requestAnimationFrame(tick);
  if(state.choosing||hud.hidden||state.loading||document.hidden)return;
  if(autoPick&&panels.hidden&&$('loader')?.hidden){open();if(opened()){setPicking(true);autoPick=false}}
  if(opened()){
   if(!wasOpen){wasOpen=true;fitNext=dirty=true}
   if(active()!==optionZone){optionZone=active();browse(active())}
   if(dirty){render();dirty=false}
   return;
  }
  if(wasOpen){if(selecting)setPicking(false);wasOpen=false;down.clear();tap=null;prev=''}
  if(!panels.hidden||t-last<75)return;
  last=t;
  const n=target(),distance=n?metres(roam.distance()):'';
  const turn=$('nextTurn'),repeat=n&&!turn?.hidden&&turn?.textContent.includes(n.label);
  const street=$('street')?.textContent?.trim(),atGoal=!!roam.finished?.();
  const key=[street,repeat,atGoal,active(),Math.round(car.x*4),Math.round(car.z*4),Math.round(car.yaw*260),Math.round(car.speed),n?.id,roam.guide(),distance,Math.round(car.y)].join('|');
  if(prev===key)return;
  prev=key;
  const travel=state.tour||game.links?.active;
  const group=travel?'自動導覽':'自由探索';
  const details=hud.classList.contains('helmetTrial')||repeat;
  label.textContent=atGoal?'已抵達':details?(street||zoneName(active())):(n?.label||group);
  remain.textContent=n&&!details&&!atGoal?distance:Math.round(car.y)+' m';
  pocket.classList.toggle('ra-has-target',!!n&&!details);
  pocket.title=n?n.label+' · 剩 '+distance+' · 開啟地圖 M':'全路網地圖 M';
  render(true);
 }
 id=requestAnimationFrame(tick);
 return {open,close,refresh,destroy(){
  close();cancelAnimationFrame(id);ro.disconnect();window.removeEventListener('keydown',onKey,true);
  modal.remove();pocket.remove();sheet.remove();hud.classList.remove('withAtlas');
 }};
}
