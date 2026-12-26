// Derive the edge of the tread from the generated wheel profiles instead
// of assuming every motorcycle has the same rim size. Local metres, no
// extra draw calls. The R18 already has cut sipes on the actual crown.
export function treadDress(parts,data,id){
 const repeats={x350:30,cb350:39,mt800:26,cb200x:29,super650:36,meteor350:37,benelli:42,gogoro:30,r18:36};
 const {abs,cos,sin,hypot,PI}=Math;
 for(const front of [false,true]){
  const wheel=parts[front?'front':'rear'];if(!wheel)continue;
  const {p,n,f,rgb,idx}=wheel;
  const z=(front?-1:1)*data.wheelbase*.5,y=data.radii[front?0:1];
  const radial=[];
  for(let i=0;i<p.length;i+=3){
   const x=abs(p[i]),h=hypot(p[i+1]-y,p[i+2]-z);
   if(f[i+1]<164||x>.135||h<y*.84||h>y+.01||rgb[i]>.12)continue;
   const k=Math.round(1000*x);
   radial[k]=Math.max(radial[k]||0,h);
  }
  const pairs=[];
  for(let j=0;j<radial.length;j++)if(radial[j])pairs.push([j*.001,radial[j]]);
  if(pairs.length<3)continue;
  const w=pairs.at(-1)[0],count=repeats[id]||32;
  function radius(x){
   let j=1;while(j<pairs.length-1&&pairs[j][0]<x)j++;
   const [a,b]=pairs[j-1],[c,d]=pairs[j];
   return b+(d-b)*Math.max(0,Math.min(1,(x-a)/(c-a)));
  }
  function strip(side,num,width,at,light){
   let k=p.length/3;
   for(let j=0;j<=num;j++){
    const [x,h,t]=at(j/num),u=cos(t),v=sin(t);
    for(const direction of [-1,1]){
     const theta=t+width*direction;
     p.push(side*x,y+h*cos(theta),z+h*sin(theta));
     n.push(side*.34,u*.94,v*.94);
     rgb.push(light,light*1.03,light*1.07);f.push(0,205,0);
    }
    if(j)idx.push(k-2,k-1,k,k-1,k+1,k);
    k+=2;
   }
  }
  for(const side of [-1,1]){
   if(id!=='r18'&&id!=='x350')for(let k=0;k<count;k++){
    const sector=2*PI/count,begin=(k+.23*side)*sector;
    strip(side,7,id==='mt800'?.008:.005,t=>{
     const x=w*(.14+.69*t);
     const arc=id==='mt800'||id==='cb200x'?.3*t+.11*sin(t*PI*2):.62*t-.18*t*t;
     return [x,radius(x)+.001,begin+sector*arc];
    },.0021);
   }
   // Low-profile moulded sidewall date plaques, no manufacturer characters.
   const h=radius(w)-.008;
   if(!(h>.1&&w>.03))continue;
   for(let j=0;j<8;j++){
    const t=j*PI*.25;
    const off=.0008,base=p.length/3;
    for(const a of [t,t+.043])for(const r of [h,h+.004]){
     p.push((w+off)*side,y+r*cos(a),z+r*sin(a));
     n.push(side,0,0);rgb.push(.021,.022,.022);f.push(0,187,0);
    }
    idx.push(base,base+1,base+2,base+1,base+3,base+2);
   }
  }
 }
}
