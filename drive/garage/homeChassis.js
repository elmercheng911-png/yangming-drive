// Separate 40 ft gooseneck tridem running gear for the two mobile homes.
// Deck is flush at 1.375 m. Keep envelope, axle positions and hitch API aligned with fortyFoot.js.
// World metres, -Z forward. The kingpin is local (0,1.17,0).
import * as T from '../vendor/three.module.min.js';
import {semiWheel} from './tractorChassis.js';
export const AXLE=8.41, PIN=1.215, SEAT=1.17;
const front=-.91,end=front+12.192,mid=(front+end)/2,base=1.375;
export function homeChassis(M,H){
 const {mat,group,box,line,pack,canvasMap,mesh,surface}=H;
 const root=new T.Group(),frame=group(root),legs=group(root);
 root.name='40 ft • mobile home | tridem chassis';
 const steel=mat(0x879198,.66,.326);
 const beam=mat(0x303841,.54,.43),rail=mat(0xc8c9c2,.46,.28),dark=M.black,seal=M.rubber;
 const gold=mat(0xffb535,.32,.32),red=mat(0xc62518,.21,.39);
 const sideLight=mat(0xeb8a25,.35,.28);sideLight.emissive.setHex(0xff6906);sideLight.emissiveIntensity=.54;
 // Independent trailer lamps go dark when the electrical coupling is open.
 const stop=M.brake.clone(),run=M.led.clone(),rev=M.reverse.clone();
 const B=(...args)=>box(frame,...args),rod=(m,r,a,b)=>line(frame,m,r,a,b);
 const wheelsets=[];
 // The upper faces of the cross-members carry a thin, continuous mounting bed.
 // No geometry projects into the cabin volume. Brackets and wiring stay underneath.
 const bed=mat(0x42474b,.473,.454),edge=mat(0x555f65,.693,.342);
 const blackGlass=mat(0x191c22,.325,.198);
 B(bed,2.39,.032,end-front,0,base-.016,mid);
 for(const z of [front+.06,end-.06])B(beam,2.398,.128,.111,0,base-.096,z);
 B(beam,1.35,.058,1.74,0,SEAT+.029,.029);
 rod(steel,.043,[0,1.089,0],[0,1.19,0]);
 rod(beam,.053,[0,1.097,0],[0,1.108,0]);
 for(const s of [-1,1]){
   // Side channel, twist lock housings, screws and reflectors.
   B(beam,.089,.146,12.18,s*1.16,base-.078,mid);
   B(edge,.117,.012,12.186,s*1.156,base-.149,mid);
   B(rail,.015,.014,12.186,s*1.203,base-.027,mid);
   for(const z of [front+.096,end-.096]){
     B(dark,.156,.124,.17,s*1.132,base-.08,z);
     B(gold,.156,.052,.107,s*1.132,base-.115,z);
     B(edge,.048,.042,.026,s*1.194,base-.115,z);
     rod(steel,.012,[s*1.194,base-.117,z],[s*1.22,base-.117,z]);
   }
   for(let i=0;i<17;i++){
     const z=front+.316+i*.72;
     B(edge,.028,.084,.071,s*1.124,1.303,z);
     rod(steel,.007,[s*1.202,1.262,z],[s*1.21,1.262,z]);
   }
   for(let i=0;i<30;i++)B(i%2?rail:red,.011,.044,.39,s*1.21,base-.061,front+.251+.402*i);
   for(let k=0;k<6;k++){
     const z=front+.4+k*2.28;
     B(dark,.028,.057,.135,s*1.214,1.256,z);
     B(sideLight,.022,.042,.108,s*1.231,1.256,z);
     for(const j of [-1,1])B(gold,.006,.035,.007,s*1.243,1.256,z+.031*j);
   }
   // Flanged longitudinal beams, cross-members, suspension and air tanks.
   B(beam,.081,.147,12.12,s*.458,1.253,mid);
   B(beam,.065,.32,9.33,s*.458,1.09,6.55);
   B(beam,.132,.045,9.33,s*.458,.913,6.55);
   for(const z of [2,3.93,5.86]){
     B(steel,.056,.52,.061,s*1.066,.786,z);
     rod(beam,.021,[s*1.073,.53,z],[s*.458,1.14,z]);
   }
   for(const y of [.51,.756])B(rail,.087,.121,4.09,s*1.091,y,3.93);
   for(const z of [3.54,4.11]){
     if(s<0)rod(beam,.179,[-.7,.84,z],[.7,.84,z]);
     rod(steel,.184,[s*.488,.84,z],[s*.529,.84,z]);
     rod(steel,.027,[s*.696,.84,z],[s*.736,.84,z]);
   }
   // Pneumatic lines from suspension reservoirs to bogie and brake chambers.
   rod(seal,.014,[s*.714,.84,4.11],[s*.541,1.059,4.618]);
   rod(seal,.014,[s*.541,1.059,4.618],[s*.541,1.059,9.907]);
   B(beam,.7,.54,1.08,s*.687,.76,5.32);
   B(dark,.053,.50,.99,s*1.049,.76,5.32);
   for(const z of [5.03,5.61])B(steel,.034,.072,.11,s*1.08,.946,z);
   // Telescoping parking legs and landing pads.
   B(beam,.182,.67,.198,s*.85,.884,2.44);
   B(dark,.224,.076,.22,s*.85,.594,2.44);
   rod(beam,.038,[s*.85,.67,2.44],[s*.85,1.18,3.18]);
   rod(steel,.058,[0,.82,2.44],[s*1.03,.82,2.44]);
   box(legs,steel,.132,.57,.14,s*.85,.326,2.44);
   box(legs,beam,.32,.067,.324,s*.85,.0335,2.44);
   line(legs,steel,.021,[s*.722,.074,2.44],[s*.981,.074,2.44]);
   for(const j of [-1,1]){
     box(legs,edge,.022,.056,.178,s*.85+.085*j,.093,2.44);
     B(steel,.023,.126,.031,s*.969,.937,2.44+.061*j);
   }
   rod(beam,.016,[s*.85,.713,2.44],[0,1.16,2.44]);
   if(s<0){
     rod(steel,.016,[-1.019,.822,2.44],[-1.062,.822,2.44]);
     rod(steel,.016,[-1.062,.822,2.44],[-1.062,.725,2.607]);
     rod(seal,.019,[-1.062,.725,2.607],[-1.155,.725,2.607]);
   }
   for(const z of [AXLE-1.31,AXLE,AXLE+1.31]){
     const wheel=semiWheel(root,M,H,s,z);wheelsets.push(wheel);
     rod(beam,.108,[0,.52,z],[s*1.04,.52,z]);
     rod(seal,.133,[s*.54,.54,z+.321],[s*.54,.943,z+.321]);
     B(beam,.17,.12,1.03,s*.55,.525,z-.082);
     surface(frame,seal,20,1,(a,b)=>{
       const phi=(a-.5)*2.58;
       return [s*(.774+b*.461),.52+.581*Math.cos(phi),z+.581*Math.sin(phi)];
     });
   }
   B(seal,.5,.621,.045,s*.986,.49,10.313);
   B(rail,.453,.042,.008,s*.986,.266,10.34);
   B(beam,.11,.61,.13,s*.759,.751,end-.16);
   // Mud flap retainers, anti-spray strips and bolted rear guard braces.
   B(edge,.502,.032,.094,s*.986,.796,10.313);
   for(let k=0;k<4;k++){
     const x=s*(.827+.102*k);
     rod(steel,.008,[x,.796,10.359],[x,.796,10.367]);
     B(beam,.016,.324,.008,x,.543,10.337);
   }
   rod(beam,.041,[s*.759,.534,end-.187],[s*.759,1.007,end-.67]);
   B(steel,.202,.134,.107,s*.759,.512,end-.119);
   // Rear underrun guard, ECE markings and segmented lights.
   B(dark,.713,.223,.114,s*.825,1.03,end-.075);
   for(let i=0;i<4;i++){
     const x=s*(.578+i*.155);
     B([rev,stop,run,red][i],.144,.125,.048,x,1.033,end-.003);
     for(let k=0;k<4;k++)B(i===0?rail:i===3?gold:run,.124,.009,.01,x,.99+.028*k,end+.021);
   }
   B(red,.68,.14,.024,s*.801,1.25,end+.009);
   B(gold,.633,.096,.023,s*.801,1.25,end+.022);
   B(blackGlass,.124,.082,.027,s*.393,1.028,end-.009);
   B(run,.089,.047,.023,s*.393,1.028,end+.011);
   for(const y of [.94,1.124])B(edge,.689,.012,.018,s*.825,y,end-.013);
   for(const x of [.482,1.161])for(const y of [.944,1.117])
     rod(steel,.008,[x*s,y,end-.018],[x*s,y,end+.001]);
   B(red,.398,.061,.015,s*.787,.488,end+.054);
   B(gold,.036,.117,.02,s*1.187,1.263,end+.016);
   B(dark,.043,.151,.161,s*1.191,.481,end-.027);
   for(const x of [.214,.787])rod(steel,.011,[s*x,.489,end+.044],[s*x,.489,end+.07]);
 }
 for(let i=0;i<17;i++)B(beam,2.36,.103,.095,0,1.291,front+.316+i*.72);
 B(rail,2.406,.147,.147,0,.481,end-.027);
 B(beam,2.338,.253,.098,0,1.049,end-.106);
 const plaque=mat(0xffffff,.1,.42);
 plaque.map=canvasMap(768,226,(c,w,h)=>{
   c.fillStyle='#e1e6dc';c.fillRect(0,0,w,h);c.fillStyle='#174230';
   c.textAlign='center';c.font='bold 174px Arial';c.fillText('H–40',w/2,175);
 });
 const decal=(m,w,h,x,y,z,angle=0)=>{
   const p=mesh(frame,m,new T.PlaneGeometry(w,h),x,y,z);p.rotation.y=angle;p.castShadow=false;
 };
 decal(plaque,.474,.14,0,1.035,end+.004);
 // Anonymous, non-owner plate and pair of recessed number lamps.
 for(const s of [-1,1]){
   B(blackGlass,.064,.093,.042,s*.277,1.034,end-.008);
   B(rail,.019,.061,.015,s*.253,1.034,end+.012);
 }
 pack(legs);pack(frame);
 return {root,legs,wheelsets,lighting(attached){
   legs.position.y=attached?.393:legs.position.y;
   for(const [lamp,source] of [[run,M.led],[stop,M.brake],[rev,M.reverse]])
     lamp.emissiveIntensity=attached?source.emissiveIntensity:0;
   sideLight.emissiveIntensity=attached?.54:0;
 }};
}

