import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GUIDE, BLOCKS, PITCH, clamp, roadPoint, roadPitch, roadDX, seeded} from './road.js';
import {CLEAN_LIMIT} from './drive.js';
import {shadowShape} from './shadow-shape.js';
import {galvanized,footing} from './steel.js';
import {createBeltFrame} from './transfer.js';
import {blockS, ARRIVAL} from './drive.js';

function tintGeometry(g, color) {
  if(g.index) g = g.toNonIndexed();
  const c = new T.Color(color), rgb = [];
  for(let i=0;i<g.attributes.position.count;i++) rgb.push(c.r,c.g,c.b);
  g.setAttribute('color', new T.Float32BufferAttribute(rgb,3));
  g.deleteAttribute('uv');
  return g;
}

function barrierGeometry(fine) {
  // Rolled steel foot, yellow reflective tape, spring pocket and T flange.
  const side = fine ? [
    [.136,.005,.56],[.152,.016,.77],[.152,.046,.88],[.137,.057,.82],
    [.126,.066,.65],[.123,.085,.82],[.122,.126,.94],[.117,.276,.995],
    [.108,.505,.975],[.101,.526,.88],[.082,.57,.84],[.080,.682,.58],
    [.094,.701,.57],[.139,.701,.7],[.152,.712,.92],[.152,.797,.96],[.138,.812,1]
  ] : [[.142,.005,.6],[.12,.126,.94],[.115,.276,1],[.108,.64,.76],[.152,.71,.8],[.15,.812,.99]];
  const section = side.concat([...side].reverse().map(([x,y,c])=>[-x,y,c]));
  const profile = section.map(([x,y])=>new T.Vector2(x,y));
  const ends = T.ShapeUtils.triangulateShape(profile, []);
  const rings = fine ? [[-.485,.88,.55],[-.473,.975,.77],[-.45,1,1],[.45,1,1],[.473,.975,.77],[.485,.88,.55]] : [[-.49,1,1],[.49,1,1]];
  const pos=[],rgb=[];
  const stone = new T.Color(0xbec1c4), stripe = new T.Color(0xffc718);
  function add(i,j,col) {
    const [x,y,c]=section[i], [z,k,shade]=rings[j], l = c*shade;
    pos.push(x*k,(y-.406)*Math.sqrt(k)+.406,z);
    rgb.push(col.r*l,col.g*l,col.b*l);
  }
  for(let i=0;i<section.length;i++) {
    const n = (i+1)%section.length;
    const tape = Math.min(section[i][1],section[n][1])===.126 && Math.max(section[i][1],section[n][1])===.276;
    for(let j=0;j<rings.length-1;j++) {
      const col=tape && (!fine||j===2)?stripe:stone;
      add(i,j,col); add(n,j,col); add(n,j+1,col);
      add(i,j,col); add(n,j+1,col); add(i,j+1,col);
    }
  }
  for(const [a,b,c] of ends){
    add(c,0,stone); add(b,0,stone); add(a,0,stone);
    add(a,rings.length-1,stone); add(b,rings.length-1,stone); add(c,rings.length-1,stone);
  }
  const body = new T.BufferGeometry();
  body.setAttribute('position', new T.Float32BufferAttribute(pos,3));
  body.setAttribute('color', new T.Float32BufferAttribute(rgb,3));
  body.computeVertexNormals();
  if(!fine) return body;
  const parts=[body];
  // Interleaved hinge leaves run from the recessed ends to a common
  // vertical pin. Both halves pivot with their respective blocks.
  for(const sign of [-1,1]) {
    const end=sign*.48;
    parts.push(tintGeometry(new T.BoxGeometry(.151,.413,.013).translate(0,.335,end),0x666970));
    for(const y of [.183,.437]){
      const level=y+sign*.023;
      parts.push(tintGeometry(new T.BoxGeometry(.108,.039,.069).translate(0,level,sign*.484),0x878991));
      parts.push(tintGeometry(new T.CylinderGeometry(.048,.048,.039,8).translate(0,level,sign*.5),0x9598a0));
    }
  }
  parts.push(tintGeometry(new T.CylinderGeometry(.027,.027,.383,8).translate(0,.316,.5),0x505360));
  parts.push(tintGeometry(new T.CylinderGeometry(.034,.039,.02,6).translate(0,.51,.5),0xc7bdab));
  return mergeGeometries(parts);
}

export {wallAt} from './transfer.js';

export function createWall(scene,noise=null) {
  const belt=createBeltFrame();
  const fine = barrierGeometry(true), coarse = barrierGeometry(false);
  const concrete = new T.MeshStandardMaterial({vertexColors:true,roughness:.8});
  const lamps={value:1};
  const near = new T.InstancedMesh(fine,galvanized(noise,belt.inverse,lamps),116);
  near.name='Galvanized barrier and hinge pins';
  shadowShape(near,coarse);
  near.frustumCulled = false;
  near.castShadow = near.receiveShadow = true;
  near.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(near);
  const feet=footing(scene);
  // Only the top and two long faces of distant units are visible. The
  // hinges, contact decals and small fittings do not contribute below deck.
  const body=tintGeometry(new T.BoxGeometry(.267,.81,.997).translate(0,.407,0),0xb6b8b9);
  body.setDrawRange(0,18);
  function batch(name,geo,count) {
    const mesh=new T.InstancedMesh(geo,concrete,count);
    mesh.name=name;
    mesh.frustumCulled=false;
    mesh.receiveShadow=true;
    mesh.layers.set(1);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  }
  const mid=batch('Median / lane panels',coarse,526);
  const far=batch('Median / distant barrier',body,BLOCKS);
  const shell=batch('Median / distant transfer',coarse,116);
  near.layers.set(1);
  // Preserve every transform, including invisible ones. On the road only
  // the blocks at the transfer and its hinged neighbors can still change.
  const cached=new Float32Array(BLOCKS*16),inks=new Float32Array(BLOCKS*3);
  const sections=[],frustum=new T.Frustum(),vp=new T.Matrix4();
  for(let i=0;i<BLOCKS;i+=48) {
    const end=Math.min(BLOCKS,i+48);
    const bounds=new T.Box3().setFromPoints([roadPoint(blockS(i)),roadPoint(blockS(end-1))]);
    bounds.min.add(new T.Vector3(-1,-1,-2.5));
    bounds.max.add(new T.Vector3(4.55,2.1,2.5));
    sections.push({first:i,end,bounds,visible:false});
  }
  const origin=new T.Vector3(),rand=seeded();
  const watched=new T.Color(.076,1.52,2.15);
  const bend=new T.Color(2.04,.74,.183);
  const highlight=new T.Color();
  const guide=new T.Mesh(new T.PlaneGeometry(1.05,19).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{beat:{value:0}},
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform float beat;
      void main(){
        float x=abs(vUv.x-.5);
        float stroke=1.-smoothstep(.086,.119,x);
        float halo=.55*(1.-smoothstep(.06,.42,x));
        float pulse=sin(vUv.y*35.-beat*4.);
        float chevron=1.-smoothstep(.006,.019,abs(fract(vUv.y*5.-beat*.76+x*.24)-.5));
        float alpha=max(stroke,halo)*smoothstep(0.,.24,vUv.y)*(.85+pulse*.14);
        gl_FragColor=vec4(mix(vec3(.024,.61,1.38),vec3(.53,1.42,1.73),chevron),alpha);
      }`
  }));
  guide.name='Practice · caster stripe';guide.visible=false;scene.add(guide);
  const shades = Array.from({length:BLOCKS},(_,i)=>{
    const tint=new T.Color().setScalar(.84+.16*rand());
    tint.toArray(inks,i*3);
    return tint;
  });
  let prevK=-9999,prevRange=0,lastState=null,inspecting=false;
  function set(m,j,i,q) {
    const object=belt.pose(q,i,m===near,feet,j);
    if(!m){object.matrix.toArray(cached,i*16);return;}
    if(m===near&&q.watchBlock===i&&q.mode==='zen')belt.measure(q,i);
    m.setMatrixAt(j,object.matrix);
    if(guide.visible&&i>=q.blocks-12&&i<q.blocks){
      const ink=Math.abs(q.deposits[i])>CLEAN_LIMIT?bend:watched;
      m.setColorAt(j,highlight.copy(shades[i]).lerp(ink,.89*clamp((12-q.blocks+i)*.35)));
    }else m.setColorAt(j,(q.cutaway||q.review)&&q.watchBlock===i?watched:shades[i]);
  }
  function append(mesh,start,end) {
    if(start>=end)return;
    mesh.instanceMatrix.array.set(cached.subarray(start*16,end*16),mesh.count*16);
    mesh.instanceColor.array.set(inks.subarray(start*3,end*3),mesh.count*3);
    mesh.count+=end-start;
  }
  function upload(mesh){
    mesh.visible=mesh.count>0;
    if(!mesh.visible)return;
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,mesh.count*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  function update(q,camera) {
    guide.visible=(!!q.thumb&&!q.result)||(!!q.lesson&&(q.lesson.stage===1||q.lesson.stage===2));
    if(guide.visible){
      roadPoint(q.s-15,GUIDE,.022,guide.position);
      guide.rotation.x=roadPitch(q.s-15);
      guide.rotation.y=q.thumb?-Math.atan(roadDX(q.s-15)):0;
      guide.material.uniforms.beat.value=q.time;
    }
    lamps.value=q.cutaway?0:1;
    belt.prepare(q);
    // Inspect the same placed units in close detail after a run. Cache the
    // final conveyor pose once, then scrub without writing any deposits.
    const review=!!q.review;
    const k=review?q.review.index:Math.floor((q.s-ARRIVAL)/PITCH);
    const lo=clamp(k-(q.mobile?105:240),0,BLOCKS),hi=clamp(k+(q.mobile?126:281),0,BLOCKS);
    const zoom=camera?clamp(.351*camera.projectionMatrix.elements[5],.81,2):1;
    const range=camera?clamp(Math.ceil(22*zoom),19,39):39;
    const front=clamp(k+range+1,0,BLOCKS),back=clamp(k-range,0,BLOCKS);
    const reset=q!==lastState||review!==inspecting||!review&&(k<prevK||k>prevK+84);
    inspecting=review;
    if(reset) {
      for(let i=0;i<BLOCKS;i++)set(null,0,i,q);
      lastState=q;
    } else if(!review&&k!==prevK){
      // Refresh a unit once it has settled, before it can leave the fine
      // range. Also handles several deposits in a single display frame.
      for(let i=Math.max(0,prevK-16);i<=Math.min(k-15,BLOCKS-1);i++)set(null,0,i,q);
    }
    let change=reset||k!==prevK||range!==prevRange;
    if(camera) {
      camera.layers.enable(1);
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    }
    for(const section of sections){
      const visible=!camera||frustum.intersectsBox(section.bounds);
      if(visible!==section.visible){change=true;section.visible=visible;}
    }
    if(change){
      mid.count=far.count=0;
      for(const {first,end,visible} of sections){
        if(!visible)continue;
        append(far,first,Math.min(end,lo));
        append(mid,Math.max(first,lo),Math.min(end,back));
        append(mid,Math.max(first,front),Math.min(end,hi));
        append(far,Math.max(first,hi),end);
      }
      upload(far);upload(mid);
      prevK=k;prevRange=range;
    }
    // The shoes read these same matrices even in a remote boat shot.
    near.userData.firstBlock=back;
    near.count=0;
    for(let i=back;i<front;i++)set(near,near.count++,i,q);
    near.instanceMatrix.needsUpdate=near.instanceColor.needsUpdate=true;
    roadPoint(q.review?.s??q.s,GUIDE,.46,origin);
    const distance=camera?origin.distanceTo(camera.position):0;
    near.visible=distance<106*zoom;
    feet.flush(near.visible?near.count:0);
    shell.visible=!near.visible;
    if(shell.visible){
      shell.instanceMatrix=near.instanceMatrix;
      shell.instanceColor=near.instanceColor;
      shell.count=near.count;
      shell.boundingSphere??=new T.Sphere();
      shell.boundingSphere.set(origin,range*1.1+3);
      shell.visible=frustum.intersectsSphere(shell.boundingSphere);
    }
  }
  return {update,near};
}
