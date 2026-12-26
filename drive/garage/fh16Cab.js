// FH16 Aero 780, Globetrotter XL. Authored in metres using the existing
// steer-axle datum (-1.875 m); the tandem, fifth wheel and hoses are separate.
// Shape reference: Volvo Trucks FH16 Aero 780 gallery and UK cab specs.
// Section radii and hardware measured by proportion, no factory CAD or artwork.
import * as T from '../vendor/three.module.min.js';
const {PI,sin,cos,min,max,abs}=Math, sides=[-1,1],mix=(a,b,t)=>a+(b-a)*t;
const rad=PI/2;
export const screens=new WeakMap();
export function tractorCab(body,M,H){
 const {group,mat,mesh,box,surface,line,cable,pack,canvasMap,ell}=H;
 const {paint,chrome,black,trim,rubber,head}=M;
 const shell=group(body),windows=group(body),lenses=group(body),mirrors=[];
 shell.name='FH16 Aero • 780 • long nose / Globetrotter XL';
 windows.name='FH16 • glasshouse';
 const joint=mat(0x06080a,.12,.45),graphite=mat(0x31363e,.41,.24),grey=mat(0x666c72,.66,.27),
 satin=mat(0xb9c2ca,.68,.24),smoke=mat(0x13191f,.39,.137),bowl=mat(0x72818d,.86,.15),
 running=mat(0xdceefa,.12,.22),marker=mat(0xffb03c,.27,.2),clear=mat(0x8fabb9,.28,.073),
 crystal=mat(0xb7d7f1,.13,.055),shade=mat(0,.52,.26);
 shade.color.copy(paint.color).multiplyScalar(.49);
 (paint.userData.shades??=[]).push({material:shade,factor:.49});
 running.emissive.set(0xd9f0ff);marker.emissive.set(0xff7704);
 Object.assign(clear,{transparent:true,opacity:.465,depthWrite:false,envMapIntensity:1.02});
 Object.assign(crystal,{transparent:true,opacity:.23,depthWrite:false,envMapIntensity:1.15});
 const band=(p,m,rows,n=40,F=(x,y,d)=>[x,y,d])=>surface(p,m,n,rows.length-1,(u,v,i,j)=>{
    const [y,w,...etc]=rows[j];return F((2*u-1)*w,y,...etc);
 });
 // The fillets are integrated into the sampled sections to keep the
 // highlight continuous around the windward corners and across the roof.
 function wrap(m,rows){
   surface(shell,m,72,rows.length-1,(u,v,i,j)=>{
     const [y,w,z,r,last,bulge=.069]=rows[j],s=i<36?-1:1,a=abs(i-36);
     if(a<=24){const t=a/24;return [s*(w-r)*t,y,z+bulge*t*t]}
     const t=min(1,(a-24)/10)*rad;
     const off=z+bulge+r*(1-cos(t)+.11*sin(t));
     return [s*(w-r+r*sin(t)),y,a>34?mix(off,last,(a-34)/2):off];
   });
 }
 function patch(parent,m,pts,fn){
    const geo=new T.ShapeGeometry(new T.Shape(pts.map(x=>new T.Vector2(...x))));
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++)p.setXYZ(i,...fn(p.getX(i),p.getY(i)));
    geo.computeVertexNormals();return mesh(parent,m,geo);
 }
 function path(m,r,p,smooth=false){return cable(shell,m,r,p,smooth)}
 function front(x,y,d=0){return [x,y,-3.486+.068*x*x+.40*max(0,abs(x)-.91)**2+.095*max(0,y-1.29)+d]}
 const skin=(x,y,d=0)=>[x,y,-3.309+.184*(y-2.236)+.065*x*x+.019*x**12+d];
 const winS=(s,z,y,d=0)=>[s*(1.213-.033*(y-2.05)-.049*max(0,-z-2.65)+d),y,z];
 // Lower valance, lifting hatch, outer fairing and windscreen base.
 wrap(trim,[[.185,1.206,-3.43,.301,-2.54],[.21,1.247,-3.47,.304,-2.54],[.251,1.252,-3.485,.31,-2.54]]);
 wrap(paint,[[.243,1.249,-3.48,.31,-2.53],[.26,1.25,-3.484,.30,-2.52],[.365,1.247,-3.477,.292,-2.52],[.405,1.228,-3.448,.298,-2.52],[.454,1.237,-3.475,.278,-2.52],[1.119,1.238,-3.47,.277,-2.52],[1.172,1.23,-3.446,.28,-2.52],[1.192,1.2,-3.375,.28,-2.52]]);
 wrap(joint,[[1.168,1.213,-3.441,.275,-1.04],[1.213,1.21,-3.443,.275,-1.04]]);
 wrap(paint,[[1.19,1.212,-3.443,.274,-.967],[1.213,1.225,-3.475,.277,-.967],[1.258,1.233,-3.483,.282,-.967],[1.66,1.233,-3.446,.298,-.967],[1.952,1.229,-3.41,.312,-.967],[2.047,1.221,-3.39,.32,-.967],[2.066,1.214,-3.379,.317,-.967]]);
 wrap(graphite,[[2.055,1.217,-3.385,.325,-2.919],[2.077,1.222,-3.389,.325,-2.919],[2.22,1.213,-3.343,.30,-2.919],[2.249,1.21,-3.327,.28,-2.919],[2.279,1.207,-3.303,.268,-2.919]]);
 band(shell,joint,[[2.185,1.07,-.001],[2.2,1.07,-.004]],42,(x,y,d)=>[x,y,-3.356+.063*x*x+d]);
 band(shell,grey,[[2.057,.796,-.002],[2.132,.672,0],[2.146,.632,.002]],30,(x,y,d)=>[x,y,-3.395+.069*x*x+.24*(y-2.06)+d]);
 // Upper pierced metallic screen and recessed handhold.
 band(shell,joint,[[1.224,.596],[1.258,.72],[1.66,.78],[1.682,.756]],36,(x,y)=>front(x,y,-.01));
 band(shell,satin,[[1.357,.636],[1.374,.695],[1.638,.734],[1.648,.722]],44,(x,y)=>front(x,y,-.023));
 for(let j=0;j<7;j++){
  const y=1.388+j*.039;
  for(let k=-14;k<=14;k++){
   const x=k*.046+(j%2)*.023;
   if(abs(x)>.663+.12*(y-1.39))continue;
   const h=mesh(shell,black,new T.CircleGeometry(.015,6),...front(x,y,-.0255));h.rotation.y=-.135*x;h.rotation.x=.095;
  }
 }
 band(shell,grey,[[1.233,.59],[1.266,.663],[1.388,.683]],36,(x,y)=>front(x,y,-.017));
 band(shell,joint,[[1.285,.398],[1.324,.432],[1.362,.362]],26,(x,y)=>front(x,y,-.033));
 // Two levels of deeply inset horizontal blades, intersecting vertical
 // webs and the faceted satin-metal frame unique to this front end.
 band(shell,black,[[.459,.548],[.493,.68],[1.15,.887],[1.178,.854]],46,(x,y)=>front(x,y,-.008));
 band(shell,grey,[[.467,.572],[.505,.669],[.585,.699],[1.16,.87]],46,(x,y)=>front(x,y,-.014));
 band(shell,joint,[[.515,.505],[.549,.585],[.69,.593],[1.075,.694],[1.117,.683]],40,(x,y)=>front(x,y,-.027));
 for(let j=0;j<10;j++){
   let y=.547+j*.06,w=.552+.242*(y-.55);
   band(shell,j===2?black:graphite,[[y-.011,w,-.034],[y-.006,w,-.051],[y+.002,w,-.053],[y+.013,w,-.038]],30,front);
   band(shell,grey,[[y+.002,w,-.052],[y+.006,w,-.05]],30,front);
 }
 for(let j=-9;j<=9;j++){
   surface(shell,graphite,3,9,(u,v,k,l)=>front(j*(.057+.013*v)+[-.007,-.003,.002,.008][k],.54+.562*v,[-.04,-.055,-.055,-.041][k]));
 }
 band(shell,trim,[[.502,.502],[.519,.57],[.538,.552]],30,(x,y)=>front(x,y,-.048));
 for(const y of [.684,1.13])band(shell,grey,[[y,.56+.17*(y-.55),-.06],[y+.018,.57+.17*(y-.55),-.059]],26,front);
 band(shell,graphite,[[.277,.635],[.424,.639],[.465,.555]],36,(x,y)=>front(x,y,-.021));
 box(shell,joint,.525,.135,.058,0,.39,-3.499);
 box(shell,trim,.497,.113,.011,0,.39,-3.531);
 for(const s of sides){
   // Folded side cheek, painted finger beneath the lamps, silver side ribs.
   const S=(m,rows)=>surface(shell,m,16,rows.length-1,(u,v,i,j)=>{
     const [y,left,right,d]=rows[j];return front(s*mix(left,right,u),y,d)
   });
   S(satin,[[.492,.534,.656,-.041],[.53,.571,.694,-.042],[.671,.607,.739,-.043],[.684,.607,.742,-.043]]);
   S(satin,[[.699,.612,.744,-.045],[1.1,.705,.883,-.053],[1.155,.694,.862,-.046]]);
   S(graphite,[[1.152,.695,.87,-.049],[1.197,.79,.965,-.022]]);
   S(joint,[[.318,.62,.629,-.028],[.493,.665,.681,-.048],[1.154,.888,.911,-.036]]);
   S(smoke,[[.505,.715,.747,-.031],[.524,.716,.857,-.032],[.628,.753,1.108,-.033],[1.082,.916,1.161,-.025],[1.175,.967,1.141,-.019]]);
   S(bowl,[[.611,.824,1.042,-.041],[.674,.85,1.103,-.042],[.746,.873,1.117,-.041],[.781,.89,1.04,-.041]]);
   S(bowl,[[.755,.916,.995,-.045],[1.037,1.014,1.114,-.042],[1.076,1.038,1.113,-.042]]);
   // Tapered LED boomerang, twin microprojectors, lower fog unit.
   S(satin,[[.537,.754,.79,-.049],[1.088,.955,1.02,-.048],[1.12,.981,1.01,-.046]]);
   S(running,[[.56,.772,.798,-.06],[1.065,.972,1.002,-.059],[1.095,.995,1.004,-.055]]);
   S(running,[[.554,.768,.79,-.056],[.594,.791,.92,-.057],[.654,.936,1.076,-.056],[.685,1.037,1.083,-.056]]);
   for(const [x,y] of [[1.046,.958],[1.013,.858],[.945,.713],[1.056,.742]]){
    const pos=d=>front(s*x,y,d);
    ell(shell,joint,.049,.047,.019,...pos(-.047));
    mesh(shell,satin,new T.TorusGeometry(.036,.005,6,20),...pos(-.066)).rotation.y=-s*.24;
    ell(shell,head,.031,.031,.012,...pos(-.068));
   }
   S(marker,[[.776,.915,1.036,-.053],[.793,.924,1.047,-.053]]);
   S(joint,[[.394,.702,.792,-.029],[.454,.756,1.03,-.032],[.491,.883,1.07,-.035],[.554,1.056,1.078,-.039]]);
   S(chrome,[[.415,.748,.795,-.04],[.471,.864,1.014,-.043],[.529,1.037,1.058,-.043]]);
   for(let k=0;k<7;k++)ell(shell,running,.013,.011,.005,...front(s*(.829+k*.031),.45+k*.009,-.052));
   surface(lenses,crystal,12,9,(u,v)=>front(s*mix(.782+.188*v,1.095+.05*v,u),.555+.109*u+v*(.551-.095*u),-.078-.014*sin(PI*u)));
   // Three open treads with aluminium anti-slip insets, front mudguard.
   for(let j=0;j<3;j++){
     const y=.27+j*.323;
     box(shell,trim,.29,.09,.54,s*1.082,y,-2.785);
     box(shell,satin,.235,.019,.481,s*1.103,y+.053,-2.789);
     for(let k=0;k<13;k++)box(shell,rubber,.19,.008,.008,s*1.11,y+.062,-3+k*.035);
   }
   box(shell,joint,.073,.98,.61,s*.95,.713,-2.832);
   const arch=(x,r,t)=>[s*x,.53+r*sin(t),-1.875+r*cos(t)];
   surface(shell,black,36,2,(u,v)=>arch(.77+.472*v,.61,PI*u));
   surface(shell,paint,44,5,(u,v,i,j)=>arch([1.192,1.239,1.251,1.251,1.245,1.227][j],[.606,.606,.613,.666,.672,.684][j],u*PI));
   surface(shell,paint,44,2,(u,v)=>[s*1.221,mix(.53+.681*sin(PI*u),1.223,v),-1.875+.681*cos(PI*u)]);
   path(joint,.009,Array.from({length:31},(_,k)=>arch(1.25,.686,.096+k*(PI-.192)/30)));
   for(const t of [-1,1]){
    const z=-1.875+t*.656;
    box(shell,paint,.091,.317,.089,s*1.198,.383,z);
    box(shell,rubber,.44,.226,.031,s*1.016,.421,z-t*.059)
   }
   box(shell,paint,.298,.86,.25,s*1.062,.805,-1.086);
   ell(shell,grey,.017,.051,.104,s*1.232,1.13,-2.682);
   ell(shell,marker,.019,.034,.079,s*1.238,1.136,-2.679);
 }

 // Angled side glazing and rear sleeper. Side aero blade overhangs the rear
 // edge to hide the plumbing, leaving the kingpin swept envelope free.
 const roofTop=(x,y,d=0)=>[x,y,-3.191+.182*(y-3.212)+.065*x*x+d];
 for(const s of sides){
   const wall=(m,pts,d=0,g=shell)=>patch(g,m,pts,(z,y)=>winS(s,z,y,d));
   const doorPath=(m,w,pts,d=.003,soft=false)=>path(m,w,pts.map(([z,y])=>winS(s,z,y,d)),soft);
   wall(paint,[[-3,2.04],[-2.962,2.208],[-1.321,2.521],[-1.249,2.565],[-1.254,2.978],[-1.335,3.133],[-1.441,3.178],[-1.478,3.298],[-1.254,3.43],[-.96,3.52],[-.942,2.04]]);
   wall(paint,[[-3.05,2.054],[-2.971,2.209],[-1.321,2.521],[-1.143,2.548],[-1.08,2.029]],.004);
   const edge=[[-2.962,2.208],[-1.321,2.521],[-1.249,2.565],[-1.254,2.978],[-1.335,3.133],[-1.441,3.178],[-2.585,3.206],[-2.724,3.15],[-2.785,3.066],[-2.962,2.316]];
   wall(clear,edge,-.005,windows);
   wall(paint,[[-1.462,2.393],[-1.462,2.497],[-1.321,2.521],[-1.249,2.565],[-1.254,2.978],[-1.188,3.002],[-1.172,2.407]],.007);
   wall(paint,[[-2.782,3.28],[-2.706,3.802],[-2.368,3.954],[-1.065,3.933],[-1.06,3.37]],-.032);
   doorPath(joint,.038,[...edge,edge[0]]);
   doorPath(graphite,.017,[...edge,edge[0]],.032);
   wall(paint,[[-2.983,3.221],[-2.815,3.057],[-2.724,3.15],[-2.585,3.206],[-1.441,3.178],[-1.335,3.133],[-1.254,2.978],[-1.216,3.482],[-2.786,3.443]]);
   wall(joint,[[-1.963,2.401],[-1.914,2.408],[-1.975,3.208],[-2.035,3.208]],.008);
   doorPath(graphite,.007,[[-1.937,2.415],[-1.999,3.208]],.021);
   doorPath(joint,.01,[[-2.882,2.184],[-1.295,2.471],[-1.228,2.522],[-1.211,3.043],[-1.315,3.208],[-1.478,3.251],[-2.72,3.264]]);
   path(joint,.006,[[s*1.228,2.073,-1.262],[s*1.237,1.51,-1.263],[s*1.238,1.216,-1.334],[s*1.23,1.143,-1.439]]);
   path(shade,.018,[[s*1.231,1.295,-1.27],[s*1.234,1.31,-1.821],[s*1.238,1.258,-2.157],[s*1.236,1.136,-2.377]],true);
   path(shade,.014,[[s*1.222,1.727,-1.282],[s*1.234,1.78,-1.438],[s*1.238,1.902,-2.36]],true);
   ell(shell,shade,.017,.071,.111,s*1.228,1.579,-1.781);
   path(black,.019,[[s*1.234,1.572,-1.896],[s*1.253,1.589,-1.865],[s*1.253,1.603,-1.694],[s*1.231,1.6,-1.672]],true);
   line(shell,satin,.007,[s*1.272,1.594,-1.862],[s*1.272,1.606,-1.692]);
   // Narrow A-post runs between the convex windshield and door sash.
   surface(shell,paint,9,12,(u,v)=>{
    const y=2.21+v*1.112,a=skin(s*1.061,y),b=winS(s,-2.975+.23*v,y);
    return [mix(a[0],b[0],sin(u*rad)),y,mix(a[2],b[2],1-cos(rad*u))];
   });
   wall(shade,[[-1.044,1.14],[-.972,3.779],[-.883,3.834],[-.594,3.759],[-.54,1.21]],-.029);
   wall(paint,[[-1.008,1.206],[-.971,3.887],[-.803,3.896],[-.653,3.757],[-.607,1.27]],-.012);
   doorPath(grey,.011,[[-.906,3.85],[-.763,3.765],[-.678,1.39]],0);
   for(let k=0;k<5;k++)doorPath(shade,.009,[[-.941,1.47+k*.021],[-.679,1.494+k*.021]],0);
   // Short wing-mounted camera instead of a conventional mirror glass.
   const pod=group(shell);
   pod.position.set(s*1.18,3.323,-2.83);
   pod.rotation.y=s*.12;
   ell(pod,black,.125,.062,.122,0,0,0);
   ell(pod,paint,.236,.049,.083,s*.145,0,.005);
   ell(pod,graphite,.089,.04,.072,s*.308,-.017,.009);
   ell(pod,joint,.043,.039,.031,s*.313,-.026,.048);
   const source=ell(pod,bowl,.024,.022,.01,s*.313,-.026,.076);
   source.name='FH16 CMS sensor '+s;
   mirrors.push({side:s,source});
   // Roof-level side air vane, clearance lamp, visor intakes.
   wall(black,[[-2.124,3.956],[-1.79,3.624],[-1.054,3.545],[-.757,3.568],[-.888,3.919]],.015);
   wall(grey,[[-2.076,3.951],[-1.811,3.668],[-.842,3.585],[-.918,3.866],[-1.25,3.917]],.026);
 }
 box(shell,paint,2.315,2.693,.085,0,2.518,-.977);
 box(shell,shade,2.219,2.397,.042,0,2.515,-.926);
 for(let k=-4;k<=4;k++)box(shell,paint,.087,1.47,.034,k*.206,2.894,-.891);
 // Windshield, smoked band and front camera / close proximity mirror.
 band(windows,clear,[[2.218,1.076],[3.298,1.076]],48,skin);
 band(windows,smoke,[[3.147,1.075],[3.256,1.075]],48,(x,y)=>skin(x,y,-.004));
 for(const s of sides)path(joint,.022,[skin(s*1.057,2.226),skin(s*1.057,3.312)]);
 band(shell,joint,[[2.228,1.064],[2.283,1.064]],48,(x,y)=>skin(x,y,-.021));
 wrap(paint,[[3.219,1.17,-3.12,.211,-.941],[3.399,1.181,-3.107,.269,-.941],[3.731,1.176,-3.025,.334,-.941],[3.86,1.169,-2.929,.336,-.941],[3.932,1.12,-2.82,.329,-.941],[3.978,1.04,-2.717,.309,-.941],[4.002,.953,-2.557,.278,-.941],[4.008,.878,-2.41,.244,-.941]]);
 box(shell,paint,1.76,.075,1.46,0,3.969,-1.671);
 surface(shell,paint,18,6,(u,v)=>[(u*2-1)*(1.03+.142*v),4.004-.022*v-.028*(2*u-1)**4,-2.47+v*1.56]);
 wrap(graphite,[[3.171,1.166,-3.192,.24,-2.83],[3.192,1.192,-3.199,.247,-2.83],[3.616,1.18,-3.129,.231,-2.83],[3.723,1.156,-3.088,.245,-2.83],[3.757,1.117,-3.071,.246,-2.83]]);
 band(shell,smoke,[[3.2,.525],[3.265,.655],[3.698,.749],[3.732,.69]],36,(x,y)=>roofTop(x,y,-.031));
 band(shell,graphite,[[3.313,.535],[3.339,.585],[3.646,.646],[3.678,.613]],36,(x,y)=>roofTop(x,y,-.046));
 const badge=mat(0xf7f6f0,.15,.36);
 badge.map=canvasMap(512,152,(c,w,h)=>{c.fillStyle='#fafafa';c.font='italic 600 143px Arial';c.textAlign='center';c.fillText('780',w/2,129,481)});
 badge.alphaTest=.5;badge.emissiveMap=badge.map;badge.emissive.set(0xabbfdb);
 band(shell,badge,[[3.407,.322],[3.588,.322]],20,(x,y)=>roofTop(x,y,-.049)).geometry.attributes.uv.array.forEach((x,i,a)=>{if(i%2===0)a[i]=1-x});
 for(const s of sides){
   mesh(shell,badge,new T.PlaneGeometry(.162,.049),s*1.24,1.412,-1.434).rotation.y=s*rad;
   const mk=group(shell,s*.888,3.488,-3.121);
   mk.rotation.set(-.18,-s*.136,0);
   box(mk,grey,.195,.197,.027);
   box(mk,joint,.171,.174,.021,0,0,-.016);
   for(const i of [-1,1])box(mk,running,.021,.114,.019,i*.031,.009,-.037).rotation.z=.08;
   line(shell,joint,.007,[s*.743,3.21,-3.155],[s*.819,3.697,-3.077]);
   ell(shell,trim,.064,.037,.108,s*.811,3.949,-2.673);
   line(shell,black,.007,[s*.811,3.957,-2.669],[s*.837,4.208,-2.595]);
   line(shell,graphite,.017,[s*.823,3.97,-2.598],[s*.824,3.987,-1.242]);
 }
 path(black,.02,[[.737,3.203,-3.144],[.753,3.148,-3.306],[.674,3.108,-3.488]],true);
 const blind=group(shell,.677,3.108,-3.452);blind.rotation.x=-.34;
 ell(blind,black,.199,.053,.095);ell(blind,bowl,.178,.038,.078,0,-.033,0);
 // Wipers run in windshield-space. Position vertices directly each update,
 // so contact is maintained through the curved portions near the posts.
 const blades=[];
 for(const x of [-.203,.789]){
   const root=group(body),shaft=group(root);
   line(shaft,graphite,.011,[0,0,0],[-.177,.085,0]);
   line(shaft,black,.009,[-.177,.085,0],[-.413,.081,0]);
   box(shaft,black,.084,.026,.023,-.421,.081,0);
   box(shaft,rubber,.872,.021,.013,-.416,.077,.017);
   for(let i=-1;i<2;i++)line(shaft,trim,.004,[-.416,.081,0],[-.416+i*.334,.077,.015]);
   ell(shell,trim,.038,.029,.035,...skin(x,2.259,-.04));
   pack(shaft);
   for(const part of shaft.children){
     const p=part.geometry.attributes.position,orig=p.array.slice(),n=part.geometry.attributes.normal,norm=n.array.slice();
     part.frustumCulled=false;
     blades.push(t=>{
       const sa=sin(t*1.345),ca=cos(t*1.345);
       for(let i=0,k=0;i<p.count;i++,k+=3){
        const X=x+orig[k]*ca+orig[k+1]*sa,Y=2.259-orig[k]*sa+orig[k+1]*ca;
        p.setXYZ(i,...skin(X,Y,-.04+orig[k+2]));
        n.setXYZ(i,norm[k]*ca+norm[k+1]*sa,-norm[k]*sa+norm[k+1]*ca,norm[k+2]);
       }
       p.needsUpdate=n.needsUpdate=true
     });
   }
 }
 pack(shell);pack(windows);pack(lenses);
 for(const a of [...windows.children,...lenses.children]){a.castShadow=false;a.renderOrder=1}
 for(const part of shell.children)if(part.isMesh&&part.material===badge)part.castShadow=false;
 // The dash attaches its actual monitor surfaces to this descriptor; the
 // shell retains the outside camera anchor used by the render-to-texture pass.
 screens.set(body,mirrors);
 let sweep=0,last=-1;
 function update({view=0,dt=0,env={}}={}){
   windows.visible=view!==1;
   running.emissiveIntensity=env.lights?2.82:.48;
   marker.emissiveIntensity=env.lights?1.85:.14;badge.emissiveIntensity=env.lights?.63:.07;
   const rain=env.rain||0;
   if(rain>.065||sweep>0){sweep+=dt*(.535+rain*.56);if(sweep>=1)sweep=rain>.065?sweep%1:0}
   body.userData.s20Sweep=sweep;
   if(last!==sweep){last=sweep;for(const blade of blades)blade(.5-.5*cos(2*PI*sweep))}
 }
 update();return {mirrors,update};
}
