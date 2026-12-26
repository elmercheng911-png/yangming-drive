// Taiwan XCITING X350 (SK64MA), YR176FA. Profile and section references:
// https://kymco.com.tw/motor/xciting-x350 (2025, 01-brown-gold, views 3/6/9/12).
// This is a metric reconstruction from exterior views, not manufacturer CAD.
// X right, Y forward, Z up. Wheel centres +/- .7815. No decals or image maps.
import * as T from '../vendor/three.module.min.js';
import {part,box,rod,ell,torus,tube,mesh} from '../garage/kit.js';
import {seq,curve,mix,plus,axis,bolt,grid,shell,signed,X,Y,Z,ink,gasket,bright} from '../garage/forms.js';
import {compact} from '../garage/touring26.js';
import {formShield,touringOptics} from '../miyagi/game/touring.js';

const gold=[0xa79985,.54,.316],edge=[0xb7ac97,.46,.33],umber=[0x897967,.52,.39];
const trim=[0x272a30,.13,.485],soft=[0x34363a,.08,.53],dark=[0x151618,.12,.47],jet=[0x0b0c10,.32,.17];
const alu=[0xbac0c2,.67,.262],cast=[0x50565b,.58,.32],lens=[0x65747e,.65,.111],pewter=[0x3d464b,.64,.172];
const vinyl=[0x24272b,.01,.67],grain=[0x37373a,.014,.734],piping=[0x56585a,.046,.55];
const sides=[-1,1],tau=Math.PI*2;
const mm=v=>v.map(q=>q*.001);
const mirror=(s,[x,y,z])=>[s*x,y,z];
function ribbon(rows,m,smooth=true,loop=false){
 const n=rows[0].length,faces=[];
 for(let i=1;i<rows.length;i++)for(let j=0;j<n-(loop?0:1);j++){
  const a=n*(i-1),b=(j+1)%n;
  faces.push([a+j,a+b,a+b+n,a+j+n]);
 }
 mesh(rows.flat(),faces,m,smooth);
}
// Arbitrary die-cut panels with moulded returns. Project onto the dominant
// face plane to triangulate concave air ducts without crossing the rim.
function panel(pts,normal,m,depth=.018,bevel=.002,sides=m){
 const n=pts.length,k=normal.findIndex(v=>v!==0);
 const v=pts.map(p=>new T.Vector2(p[(k+1)%3],p[(k+2)%3]));
 if((T.ShapeUtils.area(v)<0)!==(normal[k]<0)){pts=pts.slice().reverse();v.reverse()}
 const faces=T.ShapeUtils.triangulateShape(v,[]);
 if(normal[k]<0)faces.forEach(f=>f.reverse());
 const mid=pts.reduce((p,q)=>plus(p,q,1/n),[0,0,0]);
 const back=pts.map(p=>plus(p,normal,-depth));
 let front=pts;
 if(bevel>0){
  front=pts.map(p=>mix(p,mid,Math.min(.17,bevel/Math.max(.005,Math.hypot(...plus(p,mid,-1))))));
  ribbon([pts.map(p=>plus(p,normal,-bevel)),front],m,false,true);
 }
 mesh(front,faces,m,true);
 if(depth>0){
  ribbon([back,pts.map(p=>plus(p,normal,-bevel))],sides,false,true);
  mesh(back,faces.map(f=>f.slice().reverse()),sides);
 }
}
const flank=(s,rows,m,d,b,r)=>panel(rows.map(p=>mirror(s,mm(p))),[s,0,0],m,d,b,r);
const small=()=>compact();
// Consecutive 935 mm seat sections measured along the X350 saddle.
// The lumbar pad is part of the front upholstery and rolls up into
// the pillion. Each lateral panel is sewn to the same boundary curve.
function cushion(){
 const rows=curve([
  [-870,18,901,917],[-858,95,872,942],[-833,141,855,953],
  [-790,163,833,958],[-678,181,795,952],[-575,186,766,944],
  [-495,192,737,939],[-462,192,724,936],[-440,191,718,926],
  [-408,190,701,878],[-383,187,691,844],[-342,180,679,824],
  [-271,170,656,808],[-220,161,640,805],[-144,152,617,808],
  [-92,145,597,805],[-62,139,589,799],[-19,130,580,771],
  [25,103,581,730],[58,65,602,665],[65,24,617,635]
 ].map(mm),small()?2:4);
 const suede=[0x36373a,.012,.808],bolster=[0x242427,.011,.643],welt=[0x141517,.02,.62],stitch=[0x696560,.02,.67];
 // Normalised cut through the pan, side bolster and crown. The shoulder
 // gets a separate, slightly raised insert where the two cushions meet.
 const cross=[[0,0],[.64,.02],[.883,.116],[.976,.259],[1,.48],[.992,.648],
  [.961,.762],[.895,.842],[.786,.917],[.627,.958],[.36,.99],[0,1]];
 const pt=(s,[y,w,b,t],i,h=0)=>{
  const [x,z]=cross[i],a=Math.exp(-(((y+.455)/.058)**2));
  return [s*(w*x+h*x),y,b+(t-b)*z+.018*a*x*x*z+.011*Math.exp(-(((y+.21)/.14)**2))*x*x*z+h*z];
 };
 const fold=rows.findIndex(([y])=>y>=-.462);
 for(const s of sides){
  const strip=(a,b,m,l=0,r=rows.length-1)=>{
   const list=rows.slice(l,r+1).map(q=>seq(b-a+1,i=>pt(s,q,a+i)));
   ribbon(s===1?list:list.map(q=>q.reverse()),m);
  };
  strip(0,2,welt);strip(2,6,bolster);strip(6,8,vinyl);
  strip(8,11,grain,0,fold);strip(8,11,suede,fold);
  const trace=(i,d)=>rows.map(q=>pt(s,q,i,d));
  tube(trace(2,.0003),.0024,welt,5);
  tube(trace(6,.0004),.00126,welt,5);
  tube(trace(8,.0006),.0011,bolster,5);
  if(!small()){
   for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],n=Math.ceil((b[0]-a[0])/.007);
    for(let j=0;j<n;j++)tube([j/n,(j+.62)/n].map(t=>{
     const q=mix(a,b,t);return mix(pt(s,q,6,.00083),pt(s,q,7,.00083),.31);
    }),.00052,stitch,4);
   }
  }
  for(const q of [rows[fold],rows.find(r=>r[0]>=-.075)]){
   const points=seq(9,k=>pt(s,q,k+3,.0007));
   tube(points,.00136,bolster,5);
  }
  for(const q of [rows[0],rows.at(-1)])mesh(seq(12,i=>pt(s,q,i)),[seq(12,i=>i)],bolster);
 }
}

// Dark honeycomb behind the two independent cooling slots.
function grille(s,rows,n,k){
 const a=rows.map(p=>mirror(s,mm(p)));
 const at=(u,v,d=0)=>plus(mix(mix(a[0],a[1],u),mix(a[3],a[2],u),v),X,s*d);
 const base=seq(4,i=>at(i===1||i===2?1:0,i>=2?1:0));
 panel(base,[s,0,0],ink,.015,.003);tube(base,.003,dark,7,true);
 if(small())return;
 for(let j=0;j<k;j++)for(let i=0;i<n-(j%2);i++){
  const loop=seq(6,h=>at((i+.5+(j%2)*.5+.55*Math.sin(h*tau/6))/n,(j+.67+.64*Math.cos(h*tau/6))/(k+.34),.0035));
  ribbon([loop,loop.map(p=>plus(p,X,-.004*s))],cast,false,true);
  ribbon([loop,loop.map(p=>mix(p,at((i+.5+(j%2)*.5)/n,(j+.67)/(k+.34),.0035),.21))],trim,false,true);
 }
}
// Cross sections of the X350 centre tunnel. Adjacent parts share the
// actual crease line so that reflected light stays continuous at the joins.
function lowerBody(){
 const rubber=[0x202124,.028,.81],mould=[0x303136,.075,.56],rim=[0x414348,.13,.414],
       shadow=[0x101113,.045,.638],skirt=[0x665e54,.49,.371],gilt=[0xa09382,.5,.32];
 shell([[-345,65,18,310],[-278,149,73,255],[-116,163,82,226],[168,167,81,225],
  [354,149,93,244],[409,131,111,279],[445,91,87,338]].map(mm),dark,.51,22,2);
 shell([[-482,129,41,492],[-304,156,145,469],[-164,142,163,458],
  [-44,126,144,425],[71,113,129,436],[236,119,141,471],[386,148,150,535],[441,153,98,543]].map(mm),trim,.54,24,3);
 box([0,.426,.384],[.244,.037,.266],ink,[-.12,0,0],.008);
 for(let j=0;j<22;j++)box([0,.437+.0015*j,.264+j*.0114],[.236,.013,.0036],mould,[-.18,0,0]);
 for(const x of [-.085,0,.085])box([x,.461,.387],[.006,.008,.246],dark,[-.12,0,0]);
 for(const s of sides){
  const P=a=>a.map(p=>mirror(s,mm(p)));
  // Smooth along the fairing but keep the chamfer crisp across adjacent
  // ribbons. Along is Y forward. Cross-section is listed top to bottom.
  const sweep=(profiles,bands)=>{
   const rings=profiles.map(row=>P(row));
   for(const [a,b,m] of bands){
    const data=rings.map(r=>r.slice(a,b+1));
    ribbon(s>0?data:data.map(r=>r.reverse()),m);
   }
   return rings;
  };
  // Y, inner width, outer width, top of mat, edge fold, underside, base width.
  const rail=[[-250,159,183,309,276,246,145],[-176,145,203,309,272,200,144],
   [-100,140,231,307,268,166,145],[-42,138,242,306,264,151,148],
   [50,134,256,305,258,145,157],[208,137,264,306,248,142,164],
   [266,143,268,310,247,145,170],[301,149,271,320,256,150,172],
   [328,154,274,348,276,161,177],[394,165,281,418,348,231,181],
   [429,188,261,466,394,310,175],[469,194,237,489,427,392,164]];
  const tray=rail.map(([y,i,o,h,k,b,x])=>[
   [i-8,y,h-18],[i,y,h],[o-13,y,h+1],[o-5,y,h],[o-3,y,h-7],
   [o-1,y,h-14],[o+1,y,h-19],[o+1,y,h-22],[o-5,y,h-28],
   [o-9,y,k],[o-25,y,k-10],[x+13,y,b+14],[x,y,b],[99,y,b+10]]);
  const rails=sweep(tray,[[0,4,rubber],[4,6,mould],[6,7,gilt],[7,9,skirt],[9,10,umber],[10,11,trim],[11,13,dark]]);
  tube(rails.map(q=>q[3]),.0023,rim,6);
  // Two tapered creases under the rubber mat follow the return of the
  // lower cowl. Keep the sump inside this skin, behind the heel opening.
  const scuff=[[212,-111,277],[243,43,260],[252,157,248],[243,219,238],[224,266,201],[207,319,177]];
  ribbon(scuff.map(([x,y,h],i)=>P([[x,y,h],[x-3,y+4,h-6],[x-9,y+5,h-[8,12,15,17,12,6][i]]])),skirt);
  tube(P(scuff),.0021,mould,5);
  flank(s,[[242,347,260],[258,371,310],[252,383,312],[238,362,267]],trim,.009,.001);
  // Inlaid, draining rubber floor mats. The grooves follow the kick-up.
  function mat(y,t=0){
   let k=1;while(k<rail.length-1&&y>rail[k][0])k++;
   const a=rail[k-1],b=rail[k];
   const [,wi,wo,z]=mix(a,b,(y-a[0])/(b[0]-a[0]));
   return mirror(s,mm([wi+(wo-wi)*t,y,z+1.4]));
  }
  for(let i=0;i<23;i++){
   const y=-106+i*22;
   const a=mat(y,.28),b=mat(y+7,.53),c=mat(y+16,.842);
   tube([a,b,c],.00265,mould,5);
  }
  tube(seq(22,i=>mat(-133+24*i,.884)),.002,rubber,5);
  // Sidewall below the front of the seat. Three distinct planes meet at
  // the crease and taper into the inset black vents above the rider's feet.
  const belt=[
   [-302,159,645,203,522],[-258,153,637,198,532],[-222,148,625,191,531],
   [-177,144,609,184,521],[-77,132,582,175,497],[-10,122,566,171,482],
   [36,116,561,169,471],[76,107,562,169,461],[135,115,585,171,447],
   [194,132,624,178,433],[251,155,657,185,417],[299,173,677,196,403],
   [347,187,686,206,392],[396,191,672,213,409],[435,186,675,218,445]];
  const sidecut=curve(belt,small()?1:3).map(([y,i,h,o,b])=>{
   const d=h-b,r=Math.min(1,Math.max(0,(y+20)/175));
   return [[i-51,y,h-14],[i-23,y,h-4],[i,y,h],[i+8,y,h-3],[i+(.49-.18*r)*(o-i),y,h-d*.36],
    [o-12,y,b+(1-r)*.49*d+26],[o-5,y,b+23],[o+1,y,b+11],[o+1.6,y,b+4],[o-2,y,b],[o-13,y,b-2]];
  });
  const sections=sweep(sidecut,[[0,2,umber],[2,5,gold],[5,8,gold],[8,9,gilt],[9,10,shadow]]);
  tube(sections.map(q=>q[9]),.00165,dark,5);
  const core=curve([[-405,189,449,352],[-342,197,478,348],[-284,193,509,339],[-222,187,531,310],
   [-134,177,511,304],[-20,166,484,299],[35,164,472,299],[117,159,453,299],[259,160,419,303],
   [341,173,398,328],[393,192,419,379],[442,205,458,424]],small()?1:3);
  sweep(core.map(([y,x,z,k])=>[[x-25,y,z+8],[x,y,z],[x+2,y,z-18],
   [x+2,y,z*.41+k*.59],[x-6,y,k+18],[x-14,y,k],[x-46,y,k-12]]),
   [[0,2,trim],[2,5,mould],[5,6,shadow]]);
  const duct=[[174,36,457],[189,385,380],[178,313,344],[171,80,379]];
  grille(s,duct,small()?10:22,5);
  tube(P([[174,36,457],[171,80,379],[175,207,357],[178,313,344],[189,385,380]]),.0038,trim,6);
  // Cast passenger peg and set-back socket. The hinge is under the nose
  // of the rear side panel and clears the belt housing and exhaust.
  flank(s,[[197,-394,471],[213,-319,461],[222,-220,423],[217,-179,390],[202,-215,332],[188,-376,359]],mould,.05,.008);
  flank(s,[[225,-393,449],[226,-225,410],[229,-208,374],[225,-222,354],[219,-367,393]],shadow,.044,.006);
  flank(s,[[235,-378,441],[234,-233,404],[239,-228,378],[238,-365,408]],alu,.023,.003);
  flank(s,[[242,-373,434],[239,-239,401],[241,-241,394],[241,-368,422]],cast,.009,.0015);
  axis([s*.233,-.356,.421],X,.012,.019,cast,12);bolt([s*.245,-.356,.421],[s,0,0],.006);
  for(let i=0;i<8;i++)tube(P([[241,-337+i*13,403-i*3],[240,-335+i*13,413-i*3]]),.00125,cast,4);
 }
}

function aft(){
 // Stations in mm, measured against the centres of the two axles in
 // KYMCO's side views (03/09); transverse widths from 01, 11 and 12.
 const lite=small(),alloy=[0xcdd0d1,.64,.24],rib=[0x43464b,.18,.41],
  smoke=[0x282930,.53,.147],ruby=[0x970716,.22,.107],claret=[0x52040e,.3,.14],
  guide=[0xd9101a,.19,.15,2],cherry=[0xe51c20,.19,.13,1],red=[0xcd0c19,.16,.235],
  clear=[0xc8c8c3,.46,.14],rear=[0,-1,0];
 const m=rows=>rows.map(mm);
 const back=(pts,mat,d=.013,b=.0015,returnMat=mat)=>panel(m(pts),rear,mat,d,b,returnMat);
 shell(m([[-1017,65,42,809],[-960,127,66,799],[-848,170,79,775],
  [-729,182,90,733],[-566,184,92,690],[-429,175,123,630],
  [-342,164,135,591],[-225,153,92,569],[-69,123,72,546],[35,88,39,543]]),dark,.54,lite?18:28,3);
 for(const s of sides){
  const P=a=>a.map(p=>mirror(s,mm(p)));
  const sidePanel=(pts,mat,d=.017,b=.002,r=mat)=>flank(s,pts,mat,d,b,r);
  // Top swage, inset grille and deep fold down to the pillion heel.
  // The vent sits within its own opening instead of on top of the sheet.
  const a=[205,-514,699],b=[190,-307,655],c=[189,-225,526],d=[217,-346,506],
   e=[207,-664,596],f=[216,-705,748],g=[205,-408,437];
  const duct=[[215,-462,649],[212,-334,648],[214,-268,558],[219,-344,550],[218,-434,588]];
  const [i,j,k,l,n]=duct;
  // Loft the shoulder over the storage bucket. The top press line and
  // bottom return have separate normals, the broad middle is crowned.
  const sections=[
   [f,a,1],[mix(f,e,.064),mix(a,i,.18),4],[mix(f,e,.21),i,8],
   [mix(f,e,.54),n,13],[mix(f,e,.82),l,14],[e,mix(l,d,.46),12],
   [mix(e,g,.45),d,10],[mix(e,g,.86),mix(d,g,.8),3],[g,g,0]
  ];
  const strips=sections.map(([left,right,r],v)=>P(seq(lite?5:9,q=>{
   const t=q/(lite?4:8),p=mix(left,right,t),h=4*t*(1-t);
   p[0]+=r*h;
   p[2]+=h*(v<2?2:v>5?4:7);
   return p;
  })));
  ribbon(strips.slice(0,2),edge,true);
  ribbon(strips.slice(1,7),gold,true);
  ribbon(strips.slice(6),umber,true);
  for(const u of [0,-1]){
   const rim=strips.map(q=>q.at(u));
   ribbon(rim.map(p=>[p,plus(p,X,-s*.045)]),umber,true);
  }
  ribbon(strips[0].map(p=>[p,plus(p,X,-s*.042)]),umber,true);
  tube(strips[1],.00125,edge,5);
  tube(P([g,d]),.0013,umber,5);
  sidePanel([a,b,j,i],gold,.042,.001);
  sidePanel([b,c,k,j],gold,.04,.001);
  sidePanel([k,c,d,l],edge,.026,.001);
  sidePanel([g,d,c,[197,-295,489],[208,-389,427]],umber,.032,.001);
  const lip=P(duct),center=mm([s*213,-372,602]);
  const inner=lip.map(q=>plus(mix(q,center,.102),X,-s*.006));
  const well=inner.map(q=>plus(mix(q,center,.086),X,-s*.006));
  ribbon([lip,inner],edge,false,true);ribbon([inner,well],trim,false,true);
  panel(well,[s,0,0],ink,.015,.001);
  tube(inner,.0021,dark,5,true);
  if(!lite){
   // Clip the four honeycomb rows against the five-sided vent.
   for(let row=0;row<4;row++){
    const z=633-row*21,lo=[-445,-440,-435,-396][row],hi=[-336,-320,-307,-291][row];
    for(let y=lo+11;y<hi-6;y+=22){
     const h=seq(6,q=>mm([s*(205-.03*(z-600)),y+11*Math.sin(tau*q/6),z+11*Math.cos(tau*q/6)]));
     ribbon([h,h.map(v=>plus(v,X,-s*.007))],cast,false,true);
     ribbon([h,h.map(v=>mix(v,mm([s*205,y,z]),.19))],rib,false,true);
    }
   }
  }
  // Side return between the seat bucket and the paint, wrapping around
  // the long, swept graphite insert underneath the rear lamp.
  const rim=[[-906,170,809],[-822,191,790],[-705,216,748],[-514,205,699],[-307,190,655]];
  const fascia=rim.map(([y,x,z])=>P([[x-55,y,z+10],[x-22,y,z+12],[x-4,y,z+8],[x+1,y,z-1],[x+1,y,z-7]]));
  ribbon(fascia,edge,true);tube(fascia.map(v=>v[1]),.0028,gasket,6);
  sidePanel([[188,-893,813],[209,-744,765],[216,-705,748],[207,-664,596],[190,-769,651],[152,-931,724],[95,-1008,770]],rib,.048,.002,trim);
  sidePanel([[187,-890,810],[216,-715,747],[204,-679,618],[176,-841,704],[145,-936,739]],soft,.022,.001);
  sidePanel([[207,-673,600],[203,-579,550],[208,-399,429],[190,-414,415],[185,-791,636],[142,-955,719]],dark,.048,.001);
  sidePanel([[183,-914,823],[194,-830,803],[203,-816,767],[189,-860,753],[171,-921,791]],dark,.018);
  sidePanel([[185,-912,820],[198,-842,804],[204,-819,773],[187,-849,761],[175,-913,793]],cast,.017);
  sidePanel([[201,-814,782],[216,-721,750],[215,-744,720],[207,-783,730]],dark,.016);
  sidePanel([[204,-814,784],[216,-721,753],[218,-743,729],[208,-791,749]],rib,.012);
  tube(P([e,f,a,b,c]),.0019,dark,5);
  // Cast aluminium grab rail: broad hooked forefoot, relieved underside,
  // tapered outer wall and a strut tying the carrier into the seat pan.
  const rail=[[-1138,101,981,29,11],[-1103,136,970,31,19],[-1040,158,953,34,23],
   [-955,182,929,34,28],[-842,208,901,35,32],[-790,215,888,37,36],[-758,218,878,38,42],
   [-733,219,853,39,44],[-699,216,808,40,38],[-670,209,783,40,22],[-652,195,774,34,17]];
  const castRows=rail.map(([y,x,z,w,h])=>P([[x-w,y,z-4],[x-w+4,y,z],[x-6,y,z],[x,y,z-6],[x-1,y,z-h+5],[x-6,y,z-h],[x-w+6,y,z-h],[x-w,y,z-h+6]]));
  ribbon(castRows,alloy,false,true);
  for(const q of [castRows[0],castRows.at(-1)])mesh(q,[seq(8,k=>k)],alloy);
  ribbon(castRows.slice(2,-2).map(q=>[q[5],q[6]].map(p=>plus(p,Z,-.001))),cast);
  sidePanel([[175,-998,930],[187,-914,918],[191,-858,858],[169,-910,870]],alloy,.038,.003);
  sidePanel([[175,-986,926],[190,-931,911],[187,-921,898],[178,-953,906]],cast,.01,.001);
  sidePanel([[188,-871,867],[197,-764,841],[209,-688,773],[186,-896,823]],trim,.049,.002);
  for(const o of [1,2,9])bolt(mix(castRows[o][1],castRows[o][2],.55),Z,.005);
  // Wraparound smoke lenses. Upper and lower guides flare outward from
  // the central stop lamp, forming a much wider X when seen from behind.
  sidePanel([[84,-1031,845],[119,-992,863],[163,-925,848],[187,-859,825],[192,-840,784],[161,-914,731],[124,-973,750],[66,-1026,786]],smoke,.052,.003);
  const skin=P([[71,-1035,850],[102,-1015,846],[151,-949,833],[171,-901,823],[169,-903,809],[111,-1007,826],[74,-1036,823]]);
  panel(skin,[s,0,0],claret,.025,.002);
  const bandRows=[
   [[76,-1042,849],[76,-1042,835]],[[90,-1041,848],[90,-1041,834]],[[100,-1031,846],[100,-1031,832]],
   [[128,-994,840],[128,-994,826]],[[151,-952,832],[151,-952,819]],[[169,-908,823],[169,-908,812]],[[174,-893,817],[174,-893,812]]
  ].map(P);
  ribbon(bandRows,guide,true);ribbon(bandRows.map(([a,b])=>[b,plus(b,Y,.027)]),ruby,false);
  tube(bandRows.map(q=>q[0]),.0024,ruby,6);
  tube(bandRows.map(q=>mix(q[0],q[1],.38)),.0017,cherry,5);
  const under=[
   [[48,-1045,791],[49,-1040,770]],[[74,-1040,788],[78,-1033,764]],
   [[113,-1005,771],[117,-1001,750]],[[145,-956,748],[145,-951,733]],[[163,-921,729],[162,-921,724]]
  ].map(P);
  ribbon(under,guide,true);tube(under.map(q=>q[1]),.0032,claret,6);
  ribbon(under.map(([a,b])=>[b,plus(b,Y,.026)]),claret,false);
  // Mounts for the separate rear indicators and small amber side reflex.
  sidePanel([[76,-1005,669],[117,-1038,668],[123,-1050,656],[103,-1055,647],[65,-1062,632],[57,-981,647]],dark,.032,.003);
  const mount=P([[52,-1046,651],[124,-1053,657]]);
  rod(mount[0],mount[1],.012,gasket,9,.009);
  const lensRings=[[110,653,9,8],[133,657,17,13],[168,658,16,13],[190,656,10,7],[196,656,3,2]].map(([x,z,w,h])=>
    P(seq(10,t=>[x,-1058+Math.sin(t*tau/10)*w,z+Math.cos(t*tau/10)*h])));
  ribbon(lensRings,smoke,true,true);
  const cell=[[[115,662],[115,648]],[[136,668],[136,645]],[[169,668],[169,647]],[[190,660],[190,651]]]
    .map(pair=>P(pair.map(([x,z])=>[x,-1075,z])));
  ribbon(cell,lens,true);
  for(let t=0;t<5;t++){
   const x=s*(.130+.012*t);
   axis([x,-1.076,.657],Y,.0049,.004,clear,7);
   axis([x,-1.079,.657],Y,.0031,.002,t===2?'amber':bright,6);
  }
  sidePanel([[67,-880,733],[78,-1028,698],[63,-1103,663],[55,-1099,635],[61,-941,653],[73,-838,704]],trim,.028,.003);
  box(mm([s*89,-959,677]),mm([22,65,28]),dark,[-.05,0,0],.007);
  box(mm([s*104,-959,677]),mm([12,50,19]),'amber',[-.05,0,0],.005);
 }
 // Tapered, pierced carrier. A pair of open slots remains visible in
 // the high chase view, and the centre step is hollow when seen end on.
 for(const [y,w,dy,z] of [[-1119,231,33,963],[-1034,295,33,941],[-964,306,28,921]]){
  box(mm([0,y,z]),mm([w,dy,17]),alloy,[-.246,0,0],.0055);
 }
 for(const s of sides){
  for(const x of [63,107]){
   box(mm([s*x,-1074,951]),mm([18,88,14]),alu,[-.246,0,0],.004);
  }
  box(mm([s*66,-988,929]),mm([21,65,21]),alloy,[-.24,0,s*.22],.005);
  rod(mm([s*78,-1015,932]),mm([s*43,-977,897]),.009,alu,8);
  rod(mm([s*80,-1008,912]),mm([s*109,-970,867]),.017,cast,8);
 }
 box(mm([0,-978,896]),mm([97,21,16]),alu,null,.005);
 // A recessed centre basket with rise along the two upper light bars.
 const bezel=[[-93,846],[-83,857],[-48,859],[48,859],[83,857],[93,846],[77,794],[58,773],[-58,773],[-77,794]];
 const center=(size,station)=>bezel.map(([x,z])=>[size*x,station+.095*(821-z)*size,821+(z-821)*size]);
 back(center(1.14,-1022),jet,.075,.004);
 back(center(1.05,-1038),claret,.048,.003);
 back(center(1,-1044),guide,.022,.002);
 back(center(.82,-1048),ruby,.017,.0012);
 back(center(.753,-1055),claret,.012,.001);
 for(let j=0;j<3;j++)for(let i=-4;i<=4;i++){
  const x=i*(12+j),z=803+j*14;
  const y=-1055+.095*(821-z);
  const verts=[[x,y-.8,z+7],[x+6.2,y,z],[x,y+.5,z-7],[x-6.2,y,z],[x,y-3.5,z]].map(mm);
  mesh(verts,[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],cherry);
  if(!lite)axis(mm([x,y-3.25,z]),Y,.0021,.002,red,6);
 }
 // Tapered plastic underside and rear splash guard. Keep the inner
 // shoulders clear of the rear tyre at full suspension extension.
 back([[-145,-940,726],[-66,-1029,765],[66,-1029,765],[145,-940,726],[54,-960,693],[-54,-960,693]],soft,.068,.003);
 back([[-110,-983,710],[110,-983,710],[85,-1038,666],[60,-1074,642],[-60,-1074,642],[-85,-1038,666]],trim,.036,.003);
 back([[-88,-1026,751],[88,-1026,751],[50,-1005,708],[-50,-1005,708]],dark,.034,.002);
 const tray=[[-845,703,121],[-960,688,118],[-1064,662,74],[-1082,635,63],[-1089,587,51],[-1120,489,56],[-1178,321,36],[-1194,283,26]].map(mm);
 const guards=tray.map(([y,z,w])=>[[-w,y+.019,z],[-w*.83,y+.002,z+.003],[-w*.62,y,z],[w*.62,y,z],[w*.83,y+.002,z+.003],[w,y+.019,z], [w-.004,y+.026,z-.012],[-w+.004,y+.026,z-.012]]);
 ribbon(guards,trim,false,true);
 mesh(guards.at(-1),[[0,1,2,3,4,5,6,7]],dark);
 box([0,-1.095,.663],[.146,.04,.029],trim,null,.007);
 box([0,-1.115,.66],[.081,.005,.018],clear,null,.002);
 box([0,-1.103,.617],[.106,.023,.043],gasket,[-.25,0,0],.006);
 box([0,-1.117,.621],[.09,.008,.03],ruby,[-.25,0,0],.003);
 if(!lite)for(let i=-8;i<=8;i++)rod([i*.005,-1.124,.609],[i*.005,-1.118,.632],.0008,red,4);
 // Plain, unlettered showroom plate with two captive fixing bolts.
 box([0,-1.118,.505],[.103,.048,.094],trim,[-.374,0,0],.008);
 for(const s of sides)rod([s*.068,-1.123,.532],[s*.039,-1.085,.547],.012,trim,8);
 const mount=(u,v,d)=>mm([u,-1148+v*.365-d*.931,497+v*.931+d*.365]);
 const outline=[[-117,64],[117,64],[122,59],[122,-59],[117,-64],[-117,-64],[-122,-59],[-122,59]];
 const plate=outline.map(([u,v])=>mount(u,v,0));
 panel(plate,rear,[0x212326,.24,.35],.012,.0014,gasket);
 tube(plate,.0013,cast,6,true);
 for(const x of [-68,68]){
  const p=mount(x,48,1),n=[0,-.931,.365];
  axis(p,n,.012,.005,cast,12);bolt(plus(p,n,.005),n,.007);
 }
}

// The central nose runs ahead of the return on the sides. All lamp pieces
// share its press line so the light guides follow the same three-axis taper.
const nose=(x,z)=>.816-.492*(z-.765)-.197*(Math.abs(x)/.25)**1.76;
function headlight(s){
 const point=(x,z,d)=>[s*x*.001,nose(x*.001,z*.001)+d*.001,z*.001];
 // Stations [outboard, lower lip, upper lip]. Each optical element has
 // a crowned face and turned-back edge, including the upper eyebrow.
 function optic(stations,depth,m,bulge=0,back=null){
  const rings=stations.map(([x,lo,hi])=>[
   point(x,lo,depth),point(x,(lo+hi)*.5,depth+bulge),point(x,hi,depth)
  ]);
  ribbon(rings,m);
  if(back!==null)for(const j of [0,2])ribbon(rings.map(r=>[plus(r[j],Y,(back-depth)*.001),r[j]]),m);
  return rings;
 }
 const upper=[[93,873,874],[128,869,936],[143,871,952],[166,899,970],[206,941,997],[244,984,1023],[252,1006,1014]];
 const lower=[[40,776,778],[57,757,803],[99,770,877],[123,782,874],[151,793,867],[184,806,888],[215,852,909],[231,888,921],[248,935,936]];
 optic(upper,3.8,umber,0,-1);
 optic([[99,876,877],[138,873,942],[166,903,965],[206,945,992],[241,983,1015],[249,1005,1011]],6.3,jet,1,3);
 const brow=optic([[104,878,879],[139,877,939],[166,907,961],[206,950,987],[240,986,1009],[245,1005,1007]],8.4,lens,1.8,5);
 optic([[108,882,884],[141,880,933],[162,905,954],[186,932,971],[211,959,985],[238,989,1003],[241,999,1000]],11,'head',1.6,8);
 tube(brow.map(r=>r[2]),.0015,bright,5);
 optic(lower,3.7,jet,1,-1);
 const glass=optic([[45,776,778],[59,763,801],[99,775,872],[119,785,869],[143,796,864],
   [181,811,886],[211,854,905],[226,889,915],[243,930,931]],6.2,lens,1.9,3.5);
 tube(glass.map(r=>r[0]),.0018,alu,6);
 // Faceted silvered reflector behind a continuous lightning guide.
 const refl=[[52,779,780],[65,769,790],[92,778,806],[119,789,824],[149,801,843],
   [179,814,863],[192,832,872],[205,854,880],[215,884,886]];
 optic(refl,8.5,pewter,1.2,6);
 const facet=(row,f,t,d)=>point(row[0],row[1]+(row[2]-row[1])*t,d+f);
 const materials=[cast,bright,lens,[0x9fa8aa,.79,.16],pewter];
 for(let i=1;i<refl.length-1;i++){
  const a=refl[i-1],b=refl[i],c=mix(a,b,.54);
  for(const [lo,hi,dl,dh,m] of [[.04,.18,12,11,bright],[.18,.67,11,10.6,materials[i%5]],[.67,.93,10.6,12.5,alu]]){
   ribbon([a,c,b].map((r,k)=>[facet(r,k===1?2:0,lo,dl),facet(r,k===1?2:0,hi,dh)]),m,false);
  }
  if(!small()){
   tube([facet(b,0,.03,12),facet(b,0,.95,12.6)],.00145,dark,5);
   tube([facet(c,0,.31,13.6),facet(c,0,.71,13.3)],.0021,i%2?'head':bright,5);
  }
 }
 optic([[48,777,779],[62,787,798],[101,812,868],[132,831,862],[160,848,872],
  [199,872,895],[219,886,906],[239,926,927]],11.9,bright,1.4,8);
 optic([[52,780,781],[64,789,797],[102,814,866],[128,830,861],[145,840,854],
  [159,850,867],[195,874,891],[218,889,905],[236,923,924]],13.2,'head',1.5,11);
 tube([[58,784],[102,812],[143,837],[184,863],[213,883]].map(([x,z])=>point(x,z,13.7)),.0015,bright,5);
}

function mask(){
 // Height, half width, back station, nose station and transverse setback.
 // The lower rings wrap under the beak to form the dark wheel opening.
 const sizes=[[.677,.219,.411,.735,.168],[.691,.231,.403,.799,.202],
  [.703,.234,.396,.815,.208],[.722,.235,.39,.821,.21],[.743,.236,.381,.810,.204],
  [.759,.239,.371,.804,.197],[.766,.241,.362],[.809,.25,.362],[.853,.258,.335],
  [.923,.264,.285],[.981,.264,.277],[1.016,.261,.287],[1.04,.251,.323],
  [1.06,.223,.371],[1.071,.175,.421],[1.074,.149,.462]];
 const k=small()?14:24;
 const rings=sizes.map(([z,w,b,f=nose(0,z),drop],i)=>{
  const p=seq(2*k+1,j=>{
   const u=(j-k)/k,x=u*w,ease=Math.abs(u)**4;
   const lift=i<4?[-.135,-.098,-.064,-.037][i]*ease:0;
   return [x,drop?f-drop*Math.abs(u)**1.81:nose(x,z),z+lift];
  });
  // Leave the lower warning strip and the entire 7-inch panel clear.
  const e=p.at(-1);
  for(const [dx,t] of [[1.003,.72],[.999,.41],[.985,.21],[.962,.098],[.918,.033],
    [.84,.006],[.65,.02],[.46,.055],[0,.09],[-.46,.055],[-.65,.02],[-.84,.006],
    [-.918,.033],[-.962,.098],[-.985,.21],[-.999,.41],[-1.003,.72]]){
   const x=w*dx,y=b+t*(e[1]-b);
   const inset=z>.92&&Math.abs(x)<.136?Math.max(y,.516+.69*(z-1.05)):y;
   p.push([x,inset,z+(e[2]-z)*t]);
  }
  return p;
 });
 const L=2*k,rim=r=>[...r.slice(L+12),...r.slice(0,L+6)];
 const arch=rings.slice(0,6).map(rim),join=Math.round(.075*k)+5;
 ribbon(arch.map(r=>r.slice(join,-join)),trim);
 ribbon(arch.map(r=>r.slice(0,join+1)),gold);
 ribbon(arch.map(r=>r.slice(-join-1)),gold);
 ribbon(rings.slice(5).map(rim),gold);
 ribbon(rings.map(r=>r.slice(L+5,L+13)),dark);
 // The arch soffit follows the wheel crown all the way back to the forks.
 const bottom=rings[0],back=[bottom[0],...bottom.slice(L+1).reverse(),bottom[L]];
 ribbon(bottom.slice(0,L+1).map((p,i)=>{
  const f=i/L*(back.length-1),j=Math.min(back.length-2,Math.floor(f));
  const q=mix(back[j],back[j+1],f-j);
  return [p,mix(p,q,.5),q];
 }),dark);
 const r=rings.at(-1);
 mesh([...r,[0,.524,1.076]],r.map((_,j)=>[j,(j+1)%r.length,r.length]),trim);
 for(const s of sides){
  const P=a=>a.map(p=>mirror(s,mm(p)));
  headlight(s);
  // Black chin inlet under the painted central ridge.
  ribbon([
   P([[0,815,775],[31,811,775],[51,804,777],[57,803,765]]),
   P([[0,824,762],[33,820,762],[42,817,768],[54,812,758]]),
   P([[0,824,750],[31,820,750],[44,815,755],[65,810,752]]),
   P([[0,815,736],[40,811,736],[61,809,740],[79,802,742]])
  ],jet,false);
  ribbon([P([[0,814,774],[32,811,774],[54,804,777]]),P([[0,820,779],[34,814,779],[48,807,788]]),
    P([[0,801,807],[42,795,804],[61,792,811]]),P([[0,769,868],[57,756,864],[91,744,873]])],gold);
  const seam=[[69,872],[82,894],[95,916],[113,947],[137,985],[161,1027],[174,1043]];
  const contour=seam.map(([x,z])=>[-8,-1,2,8].map((dx,i)=>{
   const a=(x+dx)*.001;
   return [s*a,nose(a,z*.001)+[.0008,.0055,.0019,.0006][i],z*.001];
  }));
  ribbon(contour.map(r=>r.slice(0,2)),edge);
  ribbon(contour.map(r=>r.slice(1,3)),umber);
  ribbon(contour.map(r=>r.slice(2)),gold);
  // The under-eye gold fairing folds around the clear L-shaped indicator
  // and wraps beneath it. Shared stations maintain a continuous lip.
  const scoop=[
   [[66,801,745],[75,809,741],[68,809,718],[66,802,701],[66,795,693]],
   [[95,780,770],[104,793,749],[106,791,720],[109,778,697],[110,769,682]],
   [[140,742,789],[146,755,757],[146,753,722],[149,740,686],[151,728,668]],
   [[179,704,803],[183,708,773],[184,702,723],[186,689,681],[184,681,656]],
   [[210,664,798],[216,657,780],[215,645,719],[212,640,681],[204,630,643]],
   [[228,635,782],[231,620,752],[235,596,686],[229,595,645],[211,589,613]],
   [[240,594,768],[238,566,697],[232,538,636],[224,536,583],[208,539,546]]
  ].map(P);
  ribbon(scoop.map(r=>r.slice(0,2)),gold);
  ribbon(scoop.map(r=>r.slice(1,3)),umber);
  ribbon(scoop.map(r=>r.slice(2,4)),gold);
  ribbon(scoop.map(r=>r.slice(3,5)),dark);
  const indicator=[
   [[119,794,721],[128,792,747]],[[143,768,721],[146,766,755]],
   [[180,715,722],[181,718,769]],[[204,671,724],[215,673,781]],
   [[216,635,691],[226,641,748]],[[222,604,665],[237,603,711]],
   [[219,576,638],[241,566,682]],[[225,545,612],[243,542,628]],
   [[226,537,543],[236,534,539]]
  ].map(P);
  const insert=(u,dl,x)=>indicator.map(([a,b],i)=>{
   const dir=[s*Math.min(1,i*.18),Math.max(.1,1-i*.13),0];
   return [plus(mix(a,b,u),dir,dl),plus(mix(a,b,.5),dir,dl+x),plus(mix(a,b,1-u),dir,dl)];
  });
  ribbon(insert(0,0,.002),jet);
  ribbon(insert(.072,.0014,.0028),bright);
  ribbon(insert(.134,.0023,.0029),lens);
  ribbon(insert(.236,.0035,.003),pewter);
  for(const j of [0,1]){
   const path=indicator.map(r=>r[j]);
   ribbon(path.map((p,i)=>[p,plus(p,[s*Math.min(1,i*.18),Math.max(.1,1-i*.13),0],-.024)]),trim);
   tube(path,.0022,cast,5);
  }
  const guides=insert(.19,.0063,.0005);
  for(let i=0;i<6;i++){
   const u=(i+.3)/2.6,j=Math.floor(u);
   const [a,b,c]=guides[j].map((v,k)=>mix(v,guides[j+1][k],u-j));
   tube([a,b,c],.0021,alu,5);
  }
  // Folded return into the footboard and the satin pentagonal insert.
  // Continuous waist: same shoulder seam as the outer nose, narrowing
  // behind the shield before it meets the oblique gold sill.
  const waist=[
    [[183,213,573],[199,235,616],[211,254,646],[214,284,663],[216,301,667],[224,322,657]],
    [[211,252,547],[223,267,600],[227,277,643],[229,286,655],[228,296,659],[223,312,679]],
    [[222,297,541],[234,316,625],[238,329,673],[238,335,685],[235,340,688],[228,338,729]],
    [[224,355,563],[238,364,649],[243,372,703],[243,379,716],[240,385,720],[236,371,760]],
    [[226,404,565],[243,414,681],[244,425,730],[245,435,740],[242,438,751],[247,399,806]],
    [[227,467,485],[246,471,664],[247,483,717],[246,493,741],[245,497,760],[248,474,806]],
    [[224,522,497],[238,528,624],[241,539,676],[243,548,710],[243,556,756],[248,552,810]],
    [[211,545,506],[219,552,616],[231,573,685],[235,585,723],[238,596,751],[240,607,781]]
  ].map(P);
  ribbon(waist.map(r=>r.slice(0,4)),gold);
  ribbon(waist.map(r=>r.slice(3,5)),edge);
  ribbon(waist.map(r=>r.slice(4)),gold);
  ribbon(waist.map(r=>[r[0],plus(r[0],[s,0,0],-.051)]),umber);
  ribbon(waist.map(r=>[r[5],plus(r[5],[s,0,0],-.051)]),umber);
  const cheek=waist.at(-1);
  ribbon(cheek.map(p=>[p,plus(p,[s,0,0],-.052)]),trim);
  flank(s,[[216,263,513],[211,312,581],[226,428,645],[228,516,609],[229,555,490],[223,465,412]],dark,.048,.004);
  flank(s,[[229,292,526],[233,306,612],[244,427,679],[245,478,666],[244,548,511],[232,467,448]],umber,.034,.006);
  flank(s,[[234,307,527],[237,317,601],[247,427,667],[249,468,655],[248,536,515],[237,465,460]],jet,.019,.005);
  flank(s,[[237,315,530],[240,325,595],[250,427,657],[252,460,646],[251,524,518],[240,464,470]],trim,.011,.006,soft);
  tube(P([[235,307,527],[238,317,601],[248,427,667],[250,468,655],[249,536,515],[238,465,460]]),.0021,edge,6,true);
  // The folded inner shield wraps the steering tunnel, behind the waist.
  // The ends sit inside the overlapping upper and lower fairings.
  flank(s,[[98,187,562],[117,224,679],[146,257,766],[159,296,804],
   [167,407,826],[168,467,708],[164,376,560],[107,233,541]],trim,.098,.003);
  // Storage doors recessed into the painted shoulders.
  flank(s,[[220,313,996],[193,210,930],[195,236,884],[192,303,797],[187,253,635],[213,342,688],[221,393,796]],trim,.105,.008);
  flank(s,[[221,304,990],[202,221,926],[206,246,883],[215,335,790],[215,382,822]],dark,.033,.004);
  const door=P([[231,321,1004],[222,277,970],[207,229,926],[213,269,885],[227,323,832],[226,365,806],[220,397,823]]);
  for(const [j,m] of [[0,trim],[1,gold],[2,umber]]){
   const path=door.map(p=>plus(p,[s*.004,.014,.009],j));
   ribbon(path.map(p=>[p,plus(p,[s*.004,.014,.009])]),m);
  }
  tube(door,.0025,gasket,6);
  panel(P([[104,239,918],[208,231,889],[235,316,987],[162,310,1018],[119,286,991]]),[0,-1,0],gold,.124,.004);
  panel(P([[108,251,898],[203,238,879],[192,304,767],[131,303,752]]),[0,-1,0],soft,.095,.004);
  tube(P([[104,238,918],[208,229,889],[234,311,987],[164,308,1016],[119,284,990]]),.0025,ink,6,true);
  tube(P([[112,250,897],[202,237,879],[192,303,767],[136,302,754]]),.0028,ink,6,true);
  flank(s,[[108,339,970],[137,275,951],[121,228,858],[82,199,810],[87,222,760],[124,286,756]],dark,.051,.004);
 }
 // Central ignition console, tank hatch and instrument support. The TFT
 // and its glass are separate moving display objects in the main model.
 shell([[.14,.068,.042,.586],[.239,.134,.092,.679],[.278,.177,.129,.779],
  [.336,.186,.138,.835],[.414,.233,.141,.842],[.492,.203,.139,.848]],trim,.52,26,3);
 shell([[.178,.052,.023,.802],[.216,.081,.044,.806],[.275,.119,.076,.825],
  [.328,.126,.091,.88],[.416,.108,.059,.922]],dark,.55,20,2);
 box([0,.541,1.024],[.224,.087,.151],dark,[-.60,0,0],.014);
 box([0,.499,.997],[.24,.093,.069],soft,[-.60,0,0],.011);
 box([0,.173,.626],[.163,.143,.029],gasket,[.421,0,0],.013);
 box([0,.168,.638],[.142,.122,.013],soft,[.421,0,0],.006);
 box([0,.132,.633],[.073,.011,.005],cast,[.421,0,0]);
 box([0,.197,.837],[.112,.082,.041],trim,[.276,0,0],.014);
 const a=[0,.186,.858],n=[0,-.285,.959];
 axis(a,n,.039,.008,cast,24);axis(plus(a,n,.006),n,.034,.008,alu,24);axis(plus(a,n,.013),n,.029,.015,jet,24);
 torus(plus(a,n,.013),.031,.00125,bright,n,24,5);
 tube(seq(12,j=>[.024*Math.sin(.32*j),.181+.023*Math.cos(.32*j),.878+.0068*Math.cos(.32*j)]),.00125,[0x7498a3,.39,.24],5);
 box([0,.177,.879],[.018,.043,.012],soft,[.276,0,0],.004);
}

// The formed polycarbonate lens is separate from the opaque instrument
// tower and its two wing-shaped retainers. Height, leading Y, half-width,
// edge setback. The crest is 1.385 m above the road.
const screen=[[.881,.791,.064,.015],[.895,.789,.078,.021],[.937,.769,.101,.031],
 [.992,.742,.125,.047],[1.074,.695,.157,.063],[1.127,.664,.153,.066],
 [1.191,.617,.131,.048],[1.255,.579,.14,.041],[1.303,.553,.15,.037],
 [1.347,.544,.12,.03],[1.374,.54,.092,.022],[1.38326,.539,.061,.015]];
const at=([z,y,w,d],u)=>[u*w,y-d*u*u*(.8+.2*u*u),z];
function support(){
 const list=formShield(screen);
 const front=(x,z,dy=0)=>{
  const j=Math.max(1,list.findIndex(r=>r[0]>=z));
  const a=list[j-1],b=list[j],row=mix(a,b,(z-a[0])/(b[0]-a[0]));
  return [x,at(row,x/row[2])[1]+dy,z];
 };
 // Continuous curved backing and side cheeks down to the nose paint.
 // The top tapers to the narrow lip just visible behind the clear screen.
 const body=list.filter(r=>r[0]<1.255);
 const bands=body.map(([z,y,w,d])=>{
  const t=Math.max(0,Math.min(1,(z-1.055)/.198));
  return seq(17,i=>at([z,y-.013,w*(.97-.42*t),d*(.96-.62*t)],(i-8)/8));
 });
 ribbon(bands,dark);
 const down=bands.map(row=>{
  const z=row[0][2],y=z<1.074?nose(row[0][0],z)-.019:.538+.012*(z-1.074);
  return [[row[0][0],y,z],...row,[row.at(-1)[0],y,z]];
 });
 for(const s of sides){
  const j=s<0?0:17;
  ribbon(down.map(row=>row.slice(j,j+2)),trim);
  // Cast slider brackets sit above the lens with a bevelled return and
  // two captive bolts. They do not extend through the clear upper panel.
  const rail=[[37,960,42],[39,983,72],[43,1006,100],[55,1037,109],[76,1116,129],[82,1170,141],[88,1178,136]];
  const plate=(u,d)=>rail.map(([a,z,b])=>{
   const f=t=>front(s*(a+(b-a)*t)*.001,z*.001,d);
   return [f(u),f(.5),f(1-u)];
  });
  const base=plate(0,.0125);
  ribbon(base,jet);
  for(const i of [0,2]){
   ribbon(base.map(r=>[plus(r[i],Y,-.034),r[i]]),dark);
   tube(base.map(r=>r[i]),.0017,cast,6);
  }
  for(const i of [0,base.length-1])ribbon([base[i],base[i].map(p=>plus(p,Y,-.034))],trim);
  ribbon(plate(.093,.0145),trim);
  ribbon(plate(.25,.0153),dark);
  tube([[s*.092,.565,1.053],[s*.101,.559,1.136],[s*.068,.569,1.157]],.011,trim,8);
  for(const [x,z] of [[.071,1.019],[.105,1.131]]){
   const p=front(s*x,z,.017);
   axis(p,Y,.007,.003,jet,12);
   axis(plus(p,Y,.002),Y,.0045,.002,cast,6);
  }
 }
 const rim=down.at(-1);
 mesh(rim,[seq(rim.length,i=>rim.length-1-i)],soft);
 // Wrap the rear of the visor across the instrument binnacle. The top
 // return is rounded independently from the clear polycarbonate rim.
 const back=down.map(row=>seq(17,i=>{
  const u=(i-8)/8,p=mix(row[0],row.at(-1),i/16);
  const fade=Math.min(1,Math.max(0,(p[2]-1.073)/.11));
  return [p[0],p[1]-.008*(1-u*u)*fade,p[2]+.003*(1-u*u)*fade];
 }));
 ribbon(back,trim);
 ribbon([back.at(-1),rim.slice(1,-1)],soft);
 tube(back.at(-1),.00178,cast,6);
 for(const j of [0,16]){
  tube(back.filter(row=>row[j][2]>1.09).map(row=>row[j]),.00163,soft,6);
 }
}
export function addWindshield(root,face){
 const rows=formShield(screen),N=small()?16:32;
 const points=[],uv=[],idx=[],left=[],right=[],top=[],bottom=[];
 rows.forEach((row,j)=>{
  for(let i=0;i<=N;i++){
   const u=2*i/N-1,[x,y,z]=at(row,u),t=(z-.881)/.504;
   const v=new T.Vector3(x,z-.007*u*u*t**7,-y),k=points.length/3;
   points.push(...v.toArray());uv.push(i/N,t);
   if(i===0)left.push(v);else if(i===N)right.push(v);
   else if(j===rows.length-1)top.push(v);else if(!j)bottom.push(v);
   if(i&&j)idx.push(k-N-2,k-N-1,k,k-N-2,k,k-1);
  }
 });
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();
 const mat=new T.MeshPhysicalMaterial({color:0xc2d4d9,transparent:true,opacity:.155,side:T.DoubleSide,
  depthWrite:false,roughness:.098,metalness:.035,ior:1.586,clearcoat:.93,clearcoatRoughness:.106});
 mat.forceSinglePass=true;
 const glass=new T.Mesh(geo,mat);
 const edge=new T.CatmullRomCurve3([...left,...top,...right.reverse(),...bottom.reverse()],true,'centripetal');
 const rim=new T.Mesh(new T.TubeGeometry(edge,small()?90:180,.00185,6,true),
  new T.MeshStandardMaterial({color:0x68848d,metalness:.27,roughness:.25,transparent:true,opacity:.63,depthWrite:false}));
 glass.name='X350 formed windscreen';rim.name='X350 rounded lens edge';
 root.add(glass,rim);
 if(face?.material?.map&&globalThis.document?.documentElement?.hasAttribute('data-rtx-route'))touringOptics(glass,rim,face);
}
export function buildBody(){
 part('body');
 lowerBody();aft();cushion();mask();support();
}
