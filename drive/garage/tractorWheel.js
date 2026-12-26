// Left-hand S20 Smart Dash. Profiles from Scania Digital Ecosystem and
// Smart Dash (2023), spread 4–5. Local dimensions below are in millimetres.
// Wheel-centre badging deliberately omitted throughout this game.
import * as T from '../vendor/three.module.min.js';

const {cos,sin,PI,exp,abs,min,max,sqrt,hypot}=Math,turn=2*PI;
const mix=(a,b,t)=>a+(b-a)*t;
const fall=(d,w)=>exp(-(d*d)/(w*w));

// Tileable grain map with a staggered perforation field on the side grips.
function leather(m,holes){
 const N=256,pixels=new Uint8Array(4*N*N);
 let state=81721;
 function noise(){state=Math.imul(state,1664525)+1013904223|0;return (state>>>0)/4294967296;}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const k=4*(j*N+i),x=(i+((j>>4)%2)*8)%16-8,y=j%16-8;
   const r=hypot(x,y),grain=(noise()+noise()-1)*43+sin(j*.34+sin(i*.26))*8;
   const relief=holes?(r<2.2?-146:r<3?20:0):0;
   pixels[k]=pixels[k+1]=pixels[k+2]=max(12,min(255,188+grain+relief));pixels[k+3]=255;
 }
 const map=new T.DataTexture(pixels,N,N,T.RGBAFormat);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
 m.map=m.bumpMap=map;m.bumpScale=holes?.00044:.00026;return m;
}

// A single icon atlas keeps the legends crisp independently of paint and light.
function legend(c){
 c.lineWidth=9;c.strokeStyle=c.fillStyle='#fff';c.lineCap=c.lineJoin='round';
 c.font='bold 70px "Segoe UI",Arial';c.textAlign='center';c.textBaseline='middle';
 const line=(...pairs)=>{c.beginPath();for(let k=0;k<pairs.length;k+=2)c.lineTo(pairs[k],pairs[k+1]);c.stroke()};
 const arc=(x,y,r,a,b)=>{c.beginPath();c.arc(x,y,r,a,b);c.stroke()};
 const dash=()=>{arc(0,19,42,PI,turn);line(-41,19,-32,19);line(41,19,32,19);line(0,19,16,-11);arc(0,19,4,0,turn)};
 for(let i=0;i<24;i++){
   c.save();c.translate((i%6)*128+64,Math.floor(i/6)*128+64);
   switch(i){
    case 0:case 1:case 2:case 3:
     c.rotate(i*PI/2);line(-25,13,0,-13,25,13);break;
    case 4:case 5:{
     line(-39,-13,-22,-13,-4,-30,-4,30,-22,13,-39,13,-39,-13);
     if(i===4){arc(5,0,17,-.86,.86);arc(5,0,33,-.86,.86)}
     break;
    }
    case 6:case 7:
     if(i===7)c.scale(-1,1);
     line(-22,-26,15,0,-22,26,-22,-26);line(27,-26,27,26);break;
    case 8:line(-32,-23,-2,-23,17,-18,28,-5,28,9,22,19,11,24,-23,24);
     line(-16,-38,-34,-23,-16,-9);break;
    case 9:arc(0,0,26,0,turn);arc(0,0,9,0,turn);
     for(let a=0;a<8;a++){line(27,0,34,0);c.rotate(PI/4)}break;
    case 10:line(-32,-27,-21,-31,-14,-21,-13,-12,-21,-3,-11,13,4,21,14,14,25,16,31,27,25,35,8,33,-9,26,-26,8,-35,-14,-32,-27);break;
    case 11:line(-35,-36,-20,-36,-11,-29,-12,-18,-4,-8,-11,-1,-12,15,-27,17,-28,33);
     arc(0,-4,16,-.85,.85);arc(0,-4,31,-.85,.85);break;
    case 12:case 13:line(-24,0,24,0);if(i===12)line(0,-24,0,24);break;
    case 14:case 15:case 16:case 17:
     c.fillText(['OK','SRC','0','0'][i-14],0,-3,116);break;
    case 18:dash();break;
    case 19:line(-41,35,-21,-35);line(41,35,21,-35);line(-16,7,16,7);
     if(i===19)line(-11,-15,11,-15);break;
    case 20:dash();line(-33,-34,-24,-45,24,-45,33,-34);break;
    case 21:line(-45,27,45,-8);line(-26,-3,-28,-19,9,-33,25,-19,-26,-3);
     arc(-15,-3,6,0,turn);arc(19,-15,6,0,turn);break;
    case 22:line(-31,28,-14,-10,11,-10,31,28,-31,28);line(-18,-27,18,-27);break;
    case 23:line(-41,-18,10,-18,27,-28,27,28,10,18,-41,18,-41,-18);break;
   }
   c.restore();
 }
}
export function tractorWheel(wheel,M,H){
 const {group,mesh,mat,line,cable,surface,pack,canvasMap}=H;
 const g=group(wheel);g.name='Smart Dash • multi-function wheel';g.scale.setScalar(.001);
 const hide=leather(mat(0x333336,.024,.426),false),grip=leather(mat(0x313135,.017,.485),true);
 const pad=leather(mat(0x434244,.036,.475),false);
 const vinyl=mat(0x2e3032,.175,.356),shut=mat(0x0a0b0e,.075,.6);
 const key=mat(0x242429,.145,.415),polish=mat(0x57585a,.58,.3);
 const alloy=mat(0xdadbdc,.54,.255),cord=mat(0x9b4840,.04,.67),welt=mat(0x141518,.05,.49);
 const marks=new T.MeshBasicMaterial({map:canvasMap(768,512,legend),color:0xf1ede3,
    alphaTest:.23,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const label=(id,x,y,z,w=7,h=w)=>{
  const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,((id%6)+uv.getX(i))/6,(3-Math.floor(id/6)+uv.getY(i))/4);
  mesh(g,marks,geo,x,y,z);
 };
 // Wrap the four grip sections independently. The top finger rests swell
 // inward into the upper spoke roots; the bottom chord blends into the rim.
 function rim(a,t,d=0){
   const x=cos(a),y=sin(a),palm=fall(y-.377,.128),root=fall(y-.073,.136),lower=fall(y+.509,.12);
   const inside=(1-cos(t))*.5,thick=1.65*palm+1.25*root+lower;
   const r=217.5+(15.5+thick+d)*cos(t)-inside*(palm*8.1+root*10.7+lower*8);
   const bottom=y<-.66?(y+.66)**2*126:0;
   return [r*x,r*y+bottom,(17.8+thick+d)*sin(t)+palm*2.6+root*1.4];
 }
 for(const [a,b,m,count] of [[-.26,.76,grip,38],[.76,PI-.76,hide,58],[PI-.76,PI+.26,grip,38],[PI+.26,turn-.26,hide,88]]){
   const ring=surface(g,m,count,24,(u,v)=>rim(mix(a,b,u),turn*v));
   const uv=ring.geometry.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(b-a)*218/54,uv.getY(i)*1.94);
   cable(g,welt,.74,Array.from({length:33},(_,i)=>rim(a,i*PI/16,.08)));
   for(const t of [1.014,2.492,2.809])
     cable(g,welt,t<2?.68:1.02,Array.from({length:count+1},(_,i)=>rim(mix(a,b,i/count),t,.11)));
 }
 // Submillimetre individual stitches, including a short return between holes.
 for(let i=0;i<229;i++){
   const a=i*turn/229,t=turn/229;
   if(abs(sin(a)-.073)<.107||abs(sin(a)+.51)<.084)continue;
   const p=rim(a,2.487,.49),q=rim(a+t*.67,2.79,.52);
   line(g,cord,.474,p,q);line(g,cord,.367,q,rim(a+t,2.487,.44));
 }
 // Convex injected keys and moulded shells, with rolled edges, undercuts and
 // a subtle crown. All points are in the pad plane. The diagonal spoke caps
 // and their symbols are separate layers above a recessed pocket.
 function panel(m,path,z,depth=5,lip=1,rise=0,ySlope=0){
   const n=path.length,pts=[],area=path.reduce((v,[x,y],i)=>{const p=path[(i+1)%n];return v+x*p[1]-y*p[0]},0);
   if(area<0)path=path.slice().reverse();
   const cx=path.reduce((v,p)=>v+p[0],0)/n,cy=path.reduce((v,p)=>v+p[1],0)/n;
   const w=max(...path.map(([x])=>abs(x-cx))),h=max(...path.map(([,y])=>abs(y-cy)));
   for(let i=0;i<n;i++){
     const [x,y]=path[i];
     const q=j=>{const p=path[(j+n)%n],f=min(.39,(lip+1.07)/hypot(x-p[0],y-p[1]));return[mix(x,p[0],f),mix(y,p[1],f)]};
     const [a,b]=q(i-1),[e,f]=q(i+1);
     pts.push([a,b],[(a+2*x+e)/4,(b+2*y+f)/4],[e,f]);
   }
   const rows=[[1,z-depth],[0,z-depth*.76],[0,z-lip],[.33,z-lip*.29],[1,z],[1.12,z+.04]];
   const geo=surface(g,m,pts.length,rows.length,(u,v,i,j)=>{
     const [x,y]=pts[i%pts.length];
     if(j===rows.length)return [cx,cy,z+rise];
     const [f,k]=rows[j],a=mix(x,cx,min(.38,f*lip/w)),b=mix(y,cy,min(.38,f*lip/h));
     return [a,b,k+(b-cy)*ySlope];
   }).geometry;
   if(m===hide||m===pad){
     const p=geo.attributes.position,uv=geo.attributes.uv;
     for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/54,p.getY(i)/54);
   }
 }
 // Hub housing and central horn pad. Arch curvature is defined in two
 // dimensions, allowing the highlight to wrap around the moulding.
 panel(hide,[[-98,45],[-80,55],[0,58],[80,55],[98,45],[88,-60],[66,-103],[48,-114],[0,-118],[-48,-114],[-66,-103],[-88,-60]],18,64,10);
 function horn(x,t){return [x*(66+t*15),mix(-56,62,t)-(10+t*3)*x*x,43+8*(1-x*x)+2.6*sin(t*PI)];}
 const cap=surface(g,pad,40,24,(u,v)=>horn(u*2-1,v)).geometry;
 const p=cap.attributes.position,uv=cap.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/54,p.getY(i)/54);
 for(const side of [-1,1]){
   for(const t of [0,1]){
     const [x,y,z]=horn(side,t);
     const bead=mesh(g,pad,new T.SphereGeometry(1,14,8),x,y,z-5.2);
     bead.scale.set(4.8,4.8,5.2);
   }
   for(const vertical of [true,false]){
     const lip=surface(g,pad,36,6,(u,v)=>{
       const a=v*PI/2,[x,y,z]=vertical?horn(side,u):horn(2*u-1,(side+1)*.5);
       const out=side*5*sin(a);
       return [x+(vertical?out:0),y+(vertical?0:out),z-7*(1-cos(a))-21*v**8];
     }).geometry;
     const P=lip.attributes.position,U=lip.attributes.uv;
     for(let i=0;i<P.count;i++)U.setXY(i,(P.getX(i)+P.getZ(i)*.37)/54,(P.getY(i)+P.getZ(i)*.79)/54);
   }
 }
 // A pressed, all-black circular centre with a narrow satin bezel in place
 // of a commercial badge. The shallow recess follows the curvature of the pad.
 const ring=(m,rows)=>surface(g,m,60,rows.length-1,(u,v,i,j)=>{
   const [r,z]=rows[j],x=r*cos(turn*u),y=22+r*sin(turn*u);
   return [x,y,z-.00146*x*x-.00078*(y-4)**2];
 });
 ring(welt,[[26,52],[26,54.5],[24,55.2],[21,55]]);
 ring(alloy,[[24.7,54],[24.2,55.6],[23.3,56.1],[22.2,55.4],[21.6,54.8]]);
 ring(polish,[[21.8,55.2],[21,55.8],[20.4,55.9],[19.5,55.5]]);
 const insert=mat(0x151922,.48,.18);
 ring(insert,[[20,55.4],[19.3,56],[17,56.7],[13,57.6],[8,58.3],[3,58.61],[0,58.7]]);
 for(const s of [-1,1]){
   const points=pts=>pts.map(([x,y])=>[x*s,y]);
   // Black moulded spoke roots flare into the leather rim.
   panel(hide,points([[69,43],[123,41],[162,43],[179,44],[188,51],[202,82],[211,-36],[188,-15],[177,-9],[169,-9],[82,-17]]),13,39,9);
   panel(hide,points([[55,-58],[81,-54],[132,-76],[152,-83],[163,-83],[178,-77],[196,-68],[175,-129],[154,-148],[150,-137],[142,-129],[115,-117],[69,-102]]),14,40,8);
   panel(vinyl,points([[73,44],[131,43],[150,45],[165,44],[175,35],[179,16],[176,5],[165,-3],[84,-17],[72,-18]]),27,38,6.6,.85);
   // Swept aluminium blades, following the tapered sides of the airbag.
   const sections=[[84,43,31,5.6],[86,39,35,6.5],[86,19,36,6.6],[84,-5,36,6],
     [81,-16,36,5.3],[79,-27,34,4],[78,-43,33,3.8],[79,-51,32,3.8],
     [83,-57,31,3.6],[91,-62,30,3.4],[103,-66,28,3.1],[141,-79,22,2.9],[151,-81,18,1.9],[154,-82,14,.5]];
   surface(g,alloy,10,sections.length-1,(u,v,i,j)=>{
     const [x,y,z,w]=sections[j],a=sections[max(0,j-1)],b=sections[min(j+1,sections.length-1)];
     const dx=b[0]-a[0],dy=b[1]-a[1],r=hypot(dx,dy),phi=mix(-1.65,1.65,u);
     return [s*(x-w*dy/r*sin(phi)),y+w*dx/r*sin(phi),z+cos(phi)*2.6];
   });
   const path=[[89,44],[90,47],[84,50],[78,48],[66,-59],[68,-69],[76,-61],[80,-30]];
   panel(welt,points(path),29,15,3);
   const surround=[[97,34],[115,37],[142,42],[157,40],[166,34],[170,21],[165,12],[156,7],[119,1],[104,0],[96,3]];
   panel(shut,points(surround),29,8,1.6);
   panel(key,points([[98,32],[114,35],[114,2],[105,1],[98,4]]),31,4.5,1.1);
   panel(polish,points([[115,36],[143,41],[156,39],[165,33],[169,21],[163,13],[156,8],[116,2]]),30.3,5,1.2);
   panel(key,points([[116,35],[143,40],[156,38],[164,32],[168,21],[162,14],[155,9],[117,3]]),32.1,4.5,1.9);
   panel(shut,points([[126,26],[146,29],[150,27],[152,18],[149,15],[127,12]]),33.55,3,.9);
   panel(vinyl,points([[127,25],[146,28],[149,26],[151,18],[147,16],[128,13]]),35.1,3,1);
   label(s<0?15:14,139*s,20.6,35.54,13,9);
   for(const [id,x,y,w] of s<0?[[11,106,26,10],[10,106,10,9],[4,139,33,10],[5,139,10,9],[7,158,23,8],[6,121.2,18.5,7.2]]:
     [[8,106,26,9],[9,106,10,10],[0,139,33,9],[2,139,9,9],[1,158,23,9],[3,121,18,9]])
     label(id,x*s,y,x<114?31.42:32.54,w);
 }
 // Cruise, limiter and following distance module. The two ribbed rollers
 // are modelled separately with a knurled face and polished ends.
 panel(shut,[[-68,-65],[-42,-61],[0,-58],[42,-61],[68,-65],[62,-104],[45,-110],[0,-113],[-45,-110],[-62,-104]],33,42,4);
 for(let i=-2;i<=2;i++){
   const x=22*i;
   const edge=u=>-60.6-.00155*u*u;
   const bottom=u=>-107+.0014*u*u;
   const a=x-10.65,b=x+10.65;
   panel(key,[[a,edge(a)],[b,edge(b)],[b,bottom(b)],[a,bottom(a)]],37.9,9,1.5);
   if(abs(i)===1){
     panel(polish,[[a+.83,-71],[b-.83,-71],[b-.83,-96],[a+.83,-96]],38.8,5,1.25);
     panel(shut,[[a+1,-72],[b-1,-72],[b-1,-95],[a+1,-95]],40,5,2);
     line(g,vinyl,6.3,[a+2,-83,39],[b-2,-83,39]);
     for(let k=-3;k<=3;k++){
       const t=k*.356;
       line(g,k===0?polish:key,k===0?.76:.42,[a+2,-83+6.1*sin(t),39+6.1*cos(t)],[b-2,-83+6.1*sin(t),39+6.1*cos(t)]);
     }
     label(12,x,-66.5,38.34,9);label(13,x,-100.3,38.34,9);
   }else{
     const ids=i<0?[8,18,16]:i>0?[8,21,16]:[19,20,22];
     for(let j=0;j<3;j++)label(ids[j],x,-83+(1-j)*(i?12:14),38.35,i?10:11);
   }
 }
 pack(g);
 for(const m of g.children)if(m.material===marks)m.castShadow=m.receiveShadow=false;
 const day=new T.Color(0xfff3dc),night=new T.Color(0xf2472e);
 return {update(env={}){
   const dim=max(env.night||0,env.sunCover||0,env.bore||0);
   marks.color.copy(day).lerp(night,env.lights?min(1,.18+.82*dim):min(.48,dim));
 }};
}