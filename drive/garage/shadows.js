import * as T from '../vendor/three.module.min.js';

// Orthographic shadow slices. Integrate the silhouette over a broad rectangular
// light, progressively blurring each height band by its distance to the ground.
export function studioShadow(root){
 const n=512,scale=n/3.85;
 const layers=Array.from({length:7},()=>new Uint8Array(n*n));
 const p=new T.Vector3();
 root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.geometry)return;
  const {index,attributes:{position:pos}}=o.geometry;
  if(!index)return;
  const pts=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
   pts[3*i]=n*.5+(p.x-.48*p.y)*scale;
   pts[3*i+1]=n*.5-(p.z+.32*p.y)*scale;
   pts[3*i+2]=p.y;
  }
  for(let i=0;i<index.count;i+=3){
   const a=3*index.array[i],b=3*index.array[i+1],c=3*index.array[i+2];
   const x=pts[a],y=pts[a+1],X=pts[b],Y=pts[b+1],u=pts[c],v=pts[c+1];
   const h=(pts[a+2]+pts[b+2]+pts[c+2])/3;
   const mask=layers[h<.035?0:h<.1?1:h<.2?2:h<.38?3:h<.62?4:h<.95?5:6];
   const area=(X-x)*(v-y)-(Y-y)*(u-x);
   if(Math.abs(area)<.08)continue;
   for(let j=Math.ceil(Math.min(y,Y,v));j<=Math.max(y,Y,v);j++)
    for(let k=Math.ceil(Math.min(x,X,u));k<=Math.max(x,X,u);k++){
     const s=((k-x)*(v-y)-(j-y)*(u-x))/area,t=((j-y)*(X-x)-(k-x)*(Y-y))/area;
     if(s>=0&&t>=0&&s+t<=1)mask[k+j*n]=255;
    }
  }
 });
 const tmp=new Float32Array(n*n);
 function pass(input,output,r){
  for(let y=0;y<n;y++){
   const row=y*n;
   let sum=0;
   for(let i=0;i<r;i++)sum+=input[row+i];
   for(let x=0;x<n;x++){
    if(x+r<n)sum+=input[row+x+r];
    if(x>r)sum-=input[row+x-r-1];
    output[y+n*x]=sum/(r*2+1);
   }
  }
 }
 const data=new Uint8Array(n*n*4);
 for(let i=0;i<layers.length;i++){
  const a=new Float32Array(layers[i]),radius=[1,4,8,13,23,35,46][i];
  for(let j=0;j<3;j++){pass(a,tmp,radius);pass(tmp,a,radius)}
  const gain=[.69,.36,.25,.235,.205,.18,.175][i];
  for(let j=0;j<a.length;j++){
   const k=j*4+3;
   data[k]=Math.round(255-(255-data[k])*(1-gain*a[j]/255));
  }
 }
 const map=new T.DataTexture(data,n,n);
 map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
 const shade=new T.Mesh(new T.PlaneGeometry(n/scale,n/scale),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
 shade.position.y=-.001;shade.rotation.x=-Math.PI/2;shade.renderOrder=-2;
 return shade;
}
