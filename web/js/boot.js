import {watchInput,progress,touch} from './device.js';
watchInput();
progress(12);
// Show actionable text even when a browser cannot create a 3D context.
function problem(message){
  const cover=document.getElementById('load'),button=document.getElementById('reload');
  if(document.getElementById('m-launch')){
    cover.insertBefore(document.getElementById('load-label'),button);
    document.getElementById('game').removeAttribute('data-opening');
  }
  cover.dataset.error='';
  document.getElementById('load-label').textContent=message;
  button.hidden=false;
  button.onclick=()=>location.reload();
}
const canvas=document.getElementById('view');
// Keep the last complete frame behind a sheet. In particular, Safari can
// discard it after a paused resize. The phone buffer is capped at 480k px.
const graphics=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,
  powerPreference:'high-performance',preserveDrawingBuffer:touch});
if(!graphics)problem('ZIPPER needs WebGL 2. Turn on hardware acceleration in your browser or try a different browser.');
else {
  import('./main.js').catch(error=>{
    console.error(error);
    problem('The bridge could not load. Check your connection and try again.');
  });
}
