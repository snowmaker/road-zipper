// A short correction can begin and end between two displayed frames.
// Keep the edges until their physics tick, including while a busy GPU
// holds up presentation. Each physical control owns its own release.
const bit={up:1,down:2,left:4,right:8};
export function createControls(light=()=>{}){
  const down=new Map(),changes=[];
  const keys={up:0,down:0,left:0,right:0},combined={...keys};
  function reset(){
    for(const key of new Set(down.values()))light(key,false);
    down.clear();changes.length=0;
    keys.up=keys.down=keys.left=keys.right=0;
  }
  function set(key,source,pressed,time){
    if(down.has(source)===pressed)return;
    if(pressed)down.set(source,key);else down.delete(source);
    // W and Up can both be held. Releasing one must not drop the other.
    for(const [id,other] of down)if(id!==source&&other===key)return;
    light(key,pressed);
    changes.push({key,pressed,time});
  }
  function sample(at,pad){
    let taps=0;
    while(changes.length&&changes[0].time<=at){
      const {key,pressed}=changes.shift();
      keys[key]=+pressed;
      if(pressed)taps|=bit[key];
    }
    if(!pad&&!taps)return keys;
    // Even a press and release during a single stalled frame gets one
    // tick. Keep analog travel on any axis the keyboard isn't using.
    combined.up=keys.up||(taps&1?1:pad?.up||0);
    combined.down=keys.down||(taps&2?1:pad?.down||0);
    combined.left=keys.left||(taps&4?1:pad?.left||0);
    combined.right=keys.right||(taps&8?1:pad?.right||0);
    return combined;
  }
  return {set,reset,sample};
}
