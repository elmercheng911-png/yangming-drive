// 960 saloon, late nose. Photo-derived cabin pillars, grille, raised deck lip,
// window surrounds and cross-laced wheels. Metres, axle midpoint as origin.
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
// Build a radiused cuboid from an inset solid and the rounded shell normal.
class RoundedBoxGeometry extends T.BoxGeometry{
 constructor(w,h,d,n,r){
  super(1,1,1,n*2+1,n*2+1,n*2+1);
  r=Math.min(r,w*.499,h*.499,d*.499);
  const {position:p,normal:N}=this.attributes;
  const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  const half=new T.Vector3(w/2,h/2,d/2).addScalar(-r);
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);
   for(const k of ['x','y','z']){
    a[k]=Math.sign(v[k])*half[k];
    b[k]=Math.sign(v[k])*Math.max(0,Math.abs(v[k])*2-1/(n*2+1));
   }
   b.normalize();a.addScaledVector(b,r);
   N.setXYZ(i,b.x,b.y,b.z);p.setXYZ(i,a.x,a.y,a.z);
  }
 }
}
const {min,max,cos,sin,abs,sqrt,PI}=Math;
const mix=(a,b,k)=>a+(b-a)*k,cl=t=>min(1,max(0,t));
const tau=2*PI,wb=2.77,track=1.495,R=.318;
const sq=t=>t*t;
function section(rows,z){
 let j=1;while(j<rows.length-1&&rows[j][0]<z)j++;
 const a=rows[j-1],b=rows[j],l=rows[max(0,j-2)],r=rows[min(rows.length-1,j+1)];
 const d=b[0]-a[0],t=cl((z-a[0])/d);
 return a.map((v,k)=>mix(v,b[k],t*t*(3-2*t))+t*(1-t)*d*((1-t)*(b[k]-l[k])/(b[0]-l[0])-t*(r[k]-v)/(r[0]-a[0])));
}
function wheel(base,M,H,k,z,alloy,dark){
 const {mesh,group,box,line,pack,surface}=H;
 const hub=group(base,k*track/2,R,z),rim=group(hub);
 // A rolled polished rim, a dished mesh and an inset five-bolt centre.
 const lathe=(m,profile,n=64)=>surface(rim,m,n,profile.length-1,(u,v,i,j)=>{
  const [ax,r]=profile[j];return [ax*k,r*cos(u*tau),r*sin(u*tau)];
 });
 lathe(M.rubber,[[-.093,.221],[-.105,.247],[-.108,.277],[-.097,.304],[-.083,.315],[-.062,R],[-.059,.312],[-.054,.312],[-.052,R],[-.022,R],[-.02,.31],[-.015,.31],[-.013,R],[.013,R],[.015,.31],[.02,.31],[.022,R],[.052,R],[.054,.312],[.059,.312],[.062,R],[.083,.315],[.097,.304],[.108,.277],[.105,.247],[.099,.226],[.091,.219]]);
 lathe(alloy,[[.060,.186],[.068,.192],[.101,.201],[.109,.209],[.109,.216],[.102,.226],[-.090,.226],[-.091,.201],[.031,.188]]);
 lathe(M.chrome,[[.075,.184],[.082,.188],[.100,.200],[.105,.204]]);
 lathe(dark,[[.106,.248],[.108,.249],[.109,.253],[.106,.254]]);
 const disc=(m,r,x,d,n=40)=>{const a=mesh(rim,m,new T.CylinderGeometry(r,r,d,n),x*k);a.rotation.z=PI/2};
 disc(M.rotor,.159,.007,.02);
 disc(dark,.055,.062,.042);disc(alloy,.067,.078,.027);disc(M.chrome,.043,.093,.012);disc(M.black,.036,.102,.009);
 for(let j=0;j<16;j++){
  const angle=tau*j/16;
  for(const spin of [-1,1]){
   const a=angle+.04*spin,b=a+.601*spin;
   const A=[.089*k,.056*cos(a),.056*sin(a)],B=[.068*k,.19*cos(b),.19*sin(b)];
   line(rim,alloy,.0068,A,B);
   line(rim,M.chrome,.003,[.094*k,A[1],A[2]],[.073*k,B[1],B[2]]);
   const t=a+spin*.067;
   line(rim,M.chrome,.0032,[k*.096,.196*cos(t),.196*sin(t)],[k*.099,.196*cos(t),.196*sin(t)]);
  }
 }
 for(let i=0;i<5;i++){
  const a=tau*i/5,y=.054*cos(a),zz=.054*sin(a);
  line(rim,dark,.009,[k*.091,y,zz],[k*.098,y,zz]);
  line(rim,M.chrome,.006,[k*.098,y,zz],[k*.105,y,zz]);
 }
 pack(rim);return {hub,rim,z,side:k,radius:R};
}

export function make960(body,M,H,rearMaterial){
 const {group,box,mesh,surface,line,mat,ell,cable,pack,canvasMap,wiper}=H;
 const {paint,chrome,black,trim,rubber,head,ruby,led,brake,reverse,mirror,window:glass}=M;
 paint.color.setHex(0x434149);paint.metalness=.57;paint.roughness=.215;
 paint.clearcoat=.94;paint.clearcoatRoughness=.10;paint.envMapIntensity=1.39;
 glass.color.setHex(0x536568);glass.transparent=true;glass.opacity=.435;glass.depthWrite=false;
 glass.metalness=.29;glass.roughness=.13;glass.envMapIntensity=1.15;glass.side=T.DoubleSide;
 chrome.roughness=.168;chrome.metalness=.87;
 const ink=mat(0x07090b,.09,.55),dark=mat(0x222630,.52,.29),alloy=mat(0xbcc0c3,.67,.268),
   silver=mat(0x999fa8,.68,.25),amber=mat(0xff8a0c,.26,.204),pale=mat(0xd0cabe,.35,.179),
   steel=mat(0x605f5f,.38,.23),seam=mat(0x0c0c11,.01,.59),cloth=mat(0x3a393a,.09,.71);
 const hull=group(body),windows=group(body),inside=group(body),cab=group(body);
 hull.name='Graphite • 960';windows.name='Green laminated glass';inside.name='Leather seats';cab.name='Analogue cockpit';
 const bevel=(g,m,w,h,d,r,x,y,z)=>mesh(g,m,new RoundedBoxGeometry(w,h,d,2,r),x,y,z);
 const ax=[-wb/2,wb/2];
 const wheels=[];
 for(const k of [-1,1])for(const z of ax)wheels.push(wheel(body.parent,M,H,k,z,alloy,dark));
 // Transverse sections: maximum half breadth, shoulder crease, bonnet or belt.
 const form=[[-2.206,.729,.679,.719],[-2.131,.837,.70,.751],[-1.962,.857,.737,.780],
 [-1.451,.872,.809,.844],[-1.045,.864,.85,.897],[-.807,.861,.867,.90],[.38,.855,.873,.90],
 [1.388,.87,.881,.913],[1.88,.862,.891,.928],[2.319,.85,.889,.924],[2.451,.818,.886,.916],[2.491,.732,.878,.909]];
 const at=z=>section(form,z),A=-2.206,B=2.491;
 const dz=z=>abs(abs(z)-wb/2);
 const arch=z=>{
  const d=dz(z),r=z<0?.377:.368;
  if(d>=r)return .155;
  return .155+.176*cl((r-d)*50)+(z<0?.36:.316)*sqrt(max(0,1-sq(d/r)));
 };
 function side(z,y){
  const [,w,h]=at(z),a=dz(z),lift=abs(y-.31);
  const edge=sq(a/.38)+sq(lift/(z<0?.385:.349));
  const f=1-cl((edge-.95)*2.1);
  return w-.028*sq(cl((y-.615)/.31))-.038*sq(cl((.493-y)/.333))+.009*f;
 }
 const edges=(g,m,t,p,n=16)=>cable(g,m,t,Array.from({length:n+1},(_,j)=>p(j/n)));
 const outline=(g,m,t,P)=>P.forEach((v,i)=>line(g,m,t,v,P[(i+1)%P.length]));
 // A compound side skin with genuine wheel openings.
 for(const k of [-1,1]){
  surface(hull,paint,286,14,(u,t)=>{
   const z=mix(A,B,u),y=mix(max(arch(z),dz(z)>.39&&abs(z)>1.74?.519:.155),at(z)[2],t);return [k*side(z,y),y,z];
  });
  surface(hull,paint,134,6,(u,t)=>{
   const z=mix(A,B,u),[,w,h,l]=at(z);
   return [k*mix(side(z,h),side(z,l)-.054,t*t),mix(h,l,1-sq(1-t)),z];
  });
  const point=(z,y,r=.002)=>[k*(side(z,y)+r),y,z];
  for(const axle of ax){
   const r=axle<0?.377:.368,curve=t=>{
    const z=axle+r*sin((t-.5)*PI);return [z,arch(z)];
   };
   surface(hull,paint,60,4,(t,u)=>{
    const [z,y]=curve(t);return point(z,y+.026*u,.005*sin(u*PI)+.003);
   });
   surface(hull,black,60,2,(t,u)=>{
    const [z,y]=curve(t);return point(z,y,-.22*u);
   });
   surface(hull,ink,44,1,(t,u)=>{
    const [z,y]=curve(t);return [k*.63,mix(y,.172,u),z];
   });
  }
  // Door shut lines follow the rocker and the rear arch.
  for(const [bottom,top] of [[-.786,-.762],[.301,.362],[1.006,1.296]]){
   const lower=top>1?.582:.191;
   const path=t=>{const y=mix(lower,.893,t);let z=mix(bottom,top,t);
    if(top>1)z=1.13+.161*cl(t*3);
    return point(z,y,.002)};
   edges(hull,seam,.0041,path);
  }
  bevel(hull,paint,.077,.127,2.011,.022,k*.821,.207,.004);
  edges(hull,seam,.005,t=>point(mix(-.988,1.002,t),.276,.002));
  for(const [a,b] of [[-.993,-.802],[-.781,.316],[.34,1.005]]){
   const z=(a+b)/2;
   bevel(hull,paint,.039,.072,b-a,.012,k*(side(z,.566)+.003),.548,z);
   bevel(hull,alloy,.011,.011,b-a-.009,.004,k*(side(z,.566)+.024),.562,z);
  }
  for(const z of [.165,1.137]){
   bevel(hull,black,.019,.064,.119,.009,k*.853,.796,z);
   bevel(hull,paint,.038,.032,.223,.012,k*.866,.796,z);
   bevel(hull,steel,.008,.006,.21,.003,k*.884,.805,z);
  }
  ell(hull,silver,.012,.014,.014,k*.863,.738,.211);
  bevel(hull,silver,.016,.028,.069,.006,k*.872,.61,-.888);
  const C=[1.987,.743];
  if(k>0)edges(hull,seam,.0032,t=>{
   const a=t*tau,z=C[0]+.087*cos(a),y=C[1]+.086*sin(a);return point(z,y,.002);
  },32);
 }
 const deck=(a,b,front)=>{
  const p=(u,v)=>{
   const z=mix(a,b,v),[,w,h,l]=at(z),f=2*u-1;
   const x=f*(side(z,l)-.054);
   const y=l+.024*(1-sq(f))+(front?.006*cl((.47-abs(x))/.024):0);
   return [x,y,z];
  };
  surface(hull,paint,50,37,p);
  for(const k of [0,1])edges(hull,seam,.0038,t=>p(k,t),24);
 };
 deck(A,-.93,true);deck(1.775,B,false);
 box(hull,ink,1.322,.094,4.075,0,.224,.137);
 // Small-radius return on each bumper, rubber shock strip and a separate spoiler.
 for(const front of [true,false]){
  const s=front?-1:1,end=front?-2.30:2.57;
  const z=end-.218*s;
  // Sweep a shaped bumper profile across the fascia and continuously
  // around each corner to the wheel arch. Stations share the same normals.
  const wrap=(m,rows)=>{
   for(const k of [-1,1])surface(hull,m,40,rows.length-1,(u,v,i,j)=>{
    const [y,w,d]=rows[j],r=.159,shoulder=w-r;
    const arc=cl((u-.45)/.35)*PI*.5;
    const x=shoulder*cl(u/.45)+r*sin(arc);
    const retreat=d+.018*sq(x/w)+r*(1-cos(arc));
    return [x*k,y,mix(end-retreat*s,s*1.771,cl((u-.80)/.20))];
   });
  };
  wrap(paint,[[.135,.803,.036],[.142,.826,.018],[.152,.836,.011],[.166,.838,.014],[.183,.837,.035],
    [.205,.836,.054],[.254,.837,.055],[.291,.84,.046],[.303,.844,.043],[.31,.842,.049],
    [.317,.853,.033],[.343,.865,.016],[.382,.872,.003],[.423,.875,0],[.453,.874,.007],
    [.486,.87,.021],[.502,.866,.031],[.517,.855,.048],[.523,.837,.082],[.527,.81,.116]]);
  wrap(trim,[[.459,.874,.006],[.473,.874,.009],[.486,.873,.014],[.49,.872,.015]]);
  wrap(chrome,[[.478,.875,.010],[.483,.875,.011],[.49,.874,.013],[.493,.872,.014]]);
  if(front){
   
   bevel(hull,ink,.777,.089,.07,.024,0,.232,-2.237);
   for(const k of [-1,1]){
    bevel(hull,ink,.166,.092,.036,.012,k*.493,.232,-2.233);
    bevel(hull,black,.161,.092,.043,.018,k*.685,.23,-2.218);
    bevel(hull,pale,.119,.065,.019,.009,k*.681,.235,-2.235);
    for(let j=0;j<3;j++)box(hull,trim,.144,.008,.015,k*.492,.207+j*.026,-2.251);
   }
   for(let i=-6;i<=6;i++)box(hull,dark,.005,.085,.011,.057*i,.234,-2.272);
  }else{
   bevel(hull,trim,1.489,.059,.028,.012,0,.213,2.511);
   bevel(hull,paint,.118,.055,.016,.008,.644,.208,2.519);
   for(const x of [-.629,-.534]){
    line(hull,steel,.042,[x,.154,2.235],[x,.154,2.568]);
    line(hull,ink,.036,[x,.154,2.564],[x,.154,2.57]);
    mesh(hull,alloy,new T.TorusGeometry(.039,.0035,6,24),x,.154,2.57);
   }
  }
  // Wrap the ends under the rubbing strips to the wheel openings.
  for(const k of [-1,1])bevel(hull,black,.171,.356,.018,.007,k*.749,.33,1.774*s);
 }
 // Fine prismatic ridges in the lenses. Lens outlines curve into the wings.
 const flutes=canvasMap(384,138,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h);
  for(const [t,l] of [[0,'#747576'],[.16,'#eeeeee'],[.33,'#abaeb2'],[.62,'#fcfcfc'],[.91,'#a6a7aa'],[1,'#5c656b']])grad.addColorStop(t,l);
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=6){c.fillStyle='rgba(49,51,53,.18)';c.fillRect(i,0,2,h)}
  for(let i=0;i<h;i+=6){c.fillStyle='rgba(254,255,249,.23)';c.fillRect(0,i,w,1)}
 });
 head.map=flutes;head.emissiveMap=flutes;head.roughness=.153;
 head.color.setHex(0xaaaeb2);head.metalness=.5;
 for(const m of [brake,ruby,led,reverse,pale,amber])m.map=flutes;
 reverse.color.setHex(0xe0dcdd);brake.color.setHex(0xc7111d);led.color.setHex(0xce0d16);
 bevel(hull,paint,1.611,.209,.11,.034,0,.606,-2.161);
 bevel(hull,chrome,.581,.201,.095,.03,0,.603,-2.197);
 bevel(hull,ink,.55,.169,.038,.016,0,.603,-2.235);
 for(let i=-16;i<=16;i++)box(hull,alloy,.0032,.164,.008,i*.016,.603,-2.257);
 line(hull,chrome,.009,[.207,.520,-2.268],[-.207,.687,-2.268]);
 for(const k of [-1,1]){
  bevel(hull,trim,.401,.166,.103,.014,k*.499,.627,-2.168);
  bevel(hull,head,.376,.149,.062,.011,k*.495,.626,-2.191);
  box(hull,silver,.005,.141,.008,k*.507,.625,-2.223);
  const turn=(a,b,m)=>surface(hull,m,12,5,(u,t)=>{
   const f=mix(a,b,u)*PI*.5;
   return [k*(.676+.191*sin(f)-.006*t),.548+.146*t,-2.233+.156*(1-cos(f))+.013*t];
  });
  turn(0,.537,pale);turn(.537,.959,amber);turn(.959,1,trim);
  ell(hull,trim,.029,.017,.027,.656*k,.526,-2.225);
  line(hull,trim,.008,[.656*k,.527,-2.239],[.441*k,.556,-2.246]);
  line(hull,black,.009,[.568*k,.564,-2.252],[.354*k,.561,-2.248]);
 }
 // Bootlid inset, wraparound red/clear/red lamp stacks and lock barrel.
 bevel(hull,paint,1.623,.412,.181,.046,0,.705,2.402);
 bevel(hull,dark,.686,.217,.07,.028,0,.718,2.469);
 bevel(hull,paint,.671,.123,.015,.009,0,.714,2.503);
 bevel(hull,paint,.368,.105,.012,.007,0,.714,2.511);
 for(const x of [-.127,.127])ell(hull,trim,.006,.006,.005,x,.719,2.519);
 ell(hull,chrome,.014,.014,.007,.311,.71,2.513);ell(hull,ink,.009,.009,.006,.311,.71,2.517);
 for(const k of [-1,1]){
  const lamp=(u,t,d=0)=>{
   const f=cl((u-.70)/.30)*PI*.5;
   return [k*(.371+.506*min(.70,u)+(.129-.014*t)*sin(f)),.587+.223*t,2.519-.023*sq(t)-.162*(1-cos(f))+d];
  };
  surface(hull,ink,31,3,(u,v)=>lamp(u,v*1.047-.025,-.003));
  for(const [i,m] of [brake,reverse,led].entries())surface(hull,m,33,5,(u,t)=>lamp(u,(i+.015+t*.969)/3,.002));
  edges(hull,ink,.005,t=>lamp(.564+.097*t,t,.005));
  // The diffuser carries thin horizontal ribs and dark partitions.
  for(let i=0;i<3;i++){
   const t0=(i+.043)/3;
   edges(hull,dark,.0019,u=>lamp(u,t0,.004),32);
   edges(hull,i===1?steel:ruby,.0017,u=>lamp(u,t0+.279,.004),36);
   for(const x of [.255,.777])edges(hull,i===1?steel:ruby,.00175,t=>lamp(x-.026*t,t0+.294*t,.0048),9);
  }
  for(const t of [0,1])edges(hull,seam,.0045,u=>lamp(u,t,.003),35);
  line(hull,seam,.004,[k*.656,.588,2.523],[k*.601,.51,2.521]);
 }
 line(hull,seam,.004,[-.61,.587,2.518],[.61,.587,2.518]);
 line(hull,seam,.004,[-.72,.817,2.496],[.72,.817,2.496]);
 for(const k of [-1,1])bevel(hull,paint,.082,.073,.211,.031,k*.718,.941,2.327);
 surface(hull,paint,42,18,(u,t)=>{
  const x=(u-.5)*1.515,lift=1-Math.pow(abs(x)/.758,6);
  return [x,.934+.063*lift+.019*cos(t*tau),2.32+.062*lift+.095*sin(t*tau)];
 });
 bevel(hull,ink,.57,.039,.051,.013,0,.966,2.422);
 bevel(hull,brake,.529,.022,.043,.008,0,.968,2.43);
 // Side daylight openings and curved roof sections.
 const sideX=y=>.822-.143*cl((y-.91)/.46);
 const panel=(g,m,k,z0,z1,z2,z3,y0,y1,bias=0)=>{
  const p=(u,t)=>{
   const y=mix(y0,y1,t);
   return [k*(sideX(y)+bias),y,mix(mix(z0,z3,t),mix(z1,z2,t),u)];
  };
  surface(g,m,5,5,(u,t)=>p(k>0?1-u:u,t));return p;
 };
 const trimWindow=(p,k)=>{
  for(const t of [0,1]){
   const edge=(s,v)=>[s[0]+k*v,s[1],s[2]];
   for(const f of [u=>p(t,u),u=>p(u,t)]){
    edges(hull,black,.014,u=>f(u),3);edges(hull,chrome,.0042,u=>edge(f(u),.012),3);
   }
  }
 };
 const roof=(u,t)=>{
  const x=(u-.5)*1.362;
  return [x,1.409-.041*sq(x/.681)-.019*sq(2*t-1),mix(-.318,1.171,t)+.045*sq(x/.681)*(1-2*t)];
 };
 surface(hull,paint,26,26,roof);
 for(const t of [.174,.545])edges(hull,seam,.003,u=>roof(.217+.566*u,t));
 for(const x of [.217,.783])edges(hull,seam,.003,u=>roof(x,.174+.371*u));
 for(const k of [-1,1]){
  // Sill, sloping side posts, late narrow quarter light.
  panel(hull,paint,k,-.977,1.861,1.776,-.917,.887,.926);
  panel(hull,paint,k,-.96,-.746,-.178,-.28,.913,1.35);
  panel(hull,paint,k,1.459,1.834,1.148,1.055,.914,1.35);
  panel(hull,paint,k,.311,.393,.431,.332,.913,1.355);
  panel(hull,paint,k,-.231,1.092,1.137,-.277,1.313,1.356);
  const front=panel(windows,glass,k,-.74,.327,.352,-.195,.921,1.319);
  const back=panel(windows,glass,k,.388,1.452,1.058,.416,.921,1.319);
  trimWindow(front,k);trimWindow(back,k);
  line(hull,seam,.005,[k*.821,.927,.356],[k*.679,1.357,.389]);
  line(hull,black,.015,[k*.818,.923,1.17],[k*.695,1.313,.988]);
  line(hull,chrome,.006,[k*.83,.923,1.169],[k*.708,1.313,.988]);
  line(hull,trim,.009,[k*.829,.924,1.344],[k*.695,1.313,1.003]);
  line(hull,chrome,.007,[k*.837,.921,-.765],[k*.837,.921,1.47]);
  line(hull,black,.004,[k*.836,.933,-.764],[k*.836,.933,1.469]);
  edges(hull,paint,.022,u=>roof(k>0?1:0,u),24);
  line(hull,black,.007,[k*.686,1.352,-.263],[k*.686,1.352,1.143]);
  line(hull,trim,.038,[k*.755,.94,-.742],[k*.916,.986,-.668]);
  bevel(hull,paint,.205,.122,.122,.043,k*.937,1.001,-.669);
  bevel(hull,black,.196,.114,.034,.015,k*.939,1.001,-.606);
  const sideMirror=mesh(body,mirror,new T.PlaneGeometry(.172,.095),k*.94,1.003,-.579);
  sideMirror.name=k<0?'960-mirror-L':'960-mirror-R';sideMirror.castShadow=false;sideMirror.receiveShadow=false;
 }
 const pane=(front,t,a)=>{
  const x=a*mix(.818,.681,t),corner=sq(a);
  const roofP=roof(.5+.5*a,front?0:1);
  return [x,mix(.92+(front?0:.016),roofP[1],t)+.011*sin(PI*t),mix(front?-.966+.048*corner:1.847-.038*corner,roofP[2],t)];
 };
 for(const front of [true,false]){
  const q=(t,a)=>pane(front,t,a);
  surface(windows,glass,32,15,(u,t)=>q(t,(u*2-1)*(front?-1:1)));
  for(const k of [-1,1]){
   edges(hull,paint,front?.034:.039,t=>q(t,k),17);
   edges(hull,black,.009,t=>q(t,k*.943),16);
  }
  edges(hull,black,.010,u=>q(.015,u*2-1),27);
  edges(hull,black,.009,u=>q(.98,u*2-1),27);
  if(front){
   surface(hull,black,42,3,(u,t)=>{
    const p=q(.94+t*.06,u*2-1);return [p[0],p[1]-.002,p[2]+.003];
   });
   edges(hull,trim,.018,u=>q(1,u*2-1),32);
  }
  if(!front)for(let j=0;j<11;j++)edges(windows,steel,.00075,u=>q(.128+j*.073,(2*u-1)*.924),8);
 }
 surface(hull,paint,32,2,(u,t)=>{const f=u*2-1;return [f*.814,mix(.899,.918,t),mix(-1.047,-.946+.04*f*f,t)]});
 // Upholstery, with the distinctive open padded head restraints.
 for(const k of [-1,1]){
  const x=.361*k;
  bevel(inside,cloth,.484,.138,.488,.052,x,.455,.128);
  const seat=bevel(inside,cloth,.483,.602,.134,.057,x,.78,.415);
  seat.rotation.x=.167;
  for(const i of [-1,1]){
   bevel(inside,cloth,.076,.486,.158,.032,x+.186*i,.765,.376).rotation.x=.166;
   line(inside,steel,.011,[x+i*.085,1.03,.46],[x+i*.085,1.212,.493]);
   bevel(inside,cloth,.054,.133,.087,.024,x+i*.127,1.163,.488);
  }
  for(const h of [1.143,1.181,1.219])bevel(inside,cloth,.267,.024,.057,.011,x,h,.494);
  bevel(inside,cloth,.296,.066,.103,.03,x,1.252,.504);
  bevel(inside,cloth,.257,.121,.119,.046,x,1.054,1.415);
 }
 bevel(inside,cloth,1.405,.484,.174,.062,0,.748,1.323).rotation.x=.287;
 bevel(inside,cloth,1.51,.072,.511,.029,0,.902,1.584);
 bevel(inside,trim,.145,.065,.104,.02,0,.97,1.61);
 box(inside,brake,.118,.025,.016,0,.972,1.661);
 pack(inside);pack(hull);pack(windows);
 const glaze=H.cabinOccluders(windows,glass);
 // Rosewood belt, rectangular vents, radio, stalks and grey steering pad.
 const walnut=mat(0x79412c,.073,.26),leather=mat(0x28282b,.057,.56);
 walnut.map=canvasMap(512,48,(c,w,h)=>{
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const n=sin(j*.51+sin(i*.056+j*.12)*.8+sin(i*.021)*1.8);
   const v=165+35*n+52*sin(j*4+n*6+i*.017);
   c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(i,j,1,1);
  }
 });
 walnut.envMapIntensity=1.4;
 const fixed=group(cab);
 bevel(fixed,leather,1.652,.236,.635,.062,0,.741,-.68);
 bevel(fixed,trim,1.564,.125,.343,.043,0,.57,-.598);
 bevel(fixed,walnut,1.514,.106,.042,.014,0,.746,-.361);
 for(const s of [-1,1])line(fixed,alloy,.002,[-.75,.748+s*.05,-.34],[.75,.748+s*.05,-.34]);
 const vent=(x,y,w)=>{
  bevel(fixed,black,w,.087,.062,.009,x,y,-.329);
  for(let i=-3;i<=3;i++)box(fixed,trim,w-.014,.004,.011,x,y+i*.01,-.292);
  box(fixed,leather,.019,.009,.013,x+.009,y,-.28);
 };
 for(const [x,w] of [[-.672,.123],[.044,.099],[.153,.099],[.674,.123]])vent(x,.745,w);
 bevel(fixed,black,.25,.22,.103,.012,.096,.582,-.373);
 for(let i=-1;i<2;i++){
  line(fixed,trim,.032,[.096+i*.078,.638,-.349],[.096+i*.078,.638,-.291]);
  box(fixed,alloy,.004,.012,.002,.096+i*.078,.655,-.29);
 }
 box(fixed,trim,.154,.019,.006,.092,.557,-.315);
 for(let i=0;i<7;i++)box(fixed,leather,.019,.012,.009,.013+i*.027,.528,-.314);
 for(const s of [-1,1]){
  bevel(fixed,cloth,.096,.342,1.266,.034,s*.791,.673,-.085);
  bevel(fixed,walnut,.031,.052,.906,.014,s*.739,.784,-.14);
  for(let i=0;i<4;i++)box(fixed,black,.354,.005,.008,s*.528,.86,-.905+.012*i);
 }
 const cX=-.349,cy=.936;
 // The instrument hood curves smoothly over the two principal gauges.
 bevel(fixed,black,.461,.151,.029,.008,cX,cy,-.458);
 const arch960=(u,t,d=0)=>{
  const a=(u-.5)*PI;
  const x=.266*Math.sign(a)*Math.pow(abs(sin(a)),.63);
  const y=.829+.218*Math.pow(max(0,cos(a)),.381);
  return [cX+x*(1-.083*t)-d*sin(a),mix(y-d*cos(a),.851,t*t*t),-.397+.049*sq(x/.266)-.429*t];
 };
 surface(fixed,leather,60,18,(u,t)=>arch960(u,t));
 surface(fixed,black,60,5,(u,t)=>arch960(u,.255*t,.014));
 surface(fixed,trim,60,4,(u,t)=>arch960(u,-.012*sin(PI*t),.014*t));
 edges(fixed,leather,.0035,t=>arch960(t,0,.012),44);
 for(const k of [-1,1]){
  bevel(fixed,leather,.023,.136,.056,.009,cX+k*.236,cy-.017,-.454);
  line(fixed,trim,.011,[cX+k*.051,.823,-.268],[cX+k*.202,.857,-.256]);
  bevel(fixed,black,.067,.028,.038,.012,cX+k*.211,.857,-.255);
 }
 box(fixed,trim,.035,.094,.026,0,1.324,-.364);
 bevel(fixed,black,.246,.085,.033,.016,0,1.278,-.361);
 const mirrorPanel=mesh(fixed,rearMaterial,new T.PlaneGeometry(.225,.065),0,1.279,-.342);
 const uv=mirrorPanel.geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
 const steering=group(cab,cX,.79,-.208);
 steering.rotation.x=-.306;
 mesh(steering,black,new T.TorusGeometry(.181,.017,12,72));
 bevel(steering,leather,.211,.119,.062,.028,0,-.004,.01);
 bevel(steering,black,.204,.11,.022,.01,0,-.003,.038);
 for(const k of [-1,1]){
  bevel(steering,black,.129,.048,.042,.016,k*.126,.013,-.004).rotation.z=.097*k;
  bevel(steering,black,.054,.133,.038,.016,k*.082,-.098,-.001).rotation.z=.172*k;
  line(steering,silver,.002,[k*.112,-.009,.017],[k*.154,-.008,.017]);
  box(steering,leather,.03,.027,.011,k*.136,.014,.016);
 }
 pack(steering);pack(fixed);
 const dial=canvasMap(1152,378,()=>{}),dialMat=new T.MeshBasicMaterial({map:dial,toneMapped:false});
 const screen=mesh(cab,dialMat,new T.PlaneGeometry(.451,.148),cX,cy,-.441);
 gaugeGlass(screen,{car:true});
 const blades=[-.657,.027].map(x=>wiper(cab,M,x));
 for(const b of blades)b.parent.position.set(b.parent.position.x,.916,-.964);
 let prev='',wipe=0;
 function update({view=0,speed=0,steer=0,rpm=780,gear=1,env,dt=0}){
  glaze(view);inside.visible=view===0;cab.visible=view===0||view===1;steering.rotation.z=-steer*4.61;
  const wet=env.rain>.04&&(env.sunCover||0)<.63;
  if(wet||wipe>0){wipe+=dt*(.72+env.rain*.56);if(wipe>=1)wipe=wet?wipe%1:0}
  for(const b of blades)b.rotation.z=-1.413+.673*(1-cos(tau*wipe));
  const km=Math.round(abs(speed)*3.6),rev=Math.round((rpm||0)/50)*50,night=Math.round((env.night||0)*20)/20;
  const key=[km,rev,gear,night,speed<0].join('|');
  if(key===prev)return;prev=key;
  const c=dial.image.getContext('2d');
  c.fillStyle='#111419';c.fillRect(0,0,1152,378);
  c.textAlign='center';c.textBaseline='middle';c.lineCap='round';
  const fg=night>.45?'#dbf7be':'#f2f2eb';
  function gauge(x,y,r,units,n,value,hint,red=2){
   const a0=2.12,span=5.17;
   c.beginPath();c.arc(x,y,r,0,tau);
   c.strokeStyle='#333639';c.lineWidth=4;c.stroke();c.fillStyle='#101213';c.fill();
   for(let i=0;i<=n*4;i++){
    const t=i/(n*4),a=a0+span*t,dx=cos(a),dy=sin(a);
    const len=i%4===0?.76:i%2===0?.837:.883;
    c.strokeStyle=t>red?'#e44532':fg;c.lineWidth=i%4===0?4:2;
    c.beginPath();c.moveTo(x+r*dx*len,y+r*dy*len);c.lineTo(x+.93*r*dx,y+.93*r*dy);c.stroke();
    if(i%4===0){
     c.font='bold '+(r>108?21:17)+'px Arial';c.fillStyle=fg;
     c.fillText(units?String(i*.25*units):(i===0?'0':i===n*4?'1':''),x+r*.641*dx,y+r*.641*dy);
    }
   }
   c.font=(r>108?18:16)+'px Arial';c.fillStyle=fg;c.fillText(hint,x,y+r*.323);
   const a=a0+span*cl(value);
   c.strokeStyle='#fa6635';c.lineWidth=5;c.beginPath();c.moveTo(x-.115*r*cos(a),y-.115*r*sin(a));c.lineTo(x+.858*r*cos(a),y+.858*r*sin(a));c.stroke();
   c.beginPath();c.arc(x,y,r*.075,0,tau);c.fillStyle='#555759';c.fill();
  }
  gauge(379,181,164,20,12,km/240,'km/h');
  gauge(774,181,164,1,7,rev/7000,'x 1000',.863);
  gauge(107,164,88,0,4,.71,'FUEL');
  gauge(1044,164,88,0,4,.48,'°C');
  c.fillStyle='#c6cbb3';c.font='bold 27px monospace';
  c.fillText(speed<0?'R':km?'D'+gear:'D',576,247);
  c.font='bold 19px monospace';c.fillText(String(km).padStart(3,'0'),379,266);
  dialMat.color.setScalar(.77-.17*night);dial.needsUpdate=true;
 }
 return {update,wheels,eye:[cX,1.209,.173],front:[0,1.118,-1.113],eyePitch:-.203,frontPitch:-.123,wheelbase:wb,track};
}
