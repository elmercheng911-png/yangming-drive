// Lens coordinates are fixed to the sensor. Return a UV displacement and
// a signed highlight in linear light, before exposure and tone mapping.
export const helmetWater=`
vec3 hwSeed(vec3 cell){
 vec3 s=fract(cell*vec3(.1031,.1030,.0973));
 s+=dot(s,s.yxz+33.33);
 return fract((s.xxy+s.yxx)*s.zyx);
}
vec3 hwDrop(vec2 p,float water,float t,float air,float density,float drag){
 // A tall cell gives a heavy bead room to slip without crossing a seam.
 float height=1.+drag;
 vec2 grid=p*vec2(density,density/height)+vec2(12.73,9.34);
 vec2 id=floor(grid);
 vec3 seed=hwSeed(vec3(id,density));
 // Only the coefficient of slip varies with speed. Multiplying time by
 // instantaneous speed would teleport every bead under acceleration.
 float life=t*(.16+.18*seed.x+.13*drag)+seed.y;
 vec3 fresh=hwSeed(vec3(id+31.,floor(life)+.39));
 float age=fract(life);
 float strength=smoothstep(fresh.z*.88,fresh.z*.88+.12,water);
 if(strength<=0.)return vec3(0.);
 strength*=smoothstep(0.,.11,age)*(1.-smoothstep(.69,1.,age));
 vec2 center=vec2(.5)+(fresh.xy-.5)*mix(vec2(.74),vec2(.55,.14),drag);
 float slip=drag*smoothstep(.22,.98,age)*(.42+.58*seed.z);
 // Gravity draws large drops down. Air spilling around the helmet sweeps
 // them upwards and towards the nearest side of the lens.
 float side=clamp((id.x-12.73)*.34,-1.,1.);
 vec2 flow=vec2(.114*side*air,air*.487-.287);
 center+=flow*slip;
 vec2 d=(fract(grid)-center)*vec2(1.,height);
 float radius=(.027+.053*seed.z*seed.z)*(.69+.31*smoothstep(0.,.33,age));
 if(max(abs(d.x),abs(d.y))>.15)return vec3(0.);
 vec2 n=d/radius;
 n.x-=n.y*(.16-seed.x*.32+side*air*.12*drag);
 n.y*=1.-.36*slip;
 // Slightly narrow the tail, leaving more water at the leading end.
 n.x*=1.+clamp(-n.y*flow.y*slip,-.15,.24);
 float r2=dot(n,n);
 if(r2>=1.14)return vec3(0.);
 float edge=1.-smoothstep(.48,1.14,r2);
 vec2 shift=-d*(1.55+1.07*r2)*edge/density;
 // Soft sky reflection, dark rim and the short bright caustic below it.
 float arc=smoothstep(.35,.62,r2)*(1.-smoothstep(.62,.94,r2));
 float glint=max(0.,dot(n,vec2(-.45,.89)));
 float lit=arc*(.142*glint*glint+.064*max(0.,-n.y)-.019);
 return vec3(shift,lit)*strength;
}
vec3 lensWater(vec2 uv,float aspect,float intensity,float time,float kmh){
 vec2 p=(uv-vec2(.5,.54))*vec2(aspect,1.);
 float rim=smoothstep(.16,.56,length(p*vec2(.88,1.25)));
 float water=intensity*(.085+.41*rim);
 float air=smoothstep(5.,97.,kmh);
 vec3 drops=hwDrop(p,water,time,air,27.,0.)+
            hwDrop(p,water,time,air,9.5,1.);
 drops.x/=aspect;
 return drops*(.29+.71*rim)*smoothstep(.025,.20,intensity);
}
`;
