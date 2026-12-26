// Static architecture is batched by district/material. A group bounding box
// can cover several blocks. Keep a CPU copy only for the currently nearby
// batches, and leave the full collision and landmark data untouched.
export function districtDetails(scene){
 const batches=[],live=new Map();
 scene.traverse(m=>{
  if(!m.userData.staticDistrict||!m.isInstancedMesh)return;
  if(!m.boundingSphere)m.computeBoundingSphere();
  batches.push(m);
 });
 function upload(attr,n){
  if(!attr||!n)return;
  attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
 }
 let lastX=Infinity,lastZ=Infinity;
 return camera=>{
  const {x,z}=camera.position;
  if((x-lastX)**2+(z-lastZ)**2<9**2)return;
  lastX=x;lastZ=z;
  for(const m of batches){
   const {center,radius}=m.boundingSphere,mat=m.instanceMatrix,col=m.instanceColor;
   let src=live.get(m);
   if((x-center.x)**2+(z-center.z)**2>(radius+375)**2){
    if(src){
     mat.array.set(src.a);if(col)col.array.set(src.c);
     m.count=src.n;upload(mat,m.count);upload(col,m.count);live.delete(m);
    }
    continue;
   }
   if(!src){
    src={a:mat.array.slice(),c:col?.array.slice(),n:m.count};live.set(m,src);
   }
   let n=0;
   const a=src.a,out=mat.array;
   for(let i=0,j=0;i<src.n;i++,j+=16){
    const dist=(x-a[j+12])**2+(z-a[j+14])**2;
    if(dist>48**2){
     const size2=Math.max(a[j]**2+a[j+1]**2+a[j+2]**2,a[j+4]**2+a[j+5]**2+a[j+6]**2,a[j+8]**2+a[j+9]**2+a[j+10]**2);
     if(dist>Math.min(375**2,48**2+size2*36**2))continue;
    }
    for(let k=0;k<16;k++)out[n*16+k]=a[j+k];
    if(col)for(let k=0;k<3;k++)col.array[n*3+k]=src.c[i*3+k];
    n++;
   }
   m.count=n;upload(mat,n);upload(col,n);
  }
 };
}
