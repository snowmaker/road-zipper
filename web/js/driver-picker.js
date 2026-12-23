import {drivers,operator,face} from './drivers.js';
import {records} from './records.js';
import {mobileBest} from './short-shift.js';
import {icon} from './icons.js';
import {cabPortrait} from './driver-portrait.js';

const key='zipper.driver.v1';
const $=id=>document.getElementById(id);

export function chooseDriver(truck,film,state,changeMode,redraw){
  const panel=$('driver-picker'),row=$('driver-options');
  const title=$('title-driver'),pause=$('pause-driver');
  const unlock=()=>records().length>0||mobileBest()>0;
  let choice=drivers[0],scene,button,since=0,at=0,elapsed=0;
  try{
    const saved=operator(localStorage.getItem(key));
    if(!saved.secret||unlock())choice=saved;
  }catch{}
  function buttons(){
    for(const b of [title,pause]){
      b.setAttribute('aria-label','Driver, '+choice.name);
      b.title='Driver · '+choice.name;
      b.innerHTML=face(choice.id)+(b===pause?'Driver'+icon('next'):'');
    }
  }
  buttons();
  state().driver=choice.id;
  function pick(driver){
    choice=driver;
    state().driver=choice.id;
    try{localStorage.setItem(key,choice.id)}catch{}
    for(const option of row.children)option.setAttribute('aria-pressed',option.dataset.driver===choice.id);
    $('driver-hint').hidden=true;
    buttons();
    since=elapsed;
    redraw();
  }
  function open(source){
    if(panel.open)return;
    const available=unlock();
    button=source;
    if(button===pause)$('panel').close();
    changeMode(true);
    $('game').setAttribute('data-picking','');
    $('driver-hint').hidden=true;
    row.replaceChildren();
    for(const d of drivers){
      const locked=d.secret&&!available;
      const b=document.createElement('button');
      b.type='button';
      b.dataset.driver=locked?'locked':d.id;
      b.setAttribute('aria-pressed',String(choice===d));
      if(locked){
        b.setAttribute('aria-disabled','true');
        b.setAttribute('aria-label','Locked driver. Finish a shift to unlock.');
        b.title='Finish a shift to unlock';
        b.innerHTML='<span class="driver-face">?</span><span class="driver-name">'+icon('lock')+'</span>';
        b.onfocus=b.onclick=()=>{$('driver-hint').hidden=false};
        b.onblur=()=>{$('driver-hint').hidden=true};
      }else{
        b.innerHTML=face(d.id)+'<span class="driver-name">'+d.name+'</span><span class="driver-check">'+icon('check')+'</span>';
        b.onclick=()=>{b.focus({preventScroll:true});pick(d)};
      }
      row.appendChild(b);
    }
    panel.showModal();
    row.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    scene??=cabPortrait(truck,film);
    scene.open();
    elapsed=since=at=0;
    redraw();
  }
  function close(restore=true){
    if(!panel.open)return;
    panel.close();
    scene.close();
    $('game').removeAttribute('data-picking');
    changeMode(false);
    if(restore){
      if(button===pause)$('panel').showModal();
      button.focus({preventScroll:true});
    }
    redraw();
  }
  function draw(ms){
    if(at&&!document.hidden)elapsed+=Math.min(.16,(ms-at)*.001);
    at=ms;
    scene.render(choice.id,elapsed,elapsed-since,innerHeight-panel.getBoundingClientRect().top);
  }
  function step(by){
    const options=[...row.querySelectorAll('button:not([aria-disabled])')];
    const i=options.findIndex(b=>b.dataset.driver===choice.id);
    const next=options[(i+options.length+by)%options.length];
    next.focus({preventScroll:true});
    next.click();
  }
  title.onclick=()=>open(title);
  pause.onclick=()=>open(pause);
  $('driver-done').onclick=()=>close();
  panel.oncancel=e=>{e.preventDefault();close()};
  panel.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      step(e.key==='ArrowLeft'?-1:1);
    }
  };
  return {get id(){return choice.id},get open(){return panel.open},show:()=>open(title),draw,step,close};
}
