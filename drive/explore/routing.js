// Local metres on survey polylines. The graph's X,Z transform is only used
// for the overview. At an overlap use the local cut-line registration.
export function routing(graph){
 const {nodes,edges,portals,zones}=graph;
 const names=new Map(nodes.map(n=>[n.id,n])),rev=new Map(nodes.map(n=>[n.id,[]])),segs=new Map();
 const add=(edge,portal,reverse)=>{
  const [a,b]=reverse?[edge.to,edge.from]:[edge.from,edge.to];
  if(!names.has(a)||!names.has(b))throw Error('Missing endpoint '+edge.id);
  rev.get(b).push({edge,portal,reverse,from:a,to:b,length:portal?0:edge.length});
 };
 for(const e of [...edges,...portals]){
  const portal=!e.points;add(e,portal,false);if(!e.oneway)add(e,portal,true);
  if(portal)continue;
  let m=segs.get(e.zone);if(!m)segs.set(e.zone,m=new Map());
  const a=e.points,ds=[0];
  for(let i=1;i<a.length;i++){
   const [x,z,y]=a[i-1],dx=a[i][0]-x,dz=a[i][1]-z,dy=a[i][2]-y,ll=dx*dx+dz*dz,L=Math.sqrt(ll+dy*dy);
   ds.push(ds[i-1]+L);if(ll<.00001)continue;
   const s={i:i-1,x,y,z,dx,dy,dz,ll,L,edge:e};
   for(let X=Math.floor(Math.min(x,x+dx)/100);X<=Math.floor(Math.max(x,x+dx)/100);X++)
    for(let Z=Math.floor(Math.min(z,z+dz)/100);Z<=Math.floor(Math.max(z,z+dz)/100);Z++){
     const k=X*100000+Z;if(!m.has(k))m.set(k,[]);m.get(k).push(s)
    }
  }
  e.s=ds;
 }
 function locate(zone,car){
  const index=segs.get(zone);if(!index)return null;
  const x=Math.floor(car.x/100),z=Math.floor(car.z/100);
  let hit,dist=Infinity;
  function test(s){
   const dx=car.x-s.x,dz=car.z-s.z,t=Math.max(0,Math.min(1,(dx*s.dx+dz*s.dz)/s.ll));
   const a=dx-s.dx*t,b=dz-s.dz*t,h=(car.y??s.y)-s.y-s.dy*t;
   const q=a*a+b*b+Math.min(200,h*h*.45);
   if(q>=dist)return;
   const e=s.edge,i=s.i,p=e.points[i],v=e.points[i+1];
   dist=q;hit={edge:e,i,t,m:e.s[i]+t*s.L,d:Math.hypot(a,b),point:p.map((f,j)=>f+(v[j]-f)*t)};
  }
  for(let X=x-1;X<=x+1;X++)for(let Z=z-1;Z<=z+1;Z++)for(const s of index.get(X*100000+Z)||[])test(s);
  if(!hit||dist>1e4)for(const b of index.values())for(const s of b)test(s);
  return hit;
 }
 function toward(id){
  const costs=new Map([[id,0]]),next=new Map(),todo=new Set([id]);
  while(todo.size){
   let u,best=Infinity;for(const v of todo)if(costs.get(v)<best){u=v;best=costs.get(u)}
   todo.delete(u);
   for(const a of rev.get(u)||[]){
    const d=best+a.length;
    if(d>=(costs.get(a.from)??Infinity)-1e-6)continue;
    costs.set(a.from,d);next.set(a.from,a);todo.add(a.from);
   }
  }
  return {id,costs,next};
 }
 function from(fix,dest){
  const {edge:e,i,point,m}=fix,{costs,next}=dest;
  const L=e.s.at(-1),back=e.oneway?Infinity:(costs.get(e.from)??Infinity)+m,forward=(costs.get(e.to)??Infinity)+L-m;
  if(!Number.isFinite(Math.min(back,forward)))return null;
  const reverse=back<forward;
  const p=reverse?e.points.slice(0,i+1).reverse():e.points.slice(i+1);
  let at=reverse?e.from:e.to;
  const legs=[{edge:e,reverse,points:[point,...p],from:null,to:at,length:reverse?m:L-m,portal:false}];
  while(at!==dest.id){
   const a=next.get(at);if(!a||legs.length>nodes.length+1)return null;
   legs.push({...a,points:a.portal?[]:a.reverse?a.edge.points.slice().reverse():a.edge.points});at=a.to;
  }
  return {legs,length:Math.min(back,forward)};
 }
 return {toward,from,locate,names,zones};
}