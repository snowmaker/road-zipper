// The rail is a power-assisted steering control. Its blue band shows the
// steering trim that cancels a bend or a crosswind. Hand position is held
// between taps. Every block still goes through drive() and the same conveyor.
import {clamp, mix, seeded, smooth, START, FINISH, BLOCKS} from './road.js';
import {landed,score} from './drive.js';

const tolerance=.205;
// Normalized travel goes from -1 to 1. The band is twice the allowable
// error, so 48 / travel in CSS pixels gives its minimum half-width here.
export function sizeBand(m,travel){
  if(!m||travel<=0)return;
  m.minTolerance=48/travel;
  m.tolerance=Math.max(m.minTolerance,tolerance-.018*m.storm);
}
export const duration=78;
const cruise=6.5;
const guideKey='zipper.touch.tutorial.v1';
const bestKey='zipper.touch.best.v1';
let taught=false, sessionBest=0;
export function needsGuide(){
  try{taught ||= localStorage.getItem(guideKey)==='1'}catch{}
  return !taught;
}
export function mobileBest(){
  try{
    const saved=Number(localStorage.getItem(bestKey));
    if(Number.isSafeInteger(saved)&&saved>sessionBest)sessionBest=saved;
  }catch{}
  return sessionBest;
}
export function completeGuide(){
  taught=true;
  try{localStorage.setItem(guideKey,'1')}catch{}
}

// Clock the course by actual station, so the tower shelter and the turn
// onto the Marin approach stay in the same places even during recovery.
function course(seed){
  const random=seeded(seed);
  const path=[[0,0],[2.8,0],[6.7,.44],[10,.08],[12,0]];
  let side=random()>.5?1:-1;
  for(const [start,end] of [[12,24],[28,50],[54,65]]){
    const n=Math.round((end-start)/3.55);
    for(let i=0;i<n;i++){
      const length=(end-start)/n;
      const t=start+(i+.76+random()*.23)*length;
      const cross=(.37+.29*random())*side;
      path.push([t,cross]);
      side*=-1;
    }
    path.push([end+1.7,0]);
  }
  path.push([70,-.54],[73,-.56],[76,.27],[78,.10]);
  return path;
}
function trim(m,q,dt){
  const age=duration*(q.s-START)/(FINISH-START);
  const path=m.path;
  while(m.leg<path.length-2&&age>path[m.leg+1][0])m.leg++;
  const [t,a]=path[m.leg],[u,b]=path[m.leg+1];
  const x=smooth(t,u,age);
  // Ease into tougher steering instead of pulling the wheel away if the
  // player changes weather in mid-bend. Practice always uses the wide band.
  const storm=q.weather==='fog'?2:q.weather==='rain'?1:0;
  m.storm+=Math.sign(storm-m.storm)*Math.min(Math.abs(storm-m.storm),1.6*dt);
  m.tolerance=Math.max(m.minTolerance,tolerance-.018*m.storm);
  const scale=1+.103*m.storm;
  m.ahead=b*scale;
  m.gust=age>12&&age<67&&Math.abs(b-a)>.86&&x<.68;
  m.bend=age>67&&age<76;
  return mix(a,b,x)*scale;
}
export function setupShift(q,practice=false,seed=Math.random()*4294967296,previous=null){
  const m=q.thumb={
    path:course(seed),leg:0,knob:practice?-.56:0,goal:practice?.5:0,ahead:0,
    stage:practice?0:null,age:0,moved:false,touches:0,slowing:false,storm:0,tolerance,minTolerance:0,
    towers:0,lastClean:0,lastCount:0,
    rate:practice?2.35:15.68,streakNote:0,flashUntil:0,notice:''
  };
  if(!practice&&previous?.finished){
    m.path[0][1]=m.goal=previous.goal;
    m.knob=previous.knob;
  }
  q.auto=false;
  if(practice){q.s=q.prevS=-347;q.blocks=landed(q.s)}
  return m;
}
export function steerTo(m,x){
  m.knob=clamp(x,-1,1);
  m.moved=true;
  m.touches++;
}
export function signal(m,text,lifetime=1.4){
  m.notice=text;m.flashUntil=m.age+lifetime;
}
function teach(m,dt,event){
  if(m.stage===0){
    if(m.moved&&Math.abs(m.knob-m.goal)<=m.tolerance){
      m.stage=1;m.age=0;m.moved=false;
      event('lesson',1);
    }
  }else if(m.stage===1){
    m.goal=mix(.50,-.53,smooth(.45,3,m.age));
    if(m.age>=2.9&&m.moved&&Math.abs(m.knob-m.goal)<=m.tolerance){
      m.stage=2;m.age=0;
      event('lesson',2);
    }
  }else if(m.age>1.8)m.finished=true;
}
// Use the same signed left/right steering, throttle and brakes that feed
// the desktop transmission. Limit the rate and trim off thumb jitter.
export function assist(q,dt,event){
  const m=q.thumb;
  if(!m||q.result)return {};
  const practice=m.stage!==null;
  m.age+=dt;
  if(practice)teach(m,dt,event);
  else {
    m.goal=trim(m,q,dt);
    if(q.strain>.72&&!m.slowing){
      m.slowing=true;
      signal(m,'Slowing to cool the hinges');
      event('miss','joint');
    }else if(q.strain<.24)m.slowing=false;
    const reached=q.s>=640?2:q.s>=-640?1:0;
    const milestone=Math.floor(q.streak/250);
    if(reached>m.towers){
      const percent=Math.round(100*(q.clean-m.lastClean)/Math.max(1,q.placed-m.lastCount));
      signal(m,(reached===1?'South':'North')+' tower · '+percent+'% on line',2.3);
      m.towers=reached;m.lastClean=q.clean;m.lastCount=q.placed;
      event('clear','tower');
    }else if(milestone>m.streakNote&&m.flashUntil<=m.age){
      signal(m,(250*milestone).toLocaleString('en-US')+' in a row!');
      event('clear','streak');
    }
    m.streakNote=milestone;
  }
  const delta=m.knob-m.goal;
  const slip=clamp((Math.abs(delta)-m.tolerance+.118)*.94);
  const desired=Math.sign(delta)*Math.min(.605,slip)*(m.slowing?.34:1);
  const wheel=clamp((desired-q.error)*8.1-q.heading*54,-1,1);
  const target=practice?(m.stage===0?0:m.stage===1&&m.age>6?0:5.3):m.slowing?4.3:cruise;
  const gas=clamp((target-q.mph-.12*q.accel)*1.75);
  const brake=clamp((q.mph-target-.11)*1.45);
  return {up:gas,down:brake,left:Math.max(0,-wheel),right:Math.max(0,wheel)};
}

export function gradeWall(q){
  const result=score(q);
  const accuracy=q.clean/BLOCKS;
  const smoothness=clamp(1-(q.damage/Math.max(12,q.rolling))*.68);
  const mark=Math.max(0,Math.round(100*clamp(.67*accuracy+.17*result.line+.1*smoothness+.06*result.streak)-Math.min(q.donations,5)));
  const grade=mark>=96?'A+':mark>=90?'A':mark>=77?'B':mark>=60?'C':'D';
  return {points:result.points,grade,accuracy,smoothness,mark};
}
export function finishMobile(q){
  const result=q.mobileReport=gradeWall(q);
  result.best=result.points>mobileBest();
  sessionBest=Math.max(sessionBest,result.points);
  try{localStorage.setItem(bestKey,String(sessionBest))}catch{}
  return result;
}
