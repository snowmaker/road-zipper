import * as T from 'three';
import {clamp} from './road.js';
import {icon,skyOptions} from './icons.js';

const $=id=>document.getElementById(id);
const V=T.Vector3;
function slider(id,name,min,max,step='1'){
  return '<label for="opt-'+id+'">'+name+'<output id="out-'+id+'"></output>'+
   '<input type="range" id="opt-'+id+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
}
const signed=n=>(n>0?'+':'')+n;
const frames=[
  ['Full',0,'Match the window'],
  ['16:9',16/9,'Landscape · 1920 × 1080'],
  ['1:1',1,'Square · 1920 × 1920'],
  ['9:16',9/16,'Portrait · 1080 × 1920']
];
const axes={
  lens:[12,96,v=>Math.round(v)+'°'],
  iris:[0,100,v=>Math.round(v)+'%'],
  ev:[-1.5,1.5,v=>signed(v.toFixed(1))+' EV',.1],
  tint:[-100,100,v=>signed(v)]
};
function setup(){
  const root=$('studio');
  root.innerHTML=`
    <div id="thirds" hidden></div>
    <div id="reticle" hidden></div>
    <div id="photo-top">
      <button class="plate" id="end-photo" title="Return to Zen (Esc)">${icon('back')}Back to Zen</button>
      <button class="plate" id="save-photo" title="Save a PNG (Enter)">${icon('download')}<span>Save photo</span></button>
    </div>
    <div class="plate" id="photo-pad">
      <button id="rotate-scene" title="Orbit the subject" aria-pressed="true">${icon('orbit')}Orbit</button>
      <button id="pan-scene" title="Pan or use the right mouse button" aria-pressed="false">${icon('move')}Pan</button>
      <button id="guide-toggle" title="Show thirds" aria-label="Composition grid" aria-pressed="false">${icon('grid')}</button>
      <button id="clear-photo" aria-label="Hide controls" title="Hide controls (U)">${icon('eye')}</button>
    </div>
    <span id="photo-help">Drag to move · Scroll to zoom · Click to focus</span>
    <div id="photo-tools">
      <button class="plate" id="lens-toggle" aria-controls="lens-settings" aria-expanded="true">
        ${icon('sliders')}Lens & light ${icon('down')}
      </button>
      <section class="plate" id="lens-settings">
        <div class="lens-row"><b>Photo mode</b><button id="lens-reset" title="Restore original angle and settings">${icon('reset')}Reset</button></div>
        <div id="photo-shape" role="group" aria-label="Photo proportions" title="Change frame (C)">
          ${frames.map(([text,,label],i)=>'<button data-shape="'+i+'" title="'+label+'" aria-label="'+label+'">'+text+'</button>').join('')}
        </div>
        ${slider('lens','Field of view',...axes.lens.slice(0,2))}
        ${slider('iris','Depth blur',...axes.iris.slice(0,2))}
        ${slider('ev','Exposure',-1.5,1.5,.1)}
        ${slider('tint','Warmth',-100,100)}
        <div class="lens-row" id="meter">${icon('focus')}Focus <output id="distance"></output></div>
        <div id="photo-skies">${Object.entries(skyOptions).map(([key,[glyph,name]])=>
          '<button data-sky="'+key+'" title="'+name+'" aria-label="'+name+'">'+icon(glyph)+'</button>').join('')}
        </div>
      </section>
    </div>
    <div id="photo-toast" class="plate" role="status" hidden></div>`;
  return root;
}

export function createPhoto({camera,canvas,renderer,film,landscape,redraw,end,weather,sound,resize}){
  const root=setup(),sphere=new T.Spherical();
  const pivot=new V(),focus=new V(),offset=new V(),tmp=new V();
  const down=new Map(),xy=new T.Vector2(),prev=new T.Vector2();
  const values={lens:42,iris:0,ev:0,tint:0};
  let state=null,saved=null,pan=false,exporting=false,pending=false,large=false,returning=false;
  let frame=0,width=1,height=1;
  let toastId,focusId;
  function toast(label){
    const node=$('photo-toast');
    clearTimeout(toastId);
    node.hidden=false;node.textContent=label;
    toastId=setTimeout(()=>node.hidden=true,2350);
  }
  function field(key,v){
    const [min,max,label]=axes[key];
    const input=$('opt-'+key);
    const x=values[key]=clamp(v,min,max);
    input.value=x;
    input.style.setProperty('--amount',100*(x-min)/(max-min)+'%');
    $('out-'+key).value=label(x);
    redraw();
  }
  function sky(){
    for(const button of document.querySelectorAll('[data-sky]'))
      button.setAttribute('aria-pressed',button.dataset.sky===state.weather);
  }
  function setPan(v){
    pan=v;
    $('rotate-scene').setAttribute('aria-pressed',String(!pan));
    $('pan-scene').setAttribute('aria-pressed',String(pan));
    canvas.style.cursor=pan?'move':'grab';
  }
  function grid(v){
    $('thirds').hidden=!v;
    $('guide-toggle').setAttribute('aria-pressed',v);
  }
  function panel(open){
    $('lens-settings').hidden=!open;
    $('lens-toggle').setAttribute('aria-expanded',open);
  }
  function clean(enabled){
    root.dataset.clean=String(enabled);
    canvas.style.cursor=enabled?'none':pan?'move':'grab';
  }
  function format(index,match=true){
    const aspect=frames[index][1]||Math.max(1,innerWidth)/Math.max(1,innerHeight);
    // Hold the short edge of the shot when turning a landscape camera
    // upright. This keeps a full cab in frame on the first portrait.
    const ratio=Math.min(1,width/height)/Math.min(1,aspect);
    const fov=match?360/Math.PI*Math.atan(Math.tan(values.lens*Math.PI/360)*ratio):saved.fov;
    const range=$('opt-lens');
    range.min=axes.lens[0]=Math.min(12,Math.floor(fov));
    range.max=axes.lens[1]=Math.max(96,Math.ceil(fov));
    field('lens',fov);
    frame=index;
    for(const button of $('photo-shape').children)
      button.setAttribute('aria-pressed',Number(button.dataset.shape)===frame);
    fitBounds();
  }
  function fitBounds(){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
    const aspect=frames[frame][1]||w/h;
    width=Math.max(1,Math.min(w,h*aspect));
    height=Math.max(1,Math.min(h,w/aspect));
    for(const el of [canvas,$('thirds')]){
      el.style.width=frame?width+'px':'';
      el.style.height=frame?height+'px':'';
    }
    camera.aspect=aspect;
  }
  function reset(){
    pivot.copy(saved.target);focus.copy(pivot);
    sphere.setFromVector3(offset.subVectors(saved.eye,pivot));
    if(saved.optics)focus.sub(saved.eye).setLength(saved.optics.distance).add(saved.eye);
    format(0,false);field('iris',(saved.optics?.iris||0)/.000201);
    field('ev',saved.optics?.ev||0);field('tint',(saved.optics?.tint||0)*100);
    weather(saved.weather);sky();setPan(false);
    $('reticle').hidden=true;
  }
  function open(q,target){
    const optics=q.optics;
    state=q;state.photo=true;
    state.optics={ev:0,distance:12,iris:0,tint:0};
    saved={optics,eye:camera.position.clone(),target:target.clone(),weather:state.weather,fov:camera.fov,near:camera.near};
    root.hidden=false;
    $('photo-toast').hidden=true;
    panel(innerWidth>816&&innerHeight>530);
    grid(false);clean(false);reset();
    document.activeElement?.blur();
  }
  function close(){
    if(!state)return;
    state.photo=false;state.optics=saved.optics||null;
    state=null;saved=null;pending=false;returning=false;
    saveButton();
    root.hidden=true;canvas.style.cursor='';
    down.clear();
    clearTimeout(focusId);clearTimeout(toastId);
    document.activeElement?.blur();
    canvas.style.width=canvas.style.height='';
    large=false;resize();
    redraw();
  }
  function leave(){
    if(pending)returning=true;
    else end();
  }
  function toggleClean(){clean(root.dataset.clean!=='true');}
  function saveButton(){
    const saving=exporting||pending;
    $('save-photo').disabled=saving;
    $('save-photo').querySelector('span').textContent=saving?'Saving…':'Save photo';
  }
  function save(){
    if(!state||pending||exporting)return;
    pending=true;
    saveButton();
    redraw();
  }
  function captured(){
    if(!pending||!state)return;
    pending=false;exporting=true;
    const name='ZIPPER-'+state.cam.replace(/ /g,'-')+'-'+new Date().toISOString().slice(0,19).replace(/[T:]/g,'-')+'.png';
    const size=canvas.width+' × '+canvas.height;
    const session=saved;
    canvas.toBlob(blob=>{
      exporting=false;
      saveButton();
      if(!blob){if(saved===session)toast('Couldn’t save the photo. Try again.');return;}
      const file=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.download=name;a.href=file;
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(file),30000);
      if(saved===session){sound();toast('Photo ready · '+size+' PNG');}
    },'image/png');
    // Escape between the shutter press and this frame should still
    // deliver a picture. The encoder now has its own copy of the pixels.
    if(returning)queueMicrotask(()=>{if(saved===session)end()});
  }
  function update(){
    if(!state)return;
    if(large&&!pending){large=false;resize();}
    fitBounds();
    if(pending){
      // Render the original composition at full size, independently of
      // display scaling. Only the canvas is downloaded, never the controls.
      const factor=1920/Math.max(width,height);
      renderer.setDrawingBufferSize(Math.max(1,Math.round(width*factor)),Math.max(1,Math.round(height*factor)),1);
      large=true;
    }else{
      const ratio=renderer.getPixelRatio();
      if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio))
        renderer.setDrawingBufferSize(width,height,ratio);
    }
    offset.setFromSpherical(sphere);
    camera.position.copy(pivot).add(offset);
    const {x,z}=camera.position;
    const ground=Math.max(.17,landscape.heightAt(x,z)+.19);
    if(Number.isFinite(ground))camera.position.y=Math.max(camera.position.y,ground);
    camera.near=Math.min(saved.near,clamp(sphere.radius*.017,.012,.12));
    camera.fov=values.lens;
    camera.lookAt(pivot);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const depth=-tmp.copy(focus).applyMatrix4(camera.matrixWorldInverse).z;
    const distance=depth>.01?depth:sphere.radius;
    Object.assign(state.optics,{ev:values.ev,iris:values.iris*.000201,tint:values.tint*.01,distance});
    $('distance').value=distance>=1000?(distance/1000).toFixed(1)+' km':distance.toFixed(distance>100?0:2)+' m';
  }
  function aim(x,y,recenter=false){
    const rect=canvas.getBoundingClientRect();
    const u=(x-rect.left)/rect.width,v=1-(y-rect.top)/rect.height;
    const depth=film.depthAt(u,v);
    if(!Number.isFinite(depth)||depth<.008)return;
    const e=camera.projectionMatrix.elements;
    focus.set((2*u-1)*depth/e[0],(2*v-1)*depth/e[5],-depth).applyMatrix4(camera.matrixWorld);
    if(recenter&&depth<4000){
      pivot.copy(focus);
      sphere.setFromVector3(offset.subVectors(camera.position,pivot));
    }
    if(!values.iris)field('iris',31);
    const target=$('reticle');
    target.hidden=false;target.style.left=x+'px';target.style.top=y+'px';
    clearTimeout(focusId);focusId=setTimeout(()=>target.hidden=true,870);
    redraw();
  }
  function move(dx,dy,translate=pan){
    if(translate) {
      const m=2*sphere.radius*Math.tan(values.lens*Math.PI/360)/height;
      tmp.set(-dx*m,dy*m,0).applyQuaternion(camera.quaternion);
      pivot.add(tmp);focus.add(tmp);
    } else{
      sphere.theta-=dx*Math.PI*1.13/width;
      sphere.phi=clamp(sphere.phi-dy*Math.PI/height,.013,Math.PI-.013);
    }
    redraw();
  }
  function dolly(scale){
    sphere.radius=clamp(sphere.radius*scale,.112,4750);
    redraw();
  }
  function key(event){
    const k=event.code;
    if(!state||event.repeat&&['Escape','KeyP','KeyU','Enter'].includes(k))return;
    if((event.target?.matches?.('button')&&['Enter','Space'].includes(k))||
       (event.target?.matches?.('input')&&k.startsWith('Arrow')))return;
    if(k==='Escape'||k==='KeyP')leave();
    else if(k==='Enter')save();
    else if(k==='KeyU'||k==='Space')toggleClean();
    else if(k==='KeyR')reset();
    else if(k==='KeyC'&&!event.repeat)format((frame+1)%frames.length);
    else if(k==='KeyG')grid($('thirds').hidden);
    else if(k==='Equal'||k==='NumpadAdd')dolly(.93);
    else if(k==='Minus'||k==='NumpadSubtract')dolly(1.076);
    else if(k==='ArrowRight'||k==='KeyD')move(-18,0,k==='KeyD');
    else if(k==='ArrowLeft'||k==='KeyA')move(18,0,k==='KeyA');
    else if(k==='ArrowUp'||k==='KeyW')move(0,18,k==='KeyW');
    else if(k==='ArrowDown'||k==='KeyS')move(0,-18,k==='KeyS');
    else return;
    event.preventDefault();
  }
  function pair(){
    const [a,b]=down.values();
    xy.set((a.x+b.x)*.5,(a.y+b.y)*.5);
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  let separation=0;
  canvas.addEventListener('pointerdown',e=>{
    if(!state)return;
    if(root.dataset.clean==='true'){clean(false);return;}
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    const {clientX:x,clientY:y}=e;
    down.set(e.pointerId,{x,y,originX:x,originY:y,drag:false,translate:e.button===2||e.shiftKey||pan});
    if(down.size===2){for(const v of down.values())v.drag=true;separation=pair();prev.copy(xy);}
    canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('pointermove',e=>{
    if(!state)return;
    const d=down.get(e.pointerId);if(!d)return;
    const {clientX:x,clientY:y}=e;
    const dx=x-d.x,dy=y-d.y;
    d.x=x;d.y=y;
    d.drag||=Math.hypot(x-d.originX,y-d.originY)>3.4;
    if(down.size===2){
      const dist=pair();
      if(dist>4&&separation>4)dolly(separation/dist);
      move(xy.x-prev.x,xy.y-prev.y,true);
      separation=dist;prev.copy(xy);
    }else if(d.drag)move(dx,dy,d.translate);
  });
  function release(e){
    const d=down.get(e.pointerId);if(!d||!state)return;
    down.delete(e.pointerId);
    if(!d.drag&&e.type==='pointerup'&&e.button===0)aim(e.clientX,e.clientY);
    setPan(pan);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release);
  canvas.addEventListener('dblclick',e=>{if(state)aim(e.clientX,e.clientY,true)});
  canvas.addEventListener('contextmenu',e=>{if(state)e.preventDefault()});
  canvas.addEventListener('wheel',e=>{
    if(!state)return;
    e.preventDefault();
    dolly(Math.exp(clamp(e.deltaY*(e.deltaMode?.037:.0012),-.31,.31)));
  },{passive:false});
  for(const k of Object.keys(axes))$('opt-'+k).oninput=e=>field(k,+e.target.value);
  $('photo-skies').onclick=e=>{
    const x=e.target.closest('[data-sky]');
    if(x){weather(x.dataset.sky);sky();redraw();}
  };
  $('photo-shape').onclick=e=>{
    const button=e.target.closest('[data-shape]');
    if(button)format(Number(button.dataset.shape));
  };
  root.addEventListener('click',e=>{
    if(e.detail>0)e.target.closest('button')?.blur();
  });
  $('lens-toggle').onclick=()=>panel($('lens-settings').hidden);
  $('guide-toggle').onclick=()=>grid($('thirds').hidden);
  $('rotate-scene').onclick=()=>setPan(false);
  $('pan-scene').onclick=()=>setPan(true);
  $('clear-photo').onclick=toggleClean;
  $('lens-reset').onclick=reset;
  $('save-photo').onclick=save;
  $('end-photo').onclick=leave;
  return {open,close,update,captured,key};
}
