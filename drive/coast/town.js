// Taiwan 2. Footprint data © OpenStreetMap contributors, ODbL.
// Ceramic, aggregate, aluminium and window variations are drawn locally.
// One shared atlas, one shell mesh and at most one detail mesh per block.
import * as T from '../vendor/three.module.min.js';
import {mobile} from '../mobile.js';
import {eastProfile} from './easttown.js';
const {min,max,floor,ceil,round,hypot,cos,sin,PI}=Math;
const words=['民宿','溫泉','咖啡','海鮮','便當','釣具','糕餅','警察','活動中心','車站','加油','肉粽','市場','診所','學校','消防','郵局','銀行','小吃','茶飲','早點','海產','麵食','雜貨'];
const colors=['#882e26','#225574','#126455','#9a3423','#ca6729','#27588a','#772e39','#164576'];
const walls=[0xf7f4e4,0xf6e3c4,0xeae1d6,0xf7d9c7,0xe1dcd2,0xe4e7e2,0xd7e5e0,0xd8d0ba,0xe9c8ac,0xc8c3b9];
const steel=[0x497989,0x336181,0x903f31,0x82958a,0x748486,0x727f79];
const palettes=[
 [0xcac7bb,0xd0c5ad,0xb0aeac,0xdedacc,0xaba698,0xb99a84],
 [0xa1a7a5,0xc3c8be,0x91a3a7,0xaca598],
 [0xc4b4a3,0xb3b3a2,0xc68450,0xa69276,0x747777],
 [0xd6d8ce,0xd4c69d,0xe8e1cb,0x9fafa5],
 [0xb1a388,0xd6c0ae,0xb9bab0,0xa18b7a],
 [0xbdad91,0xb9b4a8,0x95a5a4,0x88958d],
 [0xd19075,0xc1b8a4,0xd2bc95,0xaaa892],
 [0x897971,0xb0afa2,0x999b8c,0xbba993,0xbc8d76,0xafd2c4],
 [0xd5ceb9,0x9e998a,0x94958a,0x87948e],
 [0xcc9781,0xbdb8ac,0xd8ceb9,0xe7e2cc,0xbba78e],
 [0xc4bbaa,0x8f998b,0xb28973,0xc7b6a2,0x8b938f],
 [0xb76c56,0x867f73,0xd2c5aa,0x9d9c90,0x869e93,0x966f54],
 [0x968b7d,0x99aaaa,0xaeb6ac,0xb9a58f,0xc5b6a8,0x69978b],
 [0xa19680,0xd2c8bb,0xb59582,0xb09c8e,0xa4a199,0x8c938c]
];
words.push('眼鏡','藥局','汽修','美髮','電腦','鞋店','書局','服飾');
const curve=(x,a,b)=>max(a,min(b,x));
function random(x,z){
 let n=(Math.imul(round(x*10),62633)^Math.imul(round(z*10),27239))>>>0;
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
function streetMaterial(U,north){
 // Four horizontal shopfronts fit in one extra atlas tile. Mobile uses
 // only the vertical lightboxes, so keep its texture budget unchanged.
 const size=mobile?1024:2048,rows=mobile?9:10;
 function atlas(){
  const c=document.createElement('canvas');
  c.width=size;c.height=size*rows/8;
  const ctx=c.getContext('2d');
  ctx.scale(size/2048,size/2048);
  return ctx;
 }
 const c=atlas(),l=atlas(),r=random(220,385);
 const rect=(k,color,x,y,w,h)=>{k.fillStyle=color;k.fillRect(x,y,w,h)};
 const paint=(...a)=>rect(c,...a);
 rect(l,'#000',0,0,2048,rows*256);
 const fill=(color,lit,x,y,w,h)=>{paint(color,x,y,w,h);rect(l,lit,x,y,w,h)};
 const stripe=(x,y,w,h,color='#5a5349')=>{
  paint(color,x,y,w,h);
  for(let i=2;i<h-1;i+=5){paint('#11140f50',x,y+i,w,1.5);paint('#fff9dc65',x,y+i+1,w,1)}
 };
 const glass=(x,y,w,h,bars,lit)=>{
  paint('#49474670',x-6,y-8,w+12,h+20);paint('#5f6560',x-3,y-4,w+6,h+10);
  paint('#c1c8be',x-1,y-1,w+2,h+2);
  const grad=c.createLinearGradient(x,y,x,y+h);
  grad.addColorStop(0,'#52717c');grad.addColorStop(.44,'#6f8a91');grad.addColorStop(.57,'#374f53');grad.addColorStop(1,'#283941');
  fill(grad,lit?'#ffc277':'#04090c',x+2,y+1,w-4,h-2);
  for(let k=0;k<4;k++){
   const a=x+3+k*w*.25;
   if(r()>.52)fill(r()>.5?'#a4a197':'#71858b',lit?'#d69858':'#050305',a,y+3,w*.20,h-7);
   fill('#b2b5af','#000',a,y+1,3,h-2);
  }
  fill('#7e8983','#000',x,y+25,w,3);
  if(bars){
   for(let j=7;j<w;j+=12)fill('#757c76','#000',x+j,y+2,1.8,h-3);
   for(let j=36;j<h;j+=38)fill('#979d96','#000',x,y+j,w,2);
  }
  paint('#a89f8e',x-7,y+h+4,w+14,7);
  paint('#eeecd7',x-7,y+h+4,w+14,2);
 };
 for(let j=0;j<72;j++){
  for(const ctx of [c,l]){ctx.save();ctx.translate((j%8)*256,floor(j/8)*256)}
  paint('#fff',0,0,256,256);
  if(j>0&&j<33){
   paint(j%3?'#f4f1e9':'#dedfd9',0,0,256,256);
   const h=j%3===1?7:13;
   for(let y=0;y<256;y+=h){
    if(j!==15&&j!==16&&j!==32)paint('#7a71643f',0,y,256,1);
    for(let x=0;x<256;x+=19){
     paint('rgba(81,70,56,'+(.012+.092*r())+')',x,y,18,h-1);
     if(j!==15&&j!==16&&j!==32)paint('#907f711f',x,y,1,h);
    }
   }
   for(let k=0;k<100;k++)paint('#5047370b',r()*254,r()*70,1+r()*5,12+r()*176);
   for(let k=0;k<800;k++)paint('#62432b14',r()*256,r()*256,1.3,1.3);
   paint('#4a4a3b44',0,0,256,10);paint('#9e9b8e',0,246,256,9);
   if(j<=14){
    const w=j%3===2?198:j%3===1?145:110;
    glass((256-w)/2,40,w,j%4===2?181:129,j%4===1,j%3===0||j===4);
    if(j%3===2){
     for(let x=11;x<249;x+=11)fill('#888d82','#000',x,164,2.5,71);
     fill('#b8b3a5','#000',8,161,240,5);
     fill('#a6a295','#000',8,232,240,9);
    }
   }else if(j>=17&&j<=24){
    if(j%4===1||j%4===0)stripe(13,32,230,211,j===20?'#627b7d':'#949890');
    else{
     glass(16,31,224,202,false,true);
     const trim=j%2?'#d7c6a1':'#c3bbaf';
     fill(trim,'#000',17,98,222,5);fill(trim,'#000',100,126,4,34);
     for(let x=26;x<216;x+=24)fill(r()>.45?'#963f2d':'#deb872','#270e00',x,177,19,28);
     fill('#575b54','#000',17,207,222,5);
    }
    paint('#757267',0,245,256,10);
   }else if(j>=25&&j<=28){
    paint(j%2?'#8faab0':'#acaba0',0,0,256,256);
    for(let x=0;x<256;x+=8){paint('#0002',x,0,3,256);paint('#fff3',x+3,0,2,256)}
    if(j%2)glass(21,30,214,53,false,false);else stripe(18,43,220,206,'#7b8384');
   }else if(j===29){
    paint('#943827',0,0,256,256);
    for(let x=9;x<256;x+=30)paint('#631909',x,12,9,227);
    for(let y=20;y<240;y+=42)paint('#dbac60',3,y,250,6);
    paint('#767876',0,225,256,31);
   }else if(j===30)stripe(0,0,256,256,'#b1ada6');
   else if(j===31)glass(8,26,240,182,false,true);
  }else if(j>32&&j<40){
   if(j===33){
    stripe(0,0,256,256,'#c7c5b2');
    paint('#4a5557',100,4,7,248);
   }else if(j===34){
    stripe(6,14,244,228,'#c8c7bc');
    c.fillStyle='#465252';c.beginPath();c.arc(105,128,90,0,2*PI);c.fill();
    for(let k=0;k<8;k++){c.strokeStyle='#939895';c.lineWidth=3;c.beginPath();c.arc(105,128,11+k*10,0,2*PI);c.stroke()}
    for(let i=-70;i<75;i+=12)paint('#8b958d',105+i,128-Math.sqrt(8100-i*i),2,2*Math.sqrt(8100-i*i));
   }else{
    const t=j===35?'#285c68':j===36?'#993d33':j===37?'#73532b':j===38?'#3e714e':'#e1dbab';
    for(let a=0;a<256;a+=32){paint(t,a,0,18,256);paint('#ecddc5',a+18,0,14,256)}
   }
  }else if(j>=40){
   const label=words[j-40],n=label.length,accent=colors[(j-40)%colors.length];
   for(const ctx of [c,l]){
    const light=ctx===l;
    rect(ctx,light?'#000':'#342f2a',0,0,256,256);
    rect(ctx,light?'#6d4c25':'#f1d697',3,2,250,252);
    rect(ctx,light?accent+'99':accent,9,4,238,248);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=light?'#ffe9aa':'#fff6cf';
    const h=228/n;
    ctx.save();ctx.scale(177/h,1);
    ctx.font='bold '+floor(h*.84)+'px "Microsoft JhengHei","PingFang TC",sans-serif';
    for(let i=0;i<n;i++)ctx.fillText(label[i],128*h/177,16+h*(i+.5));
    ctx.restore();
   }
  }
  for(const ctx of [c,l])ctx.restore();
 }
 if(!mobile)for(let k=0;k<words.length;k++){
  const bg=['#173f54','#763424','#216050','#902820','#976326','#263c62','#723043','#443325'][k%8];
  const label=Array.from(words[k]).join(' ');
  for(const ctx of [c,l]){
   const lit=ctx===l;
   ctx.save();ctx.translate(k%8*256,2304+floor(k/8)*64);
   rect(ctx,lit?'#030302':'#382e24',0,0,256,64);
   rect(ctx,lit?'#3e2514':'#d8c090',2,2,252,60);
   rect(ctx,lit?'#0d0805':bg,4,4,248,56);
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='bold 43px "Microsoft JhengHei","PingFang TC",sans-serif';
   ctx.fillStyle=lit?'#ffd88c':'#fff2c9';
   ctx.fillText(label,128,33,212);
   for(const x of [18,238])rect(ctx,lit?'#633618':'#e9b963',x-2,29,4,5);
   ctx.restore();
  }
 }
 function tex(k){
  const t=new T.CanvasTexture(k.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
 }
 const mat=new T.MeshStandardMaterial({map:tex(c),emissiveMap:tex(l),emissive:0xffffff,emissiveIntensity:0,
  vertexColors:true,roughness:.78,metalness:.015});
 // Repetition is done inside each swatch. One quad covers an entire tower
 // side, with no per-window geometry outside the foreground.
 mat.customProgramCacheKey=()=>(north?'northSalt3':'twInland')+rows;
 mat.onBeforeCompile=s=>{
  if(north){
   s.uniforms.saltNoise=U.grit;
   s.fragmentShader='uniform sampler2D saltNoise;\n'+s.fragmentShader;
  }
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',[
   'vec2 fcUv=vMapUv;',
   'float fcCell=floor(fcUv.x/128.0);',
   'vec2 fcTile=vec2(mod(fcCell,8.0),'+(rows-1)+'.0-floor(fcCell/8.0));',
   'vec2 fcSize=vec2(1.0);',
   mobile?'':'if(fcCell>=72.0){fcTile.y=.25*(12.-floor(fcCell/8.));fcSize.y=.25;}',
   'vec2 fcScale=vec2(8.,'+rows+'.);',
   'vec2 fcCoord=(fcTile+fcSize*mix(vec2(.013),vec2(.987),fract(fcUv)))/fcScale;',
   'vec2 fcDx=dFdx(fcUv)*.974*fcSize/fcScale,fcDy=dFdy(fcUv)*.974*fcSize/fcScale;',
   'vec3 fcWall=textureGrad(map,fcCoord,fcDx,fcDy).rgb;',
   'float fcGlass=smoothstep(.021,.075,fcWall.b-fcWall.r)*(1.-step(25.,fcCell));',
   'vec2 fcUnit=mod(floor(fcUv),128.);',
   'float fcRoom=fract(sin(dot(fcUnit,vec2(63.73,17.57))+fcCell*2.23)*1678.87);',
   'float sill=1.-smoothstep(.0,.14,fract(fcUv.y));',
   'float under=pow(fract(fcUv.y),6.0);',
   'float dirt=(.22*under+.12*sill)*step(.5,fcCell)*(1.-step(32.,fcCell));',
   'diffuseColor.rgb*=fcWall*(1.-.37*fcGlass*fcRoom)*(1.-dirt);',
   north?`vec3 facade=(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec3 wallP=cameraPosition-facade;
    vec2 runoff=vec2(wallP.x+wallP.z*.694,wallP.y);
    float streak=texture2D(saltNoise,runoff*vec2(.31,.024)).g;
    float scaleN=texture2D(saltNoise,runoff*.071).r;
    float damp=pow(smoothstep(.34,.92,streak*.67+scaleN*.42),2.);
    diffuseColor.rgb*=1.-vec3(.36,.34,.37)*(damp+.37*under)*step(.5,fcCell)*(1.-step(33.,fcCell))*(1.-fcGlass);
    diffuseColor.rgb+=fcGlass*vec3(.034,.052,.069)*smoothstep(.12,.87,scaleN);`:''
  ].join('\n')).replace('#include <roughnessmap_fragment>',
   '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.22,fcGlass);')
   .replace('#include <emissivemap_fragment>',[
    'vec3 fcLight=textureGrad(emissiveMap,fcCoord,fcDx,fcDy).rgb;',
    'float fcOccupied=(fcCell > 0.0 && fcCell < 15.0) ? step(.39,fcRoom) : 1.0;',
    'totalEmissiveRadiance*=fcLight*fcOccupied;'
   ].join('\n'));
 };
 return mat;
}
function batch(){
 const xyz=[],uv=[],ix=[],rgb=[],tint=new T.Color();
 const point=(a,y)=>[a[0],y,a[1]];
 function quad(a,b,c,d,t=0,col=0xffffff,wide=1,high=1){
  const i=xyz.length/3,x=t*128,w=min(wide,126);
  xyz.push(...a,...b,...c,...d);
  uv.push(x,0,x+w,0,x+w,high,x,high);
  tint.setHex(col);
  for(let j=0;j<4;j++)rgb.push(tint.r,tint.g,tint.b);
  ix.push(i,i+1,i+2,i,i+2,i+3);
 }
 function roof(q,y,col){
  const points=q.map(a=>new T.Vector2(a[0],a[1]));
  const triangles=T.ShapeUtils.triangulateShape(points,[]);
  const off=xyz.length/3;
  tint.setHex(col);
  for(const [x,z] of q){xyz.push(x,y,z);uv.push(.4,.4);rgb.push(tint.r,tint.g,tint.b)}
  for(const [i,j,k] of triangles)ix.push(off+i,off+k,off+j);
 }
 function face(a,b){
  const len=hypot(b[0]-a[0],b[1]-a[1])||.001,u=(b[0]-a[0])/len,v=(b[1]-a[1])/len;
  const at=(x,y,z)=>[a[0]+u*x-v*z,y,a[1]+v*x+u*z];
  function box(x,y,z,w,h,dep,col,t=0,side=0){
   const l=x-w/2,r=x+w/2,d=y-h/2,f=y+h/2,bk=z-dep/2,fr=z+dep/2;
   const A=at(l,d,fr),B=at(r,d,fr),C=at(r,f,fr),D=at(l,f,fr),
    E=at(l,d,bk),F=at(r,d,bk),G=at(r,f,bk),H=at(l,f,bk);
   quad(A,B,C,D,t,col);quad(D,C,G,H,0,col);
   quad(F,E,H,G,0,col);quad(E,A,D,H,side,col);quad(B,F,G,C,side,col);
   quad(E,F,B,A,0,col);
  }
  function panel(x,y,z,w,h,t,col,wide=1,high=1){
   quad(at(x-w/2,y,z),at(x+w/2,y,z),at(x+w/2,y+h,z),at(x-w/2,y+h,z),t,col,wide,high);
  }
  return {at,len,box,panel};
 }
 function mesh(mat){
  if(!ix.length)return null;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
  const h=new T.Mesh(g,mat);h.receiveShadow=true;h.castShadow=!mobile;
  return h;
 }
 return {face,point,roof,quad,mesh};
}
function structure(b,g,row,detail){
 const [x,z,r,n,typ,index,front,s,shape,label]=row,rng=random(x,z);
 const meta=row.length===11&&row[10]?.d!==undefined?row[10]:null;
 const east=meta?.east,profile=meta?.profile||0;
 const high=meta&&n>=7,seaShop=meta&&meta.d===3&&!east;
 const hot=meta?.d===7,city=meta?.d>=10,market=hot||city,harbour=meta?.d>=7;
 const km=(g.mileage?.[index]??g.stations[index])/1000;
 const port=km>59.5&&km<65,dist=hypot(x-g.route[index][0],z-g.route[index][2]);
 const q=[];
 for(let k=0;k<shape.length;k+=2)q.push([x+shape[k]*.1,z+shape[k+1]*.1]);
 const a=q[front],d=q[(front+1)%q.length],walk=max(.18,s*.1);
 const atGround=(x,z)=>{
  const h=g.height(x,z);
  return Number.isFinite(h)?max(.72,h):g.route[index][1];
 };
 const entry=atGround((a[0]+d[0])*.5,(a[1]+d[1])*.5);
 const rawBase=(row[11]??(entry+curve((atGround(x,z)-entry)*.36,0,.9)))+.05;
 const base=meta?.base||((profile===11||profile===8)?max(rawBase,g.route[index][1]+.07):rawBase);
 const shed=typ===3,temple=typ===5,open=typ===8,office=typ===4||typ===7;
 const shop=typ===1||typ===6||(!east&&typ===2&&dist<41&&rng()<.69)
  ||(market&&dist<31&&n<=7&&(typ===0||typ===2)&&rng()<.67);
 const unit=shed?4.8:office?3.75:temple?4.24:3.16;
 const lobby=open?4.7:shop?3.97:shed?4.8:typ===9?8.5:temple?4.63:3.46;
 const ground=meta?.h?(n===1?meta.h:min(meta.h/n*1.16,lobby)):lobby;
 const story=meta?.h&&n>1?(meta.h-ground)/(n-1):unit;
 const roofY=base+ground+story*(n-1);
 const tones=meta?palettes[meta.d]:walls;
 const tone=profile===1?0xe6e2d4:profile===8?0xcca9a5:profile===13?[0xb4cdda,0xede7d6,0xe1d498][index%3]:temple?0xc2482a:open?0xe2e0cd:(!meta&&row[10]!=null)?row[10]:tones[floor(rng()*tones.length)];
 const topColor=shed?steel[floor(rng()*steel.length)]:temple?0x975035:rng()<.32?0x658377:0xa3a29a;
 const ac=0xdad9c7,shadow=0x505252,frame=0x7e837b;
 const ff=b.face(a,d),{len,box,at}=ff,mid=len/2;
 const window=office||high&&rng()<.51||seaShop?31:1+floor(14*rng());
 const service=shed?25+floor(rng()*4):temple?29:typ===9?30:17+floor(rng()*8);
 const sign=label>=0?label:hot?[1,1,0,18,1,21][floor(rng()*6)]:city&&typ!==6?[2,4,6,13,18,19,20,22,23,24,25,27,28,29,30,31][floor(rng()*16)]:typ===6?0:km>129?[0,2,3,4,18,19,20][floor(rng()*7)]:
  km>98&&km<102?4:km>27&&km<35&&rng()<.36?11:[2,3,4,5,6,18,19,20,21,22,23][floor(rng()*11)];
 if(!detail){
  b.roof(q,roofY,profile===1?0xdad5c6:profile===7?0x9f452d:topColor);
  if(profile)eastProfile(b,g,{q,profile,ff,base,roofY,ground,index,walk,front,label,n},mobile);
  let foundation=min(...q.map(a=>atGround(...a)),base)-1.12;
  if(g.taroko&&km>21){
   for(let j=0;j<q.length;j++){
    const [x,z]=q[j],[u,v]=q[(j+1)%q.length];
    for(let k=0;k<=5;k++)foundation=min(foundation,g.earth(x+(u-x)*k/5,z+(v-z)*k/5)-1.2);
   }
  }
  for(let j=0;j<q.length;j++){
   const start=q[j],end=q[(j+1)%q.length];
   const f=b.face(start,end),w=f.len;
   if(w<.05)continue;
   if(open){
    f.panel(w/2,roofY-.63,0,w,.63,0,tone);
    if(w>1)f.box(.31,base+ground*.5,-.32,.27,ground+.62,.27,0xb2b2a9);
    continue;
   }
   const road=j===front,glass=w>2.3;
   const bays=max(1,round(w/(office?4.6:shed?6.2:4.05)));
   let swatch=road||rng()>.45?window:15;
   if(!road&&glass&&east&&w>4&&(profile===8||profile===11))swatch=profile===8?6:8;
   if(!glass)swatch=16;
   const door=temple||shed||typ===9?service:glass&&road?(shop||n<5?service:31):swatch;
   f.panel(w/2,foundation,0,w,base-foundation,0,0x86867b);
   if((profile===12||profile===13)&&road&&glass){
    f.panel(w/2,base,0,w,ground,profile===13?27:17+index%5,tone,bays);
   }else if(profile===11&&road&&glass){
    // The public gallery sits beneath the upper floors inside the footprint.
    const inset=w<4.5?.74:1.62;
    for(let j=0;j<bays;j++)f.panel((j+.5)*w/bays,base,-inset,w/bays,ground,j%3===2?20:18,0x9d998e);
   }else if(meta&&road&&shop&&glass){
    for(let j=0;j<bays;j++){
     const tint=tones[floor(rng()*tones.length)];
     const sw=(j===0&&meta.s)||rng()<.72?(rng()<.55?18:23):rng()<.5?17:20;
     f.panel((j+.5)*w/bays,base,0,w/bays,ground,sw,tint);
    }
   }else f.panel(w/2,base,0,w,ground,door,tone,bays);
   if(n>1){
    if(meta&&road&&!temple&&!shed&&dist<125&&w>5){
     for(let k=0;k<bays;k++){
      const tint=high||k%2?tone:tones[floor(rng()*tones.length)];
      f.panel((k+.5)*w/bays,base+ground,0,w/bays,story*(n-1),!high&&rng()<.28?1+floor(14*rng()):swatch,tint,1,n-1);
     }
    }else f.panel(w/2,base+ground,0,w,story*(n-1),temple||shed?service:swatch,tone,bays,n-1);
   }
  }
  if(len<=1.5)return;
  if(temple&&!profile){
   // Swept tiled eaves with an ochre ridge.
   for(let k=0;k<10;k++){
    const step=len/10,dx=(k+.5)*step;
    const rise=1.06*Math.pow(Math.abs(2*dx/len-1),4);
    box(dx,roofY+.19+rise,0,step+.07,.45,min(1.9,walk*1.8),0x905332);
    box(dx,roofY-.06+rise,.1,step+.06,.13,min(1.9,walk*1.8),0xdda84f);
   }
  }
  if(row.length>11){
   if(rng()<.74)box(mid+.2,base+ground+2.72,1.39,.25,3.52,1.24,0xffffff,0,40+sign);
  }else if(dist<58&&len>2.75&&shop&&profile!==7&&profile!==11){
   const depth=min(walk,1.43);
   box(mid,base+ground-.31,depth*.51,len-.08,.54,depth,steel[floor(rng()*steel.length)]);
   if(walk>.6&&(east?label>=0:!meta||label>=0||meta.s||market||rng()>.6)){
    box(len-.47,base+ground+(market?1.52:.58),walk*.47,.21,market?3.12:2.05,walk*.91,0xffffff,0,40+sign);
   }
  }
  return;
 }
 if(len<2.1||dist>81||typ===9||profile)return;
 if(harbour&&!mobile&&!temple&&!shed&&!open&&dist<56){
  const width=min(walk,1.44);
  if(market&&shop&&width>.58){
   const fascia=[0x2c5869,0xa5392d,0x34583c,0x524439,0xbc7c3b][floor(rng()*5)];
   box(mid,base+ground-.34,width*.93,len,.82,.14,fascia);
   box(mid,base+ground-.75,width*.93,len,.052,.18,0xc1b697);
   const spans=max(1,min(8,round(len/4.8))),bay=len/spans;
   const depth=width*1.01+.085;
   for(let k=0;k<spans;k++){
    const c=(k+.5)*bay;
    // Match the projecting sign on the right. Neighbouring tenants get
    // their own fascia without inventing specific business names.
    const pick=k===spans-1?sign:[2,3,4,18,19,20,22,23,24,27,29,31][floor(rng()*12)];
    box(c,base+ground-.39,depth,min(4.42,bay-.085),.76,.078,0xffffff,72+pick);
    box(c,base+ground-.806,depth-.055,bay-.028,.055,.22,0x817b6e);
    if(bay>2.65&&width>.91){
     box(c,base+ground-.845,width*.49,min(1.15,bay*.62),.062,.11,0xe1e1c6);
     box(c,base+.064,width*.42,bay-.04,.13,width*.85,0xaea89c);
     box(c,base+.145,.11,bay-.22,.08,.21,0x777164);
     for(const d of [-1,1])box(c+d*(bay*.5-.15),base+ground*.41,.077,.076,ground*.82,.13,0x686e6d);
    }
   }
  }
  for(let f=1;f<min(n,6);f++){
   const y=base+ground+story*(f-1);
   if(market&&width>.49&&!high){
    const w=min(len-.31,4.16);
    box(mid,y+2.57,.205,w+.13,.07,.41,0x74898f);
    for(let j=0;j<=9;j++)box(mid-w*.5+j*w/9,y+1.54,.39,.024,2.08,.024,0x797c73);
    for(const h of [.51,1.25,2.56])box(mid,y+h,.39,w,.047,.04,0x85867e);
   }
   if(len>3&&rng()<.72){
    const u=rng()<.5?.55:len-.55;
    box(u,y+.92,.195,.88,.57,.36,0xbfc2bb,34);
    box(u,y+.59,.2,.93,.055,.44,0x545b5c);
    box(u+.42,y+.57,.10,.038,1.12,.052,0xc0b8a7);
   }
  }
 }
 if(meta&&!mobile&&!open&&!temple&&walk>.28){
  const width=min(1.35,walk),steps=max(1,min(15,round(len/3.9)));
  // A continuous recessed plinth, overhead shutters and supports for corrugated workshops.
  box(mid,base-.15,width*.45,len-.04,.29,width,0x928e84);
  if(shed){
   box(mid,roofY-.24,.17,len,.38,.41,topColor);
   for(let j=0;j<steps;j++){
    const across=len/steps,c=(j+.5)*across;
    box(c,base+1.58,.072,across-.19,3.16,.11,0x8b928c,33);
    box(c,base+3.35,.24,across,.16,.62,0x515f5d);
   }
  }else if(high){
   for(let j=0;j<=steps;j+=2)box(.15+(len-.3)*j/steps,(base+roofY)*.5,.19,.34,roofY-base,.46,0xaba799);
   for(let f=1;f<=n;f++){
    const y=base+ground+(f-1)*story;
    box(mid,y,width*.32,len,.22,width*.68,tone);
    box(mid,y-.145,width*.53,len,.08,.12,0x555b5e);
   }
  }else if(seaShop||shop){
   for(let j=0;j<steps;j++){
    const left=j*len/steps,c=left+len/(2*steps);
    box(left+.11,base+ground*.46,width*.85,.22,ground*.94,.23,tone);
    box(c,base+ground-.18,width*.93,len/steps-.08,.33,.12,seaShop?0x38605b:0x565b51);
    if(width>.7&&shop){
     const shade=seaShop?0x346457:[0x8b332b,0x25585b,0x253d58,0xb19158,0x403b36][floor(rng()*5)];
     box(c,base+ground-.48,width*.85,len/steps-.07,.56,.17,shade);
     if(east?!j&&label>=0:(!j&&(meta.s||label>=0))||steps>2&&j%3===1){
      const pick=j?[2,3,5,18,19,21,22,23][floor(rng()*8)]:sign;
      const hang=.92+.24*rng();
      box(left+.34,base+ground+hang,width*.43,.23,2.02,width*.85,0xffffff,0,40+pick);
      box(left+.34,base+ground+hang+1.04,width*.43,.26,.06,width*.91,0x605e52);
     }
     if(steps>1&&j%3===0){
      box(left+.69,base+.45,width*.48,.71,.9,.54,0x908b79);
      box(left+.69,base+.97,width*.48,.77,.16,.58,shade);
      box(left+.69,base+1.29,width*.44,.71,.51,.41,0x858d86,34);
     }
    }
   }
  }
 }
 if(!shed&&!open&&!temple){
  // Water tanks, stairwell extensions and concrete parapets.
  box(mid,roofY+.19,-.09,len,.42,.18,0xada89e);
  if(len>4&&r>3.8){
   const w=min(3.48,len*.56);
   box(mid,roofY+.98,-1.76,w,2.02,2.68,tone);
   box(mid,roofY+2.05,-1.76,w+.29,.14,2.9,topColor);
   if(!mobile&&rng()>.28){
    const p=at(mid,roofY+2.10,-1.69);
    const circ=Array.from({length:10},(_,k)=>[p[0]+.66*cos(-PI*k/5),p[2]+.66*sin(-PI*k/5)]);
    b.roof(circ,p[1]+1.38,0xacb2af);
    for(let k=0;k<10;k++)b.face(circ[k],circ[(k+1)%10]).panel(.204,p[1],0,.411,1.38,30,0xe8eeeb);
   }
  }
 }
 if(open||shed)return;
 const bays=max(1,min(12,round(len/(office?4.6:4.05)))),pitch=len/bays;
 const floors=min(n,mobile?3:high?15:8);
 const canopy=min(walk,1.44);
 // Ground floor columns, framed door and aluminium fascia.
 for(let k=0;k<=bays;k++)box(.08+(len-.16)*k/bays,base+ground/2,.064,.16,ground,.19,tone);
 if(temple){
  for(let k=0;k<bays;k++){
   box((k+.5)*pitch,base+ground-.76,.14,.56,.87,.31,0xb6381c);
   box((k+.5)*pitch,base+ground-1.27,.14,.08,.21,.08,0xf4ac56);
  }
  return;
 }
 if(shop){
  for(let k=0;k<bays;k++){
   const c=(k+.5)*pitch;
   box(c,base+ground-.78,canopy*.65,pitch-.05,.35,.17,0xffffff,35+floor(rng()*5));
   if(!mobile&&canopy>.96)box(c-pitch*.46,base+1.45,canopy*.91,.056,3.1,.056,frame);
  }
  if((row.length<11||meta&&label>=0)&&walk>.78&&len>5.1&&(port||rng()>.57))
   box(.64,base+ground+.94,.14,.92,2.47,.19,0xffffff,40+sign);
 }
 const balcony=!office&&walk>.63&&(high||seaShop||rng()>.36);
 const depth=min(.88,walk-.08);
 for(let f=1;f<floors;f++){
  const y=base+ground+(f-1)*story;
  box(mid,y+.13,.07,len,.14,.20,0xb5ae9e);
  if(balcony){
   box(mid,y+.12,depth*.5,len-.13,.18,depth,tone);
   box(mid,y+1.17,depth-.06,len-.14,.072,.07,frame);
   box(mid,y+.45,depth-.08,len-.14,.51,.12,tone);
   for(let j=0;j<=bays;j++)box(.14+(len-.28)*j/bays,y+.87,depth-.06,.057,.62,.057,frame);
  }
  if(mobile)continue;
  for(let k=0;k<bays;k++){
   const c=(k+.5)*pitch;
   const ww=pitch*(window===31?.94:window%3===1?.575:window%3===2?.77:.44);
   box(c,y+story*.83,.085,ww+.11,.065,.19,0xb8b29f);
   if(!balcony&&rng()<.43&&walk>.36){
    box(c+pitch*.24,y+.75,.172,.83,.54,.32,0xe6e4da,34);
    box(c+pitch*.24,y+.45,.14,.94,.049,.35,shadow);
   }
  }
 }
 if(!mobile&&len>3.5){
  box(.145,base+(roofY-base)/2,.13,.069,roofY-base,.068,0x706c5f);
  if(!shop)box(mid,base+ground-.37,canopy*.41,len-.13,.16,canopy*.81,steel[floor(rng()*steel.length)]);
 }
}
export function town(group,g,U){
 const blocks=new Map(),mat=streetMaterial(U,!!g.northMouths),root=new T.Group();
 root.name='台２線 · 街區';group.add(root);
 for(const row of g.lots){
  const a=floor(row[0]/144),b=floor(row[1]/144),key=a*8192+b;
  let t=blocks.get(key);
  if(!t)blocks.set(key,t={x:a*144+72,z:b*144+72,rows:[],radius:0,last:0});
  t.rows.push(row);
  t.radius=max(t.radius,hypot(row[0]-t.x,row[1]-t.z)+row[2]);
 }
 let px=Infinity,pz=Infinity,epoch=0;
 function set(t,k,active,retain){
  if(active&&t[k]===undefined){
   const b=batch();
   for(const row of t.rows)structure(b,g,row,k==='detail');
   const mesh=t[k]=b.mesh(mat);
   if(mesh){mesh.name='台２線 · '+(k==='detail'?'近景建築':'沿路建物');root.add(mesh)}
  }
  const mesh=t[k];
  if(!mesh)return;
  if(!active&&!retain){
   root.remove(mesh);mesh.geometry.dispose();t[k]=undefined;
  }else mesh.visible=active;
 }
 return (dt,cam,e,q)=>{
  mat.emissiveIntensity=1.35*(e.night||0);
  const {x,z}=cam.position;
  if((px-x)**2+(pz-z)**2<12*12)return;
  px=x;pz=z;epoch++;
  for(const t of blocks.values()){
   const distance=hypot(t.x-x,t.z-z)-t.radius;
   const show=distance<(mobile?405:q===0?565:845);
   if(show)t.last=epoch;
   set(t,'shell',show,t.last>0&&epoch-t.last<3&&distance<1190);
   set(t,'detail',distance<(mobile?85:171),distance<(mobile?180:310));
  }
 };
}
