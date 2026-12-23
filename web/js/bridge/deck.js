import * as THREE from 'three';
import {roadPoint as at,roadY,roadX,roadDX,smooth} from '../road.js';
import {roadEdge,VIADUCT_NORTH,VIADUCT_SOUTH,TOLL} from './pavement.js';
import {Form,steel as paint,point as V,silhouettes} from './form.js';
import {buildLandings,WALK_OFF} from './landings.js';

const sides=[-1,1];
const vertical=V(0,1,0);
const piers=[-1080,-983,983,1080];

// Walkways hug the main towers and shore pylons. This same path steers the
// sightseers away from the steelwork.
export function walkEdge(s) {
  const d=Math.abs(Math.abs(s)-640);
  const p=Math.min(Math.abs(Math.abs(s)-983),Math.abs(Math.abs(s)-1080));
  return 13.16+6.78*smooth(25.5,7.7,d)+7.3*smooth(24.7,8,p);
}

function slab(f,s,t) {
  const w=roadEdge(s),q=roadEdge(t);
  const b=at(s,-w,-.81),c=at(s,w,-.81),d=at(t,q,-.81),e=at(t,-q,-.81);
  f.quad(b,e,d,c,0x95574b,.72,.72,.72,.72);
  f.quad(at(s,-w),at(t,-q),e,b,0xb08973,.93,.93,.55,.55);
  f.quad(at(t,q),at(s,w),c,d,0xb08973,.93,.93,.55,.55);
}

// Approach parapets follow the banked road edge. The concrete kicks out at
// wheel height. Each short vertical seam shares edges with both panels.
const parapet=[
  [-.346,-.062,.48],[-.346,.141,.76],[-.231,.332,.84],[-.231,.724,.94],
  [-.19,.793,1.04],[.012,.793,1.01],[.042,.758,.91],[.042,-.062,.53]
];
const endPaint=new THREE.Color(0xbbae9b);
function hasParapet(side,a,b) {
  const center=(a+b)*.5;
  if(center<-2250||center>2250||Math.abs(center-TOLL)<69)return false;
  if(center>VIADUCT_SOUTH&&center<VIADUCT_NORTH)return false;
  return side<0||a>=1375||b<=1325;
}
function parapetEnd(f,edge,station,side,direction) {
  const n=V(roadDX(station)*direction,0,-direction).normalize();
  const start=f.vertices.length/3;
  for(let i=0;i<8;i++)f.vertex(edge[i],n,endPaint,parapet[i][2]);
  for(let i=0;i<6;i++) {
    if(side===direction)f.indices.push(start+7,start+i,start+i+1);
    else f.indices.push(start+7,start+i+1,start+i);
  }
}
function reflector(f,a,b,side) {
  const p=(u,d,y)=>{
    const t=(side>0?a+.85:b-.85)+d*side;
    const left=at(a,side*(roadEdge(a)-.231-u),y);
    return left.lerp(at(b,side*(roadEdge(b)-.231-u),y),(t-a)/(b-a));
  };
  const rim=y=>[p(-.012,0,y),p(.086,.053,y),p(.086,.164,y),p(-.012,.207,y)];
  const low=rim(.465),top=rim(.609);
  const colors=[0xfff1c1,0x826d62,0xe89c54];
  for(let i=0;i<3;i++)f.quad(low[i],top[i],top[i+1],low[i+1],colors[i],.72,1.22,1.22,.72);
  f.quad(top[0],top[3],top[2],top[1],0xc4b7a4);
}
function approachPanel(f,far,s,t,j) {
  const delta=t-s;
  for(const side of sides) {
    if(!hasParapet(side,s,t))continue;
    const outline=z=>parapet.map(([offset,h])=>at(z,side*(roadEdge(z)+offset),h));
    const a=outline(s),b=outline(t);
    const seam=a.map((point,i)=>point.clone().lerp(b[i],.038/delta));
    const band=(target,u,v,i,k,paint,shade)=>{
      const dark=parapet[i][2]*shade,light=parapet[k][2]*shade;
      if(side>0)target.quad(u[i],u[k],v[k],v[i],paint,dark,light,light,dark);
      else target.quad(u[i],v[i],v[k],u[k],paint,dark,dark,light,light);
    };
    for(let i=0;i<7;i++) {
      const color=i===4?0xd9ccba:0xc4b6a2;
      band(f,a,seam,i,i+1,color,.43);
      band(f,seam,b,i,i+1,color,.918+(j%3)*.022);
    }
    band(far,a,b,0,3,0xc4b6a2,.92);
    band(far,a,b,3,5,0xd9ccba,1);
    band(far,a,b,5,7,0xc4b6a2,.88);
    const first=!hasParapet(side,s-delta,s),last=!hasParapet(side,t,t+delta);
    for(const target of [f,far]) {
      if(first)parapetEnd(target,a,s,side,-1);
      if(last)parapetEnd(target,b,t,side,1);
    }
    if(j%2===1||first||last)reflector(f,s,t,side);
  }
}

// Each chord is a continuous flanged member. The section follows the deck
// grade through the approaches, sharing edges at every panel point.
const chordProfile=[
  [-.5,.5,1], [.5,.5,1], [.5,.37,.95], [.313,.37,.52],
  [.313,-.37,.82], [.5,-.37,1.04], [.5,-.5,.81],
  [-.5,-.5,.81], [-.5,-.37,1.04], [-.313,-.37,.82],
  [-.313,.37,.52], [-.5,.37,.95], [-.5,.5,1]
];
const stringerProfile=[
  [.5,.5,.53],[.35,-.5,.85],[-.35,-.5,.85],[-.5,.5,.53]
];
function section(f,s,t,x,y,w,h,color,profile) {
  let a,b,shade;
  for(const [lateral,vertical,brightness] of profile) {
    const next=at(s,x+w*lateral,y+h*vertical);
    const end=at(t,x+w*lateral,y+h*vertical);
    if(a)f.quad(a,next,end,b,color,shade,brightness,brightness,shade);
    a=next;b=end;shade=brightness;
  }
}

function truss(f,s,t,i) {
  const {orange,red,dark}=paint;
  for(const side of sides) {
    const x=side*13.425;
    const end=side>0?Math.min(WALK_OFF,t):t;
    for(const offset of [2.26,6.78])
      section(f,s,t,offset*side,-1.054,.36,.55,red,stringerProfile);
    if(s>=end)continue;
    const a=at(s,x,-.93),b=at(s,x,-7.46),c=at(end,x,-.93),d=at(end,x,-7.46);
    section(f,s,end,x,-.93,.82,1.16,orange,chordProfile);
    section(f,s,end,x,-7.46,.79,.92,red,chordProfile);
    // The ends of the web members disappear inside the two chords.
    f.beam(a,b,.39,.48,red,.62,.94,0,false);
    f.beam(i%2?a:b,i%2?d:c,.34,.39,orange,i%2?.64:.92,i%2?.92:.64,0,false);
    const plate=i%2?a:b;
    f.prism(plate,.9,1.39,1.77,orange,.72,.87);
    if(i%2) {
      f.beam(b,at(t,-x,-7.46),.39,.39,dark,.65,.88,0,t>WALK_OFF);
      f.beam(b,at(s,x*.69,-1),.41,.48,red,.83,.58);
    }
  }
  f.beam(at(s,-13.4,-1.29),at(s,13.4,-1.29),.58,.97,dark,.68,.72);
  f.beam(at(s,-13.4,-7.46),at(s,13.4,-7.46),.43,.41,red,.67,.77,0,s>WALK_OFF);
}

function lowTruss(f,s,t,i) {
  for(const side of sides) {
    const end=side>0?Math.min(WALK_OFF,t):t;
    if(s>=end)continue;
    const x=side*13.425,a=at(s,x,-.93),b=at(s,x,-7.46),c=at(end,x,-.93),d=at(end,x,-7.46);
    f.rail(a,c,.82,1.16,paint.orange,.92,.62);
    f.rail(b,d,.79,.92,paint.red,.95,.64);
    f.strip(a,b,.49,paint.red);
    f.strip(i%2?a:b,i%2?d:c,.42,paint.orange);
    if(i%2)f.strip(b,at(t,-x,-7.46),.6,paint.dark,vertical);
    if(side===1) {
      f.strip(a,at(s,-x,-.93),.9,paint.dark,vertical);
      f.strip(b,at(s,-x,-7.46),.66,paint.red,vertical);
    }
  }
}

// Thin members beyond 200 m project to a fraction of a pixel. Keep the two
// lips, fascia and posts in silhouette and span two bays on the straight.
function distantRail(f,s,finish) {
  const {dark,red,orange}=paint;
  for(const side of sides) {
    const t=side>0?Math.min(WALK_OFF,finish):finish;
    if(t<=s)continue;
    const r=walkEdge(s),w=walkEdge(t),x=roadEdge(s),u=roadEdge(t);
    const A=(m,y)=>at(s,m*side,y),B=(m,y)=>at(t,m*side,y);
    const wall=(a,b,low,high,color,dir)=>{
      if(dir>0)f.quad(A(a,low),B(b,low),B(b,high),A(a,high),color,.63,.63,.98,.98);
      else f.quad(A(a,high),B(b,high),B(b,low),A(a,low),color,.98,.98,.63,.63);
    };
    if(side===1) {
      f.quad(A(x,.22),A(r,.22),B(w,.22),B(u,.22),0xd6c2b0,.68,.84,.84,.68);
      f.quad(A(x,-.79),B(u,-.79),B(w,-.79),A(r,-.79),dark,.81);
    } else {
      f.quad(B(u,.22),B(w,.22),A(r,.22),A(x,.22),0xd6c2b0,.68,.84,.84,.68);
      f.quad(A(r,-.79),B(w,-.79),B(u,-.79),A(x,-.79),dark,.81);
    }
    wall(x,u,.01,.44,red,-side);
    wall(r,w,-.79,.43,red,side);
    wall(r,w,.22,.43,red,-side);
    wall(r,w,1.26,1.49,orange,side);
    wall(r,w,1.26,1.49,orange,-side);
    wall(x+.31,u+.31,1.344,1.469,orange,-side);
    const count=t-s>12?2:1;
    for(let j=0;j<count;j++) {
      const z=s+(t-s)*j/count,m=(r+(w-r)*j/count)*side;
      f.strip(at(z,m,.38),at(z,m,1.43),.215,red,V(.71*side,0,1));
    }
  }
}

function rail(f,fine,s,finish,postMatrices) {
  const {red,orange,dark,lit}=paint;
  for(const side of sides) {
    const t=side>0?Math.min(WALK_OFF,finish):finish;
    if(t<=s)continue;
    const x=roadEdge(s),u=roadEdge(t);
    const out=walkEdge;
    const r=out(s),w=out(t), A=(x,y)=>at(s,x*side,y), B=(x,y)=>at(t,x*side,y);
    const aa=A(x,.22),bb=A(r,.22),cc=B(w,.22),dd=B(u,.22);
    const ee=A(r,-.766),ff=B(w,-.766);
    const across=[0,.25,.78,1],gradient=[.41,.91,.86,.46];
    for(let j=0;j<3;j++){
      const a=aa.clone().lerp(bb,across[j]),b=aa.clone().lerp(bb,across[j+1]);
      const c=dd.clone().lerp(cc,across[j+1]),d=dd.clone().lerp(cc,across[j]);
      const dark=gradient[j],bright=gradient[j+1];
      if(side>0)f.quad(a,b,c,d,0xd7c5b5,dark,bright,bright,dark);
      else f.quad(d,c,b,a,0xd7c5b5,dark,bright,bright,dark);
    }
    const belly=A(x,-.81),edge=B(u,-.81);
    if(side>0)f.quad(belly,edge,ff,ee,paint.dark,.44,.44,.77,.77);
    else f.quad(edge,belly,ee,ff,paint.dark,.44,.44,.77,.77);
    if(side>0)f.quad(ee,ff,cc,bb,red,.58,.58,.95,.95);
    else f.quad(ff,ee,bb,cc,red,.58,.58,.95,.95);
    f.rail(A(r,1.41),B(w,1.41),.157,.14,orange,1,.54,.023);
    f.rail(A(r,.39),B(w,.39),.127,.13,red);
    f.rail(A(r-.045,.278),B(w-.045,.278),.226,.132,red,.79,.42);
    f.rail(A(x+.121,.22),B(u+.121,.22),.265,.45,red,.97,.42);
    f.rail(A(x+.3,1.42),B(u+.3,1.42),.082,.091,orange,1,.54,.012);
    fine.rail(A(x+.23,.85),B(u+.23,.85),.026,.035,dark,.88,.66);
    fine.rail(A(x+.23,1.16),B(u+.23,1.16),.022,.027,red,.88,.66);
    fine.rail(A(x+.063,.44),B(u+.063,.44),.23,.045,lit,.95,.59);
    fine.rail(A(r,1.307),B(w,1.307),.084,.068,dark,.82,.69);
    fine.rail(A(x+.025,.081),B(u+.025,.081),.18,.092,dark,.83,.62);
    fine.rail(A(x+.044,.356),B(u+.044,.356),.158,.032,red,.75,.52);
    const divisions=Math.max(1,Math.round((t-s)/2.54));
    for(let k=0;k<divisions;k++) {
      const a=s+(t-s)*k/divisions;
      const Y=roadEdge(a)+.184;
      const post=k===0?f:fine;
      const radius=r+(w-r)*k/divisions;
      post.prism(at(a,radius*side,.85),.166,1.21,.154,red,.42,.97);
      if(!k)fine.prism(at(a,radius*side,1.426),.197,.124,.19,orange,.62,.97);
      // A narrow, shallow contraction joint between the concrete panels.
      // Interpolate on the flat walk itself to avoid gaps on the bends.
      const inward=aa.clone().lerp(dd,k/divisions);
      const outward=bb.clone().lerp(cc,k/divisions);
      inward.y+=.0035;
      outward.y+=.0035;
      const inner=inward.clone().lerp(dd,.021/(t-a));
      const outer=outward.clone().lerp(cc,.021/(t-a));
      if(side>0)fine.quad(inward,outward,outer,inner,0xab9787,.52,.56,.78,.71);
      else fine.quad(outward,inward,inner,outer,0xab9787,.56,.52,.71,.78);
      fine.prism(at(a,Y*side,.829),.079,.94,.087,red,.51,.94);
      fine.beam(at(a,Y*side,1.23),at(a,(Y+.129)*side,1.421),.077,.076,orange,.93,1,.05);
    }
    // Subpixel balusters use instancing and are culled independently.
    const count=Math.round((t-s)/.269);
    for(let k=1;k<count;k++) {
      const a=s+(t-s)*k/count,p=at(a,(r+(w-r)*k/count)*side,.89);
      postMatrices.push(p.x,p.y,p.z);
    }
  }
}

// Shallow cast housing with a beveled rim and a recessed lens.
function lantern(f,glass,p,reach,height) {
  const {dark,orange,red}=paint;
  const corners=[[-.36,-.29],[.36,-.29],[.466,-.184],[.466,.184],
    [.36,.29],[-.36,.29],[-.466,.184],[-.466,-.184]];
  function ring(h,r) {
    const origin=p(reach,height+h);
    return corners.map(([dx,dz])=>V(origin.x+r*dx,origin.y,origin.z+r*dz));
  }
  const bottom=ring(-.099,.848),rim=ring(-.052,1),body=ring(.184,1),cap=ring(.282,.843);
  const a=p(reach,height-.099),b=p(reach,height+.29);
  for(let j=0;j<8;j++) {
    const k=(j+1)%8,l=(j+2)%8;
    f.quad(bottom[j],rim[j],rim[k],bottom[k],dark,.53,.92,.92,.53);
    f.quad(rim[j],body[j],body[k],rim[k],red,.61,1.03,1.03,.61);
    f.quad(body[j],cap[j],cap[k],body[k],orange,.85,1.06,1.06,.85);
    if(j%2===0) {
      f.quad(bottom[j],bottom[k],bottom[l],a,dark,.66);
      f.quad(cap[l],cap[k],cap[j],b,orange,.93,.98,.94,1.06);
    }
  }
  glass.prism(p(reach,height-.123),.697,.088,.419,0xffd48b,.86,1);
  f.prism(p(reach-.43,height+.125),.135,.24,.352,red,.71,.99);
  f.rod(p(reach+.091,height+.264),p(reach+.091,height+.329),.082,0x693e36,7,.65,.94,true);
}

function lamp(f,glass,s,side,onSpan,distant=false) {
  const {red,orange,dark}=paint;
  const x=(roadEdge(s)+(onSpan?.735:.62))*side;
  const p=(inward,y)=>at(s,x-inward*side,y);
  const top=onSpan?5.66:7.52;
  const width=onSpan?1.59:2.72;
  if(distant) {
    f.strip(p(0,0),p(0,top-.54),.23,red,V(0,0,1));
    f.strip(p(0,0),p(0,top-.54),.21,red);
    f.strip(p(0,top-.54),p(.63,top+.19),.17,orange,V(0,0,1));
    f.strip(p(.63,top+.19),p(width,top+.19),.15,orange,V(0,0,1));
    f.prism(p(width,top+.1),.96,.32,.54,red,.69,1.06);
    return;
  }
  f.prism(p(0,.39),.45,.76,.48,0xa68775,.43,.89);
  f.prism(p(0,.757),.456,.084,.488,0xcca476,.61,.94);
  f.prism(p(0,.88),.296,.34,.316,red,.51,.95);
  f.rod(p(0,.96),p(0,top-.587),.116,orange,9,.49,1.06,false,.091);
  f.rod(p(0,top-.764),p(0,top-.594),.124,red,8,.52,.96,true);
  f.prism(p(0,1.11),.228,.078,.225,dark,.54,.85);
  // The two swept arms share a tangent at the top of the upright.
  for(const j of [0,1]) {
    const y=top+(j?-.01:.31);
    const reach=j?width-.29:width;
    const radius=y-top+.61;
    const curve=[p(0,top-.69)];
    for(let k=0;k<=7;k++) {
      const a=k*Math.PI/14;
      curve.push(p(radius*(1-Math.cos(a)),y-radius+radius*Math.sin(a)));
    }
    curve.push(p(reach,y));
    f.tube(curve,j?.049:.067,j?red:orange,6);
  }
  lantern(f,glass,p,width,top);
  return p(width,top-.186);
}

function lampGlow(root,positions,covered) {
  const size=48,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const i=(y*size+x)*4;
    const dx=(x+.5)*2/size-1,dy=(y+.5)*2/size-1,r=dx*dx+dy*dy;
    const bloom=.71*Math.exp(-4.94*r)+.29*Math.exp(-2.6*dx*dx-90*dy*dy);
    data[i]=data[i+1]=data[i+2]=255;
    data[i+3]=255*bloom*smooth(1,.42,r);
  }
  const map=new THREE.DataTexture(data,size,size);
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const colors=new THREE.BufferAttribute(new Uint8Array(positions.length),3,true);
  colors.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('color',colors);
  const mat=new THREE.PointsMaterial({color:0xffa345,vertexColors:true,
    map,size:4.16,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending});
  const halos=new THREE.Points(g,mat);
  halos.name='Golden Gate / Streetlight haze';
  root.add(halos);
  return function update(eye,brightness,focal) {
    let low=Infinity,high=0;
    if(brightness>.02) {
      for(let i=0;i<positions.length;i+=3) {
        const dz=eye.z-positions[i+2];
        const d=Math.hypot(eye.x-positions[i],eye.y-positions[i+1],dz);
        const c=covered.has(i/3)?0:smooth(178,55,d);
        colors.setXYZ(i/3,c,c,c);
        if(c>0) {
          low=Math.min(low,i/3);
          high=i/3+1;
        }
      }
    }
    halos.visible=high>low;
    if(!halos.visible)return;
    colors.clearUpdateRanges();
    colors.addUpdateRange(3*low,3*(high-low));
    colors.needsUpdate=true;
    mat.size=Math.min(10.9,1.56*focal);
    mat.opacity=.34*brightness*brightness;
    g.setDrawRange(low,high-low);
  };
}

// One camera looks down through the east row of lamps. A short index range
// can be collapsed on entry and copied back verbatim when that lamp passes.
// This also removes its shadow without changing other lights in the batch.
function mask(mesh,part,hide) {
  if(!!part.saved===hide)return;
  const index=mesh.geometry.index;
  if(hide) {
    part.saved=index.array.slice(part.start,part.end);
    index.array.fill(part.saved[0],part.start,part.end);
  } else {
    index.array.set(part.saved,part.start);
    part.saved=null;
  }
  index.addUpdateRange(part.start,part.end-part.start);
  index.needsUpdate=true;
}

function viaductPier(f,s) {
  const {orange,red,dark,stone}=paint;
  // Footing seats from the fitted survey. Sloped cuts on the Marin shore
  // require staggered foundations below each cross-braced frame.
  const seats=s<0 ? (s<-1330?52:s<-1270?44.5:s<-1210?38.6:42.8)
                  : (s<1080?46:s<1120?30.8:s<1180?14:s<1250?16:40);
  const top=roadY(s)-7.6;
  if(top<=seats) return;
  const tiers=Math.ceil((top-seats)/13);
  for(const side of sides) {
    const x=side*10.67;
    const p=at(s,x,-7.6), q=p.clone(); q.y=seats;
    f.beam(q,p,1.29,1.24,red,.47,.94);
    f.prism(q,4.5,1.72,5.1,paint.cream,.61,.87);
    const footing=q.clone();footing.y=(seats-1)*.5;
    f.prism(footing,3.99,seats+1,4.61,stone,.48,.85);
    for(let j=0;j<tiers;j++) {
      const e=at(s,-x),g=p.clone().lerp(q,(j+1)/tiers);
      e.y=p.y+(q.y-p.y)*(j/tiers);
      f.beam(g,e,.79,.7,orange,.51,.87);
      if(side===1) f.beam(g,V(e.x,g.y,e.z),.97,.92,dark,.74,.61);
    }
  }
  f.beam(at(s,-13.5,-7.52),at(s,13.5,-7.52),2.13,1.76,red,.72,.84);
}

function arch(f) {
  const {orange,red,dark}=paint;
  const rise=u=>7+34.5*(1-u*u);
  const p=(x,u,y=0)=>V(x,rise(u)+y,1031.5+48.5*u);
  for(const x of [-12.24,-4.21,4.21,12.24]) {
    for(let j=0;j<22;j++) {
      const u=j/11-1,v=(j+1)/11-1;
      const a=p(x,u),b=p(x,v),c=p(x,u,4.41),d=p(x,v,4.41);
      f.beam(a,b,1.16,1.19,orange,.87,.92,.3);
      f.beam(c,d,.91,.86,red,.71,.84,.39);
      f.beam(j%2?a:c,j%2?d:b,.42,.46,orange,.76,.95);
      f.beam(a,c,.38,.44,red,.75,.84);
      if(j%2===0) {
        if(Math.abs(x)>10) {
          const xx=x+Math.sign(x)*.56;
          f.box(xx,c.y,c.z,.18,1.65,1.36,orange,.75,.9);
          f.box(xx,a.y,a.z,.18,1.54,1.38,red,.68,.95);
        }
        f.beam(c,V(x,roadY(-c.z)-1,c.z),.72,.83,red,.87,.69);
        if(x>10)f.beam(a,p(-x,u),.49,.7,dark,.74,.68);
      }
      if(x>10) f.beam(a,p(-x,v),.31,.49,dark,.73,.68);
    }
  }
}

function gate(f,s) {
  const {stone,cream}=paint,y=roadY(s),z=-s;
  f.box(0,(y-6)*.5,z,37.4,y+2,9.1,stone,.46,.91);
  f.box(0,y-2.27,z,37.85,3.2,9.5,cream,.73,1);
  for(const side of sides) {
    const x=side*14.61;
    for(let j=0;j<3;j++) {
      const h=y+13.64-2.34*j;
      const w=[4.54,5.42,6.61][j];
      f.box(x,(h-3)*.5,z,w,h+3,6.78+j*2.52,j%2?stone:cream,.45,.94);
      for(const k of [-1,1]) {
        f.box(x+k*(w*.5-.16),(h-3)*.5,z,.37,h+3,7.26+j*2.52,stone,.4,.92);
      }
    }
    for(const j of [-1,1]) {
      f.box(x,y+5.28,z+j*6.04,1.01,7.15,.51,stone,.69,.89);
      f.box(x,y+5.25,z+j*6.34,.46,5.28,.154,0xab7d5d,.57,.81);
    }
  }
}

export function buildDeck(root,material,glass) {
  const landings=buildLandings(root,material);
  const detail=[];
  const lowDeck=new Form(),lowSteel=new Form(),panels=[],girders=[];
  // Crossed blades keep the thin fence silhouette from either side.
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([
    -.039,-.49,-.035,.039,-.49,.035,.039,.49,.035,-.039,.49,-.035,
    -.039,-.49,.035,.039,-.49,-.035,.039,.49,-.035,-.039,.49,.035
  ],3));
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  geometry.computeVertexNormals();
  const balusterMaterial=new THREE.MeshLambertMaterial({color:0xb7412e,side:THREE.DoubleSide});
  const transform=new THREE.Matrix4();
  const spans=[-2250,VIADUCT_SOUTH,-1080,-983,-640,0,640,983,VIADUCT_NORTH,2250];
  for(let index=0;index<spans.length-1;index++) {
    const lo=spans[index],hi=spans[index+1];
    const sections=Math.round((hi-lo)/7.62), step=(hi-lo)/sections;
    const groupSize=14;
    for(let k=0;k<sections;k+=groupSize) {
      const f=new Form(),fine=new Form(),under=new Form(),points=[];
      const firstDeck=lowDeck.indices.length,firstSteel=lowSteel.indices.length;
      const end=Math.min(sections,k+groupSize),start=lo+k*step;
      const viaduct=lo>=VIADUCT_SOUTH && hi<=VIADUCT_NORTH;
      const trimSections=[0];
      for(let j=k;j<end;j++) {
        const s=lo+step*j,t=lo+step*(j+1);
        slab(f,s,t);
        if(viaduct) {
          if(lo!==-1080) {truss(under,s,t,j);lowTruss(lowSteel,s,t,j);}
          if((lo<-1080 || lo>=983) && j%8===6)viaductPier(f,s);
        }
      }
      lowDeck.append(f);
      if(!viaduct)for(let j=k;j<end;j++) {
        approachPanel(f,lowDeck,lo+j*step,lo+(j+1)*step,j);
      }
      if(viaduct) {
        for(let j=k;j<end;j++) {
          const s=lo+step*j,t=lo+step*(j+1);
          // Follow the narrower radii around the towers and anchorage pillars.
          const bends=walkEdge(s)!==walkEdge(t);
          const slices=bends?3:1;
          for(let n=0;n<slices;n++)
            rail(f,fine,s+step*n/slices,s+step*(n+1)/slices,points);
          trimSections.push(fine.indices.length);
        }
      }
      if(viaduct) {
        for(let j=k;j<end;) {
          const s=lo+step*j;
          const interval=(j+1===end||walkEdge(s)>13.16||
            walkEdge(s+step)>13.16||walkEdge(s+2*step)>13.16)?1:2;
          distantRail(lowDeck,s,s+interval*step);
          j+=interval;
        }
      }
      const main=f.emit(root,material,'deck '+Math.round(start),true);
      main.geometry.computeBoundingBox();
      const bounds=main.geometry.boundingBox;
      panels.push({near:main,low:firstDeck,high:lowDeck.indices.length,bounds});
      const crossing={start,end:lo+end*step,main,bounds,step,trimSections};
      detail.push(crossing);
      if(points.length) {
        const trim=fine.emit(root,material,'guardrail '+Math.round(start),false);
        const pickets=new THREE.InstancedMesh(geometry,balusterMaterial,points.length/3);
        for(let j=0;j<points.length;j+=3) {
          transform.makeTranslation(points[j],points[j+1],points[j+2]);
          pickets.setMatrixAt(j/3,transform);
        }
        pickets.name='Golden Gate / balustrade '+Math.round(start);
        pickets.receiveShadow=true;
        root.add(pickets);
        crossing.truss=under.emit(root,material,'truss '+Math.round(start),false);
        if(crossing.truss) {
          crossing.truss.geometry.computeBoundingBox();
          girders.push({near:crossing.truss,low:firstSteel,high:lowSteel.indices.length,
            bounds:crossing.truss.geometry.boundingBox});
        }
        crossing.trim=trim;
        crossing.pickets=pickets;
      }
    }
  }
  const deckRanges=silhouettes(root,lowDeck,material,'deck profile');
  const trussRanges=silhouettes(root,lowSteel,material,'truss profile');
  // North anchorage sits between the pylons. On the San Francisco side
  // the cables pass above the arch to a housing beyond the historic fort.
  for(const [s,depth,top] of [[1031.5,94,46],[-1136.5,113,42.8]]) {
    const major=new Form();
    if(s<0)arch(major);
    for(const p of piers) if(p*s>0)gate(major,p);
    const {stone,cream}=paint;
    major.box(0,(top-2)*.5,-s,35.5,top+2,depth,stone,.37,.85);
    major.box(0,top-1.08,-s,36.35,1.8,depth+.62,cream,.58,.94);
    major.box(0,top-.14,-s,36.61,.35,depth+.86,stone,.62,1.04);
    for(const side of sides)for(let j=-5;j<=5;j++) {
      const z=-s+j*depth/11.1;
      major.box(side*17.8,(top-3)*.5,z,1.48,top-1.8,2.48,cream,.34,.75);
      major.box(side*18.24,top-10.2,z,.84,16.41,1.37,stone,.79,.56);
      major.box(side*17.82,top-7.14,z+4.12,.31,3.91,3.18,0x96745e,.96,.62);
      for(const offset of [-.93,0,.93]) {
        major.box(side*18.04,top-7.16,z+4.12+offset,.41,4.23,.21,cream,.71,.81);
      }
    }
    major.emit(root,material,s<0?'Fort Point arch and pylons':'north anchorage',true);
  }
  const standards=[],coarse=new Form(),emitters=[],obstructions=[],covered=new Set();
  const lampsPerGroup=3;
  for(let first=-67;first<=67;first+=lampsPerGroup) {
    const lights=new Form(),low=coarse.indices.length,firstLens=glass.indices.length;
    const end=Math.min(first+lampsPerGroup,68),step=640/21;
    for(let j=first;j<end;j++) {
      const s=(j+.5)*step;
      const onSpan=s>VIADUCT_SOUTH && s<VIADUCT_NORTH;
      if(Math.abs(s-TOLL)<95 || (s>1310 && s<1380) || Math.abs(s-1802)<16)continue;
      if(Math.min(Math.abs(Math.abs(s)-983),Math.abs(Math.abs(s)-640),Math.abs(Math.abs(s)-1080))<6.7)continue;
      for(const side of sides) {
        const start=lights.indices.length,lens=glass.indices.length;
        const p=lamp(lights,glass,s,side,onSpan);
        if(side===1)obstructions.push({s,group:standards.length,emitter:emitters.length/3,
          pole:{start,end:lights.indices.length},lens:{start:lens,end:glass.indices.length}});
        emitters.push(p.x,p.y,p.z);
        lamp(coarse,glass,s,side,onSpan,true);
      }
    }
    if(lights.indices.length) {
      const near=lights.emit(root,material,'Art Deco lamps',true);
      near.geometry.computeBoundingBox();
      standards.push({start:first*step,end:end*step,low,high:coarse.indices.length,
        firstLens,lastLens:glass.indices.length,near,bounds:near.geometry.boundingBox});
    }
  }
  const standardRanges=silhouettes(root,coarse,material,'distant lamps');
  const glow=lampGlow(root,emitters,covered);
  return function updateDeck(eye,station,view,lenses,brightness,cut,zoom=1,focal=2.667) {
    landings(eye,zoom);
    const s=-eye.z;
    const height=eye.y-roadY(s);
    const offset=Math.hypot(eye.x-roadX(s),height);
    // The slab occludes the truss on the span and the straight southern
    // viaduct. Keep it visible near the end, around the curve, and outside.
    const inside=(Math.abs(eye.x)<9.15&&Math.abs(s)<1060&&height>-.12)||
      (s>-1280&&s<=-1060&&Math.abs(eye.x)<8&&height>.2&&height<4.3);
    for(const {start,end,main,truss,bounds,trim,pickets,step,trimSections} of detail) {
      const d=Math.max(0,start-s,s-end)+offset;
      main.castShadow=station>start-56&&station<end+56;
      const visible=view.intersectsBox(bounds);
      main.visible=main.castShadow||(visible&&d<207*zoom);
      if(trim) {
        const limit=158*zoom-offset;
        const low=Math.max(0,Math.floor((s-limit-start)/step));
        const high=Math.min(trimSections.length-1,Math.ceil((s+limit-start)/step));
        trim.visible=visible&&limit>0&&low<high;
        if(trim.visible)trim.geometry.setDrawRange(trimSections[low],trimSections[high]-trimSections[low]);
        pickets.visible=visible&&d<116*zoom;
        if(truss) {
          truss.visible=!inside&&d<255*zoom&&view.intersectsBox(truss.geometry.boundingBox);
        }
      }
    }
    deckRanges(panels,view);
    trussRanges(girders,view,!inside);
    let low=Infinity,high=0;
    for(const {start,end,near,firstLens,lastLens,bounds} of standards) {
      const d=Math.max(0,start-s,s-end)+offset;
      near.castShadow=station>start-45&&station<end+45;
      const visible=view.intersectsBox(bounds);
      near.visible=d<126*zoom&&(visible||near.castShadow);
      if(d<590*zoom&&visible) {
        low=Math.min(low,firstLens);
        high=lastLens;
      }
    }
    lenses.visible=high>low;
    if(lenses.visible)lenses.geometry.setDrawRange(low,high-low);
    standardRanges(standards,view);
    if(cut||covered.size)for(const o of obstructions) {
      const hide=cut&&Math.abs(o.s-station)<23;
      if(covered.has(o.emitter)===hide)continue;
      mask(standards[o.group].near,o.pole,hide);
      mask(lenses,o.lens,hide);
      if(hide)covered.add(o.emitter);else covered.delete(o.emitter);
    }
    glow(eye,brightness,focal);
  };
}
