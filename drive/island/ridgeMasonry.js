// Dedicated finishes for the Mulan span and the Dayuling portal.
// No map imagery, imported text or photographed texture is used.
import {tween} from '../taroko/passWorks.js';
const {PI,min,max,cos,sin}=Math;
export function weatherConcrete(source,type){
 const mat=source.clone();
 mat.name=['橋欄老混凝土','苔附坡面','洞門石砌'][type];
 mat.customProgramCacheKey=()=>'ridge-masonry-3-'+type;
 mat.onBeforeCompile=(shader,renderer)=>{
  source.onBeforeCompile(shader,renderer);
  shader.fragmentShader=shader.fragmentShader
   .replace('-.38*seam-.44*dotPit','-.02*seam-.017*dotPit')
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 clStone=vec2(twLocal.x*.79+twLocal.z*.61,twLocal.y+.13*twLocal.z);
    vec2 clWall=vec2(twLocal.x*.56-twLocal.z*.84,twLocal.y+.10*twLocal.x);
    float chaff=texture2D(grit,clWall*.64).g;
    float roughPatch=texture2D(grit,clStone*.19+.07*chaff).r;
    float cloudy=texture2D(billow,clStone*vec2(.32,.035)+.019*roughPatch).g;
    float bleed=texture2D(grit,clWall*vec2(.8,.041)+.013*chaff).r;
    float stain=smoothstep(.38,.64,.62*cloudy+.19*bleed+.19*roughPatch);
    float efflorescence=smoothstep(.57,.69,.48*roughPatch+.32*chaff+.20*bleed);
    float algae=smoothstep(.36,.64,.43*texture2D(billow,clWall*vec2(.042,.15)).r+.19*bleed+.28*roughPatch+.10*chaff);
    diffuseColor.rgb*=.79+.32*chaff+.20*bleed-.53*stain;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.062,.029)*(.37+chaff),algae*${['.56','.92','.38'][type]});
    diffuseColor.rgb+=vec3(.093,.092,.084)*efflorescence;
    normal=normalize(normal+mat3(viewMatrix)*vec3(.53*(chaff-.48),.23*(bleed-.47),.27*(roughPatch-.5)));
   `)
 };
 return mat
}
// The old photograph shows two open rectangular cross rails and a low plinth.
// Use measured game joints for spans. Beam faces have an in-set drip and chamfer.
export function balustrade(G,a,b,d,first,last){
 const q=(x,y,u,v,color)=>G.band(5,a,b,d*(a.w+x),y,d*(a.w+u),v,color,d*(b.w+x),d*(b.w+u));
 G.box(5,a,b,d*(a.w+.17),-.31,d*(a.w+.58),.114,0x77776e,d*(b.w+.17),d*(b.w+.58),false);
 for(const level of [.302,.694]){
  const shape=[[.234,0],[.213,.018],[.213,.143],[.234,.165],[.475,.165],[.491,.145],[.491,.018],[.472,0]].map(([x,y])=>[x,y+level]);
  for(let j=0;j<shape.length;j++)q(...shape[j],...shape[(j+1)%shape.length],[0x767163,0x969387,0xb0ac9e,0xaaa797,0xa19e90,0x928e84,0x69685e,0x55554d][j]);
 }
 // Lay out the uprights by chainage, independent of changing curve resolution.
 const bays=14;
 for(let j=1;j<bays;j++){
  const m=first+j*(last-first)/bays;
  if(m<a.m||m>=b.m)continue;
  const t=v=>tween(a,b,m+v),p=t(-.092),r=t(.092),w=p.w+.338;
  G.box(5,p,r,d*(w-.08),.102,d*(w+.092),.766,j%2?0x8a887d:0x807f70);
  G.box(5,t(-.112),t(.112),d*(w-.112),.11,d*(w+.108),.169,0x716e60);
  G.box(1,t(-.023),t(.023),d*(w-.027),.848,d*(w+.027),.972,0xbab7ac);
  const eye=(i,R,O)=>{const phi=PI*i/9;return t(O).pt(d*w+R*cos(phi),1.004+R*sin(phi))};
  for(let i=0;i<18;i++){
   G.quad(1,eye(i,0,.014),eye(i,.067,.014),eye(i+1,.067,.014),eye(i+1,0,.014),0xb2ae9e);
   for(const dir of [-1,1]){
    const o=dir*.018;
    G.quad(1,eye(i,.066,o),eye(i,.066,0),eye(i+1,.066,0),eye(i+1,.066,o),0x797a70);
    G.quad(3,eye(i,0,o),eye(i,.053,o),eye(i+1,.053,o),eye(i+1,0,o),dir*d>0?0x9d2114:0xbd6710)
   }
  }
 }
}
export function newel(node,G,a,b,d,side,panel){
 const end=side>0?b:a,t=x=>tween(a,b,end.m+x*side),w=end.w+.402,u=d*(w-.278),v=d*(w+.272);
 G.box(5,t(-.52),t(.048),u,-.34,v,.918,0x777367);
 G.box(5,t(-.49),t(.04),u+d*.018,.914,v-d*.018,.954,0x8e8e86);
 G.box(5,t(-.54),t(.046),u-d*.012,-.14,v+d*.012,.103,0x625f52);
 const plaque=t(.067),start=d*(w-.161),stop=d*(w+.161);
 G.box(5,t(.041),plaque,start,.106,stop,.666,0x9fa198);
 panel(node,t(.071),d*w,.392,.294,.526,side,c=>{
  c.fillStyle='#aaa9a0';c.fillRect(0,0,512,512);c.fillStyle='#292c29';
  c.font='bold 132px serif';c.textAlign='center';c.scale(1,.58);
  [...'木蘭橋'].forEach((l,i)=>c.fillText(l,256,226+i*236))
 },'木蘭橋・橋頭刻字');
 G.box(1,t(.05),t(.078),d*(w-.148),.672,d*(w+.148),.887,0x50452c);
 for(let j=0;j<2;j++){
  const x=d*(w-.139+.215*j);
  G.box(0,t(.074),t(.083),x,.682,x+d*.057,.869,0xc89830)
 }
 const eye=(i,R)=>t(.088).pt(d*w+R*cos(i*PI/9),.777+R*sin(i*PI/9));
 for(let i=0;i<18;i++)G.quad(3,eye(i,0),eye(i,.058),eye(i+1,.058),eye(i+1,0),d*side>0?0x9d2518:0xa65b12);
}
export function mossApron(G,a,b,d,rise){
 // Wet cut along the approach only. Stay outside the driving mesh.
 const H=min(1.34,.52+rise*.055);
 const points=[[.19,-.62],[.19,.081],[.214,.145],[.228,H-.07],[.206,H-.053],[.173,H-.027],[.173,H+.052],[.202,H+.071],[.82,H+.071],[.91,-.69]];
 for(let i=0;i+1<points.length;i++){
  const [u,h]=points[i],[v,y]=points[i+1];
  G.band(6,a,b,d*(a.w+u),h,d*(a.w+v),y,[0x515345,0x4c5042,0x777766,0x68685b,0x585e46,0x898875,0x8b8a77,0x807e6d,0x565849][i],d*(b.w+u),d*(b.w+v));
 }
 for(let j=0;j<21;j++){
  const m=a.m+(b.m-a.m)*(j+.45)/21,c=tween(a,b,m),u=.038+.021*cos(17*m);
  const rim=h=>tween(a,b,m+h);
  const top=H+.076,base=H-.04-(.11+.15*sin(1.7*m)+.23*cos(m*.82)**2);
  const P=(f,y,q)=>f.pt(d*(f.w+q),y);
  if(sin(4.8*m)<-.1)continue;
  G.quad(6,P(rim(-u),top,.201),P(rim(u),top,.199),P(rim(u*.44),base,.20),P(rim(-u*.32),base+.04,.203),0x4a562d);
  G.quad(6,P(rim(-u),top,.201),P(rim(u),top,.199),P(rim(u),top+.012,.39),P(rim(-u),top+.009,.33),0x586132)
 }
}

// Keep the first-version interior curve and gauge. Only the raised mouldings
// follow a slightly taller outer arc, like the photographed voussoirs.
export function portalSkin(node,G,a,b,side,panel){
 const end=side>0?b:a,at=m=>tween(a,b,end.m+m*side);
 const R=end.w+.41,H=2.61,rise=3.21,W=R+1.62;
 const arc=(t,u,depth)=>at(depth).pt((R+u)*cos(t),H+(rise+u)*sin(t));
 const span=(u,v,r,s,z,y,col,k=7)=>G.quad(k,arc(u,r,z),arc(v,r,z),arc(v,s,y),arc(u,s,y),col,u*4,r,v*4,s);
 const cap=side>0?8.89:7.76;
 for(let n=0;n<64;n++){
  const u=n*PI/64,v=(n+1)*PI/64;
  G.quad(7,arc(u,0,.115),arc(v,0,.115),at(.115).pt(R*cos(v),cap),at(.115).pt(R*cos(u),cap),0xa7a49a,u*4,H,v*4,cap);
  span(u,v,0,0,-.21,.181,0x999a92);
  span(u,v,0,.042,.181,.247,0xe2e1da,0);
  span(u,v,.042,.185,.247,.247,0xf3f2ec,0);
  span(u,v,.185,.201,.247,.132,0x777268);
  span(u,v,.194,.88,.129,.129,0x504b46);
 }
 const n=17;
 for(let j=0;j<n;j++){
  const u=j*PI/n+.0031,v=(j+1)*PI/n-.0031;
  const depth=j===8?.483:.354+.031*sin(2.8*j);
  const r=.209,s=j===8?1.14:.78+.088*cos(PI*j)+.043*sin(j*5.8);
  const col=[0x9f8877,0x998774,0x978475,0xa8927c,0x8b7769][j%5];
  const q=.006,z=depth-.035;
  for(let k=0;k<4;k++){
   const l=u+k*(v-u)/4,h=l+(v-u)/4;
   const i=l+(k===0?q:0),a=h-(k===3?q:0);
   span(l,h,r,r,.131,z,0x60594f);
   span(l,h,s,s,.131,z,0x705e51);
   span(i,a,r+.03,s-.03,depth,depth,col);
   G.quad(7,arc(l,r,z),arc(h,r,z),arc(a,r+.03,depth),arc(i,r+.03,depth),0x806e5c);
   G.quad(7,arc(l,s,z),arc(h,s,z),arc(a,s-.03,depth),arc(i,s-.03,depth),0xaf9982)
  }
  for(const [t,f]of [[u,u+q],[v,v-q]]){
   G.quad(7,arc(t,r,.125),arc(t,s,.125),arc(t,s,z),arc(t,r,z),0x67594e);
   G.quad(7,arc(t,r,z),arc(t,s,z),arc(f,s-.03,depth),arc(f,r+.03,depth),0xac9881)
  }
 }
 for(const d of [-1,1]){
  G.box(7,at(-.62),at(.114),R*d,-1.3,W*d,cap,0x96968d);
  G.box(0,at(.12),at(.246),R*d,-.26,(R+.185)*d,H,0xe4e2db);
  G.box(7,at(.116),at(.167),(R+.187)*d,-.14,(R+.86)*d,H,0x534b42);
  for(let n=0;n<5;n++){
   const u=d*(R+.20),v=d*(R+.79+.073*cos(n*PI));
   const low=n*H/5+.012,high=(n+1)*H/5-.011;
   G.box(7,at(.158),at(.343),u,low,v,high,0x827160);
   G.box(7,at(.342),at(.366),u+d*.022,low+.026,v-d*.022,high-.026,n%2?0x927d6c:0xa68970)
  }
  for(let n=0;n<3;n++){
   const x=W+n*.745,q=.27+n*.12,Y=cap-.3-.29*n;
   G.box(6,at(-.31),at(q),x*d,-1.4,d*(x+.746),Y,0x7b7c77);
   G.box(7,at(-.31),at(q+.032),x*d,Y,d*(x+.746),Y+.09,0x85857d)
  }
  G.box(7,at(.116),at(.22),(W-.135)*d,-.51,(W+.04)*d,cap-.06,0x61645e);
  G.box(7,at(.146),at(.188),(W-.33)*d,-.63,(W-.26)*d,cap-.064,0x585851);
 }
 G.box(7,at(-1.04),at(.194),-W,cap,W,cap+.126,0x726f65);
 if(side<0)return;
 G.box(7,at(-.52),at(.109),-W,7.64,W,cap,0x77766f);
 G.box(7,at(.116),at(.205),-.22,6.981,.22,cap+.12,0x53514a);
 for(const d of [-1,1]){
  G.box(7,at(.116),at(.134),.216*d,7.131,(W-.12)*d,7.18,0x63645c);
  G.box(7,at(.142),at(.196),.78*d,7.22,.91*d,7.39,0x706959)
 }
 G.box(7,at(.139),at(.28),-2.28,7.47,2.28,8.635,0x62635f);
 G.box(7,at(.279),at(.33),-2.23,7.514,2.23,8.579,0xb1b4af);
 G.box(7,at(.332),at(.356),-2.11,7.62,2.11,8.476,0x757978);
 panel(node,at(.371),0,8.04,4.132,.768,side,c=>{
  c.fillStyle='#b5b4aa';c.fillRect(0,0,512,512);c.scale(1,5.38);
  c.font='bold 80px serif';c.textAlign='center';
  c.fillStyle='#69605b';c.fillText('道 隧 山 歡 合',258,78,488);
  c.fillStyle='#97262b';c.fillText('道 隧 山 歡 合',256,75,488)
 },'合歡山隧道・東口陰刻匾額')
}
