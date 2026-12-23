// A hybrid laptop can acquire a touchscreen after the page was loaded.
// Once a real touch is seen, keep the same layout throughout the drive.
export let touch=false;
export function watchInput(){
  const root=document.documentElement;
  const override=new URLSearchParams(location.search).get('touch');
  if(override==='0'){root.setAttribute('data-no-touch','');return}
  const coarse=matchMedia('(pointer: coarse)');
  function enable(){
    if(touch)return;
    touch=true;
    root.setAttribute('data-touch','');
    dispatchEvent(new Event('zipper-touch'));
  }
  if(override==='1'||coarse.matches)enable();
  else{
    addEventListener('pointerdown',e=>{if(e.pointerType==='touch')enable()},{capture:true,passive:true});
    addEventListener('touchstart',enable,{once:true,capture:true,passive:true});
    coarse.addEventListener?.('change',e=>{if(e.matches)enable()});
  }
  document.addEventListener('contextmenu',e=>{if(touch&&e.target.closest?.('#game'))e.preventDefault()});
  for(const type of ['gesturestart','gesturechange','gestureend'])addEventListener(type,e=>{
    if(touch)e.preventDefault();
  },{passive:false});
}
export function progress(n){
  if(!touch)return;
  const bar=document.getElementById('load-progress');
  bar.style.setProperty('--progress',n+'%');
  bar.setAttribute('aria-valuenow',n);
}
