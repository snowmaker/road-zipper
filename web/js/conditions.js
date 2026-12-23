// Score each landing in the weather in which it happened. Completion
// bonuses use the fraction of the wall moved in each kind of weather.
export const rates={sunny:1,golden:1,rain:1.25,fog:1.5};
export const difficulty={rain:'Tough',fog:'Hard mode'};
export function weatherValue(q,points){
  if(q.mode!=='shift')return;
  if(q.weather==='fog')q.fogCount++;
  if(q.weather==='rain')q.rainCount++;
  q.weatherExtra+=points*(rates[q.weather]-1);
}
export function weatherBonus(q,finish=0){
  return Math.round(q.weatherExtra+finish*(q.rainCount*.25+q.fogCount*.5)/Math.max(1,q.placed));
}
export function weatherName(q){
  if(q.fogCount===q.placed&&q.placed)return 'Karl ×1.5';
  if(q.rainCount===q.placed&&q.placed)return 'Rain ×1.25';
  return q.rainCount||q.fogCount?'Mixed weather':'';
}
// Neither instrument has a separate supply of exact readings in fog.
// The transmitter takes a sample, waits for a return, flashes it once
// and drops out before taking the next sample.
export function sense(q,actual){
  if(q.weather!=='fog'){q.sensor=null;return}
  let s=q.sensor;
  if(!s||q.time>=s.next){
    const wobble=Math.sin(1.749*q.time);
    s=q.sensor={at:q.time,ready:q.time+.68+.13*wobble,next:q.time+1.94+.29*wobble,
      value:Math.round(actual/.0127)*.0127,block:q.blocks,visible:false};
  }
  s.visible=q.time>=s.ready&&q.time<s.ready+.76;
}
export function meterReading(q,actual){
  return q.weather==='fog'?(q.sensor?.visible?q.sensor.value:null):actual;
}
