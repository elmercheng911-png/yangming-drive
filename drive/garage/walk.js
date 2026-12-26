// The furniture plan uses +X at the door. The built model faces -X on the rig.
const {min,max,hypot,ceil,sin}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
export function walker(){
 const held=new Set();
 let plan,x,z,stride=0,bob=0;
 const reset=(w)=>{plan=w;[x,z]=w.start;held.clear();stride=bob=0};
 const stop=()=>held.clear();
 const key=(k,on)=>on?held.add(k):held.delete(k);
 function clear(a,b){
   const r=.134;
   if(!plan||Math.abs(a)>1.15-r||b<-.805+r||b>11.17-r)return false;
   for(const [l,h,f,t] of plan.blocks){
    const dx=clamp(a,l,h)-a,dz=clamp(b,f,t)-b;
    if(dx*dx+dz*dz<r*r)return false
   }
   return true
 }
 function advance(dt,yaw){
   const forward=+held.has('KeyW')-held.has('KeyS'),right=+held.has('KeyD')-held.has('KeyA');
   const dist=dt*1.31/max(1,hypot(forward,right));
   const dx=dist*(forward*Math.sin(yaw)-right*Math.cos(yaw));
   const dz=-dist*(forward*Math.cos(yaw)+right*Math.sin(yaw));
   const n=max(1,ceil(hypot(dx,dz)/.027)),X=x,Z=z;
   for(let i=0;i<n;i++){
    if(clear(x+dx/n,z))x+=dx/n;
    if(clear(x,z+dz/n))z+=dz/n;
   }
   const travelled=hypot(x-X,z-Z);
   stride+=travelled*9.6;bob+=((travelled>.0001?sin(stride)*.011:0)-bob)*min(1,dt*13);
 }
 function place(eye,look){
   eye.set(-x,3.062+bob,z);look.copy(eye);look.z-=1;
 }
 return {advance,place,clear,key,stop,reset,get at(){return [x,z]}}
}
