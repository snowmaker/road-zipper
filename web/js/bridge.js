import * as THREE from 'three';
import {makePavement} from './bridge/pavement.js';
import {buildDeck} from './bridge/deck.js';
import {buildTowers} from './bridge/towers.js';
import {buildCables} from './bridge/cables.js';
import {buildFacilities} from './bridge/facilities.js';
import {buildVisitors} from './bridge/visitors.js';
import {buildMarine} from './bridge/marine.js';
import {Form} from './bridge/form.js';
import {roadX} from './road.js';

export function createBridge(scene) {
  const root=new THREE.Group();
  root.name='Golden Gate Bridge';
  scene.add(root);
  const steel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.045});
  const lamps=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.43,emissive:0xffa93e});
  const beacons=new THREE.MeshBasicMaterial({vertexColors:true});
  const updateSurface=makePavement(root);
  const glass=new Form(),lights=new Form();
  const updateDeck=buildDeck(root,steel,glass);
  const updateTowers=buildTowers(root,steel,lights,lamps);
  const updateCables=buildCables(root,steel);
  const facilities=buildFacilities(root,steel);
  const updateVisitors=buildVisitors(root);
  const updateMarine=buildMarine(root,steel);
  const lenses=glass.emit(root,lamps,'road lighting',false,false);
  lights.emit(root,beacons,'aviation warning lights',false,false);
  const view=new THREE.Frustum(),vp=new THREE.Matrix4();
  function update(state,dt,camera) {
    view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const cut=!!state.cutaway&&camera.position.x-roadX(state.s)>6;
    const focal=camera.projectionMatrix.elements[5];
    const zoom=Math.min(2.65,Math.max(1,focal/3.1))*(state.mobile?.69:1);
    lamps.emissiveIntensity=.045+state.lamps*2.29;
    beacons.color.setScalar(.46+Math.pow(Math.max(0,Math.cos(state.time*3.36)),10)*2.4);
    const display=facilities.update(state,camera.position,zoom);
    updateSurface(state,dt,camera,view,display);
    updateDeck(camera.position,state.s,view,lenses,state.lamps,cut,zoom,focal);
    updateTowers(camera.position,state.s,state.lamps,zoom);
    updateCables(camera.position,state.s,view,cut,state.lamps,zoom);
    updateVisitors(state,dt,camera);
    updateMarine(camera.position,state.lamps,zoom);
  }
  return {root,update,finishSign:facilities.finishSign,
    riderView:updateVisitors.riderView,visitorView:updateVisitors.visitorView};
}
