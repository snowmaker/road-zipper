// Small mesh builder for batched, vertex-painted props. Points have optional
// fourth component for baked light falloff. All dimensions are in meters.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
const ink = new THREE.Color();
const up = new THREE.Vector3(0, 1, 0);
const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const euler = new THREE.Euler();
const unit = new THREE.Vector3(1, 1, 1);

function localRect(x, y, z, w, d, ao) {
  return [[x - w, y, z - d, ao], [x + w, y, z - d, ao],
    [x + w, y, z + d, ao], [x - w, y, z + d, ao]];
}

export class BayForms {
  constructor() {
    this.xyz = [];
    this.norm = [];
    this.rgb = [];
    this.indices = [];
    this.frame = new THREE.Matrix4();
  }

  at(x, y, z, yaw = 0, pitch = 0, roll = 0) {
    const sub = Object.create(this);
    sub.frame = new THREE.Matrix4().makeRotationFromEuler(euler.set(pitch, yaw, roll, 'YXZ'))
      .setPosition(x, y, z).premultiply(this.frame);
    return sub;
  }

  face(paint, points) {
    const first = this.xyz.length / 3;
    const p = points[0], q = points[1], r = points[2];
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    n.crossVectors(a, b);
    if (n.lengthSq() < 1e-14) return;
    n.transformDirection(this.frame);
    ink.set(paint);
    for (const point of points) {
      const gain = point[3] ?? 1;
      b.fromArray(point).applyMatrix4(this.frame);
      this.xyz.push(b.x, b.y, b.z);
      this.norm.push(n.x, n.y, n.z);
      this.rgb.push(ink.r * gain, ink.g * gain, ink.b * gain);
    }
    for (let i = 2; i < points.length; i++) this.indices.push(first, first + i - 1, first + i);
  }

  // Rings run clockwise in XZ when seen from above. A single vertex
  // on the last ring draws a pyramid or cone without degenerate faces.
  loft(paint, lower, upper, cap = true, floor = false) {
    const sides = lower.length;
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      const wall = upper.length === 1
        ? [lower[i], upper[0], lower[next]]
        : [lower[i], upper[i], upper[next], lower[next]];
      this.face(Array.isArray(paint) ? paint[i] : paint, wall);
    }
    if (cap && upper.length > 2) {
      const top = cap === true ? (Array.isArray(paint) ? paint[0] : paint) : cap;
      this.face(top, upper.slice().reverse());
    }
    if (floor) this.face(Array.isArray(paint) ? paint[0] : paint, lower);
  }

  // The y of upright shapes is their *base*, so a stack reads bottom up.
  box(color, x, y, z, w, h, d, top = true, ao = .73, floor = false) {
    this.loft(color, localRect(x, y, z, w / 2, d / 2, ao),
      localRect(x, y + h, z, w / 2, d / 2, 1), top, floor);
  }

  roof(color, x, y, z, w, h, d, ridge = .66) {
    const bottom = localRect(x, y, z, w / 2, d / 2, .78);
    if (!ridge) return this.loft(color, bottom, [[x, y + h, z]]);
    const l = [x - w * ridge / 2, y + h, z], r = [x + w * ridge / 2, y + h, z];
    this.face(color, [bottom[0], l, r, bottom[1]]);
    this.face(color, [bottom[1], r, bottom[2]]);
    this.face(color, [bottom[2], r, l, bottom[3]]);
    this.face(color, [bottom[3], l, bottom[0]]);
  }

  tube(color, x, y, z, radius, height, rTop = radius, segments = 8, ao = .76, cap = true) {
    const lower = [], upper = [];
    for (let i = 0; i < segments; i++) {
      const angle = (i + .5) * TAU / segments;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      lower.push([x + dx * radius, y, z + dz * radius, ao]);
      if (rTop) upper.push([x + dx * rTop, y + height, z + dz * rTop]);
    }
    if (!rTop) upper.push([x, y + height, z]);
    this.loft(color, lower, upper, cap);
  }

  // Center and radii. Share rings for smooth shading on heads, bushes and
  // small fittings. The optional positive ripple breaks up a leafy edge.
  ellipsoid(color, x, y, z, rx, ry, rz, sides=8, rows=4, ripple=0) {
    const first = this.xyz.length/3;
    ink.set(color);
    const point = (u,v,w,r) => {
      b.set(x+u*rx*r,y+v*ry,z+w*rz*r).applyMatrix4(this.frame);
      n.set(u/rx,v/ry,w/rz).transformDirection(this.frame);
      const shade=.88+.32*v;
      this.xyz.push(b.x,b.y,b.z);
      this.norm.push(n.x,n.y,n.z);
      this.rgb.push(ink.r*shade,ink.g*shade,ink.b*(shade-.09*v));
    };
    point(0,-1,0,1);
    for(let i=1; i<rows; i++) {
      const latitude=(i/rows-.5)*Math.PI, h=Math.sin(latitude), r=Math.cos(latitude);
      const row=first+1+(i-1)*sides;
      for(let j=0; j<sides; j++) {
        const angle=(j+i*.17)*TAU/sides;
        const variation=1+ripple*(.75*Math.cos(3*angle)+.25*Math.sin(5*angle+h));
        point(Math.cos(angle)*r,h,Math.sin(angle)*r,variation);
        const m=row+j, next=row+(j+1)%sides;
        if(i===1) this.indices.push(first,m,next);
        else this.indices.push(m-sides,m,next,m-sides,next,next-sides);
        if(i===rows-1) this.indices.push(m,row+sides,next);
      }
    }
    point(0,1,0,1);
  }

  rod(color, from, to, radius, rTop = radius, segments = 5) {
    a.fromArray(from);
    b.fromArray(to).sub(a);
    const length = b.length();
    if (length < .00001) return;
    rotation.setFromUnitVectors(up, b.normalize());
    const sub = Object.create(this);
    sub.frame = new THREE.Matrix4().compose(a, rotation, unit).premultiply(this.frame);
    sub.tube(color, 0, 0, 0, radius, length, rTop, segments, .86);
  }

  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.xyz, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.rgb, 3));
    geometry.setIndex(this.indices);
    return geometry;
  }

  mesh(group, name, shadows = false, double = false, material) {
    const geometry=this.geometry();
    const mesh = new THREE.Mesh(geometry, material || new THREE.MeshLambertMaterial({
      vertexColors: true, side: double ? THREE.DoubleSide : THREE.FrontSide
    }));
    mesh.name = name;
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    group.add(mesh);
    return mesh;
  }
}
