// Actros L ProCabin Giga. Reference: https://www.mercedes-benz-trucks.com/int/en/trucks/actros-l.html
// Exterior images actrosL_01, actrosL_exterieur_03. OEM shell 2.500 x 2.395 m.
// Sections, door outlines and lighting optics interpreted from the photographs.
// Carried on the game's common 3.75 m wheelbase. No logo or imported textures.
import * as T from '../vendor/three.module.min.js';
const {PI,cos,sin,abs,sqrt,min,max}=Math;
const sat=x=>min(1,max(x,0)),smooth=x=>sat(x)**2*(3-2*sat(x));
const mix=(x,y,t)=>x+(y-x)*t;
export function roundPart(H,g,m,w,h,d,r,x,y,z,n=1){
 const p=new T.BoxGeometry(1,1,1,2*n+1,2*n+1,2*n+1),P=p.attributes.position,N=p.attributes.normal;
 const normal=new T.Vector3(),f=t=>Math.sign(t)*sat((abs(t)*(2*n+1)-1)/(2*n));
 r=min(r,.498*min(w,h,d));
 for(let i=0;i<P.count;i++){
  const X=P.getX(i)*2,Y=P.getY(i)*2,Z=P.getZ(i)*2;
  normal.set(f(X),f(Y),f(Z)).normalize();
  P.setXYZ(i,Math.sign(X)*(w/2-r)+normal.x*r,Math.sign(Y)*(h/2-r)+normal.y*r,Math.sign(Z)*(d/2-r)+normal.z*r);
  N.setXYZ(i,normal.x,normal.y,normal.z);
 }
 return H.mesh(g,m,p,x,y,z);
}
export function tractorCab(body,M,H){
 const {group,mesh,mat,line,box,cable,surface,pack,canvasMap}=H;
 const {paint,chrome,head}=M;
 const fixed=group(body),glass=group(body),mirrors=[],arms=[];
 fixed.name='ProCabin Giga | cab, aero fairings & LED modules';
 const tile=(...a)=>roundPart(H,fixed,...a);
 const gap=mat(0x0c0e10,.07,.56),trim=mat(0x20252a,.22,.4),black=mat(0x0e1319,.45,.21);
 const alloy=mat(0x8f969d,.72,.23),nickel=mat(0x454d56,.7,.34),optic=mat(0x40515a,.53,.105);
 const amber=mat(0xf7a14c,.13,.22),strip=mat(0xe0f2ff,.21,.165),glassMat=mat(0x809da7,.32,.088);
 amber.emissive.setHex(0xfd7417);strip.emissive.setHex(0xc9eaff);
 Object.assign(glassMat,{transparent:true,opacity:.31,depthWrite:false,envMapIntensity:1.74});
 const honey=mat(0xffffff,.295,.55);
 honey.map=canvasMap(256,128,(c,w,h)=>{
  c.fillStyle='#0b0d0f';c.fillRect(0,0,w,h);
  for(let j=-1;j<=2;j++)for(let i=-1;i<=2;i++){
   const x=i*128+(j&1)*64,y=j*64;
   c.fillStyle='#30353a';c.beginPath();c.moveTo(x-60,y);c.lineTo(x,y-54);c.lineTo(x+60,y);c.lineTo(x,y+54);c.fill();
   c.fillStyle='#0d0f11';c.beginPath();c.moveTo(x-49,y);c.lineTo(x,y-44);c.lineTo(x+49,y);c.lineTo(x,y+44);c.fill();
   c.fillStyle='#50565c';c.fillRect(x-44,y-9,88,14);c.fillStyle='#767a80';c.fillRect(x-44,y-10,88,2);
  }
 });
 honey.map.wrapS=honey.map.wrapT=T.RepeatWrapping;honey.bumpMap=honey.map;honey.bumpScale=.001;
 const rib=(m,r,p)=>cable(fixed,m,r,p,false);
 const path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
 // A radiused face and recessed corners blend from the front into the doors.
 const curve=x=>.045*x*x+.225*(1-sqrt(max(0,1-(max(0,abs(x)-1.025)/.225)**2)));
 const F=(x,y,k=0)=>[x,y,-3.34+curve(x)+k];
 const sheet=(m,n,j,fn,g=fixed)=>surface(g,m,n,j,fn);
 function fascia(m,width,low,high,k=0,n=60){
  const a=sheet(m,n,3,(u,v)=>{
   const x=(1-2*u)*width;
   return F(x,mix(typeof low==='function'?low(x):low,typeof high==='function'?high(x):high,v),k);
  });
  if(m===honey){
   const {uv,position}=a.geometry.attributes;
   for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/.119,position.getY(i)/.064);
  }
 }
 const vent=(x,a,b,c,d)=>mix(d,c,smooth((abs(x)-a)/(b-a)));
 const high=x=>vent(x,.405,.78,.997,1.23),low=x=>vent(x,.435,.735,.32,.565);
 fascia(paint,1.25,.207,2.113,.041,100);
 fascia(black,1.25,.213,.276,.008);
 fascia(paint,1.25,.271,low,.002);
 fascia(trim,1.248,.83,1.082,.01);
 fascia(black,.808,.34,.77,-.002);
 fascia(honey,.798,low,x=>.809-.053*x*x,-.006,82);
 fascia(black,.747,x=>vent(x,.47,.689,.947,.842),high,-.001);
 fascia(honey,.742,x=>vent(x,.467,.686,.943,1.038),high,-.004);
 fascia(paint,1.25,high,x=>2.147+.055*x*x,.001,100);
 fascia(black,1.25,x=>vent(x,.47,.689,.947,.842),x=>vent(x,.465,.682,.994,1.034),.002);
 fascia(paint,1.25,.814,x=>vent(x,.47,.689,.947,.842),.001);
 for(let j=0;j<5;j++)fascia(nickel,.502-.012*j,.865+.032*j,.875+.032*j,-.007,18);
 for(let j=0;j<3;j++)fascia(trim,.57-.033*j,.388+j*.062,.406+j*.062,-.009);
 rib(paint,.018,path(42,u=>F(1.54*u-.77,low(1.54*u-.77),-.013)));
 rib(alloy,.007,path(42,u=>F(1.71*u-.855,.821-.025*(2*u-1)**2,-.013)));
 tile(black,.256,.107,.048,.016,0,.477,-3.369);
 tile(nickel,.139,.072,.022,.009,0,.475,-3.394);
 tile(gap,.539,.125,.036,.013,0,.335,-3.359);
 mesh(fixed,M.plate,new T.PlaneGeometry(.505,.105),0,.335,-3.38).rotation.y=PI;
 for(const s of [-1,1])for(const y of [.394,.615,.785,1.115])for(const x of [.284,.443]){
  mesh(fixed,alloy,new T.CircleGeometry(.007,8),...F(s*x,y,-.018)).rotation.y=PI;
 }
 // Side corner steps and wheel-arch break. The wheel well is open geometry.
 for(const s of [-1,1]){
  const arc=(t,r,x)=>[s*x,.523+r*sin(t*PI),-1.875+r*cos(t*PI)];
  sheet(gap,34,1,(u,v)=>arc(u,.612,.82+v*.425));
  sheet(trim,34,1,(u,v)=>arc(u,.609+.046*v,1.252-.015*v));
  sheet(paint,34,3,(u,v)=>arc(u,.642+.076*v,1.239+.02*sin(v*PI)));
  sheet(paint,52,3,(u,v)=>{
   const z=-3.045+u*2.09;
   return [s*1.25,mix(.52+sqrt(max(0,.676**2-(z+1.875)**2)),2.16,v),z];
  });
  tile(paint,.312,.79,.53,.053,s*1.09,.621,-2.792);
  tile(paint,.105,.688,.197,.021,s*1.187,.616,-3.036);
  tile(paint,.279,.433,.264,.026,s*1.105,.509,-1.115);
  for(let k=0;k<2;k++){
   let y=.454+k*.238,z=-2.791;
   tile(gap,.037,.194,.433,.018,s*1.249,y,z);
   tile(trim,.032,.152,.369,.014,s*1.255,y,z);
   for(let j=-1;j<=1;j++)box(fixed,nickel,.018,.156,.008,s*1.273,y,z+.108*j).rotation.x=.23;
   tile(alloy,.055,.02,.412,.007,s*1.258,y-.087,z);
   for(let j=0;j<14;j++)box(fixed,trim,.041,.005,.008,s*1.263,y-.074,z-.188+.028*j);
  }
  tile(amber,.021,.115,.043,.007,s*1.281,.7,-2.987);
  rib(gap,.006,[[s*1.253,1.333,-1.896],[s*1.253,1.339,-1.02],[s*1.253,1.385,-.992],[s*1.253,1.98,-.992],[s*1.253,2.005,-1.02],[s*1.253,2.005,-1.82],[s*1.253,1.98,-1.86],[s*1.253,1.34,-1.86]]);
  tile(alloy,.016,.021,.107,.006,s*1.26,1.401,-1.363);
  rib(gap,.005,[[s*1.25,3.242,-1.873],[s*1.25,1.322,-1.873],[s*1.25,1.34,-3.044],F(s*1.246,1.321,-.006),F(s*1.244,2.218,-.004)]);
  tile(gap,.031,.114,.211,.015,s*1.256,1.468,-2.025);
  tile(trim,.041,.04,.179,.014,s*1.275,1.468,-2.025);
  tile(nickel,.01,.009,.141,.004,s*1.297,1.482,-2.012);
  const lamp=(x,y,k=-.028)=>F(s*x,y,k);
  // Single continuous C-shaped LED signature surrounding two reflectors & three lower optics.
  const outline=[[.733,.765],[.802,.8],[.989,.794],[1.067,.781],[1.121,.759],[1.168,.712],[1.19,.618],[1.199,.448],[1.182,.367],[1.15,.332],[1.09,.321],[.801,.323],[.733,.361]];
  outline.push(outline[0]);const edge=outline.map(([x,y])=>lamp(x,y));
  sheet(black,outline.length-1,1,(u,v,i)=>v?edge[i]:lamp(.907,.535));
  rib(black,.019,edge);
  const tracer=[[.744,.782],[.955,.783],[1.054,.767],[1.118,.743],[1.162,.688],[1.18,.588],[1.18,.433],[1.159,.376],[1.096,.351],[.804,.345]].map(([x,y])=>lamp(x,y,-.048));
  cable(fixed,alloy,.013,tracer,true);cable(fixed,strip,.008,tracer.map(([x,y,z])=>[x,y,z-.009]),true);
  for(const [y,n,w,ht] of [[.699,1,.166,.059],[.605,1,.194,.084],[.516,3,.06,.065]]){
   for(let j=0;j<n;j++){
    const x=.996+(j-(n-1)/2)*(w+.011);
    const opticTile=(m,W,h,d,r,dz)=>{const o=tile(m,W,h,d,r,...lamp(x,y,dz));o.rotation.y=-s*(.078+max(0,x-1.014)*3.1);return o};
    opticTile(alloy,w+.015,ht+.013,.022,.01,-.045);
    opticTile(optic,w,ht,.012,.005,-.059);
    for(let k=0;k<(n===1?6:2);k++){
     const xx=x+w*((k+.5)/(n===1?6:2)-.5);
     const bowl=mesh(fixed,chrome,new T.SphereGeometry(1,10,6),...lamp(xx,y,-.066));
     bowl.scale.set(.014,ht*.427,.012);
     tile(head,.013,ht*.573,.008,.003,...lamp(xx,y,-.078));
    }
   }
  }
  sheet(glassMat,outline.length-1,1,(u,v,i)=>v?lamp(...outline[i],-.063):lamp(.951,.561,-.117));
 }
 // Windscreen, corner air guides and independent side panes.
 const wind=(x,v,k=0)=>[x,2.122+.054*x*x+1.101*v,-3.298+.213*v+.096*x*x+.014*x**12+k];
 const door=(u,v)=>[1.248,-3.022+.198*v+u*(1.124-.198*v)];
 sheet(glassMat,48,8,(u,v)=>wind(1.135-2.27*u,v),glass);
 for(const [a,b] of [[0,.055],[.903,1]])sheet(black,44,1,(u,v)=>wind(1.142-2.284*u,mix(a,b,v),-.005));
 for(const s of [-1,1]){
  sheet(paint,8,8,(u,v)=>{
   const p=wind(1.104,v);
   return [s*mix(p[0],1.25,sin(u*PI/2)),mix(p[1],2.155+v*1.12,u),mix(p[2],door(0,v)[1],1-cos(u*PI/2))];
  });
  rib(gap,.011,path(10,t=>wind(s*1.106,t,-.009)));
  rib(paint,.025,path(8,t=>wind(s*1.118,t,-.012)));
  const rise=t=>2.119+.041*t*t,side=(u,v,x=1.247)=>[s*x,mix(rise(u),3.247,v),door(u,v)[1]];
  sheet(glassMat,16,2,(u,v)=>side(u,v),glass);
  for(const [a,b] of [[0,.077],[.966,1]])sheet(paint,18,2,(u,v)=>side(u,mix(a,b,v),1.248));
  for(const u of [0,1])sheet(paint,2,4,(a,v)=>side(u+(1-2*u)*a*.056,v,1.25));
  for(const v of [.08,.97])rib(black,.015,path(14,t=>side(.05+.896*t,v,1.251)));
  for(const u of [.05,.95])rib(black,.018,path(5,t=>side(u,.088+.87*t,1.25)));
  tile(paint,.087,1.18,.944,.023,s*1.203,2.685,-1.419);
  tile(trim,.111,.063,1.917,.023,s*1.198,3.248,-1.916);
  tile(trim,.091,.115,.313,.029,s*1.238,3.098,-2.768);
  // MirrorCam outboard head carries the camera. Screens sit on inboard A-pillars.
  const px=s*1.472,pz=-2.875;
  tile(black,.392,.067,.185,.033,s*1.37,3.218,pz,2).rotation.z=.112*s;
  tile(paint,.382,.028,.18,.013,s*1.37,3.248,pz,2).rotation.z=.112*s;
  tile(black,.109,.078,.165,.037,px,3.183,pz,2);
  line(fixed,optic,.03,[px,3.183,pz+.057],[px,3.183,pz+.095]);
  const source=group(body,px,3.183,pz+.098);
  const panel=group(body,s*1.049,2.514,s<0?-2.873:-2.848);
  panel.rotation.y=s<0?.433:-1.027;panel.rotation.x=-.064;
  tile(trim,.104,.238,.14,.027,s*1.122,2.525,-2.964);
  roundPart(H,panel,black,.165,.431,.028,.013,0,0,0,2);
  roundPart(H,panel,nickel,.131,.004,.006,.002,0,-.062,.015);
  const main=mesh(panel,M.mirror,new T.PlaneGeometry(.147,.248),0,.067,.016);
  const wide=mesh(panel,M.mirror,new T.PlaneGeometry(.147,.126),0,-.131,.016);
  mirrors.push({side:s,mesh:main,wide,source});
 }
 // Pressed roof stages. Keep an open headroom cavity behind the windscreen.
 const roof=[[3.222,1.248,-3.06,-.945],[3.285,1.242,-3.075,-.945],[3.536,1.233,-3.002,-.958],[3.78,1.222,-2.873,-.959],[3.872,1.196,-2.788,-.969],[3.938,1.141,-2.652,-.998],[3.964,1.033,-2.502,-1.039]];
 sheet(paint,72,roof.length-1,(u,v,i,j)=>{
  const [y,a,z1,z2]=roof[j],theta=u*PI*2;
  const pow=t=>Math.sign(t)*abs(t)**.255;
  return [a*pow(cos(theta)),y,mix(z1,z2,.5+.5*pow(sin(theta)))];
 });
 tile(paint,2.06,.048,1.434,.023,0,3.945,-1.774);
 tile(gap,.758,.009,.607,.004,0,3.975,-1.752);
 tile(optic,.715,.027,.581,.012,0,3.986,-1.752);
 tile(paint,2.468,2.046,.091,.044,0,2.236,-.99);
 for(let i=-8;i<=8;i++)tile(paint,.056,1.779,.061,.025,.131*i,2.222,-.956);
 for(const s of [-1,1]){
  tile(paint,.072,2.289,.731,.029,s*1.21,2.449,-.634);
  tile(paint,.065,.373,.775,.029,s*1.204,3.685,-.717);
  tile(paint,.184,.608,.166,.047,s*1.132,3.523,-1.024);
  tile(trim,.039,.205,.634,.018,s*1.23,3.666,-1.412);
  for(let j=0;j<8;j++)box(fixed,gap,.013,.009,.573,s*1.254,3.59+.021*j,-1.41);
  tile(strip,.123,.027,.043,.013,s*1.04,3.518,-2.842);
  line(fixed,gap,.006,[s*.693,3.86,-2.511],[s*.698,4.122,-2.452]);
  const bracket=group(body,s*.537,2.183,-3.357);
  bracket.rotation.x=.192;
  const arm=group(bracket);
  tile(black,.041,.033,.078,.014,s===-1?-.13:.975,2.183,-3.326);
  line(arm,trim,.009,[0,0,.006],[-.407,.032,.006]);
  box(arm,gap,.732,.019,.018,-.532,.042,.012);
  line(arm,nickel,.004,[-.856,.052,.011],[-.38,.052,.014]);
  pack(arm);arms.push(arm);
 }
 // Two parallel sweep arms park towards the driver's side.
 arms[0].parent.position.x=-.13;arms[1].parent.position.x=.975;
 const visor=(x,y)=>[x,y,-3.233+.078*x*x+.126*x**10+(y-3.231)*.373];
 sheet(black,42,2,(u,v)=>visor((1-2*u)*1.116,3.187+.216*v));
 sheet(nickel,42,2,(u,v)=>visor((1-2*u)*1.116,3.357+.071*v));
 for(let i=-4;i<=4;i++)tile(black,.057,.083,.143,.015,...visor(.222*i,3.253));
 for(const s of [-1,1])for(let k=0;k<4;k++)tile(strip,.087,.022,.043,.01,...visor(s*(.53+.104*k),3.224));
 const word=mat(0xffffff,.26,.295);
 word.map=canvasMap(1024,116,(c,w,h)=>{
  c.fillStyle='#414951';c.fillRect(0,0,w,h);c.fillStyle='#e1e6eb';c.font='600 83px Arial';c.textAlign='center';c.fillText('P R O C A B I N',512,89);
 });
 mesh(fixed,word,new T.PlaneGeometry(.582,.07),0,3.37,-3.213).rotation.y=PI;
 // Flush transponder in place of a manufacturer insignia.
 tile(black,.162,.05,.018,.009,0,2.036,-3.347);
 tile(optic,.078,.021,.009,.004,0,2.035,-3.36);
 tile(black,.242,.106,.061,.025,0,2.222,-3.286);
 line(fixed,optic,.031,[0,2.227,-3.308],[0,2.227,-3.331]);
 box(fixed,gap,2.357,.076,1.935,0,1.56,-2.001);
 pack(fixed);pack(glass);
 for(const obj of [...fixed.children,...glass.children])if(obj.material.transparent)obj.castShadow=false;
 let sweep=0;
 return {mirrors,update({view,dt=0,env={}}){
  glass.visible=view!==1;
  strip.emissiveIntensity=env.lights?2.65:.39;
  amber.emissiveIntensity=env.lights?1.93:.19;
  const rain=env.rain||0;
  if(rain>.065||sweep>0){
   sweep+=dt*(.53+rain*.61);
   if(sweep>=1)sweep=rain>.065?sweep%1:0;
  }
  body.userData.s20Sweep=sweep;
  const arc=.5-.5*cos(2*PI*sweep);
  for(const arm of arms)arm.rotation.z=-.035-1.394*arc;
 }};
}