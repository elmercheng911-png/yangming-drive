// Work in linear radiance, before Three converts to display sRGB.
// Compress the shoulder by luminance as well as by channel so the setting
// sun, sky and tail lamps retain hue without clipping white surfaces.
export const cinemaGLSL=`
vec3 cineLinear(vec3 col,vec2 uv,float z,vec3 ray){
 float roadMask=smoothstep(1.75,4.9,z);
 float weather=rain*(1.-night),warm=gold*(1.-night)*(1.-rain);
 vec2 gate=uv*2.-1.;
 float fall=dot(gate,gate);
 float glare=pow(max(0.,dot(ray,solar)),13.)*transmission;
 // A wide scatter lobe for bright window edges and the street LEDs.
 vec3 light=glow(uv,5.25)*.53+glow(uv,6.3)*.32+glow(uv,7.1)*.15;
 col+=light*(.014+night*.23+weather*.058+glare*.035);
 float yd=luma(col);
 // Keep a soft shadow toe. A damp road takes on the cooler sky, reflected
 // in the dielectric water layer before the film response.
 vec3 balance=mix(vec3(1.024,1.012,.998),vec3(.946,1.019,1.075),weather);
 balance=mix(balance,vec3(1.066,1.011,.958),warm);
 balance=mix(balance,vec3(1.12,1.026,.933),night);
 vec3 local=mix(vec3(.935,.975,1.026),vec3(1.045,1.01,.952),smoothstep(.02,.56,yd));
 col=max(col*balance*mix(vec3(1.),local,.66*roadMask),vec3(0.));
 float density=1.067+.035*weather-.125*night;
 col=mix(vec3(luma(col)),col,density);
 col*=mix(1.10,1.01,roadMask)+.39*night+.058*warm;
 // High frequency contrast limited to real scene detail; no halo at the
 // line between the glass and an opaque A-pillar or the dash.
 vec3 low=textureLod(colorT,uv,1.61).rgb;
 vec3 hi=textureLod(colorT,uv,0.).rgb;
 float detail=clamp((luma(hi)-luma(low))/(.043+luma(low)),-.32,.32);
 col*=1.+detail*(.103+.064*roadMask);
 // Preserve the HDR ratios through exposure. The helmet has its own meter.
 #ifdef RTX50_RIDE
 if(helmetPass<.5)col*=exp2(texture2D(roadEV,vec2(.5)).r);
 #endif
 float localMid=luma(low);
 float yMod=luma(col);
 float toe=smoothstep(.0,.045,yMod);
 float glowMid=(1.-smoothstep(.22,.83,localMid))*smoothstep(.007,.09,localMid);
 float lowLift=(1.-smoothstep(.018,.116,yMod));
 col*=mix(1.,.895+.155*toe+.08*glowMid,roadMask);
 col+=vec3(.0011,.0015,.002)*lowLift;
 col*=mix(vec3(1.),mix(vec3(.953,.989,1.036),vec3(1.044,1.014,.969),smoothstep(.055,.315,yMod)),(1.-weather*.62)*(1.-night));
 return max(col,vec3(0.));
}
vec3 cineProcess(vec3 col,vec2 uv,float z,vec3 ray){
 col=cineLinear(col,uv,z,ray);
 vec2 gate=uv*2.-1.;
 float fall=dot(gate,gate);
 // Smooth luminance rolloff preserves highlights in chrome and clouds.
 vec3 film=aces(col*.966);
 float Y=max(.0001,luma(col));
 float tone=aces(vec3(Y)).x;
 vec3 silver=col*(tone/Y);
 film=mix(film,silver,.267*(1.-smoothstep(.74,2.1,Y)));
 film=pow(max(film,vec3(0.)),vec3(1.044-.064*night));
 film=mix(film,film/(.985+.058*film),smoothstep(.65,1.65,Y));
 // Reduced corner falloff relative to the original helmet lens.
 film*=1.-.058*fall-.017*fall*fall;
 return max(vec3(.0006),film+vec3(.0011,.00142,.0018));
}
`;
