import {Float32BufferAttribute} from 'three';
// PHOTO2 z19, manually checked on tools/aerial_strips.py chainage plots.
// Distances on the uphill road follow the grade-inclusive navigation line.
// Gaps are intentional. Do not carry paint across mountain shadows or masking.
const centre=[
 [75,136],[149,171],[238,265],[443,530],[629,705],[748,778],[801,828],
 [846,881],[900,916],[922,974],[1013,1035],[1054,1060],[1110,1152],
 [1279,1314],[1321,1334],[1344,1361],[1435,1486],[1544,1554],
 [1820,1825],[1919,1933],[1951,1976],[1995,2015],[2030,2049],
 [2090,2111],[2146,2156],[2175,2186],[2237,2272],[2293,2303],[2428,2440],
 [2588,2596],[2620,2653],[2668,2724],[2729,2829],[2859,2931],[2946,2969],
 [2980,3010],[3034,3088],[3103,3116],[3150,3175],[3447,3463],
 [3576,4040],[4056,4215],[4234,4254],[4569,4598],[4672,4679],[4781,4807],
 [4838,4854],[4886,5052],[5074,5094],[5332,5339],[5392,5398],[5431,5438],
 [5710,5723],[5743,5843],[5928,5936],[5964,6080],[6232,6351]
];
// Pale margins visible on only one side of the road or without a centre stripe.
const left=[
 [74,139],[145,218],[239,314],[351,432],[438,531],[628,718],[741,776],
 [809,828],[847,878],[921,951],[963,975],[1013,1034],[1061,1066],
 [1110,1152],[1291,1315],[1321,1334],[1341,1364],[1440,1481],[1544,1556],
 [1560,1584],[1595,1655],[1921,1934],[1958,1972],[2003,2011],[2090,2114],
 [2142,2158],[2182,2200],[2240,2276],[2294,2305],[2333,2363],[2426,2441],
 [2593,2635],[2642,2654],[2682,2721],[2731,2821],[2855,2932],[2941,2971],
 [3000,3010],[3032,3091],[3104,3117],[3155,3174],[3444,3470],[3481,3488],
 [3524,3539],[3576,3635],[3638,4040],[4056,4255],[4515,4530],[4569,4600],
 [4671,4679],[4781,4806],[4834,4859],[4886,5085],[5102,5111],[5316,5343],
 [5373,5398],[5420,5440],[5700,5843],[5922,5937],[5963,6099],[6120,6148],
 [6237,6350]
];
const right=[
 [96,106],[110,140],[160,196],[222,260],[265,277],[438,530],[629,700],
 [744,774],[803,828],[848,977],[1010,1070],[1108,1159],[1201,1239],
 [1278,1311],[1321,1331],[1341,1357],[1374,1388],[1440,1489],[1540,1554],
 [1819,1840],[1918,1934],[1954,2036],[2048,2111],[2148,2159],[2175,2186],
 [2237,2275],[2293,2305],[2427,2446],[2589,2599],[2626,2653],[2662,2691],
 [2703,2719],[2743,2830],[2860,2871],[2941,3010],[3044,3085],[3152,3175],
 [3447,3453],[3576,3615],[3630,3674],[3725,3743],[3751,4040],[4056,4210],
 [4523,4541],[4569,4597],[4779,4804],[4838,4909],[4920,5052],[5391,5398],
 [5743,5842],[5961,6082],[6244,6353]
];
const seen=(intervals,d)=>+intervals.some(([a,b])=>a<=d&&d<=b);
const delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

export function addMarkings(road,geo){
 const route=geo.route,dist=[0],survey=[];
 for(let i=1;i<route.length;i++)dist.push(dist[i-1]+delta(route[i],route[i-1]));
 // Three asphalt vertices per cross-section. Project each onto the local
 // navigation segment instead of assuming the OSM chain starts at the car.
 let j=0;
 for(const [index,r] of geo.roads.entries()){
  let d=0;
  for(const [i,p] of r.points.entries()){
   if(index===0){
    if(i){const q=r.points[i-1];d+=Math.hypot(p[0]-q[0],p[2]-q[2])}
   }else{
    while(j+1<route.length&&delta(p,route[j+1])<delta(p,route[j]))j++;
    const a=route[Math.max(0,j-1)],b=route[Math.min(j+1,route.length-1)];
    d=dist[j]+(p[0]-route[j][0])*(b[0]-a[0])/delta(a,b)
             +(p[1]-route[j][1])*(b[1]-a[1])/delta(a,b)
             +(p[2]-route[j][2])*(b[2]-a[2])/delta(a,b);
   }
   const v=index===0?[d,0,0,0]:[d,seen(left,d),seen(centre,d),seen(right,d)];
   survey.push(...v,...v,...v);
  }
 }
 const geometry=road.geometry;
 if(geometry.attributes.position.count*4!==survey.length)throw Error('North road cross sections changed');
 geometry.setAttribute('survey',new Float32BufferAttribute(survey,4));
 const mat=road.material, compile=mat.onBeforeCompile;
 mat.customProgramCacheKey=()=>'PHOTO2-19-markings';
 mat.onBeforeCompile=function(shader,renderer){
  compile.call(this,shader,renderer);
  shader.vertexShader='attribute vec4 survey; varying vec4 vSurvey;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSurvey=survey;');
  shader.fragmentShader=`
   varying vec4 vSurvey;
   float stripe(float d,float h){
    float aa=max(.004,.62*fwidth(d));
    return (1.-smoothstep(h-aa,h+aa,abs(d)))*min(1.,h/aa);
   }
   float gridBox(vec2 p,vec2 halfSize){
    vec2 insideBox=halfSize-abs(p);
    float edge=min(insideBox.x,insideBox.y);
    vec2 diagonal=mod(vec2(p.x-p.y,p.x+p.y)+1.65,3.3)-1.65;
    return max(stripe(edge,.072),step(.0,edge)*max(stripe(diagonal.x,.081),stripe(diagonal.y,.081)));
   }
  `+shader.fragmentShader.replace('float paint=max(marks,yellow)',`
   float d=vSurvey.x;
   if(vLane.z< -1.5){
    float margin=mix(2.32,1.57,smoothstep(154.,180.,d));
    marks=max(stripe(vLane.x+margin,.068)*vSurvey.y,stripe(vLane.x-margin,.068)*vSurvey.w);
    float dash=stripe(mod(d+.4,3.)-1.5,.51)*stripe(vLane.x,.089)*vSurvey.z;
    yellow=max(dash,stripe(d-137.4,.1)*step(band,2.34));
   }else{
    // Primary highway chainage zero is ~79.5 m before the spawn.
    marks=stripe(d-166.6,.9)*step(band,3.35);
    yellow=stripe(vLane.x,.113)*float((d>4.&&d<61.4)||(d>75.4&&d<146.)||(d>154.6&&d<182.));
    yellow=max(yellow,gridBox(vec2(d-150.3,vLane.x),vec2(3.55,3.48)));
    if(d>183.7)yellow=max(yellow,gridBox(vec2(d-194.,vLane.x),vec2(10.1,3.48)));
   }
   float paint=max(marks,yellow)`)
   .replace('diffuseColor.rgb=mix(base,mix',`
    // Preserve the unobserved road beyond the surveyed area.
    if(vLane.z< -1.5)base*=mix(vec3(.43,.42,.44),vec3(1.),smoothstep(6360.,6400.,d));
    diffuseColor.rgb=mix(base,mix`)
   .replace('vec3(.91,.514,.039),yellow','mix(vec3(.91,.514,.039),vec3(.67,.545,.334),float(vLane.z< -1.5 && abs(d-137.4)>.2)),yellow');
 };
}
