// exterior-camera-v2
// Body stations use z running aft from axle midpoint, all dimensions in m.
// z, half-breadth, waist, hood/deck centre, outer fender shoulder.
import * as T from '../vendor/three.module.min.js';
import {gaugeGlass} from '../ride/gaugeGlass.js';
const {sin,cos,abs,sqrt,PI,max,min,pow}=Math;
const tau=2*PI;
const mix=(a,b,t)=>a+(b-a)*t;
const table={
 porsche:{paint:0x1570b1,wb:2.450,track:1.57,tyre:.343,
  form:[[-2.228,.644,.474,.586,.57],[-2.173,.784,.521,.639,.638],[-2.044,.846,.569,.649,.69],[-1.811,.888,.665,.687,.805],[-1.243,.908,.778,.768,.879],[-.872,.88,.809,.862,.873],[-.537,.858,.828,.872,.876],[.24,.866,.84,.89,.88],[.878,.905,.869,.908,.934],[1.27,.926,.862,.921,.975],[1.59,.912,.817,.924,.957],[1.945,.873,.771,.902,.882],[2.176,.805,.699,.856,.81],[2.291,.662,.654,.816,.756]],
  // z, glass base, half-width at gutter, crown
  arc:[[-.881,.854,.674,.876],[-.657,.856,.68,1.021],[-.21,.868,.664,1.274],[.03,.87,.636,1.333],[.352,.88,.622,1.346],[.719,.891,.6,1.29],[1.085,.906,.577,1.169],[1.488,.918,.566,.995],[1.691,.922,.561,.936]],
  wind:[-.868,-.148],rear:[.744,1.617],doors:[.426],rim:5
 },
 tesla:{paint:0xe9edf2,wb:2.89,track:1.636,tyre:.364,
  form:[[-2.334,.698,.617,.773,.752],[-2.205,.82,.706,.814,.808],[-1.909,.913,.796,.856,.879],[-1.475,.948,.853,.914,.97],[-1.073,.939,.93,.969,.995],[-.55,.923,.987,1.036,1.047],[.102,.934,1.015,1.064,1.073],[.91,.947,1.076,1.119,1.133],[1.428,.96,1.105,1.17,1.194],[1.92,.924,1.088,1.161,1.16],[2.261,.837,1.034,1.134,1.128],[2.456,.73,.947,1.078,1.043]],
  arc:[[-1.088,.963,.757,.979],[-.82,1.005,.75,1.148],[-.358,1.039,.728,1.415],[-.034,1.051,.694,1.552],[.382,1.072,.669,1.624],[.787,1.096,.65,1.61],[1.236,1.125,.618,1.525],[1.556,1.153,.59,1.397],[1.937,1.154,.57,1.213],[2.051,1.151,.566,1.165]],
  wind:[-1.075,-.184],rear:[1.126,2.026],doors:[.17,1.165],rim:7
 },
 gtr:{paint:0xb9232b,wb:2.78,track:1.595,tyre:.355,
  form:[[-2.345,.705,.482,.736,.674],[-2.263,.832,.641,.765,.74],[-2.013,.905,.707,.814,.821],[-1.419,.9475,.803,.866,.908],[-1.116,.931,.844,.897,.91],[-.768,.901,.857,.912,.912],[-.16,.886,.881,.94,.94],[.68,.922,.918,.98,.989],[1.205,.944,.957,1.018,1.039],[1.533,.9475,.952,1.039,1.072],[2.134,.901,.896,1.053,1.047],[2.365,.766,.805,1.018,.98]],
  arc:[[-.977,.884,.686,.918],[-.66,.9,.685,1.081],[-.196,.933,.678,1.311],[.062,.941,.668,1.361],[.583,.966,.648,1.37],[.956,.99,.61,1.325],[1.35,1.016,.589,1.171],[1.733,1.036,.576,1.047]],
  wind:[-.961,-.096],rear:[.999,1.684],doors:[.54],rim:10
 }
};
function section(rows,z){
 let j=1;while(j<rows.length-1&&z>rows[j][0])j++;
 const a=rows[j-1],b=rows[j],l=rows[max(0,j-2)],r=rows[min(rows.length-1,j+1)];
 const d=b[0]-a[0],t=min(1,max(0,(z-a[0])/d));
 return a.map((v,k)=>mix(v,b[k],t*t*(3-2*t))+t*(1-t)*d*((1-t)*(b[k]-l[k])/(b[0]-l[0])-t*(r[k]-v)/(r[0]-a[0])));
}
export function coachwork(id){
 return (body,M,H,rearMaterial)=>{
  const {box,mesh,ell,group,line,cable,surface,mat,pack,canvasMap,v,wiper}=H;
  const car=table[id],p=id==='porsche',ev=id==='tesla',r35=id==='gtr';
  const {wb,track,form,arc,wind,rear}=car,front=form[0][0],end=form.at(-1)[0];
  const paint=M.paint;paint.color.setHex(car.paint);paint.metalness=ev?.31:.52;paint.roughness=.214;
  paint.envMapIntensity=1.28;
  const {black,trim,chrome,rubber,rotor,brake,led,window:smoke,head}=M;
  const lens=mat(0x1b242a,.34,.138),silver=mat(0xa8b5bf,.71,.31);
  const accent=mat(r35?0xf59d25:p?0xe91d12:0xa3a19c,.43,.32);
  const shell=group(body),roof=group(body),under=group(body),filler=group(body);
  shell.name='Body shell';roof.name='Glazing and roof';
  const bodyLine=z=>{
   const q=section(form,z);
   // Give each rear quarter enough material to seat the outer return.
   q[1]+=(r35?.076:ev?.039:.037)*max(0,1-(end-z)/.26)**2;
   return q;
  },cabLine=z=>{
   const q=section(arc,z);
   if(p)q[3]-=.049*min(1,max(0,(q[3]-.926)/.39));
   return q;
  };
  const half=wb/2;
  function flour(m,r,fn,start,finish,n=32,g=shell){
   return cable(g,m,r,Array.from({length:n+1},(_,i)=>fn(mix(start,finish,i/n))));
  }
  function bumperDepth(z,f){
   const nf=max(0,1-(z-front)/.51),nr=max(0,1-(end-z)/.44);
   return (.054*nf*nf-(r35?.026:.042)*nr*nr)*f**4;
  }
  function crown(z,f){
   const [,w,belt,h,y]=bodyLine(z),a=abs(f),q=a*a;
   const ridge=q*q*(3-2*q);
   const lip=pow(a,16);
   const scoop=(p?.035:r35?.019:.016)*Math.exp(-((a-(p?.716:.578))**2)/.0036)*sin(PI*max(0,min(1,(z-front)/(wind[0]-front))));
   const pelvis=(p?.022:r35?.021:.014)*Math.exp(-((a-.831)**2)/.012-((z-half)**2)/.23);
   return [w*f,mix(mix(h,y,ridge),belt,lip)+.013*sin(PI*q)+scoop+pelvis,z+bumperDepth(z,f)];
  }
  // A single fairing flows across bonnet, fenders and the rear deck.
  // Avoid a solid bonnet across the driver's seat. The section under
  // the glass follows the roof's visibility when inside the car.
  for(const [a,b,g,n] of [[front,wind[0],shell,43],[rear[1],end,shell,22]])
   surface(g,paint,56,n,(u,t)=>crown(mix(a,b,t),2*u-1));
  // Leave an actual cabin opening instead of a deck running under the glass.
  for(const k of [-1,1])surface(shell,paint,9,52,(u,t)=>crown(mix(wind[0],rear[1],t),k*(.905+.095*u)));
  for(const [a,b] of [[wind[0],wind[0]+.091],[rear[1]-.137,rear[1]]])
   surface(filler,black,30,3,(u,t)=>crown(mix(a,b,t),2*u-1));
  for(const k of [-1,1]){
   const endZ=k<0?front:end;
   surface(shell,paint,48,24,(u,t)=>{
    const [x,y]=crown(endZ,2*u-1);
    return [x*(.968+.032*t+.029*sin(t*PI)),mix(.154,y,t),endZ+bumperDepth(endZ,2*u-1)-k*(.033*(1-t)**3-.007*sin(2*PI*t))];
   });
   surface(shell,trim,60,3,(u,t)=>{
    const f=2*u-1;
    return [.794*f,.152+.026*t,endZ+k*(.033-.028*t-.114*f**6)];
   });
   for(const d of [-1,1]){
    flour(trim,.021,t=>[d*(.724+.138*t),.154+.012*t,endZ-k*(.054+.392*t)],0,1,20);
    flour(paint,.015,t=>[d*(.636+.184*t),.459+.048*t,endZ-k*(.009+.212*t*t)],0,1,24);
   }
  }
  box(under,black,1.446,.136,3.98,0,.214,0);
  function sideAt(z,k,t,extra=0){
   const [,w,belt]=bodyLine(z),dz=abs(abs(z)-half),R=car.tyre+.043+(p&&z>0?.024:0);
   const sill=.158+.026*max(0,abs(z)-1.7);
   const arch=dz<R?min(belt-.003,car.tyre+sqrt(max(0,R**2-dz*dz))):sill;
   const waist=1-min(1,(abs(z)/half)**4);
   const sculpt=ev?-.035*Math.exp(-((t-.29-.08*z)**2)/.026):
      p?-.042*Math.exp(-((t-.25)**2)/.046):-.062*Math.exp(-((t-.365-.201*z)**2)/.041);
   const x=w-.023*(1-t)+.006*sin(PI*t)+waist*sculpt;
   return [k*(x+extra),mix(arch,belt,t),z+bumperDepth(z,1)-Math.sign(z)*max(0,1-min(z-front,end-z)/.206)*(.033*(1-t)**3-.007*sin(2*PI*t))];
  }
  function pane(z,k,t){
   const [,base,gutter,H]=cabLine(z),w=bodyLine(z)[1]-.071;
   return [k*mix(w,gutter,t)+k*.015*sin(t*PI),mix(base,max(base+.006,H-.038),t),z];
  }
  function top(z,u){
   const [,base,gutter,H]=cabLine(z);
   return [gutter*u,mix(H,max(base+.006,H-.038),u*u),z];
  }
  const [A,B]=[arc[0][0],arc.at(-1)[0]];
  for(const [a,b,m] of [[A,wind[0],paint],[wind[0],wind[1],smoke],[wind[1],rear[0],ev?smoke:paint],[rear[0],rear[1],smoke],[rear[1],B,paint]]){
    surface(roof,m,26,Math.max(3,Math.ceil((b-a)*21)),(t,u)=>top(mix(a,b,u),2*t-1));
  }
  for(const z of [...wind,...rear])flour(black,.01,u=>top(z,u),-1,1,24,roof);
  for(const k of [-1,1]){
   const gap=half-car.tyre-.067;
   surface(shell,paint,192,10,(u,t)=>sideAt(mix(front,end,u),k,t));
   flour(trim,.0028,z=>sideAt(z,k,.902,.001),-gap+.012,gap-.012,42);
   for(const z of [-half,half]){
    const R=car.tyre+.044+(p&&z>0?.024:0);
    const wheelLip=(a,offset)=>{const b=z+cos(a)*R;return [k*(bodyLine(b)[1]-.022+offset),car.tyre+sin(a)*R,b]};
    surface(shell,black,46,2,(u,t)=>wheelLip(u*PI,-t*.272));
    // Opaque inner tub closes the sightline through the opposite arch.
    surface(shell,black,36,2,(u,t)=>{
     const q=wheelLip(u*PI,-.274);
     return [k*.522,mix(.166,q[1]+.027,t),q[2]];
    });
    surface(shell,ev?trim:paint,48,6,(u,t)=>{
     const a=u*PI,q=wheelLip(a,.003),f=(ev?.042:.019)*t;
     q[0]+=k*(.016*sin(PI*t)+.007*t);q[1]+=f*sin(a);q[2]+=f*cos(a);return q;
    });
    flour(ev?black:paint,ev?.012:.009,a=>wheelLip(a,.006),0,PI,42);
    for(const s of [-1,1]){
     const a=wheelLip(s<0?PI:0,.001);
     line(shell,ev?trim:paint,ev?.021:.013,a,[a[0],.173,a[2]+s*.019]);
    }
   }
   // Side glass, painted A/C pillars, brightwork and integrated mirrors.
   const windowEnd=B-(p?.36:r35?.433:.20);
   for(const [l,r,m] of [[A,A+.095,paint],[A+.095,windowEnd,smoke],[windowEnd,B,paint]])
    surface(roof,m,Math.max(3,Math.ceil((r-l)*19)),6,(u,t)=>pane(mix(l,r,u),k,t));
   for(const j of [0,1])flour(j&&!ev?paint:black,j?(ev?.019:.022):.014,z=>pane(z,k,j),A,B,60,roof);
   for(const z of [A+.096,windowEnd,...car.doors]){
    const ratio=z===windowEnd?-.138:z===A+.096?.214:-.104;
    surface(roof,black,3,18,(u,t)=>{
     const a=pane(z+t*ratio+.047*(u-.5),k,t);a[0]+=.004*k;return a;
    });
   }
   surface(roof,paint,84,4,(u,t)=>{
    const z=mix(A,B,u),a=pane(z,k,0),b=crown(z,k);
    return a.map((v,i)=>mix(v,b[i],t));
   });
   surface(shell,ev||r35?trim:paint,32,8,(u,t)=>{
    const z=mix(-gap,gap,u),st=sideAt(z,k,.10);
    return [k*(bodyLine(z)[1]-.026+.024*sin(t*PI)),mix(r35?.127:.152,st[1],t),z];
   });
   flour(ev?trim:paint,.011,z=>sideAt(z,k,.081),-gap,gap);
   if(r35)flour(black,.016,z=>[k*(bodyLine(z)[1]-.011),.14,z],-gap,gap);
   for(const z of car.doors){
    const f=sideAt(z-.135,k,.873,.011);
    box(shell,ev?black:trim,.017,.029,.178,...f);
    if(!ev)box(shell,paint,.021,.022,.142,f[0]+k*.007,f[1]+.006,f[2]);
   }
   for(const z of [A+.138,...car.doors]){
    const q=min(gap-.022,max(-gap+.022,z));
    flour(black,.0038,t=>sideAt(mix(q,z,t),k,t,.002),.058,1,25);
   }
   const stem=A+.336,base=pane(stem,k,0),mx=p?.922:ev?.954:.962,fw=p?.09:.11;
   line(shell,black,.027,base,[k*mx,base[1]+.097,stem+.079]);
   ell(shell,black,fw,.052,.074,k*mx,base[1]+.121,stem+.091);
   ell(shell,paint,fw,.049,.078,k*mx,base[1]+.144,stem+.091);
   ell(shell,M.mirror,fw*.86,.042,.012,k*mx,base[1]+.129,stem+.154);
   flour(silver,.003,t=>[k*(mx+t*fw),base[1]+.127,stem+.091-.075*sqrt(max(0,1-t*t))],.02,.96,14);
   if(r35){
    const z=-.911;
    const relief=(u,v)=>sideAt(z+.118*u+.133*v,k,.23+.695*v,.006+.014*sin(PI*u));
    surface(shell,black,4,12,relief);
    for(const u of [0,1])flour(u===0?silver:trim,.012,t=>relief(u,t),0,1,17);
    flour(silver,.009,t=>relief(t,.99),0,1,7);
    for(let j=1;j<=4;j++)flour(trim,.005,t=>relief(t,.148*j),0,1,6);
   }
   if(ev){
    const pt=sideAt(-.962,k,.84,.003);
    ell(shell,black,.012,.038,.066,...pt);
    ell(shell,M.mirror,.007,.016,.016,pt[0]+k*.009,pt[1],pt[2]+.023);
   }
   flour(trim,.003,z=>{const a=crown(z,k*(p?.504:.58));a[1]+=.004;return a},front+.221,A-.03);
  }
  // Nose, lights, blades, intakes and model-specific rear panels.
  const ring=(m,x,y,z,r,b)=>mesh(shell,m,new T.TorusGeometry(r,b,7,36),x,y,z);
  // Rounded multi-level recesses: black cavity, return walls, moulded rim,
  // independent fins. Horizontal sweep follows each bumper around the corner.
  function recess(k,xc,yc,w,h,sweep,shear=0,depth=.021,fillet=.18){
   const map=(x,y,z=0)=>[k*(xc+x*w+shear*y),yc+y*h,front-depth+sweep*x+.008*x*x-z];
   const shape=(a,m=1)=>{
    const round=t=>Math.sign(t)*abs(t)**fillet;
    return [m*round(cos(a*tau)),m*round(sin(a*tau))];
   };
   surface(shell,black,36,1,(u,t)=>map(...shape(u,t)));
   surface(shell,trim,36,3,(u,t)=>map(...shape(u,1+.014*t),t*.016));
   flour(trim,.007,u=>map(...shape(u,1.014),.016),0,1,36);
   return map;
  }
  const grille=recess(1,0,r35?.314:ev?.268:.302,r35?.499:ev?.554:.349,r35?.118:ev?.08:.098,0,0,.014);
  for(let j=-2;j<=2;j++)flour(trim,.004,t=>grille(t,.333*j,.011),-.97,.97,12);
  if(r35){
   const upper=recess(1,0,.567,.508,.126,0,0,.017);
   for(const k of [-1,1]){
    // Paired diagonals create a real mesh behind the satin V surround.
    for(let i=-11;i<=10;i++){
     const x=(i+.46)/12;
     line(shell,trim,.003,upper(x-.074*k,-.80,.006),upper(x+.074*k,.8,.006));
    }
    const v=[[k*.512,.69,front-.03],[k*.391,.495,front-.036],[k*.316,.447,front-.038],[0,.447,front-.039]];
    cable(shell,silver,.018,v);
    const lower=recess(k,.656,.313,.142,.125,.048,-.025,.002,.5);
    flour(head,.013,t=>lower(t,.364,.021),-.706,.743,13);
    flour(trim,.012,t=>lower(t,.155,.021),-.81,.78,13);
    const hood=(t,s)=>{
     const q=crown(-1.645+.352*t,k*(.319+.117*t+.105*s*sqrt(t)));
     q[1]+=.006-.001*s;return q;
    };
    surface(shell,black,15,5,(u,t)=>hood(.005+.995*u,2*t-1));
    flour(trim,.005,t=>hood(1,t),-1,1,9);
    for(const s of [-1,1])flour(paint,.006,t=>hood(t,s),.003,1,16);
   }
  }else if(p){
   for(const k of [-1,1]){
    const inlet=recess(k,.568,.33,.173,.105,.052,.006,.008,.27);
    for(let i=-1;i<=1;i++)flour(trim,.009,x=>inlet(x,i*.45,.007),-.942,.932,12);
    flour(lens,.021,x=>inlet(x,.985,.018),-.864,.871,13);
    flour(head,.008,x=>inlet(x,1.02,.04),-.837,.832,13);
    flour(paint,.017,x=>inlet(x,.65,.031),-.98,.98,15);
   }
  }else{
   for(const k of [-1,1]){
    const corner=recess(k,.674,.51,.113,.063,.044,.009,.006,.54);
    flour(lens,.024,u=>corner(u,.16,.018),-.698,.787,14);
    for(let n=0;n<2;n++){
     const p=corner(-.3+.496*n,.21,.04);
     ell(shell,chrome,.032,.022,.008,...p);p[2]-=.006;
     ell(shell,head,.024,.018,.009,...p);
    }
    const port=recess(k,.743,.297,.027,.08,.011,.036,-.037,.5);
    flour(black,.009,t=>port(0,t,.015),-.84,.89,10);
   }
  }
  for(const k of [-1,1]){
   const blade=(u,t)=>[k*(.552+.236*u),.168+.069*u*u-.01*t,front+.117*u**3-.024+.085*t];
   surface(shell,black,17,2,blade);
   flour(r35?trim:paint,.011,u=>blade(u,0),0,1,17);
  }
  for(const k of [-1,1]){
   if(p){
    const face=group(shell,k*.656,.681,-1.951);
    face.rotation.set(.766,-k*.239,.055*k,'YXZ');
    ell(face,paint,.177,.195,.107,0,0,.023);
    ell(face,lens,.156,.172,.057,0,0,-.031);
    for(const [r,b,m] of [[.158,.012,paint],[.146,.004,silver],[.134,.004,head]]){
     const tor=mesh(face,m,new T.TorusGeometry(r,b,9,60),0,0,-.071);tor.scale.y=1.054;
    }
    ell(face,chrome,.061,.057,.018,0,0,-.089);
    ell(face,M.window,.049,.046,.023,0,0,-.103);
    ell(face,M.mirror,.035,.033,.009,0,0,-.123);
    for(let j=0;j<4;j++){
     const x=(j%2-.5)*.151,y=(Math.floor(j/2)-.5)*.137;
     ell(face,silver,.038,.017,.008,x,y,-.086);
     box(face,head,.055,.017,.015,x,y,-.096);
    }
    pack(face);
   }else{
    if(ev){
     // Flush aero fascia and running-light ribbon wrap around the front corners.
     const crest=z=>crown(z,k*.65);
     flour(trim,.0035,t=>crest(t),front+.132,wind[0]-.02,24);
     cable(shell,lens,.034,[[0,.734,front-.018],[k*.55,.732,front-.017],[k*.713,.735,front+.016],[k*.846,.788,front+.218]],true);
     cable(shell,head,.012,[[0,.739,front-.053],[k*.55,.738,front-.051],[k*.714,.74,front-.019],[k*.843,.796,front+.179]],true);
    }else{
    const start=front+.033,l=.543;
    const point=(t,u)=>{
     const z=start+l*t,x=k*(.434+.35*t+(.095+.079*sin(t*PI))*u);
     const f=x/bodyLine(z)[1];
     const xyz=crown(z,min(1,abs(f))*k);
     xyz[1]+=.018;return xyz;
    };
    surface(shell,lens,24,6,point);
    flour(head,.012,u=>{const a=point(u,.17);a[1]+=.008;return a},0,.98);
    flour(silver,.006,u=>point(u,.91),0,1);
    for(let j=0;j<3;j++){
     const q=point(.19+j*.207,.551);
     ell(shell,silver,.046,.022,.044,...q);
     ell(shell,head,.035,.019,.032,q[0],q[1]+.009,q[2]-.017);
    }
    flour(head,.009,u=>point(.06,.182+.596*u),0,1,8);
    }
   }
   if(r35)for(const [x,r] of [[.462,.092],[.708,.116]]){
    const y=.824;
    const first=shell.children.length;
    // Blend the rear light tubs into the painted rear quarter. The
    // top of each bucket turns down under the shoulder before the wing.
    surface(shell,paint,42,6,(u,t)=>{
     const a=u*tau,outer=x>.5,expansion=outer?.023:.012;
     const rad=r+.027+t*expansion+.006*sin(PI*t);
     const X=x+cos(a)*rad;
     return [k*X,y+sin(a)*rad,end+.025-.023*t-(outer?.199:.051)*t*t];
    });
    surface(shell,lens,44,2,(u,t)=>{
     const a=u*tau,radius=(r+.026)*t;
     return [k*(x+cos(a)*radius),y+sin(a)*radius,end+.026+.001*t];
    });
    ell(shell,lens,x>.5?.145:.114,r+.026,.105,k*x,y,end-.062);
    ring(trim,k*x,y,end+.006,r+.017,.012);
    ring(led,k*x,y,end+.041,r,.014);
    ring(brake,k*x,y,end+.043,r-.023,.01);
    ell(shell,r>.10?M.ruby:M.reverse,r*.52,r*.52,.018,k*x,y,end+.046);
    for(const obj of shell.children.slice(first))obj.position.z-=x>.5?.033:.018;
   }
   if(!ev){
    for(const off of (r35?[-.071,.071]:[0])){
     const x=k*((r35?.57:.559)+off);
     const tail=ring(chrome,x,.232,end+.034,.057,.009);
     const core=ell(shell,black,.057,.057,.029,x,.232,end+.006);
     surface(shell,trim,32,2,(u,t)=>[x+(p?.085:.057)*cos(PI*2*u),.232+.057*sin(PI*2*u),end-.128+.162*t]);
     if(p){tail.scale.x=1.52;core.scale.x*=1.52}
    }
   }
  }
  const valance=(u,t)=>{
   const f=2*u-1;
   return [f*(ev?.807:.76),.14+.208*t+.053*f**4+(r35?.099:ev?.177:.056)*t*(1-f*f),
    end+.011-.024*(1-t)**2-.082*f**6+.007*sin(PI*t)];
  };
  surface(shell,trim,48,7,valance);
  flour(black,.015,u=>valance(u,1),0,1,36);
  for(let i=-3;i<=3;i++){
   const x=i*(ev?.151:.129);
   if(ev&&i%2)continue;
   box(shell,black,.019,.091,.177,x,.166,end-.054).rotation.x=.187;
  }
  const plateY=r35?.554:ev?.536:.428;
  box(shell,black,.462,.175,.064,0,plateY,end-.003);
  box(shell,M.plate,.406,.153,.008,0,plateY,end+.035);
  for(const k of [-1,1]){
   box(shell,silver,.046,.008,.017,k*.115,plateY+.089,end+.026);
   box(shell,black,.059,.013,.012,k*.115,plateY+.095,end+.019);
  }
  if(r35){
   for(const k of [-1,1]){
    // Angular lower corner extractor and bumper crease above the diffuser.
    surface(shell,trim,10,4,(u,t)=>{
     const x=.713+.068*u+.045*t;
     return [k*x,.351+.245*t+.012*u,end-.044-.069*u-.026*t];
    });
    flour(black,.005,t=>[k*(.39+.388*t),.571-.095*t,end+.007-.069*t**4],0,1,22);
    box(shell,trim,.055,.21,.169,k*.53,1.112,end-.225).rotation.x=.406;
    box(shell,paint,.055,.098,.268,k*.816,1.186,end-.217).rotation.x=.12;
   }
   const wing=(u,t)=>{
    const f=2*u-1;
    return [f*.83,1.217-.037*f**4+.018*sin(PI*t)+.018*t,end-.343+.23*t-.037*f**4];
   };
   surface(shell,paint,36,9,wing);
   surface(shell,black,36,4,(u,t)=>{let q=wing(u,t);q[1]-=.027;return q});
   for(const t of [0,1])flour(paint,.016,u=>{const q=wing(u,t);q[1]-=.013;return q},0,1,32);
   box(shell,brake,.543,.023,.017,0,1.192,end-.106);
  }else if(ev){
   // The upper lip hides the light source above the concave reflector.
   const band=(u,t)=>{
    const f=2*u-1;
    return [.763*f,.848+.129*t+.012*f**4,end+.022-.04*f**6-.01*sin(PI*t)];
   };
   surface(shell,lens,48,8,band);
   for(const [t0,t1,m] of [[.48,.68,M.ruby],[.68,.82,led],[.82,.96,M.ruby]])
    surface(shell,m,32,2,(u,t)=>{const q=band(u,mix(t0,t1,t));q[2]+=.003;return q});
   flour(black,.022,u=>band(u,1),0,1,40);
   for(const k of [-1,1]){
    const corner=[[.511,.918,-.014],[.619,.918,-.018],[.719,.913,-.039],[.812,.93,-.179],[.883,.956,-.403]];
    const arc=(dy,dz=0)=>corner.map(([x,y,z])=>[k*x,y+dy,z+end+dz]);
    cable(shell,lens,.047,arc(0),true);
    cable(shell,led,.014,arc(.024,.052),true);
    cable(shell,brake,.014,[[k*.601,.894,end+.033],[k*.691,.886,end+.019],[k*.79,.872,end-.153]],true);
    box(shell,M.reverse,.103,.018,.02,k*.495,.825,end+.062);
   }
  }else{
   const bar=(u,t)=>{const f=2*u-1;return [.773*f,.653+.108*t+.016*f*f,end+.017-.055*f**6+.005*sin(PI*t)]};
   surface(shell,lens,48,5,bar);
   flour(M.ruby,.014,u=>bar(u,.683),0,1,38);
   flour(led,.008,u=>{const q=bar(u,.693);q[2]+=.012;return q},0,1,38);
   for(const k of [-1,1]){
    box(shell,brake,.308,.037,.024,k*.584,.724,end+.022);
    cable(shell,led,.017,[[k*.728,.731,end+.005],[k*.81,.73,end-.126],[k*.865,.761,end-.316]],true);
   }
   for(let i=-10;i<=10;i++){
    const a=crown(1.88,i*.054);
    box(shell,i===0?brake:trim,.019,.022,.211,a[0],a[1]+.014,a[2]).rotation.x=.045;
   }
  }
  // Secondary contours retained under grazing reflections.
  if(r35){
   for(const k of [-1,1]){
    for(const [x,r] of [[.462,.092],[.708,.116]]){
     const inset=x>.5?.033:.018;
     ring(lens,k*x,.824,end+.048-inset,r+.017,.006);
     for(let j=0;j<20;j++){
      const a=2*PI*j/20;
      box(shell,brake,.008,.008,.004,k*x+(r-.023)*cos(a),.824+(r-.023)*sin(a),end+.053-inset).rotation.z=a;
     }
    }
    for(const off of [-.071,.071])ring(trim,k*(.57+off),.232,end+.022,.048,.004);
    box(shell,black,.42,.013,.16,k*.38,.166,end-.046);
   }
  }else if(p){
   for(const k of [-1,1]){
    ring(black,k*.559,.232,end+.021,.048,.004).scale.x=1.51;
    cable(shell,trim,.006,[[k*.025,.80,end+.006],[k*.48,.781,end-.014],[k*.676,.752,end-.036],[k*.797,.78,end-.184]],true);
    box(shell,M.ruby,.217,.019,.018,k*.524,.348,end+.007);
   }
  }else{
   for(const k of [-1,1]){
    cable(shell,trim,.006,[[k*.673,.793,end-.019],[k*.713,.645,end-.029],[k*.61,.426,end-.019],[k*.378,.407,end-.002]],true);
    box(shell,M.ruby,.205,.023,.021,k*.615,.365,end+.004);
   }
   box(shell,trim,1.159,.018,.051,0,1.164,2.019);
   box(shell,brake,.51,.009,.017,0,1.156,2.048);
  }
  pack(shell);pack(roof);pack(under);
  const glazing=H.cabinOccluders(roof,smoke);
  // Wheel assemblies remain independent of the sprung shell.
  const wheels=[];
  for(const z of [-half,half])for(const k of [-1,1]){
   const R=car.tyre+(p&&z>0?.014:0);
   const hub=group(body.parent,k*track/2,R,z),rim=group(hub);
   wheels.push({z,side:k,hub,rim,radius:R});
  }
  const cab=group(body),frame=group(cab),steering=group(cab,-.345,ev?.907:p?.77:.825,-.24);
  const rise=ev?.116:r35?.049:0;
  frame.position.y=rise;
  // Dark instrument binnacle, lower dash, centre vents and a raised coaming.
  box(frame,trim,1.687,.309,.317,0,.595,-.598);
  box(frame,black,1.685,.072,.062,0,.785,-.389);
  for(let j=0;j<4;j++)box(frame,trim,1.663,.007,.024,0,.761+j*.014,-.357);
  for(const x of [-.759,-.596,-.054,.086,.582,.729])
   box(frame,silver,.006,.049,.019,x,.782,-.346);
  if(!ev)ell(frame,black,.286,.167,.122,-.342,.87,-.687);
  box(frame,black,1.737,.167,.574,0,.777,-.684);
  box(frame,trim,1.63,.056,1.53,0,.346,-.147);
  for(const k of [-1,1]){
   box(frame,black,.143,.446,1.343,k*.781,.597,-.114);
   box(frame,trim,.117,.049,1.026,k*.699,.618,-.028);
   line(frame,silver,.008,[k*.711,.746,-.641],[k*.711,.746,.34]);
  }
  box(frame,ev?silver:trim,1.72,.059,.09,0,.841,-.42);
  box(frame,p?accent:chrome,1.69,.006,.01,0,.837,-.363);
  for(const k of [-1,1]){
   line(frame,trim,.057,[k*.823,.842,-.913],[k*.656,1.346,-.161]);
   line(frame,black,.066,[k*.846,.84,-.892],[k*.865,.854,.526]);
  }
  box(frame,black,.245,.079,.028,0,1.294,-.561);
  const mirror=mesh(frame,rearMaterial,new T.PlaneGeometry(.224,.061),0,1.295,-.543);
  const uv=mirror.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
  const screen=canvasMap(768,300,()=>{}),screenMat=new T.MeshBasicMaterial({map:screen,toneMapped:false});
  // Seat the entire instrument, including the housing and glass, just
  // above the cross-car trim. The bar's top is at .8705 m in frame space.
  // The wheel still occludes the cluster naturally from the driver's eye.
  const gaugeX=ev?.003:-.341,gW=ev?.376:.449,gH=ev?.197:.141;
  const gaugeY=p?.977:.8705+.002+(gH+.022)*.5;
  if(ev)box(frame,black,.129,.061,.076,gaugeX,.859,-.481);
  box(frame,black,gW+.023,gH+.022,.034,gaugeX,gaugeY,ev?-.437:-.509);
  const display=mesh(frame,screenMat,new T.PlaneGeometry(gW,gH),gaugeX,gaugeY,ev?-.418:-.49);
  gaugeGlass(display,{car:true});
  steering.rotation.x=-.265;
  mesh(steering,black,new T.TorusGeometry(.166,.018,12,52));
  for(const k of [-1,1]){
   line(steering,trim,.02,[0,-.014,0],[k*.163,.009,0]);
   line(steering,silver,.005,[k*.064,-.023,.019],[k*.136,-.003,.019]);
   line(steering,trim,.014,[k*.019,-.051,0],[k*.039,-.16,0]);
  }
  ell(steering,black,.079,.064,.032,0,0,.001);
  if(!ev)for(const k of [-1,1]){
   box(steering,silver,.029,.109,.014,k*.126,.038,-.039).rotation.z=-k*.169;
   for(let i=0;i<3;i++)box(steering,black,.021,.005,.013,k*.126,.069-i*.01,-.036);
   const ox=gaugeX+k*.194;
   box(frame,trim,.022,gH+.045,.042,ox+k*.036,gaugeY,-.512);
   box(frame,black,.029,.017,.047,ox+k*.035,gaugeY+gH*.535,-.502);
  }
  if(ev){
   box(frame,black,.828,.013,.034,.403,.855,-.399);
   box(frame,silver,.828,.004,.014,.403,.848,-.388);
  }else{
   const x=p?.081:.048;
   box(frame,trim,.245,.112,.019,x,.762,-.34);
   box(frame,black,.228,.088,.011,x,.765,-.327);
   for(const s of [-1,1])ell(frame,silver,.009,.009,.012,x+s*.116,.716,-.318);
  }
  pack(steering);pack(frame);
  const blades=[-.66,.042].map(x=>wiper(cab,M,x));
  for(const blade of blades)blade.parent.position.y=.887+rise;
  let prev='',wipe=0;
  function update({view=0,speed=0,rpm,steer=0,gear,env,dt=0}){
   cab.visible=view===1;filler.visible=view===0;glazing(view);steering.rotation.z=-steer*4.66;
   if(!cab.visible)return;
   if(ev)screenMat.color.setScalar(globalThis.cineActive?1-.69*(env.night||0):1);
   wipe=env.rain>.04?(wipe+dt*(.67+env.rain*.66))%1:0;
   for(const b of blades)b.rotation.z=-1.413+.673*(1-cos(wipe*2*PI));
   const km=Math.round(abs(speed)*3.6),rev=Math.round((rpm||0)*.01);
   const key=[km,rev,gear].join('.');
   if(prev===key)return;
   prev=key;const c=screen.image.getContext('2d');
   c.fillStyle=ev?'#e6eced':'#131516';c.fillRect(0,0,768,300);
   c.textAlign='center';
   const drive=speed<0?'R':ev?'D':'D'+(gear||1);
   if(!ev){
    const dial=(x,rad,value,count,step)=>{
     const Y=146;
     c.beginPath();c.arc(x,Y,rad,0,2*PI);c.fillStyle='#0e1114';c.fill();
     c.lineWidth=4;c.strokeStyle=p?'#738387':'#59656c';c.stroke();
     for(let i=0;i<=count*4;i++){
      const a=2.17+4.94*i/(count*4),D=i%4===0?rad*.79:rad*.891;
      c.strokeStyle=i>count*3.3?'#ff4f32':'#f9fbf8';
      c.beginPath();c.moveTo(x+cos(a)*D,Y+sin(a)*D);c.lineTo(x+cos(a)*rad*.955,Y+sin(a)*rad*.955);c.stroke();
      if(i%4===0&&rad>80){
       c.font='bold '+Math.floor(rad*.164)+'px Arial';c.fillStyle='#e8eded';
       c.fillText(i*step/4,x+cos(a)*rad*.646,Y+sin(a)*rad*.646+7);
      }
     }
     const a=2.17+4.94*Math.min(1,value);
     c.beginPath();c.moveTo(x,Y);c.lineTo(x+rad*.827*cos(a),Y+rad*.827*sin(a));
     c.strokeStyle=p?'#eff6fc':'#ff6536';c.lineWidth=6;c.stroke();
    };
    if(p){dial(62,58,.52,6,1);dial(705,58,.68,6,1)}
    dial(p?207:142,96,km/320,8,40);
    dial(p?561:626,96,.61,6,1);
    dial(384,131,rev/900,9,1);
    c.fillStyle='#f8fafc';c.font='bold 57px Arial';c.fillText(km,384,222);
    c.font='bold 22px Arial';c.fillText('km/h',384,252);
    c.font='bold 43px Arial';c.fillText(drive,p?561:626,199);
   }else{
    c.fillStyle='#141c24';c.font='bold 123px Arial';c.fillText(km,177,174);
    c.font='32px Arial';c.fillText('km/h',177,222);
    c.font='bold 47px Arial';c.fillText(drive,622,158);
    // The centre display includes lane markings, a vehicle
    // silhouette and the selected drive direction.
    c.fillStyle='#b3c3cb';c.beginPath();c.roundRect(415,24,79,164,26);c.fill();
    c.fillStyle='#2a343f';c.beginPath();c.roundRect(425,55,59,104,14);c.fill();
    for(const k of [-1,1]){
     c.fillStyle='#7c96a0';c.fillRect(455+k*71,25,4,159);
     c.fillStyle='#333a3e';c.fillRect(449+k*37,53,11,23);c.fillRect(449+k*37,136,11,25);
    }
    c.fillStyle='#397f83';c.fillRect(285,253,420,6);c.fillStyle='#bfc9ce';c.fillRect(292,44,4,177)}
   screen.needsUpdate=true;
  }
  // Place wheel pivots on the chassis for suspension. Bring them into the
  // showroom with the body when the preview is detached from the chassis.
  return {wheels,update,eye:[-.345,1.168+rise,.171],front:[0,1.136,-1.12],eyePitch:-.207,frontPitch:-.124,track,wheelbase:wb};
 };
}
