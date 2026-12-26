// Local Danda forest structure, in metres. CHM constrains top height;
// no single species, stem or stand boundary is geolocated by this model.
// Plot references, inference details and tests in 製作資料/.../plants.
import * as T from '../vendor/three.module.min.js';
const {cos,sin,min,max,abs,sqrt,PI,imul}=Math,tau=2*PI;
const sat=t=>min(1,max(0,t));
const smooth=(v,a,b)=>T.MathUtils.smoothstep(v,a,b);
const rand=s=>()=>((s=(imul(s,1664525)+1013904223)>>>0)/4294967296);
const atlasCache=[];
export function foliageSheets(small){
 if(atlasCache[+small])return atlasCache[+small];
 // Original botanical elements drawn onto eight cutout sheets. Points
 // start at their supporting twig; only the top third has fresh growth.
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.width=small?1024:4096;canvas.height=canvas.width/2;
 ctx.scale(canvas.width/2048,canvas.width/2048);ctx.lineCap='round';
 const col=(c,s)=>'rgb('+c.map(x=>Math.floor(x*s)).join(',')+')';
 const stroke=(a,b,c,d,w,t)=>{
   ctx.strokeStyle=t;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()
 };
 function blade(x,y,u,v,w,color,L,sharp=.58,vein=false){
  const X=-v*w,Y=u*w;
  ctx.fillStyle=col(color,L);ctx.beginPath();ctx.moveTo(x,y);
  ctx.bezierCurveTo(x+u*.21+X*.68,y+v*.21+Y*.68,x+sharp*u+X,y+sharp*v+Y,x+u,y+v);
  ctx.quadraticCurveTo(x+.53*u-X,y+.53*v-Y,x,y);ctx.fill();
  if(vein)stroke(x,y,x+.86*u,y+.86*v,.79,col(color,L*1.39));
 }
 for(let t=0;t<8;t++){
   ctx.save();ctx.translate(512*(t%4),512*Math.floor(t/4));
   const r=rand(3066+t*7171);
   if(t<5){
    const broad=t<2,pine=t===3,cypress=t===2,scale=t===1?.75:1;
    const base=[[105,134,75],[96,128,69],[86,113,79],[101,121,72],[77,108,92]][t];
    const trunk='#674e37',tips=[];
    let tx=256,ty=503;
    for(let j=0;j<17;j++){
     const s=j/17,sig=j%2?-1:1,X=254+14*sin(j*.44),Y=473-21.85*j;
     stroke(tx,ty,X,Y,6.7-4.6*s,trunk);tx=X;ty=Y;
     const breadth=(.78+.33*r())*(1.2-.48*s)*sin(.59+2.34*s);
     let x=X,y=Y;
     for(let k=0;k<7;k++){
      const f=(k+1)/7,U=X+sig*171*breadth*f,V=Y-84*f+(cypress?51:24)*f*f+3*r();
      stroke(x,y,U,V,3.9-2.3*f,trunk);x=U;y=V;
      tips.push([U,V,sig*(.52+.73*f+.24*r()),(.62+.38*s)*(.73+.39*f)]);
     }
    }
    tips.push([tx,ty,.01,1.03]);
    for(const [x,y,a,light]of tips){
     if(broad){
      for(let i=0;i<9;i++){
       const b=a+(r()-.5)*4.42,d=27+30*r(),u=d*sin(b),v=-d*cos(b);
       if(x+u<6||x+u>506||y+v<6||y+v>505)continue;
       blade(x,y,u,v,t===0?.27:.382,base,(.61+.69*r())*light,t===0?.52:.72,true);
      }
     }else if(cypress){
      // Planar branchlets with paired scale sprays, wider at mid-length.
      for(const sign of [-1,1])for(let i=0;i<4;i++){
       const b=a+sign*(.42+.75*r()),L=26+23*r(),u=sin(b)*L,v=-cos(b)*L;
       if(x+u<13||x+u>497||y+v<10||y+v>500)continue;
       stroke(x,y,x+u,y+v,3.8,col(base,.89*light));
       for(let j=0;j<9;j++){
        const q=j/10,bx=b+(j%2?1:-1)*.74,D=15-7*q;
        blade(x+q*u,y+q*v,D*sin(bx),-D*cos(bx),.256,base,(.78+.58*r())*light);
       }
      }
     }else for(let k=0;k<(pine?25:34);k++){
      const b=a+(r()-.5)*(pine?2.89:3.91),L=(pine?39:17)*(.74+.67*r());
      const u=sin(b)*L,v=-cos(b)*L;
      if(x+u<10||x+u>502||y+v<7||y+v>501)continue;
      const l=(.74+.51*r())*light;
      blade(x,y,u,v,pine?.049:.127,base,l);
      if(pine)blade(x,y,L*sin(b+.15),-L*cos(b+.15),.041,base,l*.93);
     }
    }
   }else if(t===5){
    // Basal fern frond. Opposed tapering pinnae attached along the rachis.
    for(let j=0;j<37;j++){
     const q=j/37,C=251+13*sin(5*q),Y=501-456*q;
     stroke(C,Y,251+13*sin(5*(q+.027)),Y-12.7,6-4*q,'#596329');
     for(const side of [-1,1]){
      const radius=(40+165*sin(.34+q*2.75))*(1-.44*q);
      for(let k=0;k<15;k++){
       const f=k/15,x=C+side*radius*f,y=Y-40*f+19*f*f;
       stroke(x,y,x+side*radius/15,y-2.6+2.57*f,1.7,'#526333');
       const a=side*(.42+(k%2)*1.93),L=(11+12*r())*(1-f*.51);
       blade(x,y,L*sin(a),-L*cos(a),.23,[83,127,52],.52+.44*r()+q*.44);
      }
     }
    }
   }else{
    // Arching grass and shaded lanceolate shoots. No bloom assumed.
    for(let j=0;j<(t===6?112:13);j++){
     const x=255+(r()-.5)*151,dx=(x-255)*1.53+(r()-.5)*87,L=(164+289*r())*(1-abs(dx)*.00125);
     if(t===6){
      ctx.beginPath();ctx.moveTo(x,500);
      ctx.quadraticCurveTo(x+dx*.29,493-L*1.38,x+dx,498-L*.71);
      ctx.quadraticCurveTo(x+dx*.31,503-L*1.28,x+5.1,500);
      ctx.fillStyle=col(j%5?[129,140,67]:[167,143,79],.56+.64*r());ctx.fill();
     }else{
      stroke(x,501,x+dx*.58,501-L,3,'#736a3a');
      for(let i=0;i<19;i++){
       const f=.2+.79*r(),a=(i%2?1:-1)*(.67+1.66*r()),D=39+44*r();
       blade(x+dx*f*.58,501-L*f,D*sin(a),-D*cos(a),.22,[99,137,59],(.47+.47*r())*(.73+.74*f),.53,true);
      }
     }
    }
   }
   ctx.restore();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return atlasCache[+small]=map;
}

// Classification is continuous in height, exposure, canopy openness and
// local landform. The thresholds are ecological envelopes, not surveyed
// occurrences. One stable draw per site is reused through the LOD bands.
export function guild(y,x,z,height,shade,a,b,exposed=.5,pass=false){
 const low=smooth(y,1660,1930),high=smooth(y,2240,2550),alpine=smooth(y,2600,2910);
 const stand=sat(.47+.24*sin(x*.014+z*.019)+.17*cos(x*.041-z*.028)+.13*sin(x*.085+z*.108));
 const cone=low*(.29+.31*shade+.42*high+.13*stand+.05*exposed);
 if(y<1640||(!pass&&a>=cone))return b<.29+.45*stand+.15*exposed?0:1;
 const pine=pass?.93:.018+.41*exposed+.36*alpine-.19*shade+.11*stand;
 if(b<pine)return 3;
 const k=(b-max(pine,0))/max(.01,1-max(pine,0));
 if(k<.56*(1-high)*smooth(height,5,13))return 2;
 return k<.71-.34*high+.17*stand?4:5;
}
export function dandagrove({Branches,polar,plus,mobile}){
 function model(kind,n){
  const r=rand(36391+kind*6425+n*8903),l=new Branches(),w=new Branches();
  const broad=kind<2,cypress=kind===2,pine=kind===3,spire=kind===4,hem=kind===5;
  const H=[11.1,12.9,17.4,14.3,17.8,14.8][kind];
  const baseAngle=tau*r(),incline=(.83+.32*r())*[1.01,.82,.37,1.44,.27,.68][kind];
  const stem=t=>polar(baseAngle+.43*sin(t*4+kind),incline*t*t,t*H)
    .add(polar(baseAngle+1.35,(.064+.053*broad)*sin(8*t),0));
  const R=(.77+.36*r())*[.24,.288,.312,.249,.228,.272][kind];
  const tone=[[.77,.88,.85],[.93,.95,.87],[1.07,.78,.67],[1.13,.813,.666],[.735,.876,.924],[.94,.83,.74]][kind];
  const rings=[-.097,0,.021,.049,.091,.18,.312,.469,.63,.768,.862,.94,1],sides=mobile?7:13;
  for(let i=0;i<rings.length;i++)for(let j=0;j<=sides;j++){
   const t=rings[i],v=max(0,t),a=tau*j/sides;
   const flute=sin(5*a+1.52*v+baseAngle)+.36*sin(9*a+2*v);
   const root=Math.exp(-v*23);
   const radius=.014+(1-v*.98)*R*(1+.052*flute+root*(.47+.32*flute));
   const normal=polar(a+.11*flute+.19*root,.99,.053+.23*root).normalize();
   const p=stem(t).add(polar(a,radius,0));
   const lichen=sin(3.44*a+22*t)>.46&&sin(5*a-2.4*t)>.04;
   const L=(.73+.373*v+.085*flute)*(1-.38*root);
   w.vertex(p,normal,0,max(0,p.y)*.035,L);
   const i3=w.C.length-3;
   for(let k=0;k<3;k++)w.C[i3+k]*=tone[k]*(lichen?[1.025,1.31,1.23][k]:1);
   if(i&&j){const k=i*(sides+1)+j;w.I.push(k-sides-2,k-sides-1,k-1,k-sides-1,k,k-1)}
  }
  for(let i=0;i<7;i++){
   const a=baseAngle+i*tau/7+.25*r(),d=.34+.35*r(),p=polar(a,d,.094);
   w.limb(stem(.041+.028*r()),p,R*.54,.091,.68,6);
   w.limb(p,polar(a+.2,d+.37,-.42),.092,.014,.54,4);
  }
  if(broad){
   // Alternate leaders form staggered, unequal canopy lobes. The two
   // broadleaf classes use different crown spread and terminal sprays.
   const spread=kind?1.06:.84,levels=kind?7:9;
   for(let j=0;j<levels;j++){
    const u=j/levels,a=baseAngle+2.399*j+.27*r(),f=.188+.585*u;
    const A=stem(f),B=A.clone().add(polar(a,spread*(.87+.51*r()),1.29+.32*r()));
    const C=B.clone().add(polar(a+.34,spread*(.82+.57*r()),.64+1.2*r()));
    const radius=.135-.081*u;
    w.limb(A,B,radius,.62*radius,.76,6);w.limb(B,C,radius*.67,radius*.3,.95,5);
    for(let k=0;k<(mobile?3:5);k++){
     const b=a+k*1.92+.52*r(),base=k===0?B:C;
     const E=base.clone().add(polar(b,.57+.87*r(),.44+.8*r()));
     const D=base.clone().lerp(E,.69).add(polar(b+.9,.2,.14));
     w.limb(base,D,.05,.024,.92,4);w.limb(D,E,.025,.006,1,3);
     const f=.035*D.y,lum=.69+.327*u+.17*r();
     for(let p=0;p<(mobile?2:4);p++){
      const h=b+p*2.371,origin=p===0?D:E.clone().add(polar(h,.17,-.38));
      l.fan(kind,origin,polar(h,.82+.47*r(),(p===0?.77:1.57)+.63*r()),h,1.52+.83*r(),lum,.19,f,.33);
     }
    }
   }
  }else{
   // Distinct growth habits: flattening cypress sprays, open two-needle
   // pine whorls, tapered conifer tiers and long, uneven hemlock laterals.
   const levels=spire?13:pine?8:hem?9:10;
   const start=pine?.43:spire?.213:cypress?.29:.321;
   const sweep=baseAngle+(n?1.7:-.26);
   for(let j=0;j<levels;j++){
    const u=j/levels,nB=3+j%2+(hem?1:0);
    for(let k=0;k<nB;k++){
     const a=baseAngle+k*tau/nB+j*2.39+.34*r(),q=start+u*(.972-start)+.038*r();
     const A=stem(q);
     const d=(.793+.35*r())*(pine?1.89+.49*sin(PI*u)-1.04*u:hem?2.98-1.67*u:spire?2.76-2.34*u:2.54-1.74*u);
     const dy=pine?.52+.71*r():spire?-.51+.68*u:cypress?.069+.35*u:-.54+.59*u;
     const B=A.clone().add(polar(a-.12,d*.46,dy*.46-(pine?.37:.094)));
     const C=A.clone().add(polar(a,d,dy)).add(polar(sweep,(hem||pine)?.56*u:.11*u,0));
     const R=.022+.064*(1-u);
     w.limb(A,B,R,.51*R,.84,4);w.limb(B,C,.54*R,.009,.97,4);
     if(j===0&&k%2===0||pine&&j===1&&k===1)continue;
     const base=.035*B.y,L=.56+.54*u+.21*r(),tile=hem?4:kind;
     if(pine){
      for(const side of [-1,0,1]){
       const angle=a+side*(.89+.34*r()),S=side?B:C,D=polar(angle,.65+.56*r(),.64+.48*r());
       w.limb(S,S.clone().addScaledVector(D,.68),.022,.006,1.11,3);
       l.fan(3,S,D,angle,1.24+.41*r(),L,.19,base,.41);
       l.fan(3,S,polar(angle+1.54,.4,1.14),angle+1.2,1.18,L,.17,base,.37);
      }
     }else{
      l.fan(tile,A,polar(a,d*1.18,dy+.13),a,.77*d+.62,L,.116,base,.28);
      for(const sign of [-1,1]){
       const b=a+sign*(.63+.23*r()),D=polar(b,d*.59+.24,dy+.13+.21*r());
       l.fan(tile,B,D,b,1.22+.256*d,L,.194,base,.32);
       if(!mobile){
        const root=B.clone().lerp(C,.33+.48*r()),bow=hem?.89:spire?.65:.23;
        const end=polar(b,.55+.36*r(),-bow*(1-.38*u)-.24*r());
        w.limb(root,root.clone().addScaledVector(end,.68),.016,.005,.91,3);
        l.fan(tile,root,end,b,.91+.27*d,.85*L,-.081,base,.36);
        l.fan(tile,root,polar(b+.41,.42,.53+.532*r()),b+.41,.84+.19*d,L,.17,base,.34);
       }
      }
     }
    }
   }
  }
  for(let j=0;j<6;j++){
   const a=j*2.4,root=stem(.926);
   const D=polar(a,broad?.96:.33,broad?2.1:1.79-.162*j);
   if(hem)D.add(polar(baseAngle,.21+.28*j,-.21));
   l.fan(hem?4:kind,root,D,a,broad?2.25:pine?1.27:1.12,1.17,.17,.35,.32);
  }
  return [l.finish(),w.finish()];
 }
 function ground(k,n){
  const l=new Branches(),r=rand(5509+517*k+722*n);
  const fern=k===0,grass=k===1,nBlades=fern?10:grass?12:9;
  for(let i=0;i<nBlades;i++){
   const a=i*2.399+r()*.37,scale=.58+.63*r(),w0=fern?.108:grass?.256:.191;
   const base=polar(a,w0*r(),-.074);
   const d=scale*(fern?.778:grass?.41:.485);
   const rise=scale*(fern?.43+.21*r():grass?1.25+.44*r():.66+.41*r());
   l.fan(k+5,base,polar(a,d,rise),a,scale*(fern?.66:grass?.86:1.11),.77+.36*r(),fern?.217:grass?.122:.143,.04,fern?.29:.61);
  }
  return [l.finish()];
 }
 const names=['楠櫧林・狹葉多幹','楠櫧林・闊葉展冠','檜木型扁平小枝','二葉松型開展枝冠','雲杉型塔冠','鐵杉型偏垂枝冠'];
 const herb=['林下蕨叢','芒草型長葉','林緣矮灌木'];
 const tree=names.map((name,k)=>[0,1].map(n=>plus(name+(n?'乙':'甲'),model(k,n),mobile?21:61,0)));
 const lower=herb.map((name,k)=>plus(name,ground(k,0),mobile?112:433,6));
 return {tree,lower,names,herb}
}

