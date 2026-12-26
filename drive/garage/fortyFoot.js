// A standard height 42G1 ISO box on a gooseneck tridem chassis.
// World metres, -Z forward. The kingpin is local (0,1.17,0).
import * as T from '../vendor/three.module.min.js';
import {semiWheel} from './tractorChassis.js';
export const AXLE=8.41, PIN=1.215, SEAT=1.17;
const front=-.91,end=front+12.192,mid=(front+end)/2,base=1.375,top=base+2.591;
export function freight(M,H){
 const {mat,group,box,line,pack,canvasMap,mesh,surface}=H;
 const root=new T.Group(),frame=group(root),legs=group(root);
 root.name='40 ft • 42G1';
 const blue=mat(0x235672,.32,.415),edge=mat(0x163c53,.36,.44),steel=mat(0x879198,.66,.326);
 const beam=mat(0x303841,.54,.43),rail=mat(0xc8c9c2,.46,.28),dark=M.black,seal=M.rubber;
 const gold=mat(0xffb535,.32,.32),red=mat(0xc62518,.21,.39);
 const sideLight=mat(0xeb8a25,.35,.28);sideLight.emissive.setHex(0xff6906);sideLight.emissiveIntensity=.54;
 // Independent trailer lamps go dark when the electrical coupling is open.
 const stop=M.brake.clone(),run=M.led.clone(),rev=M.reverse.clone();
 const B=(...args)=>box(frame,...args),rod=(m,r,a,b)=>line(frame,m,r,a,b);
 const wheelsets=[];
 B(blue,2.32,2.515,12.08,0,base+1.29,mid);
 for(const s of [-1,1]){
   // Folded steel sheets with flat facets, not normal-map stripes.
   const a=front+.128,b=end-.128,n=42;
   const rib=[[0,0],[.18,0],[.282,1],[.72,1],[.82,0],[1,0]];
   for(let i=0;i<5;i++){
     const [u,l]=rib[i],[v,h]=rib[i+1];
     const attr=[],idx=[];
     for(let k=0;k<n;k++){
       const p=attr.length/3;
       for(const y of [base+.1,top-.103])for(const [f,r] of [[u,l],[v,h]])
         attr.push(s*(1.168+.044*r),y,a+(b-a)*(k+f)/n);
       idx.push(p,p+2,p+1,p+1,p+2,p+3);
     }
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(attr,3));g.setIndex(idx);g.computeVertexNormals();
     g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(attr.length/3*2),2));
     mesh(frame,blue,g);
   }
   for(const y of [base+.056,top-.055])B(edge,.075,.11,12.18,s*1.18,y,mid);
   B(beam,.088,.145,12.18,s*1.16,base-.077,mid);
   for(const z of [front+.068,end-.068]){
     B(edge,.118,2.59,.136,s*1.16,base+1.295,z);
     for(const y of [base+.06,top-.06]){
       B(beam,.135,.118,.152,s*1.153,y,z);
       B(dark,.005,.049,.082,s*1.221,y,z);
       B(gold,.15,.075,.177,s*1.145,base-.045,z);
     }
   }
   for(let i=0;i<30;i++)B(i%2?rail:red,.011,.044,.39,s*1.21,base-.061,front+.251+.402*i);
   for(let k=0;k<6;k++)B(sideLight,.028,.044,.109,s*1.231,1.256,front+.4+k*2.28);
   // Flanged longitudinal beams, cross-members, suspension and air tanks.
   B(beam,.081,.147,12.12,s*.458,1.253,mid);
   B(beam,.065,.32,9.33,s*.458,1.09,6.55);
   B(beam,.132,.045,9.33,s*.458,.913,6.55);
   for(const z of [2,3.93,5.86]){
     B(steel,.056,.52,.061,s*1.066,.786,z);
     rod(beam,.021,[s*1.073,.53,z],[s*.458,1.14,z]);
   }
   for(const y of [.51,.756])B(rail,.087,.121,4.09,s*1.091,y,3.93);
   for(const z of [3.54,4.11])rod(beam,.179,[-.7,.84,z],[.7,.84,z]);
   B(beam,.7,.54,1.08,s*.687,.76,5.32);
   B(dark,.053,.50,.99,s*1.049,.76,5.32);
   for(const z of [5.03,5.61])B(steel,.034,.072,.11,s*1.08,.946,z);
   // Telescoping parking legs and landing pads.
   B(beam,.182,.67,.198,s*.85,.884,2.44);
   B(dark,.224,.076,.22,s*.85,.594,2.44);
   rod(beam,.038,[s*.85,.67,2.44],[s*.85,1.18,3.18]);
   rod(steel,.058,[0,.82,2.44],[s*1.03,.82,2.44]);
   box(legs,steel,.132,.57,.14,s*.85,.326,2.44);
   box(legs,beam,.32,.067,.324,s*.85,.049,2.44);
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
   // Door seals, hinges, four lock rods and cam keepers.
   B(seal,1.165,2.46,.08,s*.582,2.665,end-.046);
   B(blue,1.121,2.39,.069,s*.582,2.665,end-.015);
   for(let i=0;i<8;i++)B(edge,1.04,.139,.038,s*.582,1.663+i*.281,end+.021);
   for(const y of [1.65,2.29,3.0,3.68]){
     B(steel,.23,.068,.08,1.083*s,y,end+.059);
     rod(rail,.029,[1.131*s,y-.074,end+.072],[1.131*s,y+.074,end+.072]);
     for(const x of [.999,1.046])B(beam,.016,.017,.024,x*s,y,end+.106);
   }
   for(const x of [.148,.852]){
     rod(rail,.02,[s*x,base+.084,end+.09],[s*x,top-.072,end+.09]);
     for(const y of [1.515,1.97,2.88,3.789]){
       B(steel,.106,.077,.034,s*x,y,end+.086);
       B(rail,.062,.049,.039,s*x,y,end+.109);
     }
     const dir=x<.3?1:-1;
     B(rail,.278,.035,.048,s*(x+.139*dir),1.809,end+.119);
     B(beam,.072,.079,.035,s*(x+.193*dir),1.812,end+.149);
   }
   // Rear underrun guard, ECE markings and segmented lights.
   B(dark,.713,.223,.114,s*.825,1.03,end-.075);
   for(let i=0;i<4;i++){
     const x=s*(.578+i*.155);
     B([rev,stop,run,red][i],.144,.125,.048,x,1.033,end-.003);
     for(let k=0;k<4;k++)B(i===0?rail:i===3?gold:run,.124,.009,.01,x,.99+.028*k,end+.021);
   }
   B(red,.68,.14,.024,s*.801,1.25,end+.009);
   B(gold,.633,.096,.023,s*.801,1.25,end+.022);
   B(run,.142,.047,.036,s*1.084,top-.044,end+.012);
   B(red,.398,.061,.015,s*.787,.488,end+.054);
   for(const y of [1.775,3.125])B(gold,.036,.406,.02,s*1.187,y,end+.016);
 }
 for(let i=0;i<17;i++)B(beam,2.36,.103,.095,0,1.291,front+.316+i*.72);
 for(let i=0;i<38;i++)B(blue,2.185,.042,.178,0,top-.022,front+.325+i*.311);
 for(let i=0;i<9;i++)B(blue,.154,2.35,.102,(i-4)*.245,2.66,front+.052);
 B(beam,1.35,.058,1.74,0,SEAT+.029,.029);
 rod(steel,.043,[0,1.089,0],[0,1.19,0]);
 B(rail,2.406,.147,.147,0,.481,end-.027);
 B(beam,2.338,.253,.098,0,1.049,end-.106);
 const plaque=mat(0xffffff,.1,.42);
 plaque.map=canvasMap(768,226,(c,w,h)=>{
   c.fillStyle='#e1e6dc';c.fillRect(0,0,w,h);c.fillStyle='#174230';
   c.textAlign='center';c.font='bold 174px Arial';c.fillText('76-38',w/2,175);
 });
 const decal=(m,w,h,x,y,z,angle=0)=>{
   const p=mesh(frame,m,new T.PlaneGeometry(w,h),x,y,z);p.rotation.y=angle;p.castShadow=false;
 };
 decal(plaque,.474,.14,0,1.035,end+.004);
 const code=mat(0xffffff,.04,.57);
 code.map=canvasMap(768,896,(c,w,h)=>{
   c.fillStyle='#16415a';c.fillRect(0,0,w,h);
   c.fillStyle='#f5f2dc';c.font='bold 82px Consolas';c.fillText('YSNU  401872  2',21,91,723);
   c.fillText('42G1',535,188);c.fillRect(22,205,w-44,4);
   c.font='bold 48px Consolas';
   for(const [i,t] of ['MAX.GR.   30 480 KG','          67 200 LB','TARE       3 750 KG','           8 270 LB','PAYLOAD   26 730 KG','          58 930 LB','CU.CAP.    67.7 CU.M'].entries())c.fillText(t,24,314+i*66);
   c.fillStyle='#ffd362';c.fillRect(18,785,730,88);c.fillStyle='#202015';
   c.font='bold 57px Arial';c.fillText('CAUTION    2.59 m   8\'6"',39,851);
 });
 decal(code,.526,.614,.515,3.257,end+.046);
 const id=mat(0xffffff,0,.59);
 id.map=canvasMap(768,92,(c,w,h)=>{
   c.fillStyle='#153b51';c.fillRect(0,0,w,h);c.fillStyle='#e7e6d9';
   c.font='bold 74px Consolas';c.fillText('YSNU 401872  2',19,70);
 });
 for(const s of [-1,1])decal(id,1.45,.174,s*1.215,3.66,s<0?front+1.167:end-1.167,s*Math.PI*.5);
 pack(legs);pack(frame);
 return {root,legs,wheelsets,lighting(attached){
   if(attached)legs.position.y=.393;
   for(const [lamp,source] of [[run,M.led],[stop,M.brake],[rev,M.reverse]])
     lamp.emissiveIntensity=attached?source.emissiveIntensity:0;
   sideLight.emissiveIntensity=attached?.54:0;
 }};
}
