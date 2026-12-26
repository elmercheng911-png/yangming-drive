// 丹大六分所. Tangent frame in metres, from the existing OSM survey (ODbL).
// Geometry interpreted from 2020–24 photos. No image assets or measured facade heights.
// Original positions reconstructed from 製作資料/丹大/marks/survey.jsonl:
// 255866979, 255866978, 255866976, 239040365 and the smaller 894193594.
// Front views: adson888.pixnet.net/blog/posts/14219281293;
// colorfulbutterfly.net/wp-content/uploads/2024/03/img_1347-1.jpeg;
// gofunit.com/wp-content/uploads/2020/05/六分所..-1024x768.jpg.
const {sin,cos,PI,sqrt,max,min,abs}=Math, SQ=Math.SQRT1_2;
const steel=0x635649, iron=0x423b37, rust=0x914c3a, zinc=0x999e9e, silver=0xb9bbbb;
const shadow=0x292724, sill=0x8f8981, wood=0xb58052, tin=0x9e4130, chalk=0xcfcfc5;
const both=[-1,1];
function mix(a,b,t){return a+(b-a)*t}
function tint(c,d){
 const shift=b=>max(0,min(255,(b&255)+Math.round(d)));
 return (shift(c>>16)<<16)|(shift(c>>8)<<8)|shift(c);
}
function noise(i){const v=sin(731.13*i+8.9)*43758.54;return v-Math.floor(v)-.5}
function line(a,b,t){return a.map((x,i)=>mix(x,b[i],t))}
// Straight, pressed sheet on pitched roof. Fold spacing is schematic.
function slope(k,x,w,y,z,b,h,c,n=10,rails=true){
 const {bar,face}=k,q=(u,v)=>[x+(u-.5)*w,mix(y,b,v),mix(z,h,v)];
 for(let i=0;i<n;i++){
  const u=i/n,v=(i+1)/n;
  face(tint(c,noise(i+w)*11),q(u,0),q(v,0),q(v,1),q(u,1));
  bar(q(u,0),q(u,1),.019,tint(c,-15),4);
 }
 bar(q(1,0),q(1,1),.026,c,4);
 if(rails)for(const v of [0,1])bar(q(0,v),q(1,v),.05,c,4);
}
function gable(k,x,z,w,d,y,rise,c,n=12){
 const y1=y+rise;
 for(const s of both){
  slope(k,x,w,y,z+s*d*.5,y1,z,c,n);
  k.box(x,y-.06,z+s*d*.5,w,.125,.056,tint(c,-17));
  for(const side of both)k.bar([x+side*w/2,y,z+s*d*.5],[x+side*w/2,y1,z],.071,c,4);
 }
 k.bar([x-w/2,y1+.025,z],[x+w/2,y1+.025,z],.082,tint(c,-9),6);
}
function pane(k,x,y,z,w,h,grate=false,colour=0x455457){
 const {box}=k;
 box(x,y,z,w+.085,h+.1,.055,0x3b3c39);
 box(x,y,z+.039,w,h,.041,colour);
 for(const s of both){
  box(x+s*w/2,y,z+.074,.048,h+.048,.062,silver);
  box(x,y+s*h/2,z+.074,w+.049,.043,.065,silver);
 }
 box(x,y,z+.074,.032,h,.053,zinc);
 if(!grate)return;
 const n=Math.max(3,Math.round(w/.16));
 for(let i=0;i<=n;i++)box(x+w*(i/n-.5),y,z+.174,.019,h+.17,.021,zinc);
 for(const s of [-.54,-.29,.04,.32,.54]){
  box(x,y+s*h,z+.18,w+.045,.027,.034,silver);
  if(abs(s)>.4)for(const dx of both)box(x+dx*w*.5,y+s*h,z+.083,.028,.028,.2,zinc);
 }
}
function rail(k,x1,x2,y,z,h,c=0x888985,step=.28){
 const {box}=k,w=x2-x1;
 for(const v of [.1,h-.16,h])box((x1+x2)*.5,y+v,z,w,.04,.053,tint(c,v===h?17:0));
 const n=Math.ceil(w/step);
 for(let i=0;i<=n;i++){
  const big=i===n||i%7===0,r=big?.048:.019;
  box(x1+w*i/n,y+(big?h*.5:(h-.06)*.5),z,r,big?h:h-.26,r,c);
 }
}
function pad(k){
 const {face,box}=k,R=9.3,y=.13;
 // Historical photos show an oblong poured slab, blue centre and a white H.
 box(0,y-1.64,0,2*R,3.268,18.15,0x7e786e);
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
  const x=(i-2.5)*R/3,z=(j-2.5)*3.025;
  box(x,y-.029,z,2*R/6-.018,.058,3.008,tint(0xbcb7a8,12*noise(i*71+j)));
 }
 for(const s of both){
  box(s*(R-.27),y+.006,0,.17,.009,17.76,0xd6d1c4);
  box(0,y+.006,s*8.79,2*R-.54,.009,.17,0xd6d1c4);
 }
 const polar=(i,r)=>[cos(i*PI/48)*r,y+.009,sin(i*PI/48)*r];
 for(let i=0;i<96;i++){
  face(tint(0x6b91a6,8*noise(i)),polar(0,0),polar(i,2.74),polar(i+1,2.74));
  face(tint(0xc7c5b8,17*noise(i)),polar(i,2.74),polar(i,2.826),polar(i+1,2.826),polar(i+1,2.74));
 }
 for(const s of both)box(.92*s,y+.017,0,.42,.008,3.36,0xdfddd0);
 box(0,y+.017,0,1.43,.008,.42,0xe0dacb);
 for(let i=0;i<15;i++)box((i-7)*1.243,y+.109,-8.93,.62,.22,.31,tint(0x777568,16*noise(i)));
 // Gravel seal between the edge blocks and the shoulder.
 for(let j=0;j<21;j++){
  const x0=(j/21-.5)*2*R,x1=x0+2*R/21;
  const p=(x,v)=>[x,mix(.062,-.68,v),-9.065-v*(1.039-.088*x)];
  face(tint(0x8c826e,14*noise(j)),p(x0,0),p(x1,0),p(x1,1),p(x0,1));
 }
 // Cast slab returns into the hillside along the outside edge.
 for(const s of both)for(let i=0;i<22;i++){
  const z=i*.825-9.075,f=(v,u)=>[s*(R+u*2.048),y-.071-u*2.6,v];
  face(tint(0x877d65,18*noise(i+.2)),f(z,0),f(z+.825,0),f(z+.825,1),f(z,1));
 }
}

// Taipower maintenance quarters. White sheet metal, red eaves, steel balcony.
function quarters(k){
 const {box,bar,post,face}=k,X=7.29,W=16.38;
 box(X,.13,.06,W+.3,1.41,8.89,0x807d70);
 box(X,3.795,-.69,W,5.96,7.22,0xd5d5cd);
 for(const s of both){
  const x=X+s*W*.5;
  face(0xcccfc6,[x,6.765,-4.3],[x,7.57,.05],[x,6.765,2.92]);
  for(let i=0;i<21;i++) box(x,3.813,-4.25+i*.356,.034,5.94,.027,0xb6b7ad);
 }
 for(let i=0;i<34;i++)box(X-W/2+i*.496,3.801,2.923,.014,5.95,.017,0xc2c5bf);
 gable(k,X,.024,W+.54,9.18,6.812,.79,0xa4482d,32);
 for(const s of both){
  const x=X+s*(W/2+.24);
  for(const d of both)bar([x,6.82,.03+4.59*d],[x,7.606,.03],.085,0xe6bf6f,4);
 }
 for(const x of [2.43,11.49])pane(k,x,2.697,2.937,1.34,1.67,true,0x436065);
 for(const x of [2.66,8.52,11.45])pane(k,x,5.492,2.937,1.45,1.51,true,0x507076);
 const door=(x,y,w,h,count,light=false)=>{
  box(x,y+h/2,2.96,w+.065,h+.1,.069,0x595852);
  for(let i=0;i<count;i++){
   const u=x+w*((i+.5)/count-.5);
   box(u,y+h/2,3.01,w/count-.022,h,.059,0xb4b6ad);
   for(const j of [.25,.75])box(u,y+j*h,3.047,w/count-.129,h/2-.126,.023,light?0xc8c9c0:0x777975);
   if(!light)for(let j=0;j<10;j++){
    const xx=u+(j-4.5)*(w/count-.13)/10;
    box(xx,y+h/2,3.061,.013,h-.19,.011,0xa6a7a0);
   }
   box(u+w/count*.36,y+.94,3.088,.041,.19,.045,iron);
  }
  box(x,y+h+.088,3.005,w+.23,.079,.16,0xc6c3bc);
 };
 door(.361,.9,1.806,2.05,2);door(6.813,.9,2.11,2.05,2);door(13.54,.9,1.71,2.05,2);
 door(6.314,3.859,.99,2.03,1,true);
 box(6.813,.86,3.62,2.644,.15,1.061,sill);
 box(6.813,3.349,2.994,.71,.281,.094,0x615137);
 box(9.41,2.355,2.97,.455,.31,.081,0x9c4533);
 box(X,.87,3.646,W,.087,1.62,0xbfb4a1);
 box(X,3.765,3.651,W+.045,.201,1.568,0xb6afa3);
 rail(k,-.83,15.46,3.87,4.39,.986,0x989c9b,.195);
 for(const x of [-.84,4.48,10.12,15.435]){
  box(x,3.824,4.368,.134,5.931,.134,0xb1b6b8);
  box(x,.976,4.368,.166,.177,.18,zinc);
 }
 for(const s of both){
  const x=X+s*(W/2-.05);
  for(let i=0;i<=7;i++)box(x,4.334,2.92+i*.21,.023,.967,.023,zinc);
  for(const y of [3.96,4.72,4.833])box(x,y,3.657,.034,.034,1.475,zinc);
 }
 slope(k,X,W+.16,3.851,4.407,3.501,4.906,0xa4422d,48);
 for(const v of [.2,.41,.62,.85])box(X,3.851-.35*v,4.421+.499*v,W+.15,.028,.032,0xbc5238);
 for(const x of [1.79,7.18,12.52])box(x,3.647,3.78,.732,.071,.28,0xf4ecd6);
 // Left end wall glazing and louver near the gable, antenna mast and dish.
 for(const y of [2.41,5.351]){
  box(-.918,y,-.735,.073,1.609,1.561,0x475857);
  for(let i=0;i<9;i++)box(-1.073,y,-1.48+i*.184,.022,1.681,.019,silver);
  for(const s of both)box(-1.074,y+s*.833,-.741,.026,.032,1.558,silver);
 }
 post(-1.023,3.94,.834,7.453,.028,zinc);
 bar([-.842,5.26,4.37],[-1.28,5.42,4.698],.036,zinc);
 bar([-1.26,5.42,4.695],[-1.29,5.456,4.71],.362,0xd5d5ca,18,.365,true);
 bar([-1.27,5.212,4.878],[-1.549,5.652,4.816],.016,zinc);
 box(15.673,3.369,1.573,.51,5.1,3.837,0xa9b0ae);
 for(let i=0;i<4;i++)box(15.474+.131*i,3.369,3.497,.015,5.1,.023,0x888d8b);
 // Separate stainless wash basin on the end of the concrete apron.
 box(17.635,1.668,4.378,2.059,.295,.718,zinc);
 box(17.635,1.822,4.378,1.845,.016,.511,0x494f4f);
 for(const s of both)box(17.635+.848*s,1.17,4.378,.11,.742,.606,0x8b9692);
 post(17.399,4.074,1.768,.461,.025,silver);
 bar([17.399,2.197,4.074],[17.399,2.197,4.377],.025,zinc);
}
function bunkhouse(k){
 const {box,bar,face,post}=k, x=-9.703,w=15.02;
 box(x,.104,-.938,15.234,1.37,9.09,0x858176);
 box(x,3.656,-.952,w,5.851,8.886,0xc7c9c8);
 // Steel cross braces and panel frames wrap the two visible sides.
 const side=x-w/2;
 const F=(z,y)=>[side-.067,y,z];
 for(const s of both){
  const xx=x+s*w/2;
  face(0xb7bcba,[xx,6.573,-5.39],[xx,7.521,-.95],[xx,6.576,3.49]);
  for(let i=0;i<=4;i++)box(xx,3.7,-5.395+i*2.216,.103,5.985,.076,steel);
  for(const y of [1.713,3.624,5.167,6.479])box(xx,y,-.95,.123,.054,8.871,iron);
 }
 for(const h of [.79,3.643]){
  for(const d of both)bar(F(.391+d*1.005,h+.03),F(.391-d*1.005,h+2.76),.017,zinc);
  box(side-.031,h+1.659,-2.913,.034,.955,2.98,0x535a5a);
  for(const d of both)box(side-.076,h+1.659,-2.911+d*.576,.062,.961,.052,0x848481);
 }
 for(let i=0;i<=8;i++){
  const u=x-w/2+i*w/8;
  box(u,3.694,3.553,.077,5.934,.084,0x57463b);
  if(i===1||i===6)for(const s of both)for(const y of [.761,3.656]){
   bar([u+.917+s*.89,y,3.599],[u+.917-s*.89,y+2.81,3.599],.017,0x686760);
  }
 }
 for(const y of [.84,3.613,6.432])box(x,y,3.571,w,.063,.084,iron);
 for(const [i,y] of [[0,5.416],[2,5.416],[3,5.416],[7,5.416],[1,2.333],[2,2.333],[4,2.333],[6,2.333]]){
  const xx=x-w/2+(i+.5)*w/8;
  pane(k,xx,y,3.498,1.763,.902,false,i===3?0x30302c:0x4b5356);
 }
 box(x-1.025,1.85,3.597,1.566,2.224,.063,0x1e1c18);
 box(-3.098,1.821,3.601,1.197,2.112,.075,0x686b65);
 box(x,4.73,3.576,1.63,2.113,.073,shadow);
 gable(k,x,-.945,w+.3,9.365,6.583,.962,0x69635c,29);
 // Steel landing and stairs opening onto the outside of the upper storey.
 box(x+.399,3.672,4.072,3.07,.163,1.019,steel);
 rail(k,x-1.127,x+1.933,3.744,4.585,.955,0x635346,.21);
 const a=-7.767,b=-4.631,m=15;
 for(let i=0;i<m;i++)box(mix(a,b,(i+.5)/m),mix(3.694,.826,i/m),4.141,.248,.057,.956,0x674632);
 for(const z of [3.693,4.616]){
  for(const h of [0,.732,.975])bar([a,3.698+h,z],[b,.822+h,z],h?.029:.084,steel,4);
  for(let i=0;i<5;i++)post(mix(a,b,i/4),z,mix(3.69,.824,i/4),1,.029,steel);
 }
 // Lightweight canopy on slim supports. The open bay leaves the stairs visible.
 const u=-11.18;
 for(const d of both)for(const z of [3.981,8.485])post(u+d*2.43,z,.705,2.541,.057,iron,6);
 for(const z of [3.891,5.417,7.08,8.663]){
  box(u,3.206,z,5.623,.072,.056,iron);
  for(const s of both)bar([u+s*2.824,3.176,z],[u,3.744,z],.064,iron,4);
 }
 for(const d of both){
  const l=u+d*2.94;
  const f=(v,t)=>[mix(l,u,v),mix(3.192,3.764,v),mix(3.679,8.997,t)];
  face(0x595551,f(0,0),f(1,0),f(1,1),f(0,1));
  for(let i=0;i<=9;i++)bar(f(0,i/9),f(1,i/9),.023,0x6e5549,4);
  bar(f(0,1),f(1,1),.06,0x774434,4);
 }
}

// West pair. The timber office and the derelict metal hut have different
// bearings, entrance projections and construction. Keep the road sightline.
function office(k){
 const {box,bar,post,face}=k,x=-31.29,z=3.36,w=12.55,d=8.57;
 box(x,-.172,z,w+.46,1.26,d+.65,0x777365);
 box(x,.487,z,w+.54,.135,d+.7,0xb7afa1);
 const rim=z+d/2;
 for(let i=0;i<15;i++){
  const c=tint(wood,16*noise(i)),y=.681+.222*i;
  box(x,y,z,w,.219,d,c);
  for(const sign of both)box(x+sign*w*.5,y,z,.04,.207,d,tint(c,-19));
  for(let j=0;j<5;j++){
   const q=x+noise(i*7+j)*w*.985;
   box(q,y+.047*noise(j*352+i),rim+.006,.041,.012,.011,tint(c,-44));
  }
 }
 for(const sign of both){
  const xx=x+sign*w/2;
  face(0x966846,[xx,3.852,z-d/2],[xx,5.187,z],[xx,3.852,rim]);
  box(xx,2.166,rim,.109,3.339,.131,0x78553e);
  const wx=x+sign*4.146;
  pane(k,wx,2.147,rim+.016,1.641,1.155,true,0x505553);
  slope(k,wx,2.051,3.02,rim+.051,2.842,rim+.668,0x55746e,11);
 }
 gable(k,x,z,w+.96,d+1.184,3.859,1.339,0x4d5855,24);
 box(x,.133,9.716,3.49,.75,4.157,0x8a8478);
 for(let i=0;i<2;i++)box(x,.12-.16*i,11.99+.389*i,3.501,.65,.39,0x8d8a80);
 box(x,1.762,rim+.036,1.82,2.477,.118,iron);
 for(const s of both){
  box(x+s*.401,1.72,rim+.127,.779,2.295,.089,0x818482);
  for(let j=0;j<2;j++){
   const cy=1.222+j*1.028;
   box(x+s*.401,cy,rim+.187,.66,.876,.044,0x393d38);
   for(let i=0;i<5;i++)box(x+s*.401-.262+i*.131,cy,rim+.237,.019,.9,.025,silver);
   box(x+s*.401,cy,rim+.237,.669,.025,.026,silver);
  }
  box(x+s*.061,1.696,rim+.279,.031,.292,.048,0xbcb6ac);
 }
 pane(k,x,3.044,rim+.03,1.676,.39,true);
 for(const u of [-1,1]){
  for(const zz of [rim+.11,11.577])post(x+u*1.419,zz,.493,2.968,.102,steel,4);
  const edge=x+u*1.866;
  const f=(i,t)=>[mix(edge,x,i),mix(3.437,4.187,i),mix(rim-.066,11.946,t)];
  face(0x535e5c,f(0,0),f(1,0),f(1,1),f(0,1));
  for(let j=0;j<9;j++)bar(f(0,j*.125),f(1,j*.125),.026,0x706f60,4);
  bar(f(0,1),f(1,1),.085,iron,4);
  box(x+u*1.419,3.371,9.846,.132,.184,4.19,iron);
 }
 box(x,3.349,11.576,3.026,.181,.127,iron);
 box(x,3.227,10.061,.11,.064,1.299,0xd5d1ba);
 // Partial rear service shed footprint 894193594, tucked behind the office.
 face(0x867b6d,[-26.75,.03,-6.23],[-20.43,.03,-6.45],[-20.03,.03,2.86],[-24.35,.03,3.03]);
 box(-22.389,1.642,-1.742,4.125,3.411,9.155,0x858578);
 gable(k,-22.389,-1.742,4.43,9.538,3.364,.527,0x747972,9);
}
function disused(k){
 const {box,bar,face,post}=k,d=8.732,w=11.325,r=d/2;
 box(0,-.237,0,w+.218,1.196,d+.216,0x69635a);
 box(0,1.884,0,w,3.101,d,0xaaa9a0);
 for(const s of both){
  const x=s*w/2;
  face(0x8b8b81,[x,3.432,-r],[x,4.527,0],[x,3.432,r]);
  for(let j=0;j<9;j++)box(x,1.883,-r+.527+j*.957,.037,3.107,.925,tint(0xa8aba0,noise(j)*12));

 }
 for(let i=0;i<12;i++){
  const x=(-5.5+i)*w/12;
  box(x,1.886,r+.012,w/12-.013,3.087,.041,tint(0xa6a9a3,noise(i)*19));

 }
 gable(k,0,0,w+1.214,d+1.366,3.41,1.129,0x9f4e40,28);
 for(let i=0;i<6;i++)box(0,3.41+.179*i,r+.672-.798*i,12.446,.035,.044,0xa35346);
 for(const x of [-3.824,2.644,5.105]){
  const width=x>4?.934:2.473;
  box(x,2.035,r+.058,width,1.22,.042,0x242320);
  box(x,1.425,r+.117,width+.105,.045,.13,0x706860);
  for(const s of both)box(x+s*width/2,2.036,r+.099,.049,1.29,.058,0x737063);
  if(x<4)for(const s of both)box(x+s*.415,2.035,r+.106,.031,1.238,.034,0x756f65);
 }
 box(-.72,1.688,r+.071,1.868,2.538,.08,0x282620);
 for(const s of both){
  box(-.72+s*.96,1.693,r+.108,.087,2.611,.103,0x4f463b);
  const edge=-.72+s*2.038;
  post(-.72+s*1.679,6.775,-.414,3.546,.092,0x625440,6,.074);
  const f=(i,t)=>[mix(edge,-.72,i),mix(3.088,3.708,i),mix(3.885,7.019,t)];
  face(0x974534,f(0,0),f(1,0),f(1,1),f(0,1));
  for(let j=0;j<8;j++)bar(f(0,j/7),f(1,j/7),.026,0x814438,4);
  bar(f(0,1),f(1,1),.089,steel,4);
  bar([-.72,3.006,6.798],[-.72+s*.519,3.434,6.798],.052,steel,4);
 }
 box(-.72,3.02,6.799,3.634,.143,.125,steel);
 for(let j=0;j<4;j++)for(let i=0;i<28;i++){
  const f=v=>[.808+(.116+j*.106)*cos(PI*v/14),2.085+(.127+j*.116)*sin(PI*v/14),r+.071];
  bar(f(i),f(i+1),.014,0x9e4a31,4);
 }
}

function apron(k,g){
 const {box,face}=k;
 // Pad the Taipower and bunkhouse landings to a common low datum.
 box(.515,.054,.02,37.828,1.372,11.764,0x838074);
 box(.515,.762,.02,37.945,.129,11.92,0xb1afa3);
 // Trace each shoulder on the current route, clear of the drivable ribbon.
 const edge=[];
 for(let i=0;i<g.route.length;i++){
  const [x,y,z]=g.route[i];
  if(x<775||x>860||z>608||z<543)continue;
  const [a,,b]=g.route[i-1],[c,,d]=g.route[i+1],r=(g.widths[i]/2+.36)/Math.hypot(c-a,d-b);
  const u=x+(d-b)*r-810,v=z-(c-a)*r-553;
  edge.push([(u-v)*SQ,y-2412-.103,(u+v)*SQ]);
 }
 const road=u=>{
  for(let i=1;i<edge.length;i++){
   const a=edge[i-1],b=edge[i];
   if(u>=a[0]&&u<=b[0])return line(a,b,(u-a[0])/(b[0]-a[0]));
  }
  return [u,-.18,13.365];
 };
 // Two flared ramps preserve breaks in the roadside parapet.

 const lower=(u,v)=>[u,mix(.827,.677,v),mix(5.98,13.365,v)];
 const end=(u,v)=>[mix(-24.729,-18.444,u),mix(-.081,mix(.827,.677,v),u),mix(-1.385,13.365,v)];
 const nose=x=>{
  const p=road(x);
  return [x,p[1]+.062*noise(x*8),p[2]-.13-.251*noise(x*3.67)];
 };
 const lane=(u,v)=>line([u,.677,13.365],nose(u),v);
 const ramp=(u,v)=>lane(mix(-18.444,-10.385,u),v);
 const fill=(q,n,m,c)=>{
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)face(tint(c,noise(13*i+j)*8),q(i/n,j/m),q((i+1)/n,j/m),q((i+1)/n,(j+1)/m),q(i/n,(j+1)/m));
 };
 fill((u,v)=>lower(mix(-18.444,19.363,u),v),17,4,0xafa18c);
 fill(end,3,7,0xa99e88);
 fill(ramp,22,3,0xa5957c);
 fill((u,v)=>lane(mix(13.131,19.358,u),v),17,4,0xa79984);
 fill((u,v)=>line([mix(-24.729,-18.444,u),mix(-.081,.677,u),13.365],nose(mix(-24.729,-18.444,u)),v),16,4,0xa0927d);
 fill((u,v)=>{
  const x=mix(-10.385,13.131,u),r=road(x);
  return [x,mix(.12+noise(87*u)*.056,r[1],v),mix(13.61,r[2],v)];
 },33,3,0x918776);

 // End skirt and exposed side cheeks.
 const skirt=(a,b)=>face(0x716b60,a,b,[b[0],-1,b[2]],[a[0],-1,a[2]]);
 for(const [a,b,n] of [[-24.729,-18.444,16],[-18.444,-10.385,22],[13.131,19.358,17]])for(let i=0;i<n;i++){
  const lo=nose(mix(a,b,i/n)),hi=nose(mix(a,b,(i+1)/n));
  const foot=([x,y,z])=>[x,y-.527,z+.237+.088*noise(x*83)];
  face(tint(0x8b7964,noise(i)*23),lo,hi,foot(hi),foot(lo));
  const stone=(i+1)%4;
  if(stone){
   const u=line(lo,hi,.38+noise(i)*.375);
   const p=[u[0],u[1]+.039+.076*noise(i*11),u[2]-.055];
   const b0=[u[0]-.23,u[1]-.017,u[2]-.061],b1=[u[0]+.18,u[1]-.036,u[2]-.119],b2=[u[0]+.026,u[1]-.068,u[2]+.142];
   for(const [f,g,c] of [[b0,b1,0x8b826f],[b1,b2,0x786f62],[b2,b0,0x706a5d]])face(tint(c,15*noise(i)),p,f,g);
  }
 }
 skirt(end(0,0),end(0,1));
 for(let i=0;i<7;i++){
  const a=end(1,i/7),b=end(1,(i+1)/7);
  face(0x84755e,a,b,[-18.442,.59,b[2]],[-18.442,.59,a[2]]);
 }
 skirt(lower(19.36,0),lower(19.36,1));skirt(lane(19.35,0),lane(19.35,1));
 skirt(end(0,0),end(1,0));
 skirt(ramp(1,0),ramp(1,1));
 skirt(lane(13.131,0),lane(13.131,1));
 for(let i=0;i<6;i++){
  const begin=5.97+i*1.233;
  face(tint(0x87785f,16*noise(i)),[19.34,.805-.025*i,begin],[19.34,.78-.025*i,begin+1.233],
   [22.47,-.365,begin+1.233],[22.47,-.365,begin]);
 }
 // Scalloped concrete boundary and interrupted masonry blocks.
 for(const [x,w,n] of [[-10.385,23.516,23],[19.358,2.729,3]]){
  box(x+w/2,.069,13.413,w,1.567,.382,0x767265);
  for(let i=0;i<n;i++){
   const xx=x+(i+.5)*w/n;
   box(xx,.957,13.414,.529,.246,.394,tint(0x79746a,15*noise(i)));
   box(xx,1.076,13.414,.542,.035,.417,tint(0x968e80,10*noise(i)));
   for(let j=0;j<13;j++){
    const u=xx+(j-6)*.0744,l=.786+noise(i*42+j)*.125,h=l-.072-.365*(.5+noise(i*.987+j));
    face(tint(0x69665b,18*noise(j*45+i)),[u,h,13.608],[u+.034,h+.026,13.608],[u+.078,l,13.608],[u-.018,l-.018,13.608]);
   }
  }
 }
 rail(k,-1.2,12.8,.731,10.045,.929,0xa2a5a2,.3);
 for(let i=0;i<=15;i++)box(-1.2,1.211,5.53+i*.302,.025,.906,.025,0x9f9f9f);
 for(const y of [.82,1.519,1.677])box(-1.2,y,7.786,.05,.04,4.552,0xa1a29f);
}

// Use the existing local environment maps for streaks and dust. Stable world
// coordinates keep the grime fixed even when the rider switches viewpoint.
// The customisation is private to these meshes. Nothing changes on other roads.
function stationFinish(){
 let surface;
 return (node,flat=false)=>{
  const m=node?.children.at(-1),original=m?.material;
  if(!original)return;
  if(!surface){
   const hook=original.onBeforeCompile,key=original.customProgramCacheKey();
   surface=original.clone();
   surface.customProgramCacheKey=()=>key+'-liufen-waterlines-v2';
   surface.onBeforeCompile=(shader,renderer)=>{
    hook.call(original,shader,renderer);
    if(!shader.uniforms.ddCloud||!shader.uniforms.ddGrain)return;
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',`
     #include <alphamap_fragment>
     vec3 geoNormal=cross(dFdx(ddPos),dFdy(ddPos));
     float verticalNormal=abs(geoNormal.y)/max(length(geoNormal),1.e-10);
     vec2 localLiufen=(ddPos.xz-vec2(810.,553.))*mat2(.70710678,-.70710678,.70710678,.70710678);
     float baseH=ddPos.y-2412.;
     float liuGrit=texture2D(ddGrain,localLiufen*.47+vec2(.044,-.137)*baseH).r;
     float liuFine=texture2D(ddGrain,ddPos.xz*1.93+vec2(.413,-.761)*baseH).g;
     float liuDust=texture2D(ddCloud,localLiufen*.072+ddPos.zx*.031).r;
     float liuPatch=texture2D(ddCloud,localLiufen*.159+vec2(.415,.259)).g;
     float liuWax=smoothstep(.31,.72,.48*liuDust+.34*liuPatch+.18*liuGrit);
     vec3 liuCoat;
     if(verticalNormal>.67){
      // Damp aggregate, exposed binder and feathered stains on the yard
      // and heliport. The upper roof gets a restrained seam and rust tint.
      float ground=1.-smoothstep(.94,1.54,baseH);
      float gritScale=.819+.43*(liuGrit-.34)+.287*(liuFine-.43)+.357*(liuWax-.41);
      vec3 concrete=mix(vec3(.86,.77,.622),vec3(1.07,1.035,.947),smoothstep(.29,.61,liuGrit*.46+liuPatch*.54));
      float discolour=1.-smoothstep(.28,.432,liuPatch*.67+liuGrit*.33);
      liuCoat=mix(vec3(.906+.19*liuGrit),concrete*gritScale,ground);
      liuCoat*=mix(vec3(1.),vec3(.683,.669,.546),ground*discolour);
      if(localLiufen.y>20.){
       float wear=smoothstep(.523,.801,liuFine*.24+liuPatch*.54+liuGrit*.22);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.407,.378,.319),wear*.79);
      }
     }else{
      // Rain streaks are projected along gravity, not horizontally across
      // joints. Suppress fine panel marks as they become sub-pixel.
      float facade=localLiufen.x+.79*localLiufen.y;
      vec2 wallST=vec2(facade,baseH);
      float runoff=texture2D(ddCloud,wallST*vec2(.23,.033)+.69).r;
      float grit=texture2D(ddGrain,wallST*vec2(.37,.128)+.17).g;
      float age=1.-smoothstep(.171,.761,.61*runoff+.23*grit+.16*liuGrit);
      float splash=1.-smoothstep(.13,.84,baseH-.38*(runoff-.41)-.31*(grit-.52));
      float baseDust=1.-smoothstep(.67,1.79,baseH-.46*age);
      if(localLiufen.x < -38.2){
       float rot=1.-smoothstep(.53,.978,baseH-.64*age-.117*liuFine);
       splash=max(splash,rot);
      }
      liuCoat=mix(vec3(.995),vec3(.61,.54,.462),.36*age+.23*baseDust+.4*splash);
      liuCoat*=1.08-.218*age+.263*(liuFine-.42)+.087*(grit-.5);
      liuCoat*=mix(vec3(1.),vec3(.547,.544,.422),splash*(.32+age*.8));
      vec2 panel=wallST*vec2(1.14,.98);
      vec2 px=max(fwidth(panel),vec2(.0005));
      vec2 seam=abs(fract(panel+.5)-.5);
      vec2 crease=(1.-smoothstep(vec2(.001),vec2(.006)+px,seam))*(1.-smoothstep(vec2(.006),vec2(.036),px));
      float fibre=step(.48,diffuseColor.r+diffuseColor.g+diffuseColor.b);
      liuCoat*=1.-fibre*.148*max(crease.x,crease.y);
     }
     diffuseColor.rgb*=max(liuCoat,vec3(.28));
    `);
   };
  }
  m.material=surface;
  // Only flat landscape pieces receive without casting: this avoids the
  // self-shadow interference of a nearly horizontal slab seen at grazing angles.
  if(flat)m.castShadow=false;
 };
}

export function liufenPlace(add,g){
 const finish=stationFinish();
 const place=(name,fn,flat)=>finish(add('六分所・'+name,810,553,-PI/4,fn,2412),flat);
 finish(add('六分所・舊屋',778.723,585.6,-.436,disused,2412.122));
 place('木造工作站',office);
 place('台電保線所',quarters);
 place('工寮',bunkhouse);
 place('前庭',k=>apron(k,g),true);
 finish(add('六分所・停機坪',816,592,-PI/4,pad,2412),true);
}