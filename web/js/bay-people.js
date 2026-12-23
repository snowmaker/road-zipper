// Small groups of onlookers for the two public viewpoints. Their gaze and
// gestures point toward the bridge. The local forward direction is +Z.
const skin = [0x9d6447,0xf0b78a,0xad6e4f,0xe9ae80,0xe1a47b];
const hair = [0x40302e,0x9e6a46,0x362934,0xb27649,0x4d3731];
const coats = [0xe0963d,0x347c88,0x9b4b47,0x5f809b,0xe3c985];
const pants = [0x384754,0x784c47,0x354a63,0x58504d,0x456068];

export function visitor(b,id,pose='look',bronze=0) {
  const jacket=bronze || coats[id], slacks=bronze || pants[id], shoe=bronze || 0x483a32;
  const face=bronze || skin[id], locks=bronze || hair[id], cap=bronze || coats[(id+3)%5];
  for(const side of [-1,1]) {
    const x=side*.137, z=side*.054;
    b.rod(slacks,[x,.058,z],[x*.71,.89,0],.083,.115,5);
    b.ellipsoid(shoe,x,.073,z+.045,.105,.071,.173,6,3);
  }
  b.tube(jacket,0,.744,0,.235,.61,.224,7,.66);
  b.ellipsoid(jacket,0,1.282,0,.285,.147,.224,7,3);
  b.tube(face,0,1.348,0,.11,.13,.106,6);
  b.ellipsoid(face,0,1.59,.028,.183,.213,.178,8,4);
  b.ellipsoid(locks,0,1.668,-.042,.192,.182,.177,7,3,.06);
  if(id===0 || id===3 || bronze) {
    b.tube(cap,0,1.72,.002,.221,.16,.162,7);
    b.box(cap,0,1.706,.18,.315,.037,.231);
  }
  for(const side of [-1,1]) {
    const camera = pose==='photo', point = pose==='point' && side<0;
    const elbow = [side*(camera?.324:.269),camera ? 1.23 : point ? 1.33 : 1.01, camera || point ? .22 : 0];
    const hand = [side*(camera?.114:.293),camera ? 1.53 : point ? 1.45 : .81, camera ? .296 : point ? .523 : .093];
    b.rod(jacket,[side*.202,1.309,0],elbow,.102,.064,5);
    b.rod(jacket,elbow,hand,.079,.056,5);
    b.ellipsoid(face,...hand,.069,.088,.067,5,3);
    b.ellipsoid(0x382d32,side*.066,1.612,.187,.019,.029,.017,4,2);
  }
  if (pose==='photo') {
    b.box(bronze || 0x25333f,0,1.51,.277,.244,.158,.134);
    b.rod(bronze || 0x2b3745,[0,1.585,.335],[0,1.585,.48],.064,.079,7);
  }
}
