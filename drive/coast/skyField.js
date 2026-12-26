// GPU bake of terrain and roof silhouettes in the route coordinate system.
// A record contains sky factors for three eye heights and the far horizon in
// 96 azimuths. Nearby geometry still casts real-time shadows on the vehicle.
export async function skyField(geo){
 const mountain=geo.id==='jinshan',paths=mountain?geo.network.paths:[geo];
 const response=await fetch(mountain?new URL('../jinshan/mountainSky.bin',import.meta.url):new URL('./coastSky.bin',import.meta.url));
 if(!response.ok)throw Error('道路天空光載入失敗');
 const v=new Uint8Array(await response.arrayBuffer());
 const stride=99,az=96;
 const offsets=new Map();
 let count=0;
 for(const track of paths){offsets.set(track,count);count+=track.route.length}
 if(v.length!==stride*count)throw Error('道路光照資料與道路版本不符');
 const mix=(a,b,t)=>a+(b-a)*t;
 const sat=x=>Math.min(1,Math.max(0,x));
 const smooth=x=>x*x*(3-2*x);
 return function shade(fix,e,car,track,nav){
  const s=nav.s;
  const i=fix.index,k=(offsets.get(track)+i)*stride,t=sat((fix.progress-s[i])/(s[i+1]-s[i]));
  const read=j=>mix(v[k+j],v[k+stride+j],t)/255;
  const use=(1-smooth(sat((fix.offset-11)/29)))*(1-(e.bore||0));
  const sky=mix(read(0),read(['scania','fh16','actros'].includes(car.vehicle)?2:1),.8);
  e.coastSky=1-use*(1-sky);
  const sun=e.sun;
  const azimuth=((Math.atan2(sun.z,sun.x)/(2*Math.PI)+1)*az-.5);
  const p=Math.floor(azimuth),a=read(3+p%az),b=read(3+(p+1)%az);
  const clearance=Math.asin(Math.min(1,sun.y))-mix(a,b,azimuth-p)*Math.PI*.5;
  // A soft penumbra for distant silhouettes. The live shadow map handles
  // local trees, roofs and railings, including the tunnel portals.
  e.coastDirect=sun.y<=0?1:mix(1,smooth(sat(.5+clearance/.062)),use);
 };
}