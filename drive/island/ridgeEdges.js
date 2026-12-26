// Cross sections from qualitative field checks. Distances in the unchanged OSM chain.
// No photo pixels. These are local estimates only; unverified gaps keep the base game.
import {tween} from '../taroko/passWorks.js';
const {min,max,ceil,abs,sin}=Math;
// road distance, uphill edge treatment, valley edge treatment
const sites=[
 [12500,'anchors','blocks'],[13500,'trench','beam'],[14500,'grid','beam'],[15500,'green','blocks'],
 [16500,'shutter','beam'],[18500,'shutter','open'],[19500,'grid','short'],[20500,'trench','beam'],
 [21500,'trench','beam'],[22356.5,'green','beam'],[22895.5,'trench','short'],[24668.1,'mesh','beam'],
 [25500,'trench','beam'],[26500,'anchors','beam'],[27500,'trench','beam'],[28500,'trench','beam'],[29500,'trench','beam'],
 [30552,'green','blocks'],[31500,'green','beam'],[32500,'trench','beam'],[33440,'trench','beam'],
 [34500,'shutter','short'],[35500,'low','beam'],[36500,'shutter','beam'],[37500,'grid','beam']
];
export function edgeType(m){
 for(const line of sites)if(m>=line[0]-8&&m<=line[0]+37)return line;
 return null
}
export function mountainEdge(G,a,b,d,site,rail,rise){
 const [km,hill,drop]=site,type=d>0?hill:drop;
 const flat=(k,x,y,u,v,color)=>G.band(k,a,b,d*(a.w+x),y,d*(a.w+u),v,color,d*(b.w+x),d*(b.w+u));
 const slab=(k,x,y,v,H,col)=>G.box(k,a,b,d*(a.w+x),y,d*(a.w+v),H,col,d*(b.w+x),d*(b.w+v),false);
 const repeat=(spacing,fn)=>{
  for(let j=ceil(a.m/spacing);j*spacing<b.m;j++){
   const m=j*spacing;
   fn((x,y,v,H,col,l,k=1)=>{const p=tween(a,b,m-l/2),q=tween(a,b,m+l/2);G.box(k,p,q,d*(p.w+x),y,d*(p.w+v),H,col,d*(q.w+x),d*(q.w+v))},j)
  }
 };
 if(type==='beam'){rail(G,a,b,d,false);return}
 if(type==='open')return;
 if(type==='short'||type==='blocks'){
  const H=type==='blocks'?.826:.61;
  flat(5,.16,-.28,.16,.18,0x605e4e);
  flat(5,.16,.18,.33,H-.08,type==='short'?0x64654e:0x958d77);
  flat(5,.33,H-.08,.33,H,0x7c7967);
  flat(5,.33,H,.62,H,0xaaa48f);
  flat(5,.62,H,.68,-.32,0x878574);
  repeat(3.62,(box,i)=>{
    box(.156,.08,.337,H+.005,0x454538,.019,5);
    if(km===12500)box(.277,H-.185,.315,H-.066,0xd79344,.69,3);
    if(i%2===0){box(.38,H,.45,H+.153,0xb5afa1,.055);box(.365,H+.085,.465,H+.155,0xc07627,.082,3)}
  });return
 }
 // Side ditch: the old shadow lip is retained below the surface.
 flat(5,.01,.016,.15,.031,0x73716a);flat(1,.15,.029,.535,.03,0x1c2424);
 slab(5,.535,-.26,.714,.118,0x777369);
 if(type==='grid'||type==='anchors'){
  for(const x of [.152,.341,.52])slab(1,x,.034,x+.018,.047,0x626969);
  repeat(.115,box=>box(.156,.027,.52,.042,0x545857,.037))
 }
 if(type==='trench')return;
 if(type==='low'){slab(5,.56,-.28,.86,.64,0x858379);return}
 const tall=type==='anchors'||type==='shutter';
 const H=min(tall?2.64:2.01,max(tall?1.45:.73,rise*.49+.49));
 const end=.726+H*(tall?.218:.332);
 const green=type==='green',mesh=type==='mesh';
 const foot=green?0x536039:mesh?0x5a5d4a:type==='shutter'?0x64635b:0x908d7d;
 flat(5,.695,-.14,end,H,foot);flat(5,end,H,end+.54,H,green?0x67723e:0x9b9885);
 flat(5,end+.54,H,end+.39,-1.21,foot);
 const at=y=>.695+(end-.695)*(y+.14)/(H+.14);
 if(green||mesh){
  for(let i=0;i<8;i++){
   const y=.133+(H-.163)*i/8,r=y+(H-.16)/8;
   flat(5,at(y)-.018,y,at(r)-.012,r,[0x45522e,0x656b37,0x555f31,0x495634][(i+Math.floor(a.m))%4]);
  }
  if(mesh)repeat(.36,box=>{for(let i=0;i<8;i++){const y=.14+i*(H-.17)/8;box(at(y)-.026,y,at(y)+.014,y+.05,0x85857d,.044)}});
  else repeat(.24,(box,i)=>{const h=.085+.089*(1+sin(i*1.66));box(end-.115,H-.14,end+.04,H+h,0x515f35,.129,5)});
  return
 }
 for(let y=.44;y<H-.04;y+=.61)flat(5,at(y)-.006,y,at(y+.018)-.006,y+.018,0x454741);
 repeat(2.78,(box,j)=>{
  for(let y=.18;y<H-.11;y+=.31)box(at(y)-.022,y,at(y)+.039,min(H,y+.306),0x444741,.026,5);
  if(type==='anchors'){
   const y=min(1.32,H-.28),x=at(y);
   box(x-.21,y-.188,x+.089,y+.193,0x767266,.405,5);
   box(x-.265,y-.111,x-.20,y+.112,0x535558,.219);
   box(x-.32,y-.068,x-.25,y+.068,0x727b78,.126)
  }
 })
}

