// The south anchorage straddles the three-tier brick casemates. Everything
// here is measured from the paving in the old parade ground.
import * as THREE from 'three';
import { seeded } from './road.js';
import { BayForms, TAU } from './bay-forms.js';
import { Pavement, parked } from './bay-ground.js';
import { FORT, SEAWALL, marineDrive } from './bay-terrain.js';

const limestone = 0xe2bd8a, granite = 0xb0947a, iron = 0x403940, cream = 0xfff1cc;
const slate = 0x746968, glass = 0x335660, brick = 0xc67255, brickDark = 0xa35847;
const foot = FORT.height+.26, top = 13.76;
const plan = [[-33,-21],[3,-33],[23,-24],[29,-15],[42,-13],[41,-2],[29,-1],
  [12,31],[-21,29],[-36,9]];
const court = [[-23,-14],[1,-22],[16,-15],[18,-12],[20,-8],[20,-4],[19,-1],
  [7,21],[-16,19],[-26,7]];

function courses(mesh) {
  const size = 256, texels = new Uint8Array(size*size*4);
  const rand = seeded(1861);
  for (let v=0; v<size; v+=8) {
    for (let u=0; u<size; u+=16) {
      const tone = 186+rand()*55;
      for (let i=0; i<8; i++) {
        for (let j=0; j<16; j++) {
          const index = ((u+j+v%16)%size + (v+i)*size)*4;
          const value = (i&&j ? tone : 233) + 9*rand();
          texels[index] = value;
          texels[index+1] = i&&j ? value*.97 : 250;
          texels[index+2] = i&&j ? value*.96 : 255;
          texels[index+3] = 255;
        }
      }
    }
  }
  const map = new THREE.DataTexture(texels,size,size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  mesh.material.map = map;
  const {normal,position:p}=mesh.geometry.attributes;
  const uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++) {
    uv[2*i] = (normal.getX(i)*p.getZ(i) - normal.getZ(i)*p.getX(i))/8;
    uv[2*i+1] = (p.getY(i)-foot)/7;
  }
  mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
}

function flag(group, x, y, z) {
  const b = new BayForms();
  for (let row = 0; row < 13; row++) {
    const high = 3.1 - row * 3.1 / 13, low = high - 3.1 / 13;
    for (let col = 0; col < 20; col++) {
      const start = 5.9 * col / 20, end = 5.9 * (col + 1) / 20;
      const canton = col < 8 && row < 7;
      const tint = canton ? 0x34526f : row % 2 ? 0xfff4d6 : 0xc74235;
      b.face(tint, [[start,low,0],[end,low,0],[end,high,0],[start,high,0]]);
    }
  }
  for (let row=0; row<9; row++) {
    for (let i=0; i<6-row%2; i++) {
      const u=.21+i*.38+(row%2)*.19, v=2.98-.178*row;
      b.face(cream,[[u-.058,v,.039],[u,v-.06,.039],[u+.058,v,.039],[u,v+.06,.039]]);
    }
  }
  const mesh = b.mesh(group,'Colors over Fort Point',false,true);
  mesh.position.set(x,y,z);
  mesh.rotation.y=1.21;
  mesh.geometry.computeBoundingSphere();
  mesh.geometry.boundingSphere.radius += 1;
  const wind = {value:0};
  mesh.material.onBeforeCompile = shader => {
    shader.uniforms.flagWind = wind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float flagWind;')
      .replace('#include <beginnormal_vertex>', `
        float u = position.x / 5.9;
        float wave = 1.6 * position.x - 4.6 * flagWind;
        float curl = 3.2 * position.x + .8 * position.y - 6.5 * flagWind;
        float cloth = .65 * sin(wave) + .21 * cos(curl);
        vec3 objectNormal = normalize(vec3(u * (.67*sin(curl) - 1.04*cos(wave)) - cloth/5.9, .168*u*sin(curl),1.));
      `)
      .replace('#include <begin_vertex>',`
        vec3 transformed = vec3(position.x*.97,
          position.y + u*(-.48+.14*cos(1.8*position.x-3.4*flagWind)), position.z+u*cloth);
      `);
  };
  return t => { wind.value = t; };
}

// Outset both adjoining wall planes by the same distance at each corner.
function edge(ring, i) {
  const p=ring[i], q=ring[(i+1)%ring.length];
  const length=Math.hypot(q[0]-p[0],q[1]-p[1]);
  return [(q[1]-p[1])/length,(p[0]-q[0])/length];
}
function strip(ring, y, shift, gain=1) {
  return ring.map(([x,z],i) => {
    const [a,b] = edge(ring,(i+ring.length-1)%ring.length);
    const [c,d] = edge(ring,i);
    const k = shift/(1+a*c+b*d);
    return [x+(a+c)*k,y,z+(b+d)*k,gain];
  });
}
function shelf(b, tint, outside, inside) {
  for (let i=0; i<outside.length; i++) {
    const j=(i+1)%outside.length;
    b.face(tint,[outside[i],inside[i],inside[j],outside[j]]);
  }
}

function arch(b, w, y, h, z, tint, front=false) {
  const ring = [[-w,y,z,.55],[w,y,z,.55]];
  for (let k = 0; k <= 10; k++) {
    const a = k*Math.PI/10;
    ring.push([w*Math.cos(a), y+h*(.59+.41*Math.sin(a)), z, .86]);
  }
  b.face(tint,front ? ring.reverse() : ring);
}
function sallyPort(b) {
  arch(b,1.88,.046,4.41,-.227,0x30262e,true);
  for (const side of [-1,1]) {
    b.box(granite,side*2.08,.069,-.14,.62,2.73,.81,limestone);
    b.box(limestone,side*2.08,2.45,-.21,.79,.22,.89);
    b.box(0x633e2f,side*1.41,.071,-.32,.748,2.88,.17);
    b.box(iron,side*1.41,1.95,-.425,.73,.127,.09);
    b.box(iron,side*1.41,.5,-.425,.73,.127,.09);
  }
  const arc = (j,r,z) => [r*Math.cos(j*Math.PI/13),2.6+r*Math.sin(j*Math.PI/13),z];
  for(let i=0;i<13;i++) {
    const r=i===6 ? 2.62 : 2.37;
    b.face(i%2 ? 0xd3a681 : limestone,[arc(i,1.78,-.56),arc(i+1,1.78,-.56),arc(i+1,r,-.56),arc(i,r,-.56)]);
    b.face(0x805a47,[arc(i,1.78,-.56),arc(i,1.78,-.22),arc(i+1,1.78,-.22),arc(i+1,1.78,-.56)]);
    b.face(granite,[arc(i,r,-.56),arc(i+1,r,-.56),arc(i+1,r,.01),arc(i,r,.01)]);
  }
  b.box(0xac947d,0,.081,-.97,3.89,.09,1.79);
}

function opening(b,u,y,tall) {
  const w = tall ? .596 : .459, h = tall ? 1.97 : 1.14;
  const z = -.055;
  b.face(0x412f30,[[u-w,y,z],[u-w,y+h,z,.59],[u+w,y+h,z,.59],[u+w,y,z]]);
  b.face(0x7d483d,[[u+w,y,z],[u+w,y+h,z],[u+w+.15,y+h+.16,z],[u+w+.15,y-.09,z]]);
  const sill=tall ? 0xd19d79 : 0xb07a5d;
  b.face(sill,[[u-w-.16,y-.13,z],[u-w-.11,y,z],[u+w+.15,y,z],[u+w+.2,y-.13,z]]);
  if (!tall) return;
  b.face(0x7d4d3d,[[u-w-.17,y+h,z],[u-w-.25,y+h+.22,z],[u+w+.25,y+h+.22,z],[u+w+.17,y+h,z]]);
  b.face(0x65504a,[[u-w,y+1,z-.018],[u-w,y+1.093,z-.018],[u+w,y+1.093,z-.018],[u+w,y+1,z-.018]]);
}

function ramparts(masonry, outer, fine, ground) {
  const g=ground, b=outer, m=masonry;
  m.loft(brick,strip(plan,0,0,.38),strip(plan,4.4,0,.87),false);
  m.loft(brick,strip(plan,4.4,0,.87),strip(plan,12.68,0),false);
  m.loft(brick,strip(plan,12.68,0),strip(plan,top,0,.57),false);
  m.loft(brickDark,strip(court,0,0,.31).reverse(),strip(court,top,0,.91).reverse(),false);
  shelf(b,0xb38b70,strip(plan,top,0),strip(court,top,0,.68));
  const band = (y,h,offset,color) => {
    const lower=strip(plan,y,offset,.72), upper=strip(plan,y+h,offset);
    b.loft(color,lower,upper,false);
    shelf(b,color,upper,strip(plan,y+h,-.06));
  };
  band(.03,.83,.20,granite);
  band(.86,.17,.241,0xc09b81);
  band(13.01,.21,.15,0x85503c);
  band(13.22,.49,.34,limestone);
  m.loft(brickDark,strip(plan,top,0,.8),strip(plan,top+1.21,0),false);
  m.loft(brickDark,strip(plan,top,-1.05,.52).reverse(),strip(plan,top+1.21,-1.05).reverse(),false);
  b.loft(0xc89e7b,strip(plan,top+1.19,.062,.69),strip(plan,top+1.34,.062),false);
  shelf(b,limestone,strip(plan,top+1.34,.062),strip(plan,top+1.34,-1.11));
  for(let i=0;i<plan.length;i++) {
    const j=(i+1)%plan.length;
    const [x,z] = plan[i], [tx,tz] = plan[j];
    const length=Math.hypot(tx-x,tz-z), yaw=Math.atan2(z-tz,tx-x);
    const wall = fine.at((x+tx)/2,0,(z+tz)/2,yaw);
    const zone = g.at((x+tx)/2,0,(z+tz)/2,yaw);
    zone.shadow(0,4.2,length+2.4,13.1,0,.45,5.7);
    zone.shadow(0,4,length+.53,10.81,top+1.16,.85,2.2);
    const count = i === 6 ? 7 : Math.max(1,Math.round(length/4.84));
    const stride=length/count, tall=i===6 || i===7;
    for(let k=0;k<count;k++) {
      const u=(k+.5)*stride-length/2;
      for(let f=0;f<3;f++) {
        if(i===6 && k===3 && f===0) sallyPort(wall);
        else opening(wall,u,1.48+4.14*f,tall);
      }
      if (k%2===0 && length>19) {
        wall.tube(slate,u,top+.012,3.4,1.35,.15,1.35,8);
        if (!tall && k%3===2) {
          wall.box(iron,u,top+.16,3.4,1.42,.72,1.7);
          wall.rod(iron,[u,top+1,4],[u,top+2,.25],.45,.27,7);
        }
      }
    }
    // Warm sandstone quoins break up the corners of the seaward bastion.
    if(i>=2 && i<=6) {
      for(const side of [-1,1]) {
        if(i===2&&side===-1 || i===6&&side===1) continue;
        for(let k=0;k<15;k++) {
          const ext = k%2===0 ? .8 : .47;
          const u=side*length*.5, v=u-side*ext;
          const y=1.08+k*.801;
          const a=Math.min(u,v), c=Math.max(u,v);
          wall.face(0xc08769,[[a,y,-.042,.68],[a,y+.732,-.042],[c,y+.732,-.042],[c,y,-.042,.68]]);
        }
      }
    }
    const [x0,z0]=court[i], [x1,z1]=court[j];
    const span=Math.hypot(x1-x0,z1-z0);
    const interior=fine.at((x0+x1)/2,0,(z0+z1)/2,Math.atan2(z0-z1,x1-x0));
    const bays=Math.max(1,Math.round(span/5.96)), step=span/bays;
    for(let k=0;k<bays;k++) {
      const aperture=interior.at((k+.5)*step-span/2,0,0);
      for(let f=0;f<3;f++) arch(aperture,step*.424,.28+4.43*f,4.11,.066,0x493033);
    }
    for(let f=1;f<=3;f++) interior.box(f===1 ? limestone : granite,0,.05+f*4.43,.059,span,.29,.47);
    interior.rod(iron,[-span/2,top+.88,.02],[span/2,top+.88,.02],.054);
    for(let k=0;k<=bays;k++) interior.tube(iron,k*step-span/2,top,0,.047,.91,.047,4);
  }
}

function fortLight(p,q) {
  const lamp = p.at(-7,top,-23.3);
  lamp.tube(iron,0,0,0,2.69,.69,2.54,10);
  for (let i=0;i<6;i++) {
    const ax=Math.cos(i*TAU/6), az=Math.sin(i*TAU/6);
    lamp.rod(iron,[ax*2.37,.58,az*2.37],[ax*1.68,5.53,az*1.68],.124,.091);
    lamp.rod(granite,[ax*2.37,.58,az*2.37],[-ax*1.68,5.53,-az*1.68],.073);
  }
  lamp.tube(cream,0,5.15,0,1.92,3.98,1.79,10);
  lamp.tube(iron,0,9,0,2.41,.49,2.41,10);
  lamp.tube(glass,0,9.49,0,1.42,2.72,1.42,10);
  lamp.tube(iron,0,12.19,0,1.91,1.41,.19,10);
  lamp.tube(iron,0,13.58,0,.13,.79);
  const rail=q.at(-7,top,-23.3);
  for(let i=0;i<10;i++) {
    const a=i*TAU/10, c=(i+1)*TAU/10;
    const x=Math.cos(a), z=Math.sin(a);
    rail.tube(iron,x*2.23,9.44,z*2.23,.052,1.09,.052,4);
    rail.rod(iron,[x*2.23,10.53,z*2.23],[Math.cos(c)*2.23,10.53,Math.sin(c)*2.23],.055);
    rail.tube(iron,x*1.394,9.47,z*1.394,.068,2.76,.068,4);
  }
  p.tube(cream,-28,top,4.6,.16,14,.12,7);
}

function marine(p, q) {
  const n = 108;
  const prev=[];
  const bounds=[-6.2,-4.4,-4.26,-.065,.065,4.26,4.4,7.3];
  const colors=[0xaf9680,cream,slate,0xe8af50,slate,cream,0xc6a68a];
  for (let i=0;i<=n;i++) {
    const t=i/n;
    const {x,y:level,z}=marineDrive.getPointAt(t);
    const y = i===0 ? level-.031 : level;
    const normal=marineDrive.getTangentAt(t);
    const cur=bounds.map(r=>[x+r*normal.z,y,z-r*normal.x]);
    if(i) {
      for(let j=0;j<bounds.length-1;j++) {
        p.face(i===1 ? slate : colors[j],[prev[j],cur[j],cur[j+1],prev[j+1]]);
      }
      const [a,,b]=prev[7], [c,,d]=cur[7];
      p.face(0x7e6556,[[a,0,b,.48],prev[7],cur[7],[c,0,d,.48]]);
      p.face(0x7e6556,[prev[0],[prev[0][0],0,prev[0][2]],[cur[0][0],0,cur[0][2]],cur[0]]);
      if (i>1 && i<79) {
        q.tube(iron,c,y,d,.083,1.1,.081,5);
        q.rod(iron,[a,y+1,b],[c,y+1,d],.063);
        q.rod(iron,[a,y+.51,b],[c,y+.51,d],.039);
      }
    }
    prev.splice(0,prev.length,...cur);
  }
}

function parking(p,q,g,visitors) {
  const lot=g.at(53.9,.035,17,.06);
  lot.box(slate,0,-.013,0,19.5,.052,52);
  const colors=[0x356c7e,0xab5445,0xa9a497,0xe2ac4c,0x315166];
  for(let j=0; j<14; j++) {
    const z=-3+3.1*j;
    const pad=q.at(56,.079,z,Math.PI/2);
    const light=g.at(56,.079,z,Math.PI/2);
    light.box(limestone,-1.45,.018,0,.12,.028,5.3);
    pad.box(granite,0,0,2.45,1.84,.14,.27);
    if (j%3!==1) parked(pad,colors[j%5],light,j%3);
  }
  // Crosswalk and low granite bollards at the entrance.
  lot.box(0xe3d8c1,-.55,.061,19.1,10.2,.018,.24);
  for(let j=0;j<9;j++) lot.box(0xe3d8c1,-5.03+j*1.12,.059,20.59,.59,.014,2.27);
  for(let j=0;j<11;j++) {
    const z=-4+j*3.9;
    q.tube(iron,36,.02,z,.182,1.01,.165,7,.55,limestone);
    q.tube(limestone,36,.89,z,.177,.12,.177,7);
    g.shadow(36,z,.31,.31,1.08,.66,.61);
  }
  p.box(0xf1dfb9,25,.01,41,13,4,7.1,0x643629);
  p.roof(0xb95b43,25,4.06,41,14.1,2.36,8.2,.91);
  g.shadow(25,41,13.5,7.5,5,.65,2.27);
  q.box(0x965c42,31.49,0,41,.17,3.17,2.1);
  q.box(0x654137,31.61,.12,41,.16,2.93,1.78);
  for(let i=-1;i<=1;i++) {
    q.box(granite,25+i*3.44,1.31,37.47,2.46,2.17,.21);
    q.box(glass,25+i*3.44,1.5,37.35,2.15,1.81,.21);
  }
  q.box(0x6d5545,31.69,3.25,41,.6,.16,6.03);
  q.box(0x8c6451,31.84,.06,41,1.38,.21,3.48);
  for(const [x,z] of [[35,31],[36,-7],[48,-16]]) {
    const pole=q.at(x,0,z);
    g.shadow(x,z,.19,.19,5.29,.58,.65);
    pole.tube(iron,0,0,0,.21,.8,.16);
    pole.tube(iron,0,.77,0,.12,4.4,.081);
    pole.tube(iron,0,5.1,0,.29,.24,.38);
    pole.tube(0xffdfa3,0,5.34,0,.32,.58,.38);
    pole.tube(iron,0,5.92,0,.484,.36,.049);
  }
  for(const [x,z,id,yaw,pose] of [[32,17,0,-1.97,'photo'],[30.9,17.6,3,-1.78,'point'],
    [37.8,42.2,2,-2.63,'look'],[47.2,-7.8,1,.93,'look']]) {
    visitors.push({x:x+FORT.x,y:foot+(x>45 ? .078 : .004),z:z+FORT.z,yaw,
      kind:pose==='photo' ? 'camera' : 'friend',style:id});
    g.shadow(x,z,.45,.34,1.68,.44,.49);
  }
}

export function fortPoint(group,sun,visitors,culling) {
  const outer=new BayForms(), fine=new BayForms(), brickwork=new BayForms();
  const ground=new Pavement(-52,972,132,sun);
  const {x,z}=FORT;
  const p=outer.at(x,foot,z), q=fine.at(x,foot,z);
  const g=ground.at(x,foot,z), m=brickwork.at(x,foot,z);
  outer.loft(0x6c605d,strip(SEAWALL,-2,2.82,.29),strip(SEAWALL,foot-.34,0,.83),false);
  ground.loft(0x96806e,strip(SEAWALL,foot-.34,0,.78),strip(SEAWALL,foot,.035),0xbda68c);
  for(let i=0;i<6;i++) {
    const a=SEAWALL[i],b=SEAWALL[i+1], span=Math.hypot(a[0]-b[0],a[1]-b[1]);
    const rail = fine.at(a[0],foot,a[1],Math.atan2(a[1]-b[1],b[0]-a[0]));
    ground.at(a[0],foot,a[1],Math.atan2(a[1]-b[1],b[0]-a[0])).shadow(span/2,.61,span,1.29,.28,.5,1.63);
    rail.box(0xbaa28a,span/2,-.03,.59,span,.23,.97);
    rail.rod(iron,[0,1.24,.64],[span,1.24,.64],.069);
    rail.rod(iron,[0,.68,.64],[span,.68,.64],.045);
    const count=Math.ceil(span/3.19);
    for(let j=0;j<count;j++) rail.tube(iron,span*j/count,.07,.64,.088,1.22,.086,5);
  }
  // The masonry piers on either side of the arch occlude the apron.
  for(const s of [-1,1]) g.shadow(-4,s*48,35,14.2,42,.79,7.6);
  ramparts(m,p,q,g);
  fortLight(p,q);
  parking(p,q,g,visitors);
  marine(outer,fine);
  const animate=flag(group,x-28,foot+top+10.67,z+4.6);
  culling.tiles(ground.mesh(group,'Fort Point · Marine Drive and parade ground'),60);
  const walls=brickwork.mesh(group,'Fort Point · brickwork');
  courses(walls);
  culling.tiles(outer.mesh(group,'Fort Point · ramparts and light'),59);
  const details=fine.mesh(group,'Fort Point · casemates and arcades');
  culling.tiles(details,32,481);
  return (t,eye) => {
    const d=Math.hypot(eye.x-x,eye.z-z);
    if(d<1600) animate(t);
  };
}
