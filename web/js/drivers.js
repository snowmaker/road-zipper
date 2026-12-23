// Stable identifiers keep old shift reports independent of the active driver.
export const drivers = [
  {id:'walt', name:'Walt'},
  {id:'hannah', name:'Hannah'},
  {id:'luis', name:'Luis'},
  {id:'mei', name:'Mei'},
  {id:'andre', name:'Andre'},
  {id:'rex', name:'Rex', secret:true}
];
export function operator(id){
  return drivers.find(d=>d.id===id)||drivers[0];
}

// Keep the other camera stills and the four weather backgrounds shared.
// These two layouts are also used by the capture scripts.
export const driverViews=['chase','cab','pickup','driver','laydown','hero','roadside'];
export const cabTile={x:528,y:208,size:144,columns:10};

let sheet;
export function face(id){
  if(!sheet){
    // One thumbnail strip for all cards and buttons, including offline.
    sheet=document.getElementById('driver-faces').src;
    document.getElementById('game').style.setProperty('--faces','url("'+sheet+'")');
  }
  const i=drivers.indexOf(operator(id));
  return '<span class="driver-face" aria-hidden="true" style="--face:'+i*20+'%"></span>';
}
