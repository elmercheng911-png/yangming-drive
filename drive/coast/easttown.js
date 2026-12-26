// Route 2 eastern buildings. Polygon sources, ODbL and CC BY 4.0, see sources.txt.
// Preserve the base footprints. The final Qingyun arcades are supplied separately.
export function applyEastTown(g,east){
 if(g.eastTown)return;
 const map=new Map(east.patches.map(r=>[r[0]+','+r[1],r]));
 const blocked=new Set((east.blocked||[]).map(([x,z])=>x+','+z));
 g.lots=g.lots.filter(([x,z])=>!blocked.has(x+','+z));
 for(const row of g.lots){
  const p=map.get(row[0]+','+row[1]);if(!p)continue;
  const [,,n,k,label,d,s,h,profile]=p;
  row[3]=n;row[4]=k;row[9]=label;
  row[10]={east:true,d,s,h,profile};
  if(row[0]===19353.3&&row[1]===-3974.7)row[10].base=17.48;
 }
 g.lots.push(...east.extra);
 const harbour=east.extra.filter(r=>r[10]?.profile>=12);
 g.clearBitou=forest=>{
  const copy=new Int16Array(forest.length);let k=0;
  for(let i=0;i<forest.length;i+=4){
   const x=forest[i],z=forest[i+2];
   if(x>19036&&x<19550&&z>-4015&&z< -3550&&harbour.some(r=>(x-r[0])**2+(z-r[1])**2<(r[2]+4)**2))continue;
   copy[k++]=x;copy[k++]=forest[i+1];copy[k++]=z;copy[k++]=forest[i+3];
  }
  return copy.subarray(0,k);
 };
 g.fitBitou=terrain=>{
  const pos=terrain.attributes.position;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i);
   if(x<19036||x>19550||z< -4015||z> -3550)continue;
   let y=pos.getY(i);
   for(const r of harbour){
    const {base,profile}=r[10];
    if(!base)continue;
    const d=Math.hypot(x-r[0],z-r[1])-r[2];
    if(d>12)continue;
    y=min(y,base-.18+max(0,d-(profile===13?5:2))*.96);
   }
    // OSM 421917798, 福靈宮. Cut a terrace around the temple footprint.
    // Heights are fitted to the approach, without lifting the ground seaward.
    const r=Math.hypot(x-19353.3,z+3974.7);
    if(r<19)y=min(y,16.1+max(0,r-8.5)*1.26);
   pos.setY(i,y);
  }
  pos.needsUpdate=true;terrain.computeVertexNormals();
 };
 g.eastTown=true;
}
const {sin,cos,min,max,PI,round,pow}=Math;
const cream=0xe5dfce,shade=0xb8ad94,stone=0xcdc9b8;
function ring(b,at,x,z,y,profile,segments){
 for(let i=0;i<segments;i++){
  const point=(j,k)=>{
   const [r,h]=profile[j],a=k*2*PI/segments;
   return at(x+r*cos(a),y+h,z+r*sin(a));
  };
  for(let j=0;j<profile.length-1;j++){
   b.quad(point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1),0,profile[j][2]);
  }
 }
}
function arch(b,f,x,y,w,h,z,mobile,lit){
 const {at,box}=f,r=w*.43,c=y+h-r,steps=mobile?8:16;
 const arc=(a,d,u)=>at(x+cos(a)*d,c+sin(a)*d,u);
 // Inset dark glazing, with a raised moulding following the arch.
 const edge=r*.132;
 box(x,(y+c)/2,z,w*.86,c-y,.052,lit?0x546467:shade,lit?31:0);
 for(const side of [-1,1])box(x+side*(r+edge*.5),(y+c)/2,z+.06,edge,c-y,.16,cream);
 for(let k=0;k<steps;k++){
  const a=PI*k/steps,d=PI*(k+1)/steps;
  b.quad(at(x,c,z+.02),arc(a,r,z+.02),arc(d,r,z+.02),at(x,c,z+.02),0,lit?0x405051:shade);
  b.quad(arc(a,r,z+.14),arc(a,r+edge,z+.14),arc(d,r+edge,z+.14),arc(d,r,z+.14),0,cream);
  b.quad(arc(a,r,z+.02),arc(a,r,z+.14),arc(d,r,z+.14),arc(d,r,z+.02),0,stone);
 }
}
function palace(b,g,p,base,top,mobile,q){
 // OSM way 534388563: octagonal end wings, paired turrets and central volume.
 // Local axes are longitudinal and landward, origin on the highway centre.
 const [x,,z]=g.route[p],a=g.route[p-1],c=g.route[p+1];
 const l=Math.hypot(c[0]-a[0],c[2]-a[2]),dx=(c[0]-a[0])/l,dz=(c[2]-a[2])/l;
 const at=(u,y,d)=>[x+dx*u-dz*d,y,z+dz*u+dx*d];
 const xy=(u,d)=>{const [x,,z]=at(u,0,d);return [x,z]};
 for(const [u,d,r,lift] of [[-31.5,-32,8.3,.2],[27,-31,8.2,.2],[-2.7,-32,10,1.4],[-21.5,-27.5,3.3,.75],[17.9,-27.4,3.3,.75]]){
  const origin=top+lift;
  const shape=[[.96*r,-lift-.24,stone],[.96*r,.65,cream],[1.03*r,.72,shade],[1.03*r,1.02,cream]];
  const steps=mobile?6:11;
  for(let i=0;i<=steps;i++){
   const phi=i*PI/(2*steps);
   shape.push([r*cos(phi),1.04+r*.79*sin(phi)+r*.12*pow(i/steps,5),0xeae6d6]);
  }
  ring(b,at,u,d,origin,shape,mobile?16:28);
  const h=origin+1.04+r*.91;
  ring(b,at,u,d,h,[[.12,-.2,0x83672c],[.12,.12,0x9f7425],[.18,.2,0xb99647],[.04,1.04,0x976f24],[0,1.26,0xc59839]],8);
 }
 // Low-relief architectural bays are placed on the actual polygon faces.
 for(let i=0;i<q.length;i++){
  const f=b.face(q[i],q[(i+1)%q.length]),w=f.len;
  if(w<1.35)continue;
  const bays=max(1,round(w/3.45));
  f.box(w/2,top-.4,.1,w+.04,.24,.38,stone);
  f.box(w/2,top,.19,w+.13,.32,.55,cream);
  for(let j=0;j<bays;j++){
   const u=(j+.5)*w/bays;
   arch(b,f,u,base+4.34,min(3.05,w/bays*.82),max(2.4,top-base-5.3),.06,mobile,true);
  }
 }
 // The long compound wall is separate from the footprint. Leave road and
 // junction cuts open. Follow the DEM grade instead of a raised level plane.
 const first=-80,last=108,width=4;
 for(let s=first;s<last;s+=width){
  const d=-12.28,u=s+width*.5,[X,Z]=xy(u,d);
  const f=b.face(xy(s,d),xy(s+width,d)),y=g.earth(X,Z);
  const wall=min(4,max(2.6,g.route[p][1]+4-y+.004*u));
  f.box(2,y+wall/2-.28,0,width+.025,wall+.56,.42,cream);
  f.box(.12,y+wall/2-.11,.07,.3,wall+.65,.55,stone);
  f.box(2,y+wall-.14,.025,width+.02,.19,.57,shade);
  f.box(2,y+wall+.023,.024,width+.03,.18,.65,cream);
  f.box(2,y+.32,.016,width+.03,.65,.55,stone);
  arch(b,f,2.09,y+.79,3.18,wall-.41,.239,mobile,false);
 }
}
function eaves(b,f,y,depth,span,mobile,red){
 const {at,len}=f,panels=mobile?12:26,mid=len*.5;
 const step=span/panels;
 const edge=(u,v)=>y+1.19*pow(Math.abs((u-mid)*2/span),5)*(.8+.2*v)+v*v*2.32;
 const pt=(u,v,shift=0)=>at(u,edge(u,v)+shift,.38-v*depth);
 for(let i=0;i<panels;i++){
  const a=mid-span/2+i*step,c=a+step;
  const fill=red?0xaa582d:0x516961;
  for(let j=0;j<4;j++){
   const l=j/4,r=(j+1)/4;
   b.quad(pt(a,l),pt(c,l),pt(c,r),pt(a,r),0,i%2?fill:red?0xa14c29:0x485b52);
  }
  for(const [dz,hue] of [[0,0xbf9844],[-.19,0x8a3324],[-.38,0x28605b]]){
   b.quad(pt(a,0,dz-.19),pt(c,0,dz-.19),pt(c,0,dz),pt(a,0,dz),0,hue);
  }
  b.quad(pt(a,1),pt(c,1),pt(c,1,.36),pt(a,1,.36),0,red?0xca933e:0xb7ae79);
 }
}
function court(b,g,ff,index,y,extent,mobile){
 // Measure to each road edge, not the centre point alone. The façade can
 // face the neighbouring side street instead of the main carriageway.
 const {len,at}=ff,paths=[];
 const lo=max(1,index-15),hi=min(index+16,g.route.length);
 for(let i=lo;i<hi;i++)paths.push([g.route[i-1],g.route[i],max(g.widths[i-1],g.widths[i])*.5+.58]);
 for(const branch of g.branches){
  if(Math.abs(branch.index-index)>32)continue;
  for(let i=1;i<branch.points.length;i++)paths.push([branch.points[i-1],branch.points[i],branch.width*.5+.32]);
 }
 function boundary(x,z){
  let d=1e5,y=0;
  for(const [p,q,w] of paths){
   const u=q[0]-p[0],v=q[2]-p[2],s=max(0,min(1,((x-p[0])*u+(z-p[2])*v)/max(.001,u*u+v*v)));
   const gap=Math.hypot(x-p[0]-s*u,z-p[2]-s*v)-w;
   if(gap<d){d=gap;y=p[1]+s*(q[1]-p[1]);}
  }
  return {d,y};
 }
 function reach(u){
  let d=0;
  for(let n=0;n<14;n++){
   const [x,,z]=at(u,0,d),a=boundary(x,z);
   if(a.d<=.02||d>=extent)return [max(.01,d),a.d<.09?a.y+.06:g.earth(x,z)+.13];
   d=min(extent,d+a.d);
  }
  return [d,g.route[index][1]+.065];
 }
 const cols=max(2,Math.ceil(len/(mobile?1.95:1.17))),rows=max(2,Math.ceil(extent/(mobile?2.45:1.22)));
 let prev;
 for(let j=0;j<=cols;j++){
  const u=len*j/cols,[range,level]=reach(u),line=[];
  for(let k=0;k<=rows;k++){
   const t=k/rows,d=range*t,[x,,z]=at(u,0,d);
   const slope=y+(level-y)*max(0,(t-.14)/.86);
   const p=[x,max(slope,g.earth(x,z)+.055),z];line.push(p);
   const down=([X,Y,Z])=>[X,Y-2.15,Z];
   if(k&&(j===0||j===cols)){
    const a=line[k-1];
    if(j)b.quad(p,down(p),down(a),a,0,0x807c70);
    else b.quad(a,down(a),down(p),p,0,0x807c70);
   }
   if(!prev)continue;
   if(k){
    b.quad(prev[k],p,line[k-1],prev[k-1],0,(k+j)%5?0xaaa69b:0xa39f93);
    if(!mobile&&range>2.5&&k%2===0){
     const up=([X,Y,Z])=>[X,Y+.012,Z];
     b.quad(up(prev[k]),up(p),up(line[k-1]).map((v,i)=>v*.032+p[i]*.968),up(prev[k-1]).map((v,i)=>v*.032+prev[k][i]*.968),0,0x75756c);
    }
   }
   if(k===rows)b.quad(down(prev[k]),down(p),p,prev[k],0,0x76746c);
  }
  prev=line;
 }
}
export function eastProfile(b,g,ctx,mobile){
 const {q,profile:f,ff,base,roofY,ground,index,walk,front,label,n:levels}=ctx;
 const {box,len,at}=ff,mid=len*.5;
 if(f===12||f===13){
  if(ctx.base&&f===12&&Math.hypot(q[0][0]-g.route[index][0],q[0][1]-g.route[index][2])<26)court(b,g,ff,index,base+.065,7.8,mobile);
  const industrial=f===13;
  box(mid,roofY+.17,-.013,len,.28,.19,0xb7b3a5);
  if(industrial){
   const d=10.35,h=roofY+.21,peak=h+1.87;
   const L=at(-.18,h,.25),R=at(len+.18,h,.25),P=at(mid,peak,.25),B=at(mid,peak,-d);
   b.quad(L,R,P,P,0,0xb8bdaf);
   b.quad(L,P,B,at(-.18,h,-d),0,0x4b6a76);
   b.quad(P,R,at(len+.18,h,-d),B,0,0x7c8e98);
   box(mid,h+.73,.34,len*.21,.37,.22,0x748385,33);
   for(let j=0;j<=3;j++)box(.2+j*(len-.4)/3,(base+roofY)/2,.12,.27,roofY-base,.32,0xbbc6cb);
   box(mid,base+3.18,.4,len+.15,.31,1.12,0x597589);
  }else{
   const edge=min(1.07,walk+.09);
   const light=[0x919a9b,0x87a39e,0xceb890,0xa59283,0x7f9298][index%5];
   const dark=[0x43806f,0x3b586f,0x825148][index%3];
   box(mid,base+.13,.06,len,.26,.33,0x777973);
   for(let j=1;j<levels;j++){
    const y=base+ground+3.16*(j-1);
    box(mid,y+.13,.11,len,.21,.29,light);
    if((index+j)%3!==1){
     box(mid,y+.4,.26,len-.24,.47,.56,light);
     box(mid,y+2.53,.26,len-.27,.112,.51,dark);
     if(!mobile){
      for(let k=0;k<=12;k++)box(.26+(len-.52)*k/12,y+1.61,.41,.025,1.89,.024,0x6b7875);
      for(const h of [.84,1.61,2.52])box(mid,y+h,.422,len-.3,.038,.045,0x727776);
     }
    }
   }
   box(mid,base+ground-.19,edge*.42,len-.04,.23,edge,dark);
   box(.14,(base+roofY)*.5,.091,.12,roofY-base,.17,0x958c82);
   if(index%3!==2){
    const d=min(2.08,len*.54);
    box(mid,roofY+.84,-1.65,d,1.45,2.5,light);
    box(mid,roofY+1.61,-1.65,d+.2,.12,2.73,dark);
   }
   if(!mobile&&levels>=2)box(len-.62,base+ground+1.01,.239,.85,.56,.38,0xcccbc8,34);
  }
  return;
 }
 if(f===7||f===8||f===11){
  court(b,g,ff,index,base+.08,f===11?6:f===7?18:13,mobile);
  if(f===7||f===8) court(b,g,b.face(q[(front+1)%q.length],q[(front+2)%q.length]),index,base+.04,f===7?2.5:.37,mobile);
 }
 if(f===1){
  palace(b,g,index,base,roofY,mobile,q);return;
 }
 if(f===2||f===3||f===4||f===5){
  // Qingyun Temple and the separate Chinese-style buildings in Wai'ao.
  const red=f!==2,step=red?3.23:4.02,cols=max(2,round(len/step));
  eaves(b,ff,roofY+.11,min(6,len*.3),len+.67,mobile,red);
  eaves(b,ff,base+ground-.07,1.62,len+.4,mobile,red);
  for(let j=0;j<=cols;j++){
   const x=.23+(len-.46)*j/cols;
   box(x,base+(roofY-base)/2,.39,.36,roofY-base,.33,red?0x9a3225:0x822d27);
   for(const y of [base,base+ground]){
    box(x,y+.31,.41,.57,.61,.44,stone);
    box(x,y+2.99,.43,.73,.23,.54,0xb89551);
   }
  }
  box(mid,base+ground-.33,.51,len*.33,.76,.16,0x45372a);
  if(!mobile)for(let j=0;j<=round(len/.62);j++){
   box(.16+(len-.32)*j/round(len/.62),base+.63,.91,.094,1.18,.11,stone);
  }
  box(mid,base+1.16,.91,len,.16,.18,stone);
  if(f===3||f===4){
   // Front and rear halls. Model the recessed side galleries facing
   // eastbound riders, with covered posts and stone balustrades.
   for(let i=0;i<q.length;i++){
    if(i===front)continue;
    const wall=b.face(q[i],q[(i+1)%q.length]),w=wall.len;
    if(w<4.2)continue;
    const count=max(1,round(w/3.36)),pitch=w/count;
    wall.box(w*.5,roofY+.02,.13,w+.04,.28,.78,0xa36532);
    wall.box(w*.5,roofY-.18,.19,w,.12,.82,0x426158);
    for(const y of [base,base+ground]){
     wall.box(w*.5,y+.41,.14,w,.95,.41,stone);
     wall.box(w*.5,y+1,.34,w,.11,.18,0xbdb8a5);
     wall.box(w*.5,y+3.86,.23,w,.21,.52,0xbc964c);
     for(let j=0;j<count;j++){
      const x=(j+.5)*pitch;
      wall.box(x,y+2.17,.056,pitch*.71,2.15,.093,0x514740);
      wall.box(x,y+3.27,.18,pitch*.87,.16,.39,0x8b442f);
      wall.box(j*pitch+.18,y+2.11,.21,.26,4.28,.25,0x922d25);
      wall.box(j*pitch+.18,y+3.56,.27,.69,.27,.36,0x365849);
      if(!mobile)for(let k=-2;k<=2;k++)wall.box(x+pitch*.125*k,y+2.17,.145,.047,2.16,.064,0xb68c50);
     }
    }
   }
  }
 }
 if(f===7){
  // Orange canvas and tile edge facing the highway at Longdong.
  for(const facade of [ff,b.face(q[(front+1)%q.length],q[(front+2)%q.length])]){
   const {at,box,len}=facade,n=2*round(len/.86);
   const width=facade===ff?min(walk+1.05,2.55):1.52;
   for(let j=0;j<n;j++){
    const r=j*len/n,s=(j+1)*len/n,y=base+ground-.12,h=y-.87;
    const c=j%2?0xe56323:0xfff6e5;
    const a=at(r,y,.13),b1=at(s,y,.13),p=at(s,h,width),q1=at(r,h,width);
    b.quad(q1,p,b1,a,0,c);b.quad(a,b1,p,q1,0,c);
    b.quad(at(r,h-.5,width),at(s,h-.5,width),p,q1,0,c);
   }
   box(len/2,base+ground-1.48,width-.02,len,.048,.105,0x6e5749);
   for(let i=0;i<=3;i++)box(.1+(len-.2)*i/3,base+1.38,width-.056,.079,2.76,.079,0x686659);
   box(len/2,base+.07,width*.5,len+.06,.17,width+.3,0xa69983);
  }
  box(mid,roofY,.05,len+.18,.31,.47,0x8a3826);
  b.quad(at(0,roofY,.17),at(len,roofY,.17),at(len,roofY+1.38,-3),at(0,roofY+1.38,-3),0,0xa84b2c);
 }
 if(f===8){
  const width=min(.94,walk+.23);
  // The narrow side wall is the first one seen riding south.
  for(let i=0;i<q.length;i++)if(i!==front){
   const wall=b.face(q[i],q[(i+1)%q.length]),w=wall.len;
   if(w<4.6)continue;
   const bays=max(1,round(w/4.2));
   for(const y of [base+ground,base+ground+3.16]){
    wall.box(w*.5,y+.17,.056,w,.19,.18,0xbbb1a8);
    for(let j=0;j<bays;j++){
     const c=(j+.5)*w/bays,L=min(2.4,w/bays-.48);
     wall.box(c,y+2.65,.19,L,.091,.46,0xb29c90);
     wall.box(c,y+.56,.135,L,.084,.31,0xe2d8c6);
     if(!mobile){
      for(let m=0;m<=9;m++)wall.box(c-L*.5+L*m/9,y+1.55,.25,.024,2.04,.025,0x797976);
      for(const h of [.63,1.31,2.49])wall.box(c,y+h,.26,L,.035,.047,0x656661);
     }
    }
   }
   wall.box(w-.17,base+3.41,.082,.112,6.86,.15,0xb4afa3);
   if(!mobile)wall.box(.82,base+4.14,.217,.86,.54,.35,0xbdbfb5,34);
  }
  for(const y of [base+ground,base+ground+3.16]){
   box(mid,y,width*.44,len,.19,width,0xb3a59a);
   box(mid,y+.36,width*.78,len,.76,.12,0xcda9a4);
   box(mid,y+.99,width*.8,len,.054,.081,0x75766c);
   for(let k=0;k<=round(len/.78);k++)box(.14+(len-.28)*k/round(len/.78),y+.82,width*.8,.049,.34,.049,0x818583);
  }
 }
 if(f===11&&len>2.3){
  // Fulong station approach. Recessed entrances, separate ground-floor
  // posts, alternating sunshades, painted fascia and framed upper windows.
  const bays=max(1,round(len/4.05)),pitch=len/bays,inset=len<4.5?.74:1.62;
  const w=min(walk+.28,1.13),awning=[0x2a7364,0x3b7467,0x315e52,0x387961][index%4];
  box(mid,base+.04,-inset*.44,len,.103,inset+.29,0xa19d91);
  box(mid,base+ground-.19,-inset*.45,len,.39,inset+.36,0xb6b19f);
  for(let j=0;j<=bays;j++){
   const x=.14+(len-.28)*j/bays;
   box(x,base+ground*.46,.012,.28,ground*.93,.31,0xaba69a);
   box(x,base+.32,.02,.34,.72,.35,0x797d77);
   if(j===0||j===bays)box(x,base+ground*.5,-inset*.54,.12,ground,inset,0xa29d8e);
  }
  for(let j=0;j<bays;j++){
   const x=(j+.5)*pitch,l=x-pitch*.5,r=x+pitch*.5;
   const y=base+ground-.52,z=y-.45;
   b.quad(at(l,z,w),at(r,z,w),at(r,y,.1),at(l,y,.1),0,awning);
   box(x,z-.135,w,pitch-.04,.31,.082,awning);
   box(x,z-.276,w+.025,pitch-.04,.056,.077,0xede1ad);
   box(x,y+.14,.15,pitch-.04,.54,.16,0xc2b594);
   if(j===0&&label>=0&&!mobile)box(x,y+.14,.268,pitch-.09,.55,.09,0xffffff,72+label);
   for(let k=1;k<levels;k++){
    const h=base+ground+3.16*(k-1);
    box(x,h+.44,.13,pitch-.13,.21,.28,0xc2baaa);
    box(x,h+2.56,.126,pitch-.15,.13,.31,0xa6a18e);
    if(!mobile){
     for(let p=0;p<10;p++)box(l+.39+(pitch-.78)*p/9,h+1.53,.192,.027,2.1,.026,0x858782);
     box(x,h+1.25,.19,pitch-.73,.052,.043,0x636d68);
    }
   }
  }
  if(label>=0||index%2){
   const depth=min(walk+.46,1.23);
   box(len-.35,base+ground+.97,depth*.52,.17,2.54,depth,0x61635d);
   box(len-.35,base+ground+.97,depth*.52,.202,2.43,depth*.93,label>=0?0xffffff:awning,0,label>=0?40+label:0);
   if(label<0)for(let k=0;k<4;k++)box(len-.35,base+ground+.15+k*.49,depth*.52,.217,.14,depth*.54,0xe6dfc7);
  }
  box(mid,roofY+.16,-.07,len,.38,.2,0xaba897);
 }
 if(f===9||f===10){
  const z=q.reduce((s,p)=>s+p[1],0)/q.length,x=q.reduce((s,p)=>s+p[0],0)/q.length;
  const y=roofY+.02;
  if(f===9){
   for(let j=0;j<q.length;j++){
    const v=b.point(q[j],y),w=b.point(q[(j+1)%q.length],y),tip=[x,y+1.43,z];
    b.quad(v,w,tip,tip,0,0x63736e);
   }
  }else{
   const a=q[front],d=q[(front+1)%q.length];
   const depth=max(...q.map(([X,Z])=>Math.abs((X-a[0])*(d[1]-a[1])-(Z-a[1])*(d[0]-a[0]))/len));
   for(const z0 of [0,-depth]){const v=at(0,y,z0),w=at(len,y,z0),l=at(0,y+1.12,-depth*.5),r=at(len,y+1.12,-depth*.5);
    b.quad(v,w,r,l,0,0x607b75);b.quad(l,r,w,v,0,0x607b75);}
  }
 }
}
