const {sin,cos,atan2,max,min,hypot,PI}=Math;
// March 2026 street-level additions absent from the selected GSI polygons.
// Local +Z looks back at the road. Local -X follows the rider's direction.
export function annexes(d,g){
 const {put,bar,begin,at,face,choose}=d;
 const stations=g.stations||[0];
 if(stations.length===1)for(let i=1;i<g.route.length;i++){
  const a=g.route[i-1],b=g.route[i];
  stations.push(stations[i-1]+hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));
 }
 function site(s,offset,w,depth,front,rear){
  const i=stations.findIndex(v=>v>s)-1,t=(s-stations[i])/(stations[i+1]-stations[i]);
  const a=g.route[i],b=g.route[i+1];
  const angle=atan2(b[2]-a[2],b[0]-a[0]);
  const x=a[0]+(b[0]-a[0])*t-sin(angle)*offset,z=a[2]+(b[2]-a[2])*t+cos(angle)*offset;
  const roadY=a[1]+(b[1]-a[1])*t;
  const y=max(roadY-.08,g.height(x,z)+.097);
  begin(x,y,z,angle-PI);
  const coord=(x,z)=>{
   const [u,,v]=at(x,0,z);
   const ground=max(roadY-.15,g.height(u,v)),k=min(1,max(0,(z-depth/2-.35)/(front-depth/2-.35)));
   return [u,max(ground+.032,y+(ground+.034-y)*k),v,x*.556,z*.556];
  };
  for(let i=-6;i<6;i++)for(let j=0;j<9;j++){
   const x0=(w+2.3)*i/12,x1=(w+2.3)*(i+1)/12;
   const a=-rear+j*(front+rear)/9,b=-rear+(j+1)*(front+rear)/9;
   face('gravel',0xe0dede,[coord(x0,a),coord(x0,b),coord(x1,b),coord(x1,a)]);
  }
  const bed=min(g.height(x,z)-rear*1.35,y-1);
  put(0x938e84,0,(bed-y)/2-.154,(front-rear)/2,w+2.23,y-bed+.114,front+rear-.04);
  put(0x9d9a91,0,-.228,0,w+.13,1.126,depth+.13);
  put(0xbcbbb2,0,.31,0,w+.163,.116,depth+.163);
  return (x,z)=>coord(x,z)[1]-y;
 }
 function panel(kind,tint,p,q,r,s){
  const size=kind==='brick'?2.47:1.974;
  const vertex=(v,u)=>[...at(...v),u/size,v[1]/2.7];
  const length=hypot(p[0]-q[0],p[2]-q[2]);
  face(kind,tint,[vertex(p,0),vertex(q,length),vertex(r,length),vertex(s,0)]);
 }
 function boards(kind,color,x,z,X,Z,h,H=h,bottom=.36){
  panel(kind,color,[x,bottom,z],[X,bottom,Z],[X,H,Z],[x,h,z]);
 }
 function rail(x,z,ground){
  const radius=.147,H=.689,Y=H-radius,w=.606;
  for(const side of [-1,1]){
   const px=x+side*w;
   put(0x9b9a93,px,ground+.047,z,.178,.136,.178,'tube');
   put(0xacaeaa,px,ground+Y/2,z,.058,Y,.058,'metal');
   put(0xe0ad35,px,ground+.37,z,.062,.112,.062,'tube');
   put(0xbd5937,px,ground+.306,z,.062,.025,.062,'tube');
   let prev=[px,ground+Y,z];
   for(let i=1;i<=6;i++){
    const a=i*PI/12,next=[x+side*(w-radius+radius*cos(a)),ground+Y+radius*sin(a),z];
    bar(0xb7bcb8,prev,next,.062,'metal');prev=next;
   }
  }
  bar(0xb7bcb8,[x-w+radius,ground+H,z],[x+w-radius,ground+H,z],.061,'metal');
 }
 // Roadside plant room. Face ridges run across the roof slope.
 {
  const base=site(24861,12,7.3,4.1,6.36,3.4);
  const masonry=0xe7e0c8,metal=0x3b4247,trim=0x4b504e;
  for(const sign of [-1,1]){
   boards('brick',masonry,-3.65,sign*2.05,3.65,sign*2.05,3.07);
   boards('brick',masonry,sign*3.65,-2.05,sign*3.65,0,3.07,3.73);
   boards('brick',masonry,sign*3.65,0,sign*3.65,2.05,3.73,3.07);
   put(metal,0,3.345,sign*1.197,8.017,.133,2.523,'sheet',sign*.311);
   put(0x343a3d,0,2.895,sign*2.398,8.069,.154,.085);
   put(0xcac6b5,sign*3.64,1.61,2.04,.104,2.62,.1);
  }
  put(0x4c5357,0,3.782,0,8.066,.117,.167);
  for(let j=0;j<2;j++){
   const x=-1.91+j*3.95;
   put(trim,x,1.755,2.075,.589,1.611,.123);
   put(0x465359,x,1.755,2.141,.477,1.495,.026);
   for(const s of [-1,1])put(0x262e30,x+s*.241,1.755,2.176,.036,1.521,.042);
   put(0x879394,x,2.145,2.178,.475,.038,.042);
   put(0x8d8e84,x,.945,2.164,.675,.074,.235);
   put(0x655e50,x,2.613,2.161,.664,.076,.234);
  }
  put(0x5e6262,-3.704,1.37,-.325,.153,2.256,1.205);
  put(0xbcbeb8,-3.789,1.37,-.325,.079,2.114,1.083);
  put(0x4c514c,-3.872,1.291,.041,.067,.391,.034);
  put(0xb9b8ad,-4.011,.112,-.325,.721,.294,1.43);
  put(0x84837d,-4.239,.053,-.325,.594,.155,1.54);
  put(0x636766,-4.008,2.658,-.325,.746,.087,1.449);
  choose(1);
  for(let i=-11;i<=11;i++)for(let s of [-1,1])
   bar(0x5b6264,[i*.353,3.8,0],[i*.353,3.034,s*2.41],.033,'box');
  for(let s of [-1,1]){
   put(0x7b7e7a,s*3.391,1.522,2.159,.083,2.858,.083,'metal');
   bar(0x7b7e7a,[s*3.391,2.662,2.16],[s*3.391,2.913,2.371],.084,'metal');
   put(0x74797a,s*3.619,1.734,-2.069,.138,2.519,.079);
  }
  for(let k=-2;k<=2;k++)rail(k*1.614,5.081,base(k*1.614,5.081));
 }
 // Timber works. The central loading opening recesses 1.6 m behind the
 // finished facade, under a continuous sheet-metal monopitch and rafters.
 {
  site(23601,11,8,4.6,5.29,3.43);
  const c=0xe3bb77,end=0xcfa366,beam=0x83613e,wood=0x8d6740,shadow=0x4b3928,gun=0x424a50;
  const pitch=.152,top=z=>3.146+z*pitch;
  boards('cedar',end,-4,-2.3,4,-2.3,top(-2.3));
  for(let s of [-1,1]){
   const x=s*4;
   boards('cedar',c,x,-2.3,x,2.3,top(-2.3),top(2.3));
   boards('cedar',c,x,2.3,s*1.77,2.3,top(2.3));
   boards('cedar',wood,s*1.77,2.3,s*1.77,.672,top(2.3),top(.672));
   put(beam,s*1.779,1.888,2.328,.149,3.173,.168);
   put(beam,x,1.883,2.309,.134,3.19,.123);
   put(beam,x,1.491,-2.279,.136,2.621,.136);
   put(wood,s*2.894,.486,2.344,2.25,.137,.115);
   for(let j=0;j<2;j++){
    put(wood,x,1.435+j*.781,2.276,.138,.095,.139);
    put(wood,s*3.944,1.448+j*.811,-.018,.194,.073,4.612);
   }
  }
  boards('cedar',shadow,-1.77,.672,1.77,.672,top(.672));
  boards('cedar',c,-1.77,2.3,1.77,2.3,top(2.3),top(2.3),2.831);
  put(beam,0,2.833,2.342,3.655,.137,.147);
  put(0x76614c,0,1.39,.716,2.216,2.116,.084);
  put(0x403e37,-.376,1.383,.766,1.309,2.069,.054);
  put(0x5a6664,-.357,1.837,.811,1.146,.965,.031,'glass');
  put(0x6b5a42,.456,1.38,.767,.052,2.061,.071);
  put(0x93877b,0,.355,1.46,3.545,.058,1.653);
  put(0x96958d,0,.136,2.686,3.711,.324,.824);
  put(0x898678,0,.067,3.168,3.811,.187,.323);
  const length=6.374,z=.551;
  put(gun,0,top(z)+.136,z,8.961,.118,length*hypot(1,pitch),'sheet',-atan2(pitch,1));
  put(0x363f45,0,top(3.738)+.054,3.734,9.017,.214,.106);
  put(wood,0,top(2.351)-.047,2.364,8.85,.198,.216);
  put(0x706656,0,top(-2.626)+.064,-2.619,8.99,.165,.163);
  choose(1);
  for(let j=-9;j<=9;j++){
   const x=j*.483;
   put(0xb18455,x,top(z)-.037,z,.099,.184,length*hypot(1,pitch),'box',-atan2(pitch,1));
   put(0x5a6265,x,top(z)+.211,z,.038,.033,length*hypot(1,pitch),'box',-atan2(pitch,1));
  }
  for(let j=0;j<=5;j++)put(beam,0,top(-2.21+j*1.077)-.138,-2.21+j*1.077,8.84,.077,.071);
  for(let s of [-1,1]){
   bar(beam,[s*1.775,2.662,2.357],[s*1.775,3.452,3.172],.099,'box');
   for(let k=0;k<11;k++)put(0xb99262,s*(1.893+k*.197),1.927,2.324,.018,2.847,.025);
  }
  put(0x685137,2.904,1.74,2.344,1.219,.773,.097);
  put(0x777570,2.904,1.74,2.407,1.078,.656,.048,'glass');
  put(0x654f39,2.904,1.313,2.448,1.298,.089,.258);
  for(let j=0;j<5;j++)put(0xb38a55,-1.347,.481+j*.161,1.466,.596,.146,1.323);
  for(let j=0;j<4;j++)put(0xc1945c,1.414,.657+j*.174,1.426,.449,.162,1.424);
 }
}
