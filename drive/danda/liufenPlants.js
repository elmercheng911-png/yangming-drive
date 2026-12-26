// Liufensuo. Visual field references, not input textures or botanical plots.
// https://knoxyang.blogspot.com/2021/01/blog-post.html (07093, 07107, 07153)
// https://colorfulbutterfly.net/wp-content/uploads/2024/03/img_0147-5.jpeg
// https://colorfulbutterfly.net/wp-content/uploads/2024/03/img_0158.jpeg?w=1024
// https://hiking.biji.co/index.php?act=info&id=23057&q=news (23–24 km)
// The game aligns the supplied pin with the existing centreline at 35,311 m.
// These are growth forms. CHMv2 samples determine heights, not species or age.
const {PI,sin,cos,sqrt,exp,min,max,abs,imul}=Math,tau=PI*2;
export const inLiufen=m=>m>=33311&&m<=37311;
export function liufenPlants({Branches,polar,rand,mobile,plus,earth,blocked}){
 // The centre of tile 3 in the existing local atlas is an opaque green
 // swatch. Sample the centre only. The blade outline here is real geometry.
 function point(g,p,n,wind,c,light){
  g.vertex(p,n,3,wind,1,.5,.5);
  g.C.splice(g.C.length-3,3,c[0]*light,c[1]*light,c[2]*light);
 }
 function shaft(kind,variant){
  const rng=rand(13279+613*kind+variant*9161),b=new Branches(),l=new Branches();
  const pine=kind===0,spire=kind===1,broad=kind===2;
  const h=spire?18:pine?16.8:13.4,a0=tau*rng(),bend=(variant?.85:1.16)*(spire?.29:pine?.78:1.33);
  const axis=t=>polar(a0+.47*sin(4.17*t),bend*t*t,h*t).add(polar(a0+1.1,.12*sin(6.04*t),0));
  const radius=(spire?.21:pine?.28:.31)*(variant?.93:1.03);
  const rings=[-.064,0,.019,.061,.147,.259,.379,.521,.655,.782,.89,.965,1],sides=mobile?7:13;
  // Fluted foot and long shaft. Warm broken bark interspersed with small
  // patches of cooler lichen. Ring vertices keep their colour in the wind.
  for(let i=0;i<rings.length;i++){
   const t=rings[i],A=axis(t),u=max(0,t),roots=exp(-30*u);
   for(let j=0;j<=sides;j++){
    const a=a0+tau*j/sides;
    const rib=sin(5*a+1.15*t)+.55*cos(8*a-1.8*t);
    const R=radius*(.049+1.03*(1.-u**1.54)+roots*.58)*(1+.077*rib+.17*roots*rib);
    const n=polar(a+.12*cos(5*a+1.15*t),1,.08+.36*roots).normalize();
    const c=A.clone().add(polar(a,R,0)),L=(.75+.18*rib+.28*u)*(1-.31*roots);
    b.vertex(c,n,0,.035*max(c.y,0),L);
    const moss=.5+.5*sin(3*a+cos(1.32*c.y)+1.27*sin(c.y*.74+a));
    if(moss>.53){
     const k=b.C.length-3;
     b.C[k]*=.88;b.C[k+1]*=1+.47*moss;b.C[k+2]*=1+.28*moss;
    }
    if(i&&j){const k=i*(sides+1)+j;b.I.push(k-sides-2,k-sides-1,k-1,k-sides-1,k,k-1)}
   }
  }
  for(let j=0;j<6;j++){
   const phi=a0+j*2.399,d=.27+.28*rng();
   const crotch=polar(phi,d,.027);
   b.limb(axis(.034+.047*rng()),crotch,radius*.49,.086,.62,5);
   b.limb(crotch,polar(phi+.23,d+.28+.28*rng(),-.296),.092,.025,.54);
  }
  // Slender broken spur remains below the live crown. Branches begin higher
  // and with more light between them than on the low, regular ridge models.
  const base=spire?.393+.101*variant:pine?.502-.093*variant:.241+.094*variant;
  for(let i=0;i<(broad?4:11);i++){
   const a=a0+2.37*i,src=axis(.111+rng()*(base-.111));
   b.limb(src,src.clone().add(polar(a,.11+.29*rng(),.24*rng()-.16)),.042,.016,.64,4);
  }
  const rows=spire?29:pine?18:10;
  for(let i=0;i<rows;i++){
   const t=(i+.45*rng())/rows,level=base+(.981-base)*t,theta=a0+2.39*i+.52*rng();
   const src=axis(level),light=.67+.44*t+.16*rng();
   const d=(spire?2.4-1.8*t:pine?2.62-1.53*t:2.29-.95*t)*(.69+.52*rng());
   const rise=spire?-.49+.74*t:pine?.59+.71*rng():1.11+1.52*rng();
   const knee=src.clone().add(polar(theta-.17,d*.54,rise*.51-(spire?.15:.31)));
   const end=src.clone().add(polar(theta+.07,d,rise));
   const girth=(.02+(1-t)*(spire?.048:pine?.081:.126));
   b.limb(src,knee,girth,girth*.67,.83,5);b.limb(knee,end,girth*.69,.014,.97,4);
   const flex=.035*src.y;
   if(spire){
    l.fan(1,src,polar(theta,d*1.24,rise),theta,d*.91+.63,light,.22,flex,.22);
    for(const side of [-1,1]){
     const dir=theta+side*(.53+.39*rng());
     const tip=knee.clone().add(polar(dir,.52*d+.22,-.11+.29*t));
     if(!mobile)b.limb(knee,tip,.023,.008,.89,3);
     l.fan(1,knee,polar(dir,.84*d+.23,.24),dir,d*.81+.56,light,.31,flex+.07,.26);
     l.fan(1,tip,polar(dir+.32,.27*d,-(.49+.56*rng())*(1-.41*t)),dir+.56,.91+.37*d,light*.94,-.13,flex+.16,.23);
     if(!mobile)l.fan(1,end,polar(dir-.51,.34*d,.31+.48*rng()),dir+.76,.66+.38*d,light,.133,flex+.19,.21);
    }
   }else{
    // Upturned needle fans in open crowns, less regular leafy forks in the
    // mixed stand. The separate branches and their fans share pivot points.
    for(let j=0;j<(broad?4:3);j++){
     const p=j<2?knee:end,a=theta+(j%2?1:-1)*(j<2?1.11:.49)+.32*rng();
     const q=p.clone().add(polar(a,.52+.76*rng(),.41+.68*rng()));
     b.limb(p,q,broad?.045:.029,.009,.91,4);
     for(let k=0;k<(mobile?2:3);k++){
      const phi=a+2.29*k+.18*rng(),rad=.73+.49*rng();
      const o=q.clone();o.y-=broad?.79:.19;
      l.fan(broad?2:0,o,polar(phi,rad,(broad?1.98:.72)+.69*rng()),phi,
            (broad?2.49:1.42)+.78*rng(),light*(.83+.24*rng()),.19,flex+.11,.31);
     }
    }
   }
  }
  for(let i=0;i<6;i++){
   const a=a0+2.39*i;
   l.fan(broad?2:spire?1:0,axis(.94),polar(a,spire?.23+.062*i:.64,1.55-.105*i),a,
         broad?2.24:spire?.8+.111*i:1.53,1.147,.15,.035*h,.22);
  }
  return [l.finish(),b.finish()];
 }

 function hummock(seed){
  // Round, separated olive tufts on the gravel beside the apron. Arched
  // tips droop beyond the green heart. Straw and fresh shoots coexist.
  const g=new Branches(),r=rand(seed);
  for(let i=0;i<7;i++){
   const a=i*2.39,rad=.05+r()*.063;
   g.fan(6,polar(a,rad,-.049),polar(a,.138,.44+r()*.136),a,.514,.851+.26*r(),.056,0,.38);
  }
  const n=mobile?36:89;
  for(let i=0;i<n;i++){
   const a=i*2.399+r()*.26,d=sqrt(r()),h=(.48-.27*d*d)*(.81+.37*r());
   const col=r()<.47?[2.74,.872,1.09]:[1.38,.85,.65],K=g.P.length/3;
   for(let j=0;j<3;j++){
    const f=j*.5,tip=polar(a+.096*f,d*(.108+f*.258),-.063+h*(1.84*f-.74*f*f)+d*(.18*sin(PI*f)-.114*f*f));
    const normal=polar(a,1-.74*f,.34+.69*f).normalize();
    for(const side of [-1,1])point(g,tip.clone().add(polar(a+PI/2,side*(.011-.0106*f),0)),normal,f*.45,col,.56+.67*f);
    if(j){const k=K+j*2;g.I.push(k-2,k-1,k,k-1,k+1,k)}
   }
  }
  return [g.finish()];
 }

 function fern(seed){
  const g=new Branches(),r=rand(seed);
  for(let j=0;j<(mobile?5:9);j++){
   const a=j*2.39+r()*.27,height=.49+.31*r(),d=.43+r()*.49;
   const vein=t=>polar(a+.116*t,d*t,-.05+height*(sin(t*PI*.76)+.12*t)-.24*d*t*t);
   const kCount=mobile?7:12;
   for(let i=0;i<kCount;i++){
    const t=i/kCount,A=vein(t),B=vein((i+1)/kCount),n=polar(a,t*.71,.92).normalize();
    const K=g.P.length/3;
    for(const c of [A,B])for(const side of [-1,1])
     point(g,c.clone().add(polar(a+PI/2,.007*side,0)),n,.19*t,[1.086,.83,.67],.89);
    g.I.push(K,K+1,K+2,K+1,K+3,K+2);
    if(i<2)continue;
    for(const side of [-1,1]){
     const len=d*(.081+.177*sin(t*PI))*(1-.62*t),dir=a+side*1.17;
     const tip=A.clone().add(polar(dir,len,.028-.088*t));
     const center=A.clone().lerp(tip,.53);
     const R=g.P.length/3,c=[.79+.36*r(),1.14,.86],L=.55+.42*t;
     point(g,A,n,.19*t,c,.61*L);
     point(g,center.clone().add(polar(a,-.019,.009)),n,.19*t+.05,c,.81*L);
     point(g,tip,n,.19*t+.09,c,1.26*L);
     point(g,center.clone().add(polar(a,.021,-.011)),n,.19*t+.05,c,L);
     g.I.push(R,R+1,R+2,R,R+2,R+3);
    }
   }
  }
  return [g.finish()];
 }
 function litter(seed){
  // Short fans of curled leaves, individually anchored on gently graded
  // shoulders. Ochre is mixed with brown to avoid a uniform autumn tint.
  const g=new Branches(),r=rand(seed);
  for(let j=0;j<13;j++){
   const a=r()*tau,x=polar(r()*tau,.139*sqrt(r()),.001);
   const length=.045+.072*r(),K=g.P.length/3,L=.49+.77*r();
   const c=j%4?[1.33,.304,.573]:[2.69,.489,.396];
   for(let i=0;i<3;i++){
    const p=x.clone().add(polar(a,length*i*.5,i===1?.018:.002));
    for(const u of [-1,1])point(g,p.clone().add(polar(a+PI/2,u*(i===1?.023:.002),.004)),
      polar(a+.6*u,.35,.94),0,c,L*(.86+.21*u));
    if(i){const k=K+2*i;g.I.push(k-2,k-1,k,k-1,k+1,k)}
   }
  }
  return [g.finish()];
 }

 const shapes=[0,1,2].map(k=>[0,1].map(v=>plus('六分所・'+['傘狀松冠','高枝杉形','展枝混林'][k]+(v?'乙':'甲'),shaft(k,v),mobile?39:126)));
 const tufts=[0,1].map(v=>plus('六分所・坪邊球草'+(v?'乙':'甲'),hummock(381+v*349),89,6));
 const fronds=plus('六分所・坡緣長蕨',fern(1907),mobile?32:152,6);
 const leaves=plus('六分所・枯葉',litter(7319),mobile?53:207,6);
 // Sparse station hillside canopy from the existing 8 m CHMv2 raster.
 // For local x = 740 + 8*i, z = 508 + 8*j, sample ridgeline.bin at
 // (2000 + floor(x/8), 1250 + floor(z/8)). Entries are height in metres.
 // No background image sampling. Zero-height cells remain treeless.
 const grid=[
  [23,13, 7, 0, 3, 3,15, 5, 1, 7,18,18,16,17,18,19,19,19,16,19,21],
  [25,11, 0, 0, 2, 2, 2, 1, 1, 2,18,19,19,19,20,20,20,20,21,18,12],
  [ 1, 0, 0, 0, 0, 1, 3, 3, 3, 3,19,19,19,20,20,20,18,19,19,13,10],
  [ 0, 0, 8, 4, 3, 2, 3, 3, 4, 4,17,19,19,20,20,19,19,17,18,15,13],
  [ 0, 5, 5, 3, 4, 4, 2, 3, 4, 2,14,22,20,19,21,20,21,17,20,16,16],
  [ 1, 6, 6, 5, 5, 5, 4, 4, 3, 0, 1,15,21,18,20,17,17,15,17,13,18],
  [ 2, 6, 6, 5, 6, 6, 5, 4, 0, 0, 0, 6,17,13,17,13, 1, 0,12,18,17],
  [ 2, 6, 5, 6, 6, 6, 5, 2, 0, 0, 0, 3,13, 4, 9, 2, 0, 0, 9,18,16],
  [ 3, 6, 5, 3, 3, 4, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5,18, 8],
  [ 5, 6, 5, 3, 0, 1, 0, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 9],
  [ 5, 7, 5, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 6, 0,13],
  [ 5, 6, 9, 6, 1, 1, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, 9,10, 2, 7],
  [ 7, 7, 5, 6, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1,12,10,12,12,10],
  [10,10, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,12,11,13,13,13],
  [ 8, 6, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,12,12,15,17,17,17,18],
  [ 7,10, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0,10,18,18,19,20,19,19,19],
  [16,17,16,18,12, 4, 2, 3, 0, 0, 0, 2,14,18,20,20,22,22,21,21,19],
  [22,21,20,20,21,20,19,21,19, 8,14,17,20,20,22,19,22,21,22,21,19],
  [21,21,22,22,22,21,22,22,21,19,20,20,19,20,23,19,22,22,22,22,19],
  [20,22,22,22,22,21,23,22,21,18,20,22,20,20,22,21,22,21,22,22,20],
  [19,21,20,22,25,24,28,21,21,16,16,20,21,21,21,22,21,22,21,21,20],
  [18,15, 5,15,27,23,19,21,21,11,16,17,19,20,20,20,21,21,21,22,17],
 ];
 function spray(seed,small){
  // Distinct arching canes and paired, folded blades in place of a circle
  // of flat shrub cutouts. Twig colours and arc lengths vary by shoot.
  const g=new Branches(),r=rand(seed),canes=mobile?4:small?5:7;
  for(let j=0;j<canes;j++){
   const a=tau*j/canes+.75*r(),d=.22+.38*r(),h=(.49+.67*r())*(small?.61:1);
   const hue=.64+.41*r(),leaf=[small?1.13:.92,1.04,.95];
   const stem=t=>polar(a-.24*t,d*t**1.5,h*(1.39*t-.43*t*t)-.06);
   for(let i=0;i<5;i++){
    const t=.2*i,A=stem(t),B=stem(t+.2),k=g.P.length/3;
    const N=polar(a,.32,.95),stemColor=[.94,.55,.79];
    for(const p of [A,B])for(const side of [-1,1])
     point(g,p.clone().add(polar(a+PI/2,side*.0063,0)),N,.226*t,stemColor,.83);
    g.I.push(k,k+1,k+2,k+1,k+3,k+2);
    if(!i)continue;
    for(const side of [-1,1]){
     const phi=a+side*(.39+.83*r()),len=(.113+.14*r())*(small?.86:1.11);
     const tip=B.clone().add(polar(phi,len,.45*len+.11*t-.064));
     const mid=B.clone().lerp(tip,.39);
     mid.y+=len*.21;
     const w=len*(small?.16:.215),v=g.P.length/3,n=polar(phi,.39,.94);
     const lit=hue*(.67+.55*t+.21*r());
     point(g,B,n,.226*t,leaf,lit*.62);
     point(g,mid.clone().add(polar(phi+PI/2,w,-w*.27)),n,.226*t+.12,leaf,lit);
     point(g,tip,n,.226*t+.21,leaf,lit*1.19);
     point(g,mid.clone().add(polar(phi-PI/2,w,w*.08)),n,.226*t+.12,leaf,lit*.91);
     g.I.push(v,v+1,v+2,v,v+2,v+3);
    }
   }
  }
  return [g.finish()];
 }
 const shoots=[0,1].map(v=>plus('六分所・'+(v?'林緣小葉':'林下新梢'),spray(3701+v*237,v),mobile?134:395,4));
 function hillside(out,at){
  // The original lot mask keeps every crown at least 45 m from the camp.
  // Replace the overlarge empty rim only beyond the photographed buildings.
  const road=[];
  for(let m=35020;m<35556;m+=2.5)road.push(at(m));
  const span=(x,z)=>{
   let best=Infinity;
   for(const p of road)best=min(best,(x-p.x)**2+(z-p.z)**2);
   return sqrt(best);
  };
  const r=rand(48321);
  for(let j=0;j<grid.length;j++)for(let i=0;i<grid[j].length;i++){
   const a=740+i*8,b=508+j*8,H=grid[j][i];
   if(Math.hypot(a-812,b-589)>86)continue;
   const valley=a+b>1407;
   const x=a+5.6*(r()-.5),z=b+5.6*(r()-.5),d=span(x,z);
   const y=earth(x,z);
   if(!(y>0&&d>30))continue;
   // Lower regrowth where canopy samples are short. Use a narrower belt
   // on the valley side where the fixed long-distance stand already starts.
   if(H>=4&&d>35&&d<(valley?54:77)){
    const type=H<10?2:r()<.52?0:r()<.63?1:2;
    const form=shapes[type][r()>.5?0:1],w=(.69+.43*r())*min(1.18,sqrt(H/16));
    const L=.77+.31*r();
    if(!blocked(x,z,form.radius*w+.16,true))
     out.push({x,y:y-.21,z,h:(H+.21)/form.top,w,asym:.83+.17*r(),a:tau*r(),form,red:L*.96,green:L,blue:L*1.03});
   }
   // Low bracken and straw clumps cover the edges of the clearing. These
   // are modelled from the site photos, not detected from the 8 m cells.
   const count=mobile?3:H>=4?6:10;
   for(let j=0;j<count;j++){
    const X=a+7.91*(r()-.5),Z=b+7.91*(r()-.5),base=earth(X,Z);
    if(!Number.isFinite(base)||base<1||abs(base-y)>4.91)continue;
    if(span(X,Z)<32||Math.hypot(X-816,Z-592)<22.6)continue;
    const open=H<3,form=open?tufts[Number(r()>.47)]:shoots[Number(r()>.52)];
    const size=(open?.51:.93)+r()*(open?.61:1.28);
    if(blocked(X,Z,form.radius*size+.12,true))continue;
    const L=.71+.46*r();
    out.push({x:X,y:base-.041,z:Z,w:size,h:size*(.72+.53*r()),a:tau*r(),asym:.81+.18*r(),form,
              red:L*(open?1.21:1.07),green:L,blue:L*(open?.87:.93)});
   }
  }
 }
 return {
  hillside,shoots,
  tree(m,seed,canopy,shade){
   // The documented approach mixes spreading broadleaf with open pine.
   // The descending side has a denser high shaft / cedar-like profile.
   const r=rand(seed),change=min(1,max(0,(m-35007)/632));
   if(r()>min(.95,(m-33311)/126,(37311-m)/126))return;
   const pineStand=m>34823&&m<35880;
   const u=r(),conifer=(pineStand?.43:.27)*(1-.55*change);
   const upper=canopy>8&&shade>.63;
   const family=u<conifer?0:upper&&u<conifer+.23+.42*change?1:2;
   return shapes[family][r()<.5?0:1];
  },
  fronds,
  deck(out){
   // Half-annulus outside the rectangular pad. Keep the concrete margins
   // and drainage strip clear. Earth is sampled after the game terrain loads.
   const r=rand(35431),roots=[];
   for(let i=0;i<(mobile?152:385);i++){
    const a=PI/4+(r()-.5)*2.21,d=sqrt(11*11+(23*23-11*11)*r());
    const x=816+d*sin(a),z=592+d*cos(a);
    if(x+z<=1424||abs(x-z-224)>21)continue;
    const patch=.46+.24*sin(x*1.27-z*.79)+.23*sin(z*1.72+x*.64);
    if(r()>patch+.16)continue;
    const y=earth(x,z);
    if(!Number.isFinite(y)||abs(y-earth(x+.17,z))>.23||abs(y-earth(x,z+.17))>.23)continue;
    const size=(.58+.68*r())*(.76+.38*patch);
    if(roots.some(t=>(x-t.x)**2+(z-t.z)**2<(.32*(size+t.w))**2))continue;
    const form=tufts[r()>.51?0:1],tint=.84+.32*r();
    const v={x,y:y-.015,z,w:size,h:size*(.83+.38*r()),a:tau*r(),asym:.92+.18*r(),form,
             red:tint*(1.14+.32*r()),green:tint,blue:tint*.94};
    roots.push(v);out.push(v);
   }
  },
  bank(out,i,side,start,end,at,half,cover){
   const r=rand(imul(i+7,1597334677)+side*931);
   const count=mobile?2:5;
   for(let j=0;j<count;j++){
    const t=r(),m=start+(end-start)*t;
    if(!inLiufen(m)||m>=35235&&m<=35341)continue;
    // Green fern beds emerge along shaded cut banks. The smaller patches
    // of fallen leaves follow gentle surfaces under the adjacent canopy.
    const fern=j===0&&cover>.37;
    if(!fern&&(cover<.17||r()>.29+.23*sin(m*.11+side*2.1)+.25*cover))continue;
    const offset=fern?1.24+2.73*r():.39+r()**2*1.33;
    const {x,y:y0,z}=at(m,side*(half+offset));
    const y=earth(x,z);
    if(!Number.isFinite(y)||abs(y-y0)>offset*(fern?1.14:.65)+.21)continue;
    const size=fern?.57+.56*r():.66+.62*r();
    if(fern&&y-y0<.18)continue;
    const form=fern?fronds:leaves;
    if(blocked(x,z,form.radius*size*1.07+.086))continue;
    if(!fern&&(abs(earth(x+.15,z)-y)>.023||abs(earth(x,z+.15)-y)>.023))continue;
    const tint=.67+.37*r();
    out.push({x,z,y:y+(fern?-.021:.004),w:size,h:fern?size:1,a:r()*tau,asym:.8+.26*r(),form,
              red:tint*(fern?.87:1.16),green:tint,blue:tint*(fern?1.17:.87)});
   }
  }
 };
}
