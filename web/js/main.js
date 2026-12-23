import * as T from 'three';
import {createControls} from './controls.js';
import {createController,padCommand} from './controller.js';
import {displayScale} from './display.js';
import {createAudio} from './audio.js';
import {createInspection} from './inspection.js';
import {createInstruments,clock,format} from './instruments.js';
import {icon,drawIcons,skyOptions} from './icons.js';
import {prepareLight, createFilm} from './film.js';
import {chooseDriver} from './driver-picker.js';
import {createTruck} from './truck.js';
import {createLandscape} from './landscape.js';
import {createBridge} from './bridge.js';
import {createAtmosphere} from './atmosphere.js';
import {createWall} from './wall.js';
import {createTraffic} from './traffic.js';
import {createSpray} from './rain.js';
import {createGulls} from './gulls.js';
import {createWindsocks} from './windsocks.js';
import {createDirector} from './director.js';
import {createPhoto} from './photo.js';
import {createRig, cameras, nextView,bayCamera} from './cameras.js';
import {roadPoint, roadDX, roadPitch, GUIDE, START} from './road.js';
import {createState,drive,mirrorStrike,END_AT,PACES} from './drive.js';
import {travel,locate} from './route.js';
import {scoreboard,openReport} from './report.js';
import {records,saveResult,recall} from './records.js';
import {rates,difficulty} from './conditions.js';
import {practice,trained,teach} from './lesson.js';
import {planShift} from './challenges.js';
import {touch,progress} from './device.js';
import {phoneUI,openBridge} from './phone.js';
import {pulse} from './phone-menu.js';
import {assist,setupShift,needsGuide,completeGuide,finishMobile,signal} from './short-shift.js';

const $=id=>document.getElementById(id);
progress(34);
const audio=createAudio(blocked=>{
  const button=$('sound');
  button.toggleAttribute('data-blocked',blocked);
  button.setAttribute('aria-label',blocked?'Click to enable sound':'Sound settings');
});
document.addEventListener('click',e=>{if(e.target.closest('button'))audio.click()},true);
document.addEventListener('keydown',audio.unlock,{capture:true});
document.addEventListener('pointerdown',audio.unlock,{capture:true});
document.addEventListener('touchend',audio.unlock,{capture:true,passive:true});
let opening=touch?openBridge():null;
if(opening)await opening.paint();
// Only the HDR scene target needs depth and multisampling. The canvas
// receives a single full-screen triangle after the color pass.
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:false,depth:false,powerPreference:'high-performance'});
const artwork=new Promise(resolve=>{T.DefaultLoadingManager.onLoad=resolve});
// The cloud sheet can finish loading while the player is choosing a drive,
// before the truck has even requested its texture. Wait for both.
if(opening)T.DefaultLoadingManager.itemStart('scene');
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
prepareLight();
const film=createFilm(renderer);
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.1,8400);
const quality=displayScale(renderer,camera,()=>{dirty=true},film.sceneSize);
let resized=false;
quality.resize();
function fitView(){
  if(touch)resized=true;
  else quality.resize();
  dirty=true;
}
addEventListener('resize',fitView);
window.visualViewport?.addEventListener('resize',()=>{if(touch)fitView()});

const sky=createAtmosphere(scene,renderer);
const bridge=createBridge(scene);
const windsocks=createWindsocks(scene);
if(opening){progress(46);await opening.paint()}
const landscape=createLandscape(scene);
const wall=createWall(scene,sky.noise);
if(opening){progress(56);await opening.paint()}
const truck=createTruck();
progress(66);
if(opening){
  T.DefaultLoadingManager.onProgress=(_,i,n)=>progress(Math.round(71+17*i/n));
  T.DefaultLoadingManager.itemEnd('scene');
  await opening.paint();
}
scene.add(truck.root);
const spray=createSpray(scene,renderer,sky.noise);
const traffic=createTraffic(scene,spray);
const gulls=createGulls(scene);
const rig=createRig(camera,truck,landscape,bridge.finishSign,gulls,bridge,traffic);
let q=createState();
let phone=null;
let beforeLesson=null;
const director=createDirector(rig,action);
const input=createControls((key,held)=>instruments.keyLight(key,held));
let hidden=false,previouslyHidden=false,returnHidden=false;

function focusDrive(){
  if(q.mode==='title')document.activeElement?.blur();
  else $('view').focus({preventScroll:true});
}

function cinema(active,name=null,quiet=false){
  if(q.mode!=='zen'||q.paused||q.photo)return;
  if(active){
    if(!q.cinematic)returnHidden=hidden;
    input.reset();hidden=true;
    director.begin(q,name);
  } else {
    director.leave(q);hidden=returnHidden;
  }
  still=false;dirty=true;
  display();
  $('cinema-hint').hidden=!active||quiet;
  focusDrive();
}
$('view').addEventListener('pointerdown',()=>{
  if(q.cinematic&&!q.photo)cinema(false);
});
const photo=createPhoto({camera,renderer,canvas:$('view'),film,landscape,weather,resize:quality.fit,
  sound:audio.shutter,end:endPhoto,redraw:()=>dirty=true});
function beginPhoto(){
  if(q.mode!=='zen'||q.photo||q.paused)return;
  previouslyHidden=hidden;hidden=true;
  input.reset();acc=0;
  photo.open(q,rig.target);
  display();audio.muted(q);
}
function endPhoto(){
  if(!q.photo)return;
  photo.close();
  hidden=previouslyHidden;
  display();audio.muted(q);
}

const inspection=createInspection(()=>q,()=>{dirty=true});
const instruments=createInstruments(action,(key,pressed,e)=>input.set(key,e.pointerId,pressed,e.timeStamp));
const picker=chooseDriver(truck,film,()=>q,open=>{
  q.paused=open||q.mode!=='title';
  audio.muted(q);
  input.reset();
  skyMenu(false);soundMenu(false);
  if(phone&&!open)phone.menu.afterDriver();
},()=>{dirty=true});
function holdPhone(){
  q.paused=true;
  phone?.release();
  audio.muted(q);
  input.reset();
}
function releasePhone(){
  q.paused=false;last=0;dirty=true;
  focusDrive();
  audio.muted(q);
}
function enablePhone(){
  if(phone)return;
  const paused=$('panel').open,guide=$('manual').open;
  if(paused)$('panel').close();
  if(guide)$('manual').close();
  if(q.photo)photo.close();
  if(q.cinematic)director.leave(q);
  hidden=false;
  input.reset();
  phone=phoneUI({state:()=>q,weather,action,start,replay,audio,picker,
    hold:holdPhone,release:releasePhone,finishGuide:leaveLesson});
  q.mobile=true;
  if(q.lesson){
    beforeLesson=null;
    start('shift',true);
  }else if(q.mode!=='title'&&!q.result&&!q.review){
    if(q.mode==='shift'){
      q.dispatch=null;
      setupShift(q);
    }else{
      q.auto=true;
    }
    rig.set(q,'chase');
  }
  display();fitView();
  if(paused||guide)phone.menu.open(guide?'help':'pause');
}
function display() {
  const menu=q.mode==='title';
  $('start').hidden=$('shade').hidden=!menu || hidden;
  const bar=document.querySelector('nav');
  $('game').dataset.mode=q.mode;
  $('game').dataset.cinema=q.cinematic;
  $('cinema-hint').hidden=true;
  const report=q.mode==='shift'&&!!q.result;
  bar.hidden=hidden||report;
  $('title-driver').hidden=!menu;
  $('best').hidden=!menu||records().length===0;
  $('again').hidden=!menu||!trained();
  $('weather').hidden=!!q.lesson;
  $('replay-tutorial').hidden=!!q.lesson;
  $('demo').hidden=!!q.lesson;
  $('restart').textContent=q.lesson?'Restart tutorial':'Restart';
  $('wrap').hidden=!q.result||q.mode!=='shift'||hidden;
  (menu?$('start'):$('game')).appendChild(bar);
  skyMenu(false);soundMenu(false);instruments.views(false);instruments.locations(false);
  $('pause').hidden=$('main-menu').hidden=menu;
  $('hud').hidden=menu||hidden||report;
  $('notice').hidden=true;
  phone?.show(q,hidden||report&&!q.thumb);
}
function start(mode,lesson=false,restore=null) {
  if(picker.open)picker.close(false);
  if(q.photo)photo.close();
  $('review').hidden=true;
  still=false;dirty=true;
  const requested=q.lesson?.weather??q.weather;
  const previousThumb=q.thumb;
  if(lesson&&!q.lesson&&q.thumb?.stage==null)beforeLesson=q.mode==='title'?null:q;
  else if(!lesson)beforeLesson=null;
  q=restore||(lesson&&!touch?practice(requested):createState(mode,requested));
  q.driver=picker.id;
  if(touch){
    q.mobile=true;
    if(mode==='shift'&&!restore)setupShift(q,lesson,undefined,previousThumb);
  }else if(mode==='shift'&&!lesson&&!restore)planShift(q);
  q.paused=false;
  audio.muted(q);
  input.reset();hidden=false;
  for(const id of ['panel','report','leaders','manual'])if($(id).open)$(id).close();
  acc=0;
  rig.set(q,q.cam);
  weather(q.weather);
  display();
  focusDrive();
}
// Capture hooks and a new attempt after a report always open a scored
// drive. Only a person's first Play command starts the lesson by default.
function play(mode){start(mode,mode==='shift'&&(touch?needsGuide():!trained()))}
function replay(){start('shift',true)}
function leaveLesson(){
  if(!q.lesson&&q.thumb?.stage==null)return;
  if(q.thumb)completeGuide();
  const previous=beforeLesson;
  start(previous?.mode||'shift',false,previous);
  if(!previous)q.ready=true;
}
function pause() {
  if(q.mode==='title'||q.paused)return;
  if(phone){
    if(!q.result)phone.menu.open('pause');
    return;
  }
  q.paused=true;audio.muted(q);
  skyMenu(false);soundMenu(false);instruments.views(false);instruments.locations(false);input.reset();
  if(q.result&&q.mode==='shift'){
    if(!$('report').open&&!q.review)openReport(q);
    return;
  }
  $('caption').textContent='Paused';
  $('stats').textContent=q.lesson?'Tutorial · Step '+(q.lesson.stage+1)+' of 5':
    (q.mode==='zen'?'Zen drive   ·   '+(q.auto?'Autopilot':'Manual'):'Morning shift   ·   '+clock(q.elapsed))+'\n'+format(q.blocks)+' of 3,517 blocks moved';
  $('panel').showModal();
}
function showLaneChange(){
  $('configuration').hidden=q.result!=='complete';
  $('wrap').dataset.open=q.flipped;
  const n=q.flipped?4:3;
  $('direction').innerHTML='<span class="outbound">'+icon('arrow').repeat(n)+'</span><span class="inbound">'+icon('arrow').repeat(6-n)+'</span>';
  $('lane-caption').textContent=n+' southbound · '+(6-n)+' northbound';
  if(q.flipped&&$('lane-result'))$('lane-result').textContent='4 lanes southbound · 2 northbound';
}
function resume() {
  if(q.result&&q.mode==='shift')return;
  q.paused=false;audio.muted(q);
  $('panel').close();
  focusDrive();
}
function notify(message,lifetime,tone) {
  if(phone){if(q.thumb)signal(q.thumb,message,lifetime);return}
  instruments.notify(q,message,lifetime,tone);
}
function relocate(s,loop=false){
  if(q.mode!=='zen')return;
  q=travel(q,s,loop);
  if(touch)q.mobile=true;
  still=false;dirty=true;input.reset();acc=0;
  audio.muted(q);
  rig.set(q,q.cam);
  display();
  if(!loop)notify(locate(s).label,1.63);
}
function action(name,data) {
  if(q.mode==='title'||q.paused||(q.result&&q.mode==='shift'))return;
  if(q.lesson&&name==='skip-lesson'){leaveLesson();return}
  if(q.lesson&&(name==='view'||name==='hide'))return;
  if(name==='view'){
    rig.set(q,typeof data==='string'?data:nextView(q,data));
  } else if(name==='switch-group'&&q.mode==='zen'){
    rig.set(q,bayCamera(q.cam)?'chase':'spencer');
  } else if(name==='beacons'){
    q.beacons=!q.beacons;
    if(q.mode==='shift')notify(q.beacons?'Beacons on':'Beacons off',1.14);
  } else if(name==='honk')event('horn');
  else if(name==='foghorn')event('foghorn');
  else if(name==='wave'){q.wave=.001;traffic.greet(q);}
  else if(name==='gulls')gulls.startle(q,event);
  else if(name==='travel')relocate(data);
  else if(name==='photo')beginPhoto();
  else if(name==='cinema')cinema(!q.cinematic);
  else if(name==='locations'&&q.mode==='zen'){
    skyMenu(false);soundMenu(false);instruments.locations($('route-menu').hidden);
  }
  else if(name==='pace'&&q.mode==='zen'&&!q.cinematic&&!q.result){
    const index=PACES.indexOf(q.pace);
    q.pace=PACES.includes(data)?data:PACES[(index+PACES.length-1)%PACES.length];
    q.auto=true;
    instruments.locations(false);
    notify('Autopilot   ·   '+q.pace+' mph',1.38);
  }
  else if(name==='auto'&&q.mode==='zen'){
    q.auto=!q.auto;
    notify(q.auto?'Autopilot on':'You’re driving',1.31);
  } else if(name==='hide'){hidden=!hidden;display();}
}
function event(name,data){
  audio.event(name,data,q);
  controller.vibrate(name,data,q);
  if(phone&&q.thumb){
    if(name==='clear'||name==='lesson'||name==='flip')pulse(14);
    if(name==='mirror'||name==='miss')pulse(32);
  }
  if(name==='horn'){
    if(!Number.isFinite(q.lastHorn)||q.time-q.lastHorn>=.49)q.lastHorn=q.time;
    traffic.greet(q);
  }
  if(name==='horn'||name==='foghorn')gulls.startle(q,event,name);
  if(name==='finish'&&q.mode==='shift'){
    input.reset();
    if(q.thumb){
      finishMobile(q);phone.release();display();
      return;
    }
    saveResult(q);
    display();showLaneChange();
    // The ending camera can keep rolling. The report and its actions are
    // ready on the very tick that records the last block or a failed hinge.
    openReport(q);
  }
  if(name==='flip'&&q.mode==='shift'&&!q.thumb)showLaneChange();
  if(name==='mirror'){
    mirrorStrike(q,Math.sign(data.x-GUIDE),event);
    if(!q.result)notify('Mirror donation   −500',1.8,'bad');
  }
}
function weather(name){
  dirty=true;
  const n=({sun:'sunny',day:'sunny','golden hour':'golden',karl:'fog',rainy:'rain'})[name]||name;
  if(Object.hasOwn(skyOptions,n)&&q.weather!==n){
    q.sensor=null;
    q.weather=n;
  }
  const sky=skyOptions[q.weather];
  const rate=rates[q.weather];
  const bonus=rate>1&&q.mode!=='zen'?'<span class="multiplier">×'+rate+'</span>':'';
  $('weather').innerHTML=icon(sky[0])+sky[1]+bonus+icon('down');
  $('weather').setAttribute('aria-label','Weather, '+sky[1]+(bonus?', '+difficulty[q.weather]+', ×'+rate:''));
  $('sky-menu').innerHTML=['sunny','golden','rain','fog'].map(key=>{
    const [symbol,label]=skyOptions[key];
    const level=!difficulty[key]?'':difficulty[key]+'<b>×'+rates[key]+'</b>';
    return '<button data-weather="'+key+'" aria-pressed="'+(q.weather===key)+'">'+icon(symbol)+label+'<span class="level">'+level+'</span>'+icon('check')+'</button>';
  }).join('');
}
function skyMenu(open){
  $('sky-menu').hidden=!open;
  $('weather').setAttribute('aria-expanded',String(open));
}
function soundMenu(open) {
  $('mixer').hidden=!open;
  $('sound').setAttribute('aria-expanded',String(open));
}
function updateSound(){
  const {mute,track}=audio.settings;
  for(const button of $('playlist').children)button.setAttribute('aria-pressed',button.dataset.track===track);
  $('song-name').textContent={lofi:'Marin by Eight',off:'Music off'}[track];
  $('sound').innerHTML=icon(mute?'muted':'sound');
  $('mute').textContent=mute?'Unmute':'Mute all';
  $('mute').setAttribute('aria-pressed',String(mute));
  for(const name of ['effects','music']){
    const n=Math.round(100*audio.settings[name]);
    $(name).value=n;
    $(name).style.setProperty('--volume',n+'%');
    $(name).previousElementSibling.value=n+'%';
  }
}
function mute(){
  audio.change('mute',!audio.settings.mute);
  updateSound();
}
drawIcons();
updateSound();
$('playlist').onclick=e=>{
  const track=e.target.closest('[data-track]')?.dataset.track;
  if(!track)return;
  audio.change('track',track);
  updateSound();
};
$('sound').onclick=()=>soundMenu($('mixer').hidden);
$('mute').onclick=mute;
for(const name of ['effects','music'])$(name).oninput=e=>{audio.change(name,e.target.value/100);updateSound()};
// After a mouse click on the weather or audio controls, Space still
// needs to brake. Keep keyboard focus when a button was tabbed to.
document.querySelector('nav').addEventListener('click',e=>{
  if(e.detail>0)e.target.closest('button')?.blur();
});
$('weather').onclick=()=>skyMenu($('sky-menu').hidden);
$('sky-menu').onclick=e=>{
  const item=e.target.closest('[data-weather]');
  if(!item)return;
  weather(item.dataset.weather);
  skyMenu(false);
  if(!e.detail)$('weather').focus({preventScroll:true});
};
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#sky-menu, #weather')) skyMenu(false);
  if(!e.target.closest('#mixer, #sound')) soundMenu(false);
});
function manual(){
  q.paused=true;audio.muted(q);input.reset();
  $('manual').showModal();
  $('manual').scrollTop=0;
}
$('how').onclick=$('learn').onclick=manual;
$('manual').onclose=()=>{
  if(phone)return;
  q.paused=$('panel').open;
  audio.muted(q);
  if(!q.paused)focusDrive();
};
$('close-guide').onclick=$('got-it').onclick=()=>$('manual').close();
$('shift').onclick=()=>play('shift');
$('again').onclick=$('demo').onclick=$('replay-tutorial').onclick=replay;
$('zen').onclick=()=>start('zen');
$('best').onclick=()=>{
  q.paused=true;audio.muted(q);
  const archive=records().map(recall);
  $('history-help').hidden=!archive.some(Boolean);
  $('past').innerHTML=scoreboard(-1,archive);
  for(const button of $('past').querySelectorAll('[data-rank]')){
    button.onclick=()=>reopen(archive[Number(button.dataset.rank)]);
  }
  $('leaders').showModal();
};
$('back').onclick=()=>$('leaders').close();
$('leaders').onclose=()=>{
  if(q.mode!=='title'||$('leaders').open)return;
  q.paused=false;audio.muted(q);document.activeElement?.blur();
};
function reopen(saved){
  $('leaders').close();
  saved.history.returnSky=q.weather;
  q=saved;
  still=false;dirty=true;input.reset();acc=0;
  rig.set(q,'chase');weather(q.weather);audio.muted(q);
  display();$('wrap').hidden=true;
  openReport(q);
}
function closeReport(){
  const previous=q.history;
  start('title');
  if(previous?.archive){
    weather(previous.returnSky);
    $('best').click();
    $('past').querySelector('[data-rank="'+previous.rank+'"]')?.focus();
  }
}
$('retry').onclick=()=>start('shift');
$('home').onclick=closeReport;
$('report').oncancel=e=>{e.preventDefault();closeReport()};
$('pause').onclick=pause;
$('resume').onclick=resume;
$('restart').onclick=()=>start(q.mode,!!q.lesson);
$('main-menu').onclick=$('exit').onclick=()=>start('title');
$('panel').oncancel=e=>{e.preventDefault();resume()};
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',Space:'down'};
// Some keyboards report an arrow by its key name without a physical code.
const keyCode=e=>e.key?.startsWith('Arrow')?e.key:e.code;
addEventListener('keydown',e=>{
  const code=keyCode(e);
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(phone){
    if(code==='Escape'&&!q.paused&&!q.result){e.preventDefault();pause()}
    return;
  }
  if(code==='KeyM'&&!e.repeat)mute();
  if(q.review){inspection.key(e);return;}
  if($('report').open){
    if(e.repeat&&(code==='Enter'||code==='Space'))e.preventDefault();
    return;
  }
  if(q.paused)return;
  if(q.photo){photo.key(e);return;}
  if(e.key==='?'&&!q.result&&!q.cinematic&&!e.repeat){e.preventDefault();manual();return;}
  if(code==='Escape'&&!$('route-menu').hidden){
    e.preventDefault();instruments.locations(false);$('jump').focus();return;
  }
  if(code==='Escape'&&!$('view-menu').hidden){
    e.preventDefault();instruments.views(false);$('pick-view').focus();return;
  }
  if(code==='Escape'&&!$('mixer').hidden){
    e.preventDefault();soundMenu(false);$('sound').focus();return;
  }
  if(e.target.matches?.('input[type=range]')&&code.startsWith('Arrow'))return;
  if(code==='Escape'&&!$('sky-menu').hidden){
    e.preventDefault();skyMenu(false);$('weather').focus();return;
  }
  if(e.target.closest?.('button')&&['Enter','Space'].includes(code))return;
  if(q.mode==='title'){
    if(code==='Enter'&&e.target===document.body)play('shift');
    return;
  }
  // Claim repeats too, even while the last blocks clear the truck.
  if(keys[code])e.preventDefault();
  if(q.result&&q.mode==='shift')return;
  if(q.cinematic){
    if(['KeyT','Escape','KeyC','KeyR','KeyL','KeyU','Space'].includes(code)){
      if(!e.repeat)cinema(false);
      e.preventDefault();return;
    }
    if(code==='ArrowRight'||code==='ArrowLeft'){
      if(!e.repeat)director.step(q,code==='ArrowRight'?1:-1);
      e.preventDefault();return;
    }
    if(/^Digit[1-4]$/.test(code)){
      weather(Object.keys(skyOptions)[Number(code.at(-1))-1]);return;
    }
    if(keys[code])cinema(false);
  }
  if(code==='KeyT'&&q.mode==='zen'&&!e.repeat){cinema(true);return;}
  if(keys[code]&&!e.repeat)input.set(keys[code],code,true,e.timeStamp);
  if(e.repeat)return;
  if(code==='KeyP'&&q.mode==='zen'){e.preventDefault();beginPhoto();return;}
  if(code==='Escape'||code==='KeyP'){e.preventDefault();pause();}
  const command={KeyC:'view',KeyH:'honk',KeyB:'beacons',KeyV:'wave',KeyF:'foghorn',KeyR:'auto',KeyU:'hide',KeyG:'gulls',KeyL:'locations',KeyZ:'pace'}[code];
  if(command)action(command,command==='view'&&e.shiftKey?-1:undefined);
});
addEventListener('keyup',e=>{
  const code=keyCode(e);
  if(keys[code])input.set(keys[code],code,false,e.timeStamp);
});
addEventListener('blur',()=>input.reset());
document.addEventListener('visibilitychange',()=>{
  input.reset();
  phone?.release();
  if(document.hidden&&!q.result&&!q.paused&&(touch||q.mode==='shift'&&q.driving))pause();
  if(!document.hidden){last=0;dirty=true;}
});
// Avoid piling a queue of expensive frames onto an already busy GPU.
// This bounds input latency on slower devices and leaves the UI responsive.
const gl=renderer.getContext();
const padActions={picker,pause,resume,action,inspection,photo,cinema,director,start:play,manual,sky:by=>{
  const names=Object.keys(skyOptions);
  weather(names[(names.indexOf(q.weather)+by+names.length)%names.length]);
}};
let padAwake=false;
const controller=createController(button=>{
  if(!padAwake){audio.unlock();padAwake=true;}
  padCommand(q,button,padActions);
},()=>{
  if(q.driving&&!q.result&&!q.auto&&!q.photo&&!q.paused)pause();
});
let fence=null, still=false, dirty=true,contextLost=false;
let last=0, acc=0, frames=0, reset=0;
$('view').addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  contextLost=true;fence=null;
  if(q.mode!=='title'&&!q.photo&&!q.paused&&!q.cinematic)pause();
  if(phone){phone.recover(true);return}
  $('load-label').textContent='Restoring the bridge…';
  $('load').hidden=false;
});
$('view').addEventListener('webglcontextrestored',()=>{
  contextLost=false;dirty=true;last=reset=frames=0;
  renderer.info.autoReset=false;
  fitView();
});
function presented(){
  if(opening){opening.close();opening=null}
  if(!$('load').hidden){progress(100);$('load').hidden=true}
  phone?.recover(false);
}
function frame(ms){
  requestAnimationFrame(frame);
  if(contextLost||phone&&document.hidden)return;
  if(opening)opening.enter(play);
  const pedals=phone?null:controller.poll(ms,q);
  if((still||q.photo) && !picker.open && !dirty){last=ms;return;}
  if(fence) {
    if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED && (!dirty||q.review))return;
    gl.deleteSync(fence);fence=null;
  }
  if(resized){quality.resize();resized=false}
  if(picker.open){
    picker.draw(ms);
    presented();
    last=ms;dirty=false;
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    gl.flush();
    return;
  }
  const dt=last && !q.paused && !q.photo && !still?Math.min(.16,(ms-last)*.001):0;
  last=ms;
  if(q.paused&&!dirty)return;
  quality.frame(ms,q);
  q.prevS=q.s;
  const prev=q.s;
  acc+=dt;
  // An exact frame at 24 or 60 Hz can round just shy of a physics tick.
  // Keep the tiny remainder so integral frame rates give even motion.
  while(acc+1e-10>=1/120){
    // DOM input and animation frames share a clock. Sample the midpoint
    // of each physics step, including any remainder from the last frame.
    const at=ms-(acc-1/240)*1000;
    const pressed=q.thumb?assist(q,1/120,event):input.sample(at,pedals);
    if(q.lesson)teach(q,pressed,1/120,event);
    else drive(q,pressed,1/120,event);
    acc-=1/120;
  }
  q.prevS=prev;
  if(q.lesson?.complete||q.thumb?.finished)leaveLesson();
  if(!q.paused&&q.finishTime>(q.mode!=='shift'?3.7:q.result==='complete'?END_AT:1.48)){
    if(q.mode==='zen')relocate(START,true);
    else if(q.mode==='title')start(q.mode);
    else {pause();return;}
  }
  roadPoint(q.s,GUIDE+q.error,0,truck.root.position);
  truck.root.rotation.set(roadPitch(q.s),-Math.atan(roadDX(q.s))-q.heading,-.009,'YXZ');
  director.update(q);
  landscape.prepareBoats(q);
  gulls.update(q,dt,event,truck.root);
  if(q.photo)photo.update();else rig.update(q,dt);
  if(q.review)inspection.marker(camera);
  gulls.draw(camera);
  sky.update(q,dt,camera,truck.root,q.review?rig.target:null);
  bridge.update(q,dt,camera);
  windsocks.update(q,camera);
  landscape.update(q,dt,camera);
  wall.update(q,camera);
  truck.update(q,dt,traffic.cars,camera,wall.near);
  spray.begin(q,camera,dt,truck.root);
  traffic.update(q,dt,camera,event);
  spray.finish();
  audio.update(q,camera,dt,truck.blades);
  if(phone)phone.update(q);
  else if(!q.result||q.mode!=='shift')instruments.update(q,hidden);
  film.render(scene,camera,q,sky.reflect);
  if(q.photo)photo.captured();
  fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  gl.flush();dirty=false;
  presented();
  window.__tris=renderer.info.render.triangles;
  window.__calls=renderer.info.render.calls;
  // Only a frame that reached the renderer counts in the optional device test.
  window.__frameTime=ms;
  if(!reset)reset=ms;
  if(++frames && ms-reset>=650){
    window.__fps=Math.round(frames*10000/(ms-reset))/10;
    frames=0;reset=ms;
  }
}
window.__cams=cameras;
// On the title screen camera presets compose a still. In game they follow live.
window.__setCam=preset=>{
  if(q.photo)endPhoto();
  if(preset==='cinematic'||preset?.name==='cinematic'){
    if(q.mode==='title')start('zen');
    cinema(true,preset?.shot,true);return;
  }
  if(q.cinematic)cinema(false);
  hidden=true;still=q.mode==='title';dirty=true;
  display();rig.set(q,preset);
};
Object.defineProperty(window,'__mode',{get:()=>q.mode,set:mode=>{if(['shift','zen','title'].includes(mode))start(mode)}});
window.__setWeather=weather;
window.__fps=0;
weather(q.weather);
window.__state=()=>q;
addEventListener('zipper-touch',enablePhone);
if(touch)enablePhone();else display();
Promise.all([artwork,document.fonts.ready]).then(async()=>{
  progress(92);
  if(opening)await opening.paint();
  requestAnimationFrame(frame);
});
