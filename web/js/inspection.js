import {Vector3} from 'three';
import {clamp,roadPoint,LANE} from './road.js';
import {blockS,CLEAN_LIMIT} from './drive.js';
import {icon} from './icons.js';

// The run owns one immutable signed offset per landing. Reading a block
// here never moves the machine or simulates the crossing a second time.
const count=n=>n.toLocaleString('en-US');
const $=id=>document.getElementById(id);
const names={joint:'Raised joint',convoy:'Convoy',gull:'Gull',call:'Radio call'};
export function worstBlock(q){
  let worst=0;
  for(let i=1;i<q.placed;i++)
    if(Math.abs(q.deposits[i])>Math.abs(q.deposits[worst]))worst=i;
  return worst;
}
export function inspectionView(q,camera,eye,look,narrow){
  const r=q.review;
  q.watchBlock=r.index;
  q.cutaway=r.above;
  if(r.above){
    // See across a row of joints in landscape. In portrait the wall runs up
    // the screen, so the full height can be used without excessive zoom.
    roadPoint(r.s-3.6*narrow,LANE+6.3*(1-narrow),18.8,eye);
    roadPoint(r.s,LANE,.68,look);
    camera.fov=42;
  }else{
    roadPoint(r.s-19.3,LANE-.24,2.94,eye);
    roadPoint(r.s,LANE,.56,look);
    camera.fov=15.7+12.3*narrow;
  }
}
// Each bin preserves its widest excursion, even when the run has thousands
// of points and only a few hundred pixels are available to show them.
export function wallTrace(q){
  const n=Math.min(382,q.placed);
  const largest=Math.abs(q.deposits[worstBlock(q)]||0);
  const scale=Math.min(77,20/Math.max(.0001,largest));
  const half=CLEAN_LIMIT*scale,top=23-half,bottom=23+half;
  const id=q.review?'inspect-outliers':'report-outliers';
  let drawing='';
  for(let i=0;i<n;i++){
    let peak=0;
    for(let j=Math.floor(i*q.placed/n);j<Math.floor((i+1)*q.placed/n);j++)
      if(Math.abs(q.deposits[j])>Math.abs(peak))peak=q.deposits[j];
    drawing+=(i?'L':'M')+(i/Math.max(1,n-1)*487).toFixed(1)+' '+clamp(23-peak*scale,1,45).toFixed(2);
  }
  if(n===1)drawing+='H487';
  const line='<path d="'+drawing+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  const ticks=q.review&&q.dispatchLog?q.dispatchLog.map(([,index,points])=>{
    const x=clamp(487*index/Math.max(1,q.placed-1),3,484);
    return '<path transform="translate('+x.toFixed(2)+' 0)" fill="'+(points?'#77e3c1':'#ff9759')+'" d="M-2.8 0h5.6v2.9L0 6l-2.8-3.1z"/>';
  }).join(''):'';
  return '<svg class="profile" viewBox="0 0 487 46" preserveAspectRatio="none" aria-label="Lateral error along the wall. Amber marks lost streaks." role="img">'+
    '<defs><clipPath id="'+id+'"><rect width="487" height="'+top+'"/><rect y="'+bottom+'" width="487" height="'+top+'"/></clipPath></defs>'+
    '<rect x="0" y="'+top+'" width="487" height="'+(2*half)+'" fill="#2aa2df" opacity=".12"/>'+
    '<path d="M0 23H487" stroke="#557488" stroke-dasharray="4 2"/>'+
    line+' stroke="#66d2ff"/>'+line+' stroke="#ffb35d" clip-path="url(#'+id+')"/>'+ticks+'</svg>';
}
export function createInspection(state,redraw){
  const root=$('review'),point=new Vector3();
  root.innerHTML=`
    <button class="plate" id="review-exit" title="Back to report (Esc)">${icon('back')}Back to report</button>
    <button class="plate" id="review-camera" title="Switch camera (C)">${icon('camera')}<span>Overhead</span></button>
    <div id="review-pin" aria-hidden="true">${icon('down')}</div>
    <section id="review-bar" class="plate">
      <div id="review-head">
        <label for="scrub">Block <b id="block-no"></b> <span id="block-total"></span></label>
        <output for="scrub" id="block-error"></output>
        <button id="peak" title="Jump to the largest error">${icon('focus')}<span>Max offset</span></button>
      </div>
      <div id="profile"></div>
      <div id="review-track">
        <i></i>
        <input type="range" id="scrub" aria-label="Inspect a block of your wall" step="1" min="1">
      </div>
      <div id="review-foot"><span>Start</span><span class="review-tip">Drag to inspect · Arrow keys move one block</span>
        <div id="dispatch-jump" hidden>
          <button id="event-back" title="Previous event (Page Up)" aria-label="Previous event">${icon('back')}</button>
          <span id="event-info" aria-live="polite"></span>
          <button id="event-forward" title="Next event (Page Down)" aria-label="Next event">${icon('next')}</button>
        </div>
        <span id="review-end"></span></div>
    </section>`;
  const scrub=$('scrub');
  const top=$('review-camera').querySelector('span');
  function visit(step){
    const {dispatchLog:log,review:r}=state();
    if(!r||!log?.length)return;
    let index=r.event;
    if(index>=0)index=(index+step+log.length)%log.length;
    else{
      const next=log.findIndex(([,block])=>block>r.index);
      index=((next<0?0:next)+(step<0?log.length-1:0))%log.length;
    }
    jump(log[index][1]);
  }
  $('event-back').onclick=()=>visit(-1);
  $('event-forward').onclick=()=>visit(1);
  function jump(index){
    const q=state(),r=q.review;
    if(!r)return;
    const i=r.index=clamp(Math.round(index),0,q.placed-1);
    r.s=blockS(i);
    const error=q.deposits[i],inches=Math.abs(error)/.0254;
    const side=inches<.05?'On center':inches.toFixed(1)+' in '+(error<0?'left':'right');
    const now=count(i+1);
    $('block-no').textContent=now;
    $('block-error').textContent=side;
    $('block-error').dataset.clean=Math.abs(error)<CLEAN_LIMIT;
    $('review-track').style.setProperty('--station',100*i/Math.max(1,q.placed-1)+'%');
    scrub.value=i+1;
    scrub.setAttribute('aria-valuetext','Block '+now+', '+side);
    if(q.dispatchLog?.length){
      const radius=Math.min(30,Math.max(4,.016*q.placed));
      const at=q.dispatchLog.findIndex(([,block])=>Math.abs(block-i)<=radius);
      if(at!==r.event){
        const info=$('event-info');
        r.event=at;
        const [kind,,paid]=q.dispatchLog[at]||[];
        info.dataset.outcome=at<0?'none':paid?'clear':'miss';
        info.innerHTML=at<0?'Review events':icon(kind)+names[kind]+' <b>'+(paid?'+'+paid:'Missed')+'</b>';
      }
    }
    redraw();
  }
  function open(e){
    const q=state();
    if(!q.placed||!q.result||!$('report').open)return;
    const peak=worstBlock(q);
    q.review={peak,above:false};
    $('wrap').hidden=true;
    const graph=e.target.closest('.profile')?.getBoundingClientRect();
    const index=e.detail&&graph?(e.clientX-graph.left)/graph.width*(q.placed-1):peak;
    $('report').close();
    $('profile').innerHTML=wallTrace(q);
    $('dispatch-jump').hidden=!q.dispatchLog?.length;
    $('review-foot').querySelector('.review-tip').hidden=!!q.dispatchLog?.length;
    $('block-total').textContent='/ '+count(q.placed);
    $('review-end').textContent=q.result==='complete'?'Marin':'Stopped';
    scrub.max=q.placed;
    root.hidden=false;
    top.textContent='Overhead';
    jump(index);
    if(!e.detail)scrub.focus({preventScroll:true});
  }
  function leave(){
    const q=state();
    if(!q.review)return;
    root.hidden=true;
    q.review=null;
    $('wrap').hidden=q.history?.archive||q.result!=='complete';
    $('report').showModal();
    $('review-wall').focus({preventScroll:true});
    redraw();
  }
  function swap(){
    const r=state().review;
    if(!r)return;
    r.above=!r.above;
    top.textContent=r.above?'Along the wall':'Overhead';
    redraw();
  }
  function key(e){
    const r=state().review;
    if(!r)return;
    const d=e.shiftKey?50:1;
    switch(e.code){
      case 'Escape':case 'Backspace':leave();break;
      case 'ArrowRight':case 'ArrowUp':jump(r.index+d);break;
      case 'ArrowLeft':case 'ArrowDown':jump(r.index-d);break;
      case 'Home':jump(0);break;
      case 'End':jump(state().placed-1);break;
      case 'PageUp':visit(-1);break;
      case 'PageDown':visit(1);break;
      case 'KeyC':if(!e.repeat)swap();break;
      default:return;
    }
    e.preventDefault();
  }
  function marker(camera){
    const q=state(),r=q.review;
    roadPoint(r.s,LANE+q.deposits[r.index],.84,point).project(camera);
    const node=$('review-pin');
    node.style.left=(1+point.x)*50+'%';
    node.style.top=(1-point.y)*50+'%';
  }
  $('report').addEventListener('click',e=>{if(e.target.closest('#review-wall'))open(e)});
  $('review-exit').onclick=leave;
  $('review-camera').onclick=swap;
  $('peak').onclick=()=>jump(state().review.peak);
  scrub.oninput=()=>jump(scrub.valueAsNumber-1);
  return {key,marker};
}
