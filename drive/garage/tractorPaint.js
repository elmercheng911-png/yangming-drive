// Hand-tuned sRGB paint samples, not colour-matched factory paint codes.
// Both the turntable and the road use one cab material and shared coat.
export const finishes=[
 ['wine','深酒紅','#86152b',.47,.236], ['ice','珍珠白','#e4e5e2',.235,.24],
 ['ocean','峽灣藍','#164c92',.56,.222], ['pine','松針綠','#14564c',.52,.25],
 ['amber','琥珀橙','#db6819',.44,.244], ['steel','鈦銀灰','#88919a',.69,.265],
 ['ink','曜石黑','#20232c',.47,.221], ['fire','競速紅','#ce2429',.26,.235],['marine','深海藍金屬','#10345f',.56,.222],['platinum','銀灰金屬','#98a3ae',.695,.235],['orange','烈焰橙','#ff6510',.43,.222]
];
const key=id=>id==='scania'?'yangming.770s.finish.v1':'yangming.'+id+'.finish.v1';
function sample(code){
 const fixed=finishes.find(f=>f[0]===code);
 if(fixed)return fixed;
 if(typeof code==='string'&&/^#?[0-9a-f]{6}$/i.test(code)){
   const hex=code.slice(-6).toLowerCase();
   return [hex,'自訂色','#'+hex,.415,.24];
 }
 return null;
}
function chosen(id){
 const fallback=finishes[id==='fh16'?8:id==='actros'?9:id==='m5'?8:id==='revuelto'?10:id==='e250'||id==='phantom'?6:0];
 const url=sample(new URLSearchParams(location.search).get('paint'));
 if(url&&new URLSearchParams(location.search).get('vehicle')===id)return url;
 try{return sample(localStorage.getItem(key(id)))||fallback}catch{return fallback}
}
const saved=new Map(['e250','m5','phantom','revuelto','fh16','actros','scania'].map(id=>[id,chosen(id)]));
export function finishMaterial(paint,id='scania'){
 const last=saved.get(id);
 let current;
 function apply(code){
  const f=sample(code)||last;
  if(current===f[0])return;
  current=f[0];paint.color.set(f[2]);paint.metalness=f[3];paint.roughness=f[4];
  paint.clearcoat=.95;paint.clearcoatRoughness=.115;
  for(const {material,factor} of paint.userData.shades||[]){
   material.color.copy(paint.color).multiplyScalar(factor);
  }
 }
 apply(last[0]);
 return {apply,get value(){return current}};
}
export function colourStudio(car,state){
 const panel=document.getElementById('truckPaint'),list=panel.querySelector('.finish-row'),
   custom=panel.querySelector('input'),name=panel.querySelector('output');
 let active='scania',last=saved.get(active),selection=last,previewing=false;
 const buttons=finishes.map(([code,title,hex])=>{
  const b=document.createElement('button');
  b.type='button';b.style.setProperty('--enamel',hex);
  b.title=title;b.setAttribute('aria-label',title);
  b.onclick=()=>select(code);list.insertBefore(b,custom.parentElement);
  return b;
 });
 function show(id){
  if(previewing&&id!==active)close(false);
  panel.hidden=!saved.has(id);
  if(!panel.hidden){active=id;last=saved.get(id)}
  if(!panel.hidden){
   if(!previewing)selection=last;
   previewing=true;
   select(selection[0]);
  }
 }
 function select(code){
  selection=sample(code)||last;
  car.preview(active).finish.apply(selection[0]);state.redraw=true;
  const adding=selection[1]==='自訂色';
  for(let i=0;i<buttons.length;i++)buttons[i].setAttribute('aria-pressed',selection[0]===finishes[i][0]);
  custom.parentElement.classList.toggle('activeHex',adding);
  name.textContent=adding?selection[2].toUpperCase():selection[1];
  if(document.activeElement!==custom)custom.value=selection[2];
 }
 function close(commit=false){
  if(!previewing)return;
  previewing=false;
  if(commit){
   last=selection;saved.set(active,last);
   try{localStorage.setItem(key(active),last[0])}catch{}
   // If this was a shared colour preview, keep reloads and region changes
   // consistent with the colour that was just explicitly accepted.
   const link=new URL(location.href);
   if(link.searchParams.has('paint')){
    link.searchParams.set('paint',last[0]);history.replaceState(history.state,'',link);
   }
  }else car.preview(active).finish.apply(last[0]);
 }
 custom.oninput=custom.onchange=()=>select(custom.value);
 return {show,close};
}