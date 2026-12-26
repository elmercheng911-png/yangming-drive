// Static road vehicles only. All local rigs face -Z, Y is up, in metres.
// One instanced draw per body family in a district. Reuse shapes across blocks.
import * as T from '../vendor/three.module.min.js';
import {networkFleet,supported} from './districtFleet.js';
import {mobile} from '../mobile.js';
import {streetSpot,streetBatch,fleetCoat} from './cityLane.js';
const {sin,cos,PI}=Math,K=[-1,1],V=T.Vector3,cache=new Map();
const enamel=-1,black=0x181b21,trim=0x31363b,glass=0x243847,alloy=0xc1c5c7,lens=0xe9f5ff,red=0xb01419,amber=0xdd7717,ivory=0xe1dfd4;
const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.76,metalness:.2});
mat.onBeforeCompile=s=>{
 const vars='varying vec3 base26, response26;\n';
 s.vertexShader=vars+'attribute vec3 tint26, surface26;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n base26=tint26; response26=surface26;');
 s.fragmentShader=vars+s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  diffuseColor.rgb=base26*mix(vec3(1.),diffuseColor.rgb,response26.z);
  if(response26.x<.136){
   vec3 v=normalize(vViewPosition);
   vec3 n=normalize(vNormal);
   vec3 R=inverseTransformDirection(reflect(-v,n),viewMatrix);
   float sky=smoothstep(-.09,.42,R.y);
   diffuseColor.rgb+=mix(vec3(.002,.007,.005),vec3(.09,.125,.162),sky)*(.32+.68*pow(1.-abs(dot(v,n)),2.));
  }`).replace('#include <roughnessmap_fragment>','float roughnessFactor=response26.x;')
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=response26.y;');
};
function build(kind,far=false){
 const close=kind.startsWith('z-');
 if(close)kind=kind.slice(2);
 const pos=[],colors=[],surface=[],idx=[],color=new T.Color();
 function v(p,c){
  const at=pos.length/3;
  pos.push(...p);color.setHex(c===enamel?0xffffff:c);colors.push(color.r,color.g,color.b);
  surface.push(...(c===enamel?[.245,.32,1]:c===glass?[.105,.15,0]:c===alloy?[.255,.75,0]:
   c===lens||c===red||c===amber?[.15,.14,0]:c===black||c===trim?[.82,.021,0]:[.414,.16,0]));
  return at;
 }
 function quad(a,b,c,d,t){const i=v(a,t);v(b,t);v(c,t);v(d,t);idx.push(i,i+1,i+2,i,i+2,i+3)}
 function box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const a=new T.Euler(rx,ry,rz,'YXZ');
  const p=Array.from({length:8},(_,i)=>new V((i&1?1:-1)*w/2,(i&2?1:-1)*h/2,(i&4?1:-1)*d/2).applyEuler(a).add(new V(x,y,z)).toArray());
  for(const f of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])quad(...f.map(i=>p[i]),c);
 }
 function oval(c,x,y,z,w,h,d,angle=0){
  const N=far?6:mobile?8:12,M=far?3:mobile?4:7;
  let prev;
  for(let k=0;k<=M;k++){
   const q=(k/M-.5)*PI;
   const ring=Array.from({length:N},(_,j)=>{
    const t=j*2*PI/N,l=w*.5*cos(q)*cos(t),r=d*.5*cos(q)*sin(t);
    return v([x+l*cos(angle)+r*sin(angle),y+h*.5*sin(q),z+r*cos(angle)-l*sin(angle)],c);
   });
   if(prev)for(let j=0;j<N;j++){const a=(j+1)%N;idx.push(prev[j],ring[j],ring[a],prev[j],ring[a],prev[a])}
   prev=ring;
  }
 }
 // A section is height, half width, nose, stern, corner radius and finish.
 function panels(rows,cap=true){
  let prev;
  for(const [y,w,a,b,r,c=enamel] of rows){
   const pts=[];
   for(let i=0;i<4;i++){
    const x=i===0||i===3?w-r:r-w,z=i<2?a+r:b-r;
    const steps=far?1:close?5:3;
    for(let j=0;j<=steps;j++){
     const ang=PI*.5*(i+j/steps);
     pts.push([x+r*cos(ang),y,z-r*sin(ang)]);
    }
   }
   if(prev){
    const one=prev.map(p=>v(p,c)),two=pts.map(p=>v(p,c));
    for(let i=0;i<pts.length;i++){
     const j=(i+1)%pts.length;idx.push(one[i],one[j],two[j],one[i],two[j],two[i]);
    }
   }
   prev=pts;
  }
  if(cap){
   const c=rows.at(-1)[5]??enamel;
   const a=prev.map(p=>v(p,c));for(let i=1;i<a.length-1;i++)idx.push(a[0],a[i],a[i+1]);
  }
 }
 function wheel(x,y,z,r,w,spokes=6,bus=false){
  const n=far?12:mobile?16:28;
  function circle(dx,R,c){
   return Array.from({length:n},(_,i)=>v([x+dx,y+R*cos(i*2*PI/n),z+R*sin(i*2*PI/n)],c));
  }
  function skin(a,b){
   for(let i=0;i<n;i++){const j=(i+1)%n;idx.push(a[i],a[j],b[j],a[i],b[j],b[i])}
  }
  if(far){
   skin(circle(-w*.455,r,black),circle(w*.455,r,black));
   for(const side of x?[Math.sign(x)]:K){
    const d=w*.455*side,inner=circle(d,r*.62,black);
    skin(circle(d,r,black),inner);
    const hub=circle(d,r*.62,alloy),center=v([x+d,y,z],trim);
    for(let i=0;i<n;i++)idx.push(center,hub[i],hub[(i+1)%n]);
   }
   return;
  }
  let prev;
  for(const [l,R] of [[-.5,.63],[-.48,.85],[-.34,.973],[-.24,1],[.24,1],[.34,.973],[.48,.85],[.5,.63]]){
   const ring=circle(w*l,r*R,black);if(prev)skin(prev,ring);prev=ring;
  }
  for(const side of x?[Math.sign(x)]:K){
   const d=w*.52*side,X=x+d;
   skin(circle(d,r*.656,alloy),circle(d,r*.562,alloy));
   const inner=circle(d*.961,r*.575,trim),center=v([x+d*.961,y,z],trim);
   for(let i=0;i<n;i++)idx.push(center,inner[i],inner[(i+1)%n]);
   const hub=circle(d*1.12,r*(bus?.425:.173),alloy),centre=v([x+d*1.12,y,z],alloy);
   for(let i=0;i<n;i++)idx.push(centre,hub[i],hub[(i+1)%n]);
   for(let j=0;j<spokes;j++){
    const t=2*PI*j/spokes;
    const point=(l,a)=>[X+.004*side,y+l*r*cos(t+a),z+l*r*sin(t+a)];
    quad(point(.1,-.38),point(.62,-.005),point(.62,.145),point(.1,.38),alloy);
    if(!mobile&&bus)box(trim,X+.022*side,y+r*.291*cos(t),z+r*.291*sin(t),.019,.047,.047);
   }
  }
 }
 function arch(x,y,z,R,s,c=trim){
  const q=(t,d)=>[s*x,y+(R+d)*Math.sin(t),z+(R+d)*Math.cos(t)];
  for(let j=0;j<12;j++){const t=j*PI/12,a=t+PI/12;quad(q(t,0),q(a,0),q(a,.034),q(t,.034),c)}
 }
 function plate(y,z){box(black,0,y,z,.401,.171,.028);box(ivory,0,y,z+Math.sign(z)*.018,.368,.139,.012)}
 function saloon(){
  const wagon=kind==='estate'||kind==='qHatch',taxi=kind.includes('Taxi'),hualien=kind==='hTaxi',coast=kind.startsWith('c'),q=kind.startsWith('q');
  const L=hualien?2.205:coast?2.066:q?2.131:2.105,W=coast?.822:q?.895:.904,H=wagon?(q?1.625:1.583):hualien?1.504:q?1.477:1.448;
  const A=hualien?1.42:coast?1.32:q?1.36:1.33,R=coast?.308:q?.334:.326;
  const glassEnd=wagon?L-.213:L-(q?.572:hualien?.439:coast?.699:.639), roofEnd=wagon?L-.492:q?.943:hualien?.834:coast?.62:.777,tail=wagon?.985:.932;
  box(black,0,.285,0,W*1.58,.267,L*1.79);
  // Keep a real opening under the wings. The side skirts end at the tyre wells.
  panels([[.265,W-.169,-L+.139,L-.119,.19],[.346,W-.118,-L+.049,L-.06,.151,trim],[.542,W-.112,-L+.026,L-.038,.154],[.681,W-.035,-L+.018,L-.017,.204]],false);
  for(const end of K){
   const slice=(y,w,l,b,c=enamel)=>[y,w,end<0?-L+l:L-b,end>0?L-l:-L+b,.162,c];
   panels([slice(.223,W-.136,.106,.455),slice(.291,W-.086,.036,.453,trim),slice(.376,W-.046,.004,.446),slice(.557,W-.026,.016,.419),slice(.708,W-.019,.03,.396)]);
  }
  panels([[.676,W-.035,-L+.018,L-.017,.204],[.756,W,-L+.041,L-.041,.216],[.808,W-.009,-L+.108,L-.075,.218],[.862,W-.033,-L+.39,L-.118,.177],[tail,W-.061,-1.218,glassEnd,.17]]);
  panels([[tail,W-.064,-1.202,glassEnd-.004,.147],[H-.121,W-.155,-.645,roofEnd+.083,.19,glass],[H-.069,W-.187,-.559,roofEnd,.206,glass],[H-.022,W-.267,-.495,roofEnd-.047,.205],[H,W-.454,-.392,roofEnd-.135,.22]]);
  for(const s of K){
   box(enamel,(W-.07)*s,.493,0,.106,.398,2*(A-R-.027));
   box(trim,(W-.081)*s,.265,0,.138,.09,2*(A-R-.016));
   box(enamel,(W-.025)*s,.338,0,.036,.065,2*(A-R-.032));
   box(enamel,(W-.025)*s,.661,0,.041,.064,2*(A-R+.109));
   for(const e of K){
    const x=s*(W-.013),a=e*A;
    for(let j=0;j<12;j++){
     const p=t=>[x,R+(R+.042)*sin(t),a+(R+.042)*cos(t)];
     const l=p(j*PI/12),r=p((j+1)*PI/12);
     quad(l,r,[x,.745,r[2]],[x,.745,l[2]],enamel);
    }
   }
   for(const end of K){
    wheel((W-.086)*s,R,end*A,R,.184,wagon?7:5);
    arch(W-.013,R,A*end,R+.018,s,wagon?black:enamel);
    box(trim,s*(W-.017),.798,.654*end,.039,.044,.179);
    box(alloy,s*(W-.011),.806,.654*end,.041,.017,.159);
   }
   // B / C pillars and tapering window rails follow the rake of the glass.
   const pillar=(z,t,w,c)=>{
    const p=(b,f)=>[(W-(b?.166:.056))*s,b?H-.062:tail-.007,(b?t:z)+f*w*.5];
    quad(p(0,-1),p(0,1),p(1,1),p(1,-1),c);
   };
   pillar(.127,.139,.096,black);
   if(wagon)pillar(.996,.939,.079,trim);
   pillar(-1.121,-.527,.123,enamel);pillar(glassEnd-.122,roofEnd-.1,.178,enamel);
   box(alloy,s*(W-.055),tail,.5*(glassEnd-1.283),.025,.026,glassEnd+1.01);
   box(black,s*(W-.019),.993,-.856,.169,.064,.109);
   oval(enamel,s*(W+.043),1.052,-.832,.232,.134,.168,-s*.28);
   oval(glass,s*(W+.046),1.043,-.778,.192,.086,.057,-s*.28);
   if(wagon){
    box(alloy,s*(W-.364),H+.017,.5*(roofEnd-.38),.048,.049,roofEnd+.206);
    for(const e of [-.177,roofEnd-.234])box(trim,s*(W-.364),H-.022,e,.056,.093,.152);
   }
   const f=-L;
   const beamX=W-.239;
   oval(trim,s*beamX,.717,f+.104,.482,.176,.244,-s*.27);
   oval(alloy,s*beamX,.721,f+.058,.418,.133,.156,-s*.25);
   oval(glass,s*(beamX-.064),.711,f-.027,.134,.093,.041);
   oval(lens,s*(beamX-.066),.718,f-.044,.084,.063,.021);
   box(lens,s*beamX,.757,f+.011,.321,.022,.051,0,-s*.216);
   oval(amber,s*(W-.103),.708,f+.049,.058,.067,.058);
   box(black,s*(W-.248),.416,f+.043,.28,.102,.043,0,s*.169);
   box(lens,s*(W-.242),.43,f+.016,.145,.025,.035);
   oval(red,s*(W-.223),.739,L-.091,wagon?.354:.471,wagon?.221:.167,.228,s*.242);
   box(lens,s*(W-.214),.736,L+.013,.174,.027,.032,0,s*.196);
   if(wagon)oval(red,s*(W-.148),.932,L-.193,.153,.431,.204);
   box(red,s*(W-.238),.391,L-.038,.239,.043,.042);
   box(black,s*(W-.054),.542,.116,.022,.336,.012);
  }
  box(black,0,.522,-L+.011,.914,.308,.073);
  for(let i=0;i<4;i++)box(i===3?alloy:trim,0,.417+i*.068,-L-.031,.886,.016,.021);
  plate(.504,-L-.05);plate(.548,L+.002);box(alloy,0,.677,L+.007,1.071,.028,.018);
  if(wagon)box(enamel,0,H-.056,roofEnd+.058,1.34,.05,.202);
  if(taxi){
   box(black,0,H+.018,.048,.524,.052,.219);
   box(0xffecaa,0,H+.101,.048,.475,.141,.193);
   for(const s of K)for(let j=-2;j<=2;j++)box(0x813b23,.072*j,H+.103,.048+s*.098,.042,.043,.008);
  }
 }
 function truck(){
  // Cab-over one-ton pickup. Corrugated bed is open, with separate tailgate, tie posts and cab guard.
  const cab=0x204a7a;
  box(black,0,.405,0,1.348,.283,3.89);
  for(const s of K)for(const z of [-1.303,1.302])wheel(s*.691,.302,z,.302,.191,5);
  panels([[.391,.71,-2.046,-.439,.13],[.61,.795,-2.082,-.401,.106],[1.092,.813,-2.014,-.409,.11],[1.2,.809,-1.964,-.412,.107],[1.789,.761,-1.803,-.463,.114,glass],[1.859,.759,-1.778,-.469,.114],[1.927,.669,-1.716,-.526,.114]]);
  box(cab,0,.68,.8,1.614,.126,2.511);
  for(let i=-8;i<=8;i++)box(0x4d5c66,i*.09,.759,.804,.047,.034,2.413);
  for(const s of K){
   const x=s*.793;
   box(enamel,x,.956,.794,.068,.422,2.457);
   for(const z of [-.382,.778,1.991])box(cab,x*1.052,.946,z,.061,.451,.068);
   box(alloy,x*1.044,.663,.808,.047,.047,2.365);
   box(enamel,s*.695,1.441,-.316,.051,.755,.061);
   box(enamel,s*.774,1.471,-.583,.094,.676,.179);
   box(enamel,s*.749,1.481,-1.868,.084,.691,.085,-.255);
   box(trim,x,1.47,-1.61,.044,.583,.032);
   box(black,x,1.017,-.793,.074,.05,.171);
   box(black,s*.914,1.456,-1.768,.186,.294,.099);
   box(glass,s*.914,1.46,-1.714,.156,.247,.018);
   box(trim,s*.837,1.298,-1.761,.267,.042,.054);
   box(lens,s*.587,.84,-2.05,.314,.258,.078,-.114);
   box(amber,s*.599,.651,-2.079,.289,.059,.043);
   box(red,s*.618,.575,2.084,.312,.172,.078);
   box(amber,s*.697,.568,2.13,.108,.097,.028);
   for(const z of [-1.303,1.302])arch(.816,.306,z,.312,s);
   for(const z of [-1.704,-.618])box(cab,x*1.021,.855,z,.03,.635,.017);
  }
  box(enamel,0,1.793,-.318,1.46,.055,.062);
  for(let i=0;i<2;i++)box(enamel,0,1.306+i*.226,-.313,1.41,.028,.045);
  box(enamel,0,.942,2.039,1.62,.433,.075);
  for(let i=0;i<3;i++)box(cab,0,.817+i*.119,2.079,1.439,.02,.025);
  box(black,0,.465,-2.064,1.586,.164,.121);
  box(trim,0,.826,-2.055,.809,.27,.033);
  for(let i=0;i<4;i++)box(alloy,0,.735+i*.06,-2.077,.766,.016,.02);
  plate(.481,-2.13);plate(.578,2.087);
 }
 function cityScooter(){
  const n=Number(kind.at(-1)),retro=n===1,sport=n===2,big=n===3;
  const R=[.232,.217,.241,.231][n],A=[.635,.611,.642,.647][n],p=retro?.041:sport?-.014:0;
  for(const s of K)wheel(0,R,A*s,R,sport?.133:.117,[7,9,5,6][n]);
  function stay(c,a,b,w){
   const u=new V(...a),v=new V(...b),dir=v.clone().sub(u),len=dir.length(),q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize());
   let prev;
   for(const y of [0,len]){
    const row=Array.from({length:9},(_,j)=>new V(w*.5*cos(j*PI*.25),y,w*.5*sin(j*PI*.25)).applyQuaternion(q).add(u).toArray());
    if(prev)for(let i=0;i<8;i++)quad(prev[i],prev[i+1],row[i+1],row[i],c);
    prev=row;
   }
  }
  // Centre tunnel, foot boards, apron, saddle and a rising wing above the tyre.
  panels([[.178,.107,-.387,.337,.088],[.236,.169,-.439,.396,.112,black],[.282,.191,-.432,.364,.109,trim],[.302,.171,-.386,.271,.102,black]]);
  panels([[.24,.123,-.479,-.301,.08],[.32,.172,-.552,-.289,.082],[.471,.196,-.596,-.318,.092],[.596,.193,-.607,-.345,.107],[.712,.198,-.584,-.363,.099],[.787,.177,-.527,-.358,.078],[.829,.121,-.508,-.363,.065]]);
  panels([[.268,.109,-.022,.318,.098],[.342,.15,.007,.397,.106,trim],[.454,.183,.013,.553,.127],[.538,.215,.011,.712,.144],[.601,.222,-.011,.817,.15],[.68,.216,.014,.851,.141],[.729,.196,.044,.769,.127],[.752,.173,.063,.753,.11,black]]);
  panels([[.697,.181,.026,.755,.128],[.739,.194,.014,.791,.126,black],[.785,.188,.041,.769,.137,0x2b2a29],[.805,.137,.092,.742,.129,0x34302e]]);
  oval(0x302d2c,0,.799,.541,.384,.099,.49);
  oval(black,0,.447,-.417,.281,.294,.28);
  oval(enamel,0,.469,-.635,.189,.113,.443);
  if(retro){
   oval(enamel,0,.871,-.424,.461,.152,.191);
   oval(alloy,0,.949,-.442,.199,.202,.171);
   oval(lens,0,.947,-.506,.17,.174,.093);
  }else{
   panels([[.803,.111,-.492,-.356,.063],[.876,.195,-.552,-.305,.093],[.92,.224,-.602,-.294,.121],[.97,.177,-.573,-.316,.111],[1.008,.123,-.495,-.35,.061]]);
   oval(lens,0,.926,-.568,.311,.094,.086);
  }
  oval(black,0,.951,-.33,.229,.074,.159);
  oval(0x687c80,0,.973,-.312,.17,.046,.116);
  for(const s of K){
   const x=s*.083;
   stay(alloy,[x,R,-A],[x,.553,-.497],.042);
   stay(trim,[x,R,-A],[x,.36,-.562],.056);
   stay(black,[s*.109,.266,.629],[s*.136,.532,.496],.04);
   for(let j=0;j<7;j++)oval(sport?red:alloy,s*(.114+.0029*j),.327+j*.022,.603-j*.012,.056,.012,.054);
   oval(amber,s*.163,.655,-.561,.041,.138,.061,s*.343);
   stay(black,[s*.158,.912,-.414],[s*.346,.915,-.368],.035);
   stay(trim,[s*.241,.914,-.391],[s*.328,.916,-.372],.043);
   stay(alloy,[s*.185,.923,-.438],[s*.31,.909,-.442],.012);
   oval(alloy,s*.312,.909,-.442,.023,.022,.022);
   stay(black,[s*.175,.932,-.393],[s*.263,1.081,-.411],.013);
   stay(retro?alloy:black,[s*.263,1.081,-.411],[s*.318,1.104,-.415],.014);
   oval(retro?alloy:black,s*.335,1.12,-.416,.132,retro?.124:.088,.055,-s*.271);
   oval(0x9baeb3,s*.335,1.12,-.399,.108,retro?.101:.067,.032,-s*.271);
   stay(trim,[s*.157,.212,-.339],[s*.16,.2,.247],.035);
   stay(alloy,[s*.17,.282,-.29],[s*.174,.27,.126],.014);
   for(let j=0;j<5;j++)box(trim,s*(.168-.019*j),.305,-.198,.009,.013,.243);
   // passenger grab rail, folding foot peg and kick stand
   stay(retro?alloy:trim,[s*.189,.681,.469],[s*.21,.789,.674],.032);
   stay(retro?alloy:trim,[s*.21,.789,.674],[s*.145,.787,.845],.03);
   stay(alloy,[s*.177,.357,.174],[s*.218,.331,.316],.028);
   stay(black,[s*.092,.233,.242],[s*.104,.012,.338],.023);
   stay(black,[s*.112,.012,.364],[s*.112,.012,.322],.025);
   stay(trim,[s*.2,.563,.258],[s*.207,.624,.597],.021);
   stay(alloy,[s*.211,.585,.247],[s*.219,.636,.551],.013);
  }
  stay(trim,[-.144,.785,.846],[.144,.785,.846],.033);
  // Cast transmission case on the left, silencer and a separate heat shield on the right.
  oval(0x484945,-.123,.25,.394,.141,.172,.593);
  oval(0x3c4041,-.129,.249,.609,.115,.164,.173);
  oval(alloy,-.174,.255,.252,.046,.132,.135);
  for(let i=0;i<5;i++)box(trim,-.197,.248+.014*i,.246,.009,.005,.076);
  oval(0x565453,-.174,.246,.448,.03,.07,.231);
  stay(0x383839,[.136,.192,.23],[.155,.291,.533],.043);
  oval(black,.159,.303,.601,.17,.161,.508);
  oval(alloy,.225,.321,.584,.05,.103,.361);
  oval(black,.162,.315,.834,.088,.077,.041);
  box(trim,0,.504,.826,.181,.267,.067,.29);
  box(black,0,.518,.872,.253,.147,.027,.243);
  box(ivory,0,.518,.891,.237,.127,.019,.243);
  for(let j=0;j<7;j++){
   const x=(j-3)*.027;
   if(j===3)box(black,x,.514,.904,.019,.005,.005,.243);
   else{
    const digit=(n+j)%4;
    for(let k=0;k<3;k++)if(k!==1||digit!==0)box(black,x,.492+.023*k,.898+.006*k,.015,.006,.004,.243);
    box(black,x+.007,.515,.904,.004,.046,.005,.243);
    if(digit!==1)box(black,x-.007,.515,.904,.004,.046,.005,.243);
   }
  }
  oval(0x77161a,0,.668,.833,.33,.129,.094);
  oval(red,0,.678,.865,.248,.076,.044);
  for(let j=0;j<3;j++)box(0xd93326,0,.661+.014*j,.887,.152,.006,.009);
  for(const s of K)oval(amber,s*.147,.652,.842,.062,.047,.069);
  if(big){
   panels([[.834,.165,.594,.906,.087],[.879,.217,.54,.939,.13,black],[1.011,.242,.51,.97,.125,trim],[1.05,.227,.539,.954,.105,black],[1.107,.16,.623,.901,.089,trim]]);
   box(red,0,.994,.974,.311,.053,.018);
   box(alloy,0,.949,.964,.056,.028,.014);
  }else if(retro){
   oval(ivory,0,.956,.287,.308,.321,.352);
   oval(0x2e414b,0,.962,.163,.296,.164,.135);
   box(black,0,.845,.257,.254,.036,.176);
  }else if(sport){
   panels([[.943,.198,-.545,-.473,.024],[1.102,.15,-.614,-.568,.014,glass],[1.129,.098,-.611,-.57,.013,glass]]);
  }
 }
 function twoWheeler(){
  const town=kind==='scooter',z=town?.635:.607,R=town?.235:.22;
  for(const s of K)wheel(0,R,z*s,R,.124,5);
  panels([[.249,.135,-.383,.734,.121],[.311,.176,-.418,.701,.123,black],[.36,.188,-.427,.427,.127,trim]]);
  panels([[.345,.173,.019,.461,.111],[.55,.221,-.033,.767,.154],[.673,.244,.035,.869,.161],[.738,.218,.08,.798,.157]]);
  panels([[.719,.207,.055,.803,.145],[.785,.227,.027,.837,.17,black],[.833,.176,.078,.807,.162,black]]);
  panels([[.345,.129,-.56,-.298,.093],[.552,.212,-.615,-.308,.123],[.748,.221,-.563,-.325,.113],[.833,.139,-.517,-.354,.06]]);
  panels([[.817,.129,-.519,-.352,.08],[.919,.239,-.56,-.285,.108],[1.004,.226,-.571,-.299,.099],[1.053,.158,-.485,-.327,.067]]);
  panels([[.421,.086,-.806,-.458,.075],[.469,.096,-.821,-.442,.078],[.507,.071,-.741,-.501,.066]]);
  oval(enamel,0,.941,-.445,.509,.244,.321);
  oval(trim,0,.965,-.565,.376,.172,.143);
  oval(lens,0,.962,-.596,.312,.118,.087);
  oval(glass,0,.988,-.31,.235,.079,.102);
  box(black,0,.94,-.368,.709,.043,.051);
  box(black,0,.56,.814,.194,.277,.053,.22);
  box(ivory,0,.556,.865,.236,.131,.026,.22);
  box(red,0,.681,.86,.284,.086,.041);
  for(const s of K){
   box(alloy,s*.087,.361,-z+.069,.038,.363,.055,.345);
   box(black,s*.284,1.055,-.403,.016,.245,.019,0,0,-s*.463);
   oval(trim,s*.336,1.172,-.403,.153,.1,.064,-s*.26);
   oval(glass,s*.337,1.178,-.382,.132,.076,.036,-s*.26);
   box(lens,s*.158,.631,-.569,.054,.156,.029,.16,0,-s*.25);
   box(amber,s*.184,.665,.794,.074,.039,.058);
   box(alloy,s*.29,.906,-.435,.116,.014,.037,0,s*.14);
   box(black,s*.093,.1434,.223,.037,.297,.035,-.406);
   box(trim,s*.194,.632,.412,.065,.045,.421,-.125);
   box(black,s*.162,.365,-.141,.037,.018,.31);
  }
  box(trim,-.131,.298,.444,.152,.187,.626,-.025);
  box(black,.169,.311,.559,.142,.148,.499,-.219);
  box(alloy,.239,.338,.576,.031,.079,.33,-.219);
  if(kind==='sBox'){
   box(black,0,.845,.835,.4,.044,.389);
   panels([[.849,.214,.603,1.032,.102],[1.047,.249,.57,1.072,.105,trim],[1.164,.205,.603,1.029,.104,black]]);
   box(red,0,1.004,1.068,.303,.061,.03);
  }else if(kind==='sHelmet'){
   oval(ivory,0,.979,.308,.328,.327,.371);
   oval(glass,0,.989,.214,.314,.186,.217);
  }
 }
 function bus(){
  const city=kind==='citybus',tri=kind==='coach3',H=city?3.206:tri?3.317:3.413,L=city?5.918:tri?5.727:5.899,W=city?1.25:1.223;
  const low=city?1.44:1.697,belt=city?0xb34c3c:tri?ivory:0x216459;
  const axles=city?[-3.35,3.88]:tri?[-3.57,2.59,3.82]:[-3.694,3.721],R=city?.478:.516;
  panels([[.274,W-.107,-L+.083,L-.086,.225],[.503,W-.021,-L,L,.192],[low,W,-L+.057,L-.034,.192],[H-.244,W-.032,-L+.187,L-.076,.194,glass],[H-.104,W-.044,-L+.236,L-.092,.203],[H,W-.192,-L+.338,L-.204,.228]]);
  box(trim,0,.261,0,1.931,.13,L*1.803);
  box(ivory,0,H+.121,.384,1.95,.252,4.38);
  for(const s of K){
   for(const z of axles){
    wheel(s*(W-.059),R,z,R,.247,9,true);
    arch(W+.008,R,z,R+.027,s);
   }
   box(belt,s*W,low-.197,0,.035,city?.409:.215,2*L-.467);
   box(trim,s*(W-.011),.42,0,.044,.099,2*L-.341);
   const num=city?8:7,step=(2*L-.71)/num;
   for(let j=0;j<num;j++){
    const z=-L+.35+j*step,door=city&&s===1&&(j===0||j===4);
    const bot=door?.318:low;
    box(black,s*(W-.006),.5*(bot+H-.219),z,.051,H-.219-bot,.084);
    if(door){
     box(black,s*(W+.027),1.574,z+.5*step,.053,2.583,step-.049);
     for(const u of [.251,.749])box(glass,s*(W+.06),1.618,z+step*u,.031,2.296,step*.43);
    }else{
     box(0x384f5b,s*(W-.008),H-.548,z+.5*step,.021,.43,step-.094);
     box(black,s*W,H-.783,z+.5*step,.036,.045,step-.088);
     box(trim,s*W,.992,z,.019,.873,.022);
     box(alloy,s*W,1.14,z+.226,.038,.049,.161);
    }
   }
   box(black,s*1.347,2.737,-L+.051,.327,.056,.081,0,0,-s*.162);
   box(trim,s*1.435,2.494,-L-.029,.212,.489,.141);
   box(glass,s*1.435,2.482,-L+.043,.174,.439,.018);
   box(black,s*.909,.75,-L+.019,.503,.332,.102,0,s*.217);
   for(let j=0;j<2;j++)box(lens,s*(.813+j*.196),.723,-L-.053+.041*j,.167,.111,.041);
   box(amber,s*.956,.858,-L-.036,.285,.038,.032);
   for(let i=0;i<4;i++)box(i===1?amber:i===2?lens:red,s*1.036,1.269-.174*i,L-.012,.171,.125,.074);
   box(black,s*.474,1.637,-L+.002,.732,.036,.037,0,0,.219);
   for(let j=-2;j<=2;j++)box(amber,s*W,.521,j*2.4,.037,.048,.094);
  }
  box(glass,0,2.068,-L+.059,2.156,1.685,.079,-.09);
  box(black,0,H-.491,-L+.074,1.956,.387,.053,-.09);
  box(trim,0,.808,-L+.004,1.139,.388,.085);
  for(let i=0;i<4;i++)box(alloy,0,.671+.085*i,-L-.043,1.044,.019,.02);
  box(glass,0,2.327,L-.042,2.122,1.052,.097);
  for(let i=0;i<9;i++)box(trim,0,.72+i*.072,L-.008,1.668,.033,.047);
  plate(.412,-L-.029);plate(.515,L+.024);
  if(close){
   // Gasketed rear window, cooling vents, deck seals and marker lamps.
   for(const s of K){
    box(black,s*1.087,2.314,L-.024,.035,1.093,.038);
    box(alloy,s*1.13,.99,L-.055,.019,1.619,.028);
    box(black,s*(W+.007),low-.45,0,.023,.041,L*1.971);
    box(black,s*.83,1.331,L-.003,.018,.681,.023);
    for(let j=0;j<4;j++){
     const z=-L*.54+j*L*.364;
     box(0x626669,s*(W+.015),.774,z,.017,.58,.012);
     box(alloy,s*(W+.022),.845,z+.088,.028,.032,.13);
    }
    for(let j=0;j<3;j++)box(amber,s*(.77+j*.125),H-.22,L-.034,.077,.056,.037);
    for(let j=0;j<5;j++)box(trim,s*.758,2.584-j*.13,-L-.042,.014,.101,.046);
    box(black,s*.715,.437,L-.015,.38,.111,.043);
    box(red,s*.715,.437,L+.011,.34,.059,.021);
   }
   box(black,0,1.794,L-.019,2.229,.066,.057);
   box(red,0,2.801,L-.012,.606,.05,.041);
   for(let j=0;j<6;j++)box(trim,0,1.906+j*.122,L-.004,2.05,.007,.015);
   box(trim,0,.301,L-.009,W*1.705,.076,.071);
   for(let j=-4;j<=4;j++)box(j%2?red:ivory,j*.173,.517,L+.02,.144,.037,.032);
  }
 }
 if(kind.startsWith('scooter')&&close)cityScooter();
 else if(kind==='truck')truck();
 else if(['citybus','coach2','coach3'].includes(kind))bus();
 else if(['scooter','cScooter','sBox','sHelmet'].includes(kind))twoWheeler();
 else saloon();
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('tint26',new T.Float32BufferAttribute(colors,3));
 geo.setAttribute('surface26',new T.Float32BufferAttribute(surface,3));
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox();
 return geo;
}
export function fleet(group,museum=false){
 const lists=new Map(),lod=[];
 let sequence=0;
 const civic=networkFleet(group);
 function park(kind,matrix,color,flip=false){
  const m=matrix.clone();
  if(flip)m.multiply(new T.Matrix4().makeRotationY(PI));
  const street=museum&&streetSpot(m,kind,sequence);
  if(street)sequence++;
  if(supported(kind)){civic.park(kind,m,color,!!street);return !!street}
  if(street)kind=street;
  if(!lists.has(kind))lists.set(kind,[]);
  lists.get(kind).push([m,color]);
  return !!street;
 }
 function finish(levels=false){
  civic.finish();
  for(const [id,entries] of lists){
   if(streetBatch(id,entries,group,lod))continue;
   if(!cache.has(id))cache.set(id,build(id));
   const m=new T.InstancedMesh(cache.get(id),id.startsWith("z-")?fleetCoat:mat,entries.length),tone=new T.Color();
   m.name='交通 · '+id;
   entries.forEach(([mx,c],i)=>{m.setMatrixAt(i,mx);m.setColorAt(i,tone.setHex(c))});
   m.castShadow=!mobile;m.receiveShadow=true;m.computeBoundingSphere();group.add(m);
   if(levels){
    const key='low-'+id;
    if(!cache.has(key))cache.set(key,build(id,true));
    m.computeBoundingBox();
    lod.push([m,m.geometry,cache.get(key)]);
   }
  }
  lists.clear();
 }
 function update(cam){
  // District LOD runs once after all streaming updates in main.js.
  for(const [m,full,simplified] of lod){
   const far=m.boundingBox.distanceToPoint(cam.position)>(mobile?52:96)+(m.geometry===full?5:0);
   m.geometry=far?simplified:full;
  }
 }
 return {park,finish,update,dispose:civic.dispose};
}

