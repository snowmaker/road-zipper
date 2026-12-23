import {BLOCKS, START, FINISH, PITCH, clamp, mix, smooth, roadDX} from './road.js';
import {weatherValue,weatherBonus,sense} from './conditions.js';
import {runDispatch} from './challenges.js';

export const ARRIVAL = START + 8.1 + PITCH * .5;
export const blockS = i => ARRIVAL + i * PITCH;
// The outlet starts 16 pitches short of its first landing. Keep the
// signed position for camera selection until the wall reaches the outlet.
export const outletIndex = s => Math.floor((s - ARRIVAL - 8.1) / PITCH) + 1;
export const landed = s => clamp(outletIndex(s), 0, BLOCKS);
export const MPH = .44704;
export const SPEEDUP = 6.55;
export const PACES=[2,4,6.2];
export const FLIP_AT = 1.42, END_AT = 5.92;
export const offset = q => q.error-q.heading*8.1;
export const CLEAN_LIMIT=.125, STREAK_STEP=50, MAX_BONUS=5;
export const bonusFor=streak=>Math.min(MAX_BONUS,Math.floor(streak/STREAK_STEP));
const exp = (a, b, rate, dt) => mix(a, b, 1 - Math.exp(-rate * dt));

export function createState(mode = 'title', weather = 'sunny') {
  const shift = mode === 'shift';
  const s = shift ? START : mode === 'title' ? 51 : -62;
  return {
    mode, weather, cam:mode === 'title' ? 'hero' : 'chase', time:0, elapsed:0, s, prevS:s,
    mph:shift ? 0 : 6.2, speed:0, driving:!shift, auto:!shift, pace:6.2,
    error:0, heading:0, steer:0, throttle:0, brake:0, accel:0, strain:0, wind:0,
    rain:0, wet:+(weather==='rain'), lamps:weather==='rain'||weather==='fog'?1:0, beacons:true, wave:0, flipped:false, paused:false,
    blocks:landed(s), deposits:new Float32Array(BLOCKS), placed:0, streak:0, longest:0,
    points:0, bonus:0, clean:0, donations:0, sumSq:0, strainSum:0, peakStrain:0, damage:0,
    rainCount:0,fogCount:0,weatherExtra:0,sensor:null,
    result:null, finishTime:0, flipTime:0, cinematic:false, photo:false, impact:0, gust:0,
    overwork:'', excess:0, leadWind:0, knock:0, rolling:0
  };
}

export function windAt(s, t) {
  const strength = .12 + .88 * smooth(1280, 600, Math.abs(s));
  const surge = Math.max(0, Math.sin(.51*t+.4) * .72 + Math.sin(.79*t)*.55);
  return strength * (.22 * Math.cos(1.1*t) + .18 * Math.sin(t*.34) + surge * Math.sin(t*.17+1.3));
}

// Traffic tests for contact after the last physics step of a frame. Latch
// a full gauge here so the next step cannot cool away an actual overload.
export function mirrorStrike(q,side,onEvent){
  if(q.result||q.mode!=='shift'||q.lesson||q.thumb?.stage!=null)return;
  q.impact=1;
  q.impactSide=side;
  q.donations++;
  q.strain=clamp(q.strain+.08,0,q.thumb?.9:1);
  q.peakStrain=Math.max(q.peakStrain,q.strain);
  q.streak=0;
  if(q.strain>=1){
    q.overwork='line';
    q.result='overload';
    onEvent('finish');
  }
}

export function drive(q, input, dt, onEvent) {
  const shift = q.mode === 'shift';
  q.time += dt;
  q.impact = Math.max(0, q.impact - dt * 2.4);
  q.knock *= Math.exp(-dt*9);
  if(q.wave){ q.wave += dt*.55; if(q.wave>=1) q.wave=0; }
  if(q.result) {
    q.finishTime += dt;
    q.mph = Math.max(0,q.mph - 4.35*dt);
    q.speed = q.mph * MPH;
    q.brake=1;q.throttle=0;
    if(q.result==='complete' && q.mode!=='title' && !q.flipped && q.finishTime>=FLIP_AT) {
      q.flipped=true;
      onEvent('flip');
    }
    if(q.flipped) q.flipTime+=dt;
    return;
  }
  const throttle = clamp(Number(input.up)||0), brake = clamp(Number(input.down)||0);
  const turn = Number(input.right || 0) - Number(input.left || 0);
  if(throttle || brake || turn) {
    if(q.auto && q.mode==='zen') q.auto = false;
    if(throttle) q.driving = true;
  }
  q.prevS = q.s;
  if(!q.driving){sense(q,offset(q));return}
  q.elapsed += dt;
  q.brake = brake;
  q.throttle = throttle;
  const prevSteer = q.steer, prevAccel = q.accel;
  q.steer = exp(q.steer, turn, turn ? 5.8 : 9.5, dt);
  // A hydrostatic transmission holds its setting when the lever is released.
  // Pace affects the transmission only. Traffic, weather, boats and music
  // stay on their regular clocks. The film follows its 6.2 mph timing.
  const target=q.cinematic?6.2:q.pace;
  q.accel = exp(q.accel, q.auto ? clamp((target-q.mph)*1.8,-1.4,1.4) :
    brake ? -4.9*brake : throttle*(q.mph<5.25 ? 2.6 : .98), 8, dt);
  q.mph = clamp(q.mph + q.accel * dt, 0, 8.6);
  const practice=q.lesson;
  const pace=q.thumb?.rate??(practice?1.46:shift?SPEEDUP:1);
  q.speed = q.mph * MPH * pace;
  q.s = Math.min(FINISH, q.s + q.speed * dt);
  const moving = smooth(.02, 2.6, q.mph);
  q.rolling+=moving*dt;
  const strength=practice?0:q.weather==='rain'?1.24:1;
  q.wind = windAt(q.s, q.elapsed) * strength;
  q.leadWind = windAt(q.s+q.speed*.78, q.elapsed+.78) * strength;
  q.gust = Math.abs(q.wind);
  if(q.dispatch)runDispatch(q,dt,onEvent);
  // Steering winds into a small slip angle. The displacement persists on
  // release. Reducing the initial slip lets a tap move a few inches at a time.
  const bend = (roadDX(q.s + 2) - roadDX(q.s - 2)) / 4;
  // On a phone the blue band already includes the curve and wind correction.
  const bias = practice||q.thumb?0:.007 + (q.kick||0) + q.wind * .145 - bend * q.speed * (4.3+2.1*smooth(-1680,-1530,q.s));
  const side = q.auto ? -q.error * 1.4 : q.steer * (.418+.038*q.mph) + bias;
  const oldTail=offset(q);
  q.heading = exp(q.heading, side*.0144, 8.65, dt*(shift?1:moving));
  q.error = clamp(q.error + moving * (q.heading/.0144) * dt, -.71, .71);
  if(q.auto) q.error = exp(q.error,0,1.8,dt);
  if(q.mode==='zen') {
    // Limit articulation by distance traveled. A stopped driver can turn
    // the wheel without dragging the tail, and even sharp slow turns stay
    // within the reach of the following hinge.
    const reach=.109*(q.s-q.prevS);
    const outlet=clamp(offset(q),oldTail-reach,oldTail+reach);
    q.heading=clamp(q.heading,(-.71-outlet)/8.1,(.71-outlet)/8.1);
    q.error=outlet+8.1*q.heading;
  }

  // Stored work dissipates faster with the brake on. Only positive throttle
  // shocks load the drive. Braking to save an overloaded hinge must be viable.
  const jerk=Math.abs(q.steer-prevSteer)/dt;
  const impulse=Math.abs(Math.max(q.accel,0)-Math.max(prevAccel,0))/dt;
  const speed=.068*Math.max(0,q.mph-6.56)**2;
  const lateral=.232*smooth(.145,.655,Math.abs(offset(q)));
  const shock=.038*jerk+.004*Math.max(0,jerk-5)**2+.015*impulse+.021*Math.max(q.accel,0);
  const recovery=.052+.058*q.strain+(1-moving)*.205 + brake*.116;
  q.excess=(speed+lateral+shock+.019)*moving-recovery;
  q.strain=clamp(q.strain+dt*q.excess,0,practice?.34:q.thumb?.9:shift?1:.89);
  const dominant = Math.max(speed,lateral,shock);
  if(dominant>.04) q.overwork=dominant===speed?'speed':dominant===lateral?'line':'inputs';
  q.peakStrain = Math.max(q.strain, q.peakStrain);
  q.strainSum += q.strain*dt;
  q.damage += dt * (jerk*.147 + impulse*.043 + q.strain*.87) * moving;
  const targetCount = landed(q.s);
  while(q.blocks < targetCount) {
    const i = q.blocks++;
    const error = offset(q);
    q.deposits[i] = error;
    // Let each landing flex the sprung mounts. The compressed run has
    // nearly seven times as many contacts per second at the same speed.
    q.knock=(shift?.21:1)*(.86+.14*Math.sin(1.761*i))*smooth(.12,4.15,q.mph);
    q.placed++;
    q.sumSq += error*error;
    if(Math.abs(error)<CLEAN_LIMIT) {q.streak++;q.clean++;}
    else q.streak=0;
    q.longest = Math.max(q.longest, q.streak);
    const streak=bonusFor(q.streak);
    q.bonus+=streak;
    const earned=Math.max(0,Math.round(10-Math.abs(error)*20))+streak;
    q.points+=earned;
    weatherValue(q,earned);
    onEvent('land',i);
  }
  sense(q,offset(q));
  if(shift && q.strain>=1) {
    q.result='overload';onEvent('finish');
  } else if(q.s>=FINISH) {
    q.result='complete';onEvent('finish');
  }
}

export function score(q) {
  const rms = Math.sqrt(q.sumSq / Math.max(1,q.placed));
  const line = clamp(1-rms*1.74);
  const smoothness = clamp(1-q.damage/Math.max(18,q.rolling*.728));
  const timing = clamp(1-Math.max(0,q.elapsed-180)/86);
  const streak = clamp(q.longest/520);
  const quality=.5*line+.21*smoothness+.18*timing+.11*streak;
  const mark = Math.max(0,Math.round(100*quality)-q.donations*3);
  const grade = q.result!=='complete' ? (q.result==='overload'?'F':'—') : mark>=94?'A+':mark>=90?'A':mark>=79?'B':mark>=67?'C':'D';
  const smoothBonus=q.result==='complete'?Math.round(4750*smoothness):0;
  const timeBonus=q.result==='complete'?Math.round(6250*timing):0;
  const conditions=weatherBonus(q,smoothBonus+timeBonus);
  const points=Math.max(0,q.points+smoothBonus+timeBonus+conditions-500*q.donations);
  return {line,smoothness,timing,streak,mark,grade,rms,points,smoothBonus,timeBonus,conditions};
}
