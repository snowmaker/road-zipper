import * as THREE from 'three';
import { makeTerrain } from './bay-terrain.js';
import { city } from './bay-skyline.js';
import { alcatraz } from './bay-isle.js';
import { easternBay } from './bay-horizon.js';
import { vistaPoint } from './bay-vista.js';
import { shipping } from './bay-boats.js';
import { breakingWaves } from './bay-foam.js';
import { plant } from './bay-planting.js';
import { fortPoint } from './bay-fort.js';
import { portals } from './bay-landmarks.js';
import { limePoint } from './bay-lime.js';
import { fortBaker } from './bay-baker.js';
import { presidio } from './bay-presidio.js';
import { batterySpencer } from './bay-spencer.js';
import { setVisitorSites } from './bridge/visitors.js';
import { bayCulling } from './bay-cull.js';

export function createLandscape(scene) {
  const bay = new THREE.Group();
  bay.name = 'The Bay';
  const terrain = makeTerrain(bay);
  const culling=bayCulling(scene,terrain);
  const sun = {value:new THREE.Vector2(1,0)};
  const island=alcatraz(bay,culling,sun);
  const tunnels=portals(bay,terrain,culling);
  const heightAt=(x,z)=>Math.max(tunnels.heightAt(x,z,terrain.heightAt(x,z)),island.heightAt(x,z));
  const visitors=[];
  const coasts=[island,limePoint(bay,terrain,culling),fortBaker(bay,terrain,culling),
    presidio(bay,terrain,culling,sun),batterySpencer(bay,terrain,culling,sun,visitors),tunnels];
  const animate=coasts.map(coast=>coast.animate).filter(Boolean);
  const tide = breakingWaves(bay,terrain,coasts,culling);
  const sunlight = plant(bay,terrain,sun,culling,coasts);
  const vista = vistaPoint(bay,sun,visitors,culling);
  const fort = fortPoint(bay,sun,visitors,culling);
  setVisitorSites(scene,visitors);
  city(bay,terrain,culling);
  culling.distant(easternBay(bay));
  const lanes = shipping(bay);
  scene.add(bay);
  return {
    heightAt,
    safeHeight(x,z,y,ignore) {
      return lanes.safeHeight(x,z,Math.max(y,heightAt(x,z)+2.7),ignore);
    },
    boats: lanes.boats,
    // Boat transforms must be current before channel.js positions the lens.
    prepareBoats: lanes.update,
    update(state, dt, camera) {
      sunlight(state,dt,camera);
      culling.update(state,camera);
      for(const move of animate)move(state);
      tide(state);
      lanes.detail(camera);
      vista(camera);
      fort(state.time, camera.position);
    }
  };
}
