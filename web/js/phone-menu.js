import {face,operator} from './drivers.js';
import {icon,skyOptions} from './icons.js';
import {rates,difficulty} from './conditions.js';
import {mobileBest} from './short-shift.js';

const $=id=>document.getElementById(id);
const glyphs={
  fullscreen:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5m-16 0h5v5"/>',
  vibration:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M4 8v8m16-8v8M2 10v4m20-4v4"/>'
};
function glyph(name){
  return glyphs[name]?'<svg class="ico" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" aria-hidden="true">'+glyphs[name]+'</svg>':icon(name);
}
export function button(act,name,label='',aria=label,extra=''){
  return '<button class="m-btn" type="button" data-phone="'+act+'" aria-label="'+aria+'" '+extra+'>'+
    (name?glyph(name):'')+(label?'<span>'+label+'</span>':'')+'</button>';
}
const range=(field,label,val)=>'<label class="m-volume">'+label+
  '<input data-volume="'+field+'" type="range" min="0" max="100" step="1" value="'+Math.round(100*val)+'"><output>'+Math.round(100*val)+'%</output></label>';
const full=()=>!!document.fullscreenElement;
const fullOK=()=>document.fullscreenEnabled&&document.documentElement.requestFullscreen;
const hapticKey='zipper.touch.taps.v1';
let vibrate=true;
try{vibrate=localStorage.getItem(hapticKey)!=='off'}catch{}
export function pulse(ms=10){
  if(vibrate&&!document.hidden&&typeof navigator.vibrate==='function'&&navigator.userActivation?.hasBeenActive!==false)
    navigator.vibrate(ms);
}

export function phoneMenu(api){
  const {state,weather,action,picker,audio}=api;
  const sheet=$('m-sheet');
  let panel='',from='',driverReturn='';
  const titles={options:'Settings',pause:'Paused',sound:'Sound',weather:'Weather',help:'How to drive'};
  const dock=$('m-dock');
  function refresh(){
    const q=state(),[sky,label]=skyOptions[q.weather];
    dock.innerHTML=button('weather',sky,label)+button('sound',audio.settings.mute?'muted':'sound','','Sound settings')+
      '<button class="m-btn" data-phone="driver" aria-label="Driver, '+operator(q.driver).name+'">'+face(q.driver)+'</button>'+
      button('options','sliders','','Settings');
  }
  function open(name,parent=''){
    const q=state();
    api.hold();
    panel=name;from=parent;
    sheet.dataset.page=name;
    let body='';
    if(name==='sound'){
      const s=audio.settings;
      body='<div class="m-volume-board">'+range('effects','Effects',s.effects)+range('music','Music',s.music)+'</div>'+
        '<div class="m-tracks" role="group" aria-label="Music">'+[['lofi','Lo-fi'],['off','Off']].map(([id,text])=>
          button('track-'+id,'',text,text,'aria-pressed="'+(s.track===id)+'"')).join('')+'</div>'+
        '<p class="m-caption">'+(s.track==='lofi'?'♪ Marin by Eight':'Music off')+'</p>'+
        button('mute',s.mute?'muted':'sound',s.mute?'Turn sound on':'Mute all');
    }else if(name==='weather'){
      body='<div class="m-tiles">'+['sunny','golden','rain','fog'].map(id=>{
        const [sky,label]=skyOptions[id];
        const boost=rates[id]>1&&q.mode!=='zen'?difficulty[id]+' ×'+rates[id]:'';
        const name=boost?label+'<small>'+boost+'</small>':label;
        return button('sky-'+id,sky,name,boost?label+', '+boost:label,'aria-pressed="'+(q.weather===id)+'"');
      }).join('')+'</div>';
    }else if(name==='help'){
      body='<div class="m-instructions"><div class="m-sample"><i></i><b></b></div>'+
        '<p><strong>Slide the yellow grip into the blue.</strong> Tap to catch a bend, or drag to follow it. Lift your thumb to hold the steering.</p>'+
        '<p>The truck holds speed. Stay in the blue to lay a straight wall and build a streak. Miss a turn? Steer back in.</p>'+
        '<p><strong>Zen drive</strong> steers for you. Swipe to change views or tap Tour for a hands-free ride.</p></div>'+
        button('replay','reset','Replay tutorial');
    }else{
      const playing=q.mode!=='title',practice=q.thumb?.stage!=null;
      const [sky,skyLabel]=skyOptions[q.weather];
      const best=mobileBest();
      const row=playing?(practice?'Practice':q.mode==='zen'?'Zen drive':'Morning shift · '+q.placed.toLocaleString('en-US')+' blocks'):
        (best?'Mobile best · '+best.toLocaleString('en-US')+' points':'Golden Gate Bridge');
      body='<p class="m-caption">'+row+'</p>'+
        (playing?button('resume','arrow','Resume'):'')+
        '<div class="m-tiles">'+
        button('weather',sky,skyLabel,'Weather')+button('sound',audio.settings.mute?'muted':'sound','Sound')+
        '<button class="m-btn" data-phone="driver" aria-label="Choose driver">'+face(q.driver)+'<span>'+operator(q.driver).name+'</span></button>'+
        button('help','help','How to drive')+
        (playing?button('restart','reset','Restart')+button('home','home','Main menu'):button('replay','reset','Replay tutorial'))+
        (fullOK()?button('full',full()?'shrink':'fullscreen',full()?'Exit full screen':'Full screen'):'')+
        (navigator.vibrate?button('vibrate','vibration','Haptics '+(vibrate?'on':'off')):'')+
        (q.mode==='zen'?button('fog-horn','signal','Foghorn')+button('gulls','gull','Startle gulls')+button('beacons','beacon',q.beacons?'Beacons off':'Beacons on'):'')+
        '</div>';
    }
    sheet.innerHTML='<header>'+(parent?button('back','back','','Back'):'')+'<h2 id="m-caption">'+titles[name]+'</h2>'+
      button('close','close','','Close')+'</header><div class="m-fields">'+body+'</div>';
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
    sheet.querySelector('.m-fields').scrollTop=0;
  }
  function close(unhold=true){
    if(sheet.open)sheet.close();
    panel=from='';
    if(unhold)api.release();
    refresh();
  }
  function afterDriver(){
    refresh();
    if(driverReturn){
      const name=driverReturn;
      driverReturn='';
      open(name);
    }else api.release();
  }
  sheet.oncancel=e=>{e.preventDefault();if(from)open(from);else close()};
  sheet.addEventListener('input',e=>{
    if(!e.target.dataset.volume)return;
    audio.change(e.target.dataset.volume,e.target.value/100);
    e.target.nextElementSibling.textContent=e.target.value+'%';
    const mute=sheet.querySelector('[data-phone=mute]');
    if(mute&&mute.textContent!=='Mute all')mute.outerHTML=button('mute','sound','Mute all');
    refresh();
  });
  document.addEventListener('fullscreenchange',()=>{
    // Chromium puts the new fullscreen element at the front of the top
    // layer. Put our dialog back above it, keeping the current page.
    if(sheet.open){sheet.close();open(panel,from)}
  });
  function handle(name){
    const q=state();
    if(name==='back')open(from);
    else if(name==='close'||name==='resume')close();
    else if(name==='driver'){
      driverReturn=panel;
      close(false);picker.show();
    }else if(name==='mute'){
      audio.change('mute',!audio.settings.mute);open('sound',from);refresh();
    }else if(name==='vibrate'){
      vibrate=!vibrate;
      try{localStorage.setItem(hapticKey,vibrate?'on':'off')}catch{}
      pulse(18);open(panel,from);
    }else if(name==='full'){
      const request=full()?document.exitFullscreen():document.documentElement.requestFullscreen();
      request?.catch(()=>{
        const label=sheet.querySelector('[data-phone=full] span');
        if(label)label.textContent='Unavailable';
      });
    }else if(name==='replay'){
      close(false);api.replay();
    }else if(name==='home'||name==='restart'||name==='next'){
      close(false);
      api.start(name==='home'?'title':name==='next'?'shift':q.mode,name==='restart'&&q.thumb?.stage!=null);
    }else if(name.startsWith('sky-')){
      weather(name.slice(4));close();
    }else if(name.startsWith('track-')){
      audio.change('track',name.slice(6));open(panel,from);
    }else if(['beacons','gulls','fog-horn'].includes(name)){
      close();action(name==='fog-horn'?'foghorn':name);
    }else if(Object.hasOwn(titles,name))open(name,panel);
  }
  return {refresh,open,close,afterDriver,handle,get isOpen(){return sheet.open}};
}
