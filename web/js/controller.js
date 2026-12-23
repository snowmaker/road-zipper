// Standard Gamepad layout only. A centered controller can stay connected
// without affecting a keyboard run or taking the operator out of autopilot.
const keys=['a','b','x','y','lb','rb','','','view','menu','ls','rs','up','down','left','right'];
const value=b=>Math.max(0,Math.min(1,Number(b?.value)||(b?.pressed?1:0)));
const pedal=b=>Math.max(0,(value(b)-.037)/.963);
const bits=(g,i)=>value(g.buttons[i])>.55?1<<i:0;
const empty=()=>({mask:0,up:0,down:0,left:0,right:0});
export function readGamepad(g,out=empty()) {
  const axis=Math.max(-1,Math.min(1,Number(g.axes[0])||0));
  const t=Math.max(0,(Math.abs(axis)-.147)/.853);
  const stick=Math.sign(axis)*t*(.44+.56*t);
  out.up=pedal(g.buttons[7]);
  out.down=pedal(g.buttons[6]);
  out.mask=0;
  for(let i=0;i<keys.length;i++)if(keys[i])out.mask|=bits(g,i);
  out.left=out.mask&16384?1:Math.max(0,-stick);
  out.right=out.mask&32768?1:Math.max(0,stick);
  return out;
}
const $=id=>document.getElementById(id);
const overlay=q=>q.paused||q.cinematic||q.photo||q.review||q.result||q.mode==='title';
const storage='zipper.rumble.v1';
export function createController(command,disconnect) {
  const scratch=empty();
  let current=-1,prior=0,connected=false,using=false,suspend=false,coasting=false;
  let canRead=typeof navigator.getGamepads==='function',actuator,blocked=false;
  let lastBuzz=-100,clock=0,push=true;
  try{push=localStorage.getItem(storage)!=='off'}catch{}
  $('rumble').checked=push;
  $('rumble').onchange=()=>{
    push=$('rumble').checked;
    try{localStorage.setItem(storage,push?'on':'off')}catch{}
    if(push)pulse(76,.28,.095);
  };
  function device(on){
    if(using===on)return;
    using=on;
    document.documentElement.toggleAttribute('data-controller',on);
    $('perspective').querySelector('kbd').textContent=on?'RB':'C';
    $('photo-help').textContent=on?'D-pad to orbit · LB / RB zoom · LS frame · A save':'Drag to move · Scroll to zoom · Click to focus';
    document.querySelector('.review-tip').textContent=on?'← → One block · LB / RB 50 blocks · X Camera · B Back':'Drag to inspect · Arrow keys move one block';
    for(const key of $('playset').querySelectorAll('kbd')){
      key.dataset.original??=key.textContent;
      key.textContent=on?({H:'A',B:'Y',V:'B',G:'↓',F:'↑'})[key.dataset.original]:key.dataset.original;
    }
  }
  for(const type of ['pointerdown','keydown'])addEventListener(type,()=>device(false),{capture:true});
  function pulse(duration,weakMagnitude,strongMagnitude) {
    if(!actuator||blocked||!push||document.hidden)return;
    const fail=()=>{blocked=true;$('feedback').hidden=true};
    try{
      const effect=actuator.playEffect('dual-rumble',{startDelay:0,duration,weakMagnitude,strongMagnitude});
      effect?.catch(fail);
    }catch{fail()}
  }
  function vibrate(name,index,q) {
    if(!using||!actuator||!push||q.photo||q.cinematic||q.paused||q.auto)return;
    if(name==='mirror')pulse(137,.414,.382);
    else if(name==='miss'&&index==='joint')pulse(165,.42,.50);
    else if(name==='clear'&&index==='joint')pulse(83,.12,.13);
    else if(name==='finish')pulse(198,.25,.32);
    else if(name==='land'&&(q.mode!=='shift'||index%4===0)&&clock-lastBuzz>112){
      lastBuzz=clock;
      pulse(48,.217,.052+q.strain*.11);
    }
  }
  function poll(ms,q) {
    if(!canRead)return;
    let slots;
    try{slots=navigator.getGamepads()}catch{canRead=false;slots=[]}
    clock=ms;
    let g=null;
    for(const item of slots){
      if(!item||item.connected===false||item.mapping!=='standard')continue;
      if(!g||item.index===current)g=item;
      if(item.index===current)break;
    }
    if(connected&&(!g||g.index!==current)){
      if(using)disconnect(q);
      current=-1;connected=false;prior=0;actuator=null;suspend=coasting=false;
      $('feedback').hidden=true;
      device(false);
    }
    if(!g)return;
    if(!connected){
      device(true);
      current=g.index;connected=true;blocked=false;
      actuator=typeof g.vibrationActuator?.playEffect==='function'?g.vibrationActuator:null;
      $('feedback').hidden=!actuator;
    }
    const pad=readGamepad(g,scratch);
    const edge=pad.mask&~prior;
    prior=pad.mask;
    if(document.hidden||!document.hasFocus()){
      if(using&&!suspend)disconnect(q);
      suspend=true;
      return;
    }
    const moving=Math.max(pad.up,pad.down,pad.left,pad.right);
    if(suspend){
      if(!moving&&!pad.mask)suspend=false;
      return;
    }
    if(edge||moving>.025)device(true);
    if(!using)return;
    const before=overlay(q);
    for(let i=0;i<keys.length;i++)if(edge&(1<<i)){
      command(keys[i]);
      if(before||overlay(q))break;
    }
    // Continue reading menu buttons while steering or a pedal is held.
    // On return, wait for neutral before accepting new driving input.
    if(!moving)coasting=false;
    if((before||overlay(q))&&moving)coasting=true;
    if(before||overlay(q)||coasting)return;
    if(!moving)return;
    return pad;
  }
  return {poll,vibrate};
}

// Dialog navigation wraps around the currently enabled buttons. The
// controls are the same DOM buttons used by the pointer and keyboard.
function navigate(ids,key,back){
  const items=ids.map($).filter(el=>el.getClientRects().length&&!el.disabled);
  if(!items.length)return;
  const at=Math.max(0,items.indexOf(document.activeElement)),node=items[at];
  const adjust=dir=>{
    node.selectedIndex=(node.selectedIndex+dir+node.length)%node.length;
    node.dispatchEvent(new Event('change'));
    node.focus();
  };
  if(key==='b'||key==='menu')back();
  else if(key==='a'){
    if(node.tagName==='SELECT')adjust(1);else node.click();
  }else if(node.tagName==='SELECT'&&(key==='left'||key==='right')){
    adjust(key==='left'?-1:1);
  }else if(['up','down','left','right'].includes(key)){
    const inc=key==='up'||key==='left'?-1:1;
    items[(at+inc+items.length)%items.length].focus();
  }
}
export function padCommand(q,key,{picker,pause,resume,action,inspection,photo,cinema,director,start,manual,sky}){
  const yes=key==='a',back=key==='b',menu=key==='menu';
  const kbd=code=>({code,shiftKey:key==='lb'||key==='rb',preventDefault(){}});
  if(picker?.open){
    if(yes||back||menu)picker.close();
    else if(key==='left'||key==='lb')picker.step(-1);
    else if(key==='right'||key==='rb')picker.step(1);
  }else if($('manual').open){
    if(yes||back||menu||key==='y')$('manual').close();
    if(key==='down'||key==='up')$('manual').scrollBy({top:key==='down'?140:-140,behavior:'smooth'});
  }else if($('leaders').open){
    const ids=['back',...Array.from($('past').querySelectorAll('[data-rank]'),node=>'rank-'+node.dataset.rank)];
    navigate(ids,key,()=>$('leaders').close());
  }else if(q.review){
    if(yes)$('peak').click();
    else inspection.key(kbd(({x:'KeyC',left:'ArrowLeft',right:'ArrowRight',lb:'ArrowLeft',rb:'ArrowRight',
      up:'Home',down:'End',ls:'PageUp',rs:'PageDown',menu:'Escape',b:'Escape'})[key]));
  }else if($('report').open){
    if(key==='x')$('review-wall').click();
    else if(key==='y')$('save-report').click();
    else if(key==='view'&&!$('top-shifts').hidden){
      const list=$('top-shifts');
      list.open=!list.open;
      if(list.open)list.scrollIntoView({block:'nearest'});
      else $('retry').focus();
    }
    else navigate(['retry','home','review-wall','save-report'],key,()=>$('home').click());
  }else if($('panel').open){
    if(key==='y')manual();
    else navigate(['resume','restart','learn','replay-tutorial','exit','pause-driver','quality','rumble'],key,resume);
  }else if(q.mode==='title'){
    if(yes||menu)start('shift');
    else if(key==='x')start('zen');
    else if(key==='rs')$('title-driver').click();
    else if(key==='ls'&&!$('again').hidden)$('again').click();
    else if(key==='y')manual();
    else if(key==='lb'||key==='rb')sky(key==='rb'?1:-1);
    else if(key==='view'&&!$('best').hidden)$('best').click();
  }else if(q.result&&q.mode==='shift'){
    if(yes||back||menu)pause();
  }else if(q.photo){
    photo.key(kbd(({b:'Escape',menu:'Escape',a:'Enter',x:'KeyR',y:'KeyG',ls:'KeyC',lb:'Minus',rb:'Equal',
      left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',view:'KeyU'})[key]));
  }else if(q.cinematic){
    if(back||menu||key==='view')cinema(false);
    else if(key==='lb'||key==='left')director.step(q,-1);
    else if(key==='rb'||key==='right')director.step(q,1);
    else if(key==='y')sky(1);
    else if(key==='rs')action('photo');
  }else if(menu)pause();
  else if(q.lesson&&key==='view')action('skip-lesson');
  else if(key==='lb'||key==='rb')action('view',key==='rb'?1:-1);
  else if(key==='rs'&&q.mode==='zen')action('photo');
  else if(key==='ls'&&q.mode==='zen')action('switch-group');
  else if(key==='view'&&q.mode==='zen')action('cinema');
  else {
    const button={a:'honk',b:'wave',x:'auto',y:'beacons',up:'foghorn',down:'gulls'}[key];
    if(button)action(button);
  }
}
