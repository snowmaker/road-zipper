import { Color,MeshBasicMaterial,Sphere } from 'three';
import {roadY} from '../road.js';
import {Form,point as V,steel as paint,silhouettes} from './form.js';

const HALFSIDE=13.716;
const warm=new Color(paint.orange), dark=new Color(paint.red);
const markers=[15*640/42,27*640/42,38*640/42,811.5];

// Three parabolic spans. The backspans continue into the anchorage housings.
function height(s) {
  const a=Math.abs(s);
  const low=roadY(0)+5.34,peak=223.98;
  if(a<640) return low+(peak-low)*(a/640)**2;
  const u=(a-640)/343;
  return peak + (roadY(983)+7-peak) * u + 31*u*(u-1);
}

function rope(f,x,lo,hi,count,coarse=false) {
  const nearDeck=!coarse&&Math.max(Math.abs(lo),Math.abs(hi))<125;
  const high=Math.min(Math.abs(lo),Math.abs(hi))>425&&Math.max(Math.abs(lo),Math.abs(hi))<874;
  const sides=coarse?6:high?10:14, stride=coarse||high?1:nearDeck?3:2;
  let start=f.vertices.length/3;
  for(let i=0;i<=count*stride;i++) {
    // On the low span the bands sit beside the eye. Concentrate the local
    // shade in a narrow strip either side of each clamp.
    const at=nearDeck?Math.floor(i/3)+[0,.056,.944][i%3]:i/stride;
    const s=lo+(hi-lo)*at/count;
    const a=height(s),g=(height(s+.1)-height(s-.1))*5;
    const r=1/Math.sqrt(1+g*g), top=V(x,a,-s);
    const shade=stride===1?.98:nearDeck?(i%3?1.02:.62):(i%2?1.06:.856);
    for(let j=0;j<sides;j++) {
      const az=j*2*Math.PI/sides;
      const n=V(Math.cos(az),Math.sin(az)*r,Math.sin(az)*r*g);
      const p=top.clone().addScaledVector(n,.491);
      // Slightly warmer lit edges and darker undercurve imitate broad sky fill.
      const c=n.y<-.82 ? dark : warm;
      f.vertex(p,n,c,shade*(.97+.055*n.y));
      if(i) {
        const k=start+j, next=start+(j+1)%sides;
        f.indices.push(k-sides,k,next,next,next-sides,k-sides);
      }
    }
    start+=sides;
  }
}

// The hand ropes run continuously over both shoulders of the main cable.
// Their last sections enter the saddle housing above each tower.
function handRopes(f,x,s,t,post,detail) {
  const top=u=>Math.abs(Math.abs(u)-640)<1?225.22:height(u)+1.53;
  const h=top(s);
  for(const sign of [-1,1]) {
    const xx=x+sign*.29,a=V(xx,h,-s),b=V(xx,top(t),-t);
    if(post) {
      f.rod(V(xx,h-1.15,-s),a,.031,0x865048,4,.66,1);
      if(detail)f.rod(V(xx,h-.078,-s),V(xx,h+.056,-s),.055,paint.red,5,.67,.96);
      if(Math.abs(s)<106)f.box(xx,h-1.049,-s,.125,.134,.198,paint.red,.71,.98);
    }
    f.rod(a,b,.026,0x693c37,4);
  }
}

const {red,lit,orange}=paint;
const clampProfile=[
  [-.30,.462,red,.62],[-.27,.554,red,.91],
  [-.21,.594,orange,.98],[-.134,.594,lit,.94],
  [-.088,.551,red,.74],[.088,.551,red,.74],
  [.134,.594,lit,.94],[.21,.594,orange,.98],
  [.27,.554,red,.91],[.30,.462,red,.62]
];
const highProfile=[[-.27,.452,red,.66],[-.24,.563,red,.91],
  [.24,.563,orange,.92],[.27,.452,red,.66]];

function fitting(f,x,s,details,coarse) {
  const {orange,red,dark,lit}=paint;
  const y=height(s),base=roadY(s)-.98;
  if(markers.some(d=>Math.abs(d-Math.abs(s))<.01)) {
    const p=h=>V(x,y+h,-s);
    if(coarse)f.strip(p(.478),p(1.533),.17,red);
    else {
      f.rod(p(.481),p(1.474),.071,red,6,.57,.98);
      f.rod(p(1.341),p(1.513),.186,orange,7,.71,.96,true,.138);
      f.rod(p(1.781),p(1.826),.143,red,7,.66,.94,true,.117);
    }
  }
  if(coarse) {
    f.rod(V(x,base,-s),V(x,y,-s),.11,red,3,.68,.87);
    return;
  }
  const A=V(x,y,-s),slope=(height(s+.05)-height(s-.05))*10;
  const axis=V(0,slope,-1).normalize();
  const close=y-base<11.2;
  f.lathe(A,axis,details?clampProfile:highProfile,close?12:details?8:7);
  if(close)f.box(x,y-.545,-s,.451,.157,.39,red,.64,.88);
  // Two ropes loop over each band. The four legs meet at the keeper
  // before descending in close pairs to the shoe in the deck truss.
  for(const dx of [-1,1])for(const dz of [-1,1]) {
    const u=x+dx*.097,v=-s-dz*.128;
    const top=V(u,y-1.29,v);
    const shoulder=V(x+dx*(details?.573:.534),y+axis.y*dz*.172+axis.z*.069,
      -s+axis.z*dz*.172-axis.y*.069);
    f.rod(V(u,base,v),top,.041,red,details?4:3,.72,.9);
    f.rod(top,shoulder,.046,orange,details?4:3,.78,.93);
    if(close)f.box(x+dx*.195,y-1.296,-s+dz*.099,.056,.065,.061,lit,.69,.98);
  }
  f.box(x,y-1.29,-s,.378,.151,.42,dark,.78,.93);
  if(details)f.box(x,y-1.234,-s,.394,.055,.442,red,.72,.98);
  f.box(x,base+.44,-s,.36,.78,.64,red,.66,.91);
  // The walk swings around the towers and anchor pillars. Here the
  // hanger pair passes through the concrete in a cast, bolted shoe.
  const d=Math.abs(s);
  if(Math.abs(d-640)<20||Math.abs(d-983)<20) {
    const slab=roadY(s)-HALFSIDE*.009+.22;
    f.box(x,slab+.023,-s,.527,.062,.808,dark,.41,.77);
    f.box(x,slab+.082,-s,.471,.068,.76,orange,.57,.94);
    for(const dz of [-1,1]) {
      for(const side of [-1,1]) {
        const u=x+.097*side,v=-s+dz*.128;
        f.rod(V(u,slab+.115,v),V(u,slab+.34,v),.085,red,6,.57,.94,true,.063);
        f.box(x+.172*side,slab+.132,-s+dz*.294,.049,.041,.054,lit,.69,.94);
      }
    }
  }
}

// Eight steady red obstruction lights on each cable. They sit on the band
// saddles, just above the hand ropes, independent of the flashing towers.
function outline(root) {
  const glass=new Form(),lenses=[];
  for(const side of [-1,1])for(const sign of [-1,1])for(const d of markers) {
    const s=sign*d,y=height(s);
    const p=h=>V(side*HALFSIDE,y+h,-s);
    const start=glass.indices.length;
    glass.rod(p(1.509),p(1.785),.134,0xff3922,8,.91,1,true,.12);
    lenses.push({side,bounds:new Sphere(p(1.647),.205),start,end:glass.indices.length});
  }
  const red=new MeshBasicMaterial({vertexColors:true});
  const lamps=glass.emit(root,red,'cable outline lights',false,false);
  return function update(view,cut,brightness) {
    red.color.setScalar(.91+brightness*1.72);
    let first=Infinity,last=0;
    for(const {side,bounds,start,end} of lenses) {
      if((cut&&side>0)||!view.intersectsSphere(bounds))continue;
      first=Math.min(first,start);
      last=end;
    }
    lamps.visible=last>first;
    if(lamps.visible)lamps.geometry.setDrawRange(first,last-first);
  };
}

export function buildCables(root,material) {
  const pieces=[];
  const spans=[];
  const bandsPerGroup=7;
  for(const [a,b,total] of [[-983,-640,22],[-640,640,84],[640,983,22]]) {
    const extent=(b-a)/total;
    for(let j=0;j<total;j+=bandsPerGroup) {
      const n=Math.min(total-j,bandsPerGroup);
      spans.push([a+j*extent,a+(j+n)*extent,n]);
    }
  }
  const far=new Form();
  for(const [lo,hi,n] of spans) {
    for(const side of [-1,1]) {
      const x=HALFSIDE*side;
      const f=new Form(),low=far.indices.length;
      rope(f,x,lo,hi,n);
      rope(far,x,lo,hi,n,true);
      for(let k=0;k<n;k++) {
        const s=lo+(hi-lo)*k/n,t=lo+(hi-lo)*(k+1)/n;
        const station=Math.abs(s),post=Math.abs(station-640)>=6&&station<982;
        const details=station<332||station>865;
        handRopes(f,x,s,t,post,details);
        if(!post)continue;
        fitting(far,x,s,false,true);
        fitting(f,x,s,details,false);
      }
      if(Math.abs(lo)===983||Math.abs(hi)===983) {
        const end=Math.sign(lo)*983;
        const side=end<0?-1:1;
        const seat=V(x,roadY(end)-3.2,-side*986);
        const saddle=V(x,roadY(end)-5.21,-side*1080);
        for(const mesh of [f,far]) {
          mesh.rod(V(x,height(end),-end),seat,.49,paint.red,12);
          mesh.rod(seat,saddle,.49,paint.red,12);
          const stop=side<0?-1125:1048;
          mesh.rod(saddle,V(x,roadY(stop)-20,-stop),.49,paint.red,12);
        }
      }
      const name='cables '+side+'/'+lo;
      const near=f.emit(root,material,name,true);
      near.geometry.computeBoundingBox();
      pieces.push({lo,hi,low,side,high:far.indices.length,near,bounds:near.geometry.boundingBox});
    }
  }
  const ranges=silhouettes(root,far,material,'silhouette cables');
  const lights=outline(root);
  return function updateCables(eye,station,view,cut,brightness=0,zoom=1) {
    const s=-eye.z;
    for(const piece of pieces) {
      const {lo,hi,near,side}=piece;
      const dist=Math.hypot(Math.max(0,s-hi,lo-s),Math.abs(eye.x)-13.7,Math.max(0,eye.y-187));
      piece.hidden=cut&&side>0&&station>lo-31&&station<hi+31;
      near.castShadow=station>lo-54 && station<hi+54;
      near.visible=dist<164*zoom&&!piece.hidden&&(near.castShadow||view.intersectsBox(piece.bounds));
    }
    ranges(pieces,view);
    lights(view,cut,brightness);
  };
}
