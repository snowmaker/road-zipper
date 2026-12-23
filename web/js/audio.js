import {Vector3} from 'three';
import {touch} from './device.js';
import {GUIDE, PITCH, roadPoint, mix, clamp, smooth} from './road.js';

// Vehicle sounds live in meters. Wind, rain and music are listener-relative.
// No AudioContext or audio transfers until a gesture unlocks playback.
const path = new URL('../assets/audio/',import.meta.url);
const sampleURL=file=>new URL(file,path);
const loops = ['diesel','pump','air','water','rain'];
const tracks={
  lofi:{name:'marin-by-eight',level:1,end:192}
};
const singles = ['seat0','seat1','seat2','seat3','grip','joint','mirror','vent',
  'tires0','tires1','honk','hello','gull0','gull1','gull2','fog-signal','sweep-out','sweep-in'];
const prefs = 'zipper.audio.v1';
const temp = new Vector3(), forward = new Vector3(), up = new Vector3();
// The large finger plates at the tower and pylon feet have a separate
// timbre. At ±640 the ordinary 80 m seam is part of the larger assembly.
const plates=[-1080,-983,-640,640,983,1080];
export function jointAt(before,after){
  if(after<=before)return 0;
  for(const center of plates)if(before<center&&after>=center)return 2;
  const seam=Math.floor(after/80)*80;
  return before<seam&&seam>=-1360&&seam<=1280?1:0;
}
function read(){
  try{return JSON.parse(localStorage.getItem(prefs))||{};}catch{return {};}
}
export function createAudio(onBlocked=()=>{},onSong=()=>{}) {
  const stored=read();
  const settings={music:clamp(stored.music??.54),effects:clamp(stored.effects??.87),mute:!!stored.mute,
    track:stored.track==='off'?'off':'lofi'};
  let ctx, master, music, world, inside, effects, voice, front, rear, key;
  const bladeSpeakers=[];
  const buffers=new Map(), sources={}, cars=[], sounds=new Set();
  let focus=false, preview=true;
  let lastBlock=-1, nextClack=0, hornEnd=0, signalEnd=0, nextPass=0;
  let prevSpeed=0, prevStrain=0, lastNote=0;
  let waiting=0, playing, stream, channel;
  const decodeInstead=new Set();
  const pending=new Set();
  function credit(){
    onSong(false);
  }
  // Some browsers don't use a gamepad button as an audio gesture. Defer
  // the nudge so a context starting normally never flashes a warning.
  function playbackStatus(){
    credit();
    clearTimeout(waiting);
    if(ctx?.state==='suspended'&&!settings.mute&&!document.hidden){
      waiting=setTimeout(()=>onBlocked(ctx.state==='suspended'&&!settings.mute&&!document.hidden),520);
    }else onBlocked(false);
  }
  const now=()=>ctx.currentTime;
  const gain=(dest,n=1)=>{
    const g=ctx.createGain(); g.gain.value=n; g.connect(dest);return g;
  };
  // Ramps prevent crackling when moving a slider or cutting to a different view.
  const glide=(param,x,seconds=.06)=>param.setTargetAtTime(x,now(),seconds);
  function volume(){
    if(!ctx)return;
    glide(master.gain,settings.mute||document.hidden?0:.94,.027);
    glide(world.gain,(focus?.035:preview?.53:1),.14);
    glide(effects.gain,settings.effects**1.4);
    glide(music.gain,settings.track==='off'?0:settings.music**1.44*(focus?.6:1));
  }
  function change(field,value){
    settings[field]=value;
    if(field==='effects'||field==='music')settings.mute=false;
    try{localStorage.setItem(prefs,JSON.stringify(settings))}catch{}
    if(field==='track'&&ctx)selectTrack();
    if(playing?.media)syncStream();
    volume();playbackStatus();
  }
  function speaker(distance=11,rolloff=.98){
    const p=ctx.createPanner();
    p.panningModel='equalpower';
    p.distanceModel='inverse';
    p.refDistance=distance;
    p.rolloffFactor=rolloff;
    p.connect(inside);
    return p;
  }
  function place(node,pos) {
    if(node.positionX){
      node.positionX.value=pos.x;
      node.positionY.value=pos.y;
      node.positionZ.value=pos.z;
    }else node.setPosition(pos.x,pos.y,pos.z);
  }
  // A pair of decoded, stereo songs would pin over 140 MB on a phone.
  // Stream the selected local MP3 through the same music bus instead.
  // Reuse one element so the original touch gesture unlocks both songs.
  function syncStream(){
    const item=playing;
    if(!item?.media)return;
    if(settings.mute||!settings.music||document.hidden){
      stream.pause();
      item.started=false;
    }else if(stream.paused){
      stream.play().catch(error=>{
        if(playing!==item||error.name==='AbortError'||error.name==='NotAllowedError')return;
        retry();
      });
    }
  }
  function retry(){
    if(!playing?.media)return;
    decodeInstead.add(playing.name);
    playing.name=null;
    selectTrack();
  }
  function startStream(track){
    if(!stream){
      stream=new Audio();
      stream.loop=true;
      stream.playsInline=true;
      channel=ctx.createMediaElementSource(stream);
      stream.addEventListener('playing',()=>{
        if(playing?.media){playing.started=true;credit()}
      });
      stream.addEventListener('error',()=>{if(stream.error)retry()});
    }
    const level=gain(music,0);
    channel.connect(level);
    playing={name:track.name,media:true,level,source:channel};
    stream.src=sampleURL(track.name+'.mp3');
    syncStream();
    glide(level.gain,track.level,.14);
  }
  // Decode the selected track on demand. A late decode must never take
  // over the bus after the driver has selected a different track or Off.
  function selectTrack(){
    const track=tracks[settings.track];
    if(playing&&playing.name===track?.name)return;
    if(playing){
      const {source,level}=playing;
      if(playing.media){
        stream.pause();
        stream.removeAttribute('src');
        stream.load();
        source.disconnect();level.disconnect();
      }else{
        glide(level.gain,0,.033);
        source.stop(now()+.24);
        source.onended=()=>{source.disconnect();level.disconnect()};
        if(touch)buffers.delete(playing.name);
      }
      playing=null;
      credit();
    }
    if(!track)return;
    if(touch&&ctx.createMediaElementSource&&!decodeInstead.has(track.name)){
      try{startStream(track);return}
      catch{stream=null;decodeInstead.add(track.name)}
    }
    const buffer=buffers.get(track.name);
    if(!buffer){
      if(!pending.has(track.name))load(track.name,true);
      return;
    }
    const source=ctx.createBufferSource(),level=gain(music,0);
    source.buffer=buffer;source.loop=true;
    source.loopEnd=Math.min(buffer.duration,track.end??buffer.duration);
    source.connect(level);source.start();
    playing={name:track.name,source,level};
    glide(level.gain,track.level,.14);
    credit();
  }
  async function load(name,score=false){
    pending.add(name);
    try{
      const response=await fetch(sampleURL(name+(score?'.mp3':'.wav')));
      if(!response.ok)throw new Error(response.statusText);
      const data=await ctx.decodeAudioData(await response.arrayBuffer());
      if(touch&&score&&tracks[settings.track]?.name!==name)return;
      buffers.set(name,data);
      if(score){
        if(tracks[settings.track]?.name===name)selectTrack();
      }else if(loops.includes(name)){
        const dest=name==='diesel'||name==='pump'?voice:inside;
        const source=ctx.createBufferSource(), level=gain(dest,0);
        source.buffer=data;source.loop=true;
        source.connect(level);source.start();
        sources[name]={source,level};
      }
    }catch(e){console.warn('Audio unavailable',name,e.message)}
    finally{pending.delete(name)}
  }
  function unlock(){
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      ctx=new Audio({latencyHint:'interactive'});
      ctx.addEventListener('statechange',playbackStatus);
      playbackStatus();
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-7;limiter.knee.value=6;limiter.ratio.value=8;
      limiter.attack.value=.003;limiter.release.value=.19;
      limiter.connect(ctx.destination);
      master=gain(limiter,0);music=gain(master,0);effects=gain(master,0);
      world=gain(effects,0);inside=ctx.createBiquadFilter();
      inside.type='lowpass';inside.frequency.value=19000;inside.Q.value=-2.7;inside.connect(world);
      voice=speaker(15);front=speaker(11);rear=speaker(11);
      bladeSpeakers.push(speaker(1.06,1.38),speaker(1.06,1.38));
      volume();
      for(const name of [...loops,...singles])load(name);
      selectTrack();
      document.addEventListener('visibilitychange',()=>{
        syncStream();
        volume();playbackStatus();
        if(!document.hidden&&ctx.state!=='running')ctx.resume().catch(()=>{});
      });
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
    syncStream();
  }
  // Notes are mechanical switch clicks or brief radio chimes.
  function note(freq,level,length,delay=0,shift=1,tone='sine'){
    if(ctx?.state!=='running'||settings.mute)return;
    const osc=ctx.createOscillator(),envelope=gain(effects,0);
    const start=now()+delay;
    osc.type=tone;
    osc.frequency.setValueAtTime(freq,start);
    osc.frequency.exponentialRampToValueAtTime(freq*shift,start+length*.6);
    envelope.gain.setValueAtTime(.0001,start);
    envelope.gain.linearRampToValueAtTime(level,start+.006);
    envelope.gain.exponentialRampToValueAtTime(.0001,start+length);
    osc.connect(envelope); osc.start(start);osc.stop(start+length+.007);
    osc.onended=()=>{osc.disconnect();envelope.disconnect()};
  }
  function click(){
    if(!ctx||now()-lastNote<.047)return;
    lastNote=now();note(595,.061,.09,0,.68,'triangle');note(962,.019,.054,.021,.88);
  }
  function play(name,level,output=inside,pitch=1,when=now()){
    const buffer=buffers.get(name);
    if(!buffer||settings.mute||document.hidden||level<.003)return null;
    const source=ctx.createBufferSource();
    const v=gain(output,level);
    source.buffer=buffer;source.playbackRate.value=pitch;
    source.connect(v);source.start(Math.max(when,now()));
    sounds.add(source);
    source.onended=()=>{source.disconnect();v.disconnect();sounds.delete(source);};
    return source;
  }
  function spatial(name,pos,level,distance=11,pitch=1,delay=0,rolloff=.95){
    if(!buffers.has(name)||settings.mute||document.hidden)return;
    const node=speaker(distance,rolloff);place(node,pos);
    const source=play(name,level,node,pitch,now()+delay);
    if(!source){node.disconnect();return}
    source.addEventListener('ended',()=>node.disconnect());
    return {source,node};
  }
  function passing(c,name,level,distance,pitch,delay=0){
    const sound=spatial(name,roadPoint(c.s,c.lateral??c.x,.64,temp),level,distance,pitch,delay);
    if(!sound)return;
    const item={c,node:sound.node};
    cars.push(item);
    sound.source.addEventListener('ended',()=>{
      const index=cars.indexOf(item);
      if(index>=0)cars.splice(index,1);
    });
  }
  function setLoop(name,level,pitch=1,lag=.12){
    const loop=sources[name];
    if(!loop)return;
    glide(loop.level.gain,level,lag);glide(loop.source.playbackRate,pitch,lag);
  }
  function reset(q){
    if(key===q)return;
    key=q; lastBlock=-1; nextClack=0;nextPass=0;prevSpeed=0;prevStrain=0;
    if(ctx)for(const sound of sounds)sound.stop();
    cars.length=0;
    hornEnd=signalEnd=0;
  }
  function muted(q,menu=false) {
    reset(q);
    focus=!!(q.paused||q.photo)&&!menu;
    preview=q.mode==='title';
    volume();
  }
  function event(name,data,q){
    if(ctx?.state!=='running'||settings.mute||focus||document.hidden)return;
    reset(q);
    const t=now();
    if(name==='land'&&q.driving){
      // A slow frame can deliver several landings. Space them in audio time.
      const step=Math.min(.55,PITCH/Math.max(.001,q.speed));
      if(data!==lastBlock+1||nextClack<t-.046||nextClack>t+.19)nextClack=t;
      const when=Math.max(t,nextClack);
      nextClack=when+step;lastBlock=data;
      const rapid=smooth(4,16,q.speed),load=1+q.strain*.28;
      const alt=(data*137)%17, sample=(data+Math.floor(data/5))%4;
      const strong=data%4===0;
      const vol=mix(.368+alt*.0032,strong?.241:.132+alt*.0015,rapid)*load;
      play('seat'+sample,vol,rear,.934+alt*.0072,when);
      if(strong||rapid<.65)play('grip',mix(.24,.099,rapid),front,1.12-alt*.008,when+step*.33);
      if(q.mode==='shift'&&!q.lesson&&q.streak>0&&q.streak%100===0){
        note(784,.057,.68);note(1046.5,.066,.71,.103);
      }
    }else if(name==='dispatch'){
      note(587.3,.076,.21,0,1,'triangle');
      note(880,.068,.22,.139,1,'triangle');
    }else if(name==='clear'){
      note(659.25,.062,.45);note(987.77,.068,.52,.081);
    }else if(name==='miss'&&data==='joint'){
      play('joint',.52,front,.65);
    }else if(name==='lesson'){
      note(523.25,.059,.36);
      note([0,659.25,698.46,784,1046.5][data],.056,.46,.082);
    }else if(name==='approach'&&t>nextPass){
      const c=data;
      nextPass=t+.36;
      const pitch=.85+c.type*.056;
      const rate=c.dir<0?1.08:.79;
      passing(c,'tires'+(c.person%2),(.19+q.wet*.12)*pitch,5,rate);
    }else if(name==='mirror'){
      play('mirror',.52,voice,1-.04*(data.type%3));
      passing(data,'hello',.38,13,1,.23);
    }else if(name==='horn'&&t>=hornEnd){
      hornEnd=t+.49;
      play('honk',.47,front);
    }else if(name==='reply'){
      passing(data,'hello',.321,14,.937+data.type*.037);
    }else if(name==='foghorn'&&t>=signalEnd){
      signalEnd=t+5.5;
      const side=ctx.listener.positionX?.value<0?-1:1;
      spatial('fog-signal',temp.set(side*14.5,62,0),.331,417,1,0,.48);
      spatial('fog-signal',temp.set(side*21,12,640),.15,312,.896,.78,.51);
    }else if(name==='gull'){
      spatial('gull'+((data.i||0)%3),data.pos,.272,20,data.rate||1,data.delay||0);
    }else if(name==='finish'){
      play('vent',.32,voice);
      if(q.mode==='shift'&&q.result==='overload'){
        note(329.63,.12,.69,0,.72,'triangle');note(220,.12,.98,.186,.61,'triangle');
      }
    }else if(name==='flip'){
      [392,523.25,659.25,783.99,1046.5].forEach((f,i)=>note(f,.093,.93,.07+i*.141));
      play('hello',.18,inside,.881,.89+t);
      play('hello',.148,inside,1.12,1.16+t);
    }
  }
  function update(q,camera,dt,blades) {
    reset(q);
    if(ctx?.state!=='running')return;
    if(preview!==(q.mode==='title')||focus!==!!(q.paused||q.photo))muted(q);
    const ear=ctx.listener;
    place(ear,camera.position);
    forward.set(0,0,-1).applyQuaternion(camera.quaternion);up.set(0,1,0).applyQuaternion(camera.quaternion);
    if(ear.forwardX){
      ear.forwardX.value=forward.x;ear.forwardY.value=forward.y;ear.forwardZ.value=forward.z;
      ear.upX.value=up.x;ear.upY.value=up.y;ear.upZ.value=up.z;
    }else ear.setOrientation(forward.x,forward.y,forward.z,up.x,up.y,up.z);
    const cab=q.cam==='cab';
    glide(inside.frequency,cab?3100:17800,.103);
    place(voice,roadPoint(q.s,GUIDE+q.error,1.72,temp));
    place(front,roadPoint(q.s+7.76,q.error,.67,temp));
    place(rear,roadPoint(q.s-8.1,2*GUIDE+q.error,.51,temp));
    for(const {c,node} of cars)place(node,roadPoint(c.s,c.lateral??c.x,.64,temp));
    const m=q.mph/8.6,h=smooth(0,1,q.mph),rpm=.784+.57*m+.068*q.throttle;
    const low=smooth(27,1,camera.position.y);
    const high=smooth(80,230,camera.position.y);
    const outside=cab?.49:1;
    setLoop('diesel',.208+.05*h+.022*q.throttle,rpm,.16);
    setLoop('pump',.019+h*(.073+.094*q.strain),.71+.49*m+q.strain*.256,.117);
    setLoop('air',outside*(.079+.048*q.gust+.041*high+.025*m),.915+.108*q.gust,.32);
    setLoop('water',outside*(.019+low*.208+high*.016));
    setLoop('rain',(.245+.08*m)*(cab?.83:1)*q.wet);
    if(!dt||q.paused)return;
    if(blades?.active&&!settings.mute&&!document.hidden){
      for(let i=0;i<blades.rigs.length;i++){
        const source=bladeSpeakers[i];
        const pos=blades.rigs[i].blade.getWorldPosition(temp);
        place(source,pos);
        if(!blades.stroke)continue;
        const distance=pos.distanceTo(camera.position);
        if(distance<13)play(blades.stroke,.211*(1-smooth(6,13,distance)),source);
      }
    }
    for(const offset of [-5.253,5.253]){
      const type=jointAt(q.prevS+offset,q.s+offset);
      if(!type)continue;
      const out=offset<0?rear:front;
      if(type===1)play('joint',.32*(.21+m),out,.805+m*.27);
      else {
        play('joint',.48*(.21+m),out,.69+m*.2);
        play('joint',.223*(.21+m),out,.917+m*.24,now()+.47/Math.max(1.6,q.speed));
      }
    }
    if(prevSpeed>.21&&q.mph<=.21&&!q.result)play('vent',.2,voice,1.15);
    if(q.mode==='shift'&&prevStrain<.72&&q.strain>=.72){
      note(483,.114,.35,0,.941,'triangle');note(483,.114,.35,.212,.941,'triangle');
    }
    prevSpeed=q.mph;prevStrain=q.strain;
  }
  function shutter(){
    note(627,.085,.081,0,.61,'triangle');
    note(1244,.067,.079,.064,.8,'triangle');
    note(1602,.041,.41,.11);
  }
  return {unlock,settings,change,event,muted,click,shutter,update};
}
