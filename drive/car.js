import {makeE250} from './garage/e250.js';
import {makeM5} from './garage/m5g90.js';
import {makePhantom} from './garage/phantom.js';
import {makeRevuelto} from './garage/revuelto.js';
import {finishMaterial} from './garage/tractorPaint.js';
import {make770} from './garage/tractor.js';
// exterior-camera-v2
import {coachwork} from './garage/coachwork.js';
import {autos26} from './garage/autos26.js';
import {touring26} from './garage/touring26.js';
import {retro26} from './garage/retro26.js';
import {gaugeGlass} from './ride/gaugeGlass.js';
import {createHelmetPose} from './ride/helmetPose.js';
import {mobile} from './mobile.js';
import {makeGogoro} from './garage/gogoro.js';
// Original procedural 4.36 m GT. Local front = -Z, axle plane = ground + 0.33 m.
import * as T from './vendor/three.module.min.js';
import {palaceFinish} from './garage/palaceFinish.js';
import {sedanOptics} from './garage/sedanOptics.js';
import {make960} from './garage/sedan960.js';
import {passengerCabin} from './garage/passengerCabin.js';
import {makeAE86} from './ae86.js';
import {makeCB350} from './cb350.js';
import {classic} from './ride/classics.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

const {sin,cos,abs,atan2,exp,PI,hypot,sqrt,min,max}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const v=(...a)=>new T.Vector3(...a);
function add(parent,object,x=0,y=0,z=0){
  object.position.set(x,y,z);parent.add(object);return object;
}
function group(parent,...p){return add(parent,new T.Group(),...p)}
function mat(color,metalness=0,roughness=.5){
  return new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
}
function mesh(parent,m,geometry,...p){
  const obj=add(parent,new T.Mesh(geometry,m),...p);
  obj.castShadow=true;obj.receiveShadow=true;
  return obj;
}
function box(g,m,w,h,d,...p){return mesh(g,m,new T.BoxGeometry(w,h,d),...p)}
function ell(g,m,w,h,d,...p){
  const n=w>.18?24:16;
  const a=mesh(g,m,new T.SphereGeometry(1,n,n/2),...p);
  a.scale.set(w,h,d);return a;
}
function cable(g,m,r,points,smooth=false){
  const curve = new T.CatmullRomCurve3(points.map(p=>v(...p)));
  return mesh(g,m,new T.TubeGeometry(curve,smooth?max(14,points.length*4):points.length-1,r,6,false));
}
function line(g,m,r,a,b){
  const u=v(...a),d=v(...b).sub(u);
  const o=mesh(g,m,new T.CylinderGeometry(r,r,d.length(),8),...u.addScaledVector(d,.5).toArray());
  o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o;
}
function surface(g,m,n,k,sample){
  const pos=[],idx=[],uv=[];
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
    pos.push(...sample(i/n,j/k,i,j));uv.push(i/n,j/k);
    let a=j*(n+1)+i,b=a+n+1;if(i<n&&j<k)idx.push(a,a+1,b,b,a+1,b+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  return mesh(g,m,geo);
}
// Merge fixed parts within each animated assembly. Keep moving wheels, wipers, etc. separate.
function pack(g){
  const buckets=new Map();
  for(const a of [...g.children])if(a.isMesh){
    a.updateMatrix();
    const geo=a.geometry.index?a.geometry.toNonIndexed():a.geometry;
    geo.applyMatrix4(a.matrix);
    if(!buckets.has(a.material))buckets.set(a.material,[]);
    buckets.get(a.material).push(geo);g.remove(a);
  }
  for(const [m,geos] of buckets)mesh(g,m,mergeGeometries(geos));
}
function canvasMap(w,h,draw){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m;
}
function plate(){
  const m=mat(0xffffff,.06,.34);
  m.map=canvasMap(512,216,(c,w,h)=>{
    c.fillStyle='#eeeede';c.fillRect(0,0,w,h);
    c.strokeStyle='#343737';c.lineWidth=6;c.strokeRect(4,4,w-8,h-8);
    c.font='bold 127px Arial';c.textAlign='center';c.fillStyle='#152024';
    c.fillText('YMS-0201',256,158,460);
    for(const a of [110,402])for(const b of [18,198]){
      c.beginPath();c.arc(a,b,6,0,2*PI);c.fill();
    }
  });
  m.emissiveMap=m.map;m.emissive.set(0xffffff);return m;
}
function carBody(parent,M){
  const shell=group(parent), glass=group(parent);
  const {paint,black,trim,mirror,window,led,brake,reverse,head,ruby,chrome}=M;
  const width=z=>.894+.036*exp(-(((abs(z)-1.29)/.56)**2));
  const belt=z=>.937+.035*clamp(z,-.9,1.78)-.19*max(0,-z-1.32);
  const shoulder=(x,z)=>belt(z)+.04*(1-(x/width(z))**2);
  const stations=[[.155,-.058,-.068],[.194,-.024,-.007],[.229,-.016,0],
    [.255,-.021,-.02],[.376,-.028,-.012],[.43,-.005,.008],[.536,.002,.013],
    [.583,0,.006],[.669,-.012,-.015],[.709,-.005,-.011],[.761,.002,0],
    [.855,.003,.007],[.913,0,0],[.968,-.014,-.028],[1,-.042,-.06]];
  const arch=z=>.33+sqrt(max(0,.367**2-(abs(z)-1.25)**2));
  function panel(sign,i,j){
    const [a,b,c]=stations[j];
    const corner=i<=24||i>=144;
    const u=corner?clamp(min(i,168-i)/24,0,1):1;
    const w=corner?sin(u*PI/2):1;
    const dz=1-.35*w*w-.618*w**8-.032*u**14;
    let z=i<=24?-1.886-(.26+c)*dz:i>=144?1.886+(.27+c)*dz:1.886*(i-84)/60;
    const inner=abs(abs(z)-1.25);
    let y=belt(z)*a;
    if(!corner&&inner<.39){
      const edge=inner<.367?arch(z):mix(.33,.155,(inner-.367)/.023);
      y=mix(edge,belt(z),clamp((a-.155)/.845,0,1));
    }
    const x=w*(width(z)+b);
    return [sign*x,y,z];
  }
  for(const s of [-1,1]){
    for(const [start,end,m] of [[0,4,black],[4,14,paint]]){
      surface(shell,m,168,end-start,(u,f,i,j)=>panel(s,i,start+j));
    }
    // Two halves of a single crowned hood and trunk deck.
    for(const [start,end,inset] of [[0,52,0],[52,143,.9],[143,168,0]])
    surface(shell,paint,end-start,inset?2:10,(u,f,i)=>{
      const [x,y,z]=panel(s,start+i,14);
      f=mix(inset,1,f);
      return [x*f,y+.04*(1-f*f)*(x/.86)**2,z];
    });
    for(const ax of [-1.25,1.25]){
      const outline=[];
      for(let i=0;i<=48;i++){
        const a=PI*i/48,z=ax-.366*cos(a);
        outline.push([s*(width(z)-.017),.33+.366*sin(a),z]);
      }
      cable(shell,black,.016,outline);
      surface(shell,black,48,1,(u,f,i)=>[outline[i][0]-s*.257*f,outline[i][1],outline[i][2]]);
      ell(shell,black,.09,.37,.374,s*.675,.326,ax);
    }
    cable(shell,trim,.01,[[s*.865,.234,-.873],[s*.883,.248,0],[s*.865,.234,.875]],true);
    for(const z of [-.83,.58]){
      cable(shell,black,.0035,[4,5,6,7,8,9,10,11,12,13,14].map(j=>{
        const [a,b]=stations[j];return [s*(width(z)+b+.002),belt(z)*a,z];
      }));
    }
    ell(shell,trim,.013,.022,.091,s*.898,.826,.415);
    ell(shell,paint,.016,.014,.083,s*.902,.833,.417);
    const crease=[];
    for(let a=0;a<=40;a++){
      const z=-1.98+a*.022;
      crease.push([s*.56,shoulder(.576,z)+.001,z]);
    }
    cable(shell,trim,.003,crease);
  }
  box(shell,black,1.53,.13,3.91,0,.221,0);
  // Compound-curved glazing. A smooth transverse crown follows a raked roof profile.
  const profile=[[-1.11,.888,.875],[-1.047,.962,.866],[-.825,1.131,.806],
    [-.44,1.342,.713],[-.29,1.393,.698],[-.11,1.425,.685],
    [.38,1.447,.681],[.9,1.431,.695],[1.17,1.407,.703],
    [1.34,1.37,.722],[1.575,1.245,.75],[1.936,1.006,.798]];
  function roof(i,u,lift=0){
    const [z,y,w]=profile[i];
    const bulge=i<5?-.097:i>8?.09:0;
    return [w*u,y-.064*u*u+lift,z+bulge*(1-u*u)];
  }
  for(const [start,end,target,m] of [[0,1,shell,paint],[1,5,glass,window],[5,9,shell,paint],[9,11,glass,window]])
    surface(target,m,32,end-start,(u,f,i,j)=>roof(j+start,u*2-1));
  for(const s of [-1,1]){
    function side(j,f){
      const [x,y,z]=roof(j,s);
      return [mix(.856*s,x,f)+s*.017*sin(f*PI),mix(belt(z)-.018,max(belt(z),y),f),z];
    }
    for(const [start,end,target,m] of [[0,1,shell,paint],[1,8,glass,window],[8,11,shell,paint]])
      surface(target,m,end-start,6,(u,f,i)=>side(i+start,f));
    const a=Array.from({length:11},(_,i)=>roof(i+1,s));
    cable(shell,paint,.033,a,true);
    cable(shell,black,.018,a.slice(0,8).map(([x,y,z])=>[x+s*.017,y-.023,z]),true);
    cable(shell,chrome,.009,a.slice(0,8).map(([x,y,z])=>[x+s*.021,y-.036,z]),true);
    cable(shell,trim,.018,Array.from({length:8},(_,i)=>side(i+1,0)),true);
    for(const i of [6,8])line(shell,black,i===6?.037:.05,side(i,0),side(i,1));
    line(shell,trim,.029,[s*.844,.969,-.672],[s*.979,1.004,-.647]);
    ell(shell,black,.138,.066,.075,s*.985,1.049,-.672);
    ell(shell,paint,.135,.057,.068,s*.986,1.068,-.68);
    ell(shell,trim,.109,.051,.016,s*.975,1.05,-.607);
    ell(shell,head,.053,.004,.041,s*1.059,1.04,-.697);
  }
  // Narrow roof rails, antenna base and rear window weather seal.
  for(const s of [-1,1]){
    cable(shell,trim,.008,[5,6,7,8,9].map(j=>roof(j,s*.916,.002)),true);
    cable(shell,trim,.017,[9,10,11].map(j=>roof(j,s*.965,.005)),true);
  }
  ell(shell,trim,.048,.022,.093,0,1.429,.979);
  cable(shell,trim,.014,Array.from({length:31},(_,i)=>{
    const u=i/15-1;
    return [u*.775,1.046-.035*u*u,1.963-.067*u*u];
  }));
  for(let i=0;i<8;i++){
    const l=.10+i*.1, pts=[];
    for(let j=-8;j<=8;j++){
      const u=j/9;
      const a=roof(10,u),b=roof(11,u);
      pts.push(a.map((x,k)=>mix(x,b[k],l)+(k===1?.001:0)));
    }
    cable(glass,trim,.0016,pts);
  }
  surface(shell,trim,40,4,(u,f)=>{
    const a=2*u-1;
    return [a*.766,1.39-.063*a*a+.017*sin(f*PI),1.241+.29*f-.073*a*a];
  });
  ell(shell,black,.72,.019,.108,0,1.363,1.411);
  ell(shell,brake,.319,.011,.012,0,1.367,1.513);
  ell(shell,black,.031,.046,.096,0,1.455,.991).rotation.x=.29;
  // Recessed lamp bar with double return running lights and independent stop elements.
  const back=x=>2.176-.095*x*x-.167*x**8;
  const trace=(s,m,r,points)=>cable(shell,m,r,points.map(([x,y])=>[x*s,y,back(x)+.009]),true);
  surface(shell,black,64,6,(u,f)=>{
    const x=(2*u-1)*.875;
    return [x,.714+.144*f+.025*x*x,back(x)-.003-.011*(2*f-1)**2];
  });
  for(const s of [-1,1]){
    trace(s,ruby,.017,[[0,.792],[.32,.79],[.59,.797],[.775,.819],[.838,.833]]);
    trace(s,led,.008,[[0,.798],[.32,.797],[.59,.804],[.775,.826],[.838,.84]].map(([x,y])=>[x,y+.009]));
    trace(s,led,.009,[[.401,.739],[.553,.744],[.668,.754],[.756,.773],[.835,.831]]);
    for(let i=0;i<13;i++){
      const x=.423+.023*i;
      line(shell,brake,.008,[s*x,.754+.073*(x-.423),back(x)+.012],[s*(x+.022),.779+.074*(x-.423),back(x+.022)+.012]);
    }
    trace(s,reverse,.009,[[.202,.739],[.278,.74],[.316,.742]]);
    // Flush parking sensors and lower rear return between wheel and diffuser.
    for(const x of [.347,.804]){
      const z=back(x)-.002;
      ell(shell,trim,.014,.014,.008,s*x,.537,z);
      ell(shell,paint,.011,.011,.006,s*x,.537,z+.004);
    }
    trace(s,trim,.023,[[.535,.466],[.702,.466],[.814,.477]]);
    trace(s,ruby,.014,[[.59,.48],[.702,.48],[.793,.489]]);
    ell(shell,trim,.159,.065,.079,s*.567,.277,2.091);
    for(const dx of [-.059,.059]){
      line(shell,chrome,.051,[s*.567+dx,.28,2.08],[s*.567+dx,.28,2.176]);
      line(shell,black,.042,[s*.567+dx,.28,2.17],[s*.567+dx,.28,2.178]);
      mesh(shell,chrome,new T.TorusGeometry(.047,.0045,5,24),s*.567+dx,.28,2.176);
    }
    for(let j=0;j<3;j++)box(shell,trim,.016,.096,.264,s*(.09+j*.116),.197,2.04);
    cable(shell,black,.004,[[s*.65,1.01,1.912],[s*.681,.974,2.03],[s*.728,.899,back(.728)],[s*.728,.861,back(.728)]],true);
    // Grille, outer intake, running light and projector.
    ell(shell,black,.108,.109,.069,s*.693,.415,-2.041);
    ell(shell,trim,.203,.071,.104,s*.639,.597,-2.046);
    for(const a of [.562,.657])ell(shell,head,.038,.03,.022,s*a,.605,-2.149+.14*(a-.58));
    cable(shell,head,.011,[[s*.447,.646,-2.141],[s*.621,.659,-2.138],[s*.769,.636,-2.105],[s*.817,.607,-2.062]],true);
  }
  ell(shell,black,.532,.123,.055,0,.409,-2.12);
  for(let i=-13;i<=13;i++)box(shell,trim,.012,.18-.04*(i/13)**2,.025,i*.035,.402,-2.156+.022*(i/13)**2);
  // Recessed plate surround, lip and contour line below the tailgate.
  surface(shell,trim,18,4,(u,f)=>{
    const x=(.249+.055*f)*(2*u-1);
    return [x,.417+.228*f,2.177-.012*x*x];
  });
  box(shell,black,.424,.194,.024,0,.539,2.171);
  cable(shell,chrome,.007,[[-.27,.651,2.169],[0,.654,2.181],[.27,.651,2.169]],true);
  cable(shell,trim,.005,[[-.69,.718,back(.69)],[-.626,.671,back(.626)],[-.416,.659,back(.416)-.011],[0,.666,2.163],[.416,.659,back(.416)-.011],[.626,.671,back(.626)],[.69,.718,back(.69)]],true);
  cable(shell,black,.008,[[-.754,.426,back(.754)],[-.522,.421,back(.522)],[0,.405,2.175],[.522,.421,back(.522)],[.754,.426,back(.754)]],true);
  mesh(shell,M.plate,new T.PlaneGeometry(.39,.164),0,.541,2.185);
  pack(shell);pack(glass);
  return glass;
}
function wheel(parent,M,side,z){
  const hub=group(parent,side*.782,.334,z), rim=group(hub);
  const tire=[[-.111,.215],[-.116,.25],[-.115,.295],[-.101,.324],[-.083,.334],[.083,.334],[.101,.324],[.115,.295],[.116,.25],[.111,.215]];
  surface(rim,M.rubber,48,tire.length-1,(u,f,i,j)=>{
    const [x,r]=tire[j];return [x,r*cos(u*PI*2),r*sin(u*PI*2)];
  });
  function disc(m,r,x,thick){
    const a=mesh(rim,m,new T.CylinderGeometry(r,r,thick,40),side*x,0,0);a.rotation.z=PI/2;
  }
  disc(M.trim,.223,.012,.151);disc(M.rotor,.177,.088,.006);
  disc(M.black,.078,.094,.009);disc(M.chrome,.045,.112,.014);
  for(let i=0;i<10;i++){
    const a=i*PI/5,x=cos(a),y=sin(a);
    const spoke=box(rim,M.chrome,.019,.186,.016,side*.107,x*.132,y*.132);
    spoke.rotation.x=a+.143;
    const b=box(rim,M.trim,.016,.19,.038,side*.103,x*.129,y*.129);
    b.rotation.x=a+.17;
  }
  for(const r of [.218,.299]){
    const ring=mesh(rim,r===.218?M.chrome:M.trim,new T.TorusGeometry(r,.004,5,48),side*.114,0,0);
    ring.rotation.y=PI/2;
  }
  pack(rim);return {rim,hub,z,side};
}
function gauges(c,w,h,speed,rpm=840){
  c.fillStyle='#091116';c.fillRect(0,0,w,h);
  c.textAlign='center';c.lineCap='round';
  for(const i of [-1,1]){
    const x=w/2+i*292;
    for(let j=0;j<=48;j++){
      const a=2.29+j*.102;
      c.strokeStyle=j>40?'#fe6a39':'#accacb';
      c.lineWidth=j%6===0?6:3;c.beginPath();
      const r=j%6===0?99:110;
      c.moveTo(x+cos(a)*r,175+sin(a)*r);c.lineTo(x+cos(a)*121,175+sin(a)*121);c.stroke();
      if(j%6===0){
        c.font='bold 24px Arial';c.fillStyle='#d8ebeb';
        c.fillText(j/6*(i===-1?1:20),x+cos(a)*78,184+sin(a)*78);
      }
    }
    const a=2.29+min(4.86,i===-1?rpm*.000612:abs(speed)*.0306);
    c.strokeStyle='#ff7956';c.lineWidth=6;c.beginPath();c.moveTo(x,175);c.lineTo(x+cos(a)*108,175+sin(a)*108);c.stroke();
  }
  c.fillStyle='#dcf7f9';c.font='bold 133px Arial';c.fillText(abs(speed),512,186);
  c.fillStyle='#cfdbdf';c.font='32px Menlo, monospace';c.fillText('km/h',512,229);
  c.fillStyle='#ffa659';c.font='bold 41px Arial';c.fillText(speed<0?'R':'D',512,286);
}
function cockpit(parent,M){
  const cab=group(parent), fixed=group(cab),{trim,black,chrome,paint}=M;
  const driver=-.341;
  ell(fixed,black,.962,.17,.337,0,.781,-.798);
  box(fixed,trim,1.677,.041,.326,0,.914,-.936);
  for(const s of [-1,1]){
    line(fixed,trim,.069,[s*.874,.919,-1.032],[s*.69,1.365,-.317]);
    line(fixed,black,.023,[s*.814,.926,-1.029],[s*.661,1.349,-.333]);
    line(fixed,black,.054,[s*.888,.933,-1],[s*.89,.927,.55]);
  }
  box(fixed,trim,1.804,.142,.167,0,.752,-.467);
  box(fixed,chrome,1.788,.008,.012,0,.834,-.377);
  for(let j=-4;j<=4;j++)box(fixed,black,.49,.006,.016,.24,.793+j*.009,-.37);
  // Contrasting dash seam, recessed defogger slots and brushed aluminium insets.
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)box(fixed,black,.37,.009,.009,.357*s,.937,-.989+i*.016);
    line(fixed,trim,.022,[.833*s,.922,-.954],[.745*s,1.298,-.431]);
    box(fixed,black,.169,.122,1.01,s*.801,.889,-.446);
    line(fixed,chrome,.003,[.725*s,.952,-.947],[.725*s,.952,-.029]);
  }
  for(const [center,w] of [[-.713,.149],[.218,.364]]){
    box(fixed,black,w+.043,.121,.218,center,.868,-.552);
    box(fixed,trim,w+.008,.071,.04,center,.877,-.43);
    box(fixed,black,w,.062,.032,center,.877,-.421);
    for(let i=-2;i<=2;i++)box(fixed,trim,w,.005,.007,center,.877+i*.012,-.404);
    box(fixed,chrome,.041,.007,.011,center,.877,-.398);
  }
  for(let i=0;i<2;i++)line(fixed,i?M.stitch:chrome,.0018,[-.133,.851+i*.011,-.384],[.793,.851+i*.011,-.384]);
  const cluster=canvasMap(1024,320,(c,w,h)=>gauges(c,w,h,0));
  const inst=new T.MeshBasicMaterial({map:cluster});
  ell(fixed,trim,.266,.128,.206,driver,.907,-.681);
  box(fixed,black,.446,.148,.059,driver,.897,-.464);
  const display=mesh(fixed,inst,new T.PlaneGeometry(.341,.1066),driver,.897,-.425);
  display.rotation.x=-.083;
  gaugeGlass(display,{car:true});
  const alcantara=group(cab,driver,.856,-.305);
  alcantara.rotation.x=-.304;
  const helm=group(alcantara);
  mesh(helm,trim,new T.TorusGeometry(.167,.019,12,60));
  mesh(helm,black,new T.TorusGeometry(.165,.003,5,60),0,0,.017);
  for(const s of [-1,1]){
    line(helm,black,.021,[s*.04,0,0],[s*.163,.001,0]);
    line(helm,chrome,.006,[s*.037,-.026,.018],[s*.154,-.021,.013]);
    line(helm,trim,.023,[s*.015,-.045,0],[s*.022,-.163,0]);
    line(helm,chrome,.004,[s*.033,-.058,.016],[s*.024,-.149,.018]);
    for(let i=0;i<3;i++)box(helm,chrome,.009,.005,.002,s*(.088+i*.014),.002,.021);
    box(fixed,black,.069,.014,.024,driver+s*.169,.867,-.37);
  }
  box(helm,M.stitch,.017,.036,.04,0,.167,0);
  ell(helm,black,.087,.061,.033,0,0,.01);
  // Slim A-pillar handles and rear-view mirror just inside windshield.
  line(fixed,trim,.012,[0,1.618,-.448],[0,1.357,-.449]);
  box(fixed,black,.223,.074,.024,0,1.356,-.444).rotation.y=-.16;
  // Flip the rear view in mirror UVs, leave its render target unmodified.
  const rearMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});
  const rearMirror=surface(fixed,rearMaterial,28,10,(u,f)=>{
    const a=2*u-1,b=2*f-1;
    const x=.102*a*(1-.04*Math.pow(b,6));
    return [x-.002,1.356+b*.03*(1-.14*Math.pow(a,8)),-.43+.16*x];
  });
  const uv=rearMirror.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
  const sideMirror=surface(fixed,rearMaterial,16,8,(u,f)=>{
    const a=2*u-1,b=2*f-1;
    return [-.932+.086*a*(1-.12*b**4),1.058+.039*b*(1-.31*a**4),-.585+.011*a];
  });
  const sideUV=sideMirror.geometry.attributes.uv;
  for(let i=0;i<sideUV.count;i++)sideUV.setXY(i,.99-.42*sideUV.getX(i),.138+.67*sideUV.getY(i));
  const rearCamera=new T.PerspectiveCamera(27,3.3,.12,8500);
  pack(fixed);pack(helm);
  return {cab,helm,cluster,rearCamera,rearMaterial};
}
function wiper(parent,M,x){
  const arm=group(parent,x,.968,-1.155+.06*Math.abs(x));
  arm.rotation.x=.959;
  const blade=group(arm);
  line(blade,M.trim,.007,[0,0,0],[.06,.339,.002]);
  line(blade,M.black,.011,[.068,.079,0],[.044,.651,0]);
  pack(blade);
  blade.rotation.z=-1.413;
  return blade;
}
function lights(group,M,id,data){
  // Keep the same light count for all models to reuse landscape shaders.
  const bike=specs[id].bike,ae=id==='ae86';
  const truck=['scania','fh16','actros'].includes(id);
  const beam=specs[id].beam;const width=beam?beam[0]:truck?.996:id==='x350'?.129:bike?.024:ae?.576:.621,height=beam?beam[1]:truck?.723:bike?(data?.head[2]??.90):ae?.752:.632,nose=beam?beam[2]:id==='fh16'?3.55:truck?3.34:bike?(data?.head[1]??.62)+.154:ae?2.15:id==='v960'?2.36:2.17;
  const spread=truck?2.08:bike?.63:1.675;
  const lights=[];
  for(const s of [-1,1]){
    const beam=add(group,new T.SpotLight(0xfff0d7,0,54,bike?.36:.41,.78,1.79),s*width,height,-nose);
    beam.target=add(group,new T.Object3D(),s*spread,-.574,-17);
    lights.push(beam);
  }
  const tail=add(group,new T.SpotLight(0xff1611,0,3.7,1.33,.62,1.45),0,bike?(data?.tail[2]??.727):.538,truck?2.695:id==='v960'?2.62:bike?-(data?.tail[1]??-1.045)+.046:2.37);
  // The red rear lens emits behind the bike, never through the saddle.
  tail.target=add(group,new T.Object3D(),0,.06,tail.position.z+2.6);
  const fogbeam=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,side:T.BackSide,depthWrite:false,
    uniforms:{gain:{value:0}},
    vertexShader:`varying float d;void main(){d=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float gain;varying float d;void main(){
      float nearFade=1.-smoothstep(.66,.995,d);
      gl_FragColor=vec4(1.,.9,.74,gain*d*d*nearFade);
    }`
  });
  const mist=add(group,new T.Group());
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const a=add(mist,new T.Mesh(new T.CylinderGeometry(.087,1.1+i*.83,16,20,1,true),fogbeam),s*(width+spread)*.5,height-.53,-nose-8);
      a.rotation.order='YXZ';a.rotation.set(PI/2-.064,-s*.064,0);
    }
  }
  // Place the beam source beyond the bodywork. A short source distance
  // can light the back of the bonnet instead of the road on long noses.
  const filmNose=({tesla:2.402,gtr:2.418,porsche:2.296})[id]??nose;
  return function(env,stopping,speed,view=0){
    const filmCab=globalThis.cineActive&&!env.studio&&!bike&&!truck;
    const on=env.lights?1:0;
    const daylight=.23+.77*env.night;
    const intensity=on*(bike?.71:1)*(390+160*env.fog)*daylight*(1.-.56*(env.snow||0));
    for(const light of lights){
      light.intensity=intensity;
      light.position.z=-(filmCab?filmNose:nose);
    }
    // The driver's camera sees the rear of the projector housing. The
    // front emitter still illuminates the road and shows in exterior shots.
    M.head.emissiveIntensity=filmCab&&view===1?0:on*6+.38;
    M.brake.emissiveIntensity=stopping?7:.016;
    M.led.emissiveIntensity=.29+on*2.9;
    M.reverse.emissiveIntensity=speed<-.05?4:0;
    M.plate.emissiveIntensity=on*.4;
    tail.intensity=(stopping?1.8:.21*on)*(env.night+.22);
    fogbeam.uniforms.gain.value=env.fog*.049*on*daylight;
    mist.visible=env.fog>.1&&on>0;
  };
}
function shadow(parent,bike){
  const map=canvasMap(256,512,(c,w,h)=>{
    const grad=c.createRadialGradient(w/2,w/2,45,w/2,w/2,128);
    for(const [t,v] of [[0,.91],[.27,.74],[.57,.31],[1,0]])grad.addColorStop(t,'rgba(0,0,0,'+v+')');
    c.scale(1,2);c.fillStyle=grad;c.fillRect(0,0,w,w);
  });
  const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const a=add(parent,new T.Mesh(new T.PlaneGeometry(bike?1.26:3.44,bike?3.28:6.73),m),0,.034,0);
  a.rotation.x=-PI/2;
}
// Static spatial bins. Expand by the footprint so each physics substep needs one lookup.
function indexSegments(segments,pad){
  const bins=new Map(),key=(x,z)=>65536*x+z;
  for(const [x,z,b,d,w] of segments){
    const dx=b-x,dz=d-z,lenSq=dx*dx+dz*dz;
    if(lenSq<1e-8)continue;
    const seg={x,z,dx,dz,lenSq,w};
    for(let j=Math.floor((min(z,d)-pad)/16);j<=Math.floor((max(z,d)+pad)/16);j++)
    for(let i=Math.floor((min(x,b)-pad)/16);i<=Math.floor((max(x,b)+pad)/16);i++){
      const k=key(i,j);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(seg);
    }
  }
  const none=[];
  return (x,z)=>bins.get(key(Math.floor(x/16),Math.floor(z/16)))||none;
}
function nearest(seg,x,z){return clamp(((x-seg.x)*seg.dx+(z-seg.z)*seg.dz)/seg.lenSq,0,1)}
function roadsIndex(geo){
  const a=[];
  for(const r of geo.roads){
    for(let i=1;i<r.points.length;i++){
      const [x,,z]=r.points[i-1],[b,,d]=r.points[i];
      a.push([x,z,b,d,((r.widths?.[i]??r.width)*.5+.35)**2]);
    }
  }
  const segments=indexSegments(a,8);
  return (x,z)=>{
    for(const s of segments(x,z)){
      const t=nearest(s,x,z);
      if((x-s.x-t*s.dx)**2+(z-s.z-t*s.dz)**2<s.w)return true;
    }
    for(const p of geo.parking||[]){
      let inside=false;
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const [a,,b]=p[i],[c,,d]=p[j];
        if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
      }
      if(inside)return true;
    }
    return false;
  };
}
function cabinOccluders(shell,windows){
  for(const part of shell.children){
    const geom=part.geometry;
    if(!geom)continue;
    const range=Object.assign({},geom.drawRange);
    part.castShadow=part.material!==windows;
    part.onBeforeRender=()=>{if(shell.userData.inside)geom.setDrawRange(0,0)};
    part.onAfterRender=()=>geom.setDrawRange(range.start,range.count);
  }
  return function(view){
    shell.visible=view!==2;
    shell.userData.inside=view===1;
  };
}
function materials(id){
  const M={
    paint:new T.MeshPhysicalMaterial({color:0xb5b4a9,metalness:.63,roughness:.203,
      clearcoat:.83,clearcoatRoughness:.12,side:T.DoubleSide}),chrome:mat(0xcbd1d4,.83,.234),
    rubber:mat(0x1a1a1a,.02,.79),rotor:mat(0x615e57,.71,.46),
    black:mat(0x101214,.09,.66),trim:mat(0x25292b,.36,.33),stitch:mat(0xe15b28,.1,.55),
    mirror:mat(0x8399a0,.84,.094),window:mat(0x1c2a32,.41,.106),
    ruby:mat(0x9a1613,.31,.19),led:mat(0x851913,.23,.184),brake:mat(0xa21215,.1,.22),
    reverse:mat(0x666974,.21,.187),head:mat(0xd2e3ef,.33,.139),plate:plate()
  };
  // Chrome and smoked glass reflect the dynamic world probe with different intensity.
  M.window.envMapIntensity=1.65;M.chrome.envMapIntensity=1.38;
  if(id==='gt')M.paint.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 carLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncarLocal=position;');
    s.fragmentShader='varying vec3 carLocal;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float livery=.62+.38*smoothstep(.35,.74,carLocal.y);
      float hatch=smoothstep(1.7,2.1,carLocal.z);
      livery*=1.-hatch*.39*exp(-24.*abs(carLocal.y-.697));
      livery*=1.-.25*hatch*smoothstep(.92,1.,carLocal.y);
      diffuseColor.rgb*=livery;
    `);
  };
  // Fine leather grain on close interior trim.
  for(const material of [M.black,M.trim])material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 trimCoord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrimCoord=position;');
    s.fragmentShader='varying vec3 trimCoord;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec3 f=fract(floor(trimCoord*784.)*vec3(.1031,.1030,.0973));
      f+=dot(f,f.yzx+33.33);
      float grain=(fract((f.x+f.y)*f.z)-.5)*(1.-smoothstep(.56,1.38,length(vViewPosition)));
      diffuseColor.rgb*=1.+.27*grain;
      roughnessFactor=clamp(roughnessFactor+.21*grain,.17,.93);
    `);
  };
  M.head.emissive.set(0xfff6dc);M.led.emissive.set(0xff170a);M.brake.emissive.set(0xff0c04);M.reverse.emissive.set(0xfff8de);
  return M;
}
const helpers={cabinOccluders,add,group,mat,mesh,box,ell,cable,line,surface,pack,canvasMap,v,wheel,wiper};
function makeGT(body,M){
  const glass=carBody(body,M),{cab,helm,cluster,rearCamera,rearMaterial}=cockpit(body,M);
  const glazing=cabinOccluders(glass,M.window);
  const wipers=[-.665,.024].map(x=>wiper(body,M,x));
  const wheels=[-1.25,1.25].flatMap(z=>[-1,1].map(side=>wheel(body.parent,M,side,z)));
  let lastReading=NaN,lastRpm,wipe=0;
  function update({view,speed,rpm,steer,env,dt}){
    glazing(view);cab.visible=view===1;
    if(cab.visible){
      helm.rotation.z=-steer*4.65;
      const kmh=Math.round(speed*3.6),rev=Math.round((rpm??840)/60)*60;
      if(lastReading!==kmh||lastRpm!==rev){
        lastRpm=rev;
        gauges(cluster.image.getContext('2d'),1024,320,kmh,rev);
        cluster.needsUpdate=true;lastReading=kmh;
      }
    }
    if(env.rain>.06||wipe>.0001){
      wipe+=dt*(.67+.58*env.rain);
      if(wipe>1)wipe=env.rain>.06?wipe-1:0;
    }
    for(const a of wipers)a.rotation.z=-1.413+.673*(1-cos(wipe*2*PI));
  }
  return {wheels,rearCamera,rearMaterial,update,eye:[-.341,1.183,.066],front:[0,1.181,-1.067],eyePitch:-.126,frontPitch:-.132};
}
const motorcycleSpec={bike:true,wheelbase:1.44,track:0,radius:.34,offsets:[-.73,-.25,.25,.73],fov:[53,70,62],distance:5.08};
// R 18: effective wheel torque through the bevel drive, 180/65 B16.
const boxerReduction=[2.438,1.696,1.296,1.065,.903,.784].map(r=>r*1.160*3.091);
function boxerThrust(gear,v,open){
  const ratio=boxerReduction[gear-1]??boxerReduction[0];
  const rpm=max(950+870*open,v*ratio*60/(2*PI*.3202));
  if(rpm>=5750)return 0;
  // 158 Nm at 3000; over 150 from 2000 to 4000; 67 kW at 4750.
  const torque=rpm<2000?mix(103,151,(rpm-950)/1050):
    rpm<4000?158-6.8*((rpm-3000)/1000)**2:
    rpm<4750?mix(151.2,134.69,(rpm-4000)/750):
    mix(134.69,95,(rpm-4750)/1000);
  return min(7.05,torque*ratio*.90/((345+75)*.3202));
}
const specs={
  e250:{luxury:true,make:makeE250,wheelbase:2.939,track:1.623,radius:.923,offsets:[-1.53,-.53,.57,1.72],fov:[53,69,63],distance:8.1,mass:1650,kW:155,awd:false,maxSpeed:250/3.6,thrust:5.42,aero:.000221,response:8.6,steering:.563,roll:.0065,spring:222,damper:24,corners:9.2,beam:[.636,.643,2.43]},
  m5:{luxury:true,make:makeM5,wheelbase:3.006,track:1.674,radius:.976,offsets:[-1.57,-.71,.18,.99,1.59],fov:[53,69,63],distance:8.3,mass:2435,kW:535,awd:true,maxSpeed:250/3.6,thrust:9.3,aero:.00019,response:10,steering:.556,roll:.0039,spring:324,damper:30,corners:10.3,beam:[.631,.687,2.63]},
  phantom:{luxury:true,make:makePhantom,wheelbase:3.552,track:1.688,radius:1.01,offsets:[-1.73,-.79,.17,1.13,2.21],fov:[51,68,63],distance:9.4,mass:2560,kW:420,awd:false,maxSpeed:250/3.6,thrust:6.4,aero:.000206,response:6.2,steering:.595,roll:.0058,spring:174,damper:23,corners:8.5,beam:[.655,.898,2.69]},
  revuelto:{luxury:true,make:makeRevuelto,wheelbase:2.779,track:1.7105,radius:.997,offsets:[-1.55,-.81,0,.87,1.53],fov:[55,73,64],distance:7.93,mass:1925,kW:747,awd:true,maxSpeed:350/3.6,thrust:11.7,aero:.000258,response:12.2,steering:.535,roll:.0025,spring:415,damper:33,corners:11.4,beam:[.772,.551,2.535]},
  fh16:{make:(b,m,h)=>make770(b,m,h,'fh16'),truck:true,tandem:true,wheelbase:3.75,track:2.05,radius:1.269,
    offsets:[-2.19,-1.52,-.72,0,.72,1.46,2.15],fov:[56,72,64],distance:11.9,
    maxSpeed:90/3.6,power:55.7,thrust:3.15,aero:.00040},
  actros:{make:(b,m,h)=>make770(b,m,h,'actros'),truck:true,wheelbase:3.75,track:2.05,radius:1.269,
    offsets:[-1.41,-.72,0,.72,1.41,2.13],fov:[56,72,64],distance:11.35,
    maxSpeed:90/3.6,power:43,thrust:2.97,aero:.0004},
  scania:{make:make770,truck:true,wheelbase:3.75,track:2.05,radius:1.269,
    offsets:[-1.41,-.72,0,.72,1.41,2.07],fov:[56,72,64],distance:11.15,
    maxSpeed:90/3.6,power:55,thrust:3.17,aero:.00042},
  r18:{...motorcycleSpec,make:classic('r18'),wheelbase:1.731,distance:5.29,
    radius:.406,offsets:[-.81,-.272,.272,.81],maxSpeed:180/3.6,
    bank:5.67,response:.79,aero:.000921},
  cb200x:{...motorcycleSpec,make:classic('cb200x'),wheelbase:1.355,distance:4.76,maxSpeed:115/3.6,power:48.5,thrust:4.05,aero:.00127,bank:7.52,response:1.12,fov:[52,68,62]},
  mt800:{...motorcycleSpec,make:classic('mt800'),wheelbase:1.530,distance:5.06,maxSpeed:180/3.6,power:164,thrust:7.34,aero:.000942,bank:7.18,response:.93,fov:[52,68,62]},
  x350:{...motorcycleSpec,make:classic('x350'),wheelbase:1.563,distance:4.91,
    radius:.37,offsets:[-.78,-.26,.26,.78],maxSpeed:135/3.6,power:62,thrust:4.63,
    aero:.00105,bank:6.92,response:1.06,fov:[52,71,62],cvt:true},
  gogoro:{...motorcycleSpec,make:makeGogoro,wheelbase:1.306,distance:4.33,maxSpeed:92/3.6,power:36,thrust:4.17,aero:.00162,bank:6.62,response:1.13,electric:true},
  tesla:{make:coachwork('tesla'),wheelbase:2.89,track:1.636,radius:.96,offsets:[-1.48,-.49,.49,1.48],fov:[54,72,63],distance:7.78,maxSpeed:201/3.6,power:126,thrust:5.53,aero:.000355,electric:true},
  porsche:{make:coachwork('porsche'),wheelbase:2.45,track:1.57,radius:.926,offsets:[-1.36,-.45,.45,1.36],fov:[52,68,63],distance:7.28,maxSpeed:294/3.6,power:162,thrust:7.29,aero:.000305},
  gtr:{make:coachwork('gtr'),wheelbase:2.78,track:1.595,radius:.948,offsets:[-1.42,-.47,.47,1.42],fov:[52,68,63],distance:7.66,maxSpeed:315/3.6,power:183,thrust:8.56,aero:.00034},
  gt:{make:makeGT,wheelbase:2.5,track:1.564,radius:.94,offsets:[-1.30,-.44,.44,1.30],fov:[53,68,63],distance:7.15},
  v960:{make:make960,wheelbase:2.77,track:1.495,radius:.865,offsets:[-1.44,-.43,.62,1.69],fov:[52,68,63],distance:7.95,maxSpeed:210/3.6,power:74,thrust:3.77,aero:.00029},
  ae86:{make:makeAE86,wheelbase:2.4,track:1.39,radius:.833,offsets:[-1.29,-.43,.43,1.29],fov:[52,70,60],distance:7.28},
  cb350:{...motorcycleSpec,make:makeCB350,wheelbase:1.441,fov:[51,72,62],distance:4.68,maxSpeed:32,bank:7.45,response:1.08},
  meteor350:{...motorcycleSpec,make:classic('meteor350'),wheelbase:1.4,distance:4.75,maxSpeed:114/3.6,bank:6.35,response:.92},
  super650:{...motorcycleSpec,make:classic('super650'),wheelbase:1.5,distance:4.91,maxSpeed:160/3.6,bank:5.88,response:.84},
  benelli:{...motorcycleSpec,make:classic('benelli'),wheelbase:1.44,distance:4.73,maxSpeed:130/3.6,bank:7.12,response:.96}
};
import {exterior} from './ride/chase.js';
import {dronePilot} from './ride/drone.js';
import {traction} from './danda/fall.js';
export function makeCar(scene,camera,geo,barriers){
  const chassis=group(scene),models=new Map();
  let model,spec,body,wheels,bike;
  // The original cockpit owns the rear texture. All other vehicles sample it too.
  function build(id,rear){
    const base=new T.Group(),shell=group(base),M=materials(id);
    const rig=specs[id].make(shell,M,helpers,rear);
    if(specs[id].luxury){
      rig.finish=finishMaterial(M.paint,id);
      if(id==='m5'&&!mobile)rig.renderMirrors=sedanOptics(shell);
    }else if(id==='v960'){
      rig.wheelbase=2.77;rig.track=1.495;
      if(globalThis.cineKm&&!mobile){passengerCabin(id,shell,rig);rig.renderMirrors=sedanOptics(shell)}
    }else if(!specs[id].bike&&!specs[id].truck)autos26(id,shell,rig,M,helpers);
    else if(['r18','cb200x','mt800','gogoro'].includes(id))touring26(id,shell,rig,M,helpers);
    else if(specs[id].bike&&id!=='x350')retro26(id,shell,rig,M,helpers);
    if(!mobile)exterior(M,id,base);
    if(!mobile&&globalThis.palaceStudy)palaceFinish(M,id,base);
    rig.illuminate=lights(shell,M,id,rig.bike?.data);
    shadow(base,specs[id].bike);
    rig.base=base;rig.body=shell;models.set(id,rig);
    return rig;
  }
  const {rearCamera,rearMaterial}=build('gt');
  const helmetPose=createHelmetPose();
  const drone=dronePilot(camera);
  let nearWalls,paved,trail;
  function setRoads(next,walls){
    geo=next;nearWalls=geo.walls||indexSegments(walls,4);paved=geo.isPaved||roadsIndex(geo);
    trail=geo.danda&&geo.trailField?{lift:0,pitch:0,roll:0,loose:0,skid:traction(geo)}:null;
  }
  setRoads(geo,barriers);
  // A long visit to the garage must not keep every test vehicle resident.
  // The original cockpit owns the mirror, so its resources stay shared.
  function trimPreviews(keep){
    if(!mobile||models.size<2)return;
    const stale=[],retained=new Set(),unused=new Set();
    for(const [id,rig] of models)if(id!=='gt'&&rig!==model&&id!==keep)stale.push(id);
    if(!stale.length)return;
    for(const [id,rig] of models){
      const set=stale.includes(id)?unused:retained;
      const collect=o=>{
        if(o.geometry)set.add(o.geometry);
        if(o.isInstancedMesh)set.add(o);
        if(!o.material)return;
        for(const m of Array.isArray(o.material)?o.material:[o.material]){
          if(set.has(m))continue;
          set.add(m);
          for(const value of Object.values(m))if(value?.isTexture&&!value.isRenderTargetTexture)set.add(value);
        }
      };
      rig.base.traverse(collect);rig.trailer?.root.traverse(collect);
    }
    for(const id of stale){models.get(id).renderMirrors?.dispose();models.delete(id)}
    for(const item of unused)if(!retained.has(item))item.dispose();
  }
  function preview(id){
    trimPreviews(id);
    return models.get(id)||build(id,rearMaterial);
  }
  const car={get bike(){return bike},get dimensions(){return spec},preview,setRoads,selectVehicle,group:chassis,rearCamera,rearMaterial,reset,update,trail:0,trailStation:0,trailOffset:0,trailShock:0,x:0,y:0,z:0,yaw:0,speed:0,steer:0,steerLimit:.55};
  car.drone=drone;
  let lat=0,rate=0,squat=0,lean=0,heave=0,damper=0,tilt=0,roll=0,pitch=0;
  let reverseWait=0,travel=0,rearSpin=0,boxerGear=1,boxerShift=0;
  function selectVehicle(id){
    if(!Object.hasOwn(specs,id)||id===car.vehicle)return;
    const next=car.preview(id);
    if(model)chassis.remove(model.base);
    if(model?.trailer)scene.remove(model.trailer.root);
    model=next;body=model.body;spec=specs[id];bike=!!spec.bike;
    chassis.add(model.base);
    car.trailer=model.trailer;
    car.mirrors=model.renderMirrors;
    if(car.trailer)scene.add(car.trailer.root);
    trimPreviews(id);
    // Motorcycle suspension samples the ground at the two tyre contacts.
    wheels=bike?[{z:-spec.wheelbase/2,side:0},{z:spec.wheelbase/2,side:0}]:model.wheels;
    car.vehicle=id;car.rpm=undefined;car.gear=1;car.wheelbase=spec.wheelbase;
    const speed=car.speed;
    reset(car);
    car.speed=clamp(speed,bike?-1.25:-10,spec.maxSpeed??36);
  }
  // setRoads has already installed the destination's ground and barrier
  // index. Keep velocity, steering, damper travel and fifth-wheel angle.
  car.transferRoads=map=>{
    const y=car.y,yaw=car.yaw;
    Object.assign(car,map(car));
    contact(0);
    const dy=car.y-y;
    heave+=dy;position();
    car.trailer?.transfer(map,dy,geo,nearWalls);
    for(const view of [camera,rearCamera]){
      const p=map(view.position);
      view.position.set(p.x,view.position.y+dy,p.z);
      view.rotateOnWorldAxis(up,yaw-car.yaw);view.updateMatrixWorld();
    }
  };
  selectVehicle('gt');
  function reset({x,y,z,yaw}){
    helmetPose.reset();boxerGear=1;boxerShift=0;
    if(geo.island)geo.deck=y;
  Object.assign(car,{x,z,y:y??geo.height(x,z),yaw,speed:0,steer:0,steerLimit:bike?.49:.55,lean:0});
    drone.reset();lat=rate=squat=lean=reverseWait=damper=pitch=roll=0;
    car.trail=car.trailStation=car.trailOffset=car.trailShock=0;
    car.trailIncident='';car.trailDrop=car.trailSpin=car.trailSlip=0;
    trail?.skid.reset(car);rearSpin=travel=0;
    contact(0);tilt=pitch;heave=car.y;
    position();
    car.trailer?.reset(car,geo,nearWalls);
  }
  // Base grade stays separate: the existing hill damper compensates for
  // climbs, these struts follow only the local wheel ruts, ridges and holes.
  // No time-based vibration. Every axle traverses the same physical profile.
  function followTrail(h){
    const count=spec.tandem?4:wheels.length,velocity=abs(car.speed);
    const adv=car.vehicle==='mt800'||car.vehicle==='cb200x'||car.vehicle==='x350';
    const omega=bike?(adv?15.6:18.7):13.4;
    let lift=0,pitchSum=0,rollSum=0,shock=0,dirt=0,loose=0,station=0,offset=0;
    for(const w of wheels){
      const target=w.relief;
      if(!h){
        w.previous=w.sprung=target;w.rebound=0;
      }else{
        // Semi-implicit, damping ratio .67. The faster the tyre meets a
        // sharp lip, the larger the transient before the spring catches up.
        const delta=abs(target-w.previous);
        w.rebound+=(omega*omega*(target-w.sprung)-1.34*omega*w.rebound)*h;
        w.sprung+=w.rebound*h;
        shock=max(shock,min(1,delta/(h*.795)+abs(target-w.sprung)*4.2));
        w.previous=target;
      }
      const weight=spec.tandem&&w.z>0?.5:1;lift+=w.sprung*weight;
      pitchSum+=(w.z<0?w.sprung:-w.sprung)*weight;
      rollSum+=weight*w.side*w.sprung;
      station+=w.metres*weight;offset+=w.offset*weight;dirt+=w.dirt*weight;
      const [pit,rut,wear]=w.trailSample;
      loose+=weight*w.dirt*clamp(.44+.21*wear-.32*rut+.35*pit,0,1);
    }
    trail.lift=lift/count;
    trail.pitch=clamp(atan2(2*pitchSum,spec.wheelbase*count),-.071,.071);
    trail.roll=bike?0:clamp(atan2(2*rollSum,spec.track*count),-.055,.055);
    car.trail=dirt/count;
    car.trailStation=station/count;
    car.trailOffset=offset/count;
    trail.loose=loose/count;
    car.trailShock=h&&velocity>.08&&dirt>0?max(shock*min(1,velocity*.5),car.trailShock*exp(-h*12)):0;
    for(const w of wheels){
      const residual=w.relief-trail.lift+w.z*trail.pitch-w.side*spec.track*.5*trail.roll;
      const travel=bike?(adv?.046:.032):.075;
      w.deflection=clamp(residual+(bike?w.dirt*w.z*squat:0),-travel,travel);
    }
  }
  function contact(h){
    const s=sin(car.yaw),c=cos(car.yaw);
    let avg=0,front=0,left=0;const samples=spec.tandem?4:wheels.length;
    for(const wheel of wheels){
      const dx=spec.truck?wheel.hub.position.x:spec.track*.5*wheel.side,dz=wheel.z;
      const y=geo.height(car.x+c*dx-s*dz,car.z+s*dx+c*dz,trail?wheel:undefined);
      wheel.floor=y;
      const v=spec.tandem&&dz>0?y*.5:y;avg+=v;front+=dz<0?v:-v;left+=dx<0?v:-v;
    }
    if(trail)followTrail(h);
    const a=h===0?1:1-exp(-h*23);
    pitch=mix(pitch,clamp(atan2(front,spec.wheelbase*samples/2),-.53,.53),a);
    roll=bike?0:mix(roll,clamp(atan2(-left,2*spec.track),-.47,.47),a);
    car.y=avg/samples;
    if(h){
      // Damped vertical suspension; stops constrain travel on abrupt transitions.
      damper+=((car.y-heave)*(spec.spring??242)-(spec.damper??25)*damper)*h;
      heave=clamp(heave+damper*h,car.y-.105,car.y+.103);
    }
    if(!bike)for(const w of wheels){
      w.hub.position.y=(w.radius??.334)+clamp(w.floor-car.y+w.z*sin(pitch)-(spec.truck?w.hub.position.x:spec.track*.5*w.side)*sin(roll)+(trail?w.deflection:0),-.113,.084);
    }
  }
  function position(){
    chassis.position.set(car.x,car.y,car.z);
    chassis.rotation.set(pitch,-car.yaw,roll,'YXZ');
    if(trail){
      chassis.position.y+=trail.lift-trail.skid.sink+.085*car.trailDrop;
      chassis.rotation.x+=trail.pitch;
      chassis.rotation.z+=trail.roll;
    }
    car.lean=lean;
    // Roll the whole bike around the contact line. Limit suspension travel so
    // the wheels, which are part of the bike assembly, stay on the pavement.
    body.position.y=bike?clamp((heave-car.y)*.15,-.016,.016)+.061*(1-cos(lean)):heave-car.y;
    body.rotation.set(squat,0,spec.truck?clamp(-rate*car.speed*.006,-.036,.036):lean);
  }
  function motorcycle(h,turn,speed,grip){
    // Bank into a coordinated turn: tan(bank) = v * yawRate / g.
    // Blend to direct steering below walking speed. No tyre-slip accumulator.
    const v=abs(speed);
    car.steerLimit=.49/(1+.039*v*v);
    if(car.vehicle==='cb350'){
      // Constrain small handlebar movements as the front wheel speeds up.
      const high=T.MathUtils.smoothstep(v,17,30);
      const cap=Math.atan(7.15*grip*spec.wheelbase/max(v*v,1));
      car.steerLimit=mix(car.steerLimit,min(car.steerLimit,cap),high);
      turn*=1-.20*high*(1-abs(turn));
    }
    car.steer=mix(car.steer,turn*car.steerLimit,1-exp(-h*(turn?11:15)));
    const curve=Math.tan(car.steer)/spec.wheelbase;
    const corner=(spec.bank??7.65)*grip;
    const lateral=clamp(speed*speed*curve,-corner,corner);
    const target=-Math.atan(lateral/9.81);
    lean=mix(lean,target,1-exp(-h*(turn?7.8:9.5)*(spec.response??1)));
    const direct=speed*curve;
    const bankRate=-9.81*Math.tan(lean)/(v>.01?speed:1);
    const limit=corner/max(2,v);
    rate=clamp(mix(direct,bankRate,T.MathUtils.smoothstep(v,1.5,4)),-limit,limit);
    lat=0;
  }
  function automobile(h,turn,speed,grip,hand){
    if(spec.truck){
      // Steer about the rear axle. The chassis origin is the axle midpoint.
      const laden=car.trailer.attached;
      car.steerLimit=.622/(1+.014*speed*speed);
      car.steer=mix(car.steer,turn*car.steerLimit,1-exp(-h*(turn?5.4:7.8)));
      const limit=(laden?3.7:4.5)*grip/max(2,abs(speed));
      rate=clamp(speed*Math.tan(car.steer)/spec.wheelbase,-limit,limit);
      lat=rate*spec.wheelbase*.5;
      return;
    }
    car.steerLimit=(spec.steering??.55)/(1+.009*speed*speed);
    car.steer=mix(car.steer,turn*car.steerLimit,1-exp(-h*(turn?(spec.response??8):12)));
    const maxRate=(spec.corners??9.2)*grip/max(2,abs(speed));
    const ideal=speed*Math.tan(car.steer)/spec.wheelbase;
    const target=clamp(ideal,-maxRate,maxRate)*(hand?1.53:1);
    rate=mix(rate,target,1-exp(-h*(hand?4.2:10)*sqrt(grip)));
    lat+=(-rate*speed+(rate*spec.wheelbase*.5-lat)*(hand?1.14:14*grip))*h;
    lat=clamp(lat,-abs(speed)*.68,abs(speed)*.68);
    lean=mix(lean,clamp(rate*speed*(spec.roll??.007),-.067,.067),1-exp(-h*8));
  }
  function step(h,input,env){
    const skid=trail?.skid;
    skid?.sample(car,wheels,h,input,env,lean);
    const fallen=car.trailIncident==='fallen',stuck=car.trailIncident==='stuck';
    if(fallen)input={gas:0,brake:0,turn:0,hand:false};
    const {gas,brake,turn,hand}=input,old=car.speed;
    const road=paved(car.x,car.z);
    // Loose shale takes longer to stop on than hard-packed wheel
    // paths. Rain softens the fines, especially at the bottom of ruts.
    const dirt=trail&&road?car.trail:0;
    const loose=dirt?trail.loose:0;
    const grip=(road?1:.54)*(1-.427*env.wet)*(1-dirt*(.115+.085*loose+.028*env.wet))*(skid?.grip??1);
    const deflectionLoss=geo.danda?(.035+.055*loose)*min(16,abs(old))*(.27+car.trailShock):0;
    const resistance=dirt*(.105+.154*loose+.060*env.wet+.15*car.trailShock+deflectionLoss)+(skid?.drag||0);
    // S doubles as reverse after a stop. On the bike, walk it back slowly.
    reverseWait=brake>0&&old<=.06?reverseWait+h:0;
    let thrust=bike?4.95*(1-max(old,0)/34):car.vehicle==='ae86'?4.42*(1-max(old,0)/42):5.17*(1-max(old,0)/39);
    // Above 14 m/s, keep enough drive in the Imperiale's taller gears to
    // overcome road drag at 130 km/h. Leave launch and cruise response intact.
    if(car.vehicle==='benelli')thrust+=.247*max(0,old-14);
    // Wheel power per laden kilogram, capped at low-speed tractive effort.
    // Use individual torque envelopes and aerodynamic coefficients.
    // 350 single. Cap launch torque, then use the available wheel
    // power at speed. The previous linear falloff balanced drag in 3rd.
    if(car.vehicle==='cb350')thrust=min(4.55,51.7/max(old,1));
    if(car.vehicle==='meteor350')thrust=min(4.5,50/max(1,old));
    if(car.vehicle==='super650')thrust=min(6.15,96/max(1,old));
    if(spec.luxury){
      const wheelPower=spec.kW*1000*(spec.awd?.885:.904)/spec.mass;
      const adhesion=(spec.awd?12.1:7.45)*grip;
      thrust=min(spec.thrust,wheelPower/max(1,old),adhesion);
    }
    if(spec.power)thrust=min(spec.thrust,spec.power/max(1,old));
    // 566 kW engine, estimated wheel output per kg. A partly loaded
    // container uses a lower launch limit and a longer braking distance.
    const loaded=car.trailer?.attached;
    if(loaded)thrust=min(1.98,20.6/max(1,old));
    if(spec.truck&&car.gear!==boxerGear){boxerShift=.18;boxerGear=car.gear}
    if(spec.truck){boxerShift=max(0,boxerShift-h);thrust*=1-.55*min(1,boxerShift/.09)}
    if(car.vehicle==='r18'){
      // The gearbox also drives the tachometer and clutch animation when muted.
      if(car.gear!==boxerGear){
        boxerShift=car.gear>boxerGear?.215:.17;
        boxerGear=car.gear;
      }
      boxerShift=max(0,boxerShift-h);
      thrust=boxerThrust(boxerGear,old,gas)*(1-.85*min(1,boxerShift/.125));
    }
    const back=spec.truck?(reverseWait>.55?2.36*(1+old/3.35):0):bike?(reverseWait>.85?2.9*(1+old/1.25):0):(reverseWait>.32?3.6*(1+old/9):0);
    let demand=gas>0?gas*(old<-.08?9.4:thrust)
      :brake>0?-brake*(old>.06?(spec.truck?(loaded?5.93:7.1):bike?8.35:10):back):0;
    const downhill=-9.81*sin(pitch+(trail?trail.pitch:0));
    // Low-speed clutch and hill hold. Feathering reverse at the pin must
    // still engage on a grade, even at small analogue trigger values.
    if(spec.truck&&brake>0&&!gas&&old<=.06&&reverseWait>.55)
      demand-=max(0,downhill)+.18;
    const hold=abs(old)<.065&&abs(demand)<.01;
    const engineBrake=spec.truck?(1-gas)*min(.67,max(0,old)*.125):spec.electric?(1-gas)*min(1.35,max(0,old)*.34):bike&&old>1?(1-gas)*min(.96,old*.155):0;
    const aero=spec.aero|| (car.vehicle==='cb350'?.00134:car.vehicle==='meteor350'?.00126:car.vehicle==='super650'?.00094:bike?.0036:.0027);
    const drag=.214+resistance+old**2*(road?aero:.083)+(!road?.63:0)+(hand?10*grip:0)+engineBrake;
    const torque=clamp(demand*(gas>0?(skid?.drive??1):1),-9.35*grip,9.35*grip);
    let speed=hold?0:old+(torque+downhill)*h;
    speed=Math.sign(speed)*max(0,abs(speed)-drag*h);
    if(speed*old<0&&brake>0&&old>0)speed=0;
    if(fallen)speed=skid.sliding;else if(stuck)speed=0;
    car.speed=speed=bike?clamp(speed,-1.25,spec.maxSpeed):clamp(speed,spec.truck?-3.35:-10,spec.maxSpeed??36);
    if(fallen||stuck){
      rate=lat=0;lean=fallen?skid.rotation:0;
      car.steer=mix(car.steer,fallen?-skid.direction*.36:0,1-exp(-h*5));
    }else if(bike)motorcycle(h,turn,speed,grip);
    else automobile(h,turn,speed,grip,hand);
    if(car.trailSlip)rate*=1-car.trailSlip*(.38+.25*skid.brake);
    const accel=(speed-old)/h;
    squat=mix(squat,bike?clamp(accel*.003,-.027,.013):clamp(accel*.0047,-.044,.025),1-exp(-h*7));
    const oldYaw=car.yaw;
    car.yaw+=rate*h;
    const s=sin(car.yaw),c=cos(car.yaw);
    const sideSpeed=lat+(skid?.lateral||0);
    const vx=s*speed+c*sideSpeed,vz=-c*speed+s*sideSpeed;
    let x=car.x+vx*h,z=car.z+vz*h;
    // Four overlapping discs keep the front and rear from cutting through guard rails.
    for(const wall of nearWalls(x,z)){
      for(const offset of spec.offsets){
        const cx=x+offset*s,cz=z-offset*c,t=nearest(wall,cx,cz);
        let dx=cx-wall.x-t*wall.dx,dz=cz-wall.z-t*wall.dz;
        const dist=hypot(dx,dz);
        if(dist>=spec.radius)continue;
        if(dist<1e-6){dx=-s;dz=c}else{dx/=dist;dz/=dist}
        x+=dx*(spec.radius+.001-dist);z+=dz*(spec.radius+.001-dist);
        const normal=(s*car.speed+c*lat)*dx+(-c*car.speed+s*lat)*dz;
        if(normal<0){
          car.speed-=1.09*normal*(s*dx-c*dz);
          if(!bike)lat-=1.09*normal*(c*dx+s*dz);
          car.speed*=.952;lat*=.63;rate*=.36;
        }
      }
    }
    if(!road&&abs(geo.height(x,z)-geo.height(car.x,car.z))>max(.056,hypot(vx,vz)*h*.72)){
      car.speed*=-.11;lat=0;
    }else if(car.trailer&&!car.trailer.advance(car,x,z,car.yaw)){
      // Stop the complete combination, preserving the last feasible hitch
      // angle. Reversing away remains possible.
      car.yaw=oldYaw;car.speed=speed=rate=lat=0;
    }else{car.x=x;car.z=z}
    contact(h);
    travel+=(fallen?0:speed)*h;rearSpin+=car.trailSpin*h;
    if(!bike)for(const w of wheels){
      w.rim.rotation.x-=(speed+(w.z>0?car.trailSpin:0))*h/(w.radius??.334);
      if(w.z<0)w.hub.rotation.y=spec.truck?
        -atan2(spec.wheelbase*Math.tan(car.steer),spec.wheelbase-w.hub.position.x*Math.tan(car.steer)):-car.steer;
    }
    tilt=mix(tilt,pitch,1-exp(-h*6));
  }
  const eye=v(),look=v(),up=v(0,1,0);
  function frame(view,dt){
    const tall=clamp(1.48-camera.aspect,0,1);
    // Overscan the rectilinear capture. The helmet shader remaps it to
    // wide-angle optics with a fixed focal length, even under acceleration.
    const checking=car.trailer&&view===1&&car.dashFocus;
    const overview=checking==='cab';
    const fov=overview?46+tall*50:checking?23+tall*14:view===3?49+tall*17:car.helmetActive?94+tall*10-Math.min(16,Math.max(0,camera.aspect-1.82)*19):
      spec.fov[view]-(view===0&&!mobile?(bike?4.8:3.2)*(1-tall):0)+tall*17+(car.fixedFov?0:min(4,abs(car.speed)*.178));
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    if(view===3){drone.update(geo,car,dt,tilt);return}
    drone.reset();
    if(view===0){
      // Align both the boom and the sightline to the actual chassis axis.
      // Suspension/grade smoothing stays vertical, even through a hairpin.
      const coupled=car.trailer?.attached;
      const dock=car.trailer?.parked&&car.trailer.pin.distanceTo(chassis.position)<14;
      const r=(coupled?21.6:dock?2.9:spec.distance)+tall*.86,s=sin(car.yaw),c=cos(car.yaw);
      const x=car.x-s*r,z=car.z+c*r;
      let y=max(geo.height(x,z)+.62,car.y+(coupled?8.15:dock?8.4:spec.truck?4.68:bike?2.28:2.35)-tilt*r);
      for(let i=1;i<=4;i++){
        const t=i/5;
        const h=geo.height(mix(car.x,x,t),mix(car.z,z,t));
        y=max(y,car.y+1.28+(h+.39-car.y-1.28)/t);
      }
      camera.position.set(x,y,z);
      const ahead=coupled?1.85:dock?-.6:spec.truck?.55:mobile?6.4:4.12;
      look.set(car.x+ahead*s,car.y+(spec.truck?1.65:bike?.23:.614)+tilt*ahead,car.z-ahead*c);
      camera.up.copy(up);camera.lookAt(look);
    }else{
      if(overview)eye.set(-.552,2.714,-1.765);
      else eye.fromArray(view===1?model.eye:model.front);
      // A tall phone frame needs additional eye relief for both mirrors.
      if(view===1&&model.eyeRelief)eye.z+=model.eyeRelief(camera.aspect,fov);
      body.localToWorld(eye);camera.position.copy(eye);
      body.getWorldQuaternion(camera.quaternion);
      // The rider steadies their gaze relative to the horizon in a bend.
      if(bike)camera.rotateZ(-lean*(view===1?.63:.28));
      // Aim the chin mount four degrees below the rider's line of sight.
      if(overview)camera.rotateY(-.289);
      camera.rotateX(overview?-.602:checking?-.592:view===1?model.eyePitch-(car.helmetActive?.071:0):model.frontPitch);
    }
  }
  function update(dt,input,env,view=0,helmet=false){
    const active=helmet&&bike&&view===1;
    if(car.helmetActive!==active)helmetPose.reset();
    car.helmetActive=active;
    let remain=min(.12,dt);
    while(remain>1e-6){const h=min(remain,1/100);step(h,input,env);remain-=h}
    position();
    model.update({view:view===3?0:view,struts:trail&&bike?wheels:null,riderCamera:view===1?camera:null,speed:car.speed,rpm:car.rpm,gear:car.gear,steer:car.steer,travel,rearSpin,dt,env,
      input:car.trailIncident==='fallen'?{...input,gas:0,fallen:true}:input});
    rearSpin=travel=0;
    if(view===1){
      rearCamera.position.copy(body.localToWorld(eye.set(0,bike?1.14:1.27,bike?.87:1.667)));
      body.getWorldQuaternion(rearCamera.quaternion);
      rearCamera.rotateY(Math.PI);rearCamera.rotateX(-.094);
      rearCamera.updateMatrixWorld();
      rearMaterial.color.setHex(rearMaterial.map?0xffffff:0x455b67);
    }
    model.illuminate(env,input.brake>.02||input.hand||car.speed<-.1&&input.gas>.02,car.speed,view);
    car.trailer?.lighting();
    frame(view,dt);
    if(active)helmetPose.update(camera,car,dt);
    if(car.trailDrop&&(view===1||view===2)){
      // A rider can counter-rotate their gaze while banking, not once down.
      const q=car.trailDrop;
      camera.rotateZ(car.lean*(view===1?.55:.25)*q);
      camera.position.x=mix(camera.position.x,car.x,.16*q);
      camera.position.z=mix(camera.position.z,car.z,.16*q);
      camera.position.y=max(camera.position.y,geo.height(camera.position.x,camera.position.z)+.4);
    }
  }
  return car;
}
