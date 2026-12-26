// Decide before constructing the world. The quality menu is created much later.
const params=new URLSearchParams(location.search);
export const mobile=params.get('mobile')==='1'||matchMedia('(pointer:coarse)').matches||
 /iPhone|iPod|iPad|Android/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const smallAssets=true; // enabled by publish_web.py after producing downsized files
export const texturePath=path=>window.driveAsset?window.driveAsset(path):mobile&&smallAssets?'mobile/'+path:path==='macao/sky.jpg'&&document.documentElement.hasAttribute('data-rtx-route')?'grove/sky.jpg':path;
