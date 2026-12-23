import {icon} from './icons.js';
import {meterReading,weatherBonus} from './conditions.js';
import {cue} from './lesson.js';
import {lookouts} from './lookouts.js';
import {cameras,cameraGroups,bayCamera} from './cameras.js';
import {drivers,operator,driverViews} from './drivers.js';
import {clamp,BLOCKS,zipX} from './road.js';
import {diagram,stations,locate} from './route.js';
import {bonusFor,CLEAN_LIMIT,STREAK_STEP,MAX_BONUS,offset,PACES} from './drive.js';

export const labels={
  ...Object.fromEntries(lookouts.map(({name,label})=>[name,label])),
  guide:'Blue guide',laydown:'Laydown',trail:'Your wall',roadside:'Roadside',
  chase:'Chase',cab:'Cab',block:'Ride a block',macro:'Rollers',cutaway:'Cutaway',drone:'Drone',
  tower:'Tower top','under-deck':'Under the deck','vista point':'Vista Point',
  hero:'Rear quarter',driver:'Rear driver',pickup:'Pickup arm',skyline:'City skyline',gulls:'Rail birds',sailboat:'Sailboat',freighter:'Freighter',custom:'Free camera'
};
const $=id=>document.getElementById(id);
const number=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
export const format=n=>number.format(n);
export function clock(seconds){
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
}
function put(id,value){
  const node=$(id);
  if(node.textContent!==String(value)) node.textContent=value;
}
function set(node,name,v){
  const s=String(v);
  if(node.getAttribute(name)!==s)node.setAttribute(name,s);
}
// The tachometer is calibrated to the actual upper speed limit. Its blue
// band spans the usual operating range and the orange ticks warn of strain.
function dial(){
  function pole(val,r){
    const a=(val/8.6*251-125.5)*Math.PI/180;
    return (60+r*Math.sin(a)).toFixed(2)+' '+(60-r*Math.cos(a)).toFixed(2);
  }
  function arc(a,b,r,col,width,cls=''){
    return '<path class="'+cls+'" d="M'+pole(a,r)+' A '+r+' '+r+' 0 '+(b-a>6.17?1:0)+' 1 '+pole(b,r)+'" fill="none" stroke="'+col+'" stroke-width="'+width+'"/>';
  }
  let paths=arc(0,8.6,49,'#657587',6)+arc(5,6.95,49,'#4fc5f7',6)+arc(6.95,7.55,49,'#ffd143',6)+arc(7.55,8.6,49,'#f76d42',6);
  for(let i=0;i<=17;i++){
    const major=i%2===0;
    paths+='<path d="M'+pole(.5*i,major?38:41)+' L'+pole(.5*i,44)+'" stroke="'+(major?'#eceadb':'#819aaa')+'" stroke-width="'+(major?1.9:1.1)+'"/>';
  }
  return '<svg viewBox="0 0 120 105" aria-hidden="true">'+paths+
    '<g id="pointer"><path d="M60 23l-5-16 5-5 5 5z" fill="#fff9e9" stroke="#16253b" stroke-width="2"/></g></svg>';
}
function ruler(){
  let ticks='';
  for(let i=-7;i<=7;i++){
    const x=125+i*15;
    ticks+='<path d="M'+x+' 22v-'+((i%2)?5:9)+'"/>';
  }
  return '<svg viewBox="0 0 250 32" aria-hidden="true">'+
    '<path d="M16 18H234" stroke="#677c8a" stroke-width="4" stroke-linecap="round"/>'+
    '<path d="M16 18h21m176 0h21" stroke="#e67c50" stroke-width="4" stroke-linecap="round"/>'+
    '<rect x="106" y="12" width="38" height="12" fill="#2696e6" rx="3"/>'+
    '<g stroke="#fff7e1" stroke-width="1.4" opacity=".8">'+ticks+'</g>'+
    '<path d="M125 10V27" fill="none" stroke="#48d8ff" stroke-width="3"/></svg>';
}
function progress(){
  return '<svg viewBox="0 0 220 24" fill="none" aria-hidden="true">'+
    '<path d="M2 20 Q45 18 70 3 Q110 28 150 3 Q173 18 218 20" stroke="#a6becb" stroke-width="1.6"/>'+
    '<path d="M70 2v20M150 2v20" stroke="#ff8d52" stroke-width="4.4" stroke-linecap="round"/>'+
    '<path d="M2 20H218" stroke="#718290" stroke-width="4" stroke-linecap="round"/>'+
    '<path id="road-progress" d="M2 20H218" stroke="#ffca35" stroke-width="4" stroke-linecap="round" pathLength="1" stroke-dasharray="0 1"/>'+
    '<circle id="progress-dot" cx="2" cy="20" r="4" fill="#fffaf2"/></svg>';
}
// Plan view of the actual conveyor. North points right on this diagram.
function schematic(){
  let plates='',wheels='';
  for(let index=-17;index<=17;index++){
    const x=160+9.68*index;
    const y=50+zipX(-index)*11.5;
    const pitch=11.5*(zipX(-index-.5)-zipX(-index+.5))/9.68;
    const transform='translate('+x+' '+y+') rotate('+Math.atan(pitch)*180/Math.PI+')';
    plates+='<rect x="-4.48" y="-3" width="8.96" height="6" rx="1" fill="#faf1d9" stroke="#808078" stroke-width=".4" transform="'+transform+'"/>';
    if(Math.abs(index)<8){
      wheels+='<g transform="'+transform+'"><use href="#rubber" y="-7.5"/><use href="#rubber" y="7.5"/></g>';
    }
  }
  return `<svg viewBox="0 0 320 100" role="img" aria-label="Looking down on the moving truck. The barrier enters on the upper right, follows an S along the rollers, and exits at bottom left.">
    <defs><g id="rubber"><circle r="3.7" fill="#131f2a"/><circle r="1.65" fill="#eaa334"/></g>
    <g id="diagram-end"><path d="M81 44h-8V24q0-6 6-6h24v5H82Z" fill="#ef9625"/>
    <path d="M81 44H70V26q0-6 6-6h24v4H81Z" fill="#ffcf45"/>
    <rect x="89" y="15" width="19" height="7" rx="1" fill="#172330"/>
    <rect x="92" y="30" width="19" height="18" rx="1.6" fill="#6ea1ba" stroke="#101f2f" stroke-width="2"/>
    <path d="M94 45V32h12l-7 13" fill="#b8dae2"/>
    <circle cx="83" cy="33" r="3.6" fill="#e87723" stroke="#fff3bb"/></g></defs>
    <rect width="320" height="100" rx="13" fill="#384e62"/>
    <path d="M0 10h320M0 90h320" stroke="#eef1ed" stroke-width="2.3" stroke-dasharray="18 14" opacity=".45"/>
    <path d="M0 50H320" stroke="#47c1ff" stroke-width="3.5"/>
    <rect x="74" y="24" width="174" height="60" rx="6" fill="#1a2c3a"/>
    <rect x="73" y="22" width="174" height="56" rx="5" fill="#d0811d" stroke="#ffbf3a" stroke-width="7"/>
    <rect x="79" y="26" width="162" height="48" rx="3" fill="#50524f"/>
    <path d="M120 25v50m80 0V25m-40 0v50" stroke="#d49a27" stroke-width="4"/>
    <use href="#diagram-end"/><use href="#diagram-end" transform="rotate(180 160 50)"/>
    ${wheels}${plates}
    <path d="M267 67h34m-6-6 6 6-6 6" fill="none" stroke="#69d5ff" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`;
}
const controls=[['honk','horn','Honk','H'],['beacons','beacon','Beacons','B'],['wave','hand','Wave','V'],['foghorn','signal','Foghorn','F'],['gulls','gull','Gulls','G']];
function locationTray(){
  const speeds=PACES.map(v=>'<button data-pace="'+v+'" aria-label="Autopilot at '+v+' mph">'+v+'</button>').join('');
  const stops=stations.map(({label,icon:svg,s,landmark})=>
    '<button data-stop="'+s+'">'+icon(svg)+'<b>'+label+'</b><span>'+landmark+'</span>'+icon('next')+'</button>').join('');
  return '<section id="journey" class="zen-only">'+
    '<button id="jump" class="plate" data-do="locations" title="Move along the route (L)" aria-expanded="false" aria-controls="route-menu">'+
    icon('route')+'<span id="here">Midspan</span>'+icon('down')+'</button>'+
    '<div id="route-menu" class="plate" hidden>'+diagram()+
    '<div id="paces" role="group" aria-label="Autopilot speed" title="Change autopilot speed (Z)"><b>Autopilot</b>'+speeds+'<small>mph</small></div>'+
    '<div class="tray-heading"><b>Move the truck</b><span>South to north</span></div>'+stops+'</div></section>';
}
const rows=Math.ceil((cameras.length+(drivers.length-1)*driverViews.length)/4);
function spot(i){
  return (i%4)*100/3+'% '+Math.floor(i/4)*100/(rows-1)+'%';
}
function cameraTray(){
  const groupLabels=['Bridge','Bay tour'];
  const tabs=groupLabels.map((group,g)=>
    '<button data-group="'+g+'" aria-controls="cameras-'+g+'" aria-pressed="'+(g===0)+'">'+group+'</button>').join('');
  let i=0;
  const pages=cameraGroups.map((group,g)=>{
    const cards=group.map(({name})=>{
      return '<button data-view="'+name+'" style="--spot:'+spot(i++)+'"><span>'+labels[name]+'</span>'+icon('check')+'</button>';
    }).join('');
    return '<div class="view-grid" id="cameras-'+g+'" aria-label="'+groupLabels[g]+'"'+(g?' hidden':'')+'>'+cards+'</div>';
  }).join('');
  return '<div id="view-menu" class="plate" style="--strip-height:'+rows*100+'%" hidden>'+
    '<div class="tray-heading"><div role="group" aria-label="Choose cameras">'+tabs+'</div>'+
    '<button data-do="cinema" id="reel-menu" title="Start automatic cameras">'+icon('film')+'Cinematic<kbd class="mode-key">T</kbd></button></div>'+pages+'</div>';
}
function bar(){
  return controls.map(([cmd,svg,name,key])=>'<button data-do="'+cmd+'" title="'+name+' ('+key+')" aria-label="'+name+'">'+icon(svg)+'<span>'+name+'</span><kbd>'+key+'</kbd></button>').join('');
}
const pad=[['left','Left'],['right','Right'],['down','Brake'],['up','Throttle']];
const arrows={up:'↑',down:'↓',left:'←',right:'→'};
function driveCap(dir,live=false){
  return '<kbd class="arrow-key" aria-label="'+dir+' arrow"'+(live?' data-drive="'+dir+'"':'')+'>'+arrows[dir]+'</kbd>';
}
const drivingHint=(...dirs)=>'<span class="drive-hint">'+dirs.map(dir=>driveCap(dir)).join(' ')+'</span>';
const pedalUp=drivingHint('up'),pedalDown=drivingHint('down'),steering=drivingHint('left','right');
export function createInstruments(action,touch){
  $('schematic').innerHTML=schematic();
  $('hud').innerHTML=`
    <section id="training" class="plate" aria-label="Driving tutorial" hidden>
      ${icon('wheel')}<div><b id="lesson-step"></b><span id="lesson-track">${'<i></i>'.repeat(5)}</span></div>
      <button id="skip-lesson" data-do="skip-lesson" title="Skip tutorial">Skip ${icon('next')}</button>
    </section>
    <section id="route" class="plate shift-only" aria-label="Shift progress">
      <div id="counter"><div><b id="done">0</b><span> / 3,517 blocks</span></div>${progress()}</div>
      <div id="timer">${icon('clock')}<span id="elapsed">0:00</span></div>
    </section>
    <section id="rewards" class="plate shift-only">
      <span>${icon('star')}<b id="points">0</b> <span class="qualifier">pts</span></span>
      <span id="series">${icon('streak')}<b id="chain">0</b> <span class="qualifier">clean</span></span>
      <span id="boost" hidden></span>
    </section>
    <button id="pilot" class="plate zen-only" data-do="auto" title="Autopilot (R)" aria-pressed="true">
      ${icon('zen')}<span>Zen</span><span class="toggle"></span><b>Autopilot</b>
    </button>
    <section id="transfer" class="plate zen-only" aria-label="Block movement" hidden>
      <svg viewBox="0 0 74 34" aria-hidden="true">
        <path d="M3 30h68M9 27v6m56-6v6" stroke="#7fb2cb" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M9 23Q9 12 21 12h32q12 0 12 11" fill="none" stroke="#72c5f4" stroke-width="1.5" stroke-dasharray="2.6 3"/>
        <g id="runner">
          <path d="M-5 0h10L3-11l2-1v-4H-5v4l2 1Z" fill="#fff6dc" stroke="#101f2d" stroke-linejoin="round"/>
          <path d="M-4-3h8" stroke="#ffbe1a" stroke-width="3"/>
        </g>
      </svg>
      <span>Block<b id="unit"></b></span>
      <span>Lift<b id="upward"></b></span>
      <span>Across<b id="across"></b></span>
    </section>
    <section id="power" class="plate" aria-label="Truck instruments">
      <div id="dial">${dial()}<b id="speed">0.0</b><small>mph</small></div>
      <div id="load-bar" class="shift-only">
        <div>Hinge strain <b id="strain-num">0%</b></div>
        <div id="strain" role="meter" aria-label="Hinge strain" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
        <div id="strain-action">Cruise at 6–7 mph</div>
      </div>
    </section>
    <section id="alignment" class="plate">
      <span><span id="align-label">Wall offset</span> <b id="displacement">0.0 in</b></span>
      <div id="scale">${ruler()}<div id="needle"></div></div>
      <span id="wind" hidden>${icon('wind')}<b id="gust"></b><i aria-hidden="true">${icon('next').repeat(3)}</i></span>
    </section>
    <button id="perspective" class="plate shift-only" data-do="view" title="Change view (C)">${icon('camera')}<span id="switch-view">Cab view</span><kbd>C</kbd></button>
    <section id="look" class="zen-only">
      <button id="pick-view" data-do="open-views" class="plate" aria-expanded="false" aria-controls="view-menu" title="Choose a view (C cycles, Shift+C reverses)">${icon('camera')}<span id="cam-name">Chase</span>${icon('down')}</button>
      <button id="take-photo" data-do="photo" class="plate studio-button" aria-label="Photo mode" title="Photo mode (P)">${icon('photo')}</button>
      <button id="play-film" data-do="cinema" class="plate studio-button" aria-label="Cinematic" title="Cinematic cameras (T)">${icon('film')}</button>
      ${cameraTray()}
    </section>
    <div id="playset" class="plate zen-only">${bar()}</div>
    ${locationTray()}
    <div class="plate" id="drive-keys" aria-label="Driving controls">
      <span>${driveCap('up',true)}Throttle</span>
      <span>${driveCap('down',true)}Brake</span>
      <span><span class="steer-pair">${driveCap('left',true)}${driveCap('right',true)}</span>Steer</span>
    </div>
    <div id="pads">${pad.map(([key,name])=>'<button aria-label="'+name+'" data-pad="'+key+'">'+icon('arrow')+'</button>').join('')}</div>
    <div id="coach" role="status" class="plate shift-only" hidden></div>`;
  let timer=0, prevHint='', noticeOwner=null, previousBonus=0;
  let pictured=drivers[0].id;
  function showDriver(id){
    const seat=drivers.indexOf(operator(id));
    for(const [j,name] of driverViews.entries()){
      const index=seat?cameras.length+(seat-1)*driverViews.length+j:cameras.findIndex(c=>c.name===name);
      $('view-menu').querySelector('[data-view="'+name+'"]').style.setProperty('--spot',spot(index));
    }
    pictured=id;
  }
  const keycaps=Object.fromEntries(Array.from($('drive-keys').querySelectorAll('kbd'),el=>[el.dataset.drive,el]));
  function keyLight(key,pressed){
    keycaps[key]?.classList.toggle('lit',pressed);
  }
  function locations(open){
    if(open)views(false);
    $('route-menu').hidden=!open;
    set($('jump'),'aria-expanded',open);
  }
  function cameraPage(page){
    for(const tab of $('view-menu').querySelectorAll('[data-group]')){
      const show=Number(tab.dataset.group)===page;
      set(tab,'aria-pressed',show);
      $(tab.getAttribute('aria-controls')).hidden=!show;
    }
    $('view-menu').scrollTop=0;
  }
  function markView(cam){
    for(const b of $('view-menu').querySelectorAll('[data-view]'))set(b,'aria-pressed',b.dataset.view===cam);
  }
  function views(open){
    if(open)locations(false);
    $('view-menu').hidden=!open;
    set($('pick-view'),'aria-expanded',open);
    if(open){
      const cam=$('hud').dataset.cam;
      cameraPage(+bayCamera(cam));
      markView(cam);
    }
  }
  function notify(q,message,seconds=2.05,tone=''){
    noticeOwner=q;
    timer=q.time+seconds;
    $('notice').textContent=message;
    $('notice').dataset.tone=tone;
  }
  function warning(a,pad){
    if(a.done){
      const good={joint:'Smooth crossing',gull:'Gull shooed',call:'Speed held',convoy:'Convoy clear'};
      const bad={joint:'Hard hit · Recenter',gull:'Gull flew off',call:'Missed speed target',convoy:'Clipped a mirror'};
      return icon(a.kind)+(a.success?good[a.kind]+' <b>+'+a.paid+'</b>':bad[a.kind]);
    }
    const horn='<button data-do="honk" aria-label="Honk at the gull">'+icon('horn')+'Honk'+
      (pad?'<kbd>A</kbd>':'<kbd class="mode-key">H</kbd>')+'</button>';
    const cues={
      joint:'Raised joint <b>6 mph or less</b>',
      call:(a.warning?'Dispatch':'Hold for 3s')+' <b>'+(a.dir>0?'6.5–7':'5–6')+' mph</b>',
      gull:(a.warning?'Gull incoming':'Hitchhiker!')+' '+horn,
      convoy:(a.warning?'Convoy ahead':'Close pass')+' <b>Hold center</b>'
    };
    return icon(a.kind)+cues[a.kind]+'<i aria-hidden="true"></i>';
  }
  function hint(q){
    if(q.result)return '';
    const pad=document.documentElement.hasAttribute('data-controller');
    const up=pad?'<kbd>RT</kbd>':pedalUp;
    const down=pad?'<kbd>LT</kbd>':pedalDown;
    if(q.lesson){
      const turn=pad?'the <b>left stick</b>':steering;
      const messages={
        roll:'Hold '+up+' to roll',
        steer:'Steer with '+turn+' to hold the blue line',
        left:pad?'Ease left to find the blue line':'Tap '+drivingHint('left')+' to find the blue line',
        right:pad?'Ease right to find the blue line':'Tap '+drivingHint('right')+' to find the blue line',
        steady:'On the blue line. Let the wheel settle.',
        wall:'Watch the wall behind you.',
        bend:pad?'Nudge the stick to leave a bend':'Tap '+turn+' to leave a bend',
        trail:'Your turn stays in the wall.',
        strain:'Too much speed strains the hinges.',
        brake:'Hold '+down+' to cool the hinges',
        cool:'Pressure dropping. Release the brake.',
        cruise:'Release the throttle near <b>7 mph</b> to cruise.'
      };
      return messages[cue(q)];
    }
    if(q.dispatch?.job)return warning(q.dispatch.job,pad);
    if(q.ready&&!q.driving)return 'Ready! Hold '+up+' to go';
    if(!q.driving)return 'Hold '+up+' to roll out';
    if(q.strain>.7){
      if(q.mph<.15||q.brake&&q.excess<0)return 'Cooling the hinges…';
      return down+' Brake to cool the hinges';
    }
    if(q.mph<.15&&!q.throttle)return 'Hold '+up+' to get rolling';
    if(q.elapsed<6.7&&q.mph<6.95&&q.throttle)return 'Release the throttle near <b>7 mph</b>';
    if(q.mph>7.5)return down+' Brake to <b>6–7 mph</b>';
    if(q.elapsed<14&&pad)return 'Steer with the left stick to hold the blue line';
    if(q.elapsed<14)return 'Tap '+steering+' to hold the blue line';
    return '';
  }
  function loadHint(q){
    if(q.strain>.08&&q.excess<0&&(q.brake||q.mph<.2))return 'Cooling hinges';
    if(q.mph>7.2)return 'Above cruise speed';
    if(q.strain>.4&&q.overwork==='line')return 'Return to the line';
    if(q.strain>.4&&q.overwork==='inputs')return 'Let the wheel settle';
    if(q.strain>.71)return 'Ease off and brake';
    return 'Cruise at 6–7 mph';
  }
  function rewards(q){
    put('points',format(Math.max(0,q.points+weatherBonus(q)-q.donations*500)));
    put('chain',format(q.streak));
    const bonus=bonusFor(q.streak);
    const progress=bonus===MAX_BONUS?1:q.streak%STREAK_STEP/STREAK_STEP;
    $('series').style.setProperty('--level',progress);
    if(previousBonus===bonus)return;
    const extra=$('boost');
    extra.hidden=!bonus;
    if(bonus){
      put('boost','+'+bonus+' / block');
      set(extra,'data-tick',bonus%2);
    }
    previousBonus=bonus;
  }
  function wind(q){
    // A lead of just under a second allows a light countersteer. Avoid
    // replacing the current gust with an early warning in the opposite direction.
    const next=q.gust<.33;
    const speed=next?q.leadWind:q.wind;
    const strength=Math.abs(speed);
    const flag=$('wind');
    flag.hidden=strength<.33;
    if(flag.hidden)return;
    const count=strength>.85?3:strength>.56?2:1;
    const label=next?'Gust ahead':count===3?'Strong gust':'Crosswind';
    put('gust',label);
    set(flag,'data-left',speed<0);
    set(flag,'data-lead',next);
    set(flag,'data-force',count);
    set(flag,'aria-label',label+' pushing '+(speed<0?'left':'right'));
  }
  function transfer(q){
    const show=q.watchBlock>=0&&q.time>=timer&&$('view-menu').hidden&&$('route-menu').hidden;
    $('transfer').hidden=!show;
    if(!show)return;
    const lift=q.blockLift/.0254,feet=q.blockAcross/.3048;
    put('unit',format(q.watchBlock+1));
    put('upward',lift.toFixed(1)+' in');
    put('across',(Math.abs(feet)<.05?0:feet).toFixed(1)+' ft');
    const x=9+56*clamp(feet*.1,-.056,1.056),y=29-10*clamp(lift*.25);
    set($('runner'),'transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');
  }
  function update(q,hidden){
    if(hidden||q.mode==='title')return;
    if(q!==noticeOwner)timer=0;
    const zen=q.mode==='zen';
    const root=$('hud');
    const l=q.lesson;
    $('training').hidden=!l;
    if(l){
      put('lesson-step','Practice '+(l.stage+1)+' / 5');
      set(root,'data-cue',cue(q));
      set(root,'data-step',l.stage);
      const seg=$('lesson-track').children;
      for(let i=0;i<seg.length;i++)set(seg[i],'data-at',i===l.stage?'now':i<l.stage?'done':'next');
    }else if(root.hasAttribute('data-cue')){
      root.removeAttribute('data-cue');root.removeAttribute('data-step');
    }
    set(root,'data-auto',q.auto);
    set(root,'data-cam',q.cam);
    put('speed',q.mph.toFixed(1));
    set($('pointer'),'transform','rotate('+(q.mph/8.6*251-125.5)+' 60 60)');
    if(zen)set($('power'),'data-state','normal');
    if(zen){
      if(q.driver!==pictured)showDriver(q.driver);
      transfer(q);
      set($('pilot'),'aria-pressed',q.auto);
      set(document.querySelector('[data-do=beacons]'),'aria-pressed',q.beacons);
      const stop=locate(q.s);
      put('here',stop.label);
      if(!$('route-menu').hidden){
        for(const b of document.querySelectorAll('[data-pace]'))
          set(b,'aria-pressed',q.auto&&Number(b.dataset.pace)===q.pace);
        for(const item of document.querySelectorAll('[data-stop]'))
          set(item,'aria-current',Number(item.dataset.stop)===stop.s?'location':'false');
        set($('truck-pin'),'transform','translate('+(14+q.blocks/BLOCKS*332).toFixed(2)+' 0)');
      }
      put('cam-name',labels[q.cam]||q.cam);
      if(!$('view-menu').hidden)markView(q.cam);
    } else {
      put('switch-view',q.cam==='cab'?'Chase view':'Cab view');
      put('done',format(q.blocks));
      rewards(q);
      put('elapsed',clock(q.elapsed));
      const ratio=q.blocks/BLOCKS;
      set($('road-progress'),'stroke-dasharray',ratio+' 1');
      set($('progress-dot'),'cx',2+ratio*216);
      const strain=Math.round(100*q.strain);
      put('strain-num',strain+'%');
      set($('strain'),'aria-valuenow',strain);
      $('strain').style.setProperty('--work',strain+'%');
      const state=q.strain>.71?'hot':q.strain>.44?'caution':'normal';
      set($('power'),'data-state',state);
      put('strain-action',l?.stage===3?(l.cooled>.15?'Cooling hinges':'Practice overload'):loadHint(q));
      const msg=hint(q);
      const job=q.dispatch?.job,coach=$('coach');
      if(job){
        set(coach,'data-alert',job.done?(job.success?'clear':'miss'):job.inBand?'good':job.warning?'ahead':'live');
        coach.style.setProperty('--fill',job.fill.toFixed(3));
      }else if(coach.hasAttribute('data-alert'))coach.removeAttribute('data-alert');
      if(msg!==prevHint){$('coach').innerHTML=msg;prevHint=msg;}
      $('coach').hidden=!msg||(!job&&q.time<timer);
    }
    const error=meterReading(q,offset(q));
    $('alignment').hidden=zen&&q.auto;
    if(!$('alignment').hidden){
      const inches=Math.abs(error)*39.37;
      const fog=q.weather==='fog',lost=error===null;
      const off=!fog&&l?.stage!==0&&Math.abs(error)>=CLEAN_LIMIT;
      const prompt=fog?(lost?'Wall offset':'Delayed offset'):off?(error>0?'← Steer left':'Steer right →'):'Wall offset';
      put('align-label',prompt);
      put('displacement',lost?'Signal lost':(inches<.05?'':error<0?'−':'+')+inches.toFixed(1)+' in');
      set($('alignment'),'data-good',!off);
      set($('alignment'),'data-fog',fog);
      set($('alignment'),'data-lost',lost);
      $('needle').style.left=(50+clamp(error,-.71,.71)*60)+'%';
      wind(q);
    }
    $('notice').hidden=q.time>=timer;
  }
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#look'))views(false);
    if(!e.target.closest('#journey'))locations(false);
  });
  $('hud').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.do==='open-views')views($('view-menu').hidden);
    else if(b.hasAttribute('data-group'))cameraPage(Number(b.dataset.group));
    else if(b.dataset.view) {
      views(false);action('view',b.dataset.view);
      if(!e.detail)$('pick-view').focus({preventScroll:true});
    }
    else if(b.dataset.pace){
      action('pace',Number(b.dataset.pace));
      if(!e.detail)$('jump').focus({preventScroll:true});
    }
    else if(b.dataset.stop) {locations(false);action('travel',Number(b.dataset.stop));}
    else if(b.dataset.do)action(b.dataset.do);
    if(e.detail>0)b.blur();
  });
  for(const b of document.querySelectorAll('[data-pad]')){
    const key=b.dataset.pad;
    b.addEventListener('pointerdown',e=>{
      e.preventDefault();
      b.setPointerCapture(e.pointerId);b.classList.add('pressed');touch(key,true,e);
    });
    const release=e=>{b.classList.remove('pressed');touch(key,false,e);};
    b.addEventListener('lostpointercapture',release);
    b.addEventListener('pointerup',release);
    b.addEventListener('pointercancel',release);
  }
  return {update,notify,views,locations,keyLight};
}
