import {touch} from './device.js';

// Bound the cost of the multisampled HDR target on dense desktop and
// laptop displays. These settings affect the 3D view only. The HUD stays
// at browser resolution and the photo printer sets its own output size.
const caps={auto:2304000,high:4147200,fast:921600};
const steps=[1,.875,.75,.625,.55];
const key='zipper.quality.v1';
export function scaleFor(w,h,dpr,mode='auto',step=0,limit=16384){
  if(mode==='phone'){
    const ceiling=Math.min(dpr,1.25,limit/Math.max(w,h),Math.sqrt(480000/(w*h)));
    return Math.max(Math.min(ceiling,Math.sqrt(252000/(w*h))),ceiling*steps[step]);
  }
  const top=Math.min(dpr,1.5,limit/Math.max(w,h),Math.sqrt(caps[mode]/(w*h)));
  const bottom=Math.min(top,Math.sqrt(635000/(w*h)));
  return Math.max(bottom,top*(mode==='auto'?steps[step]:1));
}

// Measure delivered frames over whole intervals. One expensive shader
// compile, a background tab or a still photograph cannot set the scale.
// Recovery is deliberately slower to avoid changing it on every cut.
export function adaptiveScale(){
  let level=0,start=0,previous=0,count=0,headroom=0,rest=0;
  function clear(){
    start=previous=count=headroom=0;
  }
  function sample(ms,active){
    if(!active||ms-previous>650||ms<=previous){
      clear();previous=ms;return false;
    }
    previous=ms;
    if(!start){start=ms;return false;}
    count++;
    const elapsed=ms-start;
    if(elapsed<2450||count<18)return false;
    const fps=1000*count/elapsed;
    start=ms;count=0;
    if(fps<48){
      headroom=0;
      if(level+1<steps.length){
        level++;
        rest=ms+17500;
        return true;
      }
    }
    if(fps>=57&&level>0&&ms>=rest)headroom+=elapsed;
    else headroom=0;
    if(headroom>=12250){
      level--;headroom=0;rest=ms+5200;
      return true;
    }
    return false;
  }
  return {sample,reset(){clear();rest=level=0;},get level(){return level;}};
}
export function displayScale(renderer,camera,redraw,sceneSize){
  const menu=document.getElementById('quality');
  const note=document.getElementById('quality-size');
  const gl=renderer.getContext();
  const maxSide=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const auto=adaptiveScale();
  try{
    const stored=localStorage.getItem(key);
    if(Object.hasOwn(caps,stored))menu.value=stored;
  }catch{}
  function fit(){
    const w=Math.max(1,touch?renderer.domElement.clientWidth:innerWidth);
    const h=Math.max(1,touch?renderer.domElement.clientHeight:innerHeight);
    const ratio=scaleFor(w,h,devicePixelRatio,touch?'phone':menu.value,auto.level,maxSide);
    const x=Math.floor(w*ratio),y=Math.floor(h*ratio);
    // Reallocating a live WebKit canvas can present a cleared frame. Keep
    // the canvas stable between rotations. Scale only the offscreen scene
    // and composite the color pass at the capped display resolution.
    const display=touch?scaleFor(w,h,devicePixelRatio,'phone',0,maxSide):ratio;
    sceneSize?.(x,y);
    if(renderer.domElement.width!==Math.floor(w*display)||renderer.domElement.height!==Math.floor(h*display)||renderer.getPixelRatio()!==display)
      renderer.setDrawingBufferSize(w,h,display);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    note.textContent=x+' × '+y;
  }
  menu.onchange=()=>{
    try{localStorage.setItem(key,menu.value)}catch{}
    auto.reset();fit();redraw();
  };
  function resize(){auto.reset();fit();}
  function frame(ms,q){
    if((touch||menu.value==='auto')&&auto.sample(ms,!q.photo&&!q.paused&&q.mode!=='title'&&!q.result&&!document.hidden))fit();
  }
  return {resize,frame,fit};
}
