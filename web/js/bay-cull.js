// Keep each landscape batch to one draw. A long bridge shot usually sees
// one shore. Change the index and instance lists only as the lens moves past
// a tile or tree, without rebuilding vertex buffers or bounding volumes.
import * as THREE from 'three';
import { X } from './bay-height.js';
import { roadX } from './road.js';

// The water camera in sea.js uses the normal scene layer. Its maximum
// width of 780 px and the rippled reflection make small fittings, leaves
// and foam too fine to resolve. Keep those in the primary view only.
const detailLayer=1;
export function mainViewOnly(mesh) {
  mesh.layers.set(detailLayer);
  return mesh;
}

function dirty(attr, count) {
  attr.clearUpdateRanges();
  attr.addUpdateRange(0,count);
  attr.needsUpdate=true;
}

// A camera cut can suppress a draw before WebGL has copied the previous
// update. Retain the entire pending span until Three acknowledges it.
function dirtySpan(attr,first,end) {
  for(const range of attr.updateRanges) {
    first=Math.min(first,range.start);
    end=Math.max(end,range.start+range.count);
  }
  attr.clearUpdateRanges();
  attr.addUpdateRange(first,end-first);
  attr.needsUpdate=true;
}

// A terrain face is visible only from above its plane. Pack the slopes
// and a conservative altitude for an entire box of nearby camera positions.
// This keeps the culling exact while the truck and water lens are moving.
const halfWidth=32,halfHeight=6;
function surveyPlanes(tile,p) {
  const f=tile.faces,planes=new Float32Array(f.length);
  for(let i=0;i<f.length;i+=3) {
    const j=f[i],k=f[i+1],l=f[i+2];
    const ax=p.getX(j),ay=p.getY(j),az=p.getZ(j);
    const dx=p.getX(k)-ax,dy=p.getY(k)-ay,dz=p.getZ(k)-az;
    const ex=p.getX(l)-ax,ey=p.getY(l)-ay,ez=p.getZ(l)-az;
    const inv=1/(dx*ez-dz*ex);
    if(!(inv<0)) {
      // Retain an edge-on face if a future survey has repeated vertices.
      planes[i+2]=-Infinity;
      continue;
    }
    const u=(dy*ez-dz*ey)*inv,v=(dx*ey-dy*ex)*inv;
    const pad=halfHeight+(Math.abs(u)+Math.abs(v))*halfWidth+.1;
    planes[i]=u;
    planes[i+1]=v;
    planes[i+2]=ay-u*ax-v*az-pad;
  }
  tile.planes=planes;
  tile.forward=new f.constructor(f.length);
}

function frontFaces(tile,eye) {
  const {faces,planes,forward}=tile;
  const {x,y,z}=eye;
  let n=0;
  for(let i=0;i<faces.length;i+=3) {
    if(x*planes[i]+z*planes[i+1]+planes[i+2]>y)continue;
    forward[n++]=faces[i];forward[n++]=faces[i+1];forward[n++]=faces[i+2];
  }
  tile.active=forward.subarray(0,n);
}

function tilesFor(mesh,cell=0,detailRange=Infinity,padding=0) {
  if(Number.isFinite(detailRange))mainViewOnly(mesh);
  const g=mesh.geometry, attr=g.index, data=attr.array;
  const p=g.attributes.position;
  attr.setUsage(THREE.DynamicDrawUsage);
  const groups=new Map(), point=new THREE.Vector3();
  const columns=Math.ceil(X.length/7);
  // The terrain uses pairs of triangles from its irregular survey grid.
  // Other static meshes are grouped by meters, using all three corners
  // when bounding an edge that straddles a tile.
  const countPerFace=cell ? 3 : 6;
  const survey=!cell&&mesh.material.side===THREE.FrontSide;
  const center=survey?new THREE.Vector3(Infinity,Infinity,Infinity):null;
  let epoch=0;
  for (let i=0;i<data.length;i+=countPerFace) {
    const vertex=data[i];
    const key=cell
      ? Math.floor(p.getX(vertex)/cell)+65536*Math.floor(p.getZ(vertex)/cell)
      : Math.floor(vertex/(X.length*7))*columns+Math.floor((vertex%X.length)/7);
    let entry=groups.get(key);
    if(!entry) {
      entry={box:new THREE.Box3(),faces:[],on:null};
      groups.set(key,entry);
    }
    for(let j=0;j<countPerFace;j++) {
      entry.faces.push(data[i+j]);
      entry.box.expandByPoint(point.fromBufferAttribute(p,data[i+j]));
    }
  }
  const tiles=Array.from(groups.values());
  for(const tile of tiles) {
    tile.faces=new data.constructor(tile.faces);
    tile.active=tile.faces;
    if(survey)surveyPlanes(tile,p);
    tile.box.expandByScalar(padding);
  }
  return (frustum,eye,range,origin,ratio) => {
    const limit=Math.min(range,.00089*detailRange/Math.sqrt(ratio));
    let changed=false;
    if(survey&&(Math.abs(eye.x-center.x)>halfWidth ||
        Math.abs(eye.z-center.z)>halfWidth || Math.abs(Math.abs(eye.y)-center.y)>halfHeight)) {
      // All survey normals point upward. The higher of the camera and
      // its reflection sees a superset of the front-facing terrain.
      center.set(eye.x,Math.abs(eye.y),eye.z);
      epoch++;
    }
    for(const tile of tiles) {
      const on=frustum.intersectsBox(tile.box) && tile.box.distanceToPoint(eye)<limit;
      if(on&&survey&&tile.epoch!==epoch) {
        frontFaces(tile,center);
        tile.epoch=epoch;
        changed=true;
      }
      if(tile.on!==on) {
        changed=true;
        tile.on=on;
      }
    }
    if(!changed) return;
    let count=0;
    for(const tile of tiles) {
      if(!tile.on) continue;
      data.set(tile.active,count);
      count+=tile.active.length;
    }
    mesh.visible=count>0;
    g.setDrawRange(0,count);
    if(count) dirty(attr,count);
  };
}

// Plantings from both shores share one draw for each apparent size.
// Classification uses the projected radius, so a hedge in a telephoto
// picture gets the same soft silhouette as one by the driver's window.
function retainedPlants(batches,objects,shadowCount) {
  const transforms=batches[0].mesh.instanceMatrix.array.slice();
  const colors=batches[0].mesh.instanceColor.array.slice();
  const levels=batches.map(({mesh,radius})=>{
    if(!radius)mainViewOnly(mesh);
    const ma=mesh.instanceMatrix, ca=mesh.instanceColor;
    ma.setUsage(THREE.DynamicDrawUsage);
    ca.setUsage(THREE.DynamicDrawUsage);
    const order=new Int32Array(objects.length);
    return {mesh,ma,ca,order,threshold:radius*radius,count:0,first:0,end:0};
  });
  // Each plant knows its active level and slot. Removing one moves only
  // the final slot, without shifting every plant beyond the viewport edge.
  const levelOf=new Int8Array(objects.length).fill(-1),slotOf=new Int32Array(objects.length);
  function write(level,slot,i) {
    level.order[slot]=i;
    slotOf[i]=slot;
    const ma=level.ma.array,ca=level.ca.array;
    for(let j=0;j<16;j++)ma[slot*16+j]=transforms[i*16+j];
    for(let j=0;j<3;j++)ca[slot*3+j]=colors[i*3+j];
    level.first=Math.min(level.first,slot);
    level.end=Math.max(level.end,slot+1);
  }
  function move(i,next) {
    const previous=levelOf[i];
    if(previous===next)return;
    if(previous>=0) {
      const source=levels[previous],slot=slotOf[i],last=--source.count;
      if(slot!==last)write(source,slot,source.order[last]);
    }
    if(next>=0) {
      const target=levels[next];
      write(target,target.count++,i);
    }
    levelOf[i]=next;
  }
  // Crown detail changes with distance. The conservative bound includes
  // every level of its silhouette and the most oblique rock profile.
  const volumes=objects.map(([x,y,z,w,h,d]) => {
    const size=Math.max(w,h,d);
    const sphere=new THREE.Sphere(new THREE.Vector3(x,y,z),1.67*size+.17);
    return {sphere,sizeSq:size*size};
  });
  // Keep the original full bound even after compacting the instance list.
  const fullBox=new THREE.Box3();
  const sphereBox=new THREE.Box3();
  for(const {sphere} of volumes) fullBox.union(sphere.getBoundingBox(sphereBox));
  for(const {mesh} of levels) mesh.boundingSphere=fullBox.getBoundingSphere(new THREE.Sphere());
  return (frustum,eye,range,origin,ratio) => {
    for(const level of levels) {
      level.first=objects.length;
      level.end=0;
      level.mesh.castShadow=false;
    }
    for(let i=0;i<volumes.length;i++) {
      const {sphere,sizeSq}=volumes[i],center=sphere.center;
      // A tree just outside the camera may still cast onto the road.
      const shadow=i<shadowCount && Math.abs(origin.x-center.x)<72 && Math.abs(origin.z-center.z)<58;
      const d=center.distanceToSquared(eye);
      const visible=frustum.intersectsSphere(sphere);
      if(!shadow&&(!visible||d>(range+sphere.radius)**2||d*ratio>sphere.radius*sphere.radius)) {
        if(levelOf[i]>=0)move(i,-1);
        continue;
      }
      const screenSq=sizeSq/(d*ratio);
      let next=0;
      while(next<levels.length-1 && screenSq<levels[next].threshold)next++;
      if(shadow) next=visible ? Math.min(1,next) : 1;
      if(shadow)levels[next].mesh.castShadow=true;
      if(levelOf[i]!==next)move(i,next);
    }
    for(const {mesh,ma,ca,count,first,end} of levels) {
      mesh.visible=count>0;
      mesh.count=count;
      if(first<count) {
        const last=Math.min(count,end);
        dirtySpan(ma,first*16,last*16);
        dirtySpan(ca,first*3,last*3);
      }
    }
  };
}

function branchLods(mesh,ranges) {
  const g=mesh.geometry, attr=g.index, data=attr.array;
  attr.setUsage(THREE.DynamicDrawUsage);
  const trees=ranges.map(({x,y,z,h,marks}) => ({
    ball:new THREE.Sphere(new THREE.Vector3(x,y+h*.41,z),h*.91+1),
    faces:[0,1,2].map(i=>data.slice(marks[i],marks[i+1])),
    heightSq:h*h, stage:null
  }));
  return (frustum,eye,range,origin,ratio) => {
    let changed=false;
    for(const tree of trees) {
      const p=tree.ball.center,d=p.distanceToSquared(eye);
      const shadow=mesh.castShadow && Math.abs(origin.x-p.x)<72 && Math.abs(origin.z-p.z)<58;
      let stage=-1;
      if(shadow) stage=0;
      else if(d<(range+tree.ball.radius)**2 && frustum.intersectsSphere(tree.ball)) {
        const pixels=tree.heightSq/(d*ratio);
        stage=pixels>7900 ? 0 : pixels>661 ? 1 : pixels>34 ? 2 : -1;
      }
      if(tree.stage!==stage) {
        changed=true;
        tree.stage=stage;
      }
    }
    if(!changed)return;
    let count=0;
    for(const tree of trees) {
      if(tree.stage<0)continue;
      const part=tree.faces[tree.stage];
      data.set(part,count);
      count+=part.length;
    }
    mesh.visible=count>0;
    g.setDrawRange(0,count);
    if(count)dirty(attr,count);
  };
}

export function bayCulling(scene,terrain) {
  const entries=[tilesFor(terrain.mesh)];
  const frustum=new THREE.Frustum(), m=new THREE.Matrix4(), origin=new THREE.Vector3();
  const mirror=new THREE.Frustum();
  const lowView={
    intersectsBox(box) { return frustum.intersectsBox(box)||mirror.intersectsBox(box); },
    intersectsSphere(ball) { return frustum.intersectsSphere(ball)||mirror.intersectsSphere(ball); }
  };
  return {
    plants(batches,objects,shadowCount=0) {
      entries.push(retainedPlants(batches,objects,shadowCount));
    },
    branches(mesh,sections) {
      entries.push(branchLods(mesh,sections));
    },
    tiles(mesh,width,limit,padding) {
      entries.push(tilesFor(mesh,width,limit,padding));
    },
    distant(mesh,detailRange=Infinity) {
      // These meshes are generated directly in world coordinates.
      if(Number.isFinite(detailRange))mainViewOnly(mesh);
      mesh.geometry.computeBoundingBox();
      const box=mesh.geometry.boundingBox;
      entries.push((frustum,eye,range,origin,ratio)=>{
        const distance=Math.min(range,.00089*detailRange/Math.sqrt(ratio));
        mesh.visible=frustum.intersectsBox(box) && box.distanceToPoint(eye)<distance;
      });
    },
    update(state,camera) {
      camera.layers.enable(detailLayer);
      frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      // Keep scenery seen only in sea.js's planar water reflection.
      const {x,y,z}=camera.position;
      const reflect=y<43 || (y<153 && Math.abs(x)>20 && Math.abs(z)<1450);
      if(reflect) {
        mirror.copy(frustum);
        for(const plane of mirror.planes) plane.normal.y*=-1;
      }
      origin.set(roadX(state.s),0,-state.s);
      const range=3.1/(scene.fog?.density||1e-7);
      const ratio=((state.mobile?.00295:.0019)/camera.projectionMatrix.elements[5])**2;
      for(const select of entries) select(reflect ? lowView : frustum,camera.position,range,origin,ratio);
    }
  };
}
