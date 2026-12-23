// A fitted digital elevation model. The bridge and road take precedence over
// the survey where we reshape the abutments, plazas and freeway cuts.
import * as THREE from 'three';
import { X, Z, elevations } from './bay-height.js';
import { roadX, roadY, roadDX, mix, clamp, smooth } from './road.js';

export const VISTA = { x: 99, z: -1400, height: 54.25 };
export const SPENCER = { x:-231, z:-918, height:126.62, yaw:.59 };
export const FORT = { x: 4, z: 1032, height: 3.6 };
export const SEAWALL = [[-38,990],[-14,983],[39,984],[59,994],[67,1020],
  [70,1067],[65,1095],[-13,1083],[-42,1061]];

// Marine Drive bends along the water below Battery East. A few extra meters
// of shoulder are enough to stop the DEM from breaking through the pavement.
const drive = [[59.2,1071],[60,1085],[77,1101],[90,1123],[105,1153],[131,1171],
  [167,1191],[231,1209],[314,1224],[405,1233],[485,1246],[522,1271],
  [543,1291],[554,1320],[566,1357]];
export const marineDrive = new THREE.CatmullRomCurve3(drive.map(([x,z])=>new THREE.Vector3(x,3.98,z)));
const bends = marineDrive.getSpacedPoints(62).slice(1).map((p,i)=>{
  const q=marineDrive.getPointAt(i/62);
  const dx=p.x-q.x,dz=p.z-q.z;
  return {x:q.x,z:q.z,dx,dz,lenSq:dx*dx+dz*dz};
});
const N = X.length, M = Z.length;

// Project against finite segments so the flatter sections do not build
// an artificial spit where the coast turns sharply at the Warming Hut.
export function marineDistance(x,z) {
  let nearest=Infinity;
  for(const line of bends) {
    const u=x-line.x,v=z-line.z;
    const t=clamp((u*line.dx+v*line.dz)/line.lenSq);
    nearest=Math.min(nearest,(u-t*line.dx)**2+(v-t*line.dz)**2);
  }
  return Math.sqrt(nearest);
}

export const beachEdge=[[571,1291],[645,1369],[715,1453],[841,1525],[956,1637],
  [1040,1689],[1163,1744],[1310,1721],[1490,1678],[1578,1690],[1745,1646]];

// Surveyed quay behind the long piers. The 65 m city grid otherwise
// catches isolated roofs as separate islands out in front of the wharf.
export const EMBARCADERO=[[2664,1786],[2731,1856],[2834,1730],[2902,1667],
  [3085,1636],[3231,1665],[3325,1745],[3450,1889],[3543,2039],[3636,2278],
  [3710,2383],[3780,2481],[3896,2641],[4005,2769],[4120,2882]];

export function quayDistance(x,z) {
  if(x<EMBARCADERO[0][0])return Infinity;
  for(let i=1;i<EMBARCADERO.length;i++) {
    const [x1,z1]=EMBARCADERO[i];
    if(x>x1)continue;
    const [x0,z0]=EMBARCADERO[i-1];
    return z-mix(z0,z1,(x-x0)/(x1-x0));
  }
  return Infinity;
}

function beachDistance(x,z) {
  for(let i=1;i<beachEdge.length;i++) {
    const [x1,z1]=beachEdge[i];
    if(x>x1)continue;
    const [x0,z0]=beachEdge[i-1];
    return z-mix(z0,z1,clamp((x-x0)/(x1-x0)));
  }
  return Infinity;
}

// Approximate signed station and perpendicular distance from centerline. Road
// cut widths are measured perpendicular to the shoulders even around bends.
export function projectRoad(x, z) {
  let s = clamp(-z, -2400, 2400);
  for (let i = 0; i < 3; i++) {
    const d = roadDX(s);
    s = clamp(s + ((x - roadX(s)) * d - z - s) / (1 + d * d), -2400, 2400);
  }
  return [s, (x - roadX(s)) * Math.hypot(1, roadDX(s))];
}

function sculpt(x, z, h) {
  if (Math.abs(x) < 630 && Math.abs(z) < 2620) {
    const [s, u] = projectRoad(x, z);
    const a = Math.abs(s), r = Math.abs(u), north = s > 0;
    const plane = roadY(s) - Math.min(r, 56) * .009 - .29;
    const plaza = !north ? 1 - smooth(79, 164, Math.abs(1500 - a)) : 0;
    const shoulder = mix(23, 72, plaza);
    const width = north ? 81 : 53;
    const ramp = north ? smooth(1210, 1326, a) : smooth(1260, 1405, a);
    const w = (1 - smooth(shoulder, shoulder + width, r)) * (1 - smooth(2270, 2380, a));
    // The Fort Baker saddle is much lower than the elevated approach freeway.
    if (north && a > 1490) {
      const crest = smooth(1490, 1670, a) * (1 - smooth(2080, 2290, a));
      h = mix(h, Math.max(h, plane - .49 * Math.max(0, r - 14)), crest * (1 - smooth(60, 160, r)));
    }
    const below = Math.min(h, plane - 16 + 8 * ramp);
    h = mix(h, mix(below, plane, ramp), w);
    // Additional height around portals. The final tunnel lining conceals the
    // short transition back to solid ground inside the mouth.
    const tunnel = smooth(2080, 2175, a) * (1 - smooth(2220, 2380, a));
    const outside = Math.max(smooth(24, 42, r), smooth(2215, 2250, a));
    h = mix(h, Math.max(h, plane + 26 + 4 * Math.sin(x * .03)), tunnel * outside * (1 - smooth(63, 180, r)));
    if (north) {
      if(x<-166&&x>-298&&z<-847&&z>-994) {
        const dx=x-SPENCER.x,dz=z-SPENCER.z;
        const across=Math.abs(.831*dx-.556*dz), along=Math.abs(.556*dx+.831*dz);
        const shelf=(1-smooth(32,50,across))*(1-smooth(22,39,along));
        h=mix(h,SPENCER.height-.64,shelf);
      }
      const vista = (1 - smooth(55, 105, Math.abs(x - VISTA.x))) * (1 - smooth(62, 126, Math.abs(z - VISTA.z)));
      h = mix(h, VISTA.height, vista * smooth(13, 37, u));
      const turnout = smooth(11,17,u) * (1-smooth(59,90,x)) * (1-smooth(45,74,Math.abs(1364+z)));
      h = mix(h, Math.min(h,VISTA.height-.28), turnout);
      // Leave the little Lime Point shelf under the north tower.
      h = mix(h, 3, (1 - smooth(8, 21, Math.abs(x - 37))) * (1 - smooth(10, 24, Math.abs(z + 669))));
      if(x>20 && x<83 && z>-696 && z<-590) {
        const foot=Math.max(smooth(44,54,x),smooth(-661,-648,z));
        h=mix(h,-3.5,foot*smooth(20,31,x)*smooth(-693,-681,z));
      }
      if(Math.abs(x-105)<32 && Math.abs(z+1041)<33) h = -3.5;
    } else {
      const court = (1 - smooth(49, 63, Math.abs(x - FORT.x))) * (1 - smooth(49, 63, Math.abs(z - FORT.z)));
      h = mix(h, FORT.height, court);
      // Let the modeled seawall define the headland at the fort. The public
      // survey includes the parking apron, which otherwise doubles the edge.
      const apron = smooth(956,976,z) * (1 - smooth(1067,1113,z));
      const border = Math.max(smooth(32,47,x), smooth(-15,-34,x), 1 - smooth(992,1010,z));
      h = mix(h, -4, apron * border);
      if (x>26 && z>1071 && z<1393) {
        const radius=marineDistance(x,z);
        const shoulder=h>3.5 ? 17 : 10;
        h = mix(h,3.08,(1-smooth(shoulder,shoulder+14,radius))*smooth(1071,1085,z));
      }
    }
  }
  if(x> -1110&&x< -639&&z> -922&&z< -730) {
    // Round the tideline across the coarse western survey cells. A steady
    // sand slope keeps the thin foam curve continuous across Kirby Cove.
    const inland=-862+.00136*(x+932)**2-z;
    const edge=smooth(-1110,-1062,x)*(1-smooth(-687,-639,x));
    const steep=.23+.165*smooth(97,174,Math.abs(x+932));
    h=mix(h,inland*steep,edge*(1-smooth(18,44,Math.abs(inland))));
  }
  if(x>578&&x<1795&&z>1214&&z<2020) {
    // One continuous strand past the airfield, with a narrow tidal inlet
    // under the footbridge at the east end of the restored marsh.
    const distance=beachDistance(x,z);
    const coast=smooth(578,700,x)*(1-smooth(1670,1750,x));
    const shore=mix(-3.5,2.64,smooth(-27,23,distance));
    const lawn=1-smooth(45,90,distance);
    const marsh=smooth(1.16,.71,Math.hypot((x-1412)/143,(z-1837+.12*(x-1412))/55));
    const inlet=smooth(58,19,Math.abs(x-1492))*(1-smooth(1782,1836,z));
    h=mix(h,mix(h,shore,lawn),coast);
    h=mix(h,-3.5,Math.max(marsh,inlet));
  }
  if(x>1795&&x<2510&&z>1400&&z<1920) {
    // Clear the coarse elevation samples where we model yacht slips
    // and the piers at Fort Mason in geometry.
    const west=x<2083 && x>1821 && z<(x<1988 ? 1811-.12*(x-1821) : 1698);
    const east=x>2258 && x<2382 && z<(x<2320 ? 1754 : 1871);
    if(west||east||(x>=2382&&z<1718)) h=-3.5;
  }
  if(x>1550&&x<1990&&z>1860&&z<2300) {
    // Level the two blocks around the Palace. Include the grid vertices
    // beyond the far kerb so interpolated slopes do not cover the street.
    const radius=Math.max(Math.abs(x-1766)/156,Math.abs(z-2082)/146);
    h=mix(h,1.93,1-smooth(1.04,1.34,radius));
  }
  if(x>2664&&x<4120&&z>1180&&z<2970) {
    const distance=quayDistance(x,z);
    const quay=mix(-3.5,2.77,smooth(-24,2,distance));
    const blend=smooth(2664,2772,x)*(1-smooth(4022,4120,x));
    h=mix(h,quay,blend*(1-smooth(22,94,distance)));
    // Telegraph Hill and its east bluff beneath Coit Tower.
    const hill=Math.hypot((x-3447)/126,(z-2290)/143);
    if(hill<1.15)h=Math.max(h,71*(1-smooth(.174,1.24,hill)));
  }
  const fade = Math.max(smooth(4830, 5700, Math.abs(z)), smooth(4150, 4920, Math.abs(x)));
  return mix(h, -5, fade);
}

function below(axis, query) {
  let a = 0, b = axis.length - 1;
  while (b - a > 1) {
    const mid = (a + b) >> 1;
    if (axis[mid] < query) a = mid;
    else b = mid;
  }
  return a;
}

export function makeTerrain(group) {
  const survey = elevations();
  const h = new Float32Array(M * N);
  const pos = new Float32Array(M * N * 3);
  const colours = new Float32Array(pos.length);
  const indices = [];
  // Round the lidar ridges at a local mesh cell scale, retaining steep coasts.
  for (let j = 0; j < M; j++) {
    const z = Z[j];
    for (let i = 0; i < N; i++) {
      const x = X[i], k = j * N + i;
      let y = survey[k] || -3.5;
      if (i && j && i < N - 1 && j < M - 1 && y > 5) {
        const nearby = (survey[k - 1] + survey[k + 1] + survey[k - N] + survey[k + N]) * .25;
        y = mix(y, nearby, .29);
      }
      y *= 1 - .15 * smooth(1400, 4200, Math.hypot(x, z));
      // Preserve the sweeping Hawk Hill silhouette without making its
      // foreshortened western bluff compete with the tower.
      if (z < -630 && x < -60 && y > 0) {
        const w = smooth(-60,-174,x) * smooth(-620,-312,x) * smooth(-1180,-965,z);
        y *= 1 - .11*w;
        y += w * smooth(0,20,y) * (2.87 * Math.sin(.087*x+.029*z) + 1.46 * Math.cos(.13*z));
      }
      if (z < -653 && z > -1120 && x>-365 && x<32) {
        const w=smooth(3,23,y)*(1-smooth(66,123,y))*smooth(32,-7,x)*smooth(-365,-293,x);
        y+=w*(1.46*Math.sin(.138*x+.084*z)+.82*Math.sin(.216*x-.116*z));
      }
      h[k] = sculpt(x, z, y);
      pos[3 * k] = x;
      pos[3 * k + 1] = h[k];
      pos[3 * k + 2] = z;
      if (i && j) {
        const a = k - N - 1, b = k - N, c = k - 1;
        if (Math.max(h[k], h[a], h[b], h[c]) > -.7) {
          indices.push(a, c, b, b, c, k);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const rock = new THREE.Color(0xb0886b), bluff = new THREE.Color(0x7b6960);
  const meadow = new THREE.Color(0x95a860), summer = new THREE.Color(0xc0ac66);
  const sage = new THREE.Color(0x578068), ridge = new THREE.Color(0x547978);
  const wash = new THREE.Color(0xe3cf9f), foreshore = new THREE.Color(0x635f58);
  const green = new THREE.Color(), cliff = new THREE.Color(), normal = geo.attributes.normal;
  for (let j = 0; j < M; j++) {
    const z = Z[j];
    for (let i = 0; i < N; i++) {
      const x = X[i], k = j * N + i, y = h[k];
      const ny = normal.getY(k);
      const pattern = .44 + .24 * Math.sin(x * .009 + z * .014)
        + .19 * Math.sin(x * .021 - z * .006 + y * .021) + .12 * Math.cos(x * .051 + z * .031);
      const bare = 1 - smooth(.61, .87, ny + .12 * pattern);
      const distance = Math.hypot(x, z);
      green.copy(sage).lerp(meadow, smooth(.18, .77, pattern));
      if (z < 0) green.lerp(summer, smooth(.62, 1, pattern));
      cliff.copy(bluff).lerp(rock, smooth(.08, .81, pattern));
      green.lerp(cliff, bare);
      if (y < 15) {
        // The grass in the sheltered valleys descends almost to the
        // beach. Keep the weathered rock tint on the exposed bluffs.
        const cove=z<-1280 && x>91 && x<577 && z>-2150;
        const kirby=x<-717&&x>-1094&&z>-920&&z<-790;
        const beach=z>1250 && x>532 && x<2450;
        const lowland=cove||beach;
        let shoreline=lowland ? 1-smooth(.3,3.6,y) : 1-smooth(2,15,y);
        if(beach&&x<1746) shoreline=Math.max(shoreline,(1-smooth(24,59,beachDistance(x,z)))*(1-smooth(3,6,y)));
        green.lerp((beach||(cove&&ny>.87)) ? wash : foreshore,shoreline);
        if(beach&&x<2020) {
          const strand=beachDistance(x,z);
          const field=smooth(34,71,strand)*smooth(1.32,2.54,y)*(1-smooth(1956,2267,z));
          green.lerp(meadow,.79*field);
        }
        if(kirby&&ny>.79) green.lerp(wash,.95*(1-smooth(5,13,y)));
      }
      green.lerp(ridge, .85 * smooth(1450, 4200, distance));
      if (i && j && i < N - 1 && j < M - 1) {
        const lap = (h[k - 1] + h[k + 1] + h[k - N] + h[k + N]) * .25 - y;
        const occlusion = clamp(lap / Math.max(4, .25 * (X[i + 1] - X[i - 1])));
        green.multiplyScalar(1.04 - .32 * occlusion);
      }
      green.toArray(colours, k * 3);
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors: true}));
  mesh.name = 'Presidio · Marin Headlands · San Francisco Bay';
  // Plant shadows are already projected onto the ground atlas for both
  // lighting rigs, including beyond the truck's local shadow cascades.
  mesh.receiveShadow = false;
  group.add(mesh);

  // Sample exactly on the two triangles used by the mesh rather than a
  // bilinear surface, so vegetation and rock outcrops sit on the ground.
  function heightAt(x, z) {
    const i = below(X, x), j = below(Z, z), k = j * N + i;
    const u = clamp((x - X[i]) / (X[i + 1] - X[i]));
    const v = clamp((z - Z[j]) / (Z[j + 1] - Z[j]));
    return (u + v < 1)
      ? (1 - u - v) * h[k] + u * h[k + 1] + v * h[k + N]
      : (u + v - 1) * h[k + N + 1] + (1 - u) * h[k + N] + (1 - v) * h[k + 1];
  }
  return {heightAt, mesh};
}
