// A real, unscored patch of deck. Drive and wall placement use the same
// hinge model as a Shift, at a pace suited to watching a single panel.
import {createState,drive,landed,offset} from './drive.js';
import {clamp,smooth} from './road.js';

const key='zipper.tutorial.v1';
let seen=false;
export function trained(){
  try{seen=seen||localStorage.getItem(key)==='1'}catch{}
  return seen;
}
export function practice(weather){
  // A deliberate exit, skip, or reload should not lock someone back into
  // practice. The replay command is available even when storage is blocked.
  seen=true;
  try{localStorage.setItem(key,'1')}catch{}
  const q=createState('shift','sunny');
  q.s=q.prevS=-359;
  q.blocks=landed(q.s);
  q.lesson={stage:0,age:0,roll:0,aim:false,neutral:false,stroke:0,turn:0,
    cooled:0,steady:0,weather,complete:false};
  return q;
}
function advance(l){
  l.stage++;l.age=0;
}
const abs=Math.abs;
export function teach(q,raw,dt,event){
  const l=q.lesson;
  if(l.complete)return;
  const gas=raw.up>.085,brake=raw.down>.085;
  const stick=(raw.right||0)-(raw.left||0);
  const steer=abs(stick)>.05;
  const input={},stage=l.stage;
  // Wait for a real pedal. The learner can let go and try again.
  if(l.stage===0){
    if(gas){
      l.roll+=dt;
      if(q.mph<5.64)input.up=1;
    }else if(l.age>8)input.down=1;
    // Set up a visible drift only after the first turn of the wheels.
    q.error=.234*smooth(.68,1.7,l.roll);
    if(l.roll)l.age+=dt;
    if(l.age>=2.68&&l.roll>1.72)advance(l);
  }else{
    l.age+=dt;
    // Keep the camera over the teaching stretch if a player steps away.
    const park=l.stage===1?(!l.aim||steer):l.stage===2?!l.turn:l.stage===3&&l.cooled<=.15;
    if(l.age>8&&park&&!(l.stage===1&&stick*q.error<0))input.down=1;
    else if(l.stage<3&&q.mph<5.22)input.up=.7;
    if(l.stage===1){
      if(steer&&stick*q.error<0)l.aim=true;
      if(steer){
        input.left=.88*(raw.left||0);input.right=.88*(raw.right||0);
      }else if(l.aim)center(q,input);
      if(l.aim&&abs(offset(q))<.114)l.steady+=dt;
      else l.steady=0;
      if(l.age>4.58&&l.steady>.41)advance(l);
    }else if(l.stage===2){
      if(!steer)l.neutral=true;
      if(!l.turn&&l.neutral&&steer){
        l.turn=Math.sign(stick);l.stroke=.001;
      }
      if(l.turn){
        l.stroke+=dt;
        // Carry even a short tap across two hinges, then show how the
        // blocks stay where they landed as the operator straightens up.
        if(l.stroke<.57)input[l.turn>0?'right':'left']=.92;
        else center(q,input);
      }
      if(l.age>5.5&&l.stroke>2.85)advance(l);
    }else if(l.stage===3){
      center(q,input);
      if(l.age<2.8)input.up=1;
      if(l.age>=2.8&&brake){
        input.down=1;
        l.cooled+=dt;
      }
      if(l.cooled>.15)l.steady+=dt;
      else l.steady=0;
      if(l.age>5.25&&l.steady>2.22)advance(l);
    }else{
      center(q,input);
      if(q.mph>6.94)input.down=.53;
      if(l.age>2.41)l.complete=true;
    }
  }
  if(stage!==l.stage)event('lesson',l.stage);
  drive(q,input,dt,event);
  if(l.stage===3){
    // A short, controlled load test. The pressure relief valve limits
    // the peak and gives the operator unlimited time to find the brake.
    q.strain=(.07+.89*smooth(.14,2.78,l.age))*(1-.94*smooth(0,1.84,l.steady));
    q.overwork='speed';
  }
}
function center(q,input){
  const turn=clamp(-4.8*q.error-72*q.heading,-.87,.87);
  input[turn<0?'left':'right']=abs(turn);
}
export function cue(q){
  const l=q.lesson;
  if(l.stage===0)return 'roll';
  if(l.stage===1){
    if(l.aim&&abs(offset(q))<.114)return 'steady';
    if(l.age<2.27)return 'steer';
    return q.error>0?'left':'right';
  }
  if(l.stage===2)return l.turn?'trail':l.age<1.89?'wall':'bend';
  if(l.stage===3)return l.age<2.8?'strain':l.cooled>.15?'cool':'brake';
  return 'cruise';
}
