// Sunhai remains. OSM support nodes 11715527950–952 and 11715527945–946.
// Form only, 2023-04-16 field photograph (no image assets used):
// https://xn--kwr22her7a6qdvs6a.tw/moutainphoto/action6/1120416-05.JPG
// Two tall cylinders, one low remnant, and an open portal on a stone slope.
// Heights, damage patterns, assignment of the low stump and hidden faces
// are artistic estimates. No road deck or spanning cables in this model.
const {sin,cos,PI}=Math;
function noise(seed){
 let n=seed;
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}

// Keep the shared weather/rain uniforms, but only age the river structures.
// River level near the crossing is ~455.35 m in the shipped river.json.
export function mineralSurface(material){
 const base=material.onBeforeCompile;
 material.metalness=.007;
 material.roughness=.91;
 material.customProgramCacheKey=()=>'danda-sunhai-aggregate-1';
 material.onBeforeCompile=function(program,renderer){
  base.call(this,program,renderer);
  if(!program.uniforms.ddCloud)return;
  program.fragmentShader=program.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec2 shUV=ddPos.xz+vec2(.023,-.057)*ddPos.y;
   float shRun=texture2D(ddCloud,shUV*.64).g;
   float shGravel=texture2D(ddGrain,ddSlab*2.4).r;
   float shBand=ddPos.y-455.35+.45*(ddWash-.5)+.2*(shRun-.5);
   float shMoist=1.-smoothstep(.21,1.35,shBand);
   float shStreak=1.-smoothstep(.18,.43,shRun+.15*(ddAge-.5));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.77,.73,.64),shStreak);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.65,.69,.56),shMoist);
   diffuseColor.rgb*=.84+.32*shGravel;
   roughnessFactor-=.12*shMoist;
  `);
 };
 return material;
}

export function piers({face,bar}){
 const rand=noise(951), n=36;
 // Heights relative to the original virtual crossing; the river is ~14.6m lower.
 for(const [x,h,r] of [[-29.6,-11.56,1.38],[-12.74,-5.4,1.30],[17.19,-6.12,1.32]]){
  const radial=(i,y,d)=>[x+d*cos(i*2*PI/n),y,d*sin(i*2*PI/n)];
  const damage=Array.from({length:n},(_,i)=>.12*rand()+.18*(1-sin(i*.71+x))+.27*rand()**4);
  const wash=Array.from({length:n},()=>Math.floor(rand()*12));
  const tint=[0x636554,0x787966,0x949483,0xbbbbb0,0xbbbcb3,0xb4b3a7,0x98968b,0x7f7c74,0x655f54];
  // Each fracture ring shares vertices with the layer below. Small exposed
  // aggregate and irregular runoff trails are solid geometry, even on mobile.
  const rings=[[-32,1.2],[-14.54,1.1],[-14.32,1.09],[-13.94,1.09],
   [h-2.0,1.03],[h-1.21,1.015],[h-.78,1],[h-.39,.972],[h,.94],[h,.68]]
   .map(([y,s],a)=>damage.map((chip,i)=>radial(i,y+(a===7?-chip*.68:a===8||a===9?-chip:a===2||a===3?rand()*.12:a===6?-chip*.48:0),
    r*s-(a>=7?chip*.22*rand():0))));
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   for(let a=0;a<rings.length-1;a++){
    const b=rings[a],t=rings[a+1];
    const c=tint[a]+0x010101*(wash[i]+(a>=6?Math.floor(25*rand()):0));
    face(c,b[i],t[i],t[j],b[j]);
   }
   face(0x605e57+Math.floor(rand()*17)*0x010101,rings[9][i],[x,h-.34,0],rings[9][j]);
   if(rand()<.35){
    const u=h-1.18-.27*rand();
    face(rand()<.23?0x8e7967:0xa3a395,radial(i,u,r*1.022),radial(i+.31,u,r*1.022),radial(i+.21,u-.5-rand()*1.8,r*1.07));
   }
   if(rand()<.53){
    const b=rings[8][i];
    bar(b,[b[0]+.04,h-damage[i]+rand()*.17,b[2]-.02],.06+.056*rand(),rand()<.5?0x56554f:0x817c71,5,.045,true);
   }
  }
 }
}

export function ruin({face,box,bar}){
 const rand=noise(1945);
 // Region anchors and the existing eastern portal offset are retained.
 const w=y=>.96-y*.14,d=y=>2.44-y*.13;
 const point=(side,y,u,j=0)=>side<2?[(side?1:-1)*(w(y)+j),y,d(y)*u]:[w(y)*u,y,(side===2?1:-1)*(d(y)+j)];
 const stone=[0x68675e,0x72726b,0x575f51,0x777263,0x63645a,0x575644,0x888577];
 for(let s=0;s<4;s++){
  const p=(u,y,j)=>point(s,y,u,j);
  face(0x4d5048,p(-1,-21),p(1,-21),p(1,.1),p(-1,.1));
  // Battered masonry cheek walls. Vary bedding and the depth of each face.
  for(let y=-14;y<0;){
   const top=Math.min(0,y+.34+.25*rand());
   for(let a=-1;a<1;){
    const b=Math.min(1,a+(.51+.36*rand())/(s<2?d(y):w(y)));
    const l=a+.005,r=b-.005,m=(l+r)/2,v=(y+top)/2;
    if(r-l>.036&&top-y>.12){
     const edge=[p(l,v,.01),p(l+.017,y+.04,.012),p(r-.02,y+.022,.013),
      p(r,v,.009),p(r-.018,top-.028,.014),p(l+.02,top-.04,.014)];
     const c=stone[Math.floor(rand()*stone.length)],peak=p(m,v,.044+rand()*.05);
     for(let a=0;a<6;a++)face(c,edge[a],edge[(a+1)%6],peak);
    }
    a=b;
   }
   y=top;
  }
 }
 box(0,.14,0,1.98,.32,4.92,0x79796c);
 for(const e of [-1,1]){
  const z=e*1.66;
  box(0,.62,z,1.34,.67,1.29,0x666858);
  box(0,4.02,z,.89,6.45,.85,0x999a90);
  box(0,7.52,z,1.02,.29,1.01,0x79766b);
  box(0,7.685,z,.91,.055,.82,0x534f46);
  for(const b of [-1,1]){
   for(let i=0;i<6;i++){
    const x=b*.448,a=z+rand()*.68-.34,u=7.36-rand()*.09;
    face(i===0?0x655847:0x747669,[x,u,a],[x,u,a+.04+rand()*.072],[x,u-.35-rand()*1.9,a+.03]);
   }
   box(b*.45,1.12,z,.017,.41,.37,0x5b5147);
   bar([b*.46,1.13,z],[b*.49,1.13,z],.076,0x49423b,7,.067,true);
  }
 }
 box(0,7.05,0,.94,.66,4.24,0x919080);
 box(0,6.714,0,.91,.028,2.47,0x6f6d61);
}
