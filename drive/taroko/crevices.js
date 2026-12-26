// Stem and blade geometry is deterministic and anchored to actual bank
// vertices. It represents sparse rock plants, not a species survey.
import * as T from '../vendor/three.module.min.js';
export function creviceLeaves(){
 const mat=new T.MeshStandardMaterial({roughness:.89,vertexColors:true,side:T.DoubleSide});
 const {sin,cos,floor}=Math;
 const random=x=>{const v=sin(7.345*x+1.23)*4134.42;return v-floor(v)};
 return (parent,sites)=>{
  const xyz=[],color=[],idx=[];
  for(const [x,y,z,nx,nz,key,scale] of sites){
   const hue=random(key-7),spread=.2+.63*random(key+1),count=10+floor(random(key+5)*12);
   const r=.015+.031*hue,g=.049+.075*hue,b=.009+.017*hue;
   for(let i=0;i<count;i++){
    const id=key+i*16,t=i/count,a=(random(id+3)-.5)*2.98,
     ax=nx*cos(a)-nz*sin(a),az=nz*cos(a)+nx*sin(a),
     length=scale*(.39+.58*random(id+1)),arc=(.1+.69*random(id+2))*length,
     drop=length*(.22+spread*t*1.53),w=(.044+.038*random(id+4))*(.4+length);
    const k=xyz.length/3,brightness=.53+.92*random(id+6);
    const v=(h,s,n,u)=>{xyz.push(x+length*h*ax-az*w*s,y+n,z+length*h*az+ax*w*s);color.push(r*u*brightness,g*u*brightness,b*u*brightness)};
    v(0,0,0,.38);v(.45,-1,arc*.89-drop*.23,.84);v(.45,0,arc-drop*.23,1.35);v(.45,1,arc*.87-drop*.26,1.04);v(1,0,arc-drop,1.23);
    idx.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
  const plant=new T.Mesh(geo,mat);plant.name='岩隙・草叢';plant.receiveShadow=true;
  parent.add(plant);
 };
}
