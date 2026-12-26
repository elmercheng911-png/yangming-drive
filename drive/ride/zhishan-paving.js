// Street-level material for Zhishan Road, Wangxing Bridge and Fuxing
// Bridge. x measures crossfall distance and y is the original station.
// Coordinates are in metres, so a repair stays on the same carriageway
// through bends and is identical in the main, rear and reflection passes.
export const zhishanPaving = `
 float batchSeed(float i){
  vec3 t=fract(vec3(i)*vec3(.1031,.11369,.13787));
  t+=dot(t,t.zxy+23.53);
  return fract((t.x+t.z)*t.y);
 }
 float ironCover(vec2 p,vec2 px,out float value){
  float r=length(p),w=max(.002,dot(abs(p),px)/max(r,.001));
  float lip=stripe(r-.329,.016,w);
  float rim=stripe(r-.302,.006,w);
  float rings=stripe(abs(r-.114)-.022,.0045,w);
  float keyhole=stripe(abs(p.x)-.249,.015,px.x)*stripe(p.y,.038,px.y);
  // Cast crosshatching, limited to spatial frequencies the pixel can resolve.
  vec2 q=abs(mod(vec2(p.x+p.y,p.y-p.x)+.021,.042)-.021);
  float pattern=stripe(min(q.x,q.y),.005,px.x+px.y);
  float web=smoothstep(.127,.143,r)*(1.-smoothstep(.269,.281,r));
  value=.065+.052*pattern*web+.049*rim+.054*rings-.056*lip-.041*keyhole;
  return stripe(r,.348,w);
 }
 void boulevard(vec2 road,vec2 pixel,float edge,float clearCurb,vec3 grit0,vec3 age,
   vec3 fine,vec3 coarse,inout vec3 base,inout float paint,inout float tyres,
   inout float puddle,inout float gloss){
  float x=road.x,s=road.y,px=pixel.x,py=pixel.y;
  float influence=1.-smoothstep(2230.,2310.,s);
  float nearby=1.-smoothstep(.036,.17,max(px,py));
  float micro=grit0.r-.5;
  vec3 chips=texture2D(grit,road*.419).rgb;
  vec3 flecks=texture2D(grit,road*vec2(.156,.108)+.23).rgb;
  vec3 streaks=texture2D(grit,road*vec2(.41,.034)).rgb;
  // Track the actual lane centres where parking narrows the westbound lanes.
  float parking=smoothstep(592.,625.,s)*(1.-smoothstep(754.,780.,s));
  float triple=smoothstep(772.,805.,s)*(1.-smoothstep(1984.,2021.,s));
  float laneWidth=mix(3.65,3.41,parking);
  laneWidth=mix(laneWidth,3.36,smoothstep(1993.,2049.,s));
  float wander=.059*sin(s*.137)+.069*(streaks.g-.5);
  float lane=(x+1.046*parking+wander)/laneWidth+.5*triple;
  float along=(fract(lane)-.5)*laneWidth;
  float track=abs(abs(along)-.776);
  float rub=1.-smoothstep(.055,.467,track+.085*(streaks.b-.5));
  float tyre=mix(rub,0.,parking*smoothstep(2.48,2.74,x));
  tyres=mix(tyres,tyre,influence);
  // Old sun-bleached aggregate against recent, darker asphalt lifts.
  // Unequal run lengths prevent pairs of parallel lanes changing together.
  float passX=x+.031*(chips.b-.5)+.069*(flecks.g-.5)+.031*sin(.25*s);
  float lift=floor((passX+.24+parking)/laneWidth+.5*triple);
  float run=68.+42.*batchSeed(lift+7.);
  float passY=s+.083*x+.062*(chips.g-.5)+31.*lift;
  float job=floor(passY/run);
  float old=batchSeed(job+lift*17.6);
  float warm=smoothstep(.16,.89,old);
  float edgeX=abs(fract((passX+.24+parking)/laneWidth+.5*triple+.5)-.5)*laneWidth;
  float edgeY=abs(fract(passY/run+.5)-.5)*run;
  float seam=max(stripe(edgeX,.017,px),stripe(edgeY,.029,py+.083*px));
  float runoff=(.53+.47*age.g)*(1.-smoothstep(.06,.38,edgeX));
  float aggregate=clamp(.58*fine.r+.42*coarse.g,.022,.30);
  float stones=1.+2.26*(aggregate-.115)+.34*micro+.17*(chips.r-.5);
  float tint=mix(.061,.112,warm)*(.87+.15*age.g+.11*flecks.g);
  vec3 surface=mix(vec3(.942,.979,1.032),vec3(1.057,1.,.921),warm)*stones*tint;
  surface*=1.-.125*tyre-.071*runoff-.042*(streaks.b-.5);
  surface*=1.-seam*(.19+.33*chips.b);
  // Utility digs are staggered by station and have unequal rectangular
  // asphalt cuts, hewn edges and darker bitumen sealing the saw kerf.
  float cell=floor((s+4.)/31.);
  float a=batchSeed(cell+2.41),b=batchSeed(cell+5.73),c=batchSeed(cell+3.2);
  vec2 delta=vec2(x-(b-.5)*5.09,mod(s+4.,31.)-9.-a*12.);
  vec2 extent=vec2(.29+.89*a,.62+3.19*c);
  delta.y+=delta.x*(.21*b-.096);
  vec2 margin=abs(delta)-extent+(.038*(chips.bg-.5)+.016*micro);
  float repairSDF=max(margin.x,margin.y);
  float aa=margin.x>margin.y?px:py+.11*px;
  float repairs=smoothstep(.075,.29,c);
  float inset=(1.-smoothstep(-aa,aa,repairSDF))*repairs;
  float cut=stripe(repairSDF,.018,aa)*repairs;
  vec3 fillColor=mix(vec3(.036,.039,.042),vec3(.083,.081,.079),b);
  surface=mix(surface,fillColor*stones*(.85+.25*chips.g),inset*.84);
  surface*=1.-.54*cut;
  // Crack seal beside the wheel track, with broken diagonal branches.
  // Coarse distortion spans decimetres. Fine breakup is pixel-filtered.
  float scar=along-1.16+.33*(flecks.g-.5)+.14*(chips.b-.5)+.023*micro;
  float seal=stripe(scar,.013,px+.36*py)*smoothstep(.42,.75,age.b);
  float spur=stripe(delta.y-.64*delta.x+.74*(flecks.b-.5)+.16*(chips.b-.5),.012,py+px*.73);
  seal=max(seal,spur*smoothstep(.33,.61,flecks.g)*smoothstep(.18,.38,abs(scar)));
  surface*=1.-.69*seal;
  // Dirt trapped along kerbs and short gaps between slotted drain covers.
  float gutter=(1.-smoothstep(.238-px,.246+px,edge))*clearCurb;
  float gritEdge=(1.-smoothstep(.06,.49+.16*chips.g,edge))*clearCurb;
  surface=mix(surface,surface*vec3(.78,.701,.586),gritEdge);
  float throat=mod(s+14.3*sign(x),24.72)-12.36;
  float drain=stripe(throat,.373,py)*stripe(edge-.113,.105,px);
  float slot=stripe(mod(throat+.036,.072)-.036,.019,py)*stripe(edge-.113,.074,px);
  float channel=.147*(.74+.52*grit0.r)-.055*stripe(edge-.207,.011,px);
  channel=mix(channel,.071-.061*slot,drain);
  surface=mix(surface,vec3(1.,.973,.902)*channel,gutter*.92);
  // Remove topcoat in irregular flecks and polish paint in tyre paths.
  float chip=smoothstep(.46,.78,.54*chips.b+.29*grit0.r+.17*flecks.g);
  float loss=clamp(.032+.059*warm+.038*tyre+chip*(.18+.33*tyre)+.42*seal+.22*cut,0.,.9);
  paint*=1.-influence*loss;
  // Expansion joints at the actual bridge abutments, two steel strips
  // surrounding the compressed seal instead of a repeated road pattern.
  float joint=min(min(abs(s-1288.98),abs(s-1372.69)),min(abs(s-2053.09),abs(s-2166.49)));
  float bridge=stripe(joint,.139,py)*nearby;
  float cover=0.;
  if(nearby>0.){
   float bridgeTone=.089+.11*stripe(joint-.074,.012,py)-.075*stripe(joint,.047,py);
   surface=mix(surface,vec3(bridgeTone)*(.76+.47*grit0.r),bridge);
   float coverID=floor((s+16.)/83.);
   float coverX=mix(-1.47,1.33,step(.44,batchSeed(coverID)));
   vec2 radial=vec2(x-coverX,mod(s+16.,83.)-30.-batchSeed(coverID+1.)*28.);
   float radius=length(radial);
   if(radius<.63&&s<2040.){
    float iron;
    cover=ironCover(radial,pixel,iron)*nearby;
    surface*=1.-.36*stripe(radius-.372+.042*(chips.b-.5),.047,max(px,py));
    surface=mix(surface,vec3(1.041,1.,.938)*iron,cover);
   }
   paint*=1.-max(cover,bridge)*influence;
  }
  float fresh=max(inset*.52,1.-warm);
  gloss=influence*clamp(.049*fresh+.058*tyre+.11*seal+.24*cover+.17*bridge+.037*paint,0.,.34);
  puddle=clamp(puddle+influence*wet*(.19*tyre+.24*gritEdge+.29*runoff-.094*inset),0.,1.);
  base=mix(base,surface,influence);
 }
`;
