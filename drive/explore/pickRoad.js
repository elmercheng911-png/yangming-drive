// Project to the actual sampled road segments in the atlas' common metre frame.
// The URL carries an edge ID and a fractional point index, never world coordinates.
export function picker(graph,roads){
 const order=new Map(graph.plans.ring.edges),edges=graph.edges.filter(e=>e.zone!=='miyagi');
 const lap=new Map();let km=0;
 for(const [id] of order){const e=edges.find(e=>e.id===id);if(e){lap.set(id,km);km+=e.length}}
 function nearest(x,y,onlyLap){
  let best=Infinity,hit=null;
  for(const edge of edges){
   if(onlyLap&&!order.has(edge.id))continue;
   let start=0;
   for(const part of roads.sections(edge.zone,edge.points)){
    const a=part.xy,base=start;start+=a.length/2-1;
    const u=Math.max(0,part.x0-x,x-part.x1),v=Math.max(0,part.y0-y,y-part.y1);
    if(u*u+v*v>best)continue;
    for(let j=0;j<a.length-2;j+=2){
     const dx=a[j+2]-a[j],dy=a[j+3]-a[j+1],len=dx*dx+dy*dy;
     if(len<1e-6)continue;
     const t=Math.min(1,Math.max(0,((x-a[j])*dx+(y-a[j+1])*dy)/len));
     const X=a[j]+dx*t,Y=a[j+1]+dy*t,d=(x-X)**2+(y-Y)**2;
     if(d>=best)continue;
     best=d;
     const i=base+j/2,m=edge.s[i]+(edge.s[i+1]-edge.s[i])*t,r=!!order.get(edge.id);
     hit={edge,idx:i+t,X,Y,bearing:Math.atan2(dy,dx),onLap:lap.has(edge.id),r,
      m:lap.has(edge.id)?lap.get(edge.id)+(r?edge.s.at(-1)-m:m):m};
    }
   }
  }
  return hit;
 }
 return {nearest,order};
}
export function depart(game,hit,back){
 const {edge,onLap,idx,r}=hit,{state,car,climate:{e}}=game;
 const url=new URL(location.href),p=url.searchParams;
 const options={area:edge.zone,vehicle:car.vehicle,v:state.view,q:state.q,trace:state.trace,
  rtx:+!!state.rtx,w:e.mode,h:e.hour.toFixed(3),trail:edge.trail||0,pin:edge.id,pos:idx.toFixed(6)};
 if(e.playing)options.play=e.rate;
 if(edge.zone==='island')options.road=edge.id;
 if(onLap)options.plan=back?'back':'ring';
 else if(back&&!edge.oneway)options.flip=1;
 url.search=new URLSearchParams(options).toString();
 location.assign(url.href);
}
export function pinStart(graph,query,geo,car,state){
 const edge=graph.edges.find(e=>e.id===query.get('pin')&&e.zone===query.get('area')),pos=Number(query.get('pos'));
 if(!edge||!Number.isFinite(pos)||pos<0||pos>edge.points.length-1||!query.has('pos'))return;
 if(geo.island&&geo.current?.id!==edge.id)return;
 const i=Math.min(edge.points.length-2,Math.floor(pos)),a=edge.points[i],b=edge.points[i+1],t=pos-i;
 const lap=graph.plans.ring.edges.find(([id])=>edge.id===id);
 const reverse=lap?(!!lap[1]!== (query.get('plan')==='back')):!edge.oneway&&query.get('flip')==='1';
 const [x,z,y,width]=a.map((v,k)=>v+(b[k]-v)*t);
 const yaw=Math.atan2(b[0]-a[0],a[1]-b[1])+(reverse?Math.PI:0);
 const k=Math.min(geo.route.length-2,Math.max(0,Math.floor(edge.start)+i));
 const offset=edge.branchIndex!=null?Math.min(1.3,width*.21):geo.coast?geo.laneOffset(k):Math.min(1.67,Math.max(.42,(width-5)*.47));
 if(!Number.isFinite(x+y+z+offset+yaw))return;
 state.spawn=Math.max(0,geo.spawns.findLastIndex(s=>s.index<=k));
 state.reversed=reverse;state.arrived=false;
 car.reset({x:x+offset*Math.cos(yaw),y,z:z+offset*Math.sin(yaw),yaw});
}
