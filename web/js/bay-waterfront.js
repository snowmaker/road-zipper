// Small piers, moored boats and red-roofed buildings on the shores of
// the Golden Gate. The main silhouettes and close fittings share a frame.
import { BayForms, TAU } from './bay-forms.js';
import { seeded } from './road.js';

const ivory=0xf3e3c4, shade=0x604b42, plaster=0xe2cfab, ink=0x314452;
const deck=0xc1a082, pile=0x694f42, bright=0xfaf1cf, glass=0x37515a;
const slate=0x77727a, fieldstone=0x92776a;
const clothes=[0xc7533d,0x445d8d,0x458878,0xe19d2f,0xe5d7b6];
const tiles=[0xab4731,0xc06241,0xb04d31,0xc45e3b,0x9b482e];
const rocks=[0x6a5451,0x816657,0x69575b,0x8a7263];

function span(b,from,to,y) {
  const [x,z]=from, dx=to[0]-x,dz=to[1]-z;
  return b.at(x,y,z,Math.atan2(-dz,dx));
}
function gap(a,b) {
  return Math.hypot(a[0]-b[0],a[1]-b[1]);
}
function panel(b,tint,x,y,z,w,h) {
  b.face(tint,[[x-w/2,y,z,.71],[x+w/2,y,z,.71],[x+w/2,y+h,z],[x-w/2,y+h,z]]);
}

function moored(b,q,scale,sail,tint) {
  function rim(y,w,gain) {
    return [[-5.44,-1.38],[-3.42,-1.71],[2.53,-1.69],[4.81,-1.07],
      [6.19,0],[4.81,1.07],[2.53,1.69],[-3.42,1.71],[-5.44,1.38]]
      .map(([x,z])=>[x*scale,y*scale,z*w*scale,gain]);
  }
  b.loft(sail ? bright : 0xee6127,rim(-.59,.8,.26),rim(1.19,1,1),deck);
  const h=sail ? 2.01 : 3.23;
  b.box(ivory,.07*scale,1.12*scale,0,4.86*scale,(h-1.11)*scale,2.66*scale);
  q.box(ink,.12*scale,(h-.51)*scale,0,4.32*scale,.43*scale,2.73*scale);
  q.box(tint,.12*scale,h*scale,0,4.73*scale,.18*scale,2.73*scale);
  if(sail) {
    b.tube(ivory,1.14*scale,1.89*scale,0,.165*scale,13.1*scale,.097*scale,3);
    q.box(tint,-1.03*scale,3.11*scale,0,4.51*scale,.43*scale,.44*scale);
    q.rod(slate,[1.14*scale,14.72*scale,0],[5.93*scale,1.15*scale,0],.046,.046,3);
  } else {
    q.tube(slate,-.83*scale,h*scale,0,.086,1.81,.083,4);
    q.box(bright,-.83*scale,h*scale+1.41,0,.37,.21,1.31);
  }
}

export class Waterfront {
  constructor(terrain,seed) {
    this.terrain=terrain;
    this.rand=seeded(seed);
    this.main=new BayForms();
    this.fine=new BayForms();
    this.land={rocks:[],foam:[],groves:[],trees:[],shadows:[],paths:[]};
  }

  path(points,width=4.9) {
    this.land.paths.push([points,width]);
  }

  // The terrain painter accepts overlapping ellipses. Run a row of them
  // along each building to shade its sill and project the roof shadow.
  ground(x,y,z,yaw,width,height,depth) {
    const count=Math.max(1,Math.ceil(width/(depth*.63)));
    const r=depth*.64;
    for(let i=0;i<count;i++) {
      const u=count===1 ? 0 : (i/(count-1)-.5)*(width-depth*.61);
      this.land.shadows.push([x+Math.cos(yaw)*u,y+.51*height,z-Math.sin(yaw)*u,r,.51*height,r]);
    }
  }

  cottage(x,z,yaw,w,d,h,porch=false) {
    const y=this.terrain.heightAt(x,z);
    const b=this.main.at(x,y,z,yaw),q=this.fine.at(x,y,z,yaw);
    const roof=tiles[Math.floor(this.rand()*tiles.length)];
    const peak=Math.min(d*.29,w*.21);
    b.box(porch ? ivory : plaster,0,-4.33,0,w,h+4.33,d,shade,.39);
    b.roof(roof,0,h,0,w+1.42,peak,d+1.42,.73);
    q.box(shade,0,h-.41,0,w+1.42,.416,d+1.42,false);
    const bays=Math.round(w/3.58);
    for(const side of [-1,1]) {
      const f=q.at(0,0,(d*.5+.18)*side,side<0 ? Math.PI : 0);
      for(let i=0;i<bays;i++) {
        const u=((i+.5)/bays-.5)*w;
        const door=i===Math.floor(bays*.5);
        panel(f,door ? shade : glass,u,door ? .24 : 1.47,0,door ? 1.88 : 1.37,door ? 3.25 : 2.06);
        if(h>7) panel(f,glass,u,h-3.3,0,1.36,2.09);
      }
      if(porch) {
        const dormerWidth=w*.17;
        q.box(0x90402c,side*w*.31,h-1.3,0,1.46,peak+2.67,1.64,0xbc7961);
        q.box(0x9c4e36,side*w*.31,h+peak+1.21,0,1.69,.29,1.81);
        const dormer=q.at(0,h+.33,0);
        dormer.box(ivory,side*w*.17,-.6,d*.374,dormerWidth,1.88,d*.21);
        dormer.roof(roof,side*w*.17,1.23,d*.374,dormerWidth+.33,1.04,d*.26,.3);
      }
    }
    if(porch) {
      b.box(0xb49178,0,-2,d/2+1,w*.94,2.66,2.3,0xe4cea7);
      b.box(0x9c432f,0,3.92,d/2+1.31,w*.97,.59,3.08,roof);
      for(let i=0;i<=bays;i++) {
        q.box(bright,(i/bays-.5)*w*.91,.44,d/2+2.12,.42,3.62,.42);
      }
      q.box(ivory,0,3.64,d/2+2.27,w*.95,.35,.26);
    }
    this.ground(x,y,z,yaw,w,h+.66*peak,d);
  }

  pier(from,to,width,h=2.62,rail=true) {
    const d=gap(from,to), b=span(this.main,from,to,h), q=span(this.fine,from,to,h);
    b.box(pile,d/2,-.83,0,d,.83,width,deck,.33,true);
    const posts=Math.ceil(d/6.3);
    for(const side of [-1,1]) {
      const v=side*(width/2-.51);
      for(let i=0;i<=posts;i++) {
        const u=.38+i*(d-.76)/posts;
        const f=i%2===0||i===posts ? b : q;
        f.box(pile,u,-h-.74,v,.59,h+.32,.59,false,.44);
        if(rail) q.box(slate,u,-.18,v,.138,1.29,.138);
      }
      if(rail) q.box(slate,d/2,.99,v,d,.142,.171);
    }
  }

  // Each yacht is moored stern-to. The sign of the offset picks the
  // occupied face of the pontoon. Leave the odd empty berth.
  berths(from,to,count,side=1,sail=true) {
    const d=gap(from,to);
    this.pier(from,to,2.62,1.02,false);
    const b=span(this.main,from,to,0), q=span(this.fine,from,to,0);
    for(let i=0;i<count;i++) {
      if(i%9===4) continue;
      const x=d*(i+.5)/count, scale=.81+this.rand()*.34;
      const z=(1.67+scale*5.74)*side, turn=-Math.PI*.5*side;
      const tint=clothes[Math.floor(this.rand()*clothes.length)];
      moored(b.at(x,0,z,turn),q.at(x,0,z,turn),scale,sail,tint);
      if(i%2===0) q.box(pile,x-.45*d/count,.26,side*5.62,.72,.73,8.89,deck,.28);
    }
  }

  breakwater(points,side=1,width=7.3) {
    const foam=[];
    const r=this.rand;
    for(let i=1;i<points.length;i++) {
      const p=points[i-1],end=points[i];
      const d=gap(p,end), a=(end[0]-p[0])/d, c=(end[1]-p[1])/d;
      const b=span(this.main,p,end,0);
      b.box(fieldstone,d/2,-.75,0,d+2.1,2.94,width,0xbb9a79,.23);
      const dx=-side*c,dz=side*a;
      for(let u=0;u<d;u+=2.2+1.53*r()) {
        const x=p[0]+a*u+dx*width*.47,z=p[1]+c*u+dz*width*.47;
        const tint=rocks[Math.floor(r()*rocks.length)], w=2.06+r()*1.18;
        this.land.rocks.push([x,.35,z,w,1.53+r()*.99,w*.78,r()*TAU,tint,(r()-.5)*.91]);
        const swell=6.9+r()*3.2;
        foam.push([x+1.41*dx,z+1.41*dz,dx*swell,dz*swell]);
      }
    }
    this.land.foam.push(foam);
  }

  finish(group,culling,name,reach=620) {
    culling.tiles(this.main.mesh(group,name),98);
    if(this.fine.indices.length) culling.tiles(this.fine.mesh(group,name+' · fittings'),68,reach);
    return this.land;
  }
}
