import {CubicBezierCurve3} from 'three';
import {roadPoint as at,roadDX,mix,smooth} from '../road.js';
import {roadEdge,VIADUCT_NORTH,VIADUCT_SOUTH} from './pavement.js';
import {point as V,Form,steel} from './form.js';

export const WALK_OFF=1320.5;
const outer=13.16;
const concrete=0xd7c5b5;
const up=(p,h)=>V(p.x,p.y+h,p.z);

// The short northern turn leaves room for the Vista Point entrance on
// its inside. The pavement meets the terrace through the west parapet.
export function vistaWalk() {
  const start=WALK_OFF;
  const inside=at(start,roadEdge(start),.22),outside=at(start,outer,.22);
  const center=inside.clone().lerp(outside,.5),deckHeight=center.y;
  const path=[{inside,outside,d:0}];
  let prev=V(center.x,0,center.z),d=0;
  function add(p,heading) {
    d+=prev.distanceTo(p);
    prev=p;
    const normal=V(-Math.sin(heading),0,Math.cos(heading));
    const h=mix(deckHeight,54.68,smooth(0,44,d));
    const spread=.011*smooth(6,0,d);
    const left=up(p,h-p.y+spread).addScaledVector(normal,-1.1);
    const right=up(p,h-p.y-spread).addScaledVector(normal,1.1);
    path.push({inside:left,outside:right,d});
  }
  const enter=Math.atan2(-1,roadDX(start)),leave=-.38;
  for(let i=1;i<=7;i++) {
    const a=mix(enter,leave,i/7);
    add(V(center.x+2.75*(Math.sin(a)-Math.sin(enter)),0,
      center.z-2.75*(Math.cos(a)-Math.cos(enter))),a);
  }
  const extend=(b,c,p,n)=>{
    const curve=new CubicBezierCurve3(prev,b,c,p);
    for(let i=1;i<=n;i++) {
      const direction=curve.getTangent(i/n);
      add(curve.getPoint(i/n),Math.atan2(direction.z,direction.x));
    }
  };
  extend(V(prev.x+5.5,0,prev.z-2.2),V(10.5,0,-1330.05),V(16,0,-1334.35),10);
  extend(V(22.6,0,-1339.51),V(30.35,0,-1345),V(38.64,0,-1345),13);
  return path;
}

function ramp(start,side) {
  const path=[];
  const dir=Math.sign(start),gap=outer-roadEdge(start);
  for(let i=0;i<=8;i++) {
    const u=i/8,s=start+dir*u*10.45;
    const x=roadEdge(s),w=mix(gap,2.26,smooth(0,1,u)),h=.22-.499*smooth(0,1,u);
    path.push({inside:at(s,side*x,h),outside:at(s,side*(x+w),h),d:u*10.45});
  }
  return path;
}

function newel(f,foot) {
  const at=h=>up(foot,h);
  f.prism(at(.026),.691,.432,.763,steel.stone,.47,.86);
  f.prism(at(.281),.669,.109,.741,steel.cream,.57,.93);
  f.prism(at(.791),.548,1.037,.622,steel.stone,.63,.94);
  f.prism(at(1.274),.603,.073,.676,steel.red,.54,.79);
  f.prism(at(1.35),.653,.119,.724,steel.cream,.62,1);
  f.prism(at(1.423),.555,.062,.626,steel.stone,.74,.99);
  for(const face of [-1,1]) {
    const p=V(foot.x,foot.y+.781,foot.z+face*.311);
    f.prism(p,.313,.679,.032,steel.red,.62,.92);
    for(const k of [-1,0,1]) {
      f.prism(V(p.x+k*.091,p.y,p.z+face*.021),.046,.521-.092*Math.abs(k),
        .031,steel.lit,.47,.91);
    }
  }
}

function landing(f,path,forward,terrace=false) {
  const {stone,orange,red,cream}=steel;
  const face=(a,b,c,d,color,t0,t1,t2,t3)=>{
    if(forward)f.quad(a,b,c,d,color,t0,t1,t2,t3);
    else f.quad(d,c,b,a,color,t3,t2,t1,t0);
  };
  const height=d=>1.19-(terrace?.49:1.04)*smooth(0,terrace?6:9,d);
  const start=path[0],end=path.at(-1);
  newel(f,start.outside);
  f.prism(up(start.inside,.557),.37,1.253,.435,red,.54,.88);
  f.prism(up(start.inside,1.184),.404,.128,.469,orange,.66,.97);
  let last=-3;
  for(let i=0;i<path.length-1;i++) {
    const p=path[i],q=path[i+1];
    const a=p.inside,b=p.outside,c=q.outside,d=q.inside;
    const m=a.clone().lerp(b,.5),n=d.clone().lerp(c,.5);
    face(a,m,n,d,concrete,.66,.93,.93,.66);
    face(m,b,c,n,concrete,.93,.62,.62,.93);
    face(b,up(b,-1.35),up(c,-1.35),c,stone,.86,.39,.39,.86);
    face(a,d,up(d,-1.35),up(a,-1.35),stone,.89,.89,.4,.4);
    const next=q.d-last>1.96||i===path.length-2;
    if(next) {
      const u=.019/(q.d-p.d);
      face(up(d.clone().lerp(a,u),.004),up(c.clone().lerp(b,u),.004),
        up(c,.004),up(d,.004),0xac9480,.64,.59,.67,.72);
    }
    const curbH=t=>.094*(terrace?1:smooth(10.45,8.15,t));
    for(const key of terrace?['inside','outside']:['outside']) {
      const l=p[key],r=q[key];
      const h=curbH(p.d),k=curbH(q.d);
      f.beam(up(l,h*.5),up(r,k*.5),.195,.169,cream,.83,.89,.04);
      f.rod(up(l,height(p.d)),up(r,height(q.d)),.054,orange,7,.81,.96,false);
      if(next) {
        const foot=up(r,k);
        f.rod(foot,up(r,height(q.d)+.018),.046,red,7,.61,.94,true);
        f.prism(foot,.146,.102,.152,orange,.59,.93);
      }
    }
    if(next)last=q.d;
  }
  face(end.inside,end.outside,up(end.outside,-1.36),up(end.inside,-1.36),stone,.86,.86,.44,.44);
}

export function buildLandings(root,material) {
  const south=new Form(),north=new Form();
  for(const side of [-1,1])landing(south,ramp(VIADUCT_SOUTH,side),side===-1);
  landing(north,ramp(VIADUCT_NORTH,-1),false);
  landing(north,vistaWalk(),true,true);
  const a=south.emit(root,material,'plaza walk',true);
  const b=north.emit(root,material,'Vista walk',true);
  return (eye,zoom=1)=>{
    a.visible=Math.hypot(eye.x,eye.z+VIADUCT_SOUTH)<295*zoom;
    b.visible=Math.hypot(eye.x,eye.z+VIADUCT_NORTH)<425*zoom;
  };
}
