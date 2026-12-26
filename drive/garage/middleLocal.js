// Taiwan streetside rigs. Vehicle centre in X/Z, -Z forward; all dimensions in metres.
// Every group is baked into material batches; it has no physics or scene side effects.
import * as T from '../vendor/three.module.min.js';
const pi=Math.PI,tau=pi*2,{sin,cos,pow,abs,max,min}=Math,K=[-1,1];
const shape=(a,n)=>Math.sign(a)*pow(abs(a),n);
const specs={
 woo:[1.76,.65,1.06,1.25,.738,.208,.208],
 jet:[1.815,.71,1.10,1.29,.780,.2294,.2364],
 gogo:[1.88,.67,1.09,1.306,.755,.2578,.2421],
 veryca:[4.155,1.57,1.95,2.61,0,.297,.297],
 porter:[4.19,1.58,1.91,2.61,0,.297,.297]
};
export function makeLocal(id,far=false){
 const g=new T.Group(),F=far,van=id==='veryca',truck=id==='porter',car=van||truck;
 if(!specs[id])throw Error('Unknown local model '+id);
 const [L,W,H,wb,seat,r0,r1]=specs[id];
 g.name='Taiwan • '+id;g.userData.dimensions=specs[id].slice(0,4);
 const buffers=[];
 function material(c,rough=.57,metal=.07,options={}){
  const mat=new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,side:T.DoubleSide,...options});
  const b={mat,xyz:[],tri:[]};buffers.push(b);return b;
 }
 const paint=material(0xffffff,.253,.35);paint.mat.userData.paint=true;
 const dark=material(0x11151b,.49),trim=material(0x33373c,.57),foam=material(0x222124,.81),
 tyre=material(0x161618,.86,.01),steel=material(0x9fa8b2,.32,.61),foil=material(0xd1d6d7,.21,.78),
 red=material(0xb10b13,.21,.22,{emissive:0x410004,emissiveIntensity:.34}),lamp=material(0xe6eff2,.17,.25),
 turn=material(0xf89822,.24,.21),plate=material(0xe7e5dd,.48),glass=F?material(0x273544,.19,.24):material(0x496176,.137,.23,{transparent:true,opacity:.51,depthWrite:false}),
 blue=material(0x56b8e3,.26,.35),cloth=material(0x515055,.93,.01);
 const v=p=>new T.Vector3(...p);
 function patch(b,N,M,fn){
  const s=b.xyz.length/3;
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
   b.xyz.push(...fn(i/N,j/M,i,j));
   if(i&&j){const k=s+j*(N+1)+i;b.tri.push(k-N-2,k-N-1,k,k,k-1,k-N-2)}
  }
 }
 function poly(b,...P){
  const s=b.xyz.length/3;
  for(const p of P)b.xyz.push(...p);
  for(let j=2;j<P.length;j++)b.tri.push(s,s+j-1,s+j);
 }
 function box(b,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const e=new T.Euler(rx,ry,rz,'YXZ'),p=[];
  for(let i=0;i<8;i++)p.push(new T.Vector3((i&1?.5:-.5)*w,(i&2?.5:-.5)*h,(i&4?.5:-.5)*d).applyEuler(e).add(new T.Vector3(x,y,z)).toArray());
  for(const a of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]])poly(b,...a.map(j=>p[j]));
 }
 function line(b,r,...points){
  for(let i=1;i<points.length;i++){
   const p=v(points[i-1]),d=v(points[i]).sub(p);
   const n=d.clone().normalize(),a=n.clone().cross(abs(n.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(r);
   const t=n.clone().cross(a);
   patch(b,F?4:7,1,(u,w)=>p.clone().addScaledVector(d,w).addScaledVector(a,cos(tau*u)).addScaledVector(t,sin(tau*u)).toArray());
  }
 }
 function orb(b,x,y,z,w,h,d,e=.79){
  patch(b,F?6:12,F?3:7,(u,t)=>{
   const q=(t-.5)*pi,k=pow(max(0,cos(q)),e);
   return [x+w*.5*k*shape(cos(tau*u),e),y+h*.5*shape(sin(q),e),z+d*.5*k*shape(sin(tau*u),e)]
  });
 }
 // Longitudinal panel stations: z, half width, sill, crown, superellipse exponent.
 function shell(b,rows,e=.62){
  const n=F?8:20;
  function at(j,u){
   const [z,w,a,h,r=e]=rows[j],t=tau*u;
   return [w*shape(cos(t),r),(a+h)*.5+(h-a)*.5*shape(sin(t),r),z];
  }
  patch(b,n,rows.length-1,(u,t,i,j)=>at(j,u));
  for(const j of [0,rows.length-1])poly(b,...Array.from({length:n},(_,i)=>at(j,i/n)));
 }
 // Axle-oriented revolved profiles. x values are offsets, r is radius.
 function lathe(b,x,y,z,rows,n=F?10:24){
  patch(b,n,rows.length-1,(u,t,i,j)=>[x+rows[j][0],y+cos(tau*u)*rows[j][1],z+sin(tau*u)*rows[j][1]]);
 }
 function wheel(x,z,r,width,rim,front){
  const a=width/2,n=F?12:32;
  lathe(tyre,x,r,z,F?[[-a,rim],[-a,.93*r],[0,r],[a,.93*r],[a,rim]]:[[-a*.91,rim*.97],[-a,rim+.024],[-a*1.01,.88*r],[-.92*a,r-.012],[-.71*a,r-.002],[0,r],[.71*a,r-.002],[.92*a,r-.012],[a,.88*r],[a,rim+.024],[a*.91,rim*.97]],n);
  const rimColor=car||id==='woo'?steel:trim;
  for(const k of car?[Math.sign(x)]:K){
   let off=k*a;
   if(F&&car){lathe(steel,x,r,z,[[off*.75,rim+.01],[off,.137],[off,.02],[off*1.05,.0002]],10);continue}
   lathe(rimColor,x,r,z,[[off*.86,rim+.004],[off*.965,rim+.004],[off*.96,rim-.009],[off*.58,rim-.017],[0,rim-.017]],n);
   lathe(rimColor,x,r,z,[[0,.047],[off*1.02,.045],[off*1.08,.032],[off*1.09,.0002]],F?8:18);
   if(car){
    lathe(steel,x,r,z,[[off*.55,.158],[off*.83,.112],[off*1.04,.068],[off*.95,.025]],F?10:24);
    if(!F)for(let i=0;i<12;i++){
     const t=tau*i/12;
     orb(dark,x+off*.865,r+.115*cos(t),z+.115*sin(t),.014,.036,.035);
     if(i%3===0)box(foil,x+off*1.05,r+.052*cos(t),z+.052*sin(t),.014,.019,.019);
    }
   }else if(k===1){
    const spokes=id==='jet'?10:id==='gogo'?5:3;
    for(let j=0;j<spokes;j++){
     const t=tau*(j+.063)/spokes;
     box(rimColor,x,r+cos(t)*rim*.55,z+sin(t)*rim*.55,.039,rim*.86,id==='woo'?.043:.018,t-.19);
    }
   }
   if(!F){
    lathe(tyre,x,r,z,[[off,rim+.018],[off*1.05,rim+.02],[off,rim+.022]],24);
    if(!car&&k===-1&&front)lathe(steel,x,r,z,[[off*1.1,.035],[off*1.12,.104],[off*1.2,.104],[off*1.2,.046]],24);
    if(!car)for(let i=0;i<19;i++){
     const t=tau*i/19;
     line(trim,.00185,[x,r+(r-.002)*cos(t),z+(r-.002)*sin(t)],[x+off*.74,r+(r-.002)*cos(t+.12*k),z+(r-.002)*sin(t+.12*k)]);
    }
   }
  }
 }
 function tag(x,y,z,w,h,ang=0){
  box(dark,x,y,z,w+.012,h+.012,.009,ang);box(plate,x,y,z+.005*Math.sign(z),w,h,.009,ang);
  if(!F)for(const k of K)box(steel,x+k*w*.384,y+.31*h,z+.0105*Math.sign(z),w*.039,h*.089,.002,ang);
 }

 function bike(){
  const E=id==='gogo',J=id==='jet',A=-wb/2,B=-A,ax=W*.5;
  wheel(0,A,r0,E?.10:J?.11:.09,E?.1778:J?.1524:.127,true);
  wheel(0,B,r1,E?.11:J?.12:.09,E?.1651:J?.1524:.127,false);
  // Fork and a shaped wrap fender, along the actual front tyre.
  patch(E?dark:paint,F?6:22,F?2:8,(u,t)=>{
   const a=(u-.5)*2.38+.115,k=(t-.5)*2;
   const r=r0+.034-.028*k*k;
   return [k*(E?.074:J?.079:.063),r0+r*cos(a),A+r*sin(a)];
  });
  for(const k of K){
   line(trim,.029,[k*.078,r0,A],[k*.078,.425,A+.047]);line(steel,.018,[k*.078,.415,A+.047],[k*.078,.675,A+.117]);
   line(dark,.012,[k*.093,r0+.009,A],[k*.084,.375,A+.087],[k*.085,.453,A+.1]);
  }
  line(steel,.019,[-.109,r0,A],[.109,r0,A]);
  // Step-through platform. The rear body and leg shield use separate sections
  // so the front overhang and taper into the foot deck remain model-specific.
  shell(dark,[[-.423,.109,.206,.364],[-.306,.162,.154,.269],[-.204,.177,.149,.252],[.079,.179,.148,.252],[.278,.139,.221,.314]],.34);
  shell(paint,E?[[A-.002,.091,.612,.639],[A+.046,.159,.537,.73],[A+.164,.23,.45,.908],[A+.222,.216,.345,.904],[-.34,.187,.189,.766],[-.264,.163,.172,.30],[-.184,.164,.17,.227]]:J?
   [[A-.11,.046,.542,.591],[A-.044,.199,.542,.696],[A+.076,.242,.49,.838],[A+.193,.238,.383,.89],[-.339,.207,.177,.838],[-.267,.181,.151,.391],[-.165,.181,.16,.221]]:
   [[A-.054,.09,.495,.558],[A+.029,.169,.459,.674],[A+.147,.204,.393,.808],[-.376,.194,.211,.798],[-.30,.145,.164,.47],[-.261,.149,.164,.335],[-.19,.163,.17,.233]],E?.63:J?.395:.54);
  shell(trim,[[A+.18,.111,.704,.953],[-.364,.165,.37,.852],[-.296,.171,.213,.779],[-.247,.149,.214,.431],[-.194,.133,.222,.261]],.44);
  shell(paint,E?[[.015,.133,.232,.666],[.079,.199,.206,.696],[.275,.223,.253,.75],[.47,.228,.432,.783],[.699,.186,.572,.79],[.759,.154,.642,.758]]:J?
   [[-.02,.095,.245,.568],[.097,.172,.203,.74],[.237,.22,.274,.743],[.339,.225,.42,.757],[.502,.236,.498,.847],[.652,.213,.583,.876],[.807,.085,.744,.834]]:
   [[.014,.109,.252,.531],[.107,.169,.23,.668],[.223,.203,.316,.69],[.386,.219,.406,.724],[.606,.187,.487,.733],[.771,.068,.599,.688]],J?.42:E?.49:.64);
  shell(foam,[[E?.025:.045,.112,seat-.093,seat-.028],[.106,.158,seat-.121,seat],[.255,.19,seat-.092,seat+.004],[.373,.201,seat-.08,seat+(J?.044:.018)],[.477,.199,seat-.037,seat+(J?.102:.046)],[.605,.176,seat+.002,seat+(J?.119:.065)],[.69,.109,seat+.011,seat+(J?.069:.034)]],.54);
  for(const k of K){
   // Rear rail and folded passenger pegs.
   line(E?steel:trim,.017,[k*.195,seat-.031,.441],[k*.207,seat+.034,.634],[k*.159,seat+.07,.77],[0,seat+.071,.797]);
   box(steel,k*.183,.286,.139,.029,.033,.135,-.274);
   if(!F){
    for(let i=0;i<6;i++)box(trim,k*(.078+i*.016),.253,-.092,.007,.006,.276);
    line(foam,.0036,[k*.175,seat-.03,.167],[k*.2,seat-.029,.339],[k*.199,seat+.013,.496],[k*.165,seat+.032,.642]);
    line(dark,.0085,[k*.174,.284,.145],[k*.218,.464,.37],[k*.194,seat-.155,.58]);
    if(J)poly(trim,[k*.218,.464,.37],[k*.216,.54,.594],[k*.23,.647,.543],[k*.233,.542,.448]);
    if(!E){
     line(steel,.016,[k*.09,.244,.541],[k*.123,.571,.39]);
     for(let i=0;i<15;i++){
      let p=j=>[k*(.117+.029*sin(j*2.68)),.306+.013*j,.53-.0067*j+.029*cos(j*2.68)];
      line(J?red:dark,.005,p(i),p(i+1));
     }
    }
   }
  }
  shell(trim,[[-.016,.091,.181,.254],[.212,.157,.15,.428],[.337,.12,.167,.385],[.4,.092,.197,.312]]);
  orb(E?trim:dark,-.099,.236,.432,.111,.142,.55,.71);
  orb(steel,-.123,.232,.606,.08,.132,.163);
  if(!E){
   line(trim,.024,[.079,.20,.197],[.124,.163,.37],[.133,.208,.528]);
   orb(dark,.128,.258,.594,.134,.133,.461,.51);
   orb(J?trim:steel,.186,.274,.59,.036,.097,.356,.59);
   orb(trim,.146,.268,.82,.085,.086,.083);orb(dark,.146,.268,.839,.054,.054,.061);
   if(!F)for(let i=0;i<3;i++)box(dark,.204,.283,.532+i*.044,.004,.006,.033,.2);
  }else{
   line(steel,.023,[.091,.234,.651],[.128,.516,.489]);
   line(trim,.029,[.094,.239,.22],[.096,.237,.657]);
  }
  line(trim,.039,[0,.577,.639],[0,.483,.806],[0,.278,.857]);
  const tail=J?.765:E?.725:.633,zTail=E?.775:J?.797:.759;
  // Swing-arm shrouds and the rear apron tie the fender to the body.
  shell(trim,[[.548,.089,.51,tail+.008],[.756,.121,.494,tail-.05],[.831,.11,.448,.527]]);
  if(!F){
   for(const k of K){
    const strip=J?[[k*.202,.438,.208],[k*.219,.551,.324],[k*.241,.641,.516],[k*.195,.72,.679]]:E?
     [[k*.198,.324,.058],[k*.227,.384,.269],[k*.232,.496,.448],[k*.189,.65,.685]]:
     [[k*.185,.391,.144],[k*.211,.511,.324],[k*.216,.591,.503],[k*.154,.667,.673]];
    line(E?trim:steel,E?.005:.007,...strip);
    if(J){
     poly(trim,[k*.223,.405,.243],[k*.241,.54,.397],[k*.232,.608,.533],[k*.223,.53,.34]);
     line(steel,.006,[k*.23,.549,.388],[k*.219,.64,.57],[k*.184,.707,.69]);
     poly(dark,[k*.189,.683,-.69],[k*.223,.568,-.629],[k*.232,.425,-.52],[k*.245,.633,-.552]);
     line(steel,.009,[k*.222,.568,-.65],[k*.238,.665,-.571],[k*.229,.779,-.51]);
    }
    if(!J&&!E){
     line(dark,.044,[k*.109,.497,-.636],[k*.168,.641,-.566]);
     line(foil,.035,[k*.109,.501,-.648],[k*.165,.637,-.584]);
     line(turn,.022,[k*.111,.514,-.666],[k*.162,.636,-.602]);
     line(trim,.007,[k*.047,.507,-.655],[k*.087,.63,-.585],[k*.148,.768,-.465]);
     line(trim,.005,[k*.198,.702,-.455],[k*.165,.43,-.371],[k*.162,.247,-.293]);
    }
    if(E)line(dark,.006,[k*.16,.629,-.604],[k*.204,.664,-.574],[k*.227,.736,-.489],[k*.207,.86,-.43]);
    line(steel,.009,[k*.071,.18,.081],[k*.079,.029,.25],[k*.086,.01,.273]);
    orb(dark,k*.076,.02,.261,.068,.021,.048);
   }
   if(J){
    orb(trim,0,.819,-.476,.252,.19,.137,.42);
    for(const k of K)line(dark,.024,[k*.062,.783,-.505],[k*.109,.949,-.476]);
   }else if(E){
    shell(dark,[[-.677,.083,.625,.66],[-.607,.144,.539,.726],[-.568,.164,.492,.744]],.62);
    box(blue,0,.641,-.678,.119,.009,.009);
   }else line(trim,.009,[-.07,.715,-.549],[0,.682,-.586],[.07,.715,-.549]);
  }
  orb(dark,0,tail,zTail,J?.398:.334,J?.121:.101,.103,J?.79:.43);
  orb(red,0,tail,zTail+.035,E?.292:J?.235:.19,E?.061:.082,.064,E?.44:.76);
  if(J)for(let k of K){line(red,.021,[0,tail-.047,zTail+.057],[k*.157,tail+.026,zTail+.039]);line(trim,.014,[0,tail-.016,zTail+.066],[k*.107,tail+.021,zTail+.065])}
  if(E)line(lamp,.005,[-.129,tail+.019,zTail+.06],[.129,tail+.019,zTail+.06]);
  for(const k of K){
   const X=k*(J?.148:.128);
   orb(E?red:turn,X,tail+.01,zTail+.014,.067,.055,.064);
   if(!F){
    box(red,k*.076,tail-.027,zTail+.065,.092,.007,.008);
    line(steel,.003,[k*.151,tail+.043,zTail-.014],[k*.092,tail+.051,zTail+.046]);
   }
  }
  tag(0,.424,.868,.213,.111,-.17);box(red,0,.307,.895,.081,.024,.013);
  const handleZ=E?-.371:-.384;
  line(dark,.045,[0,.721,A+.18],[0,H-.074,handleZ]);
  orb(trim,0,H-.083,handleZ,.433,.142,.216,.77);
  orb(dark,0,H-.019,handleZ+.044,.209,.049,.128,.62);
  orb(glass,0,H-.012,handleZ+.059,.177,.043,.113);
  if(J){
   // Projector lamps mounted under the handlebar ahead of the angular cowl.
   shell(dark,[[-.741,.078,.584,.61],[-.69,.166,.573,.703],[-.583,.167,.688,.828],[-.49,.095,.792,.862]],.35);
   for(const k of K){
    orb(trim,k*.092,.651,-.714,.185,.126,.092,.5);
    orb(foil,k*.092,.649,-.745,.094,.087,.067);
    orb(lamp,k*.092,.648,-.762,.066,.065,.056);
    line(lamp,.01,[k*.028,.589,-.752],[k*.158,.613,-.737],[k*.194,.705,-.644]);
    line(turn,.012,[k*.191,.708,-.642],[k*.212,.793,-.546]);
    line(trim,.008,[k*.114,.729,-.655],[k*.132,.893,-.45]);
   }
   orb(glass,0,.893,-.521,.265,.184,.069,.56);
  }else{
   orb(E?dark:paint,0,H-.089,handleZ-.059,.459,.152,.191,.62);
   orb(foil,0,H-.091,handleZ-.148,E?.246:.238,E?.074:.126,.066,.49);
   orb(lamp,0,H-.087,handleZ-.175,.211,E?.046:.099,.036,.54);
   for(const k of K){
    if(E)orb(turn,k*.179,H-.086,handleZ-.126,.054,.041,.044);
    else {
     line(steel,.037,[k*.12,.523,-.618],[k*.159,.649,-.548]);
     line(turn,.026,[k*.12,.523,-.633],[k*.159,.649,-.563]);
    }
   }
  }
  for(const k of K){
   line(tyre,.021,[k*.17,H-.079,handleZ],[k*ax,H-.093,handleZ+.053]);
   line(steel,.0064,[k*.164,H-.092,handleZ-.064],[k*.216,H-.111,handleZ-.08],[k*(ax-.012),H-.114,handleZ-.023]);
   line(trim,.0085,[k*.169,H-.064,handleZ-.034],[k*.196,H+.054,handleZ-.054],[k*.271,H+.114,handleZ-.026]);
   orb(dark,k*.279,H+.131,handleZ-.033,E?.101:.138,.098,.053,E?1:.72);
   orb(steel,k*.279,H+.133,handleZ-.013,E?.089:.117,.083,.027,.8);
   if(!F)box(trim,k*.19,H-.08,handleZ-.044,.045,.063,.092);
  }
 }

 function commercial(){
  const nose=-L/2,tail=L/2,back=truck?-.31:tail,w=W/2;
  const front=nose+.866,rear=front+wb;
  const axles=van?[front,rear]:[front];
  box(trim,0,.305,.017,1.019,.146,3.68);
  for(const k of K)for(const z of [front,rear]){
   wheel(k*.655,z,r0,.165,.165,z===front);
   if(!F)box(dark,k*.652,.254,z+.354,.184,.259,.017,-.019);
  }
  // Horizontal cab loft above the arch crowns, rounded returns into both
  // fenders and upper roof. Doors and glass span the actual sloping pillars.
  function deck(b,rows){
   const N=4*((F?2:6)+1);
   function ring(i,j){
    const step=N/4,q=Math.floor(i/step)%4,u=i%step,v=u/(step-1)*pi*.5;
    const [y,a,h,b,r]=rows[j];
    return [(q<2?1:-1)*(a-r)+r*(q===0?sin(v):q===1?cos(v):q===2?-sin(v):-cos(v)),y,
            (q===0||q===3?h+r:b-r)+r*(q===0?-cos(v):q===1?sin(v):q===2?cos(v):-sin(v))];
   }
   patch(b,N,rows.length-1,(u,t,i,j)=>ring(i,j));
   for(const j of [0,rows.length-1])poly(b,...Array.from({length:N},(_,i)=>ring(i,j)));
  }
  const cab=nose+.337,brow=nose+.817;
  deck(paint,[[.608,w-.021,nose+.054,back-.027,.14],[.702,w-.009,nose+.025,back-.013,.107],[.778,w-.001,nose+.04,back-.008,.104],[.855,w-.016,nose+.068,back-.008,.108],[.998,w-.019,nose+.157,back-.012,.115],[1.048,w-.017,cab,back-.018,.092]]);
  deck(paint,[[H-.181,w-.054,brow-.048,back-.042,.116],[H-.083,w-.062,brow-.007,back-.05,.13],[H-.034,w-.091,brow+.038,back-.097,.15],[H,w-.176,brow+.126,back-.159,.16]]);
  for(const k of K){
   // Return visible lips into a dark, closed wheelhouse.
   for(const z of [front,rear]){
    patch(dark,F?7:16,1,(u,t)=>[k*.574,.304+sin(pi*u)*.343*t,z+cos(pi*u)*.343*t]);
   }
   // Sill follows the cutout. Wheelhouse opening is true negative space.
   const sill=[nose+.073,back-.06,...axles.flatMap(z=>Array.from({length:F?8:16},(_,j)=>z+.344*sin(pi*(j/(F?7:15)-.5))))].sort((a,b)=>a-b);
   function base(z){
    return .304+max(...axles.map(c=>Math.sqrt(max(0,.344**2-(z-c)**2))));
   }
   patch(paint,sill.length-1,2,(u,t,i)=>[k*(w-.017+.01*sin(t*pi)),base(sill[i])*(1-t)+.673*t,sill[i]]);
   for(const z of axles){
    patch(paint,F?9:22,3,(u,t)=>{
     const r=.341+.052*t;
     return [k*(w-.013+.013*sin(pi*t)),.304+sin(pi*u)*r,z+r*cos(pi*u)];
    });
    patch(dark,F?8:15,1,(u,t)=>[k*(w-.015-.198*t),.304+sin(pi*u)*.341,z+.341*cos(pi*u)]);
   }
   if(van){
    line(trim,.011,[k*(w-.01),1.018,-.401],[k*(w-.01),1.018,back-.119]);
    line(paint,.022,[k*.763,.365,front+.373],[k*.763,.365,rear-.369]);
   }
   const A=[k*.688,1.044,cab+.033],B=[k*.671,H-.15,brow+.014];
   line(paint,.062,A,B);
   line(trim,.024,[k*.665,1.062,cab+.012],[k*.641,H-.167,brow-.001]);
   // Outer side glass with inset rubber surround and a vertical sliding pane.
   let parts=van?[[cab+.092,brow+.054,-.476],[-.415,-.415,.682],[.747,.747,back-.121]]:[[cab+.092,brow+.054,back-.101]];
   for(const [a,b,c] of parts){
    const corners=[[k*(w-.038),1.042,a],[k*(w-.077),H-.167,b],[k*(w-.077),H-.167,c],[k*(w-.038),1.042,c]];
    poly(glass,...corners);
    line(dark,.02,...corners,corners[0]);
    if(!F&&a>-.55)line(trim,.017,[k*(w-.034),1.048,(a+c)/2],[k*(w-.072),H-.17,(b+c)/2]);
   }
   for(const z of van?[-.445,.713,back-.077]:[back-.061])line(paint,.057,[k*(w-.062),1.02,z],[k*(w-.099),H-.13,z]);
   box(paint,k*(w-.065),1.085,cab+.177,.061,.132,.193);
   line(trim,.041,[k*.71,1.135,cab+.176],[k*.872,1.151,cab+.224]);
   orb(dark,k*.91,1.202,cab+.216,.173,.212,.125,.46);
   if(!F)orb(steel,k*.911,1.201,cab+.273,.14,.174,.025,.43);
   for(const z of van?[-.586,-.288]:[-.519]){
    box(trim,k*(w-.016),.952,z,.029,.07,.17);
    box(steel,k*(w+.002),.958,z,.022,.033,.128);
   }
   if(!F){
    for(const z of van?[-.44,.706]:[-.396])box(trim,k*(w-.008),.725,z,.014,.642,.008);
    line(trim,.005,[k*(w-.018),.349,-.439],[k*(w-.009),.337,front+.382]);
    box(trim,k*(w-.009),.736,(back+cab)/2,.015,.042,back-cab-.09);
    box(turn,k*(w-.005),.88,cab+.12,.018,.038,.089);
    box(steel,k*(w-.064),H-.111,(brow+back)*.5,.016,.018,back-brow-.18);
    if(van)box(trim,k*.771,.762,1.287,.024,.028,1.021);
   }
   if(!F){
    for(const z of van?[-.805,.249,1.239]:[-.805]){
     box(cloth,k*.356,.853,z,.524,.131,.46);
     box(cloth,k*.356,1.076,z+.185,.52,.52,.132,.145);
     box(foam,k*.356,1.429,z+.211,.329,.172,.112);
    }
   }
  }
  // Curved laminated windscreen and heated rear pane.
  patch(glass,F?5:14,3,(u,t)=>{
   const x=u*2-1;
   return [x*(.683-.028*t),1.04+t*(H-1.191),cab-.042+(brow-cab)*t+.058*x*x];
  });
  poly(glass,[-.677,1.027,back-.018],[.677,1.027,back-.018],[.652,H-.143,back-.061],[-.652,H-.143,back-.061]);
  if(!F){
   box(dark,0,1.035,cab+.255,1.331,.102,.356);
   for(const k of K){
    const x=k*.306;
    line(trim,.012,[x-.098,1.024,cab-.047],[x+.069,1.102,cab-.013]);
    line(dark,.015,[x-.211,1.078,cab-.049],[x+.279,1.118,cab-.009]);
   }
   line(dark,.022,...Array.from({length:19},(_,i)=>[-.366+.173*cos(tau*i/18),1.135+.107*sin(tau*i/18),-1.109+.086*sin(tau*i/18)]));
   for(let j=0;j<8;j++)box(trim,0,1.112+j*.071,back-.02-.0046*j,1.244,.003,.009);
   for(let i=-2;i<=2;i++)box(paint,i*.218,H,(brow+back)*.5,.084,.016,back-brow-.484);
  }
  if(truck)box(trim,0,.428,-.317,1.338,.332,.19);
  if(!F){
   // Rear glazing frames, hatch rails and side door embossing.
   for(const k of K){
    line(dark,.014,[k*.661,1.042,back-.006],[k*.645,H-.147,back-.05]);
    line(steel,.007,[k*(w-.016),.684,cab+.137],[k*(w-.016),.688,back-.149]);
    if(van){
     line(trim,.009,[k*.769,.533,.725],[k*.769,.731,.741],[k*.77,1.009,.728]);
     line(steel,.009,[k*.761,.441,front+.411],[k*.761,.438,rear-.382]);
     line(trim,.006,[k*.776,.934,-.43],[k*.776,.678,-.43],[k*.776,.365,-.43]);
     box(trim,k*.756,1.386,1.353,.024,.054,.089);
     line(steel,.009,[k*.688,.497,back-.003],[k*.68,.972,back-.003]);
    }
   }
   box(trim,0,1.051,back-.011,1.328,.018,.022);
   box(trim,0,H-.164,back-.05,1.296,.024,.021);
  }
  const bumper=truck?trim:paint;
  deck(bumper,[[.206,.723,nose+.067,nose+.426,.096],[.321,.764,nose+.018,nose+.453,.079],[.556,.78,nose+.018,nose+.459,.072],[.681,.768,nose+.035,nose+.43,.092],[.785,.754,nose+.05,nose+.381,.079]]);
  box(dark,0,.467,nose+.012,1.008,.111,.014);
  box(dark,0,.289,nose+.028,1.291,.079,.031);
  box(dark,0,.816,nose+.036,.891,.126,.036);
  box(steel,0,.817,nose+.012,.799,.042,.021);
  if(!F)for(let j=0;j<3;j++)box(trim,0,.43+.04*j,nose+.003,.99,.008,.015);
  tag(0,.348,nose+.011,.348,.158);
  for(const k of K){
   // Angular dipped-beam surround, daytime strip and faceted corner return.
   if(!F){
    const f=(x,y,z)=>[k*x,y,nose+z];
    poly(dark,f(.418,.758,.018),f(.453,.927,.034),f(.706,1.034,.14),f(.752,.907,.19),f(.763,.771,.11));
    poly(foil,f(.419,.835,.017),f(.462,.925,.026),f(.723,1.02,.121),f(.731,.927,.094));
    line(foil,.013,f(.416,.78,.001),f(.478,.93,.035),f(.669,.996,.119));
    line(steel,.012,f(0,.773,.005),f(.414,.782,.007),f(.451,.914,.009));
    line(steel,.012,f(0,.878,.007),f(.45,.895,.017));
    line(trim,.022,f(.455,.603,.002),f(.743,.693,.058));
    line(trim,.019,f(.43,.576,.014),f(.44,.456,.013),f(.687,.335,.012));
    line(steel,.009,f(.072,.223,.002),f(.528,.223,.015),f(.693,.252,.032));
    line(dark,.008,f(.441,.918,.032),f(.48,1.016,.191),f(.621,1.039,.31));
    for(let j=0;j<4;j++)box(trim,k*(.371+j*.056),.295,nose+.002,.015,.074,.014);
   }
   orb(dark,k*.59,.864,nose+.102,.347,.186,.151,.34);
   orb(foil,k*.589,.875,nose+.086,.319,.144,.139,.42);
   orb(lamp,k*.553,.868,nose+.026,.149,.103,.043,.58);
   if(!F)for(const x of [.492,.629])orb(foil,k*x,.856,nose+.008,.079,.084,.037);
   orb(turn,k*.72,.87,nose+.084,.056,.071,.102);
   line(lamp,.016,[k*.445,.934,nose+.047],[k*.586,.972,nose+.086],[k*.736,1.022,nose+.185]);
   orb(dark,k*.623,.497,nose+.036,.203,.19,.083,.41);
   orb(steel,k*.623,.49,nose+.012,.111,.106,.045);
   orb(lamp,k*.624,.492,nose-.007,.074,.07,.025);
  }
  if(van){
   deck(paint,[[.241,.708,tail-.39,tail-.056,.079],[.304,.765,tail-.41,tail-.018,.06],[.469,.78,tail-.43,tail-.022,.071],[.677,.748,tail-.428,tail-.052,.07]]);
   box(paint,0,.754,tail-.061,1.39,.601,.092);
   box(steel,0,.914,tail-.01,1.239,.044,.022);
   box(trim,0,.728,tail-.016,.484,.214,.026);
   tag(0,.73,tail-.003,.342,.151);
   for(const k of K){
    box(dark,k*.704,.868,tail-.048,.124,.691,.124);
    for(const [h,y,b] of [[.218,.66,red],[.116,.829,lamp],[.087,.936,turn],[.216,1.092,red]])box(b,k*.704,y,tail-.032,.105,h,.122);
    if(!F)box(trim,k*.596,.685,tail-.012,.008,.439,.015);
   }
   box(red,0,H-.144,back-.032,.34,.041,.031);
   box(red,0,.32,back-.004,.159,.06,.031);
   line(trim,.012,[.168,1.062,tail],[.357,1.235,tail-.007],[.477,1.241,tail-.012]);
   box(trim,.224,1.23,tail-.017,.583,.017,.017);
  }else{
   box(trim,0,.77,back-.043,1.496,.505,.08);
   box(steel,0,.608,.922,1.56,.135,2.302);
   box(trim,0,.695,.92,1.502,.059,2.3);
   for(let j=-4;j<=4;j++)box(foam,j*.163,.729,.904,.155,.032,2.26);
   for(const k of K){
    const x=k*.762;
    box(paint,x,.864,.913,.054,.36,2.306);
    for(const y of [.69,.778,.905,1.044])box(paint,x*1.039,y,.913,.021,.026,2.296);
    box(trim,k*.599,.376,1.966,.231,.083,.153);
    box(trim,k*.292,.451,.95,.087,.176,2.231);
    for(const z of [-.206,.388,1.084,2.011]){
     box(steel,x*1.031,.862,z,.026,.346,.039);
     box(trim,x*1.043,.697,z,.029,.065,.078);
    }
    if(!F){
     box(dark,k*.521,.371,.218,.389,.241,.667);
     box(steel,k*.524,.426,.213,.407,.069,.384);
     for(let j=0;j<6;j++)line(steel,.008,[x,.62,-.083+j*.39],[x+.02*k,.556,-.104+j*.39]);
    }
    line(dark,.016,[k*.69,.69,back+.048],[k*.69,H-.089,back+.054]);
    line(trim,.027,[k*.671,H-.095,back+.04],[0,H-.084,back+.04]);
    line(trim,.013,[k*.661,1.412,back+.058],[0,1.412,back+.058]);
   }
   box(paint,0,.862,tail-.042,1.537,.367,.069);
   box(trim,0,.402,tail-.05,1.457,.063,.108);
   for(const y of [.685,.848,1.047])box(paint,0,y,tail-.018,1.524,.033,.033);
   for(const k of K){
    box(trim,k*.551,.53,tail-.051,.346,.152,.108);
    for(const [x,b] of [[.442,lamp],[.556,red],[.66,turn]])box(b,k*x,.531,tail+.01,.096,.088,.019);
    box(steel,k*.681,.857,tail,.043,.344,.028);
    for(let j=0;j<3;j++)box(steel,k*(.19+j*.223),.678,tail+.003,.097,.046,.052);
   }
   tag(0,.532,tail-.013,.349,.157);
  }
 }
 if(car)commercial();else bike();
 for(const b of buffers){
  if(!b.xyz.length)continue;
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(b.xyz,3));
  geom.setIndex(b.tri);geom.computeVertexNormals();geom.computeBoundingBox();geom.computeBoundingSphere();
  g.add(new T.Mesh(geom,b.mat));
 }
 return g;
}