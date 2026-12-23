// World axes: x east, y above the bay, z south. Station s increases north.
import {Vector3} from 'three';

export const LANE = 3.05, GUIDE = LANE / 2;
export const START = -1774, FINISH = 1774, BLOCKS = 3517;
export const PITCH = (FINISH - START - 2 * 8.1) / BLOCKS;
export const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(x, max));
export const mix = (a, b, t) => a + (b - a) * t;
export function smooth(a, b, x) {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}

// The two approaches ease into bends, straightening at the toll plaza.
export function roadX(s) {
  const east = Math.max(0, -s - 1560), west = Math.max(0, s - 1130);
  return .00033 * east * east - .00035 * west * west + .00046 * Math.max(0, west - 535) ** 2;
}
export function roadDX(s) {
  return -.00066 * Math.max(0, -s - 1560) - .00070 * Math.max(0, s - 1130) + .00092 * Math.max(0, s - 1665);
}
export function roadY(s) {
  const a = Math.min(1200, Math.abs(s));
  const approach = Math.max(0, Math.abs(s) - 1200);
  return 67 - .0000075 * a * a - .018 * approach
    + (s > 0 ? .000052 : .000011) * approach * approach;
}
export function roadSlope(s) {
  if (Math.abs(s) < 1200) return -.000015 * s;
  return s > 0 ? -.018 + .000104 * (s - 1200) : .018 - .000022 * (-s - 1200);
}
// The approaches use station along the north axis. A metre of station
// covers more than a metre of pavement on the bend through Marin.
export const roadPitch=s=>Math.atan2(roadSlope(s),Math.hypot(1,roadDX(s)));
export const roadStride=s=>Math.hypot(1,roadDX(s),roadSlope(s));
export function roadPoint(s, x = 0, y = 0, target = new Vector3()) {
  const dx = roadDX(s), lateral = x / Math.sqrt(1 + dx * dx);
  return target.set(roadX(s) + lateral, roadY(s) - Math.abs(x) * .009 + y, -s + lateral * dx);
}
export const zipX = z => GUIDE * (2 * smooth(-7, 7, z) - 1);
export const zipLift = z => .102 * smooth(8.1, 5.7, Math.abs(z));
export function seeded(seed = 471) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
