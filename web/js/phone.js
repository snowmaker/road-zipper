import {icon,drawIcons} from './icons.js';
import {BLOCKS} from './road.js';
import {bonusFor} from './drive.js';
import {operator,face} from './drivers.js';
import {weatherBonus,weatherName} from './conditions.js';
import {mobileBest,steerTo,sizeBand} from './short-shift.js';
import {button,phoneMenu,pulse} from './phone-menu.js';

const $=id=>document.getElementById(id);
const format=n=>n.toLocaleString('en-US');
const percent=x=>Math.round(x*100)+'%';
function put(id,text){
  const el=$(id);
  if(el.textContent!==text)el.textContent=text;
}
const views=[
  ['chase','Chase'],['block','Ride a block'],['macro','Inside the rollers'],
  ['cutaway','Cutaway'],['driver','Meet the driver'],['cab','In the cab'],
  ['laydown','The last roller'],['drone','Above the road'],['tower','Tower top'],
  ['under-deck','Under the deck'],['gulls','Gull watch'],['sailboat','On the bay'],
  ['vista point','Vista Point'],['hero','On the span']
];

function wallChart(q){
  const pts=[];
  // Sample the actual 3,517 stored deposits in their order along the road.
  for(let i=0;i<300;i++)pts.push(i+','+(27-q.deposits[Math.round(i*(BLOCKS-1)/299)]*37).toFixed(1));
  return '<svg class="m-trace" viewBox="0 0 299 54" preserveAspectRatio="none" role="img" aria-label="Shape of the wall you placed">'+
    '<path d="M0 27H299" stroke="#53ceff" stroke-width="10" opacity=".26"/><path d="M0 27H299" stroke="#85d9ff" stroke-dasharray="4 3"/>'+
    '<path d="M95 0V54M204 0V54" stroke="#b4d9f5" opacity=".3"/>'+
    '<polyline points="'+pts.join(' ')+'" stroke="#ffcf42" stroke-width="2.6" fill="none" stroke-linejoin="round"/></svg>';
}
function report(q){
  const {points,grade,accuracy,smoothness,best}=q.mobileReport;
  const time=Math.floor(q.elapsed/60)+':'+String(Math.floor(q.elapsed)%60).padStart(2,'0');
  const weather=weatherName(q);
  const card=$('m-result');
  card.innerHTML=`
    <div class="m-summary"><header><div>${face(q.driver)}<b>${operator(q.driver).name}</b></div>
      <span>${icon('bridge')} 4 lanes open</span></header>
      <div class="m-grade"><strong>${grade}</strong><div><h2 id="m-result-title">Shift report</h2><p>3,517 blocks moved</p></div></div>
      <div class="m-trace-top"><b>Your wall</b><span>${percent(accuracy)} on line</span></div>
      ${wallChart(q)}
    </div>
    <div class="m-tallies">
      <dl>${[['Time',time],['Best streak',format(q.longest)],['Smoothness',percent(smoothness)],['Mirrors',q.donations]].map(([label,n])=>'<div><dt>'+label+'</dt><dd>'+n+'</dd></div>').join('')}</dl>
      <div class="m-total"><strong>${icon('star')}${format(points)}</strong><span>${weather?weather+' · ':''}${best?'New mobile best':'Best '+format(mobileBest())}</span></div>
    </div>
    <footer>${button('home','home','Main menu')}${button('next','reset','Next shift')}</footer>`;
  card.showModal();
  card.scrollTop=0;
}

function prepareTitle(){
  if($('m-dock'))return;
  $('shift').querySelector('small').textContent='80 sec';
  $('start').querySelector('p').textContent='3,517 blocks. One extra lane.';
  $('start').insertAdjacentHTML('beforeend','<div id="m-dock"></div>');
}

// Let a first-time visitor choose a drive as soon as input and sound work.
// Keep the same two buttons in the same place when the live view takes over.
// An early choice goes straight to that drive, skipping the 3D title draw.
export function openBridge(){
  prepareTitle();
  const game=$('game'),start=$('start'),status=document.createElement('div');
  status.id='m-launch';
  status.setAttribute('role','status');
  const fill=$('load-progress').firstElementChild;
  fill.innerHTML=`<svg viewBox="0 0 40 17" aria-hidden="true">
    <path fill="#ffa627" d="M1 13V7l2-3h34l2 3v6l-2 1H3Z"/>
    <path fill="#ffda43" d="M1 11V7l2-3h34l2 3v4Z"/>
    <path fill="#17314b" d="M2 10V8l2-3h4v5Zm30 0V5h4l2 3v2Z"/>
    <path stroke="#cb7714" stroke-width="1.3" d="M12 6v4m3-4v4m3-4v4"/>
    <path stroke="#ffeeb7" stroke-width="1.1" d="M22 8h6"/>
    <g fill="#152536" stroke="#72879a"><circle cx="8" cy="14" r="2.5"/><circle cx="32" cy="14" r="2.5"/></g>
    <path stroke="#fffdd5" stroke-width="1.8" d="M37 12h2"/>
    <circle fill="#ff9951" cx="32.5" cy="2.5" r="1.8"/>
  </svg>`;
  start.append(status);
  status.append($('load-label'),$('load-progress'));
  drawIcons(start);
  game.dataset.opening='';
  function choose(e){
    const target=e.target.closest('.choice');
    if(!target)return;
    e.stopPropagation();
    game.dataset.opening=target.id;
    $('load-label').textContent=target.id==='zen'?'Starting Zen drive…':'Starting your shift…';
    for(const b of start.querySelectorAll('.choice'))b.setAttribute('aria-pressed',String(b===target));
  }
  start.addEventListener('click',choose,true);
  return {
    // Give the browser an opportunity to paint progress and deliver taps
    // between the larger synchronous sections of scene construction.
    paint:()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(done,0)))),
    enter(play){
      const mode=game.dataset.opening;
      start.removeEventListener('click',choose,true);
      if(mode)play(mode);
    },
    close(){
      for(const b of start.querySelectorAll('.choice'))b.removeAttribute('aria-pressed');
      $('load').insertBefore($('load-label'),$('reload'));
      $('load').insertBefore($('load-progress'),$('reload'));
      fill.replaceChildren();
      status.remove();
      delete game.dataset.opening;
    }
  };
}
export function phoneUI(api){
  const {state,action}=api;
  prepareTitle();
  $('game').insertAdjacentHTML('beforeend',`
    <section id="m-hud" aria-label="Drive" hidden>
      <div id="m-top">
        <div id="m-route" class="m-glass">
          <div><span>${icon('bridge')}<b id="m-count">0</b> / 3,517</span><span id="m-score">${icon('star')}<b id="m-points">0</b></span></div>
          <div class="m-line"><i></i><b></b></div>
        </div>
        <div id="m-practice" class="m-glass">${icon('wheel')}<b id="m-step">Practice</b>${button('skip','next','Skip')}</div>
        <div id="m-scene" class="m-glass"><span>${icon('zen')} Zen</span><b id="m-view">Chase</b></div>
        ${button('home','home','','Main menu')}${button('pause','pause','','Pause')}
      </div>
      <div id="m-steer">
        <div id="m-tip" role="status"></div>
        <div id="m-deck" class="m-glass">
          <div id="m-dials"><span>${icon('streak')}<b id="m-streak">0</b> clean</span>
            <span id="m-state">On line</span>
            <span id="m-power">Strain <i><b></b></i></span>
          </div>
          <div id="m-rail" role="slider" aria-label="Steer the yellow grip into the blue band" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">
            <div id="m-marks"><div id="m-groove"></div><div id="m-range">
              <div id="m-band"></div><div id="m-grip"><i></i></div>
            </div></div>
          </div>
        </div>
      </div>
      <div id="m-zen" class="m-glass">
        ${button('prev','back','','Previous view')}${button('horn','horn','Honk')}${button('wave','hand','Wave')}
        ${button('tour','film','Tour','Auto tour','aria-pressed="false"')}${button('forward','arrow','','Next view')}
      </div>
      <div id="m-swipe" class="m-glass" hidden>${icon('move')} Swipe to change views</div>
      <div id="m-flip" class="m-glass" role="status" hidden></div>
    </section>
    <dialog id="m-sheet" aria-labelledby="m-caption"></dialog>
    <dialog id="m-result" aria-labelledby="m-result-title"></dialog>
    <dialog id="m-recover" aria-labelledby="m-restore-label">
      ${icon('bridge')}<h2 id="m-restore-label" role="status">Restoring the bridge…</h2>
      <button class="main" hidden>Reload game</button>
    </dialog>
  `);
  const menu=phoneMenu(api);
  const recovery=$('m-recover'),retry=recovery.querySelector('button');
  recovery.oncancel=e=>e.preventDefault();
  retry.onclick=()=>location.reload();
  let retryTimer;
  function recover(lost){
    if(!lost&&!recovery.open)return;
    clearTimeout(retryTimer);
    if(!lost){recovery.close();return}
    release();
    retry.hidden=true;
    recovery.showModal();
    retryTimer=setTimeout(()=>{retry.hidden=false},8000);
  }
  const hud=$('m-hud'),rail=$('m-rail'),band=$('m-band'),grip=$('m-grip');
  const range=$('m-range');
  new ResizeObserver(([entry])=>sizeBand(state().thumb,entry.contentRect.width)).observe(range);
  const progress=$('m-route').querySelector('.m-line i');
  const strain=$('m-power').querySelector('b');
  const tour=$('m-zen').querySelector('[data-phone=tour]');
  const deck=$('m-deck');
  const tip=$('m-tip');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let drag=null,lastCue='',lastM=null;
  let touring=false,nextShot=0,sceneStart=0,showSwipe=false;
  let lastZone=true,lastPulse=-2;

  function release(){
    drag=null;rail.removeAttribute('data-held');
  }
  function position(m){
    grip.style.left=(50+m.knob*50)+'%';
    rail.setAttribute('aria-valuenow',Math.round(50+m.knob*50));
    const on=Math.abs(m.knob-m.goal)<=m.tolerance;
    if(on!==lastZone&&on&&drag&&m.age-lastPulse>.4){pulse(7);lastPulse=m.age}
    lastZone=on;
    deck.dataset.fit=on?'on':m.goal>m.knob?'right':'left';
  }
  function move(e,initial){
    const m=state().thumb;
    if(!drag||!m)return;
    const dx=e.clientX-drag.x;
    if(initial&&(drag.relative||drag.pickup))return;
    let x=drag.relative?drag.knob+2*dx/drag.width:2*(e.clientX-drag.left)/drag.width-1;
    if(drag.pickup){
      // Keep the current trim on first contact with the edge of the grip.
      // Ease the center under the thumb as it moves. A tap on an overlapping
      // patch of blue is still an immediate, precise steering correction.
      if(Math.abs(dx)<3&&!drag.slid){
        if(e.type!=='pointerup'||Math.abs(x-m.goal)>m.tolerance)return;
      }else{
        drag.slid=true;
        x-=drag.offset*Math.max(0,1-Math.abs(dx)/56);
      }
    }
    steerTo(m,x);
    position(m);
  }
  function begin(e){
    const q=state();
    if(q.paused||q.result||drag||hud.hidden||!e.isPrimary||e.button!==0)return;
    const r=range.getBoundingClientRect();
    const relative=e.currentTarget===$('view');
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,knob:q.thumb?.knob,relative,width:r.width,left:r.x};
    if(q.thumb&&grip.contains(e.target)){
      drag.pickup=true;
      drag.offset=2*(e.clientX-r.x)/r.width-1-drag.knob;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    if(q.thumb){
      rail.setAttribute('data-held','');
      move(e,true);
    }
  }
  function change(e){
    if(drag?.id!==e.pointerId)return;
    if(state().thumb)move(e,false);
  }
  function end(e){
    if(drag?.id!==e.pointerId)return;
    if(e.type==='pointerup'){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(state().thumb){
        if(!drag.relative||Math.abs(dx)>2)move(e,false);
      }else if(state().mode==='zen'){
        if(Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy)*1.23)cycle(dx<0?1:-1);
        else if(Math.abs(dx)+Math.abs(dy)<16)action('wave');
      }
    }
    release();
  }
  for(const hit of [deck,$('view')]){
    hit.addEventListener('pointerdown',begin);
    hit.addEventListener('pointermove',change);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])hit.addEventListener(type,end);
  }
  addEventListener('resize',release);
  function cycle(step,automatic=false){
    const q=state();
    showSwipe=false;
    if(!automatic)touring=false;
    tour.setAttribute('aria-pressed',String(touring));
    const index=views.findIndex(v=>v[0]===q.cam);
    action('view',views[(index+step+views.length)%views.length][0]);
    nextShot=q.time+6.2;
    update(q);
  }
  function show(q,hide){
    hud.hidden=hide||q.mode==='title';
    if(q!==lastM){
      // Keep pointer capture if a player follows the practice bend straight
      // into the crossing without lifting their thumb.
      if(!lastM?.thumb?.finished||!q.thumb||q.thumb.stage!==null)release();
      lastM=q;lastPulse=-2;lastCue='';
      showSwipe=q.mode==='zen';sceneStart=q.time;
      touring=false;tour.setAttribute('aria-pressed','false');
      if($('m-result').open)$('m-result').close();
      if(menu.isOpen)menu.close(false);
      if(q.mode==='title')menu.refresh();
    }
    if(hud.hidden)return;
    const zen=q.mode==='zen',training=q.thumb?.stage!=null,ending=!!q.result&&!zen;
    $('m-top').hidden=ending;
    $('m-route').hidden=zen||training;
    $('m-practice').hidden=!training;
    $('m-scene').hidden=!zen;
    $('m-zen').hidden=!zen;
    $('m-swipe').hidden=!zen||!showSwipe;
    $('m-steer').hidden=zen||ending;
    $('m-flip').hidden=!ending;
    if(q.thumb&&!ending)sizeBand(q.thumb,range.getBoundingClientRect().width);
    update(q);
  }
  function message(m,q){
    if(m.stage===0)return 'Slide yellow into blue';
    if(m.stage===1)return 'Follow the blue band';
    if(m.stage===2)return 'Nice line! The truck sets the pace.';
    if(m.flashUntil>m.age)return m.notice;
    if(m.slowing)return 'Hinges cooling • keep steering';
    if(m.age<3.8)return 'Tap or slide to stay in the blue';
    if(m.gust)return 'Crosswind '+(m.ahead>m.goal?'→':'←');
    if(m.bend)return 'Marin bend';
    if(Math.abs(m.knob-m.goal)>.5)return 'Bring the grip back to blue';
    return '';
  }
  function update(q){
    if(hud.hidden)return;
    if(q.mode==='zen'){
      put('m-view',views.find(v=>v[0]===q.cam)?.[1]||'Chase');
      $('m-swipe').hidden=!showSwipe||q.time-sceneStart>4.1;
      if(touring&&q.time>=nextShot)cycle(1,true);
      return;
    }
    if(q.result){
      put('m-flip',q.flipped?'4 southbound · 2 northbound':'3,517 blocks moved');
      if(q.finishTime>=3.06&&q.mobileReport&&!$('m-result').open){
        api.hold();$('m-flip').hidden=true;report(q);
      }
      return;
    }
    const m=q.thumb;
    if(!m)return;
    const training=m.stage!==null;
    if(training){
      put('m-step',m.stage===2?'Ready!':'Practice '+(m.stage+1)+'/2');
    }else{
      put('m-count',format(q.placed));
      put('m-points',format(Math.max(0,q.points+weatherBonus(q)-q.donations*500)));
      progress.style.width=100*q.placed/BLOCKS+'%';
      const gates=progress.parentElement;
      if(gates.dataset.towers!==String(m.towers))gates.dataset.towers=m.towers;
    }
    const text=message(m,q);
    if(text!==lastCue||!text!==tip.hidden){
      tip.hidden=!text;tip.textContent=text;lastCue=text;
    }
    put('m-streak',format(q.streak));
    const bonus=bonusFor(q.streak);
    const centered=Math.abs(m.knob-m.goal)<=m.tolerance;
    const label=training?'Steering':centered?(bonus?'+'+bonus+' / block':'On line'):(m.knob<m.goal?'Slide right →':'← Slide left');
    put('m-state',label);
    strain.style.width=100*q.strain+'%';
    strain.style.background=q.strain>.61?'#ff875f':q.strain>.38?'#ffce40':'#62d6ff';
    band.style.left=50+50*m.goal+'%';
    band.style.width=(100*m.tolerance).toFixed(2)+'%';
    deck.toggleAttribute('data-coach',m.stage===0&&!motion.matches);
    position(m);
  }
  $('game').addEventListener('click',e=>{
    const control=e.target.closest('[data-phone]');
    if(!control)return;
    const name=control.dataset.phone;
    if(name==='skip')api.finishGuide();
    else if(name==='horn'||name==='wave'){
      action(name==='horn'?'honk':'wave');
      if(name==='horn')pulse(22);
    }else if(name==='prev'||name==='forward')cycle(name==='prev'?-1:1);
    else if(name==='tour'){
      touring=!touring;
      tour.setAttribute('aria-pressed',String(touring));
      if(touring)cycle(1,true);
    }else menu.handle(name);
  });
  $('m-result').oncancel=e=>{e.preventDefault();api.start('title')};
  return {show,update,menu,release,recover};
}
