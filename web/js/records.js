import {BLOCKS,FINISH} from './road.js';
import {createState,END_AT,FLIP_AT,score} from './drive.js';
import {skyOptions} from './icons.js';
import {operator} from './drivers.js';
import {kinds} from './challenges.js';

const store='zipper.shifts.v1';
const grades=['A+','A','B','C','D'];
const metrics=['clean','longest','points','donations','damage','rolling','sumSq'];
const bonusFields=['weatherExtra','rainCount','fogCount'];
let memory=[],cached=null,session=false;
function valid(r){
  return Number.isFinite(r?.points)&&r.points>=0&&grades.includes(r.grade)&&
    Number.isFinite(r.seconds)&&r.seconds>0&&Object.hasOwn(skyOptions,r.weather);
}
export function records(){
  if(!session){
    try{
      const text=localStorage.getItem(store);
      if(text!==cached){
        const rows=JSON.parse(text);
        memory=Array.isArray(rows)?rows.filter(valid).slice(0,5):[];
        cached=text;
      }
    }catch{}
  }
  return memory;
}
export function saveResult(q){
  if(q.mode!=='shift'||q.result!=='complete'||q.history)return;
  const {points,grade}=score(q);
  const item={points,grade,seconds:q.elapsed,weather:q.weather};
  // Keep all 3,517 original Float32 offsets, down to the bit. One wall
  // costs 18,760 ASCII characters. Only the best five survive a restart.
  if(q.placed===BLOCKS){
    const run=item.run={driver:operator(q.driver).id,error:q.error,heading:q.heading,beacons:q.beacons};
    for(const k of metrics)run[k]=q[k];
    for(const k of bonusFields)run[k]=q[k];
    if(q.incidents)run.incidents={...q.incidents};
    if(q.dispatchLog?.length)run.events=q.dispatchLog;
    run.wall=btoa(String.fromCharCode(...new Uint8Array(q.deposits.buffer)));
  }
  const rows=[...records(),item].sort((a,b)=>b.points-a.points||a.seconds-b.seconds);
  q.history={best:rows[0]===item,rank:rows.indexOf(item),stored:false};
  memory=rows.slice(0,5);
  try{
    const text=JSON.stringify(memory);
    localStorage.setItem(store,text);
    cached=text;session=false;q.history.stored=true;
  }catch{session=true}
}

// Score-only entries from older editions still rank. Only an intact run
// with a matching score can reopen the report and drive its inspection.
export function recall(item,rank){
  const run=item?.run;
  if(!valid(item)||typeof run?.wall!=='string'||run.wall.length!==4*Math.ceil(BLOCKS*4/3))return;
  if(!metrics.every(k=>Number.isFinite(run[k])&&run[k]>=0))return;
  if(run.clean>BLOCKS||run.longest>run.clean)return;
  const q=createState('shift',item.weather);
  try{
    const bytes=atob(run.wall);
    const dest=new Uint8Array(q.deposits.buffer);
    if(bytes.length!==dest.length)return;
    for(let i=0;i<dest.length;i++)dest[i]=bytes.charCodeAt(i);
  }catch{return}
  let sum=0;
  for(const x of q.deposits){
    if(!(Math.abs(x)<=.85))return;
    sum+=x*x;
  }
  if(Math.abs(run.sumSq-sum)>1e-6*Math.max(1,sum))return;
  if(Number.isFinite(run.error)&&Math.abs(run.error)<=.71)q.error=run.error;
  if(Number.isFinite(run.heading)&&Math.abs(run.heading)<=.1)q.heading=run.heading;
  q.driver=operator(run.driver).id;
  q.beacons=run.beacons!==false;
  for(const k of metrics)q[k]=run[k];
  // Existing bests predate weather scoring.
  for(const k of bonusFields){
    if(run[k]===undefined)continue;
    if(!Number.isFinite(run[k])||run[k]<0)return;
    q[k]=run[k];
  }
  if(q.rainCount+q.fogCount>BLOCKS||q.weatherExtra>q.points*.5)return;
  if(run.incidents){
    const stats=run.incidents;
    const fields=['gust','cleared',...kinds];
    const good=fields.every(k=>Number.isSafeInteger(stats[k])&&stats[k]>=0&&stats[k]<=(k==='gust'?9999:9));
    const n=kinds.reduce((sum,k)=>sum+Number(stats[k]),0);
    if(good&&n<=9&&stats.cleared<=n)q.incidents=stats;
    const log=run.events;
    if(q.incidents&&Array.isArray(log)&&log.length===n&&log.every((entry,i)=>
      Array.isArray(entry)&&entry.length===3&&kinds.includes(entry[0])&&
      Number.isInteger(entry[1])&&entry[1]>=0&&entry[1]<BLOCKS&&(!i||entry[1]>log[i-1][1])&&
      [0,300,375,450].includes(entry[2])))q.dispatchLog=log;
  }
  Object.assign(q,{
    s:FINISH,prevS:FINISH,blocks:BLOCKS,placed:BLOCKS,
    time:item.seconds+END_AT,elapsed:item.seconds,finishTime:END_AT,
    result:'complete',flipped:true,flipTime:END_AT-FLIP_AT,paused:true,
    history:{best:rank===0,rank,stored:!session,archive:true}
  });
  const total=score(q);
  if(total.points===item.points&&total.grade===item.grade)return q;
}
