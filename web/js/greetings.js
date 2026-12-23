import {clamp,smooth} from './road.js';

// Choose an actual approaching neighbor. The return gesture follows that
// driver's speed and stays in sync with the passing car after a stop.
export function greetings(cars) {
  let car=null,owner=null,when=-99,called=false;
  function respond(q,c,at) {
    car=c;owner=q;when=at;called=false;
  }
  function call(q){
    if(q.shot?.name==='crew')return;
    if(q===owner&&q.time-when<1.46)return;
    const pickup=q.cam==='pickup'||q.cam==='block';
    const cab=q.cam==='cab';
    let cost=Infinity;
    for(const c of cars) {
      if(c.j!==2&&c.j!==3)continue;
      const rate=(c.v+(q.mode==='shift'&&c.dir>0?10:0))*c.dir-q.speed;
      const dist=c.s-q.s;
      if(Math.abs(dist)>79||Math.abs(rate)<1.2)continue;
      const arrival=((cab?8.3:pickup?-4.2:-2.9)-dist)/rate;
      if(arrival<-.04||arrival>2.34)continue;
      const rank=Math.abs(arrival-.88)+((pickup?c.dir>0:c.dir<0)?0:.57);
      if(rank>=cost)continue;
      cost=rank;
      respond(q,c,q.time+clamp(arrival-.456,.156,1.75));
    }
  }
  function update(q,onEvent) {
    if(!car)return;
    const age=q.time-when;
    if(owner!==q||age>1.39){
      car=null;owner=null;return;
    }
    if(age>=.23&&!called){
      onEvent('reply',car);
      called=true;
    }
  }
  function pose(attr,j,c,q,d) {
    const age=c===car?q.time-when:-1;
    const raised=smooth(0,.24,age)*(1-smooth(.96,1.36,age));
    const glance=clamp(1-Math.abs(d)/14)*.354+.164*raised;
    const swing=(-.019+.188*Math.sin(14.47*age))*raised;
    const blink=.934*smooth(.095,.017,Math.abs((q.time+c.offset)%4.3-3.1));
    attr.setXYZW(j,glance+.038*Math.sin(q.time*2+c.offset),raised*1.32,swing,blink);
  }
  return {call,update,pose,respond};
}
