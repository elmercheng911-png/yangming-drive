import * as T from '../../vendor/three.module.min.js';
import {district} from '../detail/batch.js';

// Street-facing horticultural bays at Shizugawa and Tokura and the open
// canvas store in Jusan-hama. Lengths and orientation from their GSI rings.
export function farmBuildings(group,g,U){
 const kit=district(group,U),{begin,put,at,bar,choose}=kit;
 const structures=[];
 const aluminium=0xb9beba, dark=0x454d46;
 for(const [id,style,raise] of [[107,'glass',.78],[733,'vinyl',.34],[1285,'store',.29]]){
  const [x,z,,,angle]=g.miyagiBuildings[id];
  const c=Math.cos(angle),s=Math.sin(angle),raw=g.miyagiOutlines[id],points=[];
  for(let i=0;i<raw.length;i+=2)points.push([(raw[i]-x)*c+(raw[i+1]-z)*s,(raw[i+1]-z)*c-(raw[i]-x)*s]);
  begin(x,g.height(x,z)+raise,z,angle);choose(0);
  const positions=[],cols=[],cover=style==='store';
  function panel(a,b,e,f,shade){
   for(const p of [a,b,e,a,e,f]){
    positions.push(...at(...p));
    cols.push(shade*.93,shade*.966,shade);
   }
  }
  // Split adjacent growing areas where the building has a setback.
  function bay(start,end,left,right,wall,rise){
   const length=end-start,mid=(left+right)*.5,w=right-left;
   put(0x878681,(start+end)*.5,-1.51,mid,length,3,w);
   put(cover?0x99988f:0x766859,(start+end)*.5,.014,mid,length,.05,w);
   const n=style==='glass'?2:16;
   function section(t){
    const path=[[t,.02,left],[t,wall,left]];
    for(let j=1;j<n;j++){
     let angle=Math.PI*j/n;
     path.push([t,wall+rise*Math.sin(angle),mid-w*.5*Math.cos(angle)]);
    }
    path.push([t,wall,right],[t,.02,right]);return path;
   }
   const steps=Math.ceil(length/(cover?2.4:1.7));
   for(let j=0;j<=steps;j++){
    const t=start+length*j/steps;
    const a=section(t),b=section(t+length/steps);
    for(let i=1;i<a.length;i++){
     const open=cover&&i===a.length-1&&j>=steps-4;
     if(j<steps&&!open)panel(a[i-1],a[i],b[i],b[i-1],i===1||i===a.length-1?.69+.035*(j%2):.85+.05*(j%2));
     if(!open||j===steps-4||j===steps)bar(cover?0xbcb7aa:aluminium,a[i-1],a[i],cover?.071:.043);
     if(j===0&&(i===1||i%4===2||i===a.length-2))bar(dark,a[i],section(end)[i],.064);
    }
   }
   for(const t of cover?[start]:[start,end]){
    const a=section(t);
    for(let j=2;j<a.length-1;j++)panel([t,.02,a[j-1][2]],a[j-1],a[j],[t,.02,a[j][2]],.73);
    for(const k of [-1,1]){
     bar(aluminium,[t,.03,mid+k*1.26],[t,wall+rise*.91,mid+k*1.26],.082);
     bar(aluminium,[t,.05,mid+k*w*.46],[t,wall,mid+k*1.26],.038);
    }
    put(0xcdcdc5,t,wall*.42,mid,.072,wall*.84,2.54);
    bar(dark,[t,wall*.84,mid-1.34],[t,wall*.84,mid+1.34],.095);
    for(let u=-w*.5;u<w*.5;u+=1.34)bar(aluminium,[t,.04,mid+u],[t,wall,mid+u],.042);
   }
   choose(1);
   if(cover){
    for(let j=0;j<=5;j++){
     const u=end-j*length/steps;
     bar(0x575857,[u,wall,left],[u,wall,right],.079);
     for(let k=0;k<8;k++){
      const z=left+w*k/8;
      bar(0x696966,[u,wall,z],[u,wall+rise*Math.sin(Math.PI*(k+1)/8),z+w/8],.047);
     }
    }
    put(0x928b78,end-9.52,wall*.5,mid,.157,wall,w);
    put(0x6f7475,end-9.43,1.57,mid,.1,3.14,4.17);
    put(0xd8d6cd,end-9.365,1.51,mid,.05,2.97,3.95);
    put(0x726e65,end-9.253,1.56,mid,.06,2.97,.066);
    for(let j=0;j<4;j++){
     const u=end-2.58-j*1.49;
     put([0x667548,0x384440,0x3c95c0,0x706653][j],u,.44,right-2.1,.965,.82,1.6);
     put(0x7f9c9f,u,.86,right-2.1,1.00,.082,1.66);
    }
   }else{
    for(let j=1;j<6;j++){
     put(0x65513d,start+length*.5,.15,left+j*w/6,length-2,.28,.84);
     put(j%2?0x3c542b:0x687640,start+length*.5,.37,left+j*w/6,length-2,.22,.72);
    }
   }
   choose(0);
  }
  const ends=points.map(p=>p[0]),sides=points.map(p=>p[1]);
  const lo=Math.min(...ends),hi=Math.max(...ends),l=Math.min(...sides),r=Math.max(...sides);
  if(id===107){
   bay(lo+.13,hi-.41,l,.16,1.68,1.38);
   bay(lo+.31,9.09,.31,r-.14,1.68,1.38);
  }else if(id===733){
   bay(lo+.2,hi-.21,-4.19,r-.12,1.84,2.74);
   put(0xbcc3bb,lo+3.12,1.14,-5.58,5.77,2.37,2.7);
   put(0x6f7777,lo+3.12,2.4,-5.58,5.98,.149,2.91);
  }else bay(lo+.14,hi-.14,l+.1,r-.12,4.39,2.54);
  const skin=new T.BufferGeometry();
  skin.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  skin.setAttribute('color',new T.Float32BufferAttribute(cols,3));skin.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:cover?.85:.34,
   metalness:.036,transparent:!cover,opacity:cover?1:style==='glass'?.48:.655,depthWrite:cover});
  const film=new T.Mesh(skin,mat);film.name='宮城・'+style;film.castShadow=cover;film.receiveShadow=true;group.add(film);
  structures.push({film,x,z});
 }
 const animate=kit.complete();
 return (dt,cam,e,q)=>{
  animate(dt,cam,e,q);
  for(const {film,x,z} of structures)film.visible=(x-cam.position.x)**2+(z-cam.position.z)**2<(q===0?480:1000)**2;
 };
}
