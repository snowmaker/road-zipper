import { seeded } from './road.js';
import { TAU } from './bay-forms.js';
import { Buildings, HOUSE, OFFICE, LIMESTONE } from './bay-city-forms.js';
import { marinaHouses, waterfront } from './bay-city-waterfront.js';
import { quayDistance } from './bay-terrain.js';

// Pastel flats step over the ridge behind the Palace. The park boundary
// follows the bend at Presidio Heights before turning north to the Marina.
function heights(b,heightAt,wallPaint) {
  const rand=seeded(1936);
  const roofs=[0xd8cab6,0xc2b3a1,0xb5ada0,0xba7055,0xb99e87,0xccafa0];
  function block(x,z,w,d,h) {
    const grade=(heightAt(x+w*.5,z+d*.5)-heightAt(x-w*.5,z-d*.5))/(w+d);
    const base=Math.min(heightAt(x-w*.58,z-d*.58),heightAt(x+w*.58,z+d*.58),
      heightAt(x-w*.58,z+d*.58),heightAt(x+w*.58,z-d*.58))-2;
    const top=heightAt(x,z)+h;
    const unit=b.facades(HOUSE,x,top,z,.097);
    const paint=wallPaint[Math.floor(rand()*wallPaint.length)];
    const roof=roofs[Math.floor(rand()*roofs.length)];
    unit.box(paint,0,base-top,0,w,top-base,d,roof,.46);
    if(roof===0xba7055)unit.roof(roof,0,-.15,0,w+1.17,3.42,d+1.37,.79);
    else if(rand()<.37)unit.box(0xcdc1a9,Math.sign(grade)*w*.23,-.11,0,w*.43,1.96,d*.68);
  }
  for(let x=867;x<1840;x+=73) {
    const z0=2757-.112*(x-862);
    for(let j=0;j<7;j++) {
      if(rand()<.183)continue;
      block(x+6*j,z0+54*j,41+17*rand(),31+7*rand(),8+6*rand());
    }
  }
  for(let j=0;j<10;j++) {
    const z=2249+j*42;
    for(let i=0;i<2;i++) {
      const x=1787+36*i+(z-2249)*.035;
      block(x,z-3.51*i,30,27,8+rand()*10);
    }
  }
}

// The downtown skyline is compressed along with the surrounding DEM. Keep
// its distinct profiles readable in the blue haze over the bay.
export function city(group, terrain, culling) {
  const b=new Buildings(),q=new Buildings(),rand=seeded(1893);
  const {heightAt} = terrain;
  const warm = [0xebd4ba,0xc89f85,0xe0c8b6,0xab9390,0xe8e0cd,0xdfd6c5,0xb0c1b1,0xe6ac89];
  const cool = [0x708cae, 0x59739b, 0x878eab, 0x637991, 0x6a8ca9, 0x546587];
  const pick = list => list[Math.floor(rand() * list.length)];
  const silicon = 0x365983, steel = 0x486381, porcelain = 0xf3eada, crown = 0xc8daea;
  marinaHouses(b,q,terrain);
  heights(b,heightAt,warm);
  for (let x = 1880; x < 4110; x += 66) {
    for (let z = 1620; z < 3290; z += 58) {
      const px = x + 9 * (rand() - .5), pz = z + 7 * (rand() - .5);
      const y = heightAt(px, pz);
      if(y<2.02||y>120||quayDistance(px,pz)<44)continue;
      if(px<1921&&pz<2254 || px<2390&&pz<1937 || px<2554&&pz<1850) continue;
      if(Math.hypot(px-3447,pz-2290)<95)continue;
      const d = Math.hypot((px - 3630) * .8, pz - 2760);
      if (d > 730 && rand() < (px<2600 ? .18 : .28)) continue;
      const cluster = Math.max(0, 1 - d / 460);
      if (Math.hypot(px - 3606, pz - 2456) < 59 || Math.hypot(px - 3721, pz - 2912) < 66) continue;
      if(Math.hypot(px-3888,pz-2872)<64||Math.hypot(px-3336,pz-2800)<66)continue;
      const h=(9+rand()*(px<2640?12:19))+cluster*(47+rand()*137);
      const w=31+26*rand(),depth=29+21*rand(),yaw=px<2780 ? .048 : .132;
      const tint=pick(h>59?cool:warm),roof=pick([0xc7bba8,0xc4beb0,0xa29c95,0xa6988a]);
      const style=h>59?OFFICE:HOUSE;
      const body=b.facades(style,px,y,pz,yaw);
      // Run the foundation below the downhill corner. Tall paired volumes
      // step up the grade instead of forming a grid of identical cubes.
      const ground=Math.min(y,heightAt(px-w*.59,pz-depth*.59),heightAt(px+w*.59,pz+depth*.59),
        heightAt(px-w*.59,pz+depth*.59),heightAt(px+w*.59,pz-depth*.59));
      const base=ground-y-2.24;
      body.box(tint,0,base,0,w,h-base,depth,roof,.57);
      if(h>110||rand()<.21) {
        b.at(px,y+h,pz,yaw).box(tint,w*.085,0,0,w*.62,2.1+h*.082,depth*.59,crown);
      } else if(px<3020&&rand()<.58) {
        body.box(pick(warm),-w*.23,base,0,w*.46,h+2.7-base,depth+1.79,roof);
        if(rand()<.51)b.at(px,y+h,pz,yaw).box(0x99887b,w*.24,0,depth*.11,6.81,1.34,8.34);
      } else if(rand()<.35) {
        b.at(px,y+h,pz,yaw).box(0xd5ccb8,0,0,0,w+1.1,.78,depth+1.24,roof);
      }
    }
  }
  // Transamerica Pyramid and its elevator wings.
  const pyramid = b.at(3606, heightAt(3606, 2456), 2456, .2);
  const footprint=(w,y)=>[[-w,y,-w],[w,y,-w],[w,y,w],[-w,y,w]];
  pyramid.facades(LIMESTONE).loft([0xf0eadb,0xb7b1a3,0xd9cfc2,0xaaa99f],footprint(45,-5),footprint(10,216));
  for(const side of [-1,1]) {
    pyramid.box(0xf6ebd7,0,73,side*22,17.51,110,10.71);
    pyramid.box(0x796862,0,117,side*27.42,10.44,63,1.59);
  }
  pyramid.loft(0xe7ddd0,footprint(10.95,216),footprint(.42,272));
  pyramid.tube(0x9a958c,0,272,0,.81,4.41,.4,5);
  // Salesforce Tower, gently tapered steps and pale, perforated crown.
  const tower = b.facades(OFFICE,3721,heightAt(3721,2912),2912);
  let y = 0;
  for (const [r0, r1, h, tint] of [[52, 51, 143, silicon], [51, 47, 78, 0x44658f], [47, 39, 54, 0x52779b],
    [39, 34, 25, 0x6b8baa], [34, 30, 19, 0x809db9]]) {
    // One broad reflected band on the bay-facing edge of the tower.
    const panes=Array.from({length:16},(_,i)=>i===10 || i===11 ? 0x98b5c9 : i===12 ? crown : tint);
    tower.tube(panes, 0, y, 0, r0, h, r1, 16, .98, false);
    y += h;
  }
  tower.tube(0x99b0c2, 0, y, 0, 30, 5, 20, 16);
  // 555 California, Embarcadero Center and Coit Tower.
  const bank=b.facades(OFFICE,3336,heightAt(3336,2800)-10,2800,.29);
  bank.box([0x756770,0x765f61,0x584858,0x413a51],0,0,0,99,218,61,0x997e71);
  bank.box(0x4e4352,0,218,0,78,17,49,0x967767);
  for(let i=-4;i<5;i++) bank.box(0xa78878,i*10,54,-30,2.5,162,5);
  for (let i = 0; i < 4; i++) {
    b.facades(LIMESTONE).box(0xb3c5c4, 3630 + i * 66, -1, 2544 + i * 8, 30, 129 - i * 6, 72);
    b.facades(OFFICE).box(0x657886, 3644 + i * 66, -1, 2551 + i * 8, 20, 136 - i * 6, 55);
  }
  const fremont = b.facades(OFFICE,3888, heightAt(3888,2872)-6, 2872,.23);
  const low = [[-26,0,-32],[26,0,-32],[26,0,32],[-26,0,32]];
  const high = [[-26,202,-20],[25,227,-20],[25,227,28],[-26,202,28]];
  fremont.loft([0x9ab5c5,steel,steel,0x436795],low,high,0xb8c2c7);
  fremont.rod(steel,[25,222,-20],[25,242,-20],2.8,2.2,4);
  const coit = b.at(3447,heightAt(3447,2290),2290);
  coit.tube(0xbba281,0,-8,0,24,9,21,12,.49,0xf0d5ac);
  coit.tube([0xeed6ae,0xf5e6c8,0xdfc499,0xf5e6c8,0xd2b58b,0xeed6ae,0xf5e6c8,0xd6b58d,
    0xead3ac,0xf1dfbe,0xd0b991,0xf9ecd1],0,.87,0,11.39,50.91,8.93,12);
  coit.tube(0xf5e4c6,0,51.73,0,9.14,3.21,10.89,12);
  coit.tube(steel,0,54.89,0,9.84,7.48,9.84,12);
  for(let i=0;i<9;i++)coit.at(0,0,0,TAU*i/9).box(0xecd3ac,0,54.81,10.23,1.74,7.84,1.89);
  coit.tube(porcelain,0,62.32,0,11.14,2.78,11.74,12);
  for(let i=0;i<38;i++) {
    const a=i*2.31,r=27+58*rand(),x=3447+Math.cos(a)*r,z=2290+Math.sin(a)*r;
    const w=10+rand()*12;
    b.ellipsoid(pick([0x557956,0x7b905e,0x4e7156]),x,heightAt(x,z),z,w,w*.62,w*.91,6,3,.069);
  }
  // The three red and white broadcasts masts of Sutro Tower.
  const sutro = b.at(1362, heightAt(1362, 4062) - 10, 4062, .15);
  for (let i = 0; i < 3; i++) {
    const ca = Math.cos(i * TAU / 3), sa = Math.sin(i * TAU / 3);
    const rungs = [48, 36, 27, 21, 25, 30, 30, 30];
    const ys = [0, 44, 83, 124, 165, 211, 233, 254];
    for (let j = 0; j < rungs.length - 1; j++) {
      sutro.rod(j % 2 ? porcelain : 0xb45845, [ca * rungs[j], ys[j], sa * rungs[j]],
        [ca * rungs[j + 1], ys[j + 1], sa * rungs[j + 1]], j < 5 ? 3.3 : 2.4);
    }
  }
  for (const [yy, width] of [[44, 90], [124, 57], [211, 74]]) {
    sutro.box(0xaa624f, 0, yy, 0, width, 4.5, 52);
  }
  waterfront(b,q);
  culling.tiles(b.mesh(group,'San Francisco · North Beach to SoMa'),229);
  culling.tiles(q.mesh(group,'San Francisco · bay windows and clocks'),92,721);
}
