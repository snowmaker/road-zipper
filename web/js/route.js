import {isLookout} from './lookouts.js';
import {START, FINISH,clamp} from './road.js';
import {createState,landed} from './drive.js';

// Camera-friendly departure points just upstream of each landmark. Labels
// follow the nearest landmark as the driver travels along the route.
export const stations=[
  {s:START,label:'Presidio',landmark:'Full crossing',icon:'tree'},
  {s:-1589,label:'Toll plaza',landmark:'South approach',icon:'gate'},
  {s:-724,label:'South tower',landmark:'Fort Point',icon:'bridge'},
  {s:-62,label:'Midspan',landmark:'Golden Gate',icon:'zen'},
  {s:548,label:'North tower',landmark:'Lime Point',icon:'bridge'},
  {s:1202,label:'Vista Point',landmark:'North approach',icon:'camera'},
  {s:1546,label:'Marin',landmark:'Last bend',icon:'peak'}
];
export function locate(s){
  let best=stations[0];
  for(const item of stations)if(Math.abs(s-item.s)<Math.abs(s-best.s))best=item;
  return best;
}

export function travel(q,s,loop=false){
  if(q.mode!=='zen'||!Number.isFinite(s))return q;
  const next=createState('zen',q.weather);
  next.s=next.prevS=clamp(s,START,FINISH-1);
  next.blocks=landed(next.s);
  for(const k of ['time','driver','auto','pace','beacons','cam','rain','wet','lamps','marine','cinematic'])
    next[k]=q[k];
  next.mph=loop?(q.auto&&!q.cinematic?q.pace:6.2):q.mph;
  if(!loop) {
    // Preserve any hand-laid section behind the destination. Ahead, all
    // units still await pickup on the original center line.
    next.deposits.set(q.deposits.subarray(0,Math.min(next.blocks,q.blocks)));
    if(isLookout(next.cam)||['sailboat','freighter','gulls','vista point','skyline','custom'].includes(next.cam))next.cam='chase';
  }
  return next;
}

// Small side elevation of the span. The moving truck follows its actual
// progress. The vertical scale is enlarged for readability in the tray.
export function diagram(){
  return `<svg id="itinerary" viewBox="0 0 360 104" aria-hidden="true">
    <defs>
      <linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#51abc9"/><stop offset="1" stop-color="#ffdf9e"/></linearGradient>
      <linearGradient id="pacific" x2="0" y2="1"><stop stop-color="#43a3ab"/><stop offset="1" stop-color="#188382"/></linearGradient>
      <path id="pier" d="M-4 87v-68l2-4 2 3 2-3 2 4v68" fill="#bf5531" stroke="#93371e" stroke-width=".9"/>
      <path id="pine" d="M0 6V-5m-4 4 4-9 4 9Z" stroke="#355e4f" fill="#416249" stroke-linejoin="round" stroke-width="2.2"/>
    </defs>
    <path fill="url(#dawn)" d="M0 0h360v104H0z"/>
    <circle cx="287" cy="32" r="19" fill="#fff3bf"/>
    <path fill="#fffae4" d="M10 27q5-9 16-6 5-13 17-5 8 1 8 8 11-3 16 3zm180-1q3-5 11-4 10-12 19-1 10-3 16 5z"/>
    <path d="M0 51q39-16 62 1 24-12 57 9 15-12 39-1 45-19 87 1 23-20 48-14 25-25 67-17v54H0z" fill="#87a981"/>
    <path fill="#688e71" d="M0 64q37-17 79 8l42-4 43 9h58q30-25 52-16 8-11 24-8 24-19 62-10v42H0z"/>
    <path fill="url(#pacific)" d="M0 79h360v25H0z"/>
    <path fill="#d9ebd7" d="M64 87h41l-31 2zm138 10h48l-35 2zm66-14h29l-9 2zm-154 8h33l-12 2z"/>
    <path d="M0 54L46 66 77 90 0 104zm360-18-46 22-22 7-25 27 93 12z" fill="#3f6e51"/>
    <g><use href="#pine" x="16" y="56"/><use href="#pine" x="27" y="60"/><use href="#pine" x="322" y="53"/><use href="#pine" x="330" y="51"/></g>
    <path d="M33 64Q82 49 120 19Q180 86 240 19Q283 53 327 64" fill="none" stroke="#d25424" stroke-width="2.4"/>
    <path d="M54 56v9m13-15v15m14-21v21m13-29v29m13-37v37m25-34v34m12-25v25m12-18v18m12-14v14m12-12v12m12-14v14m12-18v18m12-25v25m12-34v34m25-37v37m13-27v27m13-21v21m14-13v13m13-8v8" stroke="#904429" stroke-width=".92"/>
    <use href="#pier" x="120"/><use href="#pier" x="240"/>
    <path d="M0 66h360" stroke="#a04429" stroke-width="6"/>
    <path d="M0 63h360" stroke="#fa7434" stroke-width="3"/>
    <path d="M112 87h16m104 0h16" stroke="#d9c897" stroke-width="5"/>
    <path d="M180 74v15h-8zM182 76l8 13h-8z" fill="#fff9e6"/>
    <path fill="#963e2d" d="M170 90h22l-3 3h-16z"/>
    <g id="truck-pin">
      <path d="M-12 50H12V60H-12Z" rx="2" fill="#ffcc29" stroke="#6a441c" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M8 52h3v4H8zm-19 0h3v4h-3z" fill="#19405b"/>
      <circle cx="-8" cy="60" r="2.1" fill="#202735"/><circle cx="8" cy="60" r="2.1" fill="#202735"/>
      <circle cy="37" r="8.7" fill="#ffcd37" stroke="#fff6da" stroke-width="1.7"/>
      <path d="M-5.5 43l5.5 5 5.5-5" fill="#ffcd37"/>
      <circle cy="37" r="3.7" fill="#263647"/>
    </g>
  </svg>`;
}
