import * as THREE from 'three';
import { clamp, mix, smooth, seeded, roadPoint } from './road.js';
import { projectRoad, marineDistance, SEAWALL } from './bay-terrain.js';
import { BayForms, TAU } from './bay-forms.js';
import { BAY_SUN, BAY_GOLD } from './bay-ground.js';
import { roadEdge } from './bridge/pavement.js';
import { shoulders } from './bay-verge.js';
import { plantCypress } from './bay-cypress.js';

// A compact atlas for occlusion under plantings and the coastal trail. Shading
// stays on the hillsides when they recede outside the sun's moving shadow map.
function landscapePaint(terrain, sun) {
  const map = new Uint8Array(1024 * 2048 * 4);
  const data = new THREE.DataTexture(map, 1024, 2048, THREE.RGBAFormat);
  // Preserve meter-wide roadside texels. The garden shadows around the
  // museum and the hangars beyond Crissy Field can use coarser marks.
  function longitude(x) {
    return clamp(x,-315,282)+.174*Math.min(0,x+315)+.293*clamp(x-282,0,300)+.061*Math.max(0,x-582);
  }
  function stamp(x, z, rx, rz, strength, layer = 0) {
    const a = longitude(x) + 512, b = 1024 + Math.sign(z) * (Math.abs(z) - 512) * .5;
    if (a < 0 || a >= 1024 || b < 0 || b >= 2048 || Math.abs(z) < 512) return;
    rx=Math.max(.73,.5*(longitude(x+rx)-longitude(x-rx)));
    rz *= .5;
    for (let j = Math.max(0, Math.floor(b - rz)); j < Math.min(2048, b + rz); j++) {
      const dy2 = ((j + .5 - b) / rz) ** 2;
      for (let i = Math.max(0, Math.floor(a - rx)); i < Math.min(1024, a + rx); i++) {
        const d = ((i + .5 - a) / rx) ** 2 + dy2;
        if (d > 1) continue;
        const k = (i + j * 1024) * 4 + layer;
        const value = 255 * (1 - d) * strength;
        map[k] = Math.min(255, Math.max(map[k], value));
      }
    }
  }
  function cast(x,y,z,w,h,d) {
    // Project ellipsoid crowns onto the sloping ground in both light rigs.
    for (const [dx,dz,channel] of [[...BAY_SUN,2],[...BAY_GOLD,3]]) {
      const drop = Math.max(0, y - terrain.heightAt(x,z));
      let t = drop;
      for (let i=0; i<3; i++) {
        t = .48*t + .52*clamp(y-terrain.heightAt(x+t*dx,z+t*dz),0,1.88*drop);
      }
      stamp(x+t*dx,z+t*dz,Math.hypot(w,h*dx),Math.hypot(d,h*dz),2.46,channel);
    }
  }
  function path(points, width) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x,z]) => new THREE.Vector3(x,0,z)));
    for (const {x,z} of curve.getPoints(Math.ceil(curve.getLength()))) stamp(x,z,width,width,1.8,1);
  }
  path([[-35,-1164],[-61,-1098],[-86,-1049],[-99,-963],[-142,-956],
    [-213,-1024],[-245,-1111],[-296,-1156],[-349,-1141]],3.4);
  path([[73,1212],[125,1249],[197,1253],[235,1283],[295,1375],[381,1455],[423,1510],[477,1539]],3.6);
  path([[-58,1405],[-60.8,1433],[-61.3,1469],[-65,1494],[-76,1518],[-88,1588],[-119,1644],[-162,1771],[-235,1814]],3.51);

  // Follow the actual deck, including the fan around the toll booths.
  // Leave an irregular gravel verge in the shelter of the barrier.
  for(const side of [-1,1]) for(const sign of [-1,1]) {
    for(let a=sign===1 ? 1368 : 1427; a<2169; a+=.85) {
      const s=a*sign, r=roadEdge(s);
      const foot=roadPoint(s,side*r);
      const path=roadPoint(s,side*(r+1.41+.34*Math.sin(s*.39)));
      stamp(path.x,path.z,2.08+.35*Math.sin(s*.17),3.06,.93,1);
      stamp(foot.x,foot.z,3.42,4.7,.51);
      stamp(foot.x,foot.z,1.69,2.8,1.42);
      for(const [dx,dz,layer] of [[...BAY_SUN,2],[...BAY_GOLD,3]]) {
        stamp(foot.x+.71*dx,foot.z+.71*dz,1.35+Math.abs(dx)*.43,2.86,1.25,layer);
      }
    }
  }
  path([[-17.6,1767],[-22,1732],[-31,1707],[-39,1671],[-52,1639],[-61,1622]],2.82);

  const seed = seeded(104);
  const grain = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < grain.length; i++) grain[i] = seed() * 256;
  const noise = new THREE.DataTexture(grain, 128, 128);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  for (const texture of [data,noise]) {
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = 4;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
  }
  terrain.mesh.material.onBeforeCompile = shader => {
    shader.uniforms.sunlight = sun;
    shader.uniforms.groundNoise = {value: noise};
    shader.uniforms.bayAtlas = {value: data};
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 groundPoint;
        varying float steepness;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        groundPoint = position;
        steepness = 1. - normal.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 groundPoint;
        varying float steepness;
        uniform sampler2D groundNoise;
        uniform sampler2D bayAtlas;
        uniform vec2 sunlight;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = groundPoint.xz;
        float altitude = groundPoint.y;
        float longitude = clamp(p.x,-315.,282.)+.174*min(0.,p.x+315.)
          +.293*clamp(p.x-282.,0.,300.)+.061*max(0.,p.x-582.);
        vec2 lookup = vec2(.5+longitude/1024., .5+sign(p.y)*(abs(p.y)-512.)/4096.);
        vec4 paint = texture2D(bayAtlas,lookup)
          * (1. - smoothstep(465.,508.,abs(longitude))) * (1.-smoothstep(2350.,2550.,abs(p.y)))
          * smoothstep(514.,590.,abs(p.y));
        vec2 projected = p + altitude * vec2(-.16,.18);
        vec3 macro = texture2D(groundNoise,projected*.00045).rgb;
        vec3 clump = texture2D(groundNoise,(projected + macro.rg*4.)*.00194).rgb;
        vec3 brush = texture2D(groundNoise,(projected + clump.rb)*.0091).rgb;
        float grains = texture2D(groundNoise,projected*.061).g;
        vec3 moss = .44*macro + .29*clump + .18*brush + .09*grains;
        float cliff = smoothstep(.105,.34,steepness + .18*(moss.r-.5));
        float tuft = smoothstep(.42,.61,moss.r*.72+brush.g*.28);
        vec3 ground = diffuseColor.rgb * (.78 + .42*moss.g + .09*(grains-.5));
        vec3 meadow = mix(ground,vec3(.62,.48,.16),.26*tuft);
        meadow = mix(meadow,vec3(.035,.18,.10),.45*smoothstep(.38,.72,moss.b));
        // Long, gently folded beds in the red chert. Project onto height as
        // well as XZ to avoid stretching the grass up a vertical rock face.
        vec3 toEye=cameraPosition-groundPoint;
        float closeRock=1.-smoothstep(32000.,630000.,dot(toEye,toEye));
        float seam = altitude+6.8*sin(.02*p.x)+4.1*cos(.028*p.y)
          +6.3*(macro.g-.5)+1.3*(clump.r-.5)+.19*(brush.b-.5);
        vec2 strata = vec2(.62*p.x+.43*p.y,seam);
        float bed = texture2D(groundNoise,strata*.00089).r;
        float banding = texture2D(groundNoise,strata*vec2(.0022,.0053)).b;
        float flake = texture2D(groundNoise,strata*.013).g;
        vec3 shale = mix(vec3(.175,.105,.094),vec3(.481,.31,.192),
          smoothstep(.12,.87,.58*macro.r+.22*bed+.2*clump.b));
        shale *= 1.+closeRock*(.197*(banding-.52)+.075*(flake-.51));
        shale += vec3(.054,.039,.029)*smoothstep(.68,.84,banding)*closeRock;
        float cover = smoothstep(.5,.69,.53*macro.b+.34*clump.b+.13*brush.g);
        vec3 broom = mix(vec3(.082,.157,.067),vec3(.352,.329,.091),moss.g);
        shale = mix(shale,broom,cover*(.97-.53*steepness));
        ground = mix(ground,mix(meadow,shale,cliff),smoothstep(1.,11.,altitude));
        vec3 dust = vec3(.51,.361,.206)*(.63+.31*clump.r+.42*grains);
        ground = mix(ground,dust,.78*paint.g);
        // A texel on a cliff can be several times taller than on level turf.
        // Shorten the stretched penumbra and reduce it to light occlusion.
        float contact = 1.-.69*cliff;
        float shade = dot(paint.ba, sunlight)*contact;
        ground *= mix(vec3(1.), vec3(.49,.55,.64), shade);
        ground *= 1. - .67*paint.r*contact;
        ground += vec3(.012,.015,.024) * shade;
        diffuseColor.rgb = ground;
      `);
  };
  return {stamp, cast, path, noise, update(state,dt) {
    const rate = state.time === 0 || !dt ? 1 : 1-Math.exp(-3.4*dt);
    sun.value.x = mix(sun.value.x, state.weather==='sunny' ? 1 : .029, rate);
    sun.value.y = mix(sun.value.y, state.weather==='golden' ? 1 : 0, rate);
  }};
}

// Flattened crowns with wind-cut lobes. Layered silhouettes and darker lower
// leaves keep the trees round at deck height without drawing individual leaves.
function crown(level = 1) {
  const segments = [6,10,17][level];
  const heights = [
    [[-.28,.963],[.52,.83]],
    [[-.58,.776],[.012,1.025],[.63,.795]],
    [[-.77,.56],[-.38,.898],[.052,1],[.53,.881],[.808,.575]]
  ][level];
  const pos = [0,-1,0], shades = [.38,.42,.49], index = [];
  for (let k = 0; k < heights.length; k++) {
    const [y, r] = heights[k];
    for (let j = 0; j < segments; j++) {
      const angle = (j + .097*k) * TAU / segments;
      const warp = 1 + .084 * Math.cos(3 * angle + .5*y) + .056 * Math.sin(5 * angle + .73)
        + .042 * Math.sin(7 * angle + y * 2.7) * level*.5;
      const h = y + .083 * Math.sin(3 * angle + .52*k);
      pos.push(Math.cos(angle) * r * warp + .14 * h, h, Math.sin(angle) * r * warp);
      shades.push(.884 + .537*h, .879 + .468*h, .857 + .224*h);
      const i = 1 + k * segments + j, next = 1 + k * segments + (j + 1) % segments;
      if (!k) index.push(0, i, next);
      else index.push(i - segments, i, next, i - segments, next, next - segments);
      if (k === heights.length - 1) index.push(i, 1 + heights.length * segments, next);
    }
  }
  pos.push(.09, 1, -.08);
  shades.push(1.57,1.43,1.19);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(shades,3));
  g.setIndex(index);
  g.computeVertexNormals();
  const surface=new THREE.Vector3(), radial=new THREE.Vector3();
  const normals=g.attributes.normal;
  for(let i=0;i<normals.count;i++) {
    surface.fromBufferAttribute(normals,i);
    radial.fromBufferAttribute(g.attributes.position,i).normalize();
    surface.lerp(radial,.54).normalize();
    normals.setXYZ(i,surface.x,surface.y,surface.z);
  }
  return g;
}

function outcrop() {
  const block = new BayForms();
  const ring = (z, radius, gain) => {
    const pts = [];
    for (let i=0; i<6; i++) {
      const a = i*TAU/6, edge = .96 + .085*Math.sin(a*2+.4);
      pts.push([Math.cos(a)*radius*edge + z*.14, z+.078*Math.sin(a+.55), Math.sin(a)*radius, gain]);
    }
    return pts;
  };
  const cut = ring(.43,.82,.87);
  block.loft(0xffffff,ring(-1,1,.48),cut,false);
  block.loft(0xffffff,cut,ring(1,.42,1));
  // Pull the bevel normals towards a common core to round their sunlit tips.
  const normal = new THREE.Vector3(), radial = new THREE.Vector3();
  for (let i=0;i<block.norm.length;i+=3) {
    normal.fromArray(block.norm,i);
    radial.fromArray(block.xyz,i).normalize();
    normal.lerp(radial,.57).normalize().toArray(block.norm,i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(block.xyz,3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(block.norm,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(block.rgb,3));
  g.setIndex(block.indices);
  return g;
}

// Small silhouettes on the opposite shore use a single ring of vertices.
// Keep the same scales and baked color gradient as the foreground shapes.
function smallSilhouette(rock=false) {
  const count=5, xyz=[0,-1,0], colors=[.43,.42,.46], faces=[];
  for(let i=0;i<count;i++) {
    const a=TAU*i/count, r=(rock ? .99 : 1.16)+.05*Math.cos(a*3);
    xyz.push(Math.cos(a)*r,(rock ? .14 : .06)+.087*Math.cos(a),Math.sin(a)*r);
    colors.push(.89,.89,.84);
    const next=1+(i+1)%count;
    faces.push(0,i+1,next,i+1,count+1,next);
  }
  xyz.push(.12,1.04,-.1);
  if(rock)colors.push(1.09,1.05,1.02);
  else colors.push(1.54,1.37,1.16);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

const position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
const angle = new THREE.Euler(), transform = new THREE.Matrix4(), ink = new THREE.Color();

function scatter(group, geometry, objects, name, shadows, primary) {
  if (!objects.length) return;
  const mat = new THREE.MeshLambertMaterial({vertexColors: true});
  const batch = new THREE.InstancedMesh(geometry, mat, objects.length);
  batch.name = name;
  batch.castShadow = batch.receiveShadow = shadows;
  if(primary) objects.forEach(([x,y,z,w,h,d,yaw,color,roll = 0],i) => {
    position.set(x,y,z);
    scale.set(w,h,d);
    rotation.setFromEuler(angle.set(0,yaw,roll,'YXZ'));
    batch.setMatrixAt(i, transform.compose(position,rotation,scale));
    batch.setColorAt(i, ink.set(color));
  });
  else {
    batch.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(objects.length*3),3);
    batch.count=0;
    batch.visible=false;
  }
  group.add(batch);
  return batch;
}

function leafy(mesh,noise,breeze) {
  mesh.material.onBeforeCompile = shader => {
    shader.uniforms.leafNoise = { value: noise };
    shader.uniforms.leafWind = breeze;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform vec2 leafWind;
        varying float canopyRim;
        varying vec3 leafPosition;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        leafPosition = (instanceMatrix * vec4(position,1.)).xyz;
        float wave = .27*leafPosition.x + .36*leafPosition.z - 1.39*leafWind.x;
        float bend = leafWind.y * max(.04,.56+.44*position.y);
        transformed.x += bend*(.031*sin(wave)+.018*sin(wave*1.83+leafPosition.y));
        transformed.y += bend*.026*cos(.74*wave);`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        float lightEdge = 1. - clamp(dot(normalize(transformedNormal),normalize(-mvPosition.xyz)),0.,1.);
        canopyRim = lightEdge * lightEdge * (.67 + .33*normal.y);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D leafNoise;
        varying float canopyRim;
        varying vec3 leafPosition;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Sample over three oblique planes. One projection alone would
        // stretch the dapple into stripes around the sides of the crown.
        vec2 branch = leafPosition.xy + vec2(.48,-.72)*leafPosition.z;
        vec2 leaf = leafPosition.zy + vec2(-.71,.12)*leafPosition.x;
        vec2 stem = leafPosition.xz + vec2(.14,.57)*leafPosition.y;
        float glint = .39*texture2D(leafNoise,branch*.013).g
          + .35*texture2D(leafNoise,leaf*.032).r
          + .26*texture2D(leafNoise,stem*.074).b;
        float gold = smoothstep(.49,.8,glint);
        diffuseColor.rgb *= (.79+.35*glint) + gold * vec3(.36,.249,.071);
        diffuseColor.rgb += vec3(.031,.043,.016) * canopyRim * (.56+.68*glint);
      `);
  };
}

export function plant(group,terrain,sun,culling,coasts) {
  const {heightAt} = terrain;
  const clearings=coasts.map(coast=>coast.clear).filter(Boolean);
  const reserved=(x,z,r)=>clearings.some(test=>test(x,z,r));
  const {stamp:shade,cast,path,noise,update} = landscapePaint(terrain,sun);
  for(const coast of coasts) {
    for(const [points,width] of coast.paths||[]) path(points,width);
    for(const [x,y,z,w,h,d] of coast.shadows||[]) {
      shade(x,z,w*1.28,d*1.28,1.71);
      cast(x,y,z,w,h,d);
    }
  }
  const verge=shoulders(group,terrain,shade,cast,culling);
  const crownGeo = crown(1), closeGeo = crown(2), brushGeo = crown(0), rockGeo = outcrop();
  const distantScrub=smallSilhouette(), distantRock=smallSilhouette(true);
  const breeze={value:new THREE.Vector2(0,.55)};
  const bands = [], allCrowns=[], scrubland=[], outcrops=[];
  const greens = [0x41785c,0x51855c,0x779c5f,0x548459,0x2b6654,0x426d55];
  const scrub = [0x7c9157,0x919c5e,0x669565,0x769458,0x557d56,0x547e53];
  const shale = [0x987261,0xba8d68,0x897163,0xa18270,0xa86a50];

  for (const south of [true, false]) {
    const rand = seeded(south ? 1937 : 1967);
    const pick = list => list[(rand() * list.length) | 0];
    const side = south ? 1 : -1;
    const detail = seeded(south ? 753 : 834);
    const trunks = new BayForms(), crowns = [], bushes = [], rocks = [], groves = [];
    const sections=[];
    const forest={trunks,crowns,sections,terrain,shade,cast};
    const cypress=(x,z,h) => plantCypress(forest,x,z,h);
    function shrub(x,z,size,small = true) {
      const y = heightAt(x,z);
      if (y < 1.7) return;
      const list = small ? bushes : groves;
      const h=size*(.41+rand()*.29), color=small ? scrub : greens;
      let yaw=rand()*TAU;
      const tint=pick(color);
      let roll=(rand()-.5)*.32;
      if(size>3) {
        const gx=(heightAt(x-size,z)-heightAt(x+size,z))/(2*size);
        const gz=(heightAt(x,z-size)-heightAt(x,z+size))/(2*size);
        const slope=Math.hypot(gx,gz);
        if(slope>.17) {
          yaw=Math.atan2(-gz,gx);
          roll=-.83*Math.atan(slope);
        }
      }
      if(reserved(x,z,size))return;
      list.push([x,y+size*.045,z,size,h,size*.83,yaw,tint,roll]);
      shade(x,z,size*1.45,size*1.25,1.18);
      cast(...list[list.length-1].slice(0,6));
    }
    function rock(x,z,size,tall = false) {
      const y = heightAt(x,z);
      if (y < -1.9) return;
      rocks.push([x,y-size*.44,z,size*(.79+rand()*.39),size*(tall ? 1.09 : .49)*(.64+rand()*.42),
        size*(.69+rand()*.22),rand()*TAU,pick(shale),.18+rand()*.49]);
      shade(x,z,size*1.02,size*.97,.33);
    }

    // Deliberately frame the approach to the toll booths, then open up the
    // view of the entire span just beyond the buildings.
    const planting = south
      ? [[1751,-21,13],[1733,-21,9],[1691,-28,12],[1678,-24,11],[1634,-36,15],
        [1720,26,15],[1736,23,9],[1676,32,12],[1656,25,9],[1620,44,12],
        [1594,60,9],[1586,-61,11],[1465,75,9],[1441,65,12],[1431,57,8],[1460,-72,9]]
      : [[1490,55,11],[1540,20,8],[1570,-32,13],[1635,26,9],[1660,-27,15],
        [1798,21,10],[1858,-24,14],[1874,-26,11],[1915,27,16]];
    for (const [station,u,h] of planting) {
      const p = roadPoint(-side * station,u);
      cypress(p.x,p.z,h);
    }
    for (let i = 0; i < (south ? 38 : 16); i++) {
      const p = roadPoint(-side*(south ? 1640+rand()*488 : 1560+rand()*560),
        (rand() > .5 ? -1 : 1) * (32 + rand()*59));
      cypress(p.x,p.z,7+rand()*15);
    }
    for (let i=0; i<194; i++) {
      const station = (south ? 1615 : 1499) + rand()*541;
      const margin = south ? 34*(1-smooth(1615,1650,station)) : 0;
      const p = roadPoint(-side*station, (rand()>.5 ? -1 : 1)*(16.3+margin+rand()*14));
      const r = .57 + rand()*2.28;
      if (i%5 === 0) rock(p.x,p.z,r);
      else shrub(p.x,p.z,r);
    }
    // Dense Monterey cypress windbreaks on the Presidio ridgeline, lighter
    // eucalyptus stands around the Fort Baker saddle on the north side.
    const stands = south
      ? [[-94,1720,54,110],[-173,1956,65,146],[156,1625,76,106],[356,1783,168,105],
        [311,2124,222,216],[782,2250,351,185],[1242,2354,388,166],[476,1585,181,95]]
      : [[254,1980,96,200],[451,1922,143,109],[-353,1614,122,85],[-551,1976,152,125],
        [-380,1106,88,61],[-692,1223,124,144]];
    for (const [cx,cz,w,d] of stands) {
      for (let i = 0; i < 35; i++) {
        const x = cx + (rand() + rand() - 1) * w;
        const z = side * (cz + (rand() + rand() - 1) * d);
        const [s,u] = projectRoad(x,z);
        if (Math.abs(u) < (Math.abs(Math.abs(s)-1510)<105 ? 75 : 34)) continue;
        shrub(x,z,7+rand()*11,false);
      }
    }
    for (let i = 0; i < (south ? 160 : 402); i++) {
      const z = side * (south ? 1150 + rand()*533 : 647 + rand()*869);
      const x = south ? (rand()-.21)*603 : -32 - rand()*456;
      if (south && Math.abs(x)<79 && z > 1360) continue;
      if (heightAt(x,z)<0) continue;
      const scale = 1.12+rand()*4.27;
      if (south && marineDistance(x,z)<9+scale*1.81) continue;
      const [s,u] = projectRoad(x,z);
      if (Math.abs(u)<17+1.5*scale && Math.abs(s)>1160) continue;
      const gradient = Math.hypot(heightAt(x+5,z)-heightAt(x-5,z),heightAt(x,z+5)-heightAt(x,z-5));
      if (gradient > 5) {
        // Leave steep exposed faces readable as continuous layered sandstone.
        if (heightAt(x,z) < 19) rock(x,z,scale,true);
        continue;
      }
      shrub(x,z,scale);
      if (detail() > .58) shrub(x+scale*.92, z+.63*scale,scale*.58);
    }
    // Broken bluffs and surf rocks near the two masonry points.
    const coastRand = seeded(south ? 1849 : 1864);
    function basalt(x,z,width,h) {
      const tint = coastRand() < .5 ? 0x87644e : 0x705754;
      rocks.push([x,-.23,z,width,h,width*(.52+coastRand()*.46),coastRand()*TAU,tint,coastRand()*.53]);
    }
    for(const coast of coasts) {
      for(const rock of coast.rocks) if(rock[2]*side>0) rocks.push(rock);
      for(const crown of coast.canopies||[]) if(crown[2]*side>0) bushes.push(crown);
      for(const [x,z,r] of coast.groves||[]) if(z*side>0) shrub(x,z,r,false);
      for(const [x,z,h] of coast.trees||[]) if(z*side>0) cypress(x,z,h);
    }
    if (!south) {
      const bank=seeded(1928);
      // Broken bands of coast scrub rooted in the uphill side of the
      // trail. Follow the contour so that the crowns hug the steep rock.
      for(const [x,z,scale=1] of [[26,-697],[21,-733],[7,-743],[13,-786],[16,-838],[12,-891],
        [9,-912],[16,-928],[8,-952],[28,-979],[24,-1009],[23,-1044],[17,-1082],[13,-1166],
        [-45,-696,2.45],[-64,-771,2.6],[-92,-752,2.3],[-163,-849,3.1],[-172,-813,2.7],
        [-217,-772,2.35],[-263,-793,2.9],[-288,-755,2.1],[-336,-831,2.7],[-388,-876,2.8]]) {
        const slope=(bank()-.5)*.78, hue=2+Math.floor(bank()*4);
        for(let i=0;i<7;i++) {
          const o=(i-3)*1.97*scale, v=(bank()-.5)*5.64*scale+o*slope;
          const dx=x+(x>0 ? v : o*.63+(bank()-.5)*9.7);
          const dz=z+(x>0 ? o : v+(bank()-.5)*12.2)+(bank()-.5)*4.7;
          const y=heightAt(dx,dz), r=scale*(1.31+bank()*1.64-.23*Math.abs(i-3));
          if(y<5 || y>39.2*scale) continue;
          const gx=(heightAt(dx-r,dz)-heightAt(dx+r,dz))/(2*r);
          const gz=(heightAt(dx,dz-r)-heightAt(dx,dz+r))/(2*r);
          const yaw=Math.atan2(-gz,gx), roll=-.83*Math.atan(Math.hypot(gx,gz));
          if(i===1 || i===5) {
            rocks.push([dx,y-.37*r,dz,r*1.18,r*.68,r*1.62,yaw,
              i===1 ? 0x997566 : 0xa9886c,roll+.19]);
          } else {
            bushes.push([dx,y-.04*r,dz,r*1.14,r*(.38+bank()*.24),r*1.26,yaw,
              scrub[hue-i%2],roll]);
          }
          shade(dx,dz,r*.97,r*1.26,.79);
        }
      }
    } else {
      for(const [x,z,h] of [[-61,1427,8.4],[-65,1436,11.2],[-69,1441,8.6],[-71,1518,10.4],
        [-67,1536,12.6],[84,1466,11],[64,1482,9],[73,1534,12.7],[78,1542,10.1]]) cypress(x,z,h);
      for(const [x,z,h] of [[30,1098,10],[47,1100,10],[54,1099,8.9],[18,1103,12]]) cypress(x,z,h);
      for(let i=0;i<27;i++) shrub(20+42*rand(),1091+22*rand(),1.29+rand()*3.38);
      shade(15,1091,14,16,1.12);
      for(let i=0; i<6; i++) {
        const a=SEAWALL[i], b=SEAWALL[i+1], len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const dx=(b[0]-a[0])/len, dz=(b[1]-a[1])/len;
        const shades=[0x605655,0x726059,0x584f50,0x816754];
        for(let k=0; k<len; k+=1.16+coastRand()*.94) {
          const h=1.14+.85*coastRand(), r=1.58+coastRand(), offset=1.28+coastRand();
          const shade=shades[(coastRand()*4)|0], roll=(coastRand()-.5)*1.07;
          rocks.push([a[0]+dx*k+dz*offset,.88,a[1]+dz*k-dx*offset,
            r,h,r*.78,coastRand()*TAU,shade,roll]);
          if(k%2>1) basalt(a[0]+dx*k+dz*3.7,a[1]+dz*k-dx*3.7,r*.67,.66+coastRand());
        }
      }
    }
    for(const patch of verge.shrubs) if(patch[1]*side>0) shrub(...patch);
    const label = south ? 'Presidio' : 'Marin';
    const wood = trunks.mesh(group,label+' · cypress branches',true);
    allCrowns.push(...crowns);
    scrubland.push(...bushes,...groves);
    outcrops.push(...rocks);
    bands.push({wood,side});
    culling.branches(wood,sections);
  }
  const foliage=allCrowns.concat(scrubland);
  const levels=(name,items,choices,shadows=0)=>{
    const sets=choices.map(([geometry,radius],i)=>{
      const mesh=scatter(group,geometry,items,name+' · '+i,shadows>0,i===0);
      if(shadows) leafy(mesh,noise,breeze);
      return {mesh,radius};
    });
    culling.plants(sets,items,shadows);
  };
  levels('Coastal plants',foliage,[[closeGeo,44],[crownGeo,17.8],[brushGeo,5.2],[distantScrub,0]],allCrowns.length);
  levels('Coastal rock',outcrops,[[rockGeo,8.3],[distantRock,0]]);
  return (state,dt,camera) => {
    update(state,dt);
    breeze.value.set(state.time,state.weather==='rain' ? 1.22 : .55+Math.abs(state.wind || 0)*.6);
    verge.update(state);
    for (const {wood,side} of bands) {
      wood.castShadow = Math.abs(state.s * side + 1780)<442;
    }
  };
}
