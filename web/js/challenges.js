// The radio dispatches jobs by road station. A slow crossing has all the
// same opportunities, and the warning for a seam never runs out at rest.
import {clamp,seeded,smooth} from './road.js';
import {rates} from './conditions.js';

export const kinds=['joint','gull','call','convoy'];
export const challengeAward=300;
const names={joint:'joint',gull:'gull',call:'radio call',convoy:'convoy',gust:'gust'};

export function planShift(q,seed=Math.floor(Math.random()*4294967296)){
  const random=seeded(seed),queue=[];
  const take=(from,except)=>{
    let i=Math.floor(random()*from.length);
    if(from.length>1&&from[i]===except)i=(i+1)%from.length;
    return from.splice(i,1)[0];
  };
  // Everyone sees all four, even on the five-event sunny route. One
  // extra in each half in rain. Two in each half in the fog.
  const slots=Array(9),bag=kinds.slice();
  for(let i=0;i<=8;i+=2)slots[i]=take(bag.length?bag:kinds.slice(),slots[i-2]);
  const extra=random()<.5?1:3,other=random()<.5?5:7;
  // Leave room for 10.42 seconds of warning, action and feedback even
  // at the maximum 8.6 mph (25.2 m/s with the shift clock).
  const origin=random()<.5?-80:0;
  for(let i=0;i<9;i++){
    const kind=slots[i]||take(kinds.filter(k=>k!==slots[i-1]&&k!==slots[i+1]));
    const level=!(i%2)?0:i===extra||i===other?1:2;
    const center=origin+(i-4)*320+random()*50-25;
    // Normal seams sit at whole 80 m intervals. The front axle crosses
    // 5.253 m before the vehicle's measuring point.
    const target=kind==='joint'?Math.round(center/80)*80-5.253:center;
    queue.push({kind,level,target,dir:random()<.5?-1:1});
  }
  q.dispatch={seed,queue,index:0,job:null,gusting:false,nextGust:0};
  q.incidents={gust:0,joint:0,gull:0,convoy:0,call:0,cleared:0};
  q.dispatchLog=[];
  q.bump=q.kick=0;
  return q;
}
function startJob(q,slot,onEvent){
  const {kind}=slot;
  const job=q.dispatch.job={...slot,start:q.time,age:0,warning:true,
    lead:kind==='joint'?slot.target-q.s:2.85,fill:1,
    done:false,success:false,held:0,miss:0,mirrors:q.donations};
  q.incidents[kind]++;
  onEvent('dispatch',kind);
  return job;
}
function closeJob(q,a,success,onEvent){
  a.done=true;
  a.end=q.time;
  a.success=success;
  a.fill=success?1:0;
  if(success){
    q.incidents.cleared++;
    q.points+=challengeAward;
    const extra=challengeAward*(rates[q.weather]-1);
    q.weatherExtra+=extra;
    a.paid=challengeAward+extra;
  }
  // Index the most recently seated block. Misses carry a zero reward.
  q.dispatchLog.push([a.kind,Math.max(0,q.placed-1),a.paid||0]);
  onEvent(success?'clear':'miss',a.kind);
}
export function runDispatch(q,dt,onEvent){
  const d=q.dispatch;
  if(q.gust<.33)d.gusting=false;
  if(!d.gusting&&q.gust>=.56&&q.time>d.nextGust){
    d.gusting=true;d.nextGust=q.time+2.45;
    q.incidents.gust++;
  }
  q.bump*=Math.exp(-dt*6);
  q.kick*=Math.exp(-dt*5.3);
  let a=d.job;
  if(a?.done){
    if(q.time-a.end<1.94)return;
    d.job=a=null;
  }
  while(!a&&d.index<d.queue.length){
    const slot=d.queue[d.index];
    if(q.s<slot.target-74)return;
    d.index++;
    const tier=q.weather==='fog'?2:q.weather==='rain'?1:0;
    if(slot.level>tier||q.s>=slot.target)continue;
    a=startJob(q,slot,onEvent);
  }
  if(!a)return;
  a.age=q.time-a.start;
  if(a.kind==='joint'){
    const ahead=a.target-q.s;
    a.fill=clamp(ahead/a.lead);
    a.inBand=q.mph<6.05;
    if(ahead>0)return;
    a.warning=false;
    q.bump=a.inBand?.23:1;
    if(!a.inBand){
      q.kick=a.dir*(.66+.59*clamp((q.mph-6.05)/2.13));
      q.strain=clamp(q.strain+.045+.049*Math.abs(q.kick));
      q.overwork='speed';
    }
    closeJob(q,a,a.inBand,onEvent);
    return;
  }
  const live=a.age-a.lead;
  a.warning=live<0;
  a.fill=clamp(-live/a.lead);
  if(a.kind==='gull'){
    // A pre-emptive honk scares the bird away during its approach.
    if(q.lastHorn>=a.start)closeJob(q,a,true,onEvent);
    else if(live>=3.86)closeJob(q,a,false,onEvent);
    else if(!a.warning)a.fill=1-live/3.86;
  }else if(a.kind==='call'){
    const fast=a.dir>0;
    a.inBand=fast?q.mph>=6.45&&q.mph<7.05:q.mph>=4.95&&q.mph<6.05;
    if(a.warning)return;
    // Allow small finger corrections at the edge of the indicated band.
    if(a.inBand){a.held+=dt;a.miss=0}
    else if((a.miss+=dt)>.24)a.held=Math.max(0,a.held-2*dt);
    a.fill=clamp(a.held/3);
    if(a.held>=3||live>=5.63)closeJob(q,a,a.held>=3,onEvent);
  }else{
    if(a.warning)return;
    a.fill=clamp(1-live/4.18);
    if(live>=4.18)closeJob(q,a,a.mirrors===q.donations,onEvent);
  }
}
// Ease both passing lanes inward over a second. Every vehicle still
// leaves 14 cm for a centered operator. Ease back before resolution.
export function squeeze(q){
  const a=q.dispatch?.job;
  if(!a||a.kind!=='convoy'||a.done)return 0;
  const t=a.age-a.lead;
  return smooth(0,.82,t)*smooth(4.15,3.32,t);
}

export function summary(q){
  const stats=q.incidents;
  if(!stats)return;
  const total=kinds.reduce((n,k)=>n+stats[k],0);
  if(!total&&!stats.gust)return;
  const list=['gust',...kinds].filter(k=>stats[k]).map(k=>stats[k]+' '+names[k]+(stats[k]===1?'':'s')).join(' · ');
  return {list,total,cleared:stats.cleared};
}
