// Sample the game's completed render loop. A browser can keep sending
// animation callbacks while the renderer is waiting for its GPU fence.
export const scenes=[
  ['Chase','chase','sunny','Sunny day'],
  ['Cab','cab','rain','Rain'],
  ['Tower top','tower','fog','Karl the Fog'],
  ['Vista Point','vista point','golden','Golden hour']
];
export const WARM=3500, TEST=8000;
const round=v=>Math.round(v*100)/100;
function percentile(values,threshold){
  const sorted=values.slice().sort((a,b)=>a-b);
  return sorted[Math.ceil(sorted.length*threshold)-1];
}
export function frameSample(warm=WARM,test=TEST){
  let start,prev,elapsed=0,phase='warming';
  const dt=[],calls=[],triangles=[],resolutions=[];
  function read(ms,canvas,draws,tris){
    if(!Number.isFinite(ms)||ms<=prev||phase==='finished')return;
    if(start===undefined)start=ms;
    if(phase==='warming'){
      prev=ms;
      if(ms-start>=warm)phase='measuring';
      return;
    }
    dt.push(ms-prev);
    elapsed+=ms-prev;
    prev=ms;
    const last=resolutions.at(-1);
    if(!last||last.width!==canvas.width||last.height!==canvas.height)
      resolutions.push({width:canvas.width,height:canvas.height,frame:dt.length});
    calls.push(draws);
    triangles.push(tris);
    if(elapsed<test)return;
    phase='finished';
    return {frames:dt.length,elapsedMs:round(elapsed),fps:round(1000*dt.length/elapsed),
      medianMs:round(percentile(dt,.5)),p95Ms:round(percentile(dt,.95)),worstMs:round(Math.max(...dt)),
      medianDraws:percentile(calls,.5),medianTriangles:percentile(triangles,.5),
      resolutions,frameMs:dt.map(round)};
  }
  return {read,get phase(){return phase},get fraction(){
    if(prev===undefined)return 0;
    return Math.min(1,((phase==='warming'?prev-start:warm)+elapsed)/(warm+test));
  }};
}
