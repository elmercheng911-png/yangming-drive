// 770 S Highline. Local origin midway between axles, z points aft, units in metres.
// Chassis envelope from Scania Italy S770-A4x2.pdf. Bonnet, lamp cut-outs and
// glasshouse profiles are estimates from the UK V8 gallery (red 770S,
// product-benefits.jpeg & 20118-006.jpeg) and Swiss Käppeli 770 S 4x2.
// No external bitmaps: grille, trims, lenses and panel pressings are built here.
import * as T from '../vendor/three.module.min.js';

export function tractorCab(body,M,H){
  const {group,mat,mesh,box,surface,line,cable,pack,canvasMap}=H;
  const {paint,chrome,head,rubber,trim,black}=M;
  const {sin,cos,PI,abs,min,max,sqrt}=Math;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const sat=t=>max(0,min(1,t)),smooth=t=>sat(t)**2*(3-2*sat(t));
  const fixed=group(body),glass=group(body),mirrors=[],wipers=[];
  fixed.name='S20 • pressed panels, aero kit & optics';
  glass.name='S20 • laminated glass';
  const joint=mat(0x090b0f,.08,.57),graphite=mat(0x2b2d33,.62,.3);
  const smoked=mat(0x1c242b,.58,.13),alloy=mat(0x747980,.69,.32);
  const shadowRed=mat(0,.54,.28);
  // Shaded folds and reveals must follow the selected cab colour as well.
  shadowRed.color.copy(paint.color).multiplyScalar(.45);
  paint.userData.shades=[{material:shadowRed,factor:.45}];
  const gunmetal=mat(0x525359,.54,.315),silver=mat(0xa6a8af,.69,.246);
  const ceramic=mat(0x333439,.32,.336),optic=mat(0x32404a,.43,.127);
  optic.envMapIntensity=1.6;silver.envMapIntensity=1.28;
  const amber=mat(0xf6962b,.18,.2);
  amber.emissive.set(0xff880f);
  const running=mat(0xe4f5ff,.18,.16);
  running.emissive.set(0xc0dfff);
  const clear=mat(0x87aab5,.14,.073);
  clear.transparent=true;clear.opacity=.29;clear.depthWrite=false;clear.envMapIntensity=1.8;
  const frit=mat(0x182532,.17,.13);
  frit.transparent=true;frit.opacity=.45;frit.depthWrite=false;
  const grille=mat(0xffffff,.24,.559);
  grille.envMapIntensity=.24;
  ceramic.envMapIntensity=.68;
  // Sequential rows offset half a pitch. The three facets of each inset
  // catch skylight at different angles without thousands of separate parts.
  grille.map=canvasMap(384,332,(c,w,h)=>{
    c.fillStyle='#14161a';c.fillRect(0,0,w,h);
    for(let j=-1;j<14;j++)for(let i=-1;i<5;i++){
      const x=96*i+48*(j&1),y=h*j/12;
      c.beginPath();
      for(let k=0;k<6;k++)c.lineTo(x+29*cos(k*PI/3),y+28.94*sin(k*PI/3));
      c.closePath();c.fillStyle='#06070a';c.fill();
      const l=c.createLinearGradient(x-4,y-25,x+3,y+25);
      l.addColorStop(0,'#101114');l.addColorStop(.62,'#24282c');
      l.addColorStop(.93,'#8a8c95');l.addColorStop(1,'#464b52');
      c.strokeStyle=l;c.lineWidth=6.7;c.stroke();
    }
  });
  grille.map.wrapS=grille.map.wrapT=T.RepeatWrapping;
  grille.bumpMap=grille.map;grille.bumpScale=.0018;
  function honeycomb(a){
    const {position:p,uv}=a.geometry.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/.11,p.getY(i)/.0953);
    return a;
  }
  // A section follows its own profile instead of stretching a box over the
  // glass, corner ducts or wheel well. Each row is [height, half-width, ...].
  function loft(m,rows,n,fn,g=fixed){
    return surface(g,m,n,rows.length-1,(u,v,i,j)=>fn(u,...rows[j]));
  }
  function rib(m,points,r=.005,g=fixed){
    for(let i=1;i<points.length;i++)line(g,m,r,points[i-1],points[i]);
  }
  function patch(m,coords,point,g=fixed){
    const ps=coords.map(([x,y])=>new T.Vector2(x,y));
    const a=new T.BufferGeometry(),positions=coords.flatMap(v=>point(...v));
    a.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    a.setAttribute('uv',new T.Float32BufferAttribute(coords.flat(),2));
    a.setIndex(T.ShapeUtils.triangulateShape(ps,[]).flat());a.computeVertexNormals();
    return mesh(g,m,a);
  }
  const sides=[-1,1];
  // Slight crown across the grille, tighter curl toward the corner of the cab.
  const nose=(x,y,d=0)=>-3.303+.066*x*x+.044*x**6+.084*smooth((y-1.54)/.66)+d;
  const front=(x,y,d)=>[x,y,nose(x,y,d)];
  function face(m,rows){
    const a=loft(m,rows,42,(u,y,w,d=0)=>front((2*u-1)*w,y,d));
    if(m===grille)honeycomb(a);
    return a;
  }
  face(paint,[[.219,1.05,.078],[.233,1.05,.034],[.319,1.05,.009],[.51,1.05,.007],
    [.534,1.05,.017],[.56,1.05,.01],[.967,1.05,.011],[1.63,1.05,.011],[1.93,1.05,.01],[2.10,1.05,.012],[2.188,1.05,.013]]);
  face(rubber,[[.191,1.05,.096],[.208,1.05,.043],[.231,1.05,.043]]);
  // OEM V8 fascia. Recessed radiator, vanes and a raised satin ledge
  // transition into a pair of forward-facing winglets at each corner.
  face(joint,[[.455,.56,-.009],[.55,.8,-.009],[.945,.853,-.008],
    [1.53,.938,-.008],[1.94,1.027,-.008],[2.103,1.047,-.007],[2.156,1.047,-.003]]);
  face(graphite,[[.46,.55,-.011],[.546,.785,-.013],[.935,.836,-.015],
    [1.54,.918,-.015],[1.84,.959,-.013],[2.081,1.031,-.01],[2.152,1.034,-.005]]);
  const tiers=[[1.485,.646,.193,.922],[1.219,.615,.185,.889],[.974,.594,.161,.849],[.742,.565,.122,.812]];
  for(const [y,w,h,wing] of tiers){
    const a=y+h;
    face(black,[[y-.014,w-.036,-.018],[y+.025,w+.031,-.021],[a-.008,w+.041,-.022],[a,w+.027,-.02]]);
    face(grille,[[y,w-.066,-.024],[y+.015,w-.038,-.022],[y+.04,w-.022,-.022],
      [a-.012,w+.007,-.022],[a-.006,w,-.021]]);
    face(joint,[[a-.015,w+.017,-.026],[a-.005,w+.032,-.028],[a+.005,w+.037,-.021]]);
    face(joint,[[y-.082,w-.033,-.024],[y-.06,w-.012,-.028],[y-.008,w-.021,-.031]]);
    // Radiused channels, with an actual section return at each end.
    const shape=t=>smooth((abs(t)-.83)/.17);
    function flange(m,rows){
      loft(m,rows,56,(u,dy,d,span,upturn)=>{
        const a=u*2-1,b=shape(a);
        return front((w+span)*a,y+dy+upturn*b,d+.005*b);
      });
    }
    flange(gunmetal,[[-.068,-.025,-.016,.005],[-.06,-.033,-.015,.006],
      [-.041,-.036,-.014,.012],[-.022,-.036,-.013,.016],[-.012,-.035,-.015,.038],[-.005,-.028,-.022,.043],[0,-.021,-.019,.039]]);
    flange(alloy,[[-.014,-.037,-.015,.035],[-.009,-.034,-.016,.041]]);
    for(const s of sides){
      const p=(m,rows)=>loft(m,rows,10,(u,dy,x0,x1,d,rise=0)=>{
        const b=u*u*(3.-2.*u);
        return front(s*lerp(x0,x1,u),y+dy+rise*b,d+.003*b**4);
      });
      p(ceramic,[[.016,w-.016,wing-.018,-.026,.027],
        [.04,w-.011,wing+.002,-.029,.018],[h-.025,w+.015,wing+.027,-.027,.018],[h+.009,w+.033,wing+.017,-.02,.014]]);
      p(graphite,[[.043,w-.012,wing-.007,-.032,.031],[.062,w+.004,wing+.006,-.031,.019],[h-.038,w+.023,wing+.015,-.034,.004]]);
      p(gunmetal,[[-.061,w-.033,wing-.021,-.024,.031],[-.053,w-.018,wing-.009,-.033,.035],
        [-.035,w-.018,wing-.007,-.036,.035],[.022,w-.016,wing,-.036,.026],
        [.031,w-.016,wing+.003,-.032,.026],[.042,w-.019,wing+.001,-.021,.02]]);
      p(silver,[[.018,w-.018,wing-.002,-.037,.023],[.025,w-.016,wing,-.035,.025]]);
      rib(trim,[front(s*(w-.018),y+.027,-.034),front(s*(w-.007),y+.087,-.028),
        front(s*(w+.019),a-.015,-.026)],.005);
    }
  }
  // Extra spacing and dark weatherstrip between cab and tilting bumper.
  face(joint,[[.873,.812,-.029],[.909,.823,-.03]]);
  face(ceramic,[[.873,.77,-.032],[.893,.782,-.034],[.9,.782,-.031]]);
  face(black,[[.629,.484,-.026],[.641,.513,-.026],[.673,.541,-.024]]);
  face(silver,[[.622,.468,-.029],[.631,.501,-.033],[.638,.509,-.031]]);
  face(grille,[[.46,.555,-.021],[.469,.59,-.021],[.516,.566,-.021],[.581,.53,-.021]]);
  face(joint,[[.467,.145,-.025],[.581,.123,-.024]]);
  face(trim,[[.469,.135,-.028],[.575,.117,-.026]]);
  box(fixed,joint,.486,.168,.017,0,.357,-3.303);
  box(fixed,M.plate,.448,.148,.006,0,.357,-3.314);
  for(const s of sides){
    const pts=[[.211,.449],[.549,.452],[.601,.46],[.794,.54]];
    rib(paint,pts.map(([x,y])=>front(s*x,y,-.019)),.011);
    rib(joint,[[.585,.468],[.694,.508],[.791,.547],[.811,.776],[.82,.918]].map(([x,y])=>front(s*x,y,-.024)),.006);
    rib(joint,[[.782,.295],[.781,.346],[.795,.54]].map(([x,y])=>front(s*x,y,-.011)),.005);
    rib(gunmetal,[[.481,.627],[.51,.634],[.54,.666]].map(([x,y])=>front(s*x,y,-.033)),.006);
    const p=front(s*.202,.358,-.02);
    H.ell(fixed,graphite,.006,.006,.004,p[0],p[1],-3.319);
  }
  face(shadowRed,[[.251,.452,-.006],[.259,.475,-.009],[.276,.501,-.005]]);
  // The original 770S nose has a contrasting sculpted centre panel.
  // Branding is omitted consistently across the game's vehicles.
  face(ceramic,[[1.668,.484,-.018],[1.685,.524,-.029],[1.706,.552,-.034],[1.84,.624,-.035],
    [1.95,.696,-.035],[2.011,.777,-.032],[2.103,1.009,-.022],[2.135,1.032,-.019],
    [2.167,1.044,-.013],[2.191,1.046,.014]]);
  face(graphite,[[1.674,.506,-.025],[1.684,.531,-.032],[1.694,.541,-.032]]);
  face(black,[[2.083,.433,-.033],[2.139,.625,-.031],[2.181,.911,-.021],[2.197,.986,-.002]]);
  face(graphite,[[2.093,.417,-.036],[2.107,.457,-.037],[2.116,.468,-.031]]);
  for(const s of sides){
    const trimLine=[[.391,2.105],[.486,2.114],[.54,2.146],[.619,2.154],[.985,2.173]];
    rib(gunmetal,trimLine.map(([x,y])=>front(s*x,y,-.041)),.011);
    rib(silver,trimLine.slice(1).map(([x,y])=>front(s*x,y+.008,-.046)),.004);
    rib(joint,[[.478,2.112],[.526,2.147],[.629,2.166],[.97,2.179]].map(([x,y])=>front(s*x,y,-.024)),.009);
  }
  // Upper side running lamps, primary projector housings and low cornering lamps.
  // All lens strips are conformed to the actual bow of the cab front.
  for(const s of sides){
    const panel=(m,pts,d=-.028)=>patch(m,pts,(x,y)=>front(s*x,y,d));
    const bar=(m,p,d,r)=>rib(m,p.map(([x,y])=>front(s*x,y,d)),r);
    const band=(m,rows,d=-.027)=>loft(m,rows,10,(u,y,x0,x1)=>front(s*lerp(x0,x1,u),y,d));
    // The upper eyebrows are independent of the main lamps, framed above
    // two small mesh ducts. A tiny raised bezel breaks up a uniform glow.
    honeycomb(band(grille,[[1.695,.566,.929],[1.813,.622,.958],[1.87,.689,.977]],-.023));
    const blade=[[.55,1.712],[.621,1.856],[.672,1.932],[.735,1.982],[.848,2.025],[1.007,2.056]];
    band(joint,[[1.835,.646,.698],[1.851,.65,.957],[1.924,.69,.986],[1.974,.743,1.003],[2.043,.972,1.015]],-.029);
    band(silver,[[1.861,.683,.956],[1.912,.711,.969],[1.949,.757,.978],[2.009,.965,.992]],-.035);
    band(smoked,[[1.875,.697,.949],[1.912,.728,.964],[1.944,.773,.974],[1.991,.961,.986]],-.039);
    bar(gunmetal,blade,-.039,.017);
    bar(silver,blade,-.049,.008);
    bar(running,[[.684,1.868],[.811,1.87],[.958,1.879]],-.045,.007);
    for(let i=0;i<5;i++){
      const x=.725+i*.046,y=1.883+i*.004,h=.023+i*.013;
      panel(silver,[[x,y],[x+.029,y+.003],[x+.044,y+h],[x+.013,y+h-.004]],-.046);
      bar(i===4?chrome:running,[[x+.005,y+.005],[x+.031,y+.01]],-.051,.0048);
      bar(optic,[[x+.013,y+.014],[x+.024,y+h-.004]],-.049,.005);
    }
    band(black,[[.535,.773,1.172],[.596,.78,1.193],[.842,.822,1.186],[.907,.834,1.168]],-.023);
    band(graphite,[[.561,.786,.842],[.59,.791,1.118],[.631,.797,1.165],[.812,.818,1.161],[.874,1.131,1.155]],-.031);
    band(silver,[[.578,.79,.871],[.622,.805,1.166],[.797,.823,1.164],[.857,1.126,1.154]],-.039);
    band(smoked,[[.59,.806,.858],[.631,.814,1.15],[.779,.833,1.149],[.846,1.113,1.149]],-.043);
    // Separate, faceted reflector bowls with a plano-convex inner lens.
    // Coordinates are sampled on the swept front so no glass is coplanar.
    function projector(x,y,rx,ry,back,bulb,full){
      const lens=(m,offsets,n)=>loft(m,offsets,n,(u,r,d)=>{
        const t=2*PI*u;
        const f=v=>full?v:Math.sign(v)*abs(v)**.43;
        const a=x+rx*f(cos(t))*r,b=y+ry*f(sin(t))*r+.125*(a-x);
        return front(s*a,b,back+d);
      });
      lens(joint,[[1.07,.001],[1.064,-.004],[.93,-.007],[.78,-.003]],16);
      lens(full?silver:alloy,[[.999,-.005],[.962,-.009],[.91,-.009],[.879,-.005]],20);
      lens(full?chrome:graphite,[[.899,-.007],[.85,-.013],[.803,-.011],[.646,-.005]],20);
      lens(optic,[[.812,-.011],[.63,-.014],[.003,-.019]],20);
      lens(bulb,[[full?.466:.186,-.023],[.154,-.024],[.0001,-.025]],16);
      if(!full){
        for(let k=-1;k<=1;k++){
          const a=x+rx*k*.42;
          bar(k===0?alloy:silver,[[a-rx*.04,y-ry*.553],[a+rx*.122,y+ry*.55]],back-.022,.0018);
        }
        bar(chrome,[[x-rx*.66,y-ry*.64],[x+rx*.68,y-ry*.46]],back-.022,.003);
      }
      if(full){
        for(let j=0;j<7;j++){
          const phi=j*PI/6;
          bar(alloy,[[x+rx*.72*cos(phi),y+ry*.72*sin(phi)],[x+rx*.93*cos(phi),y+ry*.93*sin(phi)]],back-.014,.0017);
        }
      }
    }
    projector(.87,.719,.041,.043,-.046,head,false);
    projector(.957,.731,.038,.046,-.046,head,false);
    projector(1.065,.747,.062,.071,-.046,head,true);
    bar(silver,[[.808,.673],[.92,.672],[1.021,.683]],-.053,.005);
    bar(chrome,[[.804,.63],[.844,.619],[.936,.631],[1.112,.665],[1.158,.693]],-.054,.02);
    bar(running,[[.807,.628],[.853,.612],[.956,.628],[1.109,.656],[1.153,.685]],-.068,.0148);
    bar(amber,[[1.143,.676],[1.149,.826]],-.054,.007);
    for(let i=0;i<8;i++){
      const y=.693+i*.016;
      bar(chrome,[[1.137,y],[1.156,y+.006]],-.057,.0025);
    }
    // One uninterrupted curved outer lens over the low/high-beam cluster.
    const cover=band(clear,[[.581,.799,.831],[.593,.8,.922],[.644,.814,1.149],
      [.677,.815,1.17],[.79,.828,1.174],[.87,1.144,1.168]],-.085);
    glass.add(cover);
    bar(paint,[[.792,.533],[.941,.556],[1.124,.594],[1.184,.627]],-.031,.014);
    band(black,[[.307,.788,.929],[.332,.78,1.079],[.425,.78,1.11],[.501,.899,1.111],[.528,1.066,1.109]],-.012);
    band(silver,[[.32,.79,.91],[.355,.789,1.063],[.412,.794,1.097],[.486,.879,1.091],[.51,1.065,1.082]],-.021);
    band(smoked,[[.347,.811,.965],[.376,.803,1.027],[.453,.819,1.038],[.48,1.028,1.033]],-.028);
    for(let i=0;i<3;i++){
      const x=.846+i*.071;
      projector(x,.405+i*.009,.033,.046,-.032,head,false);
    }
    bar(chrome,[[.795,.349],[.972,.371],[1.047,.396]],-.051,.006);
    for(let k=0;k<6;k++)bar(alloy,[[1.042+k*.007,.377+k*.005],[1.051+k*.007,.478+k*.004]],-.043,.0028);
    panel(shadowRed,[[.582,.325],[.635,.32],[.643,.385],[.591,.392]],.002);
    bar(shadowRed,[[.79,.29],[.936,.296],[1.114,.302],[1.193,.324]],-.01,.005);
  }
  // Cowl quarters wrap into the chamfered A pillars. The sill drops toward
  // the front edge so the lower mirror arm never passes through the glass.
  const wall=(s,z,y,d=0)=>[s*(1.244-.027*smooth((y-2.1)/1.1)+d),y,z];
  const windshield=(x,y,d=0)=>[x,y,-3.222+(y-2.165)*.202+.068*x*x+.022*x**8+d];
  const corners=[[.196,1.22,.096],[.223,1.22,.052],[.24,1.236,.037],[.315,1.248,.009],
    [.537,1.25,.01],[.543,1.25,.023],[.558,1.25,.007],[.875,1.25,.01],
    [.911,1.25,.022],[.953,1.239,.022],[.96,1.239,.006],[1.44,1.244,.005],
    [1.625,1.244,.003],[1.908,1.243,.002],[2.046,1.238,.003],[2.112,1.207,.008],[2.183,1.155,.012]];
  const fenderCenter=-1.875;
  for(const s of sides){
    const corner=(u,y,x1,d)=>{
      const th=u*PI*.5,x=lerp(1.021,x1,sin(th));
      const z=nose(x,y,d)+.039*(1-cos(th));
      return [x*s,y,lerp(z,-2.897+.146*max(0,y-2.05),u**4)];
    };
    loft(paint,corners,16,corner);
    loft(rubber,[[.193,1.227,.059],[.222,1.231,.046]],14,corner);
    loft(joint,[[.904,1.251,.009],[.94,1.251,.011],[.949,1.25,.006]],14,corner);
    loft(black,[[.897,1.223,-.003],[.933,1.223,-.003],[.948,1.223,-.002]],10,(u,y,x,d)=>front(s*lerp(.85,1.172,u),y,d));
    rib(joint,[[.92,.826],[1.286,.891],[1.6,.937],[1.862,.988],[2.086,1.046]].map(([y,x])=>front(s*x,y,-.024)),.0075);
    // Stamped steps and amber reflectors fore of the wheel.
    const sidePanel=(m,poly,d=0)=>patch(m,poly,(z,y)=>wall(s,z,y,d));
    const seal=(m,p,r=.005,d=.006)=>rib(m,p.map(([z,y])=>wall(s,z,y,d)),r);
    sidePanel(paint,[[-2.907,.228],[-2.5,.244],[-2.49,.666],[-2.438,.844],[-2.332,.961],[-2.911,.958]]);
    sidePanel(rubber,[[-2.914,.19],[-2.488,.22],[-2.49,.265],[-2.912,.238]],.003);
    for(const [y,h] of [[.305,.19],[.555,.245]]){
      sidePanel(joint,[[-2.877,y],[-2.548,y],[-2.524,y+h],[-2.88,y+h]],.004);
      sidePanel(trim,[[-2.855,y+.025],[-2.568,y+.025],[-2.542,y+h-.019],[-2.859,y+h-.019]],.007);
      box(fixed,alloy,.084,.024,.361,s*1.232,y+.016,-2.704);
      for(let k=0;k<9;k++)box(fixed,black,.008,.014,.011,s*1.271,y+.018,k*.036-2.85);
      seal(shadowRed,[[-2.894,y+h+.017],[-2.513,y+h+.017]]);
    }
    sidePanel(graphite,[[-2.861,.818],[-2.557,.818],[-2.563,.883],[-2.863,.883]],.004);
    sidePanel(amber,[[-2.769,.825],[-2.638,.825],[-2.641,.868],[-2.77,.868]],.008);
    // Arch flange, inner mud liner and the folded face above the tyre.
    const arch=[
      [-2.503,.485],[-2.501,.663],[-2.475,.754],[-2.417,.856],[-2.323,.975],
      [-2.235,1.045],[-2.127,1.093],[-2.035,1.112],[-1.875,1.119],[-1.722,1.112],
      [-1.605,1.088],[-1.505,1.04],[-1.396,.96],[-1.316,.851],[-1.265,.706],[-1.25,.558],[-1.25,.31]];
    const band=(m,rows)=>loft(m,rows,arch.length-1,(u,x,r)=>{
      const [z,y]=arch[Math.round(u*(arch.length-1))];
      return [s*x,y+r*max(0,(y-.545)/.575),z+r*(z-fenderCenter)/.625];
    });
    band(rubber,[[.68,.007],[1.223,.007],[1.254,.002],[1.256,.053]]);
    band(paint,[[1.251,.038],[1.27,.049],[1.273,.084],[1.263,.115],[1.242,.126]]);
    band(shadowRed,[[1.244,.125],[1.244,.132]]);
    box(fixed,rubber,.507,.424,.027,s*.991,.345,-1.2);
    box(fixed,trim,.519,.036,.055,s*.99,.527,-1.209);
    const door=[[-2.907,.956],[-2.409,.959],[-2.315,1.09],[-2.182,1.187],[-2.058,1.231],
      [-1.875,1.247],[-1.674,1.23],[-1.551,1.186],[-1.424,1.104],[-1.302,.997],[-1.021,1.004],
      [-1.015,2.121],[-1.498,2.19],[-1.776,2.162],[-2.591,2.064],[-2.894,2.059]];
    sidePanel(paint,door);
    // Long knife line on the door leading into the lower edge of the
    // sleeper hatch. Negative reveals are much darker than the outer skin.
    seal(joint,[[-2.865,.946],[-2.422,.955],[-2.301,1.077],[-2.173,1.17],
      [-2.059,1.222],[-1.875,1.24],[-1.688,1.223],[-1.548,1.18]],.004,.004);
    seal(joint,[[-1.554,1.183],[-1.444,1.119],[-1.312,1.01],[-1.071,1.015]],.004,.0035);
    seal(shadowRed,[[-2.41,1.164],[-2.265,1.205],[-2.17,1.237]],.0045,.003);
    sidePanel(paint,[[-2.52,.805],[-2.516,.979],[-2.403,1.045],[-2.345,1.012]],-.014);
    sidePanel(paint,[[-1.34,1.038],[-1.223,.812],[-1.198,.619],[-1.138,.72],[-1.138,1.036]],-.021);
    // Door shoulder pressings and a continuous beltline flowing rearwards.
    loft(paint,[[1.156,0],[1.174,.006],[1.19,.011],[1.237,0]],6,
      (u,y,d)=>wall(s,lerp(-2.88,-1.527,u),y+.19*u,d));
    loft(paint,[[1.822,.001],[1.862,.008],[1.874,.01],[1.887,.001]],15,
      (u,y,d)=>wall(s,lerp(-2.896,-1.051,u),y+.172*u,d));
    seal(joint,[[-2.94,.946],[-2.93,1.842],[-2.906,2.063]],.007,.005);
    // B-post, upper frame, door trailing edge and sleeper access hatch.
    const bpost=[[-1.577,1.168],[-1.552,2.207],[-1.39,2.644],[-1.413,2.896],[-1.51,3.182],
      [-1.333,3.56],[-1.215,3.751]];
    const quarter=[[-1.963,2.146],[-1.776,2.204],[-1.67,2.278],[-1.515,2.621],
      [-1.494,2.712],[-1.515,2.86],[-1.609,3.204],[-.966,3.204],[-.966,2.07],[-1.78,2.05]];
    sidePanel(paint,quarter);
    seal(joint,bpost,.006,.009);
    seal(shadowRed,[[-1.459,2.574],[-1.292,2.785],[-1.247,2.882],[-1.218,3.092]],.012,.003);
    const hatch=[[-1.485,1.347],[-1.457,1.317],[-1.076,1.30],[-1.031,1.346],
      [-1.032,1.845],[-1.067,1.877],[-1.456,1.848],[-1.49,1.817],[-1.485,1.347]];
    seal(shadowRed,hatch,.009);
    seal(joint,hatch,.004,.012);
    seal(paint,[[-1.425,1.337],[-1.083,1.322],[-1.061,1.35]],.004,.013);
    seal(graphite,[[-1.199,1.373],[-1.089,1.372]],.012,.011);
    sidePanel(shadowRed,[[-1.824,1.348],[-1.627,1.356],[-1.638,1.574],[-1.773,1.568]],.012);
    sidePanel(joint,[[-1.798,1.366],[-1.651,1.371],[-1.658,1.56],[-1.756,1.552]],.015);
    // Inset pull with cap and lock barrel; keep the folded door within 2.55 m.
    sidePanel(graphite,[[-1.762,1.382],[-1.666,1.389],[-1.671,1.532],[-1.728,1.537]],.017);
    seal(trim,[[-1.707,1.377],[-1.706,1.401],[-1.708,1.52],[-1.712,1.549]],.018,.012);
    seal(gunmetal,[[-1.711,1.411],[-1.711,1.506]],.0045,.026);
    line(fixed,alloy,.012,[s*1.261,1.41,-1.662],[s*1.269,1.41,-1.662]);
    line(fixed,joint,.002,[s*1.27,1.404,-1.662],[s*1.27,1.416,-1.662]);
    // Side window and rubber perimeter with the distinct swept rear corner.
    const windowEdge=[[-2.921,2.047],[-2.683,2.054],[-1.956,2.137],[-1.777,2.198],
      [-1.664,2.272],[-1.505,2.615],[-1.486,2.711],[-1.506,2.865],[-1.598,3.224],
      [-2.764,3.224],[-2.921,2.047]];
    patch(clear,windowEdge.slice(0,-1),(z,y)=>wall(s,z,y,-.017),glass);
    seal(joint,windowEdge,.034,-.011);
    seal(graphite,windowEdge,.014,.015);
    seal(joint,[[-1.851,2.194],[-1.851,3.22]],.023,-.011);
    seal(smoked,[[-1.843,2.193],[-1.843,3.22]],.014,.009);
    // Exact sill taper from side glass to the base of the windscreen.
    sidePanel(paint,[[-2.911,2.009],[-2.684,2.013],[-1.759,2.105],[-1.676,2.267],
      [-1.782,2.198],[-1.964,2.145],[-2.685,2.061],[-2.923,2.049]],-.009);
    const pillar=(u,y,off)=>{
      const [x,,z]=windshield(s*1.043,y);
      const k=(y-2.05)/1.176,tail=lerp(-2.907,-2.757,k);
      return [lerp(x,s*(1.241-.028*k),sin(u*PI*.5))+off*s,y,lerp(z,tail,1-cos(u*PI*.5))-off];
    };
    loft(black,[[2.047,0],[2.191,0],[3.222,0],[3.26,0]],12,pillar);
    loft(paint,[[2.051,.006],[2.142,.005],[2.164,.001]],12,pillar);
    loft(paint,[[2.05,.005],[2.179,.006],[3.212,.004]],5,(u,y,d)=>pillar(.77+.23*u,y,d));
    const sealPts=[windshield(s*1.037,2.161),windshield(s*1.037,3.231)];
    line(fixed,joint,.025,...sealPts);
  }
  loft(clear,[[2.156,1.049],[3.239,1.049]],38,(u,y,w)=>windshield((u*2-1)*w,y),glass);
  loft(frit,[[3.019,1.042],[3.24,1.042]],32,(u,y,w)=>windshield((u*2-1)*w,y,-.004),glass);
  loft(joint,[[2.152,1.043],[2.195,1.044]],32,(u,y,w)=>windshield((u*2-1)*w,y,-.012));
  // A pair of spindle caps and two curved blades. A rigid planar blade
  // would clip through the windshield at half sweep. Bake blade coordinates
  // once and bend the rubber to the glass radius only while moving.
  loft(graphite,[[2.167,.976,-.022],[2.176,1.014,-.028],[2.193,1.015,-.022],
    [2.201,1.003,-.012]],42,(u,y,w,d)=>windshield((u*2-1)*w,y,d));
  for(const x of [-.11,.884]){
    const pivot=windshield(x,2.193,-.021);
    H.ell(fixed,black,.05,.03,.045,...pivot);
    const blade=group(body);
    // Unrolled section, x from the pivot. Each blade has an expanding
    // triangular knuckle and a thin aerofoil stiffener on its upper edge.
    rib(black,[[0,0,-.064],[-.085,.018,-.054],[-.216,.015,-.05],[-.364,.018,-.043],[-.495,.023,-.036]],.009,blade);
    rib(trim,[[-.158,.017,-.048],[-.329,.025,-.047],[-.498,.028,-.037]],.0045,blade);
    for(const [y,z,w] of [[.025,-.007,.005],[.029,-.014,.007],[.034,-.021,.004]]){
      const p=Array.from({length:18},(_,i)=>[-.077-i*.048,y,z]);
      rib(z===-.007?black:trim,p,w,blade);
    }
    for(const d of [-1,1]){
      rib(black,[[-.484,.027,-.032],[-.484+d*.133,.029,-.028],[-.484+d*.257,.03,-.022]],.005,blade);
    }
    box(blade,black,.071,.029,.031,0,.004,-.05);
    box(blade,trim,.056,.024,.029,-.489,.023,-.03);
    H.ell(blade,graphite,.013,.013,.007,0,.003,-.068);
    pack(blade);
    const raw=blade.children.map(o=>{
      const geo=o.geometry,p=geo.attributes.position;
      p.setUsage(T.DynamicDrawUsage);
      return {geo,p,source:p.array.slice()};
    });
    let last=-1;
    const apply=arc=>{
      if(arc===last)return;
      last=arc;
      const t=-arc*1.485,c=cos(t),s=sin(t);
      for(const {geo,p,source} of raw){
        for(let i=0;i<source.length;i+=3){
          const a=x+c*source[i]-s*source[i+1],b=2.193+s*source[i]+c*source[i+1];
          p.array[i]=a;p.array[i+1]=b;
          p.array[i+2]=-3.222+(b-2.165)*.202+.068*a*a+.022*a**8+source[i+2];
        }
        p.needsUpdate=true;
        geo.computeVertexNormals();
        if(!geo.boundingSphere)geo.boundingSphere=new T.Sphere(new T.Vector3(x-.44,2.61,-3.135),.864);
      }
    };
    apply(0);wipers.push(apply);
  }
  // Highline roof. The perimeter sweeps around the leading corner, then
  // flattens on the side and returns into the rear wall in a single section.
  const profile=[
    [3.186,1.218,-3.021,-.974],[3.235,1.219,-3.014,-.974],
    [3.287,1.21,-3.01,-.976],[3.495,1.191,-2.985,-.978],
    [3.676,1.166,-2.938,-.984],[3.803,1.142,-2.882,-.994],
    [3.843,1.11,-2.832,-1.016],[3.872,1.062,-2.781,-1.07],
    [3.892,.982,-2.68,-1.16],[3.903,.871,-2.564,-1.301]];
  const end=(u,w,z,k)=>{
    const x=2*u-1;
    return [w*x,z+k*(.08*x*x+.05*x**6+.092*x**16)];
  };
  function bonnet(rows,m){
    for(const [k,side] of [[1,2],[-1,3]])loft(m,rows,42,(u,y,w,f,b)=>{
      const [x,z]=end(u,w,k===1?f:b,k);
      return [x,y,z];
    });
    for(const s of sides)loft(m,rows,10,(u,y,w,f,b)=>[s*w,y,lerp(f+.222,b-.222,u)]);
  }
  bonnet(profile,paint);
  // Highline upper pressing on the V8. The central shelf kicks upward at
  // both lamps; the shallow roof crease is a returned section, not a decal.
  const high=(x,y,d)=>{
    let i=1;
    while(i<profile.length-1&&profile[i][0]<y)i++;
    const [h0,w0,f0]=profile[i-1],[h1,w1,f1]=profile[i];
    const t=sat((y-h0)/(h1-h0)),u=x/lerp(w0,w1,t);
    return [x,y,lerp(f0,f1,t)+.08*u*u+.05*u**6+.092*u**16+d];
  };
  function highline(m,rows){
    loft(m,rows,60,(u,y,w,d,rise)=>{
      const a=2*u-1,k=smooth((abs(a)-.805)/.195);
      return high(a*w,y+rise*k,d+.02*k);
    });
  }
  highline(shadowRed,[[3.369,.623,-.008,.034],[3.398,.678,-.023,.028],
    [3.46,.701,-.025,.055],[3.513,.742,-.016,.044]]);
  highline(paint,[[3.428,.685,-.028,.056],[3.45,.708,-.044,.057],
    [3.477,.737,-.046,.071],[3.493,.763,-.042,.074],[3.707,.796,-.025,.053],
    [3.788,.81,-.011,.046],[3.83,.845,.001,.024]]);
  highline(gunmetal,[[3.363,.518,-.019,.011],[3.374,.591,-.03,.013],
    [3.397,.626,-.032,.014],[3.405,.654,-.018,.014]]);
  highline(silver,[[3.374,.567,-.033,.012],[3.389,.593,-.037,.013],[3.396,.622,-.032,.014]]);
  highline(paint,[[3.311,1.161,-.014,.025],[3.332,1.16,-.031,.026],
    [3.346,1.121,-.028,.035],[3.367,.711,-.023,.016]]);
  // Recessed hatch on the flat centre of the high roof.
  box(fixed,trim,.924,.028,.411,0,3.913,-2.432);
  box(fixed,smoked,.873,.025,.374,0,3.933,-2.438);
  for(const x of [-.56,.56]){
    box(fixed,graphite,.047,.022,.121,x,3.908,-2.491);
    box(fixed,rubber,.067,.014,.163,x,3.902,-2.493);
  }
  // Black header trim on the reverse of the roof skin, just over the screen.
  box(fixed,black,2.14,.108,.096,0,3.233,-2.889);
  loft(rubber,[[3.171,1.047],[3.25,1.047]],28,(u,y,w)=>windshield((u*2-1)*w,y,.03));
  for(const s of sides){
    loft(paint,profile,6,(u,y,w,f,b)=>[s*(w-.045*u*u),y,lerp(b-.222,b+.012,u)]);
    loft(paint,profile,6,(u,y,w,f,b)=>[s*(w-.045),y,lerp(b+.012,b-.176,u)]);
  }
  box(fixed,paint,1.744,.019,1.273,0,3.892,-1.932);
  for(const s of sides)for(const [k,z] of [[1,-2.564],[-1,-1.301]]){
    surface(fixed,paint,18,1,(u,v)=>{
      const [x,edge]=end(.5+.5*u,.871,z,k);
      return [s*x,3.902,lerp(edge,z+k*.222,v)];
    });
  }
  // Roof-mounted fairing, aerodynamic outer blades and backstay structure.
  loft(paint,[[3.878,.856,-2.211],[3.903,.884,-2.133],[3.929,.91,-1.941],
    [3.964,1.012,-1.337],[3.986,1.105,-.615],[3.988,1.107,-.512],
    [3.971,1.106,-.489],[3.92,1.104,-.505],[3.908,1.102,-.532]],32,
    (u,y,w,z)=>[w*(2*u-1),y-.018*(2*u-1)**6,z]);
  box(fixed,graphite,2.188,.019,.527,0,3.895,-.792);
  box(fixed,trim,1.991,.07,.044,0,3.842,-.556);
  for(const s of sides){
    const roofLine=[[3.853,.863,-2.245],[3.885,.884,-2.201],[3.927,.907,-1.915],
      [3.963,1.012,-1.334],[3.971,1.105,-.518]];
    loft(paint,roofLine,2,(u,y,x,z)=>[s*(x-.004*u),lerp(y-.014,3.834,u),z]);
    loft(paint,[[.971,1.055,-1.088,-.61],[1.026,1.149,-1.076,-.572],
      [1.122,1.225,-1.065,-.482],[1.232,1.241,-1.068,-.451],
      [1.789,1.241,-1.066,-.443],[2.784,1.222,-1.065,-.449],
      [3.314,1.203,-1.075,-.477],[3.758,1.143,-1.092,-.512],
      [3.878,1.109,-1.118,-.543],[3.941,1.101,-1.144,-.572]],8,
      (u,y,x,z0,z1)=>[s*(x+.013*sin(PI*u)-.021*u**5),y,lerp(z0,z1,u)]);
    const tailSeal=[[1.049,.976,-.61],[1.142,1.022,-.573],[1.209,1.122,-.48],
      [1.225,1.232,-.451],[1.225,1.789,-.443],[1.207,2.784,-.449],
      [1.188,3.314,-.477],[1.129,3.758,-.512],[1.093,3.878,-.543],[1.084,3.941,-.572]];
    rib(rubber,tailSeal.map(([x,y,z])=>[x*s,y,z]),.012);
    rib(joint,[[1.127,1.02,-1.067],[1.239,1.2,-1.065],[1.241,2.1,-1.065],
      [1.218,3.183,-1.065],[1.145,3.765,-1.092]].map(([x,y,z])=>[x*s,y,z]),.008);
    for(const y of [1.34,2.07,2.865,3.568]){
      line(fixed,graphite,.021,[s*.93,y,-.96],[s*(y>3?1.145:1.19),y,-.56]);
      line(fixed,graphite,.015,[s*.97,y-.193,-.96],[s*(y>3?1.145:1.19),y,-.56]);
    }
    // Sculpted brow and roof main beam housings follow the raked panel.
    const roof=(x,y,d=0)=>high(s*x,y,d);
    const lens=(m,poly,d)=>patch(m,poly,(x,y)=>roof(x,y,d));
    const led=(m,pts,d,r)=>rib(m,pts.map(([x,y])=>roof(x,y,d)),r);
    const inset=[[.606,3.424],[.721,3.61],[.761,3.657],[.805,3.683],[1.028,3.703],[1.039,3.457],[.762,3.43]];
    lens(shadowRed,inset,-.038);
    lens(joint,[[.654,3.447],[.752,3.609],[.793,3.647],[.819,3.656],[1.014,3.678],[1.024,3.47]],-.047);
    lens(silver,[[.697,3.469],[.789,3.609],[.82,3.625],[.998,3.649],[1.005,3.486]],-.054);
    lens(smoked,[[.72,3.488],[.799,3.594],[.841,3.614],[.983,3.627],[.988,3.505]],-.059);
    const brow=[[.723,3.494],[.787,3.589],[.824,3.61],[.98,3.632]];
    led(chrome,brow,-.066,.009);
    led(running,brow,-.073,.005);
    led(silver,[[.748,3.502],[.978,3.523]],-.07,.005);
    for(const x of [.827,.922]){
      const y=3.547+(x-.84)*.106;
      const opticRows=[[1,-.064],[.943,-.073],[.837,-.08],[.73,-.075],[.541,-.067]];
      loft(chrome,opticRows,12,(u,r,d)=>roof(x+.041*r*cos(PI*2*u),y+.035*r*sin(PI*2*u),d));
      H.ell(fixed,optic,.029,.024,.011,...roof(x,y,-.077));
      H.ell(fixed,head,.022,.017,.011,...roof(x,y,-.082));
    }
    led(shadowRed,[[.545,3.381],[.593,3.389],[.654,3.4],[.776,3.412],[1.012,3.445]],-.028,.006);
    led(paint,[[.608,3.438],[.72,3.634],[.787,3.697],[.878,3.752],[.918,3.806]],-.026,.014);
    const taper=(y,z,d=0)=>[s*(lerp(1.207,1.15,sat((y-3.309)/.47))+d),y,z];
    loft(paint,[[3.405,0],[3.434,.017],[3.466,.018],[3.493,.003]],9,
      (u,y,d)=>taper(y+.127*u,-2.71+1.327*u,d));
    loft(shadowRed,[[3.405,.004],[3.421,.014]],9,
      (u,y,d)=>taper(y+.127*u,-2.71+1.327*u,d));
    line(fixed,graphite,.008,[1.189*s,3.289,-2.676],[1.182*s,3.367,-1.283]);
    // Compact antenna on the cab side, clear of the roof-height envelope.
    H.ell(fixed,graphite,.026,.045,.043,1.193*s,3.588,-2.532);
    line(fixed,trim,.0034,[1.212*s,3.609,-2.539],[1.213*s,3.97,-2.408]);
  }
  // Back panel with deep-drawn vertical flutes and air supply riser.
  box(fixed,paint,2.396,2.143,.084,0,2.135,-1.007);
  box(fixed,paint,2.25,.626,.108,0,3.492,-1.043);
  box(fixed,black,2.083,.247,1.935,0,1.408,-2.071);
  box(fixed,black,1.422,.68,1.934,0,1.015,-2.071);
  box(fixed,black,1.798,1.227,.207,0,1.518,-3.037);
  box(fixed,black,1.798,.73,.318,0,.589,-3.036);
  for(const s of sides){
    for(let i=0;i<4;i++){
      const x=s*(.142+.21*i);
      const height=i===3?1.275:1.546;
      loft(paint,[[1.448,.027,.005],[1.47,.089,.021],[1.512,.092,.033],
       [1.408+height,.092,.033],[1.45+height,.088,.021],[1.462+height,.028,.016]],8,
       (u,y,w,z)=>[x+w*(2*u-1),y,-.965+z*(1-(2*u-1)**4)]);
    }
    box(fixed,shadowRed,.156,2.139,.105,s*1.11,2.171,-.979);
    box(fixed,graphite,.048,1.86,.083,s*1.084,2.368,-.911);
    line(fixed,graphite,.018,[s*.906,1.23,-.912],[s*.906,3.674,-.918]);
    for(const y of [1.44,2.288,2.927,3.482]){
      box(fixed,trim,.119,.061,.053,s*.91,y,-.926);
      H.ell(fixed,alloy,.014,.014,.008,s*.91,y,-.896);
    }
    box(fixed,trim,.743,.097,.083,s*.438,3.251,-.95);
    box(fixed,rubber,.623,.055,.043,s*.438,3.251,-.893);
    box(fixed,alloy,.133,.067,.044,s*.321,3.248,-.87);
    box(fixed,amber,.111,.048,.01,s*.321,3.248,-.844);
  }
  box(fixed,rubber,.223,2.321,.219,.846,2.294,-.805);
  box(fixed,trim,.293,.38,.288,.828,3.533,-.797);
  for(let i=0;i<9;i++)box(fixed,black,.263,.019,.028,.828,3.391+i*.035,-.643);
  for(let i=0;i<9;i++)box(fixed,graphite,.254,.023,.242,.846,1.256+.059*i,-.806);
  // Dark wraparound external sun visor and recessed marker lights.
  loft(smoked,[[3.131,1.103,-.13],[3.15,1.122,-.138],[3.282,1.169,-.106],
   [3.297,1.178,-.022]],40,(u,y,w,d)=>{
    const x=w*(2*u-1);
    return windshield(x,y+.026*(x/w)**8,d+.025*(x/w)**6);
  });
  loft(graphite,[[3.135,1.105,-.132],[3.145,1.118,-.143]],40,(u,y,w,d)=>{
    const x=w*(2*u-1);return windshield(x,y+.026*(x/w)**8,d+.025*(x/w)**6);
  });
  loft(paint,[[3.225,1.158,-.136],[3.235,1.16,-.134],[3.287,1.169,-.119],
    [3.303,1.178,-.055],[3.315,1.177,-.008]],44,(u,y,w,d)=>{
    const x=w*(2*u-1);
    return windshield(x,y+.023*(x/w)**8,d+.024*(x/w)**6);
  });
  for(const x of [-.895,-.308,0,.308,.895]){
    const p=windshield(x,3.241,-.128);
    const l=x===0?.081:abs(x)>.7?.176:.071;
    const a=Math.atan(-.166*x);
    box(fixed,joint,l+.033,.054,.031,...p).rotation.y=a;
    box(fixed,abs(x)>.7?running:amber,l,.025,.016,p[0],p[1],p[2]-.019).rotation.y=a;
    for(let k=-2;k<=2;k++){
      const f=k*l*.155;
      box(fixed,abs(x)>.7?head:amber,l*.094,.017,.006,p[0]+f,p[1],p[2]-.027-f*a).rotation.y=a;
    }
  }
  // Vehicle-mounted mirrors. Their independent lens meshes retain [0,1] UVs
  // for the game's rearward camera, even after fixed pieces are batched.
  for(const s of sides){
    const armTop=[[1.172,3.116,-2.791],[1.319,3.095,-2.824],[1.488,3.043,-2.85],[1.505,2.915,-2.875]];
    const armBottom=[[1.201,2.058,-2.744],[1.332,2.106,-2.784],[1.479,2.152,-2.85],[1.506,2.289,-2.882]];
    line(fixed,black,.034,[1.503*s,2.651,-2.876],[1.503*s,2.775,-2.876]);
    line(fixed,graphite,.038,[1.503*s,2.699,-2.876],[1.503*s,2.718,-2.876]);
    for(const path of [armTop,armBottom]){
      cable(fixed,black,.031,path.map(([x,y,z])=>[s*x,y,z]),true);
      const [x,y,z]=path[0];
      H.ell(fixed,trim,.091,.071,.125,s*x,y,z);
      H.ell(fixed,graphite,.087,.064,.084,s*(x+.027),y,z-.043);
      const a=path[1],b=path[2];
      line(fixed,trim,.034,[s*a[0],a[1],a[2]],[s*lerp(a[0],b[0],.33),lerp(a[1],b[1],.33),lerp(a[2],b[2],.33)]);
      H.ell(fixed,alloy,.009,.009,.008,s*(x+.099),y-.015,z+.016);
    }
    function optic(y,h,w){
      const x=1.473*s,z=-2.818;
      const angle=.5*Math.atan2(-.59-x,.958);
      const local=(u,v,d)=>[x+u*cos(angle)+d*sin(angle),y+v,z-u*sin(angle)+d*cos(angle)];
      function housing(m,rows){
        loft(m,rows,32,(u,d,a,b)=>{
          const f=t=>Math.sign(t)*abs(t)**.39;
          return local(a*f(cos(PI*2*u)),b*f(sin(PI*2*u)),d);
        });
      }
      const a=w/2,b=h/2;
      housing(black,[[.011,a-.012,b-.023],[.012,a+.003,b+.003],[.004,a+.014,b+.014],
        [-.026,a+.017,b+.018],[-.048,a+.017,b+.018],[-.049,.001,.001]]);
      housing(graphite,[[-.04,a+.017,b+.017],[-.053,a+.018,b+.017],[-.059,a+.015,b+.015]]);
      housing(paint,[[-.055,a+.016,b+.016],[-.066,a+.014,b+.014],
        [-.09,a+.012,b+.009],[-.107,a+.009,b+.003]]);
      housing(trim,[[-.106,a+.01,b+.004],[-.111,a+.009,b+.002],[-.114,a+.007,b]]);
      housing(ceramic,[[-.111,a+.008,b+.001],[-.124,a+.002,b-.004],
        [-.146,a-.009,b-.017],[-.164,a-.033,b-.041],[-.169,a*.39,b*.34],
        [-.171,a*.16,b*.14],[-.171,.0001,.0001]]);
      housing(black,[[.013,a-.008,b-.008],[.016,a-.005,b-.005],[.014,a,b]]);
      const pane=new T.PlaneGeometry(w,h,1,36);
      const {position,uv}=pane.attributes;
      for(let i=0;i<position.count;i++){
        const r=.038,dy=max(0,abs(position.getY(i))-b+r);
        const u=Math.sign(position.getX(i))*(a-r+sqrt(max(0,r*r-dy*dy))-.006);
        position.setX(i,u);
        uv.setX(i,.5+u/w);
      }
      const lens=mesh(body,M.mirror,pane,...local(0,0,.014));
      lens.rotation.y=angle;lens.castShadow=false;lens.receiveShadow=false;
      return lens;
    }
    mirrors.push({side:s,mesh:optic(2.454,.431,.215),wide:optic(2.83,.204,.213)});
  }
  pack(fixed);pack(glass);
  // Both sides of the cab share panel definitions. Winding is therefore
  // reversed on some lofts. DoubleSide fixes lighting in the fragment shader,
  // but Three first projects the vertex *normal* into its shadow map. An
  // inward facing panel otherwise develops moving bands across the hood.
  // Orthographic shadow texels cover several cm here. Scale depth tolerance
  // by the projected slope of each cab panel to avoid striping at grazing sun.
  const caster=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  caster.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace(
      'packDepthToRGBA( fragCoordZ )',
      'packDepthToRGBA(min(1.,fragCoordZ+min(.00017,1.12*fwidth(fragCoordZ))))'
    );
  };
  paint.addEventListener('dispose',()=>caster.dispose());
  for(const part of fixed.children){
    part.customDepthMaterial=caster;
    if(![paint,graphite,smoked,shadowRed,grille,gunmetal,ceramic,silver].includes(part.material))continue;
    const a=part.geometry,{position:p,normal:n}=a.attributes;
    const index=[];
    for(let i=0;i<p.count;i+=3){
      let dot=0;
      for(let k=i;k<i+3;k++)
        dot+=p.getX(k)*n.getX(k)+(p.getY(k)-1.935)*n.getY(k)+(p.getZ(k)+2.045)*n.getZ(k);
      if(dot<0){
        for(let k=i;k<i+3;k++)n.setXYZ(k,-n.getX(k),-n.getY(k),-n.getZ(k));
        index.push(i,i+2,i+1);
      }else index.push(i,i+1,i+2);
    }
    a.setIndex(index);
  }
  glass.children.forEach(o=>o.castShadow=false);
  let sweep=0;
  function update({view,dt,env}){
    glass.visible=view!==1;
    running.emissiveIntensity=env.lights?2.65:.48;
    amber.emissiveIntensity=env.lights?2.24:.18;
    if(env.rain>.065||sweep>0){
      sweep+=dt*(.53+env.rain*.61);
      if(sweep>=1)sweep=env.rain>.065?sweep%1:0;
    }
    body.userData.s20Sweep=sweep;
    const arc=.5-.5*cos(2*PI*sweep);
    for(const apply of wipers)apply(arc);
  }
  return {mirrors,update};
}
