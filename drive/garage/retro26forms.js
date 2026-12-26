// Metric pressings, lens internals and turned sections. Rendered by the kit's
// existing static / steering / two wheel batches, including their occlusion.
import {grid,spline,mesh,seq,cos,sin,signed,tau,PI,side,tube,torus,curve,
        rod,axis,Y,plus,box,ell,iron,ink,gasket,satin,bright} from './forms.js';
const {max,min,sqrt,abs,exp}=Math;
const bell=(x,c,w)=>exp(-(((x-c)/w)**2));
const low=()=>typeof navigator!=='undefined'&&/Android|iPhone|iPad/.test(navigator.userAgent)||
 typeof location!=='undefined'&&new URLSearchParams(location.search).get('mobile')==='1';
const metal=[0xdcdedb,.9,.138],darkAlloy=[0x454544,.67,.286],aluminium=[0x999b96,.76,.339];
// A drawn metal side cover. Vary the depth of the draw towards the upper
// frame rail and return the lower edge to the original mounting flange.
export function pressedCover(profile,s,inside,outer,depth,paint,trim){
 const n=profile.length;
 const centre=profile.reduce((a,p)=>plus(a,p,1/n),[0,0]);
 const ring=curve([profile.at(-1),...profile,profile[0],profile[1]],3).slice(3,-4);
 const point=([y,z],r,x)=>[s*(x+depth*(1-r*r)*(.79+1.87*(z-centre[1])*r)),centre[0]+r*(y-centre[0]),centre[1]+r*(z-centre[1])];
 const rows=[[.93,inside],[.982,inside+.01],[1,outer-.016],[.971,outer-.004],
  [.914,outer],[.725,outer],[.47,outer],[.19,outer],[0,outer]];
 grid(ring.length,rows.length-1,(u,v,i,j)=>point(ring[i],...rows[j]),paint,s<0);
 tube(ring.map(p=>point(p,.988,outer-.008)),.0023,trim,5,true);
}
const specs={
 // Tank knee pocket centre, length, indentation, shoulder and bottom flange.
 cb350:[-.027,.101,.015,.009,.028],
 meteor350:[-.007,.108,.018,.006,.036],
 super650:[.009,.089,.017,.009,.025],
 benelli:[-.016,.076,.008,.004,.032]
};
export function press(id,row,angle,sign=1,offset=0,power=1){
 const [cy,run,cut,crown,flange]=specs[id], [y,w,h,z]=row;
 const c=signed(cos(angle),power),s=signed(sin(angle),power);
 const pocket=bell(y,cy,run)*bell(s,-.21,.54);
 const shoulder=bell(y,.168,.14)*bell(s,.42,.36);
 const scale=min(1,w/.117);
 const section=w+scale*(crown*shoulder-cut*pocket);
 // Tuck the bottom seam back towards the frame. Preserve the crown at the cap.
 const fold=flange*scale*max(0,-s-.52)**1.35;
 return [(section+offset)*c*sign,y,z+s*(h+offset)+fold-.0038*pocket*abs(c)];
}
function loft(rows,point,m,n,steps){
 const k=rows*steps;
 grid(n,k,(u,v)=>point(v*rows,tau*u),m,true);
 for(const t of [0,rows]){
  const rim=seq(n,i=>point(t,tau*i/n));
  mesh(rim,[seq(n,i=>t?n-i-1:i)],m);
 }
 return point;
}
export function reservoir(id,profile,paint,power,n,steps){
 const point=(t,a,d=0)=>press(id,spline(profile,t),a,1,d,power);
 loft(profile.length-1,point,[...paint.slice(0,3),7],low()?36:n,low()?3:steps);
 // Flush folded joint at the underside, no adhesive stripe or badge.
 for(const k of side){
  const a=k>0?-1.206:PI+1.206;
  const seam=seq(38,i=>point((.028+i*.0255)*(profile.length-1),a,.0015));
  tube(seam,.0032,paint,5);
 }
 return point;
}
const seats={
 cb350:[.008,.005,.013,.55],meteor350:[.014,.009,.014,.48],
 super650:[.017,.011,.018,.51],benelli:[.009,.007,.009,.63]
};
export function upholstery(id,pillion,profile,m,power,n,steps){
 const end=profile.length-1, [roll,scallop,taper,waist]=seats[id];
 const point=(t,a,d=0)=>{
  const [y,w,h,z]=spline(profile,t);
  const along=t/end,pitch=sin(PI*along);
  const u=signed(cos(a),power),v=signed(sin(a),power);
  const shoulder=roll*bell(abs(u),.76,.28)*max(0,v)*pitch;
  const cinch=pillion?0:taper*bell(along,.71,.155);
  const relief=pillion?.004:scallop;
  const contour=relief*bell(along,waist,.26)*max(0,v)*abs(u);
  // Rider centre and contact height remain fixed. Roll the upholstery over
  // the return at the edge of the pan, tightening the knee line at the nose.
  return [(w+d-cinch+(pillion?.003:.006)*pitch*max(0,-v))*u,y,
   z+(h+d)*v+shoulder+contour-abs(u)*.005*pitch*max(0,-v)];
 };
 loft(end,point,[...m.slice(0,3),6],low()?28:n,low()?3:steps);
 if(!low()){
  for(const s of side){
   const path=seq(32,i=>point((.041+i*.0295)*end,s>0?-.645:PI+.645,.001));
   tube(path,.0026,[0x131414,.06,.45],5);
  }
 }
 return point;
}
// A rolled lip, intake bevel and light trap behind the exhaust aperture.
// All nozzle positions are local to the physical silencer, not view space.
export function outlet(c,r,tilt,skin,lip,capped=false){
 const axisAt=(t,q,a)=>[c[0]+cos(a)*q,c[1]-t+sin(a)*q*sin(tilt),c[2]+t*Math.tan(tilt)+q*sin(a)*cos(tilt)];
 const layer=(profile,m)=>grid(low()?20:42,profile.length-1,(u,v,i,j)=>{
  const [x,k]=profile[j];return axisAt(x*r,k*r,tau*u);
 },m);
 layer([[-.25,.93],[-.066,1],[.016,.983],[.064,.913],[.065,.806]],skin);
 layer([[.065,.806],[.042,.762],[.011,.698],[-.098,.657]],lip);
 if(capped){
  axis(axisAt(.00075,0,0),[0,-1,Math.tan(tilt)],r*.712,.0006,ink,28);
  return;
 }
 layer([[-.098,.657],[-.33,.658],[-.63,.539]],[0x10100f,.12,.766]);
 axis(axisAt(-.616*r,0,0),[0,-1,Math.tan(tilt)],r*.551,.002,ink,24);
}
// Shaped reflectors behind a separate transparent curved lens. Facets face
// outward and narrow into the socket, with a non-emissive edge at rest.
export function reflector(p,R,depth,count,shade){
 const anchor=(r,a,d)=>plus(p,[r*cos(a),d,r*sin(a)]);
 for(let k=0;k<count;k++){
  const a=tau*k/count,span=tau/count;
  grid(3,3,(u,v)=>{
   const t=.24+.76*v;
   return anchor(R*t,a+u*span,-depth*(1-t*t)-.0022*sin(PI*u));
  },k%3===0?aluminium:k%3===1?bright:satin,false,false);
 }
 torus(p,R,.0018,metal,'y',44,5);
 const rear=plus(p,Y,-depth*.84);
 axis(rear,Y,R*.27,.012,darkAlloy,26);
 torus(plus(rear,Y,.006),R*.235,.0019,bright,'y',24,6);
 if(shade){
  // Offset the dipped-beam cap above the bulb.
  ell(plus(p,Y,.001),[R*.225,.009,R*.194],'head',20,8);
  ell(plus(p,[0,.008,.004]),[R*.151,.004,R*.134],metal,18,6);
  rod(plus(p,[0,.004,-R*.14]),plus(p,[0,-.005,-R*.395]),.0023,iron,6);
 }else ell(plus(p,Y,.002),[R*.292,.009,R*.288],'head',26,10);
}
export function ledOptic(id,p,R){
 const honda=id==='cb350';
 const cup=honda?[0x30353b,.65,.205]:[0x202530,.72,.238];
 axis(plus(p,Y,-.023),Y,R,.008,cup,48);
 torus(plus(p,Y,-.002),R-.003,.0032,honda?bright:'head','y',52,6);
 // Recessed high and low beam optics. CB has vertical facet banks,
 // Super Meteor moulded horizontal light guides with a solid centre blade.
 for(const s of side){
  const count=honda?11:7;
  for(let j=0;j<count;j++){
   const lo=(j+.029)/count,hi=(j+.971)/count;
   grid(3,3,(u,v)=>{
    let x,y,z;
    if(honda){
     x=R*1.815*((lo+(hi-lo)*u)-.5);
     z=s*(.010+(sqrt(max(0,(R-.008)**2-x*x))-.01)*v);
     y=-.013+.012*(v*v+.25*abs(u-.5));
    }else{
     z=s*(.012+(R-.022)*(lo+(hi-lo)*v));
     x=sqrt(max(0,(R-.007)**2-z*z))*(2*u-1);
     y=-.017+.014*(.65*(2*u-1)**2+.35*v);
    }
    return plus(p,[x,y,z]);
   },j%2===0?aluminium:metal,s>0,false);
   if(honda){
    const x=(j-5)*R*.149,h=sqrt((R-.01)**2-x*x)-.013;
    box(plus(p,[x,-.001,s*(.011+h*.5)]),[.0035,.003,h],'head');
   }else{
    const z=s*(.013+(R-.022)*hi),w=2*sqrt((R-.008)**2-z*z);
    box(plus(p,[0,-.001,z]),[w,.004,.0028],j===0||j===4?bright:'head');
   }
  }
 }
 box(plus(p,Y,.001),[R*2,.009,honda?.017:.019],cup,null,.003);
 box(plus(p,Y,.006),[R*1.85,.002,honda?.0042:.0023],honda?bright:darkAlloy);
 if(honda)for(const s of side)box(plus(p,[0,.002,.012*s]),[R*1.82,.003,.003],'head');
}
// Turned seals follow the fork in its own coordinate frame. At full steering
// lock these are still coaxial with the original moving stanchions.
export function wiper(p,dir,r,upside=false){
 const along=dir.map(v=>v/Math.hypot(...dir)*(upside?-1:1));
 const q=d=>plus(p,along,d);
 rod(q(-.006),q(.002),r*1.38,gasket,22,r*1.22);
 rod(q(.002),q(.005),r*1.22,iron,22,r*1.06);
 torus(q(.005),r*1.057,.0011,gasket,along,22,5);
}
export function rimTurn(y,z,x,diameter,spoked=false){
 if(low())return;
 const R=diameter*.5;
 for(const s of side){
  // Wire wheels have a rounded curled bead. Cast rims receive machined lands.
  const u=s*(x+.0003);
  torus([u,y,z],R-.011,.0014,spoked?metal:darkAlloy,'x',66,4);
  if(!spoked)torus([u,y,z],R-.009,.00077,aluminium,'x',66,4);
 }
}
