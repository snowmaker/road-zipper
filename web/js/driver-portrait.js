// Borrow the actual occupied cab while the drive is paused. We can open
// the windscreen and light the face independently of the current weather.
// Only this small set and the existing film pass render while choosing.
import * as T from 'three';

export function cabPortrait(truck,film){
  const {interior,pose}=truck.placement;
  const home=interior.parent;
  const studio=new T.Scene(),lens=new T.PerspectiveCamera(38,1,.04,6);
  studio.background=new T.Color(0xa1ddfa);
  const paint=truck.root.getObjectByName('Safety yellow body and controls');
  // The enamel and lettering share the truck geometry. Leave the glass,
  // moving wiper and live road reflections with the rest of the scene.
  const body=new T.Mesh(paint.geometry,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.63,metalness:.031,map:paint.material.map
  }));
  body.receiveShadow=true;
  studio.add(body,truck.root.getObjectByName('District paint and markings').clone(false));
  const key=new T.DirectionalLight(0xffe5c5,1.6);
  key.target.position.set(.45,2.65,6.57);
  key.position.set(2.28,3.34,8.32);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{near:.2,far:5,left:-1.09,right:1.09,top:1.09,bottom:-1.09});
  key.shadow.bias=-.00023;
  key.shadow.normalBias=.002;
  const edge=new T.DirectionalLight(0xffd798,3.34);
  edge.position.set(-1,.45,-.47);
  const sky=new T.HemisphereLight(0xc1dafa,0xffbda2,1.69);
  const fill=new T.DirectionalLight(0xcedfff,.43);
  fill.position.set(-.87,.46,1);
  studio.add(key,key.target,sky,edge,fill);
  const visitor={portrait:true,cam:'driver',time:0,beacons:true,wave:0,wet:0,
    optics:{distance:2.37,iris:.009,tint:.05}};
  const eye=new T.Vector3(.11,2.799,9.149),aim=new T.Vector3(.413,2.661,6.519);
  function open(){
    studio.add(interior);
    interior.visible=true;
  }
  function close(){
    home.add(interior);
  }
  function render(id,time,age,space) {
    visitor.driver=id;
    // Start at an open-eyed greeting, even if the last operator was
    // blinking. The camera continues its gentle drift without a cut.
    visitor.time=age;
    // The preview has its own clock. A greeting never triggers a traffic
    // response, changes a player's steering or rewinds a paused gesture.
    // Open on the raised palm. Later waves start and end on the wheel.
    visitor.wave=Math.min(1,((age+.44)%5.33)*.516);
    pose(visitor,0);
    lens.aspect=innerWidth/innerHeight;
    const occupied=Math.min(.49,space/innerHeight);
    const height=Math.max(1.26/(1-occupied),1.43/lens.aspect);
    lens.fov=2*Math.atan(height*.5/eye.distanceTo(aim))*180/Math.PI;
    lens.position.copy(eye);
    lens.position.x+=.039*Math.sin(time*.65);
    lens.lookAt(aim);
    lens.updateProjectionMatrix();
    lens.projectionMatrix.elements[9]=-occupied;
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    lens.updateMatrixWorld();
    film.render(studio,lens,visitor,()=>{});
  }
  return {open,close,render};
}
