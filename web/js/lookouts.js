// Live cameras on and around the span. A few meters of sideways travel are
// enough to give the deep views parallax. For the nearby visitors, use the
// moving subjects themselves as anchors. None of these move the truck.
export const lookouts=[
  {name:'spencer',label:'Battery Spencer',eye:[-241.72,132.28,-900.94],look:[32,110,-315],fov:48,wide:5,drift:.37},
  {name:'fort-point',label:'Fort Point',eye:[160,13,1046],look:[0,26,1033],fov:42,wide:38,drift:9.5},
  {name:'alcatraz',label:'Alcatraz',eye:[2767,75,-972],look:[3030,57,1130],fov:26,wide:22,drift:68},
  {name:'lime-point',label:'Lime Point',eye:[97,12,-598],look:[34,11,-665],fov:35,wide:23,drift:5.3},
  {name:'cyclist',label:'Cyclist'},
  {name:'visitors',label:'Sightseers'},
  {name:'cafe',label:'Round House',eye:[52.7,54.85,1509.6],look:[44.35,53.02,1498.8],fov:39,wide:24,drift:1.08},
  {name:'plaza',label:'Toll plaza',eye:[4.5,54.08,1549],look:[0,53.68,1506],fov:40,wide:20,drift:1.13},
  {name:'fort-baker',label:'Fort Baker',eye:[335,100,-1070],look:[335,10,-1550],fov:43,wide:16,drift:18},
  {name:'kirby',label:'Kirby Cove',eye:[-825,86,-515],look:[-876,42,-1010],fov:43,wide:15,drift:29},
  {name:'palace',label:'Fine Arts',eye:[1905,63,1873],look:[1734,22,2082],fov:35,wide:25,drift:9.4},
  {name:'waterfront',label:'Waterfront',eye:[2663,95,445],look:[3650,118,2470],fov:24,wide:7,drift:53}
];
const byName=new Map(lookouts.map(x=>[x.name,x]));
export const isLookout=name=>byName.has(name);
export function overlook(q,bridge,camera,p,l,narrow,elapsed){
  if(q.cam==='cyclist'||q.cam==='visitors'){
    const view=q.cam==='cyclist'?bridge.riderView:bridge.visitorView;
    camera.near=.12;
    camera.fov=view(q.time,p,l,camera.aspect);
    return;
  }
  const view=byName.get(q.cam);
  p.fromArray(view.eye);
  l.fromArray(view.look);
  // A tall frame crops away the towers flanking the span. Favor the
  // nearer arch and the right-hand dock instead of the water between them.
  if(q.cam==='spencer')l.x+=181*narrow;
  if(q.cam==='fort-baker')l.x-=137*narrow;
  const angle=Math.atan2(l.x-p.x,l.z-p.z);
  const offset=Math.sin(.113*elapsed)*view.drift;
  p.x+=offset*Math.cos(angle);p.z-=offset*Math.sin(angle);
  camera.fov=view.fov+narrow*view.wide;
}
