import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Keep the same instances, matrices and culling for both passes. A short
// range at the end of the buffer casts the sun shadow. Regular views and
// reflections still draw every visible bolt and hinge of the full mesh.
export function shadowShape(mesh,hull){
  const size=g=>g.index?g.index.count:g.attributes.position.count;
  const count=size(mesh.geometry),silhouette=size(hull);
  const geometry=mergeGeometries([mesh.geometry,hull]);
  mesh.geometry=geometry;
  geometry.setDrawRange(0,count);
  mesh.onBeforeShadow=()=>geometry.setDrawRange(count,silhouette);
  mesh.onAfterShadow=()=>geometry.setDrawRange(0,count);
}
