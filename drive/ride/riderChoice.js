// URL overrides are per ride. Only explicit menu choices save a new preference.
const KEY='yangming.rider';
const url=typeof location==='undefined'?null:new URL(location.href);
let preference;
try{preference=localStorage.getItem(KEY)}catch{}
export let female=(url?.searchParams.get('rider')||preference)==='female';
export function selectRider(value){
 if(value!=='male'&&value!=='female')return;
 female=value==='female';
 try{localStorage.setItem(KEY,value)}catch{}
 try{
  const u=new URL(location.href);u.searchParams.set('rider',value);
  history.replaceState(history.state,'',u.href);
 }catch{}
}
