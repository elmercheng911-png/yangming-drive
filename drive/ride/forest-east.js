// Eastern routes use their own sample indices. The approach and the shared
// tail belong to the short route. Seed the long alternative only between
// its fork and merge so the same hillside is never planted twice.
export function addEasternSectors(sectors,east,spur,west){
 for(const road of [spur,west]){
  if(!road)continue;
  const {route,widths,stations,arms}=road,path=road===west?5:3;
  const blocked=new Uint8Array(route.length),shoulder=new Uint8Array(route.length);
  for(const [a,b] of road.bridges||[road.bridge])blocked.fill(1,Math.max(0,a-3),b+4);
  for(const [i,side,w] of arms){
   const radius=Math.ceil(2+w*.74);
   for(let j=Math.max(i-radius,0);j<=Math.min(i+radius,route.length-1);j++)shoulder[j]|=side>0?1:2;
  }
  const meta={route,widths,stations,path,blocked,shoulder};
  const stop=route.length-(path===5?1:14);
  for(let i=path===5?7:0;i<stop;i+=24){
   const end=Math.min(stop,i+24),j=(i+end)>>1;
   if(blocked[i]&&blocked[j]&&blocked[end])continue;
   sectors.push({i,end,x:route[j][0],z:route[j][2],records:null,east:meta});
  }
 }
 if(!east)return;
 for(const key of ['short','long']){
  const long=key==='long',path=long?2:1;
  const route=east[key],widths=east[key+'Widths'];
  const stations=new Float64Array(route.length),blocked=new Uint8Array(route.length);
  const sections=east[key+'Sections'];
  const marker=(name,otherwise)=>sections.find(([label])=>label.startsWith(name))?.[1]??otherwise;
  const approach=marker('至善路三段',1200),climb=marker('至善路三段336巷',3170);
  const ridge=marker('萬崁公路／北28鄉道',5437),foothill=marker('內中福路',10281);
  const town=long?marker('景美路',13062):marker('員潭路',13912);
  const coast=long?marker('北部濱海公路',13563):Infinity;
  const endTown=marker('加投路',long?east.longMerge:east.shortMerge);
  for(let i=1;i<route.length;i++){
   const [x,y,z]=route[i],p=route[i-1];
   stations[i]=stations[i-1]+Math.hypot(x-p[0],y-p[1],z-p[2]);
  }
  for(const [a,b] of east[key+'Bridges']||[])blocked.fill(1,Math.max(0,a-4),b+5);
  if(long)blocked.fill(1,east.longTunnel[0]-11,east.longTunnel[1]+12);
  for(const i of [east.split,east[key+'Merge']])blocked.fill(1,i-19,i+26);
  const meta={route,widths,stations,path,blocked,approach,climb,ridge,foothill,town,coast,endTown};
  const stop=long?east.longMerge:route.length-36;
  // The first part is the return past the museum on the existing approach.
  for(let i=long?east.split:east.baseStart+28;i<stop;i+=26){
   const end=Math.min(stop,i+26),j=(i+end)>>1;
   if(blocked[i]&&blocked[j]&&blocked[end])continue;
   sectors.push({i,end,x:route[j][0],z:route[j][2],records:null,east:meta});
  }
 }
}

// Retain the open, seaward side of the coast road. Its low ground cover
// differs from the damp uphill banks on the Wanxi and Wankan roads.
export function eastPlanting(e,i,side,p,s,r,plant,types,ground,cover,next){
 if(e.blocked[i])return;
 if(e.path===3)return bridgeApproach(e,i,side,p,s,r,plant,types,ground,cover,next);
 if(e.path===5)return westPlanting(e,i,side,p,s,r,plant,types,ground,cover,next);
 const {mountains,edge,middle,ferns,reeds,tufts,bladesNear,bamboos,bank,thicket,sapling,shrubs}=types;
 const shore=i>=e.coast&&i<e.endTown,sea=shore&&side>0;
 const urban=i<e.approach||i>=e.endTown||e.path===2&&i>=e.town&&i<e.coast;
 const summit=i>=e.climb&&i<e.foothill,crest=i>e.ridge&&i<e.foothill;
 const fields=e.path===1&&i>e.town&&i<e.endTown||i>e.foothill&&i<e.foothill+900;
 const q=side*(p.hw+5.3),relief=ground(p.x+q*p.nx,p.z+q*p.nz)-p.y;
 const moisture=cover(p.x*.058,p.z*.058),village=fields&&Math.abs(relief)<.37;
 const open=sea||shore&&relief<.47||village&&moisture<.74||
            crest&&relief<-.96&&cover(p.x*.011,p.z*.011)>.57;
 if(urban){
  if(s>next.tree&&r()<.22){
   plant(edge[Math.floor(3*r())],5.17+1.88*r(),.68+.38*r(),.81+.36*r(),true);
   next.tree=s+11.66+8.82*r();
  }
  if(r()<.33)plant(ferns[Math.floor(2*r())],4.32+.92*r(),.63,.63);
  return;
 }
 if(!open&&s>=next.tree){
  const size=summit?1.14+.39*r():.89+.45*r();
  const tree=mountains[relief>.52&&r()>.47?2:Math.floor(2*r())];
  plant(tree,4.46+r()*2.19,size,(.84+.42*r())*(shore?.81:1),true,null,.19);
  next.tree=s+(summit?4.71:6.59)+3.84*r();
 }
 if(!open&&s>=next.grove){
  const bamboo=summit&&relief>.32&&cover(.022*p.x,.022*p.z)>.68;
  if(bamboo)plant(bamboos[Math.floor(r()*2)],4.6+2.58*r(),.82+.34*r(),.91+.29*r(),true);
  else plant(sapling,6.43+3.57*r(),.8+.63*r(),.81+.43*r(),true,null,.18);
  plant(middle[Math.floor(3*r())],11.68+5.21*r(),1.05+.61*r(),.89+.55*r(),true,null,.17);
  next.grove=s+(summit?3.09:4.44)+3.53*r();
 }
 const start=shore?2.24:fields?2.5:1.59;
 if(!open&&r()<.52)plant(ferns[Math.floor(r()*2)],start+.27+r(),.67+.61*r(),.82+.43*r());
 if(relief>.21&&r()<.36)plant(bank,start+.59+1.11*r(),.65+.62*r(),.6+.66*r(),false,null,.09);
 for(let j=0;j<(sea?2:3);j++){
  const reed=open&&r()<(sea?.24:.58);
  const w=.62+.65*r(),h=w*(.56+.47*r())*(sea?.56:1);
  plant((reed?reeds:tufts)[Math.floor(r()*2)],start+.36+r()+1.08*j,w,h,false,null,.069,j>1?1:0);
 }
 if(r()<.57)plant(bladesNear,start+.26+.47*r(),.69+.57*r(),.39+.55*r(),false,[.21,.34,.077],.04,1);
 if(!sea&&r()<(open?.19:.76)){
  const size=.69+.56*r();
  plant(shrubs[Math.floor(r()*3)],start+.87+1.62*r(),size,size*(open?.63:.92));
  if(!open)plant(thicket,start+3.12+2.64*r(),.88+.74*r(),.63+.76*r(),false,null,.15,1);
 }
}

// Gezhi Road climbs past the hot springs and the visitor centre. Beyond
// the ridge the left shoulder is a window towards the bamboo-lake basin.
function westPlanting(e,i,side,p,s,r,plant,t,ground,cover,next){
 const {middle,canopy,mountains,shrubs,tufts,ferns,treeFerns,rocks,bank,thicket,canes,sapling,drift,near}=t;
 const right=side>0,select=a=>a[Math.floor(a.length*r())];
 const mouth=(e.shoulder[i]&(right?1:2))!==0;
 const range=(a,b)=>s>a&&s<b;
 const campus=s<340,spa=range(1272,2290),district=range(3114,3620)||range(5017,5214);
 const urban=campus||spa||district||range(740,1035);
 const crest=s>4550,level=right&&s>4270;
 const d=side*(p.hw+9.24),hill=ground(p.x+p.nx*d,p.z+p.nz*d)-p.y;
 const patch=cover(p.x*.029+.317,p.z*.029),growth=cover(p.x*.114,p.z*.114);
 const bamboo=range(5441,5750);
 const outlook=!right&&(range(4577,5008)||s>5344&&!bamboo)||right&&range(2756,2872);
 const grass=outlook||level&&s>4664&&patch<.67;
 const shoulder=urban?3.65:1.96;
 if(bamboo&&!mouth&&s>=next.tree){
  const light=.84+.28*growth;
  plant(select(t.bamboos),4.12+2.41*r(),.83+.34*r(),.77+.34*r(),true,[light*.91,light,light*.76],.16);
  if(r()<.77)plant(canes,2.54+1.21*r(),.84+.38*r(),.9+.43*r(),false,null,.14);
  next.tree=s+3.41+3.17*r();
 }
 if(!mouth&&!outlook&&!campus&&s>=next.tree){
  if(!grass||growth>.61){
   const w=(.92+.64*r())*(urban?.84:1),h=(.84+.49*r())*(crest?.73:1.08);
   const light=.74+.39*growth;
   plant(select(r()<.54?canopy:mountains),(urban?6.87:5.11)+2.41*r(),w,h,true,[.88*light,light,light],.205);
  }
  next.tree=s+(urban?8.88:crest?6.49:3.75)+4.16*r();
 }
 if(!outlook&&!campus&&s>=next.grove){
  if(!grass||growth>.47)plant(select(middle),11.63+r()*4.61,1.12+.57*r(),.79+.55*r(),true,null,.23);
  if(!urban&&r()<.77)plant(sapling,6.16+3.23*r(),1.06+.63*r(),.76+.42*r(),true,null,.22);
  next.grove=s+(urban?5.21:3.14)+3.2*r();
 }
 if(mouth||campus)return;
 if(urban){
  if(r()<.36)plant(select(shrubs),4.57+1.31*r(),.79+.55*r(),.51+.33*r());
  if(!district&&r()<.22)plant(select(ferns),4.09+1.47*r(),.94,.78);
  return;
 }
 if(hill>1.4&&patch>.36&&r()<.31){
  const w=.77+1.37*r();
  plant(select(rocks),3.57+3.14*r(),w,w*(.67+.67*r()),false,[.79,.81,.77],.24);
 }
 if(!grass){
  if(!crest&&growth>.49&&r()<.17)plant(select(treeFerns),3.07+2.44*r(),.74+.34*r(),.72+.57*r(),false,null,.19);
  if(r()<.67)plant(select(ferns),shoulder+.72*r(),.86+.52*r(),.87+.39*r());
  if(r()<.62)plant(select(shrubs),3.05+1.04*r(),.97+.64*r(),.68+.63*r());
  if(r()<.54)plant(thicket,4.29+1.49*r(),1.18+.65*r(),.92+.58*r(),false,null,.16);
  if(hill>.27&&r()<.43)plant(bank,shoulder+.42+1.02*r(),.69+.54*r(),.8+.52*r(),false,null,.136);
 }
 if(crest&&hill>.57&&growth>.47&&r()<.54)plant(canes,3.64+1.54*r(),.75+.38*r(),.78+.29*r(),false,null,.14);
 for(let j=0;j<(grass?5:2);j++){
  const head=grass&&r()<.56+.32*growth;
  plant(select(head?near:tufts),shoulder+.29+1.18*j+.73*r(),.68+.74*r(),
   (.57+.76*r())*(outlook?.78:1),false,head?[1.13,.98,.78]:null,.092,j>2?1:0,head?patch+.63*r():null);
 }
 if(grass)for(let j=0;j<5;j++){
  if(r()>.43+.42*growth)continue;
  plant(drift,7.85+j*2.34+1.88*r(),1.26+.67*r(),.85+.43*r(),false,[1.09,1,.78],.11,1,patch+.77*r());
 }
}

// From the west abutment to the Zhonghu fork. The narrow exposed ridge
// carries low silvergrass, with denser evergreen stands on sheltered banks.
function bridgeApproach(e,i,side,p,s,r,plant,t,ground,cover,next){
 const {near,drift,canes,ferns,tufts,rocks,mountains,shrubs,sapling,bank,middle,thicket}=t;
 const right=side>0,opening=(e.shoulder[i]&(right?1:2))!==0;
 const d=side*(p.hw+9.8),slope=ground(p.x+d*p.nx,p.z+d*p.nz)-p.y;
 const wind=cover(.028*p.x,.028*p.z),pocket=cover(.11*p.z,.11*p.x);
 const lookout=!right&&(i<340||i>755)||slope< -3.7;
 const sunlit=i<215||i>636&&i<1180||right&&(i<314||i>786||wind<.5);
 const short=opening||lookout||sunlit||i>527&&i<570||i>745&&i<801;
 if(i>76&&i<210){
  if(!opening)for(let j=0;j<4;j++)plant(tufts[j%2],2.7+j*.87+r(),.92+.58*r(),.48+.31*r(),false,null,.075);
  return;
 }
 const face=right&&i<348;
 if(face||opening||i>1321||!lookout&&slope>1.08){
  // Plant behind minor openings instead of leaving a rectangular gap
  // across the hill. The branch distance test protects both edges.
  for(let j=0;j<(face?4:2);j++){
   const d=5.68+j*4.51+3.74*r();
   if(!lookout&&r()<(face?.21:.12))plant(middle[Math.floor(3*r())],d,.89+.56*r(),.76+.58*r(),true,null,.235);
   else if(!lookout&&r()<.24)plant(sapling,d,1.01+.43*r(),.82+.34*r(),true,null,.185);
   if(r()<.58)plant(thicket,d-.63,.97+.81*r(),(lookout?.47:.83)+.48*r(),false,null,.17,j>1?1:0);
   if(r()<.64)plant(shrubs[Math.floor(r()*3)],d+.63,1.11+.58*r(),.73+.47*r(),false,null,.147);
  }
 }
 if(!short&&s>=next.tree){
  const shade=.69+.36*wind;
  const tree=mountains[Math.floor(3*r())];
  plant(tree,5.26+r()*2.64,.87+.46*r(),.72+.39*r(),true,[shade*.89,shade,shade],.21);
  next.tree=s+4.86+5.12*r();
 }
 if(!lookout&&!opening&&i>205&&s>=next.grove){
  if(!sunlit||wind>.53)plant(sapling,9.51+3.73*r(),.96+.49*r(),sunlit?.67:1.08,true,null,.19);
  next.grove=s+3.73+5.41*r();
 }
 if(!opening&&slope>2.23&&pocket>.51&&r()<.28){
  const w=.76+r()*1.33;
  plant(rocks[Math.floor(2*r())],4.17+3.73*r(),w,w*(.59+.52*r()),false,[.83,.86,.86],.28);
 }
 if(opening){
  for(let j=0;j<4;j++)plant(tufts[j%2],3.28+j*1.32+r(),.83+.65*r(),.57+.41*r(),false,null,.098);
  return;
 }
 if(!short||wind>.58){
  if(r()<.61)plant(ferns[Math.floor(2*r())],2.68+.72*r(),.69+.64*r(),.73+.38*r());
  if(!short&&r()<.33)plant(bank,3.34+.82*r(),.81+.53*r(),.79+.36*r(),false,null,.13);
  if(r()<.52)plant(shrubs[Math.floor(3*r())],3.77+2.19*r(),.82+.65*r(),short?.51:1.19);
  if(!lookout&&r()<.58)plant(canes,4.96+2.91*r(),.72+.41*r(),.61+.48*r(),false,null,.12);
 }
 const yaw=.84*wind+.56*pocket-.73;
 for(let j=0;j<(short?5:2);j++){
  const gap=2.59+j*1.08+.72*r(),head=r()<(short?.73+.19*wind:.17);
  const kind=(head?near:tufts)[Math.floor(2*r())];
  const h=(.68+.61*r())*(lookout?.62:.97);
  plant(kind,gap,.86+.62*r(),h,false,head?[1.04+.27*pocket,.97+.17*wind,.79]:null,.081,j>2?1:0,yaw+.61*r());
 }
 if(short)for(let j=0;j<5;j++){
  if(r()>.46+.55*pocket)continue;
  plant(drift,7.93+2.36*j+1.81*r(),1.18+.76*r(),.86+.57*r(),false,[1.11,.95,.77],.09,1,yaw+.69*r());
 }
}
