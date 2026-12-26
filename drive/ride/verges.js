import {openEdge} from './junctions.js';
// Station intervals describe visible changes in edge treatment. The lateral
// terrain sample chooses the cut or fill side between the observed points.
export function verges(c,bridge,built,curve){
 const {g,i,p,a,phase:s,prev,hw,off,dir,side,post,beam,piece,sign,barriers,metal,cats,stone}=c;
 const between=(lo,hi)=>s>=lo&&s<hi;
 const lift=(p,h)=>p.clone().setY(p.y+h),yaw=Math.atan2(-side.z,side.x);
 if(bridge)beam(lift(a,-.46),lift(p,-.46),2*hw+.4,.91,0x817f78);
 // Two slim flexible bollards between the double yellow lines.
 if(s>=12797&&s-p.distanceTo(a)<12797){
  for(const offset of [-1.09,1.09]){
   const pt=off(0,.023).addScaledVector(dir,12797-s+offset);
   post(pt,.052,.21,0x373737);
   post(lift(pt,.044),.746,.083,0xec9f1a);
   for(const y of [.47,.633])post(lift(pt,y),.078,.086,0xfffbdc,cats);
  }
 }
 if((between(3388,3427)||between(3541,3841)||between(3871,4145))&&i%2===0){
  post(off(0,.025),.054,.21,0x494642);
  post(off(0,.068),.672,.083,0xe49829);
  for(const y of [.43,.59])post(off(0,y),.076,.088,0xfff3cd,cats);
 }
 for(const k of [-1,1]){
  // The long oblique driveway at this bend clears the valley parapet
  // before its flared sightline. Start at the first fully clear segment.
  if(openEdge(prev,off,k,hw)&&!(k<0&&between(17776,17811)))continue;
  if(k<0&&(between(14077,14126)||between(15605,15651)||between(17104,17129))||
     k>0&&(between(21481,21523)||between(23134,23168)||between(26433,26450)||between(29484,29497)||between(30837,30856)||between(30605,30631)))continue;
  const d=hw*k,e=off(d),b=prev.off(prev.hw*k),out=off(d+k*5.8);
  const edge=(dist,y)=>off(k*(hw+dist),y);
  const strip=(dist,y,w,h,color,mat,cyl=false)=>beam(prev.off(k*(prev.hw+dist),y),edge(dist,y),w,h,color,mat,cyl);
  const block=()=>barriers.push([b.x,b.z,e.x,e.z]);
  if(k<0&&between(940,1990)&&!bridge){
   if(Math.min(...[1055,1968,1300].map(x=>Math.abs(s-x)))>5){
    strip(1.27,.094,2.42,.29,0x898579);
    strip(1.27,.229,2.19,.06,0x657338);
    block();
   }
   continue;
  }
  const drop=p.y-g.height(out.x,out.z);
  const lattice=k>0&&between(2860,3295)||k<0&&(between(3658,3694)||between(3948,4151)||between(4173,4238));
  if(lattice&&!bridge&&c.diamond){
   const h=k>0?3.53:between(3658,3694)?1.7:3.06;
   strip(.679,-.063,1.405,.36,0x88847b);
   strip(.063,.124,.144,.073,0xa6463d);
   strip(1.53,h/2-.18,.48,h+.36,0x888782,c.diamond);
   strip(1.54,h,.56,.11,0x76746a);
   if(i%3===1)piece(edge(.38,.128),[.48,.028,.67],yaw,0x41433f,metal);
   block();continue;
  }
  if(k<0&&between(3694,3720)){strip(.58,-.08,1.18,.32,0x96928a);continue}
  const wall=k>0&&(between(2850,3540)||between(4480,5810)||between(22500,23420)||between(29370,29850)||between(30530,30940))
          ||k<0&&(between(13370,13920)||between(14550,15640));
  const fence=k>0&&(between(23660,23960)||between(26420,26740)||between(27280,27800));
  const jersey=k<0&&(between(3590,4540)||between(5290,5910))||k>0&&between(3780,4300);
  const parapet=k<0&&(between(7550,8140)||between(10300,11630)||between(14010,14470)||between(24780,25100)||between(29460,29880))||k>0&&(between(14455,15625)||between(10340,10820));
  const timber=k>0&&between(16210,17040);
  const cityRail=k>0&&(between(7030,8135)||between(8420,8560));
  const drain=!bridge&&!timber&&!jersey&&(wall||fence||between(10070,15635)||between(21150,22640)&&k>0||k>0&&between(24040,28630));
  let shoulder=drain?.65:.055;
  if(drain){
   strip(.32,-.08,.67,.23,0xa09d90);
   if(i%2===0&&i%22!==0&&i%14!==0){
    piece(edge(.33,.046),[.48,.028,.61],yaw,0x373c37,metal);
    for(let n=-3;n<=3;n++)piece(edge(.33,.063).addScaledVector(dir,n*.079),[.47,.011,.025],yaw,0x848579,metal);
   }
  }
  // Keep the shelter pad clear of barriers and bring the retaining wall
  // behind the bench. On the uphill side the wall sits back from the drain.
  const stop=k<0&&[3652,6410,12103.2,14860,24782.63,29010,31623,31686].some(x=>Math.abs(s-x)<5.4)||
             k>0&&[2190,7200,8879,9182,9758,13721,17444,17781,32491].some(x=>Math.abs(s-x)<5.4);
  if(stop&&!bridge){
   strip(1.29,-.085,2.55,.29,0x9b998f);
   if(wall||drop<-.7)strip(2.58,.99,.42,2.8,0x8f8b74,stone);
   if(!built)block();
   continue;
  }
  // Open concrete drain along the high side of the bend, with narrow
  // removable gratings across the channel at the maintenance crossings.
  if(!bridge&&k>0&&between(17941,18013)){
   strip(.379,-.129,.821,.319,0x4c504b);
   strip(.394,.042,.47,.054,0x282d2b);
   strip(.082,.059,.173,.197,0xafad9d);
   strip(.72,.082,.181,.237,0x9e9b8b);
   strip(1.079,.197,.549,1.094,0x74725e,stone);
   strip(1.078,.738,.617,.117,0x9b9b85);
   if(i%6===1){
    for(let n=-5;n<=5;n++)piece(edge(.395,.168).addScaledVector(dir,.077*n),[.485,.037,.033],yaw,0x6b706d,metal);
   }
   block();continue;
  }
  if(!bridge&&k<0&&between(17776,17811)){
   strip(.403,-.33,.71,.994,0x6d6c60,stone);
   strip(.397,.182,.759,.112,0xbab6a7);
   block();continue;
  }
  if(!bridge&&k>0&&between(9147,9240)){
   strip(.74,-.071,1.49,.32,0x98998c);
   strip(.091,.1,.174,.057,0xb24233);
   strip(1.68,1.43,.52,3.58,0x626955,stone);
   strip(1.68,3.21,.57,.105,0x737965);
   if(i%2===1){
    piece(edge(.48,.099),[.48,.023,.63],yaw,0x373c37,metal);
    for(let n=-3;n<=3;n++)piece(edge(.48,.114).addScaledVector(dir,n*.079),[.47,.011,.025],yaw,0x848579,metal);
   }
   block();continue;
  }
  if(!bridge&&k<0&&between(10568,10645)){
   strip(.94,.35,.59,1.44,0x787661,stone);
   strip(.97,1.95,.48,1.92,0x918e85);
   strip(.97,2.92,.57,.137,0x858374);
   if(i%3===0)piece(edge(.772,1.94),[.236,1.98,.227],yaw,0x7b7c70);
   block();continue;
  }
  if(!bridge&&k>0&&between(11838,12181)){
   strip(1.56,.012,1.81,.165,0xa75e4d);
   strip(.715,.072,.135,.086,0x9c9689);
   strip(2.44,.072,.122,.086,0x958e7c);
   for(const d of [1.18,1.58,1.98])strip(d,.094,.014,.007,0x7e5243);
   for(let n=0;n<5;n++){
    const pt=edge(1.58,.097).lerp(prev.off(k*(prev.hw+1.58),.097),n*.2);
    piece(pt,[1.6,.009,.013],yaw,0x774a39);
   }
   block();continue;
  }
  if(!bridge&&between(12744,12861)){
   const h=k<0?2.3+.38*Math.sin(s*.072):1.07;
   strip(.918,h*.5-.22,.56,h+.44,k<0?0x566049:0x717158,stone);
   strip(.918,h,.598,.102,0x78795e);
   block();continue;
  }
  if(!bridge&&k<0&&between(13754,13920)){
   strip(.875,.052,.45,.353,0x747564,stone);
   if(i%2===0)piece(edge(.91,.434),[.41,.56,.53],yaw,0x727564,stone);
   block();continue;
  }
  if(bridge||cityRail){
   const white=between(2010,2200),color=white?0xfaf9f0:0x393d36;
   strip(.09,.12,.36,.26,0xb9b19b);
   for(const y of [.37,1.03])strip(.09,y,.097,.088,color,metal);
   for(let j=0;j<8;j++){
    const x=b.clone().lerp(e,j/8).addScaledVector(side,k*.09);
    post(lift(x,.245),.82,j===0?.096:.043,color,metal);
   }
   if(i%3===0)piece(edge(.09,1.112),[.105,.07,.083],yaw,0xffb447,cats);
  }else if(timber){
   for(const y of [.39,.75])strip(.32,y,.115,.115,0x716655,undefined,true);
   post(edge(.32,-.28),1.31,.24,0x655b50,undefined);
   post(edge(.32,1.036),.067,.088,0xffb348,cats);
  }else if(fence){
   const h=between(27280,27800)?2.55:4.3;
   strip(shoulder+.34,h*.5-.25,.64,h+.48,0x858376);
   for(let y=.46;y<h;y+=.67)strip(shoulder+.01,y,.027,.025,0x5a594c);
   post(edge(shoulder+.2,h-.06),2.08,.103,0x5e4439,metal);
   for(let y=.26;y<2.15;y+=.27)strip(shoulder+.21,h+y,.022,.022,0x636662,metal);
   for(const y of [.75,1.93])piece(edge(shoulder-.02,y),[.17,.145,.13],yaw,0x62635a);
   if(between(26552,26675)&&i%2===1){
    piece(edge(.23,.073),[.37,.064,.37],yaw,0x363738);
    for(let j=0;j<5;j++)post(edge(.23,.105+j*.11),.112,.242-j*.046,j===3?0xe7ebde:0xe46927);
   }
  }else if(wall&&(between(4962,5013)||between(5288,5322))){
   strip(.72,-.076,1.41,.32,0x898579);
  }else if(parapet||jersey||wall){
   const h=wall?Math.min(between(14550,15640)?1.76:3.25,Math.max(1.18,1.49-drop*.27+.41*Math.sin(s*.023))):jersey?.91:.65;
   strip(shoulder+.23,h*.5-.31,.47,h+.62,wall?0x827f6a:jersey&&k>0&&between(3780,4300)?0x42403d:jersey?0xbdbbb5:0x999683,wall||parapet?stone:undefined);
   strip(shoulder+.23,h,.51,.082,wall?0x656957:0xaea99a);
   if(!wall&&i%2===0){
    post(edge(shoulder+.21,h),.14,.044,0xa1a3a1);
    piece(edge(shoulder+.21,h+.147),[.101,.1,.025],yaw,0xffab26,cats);
   }
   if(jersey&&k>0&&i%3===0)piece(edge(.022,.63),[.052,.14,.225],yaw,0xfeb641,cats);
  }else if(!built&&((drop>.57&&!between(11340,15700)&&!between(19100,23370))||k<0&&(between(23740,23960)||between(26430,26770)||between(30620,31000)))){
   strip(.235,.63,.127,.28,0x979c98,metal);
   for(const y of [.56,.72])strip(.19,y,.174,.049,0xbabdbf,metal);
   post(edge(.296,-.25),1.01,.122,0x707572,metal);
   if(i%3===0)piece(edge(.22,.79),[.12,.082,.074],yaw,0xffcd70,cats);
  }else if(!drain){
   if(built){
    strip(.72,-.066,1.43,.34,0xa39d92);
    strip(.088,.107,.193,.061,between(2240,4520)||between(8120,10090)||s>31800?0xb24233:0xb9b7aa);
   }else if(drop<-.8){
    const h=Math.min(2.1,.28-drop*.47);
    strip(.35,h*.5-.22,.58,h+.44,0x818060,stone);
   }else strip(.09,-.09,.23,.17,0x817d69);
  }
  if(!built||cityRail||bridge||jersey||wall)block();
  const turn=dir.x*prev.dir.z-dir.z*prev.dir.x;
  // The shelter, trailhead boards and visitor-centre approach have
  // dedicated signing. Leave the foreground clear on that side only.
  const clearView=k<0?between(12093,12113):between(11318,11345)||between(13777,13820);
  if(!clearView&&!bridge&&!built&&i%4===0&&Math.abs(turn)>.038&&turn*k>0){
   sign(edge(.39,0),dir,curve>0?'L':'R','','arrow',.69,.82,1.06);
   for(let y=.14;y<1.;y+=.28)post(edge(.39,y).addScaledVector(dir,.11),.139,.091,0xf4ab22);
  }
 }
}
