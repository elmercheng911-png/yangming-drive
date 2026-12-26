// S20 Highline 770 S A4x2NB. Metric stations, X right, -Z forward.
// Scania Italia, Transpotec 2026, S770-A4x2.pdf: 3750 wheelbase,
// 385/65R22.5 steer, 315/80R22.5 drive, F800, JSK37C-W 185+40.
// Tyre radii are rolling approximations under load. Attachment points,
// minor pressings, hardware and the arrangement of hoses are visual estimates.
import * as T from '../vendor/three.module.min.js';
const {cos,sin,PI}=Math, tau=2*PI, sides=[-1,1];
const steer=-1.875,drive=1.875,rideRadius=.520, pin=drive-.660;
const templates=new WeakMap();

// Build each rolling assembly only once. Left/right and trailer copies
// share vertex buffers but keep independent steering and spin pivots.
function wheelGeometry(M,H,dual){
  const g=new T.Group();
  const {rubber,black,chrome,trim}=M;
  const {surface,mesh,pack}=H;
  const half=dual?.1575:.1925;
  const outside=dual?.169:0;
  function turn(m,rows,n=48){
    surface(g,m,n,rows.length-1,(u,v,i,j)=>{
      const [x,r]=rows[j];return [x,r*cos(tau*u),r*sin(tau*u)];
    });
  }
  function disc(m,x,r,d,n=36,y=0,z=0){
    mesh(g,m,new T.CylinderGeometry(r,r,d,n),x,y,z).rotation.z=-PI/2;
  }
  // Crown with four circumferential channels and staggered shoulder cuts.
  for(const x of (dual?[-outside,outside]:[0])){
    const bead=[[.73,.282],[.85,.305],[.96,.35],[1,.408],[.986,.452],
      [.934,.483],[.857,.503],[.74,.516]];
    const rows=bead.map(([u,r])=>[x-u*half,r]);
    for(const t of [-.46,-.15,.15,.46]){
      const k=x+t*half;
      rows.push([k-.006,.52],[k-.003,.506],[k+.003,.506],[k+.006,.52]);
    }
    rows.push(...bead.slice().reverse().map(([u,r])=>[x+u*half,r]));
    turn(rubber,rows);
    if(x===outside){
      for(const [r,w] of [[.34,.941],[.43,.997],[.459,.979]]){
        const k=x+w*half;
        turn(rubber,[[k-.003,r-.004],[k+.002,r],[k-.003,r+.004]]);
      }
      for(let i=0;i<58;i++){
        const a=i*tau/58;
        for(const s of sides){
          surface(g,black,1,2,(u,v,k,j)=>{
            const angle=a+.006*u+.023*v+s*.014+(i%2)*.002;
            const r=[.5187,.5168,.501][j];
            return [x+s*half*[.52,.74,.88][j],r*cos(angle),r*sin(angle)];
          });
        }
      }
    }
  }
  const lip=outside+half*.82;
  const face=dual?.024:.136;
  // Polished forged rim. Drive wheels present the concave side out.
  turn(chrome,[[face,.245],[face-.005,.251],[face-.014,.257],[face-.016,.264],
    [lip-.017,.275],[lip,.278],[lip+.006,.287],[lip+.005,.299],
    [lip-.003,.301],[lip-.013,.288],[lip-.029,.284]]);
  turn(trim,[[-lip,.289],[lip-.022,.289],[lip-.022,.276],[-lip,.276],[-lip,.289]],32);
  disc(black,face-.053,.274,.036);
  // Ten real openings through the wheel centre, leaving a shadowed brake cavity.
  const dish=new T.Shape();
  dish.absarc(0,0,.246,0,tau,false);
  for(let i=0;i<10;i++){
    const a=tau*i/10,c=cos(a),s=sin(a);
    const hole=new T.Path();
    hole.absarc(-.216*s,.216*c,.024,0,tau,true);
    dish.holes.push(hole);
    const y=.1675*cos(a+PI/10),z=.1675*sin(a+PI/10);
    disc(trim,face+.003,.024,.008,10,y,z);
    disc(chrome,face+.022,.019,.039,6,y,z);
    disc(chrome,face+.042,.013,.006,8,y,z);
  }
  mesh(g,chrome,new T.ExtrudeGeometry(dish,{depth:.011,steps:1,
    bevelEnabled:false,curveSegments:14}),face-.011,0,0).rotation.y=PI/2;
  turn(chrome,[[face-.003,.147],[face+.019,.137],[face+.02,.127],[face+.027,.125],
    [face+.027,.112],[face+(dual?.121:.033),.101],[face+(dual?.128:.04),.094]]);
  const cap=face+(dual?.127:.041);
  disc(trim,cap,.096,.008);
  disc(chrome,cap+.006,.081,.012);
  if(dual)for(let i=0;i<8;i++){
    const a=i*tau/8;
    disc(chrome,cap+.017,.010,.012,6,.065*cos(a),.065*sin(a));
  }
  pack(g);
  return g;
}
function rolling(parent,M,H,side,z,dual){
  let list=templates.get(M);
  if(!list){list=[];templates.set(M,list)}
  const master=list[+dual]??=wheelGeometry(M,H,dual);
  const hub=H.group(parent,side*(dual?.91:1.025),rideRadius,z);
  const rim=master.clone();
  hub.name=dual?'drive • twin 315/80R22.5':'single 385/65R22.5';
  rim.scale.x=side;
  hub.add(rim);
  return {hub,rim,z,side,radius:rideRadius};
}
export function semiWheel(parent,M,H,side,z){
  return rolling(parent,M,H,side,z,false);
}

// Rolled rail, air suspension, R780 housing, drive shaft and brake chambers.
function underframe(g,M,H,tandem=false){
  const {black,trim,rubber,rotor}=M,{box,ell,line,mesh}=H;
  for(const side of sides){
    const x=side*.407;
    box(g,trim,.034,.274,5.43,x,.797,-.139);
    for(const y of [.665,.931])box(g,black,.096,.018,5.43,side*.375,y,-.139);
    for(const z of tandem?[]:[drive-.358,drive+.358]){
      const bx=side*.469;
      box(g,trim,.183,.083,.285,bx,.405,z);
      for(const y of [.466,.543])mesh(g,rubber,new T.CylinderGeometry(.111,.124,.089,14),bx,y,z);
      mesh(g,trim,new T.CylinderGeometry(.126,.126,.046,14),bx,.61,z);
      line(g,black,.033,[side*.48,.452,z],[side*.374,.843,z+.164]);
    }
    for(const z of tandem?[steer]:[steer,drive]){
      line(g,trim,.121,[side*.287,.513,z],[side*.926,.513,z]);
      line(g,black,.136,[side*.532,.491,z+.134],[side*.541,.54,z+.373]);
    }
    line(g,black,.049,[side*.46,.404,drive-.44],[side*.46,.404,drive+.44]);
  }
  for(const z of [-2.479,-.808,.531,1.18,2.457])box(g,trim,.788,.144,.099,0,.78,z);
  if(!tandem)ell(g,trim,.326,.234,.283,0,.513,drive);
  if(!tandem)line(g,black,.194,[0,.513,drive],[0,.513,drive+.279]);
  if(!tandem)line(g,trim,.075,[0,.576,-1.08],[0,.513,drive]);
  for(const z of [-.596,.837,1.513])line(g,black,.114,[0,.536,z],[0,.535,z+.09]);
  box(g,black,1.22,.61,1.853,0,.72,-1.797);
  box(g,black,.745,.262,.43,0,.736,2.329);
}

// A bent pressed panel in the vehicle side plane, with a small rolled edge.
function sidePanel(g,H,m,side,x,depth,p,r=.01,cut){
  const outline=new T.Shape(p.map(pt=>new T.Vector2(...pt)));
  if(cut)outline.holes.push(new T.Path(cut.map(pt=>new T.Vector2(...pt))));
  const geo=new T.ExtrudeGeometry(outline,{depth,bevelThickness:r,bevelSize:r,
    bevelSegments:2,steps:1});
  H.mesh(g,m,geo,side*x+depth*.5,0,0).rotation.y=-PI/2;
}
function skirts(g,M,H,amber){
  const {box,mesh,surface,line}=H,{rubber,black,trim,chrome,paint}=M;
  for(const s of sides){
    // Rounded aluminium fuel tank on the left, SCR module on the right.
    const fuel=s<0;
    const rounds=[[.61,.25],[.97,.25],[1.078,.285],[1.111,.376],[1.111,.83],
      [1.086,.905],[.995,.942],[.594,.942],[.51,.91],[.487,.829],[.487,.338],[.518,.267],[.61,.25]];
    const shell=fuel?chrome:trim;
    const section=(m,cz,d,r)=>{
      surface(g,m,rounds.length-1,1,(u,v,i)=>{
        const [x,y]=rounds[i];
        return [s*(.8+(x-.8)*r),.6+(y-.6)*r,cz+d*(v-.5)];
      });
    };
    section(shell,.033,2.04,1);
    for(const z of [-.945,1.009])box(g,trim,.586,.625,.089,.797*s,.597,z);
    for(const z of [-.641,.447,.914]){
      section(black,z,.064,1.026);
      section(trim,z,.048,1.041);
    }
    if(fuel){
      mesh(g,trim,new T.CylinderGeometry(.091,.1,.072,20),-.912,.97,.698);
      mesh(g,black,new T.CylinderGeometry(.091,.091,.038,24),-.912,1.012,.698);
      box(g,chrome,.139,.013,.033,-.912,1.036,.698);
    }else{
      for(const y of [.444,.529,.614,.699,.784])
        line(g,trim,.034,[.82,y,-1.182],[.82,y,-.604]);
      for(const z of [.468,.78])line(g,trim,.139,[.618,.443,z],[1.107,.443,z]);
      line(g,trim,.081,[1.043,.352,-.639],[1.046,.213,-.881]);
      line(g,black,.067,[1.043,.338,-.66],[1.046,.211,-.886]);
    }
    // Layered bodywork. A dark reveal separates the upper fairing and lower sill.
    const slab=(m,x,d,p,r,cut)=>sidePanel(g,H,m,s,x,d,p,r,cut);
    slab(rubber,1.145,.056,[[-1.15,.207],[1.144,.207],[1.144,.725],
      [1.083,.983],[-1.146,.983]],.011);
    const step=fuel?[[-.317,.486],[.124,.486],[.148,.52],[.148,.697],
      [.121,.719],[-.308,.719],[-.343,.693],[-.343,.521]]:null;
    slab(paint,1.209,.054,[[-1.146,.384],[-1.146,.99],[1.097,.99],
      [1.14,.792],[1.14,.514],[.853,.427],[-.682,.389]],.014,step);
    if(step){
      box(g,black,.012,.211,.452,-1.183,.602,-.097);
      for(const y of [.504,1.003]){
        box(g,trim,.134,.031,.437,-1.192,y,-.097);
        box(g,chrome,.132,.023,.425,-1.198,y+.021,-.097);
        for(let i=0;i<11;i++)box(g,black,.008,.012,.018,-1.266,y+.022,-.287+.038*i);
      }
      H.cable(g,chrome,.018,[[-.721,1.198,-.965],[-.721,1.242,-.758],
        [-.721,1.467,-.741],[-.721,1.834,-.741],[-.721,1.888,-.962]],true);
    }
    slab(paint,1.207,.061,[[-1.145,.218],[-1.145,.344],[-.699,.35],
      [.851,.39],[1.144,.472],[1.144,.24],[1.053,.202],[-1.026,.202]],.014);
    slab(paint,1.247,.006,[[-1.12,.856],[-1.12,.899],[1.057,.899],
      [1.042,.864],[.447,.847],[-.79,.848]],.004);
    line(g,trim,.008,[s*1.237,.344,-1.085],[s*1.237,.396,.867]);
    line(g,chrome,.011,[s*1.229,.208,-1.069],[s*1.229,.208,1.039]);
    for(const z of [-.89,.921]){
      box(g,black,.02,.058,.137,s*1.252,.295,z);
      box(g,amber,.016,.034,.112,s*1.265,.296,z);
    }
  }
}

function rearGuards(g,M,H,amber){
  const {black,trim,chrome,brake,reverse,ruby,led,rubber,plate}=M;
  const {surface,line,mesh,box}=H;
  // Rear wings are close-fitting polymer shells with clipped shoulders.
  const arch=[[-.625,.263],[-.625,.657],[-.58,.844],[-.485,.977],[-.358,1.078],
    [-.262,1.121],[-.189,1.128],[.205,1.128],[.296,1.117],[.401,1.055],
    [.503,.953],[.582,.811],[.614,.645],[.614,.351]];
  for(const s of sides){
    const X=x=>s*x;
    function shell(rows,m,x,r=0){
      surface(g,m,x.length-1,rows.length-1,(u,v,i,j)=>{
        const [z,y]=rows[j],[dx,dr]=x[i],dy=y-.521;
        return [X(dx),.521+dy*(1+dr+r),drive+z*(1+dr+r)];
      });
    }
    const edge=[[.55,-.053],[.55,-.005],[.575,.009],[1.199,.009],[1.242,.007],
      [1.269,-.026],[1.269,-.088],[1.247,-.094],[1.233,-.038],[.58,-.038],[.55,-.053]];
    shell(arch,trim,edge);
    shell(arch,black,[[1.259,-.059],[1.273,-.071],[1.273,-.086],[1.255,-.093]]);
    for(const x of [.609,.719,.841,.969,1.091,1.197]){
      shell(arch.slice(2,12),trim,[[x-.014,.009],[x-.009,.022],[x+.009,.022],[x+.014,.009]]);
    }
    for(const j of [3,9]){
      const [z,y]=arch[j];
      line(g,rubber,.011,[X(.562),y+.008,z+drive],[X(1.24),y+.008,z+drive]);
      for(const x of [.642,1.171])box(g,black,.069,.037,.07,X(x),y+.008,z+drive);
    }
    for(const z of [1.268,2.466])line(g,black,.034,[X(.366),.783,z],[X(1.169),.783,z]);
    // Flexible mud flap clamped to the rear section.
    box(g,rubber,.702,.346,.036,X(.906),.275,2.52);
    box(g,trim,.683,.041,.052,X(.906),.395,2.539);
    for(const x of [.612,.773,.934,1.095,1.214])
      box(g,chrome,.019,.019,.008,X(x),.395,2.569);
    for(let i=0;i<15;i++)box(g,rubber,.012,.162,.012,X(.604+i*.043),.225,2.542);
    // Separate LED paths, service brake, reverse lens and side reflector.
    const lens=(m,x,y,z,w,h,d)=>box(g,m,w,h,d,X(x),y,z);
    lens(black,.905,.568,2.55,.703,.289,.152);
    lens(trim,.908,.571,2.632,.677,.25,.029);
    lens(black,.915,.575,2.646,.642,.209,.031);
    lens(ruby,.915,.575,2.659,.625,.186,.018);
    lens(brake,1.069,.576,2.669,.268,.095,.016);
    lens(ruby,.755,.576,2.67,.298,.113,.014);
    lens(reverse,.758,.596,2.68,.229,.044,.011);
    lens(amber,.758,.546,2.68,.229,.029,.011);
    for(const y of [.505,.645]){
      lens(led,.915,y,2.677,.589,.017,.016);
      for(const x of [.624,1.206])lens(led,x,.576,2.677,.017,.142,.016);
    }
    for(let i=0;i<9;i++)lens(ruby,.949+i*.029,.576,2.679,.007,.095,.011);
    lens(amber,1.259,.586,2.546,.016,.051,.091);
  }
  // Last cross-member, central licence recess and tow coupling.
  box(g,trim,1.131,.32,.157,0,.648,2.548);
  box(g,black,.999,.199,.036,0,.571,2.634);
  box(g,black,.476,.183,.024,-.182,.578,2.661);
  mesh(g,plate,new T.PlaneGeometry(.436,.161),-.182,.578,2.677);
  box(g,trim,.185,.145,.082,.263,.582,2.646);
  line(g,black,.038,[.263,.54,2.648],[.263,.657,2.648]);
  for(const s of sides){
    box(g,black,.067,.039,.039,s*.19-.182,.682,2.641);
    for(const y of [.52,.626,.759])box(g,chrome,.022,.023,.013,s*.467,y,2.66);
  }
}

function fifthWheel(g,M,H,grease){
  const {black,trim,rotor,chrome}=M;
  const {mesh,line,box}=H;
  // JSK37C-W over a 40 mm plate. The actual throat opens toward the rear.
  box(g,trim,.963,.04,.935,0,.965,pin);
  for(const s of sides){
    box(g,black,.162,.104,.429,s*.29,1.035,pin);
    line(g,trim,.096,[s*.212,1.069,pin],[s*.388,1.069,pin]);
    line(g,rotor,.052,[s*.38,1.069,pin],[s*.409,1.069,pin]);
    for(let j=-3;j<=3;j++)
      mesh(g,rotor,new T.CylinderGeometry(.018,.019,.023,6),s*.437,.995,pin+j*.131);
  }
  function plate(p,y,d,mat){
    const shape=new T.Shape(p.map(pt=>new T.Vector2(...pt)));
    mesh(g,mat,new T.ExtrudeGeometry(shape,{steps:1,depth:d,bevelSize:.005,
      bevelThickness:.005,bevelSegments:1}),0,y,pin).rotation.x=PI/2;
  }
  const contour=[[-.063,.092],[-.13,.257],[-.278,.502],[-.352,.488],[-.43,.25],
    [-.452,.054],[-.438,-.137],[-.369,-.288],[-.228,-.389],[-.086,-.426],
    [.086,-.426],[.228,-.389],[.369,-.288],[.438,-.137],[.452,.054],[.43,.25],
    [.352,.488],[.278,.502],[.13,.257],[.063,.092],[.054,0],[.039,-.038],
    [0,-.054],[-.039,-.038],[-.054,0]];
  plate(contour,1.16,.073,black);
  // The split plate bears a pair of polished wear patches and grease channels.
  for(const s of sides){
    const patch=[[.042,-.402],[.203,-.369],[.352,-.272],[.409,-.135],[.427,.048],
      [.396,.247],[.335,.428],[.291,.423],[.152,.184],[.091,.026],[.089,-.112],[.042,-.152]];
    plate(patch.map(([x,z])=>[s*x,z]),1.165,.009,grease);
    for(const r of [.214,.32,.373]){
      const geo=new T.TorusGeometry(r,.003,4,22,2.03);
      const k=mesh(g,black,geo,0,1.167,pin);
      k.rotation.set(PI/2,0,s===1?-1.111:PI-.919);
    }
  }
  box(g,trim,.129,.026,.116,0,1.104,pin+.027);
  line(g,chrome,.013,[.311,1.088,pin-.211],[.533,1.088,pin-.21]);
  line(g,black,.021,[.535,1.088,pin-.24],[.535,1.088,pin-.125]);
}

function catwalk(g,M,H){
  const {black,trim,chrome,rotor}=M;
  const {mesh,box,line,mat,surface,cable}=H;
  // Anti-slip metal grating and narrow raised edge strips.
  box(g,trim,1.207,.052,1.257,0,.975,-.043);
  for(const x of [-.588,0,.588])box(g,chrome,.026,.026,1.248,x,1.007,-.043);
  for(let j=0;j<35;j++)box(g,rotor,1.155,.017,.017,0,1.009,-.638+j*.035);
  for(let j=-7;j<=7;j++)box(g,rotor,.014,.013,1.206,j*.077,1.016,-.043);
  // Back-of-cab hose rack. Lines stow in the rack when a trailer is absent.
  for(const s of sides){
    box(g,trim,.067,1.079,.083,s*.527,1.501,-.831);
    line(g,trim,.025,[s*.527,1.036,-.422],[s*.527,1.405,-.825]);
    line(g,trim,.02,[s*.527,1.149,-.808],[s*.367,1.944,-.831]);
    for(const y of [1.09,1.974])box(g,chrome,.026,.027,.012,s*.525,y,-.783);
  }
  box(g,black,1.076,.18,.093,0,1.921,-.817);
  box(g,trim,1.062,.029,.137,0,2.009,-.816);
  const red=mat(0xb32217,.06,.435),yellow=mat(0xe9a719,.09,.442);
  const wires=[red,black,black,yellow];
  const stow=H.group(g);
  for(let k=0;k<4;k++){
    const m=wires[k],x=(k-1.5)*.246;
    const start=1.773,drop=[.402,.466,.42,.34][k],n=12;
    for(const u of [-.081,.081]){
      line(g,trim,.04,[x+u,1.914,-.8],[x+u,1.914,-.734]);
      line(g,m,.027,[x+u,1.914,-.74],[x+u,1.914,-.684]);
    }
    cable(stow,m,.012,[[x-.081,1.914,-.684],[x-.081,1.875,-.65],[x-.012,start,-.65]],true);
    // A vertical helical section, then a flexible return to the dummy socket.
    surface(stow,m,5,n*9,(u,v)=>{
      const a=tau*v*n,r=.044+.009*cos(tau*u);
      return [x-.056+r*cos(a),start-drop*v+.009*sin(tau*u),-.65+r*sin(a)];
    });
    cable(stow,m,.011,[[x-.012,start-drop,-.65],[x-.036,start-drop-.078,-.657],
      [x+.032,start-drop-.088,-.644],[x+.081,start-drop,-.65],
      [x+.081,1.793,-.631],[x+.081,1.914,-.684]],true);
  }
  // Flexible boot at the base of the cab-mounted air riser.
  line(g,black,.117,[.836,1.276,-.851],[.836,1.084,-.938]);
  for(let j=0;j<4;j++)mesh(g,trim,new T.CylinderGeometry(.124,.124,.024,14),.836,1.14+j*.045,-.918+.019*j);
  H.pack(stow);

  // Local +Z runs between each pair of sockets. Only the lead pivots and
  // extension change when the box yaws over the fifth wheel on a grade.
  const deployed=H.group(g), panel=new T.Group();
  const leads=[],point=new T.Vector3(),up=new T.Vector3(0,1,0);
  const aim=new T.Matrix4(),tilt=new T.Matrix4();
  box(panel,trim,1.106,.154,.085,0,1.741,-.939);
  for(let i=0;i<4;i++){
    const m=wires[i],x=(i-1.5)*.246-.081;
    const lead=H.group(deployed,x,1.914,-.69);
    const socket=new T.Vector3(x,1.741,-1.038);
    line(panel,black,.055,[x,1.741,-.978],[x,1.741,-1.011]);
    line(panel,m,.034,[x,1.741,-1.011],socket.toArray());
    surface(lead,m,5,132,(u,v)=>{
      const a=tau*13*v,h=tau*u;
      const scale=Math.min(1,v*8,(1-v)*8);
      const x=.045*cos(a)*scale,y=.045*sin(a)*scale;
      const sag=(.194+i*.026)*sin(v*PI);
      return [x+.009*cos(h)*cos(a),y+.009*cos(h)*sin(a)-sag,v+.009*sin(h)*scale];
    });
    leads.push({lead,socket});
  }
  H.pack(panel);
  deployed.visible=false;
  return ({attached,trailer})=>{
    if(trailer&&panel.parent!==trailer)trailer.add(panel);
    let use=!!(attached&&trailer?.visible&&trailer.parent);
    if(use){
      trailer.updateWorldMatrix(true,false);
      g.updateWorldMatrix(true,false);
      const local=aim.copy(g.matrixWorld).invert().multiply(trailer.matrixWorld);
      for(const {lead,socket} of leads){
        point.copy(socket).applyMatrix4(local);
        const length=point.distanceTo(lead.position);
        // Garage previews can move the tractor independently of the world.
        if(length>3.75||length<.085){use=false;break}
        tilt.lookAt(point,lead.position,up);
        lead.quaternion.setFromRotationMatrix(tilt);
        lead.scale.z=length;
      }
    }
    panel.visible=use;stow.visible=!use;deployed.visible=use;
  };
}

export function tractorChassis(body,M,H,id='scania'){
  const tandem=id==='fh16';
  const g=H.group(body);
  g.name=tandem?'FH16 6×4 • tandem':id==='actros'?'Actros L 4×2':'770 S • F800 / R780 / JSK37C-W';
  const amber=H.mat(0xea7312,.173,.203);
  amber.emissive.set(0xf86c0c);amber.emissiveIntensity=.338;
  const grease=H.mat(0x303235,.6,.346);
  if(tandem){
    // Twin driven axles, compacted side tanks, extra housing, suspension,
    // second wheel well, longer rails and rear light bar.
    const {line,box,ell,surface}=H,{black,trim,rubber,chrome,paint}=M;
    const tank=H.group(g,0,0,-.343);tank.scale.z=.635;skirts(tank,M,H,amber);
    const tail=H.group(g,0,0,.68);rearGuards(tail,M,H,amber);
    const frame=H.group(g);underframe(frame,M,H,true);
    for(const s of [-1,1]){
     box(g,trim,.058,.262,.87,s*.405,.797,2.806);
     for(const y of [.665,.931])box(g,black,.093,.019,.90,s*.384,y,2.82);
     box(g,paint,.034,.185,1.86,s*1.226,.321,-.25);
     box(g,chrome,.017,.039,1.76,s*1.247,.372,-.25);
     for(const z of [drive-.68,drive+.68]){
      for(const d of [-.37,.37]){
       H.mesh(g,rubber,new T.CylinderGeometry(.115,.128,.16,18),s*.485,.527,z+d);
       box(g,trim,.217,.074,.252,s*.475,.641,z+d);
      }
      line(g,trim,.125,[0,.515,z],[s*.931,.515,z]);
      line(g,black,.054,[s*.42,.422,z-.46],[s*.42,.422,z+.46]);
      box(g,black,.162,.13,.205,s*.546,.484,z);
     }
     for(const [x,w,m,r]of [[.565,.667,trim,.624],[1.204,.056,black,.608],[1.243,.022,rubber,.572]]){
      surface(g,m,32,2,(u,v)=>[s*(x+v*w),.51+Math.sin(Math.PI*u)*r,drive-.68+Math.cos(Math.PI*u)*r]);
     }
     for(let j=0;j<6;j++){
      const x=s*(.601+.109*j);
      for(let i=0;i<14;i++){
       const f=k=>[x,.51+.633*Math.sin(Math.PI*k/14),drive-.68+.633*Math.cos(Math.PI*k/14)];
       line(g,black,.012,f(i),f(i+1));
      }
     }
    }
    for(const z of [drive-.68,drive+.68])ell(g,trim,.326,.234,.283,0,.513,z);
    line(g,trim,.088,[0,.561,-1.08],[0,.51,drive-.68]);line(g,black,.104,[0,.51,drive-.68],[0,.51,drive+.68]);
    box(g,black,.768,.224,.2,0,.739,3.08)
  }else{
    underframe(g,M,H);skirts(g,M,H,amber);rearGuards(g,M,H,amber);
    if(id==='actros')for(const s of [-1,1]){
     H.box(g,M.paint,.039,.238,2.14,s*1.23,.304,-.03);
     H.box(g,M.black,.024,.031,1.948,s*1.254,.299,-.03);
     H.box(g,M.chrome,.026,.023,1.762,s*1.254,.343,-.03);
    }
  }
  fifthWheel(g,M,H,grease);
  const update=catwalk(g,M,H);
  H.pack(g);
  const wheels=(tandem?[steer,drive-.68,drive+.68]:[steer,drive]).flatMap(z=>sides.map(s=>rolling(body.parent,M,H,s,z,z!==steer)));
  return {wheels,update};
}
