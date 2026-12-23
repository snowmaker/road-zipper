import * as THREE from 'three';
import { mix } from './road.js';
import { SEAWALL } from './bay-terrain.js';
import { mainViewOnly } from './bay-cull.js';

// Intersect terrain triangles with the bay. Every adjoining triangle reuses
// the exact same waterline crossing, including its outward normal.
export function breakingWaves(group, terrain, coasts, culling) {
  const geo = terrain.mesh.geometry;
  const index = geo.index.array, p = geo.attributes.position.array, normal = geo.attributes.normal.array;
  const pos = [], offsets = [], tri = [];
  const sea = .135;
  function crossing(a,b) {
    if (p[a+1] < sea) [a,b] = [b,a];
    const u = (sea-p[a+1]) / (p[b+1]-p[a+1]);
    const x = mix(p[a],p[b],u), z = mix(p[a+2],p[b+2],u);
    let nx = mix(normal[a],normal[b],u), nz = mix(normal[a+2],normal[b+2],u);
    if (nx*(p[b]-p[a]) + nz*(p[b+2]-p[a+2]) <= 0) {
      nx = p[b]-p[a];
      nz = p[b+2]-p[a+2];
    }
    const width = (13+4.7*Math.cos(x*.048+z*.029))/Math.max(.00001,Math.hypot(nx,nz));
    return [x,z,nx*width,nz*width];
  }
  function band(a,b) {
    const i = offsets.length;
    for (const point of [a,b]) {
      const [x,z,dx,dz] = point;
      pos.push(x-.07*dx,sea,z-.07*dz,x+dx,sea,z+dz);
      offsets.push(-.07,1);
    }
    tri.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  for (let i=0; i<index.length; i+=3) {
    const a=index[i]*3, b=index[i+1]*3, c=index[i+2]*3;
    if (Math.abs(p[a])>3000 || Math.abs(p[a+2])>2900) continue;
    // A modeled strip follows the coastal road and individual sea stacks.
    if(p[a]>22 && p[a]<208 && p[a+2]<-644 && p[a+2]>-1496)continue;
    const low=p[a+1]<sea, mid=p[b+1]<sea, end=p[c+1]<sea;
    if (low === mid && low === end) continue;
    if (low !== mid && low !== end) band(crossing(a,b),crossing(c,a));
    else if (low !== mid) band(crossing(a,b),crossing(b,c));
    else band(crossing(a,c),crossing(b,c));
  }
  // The fort's riprap projects beyond the DEM on Marine Drive.
  const normals = [[-5,-8],[0,-14],[4,-11],[7,-7],[10,-3],[14,2],[10,6]];
  const wall = normals.map(([u,v],i) => [SEAWALL[i][0]+.21*u,SEAWALL[i][1]+.21*v,u,v]);
  for (let i=1; i<wall.length; i++) band(wall[i-1],wall[i]);
  for (const shore of coasts) for (const contour of shore.foam) {
    for (let i=1; i<contour.length; i++) band(contour[i-1],contour[i]);
  }
  // Match the north pier's stepped base and south pier's oval fender. The
  // small gap inside the fender sits in the lee and stays calm.
  let previous;
  for(let i=0;i<=40;i++) {
    const a=i*Math.PI/20, c=Math.cos(a), s=Math.sin(a);
    const edge=[33*c,640+20*s,5.4*c,6.1*s];
    if(i) band(previous,edge);
    previous=edge;
  }
  const edge=[];
  for(const side of [-1,1]) {
    const z=-640+9.28*side;
    for(const x of [20.5,18.7,16.5,9.7,7.72,0,-7.72,-9.7,-16.5,-18.7,-20.5]) {
      const corner=Math.abs(x)>20;
      edge.push([x*side,z+side*(Math.abs(x)>8 && Math.abs(x)<18 ? .78 : 0),
        corner ? Math.sign(x)*side*4.4 : 0,4.83*side]);
    }
  }
  for(let i=0;i<edge.length;i++)band(edge[i],edge[(i+1)%edge.length]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('coast', new THREE.Float32BufferAttribute(offsets,1));
  geometry.setIndex(tri);
  const mat = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });
  mat.forceSinglePass = true;
  const tide = {value:0};
  mat.onBeforeCompile = shader => {
    shader.uniforms.tide = tide;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute float coast;
        varying vec3 beach;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        beach = vec3(position.xz,coast);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 beach;
        uniform float tide;`)
      .replace('#include <color_fragment>',`
        float depth = beach.z;
        vec2 uv = beach.xy;
        float breakUp = .5+.18*sin(dot(uv,vec2(.31,.18))-.34*tide)
          +.2*cos(dot(uv,vec2(.11,.36))+.39*tide)
          +.12*sin(dot(uv,vec2(.92,.43))+.6*tide);
        float line = depth + .095 * sin(dot(uv,vec2(-.24,.31))-.7*tide);
        float tideLine = .5+.5*sin(23.*line+tide*1.4+breakUp*2.);
        float width = smoothstep(.12,.75,breakUp);
        float foam = (1.-smoothstep(.0,.7,depth)) * (.42+.58*width);
        foam *= .63+.37*smoothstep(.11,.78,tideLine);
        diffuseColor = vec4(mix(vec3(.054,.57,.48),vec3(.91,.995,.92),smoothstep(.15,.7,foam)),
          (1.-smoothstep(.19,1.,depth)) * (.19+.74*foam));
      `);
  };
  const mesh = new THREE.Mesh(geometry,mat);
  mesh.name = 'White water · Golden Gate shoreline';
  culling.tiles(mainViewOnly(mesh),164,Infinity,1.5);
  group.add(mesh);
  return state => { tide.value = state.time; };
}
