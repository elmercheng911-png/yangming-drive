// Counter staff. All dimensions below are in metres relative to the feet.
// Kept in the district surface batch so a stall needs no extra materials.
import {Vector3 as V} from '../vendor/three.module.min.js';

export function vendor(d,x,y,z,yaw,seed){
 const n=Math.abs(seed|0),female=n%2===0,cap=n%4!==0,mask=n%5!==3;
 const w=(female?.925:1.014)*(1+.035*Math.sin(n*1.1));
 const h=(female?.948:1.016)+.024*Math.sin(n*4.7);
 const cos=Math.cos(yaw),sin=Math.sin(yaw),turn=.153*Math.cos(n*2.1);
 const skin=[0xbf8a69,0xd49e79,0xc68e6b,0xc59271,0xdba785][n%5];
 const hair=[0x242120,0x322924,0x39322f,0x242423,0x47352a][n%5];
 const shirt=[0xdbcdb8,0x334456,0x975547,0x696b5d,0x764043,0xb4b7af][n%6];
 const bib=[0x484e56,0x96362e,0x344944,0x603e37,0x81332b,0x273e4e,0x634d46][n%7];
 const hat=[0x333e48,0x7d3030,0xc6bda8,0x343a36,0x272b31][n%5];
 const pants=n%3?0x313339:0x42423d,shoe=0x282726,glove=n%3===0?0xcccab6:skin;
 const world=v=>new V(x+cos*w*v.x+sin*v.z,y+h*v.y,z-sin*w*v.x+cos*v.z);
 const vec=(a,b,c)=>new V(a,b,c);
 const quad=(a,b,c,e,col)=>d.tile(world(a),world(b),world(c),world(e),col);
 const line=(a,b,r,col)=>d.rod(col,world(a),world(b),r,'rib');
 const ring=(i,N)=>i*2*Math.PI/N;
 // Stacked elliptical sections for clothing, skull and shoes.
 function connect(A,B,c){
  for(let i=0;i<A.length;i++){
   const j=(i+1)%A.length;
   quad(A[i],A[j],B[j],B[i],c);
  }
 }
 function shell(c,N,layers,tf=v=>v){
  let last;
  for(const [a,b,f,rx,rz,tone] of layers){
   const row=Array.from({length:N},(_,i)=>tf(vec(a+rx*Math.cos(ring(i,N)),b,f+rz*Math.sin(ring(i,N)))));
   if(last)connect(last,row,tone??c);
   last=row;
  }
  return last;
 }
 // A continuous sleeve and arm, including the bend at the elbow.
 function limb(N,layers){
  let prev;
  for(let j=0;j<layers.length;j++){
   const [p,r,tone]=layers[j],a=layers[Math.max(j-1,0)][0],b=layers[Math.min(j+1,layers.length-1)][0];
   const dir=b.clone().sub(a).normalize();
   const u=vec(1,0,0).cross(dir).normalize(),v=dir.clone().cross(u);
   const row=Array.from({length:N},(_,i)=>p.clone().addScaledVector(u,r*Math.cos(ring(i,N))).addScaledVector(v,r*Math.sin(ring(i,N))));
   if(prev)connect(prev,row,tone);
   prev=row;
  }
 }
 const k=n%3===0?-1:1,shift=k*.024,lean=.065+.025*(1+Math.sin(n));
 for(const s of [-1,1]){
  const a=s*.123,f=s*k*.069;
  shell(pants,6,[[a,.068,f,.047,.053],[a,.146,f,.063,.071],[a,.373,f*.7,.071,.073],
    [s*.104,.5,f*.7+.028,.076,.081],[s*.093+shift,.762,.009,.086,.098],[s*.083+shift,.877,0,.084,.111]]);
  shell(shoe,8,[[a,0,f+.048,.057,.125],[a,.025,f+.048,.059,.128,0x534f49],
    [a,.067,f+.049,.055,.118],[a,.099,f,.044,.071]]);
 }
 const torso=(a,b,f)=>vec(shift+a,b,f+Math.max(0,b-.85)*lean*1.97);
 shell(shirt,12,[[0,.766,0,.171,.116],[0,.832,0,.183,.12],[0,.986,0,.16,.112],
  [0,1.096,0,.164,.119],[0,1.229,0,.186,.13],[0,1.337,0,.21,.115],
  [0,1.383,0,.195,.1],[0,1.413,0,.145,.076],[0,1.434,0,.075,.062]],p=>torso(p.x,p.y,p.z));
 shell(skin,8,[[shift,1.384,lean,.071,.065],[shift,1.455,lean+.024,.064,.065],
  [shift,1.517,lean+.055,.071,.072]]);
 // Apron follows the rib cage and hangs away from the thighs at the hem.
 let prev;
 for(const [b,a,f] of [[.58,.196,.171],[.615,.188,.165],[.864,.177,.138],[1,.164,.128],
   [1.043,.158,.133],[1.147,.137,.145],[1.239,.125,.146],[1.32,.104,.133]]){
  const row=Array.from({length:9},(_,i)=>{
   const u=i/4-1;
   return torso(a*u,b,f-(b<1.05?.072:.026)*u*u+.005*Math.cos(i*2.25));
  });
  if(prev)for(let j=0;j<8;j++)quad(prev[j],prev[j+1],row[j+1],row[j],bib);
  prev=row;
 }
 quad(torso(-.071,.848,.152),torso(.079,.848,.152),torso(.079,.959,.148),torso(-.071,.959,.148),bib);
 line(torso(-.07,.959,.149),torso(.079,.959,.149),.005,0xb49a7f);
 for(const s of [-1,1]){
  const a=s*.089;
  quad(torso(a-.014,1.316,.119),torso(a+.014,1.316,.119),torso(a+.014,1.426,.035),torso(a-.014,1.426,.035),bib);
  const high=s===k,reach=high?.435+.04*Math.sin(n):.351+.036*Math.cos(n);
  const wrist=vec(shift+s*(high?.095:.167),high?1.088+.035*Math.sin(n):1.042+.019*Math.cos(n),reach+lean);
  const elbow=vec(shift+s*(high?.261:.236),1.076+(high?.044:-.025),lean+.12);
  limb(8,[
   [torso(s*.133,1.344,0),.06,shirt],[torso(s*.181,1.332,.016),.078,shirt],
   [torso(s*.212,1.302,.041),.075,shirt],[elbow.clone().lerp(torso(s*.206,1.315,.01),.43),.064,shirt],
   [elbow.clone().lerp(torso(s*.206,1.315,.01),.33),.067,shirt],
   [elbow.clone().lerp(torso(s*.206,1.315,.01),.31),.048,shirt],[elbow,.046,skin],
   [elbow.clone().lerp(wrist,.28),.048,skin],[elbow.clone().lerp(wrist,.84),.031,skin],
   [wrist,.027,glove],[wrist.clone().add(vec(-s*.026,-.013,.053)),.036,glove],
   [wrist.clone().add(vec(-s*.058,-.044,.091)),.024,glove],
   [wrist.clone().add(vec(-s*.06,-.061,.088)),.004,glove]
  ]);
  const t=wrist.clone().add(vec(-s*.04,-.013,.033));
  d.rod(glove,world(t),world(t.add(vec(-s*.032,-.028,.009))),.023);
 }
 // Look down towards the hands, with a small independent turn of the head.
 const tilt=.278+.153*(1+Math.cos(n*2.78)),ct=Math.cos(tilt),st=Math.sin(tilt);
 const head=p=>{
  const b=p.y*ct-p.z*st,f=p.z*ct+p.y*st;
  return vec(shift+p.x*Math.cos(turn)+f*Math.sin(turn),1.553+b,lean+.079+f*Math.cos(turn)-p.x*Math.sin(turn));
 };
 const H=(a,b,f)=>head(vec(a,b,f));
 shell(skin,12,[[0,-.116,.05,.025,.033],[0,-.091,.025,.061,.067],[0,-.034,.008,.077,.092],
  [0,.023,.004,.078,.089],[0,.081,0,.074,.076],[0,.109,0,.048,.048],[0,.115,0,.004,.005]],head);
 shell(hair,10,[[0,-.068,-.056,.066,.032],[0,-.006,-.051,.085,.055],[0,.053,-.012,.086,.089],
  [0,.099,-.01,.068,.075],[0,.126,-.014,.037,.045],[0,.132,-.017,.006,.007]],head);
 if(female)shell(hair,8,[[0,-.062,-.133,.018,.018],[0,-.024,-.131,.056,.05],[0,.011,-.128,.052,.047],[0,.034,-.115,.021,.018]],head);
 for(const s of [-1,1]){
  shell(skin,6,[[s*.077,-.046,.002,.006,.007],[s*.078,-.017,0,.014,.019],[s*.076,.008,.001,.007,.011]],head);
  line(H(s*.013,.018,.096),H(s*.049,.022,.077),.008,hair);
  line(H(s*.018,.001,.098),H(s*.044,.004,.085),.004,0x573c34);
  if(mask){
   const cloth=n%2?0xbad0cf:0xd9d7ca;
   quad(H(0,-.009,.12),H(s*.071,-.022,.055),H(s*.062,-.074,.049),H(0,-.069,.118),cloth);
   quad(H(0,-.069,.118),H(s*.062,-.074,.049),H(s*.028,-.111,.078),H(0,-.116,.089),0xb4bdb8);
   for(const b of [-.032,-.049])line(H(0,b,.121),H(s*.066,b-.009,.057),.003,0x9caead);
   for(const b of [-.023,-.068])line(H(s*.068,b,.054),H(s*.085,-.005,-.003),.003,0xd4d0c0);
  }
 }
 if(!mask){
  shell(skin,6,[[0,-.046,.092,.014,.012],[0,-.036,.097,.014,.021],[0,.006,.088,.006,.007]],head);
  line(H(-.018,-.065,.096),H(.018,-.065,.096),.004,0x884b3c);
 }
 if(cap){
  shell(hat,12,[[0,.044,0,.091,.106],[0,.072,-.004,.09,.106],[0,.121,-.011,.07,.082],
   [0,.143,-.011,.038,.044],[0,.149,-.011,.005,.005]],head);
  for(let i=-4;i<4;i++){
   const bill=(j,r)=>H(.021*j,.057-.021*(j/4)**2-.017*r,.047+r*(.13-.054*(j/4)**2));
   quad(bill(i,0),bill(i+1,0),bill(i+1,1),bill(i,1),hat);
  }
 }
}
